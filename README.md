# home-server

Self-hosted media stack for a clean Debian 13 box: browse, request and stream
films/series straight from Real-Debrid, with no local downloads.

```
Seerr ──request──▶ Radarr / Sonarr ──search──▶ Prowlarr (+FlareSolverr)
                         │
                         ▼ qBittorrent API
                     Decypharr ──▶ Real-Debrid
                         │  FUSE mount  ${DATA_DIR}/decypharr
                         │  symlinks    ${DATA_DIR}/symlinks/{radarr,sonarr}
                         ▼
             Radarr/Sonarr import (hardlink the symlink)
                         │
                         ▼  ${DATA_DIR}/media/{movies,tv}
                      Jellyfin ──stream──▶ clients (LAN / Tailscale)
```

## Services

| Service | Port | Purpose |
|---|---|---|
| Jellyfin | 8096 | Library + playback |
| Seerr | 5055 | Discover & request |
| Radarr / Sonarr | 7878 / 8989 | Movies / series automation |
| Prowlarr | 9696 | Indexers, synced to Radarr/Sonarr |
| FlareSolverr | 8191 | Cloudflare bypass for some indexers |
| Decypharr | 8282 | Fake qBittorrent → Real-Debrid, FUSE mount (WebDAV at `/webdav/`) |

## Paths

Every media-aware container sees `DATA_DIR` (default `/mnt/home-server`) at the same path as the
host, so Decypharr's absolute symlinks resolve everywhere. Decypharr binds it `rshared`, the rest
`rslave`, so the FUSE mount propagates (Linux host only; Docker Desktop on macOS/Windows can't do this).

- `decypharr/`: Real-Debrid mount (leave it alone; empty when Decypharr is down)
- `symlinks/`: Decypharr's download folder
- `media/movies`, `media/tv`: Radarr/Sonarr root folders and Jellyfin libraries

`symlinks/` and `media/` must stay on the same filesystem. Radarr/Sonarr hardlink the symlinks
into the library; if hardlinking fails they would *copy*, which streams the whole file from Real-Debrid.

## Setup from scratch

```bash
# on the server
git clone … ~/home-server   # or ./scripts/sync.sh from the Mac
cd ~/home-server
sudo ./provision.sh --nvidia      # Docker, Tailscale, NVIDIA toolkit, data dirs; reboot after --nvidia
sudo tailscale up
cp templates/decypharr.config.json services/decypharr/config/config.json   # fill in RD key etc.
docker compose up -d
```

## Day to day

```bash
./scripts/sync.sh --up      # from the Mac: push repo changes and restart changed services
```

Runtime state (`services/*/config`, `.env`, `cache/`) lives only on the server and is never
overwritten by `sync.sh`.
