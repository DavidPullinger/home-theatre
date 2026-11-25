// Seerr's player. Seerr's "Play" button opens /play/web/index.html#!/details?id=<Jellyfin id>:
// films start playing, series show Seerr-style seasons and episodes. Video comes straight from
// Jellyfin (/jellyfin) as the signed-in Seerr user, with a token from /play/session.
"use strict";

const JF = "/jellyfin";
const TICKS = 10_000_000;
const app = document.getElementById("app");

// --- Icons (Heroicons, as in Seerr) -------------------------------------------
const PATHS = {
  play: "M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z",
  pause: "M15.75 5.25v13.5m-7.5-13.5v13.5",
  back: "M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18",
  volume: "M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z",
  muted: "M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z",
  fullscreen: "M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75h-4.5m4.5 0v4.5m0-4.5L15 9m5.25 11.25h-4.5m4.5 0v-4.5m0 4.5L15 15",
  exitFullscreen: "M9 9V4.5M9 9H4.5M9 9 3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5 5.25 5.25",
  next: "M3 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061A1.125 1.125 0 0 1 3 16.811V8.69ZM12.75 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061a1.125 1.125 0 0 1-1.683-.977V8.69Z",
  audio: "m10.5 21 5.25-11.25L21 21m-9-3h7.5M3 5.621a48.474 48.474 0 0 1 6-.371m0 0c1.12 0 2.233.038 3.334.114M9 5.25V3m3.334 2.364C11.176 10.658 7.69 15.08 3 17.502m9.334-12.138c.896.061 1.785.147 2.666.257m-4.589 8.495a18.023 18.023 0 0 1-3.827-5.802",
  subtitles: "M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z",
  check: "m4.5 12.75 6 6 9-13.5",
  rewind: "M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3",
  forward: "m15 15 6-6m0 0-6-6m6 6H9a6 6 0 0 0 0 12h3",
  warn: "M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z",
};
const SOLID_PLAY = "M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z";
const icon = (name, cls = "") =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
const solidPlay = () => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="${SOLID_PLAY}"/></svg>`;

// --- Small helpers --------------------------------------------------------------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const $ = (sel, root = document) => root.querySelector(sel);
const store = {
  get(key) { try { return JSON.parse(localStorage.getItem(`seerrPlayer.${key}`)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(`seerrPlayer.${key}`, JSON.stringify(value)); } catch { /* private mode */ } },
};
const normId = (id) => String(id || "").replace(/-/g, "").toLowerCase();

function clock(seconds) {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds % 60), m = Math.floor(seconds / 60) % 60, h = Math.floor(seconds / 3600);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}
function runtime(ticks) {
  const min = Math.round((ticks || 0) / TICKS / 60);
  return min >= 60 ? `${Math.floor(min / 60)}h ${min % 60}m` : `${min}m`;
}
const image = (id, type = "Primary", width = 600) => `${JF}/Items/${id}/Images/${type}?fillWidth=${width}&quality=90`;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// --- Session: Seerr user -> Jellyfin token ----------------------------------------
const deviceId = store.get("deviceId") || (() => {
  const id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
  store.set("deviceId", id);
  return id;
})();
const deviceName = (() => {
  const ua = navigator.userAgent;
  const browser = /Edg\//.test(ua) ? "Edge" : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Mac OS X/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
})();
let session = null;

const authHeader = () =>
  `MediaBrowser Client="Seerr Player", Device="${deviceName}", DeviceId="${deviceId}", Version="1.0"` +
  (session ? `, Token="${session.token}"` : "");

async function seerrUser() {
  const res = await fetch("/api/v1/auth/me", { credentials: "same-origin" });
  if (res.status === 401 || res.status === 403) {
    location.href = "/login";
    throw new HttpError(401, "Sign in to Seerr first.");
  }
  if (!res.ok) throw new HttpError(res.status, "Seerr didn't answer.");
  return res.json();
}

async function newSession(me) {
  const res = await fetch("/play/session", {
    method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deviceId, device: deviceName }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new HttpError(res.status, body.error || `Couldn't start a Jellyfin session (${res.status}).`);
  session = { ...body, seerrUserId: me.id };
  store.set("session", session);
}

async function ensureSession() {
  const me = await seerrUser();
  if (!me.jellyfinUserId) throw new HttpError(403, "Your Seerr account isn't linked to a Jellyfin user, so there's nothing to play as.");
  const cached = store.get("session");
  if (cached && cached.seerrUserId === me.id && normId(cached.userId) === normId(me.jellyfinUserId)) session = cached;
  else await newSession(me);
}

async function jf(path, { method = "GET", body, keepalive = false, retry = true } = {}) {
  const res = await fetch(JF + path, {
    method, keepalive,
    headers: { Authorization: authHeader(), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && retry) {
    await newSession(await seerrUser());
    return jf(path, { method, body, keepalive, retry: false });
  }
  if (!res.ok) throw new HttpError(res.status, `Jellyfin: ${method} ${path.split("?")[0]} failed (${res.status})`);
  return res.status === 204 ? null : res.json().catch(() => null);
}

// --- Routing ----------------------------------------------------------------------
// Seerr links to #!/details?id=...; we keep that shape for in-app links too.
function route() {
  const hash = location.hash.replace(/^#!?\/?/, "");
  const [page, query = ""] = hash.split("?");
  const params = new URLSearchParams(query);
  return { page: page || "details", id: params.get("id"), season: params.get("season") };
}
function go(hash) {
  history.pushState({ inApp: true }, "", hash);
  render();
}
window.addEventListener("popstate", render);

function seerrUrl(item) {
  const tmdb = item?.ProviderIds?.Tmdb;
  if (!tmdb) return "/";
  return item.Type === "Movie" ? `/movie/${tmdb}` : item.Type === "Series" ? `/tv/${tmdb}` : "/";
}
async function seerrPage(item) {
  if (item.Type === "Episode" || item.Type === "Season") {
    try { return seerrUrl(await jf(`/Items/${item.SeriesId}?userId=${session.userId}`)); } catch { return "/"; }
  }
  return seerrUrl(item);
}
// Back: to the episode list when we came from it. Seerr opens Play in a new tab, so otherwise
// close the tab (back to Seerr where you were); if the browser won't, open the title in Seerr.
async function leave(item) {
  if (history.state?.inApp) return history.back();
  const url = await seerrPage(item);
  if (history.length === 1) {
    window.close();
    await new Promise((r) => setTimeout(r, 300));
  }
  location.href = url;
}

function showError(err, root = app) {
  const html = `<div class="error-box">${icon("warn", "warn")}<h2>Can't play this</h2><p>${esc(err.message || err)}</p>
    <div class="media-actions" style="justify-content:center"><button class="button button-default" data-err="back">${icon("back")}Back</button>
    <button class="button button-primary" data-err="retry">Try again</button></div></div>`;
  if (root === app) app.innerHTML = `<div class="center-screen">${html}</div>`;
  else root.insertAdjacentHTML("beforeend", html);
  const box = root.querySelector(".error-box:last-of-type");
  box.addEventListener("click", (e) => e.stopPropagation());
  box.querySelector('[data-err="retry"]').onclick = () => location.reload();
  box.querySelector('[data-err="back"]').onclick = () => (history.state?.inApp ? history.back() : (location.href = "/"));
}

let player = null;

async function render() {
  if (player) { player.destroy(); player = null; }
  app.onclick = null;
  window.onscroll = null;
  window.scrollTo(0, 0);
  app.innerHTML = `<div class="center-screen"><div class="spinner"></div></div>`;
  const { id, season } = route();
  if (!id) { location.href = "/"; return; }
  try {
    if (!session) await ensureSession();
    const item = await jf(`/Items/${id}?userId=${session.userId}&fields=Overview,Genres,Taglines,ProviderIds,ChildCount`);
    if (item.Type === "Series" || item.Type === "Season") await renderSeries(item, season);
    else player = new Player(item);
  } catch (err) {
    console.error(err);
    showError(err);
  }
}

// --- Series page (Seerr's TV page, with episodes) ----------------------------------
async function renderSeries(item, seasonParam) {
  const series = item.Type === "Season" ? await jf(`/Items/${item.SeriesId}?userId=${session.userId}&fields=Overview,Genres,Taglines,ProviderIds`) : item;
  const uid = session.userId;
  const [seasons, nextUp] = await Promise.all([
    jf(`/Shows/${series.Id}/Seasons?userId=${uid}`).then((r) => r.Items),
    jf(`/Shows/NextUp?seriesId=${series.Id}&userId=${uid}&limit=1&enableResumable=true`).then((r) => r.Items[0]).catch(() => null),
  ]);
  let next = nextUp;
  if (!next) {
    const first = await jf(`/Shows/${series.Id}/Episodes?userId=${uid}&limit=1&fields=Overview`);
    next = first.Items[0];
  }
  let current = (item.Type === "Season" ? item.Id : seasonParam) || next?.SeasonId || seasons.find((s) => s.IndexNumber > 0)?.Id || seasons[0]?.Id;
  if (!seasons.some((s) => s.Id === current)) current = seasons[0]?.Id;
  document.title = `${series.Name} - Seerr`;

  const year = series.ProductionYear ? ` <span class="year">(${series.ProductionYear})</span>` : "";
  const attrs = [
    series.OfficialRating && `<span>${esc(series.OfficialRating)}</span>`,
    `<span>${seasons.length} Season${seasons.length === 1 ? "" : "s"}</span>`,
    series.Genres?.length && `<span>${esc(series.Genres.slice(0, 3).join(", "))}</span>`,
  ].filter(Boolean).join("");
  const resume = next?.UserData?.PlaybackPositionTicks > 0;
  const nextLabel = next ? `${resume ? "Resume" : "Play"} S${next.ParentIndexNumber ?? 0} E${next.IndexNumber ?? 0}` : "";
  const backdrop = series.BackdropImageTags?.length ? image(series.Id, "Backdrop", 1920) : "";

  app.innerHTML = `
    <header class="topbar"><a class="back-link" href="${esc(seerrUrl(series))}">${icon("back")}Seerr</a>
      <span style="flex:1"></span><a href="/"><img class="logo" src="/logo_full.svg" alt="Seerr"></a></header>
    <div class="media-page">
      ${backdrop ? `<div class="media-page-bg" style="background-image:url('${backdrop}')"></div>` : ""}
      <div class="media-header">
        <div class="media-poster"><img src="${image(series.Id, "Primary", 400)}" alt=""></div>
        <div class="media-title"><h1>${esc(series.Name)}${year}</h1><div class="media-attributes">${attrs}</div></div>
        <div class="media-actions">${next ? `<button class="button button-primary" data-play="${next.Id}">${icon("play")}${nextLabel}</button>` : ""}</div>
      </div>
      <div class="media-overview">
        ${series.Taglines?.[0] ? `<p class="tagline">${esc(series.Taglines[0])}</p>` : ""}
        <h2>Overview</h2><p>${esc(series.Overview || "")}</p>
      </div>
      <div class="section-title">Episodes</div>
      <div class="season-tabs">${seasons.map((s) => `<button class="season-tab${s.Id === current ? " active" : ""}" data-season="${s.Id}">${esc(s.Name)}</button>`).join("")}</div>
      <ul class="episodes"><li class="center-screen" style="min-height:8rem"><div class="spinner"></div></li></ul>
    </div>`;

  const topbar = $(".topbar");
  window.onscroll = () => topbar.classList.toggle("scrolled", window.scrollY > 10);

  app.onclick = (e) => {
    const playBtn = e.target.closest("[data-play]");
    if (playBtn) return go(`#!/details?id=${playBtn.dataset.play}`);
    const tab = e.target.closest("[data-season]");
    if (tab) {
      current = tab.dataset.season;
      app.querySelectorAll(".season-tab").forEach((t) => t.classList.toggle("active", t === tab));
      history.replaceState(history.state, "", `#!/details?id=${series.Id}&season=${current}`);
      loadEpisodes();
    }
  };

  async function loadEpisodes() {
    const list = $(".episodes");
    const wanted = current;
    const eps = (await jf(`/Shows/${series.Id}/Episodes?userId=${uid}&seasonId=${wanted}&fields=Overview`)).Items;
    if (wanted !== current) return;
    list.innerHTML = eps.map((ep) => {
      const pos = ep.UserData?.PlaybackPositionTicks || 0;
      const pct = pos && ep.RunTimeTicks ? Math.min(100, (pos / ep.RunTimeTicks) * 100) : 0;
      const thumb = ep.ImageTags?.Primary ? image(ep.Id, "Primary", 480) : backdrop;
      const aired = ep.PremiereDate ? new Date(ep.PremiereDate).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "";
      return `<li class="episode" data-play="${ep.Id}">
        <div class="episode-thumb">${thumb ? `<img loading="lazy" src="${thumb}" alt="">` : ""}
          <div class="play-hover">${solidPlay()}</div>
          ${ep.UserData?.Played ? `<div class="watched">${icon("check")}</div>` : ""}
          ${pct ? `<div class="progress"><div style="width:${pct}%"></div></div>` : ""}</div>
        <div class="episode-info"><h3>${ep.IndexNumber ?? ""}. ${esc(ep.Name)}</h3>
          <div class="meta">${[aired, ep.RunTimeTicks && runtime(ep.RunTimeTicks)].filter(Boolean).join(" · ")}</div>
          <p>${esc(ep.Overview || "")}</p></div></li>`;
    }).join("") || `<li class="meta">No episodes in the library yet.</li>`;
  }
  await loadEpisodes();
}

// --- Device profile: what this browser plays natively --------------------------------
function deviceProfile({ h264Only = false } = {}) {
  const mse = (type) => !!(window.MediaSource && MediaSource.isTypeSupported(type));
  const video = ["h264"];
  if (!h264Only) {
    if (mse('video/mp4; codecs="hvc1.1.6.L120.90"') || mse('video/mp4; codecs="hev1.1.6.L120.90"')) video.push("hevc");
    if (mse('video/mp4; codecs="av01.0.08M.08"')) video.push("av1");
    if (mse('video/mp4; codecs="vp09.00.10.08"')) video.push("vp9");
  }
  const audio = ["aac", "mp3"];
  if (mse('audio/mp4; codecs="ec-3"')) audio.push("eac3");
  if (mse('audio/mp4; codecs="ac-3"')) audio.push("ac3");
  if (mse('audio/mp4; codecs="opus"')) audio.push("opus");
  if (mse('audio/mp4; codecs="flac"')) audio.push("flac");
  return {
    MaxStreamingBitrate: 120_000_000,
    MaxStaticBitrate: 120_000_000,
    DirectPlayProfiles: h264Only ? [] : [
      { Container: "mp4,m4v", Type: "Video", VideoCodec: video.join(","), AudioCodec: audio.join(",") },
      ...(video.includes("vp9") || video.includes("av1") ? [{ Container: "webm", Type: "Video", VideoCodec: video.filter((c) => c === "vp9" || c === "av1").join(","), AudioCodec: "opus,vorbis" }] : []),
    ],
    // mkv and friends: Jellyfin repackages into HLS, copying the video when the browser can decode it.
    TranscodingProfiles: [
      { Container: "mp4", Type: "Video", Protocol: "hls", Context: "Streaming", VideoCodec: video.join(","), AudioCodec: audio.join(","), MaxAudioChannels: "6", MinSegments: 1, BreakOnNonKeyFrames: true },
    ],
    ContainerProfiles: [], CodecProfiles: [],
    SubtitleProfiles: [
      { Format: "vtt", Method: "External" },
      // Picture-based subtitles (PGS, VobSub) get burned in when picked.
      { Format: "pgssub", Method: "Encode" }, { Format: "dvdsub", Method: "Encode" }, { Format: "dvbsub", Method: "Encode" },
    ],
  };
}

// Files often flag a dubbed track as default. With no audio language set in Jellyfin, prefer
// the browser's language when the file has it (null = let Jellyfin pick).
const LANGS = { en: ["eng"], fr: ["fra", "fre"], de: ["deu", "ger"], es: ["spa"], it: ["ita"], pt: ["por"], nl: ["nld", "dut"],
  sv: ["swe"], da: ["dan"], no: ["nor", "nob"], nb: ["nob", "nor"], fi: ["fin"], pl: ["pol"], ja: ["jpn"], ko: ["kor"],
  zh: ["zho", "chi"], af: ["afr"], ru: ["rus"], tr: ["tur"], el: ["ell", "gre"], cs: ["ces", "cze"], hu: ["hun"], ro: ["ron", "rum"] };
async function preferredAudio(item) {
  const audio = (item.MediaStreams || []).filter((s) => s.Type === "Audio");
  if (audio.length < 2) return null;
  try {
    const me = await jf("/Users/Me");
    if (me.Configuration?.AudioLanguagePreference) return null;
  } catch { return null; }
  for (const lang of navigator.languages || [navigator.language]) {
    const codes = LANGS[String(lang).slice(0, 2).toLowerCase()] || [];
    const match = audio.find((s) => s.IsDefault && codes.includes(s.Language)) || audio.find((s) => codes.includes(s.Language));
    if (match) return match.IsDefault ? null : match.Index;
  }
  return null;
}

// --- Player ----------------------------------------------------------------------------
class Player {
  constructor(item) {
    this.item = item;
    this.audioIndex = null;
    this.subIndex = null;       // null = default, -1 = off
    this.h264Only = false;
    this.forceTranscode = false;
    this.fallbacks = 0;
    this.timers = [];
    this.listeners = [];
    this.build();
    this.start().catch((err) => { console.error(err); this.fail(err); });
  }

  on(target, event, fn, opts) { target.addEventListener(event, fn, opts); this.listeners.push([target, event, fn, opts]); }

  get title() {
    const it = this.item;
    return it.Type === "Episode" ? it.SeriesName : it.Name;
  }
  get subtitle() {
    const it = this.item;
    if (it.Type === "Episode") return `S${it.ParentIndexNumber ?? 0}:E${it.IndexNumber ?? 0} · ${it.Name}`;
    return [it.ProductionYear, it.OfficialRating, it.RunTimeTicks && runtime(it.RunTimeTicks)].filter(Boolean).join(" · ");
  }

  build() {
    document.title = `${this.title} - Seerr`;
    app.innerHTML = `
      <div class="player">
        <video playsinline preload="auto"></video>
        <div class="spinner"></div>
        <button class="big-play hidden" aria-label="Play">${solidPlay()}</button>
        <div class="player-top">
          <button class="icon-button" data-act="back" aria-label="Back">${icon("back")}</button>
          <div class="player-titles"><div class="title">${esc(this.title)}</div><div class="subtitle">${esc(this.subtitle)}</div></div>
        </div>
        <div class="player-bottom">
          <div class="seek"><div class="seek-track"><div class="seek-buffered"></div><div class="seek-played"></div><div class="seek-thumb"></div></div><div class="seek-tooltip">0:00</div></div>
          <div class="controls">
            <button class="icon-button" data-act="toggle" aria-label="Play/pause">${icon("play")}</button>
            <button class="icon-button skip" data-act="rewind" aria-label="Back 10 seconds">${icon("rewind")}</button>
            <button class="icon-button skip" data-act="forward" aria-label="Forward 10 seconds">${icon("forward")}</button>
            <div class="volume"><button class="icon-button" data-act="mute" aria-label="Mute">${icon("volume")}</button><input type="range" min="0" max="1" step="0.05" aria-label="Volume"></div>
            <span class="time">0:00 / 0:00</span>
            <span class="spacer"></span>
            <button class="icon-button hidden" data-act="next" aria-label="Next episode" title="Next episode">${icon("next")}</button>
            <button class="icon-button" data-act="audio" aria-label="Audio" title="Audio">${icon("audio")}</button>
            <button class="icon-button" data-act="subs" aria-label="Subtitles" title="Subtitles">${icon("subtitles")}</button>
            <button class="icon-button" data-act="fullscreen" aria-label="Full screen" title="Full screen">${icon("fullscreen")}</button>
          </div>
        </div>
      </div>`;
    this.root = $(".player");
    this.video = $("video", this.root);
    const backdrop = this.item.Type === "Episode" ? image(this.item.Id, "Primary", 1920) : image(this.item.Id, "Backdrop", 1920);
    this.video.poster = backdrop;

    const v = this.video;
    const volume = store.get("volume");
    v.volume = typeof volume === "number" ? volume : 1;
    v.muted = !!store.get("muted");
    $(".volume input", this.root).value = v.volume;

    this.root.addEventListener("click", (e) => this.onClick(e));
    v.addEventListener("dblclick", () => this.toggleFullscreen());
    for (const ev of ["play", "pause", "playing", "waiting", "canplay", "timeupdate", "progress", "durationchange", "volumechange", "seeked", "ended", "error"]) {
      v.addEventListener(ev, (e) => this.onVideo(e));
    }
    $(".volume input", this.root).addEventListener("input", (e) => { v.volume = +e.target.value; v.muted = v.volume === 0; });
    this.on(document, "keydown", (e) => this.onKey(e));
    this.on(document, "fullscreenchange", () => this.updateFullscreen());
    this.on(this.root, "pointermove", () => this.wake());
    this.on(window, "pagehide", () => this.stopReporting(true));
    this.setupSeek();
    this.wake();
  }

  async start() {
    const it = this.item;
    if (it.Type === "Episode") {
      jf(`/Shows/${it.SeriesId}/Episodes?userId=${session.userId}&startItemId=${it.Id}&limit=2`)
        .then((r) => { this.nextEpisode = r.Items.find((e) => e.Id !== it.Id) || null; $('[data-act="next"]', this.root).classList.toggle("hidden", !this.nextEpisode); })
        .catch(() => {});
    }
    this.audioIndex = await preferredAudio(it);
    const pos = it.UserData?.PlaybackPositionTicks || 0;
    const resumeAt = pos && !it.UserData?.Played ? pos / TICKS : 0;
    await this.load(resumeAt);
    if (resumeAt > 30) this.toast(`Resumed at ${clock(resumeAt)}`, "Start over", () => this.seek(0));
  }

  async load(startAt = 0, { keepPaused = false } = {}) {
    await this.stopReporting(false);
    this.teardownMedia();
    this.spinner(true);
    const it = this.item;
    const burnRequested = this.burnIn;
    const info = await jf(`/Items/${it.Id}/PlaybackInfo?userId=${session.userId}`, {
      method: "POST",
      body: {
        UserId: session.userId,
        DeviceProfile: deviceProfile({ h264Only: this.h264Only }),
        MaxStreamingBitrate: 120_000_000,
        AudioStreamIndex: this.audioIndex ?? undefined,
        SubtitleStreamIndex: this.burnIn ? this.subIndex : undefined,
        EnableDirectPlay: !this.forceTranscode && !this.burnIn && this.audioIndex === null,
        EnableDirectStream: true, EnableTranscoding: true,
        AllowVideoStreamCopy: !this.h264Only, AllowAudioStreamCopy: true, AutoOpenLiveStream: true,
      },
    });
    if (info.ErrorCode) throw new Error(`Jellyfin can't play this file (${info.ErrorCode}).`);
    const source = info.MediaSources[0];
    this.source = source;
    this.playSessionId = info.PlaySessionId;
    if (this.audioIndex === null) this.audioIndex = source.DefaultAudioStreamIndex ?? null;
    if (this.subIndex === null) this.subIndex = source.DefaultSubtitleStreamIndex ?? -1;
    if (this.burnIn && !burnRequested) this.subIndex = -1;

    let url;
    if (source.SupportsDirectPlay && !source.TranscodingUrl) {
      this.playMethod = "DirectPlay";
      const q = new URLSearchParams({ static: "true", mediaSourceId: source.Id, deviceId, playSessionId: info.PlaySessionId, ApiKey: session.token });
      if (source.ETag) q.set("Tag", source.ETag);
      url = `${JF}/Videos/${it.Id}/stream.${source.Container.split(",")[0]}?${q}`;
    } else if (source.TranscodingUrl) {
      this.playMethod = source.TranscodeReasons?.length ? "Transcode" : "DirectStream";
      url = JF + source.TranscodingUrl;
    } else {
      throw new Error("Jellyfin found no way to stream this file to this browser.");
    }

    const v = this.video;
    this.duration = (it.RunTimeTicks || source.RunTimeTicks || 0) / TICKS;
    const hls = url.includes(".m3u8");
    if (hls && window.Hls && Hls.isSupported()) {
      this.hls = new Hls({
        startPosition: startAt, maxBufferLength: 30, maxMaxBufferLength: 120, backBufferLength: 60,
        // Subtitles come as <track>s, not from the stream; hls.js would otherwise toggle them too.
        subtitleTrackController: null, subtitleStreamController: null, timelineController: null,
      });
      this.hls.on(Hls.Events.ERROR, (_, data) => this.onHlsError(data));
      this.hls.loadSource(url);
      this.hls.attachMedia(v);
    } else {
      v.src = url;
      if (startAt) v.addEventListener("loadedmetadata", () => { v.currentTime = startAt; }, { once: true });
    }
    this.showSubtitle();
    this.hlsRecovered = false;
    if (!keepPaused) v.play().catch(() => this.showBigPlay(true));
    this.startReporting();
  }

  // Only the chosen subtitle is a <track>: browsers with a captions preference switch the
  // first track on by themselves, so there must be nothing else to pick.
  showSubtitle() {
    const v = this.video;
    for (const t of [...v.querySelectorAll("track")]) t.remove();
    $(".toast.subs", this.root)?.remove();
    const s = this.subtitleStreams().find((x) => x.Index === this.subIndex);
    if (!s || s.DeliveryMethod !== "External" || !s.DeliveryUrl) return;
    const track = document.createElement("track");
    track.kind = "subtitles";
    track.label = s.DisplayTitle || s.Language || `Track ${s.Index}`;
    if (s.Language) track.srclang = s.Language;
    track.src = (s.IsExternalUrl ? "" : JF) + s.DeliveryUrl;
    v.appendChild(track);
    track.track.mode = "showing";
    // Embedded subtitles: Jellyfin reads the whole file from Real-Debrid once to extract them
    // (then caches them), so the first time can take a minute or two.
    const slow = setTimeout(() => this.toast("Loading subtitles… the first time takes a minute or two.", null, null, 0, "subs"), 800);
    const done = (msg) => { clearTimeout(slow); $(".toast.subs", this.root)?.remove(); if (msg) this.toast(msg); };
    track.addEventListener("load", () => done(), { once: true });
    track.addEventListener("error", () => done("Couldn't load those subtitles."), { once: true });
  }

  streams(type) { return (this.source?.MediaStreams || []).filter((s) => s.Type === type); }
  subtitleStreams() { return this.streams("Subtitle"); }
  get burnIn() {
    if (this.subIndex === null || this.subIndex < 0 || !this.source) return false;
    const s = this.subtitleStreams().find((x) => x.Index === this.subIndex);
    return !!s && s.DeliveryMethod !== "External";
  }

  onHlsError(data) {
    if (!data.fatal) return;
    console.warn("hls error", data);
    if (data.type === Hls.ErrorTypes.MEDIA_ERROR && !this.hlsRecovered) {
      this.hlsRecovered = true;
      this.hls.recoverMediaError();
    } else if (data.type === Hls.ErrorTypes.NETWORK_ERROR && !this.hlsRecovered) {
      this.hlsRecovered = true;
      this.hls.startLoad();
    } else {
      this.fallback();
    }
  }

  // The browser choked on what Jellyfin sent: ask for a full H.264 transcode instead.
  fallback() {
    const at = this.video.currentTime || 0;
    if (this.fallbacks === 0) { this.forceTranscode = true; }
    else if (this.fallbacks === 1) { this.forceTranscode = true; this.h264Only = true; }
    else return this.fail(new Error("This browser couldn't play the stream, even after converting it."));
    this.fallbacks += 1;
    this.load(at).catch((err) => this.fail(err));
  }

  fail(err) {
    this.spinner(false);
    this.teardownMedia();
    for (const box of this.root.querySelectorAll(".error-box")) box.remove();
    showError(err, this.root);
  }

  // --- Reporting to Jellyfin (resume points, watched state, "now playing") ---
  report(path, extra = {}, keepalive = false) {
    if (!this.playSessionId) return Promise.resolve();
    const v = this.video;
    return jf(path, {
      method: "POST", keepalive, retry: !keepalive,
      body: {
        ItemId: this.item.Id, MediaSourceId: this.source?.Id, PlaySessionId: this.playSessionId,
        PositionTicks: Math.round((v.currentTime || 0) * TICKS), IsPaused: v.paused, IsMuted: v.muted,
        VolumeLevel: Math.round(v.volume * 100), PlayMethod: this.playMethod, CanSeek: true,
        AudioStreamIndex: this.audioIndex ?? undefined, SubtitleStreamIndex: this.subIndex ?? -1, ...extra,
      },
    }).catch((err) => console.warn("report failed", err));
  }
  startReporting() {
    this.reported = false;
    clearInterval(this.progressTimer);
    this.progressTimer = setInterval(() => { if (this.reported && !this.video.paused) this.report("/Sessions/Playing/Progress", { EventName: "TimeUpdate" }); }, 10_000);
  }
  async stopReporting(keepalive) {
    clearInterval(this.progressTimer);
    if (!this.reported || !this.playSessionId) return;
    this.reported = false;
    // Both at once: when the page is going away there's no time to wait for the first.
    await Promise.all([
      this.report("/Sessions/Playing/Stopped", {}, keepalive),
      jf(`/Videos/ActiveEncodings?deviceId=${encodeURIComponent(deviceId)}&playSessionId=${this.playSessionId}`,
        { method: "DELETE", keepalive, retry: false }).catch(() => {}),
    ]);
  }

  teardownMedia() {
    if (this.hls) { this.hls.destroy(); this.hls = null; }
    const v = this.video;
    v.removeAttribute("src");
    v.load();
  }

  destroy() {
    this.stopReporting(true);
    this.teardownMedia();
    for (const t of this.timers) clearTimeout(t);
    clearInterval(this.countdown);
    clearTimeout(this.idleTimer);
    for (const [target, event, fn, opts] of this.listeners) target.removeEventListener(event, fn, opts);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  // --- UI ---
  spinner(on) { $(".spinner", this.root).classList.toggle("hidden", !on); }
  showBigPlay(on) { $(".big-play", this.root).classList.toggle("hidden", !on); }

  wake() {
    this.root.classList.remove("idle");
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      if (!this.video.paused && !$(".menu", this.root)) this.root.classList.add("idle");
    }, 3000);
  }

  toast(text, action, fn, ms = 8000, cls = "") {
    $(".toast", this.root)?.remove();
    this.root.insertAdjacentHTML("beforeend", `<div class="toast ${cls}"><span>${esc(text)}</span>${action ? `<button class="button button-default">${esc(action)}</button>` : ""}</div>`);
    const el = $(".toast", this.root);
    if (action) $("button", el).onclick = (e) => { e.stopPropagation(); el.remove(); fn(); };
    if (ms) this.timers.push(setTimeout(() => el.remove(), ms));
  }

  onClick(e) {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (e.target.closest(".menu")) return;
    const openMenu = $(".menu", this.root);
    openMenu?.remove();
    e.target.closest("button")?.blur();
    if (openMenu && !act) return;
    const v = this.video;
    switch (act) {
      case "back": return leave(this.item);
      case "toggle": return this.toggle();
      case "rewind": return this.seek(v.currentTime - 10);
      case "forward": return this.seek(v.currentTime + 10);
      case "mute": v.muted = !v.muted; if (!v.muted && v.volume === 0) v.volume = 0.5; return;
      case "fullscreen": return this.toggleFullscreen();
      case "next": return this.playNext();
      case "audio": return this.openMenu("audio");
      case "subs": return this.openMenu("subs");
    }
    if (e.target === v || e.target.closest(".big-play")) this.toggle();
  }

  onKey(e) {
    if (e.target.closest?.("input") && e.key !== " ") return;
    const v = this.video;
    const keys = {
      " ": () => this.toggle(), k: () => this.toggle(),
      ArrowLeft: () => this.seek(v.currentTime - 10), ArrowRight: () => this.seek(v.currentTime + 10),
      j: () => this.seek(v.currentTime - 10), l: () => this.seek(v.currentTime + 10),
      ArrowUp: () => { v.volume = Math.min(1, v.volume + 0.1); v.muted = false; },
      ArrowDown: () => { v.volume = Math.max(0, v.volume - 0.1); },
      m: () => { v.muted = !v.muted; }, f: () => this.toggleFullscreen(),
      c: () => this.cycleSubtitles(), n: () => this.nextEpisode && this.playNext(),
      Escape: () => $(".menu", this.root)?.remove(),
    };
    const fn = keys[e.key];
    if (!fn || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    fn();
    this.wake();
  }

  onVideo(e) {
    const v = this.video;
    switch (e.type) {
      case "play": case "pause":
        $('[data-act="toggle"]', this.root).innerHTML = icon(v.paused ? "play" : "pause");
        this.showBigPlay(v.paused && !v.ended);
        if (this.reported) this.report("/Sessions/Playing/Progress", { EventName: v.paused ? "Pause" : "Unpause" });
        this.wake();
        break;
      case "playing":
        this.spinner(false);
        this.showBigPlay(false);
        if (!this.reported) { this.reported = true; this.report("/Sessions/Playing"); }
        break;
      case "waiting": this.spinner(true); break;
      case "canplay": this.spinner(false); break;
      case "seeked": if (this.reported) this.report("/Sessions/Playing/Progress", { EventName: "TimeUpdate" }); break;
      case "volumechange":
        $('[data-act="mute"]', this.root).innerHTML = icon(v.muted || v.volume === 0 ? "muted" : "volume");
        $(".volume input", this.root).value = v.muted ? 0 : v.volume;
        store.set("volume", v.volume); store.set("muted", v.muted);
        break;
      case "ended": this.onEnded(); break;
      case "error":
        if (!this.hls && v.error) { console.warn("video error", v.error); this.fallback(); }
        break;
    }
    if (e.type === "timeupdate" || e.type === "progress" || e.type === "durationchange") this.updateTime();
  }

  get total() { return isFinite(this.video.duration) && this.video.duration > 0 ? this.video.duration : this.duration; }

  updateTime() {
    if (this.dragging) return;
    const v = this.video, total = this.total || 0;
    const pct = total ? (v.currentTime / total) * 100 : 0;
    $(".seek-played", this.root).style.width = `${pct}%`;
    $(".seek-thumb", this.root).style.left = `${pct}%`;
    let buffered = 0;
    for (let i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= v.currentTime + 1) buffered = Math.max(buffered, v.buffered.end(i));
    $(".seek-buffered", this.root).style.width = `${total ? Math.min(100, (buffered / total) * 100) : 0}%`;
    $(".time", this.root).textContent = `${clock(v.currentTime)} / ${clock(total)}`;
  }

  setupSeek() {
    const bar = $(".seek", this.root), tip = $(".seek-tooltip", this.root);
    const frac = (e) => { const r = bar.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)); };
    const preview = (e) => {
      const f = frac(e);
      tip.textContent = clock(f * (this.total || 0));
      tip.style.left = `${f * 100}%`;
      if (this.dragging) {
        $(".seek-played", this.root).style.width = `${f * 100}%`;
        $(".seek-thumb", this.root).style.left = `${f * 100}%`;
      }
    };
    bar.addEventListener("pointermove", preview);
    bar.addEventListener("pointerdown", (e) => { this.dragging = true; bar.classList.add("dragging"); bar.setPointerCapture(e.pointerId); preview(e); });
    bar.addEventListener("pointerup", (e) => {
      if (!this.dragging) return;
      this.dragging = false; bar.classList.remove("dragging");
      this.seek(frac(e) * (this.total || 0));
    });
  }

  seek(t) {
    const v = this.video;
    v.currentTime = Math.max(0, Math.min(t, (this.total || t) - 0.5));
    this.updateTime();
    this.wake();
  }

  toggle() {
    const v = this.video;
    if (v.paused || v.ended) v.play().catch(() => {}); else v.pause();
  }

  toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (this.root.requestFullscreen) this.root.requestFullscreen().catch(() => {});
    else if (this.video.webkitEnterFullscreen) this.video.webkitEnterFullscreen();
  }
  updateFullscreen() {
    $('[data-act="fullscreen"]', this.root).innerHTML = icon(document.fullscreenElement ? "exitFullscreen" : "fullscreen");
  }

  openMenu(kind) {
    const existing = $(".menu", this.root);
    if (existing) { existing.remove(); if (existing.dataset.kind === kind) return; }
    let title, options;
    if (kind === "audio") {
      title = "Audio";
      options = this.streams("Audio").map((s) => ({ value: s.Index, label: s.DisplayTitle || s.Language || `Track ${s.Index}`, selected: s.Index === this.audioIndex }));
    } else {
      title = "Subtitles";
      options = [{ value: -1, label: "Off", selected: this.subIndex === -1 || this.subIndex === null },
        ...this.subtitleStreams().map((s) => ({ value: s.Index, label: (s.DisplayTitle || s.Language || `Track ${s.Index}`) + (s.DeliveryMethod !== "External" ? " (burned in)" : ""), selected: s.Index === this.subIndex }))];
    }
    if (options.length === 0 || (kind === "subs" && options.length === 1)) options.push({ value: null, label: `No ${title.toLowerCase()} tracks`, disabled: true });
    this.root.insertAdjacentHTML("beforeend", `<div class="menu" data-kind="${kind}"><h4>${title}</h4>${options.map((o) =>
      `<button ${o.disabled ? "disabled" : ""} class="${o.selected ? "selected" : ""}" data-value="${o.value}">${icon("check", "check")}<span>${esc(o.label)}</span></button>`).join("")}</div>`);
    const menu = $(".menu", this.root);
    menu.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-value]");
      if (!btn || btn.disabled || btn.dataset.value === "null") return;
      menu.remove();
      const value = +btn.dataset.value;
      if (kind === "audio") this.setAudio(value); else this.setSubtitle(value);
    });
  }

  setAudio(index) {
    if (index === this.audioIndex) return;
    this.audioIndex = index;
    const at = this.video.currentTime;
    this.load(at, { keepPaused: this.video.paused }).catch((err) => this.fail(err));
  }

  setSubtitle(index) {
    if (index === this.subIndex) return;
    const wasBurned = this.burnIn;
    this.subIndex = index;
    if (wasBurned || this.burnIn) {
      const at = this.video.currentTime;
      this.load(at, { keepPaused: this.video.paused }).catch((err) => this.fail(err));
    } else {
      this.showSubtitle();
      if (this.reported) this.report("/Sessions/Playing/Progress", { EventName: "SubtitleTrackChange" });
    }
  }

  cycleSubtitles() {
    const text = this.subtitleStreams().filter((s) => s.DeliveryMethod === "External").map((s) => s.Index);
    const order = [-1, ...text];
    this.setSubtitle(order[(order.indexOf(this.subIndex) + 1) % order.length]);
  }

  playNext() {
    if (!this.nextEpisode) return;
    history.replaceState(history.state, "", `#!/details?id=${this.nextEpisode.Id}`);
    render();
  }

  onEnded() {
    this.stopReporting(false);
    if (!this.nextEpisode) { leave(this.item); return; }
    const ep = this.nextEpisode;
    let left = 10;
    this.root.insertAdjacentHTML("beforeend", `<div class="up-next">
      <img src="${image(ep.Id, "Primary", 640)}" alt="">
      <div class="body"><div class="label">Up next in <span class="count">${left}</span></div>
        <div class="name">S${ep.ParentIndexNumber ?? 0}:E${ep.IndexNumber ?? 0} · ${esc(ep.Name)}</div>
        <div class="actions"><button class="button button-primary" data-up="play">${icon("play")}Play now</button><button class="button button-default" data-up="cancel">Cancel</button></div></div></div>`);
    const card = $(".up-next", this.root);
    this.countdown = setInterval(() => {
      left -= 1;
      $(".count", card).textContent = left;
      if (left <= 0) { clearInterval(this.countdown); this.playNext(); }
    }, 1000);
    card.addEventListener("click", (e) => {
      e.stopPropagation();
      const act = e.target.closest("[data-up]")?.dataset.up;
      if (act === "play") { clearInterval(this.countdown); this.playNext(); }
      if (act === "cancel") { clearInterval(this.countdown); card.remove(); }
    });
  }
}

render();
