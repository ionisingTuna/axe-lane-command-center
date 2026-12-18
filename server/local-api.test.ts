import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createLocalApi } from './local-api.ts';
import type { viewBoard } from './board.ts';

describe('local staff board API', () => {
  let folder: string;
  let file: string;
  let token: string;
  let now: number;
  let api: Awaited<ReturnType<typeof createLocalApi>> | undefined;
  let endpoint: string;
  let headers: Record<string, string>;

  async function start() {
    api = await createLocalApi(file, token, () => now);
    api.listen(0, '127.0.0.1');
    await once(api, 'listening');
    endpoint = `http://127.0.0.1:${(api.address() as AddressInfo).port}/api/board`;
  }
  async function stop() {
    if (api) await new Promise<void>((resolve, reject) => api!.close(err => err ? reject(err) : resolve()));
    api = undefined;
  }
  async function readBoard(): Promise<ReturnType<typeof viewBoard>> {
    const res = await fetch(endpoint, { headers });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    return res.json();
  }
  const send = (payload: object) => fetch(`${endpoint}/commands`, { method: 'POST', headers, body: JSON.stringify(payload) });
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), 'axe-board-'));
    file = join(folder, 'board.json');
    token = randomBytes(32).toString('hex');
    now = 1_800_000_000_000;
    headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };
    await start();
  });
  afterEach(async () => {
    await stop();
    await rm(folder, { recursive: true, force: true });
  });

  it('requires a token for reading and writing, and does not allow browser cross-origin requests', async () => {
    expect((await fetch(endpoint)).status).toBe(401);
    expect((await fetch(`${endpoint}/commands`, { method: 'POST', body: '{}' })).status).toBe(401);
    const res = await fetch(endpoint, { method: 'OPTIONS', headers: { Origin: 'https://example.test', 'Access-Control-Request-Method': 'GET' } });
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('rejects malformed and extra fields without changing the board', async () => {
    const bad = await fetch(`${endpoint}/commands`, { method: 'POST', headers, body: '{' });
    expect(bad.status).toBe(400);
    expect((await send({ action: 'addLane', revision: 0, name: 'Test lane', notes: 'not accepted' })).status).toBe(400);
    expect((await send({ action: 'addLane', revision: 0, name: 'X'.repeat(5000) })).status).toBe(413);
    expect((await readBoard()).revision).toBe(0);
  });

  it('applies only one competing write at the same revision and persists the result', async () => {
    const board = await readBoard();
    const [a, b] = await Promise.all(['A', 'B'].map(name => send({ action: 'addLane', name, revision: board.revision })));
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    const saved = await readBoard();
    expect(saved.lanes).toHaveLength(7);
    await stop();
    await start();
    expect(await readBoard()).toEqual(saved);
  });

  it('uses the server clock to pause, resume, extend and expire a session', async () => {
    const [lane] = (await readBoard()).lanes;
    expect((await send({ action: 'start', laneId: lane.id, minutes: 30, revision: 0 })).status).toBe(200);
    const [active] = (await readBoard()).lanes;
    expect(active.status).toBe('occupied');
    const sessionId = active.session!.id;
    now += 25 * 60_000;
    expect((await readBoard()).lanes[0].status).toBe('ending');
    expect((await send({ action: 'pause', laneId: lane.id, sessionId, revision: 1 })).status).toBe(200);
    now += 60 * 60_000;
    expect((await readBoard()).lanes[0].status).toBe('paused');
    expect((await send({ action: 'resume', laneId: lane.id, sessionId, revision: 2 })).status).toBe(200);
    expect((await readBoard()).lanes[0].session?.endsAt).toBe(now + 5 * 60_000);
    expect((await send({ action: 'extend', laneId: lane.id, sessionId, minutes: 15, revision: 3 })).status).toBe(200);
    now += 20 * 60_000;
    expect((await readBoard()).lanes[0].status).toBe('available');
    expect((await send({ action: 'end', laneId: lane.id, sessionId, revision: 4 })).status).toBe(409);
    expect((await send({ action: 'start', laneId: lane.id, minutes: 30, revision: 4 })).status).toBe(200);
    expect((await readBoard()).lanes[0].session?.id).not.toBe(sessionId);
    expect((await send({ action: 'end', laneId: lane.id, sessionId, revision: 5 })).status).toBe(409);
  });

  it('does not silently overwrite a damaged state file', async () => {
    await stop();
    await writeFile(file, 'not-json');
    await expect(start()).rejects.toThrow();
  });
});
