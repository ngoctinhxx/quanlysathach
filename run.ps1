$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$serverDir = Join-Path $projectRoot 'server'
$serverEnv = Join-Path $serverDir '.env'
$envTemplate = Join-Path $serverDir '.env.example'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Node.js is required. Install the current Node.js LTS release and retry.'
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw 'npm was not found. Reinstall Node.js LTS and retry.'
}
if (-not (Test-Path -LiteralPath $serverEnv)) {
    Copy-Item -LiteralPath $envTemplate -Destination $serverEnv
    throw 'Created server/.env from the template. Set MONGODB_URI and JWT_SECRET, then retry.'
}
if (-not (Test-Path -LiteralPath (Join-Path $serverDir 'node_modules'))) {
    npm.cmd --prefix $serverDir install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Set-Location -LiteralPath $serverDir
npm.cmd run dev
exit $LASTEXITCODE
