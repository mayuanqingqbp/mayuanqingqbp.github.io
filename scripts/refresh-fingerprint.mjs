// Recompute ?v=<sha256 first 10 hex> asset fingerprints the same way
// scripts/build-static.ps1 Get-ShortHash does, and rewrite every stale reference
// across *.html and sw.js PRECACHE. Dry-run by default; --write to apply.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const SITE = path.resolve(process.argv[2] || 'work/site');
const WRITE = process.argv.includes('--write');
const short = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex').slice(0, 10);
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.html?$/.test(e.name) || e.name === 'sw.js') files.push(p);
  }
})(SITE);
const changes = new Map(); const missing = new Map();
let refs = 0, touched = 0;
for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  let out = 0;
  const next = txt.replace(/((?:\/[\w\-.\/]+)\.(?:js|css))\?v=([0-9a-f]{10})/g, (m, url, hash) => {
    refs++;
    const disk = path.join(SITE, url.replace(/^\//, '').split('?')[0]);
    if (!fs.existsSync(disk)) { missing.set(url, (missing.get(url) || 0) + 1); return m; }
    const now = short(disk);
    if (now === hash) return m;
    changes.set(url + '  ' + hash + ' -> ' + now, (changes.get(url + '  ' + hash + ' -> ' + now) || 0) + 1);
    out++;
    return url + '?v=' + now;
  });
  if (out) { touched++; if (WRITE) fs.writeFileSync(f, next); }
}
const res = { write: WRITE, filesScanned: files.length, refsChecked: refs, filesTouched: touched,
  uniqueFingerprintChanges: [...changes.keys()].slice(0, 40), changeCount: changes.size,
  referencedButMissing: [...missing.entries()].slice(0, 20) };
console.log(JSON.stringify(res, null, 2));
