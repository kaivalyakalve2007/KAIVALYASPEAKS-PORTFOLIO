param(
    [int]$Port = 3000,
    [string]$Root = $PSScriptRoot
)

$rootFull = [System.IO.Path]::GetFullPath($Root)
$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $Port)
$listener.Start()

Write-Host "Server running at:"
Write-Host "  Local:  http://localhost:$Port/"
$lanIps = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    Select-Object -ExpandProperty IPAddress
foreach ($ip in $lanIps) {
    Write-Host "  Mobile: http://${ip}:$Port/"
}
Write-Host "Root: $rootFull"

$pool = [runspacefactory]::CreateRunspacePool(1, 8)
$pool.Open()

$handlerScript = {
    param($client, $rootFull)
    try {
        $client.ReceiveTimeout = 5000
        $client.SendTimeout = 10000
        $stream = $client.GetStream()
        $reader = New-Object System.IO.StreamReader($stream, [System.Text.Encoding]::ASCII, $false, 4096, $true)

        $requestLine = $reader.ReadLine()
        if ([string]::IsNullOrWhiteSpace($requestLine)) { return }

        $rangeHeader = $null
        while ($true) {
            $line = $reader.ReadLine()
            if ($null -eq $line -or $line.Length -eq 0) { break }
            if ($line.StartsWith("Range:", [System.StringComparison]::OrdinalIgnoreCase)) {
                $rangeHeader = $line.Substring(6).Trim()
            }
        }

        $parts = $requestLine.Split(' ')
        if ($parts.Length -lt 2) { return }
        $method = $parts[0].ToUpperInvariant()
        $rawTarget = $parts[1].Split('?')[0]
        $rawPath = $rawTarget.TrimStart('/')
        if ([string]::IsNullOrWhiteSpace($rawPath)) {
            $rawPath = "index.html"
        }

        $decoded = [System.Uri]::UnescapeDataString($rawPath)
        $fullPath = [System.IO.Path]::GetFullPath([System.IO.Path]::Combine($rootFull, $decoded))

        if (-not $fullPath.StartsWith($rootFull, [System.StringComparison]::OrdinalIgnoreCase) -or -not [System.IO.File]::Exists($fullPath)) {
            $body = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $hdr = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($body.Length)`r`nConnection: close`r`n`r`n"
            $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
            $stream.Write($hdrBytes, 0, $hdrBytes.Length)
            if ($method -ne "HEAD") {
                $stream.Write($body, 0, $body.Length)
            }
            $stream.Flush()
            return
        }

        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $contentType = switch ($ext) {
            ".html" { "text/html; charset=utf-8" }
            ".css"  { "text/css; charset=utf-8" }
            ".js"   { "application/javascript; charset=utf-8" }
            ".json" { "application/json; charset=utf-8" }
            ".jpg"  { "image/jpeg" }
            ".jpeg" { "image/jpeg" }
            ".png"  { "image/png" }
            ".svg"  { "image/svg+xml" }
            ".mp4"  { "video/mp4" }
            ".webm" { "video/webm" }
            default { "application/octet-stream" }
        }

        $allBytes = [System.IO.File]::ReadAllBytes($fullPath)
        $totalLength = [long]$allBytes.Length
        $cacheLine = ""
        if ($ext -match '^\.(jpg|jpeg|png|mp4)$') {
            $cacheLine = "Cache-Control: public, max-age=86400`r`n"
        }

        if ($rangeHeader -and $rangeHeader.StartsWith("bytes=")) {
            $rangeParts = $rangeHeader.Substring(6).Split('-')
            [long]$start = 0
            [long]$end = $totalLength - 1
            if ($rangeParts[0].Length -gt 0) { $start = [long]::Parse($rangeParts[0]) }
            if ($rangeParts.Length -gt 1 -and $rangeParts[1].Length -gt 0) { $end = [long]::Parse($rangeParts[1]) }
            if ($end -ge $totalLength) { $end = $totalLength - 1 }
            $contentLength = $end - $start + 1

            $hdr = "HTTP/1.1 206 Partial Content`r`nContent-Type: $contentType`r`nAccess-Control-Allow-Origin: *`r`n${cacheLine}Content-Range: bytes $start-$end/$totalLength`r`nAccept-Ranges: bytes`r`nContent-Length: $contentLength`r`nConnection: close`r`n`r`n"
            $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
            $stream.Write($hdrBytes, 0, $hdrBytes.Length)
            if ($method -ne "HEAD" -and $contentLength -gt 0) {
                $stream.Write($allBytes, [int]$start, [int]$contentLength)
            }
        } else {
            $hdr = "HTTP/1.1 200 OK`r`nContent-Type: $contentType`r`nAccess-Control-Allow-Origin: *`r`n${cacheLine}Accept-Ranges: bytes`r`nContent-Length: $totalLength`r`nConnection: close`r`n`r`n"
            $hdrBytes = [System.Text.Encoding]::ASCII.GetBytes($hdr)
            $stream.Write($hdrBytes, 0, $hdrBytes.Length)
            if ($method -ne "HEAD" -and $totalLength -gt 0) {
                $stream.Write($allBytes, 0, [int]$totalLength)
            }
        }
        $stream.Flush()
    } catch {
        # Ignore client disconnect / transient socket errors
    } finally {
        try { $client.Close() } catch {}
    }
}

$activeJobs = [System.Collections.Generic.List[object]]::new()

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        $ps = [powershell]::Create()
        $ps.RunspacePool = $pool
        [void]$ps.AddScript($handlerScript).AddArgument($client).AddArgument($rootFull)
        $async = $ps.BeginInvoke()
        $activeJobs.Add([pscustomobject]@{ PowerShell = $ps; Async = $async })

        for ($i = $activeJobs.Count - 1; $i -ge 0; $i--) {
            if ($activeJobs[$i].Async.IsCompleted) {
                try { $activeJobs[$i].PowerShell.EndInvoke($activeJobs[$i].Async) } catch {}
                $activeJobs[$i].PowerShell.Dispose()
                $activeJobs.RemoveAt($i)
            }
        }
    }
} finally {
    try { $listener.Stop() } catch {}
    try { $pool.Close(); $pool.Dispose() } catch {}
}
