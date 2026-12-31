/* 记忆脑力：10 款 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, fillRound, text, centerText, fillBg, button, Particles } = SM;

  /* 21. 翻牌记忆 */
  SM.register('memoryflip', (g) => {
    const ICONS = ['🍎', '🚀', '🎈', '⭐', '🎵', '🌸', '🦊', '🍩'];
    const cols = 4, rows = 4, s = 76, ox = (W - cols * s) / 2, oy = 84;
    let deck, open, matched, flips, first, lockT;
    g.setup = () => {
      deck = shuffle([...ICONS, ...ICONS]); open = Array(16).fill(false);
      matched = Array(16).fill(false); flips = 0; first = null; lockT = 0;
      g.setScore(0); g.hint('翻开两张相同图案即可配对消除');
    };
    g.onPointerDown = (x, y) => {
      if (lockT > 0) return;
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
      const i = cy * cols + cx;
      if (open[i] || matched[i]) return;
      open[i] = true; flips++; g.beep(520, 0.04, 'triangle');
      if (first === null) { first = i; return; }
      const a = first; first = null;
      if (deck[a] === deck[i]) {
        matched[a] = matched[i] = true; g.addScore(20); g.beep(740, 0.1, 'triangle');
        if (matched.every(Boolean)) g.finish(true, `${flips} 次翻牌完成全部配对！`);
      } else { lockT = 0.75; g.beep(200, 0.08); }
    };
    g.update = (dt) => {
      if (lockT > 0) { lockT -= dt; if (lockT <= 0) open.fill(false); }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '翻牌记忆', 36, 26, C.purple);
      text(ctx, `翻牌 ${flips} 次   已配对 ${matched.filter(Boolean).length / 2}/8`, W / 2, 64, 13, C.dim, 'center');
      deck.forEach((v, i) => {
        const x = ox + (i % cols) * s, y = oy + Math.floor(i / cols) * s;
        const shown = open[i] || matched[i];
        fillRound(ctx, x + 4, y + 4, s - 8, s - 8, 10,
          matched[i] ? '#1c3b36' : shown ? '#2a3d6d' : '#16213b', matched[i] ? C.green : shown ? C.gold : C.line);
        text(ctx, shown ? v : '❔', x + s / 2, y + s / 2, shown ? 30 : 24);
      });
    };
  });

  /* 22. 西蒙说 */
  SM.register('simon', (g) => {
    const PAD = [C.red, C.green, C.gold, C.accent];
    const pos = [[205, 125], [355, 125], [205, 275], [355, 275]];
    let seq, step, phase, timer, lit, round;
    function playSeq() {
      phase = 'watch'; step = 0; lit = -1; timer = 0.45;
      g.hint('仔细看亮灯顺序…');
    }
    g.setup = () => {
      seq = []; round = 0; g.setScore(0);
      nextRound();
    };
    function nextRound() {
      round++; seq.push(randInt(0, 3)); playSeq();
    }
    g.onPointerDown = (x, y) => {
      if (phase !== 'input') return;
      const idx = pos.findIndex(([px, py]) => rectHit(x, y, { x: px, y: py, w: 100, h: 100 }));
      if (idx < 0) return;
      lit = idx; timer = 0.18;
      g.beep(330 + idx * 110, 0.12, 'triangle');
      if (idx !== seq[step]) {
        g.beep(120, 0.3, 'sawtooth');
        g.finish(false, `坚持到第 ${round} 轮，得分 ${g.score}`); return;
      }
      step++;
      if (step === seq.length) {
        g.addScore(round * 20); g.beep(880, 0.15, 'triangle');
        if (round >= 8) { g.finish(true, '完成全部 8 轮，记忆力超群！'); return; }
        phase = 'wait'; timer = 0.8; g.hint('正确！准备下一轮…');
      }
    };
    g.update = (dt) => {
      timer -= dt;
      if (timer > 0) return;
      if (lit >= 0) lit = -1;
      if (phase === 'watch') {
        if (step < seq.length) { lit = seq[step]; step++; timer = 0.5; g.beep(330 + lit * 110, 0.18, 'triangle'); }
        else { phase = 'input'; step = 0; g.hint('轮到你了，按顺序点击！'); }
      } else if (phase === 'wait') nextRound();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '西蒙说', 36, 26, C.green);
      text(ctx, `第 ${round}/8 轮   ${phase === 'watch' ? '观察中' : '请复现'}`, W / 2, 66, 14, C.dim, 'center');
      pos.forEach(([x, y], i) => {
        const isLit = lit === i;
        fillRound(ctx, x, y, 100, 100, 16, isLit ? PAD[i] : PAD[i] + '44', isLit ? '#fff' : PAD[i], isLit ? 4 : 2);
        if (isLit) { ctx.fillStyle = '#ffffff55'; fillRound(ctx, x + 12, y + 12, 76, 76, 10, '#ffffff33'); }
      });
      centerText(ctx, phase === 'watch' ? '记住顺序' : '轮到你', 262, 16, C.dim);
    };
  });

  /* 23. 顺序复现 */
  SM.register('sequence', (g) => {
    const n = 3, s = 76, ox = (W - n * s) / 2, oy = 105;
    let seq, inputIdx, phase, timer, lit, round, lives;
    function startRound() {
      phase = 'watch'; inputIdx = 0; lit = -1; timer = 0.35;
      const count = Math.min(2 + round, 8);
      seq = [];
      while (seq.length < count) { const c = randInt(0, 8); if (!seq.includes(c)) seq.push(c); }
      g.hint('记住亮起的方块顺序…');
    }
    g.setup = () => { round = 0; lives = 3; g.setScore(0); startRound(); };
    g.onPointerDown = (x, y) => {
      if (phase !== 'input') return;
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      const idx = cy * n + cx;
      lit = idx; timer = 0.15;
      if (idx !== seq[inputIdx]) {
        lives--; g.beep(130, 0.22, 'sawtooth');
        if (lives <= 0) { g.finish(false, `到达第 ${round + 1} 轮，得分 ${g.score}`); return; }
        g.hint('顺序错了！剩余机会 ' + lives + '，重播本轮'); startRound(); return;
      }
      g.beep(500 + inputIdx * 60, 0.06, 'triangle'); inputIdx++;
      if (inputIdx === seq.length) {
        g.addScore(seq.length * 20); round++;
        if (round >= 6) { g.finish(true, '完成全部 6 轮！'); return; }
        phase = 'wait'; timer = 0.7; g.hint('正确！下一轮马上开始');
      }
    };
    g.update = (dt) => {
      timer -= dt;
      if (timer > 0) return;
      if (lit >= 0) lit = -1;
      if (phase === 'watch') {
        if (inputIdx < seq.length) { lit = seq[inputIdx]; inputIdx++; timer = 0.45; g.beep(400 + lit * 40, 0.15, 'triangle'); }
        else { phase = 'input'; inputIdx = 0; g.hint('按顺序点回刚才的方块'); }
      } else if (phase === 'wait') startRound();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '顺序复现', 36, 26, C.accent);
      text(ctx, `第 ${round + 1}/6 轮   长度 ${seq.length}   ♥ ${lives}   ${phase === 'watch' ? '观察中' : '请复现'}`, W / 2, 72, 13, C.dim, 'center');
      for (let i = 0; i < 9; i++) {
        const x = ox + (i % n) * s, y = oy + Math.floor(i / n) * s;
        fillRound(ctx, x + 4, y + 4, s - 8, s - 8, 10, lit === i ? C.gold : '#1b2742', lit === i ? '#fff' : C.line, lit === i ? 3 : 1);
      }
    };
  });

  /* 24. 速记数字 */
  SM.register('digits', (g) => {
    let str, len, phase, timer, answer, round;
    function startRound() {
      len = 3 + round; str = Array.from({ length: len }, () => randInt(0, 9)).join('');
      answer = ''; phase = 'show'; timer = 1.1 + len * 0.38;
      g.hint('记住这串数字…');
    }
    g.setup = () => { round = 0; g.setScore(0); startRound(); };
    g.onKeyDown = (k) => {
      if (phase !== 'input' || !/^[0-9]$/.test(k)) return;
      answer += k; g.beep(440 + Number(k) * 30, 0.04);
      if (answer.length === str.length) {
        if (answer === str) {
          g.addScore(len * 30); g.beep(760, 0.12, 'triangle'); round++;
          if (round >= 6) { g.finish(true, '完成全部 6 关，数字记忆达人！'); return; }
          phase = 'wait'; timer = 0.7; g.hint('完全正确！');
        } else {
          g.beep(140, 0.25, 'sawtooth');
          g.finish(false, `正确答案 ${str}，止步第 ${round + 1} 关`);
        }
      }
    };
    g.update = (dt) => {
      timer -= dt;
      if (timer > 0) return;
      if (phase === 'show') { phase = 'input'; g.hint('现在输入你记住的数字'); }
      else if (phase === 'wait') startRound();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '速记数字', 40, 26, C.gold);
      text(ctx, `第 ${round + 1}/6 关 · 长度 ${len}`, W / 2, 66, 14, C.dim, 'center');
      fillRound(ctx, 70, 150, W - 140, 150, 16, '#131d36', C.line);
      if (phase === 'show') {
        centerText(ctx, str, 215, 56, C.gold);
        text(ctx, '记住！', W / 2, 265, 13, C.dim, 'center');
      } else if (phase === 'input') {
        centerText(ctx, answer + '_'.repeat(Math.max(0, len - answer.length)), 215, 50, C.accent);
        text(ctx, '请用键盘输入数字', W / 2, 265, 13, C.dim, 'center');
      } else centerText(ctx, '✓ 正确！', 215, 42, C.green);
      text(ctx, '倒计时 ' + Math.max(0, timer).toFixed(1) + 's', W / 2, 350, 13, C.dim, 'center');
    };
  });

  /* 25. 找不同 */
  SM.register('spotdiff', (g) => {
    const ICONS = ['🍎', '🍋', '🍇', '🍉', '🍒', '🍓', '🥝', '🍑', '🥕', '🌽', '🥦', '🍄'];
    const n = 4, s = 60;
    let left, right, diff, round, misses, timer;
    function startRound() {
      left = Array.from({ length: 16 }, () => choice(ICONS));
      right = left.slice(); diff = randInt(0, 15);
      let other; do { other = choice(ICONS); } while (other === left[diff]);
      right[diff] = other; timer = Math.max(4, 10 - round); misses = 0;
    }
    g.setup = () => { round = 0; g.setScore(0); startRound(); g.hint('找出右图与左图唯一不同的格子（限时）'); };
    g.onPointerDown = (x, y) => {
      const rx = 380, ry = 145;
      const cx = Math.floor((x - rx) / s), cy = Math.floor((y - ry) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      if (cy * n + cx === diff) {
        g.addScore(Math.round(50 + timer * 5)); g.beep(740, 0.12, 'triangle');
        if (++round >= 5) { g.finish(true, '5 轮全部找对！'); return; }
        startRound(); g.hint('正确！继续找不同');
      } else { misses++; timer = Math.max(0.5, timer - 1.5); g.beep(160, 0.1, 'sawtooth'); g.hint('这里相同，再仔细看看'); }
    };
    g.update = (dt) => {
      timer -= dt;
      if (timer <= 0) g.finish(false, `时间到！止步第 ${round + 1} 轮，得分 ${g.score}`);
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '找不同', 34, 26, C.orange);
      text(ctx, `第 ${round + 1}/5 轮   剩余 ${timer.toFixed(1)}s   误点 ${misses}`, W / 2, 62, 13, C.dim, 'center');
      text(ctx, '原图', 190, 122, 13, C.accent, 'center'); text(ctx, '找不同', 500, 122, 13, C.pink, 'center');
      for (let i = 0; i < 16; i++) {
        const x = i % n, y = Math.floor(i / n);
        fillRound(ctx, 100 + x * s, 145 + y * s, s - 4, s - 4, 8, '#1a2542', C.line);
        text(ctx, left[i], 100 + x * s + (s - 4) / 2, 145 + y * s + (s - 4) / 2, 26);
        fillRound(ctx, 380 + x * s, 145 + y * s, s - 4, s - 4, 8, '#1a2542', C.line);
        text(ctx, right[i], 380 + x * s + (s - 4) / 2, 145 + y * s + (s - 4) / 2, 26);
      }
    };
  });

  /* 26. 图案记忆 */
  SM.register('patternrecall', (g) => {
    const n = 4, s = 68, ox = (W - n * s) / 2, oy = 92;
    let target, answer, phase, timer, round;
    function startRound() {
      const count = 4 + round;
      const cells = shuffle(Array.from({ length: 16 }, (_, i) => i)).slice(0, count);
      target = Array.from({ length: 16 }, (_, i) => cells.includes(i));
      answer = Array(16).fill(false); phase = 'show'; timer = 2.2 + round * 0.2;
      g.hint(`记住 ${count} 个亮格的位置…`);
    }
    g.setup = () => { round = 0; g.setScore(0); startRound(); };
    g.onPointerDown = (x, y) => {
      if (phase !== 'answer') return;
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      const i = cy * n + cx;
      answer[i] = !answer[i]; g.beep(440, 0.04);
      const submit = { x: 220, y: 390, w: 200, h: 44 };
      if (rectHit(x, y, submit)) check();
    };
    g.onKeyDown = (k) => { if (k === 'enter' && phase === 'answer') check(); };
    function check() {
      let hits = 0;
      for (let i = 0; i < 16; i++) if (answer[i] === target[i]) hits++;
      const score = Math.round((hits / 16) * 100);
      g.addScore(score);
      if (hits === 16) g.beep(760, 0.15, 'triangle'); else g.beep(200, 0.15, 'sawtooth');
      if (++round >= 4) { g.finish(score >= 60, '4 轮完成，平均准确率 ' + Math.round(g.score / 4) + '%'); return; }
      phase = 'wait'; timer = 0.9; g.hint(`准确率 ${Math.round(score)}%，准备下一轮`);
    }
    g.update = (dt) => {
      timer -= dt; if (timer > 0) return;
      if (phase === 'show') { phase = 'answer'; g.hint('点击还原亮格，按“提交答案”确认'); }
      else if (phase === 'wait') startRound();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '图案记忆', 34, 26, C.purple);
      text(ctx, `第 ${round + 1}/4 轮   ${phase === 'show' ? '记忆中 ' + timer.toFixed(1) + 's' : '请还原图案'}`, W / 2, 64, 13, C.dim, 'center');
      const shown = phase === 'show' ? target : answer;
      shown.forEach((v, i) => {
        const x = ox + (i % n) * s, y = oy + Math.floor(i / n) * s;
        fillRound(ctx, x + 3, y + 3, s - 6, s - 6, 8, v ? C.purple : '#182340', v ? '#e8c7ff' : C.line);
      });
      if (phase === 'answer') button(ctx, 220, 390, 200, 44, '提交答案', { color: C.green });
    };
  });

  /* 27. 颜色记忆 */
  SM.register('colorrecall', (g) => {
    const ICONS = ['🍎', '🚗', '🌳', '⭐', '🐳', '🍇'];
    const PCOLORS = [C.red, C.orange, C.green, C.gold, C.accent, C.purple];
    const PNAMES = ['红色', '橙色', '绿色', '黄色', '蓝色', '紫色'];
    let pairs, phase, timer, q, qIdx, scoreCnt;
    function ask() {
      phase = 'show'; timer = 3.2; qIdx = 0; scoreCnt = 0;
      pairs = shuffle(ICONS).slice(0, 4).map((icon, i) => ({ icon, color: i }));
      g.hint('记住图标对应的颜色…');
    }
    g.setup = () => { g.setScore(0); ask(); };
    function nextQuestion() {
      if (qIdx >= 5) { g.finish(scoreCnt >= 3, `答对 ${scoreCnt}/5 题，得分 ${g.score}`); return; }
      q = choice(pairs); phase = 'quiz'; g.hint('这个图标是什么颜色？');
    }
    g.onPointerDown = (x, y) => {
      if (phase !== 'quiz') return;
      for (let i = 0; i < 6; i++) {
        if (rectHit(x, y, { x: 100 + i * 75, y: 340, w: 66, h: 54 })) {
          if (i === q.color) { g.addScore(20); scoreCnt++; g.beep(720, 0.1, 'triangle'); g.hint('答对了！'); }
          else { g.beep(160, 0.15, 'sawtooth'); g.hint('答错了，正确答案是 ' + PNAMES[q.color]); }
          qIdx++; nextQuestion(); return;
        }
      }
    };
    g.update = (dt) => { if (phase === 'show') { timer -= dt; if (timer <= 0) nextQuestion(); } };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '颜色记忆', 34, 26, C.gold);
      text(ctx, `第 ${Math.min(qIdx + 1, 5)}/5 题   答对 ${scoreCnt}`, W / 2, 60, 13, C.dim, 'center');
      if (phase === 'show') {
        pairs.forEach((p, i) => {
          const x = 100 + i * 115;
          fillRound(ctx, x, 140, 100, 120, 14, PCOLORS[p.color] + '55', PCOLORS[p.color], 3);
          text(ctx, p.icon, x + 50, 200, 44);
        });
        text(ctx, '记住颜色 ' + Math.max(0, timer).toFixed(1) + 's', W / 2, 300, 14, C.gold, 'center');
      } else {
        fillRound(ctx, 250, 130, 140, 140, 18, '#1b2745', C.line);
        text(ctx, q.icon, 320, 200, 62);
        PCOLORS.forEach((col, i) => button(ctx, 100 + i * 75, 340, 66, 54, PNAMES[i], { color: col, size: 12 }));
      }
    };
  });

  /* 28. 倒序报数 */
  SM.register('reversecount', (g) => {
    let nums, targetIdx, phase, timer, round, lives;
    function startRound() {
      const count = 4 + round;
      nums = shuffle(Array.from({ length: count }, (_, i) => randInt(1, 99)));
      while (new Set(nums).size < count) nums = shuffle(Array.from({ length: count }, (_, i) => randInt(1, 99)));
      targetIdx = count - 1; phase = 'show'; timer = 1.6 + count * 0.3;
      g.hint('记住数字，稍后从大到小倒序点击');
    }
    g.setup = () => { round = 0; lives = 3; g.setScore(0); startRound(); };
    g.onPointerDown = (x, y) => {
      if (phase !== 'input') return;
      const i = nums.findIndex((_, k) => rectHit(x, y, { x: 70 + k * 100, y: 200, w: 84, h: 84 }));
      if (i < 0) return;
      const sorted = nums.map((v, k) => ({ v, k })).sort((a, b) => b.v - a.v);
      if (sorted[nums.length - 1 - targetIdx].k === i) {
        g.beep(520 + (nums.length - targetIdx) * 30, 0.05, 'triangle'); targetIdx--;
        if (targetIdx < 0) { g.addScore(nums.length * 25); round++;
          if (round >= 5) { g.finish(true, '5 轮倒序全部正确！'); return; }
          phase = 'wait'; timer = 0.7; g.hint('完全正确！'); }
      } else {
        lives--; g.beep(140, 0.2, 'sawtooth');
        if (lives <= 0) { g.finish(false, `止步第 ${round + 1} 轮，得分 ${g.score}`); return; }
        g.hint('点错啦！剩余机会 ' + lives); startRound();
      }
    };
    g.update = (dt) => {
      timer -= dt; if (timer > 0) return;
      if (phase === 'show') { phase = 'input'; g.hint('请从最大的数字开始点击'); }
      else if (phase === 'wait') startRound();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '倒序报数', 36, 26, C.accent);
      text(ctx, `第 ${round + 1}/5 轮   ♥ ${lives}   ${phase === 'show' ? '记忆中' : '点击顺序（大到小）'}`, W / 2, 64, 13, C.dim, 'center');
      nums.forEach((v, i) => {
        const x = 70 + i * 100, y = 200;
        fillRound(ctx, x, y, 84, 84, 12, phase === 'show' ? '#263c6c' : '#182340', C.line);
        text(ctx, v, x + 42, y + 42, 28, phase === 'show' ? C.gold : C.text, 'center', '700');
      });
      text(ctx, phase === 'show' ? '倒计时 ' + timer.toFixed(1) + 's' : `还剩 ${targetIdx + 1} 个`, W / 2, 340, 14, C.dim, 'center');
    };
  });

  /* 29. 规律推理 */
  SM.register('seqpuzzle', (g) => {
    let q, options, answerIdx, asked, correct;
    function makeQuestion() {
      const type = randInt(0, 3);
      let seq, ans;
      if (type === 0) { const a = randInt(2, 12), d = randInt(2, 9); seq = [0, 1, 2, 3, 4].map((i) => a + i * d); ans = a + 5 * d; }
      else if (type === 1) { const a = randInt(2, 5), r = randInt(2, 3); seq = [0, 1, 2, 3, 4].map((i) => a * r ** i); ans = a * r ** 5; }
      else if (type === 2) { const a = randInt(1, 8), b = randInt(1, 8); seq = [a, b]; for (let i = 2; i < 5; i++) seq.push(seq[i - 1] + seq[i - 2]); ans = seq[3] + seq[4]; }
      else { const a = randInt(3, 10), d = randInt(2, 6); seq = [0, 1, 2, 3, 4].map((i) => a + i * i * d); ans = a + 25 * d; }
      const opts = new Set([ans]);
      while (opts.size < 4) opts.add(Math.max(1, ans + randInt(-15, 15)));
      options = shuffle([...opts]); answerIdx = options.indexOf(ans); q = seq;
    }
    g.setup = () => { asked = 0; correct = 0; g.setScore(0); makeQuestion(); g.hint('找出数列规律，选出下一项'); };
    g.onPointerDown = (x, y) => {
      options.forEach((v, i) => {
        if (!rectHit(x, y, { x: 110 + (i % 2) * 210, y: 280 + Math.floor(i / 2) * 76, w: 190, h: 60 })) return;
        if (i === answerIdx) { g.addScore(25); correct++; g.beep(720, 0.1, 'triangle'); g.hint('回答正确！'); }
        else { g.beep(170, 0.14, 'sawtooth'); g.hint('答错了，正确答案 ' + options[answerIdx]); }
        asked++;
        if (asked >= 8) { g.finish(correct >= 5, `答对 ${correct}/8 题，得分 ${g.score}`); return; }
        makeQuestion();
      });
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '规律推理', 36, 26, C.green);
      text(ctx, `第 ${asked + 1}/8 题   答对 ${correct}`, W / 2, 62, 13, C.dim, 'center');
      fillRound(ctx, 40, 110, W - 80, 110, 14, '#131d36', C.line);
      q.forEach((v, i) => text(ctx, String(v), 90 + i * 105, 165, 26, C.gold, 'center', '700'));
      text(ctx, '?', 90 + 5 * 105, 165, 28, C.accent, 'center', '800');
      options.forEach((v, i) => button(ctx, 110 + (i % 2) * 210, 280 + Math.floor(i / 2) * 76, 190, 60, String(v), { color: C.accent }));
    };
  });

  /* 30. 记忆路径 */
  SM.register('memorypath', (g) => {
    const n = 5, s = 64, ox = (W - n * s) / 2, oy = 95;
    let path, idx, phase, timer, level, lives;
    function makePath(len) {
      let p = [{ x: 2, y: 4 }];
      while (p.length < len) {
        const last = p[p.length - 1];
        const opts = shuffle([[1, 0], [-1, 0], [0, 1], [0, -1]])
          .map(([dx, dy]) => ({ x: last.x + dx, y: last.y + dy }))
          .filter((c) => c.x >= 0 && c.x < n && c.y >= 0 && c.y < n && !p.some((q) => q.x === c.x && q.y === c.y));
        if (!opts.length) break;
        p.push(opts[0]);
      }
      return p;
    }
    function startLevel() {
      path = makePath(5 + level * 2); idx = 0; phase = 'watch'; timer = 0.25;
      g.hint('记住小光点走过的路径…');
    }
    g.setup = () => { level = 0; lives = 3; g.setScore(0); startLevel(); };
    g.onKeyDown = (k) => {
      if (phase !== 'input') return;
      const m = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      if (!m[k] || idx + 1 >= path.length) return;
      const cur = path[idx], next = { x: cur.x + m[k][0], y: cur.y + m[k][1] };
      if (next.x === path[idx + 1].x && next.y === path[idx + 1].y) {
        idx++; g.beep(480 + idx * 30, 0.06, 'triangle');
        if (idx === path.length - 1) {
          g.addScore(path.length * 30); level++;
          if (level >= 4) { g.finish(true, '全部 4 条路径复现成功！'); return; }
          phase = 'wait'; timer = 0.8; g.hint('正确！准备下一条路径');
        }
      } else {
        lives--; g.beep(140, 0.2, 'sawtooth');
        if (lives <= 0) { g.finish(false, `止步第 ${level + 1} 关，得分 ${g.score}`); return; }
        g.hint('走错方向！剩余机会 ' + lives + '，重播路径'); startLevel();
      }
    };
    g.update = (dt) => {
      timer -= dt; if (timer > 0) return;
      if (phase === 'watch') {
        if (idx < path.length) { idx++; timer = 0.48; g.beep(360 + idx * 25, 0.12, 'triangle'); }
        else { phase = 'input'; idx = 0; g.hint('用方向键沿刚才的路径走一遍'); }
      } else if (phase === 'wait') startLevel();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '记忆路径', 36, 26, C.purple);
      text(ctx, `第 ${level + 1}/4 关   长度 ${path.length}   ♥ ${lives}   ${phase === 'watch' ? '观察中' : '请复现'}`, W / 2, 64, 13, C.dim, 'center');
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        fillRound(ctx, ox + x * s + 2, oy + y * s + 2, s - 4, s - 4, 7, '#16213b', C.line);
      }
      if (phase === 'watch') {
        for (let i = 0; i < idx; i++) {
          const p = path[i];
          fillRound(ctx, ox + p.x * s + 10, oy + p.y * s + 10, s - 20, s - 20, 6, C.purple + '88');
        }
        if (idx > 0) { const p = path[idx - 1]; fillRound(ctx, ox + p.x * s + 6, oy + p.y * s + 6, s - 12, s - 12, 8, C.gold); }
      } else {
        for (let i = 0; i <= idx; i++) {
          const p = path[i];
          fillRound(ctx, ox + p.x * s + 10, oy + p.y * s + 10, s - 20, s - 20, 6, i === idx ? C.gold : C.green);
        }
      }
    };
  });
})();
