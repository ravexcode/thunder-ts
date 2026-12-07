#!/usr/bin/env bash
# ThunderTS installer.
#
# Inside a ThunderTS checkout:   bash scripts/install.sh            (or: pnpm bootstrap)
# Anywhere else, new project:    bash install.sh my-app [--fresh]
#
# Options:
#   --fresh       Start a new git history (use ThunderTS as a template for your own app).
#   --no-seed     Skip the demo seed data.
#   --check       Run typecheck, lint and tests after installing.
#   --repo URL    Clone from another repository. Default: github.com/ravexcode/thunder-ts
#   -h, --help    Show this help.
set -euo pipefail

REPO_SLUG="ravexcode/thunder-ts"
REPO_URL="https://github.com/${REPO_SLUG}.git"
TARGET=""
FRESH=0
SEED=1
CHECK=0

gold() { printf '\033[38;5;178m%s\033[0m\n' "$*"; }
info() { printf '  \033[38;5;178m›\033[0m %s\n' "$*"; }
fail() { printf '\033[31m✗ %s\033[0m\n' "$*" >&2; exit 1; }

usage() { sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 0; }

while [[ $# -gt 0 ]]; do
  case "$1" in
    --fresh) FRESH=1 ;;
    --no-seed) SEED=0 ;;
    --check) CHECK=1 ;;
    --repo) REPO_URL="${2:?--repo needs a URL}"; REPO_SLUG=""; shift ;;
    -h | --help) usage ;;
    -*) fail "Unknown option: $1" ;;
    *) TARGET="$1" ;;
  esac
  shift
done

gold "⚡ ThunderTS installer"

# --- Requirements ----------------------------------------------------
command -v node >/dev/null || fail "Node.js 22+ is required: https://nodejs.org"
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
(( NODE_MAJOR >= 22 )) || fail "Node.js 22+ is required (found $(node -v))."
info "Node $(node -v)"

if ! command -v pnpm >/dev/null; then
  info "pnpm not found, enabling it with corepack"
  command -v corepack >/dev/null || fail "Install pnpm: https://pnpm.io/installation"
  corepack enable pnpm || fail "corepack could not enable pnpm. Install it: npm i -g pnpm"
fi
info "pnpm $(pnpm -v)"

# --- Locate or clone the project -------------------------------------
in_thunder_repo() { [[ -f "$1/pnpm-workspace.yaml" && -d "$1/packages/core" ]]; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -z "$TARGET" ]] && in_thunder_repo "$SCRIPT_DIR/.."; then
  ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
elif [[ -z "$TARGET" ]] && in_thunder_repo "$PWD"; then
  ROOT="$PWD"
else
  TARGET="${TARGET:-thunder-ts}"
  [[ -e "$TARGET" ]] && fail "\"$TARGET\" already exists. Pick another directory name."
  info "Cloning into $TARGET"
  if [[ -n "$REPO_SLUG" ]] && command -v gh >/dev/null && gh auth status >/dev/null 2>&1; then
    gh repo clone "$REPO_SLUG" "$TARGET" -- --depth 1 --quiet
  else
    git clone --depth 1 --quiet "$REPO_URL" "$TARGET" ||
      fail "Clone failed. The repo is private: run 'gh auth login' first, or pass --repo with an SSH URL."
  fi
  ROOT="$(cd "$TARGET" && pwd)"
fi
cd "$ROOT"
info "Project: $ROOT"

if (( FRESH )); then
  info "Starting a fresh git history"
  rm -rf .git
  git init -q -b main
fi

# --- Install ---------------------------------------------------------
info "Installing dependencies"
pnpm install --frozen-lockfile 2>/dev/null || pnpm install

if [[ ! -f apps/api/.env ]]; then
  cp apps/api/.env.example apps/api/.env
  info "Created apps/api/.env"
fi

info "Building @thunderts/core"
pnpm --filter @thunderts/core build >/dev/null

info "Generating the Prisma client and applying migrations"
(cd apps/api && pnpm exec prisma generate >/dev/null && pnpm exec prisma migrate deploy >/dev/null)

if (( SEED )); then
  info "Seeding demo data"
  pnpm --filter @thunderts/api db:seed >/dev/null
fi

if (( FRESH )); then
  git add -A && git commit -qm "Start from ThunderTS" && info "Created the first commit"
fi

if (( CHECK )); then
  info "Running checks"
  pnpm check
fi

echo
gold "⚡ Ready."
echo "  cd ${ROOT}"
echo "  pnpm dev     # web http://localhost:3000, API http://localhost:3001"
