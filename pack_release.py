#!/usr/bin/env python3
"""打包脚本：生成可双击安装的分发包 dist/小金游戏厅-安装包.zip。

分发包内含：安装脚本（安装小金游戏厅.bat）、启动脚本（启动游戏.bat）、
卸载脚本、使用说明、服务端与全部前端资源；解压后双击「安装小金游戏厅.bat」即可安装。
"""

from __future__ import annotations

import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
PKG_NAME = "小金游戏厅-安装包"

FILES = [
    "server.py", "launcher.py", "installer.py", "make_icon.py", "games.json",
    "启动游戏.bat", "安装小金游戏厅.bat", "卸载小金游戏厅.bat", "使用说明.txt", "README.md",
]
DIRS = ["static"]


def build() -> Path:
    DIST.mkdir(exist_ok=True)
    out = DIST / f"{PKG_NAME}.zip"
    missing = [f for f in FILES if not (ROOT / f).is_file()]
    if missing:
        raise SystemExit("缺少文件：" + "、".join(missing))
    count = 0
    raw = 0
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name in FILES:
            p = ROOT / name
            z.write(p, f"{PKG_NAME}/{name}")
            count += 1
            raw += p.stat().st_size
        for d in DIRS:
            for p in sorted((ROOT / d).rglob("*")):
                if p.is_file() and "__pycache__" not in p.parts:
                    rel = p.relative_to(ROOT).as_posix()
                    z.write(p, f"{PKG_NAME}/{rel}")
                    count += 1
                    raw += p.stat().st_size
    print(f"打包完成：{out}")
    print(f"文件数：{count}，原始大小：{raw / 1024 / 1024:.2f} MB，压缩后：{out.stat().st_size / 1024 / 1024:.2f} MB")
    return out


if __name__ == "__main__":
    build()
