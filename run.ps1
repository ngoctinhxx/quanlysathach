$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
$serverEnv = Join-Path $projectRoot 'server/.env'
$envTemplate = Join-Path $projectRoot 'server/.env.example'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw 'Chưa cài Node.js. Hãy cài Node.js LTS rồi chạy lại.'
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    throw 'Không tìm thấy npm. Hãy cài Node.js LTS rồi chạy lại.'
}
if (-not (Test-Path -LiteralPath $serverEnv)) {
    Copy-Item -LiteralPath $envTemplate -Destination $serverEnv
    throw 'Đã tạo server/.env từ mẫu. Hãy điền MONGODB_URI và JWT_SECRET rồi chạy lại.'
}
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'server/node_modules'))) {
    npm.cmd --prefix (Join-Path $projectRoot 'server') install
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Set-Location -LiteralPath $projectRoot
npm.cmd run dev
exit $LASTEXITCODE
