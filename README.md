# home-server

Self-hosted media stack for a clean Debian 13 box: browse, request and stream films/series
straight from Real-Debrid, with no local downloads.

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

Log in everywhere with `ADMIN_USER` / `ADMIN_PASSWORD` from `.env` (Seerr: "Sign in with Jellyfin").
Remotely, use the server's Tailscale name, e.g. `http://<host>:8096` for Jellyfin and `:5055` for Seerr.

To skip the Radarr/Sonarr/Prowlarr login at home, list the names/IPs you use to reach the server in
`TRUSTED_HOSTNAMES` (and set `TRUST_TAILSCALE=true` to count tailnet devices as home), then re-run
`bootstrap.py`. With the list set, the arrs refuse any host name that isn't on it.

## Choices baked into bootstrap.py

- **Quality**: one "4K (1080p fallback)" profile; no remuxes; AI-upscaled releases rejected.
- **Bitrate cap**: `MAX_BITRATE_MBPS` (default 25) sets Radarr/Sonarr max sizes. Playback streams
  from Real-Debrid in real time, so keep it under the server's download speed.
- **Jellyfin**: chapter/trickplay image extraction off (they'd read every file in full from
  Real-Debrid); NVENC transcoding when a GPU is visible.
- **Decypharr**: "hearsay" (P2P gossip of debrid cache state) is off for privacy.

## Paths

Every media-aware container sees `DATA_DIR` (default `/mnt/home-server`) at the same path as the
host, so Decypharr's absolute symlinks resolve everywhere. Decypharr binds it `rshared`, the rest
`rslave`, so the FUSE mount propagates (Linux host only; Docker Desktop on macOS/Windows can't do this).

- `decypharr/`: Real-Debrid mount (leave it alone; empty when Decypharr is down)
- `symlinks/`: Decypharr's download folder
- `media/movies`, `media/tv`: Radarr/Sonarr root folders and Jellyfin libraries

`symlinks/` and `media/` must stay on the same filesystem. Radarr/Sonarr hardlink the symlinks
into the library; if hardlinking fails they would *copy*, which streams the whole file from Real-Debrid.

## Setup from scratch (clean Debian 13)

```bash
# 1. get the repo onto the server (git clone, or ./scripts/sync.sh from another machine)
cd ~/home-server

# 2. packages, Docker, Tailscale, data dirs. Creates .env from .env.example.
#    --nvidia adds the driver + container toolkit and enables docker-compose.nvidia.yml
#    (Jellyfin GPU transcoding); reboot afterwards. Omit it without an NVIDIA GPU.
sudo ./provision.sh --nvidia

# 3. edit .env: PUID/PGID (`id`), TZ, DATA_DIR (biggest disk), ADMIN_USER/ADMIN_PASSWORD,
#    REAL_DEBRID_API_KEY (https://real-debrid.com/apitoken)

# 4. render configs, start everything and wire it together (safe to re-run)
python3 scripts/bootstrap.py

# 5. remote access
sudo tailscale up
```

## Day to day

```bash
./scripts/sync.sh --up      # from your laptop: push repo changes and restart changed services
```

Runtime state (`services/*/config`, `.env`) lives only on the server and is never
overwritten by `sync.sh`. `bootstrap.py` regenerates Decypharr's `config.json` from
`templates/decypharr.config.json` + `.env` on every run.
