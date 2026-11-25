"""Seerr's player: serves the /play page and hands it a Jellyfin token for the Seerr user.

Seerr's "Play" button links to /play/web/index.html#!/details?id=<Jellyfin item> (Seerr's
Jellyfin external URL is set to /play). The page plays the item straight from Jellyfin.

POST /play/session: checks the browser's Seerr session (its cookie, against Seerr's
/api/v1/auth/me), then signs that user's linked Jellyfin account in through Quick Connect,
approved with the admin API key. The browser only ever sees its own user's token, never the
admin key, and nobody types a second password.
"""

import json
import os
import re
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SEERR = os.environ.get("SEERR_URL", "http://seerr:5055")
JELLYFIN = os.environ.get("JELLYFIN_URL", "http://jellyfin:8096/jellyfin")
API_KEY = os.environ.get("JELLYFIN_API_KEY", "")
STATIC = Path(__file__).resolve().parent / "static"
FILES = {"app.js": "text/javascript", "app.css": "text/css"}


class Error(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def call(method, url, headers, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={**headers, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read()
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        raise Error(e.code, f"{method} {url.split('?')[0]}: {e.code}") from None


def client_auth(device, device_id, token=None):
    auth = f'MediaBrowser Client="Seerr Player", Device="{device}", DeviceId="{device_id}", Version="1.0"'
    return auth + (f', Token="{token}"' if token else "")


def jellyfin_session(cookie, device, device_id):
    if not API_KEY:
        raise Error(503, "JELLYFIN_API_KEY isn't set; run scripts/bootstrap.py")
    try:
        me = call("GET", f"{SEERR}/api/v1/auth/me", {"Cookie": cookie})
    except Error as e:
        raise Error(401, "not signed in to Seerr") if e.status in (401, 403) else e
    user_id = me.get("jellyfinUserId")
    if not user_id:
        raise Error(403, "this Seerr account isn't linked to a Jellyfin user")

    as_client = {"Authorization": client_auth(device, device_id)}
    pending = call("POST", f"{JELLYFIN}/QuickConnect/Initiate", as_client)
    call("POST", f"{JELLYFIN}/QuickConnect/Authorize?code={pending['Code']}&userId={user_id}",
         {"Authorization": f'MediaBrowser Token="{API_KEY}"'})
    auth = call("POST", f"{JELLYFIN}/Users/AuthenticateWithQuickConnect", as_client,
                {"Secret": pending["Secret"]})
    return {"token": auth["AccessToken"], "userId": auth["User"]["Id"],
            "serverId": auth["ServerId"], "seerrUserId": me["id"]}


class Handler(BaseHTTPRequestHandler):
    server_version = "seerr-player"

    def send(self, status, body, content_type="application/json"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store" if content_type == "application/json" else "no-cache")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?")[0]
        name = path.rsplit("/", 1)[-1]
        if path.startswith("/play/assets/") and name in FILES:
            return self.send(200, (STATIC / name).read_bytes(), FILES[name])
        if path == "/play" or path.startswith("/play/"):
            return self.send(200, (STATIC / "index.html").read_bytes(), "text/html; charset=utf-8")
        self.send(404, {"error": "not found"})

    do_HEAD = do_GET

    def do_POST(self):
        if self.path.split("?")[0] != "/play/session":
            return self.send(404, {"error": "not found"})
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length") or 0)) or b"{}")
            device_id = str(body.get("deviceId", ""))
            if not re.fullmatch(r"[A-Za-z0-9-]{8,64}", device_id):
                raise Error(400, "bad deviceId")
            device = re.sub(r"[^\w .()-]", "", str(body.get("device", "")))[:40] or "Browser"
            self.send(200, jellyfin_session(self.headers.get("Cookie", ""), device, device_id))
        except Error as e:
            self.send(e.status, {"error": str(e)})
        except (ValueError, KeyError, OSError) as e:
            self.send(502, {"error": str(e)})

    def log_message(self, fmt, *args):
        if not self.path.startswith("/play/assets/"):
            super().log_message(fmt, *args)


if __name__ == "__main__":
    ThreadingHTTPServer(("", 8000), Handler).serve_forever()
