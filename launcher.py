#!/usr/bin/env python3
"""小金游戏厅启动器：双击运行后自动启动本地服务，并用默认浏览器打开游戏大厅。

特点：
- 若已有游戏厅在运行（默认 8000 端口），直接打开浏览器，不重复启动；
- 端口被其它程序占用时，自动换一个空闲端口；
- 服务运行在当前进程内：关闭控制台窗口即退出，不留后台残留进程；
- 仅依赖 Python 标准库，无需安装任何第三方包。
"""

from __future__ import annotations

import argparse
import json
import os
import socket
import sys
import threading
import time
import urllib.request
import webbrowser
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("SMGAMES_QUIET", "1")

TITLE = "小金游戏厅"


def probe(host: str, port: int, timeout: float = 0.6) -> bool:
    """探测指定端口是否已是小金游戏厅服务。"""
    try:
        url = f"http://{host}:{port}/api/health"
        with urllib.request.urlopen(url, timeout=timeout) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("status") == "ok" and isinstance(data.get("games"), int)
    except Exception:
        return False


def port_free(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        try:
            s.bind((host, port))
            return True
        except OSError:
            return False


def pick_port(host: str, preferred: int) -> int:
    for port in range(preferred, preferred + 30):
        if port_free(host, port):
            return port
    return preferred


def lan_ip() -> str:
    """取本机在局域网中的 IPv4 地址，取不到则返回空串。"""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
        return "" if ip.startswith("127.") else ip
    except Exception:
        return ""


def open_when_ready(url: str, host: str, port: int, timeout: float = 20.0) -> None:
    """后台等待服务就绪后打开浏览器，避免浏览器抢在服务前面。"""
    def run() -> None:
        deadline = time.time() + timeout
        while time.time() < deadline:
            if probe(host, port, timeout=0.4):
                try:
                    webbrowser.open(url)
                except Exception:
                    pass
                return
            time.sleep(0.15)
        print(f"服务启动超时，请手动在浏览器打开：{url}")
    threading.Thread(target=run, daemon=True).start()


def set_title(title: str) -> None:
    try:
        import ctypes
        ctypes.windll.kernel32.SetConsoleTitleW(title)  # type: ignore[attr-defined]
    except Exception:
        pass


def main() -> int:
    parser = argparse.ArgumentParser(description="小金游戏厅启动器")
    parser.add_argument("--host", default="0.0.0.0", help="监听地址，默认 0.0.0.0 供局域网访问")
    parser.add_argument("--browse-host", default="127.0.0.1", help="本机浏览器访问地址")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--no-browser", action="store_true", help="只启动服务，不自动打开浏览器")
    args = parser.parse_args()

    set_title(TITLE)

    if not (BASE_DIR / "games.json").is_file() or not (BASE_DIR / "static" / "index.html").is_file():
        print("未找到游戏数据（games.json / static/index.html），请确认文件完整。")
        return 1

    # 1) 已有实例：直接打开浏览器
    if probe(args.browse_host, args.port):
        url = f"http://{args.browse_host}:{args.port}/"
        print(f"小金游戏厅已经在运行：{url}")
        if not args.no_browser:
            try:
                webbrowser.open(url)
            except Exception:
                pass
        return 0

    # 2) 选择端口：默认 8000，被其它程序占用则顺延
    port = args.port if port_free(args.host, args.port) else pick_port(args.host, args.port + 1)
    url = f"http://{args.browse_host}:{port}/"

    print("=" * 52)
    print("  小金游戏厅 正在启动，请稍候 ...")
    print(f"  游戏地址：{url}")
    ip = lan_ip()
    if args.host in ("0.0.0.0", "") and ip:
        print(f"  局域网访问：http://{ip}:{port}/  （手机 / 其他电脑）")
    print("  浏览器会自动打开；想退出时，关闭本窗口即可。")
    print("  提示：两位玩家（熊学宇 / 熊学浩）记录各自独立保存。")
    print("=" * 52, flush=True)

    if not args.no_browser:
        open_when_ready(url, args.browse_host, port)

    # 3) 在当前进程内启动服务：关闭窗口即退出
    import server  # 同目录的 server.py
    sys.argv = [str(BASE_DIR / "server.py"), "--host", args.host, "--port", str(port)]
    try:
        server.main()
    except OSError as exc:
        print(f"启动失败：{exc}")
        print("可能端口被占用，请重试或关闭占用程序。")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
