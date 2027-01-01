$ErrorActionPreference = 'Stop'
$page = [Uri](Resolve-Path (Join-Path $PSScriptRoot 'web\index.html')).Path
$edgeCandidates = @(
    (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
    (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe')
)
$edge = $edgeCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if ($edge) {
    Start-Process -FilePath $edge -ArgumentList @(
        "--app=$page",
        '--disable-features=Translate',
        '--lang=en-US'
    )
} else {
    Start-Process -FilePath (Join-Path $PSScriptRoot 'web\index.html')
}
