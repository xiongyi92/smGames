/* 学科乐园·科学探索：动物、植物、天气四季、太空认知 4 套引擎 */
(function () {
  const E = SM.Ext, U = SM.Edu;
  const { randInt, choice, shuffle } = SM;

  /* s-animal: 动物分类与栖息地 */
  E['s-animal'] = (g, c) => U.quiz(g, c, (cfg) => {
    const item = choice(U.ANIMALS), idx = cfg.mode === 'habitat' ? 2 : 3;
    return { prompt: cfg.mode === 'habitat'
        ? `${item[0]} ${item[1]}主要生活在哪里？`
        : `${item[0]} ${item[1]}是家养还是野生？`,
      answer: item[idx], choices: U.choices(item[idx], idx === 2 ? ['陆地', '水中', '天空', '水陆'] : ['家养', '野生']),
      emoji: item[0] };
  }, { tag: '动物小百科' });

  /* s-plant: 植物器官与生长 */
  E['s-plant'] = (g, c) => U.quiz(g, c, (cfg) => {
    if (cfg.mode === 'part') {
      const [part, fn] = choice(U.PLANTS.slice(8));
      return { prompt: `植物的「${part}」主要作用是什么？`, answer: fn,
        choices: U.choices(fn, U.PLANTS.slice(8).map(x => x[1])), emoji: '🌿' };
    }
    const stages = [['🌰', '种子'], ['🌱', '发芽'], ['🌿', '长叶'], ['🌸', '开花'], ['🍎', '结果']];
    const i = randInt(0, 3);
    return { prompt: `植物生长：${stages[i][0]}${stages[i][1]}之后，下一步是？`, answer: stages[i + 1][1],
      choices: U.choices(stages[i + 1][1], stages.map(x => x[1])), emoji: stages[i + 1][0] };
  }, { tag: '植物成长记' });

  /* s-weather: 天气与四季 */
  E['s-weather'] = (g, c) => U.quiz(g, c, (cfg) => {
    const season = cfg.mode === 'season';
    const pool = season ? U.WEATHER.slice(8) : U.WEATHER.slice(0, 8);
    const [icon, name] = choice(pool);
    if (season) return { prompt: `${icon} 是哪个季节？`, answer: name,
      choices: U.choices(name, pool.map(x => x[1])), emoji: icon };
    return { prompt: `出门看到 ${icon}，这是什么天气？`, answer: name,
      choices: U.choices(name, pool.map(x => x[1])), emoji: icon };
  }, { tag: '天气观察员' });

  /* s-space: 太阳系与太空 */
  E['s-space'] = (g, c) => U.quiz(g, c, (cfg) => {
    const item = choice(U.SPACE);
    if (cfg.mode === 'type') return { prompt: `${item[0]} ${item[1]}属于哪一类？`, answer: item[2],
      choices: U.choices(item[2], ['恒星', '行星', '卫星', '人造', '人类', '天体']), emoji: item[0] };
    return { prompt: `${item[0]} 是天空中的什么？`, answer: item[1],
      choices: U.choices(item[1], U.SPACE.map(x => x[1])), emoji: item[0] };
  }, { tag: '小小宇航员' });
})();
