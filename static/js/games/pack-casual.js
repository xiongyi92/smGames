/* 休闲技巧：10 款 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, rectOverlap, fillRound, text, centerText, fillBg, button, Particles } = SM;

  /* 51. 平衡木 */
  SM.register('balance', (g) => {
    let angle, ball, vx, vy, stars, collected, particles;
    const halfLen = 150, cy = 300;
    function spawnStar() {
      stars.push({ x: rand(140, W - 140), y: rand(100, 220), got: false });
    }
    g.setup = () => {
      angle = 0; ball = { x: W / 2, y: 270 }; vx = 0; vy = 0;
      stars = []; collected = 0; particles = new Particles();
      for (let i = 0; i < 3; i++) spawnStar();
      g.setScore(0); g.hint('←→ 或鼠标倾斜木板，让小球吃星星别滚落');
    };
    g.update = (dt) => {
      const d = g.dir4();
      if (d.dx) angle = clamp(angle + d.dx * 1.3 * dt, -0.55, 0.55);
      else if (g.mouse.down) angle = clamp((g.mouse.x - W / 2) / 300, -0.55, 0.55);
      else angle *= 0.99;
      vy += 620 * dt;
      ball.x += vx * dt; ball.y += vy * dt;
      // 木板线段碰撞：y = cy + (x - W/2) * tan(angle)
      const beamY = cy + (ball.x - W / 2) * Math.tan(angle);
      if (Math.abs(ball.x - W / 2) <= halfLen && ball.y + 9 >= beamY && ball.y - 9 <= beamY + 18 && vy >= 0) {
        ball.y = beamY - 9;
        vy = -vy * 0.22;
        vx += Math.tan(angle) * 850 * dt;
        vx *= 0.992;
      }
      stars.forEach((s) => { if (!s.got && dist(ball.x, ball.y, s.x, s.y) < 24) {
        s.got = true; collected++; g.addScore(50); g.beep(780, 0.09, 'triangle'); particles.burst(s.x, s.y, C.gold, 10, 100);
      } });
      if (stars.every((s) => s.got)) { stars = []; spawnStar(); spawnStar(); spawnStar(); }
      particles.update(dt);
      if (ball.y > H + 20 || ball.x < -20 || ball.x > W + 20) g.finish(false, `收集 ${collected} 颗星星，得分 ${g.score}`);
      if (collected >= 8) g.finish(true, '收集 8 颗星星，平衡大师！');
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '平衡木', 34, 24, C.orange);
      text(ctx, `星星 ${collected}/8   倾角 ${Math.round(angle * 57)}°`, W / 2, 54, 13, C.dim, 'center');
      stars.filter((s) => !s.got).forEach((s) => text(ctx, '⭐', s.x, s.y, 26));
      ctx.save(); ctx.translate(W / 2, cy); ctx.rotate(angle);
      fillRound(ctx, -halfLen, -6, halfLen * 2, 12, 6, C.accent);
      ctx.restore();
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(ball.x, ball.y, 9, 0, 7); ctx.fill();
      particles.render(ctx);
    };
  });

  /* 52. 迷你高尔夫 */
  SM.register('golf', (g) => {
    let ball, hole, obstacles, strokes, dragging, aim;
    g.setup = () => {
      ball = { x: 90, y: 390, vx: 0, vy: 0, r: 8 };
      hole = { x: 540, y: 110, r: 14 };
      obstacles = [{ x: 220, y: 230, w: 24, h: 160 }, { x: 370, y: 100, w: 24, h: 180 }, { x: 460, y: 320, w: 110, h: 20 }];
      strokes = 0; dragging = false; aim = null;
      g.setScore(0); g.hint('从球向反方向拖拽蓄力，松开击球入洞');
    };
    g.onPointerDown = (x, y) => { if (Math.hypot(ball.vx, ball.vy) < 8) { dragging = true; aim = { x, y }; } };
    g.onPointerMove = (x, y) => { if (dragging) aim = { x, y }; };
    g.onPointerUp = (x, y) => {
      if (!dragging) return;
      dragging = false;
      const dx = ball.x - x, dy = ball.y - y, len = Math.hypot(dx, dy);
      if (len < 8) return;
      const power = Math.min(560, len * 3.2);
      ball.vx = dx / len * power; ball.vy = dy / len * power;
      strokes++; g.beep(300, 0.08, 'triangle');
    };
    g.update = (dt) => {
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      ball.vx *= 0.985; ball.vy *= 0.985;
      ball.vx *= Math.pow(0.15, dt); ball.vy *= Math.pow(0.15, dt);
      if (ball.x < ball.r) { ball.x = ball.r; ball.vx *= -.7; }
      if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx *= -.7; }
      if (ball.y < ball.r) { ball.y = ball.r; ball.vy *= -.7; }
      if (ball.y > H - ball.r) { ball.y = H - ball.r; ball.vy *= -.7; }
      const bb = { x: ball.x - ball.r, y: ball.y - ball.r, w: ball.r * 2, h: ball.r * 2 };
      obstacles.forEach((o) => {
        if (rectOverlap(bb, o)) {
          const ox = clamp(ball.x, o.x, o.x + o.w), oy = clamp(ball.y, o.y, o.y + o.h);
          const nx = ball.x - ox, ny = ball.y - oy, d = Math.hypot(nx, ny) || 1;
          ball.x = ox + nx / d * ball.r; ball.y = oy + ny / d * ball.r;
          const dot = ball.vx * nx / d + ball.vy * ny / d;
          ball.vx -= 2 * dot * nx / d * .8; ball.vy -= 2 * dot * ny / d * .8;
        }
      });
      if (dist(ball.x, ball.y, hole.x, hole.y) < hole.r && Math.hypot(ball.vx, ball.vy) < 260) {
        g.setScore(Math.max(50, 400 - strokes * 40));
        g.finish(true, `${strokes} 杆进洞！`);
      }
    };
    g.render = (ctx) => {
      fillBg(ctx, '#12452e');
      centerText(ctx, '迷你高尔夫', 34, 24, C.gold);
      text(ctx, `杆数 ${strokes}   把球打进右上角球洞`, W / 2, 54, 13, C.dim, 'center');
      obstacles.forEach((o) => fillRound(ctx, o.x, o.y, o.w, o.h, 5, '#7a5a3a', '#a07a50'));
      ctx.fillStyle = '#06180f'; ctx.beginPath(); ctx.arc(hole.x, hole.y, hole.r, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      if (dragging && aim) {
        ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x * 2 - aim.x, ball.y * 2 - aim.y); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill();
    };
  });

  /* 53. 投篮挑战 */
  SM.register('basketball', (g) => {
    let ball, hoop, vx, vy, active, dragging, aim, timeLeft, scored, particles;
    g.setup = () => {
      ball = { x: 100, y: 400 }; vx = vy = 0; active = false; dragging = false; aim = null;
      hoop = { x: 480, y: 195, w: 70 }; timeLeft = 30; scored = 0; particles = new Particles();
      g.setScore(0); g.hint('拖拽篮球瞄准蓄力松开，投进移动篮筐');
    };
    g.onPointerDown = (x, y) => {
      if (active) return;
      if (dist(x, y, ball.x, ball.y) < 45 || true) { dragging = true; aim = { x, y }; }
    };
    g.onPointerMove = (x, y) => { if (dragging) aim = { x, y }; };
    g.onPointerUp = (x, y) => {
      if (!dragging) return;
      dragging = false;
      const dx = ball.x - x, dy = ball.y - y, len = Math.hypot(dx, dy);
      if (len < 10) return;
      const p = Math.min(680, len * 3.0);
      vx = dx / len * p; vy = dy / len * p; active = true; g.beep(320, 0.07);
    };
    g.update = (dt) => {
      timeLeft -= dt;
      hoop.x = 430 + Math.sin(g.time * 1.2) * 90;
      if (active) {
        const prevY = ball.y;
        vx *= Math.pow(0.45, dt); vy += 720 * dt;
        ball.x += vx * dt; ball.y += vy * dt;
        if (prevY < hoop.y + 6 && ball.y >= hoop.y + 6 && vy > 0 &&
            ball.x > hoop.x - hoop.w / 2 + 6 && ball.x < hoop.x + hoop.w / 2 - 6) {
          scored++; g.addScore(30); g.beep(800, 0.15, 'triangle');
          particles.burst(hoop.x, hoop.y, C.gold, 16, 140);
          active = false; ball = { x: 100, y: 400 }; g.hint('空心入网！+30 分');
        }
        if (ball.y > H + 20 || ball.x > W + 20 || ball.x < -20) { active = false; ball = { x: 100, y: 400 }; }
      }
      particles.update(dt);
      if (timeLeft <= 0) g.finish(true, `投进 ${scored} 球，得分 ${g.score}`);
    };
    g.render = (ctx) => {
      fillBg(ctx, '#1c2336');
      centerText(ctx, '投篮挑战', 34, 24, C.orange);
      text(ctx, `剩余 ${timeLeft.toFixed(1)}s   进球 ${scored}`, W / 2, 54, 13, C.dim, 'center');
      ctx.strokeStyle = C.red; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(hoop.x - hoop.w / 2, hoop.y); ctx.lineTo(hoop.x + hoop.w / 2, hoop.y); ctx.stroke();
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1.5;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(hoop.x + i * 12, hoop.y + 2); ctx.lineTo(hoop.x + i * 8, hoop.y + 28); ctx.stroke(); }
      ctx.fillStyle = '#e86b2b'; ctx.beginPath(); ctx.arc(ball.x, ball.y, 16, 0, 7); ctx.fill();
      ctx.strokeStyle = '#5b240a'; ctx.lineWidth = 1.5; ctx.stroke();
      if (dragging && aim) {
        ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.moveTo(ball.x, ball.y); ctx.lineTo(ball.x * 2 - aim.x, ball.y * 2 - aim.y); ctx.stroke(); ctx.setLineDash([]);
      }
      particles.render(ctx);
    };
  });

  /* 54. 钓鱼达人 */
  SM.register('fishing', (g) => {
    const FISH = [['🐟', 10], ['🐠', 20], ['🐡', 35], ['🦈', 60], ['🐙', 80]];
    let phase, timer, caught, misses, fish, bobY, msg;
    function next() {
      phase = 'wait'; timer = rand(1.0, 3.2); msg = '安静等待鱼儿咬钩…'; g.hint(msg);
    }
    g.setup = () => { caught = 0; misses = 0; bobY = 300; g.setScore(0); next(); };
    function reel() {
      if (phase === 'bite') {
        const [icon, pts] = choice(FISH); fish = icon;
        g.addScore(pts); caught++; g.beep(780, 0.12, 'triangle');
        msg = `钓到了 ${icon}  +${pts} 分！`; g.hint(msg);
        if (caught >= 6) { g.finish(true, `成功钓起 6 条鱼，得分 ${g.score}`); return; }
        next();
      } else if (phase === 'wait') {
        misses++; g.beep(160, 0.12, 'sawtooth'); msg = '太早收杆，鱼被吓跑了！'; g.hint(msg);
        if (misses >= 3) { g.finish(false, `过早收杆 3 次，钓获 ${caught} 条`); return; }
        next();
      }
    }
    g.onKeyDown = (k) => { if (k === 'space') reel(); };
    g.onPointerDown = () => reel();
    g.update = (dt) => {
      timer -= dt;
      bobY = 300 + Math.sin(g.time * 3) * 5 + (phase === 'bite' ? 18 : 0);
      if (phase === 'bite' && timer <= 0) {
        misses++; msg = '鱼儿跑掉了，慢了一步…'; g.hint(msg);
        if (misses >= 3) { g.finish(false, `错失 3 次，得分 ${g.score}`); return; }
        next();
      } else if (phase === 'wait' && timer <= 0) {
        phase = 'bite'; timer = rand(0.65, 1.05); msg = '咬钩了！立刻点击 / 按空格！'; g.hint(msg);
        g.beep(620, 0.1, 'triangle');
      }
    };
    g.render = (ctx) => {
      fillBg(ctx, '#0c2c48');
      centerText(ctx, '钓鱼达人', 34, 24, C.accent);
      text(ctx, `钓获 ${caught}/6   失误 ${misses}/3`, W / 2, 54, 13, C.dim, 'center');
      ctx.fillStyle = '#0e6b9c'; ctx.fillRect(0, 270, W, H - 270);
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(90, 90); ctx.lineTo(240, bobY); ctx.stroke();
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(240, bobY, 8, 0, 7); ctx.fill();
      if (phase === 'bite') text(ctx, '❗ 咬钩！', 240, bobY - 30, 20, C.gold, 'center');
      if (fish) text(ctx, fish, 360, 180, 44);
      centerText(ctx, msg, 410, '#fff');
    };
  });

  /* 55. 叠叠高 */
  SM.register('stacktower', (g) => {
    let blocks, cur, dir, height, particles;
    const bw = 180, bh = 22;
    function setupCur() {
      const top = blocks[blocks.length - 1];
      cur = { x: dir > 0 ? 40 : W - 40 - bw, w: top.w, y: top.y - bh };
      dir *= -1;
    }
    g.setup = () => {
      blocks = [{ x: (W - bw) / 2, y: H - 40, w: bw }];
      dir = 1; height = 0; particles = new Particles(); setupCur();
      g.setScore(0); g.hint('方块重合时按空格 / 点击落下，叠满 12 层获胜');
    };
    function drop() {
      const top = blocks[blocks.length - 1];
      const left = Math.max(cur.x, top.x), right = Math.min(cur.x + cur.w, top.x + top.w);
      const overlap = right - left;
      if (overlap <= 4) {
        g.beep(120, 0.3, 'sawtooth'); g.finish(false, `叠了 ${height} 层，得分 ${g.score}`); return;
      }
      blocks.push({ x: left, y: cur.y, w: overlap });
      height++; g.addScore(10); g.beep(480 + height * 30, 0.06, 'triangle');
      particles.burst(left + overlap / 2, cur.y, C.gold, 8, 80);
      if (height >= 12) { g.finish(true, '12 层高塔建成！'); return; }
      setupCur();
    }
    g.onKeyDown = (k) => { if (k === 'space') drop(); };
    g.onPointerDown = () => drop();
    g.update = (dt) => {
      cur.x += dir * (170 + height * 14) * dt;
      if (cur.x < 20 || cur.x + cur.w > W - 20) dir *= -1;
      particles.update(dt);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '叠叠高', 34, 24, C.gold);
      text(ctx, `高度 ${height}/12`, W / 2, 54, 13, C.dim, 'center');
      const off = Math.max(0, height - 8) * 32;
      ctx.save(); ctx.translate(0, off);
      blocks.forEach((b, i) => fillRound(ctx, b.x, b.y, b.w, bh, 4, SM.COLORS[i % SM.COLORS.length], '#ffffff33'));
      fillRound(ctx, cur.x, cur.y, cur.w, bh, 4, '#ffffff55', '#fff', 2);
      ctx.restore();
      particles.render(ctx);
    };
  });

  /* 56. 弹弓射靶 */
  SM.register('slingshot', (g) => {
    const anchor = { x: 110, y: 370 };
    let ball, dragging, shots, targets, particles, msg;
    g.setup = () => {
      ball = { x: anchor.x, y: anchor.y, vx: 0, vy: 0, flying: false };
      dragging = false; shots = 5; particles = new Particles(); msg = '拖拽弹弓瞄准并松开发射';
      targets = [[430, 150, 24], [520, 240, 24], [500, 90, 20]].map(([x, y, r]) => ({ x, y, r, alive: true }));
      g.setScore(0); g.hint(msg);
    };
    g.onPointerDown = (x, y) => { if (!ball.flying && shots > 0) { dragging = true; ball.x = clamp(x, 40, anchor.x + 20); ball.y = clamp(y, 220, 430); } };
    g.onPointerMove = (x, y) => { if (dragging) { ball.x = clamp(x, 40, anchor.x + 20); ball.y = clamp(y, 220, 430); } };
    g.onPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      const dx = anchor.x - ball.x, dy = anchor.y - ball.y, len = Math.hypot(dx, dy);
      if (len < 12) { ball.x = anchor.x; ball.y = anchor.y; return; }
      const p = Math.min(720, len * 5.2);
      ball.vx = dx / len * p; ball.vy = dy / len * p; ball.flying = true; shots--;
      g.beep(420, 0.08, 'triangle');
    };
    g.update = (dt) => {
      if (ball.flying) {
        ball.vy += 520 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        targets.forEach((t) => {
          if (t.alive && dist(ball.x, ball.y, t.x, t.y) < t.r + 8) {
            t.alive = false; g.addScore(100); g.beep(780, 0.14, 'triangle');
            particles.burst(t.x, t.y, C.red, 18, 160); msg = '命中目标！+100 分'; g.hint(msg);
          }
        });
        if (ball.y > H + 30 || ball.x > W + 30 || ball.x < -30) {
          ball.flying = false; ball.x = anchor.x; ball.y = anchor.y;
        }
      }
      particles.update(dt);
      if (targets.every((t) => !t.alive)) { g.finish(true, '全部目标击碎！'); return; }
      if (shots <= 0 && !ball.flying) g.finish(false, `弹药用尽，得分 ${g.score}`);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '弹弓射靶', 34, 24, C.gold);
      text(ctx, `剩余弹药 ${shots}   剩余目标 ${targets.filter((t) => t.alive).length}`, W / 2, 54, 13, C.dim, 'center');
      ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(anchor.x, anchor.y); ctx.lineTo(anchor.x - 12, anchor.y - 60); ctx.moveTo(anchor.x, anchor.y); ctx.lineTo(anchor.x + 12, anchor.y - 60); ctx.stroke();
      if (dragging || !ball.flying) {
        ctx.strokeStyle = '#332'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(anchor.x - 12, anchor.y - 60); ctx.lineTo(ball.x, ball.y); ctx.lineTo(anchor.x + 12, anchor.y - 60); ctx.stroke();
      }
      targets.filter((t) => t.alive).forEach((t) => {
        ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(t.x, t.y, t.r * .35, 0, 7); ctx.fill();
      });
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, 7); ctx.fill();
      particles.render(ctx);
      text(ctx, msg, W / 2, H - 16, 12, C.dim, 'center');
    };
  });

  /* 57. 保龄球 */
  SM.register('bowling', (g) => {
    let bx, spin, rolling, vy, ballY, pins, rolls, particles;
    function setupPins() {
      pins = [];
      const rows = [1, 2, 3];
      rows.forEach((count, r) => {
        for (let i = 0; i < count; i++) {
          pins.push({ x: W / 2 + (i - (count - 1) / 2) * 42, y: 100 + r * 40, vx: 0, vy: 0, down: false });
        }
      });
    }
    g.setup = () => { bx = W / 2; ballY = H - 60; spin = 0; rolling = false; vy = 0; rolls = 2; setupPins(); particles = new Particles(); g.setScore(0); g.hint('←→ 移动与加旋，空格投球，两轮击倒球瓶'); };
    g.onKeyDown = (k) => { if (!rolling && rolls > 0) { if (k === 'left') bx = clamp(bx - 22, 60, W - 60); if (k === 'right') bx = clamp(bx + 22, 60, W - 60); if (k === 'a') spin = clamp(spin - .4, -2, 2); if (k === 'd') spin = clamp(spin + .4, -2, 2); if (k === 'space') { rolling = true; vy = -520; rolls--; g.beep(260, 0.1); } } };
    g.update = (dt) => {
      if (rolling) {
        bx += spin * 80 * dt; vy += 110 * dt;
        ballY += vy * dt;
        pins.forEach((p) => {
          if (p.down) { p.x += p.vx * dt; p.y += p.vy * dt; return; }
          if (dist(bx, ballY, p.x, p.y) < 28) {
            p.down = true; p.vx = (p.x - bx) * 4 + spin * 40; p.vy = rand(-120, -30);
            g.addScore(15); g.beep(540, 0.07, 'triangle'); particles.burst(p.x, p.y, '#fff', 8, 110);
          }
        });
        if (ballY < -30) {
          rolling = false; ballY = H - 60; bx = W / 2; spin = 0;
          if (pins.every((p) => p.down)) { g.finish(true, '全中 Strikes！得分 ' + g.score); return; }
          if (rolls <= 0) g.finish(pins.filter((p) => p.down).length >= 4, `击倒 ${pins.filter((p) => p.down).length}/6 瓶，得分 ${g.score}`);
        }
      }
      particles.update(dt);
    };
    g.render = (ctx) => {
      fillBg(ctx, '#3b2416');
      centerText(ctx, '保龄球', 34, 24, C.gold);
      text(ctx, `击倒 ${pins.filter((p) => p.down).length}/6   剩余 ${rolls} 轮   ←→移动 A/D加旋 空格投球`, W / 2, 54, 12, C.dim, 'center');
      ctx.fillStyle = '#6b452a'; ctx.fillRect(140, 60, 360, H - 60);
      pins.forEach((p) => {
        if (p.down) { text(ctx, '💥', p.x, p.y, 20); return; }
        fillRound(ctx, p.x - 10, p.y - 20, 20, 40, 8, '#fff', '#ddd');
        ctx.fillStyle = C.red; ctx.fillRect(p.x - 8, p.y - 10, 16, 4);
      });
      ctx.fillStyle = '#171b2e'; ctx.beginPath(); ctx.arc(bx, ballY, 14, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; [-4, 2, 8].forEach((dy) => { ctx.beginPath(); ctx.arc(bx - 2, ballY + dy, 2, 0, 7); ctx.fill(); });
      particles.render(ctx);
    };
  });

  /* 58. 戳气球 */
  SM.register('balloon', (g) => {
    let balloons, timeLeft, combo, particles;
    g.setup = () => { balloons = []; timeLeft = 30; combo = 0; particles = new Particles(); g.setScore(0); g.hint('戳破彩色气球连击加分，别碰黑色炸弹气球'); };
    g.update = (dt) => {
      timeLeft -= dt;
      if (Math.random() < .35) {
        const bomb = Math.random() < .15;
        balloons.push({ x: rand(40, W - 40), y: H + 30, vy: rand(-90, -170), r: rand(18, 28),
          color: bomb ? '#1a1d29' : choice(SM.COLORS), bomb, txt: bomb ? '💣' : '' });
      }
      balloons.forEach((b) => { b.y += b.vy * dt; b.x += Math.sin(g.time * 2 + b.y * .02) * 20 * dt; });
      balloons = balloons.filter((b) => b.y > -40);
      particles.update(dt);
      if (timeLeft <= 0) g.finish(true, `时间到！得分 ${g.score}`);
    };
    g.onPointerDown = (x, y) => {
      for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        if (dist(x, y, b.x, b.y) < b.r + 6) {
          balloons.splice(i, 1);
          if (b.bomb) { combo = 0; g.addScore(Math.max(0, g.score - 40)); g.beep(120, 0.25, 'sawtooth'); particles.burst(b.x, b.y, C.red, 20, 180); g.hint('炸弹气球 -40 分'); }
          else { combo++; g.addScore(10 + Math.min(combo, 6) * 2); g.beep(600 + combo * 40, 0.06, 'triangle'); particles.burst(b.x, b.y, b.color, 12, 130); }
          return;
        }
      }
    };
    g.render = (ctx) => {
      fillBg(ctx, '#101d38');
      centerText(ctx, '戳气球', 34, 24, C.pink);
      text(ctx, `剩余 ${timeLeft.toFixed(1)}s   连击 ${combo}`, W / 2, 54, 13, C.dim, 'center');
      balloons.forEach((b) => {
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r * .85, b.r, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#ffffff55'; ctx.beginPath(); ctx.moveTo(b.x, b.y + b.r); ctx.lineTo(b.x + 3, b.y + b.r + 20); ctx.stroke();
        if (b.txt) text(ctx, b.txt, b.x, b.y, b.r);
      });
      particles.render(ctx);
    };
  });

  /* 59. 迷宫逃脱 */
  SM.register('maze', (g) => {
    const cols = 15, rows = 11, s = 38, ox = (W - cols * s) / 2, oy = 38;
    let walls, px, py, level, t0, goal;
    function generate() {
      // 回溯生成完美迷宫（奇数格为通道）
      const grid = Array.from({ length: rows }, () => Array(cols).fill(1));
      const stack = [[1, 1]]; grid[1][1] = 0;
      while (stack.length) {
        const [x, y] = stack[stack.length - 1];
        const dirs = shuffle([[2, 0], [-2, 0], [0, 2], [0, -2]]).filter(([dx, dy]) =>
          x + dx > 0 && x + dx < cols - 1 && y + dy > 0 && y + dy < rows - 1 && grid[y + dy][x + dx] === 1);
        if (!dirs.length) { stack.pop(); continue; }
        const [dx, dy] = dirs[0];
        grid[y + dy / 2][x + dx / 2] = 0; grid[y + dy][x + dx] = 0;
        stack.push([x + dx, y + dy]);
      }
      grid[rows - 2][cols - 2] = 0;
      return grid;
    }
    function load() { walls = generate(); px = 1; py = 1; goal = { x: cols - 2, y: rows - 2 }; t0 = g.time; }
    g.setup = () => { level = 0; load(); g.setScore(0); g.hint('方向键 / WASD 走出迷宫，共 3 关'); };
    g.onKeyDown = (k) => {
      const m = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      if (!m[k]) return;
      const nx = px + m[k][0], ny = py + m[k][1];
      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !walls[ny][nx]) { px = nx; py = ny; g.beep(440, 0.03, 'sine', 0.02); }
      if (px === goal.x && py === goal.y) {
        g.addScore(Math.max(50, 300 - Math.floor((g.time - t0) * 10)));
        if (++level >= 3) { g.finish(true, '三层迷宫全部通关！'); return; }
        load(); g.hint('进入第 ' + (level + 1) + ' 层迷宫');
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '迷宫逃脱', 34, 22, C.green);
      text(ctx, `第 ${level + 1}/3 层   用时 ${(g.time - t0).toFixed(1)}s`, W / 2, 48, 12, C.dim, 'center');
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const X = ox + x * s, Y = oy + y * s;
        if (walls[y][x]) fillRound(ctx, X + 1, Y + 1, s - 2, s - 2, 4, '#2b427a');
        else ctx.fillStyle = '#0d1529', ctx.fillRect(X, Y, s, s);
      }
      fillRound(ctx, ox + goal.x * s + 5, oy + goal.y * s + 5, s - 10, s - 10, 6, C.green);
      text(ctx, '🚩', ox + goal.x * s + s / 2, oy + goal.y * s + s / 2, 18);
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(ox + px * s + s / 2, oy + py * s + s / 2, 11, 0, 7); ctx.fill();
    };
  });

  /* 60. 泡泡龙 */
  SM.register('bubble', (g) => {
    const R = 16, cols = 9, rows = 8, ox = 68, oy = 52, dx = R * 2 + 2, dy = R * 1.73;
    const NC = 5;
    let grid, cur, nextColor, shots, particles, msg;
    const cxOf = (r, c) => ox + c * dx + (r % 2 ? R : 0);
    const cyOf = (r) => oy + r * dy;
    function neighbors(r, c) {
      const odd = r % 2;
      return [[r, c - 1], [r, c + 1], [r - 1, c - (odd ? 0 : 1)], [r - 1, c + (odd ? 1 : 0)],
              [r + 1, c - (odd ? 0 : 1)], [r + 1, c + (odd ? 1 : 0)]]
        .filter(([rr, cc]) => rr >= 0 && rr < rows && cc >= 0 && cc < (rr % 2 ? cols - 1 : cols));
    }
    function initGrid() {
      grid = Array.from({ length: rows }, () => Array(cols).fill(-1));
      for (let r = 0; r < 5; r++) {
        const maxC = r % 2 ? cols - 1 : cols;
        for (let c = 0; c < maxC; c++) grid[r][c] = randInt(0, NC - 1);
      }
    }
    function findGroup(r, c) {
      const color = grid[r][c], seen = new Set([`${r},${c}`]), q = [[r, c]];
      while (q.length) {
        const [y, x] = q.shift();
        neighbors(y, x).forEach(([ny, nx]) => {
          const key = `${ny},${nx}`;
          if (grid[ny][nx] === color && !seen.has(key)) { seen.add(key); q.push([ny, nx]); }
        });
      }
      return [...seen].map((k) => k.split(',').map(Number));
    }
    function dropFloaters() {
      const keep = new Set(), q = [];
      for (let c = 0; c < cols; c++) if (grid[0][c] >= 0) { keep.add(`0,${c}`); q.push([0, c]); }
      while (q.length) {
        const [y, x] = q.shift();
        neighbors(y, x).forEach(([ny, nx]) => { const k = `${ny},${nx}`; if (grid[ny][nx] >= 0 && !keep.has(k)) { keep.add(k); q.push([ny, nx]); } });
      }
      let dropped = 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (grid[r][c] >= 0 && !keep.has(`${r},${c}`)) {
        particles.burst(cxOf(r, c), cyOf(r), SM.COLORS[grid[r][c]], 6, 80);
        grid[r][c] = -1; dropped++;
      }
      return dropped;
    }
    g.setup = () => {
      initGrid(); shots = 25; particles = new Particles(); msg = '鼠标瞄准，点击发射泡泡';
      cur = null; nextColor = randInt(0, NC - 1); g.setScore(0); g.hint(msg);
    };
    function shoot(tx, ty) {
      if (cur || shots <= 0) return;
      const sx = W / 2, sy = H - 42;
      let ang = Math.atan2(ty - sy, tx - sx);
      ang = clamp(ang, -Math.PI + 0.15, -0.15);
      cur = { x: sx, y: sy, vx: Math.cos(ang) * 430, vy: Math.sin(ang) * 430, color: nextColor };
      nextColor = randInt(0, NC - 1); shots--;
    }
    function snap() {
      let best = null, bd = 1e9;
      for (let r = 0; r < rows; r++) {
        const maxC = r % 2 ? cols - 1 : cols;
        for (let c = 0; c < maxC; c++) {
          if (grid[r][c] >= 0) continue;
          const d = dist(cur.x, cur.y, cxOf(r, c), cyOf(r));
          if (d < bd) { bd = d; best = { r, c }; }
        }
      }
      if (!best) { cur = null; g.finish(false, '泡泡堆到顶了！'); return; }
      grid[best.r][best.c] = cur.color; cur = null;
      g.beep(440, 0.05, 'triangle');
      const group = findGroup(best.r, best.c);
      if (group.length >= 3) {
        group.forEach(([r, c]) => { particles.burst(cxOf(r, c), cyOf(r), SM.COLORS[grid[r][c]], 5, 80); grid[r][c] = -1; });
        g.addScore(group.length * 10); g.beep(720, 0.1, 'triangle');
        const dropped = dropFloaters(); g.addScore(dropped * 20);
        msg = `消除 ${group.length + dropped} 个泡泡！`;
      } else msg = '继续瞄准同色泡泡';
      g.hint(msg);
      if (grid.flat().every((v) => v < 0)) { g.finish(true, '清空全部泡泡！'); return; }
      if (grid.some((row, r) => r === rows - 1 && row.some((v) => v >= 0))) { g.finish(false, '泡泡触底，得分 ' + g.score); return; }
      if (shots <= 0) g.finish(g.score >= 150, `弹药用尽，得分 ${g.score}`);
    }
    g.onPointerDown = (x, y) => shoot(x, y);
    g.update = (dt) => {
      if (cur) {
        cur.x += cur.vx * dt; cur.y += cur.vy * dt;
        if (cur.x < ox - R + 6) { cur.x = ox - R + 6; cur.vx = Math.abs(cur.vx); }
        if (cur.x > W - R - 4) { cur.x = W - R - 4; cur.vx = -Math.abs(cur.vx); }
        let hit = cur.y <= cyOf(0) + 6;
        for (let r = 0; r < rows && !hit; r++) for (let c = 0; c < (r % 2 ? cols - 1 : cols); c++) {
          if (grid[r][c] >= 0 && dist(cur.x, cur.y, cxOf(r, c), cyOf(r)) < R * 1.75) { hit = true; break; }
        }
        if (hit) snap();
      }
      particles.update(dt);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '泡泡龙', 34, 20, C.accent);
      text(ctx, `剩余 ${shots} 发   ${msg}`, W / 2, 42, 12, C.dim, 'center');
      for (let r = 0; r < rows; r++) for (let c = 0; c < (r % 2 ? cols - 1 : cols); c++) {
        if (grid[r][c] < 0) continue;
        const x = cxOf(r, c), y = cyOf(r);
        ctx.fillStyle = SM.COLORS[grid[r][c] % SM.COLORS.length];
        ctx.beginPath(); ctx.arc(x, y, R - 2, 0, 7); ctx.fill();
        ctx.fillStyle = '#ffffff44'; ctx.beginPath(); ctx.arc(x - 5, y - 5, 4, 0, 7); ctx.fill();
      }
      const sx = W / 2, sy = H - 42;
      if (cur) { ctx.fillStyle = SM.COLORS[cur.color % SM.COLORS.length]; ctx.beginPath(); ctx.arc(cur.x, cur.y, R - 2, 0, 7); ctx.fill(); }
      ctx.fillStyle = SM.COLORS[nextColor % SM.COLORS.length]; ctx.beginPath(); ctx.arc(sx, sy, R - 2, 0, 7); ctx.fill();
      const ang = Math.atan2(g.mouse.y - sy, g.mouse.x - sx);
      ctx.strokeStyle = '#ffffff66'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(ang) * 120, sy + Math.sin(ang) * 120); ctx.stroke(); ctx.setLineDash([]);
      particles.render(ctx);
    };
  });
})();
