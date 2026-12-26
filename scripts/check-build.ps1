# 部署前自检：确认 _headers 的 CSP 哈希与 HTML 内联脚本一致、index.html 的资源指纹是最新的。
#   powershell -ExecutionPolicy Bypass -File scripts\check-build.ps1
# 退出码 0 = 全部通过；1 = 有需要重跑 build-static.ps1 的地方。
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$fail=New-Object System.Collections.Generic.List[string]

# 期望数量来自数据源，不再写死 448/465
$dataSrc=[IO.File]::ReadAllText((Join-Path $root 'data\tools-data.js'),[Text.Encoding]::UTF8)
$expectedTools=[regex]::Matches($dataSrc,'\{\s*name:"([^"]+)"').Count
$dsIdx=$dataSrc.IndexOf('const DATA ='); $nsIdx=$dataSrc.IndexOf('const NICHE =')
$expectedCurated=if($dsIdx -ge 0 -and $nsIdx -gt $dsIdx){[regex]::Matches($dataSrc.Substring($dsIdx,$nsIdx-$dsIdx),'\{\s*name:"([^"]+)"').Count}else{0}

function Get-ShortHash([string]$path){
  if(-not (Test-Path -LiteralPath $path)){ return 'missing' }
  $sha=[Security.Cryptography.SHA256]::Create()
  try{ $h=$sha.ComputeHash([IO.File]::ReadAllBytes($path)) } finally { $sha.Dispose() }
  return ([BitConverter]::ToString($h) -replace '-','').ToLowerInvariant().Substring(0,10)
}

function Get-InlineScriptHashes([string]$html){
  $out=New-Object System.Collections.Generic.List[string]
  foreach($m in [regex]::Matches($html,'(?s)<script([^>]*)>(.*?)</script>')){
    $attrs=$m.Groups[1].Value
    if($attrs -match '(?i)\bsrc\s*='){ continue }
    if($attrs -match '(?i)type\s*=\s*["''](application/ld\+json|application/json|text/plain)'){ continue }
    $body=$m.Groups[2].Value
    if([string]::IsNullOrWhiteSpace($body)){ continue }
    # 浏览器按 LF 规范化后的文本算哈希
    $body=$body.Replace("`r`n","`n").Replace("`r","`n")
    $sha=[Security.Cryptography.SHA256]::Create()
    try{ $hb=$sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($body)) } finally { $sha.Dispose() }
    $b=[Convert]::ToBase64String($hb)
    if(-not $out.Contains($b)){ $out.Add($b) }
  }
  return $out
}

# ---------- 1. CSP 哈希 ----------
$hdrFile=Join-Path $root '_headers'
$tm=[IO.File]::ReadAllText($hdrFile,[Text.Encoding]::UTF8)
$cm=[regex]::Match($tm,'(?m)^\s*Content-Security-Policy:\s*(.+)$')
if(-not $cm.Success){ $fail.Add('_headers 里找不到 Content-Security-Policy') }
else{
  $cspHashes=[regex]::Matches($cm.Groups[1].Value,"'sha256-([^']+)'") | ForEach-Object { $_.Groups[1].Value }
  $htmlFiles=@((Join-Path $root 'index.html'),(Join-Path $root 'all-tools.html'),(Join-Path $root '404.html'),(Join-Path $root 'sponsor.html'))
  $htmlFiles+=(Get-ChildItem (Join-Path $root 'tools') -Filter *.html | ForEach-Object { $_.FullName })
  $htmlFiles+=(Get-ChildItem (Join-Path $root 'categories') -Filter *.html -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
  $htmlFiles+=(Get-ChildItem (Join-Path $root 'guides') -Filter *.html -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
  $need=New-Object System.Collections.Generic.List[string]
  foreach($f in $htmlFiles){
    if(-not (Test-Path -LiteralPath $f)){ continue }
    foreach($b in (Get-InlineScriptHashes ([IO.File]::ReadAllText($f,[Text.Encoding]::UTF8)))){
      if(-not $need.Contains($b)){ $need.Add($b) }
    }
  }
  foreach($b in $need){
    if(-not ($cspHashes -contains $b)){ $fail.Add("CSP 缺少内联脚本哈希 sha256-$b（有内联脚本改过，需重跑 build-static.ps1）") }
  }
  foreach($b in $cspHashes){
    if(-not $need.Contains($b)){ $fail.Add("CSP 里的 sha256-$b 已不对应任何内联脚本（过期哈希，重跑 build-static.ps1 清理）") }
  }
  if(-not $fail.Count){ "CSP: $($need.Count) 个内联脚本哈希全部匹配" }
}

# ---------- 2. 首页资源指纹 ----------
$indexFile=Join-Path $root 'index.html'
$html=[IO.File]::ReadAllText($indexFile,[Text.Encoding]::UTF8)
$assetMap=[ordered]@{
  '/data/tools-curated.js'                = 'data\tools-curated.js'
  '/data/stars.js'                        = 'data\stars.js'
  '/data/alternatives.js'                 = 'data\alternatives.js'
  '/data/pinyin.js'                       = 'data\pinyin.js'
  '/data/icons.js'                        = 'data\icons.js'
  '/data/sponsors.js'                     = 'data\sponsors.js'
  '/data/affiliates.js'                   = 'data\affiliates.js'
  '/assets/monetize.js'                   = 'assets\monetize.js'
  '/assets/monetize.css'                  = 'assets\monetize.css'
  '/assets/subscribe.js'                  = 'assets\subscribe.js'
  '/assets/repos.js'                      = 'assets\repos.js'
  '/assets/theme.js'                      = 'assets\theme.js'
  '/assets/app.js'                        = 'assets\app.js'
  '/assets/downloads.js'                  = 'assets\downloads.js'
  '/assets/site.css'                      = 'assets\site.css'
  '/assets/qr-wechat.avif'                = 'assets\qr-wechat.avif'
  '/assets/qr-alipay.avif'                = 'assets\qr-alipay.avif'
  '/assets/qr-wechat.webp'                = 'assets\qr-wechat.webp'
  '/assets/qr-alipay.webp'                = 'assets\qr-alipay.webp'
  '/fonts/archivo-latin-var.woff2'        = 'fonts\archivo-latin-var.woff2'
  '/fonts/jetbrains-mono-latin-var.woff2' = 'fonts\jetbrains-mono-latin-var.woff2'
  '/fonts/noto-sc-display-900.woff2'      = 'fonts\noto-sc-display-900.woff2'
}
$stampOk=0
foreach($url in $assetMap.Keys){
  $want=Get-ShortHash (Join-Path $root $assetMap[$url])
  $ms=[regex]::Matches($html,[regex]::Escape($url)+'(\?v=([0-9a-z]+))?')
  if(-not $ms.Count){ $fail.Add("index.html 里没有引用 $url"); continue }
  foreach($m in $ms){
    $got=$m.Groups[2].Value
    if($got -ne $want){ $fail.Add("$url 指纹是 '$got'，当前内容应为 '$want'（重跑 build-static.ps1）") }
    else { $stampOk++ }
  }
}
if($stampOk){ "指纹: $stampOk 处引用与文件内容一致" }

# ---------- 2a. 首屏拆分：tools-niche.js 由 app.js 动态加载（不进 index.html 静态引用） ----------
$nicheFile=Join-Path $root 'data\tools-niche.js'
$appJs=[IO.File]::ReadAllText((Join-Path $root 'assets\app.js'),[Text.Encoding]::UTF8)
if(-not (Test-Path -LiteralPath $nicheFile)){ $fail.Add('data/tools-niche.js 不存在（重跑 build-static.ps1）') }
if($appJs -notmatch "tools-curated','tools-niche"){ $fail.Add('app.js 里没有 tools-curated→tools-niche 的动态加载逻辑') }
if($appJs -notmatch 'window\.NICHE'){ $fail.Add('app.js 没有从 window.NICHE 合并小众池') }
if(Test-Path -LiteralPath $nicheFile){
  $nb=[IO.File]::ReadAllText($nicheFile,[Text.Encoding]::UTF8)
  if($nb -notmatch 'var\s+TAGS\s*=\{'){ $fail.Add('tools-niche.js 开头不是 var TAGS={（build 期 const→var 转换失效）') }
  if($nb -notmatch 'var\s+NICHE_DATA\s*='){ $fail.Add('tools-niche.js 里没有 var NICHE_DATA=（与 app.js const NICHE 撞名会导致整个脚本被丢弃）') }
}

# ---------- 2b. 生成页里的 ?v= 指纹 ----------
# 页头收款码那类引用在 build-static.ps1 的页模板里，首页查不到它们；图片一换、
# 500 多个生成页就会一起引用旧 URL（SW 静态资源是缓存优先，老访客会一直看到旧图）。
$genFiles=@((Join-Path $root 'all-tools.html'),(Join-Path $root '404.html'))
$genFiles+=(Get-ChildItem (Join-Path $root 'tools') -Filter *.html -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
$genFiles+=(Get-ChildItem (Join-Path $root 'categories') -Filter *.html -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
$genFiles+=(Get-ChildItem (Join-Path $root 'guides') -Filter *.html -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
$wantMap=@{}
$genRefs=0
$genBad=New-Object System.Collections.Generic.List[string]
foreach($f in $genFiles){
  if(-not (Test-Path -LiteralPath $f)){ continue }
  $gh=[IO.File]::ReadAllText($f,[Text.Encoding]::UTF8)
  foreach($m in [regex]::Matches($gh,'/(?:assets|data|fonts)/[A-Za-z0-9._-]+\?v=([0-9a-z]+)')){
    $u=$m.Value.Substring(0,$m.Value.IndexOf('?'))
    $got=$m.Groups[1].Value
    if(-not $wantMap.ContainsKey($u)){
      $p=Join-Path $root ($u.TrimStart('/') -replace '/','\')
      if(Test-Path -LiteralPath $p){ $wantMap[$u]=Get-ShortHash $p } else { $wantMap[$u]='MISSING' }
    }
    $genRefs++
    if($wantMap[$u] -eq 'MISSING'){ if($genBad.Count -lt 8){ $genBad.Add($u+' 指向不存在的文件') } }
    elseif($wantMap[$u] -ne $got){ if($genBad.Count -lt 8){ $genBad.Add((Split-Path $f -Leaf)+' -> '+$u+' 指纹是 '+$got+'，当前内容应为 '+$wantMap[$u]) } }
  }
}
if($genBad.Count){
  foreach($b in $genBad){ $fail.Add("生成页指纹过期：$b（重跑 build-static.ps1）") }
  if($genRefs -gt $genBad.Count){ $fail.Add("生成页指纹共扫 $genRefs 处，上面只列前 $($genBad.Count) 条") }
} else { "生成页指纹: $genRefs 处引用与文件内容一致" }

# 仓库头像清单：data/icons.js 里每个路径都必须真的有文件（手删过图标就会指向空）
$iconsJs=Join-Path $root 'data\icons.js'
if(Test-Path -LiteralPath $iconsJs){
  $ij=[IO.File]::ReadAllText($iconsJs,[Text.Encoding]::UTF8)
  $paths=@([regex]::Matches($ij,'"/assets/icons/[^"]+"'))
  $missing=0
  foreach($m in $paths){
    $f=$m.Value.Trim('"')
    if(-not (Test-Path -LiteralPath (Join-Path $root ($f.TrimStart('/') -replace '/','\')))){ $missing++ }
  }
  if($missing){ $fail.Add("data/icons.js 有 $missing 条指向不存在的图标文件（重跑 scripts/fetch-icons.ps1）") }
  else { "图标: $($paths.Count) 个卡片图标全部存在" }
} else {
  $fail.Add('缺少 data/icons.js：跑 scripts/fetch-icons.ps1 生成卡片图标清单')
}

# ---------- 3b. 闭源条目头像口径：图标必须先过品牌核对 ----------
# 闭源条目的 repo 只是头像线索（站点不发它的链接）。原先直接按 owner 抓 GitHub 头像，
# 结果把陌生人/同名公司的头像挂到 Slack、Lucidchart、Shortcut、Height、Affinity 上（2026-12-02 发现）。
# 现在的口径：GitHub 账号域名与条目官网同域（或组织名即品牌）才用账号头像；
# 否则用官网自己的方形图标；两者都没有就不留图标，卡片退回首字母。核对结论缓存在 scripts/icon-brand.json。
$bmapPath=Join-Path $root 'scripts\icon-brand.json'
if(-not (Test-Path $bmapPath)){
  $fail.Add('缺 scripts/icon-brand.json：闭源条目头像没有品牌核对记录（跑 scripts/brand-icons.py 生成）')
} else {
  $bmap=Get-Content $bmapPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $dtxt=[IO.File]::ReadAllText((Join-Path $root 'data\tools-data.js'),[Text.Encoding]::UTF8)
  $ck=@{}
  foreach($om in [regex]::Matches($dtxt,'\{[^{}]*\}')){
    if($om.Value -notmatch 'lic:"Proprietary"'){ continue }
    $rm=[regex]::Match($om.Value,'repo:"([^"/"]+)')
    if($rm.Success){ $ck[$rm.Groups[1].Value.ToLower()]=$true }
  }
  $initials=0; $siteMiss=@(); $noVerify=@()
  foreach($k in $ck.Keys){
    $webp=Join-Path $root ('assets\icons\'+$k+'.webp')
    $st=$bmap.$k.status
    if(Test-Path $webp){
      if($st -ne 'gh' -and $st -ne 'site'){ $noVerify+="$k($st)" }
    } else {
      $initials++
      if($st -eq 'site'){ $siteMiss+=$k }
    }
  }
  if($noVerify.Count){ $fail.Add("闭源条目有图标但品牌核对没过（应删图走首字母）：$($noVerify -join ', ')") }
  if($siteMiss.Count){ $fail.Add("闭源条目品牌核对要求用官网图标，但文件不在：$($siteMiss -join ', ')（重跑 scripts/brand-icons.py）") }
  if(-not $noVerify.Count -and -not $siteMiss.Count){ "闭源头像口径: $($ck.Keys.Count) 个闭源图标键都有品牌核对记录，其中 $initials 个无可信图标走首字母" }
}

# 生成页共享样式（tools.css）必须与首页同一套字体，避免 500 个工具页中文标题回落系统字
$toolsCss=Join-Path $root 'assets\tools.css'
if(Test-Path -LiteralPath $toolsCss){
  $tc=[IO.File]::ReadAllText($toolsCss,[Text.Encoding]::UTF8)
  foreach($u in @('/fonts/archivo-latin-var.woff2','/fonts/jetbrains-mono-latin-var.woff2','/fonts/noto-sc-display-900.woff2')){
    $want=Get-ShortHash (Join-Path $root ($u.TrimStart('/') -replace '/','\'))
    foreach($m in [regex]::Matches($tc,[regex]::Escape($u)+'(\?v=([0-9a-z]+))?')){
      if($m.Groups[2].Value -ne $want){ $fail.Add("tools.css 里 $u 指纹过期，应为 '$want'（重跑 build-static.ps1）") }
    }
  }
  $tf=[regex]::Match($tc,"@font-face\{[^}]*noto-sc-display-900\.woff2[^}]*\}")
  if(-not $tf.Success){ $fail.Add('tools.css 缺少中文展示字的 @font-face（生成页中文标题会回落系统字）') }
  else{
    if($tf.Value -match 'unicode-range'){ $fail.Add('tools.css 的中文展示字 @font-face 写了 unicode-range：子集外汉字会出豆腐块') }
    $tfam=[regex]::Match($tf.Value,"font-family:'([^']+)'").Groups[1].Value
    if($tc -notmatch "--display:'Archivo','$tfam'"){ $fail.Add("tools.css 的 --display 未接入 '$tfam'") }
  }
}

# 站点样式里的字体 URL 指纹
$siteCss=Join-Path $root 'assets\site.css'
if(Test-Path -LiteralPath $siteCss){
  $sc=[IO.File]::ReadAllText($siteCss,[Text.Encoding]::UTF8)
  foreach($u in @('/fonts/archivo-latin-var.woff2','/fonts/jetbrains-mono-latin-var.woff2','/fonts/noto-sc-display-900.woff2')){
    $want=Get-ShortHash (Join-Path $root ($u.TrimStart('/') -replace '/','\'))
    foreach($m in [regex]::Matches($sc,[regex]::Escape($u)+'(\?v=([0-9a-z]+))?')){
      if($m.Groups[2].Value -ne $want){ $fail.Add("site.css 里 $u 指纹过期，应为 '$want'") }
    }
  }
  # 中文展示字：派生字体必须改名（OFL 保留字体名），必须随包带许可证，且不能写 unicode-range
  $ff=[regex]::Match($sc,"@font-face\{[^}]*noto-sc-display-900\.woff2[^}]*\}")
  if(-not $ff.Success){
    $fail.Add('site.css 缺少中文展示字的 @font-face')
  } else {
    if($ff.Value -match 'unicode-range'){ $fail.Add('中文展示字 @font-face 写了 unicode-range：子集外的汉字会出豆腐块，删掉它让它自动回落系统字') }
    $fam=[regex]::Match($ff.Value,"font-family:'([^']+)'").Groups[1].Value
    if(-not $fam){ $fail.Add('中文展示字 @font-face 没有 font-family') }
    elseif($sc -notmatch "--display:'Archivo','$fam'"){ $fail.Add("中文展示字已声明但未接入 --display（应为 'Archivo','$fam',…）") }
  }
  if(-not (Test-Path -LiteralPath (Join-Path $root 'fonts\OFL-NotoSansSC.txt'))){
    $fail.Add('fonts/OFL-NotoSansSC.txt 缺失：改过的字体必须随包带 OFL 许可证副本')
  }
  # 展示文案里的汉字必须都在子集清单里，否则那些字会静默回落系统字
  $nodeCmd=Get-Command node -ErrorAction SilentlyContinue
  if(-not $nodeCmd){
    # 工具链恢复后 node 可能在原路径但不在 PATH，按已知安装位置兜底
    foreach($cand in @(
      (Join-Path $env:USERPROFILE '.local\tools\node\node.exe'),
      'C:\Program Files\nodejs\node.exe',
      (Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe')
    )){
      if(Test-Path -LiteralPath $cand){ $nodeCmd=@{Source=$cand}; break }
    }
  }
  if($nodeCmd){
    & $nodeCmd.Source (Join-Path $root 'scripts\cjk-display.mjs') --check 2>&1 | ForEach-Object { "$_" }
    if($LASTEXITCODE -ne 0){ $fail.Add('中文展示字覆盖不足：展示文案里有字不在 scripts/cjk-title-charset.txt（重跑 cjk-display.mjs + subset-cjk.py）') }
  } else {
    "提示: 未找到 node，跳过中文展示字用字覆盖校验"
  }
}

# CSP 不应再含 unsafe-inline；静态页不应有 style 属性
if($cm.Success -and $cm.Groups[1].Value -match "unsafe-inline"){ $fail.Add("CSP 仍含 'unsafe-inline'（脚本或样式未完全外置）") }
foreach($f in @($indexFile,(Join-Path $root 'all-tools.html'),(Join-Path $root '404.html'),(Join-Path $root 'sponsor.html'))){
  if(Test-Path -LiteralPath $f){
    $fc=[IO.File]::ReadAllText($f,[Text.Encoding]::UTF8)
    if([regex]::Matches($fc,'\sstyle=').Count){ $fail.Add("$([IO.Path]::GetFileName($f)) 仍有内联 style 属性") }
  }
}

# ---------- 3. 生成物是否齐全（数量与数据源对齐） ----------
# PowerShell 的 (Esc [string]$d.lang) 会把整个条目对象拼进 HTML；这类字面量一旦出现就是视觉事故
$badLiteral=@(Get-ChildItem (Join-Path $root 'tools') -Filter *.html | Where-Object {
  [IO.File]::ReadAllText($_.FullName,[Text.Encoding]::UTF8) -match '\[string\]@|\[string\][A-Za-z_]+'
})
if($badLiteral.Count){ $fail.Add("$($badLiteral.Count) 个工具页含未解析的 PowerShell 类型字面量（检查 build-static.ps1 里的 Esc [string]$x 写法）") }
$tools=(Get-ChildItem (Join-Path $root 'tools') -Filter *.html).Count
if($tools -ne $expectedTools){ $fail.Add("tools/ 下是 $tools 个页面，数据源里是 $expectedTools 条（重跑 build-static.ps1）") }
$cats=(Get-ChildItem (Join-Path $root 'categories') -Filter *.html -ErrorAction SilentlyContinue).Count
if($cats -ne 8){ $fail.Add("categories/ 下是 $cats 个页面，预期 8") }
$guides=(Get-ChildItem (Join-Path $root 'guides') -Filter *.html -ErrorAction SilentlyContinue).Count
$guidesSrc=Join-Path $root 'templates\guides-source.part'
$articleSrc=$html; if(Test-Path -LiteralPath $guidesSrc){ $articleSrc=[IO.File]::ReadAllText($guidesSrc,[Text.Encoding]::UTF8) }
$expectedGuides=([regex]::Matches($articleSrc,'<article class="guide([^"]*)" id="g\d+"')).Count+1
if($guides -ne $expectedGuides){ $fail.Add("guides/ 下是 $guides 个页面，按文章源应为 $expectedGuides（文章数 + 索引）") }
# 首页 + 全部工具索引 + 赞助页 + 分类页 + 指南页（含索引）+ 工具页 + 开源替代总表 + 对比页
$altDirChk=Join-Path $root 'alternatives'
$altPages=@(Get-ChildItem $altDirChk -Filter *.html -ErrorAction SilentlyContinue)
$altHub=0; if(Test-Path (Join-Path $root 'alternatives.html')){$altHub=1}
$expectedLocs=3+$cats+$guides+$expectedTools+$altHub+$($altPages.Count)
$locs=([regex]::Matches([IO.File]::ReadAllText((Join-Path $root 'sitemap.xml')),'<loc>')).Count
if($locs -ne $expectedLocs){ $fail.Add("sitemap 里有 $locs 条 URL，按数据源应为 $expectedLocs") }
foreach($f in @('all-tools.html','404.html','sponsor.html','manifest.webmanifest','_redirects','robots.txt')){
  if(-not (Test-Path (Join-Path $root $f))){ $fail.Add("缺少生成物 $f") }
}
# index.html 文案里的数量必须与数据源一致
$numCount=[regex]::Match($html,'<div class="num">(\d+)<span class="unit">条</span>').Groups[1].Value
if($numCount -and [int]$numCount -ne $expectedTools){ $fail.Add("index.html 统计写 $numCount，数据源是 $expectedTools（重跑 build-static.ps1）") }
$curCount=[regex]::Match($html,'编号 001–(\d+) 为常用精选').Groups[1].Value
if($curCount -and [int]$curCount -ne $expectedCurated){ $fail.Add("index.html 精选编号写 $curCount，数据源是 $expectedCurated（重跑 build-static.ps1）") }

# ---------- 3b. 日期口径：工具页可见「更新」= JSON-LD dateModified = sitemap 里同一条 URL 的 lastmod ----------
# 2026-11-30 线上出过不一致：页面写 11-30（取的是文件 mtime），sitemap 写 11-28（取的是数据源提交日）。
$smText=[IO.File]::ReadAllText((Join-Path $root 'sitemap.xml'),[Text.Encoding]::UTF8)
$smDate=@{}
foreach($m in [regex]::Matches($smText,'<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>')){ $smDate[$m.Groups[1].Value]=$m.Groups[2].Value }
$dateBad=New-Object System.Collections.Generic.List[string]
$dateChecked=0
foreach($f in (Get-ChildItem (Join-Path $root 'tools') -Filter *.html)){
  $dateChecked++
  $t=[IO.File]::ReadAllText($f.FullName,[Text.Encoding]::UTF8)
  $vis=[regex]::Match($t,'<span>更新 ([0-9-]{10})</span>').Groups[1].Value
  $ldm=[regex]::Match($t,'"dateModified":"([0-9-]{10})"').Groups[1].Value
  $lm=$smDate['https://kaibang.net/tools/'+$f.Name]
  if(-not $vis -or -not $ldm -or -not $lm -or -not ($vis -eq $ldm -and $ldm -eq $lm)){
    if($dateBad.Count -lt 5){ $dateBad.Add($f.Name+' 更新='+$vis+' dateModified='+$ldm+' lastmod='+$lm) }
  }
}
if($dateBad.Count){ $fail.Add("$dateChecked 个工具页里日期口径不一致（重跑 build-static.ps1），例：$($dateBad -join '; ')") }
else { "日期口径: $dateChecked 个工具页 更新/dateModified/lastmod 三处一致" }

# ---------- 3c. 开源替代对比页：canonical、双链、日期三处一致 ----------
if(-not $altHub){ $fail.Add("缺少生成物 alternatives.html（重跑 build-static.ps1）") }
# 首页页脚是手写的（不像生成页共用 $COMMON_FOOTER），漏了就少一条全站入口
if(Test-Path (Join-Path $root 'index.html')){
  if((([IO.File]::ReadAllText((Join-Path $root 'index.html'),[Text.Encoding]::UTF8)) -split 'href="/alternatives\.html"').Count -lt 2){
    $fail.Add("index.html 没有指向 /alternatives.html 的链接（总表只能靠页脚被找到）")
  }
}
if(-not $altPages.Count){ $fail.Add("alternatives/ 下没有对比页（重跑 build-static.ps1）") }
$altDateBad=@()
foreach($f in $altPages){
  $t=[IO.File]::ReadAllText($f.FullName,[Text.Encoding]::UTF8)
  $u='https://kaibang.net/alternatives/'+$f.BaseName+'.html'
  if($t -notmatch ('rel="canonical" href="'+[regex]::Escape($u)+'"')){ $fail.Add("$($f.Name) 的 canonical 不是 $u") }
  if([regex]::Matches($t,'href="/tools/').Count -lt 2){ $fail.Add("$($f.Name) 没链到闭源与开源两个工具档案页") }
  if($t -match '\[string\]@|\[string\][A-Za-z_]+'){ $fail.Add("$($f.Name) 含未解析的 PowerShell 类型字面量") }
  $vis=[regex]::Match($t,'更新 ([0-9-]{10})').Groups[1].Value
  $ldm=[regex]::Match($t,'"dateModified":"([0-9-]{10})"').Groups[1].Value
  $lm=$smDate[$u]
  if(-not $vis -or -not $ldm -or -not $lm -or -not ($vis -eq $ldm -and $ldm -eq $lm)){
    if($altDateBad.Count -lt 3){ $altDateBad.Add($f.Name+' 更新='+$vis+' dateModified='+$ldm+' lastmod='+$lm) }
  }
}
if($altDateBad.Count){ $fail.Add("开源替代页日期口径不一致，例：$($altDateBad -join '; ')") }
else { "开源替代对比页: $($altPages.Count) 页 canonical/双链/日期口径一致" }

# ---------- 4. 热榜分类规则：前端与 gen-trending.mjs（口径唯一真相源）必须一致 ----------
$appJs=[IO.File]::ReadAllText((Join-Path $root 'assets\app.js'),[Text.Encoding]::UTF8)
$fnJs=[IO.File]::ReadAllText((Join-Path $root 'scripts\gen-trending.mjs'),[Text.Encoding]::UTF8)
$rx='(?ms)^const CATEGORIZE_RULES=.*?^\];\r?\nfunction categorize.*?^\}'
$ra=[regex]::Match($appJs,$rx); $rf=[regex]::Match($fnJs,$rx)
if(-not $ra.Success -or -not $rf.Success){ $fail.Add('热榜分类规则块未找到（app.js / trending.mjs），检查标记是否完整') }
else{
  $na=[regex]::Replace($ra.Value,'\s+','')
  $nf=[regex]::Replace($rf.Value,'\s+','')
  if($na -ne $nf){ $fail.Add('app.js 与 trending.mjs 的热榜分类规则不一致') }
  foreach($k in @('dev','ai','design','sys','prod','net','media','host')){
    if($ra.Value -notmatch "\['$k',"){ $fail.Add("热榜分类规则缺少分类 $k") }
  }
}

# ---------- 4b. 热榜时间窗口：app.js TREND_RANGES / trending.mjs RANGES / gen-trending.mjs RANGES / 首页按钮必须一致 ----------
$ta=[regex]::Match($appJs,'const TREND_RANGES\s*=\s*(\{.*?\});')
$tf=[regex]::Match($fnJs,'const RANGES\s*=\s*(\{.*?\});')
$tg=[regex]::Match([IO.File]::ReadAllText((Join-Path $root 'scripts\gen-trending.mjs'),[Text.Encoding]::UTF8),'const RANGES\s*=\s*(\{.*?\});')
if(-not $ta.Success -or -not $tf.Success){ $fail.Add('热榜时间窗口块未找到（app.js 的 TREND_RANGES / trending.mjs 的 RANGES）') }
else{
  $bodyA=$ta.Groups[1].Value; $bodyF=$tf.Groups[1].Value
  $keysA=@([regex]::Matches($bodyA,'(?<=\{|,)\s*(\w+)\s*:\s*\{') | ForEach-Object { $_.Groups[1].Value })
  $keysF=@([regex]::Matches($bodyF,'(?<=\{|,)\s*(\w+)\s*:\s*\{') | ForEach-Object { $_.Groups[1].Value })
  if(($keysA | Sort-Object) -notcontains 'month'){ $fail.Add('热榜时间窗口缺少默认窗口 month') }
  if(($keysA -join '|') -ne ($keysF -join '|')){ $fail.Add("热榜时间窗口的档位不一致：app.js 是 $($keysA -join '/')，trending.mjs 是 $($keysF -join '/')") }
  foreach($k in $keysA){
    if(-not ($keysF -contains $k)){ continue }
    $ka=[regex]::Match($bodyA,"$k\s*:\s*\{\s*days:\s*(\d+)\s*,\s*stars:\s*(\d+)")
    $kf=[regex]::Match($bodyF,"$k\s*:\s*\{\s*days:\s*(\d+)\s*,\s*stars:\s*(\d+)")
    if(-not $ka.Success -or -not $kf.Success){ $fail.Add("热榜窗口 $k 的 days/stars 写法无法解析（app.js / trending.mjs）") }
    elseif($ka.Groups[1].Value -ne $kf.Groups[1].Value -or $ka.Groups[2].Value -ne $kf.Groups[2].Value){
      $fail.Add("热榜窗口 $k 不一致：app.js $($ka.Groups[1].Value) 天 / $($ka.Groups[2].Value)★，trending.mjs $($kf.Groups[1].Value) 天 / $($kf.Groups[2].Value)★")
    }
  }
  $btns=@([regex]::Matches($html,'data-range="([a-z]+)"') | ForEach-Object { $_.Groups[1].Value })
  if(-not $btns.Count){ $fail.Add('index.html 里没有热榜时间窗口按钮（data-range）') }
  elseif((($btns | Sort-Object) -join '|') -ne (($keysA | Sort-Object) -join '|')){
    $miss=@($keysA | Where-Object { $btns -notcontains $_ })
    $extra=@($btns | Where-Object { $keysA -notcontains $_ })
    $fail.Add("index.html 的时间窗口按钮与 TREND_RANGES 不对应（缺：$($miss -join '/')；多：$($extra -join '/')）")
  }
  if($appJs -notmatch "TREND_RANGES\[r\]\?r:'month'"){ $fail.Add("app.js 的默认时间窗口不是 month（savedTrendRange）") }
  # 第三份拷贝：Actions 跑的 scripts/gen-trending.mjs 写的是同源静态快照。
  # 三处任一漂移，就会出现「页面显示的门槛」与「快照实际门槛」不一致（day 空页就是这么来的）。
  if($tg.Success){
    $bodyG=$tg.Groups[1].Value
    $keysG=@([regex]::Matches($bodyG,'(?<=\{|,)\s*(\w+)\s*:\s*\{') | ForEach-Object { $_.Groups[1].Value })
    if(($keysG -join '|') -ne ($keysA -join '|')){ $fail.Add("热榜窗口档位不一致：gen-trending.mjs 是 $($keysG -join '/')，app.js 是 $($keysA -join '/')") }
    foreach($k in $keysA){
      if(-not ($keysG -contains $k)){ continue }
      $ka2=[regex]::Match($bodyA,"$k\s*:\s*\{\s*days:\s*(\d+)\s*,\s*stars:\s*(\d+)")
      $kg=[regex]::Match($bodyG,"$k\s*:\s*\{\s*days:\s*(\d+)\s*,\s*stars:\s*(\d+)")
      if(-not $kg.Success){ $fail.Add("gen-trending.mjs 窗口 $k 的 days/stars 写法无法解析") }
      elseif($ka2.Success -and ($kg.Groups[1].Value -ne $ka2.Groups[1].Value -or $kg.Groups[2].Value -ne $ka2.Groups[2].Value)){
        $fail.Add("热榜窗口 $k 不一致：gen-trending.mjs $($kg.Groups[1].Value) 天 / $($kg.Groups[2].Value)★，app.js $($ka2.Groups[1].Value) 天 / $($ka2.Groups[2].Value)★")
      }
    }
  } else { $fail.Add('scripts/gen-trending.mjs 的 RANGES 未找到（热榜窗口有三份拷贝，必须一起校验）') }
  # 主源档位：gen-trending.mjs 的 SINCE 必须与窗口档位一一对应，app.js 的 TREND_WINDOW 要有对应中文标签。
  # 少一档的效果是「页面有个月按钮，快照却还在按兜底口径抓」，肉眼看不出来，只能靠这条检查兜住。
  $gs=[regex]::Match([IO.File]::ReadAllText((Join-Path $root 'scripts\gen-trending.mjs'),[Text.Encoding]::UTF8),'const SINCE\s*=\s*(\{.*?\});')
  if(-not $gs.Success){ $fail.Add('scripts/gen-trending.mjs 没有 SINCE 映射（热榜主源是 github.com/trending 的日/周/月榜）') }
  else{
    $bodyS=$gs.Groups[1].Value
    $keysS=@([regex]::Matches($bodyS,'(\w+)\s*:\s*.(daily|weekly|monthly).') | ForEach-Object { $_.Groups[1].Value })
    if(($keysS | Sort-Object) -join '|' -ne (($keysA | Sort-Object) -join '|')){
      $fail.Add("gen-trending.mjs 的 SINCE 档位与窗口档位不一致（SINCE: $($keysS -join '/')，窗口: $($keysA -join '/')）")
    }
  }
  $tw=[regex]::Match($appJs,'const TREND_WINDOW\s*=\s*(\{.*?\});')
  if(-not $tw.Success){ $fail.Add('app.js 没有 TREND_WINDOW（热榜徽章写「+N★/24h」这类窗口后缀，三档都要有）') }
  else{
    $keysW=@([regex]::Matches($tw.Groups[1].Value,'(\w+)\s*:\s*''[^'']+''') | ForEach-Object { $_.Groups[1].Value })
    foreach($k in $keysA){ if(-not ($keysW -contains $k)){ $fail.Add("app.js 的 TREND_WINDOW 缺少档位 $k 的窗口后缀") } }
  }
  # 首页文案里写了兜底口径的门槛数字（FAQ 的 JSON-LD 与可见问答各一处）。
  # 代码改了文案没跟着改，就会出现「页面说 200★ 起、快照其实按 10★ 抓」——2026-12-02 day 改档时正是这个坑。
  $gD=[regex]::Match($bodyA,'day\s*:\s*\{\s*days:\s*(\d+)\s*,\s*stars:\s*(\d+)')
  $gW=[regex]::Match($bodyA,'week\s*:\s*\{\s*days:\s*(\d+)\s*,\s*stars:\s*(\d+)')
  $gM=[regex]::Match($bodyA,'month\s*:\s*\{\s*days:\s*(\d+)\s*,\s*stars:\s*(\d+)')
  if(-not ($gD.Success -and $gW.Success -and $gM.Success)){
    $fail.Add('热榜窗口 day/week/month 无法从 app.js 解析，首页文案无从核对')
  } else {
    $feat="天 $($gD.Groups[2].Value) 星、周 $($gW.Groups[2].Value) 星、月 $($gM.Groups[2].Value) 星"
    $pub=$html; foreach($gf in Get-ChildItem (Join-Path $root 'guides') -Filter *.html -ErrorAction SilentlyContinue){ $pub+=[IO.File]::ReadAllText($gf.FullName,[Text.Encoding]::UTF8) }
    $featN=([regex]::Matches($pub,[regex]::Escape($feat))).Count
    if($featN -lt 2){ $fail.Add("已发布内容（首页 + guides/）里兜底口径门槛「$feat」只出现 $featN 次（FAQ 与指南正文合计至少两处，门槛改了要一起改）") }
    # 主源是 GitHub 趋势榜：两处问答都要说明主源，不能只写 Search API 口径
    $srcN=([regex]::Matches($pub,'GitHub 趋势榜')).Count
    if($srcN -lt 2){ $fail.Add("已发布内容（首页 + guides/）里「GitHub 趋势榜」只出现 $srcN 次（热榜主源换了，FAQ 与指南正文合计至少两处说明）") }
    if($html -match '各窗口的入选门槛'){ $fail.Add('index.html 还留着「各窗口的入选门槛」的统计（主源已按窗口内涨星排，门槛只适用于兜底口径）') }
  }
  if(-not $fail.Count){ "热榜时间窗口: $($keysA -join '/') 前端 / 函数 / Actions 三处一致" }
}

# ---------- 4c. 热榜数据形状：数据源输出必须已是前端对齐好的 item，且 app.js 不得二次 mapRepo ----------
# 2026-12-01 线上事故：refreshTrending 把快照 JSON 里已对齐的 item 再 map 一遍，url 被丢（href 空、点击不跳转）、stars=0、desc 变「暂无描述」
$trendShapeOk=$true
foreach($range in @('day','week','month')){
  $jf=Join-Path $root "data\trending-$range.json"
  if(-not (Test-Path $jf)){ $fail.Add("data/trending-$range.json 不存在"); $trendShapeOk=$false; continue }
  $tj=Get-Content $jf -Raw -Encoding UTF8 | ConvertFrom-Json
  if(-not $tj.items -or -not $tj.items.Count){ $fail.Add("data/trending-$range.json 没有 items"); $trendShapeOk=$false; continue }
  $bad=@()
  foreach($it in $tj.items){
    if($it.url -notmatch '^https://github\.com/' -or -not $it.full_name -or ($it.PSObject.Properties.Name -contains 'html_url')){
      $nm=$it.full_name; if(-not $nm){ $nm=$it.name }
      $bad+=$nm
    }
  }
  if($bad.Count){ $fail.Add("data/trending-$range.json 有 $($bad.Count) 条缺 github url 或混入原始 html_url 字段（例：$($bad[0])）"); $trendShapeOk=$false }
  # 主源/兜底要写明；按趋势榜抓的每条都得带窗口内涨星（前端徽章靠它），否则就是数据没按新口径生成
  if($tj.source -ne 'trending' -and $tj.source -ne 'search'){ $fail.Add("data/trending-$range.json 没有 source 字段（trending / search 之外一律按数据不可信处理）"); $trendShapeOk=$false }
  if($tj.source -eq 'trending'){
    $noGain=@($tj.items | Where-Object { -not $_.gain })
    if($noGain.Count){ $fail.Add("data/trending-$range.json 按趋势榜生成但有 $($noGain.Count) 条没有 gain（例：$($noGain[0].full_name)）"); $trendShapeOk=$false }
  }
  if($tj.source -eq 'search' -and (-not $tj.bar -or -not $tj.wantBar)){ $fail.Add("data/trending-$range.json 是兜底口径却没写 bar/wantBar，页面无法说明门槛"); $trendShapeOk=$false }
}
if($appJs -notmatch 'html_url\?mapRepo'){ $fail.Add('app.js 没有按条区分快照/GitHub 原始 item（缺 it.html_url?mapRepo(it):it 守卫），二次 mapRepo 会丢 url') }
if($appJs -notmatch 'osc-trending-v4'){ $fail.Add('app.js 热榜缓存键不是 osc-trending-v4（换主源前的旧口径缓存没有作废）') }
# 「热榜更新于」必须显示快照自己的抓取时间（Actions 每 4 小时抓一次），不能写成用户打开页面的那一刻，
# 否则页面永远显示「刚刚」，用户分不清这份快照是新抓的还是几小时前的
if($appJs -notmatch "typeof data\.ts==='number'\?data\.ts"){ $fail.Add('app.js 把快照 ts 覆盖成 Date.now()：热榜的「更新于」要按快照自己的抓取时间显示') }
if($trendShapeOk -and $appJs -match 'html_url\?mapRepo'){ "热榜数据形状: 3 个快照 JSON 的 items 均带 url，source/gain 齐，app.js 带原始 item 守卫" }

# ---------- 4d. 热榜刷星标记：判据自检 + 快照标记自洽 ----------
# 判据落在 scripts/trending-flags.mjs（线上快照与《热榜周报》共用这一份）。这里守三件事：
#  (1) 判据自检 --selftest 必须通过（内含「fork/star=0.8 必被报出」等负向用例）——判据被改坏即红。
#  (2) 三个快照每条都带 flags 数组、flagged===(flags 非空)、标记名在白名单内（旧代码或手改的快照没标记即红）。
#  (3) 用模块里的阈值 + 豁免名单，按快照自身 stars/forks 复算 fork_ratio_abnormal，与快照记的要一致
#      （生成代码漏标，或有人把 fork/star=0.8 的假数据塞进快照又不打标记，即红。该判据只用快照字段，可离线复算）。
$flagJsPath=Join-Path $root 'scripts\trending-flags.mjs'
if(-not (Test-Path $flagJsPath)){
  $fail.Add('缺 scripts/trending-flags.mjs：热榜刷星判据（线上快照与周报共用）')
} else {
  $flagJs=[IO.File]::ReadAllText($flagJsPath,[Text.Encoding]::UTF8)
  $frMin=[regex]::Match($flagJs,'forkRatioMin:\s*([0-9.]+)').Groups[1].Value
  $frMax=[regex]::Match($flagJs,'forkRatioMax:\s*([0-9.]+)').Groups[1].Value
  if(-not $frMin -or -not $frMax){ $fail.Add('trending-flags.mjs 里读不到 forkRatioMin/forkRatioMax 阈值') }
  # 豁免名单（bitcoin 那类「结构越界但非刷星」），与模块同源，避免在 PS 里另写一份口径
  $exemptSet=@{}
  $exBlock=[regex]::Match($flagJs,'const FLAG_EXEMPT\s*=\s*new Set\(\[([\s\S]*?)\]\)')
  foreach($m in [regex]::Matches($exBlock.Groups[1].Value,"'([^']+)'")){ $exemptSet[$m.Groups[1].Value.ToLower()]=$true }
  # (1) 判据自检（node 找不到时沿用本脚本既有的兜底安装路径）
  $nodeExe=$null
  $gcNode=Get-Command node -ErrorAction SilentlyContinue
  $nodeCands=@()
  if($gcNode){ $nodeCands+=,@($gcNode.Source) }
  $nodeCands+=,@((Join-Path $env:USERPROFILE '.local\tools\node\node.exe'),'C:\Program Files\nodejs\node.exe',(Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe'))
  foreach($cand in $nodeCands){ if($cand -and (Test-Path -LiteralPath $cand)){ $nodeExe=$cand; break } }
  if($nodeExe){
    & $nodeExe $flagJsPath --selftest 2>&1 | ForEach-Object { "$_" }
    if($LASTEXITCODE -ne 0){ $fail.Add("热榜刷星判据自检失败（trending-flags.mjs --selftest 退出 $LASTEXITCODE）：判据被改坏，或负向用例（fork/star=0.8 等）没被报出") }
  } else { '提示: 未找到 node，跳过热榜刷星判据自检' }
  # (2)(3) 快照标记自洽 + fork/star 离线复算
  $allowed=@('archived','fork_ratio_abnormal','few_contributors','steep_growth')
  $flagBad=New-Object System.Collections.Generic.List[string]
  $flagTotal=0; $flagItems=0
  foreach($range in @('day','week','month')){
    $jf=Join-Path $root "data\trending-$range.json"
    if(-not (Test-Path $jf)){ continue }
    $tj=Get-Content $jf -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach($it in $tj.items){
      $flagItems++
      $fnLc=([string]$it.full_name).ToLower(); $nm=if($fnLc){$fnLc}else{$it.name}
      $props=@($it.PSObject.Properties.Name)
      if($props -notcontains 'flags'){ if($flagBad.Count -lt 6){ $flagBad.Add("$range/$nm 没有 flags 字段（快照由打标记前的旧代码生成）") }; continue }
      if($props -notcontains 'flagged'){ if($flagBad.Count -lt 6){ $flagBad.Add("$range/$nm 没有 flagged 字段") }; continue }
      $fl=@($it.flags)
      if([bool]$it.flagged -ne ($fl.Count -gt 0)){ if($flagBad.Count -lt 6){ $flagBad.Add("$range/$nm flagged=$($it.flagged) 与 flags[$($fl -join ',')] 不符") } }
      foreach($f in $fl){ if($allowed -notcontains $f){ if($flagBad.Count -lt 6){ $flagBad.Add("$range/$nm 未知标记 $f") } } }
      if($fl.Count){ $flagTotal++ }
      if($frMin -and $frMax){
        $stars=[double]$it.stars; $forks=[double]$it.forks
        $isEx=$exemptSet.ContainsKey($fnLc)
        $ratio=if($stars){$forks/$stars}else{0}
        $want=($stars -gt 0) -and (-not $isEx) -and (($ratio -lt [double]$frMin) -or ($ratio -gt [double]$frMax))
        $got=($fl -contains 'fork_ratio_abnormal')
        if($want -ne $got){ if($flagBad.Count -lt 6){ $flagBad.Add("$range/$nm fork/star=$([math]::Round($ratio,3)) 应$(if($want){'有'}else{'无'}) fork_ratio_abnormal，快照=$got") } }
      }
    }
  }
  if($flagBad.Count){ $fail.Add("热榜刷星标记不自洽（$flagItems 条里，例）：$($flagBad -join '; ')") }
  else { "热榜刷星标记: $flagItems 条快照带 flags/flagged、fork/star 复算一致，$flagTotal 条命中判据" }
}

# ---------- 5. releases-fn-legacy.mjs 的仓库清单须与 REPOS_DL(type=A) 一致（Netlify 已失效，legacy 函数仅作历史口径参照） ----------
$rTxt=[IO.File]::ReadAllText((Join-Path $root 'assets\repos.js'),[Text.Encoding]::UTF8)
$rm=[regex]::Match($rTxt,'const REPOS_DL\s*=\s*(\[.*\])\s*;')
$fnTxt=[IO.File]::ReadAllText((Join-Path $root 'scripts\releases-fn-legacy.mjs'),[Text.Encoding]::UTF8)
$fm=[regex]::Match($fnTxt,'(?m)^[ \t]*const A_REPOS = \[(.*)\];$')
if(-not $rm.Success -or -not $fm.Success){ $fail.Add('repos.js / releases.mjs 的 A_REPOS 清单未找到') }
else{
  $parsedRepos=$rm.Groups[1].Value | ConvertFrom-Json
  $want=@($parsedRepos | Where-Object { $_.type -eq 'A' -and $_.repo } | ForEach-Object { [string]$_.repo } | Select-Object -Unique | Sort-Object)
  $got=@([regex]::Matches($fm.Groups[1].Value,"'([^']+)'") | ForEach-Object { $_.Groups[1].Value } | Sort-Object)
  if(($want -join '|') -ne ($got -join '|')){ $fail.Add('releases.mjs 的 A_REPOS 与 REPOS_DL(type=A) 不一致（重跑 build-static.ps1）') }
}

# ---------- 6. 下载区口径：闭源对照页不发 GitHub 链接，git clone 与条目 repo 一致 ----------
# 2026-12-02 实测教训：63 个闭源对照条目带着编造仓库（adobe/photoshop、figma/figma 之类，GitHub 上全是 404），
# 上一版生成页在发 `git clone https://github.com/adobe/photoshop.git` 这种可复制的假命令；
# REPOS_DL 里另有 33 条同类死命令。这里把「页面实际发出的 GitHub 地址」钉成白名单，防止回归。
$starsTxt=[IO.File]::ReadAllText((Join-Path $root 'data\stars.js'),[Text.Encoding]::UTF8)
$starMap=@{}
foreach($m in [regex]::Matches($starsTxt,'"([^"]+)"\s*:\s*(\d+)')){ $starMap[$m.Groups[1].Value]=[int]$m.Groups[2].Value }
$entryByName=@{}
foreach($m in [regex]::Matches($dataSrc,'\{[^{}]*name:"([^"]+)"[^{}]*\}')){
  $b=$m.Value
  $entryByName[$m.Groups[1].Value]=[pscustomobject]@{
    name=$m.Groups[1].Value
    lic=if($b -match 'lic:"([^"]*)"'){$Matches[1]}else{''}
    repo=if($b -match 'repo:"([^"]*)"'){$Matches[1]}else{''}
  }
}
$ghForm='^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$'
# 真上游白名单：这些工具不在 GitHub（savannah / sourceware / netfilter / kernel），命令按实测过的地址写
$realUp='^(https://git\.savannah\.gnu\.org/|https://sourceware\.org/git/|git://git\.netfilter\.org/|https://git\.kernel\.org/)'
$dlAll=[IO.File]::ReadAllText((Join-Path $root 'assets\repos.js'),[Text.Encoding]::UTF8)
$dlArr=$dlAll.Substring($dlAll.IndexOf('['), $dlAll.LastIndexOf(']')-$dlAll.IndexOf('[')+1) | ConvertFrom-Json
$dlByName=@{}
foreach($r in $dlArr){ if($r.name -and -not $dlByName.ContainsKey([string]$r.name)){ $dlByName[[string]$r.name]=$r } }
# 白名单：非闭源条目的 repo + 这些条目在 REPOS_DL 里对应行的 repo 与 install 里的仓库地址
$allow=@{}
foreach($e in $entryByName.Values){
  if($e.lic -eq 'Proprietary'){continue}
  if($e.repo -and $e.repo -match $ghForm){ $allow[$e.repo]=1 }
  $row=$null
  foreach($k in @($dlByName.Keys)){ if($k -eq [string]$e.name){ $row=$dlByName[$k]; break } }
  if(-not $row -and $e.repo){ foreach($r in $dlArr){ if([string]$r.repo -eq [string]$e.repo){ $row=$r; break } } }
  if(-not $row){continue}
  if($row.repo -and [string]$row.repo -match $ghForm){ $allow[[string]$row.repo]=1 }
  foreach($m in [regex]::Matches([string]$row.install,'github\.com/([A-Za-z0-9._-]+/[A-Za-z0-9._-]+?)(?:\.git)?(?:\s|$)')){ $allow[$m.Groups[1].Value]=1 }
}
$ghBad=0; $cloneBad=0; $chipCount=0; $chipWant=0; $mirrorBad=0; $mirrorCount=0
$cbSamples=New-Object System.Collections.Generic.List[string]
foreach($f in (Get-ChildItem (Join-Path $root 'tools') -Filter *.html)){
  $t=[IO.File]::ReadAllText($f.FullName,[Text.Encoding]::UTF8)
  $nm=[regex]::Match($t,'"@type":"SoftwareApplication"[^}]*"name":"([^"]+)"').Groups[1].Value
  if(-not $nm){ $nm=[regex]::Match($t,'<h1>([^<]+)</h1>').Groups[1].Value }
  # JSON-LD 里 & 会被转义成 \u0026（实测 Weights & Biases），不还原就联接不上条目，这一页等于没检查
  $nm=[regex]::Replace($nm,'\\u([0-9a-fA-F]{4})',{param($m); [char][Convert]::ToInt32($m.Groups[1].Value,16)})
  $nm=[System.Net.WebUtility]::HtmlDecode($nm)
  if(-not $entryByName.ContainsKey($nm)){ if($cbSamples.Count -lt 4){ $cbSamples.Add('页面 '+$f.Name+' 找不到对应条目（name='+$nm+'）') }; continue }
  $e=$entryByName[$nm]
  $closed=($e.lic -eq 'Proprietary')
  foreach($m in [regex]::Matches($t,'https://github\.com/([A-Za-z0-9._-]+/[A-Za-z0-9._-]+)')){
    # 字符类里有小数点，clone 形式会把 .git 一起吃进来，先剥掉再比对
    $repo=([string]$m.Groups[1].Value) -replace '\.git$',''
    if($closed -or -not $allow.ContainsKey($repo)){
      $ghBad++; if($cbSamples.Count -lt 8){ $cbSamples.Add($f.Name+' 发出不在白名单的 GitHub 地址 '+$repo) }
    }
  }
  foreach($m in [regex]::Matches($t,'<code translate="no">git clone (\S+)</code>')){
    $u=$m.Groups[1].Value
    $gm=[regex]::Match($u,'github\.com/([A-Za-z0-9._-]+/[A-Za-z0-9._-]+)\.git$')
    if($gm.Success){
      if($gm.Groups[1].Value -ne [string]$e.repo){ $cloneBad++; if($cbSamples.Count -lt 8){ $cbSamples.Add($f.Name+' 的 clone 是 '+$gm.Groups[1].Value+'，条目 repo 是 '+$e.repo) } }
    }elseif($u -notmatch $realUp){
      $cloneBad++; if($cbSamples.Count -lt 8){ $cbSamples.Add($f.Name+' 的 clone 上游不在白名单：'+$u) }
    }
  }
  if([regex]::Match($t,'<span class="stars">★').Success){ $chipCount++ }
  # 镜像线路：repos.js 不再逐条存资产 URL，链接改由 repo+tag+文件名重建。
  # 一旦拼漏，页面会发 https://gh-proxy.com/ 这种空路径（把访客丢到镜像站首页），这里钉住形状。
  foreach($m in [regex]::Matches($t,'https://(?:gh-proxy\.com|ghfast\.top)/([^"\s]*)')){
    $mirrorCount++
    if($m.Groups[1].Value -notmatch '^https://github\.com/[A-Za-z0-9._-]+/[A-Za-z0-9._-]+/releases/(download/|latest)'){
      $mirrorBad++; if($cbSamples.Count -lt 8){ $cbSamples.Add($f.Name+' 的镜像链接拼坏了：'+$m.Value) }
    }
  }
  $wantStar=(-not $closed) -and $e.repo -and $e.repo -match $ghForm -and $starMap.ContainsKey([string]$e.repo) -and [int]$starMap[[string]$e.repo] -gt 0
  if($wantStar){ $chipWant++ }
}
if($ghBad){ $fail.Add("$ghBad 处 GitHub 链接不在白名单（闭源对照条目不应出现任何 GitHub 地址），例：$($cbSamples -join '; ')") }
if($cloneBad){ $fail.Add("$cloneBad 处 git clone 地址与条目 repo 不一致或上游不在白名单，例：$($cbSamples -join '; ')") }
if($mirrorBad){ $fail.Add("$mirrorBad 处镜像线路链接拼坏（gh-proxy/ghfast 后面不是 Releases 地址），例：$($cbSamples -join '; ')") }
if($chipCount -ne $chipWant){ $fail.Add("工具页星标 chip $chipCount 个，按前端口径应有 $chipWant 个（口径又漂了）") }
if(-not $ghBad -and -not $cloneBad -and -not $mirrorBad -and $chipCount -eq $chipWant){
  "下载区口径: 0 处越界 GitHub 链接、0 处不一致 clone、$mirrorCount 条镜像线路链接全部指向 Releases，星标 chip $chipCount 个与前端规则一致"
}

# ---------- 6b. out-map 点击跳转表 + 订阅表单接线（批次六④ 2026-12-03）----------
# /api/out/<id> 由 CF Worker kaibang-api 提供：它抓站上 data/out-map.json 缓存进 CLICKS KV（24h），
# id 命中即计数 +1 并 302 到目标。所以键必须适配 Worker 的正则 ^[a-z0-9._-]{1,80}$、目标必须 https，
# 且每个键对应真实存在的工具页；闭源对照页（数据条写「闭源对照」）不得跳 github.com ——
# 与第 6 节下载区白名单同一口径（第 6 节保证页面不发 GitHub 地址，out-map 也不能从侧门发）。
$omPath=Join-Path $root 'data\out-map.json'
if(-not (Test-Path $omPath)){
  $fail.Add('缺 data/out-map.json：跑 scripts/gen-out-map.mjs（build-static.yml 已接入该步骤）')
} else {
  $om=Get-Content $omPath -Raw -Encoding UTF8 | ConvertFrom-Json
  $omList=@($om.PSObject.Properties)
  $omBad=@(); $omGhost=0; $omClosedGh=0
  foreach($pr in $omList){
    $k=[string]$pr.Name; $v=[string]$pr.Value
    if($k -notmatch '^[a-z0-9._-]{1,80}$' -or $v -notmatch '^https://[^\s"]+$'){ if($omBad.Count -lt 4){$omBad+=$k}; continue }
    $pf=Join-Path $root ('tools\'+$k+'.html')
    if(-not (Test-Path -LiteralPath $pf)){ $omGhost++; if($omBad.Count -lt 4){$omBad+=$k+'（无对应工具页）'}; continue }
    if([IO.File]::ReadAllText($pf,[Text.Encoding]::UTF8).Contains('闭源对照') -and $v.StartsWith('https://github.com')){ $omClosedGh++ }
  }
  if($omBad.Count){ $fail.Add("out-map 有键或目标不合规（例：$($omBad -join ', ')）") }
  if($omGhost){ $fail.Add("out-map 有 $omGhost 个键找不到对应工具页（slug 口径与 build-static 漂了，重跑 gen-out-map.mjs）") }
  if($omClosedGh){ $fail.Add("out-map 有 $omClosedGh 个闭源条目跳 github.com（gen-out-map.mjs 应只取官网）") }
  if(-not $omBad.Count -and -not $omGhost -and -not $omClosedGh){ "out-map 跳转表: $($omList.Count) 条键/目标/闭源不发 GitHub 全部合规" }
}
# 订阅表单接线：index 与 sponsor 都要有 #subForm 并引用带指纹的 subscribe.js；
# subscribe.js 必须真的 POST /api/subscribe；sw.js 必须保留 /api/ 不缓存旁路（Worker 路由的前提）
foreach($pg in @('index.html','sponsor.html')){
  $pt=[IO.File]::ReadAllText((Join-Path $root $pg),[Text.Encoding]::UTF8)
  if(-not $pt.Contains('id="subForm"')){ $fail.Add("$pg 缺少订阅表单 #subForm") }
  if(-not $pt.Contains('/assets/subscribe.js?')){ $fail.Add("$pg 未引用带指纹的 /assets/subscribe.js（重跑 build-static.ps1）") }
}
$subJs=Join-Path $root 'assets\subscribe.js'
if(-not (Test-Path $subJs)){ $fail.Add('缺 assets/subscribe.js（订阅表单逻辑）') }
elseif([IO.File]::ReadAllText($subJs,[Text.Encoding]::UTF8) -notmatch '/api/subscribe'){ $fail.Add('assets/subscribe.js 没有调用 /api/subscribe') }
if(-not [IO.File]::ReadAllText((Join-Path $root 'sw.js'),[Text.Encoding]::UTF8).Contains("startsWith('/api/')")){ $fail.Add("sw.js 丢了 /api/ 不缓存旁路（build-static.ps1 的 SW 模板被覆盖？）") }

# ---------- 7. 正文交叉链接：index.html 的芯片 + 生成出来的指南页链接 ----------
# 两个实测过的静默缺陷都靠这一节兜：
#  a) app.js 的 openByRepo 原先只按 d.repo===值 找条目。条目 repo 一改（改名 / 清空），
#     index.html 里写死的 data-repo 就失效：链接照样显示、点了没反应（2026-12-02 实测 6 处）。
#  b) build-static.ps1 的 LinkGlChips 原先只替换开标签，联接不到条目的芯片退化成
#     `<span class="gl">GIMP</a>`，闭合标签对不上（实测 HEAD 的 guides/g04.html 有 2 处）。
$glRepo=New-Object System.Collections.Generic.HashSet[string]
foreach($e in $entryByName.Values){ if($e.repo){ [void]$glRepo.Add([string]$e.repo) } }
$glN=0; $glBad=0
$glSamples=New-Object System.Collections.Generic.List[string]
$idxHtml=[IO.File]::ReadAllText((Join-Path $root 'index.html'),[Text.Encoding]::UTF8)
foreach($m in [regex]::Matches($idxHtml,'<a\b[^>]*data-(?:repo|name)="[^"]*"[^>]*>')){
  $glN++
  $tag=$m.Value
  $rp=''; $nm=''
  if($tag -match 'data-repo="([^"]*)"'){ $rp=$Matches[1] }
  if($tag -match 'data-name="([^"]*)"'){ $nm=$Matches[1] }
  $ok=($rp -and $glRepo.Contains($rp)) -or ($nm -and $entryByName.ContainsKey($nm))
  if(-not $ok){
    $what='没有 data-repo/data-name'
    if($rp){ $what='repo='+$rp } elseif($nm){ $what='name='+$nm }
    $glBad++; if($glSamples.Count -lt 6){ $glSamples.Add('index.html → '+$what) }
  }
}
if($glBad){ $fail.Add("$glBad 处正文 data-repo 联接不到条目（openByRepo 按 repo/name 找），例：$($glSamples -join '; ')") }
else { "正文交叉链接: index.html $glN 处 data-repo/data-name 全部联接得到条目" }

# 指南页是 build-static 生成出来的，芯片应当已经变成 <a href="/tools/…">；
# 残留 data-* 说明生成没跑，缺 href 或 <span …></a> 错配说明退化分支又写坏了。
$gdN=0; $gdBad=0; $gdUnbal=0
$gdSamples=New-Object System.Collections.Generic.List[string]
foreach($f in @(Get-ChildItem (Join-Path $root 'guides') -Filter *.html -EA SilentlyContinue)){
  $t=[IO.File]::ReadAllText($f.FullName,[Text.Encoding]::UTF8)
  foreach($m in [regex]::Matches($t,'<a\b[^>]*class="[^"]*\bgl\b[^>]*>')){
    $gdN++
    if($m.Value -notmatch 'href="'){
      $gdBad++; if($gdSamples.Count -lt 4){ $gdSamples.Add($f.Name+' → '+$m.Value) }
    }
  }
  foreach($m in [regex]::Matches($t,'<a\b[^>]*class="[^"]*\bgl\b[^>]*"[^>]*data-(?:repo|name)=')){
    $gdBad++; if($gdSamples.Count -lt 4){ $gdSamples.Add($f.Name+' 残留 data-* → '+$m.Value) }
  }
  foreach($m in [regex]::Matches($t,'<span class="gl">[^<]*</a>')){
    $gdUnbal++; if($gdSamples.Count -lt 4){ $gdSamples.Add($f.Name+' 标签错配 → '+$m.Value) }
  }
}
if($gdBad -or $gdUnbal){ $fail.Add("指南页芯片有问题：$gdBad 个 a.gl 没有 href / $gdUnbal 处 span 与 </a> 错配，例：$($gdSamples -join '; ')") }
else { "指南页芯片: $gdN 个 a.gl 全部是静态工具页链接，0 处标签错配" }

# 结构平衡断言（审查 2026-12-08 Important#4）：index.html 的 div/section 开闭计数必须相等
$ihRaw=[IO.File]::ReadAllText((Join-Path $root 'index.html'),[Text.Encoding]::UTF8)
$od=([regex]::Matches($ihRaw,'<div')).Count; $cd=([regex]::Matches($ihRaw,'</div>')).Count
if($od -ne $cd){ $fail.Add("index.html div 不平衡: 开 $od 闭 $cd") }
$os=([regex]::Matches($ihRaw,'<section')).Count; $cs=([regex]::Matches($ihRaw,'</section>')).Count
if($os -ne $cs){ $fail.Add("index.html section 不平衡: 开 $os 闭 $cs") }

if($fail.Count){
  ''
  '❌ 自检未通过：'
  $fail | ForEach-Object { '  - ' + $_ }
  exit 1
}
''
'Measured sizes (this run):'
foreach($sf in @('index.html','assets/app.js','assets/site.css','assets/tools.css','data/tools-data.js','feed.xml')){
  $sp=Join-Path $root $sf
  if(Test-Path $sp){ '{0,-24} {1,8:N0} B' -f $sf,(Get-Item $sp).Length }
}
''
'✅ 自检通过'
exit 0
