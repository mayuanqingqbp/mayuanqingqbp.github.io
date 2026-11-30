# 本地预览服务器：按 netlify.toml 发 CSP 等响应头，行为贴近线上。
# 由 一键启动.bat 调用；也可手动运行：powershell -ExecutionPolicy Bypass -File scripts\serve.ps1
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot   # 项目根目录（本脚本在 scripts/ 下）

# 从 netlify.toml 读出真实 CSP，让本地预览和线上行为一致（否则测不出 CSP 违规）
$toml=[IO.File]::ReadAllText((Join-Path $root 'netlify.toml'),[Text.Encoding]::UTF8)
$cspMatch=[regex]::Match($toml,'(?m)^\s*Content-Security-Policy\s*=\s*"([^"]*)"')
if(-not $cspMatch.Success){ throw 'CSP not found in netlify.toml' }
$CSP=$cspMatch.Groups[1].Value

$listener=New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://127.0.0.1:8765/')
$listener.Start()
$mime=@{
  '.html'='text/html; charset=utf-8';'.css'='text/css; charset=utf-8'
  '.js'='application/javascript; charset=utf-8';'.mjs'='application/javascript; charset=utf-8'
  '.json'='application/json; charset=utf-8';'.xml'='application/xml; charset=utf-8'
  '.txt'='text/plain; charset=utf-8';'.svg'='image/svg+xml';'.png'='image/png'
  '.webp'='image/webp';'.avif'='image/avif';'.woff2'='font/woff2'
  '.webmanifest'='application/manifest+json'
}
Write-Host "kaibang-v2 本地服务器已启动: http://127.0.0.1:8765/"
Write-Host "按 Ctrl+C 停止"
while($listener.IsListening){
  $ctx=$listener.GetContext()
  try{
    $path=[uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
    if($path -eq '/'){$path='/index.html'}
    # pretty URL: /guides/ -> /guides/index.html
    if($path -match '/$'){$path=$path+'index.html'}
    $rel=$path.TrimStart('/') -replace '/','\'
    $file=Join-Path $root $rel
    $ctx.Response.Headers.Add('Content-Security-Policy',$CSP)
    $ctx.Response.Headers.Add('X-Content-Type-Options','nosniff')
    $ctx.Response.Headers.Add('Referrer-Policy','strict-origin-when-cross-origin')
    if((Test-Path $file -PathType Leaf) -and $file.StartsWith($root)){
      $bytes=[IO.File]::ReadAllBytes($file)
      $ext=[IO.Path]::GetExtension($file).ToLowerInvariant()
      $ctx.Response.ContentType=if($mime.ContainsKey($ext)){$mime[$ext]}else{'application/octet-stream'}
      $ctx.Response.Headers.Add('Cache-Control','no-store')
      $ctx.Response.ContentLength64=$bytes.Length
      $ctx.Response.OutputStream.Write($bytes,0,$bytes.Length)
    }else{
      $ctx.Response.StatusCode=404
      $bytes=[IO.File]::ReadAllBytes((Join-Path $root '404.html'))
      $ctx.Response.ContentType='text/html; charset=utf-8'
      $ctx.Response.ContentLength64=$bytes.Length
      $ctx.Response.OutputStream.Write($bytes,0,$bytes.Length)
    }
  }catch{
    try{$ctx.Response.StatusCode=500}catch{}
  }finally{
    try{$ctx.Response.Close()}catch{}
  }
}
