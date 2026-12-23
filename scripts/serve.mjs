// Local preview with the same security headers as production (from vercel.json).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('..', import.meta.url));
const root = resolve(project, 'public');
const { headers } = JSON.parse(readFileSync(join(project, 'vercel.json'), 'utf8'));
const security = Object.fromEntries(headers[0].headers.map(({ key, value }) => [key, value]));
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
};
const port = Number(process.env.PORT) || 3000;

async function load(url) {
  const path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  const file = resolve(root, `.${path === '/' ? '/index.html' : path}`);
  if (!file.startsWith(root + sep)) throw new Error('outside of public');
  return { file, body: await readFile(file) };
}

createServer(async (request, response) => {
  let status = 200;
  let result;
  try {
    result = await load(request.url);
  } catch {
    status = 404;
    result = { file: '404.html', body: await readFile(join(root, '404.html')) };
  }
  response.writeHead(status, { ...security, 'Content-Type': types[extname(result.file)] ?? 'application/octet-stream' });
  response.end(result.body);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}`));
