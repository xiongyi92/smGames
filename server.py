#!/usr/bin/env python3
"""迷你游戏平台后端：Python 标准库 HTTP 服务 + JSON 持久化。

启动：python server.py [--host 127.0.0.1] [--port 8000]
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import os
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

ROOT = Path(__file__).resolve().parent
STATIC_DIR = ROOT / "static"
CATALOG_FILE = ROOT / "games.json"
DATA_DIR = ROOT / "data"
STORE_FILE = DATA_DIR / "store.json"

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("image/svg+xml", ".svg")


class Store:
    """线程安全的 JSON 数据存储。"""

    def __init__(self, path: Path, valid_ids: set[str]):
        self.path = path
        self.valid_ids = valid_ids
        self.lock = threading.Lock()
        self.data = self._load()

    def _empty(self) -> dict:
        return {"scores": {}, "plays": {}, "recent": {}, "favorites": [], "total_plays": 0}

    def _load(self) -> dict:
        data = self._empty()
        if self.path.exists():
            try:
                loaded = json.loads(self.path.read_text(encoding="utf-8"))
                if isinstance(loaded, dict):
                    for key, default in data.items():
                        if isinstance(loaded.get(key), type(default)):
                            data[key] = loaded[key]
            except (OSError, ValueError):
                pass
        return data

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp, self.path)

    def submit_score(self, game_id: str, score: float) -> dict:
        score = max(0, min(10_000_000, int(round(score))))
        with self.lock:
            prev = int(self.data["scores"].get(game_id, 0))
            self.data["scores"][game_id] = max(prev, score)
            self.data["plays"][game_id] = int(self.data["plays"].get(game_id, 0)) + 1
            self.data["total_plays"] = int(self.data["total_plays"]) + 1
            recent = self.data["recent"].setdefault(game_id, [])
            recent.append({"score": score, "ts": int(time.time())})
            self.data["recent"][game_id] = recent[-20:]
            self.save()
            return {
                "game_id": game_id,
                "score": score,
                "best": self.data["scores"][game_id],
                "plays": self.data["plays"][game_id],
                "is_new_best": score > prev,
            }

    def toggle_favorite(self, game_id: str, favorite: bool) -> dict:
        with self.lock:
            favs = list(self.data["favorites"])
            if favorite and game_id not in favs:
                favs.append(game_id)
            elif not favorite and game_id in favs:
                favs.remove(game_id)
            self.data["favorites"] = favs
            self.save()
            return {"favorites": favs}

    def snapshot(self) -> dict:
        with self.lock:
            return json.loads(json.dumps(self.data))


def load_catalog() -> list[dict]:
    with CATALOG_FILE.open(encoding="utf-8") as f:
        return json.load(f)


class Handler(BaseHTTPRequestHandler):
    store: Store
    catalog: list[dict]
    catalog_map: dict[str, dict]

    server_version = "MiniGamePlatform/1.0"

    def log_message(self, fmt: str, *args) -> None:
        if os.environ.get("SMGAMES_QUIET") != "1":
            super().log_message(fmt, *args)

    def _send(self, status: int, body: bytes, content_type: str, cache: bool = False) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        if not cache:
            self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _json(self, data, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self._send(status, body, "application/json; charset=utf-8")

    def _error(self, status: int, message: str) -> None:
        self._json({"error": message}, status)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > 64 * 1024:
            raise ValueError("请求体为空或过大")
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_HEAD(self) -> None:
        self.do_GET()

    def do_GET(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path == "/api/health":
            return self._json({"status": "ok", "games": len(self.catalog)})
        if path == "/api/games":
            return self._json({"games": self.catalog, "count": len(self.catalog)})
        if path == "/api/scores":
            return self._json(self.store.snapshot())
        if path == "/api/stats":
            snap = self.store.snapshot()
            return self._json({
                "total_plays": snap["total_plays"],
                "games_played": len(snap["plays"]),
                "favorites": len(snap["favorites"]),
                "total_best": sum(snap["scores"].values()),
            })
        if path.startswith("/api/scores/"):
            game_id = path.split("/", 3)[-1]
            if game_id not in self.catalog_map:
                return self._error(HTTPStatus.NOT_FOUND, "游戏不存在")
            snap = self.store.snapshot()
            return self._json({
                "game_id": game_id,
                "best": snap["scores"].get(game_id, 0),
                "plays": snap["plays"].get(game_id, 0),
                "recent": snap["recent"].get(game_id, []),
            })
        if path == "/api/favorites":
            return self._json({"favorites": self.store.snapshot()["favorites"]})

        if path == "/" or path == "/index.html":
            rel = Path("index.html")
        elif path.startswith("/static/"):
            rel = Path(path[len("/static/"):])
        else:
            return self._error(HTTPStatus.NOT_FOUND, "未找到资源")

        # 防止路径穿越
        try:
            full = (STATIC_DIR / rel).resolve()
            full.relative_to(STATIC_DIR.resolve())
        except (ValueError, OSError):
            return self._error(HTTPStatus.FORBIDDEN, "非法路径")
        if not full.is_file():
            return self._error(HTTPStatus.NOT_FOUND, "未找到资源")
        mime = mimetypes.guess_type(full.name)[0] or "application/octet-stream"
        if mime.startswith("text/") or mime in ("application/javascript", "application/json", "image/svg+xml"):
            mime += "; charset=utf-8"
        self._send(HTTPStatus.OK, full.read_bytes(), mime, cache=True)

    def do_POST(self) -> None:
        path = unquote(urlparse(self.path).path)
        try:
            payload = self._read_json()
        except (ValueError, UnicodeDecodeError):
            return self._error(HTTPStatus.BAD_REQUEST, "无效的 JSON 请求体")

        if path == "/api/scores":
            game_id = str(payload.get("game_id", ""))
            if game_id not in self.catalog_map:
                return self._error(HTTPStatus.BAD_REQUEST, "游戏不存在")
            try:
                score = float(payload.get("score", 0))
            except (TypeError, ValueError):
                return self._error(HTTPStatus.BAD_REQUEST, "分数无效")
            return self._json(self.store.submit_score(game_id, score))

        if path == "/api/favorites":
            game_id = str(payload.get("game_id", ""))
            if game_id not in self.catalog_map:
                return self._error(HTTPStatus.BAD_REQUEST, "游戏不存在")
            return self._json(self.store.toggle_favorite(game_id, bool(payload.get("favorite", True))))

        return self._error(HTTPStatus.NOT_FOUND, "接口不存在")


def main() -> None:
    parser = argparse.ArgumentParser(description="迷你游戏平台服务器")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    args = parser.parse_args()

    catalog = load_catalog()
    Handler.catalog = catalog
    Handler.catalog_map = {g["id"]: g for g in catalog}
    Handler.store = Store(STORE_FILE, set(Handler.catalog_map))
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"迷你游戏平台已启动：http://{args.host}:{args.port}  （共 {len(catalog)} 款游戏）", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务已停止", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
