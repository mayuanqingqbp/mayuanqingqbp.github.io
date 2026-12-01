// scripts/gen-feed.mjs —— 从 data/tools-data.js 生成静态 RSS（feed.xml，站点根目录）。
// 口径与 build-static.ps1 对齐：Slugify/去重规则一致；pubDate 用数据源最后提交日
// （与工具页「更新」日、sitemap lastmod 同源，见 60c95ec 的统一口径），不用文件 mtime。
// 本地跑：node scripts/gen-feed.mjs；CI：trending.yml cron 每 4h 顺带重建（数据不变则内容不变）。
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.join(import.meta.dirname, '..');
const DATA_FILE = path.join(ROOT, 'data', 'tools-data.js');
const OUT = path.join(ROOT, 'feed.xml');

// 与 build-static.ps1 的 $CATS 标签保持一致（check-build 会核对分类集合）
const CAT_LABEL = {
  dev: '开发工具', ai: 'AI 与数据', design: '设计与创意', sys: '系统工具',
  prod: '效率与办公', net: '网络与安全', media: '媒体与娱乐', host: '自托管/NAS',
};

// 与 build-static.ps1 的 Slugify 完全一致
function slugify(s) {
  let x = s.toLowerCase();
  x = x.replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '');
  if (x.length > 64) x = x.slice(0, 64);
  if (!x) x = 'tool';
  return x;
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

// 加载 tools-data.js（const DATA / const NICHE / const TAGS，纯数据无依赖）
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

// 内容日期口径：数据源最后提交日（CI 上 git 直接可用；本机 node spawn WindowsApps git 会被拒，
// 用 KAIBANG_DATA_DATE 由外部 shell 注入 `git log -1 --format=%cI -- data/tools-data.js` 的结果）。
let iso = process.env.KAIBANG_DATA_DATE || '';
if (!iso) {
  try {
    iso = execSync(`git log -1 --format=%cI -- "${path.relative(ROOT, DATA_FILE).replaceAll('\\', '/')}"`, { cwd: ROOT }).toString().trim();
    if (!iso) throw new Error('empty');
  } catch {
    iso = new Date(fs.statSync(DATA_FILE).mtimeMs).toISOString();
    console.warn('[gen-feed] git log 失败且未设 KAIBANG_DATA_DATE，回退文件 mtime：', iso);
  }
}
const pubDate = new Date(iso).toUTCString();

// 编辑手工条目（周报等）：data/feed-extra.json = [{title, link, description, pubDate(ISO)}]
// 置顶于工具条目之前；guid = link。缺文件 = 静默跳过。
let extra = [];
const EXTRA_FILE = path.join(ROOT, 'data', 'feed-extra.json');
if (fs.existsSync(EXTRA_FILE)) {
  try {
    extra = JSON.parse(fs.readFileSync(EXTRA_FILE, 'utf8'));
    if (!Array.isArray(extra)) throw new Error('not an array');
  } catch (e) {
    console.warn('[gen-feed] data/feed-extra.json 解析失败，忽略手工条目：', e.message);
    extra = [];
  }
}
const extraItems = extra.map(x => `    <item>
      <title>${esc(x.title)}</title>
      <link>${esc(x.link)}</link>
      <guid isPermaLink="true">${esc(x.link)}</guid>
      <category>周报</category>
      <description>${esc(x.description)}</description>
      <pubDate>${new Date(x.pubDate).toUTCString()}</pubDate>
    </item>`).join('\n');

const items = all.map(d => `    <item>
      <title>${esc(d.name)}</title>
      <link>https://kaibang.net/tools/${encodeURIComponent(d._slug)}.html</link>
      <guid isPermaLink="true">https://kaibang.net/tools/${encodeURIComponent(d._slug)}.html</guid>
      <category>${esc(CAT_LABEL[d.cat] || d.cat)}</category>
      <description>${esc(d.desc)}</description>
      <pubDate>${pubDate}</pubDate>
    </item>`).join('\n');

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>kaibang.net · 开源工具精选目录</title>
    <link>https://kaibang.net/</link>
    <atom:link href="https://kaibang.net/feed.xml" rel="self" type="application/rss+xml"/>
    <description>${all.length} 个人工精选的开源/免费工具，按 8 大类整理，每个工具都有独立介绍页。</description>
    <language>zh-CN</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <pubDate>${pubDate}</pubDate>
    <docs>https://www.rssboard.org/rss-specification</docs>
    <generator>kaibang gen-feed.mjs</generator>
${extraItems ? extraItems + '\n' : ''}${items}
  </channel>
</rss>
`;
fs.writeFileSync(OUT, xml, 'utf8');
console.log(`[gen-feed] ${all.length} items (DATA ${DATA.length} + NICHE ${NICHE.length}), pubDate=${pubDate} -> feed.xml (${xml.length} bytes)`);
