# Build and start Prelegal in Docker at http://localhost:8000.
# Every start uses a new container, so the database begins empty.
#
# Docker's exit codes are checked directly. $ErrorActionPreference = "Stop" is
# not used: Windows PowerShell 5.1 treats a native command's stderr output (such
# as "No such container", or build progress) as a fatal error under it.

$Image = "prelegal"
$Container = "prelegal"
$Port = 8000

Set-Location (Join-Path $PSScriptRoot "..")

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Write-Host "Docker is not installed. Install Docker Desktop, then try again." -ForegroundColor Red
    exit 1
}

cmd /c "docker info >nul 2>&1"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Docker is not running. Start Docker Desktop, then try again." -ForegroundColor Red
    exit 1
}

# Remove any previous container. It is fine if there isn't one.
cmd /c "docker rm -f $Container >nul 2>&1"

docker build -t $Image .
if ($LASTEXITCODE -ne 0) {
    Write-Host "Docker build failed." -ForegroundColor Red
    exit 1
}

# The AI chat needs ANTHROPIC_API_KEY, read from .env (see .env.example).
$EnvArgs = @()
if (Test-Path ".env") {
    $EnvArgs = @("--env-file", ".env")
} else {
    Write-Host "No .env file: the AI chat won't work until you add ANTHROPIC_API_KEY (see .env.example)." -ForegroundColor Yellow
}

docker run -d --name $Container -p "${Port}:8000" @EnvArgs $Image | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Could not start the container." -ForegroundColor Red
    exit 1
}

Write-Host "Prelegal is starting at http://localhost:$Port"
Write-Host "Stop it with scripts\stop-windows.ps1"
