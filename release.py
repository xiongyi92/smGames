#!/usr/bin/env python3
"""一键发布：构建手机 APK → 打包安装包 zip（内含 APK）→ 提交 → 推送 → 更新安装目录并生成快捷方式。

每次改完代码执行一次即可：

    python release.py -m "feat: 本次改动说明"

dist/ 下的安装包 zip 与手机版 APK 会一并提交并推送到 GitHub。
可选参数：
    --no-commit    只打包和更新快捷方式，不提交
    --no-push      提交但不推送
    --no-pack      不重新生成安装包 zip
    --no-apk       不重新构建手机版 APK
    --no-install   不更新安装目录、不重建快捷方式
    --python PATH  指定快捷方式使用的 python.exe（默认沿用现有快捷方式）
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

import installer  # noqa: E402
import pack_release  # noqa: E402

DEFAULT_MESSAGE = "chore: 更新并重新打包"


def run(cmd: list[str], **kwargs):
    print("$ " + " ".join(str(c) for c in cmd))
    return subprocess.run([str(c) for c in cmd], cwd=ROOT, text=True, **kwargs)


def has_changes() -> bool:
    r = subprocess.run(["git", "status", "--porcelain"], cwd=ROOT, capture_output=True, text=True)
    return bool(r.stdout.strip())


def commit(message: str) -> bool:
    if not has_changes():
        print("· 没有需要提交的改动")
        return False
    run(["git", "add", "-A"], check=True)
    run(["git", "commit", "-m", message], check=True)
    return True


def detect_proxy() -> str:
    """读取 Windows 系统代理，GitHub 直连失败时自动使用。"""
    if sys.platform != "win32":
        return ""
    try:
        import winreg
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER,
                            r"Software\Microsoft\Windows\CurrentVersion\Internet Settings") as key:
            enabled, _ = winreg.QueryValueEx(key, "ProxyEnable")
            server, _ = winreg.QueryValueEx(key, "ProxyServer")
        if enabled and server:
            return server if "://" in server else "http://" + server
    except OSError:
        pass
    return ""


def build_apk() -> bool:
    script = ROOT / "mobile" / "build_apk.py"
    if not script.is_file():
        print("· 未找到 mobile/build_apk.py，跳过 APK 构建")
        return False
    r = run([sys.executable, script])
    return r.returncode == 0


def push() -> bool:
    proxy = detect_proxy()
    base = ["git"]
    if proxy:
        base += ["-c", f"http.proxy={proxy}", "-c", f"https.proxy={proxy}"]
    if shutil.which("git-credential-manager"):
        base += ["-c", "credential.helper=manager"]
    r = run(base + ["push", "origin", "main"])
    if r.returncode != 0 and proxy:
        print("· 使用代理推送失败，尝试直连 ...")
        r = run(["git", "push", "origin", "main"])
    return r.returncode == 0


def main() -> int:
    parser = argparse.ArgumentParser(description="小金游戏厅一键发布")
    parser.add_argument("-m", "--message", default=DEFAULT_MESSAGE, help="Git 提交说明")
    parser.add_argument("--no-commit", action="store_true", help="不提交")
    parser.add_argument("--no-push", action="store_true", help="不推送")
    parser.add_argument("--no-pack", action="store_true", help="不重新生成安装包 zip")
    parser.add_argument("--no-apk", action="store_true", help="不重新构建手机版 APK")
    parser.add_argument("--no-install", action="store_true", help="不更新安装目录与快捷方式")
    parser.add_argument("--python", default="", help="快捷方式使用的 python.exe")
    parser.add_argument("--install-dir", default=str(installer.DEFAULT_INSTALL_DIR), help="安装目录")
    args = parser.parse_args()

    print("=" * 56)
    print("  小金游戏厅 · 一键发布")
    print("=" * 56)

    apk = None
    if not args.no_apk:
        if not build_apk():
            print("  [!] APK 构建失败，已停止发布")
            return 1
        apk = ROOT / "dist" / "小金游戏厅-手机版.apk"

    pkg = None
    if not args.no_pack:
        pkg = pack_release.build()

    committed = False
    if not args.no_commit:
        committed = commit(args.message)
    if committed and not args.no_push:
        if not push():
            print("  [!] 推送失败：提交已保存在本地，请检查网络或代理后重试 git push")
    elif not committed:
        print("· 本次没有新提交，跳过推送")

    if not args.no_install:
        python = Path(args.python) if args.python else installer.existing_shortcut_python()
        if python and not python.is_file():
            python = None
        print(f"· 快捷方式使用 Python：{python or sys.executable}")
        rc = installer.install(Path(args.install_dir), True, True, False, python=python)
        if rc != 0:
            return rc

    print("=" * 56)
    print("  发布完成")
    if pkg:
        print(f"  安装包：{pkg}")
    if apk:
        print(f"  手机 APK：{apk}")
    if not args.no_install:
        print("  桌面 / 开始菜单快捷方式已更新")
    print("=" * 56)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
