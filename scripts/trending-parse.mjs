// scripts/trending-parse.mjs —— GitHub Trending 页面的解析，供 scripts/gen-trending.mjs 与本地重生成共用。
// 为什么解析页面而不是只用 Search API（2026-12-02 决定）：
// Search API 只能按「新建时间 + 当前星标」排，拿不到「窗口内涨了多少」，所以「今日」只能退化成
// 「近 1 天新建且 ≥10★」，实测出来全是个人小账号的刷星候选。github.com/trending 的日/周/月榜单
// 直接给 stars today / this week / this month，是 GitHub 官方对「热」的定义。
// 实测（当天）：https://github.com/trending?since=daily 是服务端渲染，页面里有 article.Box-row，
// 每条带 /<owner>/<repo>/stargazers 与「N stars today」。匿名访问无需登录。
// 未登录时标题区的仓库链接会被包成 /login?return_to=…，所以名字要从 stargazers / forks 链接取。

const num = s => +String(s || '').replace(/[^\d]/g, '') || 0;

export function parseTrendingHtml(html) {
  const out = [];
  for (const m of String(html).matchAll(/<article class="Box-row">([\s\S]*?)<\/article>/g)) {
    const h = m[1];
    const full = (/href="\/([^"]+?)\/stargazers"/.exec(h) || /href="\/([^"]+?)\/forks"/.exec(h) || [, ''])[1];
    if (!full || !full.includes('/')) continue;
    const stars = num((/href="\/[^"]+?\/stargazers"[\s\S]*?<\/svg>([\s\S]*?)<\/a>/.exec(h) || [, ''])[1]);
    const forks = num((/href="\/[^"]+?\/forks"[\s\S]*?<\/svg>([\s\S]*?)<\/a>/.exec(h) || [, ''])[1]);
    const gain = num((/([\d,]+)\s*stars?\s+(?:today|this week|this month)/.exec(h) || [, ''])[1]);
    const lang = ((/<span itemprop="programmingLanguage">([^<]*)</.exec(h) || [, ''])[1] || '').trim();
    const desc = ((/<p class="col-9[^"]*"[^>]*>([\s\S]*?)<\/p>/.exec(h) || [, ''])[1] || '')
      .replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();
    out.push({ full_name: full, stars, forks, gain, lang, desc, url: 'https://github.com/' + full });
  }
  return out;
}
