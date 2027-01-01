/* 学科乐园·生物乐园（44 套引擎）：
 * 动物 9：住哪里 / 吃什么 / 宝宝 / 体表 / 运动 / 类别 / 猜谜 / 叫声 / 动物之最
 * 植物 9：类型 / 种子传播 / 用途 / 器官作用 / 生长顺序 / 叶子 / 花与果实 / 生长环境 / 植物繁殖
 * 人体 9：器官本领 / 感觉器官 / 消化顺序 / 成长顺序 / 骨骼 / 血液 / 呼吸 / 牙齿 / 大脑与神经
 * 微观 8：细胞结构 / 动植物细胞 / 微生物类别 / 微生物识别 / 显微镜步骤 / 洗手卫生 / 病毒 / 遗传
 * 生态 9：生态角色 / 生态系统 / 食物链 / 生命周期 / 适应本领 / 动物行为 / 保护环境 / 生态平衡 / 食物网
 */
(function () {
  const E = SM.Ext, K = SM.Kids, U = SM.Edu, B = SM.Bio;
  const { W, H, clamp, choice, shuffle, randInt, rectHit, text, fillRound } = SM;

  /* ---------- 通用选择题封装 ---------- */
  function quiz(g, c, tag, make) {
    U.quiz(g, Object.assign({ tag, barColor: '#51cf66' }, c), make);
  }
  function opts3(list) { return shuffle(list.slice()); }
  /* 从题库数组 [prompt, answer, emoji?] 中随机出题，选项取自全部答案 */
  function qsQuiz(g, c, tag, QS) {
    quiz(g, c, tag, () => {
      const it = choice(QS);
      const p = it[0];
      return { prompt: p, emoji: p.length <= 12 && it[2] ? it[2] : '', answer: it[1], choices: U.choices(it[1], QS.map(x => x[1]), 4) };
    });
  }

  /* ---------- 局部题库 ---------- */
  const PLANT_PARTS = [
    ['根', '吸收水分和养料'], ['茎', '输送水分和养料'], ['叶', '制造养分'],
    ['花', '开花后结出果实'], ['果实', '保护种子'], ['种子', '长成新的植物'],
  ];
  const QS_LEAF = [
    ['植物靠哪个器官制造养分？', '叶子'], ['光合作用会释放什么气体？', '氧气'],
    ['光合作用需要吸收什么气体？', '二氧化碳'], ['叶子里的绿色物质是什么？', '叶绿素'],
    ['植物吸收水分主要靠哪里？', '根'], ['光合作用需要什么提供能量？', '阳光'],
  ];
  const QS_FLOWER = [
    ['花凋谢后会长成什么？', '果实'], ['果实里藏着什么？', '种子'],
    ['帮花传播花粉的昆虫是？', '蜜蜂'], ['花粉落到雌蕊上叫什么？', '传粉'],
    ['桃花凋谢后会结出什么？', '桃子'],
  ];
  const QS_PLANT_HABITAT = [
    ['仙人掌最适合长在哪里？', '沙漠'], ['荷花最适合长在哪里？', '池塘'],
    ['松树最适合长在哪里？', '山地'], ['椰子树最适合长在哪里？', '海边'],
    ['蒲公英最适合长在哪里？', '草地'], ['水稻最适合长在哪里？', '水田'],
  ];
  const QS_BONE = [
    ['骨骼的主要作用是什么？', '支撑身体'], ['骨头和骨头连接的地方叫？', '关节'],
    ['手臂弯曲靠什么拉动骨头？', '肌肉'], ['人体最长的骨头是？', '大腿骨'],
    ['保护大脑的骨头是？', '头骨'], ['让骨头变硬的主要成分是？', '钙'],
  ];
  const QS_BLOOD = [
    ['心脏的主要作用是什么？', '泵血'], ['血管里流动的液体是？', '血液'],
    ['血液中运输氧气的是？', '红细胞'], ['能打败病菌的血细胞是？', '白细胞'],
    ['帮助伤口止血的是？', '血小板'], ['血液在身体里怎样流动？', '循环流动'],
  ];
  const QS_BREATH = [
    ['我们呼吸时吸进的主要是？', '氧气'], ['呼出的主要是什么气体？', '二氧化碳'],
    ['呼吸的主要器官是？', '肺'], ['气体进出身体的通道是？', '气管'],
    ['肺在身体的哪个部位？', '胸部'], ['运动后呼吸会变得怎样？', '变快'],
  ];
  const QS_TOOTH = [
    ['牙齿的主要作用是什么？', '咀嚼食物'], ['门牙的主要作用是什么？', '切断食物'],
    ['磨牙的主要作用是什么？', '磨碎食物'], ['每天应该刷几次牙？', '2次'],
    ['牙齿变黑有小洞是什么？', '蛀牙'], ['保护牙齿要少吃？', '甜食'],
  ];
  const QS_GERM = [
    ['洗手时最好用什么？', '肥皂'], ['洗手至少要洗多久？', '20秒'],
    ['打喷嚏时应该怎么做？', '捂住口鼻'], ['饭前便后应该？', '洗手'],
    ['没洗干净的水果应该？', '洗净再吃'], ['咳嗽用手肘挡住叫？', '咳嗽礼仪'],
  ];
  const QS_VIRUS = [
    ['病毒需要寄生在哪里？', '活细胞'], ['病毒比细菌大还是小？', '更小'],
    ['预防病毒最有效的办法是？', '接种疫苗'], ['流感病毒主要通过什么传播？', '飞沫'],
    ['乙肝病毒会伤害哪个器官？', '肝脏'], ['打疫苗后身体会产生？', '抗体'],
  ];
  const QS_DNA = [
    ['遗传信息储存在哪里？', '细胞核'], ['遗传信息的载体叫？', 'DNA'],
    ['孩子像爸爸妈妈是因为？', '遗传'], ['人的双眼皮由什么决定？', '基因'],
    ['父母的特征会传给？', '后代'], ['DNA 的形状像什么？', '螺旋楼梯'],
  ];
  const QS_PROTECT = [
    ['保护森林我们应该？', '多种树'], ['垃圾应该怎么处理？', '分类回收'],
    ['节约用水的好办法是？', '随手关水龙头'], ['保护野生动物应该？', '不捕杀'],
    ['出行减少污染可以？', '骑自行车'], ['节约用电应该？', '随手关灯'],
  ];
  const QS_BALANCE = [
    ['生态系统中植物属于？', '生产者'], ['动物在生态系统中属于？', '消费者'],
    ['蘑菇和细菌属于？', '分解者'], ['如果狼全被消灭，鹿会？', '先增多后减少'],
    ['食物链中的能量来自哪里？', '太阳'], ['一个池塘里的全部生物构成？', '生态系统'],
  ];
  const CELL_CLUES = [
    ['细胞膜', '控制物质进出'], ['细胞核', '储存遗传信息'], ['细胞质', '进行生命活动'],
    ['叶绿体', '进行光合作用'], ['液泡', '储存水分养分'], ['细胞壁', '支持和保护'],
    ['线粒体', '释放能量'],
  ];
  const CELL_WHERE = [
    ['细胞膜', '两者都有'], ['细胞核', '两者都有'], ['细胞质', '两者都有'],
    ['线粒体', '两者都有'], ['叶绿体', '植物细胞特有'], ['液泡', '植物细胞特有'], ['细胞壁', '植物细胞特有'],
  ];
  const MICRO_CLUES = [
    ['肠道里常见、会分裂繁殖的是？', '大肠杆菌'], ['引起流感的微生物是？', '流感病毒'],
    ['长得像小伞的真菌是？', '蘑菇'], ['能让面团发酵变松软的是？', '酵母菌'],
    ['能把牛奶变成酸奶的是？', '乳酸菌'], ['喜欢长在潮湿食物上的是？', '霉菌'],
    ['会让嗓子发炎的细菌是？', '链球菌'], ['寄生在人体细胞里的病毒是？', '乙肝病毒'],
  ];
  const PLANT_SEQS = [
    { label: '向日葵', stages: [['🌰', '种子'], ['🌱', '发芽'], ['🌿', '长叶'], ['🌻', '开花'], ['🌰', '结籽']] },
    { label: '苹果树', stages: [['🌰', '种子'], ['🌱', '发芽'], ['🌳', '小树'], ['🌸', '开花'], ['🍎', '结果']] },
    { label: '玉米', stages: [['🌰', '种子'], ['🌱', '发芽'], ['🌿', '长叶'], ['🌾', '抽穗'], ['🌽', '结果']] },
    { label: '草莓', stages: [['🌰', '种子'], ['🌱', '发芽'], ['🌿', '长叶'], ['🌸', '开花'], ['🍓', '结果']] },
    { label: '蒲公英', stages: [['🌰', '种子'], ['🌱', '发芽'], ['🌿', '长叶'], ['🌼', '开花'], ['🌬️', '飞絮']] },
  ];
  const SOUND_ANIMALS = B.ANIMALS.filter(a => a.s);

  /* ================= 动物 9 套 ================= */

  /* b-animal-habitat: 动物住在哪里 */
  E['b-animal-habitat'] = (g, c) => quiz(g, c, '动物住哪里', () => {
    const a = choice(B.ANIMALS), p = `「${a.n}」住在哪里？`;
    return { prompt: p, emoji: p.length <= 12 ? a.i : '', answer: a.h, choices: U.choices(a.h, B.HABITATS, 4) };
  });

  /* b-animal-food: 草食 / 肉食 / 杂食 */
  E['b-animal-food'] = (g, c) => quiz(g, c, '动物吃什么', () => {
    const a = choice(B.ANIMALS), p = `「${a.n}」爱吃什么？`;
    return { prompt: p, emoji: p.length <= 12 ? a.i : '', answer: a.f, choices: opts3(B.FOODS) };
  });

  /* b-animal-baby: 动物宝宝 */
  E['b-animal-baby'] = (g, c) => quiz(g, c, '动物宝宝', () => {
    const a = choice(B.ANIMALS), p = `「${a.n}」的宝宝叫什么？`;
    return { prompt: p, emoji: p.length <= 12 ? a.i : '', answer: a.b, choices: U.choices(a.b, B.ANIMALS.map(x => x.b), 4) };
  });

  /* b-animal-cover: 体表特征 */
  E['b-animal-cover'] = (g, c) => quiz(g, c, '体表特征', () => {
    const a = choice(B.ANIMALS), p = `「${a.n}」的体表是什么？`;
    return { prompt: p, emoji: p.length <= 12 ? a.i : '', answer: a.c, choices: U.choices(a.c, B.COVERS, 4) };
  });

  /* b-animal-move: 运动方式 */
  E['b-animal-move'] = (g, c) => quiz(g, c, '运动方式', () => {
    const a = choice(B.ANIMALS), p = `「${a.n}」怎样运动？`;
    return { prompt: p, emoji: p.length <= 12 ? a.i : '', answer: a.m, choices: U.choices(a.m, B.MOVES, 4) };
  });

  /* b-animal-class: 动物类别 */
  E['b-animal-class'] = (g, c) => quiz(g, c, '动物类别', () => {
    const a = choice(B.ANIMALS), p = `「${a.n}」属于哪类动物？`;
    return { prompt: p, emoji: p.length <= 12 ? a.i : '', answer: a.k, choices: U.choices(a.k, B.CLASSES, 4) };
  });

  /* b-animal-riddle: 动物谜语 */
  E['b-animal-riddle'] = (g, c) => quiz(g, c, '动物谜语', () => {
    const a = choice(B.ANIMALS);
    return { prompt: a.r, emoji: '', answer: a.n, choices: U.choices(a.n, B.ANIMALS.map(x => x.n), 4) };
  });

  /* b-animal-sound: 动物叫声 */
  E['b-animal-sound'] = (g, c) => quiz(g, c, '动物叫声', () => {
    const a = choice(SOUND_ANIMALS), p = `「${a.s}」是谁的叫声？`;
    return { prompt: p, emoji: '', answer: a.n, choices: U.choices(a.n, SOUND_ANIMALS.map(x => x.n), 4) };
  });

  /* b-animal-talent: 动物之最 */
  E['b-animal-talent'] = (g, c) => qsQuiz(g, c, '动物之最', B.ANIMAL_TALENTS);

  /* ================= 植物 9 套 ================= */

  /* b-plant-type: 植物类型 */
  E['b-plant-type'] = (g, c) => quiz(g, c, '植物类型', () => {
    const p0 = choice(B.PLANTS), p = `「${p0[1]}」属于哪类植物？`;
    return { prompt: p, emoji: p.length <= 12 ? p0[0] : '', answer: p0[2], choices: U.choices(p0[2], B.PLANT_TYPES, 4) };
  });

  /* b-plant-seed: 种子传播 */
  E['b-plant-seed'] = (g, c) => quiz(g, c, '种子传播', () => {
    const p0 = choice(B.PLANTS), p = `「${p0[1]}」的种子靠什么传播？`;
    return { prompt: p, emoji: p.length <= 12 ? p0[0] : '', answer: p0[3], choices: U.choices(p0[3], B.SEEDS, 4) };
  });

  /* b-plant-use: 植物的本领与用途 */
  E['b-plant-use'] = (g, c) => quiz(g, c, '植物本领', () => {
    const p0 = choice(B.PLANTS), p = `「${p0[1]}」有什么特点？`;
    return { prompt: p, emoji: p.length <= 12 ? p0[0] : '', answer: p0[4], choices: U.choices(p0[4], B.PLANTS.map(x => x[4]), 4) };
  });

  /* b-plant-part: 植物器官作用 */
  E['b-plant-part'] = (g, c) => quiz(g, c, '植物器官', () => {
    const it = choice(PLANT_PARTS);
    return { prompt: `植物的${it[0]}有什么作用？`, emoji: '', answer: it[1], choices: U.choices(it[1], PLANT_PARTS.map(x => x[1]), 4) };
  });

  /* b-plant-leaf: 叶子与光合作用 */
  E['b-plant-leaf'] = (g, c) => qsQuiz(g, c, '叶子小课堂', QS_LEAF);

  /* b-plant-flower: 花与果实 */
  E['b-plant-flower'] = (g, c) => qsQuiz(g, c, '花与果实', QS_FLOWER);

  /* b-plant-habitat: 植物生长环境 */
  E['b-plant-habitat'] = (g, c) => qsQuiz(g, c, '植物住哪里', QS_PLANT_HABITAT);

  /* b-plant-reproduce: 植物的繁殖方式 */
  E['b-plant-reproduce'] = (g, c) => qsQuiz(g, c, '植物繁殖', B.PLANT_REPRO);

  /* ================= 人体 9 套 ================= */

  /* b-body-organ: 器官的本领 */
  E['b-body-organ'] = (g, c) => quiz(g, c, '器官本领', () => {
    const o = choice(B.ORGANS), p = `${o[1]}的本领是什么？`;
    return { prompt: p, emoji: p.length <= 12 ? o[0] : '', answer: o[3], choices: U.choices(o[3], B.ORGANS.map(x => x[3]), 4) };
  });

  /* b-body-sense: 感觉与器官 */
  E['b-body-sense'] = (g, c) => quiz(g, c, '感觉器官', () => {
    const s = choice(B.SENSES);
    return { prompt: `${s[1]}用什么器官？`, emoji: '', answer: s[2], choices: U.choices(s[2], B.SENSES.map(x => x[2]), 4) };
  });

  /* b-body-bone: 骨骼与运动 */
  E['b-body-bone'] = (g, c) => qsQuiz(g, c, '骨骼运动', QS_BONE);

  /* b-body-blood: 血液与循环 */
  E['b-body-blood'] = (g, c) => qsQuiz(g, c, '血液循环', QS_BLOOD);

  /* b-body-breath: 呼吸 */
  E['b-body-breath'] = (g, c) => qsQuiz(g, c, '呼吸小课堂', QS_BREATH);

  /* b-body-tooth: 牙齿与护牙 */
  E['b-body-tooth'] = (g, c) => qsQuiz(g, c, '牙齿保护', QS_TOOTH);

  /* b-body-brain: 大脑与神经 */
  E['b-body-brain'] = (g, c) => qsQuiz(g, c, '大脑与神经', B.BRAIN_QS);

  /* ================= 微观 8 套 ================= */

  /* b-cell-part: 细胞结构的作用 */
  E['b-cell-part'] = (g, c) => quiz(g, c, '细胞结构', () => {
    const it = choice(CELL_CLUES);
    return { prompt: `哪个结构能${it[1]}？`, emoji: '', answer: it[0], choices: U.choices(it[0], CELL_CLUES.map(x => x[0]), 4) };
  });

  /* b-cell-plant: 植物细胞与动物细胞的区别 */
  E['b-cell-plant'] = (g, c) => quiz(g, c, '细胞对比', () => {
    const it = choice(CELL_WHERE), p = `「${it[0]}」存在于？`;
    return { prompt: p, emoji: '', answer: it[1], choices: shuffle(['植物细胞特有', '动物细胞特有', '两者都有', '两者都没有']) };
  });

  /* b-micro-type: 微生物类别 */
  E['b-micro-type'] = (g, c) => quiz(g, c, '微生物类别', () => {
    const m = choice(B.MICROBES), p = `「${m[1]}」属于哪类微生物？`;
    return { prompt: p, emoji: p.length <= 12 ? m[0] : '', answer: m[2], choices: opts3(B.MICROBE_TYPES) };
  });

  /* b-micro-find: 微生物识别 */
  E['b-micro-find'] = (g, c) => quiz(g, c, '微生物识别', () => {
    const it = choice(MICRO_CLUES);
    return { prompt: it[0], emoji: '', answer: it[1], choices: U.choices(it[1], MICRO_CLUES.map(x => x[1]), 4) };
  });

  /* b-germ-hand: 洗手与卫生 */
  E['b-germ-hand'] = (g, c) => qsQuiz(g, c, '洗手卫生', QS_GERM);

  /* b-virus: 病毒小知识 */
  E['b-virus'] = (g, c) => qsQuiz(g, c, '病毒小知识', QS_VIRUS);

  /* b-dna: 遗传与基因 */
  E['b-dna'] = (g, c) => qsQuiz(g, c, '遗传基因', QS_DNA);

  /* ================= 生态 9 套 ================= */

  /* b-eco-role: 生态角色 */
  E['b-eco-role'] = (g, c) => quiz(g, c, '生态角色', () => {
    const r = choice(B.ROLES), p = `「${r[1]}」属于哪种角色？`;
    return { prompt: p, emoji: p.length <= 12 ? r[0] : '', answer: r[2], choices: opts3(['生产者', '消费者', '分解者']) };
  });

  /* b-eco-habitat: 生态系统 */
  E['b-eco-habitat'] = (g, c) => quiz(g, c, '生态系统', () => {
    const e = choice(B.ECOSYSTEMS);
    return { prompt: e[2], emoji: '', answer: e[1], choices: U.choices(e[1], B.ECOSYSTEMS.map(x => x[1]), 4) };
  });

  /* b-eco-adapt: 适应本领（保护色 / 拟态 / 警戒色） */
  E['b-eco-adapt'] = (g, c) => quiz(g, c, '适应本领', () => {
    const d = choice(B.DEFENSE), p = `「${d[1]}」的本领属于？`;
    return { prompt: p, emoji: p.length <= 12 ? d[0] : '', answer: d[2], choices: opts3(B.DEFENSE_TYPES) };
  });

  /* b-eco-behavior: 动物行为 */
  E['b-eco-behavior'] = (g, c) => quiz(g, c, '动物行为', () => {
    const b = choice(B.BEHAVIOR), p = `${b[1]}${b[3]}属于？`;
    return { prompt: p, emoji: p.length <= 12 ? b[0] : '', answer: b[2], choices: U.choices(b[2], B.BEHAVIOR_TYPES, 4) };
  });

  /* b-eco-protect: 保护环境 */
  E['b-eco-protect'] = (g, c) => qsQuiz(g, c, '保护环境', QS_PROTECT);

  /* b-eco-balance: 生态平衡 */
  E['b-eco-balance'] = (g, c) => qsQuiz(g, c, '生态平衡', QS_BALANCE);

  /* b-eco-foodweb: 食物网 */
  E['b-eco-foodweb'] = (g, c) => qsQuiz(g, c, '食物网', B.FOODWEB_QS);

  /* ================= 排序玩法（6 套共用） ================= */
  function seqGeom(n) {
    const gap = 8, w = Math.min(84, (520 - (n - 1) * gap) / n);
    const total = n * w + (n - 1) * gap, sx = (W - total) / 2;
    return { gap, w, sx };
  }
  function sequenceEngine(g, c, cfg) {
    const target = c.target || 8, lives = c.lives || 5, limit = c.limit || 0;
    const bg = c.bg || 0, color = c.barColor || '#51cf66';
    let st, item, tiles, placed;
    function ask() {
      item = choice(cfg.pool);
      tiles = shuffle(item.stages.map((s, k) => ({ i: s[0], n: s[1], k, done: false })));
      placed = [];
    }
    g.setup = () => {
      st = { correct: 0, lives, combo: 0, t0: g.time, end: false };
      g.setScore(0); ask();
      g.hint(cfg.tip || '按正确的先后顺序，依次点击卡片吧！');
    };
    function judge(ok, msg) {
      if (st.end) return;
      K.feedback(g, ok, msg, ok ? st.combo + 1 : 0);
      if (ok) { st.correct++; st.combo++; g.addScore(15 + Math.min(st.combo, 5) * 3); }
      else { st.lives--; st.combo = 0; }
      if (st.correct >= target) { st.end = true; g.finish(true, `顺序全排对！得分 ${g.score} ⭐`); }
      else if (st.lives <= 0) { st.end = true; g.finish(false, `完成 ${st.correct} 次，再来一局吧！`); }
      else if (ok) ask();
    }
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      const n = item.stages.length, { gap, w, sx } = seqGeom(n);
      for (let i = 0; i < n; i++) {
        if (!rectHit(x, y, { x: sx + i * (w + gap), y: 262, w, h: 96 })) continue;
        const t = tiles[i];
        if (t.done) return;
        if (t.k === placed.length) {
          t.done = true; placed.push(t); g.beep(680, 0.05, 'triangle');
          if (placed.length === n) judge(true, '顺序全对！真棒 ⭐');
          else g.hint(`第 ${placed.length} 步对了，接着找第 ${placed.length + 1} 步！`);
        } else {
          judge(false, `顺序不对，先找第 ${placed.length + 1} 步吧`);
        }
        return;
      }
    };
    g.update = () => {
      if (limit && !st.end && g.time - st.t0 >= limit) { st.end = true; g.finish(st.correct >= 3, `时间到！完成 ${st.correct} 次`); }
    };
    g.render = (ctx) => {
      K.kidBg(ctx, bg);
      K.kidTitle(ctx, cfg.tag, `完成 ${st.correct}/${target}   ♥ ${st.lives}${limit ? `   ⏱ ${Math.max(0, limit - (g.time - st.t0)).toFixed(0)}s` : ''}`);
      K.kidCard(ctx, 40, 82, W - 80, 312);
      text(ctx, cfg.prompt(item), 320, 112, 19, '#2b3f6b', 'center', '800');
      const n = item.stages.length, { gap, w, sx } = seqGeom(n);
      for (let i = 0; i < n; i++) {
        const x = sx + i * (w + gap), done = placed[i];
        fillRound(ctx, x, 132, w, 96, 14, done ? '#e9fff3' : '#f1f6ff', done ? '#51cf66' : '#c9d9f5', 2);
        text(ctx, String(i + 1), x + 14, 148, 13, '#7c8aa5', 'center', '800');
        if (done) { text(ctx, done.i, x + w / 2, 178, 30); text(ctx, done.n, x + w / 2, 212, 14, '#2b3f6b', 'center', '800'); }
        else text(ctx, '?', x + w / 2, 184, 26, '#c9d9f5', 'center', '800');
        const t = tiles[i];
        K.kidButton(ctx, x, 262, w, 96, '', t.done ? '#cdd8ea' : K.BRIGHT[(i + 2) % K.BRIGHT.length], 16, !t.done);
        ctx.save(); ctx.globalAlpha = t.done ? .4 : 1;
        text(ctx, t.i, x + w / 2, 300, 30);
        text(ctx, t.n, x + w / 2, 336, 14, t.done ? '#7c8aa5' : '#ffffff', 'center', '800');
        ctx.restore();
      }
      K.progress(ctx, st.correct, target, color);
    };
  }

  /* b-plant-grow: 植物生长顺序 */
  E['b-plant-grow'] = (g, c) => sequenceEngine(g, c, {
    tag: '植物成长', pool: PLANT_SEQS,
    prompt: (it) => `排出「${it.label}」的生长顺序`,
    tip: '种子先发芽，再长叶、开花，最后结果实！',
  });

  /* b-body-digest: 食物消化顺序 */
  E['b-body-digest'] = (g, c) => sequenceEngine(g, c, {
    tag: '消化顺序', pool: [{ label: '食物', stages: B.DIGEST }],
    prompt: () => '排出食物消化的正确顺序',
    tip: '食物先经过口腔和食道，再到胃、小肠、大肠！',
  });

  /* b-body-grow: 人的成长顺序 */
  E['b-body-grow'] = (g, c) => sequenceEngine(g, c, {
    tag: '成长顺序', pool: [{ label: '人', stages: B.GROW_UP }],
    prompt: () => '排出人从小到大的成长顺序',
    tip: '婴儿 → 幼儿 → 儿童 → 少年 → 成年，从小到大排！',
  });

  /* b-microscope-step: 显微镜使用步骤 */
  E['b-microscope-step'] = (g, c) => sequenceEngine(g, c, {
    tag: '显微镜', pool: [{ label: '显微镜', stages: B.MICRO_STEPS }],
    prompt: () => '排出显微镜使用的正确顺序',
    tip: '先取镜安放，再对光，然后放玻片、调焦、观察！',
  });

  /* b-eco-chain: 食物链排序 */
  E['b-eco-chain'] = (g, c) => sequenceEngine(g, c, {
    tag: '食物链', pool: B.FOOD_CHAINS.map((st, i) => ({ label: `食物链${i + 1}`, stages: st })),
    prompt: () => '从太阳开始，排出这条食物链',
    tip: '食物链从太阳开始：植物→吃植物的→吃肉的，越往后越厉害！',
  });

  /* b-eco-cycle: 生命周期排序 */
  E['b-eco-cycle'] = (g, c) => sequenceEngine(g, c, {
    tag: '生命周期', pool: B.LIFE_CYCLES.map(it => ({ label: it.n, stages: it.stages })),
    prompt: (it) => `排出「${it.label}」的生命过程`,
    tip: '卵 → 幼虫（蝌蚪 / 毛毛虫）→ 蛹 → 成虫，想想它小时候长什么样！',
  });
})();
