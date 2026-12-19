#!/usr/bin/env node
// 复刻 scripts/build-static.ps1（L1417-1478）的 SW 生成逻辑：PRECACHE 构造 + CACHE 版本哈希。
// 手工维护 sw.js 时用它保证与生成器等价，避免出现只有构建机才知道的版本号。
//
// 用法:
//   node scripts/sw-version.mjs <siteDir>            # 只校验并试算（dry-run）
//   node scripts/sw-version.mjs <siteDir> --write    # 校验后落盘
//
// 已核实的事实（2026-12，仓库 HEAD）：
//   - sw.js 全文为 LF、无尾换行；swLogic 与 build-static.ps1 里的 @'  here-string 逐字节一致。
//   - Get-ShortHash = SHA256(文件字节) 十六进制小写前 10 位。
//   - 仓库里已提交的 CACHE 值是陈旧的：sw.js 在初始导入时生成，之后 data/trending-*.json 被
//     [skip ci] 的快照刷新提交改过却没重算版本号。因此本脚本不追求复现旧值，而是给出
//     “此刻跑一次 build-static.ps1 会得到什么”，这正是手改 sw.js 应该对齐的目标。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const shortHash = (file) => sha(fs.readFileSync(file)).slice(0, 10);

const site = process.argv[2];
if (!site) { console.error('need <siteDir>'); process.exit(2); }
const write = process.argv.includes('--write');

const swPath = path.join(site, 'sw.js');
const swText = fs.readFileSync(swPath, 'utf8');
const head = swText.match(/const CACHE='([^']+)';\r?\nconst PRECACHE=\[\r?\n([\s\S]*?)\r?\n\];\r?\n/);
if (!head) { console.error('sw.js 不符合生成器结构'); process.exit(1); }
const declared = head[1];
const filePrecache = head[2].split(/\r?\n/).map(l => l.trim().replace(/,$/, '')).filter(Boolean).map(l => JSON.parse(l));
const swLogic = swText.slice(head.index + head[0].length);

// ---- 从仓库现状复刻 PRECACHE（与 build-static.ps1 L1421-1434 同构）----
const idx = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
const pick = (p) => filePrecache.find((u) => u.startsWith(p));
const fixed = ['/', '/index.html', '/all-tools.html', '/404.html', '/sponsor.html',
  '/manifest.webmanifest', '/favicon.svg', '/apple-touch-icon.png',
  pick('/assets/tools.css?'), pick('/assets/static.js?')];
const dirList = (d, re) => fs.readdirSync(path.join(site, d)).filter((f) => re.test(f)).sort().map((f) => '/' + d + '/' + f);
const dataDir = path.join(site, 'data');
const trendFiles = fs.readdirSync(dataDir).filter((f) => /^trending-.*\.json$/.test(f)).sort();
const urls = [...idx.matchAll(/\/(?:assets|data|fonts)\/[A-Za-z0-9._-]+\?v=[0-9a-z]+/g)]
  .map((x) => x[0]).filter((v, i, a) => a.indexOf(v) === i);

const raw = [...fixed,
  ...dirList('categories', /\.html$/), ...dirList('guides', /\.html$/),
  ...urls, ...trendFiles.map((f) => '/data/' + f)];
const precache = raw.filter((v, i, a) => a.findIndex((x) => x.toLowerCase() === v.toLowerCase()) === i);

const same = (a, b) => a.length === b.length && a.every((v, i) => v.toLowerCase() === b[i].toLowerCase());
const onlyScratch = precache.filter((u) => !filePrecache.some((x) => x.toLowerCase() === u.toLowerCase()));
const onlyFile = filePrecache.filter((u) => !precache.some((x) => x.toLowerCase() === u.toLowerCase()));
console.log(`file PRECACHE=${filePrecache.length}  reconstructed=${precache.length}`);
if (onlyFile.length) console.log('仅在文件里:', onlyFile.join(', '));
if (onlyScratch.length) console.log('仅在建构结果里(新资源，待插入):', onlyScratch.join(', '));
// 集合完全相同（无增无删）但顺序不同：顺序由生成器扫描 index.html 的先后决定，
// 增删 preload/script 标签会合法改变它，此时对齐到建构结果顺序即可。
const setsEqual = precache.length === filePrecache.length && !onlyFile.length && !onlyScratch.length;
if (!same(precache, filePrecache) && !onlyScratch.length && !setsEqual) {
  console.error('构造结果与文件不一致且没有新增项，先对齐生成器再改'); process.exit(3);
}
if (!same(precache, filePrecache) && setsEqual) {
  console.log('注：条目集合一致，仅顺序不同（index.html 资源顺序变化），按生成器顺序落盘');
}
if (onlyFile.length && onlyFile.some((u) => !/trending/.test(u))) {
  console.error('文件里出现了构造不到的条目，先对齐生成器再改'); process.exit(3);
}

const trendHash = trendFiles
  .map((f) => '|trending-' + f + '=' + shortHash(path.join(dataDir, f))).join('');
const version = (list) => sha(Buffer.from(list.join('|') + trendHash + '###' + swLogic, 'utf8')).slice(0, 12);

console.log(`declared ${declared}  with-current-inputs ${version(precache)}  (旧值陈旧：sw.js 生成后 trending 快照又被刷新过)`);
const newVer = version(precache);
if (!write) { console.log('dry-run（加 --write 落盘）'); process.exit(0); }
const body = precache.map((u) => '  ' + JSON.stringify(u)).join(',\n');
const out = swText.replace(head[0], `const CACHE='kaibang-v2-${newVer}';\nconst PRECACHE=[\n${body}\n];\n`);
fs.writeFileSync(swPath, out, 'utf8');
console.log(`written: CACHE=kaibang-v2-${newVer}, PRECACHE=${precache.length} URLs`);
