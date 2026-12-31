/* 动作街机：10 款 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, rectOverlap, fillRound, text, centerText, fillBg, Particles } = SM;

  /* 1. 贪吃蛇 */
  SM.register('snake', (g) => {
    let snake, food, dir, nextDir, step, cell, cols, rows, particles;
    g.setup = () => {
      cell = 20; cols = W / cell; rows = H / cell;
      snake = [{ x: 10, y: 12 }, { x: 9, y: 12 }, { x: 8, y: 12 }];
      dir = { x: 1, y: 0 }; nextDir = dir; step = 0; particles = new Particles();
      spawnFood(); g.setScore(0);
    };
    function spawnFood() {
      do { food = { x: randInt(1, cols - 2), y: randInt(1, rows - 2) }; }
      while (snake.some((s) => s.x === food.x && s.y === food.y));
    }
    g.onKeyDown = (k) => {
      const map = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      if (map[k] && !(dir.x === -map[k][0] && dir.y === -map[k][1])) nextDir = { x: map[k][0], y: map[k][1] };
    };
    g.update = (dt) => {
      particles.update(dt);
      step += dt;
      const interval = Math.max(0.055, 0.13 - g.score * 0.0008);
      if (step < interval) return;
      step = 0; dir = nextDir;
      const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || snake.some((s) => s.x === head.x && s.y === head.y)) {
        g.beep(140, 0.3, 'sawtooth'); g.finish(false, `长度 ${snake.length}，撞到障碍了`); return;
      }
      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        g.beep(660, 0.08, 'triangle'); g.addScore(10);
        particles.burst((food.x + .5) * cell, (food.y + .5) * cell, C.gold, 10, 90);
        spawnFood();
        if (snake.length >= cols * rows - 5) { g.finish(true, '完美通关，占满全屏！'); }
      } else snake.pop();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      ctx.strokeStyle = 'rgba(255,255,255,.04)';
      for (let x = 0; x < W; x += cell) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += cell) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.fillStyle = C.red;
      ctx.beginPath(); ctx.arc((food.x + .5) * cell, (food.y + .5) * cell, cell * .42, 0, 7); ctx.fill();
      snake.forEach((s, i) => {
        fillRound(ctx, s.x * cell + 1.5, s.y * cell + 1.5, cell - 3, cell - 3, 5,
          i === 0 ? C.green : (i % 2 ? '#09b886' : C.green));
      });
      particles.render(ctx);
      text(ctx, '长度 ' + snake.length, 12, 16, 13, C.dim);
    };
  });

  /* 2. 飞机大战 */
  SM.register('shooter', (g) => {
    let ship, bullets, enemies, ebullets, stars, spawnT, shootT, lives, particles;
    g.setup = () => {
      ship = { x: W / 2, y: H - 55, w: 34, h: 34 };
      bullets = []; enemies = []; ebullets = []; spawnT = 0; shootT = 0; lives = 3;
      particles = new Particles();
      stars = Array.from({ length: 55 }, () => ({ x: rand(0, W), y: rand(0, H), v: rand(20, 90), s: rand(1, 2.5) }));
      g.setScore(0);
      g.hint('空格射击，击落敌机');
    };
    g.onPointerDown = (x, y) => { ship.x = clamp(x, 20, W - 20); ship.y = clamp(y, 40, H - 20); shootT = 1; };
    g.onPointerMove = (x, y) => { if (g.mouse.down) { ship.x = clamp(x, 20, W - 20); ship.y = clamp(y, 40, H - 20); } };
    g.update = (dt) => {
      const d = g.dir4();
      ship.x = clamp(ship.x + d.dx * 290 * dt, 20, W - 20);
      ship.y = clamp(ship.y + d.dy * 290 * dt, 30, H - 20);
      shootT = Math.max(0, shootT - dt);
      if ((g.held('space') || g.mouse.down) && shootT <= 0) {
        bullets.push({ x: ship.x, y: ship.y - 18, vy: -480 });
        g.beep(760, 0.04, 'square', 0.03); shootT = 0.14;
      }
      spawnT -= dt;
      if (spawnT <= 0) {
        enemies.push({ x: rand(30, W - 30), y: -20, r: 14, hp: g.score > 200 ? 2 : 1, vy: rand(75, 150) + g.score * 0.12, fire: rand(0.6, 2) });
        spawnT = Math.max(0.32, 0.9 - g.score * 0.0009);
      }
      stars.forEach((s) => { s.y += s.v * dt; if (s.y > H) { s.y = 0; s.x = rand(0, W); } });
      for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y += bullets[i].vy * dt;
        if (bullets[i].y < -10) bullets.splice(i, 1);
      }
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i]; e.y += e.vy * dt; e.fire -= dt;
        if (e.fire <= 0 && e.y > 10 && e.y < H - 100) {
          ebullets.push({ x: e.x, y: e.y + 12, vx: clamp((ship.x - e.x) * 0.6, -100, 100), vy: 190 });
          e.fire = rand(1.2, 2.6);
        }
        for (let j = bullets.length - 1; j >= 0; j--) {
          if (dist(e.x, e.y, bullets[j].x, bullets[j].y) < e.r + 6) {
            bullets.splice(j, 1); e.hp--;
            if (e.hp <= 0) {
              g.beep(220, 0.12, 'sawtooth'); g.addScore(20);
              particles.burst(e.x, e.y, C.orange, 14, 140); enemies.splice(i, 1);
            } else g.beep(400, 0.06);
            break;
          }
        }
        if (enemies[i] && dist(e.x, e.y, ship.x, ship.y) < e.r + 16) {
          enemies.splice(i, 1); lives--; particles.burst(ship.x, ship.y, C.red, 18);
          g.hint('被撞了！剩余生命 ' + lives);
        } else if (enemies[i] && e.y > H + 20) enemies.splice(i, 1);
      }
      for (let i = ebullets.length - 1; i >= 0; i--) {
        const b = ebullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
        if (dist(b.x, b.y, ship.x, ship.y) < 16) {
          ebullets.splice(i, 1); lives--; particles.burst(ship.x, ship.y, C.red, 16);
          g.hint('中弹！剩余生命 ' + lives);
        } else if (b.y > H + 10) ebullets.splice(i, 1);
      }
      particles.update(dt);
      if (lives <= 0) g.finish(false, '战机坠毁，得分 ' + g.score);
      else if (g.score >= 500) g.finish(true, '清空空域，完美胜利！');
    };
    g.render = (ctx) => {
      fillBg(ctx);
      stars.forEach((s) => { ctx.fillStyle = '#9fb6e8'; ctx.globalAlpha = s.s / 2.5; ctx.fillRect(s.x, s.y, s.s, s.s); });
      ctx.globalAlpha = 1;
      ctx.fillStyle = C.accent;
      bullets.forEach((b) => ctx.fillRect(b.x - 2, b.y - 10, 4, 12));
      ctx.fillStyle = C.red;
      ebullets.forEach((b) => { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, 7); ctx.fill(); });
      enemies.forEach((e) => {
        fillRound(ctx, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2, 6, e.hp > 1 ? C.purple : C.red);
        text(ctx, '▼', e.x, e.y + 1, 15, '#fff', 'center');
      });
      ctx.fillStyle = C.green;
      ctx.beginPath(); ctx.moveTo(ship.x, ship.y - 20); ctx.lineTo(ship.x + 18, ship.y + 16); ctx.lineTo(ship.x, ship.y + 8); ctx.lineTo(ship.x - 18, ship.y + 16); ctx.closePath(); ctx.fill();
      particles.render(ctx);
      text(ctx, '♥'.repeat(Math.max(0, lives)), 14, 18, 16, C.red);
    };
  });

  /* 3. 打砖块 */
  SM.register('breakout', (g) => {
    let paddle, ball, bricks, lives, level, stuck, particles;
    const pw = 104, ph = 12;
    function makeLevel(lv) {
      const arr = [];
      const rows = 4 + lv, cols = 10;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        arr.push({ x: 30 + c * 58, y: 55 + r * 24, w: 54, h: 20, color: SM.COLORS[(r + lv) % SM.COLORS.length], alive: true });
      }
      return arr;
    }
    g.setup = () => {
      paddle = { x: W / 2 - pw / 2, y: H - 36, w: pw, h: ph };
      ball = { x: W / 2, y: H - 52, vx: 190, vy: -240, r: 7 };
      bricks = makeLevel(0); lives = 3; level = 0; stuck = true; particles = new Particles();
      g.setScore(0); g.hint('点击或按空格发球');
    };
    g.onKeyDown = (k) => { if (k === 'space' && stuck) launch(); };
    g.onPointerDown = () => { if (stuck) launch(); };
    function launch() { stuck = false; ball.vx = choice([-1, 1]) * 190; ball.vy = -250; g.beep(520, 0.06); }
    g.update = (dt) => {
      const dir = g.dir4();
      if (dir.dx) paddle.x = clamp(paddle.x + dir.dx * 420 * dt, 0, W - pw);
      if (g.mouse.down) paddle.x = clamp(g.mouse.x - pw / 2, 0, W - pw);
      if (stuck) { ball.x = paddle.x + pw / 2; ball.y = paddle.y - ball.r - 1; return; }
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < ball.r) { ball.x = ball.r; ball.vx = Math.abs(ball.vx); }
      if (ball.x > W - ball.r) { ball.x = W - ball.r; ball.vx = -Math.abs(ball.vx); }
      if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }
      if (ball.vy > 0 && rectOverlap({ x: ball.x - ball.r, y: ball.y - ball.r, w: ball.r * 2, h: ball.r * 2 }, paddle)) {
        const hit = (ball.x - (paddle.x + pw / 2)) / (pw / 2);
        const speed = Math.min(460, Math.hypot(ball.vx, ball.vy) + 8);
        const ang = hit * 1.05 - Math.PI / 2;
        ball.vx = Math.cos(ang) * speed; ball.vy = Math.sin(ang) * speed;
        ball.y = paddle.y - ball.r; g.beep(440, 0.05, 'triangle');
      }
      for (const b of bricks) {
        if (b.alive && rectOverlap({ x: ball.x - ball.r, y: ball.y - ball.r, w: ball.r * 2, h: ball.r * 2 }, b)) {
          b.alive = false; ball.vy = -ball.vy; g.addScore(10);
          g.beep(560 + level * 60, 0.05); particles.burst(b.x + b.w / 2, b.y + b.h / 2, b.color, 8, 100);
          break;
        }
      }
      particles.update(dt);
      if (ball.y > H + 12) {
        lives--; g.beep(160, 0.2, 'sawtooth');
        if (lives <= 0) { g.finish(false, '球全部落底，得分 ' + g.score); return; }
        stuck = true; ball.vx = 190; ball.vy = -250; g.hint('剩余生命 ' + lives + '，按空格发球');
      }
      if (bricks.every((b) => !b.alive)) {
        level++; g.addScore(100); g.beep(880, 0.2, 'triangle');
        if (level >= 3) { g.finish(true, '三层砖块全部清空！'); return; }
        bricks = makeLevel(level); stuck = true; ball.vx = 190; ball.vy = -250;
        g.hint('第 ' + (level + 1) + ' 关，按空格发球');
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      bricks.filter((b) => b.alive).forEach((b) => fillRound(ctx, b.x, b.y, b.w, b.h, 4, b.color));
      fillRound(ctx, paddle.x, paddle.y, pw, ph, 6, C.accent);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill();
      particles.render(ctx);
      text(ctx, `第 ${level + 1}/3 关  ♥ ${lives}`, 14, 20, 13, C.dim);
    };
  });

  /* 4. 太空陨石 */
  SM.register('asteroids', (g) => {
    let ship, rocks, bullets, lives, wave, particles;
    function spawnRock(size, x, y) {
      const pts = Array.from({ length: 9 }, (_, i) => rand(0.65, 1.25) * (i % 2 ? 1 : .9));
      rocks.push({ x: x ?? rand(0, W), y: y ?? rand(0, H), vx: rand(-70, 70), vy: rand(-70, 70),
        r: size === 3 ? 44 : size === 2 ? 26 : 15, size, pts, ang: rand(0, 7) });
    }
    g.setup = () => {
      ship = { x: W / 2, y: H / 2, vx: 0, vy: 0, ang: -Math.PI / 2 };
      rocks = []; bullets = []; lives = 3; wave = 0; particles = new Particles();
      for (let i = 0; i < 5; i++) spawnRock(3);
      g.setScore(0); g.hint('←→ 转向，↑ 推进，空格开火');
    };
    g.onKeyDown = (k) => {
      if (k === 'space') {
        bullets.push({ x: ship.x + Math.cos(ship.ang) * 16, y: ship.y + Math.sin(ship.ang) * 16,
          vx: Math.cos(ship.ang) * 420 + ship.vx, vy: Math.sin(ship.ang) * 420 + ship.vy, life: 1.1 });
        g.beep(620, 0.05, 'square', 0.04);
      }
    };
    g.update = (dt) => {
      if (g.held('left')) ship.ang -= 3.6 * dt;
      if (g.held('right')) ship.ang += 3.6 * dt;
      if (g.held('up')) { ship.vx += Math.cos(ship.ang) * 260 * dt; ship.vy += Math.sin(ship.ang) * 260 * dt; }
      ship.vx *= 0.992; ship.vy *= 0.992;
      ship.vx = clamp(ship.vx, -260, 260); ship.vy = clamp(ship.vy, -260, 260);
      ship.x = (ship.x + ship.vx * dt + W) % W; ship.y = (ship.y + ship.vy * dt + H) % H;
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i]; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
        if (b.life <= 0) { bullets.splice(i, 1); continue; }
        for (let j = rocks.length - 1; j >= 0; j--) {
          const r = rocks[j];
          if (dist(b.x, b.y, r.x, r.y) < r.r) {
            bullets.splice(i, 1); particles.burst(r.x, r.y, C.gold, 12, 130);
            g.beep(180 + r.size * 80, 0.1, 'sawtooth');
            g.addScore(r.size === 3 ? 20 : r.size === 2 ? 50 : 100);
            if (r.size > 1) { spawnRock(r.size - 1, r.x, r.y); spawnRock(r.size - 1, r.x, r.y); }
            rocks.splice(j, 1); break;
          }
        }
      }
      for (const r of rocks) {
        r.x = (r.x + r.vx * dt + W) % W; r.y = (r.y + r.vy * dt + H) % H; r.ang += dt * .4;
        if (lives > 0 && dist(ship.x, ship.y, r.x, r.y) < r.r + 11) {
          lives--; particles.burst(ship.x, ship.y, C.red, 20);
          ship.x = W / 2; ship.y = H / 2; ship.vx = ship.vy = 0;
          g.beep(100, 0.3, 'sawtooth'); g.hint('剩余飞船 ' + lives);
        }
      }
      particles.update(dt);
      if (lives <= 0) { g.finish(false, '飞船全部损毁'); return; }
      if (!rocks.length) {
        wave++; g.addScore(200);
        if (wave >= 3) { g.finish(true, '三个波次陨石清空！'); return; }
        for (let i = 0; i < 4 + wave; i++) spawnRock(3);
        g.hint('第 ' + (wave + 1) + ' 波陨石来袭');
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      bullets.forEach((b) => { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, 7); ctx.fill(); });
      rocks.forEach((r) => {
        ctx.strokeStyle = '#a9b8d8'; ctx.lineWidth = 2;
        ctx.beginPath();
        r.pts.forEach((p, i) => {
          const a = r.ang + i / r.pts.length * Math.PI * 2;
          const x = r.x + Math.cos(a) * r.r * p, y = r.y + Math.sin(a) * r.r * p;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        });
        ctx.closePath(); ctx.stroke();
      });
      ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(ship.ang);
      ctx.strokeStyle = C.accent; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-11, -10); ctx.lineTo(-6, 0); ctx.lineTo(-11, 10); ctx.closePath(); ctx.stroke();
      ctx.restore();
      particles.render(ctx);
      text(ctx, `♥ ${lives}   波次 ${wave + 1}/3`, 14, 18, 13, C.dim);
    };
  });

  /* 5. 俄罗斯方块 */
  SM.register('tetris', (g) => {
    const cell = 20, cols = 10, rows = 20, ox = 210, oy = 40;
    const SHAPES = [
      [[1,1,1,1]], [[1,1],[1,1]], [[0,1,0],[1,1,1]],
      [[1,0,0],[1,1,1]], [[0,0,1],[1,1,1]], [[1,1,0],[0,1,1]], [[0,1,1],[1,1,0]],
    ];
    let board, cur, dropT, lines, over;
    const newPiece = () => {
      const m = choice(SHAPES).map((r) => r.slice());
      return { m, x: Math.floor((cols - m[0].length) / 2), y: 0, color: choice(SM.COLORS) };
    };
    const collide = (m, x, y) => m.some((row, dy) => row.some((v, dx) =>
      v && (x + dx < 0 || x + dx >= cols || y + dy >= rows || (y + dy >= 0 && board[y + dy][x + dx]))));
    g.setup = () => {
      board = Array.from({ length: rows }, () => Array(cols).fill(0));
      cur = newPiece(); dropT = 0; lines = 0; over = false; g.setScore(0);
    };
    function lock() {
      cur.m.forEach((row, dy) => row.forEach((v, dx) => { if (v && cur.y + dy >= 0) board[cur.y + dy][cur.x + dx] = cur.color; }));
      let cleared = 0;
      for (let y = rows - 1; y >= 0; y--) {
        if (board[y].every(Boolean)) { board.splice(y, 1); board.unshift(Array(cols).fill(0)); cleared++; y++; }
      }
      if (cleared) { lines += cleared; g.addScore([0, 100, 300, 500, 800][cleared]); g.beep(720, 0.12, 'triangle'); }
      cur = newPiece();
      if (collide(cur.m, cur.x, cur.y)) { over = true; g.finish(false, `消除 ${lines} 行，最终得分 ${g.score}`); }
    }
    g.onKeyDown = (k) => {
      if (over) return;
      if (k === 'left' && !collide(cur.m, cur.x - 1, cur.y)) cur.x--;
      if (k === 'right' && !collide(cur.m, cur.x + 1, cur.y)) cur.x++;
      if (k === 'down' && !collide(cur.m, cur.x, cur.y + 1)) { cur.y++; g.addScore(1); }
      if (k === 'up') {
        const rot = cur.m[0].map((_, i) => cur.m.map((r) => r[i]).reverse());
        if (!collide(rot, cur.x, cur.y)) cur.m = rot;
        else if (!collide(rot, cur.x - 1, cur.y)) { cur.m = rot; cur.x--; }
        else if (!collide(rot, cur.x + 1, cur.y)) { cur.m = rot; cur.x++; }
      }
      if (k === 'space') { while (!collide(cur.m, cur.x, cur.y + 1)) { cur.y++; g.addScore(2); } lock(); }
    };
    g.update = (dt) => {
      if (over) return;
      dropT += dt * (1 + lines * 0.06);
      if (dropT > 0.65) { dropT = 0; if (!collide(cur.m, cur.x, cur.y + 1)) cur.y++; else lock(); }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      fillRound(ctx, ox - 6, oy - 6, cols * cell + 12, rows * cell + 12, 8, '#111a30', C.line);
      board.forEach((row, y) => row.forEach((v, x) => { if (v) fillRound(ctx, ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2, 3, v); }));
      cur.m.forEach((row, dy) => row.forEach((v, dx) => {
        if (v) fillRound(ctx, ox + (cur.x + dx) * cell + 1, oy + (cur.y + dy) * cell + 1, cell - 2, cell - 2, 3, cur.color, '#ffffff55');
      }));
      text(ctx, '消除 ' + lines + ' 行', 28, 60, 15, C.accent);
      text(ctx, '←→ 移动\n↑ 旋转\n↓ 加速\n空格 速降', 28, 110, 13, C.dim);
      text(ctx, '得分\n' + g.score, 500, 60, 15, C.gold);
    };
  });

  /* 6. 酷跑跳跃 */
  SM.register('runner', (g) => {
    let px, py, vy, jumps, obstacles, gems, distRun, speed, spawnT, lives, particles, ground;
    g.setup = () => {
      px = 120; py = ground = 385; vy = 0; jumps = 0;
      obstacles = []; gems = []; distRun = 0; speed = 240; spawnT = 1; lives = 3; particles = new Particles();
      g.setScore(0);
    };
    function jump() {
      if (jumps < 2) { vy = jumps === 0 ? -430 : -370; jumps++; g.beep(480 + jumps * 120, 0.07, 'triangle'); }
    }
    g.onKeyDown = (k) => { if (k === 'space' || k === 'up') jump(); };
    g.onPointerDown = () => jump();
    g.update = (dt) => {
      speed = 240 + distRun * 0.14;
      distRun += speed * dt;
      g.setScore(Math.floor(distRun / 10) + g.score - Math.floor((distRun - speed * dt) / 10));
      vy += 1250 * dt; py += vy * dt;
      if (py >= ground) { py = ground; vy = 0; jumps = 0; }
      spawnT -= dt;
      if (spawnT <= 0) {
        const h = randInt(26, 52);
        obstacles.push({ x: W + 20, y: ground - h, w: randInt(18, 30), h });
        if (Math.random() < .7) gems.push({ x: W + 80, y: ground - randInt(55, 135), r: 8 });
        spawnT = Math.max(.65, 1.4 - distRun * 0.0007) + rand(0, .35);
      }
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i]; o.x -= speed * dt;
        if (rectHit(px, py - 28, { x: o.x + 3, y: o.y + 3, w: o.w - 6, h: o.h - 3 })) {
          obstacles.splice(i, 1); lives--; particles.burst(px, py - 15, C.red, 14);
          g.beep(130, 0.2, 'sawtooth'); g.hint('撞到障碍，剩余生命 ' + lives);
          if (lives <= 0) { g.finish(false, '跑酷结束，得分 ' + g.score); return; }
        } else if (o.x + o.w < 0) obstacles.splice(i, 1);
      }
      for (let i = gems.length - 1; i >= 0; i--) {
        const m = gems[i]; m.x -= speed * dt;
        if (dist(px, py - 15, m.x, m.y) < 20) {
          gems.splice(i, 1); g.addScore(50); g.beep(880, 0.07, 'triangle');
          particles.burst(m.x, m.y, C.gold, 10, 100);
        } else if (m.x < -20) gems.splice(i, 1);
      }
      particles.update(dt);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      ctx.strokeStyle = C.line; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(W, ground); ctx.stroke();
      for (let x = -((distRun * .4) % 40); x < W; x += 40) {
        ctx.fillStyle = '#1b2948'; ctx.fillRect(x, ground + 6, 22, 6);
      }
      obstacles.forEach((o) => fillRound(ctx, o.x, o.y, o.w, o.h, 4, C.red, '#ff8fa8'));
      gems.forEach((m) => { ctx.fillStyle = C.gold; ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(g.time * 3); ctx.fillRect(-6, -6, 12, 12); ctx.restore(); });
      fillRound(ctx, px - 12, py - 28, 24, 28, 7, C.accent);
      ctx.fillStyle = '#06101d'; ctx.fillRect(px - 4, py - 22, 6, 5);
      particles.render(ctx);
      text(ctx, `♥ ${lives}   距离 ${Math.floor(distRun / 10)}m`, 14, 20, 13, C.dim);
      text(ctx, '空格 / 点击跳跃（二段跳）', 14, 40, 12, C.dim);
    };
  });

  /* 7. 吃豆迷宫 */
  SM.register('pacman', (g) => {
    const MAP = [
      '###################',
      '#........#........#',
      '#.##.###.#.###.##.#',
      '#o...............o#',
      '#.##.#.#####.#.##.#',
      '#....#...#...#....#',
      '####.### # ###.####',
      '#......#   #......#',
      '####.### # ###.####',
      '#....#.......#....#',
      '#.##.#.#####.#.##.#',
      '#o...............o#',
      '#.##.###.#.###.##.#',
      '#........#........#',
      '###################',
    ];
    const ts = 30, ox = 35, oy = 15;
    let grid, pac, ghost, dir, want, pellets, powerT, lives, portals;
    const isWall = (x, y) => grid[y] && grid[y][x] === '#';
    function resetPositions() {
      pac = { x: 9, y: 7 }; dir = { x: 0, y: 0 }; want = { x: 0, y: 0 };
      ghost = [{ x: 9, y: 3, color: C.red }, { x: 2, y: 3, color: C.pink }, { x: 16, y: 3, color: C.accent }];
    }
    g.setup = () => {
      grid = MAP.map((r) => r.split(''));
      portals = [];
      pellets = 0;
      grid.forEach((row, y) => row.forEach((ch, x) => {
        if (ch === '.' || ch === 'o') pellets++;
        if (ch === 'o') portals.push({ x, y });
      }));
      powerT = 0; lives = 3; resetPositions(); g.setScore(0);
      g.hint('吃光豆子！大力丸可反杀幽灵');
    };
    g.onKeyDown = (k) => {
      const m = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      if (m[k]) want = { x: m[k][0], y: m[k][1] };
    };
    g.update = (dt) => {
      if (powerT > 0) powerT -= dt;
      const speed = 5.6 * dt;
      if (want.x && !isWall(Math.round(pac.x + want.x * 0.55), Math.round(pac.y + want.y * 0.55))) dir = want;
      if (!isWall(Math.round(pac.x + dir.x * 0.55), Math.round(pac.y + dir.y * 0.55))) {
        pac.x += dir.x * speed * 3; pac.y += dir.y * speed * 3;
      }
      pac.x = clamp(pac.x, 0, MAP[0].length - 1); pac.y = clamp(pac.y, 0, MAP.length - 1);
      const gx = Math.round(pac.x), gy = Math.round(pac.y);
      if (grid[gy] && (grid[gy][gx] === '.' || grid[gy][gx] === 'o')) {
        const power = grid[gy][gx] === 'o';
        grid[gy][gx] = ' '; pellets--; g.addScore(power ? 50 : 10);
        if (power) { powerT = 6; g.beep(880, 0.2, 'triangle'); g.hint('大力丸生效，快反杀幽灵！'); }
        else g.beep(620, 0.03, 'sine', 0.03);
      }
      if (pellets <= 0) { g.finish(true, '迷宫豆子全部吃光！'); return; }
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      ghost.forEach((gh) => {
        if (Math.hypot(gh.x - pac.x, gh.y - pac.y) < 0.65) {
          if (powerT > 0) {
            gh.x = 9; gh.y = 3; g.addScore(200); g.beep(340, 0.15, 'square');
          } else {
            lives--; g.beep(140, 0.25, 'sawtooth');
            if (lives <= 0) { g.finish(false, '被幽灵抓住，得分 ' + g.score); return; }
            g.hint('被抓！剩余生命 ' + lives); resetPositions(); powerT = 0;
          }
        }
        const options = dirs.filter(([dx, dy]) => !isWall(Math.round(gh.x + dx), Math.round(gh.y + dy)));
        if (!options.length) return;
        let pick;
        if (powerT > 0 && Math.random() < .7) pick = options.reduce((a, b) =>
          Math.hypot(gh.x + b[0] - pac.x, gh.y + b[1] - pac.y) > Math.hypot(gh.x + a[0] - pac.x, gh.y + a[1] - pac.y) ? b : a);
        else pick = options.reduce((a, b) =>
          Math.hypot(gh.x + b[0] - pac.x, gh.y + b[1] - pac.y) < Math.hypot(gh.x + a[0] - pac.x, gh.y + a[1] - pac.y) ? b : a);
        gh.x += pick[0] * 2.6 * dt; gh.y += pick[1] * 2.6 * dt;
      });
    };
    g.render = (ctx) => {
      fillBg(ctx);
      grid.forEach((row, y) => row.forEach((ch, x) => {
        const px = ox + x * ts, py = oy + y * ts;
        if (ch === '#') fillRound(ctx, px + 1, py + 1, ts - 2, ts - 2, 5, '#243b7a');
        else if (ch === '.') { ctx.fillStyle = '#ffe4a3'; ctx.beginPath(); ctx.arc(px + ts / 2, py + ts / 2, 2.5, 0, 7); ctx.fill(); }
        else if (ch === 'o') { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(px + ts / 2, py + ts / 2, 7, 0, 7); ctx.fill(); }
      }));
      const pcx = ox + pac.x * ts, pcy = oy + pac.y * ts;
      const ang = Math.atan2(dir.y, dir.x);
      ctx.fillStyle = C.gold; ctx.beginPath();
      ctx.moveTo(pcx, pcy); ctx.arc(pcx, pcy, 11, ang + .35, ang + Math.PI * 2 - .35); ctx.closePath(); ctx.fill();
      ghost.forEach((gh) => {
        const gx = ox + gh.x * ts, gy = oy + gh.y * ts;
        ctx.fillStyle = powerT > 0 ? '#5d7cff' : gh.color;
        ctx.beginPath(); ctx.arc(gx, gy - 2, 10, Math.PI, 0); ctx.lineTo(gx + 10, gy + 9);
        ctx.lineTo(gx + 4, gy + 5); ctx.lineTo(gx, gy + 9); ctx.lineTo(gx - 4, gy + 5); ctx.lineTo(gx - 10, gy + 9); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(gx - 5, gy - 5, 3, 4); ctx.fillRect(gx + 2, gy - 5, 3, 4);
      });
      text(ctx, `♥ ${lives}   剩余豆子 ${pellets}   ${powerT > 0 ? '⚡ 大力 ' + powerT.toFixed(1) + 's' : ''}`, 14, H - 10, 12, C.dim);
    };
  });

  /* 8. 弹球对战 */
  SM.register('pong', (g) => {
    let ball, py, ay, scoreP, scoreA, pw = 12, ph = 76, vx0 = 260;
    g.setup = () => {
      ball = { x: W / 2, y: H / 2, vx: vx0, vy: rand(-120, 120), r: 8 };
      py = H / 2; ay = H / 2; scoreP = 0; scoreA = 0; g.setScore(0);
      g.hint('先把球打过对方底线得 7 分获胜');
    };
    g.onKeyDown = (k) => { if (k === 'space' && Math.abs(ball.vx) < 10) ball.vx = vx0; };
    g.update = (dt) => {
      const d = g.dir4();
      py = clamp(py + d.dy * 400 * dt, ph / 2, H - ph / 2);
      if (g.mouse.down) py = clamp(g.mouse.y, ph / 2, H - ph / 2);
      const target = ball.vx > 0 ? ball.y + Math.sin(g.time * 2) * 14 : H / 2;
      ay += clamp(target - ay, -230 * dt, 230 * dt);
      ay = clamp(ay, ph / 2, H - ph / 2);
      if (Math.abs(ball.vx) < 10) { ball.x = W / 2; ball.y = H / 2; return; }
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.y < ball.r) { ball.y = ball.r; ball.vy = Math.abs(ball.vy); }
      if (ball.y > H - ball.r) { ball.y = H - ball.r; ball.vy = -Math.abs(ball.vy); }
      if (ball.x < 30 + ball.r + pw && ball.x > 30 && Math.abs(ball.y - py) < ph / 2 + ball.r && ball.vx < 0) {
        ball.x = 30 + pw + ball.r; ball.vx = Math.min(620, -ball.vx * 1.06);
        ball.vy = (ball.y - py) * 6; g.beep(520, 0.05, 'triangle');
      }
      if (ball.x > W - 30 - pw - ball.r && ball.x < W - 30 && Math.abs(ball.y - ay) < ph / 2 + ball.r && ball.vx > 0) {
        ball.x = W - 30 - pw - ball.r; ball.vx = -Math.min(620, -ball.vx * 1.06);
        ball.vy = (ball.y - ay) * 6; g.beep(420, 0.05, 'triangle');
      }
      if (ball.x < -10) {
        scoreA++; g.addScore(0); g.beep(160, 0.2, 'sawtooth');
        if (scoreA >= 7) { g.finish(false, `比分 ${scoreP}:${scoreA}，AI 获胜`); return; }
        ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 8 }; g.hint('按空格 / 点击发球');
      }
      if (ball.x > W + 10) {
        scoreP++; g.addScore(100); g.beep(760, 0.15, 'triangle');
        if (scoreP >= 7) { g.finish(true, `比分 ${scoreP}:${scoreA}，你赢了！`); return; }
        ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 8 }; g.hint('按空格 / 点击发球');
      }
    };
    g.onPointerDown = () => { if (Math.abs(ball.vx) < 10) ball.vx = choice([-1, 1]) * vx0; };
    g.render = (ctx) => {
      fillBg(ctx);
      ctx.strokeStyle = '#26355a'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([]);
      fillRound(ctx, 30, py - ph / 2, pw, ph, 6, C.accent);
      fillRound(ctx, W - 30 - pw, ay - ph / 2, pw, ph, 6, C.red);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, 7); ctx.fill();
      centerText(ctx, `${scoreP}   :   ${scoreA}`, 42, 38, '#ffffff33');
      text(ctx, '你', 34, 20, 13, C.accent); text(ctx, 'AI', W - 56, 20, 13, C.red);
    };
  });

  /* 9. 激光躲避 */
  SM.register('laserdodge', (g) => {
    let px, py, lasers, warnT, survived, hits, particles;
    g.setup = () => {
      px = W / 2; py = H / 2; lasers = []; warnT = 1.2; survived = 0; hits = 0; particles = new Particles();
      g.setScore(0); g.hint('避开红色激光，坚持 30 秒');
    };
    function addLaser() {
      const horiz = Math.random() < .55;
      lasers.push({ horiz, pos: horiz ? rand(60, H - 60) : rand(60, W - 60),
        warn: 0.75, fire: 0.32, gap: rand(90, 140), gapPos: rand(0.2, 0.8), hit: false });
    }
    g.update = (dt) => {
      const d = g.dir4();
      px = clamp(px + (d.dx || (g.mouse.down ? (g.mouse.x - px) * 5 : 0)) * 270 * dt, 12, W - 12);
      py = clamp(py + (d.dy || (g.mouse.down ? (g.mouse.y - py) * 5 : 0)) * 270 * dt, 12, H - 12);
      survived += dt; g.setScore(Math.floor(survived * 10));
      warnT -= dt;
      if (warnT <= 0) { addLaser(); if (Math.random() < .35) addLaser(); warnT = Math.max(0.7, 1.5 - survived * 0.02); }
      for (let i = lasers.length - 1; i >= 0; i--) {
        const l = lasers[i];
        if (l.warn > 0) l.warn -= dt;
        else {
          l.fire -= dt;
          const along = l.horiz ? px : py;
          const cross = l.horiz ? py : px;
          const size = l.horiz ? W : H;
          const gapCenter = l.gapPos * size;
          if (!l.hit && Math.abs(cross - l.pos) < 12 && Math.abs(along - gapCenter) > l.gap / 2) {
            l.hit = true; hits++; particles.burst(px, py, C.red, 18, 180);
            g.beep(110, 0.25, 'sawtooth'); g.hint('被激光击中！剩余 ' + (3 - hits) + ' 次');
          }
          if (l.fire <= 0) lasers.splice(i, 1);
        }
      }
      particles.update(dt);
      if (hits >= 3) { g.finish(false, '被激光击中 3 次'); return; }
      if (survived >= 30) { g.finish(true, '坚持 30 秒，完美闪避！'); return; }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      lasers.forEach((l) => {
        if (l.warn > 0) {
          ctx.fillStyle = `rgba(239,71,111,${0.12 + 0.18 * Math.sin(g.time * 22)})`;
          if (l.horiz) ctx.fillRect(0, l.pos - 4, W, 8); else ctx.fillRect(l.pos - 4, 0, 8, H);
        } else {
          const size = l.horiz ? W : H, gc = l.gapPos * size;
          ctx.fillStyle = C.red;
          if (l.horiz) {
            ctx.fillRect(0, l.pos - 6, Math.max(0, gc - l.gap / 2), 12);
            ctx.fillRect(gc + l.gap / 2, l.pos - 6, Math.max(0, size - (gc + l.gap / 2)), 12);
          } else {
            ctx.fillRect(l.pos - 6, 0, 12, Math.max(0, gc - l.gap / 2));
            ctx.fillRect(l.pos - 6, gc + l.gap / 2, 12, Math.max(0, size - (gc + l.gap / 2)));
          }
        }
      });
      ctx.fillStyle = C.accent; ctx.beginPath(); ctx.arc(px, py, 10, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      particles.render(ctx);
      text(ctx, `♥ ${3 - hits}   坚持 ${Math.max(0, 30 - survived).toFixed(1)}s`, 14, 20, 14, C.dim);
    };
  });

  /* 10. 跳跃闯关 */
  SM.register('platformer', (g) => {
    let px, py, vy, onGround, level, coins, lives, plats, goal, keys, cam;
    const LEVELS = [
      { spawn: [60, 330], plats: [[0, 390, 220, 30], [250, 330, 110, 18], [400, 270, 110, 18], [520, 210, 120, 18]], goal: [585, 175], coins: [[290, 300], [440, 240], [560, 180]] },
      { spawn: [60, 340], plats: [[0, 390, 160, 30], [190, 340, 90, 18, 1], [310, 290, 90, 18, -1], [430, 240, 90, 18, 1], [530, 190, 110, 18]], goal: [585, 155], coins: [[230, 300], [350, 250], [470, 200], [570, 155]] },
      { spawn: [60, 350], plats: [[0, 400, 140, 30], [175, 350, 80, 18, 1], [290, 300, 80, 18], [400, 250, 80, 18, 1], [510, 200, 130, 18]], goal: [585, 165], coins: [[210, 310], [325, 260], [435, 210], [555, 165]] },
    ];
    function loadLevel(i) {
      const L = LEVELS[i];
      px = L.spawn[0]; py = L.spawn[1]; vy = 0; onGround = false;
      plats = L.plats.map((p) => ({ x: p[0], y: p[1], w: p[2], h: p[3], vx: (p[4] || 0) * 55, base: p[0] }));
      coins = L.coins.map((c) => ({ x: c[0], y: c[1], got: false }));
      goal = { x: L.goal[0], y: L.goal[1] };
    }
    g.setup = () => {
      level = 0; lives = 3; cam = 0; g.setScore(0); loadLevel(0);
      g.hint('←→ 移动，空格跳跃，收集金币到旗帜');
    };
    g.onKeyDown = (k) => { if (k === 'space' && onGround) { vy = -420; onGround = false; g.beep(520, 0.07, 'triangle'); } };
    g.update = (dt) => {
      const d = g.dir4();
      px = clamp(px + d.dx * 230 * dt, 8, W - 24);
      vy += 1150 * dt; py += vy * dt; onGround = false;
      plats.forEach((p) => {
        p.x = clamp(p.x + p.vx * dt, 0, W - p.w);
        if (p.vx && (p.x <= 0 || p.x >= W - p.w)) p.vx *= -1;
        if (vy >= 0 && px + 18 > p.x && px < p.x + p.w && py >= p.y - 2 && py <= p.y + 12) {
          py = p.y; vy = 0; onGround = true;
          if (p.vx) px += p.vx * dt;
        }
      });
      coins.forEach((c) => { if (!c.got && dist(px + 9, py - 12, c.x, c.y) < 22) { c.got = true; g.addScore(50); g.beep(880, 0.06, 'triangle'); } });
      if (dist(px + 9, py - 15, goal.x, goal.y) < 32) {
        g.addScore(100); g.beep(660, 0.2, 'triangle');
        if (++level >= LEVELS.length) { g.finish(true, '三关全部通关！'); return; }
        loadLevel(level); g.hint('进入第 ' + (level + 1) + ' 关');
      }
      if (py > H + 30) {
        lives--; g.beep(140, 0.22, 'sawtooth');
        if (lives <= 0) { g.finish(false, '掉落太多次，得分 ' + g.score); return; }
        loadLevel(level); g.hint('剩余生命 ' + lives);
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      plats.forEach((p) => fillRound(ctx, p.x, p.y, p.w, p.h, 5, p.vx ? C.purple : '#334b86'));
      coins.filter((c) => !c.got).forEach((c) => { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(c.x, c.y, 8, 0, 7); ctx.fill(); });
      ctx.strokeStyle = C.green; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(goal.x, goal.y + 20); ctx.lineTo(goal.x, goal.y - 24); ctx.stroke();
      ctx.fillStyle = C.green; ctx.beginPath(); ctx.moveTo(goal.x, goal.y - 24); ctx.lineTo(goal.x + 22, goal.y - 14); ctx.lineTo(goal.x, goal.y - 4); ctx.closePath(); ctx.fill();
      fillRound(ctx, px, py - 26, 18, 26, 5, C.accent);
      text(ctx, `第 ${level + 1}/3 关  ♥ ${lives}  🪙 ${coins.filter((c) => c.got).length}/${coins.length}`, 14, 20, 13, C.dim);
    };
  });
})();
