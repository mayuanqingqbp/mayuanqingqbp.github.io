
/* ============================================================
   数据区 · 精选 —— 加软件只需在下面数组里加一个对象。
   字段：name / cat(dev|ai|design|sys|prod|net|media|host) / desc / intro(详细介绍) / features[](功能特点) / tags[] / lang / lic / repo(owner/name) / official(闭源官网)
   ============================================================ */
CATS = {
  dev:    { label:"开发工具",   icon:"💻", desc:"代码编辑器、API工具、数据库管理…" },
  ai:     { label:"AI 与数据",  icon:"🤖", desc:"大模型客户端、AI绘画、提示词工具…" },
  design: { label:"设计与创意", icon:"🎨", desc:"UI/UX、白板、图标库、开源剪辑…" },
  sys:    { label:"系统工具",   icon:"⚙️", desc:"清理、监控、驱动管理、卸载工具…" },
  prod:   { label:"效率与办公", icon:"⚡", desc:"笔记、待办、PDF处理、思维导图…" },
  net:    { label:"网络与安全", icon:"🛡️", desc:"代理工具、密码管理、抓包、防火墙…" },
  media:  { label:"媒体与娱乐", icon:"🎬", desc:"播放器、音乐软件、播客、家庭影音…" },
  host:   { label:"自托管/NAS", icon:"🗄️", desc:"网盘、RSS阅读器、Docker面板…" }
};
/* 首屏数据拆分（2026-12-26 体检修复）：精选 DATA 随首页加载（tools-curated.js）；
   小众 NICHE 与 TAGS 在 tools-niche.js（var 声明挂 window），首屏渲染后由 ensureNiche
   动态加载，到位后合并进占位数组并把派生结构补齐、补渲染。
   首屏 JS 数据量从 ~404KB 降到 ~250KB。加载失败不阻塞：精选数据已够首屏用。 */
const NICHE=[];
let nicheLoaded=false;
let nichePending=null;   // 加载互斥：深链回退与 DOMContentLoaded 可能先后各调一次，只许插一个 script
function ensureNiche(cb){
  if(nicheLoaded){ if(cb)cb(); return; }
  if(nichePending){ nichePending.cbs.push(cb); return; }
  var ref=document.querySelector('script[src*="tools-curated"]');
  var url=ref?ref.src.replace('tools-curated','tools-niche'):'/data/tools-niche.js';
  nichePending={cbs:cb?[cb]:[]};
  var s=document.createElement('script');
  s.src=url;
  s.onload=function(){
    var raw=window.NICHE_DATA;
    if(raw&&raw.length&&nicheLoaded===false){ NICHE.push.apply(NICHE,raw); nicheLoaded=true; }
    try{
      /* 派生结构与下方 SLUGS/REPO2SLUG/NAME_TO_SLUG 的循环口径保持一致 */
      NICHE.forEach((d,i)=>{d._i=i;d._niche=true;});
      NICHE.forEach(d=>{let s=slugify(d.name),base=s,n=2;while(SLUGS.has(s)){s=base+'-'+n++;}SLUGS.add(s);d._slug=s;});
      NICHE.forEach(d=>{if(d.repo)REPO2SLUG[String(d.repo).toLowerCase()]=d._slug;});
      NICHE.forEach(d=>{NAME_TO_SLUG[d.name]=d._slug;});
      NICHE.forEach(d=>{if(d.repo&&!d.live){const v=starOf(d);if(v!=null){if(v>=100)d.stars=v;else delete d.stars;}}});
    }catch(e){}
    var cbs=nichePending?nichePending.cbs:[];nichePending=null;
    cbs.forEach(f=>{try{f();}catch(e){}});
  };
  s.onerror=function(){ var cbs=nichePending?nichePending.cbs:[];nichePending=null; cbs.forEach(f=>{try{f();}catch(e){}}); /* 加载失败不阻塞首屏 */ };
  document.head.appendChild(s);
}
/* 语言色标改由 CSS 类 .swatch--* 提供（自查 P2-16：原 LANG_COLOR 常量已无引用，删除） */
/* 工具数据已拆到 /data/tools-data.js（独立缓存；?v= 指纹由 build-static.ps1 维护） */
const TAG_GROUPS=[
  {key:'plat',label:'平台',tokens:[['win','Windows'],['mac','macOS'],['linux','Linux'],['android','Android'],['ios','iOS'],['web','Web']]},
  {key:'feat',label:'特性',tokens:[['cross','跨平台'],['local','本地优先'],['minimal','极简'],['noads','无广告'],['zh','支持中文'],['cli','CLI']]},
  {key:'lic',label:'授权',tokens:[['MIT','MIT'],['GPL','GPL'],['Apache 2.0','Apache 2.0']]},
];
/* 授权匹配：按 lic 原文判断。MIT 命中 "MIT / Apache-2.0" 等双许可；
   GPL 用 (^|[^A-Za-z]) 前缀避免误伤 AGPL；Apache 2.0 精确匹配 Apache-2.0。 */
const LIC_TEST={
  MIT:l=>/(^|[^A-Za-z])MIT/.test(l||''),
  GPL:l=>/(^|[^A-Za-z])GPL/.test(l||''),
  "Apache 2.0":l=>/Apache-2\.0/.test(l||''),
};
/* 标签映射：正常按 repo 查；清掉失效 repo 的条目用 name:xxx 兜底 */
/* 小众池占位见文件头部 const NICHE=[]（ensureNiche 加载后原位合并）；
   TAGS 同样在 tools-niche.js（var 声明挂 window.TAGS），加载前 tagList 返回空数组。 */
function tagList(d){var T=window.TAGS;return T?(T[d.repo]||T['name:'+d.name]||[]):[];}
function passTags(d){
  const sel=state.tags,t=tagList(d);
  if(sel.plat.length&&!sel.plat.some(p=>t.includes(p)))return false;
  if(sel.feat.length&&!sel.feat.some(f=>t.includes(f)))return false;
  if(sel.lic.length&&!sel.lic.some(l=>LIC_TEST[l](d.lic)))return false;
  return true;
}

/* 精选条目的星标数：来自构建期抓取的 data/stars.js 快照（full_name → stars）。
   闭源条目没有 repo、无星标，排序时按 0 处理排在末尾。STARS 未加载时全部降级为 0。 */
const STAR_MAP=(typeof STARS!=='undefined'&&STARS)?STARS:{};
/* stars.js 的键是从 GitHub 抓的（cloudreve/cloudreve），tools-data.js 里 repo 写的是 Cloudreve/Cloudreve。
   构建脚本用 PowerShell 哈希表（大小写不敏感）能命中，JS 直查会漏，实测 5 个仓库因此「生成页有 ★、首页卡片没有」，
   还连带影响按星标排序与星标筛选。这里加一张小写表兜底，让两端命中集合完全一致。 */
const STAR_MAP_LC={};Object.keys(STAR_MAP).forEach(k=>{STAR_MAP_LC[k.toLowerCase()]=STAR_MAP[k];});
function starOf(d){if(!d||!d.repo||isClosed(d))return null;const a=STAR_MAP[d.repo];if(a!=null)return a;const b=STAR_MAP_LC[String(d.repo).toLowerCase()];return b==null?null:b;}
const ALT_MAP=(typeof ALTERNATIVES!=='undefined'&&ALTERNATIVES)?ALTERNATIVES:{};
DATA.concat(NICHE).forEach(d=>{ if(d.repo&&!d.live){const v=starOf(d);if(v!=null){if(v>=100)d.stars=v;else delete d.stars;}} });
/* 闭源条目的开源替代：按名称找到替代品，返回 {name, slug} 或 null（NAME_TO_SLUG 在下方 SLUGS 循环后建立） */
function altOf(d){
  if(!isClosed(d))return null;
  const name=ALT_MAP[d.name];
  if(name&&NAME_TO_SLUG[name])return {name:name,slug:NAME_TO_SLUG[name]};
  return null;
}

/* ============================================================
   实时热榜 —— 主数据源 GitHub 趋势榜（日 / 周 / 月，按窗口内涨星），
   抓不到时退回 GitHub Search API 的「窗口内新建 + 当前星标」口径
   ============================================================ */
/* 时间窗口：前端与 netlify/functions/trending.mjs、scripts/gen-trending.mjs 三处必须一致（check-build.ps1 会校验）。
   这组数字现在只用于兜底口径（快照抓不到趋势榜时）；主源是 github.com/trending 的日/周/月榜单，
   由 scripts/gen-trending.mjs 抓成同源快照 data/trending-<档>.json，条目带 gain（窗口内涨星）。
   day 的门槛原先是 200★，实测 Search API 在「近 1 天新建」里一条都返回不出（200/100/50★ 都是 0 条，30★ 只有 2 条），
   所以定 10★：数量小但真实非空（2026-12-02 实测 >10★ 得 7 条、>5★ 得 11 条、>3★ 得 22 条）。 */
const TREND_RANGES={day:{days:1,stars:10},week:{days:7,stars:500},month:{days:30,stars:1500}};
const TREND_WINDOW={day:'24h',week:'7d',month:'30d'};
const RANGE_KEY='osc-trend-range';
function savedTrendRange(){try{const r=localStorage.getItem(RANGE_KEY);return TREND_RANGES[r]?r:'month';}catch(e){return 'month';}}
function trendQuery(range){const r=TREND_RANGES[range]||TREND_RANGES.month;const d=new Date();d.setDate(d.getDate()-r.days);return `created:>${d.toISOString().slice(0,10)} stars:>${r.stars}`;}
const CACHE_KEY='osc-trending-v4', CACHE_TTL=10*60*1000; // v3→v4：热榜主源换成 GitHub 趋势榜（条目带 gain），旧缓存里的 Search API 口径条目直接作废；v2→v3 是被二次 mapRepo 弄坏的数据（缺 url、stars=0）
// 缓存按时间窗口分开存，切「今日 / 本周 / 本月」互不覆盖
function cacheKeyOf(range){return CACHE_KEY+':'+(TREND_RANGES[range]?range:'month');}

// 热榜分类规则：与 netlify/functions/trending.mjs 保持完全一致（check-build.ps1 会校验）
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
function categorize(name, desc, topics){
  const t=((name||'')+' '+(desc||'')+' '+(topics||[]).join(' ')).toLowerCase();
  const has=kw=>(kw.length<=2&&/^[a-z]+$/.test(kw))
    ? new RegExp('(^|[^a-z0-9])'+kw+'([^a-z0-9]|$)').test(t)
    : t.includes(kw);
  for(const pair of CATEGORIZE_RULES){ if(pair[1].some(has)) return pair[0]; }
  return 'dev';
}
function mapRepo(r){
  const name=r.full_name;
  return {
    name, full_name:name,
    desc: (r.description||'').slice(0,140) || '暂无描述',
    cat: categorize(name, r.description, r.topics),
    lang: r.language||'—',
    stars: r.stargazers_count||0,
    created: (r.created_at||'').slice(0,10),
    url: r.html_url,
    tags: (r.topics||[]).slice(0,4),
    live:true,
  };
}
/* 热榜缓存策略
   1. 10 分钟内的缓存：直接用，不发请求。
   2. 缓存过期：先拿旧数据渲染，同时后台刷新（stale-while-revalidate），成功后静默替换。
   3. 刷新失败但有旧数据：继续展示，并标注「离线缓存」，而不是整页只剩一个报错。
   4. 手动点「刷新热榜」：强制走网络，忽略缓存。 */
function readTrendCache(range){
  let c=null;
  try{ c=JSON.parse(localStorage.getItem(cacheKeyOf(range))); }catch(e){}
  return (c && c.items && c.items.length) ? c : null;
}

const trendInflight={}; let trendFailAt=0;
// 后台刷新失败后 60 秒内不再自动重试，避免切标签反复打到限流接口；手动「刷新热榜」不受限制
const TREND_RETRY_GAP=60000;
// 真正走网络：优先 Netlify Function，失败回退 GitHub API。同一窗口的并发调用共享同一个 Promise。
function refreshTrending(force,range){
  range=TREND_RANGES[range]?range:state.trendRange;
  if(trendInflight[range]) return trendInflight[range];
  trendInflight[range]=(async()=>{
    let res=null;
    // Pages 架构：热榜数据由 Actions 定时生成为同源静态 JSON（data/trending-<range>.json），
    // 同源读取对大陆用户比直连 api.github.com 稳；USE_NETLIFY_API=true 保留为函数时代逃生口。
    if(window.USE_NETLIFY_API===true){
      try { res = await fetch('/api/trending?range='+range+(force?'&refresh=1':'')); } catch(e) { res = null; }
    } else {
      try { res = await fetch('/data/trending-'+range+'.json',{cache:force?'no-store':'default'}); } catch(e) { res = null; }
    }
    // 服务端函数未部署时重定向会返回 200+HTML；content-type 不是 JSON 就按失败处理，走 GitHub 直连兜底
    if(res && res.ok && !/json/i.test(res.headers.get('content-type')||'')) res = null;
    if(!res || !res.ok){
      // 回退：直连 GitHub API（本地文件预览或函数尚未部署时）
      const url='https://api.github.com/search/repositories?q='+encodeURIComponent(trendQuery(range))+'&sort=stars&order=desc&per_page=60';
      res=await fetch(url,{headers:{'Accept':'application/vnd.github+json','User-Agent':'os-catalog'}});
    }
    if(!res.ok) throw new Error('Trending fetch '+res.status);
    const data=await res.json();
    // 两种返回形状要分开：同源快照（data/trending-*.json）和函数返回的已是前端对齐好的 item
    // （url/desc/stars 现成），只有 GitHub API 直连兜底返回原始 item（html_url/stargazers_count）。
    // 对已对齐的 item 再 map 一遍会丢 url（href 变空、点击不跳转）、stars=0、desc 变「暂无描述」（2026-12-01 线上事故）。
    // ts 用快照自己的抓取时间（Actions 每 4 小时抓一次），别让页面把「更新于」显示成用户打开页面的那一刻；
    // 只有兜底直连 GitHub API 这一路没有抓取时间，才用当前时间。
    const out={ts:typeof data.ts==='number'?data.ts:Date.now(), range, items:(data.items||[]).map(it=>it&&it.html_url?mapRepo(it):it)};
    // 直连 GitHub API 兜底返回的是原始 item（带 html_url），口径就是 Search API；快照自己声明 source。
    if(!data.source && (data.items||[]).some(it=>it&&it.html_url)) out.source='search';
    // 快照里带实际生效的门槛（bar）与原定门槛（wantBar）：某个窗口当次为空时抓取脚本会降档，
    // 页面要把降档说清楚，不能继续按原门槛的文案显示。source 说明这一份是趋势榜还是兜底口径。
    if(typeof data.bar==='number') out.bar=data.bar;
    if(typeof data.wantBar==='number') out.wantBar=data.wantBar;
    if(data.source==='trending'||data.source==='search') out.source=data.source;
    try{localStorage.setItem(cacheKeyOf(range),JSON.stringify(out));}catch(e){}
    return out;
  })().finally(()=>{trendInflight[range]=null;});
  return trendInflight[range];
}

function fetchTrending(force){
  const tag=d=>Object.assign({},d,{stale:false,offline:false});
  if(force) return refreshTrending(true).then(tag);
  const cached=readTrendCache(state.trendRange);
  if(!cached) return refreshTrending(false).then(tag);
  if(Date.now()-(cached.ts||0) < CACHE_TTL) return Promise.resolve(tag(cached));
  // 过期：先给旧数据，后台刷新交给 loadTrending
  return Promise.resolve(Object.assign({},cached,{stale:true,offline:false}));
}

/* ============================================================
   渲染与交互
   ============================================================ */
const grid=document.getElementById('grid');
const mainEl=document.getElementById('mainPanel')||document.getElementById('main');
const pillsEl=document.getElementById('pills');
const qEl=document.getElementById('q');
const mobEl=document.getElementById('mobSearch');
const mqEl=document.getElementById('mq');
function syncMob(){
  if(!mobEl)return;
  const fs=document.querySelector('.filter-sticky');
  // 与筛选带互斥：桌面档位筛选带是 sticky（fixed 搜索条会被它盖住），只在带变 static 的手机档出现
  const sticky=!!fs&&getComputedStyle(fs).position==='sticky';
  const th=(fs?fs.offsetTop+fs.offsetHeight:600)+120;
  const tabOk=state.tab==='curated'||state.tab==='trending';
  const show=!sticky&&tabOk&&window.scrollY>th;
  if(show&&mobEl.hidden&&document.activeElement!==mqEl)mqEl.value=qEl.value;
  mobEl.hidden=!show;
}
window.addEventListener('scroll',syncMob,{passive:true});
window.addEventListener('resize',syncMob);
if(mqEl)mqEl.addEventListener('input',()=>{qEl.value=mqEl.value;qEl.dispatchEvent(new Event('input',{bubbles:true}));});
const sortEl=document.getElementById('sort');
const langEl=document.getElementById('lang');
const starsEl=document.getElementById('stars');
const countEl=document.getElementById('count');
const updatedEl=document.getElementById('updated');
const refreshEl=document.getElementById('refresh');
const tagRowEl=document.getElementById('tagRow');
const trRangeEl=document.getElementById('trRange');

/* 搜索防抖定时器：activateTab 的 keepQuery 分支会引用，声明提前到这里避免 TDZ */
let qTimer=null;
const state={tab:'curated',cat:'all',q:'',lang:'all',minStars:0,sort:'default',trending:null,limit:0,favOnly:false,platOpen:false,trendRange:savedTrendRange(),tags:{plat:[],feat:[],lic:[]}};
// 用户在热榜里手动选过「按星标」才按星标排；否则按趋势榜的窗口内涨星排（与榜单序号一致）
let trendSortManual=false;

/* ============================================================
   收藏 / 对比 —— 纯前端，localStorage 持久化（不上传、不追踪）
   ============================================================ */
const FAV_KEY='osc-fav-v1', CMP_KEY='osc-compare-v1';
function loadSet(key){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return new Set(Array.isArray(v)?v:[]);}catch(e){return new Set();}}
function saveSet(key,s){try{localStorage.setItem(key,JSON.stringify([...s]));}catch(e){}}
let FAVS=loadSet(FAV_KEY);
let CMP=loadSet(CMP_KEY);

function activeSource(){
  if(state.tab==='trending') return state.trending ? state.trending.items : [];
  if(state.tab==='niche') return NICHE;
  return DATA;
}

function buildPills(){
  const src=activeSource();
  const counts={all:src.length};
  src.forEach(d=>counts[d.cat]=(counts[d.cat]||0)+1);
  const order=['all','dev','ai','design','sys','prod','net','media','host'];
  pillsEl.innerHTML='';
  order.forEach(key=>{
    // 当前页没有该分类就隐藏，避免「实时热榜」出现 4 个永远是 0 的分类
    if(key!=='all'&&!counts[key])return;
    const b=document.createElement('button');
    b.type='button';
    b.className='pill'+(key===state.cat?' active':'');
    b.dataset.cat=key;
    b.setAttribute('aria-pressed',key===state.cat?'true':'false');
    const label=key==='all'?'全部':CATS[key].label;
    b.innerHTML=`<span class="dot${key!=='all'?' dot--'+key:''}"></span>${label}<span class="count">${counts[key]||0}</span>`;
    b.onclick=()=>{state.cat=key;state.limit=pageSize();buildPills();render();};
    pillsEl.appendChild(b);
  });
}

function buildLangOptions(){
  const src=activeSource();
  const langs=[...new Set(src.map(d=>d.lang).filter(l=>l&&l!=='—'))].sort();
  const cur=langEl.value;
  langEl.innerHTML='<option value="all">全部语言</option>'+langs.map(l=>`<option value="${esc(l)}">${esc(l)}</option>`).join('');
  if(langs.includes(cur))langEl.value=cur;else langEl.value='all';
}
function buildTagRow(){
  tagRowEl.innerHTML='';
  const hasSel=state.tags.plat.length||state.tags.feat.length||state.tags.lic.length;
  const tgMore=document.createElement('button');tgMore.type='button';
  tgMore.className='tg tg-more'+(state.tags.plat.length?' active':'');
  tgMore.textContent=state.platOpen?'平台 ▾':(state.tags.plat.length?'平台 · 已选 '+state.tags.plat.length+' ▸':'平台 ▸');
  tgMore.setAttribute('aria-expanded',String(state.platOpen));
  tgMore.onclick=()=>{state.platOpen=!state.platOpen;buildTagRow();};
  tagRowEl.appendChild(tgMore);
  TAG_GROUPS.forEach(g=>{
    if(g.key==='plat'&&!state.platOpen)return;
    const grp=document.createElement('span');grp.className='tg-group';
    const lb=document.createElement('span');lb.className='tg-label';lb.textContent=g.label;grp.appendChild(lb);
    g.tokens.forEach(([tok,label])=>{
      const b=document.createElement('button');b.type='button';
      b.className='tg'+(state.tags[g.key].includes(tok)?' active':'');
      b.textContent=label;
      b.setAttribute('aria-pressed',String(state.tags[g.key].includes(tok)));
      b.onclick=()=>{const a=state.tags[g.key],i=a.indexOf(tok);if(i>-1)a.splice(i,1);else a.push(tok);state.limit=pageSize();buildTagRow();render();};
      grp.appendChild(b);
    });
    tagRowEl.appendChild(grp);
  });
  if(hasSel){
    // 清空按钮和提示放进同一组，跟着「一组一行」的栅格走，不会各自占一行
    const act=document.createElement('span');act.className='tg-group tg-actions';
    const c=document.createElement('button');c.type='button';c.className='tg-clear';c.textContent='清空标签 ×';
    c.onclick=()=>{state.tags.plat.length=0;state.tags.feat.length=0;state.tags.lic.length=0;state.limit=pageSize();buildTagRow();render();};
    act.appendChild(c);
    const untag=(state.tags.plat.length||state.tags.feat.length)?activeSource().filter(d=>!tagList(d).length).length:0;
    if(untag>0){const n=document.createElement('span');n.className='tg-note';n.textContent='⚠ '+untag+' 个新收录条目未标注平台/特性，筛选时不显示';act.appendChild(n);}
    tagRowEl.appendChild(act);
  }
}

// 与 build-static.ps1 的 Format-StarCount 同一算法：整数半上取整，两端结果必然一致
// （旧写法 (n/1000).toFixed(1) 与 PowerShell 的 [math]::Round 在 x.x5 处分歧：Anki 47150 一边 47.1k、一边 47.2k）
function fmtStars(n){if(!(n>0))return '';if(n<1000)return String(n);const t=Math.floor(n/100+0.5);return (t/10).toFixed(1).replace(/\.0$/,'')+'k';}
/* 语言色块：用类名代替运行时 style 属性，配合 CSP 去掉 style-src 'unsafe-inline' */
const LANG_SLUG={TypeScript:'ts',Rust:'rs',Go:'go',Python:'py',C:'c','C++':'cpp',Clojure:'clj',Ruby:'rb',Zig:'zig',Swift:'swift',JavaScript:'js','C#':'cs',PHP:'php',Java:'java',Kotlin:'kt',Haskell:'hs','Objective-C':'objc',Erlang:'erl',Shell:'sh',Perl:'pl'};
function swatchClass(l){return 'swatch--'+(LANG_SLUG[l]||'other');}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
/* 拼音首字母搜索：PINYIN_INITIALS 由构建脚本从数据生成，如 "终端" → "zd" */
function pinyinOf(s){return (typeof PINYIN_INITIALS==='undefined')?'':String(s||'').replace(/[\u4e00-\u9fa5]/g,ch=>PINYIN_INITIALS[ch]||'');}
function licLabel(l){return l==='Proprietary'?'闭源商业授权':(l||'—');}
function isClosed(d){return d.lic==='Proprietary';}
/* GitHub 地址能不能用，规则与 build-static.ps1 里的 $ghUsable 一致：有 repo、不是闭源对照、写成 owner/name。
   实测踩过的坑：63 个闭源对照条目带着 adobe/photoshop、figma/figma、canva/canva 这类编造的仓库，
   另有 11 个条目的 repo 是裸名（make、gdb、replicate、openrouter…），拼出来指向 github.com/make 这类同名用户主页。
   上一轮只修了生成页，首页卡片与弹窗还在发这些地址。 */
function ghUsable(d){return !!(d&&d.repo&&!isClosed(d)&&/^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(String(d.repo)));}
function ghUrl(d){return ghUsable(d)?('https://github.com/'+d.repo):'';}
function extAttr(u){return /^https?:/i.test(String(u||''))?' target="_blank" rel="noopener noreferrer"':'';}
function extUrl(d){return d.official||ghUrl(d);}
function slugify(s){return String(s||'').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g,'-').replace(/^-+|-+$/g,'').slice(0,64)||'tool';}
const SLUGS=new Set(); DATA.concat(NICHE).forEach(d=>{let s=slugify(d.name),base=s,n=2;while(SLUGS.has(s)){s=base+'-'+n++;}SLUGS.add(s);d._slug=s;});
const REPO2SLUG={};DATA.concat(NICHE).forEach(d=>{if(d.repo)REPO2SLUG[String(d.repo).toLowerCase()]=d._slug;});
let dayTrend=null;
function trendChip(t){const slug=REPO2SLUG[String(t.full_name||'').toLowerCase()];const href=slug?'/tools/'+slug+'.html':(t.url||'#');return `<a class="tr-item" href="${href}">${esc(t.name||t.full_name)}<span class="tr-gain">+${t.gain||0}★</span></a>`;}
function renderTrendStrip(){const el=document.getElementById('trendStrip');if(!el)return;if(!dayTrend||!dayTrend.length){el.hidden=true;return;}el.hidden=false;el.innerHTML=dayTrend.map(trendChip).join('');}
function insertThemeBand(dv){
  if(!dv||!dayTrend||!dayTrend.length)return;
  if(grid.querySelector('.theme-band'))return;
  const band=document.createElement('div');band.className='theme-band';
  band.innerHTML=`<div class="tb-title">今日热 · 涨星榜</div>`+dayTrend.slice(0,3).map(t=>{const slug=REPO2SLUG[String(t.full_name||'').toLowerCase()];return `<a class="tb-item" href="${slug?'/tools/'+slug+'.html':(t.url||'#')}">${esc(t.name||t.full_name)}<span class="tb-gain">+${t.gain||0}★</span></a>`;}).join('')+`<a class="tb-more" href="#">看完整热榜 →</a>`;
  const more=band.querySelector('.tb-more');
  if(more)more.onclick=e=>{e.preventDefault();const t=document.getElementById('tab-trending');if(t)t.click();};
  const anchor=grid.children[15];
  if(anchor)anchor.after(band);else grid.appendChild(band);
}
function loadDayTrend(){fetch('data/trending-day.json').then(r=>r.json()).then(d=>{dayTrend=(d.items||[]).slice(0,5);renderTrendStrip();if(state.tab!=='trending')render();}).catch(()=>{});}
const NAME_TO_SLUG={}; DATA.concat(NICHE).forEach(d=>{NAME_TO_SLUG[d.name]=d._slug;});
function toolSlug(d){return d._slug||slugify(d.name);}
const GH_ARROW='<svg class="gh" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>';

/* 下载加速镜像：两条第三方线路互为备用，失效时可换另一条或 GitHub Releases */
const MIRROR_HOSTS=[['https://gh-proxy.com/','线路1'],['https://ghfast.top/','线路2']];

/* 标本图标：抓到的真实仓库头像（data/icons.js 由 scripts/fetch-icons.ps1 生成）优先，
   没有图标的条目（含 repo 为空的）用首字母 tile。图片挂了也由下面的监听换成首字母。 */
function iconOf(d){
  if(typeof ICONS==='undefined'||!d)return '';
  const repo=d.repo||d.full_name||'';
  if(!repo)return '';
  return ICONS[String(repo).split('/')[0].toLowerCase()]||'';
}
function specimenHTML(d){
  const ic=iconOf(d);
  const letter=esc((d.name||'?').trim().charAt(0).toUpperCase());
  if(!ic)return `<span class="specimen" aria-hidden="true">${letter}</span>`;
  return `<img class="specimen" src="${esc(ic)}" alt="" width="34" height="34" loading="lazy" decoding="async" data-fallback="${letter}">`;
}
// error 不冒泡，用捕获阶段监听：任何一张图标加载失败就换成首字母 tile，不留破图
document.addEventListener('error',(e)=>{
  const t=e.target;
  if(!(t instanceof HTMLImageElement)||!t.classList.contains('specimen'))return;
  const s=document.createElement('span');
  s.className='specimen';
  s.setAttribute('aria-hidden','true');
  s.dataset.cat=t.closest('[data-cat]')?.dataset.cat||'';
  s.textContent=t.dataset.fallback||'?';
  t.replaceWith(s);
},true);

function cardHTML(d){
  const c=CATS[d.cat]||{label:'其他'};
  const closed=isClosed(d);
  const num=d.live?'LIVE':String((d._niche?DATA.length:0)+d._i+1).padStart(3,'0');
  const tagList=(d.tags&&d.tags.length?d.tags:['open-source']).map(t=>`<span class="tag">${esc(t)}</span>`);
  if(closed)tagList.unshift('<span class="tag closed">闭源对照</span>');
  const alt=altOf(d);
  if(alt)tagList.push(`<a class="alt-tag" href="/tools/${esc(alt.slug)}.html" title="开源替代：${esc(alt.name)}">开源替代 · ${esc(alt.name)} ↗</a>`);
  const tags=tagList.join('');
  const foot = d.live
    ? `<span class="stars-count"><span class="star">★</span>${fmtStars(d.stars)}</span><span class="lang"><span class="swatch ${swatchClass(d.lang)}"></span>${esc(d.lang)}</span>${d.created?`<span class="made">新 · ${esc(d.created.slice(5))}</span>`:''}`
    : `${d.stars?`<span class="stars-count" title="GitHub 星标（构建时快照）"><span class="star">★</span>${fmtStars(d.stars)}</span>`:''}<span class="lang"><span class="swatch ${swatchClass(d.lang)}"></span>${esc(d.lang)}</span><span class="lic">${esc(licLabel(d.lic))}</span>`;
  // 实时热榜：整卡是外链，直接跳 GitHub
  if(d.live){
    return `<a class="card" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer" data-cat="${esc(d.cat)}">
    <div class="card-top">${specimenHTML(d)}<span class="card-num">${num}</span><span class="badge ${esc(d.cat)}"><span class="dot"></span>${esc(c.label)}</span></div>
    <div class="card-name">${esc(d.name)}${GH_ARROW}</div>
    <p class="card-desc">${esc(d.desc)}</p>
    <div class="tags">${tags}</div>
    <div class="card-foot">${foot}</div>
  </a>`;
  }
  // 精选 / 小众：整卡可点打开详情；下载入口（REPOS_DL）直接内嵌在卡上
  // 联接规则：repo 相同才算同一条目；repo 为空的（上游不在 GitHub，如 net-tools/valgrind）只能按名字对，
  // 且要求两边都是空 repo。原来直接 find(x=>x.repo===d.repo)，15 个 repo 为空的条目全落到 REPOS_DL 里
  // 第一个空 repo 的行（Gouache），卡片上就发出「打开在线应用 → https://gouache.art/」这种不相干链接。
  const dl=(typeof REPOS_DL==='undefined')?null:(()=>{
    if(d.repo){const h=REPOS_DL.find(x=>x.repo===d.repo);if(h)return h;}
    return REPOS_DL.find(x=>x.name===d.name&&String(x.repo||'')===String(d.repo||''))||null;
  })();
  const dlBadge=dl?`<span class="dl-type t${esc(dl.type)}" data-tag>${esc((window.__TYPE_LABEL&&window.__TYPE_LABEL[dl.type])||'')} ${esc(dl.tag||'')}</span>`:'';
  // 每张卡都保留同一条动作轨：没有下载数据的条目也给一个可用入口，保证卡片等高
  let dlAct='<div class="dl-actions"><span class="dl-hint">获取方式</span><a class="dl-btn primary" href="/tools/'+esc(d._slug)+'.html">打开工具页 →</a></div>';
  if(dl&&window.__bestAssetDL){
    if(dl.type==='A'){
      const live=(window.__dlLive||{})[d.repo];
      const a=(live&&live.assets)||dl.assets||[];
      const os=window.__detectOS?window.__detectOS():'win';
      const best=window.__bestAssetDL(a,os);
      const osLabel=(window.__OS_LABEL||{})[os]||'';
      const bn=(best&&best.n)||'';
      // 按钮标签保持单行等高；具体资产文件名放 title，避免卡上被裁切
      const tipFor=(h)=>'第三方镜像 '+h[1]+'，失效时可换另一条线路或点 GitHub Releases'+(bn?('。文件：'+bn):'');
      dlAct='<div class="dl-actions"><span class="dl-hint">获取方式</span>'
        // 卡片动作统一为一行：主线路 + 「更多线路」进工具页，不再 4 按钮排 3 行撑高卡片
        +(()=>{const h=MIRROR_HOSTS[0];const gh=ghUrl(d);
          const mirror=best||(gh&&typeof DL_GHM!=='undefined');
          const url=best?(h[0]+esc(best.u)):(mirror?esc(DL_GHM(d.repo)):('/tools/'+esc(d._slug)+'.html'));
          const label=best?(`下载 ${esc(osLabel)}`):(mirror?'镜像下载页':'打开工具页');
          const tip=mirror?tipFor(h):'该条目没有可用的 GitHub 仓库地址，下载入口在工具页';
          return `<a class="dl-btn primary" href="${url}" target="_blank" rel="noopener noreferrer" title="${esc(tip)}">${label}</a>`;})()
        +`<a class="dl-btn" href="/tools/${esc(d._slug)}.html">查看其他线路</a></div>`;
    }else if(dl.type==='B'){
      // 没有 dl.install 时按 repo 现拼一条；repo 不是可用的 GitHub 地址就干脆不发命令（退回默认「打开工具页」）
      const cmd=dl.install||(ghUsable(d)?('git clone https://github.com/'+d.repo+'.git'):'');
      // 卡片上只显示短命令，完整命令留在 title 与复制按钮里，动作轨才能保持一行等高
      const shown=ghUsable(d)?d.repo:(cmd.length>22?cmd.slice(0,22)+'…':cmd);
      if(cmd)dlAct='<div class="dl-install"><span title="'+esc(cmd)+'">'+esc(shown)+'</span><button type="button" data-cmd="'+esc(cmd)+'">复制</button></div>';
    }else if(dl.type==='C'){
      const url=dl.official||d.official||ghUrl(d)||('/tools/'+esc(d._slug)+'.html');
      dlAct='<div class="dl-actions"><span class="dl-hint">获取方式</span><a class="dl-btn primary" href="'+esc(url)+'"'+extAttr(url)+'>官网下载</a>'
        +(ghUsable(d)?`<a class="dl-btn" href="${esc(ghUrl(d))}" target="_blank" rel="noopener noreferrer">看源码 ↗</a>`:'')+'</div>';
    }else{
      const url=dl.web||d.official||ghUrl(d)||('/tools/'+esc(d._slug)+'.html');
      const labelD=/^https?:/i.test(url)?'打开在线应用':'打开工具页';
      dlAct='<div class="dl-actions"><span class="dl-hint">获取方式</span><a class="dl-btn primary" href="'+esc(url)+'"'+extAttr(url)+'>'+labelD+'</a>'
        +(ghUsable(d)?`<a class="dl-btn" href="${esc(ghUrl(d))}" target="_blank" rel="noopener noreferrer">看源码 ↗</a>`:'')+'</div>';
    }
  }
  const favOn=FAVS.has(d._slug);
  const cmpOn=CMP.has(d._slug);
  return `<div class="card clickable" tabindex="0" data-cat="${esc(d.cat)}" data-idx="${d._i}" data-repo="${esc(d.repo)}" data-slug="${esc(d._slug)}">
    <div class="card-top">${specimenHTML(d)}<span class="card-num">${num}</span><span class="badge ${esc(d.cat)}"><span class="dot"></span>${esc(c.label)}</span>${dlBadge}<span class="card-actions"><button class="icon-btn fav-btn${favOn?' on':''}" type="button" data-fav="${esc(d._slug)}" aria-label="${favOn?'取消收藏':'收藏'}" title="${favOn?'取消收藏':'收藏'}">${favOn?'♥':'♡'}</button><button class="icon-btn cmp-btn${cmpOn?' on':''}" type="button" data-cmp="${esc(d._slug)}" aria-label="${cmpOn?'移出对比':'加入对比'}" title="${cmpOn?'移出对比':'加入对比'}">⚖</button></span></div>
    <div class="card-name">${esc(d.name)}</div>
    <p class="card-desc">${esc(d.desc)}</p>
    <div class="tags">${tags}</div>
    <div class="card-foot">${foot}<button class="card-detail-btn" type="button" data-detail="${d._i}">查看介绍 →</button></div>${dlAct}
  </div>`;
}

/* 实时热榜专用：横排榜单行（序号 | 名称+窗口内涨星 | 星标/语言/上榜日期） */
function fmtGain(n){return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,',');}
function rowHTML(d,rank){
  const num=String(rank).padStart(2,'0');
  const href=d.url||(d.full_name?'https://github.com/'+d.full_name:'');
  const gainChip=d.gain>0?`<span class="gain">+${fmtGain(d.gain)}★/${esc(TREND_WINDOW[state.trendRange]||'')}</span>`:'';
  return `<a class="row" href="${esc(href)}" target="_blank" rel="noopener noreferrer" data-cat="${esc(d.cat)}" data-repo="${esc(d.full_name||d.url)}">
    ${specimenHTML(d)}
    <span class="row-rank">${num}</span>
    <span class="row-main">
      <span class="row-name">${esc(d.name)}${gainChip}${GH_ARROW}</span>
      <span class="row-desc">${esc(d.desc)}</span>
    </span>
    <span class="row-side">
      ${d.stars?`<span class="stars-count"><span class="star">★</span>${fmtStars(d.stars)}</span>`:''}
      <span class="lang"><span class="swatch ${swatchClass(d.lang)}"></span>${esc(d.lang)}</span>
      ${d.created?`<span class="made">新 · ${esc(d.created.slice(5))}</span>`:''}
    </span>
  </a>`;
}
/* 热榜增量合并：按 full_name 复用已有行，只增删/移动变化的项，
   避免刷新时整屏 innerHTML 重建导致滚动跳动与焦点丢失 */
function renderTrendRows(shown){
  const first=grid.firstElementChild;
  if(grid.dataset.mode!=='rows'||!first||!first.classList.contains('row')){
    grid.dataset.mode='rows';
    grid.innerHTML=shown.map((d,i)=>rowHTML(d,i+1)).join('');
    return;
  }
  const keyOf=d=>d.full_name||d.url;
  const want=new Set(shown.map(keyOf));
  const old=new Map();
  Array.from(grid.children).forEach(el=>{const k=el.dataset.repo;if(k)old.set(k,el);});
  Array.from(grid.children).forEach(el=>{const k=el.dataset.repo;if(k&&!want.has(k))el.remove();});
  shown.forEach((d,i)=>{
    const k=keyOf(d);
    const tmp=document.createElement('div');
    tmp.innerHTML=rowHTML(d,i+1);
    const fresh=tmp.firstElementChild;
    let el=old.get(k);
    if(el){
      if(el.outerHTML!==fresh.outerHTML){el.replaceWith(fresh);el=fresh;}
    }else{
      el=fresh;
    }
    if(grid.children[i]!==el)grid.insertBefore(el,grid.children[i]||null);
  });
}
const loadMoreWrap=document.getElementById('loadMoreWrap');
  // P1-B（REPORT §6.1）：不再用 hidden 让容器突然出现（那一次位移占桌面 CLS 的 26%），
  // 改为预先占位、用 visibility 切换。upgrade.css 里 .load-more-wrap{min-height:114px}。
  const setLoadMore=off=>{loadMoreWrap.classList.toggle('is-off',!!off);};
const loadMore=document.getElementById('loadMore');
const loadMoreInfo=document.getElementById('loadMoreInfo');
const modalPage=document.getElementById('modalPage');
const modalGhLabel=document.getElementById('modalGhLabel');

function pageSize(){ return state.tab==='trending'?30:48; }

function filteredList(){
  const q=state.q.trim().toLowerCase();
  // 有搜索词时跨精选+小众全局搜索，避免用户在当前 tab 搜不到另一侧的工具
  const src=(q && state.tab!=='trending') ? DATA.concat(NICHE) : activeSource();
  let list=src.filter(d=>{
    if(state.favOnly&&!FAVS.has(d._slug))return false;
    if(state.cat!=='all'&&d.cat!==state.cat)return false;
    if(state.lang!=='all'&&d.lang!==state.lang)return false;
    if(state.minStars&&(!d.live||d.stars<state.minStars))return false;
    if(state.tab!=='trending'&&!passTags(d))return false;
    if(q){
      const text=d.name+' '+(d.desc||'')+' '+(d.tags||[]).join(' ')+' '+(CATS[d.cat]?CATS[d.cat].label:'');
      if(!text.toLowerCase().includes(q)&&!pinyinOf(text).includes(q))return false;
    }
    return true;
  });
  if(state.sort==='name')list=[...list].sort((a,b)=>a.name.localeCompare(b.name));
  else if(state.sort==='gain')list=[...list].sort((a,b)=>(b.gain||0)-(a.gain||0)||(b.stars||0)-(a.stars||0));
  else if(state.sort==='stars')list=[...list].sort((a,b)=>(b.stars||0)-(a.stars||0));
  return list;
}

/* 排序口径要在筛选之前定：filteredList 用的就是 state.sort，
   放到渲染末尾写会慢一拍——首屏热榜按上一刻的 stars 排，下拉框却显示「按窗口内涨星」（实测过）。 */
function syncSort(isTrend){
  // 热榜默认按趋势榜口径排（窗口内涨星，与榜单序号一致）；退回兜底口径时没有 gain，只能按星标。
  // 也不能用「此刻有没有 gain」反过来写死 state.sort：首次进热榜时数据还没到，
  // 那样会把 stars 写进 state，数据到了也改不回来，所以用户是否手动选过单独记在 trendSortManual。
  const hasGain=isTrend&&state.trending&&(state.trending.items||[]).some(d=>d.gain>0);
  const wanted=isTrend?(hasGain?(trendSortManual?'stars':'gain'):'stars'):(state.sort==='stars'?'stars':'default');
  state.sort=wanted;
  // 排序选项随标签变化；重设 innerHTML 后必须把当前值写回，否则下拉框会跳回第一项
  sortEl.innerHTML=isTrend
    ? (hasGain?`<option value="gain">按窗口内涨星 ↑</option><option value="stars">按星标 ↓</option>`:`<option value="stars">按星标 ↓</option>`)
    : `<option value="default">默认顺序</option><option value="stars">按星标 ↓</option>`;
  sortEl.value=wanted;
}

function render(){
  const isTrend=state.tab==='trending';
  if(state.tab==='guides'||state.tab==='overview')return;
  syncSort(isTrend);

  const list=filteredList();
  const total=list.length;
  const size=pageSize();
  if(!state.limit||state.limit<size)state.limit=size;

  if(isTrend&&!state.trending){
    grid.dataset.mode='cards';
    grid.innerHTML=`<div class="loading"><div class="spinner"></div>正在抓取 GitHub 实时热榜…</div>`;
    countEl.textContent='正在加载热榜…';
    setLoadMore(true);
  }else if(total===0){
    if(isTrend){
      const tr=TREND_RANGES[state.trendRange]||TREND_RANGES.month;
      grid.innerHTML=`<div class="empty"><div class="big">近 ${tr.days} 天没有达到 ${tr.stars}★ 的新上榜项目</div>这个窗口暂时空着，切到「周」或「月」看看。</div>`;
      countEl.textContent='共 0 条上榜';
    }else{
      grid.innerHTML=`<div class="empty"><div class="big">没有匹配的软件</div>换个关键词，或清除分类 / 语言 / 标签筛选试试。<div class="empty-actions"><button class="empty-reset" type="button">清除全部筛选</button></div></div>`;
      countEl.textContent='共 0 个软件';
    }
    setLoadMore(true);
  }else{
    const shown=list.slice(0,state.limit);
    if(isTrend){
      renderTrendRows(shown);
    }else{
      grid.dataset.mode='cards';
      grid.innerHTML=shown.map(cardHTML).join('');
      // 赞助 / 推广卡片由 monetize.js 从这里插进卡片列表的固定位置（默认浏览视图的第 13 张），
      // 不再单独占首屏一节。筛选结果里不放付费位：默认视图判定见 defaultView。
      if(window.KB_GRID_HOOK)window.KB_GRID_HOOK(grid,{
        slot:12,
        defaultView:state.tab==='curated'&&state.cat==='all'&&!state.q.trim()&&state.lang==='all'
          &&!state.minStars&&state.sort==='default'&&!state.favOnly
          &&!(state.tags.plat.length||state.tags.feat.length||state.tags.lic.length)
      });
      insertThemeBand(state.tab==='curated'&&state.cat==='all'&&!state.q.trim()&&state.lang==='all'
          &&!state.minStars&&state.sort==='default'&&!state.favOnly
          &&!(state.tags.plat.length||state.tags.feat.length||state.tags.lic.length));
    }
    countEl.textContent=`共 ${total} 个软件`;
    syncOverviewHeight();
    const more=list.length-shown.length;
    setLoadMore(more<=0);
    if(more>0)loadMoreInfo.textContent=`已显示 ${shown.length} / ${total}`;
    else loadMoreInfo.textContent='';
  }

  // 热榜专属控件
  starsEl.hidden=!isTrend;
  tagRowEl.hidden=isTrend||state.tab==='guides'||state.tab==='overview';
  refreshEl.hidden=!isTrend||!state.trending;
  updatedEl.hidden=!isTrend||!state.trending;
  if(trRangeEl)trRangeEl.hidden=!isTrend;
  if(isTrend&&state.trending){
    const t=new Date(state.trending.ts);
    const hm=`${t.getHours()}:${String(t.getMinutes()).padStart(2,'0')}:${String(t.getSeconds()).padStart(2,'0')}`;
    // 抓取脚本遇到窗口为空时会把门槛降档（并把 bar/wantBar 写进快照），这里如实说明，不假装还是原门槛
    const b=state.trending.bar, wb=state.trending.wantBar;
    const barNote=(typeof b==='number'&&typeof wb==='number'&&b<wb)?` · 本次抓取的门槛降到 ${b}★（原定 ${wb}★ 的窗口这一次没有结果）`:'';
    // 主源是 GitHub 趋势榜；抓不到时脚本退回「窗口内新建」口径，这里如实标出来，不让两种口径看着一样
    const srcNote=state.trending.source==='search'?' · 本次为兜底口径：按窗口内新建加当前星标抓取，不是趋势榜':(state.trending.source==='trending'?' · 数据源 GitHub 趋势榜（按窗口内涨星排序）':'');
    updatedEl.textContent=(state.trending.offline
      ? `离线缓存 · ${hm}`
      : (state.trending.stale ? `缓存 ${hm} · 刷新中…` : `热榜更新于 ${hm}`))+srcNote+barNote;
  }

  // 排序选项已在 render 开头由 syncSort 定好（必须早于 filteredList，否则排序口径慢一拍）
}

loadMore.addEventListener('click',()=>{state.limit+=pageSize();render();});

/* ============================================================
   详情弹窗 —— 精选条目点开看完整介绍 + 功能特点
   ============================================================ */
const overlay=document.getElementById('modalOverlay');
const modalName=document.getElementById('modalName');
const modalNum=document.getElementById('modalNum');
const modalBadge=document.getElementById('modalBadge');
const modalIntro=document.getElementById('modalIntro');
const modalFeatures=document.getElementById('modalFeatures');
const modalTags=document.getElementById('modalTags');
const modalGh=document.getElementById('modalGh');
const modalMeta=document.getElementById('modalMeta');
const modalAlt=document.getElementById('modalAlt');
const modalClose=document.getElementById('modalClose');
let lastFocus=null;

const pageRegions=[document.querySelector('header'),document.getElementById('main'),document.querySelector('footer')].filter(Boolean);
function setPageInert(v){pageRegions.forEach(el=>{if(v)el.setAttribute('inert','');else el.removeAttribute('inert');});}
/* 弹窗内 Tab 焦点循环：详情弹窗有自己的实现，对比 / 赞助弹窗复用这里 */
function tabTrap(e,root){
  if(e.key!=='Tab')return;
  const f=[...root.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.offsetWidth||el.offsetHeight||el.getClientRects().length);
  if(!f.length)return;
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
  else if(!root.contains(document.activeElement)){e.preventDefault();first.focus();}
}
overlay.setAttribute('inert','');

function openDetail(idx,opts){
  opts=opts||{};
  const d=activeSource()[idx]; if(!d)return;
  const c=CATS[d.cat]||{label:'其他'};
  lastFocus=opts.opener||document.activeElement;
  modalNum.textContent=String(state.tab==='niche'?idx+DATA.length+1:idx+1).padStart(3,'0');
  modalName.textContent=d.name;
  modalBadge.className='badge '+esc(d.cat);
  modalBadge.innerHTML='<span class="dot"></span>'+esc(c.label);
  modalIntro.textContent=d.intro||d.desc||'';
  modalFeatures.innerHTML=(d.features||[]).map(f=>`<li>${esc(f)}</li>`).join('');
  modalTags.innerHTML=(d.tags||[]).map(t=>`<span class="tag">${esc(t)}</span>`).join('');
  const closed=isClosed(d);
  const ghHref=ghUrl(d);
  modalGh.href=ghHref||extUrl(d);
  modalGh.classList.toggle('is-official',!ghHref);
  if(modalGhLabel)modalGhLabel.textContent=ghHref?'在 GitHub 上查看':'访问官方网站';
  // 既没有可用仓库、也没有官网的条目（实测 Make／GDB 这类上游不在 GitHub 的）不留一个空链接
  modalGh.hidden=!ghHref&&!d.official;
  if(modalPage){modalPage.href='/tools/'+toolSlug(d)+'.html';modalPage.hidden=false;}
  modalMeta.innerHTML=`<span class="lang"><span class="swatch ${swatchClass(d.lang)}"></span>${esc(d.lang)}</span><span class="lic">${esc(licLabel(d.lic))}</span>`;
  const alt=altOf(d);
  if(modalAlt){
    if(alt){modalAlt.hidden=false;modalAlt.innerHTML=`<span class="alt-kicker">开源替代建议</span><a href="/tools/${esc(alt.slug)}.html">${esc(alt.name)} ↗</a><span class="alt-hint">这是人工整理的主观建议，不一定一一对应</span>`;}
    else{modalAlt.hidden=true;modalAlt.innerHTML='';}
  }
  overlay.removeAttribute('inert');
  overlay.classList.add('open');
  overlay.setAttribute('aria-hidden','false');
  document.body.classList.add('no-scroll');
  setPageInert(true);
  if(!opts.fromHash){try{history.replaceState(null,'','#tool='+encodeURIComponent(toolSlug(d)));}catch(e){}}
  modalClose.focus();
}
function closeDetail(opts){
  opts=opts||{};
  overlay.classList.remove('open');
  overlay.setAttribute('aria-hidden','true');
  overlay.setAttribute('inert','');
  document.body.classList.remove('no-scroll');
  setPageInert(false);
  if(!opts.keepHash){try{history.replaceState(null,'',location.pathname+location.search);}catch(e){}}
  const f=lastFocus;lastFocus=null;
  if(f&&document.contains(f))f.focus();
}
modalClose.addEventListener('click',()=>closeDetail());
overlay.addEventListener('click',e=>{ if(e.target===overlay) closeDetail(); });
document.addEventListener('keydown',e=>{
  if(!overlay.classList.contains('open'))return;
  if(e.key==='Escape'){e.preventDefault();closeDetail();return;}
  if(e.key!=='Tab')return;
  const f=[...overlay.querySelectorAll('a[href],button:not([disabled]),[tabindex]:not([tabindex="-1"])')].filter(el=>el.offsetWidth||el.offsetHeight||el.getClientRects().length);
  if(!f.length)return;
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
});
overlay.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  // 焦点若落在弹窗背景上，重新送进弹窗
  if(!overlay.contains(document.activeElement)){e.preventDefault();modalClose.focus();}
});

/* 空态里的「清除全部筛选」：搜索 / 分类 / 语言 / 标签 / 星标门槛 / 排序 一次复位 */
function clearFilters(){
  state.q='';qEl.value='';
  state.cat='all';state.lang='all';if(langEl)langEl.value='all';
  state.minStars=0;if(starsEl)starsEl.value='0';
  state.sort='default';if(sortEl)sortEl.value='default';trendSortManual=false;
  state.tags.plat.length=0;state.tags.feat.length=0;state.tags.lic.length=0;
  state.limit=pageSize();
  buildPills();buildTagRow();render();
}

// 卡片点击：精选条目 → 打开详情；热榜条目本身是 <a>，不受影响
grid.addEventListener('click',e=>{
  const reset=e.target.closest('.empty-reset');
  if(reset){clearFilters();e.stopPropagation();return;}
  const copyBtn=e.target.closest('.dl-install button');
  if(copyBtn){
    const cmd=copyBtn.dataset.cmd;
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(cmd).then(()=>{copyBtn.textContent='已复制 ✓';setTimeout(()=>{copyBtn.textContent='复制';},1400);}).catch(()=>{});
    }
    e.stopPropagation();return;
  }
  if(e.target.closest('a.dl-btn'))return;
  const card=e.target.closest('.card.clickable');
  if(card) openDetail(+card.dataset.idx,{opener:e.target.closest('.card-detail-btn')||card});
});

// 键盘：卡片本身可聚焦（tabindex=0），Enter / 空格打开详情；内部按钮自己处理，不抢
grid.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const card=e.target.closest('.card.clickable');
  if(!card||e.target!==card)return;
  e.preventDefault();
  openDetail(+card.dataset.idx,{opener:card});
});

async function loadTrending(force){
  if(state.trending&&!force){render();return;}
  render();
  try{
    const data=await fetchTrending(force);
    state.trending=data;
    state.cat='all';state.limit=pageSize();
    buildPills();buildLangOptions();render();
    if(data.stale && Date.now()-trendFailAt>TREND_RETRY_GAP){
      // 后台静默刷新：不重置筛选，不打断阅读
      refreshTrending(false)
        .then(fresh=>{
          state.trending=Object.assign({},fresh,{stale:false,offline:false});
          buildPills();buildLangOptions();render();
        })
        .catch(()=>{
          trendFailAt=Date.now();
          if(state.trending){state.trending.offline=true;render();}
        });
    }else if(data.stale&&state.trending){
      // 冷却期内直接沿用缓存，并如实标注离线
      state.trending.offline=true;render();
    }
  }catch(e){
    trendFailAt=Date.now();
    // 网络失败但有旧缓存：降级展示，而不是让整页变成错误提示
    const cached=readTrendCache(state.trendRange);
    if(cached){
      state.trending=Object.assign({},cached,{stale:true,offline:true});
      state.cat='all';state.limit=pageSize();
      buildPills();buildLangOptions();render();
      return;
    }
    grid.innerHTML=`<div class="empty"><div class="big">热榜加载失败</div>可能是网络问题，或服务端热榜函数暂时不可用（本地直接打开这份 HTML 时还会受 GitHub 未登录每分钟 10 次的限流）。稍后再点“刷新热榜”试试。</div>`;
    countEl.textContent='加载失败';
    setLoadMore(true);
  }
}

// 标签切换
const controlsEl=document.querySelector('.controls'),metaRowEl=document.querySelector('.meta-row'),guidesEl=document.getElementById('guides'),overviewEl=document.getElementById('overviewView'),introEl=document.querySelector('.intro'),browseEl=document.querySelector('section.browse');
function activateTab(tab,opts){
  opts=opts||{};
  const btn=document.querySelector('.tab[data-tab="'+tab+'"]');
  if(!btn)return;
  document.querySelectorAll('.tab').forEach(x=>{const on=x===btn;x.classList.toggle('active',on);x.setAttribute('aria-selected',on?'true':'false');x.tabIndex=on?0:-1;});
  mainEl.setAttribute('aria-labelledby','tab-'+tab);
  state.tab=tab;
  if(!opts.keepQuery){clearTimeout(qTimer);state.q='';qEl.value='';}
  const isFull=tab==='guides'||tab==='overview';
  if(isFull)syncOverviewHeight(); // 趁工具卡还可见，把实测高度传给总览卡，保证两边同尺寸
  controlsEl.hidden=isFull;pillsEl.hidden=isFull;metaRowEl.hidden=isFull;
  tagRowEl.hidden=isFull||tab==='trending';
  setLoadMore(isFull);
  grid.hidden=isFull;
  guidesEl.hidden=tab!=='guides';overviewEl.hidden=tab!=='overview';introEl.hidden=isFull;if(browseEl)browseEl.hidden=isFull;/* 指南/总览视图隐藏浏览区，消掉 loadMoreWrap 的 114px 预留空白带 */
  if(isFull)return;
  state.cat='all';state.minStars=0;if(starsEl)starsEl.value='0';
  state.sort='default';trendSortManual=false;
  state.tags.plat.length=0;state.tags.feat.length=0;state.tags.lic.length=0;
  state.limit=pageSize();
  buildPills();buildLangOptions();buildTagRow();
  if(tab==='trending')loadTrending(false); else render();
  if(!opts.silent)window.scrollTo({top:0,behavior:'smooth'});
}
document.querySelectorAll('.tab').forEach(t=>t.addEventListener('click',()=>activateTab(t.dataset.tab)));
// tablist 键盘：← → Home End 在视图之间移动并即时切换
document.querySelector('.tabs')?.addEventListener('keydown',e=>{
  const ts=[...document.querySelectorAll('.tab')];
  const i=ts.indexOf(document.activeElement);
  if(i<0)return;
  let j=null;
  if(e.key==='ArrowRight')j=(i+1)%ts.length;
  else if(e.key==='ArrowLeft')j=(i-1+ts.length)%ts.length;
  else if(e.key==='Home')j=0;
  else if(e.key==='End')j=ts.length-1;
  if(j===null)return;
  e.preventDefault();ts[j].focus();activateTab(ts[j].dataset.tab);
});
document.querySelectorAll('.tab').forEach(t=>{const on=t.classList.contains('active');t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;});

// 分类总览页 —— 8 张主类目大卡片（数量随当前数据实时统计）
const OV_ORDER=['dev','ai','design','prod','net','media','host','sys'];
function renderOverview(){
  const box=document.getElementById('catCards');if(!box)return;
  const n={};DATA.concat(NICHE).forEach(d=>{n[d.cat]=(n[d.cat]||0)+1;});
  box.innerHTML=OV_ORDER.map(k=>{
    const c=CATS[k],cnt=n[k]||0;
    const pool=DATA.concat(NICHE).filter(d=>d.cat===k);
    const top=[...pool].sort((a,b)=>(b.stars||0)-(a.stars||0)).slice(0,3);
    const totalStars=pool.reduce((s,d)=>s+(d.stars||0),0);
    const thumbs=top.map(d=>{
      const ic=iconOf(d);
      return ic
        ? '<img class="cc-thumb" src="'+esc(ic)+'" alt="" width="28" height="28" loading="lazy" decoding="async">'
        : '<span class="cc-thumb">'+esc((d.name||'?').trim().charAt(0).toUpperCase())+'</span>';
    }).join('');
    const names=top.map(d=>esc(d.name)).join(' · ');
    const tagCount={};
    pool.forEach(d=>{(tagList(d)||[]).forEach(t=>{tagCount[t]=(tagCount[t]||0)+1;});});
    const topTags=Object.keys(tagCount).sort((a,b)=>tagCount[b]-tagCount[a]).slice(0,3)
      .map(t=>'<span class="tag">'+esc(t)+'</span>').join('');
    const totalLabel=totalStars>=1e6?(totalStars/1e6).toFixed(1)+'M':(totalStars>=1000?(totalStars/1000).toFixed(1)+'k':String(totalStars));
    return '<a class="cat-card cat-card--'+k+'" href="/categories/'+k+'.html" data-cat="'+k+'">'
      +'<span class="cc-accent"></span>'
      +'<span class="cc-top"><span class="cc-ico">'+c.icon+'</span><span class="cc-name">'+c.label+'</span><span class="cc-count">'+cnt+'</span></span>'
      +'<p class="cc-desc">'+c.desc+'</p>'
      +'<span class="cc-specimens"><span class="cc-thumbs">'+thumbs+'</span><span class="cc-names">'+names+'</span></span>'
      +'<span class="cc-tags">'+topTags+'</span>'
      +'<span class="cc-foot"><span class="cc-stat"><span class="star">★</span>'+esc(totalLabel)+'</span>'
      +'<span class="cc-go">探索此分类 <span class="arrow">→</span></span></span>'
      +'</a>';
  }).join('');
}
// 总览卡与主页工具卡同尺寸：网格轨道已由 CSS 对齐，这里把工具卡实测高度传给 .cat-cards
var ovCardH=0; // var：本函数可能被文件更靠前的 render() 调用，避免 let 的暂时性死区
function syncOverviewHeight(){
  const box=document.getElementById('catCards');if(!box)return;
  let h=grid.hidden?0:Math.round((grid.querySelector('.card')||{getBoundingClientRect:()=>({height:0})}).getBoundingClientRect().height);
  if(!h)h=ovCardH;
  if(h){ovCardH=h;/* CSP style-src 'self' 拦行内 setProperty（控制台告警，功能有兜底但总览卡高度对不齐）：改注入 <style> 标签，不受 style-src 约束 */
    var st=document.getElementById('ovCardHStyle');
    if(!st){st=document.createElement('style');st.id='ovCardHStyle';document.head.appendChild(st);}
    st.textContent=':root{--ov-card-h:'+h+'px}';}
}
let ovResizeTimer=0;
window.addEventListener('resize',()=>{clearTimeout(ovResizeTimer);ovResizeTimer=setTimeout(syncOverviewHeight,180);},{passive:true});
function goOverviewCat(cat){
  activateTab('curated',{silent:true});
  state.cat=cat;state.sort='default';state.limit=pageSize();
  buildPills();render();
  window.scrollTo({top:0,behavior:'smooth'});
}
renderOverview();
document.getElementById('catCards').addEventListener('click',e=>{
  const card=e.target.closest('.cat-card');if(!card)return;
  e.preventDefault();goOverviewCat(card.dataset.cat);
});

// 扉页「随机看一个」——图鉴的随手翻，两个池子里各抽一条
const randomBtn=document.getElementById('randomBtn');
if(randomBtn)randomBtn.addEventListener('click',function(){
  const useNiche=Math.random()<0.5;
  let pool=useNiche?NICHE:DATA;
  if(!pool.length)pool=DATA; // niche 未加载时池为空，兜底用精选
  activateTab((useNiche&&pool.length)?'niche':'curated',{silent:true});
  openDetail(Math.floor(Math.random()*pool.length),{opener:randomBtn});
});

// 首屏焦点横幅 —— Store 式轮播，手动切换（不自动播放，尊重 reduced-motion 与键盘焦点）
(function initFocus(){
  const root=document.getElementById('focus');if(!root)return;
  const elName=document.getElementById('focusName'),elDesc=document.getElementById('focusDesc'),
        elMeta=document.getElementById('focusMeta'),elCta=document.getElementById('focusCta'),
        elTile=document.getElementById('focusTile'),elNo=document.getElementById('focusNo'),
        elPos=document.getElementById('focusPos'),elDots=document.getElementById('focusDots');
  if(!elName||!elDots){root.hidden=true;return;}
  let all=[],items=[],dots=[],cur=0;
  function build(){ // 首屏精选先建；niche 数据到位后 ensureNiche 回调里重建（补齐标本与圆点）
    all=DATA.concat(NICHE);
    items=['VS Code','Ollama','Blender','Immich','n8n'].map(n=>all.find(d=>d.name===n)).filter(Boolean);
    if(!items.length){root.hidden=true;return;}
    root.hidden=false;
    cur=Math.min(cur,items.length-1);
    elDots.innerHTML='';
    items.forEach((_,i)=>{
      const b=document.createElement('button');
      b.type='button';b.setAttribute('aria-label','标本 '+(i+1)+'：'+(items[i].name||''));
      b.setAttribute('aria-pressed',i===cur?'true':'false');
      elDots.appendChild(b);
    });
    dots=[...elDots.children];
  }
  function render(){
    const d=items[cur];
    if(!d)return;
    root.dataset.cat=d.cat||'dev';
    elName.textContent=d.name;
    elDesc.textContent=d.desc||'';
    const c=CATS[d.cat]||{label:'其他'};
    const bits=['<span class="badge '+esc(d.cat)+'"><span class="dot"></span>'+esc(c.label)+'</span>'];
    if(d.stars)bits.push('<span class="meta-chip">★ '+esc(fmtStars(d.stars))+'</span>');
    if(d.lang)bits.push('<span class="meta-chip">'+esc(d.lang)+'</span>');
    if(d.lic)bits.push('<span class="meta-chip">'+esc(licLabel(d.lic))+'</span>');
    elMeta.innerHTML=bits.join('');
    elCta.href='/tools/'+toolSlug(d)+'.html';
    elNo.textContent=String(all.indexOf(d)+1).padStart(3,'0');
    elPos.textContent=String(cur+1).padStart(2,'0')+' / '+String(items.length).padStart(2,'0');
    const letter=esc((d.name||'?').trim().charAt(0).toUpperCase()),ic=iconOf(d);
    elTile.innerHTML=ic
      ? '<img class="specimen" src="'+esc(ic)+'" alt="" width="96" height="96" data-fallback="'+letter+'">'
      : '<span class="specimen" aria-hidden="true">'+letter+'</span>';
    dots.forEach((b,i)=>b.setAttribute('aria-pressed',i===cur?'true':'false'));
  }
  function go(i){cur=(i+items.length)%items.length;render();}
  elDots.addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(dots.indexOf(b));});
  // 翻页箭头按钮已撤下（首屏动作只留两个），改用圆点 + 左右方向键翻页
  elDots.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(cur+1);}else if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1);}});
  build();render();
  window.__kbRebuildFocus=build; // niche 到位后由 DOMContentLoaded 回调调用
})();

// 指南内链 —— 点芯片直接打开对应编号标本卡的详情弹窗
// repo 清空的条目（Gouache、mtr、traceroute、Forgejo 这类上游不在 GitHub 的）用 data-name 联接，
// 否则正文里的链接显示得出、点了没反应（2026-12-02 实测有 6 处这么失效）。
function openByRepo(repo,opener,name){
  const find=arr=>{
    let i=(repo?arr.findIndex(d=>d.repo===repo):-1);
    if(i<0&&name)i=arr.findIndex(d=>d.name===name);
    return i;
  };
  const ci=find(DATA);
  if(ci>-1){activateTab('curated',{silent:true});return openDetail(ci,{opener:opener});}
  const ni=find(NICHE);
  if(ni>-1){activateTab('niche',{silent:true});return openDetail(ni,{opener:opener});}
}
guidesEl.addEventListener('click',e=>{
  const a=e.target.closest('a.gl');
  if(!a)return;
  // P0-B: chips are real links now. Let modifier-clicks (and middle click, which fires
  // auxclick and never reaches this handler) use the browser default = open in new tab.
  if(a.href&&(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey))return;
  e.preventDefault();openByRepo(a.dataset.repo,a,a.dataset.name||(a.textContent||'').trim());
});

// 深链：#tool=<slug> 直接打开对应详情（静态工具页 / 分享链接可用）
function openFromHash(){
  const m=/^#tool=(.+)$/.exec(location.hash||'');
  if(!m)return false;
  let slug=m[1];
  try{slug=decodeURIComponent(slug);}catch(e){}
  const ci=DATA.findIndex(d=>toolSlug(d)===slug);
  if(ci>-1){activateTab('curated',{silent:true});openDetail(ci,{fromHash:true});return true;}
  const ni=NICHE.findIndex(d=>toolSlug(d)===slug);
  if(ni>-1){activateTab('niche',{silent:true});openDetail(ni,{fromHash:true});return true;}
  // niche 尚未加载时深链可能只是没到，加载完再试一次
  if(!nicheLoaded){ensureNiche(()=>{openFromHash();});}
  return false;
}
window.addEventListener('hashchange',()=>{
  if(overlay.classList.contains('open'))return;
  if(!openFromHash())closeDetail({keepHash:true});
});

// 搜索防抖：输入时不整页重排，停手 160ms 后过滤（qTimer 声明已提前到 state 附近）
let qComposing=false;
qEl.addEventListener('compositionstart',()=>{qComposing=true;});
qEl.addEventListener('compositionend',e=>{qComposing=false;clearTimeout(qTimer);const v=e.target.value;qTimer=setTimeout(()=>{state.q=v;state.limit=pageSize();render();},160);});
qEl.addEventListener('input',e=>{
  if(qComposing)return;
  clearTimeout(qTimer);
  const v=e.target.value;
  qTimer=setTimeout(()=>{state.q=v;state.limit=pageSize();render();},160);
});
qEl.addEventListener('keydown',e=>{
  if(e.key==='Enter'){clearTimeout(qTimer);state.q=e.target.value;state.limit=pageSize();render();}
});
sortEl.addEventListener('change',e=>{state.sort=e.target.value;trendSortManual=state.tab==='trending'&&e.target.value==='stars';state.limit=pageSize();render();});
langEl.addEventListener('change',e=>{state.lang=e.target.value;state.limit=pageSize();render();});
starsEl.addEventListener('change',e=>{state.minStars=+e.target.value;state.limit=pageSize();render();});
refreshEl.addEventListener('click',async()=>{
  // 立刻给反馈，避免请求较慢时看起来像「刷新失败」
  if(refreshEl.disabled)return;
  refreshEl.disabled=true;
  refreshEl.setAttribute('aria-busy','true');
  updatedEl.hidden=false;
  updatedEl.textContent='正在刷新热榜…';
  try{ await loadTrending(true); }
  finally{
    refreshEl.disabled=false;
    refreshEl.removeAttribute('aria-busy');
    render();
  }
});

/* 热榜时间窗口：天 / 周 / 月。切换后按新窗口重新取数（缓存按窗口分开存，切回不重复请求） */
function syncTrendRangeUI(){
  if(!trRangeEl)return;
  trRangeEl.querySelectorAll('.tr-btn').forEach(b=>{
    const on=b.dataset.range===state.trendRange;
    b.classList.toggle('active',on);
    b.setAttribute('aria-pressed',on?'true':'false');
  });
}
if(trRangeEl){
  trRangeEl.addEventListener('click',e=>{
    const b=e.target.closest('.tr-btn');if(!b)return;
    const r=b.dataset.range;
    if(!TREND_RANGES[r]||r===state.trendRange)return;
    state.trendRange=r;
    try{localStorage.setItem(RANGE_KEY,r);}catch(err){}
    state.trending=null;
    state.cat='all';state.minStars=0;if(starsEl)starsEl.value='0';
    state.tags.plat.length=0;state.tags.feat.length=0;state.tags.lic.length=0;
    state.limit=pageSize();
    buildPills();buildLangOptions();buildTagRow();
    syncTrendRangeUI();
    loadTrending(false);
  });
  syncTrendRangeUI();
}

/* ---- 收藏 / 对比 事件与渲染 ---- */
const favFilterBtn=document.getElementById('favFilter');
const compareBtn=document.getElementById('compareBtn');
const compareCountEl=document.getElementById('compareCount');
const compareBar=document.getElementById('compareBar');
const compareItemsEl=document.getElementById('compareItems');
const compareOverlay=document.getElementById('compareOverlay');
const compareClose=document.getElementById('compareClose');
const cmpBody=document.getElementById('cmpBody');
const compareClear=document.getElementById('compareClear');
function syncFavBtns(){
  favFilterBtn.setAttribute('aria-pressed',state.favOnly?'true':'false');
  favFilterBtn.classList.toggle('on',state.favOnly);
  favFilterBtn.innerHTML=state.favOnly?'♥ 仅看收藏':'♡ 收藏';
}
function syncCompareUI(){
  const n=CMP.size;
  compareBtn.hidden=n===0;
  if(compareCountEl)compareCountEl.textContent=String(n);
  compareBar.hidden=n===0;
  if(compareItemsEl&&n){
    compareItemsEl.innerHTML=[...CMP].map(slug=>{
      const d=DATA.concat(NICHE).find(x=>x._slug===slug);
      return d?`<span class="cmp-chip">${esc(d.name)}<button type="button" data-cmp="${esc(slug)}" aria-label="移除">×</button></span>`:'';
    }).join('');
  }
}
let toastTimer=null;
function showToast(msg){const t=document.getElementById('toast');if(!t)return;t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.hidden=true;},2000);}
function findBySlug(slug){return DATA.concat(NICHE).find(x=>x._slug===slug);}
function toggleFav(slug){
  if(FAVS.has(slug))FAVS.delete(slug);else FAVS.add(slug);
  saveSet(FAV_KEY,FAVS);
  if(state.favOnly){state.limit=pageSize();render();}
  else{
    // 只更新按钮外观，避免整页重排
    document.querySelectorAll(`[data-fav="${CSS.escape(slug)}"]`).forEach(b=>{const on=FAVS.has(slug);b.classList.toggle('on',on);b.textContent=on?'♥':'♡';b.setAttribute('aria-label',on?'取消收藏':'收藏');});
    syncFavBtns();
  }
}
function toggleCmp(slug){
  if(CMP.has(slug))CMP.delete(slug);
  else{
    if(CMP.size>=4){showToast?showToast('最多对比 4 个'):alert('最多对比 4 个');return;}
    CMP.add(slug);
  }
  saveSet(CMP_KEY,CMP);
  document.querySelectorAll(`[data-cmp="${CSS.escape(slug)}"]`).forEach(b=>b.classList.toggle('on',CMP.has(slug)));
  syncCompareUI();
}
function renderCompare(){
  const items=[...CMP].map(findBySlug).filter(Boolean);
  if(!items.length){cmpBody.innerHTML='<p>请先加入要对比的工具。</p>';return;}
  const rows=[
    ['分类',d=>(CATS[d.cat]||{}).label||'—'],
    ['主语言',d=>esc(d.lang||'—')],
    ['许可证',d=>esc(licLabel(d.lic))],
    ['星标',d=>d.stars?fmtStars(d.stars):(d.live?fmtStars(d.stars):'—')],
    ['开源替代',d=>{const a=altOf(d);return a?esc(a.name):'—';}],
    ['简介',d=>esc((d.desc||'').slice(0,80))],
  ];
  let h='<table class="cmp-table"><thead><tr><th>对比项</th>'+items.map(d=>`<th><a href="/tools/${esc(d._slug)}.html">${esc(d.name)} ↗</a></th>`).join('')+'</tr></thead><tbody>';
  for(const [label,fn] of rows){h+=`<tr><th>${label}</th>`+items.map(d=>`<td>${fn(d)}</td>`).join('')+'</tr>';}
  h+='</tbody></table>';
  cmpBody.innerHTML=h;
}
let cmpLastFocus=null;
function openCompare(){
  cmpLastFocus=document.activeElement;
  renderCompare();
  compareOverlay.classList.add('open');
  compareOverlay.setAttribute('aria-hidden','false');
  document.body.classList.add('no-scroll');
  setPageInert(true);
  try{compareClose.focus();}catch(e){}
}
function closeCompare(){
  compareOverlay.classList.remove('open');
  compareOverlay.setAttribute('aria-hidden','true');
  document.body.classList.remove('no-scroll');
  setPageInert(false);
  const f=cmpLastFocus;cmpLastFocus=null;
  if(f&&document.contains(f))f.focus();
}
compareOverlay.addEventListener('keydown',e=>tabTrap(e,compareOverlay));
favFilterBtn.addEventListener('click',()=>{state.favOnly=!state.favOnly;state.limit=pageSize();syncFavBtns();render();});
compareBtn.addEventListener('click',openCompare);
compareClose.addEventListener('click',closeCompare);
compareOverlay.addEventListener('click',e=>{if(e.target===compareOverlay)closeCompare();});
compareClear.addEventListener('click',()=>{CMP.clear();saveSet(CMP_KEY,CMP);syncCompareUI();document.querySelectorAll('.cmp-btn.on').forEach(b=>b.classList.remove('on'));});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&compareOverlay.classList.contains('open'))closeCompare();});
// 事件委托：卡片上的收藏 / 对比按钮
grid.addEventListener('click',e=>{
  const f=e.target.closest('[data-fav]');
  if(f){e.stopPropagation();e.preventDefault();toggleFav(f.getAttribute('data-fav'));return;}
  const c=e.target.closest('[data-cmp]');
  if(c){e.stopPropagation();e.preventDefault();toggleCmp(c.getAttribute('data-cmp'));return;}
});
compareItemsEl.addEventListener('click',e=>{const b=e.target.closest('[data-cmp]');if(b)toggleCmp(b.getAttribute('data-cmp'));});
syncFavBtns();syncCompareUI();

// 主题
const themeBtn=document.getElementById('themeBtn'),themeIcon=document.getElementById('themeIcon'),themeLabel=document.getElementById('themeLabel');
const SUN='<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
const MOON='<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/>';
function applyTheme(t,persist){document.documentElement.setAttribute('data-theme',t);const dark=t==='dark';themeIcon.innerHTML=dark?MOON:SUN;themeLabel.textContent=dark?'亮色':'暗色';themeBtn.setAttribute('aria-label','切换明暗主题：'+(dark?'亮色':'暗色'));if(persist){try{localStorage.setItem('osc-theme',t);}catch(e){}}}
let saved=null;try{saved=localStorage.getItem('osc-theme');}catch(e){}
applyTheme(saved||((window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'),false); // 跟随系统时不写库，写库会把系统值永久钉死
themeBtn.onclick=()=>applyTheme(document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark',true);
document.addEventListener('osc:theme',e=>{if(e&&e.detail)applyTheme(e.detail,false);}); // 系统深浅色变了，未手动选过的用户实时跟着变
document.querySelectorAll('a[href="#top"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'});}));

// 首次渲染放到 DOMContentLoaded：确保后面的 REPOS_DL 下载数据已经就绪，只渲染一次
document.addEventListener('DOMContentLoaded',()=>{
  loadDayTrend();
  buildPills();buildLangOptions();buildTagRow();
  // 手机端默认收起「更多筛选」，压缩 h1→首卡 动线（桌面 details 常开、summary 隐藏）
  if(window.matchMedia('(max-width:600px)').matches)document.querySelectorAll('.tag-fold').forEach(d=>{d.open=false;});
  openFromHash();
  // /?q=关键词 直接带搜索词进入（404 页的搜索框、以及分享搜索链接）
  let uq='';
  try{ uq=(new URLSearchParams(location.search).get('q')||'').trim(); }catch(e){}
  if(uq){ state.q=uq; qEl.value=uq; }
  render();
  // 首屏拆分：精选已渲染，异步补齐小众池（TAGS/NICHE），到位后补渲染。
  // 弹窗打开时不打断用户，等关闭弹窗后再补。
  ensureNiche(()=>{
    const merge=()=>{ buildPills();buildLangOptions();buildTagRow();renderOverview();render(); if(window.__kbRebuildFocus)window.__kbRebuildFocus(); };
    if(overlay&&overlay.classList.contains('open')){
      overlay.addEventListener('transitionend',function h(){overlay.removeEventListener('transitionend',h);merge();});
    }else{ merge(); }
  });
});


/* ---------- 赞助弹窗：微信/支付宝收款码（头部 + 底部两个入口共用） ---------- */
(function(){
  var qrOverlay=document.getElementById('qrOverlay'),
      qrBtn=document.getElementById('qrBtn'),
      qrBtnTop=document.getElementById('qrBtnTop'),
      qrClose=document.getElementById('qrClose'),
      lastOpener=null;
  if(!qrOverlay)return;
  qrOverlay.setAttribute('inert','');
  function escHandler(e){if(e.key==='Escape')closeQr();}
  qrOverlay.addEventListener('keydown',e=>tabTrap(e,qrOverlay));
  function openQr(){
    lastOpener=document.activeElement;
    qrOverlay.removeAttribute('inert');
    qrOverlay.classList.add('open');
    qrOverlay.setAttribute('aria-hidden','false');
    document.body.classList.add('no-scroll');
    if(typeof setPageInert==='function')setPageInert(true);
    document.addEventListener('keydown',escHandler);
    if(qrClose)qrClose.focus();
  }
  function closeQr(){
    qrOverlay.classList.remove('open');
    qrOverlay.setAttribute('aria-hidden','true');
    qrOverlay.setAttribute('inert','');
    document.body.classList.remove('no-scroll');
    if(typeof setPageInert==='function')setPageInert(false);
    document.removeEventListener('keydown',escHandler);
    if(lastOpener&&document.contains(lastOpener))lastOpener.focus();
    else if(qrBtn)qrBtn.focus();
  }
  if(qrBtn)qrBtn.addEventListener('click',openQr);
  if(qrBtnTop)qrBtnTop.addEventListener('click',openQr);
  if(qrClose)qrClose.addEventListener('click',closeQr);
  qrOverlay.addEventListener('click',function(e){if(e.target===qrOverlay)closeQr();});
})();

/* PWA：注册 Service Worker（离线缓存）。仅在支持的浏览器与安全上下文生效。 */
if('serviceWorker' in navigator){
  window.addEventListener('load',function(){
    navigator.serviceWorker.register('/sw.js').catch(function(){});
  });
}