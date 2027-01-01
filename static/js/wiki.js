/* 玩法百科（Wiki）：帮助中心 + 分类图鉴 + 全部玩法引擎速查 + 常见问题
 * 纯静态数据 + 目录数据动态生成，支持关键词过滤、目录高亮、直接试玩与跳转大厅分组。
 */
window.SM.Wiki = (function () {
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const NAV = [
    ['quickstart', '🚀', '快速上手'],
    ['tour', '🧭', '大厅导览'],
    ['difficulty', '🎚', '三档难度'],
    ['voice', '🔊', '语音引导'],
    ['fx', '✨', '童趣特效'],
    ['players', '👦', '双玩家与存档'],
    ['keys', '⌨️', '快捷键'],
    ['catalog', '🗂', '分类图鉴'],
    ['engines', '🎮', '玩法百科'],
    ['faq', '❓', '常见问题'],
  ];

  const FAQ = [
    ['第一次进游戏没有声音怎么办？',
      '浏览器要求页面先有一次点击才允许播放声音与语音。进入游戏后点一下画布或按任意键即可；同时检查系统音量，以及顶栏 🔊 是否处于静音状态。'],
    ['语音引导没有声音，按钮显示「语音不可用」',
      '语音由浏览器自带的语音合成提供，推荐使用 Edge 或 Chrome。如果浏览器不支持，按钮会显示「语音不可用」，游戏本身不受影响。也可以点右侧面板的「🔊 试听」确认当前语音是否可用。'],
    ['为什么规则读到一半，提示没有念出来？',
      '规则和结算属于最高优先级，朗读期间不会被打断；规则读完后，答对夸奖、答错鼓励和提示都会正常朗读。提示之间还会自动去重与限速，避免刷屏。'],
    ['成绩没有保存？',
      '成绩通过本地服务写入 data/store.json。如果结算卡提示「成绩同步失败」，请确认启动游戏厅的黑色命令行窗口没有被关闭。'],
    ['换电脑或重装后记录会丢吗？',
      '记录保存在 data/store.json（安装版在安装目录的 data 文件夹）。复制这个文件到新位置即可迁移全部成绩、收藏与最近玩过；覆盖安装也会保留已有记录。'],
    ['为什么切换难度后游戏重新开始了？',
      '难度会真实改变速度、时限、生命与目标，为了保证计分公平，切换后本局会按新难度重新开始，右侧「详细游戏规则」里的数字也会同步更新。'],
    ['通关后会自动进入下一关吗？',
      '会。通关后的结算卡会倒数 5 秒，自动打开当前筛选列表里的下一款游戏，形成连续闯关；倒数期间可以点「⏭ 立即下一关」马上出发，或点「取消自动」留在本局。游戏失败时不会自动跳转。'],
    ['怎么让整个游戏厅全屏？',
      '在大厅顶栏点「⛶」，或直接按 F：整个平台（大厅、百科、游玩页）会铺满屏幕，隐藏浏览器地址栏与标签栏；再点「⤡」或按 Esc 退出。进入游戏后按 F 或点游玩页「⛶ 全屏」，则只放大游戏画面并收起侧栏。'],
    ['手机或平板可以玩吗？',
      '可以。用 --host 0.0.0.0 启动后，同一 Wi-Fi 下的手机、平板访问电脑的局域网地址即可；所有游戏都支持触摸操作。'],
    ['游戏厅需要联网吗？',
      '不需要。33060 款游戏、语音引导与童趣特效全部在本地运行，完全离线可用。'],
    ['应用题怎么作答？',
      '应用题已整合进「儿童专区」：进入后先在板块选「应用题」，再按一至六年级和题型下拉筛选，每题独立题干。四选一的题点答案卡片或按 1~4；输入题用数字键盘或键盘输入（支持小数点与退格），按 Enter 或点「提交」。答对后展示分步解析，答错会扣 1 颗爱心并给出思路提示，3 次机会用完后公布答案。'],
    ['儿童专区 16000 款怎么快速找到想玩的？',
      '儿童专区把 8000 款儿童游戏和 8000 道应用题放在一起：第一级「板块」选全部 / 儿童游戏 / 应用题；第二级「分类」选 5 大学科或 6 个年级；第三级在「学段 / 题型」下拉框里细选。结果行会显示当前路径，点「✕ 清除筛选」可一键清空下级条件；也可以直接搜索题名或玩法。'],
  ];

  const ENG_GROUPS = [
    ['classic', '✨ 经典玩法', '60 款手写小游戏'],
    ['advance', '🔥 进阶玩法', '25 套引擎 · 200 款'],
    ['kids', '🧸 儿童玩法', '20 套引擎 · 8000 款（16 学段）'],
    ['edu', '🔬 学科玩法', '101 套引擎 · 16800 款'],
    ['word', '📝 应用题（儿童专区）', '1 套引擎 · 8000 款（6 个年级）'],
  ];

  function engineGroupOf(engine) {
    if (!engine) return 'classic';
    if (engine.indexOf('g-') === 0) return 'advance';
    if (engine.indexOf('k-') === 0) return 'kids';
    if (engine.indexOf('w-') === 0) return 'word';
    return 'edu';
  }

  function sec(id, icon, title, inner) {
    return `<section class="wiki-sec" id="wiki-${id}">
      <h2><span class="wiki-h2-icon">${icon}</span>${esc(title)}</h2>
      ${inner}
    </section>`;
  }

  function quickstartSec() {
    return sec('quickstart', '🚀', '快速上手', `
      <div class="wiki-steps">
        <div class="wiki-step"><b>1</b><h4>挑一款想玩的</h4><p>大厅里用分类标签（全部 / 学科乐园 / 儿童专区 / 经典 / 进阶 / 我的收藏）筛选；儿童专区里再用「板块 → 分类 → 学段 / 题型」三级筛选。也可以直接搜索「加法」「贪吃蛇」「古诗」，或点 🎲 随机开玩。</p></div>
        <div class="wiki-step"><b>2</b><h4>看懂规则卡</h4><p>进入游戏会弹出规则卡，写清目标、步骤、得分、通关与失败条件，并自动朗读。点「我知道啦，开始玩！」或按 Enter / 空格 / Esc 关闭。</p></div>
        <div class="wiki-step"><b>3</b><h4>放心玩，记录自动存</h4><p>结算时成绩自动保存到当前玩家名下，并出现在大厅的「最近玩过」里，点一下就能续玩；最高分会一直保留。</p></div>
      </div>
      <div class="wiki-tip">💡 通关后结算卡会倒数 5 秒自动进入下一关；在大厅按 <kbd>F</kbd> 让整个平台全屏，进入游戏后再按 <kbd>F</kbd> 则是游戏画面全屏。想安静一点？按 <kbd>V</kbd> 关语音，按 <kbd>M</kbd> 静音，点「✨ 特效」关童趣特效，点「📖 规则」随时重看规则。</div>`);
  }

  function tourSec() {
    const cards = [
      ['🧭 顶栏', '左边是品牌与首页入口；右边依次是玩家切换（熊学宇 / 熊学浩）、搜索框、🎲 随机、🔊 静音、🗣️ 语音开关、⛶ 整个平台全屏、📚 百科，以及累计对局数。'],
      ['🏠 首页 Hero', '显示当前玩家的欢迎语与对局/收藏数，四个大按钮：随机开玩一局、去学科乐园、去儿童专区、应用题 8000；底部三块统计：款数、累计对局、我的收藏。'],
      ['🕒 最近玩过', '按最新游玩时间倒序排列，最新的一张带「最新」角标；显示最高分、游玩次数与上次得分，点卡片直接重玩。'],
      ['🗂 多级分类', '一级标签切换大分区；儿童专区（16000 款）再按「板块（全部 / 儿童游戏 / 应用题）→ 分类（5 大学科 / 6 个年级）→ 学段（16 个）或题型（62 类）」三级筛选，结果行显示当前路径。其他分区用二级标签切换学科或主题；每个标签右侧都有游戏数量，切换后自动回到第一页。'],
      ['🎴 游戏卡片', '卡片上能看到图标、中英文名、一句话玩法、分类与星级、最高分或已玩次数、当前难度徽章，右上角的 ❤️ 可以收藏。'],
      ['🕹 游玩页', '顶部是返回、游戏名、当前玩家、难度切换、得分 / 最高分、📖 规则、🔊 语音、✨ 特效、❤️ 收藏、⛶ 全屏、🔄 重开；右侧是详细规则、语音引导、操作说明、实时提示与快捷键。通关后结算卡倒数 5 秒自动进入下一关。'],
    ];
    return sec('tour', '🧭', '大厅导览', `
      <div class="wiki-cards">${cards.map(([t, p]) => `<div class="wiki-card"><h4>${t}</h4><p>${esc(p)}</p></div>`).join('')}</div>
      <div class="wiki-tip">💡 游戏卡片每次加载 120 款，底部「加载更多」可以继续展开，不会一次塞满页面；滚动很久时右下角会出现「↑」回到顶部。</div>`);
  }

  function difficultySec() {
    return sec('difficulty', '🎚', '三档难度', `
      <div class="wiki-table-wrap"><table class="wiki-table">
        <thead><tr><th>难度</th><th>节奏</th><th>目标与容错</th><th>适合</th></tr></thead>
        <tbody>
          <tr><td><span class="diff-badge d-easy">简单</span></td><td>放慢约 28%</td><td>目标题数更少、生命更多、时间更宽</td><td>刚接触或年纪较小的玩家</td></tr>
          <tr><td><span class="diff-badge d-normal">普通</span></td><td>标准速度</td><td>标准目标、生命与时限</td><td>大多数时候的默认选择</td></tr>
          <tr><td><span class="diff-badge d-hard">困难</span></td><td>加快约 30%</td><td>目标更高、生命与时间更紧</td><td>想挑战自己的高手</td></tr>
        </tbody>
      </table></div>
      <p class="wiki-p">难度不是摆设：它会真实改变游戏里的速度、时限、生命、目标题数与对手强度，右侧「详细游戏规则」里的数字也会跟着变。切换难度后本局会按新难度重新开始，选择会被记住。</p>`);
  }

  function voiceSec() {
    const cards = [
      ['🗣 什么时候会说话', '开局朗读规则（目标 + 操作 + 小提示）；答对时夸奖并播报连击；答错时鼓励；游戏内提示；结算时播报成绩或「游戏结束」。'],
      ['🔊 怎么开关', '顶栏 🗣️、游玩页「🔊 语音开 / 关」，或直接按 V 键。关闭后立即停止朗读，状态记在浏览器里，下次打开保持。'],
      ['🎚 语速与试听', '游玩页右侧「语音引导」面板可以拖动语速（0.8× ~ 1.4×），点「🔊 试听」听效果；规则面板里的「🔊 听规则」可随时重听本局规则。'],
      ['🔁 再听一遍', '结算卡上的「🔊 再听一遍」会重新播报本局成绩，没听清可以多听几次。'],
      ['🧠 朗读小规则', '自动去掉表情符号，读起来更自然；同一句话短时间内不会重复念；规则与结算优先级最高，不会被提示打断；连续提示之间会限速，避免刷屏。'],
      ['🌐 兼容性', '使用浏览器自带的语音合成，完全离线。推荐 Edge 或 Chrome；如果浏览器不支持，按钮会显示「语音不可用」，游戏照常运行。'],
    ];
    return sec('voice', '🔊', '语音引导', `
      <div class="wiki-cards">${cards.map(([t, p]) => `<div class="wiki-card"><h4>${t}</h4><p>${esc(p)}</p></div>`).join('')}</div>
      <div class="wiki-tip">💡 浏览器要求先有一次点击才允许发声：进入游戏后点一下画布或按任意键即可听到声音。</div>`);
  }

  function fxSec() {
    const chips = ['⭐ 得分浮星', '🔥 连击提示', '🎉 通关彩带', '✨ 答对星光', '🐣 小黄鸡吉祥物', '🎊 关卡横幅', '🌈 动态糖果边框', '🏅 连击徽章', '🎵 和弦音效'];
    return sec('fx', '✨', '童趣特效', `
      <div class="wiki-chips">${chips.map((c) => `<span>${c}</span>`).join('')}</div>
      <p class="wiki-p">全部 33060 款游戏共用一层童趣特效：得分时冒出星星与加分数字，连续答对触发连击，通关时彩带、星光与光环一起上，还有小黄鸡在场边加油。游玩页「✨ 特效」可以随时开关，关闭后大厅的漂浮装饰也会安静下来、结算直接显示不等待动画；系统开启「减弱动画」时同样会自动收敛。</p>`);
  }

  function playersSec() {
    return sec('players', '👦', '双玩家与存档', `
      <div class="wiki-player-grid">
        <div class="wiki-player-card" style="--u-color:#4da3ff"><div class="wiki-player-ava">🦊</div><h4>熊学宇</h4><p>最高分、游玩次数、收藏、最近玩过各自独立保存。</p></div>
        <div class="wiki-player-card" style="--u-color:#ffa94d"><div class="wiki-player-ava">🐯</div><h4>熊学浩</h4><p>最高分、游玩次数、收藏、最近玩过各自独立保存。</p></div>
      </div>
      <p class="wiki-p">大厅顶栏点击玩家头像即可切换，当前选择会被记住。切换后首页问候语、对局数、收藏数、最近玩过与游玩页的「最高分」都会立刻换成这位玩家的数据，互不影响。</p>
      <div class="wiki-tip">💾 所有记录保存在 <code>data/store.json</code>（安装版在安装目录的 <code>data</code> 文件夹），备份这一个文件就备份了两位玩家的全部记录。</div>`);
  }

  function keysSec() {
    const rows = [
      ['<kbd>R</kbd>', '重新开始当前游戏'],
      ['<kbd>Esc</kbd>', '关闭规则卡；退出全屏；在游玩页返回大厅'],
      ['<kbd>M</kbd>', '静音开关'],
      ['<kbd>V</kbd>', '语音引导开关'],
      ['<kbd>F</kbd>', '大厅：整个平台全屏 / 退出；游戏中：游戏画面全屏 / 退出（与顶栏「⛶」、游玩页「⛶ 全屏」按钮同款）'],
      ['<kbd>Enter</kbd> / <kbd>空格</kbd>', '关闭规则卡、确认选项'],
      ['<kbd>方向键</kbd> / <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', '移动、转向或操作角色（多数游戏通用）'],
      ['<kbd>1</kbd> ~ <kbd>4</kbd>', '答题类游戏快速选择 A / B / C / D'],
    ];
    return sec('keys', '⌨️', '快捷键', `
      <div class="wiki-table-wrap"><table class="wiki-table">
        <thead><tr><th>按键</th><th>作用</th></tr></thead>
        <tbody>${rows.map(([k, v]) => `<tr><td>${k}</td><td>${esc(v)}</td></tr>`).join('')}</tbody>
      </table></div>
      <div class="wiki-tip">💡 在搜索框里打字时快捷键会自动让位，不会误触发游戏操作。</div>`);
  }

  function catalogHTML(ctx) {
    const counts = {};
    for (const g of ctx.games) counts[g.category] = (counts[g.category] || 0) + 1;
    const allCats = Object.keys(ctx.catInfo);
    const cards = ctx.groups.map((grp) => {
      const cats = grp.cats || (grp.id === 'all' ? allCats : []);
      const total = grp.id === 'favorites' ? (ctx.favCount || 0) : cats.reduce((n, c) => n + (counts[c] || 0), 0);
      const sub = grp.cats ? `${cats.length} 个子分类` : (grp.id === 'favorites' ? '收藏的游戏都在这里' : `${allCats.length} 个子分类`);
      const chips = cats.map((c) => {
        const info = ctx.catInfo[c] || [c, '🎮'];
        return `<button class="wiki-cat-chip" data-group="${esc(grp.id)}" data-filter="${esc(c)}">${info[1]} ${esc(info[0])}<i>${counts[c] || 0}</i></button>`;
      }).join('');
      const search = [grp.name, sub, ...cats.map((c) => (ctx.catInfo[c] || [''])[0])].join(' ');
      return `<article class="wiki-cat-card" data-wiki-item data-search="${esc(search)}">
        <div class="wiki-cat-head">
          <span class="wiki-cat-icon">${grp.icon}</span>
          <div class="wiki-cat-title"><h4>${esc(grp.name)}</h4><small>${esc(sub)} · 共 ${total} 款</small></div>
          <button class="side-mini" data-group="${esc(grp.id)}" data-filter="all">进入大厅 →</button>
        </div>
        ${chips ? `<div class="wiki-cat-chips">${chips}</div>` : ''}
      </article>`;
    }).join('');
    return sec('catalog', '🗂', '分类图鉴', `
      <p class="wiki-p">按分区浏览全部 ${allCats.length} 个子分类，点任意标签直接进入大厅对应分组。</p>
      <div class="wiki-cats">${cards}</div>`);
  }

  function buildEngineData(ctx) {
    const buckets = { classic: new Map(), advance: new Map(), kids: new Map(), edu: new Map(), word: new Map() };
    for (const g of ctx.games) {
      const grp = engineGroupOf(g.engine);
      const key = g.engine || ('classic:' + g.category);
      let row = buckets[grp].get(key);
      if (!row) {
        row = { key, engine: g.engine || '', sample: g, count: 0 };
        buckets[grp].set(key, row);
      }
      row.count++;
    }
    return buckets;
  }

  function engineRowHTML(row, ctx) {
    const s = row.sample;
    const title = String(s.name || '').split('·')[0].trim() || s.name;
    const info = ctx.catInfo[s.category] || [s.category, '🎮'];
    let goal = s.desc || '';
    try { if (SM.Rules && SM.Rules.forGame) goal = SM.Rules.forGame(s, ctx.diff).goal || goal; } catch (_) {}
    if (goal.length > 64) goal = goal.slice(0, 62) + '…';
    const search = [title, info[0], s.name, s.desc || '', goal, row.engine].join(' ');
    return `<article class="wiki-eng-row" data-wiki-item data-search="${esc(search)}">
      <div class="wiki-eng-icon">${esc(s.icon || '🎮')}</div>
      <div class="wiki-eng-main">
        <div class="wiki-eng-title">${esc(title)}<span class="wiki-tag">${info[1]} ${esc(info[0])}</span><span class="wiki-count">${row.count} 款</span></div>
        <div class="wiki-eng-desc">${esc(goal)}</div>
        <div class="wiki-eng-sample">示例：${esc(s.name)}${row.engine ? ' · 引擎 <code>' + esc(row.engine) + '</code>' : ''}</div>
      </div>
      <button class="side-mini wiki-play" data-play="${esc(s.id)}" title="立即试玩示例游戏">▶ 试玩</button>
    </article>`;
  }

  function enginesSec(ctx, buckets) {
    const totalEngines = Object.keys(buckets).reduce((n, k) => n + buckets[k].size, 0);
    const groups = ENG_GROUPS.map(([key, title, hint]) => {
      const rows = Array.from(buckets[key].values());
      if (!rows.length) return '';
      rows.sort((a, b) => String(a.sample.name).localeCompare(String(b.sample.name), 'zh'));
      const total = rows.reduce((n, r) => n + r.count, 0);
      return `<div class="wiki-eng-group">
        <h3>${title}<span>${esc(hint)} · 实际 ${rows.length} 套 · ${total} 款</span></h3>
        <div class="wiki-eng-list">${rows.map((r) => engineRowHTML(r, ctx)).join('')}</div>
      </div>`;
    }).join('');
    return sec('engines', '🎮', '玩法百科', `
      <p class="wiki-p">${totalEngines} 套玩法引擎撑起全部 ${ctx.games.length} 款游戏。每一条都写了当前难度（${esc(ctx.diffLabel)}）下的目标，点「▶ 试玩」直接开局；用左上角搜索框输入「重力」「拼音」「拼图」可以快速筛选。</p>
      <div class="wiki-eng-sum" id="wikiEngSum"></div>
      <div class="wiki-eng-groups">${groups}</div>`);
  }

  function faqSec() {
    const items = FAQ.map(([q, a]) => `<details class="wiki-faq" data-wiki-item data-search="${esc(q + ' ' + a)}"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('');
    return sec('faq', '❓', '常见问题', `<div class="wiki-faq-list">${items}</div>`);
  }

  function render(ctx) {
    const buckets = buildEngineData(ctx);
    const engineTotal = Object.keys(buckets).reduce((n, k) => n + buckets[k].size, 0);
    const nav = NAV.map(([id, icon, title]) => `<button class="wiki-nav-item" data-target="wiki-${id}"><span>${icon}</span>${esc(title)}</button>`).join('');
    return `<div class="wiki-shell">
      <aside class="wiki-nav">
        <div class="wiki-nav-head">
          <div class="wiki-nav-title">📚 玩法百科</div>
          <p>帮助、规则与 ${engineTotal} 套玩法速查</p>
        </div>
        <label class="wiki-search">
          <span>🔍</span>
          <input id="wikiSearch" type="search" placeholder="搜索玩法、分类或问题…" autocomplete="off">
          <button id="wikiSearchClear" type="button" title="清空搜索" hidden>✕</button>
        </label>
        <nav class="wiki-toc" id="wikiToc">${nav}</nav>
        <button class="btn-ghost wiki-back" id="wikiBackBtn">← 返回大厅</button>
      </aside>
      <div class="wiki-body" id="wikiBody">
        <header class="wiki-hero">
          <div class="wiki-hero-copy">
            <div class="wiki-badge">📚 小金游戏厅 · 玩法百科</div>
            <h1>不会玩？先来这里翻一翻</h1>
            <p>33060 款游戏怎么挑、三档难度差在哪、语音引导怎么开、两位玩家的记录怎么存，还有 ${engineTotal} 套玩法的规则速查，全部写在这里。</p>
          </div>
          <div class="wiki-hero-stats">
            <div><strong>${ctx.games.length}</strong><span>款游戏</span></div>
            <div><strong>${engineTotal}</strong><span>套玩法</span></div>
            <div><strong>${NAV.length}</strong><span>个主题</span></div>
          </div>
        </header>
        <div class="wiki-empty" id="wikiEmpty" hidden>没有找到相关内容，换个关键词试试，比如「语音」「加法」「存档」。</div>
        ${quickstartSec()}
        ${tourSec()}
        ${difficultySec()}
        ${voiceSec()}
        ${fxSec()}
        ${playersSec()}
        ${keysSec()}
        ${catalogHTML(ctx)}
        ${enginesSec(ctx, buckets)}
        ${faqSec()}
      </div>
    </div>`;
  }

  /* 关键词过滤：有 data-wiki-item 的区块按条目过滤，其余按整段文字匹配 */
  function filter(root, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!root) return 0;
    let shown = 0;
    const items = root.querySelectorAll('[data-wiki-item]');
    items.forEach((el) => {
      const hit = !q || (el.dataset.search || el.textContent || '').toLowerCase().includes(q);
      el.hidden = !hit;
      if (hit) shown++;
    });
    root.querySelectorAll('.wiki-sec').forEach((secEl) => {
      if (!q) { secEl.hidden = false; return; }
      const own = secEl.querySelectorAll('[data-wiki-item]');
      if (own.length) {
        secEl.hidden = !Array.from(own).some((el) => !el.hidden);
      } else {
        const text = (secEl.dataset.search || secEl.textContent || '').toLowerCase();
        secEl.hidden = !text.includes(q);
      }
    });
    return shown;
  }

  return { render, filter, NAV, FAQ };
})();
