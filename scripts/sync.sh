#!/usr/bin/env bash
# Push the repo (not runtime state) from this machine to the server.
#   HOST=user@server ./scripts/sync.sh         # copy files
#   HOST=user@server ./scripts/sync.sh --up    # copy files, then `docker compose up -d` on the server
# HOST is anything `ssh` accepts (an ~/.ssh/config alias works). REMOTE_DIR defaults to
# home-server in that user's home directory.
set -euo pipefail

HOST="${HOST:?set HOST to the server, e.g. HOST=user@myserver.local}"
REMOTE_DIR="${REMOTE_DIR:-home-server}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# services/*/config, .env and cache/ are owned by the server once it is running:
# never overwrite them from here.
rsync -av --delete \
  --exclude '.git/' --exclude '.DS_Store' --exclude '.claude/' --exclude 'temp_sudo_pw' \
  --exclude '.env' --exclude 'cache/' --exclude 'media/' \
  --filter 'P services/*/config/' --exclude 'services/*/config/' \
  --filter 'P .env' --filter 'P cache/' \
  "$ROOT/" "$HOST:$REMOTE_DIR/"

if [[ "${1:-}" == "--up" ]]; then
  ssh "$HOST" "cd '$REMOTE_DIR' && docker compose up -d"
fi
