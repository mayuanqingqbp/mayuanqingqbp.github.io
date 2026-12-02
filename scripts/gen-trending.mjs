// scripts/gen-trending.mjs —— 由 GitHub Actions 定时运行（trending.yml），把热榜快照写成静态 JSON。
// 逻辑与 netlify/functions/trending.mjs 完全一致（查询、门槛、字段、分类规则），
// 区别只有：输出到 data/trending-<range>.json，由 Pages 同源分发。
// 本地跑：node scripts/gen-trending.mjs（匿名限额 10 次/分钟，3 个请求没问题；CI 里自动带 GITHUB_TOKEN）。
import fs from 'node:fs';
import path from 'node:path';

// 门槛与前端 TREND_RANGES / trending.mjs RANGES 一致（check-build.ps1 校验三处）。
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

async function gen(range) {
  const cfg = RANGES[range];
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
    url: r.html_url,
    tags: (r.topics || []).slice(0, 4),
    live: true,
  }));
  // bar / wantBar：实际生效的门槛与原定门槛。让档是为了「天」不至于空页，但页面不能装作还是原门槛
  const body = JSON.stringify({ ts: Date.now(), items, range, bar, wantBar: cfg.stars });
  fs.writeFileSync(path.join(OUT_DIR, `trending-${range}.json`), body, 'utf8');
  console.log(`trending-${range}.json: ${items.length} 条（门槛 ${bar}★${bar !== cfg.stars ? `；原定 ${cfg.stars}★ 当次为空，试过的档位 ${tried.join(' ')}` : ''}）`);
}

// 只要有一个范围成功就退出 0：Commit 步骤照常提交，成功的那几个快照至少是新的；
// 三个范围全失败才让工作流变红，排班记录里一眼能看到。
const only = process.argv.slice(2).filter(r => RANGES[r]); // 可指定范围重试：node scripts/gen-trending.mjs month
const targets = only.length ? only : Object.keys(RANGES);
let ok = 0, bad = 0;
for (const range of targets) {
  try { await gen(range); ok++; } catch (e) { console.error(String(e)); bad++; }
  await new Promise(r => setTimeout(r, 4000)); // 尊重 Search API 匿名 10 次/分钟
}
console.log(`trending 快照: ${ok}/${targets.length} 个范围更新成功${bad ? `，${bad} 个失败` : ''}`);
process.exit(ok ? 0 : 1);
