/* 由 scripts/build-static.ps1 生成，请勿手改。PWA 离线缓存。 */
const CACHE='kaibang-v2-c8eadd67b119';
const PRECACHE=[
  "/",
  "/index.html",
  "/all-tools.html",
  "/404.html",
  "/sponsor.html",
  "/manifest.webmanifest",
  "/favicon.svg",
  "/apple-touch-icon.png",
  "/assets/tools.css?v=b661447566",
  "/assets/static.js?v=c734ff661f",
  "/categories/ai.html",
  "/categories/design.html",
  "/categories/dev.html",
  "/categories/host.html",
  "/categories/media.html",
  "/categories/net.html",
  "/categories/prod.html",
  "/categories/sys.html",
  "/guides/g01.html",
  "/guides/g02.html",
  "/guides/g03.html",
  "/guides/g04.html",
  "/guides/g05.html",
  "/guides/g06.html",
  "/guides/g07.html",
  "/guides/g08.html",
  "/guides/g09.html",
  "/guides/g10.html",
  "/guides/index.html",
  "/assets/theme.js?v=822c48ddb4",
  "/fonts/archivo-latin-var.woff2?v=347eef1c29",
  "/fonts/jetbrains-mono-latin-var.woff2?v=30b3242294",
  "/fonts/noto-sc-display-900.woff2?v=e681fc00a8",
  "/data/tools-curated.js?v=3a235835ee",
  "/assets/site.css?v=0a0ee6c81b",
  "/assets/monetize.css?v=baa386ce34",
  "/assets/upgrade.css?v=a596236012",
  "/assets/qr-wechat.avif?v=b61ca3b303",
  "/assets/qr-wechat.webp?v=de9c70e303",
  "/assets/qr-alipay.avif?v=3523d9bf3e",
  "/assets/qr-alipay.webp?v=8ce7c96bab",
  "/data/stars.js?v=099004b316",
  "/data/alternatives.js?v=82a5892db4",
  "/data/pinyin.js?v=437acfb801",
  "/data/icons.js?v=1aa3a6152f",
  "/data/sponsors.js?v=dee67b95bb",
  "/data/affiliates.js?v=7b836a72a4",
  "/assets/monetize.js?v=a9864c50e3",
  "/assets/app.js?v=485f6a2b02",
  "/assets/subscribe.js?v=bf70ea705f",
  "/assets/repos.js?v=92d4794aca",
  "/assets/downloads.js?v=0d9d9c40e9",
  "/data/trending-day.json",
  "/data/trending-month.json",
  "/data/trending-repo-meta.json",
  "/data/trending-week.json"
];
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(PRECACHE)).then(()=>self.skipWaiting()).catch(()=>{}));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;       // 第三方资源不缓存
  if(url.pathname.startsWith('/api/'))return;          // API 不走缓存
  // 导航请求：网络优先。成功时按 URL 缓存该页；离线先回落该页自身，再回落首页。
  // 版本升级时 activate 会删除旧缓存，因此按需缓存不会堆积过期副本。
  if(req.mode==='navigate'){
    e.respondWith(fetch(req).then(r=>{
      if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp)).catch(()=>{});}
      return r;
    }).catch(()=>caches.match(req).then(hit=>hit||caches.match('/index.html').then(r=>r||Response.error()))));
    return;
  }
  // 静态资源：缓存优先
  e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{if(r.ok){const cp=r.clone();caches.open(CACHE).then(c=>c.put(req,cp)).catch(()=>{});}return r;})));
});