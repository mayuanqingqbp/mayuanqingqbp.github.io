# 生成静态 SEO 页面：tools/*.html、all-tools.html、sitemap.xml、404.html、manifest.webmanifest
# 数据源：data/tools-data.js。修改工具数据后运行本脚本：
#   powershell -ExecutionPolicy Bypass -File scripts\build-static.ps1
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$index=Join-Path $root 'data\tools-data.js'
$c=Get-Content -LiteralPath $index -Raw -Encoding UTF8

# ---------- 首屏数据拆分（2026-12-26 体检修复）----------
# 源文件 data/tools-data.js 保持不变（13 个脚本仍读它）；构建时把 DATA（精选 221 条）
# 拆到 data/tools-curated.js，其余（TAGS + NICHE）拆到 data/tools-niche.js。
# 首页只加载这两个小文件：首屏 JS 数据从 ~404KB 降到 ~250KB（-38%）。
# 拆分是幂等文本操作：条目边界、注释、顺序全部原样保留。
$dStart=$c.IndexOf('const DATA =')
$nStart=$c.IndexOf('const NICHE =')
$tStart=$c.IndexOf('const TAGS=')
if($dStart -lt 0 -or $nStart -lt 0 -or $tStart -lt 0){throw 'data markers not found'}
$dText=$c.Substring($dStart,$nStart-$dStart)
$nText=$c.Substring($nStart,$tStart-$nStart)
$tagsText=$c.Substring($tStart)
$preText=$c.Substring(0,$dStart)   # 文件头注释 + DATA.forEach 索引赋值（引用 DATA，必须留在 curated 文件）
$enc2=New-Object System.Text.UTF8Encoding($false)
# niche 文件：TAGS / NICHE 声明从 const 改为 var。
# 原因：动态插入的 script 里 const 声明进全局词法环境，app.js 在加载完成前无法安全探测；
# var 声明挂到 window（加载前读取为 undefined，typeof 也不抛错），app.js 加载完成后
# 把 window.NICHE / window.TAGS 合并进自己的占位结构。
$nicheBody=$tagsText+"`r`n"+$nText
$nicheBody=[regex]::Replace($nicheBody,'const\s+TAGS\s*=', 'var TAGS=')
# NICHE 声明改名为 NICHE_DATA：app.js 顶层已有同名 const 占位数组，
# 经典脚本里 var NICHE 与已存在的 const NICHE 同作用域撞名会抛 SyntaxError、整个文件被丢弃。
$nicheBody=[regex]::Replace($nicheBody,'const\s+NICHE\s*=', 'var NICHE_DATA =')
[IO.File]::WriteAllText((Join-Path $root 'data\tools-curated.js'), $preText+$dText, $enc2)
[IO.File]::WriteAllText((Join-Path $root 'data\tools-niche.js'), $nicheBody, $enc2)

function ParseBlocks([string]$text,[string]$pool){
  $ms=[regex]::Matches($text,'\{\s*name:"([^"]+)"')
  $out=New-Object System.Collections.ArrayList
  for($i=0;$i -lt $ms.Count;$i++){
    $start=$ms[$i].Index
    $end=if($i+1 -lt $ms.Count){$ms[$i+1].Index}else{$text.Length}
    $b=$text.Substring($start,$end-$start)
    $b=$b.Substring(0,$b.LastIndexOf('}')+1)
    $j=[regex]::Replace($b,'([\{,]\s*)([A-Za-z_][A-Za-z0-9_]*)\s*:','$1"$2":')
    $j=[regex]::Replace($j,',\s*([\]}])','$1')
    try{
      $o=$j|ConvertFrom-Json
      $o|Add-Member -NotePropertyName _pool -NotePropertyValue $pool -Force
      $o|Add-Member -NotePropertyName _idx -NotePropertyValue $i -Force
      [void]$out.Add($o)
    }catch{ throw "parse failed in $pool at $($ms[$i].Groups[1].Value): $($_.Exception.Message)" }
  }
  return $out
}

$all=New-Object System.Collections.ArrayList
foreach($o in (ParseBlocks $dText 'DATA')){[void]$all.Add($o)}
foreach($o in (ParseBlocks $nText 'NICHE')){[void]$all.Add($o)}
if($all.Count -lt 1){throw "data/tools-data.js 未解析到任何条目"}

# 工具页数据条：星标快照 + REPOS_DL 里的版本号。两者都在构建期读，运行期零请求。
$starsMap=@{}
$starsText=[IO.File]::ReadAllText((Join-Path $root 'data\stars.js'),[Text.Encoding]::UTF8)
foreach($m in [regex]::Matches($starsText,'"([^"]+)"\s*:\s*(\d+)')){ $starsMap[$m.Groups[1].Value]=[int]$m.Groups[2].Value }
# 星标显示口径：一位小数、整千去掉 .0；快照没覆盖到（0）返回空串，调用方据此不显示，而不是断言「★ 0」。
# 用整数半上取整 Floor(n/100+0.5)，与前端 app.js 的 fmtStars 完全同一算法：
# PowerShell 的 [math]::Round 是银行家舍入、JS 的 toFixed 看二进制表示，x.x5 处会分歧（实测 Anki 47150 曾一边 47.2k、一边 47.1k）
function Format-StarCount([int]$n){
  if($n -le 0){return ''}
  if($n -lt 1000){return [string]$n}
  $t=[int][math]::Floor($n/100+0.5)
  $s=($t/10).ToString('0.0',[Globalization.CultureInfo]::InvariantCulture)
  if($s.EndsWith('.0')){$s=$s.Substring(0,$s.Length-2)}
  return $s+'k'
}
# 分类页卡片：构建期读头像映射，运行期零请求
$iconMap=@{}
$iconsText=[IO.File]::ReadAllText((Join-Path $root 'data\icons.js'),[Text.Encoding]::UTF8)
foreach($m in [regex]::Matches($iconsText,'"([^"]+)"\s*:\s*"([^"]+)"')){ $iconMap[$m.Groups[1].Value]=$m.Groups[2].Value }
$repoTextAll=[IO.File]::ReadAllText((Join-Path $root 'assets\repos.js'),[Text.Encoding]::UTF8)
$repoMatchAll=[regex]::Match($repoTextAll,'const REPOS_DL\s*=\s*(\[.*\])\s*;')
$repoByFullName=@{}
$repoByName=@{}   # repo 为空的条目（上游不在 GitHub：net-tools、valgrind、tig…）按名字联接
if($repoMatchAll.Success){
  foreach($r in ($repoMatchAll.Groups[1].Value | ConvertFrom-Json)){
    if($r.repo){ $repoByFullName[[string]$r.repo.ToLowerInvariant()]=$r }
    else{ $repoByName[[string]$r.name]=$r }
  }
}

function Slugify([string]$s){
  $x=$s.ToLowerInvariant()
  $x=[regex]::Replace($x,'[^a-z0-9\u4e00-\u9fa5]+','-')
  $x=$x.Trim('-')
  if($x.Length -gt 64){$x=$x.Substring(0,64)}
  if(-not $x){$x='tool'}
  return $x
}
$used=@{}
$i=0
foreach($d in $all){
  $i++
  $d|Add-Member -NotePropertyName _num -NotePropertyValue $i -Force
  $base=Slugify ([string]$d.name); $s=$base; $n=2
  while($used.ContainsKey($s)){$s="$base-$n";$n++}
  $used[$s]=$true
  $d|Add-Member -NotePropertyName _slug -NotePropertyValue $s -Force
  $d|Add-Member -NotePropertyName _canon -NotePropertyValue ('https://kaibang.net/tools/'+[uri]::EscapeDataString($s)+'.html') -Force
}

$CATS=@{
 dev=@{label='开发工具'; desc='代码编辑器、API 工具、数据库管理…'}
 ai=@{label='AI 与数据'; desc='大模型客户端、AI 绘画、提示词工具…'}
 design=@{label='设计与创意'; desc='UI/UX、白板、图标库、开源剪辑…'}
 sys=@{label='系统工具'; desc='清理、监控、驱动管理、卸载工具…'}
 prod=@{label='效率与办公'; desc='笔记、待办、PDF 处理、思维导图…'}
 net=@{label='网络与安全'; desc='代理工具、密码管理、抓包、防火墙…'}
 media=@{label='媒体与娱乐'; desc='播放器、音乐软件、播客、家庭影音…'}
 host=@{label='自托管/NAS'; desc='网盘、RSS 阅读器、Docker 面板…'}
}
$CAT_ORDER=@('dev','ai','design','sys','prod','net','media','host')

# 闭源 → 开源替代映射（读 data/alternatives.js）
$altText=[IO.File]::ReadAllText((Join-Path $root 'data\alternatives.js'),[Text.Encoding]::UTF8)
$ALT=@{}
foreach($m in [regex]::Matches($altText,'"([^"]+)"\s*:\s*"([^"]+)"')){$ALT[$m.Groups[1].Value]=$m.Groups[2].Value}
$nameToSlugBuild=@{}
foreach($d in $all){$nameToSlugBuild[[string]$d.name]=$d._slug}
# 对比页试水清单（判据见运维速查第六节 11-30 17:55 条）：只挑中文搜索需求真实存在、
# 且映射站得住脚的对照做整页对比。名字必须同时在 $ALT 映射与数据源里，缺一个就直接报错，
# 不发半截页面；扩页只往这里加名字，模板不用动。
$ALT_PILOT=@('Adobe Photoshop','Adobe Illustrator','Notion','Figma','Lucidchart','Miro','Plex','Microsoft 365')
$ALT_PAGES=[ordered]@{}
foreach($cn in $ALT_PILOT){
  if(-not $ALT.ContainsKey($cn)){ throw "对比页清单里的「$cn」不在 data/alternatives.js 映射里" }
  $on=[string]$ALT[$cn]
  if(-not $nameToSlugBuild.ContainsKey($cn)){ throw "对比页需要「$cn」有站内条目" }
  if(-not $nameToSlugBuild.ContainsKey($on)){ throw "对比页「$cn → $on」的开源替代「$on」没有站内条目" }
  $ALT_PAGES[[string]$nameToSlugBuild[$cn]]=@{closed=$cn;open=$on}
}

# repo → 工具页链接：把指南正文里 <a class="gl" data-repo="owner/name"> 换成静态链接
$repoToSlug=@{}
foreach($d in $all){ if($d.repo){$repoToSlug[[string]$d.repo]=$d._slug} }
# 整段重写（连闭合标签一起），不是只换开标签：
# 原先退化分支发的是 <span class="gl">，正文里原本的 </a> 留在原地 → 生成页里出现
# <span class="gl">GIMP</a> 这种错配标签（2026-12-02 实测 HEAD 的 guides/g04.html 有 2 处）。
# repo 清空的条目（Gouache、mtr、Forgejo 这类上游不在 GitHub 的）改用 data-name 联接。
function LinkGlChips([string]$html){
  return [regex]::Replace($html,'<a class="gl"(?<attrs>[^>]*)>(?<text>.*?)</a>',{
    param($m)
    $attrs=$m.Groups['attrs'].Value; $text=$m.Groups['text'].Value
    $rp=''; if($attrs -match 'data-repo="([^"]*)"'){ $rp=$Matches[1] }
    $nm=''; if($attrs -match 'data-name="([^"]*)"'){ $nm=$Matches[1] }
    $slug=$null
    if($rp){ $slug=$repoToSlug[$rp] }
    if(-not $slug -and $nm){ $slug=$nameToSlugBuild[$nm] }
    if($slug){ '<a class="gl" href="/tools/'+(Url $slug)+'.html">'+$text+'</a>' }
    else{ '<span class="gl">'+$text+'</span>' }  # 闭源/无工具页的条目退化为普通文本
  })
}

# ---------- 旧地址 301 映射 ----------
# 重命名工具后旧 slug 会失效（外链、搜索结果、已分享的链接）。在这里登记，脚本会写进 _redirects。
# 例：'visual-studio-code' = 'vs-code'
$SLUG_ALIASES=[ordered]@{}

# ---------- 静态资源指纹 ----------
# ?v=<内容哈希前 10 位>：内容不变 URL 不变（继续吃一年 immutable 缓存）；内容一变 URL 就变，
# 浏览器与 CDN 自然拿到新版本，不用靠清缓存。
function Get-ShortHash([string]$path){
  if(-not (Test-Path -LiteralPath $path)){ return 'dev' }
  $sha=[Security.Cryptography.SHA256]::Create()
  try{ $h=$sha.ComputeHash([IO.File]::ReadAllBytes($path)) } finally { $sha.Dispose() }
  return ([BitConverter]::ToString($h) -replace '-','').ToLowerInvariant().Substring(0,10)
}

function Esc([object]$s){ return [System.Net.WebUtility]::HtmlEncode([string]$s) }
function Url([string]$s){ return [uri]::EscapeDataString($s) }
function J([object]$o){ return ($o|ConvertTo-Json -Compress -Depth 8) }

$enc=New-Object System.Text.UTF8Encoding($false)
function WriteUtf8([string]$path,[string]$content){
  $dir=Split-Path -Parent $path
  if($dir -and -not (Test-Path $dir)){New-Item -ItemType Directory -Path $dir -Force|Out-Null}
  [IO.File]::WriteAllText($path,$content,$enc)
}

# ---------- 文案数量：按数据源回填，不再手改 448 / 221 / 222 ----------
# 每次构建都以 tools-data.js 的实际条目数重写 index.html 里的计数文案（幂等）。
$totalCount=$all.Count
$curatedCount=@($all|Where-Object{$_._pool -eq 'DATA'}).Count
$nicheStart=$curatedCount+1
$indexTemplate=Join-Path $root 'index.html'
if(Test-Path -LiteralPath $indexTemplate){
  $ihBefore=[IO.File]::ReadAllText($indexTemplate,[Text.Encoding]::UTF8)
  $ih=$ihBefore
  $ih=[regex]::Replace($ih,'(?<=开源软件精选热榜 · )\d+(?= 个开源工具推荐)',[string]$totalCount)
  $ih=[regex]::Replace($ih,'(?<=content=")\d+(?= 个人工精选的开源软件目录，覆盖开发)',[string]$totalCount)
  $ih=[regex]::Replace($ih,'(?<=content="GitHub 开源软件精选热榜 · )\d+(?= 个开源工具")',[string]$totalCount)
  $ih=[regex]::Replace($ih,'(?<=content=")\d+(?= 个人工精选的开源软件目录，覆盖 8 大类)',[string]$totalCount)
  $ih=[regex]::Replace($ih,'(?<="description": ")\d+(?= 个人工精选的工具目录)',[string]$totalCount)
  $ih=[regex]::Replace($ih,'(?<=<div class="num">)\d+(?=<span class="unit">条</span>)',[string]$totalCount)
  $ih=[regex]::Replace($ih,'编号 001–\d+ 为常用精选，\d+–\d+ 为小众优选',('编号 001–'+$curatedCount+' 为常用精选，'+$nicheStart+'–'+$totalCount+' 为小众优选'))
  $ih=[regex]::Replace($ih,'编号规则：001–\d+ 是常用精选，\d+–\d+ 是',('编号规则：001–'+$curatedCount+' 是常用精选，'+$nicheStart+'–'+$totalCount+' 是'))
  $ih=[regex]::Replace($ih,'（001–\d+ / \d+–\d+）',('（001–'+$curatedCount+' / '+$nicheStart+'–'+$totalCount+'）'))
  if($ih -ne $ihBefore){ WriteUtf8 $indexTemplate $ih }
}

# ---------- 拼音首字母表：从数据源生成，供首页搜索匹配（无需第三方库） ----------
# 利用 GB2312 一级汉字按拼音排序的特性，把常用汉字映射到首字母。
$pyBounds=@(
  @(0xB0A1,'a'),@(0xB0C5,'b'),@(0xB2C1,'c'),@(0xB4EE,'d'),@(0xB6EA,'e'),@(0xB7A2,'f'),
  @(0xB8C1,'g'),@(0xB9FE,'h'),@(0xBBF7,'j'),@(0xBFA6,'k'),@(0xC0AC,'l'),@(0xC2E8,'m'),
  @(0xC4C3,'n'),@(0xC5B6,'o'),@(0xC5BE,'p'),@(0xC6DA,'q'),@(0xC8BB,'r'),@(0xC8F6,'s'),
  @(0xCBFA,'t'),@(0xCDDA,'w'),@(0xCEF4,'x'),@(0xD1B9,'y'),@(0xD4D1,'z')
)
function Get-PyInitial([char]$ch){
  $b=[Text.Encoding]::GetEncoding(936).GetBytes([string]$ch)
  if($b.Length -ne 2){return $null}
  $code=$b[0]*256+$b[1]
  if($code -lt 0xB0A1 -or $code -gt 0xD7F9){return $null}
  $r=$null
  foreach($x in $pyBounds){ if($code -ge $x[0]){$r=$x[1]}else{break} }
  return $r
}
$pyMap=New-Object System.Collections.Specialized.OrderedDictionary
foreach($m in [regex]::Matches($c,'[\u4e00-\u9fa5]')){
  $ch=$m.Value
  if($pyMap.Contains($ch)){continue}
  $ini=Get-PyInitial $ch
  if($ini){$pyMap[$ch]=$ini}
}
$pyEntries=@($pyMap.Keys | ForEach-Object { '"'+$_+'":"'+$pyMap[$_]+'"' }) -join ','
$pyJs='/* 由 build-static.ps1 生成：GB2312 常用汉字 → 拼音首字母，供首页搜索匹配 */'+"`n"+'const PINYIN_INITIALS={'+$pyEntries+'};'
WriteUtf8 (Join-Path $root 'data\pinyin.js') $pyJs

$today=(Get-Date).ToString('yyyy-MM-dd')

# ---------- shared stylesheet ----------
$css=@'
/* 自托管字体：与首页同一套（latin 可变字 + 中文展示字子集），生成页标题不再回落系统黑体。
   CJK 那条刻意不写 unicode-range：子集只含清单里的字，缺字自动回落系统字，不会出豆腐块。 */
@font-face{font-family:'Archivo';font-style:normal;font-weight:500 800;font-stretch:100%;font-display:swap;src:url('/fonts/archivo-latin-var.woff2') format('woff2');unicode-range:U+0020-007E,U+00A9,U+00B7,U+00D7,U+2013-2014,U+201C-201D,U+2026,U+2193;}
@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400 700;font-display:swap;src:url('/fonts/jetbrains-mono-latin-var.woff2') format('woff2');unicode-range:U+0020-007E,U+00A9,U+00B7,U+00D7,U+2013-2014,U+201C-201D,U+2026,U+2193;}
@font-face{font-family:'Kaibang Display SC';font-style:normal;font-weight:900;font-display:swap;src:url('/fonts/noto-sc-display-900.woff2') format('woff2');}
:root{color-scheme:light;--content-w:1386px;--gap-grid:18px;--gap-grid-sm:14px;--paper:#EDEFE9;--surface:#fff;--surface-2:#F2F3EA;--ink:#1B211C;--ink-2:#41473F;--ink-3:#555C52;--ink-4:#656C62;--dot:rgba(27,33,28,.05);--line:rgba(27,33,28,.16);--line-2:rgba(27,33,28,.07);--ring:rgba(27,33,28,.22);--accent:#1E7A4C;--focus:#1E7A4C;--on-accent:#FFFFFF;--r-card:2px;--r-control:3px;--r-pill:99px;--shadow-card:5px 5px 0 0 var(--ink);--shadow-pop:10px 10px 0 0 color-mix(in srgb, var(--ink) 18%, transparent);--shadow-soft:0 4px 20px color-mix(in srgb, var(--ink) 3%, transparent);--header-h:58px;--fs-1:clamp(32px,4.4vw,44px);--fs-2:clamp(24px,3.2vw,32px);--fs-3:21px;--fs-4:19px;--fs-5:16px;--ctl-h:38px;--body:-apple-system,'Segoe UI','PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans CJK SC',sans-serif;--display:'Archivo','Kaibang Display SC',var(--body);--mono:'JetBrains Mono',ui-monospace,'SFMono-Regular',Menlo,Monaco,Consolas,'Courier New',monospace;--cat-dev:#2B59C3;--cat-ai:#6D4AE0;--cat-des:#C2255C;--cat-sys:#D97706;--cat-prod:#16A34A;--cat-net:#0891B2;--cat-media:#E11D48;--cat-host:#CA8A04;--star-text:#9A5B04}
[data-theme="dark"]{color-scheme:dark;--paper:#101511;--surface:#1F2820;--surface-2:#1C1F18;--ink:#E7ECE4;--ink-2:#BCC4B6;--ink-3:#98A392;--ink-4:#939D8E;--dot:rgba(231,236,228,.045);--line:rgba(231,236,228,.16);--line-2:rgba(231,236,228,.07);--ring:rgba(231,236,228,.24);--accent:#43C082;--focus:#43C082;--on-accent:#101511;--cat-dev:#7AA0F0;--cat-ai:#A28BF5;--cat-des:#F07CA8;--cat-sys:#F0A454;--cat-prod:#4ADE80;--cat-net:#22D3EE;--cat-media:#FB7185;--cat-host:#FACC15;--star-text:#F0A454}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background-color:var(--paper);background-image:radial-gradient(var(--dot) 1px,transparent 1.5px);background-size:24px 24px;color:var(--ink);font-family:var(--body);line-height:1.7;font-size:16px;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}
a{color:var(--accent);text-underline-offset:3px}
a:hover{color:var(--ink)}
/* 键盘焦点：与首页同一套。:where() 保持 0 优先级，组件需要时就近改 outline-offset */
:where(a,button,input,select,textarea,summary,[tabindex]):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.cat-card:focus-visible,.btn:focus-visible,.copy-btn:focus-visible,.related a:focus-visible,.theme-btn:focus-visible,.sponsor-btn:focus-visible,.qr-cell img:focus-visible{outline-offset:3px}
:where(a,button,select,input,textarea,summary,[tabindex]):focus-visible{scroll-margin-top:calc(var(--header-h) + 16px)}
/* 与首页同一条左右边线：居中容器，1920 下 1386px 宽、左右各 267px */
.wrap{width:min(100%,var(--content-w));margin-inline:auto;padding-inline:clamp(16px,3vw,44px)}
/* Header —— 与首页同款：sticky 毛玻璃 + logo */
.top{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--paper) 90%,transparent);backdrop-filter:saturate(140%) blur(8px);-webkit-backdrop-filter:saturate(140%) blur(8px);border-bottom:1px solid var(--ink)}
.top .wrap{display:flex;align-items:center;gap:14px;justify-content:space-between;min-height:58px;flex-wrap:wrap;padding:8px clamp(16px,3vw,44px);max-width:none;width:min(100%,var(--content-w));margin-inline:auto}
.brand{display:flex;align-items:center;gap:11px;font-family:var(--body);font-weight:700;font-size:15px;letter-spacing:-.01em;line-height:1.2;color:var(--ink);text-decoration:none;white-space:nowrap}
.brand .mark{width:22px;height:22px;display:block;flex:0 0 auto}
.top nav{display:flex;gap:4px;font-size:13px;align-items:center}
.top nav a{color:var(--ink-2);text-decoration:none;padding:6px 11px;min-height:var(--ctl-h);display:inline-flex;align-items:center;line-height:1.4;border-radius:var(--r-control);border:1px solid transparent;transition:background-color .15s,border-color .15s,color .15s,box-shadow .15s,transform .15s,opacity .15s}
.top nav a:hover{color:var(--accent);border-color:var(--line)}
/* 页眉按钮 —— 与首页一致 */
.sponsor-btn{display:inline-flex;align-items:center;gap:7px;font-family:var(--body);font-size:13px;font-weight:600;line-height:1.4;min-height:var(--ctl-h);color:var(--paper);background:var(--ink);border:1px solid var(--ink);border-radius:var(--r-control);padding:8px 14px;cursor:pointer;transition:transform .15s,box-shadow .15s;white-space:nowrap;text-decoration:none}
[data-theme="dark"] .sponsor-btn{color:#101511}
.sponsor-btn:hover{transform:translate(-1px,-1px);box-shadow:3px 3px 0 0 color-mix(in srgb,var(--ink) 30%,transparent)}
.sponsor-wrap>summary{list-style:none;cursor:pointer}
.sponsor-wrap>summary::-webkit-details-marker{display:none}
.theme-btn{display:inline-flex;align-items:center;gap:7px;font-family:var(--body);font-size:13px;font-weight:500;color:var(--ink);background:var(--surface);border:1px solid var(--ink);border-radius:var(--r-control);padding:7px 11px;min-height:var(--ctl-h);cursor:pointer;transition:box-shadow .15s;white-space:nowrap}
.theme-btn:hover{box-shadow:2px 2px 0 0 color-mix(in srgb,var(--ink) 30%,transparent)}
.top-actions{display:flex;align-items:center;gap:8px}
/* 赞助收款码浮层（纯 CSS details，无 JS 依赖） */
.sponsor-wrap{position:relative}
.sponsor-pop{position:absolute;right:0;top:calc(100% + 8px);z-index:30;width:min(92vw,420px);background:var(--surface);border:1px solid var(--ink);border-radius:var(--r-control);box-shadow:var(--shadow-pop);padding:20px 22px}
.sponsor-pop::before{content:"";position:absolute;right:24px;top:-7px;width:12px;height:12px;background:var(--surface);border-left:1px solid var(--ink);border-top:1px solid var(--ink);transform:rotate(45deg)}
.sponsor-pop .sp-kicker{font-family:var(--mono);font-size:11px;letter-spacing:.08em;color:var(--ink-3)}
.sponsor-pop h3{margin:6px 0 4px;font-size:16px}
.sponsor-pop p{margin:0 0 12px;font-size:12px;color:var(--ink-3);line-height:1.6}
.qr-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.qr-cell{display:flex;flex-direction:column;gap:6px;align-items:center}
.qr-cell img{width:100%;height:auto;display:block;border:1px solid var(--ink);border-radius:var(--r-card);background:#fff;padding:6px}
.qr-cell span{font-family:var(--mono);font-size:11px;color:var(--ink-3)}
@media(max-width:600px){.qr-grid{grid-template-columns:1fr}.sponsor-pop{width:min(92vw,340px)}}
.crumbs{font-size:13px;color:var(--ink-3);margin:26px 0 14px}
.crumbs a{color:var(--ink-3);text-decoration:none}
.crumbs a:hover{color:var(--accent)}
article{background:transparent;border:0;border-radius:0;padding:34px 0 38px;box-shadow:none;margin-bottom:34px}
.meta{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;font-size:12px;font-family:var(--mono);color:var(--ink-3);margin-bottom:8px}
.badge{border:1px solid var(--line);border-radius:var(--r-card);padding:2px 8px}
h1{font-family:var(--display);font-size:var(--fs-1);font-weight:800;line-height:1.15;margin:.2em 0 .3em;letter-spacing:-.02em}
.lede{font-size:17px;color:var(--ink-2);margin:0 0 22px;max-width:68ch;max-width:40ic}
/* 标题阶梯：h1 42 / h2 21 / 卡内标题 19 —— 与首页同一档，正文 15px 之下不再出现 17px 的"像正文的标题" */
h2{font-size:var(--fs-3);margin:30px 0 12px;padding-bottom:6px;border-bottom:1px solid var(--line)}
/* 工具页档案化：数据条 / 下载区 / FAQ —— 全部由构建期数据生成 */
.data-strip{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:10px 0 16px;padding:10px 12px;border:1px solid var(--line);background:var(--surface-2);font-family:var(--mono);font-size:12px;color:var(--ink-2)}
.data-strip .stars{color:var(--ink);font-weight:700}
.dl-zone{margin:24px 0;padding:18px 20px;background:var(--surface);border:1px solid var(--ink);border-radius:var(--r-control);box-shadow:4px 4px 0 0 color-mix(in srgb,var(--ink) 8%,transparent)}
.dl-zone h2{margin:0 0 12px;padding:0;border:0;font-size:var(--fs-4)}
.dl-cmd{display:flex;align-items:center;gap:10px;padding:8px 10px;background:var(--surface-2);border:1px solid var(--line);margin-bottom:12px}
.dl-cmd code{flex:1;min-width:0;font-family:var(--mono);font-size:12px;white-space:normal;word-break:break-all}
/* 宽表横滚兜底（赞助页价格表等）：窄屏不挤压列，改横向滚动 */
.table-scroll{overflow-x:auto}
@media(max-width:600px){.table-scroll table{min-width:600px}}
.dl-assets{display:grid;gap:8px;margin-bottom:12px}
.dl-asset{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:12px;color:var(--ink-3)}
.dl-asset span{flex:1 1 180px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dl-links{display:flex;gap:8px;flex-wrap:wrap}
.faq{margin:24px 0}
.faq details{border-bottom:1px solid var(--line);padding:4px 0}
.faq summary{cursor:pointer;font-family:var(--display);font-weight:600;font-size:14px;min-height:44px;display:flex;align-items:center}
.faq p{margin:6px 0 12px;font-size:14px;color:var(--ink-2)}
.copy-btn{min-height:44px;padding:4px 12px;font-family:var(--mono);font-size:12px;color:var(--ink);background:var(--surface);border:1px solid var(--ink);border-radius:var(--r-control);cursor:pointer;white-space:nowrap}
p{margin:0 0 12px}
/* 连续正文用中文 40 字宽（≈68ch）约束，标题/数据条/下载区仍全宽 */
.lede,article>p,ul.features li,.doc-sub,.guide p,.guide ul li{max-width:62ch;max-width:36ic}
ul.features{margin:0;padding-left:0;list-style:none}
ul.features li{position:relative;padding-left:18px;margin:0 0 14px}
ul.features li::before{content:"";position:absolute;left:0;top:.78em;width:6px;height:6px;background:var(--accent);border-radius:1px;transform:rotate(45deg)}
.tags{display:flex;flex-wrap:wrap;gap:8px}
.tag{font-size:12px;border:1px solid var(--line);border-radius:var(--r-card);padding:3px 9px;color:var(--ink-2)}
.links{display:flex;flex-wrap:wrap;gap:10px;margin-top:26px}
.links--center{justify-content:center}
.idx-count{font-weight:400;color:var(--ink-3);font-size:13px}
.btn{display:inline-flex;align-items:center;justify-content:center;padding:8px 12px;min-height:var(--ctl-h);border:1px solid var(--ink);border-radius:var(--r-control);text-decoration:none;color:var(--ink);background:var(--surface);font-size:13px;transition:background-color .15s,border-color .15s,color .15s,box-shadow .15s,transform .15s,opacity .15s}
.btn.primary{background:var(--ink);border-color:var(--ink);color:var(--paper)}
.btn:hover{border-color:var(--ink);box-shadow:3px 3px 0 0 color-mix(in srgb,var(--ink) 16%,transparent)}
.btn.primary:hover{background:var(--accent);border-color:var(--accent);color:var(--paper)}
@media(max-width:600px){.btn,.copy-btn{min-height:44px}}
.note{font-size:13px;color:var(--ink-3);margin-top:18px;border-left:3px solid var(--accent);padding-left:12px}
.related{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));gap:10px}
.related a{display:block;padding:10px 12px;border:1px solid var(--line);border-radius:var(--r-card);text-decoration:none;color:var(--ink);background:var(--surface);font-size:14px}
.related a:hover{border-color:var(--ink)}
.related small{display:block;color:var(--ink-3);font-size:12px;margin-top:2px}
/* 站点页面导航条 —— 与首页一致 */
.site-nav{border-bottom:1px solid var(--line);background:var(--surface)}
.site-nav .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:6px 18px;padding:9px clamp(16px,3vw,44px);max-width:none;width:min(100%,var(--content-w));margin-inline:auto;font-size:12px}
/* 首个链接直接贴统一边线，不再被装饰标签推开 */
.site-nav-label{display:none}
.site-nav a{color:var(--ink-2);text-decoration:none;border-bottom:1px solid transparent;padding:2px 0;transition:color .12s,border-color .12s}
.site-nav a:hover,.site-nav a[aria-current=page]{color:var(--accent);border-bottom-color:var(--accent)}
.site-nav-sep{color:var(--ink-4)}
/* 页尾 —— 与首页一致 */
footer{border-top:1px solid var(--ink);padding:28px 0 44px;font-size:13px;color:var(--ink-3)}
.foot-in{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:13px;color:var(--ink-3)}
.foot-in a{color:var(--ink-2)}
.foot-in a:hover{color:var(--accent)}
footer .note{font-family:var(--body);font-size:11px;color:var(--ink-4);margin-top:12px;max-width:62ch;max-width:36ic;line-height:1.7;border:0;padding:0 clamp(16px,3vw,44px)}
.idx-head{margin:34px 0 16px}
.idx-head h1{font-size:var(--fs-2)}
.idx-group{margin:0 0 20px;background:transparent;border:0;border-radius:0;box-shadow:none;padding:22px 0}
.cat-spine{display:inline-block;width:12px;height:12px;margin-right:8px;border-radius:2px;vertical-align:-1px}
.cat-spine--dev{background:var(--cat-dev)}.cat-spine--ai{background:var(--cat-ai)}.cat-spine--design{background:var(--cat-des)}.cat-spine--sys{background:var(--cat-sys)}.cat-spine--prod{background:var(--cat-prod)}.cat-spine--net{background:var(--cat-net)}.cat-spine--media{background:var(--cat-media)}.cat-spine--host{background:var(--cat-host)}
.idx-group h2{font-size:var(--fs-3);margin:0 0 14px}
.list-card{background:transparent;border:0;border-radius:0;box-shadow:none;padding:24px 0}
.idx-list{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));gap:8px 24px}
.idx-list li{font-size:14px;border-bottom:1px dotted var(--line);padding:8px 0}
.idx-list a{text-decoration:none;font-weight:600}
.idx-list span{color:var(--ink-3);font-size:12px}
.idx-list small{display:block;color:var(--ink-3);font-size:12px;line-height:1.45}
/* 分类页标本卡：与首页同一套色脊 / 编号 / 头像 / 星标语言 */
.cat-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(280px,100%),1fr));grid-auto-rows:1fr;align-items:stretch;gap:var(--gap-grid);margin:16px 0 34px}
.cat-card{position:relative;display:flex;gap:12px;align-items:flex-start;min-width:0;padding:14px 16px 14px 20px;background:var(--surface);border:1px solid var(--ink);border-radius:var(--r-card);text-decoration:none;color:var(--ink);transition:transform .16s,box-shadow .16s}
.cat-card::before{content:"";position:absolute;left:-1px;top:-1px;bottom:-1px;width:5px;background:var(--accent);border-radius:1px 0 0 1px}
.cat-card[data-cat="dev"]::before{background:var(--cat-dev)}.cat-card[data-cat="ai"]::before{background:var(--cat-ai)}.cat-card[data-cat="design"]::before{background:var(--cat-des)}.cat-card[data-cat="sys"]::before{background:var(--cat-sys)}.cat-card[data-cat="prod"]::before{background:var(--cat-prod)}.cat-card[data-cat="net"]::before{background:var(--cat-net)}.cat-card[data-cat="media"]::before{background:var(--cat-media)}.cat-card[data-cat="host"]::before{background:var(--cat-host)}
.cat-card:hover{transform:translate(-2px,-2px);box-shadow:var(--shadow-card)}
.cat-ico{width:34px;height:34px;flex:0 0 auto;object-fit:contain;border:1px solid var(--line);border-radius:var(--r-control);background:var(--surface-2)}
span.cat-ico{display:inline-flex;align-items:center;justify-content:center;font-family:var(--display);font-weight:800;font-size:16px;color:var(--accent)}
.cat-card-body{display:flex;flex-direction:column;gap:6px;min-width:0}
.cat-card-head{display:flex;align-items:baseline;gap:8px;min-width:0;flex-wrap:nowrap}
.cat-card-num{font-family:var(--mono);font-size:11.5px;color:var(--ink-4)}
.cat-card-head strong{font-family:var(--display);font-size:19px;font-weight:700;letter-spacing:-.015em;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.cat-card-star{font-family:var(--mono);font-size:11.5px;color:var(--ink-3);margin-left:auto;white-space:nowrap;flex:0 0 auto}
.cat-card-desc{font-size:13px;line-height:1.55;color:var(--ink-2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
@media(max-width:640px){.cat-cards{grid-template-columns:1fr;gap:var(--gap-grid-sm)}}
/* 320 一类极窄屏：名称不再省略号截断（「Jupyter Notebo…」丢内容、也会被检查器判为碰撞），
   改成允许换行；卡片高度仍由 grid-auto-rows:1fr 统一 */
@media(max-width:400px){.cat-card-head{flex-wrap:wrap;row-gap:2px}.cat-card-head strong{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.25}}
.error{text-align:center;padding:80px 0}
.error .code{font-size:80px;font-weight:800;letter-spacing:-.04em;line-height:1}
.search404{display:flex;gap:0;max-width:min(560px,100%);margin:26px 0 0}
.search404 input{flex:1;min-width:0;font:inherit;font-size:15px;padding:10px 12px;color:var(--ink);background:var(--surface);border:1px solid var(--ink);border-right:0;border-radius:var(--r-card) 0 0 0}
.search404 input:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.search404 button{font:inherit;font-size:14px;padding:10px 18px;border:1px solid var(--ink);border-radius:0 var(--r-card) var(--r-card) 0;background:var(--ink);color:var(--paper);cursor:pointer}
.search404 button:hover{background:var(--accent);border-color:var(--accent)}
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
/* 兜底隐藏 Netlify 注入的 HUD 浮层；真正的关闭需在 Netlify 后台关 Post processing HUD */
#nl-badge-frame{display:none!important;position:static!important;width:0!important;height:0!important;pointer-events:none!important}
@media(max-width:640px){.wrap{padding:0 16px}.top .wrap{padding:8px 16px}article{padding:22px 18px 26px}.related,.idx-list{grid-template-columns:1fr}.brand{font-size:13px}.brand .mark{width:20px;height:20px}}
/* 手机统一：与首页同为「品牌 + 动作 / 导航」两行，不再叠一条站点页面条 */
@media(max-width:600px){.site-nav{display:none}.top .wrap{min-height:0;padding:9px 0;gap:8px 10px}.top nav{order:3;flex:1 1 100%;justify-content:flex-start;gap:0;overflow-x:auto;scrollbar-width:none}.top nav::-webkit-scrollbar{display:none}.top nav a{padding:7px 8px;font-size:12.5px;white-space:nowrap}.top .top-actions{margin-left:auto;gap:8px}.sponsor-wrap{position:static}.sponsor-pop{left:8px;right:8px;top:calc(100% + 6px);width:auto}.sponsor-pop::before{display:none}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation-duration:.001s!important}html{scroll-behavior:auto}}
@media(prefers-reduced-transparency:reduce){.top{backdrop-filter:none;-webkit-backdrop-filter:none;background:var(--paper)}.sponsor-pop{backdrop-filter:none;-webkit-backdrop-filter:none}}
@media(prefers-contrast:more){:root{--line:rgba(27,33,28,.34);--line-2:rgba(27,33,28,.2);--ring:rgba(27,33,28,.42);--ink-2:#252B24;--ink-3:#333A32;--ink-4:#3E453D}[data-theme="dark"]{--line:rgba(231,236,228,.34);--line-2:rgba(231,236,228,.2);--ring:rgba(231,236,228,.42);--ink-2:#F1F4EE;--ink-3:#DCE2D7;--ink-4:#CFD6C9}}
@media(forced-colors:active){.cat-card,.related a,.btn,.copy-btn,.badge,.data-strip{border:1px solid CanvasText}:where(a,button,input,select,summary,[tabindex]):focus-visible{outline:2px solid Highlight;outline-offset:2px}}
/* ---- 指南页 / 分类页（与首页同款纸面风格，静态页无脚本依赖） ---- */
.doc-head{margin:8px 0 18px}
.doc-head .kicker,.guide .kicker{font-family:var(--mono);font-size:11px;font-weight:500;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-4)}
.doc-head h1{margin:8px 0 6px;font-size:var(--fs-2);color:var(--ink)}
.doc-head .doc-sub{font-size:16px;line-height:1.8;color:var(--ink-2);margin:0;max-width:68ch;max-width:40ic}
.guide{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-control);box-shadow:var(--shadow-soft);padding:30px 34px;margin-bottom:22px}
.guide h2{font-size:var(--fs-3);letter-spacing:-.01em;margin:12px 0 20px;color:var(--ink)}
.guide h1.guide-title{font-family:var(--display);font-size:var(--fs-3);font-weight:800;letter-spacing:-.01em;margin:0 0 20px;color:var(--ink)}
@media(min-width:901px){.guide{max-width:880px}}
.guide p{font-size:15px;line-height:1.95;color:var(--ink-2);margin:0 0 18px;max-width:68ch;max-width:40ic}
.guide p:last-child{margin-bottom:0}
.guide strong{color:var(--ink);font-weight:600;background:color-mix(in srgb,var(--accent) 20%,transparent);border-radius:var(--r-card);padding:1px 5px}
.guide ul{margin:0 0 20px;padding:0;list-style:none}
.guide ul li{position:relative;padding-left:18px;font-size:15px;line-height:1.95;color:var(--ink-2);margin:0 0 12px;max-width:68ch;max-width:40ic}
.guide ul li::before{content:"";position:absolute;left:3px;top:.78em;width:6px;height:6px;background:var(--accent);border-radius:1px;transform:rotate(45deg)}
.guide code{font-family:var(--mono);font-size:.88em;background:color-mix(in srgb,var(--ink) 7%,transparent);border:1px solid var(--line);border-radius:var(--r-card);padding:1px 5px}
a.gl{font-family:var(--mono);font-size:.92em;color:var(--accent);text-decoration:none;border-bottom:1px dashed color-mix(in srgb,var(--accent) 55%,transparent);padding:0 1px}
a.gl:hover{background:color-mix(in srgb,var(--accent) 14%,transparent);border-bottom-style:solid}
.guide.faq details{border:1px solid var(--line);border-radius:var(--r-control);margin:0 0 14px;background:color-mix(in srgb,var(--ink) 3%,transparent);max-width:none}
.guide.faq details:last-child{margin-bottom:0}
.guide.faq summary{cursor:pointer;list-style:none;padding:12px 16px;font-size:14px;font-weight:600;color:var(--ink)}
.guide.faq summary::-webkit-details-marker{display:none}
.guide.faq summary::before{content:"+";font-family:var(--mono);color:var(--ink-3);margin-right:10px}
.guide.faq details[open] summary::before{content:"–"}
.guide.faq details p{padding:0 16px 16px;margin:0;font-size:14px;line-height:1.9;color:var(--ink-2)}
.guide-nav{display:flex;flex-wrap:nowrap;gap:8px;margin:0 0 26px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.guide-nav::-webkit-scrollbar{display:none}
.guide-nav a,.cat-nav a{font-size:13px;color:var(--ink-2);text-decoration:none;border:1px solid var(--line);border-radius:var(--r-control);padding:6px 11px;min-height:var(--ctl-h);display:inline-flex;align-items:center;background:var(--surface);white-space:nowrap}
.guide-nav a:hover,.cat-nav a:hover{border-color:var(--accent);color:var(--accent)}
/* 分类切换条：与首页筛选带同一族。窄屏保持换行（一行横滑会把后半截分类藏起来，
   页头高度由 .doc-head/.cat-cards 的外边距控制，不靠压缩这里） */
.cat-nav{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 0}
@media(max-width:640px){.cat-nav{gap:6px}.cat-nav a{padding:5px 9px}}
@media(max-width:600px){.guide{padding:20px 18px}.guide h2,.guide h1.guide-title{font-size:19px}.guide-nav,.cat-nav{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 28px),transparent)}.theme-btn,.sponsor-btn,.top nav a,.guide-nav a,.cat-nav a{min-height:44px}}
/* 开源替代建议 */
.alt-note{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:16px 0;padding:12px 14px;border:1px dashed color-mix(in srgb,var(--accent) 45%,transparent);border-radius:var(--r-control);background:color-mix(in srgb,var(--accent) 5%,transparent);font-size:13px}
.alt-note .alt-kicker{font-family:var(--mono);font-size:11px;color:var(--ink-3)}
.alt-note a{font-weight:600;color:var(--accent);text-decoration:none;border-bottom:1px solid var(--accent)}
.alt-note .alt-hint{color:var(--ink-4);font-size:11px}
/* ---- Web Interface Guidelines：触控/排版细节（与首页一致） ---- */
button,a,input,select,summary{touch-action:manipulation}
h1,h2,h3,h4{text-wrap:balance}
.data-strip,.stars,.cmp-table td,.cmp-table th{font-variant-numeric:tabular-nums}
/* 按压反馈：与首页同一套，按下时落回纸面 */
.cat-card:active,.related a:active{transform:translate(0,0);box-shadow:none}
.btn:active,.copy-btn:active,.theme-btn:active,.sponsor-btn:active,.guide-nav a:active,.cat-nav a:active,.dl-btn:active{transform:translate(1px,1px);box-shadow:none}
/* 正文行长：与首页同一口径 —— CJK 一行 36 个汉字最好读（1ic = 一个汉字宽），拉丁环境退到 62ch。
   放在样式表末尾，前面的 max-width:none 压不掉它；列表型网格（同类工具、索引）不套行长。 */
.lede,.doc-sub,article section>p,article .features,article .guide.faq details p{max-width:62ch;max-width:36ic}
'@
# 生成页共享样式里的字体 URL 也带指纹（与 site.css 同一套字体，避免浏览器缓存旧版）
foreach($u in @('/fonts/archivo-latin-var.woff2','/fonts/jetbrains-mono-latin-var.woff2','/fonts/noto-sc-display-900.woff2')){
  $v=Get-ShortHash (Join-Path $root ($u.TrimStart('/') -replace '/','\'))
  $css=[regex]::Replace($css,[regex]::Escape($u)+'(\?v=[0-9a-z]+)?',($u+'?v='+$v))
}
WriteUtf8 (Join-Path $root 'assets\tools.css') $css
$cssVer=Get-ShortHash (Join-Path $root 'assets\tools.css')
$themeVer=Get-ShortHash (Join-Path $root 'assets\theme.js')
$staticVer=Get-ShortHash (Join-Path $root 'assets\static.js')
# 页头收款码图片的指纹：换图后必须跟着变，否则生成页会一直引用旧 URL（SW 缓存优先）
$qrWAvifVer=Get-ShortHash (Join-Path $root 'assets\qr-wechat.avif')
$qrWWebpVer=Get-ShortHash (Join-Path $root 'assets\qr-wechat.webp')
$qrAAvifVer=Get-ShortHash (Join-Path $root 'assets\qr-alipay.avif')
$qrAWebpVer=Get-ShortHash (Join-Path $root 'assets\qr-alipay.webp')
# 变现模块的指纹：生成页也必须带 ?v=，否则 sw.js 预缓存（带指纹 URL）命不中，还会存两份
$mzCssVer=Get-ShortHash (Join-Path $root 'assets\monetize.css')
$mzJsVer=Get-ShortHash (Join-Path $root 'assets\monetize.js')
$sponVer=Get-ShortHash (Join-Path $root 'data\sponsors.js')
$affVer=Get-ShortHash (Join-Path $root 'data\affiliates.js')

# 统一的站点页面导航条（与首页一致）；$cur 标记当前页
function SiteNav([string]$cur){
  $a=''; $names=[ordered]@{'all'='全部工具索引';'cat'='分类浏览';'guide'='使用指南'}
  $href=@{'all'='/all-tools.html';'cat'='/categories/dev.html';'guide'='/guides/index.html'}
  foreach($k in $names.Keys){
    $curAttr=if($k -eq $cur){' aria-current="page"'}else{''}
    $a+='<a href="'+$href[$k]+'"'+$curAttr+'>'+$names[$k]+'</a>'+"`n    "
  }
  return @"
<nav class="site-nav" aria-label="站点页面">
  <div class="wrap">
    <span class="site-nav-label">站点页面</span>
    $a<span class="site-nav-sep" aria-hidden="true">·</span>
    <a href="/tools/vs-code.html">工具页示例</a>
  </div>
</nav>
"@
}
# 统一页尾（与首页一致）
$COMMON_FOOTER=@"
<footer>
  <div class="wrap foot-in">
    <div>GitHub 开源软件精选热榜 · 精选为人工整理，热榜为 GitHub 实时数据。<br>想收录某个软件？<a href="mailto:myq13263221790@qq.com">写邮件告诉我</a>，我帮你加进去。</div>
    <div><a href="/all-tools.html">全部工具索引</a> &nbsp;·&nbsp; <a href="/guides/">使用指南</a> &nbsp;·&nbsp; <a href="/alternatives.html">开源替代</a> &nbsp;·&nbsp; <a href="/categories/dev.html">分类浏览</a> &nbsp;·&nbsp; <a href="/sponsor.html">赞助与合作</a> &nbsp;·&nbsp; <a href="https://github.com" target="_blank" rel="noopener noreferrer">GitHub ↗</a> &nbsp;·&nbsp; <a href="#top">回到顶部</a></div>
  </div>
  <div class="wrap note">说明：「精选」条目的主语言 / 许可证取自各项目仓库，仅供参考；「实时热榜」星标数为抓取时刻的实时数据，分类由关键词自动推断，个别可能不准。本站仅做数据整理与介绍，所有软件版权归原仓库作者所有。© 2026 GitHub 开源软件精选热榜</div>
</footer>
<script src="/data/sponsors.js?v=$sponVer"></script>
<script src="/data/affiliates.js?v=$affVer"></script>
<script src="/assets/monetize.js?v=$mzJsVer"></script>
"@

# ---------- 内容日期口径（工具页可见「更新」/ JSON-LD dateModified / sitemap lastmod 共用同一个值）----------
# 只认「内容来源文件」最后一次 Git 提交的日期，不用文件 mtime：Git 检出会把 mtime 刷成检出当天，
# 用 mtime 会让 500 个工具页标着没发生过的更新日，还会和 sitemap 里同一条 URL 的 lastmod 对不上
# （2026-11-30 线上实测：页面写 11-30、sitemap 写 11-28）。需要完整历史，见 build-static.yml 的 fetch-depth: 0。
$gitExe=$null
$gitCmd=Get-Command git -ErrorAction SilentlyContinue
if($gitCmd){ $gitExe=$gitCmd.Source }
elseif(Test-Path 'C:\Program Files\Git\cmd\git.exe'){ $gitExe='C:\Program Files\Git\cmd\git.exe' }
function Get-ContentDate([string]$rel){
  if($gitExe){
    $d=& $gitExe -C $root log -1 --format=%cs -- $rel 2>$null
    if($LASTEXITCODE -eq 0 -and "$d" -match '^\d{4}-\d{2}-\d{2}$'){ return "$d" }
  }
  return (Get-Item (Join-Path $root $rel)).LastWriteTimeUtc.ToString('yyyy-MM-dd')
}
# 拆分文件是构建产物（git 不跟踪，mtime 不可靠），内容日期口径仍取源文件 data/tools-data.js
$dataDate=Get-ContentDate 'data/tools-data.js'
$altDate=Get-ContentDate 'data/alternatives.js'
$indexDate=Get-ContentDate 'index.html'
$toolDate=if($altDate -gt $dataDate){$altDate}else{$dataDate}
$starDate=Get-ContentDate 'data/stars.js'
if($starDate -gt $toolDate){$toolDate=$starDate}

# ---------- tool pages ----------
foreach($d in $all){
  $cat=$CATS[$d.cat]; if(-not $cat){$cat=@{label='其他'}}
  $closed=([string]$d.lic -eq 'Proprietary')
  $hasRepo=-not [string]::IsNullOrWhiteSpace([string]$d.repo)
  # GitHub 相关 UI（git clone 行 / GitHub Releases / GitHub 仓库按钮 / schema sameAs）的可用性判定：
  # 有 repo + 不是闭源对照 + 写成 owner/name + 未被核实为 404。
  # 实测踩过的坑：63 个闭源对照条目带着 adobe/photoshop、figma/figma、canva/canva 这类编造的仓库，
  # 生成页此前照样输出「git clone https://github.com/adobe/photoshop.git」和 GitHub Releases 死链；
  # 另有 11 个条目的 repo 是裸名（make、gdb、replicate、openrouter…），拼出来指向 github.com/make 这类用户主页。
  $repoForm=([string]$d.repo -match '^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$')
  $ghUsable=$hasRepo -and (-not $closed) -and $repoForm
  $gh=if($hasRepo){'https://github.com/'+$d.repo}else{''}
  $starCount=0
  # 闭源对照条目不显示星标：它们的 repo 只是标本图标的 owner 线索，即便 GitHub 上真有个同名仓库
  # （实测 atlassian/jira、linear/linear、loom/loom 都有），那个仓库也不是这个产品，星标是假的。
  if($hasRepo -and (-not $closed) -and $starsMap.ContainsKey([string]$d.repo)){$starCount=[int]$starsMap[[string]$d.repo]}
  # 口径见 Format-StarCount：与前端 fmtStars 同一整数算法；快照未覆盖则留空，不写「★ 0」
  $starText=Format-StarCount $starCount
  $rel=$null
  if($hasRepo -and $repoByFullName.ContainsKey([string]$d.repo.ToLowerInvariant())){$rel=$repoByFullName[[string]$d.repo.ToLowerInvariant()]}
  # repo 为空的条目（上游不在 GitHub：nftables、valgrind、ethtool…）按名字联接 REPOS_DL 里的同一行，
  # 否则它那条核对过的 install 永远进不了页面。按名字联必须两边都空 repo，避免张冠李戴。
  elseif((-not $hasRepo) -and $repoByName.ContainsKey([string]$d.name)){$rel=$repoByName[[string]$d.name]}
  $version=if($rel -and $rel.tag){[string]$rel.tag}else{''}
  $pageDate=$toolDate   # 与 sitemap 中这条 URL 的 lastmod 同一个来源，不再用文件 mtime
  $canon=$d._canon
  $desc=[string]$d.desc
  if(-not $desc){$desc=[string]$d.intro}
  $metaDesc=$desc
  if($metaDesc.Length -gt 150){$metaDesc=$metaDesc.Substring(0,148)+'…'}
  $title="$($d.name) · $($cat.label) · GitHub 开源软件精选热榜"

  $featureLis=''
  if($d.features){foreach($f in $d.features){$featureLis+='<li>'+ (Esc $f) +'</li>'}}
  $tagHtml=''
  if($d.tags){foreach($t in $d.tags){$tagHtml+='<span class="tag">'+(Esc $t)+'</span>'}}

  $sameAs=New-Object System.Collections.ArrayList
  if($ghUsable){[void]$sameAs.Add($gh)}
  if($d.official){[void]$sameAs.Add([string]$d.official)}
  $ld=@{'@context'='https://schema.org';'@type'='SoftwareApplication';name=$d.name;description=$metaDesc;applicationCategory=$cat.label;operatingSystem='Windows, macOS, Linux, Web';url=$canon;sameAs=$sameAs.ToArray()}
  if($d.lang){$ld['programmingLanguage']=$d.lang}
  if($d.lic -and -not $closed -and $d.lic -match '^[A-Za-z][A-Za-z0-9.-]+$'){$ld['license']='https://spdx.org/licenses/'+$d.lic+'.html'}
  # 只加可核验的版本与日期；不编造评分，因此不加 aggregateRating
  if($version){$ld['softwareVersion']=$version}
  $ld['dateModified']=$pageDate
  $crumb=@{'@context'='https://schema.org';'@type'='BreadcrumbList';itemListElement=@(
    @{'@type'='ListItem';position=1;name='首页';item='https://kaibang.net/'},
    @{'@type'='ListItem';position=2;name='全部工具';item='https://kaibang.net/all-tools.html'},
    @{'@type'='ListItem';position=3;name=$cat.label;item='https://kaibang.net/categories/'+$d.cat+'.html'},
    @{'@type'='ListItem';position=4;name=$d.name;item=$canon}
  )}

  $actions=''
  if(-not $ghUsable){
    if($d.official){$actions+='<a class="btn primary" href="'+(Esc $d.official)+'" target="_blank" rel="noopener noreferrer">访问官方网站 ↗</a>'}
  }else{
    $actions+='<a class="btn primary" href="'+(Esc $gh)+'" target="_blank" rel="noopener noreferrer">GitHub 仓库 ↗</a>'
    if($d.official -and ([string]$d.official -ne $gh)){$actions+='<a class="btn" href="'+(Esc $d.official)+'" target="_blank" rel="noopener noreferrer">官方网站 ↗</a>'}
  }
  $actions+='<a class="btn" href="/#tool='+(Url $d._slug)+'">在首页查看详情</a>'

  # 数据条：构建期已有星标快照、版本、许可证与数据日期，运行期零请求
  # 先取值再转义：直接写 (Esc [string]$d.lang) 会被 PowerShell 当成 "[string]$d" 再拼 ".lang"，
  # 把整个条目对象渲染进页面（实测 500 页全中招）
  $langText=[string]$d.lang
  $starChip=if($starText){'<span class="stars">★ '+(Esc $starText)+'</span>'}else{''}
  $strip='<div class="data-strip">'+$starChip+'<span>'+(Esc $langText)+'</span><span>'+(Esc $(if($closed){'闭源对照'}else{$d.lic}))+'</span>'
  if($version){$strip+='<span>版本 '+(Esc $version)+'</span>'}
  $strip+='<span>更新 '+$pageDate+'</span></div>'

  # 下载区：安装命令优先用 REPOS_DL 里核对过的 install，没有再按 repo 现拼一条。
  # 闭源对照条目一律不给命令（实测它们带着 adobe/photoshop 这类编造仓库，上一版生成页在发假 clone）。
  # 镜像线路与 GitHub Releases 只在仓库地址可用时出现：上游不在 GitHub 的（Make 走 savannah、GDB 走 sourceware）
  # 只留命令本身，不套 gh-proxy，也不链 GitHub Releases。
  $dlZone=''
  $cmd=''
  if(-not $closed){
    if($rel -and -not [string]::IsNullOrWhiteSpace([string]$rel.install)){$cmd=[string]$rel.install}
    elseif($ghUsable){$cmd='git clone https://github.com/'+$d.repo+'.git'}
  }
  if($cmd){
    $dlZone='<section class="dl-zone"><h2>下载与安装</h2>'
    $dlZone+='<div class="dl-cmd"><code translate="no">'+(Esc $cmd)+'</code><button class="copy-btn" type="button" data-copy="'+(Esc $cmd)+'">复制</button></div>'
    if($ghUsable -and $rel -and $rel.assets -and @($rel.assets).Count -gt 0){
      $dlZone+='<div class="dl-assets">'
      foreach($a in (@($rel.assets)|Select-Object -First 3)){
        # repos.js 不逐条存资产 URL（680 条全是 <repo>/releases/download/<tag>/<n>，光这项占 67KB）。
        # 与 assets/repos.js 末尾给前端做的展开同一规则，这里按 repo+tag+文件名重建。
        $au=[string]$a.u
        if(-not $au -and [string]$a.n -and [string]$rel.repo -and [string]$rel.tag){
          $au='https://github.com/'+[string]$rel.repo+'/releases/download/'+[string]$rel.tag+'/'+[string]$a.n
        }
        if(-not $au){ continue }   # 拼不出真地址就不发镜像链接，不发 https://gh-proxy.com/ 这种空路径
        $assetName=[string]$a.n
        $dlZone+='<div class="dl-asset"><span>'+(Esc $assetName)+'</span>'
        $dlZone+='<a class="btn" href="https://gh-proxy.com/'+(Esc $au)+'" target="_blank" rel="noopener noreferrer">镜像线路1</a>'
        $dlZone+='<a class="btn" href="https://ghfast.top/'+(Esc $au)+'" target="_blank" rel="noopener noreferrer">镜像线路2</a></div>'
      }
      $dlZone+='</div>'
    }
    if($ghUsable){$dlZone+='<div class="dl-links"><a class="btn primary" href="'+(Esc $gh)+'/releases" target="_blank" rel="noopener noreferrer">GitHub Releases ↗</a></div>'}
    $dlZone+='</section>'
  }

  # 每类 4 条常见问题：事实取自本条目数据，不编造
  # 注意：PowerShell 里 $name+' 是什么？',$desc 会先做数组拼接再当字符串，
  # 结果是问题+答案挤进 summary、<p> 为空。必须把拼接项各自括起来。
  $a2=[string]$d.intro; if(-not $a2){$a2=$desc}; if($a2.Length -gt 180){$a2=$a2.Substring(0,178)+'…'}
  $a3=if($closed){'这是闭源商业软件，收录用于和开源方案对照，版权归原作者所有。'}elseif($ghUsable){'是，采用 '+$d.lic+' 许可证，源码在 GitHub 仓库。'}else{'是，采用 '+$d.lic+' 许可证，源码在项目自己的仓库维护。'}
  $hasMirror=$ghUsable -and $rel -and $rel.assets -and @($rel.assets).Count -gt 0
  $installTip=if($hasMirror){
    '从下方「下载与安装」区选择镜像线路，或前往 GitHub Releases 获取对应平台的安装包；命令行工具可复制 git clone 地址。'
  }elseif($ghUsable){
    '前往 GitHub Releases 获取对应平台的安装包；命令行工具可复制下方的 git clone 地址。'
  }elseif($cmd){
    '可复制下方「下载与安装」里的命令从上游仓库取源码；预编译安装包请到项目官方网站下载。'
  }else{
    '访问项目官方网站获取安装包与使用文档。'
  }
  $faq='<section class="faq"><h2>常见问题</h2>'
  foreach($pair in @(
    @(($d.name+' 是什么？'),$desc),
    @(('谁适合用 '+$d.name+'？'),$a2),
    @(($d.name+' 是开源的吗？'),$a3),
    @(('怎么安装 '+$d.name+'？'),$installTip)
  )){
    $faq+='<details><summary>'+(Esc $pair[0])+'</summary><p>'+(Esc $pair[1])+'</p></details>'
  }
  $faq+='</section>'

  $closedNote=''
  if($closed){$closedNote='<p class="note">这是闭源商业软件，收录用于和开源方案对照；GitHub 仓库字段只作分类索引，不代表源代码公开。版权归原作者所有。</p>'}
  $altNote=''
  $altName=$ALT[[string]$d.name]
  if($closed -and $altName -and $nameToSlugBuild.ContainsKey($altName)){
    $altSlug=$nameToSlugBuild[$altName]
    # 已经给这条做了整页对比的，再给一个直达入口（内链最强的位置就是它自己的档案页）
    $cmpLink=''
    if($ALT_PAGES.Contains([string]$d._slug)){$cmpLink='<a href="/alternatives/'+(Url $d._slug)+'.html">看对比页 ↗</a>'}
    $altNote='<div class="alt-note"><span class="alt-kicker">开源替代建议</span><a href="/tools/'+(Url $altSlug)+'.html">'+(Esc $altName)+' ↗</a>'+$cmpLink+'<span class="alt-hint">人工整理的主观建议，不一定一一对应</span></div>'
  }

  $related=''
  $same=@($all|Where-Object{$_.cat -eq $d.cat -and $_.name -ne $d.name}|Select-Object -First 6)
  foreach($r in $same){
    $related+='<li><a href="/tools/'+(Url $r._slug)+'.html">'+(Esc $r.name)+'<small>'+(Esc $r.desc)+'</small></a></li>'
  }

  $html=@"
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script src="/assets/theme.js?v=$themeVer"></script>
<link rel="stylesheet" href="/assets/monetize.css?v=$mzCssVer">
<script src="/assets/static.js?v=$staticVer"></script>
<title>$(Esc $title)</title>
<meta name="description" content="$(Esc $metaDesc)">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="$(Esc $canon)">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/tools.css?v=$cssVer">
<meta property="og:type" content="article">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GitHub 开源软件精选热榜">
<meta property="og:url" content="$(Esc $canon)">
<meta property="og:title" content="$(Esc $title)">
<meta property="og:description" content="$(Esc $metaDesc)">
<meta property="og:image" content="https://kaibang.net/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#EDEFE9" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#101511" media="(prefers-color-scheme: dark)">
<script type="application/ld+json">$(J $ld)</script>
<script type="application/ld+json">$(J $crumb)</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="/" translate="no"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="4" y="5" width="3.5" height="14" fill="var(--accent)"/><path d="M11 10.5h6M11 15h4" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/></svg>GitHub 开源软件精选热榜</a><nav><a href="/">首页</a><a href="/all-tools.html">全部工具</a><a href="/guides/">指南</a></nav><div class="top-actions"><details class="sponsor-wrap"><summary class="sponsor-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.3 2 4.5 5.5 4.5c2 0 3.3 1.1 4.5 2.7C11.2 5.6 12.5 4.5 14.5 4.5 18 4.5 19.6 8.3 22 11.8 19.5 16.4 12 21 12 21Z"/></svg>赞助支持</summary><div class="sponsor-pop"><div class="sp-kicker">SPONSOR · 赞助支持</div><h3>扫码请我喝杯咖啡</h3><p>金额随意，哪怕一块钱，都是鼓励我继续做下去的理由。扫码直接支付，不经过任何平台。</p><div class="qr-grid"><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-wechat.avif?v=$qrWAvifVer"><img src="/assets/qr-wechat.webp?v=$qrWWebpVer" alt="微信支付收款码" width="1200" height="1271" loading="lazy" decoding="async"></picture><span>微信支付</span></div><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-alipay.avif?v=$qrAAvifVer"><img src="/assets/qr-alipay.webp?v=$qrAWebpVer" alt="支付宝收款码" width="1200" height="1412" loading="lazy" decoding="async"></picture><span>支付宝</span></div></div></div></details><button class="theme-btn" id="themeBtn" type="button" aria-label="切换明暗主题"><svg id="themeIcon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg><span id="themeLabel">主题</span></button></div></div></header>
$(SiteNav '')
<main class="wrap">
<nav class="crumbs" aria-label="面包屑"><a href="/">首页</a> / <a href="/all-tools.html">全部工具</a> / <a href="/categories/$(Esc $d.cat).html">$(Esc $cat.label)</a> / <span>$(Esc $d.name)</span></nav>
<article>
  <div class="meta"><span>NO. $($d._num.ToString('000'))</span><span class="badge">$(Esc $cat.label)</span><span>$(Esc $d.lang)</span><span>$(Esc $(if($closed){'闭源对照'}else{$d.lic}))</span></div>
  <h1>$(Esc $d.name)</h1>
  $strip
  <p class="lede">$(Esc $desc)</p>
  $dlZone
  <section><h2>介绍</h2><p>$(Esc $(if($d.intro){$d.intro}else{$desc}))</p></section>
  <section><h2>功能特点</h2><ul class="features">$featureLis</ul></section>
  <section><h2>标签</h2><div class="tags">$tagHtml</div></section>
  <div class="links">$actions</div>
  $faq
  $altNote
  $closedNote
</article>
<section><h2>同类工具</h2><ul class="related">$related</ul></section>
</main>
$COMMON_FOOTER
</body>
</html>
"@
  WriteUtf8 (Join-Path $root ('tools\'+$d._slug+'.html')) $html
}

# ---------- 开源替代对比页（/alternatives/*.html）+ 总表 /alternatives.html ----------
# 判据见运维速查第六节 11-30 17:55 条：中文 SERP 里「XX 开源替代 / 免费替代 XX」有真实竞争，
# 而工具档案页形态打不过下载站，所以拿 data/alternatives.js 现成映射做整页对比。
# 内容纪律：只写数据源里已有的字段（许可、语言、分类、功能清单、官网、仓库、星标）。
# 「换过去之前先确认」一节全是条件句 —— 不声明某个产品一定支持或不支持什么，
# 那是读者要自己核对的事，页面替他列出核对清单，不替他下结论。
$altDir=Join-Path $root 'alternatives'
if(-not (Test-Path -LiteralPath $altDir)){ New-Item -ItemType Directory -Path $altDir | Out-Null }
# 页头直接取刚生成的工具页里那一段，保证导航 / 赞助弹窗 / 主题按钮与全站逐字节一致，
# 避免在这里再抄一份超长字面量（抄过的一次就漏过 ?v= 指纹）
$sampleText=[IO.File]::ReadAllText((Join-Path $root ('tools\'+$all[0]._slug+'.html')),[Text.Encoding]::UTF8)
$TOP_HEADER=[regex]::Match($sampleText,'(?s)<header class="top">.*?</header>').Value
if(-not $TOP_HEADER){ throw '对比页取不到页头：tools/ 生成页里没找到 <header class="top">' }
$toolByName=@{}
foreach($d in $all){$toolByName[[string]$d.name]=$d}
function AltRow([string]$label,[string]$cVal,[string]$oVal){
  return '<tr><th scope="row">'+(Esc $label)+'</th><td>'+$cVal+'</td><td>'+$oVal+'</td></tr>'
}
function Feats([object]$item){
  $li=''
  if($item.features){foreach($f in $item.features){$li+='<li>'+(Esc $f)+'</li>'}}
  return $li
}
$altSlugs=@()
foreach($cSlug in $ALT_PAGES.Keys){
  $cn=[string]$ALT_PAGES[$cSlug].closed
  $on=[string]$ALT_PAGES[$cSlug].open
  $c=$toolByName[$cn]; $o=$toolByName[$on]
  $catC=$CATS[$c.cat]; if(-not $catC){$catC=@{label='其他'}}
  $catO=$CATS[$o.cat]; if(-not $catO){$catO=@{label='其他'}}
  $oSlug=[string]$nameToSlugBuild[$on]
  $canon='https://kaibang.net/alternatives/'+(Url $cSlug)+'.html'
  $altSlugs+=$cSlug

  $oLic=[string]$o.lic
  $starTxt=''
  if($o.repo -and $starsMap.ContainsKey([string]$o.repo) -and [int]$starsMap[[string]$o.repo] -ge 100){$starTxt=Format-StarCount ([int]$starsMap[[string]$o.repo])}
  $rows=''
  $rows+=AltRow '收录类型' '闭源对照' '开源项目'
  $rows+=AltRow '许可证' '专有（Proprietary）' ((Esc $oLic)+'（免费使用）')
  $rows+=AltRow '主要语言' (Esc ([string]$c.lang)) (Esc ([string]$o.lang))
  $rows+=AltRow '分类' ('<a href="/categories/'+(Esc $c.cat)+'.html">'+(Esc $catC.label)+'</a>') ('<a href="/categories/'+(Esc $o.cat)+'.html">'+(Esc $catO.label)+'</a>')
  $rows+=AltRow '源代码' '不公开' $(if([string]$o.repo){'<a href="https://github.com/'+(Esc ([string]$o.repo))+'" target="_blank" rel="noopener noreferrer">GitHub ↗</a>'}else{'在项目自有仓库维护'})
  $rows+=AltRow '星标' '不计（仓库字段只作索引）' $(if($starTxt){'<span class="stars">★ '+(Esc $starTxt)+'</span>'}else{'星标快照未覆盖'})
  $rows+=AltRow '官网' $(if([string]$c.official){'<a href="'+(Esc ([string]$c.official))+'" target="_blank" rel="noopener noreferrer">'+(Esc $cn)+' ↗</a>'}else{'—'}) $(if([string]$o.official){'<a href="'+(Esc ([string]$o.official))+'" target="_blank" rel="noopener noreferrer">'+(Esc $on)+' ↗</a>'}else{'—'})
  $rows+=AltRow '站内档案页' ('<a href="/tools/'+(Url $cSlug)+'.html">'+(Esc $cn)+'</a>') ('<a href="/tools/'+(Url $oSlug)+'.html">'+(Esc $on)+'</a>')

  $metaDesc="$cn 的开源替代对比：站内对得上的是 $on（$($catO.label)，$oLic 许可）。列出两边许可、语言、功能清单，以及换过去之前要自己核对的几件事。"
  if($metaDesc.Length -gt 150){$metaDesc=$metaDesc.Substring(0,148)+'…'}
  $title="$cn 的开源替代 · $on 对比 · GitHub 开源软件精选热榜"
  $ld=@{'@context'='https://schema.org';'@type'='WebPage';name="$cn 的开源替代：$on";description=$metaDesc;url=$canon;inLanguage='zh-CN';dateModified=$toolDate}
  $crumb=@{'@context'='https://schema.org';'@type'='BreadcrumbList';itemListElement=@(
    @{'@type'='ListItem';position=1;name='首页';item='https://kaibang.net/'},
    @{'@type'='ListItem';position=2;name='开源替代总表';item='https://kaibang.net/alternatives.html'},
    @{'@type'='ListItem';position=3;name="$cn → $on";item=$canon}
  )}

  $check='<li>你现在依赖的功能，'+(Esc $on)+' 有没有对应能力 —— 拿上面两份功能清单逐条比，别只看名字像不像。</li>'
  $check+='<li>历史文件能不能直接打开：先拿副本试，确认格式不丢再整体迁移。</li>'
  $check+='<li>依赖的插件、模板、集成（尤其付费的那些）有没有替代路径，或者能不能用脚本顶上。</li>'
  $check+='<li>'+(Esc $cn)+' 这类产品多是云端多人协作；如果 '+$on+' 走本地优先或自托管，部署与运维成本要一并算进账。</li>'
  $check+='<li>团队里其他人的使用意愿与学习成本 —— 工具换了流程往往也要改。</li>'

  $faq='<section class="faq"><h2>常见问题</h2><details open><summary>'+(Esc $on)+' 能完全替代 '+$cn+' 吗？</summary><p>不一定，这取决于你用 '+$cn+' 的哪一部分。上面两张功能清单是按各自档案页列的，逐条比对自己常用的那几项，比看任何「完胜 / 吊打」的结论都靠谱。替代建议本身是人工整理的，属主观参考。</p></details>'
  $faq+='<details><summary>开源的是不是就完全免费？</summary><p>'+(Esc $on)+' 采用 '+(Esc $oLic)+' 许可，软件本身免费使用；自托管部署、域名、存储这类基础设施成本另算，如果用官方托管服务也可能收费，以项目官网为准。</p></details>'
  $faq+='<details><summary>为什么站内只给了这一个替代？</summary><p>这一条映射的是站内已有条目里最贴近的一个。同一个需求往往还有别的选择，可以在<a href="/categories/'+(Esc $o.cat)+'.html">'+(Esc $catO.label)+'</a>分类页和<a href="/all-tools.html">全部工具索引</a>里接着找。</p></details></section>'

  # 页尾互链：其余已出对比页的对照（内链要在一页生成时就确定，不能等下一轮）
  $altMore=''
  foreach($s2 in $ALT_PAGES.Keys){
    if([string]$s2 -eq [string]$cSlug){continue}
    $c2=[string]$ALT_PAGES[$s2].closed; $o2=[string]$ALT_PAGES[$s2].open
    $altMore+='<li><a href="/alternatives/'+(Url $s2)+'.html">'+(Esc $c2)+' → '+(Esc $o2)+'<small>'+(Esc ([string]$toolByName[$o2].desc))+'</small></a></li>'
  }

  $page=@"
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script src="/assets/theme.js?v=$themeVer"></script>
<script src="/assets/static.js?v=$staticVer"></script>
<title>$(Esc $title)</title>
<meta name="description" content="$(Esc $metaDesc)">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="$(Esc $canon)">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/tools.css?v=$cssVer">
<link rel="stylesheet" href="/assets/monetize.css?v=$mzCssVer">
<meta property="og:type" content="article">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GitHub 开源软件精选热榜">
<meta property="og:url" content="$(Esc $canon)">
<meta property="og:title" content="$(Esc $title)">
<meta property="og:description" content="$(Esc $metaDesc)">
<meta property="og:image" content="https://kaibang.net/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#EDEFE9" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#101511" media="(prefers-color-scheme: dark)">
<script type="application/ld+json">$(J $ld)</script>
<script type="application/ld+json">$(J $crumb)</script>
</head>
<body>
$TOP_HEADER
$(SiteNav '')
<main class="wrap">
<nav class="crumbs" aria-label="面包屑"><a href="/">首页</a> / <a href="/alternatives.html">开源替代总表</a> / <span>$(Esc $cn) → $(Esc $on)</span></nav>
<article>
  <div class="meta"><span class="badge">$(Esc $catO.label)</span><span>开源替代对比</span><span>更新 $toolDate</span></div>
  <h1>$(Esc $cn) 的开源替代：$(Esc $on)</h1>
  <p class="lede">$(Esc ([string]$c.desc)) 想换一个不受订阅与专有格式约束的方案，站内对得上的是 <a href="/tools/$(Url $oSlug).html">$(Esc $on)</a>：$(Esc ([string]$o.desc))</p>
  <section><h2>两者对比</h2>
    <table class="alt-table">
    <thead><tr><th scope="col">项目</th><th scope="col">$(Esc $cn)</th><th scope="col">$(Esc $on)</th></tr></thead>
    <tbody>$rows</tbody></table>
  </section>
  <section><h2>$(Esc $on) 能做什么</h2><ul class="features">$(Feats $o)</ul></section>
  <section><h2>$(Esc $cn) 现在给你什么</h2><ul class="features">$(Feats $c)</ul></section>
  <section><h2>换过去之前，先确认这几件事</h2><ul class="features">$check</ul></section>
  $faq
  <div class="links">
    <a class="btn primary" href="/tools/$(Url $oSlug).html">看 $(Esc $on) 的档案页</a>
    <a class="btn" href="/tools/$(Url $cSlug).html">看 $(Esc $cn) 的档案页</a>
    <a class="btn" href="/alternatives.html">全部开源替代对照</a>
  </div>
  <p class="note">替代建议为人工整理，属主观建议，不一定一一对应；功能与价格以各自官网为准。</p>
</article>
<section><h2>更多开源替代</h2><ul class="related">$altMore</ul></section>
</main>
$COMMON_FOOTER
</body>
</html>
"@
  WriteUtf8 (Join-Path $altDir ($cSlug+'.html')) $page
}

# ---------- 总表 /alternatives.html ----------
# 63 组映射全部列出（只给已出对比页的挂对比页链接），这样总表本身就是可被抓取的完整内容页，
# 以后补对比页只需要把名字加进 $ALT_PILOT，不用再动模板。
$hubDesc="共 "+$ALT.Count+" 组「闭源软件 → 站内开源替代」对照，按开源方案的分类整理，人工维护。已出整页对比的会标出对比页链接。"
$hubGroups=''
foreach($k in $CAT_ORDER){
  $pairs=@()
  foreach($cn in ($ALT.Keys|Sort-Object)){
    $on=[string]$ALT[$cn]
    if(-not $toolByName.ContainsKey($cn) -or -not $toolByName.ContainsKey($on)){continue}
    $o=$toolByName[$on]
    if([string]$o.cat -ne $k){continue}
    $cSlug=[string]$nameToSlugBuild[$cn]; $oSlug=[string]$nameToSlugBuild[$on]
    $cell='<a href="/tools/'+(Url $cSlug)+'.html">'+(Esc $cn)+'</a> → <a href="/tools/'+(Url $oSlug)+'.html">'+(Esc $on)+'</a>'
    if($ALT_PAGES.Contains($cSlug)){$cell+=' <a class="tag" href="/alternatives/'+(Url $cSlug)+'.html">对比页 ↗</a>'}
    $pairs+='<li>'+$cell+' <small>'+(Esc ([string]$o.desc))+'</small></li>'
  }
  if(-not $pairs){continue}
  $catLabel=[string]$CATS[$k].label
  $hubGroups+='<section class="idx-group" id="'+(Esc $k)+'"><h2>'+(Esc $catLabel)+'</h2><ul class="idx-list">'+$pairs+'</ul></section>'
}
$hubCanon='https://kaibang.net/alternatives.html'
$hubLd=@{'@context'='https://schema.org';'@type'='CollectionPage';name='开源替代对照总表';description=$hubDesc;url=$hubCanon;inLanguage='zh-CN';dateModified=$toolDate}
$hub=@"
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script src="/assets/theme.js?v=$themeVer"></script>
<script src="/assets/static.js?v=$staticVer"></script>
<title>开源替代对照总表 · $($ALT.Count) 组闭源到开源映射 · GitHub 开源软件精选热榜</title>
<meta name="description" content="$(Esc $hubDesc)">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="$(Esc $hubCanon)">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/tools.css?v=$cssVer">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GitHub 开源软件精选热榜">
<meta property="og:url" content="$(Esc $hubCanon)">
<meta property="og:title" content="开源替代对照总表 · $($ALT.Count) 组闭源到开源映射">
<meta property="og:description" content="$(Esc $hubDesc)">
<meta property="og:image" content="https://kaibang.net/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#EDEFE9" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#101511" media="(prefers-color-scheme: dark)">
<script type="application/ld+json">$(J $hubLd)</script>
</head>
<body>
$TOP_HEADER
<main class="wrap">
<div class="idx-head">
<nav class="crumbs" aria-label="面包屑"><a href="/">首页</a> / <span>开源替代总表</span></nav>
<h1>开源替代对照总表</h1>
<p class="lede">$(Esc $hubDesc) 替代建议属人工整理的主观建议，不一定一一对应；能不能真替，看各自对比页里的功能清单自己判断。</p>
</div>
$hubGroups
</main>
$COMMON_FOOTER
</body>
</html>
"@
WriteUtf8 (Join-Path $root 'alternatives.html') $hub


# ---------- all tools index ----------
$groups=''
foreach($k in $CAT_ORDER){
  $items=@($all|Where-Object{$_.cat -eq $k})
  if(-not $items.Count){continue}
  $lis=''
  foreach($d in $items){
    $lis+='<li><a href="/tools/'+(Url $d._slug)+'.html">'+(Esc $d.name)+'</a> <span>'+$d._num.ToString('000')+'</span><small>'+(Esc $d.desc)+'</small></li>'
  }
  $groups+="<section class=`"idx-group`" id=`"$k`"><h2><span class=`"cat-spine cat-spine--$k`" aria-hidden=`"true`"></span>$($CATS[$k].label) <span class=`"idx-count`">$($items.Count)</span></h2><ul class=`"idx-list`">$lis</ul></section>"
}
$allDesc="GitHub 开源软件精选热榜的完整索引：$($all.Count) 个人工精选工具，按开发、AI、设计、系统、效率、网络、媒体、自托管 8 大类整理，每个工具都有独立介绍页。"
$listItems=New-Object System.Collections.ArrayList
$n=0
foreach($d in $all){$n++;[void]$listItems.Add(@{'@type'='ListItem';position=$n;name=$d.name;url=$d._canon})}
$itemList=@{'@context'='https://schema.org';'@type'='CollectionPage';name='全部开源工具索引';description=$allDesc;url='https://kaibang.net/all-tools.html';isPartOf=@{'@type'='WebSite';name='GitHub 开源软件精选热榜';url='https://kaibang.net/'};mainEntity=@{'@type'='ItemList';numberOfItems=$all.Count;itemListElement=$listItems.ToArray()}}
$allHtml=@"
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script src="/assets/theme.js?v=$themeVer"></script>
<link rel="stylesheet" href="/assets/monetize.css?v=$mzCssVer">
<script src="/assets/static.js?v=$staticVer"></script>
<title>全部开源工具索引 · $($all.Count) 个精选 | GitHub 开源软件精选热榜</title>
<meta name="description" content="$(Esc $allDesc)">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="https://kaibang.net/all-tools.html">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/tools.css?v=$cssVer">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GitHub 开源软件精选热榜">
<meta property="og:url" content="https://kaibang.net/all-tools.html">
<meta property="og:title" content="全部开源工具索引 · $($all.Count) 个精选">
<meta property="og:description" content="$(Esc $allDesc)">
<meta property="og:image" content="https://kaibang.net/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">$(J $itemList)</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="/" translate="no"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="4" y="5" width="3.5" height="14" fill="var(--accent)"/><path d="M11 10.5h6M11 15h4" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/></svg>GitHub 开源软件精选热榜</a><nav><a href="/">首页</a><a href="/all-tools.html">全部工具</a><a href="/guides/">指南</a></nav><div class="top-actions"><details class="sponsor-wrap"><summary class="sponsor-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.3 2 4.5 5.5 4.5c2 0 3.3 1.1 4.5 2.7C11.2 5.6 12.5 4.5 14.5 4.5 18 4.5 19.6 8.3 22 11.8 19.5 16.4 12 21 12 21Z"/></svg>赞助支持</summary><div class="sponsor-pop"><div class="sp-kicker">SPONSOR · 赞助支持</div><h3>扫码请我喝杯咖啡</h3><p>金额随意，哪怕一块钱，都是鼓励我继续做下去的理由。扫码直接支付，不经过任何平台。</p><div class="qr-grid"><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-wechat.avif?v=$qrWAvifVer"><img src="/assets/qr-wechat.webp?v=$qrWWebpVer" alt="微信支付收款码" width="1200" height="1271" loading="lazy" decoding="async"></picture><span>微信支付</span></div><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-alipay.avif?v=$qrAAvifVer"><img src="/assets/qr-alipay.webp?v=$qrAWebpVer" alt="支付宝收款码" width="1200" height="1412" loading="lazy" decoding="async"></picture><span>支付宝</span></div></div></div></details><button class="theme-btn" id="themeBtn" type="button" aria-label="切换明暗主题"><svg id="themeIcon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg><span id="themeLabel">主题</span></button></div></div></header>
$(SiteNav '')
<main class="wrap">
<div class="idx-head">
<nav class="crumbs" aria-label="面包屑"><a href="/">首页</a> / <span>全部工具</span></nav>
<h1>全部开源工具索引</h1>
<p class="lede">$($all.Count) 个人工精选工具，按 8 大类整理。每个名称都链接到独立介绍页，包含详细介绍、功能特点、许可证与官方入口。</p>
</div>
$groups
</main>
$COMMON_FOOTER
</body>
</html>
"@
WriteUtf8 (Join-Path $root 'all-tools.html') $allHtml

# ---------- 分类页 /categories/<key>.html ----------
New-Item -ItemType Directory -Path (Join-Path $root 'categories') -Force | Out-Null
foreach($k in $CAT_ORDER){
  $items=@($all|Where-Object{$_.cat -eq $k})
  if(-not $items.Count){continue}
  $cat=$CATS[$k]
  $cards=''
  foreach($d in $items){
    $owner=($d.repo -split '/')[0]
    $icoPath=if($iconMap.ContainsKey($owner)){$iconMap[$owner]}else{''}
    if($icoPath){
      $ico='<img class="cat-ico" src="'+(Esc $icoPath)+'" alt="" width="34" height="34" loading="lazy" decoding="async">'
    }else{
      $initial=if($d.name){$d.name.Substring(0,1).ToUpperInvariant()}else{'?'}
      $ico='<span class="cat-ico">'+(Esc $initial)+'</span>'
    }
    $star=''
    # 闭源对照条目不显示星标，和工具页保持同一口径（同名 GitHub 仓库并不是这个产品）
    if(-not ([string]$d.lic -eq 'Proprietary') -and $starsMap.ContainsKey([string]$d.repo)){
      $sc=[int]$starsMap[[string]$d.repo]
      $sf=Format-StarCount $sc
      # 星标 <100 视为抓取失配坏值（如 Emacs ★3），整体省略——与闭源对照同口径的降级
      if($sf -and $sc -ge 100){$star='<span class="cat-card-star">★ '+$sf+'</span>'}
    }
    $cards+='<a class="cat-card" href="/tools/'+(Url $d._slug)+'.html" data-cat="'+$k+'">'+$ico+'<span class="cat-card-body"><span class="cat-card-head"><span class="cat-card-num">'+$d._num.ToString('000')+'</span><strong>'+(Esc $d.name)+'</strong>'+$star+'</span><span class="cat-card-desc">'+(Esc $d.desc)+'</span></span></a>'
  }
  $nav=''
  foreach($k2 in $CAT_ORDER){$nav+='<a href="/categories/'+$k2+'.html"' + $(if($k2 -eq $k){' aria-current="page" class="on"'}else{''}) + '>'+(Esc $CATS[$k2].label)+'</a>'}
  $canon='https://kaibang.net/categories/'+$k+'.html'
  $title=$cat.label+' · 开源工具（'+$items.Count+' 个） | GitHub 开源软件精选热榜'
  $metaDesc=$cat.label+'：'+$items.Count+' 个人工精选工具。'+$cat.desc+'每个工具都有独立介绍页，含功能特点、许可证与官方入口。'
  $listItems=New-Object System.Collections.ArrayList
  $n=0
  foreach($d in $items){$n++;[void]$listItems.Add(@{'@type'='ListItem';position=$n;name=$d.name;url=$d._canon})}
  $ld=@{'@context'='https://schema.org';'@type'='CollectionPage';name=$cat.label;description=$metaDesc;url=$canon;isPartOf=@{'@type'='WebSite';name='GitHub 开源软件精选热榜';url='https://kaibang.net/'};mainEntity=@{'@type'='ItemList';numberOfItems=$items.Count;itemListElement=$listItems.ToArray()}}
  $crumb=@{'@context'='https://schema.org';'@type'='BreadcrumbList';itemListElement=@(
    @{'@type'='ListItem';position=1;name='首页';item='https://kaibang.net/'},
    @{'@type'='ListItem';position=2;name='全部工具';item='https://kaibang.net/all-tools.html'},
    @{'@type'='ListItem';position=3;name=$cat.label;item=$canon}
  )}
  $html=@"
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script src="/assets/theme.js?v=$themeVer"></script>
<link rel="stylesheet" href="/assets/monetize.css?v=$mzCssVer">
<script src="/assets/static.js?v=$staticVer"></script>
<title>$(Esc $title)</title>
<meta name="description" content="$(Esc $metaDesc)">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="$(Esc $canon)">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/tools.css?v=$cssVer">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GitHub 开源软件精选热榜">
<meta property="og:url" content="$(Esc $canon)">
<meta property="og:title" content="$(Esc $title)">
<meta property="og:description" content="$(Esc $metaDesc)">
<meta property="og:image" content="https://kaibang.net/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">$(J $ld)</script>
<script type="application/ld+json">$(J $crumb)</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="/" translate="no"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="4" y="5" width="3.5" height="14" fill="var(--accent)"/><path d="M11 10.5h6M11 15h4" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/></svg>GitHub 开源软件精选热榜</a><nav><a href="/">首页</a><a href="/all-tools.html">全部工具</a><a href="/guides/">指南</a></nav><div class="top-actions"><details class="sponsor-wrap"><summary class="sponsor-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.3 2 4.5 5.5 4.5c2 0 3.3 1.1 4.5 2.7C11.2 5.6 12.5 4.5 14.5 4.5 18 4.5 19.6 8.3 22 11.8 19.5 16.4 12 21 12 21Z"/></svg>赞助支持</summary><div class="sponsor-pop"><div class="sp-kicker">SPONSOR · 赞助支持</div><h3>扫码请我喝杯咖啡</h3><p>金额随意，哪怕一块钱，都是鼓励我继续做下去的理由。扫码直接支付，不经过任何平台。</p><div class="qr-grid"><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-wechat.avif?v=$qrWAvifVer"><img src="/assets/qr-wechat.webp?v=$qrWWebpVer" alt="微信支付收款码" width="1200" height="1271" loading="lazy" decoding="async"></picture><span>微信支付</span></div><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-alipay.avif?v=$qrAAvifVer"><img src="/assets/qr-alipay.webp?v=$qrAWebpVer" alt="支付宝收款码" width="1200" height="1412" loading="lazy" decoding="async"></picture><span>支付宝</span></div></div></div></details><button class="theme-btn" id="themeBtn" type="button" aria-label="切换明暗主题"><svg id="themeIcon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg><span id="themeLabel">主题</span></button></div></div></header>
$(SiteNav '')
<main class="wrap">
<nav class="crumbs" aria-label="面包屑"><a href="/">首页</a> / <a href="/all-tools.html">全部工具</a> / <span>$(Esc $cat.label)</span></nav>
<div class="doc-head"><div class="kicker">分类 · $(Esc $k)</div><h1>$(Esc $cat.label)</h1><p class="doc-sub">$($items.Count) 个人工精选工具。$($cat.desc)每个名称都链接到独立介绍页。</p></div>
<nav class="cat-nav" aria-label="全部分类">$nav</nav>
<div class="cat-cards">$cards</div>
</main>
$COMMON_FOOTER
</body>
</html>
"@
  WriteUtf8 (Join-Path $root ('categories\'+$k+'.html')) $html
}

# ---------- 指南页 /guides/<id>.html ----------
New-Item -ItemType Directory -Path (Join-Path $root 'guides') -Force | Out-Null
# P3: guides 正文唯一来源迁到 templates/guides-source.part（首页只保留卡片目录，正文不再内嵌 index.html）
$guidesSource=Join-Path $root 'templates\guides-source.part'
if(-not (Test-Path -LiteralPath $guidesSource)){throw 'guides source template not found: templates/guides-source.part'}
$guidesBody=[IO.File]::ReadAllText($guidesSource,[Text.Encoding]::UTF8)
if($guidesBody.IndexOf('<section class="guides"') -lt 0){throw 'guides section not found in templates/guides-source.part'}
$articles=[regex]::Matches($guidesBody,'(?s)<article class="guide([^"]*)" id="(g\d+)">(.*?)</article>')
# 先构建全站指南导航（单篇页与索引页共用）
$guidesNav='<a href="/guides/">全部指南</a>'
foreach($a in $articles){
  $gid=$a.Groups[2].Value
  $gt=[regex]::Match($a.Groups[3].Value,'<h2>(.*?)</h2>').Groups[1].Value
  $guidesNav+='<a href="/guides/'+$gid+'.html">'+(Esc $gt)+'</a>'
}
$guidesList=''
foreach($a in $articles){
  $gid=$a.Groups[2].Value
  $titleM=[regex]::Match($a.Groups[3].Value,'<h2>(.*?)</h2>')
  $gTitle=$titleM.Groups[1].Value
  $articleHtml=(LinkGlChips $a.Value) -replace '\sid="g\d+"','' -replace '<h2>([\s\S]*?)</h2>','<h1 class="guide-title">$1</h1>'
  # 单篇页导航：当前篇标 aria-current="page"（共享 $guidesNav 构建时无当前上下文，这里逐篇重建）
  $navThis='<a href="/guides/">全部指南</a>'
  foreach($b in $articles){$bid=$b.Groups[2].Value;$bgt=[regex]::Match($b.Groups[3].Value,'<h2>(.*?)</h2>').Groups[1].Value;$battr=if($bid -eq $gid){' aria-current="page"'}else{''};$navThis+='<a href="/guides/'+$bid+'.html"'+$battr+'>'+(Esc $bgt)+'</a>'}
  $canon='https://kaibang.net/guides/'+$gid+'.html'
  $metaDesc='GitHub 开源软件精选热榜使用指南：'+$gTitle+'。'+$articles.Count+' 篇选型与使用指南之一，帮你在开源工具里做出选择。'
  $ld=@{'@context'='https://schema.org';'@type'='Article';headline=$gTitle;description=$metaDesc;url=$canon;inLanguage='zh-CN';isPartOf=@{'@type'='WebSite';name='GitHub 开源软件精选热榜';url='https://kaibang.net/'}}
  $crumb=@{'@context'='https://schema.org';'@type'='BreadcrumbList';itemListElement=@(
    @{'@type'='ListItem';position=1;name='首页';item='https://kaibang.net/'},
    @{'@type'='ListItem';position=2;name='指南';item='https://kaibang.net/guides/'},
    @{'@type'='ListItem';position=3;name=$gTitle;item=$canon}
  )}
  $html=@"
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script src="/assets/theme.js?v=$themeVer"></script>
<link rel="stylesheet" href="/assets/monetize.css?v=$mzCssVer">
<script src="/assets/static.js?v=$staticVer"></script>
<title>$(Esc $gTitle) · 指南 | GitHub 开源软件精选热榜</title>
<meta name="description" content="$(Esc $metaDesc)">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="$(Esc $canon)">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/tools.css?v=$cssVer">
<meta property="og:type" content="article">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GitHub 开源软件精选热榜">
<meta property="og:url" content="$(Esc $canon)">
<meta property="og:title" content="$(Esc $gTitle) · 指南">
<meta property="og:description" content="$(Esc $metaDesc)">
<meta property="og:image" content="https://kaibang.net/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">$(J $ld)</script>
<script type="application/ld+json">$(J $crumb)</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="/" translate="no"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="4" y="5" width="3.5" height="14" fill="var(--accent)"/><path d="M11 10.5h6M11 15h4" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/></svg>GitHub 开源软件精选热榜</a><nav><a href="/">首页</a><a href="/all-tools.html">全部工具</a><a href="/guides/">指南</a></nav><div class="top-actions"><details class="sponsor-wrap"><summary class="sponsor-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.3 2 4.5 5.5 4.5c2 0 3.3 1.1 4.5 2.7C11.2 5.6 12.5 4.5 14.5 4.5 18 4.5 19.6 8.3 22 11.8 19.5 16.4 12 21 12 21Z"/></svg>赞助支持</summary><div class="sponsor-pop"><div class="sp-kicker">SPONSOR · 赞助支持</div><h3>扫码请我喝杯咖啡</h3><p>金额随意，哪怕一块钱，都是鼓励我继续做下去的理由。扫码直接支付，不经过任何平台。</p><div class="qr-grid"><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-wechat.avif?v=$qrWAvifVer"><img src="/assets/qr-wechat.webp?v=$qrWWebpVer" alt="微信支付收款码" width="1200" height="1271" loading="lazy" decoding="async"></picture><span>微信支付</span></div><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-alipay.avif?v=$qrAAvifVer"><img src="/assets/qr-alipay.webp?v=$qrAWebpVer" alt="支付宝收款码" width="1200" height="1412" loading="lazy" decoding="async"></picture><span>支付宝</span></div></div></div></details><button class="theme-btn" id="themeBtn" type="button" aria-label="切换明暗主题"><svg id="themeIcon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg><span id="themeLabel">主题</span></button></div></div></header>
$(SiteNav '')
<main class="wrap">
<nav class="crumbs" aria-label="面包屑"><a href="/">首页</a> / <a href="/guides/">指南</a> / <span>$(Esc $gTitle)</span></nav>
<nav class="guide-nav" aria-label="全部指南">$navThis</nav>
$articleHtml
</main>
$COMMON_FOOTER
</body>
</html>
"@
  WriteUtf8 (Join-Path $root ('guides\'+$gid+'.html')) $html
  $guidesList+='<li><a href="/guides/'+$gid+'.html">'+(Esc $gTitle)+'</a></li>'
}
# 指南索引页 /guides/index.html
$gIndexDesc='从怎么用这份目录，到编辑器、AI、设计、终端、效率、网络、媒体和自托管怎么选，共 '+$articles.Count+' 篇开源软件使用与选型指南。'
$gIndexItems=New-Object System.Collections.ArrayList
$n=0
foreach($a in $articles){
  $n++
  $gt=[regex]::Match($a.Groups[3].Value,'<h2>(.*?)</h2>').Groups[1].Value
  [void]$gIndexItems.Add(@{'@type'='ListItem';position=$n;name=$gt;url='https://kaibang.net/guides/'+$a.Groups[2].Value+'.html'})
}
$gIndexLd=@{'@context'='https://schema.org';'@type'='CollectionPage';name='使用与选型指南';description=$gIndexDesc;url='https://kaibang.net/guides/';isPartOf=@{'@type'='WebSite';name='GitHub 开源软件精选热榜';url='https://kaibang.net/'};mainEntity=@{'@type'='ItemList';numberOfItems=$articles.Count;itemListElement=$gIndexItems.ToArray()}}
$gIndexCrumb=@{'@context'='https://schema.org';'@type'='BreadcrumbList';itemListElement=@(
  @{'@type'='ListItem';position=1;name='首页';item='https://kaibang.net/'},
  @{'@type'='ListItem';position=2;name='指南';item='https://kaibang.net/guides/'}
)}
$gindex=@"
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<script src="/assets/theme.js?v=$themeVer"></script>
<link rel="stylesheet" href="/assets/monetize.css?v=$mzCssVer">
<script src="/assets/static.js?v=$staticVer"></script>
<title>使用与选型指南 · $($articles.Count) 篇 | GitHub 开源软件精选热榜</title>
<meta name="description" content="$gIndexDesc">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="https://kaibang.net/guides/">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="stylesheet" href="/assets/tools.css?v=$cssVer">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GitHub 开源软件精选热榜">
<meta property="og:url" content="https://kaibang.net/guides/">
<meta property="og:title" content="使用与选型指南 · $($articles.Count) 篇 | GitHub 开源软件精选热榜">
<meta property="og:description" content="$gIndexDesc">
<meta property="og:image" content="https://kaibang.net/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">$(J $gIndexLd)</script>
<script type="application/ld+json">$(J $gIndexCrumb)</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="/" translate="no"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="4" y="5" width="3.5" height="14" fill="var(--accent)"/><path d="M11 10.5h6M11 15h4" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/></svg>GitHub 开源软件精选热榜</a><nav><a href="/">首页</a><a href="/all-tools.html">全部工具</a><a href="/guides/">指南</a></nav><div class="top-actions"><details class="sponsor-wrap"><summary class="sponsor-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.3 2 4.5 5.5 4.5c2 0 3.3 1.1 4.5 2.7C11.2 5.6 12.5 4.5 14.5 4.5 18 4.5 19.6 8.3 22 11.8 19.5 16.4 12 21 12 21Z"/></svg>赞助支持</summary><div class="sponsor-pop"><div class="sp-kicker">SPONSOR · 赞助支持</div><h3>扫码请我喝杯咖啡</h3><p>金额随意，哪怕一块钱，都是鼓励我继续做下去的理由。扫码直接支付，不经过任何平台。</p><div class="qr-grid"><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-wechat.avif?v=$qrWAvifVer"><img src="/assets/qr-wechat.webp?v=$qrWWebpVer" alt="微信支付收款码" width="1200" height="1271" loading="lazy" decoding="async"></picture><span>微信支付</span></div><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-alipay.avif?v=$qrAAvifVer"><img src="/assets/qr-alipay.webp?v=$qrAWebpVer" alt="支付宝收款码" width="1200" height="1412" loading="lazy" decoding="async"></picture><span>支付宝</span></div></div></div></details><button class="theme-btn" id="themeBtn" type="button" aria-label="切换明暗主题"><svg id="themeIcon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg><span id="themeLabel">主题</span></button></div></div></header>
$(SiteNav '')
<main class="wrap">
<nav class="crumbs" aria-label="面包屑"><a href="/">首页</a> / <span>指南</span></nav>
<div class="doc-head"><div class="kicker">文档 · 使用与选型指南</div><h1>指南</h1><p class="doc-sub">$($articles.Count) 篇，从「怎么用这份目录」到「常见问题」。每篇都可独立阅读，正文里的芯片链接直达对应工具的完整档案。</p></div>
<div class="guide"><ul>$guidesList</ul></div>
</main>
$COMMON_FOOTER
</body>
</html>
"@
WriteUtf8 (Join-Path $root 'guides\index.html') $gindex

# ---------- sitemap ----------
# lastmod 用上面「内容日期口径」算出的同一个变量：工具页用 $toolDate（页面上可见的「更新」也是它），
# 静态页用 $indexDate（guides 的正文写在 index.html 的 <article class="guide"> 里，所以同源）。
# 只改 JS/CSS 时这些日期不动，不会把 522 条 URL 全刷成「今天更新」。
$sb=New-Object System.Text.StringBuilder
[void]$sb.Append('<?xml version="1.0" encoding="UTF-8"?>'+"`n")
[void]$sb.Append('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+"`n")
[void]$sb.Append("  <url><loc>https://kaibang.net/</loc><lastmod>$indexDate</lastmod><changefreq>daily</changefreq><priority>1.0</priority></url>`n")
[void]$sb.Append("  <url><loc>https://kaibang.net/all-tools.html</loc><lastmod>$toolDate</lastmod><changefreq>weekly</changefreq><priority>0.8</priority></url>`n")
[void]$sb.Append("  <url><loc>https://kaibang.net/guides/</loc><lastmod>$indexDate</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`n")
[void]$sb.Append("  <url><loc>https://kaibang.net/sponsor.html</loc><lastmod>$indexDate</lastmod><changefreq>monthly</changefreq><priority>0.4</priority></url>`n")
foreach($k in $CAT_ORDER){
  [void]$sb.Append("  <url><loc>https://kaibang.net/categories/$k.html</loc><lastmod>$toolDate</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>`n")
}
foreach($a in $articles){
  [void]$sb.Append("  <url><loc>https://kaibang.net/guides/$($a.Groups[2].Value).html</loc><lastmod>$indexDate</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`n")
}
foreach($d in $all){
  [void]$sb.Append("  <url><loc>$($d._canon)</loc><lastmod>$toolDate</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`n")
}
# 开源替代：总表 + 已生成的对比页（lastmod 同 $toolDate，与页内可见「更新」同源）
[void]$sb.Append("  <url><loc>https://kaibang.net/alternatives.html</loc><lastmod>$toolDate</lastmod><changefreq>weekly</changefreq><priority>0.7</priority></url>`n")
foreach($s in $altSlugs){
  [void]$sb.Append("  <url><loc>https://kaibang.net/alternatives/$s.html</loc><lastmod>$toolDate</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`n")
}
[void]$sb.Append('</urlset>'+"`n")
WriteUtf8 (Join-Path $root 'sitemap.xml') $sb.ToString()

# ---------- 404 ----------
$notFound=@"
<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<script src="/assets/theme.js?v=$themeVer"></script>
<link rel="stylesheet" href="/assets/monetize.css?v=$mzCssVer">
<script src="/assets/static.js?v=$staticVer"></script>
<title>页面不存在 · GitHub 开源软件精选热榜</title>
<meta name="robots" content="noindex">
<meta name="description" content="这个地址在 kaibang.net 上没有对应页面：可能是链接失效或工具已下架。可用站内搜索或回到分类总览。">
<meta property="og:type" content="website">
<meta property="og:locale" content="zh_CN">
<meta property="og:site_name" content="GitHub 开源软件精选热榜">
<meta property="og:title" content="页面不存在 · GitHub 开源软件精选热榜">
<meta property="og:description" content="链接失效或工具已下架；可站内搜索，或按分类浏览 500 个人工精选的开源软件。">
<meta property="og:image" content="https://kaibang.net/og-cover.webp">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="https://kaibang.net/">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/assets/tools.css?v=$cssVer">
</head>
<body>
<header class="top"><div class="wrap"><a class="brand" href="/" translate="no"><svg class="mark" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="var(--ink)" stroke-width="2"/><rect x="4" y="5" width="3.5" height="14" fill="var(--accent)"/><path d="M11 10.5h6M11 15h4" stroke="var(--ink)" stroke-width="2" stroke-linecap="round"/></svg>GitHub 开源软件精选热榜</a><nav><a href="/">首页</a><a href="/all-tools.html">全部工具</a><a href="/guides/">指南</a></nav><div class="top-actions"><details class="sponsor-wrap"><summary class="sponsor-btn"><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21s-7.5-4.6-10-9.2C.4 8.3 2 4.5 5.5 4.5c2 0 3.3 1.1 4.5 2.7C11.2 5.6 12.5 4.5 14.5 4.5 18 4.5 19.6 8.3 22 11.8 19.5 16.4 12 21 12 21Z"/></svg>赞助支持</summary><div class="sponsor-pop"><div class="sp-kicker">SPONSOR · 赞助支持</div><h3>扫码请我喝杯咖啡</h3><p>金额随意，哪怕一块钱，都是鼓励我继续做下去的理由。扫码直接支付，不经过任何平台。</p><div class="qr-grid"><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-wechat.avif?v=$qrWAvifVer"><img src="/assets/qr-wechat.webp?v=$qrWWebpVer" alt="微信支付收款码" width="1200" height="1271" loading="lazy" decoding="async"></picture><span>微信支付</span></div><div class="qr-cell"><picture><source type="image/avif" srcset="/assets/qr-alipay.avif?v=$qrAAvifVer"><img src="/assets/qr-alipay.webp?v=$qrAWebpVer" alt="支付宝收款码" width="1200" height="1412" loading="lazy" decoding="async"></picture><span>支付宝</span></div></div></div></details><button class="theme-btn" id="themeBtn" type="button" aria-label="切换明暗主题"><svg id="themeIcon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"></svg><span id="themeLabel">主题</span></button></div></div></header>
$(SiteNav '')
<main class="wrap">
<div class="error">
  <div class="code">404</div>
  <h1>这个页面不存在</h1>
  <p>链接可能已经更新，或者地址输错了。直接搜一下你要的工具：</p>
  <form class="search404" action="/" method="get" role="search">
    <label class="sr-only" for="q404">搜索工具</label>
    <input id="q404" type="search" name="q" placeholder="搜索工具名、用途或标签…" autocomplete="off">
    <button type="submit">搜索</button>
  </form>
  <div class="links links--center">
    <a class="btn primary" href="/">回到首页</a>
    <a class="btn" href="/all-tools.html">浏览全部 $($all.Count) 个工具</a>
  </div>
</div>
</main>
$COMMON_FOOTER
</body>
</html>
"@
WriteUtf8 (Join-Path $root '404.html') $notFound

# ---------- manifest ----------
$manifest=@"
{
  "name": "GitHub 开源软件精选热榜",
  "short_name": "开源热榜",
  "description": "$($all.Count) 个人工精选的开源软件目录与 GitHub 实时热榜，覆盖 8 大类开源工具。",
  "lang": "zh-CN",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#EDEFE9",
  "theme_color": "#EDEFE9",
  "icons": [
    { "src": "/favicon.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" },
    { "src": "/apple-touch-icon.png", "sizes": "180x180", "type": "image/png" }
  ]
}
"@
WriteUtf8 (Join-Path $root 'manifest.webmanifest') $manifest

# ---------- robots ----------
$robots=@"
User-agent: *
Allow: /

Sitemap: https://kaibang.net/sitemap.xml
"@
WriteUtf8 (Join-Path $root 'robots.txt') $robots

# ---------- _redirects（旧域名 / 旧 slug 301） ----------
$rd=New-Object System.Collections.Generic.List[string]
$rd.Add('# 本文件由 scripts/build-static.ps1 生成，请勿直接手改。')
$rd.Add('# 旧域名 → 新域名 301 兜底：旧子域若仍路由到本部署，自动跳到 kaibang.net')
$rd.Add('https://sparkling-sawine-213ab3.netlify.app/*  https://kaibang.net/:splat  301!')
$rd.Add('https://kaibang.netlify.app/*  https://kaibang.net/:splat  301!')
$rd.Add('')
$rd.Add('# 指南目录 pretty URL → index.html（本地静态服务器不自动映射目录）')
$rd.Add('/guides/  /guides/index.html  200')
if($SLUG_ALIASES.Count){
  $rd.Add('')
  $rd.Add('# 旧工具页地址 → 新地址（重命名工具时登记在 build-static.ps1 的 $SLUG_ALIASES）')
  foreach($k in $SLUG_ALIASES.Keys){
    $rd.Add('/tools/'+$k+'.html  /tools/'+$SLUG_ALIASES[$k]+'.html  301')
  }
}
WriteUtf8 (Join-Path $root '_redirects') (($rd -join "`n")+"`n")

# ---------- 首页资源指纹 ----------
$indexFile=Join-Path $root 'index.html'
if(Test-Path $indexFile){
  $hBefore=[IO.File]::ReadAllText($indexFile,[Text.Encoding]::UTF8)
  $h=$hBefore

  # 站点外链样式里的字体 URL 先带指纹，再计算 site.css 自身的指纹
  $siteCssFile=Join-Path $root 'assets\site.css'
  if(Test-Path $siteCssFile){
    $scBefore=[IO.File]::ReadAllText($siteCssFile,[Text.Encoding]::UTF8)
    $sc=$scBefore
    foreach($u in @('/fonts/archivo-latin-var.woff2','/fonts/jetbrains-mono-latin-var.woff2','/fonts/noto-sc-display-900.woff2')){
      $v=Get-ShortHash (Join-Path $root ($u.TrimStart('/') -replace '/','\'))
      $sc=[regex]::Replace($sc,[regex]::Escape($u)+'(\?v=[0-9a-z]+)?',($u+'?v='+$v))
    }
    if($sc -ne $scBefore){ WriteUtf8 $siteCssFile $sc }
  }

  $assetMap=[ordered]@{
    '/data/tools-curated.js'                = 'data\tools-curated.js'
    '/data/tools-niche.js'                  = 'data\tools-niche.js'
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
    '/assets/tools.css'                     = 'assets\tools.css'
    '/assets/static.js'                     = 'assets\static.js'
    '/assets/qr-wechat.avif'                = 'assets\qr-wechat.avif'
    '/assets/qr-alipay.avif'                = 'assets\qr-alipay.avif'
    '/assets/qr-wechat.webp'                = 'assets\qr-wechat.webp'
    '/assets/qr-alipay.webp'                = 'assets\qr-alipay.webp'
    '/fonts/archivo-latin-var.woff2'        = 'fonts\archivo-latin-var.woff2'
    '/fonts/jetbrains-mono-latin-var.woff2' = 'fonts\jetbrains-mono-latin-var.woff2'
    '/fonts/noto-sc-display-900.woff2'      = 'fonts\noto-sc-display-900.woff2'
  }
  # 手写静态页也要带指纹：不带 ?v= 的引用会绕过 sw.js 的预缓存（预缓存里是带指纹 URL），
  # 结果既命不中缓存又存下第二份（自查 P2-12）。
  foreach($pg in (@($indexFile,(Join-Path $root 'sponsor.html')) + (Get-ChildItem (Join-Path $root 'guides') -Filter *.html -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }))){
    if(-not (Test-Path $pg)){ continue }
    $pBefore=[IO.File]::ReadAllText($pg,[Text.Encoding]::UTF8)
    $p=$pBefore
    foreach($url in $assetMap.Keys){
      $v=Get-ShortHash (Join-Path $root $assetMap[$url])
      $p=[regex]::Replace($p,[regex]::Escape($url)+'(\?v=[0-9a-z]+)?',($url+'?v='+$v))
    }
    if($p -ne $pBefore){ WriteUtf8 $pg $p }
  }
  foreach($url in $assetMap.Keys){
    $v=Get-ShortHash (Join-Path $root $assetMap[$url])
    $h=[regex]::Replace($h,[regex]::Escape($url)+'(\?v=[0-9a-z]+)?',($url+'?v='+$v))
  }
  if($h -ne $hBefore){ WriteUtf8 $indexFile $h }
}

# ---------- CSP：脚本全部外置，去掉 script-src / style-src 的 'unsafe-inline' ----------
# 首页与静态页的 JS 都在 /assets/，只剩 JSON-LD 数据块（非执行脚本，CSP 不约束）。
# 卡片圆点 / 语言色块 / 分类强调色已改为类名，运行时不再写 style 属性。
function Get-InlineScriptHashes([string]$html){
  $out=New-Object System.Collections.Generic.List[string]
  foreach($m in [regex]::Matches($html,'(?s)<script([^>]*)>(.*?)</script>')){
    $attrs=$m.Groups[1].Value
    if($attrs -match '(?i)\bsrc\s*='){ continue }
    if($attrs -match '(?i)type\s*=\s*["''](application/ld\+json|application/json|text/plain)'){ continue }
    $body=$m.Groups[2].Value
    if([string]::IsNullOrWhiteSpace($body)){ continue }
    # HTML 解析会把 CRLF / 单独 CR 规范成 LF，浏览器是按规范化后的文本算哈希的
    $body=$body.Replace("`r`n","`n").Replace("`r","`n")
    $sha=[Security.Cryptography.SHA256]::Create()
    try{ $hb=$sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($body)) } finally { $sha.Dispose() }
    $b=[Convert]::ToBase64String($hb)
    if(-not $out.Contains($b)){ $out.Add($b) }
  }
  return $out
}

$htmlFiles=@((Join-Path $root 'index.html'),(Join-Path $root 'all-tools.html'),(Join-Path $root '404.html'),(Join-Path $root 'sponsor.html'))
$htmlFiles+=(Get-ChildItem (Join-Path $root 'tools') -Filter *.html | ForEach-Object { $_.FullName })
$htmlFiles+=(Get-ChildItem (Join-Path $root 'categories') -Filter *.html -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
$htmlFiles+=(Get-ChildItem (Join-Path $root 'guides') -Filter *.html -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName })
$scriptHashes=New-Object System.Collections.Generic.List[string]
foreach($f in $htmlFiles){
  if(-not (Test-Path -LiteralPath $f)){ continue }
  foreach($b in (Get-InlineScriptHashes ([IO.File]::ReadAllText($f,[Text.Encoding]::UTF8)))){
    if(-not $scriptHashes.Contains($b)){ $scriptHashes.Add($b) }
  }
}
$scriptSrc="script-src 'self'"
foreach($b in $scriptHashes){ $scriptSrc+=" 'sha256-$b'" }
$csp="default-src 'self'; $scriptSrc; style-src 'self'; img-src 'self' data: https:; font-src 'self'; connect-src 'self' https://api.github.com https://api.kaibang.net; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
$tomlFile=Join-Path $root 'netlify.toml'
$t=[IO.File]::ReadAllText($tomlFile,[Text.Encoding]::UTF8)
$cm=[regex]::Match($t,'(?m)^(\s*Content-Security-Policy\s*=\s*)"[^"]*"')
if(-not $cm.Success){ throw 'netlify.toml 里找不到 Content-Security-Policy 行' }
$t=$t.Substring(0,$cm.Index)+$cm.Groups[1].Value+'"'+$csp+'"'+$t.Substring($cm.Index+$cm.Length)
WriteUtf8 $tomlFile $t

# ---------- CSP meta：GitHub Pages 上唯一生效的 CSP 载体 ----------
# Pages 只发文件、不发响应头，netlify.toml 的 [[headers]] 在 Pages 上是惰文件，
# 所以 CSP 必须同时落进每个 HTML 的 <meta http-equiv>。少了这一步，CI 一重建就会把
# 手工注入的 meta CSP 全部冲掉（8 个页面模板里只有 <meta charset>，没有 CSP 行）。
# 与上面 netlify.toml 同口径，只去掉 meta 不被支持的 frame-ancestors（该指令在 meta 里会被浏览器忽略）。
$metaCsp="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://api.github.com https://api.kaibang.net; base-uri 'self'; form-action 'self'; object-src 'none'"
if($metaCsp -match 'frame-ancestors'){ throw 'meta CSP 不能包含 frame-ancestors' }
$metaTag='<meta http-equiv="Content-Security-Policy" content="'+$metaCsp+'">'
$metaRe='(<meta http-equiv="Content-Security-Policy" content=")[^"]*(")'
$metaFixed=0; $metaInjected=0; $metaSame=0
foreach($mf in (Get-ChildItem $root -Filter *.html -Recurse -File)){
  $mt=[IO.File]::ReadAllText($mf.FullName,[Text.Encoding]::UTF8)
  if([regex]::IsMatch($mt,$metaRe)){
    $mn=[regex]::Replace($mt,$metaRe,('${1}'+$metaCsp+'${2}'))
    if($mn -ne $mt){ WriteUtf8 $mf.FullName $mn; $metaFixed++ } else { $metaSame++ }
  } else {
    $mc=[regex]::Match($mt,'<meta charset="utf-8"\s*>(\r\n|\r|\n)')
    if(-not $mc.Success){ throw ('页面缺少 <meta charset="utf-8">，无法注入 CSP meta：'+$mf.Name) }
    WriteUtf8 $mf.FullName ($mt.Insert($mc.Index+$mc.Length,($metaTag+$mc.Groups[1].Value)))
    $metaInjected++
  }
}
"CSP meta: $metaSame in sync, $metaFixed normalized, $metaInjected injected"

# ---------- Service Worker（PWA 离线）----------
# 预缓存首页 + 带指纹的静态资源；版本号由这些 URL 拼接得出，资源一变 SW 自动更新。
$indexNow=[IO.File]::ReadAllText($indexFile,[Text.Encoding]::UTF8)
# 首页 + 带指纹资源 + 静态页共享样式/脚本 + 分类/指南页（这些页只用 tools.css/static.js，不依赖 app.js）
$precache=@('/','/index.html','/all-tools.html','/404.html','/sponsor.html','/manifest.webmanifest','/favicon.svg','/apple-touch-icon.png',
  ('/assets/tools.css?v='+$cssVer),('/assets/static.js?v='+$staticVer))
foreach($f in (Get-ChildItem (Join-Path $root 'categories') -Filter *.html -ErrorAction SilentlyContinue)){ $precache+='/categories/'+$f.Name }
foreach($f in (Get-ChildItem (Join-Path $root 'guides') -Filter *.html -ErrorAction SilentlyContinue)){ $precache+='/guides/'+$f.Name }
# 抽取 index.html 里所有带 ?v= 的同源静态资源（去重）
$urls=@([regex]::Matches($indexNow,'/(?:assets|data|fonts)/[A-Za-z0-9._-]+\?v=[0-9a-z]+') | ForEach-Object{$_.Value} | Select-Object -Unique)
$precache+= $urls
# 热榜快照 JSON：app.js 取的是无指纹的 /data/trending-<range>.json，所以预缓存里放不带 ?v= 的 URL；
# 但把文件哈希并进 SW 版本号 —— 快照一刷新版本就变，activate 清掉旧缓存，不会长期发旧热榜。
$trendHash=''
foreach($f in (Get-ChildItem (Join-Path $root 'data') -Filter 'trending-*.json' -ErrorAction SilentlyContinue | Sort-Object Name)){
  $precache+=('/data/'+$f.Name)
  $trendHash+=('|trending-'+$f.Name+'='+(Get-ShortHash $f.FullName))
}
$precache=@($precache | Select-Object -Unique)
$precacheJson=($precache | ForEach-Object{'  '+(ConvertTo-Json $_ -Compress)}) -join ",`n"
# SW 逻辑模板（版本号用占位符，最后替换）。版本哈希包含逻辑本身，
# 这样改了 SW 代码即使资源 URL 不变，版本号也会变，浏览器才会更新 SW。
$swLogic=@'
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
'@
$verSrc=($precache -join '|')+$trendHash+'###'+$swLogic
$sha=[Security.Cryptography.SHA256]::Create()
try{$vh=$sha.ComputeHash([Text.Encoding]::UTF8.GetBytes($verSrc))}finally{$sha.Dispose()}
$swVer=([BitConverter]::ToString($vh) -replace '-','').ToLowerInvariant().Substring(0,12)
$sw=@"
/* 由 scripts/build-static.ps1 生成，请勿手改。PWA 离线缓存。 */
const CACHE='kaibang-v2-$swVer';
const PRECACHE=[
$precacheJson
];
$swLogic
"@
WriteUtf8 (Join-Path $root 'sw.js') $sw
"SW: version $swVer, precache $($precache.Count) URLs"

# ---------- releases.mjs 仓库清单：从 REPOS_DL 的 type=A 自动生成 ----------
# 避免函数里的 46 个仓库和下载数据手工同步时漂移。
$repoText=[IO.File]::ReadAllText((Join-Path $root 'assets\repos.js'),[Text.Encoding]::UTF8)
$repoMatch=[regex]::Match($repoText,'const REPOS_DL\s*=\s*(\[.*\])\s*;')
if(-not $repoMatch.Success){ throw 'assets/repos.js 里找不到 REPOS_DL 数组' }
$parsedRepos=$repoMatch.Groups[1].Value | ConvertFrom-Json
$aRepos=@($parsedRepos | Where-Object { $_.type -eq 'A' -and $_.repo } | ForEach-Object { [string]$_.repo } | Select-Object -Unique)
$repoList=($aRepos | ForEach-Object { "'"+($_ -replace "'","''")+"'" }) -join ', '
$fnFile=Join-Path $root 'netlify\functions\releases.mjs'
$fnText=[IO.File]::ReadAllText($fnFile,[Text.Encoding]::UTF8)
$fnPattern='(?m)^[ \t]*const A_REPOS = \[.*\];$'
$fnComment='/* 由 build-static.ps1 从 REPOS_DL(type=A) 生成，请勿手改。 */'
# 幂等：先清掉历史构建留下的同名注释。旧写法只替换 A_REPOS 行、不吃掉上方注释，
# 导致每构建一次就多一行（曾累积到 24 行），并让每次构建都产生一次无意义提交。
$fnText=[regex]::Replace($fnText,'(?m)^[ \t]*'+[regex]::Escape($fnComment)+'\r?\n?','')
if(-not [regex]::IsMatch($fnText,$fnPattern)){ throw 'netlify/functions/releases.mjs 里找不到 A_REPOS 声明' }
$fnNl=if($fnText.Contains("`r`n")){"`r`n"}else{"`n"}
$fnText=[regex]::Replace($fnText,$fnPattern,($fnComment+$fnNl+'const A_REPOS = ['+$repoList+'];'))
WriteUtf8 $fnFile $fnText
"releases function repos: $($aRepos.Count) (synced from REPOS_DL)"

"generated: $($all.Count) tool pages, all-tools.html, sitemap, 404, manifest"
"sample slug: $($all[0]._slug) -> $($all[0]._canon)"
"unique slugs: $($used.Count)"
"asset versions: tools.css=$cssVer"
"redirects: $($rd.Count) lines / slug aliases: $($SLUG_ALIASES.Count)"
"CSP: $($scriptHashes.Count) inline script hashes"