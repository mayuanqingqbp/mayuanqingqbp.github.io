// /api/trending —— 兜底用的服务端抓取（GitHub Search API 口径：窗口内新建 + 星标门槛）。
// 主数据源是 scripts/gen-trending.mjs 抓的 GitHub 趋势榜快照 data/trending-<档>.json；
// 这个函数只在 window.USE_NETLIFY_API=true 时被前端调用（Netlify 时代的逃生口），口径不同，页面会标出来。
// 窗口与星数门槛必须与 assets/app.js 的 TREND_RANGES 完全一致（check-build.ps1 会校验）。
// 输出字段严格对齐前端 mapRepo：name / full_name / desc / cat / lang / stars / created / url / tags / live
const TTL = 10 * 60 * 1000;
const FORCE_MIN_GAP = 10 * 1000;
// day 门槛 10★ 是实测定的：200★ 在「近 1 天新建」里返回 0 条（100★、50★ 也是 0），「天」这一档会是空页。
// 2026-12-02 实测 >10★ 得 7 条 / >5★ 得 11 条 / >3★ 得 22 条（更低会混进批量刷星的垃圾仓库）。
const RANGES = { day: { days: 1, stars: 10 }, week: { days: 7, stars: 500 }, month: { days: 30, stars: 1500 } };
let lastForce = 0;
const caches = {}; // { [range]: { t, d } }

function jsonHeaders(maxAge, extra = {}) {
  return {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': maxAge > 0 ? `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=86400` : 'no-store',
    'netlify-cdn-cache-control': maxAge > 0 ? `public, s-maxage=${maxAge}, stale-while-revalidate=86400` : 'no-store',
    'x-content-type-options': 'nosniff',
    ...extra,
  };
}

export default async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'method not allowed' }), { status: 405, headers: jsonHeaders(0) });
  }
  const url = new URL(req.url);
  const wantsForce = url.searchParams.get('refresh') === '1';
  const range = RANGES[url.searchParams.get('range')] ? url.searchParams.get('range') : 'month';
  // 强制刷新做节流：60 秒内重复点击直接吃缓存，避免被刷成 GitHub 限流
  const force = wantsForce && Date.now() - lastForce > FORCE_MIN_GAP;
  if (force) lastForce = Date.now();

  let cache = caches[range] || (caches[range] = { t: 0, d: null });
  if (!force && cache.d && Date.now() - cache.t < TTL) {
    return new Response(JSON.stringify(cache.d), { headers: jsonHeaders(600) });
  }

  const d = new Date();
  d.setDate(d.getDate() - RANGES[range].days);
  const q = `created:>${d.toISOString().slice(0, 10)} stars:>${RANGES[range].stars}`;
  const api = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q) + '&sort=stars&order=desc&per_page=60';
  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'kaibang-net',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) ghHeaders.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  let res;
  try {
    res = await fetch(api, { headers: ghHeaders });
  } catch (e) {
    if (cache.d) return new Response(JSON.stringify(cache.d), { headers: jsonHeaders(600) });
    return new Response(JSON.stringify({ error: 'github fetch failed' }), { status: 502, headers: jsonHeaders(0) });
  }
  if (!res.ok) {
    if (cache.d) return new Response(JSON.stringify(cache.d), { headers: jsonHeaders(600) });
    return new Response(JSON.stringify({ error: 'github ' + res.status }), { status: 502, headers: jsonHeaders(0) });
  }

  const data = await res.json();
  const items = (data.items || []).map(r => ({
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
  cache.t = Date.now(); cache.d = { ts: Date.now(), items, range, source: 'search' };
  // 强制刷新的响应不能让 CDN 缓存，否则后续 ?refresh=1 会直接命中边缘缓存，
  // 请求根本到不了函数，表现为「刷新了但时间没变」。
  return new Response(JSON.stringify(cache.d), { headers: jsonHeaders(force ? 0 : 600) });
};

// 热榜分类规则：与 assets/app.js 保持完全一致（check-build.ps1 会校验）
// 短词用词边界匹配，避免 "ai" 命中 "email"/"available" 这类误判。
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
