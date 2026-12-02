# 更新 GitHub stars 快照 data/stars.js（数据构建流水线的一部分）
#   powershell -ExecutionPolicy Bypass -File scripts/update-stars.ps1            # 全量重抓（逐个 REST）
#   powershell -ExecutionPolicy Bypass -File scripts/update-stars.ps1 -FillOnly  # 只补缺失仓库
#   powershell -ExecutionPolicy Bypass -File scripts/update-stars.ps1 -Prune     # 顺带删掉条目已不引用的旧键（不联网）
# 用单仓库 REST API（GET /repos/{owner}/{repo}），受 core 限额约束：匿名 60/小时，配 GITHUB_TOKEN 5000/小时。
# 脚本会在限额耗尽时停止并报告进度，下次再跑可继续（-FillOnly）。404/已改名仓库会记入缺失清单。
param([switch]$FillOnly,[switch]$Prune)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$data=[IO.File]::ReadAllText((Join-Path $root 'data\tools-data.js'),[Text.Encoding]::UTF8)
$sf=Join-Path $root 'data\stars.js'

$starMap=[ordered]@{}
if(Test-Path -LiteralPath $sf){
  foreach($m in [regex]::Matches([IO.File]::ReadAllText($sf,[Text.Encoding]::UTF8),'"([^"]+)":\s*(\d+)')){
    $starMap[$m.Groups[1].Value]=[int]$m.Groups[2].Value
  }
}

# 按条目取 repo：闭源对照条目（lic:"Proprietary"）的 repo 只是给标本图标用的官网 owner 线索，
# GitHub 上多半没有这个仓库（实测 adobe/photoshop、figma/figma 这类全是 404），抓它们纯属浪费 API 配额。
# repo 写成裸名的（make、gdb）同理：上游不在 GitHub（savannah / sourceware）。
$starred=New-Object System.Collections.ArrayList
$skipped=New-Object System.Collections.ArrayList
foreach($m in [regex]::Matches($data,'\{[^{}]*name:"([^"]+)"[^{}]*\}')){
  $b=$m.Value
  $rm=[regex]::Match($b,'repo:"([^"]+)"')
  if(-not $rm.Success){continue}
  $repo=$rm.Groups[1].Value
  if($repo -notmatch '/'){ [void]$skipped.Add($m.Groups[1].Value+' (repo 不是 owner/name)'); continue }
  if($b -match 'lic:"Proprietary"'){ [void]$skipped.Add($m.Groups[1].Value+' (闭源对照)'); continue }
  [void]$starred.Add($repo)
}
$repos=@($starred | Select-Object -Unique)
if($Prune){
  # 孤儿键：条目改过 repo 或已清空后，快照里的旧键永远不会被读到（和 TAGS 孤儿键同一个毛病）。不联网，只删。
  $keep=@{}
  foreach($r in $repos){ $keep[$r]=1 }
  $drop=@($starMap.Keys | Where-Object{ -not $keep.ContainsKey($_) })
  foreach($k in $drop){ [void]$starMap.Remove($k) }
  Write-Output ("pruned (条目已不引用的旧键): " + $drop.Count)
  foreach($k in $drop){ Write-Output ("  DROP " + $k) }
}
if($FillOnly){ $repos=@($repos | Where-Object{-not $starMap.Contains($_)}) }
Write-Output ("target repos: " + $repos.Count)
Write-Output ("skipped (闭源/裸名 repo): " + $skipped.Count)

$h=@{'User-Agent'='kaibang-data-pipeline';'Accept'='application/vnd.github+json'}
if($env:GITHUB_TOKEN){$h['Authorization']='Bearer '+$env:GITHUB_TOKEN;Write-Output 'using GITHUB_TOKEN'}
$missing=New-Object System.Collections.ArrayList
$done=0
# 偶发的 403（CDN / IP 限流提示）不该中断整批；重试一次，只有 /rate_limit 确认配额为 0 才停。
function Try-FetchStars([string]$repo,[hashtable]$headers){
  $url='https://api.github.com/repos/'+$repo
  for($attempt=1;$attempt -le 2;$attempt++){
    try{
      $r=Invoke-RestMethod $url -TimeoutSec 15 -Headers $headers
      return @{ ok=$true; stars=$r.stargazers_count; status=0 }
    }catch{
      $sc=0
      if($_.Exception.Response){$sc=[int]$_.Exception.Response.StatusCode}
      if(($sc -eq 403 -or $sc -eq 429) -and $attempt -lt 2){ Start-Sleep -Seconds 1; continue }
      return @{ ok=$false; status=$sc }
    }
  }
  return @{ ok=$false; status=0 }
}
$limitHit=$false
foreach($repo in $repos){
  if($limitHit){ break }
  $res=Try-FetchStars $repo $h
  if($res.ok){
    $starMap[$repo]=$res.stars
    $done++
  }elseif($res.status -eq 404){
    [void]$missing.Add([pscustomobject]@{repo=$repo;reason='404 not found (closed/renamed)'})
  }elseif($res.status -eq 403 -or $res.status -eq 429){
    $remain=$null
    try{ $remain=(Invoke-RestMethod 'https://api.github.com/rate_limit' -Headers $h -TimeoutSec 10).resources.core.remaining }catch{}
    if($null -ne $remain -and [int]$remain -eq 0){
      Write-Output ("rate limit hit at " + $done + "/" + $repos.Count + "; progress saved, rerun later")
      $limitHit=$true; break
    }
    [void]$missing.Add([pscustomobject]@{repo=$repo;reason='403/429 '+$res.status})
    Start-Sleep -Milliseconds 200
  }else{
    [void]$missing.Add([pscustomobject]@{repo=$repo;reason='error '+$res.status})
  }
}
Write-Output ("fetched: " + $done + ", missing/unavailable: " + $missing.Count)
foreach($x in $missing){ Write-Output ("  MISSING " + $x.repo + "  " + $x.reason) }

$lines=@('/* 构建期抓取的 GitHub stars 快照；供精选列表按星标排序。字段：<full_name> = stars */','/* 由 scripts/update-stars.ps1 生成，请勿手改；更新请重跑脚本 */','const STARS = {')
foreach($k in $starMap.Keys){$lines+=('  "'+$k+'": '+$starMap[$k]+',')}
$lines+=('};')
$lines+=('if (typeof module!=="undefined") module.exports=STARS;')
[IO.File]::WriteAllText($sf,($lines -join "`n"),(New-Object Text.UTF8Encoding($false)))
Write-Output ("WROTE $sf with " + $starMap.Count + " entries")
Write-Output "NEXT: run build-static.ps1 to refresh the ?v= fingerprint in index.html, then check-build.ps1"
