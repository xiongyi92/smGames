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

  function sound(freq = 440, dur = 0.08, type = 'sine', vol = 0.07, delay = 0) {
    if (muted) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + Math.max(0, delay);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), t0);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.01);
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
  function wrapLines(ctx, str, maxW, size) {
    const s = String(str || '');
    ctx.font = `600 ${size}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    const lines = [];
    let cur = '';
    const width = (t) => { try { return ctx.measureText(t).width; } catch (_) { return t.length * size; } };
    for (const ch of s) {
      if (ch === '\n') { lines.push(cur); cur = ''; continue; }
      if (cur && width(cur + ch) > maxW) { lines.push(cur); cur = ch; }
      else cur += ch;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function formatTime(sec) {
    const s = Math.max(0, sec);
    return s >= 60 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : `${s.toFixed(1)}s`;
  }

  /* 儿童答对庆祝动效：彩带、星芒、光环、浮字、连击徽章 */
  const FX_COLORS = ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#f06595', '#20c997', '#ffa94d'];
  function starPath(ctx, x, y, r, points = 5, inner = 0.44, rot = 0) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = rot + i * Math.PI / points - Math.PI / 2;
      const rr = i % 2 ? r * inner : r;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function makeGradient(ctx, kind, x1, y1, x2, y2, stops, fallback) {
    try {
      const g = kind === 'radial'
        ? ctx.createRadialGradient(x1, y1, 6, x1, y1, y2)
        : ctx.createLinearGradient(x1, y1, x2, y2);
      for (const [p, col] of stops) g.addColorStop(p, col);
      return g;
    } catch (_) { return fallback; }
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
      this._fx = null;
      this._fxTimer = 0;
      this.rules = null;
      this._rulesOpen = false;
      this.stats = null;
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
      this._rulesOpen = !!this.rules;
      this.running = true;
      this._last = performance.now();
      this._loop(this._last);
    }
    _loop(now) {
      if (!this.running) return;
      const dt = clamp((now - this._last) / 1000, 0, 0.05);
      this._last = now;
      this.time += dt;
      if (this._fx) this._updateFx(dt);
      this.update(dt * DIFF_DT[difficulty] || dt);
      this.render(this.ctx);
      this._renderFx(this.ctx);
      this._renderRules(this.ctx);
      this.just.clear();
      if (this.running) this._raf = requestAnimationFrame((t) => this._loop(t));
    }
    stop() {
      this.running = false;
      cancelAnimationFrame(this._raf);
    }
    dispose() {
      this.stop();
      if (this._fxTimer) clearTimeout(this._fxTimer);
      this._fxTimer = 0;
      this._fx = null;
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
    setRules(rules) { this.rules = rules || null; this._rulesOpen = !!rules && this.running; }
    showRules() { if (this.rules) this._rulesOpen = true; }
    hideRules() { this._rulesOpen = false; }
    toggleRules() { if (!this.rules) return false; this._rulesOpen = !this._rulesOpen; return this._rulesOpen; }
    beep(freq, dur, type, vol, delay) { sound(freq, dur, type, vol, delay); }

    /* 开局/随时查看的详细规则卡 */
    _renderRules(ctx) {
      if (!this._rulesOpen || !this.rules) return;
      const r = this.rules;
      const kids = !!r.kids;
      ctx.save();
      ctx.fillStyle = kids ? 'rgba(43, 63, 107, .48)' : 'rgba(6, 10, 22, .76)';
      ctx.fillRect(0, 0, W, H);
      const x = 38, y = 24, w = W - 76, h = H - 48;
      fillRound(ctx, x + 3, y + 6, w, h, 22, 'rgba(20, 40, 80, .28)');
      fillRound(ctx, x, y, w, h, 22, kids ? '#fffdf5' : '#16203a', kids ? '#ffd43b' : '#4cc9f0', 3);
      fillRound(ctx, x + 12, y + 12, w - 24, 50, 16, kids ? '#ffd43b' : '#22315a');
      if (kids && SM.Kids && SM.Kids.mascot) SM.Kids.mascot(ctx, x + 42, y + 37, 'happy', .55);
      text(ctx, `${r.icon || '🎮'} ${r.name}`, kids ? x + 72 : x + 28, y + 37, 18,
        kids ? '#2b3f6b' : '#eaf0ff', 'left', '800');
      text(ctx, '游戏规则', x + w - 28, y + 37, 14, kids ? '#7a4b00' : '#ffd166', 'right', '800');
      let cy = y + 80;
      const goalLines = wrapLines(ctx, '🎯 目标：' + r.goal, w - 48, 15).slice(0, 2);
      goalLines.forEach((ln, i) => text(ctx, ln, x + 24, cy + i * 21, 15, kids ? '#2b3f6b' : '#eaf0ff', 'left', '700'));
      cy += goalLines.length * 21 + 10;
      (r.steps || []).slice(0, 4).forEach((s, i) => {
        const bx = x + 26;
        ctx.fillStyle = kids && SM.Kids ? SM.Kids.BRIGHT[i % SM.Kids.BRIGHT.length] : C.accent;
        ctx.beginPath(); ctx.arc(bx, cy, 10, 0, Math.PI * 2); ctx.fill();
        text(ctx, String(i + 1), bx, cy, 11, '#ffffff', 'center', '800');
        const lines = wrapLines(ctx, s, w - 84, 14).slice(0, 2);
        lines.forEach((ln, k) => text(ctx, ln, x + 46, cy + k * 18, 14, kids ? '#42557c' : '#c6d4f2', 'left', '600'));
        cy += Math.max(1, lines.length) * 18 + 8;
      });
      const infoLines = wrapLines(ctx, `🕹 ${r.controls}  |  🏆 ${r.win}`, w - 48, 12).slice(0, 2);
      infoLines.forEach((ln, i) => text(ctx, ln, x + 24, cy + i * 17, 12, kids ? '#62779f' : '#9db0d6', 'left', '600'));
      cy += infoLines.length * 17 + 6;
      text(ctx, r.diffTip || '', x + 24, Math.min(cy + 6, y + h - 76), 12, kids ? '#e8590c' : '#ffd166', 'left', '700');
      const bw = 228, bh = 42, bx = (W - bw) / 2, by = y + h - 58;
      fillRound(ctx, bx + 1, by + 5, bw, bh, 14, kids ? '#e8590c' : '#176986');
      fillRound(ctx, bx, by, bw, bh, 14, kids ? '#ff922b' : C.accent);
      text(ctx, kids ? '我知道啦，开始玩！▶' : '知道了，开始游戏 ▶', W / 2, by + bh / 2 + 1, 16, '#ffffff', 'center', '800');
      ctx.restore();
    }

    /* 触发答对庆祝动效：彩带礼花 + 星芒 + 扩散光环 + 浮字 + 连击徽章 + 和弦 */
    celebrate(opts = {}) {
      const light = !!opts.light;
      const big = !!opts.big;
      const combo = Math.max(1, opts.combo || 1);
      const x = clamp(opts.x ?? W / 2, 40, W - 40);
      const y = clamp(opts.y ?? H * 0.42, 40, H - 40);
      const label = opts.text || (combo >= 3 ? `太棒了！连对 ${combo} 题！` : combo >= 2 ? '答对啦！真厉害！' : '答对啦！⭐');
      const dur = light ? 0.55 : (big ? 1.3 : 0.88);
      const confetti = [];
      const stars = [];
      const spawn = (sx, sy, angle, spread, count, power) => {
        for (let i = 0; i < count; i++) {
          const a = angle + rand(-spread, spread);
          const s = rand(power * 0.5, power);
          confetti.push({
            x: sx, y: sy, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
            w: rand(5, 11), h: rand(8, 16), rot: rand(0, 6.28), vrot: rand(-9, 9),
            phase: rand(0, 6.28), vphase: rand(8, 16), color: choice(FX_COLORS),
            life: rand(0.6, dur + 0.3), max: dur + 0.3,
          });
        }
      };
      if (light) {
        spawn(x, y, -Math.PI / 2, Math.PI, 16, 250);
      } else {
        spawn(26, H - 26, -Math.PI / 3, 0.38, 20 + Math.min(combo, 5) * 2, 520);
        spawn(W - 26, H - 26, -2 * Math.PI / 3, 0.38, 20 + Math.min(combo, 5) * 2, 520);
        spawn(x, y, -Math.PI / 2, Math.PI, 18 + Math.min(combo, 5) * 3, 350);
      }
      const nStars = light ? 9 : 14 + Math.min(combo, 5) * 2;
      for (let i = 0; i < nStars; i++) {
        const a = (i / nStars) * Math.PI * 2 + rand(-0.14, 0.14);
        stars.push({
          x, y, vx: Math.cos(a) * rand(120, light ? 200 : 320),
          vy: Math.sin(a) * rand(120, light ? 200 : 320),
          r: rand(4, light ? 7 : 10), rot: rand(0, 6.28), vrot: rand(-6, 6),
          color: choice(FX_COLORS), life: rand(0.4, 0.8), max: 0.8,
        });
      }
      const rings = light
        ? [{ x, y, delay: 0, maxR: 130, color: '#ffd43b', life: 0.45, max: 0.45 }]
        : [
          { x, y, delay: 0, maxR: 200, color: '#ffd43b', life: 0.55, max: 0.55 },
          { x, y, delay: 0.09, maxR: 260, color: '#4dabf7', life: 0.65, max: 0.65 },
          { x, y, delay: 0.2, maxR: 320, color: '#f06595', life: 0.7, max: 0.7 },
        ];
      this._fx = {
        t: 0, dur, x, y, label, combo, big, light,
        lock: !light, active: true, pendingFinish: null,
        confetti, stars, rings,
        bursts: light ? [] : [
          { t: 0.22, x: clamp(x + rand(-150, 150), 60, W - 60), y: clamp(y + rand(-90, 40), 60, H - 90), done: false },
          { t: 0.46, x: clamp(x + rand(-180, 180), 60, W - 60), y: clamp(y + rand(-110, 40), 60, H - 90), done: false },
        ],
      };
      // 欢快上行和弦（随连击升调）
      const lift = Math.min(combo - 1, 5) * 40;
      const notes = light ? [659, 880] : [523, 659, 784, 1046];
      notes.forEach((f, i) => sound(f + lift, light ? 0.14 : 0.22, 'triangle', light ? 0.04 : 0.06, i * 0.055));
      if (!light) sound(1568 + lift, 0.3, 'sine', 0.035, 0.22);
      if (this._fxTimer) clearTimeout(this._fxTimer);
      const self = this;
      this._fxTimer = setTimeout(() => self._updateFx(dur + 0.2), (dur + 0.25) * 1000);
    }
    _updateFx(dt) {
      const fx = this._fx;
      if (!fx || !fx.active) return;
      fx.t += dt;
      for (const p of fx.confetti) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vy += 460 * dt; p.vx *= Math.pow(0.985, dt * 60);
        p.rot += p.vrot * dt; p.phase += p.vphase * dt;
        p.life -= dt;
      }
      for (const s of fx.stars) {
        s.x += s.vx * dt; s.y += s.vy * dt;
        s.vx *= Math.pow(0.94, dt * 60); s.vy *= Math.pow(0.94, dt * 60);
        s.rot += s.vrot * dt; s.life -= dt;
      }
      for (const b of fx.bursts) {
        if (!b.done && fx.t >= b.t) {
          b.done = true;
          for (let i = 0; i < 18; i++) {
            const a = rand(0, Math.PI * 2), s = rand(90, 250);
            fx.confetti.push({
              x: b.x, y: b.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
              w: rand(4, 8), h: rand(6, 12), rot: rand(0, 6.28), vrot: rand(-10, 10),
              phase: rand(0, 6.28), vphase: rand(8, 16), color: choice(FX_COLORS),
              life: rand(0.5, 0.9), max: 0.9,
            });
          }
        }
      }
      fx.confetti = fx.confetti.filter(p => p.life > 0 && p.y < H + 40);
      fx.stars = fx.stars.filter(s => s.life > 0);
      if (fx.t >= fx.dur) {
        fx.active = false;
        const pf = fx.pendingFinish;
        this._fx = null;
        if (this._fxTimer) { clearTimeout(this._fxTimer); this._fxTimer = 0; }
        if (pf) this._doFinish(pf.win, pf.msg);
      }
    }
    _renderFx(ctx) {
      const fx = this._fx;
      if (!fx) return;
      ctx.save();
      const t = fx.t;
      // 全屏闪光与中心暖光
      const flash = clamp(1 - t / 0.28, 0, 1);
      if (flash > 0) {
        ctx.fillStyle = `rgba(255, 250, 220, ${(fx.light ? 0.12 : 0.22) * flash})`;
        ctx.fillRect(0, 0, W, H);
      }
      const glow = clamp(1 - t / 0.62, 0, 1);
      if (glow > 0) {
        ctx.fillStyle = makeGradient(ctx, 'radial', fx.x, fx.y, 230, 0,
          [[0, `rgba(255, 236, 150, ${0.55 * glow})`],
           [0.5, `rgba(255, 190, 90, ${0.18 * glow})`],
           [1, 'rgba(255, 190, 90, 0)']], `rgba(255, 236, 150, ${0.25 * glow})`);
        ctx.fillRect(0, 0, W, H);
      }
      // 扩散光环
      for (const r of fx.rings) {
        const lt = t - r.delay;
        if (lt < 0 || lt > r.life) continue;
        const p = lt / r.life;
        ctx.globalAlpha = (1 - p) * 0.85;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = Math.max(1, 7 * (1 - p));
        ctx.beginPath(); ctx.arc(r.x, r.y, 12 + r.maxR * (1 - Math.pow(1 - p, 3)), 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // 拖尾星芒
      for (const s of fx.stars) {
        const a = clamp(s.life / s.max, 0, 1);
        ctx.globalAlpha = a;
        ctx.strokeStyle = s.color; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.045, s.y - s.vy * 0.045); ctx.stroke();
        starPath(ctx, s.x, s.y, s.r * (0.5 + a * 0.5), 5, 0.42, s.rot);
        ctx.fillStyle = s.color; ctx.fill();
      }
      // 翻片彩带
      for (const p of fx.confetti) {
        ctx.globalAlpha = Math.min(1, clamp(p.life / p.max, 0, 1) * 1.6);
        ctx.save();
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.scale(Math.cos(p.phase) || 0.15, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      // 弹跳浮字
      const fade = clamp(1 - (t - (fx.dur - 0.3)) / 0.3, 0, 1);
      const pop = clamp(t / 0.18, 0, 1);
      const scale = fx.light ? 0.75 + 0.25 * pop : 0.4 + 0.72 * (1 - Math.pow(1 - pop, 3)) - 0.12 * Math.sin(pop * Math.PI);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.translate(fx.x, fx.y - Math.min(fx.light ? 26 : 46, t * 48));
      ctx.scale(scale, scale);
      ctx.font = `900 ${fx.light ? 26 : 34}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(43, 63, 107, 0.88)';
      ctx.strokeText(fx.label, 0, 0);
      ctx.fillStyle = makeGradient(ctx, 'linear', 0, -20, 0, 20,
        [[0, '#fff9c4'], [0.5, '#ffd43b'], [1, '#ff922b']], '#ffd43b');
      ctx.fillText(fx.label, 0, 0);
      ctx.restore();
      // 连击徽章
      if (!fx.light && fx.combo >= 2) {
        ctx.save();
        ctx.globalAlpha = fade;
        const bx = W / 2, by = 92 - Math.min(20, t * 22), bw = 190, bh = 40;
        roundRect(ctx, bx - bw / 2, by - bh / 2, bw, bh, 20);
        ctx.fillStyle = makeGradient(ctx, 'linear', bx - bw / 2, 0, bx + bw / 2, 0,
          [[0, '#ff6b6b'], [0.5, '#ffa94d'], [1, '#f06595']], '#ffa94d');
        ctx.fill();
        ctx.strokeStyle = '#fff3bf'; ctx.lineWidth = 2.5; ctx.stroke();
        text(ctx, `🔥 连对 ×${fx.combo}  🔥`, bx, by, 19, '#ffffff', 'center', '800');
        ctx.restore();
      }
      ctx.restore();
    }
    _doFinish(win, msg) {
      if (this.ended) return;
      this.ended = true;
      this.stop();
      const stats = Object.assign({ duration: Math.round(this.time) }, this.stats || {});
      if (this.hooks.onFinish) this.hooks.onFinish(this.score, win, msg, stats);
    }
    /* 儿童 / 应用题引擎在结算前上报答对、答错等统计，供答题历史使用 */
    reportStats(obj) {
      this.stats = Object.assign({}, this.stats || {}, obj || {});
    }
    finish(win = true, msg = '') {
      if (this.ended) return;
      if (this._fx && this._fx.active) {
        if (!this._fx.pendingFinish) this._fx.pendingFinish = { win, msg };
        return;
      }
      this._doFinish(win, msg);
    }
    keyDown(k, e) {
      if (this._rulesOpen) {
        if (k === 'enter' || k === 'space' || k === 'esc') { this._rulesOpen = false; this.beep(680, 0.08, 'triangle'); }
        return;
      }
      if (this.ended || (this._fx && this._fx.active && this._fx.lock)) return;
      if (!this.keys.has(k)) this.just.add(k);
      this.keys.add(k);
      this.onKeyDown(k, e);
    }
    keyUp(k, e) {
      this.keys.delete(k);
      this.onKeyUp(k, e);
    }
    pointer(type, x, y, btn = 0) {
      if (this._rulesOpen) {
        if (type === 'down' && Math.abs(x - W / 2) <= 114 && y >= H - 90 && y <= H - 34) {
          this._rulesOpen = false;
          this.beep(680, 0.08, 'triangle');
        }
        return;
      }
      if (this.ended || (this._fx && this._fx.active && this._fx.lock)) return;
      this.mouse.x = x; this.mouse.y = y;
      if (type === 'down') { this.mouse.down = true; this.onPointerDown(x, y, btn); }
      else if (type === 'up') { this.onPointerUp(x, y, btn); this.mouse.down = false; }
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
