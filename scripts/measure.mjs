// Baseline/after measurement harness for kaibang.net upgrade.
// Serves a static dir with Netlify-style `_headers` simulation, drives headless Chromium,
// and writes CLS / LCP / longtask / structure metrics to a JSON file.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.resolve(process.argv[2] || process.cwd());
const OUT = path.resolve(process.argv[3] || 'metrics.json');
const LABEL = process.argv[4] || 'run';
const PORT = Number(process.env.PORT || 8123);
const PW = await resolvePw();
const CHROME = resolveChrome();
// Playwright / Chromium are dev-only tools: override with PLAYWRIGHT_CORE=<path to playwright-core/index.js>
// and CHROME_PATH=<chrome.exe>, otherwise resolve them from node_modules or a local Playwright browser install.
async function resolvePw() {
  if (process.env.PLAYWRIGHT_CORE) return process.env.PLAYWRIGHT_CORE;
  const { createRequire } = await import('node:module');
  const req = createRequire(import.meta.url);
  for (const pkg of ['playwright-core', 'playwright']) { try { return req.resolve(pkg); } catch {} }
  return 'E:/ChatGPT/kaibang-audit/pw/node_modules/playwright-core/index.js';
}
function resolveChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const roots = [
    process.env.LOCALAPPDATA && process.env.LOCALAPPDATA + '/ms-playwright',
    process.env.HOME && process.env.HOME + '/.cache/ms-playwright',
  ].filter(Boolean);
  const bins = ['chrome-win64/chrome.exe', 'chrome-win/chrome.exe', 'chrome-linux/chrome', 'chrome-mac/Chromium.app/Contents/MacOS/Chromium'];
  for (const root of roots) {
    let dirs = [];
    try { dirs = fs.readdirSync(root).filter((d) => /^chromium/.test(d)).sort().reverse(); } catch { continue; }
    for (const d of dirs) for (const b of bins) { const p = root + '/' + d + '/' + b; if (fs.existsSync(p)) return p; }
  }
  return undefined; // let Playwright pick its own bundled browser
}

const MIME = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml',
  '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.avif':'image/avif',
  '.ico':'image/x-icon', '.woff2':'font/woff2', '.woff':'font/woff', '.txt':'text/plain; charset=utf-8',
  '.xml':'application/xml; charset=utf-8', '.map':'application/json', '.gif':'image/gif'
};

// ---- Netlify `_headers` (subset: path blocks with `Name: value` lines, `/*` splat) ----
function loadHeaders(dir) {
  const f = path.join(dir, '_headers');
  if (!fs.existsSync(f)) return [];
  const rules = [];
  let cur = null;
  for (const raw of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) { cur = { spec: line.trim(), headers: {} }; rules.push(cur); }
    else if (cur) { const i = line.indexOf(':'); if (i > 0) cur.headers[line.slice(0, i).trim()] = line.slice(i + 1).trim(); }
  }
  return rules;
}
function headersFor(rules, pathname) {
  const out = {};
  for (const r of rules) {
    const s = r.spec;
    const hit = s === '/*' || s === pathname || (s.endsWith('/*') && pathname.startsWith(s.slice(0, -1)));
    if (hit) Object.assign(out, r.headers);
  }
  return out;
}

const RULES = loadHeaders(ROOT);
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://127.0.0.1');
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
  let file = path.join(ROOT, p);
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) && !path.extname(file) && fs.existsSync(file + '.html')) file += '.html';
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('404'); return;
  }
  const ext = path.extname(file).toLowerCase();
  const hs = { 'Content-Type': MIME[ext] || 'application/octet-stream', ...headersFor(RULES, u.pathname) };
  res.writeHead(200, hs);
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(PORT, '127.0.0.1', r));

const _pw = await import(pathToFileURL(PW).href);
const chromium = _pw.chromium || _pw.default.chromium;
const browser = await chromium.launch({
  executablePath: CHROME || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-features=CalculateNativeWinOcclusion'],
});

const PROBE = () => {
  window.__probe = { cls: 0, clsShifts: [], clsLargest: 0, lcp: null, longTasks: [], longTaskMs: 0,
    gridFirst: null, gridAtDCL: null, frames: 0, jsExecMs: 0, boot: performance.now() };
  const P = window.__probe;
  try {
    new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) {
      P.cls += e.value; P.clsLargest = Math.max(P.clsLargest, e.value);
      if (e.value > 0.001) P.clsShifts.push({ v: +e.value.toFixed(5), t: Math.round(e.startTime),
        src: (e.sources || []).slice(0, 2).map(s => s.node ? (s.node.className || s.node.nodeName) : '?') });
    } }).observe({ type: 'layout-shift', buffered: true });
  } catch (e) {}
  try { new PerformanceObserver(l => { const es = l.getEntries(); if (es.length) P.lcp = { t: Math.round(es.at(-1).startTime), size: es.at(-1).size, el: es.at(-1).element ? (es.at(-1).element.className || es.at(-1).element.tagName) : null }; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
  try { new PerformanceObserver(l => { for (const e of l.getEntries()) { P.longTasks.push({ t: Math.round(e.startTime), d: Math.round(e.duration) }); P.longTaskMs += e.duration; } }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  const tick = () => {
    P.frames++;
    const g = document.getElementById('grid');
    if (g && !P.gridFirst && g.children.length > 0) {
      const c = g.querySelector('.card');
      P.gridFirst = { t: Math.round(performance.now()), n: g.children.length,
        top: c ? Math.round(c.getBoundingClientRect().top) : null, docH: Math.round(document.documentElement.scrollHeight) };
    }
    if (P.frames < 2400) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  document.addEventListener('DOMContentLoaded', () => {
    const g = document.getElementById('grid');
    if (g) { const c = g.querySelector('.card');
      P.gridAtDCL = { n: g.children.length, top: c ? Math.round(c.getBoundingClientRect().top) : null, docH: Math.round(document.documentElement.scrollHeight) }; }
  });
};

async function run(name, cfg) {
  const ctx = await browser.newContext({ viewport: cfg.viewport, deviceScaleFactor: 1,
    isMobile: !!cfg.mobile, hasTouch: !!cfg.mobile, userAgent: cfg.ua });
  await ctx.addInitScript(PROBE);
  const page = await ctx.newPage();
  const reqs = [];
  page.on('response', r => { const e = new URL(r.url()).pathname;
    if (!/^data:|^blob:/.test(r.url())) reqs.push({ p: e, s: r.status(), ct: (r.headers()['content-type'] || '').split(';')[0],
      cc: r.headers()['cache-control'] || null, len: Number(r.headers()['content-length'] || 0) }); });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cfg.cpu });
  const t0 = Date.now();
  await page.goto('http://127.0.0.1:' + PORT + cfg.route, { waitUntil: 'load', timeout: 60000 }).catch(e => console.log('nav:', e.message));
  await page.waitForTimeout(cfg.settle);
  const m = await page.evaluate(() => {
    const P = window.__probe; const q = s => document.querySelectorAll(s);
    const g = document.getElementById('grid');
    const c = g && g.querySelector('.card');
    const f = document.querySelector('.focus');
    const glAll = q('a.gl'); let glHref = 0; glAll.forEach(a => { if (a.getAttribute('href')) glHref++; });
    const pre = document.querySelector('link[rel=preload]');
    let preCount = 0; document.querySelectorAll('link[rel=preload]').forEach(l => preCount++);
    const scripts = [...document.querySelectorAll('script[src]')];
    const paint = performance.getEntriesByType('paint').find(e => e.name === 'first-contentful-paint');
    return {
      cls: +P.cls.toFixed(4), clsLargest: +P.clsLargest.toFixed(4), clsShifts: P.clsShifts.slice(0, 12),
      lcp: P.lcp, longTasks: P.longTasks, longTaskCount: P.longTasks.length, longTaskMs: Math.round(P.longTaskMs),
      fcp: paint ? Math.round(paint.startTime) : null,
      gridFirst: P.gridFirst, gridAtDCL: P.gridAtDCL,
      gridNow: { n: g ? g.children.length : 0, top: c ? Math.round(c.getBoundingClientRect().top) : null,
        docH: Math.round(document.documentElement.scrollHeight) },
      focus: f ? { h: Math.round(f.getBoundingClientRect().height) } : null,
      counts: {
        glTotal: glAll.length, glHref: +glHref, glNoHref: glAll.length - glHref,
        preload: preCount, scripts: scripts.length,
        scriptsDefer: scripts.filter(s => s.hasAttribute('defer')).length,
        h2: q('h2').length, inlineStyleAttrs: q('[style]').length,
        guidesHidden: (() => { const e = document.getElementById('guides'); return e ? !!e.hidden : null; })(),
        loadMoreHidden: (() => { const e = document.getElementById('loadMoreWrap'); return e ? !!e.hidden : null; })(),
      },
      text: { statNum: (document.querySelector('.stat .num') || {}).textContent || null,
        statLbl: (document.querySelector('.stat .lbl') || {}).textContent || null,
        count: (document.getElementById('count') || {}).textContent || null },
      fontsLoaded: document.fonts ? document.fonts.status : null,
    };
  });
  m.walls = { navToSettleMs: Date.now() - t0 };
  m.requests = { total: reqs.length,
    totalBytes: reqs.reduce((a, r) => a + r.len, 0),
    byType: reqs.reduce((a, r) => ((a[r.ct] = (a[r.ct] || 0) + 1), a), {}),
    immutable: reqs.filter(r => /immutable/.test(r.cc || '')).length,
    nocache: reqs.filter(r => !r.cc).length,
    failed: reqs.filter(r => r.s >= 400).map(r => r.p + ' ' + r.s).slice(0, 10) };
  const shot = path.join(path.dirname(OUT), 'shots', name + '.png');
  fs.mkdirSync(path.dirname(shot), { recursive: true });
  await page.screenshot({ path: shot, fullPage: false });
  await ctx.close();
  return m;
}

const DESKTOP = { route: '/', viewport: { width: 1440, height: 900 }, cpu: 4, settle: 5000 };
const MOBILE = { route: '/', viewport: { width: 390, height: 844 }, cpu: 4, settle: 5000, mobile: true,
  ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' };

const result = { label: LABEL, root: ROOT, generatedAt: new Date().toISOString(),
  headersRules: RULES.length, desktop: {}, mobile: {} };
result.desktop = await run(LABEL + '-desktop', DESKTOP);
result.mobile = await run(LABEL + '-mobile', MOBILE);
fs.writeFileSync(OUT, JSON.stringify(result, null, 2));
console.log(JSON.stringify({ label: LABEL,
  desktop: { CLS: result.desktop.cls, lcp: result.desktop.lcp && result.desktop.lcp.t, fcp: result.desktop.fcp,
    longtask: result.desktop.longTaskMs, reqs: result.desktop.requests.total, bytes: result.desktop.requests.totalBytes,
    glNoHref: result.desktop.counts.glNoHref, docH: result.desktop.gridNow.docH, gridTopDCL: result.desktop.gridAtDCL && result.desktop.gridAtDCL.top, gridN_DCL: result.desktop.gridAtDCL && result.desktop.gridAtDCL.n },
  mobile: { CLS: result.mobile.cls, lcp: result.mobile.lcp && result.mobile.lcp.t, glNoHref: result.mobile.counts.glNoHref, docH: result.mobile.gridNow.docH } }, null, 2));
await browser.close();
server.close();
