/* 学科乐园·数学思维：8 套四则运算、分数、图形、时钟、货币与逻辑引擎 */
(function () {
  const E = SM.Ext, K = SM.Kids, U = SM.Edu;
  const { randInt, choice, shuffle } = SM;

  /* m-arith: 四则速算 */
  E['m-arith'] = (g, c) => U.quiz(g, c, (cfg) => {
    const topic = cfg.topic || 'add';
    let a, b, q, ans;
    if (topic === 'add') { a = randInt(1, cfg.max || 20); b = randInt(1, cfg.max || 20); q = `${a} + ${b} = ?`; ans = a + b; }
    else if (topic === 'sub') { a = randInt(3, cfg.max || 30); b = randInt(1, a); q = `${a} − ${b} = ?`; ans = a - b; }
    else if (topic === 'mul') { a = randInt(2, cfg.max || 9); b = randInt(2, 9); q = `${a} × ${b} = ?`; ans = a * b; }
    else if (topic === 'div') { b = randInt(2, 9); ans = randInt(2, cfg.max || 9); a = b * ans; q = `${a} ÷ ${b} = ?`; }
    else { const m = K.mathQuestion(choice(['add10', 'add20', 'sub10', 'mul25', 'div'])); q = m.q; ans = m.a; }
    return { prompt: q, answer: ans, choices: K.numChoices(ans, 4), emoji: '🧮' };
  }, { tag: '数学速算' });

  /* m-fraction: 分数认知 */
  E['m-fraction'] = (g, c) => U.quiz(g, c, (cfg) => {
    const d = randInt(2, cfg.max || 8), n = randInt(1, d - 1);
    if (cfg.mode === 'equiv') {
      const k = randInt(2, 3), right = `${n * k}/${d * k}`;
      return { prompt: `与 ${n}/${d} 相等的分数是？`, answer: right,
        choices: U.choices(right, [`${n + 1}/${d}`, `${n}/${d + 1}`, `${n * k}/${d}`, `${n}/${d * k}`, `${n * k + 1}/${d * k}`]), emoji: '🍰' };
    }
    if (cfg.mode === 'compare') {
      const d2 = randInt(2, 8), n2 = randInt(1, d2 - 1), a = n / d, b = n2 / d2;
      const ans = Math.abs(a - b) < 1e-6 ? '=' : a > b ? '>' : '<';
      return { prompt: `${n}/${d} ○ ${n2}/${d2}，应填？`, answer: ans, choices: ['<', '>', '='], emoji: '⚖️' };
    }
    return { prompt: `把一个蛋糕平均分成 ${d} 份，取了 ${n} 份，是几分之几？`, answer: `${n}/${d}`,
      choices: U.choices(`${n}/${d}`, [`${d}/${n}`, `${n}/${d + 1}`, `${n + 1}/${d}`, `${d - n}/${d}`]), emoji: '🍰' };
  }, { tag: '分数小课堂' });

  /* m-shape: 图形边数与特征 */
  E['m-shape'] = (g, c) => U.quiz(g, c, (cfg) => {
    const [name, sides, icon] = choice(U.GEOM_SHAPES.filter(s => s[1] > 0));
    if (cfg.mode === 'sides') return { prompt: `${icon} ${name}有几条边？`, answer: `${sides} 条边`,
      choices: U.choices(`${sides} 条边`, U.GEOM_SHAPES.filter(s => s[1] > 0).map(s => `${s[1]} 条边`)), emoji: icon };
    return { prompt: `有 ${sides} 条边的是哪种图形？`, answer: name,
      choices: U.choices(name, U.GEOM_SHAPES.filter(s => s[1] > 0).map(s => s[0])), emoji: icon };
  }, { tag: '图形认知' });

  /* m-clock: 认识时间 */
  E['m-clock'] = (g, c) => U.quiz(g, c, () => {
    const h = randInt(1, 12), m = choice([0, 15, 30, 45]);
    const str = m === 0 ? `${h} 点整` : `${h} 点 ${m} 分`;
    const others = [];
    for (let i = 0; i < 6; i++) others.push(`${randInt(1, 12)} 点 ${choice([0, 15, 30, 45])} 分`);
    return { prompt: `时钟显示 ${str}，再过 1 小时是几点？`, answer: `${h % 12 + 1} 点 ${m} 分`,
      choices: U.choices(`${h % 12 + 1} 点 ${m} 分`, others.concat([`${h} 点 ${m} 分`])), emoji: '🕒' };
  }, { tag: '认识钟表' });

  /* m-money: 超市算账 */
  E['m-money'] = (g, c) => U.quiz(g, c, (cfg) => {
    const p1 = randInt(2, cfg.max || 15), p2 = randInt(2, cfg.max || 15);
    if (cfg.mode === 'change') {
      const pay = p1 + p2 + randInt(1, 10);
      return { prompt: `买了 ${p1} 元和 ${p2} 元的东西，付 ${pay} 元应找回几元？`, answer: pay - p1 - p2,
        choices: K.numChoices(pay - p1 - p2, 4), emoji: '💰' };
    }
    return { prompt: `一支笔 ${p1} 元，一本本子 ${p2} 元，一共要付几元？`, answer: p1 + p2,
      choices: K.numChoices(p1 + p2, 4), emoji: '🛒' };
  }, { tag: '小小收银员' });

  /* m-pattern: 找规律填数 */
  E['m-pattern'] = (g, c) => U.quiz(g, c, () => {
    const type = randInt(0, 2);
    let seq, ans;
    if (type === 0) { const s = randInt(1, 12), d = randInt(2, 9); seq = [s, s + d, s + 2 * d, s + 3 * d]; ans = s + 4 * d; }
    else if (type === 1) { const s = randInt(2, 6), r = 2; seq = [s, s * r, s * r * r]; ans = s * r * r * r; }
    else { const s = randInt(20, 60), d = randInt(2, 6); seq = [s, s - d, s - 2 * d]; ans = s - 3 * d; }
    return { prompt: `找规律填数：${seq.join('，')}，？`, answer: ans,
      choices: K.numChoices(ans, 4), emoji: '🔍' };
  }, { tag: '规律推理' });

  /* m-geometry: 周长面积与计数 */
  E['m-geometry'] = (g, c) => U.quiz(g, c, (cfg) => {
    const w = randInt(2, cfg.max || 9), h = randInt(2, cfg.max || 9);
    if (cfg.mode === 'area') return { prompt: `长方形长 ${w} 格、宽 ${h} 格，面积是多少格？`, answer: w * h,
      choices: K.numChoices(w * h, 4), emoji: '📐' };
    return { prompt: `长方形长 ${w} 格、宽 ${h} 格，周长是多少格？`, answer: (w + h) * 2,
      choices: K.numChoices((w + h) * 2, 4), emoji: '📏' };
  }, { tag: '小小建筑师' });

  /* m-logic: 逻辑推理 */
  E['m-logic'] = (g, c) => U.quiz(g, c, (cfg) => {
    const names = shuffle(['小明', '小红', '小刚', '小丽']);
    const [a, b, d] = names;
    if (cfg.mode === 'compare') {
      return { prompt: `${a} 比 ${b} 高，${b} 比 ${d} 高，谁最高？`, answer: a,
        choices: [a, b, d, names[3]], emoji: '🤔' };
    }
    const pos = randInt(1, 4), order = ['第一', '第二', '第三', '第四'];
    return { prompt: `排队时 ${a} 站在第 ${pos} 个，他前面有几个人？`, answer: pos - 1,
      choices: K.numChoices(pos - 1, 4), emoji: '🚶' };
  }, { tag: '逻辑小侦探' });
})();
