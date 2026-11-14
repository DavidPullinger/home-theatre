#!/usr/bin/env bash
# Prompt for the shared admin password and store it in .env (never echoed).
set -euo pipefail
ENV_FILE="$(cd "$(dirname "$0")/.." && pwd)/.env"

read -rsp "Admin password: " pw; echo
read -rsp "Again: " pw2; echo
[[ "$pw" == "$pw2" && -n "$pw" ]] || { echo "passwords differ or empty" >&2; exit 1; }
# Single-quoted so docker compose doesn't try to interpolate any "$" in it.
[[ "$pw" != *"'"* ]] || { echo "password can't contain a single quote" >&2; exit 1; }

tmp="$(mktemp)"
grep -v '^ADMIN_PASSWORD=' "$ENV_FILE" > "$tmp" || true
printf "ADMIN_PASSWORD='%s'\n" "$pw" >> "$tmp"
install -m 600 "$tmp" "$ENV_FILE"
rm -f "$tmp"
echo "Saved to $ENV_FILE"
