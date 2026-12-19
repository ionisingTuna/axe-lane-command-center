import { realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLocalApi } from './local-api.ts';

const port = Number(process.env.AXE_BACKEND_PORT ?? '8787');
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid AXE_BACKEND_PORT.');
const requested = resolve(process.env.AXE_BOARD_FILE ?? join(homedir(), '.axe-lane-board.json'));
const file = join(await realpath(dirname(requested)), basename(requested));
const root = await realpath(fileURLToPath(new URL('..', import.meta.url)));
const fromRoot = relative(root, file);
if (!isAbsolute(fromRoot) && fromRoot !== '..' && !fromRoot.startsWith(`..${sep}`)) {
  throw new Error('Store AXE_BOARD_FILE outside the project directory.');
}
const api = await createLocalApi(file, process.env.AXE_BACKEND_TOKEN ?? '');
// Development only. Never expose this adapter on the network.
api.listen(port, '127.0.0.1', () => console.log(`Axe Lane dev API: http://127.0.0.1:${port}/api/board`));
