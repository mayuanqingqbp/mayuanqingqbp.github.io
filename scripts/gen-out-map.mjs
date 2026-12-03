// scripts/gen-out-map.mjs —— 生成 data/out-map.json：/api/out/<id> 点击跳转表。
// 消费方是 Cloudflare Worker kaibang-api：它抓取 https://kaibang.net/data/out-map.json
// 并缓存进 CLICKS KV（24h TTL），/api/out/<id> 命中即计数 +1 并 302 到目标地址。
// 周报邮件里的外链一律走 /api/out/<slug>，月度点击数据即「试水位」档位承诺的反馈口径。
// id 口径 = 工具页 slug（与 build-static.ps1 / gen-feed.mjs 的 Slugify、去重规则完全一致）；
// Worker 的 id 正则是 ^[a-z0-9._-]{1,80}$（不含 CJK），非 ASCII slug 一律不入表（实测 500 条全 ASCII）。
// target 口径：官网 official 优先；无官网且非闭源 → GitHub 仓库页；
// 闭源对照条目（lic:"Proprietary"）绝不能发 GitHub 地址——与 check-build 第 6 节下载区白名单同一口径，
// 没有官网就跳过（不给闭源条目造跳转）。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'tools-data.js');
const OUT = path.join(ROOT, 'data', 'out-map.json');

// 与 build-static.ps1 的 Slugify 完全一致
function slugify(s) {
  let x = s.toLowerCase();
  x = x.replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '');
  if (x.length > 64) x = x.slice(0, 64);
  if (!x) x = 'tool';
  return x;
}

// 加载 tools-data.js（const DATA / const NICHE，纯数据无依赖）
const src = fs.readFileSync(DATA_FILE, 'utf8');
const { DATA, NICHE } = new Function(src + '\nreturn { DATA, NICHE };')();
const all = [...DATA, ...NICHE];

// slug 分配：文件顺序 + 冲突加 -2/-3（与 PS 端 while 循环一致）
const used = new Set();
for (const d of all) {
  const base = slugify(String(d.name));
  let s = base, n = 2;
  while (used.has(s)) { s = `${base}-${n}`; n++; }
  used.add(s);
  d._slug = s;
}

const GH_FORM = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
const ID_FORM = /^[a-z0-9._-]{1,80}$/;
const map = {};
let noTarget = 0, closedSkip = 0, badId = 0;
for (const d of all) {
  const official = String(d.official || '').trim();
  const repo = String(d.repo || '').trim();
  const closed = String(d.lic || '') === 'Proprietary';
  let target = '';
  if (/^https:\/\/[^\s"]+$/.test(official)) target = official;
  else if (!closed && GH_FORM.test(repo)) target = 'https://github.com/' + repo;
  if (!target) { if (closed) closedSkip++; else noTarget++; continue; }
  if (!ID_FORM.test(d._slug)) { badId++; continue; }
  if (map[d._slug]) continue; // slug 已去重，这行只是防御
  map[d._slug] = target;
}

const sorted = {};
for (const k of Object.keys(map).sort()) sorted[k] = map[k];
fs.writeFileSync(OUT, JSON.stringify(sorted, null, 1) + '\n', 'utf8');
console.log(`[gen-out-map] 写入 ${Object.keys(sorted).length}/${all.length} 条（跳过：无目标 ${noTarget}、闭源无官网 ${closedSkip}、非 ASCII slug ${badId}）`);
