// scripts/gen-trending.mjs —— 由 GitHub Actions 定时运行（trending.yml），把热榜快照写成静态 JSON。
// 口径唯一真相源（前端 app.js 与 check-build.ps1 都以本文件为准校验）；
// 旧 Netlify functions/trending.mjs 已随 Netlify 失效移除（2026-12-26，历史副本见 scripts/trending-fn-legacy.mjs）。
// 本地跑：node scripts/gen-trending.mjs（匿名限额 10 次/分钟，3 个请求没问题；CI 里自动带 GITHUB_TOKEN）。
import fs from 'node:fs';
import path from 'node:path';
import { parseTrendingHtml } from './trending-parse.mjs';
import { evalFlags } from './trending-flags.mjs';
import { enrichMeta } from './trending-meta.mjs';

// 主数据源：github.com/trending 的日/周/月榜单（GitHub 官方对「热」的定义：窗口内涨星）。
// 原先只用 Search API 的「窗口内新建 + 当前星标」，实测「天」档最高只能设到 10★，
// 排出来全是个人的刷星候选，没有参考价值（2026-12-02 决定换源）。
// SINCE 对应 https://github.com/trending?since=daily|weekly|monthly。
const SINCE = { day: 'daily', week: 'weekly', month: 'monthly' };
// 兜底数据源（趋势榜抓不到时才用）的窗口与门槛，仍与前端 TREND_RANGES / trending.mjs RANGES 一致（check-build.ps1 校验三处）。
// day 定 10★ 是实测结果：200★ 在「近 1 天新建」里返回 0 条（100★/50★ 同样 0 条），「天」这档会空页。
const RANGES = { day: { days: 1, stars: 10 }, week: { days: 7, stars: 500 }, month: { days: 30, stars: 1500 } };
// 某个窗口当次返回空时（新建项目少 + 搜索索引有延迟），按档位往下让两档再试一次，
// 而不是整批失败。用的实际门槛写进 JSON 的 bar 字段，页面文案据此显示，不假装还是原门槛。
const FALLBACK_STARS = [1, 0.5, 0.25];

// 分类规则：必须与 assets/app.js / trending.mjs 三处保持一致（check-build.ps1 校验前端与函数两处）
const CATEGORIZE_RULES=[
  ['ai',['ai','llm','llms','agent','gpt','inference','diffusion','embedding','neural','machine learning','deep learning','chatbot','whisper','tts','transformer','openai','mistral','llama','rag','reasoning','multimodal','ollama','comfyui','langchain','huggingface','vector database','stable diffusion']],
  ['design',['design','figma','vector','canvas','3d','blender','gimp','whiteboard','diagram','drawing','photo','image-edit','image editor','sketch','illustrat','penpot','excalidraw','ux','krita','inkscape','svg','icon','font','color palette']],
  ['media',['video','audio','music','player','podcast','media','stream','ffmpeg','yt-dlp','mpv','vlc','spotify','youtube','subtitle','karaoke','lyrics','iptv','gallery','image viewer']],
  ['net',['network','security','vpn','proxy','tunnel','firewall','router','wifi','wireless','packet','sniff','nmap','dns','tls','ssl','password','credential','pentest','malware','wireguard','openvpn','clash','sing-box','nginx','caddy']],
  ['prod',['note','notes','todo','task','pdf','markdown','wiki','mindmap','calendar','office','spreadsheet','presentation','obsidian','joplin','logseq','anki','journal','planner','bookmark','writing','document','translate']],
  ['host',['self-host','selfhost','nas','homelab','proxmox','truenas','unraid','synology','nextcloud','jellyfin','home-assistant','homeassistant','rss','docker','container','kubernetes','k8s','portainer','authelia','traefik','seedbox']],
  ['dev',['editor','ide','compiler','debug','git','language','framework','api','code','lint','formatter','test','npm','cargo','regex','json','yaml']],
  ['sys',['server','sync','backup','monitor','filesystem','database','kernel','driver','disk','boot','system','terminal','shell','cli','process','cron','logging','syslog','benchmark','hardware','systemd','iso','registry']]
];
function categorize(name, desc, topics) {
  const t = ((name || '') + ' ' + (desc || '') + ' ' + (topics || []).join(' ')).toLowerCase();
  const has = kw => (kw.length<=2 && /^[a-z]+$/.test(kw))
    ? new RegExp('(^|[^a-z0-9])'+kw+'([^a-z0-9]|$)').test(t)
    : t.includes(kw);
  for (const pair of CATEGORIZE_RULES) { if (pair[1].some(has)) return pair[0]; }
  return 'dev';
}

const headers = {
  Accept: 'application/vnd.github+json',
  'User-Agent': 'kaibang-net',
  'X-GitHub-Api-Version': '2022-11-28',
};
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
// 抓 github.com/trending 要带浏览器样式请求头：默认的 node fetch UA 会被挡（本机实测直连超时）。
const HTML_HEADERS = {
  Accept: 'text/html,application/xhtml+xml',
  'Accept-Language': 'en-US,en;q=0.9',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
};

const OUT_DIR = path.join(import.meta.dirname, '..', 'data');

// Search API 偶发 403/429/5xx（二级限流、CI 出口 IP 抖动）。排班记录里 6 次有 3 次就是这样整批失败的：
// 一个请求失败 → 三个快照都不更新 → 前端继续显示上次快照（实测最长陈旧 8 小时以上）。
// 这里对可重试状态按 retry-after 或递增退避重试四次，网络异常同样重试。
const RETRYABLE = new Set([403, 429, 500, 502, 503, 504]);
const MAX_ATTEMPTS = 4;
async function searchWithRetry(api, range, attempt = 1) {
  let res = null, netErr = '';
  try {
    res = await fetch(api, { headers });
  } catch (e) {
    netErr = String(e && e.message ? e.message : e);
  }
  if (res && res.ok) return res.json();
  const why = res ? `${range}: github ${res.status}` : `${range}: 网络错误 ${netErr}`;
  const canRetry = !res || RETRYABLE.has(res.status);
  if (canRetry && attempt <= MAX_ATTEMPTS) {
    const hint = res ? Number(res.headers.get('retry-after')) : 0;
    const wait = Math.min(240000, (hint || 20 * attempt) * 1000);
    console.log(`  ${why} → ${Math.round(wait / 1000)}s 后重试（第 ${attempt}/${MAX_ATTEMPTS} 次）`);
    await new Promise(r => setTimeout(r, wait));
    return searchWithRetry(api, range, attempt + 1);
  }
  throw new Error(why + (canRetry ? `（重试 ${MAX_ATTEMPTS} 次仍失败）` : '（状态码不可重试）'));
}

// 趋势榜抓取：失败（网络 / 状态码 / 解析不出条目）重试三次后返回空数组，由 gen() 退回 Search API 口径。
// --file=day=<path> 可以用已存下的页面离线重生成（本机直连 github.com HTML 不稳时用）。
const TREND_ATTEMPTS = 3;
const MIN_TRENDING_ITEMS = 5;
const HTML_FILES = {};
for (const a of process.argv.slice(2)) {
  const m = /^--file=(day|week|month)=(.+)$/.exec(a);
  if (m) HTML_FILES[m[1]] = m[2];
}

async function fetchTrending(range, attempt = 1) {
  const file = HTML_FILES[range];
  if (file) {
    const html = fs.readFileSync(file, 'utf8');
    const items = parseTrendingHtml(html);
    console.log(`  ${range}: 用本地页面 ${file}（${html.length}B）解析出 ${items.length} 条`);
    return items;
  }
  const url = 'https://github.com/trending?since=' + SINCE[range];
  let res = null, netErr = '';
  try {
    res = await fetch(url, { headers: HTML_HEADERS });
  } catch (e) {
    netErr = String(e && e.message ? e.message : e);
  }
  let items = [];
  let why = '';
  if (res && res.ok) {
    const html = await res.text();
    items = parseTrendingHtml(html);
    if (!items.length) why = `${range}: 趋势榜页面 ${html.length}B 解析不出条目（页面结构变了或被反爬挡住）`;
  } else {
    why = `${range}: 趋势榜 ${res ? 'HTTP ' + res.status : '网络错误 ' + netErr}`;
  }
  if (items.length) return items;
  console.log('  ' + why);
  if (attempt < TREND_ATTEMPTS) {
    const wait = Math.min(120000, 15000 * attempt);
    console.log(`  ${range}: ${Math.round(wait / 1000)}s 后重试趋势榜（第 ${attempt}/${TREND_ATTEMPTS} 次）`);
    await new Promise(r => setTimeout(r, wait));
    return fetchTrending(range, attempt + 1);
  }
  return [];
}

// 刷星 / 异常标记：给每条打 flags（判据见 scripts/trending-flags.mjs，与周报共用同一份）。
// 只加字段，不改排序、不删条目；C/D 两条判据要 API 回查（trending-meta 缓存 + 限次），失败即跳过（fail-open）。
async function applyFlags(items) {
  let meta = {};
  try {
    meta = await enrichMeta(items.map(i => ({ full_name: i.full_name, stars: i.stars })), headers, { log: console.log });
  } catch (e) {
    console.log('  刷星标记 meta 回查失败，仅按快照字段出标记：' + String(e && e.message || e).slice(0, 80));
  }
  let n = 0;
  for (const it of items) {
    const m = meta[it.full_name] || {};
    if (!m.created_at && it.created) m.created_at = it.created + 'T00:00:00Z'; // 兜底 Search 口径已带创建日期，省一次回查
    it.flags = evalFlags(it, m);
    it.flagged = it.flags.length > 0;
    if (it.flagged) n++;
  }
  console.log(`  刷星标记: ${n}/${items.length} 条命中`);
}

async function gen(range) {
  const cfg = RANGES[range];
  // 1) 主源：GitHub 趋势榜。拿到结果就用它——榜单直接给「窗口内涨了多少星」，这是真正的「热」。
  const tr = await fetchTrending(range);
  if (tr.length >= MIN_TRENDING_ITEMS) {
    // 页面本身不一定严格按窗口内增量降序（周榜实测有出入），榜单序号要能对上「涨得最多」，这里自己排一次
    tr.sort((a, b) => (b.gain || 0) - (a.gain || 0));
    const items = tr.map(r => ({
      name: (r.full_name || '').split('/').pop() || '',
      full_name: r.full_name || '',
      desc: (r.desc || '').slice(0, 140) || '暂无描述',
      cat: categorize(r.full_name, r.desc, []),
      lang: r.lang || '—',
      stars: r.stars || 0,
      created: '', // 趋势榜页面没有创建时间，前端据此不显示「新 · 日期」，改显示窗口内增量
      gain: r.gain || 0,
      forks: r.forks || 0,
      url: r.url,
      tags: [],
      live: true,
    }));
    await applyFlags(items);
    const gains = items.map(i => i.gain);
    const body = JSON.stringify({
      ts: Date.now(), items, range, source: 'trending', since: SINCE[range],
      gainMin: Math.min(...gains), gainMax: Math.max(...gains),
    });
    fs.writeFileSync(path.join(OUT_DIR, `trending-${range}.json`), body, 'utf8');
    console.log(`trending-${range}.json: ${items.length} 条（GitHub 趋势榜 ${SINCE[range]}，窗口内增量 ${gains[gains.length - 1]}★–${gains[0]}★）`);
    return;
  }
  // 2) 兜底：趋势榜抓不到（被挡 / 解析不出条目）时退回 Search API 的「窗口内新建 + 当前星标」口径，
  //    保证这一档不空页；快照里的 source:'search' 会让页面如实说明口径不同。
  console.log(`  ${range}: 趋势榜只拿到 ${tr.length} 条（< ${MIN_TRENDING_ITEMS}），退回 Search API 口径`);
  const d = new Date();
  d.setDate(d.getDate() - cfg.days);
  const since = d.toISOString().slice(0, 10);
  let raw = [], bar = cfg.stars;
  const tried = [];
  for (const factor of FALLBACK_STARS) {
    bar = Math.max(1, Math.round(cfg.stars * factor));
    const q = `created:>${since} stars:>${bar}`;
    const api = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q) + '&sort=stars&order=desc&per_page=60';
    const data = await searchWithRetry(api, range);
    raw = data.items || [];
    tried.push(`${bar}★→${raw.length}`);
    if (raw.length) break;
  }
  if (!raw.length) throw new Error(`${range}: ${tried.join(' ')} 都为空，拒绝覆盖旧快照`);
  const items = raw.map(r => ({
    name: (r.full_name || '').split('/').pop() || '',
    full_name: r.full_name || '',
    desc: (r.description || '').slice(0, 140) || '暂无描述',
    cat: categorize(r.name, r.description, r.topics),
    lang: r.language || '—',
    stars: r.stargazers_count || 0,
    created: (r.created_at || '').slice(0, 10),
    gain: 0, // 兜底口径没有「窗口内涨星」，判据 D 靠 created + API created_at，不依赖 gain
    forks: r.forks_count || 0,
    url: r.html_url,
    tags: (r.topics || []).slice(0, 4),
    live: true,
  }));
  await applyFlags(items);
  // bar / wantBar：实际生效的门槛与原定门槛。让档是为了「天」不至于空页，但页面不能装作还是原门槛
  const body = JSON.stringify({ ts: Date.now(), items, range, source: 'search', bar, wantBar: cfg.stars });
  fs.writeFileSync(path.join(OUT_DIR, `trending-${range}.json`), body, 'utf8');
  console.log(`trending-${range}.json: ${items.length} 条（兜底 Search API，门槛 ${bar}★${bar !== cfg.stars ? `；原定 ${cfg.stars}★ 当次为空，试过的档位 ${tried.join(' ')}` : ''}）`);
}

// 只要有一个范围成功就退出 0：Commit 步骤照常提交，成功的那几个快照至少是新的；
// 三个范围全失败才让工作流变红，排班记录里一眼能看到。
// 离线重烘焙：不重新抓趋势榜，只读现有 data/trending-<档>.json，补刷星标记后原样写回（条目与排序不变）。
// 用途：判据上线时把已有快照补上标记；或本地无 GITHUB_TOKEN 时用 meta 缓存复现 CI 的标记结果。
if (process.argv.includes('--rebake')) {
  for (const range of Object.keys(RANGES)) {
    const f = path.join(OUT_DIR, `trending-${range}.json`);
    if (!fs.existsSync(f)) { console.log(`  ${range}: 无快照，跳过`); continue; }
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!Array.isArray(d.items)) { console.log(`  ${range}: 无 items，跳过`); continue; }
    await applyFlags(d.items);
    fs.writeFileSync(f, JSON.stringify(d), 'utf8');
    console.log(`trending-${range}.json: 已补刷星标记（${d.items.length} 条，排序不变）`);
  }
  process.exit(0);
}

const only = process.argv.slice(2).filter(r => RANGES[r]); // 可指定范围重试：node scripts/gen-trending.mjs month
const targets = only.length ? only : Object.keys(RANGES);
let ok = 0, bad = 0;
for (const range of targets) {
  try { await gen(range); ok++; } catch (e) { console.error(String(e)); bad++; }
  await new Promise(r => setTimeout(r, 4000)); // 尊重 Search API 匿名 10 次/分钟
}
console.log(`trending 快照: ${ok}/${targets.length} 个范围更新成功${bad ? `，${bad} 个失败` : ''}`);
process.exit(ok ? 0 : 1);
