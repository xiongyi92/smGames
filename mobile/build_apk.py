#!/usr/bin/env python3
"""构建小金游戏厅手机版 APK（离线 WebView + 本地存档 + 原生语音）。

用法：python mobile/build_apk.py
依赖：JDK（javac / keytool，17+）与网络（首次下载 Android platform 35 / build-tools 35.0.1）。
产物：dist/小金游戏厅-手机版.apk
"""

from __future__ import annotations

import hashlib
import os
import shutil
import subprocess
import sys
import time
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MOBILE = Path(__file__).resolve().parent
ANDROID = MOBILE / "android"
SDK = ROOT / ".writing" / "android-sdk"
BUILD = ROOT / ".writing" / "apk-build"
DIST = ROOT / "dist"

PLATFORM_URL = "https://dl.google.com/android/repository/platform-35_r02.zip"
BUILD_TOOLS_URL = "https://dl.google.com/android/repository/build-tools_r35.0.1_windows.zip"
KEYSTORE = SDK / "smgames.keystore"
KEY_ALIAS = "smgames"
KEY_PASS = "smgames2027"
APK_NAME = "小金游戏厅-手机版.apk"


def log(msg: str) -> None:
    print(f"[apk] {msg}", flush=True)


def run(cmd: list[str], cwd: Path | None = None) -> None:
    shown = " ".join(str(x) for x in cmd)
    log(shown)
    subprocess.run([str(x) for x in cmd], cwd=str(cwd or ROOT), check=True)


def download(url: str, dest: Path) -> None:
    if dest.is_file() and dest.stat().st_size > 1_000_000:
        log(f"已缓存 {dest.name}")
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    log(f"下载 {url}")
    req = urllib.request.Request(url, headers={"User-Agent": "smGames-apk-builder/1.0"})
    start = time.time()
    with urllib.request.urlopen(req, timeout=120) as r, dest.open("wb") as f:
        total = int(r.headers.get("Content-Length") or 0)
        done = 0
        while True:
            chunk = r.read(1024 * 256)
            if not chunk:
                break
            f.write(chunk)
            done += len(chunk)
            if total and done % (1024 * 1024 * 8) < 1024 * 256:
                log(f"  {done * 100 // total}%")
    log(f"完成 {dest.name}（{dest.stat().st_size / 1048576:.1f} MB，{time.time() - start:.0f}s）")


def find_one(pattern: str) -> Path:
    hits = sorted(SDK.glob(pattern))
    if not hits:
        raise SystemExit(f"未找到 {pattern}，请删除 .writing/android-sdk 后重试")
    return hits[0]


def ensure_sdk() -> tuple[Path, Path]:
    SDK.mkdir(parents=True, exist_ok=True)
    bt_zip = SDK / "build-tools.zip"
    pf_zip = SDK / "platform-35.zip"
    download(BUILD_TOOLS_URL, bt_zip)
    download(PLATFORM_URL, pf_zip)
    for z in (bt_zip, pf_zip):
        marker = SDK / (".done-" + z.stem)
        if marker.is_file():
            continue
        log(f"解压 {z.name}")
        with zipfile.ZipFile(z) as zf:
            zf.extractall(SDK)
        marker.write_text("ok", encoding="utf-8")
    aapt2 = find_one("android-*/aapt2.exe")
    android_jar = find_one("android-*/android.jar")
    tools = aapt2.parent
    for name in ("d8.bat", "zipalign.exe", "apksigner.bat"):
        if not (tools / name).is_file():
            raise SystemExit(f"build-tools 缺少 {name}")
    return tools, android_jar


def prepare_assets() -> Path:
    assets = BUILD / "assets"
    if assets.exists():
        shutil.rmtree(assets)
    assets.mkdir(parents=True)
    shutil.copytree(ROOT / "static", assets / "static")
    shutil.copy2(ROOT / "static" / "index.html", assets / "index.html")
    shutil.copy2(ROOT / "games.json", assets / "games.json")
    seed = ROOT / "data" / "store.json"
    if seed.is_file():
        shutil.copy2(seed, assets / "store-seed.json")
        log(f"内置初始存档（{seed.stat().st_size / 1024:.1f} KB）")
    else:
        (assets / "store-seed.json").write_text(
            '{"version":2,"current":"xiongxueyu","users":{}}', encoding="utf-8")
    total = sum(p.stat().st_size for p in assets.rglob("*") if p.is_file())
    log(f"资源准备完成：{total / 1048576:.1f} MB")
    return assets


def ensure_keystore() -> None:
    if KEYSTORE.is_file():
        return
    log("生成签名密钥（仅用于本地安装包）")
    run([
        "keytool", "-genkeypair", "-keystore", str(KEYSTORE),
        "-alias", KEY_ALIAS, "-keyalg", "RSA", "-keysize", "2048",
        "-validity", "10000", "-storepass", KEY_PASS, "-keypass", KEY_PASS,
        "-dname", "CN=smGames, OU=Mobile, O=smGames, L=Local, ST=Local, C=CN",
    ])


def main() -> int:
    tools, android_jar = ensure_sdk()
    if BUILD.exists():
        shutil.rmtree(BUILD)
    BUILD.mkdir(parents=True, exist_ok=True)
    assets = prepare_assets()

    res_zip = BUILD / "res.zip"
    run([tools / "aapt2.exe", "compile", "--dir", ANDROID / "res", "-o", res_zip])
    base_apk = BUILD / "base.apk"
    run([
        tools / "aapt2.exe", "link", "-o", base_apk, "-I", android_jar,
        "--manifest", ANDROID / "AndroidManifest.xml", "-R", res_zip,
        "-A", assets, "--auto-add-overlay",
        "--min-sdk-version", "23", "--target-sdk-version", "35",
        "--version-code", "1", "--version-name", "1.0.0",
    ])

    classes = BUILD / "classes"
    classes.mkdir()
    java_files = sorted(ANDROID.glob("java/**/*.java"))
    run([
        "javac", "-encoding", "UTF-8", "-source", "8", "-target", "8",
        "-bootclasspath", android_jar, "-d", classes,
    ] + java_files)

    dexout = BUILD / "dexout"
    dexout.mkdir()
    class_files = sorted(classes.rglob("*.class"))
    run([
        os.environ.get("COMSPEC", "cmd.exe"), "/c", tools / "d8.bat",
        "--release", "--lib", android_jar, "--min-api", "23",
        "--output", dexout,
    ] + class_files)

    dex = dexout / "classes.dex"
    if not dex.is_file():
        raise SystemExit("d8 未生成 classes.dex")
    log(f"写入 classes.dex（{dex.stat().st_size / 1024:.0f} KB）")
    with zipfile.ZipFile(base_apk, "a", zipfile.ZIP_DEFLATED) as zf:
        zf.write(dex, "classes.dex")

    aligned = BUILD / "aligned.apk"
    run([tools / "zipalign.exe", "-f", "4", base_apk, aligned])

    ensure_keystore()
    DIST.mkdir(parents=True, exist_ok=True)
    out = DIST / APK_NAME
    if out.exists():
        out.unlink()
    run([
        os.environ.get("COMSPEC", "cmd.exe"), "/c", tools / "apksigner.bat", "sign",
        "--ks", KEYSTORE, "--ks-key-alias", KEY_ALIAS,
        "--ks-pass", f"pass:{KEY_PASS}", "--key-pass", f"pass:{KEY_PASS}",
        "--out", out, aligned,
    ])
    run([
        os.environ.get("COMSPEC", "cmd.exe"), "/c", tools / "apksigner.bat", "verify",
        "--print-certs", out,
    ])
    run([tools / "aapt2.exe", "dump", "badging", out])

    data = out.read_bytes()
    log(f"APK 完成：{out}（{len(data) / 1048576:.2f} MB）")
    log(f"SHA-256：{hashlib.sha256(data).hexdigest()}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
