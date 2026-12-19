-- Review and apply manually to the intended Lovable Cloud project. No users are enrolled here.
begin;
create schema axe_staff_private;
revoke all on schema axe_staff_private from public, anon, authenticated;

create table axe_staff_private.board (
  id smallint primary key check (id = 1),
  revision bigint not null default 0
);
create table axe_staff_private.members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table axe_staff_private.lanes (
  id uuid primary key default gen_random_uuid(),
  position bigint generated always as identity unique,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  session_id uuid,
  started_ms bigint, ends_ms bigint, paused_ms bigint,
  minutes integer check (minutes between 1 and 1440)
);
alter table axe_staff_private.board enable row level security;
alter table axe_staff_private.members enable row level security;
alter table axe_staff_private.lanes enable row level security;
revoke all on all tables in schema axe_staff_private from public, anon, authenticated;
revoke all on all sequences in schema axe_staff_private from public, anon, authenticated;
insert into axe_staff_private.board(id) values (1);
insert into axe_staff_private.lanes(name)
select 'Lane ' || n from generate_series(1, 6) as n order by n;

create function axe_staff_private.require_member() returns void
language plpgsql set search_path = '' as $$
begin
  perform 1 from axe_staff_private.members
    where user_id = (select auth.uid()) for key share;
  if not found then
    raise insufficient_privilege using message = 'Staff board access is required.';
  end if;
end;
$$;

create function axe_staff_private.board_view(v_now bigint, v_revision bigint) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('revision', v_revision, 'serverTime', v_now, 'lanes', coalesce(
    jsonb_agg(jsonb_build_object(
      'id', l.id, 'name', l.name,
      'status', case when not l.active then 'available' when l.paused_ms is not null then 'paused'
        when l.ends_ms - v_now <= 300000 then 'ending' else 'occupied' end,
      'session', case when l.active then jsonb_build_object(
        'id', l.session_id, 'startedAt', l.started_ms, 'endsAt', l.ends_ms,
        'pausedAt', l.paused_ms, 'minutes', l.minutes) else null end
    ) order by l.position), '[]'::jsonb))
  from (select *, session_id is not null and (paused_ms is not null or ends_ms > v_now) as active
        from axe_staff_private.lanes) l;
$$;

create function axe_staff_private.read_board() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r bigint;
begin
  perform axe_staff_private.require_member();
  select revision into strict r from axe_staff_private.board where id = 1 for share;
  return axe_staff_private.board_view(floor(extract(epoch from clock_timestamp()) * 1000)::bigint, r);
end;
$$;

create function axe_staff_private.write_board(p_command jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  action text;
  allowed_fields text[] := array['action', 'revision'];
  v_revision bigint;
  v_now bigint;
  v_name text;
  v_minutes integer;
  lane axe_staff_private.lanes%rowtype;
  active boolean;
  uuid_pattern constant text := '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$';
begin
  perform axe_staff_private.require_member();
  if jsonb_typeof(p_command) is distinct from 'object' or octet_length(p_command::text) > 4096 then
    raise invalid_parameter_value using message = 'Invalid board command.';
  end if;
  action := p_command->>'action';
  if action is null or action not in ('addLane', 'removeLane', 'start', 'extend', 'pause', 'resume', 'end') then
    raise invalid_parameter_value using message = 'Invalid board command.';
  end if;
  if action = 'addLane' then
    allowed_fields := allowed_fields || array['name'];
    v_name := btrim(p_command->>'name');
    if jsonb_typeof(p_command->'name') is distinct from 'string' or char_length(v_name) not between 1 and 80 then
      raise invalid_parameter_value using message = 'Invalid lane label.';
    end if;
  else
    allowed_fields := allowed_fields || array['laneId'];
    if coalesce(p_command->>'laneId', '') !~ uuid_pattern then
      raise invalid_parameter_value using message = 'Invalid lane ID.';
    end if;
  end if;
  if action in ('start', 'extend') then
    allowed_fields := allowed_fields || array['minutes'];
    if jsonb_typeof(p_command->'minutes') is distinct from 'number'
       or coalesce(p_command->>'minutes', '') !~ '^[0-9]{1,4}$' then
      raise invalid_parameter_value using message = 'Invalid duration.';
    end if;
    v_minutes := (p_command->>'minutes')::integer;
    if v_minutes not between 1 and 1440 then
      raise invalid_parameter_value using message = 'Invalid duration.';
    end if;
  end if;
  if action in ('extend', 'pause', 'resume', 'end') then
    allowed_fields := allowed_fields || array['sessionId'];
    if coalesce(p_command->>'sessionId', '') !~ uuid_pattern then
      raise invalid_parameter_value using message = 'Invalid session ID.';
    end if;
  end if;
  if p_command - allowed_fields <> '{}'::jsonb
     or jsonb_typeof(p_command->'revision') is distinct from 'number'
     or coalesce(p_command->>'revision', '') !~ '^[0-9]{1,15}$' then
    raise invalid_parameter_value using message = 'Invalid board command.';
  end if;

  -- One locked revision row serializes writers; a second stale command cannot overwrite the first.
  select revision into strict v_revision from axe_staff_private.board where id = 1 for update;
  if v_revision <> (p_command->>'revision')::bigint then
    raise sqlstate 'PT409' using message = 'Board changed; reload before retrying.';
  end if;
  v_now := floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
  if action = 'addLane' then
    if (select count(*) from axe_staff_private.lanes) >= 100 then
      raise sqlstate 'PT409' using message = 'Board reached its lane limit.';
    end if;
    insert into axe_staff_private.lanes(name) values(v_name);
  else
    select * into lane from axe_staff_private.lanes where id = (p_command->>'laneId')::uuid;
    if not found then raise sqlstate 'PT404' using message = 'Lane not found.'; end if;
    active := lane.session_id is not null and (lane.paused_ms is not null or lane.ends_ms > v_now);
    if action in ('start', 'removeLane') and active then
      raise sqlstate 'PT409' using message = 'Lane already has an active session.';
    elsif action in ('extend', 'pause', 'resume', 'end') and
           (not active or lane.session_id is distinct from (p_command->>'sessionId')::uuid) then
      raise sqlstate 'PT409' using message = 'This session is no longer active.';
    end if;
    case action
      when 'removeLane' then delete from axe_staff_private.lanes where id = lane.id;
      when 'start' then
        update axe_staff_private.lanes set session_id = gen_random_uuid(), started_ms = v_now,
          ends_ms = v_now + v_minutes * 60000, paused_ms = null, minutes = v_minutes where id = lane.id;
      when 'extend' then
        if lane.minutes + v_minutes > 1440 then
          raise sqlstate 'PT409' using message = 'Session exceeds the duration limit.';
        end if;
        update axe_staff_private.lanes set ends_ms = lane.ends_ms + v_minutes * 60000,
          minutes = lane.minutes + v_minutes where id = lane.id;
      when 'pause' then
        if lane.paused_ms is not null then raise sqlstate 'PT409' using message = 'Session is already paused.'; end if;
        update axe_staff_private.lanes set paused_ms = v_now where id = lane.id;
      when 'resume' then
        if lane.paused_ms is null then raise sqlstate 'PT409' using message = 'Session is not paused.'; end if;
        update axe_staff_private.lanes set ends_ms = lane.ends_ms + greatest(0, v_now - lane.paused_ms),
          paused_ms = null where id = lane.id;
      when 'end' then
        update axe_staff_private.lanes set session_id = null, started_ms = null, ends_ms = null,
          paused_ms = null, minutes = null where id = lane.id;
    end case;
  end if;
  update axe_staff_private.board set revision = revision + 1 where id = 1 returning revision into v_revision;
  return axe_staff_private.board_view(v_now, v_revision);
end;
$$;

-- The exposed endpoints never run as the owner. Only the two guarded routines in the unexposed schema do.
revoke all on all functions in schema axe_staff_private from public, anon, authenticated;
grant usage on schema axe_staff_private to authenticated;
grant execute on function axe_staff_private.read_board(), axe_staff_private.write_board(jsonb) to authenticated;

create function public.axe_staff_read_v1() returns jsonb
language sql security invoker set search_path = '' as $$ select axe_staff_private.read_board() $$;
create function public.axe_staff_command_v1(p_command jsonb) returns jsonb
language sql security invoker set search_path = '' as $$ select axe_staff_private.write_board(p_command) $$;
revoke all on function public.axe_staff_read_v1(), public.axe_staff_command_v1(jsonb) from public, anon, authenticated;
grant execute on function public.axe_staff_read_v1(), public.axe_staff_command_v1(jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
