/**
 * Host half of the skin studio.
 *
 * The skin is a Client concern, but the page's origin is not stable: the
 * Desktop app serves the Web GUI on a random loopback port, and localStorage is
 * keyed by origin, so a browser-local skin disappears on every restart.
 *
 * This half owns one JSON file next to the profile and serves it over one exact
 * route on the Web GUI's own server:
 *
 *   GET  /skin-studio-state  -> the saved state ({} when nothing is saved)
 *   POST /skin-studio-state  -> replace the saved state
 *
 * The route is same-origin only: a request that carries a foreign Origin header
 * is refused, and the body is capped well above a compressed picture.
 */
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ROUTE_PATH = '/skin-studio-state';
const MAX_BODY_BYTES = 32 * 1024 * 1024;

function stateFile() {
  const dir = process.env.DSH_PROFILE_DIR || process.env.DSH_HOME || path.join(os.homedir(), '.dsh');
  return path.join(dir, 'skin-studio-state.json');
}

async function readState() {
  try {
    const raw = await fs.readFile(stateFile(), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    return {};
  }
}

async function writeState(value) {
  const file = stateFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(value), 'utf8');
}

function send(res, status, body, headers) {
  try {
    res.writeHead(status, Object.assign({ 'cache-control': 'no-store' }, headers || {}));
    res.end(body === undefined ? undefined : body);
  } catch (error) {
    /* the peer went away */
  }
}

function sameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (!origin) return true;
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch (error) {
    return false;
  }
}

export const inject = ['webServer'];

export function apply(ctx) {
  const webServer = ctx.webServer;
  if (!webServer || typeof webServer.register !== 'function') return;

  ctx.effect(() =>
    webServer.register({
      kind: 'exact',
      path: ROUTE_PATH,
      handler: (req, res) => {
        if (req.method === 'GET' || req.method === 'HEAD') {
          readState().then((value) => {
            const body = JSON.stringify(value);
            send(res, 200, req.method === 'HEAD' ? undefined : body, {
              'content-type': 'application/json; charset=utf-8',
            });
          });
          return;
        }

        if (req.method !== 'POST') {
          send(res, 405, '', { allow: 'GET, HEAD, POST' });
          return;
        }

        if (!sameOrigin(req)) {
          send(res, 403, '');
          return;
        }

        const chunks = [];
        let size = 0;
        let tooLarge = false;
        req.on('data', (chunk) => {
          if (tooLarge) return;
          size += chunk.length;
          if (size > MAX_BODY_BYTES) {
            tooLarge = true;
            send(res, 413, '');
            req.destroy();
            return;
          }
          chunks.push(chunk);
        });
        req.on('error', () => {
          /* the peer aborted the upload */
        });
        req.on('end', () => {
          if (tooLarge) return;
          let value;
          try {
            value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          } catch (error) {
            send(res, 400, '');
            return;
          }
          if (!value || typeof value !== 'object' || Array.isArray(value)) {
            send(res, 400, '');
            return;
          }
          writeState(value)
            .then(() => send(res, 204))
            .catch(() => send(res, 500, ''));
        });
      },
    }),
  );
}
