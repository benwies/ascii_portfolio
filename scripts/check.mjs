// Fails when something would weaken the site. Run before every push.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('..', import.meta.url));
const root = join(project, 'public');
const problems = [];
const files = readdirSync(root, { recursive: true }).map((f) => join(root, f));

for (const file of files.filter((f) => /\.(html|js|css)$/.test(f))) {
  const text = readFileSync(file, 'utf8');
  const fail = (message) => problems.push(`${relative(project, file)}: ${message}`);
  // a JSON-LD block is data for search engines, browsers never run it
  if (/<script(?![^>]*\bsrc=)(?![^>]*\btype="application\/ld\+json")/i.test(text)) fail('inline script');
  if (/<style|\sstyle="|\son\w+="/i.test(text)) fail('inline style or event handler');
  if (/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function/.test(text)) fail('unsafe DOM or code API');
  if (/(src=|url\(|@import\s+)["']?(https?:)?\/\//i.test(text)) fail('external resource');
  if (/\b(10\.\d{1,3}|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/.test(text)) fail('private IP address');
}

const expires = /^Expires: (.+)$/m.exec(readFileSync(join(root, '.well-known/security.txt'), 'utf8'));
if (!expires || new Date(expires[1]) < new Date()) problems.push('security.txt has expired');

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('ok');
