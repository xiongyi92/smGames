/* 全平台童趣视觉特效层：一次性挂接到 SM.Game，覆盖全部 33060 款游戏 */
(function () {
  const SM = window.SM;
  if (!SM) return;
  const { W, H, clamp } = SM;
  const CANDY = ['#ff6b6b', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#f06595', '#20c997', '#ffa94d'];
  const CHEERS = ['太棒了！⭐', '真厉害！🎉', '好样的！🌟', '闪闪发光！✨', '继续冲呀！🚀'];
  const ENCOURAGE = ['差一点点，再来～', '加油，你可以的！', '再试一次吧 💪'];

  let enabled = true;
  try { if (localStorage.getItem('smgames_fx') === '0') enabled = false; } catch (_) {}
  // 全平台关闭特效时的总开关（大厅「特效关」），与单局状态独立
  let allowCelebrate = true;

  const stateOf = (g) => {
    if (!g._kidFx) {
      const bubbles = [];
      for (let i = 0; i < 12; i++) {
        const edge = i % 4;
        bubbles.push({
          edge,
          p: (i * 0.37) % 1,
          sp: 0.045 + (i % 4) * 0.016,
          r: 3 + (i % 4) * 2.2,
          col: CANDY[i % CANDY.length],
          star: i % 3 === 0,
          phase: i * 1.3,
        });
      }
      g._kidFx = {
        t: 0, bubbles, pops: [], mascot: null,
        combo: 0, lastScoreAt: -99, lastBeep: -99,
        announce: null,
      };
    }
    return g._kidFx;
  };

  function posOf(b, t) {
    const drift = (t * b.sp + b.p) % 1;
    if (b.edge === 0) return { x: 12 + b.p * 52, y: H - drift * (H + 40) };
    if (b.edge === 1) return { x: W - 12 - b.p * 52, y: drift * (H + 40) - 20 };
    if (b.edge === 2) return { x: drift * (W + 40) - 20, y: 10 + b.p * 26 };
    return { x: W - drift * (W + 40) + 20, y: H - 10 - b.p * 26 };
  }

  function star(ctx, x, y, r, col, rot) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5 - Math.PI / 2;
      const rr = i % 2 ? r * 0.44 : r;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = col; ctx.fill();
    ctx.restore();
  }

  function bubbleSpeech(ctx, text, emoji, mood, alpha) {
    const x = W - 108, y = H - 66;
    ctx.save();
    ctx.globalAlpha = alpha;
    const bw = 176, bh = 46, bx = x - bw / 2, by = y - 40;
    SM.fillRound(ctx, bx + 2, by + 4, bw, bh, 14, 'rgba(43, 63, 107, .25)');
    SM.fillRound(ctx, bx, by, bw, bh, 14, '#fffdf3', '#ffd43b', 2.5);
    ctx.beginPath();
    ctx.moveTo(x - 8, by + bh); ctx.lineTo(x + 4, by + bh + 9); ctx.lineTo(x + 14, by + bh);
    ctx.closePath(); ctx.fillStyle = '#fffdf3'; ctx.fill();
    SM.text(ctx, text, x, by + bh / 2, 12.5, '#3b4f76', 'center', '800');
    // 小黄鸡吉祥物
    const cy = y + 12;
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(x, cy, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f08c00'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#f08c00';
    ctx.beginPath(); ctx.moveTo(x - 4, cy - 16); ctx.lineTo(x, cy - 22); ctx.lineTo(x + 5, cy - 16); ctx.fill();
    ctx.fillStyle = '#2b3f6b';
    if (mood === 'happy') {
      ctx.lineWidth = 2.2; ctx.strokeStyle = '#2b3f6b';
      [-6, 6].forEach(dx => { ctx.beginPath(); ctx.arc(x + dx, cy - 3, 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); });
    } else {
      [-6, 6].forEach(dx => { ctx.beginPath(); ctx.arc(x + dx, cy - 3, 2.3, 0, 7); ctx.fill(); });
    }
    ctx.fillStyle = '#ff922b';
    ctx.beginPath(); ctx.moveTo(x - 4, cy + 3); ctx.lineTo(x + 4, cy + 3); ctx.lineTo(x, cy + 7); ctx.fill();
    if (emoji) SM.text(ctx, emoji, x + 20, cy - 16, 14, '#ff6b6b', 'center', '700');
    ctx.restore();
  }

  function drawAmbient(g, ctx) {
    const st = stateOf(g);
    // 动态糖果边框（低遮挡，只在四周 5px）
    if (enabled) {
      const hue = (st.t * 28) % 360;
      ctx.save();
      const grad = ctx.createLinearGradient ? ctx.createLinearGradient(0, 0, W, H) : null;
      if (grad) {
        [[0, `hsl(${hue}, 92%, 66%)`], [0.35, `hsl(${(hue + 90) % 360}, 90%, 68%)`],
         [0.7, `hsl(${(hue + 180) % 360}, 88%, 66%)`], [1, `hsl(${(hue + 270) % 360}, 92%, 68%)`]]
          .forEach(([p, c]) => grad.addColorStop(p, c));
        ctx.strokeStyle = grad;
      } else ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, W - 6, H - 6);
      ctx.globalAlpha = 0.34;
      ctx.lineWidth = 10;
      ctx.strokeRect(9, 9, W - 18, H - 18);
      ctx.restore();

      // 四周漂浮的泡泡与星光，绝不挡住中央游戏区
      for (const b of st.bubbles) {
        const p = posOf(b, st.t);
        const a = 0.2 + 0.14 * Math.sin(st.t * 2 + b.phase);
        ctx.save();
        ctx.globalAlpha = Math.max(0.08, a);
        if (b.star) star(ctx, p.x, p.y, b.r + 1.5, b.col, st.t * 0.9 + b.phase);
        else {
          ctx.fillStyle = b.col;
          ctx.beginPath(); ctx.arc(p.x, p.y, b.r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1; ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 开局关卡小横幅
    if (st.announce && st.announce.life > 0) {
      const a = st.announce;
      ctx.save();
      ctx.globalAlpha = clamp(a.life / 0.35, 0, 1);
      const bw = Math.min(360, 120 + a.label.length * 14), bh = 36;
      const bx = (W - bw) / 2, by = 14 + (1 - clamp(a.life / 1.2, 0, 1)) * -8;
      SM.fillRound(ctx, bx + 2, by + 4, bw, bh, 18, 'rgba(43, 63, 107, .28)');
      SM.fillRound(ctx, bx, by, bw, bh, 18, '#fff9e6', '#ffd43b', 2);
      SM.text(ctx, a.label, W / 2, by + bh / 2 + 1, 14, '#2b3f6b', 'center', '800');
      ctx.restore();
    }

    // 得分浮星与连击
    for (const p of st.pops) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / 0.45, 0, 1);
      const sc = 0.7 + 0.3 * clamp((0.9 - p.life) / 0.15, 0, 1);
      ctx.translate(p.x, p.y);
      ctx.scale(sc, sc);
      ctx.font = '900 20px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(43, 63, 107, .85)';
      ctx.strokeText(p.label, 0, 0);
      ctx.fillStyle = p.col;
      ctx.fillText(p.label, 0, 0);
      for (let i = 0; i < 3; i++) {
        star(ctx, Math.cos(i * 2.1 + p.seed) * 34, Math.sin(i * 2.1 + p.seed) * 18, 3.5, CANDY[(i + p.seed | 0) % CANDY.length], st.t * 2);
      }
      ctx.restore();
    }

    if (st.mascot && st.mascot.life > 0) {
      bubbleSpeech(ctx, st.mascot.text, st.mascot.emoji, st.mascot.mood, clamp(st.mascot.life / 0.4, 0, 1));
    }
  }

  function step(g, dt) {
    const st = stateOf(g);
    st.t += dt;
    for (let i = st.pops.length - 1; i >= 0; i--) {
      const p = st.pops[i];
      p.y -= 34 * dt; p.life -= dt;
      if (p.life <= 0) st.pops.splice(i, 1);
    }
    if (st.mascot) {
      st.mascot.life -= dt;
      if (st.mascot.life <= 0) st.mascot = null;
    }
    if (st.announce) {
      st.announce.life -= dt;
      if (st.announce.life <= 0) st.announce = null;
    }
  }

  function say(g, text, mood = 'happy', emoji = '⭐', life = 1.7) {
    stateOf(g).mascot = { text, mood, emoji, life };
  }

  function hook(g) {
    if (g._kidFxHooked) return;
    g._kidFxHooked = true;

    const origAddScore = g.addScore.bind(g);
    g.addScore = function (v) {
      origAddScore(v);
      if (!enabled || !v || v <= 0) return;
      const st = stateOf(this);
      const now = this.time;
      st.combo = now - st.lastScoreAt < 1.8 ? Math.min(st.combo + 1, 9) : 1;
      st.lastScoreAt = now;
      if (st.pops.length >= 5) st.pops.shift();
      const label = st.combo >= 3 ? `+${v} 🔥×${st.combo}` : `+${v} ⭐`;
      st.pops.push({
        x: 120 + Math.random() * (W - 240),
        y: 92 + Math.random() * 70,
        label, col: CANDY[(st.combo + v) % CANDY.length],
        life: 0.9, seed: (Math.random() * 10) | 0,
      });
      if (now - st.lastBeep > 0.12) {
        st.lastBeep = now;
        this.beep(700 + Math.min(st.combo, 6) * 60, 0.06, 'triangle', 0.035);
      }
      if (st.combo === 3 || st.combo === 6) say(this, CHEERS[st.combo % CHEERS.length], 'happy', '🔥', 1.5);
    };

    const origFinish = g.finish.bind(g);
    g.finish = function (win = true, msg = '') {
      if (!enabled) { origFinish(win, msg); return; }
      // 仅「胜利且非庆祝链内」时触发大庆祝；庆祝进行中由 celebrate 负责挂起 pendingFinish，避免重复触发
      if (win && !this.ended && !this._celebrating && !(this._fx && this._fx.active)) {
        this._celebrating = true;
        say(this, SM.choice(CHEERS), 'happy', '🎉', 1.8);
        this.celebrate({
          big: true,
          combo: clamp(1 + Math.floor(this.score / 80), 1, 5),
          text: this.score > 0 ? '通关啦！真棒！🎉' : '完成啦！真棒！🎉',
        });
        this._celebrating = false;
        origFinish(win, msg);
      } else if (!win && !this.ended) {
        say(this, SM.choice(ENCOURAGE), 'idle', '💪', 1.6);
        this.beep(300, 0.12, 'sine', 0.04, 0.06);
        origFinish(win, msg);
      } else origFinish(win, msg);
    };

    // 统一接管 celebrate：关闭特效时直接结算，不再播放动画
    const origCelebrate = g.celebrate.bind(g);
    g.celebrate = function (opts = {}) {
      if (!enabled) {
        if (opts && opts.big) this.finish(true, '通关啦！');
        return;
      }
      if (this.ended) return;
      return origCelebrate(opts);
    };

    const origRender = g.render.bind(g);
    g.render = function (ctx) {
      ctx.save && ctx.save();
      if (enabled && ctx.filter !== undefined) ctx.filter = 'saturate(1.16) brightness(1.04)';
      try { origRender(ctx); } finally { ctx.restore && ctx.restore(); }
    };

    const origRenderFx = g._renderFx.bind(g);
    g._renderFx = function (ctx) { origRenderFx(ctx); drawAmbient(this, ctx); };

    const origLoop = g._loop.bind(g);
    g._loop = function (now) {
      if (!this.running) return;
      const st = stateOf(this);
      const dt = st.lastNow ? clamp((now - st.lastNow) / 1000, 0, 0.05) : 0.016;
      st.lastNow = now;
      step(this, dt);
      origLoop(now);
    };
  }

  const origStart = SM.Game.prototype.start;
  SM.Game.prototype.start = function () {
    const label = SM._pendingAnnounce;
    SM._pendingAnnounce = null;
    hook(this);
    const r = origStart.call(this);
    if (label && enabled) stateOf(this).announce = { label, life: 1.25 };
    return r;
  };

  SM.Fx = {
    announce(icon, name) {
      if (!enabled) return;
      SM._pendingAnnounce = `${icon || '🎮'} ${name} · 开始闯关！`;
    },
    setEnabled(v) {
      enabled = !!v;
      allowCelebrate = enabled;
      try { localStorage.setItem('smgames_fx', enabled ? '1' : '0'); } catch (_) {}
      return enabled;
    },
    isEnabled() { return enabled; },
    setCelebrate(v) { allowCelebrate = !!v; return allowCelebrate; },
    isCelebrateOn() { return allowCelebrate; },
    say,
  };
})();
