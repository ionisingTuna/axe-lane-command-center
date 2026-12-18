import { randomUUID } from 'node:crypto';
import { z } from 'zod';

const minute = 60_000;
const maxSessionMinutes = 24 * 60;
const id = z.uuid();
const name = z.string().trim().min(1).max(80);
const minutes = z.number().int().min(1).max(maxSessionMinutes);
const ms = z.number().int().nonnegative();
const revision = z.number().int().nonnegative();
const session = z.strictObject({ id, startedAt: ms, endsAt: ms, pausedAt: ms.nullable(), minutes });
export const boardSchema = z.strictObject({
  revision,
  lanes: z.array(z.strictObject({ id, name, session: session.nullable() })).max(100),
});
type Board = z.infer<typeof boardSchema>;

export const commandSchema = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('addLane'), name, revision }),
  z.strictObject({ action: z.literal('removeLane'), laneId: id, revision }),
  z.strictObject({ action: z.literal('start'), laneId: id, minutes, revision }),
  z.strictObject({ action: z.literal('extend'), laneId: id, sessionId: id, minutes, revision }),
  z.strictObject({ action: z.enum(['pause', 'resume', 'end']), laneId: id, sessionId: id, revision }),
]);
export type Command = z.infer<typeof commandSchema>;

export class BoardError extends Error {
  readonly status: 404 | 409;
  constructor(status: 404 | 409, message: string) {
    super(message);
    this.status = status;
  }
}

export function defaultBoard(): Board {
  return { revision: 0, lanes: Array.from({ length: 6 }, (_, i) => ({
    id: randomUUID(), name: `Lane ${i + 1}`, session: null,
  })) };
}

function currentSession(lane: Board['lanes'][number], now: number) {
  const run = lane.session;
  return run && (run.pausedAt !== null || run.endsAt > now) ? run : null;
}

export function viewBoard(board: Board, now: number) {
  return { revision: board.revision, serverTime: now, lanes: board.lanes.map(lane => {
    const run = currentSession(lane, now);
    const status = !run ? 'available' : run.pausedAt !== null ? 'paused' :
      run.endsAt - now <= 5 * minute ? 'ending' : 'occupied';
    return { ...lane, status, session: run };
  }) };
}

export function applyCommand(board: Board, command: Command, now: number): Board {
  if (command.revision !== board.revision) throw new BoardError(409, 'Board changed; reload it before retrying.');
  const next: Board = { revision: board.revision + 1, lanes: board.lanes.slice() };
  if (command.action === 'addLane') {
    if (next.lanes.length >= 100) throw new BoardError(409, 'Board is at its lane limit.');
    next.lanes.push({ id: randomUUID(), name: command.name, session: null });
    return next;
  }
  const i = next.lanes.findIndex(l => l.id === command.laneId);
  if (i < 0) throw new BoardError(404, 'Lane not found.');
  const lane = next.lanes[i];
  const run = currentSession(lane, now);
  if (command.action === 'removeLane') {
    if (run) throw new BoardError(409, 'End the active session before removing its lane.');
    next.lanes.splice(i, 1);
    return next;
  }
  if (command.action === 'start') {
    if (run) throw new BoardError(409, 'Lane already has a session.');
    next.lanes[i] = { ...lane, session: {
      id: randomUUID(), startedAt: now, endsAt: now + command.minutes * minute,
      pausedAt: null, minutes: command.minutes,
    } };
    return next;
  }
  if (!run || run.id !== command.sessionId) throw new BoardError(409, 'This session is no longer active.');
  const updated = { ...run };
  switch (command.action) {
    case 'end': next.lanes[i] = { ...lane, session: null }; return next;
    case 'pause':
      if (run.pausedAt !== null) throw new BoardError(409, 'Session is already paused.');
      updated.pausedAt = now;
      break;
    case 'resume':
      if (run.pausedAt === null) throw new BoardError(409, 'Session is not paused.');
      updated.endsAt += Math.max(0, now - run.pausedAt);
      updated.pausedAt = null;
      break;
    case 'extend':
      if (run.minutes + command.minutes > maxSessionMinutes) throw new BoardError(409, 'Session exceeds the duration limit.');
      updated.endsAt += command.minutes * minute;
      updated.minutes += command.minutes;
      break;
  }
  next.lanes[i] = { ...lane, session: updated };
  return next;
}
