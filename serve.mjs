// Serves this folder: node serve.mjs [port]. No packages needed. The game itself also runs from any static host.
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('.', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
};

// The file behind an address, or null if it would lie outside this folder or is hidden.
// base = the folder name in the address, for example /five-second-clutch-game/ on a project page.
export function fileFor(address, root = ROOT, base = '/') {
  let path;
  try {
    path = decodeURIComponent(new URL(address, 'http://localhost').pathname);
  } catch {
    return null;
  }
  if (!path.startsWith(base)) return null;
  path = path.slice(base.length - 1);
  if (path.split('/').some((part) => part.startsWith('.')) || path.includes('\0')) return null;
  const file = join(root, path.endsWith('/') ? path + 'index.html' : path);
  return file.startsWith(root.endsWith(sep) ? root : root + sep) ? file : null;
}

export const createStaticServer = (root = ROOT, base = '/') =>
  createServer(async (request, response) => {
    const file = fileFor(request.url, root, base);
    const info = file && (await stat(file).catch(() => null));
    if (!info?.isFile()) {
      response.writeHead(404).end('Not found');
      return;
    }
    response.writeHead(200, {
      'Content-Type': TYPES[extname(file)] || 'application/octet-stream',
      'Content-Length': info.size,
      'Cache-Control': 'no-store',
    });
    createReadStream(file).pipe(response);
  });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2] || process.env.PORT || 5005);
  createStaticServer()
    .on('error', (error) => {
      console.error(error.code === 'EADDRINUSE' ? `Port ${port} is taken. Try: npm start ${port + 1}` : error.message);
      process.exitCode = 1;
    })
    .listen(port, '127.0.0.1', () => console.log(`Five Second Clutch: http://localhost:${port}/`));
}
