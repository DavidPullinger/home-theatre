#!/usr/bin/env bash
# Push the repo (not runtime state) from this machine to the server.
#   ./scripts/sync.sh            # copy files
#   ./scripts/sync.sh --up       # copy files, then `docker compose up -d` on the server
set -euo pipefail

HOST="${HOST:-user@myserver.local}"
REMOTE_DIR="${REMOTE_DIR:-/home/user/home-server}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# services/*/config, .env and cache/ are owned by the server once it is running:
# never overwrite them from here.
rsync -av --delete \
  --exclude '.git/' --exclude '.DS_Store' --exclude 'temp_sudo_pw' \
  --exclude '.env' --exclude 'cache/' --exclude 'media/' \
  --filter 'P services/*/config/' --exclude 'services/*/config/' \
  --filter 'P .env' --filter 'P cache/' \
  "$ROOT/" "$HOST:$REMOTE_DIR/"

if [[ "${1:-}" == "--up" ]]; then
  ssh "$HOST" "cd '$REMOTE_DIR' && docker compose up -d"
fi
