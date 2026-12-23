# Stops what start.ps1 started: the ApplyTrack API and the Vite dev server on port 5273.
#
#   powershell -ExecutionPolicy Bypass -File .\stop.ps1

Get-Process ApplyTrack.Api -ErrorAction SilentlyContinue | Stop-Process -Force
Get-NetTCPConnection -LocalPort 5273 -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
Write-Host 'ApplyTrack API and client stopped. Their windows can be closed.' -ForegroundColor Green
