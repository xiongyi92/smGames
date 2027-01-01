/* 学科乐园·化学实验室：元素、分子、酸碱、配色反应、气泡配方、物态变化 6 套引擎 */
(function () {
  const E = SM.Ext, K = SM.Kids, U = SM.Edu;
  const { W, H, clamp, randInt, choice, shuffle, rectHit, text, centerText, fillRound } = SM;

  function state(g, c) {
    return { correct: 0, lives: c.lives || 5, done: 0, combo: 0, t0: g.time, end: false };
  }
  function step(g, c, st, ok, msg) {
    if (st.end) return;
    K.feedback(g, ok, msg, ok ? st.combo + 1 : 0);
    if (ok) { st.correct++; st.combo++; g.addScore(10 + Math.min(st.combo, 5) * 2); }
    else { st.lives--; st.combo = 0; }
    st.done++;
    if (st.correct >= (c.target || 8)) { st.end = true; g.finish(true, `实验成功！完成 ${st.correct} 次，得分 ${g.score} ⭐`); }
    else if (st.lives <= 0) { st.end = true; g.finish(false, `完成 ${st.correct} 次实验，再试一次吧！`); }
  }
  function tick(g, c, st) {
    if (c.limit && !st.end && g.time - st.t0 >= c.limit) { st.end = true; g.finish(st.correct >= 3, `时间到！完成 ${st.correct} 次`); }
  }
  function labHeader(ctx, title, st, c, g, sub = '') {
    K.kidBg(ctx, c.bg ?? 2);
    K.kidTitle(ctx, title, `完成 ${st.correct}/${c.target || 8}   ♥ ${st.lives}${c.limit ? `   ⏱ ${Math.max(0, c.limit - (g.time - st.t0)).toFixed(0)}s` : ''}${sub}`);
  }

  /* c-element: 元素符号配对 */
  E['c-element'] = (g, c) => U.quiz(g, c, (cfg) => {
    const item = choice(U.ELEMENTS), bySymbol = cfg.mode !== 'name';
    return { prompt: bySymbol ? `元素「${item[1]}」的符号是？` : `符号「${item[0]}」代表哪种元素？`,
      answer: bySymbol ? item[0] : item[1],
      choices: U.choices(bySymbol ? item[0] : item[1], U.ELEMENTS.map(x => bySymbol ? x[0] : x[1])),
      emoji: item[2] };
  }, { tag: '元素小课堂' });

  /* c-molecule: 分子式与原子组成 */
  E['c-molecule'] = (g, c) => U.quiz(g, c, (cfg) => {
    const m = choice(U.MOLECULES);
    if (cfg.mode === 'formula') return { prompt: `「${m.n}」的化学式是？`, answer: m.f,
      choices: U.choices(m.f, U.MOLECULES.map(x => x.f)), emoji: m.icon };
    const keys = Object.keys(m.atoms), k = choice(keys);
    return { prompt: `${m.f}（${m.n}）中含有几个 ${k} 原子？`, answer: `${m.atoms[k]} 个`,
      choices: U.choices(`${m.atoms[k]} 个`, ['1 个', '2 个', '3 个', '4 个', '6 个']), emoji: m.icon };
  }, { tag: '分子拼装屋' });

  /* c-ph: 酸碱调节实验 */
  E['c-ph'] = (g, c) => {
    let st, cur, goal;
    const BTNS = [
      { label: '🍋 加酸', x: 50, y: 350, w: 130, h: 58, color: '#ff6b6b' },
      { label: '🧼 加碱', x: 192, y: 350, w: 130, h: 58, color: '#4dabf7' },
      { label: '💧 中和', x: 334, y: 350, w: 125, h: 58, color: '#51cf66' },
      { label: '✅ 检测', x: 470, y: 350, w: 120, h: 58, color: '#ffd43b' },
    ];
    function ask() { cur = randInt(0, 4); goal = randInt(0, 4); }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); g.hint('用加酸/加碱把溶液调到目标颜色，再点检测！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (const b of BTNS) {
        if (!rectHit(x, y, b)) continue;
        g.beep(560, 0.05, 'triangle');
        if (b.label.includes('加酸')) cur = clamp(cur - 1, 0, 4);
        else if (b.label.includes('加碱')) cur = clamp(cur + 1, 0, 4);
        else if (b.label.includes('中和')) cur = 2;
        else step(g, c, st, cur === goal, cur === goal ? 'pH 调对啦！🧪' : `还差一点，目标是「${U.PH_LEVELS[goal].name}」`);
        if (!st.end && cur === goal && !b.label.includes('检测')) g.hint('颜色已经对了，快点「✅ 检测」提交！');
        return;
      }
    };
    g.update = (dt) => { st.now = g.time; tick(g, c, st); };
    g.render = (ctx) => {
      labHeader(ctx, '酸碱彩虹实验', st, c, g);
      const target = U.PH_LEVELS[goal], now = U.PH_LEVELS[cur];
      K.kidCard(ctx, 60, 84, W - 120, 96);
      centerText(ctx, `目标：${target.icon} ${target.name}（pH ${target.v}）`, 118, 24, '#2b3f6b');
      centerText(ctx, `当前：${now.icon} ${now.name}（pH ${now.v}）`, 158, 20, now.col);
      // 烧杯
      K.kidCard(ctx, 230, 195, 180, 135, '#ffffff', '#cfe0f8', 18);
      fillRound(ctx, 248, 220, 144, 98, 12, now.col, '#8aa4cc', 2);
      for (let i = 0; i < 6; i++) {
        const bx = 268 + (i * 23) % 110, by = 296 - ((g.time * 28 + i * 31) % 70);
        ctx.fillStyle = 'rgba(255,255,255,.65)';
        ctx.beginPath(); ctx.arc(bx, by, 4 + i % 3, 0, 7); ctx.fill();
      }
      // pH 色阶
      U.PH_LEVELS.forEach((p, i) => {
        const px = 100 + i * 90;
        fillRound(ctx, px, 195, 78, 16, 8, p.col, i === goal ? '#2b3f6b' : '#ffffff', i === goal ? 3 : 1);
        text(ctx, `${p.v}`, px + 39, 226, 12, '#5b7098', 'center', '700');
      });
      BTNS.forEach(b => K.kidButton(ctx, b.x, b.y, b.w, b.h, b.label, b.color, 17));
      K.progress(ctx, st.correct, c.target || 8, '#b197fc');
    };
  };

  /* c-mix: 双试剂混合实验 */
  E['c-mix'] = (g, c) => {
    let st, q, picked;
    function ask() {
      const rec = choice(U.COLOR_MIX);
      const pool = shuffle([...new Set(Object.keys(U.COLOR_HEX))]).slice(0, 4);
      const opts = shuffle([...new Set([rec[0], rec[1], ...pool])]).slice(0, 4);
      if (!opts.includes(rec[0]) || !opts.includes(rec[1])) { opts[0] = rec[0]; opts[1] = rec[1]; }
      q = { rec, opts: shuffle(opts) }; picked = [];
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); g.hint('选出两种试剂，配出目标颜色！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      q.opts.forEach((col, i) => {
        const bx = 80 + (i % 2) * 250, by = 250 + Math.floor(i / 2) * 90;
        if (rectHit(x, y, { x: bx, y: by, w: 230, h: 76 })) {
          g.beep(520 + i * 60, 0.05, 'triangle');
          if (picked.includes(col)) picked = picked.filter(v => v !== col);
          else picked.push(col);
          if (picked.length === 2) {
            const ok = picked.includes(q.rec[0]) && picked.includes(q.rec[1]);
            step(g, c, st, ok, ok ? `成功调出${q.rec[2]}色！${q.rec[3]}` : `配方不对，需要「${q.rec[0]} + ${q.rec[1]}」`);
            if (!st.end) ask();
          }
        }
      });
    };
    g.update = () => tick(g, c, st);
    g.render = (ctx) => {
      labHeader(ctx, '神奇调色实验室', st, c, g);
      K.kidCard(ctx, 70, 88, W - 140, 120);
      centerText(ctx, '调配目标颜色', 114, 18, '#62779f');
      fillRound(ctx, W / 2 - 34, 132, 68, 54, 14, U.COLOR_HEX[q.rec[2]] || '#ffa94d', '#2b3f6b', 2);
      text(ctx, q.rec[3] + ' ' + q.rec[2] + '色', W - 100, 150, 22, '#2b3f6b', 'center', '800');
      text(ctx, `已选：${picked.length ? picked.join(' + ') : '点两种试剂'}`, 150, 178, 15, '#4dabf7', 'center', '700');
      q.opts.forEach((col, i) => {
        const bx = 80 + (i % 2) * 250, by = 250 + Math.floor(i / 2) * 90;
        const on = picked.includes(col);
        K.kidButton(ctx, bx, by, 230, 76, `${on ? '✓ ' : ''}${col}色`, U.COLOR_HEX[col] || '#4dabf7', 20);
      });
      K.progress(ctx, st.correct, c.target || 8, '#f06595');
    };
  };

  /* c-bubble: 按配方顺序点试剂 */
  E['c-bubble'] = (g, c) => {
    const REAGENTS = [['🧪', '试管'], ['💧', '清水'], ['🧂', '盐'], ['🍋', '柠檬']];
    let st, seq, pos, bubbles;
    function ask() {
      const n = c.steps || 3;
      seq = Array.from({ length: n }, () => randInt(0, 3));
      pos = 0; bubbles = [];
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); g.hint('按黑板上的配方顺序点击试剂！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (let i = 0; i < 4; i++) {
        const bx = 65 + i * 132;
        if (rectHit(x, y, { x: bx, y: 300, w: 118, h: 92 })) {
          if (i === seq[pos]) {
            g.beep(620 + pos * 90, 0.07, 'triangle');
            pos++;
            for (let k = 0; k < 8; k++) bubbles.push({ x: 320 + (Math.random() - .5) * 90, y: 290, vy: -(40 + Math.random() * 90), r: 4 + Math.random() * 6, life: 1 });
            if (pos >= seq.length) { step(g, c, st, true, '冒泡成功！🫧'); if (!st.end) ask(); }
            else g.hint('对啦！继续下一步～');
          } else {
            step(g, c, st, false, '顺序错啦，重新来一遍');
            if (!st.end) pos = 0;
          }
          return;
        }
      }
    };
    g.update = (dt) => {
      st.now = g.time; tick(g, c, st);
      bubbles.forEach(b => { b.y += b.vy * dt; b.life -= dt; });
      bubbles = bubbles.filter(b => b.life > 0);
    };
    g.render = (ctx) => {
      labHeader(ctx, '气泡配方师', st, c, g);
      K.kidCard(ctx, 50, 88, W - 100, 160);
      centerText(ctx, '实验配方（按顺序点击）', 114, 18, '#62779f');
      seq.forEach((s, i) => {
        const bx = 130 + i * 125;
        fillRound(ctx, bx, 135, 100, 84, 14, i < pos ? '#d3f9d8' : '#eef4ff', i === pos ? '#ff6b6b' : '#d0def5', i === pos ? 3 : 2);
        text(ctx, REAGENTS[s][0], bx + 50, 168, 34);
        text(ctx, REAGENTS[s][1], bx + 50, 205, 13, '#5b7098', 'center', '700');
      });
      bubbles.forEach(b => { ctx.fillStyle = 'rgba(116,192,252,.55)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); });
      REAGENTS.forEach((r, i) => K.kidButton(ctx, 65 + i * 132, 300, 118, 92, r[0], K.BRIGHT[i], 34));
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* c-state: 物态变化 */
  E['c-state'] = (g, c) => {
    const STATES = [
      { name: '冰块', icon: '🧊', temp: 0, col: '#a5d8ff' },
      { name: '清水', icon: '💧', temp: 50, col: '#4dabf7' },
      { name: '水蒸气', icon: '♨️', temp: 100, col: '#dee2e6' },
    ];
    let st, temp, goal;
    const curState = () => temp < 25 ? STATES[0] : temp < 85 ? STATES[1] : STATES[2];
    function ask() { temp = choice([0, 50, 100]); goal = randInt(0, 2); if (STATES[goal].temp === temp) goal = (goal + 1) % 3; }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); g.hint('加热或冷却，把物质变成目标状态再点完成！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      if (rectHit(x, y, { x: 85, y: 340, w: 145, h: 62 })) { temp = clamp(temp + 25, 0, 100); g.beep(720, 0.05); }
      else if (rectHit(x, y, { x: 245, y: 340, w: 145, h: 62 })) { temp = clamp(temp - 25, 0, 100); g.beep(360, 0.05); }
      else if (rectHit(x, y, { x: 410, y: 340, w: 145, h: 62 })) {
        const ok = curState().name === STATES[goal].name;
        step(g, c, st, ok, ok ? `变成${STATES[goal].name}啦！` : `目标还是「${STATES[goal].name}」，继续调温吧`);
        if (!st.end) ask();
      }
    };
    g.update = () => tick(g, c, st);
    g.render = (ctx) => {
      labHeader(ctx, '物态变化屋', st, c, g);
      const cur = curState(), target = STATES[goal];
      K.kidCard(ctx, 60, 88, W - 120, 92);
      centerText(ctx, `目标：${target.icon} ${target.name}`, 118, 24, '#2b3f6b');
      centerText(ctx, `当前温度 ${temp}°C · ${cur.icon} ${cur.name}`, 158, 18, '#4dabf7');
      K.kidCard(ctx, 240, 195, 160, 125, '#ffffff', '#cfe0f8');
      text(ctx, cur.icon, 320, 250, 62);
      fillRound(ctx, 268, 290, 104, 14, 7, '#e9f0fb');
      fillRound(ctx, 268, 290, 104 * (temp / 100), 14, 7, '#ff922b');
      K.kidButton(ctx, 85, 340, 145, 62, '🔥 加热 +25°', '#ff6b6b', 17);
      K.kidButton(ctx, 245, 340, 145, 62, '❄️ 冷却 −25°', '#4dabf7', 17);
      K.kidButton(ctx, 410, 340, 145, 62, '✅ 完成', '#51cf66', 18);
      K.progress(ctx, st.correct, c.target || 8, '#ffa94d');
    };
  };
})();
