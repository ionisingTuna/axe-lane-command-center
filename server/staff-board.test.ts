import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { viewBoard } from './board.ts';

type View = ReturnType<typeof viewBoard>;
const staff1 = '00000000-0000-4000-8000-000000000001';
const staff2 = '00000000-0000-4000-8000-000000000002';
const nonmember = '00000000-0000-4000-8000-000000000003';
const db = new PGlite();

async function read() {
  const result = await db.query<{ board: View }>('select public.axe_staff_read_v1() as board');
  return result.rows[0].board;
}
async function command(value: object) {
  const result = await db.query<{ board: View }>('select public.axe_staff_command_v1($1) as board', [JSON.stringify(value)]);
  return result.rows[0].board;
}
async function asUser(id: string) {
  await db.exec('set role authenticated');
  await db.query(`select set_config('test.user_id', $1, false)`, [id]);
}

beforeAll(async () => {
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('test.user_id', true), '')::uuid $$;
  `);
  await db.exec(await readFile(new URL('./staff-board-v1.sql', import.meta.url), 'utf8'));
  for (const user of [staff1, staff2, nonmember]) await db.query('insert into auth.users(id) values($1)', [user]);
});
beforeEach(async () => {
  await db.exec(`reset role;
    truncate axe_staff_private.members, axe_staff_private.lanes restart identity;
    update axe_staff_private.board set revision=0;
    insert into axe_staff_private.lanes(name) values('Lane 1'), ('Lane 2');`);
  for (const member of [staff1, staff2]) await db.query('insert into axe_staff_private.members(user_id) values($1)', [member]);
});
afterAll(async () => { await db.close(); });

describe('Lovable Cloud migration', () => {
  it('gates both endpoints and all direct data access', async () => {
    await db.exec('set role anon');
    await expect(read()).rejects.toMatchObject({ code: '42501' });
    await expect(command({ action: 'addLane', name: 'Lane 3', revision: 0 })).rejects.toMatchObject({ code: '42501' });
    await asUser(nonmember);
    await expect(read()).rejects.toMatchObject({ code: '42501' });
    await expect(command({ action: 'addLane', name: 'Lane 3', revision: 0 })).rejects.toMatchObject({ code: '42501' });
    await expect(db.query('select axe_staff_private.read_board()')).rejects.toMatchObject({ code: '42501' });
    await asUser(staff1);
    expect((await read()).lanes).toHaveLength(2);
    await expect(db.query('select * from axe_staff_private.lanes')).rejects.toMatchObject({ code: '42501' });
    await expect(db.query('update axe_staff_private.board set revision=99')).rejects.toMatchObject({ code: '42501' });
    await expect(db.query('insert into axe_staff_private.members(user_id) values($1)', [nonmember])).rejects.toMatchObject({ code: '42501' });
  });

  it('rejects private or extraneous data and stale writes', async () => {
    await asUser(staff1);
    await expect(command({ action: 'addLane', name: 'Lane 3', notes: 'private', revision: 0 })).rejects.toMatchObject({ code: '22023' });
    const [lane] = (await read()).lanes;
    for (const minutes of [null, 0, 1441, '60', 1.5]) {
      await expect(command({ action: 'start', laneId: lane.id, minutes, revision: 0 })).rejects.toMatchObject({ code: '22023' });
    }
    expect((await command({ action: 'addLane', name: 'Lane 3', revision: 0 })).lanes).toHaveLength(3);
    await asUser(staff2);
    await expect(command({ action: 'removeLane', laneId: lane.id, revision: 0 })).rejects.toMatchObject({ code: 'PT409' });
    expect((await read()).revision).toBe(1);
  });

  it('shares timers across authorized users and changes state using server time', async () => {
    await asUser(staff1);
    const laneId = (await read()).lanes[0].id;
    let result = await command({ action: 'start', laneId, minutes: 30, revision: 0 });
    const first = result.lanes[0].session!;
    expect(first.endsAt - first.startedAt).toBe(1_800_000);
    expect(result.lanes[0].status).toBe('occupied');
    await asUser(staff2);
    await expect(command({ action: 'removeLane', laneId, revision: 1 })).rejects.toMatchObject({ code: 'PT409' });
    const sessionId = (await read()).lanes[0].session!.id;
    result = await command({ action: 'pause', laneId, sessionId, revision: 1 });
    expect(result.lanes[0].status).toBe('paused');
    result = await command({ action: 'resume', laneId, sessionId, revision: 2 });
    expect(result.lanes[0].session?.pausedAt).toBeNull();
    result = await command({ action: 'extend', laneId, sessionId, minutes: 15, revision: 3 });
    expect(result.lanes[0].session?.minutes).toBe(45);
    await db.exec('reset role');
    await db.query('update axe_staff_private.lanes set ends_ms=0 where id=$1', [laneId]);
    await asUser(staff1);
    expect((await read()).lanes[0].status).toBe('available');
    await expect(command({ action: 'end', laneId, sessionId, revision: 4 })).rejects.toMatchObject({ code: 'PT409' });
    result = await command({ action: 'start', laneId, minutes: 5, revision: 4 });
    expect(result.lanes[0].status).toBe('ending');
    result = await command({ action: 'end', laneId, sessionId: result.lanes[0].session!.id, revision: 5 });
    expect(result.lanes[0].session).toBeNull();
  });

  it('revokes board access without requiring sign-out', async () => {
    await asUser(staff1);
    expect((await read()).lanes).toHaveLength(2);
    await db.exec('reset role');
    await db.query('delete from axe_staff_private.members where user_id=$1', [staff1]);
    await asUser(staff1);
    await expect(read()).rejects.toMatchObject({ code: '42501' });
    await asUser(staff2);
    expect((await read()).lanes).toHaveLength(2);
  });
});
