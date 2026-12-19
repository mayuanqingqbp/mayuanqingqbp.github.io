# 部署现实与安全头落地方案（Deployment Reality）

> 本文件记录 **线上运行时真实状态** 与 **本次升级中安全头为什么只能以 `<meta>` 形式落地**。
> 任何后续接手的人（包括未来的自己）请先读本文件，再判断"为什么没有 `_headers`"。
>
> 探测时间：2026-12-19。探测方式：对 https://kaibang.net/ 直接发起 HTTP 请求并读取响应头。

---

## 1. 线上运行时事实（探测结论）

| 项目 | 实测结果 | 影响 |
| --- | --- | --- |
| 托管平台 | GitHub Pages（响应头 `Server: GitHub.com`） | 平台能力由 GitHub 固定，仓库文件不能改变它 |
| CDN | Fastly（回源 IP 段 `185.199.108.153` ~ `185.199.111.153`） | 边缘缓存由 Fastly 承担 |
| 缓存策略 | 全站静态资源 `Cache-Control: public, max-age=600` | 所有文件统一 10 分钟，**无法按路径差异化** |
| 跨域 | 全站 `Access-Control-Allow-Origin: *` | 静态站无敏感接口，风险可接受 |
| `Content-Security-Policy` | **不存在** | 本次升级的 P0-A 目标 |
| `Strict-Transport-Security` | **不存在** | 仓库文件无法下发，见 §4 |
| `X-Frame-Options` | **不存在** | 同上 |
| `X-Content-Type-Options` | **不存在** | 同上 |
| `Referrer-Policy` | **不存在** | 同上 |
| `/api/trending` | **404** | 该端点已停用，前端实际读取 `/data/trending-*.json` 静态快照 |

**核心结论：GitHub Pages 不提供任何"由仓库内容驱动 HTTP 响应头"的机制。**
`_headers`（Netlify 约定）、`netlify.toml`、`_redirects` 在 GitHub Pages 上都是惰文件——它们随仓库一起被发布成静态文件（可被 GET 到），但没有任何组件读取它们。本仓库中的 `netlify.toml` / `_redirects` / `netlify/` 属于历史遗留，**当前对线上行为零影响**。

---

## 2. 因此 P0-A 采取的做法：`<meta>` CSP 全站注入

在 532 个 HTML 文件的 `<meta charset>` 之后注入：

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'">
```

注入脚本：`scripts/apply-meta-csp.mjs`（幂等，重复执行输出 `skipped=532`，不会产生重复标签）。

### 为什么这套指令是安全的（已做全站审计）

* `script-src 'self'`：全站 0 处内联 `<script>` 内容、0 处 `on*=` 事件属性（`scripts/csp-audit.mjs` 审计通过）。13 个脚本全部外链，其中 `theme.js` 在 `<head>` 同步执行以避免暗色模式 FOUC，其余 12 个 `defer`。
* `style-src 'self'`：全站 0 处内联 `<style>` 块、0 处 `style=` 属性。
* `img-src 'self' data:`：图标为本地 `/assets/icons/<owner>.webp`；`data:` 兜底 SVG 占位。
* `connect-src 'self'`：`/data/*.json`、`/api/*`（已停用的调用会失败但不影响渲染）均为同源。
* `object-src 'none'`、`base-uri 'self'`、`form-action 'self'`：关闭插件、`<base>` 劫持与表单外泄。

### 验证

* `tmp/csp-probe.mjs`（Playwright，本地静态服务器）覆盖 9 类页面：`/`、`/all-tools`、`/404`、`/sponsor`、`/tools/vs-code`、`/categories/dev`、`/guides/g01`、`/alternatives/figma` → 控制台 0 条 CSP violation，页面功能正常。

---

## 3. `<meta>` CSP 的已知边界（不要误以为它等价于响应头）

`http-equiv` 只是响应头的**受限子集**。以下指令写进 `<meta>` 会被浏览器**静默忽略**，规范如此：

* `frame-ancestors`
* `report-uri` / `report-to`
* `sandbox`

所以：

1. 本次 CSP **不含** `frame-ancestors`。点击劫持防护仍依赖 §4 的迁移补齐。
2. 没有违规上报（report-only）通道。
3. `<meta>` CSP 只保护"从该 HTML 文档开始"的加载，不覆盖目录列表、404 页之外的非 HTML 资源（例如直接访问 `/data/x.json`）。

关于点击劫持，需要明确一个判断：**审计报告建议的是 `frame-ancestors: SAMEORIGIN` / `X-Frame-Options: SAMEORIGIN`，本仓库不采纳**。全站无登录态、无支付、无跨站可写操作，被嵌场景（把工具站嵌进第三方后台）不存在业务收益；保持更严格的口径更安全。迁移到可下发响应头的平台后，建议下发：

```
Content-Security-Policy: ... ; frame-ancestors 'none'
X-Frame-Options: DENY
```

---

## 4. 迁移路径：什么时候才能补齐真响应头

三选一，按运维成本从低到高：

### 方案 A：Cloudflare Pages（推荐，改动最小）

在 Pages 项目 → Rules → Transform Rules / Headers 中为所有响应添加：

```
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
X-Frame-Options: DENY
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
Content-Security-Policy: <与 §2 相同的内容> ; frame-ancestors 'none'
Cache-Control: 见下表按路径差异化
```

> 注意：迁移到可下发响应头的平台后，**保留 `<meta>` CSP**（纵深防御，且万一某条路径头缺失仍有兜底）。届时把 `<meta>` 与响应头内容保持一致，避免"头比 meta 宽"造成误解。

### 方案 B：Netlify

`netlify.toml` 会立即从惰文件变成生效配置。本仓库已有该文件，可直接在其中补 `[[headers]]` 块。**只有切到 Netlify 后这段才有意义，在 GitHub Pages 上写了也不会执行。**

### 方案 C：自有服务器 + Nginx 前置

```nginx
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header X-Frame-Options "DENY" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'" always;
```

> 用 Nginx 前置时 `always` 不可省，否则 4xx/5xx 响应不带安全头。
> HSTS 的 `preload` 只有在确认永久 HTTPS 后才加，且加后不可轻易回退。

### 迁移后建议的缓存差异化

| 路径 | 建议 `Cache-Control` | 理由 |
| --- | --- | --- |
| `/*.html` | `public, max-age=0, must-revalidate` | 内容随构建变化，避免 10 分钟内看到旧版 |
| `/assets/**`、`/fonts/**`（带指纹） | `public, max-age=31536000, immutable` | 文件名含 hash |
| `/data/*.json` | `public, max-age=600, stale-while-revalidate=86400` | 无指纹，见 §5 |
| `/sw.js` | `public, max-age=0, must-revalidate` | SW 更新依赖及时取到新文件 |

---

## 5. 本次已修的缓存问题：`netlify.toml` 中 `/data/*`

原配置把 `/data/*` 也标成 `immutable`，而这些 JSON 文件名**不含内容指纹**（例如 `trending-*.json`），一旦被浏览器长期缓存就无法更新。已改为：

```toml
# /data/*.json 文件名不含内容指纹，不能用 immutable，否则趋势数据更新后浏览器仍会长期读取旧快照
[[headers]]
  for = "/data/*"
  [headers.values]
    Cache-Control = "public, max-age=600, stale-while-revalidate=86400"
```

**诚实说明：** 只要仍托管在 GitHub Pages，这条修改同样**不会生效**（见 §1）。它是为迁移后准备的，同时也是防止将来有人把站点迁到 Netlify 时踩坑。线上 `max-age=600` 由 GitHub Pages 统一下发，与 JSON 是否 immutable 无关，所以当前线上没有因此出错。

---

## 6. `/api/trending` 现状

线上 `GET /api/trending` 返回 **404**，说明服务端趋势接口已停用。前端不依赖它——真实数据来源是仓库内的静态快照 `/data/trending-*.json`，由 `.github/workflows` 定期刷新（提交记录形如 `chore: refresh trending snapshots [skip ci]`）。

排查提示：如果在 DevTools Network 里看到 `/api/trending` 失败，那是历史遗留调用，**不是故障**，不影响渲染。彻底清理该调用属于独立的代码卫生任务，本次升级未包含（避免超出必要范围）。

---

## 7. Service Worker 更新链（改资源后必须理解）

`sw.js` 由 `scripts/build-static.ps1`（约 L1417–L1478）生成，不要手改。

* 缓存名：`kaibang-v2-<PRECACHE 内容指纹>`。当前值为 `kaibang-v2-25196dc75aec`，PRECACHE 共 56 个 URL。
* 指纹算法：`Get-ShortHash`（约 L148–L156）= SHA-256 前 10 位小写十六进制。
* 网络策略：**导航请求走网络优先**，所以发新 HTML 后用户下次导航即拿到新版；SW 自身在下次导航时被更新并接管。
* 因此"改了 HTML/CSS/JS 但线上不变"的排查顺序是：
  1. GitHub Pages 的 10 分钟 CDN 缓存是否还在；
  2. `sw.js` 的 CACHE 名是否随 PRECACHE 内容换代（未换代 = 生成器没跑到）；
  3. 硬刷新 / 注销 SW 验证。
* 校验工具：`node scripts/sw-version.mjs`（仓库内）。它会用生成器同样的配方重算指纹并与 `sw.js` 里的 CACHE 名比对。
  * 特例：当 PRECACHE **集合相同仅顺序不同** 时（例如 `index.html` 内 script 顺序变化导致生成顺序改变），脚本按生成器顺序落盘而不是报错——这是刻意的放行分支，不是 bug。
* **注意**：`sw.js` 使用 LF 换行且**没有结尾换行符**。用工具改写时不要引入 CRLF 或尾换行，否则会产生整文件 diff 且指纹重算结果不一致。

---

## 8. 部署清单

```powershell
# 1. 构建（生成 guides/、tools/、sw.js、sitemap.xml 等派生产物）
powershell -ExecutionPolicy Bypass -File scripts\build-static.ps1

# 2. 预渲染首页首屏（幂等；输出 NO CHANGE + exit 3 表示已是最新，属正常）
node scripts\prerender-home.mjs . --port 8135

# 3. 校验 SW 指纹
node scripts\sw-version.mjs

# 4. 提交推送（GitHub Pages 由 push 触发发布）
git add -A
git commit -m "..."
git push
```

## 9. 回滚清单

```powershell
# 查看发布历史
git log --oneline -10

# 单文件回滚（例如首页预渲染出问题）
git checkout <good-sha> -- index.html

# 整站回滚（发布是纯静态 push，回滚即重新发布旧提交）
git revert --no-commit <bad-sha>..<HEAD>
git commit -m "revert: roll back <bad-sha>"
git push

# 若问题出在 SW 缓存了坏资源：改 sw.js CACHE 名换代并推送；
# 或在 Pages 上临时下线 sw.js 注册，强制客户端下次访问获取干净版本。
```

## 10. 上线后 5 分钟自检

```powershell
# 安全头 / 缓存头（GitHub Pages 上除 meta CSP 外仍为空，属预期）
curl.exe -sI https://kaibang.net/ | Select-String -Pattern "server|cache-control|content-type"

# meta CSP 是否已随发布生效
curl.exe -s https://kaibang.net/ | Select-String -Pattern "Content-Security-Policy"

# 预渲染是否在（无 JS 也应有卡片文本）
curl.exe -s https://kaibang.net/ | Select-String -Pattern "class=`"gl`"" | Measure-Object -Line

# guides 派生页可达
curl.exe -s -o $null -w "%{http_code}`n" https://kaibang.net/guides/g01.html

# SW 换代确认
curl.exe -s https://kaibang.net/sw.js | Select-String -Pattern "kaibang-v2-"
```
