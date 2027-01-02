#!/usr/bin/env python3
"""小金游戏厅 安装器 / 卸载器（双击 安装小金游戏厅.bat 即可使用，仅依赖 Python 标准库）。

安装做的事：
1. 把游戏文件复制到 %LOCALAPPDATA%\\Programs\\smGames（已存在的玩家记录会保留）；
2. 在桌面和开始菜单创建「小金游戏厅」快捷方式（金色硬币图标）；
3. 安装完成后可直接启动游戏厅。

卸载：installer.py --uninstall（或双击安装目录里的 卸载小金游戏厅.bat）。
"""

from __future__ import annotations

import argparse
import base64
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

APP_NAME = "小金游戏厅"
SRC_DIR = Path(__file__).resolve().parent
LOCAL_APP_DATA = Path(os.environ.get("LOCALAPPDATA") or (Path.home() / "AppData" / "Local"))
DEFAULT_INSTALL_DIR = LOCAL_APP_DATA / "Programs" / "smGames"
MARKER = ".smgames-install"

# 安装时需要复制的文件 / 目录（data/ 不复制，避免覆盖已有玩家记录）
COPY_FILES = ["server.py", "launcher.py", "games.json", "启动游戏.bat", "卸载小金游戏厅.bat", "使用说明.txt", "README.md"]
COPY_DIRS = ["static"]
SHORTCUT_NAME = "小金游戏厅.lnk"
APK_NAME = "小金游戏厅-手机版.apk"


def find_apk_source() -> Path | None:
    """手机版 APK 来源：安装包根目录优先，其次源码目录 dist/。"""
    for candidate in (SRC_DIR / APK_NAME, SRC_DIR / "dist" / APK_NAME):
        if candidate.is_file():
            return candidate
    return None


def ps_quote(text: str) -> str:
    return "'" + str(text).replace("'", "''") + "'"


def run_powershell(script: str) -> tuple[bool, str]:
    """用 UTF-16LE Base64 传入脚本，避免中文路径在命令行里编码错乱。"""
    encoded = base64.b64encode(script.encode("utf-16-le")).decode("ascii")
    try:
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-EncodedCommand", encoded],
            capture_output=True, timeout=60,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        return False, str(exc)
    out = proc.stdout.decode("utf-8", "replace").strip()
    err = proc.stderr.decode("utf-8", "replace").strip()
    return proc.returncode == 0, out or err


def shell_folder(name: str) -> Path | None:
    """获取系统特殊文件夹（Desktop / Programs），支持 OneDrive 重定向。"""
    ok, out = run_powershell(
        "[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; "
        f"[Environment]::GetFolderPath('{name}')"
    )
    if ok and out:
        path = Path(out.splitlines()[-1].strip())
        if path.is_dir():
            return path
    fallback = {"Desktop": Path(os.environ.get("USERPROFILE", "")) / "Desktop",
                "Programs": Path(os.environ.get("APPDATA", "")) / "Microsoft" / "Windows" / "Start Menu" / "Programs"}
    path = fallback.get(name)
    return path if path and path.is_dir() else None


def make_shortcut(lnk: Path, target: Path, arguments: str, workdir: Path, icon: Path, desc: str) -> bool:
    lnk.parent.mkdir(parents=True, exist_ok=True)
    script = (
        "$ws = New-Object -ComObject WScript.Shell; "
        f"$s = $ws.CreateShortcut({ps_quote(lnk)}); "
        f"$s.TargetPath = {ps_quote(target)}; "
        f"$s.Arguments = {ps_quote(arguments)}; "
        f"$s.WorkingDirectory = {ps_quote(workdir)}; "
        f"$s.IconLocation = {ps_quote(str(icon) + ',0')}; "
        f"$s.Description = {ps_quote(desc)}; "
        "$s.Save(); "
        f"if (Test-Path -LiteralPath {ps_quote(lnk)}) {{ Write-Output 'OK' }} else {{ Write-Output 'MISSING' }}"
    )
    ok, out = run_powershell(script)
    return ok and "OK" in out and "MISSING" not in out


def existing_shortcut_python() -> Path | None:
    """读取现有桌面快捷方式使用的 python.exe，避免换成临时解释器。"""
    desk = shell_folder("Desktop")
    if not desk:
        return None
    lnk = desk / SHORTCUT_NAME
    if not lnk.is_file():
        return None
    script = (
        "$ws = New-Object -ComObject WScript.Shell; "
        f"$s = $ws.CreateShortcut({ps_quote(str(lnk))}); $s.TargetPath"
    )
    ok, out = run_powershell(script)
    if ok and out:
        target = Path(out.splitlines()[-1].strip())
        if target.is_file():
            return target
    return None


def ask(prompt: str, default_yes: bool = True) -> bool:
    if not sys.stdin or not sys.stdin.isatty():
        return default_yes
    suffix = "[Y/n]" if default_yes else "[y/N]"
    try:
        ans = input(f"{prompt} {suffix} ").strip().lower()
    except EOFError:
        return default_yes
    if not ans:
        return default_yes
    return ans in ("y", "yes", "是", "好", "1")


def copy_item(src: Path, dst: Path) -> None:
    if src.is_dir():
        shutil.copytree(src, dst, dirs_exist_ok=True)
    else:
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)


def install(target: Path, desktop: bool, start_menu: bool, auto_launch: bool,
            python: Path | None = None) -> int:
    print("=" * 56)
    print(f"  {APP_NAME} 安装程序")
    print("=" * 56)
    print(f"  安装位置：{target}")
    print("  桌面快捷方式：" + ("创建" if desktop else "跳过"))
    print("  开始菜单快捷方式：" + ("创建" if start_menu else "跳过"))
    print("=" * 56)

    # 校验安装源
    missing = [name for name in COPY_FILES + COPY_DIRS if not (SRC_DIR / name).exists()]
    if missing:
        print("安装源文件不完整，缺少：" + "、".join(missing))
        print("请确认在完整的安装包目录中运行本安装程序。")
        return 1

    target = target.expanduser().resolve()
    had_records = (target / "data" / "store.json").is_file()
    target.mkdir(parents=True, exist_ok=True)

    print("正在复制文件 ...")
    for name in COPY_FILES:
        copy_item(SRC_DIR / name, target / name)
        print(f"  [√] {name}")
    for name in COPY_DIRS:
        copy_item(SRC_DIR / name, target / name)
        print(f"  [√] {name}/")
    apk_src = find_apk_source()
    if apk_src:
        copy_item(apk_src, target / APK_NAME)
        print(f"  [√] {APK_NAME}（网页可点击下载）")
    else:
        print("  [!] 未找到手机版 APK，网页暂不提供下载")
    (target / MARKER).write_text("smGames installer marker\n", encoding="utf-8")
    if had_records:
        print("  [√] 已保留原有玩家记录 data/store.json")
    else:
        # 首次安装：把安装包旁边已有的记录带过去（若有），让两位玩家的历史成绩延续
        src_store = SRC_DIR / "data" / "store.json"
        if src_store.is_file():
            (target / "data").mkdir(parents=True, exist_ok=True)
            shutil.copy2(src_store, target / "data" / "store.json")
            print("  [√] 已迁移现有玩家记录 data/store.json")

    icon = target / "static" / "favicon.ico"
    python = Path(python or sys.executable)
    launcher = target / "launcher.py"
    args = f'"{launcher}"'

    created = []
    if desktop:
        desk = shell_folder("Desktop")
        if desk:
            lnk = desk / SHORTCUT_NAME
            if make_shortcut(lnk, python, args, target, icon, f"{APP_NAME} - 33060 款小游戏乐园"):
                created.append(lnk)
                print(f"  [√] 桌面快捷方式：{lnk}")
            else:
                print("  [!] 桌面快捷方式创建失败")
        else:
            print("  [!] 未找到桌面目录，跳过桌面快捷方式")

    if start_menu:
        programs = shell_folder("Programs")
        if programs:
            lnk = programs / SHORTCUT_NAME
            if make_shortcut(lnk, python, args, target, icon, f"{APP_NAME} - 33060 款小游戏乐园"):
                created.append(lnk)
                print(f"  [√] 开始菜单快捷方式：{lnk}")
            else:
                print("  [!] 开始菜单快捷方式创建失败")
        else:
            print("  [!] 未找到开始菜单目录，跳过开始菜单快捷方式")

    print("-" * 56)
    print(f"  {APP_NAME} 安装完成！")
    print("  · 以后双击桌面上的「小金游戏厅」即可打开")
    print("  · 游戏记录保存在安装目录的 data/store.json（熊学宇 / 熊学浩各自独立）")
    print("  · 需要卸载时，双击安装目录里的「卸载小金游戏厅.bat」")
    print("-" * 56)

    if auto_launch and ask("现在就打开小金游戏厅吗？", True):
        launch_detached(python, launcher, target)
    return 0


def launch_detached(python: Path, launcher: Path, workdir: Path) -> None:
    flags = getattr(subprocess, "CREATE_NEW_CONSOLE", 0)
    try:
        subprocess.Popen([str(python), str(launcher)], cwd=str(workdir), creationflags=flags, close_fds=True)
        print("已启动，稍等片刻浏览器会自动打开游戏大厅。")
    except OSError as exc:
        print(f"启动失败：{exc}，请双击桌面快捷方式手动打开。")


def remove_shortcuts() -> list[str]:
    removed = []
    for folder in ("Desktop", "Programs"):
        base = shell_folder(folder)
        if not base:
            continue
        lnk = base / SHORTCUT_NAME
        if lnk.is_file():
            try:
                lnk.unlink()
                removed.append(str(lnk))
            except OSError:
                pass
    return removed


def uninstall(target: Path, yes: bool) -> int:
    target = target.expanduser().resolve()
    print("=" * 56)
    print(f"  {APP_NAME} 卸载程序")
    print("=" * 56)
    if not target.is_dir() or not (target / MARKER).is_file():
        print(f"未在 {target} 找到已安装的小金游戏厅，无需卸载。")
        return 1
    print(f"  将删除安装目录：{target}")
    print("  （其中包含两位玩家的游戏记录 data/store.json，删除后无法恢复）")
    if not yes and not ask("确认卸载吗？", False):
        print("已取消卸载。")
        return 0

    for path in remove_shortcuts():
        print(f"  [√] 已移除快捷方式：{path}")

    # 正在运行的 cmd 可能占用安装目录里的 .bat，先删其余文件
    shutil.rmtree(target, ignore_errors=True)
    if target.exists():
        subprocess.Popen(
            ["cmd", "/c", "ping", "-n", "3", "127.0.0.1", ">nul", "&", "rmdir", "/s", "/q", str(target)],
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
        print("  [√] 安装目录将在窗口关闭后自动清理完成")
    else:
        print("  [√] 安装目录已删除")
    print("-" * 56)
    print("  卸载完成，感谢使用小金游戏厅！")
    print("-" * 56)
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=f"{APP_NAME} 安装/卸载程序")
    parser.add_argument("--install-dir", default=str(DEFAULT_INSTALL_DIR), help="安装目录")
    parser.add_argument("--uninstall", action="store_true", help="卸载已安装的游戏厅")
    parser.add_argument("--yes", action="store_true", help="跳过交互确认")
    parser.add_argument("--no-desktop", action="store_true", help="不创建桌面快捷方式")
    parser.add_argument("--no-start-menu", action="store_true", help="不创建开始菜单快捷方式")
    parser.add_argument("--no-launch", action="store_true", help="安装完成后不启动")
    parser.add_argument("--python", default="", help="快捷方式使用的 python.exe 路径")
    args = parser.parse_args()
    target = Path(args.install_dir)
    if args.uninstall:
        return uninstall(target, args.yes)
    return install(target, not args.no_desktop, not args.no_start_menu,
                   not args.no_launch and not args.yes,
                   Path(args.python) if args.python else None)


if __name__ == "__main__":
    raise SystemExit(main())
