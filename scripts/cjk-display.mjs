/* 中文展示字子集用字表生成器
 *
 * 站点用 var(--display) 的只有标题类文案（h1/h2/h3、区块标签、卡名、弹窗标题、
 * 热榜条目名……），正文一律 --body。中文展示字（Noto Sans SC 900 子集）只为这些
 * 字面存在，所以用字表要从「真正加载这套字体的页面」里取，而不是从源数据猜：
 *   - index.html / sponsor.html（手写页，site.css 里才有 @font-face）
 *   - assets/app.js、assets/tools.js、assets/monetize.js 里写死在展示类上的中文短串
 * 生成页（tools/、categories/、guides/、all-tools.html、404.html）通过 tools.css 的
@font-face 加载同一套子集（h1/h2/分类卡名都走展示字），所以生成页标题类文案同样计入扫描。
 *
 * 用法：
 *   node scripts/cjk-display.mjs            # 打印统计，写 scripts/cjk-title-charset.txt
 *   node scripts/cjk-display.mjs --check    # 只校验：展示文案里是否有用字超出清单（超了退出码 1）
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const MANIFEST = path.join(ROOT, 'scripts', 'cjk-title-charset.txt');
const CHECK = process.argv.includes('--check');

// 落在 --display 上的选择器（与 site.css / tools.css 保持一致）
const DISPLAY_TAGS = new Set(['H1', 'H2', 'H3']);
const DISPLAY_CLASS = /(section-label|card-name|dl-h1|dl-name|mh-name|row-name|cc-name|empty|big|brand|gh-link|hero-btn|sponsor-btn|stat|num|cmp-head|ov-title|doc-head|cat-card)/;

const RANGES = [
  [0x3000, 0x303f], [0x3400, 0x4dbf], [0x4e00, 0x9fff],
  [0xf900, 0xfaff], [0xfe10, 0xfe1f], [0xff00, 0xffef],
];
const isCJK = (ch) => {
  const cp = ch.codePointAt(0);
  return RANGES.some(([a, b]) => cp >= a && cp <= b);
};

const htmlFiles = [];
for (const f of ['index.html', 'sponsor.html', 'all-tools.html', '404.html', 'alternatives.html']) {
  const p = path.join(ROOT, f);
  if (fs.existsSync(p)) htmlFiles.push(p);
}
// 生成页同样加载展示字（"全部开源工具索引"的「引」曾漏出子集）：逐目录扫描标题类文案
for (const dir of ['tools', 'categories', 'guides', 'alternatives']) {
  const d = path.join(ROOT, dir);
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d)) if (f.endsWith('.html')) htmlFiles.push(path.join(d, f));
}

const found = new Set();
const strip = (s) => s.replace(/<[^>]*>/g, ' ');
for (const f of htmlFiles) {
  const src = fs.readFileSync(f, 'utf8');
  // 1) 标题标签
  for (const m of src.matchAll(/<(h1|h2|h3)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    for (const ch of strip(m[2])) if (isCJK(ch)) found.add(ch);
  }
  // 2) 展示类 class 的文本节点
  for (const m of src.matchAll(/<(\w+)[^>]*class="[^"]*(?:section-label|card-name|dl-h1|dl-name|mh-name|row-name|cc-name|ov-title|empty|big|cmp-head)[^"]*"[^>]*>([\s\S]{0,400}?)<\/\1>/gi)) {
    for (const ch of strip(m[2])) if (isCJK(ch)) found.add(ch);
  }
}
// 3) 前端脚本里写死的中文短串（这些会渲染进展示类；整句文案属于正文，不进子集）
for (const f of ['assets/app.js', 'assets/tools.js', 'assets/monetize.js']) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) continue;
  const src = fs.readFileSync(p, 'utf8');
  for (const m of src.matchAll(/['"`]([^'"`\n]*[\u3000-\u9fff][^'"`\n]*)['"`]/g)) {
    const s = m[1];
    if (s.length > 24) continue;            // 长句 = 正文，走 --body
    if (/[。！？；]/.test(s)) continue;      // 带句读的 = 正文
    for (const ch of s) if (isCJK(ch)) found.add(ch);
  }
}

// 4) 数据里的工具名会渲染进 .card-name / .dl-name / .mh-name / .row-name（展示字），
//    正文（desc/intro/features）走 --body，不计入。
const dataPath = path.join(ROOT, 'data', 'tools-data.js');
if (fs.existsSync(dataPath)) {
  const src = fs.readFileSync(dataPath, 'utf8');
  for (const m of src.matchAll(/[\{,\s]name:\s*['"`]([^'"`]+)['"`]/g)) {
    for (const ch of m[1]) if (isCJK(ch)) found.add(ch);
  }
}

const chars = [...found].sort((a, b) => a.codePointAt(0) - b.codePointAt(0));
const text = chars.join('');

if (CHECK) {
  const have = new Set(fs.readFileSync(MANIFEST, 'utf8').replace(/\s+/g, ''));
  const missing = chars.filter((c) => !have.has(c));
  if (missing.length) {
    console.error(`CJK subset coverage: ${missing.length} glyph(s) used in display text are NOT in ${path.basename(MANIFEST)}`);
    console.error('  ' + missing.join(' '));
    console.error('  -> 用 scripts/subset-cjk.py 重新生成字体与清单');
    process.exit(1);
  }
  console.log(`CJK subset coverage OK: ${chars.length} display glyphs, all in manifest (${have.size})`);
  process.exit(0);
}

fs.writeFileSync(MANIFEST, text + '\n');
console.log(`display CJK glyphs: ${chars.length}  ->  ${path.relative(ROOT, MANIFEST)}  (${Buffer.byteLength(text)} B)`);
