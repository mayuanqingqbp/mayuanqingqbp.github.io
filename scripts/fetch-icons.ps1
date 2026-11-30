<#
.SYNOPSIS
    抓仓库所有者的真实头像做卡片图标，抓不到的自动留首字母兜底。
.DESCRIPTION
    数据源只有一处：data/tools-data.js 里的 repo:"owner/name"。
    头像用 https://github.com/<owner>.png?size=64 —— 它会跟着重定向回到
    avatars.githubusercontent.com，64px、单张 0.3~4 KB，不占 REST API 配额
    （unavatar.io 免费档 25 次/窗口，400 多个所有者跑不完，已弃用）。

    注意返回的格式不一定是 PNG（个人头像常有 image/jpeg），所以按文件头
    决定扩展名，不假设 .png。

    产物：
      assets/icons/<owner>.<png|jpg|gif|webp>   一张所有者一张图（同名工具共用）
      data/icons.js       const ICONS={"owner":"/assets/icons/owner.png"}
                          app.js 拿它渲染 <img>，图挂了再由 onerror 回落首字母

    可重入：已存在且文件头合法的直接跳过，只补新的。-Force 全量重抓。
    跑完记得 build-static.ps1 + check-build.ps1（data/icons.js 进指纹表）。
.EXAMPLE
    powershell -File scripts/fetch-icons.ps1
    powershell -File scripts/fetch-icons.ps1 -Force -DelayMs 120
    powershell -File scripts/fetch-icons.ps1 -Limit 8   # 先试跑 8 张
#>
[CmdletBinding()]
param(
  [switch]$Force,
  [ValidateRange(0, 5000)] [int]$DelayMs = 60,
  [int]$TimeoutSec = 30,
  [int]$Limit = 0
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$iconDir = Join-Path $root 'assets\icons'
New-Item -ItemType Directory -Force -Path $iconDir | Out-Null

$dataFile = Join-Path $root 'data\tools-data.js'
if (-not (Test-Path -LiteralPath $dataFile)) { throw "找不到 $dataFile" }
$data = [IO.File]::ReadAllText($dataFile, [Text.Encoding]::UTF8)

# owner 去重（GitHub 用户名大小写不敏感，文件名统一小写）
$owners = [ordered]@{}
foreach ($m in [regex]::Matches($data, 'repo:\s*"([^"/"]+)/([^"]+)"')) {
  $o = $m.Groups[1].Value.Trim()
  if (-not $o -or $o -notmatch '^[A-Za-z0-9](|[A-Za-z0-9-]{0,38}[A-Za-z0-9])$') { continue }
  $k = $o.ToLowerInvariant()
  if (-not $owners.Contains($k)) { $owners[$k] = $o }
}
$noRepo = [regex]::Matches($data, 'repo:\s*\x22\x22').Count
"repo 所有者: $($owners.Count) 个；另有 $noRepo 条没有 repo，走首字母兜底"

# 按文件头判断真实格式（GitHub 的头像有 PNG 也有 JPEG/GIF/WEBP）
function Get-ImageExt([byte[]]$b) {
  if (-not $b -or $b.Length -lt 32) { return $null }
  if ($b[0] -eq 0x89 -and $b[1] -eq 0x50 -and $b[2] -eq 0x4E -and $b[3] -eq 0x47) { return 'png' }
  if ($b[0] -eq 0xFF -and $b[1] -eq 0xD8 -and $b[2] -eq 0xFF) { return 'jpg' }
  if ($b[0] -eq 0x47 -and $b[1] -eq 0x49 -and $b[2] -eq 0x46) { return 'gif' }
  if ($b.Length -ge 12 -and $b[0] -eq 0x52 -and $b[1] -eq 0x49 -and $b[2] -eq 0x46 -and $b[3] -eq 0x46 -and $b[8] -eq 0x57 -and $b[9] -eq 0x45 -and $b[10] -eq 0x42 -and $b[11] -eq 0x50) { return 'webp' }
  return $null
}

# 上一轮已抓过的直接复用（扩展名可能不同，逐个试）。缓存里如果有纯色占位图
# （早期规则只按字节大小筛，会漏），当作没抓过重来。
function Find-Cached([string]$key) {
  foreach ($ext in @('png', 'jpg', 'gif', 'webp')) {
    $p = Join-Path $iconDir "$key.$ext"
    if ((Test-Path -LiteralPath $p) -and (Get-ImageExt ([IO.File]::ReadAllBytes($p))) -and -not (Test-BlankImage ([IO.File]::ReadAllBytes($p)))) { return $p }
  }
  return $null
}

# 空白占位图判定：GitHub 对没有头像的账号会回一张纯色方块（实测 OpenInterpreter
# 是 64x64 纯白，只有 1 种颜色）。这种图不如首字母兜底好看，直接丢掉。
# 注意不能按字节大小丢：pnpm(258 B)、microsoft(345 B) 这类扁平 logo 本来就只有几 KB 甚至几百 B。
$script:CanDraw = $true
try { Add-Type -AssemblyName System.Drawing } catch { $script:CanDraw = $false }
function Test-BlankImage([byte[]]$b) {
  if (-not $script:CanDraw) { return $false }
  $ms = $null; $img = $null
  try {
    $ms = New-Object IO.MemoryStream(,$b)
    $img = [System.Drawing.Bitmap]::FromStream($ms)
    if ($img.Width -lt 48 -or $img.Height -lt 48) { return $true }
    $colors = @{}; $seen = 0
    for ($y = 0; $y -lt $img.Height; $y += 2) {
      for ($x = 0; $x -lt $img.Width; $x += 2) {
        $p = $img.GetPixel($x, $y)
        if ($p.A -lt 24) { continue }
        $seen++
        if (-not $colors.ContainsKey("$($p.R),$($p.G),$($p.B)")) {
          $colors["$($p.R),$($p.G),$($p.B)"] = 1
          if ($colors.Count -gt 2) { return $false }   # 够花了就提前收工
        }
      }
    }
    return ($colors.Count -le 2 -or $seen -eq 0)
  } catch {
    return $false    # 解不开就不误杀（下载端已按文件头确认是图片）
  } finally {
    if ($img) { $img.Dispose() }
    if ($ms) { $ms.Dispose() }
  }
}

$ok = 0; $skip = 0; $miss = 0; $fail = 0
$map = [ordered]@{}
foreach ($k in $owners.Keys) {
  if ($Limit -and $ok -ge $Limit) { "（-Limit $Limit 试跑，到此停止）"; break }
  $o = $owners[$k]
  if (-not $Force) {
    $cached = Find-Cached $k
    if ($cached) { $map[$k] = '/assets/icons/' + (Split-Path -Leaf $cached); $skip++; continue }
  }
  $url = "https://github.com/$o.png?size=128"
  $bytes = $null
  $lastErr = ''
  for ($try = 1; $try -le 2 -and -not $bytes; $try++) {
    $wc = New-Object Net.WebClient
    try {
      # WebClient.DownloadData 一定回 byte[]；Invoke-WebRequest 的 .Content 遇到某些
      # Content-Type 会回 string，二进制会被编码毁掉
      $bytes = $wc.DownloadData($url)
    } catch {
      $lastErr = $_.Exception.Message
      $sc = $null
      if ($_.Exception.Response) { $sc = [int]$_.Exception.Response.StatusCode }
      if ($sc -eq 429 -or $sc -ge 500) { Start-Sleep -Seconds (3 * $try); continue }
      if ($sc -eq 404) { "  无头像: $o"; $miss++ } else { "  失败: $o ($sc $lastErr)"; $fail++ }
      break
    } finally { $wc.Dispose() }
  }
  if (-not $bytes) { continue }
  $ext = Get-ImageExt $bytes
  if (-not $ext) { "  跳过 $o（返回的不是 PNG/JPEG/GIF/WEBP）"; $miss++; continue }
  if (Test-BlankImage $bytes) { "  跳过 $o（纯色占位图）"; $miss++; continue }
  if ($bytes.Length -lt 60) { "  跳过 $o（$($bytes.Length) B，不是有效图片）"; $miss++; continue }
  if ($bytes.Length -gt 200KB) { "  跳过 $o（$([math]::Round($bytes.Length/1KB)) KB，过大）"; $miss++; continue }
  [IO.File]::WriteAllBytes((Join-Path $iconDir "$k.$ext"), $bytes)
  $map[$k] = "/assets/icons/$k.$ext"; $ok++
  if ($DelayMs) { Start-Sleep -Milliseconds $DelayMs }
}

# data/icons.js —— app.js 用；键统一小写，取的时候 owner.ToLowerInvariant()
$lines = $map.Keys | ForEach-Object { '  ' + (ConvertTo-Json $_ -Compress) + ':' + (ConvertTo-Json $map[$_] -Compress) }
$body = "/* 生成物：由 scripts/fetch-icons.ps1 抓 github.com/<owner>.png 得到，勿手改。`n * 抓不到图标的条目走 app.js 里的首字母兜底。`n * 共 $($map.Count) 个所有者。 */`nconst ICONS = {`n" + ($lines -join ",`n") + "`n};`n"
[IO.File]::WriteAllText((Join-Path $root 'data\icons.js'), $body, (New-Object Text.UTF8Encoding($false)))

$all = Get-ChildItem $iconDir -Include *.png, *.jpg, *.gif, *.webp -Recurse -ErrorAction SilentlyContinue
# 数据里删掉的条目，图标也跟着清掉，不然 assets/icons 只增不减
$orphans = @($all | Where-Object { -not $map.Contains([IO.Path]::GetFileNameWithoutExtension($_.Name).ToLowerInvariant()) })
foreach ($f in $orphans) { Remove-Item -LiteralPath $f.FullName -Force }
if ($orphans.Count) { "清理孤立图标: $($orphans.Count) 个" }
$all = Get-ChildItem $iconDir -Include *.png, *.jpg, *.gif, *.webp -Recurse -ErrorAction SilentlyContinue
$kb = [math]::Round((($all | Measure-Object -Property Length -Sum).Sum / 1KB), 1)
"新抓 $ok / 复用 $skip / 无图 $miss / 失败 $fail -> data/icons.js（$($map.Count) 条），图标目录 $($all.Count) 个文件 $kb KB"
