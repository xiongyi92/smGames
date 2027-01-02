#!/usr/bin/env python3
"""迷你游戏平台后端：Python 标准库 HTTP 服务 + JSON 持久化（支持多玩家独立存档）。

启动：python server.py [--host 127.0.0.1] [--port 8000]
"""

from __future__ import annotations

import argparse
import json
import math
import mimetypes
import os
import threading
import time
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlparse

ROOT = Path(__file__).resolve().parent
STATIC_DIR = ROOT / "static"
CATALOG_FILE = ROOT / "games.json"
DATA_DIR = ROOT / "data"
STORE_FILE = DATA_DIR / "store.json"
APK_NAME = "小金游戏厅-手机版.apk"
APK_MIME = "application/vnd.android.package-archive"

# 平台固定玩家：两位小朋友各自保存成绩、收藏与最近玩过
USERS = [
    {"id": "xiongxueyu", "name": "熊学宇", "avatar": "🦊", "color": "#4da3ff"},
    {"id": "xiongxuehao", "name": "熊学浩", "avatar": "🐯", "color": "#ffa94d"},
]
USER_IDS = [u["id"] for u in USERS]
DEFAULT_USER = USER_IDS[0]

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("image/x-icon", ".ico")


class Store:
    """线程安全的多用户 JSON 数据存储。"""

    def __init__(self, path: Path, valid_ids: set[str]):
        self.path = path
        self.valid_ids = valid_ids
        self.lock = threading.Lock()
        self.data = self._load()

    # ---------- 结构 ----------
    def _meta(self, user_id: str) -> dict:
        return next((u for u in USERS if u["id"] == user_id), USERS[0])

    def _empty_user(self, user_id: str) -> dict:
        meta = self._meta(user_id)
        return {
            "id": meta["id"], "name": meta["name"], "avatar": meta["avatar"], "color": meta["color"],
            "scores": {}, "plays": {}, "recent": {}, "favorites": [], "total_plays": 0, "history": [],
        }

    def _empty(self) -> dict:
        return {
            "version": 2,
            "current": DEFAULT_USER,
            "users": {uid: self._empty_user(uid) for uid in USER_IDS},
        }

    @staticmethod
    def _merge_user(dst: dict, src: dict) -> None:
        """把已保存的用户记录合并进默认结构，忽略类型异常字段。"""
        for key in ("scores", "plays", "recent"):
            if isinstance(src.get(key), dict):
                dst[key] = src[key]
        if isinstance(src.get("favorites"), list):
            dst["favorites"] = [x for x in src["favorites"] if isinstance(x, str)]
        if isinstance(src.get("total_plays"), int):
            dst["total_plays"] = max(0, src["total_plays"])
        if isinstance(src.get("history"), list):
            dst["history"] = [x for x in src["history"] if isinstance(x, dict)][-500:]

    def _load(self) -> dict:
        data = self._empty()
        if not self.path.exists():
            return data
        try:
            loaded = json.loads(self.path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return data
        if not isinstance(loaded, dict):
            return data
        if isinstance(loaded.get("users"), dict):
            # 新版多用户存档
            for uid in USER_IDS:
                src = loaded["users"].get(uid)
                if isinstance(src, dict):
                    self._merge_user(data["users"][uid], src)
            if loaded.get("current") in USER_IDS:
                data["current"] = loaded["current"]
        elif any(k in loaded for k in ("scores", "plays", "recent", "favorites")):
            # 旧版单用户存档：整体迁移给第一位玩家（熊学宇），不丢历史记录
            self._merge_user(data["users"][DEFAULT_USER], loaded)
        return data

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(self.data, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp, self.path)

    # ---------- 用户 ----------
    def resolve(self, user_id=None) -> str:
        if isinstance(user_id, str) and user_id in self.data["users"]:
            return user_id
        cur = self.data.get("current")
        return cur if cur in self.data["users"] else DEFAULT_USER

    def user_meta(self, user_id: str) -> dict:
        meta = self._meta(user_id)
        u = self.data["users"][user_id]
        return {
            "id": user_id,
            "name": meta["name"],
            "avatar": meta["avatar"],
            "color": meta["color"],
            "total_plays": int(u.get("total_plays", 0)),
            "games_played": len(u.get("plays", {})),
            "favorites": len(u.get("favorites", [])),
            "best_total": sum(int(v or 0) for v in u.get("scores", {}).values()),
        }

    def users_info(self) -> dict:
        with self.lock:
            return {"users": [self.user_meta(uid) for uid in USER_IDS], "current": self.data["current"]}

    def select_user(self, user_id: str) -> dict:
        uid = self.resolve(user_id)
        with self.lock:
            self.data["current"] = uid
            self.save()
        return self.snapshot(uid)

    def clear_user(self, user_id: str) -> dict:
        uid = self.resolve(user_id)
        with self.lock:
            self.data["users"][uid] = self._empty_user(uid)
            self.save()
        return self.snapshot(uid)

    # ---------- 记录 ----------
    def submit_score(self, user_id: str, game_id: str, score: float, record: dict | None = None) -> dict:
        uid = self.resolve(user_id)
        if not isinstance(score, (int, float)) or not math.isfinite(score):
            raise ValueError("分数无效")
        score = max(0, min(10_000_000, int(round(score))))
        with self.lock:
            user = self.data["users"][uid]
            prev = int(user["scores"].get(game_id, 0))
            user["scores"][game_id] = max(prev, score)
            user["plays"][game_id] = int(user["plays"].get(game_id, 0)) + 1
            user["total_plays"] = int(user["total_plays"]) + 1
            recent = user["recent"].setdefault(game_id, [])
            recent.append({"score": score, "ts": int(time.time())})
            user["recent"][game_id] = recent[-20:]
            if isinstance(record, dict):
                hist = user.setdefault("history", [])
                hist.append(record)
                if len(hist) > 500:
                    del hist[:-500]
            self.save()
            return {
                "user": self.user_meta(uid),
                "game_id": game_id,
                "score": score,
                "best": user["scores"][game_id],
                "plays": user["plays"][game_id],
                "is_new_best": score > prev,
            }

    def history(self, user_id=None, scope: str = "all", limit: int = 200) -> dict:
        """儿童专区 / 应用题的答题历史，按时间倒序返回。"""
        uid = self.resolve(user_id)
        try:
            limit = max(1, min(500, int(limit)))
        except (TypeError, ValueError):
            limit = 200
        with self.lock:
            user = self.data["users"][uid]
            hist = [e for e in user.get("history", []) if isinstance(e, dict)]
            if scope == "kids":
                hist = [e for e in hist if str(e.get("category", "")).startswith("kids-")]
            elif scope == "word":
                hist = [e for e in hist if str(e.get("category", "")).startswith("word-")]
            correct = sum(max(0, int(e.get("correct") or 0)) for e in hist)
            wrong = sum(max(0, int(e.get("wrong") or 0)) for e in hist)
            today0 = int(time.mktime(time.localtime()[:3] + (0, 0, 0, 0, 0, -1)))
            today = sum(1 for e in hist if int(e.get("ts") or 0) >= today0)
            answered = correct + wrong
            return {
                "user": self.user_meta(uid),
                "scope": scope,
                "total": len(hist),
                "entries": list(reversed(hist))[:limit],
                "summary": {
                    "entries": len(hist),
                    "correct": correct,
                    "wrong": wrong,
                    "answered": answered,
                    "rate": round(correct * 100 / answered) if answered else 0,
                    "today": today,
                },
            }

    def clear_history(self, user_id=None) -> dict:
        uid = self.resolve(user_id)
        with self.lock:
            self.data["users"][uid]["history"] = []
            self.save()
            return {"user": self.user_meta(uid), "cleared": True}

    def toggle_favorite(self, user_id: str, game_id: str, favorite: bool) -> dict:
        uid = self.resolve(user_id)
        # 兼容表单 / JSON 里传来的字符串布尔值，"false" 不能当成真
        if isinstance(favorite, str):
            favorite = favorite.strip().lower() not in ("", "0", "false", "no", "off")
        else:
            favorite = bool(favorite)
        with self.lock:
            user = self.data["users"][uid]
            favs = list(user["favorites"])
            if favorite and game_id not in favs:
                favs.append(game_id)
            elif not favorite and game_id in favs:
                favs.remove(game_id)
            user["favorites"] = favs
            self.save()
            return {"user": self.user_meta(uid), "favorites": favs}

    def snapshot(self, user_id=None) -> dict:
        uid = self.resolve(user_id)
        with self.lock:
            snap = json.loads(json.dumps(self.data["users"][uid]))
            # 答题历史走 /api/history 单独拉取，快照不带，避免每次进大厅都传输几百条
            snap.pop("history", None)
            snap["user"] = self.user_meta(uid)
            snap["users"] = [self.user_meta(u) for u in USER_IDS]
            snap["current"] = uid
            return snap


def load_catalog() -> list[dict]:
    with CATALOG_FILE.open(encoding="utf-8") as f:
        return json.load(f)


def find_apk() -> Path | None:
    """手机版 APK：安装目录根目录优先，其次源码目录的 dist/。"""
    for candidate in (ROOT / APK_NAME, ROOT / "dist" / APK_NAME):
        if candidate.is_file():
            return candidate
    return None


class Handler(BaseHTTPRequestHandler):
    store: Store
    catalog: list[dict]
    catalog_map: dict[str, dict]

    server_version = "MiniGamePlatform/2.0"

    def log_message(self, fmt: str, *args) -> None:
        if os.environ.get("SMGAMES_QUIET") != "1":
            super().log_message(fmt, *args)

    def _send(self, status: int, body: bytes, content_type: str, cache: bool = False,
              headers: dict[str, str] | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-cache" if cache else "no-store")
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _json(self, data, status: int = HTTPStatus.OK) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self._send(status, body, "application/json; charset=utf-8")

    def _error(self, status: int, message: str) -> None:
        self._json({"error": message}, status)

    def _send_apk(self) -> None:
        apk = find_apk()
        if apk is None:
            return self._error(HTTPStatus.NOT_FOUND, "手机版安装包暂未生成")
        disposition = (
            f'attachment; filename="smGames-mobile.apk"; '
            f"filename*=UTF-8''{quote(APK_NAME, safe='')}"
        )
        self._send(HTTPStatus.OK, apk.read_bytes(), APK_MIME, cache=True,
                   headers={"Content-Disposition": disposition})

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or 0)
        if length <= 0 or length > 64 * 1024:
            raise ValueError("请求体为空或过大")
        data = json.loads(self.rfile.read(length).decode("utf-8"))
        if not isinstance(data, dict):
            raise ValueError("请求体必须是 JSON 对象")
        return data

    def _req_user(self, payload: dict | None = None) -> str:
        """当前请求对应的玩家：?user= 参数 > X-User-Id 请求头 > 请求体 > 服务端当前玩家。"""
        query = parse_qs(urlparse(self.path).query)
        uid = (query.get("user") or [None])[0]
        if not uid:
            uid = self.headers.get("X-User-Id")
        if not uid and isinstance(payload, dict):
            uid = payload.get("user") or payload.get("user_id")
        return self.store.resolve(uid)

    @staticmethod
    def _history_record(game: dict, score: int, result: dict | None) -> dict | None:
        """只记录儿童专区 / 应用题的答对情况，其他游戏不写历史，避免存档膨胀。"""
        category = str(game.get("category") or "")
        if not (category.startswith("kids-") or category.startswith("word-")):
            return None
        if not isinstance(result, dict):
            result = {}

        def num(value, high, default=0):
            try:
                n = int(round(float(value)))
            except (TypeError, ValueError):
                return default
            return max(0, min(high, n))

        win = bool(result.get("win"))
        duration = num(result.get("duration"), 86400)
        correct = num(result.get("correct"), 1000)
        total = num(result.get("total"), 1000)
        wrong = num(result.get("wrong"), 1000)
        if category.startswith("word-"):
            total = 1
            correct = 1 if win else 0
        else:
            if total < correct:
                total = correct
            if total == 0 and (correct or wrong):
                total = correct + wrong
        entry = {
            "ts": int(time.time()),
            "game_id": game.get("id"),
            "name": game.get("name") or "",
            "category": category,
            "engine": game.get("engine") or "",
            "score": score,
            "win": win,
            "correct": correct,
            "total": total,
            "wrong": wrong,
            "duration": duration,
        }
        cfg = game.get("cfg") if isinstance(game.get("cfg"), dict) else {}
        if cfg.get("topic"):
            entry["topic"] = str(cfg.get("topic"))[:40]
        if category.startswith("word-"):
            if cfg.get("text"):
                entry["question"] = str(cfg.get("text"))[:240]
            entry["answer"] = str(cfg.get("answerText") or cfg.get("answer") or "")[:60]
            if cfg.get("grade"):
                entry["grade"] = cfg.get("grade")
        return entry

    def do_HEAD(self) -> None:
        self.do_GET()

    def do_GET(self) -> None:
        path = unquote(urlparse(self.path).path)
        if path == "/api/health":
            return self._json({"status": "ok", "games": len(self.catalog), "users": len(USER_IDS)})
        if path == "/api/games":
            return self._json({"games": self.catalog, "count": len(self.catalog)})
        if path == "/games.json":
            # 供离线版 / 手机调试直接读取完整目录
            return self._json(self.catalog)
        if path == "/api/users":
            return self._json(self.store.users_info())
        if path == "/api/history":
            query = parse_qs(urlparse(self.path).query)
            scope = (query.get("scope") or ["all"])[0]
            try:
                limit = int((query.get("limit") or ["200"])[0])
            except (TypeError, ValueError):
                limit = 200
            return self._json(self.store.history(self._req_user(), scope, limit))
        if path == "/api/scores":
            return self._json(self.store.snapshot(self._req_user()))
        if path == "/api/stats":
            snap = self.store.snapshot(self._req_user())
            return self._json({
                "user": snap["user"],
                "total_plays": snap["total_plays"],
                "games_played": len(snap["plays"]),
                "favorites": len(snap["favorites"]),
                "total_best": sum(snap["scores"].values()),
            })
        if path.startswith("/api/scores/"):
            game_id = path.split("/", 3)[-1]
            if game_id not in self.catalog_map:
                return self._error(HTTPStatus.NOT_FOUND, "游戏不存在")
            snap = self.store.snapshot(self._req_user())
            return self._json({
                "user": snap["user"],
                "game_id": game_id,
                "best": snap["scores"].get(game_id, 0),
                "plays": snap["plays"].get(game_id, 0),
                "recent": snap["recent"].get(game_id, []),
            })
        if path == "/api/favorites":
            snap = self.store.snapshot(self._req_user())
            return self._json({"user": snap["user"], "favorites": snap["favorites"]})
        if path == "/download/apk":
            return self._send_apk()

        if path == "/" or path == "/index.html":
            rel = Path("index.html")
        elif path.startswith("/static/"):
            rel = Path(path[len("/static/"):])
        elif path == "/favicon.ico":
            rel = Path("favicon.ico")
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

        if path == "/api/users/select":
            uid = str(payload.get("user_id", ""))
            if uid not in USER_IDS:
                return self._error(HTTPStatus.BAD_REQUEST, "玩家不存在")
            return self._json(self.store.select_user(uid))

        if path == "/api/users/clear":
            uid = str(payload.get("user_id", ""))
            if uid not in USER_IDS:
                return self._error(HTTPStatus.BAD_REQUEST, "玩家不存在")
            return self._json(self.store.clear_user(uid))

        if path == "/api/scores":
            game_id = str(payload.get("game_id", ""))
            if game_id not in self.catalog_map:
                return self._error(HTTPStatus.BAD_REQUEST, "游戏不存在")
            try:
                score = float(payload.get("score", 0))
            except (TypeError, ValueError):
                return self._error(HTTPStatus.BAD_REQUEST, "分数无效")
            if not math.isfinite(score):
                return self._error(HTTPStatus.BAD_REQUEST, "分数无效")
            record = self._history_record(self.catalog_map[game_id], int(round(score)), payload.get("result"))
            return self._json(self.store.submit_score(self._req_user(payload), game_id, score, record))

        if path == "/api/history/clear":
            return self._json(self.store.clear_history(self._req_user(payload)))

        if path == "/api/favorites":
            game_id = str(payload.get("game_id", ""))
            if game_id not in self.catalog_map:
                return self._error(HTTPStatus.BAD_REQUEST, "游戏不存在")
            return self._json(self.store.toggle_favorite(self._req_user(payload), game_id, payload.get("favorite", True)))

        return self._error(HTTPStatus.NOT_FOUND, "接口不存在")


def build_server(host: str, port: int, store_file: Path | None = None) -> ThreadingHTTPServer:
    """创建并返回已绑定端口的 HTTP 服务（供 main 与 launcher 复用）。"""
    catalog = load_catalog()
    Handler.catalog = catalog
    Handler.catalog_map = {g["id"]: g for g in catalog}
    Handler.store = Store(store_file or STORE_FILE, set(Handler.catalog_map))
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    return ThreadingHTTPServer((host, port), Handler)


def main() -> None:
    parser = argparse.ArgumentParser(description="迷你游戏平台服务器")
    parser.add_argument("--host", default=os.environ.get("HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    args = parser.parse_args()

    server = build_server(args.host, args.port)
    print(f"小金游戏厅已启动：http://{args.host}:{args.port}  （共 {len(Handler.catalog)} 款游戏 · {len(USERS)} 位玩家）", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n服务已停止", flush=True)
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
