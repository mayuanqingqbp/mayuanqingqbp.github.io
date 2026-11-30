// scripts/gen-trending.mjs —— 由 GitHub Actions 定时运行（trending.yml），把热榜快照写成静态 JSON。
// 逻辑与 netlify/functions/trending.mjs 完全一致（查询、门槛、字段、分类规则），
// 区别只有：输出到 data/trending-<range>.json，由 Pages 同源分发。
// 本地跑：node scripts/gen-trending.mjs（匿名限额 10 次/分钟，3 个请求没问题；CI 里自动带 GITHUB_TOKEN）。
import fs from 'node:fs';
import path from 'node:path';

const RANGES = { day: { days: 1, stars: 200 }, week: { days: 7, stars: 500 }, month: { days: 30, stars: 1500 } };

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

async function gen(range) {
  const cfg = RANGES[range];
  const d = new Date();
  d.setDate(d.getDate() - cfg.days);
  const q = `created:>${d.toISOString().slice(0, 10)} stars:>${cfg.stars}`;
  const api = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(q) + '&sort=stars&order=desc&per_page=60';
  const res = await fetch(api, { headers });
  if (!res.ok) throw new Error(`${range}: github ${res.status}`);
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
  if (!items.length) throw new Error(`${range}: empty result, refuse to overwrite`);
  const body = JSON.stringify({ ts: Date.now(), items, range });
  fs.writeFileSync(path.join(OUT_DIR, `trending-${range}.json`), body, 'utf8');
  console.log(`trending-${range}.json: ${items.length} items`);
}

let failed = 0;
const only = process.argv.slice(2).filter(r => RANGES[r]); // 可指定范围重试：node scripts/gen-trending.mjs month
for (const range of (only.length ? only : Object.keys(RANGES))) {
  try { await gen(range); } catch (e) { console.error(String(e)); failed = 1; }
  await new Promise(r => setTimeout(r, 4000)); // 尊重 Search API 匿名 10 次/分钟
}
process.exit(failed);
