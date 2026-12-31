/* 进阶引擎（一）：13 套参数化玩法，覆盖 104 款游戏 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, rectOverlap,
    fillRound, text, centerText, fillBg, button, Particles } = SM;
  const E = SM.Ext;
  const ICONS = {
    fruit: ['🍎','🍌','🍇','🍉','🍓','🍊','🍑','🥝','🍍','🥭'],
    animal: ['🐶','🐱','🐰','🐼','🦊','🐻','🐯','🦁','🐸','🐵'],
    emoji: ['😀','😎','🥳','🤖','👻','🎃','🐙','🌈','⭐','🔥'],
    flag: ['🇨🇳','🇺🇸','🇯🇵','🇬🇧','🇫🇷','🇩🇪','🇰🇷','🇮🇹','🇧🇷','🇨🇦'],
    gem: ['💎','🔴','🟡','🟢','🔵','🟣','🟠','⚪'],
  };

  /* g-merge: 可配置盘面/目标/步数/障碍的数字合并 */
  E['g-merge'] = (g, c) => {
    const n = c.size || 4, target = c.target || 2048, base = c.bank === 'pow3' ? 3 : 2;
    const cell = Math.min(92, Math.floor(360 / n)), gap = 8;
    const size = n * cell + (n - 1) * gap, ox = (W - size) / 2, oy = 90;
    let board, blocks, moves, over;
    function addTile() {
      const empty = [];
      board.forEach((r, y) => r.forEach((v, x) => { if (!v && !blocks[y][x]) empty.push([x, y]); }));
      if (!empty.length) return;
      const [x, y] = choice(empty);
      board[y][x] = Math.random() < .9 ? base : base * base;
    }
    function canMove() {
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (blocks[y][x]) continue;
        if (!board[y][x]) return true;
        if (x + 1 < n && !blocks[y][x + 1] && board[y][x] === board[y][x + 1]) return true;
        if (y + 1 < n && !blocks[y + 1][x] && board[y][x] === board[y + 1][x]) return true;
      }
      return false;
    }
    g.setup = () => {
      board = Array.from({ length: n }, () => Array(n).fill(0));
      blocks = Array.from({ length: n }, () => Array(n).fill(false));
      const obs = c.obstacles || 0;
      for (let i = 0; i < obs; i++) {
        const x = randInt(0, n - 1), y = randInt(0, n - 1);
        if (!blocks[y][x]) blocks[y][x] = true;
      }
      addTile(); addTile(); moves = c.moves || 0; over = false; g.setScore(0);
    };
    function move(dx, dy) {
      if (over) return;
      const order = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) order.push([x, y]);
      order.sort((a, b) => dy ? (dy > 0 ? b[1] - a[1] : a[1] - b[1]) : (dx > 0 ? b[0] - a[0] : a[0] - b[0]));
      let changed = false;
      for (const [x, y] of order) {
        const v = board[y][x]; if (!v) continue;
        let nx = x, ny = y;
        while (true) {
          const tx = nx + dx, ty = ny + dy;
          if (tx < 0 || tx >= n || ty < 0 || ty >= n || blocks[ty][tx]) break;
          if (!board[ty][tx]) { nx = tx; ny = ty; }
          else if (board[ty][tx] === v) { board[ty][tx] = v * base; board[y][x] = 0; g.addScore(v * base); g.beep(480, 0.05); changed = true; break; }
          else break;
        }
        if (nx !== x || ny !== y) { board[ny][nx] = v; board[y][x] = 0; changed = true; }
      }
      if (!changed) return;
      addTile();
      if (board.some((r) => r.includes(target))) { g.finish(true, `合成 ${target}！`); return; }
      if (c.moves) { moves--; if (moves <= 0) { g.finish(board.some((r) => Math.max(...r) >= target / 2), `步数用尽，最高 ${Math.max(...board.flat())}`); return; } }
      if (!canMove()) g.finish(false, '无法继续移动');
    }
    g.onKeyDown = (k) => { const m = { left: [-1,0], right: [1,0], up: [0,-1], down: [0,1] }; if (m[k]) move(...m[k]); };
    let sx = null, sy = null;
    g.onPointerDown = (x, y) => { sx = x; sy = y; };
    g.onPointerUp = (x, y) => { if (sx !== null && Math.hypot(x - sx, y - sy) > 25) move(Math.abs(x - sx) > Math.abs(y - sy) ? Math.sign(x - sx) : 0, Math.abs(x - sx) > Math.abs(y - sy) ? 0 : Math.sign(y - sy)); sx = null; };
    const COL = { 2:'#2c3e6b',4:'#3b5b99',8:'#e07a5f',16:'#f2aa4c',32:'#f78c6b',64:'#ef476f',128:'#ffd166',256:'#06d6a0',512:'#4cc9f0',1024:'#b565f7',2048:'#f72585' };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, `合并到 ${target}`, 36, 26, C.gold);
      text(ctx, c.moves ? `剩余步数 ${moves}` : '不限步数', W / 2, 62, 13, C.dim, 'center');
      fillRound(ctx, ox - 8, oy - 8, size + 16, size + 16, 12, '#131c34', C.line);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const px = ox + x * (cell + gap), py = oy + y * (cell + gap);
        fillRound(ctx, px, py, cell, cell, 8, blocks[y][x] ? '#495670' : board[y][x] ? (COL[board[y][x]] || C.purple) : '#1b2745');
        if (board[y][x]) text(ctx, board[y][x], px + cell / 2, py + cell / 2, cell > 70 ? 28 : 20, '#fff', 'center', '800');
        else if (blocks[y][x]) text(ctx, '🧱', px + cell / 2, py + cell / 2, 20, 'center');
      }
    };
  };

  /* g-mines: 可配置尺寸/雷数/限时的扫雷 */
  E['g-mines'] = (g, c) => {
    const cols = c.cols || 9, rows = c.rows || 8, mines = c.mines || 12;
    const s = Math.min(42, Math.floor(540 / cols)), ox = (W - cols * s) / 2, oy = 92;
    let cells, started, flags, t0;
    const nb = (x, y) => { const a = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if ((dx || dy) && nx >= 0 && nx < cols && ny >= 0 && ny < rows) a.push([nx, ny]); } return a; };
    function reveal(x, y) {
      const cell = cells[y][x]; if (cell.open || cell.flag) return;
      cell.open = true;
      if (cell.mine) { cells.forEach(r => r.forEach(m => { if (m.mine) m.open = true; })); g.beep(110, 0.3, 'sawtooth'); g.finish(false, '踩雷了！'); return; }
      g.addScore(5); g.beep(520, 0.03, 'sine', 0.025);
      if (!cell.n) nb(x, y).forEach(([nx, ny]) => reveal(nx, ny));
    }
    g.setup = () => {
      cells = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ mine: false, open: false, flag: false, n: 0 })));
      started = false; flags = 0; t0 = g.time; g.setScore(0);
    };
    g.onPointerDown = (x, y, btn) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
      const cell = cells[cy][cx];
      if (btn === 2) { if (!cell.open) { cell.flag = !cell.flag; flags += cell.flag ? 1 : -1; } return; }
      if (!started) {
        const safe = new Set([cy * cols + cx, ...nb(cx, cy).map(([nx, ny]) => ny * cols + nx)]);
        shuffle(Array.from({ length: cols * rows }, (_, i) => i).filter(i => !safe.has(i))).slice(0, mines)
          .forEach(i => { cells[Math.floor(i / cols)][i % cols].mine = true; });
        cells.forEach((r, y) => r.forEach((m, x) => { m.n = nb(x, y).filter(([nx, ny]) => cells[ny][nx].mine).length; }));
        started = true; t0 = g.time;
      }
      reveal(cx, cy);
      if (g.ended) return;
      if (cells.flat().filter(m => m.open && !m.mine).length === cols * rows - mines) {
        g.addScore(200); g.finish(true, `扫雷成功，用时 ${(g.time - t0).toFixed(1)}s`);
      }
    };
    g.update = (dt) => { if (c.limit && started && g.time - t0 >= c.limit) g.finish(false, '超时了！'); };
    const NC = ['',C.accent,C.green,C.gold,C.orange,C.red,C.purple,'#fff','#aaa'];
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, `扫雷 · ${mines} 雷`, 36, 24, C.gold);
      text(ctx, `🚩 ${flags}/${mines}${c.limit ? `  剩余 ${Math.max(0, c.limit - (started ? g.time - t0 : 0)).toFixed(0)}s` : ''}`, W / 2, 64, 13, C.dim, 'center');
      cells.forEach((row, y) => row.forEach((m, x) => {
        const px = ox + x * s, py = oy + y * s;
        fillRound(ctx, px + 1, py + 1, s - 2, s - 2, 4, m.open ? (m.mine ? C.red : '#1a2742') : '#324676', m.open ? '#253355' : '#4b6296');
        if (m.flag && !m.open) text(ctx, '🚩', px + s / 2, py + s / 2, 17);
        else if (m.open && m.mine) text(ctx, '💣', px + s / 2, py + s / 2, 17);
        else if (m.open && m.n) text(ctx, m.n, px + s / 2, py + s / 2, 18, NC[m.n], 'center', '800');
      }));
    };
  };

  /* g-snake: 可配置穿墙/障碍/速度/限时 */
  E['g-snake'] = (g, c) => {
    const cell = 20, cols = W / cell, rows = H / cell;
    let snake, dir, want, food, gold, walls, step, t0;
    g.setup = () => {
      snake = [{ x: 10, y: 12 }, { x: 9, y: 12 }, { x: 8, y: 12 }];
      dir = { x: 1, y: 0 }; want = dir; step = 0; t0 = g.time;
      walls = new Set();
      for (let i = 0; i < (c.walls || 0); i++) {
        const w = { x: randInt(3, cols - 4), y: randInt(3, rows - 4) };
        if (w.x < 9 && w.y === 12) continue;
        walls.add(`${w.x},${w.y}`);
      }
      spawn(); g.setScore(0);
    };
    function spawn() {
      const pick = () => { let p; do { p = { x: randInt(1, cols - 2), y: randInt(1, rows - 2) }; } while (walls.has(`${p.x},${p.y}`) || snake.some(s => s.x === p.x && s.y === p.y)); return p; };
      food = pick(); gold = c.walls && Math.random() < .3 ? pick() : null;
    }
    g.onKeyDown = (k) => { const m = { left: [-1,0], right: [1,0], up: [0,-1], down: [0,1] }; if (m[k] && !(dir.x === -m[k][0] && dir.y === -m[k][1])) want = { x: m[k][0], y: m[k][1] }; };
    g.update = (dt) => {
      if (c.goal && g.time - t0 >= c.goal) { g.finish(true, `时间到，得分 ${g.score}`); return; }
      step += dt; if (step < (c.speed || 0.1)) return;
      step = 0; dir = want;
      let nx = snake[0].x + dir.x, ny = snake[0].y + dir.y;
      if (c.wrap) { nx = (nx + cols) % cols; ny = (ny + rows) % rows; }
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || walls.has(`${nx},${ny}`) || snake.some(s => s.x === nx && s.y === ny)) {
        g.beep(140, 0.25, 'sawtooth'); g.finish(false, `长度 ${snake.length}，得分 ${g.score}`); return;
      }
      snake.unshift({ x: nx, y: ny });
      const isGold = gold && nx === gold.x && ny === gold.y;
      if ((nx === food.x && ny === food.y) || isGold) {
        g.addScore(isGold ? 50 : 10); g.beep(isGold ? 880 : 620, 0.07);
        if (isGold) gold = null; else spawn();
      } else snake.pop();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      walls.forEach(k => { const [x, y] = k.split(',').map(Number); fillRound(ctx, x * cell + 2, y * cell + 2, cell - 4, cell - 4, 3, '#4a5570'); });
      ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc((food.x + .5) * cell, (food.y + .5) * cell, 8, 0, 7); ctx.fill();
      if (gold) { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc((gold.x + .5) * cell, (gold.y + .5) * cell, 8, 0, 7); ctx.fill(); }
      snake.forEach((s, i) => fillRound(ctx, s.x * cell + 1.5, s.y * cell + 1.5, cell - 3, cell - 3, 4, i ? C.green : '#9df7c8'));
      text(ctx, `得分 ${g.score}  长度 ${snake.length}${c.goal ? `  剩余 ${Math.max(0, c.goal - (g.time - t0)).toFixed(0)}s` : ''}`, 12, 14, 13, C.dim);
    };
  };

  /* g-breakout: 砖阵图案/挡板宽/球速/双球 */
  E['g-breakout'] = (g, c) => {
    const pw = c.paddle || 100, ph = 12;
    let paddle, balls, bricks, lives, particles;
    function layout() {
      const arr = [];
      for (let r = 0; r < 6; r++) for (let col = 0; col < 10; col++) {
        let yes = true;
        if (c.pattern === 'pyramid') yes = col >= r && col < 10 - r;
        if (c.pattern === 'checker') yes = (r + col) % 2 === 0;
        if (c.pattern === 'fortress') yes = r < 2 || col === 0 || col === 9 || (r < 4 && col > 3 && col < 6);
        if (yes) arr.push({ x: 30 + col * 58, y: 55 + r * 24, w: 54, h: 20, color: SM.COLORS[(r + col) % SM.COLORS.length], alive: true });
      }
      return arr;
    }
    function makeBall() { return { x: paddle.x + pw / 2, y: paddle.y - 9, vx: choice([-1, 1]) * (c.speed || 230), vy: -(c.speed || 230), r: 7, stuck: true }; }
    g.setup = () => {
      paddle = { x: W / 2 - pw / 2, y: H - 34, w: pw, h: ph };
      balls = [makeBall()]; if (c.pattern === 'rainbow') balls.push({ ...makeBall(), vx: -(c.speed || 230), vy: -(c.speed || 230) + 30 });
      bricks = layout(); lives = c.lives || 3; particles = new Particles(); g.setScore(0);
      g.hint('点击或按空格发球');
    };
    g.onKeyDown = (k) => { if (k === 'space') balls.forEach(b => { if (b.stuck) { b.stuck = false; } }); };
    g.onPointerDown = () => balls.forEach(b => { if (b.stuck) b.stuck = false; });
    g.update = (dt) => {
      const d = g.dir4(); if (d.dx) paddle.x = clamp(paddle.x + d.dx * 430 * dt, 0, W - pw);
      if (g.mouse.down) paddle.x = clamp(g.mouse.x - pw / 2, 0, W - pw);
      for (let i = balls.length - 1; i >= 0; i--) {
        const b = balls[i];
        if (b.stuck) { b.x = paddle.x + pw / 2; b.y = paddle.y - b.r - 1; continue; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
        if (b.vy > 0 && rectOverlap({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, paddle)) {
          const ang = (b.x - (paddle.x + pw / 2)) / (pw / 2) * 1.05 - Math.PI / 2;
          const sp = Math.min(480, Math.hypot(b.vx, b.vy) + 6);
          b.vx = Math.cos(ang) * sp; b.vy = Math.sin(ang) * sp; b.y = paddle.y - b.r; g.beep(440, 0.04);
        }
        for (const br of bricks) if (br.alive && rectOverlap({ x: b.x - b.r, y: b.y - b.r, w: b.r * 2, h: b.r * 2 }, br)) {
          br.alive = false; b.vy = -b.vy; g.addScore(10); particles.burst(br.x + 27, br.y + 10, br.color, 6, 90); g.beep(560, 0.04); break;
        }
        if (b.y > H + 12) { balls.splice(i, 1); }
      }
      particles.update(dt);
      if (!balls.length) {
        lives--; g.beep(160, 0.2, 'sawtooth');
        if (lives <= 0) { g.finish(false, `得分 ${g.score}`); return; }
        balls.push(makeBall()); g.hint(`剩余 ${lives} 命，空格发球`);
      }
      if (bricks.every(b => !b.alive)) { g.addScore(150); g.finish(true, '所有砖块清空！'); }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      bricks.filter(b => b.alive).forEach(b => fillRound(ctx, b.x, b.y, b.w, b.h, 4, b.color));
      fillRound(ctx, paddle.x, paddle.y, pw, ph, 6, C.accent);
      balls.forEach(b => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); });
      particles.render(ctx); text(ctx, `♥ ${lives}   剩余砖块 ${bricks.filter(b => b.alive).length}`, 12, 18, 13, C.dim);
    };
  };

  /* g-shooter: 编队/武器/时长配置 */
  E['g-shooter'] = (g, c) => {
    let ship, bullets, enemies, ebullets, spawnT, shootT, lives, kills, particles;
    g.setup = () => {
      ship = { x: W / 2, y: H - 50 }; bullets = []; enemies = []; ebullets = [];
      spawnT = .5; shootT = 0; lives = 3; kills = 0; particles = new Particles(); g.setScore(0);
    };
    g.onPointerMove = (x, y) => { if (g.mouse.down) { ship.x = clamp(x, 20, W - 20); ship.y = clamp(y, 40, H - 20); } };
    function fire() {
      const w = c.weapon || 'single';
      const add = (vx, vy) => bullets.push({ x: ship.x, y: ship.y - 18, vx, vy });
      if (w === 'spread') { add(-90, -440); add(0, -470); add(90, -440); }
      else if (w === 'laser') add(0, -620);
      else add(0, -480);
      g.beep(720, 0.04, 'square', 0.03);
    }
    g.update = (dt) => {
      const d = g.dir4(); ship.x = clamp(ship.x + d.dx * 300 * dt, 20, W - 20); ship.y = clamp(ship.y + d.dy * 300 * dt, 40, H - 20);
      shootT -= dt; if ((g.held('space') || g.mouse.down) && shootT <= 0) { fire(); shootT = 0.16; }
      spawnT -= dt;
      if (spawnT <= 0) {
        enemies.push({ x: rand(40, W - 40), y: -20, base: rand(40, W - 40), r: 14, t: rand(0, 7), hp: (c.weapon === 'laser' ? 2 : 1), fire: rand(1, 2.2) });
        spawnT = c.rate || 0.85;
      }
      bullets.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; });
      bullets = bullets.filter(b => b.y > -10);
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i]; e.t += dt; e.y += (c.formation === 'dive' ? 180 : 90) * dt;
        e.x = c.formation === 'sine' ? clamp(e.base + Math.sin(e.t * 3) * 90, 25, W - 25) : e.x;
        e.fire -= dt;
        if (e.fire <= 0 && e.y > 0 && e.y < H - 110) { ebullets.push({ x: e.x, y: e.y + 12, vx: clamp((ship.x - e.x) * .7, -110, 110), vy: 200 }); e.fire = rand(1.3, 2.8); }
        for (let j = bullets.length - 1; j >= 0; j--) if (dist(e.x, e.y, bullets[j].x, bullets[j].y) < e.r + 6) {
          bullets.splice(j, 1); e.hp--;
          if (e.hp <= 0) { enemies.splice(i, 1); kills++; g.addScore(20); particles.burst(e.x, e.y, C.orange, 10, 120); g.beep(240, 0.09, 'sawtooth'); }
          break;
        }
        if (enemies[i] && (dist(e.x, e.y, ship.x, ship.y) < e.r + 16 || e.y > H + 20)) {
          if (dist(e.x, e.y, ship.x, ship.y) < e.r + 16) { lives--; particles.burst(ship.x, ship.y, C.red, 12); }
          enemies.splice(i, 1);
        }
      }
      for (let i = ebullets.length - 1; i >= 0; i--) {
        const b = ebullets[i]; b.x += b.vx * dt; b.y += b.vy * dt;
        if (dist(b.x, b.y, ship.x, ship.y) < 16) { ebullets.splice(i, 1); lives--; particles.burst(ship.x, ship.y, C.red, 12); }
        else if (b.y > H + 10) ebullets.splice(i, 1);
      }
      particles.update(dt);
      if (lives <= 0) { g.finish(false, `击落 ${kills} 架，得分 ${g.score}`); return; }
      if (c.duration && g.time >= c.duration) { g.finish(true, `坚持 ${c.duration}s，击落 ${kills} 架`); return; }
      if (kills >= 15) g.finish(true, '击落 15 架敌机，任务完成！');
    };
    g.render = (ctx) => {
      fillBg(ctx);
      bullets.forEach(b => { ctx.fillStyle = c.weapon === 'laser' ? C.gold : C.accent; ctx.fillRect(b.x - 2, b.y - 10, 4, 14); });
      ebullets.forEach(b => { ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, 7); ctx.fill(); });
      enemies.forEach(e => { fillRound(ctx, e.x - e.r, e.y - e.r, e.r * 2, e.r * 2, 6, e.hp > 1 ? C.purple : C.red); });
      ctx.fillStyle = C.green; ctx.beginPath(); ctx.moveTo(ship.x, ship.y - 19); ctx.lineTo(ship.x + 17, ship.y + 15); ctx.lineTo(ship.x, ship.y + 7); ctx.lineTo(ship.x - 17, ship.y + 15); ctx.closePath(); ctx.fill();
      particles.render(ctx);
      text(ctx, `♥ ${lives}  击落 ${kills}  剩余 ${Math.max(0, (c.duration || 75) - g.time).toFixed(0)}s`, 12, 18, 13, C.dim);
    };
  };

  /* g-dodge: 落石/激光/追踪/交叉弹幕 */
  E['g-dodge'] = (g, c) => {
    let px, py, hazards, spawnT, lives, particles;
    g.setup = () => { px = W / 2; py = H - 55; hazards = []; spawnT = .5; lives = 3; particles = new Particles(); g.setScore(0); };
    g.update = (dt) => {
      const d = g.dir4();
      px = clamp(px + (d.dx || (g.mouse.down ? (g.mouse.x - px) * 5 : 0)) * 280 * dt, 15, W - 15);
      py = clamp(py + (d.dy || (g.mouse.down ? (g.mouse.y - py) * 5 : 0)) * 280 * dt, 30, H - 15);
      g.setScore(Math.floor(g.time * 10));
      spawnT -= dt;
      if (spawnT <= 0) {
        const kind = c.hazard || 'fall';
        if (kind === 'fall') hazards.push({ kind, x: rand(20, W - 20), y: -25, vx: 0, vy: rand(190, 300), r: 14 });
        else if (kind === 'beam') hazards.push({ kind, horiz: Math.random() < .5, pos: rand(60, 380), warn: .7, fire: .35 });
        else if (kind === 'homing') hazards.push({ kind, x: choice([30, W - 30, 320]), y: 40, vx: 0, vy: 0, r: 10, speed: 85 });
        else { const side = randInt(0, 3), x = side < 2 ? rand(0, W) : (side === 2 ? -10 : W + 10), y = side >= 2 ? rand(0, H) : (side === 0 ? -10 : H + 10); hazards.push({ kind: 'cross', x, y, vx: side < 2 ? 0 : (side === 2 ? 210 : -210), vy: side >= 2 ? 0 : (side === 0 ? 210 : -210), r: 9 }); }
        spawnT = c.rate || 0.6;
      }
      for (let i = hazards.length - 1; i >= 0; i--) {
        const h = hazards[i];
        if (h.kind === 'beam') {
          if (h.warn > 0) h.warn -= dt;
          else { h.fire -= dt; const cross = h.horiz ? py : px; if (Math.abs(cross - h.pos) < 14) { lives--; particles.burst(px, py, C.red, 14); } if (h.fire <= 0) hazards.splice(i, 1); }
          continue;
        }
        if (h.kind === 'homing') { const a = Math.atan2(py - h.y, px - h.x); h.vx = Math.cos(a) * h.speed; h.vy = Math.sin(a) * h.speed; }
        h.x += h.vx * dt; h.y += h.vy * dt;
        if (dist(px, py, h.x, h.y) < (h.r || 10) + 10) { lives--; particles.burst(px, py, C.red, 14); hazards.splice(i, 1); g.beep(130, 0.2, 'sawtooth'); }
        else if (h.x < -40 || h.x > W + 40 || h.y < -40 || h.y > H + 40) hazards.splice(i, 1);
      }
      particles.update(dt);
      if (lives <= 0) { g.finish(false, `坚持 ${g.time.toFixed(1)}s`); return; }
      if (g.time >= (c.duration || 30)) g.finish(true, `成功坚持 ${c.duration || 30} 秒！`);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      hazards.forEach(h => {
        if (h.kind === 'beam') {
          if (h.warn > 0) { ctx.fillStyle = 'rgba(239,71,111,.35)'; h.horiz ? ctx.fillRect(0, h.pos - 4, W, 8) : ctx.fillRect(h.pos - 4, 0, 8, H); }
          else { ctx.fillStyle = C.red; h.horiz ? ctx.fillRect(0, h.pos - 7, W, 14) : ctx.fillRect(h.pos - 7, 0, 14, H); }
        } else { ctx.fillStyle = h.kind === 'homing' ? C.purple : C.red; ctx.beginPath(); ctx.arc(h.x, h.y, h.r || 10, 0, 7); ctx.fill(); }
      });
      ctx.fillStyle = C.green; ctx.beginPath(); ctx.arc(px, py, 10, 0, 7); ctx.fill();
      particles.render(ctx);
      text(ctx, `♥ ${lives}   坚持 ${Math.max(0, (c.duration || 30) - g.time).toFixed(1)}s`, 12, 18, 14, C.dim);
    };
  };

  /* g-catcher: 接金币/字母/数字/宝石 */
  E['g-catcher'] = (g, c) => {
    const items = c.items || 'coin';
    let bx, falling, spawnT, lives, expected, particles;
    g.setup = () => {
      bx = W / 2; falling = []; spawnT = .5; lives = 3; expected = 1; particles = new Particles(); g.setScore(0);
      g.hint(items === 'letter' ? '按 A→F 顺序接住字母！' : items === 'number' ? '按 1→9 顺序接住数字！' : '接住好物，避开炸弹');
    };
    g.update = (dt) => {
      const d = g.dir4();
      bx = clamp(bx + (d.dx || (g.mouse.down ? (g.mouse.x - bx) * 4 : 0)) * 360 * dt, 45, W - 45);
      spawnT -= dt;
      if (spawnT <= 0) {
        let icon, kind = 'good', value = 10;
        if (items === 'letter') { const ch = String.fromCharCode(64 + expected); icon = ch; value = 20; }
        else if (items === 'number') { icon = String(expected); value = 20; }
        else if (Math.random() < .18) { icon = '💣'; kind = 'bomb'; }
        else if (items === 'gem') { icon = choice(['💎','💍','👑']); value = 40; }
        else icon = choice(['🪙','💎','⭐']);
        falling.push({ x: rand(40, W - 40), y: -20, vy: (150 + g.score * .12) * (c.speed || 1), icon, kind, value });
        spawnT = Math.max(.3, .68 - g.score * .0005);
      }
      for (let i = falling.length - 1; i >= 0; i--) {
        const it = falling[i]; it.y += it.vy * dt;
        if (it.y > H - 46 && it.y < H - 14 && Math.abs(it.x - bx) < (c.width || 90) / 2) {
          falling.splice(i, 1);
          if (it.kind === 'bomb') { lives--; particles.burst(bx, H - 40, C.red, 14); g.beep(120, 0.2, 'sawtooth'); }
          else if (items === 'letter' || items === 'number') {
            if (it.icon === (items === 'letter' ? String.fromCharCode(64 + expected) : String(expected))) {
              expected++; g.addScore(it.value); g.beep(720, 0.07, 'triangle');
              if (expected > (items === 'letter' ? 6 : 9)) { g.finish(true, '顺序收集完成！'); return; }
            } else { lives--; g.beep(180, 0.12); g.hint('顺序不对！'); }
          } else { g.addScore(it.value); g.beep(660, 0.06, 'triangle'); particles.burst(it.x, it.y, C.gold, 8, 90); }
          if (lives <= 0) { g.finish(false, `得分 ${g.score}`); return; }
          if (g.score >= 400) { g.finish(true, '达成 400 分！'); return; }
        } else if (it.y > H + 20) {
          if ((items === 'letter' || items === 'number') && it.icon === (items === 'letter' ? String.fromCharCode(64 + expected) : String(expected))) { lives--; g.hint('漏掉了需要的元素！'); }
          falling.splice(i, 1);
          if (lives <= 0) { g.finish(false, `得分 ${g.score}`); return; }
        }
      }
      particles.update(dt);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      falling.forEach(it => text(ctx, it.icon, it.x, it.y, 26));
      fillRound(ctx, bx - (c.width || 90) / 2, H - 44, c.width || 90, 28, 8, C.accent);
      particles.render(ctx);
      text(ctx, `♥ ${lives}   得分 ${g.score}${items === 'letter' ? `   下一个 ${String.fromCharCode(64 + expected)}` : items === 'number' ? `   下一个 ${expected}` : ''}`, 12, 18, 13, C.dim);
    };
  };

  /* g-maze: 钥匙/迷雾/巡逻/限时 */
  E['g-maze'] = (g, c) => {
    const cols = c.cols || 13, rows = c.rows || 9;
    let grid, s, ox, oy, px, py, keys, got, goal, guard, t0;
    function gen() {
      const a = Array.from({ length: rows }, () => Array(cols).fill(1));
      const st = [[1, 1]]; a[1][1] = 0;
      while (st.length) {
        const [x, y] = st[st.length - 1];
        const opts = shuffle([[2,0],[-2,0],[0,2],[0,-2]]).filter(([dx, dy]) => x + dx > 0 && x + dx < cols - 1 && y + dy > 0 && y + dy < rows - 1 && a[y + dy][x + dx] === 1);
        if (!opts.length) { st.pop(); continue; }
        const [dx, dy] = opts[0]; a[y + dy / 2][x + dx / 2] = 0; a[y + dy][x + dx] = 0; st.push([x + dx, y + dy]);
      }
      return a;
    }
    g.setup = () => {
      grid = gen(); s = Math.floor(Math.min(520 / cols, 360 / rows));
      ox = (W - cols * s) / 2; oy = (H - rows * s) / 2 + 18;
      px = 1; py = 1; goal = { x: cols - 2, y: rows - 2 }; t0 = g.time; got = 0;
      const open = []; for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (!grid[y][x] && !(x === 1 && y === 1) && !(x === goal.x && y === goal.y)) open.push([x, y]);
      keys = shuffle(open).slice(0, c.keys || 0);
      guard = c.enemy ? { x: goal.x, y: goal.y, t: 0 } : null;
      g.setScore(0);
    };
    g.onKeyDown = (k) => {
      const m = { left: [-1,0], right: [1,0], up: [0,-1], down: [0,1] }; if (!m[k]) return;
      const nx = px + m[k][0], ny = py + m[k][1];
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || grid[ny][nx]) return;
      px = nx; py = ny; g.beep(460, 0.03, 'sine', 0.02);
      keys = keys.filter(([kx, ky]) => { if (kx === px && ky === py) { got++; g.addScore(50); g.beep(760, 0.08); return false; } return true; });
      if (guard && px === guard.x && py === guard.y) { g.finish(false, '被巡逻守卫抓住了！'); return; }
      if (px === goal.x && py === goal.y) {
        if (keys.length) { g.hint(`还需收集 ${keys.length} 把钥匙`); return; }
        g.addScore(200); g.finish(true, `用时 ${(g.time - t0).toFixed(1)}s 脱出迷宫`);
      }
    };
    g.update = (dt) => {
      if (guard) {
        guard.t += dt;
        if (guard.t > .55) {
          guard.t = 0;
          const opts = [[1,0],[-1,0],[0,1],[0,-1]].filter(([dx, dy]) => guard.x + dx > 0 && guard.x + dx < cols - 1 && guard.y + dy > 0 && guard.y + dy < rows - 1 && !grid[guard.y + dy][guard.x + dx]);
          if (opts.length) { const [dx, dy] = choice(opts); guard.x += dx; guard.y += dy; }
          if (guard.x === px && guard.y === py) g.finish(false, '被巡逻守卫抓住了！');
        }
      }
      if (c.limit && g.time - t0 > c.limit) g.finish(false, '超时了！');
    };
    g.render = (ctx) => {
      fillBg(ctx);
      text(ctx, `钥匙 ${got}/${(c.keys || 0)}${c.limit ? `  剩余 ${Math.max(0, c.limit - (g.time - t0)).toFixed(0)}s` : ''}`, 14, 20, 13, C.dim);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const X = ox + x * s, Y = oy + y * s;
        if (grid[y][x]) fillRound(ctx, X + 1, Y + 1, s - 2, s - 2, 4, '#2b427a');
        else if (!c.fog || dist(x, y, px, py) < 3.2) ctx.fillStyle = '#0d1529', ctx.fillRect(X, Y, s, s);
        else { fillRound(ctx, X + 1, Y + 1, s - 2, s - 2, 3, '#070c18'); continue; }
      }
      keys.forEach(([kx, ky]) => text(ctx, '🗝️', ox + kx * s + s / 2, oy + ky * s + s / 2, s * .6));
      text(ctx, '🚪', ox + goal.x * s + s / 2, oy + goal.y * s + s / 2, s * .65);
      if (guard) text(ctx, '👻', ox + guard.x * s + s / 2, oy + guard.y * s + s / 2, s * .65);
      text(ctx, '🧑', ox + px * s + s / 2, oy + py * s + s / 2, s * .65);
    };
  };

  /* g-slide: 数字/图案滑块 */
  E['g-slide'] = (g, c) => {
    const n = c.n || 3, s = Math.min(100, Math.floor(340 / n)), ox = (W - n * s) / 2, oy = 86;
    let tiles, blank, moves, limit;
    function slide(i) {
      const bx = blank % n, by = Math.floor(blank / n), x = i % n, y = Math.floor(i / n);
      if (Math.abs(bx - x) + Math.abs(by - y) !== 1) return false;
      tiles[blank] = tiles[i]; tiles[i] = 0; blank = i; moves++; g.beep(470, 0.04);
      if (limit) { limit--; if (limit <= 0) g.finish(false, '步数用尽'); }
      if (tiles.every((v, k) => v === (k + 1) % (n * n))) { g.setScore(Math.max(100, 600 - moves * 3)); g.finish(true, `${moves} 步复原！`); }
      return true;
    }
    g.setup = () => {
      const total = n * n; tiles = Array.from({ length: total }, (_, i) => (i + 1) % total); blank = total - 1; moves = 0; limit = c.limit || 0;
      let prev = -1;
      for (let i = 0; i < total * 18; i++) {
        const opts = shuffle([0,1,2,3].map(k => [blank % n + (k === 0 ? -1 : k === 1 ? 1 : 0), Math.floor(blank / n) + (k === 2 ? -1 : k === 3 ? 1 : 0)]))
          .filter(([x, y]) => x >= 0 && x < n && y >= 0 && y < n && y * n + x !== prev);
        if (!opts.length) break;
        prev = blank; slide(opts[0][1] * n + opts[0][0]);
      }
      moves = 0; limit = c.limit || 0; g.setScore(0);
    };
    g.onPointerDown = (x, y) => { const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s); if (cx >= 0 && cx < n && cy >= 0 && cy < n) slide(cy * n + cx); };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, c.mode === 'emoji' ? '图案滑块' : '数字滑块', 36, 24, C.accent);
      text(ctx, `步数 ${moves}${limit ? `  剩余 ${limit}` : ''}`, W / 2, 62, 13, C.dim, 'center');
      fillRound(ctx, ox - 8, oy - 8, n * s + 16, n * s + 16, 12, '#131c34', C.line);
      tiles.forEach((v, i) => {
        if (!v) return;
        const x = ox + (i % n) * s, y = oy + Math.floor(i / n) * s;
        fillRound(ctx, x + 3, y + 3, s - 6, s - 6, 8, '#2a3d6d', C.accent);
        const label = c.mode === 'emoji' ? ICONS.fruit[(v - 1) % ICONS.fruit.length] : String(v);
        text(ctx, label, x + s / 2, y + s / 2, c.mode === 'emoji' ? s * .45 : 28, '#fff', 'center', '800');
      });
    };
  };

  /* g-link: 可配置转弯数/图标/限时的连连看 */
  E['g-link'] = (g, c) => {
    const cols = c.cols || 8, rows = c.rows || 6, turnsMax = c.turns || 2;
    const s = Math.min(60, Math.floor(500 / cols)), ox = (W - cols * s) / 2, oy = 90;
    let grid, sel, pairs, t0;
    function link(a, b) {
      if (grid[a.y][a.x] !== grid[b.y][b.x] || !grid[a.y][a.x]) return false;
      const w2 = cols + 2, h2 = rows + 2, st = [a.x + 1, a.y + 1], en = [b.x + 1, b.y + 1];
      const pass = (x, y) => x >= 0 && x < w2 && y >= 0 && y < h2 &&
        ((x === st[0] && y === st[1]) || (x === en[0] && y === en[1]) || x === 0 || y === 0 || x === w2 - 1 || y === h2 - 1 || !grid[y - 1][x - 1]);
      const q = [[st[0], st[1], -1, 0]], seen = new Set();
      while (q.length) {
        const [x, y, dir, turns] = q.shift();
        if (x === en[0] && y === en[1]) return true;
        for (const [dx, dy, nd] of [[1,0,0],[-1,0,1],[0,1,2],[0,-1,3]]) {
          const nx = x + dx, ny = y + dy, nt = turns + (dir !== -1 && dir !== nd ? 1 : 0);
          if (nt > turnsMax || !pass(nx, ny)) continue;
          const key = `${nx},${ny},${nd},${nt}`; if (seen.has(key)) continue;
          seen.add(key); q.push([nx, ny, nd, nt]);
        }
      }
      return false;
    }
    function hasPair() {
      const m = {}; grid.forEach((r, y) => r.forEach((v, x) => { if (v) (m[v] ||= []).push({ x, y }); }));
      return Object.values(m).some(list => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (link(list[i], list[j])) return true; return false; });
    }
    g.setup = () => {
      const icons = ICONS[c.icons] || ICONS.fruit, pool = shuffle([...icons, ...icons]);
      let count = cols * rows / 2; const list = [];
      while (list.length < count) { const ic = icons[list.length % icons.length]; list.push(ic, ic); }
      const flat = shuffle(list);
      grid = Array.from({ length: rows }, (_, y) => flat.slice(y * cols, (y + 1) * cols));
      while (!hasPair()) { const f = shuffle(list); grid = Array.from({ length: rows }, (_, y) => f.slice(y * cols, (y + 1) * cols)); }
      sel = null; pairs = 0; t0 = g.time; g.setScore(0);
    };
    g.onPointerDown = (x, y) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows || !grid[cy][cx]) return;
      const cur = { x: cx, y: cy };
      if (!sel) { sel = cur; return; }
      if (sel.x === cx && sel.y === cy) { sel = null; return; }
      if (link(sel, cur)) {
        grid[sel.y][sel.x] = null; grid[cy][cx] = null; sel = null; pairs++;
        g.addScore(20); g.beep(680, 0.06, 'triangle');
        if (pairs === cols * rows / 2) { g.finish(true, '全部消除！'); return; }
        if (!hasPair()) {
          const rem = shuffle(grid.flat().filter(Boolean)); let k = 0;
          grid = grid.map(r => r.map(v => v ? rem[k++] : null)); g.hint('已自动重排');
        }
      } else { sel = cur; g.beep(180, 0.05); }
    };
    g.update = () => { if (c.limit && g.time - t0 > c.limit) g.finish(false, '时间到！'); };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '连连看', 36, 24, C.pink);
      text(ctx, `已消 ${pairs}/${cols * rows / 2}  最多 ${turnsMax} 折${c.limit ? `  剩余 ${Math.max(0, c.limit - (g.time - t0)).toFixed(0)}s` : ''}`, W / 2, 64, 13, C.dim, 'center');
      grid.forEach((row, y) => row.forEach((v, x) => {
        const px = ox + x * s, py = oy + y * s, isSel = sel && sel.x === x && sel.y === y;
        fillRound(ctx, px + 2, py + 2, s - 4, s - 4, 7, isSel ? '#2d4778' : '#1b2742', isSel ? C.gold : C.line);
        if (v) text(ctx, v, px + s / 2, py + s / 2, s * .48);
      }));
    };
  };

  /* g-match3: 三消配置 */
  E['g-match3'] = (g, c) => {
    const n = c.n || 7, s = Math.floor(390 / n), ox = (W - n * s) / 2 - 20, oy = 80;
    const icons = (ICONS[c.icons] || ICONS.gem).slice(0, c.colors || 5);
    let board, sel, moves, target;
    function noMatch(b) {
      for (let y = 0; y < n; y++) for (let x = 0; x < n - 2; x++) if (b[y][x] === b[y][x+1] && b[y][x] === b[y][x+2]) return false;
      for (let x = 0; x < n; x++) for (let y = 0; y < n - 2; y++) if (b[y][x] === b[y+1][x] && b[y][x] === b[y+2][x]) return false;
      return true;
    }
    function matches(b) {
      const set = new Set();
      for (let y = 0; y < n; y++) for (let x = 0; x < n - 2; x++) if (b[y][x] === b[y][x+1] && b[y][x] === b[y][x+2]) { set.add(`${x},${y}`); set.add(`${x+1},${y}`); set.add(`${x+2},${y}`); }
      for (let x = 0; x < n; x++) for (let y = 0; y < n - 2; y++) if (b[y][x] === b[y+1][x] && b[y][x] === b[y+2][x]) { set.add(`${x},${y}`); set.add(`${x},${y+1}`); set.add(`${x},${y+2}`); }
      return set;
    }
    function resolve() {
      let combo = 0;
      while (true) {
        const m = matches(board); if (!m.size) break;
        combo++; g.addScore(m.size * 10 * combo); g.beep(500 + combo * 90, 0.07);
        m.forEach(k => { const [x, y] = k.split(',').map(Number); board[y][x] = null; });
        for (let x = 0; x < n; x++) { const st = []; for (let y = n - 1; y >= 0; y--) if (board[y][x]) st.push(board[y][x]); for (let y = n - 1; y >= 0; y--) board[y][x] = st[n - 1 - y] || choice(icons); }
      }
      return combo;
    }
    g.setup = () => {
      do { board = Array.from({ length: n }, () => Array.from({ length: n }, () => choice(icons))); } while (!noMatch(board));
      sel = null; moves = c.moves || 25; target = c.target || 800; g.setScore(0);
    };
    g.onPointerDown = (x, y) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      if (!sel) { sel = { x: cx, y: cy }; return; }
      if (Math.abs(sel.x - cx) + Math.abs(sel.y - cy) !== 1) { sel = { x: cx, y: cy }; return; }
      const a = sel, b = { x: cx, y: cy };
      [board[a.y][a.x], board[b.y][b.x]] = [board[b.y][b.x], board[a.y][a.x]];
      if (resolve() === 0) { [board[a.y][a.x], board[b.y][b.x]] = [board[b.y][b.x], board[a.y][a.x]]; g.beep(170, 0.07); }
      else { moves--; if (g.score >= target) g.finish(true, `达标 ${target} 分！`); else if (moves <= 0) g.finish(false, `得分 ${g.score}/${target}`); }
      sel = null;
    };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '三消进阶', 34, 22, C.purple);
      text(ctx, `目标 ${target}   剩余 ${moves} 步`, W / 2, 56, 13, C.dim, 'center');
      board.forEach((row, y) => row.forEach((v, x) => {
        const px = ox + x * s, py = oy + y * s, isSel = sel && sel.x === x && sel.y === y;
        fillRound(ctx, px + 2, py + 2, s - 4, s - 4, 7, isSel ? '#344b7d' : '#18223b', isSel ? C.gold : C.line);
        text(ctx, v, px + s / 2, py + s / 2, s * .55);
      }));
    };
  };

  /* g-stack: 叠塔配置 */
  E['g-stack'] = (g, c) => {
    let blocks, cur, dir, count, decay, particles;
    const bh = 22, startW = c.startW || 180;
    function setupCur() {
      const top = blocks[blocks.length - 1];
      cur = { x: dir > 0 ? 20 : W - 20 - top.w, w: Math.max(30, top.w - (c.decay || 0)), y: top.y - bh };
      dir *= -1;
    }
    g.setup = () => { blocks = [{ x: (W - startW) / 2, y: H - 38, w: startW }]; dir = 1; count = 0; particles = new Particles(); setupCur(); g.setScore(0); };
    function drop() {
      const top = blocks[blocks.length - 1];
      const left = Math.max(cur.x, top.x), right = Math.min(cur.x + cur.w, top.x + top.w), ov = right - left;
      if (ov <= 4) { g.finish(false, `叠了 ${count} 层`); return; }
      if (c.bonus && Math.abs(left - top.x) < 8) g.addScore(30);
      blocks.push({ x: left, y: cur.y, w: ov }); count++; g.addScore(10); g.beep(480 + count * 25, 0.06);
      particles.burst(left + ov / 2, cur.y, C.gold, 6, 80);
      if (count >= (c.goal || 10)) { g.finish(true, `建成 ${count} 层高塔！`); return; }
      setupCur();
    }
    g.onKeyDown = (k) => { if (k === 'space') drop(); };
    g.onPointerDown = () => drop();
    g.update = (dt) => { cur.x += dir * ((c.speed || 180) + count * 10) * dt; if (cur.x < 16 || cur.x + cur.w > W - 16) dir *= -1; particles.update(dt); };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '叠塔大师', 34, 22, C.gold);
      text(ctx, `高度 ${count}/${c.goal || 10}`, W / 2, 52, 13, C.dim, 'center');
      const off = Math.max(0, count - 8) * 30; ctx.save(); ctx.translate(0, off);
      blocks.forEach((b, i) => fillRound(ctx, b.x, b.y, b.w, bh, 4, SM.COLORS[i % SM.COLORS.length], '#ffffff33'));
      fillRound(ctx, cur.x, cur.y, cur.w, bh, 4, '#ffffff55', '#fff', 2);
      ctx.restore(); particles.render(ctx);
    };
  };

  /* g-timing: 时机定格配置 */
  E['g-timing'] = (g, c) => {
    const x0 = 50, x1 = W - 50, span = x1 - x0;
    let pos, dir, zones, round, total, targetShift;
    function setupRound() {
      pos = x0; dir = 1; targetShift = 0;
      const w = c.zone || 66;
      zones = c.twoZones ? [[rand(x0 + 30, x1 - w - 30), w], [rand(x0 + 30, x1 - w - 30), w]] : [[rand(x0 + 20, x1 - w - 20), w]];
    }
    g.setup = () => { round = 0; total = 0; setupRound(); g.setScore(0); };
    function stop() {
      const pts = Math.max(0, Math.round(100 - Math.min(...zones.map(([zx, zw]) => Math.abs(pos - (zx + zw / 2)))) * 1.2));
      total += pts; g.setScore(Math.round(total / (round + 1))); g.beep(pts > 80 ? 860 : 420, 0.1, 'triangle');
      round++;
      if (round >= (c.rounds || 5)) { g.finish(total >= (c.rounds || 5) * 50, `5 轮平均 ${Math.round(total / round)} 分`); return; }
      setupRound(); g.hint(`上轮 ${pts} 分`);
    }
    g.onKeyDown = (k) => { if (k === 'space') stop(); };
    g.onPointerDown = () => stop();
    g.update = (dt) => {
      pos += dir * (c.speed || 320) * dt;
      if (c.dir === 'loop') { if (pos > x1) pos = x0; }
      else { if (pos >= x1) { pos = x1; dir = -1; } if (pos <= x0) { pos = x0; dir = 1; } }
      if (c.movingTarget) targetShift += dir * 60 * dt;
    };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '时机定格', 34, 24, C.gold);
      text(ctx, `第 ${round + 1}/${c.rounds || 5} 轮   平均 ${g.score} 分`, W / 2, 62, 13, C.dim, 'center');
      fillRound(ctx, x0, 200, span, 60, 12, '#1b2642', C.line);
      zones.forEach(([zx, zw]) => { const xx = clamp(zx + (c.movingTarget ? Math.sin(g.time * 2) * 50 : 0), x0, x1 - zw); fillRound(ctx, xx, 200, zw, 60, 8, C.gold, '#fff5cc'); });
      fillRound(ctx, pos - 5, 186, 10, 88, 4, C.accent);
      text(ctx, '空格 / 点击停止', W / 2, 330, 15, C.dim, 'center');
    };
  };
})();
