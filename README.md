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

Caddy serves everything on port 80, one path per app, so `http://<server>/` works the same
on the LAN (`<server>.local`) and over Tailscale (`<server>` or its `.ts.net` name):

| Path | Service | Purpose |
|---|---|---|
| `/` | Seerr ([Sightseerr](https://github.com/DavidPullinger/sightseerr)) | Discover, request and watch (Seerr with a built-in player) |
| `/jellyfin` | Jellyfin | Library + playback (also on port 8096 for TV/phone apps) |
| `/radarr`, `/sonarr` | Radarr / Sonarr | Movies / series automation |
| `/prowlarr` | Prowlarr | Indexers, synced to Radarr/Sonarr |
| `/decypharr` | Decypharr | Fake qBittorrent → Real-Debrid, FUSE mount (WebDAV at `/decypharr/webdav/`) |
| (internal) | FlareSolverr | Cloudflare bypass for some indexers |
| (internal) | queue-cleaner | Replaces downloads Real-Debrid dropped or never started (`scripts/queue_cleaner.py`) |

Log in everywhere with `ADMIN_USER` / `ADMIN_PASSWORD` from `.env` (Seerr: "Sign in with Jellyfin").
Seerr's "Open in Radarr/Sonarr" and "Play on Jellyfin" links are relative, so they work under
whichever name you opened Seerr with. Keep port 80 off the internet (no router port forwarding).

To skip the Radarr/Sonarr/Prowlarr login, list the names/IPs you use to reach the server in
`TRUSTED_HOSTNAMES` and re-run `bootstrap.py`. Behind Caddy every LAN or tailnet client counts as
local; with the list set, the arrs refuse any host name that isn't on it.

## Watching

The request UI is [Sightseerr](https://github.com/DavidPullinger/sightseerr), a fork of Seerr with
playback built in (image `ghcr.io/davidpullinger/sightseerr:latest`). It still runs as the `seerr`
service, so its config, URLs and the rest of this README are unchanged:

- **Continue Watching** at the top of Discover: films and episodes in progress, then the next
  episode of series you're watching. Click one to play.
- **Play / Resume** on film and series pages ("Resume S1 E3"), **Play** on title cards (hover),
  and Play with a progress bar and Watched tick on every episode in the season list.
- The player opens full screen over Seerr: audio and subtitle tracks, full screen, next episode
  with an "Up next" countdown, keyboard (space, ←/→ 10 s, ↑/↓ volume, F, M, C subtitles, N next).
- Options in `.env` (apply with `docker compose up -d seerr`): `WATCH_BLUR_UNWATCHED` blurs
  unwatched episodes in the season list; `WATCH_NEXT_UP_BEFORE_END` shows "Up next" that many
  seconds before the end (0 = at the end); `WATCH_NEXT_UP_COUNTDOWN` is its countdown (default 10).

There's no second login. Seerr signs your linked Jellyfin account in through Quick Connect
(bootstrap turns it on), approved with Seerr's own Jellyfin API key, which stays on the server.
Progress and watched state are saved in Jellyfin, so Jellyfin's TV/phone apps pick up where you stopped.

Video comes from Jellyfin as-is where the browser can decode it: mkv files are repackaged to
HLS with the video copied, and only the audio converted if needed (e.g. E-AC-3 → AAC on Chrome).
Embedded subtitles are the exception: the first time you turn one on, Jellyfin reads the whole
file from Real-Debrid to extract them (a couple of minutes for an episode), then caches them.

Jellyfin's own UI stays at `/jellyfin` for admin. To go back to upstream Seerr, set
`SEERR_IMAGE=ghcr.io/seerr-team/seerr:latest` in `.env` and run `docker compose up -d seerr`.

## Choices baked into bootstrap.py

- **Quality**: one "4K (1080p fallback)" profile; no remuxes; AI-upscaled releases rejected.
- **Minimum seeders**: `MIN_SEEDERS` (default 5), via Prowlarr's app profile. Indexer counts can
  be stale or made up, so a grab can sit at 0% for good (not cached on Real-Debrid, nobody
  sharing it). The `queue-cleaner` replaces a download that has made no progress for
  `STALL_MINUTES` (default 30; 0 turns it off), the same way as dropped torrents below.
- **Dropped torrents**: Real-Debrid deletes uncached torrents it can't fetch (no reachable seeders),
  which Radarr/Sonarr show as "qBittorrent is reporting an error" and never retry. The
  `queue-cleaner` container checks both queues every 5 minutes; if an item still shows that error
  after 10, it removes it with "Blocklist Release" so the arr searches for another release.
  See what it did with `docker logs queue-cleaner`.
- **Refused torrents**: Real-Debrid refuses some torrents outright (taken down; Decypharr answers
  451). Radarr/Sonarr try the other releases they found, but after that they only look at newly
  posted ones, so an episode can stay missing. The `queue-cleaner` also runs "Search all missing"
  in both once a day (`MISSING_SEARCH_HOURS`, default 24; 0 turns it off).
- **Bitrate cap**: `MAX_BITRATE_MBPS` (default 25) sets Radarr/Sonarr max sizes. Playback streams
  from Real-Debrid in real time, so keep it under the server's download speed.
- **Jellyfin**: chapter/trickplay image extraction off (they'd read every file in full from
  Real-Debrid); NVENC transcoding when a GPU is visible.
- **Decypharr**: "hearsay" (P2P gossip of debrid cache state) is off for privacy. No torrent
  `limit`: with one set, the mount shows only that many of the newest Real-Debrid torrents, and
  older library files vanish (broken symlinks) as new ones arrive.

## Notifications

Phone notifications go through [ntfy](https://ntfy.sh). `bootstrap.py` puts a random
`NTFY_TOPIC` in `.env` and prints it at the end. Install the ntfy app (iOS/Android) and subscribe
to that topic on `NTFY_URL` (ntfy.sh by default). Anyone who knows the topic can read it, so
keep it to yourself. You get:

- **Radarr/Sonarr**: a download that needs a manual import (e.g. "Unable to parse file"), and
  health errors.
- **Seerr**: a request that failed.
- **queue-cleaner**: each download it replaced (low priority, so it arrives silently).

`NTFY_TOPIC=off` and a bootstrap run turn notifications off. For your own ntfy server, set `NTFY_URL`
(and `NTFY_TOKEN` if it needs a login).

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
HOST=user@myserver ./scripts/sync.sh --up   # from another machine: push repo changes, restart changed services
docker restart caddy        # on the server, after editing Caddyfile
```

Runtime state (`services/*/config`, `.env`) lives only on the server and is never
overwritten by `sync.sh`. `bootstrap.py` regenerates Decypharr's `config.json` from
`templates/decypharr.config.json` + `.env` on every run.

## Decypharr hung

If the library stops playing and `docker ps` shows decypharr unhealthy (or it won't start:
"could not delete stale containerd task object"), its FUSE mount is stuck, typically after
stopping it while something was reading from it. Release the mount and its connection, then start it:

```bash
sudo umount -l /mnt/home-server/decypharr        # your DATA_DIR/decypharr
ls /sys/fs/fuse/connections/                     # the stuck connection's number, e.g. 63
echo 1 | sudo tee /sys/fs/fuse/connections/63/abort
docker compose up -d decypharr
```
