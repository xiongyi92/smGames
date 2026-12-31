/* 学科乐园共享题库与通用互动模板：物理 / 化学 / 语文 / 数学 / 美术 / 科学 */
window.SM.Edu = (function () {
  const { W, H, clamp, choice, shuffle, randInt, rectHit, text, centerText, fillRound } = SM;
  const K = SM.Kids;

  /* ---------- 学科题库 ---------- */
  const ELEMENTS = [
    ['H', '氢', '🎈'], ['He', '氦', '🎈'], ['O', '氧', '💨'], ['C', '碳', '🖤'],
    ['N', '氮', '🌬️'], ['Na', '钠', '🧂'], ['Cl', '氯', '🧪'], ['Ca', '钙', '🦴'],
    ['Fe', '铁', '⚙️'], ['Cu', '铜', '🟠'], ['Ag', '银', '🥈'], ['Au', '金', '🥇'],
    ['S', '硫', '🟡'], ['P', '磷', '🔥'], ['Mg', '镁', '✨'], ['Al', '铝', '🥫'],
    ['Si', '硅', '💻'], ['K', '钾', '🍌'], ['Zn', '锌', '🔩'], ['I', '碘', '💊'],
    ['F', '氟', '🦷'], ['Ne', '氖', '💡'], ['Li', '锂', '🔋'], ['Hg', '汞', '🌡️'],
  ];
  const MOLECULES = [
    { f: 'H₂O', n: '水', icon: '💧', atoms: { H: 2, O: 1 } },
    { f: 'CO₂', n: '二氧化碳', icon: '☁️', atoms: { C: 1, O: 2 } },
    { f: 'O₂', n: '氧气', icon: '💨', atoms: { O: 2 } },
    { f: 'H₂', n: '氢气', icon: '🎈', atoms: { H: 2 } },
    { f: 'NaCl', n: '食盐', icon: '🧂', atoms: { Na: 1, Cl: 1 } },
    { f: 'CH₄', n: '甲烷', icon: '🔥', atoms: { C: 1, H: 4 } },
    { f: 'NH₃', n: '氨气', icon: '🧪', atoms: { N: 1, H: 3 } },
    { f: 'CaCO₃', n: '碳酸钙', icon: '🪨', atoms: { Ca: 1, C: 1, O: 3 } },
    { f: 'Fe₂O₃', n: '氧化铁', icon: '🧱', atoms: { Fe: 2, O: 3 } },
    { f: 'C₆H₁₂O₆', n: '葡萄糖', icon: '🍇', atoms: { C: 6, H: 12, O: 6 } },
    { f: 'HCl', n: '盐酸', icon: '🧴', atoms: { H: 1, Cl: 1 } },
    { f: 'NaOH', n: '烧碱', icon: '🧼', atoms: { Na: 1, O: 1, H: 1 } },
  ];
  const COLOR_MIX = [
    ['红', '黄', '橙', '🟠'], ['蓝', '黄', '绿', '🟢'], ['红', '蓝', '紫', '🟣'],
    ['红', '白', '粉', '🌸'], ['蓝', '白', '浅蓝', '🩵'], ['黄', '白', '浅黄', '💛'],
    ['黑', '白', '灰', '🩶'], ['红', '绿', '棕', '🤎'], ['蓝', '红', '紫', '🟪'],
    ['黄', '蓝', '青', '🩵'], ['橙', '蓝', '棕', '🟤'], ['紫', '黄', '橄榄', '🫒'],
  ];
  const COLOR_HEX = {
    红: '#ff6b6b', 黄: '#ffd43b', 蓝: '#4dabf7', 绿: '#51cf66', 紫: '#b197fc',
    橙: '#ffa94d', 白: '#ffffff', 黑: '#343a40', 粉: '#f06595', 棕: '#a0522d',
    灰: '#adb5bd', 浅蓝: '#74c0fc', 浅黄: '#ffe066', 青: '#20c997', 橄榄: '#8fbc8f',
  };
  const PH_LEVELS = [
    { v: 2, name: '强酸', col: '#ff6b6b', icon: '🍋' },
    { v: 5, name: '弱酸', col: '#ffa94d', icon: '🍎' },
    { v: 7, name: '中性', col: '#51cf66', icon: '💧' },
    { v: 9, name: '弱碱', col: '#4dabf7', icon: '🧼' },
    { v: 12, name: '强碱', col: '#b197fc', icon: '🧴' },
  ];
  const POEMS = [
    ['床前明月光', '疑是地上霜', '静夜思'], ['举头望明月', '低头思故乡', '静夜思'],
    ['春眠不觉晓', '处处闻啼鸟', '春晓'], ['夜来风雨声', '花落知多少', '春晓'],
    ['白日依山尽', '黄河入海流', '登鹳雀楼'], ['欲穷千里目', '更上一层楼', '登鹳雀楼'],
    ['鹅鹅鹅', '曲项向天歌', '咏鹅'], ['白毛浮绿水', '红掌拨清波', '咏鹅'],
    ['锄禾日当午', '汗滴禾下土', '悯农'], ['谁知盘中餐', '粒粒皆辛苦', '悯农'],
    ['离离原上草', '一岁一枯荣', '赋得古原草送别'], ['野火烧不尽', '春风吹又生', '赋得古原草送别'],
    ['千山鸟飞绝', '万径人踪灭', '江雪'], ['孤舟蓑笠翁', '独钓寒江雪', '江雪'],
    ['两个黄鹂鸣翠柳', '一行白鹭上青天', '绝句'], ['窗含西岭千秋雪', '门泊东吴万里船', '绝句'],
    ['日照香炉生紫烟', '遥看瀑布挂前川', '望庐山瀑布'], ['飞流直下三千尺', '疑是银河落九天', '望庐山瀑布'],
    ['小荷才露尖尖角', '早有蜻蜓立上头', '小池'], ['接天莲叶无穷碧', '映日荷花别样红', '晓出净慈寺'],
  ];
  const RADICALS = [
    ['氵', '水', ['河', '湖', '海', '江', '洗', '泳']],
    ['扌', '手', ['打', '拍', '提', '拉', '推', '抱']],
    ['艹', '草', ['花', '草', '苗', '芽', '茶', '菜']],
    ['木', '树', ['树', '林', '森', '枝', '松', '柏']],
    ['口', '嘴', ['吃', '喝', '叫', '唱', '吹', '咬']],
    ['亻', '人', ['你', '他', '们', '休', '体', '做']],
    ['日', '太阳', ['明', '晴', '昨', '星', '时', '晚']],
    ['女', '女性', ['妈', '姐', '妹', '奶', '姑', '姨']],
    ['讠', '说话', ['说', '话', '读', '讲', '请', '谢']],
    ['钅', '金属', ['铁', '铜', '银', '钟', '钱', '钢']],
  ];
  const MEASURES = [
    ['只', '🐱', '小猫'], ['个', '🍎', '苹果'], ['辆', '🚗', '汽车'], ['朵', '🌸', '花朵'],
    ['条', '🐟', '小鱼'], ['本', '📚', '书本'], ['支', '✏️', '铅笔'], ['把', '☂️', '雨伞'],
    ['颗', '⭐', '星星'], ['棵', '🌳', '大树'], ['件', '👕', '衣服'], ['片', '🍃', '树叶'],
  ];
  const SENTENCES = [
    ['我', '爱', '吃', '苹果'], ['小鸟', '在', '天上', '飞'], ['太阳', '照', '着', '大地'],
    ['小猫', '喜欢', '玩', '毛线'], ['我们', '一起', '去', '学校'], ['妈妈', '给', '我', '讲故事'],
    ['春天', '来了', '花儿', '开了'], ['小鱼', '在', '水里', '游'], ['弟弟', '正在', '画', '图画'],
    ['我要', '认真', '学', '数学'],
  ];
  const ANIMALS = [
    ['🐶', '小狗', '陆地', '家养'], ['🐱', '小猫', '陆地', '家养'], ['🐼', '熊猫', '陆地', '野生'],
    ['🐟', '小鱼', '水中', '野生'], ['🐳', '鲸鱼', '水中', '野生'], ['🦅', '老鹰', '天空', '野生'],
    ['🐦', '小鸟', '天空', '野生'], ['🐸', '青蛙', '水陆', '野生'], ['🐢', '乌龟', '水陆', '野生'],
    ['🦋', '蝴蝶', '天空', '野生'], ['🐝', '蜜蜂', '天空', '野生'], ['🦁', '狮子', '陆地', '野生'],
    ['🐘', '大象', '陆地', '野生'], ['🐰', '兔子', '陆地', '家养'], ['🐴', '小马', '陆地', '家养'],
    ['🐙', '章鱼', '水中', '野生'],
  ];
  const PLANTS = [
    ['🌱', '种子'], ['🌿', '嫩芽'], ['🌿', '幼苗'], ['🌳', '大树'],
    ['🌸', '花朵'], ['🍎', '果实'], ['🍃', '叶子'], ['🌰', '种子'],
    ['根', '吸收水分'], ['茎', '输送养分'], ['叶', '制造养分'], ['花', '结出果实'],
  ];
  const WEATHER = [
    ['☀️', '晴天'], ['🌧️', '下雨'], ['⛈️', '雷雨'], ['❄️', '下雪'],
    ['☁️', '多云'], ['🌫️', '大雾'], ['💨', '大风'], ['🌈', '彩虹'],
    ['🌸', '春天'], ['☀️', '夏天'], ['🍂', '秋天'], ['⛄', '冬天'],
  ];
  const SPACE = [
    ['☀️', '太阳', '恒星'], ['🌍', '地球', '行星'], ['🌕', '月亮', '卫星'],
    ['🪐', '土星', '行星'], ['🔴', '火星', '行星'], ['🟡', '金星', '行星'],
    ['🔵', '海王星', '行星'], ['🛸', '飞碟', '人造'], ['🚀', '火箭', '人造'],
    ['👨‍🚀', '宇航员', '人类'], ['⭐', '星星', '恒星'], ['☄️', '彗星', '天体'],
  ];
  const PHYS_MATERIALS = [
    ['冰面', 0.04, '🧊'], ['木板', 0.25, '🪵'], ['地毯', 0.55, '🧶'], ['沙地', 0.8, '🏖️'],
  ];
  const PHYS_OBJECTS = [
    ['羽毛', 1, '🪶'], ['乒乓球', 2, '🏓'], ['小球', 4, '⚽'], ['石块', 7, '🪨'], ['铁球', 10, '⚙️'],
  ];
  const GEOM_SHAPES = [
    ['三角形', 3, '🔺'], ['正方形', 4, '🟦'], ['长方形', 4, '▭'],
    ['五边形', 5, '⬟'], ['六边形', 6, '⬢'], ['圆形', 0, '⭕'],
  ];

  /* ---------- 通用选择题模板：覆盖大多数语文/数学/科学/化学题型 ---------- */
  function quiz(g, cfg, makeQuestion, opts = {}) {
    const target = cfg.target || 8, lives = cfg.lives || 5, limit = cfg.limit || 0;
    const bgIdx = cfg.bg ?? 0, tag = cfg.tag || '学科小课堂', barColor = cfg.barColor || '#51cf66';
    let st, q;
    function ask() { q = makeQuestion(cfg); }
    g.setup = () => {
      st = { correct: 0, lives, done: 0, combo: 0, t0: g.time, end: false };
      g.setScore(0); ask();
      g.hint(cfg.tip || '看清题目，点出正确的答案吧！');
    };
    function answer(i) {
      if (st.end || i < 0 || i >= q.choices.length) return;
      const ok = String(q.choices[i]) === String(q.answer);
      K.feedback(g, ok, ok ? (cfg.okMsg || '答对啦！⭐') : (cfg.badMsg || `正确答案是「${q.answer}」`), ok ? st.combo + 1 : 0);
      if (ok) { st.correct++; st.combo++; g.addScore(10 + Math.min(st.combo, 5) * 2); }
      else { st.lives--; st.combo = 0; }
      st.done++;
      if (st.correct >= target) { st.end = true; g.finish(true, `太棒了！答对 ${st.correct} 题，得分 ${g.score} ⭐`); }
      else if (st.lives <= 0) { st.end = true; g.finish(false, `答对 ${st.correct} 题，再来一局吧！`); }
      else ask();
    }
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      const n = q.choices.length, cols = n <= 2 ? 1 : 2;
      const w = cols === 1 ? 440 : 255, gapX = cols === 1 ? 0 : 20;
      const totalW = cols * w + (cols - 1) * gapX, sx = (W - totalW) / 2;
      const y0 = opts.y0 || 252, h = opts.h || 72;
      for (let i = 0; i < n; i++) {
        const cx = sx + (i % cols) * (w + gapX), cy = y0 + Math.floor(i / cols) * (h + 14);
        if (rectHit(x, y, { x: cx, y: cy, w, h })) { answer(i); return; }
      }
    };
    g.onKeyDown = (k) => { if (/^[1-4]$/.test(k)) answer(Number(k) - 1); };
    g.update = () => { if (limit && !st.end && g.time - st.t0 >= limit) { st.end = true; g.finish(st.correct >= 3, `时间到！答对 ${st.correct} 题`); } };
    g.render = (ctx) => {
      K.kidBg(ctx, bgIdx);
      K.kidTitle(ctx, tag, `答对 ${st.correct}/${target}   ♥ ${st.lives}${limit ? `   ⏱ ${Math.max(0, limit - (g.time - st.t0)).toFixed(0)}s` : ''}`);
      K.kidQuestion(ctx, tag, q.prompt, bgIdx, 88, 136);
      if (q.emoji) text(ctx, q.emoji, W - 92, 150, 40);
      const n = q.choices.length, cols = n <= 2 ? 1 : 2;
      const w = cols === 1 ? 440 : 255, gapX = cols === 1 ? 0 : 20;
      const totalW = cols * w + (cols - 1) * gapX, sx = (W - totalW) / 2;
      const y0 = opts.y0 || 252, h = opts.h || 72;
      q.choices.forEach((v, i) => {
        const cx = sx + (i % cols) * (w + gapX), cy = y0 + Math.floor(i / cols) * (h + 14);
        K.kidButton(ctx, cx, cy, w, h, String(v), K.BRIGHT[i % K.BRIGHT.length], String(v).length > 8 ? 17 : 24);
        ctx.fillStyle = 'rgba(255,255,255,.92)';
        ctx.beginPath(); ctx.arc(cx + 21, cy + 19, 12, 0, 7); ctx.fill();
        text(ctx, 'ABCD'[i], cx + 21, cy + 19, 12, K.BRIGHT[i % K.BRIGHT.length], 'center', '800');
      });
      K.progress(ctx, st.correct, target, barColor);
    };
  }

  /* 出题工具：从候选池自动凑 4 个不重复选项 */
  function choices(answer, pool, n = 4) {
    const s = new Set([String(answer)]);
    const list = shuffle(pool.map(String));
    for (const v of list) { if (s.size >= n) break; s.add(v); }
    let g = 0;
    while (s.size < n && g++ < 30) s.add(String(answer) + '·' + g);
    return shuffle([...s]);
  }
  function pickTopic(cfg, key, fallback) { return cfg[key] || fallback; }

  return {
    ELEMENTS, MOLECULES, COLOR_MIX, COLOR_HEX, PH_LEVELS, POEMS, RADICALS, MEASURES,
    SENTENCES, ANIMALS, PLANTS, WEATHER, SPACE, PHYS_MATERIALS, PHYS_OBJECTS, GEOM_SHAPES,
    quiz, choices, pickTopic,
  };
})();
