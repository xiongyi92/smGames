/* 儿童引擎（二）：英语 3 套 + 认知 4 套 + 乐园 4 套，覆盖 220 款 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, fillRound, text, centerText, fillBg, Particles } = SM;
  const E = SM.Ext, K = SM.Kids;

  function state(g, c) { return { done: 0, correct: 0, lives: c.lives || 3, combo: 0, t0: g.time, end: false }; }
  function report(g, c, st) { g.reportStats({ correct: st.correct, wrong: st.done - st.correct, total: st.done }); }
  function step(g, c, st, ok, msg) {
    if (st.end) return;
    K.feedback(g, ok, msg, ok ? st.combo + 1 : 0);
    if (ok) { st.correct++; st.combo++; g.addScore(10 + (c.combo ? Math.min(st.combo, 5) * 2 : 0)); }
    else st.lives--;
    st.done++;
    if (st.correct >= (c.target || 8)) { st.end = true; report(g, c, st); g.finish(true, `真棒！得到 ${g.score} 颗星 ⭐`); }
    else if (st.lives <= 0) { st.end = true; report(g, c, st); g.finish(false, `答对 ${st.correct} 题，再试试吧！`); }
  }
  function tick(g, c, st) { if (c.limit && !st.end && g.time - st.t0 >= c.limit) { st.end = true; report(g, c, st); g.finish(st.correct >= 3, `时间到！答对 ${st.correct} 题`); } }
  function optsOf(correct, pool, n = 4) { const s = new Set([correct]); for (const v of shuffle(pool)) { if (s.size >= n) break; s.add(v); } return shuffle([...s]); }

  /* k-en-spell: 字母拼写 */
  E['k-en-spell'] = (g, c) => {
    let st, q, typed = '';
    function ask() {
      let pool = K.EN_WORDS;
      if (c.topic && K.BANK[c.topic]) pool = K.BANK[c.topic].map(x => x[2]);
      else if (c.minLen) pool = K.EN_WORDS.filter(w => w.length >= c.minLen && w.length <= c.maxLen);
      const word = choice(pool), letters = word.split('');
      if (c.mode === 'first' || c.mode === 'last') {
        const ans = c.mode === 'first' ? letters[0] : letters[letters.length - 1];
        q = { word, show: c.mode === 'first' ? '_' + word.slice(1) : word.slice(0, -1) + '_', ans,
          opts: optsOf(ans, 'abcdefghijklmnopqrstuvwxyz'.split(''), 4) };
        return;
      }
      q = { word, show: '', ans: word, letters: shuffle([...letters, ...'abcdefghijklmnopqrstuvwxyz'.split('')]).slice(0, 10) };
      if (!q.letters.includes(letters[0])) q.letters[0] = letters[0];
      q.letters = shuffle(q.letters);
      typed = '';
    }
    function submit() {
      if (st.end) return;
      step(g, c, st, typed === q.ans, typed === q.ans ? '拼写正确！⭐' : `正确拼写：${q.word}`);
      if (!st.end) ask();
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); g.hint('点击字母拼出单词，按 ✓ 提交'); };
    g.onKeyDown = (k) => {
      if (st.end) return;
      if (/^[a-z]$/.test(k)) {
        if (c.mode === 'first' || c.mode === 'last') { typed = k; submit(); }
        else if (typed.length < q.word.length) typed += k;
      }
      if (k === 'back') typed = typed.slice(0, -1);
      if (k === 'enter' && !q.show) submit();
    };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      if (q.opts) {
        for (let i = 0; i < q.opts.length; i++) if (rectHit(x, y, { x: 60 + i * 135, y: 265, w: 120, h: 72 })) { typed = q.opts[i]; submit(); return; }
        return;
      }
      for (let i = 0; i < q.letters.length; i++) if (rectHit(x, y, { x: 45 + (i % 5) * 112, y: 265 + Math.floor(i / 5) * 70, w: 100, h: 58 })) {
        if (typed.length < q.word.length) typed += q.letters[i]; g.beep(520, 0.04); return;
      }
      if (rectHit(x, y, { x: 100, y: 415, w: 150, h: 44 })) typed = typed.slice(0, -1);
      if (rectHit(x, y, { x: 270, y: 415, w: 270, h: 44 })) submit();
    };
    g.update = () => tick(g, c, st);
    g.render = (ctx) => {
      K.kidBg(ctx, 0); K.kidTitle(ctx, '英语拼写屋', `答对 ${st.correct}   ♥ ${st.lives}`);
      K.kidCard(ctx, 50, 88, W - 100, 140, '#ffffff');
      const item = K.BANK[c.topic] ? choice(K.BANK[c.topic]) : null;
      centerText(ctx, q.show ? `补全：${q.show}` : (item ? `${item[0]}  ${item[1]}` : '根据中文拼出英文'), 135, 22, '#2b3f6b');
      centerText(ctx, q.show ? (typed || '_') : (typed + '_'.repeat(Math.max(1, q.word.length - typed.length))), 190, 30, '#4dabf7');
      K.mascot(ctx, W - 92, 156, null, .65);
      if (q.opts) q.opts.forEach((v, i) => K.kidButton(ctx, 60 + i * 135, 265, 120, 72, v, K.BRIGHT[i], 30));
      else {
        q.letters.forEach((v, i) => K.kidButton(ctx, 45 + (i % 5) * 112, 265 + Math.floor(i / 5) * 70, 100, 58, v, K.BRIGHT[i % K.BRIGHT.length], 24));
        K.kidButton(ctx, 100, 415, 150, 44, '⌫ 删除', '#adb5bd', 16);
        K.kidButton(ctx, 270, 415, 270, 44, '✓ 提交', '#51cf66', 18);
      }
    };
  };

  /* k-en-pair: 中英配对翻卡 */
  E['k-en-pair'] = (g, c) => {
    let st, cards, first, lockT;
    function ask() {
      const bank = K.BANK[c.topic || 'animal'] || K.BANK.animal;
      const items = shuffle(bank).slice(0, 4);
      cards = shuffle([...items.map(it => ({ txt: it[2], key: it[2], en: true })), ...items.map(it => ({ txt: it[1], key: it[2], en: false }))]);
      first = null; lockT = 0;
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); g.hint('点一张英文卡和一张中文卡完成配对'); };
    g.onPointerDown = (x, y) => {
      if (st.end || lockT > 0) return;
      for (let i = 0; i < 8; i++) {
        const x0 = 70 + (i % 4) * 130, y0 = 140 + Math.floor(i / 4) * 130;
        if (!rectHit(x, y, { x: x0, y: y0, w: 115, h: 110 }) || cards[i].done) continue;
        if (first === null) { first = i; g.beep(520, 0.04); return; }
        const a = cards[first], b = cards[i];
        if (first === i) return;
        if (a.key === b.key && a.en !== b.en) {
          a.done = b.done = true; first = null; step(g, c, st, true, '配对成功！⭐');
          if (!st.end && cards.every(cd => cd.done)) ask();
        } else { step(g, c, st, false, '不是一对哦'); first = null; lockT = .35; }
        return;
      }
    };
    g.update = (dt) => { tick(g, c, st); if (lockT > 0) lockT -= dt; };
    g.render = (ctx) => {
      K.kidBg(ctx, 2); K.kidTitle(ctx, '中英连连看', `答对 ${st.correct}   ♥ ${st.lives}`);
      cards.forEach((cd, i) => {
        const x = 70 + (i % 4) * 130, y = 140 + Math.floor(i / 4) * 130;
        K.kidButton(ctx, x, y, 115, 110, cd.done ? '' : cd.txt, cd.done ? '#51cf66' : cd.en ? '#4dabf7' : '#ffa94d', cd.txt.length > 6 ? 15 : 22, !cd.done);
      });
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* k-en-abc: 字母顺序/大小写/元音 */
  E['k-en-abc'] = (g, c) => {
    const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
    let st, q;
    function ask() {
      const mode = c.mode || 'order';
      if (mode === 'case') { const ch = choice(ABC); q = { prompt: `找出「${ch}」的小写字母`, ans: ch.toLowerCase(), opts: optsOf(ch.toLowerCase(), ABC.map(x => x.toLowerCase())) }; }
      else if (mode === 'next') { const i = randInt(0, 24); q = { prompt: `${ABC[i]} 后面是哪个字母？`, ans: ABC[i + 1], opts: optsOf(ABC[i + 1], ABC) }; }
      else if (mode === 'prev') { const i = randInt(1, 25); q = { prompt: `${ABC[i]} 前面是哪个字母？`, ans: ABC[i - 1], opts: optsOf(ABC[i - 1], ABC) }; }
      else if (mode === 'vowel' || mode === 'consonant') { const set = mode === 'vowel' ? 'AEIOU'.split('') : ABC.filter(x => !'AEIOU'.includes(x)); q = { prompt: `哪个是${mode === 'vowel' ? '元音' : '辅音'}字母？`, ans: choice(set), opts: optsOf(choice(set), set, 4) }; if (!set.includes(q.ans)) q.ans = set[0]; q.opts = optsOf(q.ans, set, 4); }
      else if (mode === 'wordfirst') { const it = choice(K.BANK.animal); q = { prompt: `${it[0]} ${it[1]} (${it[2]}) 的首字母是？`, ans: it[2][0].toUpperCase(), opts: optsOf(it[2][0].toUpperCase(), ABC) }; }
      else if (mode === 'phonics') { const ch = choice(ABC); const it = K.BANK.animal.find(x => x[2][0].toUpperCase() === ch) || K.BANK.fruit[0]; q = { prompt: `哪个单词以字母 ${ch} 开头？`, ans: it[2], opts: optsOf(it[2], K.BANK.animal.concat(K.BANK.fruit).map(x => x[2])) }; }
      else if (mode === 'reverse') { const i = randInt(2, 25); q = { prompt: `倒着数：${ABC[i]}, ${ABC[i - 1]}, ?`, ans: ABC[i - 2], opts: optsOf(ABC[i - 2], ABC) }; }
      else if (mode === 'skip') { const i = randInt(0, 22); q = { prompt: `${ABC[i]}, ${ABC[i + 2]}, ?（隔一个）`, ans: ABC[i + 4], opts: optsOf(ABC[i + 4], ABC) }; }
      else {
        const start = c.start || 0, count = c.count || 6;
        const pool = ABC.slice(start, start + count);
        q = { prompt: `按字母顺序，下一个是？  ${pool.slice(0, 3).join(' ')} ...`, ans: choice(pool), opts: pool };
      }
      q.opts = q.opts || optsOf(q.ans, ABC);
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; const i = rectHit(x, y, { x: 60, y: 280, w: 260, h: 70 }) ? 0 : rectHit(x, y, { x: 320, y: 280, w: 260, h: 70 }) ? 1 : rectHit(x, y, { x: 60, y: 365, w: 260, h: 70 }) ? 2 : rectHit(x, y, { x: 320, y: 365, w: 260, h: 70 }) ? 3 : -1;
      if (i >= 0 && q.opts[i] !== undefined) { step(g, c, st, q.opts[i] === q.ans); if (!st.end) ask(); } };
    g.update = () => tick(g, c, st);
    g.render = (ctx) => { K.kidBg(ctx, 5); K.kidTitle(ctx, '字母小火车', `答对 ${st.correct}   ♥ ${st.lives}`); K.kidQuestion(ctx, '字母小火车', q.prompt, 5, 90, 130);
      q.opts.forEach((v, i) => K.kidButton(ctx, 60 + (i % 2) * 260, 280 + Math.floor(i / 2) * 85, 260, 70, v, K.BRIGHT[i % K.BRIGHT.length], 28));
      K.progress(ctx, st.correct, c.target || 8, '#b197fc'); };
  };

  /* k-color-shape: 颜色与形状认知 */
  E['k-color-shape'] = (g, c) => {
    const COL = ['#ef476f','#ffd43b','#4dabf7','#51cf66','#b197fc','#ffa94d'];
    const CNAME = ['红色','黄色','蓝色','绿色','紫色','橙色'];
    const SNAME = ['圆形','正方形','三角形','长方形','星形','心形'];
    let st, q;
    function ask() {
      const t = c.topic || 'red';
      let colorIdx = randInt(0, 5), shapeIdx = randInt(0, 5), prompt;
      if (t === 'circle') { shapeIdx = 0; prompt = '点击圆形 ⭕'; }
      else if (t === 'square') { shapeIdx = 1; prompt = '点击正方形 🟦'; }
      else if (t === 'triangle') { shapeIdx = 2; prompt = '点击三角形 🔺'; }
      else if (t === 'star') { shapeIdx = choice([4, 5]); prompt = `点击${SNAME[shapeIdx]}`; }
      else if (CNAME.includes(t)) { colorIdx = CNAME.indexOf(t); prompt = `点击${CNAME[colorIdx]}的图形`; }
      else if (t.startsWith('colormatch')) { colorIdx = randInt(0, 5); prompt = `找到${CNAME[colorIdx]}`; }
      else prompt = `点击${CNAME[colorIdx]}${SNAME[shapeIdx]}`;
      const choices = shuffle([0, 1, 2, 3].map(i => ({ color: i === 0 ? colorIdx : (colorIdx + i) % 6, shape: t.includes('shape') || t === 'circle' || t === 'square' || t === 'triangle' || t === 'star' ? (i === 0 ? shapeIdx : (shapeIdx + i) % 6) : shapeIdx })));
      q = { prompt, colorIdx, shapeIdx, choices, answer: 0 };
      // 保证正确答案在打乱后的索引
      q.answer = choices.findIndex(x => x.color === colorIdx && x.shape === (t.includes('shape') || ['circle','square','triangle','star'].includes(t) ? shapeIdx : shapeIdx));
      if (q.answer < 0) { choices[0] = { color: colorIdx, shape: shapeIdx }; q.answer = 0; }
    }
    function drawShape(ctx, shape, x, y, r, color) {
      ctx.fillStyle = color; ctx.beginPath();
      if (shape === 0) ctx.arc(x, y, r, 0, 7);
      else if (shape === 1 || shape === 3) ctx.rect(x - r, y - r * (shape === 1 ? 1 : .65), r * 2, r * 2 * (shape === 1 ? 1 : .65));
      else if (shape === 2) { ctx.moveTo(x, y - r); ctx.lineTo(x + r, y + r); ctx.lineTo(x - r, y + r); ctx.closePath(); }
      else if (shape === 4) { for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = i % 2 ? r * .45 : r; i ? ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); }
      else { ctx.moveTo(x, y + r); ctx.bezierCurveTo(x - r * 1.5, y - r * .4, x - r * .5, y - r * 1.2, x, y - r * .4); ctx.bezierCurveTo(x + r * .5, y - r * 1.2, x + r * 1.5, y - r * .4, x, y + r); ctx.closePath(); }
      ctx.fill();
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; q.choices.forEach((ch, i) => {
      if (rectHit(x, y, { x: 55 + (i % 2) * 270, y: 150 + Math.floor(i / 2) * 145, w: 245, h: 125 })) step(g, c, st, i === q.answer);
    }); if (!st.end) ask(); };
    g.update = () => tick(g, c, st);
    g.render = (ctx) => { K.kidBg(ctx, 3); K.kidTitle(ctx, '颜色与形状', `答对 ${st.correct}   ♥ ${st.lives}`); centerText(ctx, q.prompt, 105, 24, '#2b3f6b');
      q.choices.forEach((ch, i) => { const x = 55 + (i % 2) * 270, y = 150 + Math.floor(i / 2) * 145; K.kidCard(ctx, x, y, 245, 125, '#ffffff'); drawShape(ctx, ch.shape, x + 122, y + 62, 42, COL[ch.color]); });
      K.progress(ctx, st.correct, c.target || 8, '#51cf66'); };
  };

  /* k-count: 数一数 */
  E['k-count'] = (g, c) => {
    const item = c.item || '⭐', max = c.max || 10;
    let st, q;
    function ask() {
      const n = randInt(1, max);
      q = { n, opts: optsOf(n, Array.from({ length: Math.max(4, Math.min(max, 30)) }, (_, i) => i + 1), 4) };
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; for (let i = 0; i < 4; i++) if (rectHit(x, y, { x: 70 + i * 130, y: 320, w: 110, h: 76 })) { step(g, c, st, q.opts[i] === q.n); if (!st.end) ask(); return; } };
    g.update = () => tick(g, c, st);
    g.render = (ctx) => { K.kidBg(ctx); K.kidTitle(ctx, '数一数', `答对 ${st.correct}   ♥ ${st.lives}`); centerText(ctx, '一共有几个？点出正确数字', 70, 20, '#2b3f6b'); K.kidCard(ctx, 40, 95, W - 80, 190, '#ffffff');
      const cols = q.n > 16 ? 10 : 8, size = q.n > 16 ? 30 : 40;
      const gapX = q.n > 16 ? 50 : 64, gapY = q.n > 16 ? 46 : 66, startX = q.n > 16 ? 70 : 95;
      for (let i = 0; i < q.n; i++) text(ctx, item, startX + (i % cols) * gapX, 140 + Math.floor(i / cols) * gapY, size);
      q.opts.forEach((v, i) => K.kidButton(ctx, 70 + i * 130, 320, 110, 76, String(v), K.BRIGHT[i % K.BRIGHT.length], 30));
      K.progress(ctx, st.correct, c.target || 8, '#ffd43b'); };
  };

  /* k-category: 分类归纳/找不同类 */
  E['k-category'] = (g, c) => {
    const CATS = {
      fruitveg: [['🍎','🍌','🍇','🍓'], ['🥕','🥦','🍅','🥔']],
      animalplant: [['🐶','🐱','🐼','🐰'], ['🌳','🌸','🌻','🌲']],
      vehicle: [['🚗','🚌','🚲','🚂'], ['🍎','🐱','🎈','📚']],
      foodtoy: [['🍞','🍜','🍔','🍕'], ['🧸','🎈','⚽','🎲']],
      colorshape: [['🔴','🟡','🔵','🟢'], ['⭕','🔺','🟦','⭐']],
      habitat: [['🐟','🐳','🦈','🐙'], ['🐶','🐱','🐼','🐰']],
      fly: [['🐦','🦋','🐝','✈️'], ['🐶','🐱','🐢','🐘']],
      pet: [['🐶','🐱','🐰','🐹'], ['🦁','🐯','🐘','🦖']],
      clotheschool: [['👕','👖','👗','🧢'], ['📚','✏️','🎒','📏']],
      shape: [['⭕','🟦','🔺','⭐'], ['🔴','🟡','🔵','🟢']],
      taste: [['🍬','🍰','🍯','🍫'], ['🥬','🧂','🥒','🍋']],
      daynight: [['☀️','🌤️','🌈','🌻'], ['🌙','⭐','🦉','🛏️']],
      season: [['🌸','🌷','🌼','🦋'], ['❄️','⛄','🧣','☃️']],
      jobtool: [['👨‍⚕️','👩‍🏫','👨‍🍳','👮'], ['🩺','📚','🍳','🚓']],
      sport: [['⚽','🏀','🏓','🎾'], ['📚','✏️','🎹','🖌️']],
      music: [['🎹','🎸','🥁','🎻'], ['⚽','🏀','🚗','🍎']],
    };
    let st, q;
    function ask() {
      const groups = CATS[c.cats] || CATS.fruitveg;
      const main = choice(groups), other = choice(groups.filter(x => x !== main));
      const odd = c.mode === 'same' ? false : true;
      const list = shuffle([...main.slice(0, 3), choice(other)]);
      q = { list, ans: list.findIndex(v => !main.includes(v)), prompt: '找出不属于同一类的一个！' };
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; for (let i = 0; i < 4; i++) if (rectHit(x, y, { x: 60 + (i % 2) * 265, y: 150 + Math.floor(i / 2) * 130, w: 240, h: 110 })) { step(g, c, st, i === q.ans); if (!st.end) ask(); return; } };
    g.update = () => tick(g, c, st);
    g.render = (ctx) => { K.kidBg(ctx, 4); K.kidTitle(ctx, '分类小达人', `答对 ${st.correct}   ♥ ${st.lives}`); centerText(ctx, q.prompt, 110, 22, '#2b3f6b');
      q.list.forEach((v, i) => K.kidButton(ctx, 60 + (i % 2) * 265, 150 + Math.floor(i / 2) * 130, 240, 110, v, K.BRIGHT[(i * 2 + 1) % K.BRIGHT.length], 48, true));
      K.progress(ctx, st.correct, c.target || 8, '#ffa94d'); };
  };

  /* k-compare: 比大小/长短/轻重 */
  E['k-compare'] = (g, c) => {
    let st, q;
    function ask() {
      const attr = c.attr || 'size';
      const mx = Math.max(10, c.max || 50);
      let a, b, label, mode;
      if (attr === 'num' || attr === 'price' || attr === 'age' || attr === 'max' || attr === 'min') { a = randInt(1, mx); b = randInt(1, mx); while (a === b) b = randInt(1, mx); mode = 'num'; label = attr === 'price' ? '哪个价格更高？' : attr === 'age' ? '谁年龄更大？' : (attr === 'min' ? '哪个数字更小？' : '哪个数字更大？'); }
      else if (attr === 'count') { a = randInt(2, 9); b = randInt(2, 9); while (a === b) b = randInt(2, 9); mode = 'count'; label = '哪边数量更多？'; }
      else if (attr === 'length' || attr === 'height' || attr === 'longest') { a = randInt(60, 180); b = randInt(60, 180); while (Math.abs(a - b) < 20) b = randInt(60, 180); mode = 'bar'; label = attr === 'height' ? '哪边更高？' : '哪边更长？'; }
      else { a = randInt(20, 90); b = randInt(20, 90); while (Math.abs(a - b) < 15) b = randInt(20, 90); mode = 'circle'; label = attr === 'weight' ? '哪个更重？' : '哪个更大？'; }
      const smaller = attr === 'min';
      q = { a, b, mode, label, ans: smaller ? (a < b ? 0 : 1) : (a > b ? 0 : 1) };
    }
    g.setup = () => { st = state(g, c); g.setScore(0); ask(); };
    g.onPointerDown = (x, y) => { if (st.end) return; if (rectHit(x, y, { x: 50, y: 145, w: 250, h: 220 })) step(g, c, st, q.ans === 0); else if (rectHit(x, y, { x: 340, y: 145, w: 250, h: 220 })) step(g, c, st, q.ans === 1); if (!st.end) ask(); };
    g.update = () => tick(g, c, st);
    g.render = (ctx) => {
      K.kidBg(ctx, 5); K.kidTitle(ctx, '比一比', `答对 ${st.correct}   ♥ ${st.lives}`); centerText(ctx, q.label, 105, 24, '#2b3f6b');
      [0, 1].forEach(side => {
        const x = 50 + side * 290, val = side ? q.b : q.a, color = K.BRIGHT[(side * 2 + 1) % K.BRIGHT.length];
        K.kidCard(ctx, x, 145, 250, 220, '#ffffff');
        if (q.mode === 'num') { const txt = String(val); centerText(ctx, txt, 255, txt.length > 5 ? 32 : txt.length > 4 ? 40 : txt.length > 3 ? 50 : 60, color); }
        else if (q.mode === 'count') { for (let i = 0; i < val; i++) text(ctx, '🍓', x + 40 + (i % 4) * 52, 190 + Math.floor(i / 4) * 55, 32); }
        else if (q.mode === 'bar') fillRound(ctx, x + 125 - 35, 350 - val * 1.1, 70, val * 1.1, 10, color);
        else { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + 125, 255, val * .95, 0, 7); ctx.fill(); }
      });
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* k-pairmem: 儿童翻牌乐园 */
  E['k-pairmem'] = (g, c) => {
    const THEMES = { fruit: K.BANK.fruit.map(x => x[0]), animal: K.BANK.animal.map(x => x[0]), color: K.BANK.color.map(x => x[0]),
      number: ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'], shape: K.SHAPE_ICON,
      vehicle: K.BANK.vehicle.map(x => x[0]), flower: K.BANK.flower.map(x => x[0]), ocean: K.BANK.ocean.map(x => x[0]),
      space: K.BANK.space.map(x => x[0]), dino: K.BANK.dino.map(x => x[0]), music: K.BANK.music.map(x => x[0]),
      sport: K.BANK.sport.map(x => x[0]), job: K.BANK.job.map(x => x[0]), weather: K.BANK.nature.map(x => x[0]),
      emoji: ['😀','🥳','😎','🤖','👻','🎃','🦄','🐙','🌈','⭐','🔥','💎'],
      hanzi: ['大','小','山','水','日','月','花','草','人','口','手','目'], en: ['A','B','C','D','E','F','G','H','I','J','K','L'] };
    const cols = c.cols || 4, rows = c.rows || 3, total = cols * rows;
    let deck, open, matched, first, lockT, flips;
    g.setup = () => {
      const pool = shuffle(THEMES[c.theme] || THEMES.emoji);
      const items = []; for (let i = 0; i < total / 2; i++) items.push(pool[i % pool.length], pool[i % pool.length]);
      deck = shuffle(items); open = Array(total).fill(false); matched = Array(total).fill(false); first = null; lockT = 0; flips = 0; g.setScore(0);
    };
    g.onPointerDown = (x, y) => {
      if (lockT > 0) return;
      const s = Math.min(92, Math.floor(380 / cols)), ox = (W - cols * s) / 2, oy = 86;
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
      const i = cy * cols + cx; if (open[i] || matched[i]) return;
      open[i] = true; flips++; g.beep(560, 0.05, 'triangle');
      if (first === null) { first = i; return; }
      const a = first; first = null;
      if (deck[a] === deck[i]) {
        matched[a] = matched[i] = true; g.addScore(20); g.beep(780, 0.1, 'triangle');
        const done = matched.every(Boolean);
        const pairs = matched.filter(Boolean).length / 2;
        g.celebrate({ x: ox + (i % cols) * s + s / 2, y: oy + Math.floor(i / cols) * s + s / 2,
          text: done ? '全部配对成功！🎉' : '配对成功！⭐', combo: pairs, light: !done, big: done });
        if (done) { g.reportStats({ correct: total / 2, total: total / 2, wrong: 0 }); g.finish(true, `用了 ${flips} 次翻牌，全部配对成功！⭐`); }
      } else lockT = .7;
    };
    g.update = (dt) => { if (lockT > 0) { lockT -= dt; if (lockT <= 0) open.fill(false); } };
    g.render = (ctx) => {
      K.kidBg(ctx, Math.floor(g.time / 8)); K.kidTitle(ctx, '翻牌乐园', `翻牌 ${flips}   配对 ${matched.filter(Boolean).length / 2}/${total / 2}`);
      const s = Math.min(92, Math.floor(380 / cols)), ox = (W - cols * s) / 2, oy = 86;
      deck.forEach((v, i) => { const x = ox + (i % cols) * s, y = oy + Math.floor(i / cols) * s;
        K.kidButton(ctx, x + 3, y + 3, s - 6, s - 6, open[i] || matched[i] ? v : '❔', matched[i] ? '#51cf66' : (open[i] ? '#4dabf7' : K.BRIGHT[(i + 1) % K.BRIGHT.length]), s * .42, true); });
    };
  };

  /* k-jigsaw: 儿童交换拼图 */
  E['k-jigsaw'] = (g, c) => {
    const n = c.n || 3, theme = c.theme || '🌈', s = Math.min(120, Math.floor(360 / n)), ox = (W - n * s) / 2, oy = 82;
    let tiles, first, moves;
    g.setup = () => { tiles = shuffle(Array.from({ length: n * n }, (_, i) => i)); first = null; moves = 0; g.setScore(0); g.hint('点两张图块交换位置，拼回完整图案'); };
    g.onPointerDown = (x, y) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      const i = cy * n + cx;
      if (first === null) { first = i; g.beep(520, 0.04); return; }
      if (first === i) { first = null; return; }
      [tiles[first], tiles[i]] = [tiles[i], tiles[first]]; first = null; moves++; g.beep(660, 0.05, 'triangle');
      if (tiles.every((v, k) => v === k)) {
        g.setScore(Math.max(50, 300 - moves * 5));
        g.celebrate({ text: '拼图完成！🎉', combo: 3, big: true });
        g.finish(true, `${moves} 步拼好啦！⭐`);
      }
    };
    g.render = (ctx) => {
      K.kidBg(ctx, 2); K.kidTitle(ctx, '儿童拼图屋', `步数 ${moves}`);
      tiles.forEach((v, i) => {
        const x = ox + (i % n) * s, y = oy + Math.floor(i / n) * s;
        K.kidCard(ctx, x + 2, y + 2, s - 4, s - 4, first === i ? '#fff0f3' : (v % 2 ? '#eef4ff' : '#ffffff'), first === i ? '#ff6b6b' : '#c8d8f0', 12, first === i ? 4 : 2);
        text(ctx, theme, x + s / 2, y + s / 2 - 6, s * .48);
        text(ctx, String(v + 1), x + s / 2, y + s - 20, 13, '#8fa2c4', 'center', '700');
      });
    };
  };

  /* k-maze: 儿童迷宫探险 */
  E['k-maze'] = (g, c) => {
    const cols = c.cols || 9, rows = c.rows || 7;
    let grid, s, ox, oy, px, py, goal, stars, t0;
    function gen() {
      const a = Array.from({ length: rows }, () => Array(cols).fill(1)), st = [[1, 1]]; a[1][1] = 0;
      while (st.length) {
        const [x, y] = st[st.length - 1];
        const opts = shuffle([[2,0],[-2,0],[0,2],[0,-2]]).filter(([dx, dy]) => x + dx > 0 && x + dx < cols - 1 && y + dy > 0 && y + dy < rows - 1 && a[y + dy][x + dx] === 1);
        if (!opts.length) { st.pop(); continue; }
        const [dx, dy] = opts[0]; a[y + dy / 2][x + dx / 2] = 0; a[y + dy][x + dx] = 0; st.push([x + dx, y + dy]);
      }
      return a;
    }
    g.setup = () => {
      grid = gen(); s = Math.floor(Math.min(540 / cols, 370 / rows)); ox = (W - cols * s) / 2; oy = 76;
      px = 1; py = 1; goal = { x: cols - 2, y: rows - 2 }; t0 = g.time;
      const cells = []; for (let y = 1; y < rows - 1; y++) for (let x = 1; x < cols - 1; x++) if (!grid[y][x] && !(x === 1 && y === 1) && !(x === goal.x && y === goal.y)) cells.push({ x, y });
      stars = shuffle(cells).slice(0, 3);
      g.setScore(0);
    };
    g.onKeyDown = (k) => {
      const m = { left: [-1,0], right: [1,0], up: [0,-1], down: [0,1] }; if (!m[k]) return;
      const nx = px + m[k][0], ny = py + m[k][1];
      if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || grid[ny][nx]) return;
      px = nx; py = ny; g.beep(540, 0.03, 'triangle', .04);
      stars = stars.filter(st => {
        if (st.x === px && st.y === py) {
          g.addScore(30); g.beep(820, 0.08);
          g.celebrate({ x: ox + px * s + s / 2, y: oy + py * s + s / 2, text: '找到星星！⭐', light: true });
          return false;
        }
        return true;
      });
      if (px === goal.x && py === goal.y) {
        g.setScore(g.score + 100 + Math.max(0, 100 - Math.floor(g.time - t0) * 3));
        g.celebrate({ text: '到达终点啦！🎉', combo: 3, big: true });
        g.finish(true, '到达终点啦！⭐');
      }
    };
    g.render = (ctx) => {
      K.kidBg(ctx, 3); K.kidTitle(ctx, '迷宫探险', `星星 ${3 - stars.length}/3   用时 ${(g.time - t0).toFixed(1)}s`);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const X = ox + x * s, Y = oy + y * s;
        fillRound(ctx, X + 1, Y + 3, s - 2, s - 2, 7, 'rgba(60,96,160,.12)');
        fillRound(ctx, X + 1, Y + 1, s - 2, s - 2, 7, grid[y][x] ? '#8ecae6' : '#ffffff', '#d7e8f5', 1.5);
        if (grid[y][x]) fillRound(ctx, X + 5, Y + 4, s - 10, Math.max(3, s * .18), 3, 'rgba(255,255,255,.45)');
      }
      stars.forEach(st => text(ctx, '⭐', ox + st.x * s + s / 2, oy + st.y * s + s / 2, s * .55));
      text(ctx, c.goal || '🎁', ox + goal.x * s + s / 2, oy + goal.y * s + s / 2, s * .6);
      text(ctx, c.hero || '🐰', ox + px * s + s / 2, oy + py * s + s / 2, s * .6);
    };
  };

  /* k-paint-trace: 涂色 / 描摹 / 自由画板 */
  E['k-paint-trace'] = (g, c) => {
    const COL = ['#ff6b6b','#ffa94d','#ffd43b','#51cf66','#4dabf7','#b197fc','#f06595','#343a40'];
    let color = 0, cells, strokes, curStroke, points;
    function shapePoints(shape) {
      const cx = W / 2, cy = 240, r = 110, arr = [];
      if (shape === 'circle' || shape === 'heart' || shape === 'star') {
        const n = 64;
        for (let i = 0; i <= n; i++) {
          const a = i / n * Math.PI * 2;
          if (shape === 'circle') arr.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
          else if (shape === 'star') { const rr = i % 8 < 4 ? r : r * .5; arr.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
          else arr.push([cx + 16 * Math.sin(a) ** 3, cy - (13 * Math.cos(a) - 5 * Math.cos(2*a) - 2 * Math.cos(3*a) - Math.cos(4*a)) * 7]);
        }
      } else if (shape === 'num15' || shape === 'num610' || shape === 'abcde' || shape === 'fghij') {
        const chars = shape === 'num15' ? '12345' : shape === 'num610' ? '678910' : shape === 'abcde' ? 'ABCDE' : 'FGHIJ';
        return { chars };
      } else {
        for (let i = 0; i <= 4; i++) arr.push([cx - r + i * r / 2, cy - r]);
        for (let i = 1; i <= 4; i++) arr.push([cx + r, cy - r + i * r / 2]);
        for (let i = 1; i <= 4; i++) arr.push([cx + r - i * r / 2, cy + r]);
        for (let i = 1; i <= 4; i++) arr.push([cx - r, cy + r - i * r / 2]);
      }
      return { arr };
    }
    g.setup = () => {
      const mode = c.mode || 'paint';
      if (mode === 'paint') {
        cells = Array.from({ length: 16 }, () => Array(10).fill(-1)); // 10×16 涂色格
        const sh = c.shape || 'sun';
        // 预置图案轮廓（以格子标记）
        for (let y = 0; y < 16; y++) for (let x = 0; x < 10; x++) {
          const dx = x - 4.5, dy = y - 7.5;
          let inside = false;
          if (sh === 'sun' || sh === 'circle' || sh === 'flower') inside = dx * dx + dy * dy < 13;
          else if (sh === 'heart') inside = Math.abs(dx) < 4 && dy < 4 && (Math.abs(dx) + Math.abs(dy) < 7 || dy < 0);
          else if (sh === 'star') inside = Math.abs(dx) + Math.abs(dy) < 6 || (Math.abs(dx) < 2 && Math.abs(dy) < 6) || (Math.abs(dy) < 1.6 && Math.abs(dx) < 6);
          else if (sh === 'house') inside = (Math.abs(dx) < 3.5 && dy > -1 && dy < 6) || Math.abs(dx) + (dy + 1) < 5;
          else inside = Math.abs(dx) < 3.5 && Math.abs(dy) < 5;
          cells[y][x] = inside ? 0 : -2;
        }
        g.setScore(0); g.hint('选颜色，点击格子给图案涂上漂亮颜色！');
      } else {
        strokes = []; curStroke = null; points = shapePoints(c.shape || 'circle');
        g.setScore(0); g.hint(mode === 'free' ? '自由画板：拖动画出你的作品！' : '沿着虚线描一描，尽量不偏离！');
      }
    };
    g.onPointerDown = (x, y) => {
      if ((c.mode || 'paint') === 'paint') {
        if (y > 390 && y < 460 && x > 60 && x < W - 60) { color = clamp(Math.floor((x - 60) / 65), 0, 7); g.beep(520, 0.04); return; }
        const cw = 40, ch = 20, ox = (W - 10 * cw) / 2, oy = 70;
        const gx = Math.floor((x - ox) / cw), gy = Math.floor((y - oy) / ch);
        if (gx >= 0 && gx < 10 && gy >= 0 && gy < 16 && cells[gy][gx] === 0) { cells[gy][gx] = color + 1; g.addScore(2); g.beep(600 + color * 40, 0.03); }
      } else { curStroke = [[x, y]]; strokes.push(curStroke); }
    };
    g.onPointerMove = (x, y) => { if (curStroke) curStroke.push([x, y]); };
    g.onPointerUp = () => {
      if (curStroke && curStroke.length > 5 && c.mode !== 'free' && points.arr) {
        let hit = 0;
        curStroke.forEach(([x, y]) => { if (points.arr.some(([px, py]) => dist(x, y, px, py) < 28)) hit++; });
        const rate = hit / curStroke.length;
        if (rate > .5) { g.addScore(50); K.feedback(g, true, '描得真棒！⭐'); } else K.feedback(g, false, '再沿着虚线仔细描一描～');
      }
      curStroke = null;
    };
    g.render = (ctx) => {
      K.kidBg(ctx, 1); K.kidTitle(ctx, c.mode === 'free' ? '自由画板' : c.mode === 'trace' ? '描摹练习' : '快乐涂色', `得分 ${g.score}`);
      if ((c.mode || 'paint') === 'paint') {
        const cw = 40, ch = 20, ox = (W - 10 * cw) / 2, oy = 70;
        for (let y = 0; y < 16; y++) for (let x = 0; x < 10; x++) {
          const v = cells[y][x], X = ox + x * cw, Y = oy + y * ch;
          if (v === -2) continue;
          ctx.fillStyle = v > 0 ? COL[v - 1] : '#ffffff';
          ctx.fillRect(X, Y, cw - 1, ch - 1);
          ctx.strokeStyle = '#dce6f7'; ctx.strokeRect(X, Y, cw - 1, ch - 1);
        }
        COL.forEach((col, i) => fillRound(ctx, 60 + i * 65, 405, 56, 44, 10, col, i === color ? '#2b3f6b' : '#ffffff', i === color ? 4 : 2));
      } else {
        K.kidCard(ctx, 30, 65, W - 60, 330, '#ffffff');
        if (points.chars) points.chars.split('').forEach((ch, i) => { text(ctx, ch, 110 + i * 105, 220, 90, '#dbe5f7', 'center', '800'); });
        else if (points.arr) {
          ctx.strokeStyle = '#cbd8ee'; ctx.lineWidth = 4; ctx.setLineDash([8, 8]); ctx.beginPath();
          points.arr.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = COL[color];
        strokes.forEach(st => { if (st.length < 2) return; ctx.beginPath(); st.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); });
        COL.forEach((col, i) => fillRound(ctx, 60 + i * 65, 410, 56, 42, 10, col, i === color ? '#2b3f6b' : '#ffffff', i === color ? 4 : 2));
      }
    };
  };
})();
