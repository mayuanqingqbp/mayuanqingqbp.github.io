import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(process.argv[2] || '.'); // repo root; pass a path to audit another checkout
const files = [];
(function walk(d){ for (const e of fs.readdirSync(d,{withFileTypes:true})) { if (e.name==='.git'||e.name==='node_modules') continue;
  const p = path.join(d,e.name); if (e.isDirectory()) walk(p); else files.push(p); } })(ROOT);
const html = files.filter(f=>/\.html?$/i.test(f)), js = files.filter(f=>/\.js$/i.test(f));
const agg = (m)=>Object.entries(m).sort((a,b)=>b[1]-a[1]);
const res = { counts:{ total:files.length, html:html.length, js:js.length } };
// inline executable scripts
let inlineExec = 0, inlineExecFiles = new Set(), ldjson = 0;
let inlineStyleAttr = 0, inlineStyleAttrFiles = new Set(), inlineStyleBlock = 0, inlineStyleBlockFiles = new Set();
for (const f of html) {
  const s = fs.readFileSync(f,'utf8');
  const m = s.match(/<script\b[^>]*>/gi) || [];
  for (const t of m) { if (/\bsrc\s*=/i.test(t)) continue;
    const ty = (t.match(/type\s*=\s*["']([^"']+)["']/i)||[])[1];
    if (ty && !/javascript|module/i.test(ty)) { if (/ld\+json/.test(ty)) ldjson++; continue; }
    inlineExec++; inlineExecFiles.add(path.relative(ROOT,f)); }
  const sa = s.match(/\sstyle\s*=\s*["']/gi) || []; inlineStyleAttr += sa.length;
  if (sa.length) inlineStyleFileAdd(f);
  const sb = s.match(/<style\b/gi) || []; inlineStyleBlock += sb.length; if (sb.length) inlineStyleBlockFiles.add(path.relative(ROOT,f));
}
function inlineStyleFileAdd(f){ inlineStyleAttrFiles.add(path.relative(ROOT,f)); }
res.inline = { inlineExecScripts: inlineExec, inlineExecFileCount: inlineExecFiles.size,
  inlineExecExamples: [...inlineExecFiles].slice(0,8), ldjsonBlocks: ldjson,
  styleAttributes: inlineStyleAttr, styleAttributeFileCount: inlineStyleAttrFiles.size,
  styleAttributeExamples: [...inlineStyleAttrFiles].slice(0,8),
  styleBlocks: inlineStyleBlock, styleBlockFileCount: inlineStyleBlockFiles.size,
  styleBlockExamples: [...inlineStyleBlockFiles].slice(0,8) };
// JS writing inline styles via markup strings / cssText
const styleWriters = { cssText:0, setAttributeStyle:0, styleAttrInMarkup:0 }; const swFiles = new Set();
for (const f of js) { const s = fs.readFileSync(f,'utf8');
  const a = s.match(/\.cssText\s*=/g)||[]; const b = s.match(/setAttribute\(\s*["']style["']/g)||[];
  const c = s.match(/style\s*=\s*\\?["']/g)||[];
  styleWriters.cssText+=a.length; styleWriters.setAttributeStyle+=b.length; styleWriters.styleAttrInMarkup+=c.length;
  if (a.length||b.length||c.length) swFiles.add(path.relative(ROOT,f)); }
res.jsStyleWriters = { ...styleWriters, fileCount: swFiles.size, examples: [...swFiles].slice(0,12) };
// external origins referenced from html attributes and JS
const origins = {}; const originHits = {};
const urlRe = /https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/gi;
for (const f of [...html, ...js]) { const s = fs.readFileSync(f,'utf8');
  for (const m of s.match(urlRe)||[]) { const o = new URL(m).origin;
    if (/localhost|127\.0\.0\.1/.test(o)) continue;
    origins[o]=(origins[o]||0)+1; (originHits[o]=originHits[o]||new Set()).add(path.basename(f)); } }
res.externalOrigins = agg(origins).slice(0,25).map(([o,n])=>({origin:o, hits:n, files:[...(originHits[o]||[])].slice(0,4)}));
// fetch/XHR/EventSource/SendBeacon targets
const net = {}; for (const f of js) { const s=fs.readFileSync(f,'utf8');
  for (const m of s.match(/(fetch|XMLHttpRequest|EventSource|sendBeacon)\s*\(\s*[`'"]([^`'"]{0,120})/g)||[]) net[path.basename(f)+' :: '+m.slice(0,90)] = 1; }
res.networkCalls = Object.keys(net).slice(0,30);
// iframe / external media embeds
const emb = {}; for (const f of html) { const s=fs.readFileSync(f,'utf8');
  for (const m of s.match(/<(iframe|video|audio|source|embed|object)\b[^>]{0,200}/gi)||[]) emb[path.basename(f)+' :: '+m.slice(0,110)] = 1; }
res.embeds = Object.keys(emb).slice(0,20);
// 3rd argv: optional report path (parent dir created on demand); without it, print to stdout only
if (process.argv[3]) {
  const OUT = path.resolve(process.argv[3]);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(res, null, 2));
  console.log('report -> ' + OUT);
} else {
  console.log(JSON.stringify(res, null, 2));
}
console.log(JSON.stringify(res,null,2).slice(0,6000));
