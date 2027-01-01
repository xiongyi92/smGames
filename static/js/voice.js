/* 全平台语音引导层：用浏览器自带语音合成（Web Speech API）朗读规则、提示、鼓励与结果。
 * 一次性挂接到 SM.Game，覆盖全部 33060 款游戏；不依赖任何第三方库，离线可用；
 * 浏览器不支持语音合成时自动静默降级，不影响游戏运行。
 */
(function () {
  const SM = window.SM;
  if (!SM) return;

  /* 安卓 APK 内 WebView 没有 Web Speech API，改用原生 TextToSpeech 桥 */
  const bridge = (typeof window !== 'undefined' && window.AndroidTTS) || null;
  const synth = bridge ? null : ((typeof window !== 'undefined' && window.speechSynthesis) || null);
  const Utter = (typeof window !== 'undefined' && window.SpeechSynthesisUtterance) || null;
  const supported = !!(bridge || (synth && Utter));

  let enabled = true;
  try { if (localStorage.getItem('smgames_voice') === '0') enabled = false; } catch (_) {}
  let rate = 1.06;
  let pitch = 1.16;
  let voice = null;

  let lastText = '';
  let lastAt = 0;
  let lastPrio = 0;
  let currentPrio = 0;
  let busyUntil = 0;

  const PRAISE = ['答对啦！真棒！', '太厉害了！', '好样的，继续加油！', '答对啦，真聪明！'];
  const ENCOURAGE = ['差一点点，再试一次吧！', '别灰心，再来一次！', '加油，你可以的！'];
  const CHEER = ['开始啦，加油！', '准备好啦，出发！', '冲呀！'];

  /* 去掉表情符号与特殊符号，让朗读更自然 */
  function cleanText(input) {
    let s = String(input == null ? '' : input);
    try {
      s = s.replace(/[\u{1F000}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu, ' ');
    } catch (_) {
      s = s.replace(/[\u2600-\u27BF\uFE0F\u200D]/g, ' ');
    }
    s = s.replace(/×/g, ' ').replace(/[→←↑↓]/g, ' ').replace(/[ \t\u00a0]+/g, ' ').trim();
    s = s.replace(/。。+/g, '。');
    if (s.length > 120) s = s.slice(0, 118) + '…';
    return s;
  }

  function trimPunct(s) {
    return String(s == null ? '' : s).replace(/[。.!！?？；;，,\s]+$/g, '');
  }

  function pickVoice() {
    if (!supported || !synth) return;
    let list = [];
    try { list = synth.getVoices() || []; } catch (_) {}
    if (!list || !list.length) return;
    const zh = list.filter((v) => /zh[-_]CN|zh[-_]Hans|中文|普通话|Chinese/i.test(String(v.lang) + ' ' + String(v.name)));
    voice = zh.find((v) => /Xiaoxiao|Huihui|Yaoyao|Tingting|Xiaoyi|女|female/i.test(v.name)) || zh[0] || null;
  }
  if (supported && synth) {
    pickVoice();
    try { synth.addEventListener('voiceschanged', pickVoice); } catch (_) { synth.onvoiceschanged = pickVoice; }
  }

  function stop() {
    if (!supported) return;
    if (bridge) { try { bridge.stop(); } catch (_) {} }
    else { try { synth.cancel(); } catch (_) {} }
    busyUntil = 0;
    currentPrio = 0;
    lastText = '';
    lastAt = 0;
    lastPrio = 0;
  }

  /* 朗读一段话。priority：3 规则/结果（最高），2 鼓励/庆祝，1 提示 */
  function speak(text, opts) {
    opts = opts || {};
    if (!supported || !enabled) return false;
    const clean = cleanText(text);
    if (!clean) return false;
    const prio = opts.priority || 1;
    const now = Date.now();
    if (!opts.force) {
      // 同一句话短时间内不重复朗读
      if (clean === lastText && now - lastAt < (opts.cooldown || 2600)) return false;
      // 规则/结果这类最高优先级朗读期间，低优先级不打断；鼓励与提示之间可互相接续
      if (now < busyUntil && currentPrio >= 3 && prio < 3) return false;
      // 提示类保持间隔，避免刷屏（只在连续提示之间限速）
      if (prio === 1 && lastPrio === 1 && now - lastAt < (opts.minGap || 900)) return false;
    }
    const speed = opts.rate || rate;
    const tone = opts.pitch || pitch;
    if (bridge) {
      try { bridge.speak(clean, speed, tone); } catch (_) { return false; }
    } else {
      try { synth.cancel(); } catch (_) {}
      let u;
      try { u = new Utter(clean); } catch (_) { return false; }
      u.lang = 'zh-CN';
      if (voice) { try { u.voice = voice; } catch (_) {} }
      u.rate = speed;
      u.pitch = tone;
      u.volume = 1;
      try { synth.speak(u); } catch (_) {}
    }
    busyUntil = now + Math.min(9000, Math.max(600, clean.length * 190 / Math.max(0.5, speed)));
    currentPrio = prio;
    lastText = clean;
    lastAt = now;
    lastPrio = prio;
    return true;
  }

  function gameNameOf(g) {
    return (g && g._voiceName) || (g && g.rules && g.rules.name) || '游戏';
  }

  function speakRules(g) {
    if (!g || !g.rules) return false;
    const r = g.rules;
    let text = `欢迎来到${gameNameOf(g)}。目标：${trimPunct(r.goal)}。`;
    if (r.controls) text += `操作：${trimPunct(r.controls)}。`;
    const step = trimPunct((r.steps || [])[0]);
    if (step && step.length <= 26 && text.length + step.length < 78) text += `小提示：${step}。`;
    return speak(text, { priority: 3, force: true, rate: 1.1 });
  }

  function speakResult(g, win, msg) {
    if (!enabled) return false;
    if (win) {
      const base = msg ? String(msg) : `通关啦！${SM.choice(PRAISE)}`;
      return speak(base, { priority: 3, force: true });
    }
    const tail = msg ? String(msg) : SM.choice(ENCOURAGE);
    return speak(`游戏结束。${tail}`, { priority: 3, force: true });
  }

  function hook(g) {
    if (g._voiceHooked) return;
    g._voiceHooked = true;

    const origHint = g.hint.bind(g);
    g.hint = function (msg) {
      origHint(msg);
      if (!enabled || !msg) return;
      // 开局规则卡即将朗读时，setup 里的初始提示不单独朗读
      if (this._voiceStarting && this.rules) return;
      speak(msg, { priority: 1, cooldown: 5000, minGap: 1100 });
    };

    const origCelebrate = g.celebrate.bind(g);
    g.celebrate = function (opts) {
      opts = opts || {};
      const r = origCelebrate(opts);
      if (!enabled) return r;
      if (opts.big) return r; // 通关大庆祝由 finish 统一播报，避免重复
      const combo = Math.max(1, opts.combo || 1);
      let phrase = opts.text ? String(opts.text) : '';
      if (!phrase || !/答对|真棒|太棒|厉害|完成|找到|到达|拼好|通过/.test(phrase)) {
        phrase = combo >= 3 ? `太棒了！连对${combo}题！` : combo === 2 ? '答对啦！真厉害！' : '答对啦！';
      }
      speak(phrase, { priority: 2, cooldown: 1300, minGap: 450 });
      return r;
    };

    const origFinish = g.finish.bind(g);
    g.finish = function (win, msg) {
      const wasEnded = this.ended;
      const r = origFinish(win === undefined ? true : win, msg);
      if (!wasEnded) speakResult(this, win === undefined ? true : win, msg);
      return r;
    };

    const origHideRules = g.hideRules.bind(g);
    g.hideRules = function () {
      const wasOpen = this._rulesOpen;
      const r = origHideRules();
      if (wasOpen && enabled) speak(SM.choice(CHEER), { priority: 2, force: true });
      return r;
    };

    const origToggleRules = g.toggleRules.bind(g);
    g.toggleRules = function () {
      const open = origToggleRules();
      if (enabled) {
        if (open) speakRules(this);
        else speak(SM.choice(CHEER), { priority: 2, force: true });
      }
      return open;
    };

    // 规则卡上点击「开始」或按 Enter/Space/Esc 时引擎直接改 _rulesOpen，这里统一补一句开场鼓励
    const origKeyDown = g.keyDown.bind(g);
    g.keyDown = function (k, e) {
      const wasOpen = this._rulesOpen;
      const r = origKeyDown(k, e);
      if (wasOpen && !this._rulesOpen && enabled) speak(SM.choice(CHEER), { priority: 2, force: true });
      return r;
    };
    const origPointer = g.pointer.bind(g);
    g.pointer = function (type, x, y, btn) {
      const wasOpen = this._rulesOpen;
      const r = origPointer(type, x, y, btn);
      if (wasOpen && !this._rulesOpen && enabled) speak(SM.choice(CHEER), { priority: 2, force: true });
      return r;
    };
  }

  const origStart = SM.Game.prototype.start;
  SM.Game.prototype.start = function () {
    hook(this);
    const pendingName = SM._pendingVoiceName;
    SM._pendingVoiceName = null;
    if (pendingName) this._voiceName = pendingName;
    this._voiceStarting = true;
    let r;
    try { r = origStart.call(this); } finally { this._voiceStarting = false; }
    if (enabled) {
      if (this.rules && this._rulesOpen) speakRules(this);
      else speak(`${gameNameOf(this)}，${SM.choice(CHEER)}`, { priority: 2, force: true });
    }
    return r;
  };

  const origDispose = SM.Game.prototype.dispose;
  SM.Game.prototype.dispose = function () {
    if (this._voiceHooked && enabled) stop();
    return origDispose.call(this);
  };

  SM.Voice = {
    supported,
    speak,
    stop,
    speakRules,
    announce(name) { SM._pendingVoiceName = name || ''; },
    setEnabled(v) {
      enabled = !!v;
      if (!enabled) stop();
      try { localStorage.setItem('smgames_voice', enabled ? '1' : '0'); } catch (_) {}
      /* 供游戏内「点题目听读」等程序化开关同步顶栏/侧栏按钮状态 */
      try { window.dispatchEvent(new CustomEvent('sm-voice-change', { detail: enabled })); } catch (_) {}
      return enabled;
    },
    isEnabled() { return enabled; },
    toggle() { return this.setEnabled(!enabled); },
    setRate(v) { rate = Math.min(1.5, Math.max(0.7, Number(v) || 1.06)); return rate; },
    setPitch(v) { pitch = Math.min(2, Math.max(0.6, Number(v) || 1.16)); return pitch; },
    getRate() { return rate; },
    getPitch() { return pitch; },
    getVoiceName() { return voice ? voice.name : ''; },
    refresh() { pickVoice(); return voice ? voice.name : ''; },
    test() {
      if (!enabled) return false;
      return speak('你好呀！我是小金，语音引导已开启，一起玩游戏吧！', { priority: 3, force: true });
    },
  };
})();
