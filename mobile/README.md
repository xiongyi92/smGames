# 小金游戏厅 · 手机版（APK）

手机版是一个完全离线的 Android WebView 容器：把 `static/`、`games.json` 与初始存档打进 APK，
运行时不需要电脑端服务，也不需要联网。

- 支持 Android 6.0（API 23）及以上；
- 包名 `com.xiaojin.smgames`，versionName 1.0.0；
- 产物：`dist/小金游戏厅-手机版.apk`。

## 构建

需要：

- Python 3.8+（只用标准库）；
- JDK 17 或更高版本（`javac` / `keytool`，并已加入 PATH）；
- 首次构建需要联网下载 Android platform 35 与 build-tools 35.0.1，缓存在 `.writing/android-sdk/`。

```bash
python mobile/build_apk.py
```

脚本按顺序完成：准备 assets → `aapt2 compile/link` → `javac` → `d8` → 写入 `classes.dex` →
`zipalign` → `apksigner sign/verify` → `aapt2 dump badging`，最后输出 APK 路径与 SHA-256。

签名密钥默认生成在 `.writing/android-sdk/smgames.keystore`（不纳入版本库）。**请保留这个文件**：
Android 只允许同签名的 APK 覆盖安装，换密钥后必须先卸载旧版，而卸载会清掉手机里的游戏记录。

## APK 内的资源映射

| APK 路径 | 来源 |
| --- | --- |
| `assets/index.html` | `static/index.html` |
| `assets/static/**` | `static/**` |
| `assets/games.json` | `games.json` |
| `assets/store-seed.json` | 构建时的 `data/store.json`（首次启动的初始存档） |

`MainActivity` 注册自定义域名 `https://app.local`，由 `shouldInterceptRequest` 把请求映射到
APK assets；所有静态路径与桌面版保持一致。

## 手机端差异

- **离线存档**：`static/js/localapi.js` 在检测到 `AndroidApp` 后启用，用 `localStorage`
  （键 `smgames_app_store_v1`）实现 `/api/games`、`/api/users`、`/api/scores`、`/api/favorites` 等接口；
  桌面版仍走 Python 服务端接口。
- **原生语音**：WebView 没有 Web Speech API，`AndroidTTS.speak/stop/isSupported` 桥接到
  Android `TextToSpeech`；手机没有中文语音包时朗读会静默失效，可在游戏里关闭语音。
- **原生全屏**：`AndroidUI.setFullscreen(true/false)` 控制沉浸式系统栏；网页端全屏样式仍由
  `body.game-fullscreen` 负责。
- **触屏按键**：`static/js/app.js` 检测到触摸设备后给 `body` 加 `is-touch`，显示方向键与
  A/B/C 三键，并映射到 `SM.Game.keyDown/keyUp` 的空格、回车与 Z 键。

## 测试与限制

- 网页层通过无头 Chrome 的手机模拟（390×844 触屏、横屏 844×390、注入 Android 桥）验证：
  离线接口读写、刷新后存档保留、触屏按键按下/抬起、TTS 桥调用、原生全屏桥、窄屏无横向溢出。
- APK 已通过 `apksigner verify`、`zipalign -c` 与 `aapt2 dump badging`；构建环境没有安卓真机或
  模拟器，因此未在真实设备上做安装/朗读验证。首次在手机上安装后，建议先打开一款游戏确认
  触屏按键和系统语音是否正常。
