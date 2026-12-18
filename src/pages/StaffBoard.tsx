import { useQuery } from '@tanstack/react-query';
import { useEffect, useId, useState, type FormEvent } from 'react';
import type { Command, viewBoard } from '../../server/board';

const labels = { available: 'Available', occupied: 'In use', ending: 'Ending soon', paused: 'Paused' };
export type View = ReturnType<typeof viewBoard>;
type Action<T = Command> = T extends Command ? Omit<T, 'revision'> : never;
export class BoardRequestError extends Error {
  constructor(readonly code: number, message: string) { super(message); }
}

async function requestBoard(key: string, command?: Command, cancel?: AbortSignal): Promise<View> {
  const deadline = AbortSignal.timeout(4000);
  const res = await fetch(command ? '/api/board/commands' : '/api/board', {
    method: command ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${key}`, ...(command && { 'Content-Type': 'application/json' }) },
    body: command ? JSON.stringify(command) : undefined,
    cache: 'no-store',
    signal: cancel ? AbortSignal.any([cancel, deadline]) : deadline,
  });
  if (!res.ok) throw new BoardRequestError(res.status, res.status === 409
    ? 'The board changed. Check the latest lane status before trying again.'
    : res.status === 401 ? 'That access key was not accepted.' : 'The board could not complete the request.');
  return res.json();
}

const button = 'rounded-lg border bg-card px-3 py-2 text-sm font-semibold disabled:opacity-50';
export const primary = `rounded-lg border bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50`;
export const input = 'min-w-0 rounded-lg border bg-background px-3 py-2 text-sm';

export type BoardTransport = (command?: Command, signal?: AbortSignal) => Promise<View>;

export function ConnectedBoard({ request, disconnect, pollMs = 3000, disconnectLabel = 'Disconnect' }: {
  request: BoardTransport; disconnect: () => void; pollMs?: number; disconnectLabel?: string;
}) {
  const [laneName, setLaneName] = useState('');
  const [duration, setDuration] = useState(60);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [time, setTime] = useState(Date.now);
  const screenId = useId();
  const query = useQuery({
    queryKey: ['axe-staff-board', screenId],
    queryFn: async ({ signal }) => {
      const data = await request(undefined, signal);
      // Keep the key out of the cache and account for differences in device clocks.
      return { data, received: Date.now() };
    },
    gcTime: 0, retry: false,
    refetchInterval: query => query.state.error instanceof BoardRequestError && [401, 403].includes(query.state.error.code) ? false : pollMs,
  });
  const denied = query.error instanceof BoardRequestError && [401, 403].includes(query.error.code);
  const current = denied ? undefined : query.data;
  const clock = current ? current.data.serverTime + Math.max(0, time - current.received) : time;
  const disabled = busy || !current || query.isError || time - current.received >= 2 * pollMs + 1500;

  useEffect(() => {
    const id = setInterval(() => setTime(Date.now()), 500);
    return () => clearInterval(id);
  }, []);

  async function update(action: Action) {
    if (disabled || !current) return false;
    setBusy(true);
    setNotice('');
    try {
      await request({ ...action, revision: current.data.revision });
      const refresh = await query.refetch();
      if (refresh.isError) setNotice('Change saved, but the board could not refresh.');
      return true;
    } catch (err) {
      await query.refetch();
      setNotice(err instanceof BoardRequestError ? err.message : 'Could not confirm the change. Check the lane before trying again.');
      return false;
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <p role="status" className="text-sm text-muted-foreground">
        {query.isError ? query.error.message : !current ? 'Connecting…' : disabled && !busy ? 'Reconnecting. Changes are paused.' : `Connected. Refreshes every ${pollMs / 1000} seconds while open.`}
      </p>
      <button type="button" className={button} onClick={disconnect}>{disconnectLabel}</button>
    </div>
    {notice && <p role="alert" className="mb-4 rounded-lg border bg-card p-3 text-sm">{notice}</p>}
    <form className="mb-4 flex flex-wrap items-end gap-2" onSubmit={async (event) => {
      event.preventDefault();
      if (await update({ action: 'addLane', name: laneName.trim() })) setLaneName('');
    }}>
      <label className="grid gap-1 text-sm font-medium">Lane label
        <input className={input} autoComplete="off" value={laneName} onChange={e => setLaneName(e.target.value)} maxLength={80} placeholder="e.g. Lane 7" />
      </label>
      <button className={button} disabled={disabled || !laneName.trim()}>Add lane</button>
    </form>
    <label className="mb-5 flex items-center gap-2 text-sm font-medium">New session length
      <select className={input} value={duration} onChange={e => setDuration(Number(e.target.value))}>
        {[30, 60, 90, 120].map(value => <option key={value} value={value}>{value} min</option>)}
      </select>
    </label>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {current?.data.lanes.map(lane => {
        const session = lane.session;
        const seconds = session ? Math.max(0, Math.ceil((session.endsAt - (session.pausedAt ?? clock)) / 1000)) : 0;
        const actionProps = { laneId: lane.id, sessionId: session?.id };
        return <section key={lane.id} className="min-w-0 rounded-xl border bg-card p-4" aria-label={lane.name}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="break-all text-lg font-bold">{lane.name}</h2>
            <p className="rounded-full bg-muted px-2 py-1 text-xs font-semibold">{labels[lane.status]}</p>
          </div>
          <p className="my-3 text-xl font-semibold tabular-nums">
            {session ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'No session'}
          </p>
          <div className="flex flex-wrap gap-2">
            {session ? <>
              <button type="button" className={button} disabled={disabled} onClick={() => void update({ ...actionProps, action: session.pausedAt === null ? 'pause' : 'resume' })}>
                {session.pausedAt === null ? 'Pause' : 'Resume'}
              </button>
              <button type="button" className={button} disabled={disabled} onClick={() => void update({ ...actionProps, action: 'extend', minutes: 15 })}>+15 min</button>
              <button type="button" className={button} disabled={disabled} onClick={() => {
                if (window.confirm(`End the session for ${lane.name}?`)) void update({ ...actionProps, action: 'end' });
              }}>End</button>
            </> : <>
              <button type="button" className={primary} disabled={disabled} onClick={() => void update({ action: 'start', laneId: lane.id, minutes: duration })}>Start</button>
              <button type="button" className={button} disabled={disabled} onClick={() => {
                if (window.confirm(`Remove ${lane.name} from the shared board?`)) void update({ action: 'removeLane', laneId: lane.id });
              }}>Remove lane</button>
            </>}
          </div>
        </section>;
      })}
    </div>
  </>;
}

export default function StaffBoard() {
  const [draft, setDraft] = useState('');
  const [key, setKey] = useState('');
  function connect(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setKey(draft.trim());
    setDraft('');
  }
  return <main className="min-h-screen bg-background px-4 py-6 sm:px-8">
    <div className="mx-auto max-w-6xl">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">Axe Lane · Local pilot</p>
      <h1 className="text-3xl font-black">Shared staff board</h1>
      <p className="mb-6 mt-2 max-w-2xl text-sm text-muted-foreground">Shares lane labels and timers only. Groups and notes stay in the regular dashboard.</p>
      {key ? <ConnectedBoard request={(command, signal) => requestBoard(key, command, signal)} disconnect={() => setKey('')} /> :
        <form className="flex max-w-sm flex-col gap-3 rounded-xl border bg-card p-4" onSubmit={connect}>
          <label className="grid gap-2 text-sm font-semibold">Local pilot access key
            <input type="password" autoComplete="off" className={input} value={draft} onChange={e => setDraft(e.target.value)} required />
          </label>
          <button className={primary} disabled={!draft.trim()}>Connect</button>
        </form>}
    </div>
  </main>;
}
