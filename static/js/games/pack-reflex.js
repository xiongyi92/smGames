/* 反应挑战：10 款 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, fillRound, text, centerText, fillBg, button, Particles } = SM;

  /* 31. 打地鼠 */
  SM.register('whack', (g) => {
    const s = 108, ox = 150, oy = 105;
    let holes, spawnT, timeLeft, lives, particles;
    g.setup = () => {
      holes = Array.from({ length: 9 }, () => ({ type: 0, t: 0 }));
      spawnT = .5; timeLeft = 30; lives = 3; particles = new Particles();
      g.setScore(0); g.hint('快点冒头的地鼠，别打炸弹！');
    };
    g.update = (dt) => {
      timeLeft -= dt; spawnT -= dt;
      if (spawnT <= 0) {
        const free = holes.map((h, i) => h.type ? -1 : i).filter((i) => i >= 0);
        if (free.length) {
          const i = choice(free);
          holes[i] = { type: Math.random() < .2 ? 2 : 1, t: Math.max(.55, 1.15 - (30 - timeLeft) * 0.015) };
        }
        spawnT = Math.max(.25, .65 - (30 - timeLeft) * 0.008);
      }
      holes.forEach((h) => { if (h.type) { h.t -= dt; if (h.t <= 0) h.type = 0; } });
      particles.update(dt);
      if (timeLeft <= 0) g.finish(true, `时间到！得分 ${g.score}`);
    };
    g.onPointerDown = (x, y) => {
      for (let i = 0; i < 9; i++) {
        const hx = ox + (i % 3) * s, hy = oy + Math.floor(i / 3) * s;
        if (!rectHit(x, y, { x: hx, y: hy, w: s - 12, h: s - 12 })) continue;
        const h = holes[i];
        if (h.type === 1) {
          h.type = 0; g.addScore(10); g.beep(680, 0.07, 'triangle'); particles.burst(hx + s / 2, hy + s / 2, C.gold, 10, 110);
        } else if (h.type === 2) {
          h.type = 0; lives--; g.addScore(Math.max(0, g.score - 20)); g.beep(120, 0.25, 'sawtooth');
          particles.burst(hx + s / 2, hy + s / 2, C.red, 16, 150);
          if (lives <= 0) g.finish(false, '踩到太多炸弹了！');
        } else g.beep(190, 0.04, 'sine', 0.03);
        return;
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '打地鼠', 36, 26, C.orange);
      text(ctx, `剩余 ${timeLeft.toFixed(1)}s   ♥ ${lives}`, W / 2, 64, 14, C.dim, 'center');
      holes.forEach((h, i) => {
        const x = ox + (i % 3) * s, y = oy + Math.floor(i / 3) * s;
        fillRound(ctx, x, y, s - 12, s - 12, 18, '#111a30', C.line);
        if (h.type) {
          fillRound(ctx, x + 8, y + 8, s - 28, s - 28, 14, h.type === 1 ? '#6b4a2f' : C.red);
          text(ctx, h.type === 1 ? '🐹' : '💣', x + (s - 12) / 2, y + (s - 12) / 2, 38);
        }
      });
      particles.render(ctx);
    };
  });

  /* 32. 反应测速 */
  SM.register('reaction', (g) => {
    let phase, timer, startAt, results, falseStart;
    g.setup = () => { phase = 'wait'; timer = rand(1.2, 3.0); results = []; falseStart = false; g.setScore(0); g.hint('等画面变绿再按空格 / 点击，抢跑无效'); };
    function react() {
      if (phase === 'green') {
        const ms = Math.round((performance.now() - startAt));
        results.push(ms); g.setScore(Math.max(0, 1000 - ms)); g.beep(740, 0.1, 'triangle');
        if (results.length >= 5) {
          const avg = Math.round(results.reduce((a, b) => a + b, 0) / results.length);
          g.finish(true, `5 次平均反应 ${avg}ms（最佳 ${Math.min(...results)}ms）`);
        } else { phase = 'wait'; timer = rand(1.2, 2.8); g.hint(`第 ${results.length} 次：${ms}ms，继续！`); }
      } else if (phase === 'red') {
        falseStart = true; g.beep(140, 0.2, 'sawtooth'); g.hint('抢跑了！变绿再按');
      }
    }
    g.onKeyDown = (k) => { if (k === 'space') react(); };
    g.onPointerDown = () => react();
    g.update = (dt) => {
      if (phase === 'wait') { timer -= dt; if (timer <= 0) { phase = 'red'; startAt = performance.now(); } }
    };
    g.render = (ctx) => {
      fillBg(ctx, phase === 'green' ? '#083a2c' : phase === 'red' ? '#4a1024' : '#1a2340');
      centerText(ctx, '反应测速', 40, 26, C.text);
      fillRound(ctx, 80, 110, W - 160, 240, 20,
        phase === 'green' ? C.green : phase === 'red' ? C.red : '#29375f', '#ffffff44', 3);
      const msg = phase === 'green' ? '立刻点击 / 按空格！' : phase === 'red' ? '等待变绿…' : '准备，别抢跑';
      centerText(ctx, msg, 230, 30, '#fff');
      text(ctx, `已完成 ${results.length}/5 次   ${results.length ? '最近 ' + results[results.length - 1] + 'ms' : ''}`, W / 2, 400, 14, C.dim, 'center');
      if (falseStart) text(ctx, '⚠️ 有抢跑记录', W / 2, 430, 12, C.gold, 'center');
    };
  });

  /* 33. 红绿灯 */
  SM.register('redlight', (g) => {
    let pos, phase, timer, lives, moving;
    g.setup = () => { pos = 0; phase = 'green'; timer = 2.2; lives = 3; moving = false; g.setScore(0); g.hint('绿灯按住空格/鼠标前进，红灯必须停下'); };
    g.onKeyDown = (k) => { if (k === 'space') moving = true; };
    g.onKeyUp = (k) => { if (k === 'space') moving = false; };
    g.onPointerDown = () => { moving = true; };
    g.onPointerUp = () => { moving = false; };
    g.update = (dt) => {
      timer -= dt;
      if (timer <= 0) {
        phase = phase === 'green' ? 'red' : 'green';
        timer = phase === 'green' ? rand(1.4, 2.6) : rand(1.1, 2.0);
        g.beep(phase === 'green' ? 660 : 220, 0.1, 'triangle');
      }
      if (moving && phase === 'green') {
        pos += 26 * dt; g.setScore(Math.floor(pos * 10));
        if (pos >= 100) { g.finish(true, `冲过终点！剩余生命 ${lives}`); return; }
      } else if (moving && phase === 'red') {
        lives--; moving = false; g.beep(120, 0.3, 'sawtooth');
        if (lives <= 0) { g.finish(false, `闯红灯出局，进度 ${Math.floor(pos)}%`); return; }
        g.hint('闯红灯！剩余机会 ' + lives);
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '红绿灯', 36, 26, C.gold);
      fillRound(ctx, 60, 115, 520, 60, 30, '#1a2542', C.line);
      fillRound(ctx, 60, 115, Math.min(520, 520 * pos / 100), 60, 30, phase === 'green' ? C.green : C.red);
      text(ctx, Math.floor(pos) + '%', 320, 145, 26, '#fff', 'center', '800');
      ctx.fillStyle = phase === 'green' ? C.green : C.red;
      ctx.beginPath(); ctx.arc(320, 250, 45, 0, 7); ctx.fill();
      centerText(ctx, phase === 'green' ? 'GO! 前进' : 'STOP! 停', 250, 22, '#08101f');
      text(ctx, `♥ ${lives}   按住空格 / 鼠标前进，红灯松开`, W / 2, 350, 14, C.dim, 'center');
    };
  });

  /* 34. 接住宝物 */
  SM.register('catchfall', (g) => {
    let bx, items, spawnT, lives, particles;
    g.setup = () => { bx = W / 2; items = []; spawnT = .6; lives = 3; particles = new Particles(); g.setScore(0); g.hint('接住金币宝石，避开炸弹'); };
    g.update = (dt) => {
      const d = g.dir4();
      bx = clamp(bx + (d.dx || (g.mouse.down ? (g.mouse.x - bx) * 4 : 0)) * 360 * dt, 45, W - 45);
      spawnT -= dt;
      if (spawnT <= 0) {
        const r = Math.random();
        items.push({ x: rand(35, W - 35), y: -20, vy: rand(150, 240) + g.score * 0.05,
          kind: r < .18 ? 'bomb' : r < .45 ? 'gem' : 'coin' });
        spawnT = Math.max(.28, .65 - g.score * 0.0005);
      }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.y += it.vy * dt;
        if (it.y > H - 52 && it.y < H - 20 && Math.abs(it.x - bx) < 42) {
          items.splice(i, 1);
          if (it.kind === 'bomb') {
            lives--; g.addScore(Math.max(0, g.score - 30)); g.beep(120, 0.25, 'sawtooth');
            particles.burst(bx, H - 40, C.red, 16);
            if (lives <= 0) { g.finish(false, '被炸弹炸到，得分 ' + g.score); return; }
          } else {
            g.addScore(it.kind === 'gem' ? 30 : 10); g.beep(it.kind === 'gem' ? 880 : 620, 0.06, 'triangle');
            particles.burst(it.x, it.y, it.kind === 'gem' ? C.purple : C.gold, 8, 90);
            if (g.score >= 400) { g.finish(true, '收获满满，达成 400 分！'); return; }
          }
        } else if (it.y > H + 20) items.splice(i, 1);
      }
      particles.update(dt);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      items.forEach((it) => text(ctx, it.kind === 'bomb' ? '💣' : it.kind === 'gem' ? '💎' : '🪙', it.x, it.y, 26));
      fillRound(ctx, bx - 42, H - 46, 84, 30, 8, C.accent);
      fillRound(ctx, bx - 34, H - 40, 68, 18, 5, '#1a3a5c');
      particles.render(ctx);
      text(ctx, `♥ ${lives}   目标 400 分`, 14, 20, 13, C.dim);
    };
  });

  /* 35. 躲落方块 */
  SM.register('dodgebfall', (g) => {
    let px, blocks, spawnT, hits, survived, particles;
    g.setup = () => { px = W / 2; blocks = []; spawnT = .4; hits = 0; survived = 0; particles = new Particles(); g.setScore(0); };
    g.update = (dt) => {
      survived += dt; g.setScore(Math.floor(survived * 10));
      const d = g.dir4();
      px = clamp(px + (d.dx || (g.mouse.down ? (g.mouse.x - px) * 4 : 0)) * 320 * dt, 15, W - 15);
      spawnT -= dt;
      if (spawnT <= 0) {
        blocks.push({ x: rand(15, W - 15), y: -25, w: rand(22, 44), h: rand(22, 44), vy: rand(200, 320) + survived * 6 });
        spawnT = Math.max(.18, .55 - survived * 0.01);
      }
      for (let i = blocks.length - 1; i >= 0; i--) {
        const b = blocks[i]; b.y += b.vy * dt;
        if (rectHit(px, H - 30, { x: b.x - b.w / 2, y: b.y - b.h / 2, w: b.w, h: b.h })) {
          blocks.splice(i, 1); hits++; particles.burst(px, H - 30, C.red, 16, 160);
          g.beep(130, 0.2, 'sawtooth');
          if (hits >= 3) { g.finish(false, `坚持 ${survived.toFixed(1)}s，被击中 3 次`); return; }
        } else if (b.y - b.h / 2 > H) blocks.splice(i, 1);
      }
      particles.update(dt);
      if (survived >= 30) g.finish(true, '坚持 30 秒，闪避大师！');
    };
    g.render = (ctx) => {
      fillBg(ctx);
      blocks.forEach((b) => fillRound(ctx, b.x - b.w / 2, b.y - b.h / 2, b.w, b.h, 5, C.red, '#ff9eb5'));
      ctx.fillStyle = C.green; ctx.beginPath(); ctx.arc(px, H - 30, 11, 0, 7); ctx.fill();
      particles.render(ctx);
      text(ctx, `♥ ${3 - hits}   坚持 ${(30 - Math.min(30, survived)).toFixed(1)}s`, 14, 20, 14, C.dim);
    };
  });

  /* 36. 精准定格 */
  SM.register('stopbar', (g) => {
    const x0 = 60, x1 = W - 60, bw = x1 - x0;
    let pos, dir, targetX, targetW, round, total;
    function setupRound() {
      targetW = Math.max(24, 70 - round * 8);
      targetX = rand(x0 + 20, x1 - targetW - 20);
      pos = x0; dir = 1;
    }
    g.setup = () => { round = 0; total = 0; g.setScore(0); setupRound(); g.hint('指针进入金色区域时按空格 / 点击停止'); };
    function stop() {
      const center = pos, tc = targetX + targetW / 2;
      const err = Math.abs(center - tc);
      const pts = Math.max(0, Math.round(100 - err * 1.2));
      total += pts; g.setScore(Math.round(total / (round + 1)));
      g.beep(pts > 80 ? 880 : 440, 0.12, 'triangle');
      round++;
      if (round >= 5) { g.finish(total >= 250, `5 轮平均 ${Math.round(total / 5)} 分，总积 ${total}`); return; }
      setupRound(); g.hint(`上轮 ${pts} 分！继续`);
    }
    g.onKeyDown = (k) => { if (k === 'space') stop(); };
    g.onPointerDown = () => stop();
    g.update = (dt) => {
      pos += dir * (300 + round * 45) * dt;
      if (pos >= x1) { pos = x1; dir = -1; }
      if (pos <= x0) { pos = x0; dir = 1; }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '精准定格', 36, 26, C.gold);
      text(ctx, `第 ${round + 1}/5 轮   平均 ${g.score} 分`, W / 2, 66, 14, C.dim, 'center');
      fillRound(ctx, x0, 200, bw, 60, 12, '#1b2642', C.line);
      fillRound(ctx, targetX, 200, targetW, 60, 8, C.gold, '#fff5cc');
      text(ctx, '目标', targetX + targetW / 2, 230, 14, '#3b2a00', 'center', '800');
      ctx.fillStyle = C.accent; fillRound(ctx, pos - 5, 186, 10, 88, 4, C.accent);
      text(ctx, '空格 / 点击停止', W / 2, 330, 15, C.dim, 'center');
    };
  });

  /* 37. 切水果 */
  SM.register('fruitslice', (g) => {
    const FRUITS = ['🍉', '🍎', '🍍', '🍊', '🥝', '🍑'];
    let items, trail, timeLeft, particles, combo;
    g.setup = () => { items = []; trail = []; timeLeft = 30; particles = new Particles(); combo = 0; g.setScore(0); g.hint('按住鼠标拖动划过水果，避开炸弹'); };
    g.update = (dt) => {
      timeLeft -= dt;
      if (Math.random() < .55) {
        const bomb = Math.random() < .16;
        items.push({ x: rand(60, W - 60), y: H + 25, vx: rand(-110, 110), vy: rand(-560, -460),
          icon: bomb ? '💣' : choice(FRUITS), bomb, r: 20, cut: false });
      }
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.vy += 680 * dt; it.x += it.vx * dt; it.y += it.vy * dt;
        if (it.y > H + 40) items.splice(i, 1);
      }
      if (trail.length) {
        const last = trail[trail.length - 1];
        last.life -= dt; if (last.life <= 0) trail.shift();
      }
      particles.update(dt);
      if (timeLeft <= 0) g.finish(true, `切水果结束，得分 ${g.score}`);
    };
    g.onPointerMove = (x, y) => {
      if (!g.mouse.down) return;
      const prev = trail[trail.length - 1];
      trail.push({ x, y, life: .25 });
      if (trail.length > 12) trail.shift();
      if (!prev) return;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.cut || dist(x, y, it.x, it.y) > it.r + 8) continue;
        // 点到线段距离
        const dx = x - prev.x, dy = y - prev.y, len2 = dx * dx + dy * dy || 1;
        const t = clamp(((it.x - prev.x) * dx + (it.y - prev.y) * dy) / len2, 0, 1);
        if (dist(it.x, it.y, prev.x + t * dx, prev.y + t * dy) > it.r + 6) continue;
        it.cut = true;
        if (it.bomb) {
          combo = 0; g.addScore(Math.max(0, g.score - 50)); g.beep(110, 0.3, 'sawtooth');
          particles.burst(it.x, it.y, C.red, 22, 200); g.hint('切到炸弹 -50 分！');
        } else {
          combo++; g.addScore(10 + Math.min(combo, 5) * 2); g.beep(620 + combo * 50, 0.05, 'triangle');
          particles.burst(it.x, it.y, C.gold, 10, 130);
        }
        items.splice(i, 1);
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      items.forEach((it) => text(ctx, it.icon, it.x, it.y, 38));
      particles.render(ctx);
      if (trail.length > 1) {
        ctx.strokeStyle = C.accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(trail[0].x, trail[0].y);
        trail.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.stroke();
      }
      text(ctx, `剩余 ${timeLeft.toFixed(1)}s   连击 ${combo}`, 14, 20, 14, C.dim);
    };
  });

  /* 38. 靶心射击 */
  SM.register('targets', (g) => {
    let target, timeLeft, hits, misses, particles;
    function spawn() {
      target = { x: rand(70, W - 70), y: rand(80, H - 80), r: rand(32, 46), vx: rand(-70, 70), vy: rand(-55, 55), life: rand(1.1, 1.8) };
    }
    g.setup = () => { timeLeft = 25; hits = 0; misses = 0; particles = new Particles(); g.setScore(0); spawn(); g.hint('点击靶子，越靠中心分越高'); };
    g.onPointerDown = (x, y) => {
      if (!target) return;
      const d = dist(x, y, target.x, target.y);
      if (d <= target.r) {
        const pts = Math.round(10 + (1 - d / target.r) * 40);
        g.addScore(pts); hits++; g.beep(760, 0.08, 'triangle');
        particles.burst(target.x, target.y, C.gold, 12, 120);
        g.hint(`命中！+${pts} 分`); spawn();
      } else { misses++; g.addScore(Math.max(0, g.score - 5)); g.beep(160, 0.08); }
    };
    g.update = (dt) => {
      timeLeft -= dt;
      target.x += target.vx * dt; target.y += target.vy * dt; target.life -= dt;
      if (target.x < target.r || target.x > W - target.r) target.vx *= -1;
      if (target.y < target.r + 25 || target.y > H - target.r) target.vy *= -1;
      target.r = Math.max(16, target.r - 4 * dt);
      if (target.life <= 0) { misses++; spawn(); }
      particles.update(dt);
      if (timeLeft <= 0) g.finish(true, `命中 ${hits} 次，脱靶 ${misses} 次`);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      const t = target;
      [1, .72, .44, .18].forEach((f, i) => {
        ctx.fillStyle = i % 2 ? '#fff' : C.red;
        ctx.beginPath(); ctx.arc(t.x, t.y, t.r * f, 0, 7); ctx.fill();
      });
      particles.render(ctx);
      text(ctx, `剩余 ${timeLeft.toFixed(1)}s   命中 ${hits}   脱靶 ${misses}`, 14, 20, 14, C.dim);
    };
  });

  /* 39. 极速心算 */
  SM.register('mathrush', (g) => {
    let a, b, op, ans, opts, timeLeft, correct, wrong;
    function makeQ() {
      op = choice(['+', '-', '×']);
      if (op === '+') { a = randInt(5, 60); b = randInt(5, 60); ans = a + b; }
      else if (op === '-') { a = randInt(15, 80); b = randInt(2, a); ans = a - b; }
      else { a = randInt(2, 12); b = randInt(2, 9); ans = a * b; }
      const set = new Set([ans]);
      while (set.size < 4) set.add(Math.max(0, ans + randInt(-12, 12)));
      opts = shuffle([...set]);
    }
    g.setup = () => { timeLeft = 30; correct = 0; wrong = 0; g.setScore(0); makeQ(); g.hint('30 秒内答对越多越好，点选项或按 1-4'); };
    function answer(i) {
      if (opts[i] === ans) { g.addScore(20); correct++; g.beep(720, 0.06, 'triangle'); }
      else { g.addScore(Math.max(0, g.score - 5)); wrong++; g.beep(160, 0.1, 'sawtooth'); }
      makeQ();
    }
    g.onKeyDown = (k) => { if ('1234'.includes(k)) answer(Number(k) - 1); };
    g.onPointerDown = (x, y) => {
      opts.forEach((v, i) => { if (rectHit(x, y, { x: 100 + (i % 2) * 220, y: 280 + Math.floor(i / 2) * 80, w: 200, h: 62 })) answer(i); });
    };
    g.update = (dt) => { timeLeft -= dt; if (timeLeft <= 0) g.finish(true, `答对 ${correct} 题，答错 ${wrong} 题`); };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '极速心算', 36, 26, C.green);
      text(ctx, `剩余 ${timeLeft.toFixed(1)}s   对 ${correct}   错 ${wrong}`, W / 2, 62, 14, C.dim, 'center');
      fillRound(ctx, 120, 120, W - 240, 100, 16, '#131d36', C.line);
      centerText(ctx, `${a} ${op} ${b} = ?`, 170, 44, C.gold);
      opts.forEach((v, i) => button(ctx, 100 + (i % 2) * 220, 280 + Math.floor(i / 2) * 80, 200, 62, `${i + 1}.  ${v}`, { color: C.accent }));
    };
  });

  /* 40. 色彩干扰 (Stroop) */
  SM.register('stroop', (g) => {
    const NAMES = ['红', '绿', '蓝', '黄'];
    const COLORS = [C.red, C.green, C.accent, C.gold];
    let wordIdx, colorIdx, timeLeft, correct, wrong;
    function makeQ() { wordIdx = randInt(0, 3); colorIdx = randInt(0, 3); }
    g.setup = () => { timeLeft = 25; correct = 0; wrong = 0; g.setScore(0); makeQ(); g.hint('选“字体颜色”，不要被文字含义骗了！'); };
    function answer(i) {
      if (i === colorIdx) { g.addScore(20); correct++; g.beep(740, 0.06, 'triangle'); }
      else { g.addScore(Math.max(0, g.score - 10)); wrong++; g.beep(160, 0.12, 'sawtooth'); }
      makeQ();
    }
    g.onKeyDown = (k) => { if ('1234'.includes(k)) answer(Number(k) - 1); };
    g.onPointerDown = (x, y) => {
      COLORS.forEach((_, i) => { if (rectHit(x, y, { x: 70 + i * 130, y: 320, w: 110, h: 70 })) answer(i); });
    };
    g.update = (dt) => { timeLeft -= dt; if (timeLeft <= 0) g.finish(true, `答对 ${correct}，答错 ${wrong}`); };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '色彩干扰', 36, 26, C.pink);
      text(ctx, `剩余 ${timeLeft.toFixed(1)}s   对 ${correct}   错 ${wrong}   选字体颜色`, W / 2, 64, 13, C.dim, 'center');
      fillRound(ctx, 160, 120, 320, 150, 18, '#131d36', C.line);
      centerText(ctx, NAMES[wordIdx], 195, 86, COLORS[colorIdx]);
      COLORS.forEach((col, i) => button(ctx, 70 + i * 130, 320, 110, 70, NAMES[i], { color: col, size: 20 }));
    };
  });
})();
