$ErrorActionPreference = "Stop"

Write-Host "Starting Student Power project..." -ForegroundColor Cyan

# Ensure Node.js path is available in this PowerShell session
$defaultNodePath = "C:\Program Files\nodejs"
if (Test-Path $defaultNodePath) {
    if ($env:Path -notlike "*$defaultNodePath*") {
        $env:Path = "$defaultNodePath;$env:Path"
    }
}

# Disable forced Node debugger flags in this session
if ($env:NODE_OPTIONS) {
    Write-Host "Clearing NODE_OPTIONS for normal startup..." -ForegroundColor Yellow
    $env:NODE_OPTIONS = ""
}

# Check Node
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js not found. Install Node.js LTS first: https://nodejs.org" -ForegroundColor Red
    exit 1
}

# Check npm
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "npm not found in PATH." -ForegroundColor Red
    Write-Host "Reinstall Node.js LTS and restart terminal, then run this script again." -ForegroundColor Yellow
    exit 1
}

$backendDir = Join-Path $PSScriptRoot "backend"
$frontendHome = Join-Path $PSScriptRoot "frontend\Users\Home.html"

if (-not (Test-Path $backendDir)) {
    Write-Host "Backend folder not found: $backendDir" -ForegroundColor Red
    exit 1
}

if (-not (Test-Path $frontendHome)) {
    Write-Host "Frontend home page not found: $frontendHome" -ForegroundColor Red
    exit 1
}

Set-Location $backendDir

# Install backend dependencies only if needed
if (-not (Test-Path (Join-Path $backendDir "node_modules"))) {
    Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
    npm install
}

Write-Host "Starting backend API on http://localhost:3000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendDir'; node index.js"

Start-Sleep -Seconds 2

Write-Host "Opening frontend login page..." -ForegroundColor Green
Start-Process $frontendHome

Write-Host ""
Write-Host "If backend shows MongoDB connection error, start your MongoDB service first." -ForegroundColor Yellow
