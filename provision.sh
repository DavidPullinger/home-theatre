#!/usr/bin/env bash
# Provision a fresh Debian 13 (trixie) box to run this stack.
# Idempotent: safe to re-run.
#
#   sudo ./provision.sh            # base: Docker, Tailscale, rsync, data dirs
#   sudo ./provision.sh --nvidia   # + NVIDIA driver & container toolkit (reboot afterwards)
set -euo pipefail

WITH_NVIDIA=false
for arg in "$@"; do
  case "$arg" in
    --nvidia) WITH_NVIDIA=true ;;
    *) echo "unknown option: $arg" >&2; exit 1 ;;
  esac
done

if [[ $EUID -ne 0 ]]; then
  echo "run with sudo" >&2
  exit 1
fi

TARGET_USER="${SUDO_USER:?run via sudo from the account that will run the stack}"
REPO_DIR="$(cd "$(dirname "$0")" && pwd)"
CODENAME="$(. /etc/os-release && echo "$VERSION_CODENAME")"

# DATA_DIR comes from .env so the compose file and the host agree
if [[ ! -f "$REPO_DIR/.env" ]]; then
  cp "$REPO_DIR/.env.example" "$REPO_DIR/.env"
  chown "$TARGET_USER:" "$REPO_DIR/.env"
fi
DATA_DIR="$(grep -E '^DATA_DIR=' "$REPO_DIR/.env" | cut -d= -f2-)"

log() { printf '\n==> %s\n' "$*"; }

log "Base packages + kernel updates"
apt-get update
apt-get full-upgrade -y
# The -amd64 metapackage tracks the newest kernel; per-version headers for an old
# running kernel disappear from the mirror once a new point release lands.
apt-get install -y ca-certificates curl gnupg rsync git jq sqlite3 fuse3 linux-headers-amd64

log "Docker (official repo)"
install -m 0755 -d /etc/apt/keyrings
if [[ ! -f /etc/apt/keyrings/docker.asc ]]; then
  curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
fi
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $CODENAME stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
systemctl enable --now docker
usermod -aG docker "$TARGET_USER"

log "Tailscale (official repo)"
if [[ ! -f /usr/share/keyrings/tailscale-archive-keyring.gpg ]]; then
  curl -fsSL "https://pkgs.tailscale.com/stable/debian/$CODENAME.noarmor.gpg" \
    -o /usr/share/keyrings/tailscale-archive-keyring.gpg
fi
curl -fsSL "https://pkgs.tailscale.com/stable/debian/$CODENAME.tailscale-keyring.list" \
  > /etc/apt/sources.list.d/tailscale.list
apt-get update
apt-get install -y tailscale
systemctl enable --now tailscaled

if $WITH_NVIDIA; then
  log "NVIDIA driver + container toolkit"
  apt-get install -y nvidia-driver firmware-misc-nonfree
  if [[ ! -f /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg ]]; then
    curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey \
      | gpg --dearmor -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
  fi
  curl -fsSL https://nvidia.github.io/libnvidia-container/stable/deb/nvidia-container-toolkit.list \
    | sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#' \
    > /etc/apt/sources.list.d/nvidia-container-toolkit.list
  apt-get update
  apt-get install -y nvidia-container-toolkit
  nvidia-ctk runtime configure --runtime=docker
  systemctl restart docker
  grep -q '^COMPOSE_FILE=' "$REPO_DIR/.env" \
    || echo 'COMPOSE_FILE=docker-compose.yml:docker-compose.nvidia.yml' >> "$REPO_DIR/.env"
  echo "!! Reboot required to load the NVIDIA driver (replaces nouveau)."
fi

log "Data directories under $DATA_DIR"
# Decypharr mounts Real-Debrid at $DATA_DIR/decypharr; it must stay an empty dir on the host.
install -d -o "$TARGET_USER" -g "$TARGET_USER" \
  "$DATA_DIR" "$DATA_DIR/decypharr" "$DATA_DIR/symlinks" \
  "$DATA_DIR/media" "$DATA_DIR/media/movies" "$DATA_DIR/media/tv" "$DATA_DIR/cache"

# Mount propagation from the Decypharr container relies on / being a shared mount
# (systemd's default). Fail loudly if something changed that.
if [[ "$(findmnt -no PROPAGATION --target "$DATA_DIR")" != shared* ]]; then
  echo "!! $DATA_DIR is not on a shared mount; Decypharr's mount will not reach other containers" >&2
  exit 1
fi

log "Done"
cat <<EOF
Next:
  1. Log in to Tailscale:   sudo tailscale up
  2. Log out and back in (docker group), then:
       cd $REPO_DIR && docker compose up -d
EOF
