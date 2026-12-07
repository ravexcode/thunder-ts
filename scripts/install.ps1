# ThunderTS installer for Windows PowerShell.
#
# Inside a ThunderTS checkout:   ./scripts/install.ps1
# New project elsewhere:         ./install.ps1 -Target my-app [-Fresh]
param(
  [string]$Target = "",
  [switch]$Fresh,
  [switch]$NoSeed,
  [switch]$Check,
  [string]$Repo = "ravexcode/thunder-ts"
)
$ErrorActionPreference = "Stop"

function Info($msg) { Write-Host "  > $msg" -ForegroundColor DarkYellow }
function Fail($msg) { Write-Host "x $msg" -ForegroundColor Red; exit 1 }

Write-Host "ThunderTS installer" -ForegroundColor Yellow

if (-not (Get-Command node -ErrorAction SilentlyContinue)) { Fail "Node.js 22+ is required: https://nodejs.org" }
$major = [int](node -p "process.versions.node.split('.')[0]")
if ($major -lt 22) { Fail "Node.js 22+ is required (found $(node -v))." }
if (-not (Get-Command pnpm -ErrorAction SilentlyContinue)) {
  Info "pnpm not found, enabling it with corepack"
  corepack enable pnpm
  if ($LASTEXITCODE -ne 0) { Fail "Install pnpm: https://pnpm.io/installation" }
}

function Test-Thunder($dir) { (Test-Path "$dir/pnpm-workspace.yaml") -and (Test-Path "$dir/packages/core") }

$scriptRoot = Split-Path -Parent $PSScriptRoot
if (-not $Target -and (Test-Thunder $scriptRoot)) { $root = $scriptRoot }
elseif (-not $Target -and (Test-Thunder $PWD)) { $root = "$PWD" }
else {
  if (-not $Target) { $Target = "thunder-ts" }
  if (Test-Path $Target) { Fail "'$Target' already exists. Pick another directory name." }
  Info "Cloning into $Target"
  if (Get-Command gh -ErrorAction SilentlyContinue) { gh repo clone $Repo $Target -- --depth 1 --quiet }
  else { git clone --depth 1 --quiet "https://github.com/$Repo.git" $Target }
  if ($LASTEXITCODE -ne 0) { Fail "Clone failed. The repo is private: run 'gh auth login' first." }
  $root = (Resolve-Path $Target).Path
}
Set-Location $root

if ($Fresh) {
  Info "Starting a fresh git history"
  Remove-Item -Recurse -Force .git
  git init -q -b main
}

Info "Installing dependencies"
pnpm install
if ($LASTEXITCODE -ne 0) { Fail "pnpm install failed" }

if (-not (Test-Path "apps/api/.env")) { Copy-Item "apps/api/.env.example" "apps/api/.env"; Info "Created apps/api/.env" }

Info "Building @thunderts/core"
pnpm --filter "@thunderts/core" build | Out-Null

Info "Generating the Prisma client and applying migrations"
Push-Location apps/api
pnpm exec prisma generate | Out-Null
pnpm exec prisma migrate deploy | Out-Null
Pop-Location

if (-not $NoSeed) { Info "Seeding demo data"; pnpm --filter "@thunderts/api" db:seed | Out-Null }
if ($Fresh) { git add -A; git commit -qm "Start from ThunderTS"; Info "Created the first commit" }
if ($Check) { pnpm check }

Write-Host ""
Write-Host "Ready." -ForegroundColor Yellow
Write-Host "  cd $root"
Write-Host "  pnpm dev     # web http://localhost:3000, API http://localhost:3001"
