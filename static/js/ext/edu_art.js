/* 学科乐园·美术创意：调色、对称、连点成图、像素画、花纹与贴纸拼贴 6 套引擎 */
(function () {
  const E = SM.Ext, K = SM.Kids, U = SM.Edu;
  const { W, H, clamp, randInt, choice, shuffle, rectHit, text, centerText, fillRound } = SM;
  const PAINT = ['#ff6b6b', '#ffa94d', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#f06595', '#20c997'];
  const STICKERS = ['🌸', '⭐', '🦋', '🍎', '🎈', '🐱', '🌈', '🍓'];

  function lab(g, c) { return { correct: 0, lives: c.lives || 5, combo: 0, t0: g.time, end: false }; }
  function judge(g, c, st, ok, msg) {
    if (st.end) return;
    K.feedback(g, ok, msg, ok ? st.combo + 1 : 0);
    if (ok) { st.correct++; st.combo++; g.addScore(15 + Math.min(st.combo, 5) * 3); }
    else { st.lives--; st.combo = 0; }
    if (st.correct >= (c.target || 8)) { st.end = true; g.finish(true, `作品完成！得分 ${g.score} 🎨`); }
    else if (st.lives <= 0) { st.end = true; g.finish(false, `完成 ${st.correct} 件作品，再来一次吧！`); }
  }
  function frame(ctx, title, st, c, g, idx = 1) {
    K.kidBg(ctx, idx);
    K.kidTitle(ctx, title, `完成 ${st.correct}/${c.target || 8}   ♥ ${st.lives}${c.limit ? `   ⏱ ${Math.max(0, c.limit - (g.time - st.t0)).toFixed(0)}s` : ''}`);
  }
  function timer(g, c, st) {
    if (c.limit && !st.end && g.time - st.t0 >= c.limit) { st.end = true; g.finish(st.correct >= 3, `时间到！完成 ${st.correct} 件`); }
  }
  function hit(x, y, bx, by, bw, bh) { return rectHit(x, y, { x: bx, y: by, w: bw, h: bh }); }

  /* a-color-mix: 颜料调色盘 */
  E['a-color-mix'] = (g, c) => {
    let st, rec, picked, opts;
    function ask() {
      rec = choice(U.COLOR_MIX); picked = [];
      opts = shuffle([...new Set([rec[0], rec[1], ...shuffle(Object.keys(U.COLOR_HEX)).slice(0, 3)])]).slice(0, 4);
      if (!opts.includes(rec[0]) || !opts.includes(rec[1])) { opts[0] = rec[0]; opts[1] = rec[1]; }
      opts = shuffle(opts);
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('点两种颜料调出目标颜色，给小星星上色！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (let i = 0; i < opts.length; i++) {
        const bx = 80 + (i % 2) * 250, by = 270 + Math.floor(i / 2) * 82;
        if (hit(x, y, bx, by, 230, 68)) {
          const col = opts[i];
          if (picked.includes(col)) picked = picked.filter(v => v !== col);
          else picked.push(col);
          g.beep(540 + i * 60, 0.05, 'triangle');
          if (picked.length === 2) {
            const ok = picked.includes(rec[0]) && picked.includes(rec[1]);
            judge(g, c, st, ok, ok ? `调出漂亮的${rec[2]}色啦！${rec[3]}` : `再试试「${rec[0]} + ${rec[1]}」`);
            if (!st.end) ask();
          }
          return;
        }
      }
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '小小调色盘', st, c, g, 1);
      K.kidCard(ctx, 60, 86, W - 120, 142);
      centerText(ctx, '要调出这个颜色：', 116, 17, '#62779f');
      fillRound(ctx, W / 2 - 36, 130, 72, 72, 20, U.COLOR_HEX[rec[2]] || '#ffa94d', '#2b3f6b', 2);
      text(ctx, rec[3], 520, 165, 34);
      text(ctx, `已挤：${picked.join(' + ') || '点两种颜料'}`, 150, 180, 15, '#4dabf7', 'center', '700');
      opts.forEach((col, i) => K.kidButton(ctx, 80 + (i % 2) * 250, 270 + Math.floor(i / 2) * 82, 230, 68,
        `${picked.includes(col) ? '✓ ' : ''}${col}色`, U.COLOR_HEX[col] || '#4dabf7', 19));
      K.progress(ctx, st.correct, c.target || 8, '#f06595');
    };
  };

  /* a-symmetry: 镜像对称涂色 */
  E['a-symmetry'] = (g, c) => {
    const n = c.n || 4, size = 46, ox = 150, oy = 120;
    let st, target, filled;
    function ask() {
      target = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n / 2; x++) if (Math.random() < .45) target.push([x, y]);
      if (!target.length) target.push([0, 0]);
      filled = new Set();
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('点左半边格子，右边会自动镜像，完成对称图案！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n / 2; gx++) {
        if (!hit(x, y, ox + gx * size, oy + gy * size, size - 3, size - 3)) continue;
        const key = gx + ',' + gy;
        if (filled.has(key)) return;
        filled.add(key); g.beep(580 + gx * 70, 0.05, 'triangle');
        const ok = target.some(([tx, ty]) => tx === gx && ty === gy);
        if (!ok) { judge(g, c, st, false, '这格不属于图案，看看虚线提示～'); return; }
        if (filled.size >= target.length) { judge(g, c, st, true, '对称图案完成啦！🦋'); if (!st.end) ask(); }
        return;
      }
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '镜像对称画', st, c, g, 4);
      K.kidCard(ctx, 40, 82, W - 80, 300);
      text(ctx, '🪞', W / 2, 108, 30);
      for (let gy = 0; gy < n; gy++) for (let gx = 0; gx < n; gx++) {
        const left = gx < n / 2, mx = left ? gx : n - 1 - gx;
        const key = mx + ',' + gy, on = filled.has(key);
        const X = ox + gx * size, Y = oy + gy * size;
        fillRound(ctx, X, Y, size - 3, size - 3, 8, on ? '#ff922b' : '#f1f6ff', '#cbd8ee', 1.5);
        if (!on && left && target.some(([tx, ty]) => tx === mx && ty === gy)) {
          ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
          ctx.strokeRect(X + 6, Y + 6, size - 15, size - 15); ctx.setLineDash([]);
        }
      }
      text(ctx, `涂色 ${filled.size}/${target.length}`, 320, 360, 15, '#2b3f6b', 'center', '800');
      K.progress(ctx, st.correct, c.target || 8, '#51cf66');
    };
  };

  /* a-draw-shape: 按顺序连点成图 */
  E['a-draw-shape'] = (g, c) => {
    const SHAPES = [
      { name: '五角星', pts: [[320,120],[350,190],[425,195],[365,240],[385,310],[320,270],[255,310],[275,240],[215,195],[290,190]] },
      { name: '小房子', pts: [[200,220],[320,120],[440,220],[410,220],[410,310],[230,310],[230,220]] },
      { name: '爱心', pts: [[320,310],[210,200],[220,150],[270,140],[320,180],[370,140],[420,150],[430,200]] },
      { name: '小帆船', pts: [[180,280],[460,280],[420,330],[220,330],[320,140],[320,280]] },
    ];
    let st, sh, pos;
    function ask() { sh = choice(SHAPES); pos = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('按数字 1、2、3… 依次点击圆点，连出图形！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      const [px, py] = sh.pts[pos];
      if (Math.hypot(x - px, y - py) < 32) {
        pos++; g.beep(520 + pos * 45, 0.05, 'triangle');
        if (pos >= sh.pts.length) { judge(g, c, st, true, `画出${sh.name}啦！真棒 🎨`); if (!st.end) ask(); }
      } else judge(g, c, st, false, '点错顺序啦，找下一个数字圆点');
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '连点成画', st, c, g, 3);
      K.kidCard(ctx, 40, 82, W - 80, 300);
      centerText(ctx, `按顺序连点，画出：${sh.name}`, 108, 18, '#2b3f6b');
      ctx.strokeStyle = '#4dabf7'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      if (pos > 1) {
        ctx.beginPath();
        sh.pts.slice(0, pos).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.stroke();
      }
      sh.pts.forEach(([x, y], i) => {
        ctx.fillStyle = i === pos ? '#ff6b6b' : i < pos ? '#51cf66' : '#ffffff';
        ctx.beginPath(); ctx.arc(x, y, i === pos ? 18 : 13, 0, 7); ctx.fill();
        ctx.strokeStyle = '#4dabf7'; ctx.lineWidth = 2; ctx.stroke();
        text(ctx, i + 1, x, y, 12, i === pos || i < pos ? '#ffffff' : '#4dabf7', 'center', '800');
      });
      K.progress(ctx, st.correct, c.target || 8, '#b197fc');
    };
  };

  /* a-pixel: 像素画上色 */
  E['a-pixel'] = (g, c) => {
    const n = c.n || 6, cell = 44, ox = (W - n * cell) / 2, oy = 110;
    let st, pattern, painted;
    function ask() {
      const color = randInt(0, PAINT.length - 1);
      pattern = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (Math.random() < .38) pattern.push({ x, y, color });
      if (!pattern.length) pattern.push({ x: 0, y: 0, color });
      painted = new Set();
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('照着左边的像素图，在右边格子涂上对应颜色！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      const gx = Math.floor((x - ox) / cell), gy = Math.floor((y - oy) / cell);
      if (gx < 0 || gx >= n || gy < 0 || gy >= n) return;
      const need = pattern.find(p => p.x === gx && p.y === gy);
      if (!need) { judge(g, c, st, false, '这格是留白的哦～'); return; }
      const key = gx + ',' + gy;
      if (painted.has(key)) return;
      painted.add(key); g.beep(560 + gx * 40, 0.04);
      if (painted.size >= pattern.length) { judge(g, c, st, true, '像素画完成啦！✨'); if (!st.end) ask(); }
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '像素小画家', st, c, g, 1);
      K.kidCard(ctx, 30, 82, W - 60, 300);
      text(ctx, '参考图', 150, 100, 14, '#62779f', 'center', '800');
      text(ctx, '你来画', 490, 100, 14, '#62779f', 'center', '800');
      pattern.forEach(p => fillRound(ctx, 110 + p.x * 26, 120 + p.y * 26, 23, 23, 4, PAINT[p.color]));
      pattern.forEach(p => { if (painted.has(p.x + ',' + p.y)) fillRound(ctx, ox + p.x * cell, oy + p.y * cell, cell - 3, cell - 3, 6, PAINT[p.color]); });
      for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) fillRound(ctx, ox + x * cell, oy + y * cell, cell - 3, cell - 3, 6, null, '#d2dff4', 1);
      text(ctx, `已涂 ${painted.size}/${pattern.length}`, 320, 365, 15, '#2b3f6b', 'center', '800');
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* a-pattern-decor: 花纹规律补全 */
  E['a-pattern-decor'] = (g, c) => U.quiz(g, c, () => {
    const unit = shuffle(STICKERS).slice(0, 3);
    const seq = [...unit, ...unit, unit[0], unit[1]];
    return { prompt: `按规律补全花纹：${seq.join(' ')} □`, answer: unit[2],
      choices: U.choices(unit[2], STICKERS), emoji: '🎀' };
  }, { tag: '花纹设计师' });

  /* a-collage: 贴纸拼贴 */
  E['a-collage'] = (g, c) => {
    let st, slots, done;
    function ask() {
      const picks = shuffle(STICKERS).slice(0, 4);
      slots = picks.map((s, i) => ({ icon: s, x: 110 + (i % 2) * 220, y: 155 + Math.floor(i / 2) * 100, placed: false }));
      done = 0;
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('观察画板上的虚线位置，把对应贴纸贴上去！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (const s of slots) {
        if (s.placed) continue;
        if (hit(x, y, s.x - 45, s.y - 40, 90, 80)) {
          s.placed = true; done++; g.beep(620 + done * 60, 0.06, 'triangle');
          if (done >= slots.length) { judge(g, c, st, true, '拼贴作品完成啦！🖼️'); if (!st.end) ask(); }
          return;
        }
      }
      judge(g, c, st, false, '贴错位置啦，看虚线框～');
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '贴纸拼贴屋', st, c, g, 5);
      K.kidCard(ctx, 40, 82, W - 80, 300);
      slots.forEach(s => {
        ctx.strokeStyle = s.placed ? '#51cf66' : '#ff6b6b'; ctx.lineWidth = 3;
        if (!s.placed) ctx.setLineDash([6, 5]);
        fillRound(ctx, s.x - 45, s.y - 40, 90, 80, 14, s.placed ? '#e9fbf0' : '#fff7f7', s.placed ? '#51cf66' : '#ff6b6b', 2);
        ctx.setLineDash([]);
        text(ctx, s.placed ? s.icon : '?', s.x, s.y, 40);
      });
      K.progress(ctx, st.correct, c.target || 8, '#f06595');
    };
  };
})();
