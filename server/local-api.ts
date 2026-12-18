import { randomUUID, timingSafeEqual } from 'node:crypto';
import { readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { applyCommand, BoardError, boardSchema, commandSchema, defaultBoard, viewBoard } from './board.ts';

const bodyLimit = 4096;
const send = (res: ServerResponse, status: number, payload: unknown) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(JSON.stringify(payload));
};

export async function createLocalApi(file: string, token: string, clock = Date.now) {
  if (!/^[a-fA-F0-9]{64}$/.test(token)) throw new Error('AXE_BACKEND_TOKEN must be a randomly generated 32-byte hex token.');
  const expected = Buffer.from(`Bearer ${token}`);
  let board = await readFile(file, 'utf8').then(
    text => boardSchema.parse(JSON.parse(text)),
    err => {
      if (err.code !== 'ENOENT') throw err;
      return null;
    },
  );
  // Persist the initial lane IDs so they remain valid before the first command.
  if (!board) {
    board = defaultBoard();
    await writeFile(file, JSON.stringify(board), { flag: 'wx', mode: 0o600 });
  }
  let current = board;
  let writes = Promise.resolve();

  async function handle(req: IncomingMessage, res: ServerResponse) {
    const auth = Buffer.from(req.headers.authorization ?? '');
    if (auth.length !== expected.length || !timingSafeEqual(auth, expected)) {
      req.resume();
      return send(res, 401, { error: 'Token required.' });
    }
    if (req.method === 'GET' && req.url === '/api/board') {
      return send(res, 200, viewBoard(current, clock()));
    }
    if (req.method !== 'POST' || req.url !== '/api/board/commands') {
      req.resume();
      return send(res, 404, { error: 'Not found.' });
    }
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
      req.resume();
      return send(res, 415, { error: 'Expected application/json.' });
    }
    const chunks: Buffer[] = [];
    let size = 0;
    // Keep the socket open to send a 413 if input exceeds the limit.
    for await (const data of req.iterator({ destroyOnReturn: false })) {
      const chunk = Buffer.from(data);
      size += chunk.length;
      if (size > bodyLimit) {
        req.resume();
        return send(res, 413, { error: 'Command too large.' });
      }
      chunks.push(chunk);
    }
    let data: unknown;
    try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { return send(res, 400, { error: 'Invalid JSON.' }); }
    const result = commandSchema.safeParse(data);
    if (!result.success) return send(res, 400, { error: 'Invalid board command.' });
    const write = writes.then(async () => {
      const now = clock();
      const next = applyCommand(current, result.data, now);
      const temp = `${file}.${randomUUID()}.tmp`;
      try {
        await writeFile(temp, JSON.stringify(next), { flag: 'wx', mode: 0o600 });
        await rename(temp, file);
      } catch (err) {
        await rm(temp, { force: true }).catch(() => {});
        throw err;
      }
      current = next;
      return viewBoard(next, now);
    });
    writes = write.then(() => {}, () => {});
    return send(res, 200, await write);
  }

  const api = createServer({ requestTimeout: 10_000 }, (req, res) => {
    void handle(req, res).catch(err => {
      if (res.destroyed || res.headersSent) return;
      if (err instanceof BoardError) send(res, err.status, { error: err.message });
      else send(res, 500, { error: 'Unable to complete the board request.' });
    });
  });
  api.headersTimeout = 5_000;
  return api;
}
