Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Order Execution Engine - Quick Start" -ForegroundColor Cyan
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "Step 1: Checking Node.js installation..." -ForegroundColor Yellow
$nodeVersion = node --version 2>$null
if ($nodeVersion) {
    Write-Host "✓ Node.js $nodeVersion installed" -ForegroundColor Green
} else {
    Write-Host "✗ Node.js not found. Please install Node.js 18+" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 2: Installing dependencies..." -ForegroundColor Yellow
npm install
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Dependencies installed" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to install dependencies" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 3: Running tests..." -ForegroundColor Yellow
npm test -- src/__tests__/Types.test.ts src/__tests__/MockDexRouter.test.ts
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Tests passed" -ForegroundColor Green
} else {
    Write-Host "✗ Tests failed" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "Step 4: Checking Docker..." -ForegroundColor Yellow
$dockerRunning = docker ps 2>$null
if ($dockerRunning) {
    Write-Host "✓ Docker is running" -ForegroundColor Green
    Write-Host "Starting Redis and PostgreSQL..." -ForegroundColor Yellow
    docker-compose up -d
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✓ Services started" -ForegroundColor Green
        Start-Sleep -Seconds 3
    }
} else {
    Write-Host "⚠ Docker not running - will use mock mode" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "==================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Green
Write-Host "==================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "To start the server:" -ForegroundColor White
Write-Host "  npm run dev" -ForegroundColor Cyan
Write-Host ""
Write-Host "To test WebSocket:" -ForegroundColor White
Write-Host "  npx ts-node test-client.ts" -ForegroundColor Cyan
Write-Host ""
Write-Host "To test concurrent orders:" -ForegroundColor White
Write-Host "  node concurrent-test.js" -ForegroundColor Cyan
Write-Host ""
Write-Host "API will be available at: http://localhost:3000" -ForegroundColor Yellow
Write-Host ""
