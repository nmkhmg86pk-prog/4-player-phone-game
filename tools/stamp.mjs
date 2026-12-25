// Gives every script and style a new address when anything changes, so browsers never mix
// an old saved file with new ones. Run before every publish: npm run stamp
// "node tools/stamp.mjs --check" only reports whether the stamps are up to date.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url);
const files = ['index.html', 'play.html', 'css/style.css', ...readdirSync(new URL('js/', root)).filter(f => f.endsWith('.js')).sort().map(f => 'js/' + f)];
const read = f => readFileSync(new URL(f, root), 'utf8');
const plain = t => t.replace(/\?v=[0-9a-f]{8}/g, '');
const v = createHash('sha256').update(files.map(f => plain(read(f))).join('\0')).digest('hex').slice(0, 8);
let old = 0;
for (const f of files) {
  const now = read(f), t = f.endsWith('.html')
    ? plain(now).replace(/((?:src|href)="(?:js|css|vendor)\/[^"?]+)"/g, `$1?v=${v}"`)
    : f.endsWith('.js') ? plain(now).replace(/(from '\.\/[\w-]+\.js)'/g, `$1?v=${v}'`) : now;
  if (t === now) continue;
  old++;
  if (!process.argv.includes('--check')) writeFileSync(new URL(f, root), t);
}
if (process.argv.includes('--check') && old) { console.error('Stamps are out of date: run npm run stamp'); process.exit(1); }
console.log('version', v);
