/* 儿童引擎（一）：数学 4 套 + 语文 4 套 + 英语选择 1 套，覆盖 180 款 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, fillRound, text, centerText, fillBg } = SM;
  const E = SM.Ext, K = SM.Kids;

  function kidState(g, c) {
    return { done: 0, correct: 0, lives: c.lives || 3, combo: 0, t0: g.time, end: false };
  }
  function kidStep(g, c, st, ok, msg) {
    if (st.end) return;
    K.feedback(g, ok, msg, ok ? st.combo + 1 : 0);
    if (ok) { st.correct++; st.combo++; g.addScore(10 + (c.combo ? Math.min(st.combo, 5) * 2 : 0)); }
    else { st.lives--; st.combo = 0; }
    st.done++;
    if (st.correct >= (c.target || 8)) { st.end = true; g.reportStats({ correct: st.correct, wrong: st.done - st.correct, total: st.done }); g.finish(true, `太棒了！答对 ${st.correct} 题，获得 ${g.score} 颗星 ⭐`); }
    else if (st.lives <= 0) { st.end = true; g.reportStats({ correct: st.correct, wrong: st.done - st.correct, total: st.done }); g.finish(false, `答对 ${st.correct} 题，再来一局吧！`); }
  }
  function kidTimer(g, c, st) {
    if (c.limit && !st.end && g.time - st.t0 >= c.limit) { st.end = true; g.reportStats({ correct: st.correct, wrong: st.done - st.correct, total: st.done }); g.finish(st.correct >= 3, `时间到！答对 ${st.correct} 题`); }
  }
  function choiceOptions(correct, pool, n = 4) {
    const set = new Set([correct]);
    const all = shuffle(pool);
    for (const v of all) { if (set.size >= n) break; set.add(v); }
    return shuffle([...set]);
  }
  function optionCards(ctx, opts, y = 255, h = 72, color = '#4dabf7') {
    opts.forEach((v, i) => {
      const x = 50 + (i % 2) * 275, yy = y + Math.floor(i / 2) * (h + 14);
      K.kidButton(ctx, x, yy, 255, h, String(v), K.BRIGHT[i % K.BRIGHT.length], String(v).length > 6 ? 18 : 24);
      ctx.fillStyle = 'rgba(255,255,255,.92)';
      ctx.beginPath(); ctx.arc(x + 21, yy + 19, 12, 0, 7); ctx.fill();
      text(ctx, 'ABCD'[i] || '★', x + 21, yy + 19, 12, K.BRIGHT[i % K.BRIGHT.length], 'center', '800');
    });
  }
  function optionHit(x, y, opts, y0 = 255, h = 72) {
    for (let i = 0; i < opts.length; i++) if (rectHit(x, y, { x: 50 + (i % 2) * 275, y: y0 + Math.floor(i / 2) * (h + 14), w: 255, h })) return i;
    return -1;
  }

  /* k-math-choice: 20 类数学选择题 */
  E['k-math-choice'] = (g, c) => {
    let st, q;
    function ask() { q = K.mathQuestion(c.topic || 'add10', Math.random, c.grade || 0); if (!q.choices) q.choices = K.numChoices(q.a); }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); g.hint('看题目，点出正确的答案吧！'); };
    g.onPointerDown = (x, y) => { if (st.end) return; const i = optionHit(x, y, q.choices); if (i >= 0) { kidStep(g, c, st, String(q.choices[i]) === String(q.a)); if (!st.end) ask(); } };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => {
      K.kidBg(ctx); K.kidTitle(ctx, '数学小课堂', `答对 ${st.correct}   ♥ ${st.lives}${c.limit ? `   ⏱ ${Math.max(0, c.limit - (g.time - st.t0)).toFixed(0)}s` : ''}`);
      K.kidQuestion(ctx, '数学小课堂', q.q, 0, 90, 125);
      optionCards(ctx, q.choices);
      K.progress(ctx, st.correct, c.target || 8);
    };
  };

  /* k-math-input: 屏幕数字键盘作答 */
  E['k-math-input'] = (g, c) => {
    let st, q, input = '';
    function ask() { q = K.mathQuestion(c.topic || 'add10', Math.random, c.grade || 0); input = ''; }
    function submit() { if (st.end) return; kidStep(g, c, st, input === String(q.a)); if (!st.end) ask(); }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); g.hint('用数字键盘输入答案，按 ✓ 提交'); };
    g.onKeyDown = (k) => {
      if (st.end) return;
      if (/^[0-9]$/.test(k) && input.length < 5) input += k;
      if (k === 'back') input = input.slice(0, -1);
      if (k === 'enter') submit();
    };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (let n = 0; n <= 9; n++) {
        const x0 = 110 + (n % 5) * 86, y0 = 265 + Math.floor(n / 5) * 76;
        if (rectHit(x, y, { x: x0, y: y0, w: 76, h: 64 })) { if (input.length < 5) input += String(n); g.beep(520, 0.04); return; }
      }
      if (rectHit(x, y, { x: 110, y: 417, w: 162, h: 44 })) input = input.slice(0, -1);
      if (rectHit(x, y, { x: 292, y: 417, w: 236, h: 44 })) submit();
    };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => {
      K.kidBg(ctx, 1); K.kidTitle(ctx, '数字键盘作答', `答对 ${st.correct}   ♥ ${st.lives}${c.limit ? `   ⏱ ${Math.max(0, c.limit - (g.time - st.t0)).toFixed(0)}s` : ''}`);
      K.kidCard(ctx, 70, 88, W - 140, 140, '#ffffff');
      centerText(ctx, q.q, 145, 34, '#2b3f6b');
      text(ctx, input + '▌', W / 2, 205, 28, '#4dabf7', 'center', '800');
      K.mascot(ctx, W - 98, 155, null, .65);
      for (let n = 0; n <= 9; n++) K.kidButton(ctx, 110 + (n % 5) * 86, 265 + Math.floor(n / 5) * 76, 76, 64, String(n), K.BRIGHT[(n + 2) % K.BRIGHT.length], 26);
      K.kidButton(ctx, 110, 417, 162, 44, '⌫ 删除', '#adb5bd', 17);
      K.kidButton(ctx, 292, 417, 236, 44, '✓ 提交答案', '#51cf66', 18);
    };
  };

  /* k-math-visual: 图示数数与算术 */
  E['k-math-visual'] = (g, c) => {
    const ICON = { fruit: '🍎', animal: '🐥', star: '⭐', balloon: '🎈', flower: '🌸', fish: '🐟', candy: '🍬', car: '🚗', shape: '🔺' }[c.topic || 'fruit'] || '🍎';
    let st, q;
    function ask() {
      const op = c.op || '+';
      const mx = Math.max(3, c.max || 10);
      if (op === '×' || op === 'groups') {
        const groups = randInt(2, Math.min(4, Math.max(2, Math.floor(mx / 2))));
        const per = randInt(2, Math.min(5, Math.max(2, Math.floor(mx / groups))));
        q = { icon: ICON, a: per, b: groups, op: '×', label: `每盒 ${per} 个，共 ${groups} 盒，一共几个？`, ans: per * groups };
      } else if (op === '÷' || op === 'share') {
        const per = randInt(2, Math.min(5, Math.max(2, Math.floor(mx / 2))));
        const groups = randInt(2, Math.min(4, Math.max(2, Math.floor(mx / per))));
        const total = per * groups;
        q = { icon: ICON, a: total, b: groups, op: '÷', label: `${total} 个平均分成 ${groups} 份，每份几个？`, ans: per };
      } else if (op === 'count' || op === 'more' || op === 'mix') {
        const a = randInt(2, mx), b = randInt(2, mx);
        if (op === 'more') {
          const ansTxt = a > b ? `左边 ${a} 个` : b > a ? `右边 ${b} 个` : '一样多';
          q = { icon: ICON, a, b, ans: ansTxt, label: '哪边更多？', choices: [`左边 ${a} 个`, `右边 ${b} 个`, '一样多'] };
        } else if (op === 'mix') {
          const pick = choice(['count', 'add', 'sub']);
          q = { icon: ICON, a, b, op: pick === 'sub' ? '-' : pick, label: pick === 'count' ? '数一数一共几个？' : pick === 'add' ? '一共有几个？' : '拿走右边的，剩几个？', ans: pick === 'add' ? a + b : pick === 'sub' ? Math.max(0, a - b) : a };
        } else q = { icon: ICON, a, b: 0, op: 'count', label: '数一数有几个？', ans: a };
      } else {
        const a = randInt(1, mx), b = randInt(1, op === '+' ? Math.max(1, mx - a) : a);
        q = { icon: ICON, a, b, op: op === '+' ? '+' : '-', label: op === '+' ? '两组加起来一共几个？' : '拿走一小组，还剩几个？', ans: op === '+' ? a + b : a - b };
      }
      if (!q.choices) q.choices = K.numChoices(q.ans, 4);
      q.choices = q.choices.map(String);
    }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; const i = optionHit(x, y, q.choices); if (i >= 0) { kidStep(g, c, st, String(q.choices[i]) === String(q.ans)); if (!st.end) ask(); } };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => {
      K.kidBg(ctx, 3); K.kidTitle(ctx, '看图学数学', `答对 ${st.correct}   ♥ ${st.lives}`);
      centerText(ctx, q.label, 70, 18, '#2b3f6b');
      K.kidCard(ctx, 40, 95, W - 80, 135, '#ffffff');
      // 按数量自适应分组网格，保证 12 个图案也不会互相重叠
      const grid = (count, cx, y0, maxW = 240) => {
        const cols = count <= 3 ? Math.max(1, count) : count <= 6 ? 3 : 4;
        const rows = Math.ceil(count / cols);
        const size = count <= 6 ? 32 : 28;
        const gapX = Math.min(48, maxW / cols);
        const gapY = rows > 2 ? 34 : 40;
        const x0 = cx - ((cols - 1) * gapX + size) / 2;
        for (let i = 0; i < count; i++) text(ctx, q.icon, x0 + (i % cols) * gapX, y0 + Math.floor(i / cols) * gapY, size);
      };
      const groupBoxes = (groups, per, bg, border) => {
        const gw = (W - 100) / groups, rows = Math.ceil(per / 3);
        const y0 = 166 - (rows - 1) * 17;
        for (let gi = 0; gi < groups; gi++) {
          const gx = 50 + gi * gw;
          fillRound(ctx, gx + 4, 118, gw - 8, 96, 10, bg, border, 1.5);
          for (let i = 0; i < per; i++) text(ctx, q.icon, gx + gw / 2 - ((Math.min(per, 3) - 1) * 34 + 26) / 2 + (i % 3) * 34, y0 + Math.floor(i / 3) * 34, 26);
        }
      };
      if (q.op === '×') {
        groupBoxes(q.b, q.a, '#f8fbff', '#dbe7ff');
      } else if (q.op === '÷') {
        groupBoxes(q.b, q.a / q.b, '#fffdf5', '#ffd43b');
      } else if (q.op === '+' || q.op === '-') {
        grid(q.a, 180, 145); text(ctx, q.op === '+' ? '+' : '−', 320, 160, 30, '#ff6b6b', 'center', '800'); grid(q.b, 460, 145);
      } else if (q.op === 'more') {
        grid(q.a, 180, 145); text(ctx, 'vs', 320, 160, 26, '#ff6b6b', 'center', '800'); grid(q.b, 460, 145);
      } else grid(q.a, 320, 145, 480);
      optionCards(ctx, q.choices, 255);
      K.progress(ctx, st.correct, c.target || 8, '#ffa94d');
    };
  };

  /* k-numberline: 数字轨道跳跃 */
  E['k-numberline'] = (g, c) => {
    let st, start, end, opLabel, opts;
    function ask() {
      const max = c.max || 20, op = c.op || '+';
      let a, b, target;
      if (op === 'countdown') { a = randInt(6, Math.min(max, 20)); b = randInt(2, Math.min(5, a)); target = a - b; opLabel = `从 ${a} 往回跳 ${b} 格，落在几？`; }
      else if (op === 'make10') { a = randInt(1, 9); b = 10 - a; target = 10; opLabel = `从 ${a} 跳到 10，要跳几格？`; }
      else if (op === 'next' || op === 'neighbor') { a = randInt(1, max - 2); b = op === 'next' ? 1 : choice([-1, 1]); target = a + b; opLabel = `${a} 的${b > 0 ? '后' : '前'}一个数是几？`; }
      else if (op === 'odd' || op === 'even') { a = randInt(2, max - 3); b = 2; target = a + b; opLabel = '跳 2 格落在哪个' + (op === 'odd' ? '单数' : '双数') + '？'; }
      else { b = c.step || randInt(2, Math.min(6, max / 3)); a = randInt(1, Math.max(1, max - b - 1)); const back = op === '-' && a > b; target = back ? a - b : Math.min(max, a + b); opLabel = `从 ${a} ${back ? '往回' : '向前'}跳 ${b} 格，落在几？`; }
      start = a; end = target;
      opts = op === 'make10' ? K.numChoices(b, 4) : K.numChoices(target, 4);
      st.correctAns = op === 'make10' ? b : target;
    }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; const i = optionHit(x, y, opts); if (i >= 0) { kidStep(g, c, st, opts[i] === st.correctAns); if (!st.end) ask(); } };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => {
      K.kidBg(ctx, 5); K.kidTitle(ctx, '数字跳跳乐', `答对 ${st.correct}   ♥ ${st.lives}`);
      centerText(ctx, opLabel, 68, 20, '#2b3f6b');
      K.kidCard(ctx, 30, 100, W - 60, 125, '#ffffff');
      const n = 9, cellW = (W - 100) / n;
      for (let i = 0; i < n; i++) {
        const val = clamp(start - 2 + i, 0, c.max || 20), x = 50 + i * cellW;
        fillRound(ctx, x, 135, cellW - 6, 56, 10, val === end ? '#51cf66' : val === start ? '#ffd43b' : '#e9f0fb');
        text(ctx, val, x + (cellW - 6) / 2, 163, 20, '#2b3f6b', 'center', '800');
        if (val === start) text(ctx, '🐸', x + (cellW - 6) / 2, 112, 24);
      }
      optionCards(ctx, opts, 255);
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* k-pinyin: 拼音认读 */
  E['k-pinyin'] = (g, c) => {
    let st, q;
    function ask() {
      const t = c.topic || 'char';
      let correct, pool, prompt;
      if (t === 'initial') { pool = ['b','p','m','f','d','t','n','l','g','k','h']; correct = choice(pool); prompt = `哪个是声母「${correct}」？`; }
      else if (t === 'final') { pool = ['a','o','e','i','u','ü','ai','ei','ao','ou']; correct = choice(pool); prompt = `找出韵母「${correct}」`; }
      else if (t === 'whole') { pool = ['zhi','chi','shi','ri','zi','ci','si','yi','wu','yu']; correct = choice(pool); prompt = `找出整体认读音节「${correct}」`; }
      else if (t === 'tone' || t === 'tone4') { const [ch, py] = choice(K.PINYIN); pool = ['ā','á','ǎ','à']; correct = py.slice(-1); prompt = `「${ch}」的声调是？`; }
      else if (t === 'reverse') { const [ch, py] = choice(K.PINYIN); pool = K.PINYIN.map(x => x[0]); correct = ch; prompt = `拼音「${py}」对应哪个汉字？`; }
      else if (t === 'picture') { const item = choice(K.BANK.fruit); pool = K.BANK.fruit.map(x => x[2]); correct = item[2]; prompt = `${item[0]} 的拼音是？`; }
      else {
        const bank = K.BANK[t] || K.BANK.fruit, item = choice(bank);
        pool = t === 'number' ? K.BANK.number.map(x => x[2]) : t === 'color' ? K.BANK.color.map(x => x[2]) : bank.map(x => x[2]);
        correct = item[2];
        prompt = t === 'number' ? `${item[0]}「${item[1]}」的拼音是？` : `${item[0]} ${item[1]} 的拼音是？`;
      }
      q = { prompt, correct, choices: choiceOptions(correct, pool, 4) };
    }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; const i = optionHit(x, y, q.choices); if (i >= 0) { kidStep(g, c, st, q.choices[i] === q.correct); if (!st.end) ask(); } };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => { K.kidBg(ctx, 2); K.kidTitle(ctx, '拼音小课堂', `答对 ${st.correct}   ♥ ${st.lives}`); K.kidQuestion(ctx, '拼音小课堂', q.prompt, 2, 92, 125); optionCards(ctx, q.choices); K.progress(ctx, st.correct, c.target || 8, '#b197fc'); };
  };

  /* k-hanzi: 识字小能手 */
  E['k-hanzi'] = (g, c) => {
    let st, q;
    function ask() {
      const t = c.topic || 'number';
      let correct, pool, prompt;
      if (t === 'antonym') { const [a, b] = choice(K.ANTONYMS); pool = K.ANTONYMS.flat(); correct = b; prompt = `「${a}」的反义词是？`; }
      else if (t === 'idiom') { const id = choice(K.IDIOMS); const i = randInt(0, 3); const blank = id[i]; pool = [...id, ...'天地人和山水风云'.split('')]; correct = blank; prompt = `补全成语：${id.slice(0, i)}□${id.slice(i + 1)}`; }
      else if (t === 'picture') { const item = choice(K.BANK.fruit); pool = K.BANK.fruit.map(x => x[1]); correct = item[1]; prompt = `${item[0]} 是哪个字？`; }
      else if (t === 'radical') { const pairs = [['氵','水'],['扌','手'],['艹','草'],['木','树'],['口',' mouth'],['亻','人']]; const p = choice(pairs); pool = pairs.map(x => x[0]); correct = p[0]; prompt = `「${p[1].replace(' mouth','口')}」的偏旁是？`; }
      else if (t === 'measure') { const pairs = [['个','🍎'],['只','🐱'],['辆','🚗'],['朵','🌸'],['条','🐟'],['本','📚']]; const p = choice(pairs); pool = pairs.map(x => x[0]); correct = p[0]; prompt = `一（  ）${p[1]}，填哪个量词？`; }
      else {
        const bank = K.BANK[t] || K.BANK.number;
        const item = choice(bank); pool = bank.map(x => x[1]); correct = item[1];
        prompt = `${item[0]} 代表哪个汉字？`;
      }
      q = { prompt, correct, choices: choiceOptions(correct, pool, 4) };
    }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; const i = optionHit(x, y, q.choices); if (i >= 0) { kidStep(g, c, st, q.choices[i] === q.correct); if (!st.end) ask(); } };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => { K.kidBg(ctx, 4); K.kidTitle(ctx, '识字小能手', `答对 ${st.correct}   ♥ ${st.lives}`); K.kidQuestion(ctx, '识字小能手', q.prompt, 4, 92, 125); optionCards(ctx, q.choices); K.progress(ctx, st.correct, c.target || 8, '#f06595'); };
  };

  /* k-antonym: 反义词与词语规律 */
  E['k-antonym'] = (g, c) => {
    let st, q;
    function ask() {
      const t = c.topic || 'size';
      let prompt, correct, pool;
      if (t === 'chain') { const arr = ['大小','多少','上下','左右','前后','来去','开关','高低']; const a = choice(arr); prompt = `接龙：「${a}」之后可以是？`; correct = a[1]; pool = [...new Set(arr.flat())]; }
      else if (t === 'aabb' || t === 'abab') { const arr = t === 'aabb' ? ['高高兴兴','开开心心','干干净净','明明白白'] : ['研究研究','讨论讨论','休息休息','打扫打扫']; const a = choice(arr); const i = randInt(0, 1); correct = a[i * 2]; pool = arr.map(x => x[0]); prompt = `补全：${a.slice(0, i * 2)}□${a.slice(i * 2 + 1)}`; }
      else if (t === 'synonym') { const arr = [['开心','快乐'],['美丽','漂亮'],['马上','立刻'],['认真','仔细'],['勇敢','大胆']]; const a = choice(arr); pool = arr.flat(); correct = a[1]; prompt = `「${a[0]}」的近义词是？`; }
      else if (t === 'picture') { const a = choice(K.ANTONYMS); pool = K.ANTONYMS.flat(); correct = a[1]; prompt = a[0] === '大' ? '🐘 对 🐭，大象是？' : a[0] === '热' ? '☀️ 对 ❄️，太阳是？' : `「${a[0]}」的反义词是？`; }
      else { const a = choice(K.ANTONYMS); pool = K.ANTONYMS.flat(); correct = a[1]; prompt = `「${a[0]}」的反义词是？`; }
      q = { prompt, correct, choices: choiceOptions(correct, pool, 4) };
    }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; const i = optionHit(x, y, q.choices); if (i >= 0) { kidStep(g, c, st, q.choices[i] === q.correct); if (!st.end) ask(); } };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => { K.kidBg(ctx, 0); K.kidTitle(ctx, '反义词与规律', `答对 ${st.correct}   ♥ ${st.lives}`); K.kidQuestion(ctx, '反义词与规律', q.prompt, 0, 92, 125); optionCards(ctx, q.choices); K.progress(ctx, st.correct, c.target || 8, '#ffa94d'); };
  };

  /* k-wordbuild: 点击字卡组成词语/成语 */
  E['k-wordbuild'] = (g, c) => {
    const WORDS = {
      word2: ['天空','大海','白云','小草','太阳','月亮','星星','花朵','小鸟','学校','朋友','快乐'],
      word3: ['苹果树','小猫咪','红太阳','绿草地','好朋友','做游戏','读故事','学画画','吃米饭','看图书'],
      idiom: K.IDIOMS, numidiom: ['一心一意','三心二意','四面八方','七上八下','九牛一毛','十全十美'],
      animalidiom: ['狐假虎威','画蛇添足','亡羊补牢','井底之蛙','对牛弹琴','守株待兔'],
      color3: ['红苹果','黄香蕉','蓝天空','绿树叶','白雪花','黑夜晚'],
      fruit3: ['甜苹果','大西瓜','紫葡萄','小草莓','香菠萝','黄芒果'],
      repeat: ['高高','大大','小小','多多','快快','慢慢','甜甜','轻轻'],
      anti4: ['大同小异','左顾右盼','前因后果','上行下效','里应外合','早出晚归'],
      syn4: ['欢天喜地','风和日丽','一心一意','兴高采烈','聚精会神'],
      poem: ['床前明月','春眠不觉','白日依山','举头望月','鹅鹅鹅曲','锄禾日当'],
      xiehou: ['外甥打灯','泥菩萨过','八仙过海','芝麻开花','哑巴吃黄','竹篮打水'],
      picture: ['红太阳','小猫咪','大苹果','蓝天空','长鼻子','绿叶子'],
      radical: ['江河湖海','花草树木','打拍提拉','说读讲话'],
      sentence: ['我爱学习','好好学习','天天向上','快乐成长'],
      polite: ['您好呀','谢谢你','对不起','没关系','请帮忙'],
      season: ['春暖花开','夏日炎炎','秋高气爽','冰天雪地'],
      dir3: ['左上角','正中间','右下方','前面走','后面跟'],
      verb: ['奔跑','跳跃','唱歌','画画','读书','写字'],
      mix: ['画蛇添足','守株待兔','红苹果','小猫咪','天天向上'],
    };
    let st, q;
    function ask() {
      const pool = WORDS[c.topic || 'word2'] || WORDS.word2;
      const word = choice(pool), letters = word.split('');
      q = { word, letters: shuffle(letters), picked: [] };
    }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); g.hint('按顺序点击字卡，拼出正确词语！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      const n = q.letters.length, bw = 84, gap = 12, sx = (W - (n * bw + (n - 1) * gap)) / 2;
      for (let i = 0; i < n; i++) if (rectHit(x, y, { x: sx + i * (bw + gap), y: 270, w: bw, h: 74 })) {
        if (q.picked.includes(i)) return;
        q.picked.push(i); g.beep(500 + q.picked.length * 60, 0.05, 'triangle');
        const built = q.picked.map(k => q.letters[k]).join('');
        if (built === q.word) { kidStep(g, c, st, true, `拼对了：${q.word} ⭐`); if (!st.end) ask(); return; }
        if (q.word.startsWith(built) === false) { kidStep(g, c, st, false, `拼错了，正确是「${q.word}」`); if (!st.end) ask(); return; }
        return;
      }
      if (rectHit(x, y, { x: 250, y: 370, w: 140, h: 42 })) q.picked = [];
    };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => {
      K.kidBg(ctx, 1); K.kidTitle(ctx, '拼字组词', `答对 ${st.correct}   ♥ ${st.lives}`);
      K.kidCard(ctx, 50, 90, W - 100, 130, '#ffffff');
      centerText(ctx, `把字卡排成正确词语`, 135, 20, '#2b3f6b');
      centerText(ctx, q.picked.map(k => q.letters[k]).join(' ') || '□ □ □', 185, 30, '#4dabf7');
      K.mascot(ctx, W - 92, 156, null, .68);
      const n = q.letters.length, bw = 84, gap = 12, sx = (W - (n * bw + (n - 1) * gap)) / 2;
      q.letters.forEach((ch, i) => K.kidButton(ctx, sx + i * (bw + gap), 270, bw, 74, q.picked.includes(i) ? '' : ch, K.BRIGHT[i % K.BRIGHT.length], 32, !q.picked.includes(i)));
      K.kidButton(ctx, 250, 370, 140, 42, '重选', '#adb5bd', 16);
      K.progress(ctx, st.correct, c.target || 8, '#f06595');
    };
  };

  /* k-en-choice: 英语选择题 */
  E['k-en-choice'] = (g, c) => {
    let st, q;
    function ask() {
      const t = c.topic || 'animal', bank = K.BANK[t] || K.BANK.animal;
      const item = choice(bank), mode = Math.random() < .5 ? 'cn2en' : 'pic2en';
      q = { mode, prompt: mode === 'cn2en' ? `「${item[1]}」的英文是？` : `${item[0]} 用英文怎么说？`, correct: item[2], choices: choiceOptions(item[2], bank.map(x => x[2]), 4) };
    }
    g.setup = () => { st = kidState(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; const i = optionHit(x, y, q.choices); if (i >= 0) { kidStep(g, c, st, q.choices[i] === q.correct); if (!st.end) ask(); } };
    g.update = () => kidTimer(g, c, st);
    g.render = (ctx) => { K.kidBg(ctx, 2); K.kidTitle(ctx, '英语选择乐园', `答对 ${st.correct}   ♥ ${st.lives}`); K.kidQuestion(ctx, '英语选择乐园', q.prompt, 2, 92, 125); optionCards(ctx, q.choices); K.progress(ctx, st.correct, c.target || 8, '#4dabf7'); };
  };
})();
