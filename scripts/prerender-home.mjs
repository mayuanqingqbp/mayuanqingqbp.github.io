// P1-A: bake the rendered first screen of index.html back into the file.
//
// Renders the home page in headless Chromium (after app.js has rendered the
// curated grid, the FOCUS banner and the trend strip), then writes the rendered
// markup back into index.html between stable markers so crawlers and no-JS
// clients get real content, and so the JS re-render at ~2s becomes a visual
// no-op (same DOM => no layout shift => CLS stays near zero).
//
//   node scripts\prerender-home.mjs <siteDir>            dry run, prints report
//   node scripts\prerender-home.mjs <siteDir> --write    apply to index.html
//
// Baked regions (all idempotent via markers or id-scoped regex):
//   1. #grid        -> <!-- prerender:cards:start --> ... <!-- prerender:cards:end -->
//   2. #trendStrip  -> chips + hidden removed
//   3. #count       -> "共 N 个软件"
//   4. focus fields -> focusName/focusDesc/focusMeta/focusCta/focusNo/focusPos/focusTile
//      focusDots is deliberately NOT baked: initFocus() APPENDS its dots to the container,
//      so baked dots would accumulate at runtime (5 baked + 5 appended = 10). Leave it empty.
//
// Deterministic inputs only (tools-data.js, icons.js, trending-day.json,
// sponsors.js are all repo-static). OS-dependent download button labels and
// localStorage state (fav/compare) may differ per visitor; those only change
// text inside fixed-size boxes, never layout.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const args = process.argv.slice(2);
const dir = path.resolve(args[0] || '.');
const WRITE = args.includes('--write');
const pi = args.indexOf('--port');
const PORT = Number(pi >= 0 ? args[pi + 1] : 8129);
// Playwright / Chromium resolution (no hard-coded machine path required).
// Override with PLAYWRIGHT_CORE=<path to playwright-core/index.js> and CHROME_PATH=<chrome.exe>.
// Otherwise: node resolution from this repo, then a local Playwright browser install, else undefined
// (undefined lets Playwright pick its own bundled browser).
const PW = resolvePw();
const CHROME = resolveChrome();

function resolvePw() {
  if (process.env.PLAYWRIGHT_CORE) return process.env.PLAYWRIGHT_CORE;
  try { return createRequire(import.meta.url).resolve("playwright-core"); } catch {}
  try { return createRequire(import.meta.url).resolve("playwright"); } catch {}
  return "E:/ChatGPT/kaibang-audit/pw/node_modules/playwright-core/index.js";
}

function resolveChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const roots = [
    process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, "ms-playwright"),
    process.env.HOME && path.join(process.env.HOME, ".cache", "ms-playwright"),
  ].filter(Boolean);
  const bins = [
    "chrome-win64/chrome.exe", "chrome-win/chrome.exe",
    "chrome-linux/chrome", "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
  ];
  for (const root of roots) {
    let dirs = [];
    try { dirs = fs.readdirSync(root).filter((d) => /^chromium/.test(d)).sort().reverse(); } catch { continue; }
    for (const d of dirs) for (const b of bins) {
      const p = path.join(root, d, b);
      if (fs.existsSync(p)) return p;
    }
  }
  return undefined;
}
const NL = '\r\n'; // index.html is pure CRLF

const MIME = {
  '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.mjs':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml',
  '.png':'image/png', '.webp':'image/webp', '.avif':'image/avif', '.ico':'image/x-icon',
  '.woff2':'font/woff2', '.txt':'text/plain; charset=utf-8', '.xml':'application/xml; charset=utf-8',
};

function startServer(root, port) {
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    let p = decodeURIComponent(u.pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(root, p);
    if (!file.startsWith(root)) { res.writeHead(403); res.end('no'); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('404'); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => srv.listen(port, '127.0.0.1', () => resolve(srv)));
}

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function main() {
  const indexPath = path.join(dir, 'index.html');
  if (!fs.existsSync(indexPath)) throw new Error('index.html not found under ' + dir);
  const raw = fs.readFileSync(indexPath);
  if (raw[0] === 0xEF && raw[1] === 0xBB && raw[2] === 0xBF) throw new Error('index.html has a BOM; abort');
  const html = raw.toString('utf8');
  const crlf = (html.match(/\r\n/g) || []).length;
  const loneLf = (html.match(/(?<!\r)\n/g) || []).length;
  if (loneLf > crlf) throw new Error(`index.html is not CRLF-dominant (crlf=${crlf} lf=${loneLf}); abort`);

  const srv = await startServer(dir, PORT);
  const _pw = await import(pathToFileURL(PW).href);
    const chromium = _pw.chromium || _pw.default.chromium;
  const browser = await chromium.launch({
    executablePath: CHROME || undefined,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-features=CalculateNativeWinOcclusion'],
  });
  let data;
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(`http://127.0.0.1:${PORT}/index.html`, { waitUntil: 'load', timeout: 30000 });
    await page.waitForFunction(() => {
      const g = document.getElementById('grid');
      const c = document.getElementById('count');
      const fn = document.getElementById('focusName');
      const ts = document.getElementById('trendStrip');
      return !!(g && g.querySelectorAll('.card').length >= 40 && g.querySelector('.theme-band')
        && c && /\u5171\s*\d+\s*\u4e2a\u8f6f\u4ef6/.test(c.textContent || '')
        && fn && fn.textContent.trim().length > 0
        && ts && !ts.hidden && ts.querySelector('.tr-item'));
    }, null, { timeout: 30000 });
    data = await page.evaluate(() => {
      const g = document.getElementById('grid');
      const $ = (id) => document.getElementById(id);
      return {
        gridHTML: g.innerHTML,
        gridMode: g.dataset.mode || 'cards',
        count: $('count').textContent.trim(),
        trendHTML: $('trendStrip').innerHTML,
        focusName: $('focusName').textContent,
        focusDesc: $('focusDesc').textContent,
        focusMeta: $('focusMeta').innerHTML,
        focusCtaHref: $('focusCta').getAttribute('href') || '',
        focusNo: $('focusNo').textContent,
        focusPos: $('focusPos').textContent,
        focusTile: $('focusTile').innerHTML,
        hasSlot: !!g.querySelector('.mz-slot'),
        hasBand: !!g.querySelector('.theme-band'),
        cards: g.querySelectorAll('.card').length,
      };
    });
  } finally {
    await browser.close();
    srv.close();
  }

  // ---- assertions -----------------------------------------------------------
  const problems = [];
  if (data.cards < 40) problems.push(`only ${data.cards} cards rendered`);
  if (!data.hasBand) problems.push('theme-band missing (default view should insert it)');
  if (!/^\u5171\s*\d+\s*\u4e2a\u8f6f\u4ef6$/.test(data.count)) problems.push('count text unexpected: ' + data.count);
  if (!data.focusName.trim()) problems.push('focusName empty');
  if (!data.focusCtaHref) problems.push('focusCta href empty');
  if (!data.trendHTML.includes('tr-item')) problems.push('trend strip chips missing');
  if (!data.gridHTML.includes('class="card')) problems.push('gridHTML has no cards');
  if (!data.hasSlot) console.log('note: no .mz-slot (sponsors disabled) - nothing to bake there');
  if (problems.length) { console.error('ABORT: ' + problems.join('; ')); process.exit(2); }

  // ---- rewrite --------------------------------------------------------------
  let out = html;
  const START = '<!-- prerender:cards:start -->';
  const END = '<!-- prerender:cards:end -->';

  if (out.includes(START)) {
    const re = new RegExp('(' + escRe(START) + ')[\\s\\S]*?(' + escRe(END) + ')');
    if (!re.test(out)) throw new Error('prerender markers present but pair is broken');
    out = out.replace(re, (_, a, b) => a + NL + data.gridHTML + NL + b);
  } else {
    const target = '<div class="grid" id="grid"></div>';
    if (!out.includes(target)) throw new Error('grid placeholder <div class="grid" id="grid"></div> not found');
    out = out.replace(target,
      '<div class="grid" id="grid" data-mode="' + data.gridMode + '">' + NL + START + NL + data.gridHTML + NL + END + NL + '</div>');
  }

  // trend strip: drop `hidden`, insert chips
  {
    const re = /(<div class="trend-strip" id="trendStrip" role="group")(\s+hidden)?([^>]*>)([\s\S]*?)(<\/div>)/;
    if (!re.test(out)) throw new Error('trendStrip element not found');
    out = out.replace(re, (_, a, _h, c, _inner, e) => a + c + data.trendHTML + e);
  }

  // count
  {
    const re = /(<span class="result-count" id="count" role="status" aria-live="polite">)([\s\S]*?)(<\/span>)/;
    if (!re.test(out)) throw new Error('count element not found');
    out = out.replace(re, (_, a, _i, c) => a + data.count + c);
  }

  // focus fields
  const focusMap = [
    ['focusName', 'div', data.focusName],
    ['focusDesc', 'p', data.focusDesc],
    ['focusMeta', 'div', data.focusMeta],
    ['focusNo', 'div', data.focusNo],
    ['focusPos', 'span', data.focusPos],
    ['focusTile', 'div', data.focusTile],
  ];
  for (const [id, tag, content] of focusMap) {
    const re = new RegExp('(<[^>]+\\bid="' + id + '"[^>]*>)([\\s\\S]*?)(</' + tag + '>)');
    if (!re.test(out)) throw new Error('focus field #' + id + ' not found');
    out = out.replace(re, (_, a, _i, c) => a + content + c);
  }
  {
    const re = /(<a class="hero-btn" id="focusCta" href=")[^"]*(")/;
    if (!re.test(out)) throw new Error('focusCta not found');
    out = out.replace(re, (_, a, b) => a + data.focusCtaHref + b);
  }

  if (out === html) { console.log('NO CHANGE'); process.exit(3); }

  console.log(JSON.stringify({
    write: WRITE,
    cards: data.cards,
    hasBand: data.hasBand,
    hasSlot: data.hasSlot,
    count: data.count,
    focusName: data.focusName,
    focusCta: data.focusCtaHref,
    trendChips: (data.trendHTML.match(/tr-item/g) || []).length,
    bytesBefore: html.length,
    bytesAfter: out.length,
    delta: out.length - html.length,
  }, null, 2));

  if (WRITE) {
    fs.writeFileSync(indexPath, out, 'utf8'); // no BOM, CRLF preserved outside baked regions
    console.log('WROTE ' + indexPath);
  }
}

main().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
