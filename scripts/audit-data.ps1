# 数据体检流水线：许可证合法性 / 链接存活 / stars 快照覆盖率与陈旧度 / 版本函数覆盖
#   powershell -ExecutionPolicy Bypass -File scripts/audit-data.ps1            # 本地快检（不发网络请求）
#   powershell -ExecutionPolicy Bypass -File scripts/audit-data.ps1 -Full      # 全量（含 400+ 链接 HEAD 校验，较慢）
# 输出 data/audit-report.json + 控制台摘要。只读数据，不修改源文件。
param([switch]$Full)
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
$d=[IO.File]::ReadAllText((Join-Path $root 'data\tools-data.js'),[Text.Encoding]::UTF8)

# ---- 解析条目（name/cat/lic/repo/official）----
$entries=@()
$ms=[regex]::Matches($d,'\{\s*name:"([^"]+)"')
for($i=0;$i -lt $ms.Count;$i++){
  $start=$ms[$i].Index
  $end=if($i+1 -lt $ms.Count){$ms[$i+1].Index}else{$d.Length}
  $b=$d.Substring($start,$end-$start)
  $b=$b.Substring(0,$b.LastIndexOf('}')+1)
  $name=$ms[$i].Groups[1].Value
  $lic=[regex]::Match($b,'lic:"([^"]*)"').Groups[1].Value
  $repo=[regex]::Match($b,'repo:"([^"]*)"').Groups[1].Value
  $official=[regex]::Match($b,'official:"([^"]*)"').Groups[1].Value
  $cat=[regex]::Match($b,'cat:"([^"]*)"').Groups[1].Value
  $entries+=,[pscustomobject]@{name=$name;lic=$lic;repo=$repo;official=$official;cat=$cat}
}
Write-Output ("parsed entries: " + $entries.Count)

$report=[ordered]@{}
$report.generated=(Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
$report.mode=$(if($Full){'full'}else{'quick'})

# ---- 1. 许可证合法性 ----
# 构建脚本只对匹配此模式的 lic 输出 spdx.org 链接；这里标注非标准值供人工复核
$stdLic=@('MIT','Apache-2.0','GPL-2.0','GPL-3.0','AGPL-3.0','LGPL-2.1','LGPL-3.0','MPL-2.0','BSD-3-Clause','BSD-2-Clause','ISC','WTFPL','CC-BY-SA-4.0','SSPL-1.0','Unlicense','Zlib','0BSD','PSF-2.0')
$spdxRe='^[A-Za-z][A-Za-z0-9.+-]*$'
$nonStd=New-Object System.Collections.ArrayList
foreach($e in $entries){
  if([string]::IsNullOrWhiteSpace($e.lic)){continue}
  if($e.lic -eq 'Proprietary'){continue}
  $isStd=($stdLic -contains $e.lic) -or ($e.lic -match $spdxRe)
  if(-not $isStd){[void]$nonStd.Add([pscustomobject]@{name=$e.name;lic=$e.lic})}
}
$report.license=@{ total=$entries.Count; nonStandardCount=$nonStd.Count; nonStandard=$nonStd.ToArray() }
Write-Output ("licenses: " + $entries.Count + " entries, " + $nonStd.Count + " non-standard")

# ---- 2. stars 快照 ----
$sf=Join-Path $root 'data\stars.js'
$starMap=@{}
$starDate=$null
if(Test-Path -LiteralPath $sf){
  $starDate=(Get-Item $sf).LastWriteTimeUtc
  foreach($m in [regex]::Matches([IO.File]::ReadAllText($sf,[Text.Encoding]::UTF8),'"([^"]+)":\s*(\d+)')){$starMap[$m.Groups[1].Value]=[int]$m.Groups[2].Value}
}
$repos=@($entries|Where-Object{$_.repo}|ForEach-Object{$_.repo}|Select-Object -Unique)
$withStars=@($repos|Where-Object{$starMap.ContainsKey($_)})
$missingStars=@($repos|Where-Object{-not $starMap.ContainsKey($_)})
$ageDays=if($starDate){[int]((Get-Date).ToUniversalTime()-$starDate).TotalDays}else{-1}
$report.stars=@{ snapshotEntries=$starMap.Count; uniqueRepos=$repos.Count; covered=$withStars.Count; missingCount=$missingStars.Count; missing=$missingStars; ageDays=$ageDays }
Write-Output ("stars: " + $withStars.Count + "/" + $repos.Count + " repos covered, snapshot age " + $ageDays + " days")

# ---- 3. 版本函数覆盖（二进制直下仓库）----
$fn=[IO.File]::ReadAllText((Join-Path $root 'netlify\functions\releases.mjs'),[Text.Encoding]::UTF8)
$fnRepos=[regex]::Matches($fn,"'([^']+/[^']+)'") | ForEach-Object{$_.Groups[1].Value} | Where-Object{$_ -match '^[a-z0-9-]+/[a-z0-9._-]+$'}
$report.versionFunction=@{ reposInFunction=@($fnRepos|Select-Object -Unique).Count; note='releases.mjs 实时抓取版本号；本地流水线只校验配置存在' }
Write-Output ("version function repos: " + @($fnRepos|Select-Object -Unique).Count)

# ---- 4. 链接校验（可选全量）----
if($Full){
  $broken=New-Object System.Collections.ArrayList
  $checked=0
  $targets=@()
  foreach($e in $entries){
    if($e.repo){$targets+=,[pscustomobject]@{name=$e.name;url='https://github.com/'+$e.repo;kind='repo'}}
    if($e.official){$targets+=,[pscustomobject]@{name=$e.name;url=$e.official;kind='official'}}
  }
  Write-Output ("checking " + $targets.Count + " links (HEAD)...")
  foreach($t in $targets){
    try{
      $r=Invoke-WebRequest -Method Head -Uri $t.url -TimeoutSec 8 -UseBasicParsing -MaximumRedirection 3 -Headers @{'User-Agent'='Mozilla/5.0 (compatible; link-audit)'}
      if([int]$r.StatusCode -ge 400){[void]$broken.Add([pscustomobject]@{name=$t.name;kind=$t.kind;url=$t.url;status=[int]$r.StatusCode})}
    }catch{
      $sc=0
      if($_.Exception.Response){$sc=[int]$_.Exception.Response.StatusCode}
      [void]$broken.Add([pscustomobject]@{name=$t.name;kind=$t.kind;url=$t.url;status=$sc})
    }
    $checked++
    if($checked % 50 -eq 0){Write-Output ("  checked " + $checked + "/" + $targets.Count)}
  }
  $report.links=@{checked=$checked;brokenCount=$broken.Count;broken=$broken.ToArray()}
  Write-Output ("links: " + $checked + " checked, " + $broken.Count + " broken")
}else{
  $report.links=@{checked=0;note='quick 模式跳过；用 -Full 跑链接校验'}
}

$out=Join-Path $root 'data\audit-report.json'
$json=$report | ConvertTo-Json -Depth 6
[IO.File]::WriteAllText($out,$json,(New-Object Text.UTF8Encoding($false)))
Write-Output ("WROTE " + $out)
