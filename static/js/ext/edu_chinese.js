/* 学科乐园·语文王国：8 套互动识字、拼音、成语、古诗与句子引擎 */
(function () {
  const E = SM.Ext, K = SM.Kids, U = SM.Edu;
  const { randInt, choice, shuffle } = SM;
  const TONES = ['ā', 'á', 'ǎ', 'à'];
  const SYNONYMS = [['开心', '快乐'], ['美丽', '漂亮'], ['勇敢', '大胆'], ['仔细', '认真'],
    ['马上', '立刻'], ['喜欢', '喜爱'], ['安静', '宁静'], ['帮助', '帮忙']];

  /* y-pinyin-tone: 声调小课堂 */
  E['y-pinyin-tone'] = (g, c) => U.quiz(g, c, (cfg) => {
    const [ch, py] = choice(K.PINYIN);
    const base = py.replace(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g, (m) => ({ ā:'a',á:'a',ǎ:'a',à:'a',ē:'e',é:'e',ě:'e',è:'e',ī:'i',í:'i',ǐ:'i',ì:'i',ō:'o',ó:'o',ǒ:'o',ò:'o',ū:'u',ú:'u',ǔ:'u',ù:'u',ǖ:'ü',ǘ:'ü',ǚ:'ü',ǜ:'ü' }[m]));
    const tone = TONES[randInt(0, 3)];
    return { prompt: cfg.mode === 'reverse' ? `「${tone}」是第几声？` : `「${ch}」的拼音 ${base} 应选哪个声调？`,
      answer: cfg.mode === 'reverse' ? ['一声', '二声', '三声', '四声'][TONES.indexOf(tone)] : tone,
      choices: cfg.mode === 'reverse' ? ['一声', '二声', '三声', '四声'] : TONES, emoji: ch };
  }, { tag: '声调小课堂' });

  /* y-radical: 偏旁部首归类 */
  E['y-radical'] = (g, c) => U.quiz(g, c, (cfg) => {
    const [rad, mean, words] = choice(U.RADICALS);
    const w = choice(words), others = shuffle(U.RADICALS.filter(r => r[0] !== rad));
    if (cfg.mode === 'find') return { prompt: `「${w}」的偏旁部首是？`, answer: rad,
      choices: U.choices(rad, U.RADICALS.map(r => r[0])), emoji: w };
    return { prompt: `哪个字带有「${rad}」（${mean}）？`, answer: w,
      choices: U.choices(w, others.flatMap(r => r[2])), emoji: rad };
  }, { tag: '偏旁小能手' });

  /* y-idiom: 成语填字 */
  E['y-idiom'] = (g, c) => U.quiz(g, c, (cfg) => {
    const idiom = choice(K.IDIOMS), i = randInt(0, 3);
    const blank = idiom[i], pool = [...K.IDIOMS.join(''), ...'天地人和山水风云花鸟'.split('')];
    return { prompt: `补全成语：${idiom.slice(0, i)}□${idiom.slice(i + 1)}`,
      answer: blank, choices: U.choices(blank, pool), emoji: '📜' };
  }, { tag: '成语填空王' });

  /* y-poem: 古诗接句 */
  E['y-poem'] = (g, c) => U.quiz(g, c, () => {
    const [a, b, title] = choice(U.POEMS);
    return { prompt: `《${title}》：${a}，下一句是？`, answer: b,
      choices: U.choices(b, U.POEMS.map(x => x[1])), emoji: '🌙' };
  }, { tag: '古诗接龙' });

  /* y-measure: 量词搭配 */
  E['y-measure'] = (g, c) => U.quiz(g, c, () => {
    const [m, icon, name] = choice(U.MEASURES);
    return { prompt: `一（  ）${icon} ${name}，填哪个量词？`, answer: m,
      choices: U.choices(m, U.MEASURES.map(x => x[0])), emoji: icon };
  }, { tag: '量词小达人' });

  /* y-synonym: 近义词与反义词 */
  E['y-synonym'] = (g, c) => U.quiz(g, c, (cfg) => {
    if (cfg.mode === 'antonym') {
      const [a, b] = choice(K.ANTONYMS);
      return { prompt: `「${a}」的反义词是？`, answer: b,
        choices: U.choices(b, K.ANTONYMS.flat()), emoji: '🔁' };
    }
    const [a, b] = choice(SYNONYMS);
    return { prompt: `「${a}」的近义词是？`, answer: b,
      choices: U.choices(b, SYNONYMS.flat()), emoji: '🤝' };
  }, { tag: '词语对对碰' });

  /* y-sentence: 连词成句 */
  E['y-sentence'] = (g, c) => U.quiz(g, c, () => {
    const words = choice(U.SENTENCES), right = words.join('');
    const wrong = shuffle([...words]).join('');
    const pool = [right, wrong, shuffle([...words.slice(0, -1), words[words.length - 1]]).join(''), words.slice().reverse().join('')];
    const uniq = [...new Set(pool)];
    while (uniq.length < 4) uniq.push(shuffle([...words]).join('') + '。');
    return { prompt: `把词语排成通顺的句子：${shuffle(words).join(' / ')}`, answer: right,
      choices: shuffle(uniq.slice(0, 4)), emoji: '✏️' };
  }, { tag: '连词成句', y0: 240, h: 68 });

  /* y-reading: 看图识字与词语理解 */
  E['y-reading'] = (g, c) => U.quiz(g, c, (cfg) => {
    const topic = cfg.bank || 'fruit';
    const bank = K.BANK[topic] || K.BANK.fruit, item = choice(bank), i = randInt(1, 2);
    return { prompt: `${item[0]} 对应的${i === 1 ? '词语' : '英文'}是？`, answer: item[i],
      choices: U.choices(item[i], bank.map(x => x[i])), emoji: item[0] };
  }, { tag: '看图识字' });
})();
