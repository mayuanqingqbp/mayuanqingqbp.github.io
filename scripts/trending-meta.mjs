// scripts/trending-meta.mjs —— 为热榜标记补 API 回查的元信息（created_at / archived / 列名贡献者数）。
// 判据 B（fork/star）只用快照字段；判据 C（少贡献者）与 D（增速）需要这三项，GitHub 趋势榜页面没有。
//
// API 开销控制（匿名限额仅 60 次/小时，W50 制稿时打满过一次；CI 有 GITHUB_TOKEN=5000/小时）：
//  - created_at 永不变 → 缓存进 data/trending-repo-meta.json，提交回仓库，CI 间持久，命中不再联网。
//  - contributors 只对「星标 > contribStarFloor」的少数条目查，且按 24h TTL 限频。
//  - archived 偶发变化 → 随 repo-meta 按 24h TTL 刷新（一次 /repos 调用顺带回 created_at+archived）。
//  - 每次运行按星标降序限次（有 token 宽、无 token 紧），取不到就跳过该条目的相关判据（fail-open，绝不阻塞快照生成）。
import fs from 'node:fs';
import path from 'node:path';
import { FLAG_THRESHOLDS } from './trending-flags.mjs';

const OUT_DIR = path.join(import.meta.dirname, '..', 'data');
const CACHE_FILE = path.join(OUT_DIR, 'trending-repo-meta.json');
const META_TTL = 24 * 3600 * 1000;
const CONTRIB_TTL = 24 * 3600 * 1000;
const GAP_MS = 400;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function loadCache() { try { return JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8')); } catch { return {}; } }
function saveCache(c) { fs.writeFileSync(CACHE_FILE, JSON.stringify(c), 'utf8'); }

async function getJson(url, headers) {
  try {
    const res = await fetch(url, { headers });
    if (!res.ok) return { status: res.status };
    return { status: 200, data: await res.json() };
  } catch (e) { return { status: 0, err: String(e && e.message || e) }; }
}

// enrichMeta([{full_name, stars}], headers) → { [full_name]: { created_at, archived, contributors } }
// headers 需含 UA/Accept；有 GITHUB_TOKEN 时应带 Authorization（决定是否宽限次）。整体 fail-open：任何失败只让标记变少。
export async function enrichMeta(repoList, headers = {}, opts = {}) {
  const log = opts.log || (() => {});
  const hasToken = !!headers.Authorization;
  const META_MAX = hasToken ? 60 : 10;
  const CONTRIB_MAX = hasToken ? 60 : 10;
  const T = FLAG_THRESHOLDS;
  const cache = loadCache();
  const now = Date.now();
  const byStarsDesc = (a, b) => (b.stars || 0) - (a.stars || 0);

  const needMeta = repoList
    .filter(r => { const e = cache[r.full_name]; return !e || !e.created_at || (now - (e.meta_ts || 0)) > META_TTL; })
    .sort(byStarsDesc).slice(0, META_MAX);
  const needContrib = repoList
    .filter(r => (r.stars || 0) > T.contribStarFloor)
    .filter(r => { const e = cache[r.full_name]; return !e || typeof e.contributors !== 'number' || (now - (e.contrib_ts || 0)) > CONTRIB_TTL; })
    .sort(byStarsDesc).slice(0, CONTRIB_MAX);

  for (const r of needMeta) {
    const res = await getJson('https://api.github.com/repos/' + r.full_name, headers);
    if (res.status === 200) {
      const e = cache[r.full_name] || (cache[r.full_name] = {});
      if (res.data.created_at) e.created_at = res.data.created_at;
      e.archived = !!res.data.archived;
      e.meta_ts = now;
    }
    await sleep(GAP_MS);
  }
  for (const r of needContrib) {
    const res = await getJson(`https://api.github.com/repos/${r.full_name}/contributors?per_page=100&anon=true`, headers);
    if (res.status === 200 && Array.isArray(res.data)) {
      const e = cache[r.full_name] || (cache[r.full_name] = {});
      e.contributors = res.data.length;
      e.contrib_ts = now;
    }
    await sleep(GAP_MS);
  }
  saveCache(cache);

  const out = {};
  for (const r of repoList) {
    const e = cache[r.full_name];
    if (e) out[r.full_name] = { created_at: e.created_at, archived: e.archived, contributors: e.contributors };
  }
  log(`  刷星标记 meta 回查: repo-meta ${needMeta.length} / contributors ${needContrib.length} 次（缓存 ${Object.keys(cache).length} 条，${hasToken ? '带 token' : '匿名'}）`);
  return out;
}
