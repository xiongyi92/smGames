/* 进阶引擎（二）：12 套参数化玩法，覆盖 96 款游戏 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit,
    fillRound, text, centerText, fillBg, button, Particles } = SM;
  const E = SM.Ext;

  /* g-reaction: go / gonogo / arrow / double */
  E['g-reaction'] = (g, c) => {
    let phase, timer, startAt, results, mistakes, expected, taps;
    function next() {
      phase = 'wait'; timer = rand(0.8, (c.wait || 1.3) * 2.2);
      expected = c.mode === 'arrow' ? choice(['left', 'right', 'up', 'down']) : null;
      taps = 0;
    }
    g.setup = () => { results = []; mistakes = 0; next(); g.setScore(0); };
    function wrong(msg) { mistakes++; g.beep(140, 0.2, 'sawtooth'); g.hint(msg); }
    function act(key) {
      if (phase === 'wait') { wrong('抢跑！等信号出现'); next(); return; }
      if (phase !== 'go') return;
      const ms = Math.round(performance.now() - startAt);
      if (c.mode === 'arrow' && key !== expected) { wrong('方向按错了！'); next(); return; }
      if (c.mode === 'double') { taps++; if (taps < 2) { g.beep(520, 0.05); return; } }
      results.push(ms); g.setScore(Math.max(0, 1000 - ms)); g.beep(760, 0.09, 'triangle');
      if (results.length >= (c.rounds || 5)) {
        const avg = Math.round(results.reduce((a, b) => a + b, 0) / results.length);
        g.finish(mistakes <= 2, `${results.length} 轮平均 ${avg}ms，失误 ${mistakes} 次`);
      } else next();
    }
    g.onKeyDown = (k) => act(k);
    g.onPointerDown = (x, y) => {
      if (c.mode === 'arrow') { const dx = x - W / 2, dy = y - H / 2; act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }
      else act('tap');
    };
    g.update = (dt) => {
      timer -= dt; if (timer > 0) return;
      if (phase === 'wait') { phase = 'go'; startAt = performance.now(); g.beep(660, 0.07, 'triangle'); }
    };
    g.render = (ctx) => {
      fillBg(ctx, phase === 'go' && c.mode !== 'gonogo' ? '#083a2c' : phase === 'stop' ? '#4a1024' : '#18223c');
      centerText(ctx, '反应实验室', 36, 24, C.text);
      let label = '等待信号…', color = '#29375f';
      if (phase === 'go') {
        if (c.mode === 'gonogo') { label = Math.random() < .5 ? '' : '绿色：按！'; color = label ? C.green : C.red; if (!label) label = '红色：别按！'; }
        else if (c.mode === 'arrow') { label = { left: '←', right: '→', up: '↑', down: '↓' }[expected]; color = C.accent; }
        else { label = c.mode === 'double' ? '连按两次！' : '立刻按！'; color = C.green; }
      }
      fillRound(ctx, 80, 110, W - 160, 230, 20, color, '#ffffff55', 3);
      centerText(ctx, label, 225, 34, '#fff');
      text(ctx, `完成 ${results.length}/${c.rounds || 5}   失误 ${mistakes}   ${results.length ? '最近 ' + results[results.length - 1] + 'ms' : ''}`, W / 2, 400, 14, C.dim, 'center');
    };
  };

  /* g-simon: 序列记忆进阶（含倒序/方向/多色） */
  E['g-simon'] = (g, c) => {
    const pads = c.pads || 4, showT = c.showTime || 0.5;
    const PCOL = [C.red, C.green, C.gold, C.accent, C.purple];
    const pos = Array.from({ length: pads }, (_, i) => {
      const cols = pads <= 4 ? 2 : 3, row = Math.floor(i / cols), col = i % cols;
      const w = pads <= 4 ? 108 : 96, gap = 16;
      const totalW = cols * w + (cols - 1) * gap, totalH = Math.ceil(pads / cols) * w + (Math.ceil(pads / cols) - 1) * gap;
      return [ (W - totalW) / 2 + col * (w + gap), (H - totalH) / 2 + 12 + row * (w + gap), w ];
    });
    let seq, step, phase, timer, lit, round;
    function play() { phase = 'watch'; step = 0; lit = -1; timer = .4; seq.push(randInt(0, pads - 1)); }
    g.setup = () => { seq = []; round = 0; g.setScore(0); play(); };
    g.onPointerDown = (x, y) => {
      if (phase !== 'input') return;
      const i = pos.findIndex(([px, py, w]) => rectHit(x, y, { x: px, y: py, w, h: w }));
      if (i < 0) return;
      lit = i; timer = .16; g.beep(330 + i * 90, 0.1, 'triangle');
      const expected = c.reverse ? seq[seq.length - 1 - step] : seq[step];
      if (i !== expected) { g.finish(false, `坚持到第 ${round} 轮，得分 ${g.score}`); return; }
      step++;
      if (step === seq.length) {
        g.addScore(round * 20); round++;
        if (round >= (c.rounds || 7)) { g.finish(true, `完成全部 ${round} 轮！`); return; }
        phase = 'wait'; timer = .7;
      }
    };
    g.onKeyDown = (k) => {
      if (phase !== 'input' || c.mode !== 'arrow') return;
      const map = { left: 0, right: 1, up: 2, down: 3 };
      if (map[k] !== undefined) {
        const i = map[k]; lit = i; timer = .16;
        const expected = c.reverse ? seq[seq.length - 1 - step] : seq[step];
        if (i !== expected) { g.finish(false, `坚持到第 ${round} 轮`); return; }
        step++;
        if (step === seq.length) { g.addScore(round * 20); round++; if (round >= (c.rounds || 7)) g.finish(true, '序列全对！'); else { phase = 'wait'; timer = .7; } }
      }
    };
    g.update = (dt) => {
      timer -= dt; if (timer > 0) return;
      if (lit >= 0) lit = -1;
      if (phase === 'watch') {
        if (step < seq.length) { const idx = c.reverse ? seq[seq.length - 1 - step] : seq[step]; lit = idx; step++; timer = showT; g.beep(330 + idx * 90, showT * .7, 'triangle'); }
        else { phase = 'input'; step = 0; }
      } else if (phase === 'wait') play();
    };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, c.reverse ? '倒序复现' : c.mode === 'arrow' ? '方向序列' : '序列记忆', 34, 24, C.green);
      text(ctx, `第 ${round + 1}/${c.rounds || 7} 轮   长度 ${seq.length}   ${phase === 'watch' ? '观察中' : '请复现'}`, W / 2, 60, 13, C.dim, 'center');
      pos.forEach(([x, y, w], i) => {
        const on = lit === i;
        fillRound(ctx, x, y, w, w, 16, on ? PCOL[i % PCOL.length] : PCOL[i % PCOL.length] + '44', on ? '#fff' : PCOL[i % PCOL.length], on ? 4 : 2);
        if (c.mode === 'arrow') text(ctx, ['←','→','↑','↓'][i], x + w / 2, y + w / 2, 34, on ? '#09101e' : C.dim, 'center', '800');
      });
    };
  };

  /* g-flip: 翻牌记忆进阶（预览/限时） */
  E['g-flip'] = (g, c) => {
    const pairs = c.pairs || 8, cols = c.cols || 4, total = pairs * 2;
    const rows = Math.ceil(total / cols), s = Math.min(84, Math.floor(370 / cols)), ox = (W - cols * s) / 2, oy = 86;
    let deck, open, matched, flips, first, lockT, t0;
    g.setup = () => {
      const pool = shuffle([...SM.COLORS, ...['🍎','🚀','⭐','🎈','🐱','🌈','🍓','🦊','🎵','🌸','🧸','🎁']]).slice(0, pairs);
      deck = shuffle([...pool, ...pool]);
      open = Array(total).fill(false); matched = Array(total).fill(false);
      flips = 0; first = null; lockT = 0; t0 = g.time;
      if (c.preview) open.fill(true), lockT = c.preview;
      g.setScore(0);
    };
    g.onPointerDown = (x, y) => {
      if (lockT > 0) return;
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
      const i = cy * cols + cx; if (i >= total || open[i] || matched[i]) return;
      open[i] = true; flips++; g.beep(520, 0.04);
      if (first === null) { first = i; return; }
      const a = first; first = null;
      if (deck[a] === deck[i]) { matched[a] = matched[i] = true; g.addScore(20); g.beep(740, 0.08, 'triangle');
        if (matched.every(Boolean)) { g.setScore(Math.max(50, g.score + Math.max(0, 150 - flips))); g.finish(true, `${flips} 次翻牌全部配对`); }
      } else lockT = .7;
    };
    g.update = (dt) => { if (lockT > 0) { lockT -= dt; if (lockT <= 0 && first === null) open.fill(false); } if (c.limit && g.time - t0 > c.limit) g.finish(false, '时间到！'); };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '翻牌记忆', 34, 24, C.purple);
      text(ctx, `翻牌 ${flips}   已配对 ${matched.filter(Boolean).length / 2}/${pairs}${c.limit ? `  剩余 ${Math.max(0, c.limit - (g.time - t0)).toFixed(0)}s` : ''}`, W / 2, 60, 13, C.dim, 'center');
      deck.forEach((v, i) => {
        const x = ox + (i % cols) * s, y = oy + Math.floor(i / cols) * s, show = open[i] || matched[i];
        fillRound(ctx, x + 3, y + 3, s - 6, s - 6, 9, matched[i] ? '#1c3b36' : show ? '#2a3d6d' : '#16213b', matched[i] ? C.green : show ? C.gold : C.line);
        text(ctx, show ? (typeof v === 'string' && v.startsWith('#') ? '●' : v) : '❔', x + s / 2, y + s / 2, show ? 28 : 22, show && typeof v === 'string' && v.startsWith('#') ? v : C.text, 'center');
      });
    };
  };

  /* g-nrow: N×N 连珠对弈（含禁手与强 AI） */
  E['g-nrow'] = (g, c) => {
    const n = c.n || 7, winLen = c.win || 4, s = Math.min(46, Math.floor(370 / (n + 1)));
    const ox = (W - (n - 1) * s) / 2, oy = (H - (n - 1) * s) / 2 + 14;
    let board, done, last;
    const D = [[1,0],[0,1],[1,1],[1,-1]];
    function line(x, y, dx, dy, who) {
      let count = 1;
      for (const sgn of [-1, 1]) for (let k = 1; k < n; k++) {
        const nx = x + dx * k * sgn, ny = y + dy * k * sgn;
        if (nx < 0 || nx >= n || ny < 0 || ny >= n || board[ny][nx] !== who) break;
        count++;
      }
      return count;
    }
    function isWin(x, y, who) { return D.some(([dx, dy]) => line(x, y, dx, dy, who) >= winLen); }
    function scoreAt(x, y, who) {
      if (board[y][x]) return -1;
      let sc = 0;
      for (const [dx, dy] of D) {
        let run = 1, ends = 0;
        for (const sgn of [-1, 1]) {
          const nx = x + dx * sgn, ny = y + dy * sgn;
          if (nx >= 0 && nx < n && ny >= 0 && ny < n) {
            if (board[ny][nx] === who) { run++; for (let k = 2; k < winLen; k++) { const ax = x + dx * k * sgn, ay = y + dy * k * sgn; if (ax < 0 || ax >= n || ay < 0 || ay >= n || board[ay][ax] !== who) break; run++; } }
            else if (!board[ny][nx]) ends++;
          }
        }
        sc += run * 10 + ends * 4 + (run >= winLen ? 100000 : 0);
      }
      return sc;
    }
    function ai() {
      let best = -1, bx = -1, by = -1;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (board[y][x]) continue;
        const near = last && dist(x, y, last.x, last.y) > (c.ai === 'strong' ? 4 : 2);
        if (near && board.flat().some(v => v)) continue;
        board[y][x] = 2; const atk = scoreAt(x, y, 2); board[y][x] = 0;
        board[y][x] = 1; const def = scoreAt(x, y, 1); board[y][x] = 0;
        let val = atk * 1.05 + def + rand(0, c.ai === 'strong' ? 2 : 8);
        if (c.ai === 'strong') {
          for (let y2 = 0; y2 < n && val > 0; y2++) for (let x2 = 0; x2 < n; x2++) {
            if (board[y2][x2]) continue;
            board[y2][x2] = 1; if (isWin(x2, y2, 1)) val -= 50000; board[y2][x2] = 0;
          }
        }
        if (val > best) { best = val; bx = x; by = y; }
      }
      if (bx < 0) return;
      board[by][bx] = 2; last = { x: bx, y: by }; g.beep(340, 0.05);
      if (isWin(bx, by, 2)) { done = true; g.finish(false, 'AI 先连成线'); }
      else if (board.flat().every(Boolean)) { done = true; g.finish(true, '平局'); }
    }
    g.setup = () => { board = Array.from({ length: n }, () => Array(n).fill(0)); done = false; last = null; g.setScore(0); };
    g.onPointerDown = (x, y) => {
      if (done) return;
      const gx = Math.round((x - ox) / s), gy = Math.round((y - oy) / s);
      if (gx < 0 || gx >= n || gy < 0 || gy >= n || board[gy][gx]) return;
      if (c.forbid && gx === Math.floor(n / 2) && gy === Math.floor(n / 2)) { g.hint('中心禁手，换个位置'); return; }
      board[gy][gx] = 1; last = { x: gx, y: gy }; g.beep(560, 0.05);
      if (isWin(gx, gy, 1)) { done = true; g.setScore(200); g.finish(true, `连成 ${winLen} 子，你赢了！`); return; }
      ai();
    };
    g.render = (ctx) => {
      fillBg(ctx, '#d8b27a'); centerText(ctx, `${winLen} 子连珠 · 你 vs AI`, 34, 22, '#3b2a10');
      ctx.strokeStyle = '#6b4f2a'; ctx.lineWidth = 1;
      for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(ox, oy + i * s); ctx.lineTo(ox + (n - 1) * s, oy + i * s); ctx.stroke(); ctx.beginPath(); ctx.moveTo(ox + i * s, oy); ctx.lineTo(ox + i * s, oy + (n - 1) * s); ctx.stroke(); }
      if (c.forbid) { ctx.strokeStyle = C.red; ctx.beginPath(); ctx.arc(ox + Math.floor(n/2)*s, oy + Math.floor(n/2)*s, 8, 0, 7); ctx.stroke(); }
      board.forEach((r, y) => r.forEach((v, x) => { if (!v) return; const cx = ox + x * s, cy = oy + y * s;
        ctx.fillStyle = v === 1 ? '#111' : '#fff'; ctx.beginPath(); ctx.arc(cx, cy, s * .36, 0, 7); ctx.fill();
        if (last && last.x === x && last.y === y) { ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke(); } }));
    };
  };

  /* g-quiz: 题库问答 */
  E['g-quiz'] = (g, c) => {
    const B = {
      math: () => { const op = choice(['+','-','×']); let a, b, ans; if (op === '+') { a = randInt(5, 60); b = randInt(5, 60); ans = a + b; } else if (op === '-') { a = randInt(20, 90); b = randInt(2, a); ans = a - b; } else { a = randInt(2, 12); b = randInt(2, 9); ans = a * b; } return { q: `${a} ${op} ${b} = ?`, a: String(ans), opts: SM.Kids.numChoices(ans) }; },
      logic: () => { const t = randInt(0, 2); let s, ans; if (t === 0) { const a = randInt(2, 9), d = randInt(2, 7); s = [0,1,2,3].map(i => a + i * d); ans = a + 4 * d; } else if (t === 1) { const a = randInt(1, 5), r = 2; s = [0,1,2,3].map(i => a * r ** i); ans = a * r ** 4; } else { const a = randInt(1, 6), b = randInt(1, 6); s = [a, b, a+b, a+2*b]; ans = a + 3 * b; } return { q: `${s.join(', ')}, ?`, a: String(ans), opts: SM.Kids.numChoices(ans) }; },
      science: () => choice([
        { q: '水的化学式是？', a: 'H₂O', opts: ['H₂O','CO₂','O₂','NaCl'] },
        { q: '地球围绕什么公转？', a: '太阳', opts: ['太阳','月亮','火星','木星'] },
        { q: '人体最大的器官是？', a: '皮肤', opts: ['皮肤','心脏','肝脏','肺'] },
        { q: '光的三原色不包括？', a: '黄色', opts: ['红色','绿色','蓝色','黄色'] },
        { q: '声音在哪种介质中传播最快？', a: '固体', opts: ['固体','液体','气体','真空'] },
        { q: '一年有多少天（平年）？', a: '365', opts: ['360','365','366','370'] },
      ]),
      life: () => choice([
        { q: '熊猫主要吃什么？', a: '竹子', opts: ['竹子','鱼','肉','树叶'] },
        { q: '蜜蜂采蜜酿造什么？', a: '蜂蜜', opts: ['蜂蜜','牛奶','果汁','盐'] },
        { q: '一天有几小时？', a: '24', opts: ['12','20','24','36'] },
        { q: '下列哪种是蔬菜？', a: '胡萝卜', opts: ['胡萝卜','苹果','香蕉','草莓'] },
        { q: '交通灯红灯表示？', a: '停止', opts: ['停止','通行','慢行','掉头'] },
        { q: '冬天穿什么更保暖？', a: '羽绒服', opts: ['羽绒服','短袖','泳衣','凉鞋'] },
      ]),
    };
    let q, doneCnt, correct, streak, t0;
    function ask() { q = (B[c.bank] || B.math)(); }
    g.setup = () => { doneCnt = 0; correct = 0; streak = 0; t0 = g.time; ask(); g.setScore(0); };
    function answer(i) {
      if (q.opts[i] === q.a) { correct++; streak++; g.addScore(20 + Math.min(streak, 5) * 5); SM.Kids.feedback(g, true, '回答正确！', streak); }
      else { streak = 0; SM.Kids.feedback(g, false, '正确答案：' + q.a); }
      doneCnt++;
      if (doneCnt >= (c.count || 10)) { g.finish(correct >= (c.count || 10) / 2, `答对 ${correct}/${doneCnt} 题`); return; }
      ask();
    }
    g.onKeyDown = (k) => { if ('1234'.includes(k)) answer(Number(k) - 1); };
    g.onPointerDown = (x, y) => { q.opts.forEach((_, i) => { if (rectHit(x, y, { x: 70 + (i % 2) * 250, y: 260 + Math.floor(i / 2) * 80, w: 230, h: 64 })) answer(i); }); };
    g.update = () => { if (c.limit && g.time - t0 > c.limit) g.finish(correct >= 3, `时间到，答对 ${correct} 题`); };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '百科问答', 34, 24, C.accent);
      text(ctx, `第 ${doneCnt + 1} 题   答对 ${correct}   连对 ${streak}${c.limit ? `   剩余 ${Math.max(0, c.limit - (g.time - t0)).toFixed(0)}s` : ''}`, W / 2, 60, 13, C.dim, 'center');
      fillRound(ctx, 50, 110, W - 100, 110, 16, '#131d36', C.line);
      centerText(ctx, q.q, 165, 30, C.gold);
      q.opts.forEach((v, i) => button(ctx, 70 + (i % 2) * 250, 260 + Math.floor(i / 2) * 80, 230, 64, `${i + 1}. ${v}`, { color: C.accent }));
    };
  };

  /* g-runner: 可配置重力/跳跃/速度 */
  E['g-runner'] = (g, c) => {
    const ground = 388, gravity = c.gravity || 1200, jump = c.jump || 430, maxJumps = c.jumps || (c.double ? 2 : 1);
    let px, py, vy, jumps, obstacles, gems, distRun, speed, spawnT, lives, portals, particles;
    g.setup = () => { px = 110; py = ground; vy = 0; jumps = 0; obstacles = []; gems = []; portals = []; distRun = 0; speed = 250; spawnT = 1; lives = 3; particles = new Particles(); g.setScore(0); };
    function hop() { if (jumps < maxJumps) { vy = -jump; jumps++; g.beep(480 + jumps * 80, 0.06, 'triangle'); } }
    g.onKeyDown = (k) => { if (k === 'space' || k === 'up') hop(); };
    g.onPointerDown = () => hop();
    g.update = (dt) => {
      speed += 4 * dt; distRun += speed * dt; g.setScore(Math.floor(distRun / 10));
      vy += gravity * dt; py += vy * dt;
      if (py >= ground) { py = ground; vy = 0; jumps = 0; }
      spawnT -= dt;
      if (spawnT <= 0) {
        obstacles.push({ x: W + 20, y: ground - randInt(26, 54), w: randInt(18, 32), h: 54 });
        if (Math.random() < .75) gems.push({ x: W + 90, y: ground - randInt(55, 140), r: 8 });
        if (c.portals && Math.random() < .2) portals.push({ x: W + 140, y: ground - 60, r: 20 });
        spawnT = Math.max(.65, 1.35 - distRun * .0006);
      }
      for (let i = obstacles.length - 1; i >= 0; i--) { const o = obstacles[i]; o.x -= speed * dt;
        if (rectHit(px, py - 28, { x: o.x + 3, y: o.y + 3, w: o.w - 6, h: 60 })) { obstacles.splice(i, 1); lives--; particles.burst(px, py - 15, C.red, 12); g.beep(140, 0.2, 'sawtooth'); if (lives <= 0) g.finish(false, `跑了 ${Math.floor(distRun / 10)}m`); }
        else if (o.x + o.w < 0) obstacles.splice(i, 1);
      }
      for (let i = gems.length - 1; i >= 0; i--) { const m = gems[i]; m.x -= speed * dt; if (dist(px, py - 15, m.x, m.y) < 20) { gems.splice(i, 1); g.addScore(50); g.beep(880, 0.06, 'triangle'); particles.burst(m.x, m.y, C.gold, 8, 90); } else if (m.x < -20) gems.splice(i, 1); }
      for (let i = portals.length - 1; i >= 0; i--) { const p = portals[i]; p.x -= speed * dt; if (dist(px, py - 15, p.x, p.y) < p.r + 12) { portals.splice(i, 1); g.addScore(100); g.beep(980, 0.12); g.hint('穿越传送门 +100'); } else if (p.x < -30) portals.splice(i, 1); }
      particles.update(dt);
      if (c.distance && distRun / 10 >= c.distance) g.finish(true, `完成 ${c.distance}m 跑酷！`);
    };
    g.render = (ctx) => {
      fillBg(ctx); ctx.strokeStyle = C.line; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(W, ground); ctx.stroke();
      obstacles.forEach(o => fillRound(ctx, o.x, o.y, o.w, 62, 4, C.red));
      gems.forEach(m => { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(m.x, m.y, 8, 0, 7); ctx.fill(); });
      portals.forEach(p => { ctx.strokeStyle = C.purple; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke(); });
      fillRound(ctx, px - 12, py - 28, 24, 28, 6, C.accent);
      particles.render(ctx); text(ctx, `♥ ${lives}   距离 ${Math.floor(distRun / 10)}m${c.distance ? '/' + c.distance : ''}`, 12, 18, 13, C.dim);
    };
  };

  /* g-aim: 弹弓/风力/移动靶/高尔夫 */
  E['g-aim'] = (g, c) => {
    const start = { x: 90, y: 370 };
    let ball, dragging, shots, targets, hole, obstacles, wind, particles, msg;
    g.setup = () => {
      ball = { x: start.x, y: start.y, vx: 0, vy: 0, flying: false }; dragging = false; shots = c.shots || 5;
      wind = c.wind || 0; particles = new Particles(); msg = '拖拽瞄准松开'; g.setScore(0);
      if (c.mode === 'golf') {
        hole = { x: 540, y: 110, r: 15 };
        obstacles = [{ x: 230, y: 220, w: 22, h: 170 }, { x: 390, y: 90, w: 22, h: 180 }];
        targets = [];
      } else {
        hole = null; obstacles = [];
        targets = Array.from({ length: 3 }, (_, i) => ({ x: 360 + i * 85, y: 130 + (i % 2) * 90, r: 24, alive: true, base: 130 + (i % 2) * 90, t: i }));
      }
    };
    g.onPointerDown = (x, y) => { if (!ball.flying && shots > 0) { dragging = true; ball.x = clamp(x, 30, start.x + 30); ball.y = clamp(y, 220, 440); } };
    g.onPointerMove = (x, y) => { if (dragging) { ball.x = clamp(x, 30, start.x + 30); ball.y = clamp(y, 220, 440); } };
    g.onPointerUp = () => {
      if (!dragging) return; dragging = false;
      const dx = start.x - ball.x, dy = start.y - ball.y, len = Math.hypot(dx, dy);
      if (len < 10) { ball.x = start.x; ball.y = start.y; return; }
      const p = Math.min(720, len * 5); ball.vx = dx / len * p; ball.vy = dy / len * p; ball.flying = true; shots--;
      g.beep(420, 0.07);
    };
    g.update = (dt) => {
      if (c.moving) targets.forEach(t => { t.t += dt * 1.6; t.x = clamp(t.base + Math.sin(t.t) * 70 + 170, 300, W - 60); });
      if (ball.flying) {
        ball.vx += wind * dt; ball.vy += (c.mode === 'golf' ? 0 : 520) * dt;
        if (c.mode === 'golf') { ball.vx *= Math.pow(.2, dt); ball.vy *= Math.pow(.2, dt); }
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        if (ball.x < 8 || ball.x > W - 8) { ball.vx *= -.7; ball.x = clamp(ball.x, 8, W - 8); }
        if (ball.y < 8 || ball.y > H - 8) { ball.vy *= -.7; ball.y = clamp(ball.y, 8, H - 8); }
        if (c.mode === 'golf') {
          obstacles.forEach(o => { if (rectHit(ball.x, ball.y, { x: o.x - 8, y: o.y - 8, w: o.w + 16, h: o.h + 16 })) { ball.vx *= -.7; ball.vy *= -.7; ball.x -= ball.vx * dt * 3; } });
          if (dist(ball.x, ball.y, hole.x, hole.y) < hole.r && Math.hypot(ball.vx, ball.vy) < 240) { g.setScore(Math.max(80, 400 - (c.shots - shots) * 40)); g.finish(true, '一杆入洞！'); return; }
        } else targets.forEach(t => { if (t.alive && dist(ball.x, ball.y, t.x, t.y) < t.r + 8) { t.alive = false; g.addScore(100); g.beep(780, 0.12, 'triangle'); particles.burst(t.x, t.y, C.gold, 14, 140); msg = '命中目标！'; } });
        if ((c.mode === 'golf' && Math.hypot(ball.vx, ball.vy) < 6) || ball.x > W + 20 || ball.y > H + 20 || ball.y < -20) {
          ball.flying = false; ball.x = start.x; ball.y = start.y;
          if (targets.length && targets.every(t => !t.alive)) { g.finish(true, '全部目标击破！'); return; }
          if (shots <= 0) g.finish(g.score >= 100, `得分 ${g.score}`);
        }
      }
      particles.update(dt);
    };
    g.render = (ctx) => {
      fillBg(ctx, c.mode === 'golf' ? '#12452e' : '#0b1020');
      centerText(ctx, '弹道实验室', 34, 22, C.gold);
      text(ctx, `剩余 ${shots} 发${wind ? '  风力 → ' + wind : ''}   ${msg}`, W / 2, 52, 13, C.dim, 'center');
      if (c.mode === 'golf') {
        obstacles.forEach(o => fillRound(ctx, o.x, o.y, o.w, o.h, 5, '#7a5a3a'));
        ctx.fillStyle = '#06180f'; ctx.beginPath(); ctx.arc(hole.x, hole.y, hole.r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke();
      } else targets.filter(t => t.alive).forEach(t => { ctx.fillStyle = C.red; ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); });
      ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(start.x, start.y); ctx.lineTo(start.x - 10, start.y - 55); ctx.moveTo(start.x, start.y); ctx.lineTo(start.x + 10, start.y - 55); ctx.stroke();
      ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, 7); ctx.fill();
      particles.render(ctx);
    };
  };

  /* g-sort: 数字/字母/重量排序 */
  E['g-sort'] = (g, c) => {
    let items, expected, mistakes, t0;
    function make() {
      const n = c.count || 6;
      let arr;
      if (c.bank === 'alpha') arr = shuffle('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')).slice(0, n);
      else if (c.bank === 'weight') arr = shuffle([['🪶',1],['🍎',3],['🍉',8],['📚',6],['🐘',90],['🚗',70],['💍',2],['🪨',20],['🐦',2],['🧱',15],['🐄',60],['🍌',2]]).slice(0, n);
      else arr = shuffle(Array.from({ length: n }, (_, i) => randInt(1, 99)));
      arr.sort((a, b) => (c.bank === 'weight' ? a[1] - b[1] : String(a).localeCompare(String(b), 'en')));
      if (c.order === 'desc') arr.reverse();
      return arr;
    }
    g.setup = () => { items = make(); expected = 0; mistakes = 0; t0 = g.time; g.setScore(0); g.hint(c.order === 'desc' ? '按从大到小依次点击' : '按从小到大依次点击'); };
    g.onPointerDown = (x, y) => {
      const n = items.length, gap = 12, bw = Math.min(92, (W - 60 - (n - 1) * gap) / n);
      const startX = (W - (n * bw + (n - 1) * gap)) / 2;
      for (let i = 0; i < n; i++) {
        if (!rectHit(x, y, { x: startX + i * (bw + gap), y: 190, w: bw, h: 100 })) continue;
        const item = items[i], val = c.bank === 'weight' ? item[1] : String(item);
        const exp = items[expected], expVal = c.bank === 'weight' ? exp[1] : String(exp);
        if (val === expVal) {
          items[i] = null; expected++; g.addScore(15); g.beep(560 + expected * 40, 0.05, 'triangle');
          if (expected === n) { g.setScore(Math.max(50, g.score + Math.max(0, 100 - Math.floor(g.time - t0) * 3 - mistakes * 15))); g.finish(true, `${mistakes} 次失误完成排序`); }
        } else { mistakes++; g.beep(160, 0.1, 'sawtooth'); g.hint('顺序不对，再看看'); }
        return;
      }
    };
    g.update = () => { if (c.limit && g.time - t0 > c.limit) g.finish(false, '时间到！'); };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '排序挑战', 36, 24, C.orange);
      text(ctx, `${c.order === 'desc' ? '从大到小' : '从小到大'}   进度 ${expected}/${(c.count || 6)}${c.limit ? `  剩余 ${Math.max(0, c.limit - (g.time - t0)).toFixed(0)}s` : ''}`, W / 2, 64, 13, C.dim, 'center');
      const n = items.length, gap = 12, bw = Math.min(92, (W - 60 - (n - 1) * gap) / n), startX = (W - (n * bw + (n - 1) * gap)) / 2;
      items.forEach((it, i) => {
        const x = startX + i * (bw + gap);
        fillRound(ctx, x, 190, bw, 100, 10, it ? '#1e2c4c' : '#14203a', it ? C.accent : C.line);
        if (it) text(ctx, c.bank === 'weight' ? `${it[0]}\n${it[1]}kg` : String(it), x + bw / 2, 240, c.bank === 'weight' ? 18 : 26, '#fff', 'center', '800');
      });
    };
  };

  /* g-path: 网格星星巡游 */
  E['g-path'] = (g, c) => {
    const n = c.size || 5, s = Math.min(70, Math.floor(390 / n)), ox = (W - n * s) / 2, oy = 70;
    let stars, walls, pos, visited, steps, retries, done;
    function setupLevel() {
      pos = { x: 0, y: n - 1 }; visited = new Set([`${pos.x},${pos.y}`]); steps = 0; done = false;
      walls = new Set();
      for (let i = 0; i < (c.walls || 0); i++) {
        const w = { x: randInt(1, n - 1), y: randInt(0, n - 2) };
        if (!(w.x === n - 1 && w.y === 0)) walls.add(`${w.x},${w.y}`);
      }
      const cells = []; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const k = `${x},${y}`; if (!walls.has(k) && k !== `${pos.x},${pos.y}` && !(x === n - 1 && y === 0)) cells.push({ x, y });
      }
      stars = shuffle(cells).slice(0, Math.min(c.stars || 4, cells.length));
    }
    g.setup = () => { retries = c.retries || 0; g.setScore(0); setupLevel(); g.hint('方向键移动，收集所有星星后到达右上角终点'); };
    g.onKeyDown = (k) => {
      if (done) return;
      const m = { left: [-1,0], right: [1,0], up: [0,-1], down: [0,1] }; if (!m[k]) return;
      const nx = pos.x + m[k][0], ny = pos.y + m[k][1], key = `${nx},${ny}`;
      if (nx < 0 || nx >= n || ny < 0 || ny >= n || walls.has(key) || visited.has(key)) return;
      pos = { x: nx, y: ny }; visited.add(key); steps++; g.beep(480 + steps * 20, 0.04, 'triangle');
      stars = stars.filter(st => !(st.x === nx && st.y === ny)); g.addScore(10);
      if (c.maxSteps && steps > c.maxSteps) { fail(); return; }
      if (!stars.length && nx === n - 1 && ny === 0) {
        done = true; g.addScore(100); g.finish(true, `${steps} 步完成巡游！`);
      }
    };
    function fail() {
      if (retries > 0) { retries--; g.hint(`路线失败，剩余 ${retries} 次机会`); setupLevel(); }
      else g.finish(false, `得分 ${g.score}`);
    }
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '星星巡游', 34, 22, C.gold);
      text(ctx, `剩余星星 ${stars.length}   步数 ${steps}${c.maxSteps ? '/' + c.maxSteps : ''}   机会 ${retries + 1}`, W / 2, 50, 13, C.dim, 'center');
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const X = ox + x * s, Y = oy + y * s, k = `${x},${y}`;
        fillRound(ctx, X + 2, Y + 2, s - 4, s - 4, 6, walls.has(k) ? '#4a5570' : visited.has(k) ? '#1e3a5f' : '#16213b', C.line);
        if (x === n - 1 && y === 0) text(ctx, '🚩', X + s / 2, Y + s / 2, s * .45);
      }
      stars.forEach(st => text(ctx, '⭐', ox + st.x * s + s / 2, oy + st.y * s + s / 2, s * .45));
      text(ctx, '🧑', ox + pos.x * s + s / 2, oy + pos.y * s + s / 2, s * .48);
    };
  };

  /* g-rhythm: 下落式节奏 */
  E['g-rhythm'] = (g, c) => {
    const lanes = c.lanes || 3, lw = Math.min(110, 400 / lanes), ox = (W - lanes * lw) / 2;
    const hitY = 400, speed = 190;
    let notes, beats, hitCnt, perfect, miss;
    function make() {
      const arr = [];
      for (let i = 0; i < (c.beats || 12); i++) {
        const lane = randInt(0, lanes - 1);
        arr.push({ lane, t: 1.2 + i * (60 / (c.bpm || 100)), hit: false, missed: false });
      }
      return arr;
    }
    g.setup = () => { notes = make(); hitCnt = 0; perfect = 0; miss = 0; g.setScore(0); g.hint('音符落到判定线时按对应数字键或点击轨道'); };
    g.onKeyDown = (k) => { if ('1234'.includes(k)) judge(Number(k) - 1); };
    g.onPointerDown = (x, y) => { const lane = Math.floor((x - ox) / lw); if (lane >= 0 && lane < lanes) judge(lane); };
    function judge(lane) {
      const note = notes.filter(n => !n.hit && !n.missed && n.lane === lane).sort((a, b) => a.t - b.t)[0];
      if (!note) return;
      const diff = Math.abs(g.time - note.t);
      if (diff < .16) { note.hit = true; hitCnt++; const pts = diff < .07 ? 30 : 15; if (diff < .07) perfect++; g.addScore(pts); g.beep(660 + lane * 80, 0.07, 'triangle'); }
      else if (diff < .35) { note.missed = true; miss++; g.beep(160, 0.08); }
    }
    g.update = () => {
      notes.forEach(n => { if (!n.hit && !n.missed && g.time - n.t > .3) { n.missed = true; miss++; } });
      if (notes.every(n => n.hit || n.missed)) g.finish(hitCnt >= notes.length * .6, `命中 ${hitCnt}/${notes.length}，完美 ${perfect}`);
    };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '节奏点拍', 34, 22, C.pink);
      text(ctx, `命中 ${hitCnt}   完美 ${perfect}   漏拍 ${miss}`, W / 2, 50, 13, C.dim, 'center');
      for (let i = 0; i < lanes; i++) {
        fillRound(ctx, ox + i * lw + 4, 70, lw - 8, H - 100, 8, '#141d36', C.line);
        text(ctx, String(i + 1), ox + i * lw + lw / 2, 440, 16, C.dim, 'center');
      }
      ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ox, hitY); ctx.lineTo(ox + lanes * lw, hitY); ctx.stroke();
      notes.forEach(n => {
        if (n.hit || n.missed) return;
        const y = hitY - (n.t - g.time) * speed;
        if (y > 60 && y < H) fillRound(ctx, ox + n.lane * lw + 12, y - 14, lw - 24, 28, 8, SM.COLORS[n.lane % SM.COLORS.length]);
      });
      centerText(ctx, '♪', 250, 26, C.pink);
    };
  };

  /* g-stroop: 颜色/大小/方向/奇偶干扰 */
  E['g-stroop'] = (g, c) => {
    const NAMES = ['红','绿','蓝','黄'], COL = [C.red, C.green, C.accent, C.gold];
    let word, color, sizeMode, dirWord, dirIcon, num, correct, t0;
    function ask() {
      word = randInt(0, 3); color = randInt(0, 3); sizeMode = randInt(0, 1);
      dirWord = choice(['上','下','左','右']); dirIcon = choice(['↑','↓','←','→']); num = randInt(1, 99);
    }
    g.setup = () => { correct = 0; t0 = g.time; ask(); g.setScore(0); };
    function answer(i) {
      let ok = true;
      if (c.mode === 'color') ok = i === color;
      else if (c.mode === 'size') ok = i === sizeMode;
      else if (c.mode === 'direction') ok = ['上','下','左','右'][i] === dirIcon.replace('↑','上').replace('↓','下').replace('←','左').replace('→','右');
      else ok = (i === 0) === (num % 2 === 1);
      if (ok) { correct++; g.addScore(20); SM.Kids.feedback(g, true, '', correct); } else SM.Kids.feedback(g, false);
      ask();
      if (c.limit && g.time - t0 > c.limit) g.finish(correct >= 5, `答对 ${correct} 题`);
      else if (c.count && correct + 1 >= c.count && ok) g.finish(true, `完成 ${c.count} 题`);
    }
    g.onKeyDown = (k) => { if ('1234'.includes(k)) answer(Number(k) - 1); };
    g.onPointerDown = (x, y) => {
      for (let i = 0; i < 4; i++) if (rectHit(x, y, { x: 70 + i * 130, y: 320, w: 110, h: 70 })) { answer(i); return; }
    };
    g.update = () => { if (c.limit && g.time - t0 > c.limit) g.finish(correct >= 5, `时间到，答对 ${correct} 题`); };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '干扰判断', 34, 24, C.pink);
      text(ctx, `答对 ${correct}${c.limit ? `   剩余 ${Math.max(0, c.limit - (g.time - t0)).toFixed(0)}s` : ''}`, W / 2, 58, 13, C.dim, 'center');
      fillRound(ctx, 130, 110, 380, 160, 16, '#131d36', C.line);
      if (c.mode === 'color') centerText(ctx, NAMES[word], 190, 82, COL[color]);
      else if (c.mode === 'size') centerText(ctx, sizeMode ? ' BIG ' : 'big', 190, sizeMode ? 78 : 34, C.gold);
      else if (c.mode === 'direction') centerText(ctx, dirWord, 190, 70, C.accent);
      else centerText(ctx, String(num), 190, 70, C.gold);
      const labels = c.mode === 'color' ? NAMES : c.mode === 'size' ? ['小号','大号','—','—'] : c.mode === 'direction' ? ['上','下','左','右'] : ['奇数','偶数','—','—'];
      labels.forEach((v, i) => button(ctx, 70 + i * 130, 320, 110, 70, v, { color: c.mode === 'color' ? COL[i] : C.accent, size: 17, active: v !== '—' }));
    };
  };

  /* g-word: 英文重组/填字/成语/分类 */
  E['g-word'] = (g, c) => {
    const POOLS = {
      en: ['apple','banana','orange','pencil','window','garden','planet','rocket','flower','school','tiger','panda','music','water','happy'],
      idiom: SM.Kids.IDIOMS,
      cn: ['苹果','香蕉','老虎','熊猫','汽车','飞机','钢琴','足球','医生','老师','小猫','小狗'],
    };
    let q, input, doneCnt, correct, t0;
    function ask() {
      const pool = POOLS[c.bank] || POOLS.en;
      const word = choice(pool);
      let prompt;
      if (c.mode === 'anagram') { input = shuffle(word.split('')); prompt = `重组字母：${input.join(' ')}`; }
      else if (c.mode === 'missing') { const i = randInt(0, word.length - 1); input = word.split(''); const blank = input[i]; input[i] = '_'; prompt = `补全：${input.join(' ')}`; input = [blank]; }
      else { prompt = `选出不属于同类的词：${word} 是？`; input = []; }
      q = { word, prompt, letters: c.mode === 'anagram' ? shuffle(word.split('')) : c.mode === 'category' ? shuffle([word, ...shuffle(pool.filter(w => w !== word)).slice(0, 5)]) : shuffle([...word.replaceAll('_', ''), ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')]).slice(0, 8) };
    }
    g.setup = () => { doneCnt = 0; correct = 0; t0 = g.time; ask(); g.setScore(0); };
    function answer(txt) {
      let ok = false;
      if (c.mode === 'category') ok = txt !== q.word;
      else if (c.mode === 'missing') ok = txt === input[0];
      else ok = txt === q.word;
      if (ok) { correct++; g.addScore(25); SM.Kids.feedback(g, true, '正确！', correct); } else { SM.Kids.feedback(g, false, '正确答案：' + q.word); }
      doneCnt++;
      if (doneCnt >= (c.count || 8)) g.finish(correct >= 3, `答对 ${correct}/${doneCnt} 题`);
      ask();
    }
    g.onKeyDown = (k) => { if (/^[a-z\u4e00-\u9fa5]$/.test(k)) answer(k); };
    g.onPointerDown = (x, y) => {
      const n = q.letters.length, gap = 8, bw = Math.min(66, (W - 60 - (n - 1) * gap) / n), sx = (W - (n * bw + (n - 1) * gap)) / 2;
      for (let i = 0; i < n; i++) if (rectHit(x, y, { x: sx + i * (bw + gap), y: 280, w: bw, h: 64 })) { answer(q.letters[i]); return; }
    };
    g.update = () => { if (c.limit && g.time - t0 > c.limit) g.finish(correct >= 3, `时间到，答对 ${correct} 题`); };
    g.render = (ctx) => {
      fillBg(ctx); centerText(ctx, '文字迷宫', 34, 24, C.accent);
      text(ctx, `第 ${doneCnt + 1} 题   答对 ${correct}${c.limit ? `   剩余 ${Math.max(0, c.limit - (g.time - t0)).toFixed(0)}s` : ''}`, W / 2, 58, 13, C.dim, 'center');
      fillRound(ctx, 40, 110, W - 80, 110, 16, '#131d36', C.line);
      centerText(ctx, q.prompt, 165, 28, C.gold);
      const n = q.letters.length, gap = 8, bw = Math.min(66, (W - 60 - (n - 1) * gap) / n), sx = (W - (n * bw + (n - 1) * gap)) / 2;
      q.letters.forEach((v, i) => button(ctx, sx + i * (bw + gap), 280, bw, 64, v, { color: C.accent, size: c.bank === 'en' ? 20 : 24 }));
    };
  };
})();
