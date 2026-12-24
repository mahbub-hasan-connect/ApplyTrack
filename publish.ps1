# Builds ApplyTrack for a web host: the API and the website in one folder, "publish".
# Run from the repo folder:
#
#   powershell -ExecutionPolicy Bypass -File .\publish.ps1
#
# The folder holds no password or key. The README lists the settings the server needs.

$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$output = Join-Path $root 'publish'

if (Test-Path $output) { Remove-Item $output -Recurse -Force }

Write-Host '1/2 Building the website...' -ForegroundColor Cyan
Push-Location (Join-Path $root 'client')
try {
    if (-not (Test-Path node_modules)) {
        npm ci
        if ($LASTEXITCODE -ne 0) { throw 'npm ci failed.' }
    }
    npm run build
    if ($LASTEXITCODE -ne 0) { throw 'npm run build failed.' }
}
finally {
    Pop-Location
}

Write-Host '2/2 Building the API...' -ForegroundColor Cyan
dotnet publish (Join-Path $root 'src\ApplyTrack.Api') -c Release -o $output
if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed.' }

# The settings for development are not for a public server.
Remove-Item (Join-Path $output 'appsettings.Development.json') -ErrorAction SilentlyContinue
Copy-Item (Join-Path $root 'client\dist') (Join-Path $output 'wwwroot') -Recurse

# Keep what the app writes while it starts in the "logs" folder, which is outside wwwroot and so not public.
$webConfig = Join-Path $output 'web.config'
(Get-Content $webConfig -Raw).Replace('stdoutLogEnabled="false"', 'stdoutLogEnabled="true"') | Set-Content $webConfig -Encoding utf8
$logs = New-Item -ItemType Directory -Force (Join-Path $output 'logs')
Set-Content (Join-Path $logs 'readme.txt') 'The app writes its start log here.'
Write-Host "Ready: $output" -ForegroundColor Green
