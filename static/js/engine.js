/* 共享游戏引擎：Canvas 生命周期、输入映射、绘图与音效工具 */
window.SM = (function () {
  const W = 640;
  const H = 480;
  const registry = Object.create(null);
  const C = {
    bg: '#0b1020',
    panel: '#151d33',
    line: '#2a3657',
    text: '#e8eefc',
    dim: '#8b9bc2',
    accent: '#4cc9f0',
    gold: '#ffd166',
    red: '#ef476f',
    green: '#06d6a0',
    purple: '#b565f7',
    orange: '#f78c6b',
    blue: '#4895ef',
    pink: '#f72585',
  };
  const COLORS = ['#ef476f', '#ffd166', '#06d6a0', '#4cc9f0', '#b565f7', '#f78c6b', '#f72585', '#8ac926'];

  let audioCtx = null;
  let muted = false;

  function sound(freq = 440, dur = 0.08, type = 'sine', vol = 0.07) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), audioCtx.currentTime);
      gain.gain.setValueAtTime(vol, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + dur + 0.01);
    } catch (_) { /* 忽略无音频设备 */ }
  }

  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function rectHit(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }
  function circleHit(x, y, r, cx, cy, cr) {
    return dist(x, y, cx, cy) <= r + cr;
  }
  function rectOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function roundRect(ctx, x, y, w, h, r = 8) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function fillRound(ctx, x, y, w, h, r, color, stroke, lw = 1.5) {
    roundRect(ctx, x, y, w, h, r);
    if (color) { ctx.fillStyle = color; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
  }
  function text(ctx, str, x, y, size = 18, color = C.text, align = 'left', weight = '600') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(String(str), x, y);
  }
  function centerText(ctx, str, y, size = 24, color = C.text) {
    text(ctx, str, W / 2, y, size, color, 'center', '700');
  }
  function fillBg(ctx, color = C.bg) {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, W, H);
  }
  function button(ctx, x, y, w, h, label, opts = {}) {
    const active = opts.active !== false;
    fillRound(ctx, x, y, w, h, opts.r ?? 10,
      opts.bg || (active ? (opts.color || C.accent) : '#23304d'),
      opts.stroke || null);
    text(ctx, label, x + w / 2, y + h / 2, opts.size || 16,
      opts.textColor || (active ? '#09101e' : C.dim), 'center', '700');
  }
  function formatTime(sec) {
    const s = Math.max(0, sec);
    return s >= 60 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : `${s.toFixed(1)}s`;
  }

  class Particles {
    constructor() { this.list = []; }
    burst(x, y, color = C.gold, n = 12, speed = 160) {
      for (let i = 0; i < n; i++) {
        const a = rand(0, Math.PI * 2);
        const s = rand(speed * 0.3, speed);
        this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
          life: rand(0.3, 0.75), max: 0.75, color, size: rand(2, 5) });
      }
    }
    update(dt) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const p = this.list[i];
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt;
        p.life -= dt;
        if (p.life <= 0) this.list.splice(i, 1);
      }
    }
    render(ctx) {
      for (const p of this.list) {
        ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  const KEY_MAP = {
    ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
    ' ': 'space', Enter: 'enter', Escape: 'esc', Backspace: 'back',
    a: 'left', d: 'right', w: 'up', s: 'down', z: 'z', x: 'x',
  };
  function normKey(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    return KEY_MAP[k] || k;
  }

  class Game {
    constructor(canvas, hooks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.W = W; this.H = H;
      this.hooks = hooks || {};
      this.keys = new Set();
      this.just = new Set();
      this.mouse = { x: W / 2, y: H / 2, down: false };
      this.score = 0;
      this.time = 0;
      this.difficulty = difficulty;
      this.ended = false;
      this.running = false;
      this._raf = 0;
      this._last = 0;
      this._dpr = 1;
    }
    // 子类覆写
    setup() {}
    update(dt) {}
    render(ctx) {}
    destroy() {}
    onKeyDown(k) {}
    onKeyUp(k) {}
    onPointerDown(x, y, btn) {}
    onPointerUp(x, y, btn) {}
    onPointerMove(x, y) {}

    start() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this._dpr = dpr;
      this.canvas.width = W * dpr;
      this.canvas.height = H * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.setup();
      this.running = true;
      this._last = performance.now();
      this._loop(this._last);
    }
    _loop(now) {
      if (!this.running) return;
      const dt = clamp((now - this._last) / 1000, 0, 0.05);
      this._last = now;
      this.time += dt;
      this.update(dt * DIFF_DT[difficulty] || dt);
      this.render(this.ctx);
      this.just.clear();
      if (this.running) this._raf = requestAnimationFrame((t) => this._loop(t));
    }
    stop() {
      this.running = false;
      cancelAnimationFrame(this._raf);
    }
    dispose() {
      this.stop();
      this.destroy();
    }
    pressed(k) { return this.just.has(k); }
    held(k) { return this.keys.has(k); }
    dir4() {
      let dx = 0, dy = 0;
      if (this.held('left')) dx -= 1;
      if (this.held('right')) dx += 1;
      if (this.held('up')) dy -= 1;
      if (this.held('down')) dy += 1;
      return { dx, dy };
    }
    setScore(v) {
      this.score = Math.max(0, Math.round(v));
      if (this.hooks.onScore) this.hooks.onScore(this.score);
    }
    addScore(v) { this.setScore(this.score + v); }
    hint(msg) { if (this.hooks.onHint) this.hooks.onHint(msg); }
    beep(freq, dur, type, vol) { sound(freq, dur, type, vol); }
    finish(win = true, msg = '') {
      if (this.ended) return;
      this.ended = true;
      this.stop();
      if (this.hooks.onFinish) this.hooks.onFinish(this.score, win, msg);
    }
    keyDown(k, e) {
      if (this.ended) return;
      if (!this.keys.has(k)) this.just.add(k);
      this.keys.add(k);
      this.onKeyDown(k, e);
    }
    keyUp(k, e) {
      this.keys.delete(k);
      this.onKeyUp(k, e);
    }
    pointer(type, x, y, btn = 0) {
      if (this.ended) return;
      this.mouse.x = x; this.mouse.y = y;
      if (type === 'down') { this.mouse.down = true; this.onPointerDown(x, y, btn); }
      else if (type === 'up') { this.mouse.down = false; this.onPointerUp(x, y, btn); }
      else this.onPointerMove(x, y);
    }
  }

  function register(id, factory) {
    registry[id] = factory;
  }
  function create(id, canvas, hooks) {
    const factory = registry[id];
    if (!factory) throw new Error('未注册游戏: ' + id);
    const g = new Game(canvas, hooks);
    factory(g);
    return g;
  }
  function has(id) { return !!registry[id]; }
  function ids() { return Object.keys(registry); }
  const Ext = Object.create(null);

  /* 难度系统：全局三档，作用于所有 1060 款游戏 */
  const DIFFS = ['easy', 'normal', 'hard'];
  const DIFF_LABEL = { easy: '简单', normal: '普通', hard: '困难' };
  const DIFF_DT = { easy: 0.72, normal: 1, hard: 1.3 };
  let difficulty = 'normal';
  function setDifficulty(level) { if (DIFFS.includes(level)) difficulty = level; return difficulty; }
  function getDifficulty() { return difficulty; }
  function getDifficultyLabel() { return DIFF_LABEL[difficulty]; }

  function applyDifficulty(src, engine = '') {
    const c = Object.assign({}, src || {});
    if (difficulty === 'normal') return c;
    const easy = difficulty === 'easy';
    const scale = (k, fn) => { if (typeof c[k] === 'number') c[k] = fn(c[k]); };
    const isKids = engine.startsWith('k-');

    // 运动速度、刷新频率、风力
    ['speed', 'rate', 'bpm', 'wind', 'vy'].forEach(k => scale(k, v => +(v * (easy ? 0.76 : 1.28)).toFixed(3)));
    // 观察/预览窗口与判定区
    ['showTime', 'preview'].forEach(k => scale(k, v => +(v * (easy ? 1.45 : 0.72)).toFixed(3)));
    scale('zone', v => Math.round(v * (easy ? 1.35 : 0.7)));
    scale('turns', v => clamp(v + (easy ? 1 : -1), 1, 3));
    // 限时与生命
    ['limit', 'duration'].forEach(k => scale(k, v => Math.round(v * (easy ? 1.4 : 0.76))));
    scale('lives', v => easy ? v + 2 : Math.max(1, v - 1));
    // 目标量：按引擎语义区分
    if (engine === 'g-stack') scale('goal', v => Math.max(4, Math.round(v + (easy ? -3 : 3))));
    else scale('goal', v => Math.round(v * (easy ? 1.4 : 0.76)));
    scale('distance', v => Math.round(v * (easy ? 0.7 : 1.3)));
    if (engine === 'g-match3') { scale('target', v => Math.round(v * (easy ? 0.7 : 1.3))); scale('moves', v => v + (easy ? 8 : -5)); }
    else if (engine === 'g-merge') scale('moves', v => v ? v + (easy ? 15 : -10) : 0);
    else {
      ['moves', 'shots', 'retries'].forEach(k => scale(k, v => Math.max(1, Math.round(v * (easy ? 1.3 : 0.8)))));
      if (isKids || ['g-quiz', 'g-stroop', 'g-word'].includes(engine)) {
        scale('target', v => Math.max(3, Math.round(v * (easy ? 0.75 : 1.3))));
        scale('count', v => Math.max(3, Math.round(v * (easy ? 0.75 : 1.3))));
      }
    }
    ['rounds', 'beats'].forEach(k => scale(k, v => Math.max(3, Math.round(v * (easy ? 0.8 : 1.2)))));
    // 雷数、障碍与收集数量
    scale('mines', v => clamp(Math.round(v + (easy ? -3 : 3)), 3, 30));
    ['obstacles', 'walls', 'keys', 'stars'].forEach(k => scale(k, v => Math.max(0, Math.round(v + (easy ? -1 : 2)))));
    scale('maxSteps', v => Math.max(4, Math.round(v + (easy ? 4 : -2))));
    if (engine === 'g-nrow') c.ai = easy ? 'greedy' : 'strong';
    if ('hint' in c) c.hint = easy;
    return c;
  }

  function registerDynamic(catalog) {
    let n = 0;
    for (const item of catalog) {
      if (item.engine && Ext[item.engine] && !registry[item.id]) {
        const fn = Ext[item.engine], cfg = item.cfg || {}, engine = item.engine;
        register(item.id, (g) => fn(g, applyDifficulty(cfg, engine)));
        n++;
      }
    }
    return n;
  }

  return {
    W, H, C, COLORS, Game, Particles, Ext, registerDynamic,
    DIFFS, DIFF_LABEL, setDifficulty, getDifficulty, getDifficultyLabel, applyDifficulty,
    register, create, has, ids, sound, setMuted: (m) => { muted = m; }, isMuted: () => muted,
    rand, randInt, choice, shuffle, clamp, lerp, dist,
    rectHit, circleHit, rectOverlap, roundRect, fillRound, text, centerText, fillBg, button,
    formatTime, normKey,
  };
})();
