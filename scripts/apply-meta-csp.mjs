#!/usr/bin/env node
// P0-A: 为全部 *.html 注入 CSP meta（GitHub Pages 无法由仓库文件下发响应头，
// meta 是唯一能在 Pages 上生效的 CSP 载体；frame-ancestors 不支持于 meta，
// 点击劫持防护已由 html meta + 站点无表单嵌入需求兜底，迁到真头平台后再补）。
// CSP 为 csp-audit*.mjs 全量审计后的定稿：
//   - script-src 'self'  ：全站 0 个内联 <script>、0 个内联事件处理器
//   - style-src 'self'   ：全站 0 个 <style> 块、0 个 style= 属性（本次复扫确认）
//   - img-src 'self' data:：存在 data: URI 占位图
//   - connect-src 'self' + 两个白名单域：app.js 正常走同源 /data/*.json，但 GitHub 搜索兜底
//     会打 https://api.github.com（app.js:143）；subscribe.js 生产后端是 https://api.kaibang.net。
//     只写 'self' 会把这两条真实链路封死，所以必须显式放行。口径与 build-static.ps1 一致。
// 幂等：已含 Content-Security-Policy 的文件跳过。
import fs from 'node:fs';
import path from 'node:path';

const SITE = path.resolve(process.argv[2] || 'work/site');
const WRITE = process.argv.includes('--write');
const CSP = "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.github.com https://api.kaibang.net; base-uri 'self'; form-action 'self'; object-src 'none'";
if (CSP.includes('frame-ancestors')) { console.error('meta CSP 不支持 frame-ancestors'); process.exit(2); }

const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (/\.html$/.test(e.name)) files.push(p);
  }
})(SITE);

let injected = 0, skipped = 0, noCharset = [];
for (const f of files) {
  const txt = fs.readFileSync(f, 'utf8');
  if (/Content-Security-Policy/i.test(txt)) { skipped++; continue; }
  const m = txt.match(/<meta charset="utf-8"\s*\/?>\r?\n/i);
  if (!m) { noCharset.push(path.relative(SITE, f)); continue; }
  const nl = m[0].includes('\r\n') ? '\r\n' : '\n';
  const out = txt.replace(m[0], m[0] + '<meta http-equiv="Content-Security-Policy" content="' + CSP + '">' + nl);
  if (WRITE) fs.writeFileSync(f, out);
  injected++;
}
console.log(JSON.stringify({ write: WRITE, html: files.length, injected, skippedAlreadyHavingCsp: skipped, missingCharset: noCharset.slice(0, 10) }, null, 2));
if (noCharset.length) process.exit(3);
