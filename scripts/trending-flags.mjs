// scripts/trending-flags.mjs —— 热榜「刷星 / 异常」标记判据。线上快照与《热榜周报》共用这一份。
//
// 判据来源与实测：《热榜周报 2026-W50 审校说明》(2026-12-08)。该期在 41 条上榜仓库上跑通：
// 人工剔除 3 条（awesome-design-md 贡献者仅 4、daily_stock_analysis fork/star=77.9%、heretic 已归档），
// 披露但不剔除 3 条（superpowers/Strata/orca 增速 600~790★/天）。本模块把这三条做成可执行代码。
//
// 为什么是「结构型」判据而不是 W49 的「按创建时间＋命名模式」：2026-12-02 起主源换成
// github.com/trending（窗口内涨星），趋势榜已把「刚注册批量号」挤出去，剩下的异常是「老壳新刷」——
// 表现为星标量级与 fork / 贡献者结构失衡。W49 那套启发式在新口径下会漏（见 scripts/trending-parse.mjs 注释）。
//
// 本模块只产出「标记」，绝不改排序、不删条目。过滤 / 降权 / 正文披露由展示层与周报侧各自决定，
// 「GitHub 官方趋势榜」的对外口径不变——静默删条目会带来「你改过 GitHub 的榜单」的解释成本。

// 阈值集中在这里，要调判据只改这一处（check-build.ps1 用 --selftest 守住这些判据不退化）。
export const FLAG_THRESHOLDS = {
  forkRatioMin: 0.04,       // fork/star 低于此 → star 虚高但没人 fork 衍生（纯刷星嫌疑）
  forkRatioMax: 0.25,       // fork/star 高于此 → fork 农场特征（成批 fork 撑场面）
  contribStarFloor: 50000,  // 星标超过这个量级才回查贡献者（控住 API 开销）
  contribMin: 10,           // 高星却列名贡献者少于此数 → 与星标量级失衡
  growthPerDayMax: 500,     // 星标 ÷ 仓库年龄(天) 高于此 → 增速异常陡，正文需披露
};

// 增长口径说明：用「当前总星标 ÷ 创建至今天数」（W50 用此口径命中 787/755/617），
// 不是「窗口内涨星 ÷ 窗口天数」——后者在趋势榜里会把 500★/天以上的正常热门仓库全标出来
// （实测 21 条），失去「只盯最陡一档」的意义。
const DAY = 86400000;

// 结构判据的知名特例：fork / 贡献者两项跳过（增速与归档判据照常生效）。
// bitcoin/bitcoin fork/star≈43% 是「大家 clone 源码」的正常形态，W50 明确「别当 bug」。
// 要新增豁免：这里加 full_name（小写）。这是一份「人工确认过、确实越界但不是刷星」的白名单，保持极小。
export const FLAG_EXEMPT = new Set([
  'bitcoin/bitcoin',
]);

export const FLAG_NAMES = ['archived', 'fork_ratio_abnormal', 'few_contributors', 'steep_growth'];

// evalFlags(item, meta) → string[] 命中的标记（顺序稳定，见 FLAG_NAMES）。
//   item：快照条目，用到 full_name / stars / forks。
//   meta：可选 API 回查结果 { created_at?, archived?, contributors? }。
//         缺哪个字段，对应判据就跳过（fail-open：宁可不标，也不因取不到数就误标 / 阻塞快照生成）。
export function evalFlags(item, meta = {}) {
  const T = FLAG_THRESHOLDS;
  const fn = String(item.full_name || '').toLowerCase();
  const exempt = FLAG_EXEMPT.has(fn);
  const stars = item.stars || 0;
  const forks = item.forks || 0;
  const flags = [];

  // A. 已归档：作者停更，涨幅只是归档后的余温，不作推荐。
  if (meta.archived === true) flags.push('archived');

  // B. fork/star 结构失衡（过低=纯刷星 / 过高=fork 农场）。纯用快照字段，无需 API。
  if (stars > 0 && !exempt) {
    const r = forks / stars;
    if (r < T.forkRatioMin || r > T.forkRatioMax) flags.push('fork_ratio_abnormal');
  }

  // C. 高星却列名贡献者极少（刷星号通常贡献者个位数）。需 meta.contributors。
  if (!exempt && stars > T.contribStarFloor &&
      typeof meta.contributors === 'number' && meta.contributors < T.contribMin) {
    flags.push('few_contributors');
  }

  // D. 增速异常陡：星标 ÷ 仓库年龄(天) 过高。需 meta.created_at。
  if (typeof meta.created_at === 'string' && meta.created_at && stars > 0) {
    const created = Date.parse(meta.created_at);
    if (!Number.isNaN(created)) {
      const age = Math.max(1, Math.round((Date.now() - created) / DAY));
      if (stars / age > T.growthPerDayMax) flags.push('steep_growth');
    }
  }

  return flags;
}

// ---------------------------------------------------------------------------
// 自检（node scripts/trending-flags.mjs --selftest）
// 这是「故意喂刷星数据、断言必须报出来」的负向守卫：任一判据被改坏，退出码非 0，
// check-build.ps1 随即失败。fixture 覆盖四条判据的正/负样本 + bitcoin 豁免 + 缺字段 fail-open。
// ---------------------------------------------------------------------------
function selftest() {
  const errs = [];
  const dayAgo = n => new Date(Date.now() - n * DAY).toISOString();
  const has = (f, name, want) => {
    const got = evalFlags(f.item, f.meta || {});
    const ok = want ? got.includes(name) : !got.includes(name);
    if (!ok) errs.push(`${f.label}: 期望${want ? '命中' : '不命中'} ${name}，实际 [${got.join(',')}]`);
  };

  // 判据 B：fork/star 结构
  has({ label: 'fork/star=0.8 应报 fork_ratio_abnormal', item: { full_name: 'Fake/Farm', stars: 1000, forks: 800 } }, 'fork_ratio_abnormal', true);
  has({ label: 'fork/star=0.01 过低应报', item: { full_name: 'Fake/StarOnly', stars: 1000, forks: 5 } }, 'fork_ratio_abnormal', true);
  has({ label: 'fork/star=0.17 正常不报', item: { full_name: 'Real/Normal', stars: 1000, forks: 170 } }, 'fork_ratio_abnormal', false);
  has({ label: 'bitcoin 43% 豁免不报', item: { full_name: 'bitcoin/bitcoin', stars: 92120, forks: 39880 } }, 'fork_ratio_abnormal', false);

  // 判据 C：高星少贡献者
  has({ label: '13万星 / 4 贡献者 应报 few_contributors', item: { full_name: 'Fake/BigFew', stars: 136971, forks: 1000 }, meta: { contributors: 4 } }, 'few_contributors', true);
  has({ label: '13万星 / 12 贡献者 不报', item: { full_name: 'Fake/BigMany', stars: 136971, forks: 1000 }, meta: { contributors: 12 } }, 'few_contributors', false);
  has({ label: '3万星少贡献者 未过星标线不报', item: { full_name: 'Fake/MidFew', stars: 30000, forks: 1000 }, meta: { contributors: 4 } }, 'few_contributors', false);

  // 判据 D：增速（created_at 相对今天取，保证任何运行日期都稳定可判）
  has({ label: '10 天 10 万星 应报 steep_growth', item: { full_name: 'Fake/Fast', stars: 100000, forks: 1000 }, meta: { created_at: dayAgo(10) } }, 'steep_growth', true);
  has({ label: '400 天 10 万星 不报', item: { full_name: 'Fake/Slow', stars: 100000, forks: 1000 }, meta: { created_at: dayAgo(400) } }, 'steep_growth', false);

  // 判据 A：归档
  has({ label: 'archived 应报 archived', item: { full_name: 'Fake/Done', stars: 46303, forks: 5000 }, meta: { archived: true } }, 'archived', true);

  // fail-open：缺 created_at / contributors 时相关判据不报，也不抛异常
  const missing = evalFlags({ full_name: 'Fake/NoMeta', stars: 100000, forks: 1000 }, {});
  if (missing.includes('steep_growth') || missing.includes('few_contributors')) errs.push('缺 meta 却报了依赖 API 的判据');

  if (errs.length) { console.error('trending-flags --selftest 失败:\n  - ' + errs.join('\n  - ')); process.exit(1); }
  console.log('trending-flags --selftest: 判据断言全部通过（fork/star 0.8/0.01 命中、bitcoin 豁免、少贡献者、陡增速、归档、缺字段 fail-open）');
}

if (process.argv.includes('--selftest')) selftest();
