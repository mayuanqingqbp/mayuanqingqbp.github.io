// /api/releases —— 服务端抓取「二进制直下」项目的最新版本号与资产列表
// 10 分钟内存缓存；配置 GITHUB_TOKEN 后限额 5000 次/小时，冷启动一次抓完也不会被限流。
// 前端目前以内嵌 assets/repos.js 为主，此接口保留给需要实时版本号/资产的场景。
const TTL = 10 * 60 * 1000;
const FORCE_MIN_GAP = 60 * 1000;
let cache = { t: 0, d: {}, lastForce: 0 };

function jsonHeaders(maxAge) {
  return {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': maxAge > 0 ? `public, max-age=0, s-maxage=${maxAge}, stale-while-revalidate=86400` : 'no-store',
    'netlify-cdn-cache-control': maxAge > 0 ? `public, s-maxage=${maxAge}, stale-while-revalidate=86400` : 'no-store',
    'x-content-type-options': 'nosniff',
  };
}

export default async (req) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return new Response(JSON.stringify({ error: 'method not allowed' }), { status: 405, headers: jsonHeaders(0) });
  }
  const url = new URL(req.url);
  const wantsForce = url.searchParams.get('refresh') === '1';
  const force = wantsForce && Date.now() - cache.lastForce > FORCE_MIN_GAP;
  if (force) cache.lastForce = Date.now();
  if (!force && Date.now() - cache.t < TTL && Object.keys(cache.d).length) {
    return new Response(JSON.stringify(cache.d), { headers: jsonHeaders(600) });
  }

  // 与页面 REPOS_DL 中 type==='A' 的仓库保持一致（构建时同步）
/* 由 build-static.ps1 从 REPOS_DL(type=A) 生成，请勿手改。 */
const A_REPOS = ['neovim/neovim', 'zed-industries/zed', 'junegunn/fzf', 'BurntSushi/ripgrep', 'nushell/nushell', 'jesseduffield/lazygit', 'astral-sh/ruff', 'oven-sh/bun', 'obsproject/obs-studio', 'ollama/ollama', 'HandBrake/HandBrake', 'mudler/LocalAI', 'Homebrew/brew', 'syncthing/syncthing', 'caddyserver/caddy', 'sxyazi/yazi', 'pnpm/pnpm', 'denoland/deno', 'qdrant/qdrant', 'prometheus/prometheus', 'grafana/grafana', 'restic/restic', 'charmbracelet/gum', 'casey/just', 'charmbracelet/glow', 'bootandy/dust', 'jesseduffield/lazydocker', 'sharkdp/bat', 'sharkdp/fd', 'ajeetdsouza/zoxide', 'dalance/procs', 'atuinsh/atuin', 'jdx/mise', 'lsd-rs/lsd', 'ducaale/xh', 'watchexec/watchexec', 'micro-editor/micro', 'jarun/nnn', 'aristocratos/btop', 'audacity/audacity', 'fatedier/frp', 'SagerNet/sing-box', 'rclone/rclone', 'duckdb/duckdb', 'meilisearch/meilisearch', 'OpenShot/openshot-qt', 'musescore/MuseScore', 'processing/processing4', 'godotengine/godot', 'AUTOMATIC1111/stable-diffusion-webui', 'helix-editor/helix', 'SubtitleEdit/subtitleedit', 'filebrowser/filebrowser', 'Stirling-Tools/Stirling-PDF', 'audacious-media-player/audacious', 'drawpile/Drawpile', 'mypaint/mypaint', 'PintaProject/Pinta'];
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'kaibang-net', 'X-GitHub-Api-Version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  const results = await Promise.all(A_REPOS.map(async (repo) => {
    try {
      const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, { headers });
      if (!res.ok) return [repo, cache.d[repo] || null];
      const d = await res.json();
      // 只保留三大平台资产，按 平台(windows>darwin>linux) × 架构(amd64优先) 排序后截断，
      // 否则 rclone 这类 100+ 资产的仓库会把 windows 包切掉
      const keep = (d.assets || []).filter(a => /windows|win-x86|win64|osx|darwin|macos|linux/i.test(a.name));
      const sk = n => {
        const x = n.toLowerCase();
        const plat = /windows/i.test(x) ? 0 : /osx|darwin|macos/i.test(x) ? 1 : 2;
        const arch = /x86_64|amd64/i.test(x) ? 0 : /arm64|aarch64/i.test(x) ? 1 : 2;
        return plat * 3 + arch;
      };
      const pool = (keep.length ? keep : (d.assets || [])).sort((a, b) => sk(a.name) - sk(b.name));
      return [repo, {
        tag: d.tag_name,
        assets: pool.slice(0, 20).map(a => ({ n: a.name, s: a.size, u: a.browser_download_url })),
      }];
    } catch (e) {
      return [repo, cache.d[repo] || null];
    }
  }));
  cache = { t: Date.now(), d: Object.fromEntries(results), lastForce: cache.lastForce };
  return new Response(JSON.stringify(cache.d), { headers: jsonHeaders(600) });
};
