param(
    [int]$Port = 4173,
    [switch]$NoBrowser
)

$ErrorActionPreference = 'Stop'
$appRoot = [IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))
$mimeTypes = @{
    '.html' = 'text/html; charset=utf-8'
    '.js'   = 'text/javascript; charset=utf-8'
    '.css'  = 'text/css; charset=utf-8'
    '.json' = 'application/json; charset=utf-8'
    '.svg'  = 'image/svg+xml'
    '.png'  = 'image/png'
    '.jpg'  = 'image/jpeg'
    '.jpeg' = 'image/jpeg'
    '.webp' = 'image/webp'
    '.ico'  = 'image/x-icon'
    '.txt'  = 'text/plain; charset=utf-8'
}

function Send-Response {
    param(
        [System.Net.Sockets.NetworkStream]$Stream,
        [int]$Status,
        [string]$StatusText,
        [byte[]]$Body,
        [string]$ContentType = 'text/plain; charset=utf-8',
        [bool]$IncludeBody = $true
    )

    $header = "HTTP/1.1 $Status $StatusText`r`nContent-Type: $ContentType`r`nContent-Length: $($Body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
    $headerBytes = [Text.Encoding]::ASCII.GetBytes($header)
    $Stream.Write($headerBytes, 0, $headerBytes.Length)
    if ($IncludeBody -and $Body.Length -gt 0) {
        $Stream.Write($Body, 0, $Body.Length)
    }
}

$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Any, $Port)
$listener.Server.SetSocketOption([Net.Sockets.SocketOptionLevel]::Socket, [Net.Sockets.SocketOptionName]::ReuseAddress, $true)

try {
    $listener.Start()
} catch {
    try {
        $existing = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/" -TimeoutSec 2
        if ($existing.StatusCode -eq 200 -and $existing.Content -match 'Ember Ledger') {
            Write-Host ''
            Write-Host "Ember Ledger is already running at http://localhost:$Port" -ForegroundColor Green
            if (-not $NoBrowser) { Start-Process "http://localhost:$Port/" }
            exit 0
        }
    } catch { }
    Write-Host ''
    Write-Host "Could not start Ember Ledger on port $Port." -ForegroundColor Red
    Write-Host 'Another copy may already be running. Close it, or run:'
    Write-Host ".\Start-EmberLedger.ps1 -Port 4174"
    Write-Host ''
    throw
}

$addresses = [Net.Dns]::GetHostEntry([Net.Dns]::GetHostName()).AddressList |
    Where-Object { $_.AddressFamily -eq [Net.Sockets.AddressFamily]::InterNetwork -and -not [Net.IPAddress]::IsLoopback($_) } |
    Select-Object -ExpandProperty IPAddressToString -Unique

Clear-Host
Write-Host 'EMBER LEDGER IS RUNNING' -ForegroundColor DarkYellow
Write-Host '======================='
Write-Host ''
Write-Host "This computer:  http://localhost:$Port" -ForegroundColor Green
foreach ($address in $addresses) {
    Write-Host "Local network:  http://${address}:$Port" -ForegroundColor Cyan
}
Write-Host ''
Write-Host 'Keep this window open while using the app.'
Write-Host 'Press Ctrl+C here to stop it.'
Write-Host 'If Windows Firewall asks, allow access on Private networks only.'
Write-Host ''

if (-not $NoBrowser) {
    Start-Process "http://localhost:$Port/"
}

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $stream = $client.GetStream()
            $reader = [IO.StreamReader]::new($stream, [Text.Encoding]::ASCII, $false, 1024, $true)
            $requestLine = $reader.ReadLine()
            if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }

            do { $headerLine = $reader.ReadLine() } while ($null -ne $headerLine -and $headerLine -ne '')
            $parts = $requestLine.Split(' ')
            if ($parts.Length -lt 2 -or ($parts[0] -ne 'GET' -and $parts[0] -ne 'HEAD')) {
                $body = [Text.Encoding]::UTF8.GetBytes('Method not allowed')
                Send-Response -Stream $stream -Status 405 -StatusText 'Method Not Allowed' -Body $body
                continue
            }

            $requestPath = $parts[1].Split('?')[0]
            $relativePath = [Uri]::UnescapeDataString($requestPath).TrimStart('/').Replace('/', [IO.Path]::DirectorySeparatorChar)
            if ([string]::IsNullOrWhiteSpace($relativePath)) { $relativePath = 'index.html' }
            $fullPath = [IO.Path]::GetFullPath([IO.Path]::Combine($appRoot, $relativePath))

            if (-not $fullPath.StartsWith($appRoot, [StringComparison]::OrdinalIgnoreCase) -or -not [IO.File]::Exists($fullPath)) {
                $body = [Text.Encoding]::UTF8.GetBytes('Not found')
                Send-Response -Stream $stream -Status 404 -StatusText 'Not Found' -Body $body -IncludeBody ($parts[0] -eq 'GET')
                continue
            }

            $body = [IO.File]::ReadAllBytes($fullPath)
            $extension = [IO.Path]::GetExtension($fullPath).ToLowerInvariant()
            $contentType = if ($mimeTypes.ContainsKey($extension)) { $mimeTypes[$extension] } else { 'application/octet-stream' }
            Send-Response -Stream $stream -Status 200 -StatusText 'OK' -Body $body -ContentType $contentType -IncludeBody ($parts[0] -eq 'GET')
        } catch {
            Write-Host "Request error: $($_.Exception.Message)" -ForegroundColor DarkYellow
        } finally {
            if ($null -ne $client) { $client.Dispose() }
        }
    }
} finally {
    $listener.Stop()
}
