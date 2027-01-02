#!/usr/bin/env python3
"""打包脚本：生成分发包 dist/小金游戏厅-安装包.zip，并更新安装目录与快捷方式。

分发包内含：安装脚本（安装小金游戏厅.bat）、启动脚本（启动游戏.bat）、
卸载脚本、使用说明、服务端、全部前端资源与手机版 APK；解压后双击
「安装小金游戏厅.bat」即可安装。打包完成后默认同步更新本机安装目录，
并在桌面、开始菜单创建 / 刷新「小金游戏厅」快捷方式；只想生成 zip 时加 --no-install。
"""

from __future__ import annotations

import argparse
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import installer  # noqa: E402

DIST = ROOT / "dist"
PKG_NAME = "小金游戏厅-安装包"
APK_SRC = DIST / "小金游戏厅-手机版.apk"
APK_ARC = "小金游戏厅-手机版.apk"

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
    if not APK_SRC.is_file():
        raise SystemExit("缺少手机版 APK：请先运行 python mobile/build_apk.py")
    count = 0
    raw = 0
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name in FILES:
            p = ROOT / name
            z.write(p, f"{PKG_NAME}/{name}")
            count += 1
            raw += p.stat().st_size
        z.write(APK_SRC, f"{PKG_NAME}/{APK_ARC}")
        count += 1
        raw += APK_SRC.stat().st_size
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


def main() -> int:
    parser = argparse.ArgumentParser(description="小金游戏厅打包与快捷方式")
    parser.add_argument("--no-install", action="store_true", help="只生成安装包，不更新安装目录与快捷方式")
    parser.add_argument("--install-dir", default=str(installer.DEFAULT_INSTALL_DIR), help="安装目录")
    parser.add_argument("--python", default="", help="快捷方式使用的 python.exe")
    args = parser.parse_args()

    build()
    if args.no_install:
        return 0

    python = Path(args.python) if args.python else installer.existing_shortcut_python()
    if python and not python.is_file():
        python = None
    print(f"· 快捷方式使用 Python：{python or sys.executable}")
    rc = installer.install(Path(args.install_dir), True, True, False, python=python)
    if rc != 0:
        return rc
    print("· 桌面 / 开始菜单快捷方式已更新")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
