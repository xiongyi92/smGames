/* 平台主程序：33060 款游戏大厅、动态引擎注册、成绩与收藏持久化 */
(function () {
  const $ = (id) => document.getElementById(id);
  const CLASSIC = ['action', 'puzzle', 'memory', 'reflex', 'strategy', 'casual'];
  const ADVANCE = ['advance', 'classic', 'brain'];
  const KIDS = ['kids-math', 'kids-chinese', 'kids-english', 'kids-cognition', 'kids-play'];
  const EDU = ['edu-physics', 'edu-chemistry', 'edu-biology', 'edu-chinese', 'edu-math', 'edu-art', 'edu-science'];
  const WORD = ['word-g1', 'word-g2', 'word-g3', 'word-g4', 'word-g5', 'word-g6'];
  const CHILD_CATS = [...KIDS, ...EDU, ...WORD];
  /* 儿童专区二级/三级筛选：板块 → 学科或年级 → 学段或题型 */
  const KID_STAGES = [
    '幼儿园小班', '幼儿园中班', '幼儿园大班', '幼小衔接',
    '一年级上', '一年级下', '二年级上', '二年级下',
    '三年级上', '三年级下', '四年级上', '四年级下',
    '五年级上', '五年级下', '六年级上', '六年级下',
  ];
  const GRADE_LABEL = {
    'word-g1': '一年级', 'word-g2': '二年级', 'word-g3': '三年级',
    'word-g4': '四年级', 'word-g5': '五年级', 'word-g6': '六年级',
  };
  const CAT_INFO = {
    action: ['动作街机', '🚀'], puzzle: ['益智逻辑', '🧩'], memory: ['记忆脑力', '🧠'],
    reflex: ['反应挑战', '⚡'], strategy: ['棋牌策略', '♟️'], casual: ['休闲技巧', '🎯'],
    advance: ['进阶街机', '🚀'], classic: ['经典变奏', '🀄'], brain: ['脑力训练', '🧠'],
    'kids-math': ['儿童数学', '🔢'], 'kids-chinese': ['儿童语文', '📖'], 'kids-english': ['儿童英语', '🔤'],
    'kids-cognition': ['儿童认知', '🌈'], 'kids-play': ['儿童乐园', '🧸'],
    'edu-physics': ['物理乐园', '🔬'], 'edu-chemistry': ['化学实验室', '🧪'],
    'edu-chinese': ['语文王国', '📚'], 'edu-math': ['数学思维', '🧮'],
    'edu-art': ['美术创意', '🎨'], 'edu-science': ['科学探索', '🌍'],
    'edu-biology': ['生物乐园', '🧬'],
    'word-g1': ['一年级应用题', '1️⃣'], 'word-g2': ['二年级应用题', '2️⃣'],
    'word-g3': ['三年级应用题', '3️⃣'], 'word-g4': ['四年级应用题', '4️⃣'],
    'word-g5': ['五年级应用题', '5️⃣'], 'word-g6': ['六年级应用题', '6️⃣'],
  };
  const CAT_NAMES = Object.fromEntries(Object.entries(CAT_INFO).map(([k, v]) => [k, v[0]]));
  const GROUPS = [
    { id: 'all', name: '全部游戏', icon: '🎮', cats: null },
    { id: 'edu', name: '学科乐园', icon: '🔬', cats: EDU },
    { id: 'kids', name: '儿童专区', icon: '🧸', cats: [...KIDS, ...WORD] },
    { id: 'classic', name: '经典', icon: '✨', cats: CLASSIC },
    { id: 'advance', name: '进阶', icon: '🔥', cats: ADVANCE },
    { id: 'favorites', name: '我的收藏', icon: '❤️', cats: null },
  ];
  const PAGE = 120;
  const AUTO_NEXT_SEC = 5;

  const autoNext = { ticker: 0, nextId: null, remain: 0, skipRules: false, mode: '' };

  const state = {
    games: [], users: [], user: null,
    scores: {}, plays: {}, recent: {}, favorites: [], totalPlays: 0,
    group: 'all', filter: 'all', section: 'all', stage: 'all', topic: 'all', query: '', shown: PAGE,
    current: null, instance: null, lastResult: null, fullscreen: false, platformFs: false, loop: false,
    history: { scope: 'all', entries: [], summary: null, open: false, seq: 0 },
    lastSave: null,
  };
  let historyClearTimer = 0;

  async function api(path, opts) {
    /* 手机 APK 离线模式：接口由 localStorage 复刻，不依赖本机服务 */
    if (window.SM_APP_MODE && SM.LocalAPI) return SM.LocalAPI.api(path, opts);
    const headers = Object.assign({}, (opts && opts.headers) || {});
    if (state.user) headers['X-User-Id'] = state.user.id;
    const res = await fetch(path, Object.assign({}, opts || {}, { headers }));
    if (!res.ok) throw new Error('请求失败: ' + res.status);
    return res.json();
  }
  function post(path, data) {
    return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  }
  function applySnapshot(store) {
    state.scores = store.scores || {};
    state.plays = store.plays || {};
    state.recent = store.recent || {};
    state.favorites = store.favorites || [];
    state.totalPlays = store.total_plays || 0;
    if (Array.isArray(store.users)) state.users = store.users;
    if (store.user) state.user = store.user;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function stars(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }
  function groupOf(cat) {
    if (CLASSIC.includes(cat)) return 'classic';
    if (ADVANCE.includes(cat)) return 'advance';
    if (KIDS.includes(cat) || WORD.includes(cat)) return 'kids';
    if (EDU.includes(cat)) return 'edu';
    return 'all';
  }
  function stageOf(g) {
    const n = g && g.cfg ? Number(g.cfg.stage) : NaN;
    return Number.isFinite(n) ? n : null;
  }
  function topicOf(g) {
    return (g && g.cfg && g.cfg.topic) || '';
  }
  function isKidGame(g) { return KIDS.includes(g.category); }
  function isWordGame(g) { return WORD.includes(g.category); }
  function relativeTime(ts) {
    if (!ts) return '较早';
    const diff = Math.max(0, Math.floor(Date.now() / 1000) - ts);
    if (diff < 60) return '刚刚';
    if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`;
    if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`;
    if (diff < 172800) return '昨天';
    const d = new Date(ts * 1000);
    return `${d.getMonth() + 1}月${d.getDate()}日`;
  }
  function playedGames() {
    const ids = new Set([...Object.keys(state.plays), ...Object.keys(state.recent)]);
    const list = [];
    for (const id of ids) {
      const game = state.games.find(g => g.id === id);
      if (!game) continue;
      const history = state.recent[id] || [];
      const last = history.length ? history[history.length - 1] : null;
      const lastTs = history.reduce((m, h) => Math.max(m, h.ts || 0), 0);
      list.push({ game, lastTs, lastScore: last ? last.score : 0, best: state.scores[id] || 0, plays: state.plays[id] || 0 });
    }
    return list.sort((a, b) => b.lastTs - a.lastTs || b.plays - a.plays);
  }
  function renderRecent() {
    const list = playedGames();
    const box = $('recentSection');
    if (!list.length) { box.hidden = true; return; }
    box.hidden = false;
    const who = state.user ? `${state.user.avatar} ${state.user.name} ` : '';
    $('recentSummary').textContent = `${who}共玩过 ${list.length} 款 · 最新玩的排在最前`;
    $('recentStrip').innerHTML = list.slice(0, 30).map((it, i) => {
      const g = it.game;
      const cls = CHILD_CATS.includes(g.category) ? 'is-kids' : '';
      return `<article class="recent-card ${cls}" data-id="${esc(g.id)}" tabindex="0" title="点击重新玩：${esc(g.name)}">
        ${i === 0 ? '<span class="recent-new">最新</span>' : ''}
        <div class="recent-icon">${esc(g.icon)}</div>
        <div class="recent-main">
          <h4>${esc(g.name)}</h4>
          <div class="recent-cat">${esc(CAT_NAMES[g.category] || g.category)} · ${esc(stars(g.difficulty))}</div>
          <div class="recent-meta"><span>🏆 ${it.best}</span><span>🎮 ${it.plays} 次</span></div>
        </div>
        <div class="recent-time">${relativeTime(it.lastTs)}<small>上次 ${it.lastScore} 分</small></div>
      </article>`;
    }).join('');
    $('recentStrip').querySelectorAll('.recent-card').forEach(card => {
      card.onclick = () => openGame(card.dataset.id);
      card.onkeydown = (e) => { if (e.key === 'Enter') openGame(card.dataset.id); };
    });
  }

  /* 把列表按桶轮流交错，避免「全部」前 120 款全是同一类变体 */
  function interleave(list, keyOf) {
    const buckets = new Map();
    for (const g of list) {
      const key = keyOf(g);
      let arr = buckets.get(key);
      if (!arr) { arr = []; buckets.set(key, arr); }
      arr.push(g);
    }
    const keys = Array.from(buckets.keys()).sort();
    let max = 0;
    for (const arr of buckets.values()) max = Math.max(max, arr.length);
    const out = [];
    for (let i = 0; i < max; i++) {
      for (const key of keys) {
        const arr = buckets.get(key);
        if (i < arr.length) out.push(arr[i]);
      }
    }
    return out;
  }
  function mixLists(a, b, ratioA, ratioB) {
    const out = [];
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      for (let k = 0; k < ratioA && i < a.length; k++) out.push(a[i++]);
      for (let k = 0; k < ratioB && j < b.length; k++) out.push(b[j++]);
      if (i >= a.length && j >= b.length) break;
    }
    return out;
  }
  function topicOrder(list) {
    const idx = new Map();
    for (const g of list) {
      let per = idx.get(g.category);
      if (!per) { per = new Map(); idx.set(g.category, per); }
      const t = topicOf(g);
      if (!per.has(t)) per.set(t, per.size);
    }
    return interleave(list, (g) => {
      const per = idx.get(g.category);
      const ti = (per && per.get(topicOf(g))) || 0;
      const gi = Math.max(0, WORD.indexOf(g.category));
      return String(ti).padStart(2, '0') + '|' + String(gi).padStart(2, '0');
    });
  }
  function diverseOrder(list) {
    if (!list.length || state.group !== 'kids') return list;
    /* 儿童游戏按 学段 × 学科 轮流；应用题按 题型 × 年级 轮流；
     * 「全部」板块再把两边按 2:1 穿插，前 120 款不会只剩同一类。 */
    const kids = list.filter(isKidGame);
    const words = list.filter(isWordGame);
    const kidOrdered = kids.length ? interleave(kids, (g) => {
      const s = stageOf(g);
      const ci = Math.max(0, KIDS.indexOf(g.category));
      return String(s == null ? 99 : s).padStart(2, '0') + '|' + String(ci).padStart(2, '0');
    }) : [];
    const wordOrdered = words.length ? topicOrder(words) : [];
    if (state.section === 'kids') return kidOrdered;
    if (state.section === 'word') return wordOrdered;
    return mixLists(kidOrdered, wordOrdered, 2, 1);
  }

  function visibleGames() {
    const q = state.query.trim().toLowerCase();
    const list = state.games.filter((g) => {
      if (state.group === 'favorites' && !state.favorites.includes(g.id)) return false;
      if (state.group !== 'all' && state.group !== 'favorites' && groupOf(g.category) !== state.group) return false;
      if (state.group === 'kids') {
        if (state.section === 'kids' && !isKidGame(g)) return false;
        if (state.section === 'word' && !isWordGame(g)) return false;
        if (state.section === 'all' && !isKidGame(g) && !isWordGame(g)) return false;
        if (state.stage !== 'all' && (!isKidGame(g) || stageOf(g) !== state.stage)) return false;
        if (state.topic !== 'all' && (!isWordGame(g) || topicOf(g) !== state.topic)) return false;
      }
      if (state.filter !== 'all' && g.category !== state.filter) return false;
      if (!q) return true;
      return (g.name + ' ' + g.en + ' ' + g.desc + ' ' + CAT_NAMES[g.category]).toLowerCase().includes(q);
    });
    return diverseOrder(list);
  }

  function updateHeroCopy() {
    const inKids = state.group === 'kids';
    const inEdu = state.group === 'edu';
    const u = state.user;
    if ($('heroHello')) {
      $('heroHello').textContent = u
        ? `${u.avatar || '👋'} ${u.name}，欢迎回来！已玩 ${u.total_plays} 局 · 收藏 ${u.favorites} 款`
        : '👋 欢迎回来';
    }
    if (inEdu) {
      $('heroBadge').textContent = '🧬 学科乐园 16800 款 · 物理 / 化学 / 生物 / 语文 / 数学 / 美术 / 科学';
      $('heroTitle').innerHTML = '玩着学、学着玩，<span>小小科学家出发啦</span>';
      $('heroDesc').textContent = '把课堂知识变成 16800 款可动手的互动小游戏：投篮学重力、调电路点灯泡、配试剂调颜色、认动物排食物链、接古诗算周长、画对称涂像素；20 个童趣主题 × 10 种玩法模式，三档难度循序渐进，答对还有彩带庆祝与小黄鸡加油，还会用语音把规则和鼓励读出来！';
      $('heroEduBtn').textContent = '🎲 随机玩一款学科游戏';
      $('heroKidsBtn').textContent = '🧸 去儿童专区';
      $('heroWordBtn').textContent = '📝 应用题 8000';
    } else if (inKids && state.section === 'word') {
      $('heroBadge').textContent = '📝 小学数学应用题 8000 道 · 一年级到六年级 · 62 类题型 · 每题都有分步解析';
      $('heroTitle').innerHTML = '读题、列式、作答，<span>把应用题变成闯关</span>';
      $('heroDesc').textContent = '已进入「儿童专区 › 应用题」：一年级加减与比多比少，二年级乘除与单位换算，三年级周长面积与有余数除法，四年级速度总价与鸡兔同笼，五年级小数、面积与相遇问题，六年级分数、百分数、圆与圆柱圆锥。用上方「板块 / 年级 / 题型」三级筛选，或直接搜索题名；每题独立成关，支持选择或数字键盘作答，答对后展示分步解析，通关倒数 5 秒自动进入下一题。列表每次展示 120 道，点「加载更多」继续翻。';
      $('heroEduBtn').textContent = '🔬 去学科乐园';
      $('heroKidsBtn').textContent = '🧸 儿童游戏 8000';
      $('heroWordBtn').textContent = '🎲 随机做一道应用题';
    } else if (inKids && state.section === 'kids') {
      $('heroBadge').textContent = '🧸 儿童游戏 8000 款 · 幼儿园小班到六年级下 · 16 学段 × 数学 / 语文 / 英语 / 认知 / 乐园';
      $('heroTitle').innerHTML = '边玩边学，<span>答对就有彩带烟花</span>';
      $('heroDesc').textContent = '专为孩子设计的 8000 款启蒙小游戏：从幼儿园小班到六年级下共 16 个学段，看图数数、拼音识字、单词拼写、颜色形状、翻牌拼图、涂色迷宫；数学数字范围随年级逐步放大，三档难度循序渐进，吉祥物小黄鸡陪着一起闯关，答对还有彩带、星光与连击徽章，语音小老师会读规则、念题目、夸宝贝！用上方「学段」下拉框和学科分类细选，列表每次展示 120 款，点「加载更多」继续翻。';
      $('heroEduBtn').textContent = '🔬 去学科乐园';
      $('heroKidsBtn').textContent = '🎲 随机玩一款儿童游戏';
      $('heroWordBtn').textContent = '📝 应用题 8000';
    } else if (inKids) {
      $('heroBadge').textContent = '🧸 儿童专区 16000 款 · 儿童游戏 8000 + 分年级应用题 8000 · 三级筛选好找';
      $('heroTitle').innerHTML = '玩着学、学着玩，<span>一个专区全找得到</span>';
      $('heroDesc').textContent = '儿童专区把 8000 款启蒙游戏和 8000 道小学数学应用题放在一起：先选板块（儿童游戏 / 应用题），再选分类（5 大学科 / 6 个年级），最后按 16 个学段或 62 类题型细选，也可以直接搜索题名或玩法。儿童游戏从幼儿园小班到六年级下，应用题一至六年级独立成关，每题都有分步解析；列表每次展示 120 款，点「加载更多」继续翻。';
      $('heroEduBtn').textContent = '🔬 去学科乐园';
      $('heroKidsBtn').textContent = '🧸 儿童游戏 8000';
      $('heroWordBtn').textContent = '📝 应用题 8000';
    } else {
      $('heroBadge').textContent = '🎈 33060 款免安装游戏 · 16800 学科乐园 + 16000 儿童专区 + 260 经典进阶';
      $('heroTitle').innerHTML = '打开就开玩，<span>边玩边学更有趣</span>';
      $('heroDesc').textContent = '物理实验、化学魔法、生物探秘、语文识字、数学思维、美术创作、科学探索，还有动作街机，以及整合了 8000 款儿童启蒙与 8000 道分年级应用题的儿童专区，共 33060 款零安装即开即玩；支持三档难度、开局详细规则、语音朗读引导、答对彩带庆祝，成绩与「最近玩过」自动保存。';
      $('heroEduBtn').textContent = '🔬 去学科乐园';
      $('heroKidsBtn').textContent = '🧸 去儿童专区';
      $('heroWordBtn').textContent = '📝 应用题 8000';
    }
  }

  function renderTabs() {
    document.body.classList.toggle('kids-hub', state.group === 'kids');
    document.body.classList.toggle('edu-hub', state.group === 'edu');
    document.body.classList.toggle('fx-off-hub', !!(SM.Fx && !SM.Fx.isEnabled()));
    updateHeroCopy();
    $('categoryTabs').innerHTML = GROUPS.map((grp) => {
      const count = grp.id === 'favorites' ? state.favorites.length
        : grp.cats ? state.games.filter(g => grp.cats.includes(g.category)).length : state.games.length;
      const cls = `tab ${state.group === grp.id ? 'active' : ''} ${grp.id === 'kids' || grp.id === 'edu' ? 'tab-kids' : ''} ${grp.id === 'edu' ? 'tab-edu' : ''}`;
      return `<button class="${cls}" data-group="${grp.id}">${grp.icon} ${grp.name}<span class="num">${count}</span></button>`;
    }).join('');
    $('categoryTabs').querySelectorAll('.tab').forEach((b) => {
      b.onclick = () => {
        state.group = b.dataset.group;
        state.filter = 'all'; state.section = 'all'; state.stage = 'all'; state.topic = 'all'; state.shown = PAGE;
        renderTabs(); renderSubTabs(); renderGrid();
      };
    });
  }

  /* ===== 儿童专区三级筛选：板块（儿童游戏 / 应用题）→ 分类 → 学段 / 题型 ===== */
  function kidsScopeStats() {
    const stats = {
      section: { all: 0, kids: 0, word: 0 },
      cat: {}, stage: {}, stageCat: {},
      topics: new Map(),
    };
    for (const g of state.games) {
      const kid = isKidGame(g), word = isWordGame(g);
      if (!kid && !word) continue;
      stats.section.all += 1;
      if (kid) stats.section.kids += 1; else stats.section.word += 1;
      stats.cat[g.category] = (stats.cat[g.category] || 0) + 1;
      if (kid) {
        const s = stageOf(g);
        if (s != null) {
          stats.stage[s] = (stats.stage[s] || 0) + 1;
          const key = g.category + '|' + s;
          stats.stageCat[key] = (stats.stageCat[key] || 0) + 1;
        }
      } else {
        const t = topicOf(g);
        let per = stats.topics.get(g.category);
        if (!per) { per = new Map(); stats.topics.set(g.category, per); }
        per.set(t, (per.get(t) || 0) + 1);
      }
    }
    return stats;
  }

  function kidsFilterHTML() {
    const stats = kidsScopeStats();
    const section = state.section;
    const sectionDefs = [
      ['all', '🌈', '全部板块', stats.section.all, '儿童游戏 + 应用题，共 16000 款'],
      ['kids', '🧸', '儿童游戏', stats.section.kids, '5 大学科 × 16 个学段'],
      ['word', '📝', '应用题', stats.section.word, '6 个年级 × 62 类题型'],
    ];
    const sectionHTML = sectionDefs.map(([id, icon, name, n, tip]) =>
      `<button class="subtab section-chip ${section === id ? 'active' : ''}" data-section="${id}" title="${esc(tip)}">${icon} ${name}<span class="num">${n}</span></button>`
    ).join('');

    const catChip = (cat, count) => {
      const active = state.filter === cat;
      if (cat === 'all') {
        return `<button class="subtab ${active ? 'active' : ''}" data-cat="all">🌐 全部分类<span class="num">${count}</span></button>`;
      }
      const info = CAT_INFO[cat] || [cat, '🎮'];
      return `<button class="subtab ${active ? 'active' : ''}" data-cat="${cat}">${info[1]} ${info[0]}<span class="num">${count}</span></button>`;
    };
    const sectionTotal = section === 'kids' ? stats.section.kids : section === 'word' ? stats.section.word : stats.section.all;
    let catHTML = `<span class="filter-label">分类</span>${catChip('all', sectionTotal)}`;
    if (section === 'kids') {
      catHTML += KIDS.map((c) => catChip(c, stats.cat[c] || 0)).join('');
    } else if (section === 'word') {
      catHTML += WORD.map((c) => catChip(c, stats.cat[c] || 0)).join('');
    } else {
      catHTML += KIDS.map((c) => catChip(c, stats.cat[c] || 0)).join('');
      catHTML += WORD.map((c) => catChip(c, stats.cat[c] || 0)).join('');
    }

    let detailHTML = '';
    if (section === 'kids') {
      const stageTotal = state.filter === 'all' ? stats.section.kids : (stats.cat[state.filter] || 0);
      const opts = [`<option value="all">全部学段（${stageTotal} 款）</option>`];
      KID_STAGES.forEach((name, i) => {
        const n = state.filter === 'all' ? (stats.stage[i] || 0) : (stats.stageCat[state.filter + '|' + i] || 0);
        opts.push(`<option value="${i}">${name}（${n} 款）</option>`);
      });
      detailHTML = `<span class="filter-label">学段</span>
        <select class="filter-select" id="stageSelect" aria-label="按学段筛选">${opts.join('')}</select>
        <span class="filter-hint">16 个学段：幼儿园小班 → 六年级下</span>`;
    } else if (section === 'word') {
      const grades = state.filter === 'all' ? WORD : [state.filter];
      const topicTotal = state.filter === 'all' ? stats.section.word : (stats.cat[state.filter] || 0);
      const opts = [`<option value="all">全部题型（${topicTotal} 道）</option>`];
      for (const grade of grades) {
        const per = stats.topics.get(grade);
        if (!per) continue;
        opts.push(`<optgroup label="${GRADE_LABEL[grade] || grade}（${stats.cat[grade] || 0} 道）">`);
        for (const [topic, n] of per) opts.push(`<option value="${esc(grade + '|' + topic)}">${esc(topic)}（${n} 道）</option>`);
        opts.push('</optgroup>');
      }
      detailHTML = `<span class="filter-label">题型</span>
        <select class="filter-select" id="topicSelect" aria-label="按题型筛选">${opts.join('')}</select>
        <span class="filter-hint">62 类题型，按年级分组</span>`;
    } else {
      detailHTML = `<span class="filter-label">细选</span>
        <span class="filter-hint">先选「儿童游戏」可按 16 个学段筛选，选「应用题」可按 6 个年级 × 62 类题型筛选；也可直接点上方分类。</span>`;
    }

    const hasDetail = state.filter !== 'all' || state.stage !== 'all' || state.topic !== 'all';
    const clearHTML = section === 'all' ? ''
      : `<button class="filter-clear" data-clear="1" ${hasDetail ? '' : 'disabled'} title="清空分类与细选条件">✕ 清除筛选</button>`;

    return `<div class="kids-filter">
      <div class="filter-row"><span class="filter-label">板块</span>${sectionHTML}</div>
      <div class="filter-row">${catHTML}</div>
      <div class="filter-row">${detailHTML}${clearHTML}</div>
    </div>`;
  }

  function bindKidsFilter(box) {
    box.querySelectorAll('[data-section]').forEach((b) => {
      b.onclick = () => {
        if (state.section === b.dataset.section) return;
        state.section = b.dataset.section;
        state.filter = 'all'; state.stage = 'all'; state.topic = 'all'; state.shown = PAGE;
        renderSubTabs(); renderGrid();
      };
    });
    box.querySelectorAll('[data-cat]').forEach((b) => {
      b.onclick = () => {
        const cat = b.dataset.cat;
        state.filter = cat;
        if (KIDS.includes(cat)) state.section = 'kids';
        else if (WORD.includes(cat)) state.section = 'word';
        state.stage = 'all'; state.topic = 'all'; state.shown = PAGE;
        renderSubTabs(); renderGrid();
      };
    });
    const stageSel = box.querySelector('#stageSelect');
    if (stageSel) {
      stageSel.value = state.stage === 'all' ? 'all' : String(state.stage);
      stageSel.onchange = () => {
        state.stage = stageSel.value === 'all' ? 'all' : Number(stageSel.value);
        state.shown = PAGE;
        /* 重建筛选栏，让「清除筛选」按钮按当前条件启用/禁用 */
        renderSubTabs();
        renderGrid();
      };
    }
    const topicSel = box.querySelector('#topicSelect');
    if (topicSel) {
      topicSel.value = state.topic === 'all' ? 'all' : `${state.filter}|${state.topic}`;
      topicSel.onchange = () => {
        const v = topicSel.value;
        if (v === 'all') state.topic = 'all';
        else {
          const cut = v.indexOf('|');
          if (cut >= 0) { state.filter = v.slice(0, cut); state.topic = v.slice(cut + 1); }
          else state.topic = v;
        }
        state.stage = 'all'; state.shown = PAGE;
        renderSubTabs(); renderGrid();
      };
    }
    box.querySelectorAll('[data-clear]').forEach((b) => {
      b.onclick = () => {
        state.filter = 'all'; state.stage = 'all'; state.topic = 'all'; state.shown = PAGE;
        renderSubTabs(); renderGrid();
      };
    });
  }

  function renderSubTabs() {
    const grp = GROUPS.find(g => g.id === state.group);
    const box = $('subTabs');
    if (!grp || !grp.cats) { box.innerHTML = ''; box.hidden = true; return; }
    box.hidden = false;
    if (grp.id === 'kids') {
      box.innerHTML = kidsFilterHTML();
      bindKidsFilter(box);
      return;
    }
    const items = [{ id: 'all', name: '全部子分类', icon: '🌐' }, ...grp.cats.map(c => ({ id: c, name: CAT_INFO[c][0], icon: CAT_INFO[c][1] }))];
    box.innerHTML = items.map(c => {
      const count = c.id === 'all' ? state.games.filter(g => grp.cats.includes(g.category)).length
        : state.games.filter(g => g.category === c.id).length;
      return `<button class="subtab ${state.filter === c.id ? 'active' : ''}" data-sub="${c.id}">${c.icon} ${c.name}<span class="num">${count}</span></button>`;
    }).join('');
    box.querySelectorAll('.subtab').forEach(b => {
      b.onclick = () => { state.filter = b.dataset.sub; state.shown = PAGE; renderSubTabs(); renderGrid(); };
    });
  }

  function cardHTML(g) {
    const best = state.scores[g.id] || 0, plays = state.plays[g.id] || 0, fav = state.favorites.includes(g.id);
    return `<article class="card" data-cat="${g.category}" data-id="${g.id}" tabindex="0">
      <div class="card-top">
        <div class="card-icon">${esc(g.icon)}</div>
        <button class="fav-btn" data-fav="${g.id}" title="${fav ? '取消收藏' : '收藏'}">${fav ? '❤️' : '🤍'}</button>
      </div>
      <div><h3>${esc(g.name)}</h3><div class="card-en">${esc(g.en)}</div></div>
      <div class="card-desc">${esc(g.desc)}</div>
      <div class="card-meta">
        <span class="card-tag">${CAT_NAMES[g.category] || g.category} · <span class="stars">${stars(g.difficulty)}</span></span>
        <span class="card-score">${best ? '🏆 ' + best : plays ? '已玩 ' + plays + ' 次' : 'NEW'}</span>
      </div>
      <div class="card-diff"><span class="diff-badge d-${SM.getDifficulty()}">难度：${SM.getDifficultyLabel()}</span></div>
    </article>`;
  }

  function bindCards() {
    $('gameGrid').querySelectorAll('.card').forEach((card) => {
      card.onclick = (e) => { if (e.target.closest('.fav-btn')) return; openGame(card.dataset.id); };
      card.onkeydown = (e) => { if (e.key === 'Enter') openGame(card.dataset.id); };
    });
    $('gameGrid').querySelectorAll('.fav-btn').forEach((btn) => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const id = btn.dataset.fav, fav = !state.favorites.includes(id);
        try {
          const r = await post('/api/favorites', { game_id: id, favorite: fav });
          state.favorites = r.favorites;
          updateStatsUI();
          renderTabs(); renderGrid();
          if (state.current === id) updateFavButton();
        } catch (err) { setHint('收藏失败：' + err.message); }
      };
    });
  }

  function renderEmpty() {
    const box = $('emptyChips');
    const text = $('emptyText');
    if (text) {
      const q = state.query.trim();
      text.textContent = q
        ? `没有找到和「${q}」有关的小游戏，换个关键词试试，或者点下面的推荐：`
        : '这个分类里还没有内容，看看这些推荐吧：';
    }
    if (!box) return;
    const tips = ['加法', '古诗', '英语', '贪吃蛇', '颜色', '2048'];
    box.innerHTML = tips.map((t) => `<button class="empty-chip" data-q="${esc(t)}">🔎 ${esc(t)}</button>`).join('')
      + '<button class="empty-chip empty-chip-reset" data-reset="1">♻️ 查看全部游戏</button>';
    box.querySelectorAll('.empty-chip').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.reset) {
          state.group = 'all'; state.filter = 'all'; state.section = 'all'; state.stage = 'all'; state.topic = 'all'; state.query = ''; state.shown = PAGE;
          if ($('searchInput')) $('searchInput').value = '';
          syncSearchClear(); renderTabs(); renderSubTabs(); renderGrid();
          return;
        }
        state.group = 'all'; state.filter = 'all'; state.section = 'all'; state.stage = 'all'; state.topic = 'all'; state.query = b.dataset.q; state.shown = PAGE;
        if ($('searchInput')) $('searchInput').value = b.dataset.q;
        syncSearchClear(); renderTabs(); renderSubTabs(); renderGrid();
      };
    });
  }

  function activePath() {
    if (state.group !== 'kids') return '';
    const parts = ['儿童专区'];
    if (state.section === 'kids') parts.push('儿童游戏');
    else if (state.section === 'word') parts.push('应用题');
    if (state.filter !== 'all') parts.push(CAT_NAMES[state.filter] || state.filter);
    if (state.stage !== 'all') parts.push(KID_STAGES[state.stage] || ('学段 ' + state.stage));
    if (state.topic !== 'all') parts.push(state.topic);
    return parts.join(' › ');
  }

  function renderGrid() {
    const list = visibleGames();
    const slice = list.slice(0, state.shown);
    const search = state.query ? `（搜索：${esc(state.query)}）` : '';
    const path = activePath();
    const pathHTML = path ? `<span class="result-path">${esc(path)}</span> · ` : '';
    $('resultLine').innerHTML = `${pathHTML}共 <b>${list.length}</b> 款游戏 · 已显示 <b>${slice.length}</b> 款 · 难度：${SM.getDifficultyLabel()}${search}`;
    $('emptyState').hidden = list.length > 0;
    if (!list.length) renderEmpty();
    $('gameGrid').innerHTML = slice.map(cardHTML).join('');
    $('loadMore').hidden = slice.length >= list.length;
    $('loadMore').textContent = `加载更多（剩余 ${list.length - slice.length} 款）`;
    bindCards();
  }

  function syncSearchClear() {
    const btn = $('searchClear');
    const input = $('searchInput');
    if (btn && input) btn.hidden = !input.value;
  }

  function updateStatsUI() {
    $('heroGames').textContent = state.games.length;
    $('heroPlays').textContent = state.totalPlays;
    $('heroFavs').textContent = state.favorites.length;
    $('statPill').textContent = '🎮 ' + state.totalPlays;
  }
  function setHint(msg) { $('playHint').textContent = msg; }

  /* 玩家切换：熊学宇 / 熊学浩 各自独立保存成绩、收藏与最近玩过 */
  function renderUserSwitch() {
    const box = $('userSwitch');
    if (!box) return;
    box.innerHTML = state.users.map((u) => {
      const active = state.user && u.id === state.user.id;
      return `<button class="user-chip ${active ? 'active' : ''}" data-user="${esc(u.id)}" style="--u-color:${esc(u.color || '#4da3ff')}" title="切换到 ${esc(u.name)}：已玩 ${u.total_plays} 局 · 收藏 ${u.favorites} 款 · 最高分合计 ${u.best_total}">
        <span class="user-ava">${esc(u.avatar || '🙂')}</span>
        <span class="user-name">${esc(u.name)}</span>
        <span class="user-plays">${u.total_plays}</span>
      </button>`;
    }).join('');
    box.querySelectorAll('.user-chip').forEach((btn) => { btn.onclick = () => switchUser(btn.dataset.user); });
    syncPlayerUI();
  }
  function syncPlayerUI() {
    const u = state.user;
    if (!u) return;
    if ($('playUser')) $('playUser').textContent = `${u.avatar || '🙂'} ${u.name}`;
    document.body.dataset.user = u.id;
  }
  async function switchUser(id) {
    if (!id || (state.user && state.user.id === id)) return;
    try {
      const snap = await post('/api/users/select', { user_id: id });
      applySnapshot(snap);
      try { localStorage.setItem('smgames_user', id); } catch (_) {}
      renderUserSwitch(); updateStatsUI(); renderRecent(); renderTabs(); renderSubTabs(); renderGrid();
      if (state.current) {
        updateFavButton();
        $('hudBest').textContent = state.scores[state.current] || 0;
        $('resultBest').textContent = '';
      }
      setHint(`已切换到 ${state.user.avatar} ${state.user.name}，成绩和收藏都单独保存哦～`);
    } catch (err) { setHint('切换玩家失败：' + err.message); }
  }
  function updateFavButton() {
    if (!state.current) return;
    const fav = state.favorites.includes(state.current);
    $('favPlayBtn').textContent = fav ? '❤️' : '🤍';
    $('favPlayBtn').title = fav ? '取消收藏' : '收藏';
  }

  function setHash(hash) {
    try { if (typeof history !== 'undefined' && history.replaceState) history.replaceState(null, '', hash || location.pathname + location.search); } catch (_) {}
  }

  /* ===== 通关自动下一关：结算卡倒数 5 秒，自动打开当前列表的下一款 ===== */
  function clearAutoNext() {
    if (autoNext.ticker) { clearInterval(autoNext.ticker); autoNext.ticker = 0; }
    autoNext.nextId = null;
    autoNext.remain = 0;
    autoNext.skipRules = false;
    autoNext.mode = '';
    const box = $('resultNext');
    if (box) box.hidden = true;
  }
  /* ===== 应用题随机出题：记住最近做过的题与题型，下一题不再按题型顺延成一长串同类题 ===== */
  const wordRecent = { ids: [], topics: [] };
  function rememberWordGame(g) {
    if (!g || !isWordGame(g)) return;
    wordRecent.ids = [g.id, ...wordRecent.ids.filter((id) => id !== g.id)].slice(0, 24);
    const t = topicOf(g);
    if (t) wordRecent.topics = [t, ...wordRecent.topics.filter((x) => x !== t)].slice(0, 6);
  }
  function pickWordNext(cur, list) {
    const grade = list.filter((g) => isWordGame(g) && g.category === cur.category);
    const words = grade.length > 1 ? grade : list.filter(isWordGame);
    let pool = words.filter((g) => g.id !== cur.id);
    if (!pool.length) return null;
    if (wordRecent.ids.length) {
      const fresh = pool.filter((g) => !wordRecent.ids.includes(g.id));
      if (fresh.length) pool = fresh;
    }
    /* 优先避开当前题型和最近 3 类题型；题池里只有同类题（如按题型筛选）时再逐级放宽 */
    const curTopic = topicOf(cur);
    const recentTopics = new Set(wordRecent.topics.slice(0, 3));
    let mixed = pool.filter((g) => {
      const t = topicOf(g);
      return t !== curTopic && !recentTopics.has(t);
    });
    if (!mixed.length) {
      mixed = pool.filter((g) => topicOf(g) !== curTopic);
      if (!mixed.length) mixed = pool;
    }
    return mixed[Math.floor(Math.random() * mixed.length)];
  }
  function nextGameOf() {
    const cur = state.games.find((g) => g.id === state.current);
    if (!cur) return null;
    let list = visibleGames();
    if (!list.some((g) => g.id === state.current)) list = state.games.filter((g) => g.category === cur.category);
    if (list.length < 2) return null;
    /* 应用题在同年级题池里随机抽题，并避开最近做过的题与题型；其他游戏仍按列表顺序顺延 */
    if (isWordGame(cur)) {
      const next = pickWordNext(cur, list);
      if (next) return next;
    }
    const i = list.findIndex((g) => g.id === state.current);
    const next = list[(i + 1) % list.length];
    return next && next.id !== state.current ? next : null;
  }
  function paintAutoNext() {
    if ($('nextCount')) $('nextCount').textContent = Math.max(0, autoNext.remain);
    if ($('nextBar')) $('nextBar').style.width = `${Math.max(0, autoNext.remain) / AUTO_NEXT_SEC * 100}%`;
  }
  function startAutoNext() {
    clearAutoNext();
    const next = nextGameOf();
    const box = $('resultNext');
    if (!next || !box) return;
    const cur = state.games.find((g) => g.id === state.current);
    autoNext.nextId = next.id;
    autoNext.remain = AUTO_NEXT_SEC;
    autoNext.skipRules = !!(cur && isWordGame(cur) && isWordGame(next));
    autoNext.mode = 'next';
    if ($('nextCountText')) $('nextCountText').textContent = '秒后自动进入下一关';
    if ($('nextNowBtn')) $('nextNowBtn').textContent = '⏭ 立即下一关';
    if ($('nextCancelBtn')) $('nextCancelBtn').textContent = '取消自动';
    box.hidden = false;
    if ($('nextName')) $('nextName').textContent = `下一关：${next.icon} ${next.name}`;
    paintAutoNext();
    setHint(`🎉 通关！${AUTO_NEXT_SEC} 秒后自动进入下一关：${next.name}`);
    autoNext.ticker = setInterval(() => {
      autoNext.remain -= 1;
      if (autoNext.remain <= 0) {
        const id = autoNext.nextId;
        const skipRules = autoNext.skipRules;
        clearAutoNext();
        if (id) openGame(id, { skipRules });
        return;
      }
      paintAutoNext();
      SM.sound(640 + (AUTO_NEXT_SEC - autoNext.remain) * 70, 0.05, 'triangle', 0.04);
    }, 1000);
  }

  /* ===== 循环本关：开启后每次结束都自动倒数重玩当前游戏，不跳到下一关 ===== */
  function syncLoopUI() {
    const on = !!state.loop;
    const btn = $('loopBtn');
    if (btn) {
      btn.textContent = on ? '🔁 循环中' : '🔁 循环';
      btn.classList.toggle('is-on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.title = on ? '循环本关已开启：每次结束自动重玩本游戏（点击关闭）' : '循环本关：开启后每次结束自动重玩本游戏，不会跳到下一关';
    }
    const rbtn = $('loopResultBtn');
    if (rbtn) {
      rbtn.textContent = on ? '🔁 循环中（点击停止）' : '🔁 循环本关';
      rbtn.classList.toggle('is-on', on);
      rbtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      rbtn.title = on ? '点击停止循环本关' : '开启后每次结束自动重玩本游戏，不会跳到下一关';
    }
  }
  function startAutoLoop() {
    const cur = state.games.find((g) => g.id === state.current);
    const box = $('resultNext');
    if (!cur || !box || !state.loop) return;
    clearAutoNext();
    autoNext.mode = 'loop';
    autoNext.nextId = cur.id;
    autoNext.remain = AUTO_NEXT_SEC;
    autoNext.skipRules = true;
    if ($('nextCountText')) $('nextCountText').textContent = '秒后自动重新开始本关';
    if ($('nextNowBtn')) $('nextNowBtn').textContent = '🔁 立即重玩';
    if ($('nextCancelBtn')) $('nextCancelBtn').textContent = '停止循环';
    box.hidden = false;
    if ($('nextName')) $('nextName').textContent = `循环本关：${cur.icon} ${cur.name}`;
    paintAutoNext();
    setHint(`🔁 循环本关：${AUTO_NEXT_SEC} 秒后自动重新开始这一关`);
    autoNext.ticker = setInterval(() => {
      autoNext.remain -= 1;
      if (autoNext.remain <= 0) {
        const id = autoNext.nextId;
        clearAutoNext();
        if (id) openGame(id, { skipRules: true });
        return;
      }
      paintAutoNext();
      SM.sound(640 + (AUTO_NEXT_SEC - autoNext.remain) * 70, 0.05, 'triangle', 0.04);
    }, 1000);
  }
  function setLoopMode(on) {
    state.loop = !!on;
    try { localStorage.setItem('smgames_loop', state.loop ? '1' : '0'); } catch (_) {}
    syncLoopUI();
    const overlayOpen = $('resultOverlay') && !$('resultOverlay').hidden;
    if (state.loop) {
      if (state.current && overlayOpen) startAutoLoop();
      else if (state.current) setHint('🔁 已开启循环本关：每次结束后自动重玩本游戏');
    } else if (autoNext.mode === 'loop') {
      clearAutoNext();
      setHint('已关闭循环本关，可以点「再来一局」重玩，或返回大厅');
    } else {
      setHint('已关闭循环本关');
    }
  }

  function openGame(id, opts = {}) {
    const game = state.games.find((g) => g.id === id);
    if (!game) return;
    rememberWordGame(game);
    clearAutoNext();
    hideWiki();
    state.current = id;
    setHash('#play/' + encodeURIComponent(id));
    $('hubView').hidden = true; $('playView').hidden = false;
    document.body.classList.add('playing');
    document.body.classList.toggle('kids-mode', CHILD_CATS.includes(game.category));
    $('playIcon').textContent = game.icon;
    $('playName').textContent = game.name;
    $('playEn').textContent = game.en + ' · ' + (CAT_NAMES[game.category] || game.category);
    $('playControls').textContent = game.controls;
    $('resultOverlay').hidden = true;
    document.body.classList.remove('result-open');
    if ($('backTop')) $('backTop').hidden = true;
    $('hudScore').textContent = '0';
    $('hudBest').textContent = state.scores[id] || 0;
    updateFavButton(); setHint('准备就绪，开始吧！');
    launchGame(id, opts);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function renderRulesDetail(r) {
    const row = (label, val, icon = '') => val
      ? `<div class="rule-row"><span class="rule-key">${icon} ${label}</span><span class="rule-val">${esc(val)}</span></div>` : '';
    const steps = (r.steps || []).map((s, i) => `<li><b>${i + 1}</b>${esc(s)}</li>`).join('');
    $('rulesDetail').innerHTML = `
      <p class="rule-goal">🎯 ${esc(r.goal)}</p>
      ${steps ? `<ol class="rule-steps">${steps}</ol>` : ''}
      ${row('操作', r.controls, '🕹')}
      ${row('得分', r.scoring, '⭐')}
      ${row('通关', r.win, '🏆')}
      ${row('失败', r.lose, '💔')}
      ${row('难度', r.diffTip, '⚙️')}
      ${row('小贴士', r.tip, '💡')}`;
  }

  function launchGame(id, opts = {}) {
    clearAutoNext();
    if (state.instance) { state.instance.dispose(); state.instance = null; }
    $('resultOverlay').hidden = true;
    document.body.classList.remove('result-open');
    $('hudScore').textContent = '0';
    $('hudBest').textContent = state.scores[id] || 0;
    if (!SM.has(id)) { setHint('游戏模块加载失败：' + id); return; }
    try {
      state.instance = SM.create(id, $('gameCanvas'), {
        onScore: (v) => { $('hudScore').textContent = v; },
        onHint: (msg) => setHint(msg),
        onFinish: (score, win, msg, stats) => onGameFinish(id, score, win, msg, stats),
      });
      const game = state.games.find(g => g.id === id);
      if (game && SM.Rules) {
        const rules = SM.Rules.forGame(game, SM.getDifficulty());
        state.instance.setRules(rules);
        renderRulesDetail(rules);
      }
      if (SM.Fx && SM.Fx.announce) SM.Fx.announce(game.icon, game.name);
      if (SM.Voice && SM.Voice.announce) SM.Voice.announce(game.name);
      state.instance.start();
      if (opts && opts.skipRules) state.instance.hideRules();
      if (SM.Fx && SM.Fx.say && SM.Fx.isEnabled() && !state.instance.rules) {
        SM.Fx.say(state.instance, SM.choice(['冲呀！加油！🚀', '准备好啦，开始吧！🌟', '今天也要破纪录！🏆']), 'happy', '🐣', 1.6);
      }
    } catch (err) { console.error(err); setHint('启动失败：' + err.message); }
  }

  async function onGameFinish(id, score, win, msg, stats) {
    state.lastResult = { win: !!win, msg: msg || '' };
    $('resultEmoji').textContent = win ? (score > 0 ? '🎉' : '✅') : '💥';
    $('resultTitle').textContent = win ? '挑战成功' : '游戏结束';
    $('resultMsg').textContent = msg || (win ? '干得漂亮！' : '再试一次吧～');
    $('resultScore').textContent = score;
    $('resultBest').textContent = '';
    $('resultUser').textContent = '';
    const doneGame = state.games.find((g) => g.id === id);
    const trackHistory = !!(doneGame && (/^kids-/.test(doneGame.category) || /^word-/.test(doneGame.category)));
    if ($('resultHistoryBtn')) $('resultHistoryBtn').hidden = !trackHistory;
    $('resultOverlay').hidden = false;
    document.body.classList.add('result-open');
    if (state.loop) startAutoLoop();
    else if (win) startAutoNext();
    else clearAutoNext();
    const result = stats ? {
      win: !!win,
      correct: Number(stats.correct) || 0,
      total: Number(stats.total) || 0,
      wrong: Number(stats.wrong) || 0,
      duration: Number(stats.duration) || 0,
    } : { win: !!win };
    const savePromise = post('/api/scores', { game_id: id, score, result });
    state.lastSave = savePromise;
    try {
      const r = await savePromise;
      state.scores[id] = r.best; state.plays[id] = r.plays; state.totalPlays += 1;
      const hist = state.recent[id] || (state.recent[id] = []);
      hist.push({ score, ts: Math.floor(Date.now() / 1000) });
      if (hist.length > 20) state.recent[id] = hist.slice(-20);
      if (r.user) {
        state.user = r.user;
        state.users = state.users.map((u) => (u.id === r.user.id ? r.user : u));
        renderUserSwitch();
      }
      updateStatsUI(); $('hudBest').textContent = r.best;
      $('resultBest').textContent = r.is_new_best ? '🏆 新纪录！' : `历史最高 ${r.best}`;
      if (state.user) $('resultUser').textContent = `${state.user.avatar} ${state.user.name} 的成绩已保存`;
      renderRecent(); renderTabs(); renderGrid();
    } catch (_) {
      $('resultBest').textContent = '成绩同步失败';
      $('resultUser').textContent = '成绩未保存，请检查服务是否在运行';
    } finally {
      if (state.lastSave === savePromise) state.lastSave = null;
    }
  }

  function backToHub() {
    clearAutoNext();
    if (state.instance) { state.instance.dispose(); state.instance = null; }
    exitFullscreen();
    state.current = null;
    setHash('');
    hideWiki();
    document.body.classList.remove('kids-mode', 'playing');
    $('resultOverlay').hidden = true;
    document.body.classList.remove('result-open');
    $('playView').hidden = true; $('hubView').hidden = false;
    if ($('backTop')) $('backTop').hidden = true;
    renderRecent(); renderTabs(); renderSubTabs(); renderGrid();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function canvasPos(e) {
    const rect = $('gameCanvas').getBoundingClientRect();
    return { x: (e.clientX - rect.left) * SM.W / rect.width, y: (e.clientY - rect.top) * SM.H / rect.height };
  }

  /* ===== 全屏模式 =====
   * 平台全屏：顶栏「⛶」或在大厅按 F，把整个游戏厅（大厅 / 百科 / 游玩页）铺满屏幕；
   * 游戏全屏：游玩页「⛶ 全屏」或游戏中按 F，只把游戏舞台铺满屏幕、收起侧栏。
   */
  function fullscreenElement() {
    return document.fullscreenElement || document.webkitFullscreenElement || null;
  }
  function gameFullscreenElement() {
    const el = fullscreenElement();
    return !!(el && el.classList && el.classList.contains('play-stage'));
  }
  function isFullscreen() {
    return !!(state.fullscreen || gameFullscreenElement());
  }
  function setFullscreenUI(on) {
    state.fullscreen = on;
    const btn = $('fullscreenBtn');
    if (btn) {
      btn.textContent = on ? '⤡ 退出全屏' : '⛶ 全屏';
      btn.classList.toggle('is-full', on);
      btn.title = on ? '退出全屏 (F)' : '全屏模式，玩得更爽 (F)';
    }
    document.body.classList.toggle('game-fullscreen', on);
    const shell = document.querySelector('.play-stage');
    if (shell) shell.classList.toggle('fullscreen-mode', on);
  }
  function enterFullscreen() {
    if (!state.current) return;
    setFullscreenUI(true);
    if (state.platformFs) setPlatformFullscreenUI(false);
    if (window.SM_APP_MODE && window.AndroidUI) {
      try { window.AndroidUI.setFullscreen(true); } catch (_) {}
      if (SM.Voice && SM.Voice.speak) SM.Voice.speak('游戏全屏已开启');
      setHint('⛶ 游戏全屏已开启，再点一次「退出全屏」返回');
      return;
    }
    const el = document.querySelector('.play-stage');
    try {
      if (el && el.requestFullscreen) {
        const p = el.requestFullscreen();
        if (p && p.catch) p.catch(() => {});
      } else if (el && el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
    } catch (_) {}
    if (SM.Voice && SM.Voice.speak) SM.Voice.speak('游戏全屏已开启，按 Esc 键可以退出全屏哦');
    setHint('⛶ 游戏全屏已开启，按 Esc 或再点一次「退出全屏」返回');
  }
  function exitFullscreen() {
    if (!isFullscreen()) return;
    setFullscreenUI(false);
    if (window.SM_APP_MODE && window.AndroidUI) {
      try { window.AndroidUI.setFullscreen(false); } catch (_) {}
      return;
    }
    try {
      if (document.exitFullscreen) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); }
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (_) {}
  }
  function toggleFullscreen() { if (isFullscreen()) exitFullscreen(); else enterFullscreen(); }

  function isPlatformFullscreen() {
    return !!(state.platformFs || fullscreenElement() === document.documentElement);
  }
  function setPlatformFullscreenUI(on) {
    state.platformFs = on;
    const btn = $('platformFsBtn');
    if (btn) {
      btn.textContent = on ? '⤡' : '⛶';
      btn.classList.toggle('is-full', on);
      btn.title = on ? '退出整个平台全屏 (F)' : '整个平台进入全屏，隐藏浏览器边框 (F)';
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    document.body.classList.toggle('platform-fullscreen', on);
  }
  function enterPlatformFullscreen() {
    setPlatformFullscreenUI(true);
    if (window.SM_APP_MODE && window.AndroidUI) {
      try { window.AndroidUI.setFullscreen(true); } catch (_) {}
      if (state.current) setHint('⛶ 整个平台已全屏，再点一次顶栏「⤡」退出');
      return;
    }
    const el = document.documentElement;
    const fail = () => {
      setPlatformFullscreenUI(false);
      if (state.current) setHint('当前浏览器没有允许网页全屏，可以按 F11 进入全屏');
    };
    try {
      const request = el.requestFullscreen || el.webkitRequestFullscreen;
      if (request) {
        const p = request.call(el);
        if (p && p.catch) p.catch(fail);
      } else {
        fail();
      }
    } catch (_) { fail(); }
    if (state.current) setHint('⛶ 整个平台已全屏，按 Esc 或再点一次顶栏「⤡」退出');
    if (SM.Voice && SM.Voice.speak) SM.Voice.speak('整个平台已进入全屏，按 Esc 可以退出哦', { priority: 2 });
  }
  function exitPlatformFullscreen() {
    if (!state.platformFs && fullscreenElement() !== document.documentElement) return;
    setPlatformFullscreenUI(false);
    if (window.SM_APP_MODE && window.AndroidUI) {
      try { window.AndroidUI.setFullscreen(false); } catch (_) {}
      return;
    }
    try {
      if (document.exitFullscreen) { const p = document.exitFullscreen(); if (p && p.catch) p.catch(() => {}); }
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
    } catch (_) {}
  }
  function togglePlatformFullscreen() {
    if (isPlatformFullscreen()) exitPlatformFullscreen(); else enterPlatformFullscreen();
  }

  function bindCanvas() {
    const canvas = $('gameCanvas');
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (!state.instance) return;
      canvas.setPointerCapture?.(e.pointerId);
      const p = canvasPos(e); state.instance.pointer('down', p.x, p.y, e.button);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!state.instance) return;
      const p = canvasPos(e); state.instance.pointer('move', p.x, p.y, e.button);
    });
    window.addEventListener('pointerup', (e) => {
      if (!state.instance) return;
      const p = canvasPos(e); state.instance.pointer('up', p.x, p.y, e.button);
    });
  }

  /* 手机 / 平板：画布下方的虚拟方向键与 A/B/C 操作键，映射成游戏键盘事件 */
  function bindTouchControls() {
    const pad = $('touchControls');
    if (!pad) return;
    const coarse = (window.matchMedia && matchMedia('(pointer: coarse)').matches)
      || (navigator.maxTouchPoints || 0) > 0 || !!window.AndroidApp;
    if (coarse) document.body.classList.add('is-touch');
    pad.querySelectorAll('button[data-key]').forEach((btn) => {
      const key = btn.dataset.key;
      const down = (e) => {
        e.preventDefault();
        if (!state.instance) return;
        btn.classList.add('pressed');
        try { btn.setPointerCapture(e.pointerId); } catch (_) {}
        state.instance.keyDown(key, e);
      };
      const up = (e) => {
        e.preventDefault();
        btn.classList.remove('pressed');
        if (state.instance) state.instance.keyUp(key, e);
      };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('lostpointercapture', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  function syncDifficultyUI() {
    const level = SM.getDifficulty();
    $('diffSwitch').querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.diff === level));
  }
  function syncFxUI() {
    const btn = $('fxBtn');
    if (!btn || !SM.Fx) return;
    const on = SM.Fx.isEnabled();
    btn.textContent = on ? '✨ 特效开' : '✨ 特效关';
    btn.classList.toggle('fx-off', !on);
    document.body.classList.toggle('fx-off-hub', !on);
  }

  /* ===== 语音引导：开关、状态同步与朗读入口 ===== */
  function shortVoiceName(name) {
    return String(name || '').split(/[-(（]/)[0].trim();
  }
  function syncVoiceUI() {
    const V = SM.Voice;
    const supported = !!(V && V.supported);
    const on = supported && V.isEnabled();
    const btn = $('voiceBtn');
    if (btn) {
      btn.textContent = !supported ? '🔇 语音不可用' : on ? '🔊 语音开' : '🔇 语音关';
      btn.classList.toggle('voice-off', !on);
      btn.title = supported
        ? (on ? '语音引导已开启，点击关闭 (V)' : '语音引导已关闭，点击开启 (V)')
        : '当前浏览器不支持语音朗读，请使用 Edge / Chrome';
    }
    const top = $('voiceTopBtn');
    if (top) {
      top.textContent = on ? '🗣️' : '🔇';
      top.classList.toggle('voice-off', !on);
      if (top.setAttribute) top.setAttribute('aria-pressed', on ? 'true' : 'false');
      top.title = supported
        ? (on ? '语音引导已开启，点击关闭 (V)' : '语音引导已关闭，点击开启 (V)')
        : '当前浏览器不支持语音朗读，请使用 Edge / Chrome';
    }
    const st = $('voiceState');
    if (st) {
      const vn = supported && on ? shortVoiceName(V.getVoiceName()) : '';
      st.textContent = !supported
        ? '当前浏览器不支持语音朗读，换用 Edge 或 Chrome 就能听到语音引导啦。'
        : on
          ? `语音引导已开启${vn ? '（' + vn + '）' : ''}：开局读规则、答对夸奖、提示也会读出来。`
          : '语音引导已关闭，点击「🔊 语音」或按 V 键开启。';
    }
    const rate = $('voiceRate');
    const rateVal = $('voiceRateVal');
    if (rate && V) {
      const r = Number(V.getRate()) || 1.06;
      rate.value = r;
      if (rateVal) rateVal.textContent = r.toFixed(2) + '×';
    }
  }
  function toggleVoice(force) {
    const V = SM.Voice;
    if (!V || !V.supported) {
      setHint('当前浏览器不支持语音朗读，建议使用 Edge 或 Chrome 打开');
      syncVoiceUI();
      return false;
    }
    const on = force === undefined ? V.toggle() : V.setEnabled(force);
    syncVoiceUI();
    if (on) {
      if (state.instance && state.instance.rules) V.speakRules(state.instance);
      else V.test();
      setHint('🔊 语音引导已开启，可以按 V 键随时开关');
    } else {
      setHint('🔇 语音引导已关闭');
    }
    return on;
  }
  function replayResult() {
    const V = SM.Voice;
    if (!V || !V.supported) { setHint('当前浏览器不支持语音朗读'); return; }
    if (!V.isEnabled()) toggleVoice(true);
    const r = state.lastResult || {};
    const text = r.win
      ? (r.msg || '干得漂亮！')
      : `游戏结束。${r.msg || '再试一次吧～'}`;
    V.speak(text, { priority: 3, force: true });
  }

  /* ===== 玩法百科（Wiki）：帮助中心 + 分类图鉴 + 玩法引擎速查 ===== */
  function wikiCtx() {
    return {
      games: state.games,
      catInfo: CAT_INFO,
      catNames: CAT_NAMES,
      groups: GROUPS,
      diff: SM.getDifficulty(),
      diffLabel: SM.getDifficultyLabel(),
      favCount: state.favorites.length,
    };
  }
  function hideWiki() {
    const view = $('wikiView');
    if (view) view.hidden = true;
  }
  function openWiki(target) {
    const view = $('wikiView');
    if (!view || !SM.Wiki) { setHint('百科模块加载失败'); return; }
    clearAutoNext();
    if (state.instance) { state.instance.dispose(); state.instance = null; }
    state.current = null;
    $('resultOverlay').hidden = true;
    document.body.classList.remove('result-open');
    $('hubView').hidden = true; $('playView').hidden = true;
    view.hidden = false;
    view.innerHTML = SM.Wiki.render(wikiCtx());
    bindWiki();
    document.body.classList.remove('kids-mode', 'kids-hub', 'edu-hub', 'playing');
    if ($('backTop')) $('backTop').hidden = true;
    setHash('#wiki' + (target ? '/' + encodeURIComponent(target) : ''));
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (target) scrollToWiki('wiki-' + target, true);
    updateWikiActive();
  }
  function closeWiki() {
    hideWiki();
    $('hubView').hidden = false;
    setHash('');
    renderRecent(); renderTabs(); renderSubTabs(); renderGrid();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function scrollToWiki(id, instant) {
    const el = document.getElementById(id);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 92;
    window.scrollTo({ top: Math.max(0, top), behavior: instant ? 'auto' : 'smooth' });
  }
  function updateWikiActive() {
    const view = $('wikiView');
    if (!view || view.hidden) return;
    let cur = null;
    view.querySelectorAll('.wiki-sec').forEach((s) => {
      if (!s.hidden && s.getBoundingClientRect().top <= 150) cur = s.id;
    });
    view.querySelectorAll('.wiki-nav-item').forEach((b) => b.classList.toggle('active', b.dataset.target === cur));
  }
  function applyWikiSearch(q) {
    const body = $('wikiBody');
    if (!body || !SM.Wiki) return;
    const query = String(q || '');
    SM.Wiki.filter(body, query);
    const anySec = Array.from(body.querySelectorAll('.wiki-sec')).some((s) => !s.hidden);
    const empty = $('wikiEmpty');
    if (empty) empty.hidden = !query.trim() || anySec;
    const sum = $('wikiEngSum');
    if (sum) {
      const rows = Array.from(body.querySelectorAll('.wiki-eng-row'));
      const hit = rows.filter((r) => !r.hidden).length;
      sum.textContent = query.trim()
        ? `筛选出 ${hit} / ${rows.length} 套玩法`
        : `共 ${rows.length} 套玩法，当前难度：${SM.getDifficultyLabel()}`;
    }
    const clear = $('wikiSearchClear');
    if (clear) clear.hidden = !query;
  }
  function bindWiki() {
    const view = $('wikiView');
    if (!view) return;
    view.querySelectorAll('.wiki-nav-item').forEach((b) => {
      b.onclick = () => {
        scrollToWiki(b.dataset.target);
        view.querySelectorAll('.wiki-nav-item').forEach((x) => x.classList.toggle('active', x === b));
      };
    });
    const input = $('wikiSearch');
    if (input) {
      input.oninput = () => applyWikiSearch(input.value);
      input.onkeydown = (e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        if (input.value) { input.value = ''; applyWikiSearch(''); }
        else closeWiki();
      };
    }
    const clear = $('wikiSearchClear');
    if (clear) clear.onclick = () => { if (input) { input.value = ''; input.focus(); } applyWikiSearch(''); };
    view.querySelectorAll('.wiki-play').forEach((b) => {
      b.onclick = () => { hideWiki(); openGame(b.dataset.play); };
    });
    view.querySelectorAll('[data-group]').forEach((b) => {
      b.onclick = () => {
        state.group = b.dataset.group;
        state.filter = b.dataset.filter || 'all';
        state.section = 'all'; state.stage = 'all'; state.topic = 'all';
        if (state.group === 'kids' && state.filter !== 'all') {
          if (KIDS.includes(state.filter)) state.section = 'kids';
          else if (WORD.includes(state.filter)) state.section = 'word';
        }
        state.shown = PAGE;
        hideWiki();
        $('hubView').hidden = false;
        setHash('');
        renderRecent(); renderTabs(); renderSubTabs(); renderGrid();
        const tabs = $('categoryTabs');
        if (tabs && tabs.scrollIntoView) tabs.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };
    });
    const back = $('wikiBackBtn');
    if (back) back.onclick = closeWiki;
    view.querySelectorAll('.wiki-sec').forEach((s) => {
      if (!s.querySelector('[data-wiki-item]')) s.dataset.search = (s.textContent || '').toLowerCase();
    });
    applyWikiSearch(input ? input.value : '');
  }

  function goKids(section) {
    state.group = 'kids'; state.section = section;
    state.filter = 'all'; state.stage = 'all'; state.topic = 'all'; state.shown = PAGE;
    document.getElementById('categoryTabs').scrollIntoView?.({ behavior: 'smooth' });
    renderTabs(); renderSubTabs(); renderGrid();
  }

  /* ===== 答题记录：儿童专区 / 应用题的作答历史 ===== */
  function historyDayLabel(ts) {
    if (!ts) return '较早';
    const d = new Date(ts * 1000);
    d.setHours(0, 0, 0, 0);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const days = Math.round((now.getTime() - d.getTime()) / 86400000);
    if (days <= 0) return '今天';
    if (days === 1) return '昨天';
    if (days === 2) return '前天';
    if (days < 7) return `${days} 天前`;
    if (d.getFullYear() === now.getFullYear()) return `${d.getMonth() + 1} 月 ${d.getDate()} 日`;
    return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  }
  function historyClock(ts) {
    if (!ts) return '--:--';
    const d = new Date(ts * 1000);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  function historyDuration(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (!s) return '';
    if (s < 60) return `${s} 秒`;
    const m = Math.floor(s / 60), rest = s % 60;
    return rest ? `${m} 分 ${rest} 秒` : `${m} 分钟`;
  }
  function syncHistoryTabs() {
    const tabs = $('historyTabs');
    if (!tabs) return;
    tabs.querySelectorAll('button[data-scope]').forEach((b) => {
      const on = b.dataset.scope === state.history.scope;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function resetHistoryClear() {
    if (historyClearTimer) { clearTimeout(historyClearTimer); historyClearTimer = 0; }
    const btn = $('historyClearBtn');
    if (!btn) return;
    btn.classList.remove('is-confirm');
    btn.textContent = '🗑 清空记录';
  }
  function historyItemHtml(e) {
    const win = !!e.win;
    const cat = String(e.category || '');
    const isWord = cat.indexOf('word-') === 0;
    const name = e.name || (isWord ? '应用题' : '儿童游戏');
    const total = Math.max(0, Number(e.total) || 0);
    const correct = Math.max(0, Number(e.correct) || 0);
    const wrong = Math.max(0, Number(e.wrong) || 0);
    const dur = historyDuration(e.duration);
    let detail = '';
    if (isWord) {
      detail = win ? '<b class="ok">答对了</b>' : '<b class="bad">答错了</b>';
      if (!win && wrong > 1) detail += `（重试 ${wrong} 次）`;
    } else if (total || correct || wrong) {
      detail = `<b class="ok">答对 ${correct}</b>${total ? ` / ${total} 题` : ''}`;
      if (wrong) detail += ` · <b class="bad">答错 ${wrong}</b>`;
    } else {
      detail = win ? '完成挑战' : '本局未完成';
    }
    if (dur) detail += ` · 用时 ${dur}`;
    const tag = `<span class="history-tag">${esc(CAT_NAMES[cat] || cat)}</span>`;
    const question = isWord && e.question ? `<div class="history-q">${esc(e.question)}</div>` : '';
    const answer = isWord && e.answer ? `<div class="history-answer">答案：${esc(e.answer)}</div>` : '';
    return `<article class="history-item ${win ? 'is-win' : 'is-lose'}">
      <div class="history-mark">${win ? '✅' : '❌'}</div>
      <div class="history-main">
        <div class="history-name">${esc(name)}${tag}</div>
        <div class="history-detail">${detail}</div>
        ${question}${answer}
      </div>
      <div class="history-side"><div class="history-time">${historyClock(Number(e.ts) || 0)}</div><div class="history-score">${Number(e.score) || 0} 分</div></div>
    </article>`;
  }
  function renderHistoryPage() {
    const body = $('historyBody');
    const sum = $('historySummary');
    if (!body || !sum) return;
    const s = state.history.summary || { entries: 0, correct: 0, wrong: 0, rate: 0, today: 0 };
    const entries = state.history.entries;
    sum.innerHTML = entries.length ? `
      <div class="history-stat"><strong>${s.entries || 0}</strong><span>共记录</span></div>
      <div class="history-stat"><strong>${s.today || 0}</strong><span>今天</span></div>
      <div class="history-stat rate"><strong>${s.rate || 0}%</strong><span>正确率</span></div>
      <div class="history-stat"><strong>${s.correct || 0}</strong><span>答对</span></div>
      <div class="history-stat"><strong>${s.wrong || 0}</strong><span>答错</span></div>` : '';
    if (!entries.length) {
      const hint = state.history.scope === 'word'
        ? '还没有应用题的答题记录。<br>去做一道应用题，这里会自动记下时间、对错和用时。'
        : state.history.scope === 'kids'
          ? '还没有儿童游戏的答题记录。<br>去儿童专区玩一局，这里会自动记下时间和答对情况。'
          : '还没有答题记录。<br>儿童专区与应用题的每次作答都会自动记录在这里。';
      body.innerHTML = `<div class="history-empty">
        <span class="he-emoji">📋</span>
        <p>${hint}</p>
        <div class="history-empty-actions">
          <button class="btn-ghost" data-history-go="kids">🧸 去儿童专区</button>
          <button class="btn-ghost" data-history-go="word">📝 去做应用题</button>
        </div>
      </div>`;
      body.querySelectorAll('[data-history-go]').forEach((b) => {
        b.onclick = () => {
          closeHistory();
          if ($('playView') && !$('playView').hidden) backToHub();
          goKids(b.dataset.historyGo);
        };
      });
      return;
    }
    let html = '', lastDay = '';
    for (const e of entries) {
      const day = historyDayLabel(Number(e.ts) || 0);
      if (day !== lastDay) { html += `<div class="history-day">${esc(day)}</div>`; lastDay = day; }
      html += historyItemHtml(e);
    }
    body.innerHTML = html;
    body.scrollTop = 0;
  }
  async function loadHistory() {
    const body = $('historyBody');
    if (!body) return;
    const scope = state.history.scope;
    const seq = ++state.history.seq;
    body.innerHTML = '<div class="history-empty"><span class="he-emoji">⏳</span><p>正在读取答题记录…</p></div>';
    if ($('historySummary')) $('historySummary').innerHTML = '';
    try {
      const r = await api(`/api/history?scope=${scope}&limit=500`);
      if (!state.history.open || state.history.scope !== scope || seq !== state.history.seq) return;
      state.history.entries = Array.isArray(r.entries) ? r.entries : [];
      state.history.summary = r.summary || null;
    } catch (_) {
      if (!state.history.open || state.history.scope !== scope || seq !== state.history.seq) return;
      state.history.entries = [];
      state.history.summary = null;
      body.innerHTML = `<div class="history-empty"><span class="he-emoji">😵</span><p>答题记录读取失败，请确认服务正在运行。</p><div class="history-empty-actions"><button class="btn-ghost" id="historyRetryBtn">重试</button></div></div>`;
      const retry = $('historyRetryBtn');
      if (retry) retry.onclick = () => loadHistory();
      return;
    }
    renderHistoryPage();
  }
  async function openHistory(scope) {
    const modal = $('historyModal');
    if (!modal) return;
    clearAutoNext();
    const target = ['all', 'kids', 'word'].includes(scope) ? scope : 'all';
    state.history.scope = target;
    state.history.open = true;
    modal.hidden = false;
    document.body.classList.add('history-open');
    resetHistoryClear();
    syncHistoryTabs();
    if ($('historyHint')) $('historyHint').textContent = '记录只保存在本机存档，每人最多保留最近 500 条';
    if ($('historyWho')) {
      const who = state.user ? `${state.user.avatar} ${state.user.name}` : '当前玩家';
      $('historyWho').textContent = `${who} · 儿童专区与应用题的每次作答都会自动记录`;
    }
    loadHistory();
    if ($('historyCloseBtn')) $('historyCloseBtn').focus({ preventScroll: true });
    /* 刚结算时成绩可能还在提交，等它落盘后再拉记录，确保本局立刻可见 */
    if (state.lastSave) {
      try { await state.lastSave; } catch (_) {}
      if (state.history.open && state.history.scope === target) loadHistory();
    }
  }
  function closeHistory() {
    const modal = $('historyModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    state.history.open = false;
    document.body.classList.remove('history-open');
    resetHistoryClear();
  }
  async function clearHistoryRecords() {
    const btn = $('historyClearBtn');
    if (!btn) return;
    if (!btn.classList.contains('is-confirm')) {
      btn.classList.add('is-confirm');
      btn.textContent = '再点一次确认清空';
      if (historyClearTimer) clearTimeout(historyClearTimer);
      historyClearTimer = setTimeout(resetHistoryClear, 3500);
      return;
    }
    resetHistoryClear();
    btn.disabled = true;
    try {
      await post('/api/history/clear', {});
      state.history.entries = [];
      state.history.summary = null;
      await loadHistory();
      if ($('historyHint')) $('historyHint').textContent = '已清空当前玩家的答题记录';
    } catch (_) {
      if ($('historyHint')) $('historyHint').textContent = '清空失败，请稍后重试';
    } finally {
      btn.disabled = false;
    }
  }

  function bindGlobal() {
    $('diffSwitch').querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        const level = b.dataset.diff;
        if (SM.getDifficulty() === level) return;
        SM.setDifficulty(level);
        try { localStorage.setItem('smgames_difficulty', level); } catch (_) {}
        syncDifficultyUI(); renderGrid();
        if (state.current) {
          launchGame(state.current);
          setHint(`已切换为「${SM.getDifficultyLabel()}」难度，本局重新开始`);
        }
      };
    });
    $('brandHome').onclick = backToHub;
    $('backBtn').onclick = backToHub;
    $('resultBackBtn').onclick = backToHub;
    $('rulesBtn').onclick = () => { if (state.instance) state.instance.toggleRules(); };
    $('restartBtn').onclick = () => state.current && launchGame(state.current);
    if ($('fullscreenBtn')) $('fullscreenBtn').onclick = () => toggleFullscreen();
    if ($('platformFsBtn')) $('platformFsBtn').onclick = () => togglePlatformFullscreen();
    const syncFs = () => {
      const el = fullscreenElement();
      const gameOn = !!(el && el.classList && el.classList.contains('play-stage'));
      if (state.fullscreen !== gameOn) setFullscreenUI(gameOn);
      const platformOn = el === document.documentElement;
      if (state.platformFs !== platformOn) setPlatformFullscreenUI(platformOn);
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    $('againBtn').onclick = () => { clearAutoNext(); if (state.current) launchGame(state.current); };
    if ($('loopBtn')) $('loopBtn').onclick = () => setLoopMode(!state.loop);
    if ($('loopResultBtn')) $('loopResultBtn').onclick = () => setLoopMode(!state.loop);
    if ($('nextNowBtn')) $('nextNowBtn').onclick = () => {
      const id = autoNext.nextId;
      const skipRules = autoNext.skipRules;
      clearAutoNext();
      if (id) openGame(id, { skipRules });
    };
    if ($('nextCancelBtn')) $('nextCancelBtn').onclick = () => {
      if (autoNext.mode === 'loop') { setLoopMode(false); return; }
      clearAutoNext();
      setHint('已取消自动进入下一关，可以点「再来一局」重玩，或返回大厅挑一款');
    };
    $('muteBtn').onclick = () => { SM.setMuted(!SM.isMuted()); $('muteBtn').textContent = SM.isMuted() ? '🔇' : '🔊'; };
    $('fxBtn').onclick = () => {
      if (!SM.Fx) return;
      const on = SM.Fx.setEnabled(!SM.Fx.isEnabled());
      syncFxUI();
      setHint(on ? '✨ 童趣特效已开启：得分星星、通关彩带、小黄鸡陪玩' : '已关闭童趣特效');
    };
    if ($('voiceBtn')) $('voiceBtn').onclick = () => toggleVoice();
    if ($('voiceTopBtn')) $('voiceTopBtn').onclick = () => toggleVoice();
    window.addEventListener('sm-voice-change', syncVoiceUI);
    if ($('speakRulesBtn')) $('speakRulesBtn').onclick = () => {
      if (!SM.Voice || !SM.Voice.supported) { setHint('当前浏览器不支持语音朗读'); return; }
      if (!SM.Voice.isEnabled()) { toggleVoice(true); return; }
      if (state.instance && state.instance.rules) SM.Voice.speakRules(state.instance);
      else setHint('本游戏暂无规则文本可以朗读');
    };
    if ($('speakResultBtn')) $('speakResultBtn').onclick = replayResult;
    if ($('voiceTestBtn')) $('voiceTestBtn').onclick = () => {
      if (!SM.Voice || !SM.Voice.supported) { setHint('当前浏览器不支持语音朗读'); return; }
      if (!SM.Voice.isEnabled()) toggleVoice(true);
      else { SM.Voice.test(); setHint('🔊 试听中：你好呀！我是小金，语音引导已开启，一起玩游戏吧！'); }
    };
    if ($('voiceRate')) $('voiceRate').oninput = (e) => {
      if (!SM.Voice) return;
      const r = SM.Voice.setRate(e.target.value);
      try { localStorage.setItem('smgames_voice_rate', String(r)); } catch (_) {}
      if ($('voiceRateVal')) $('voiceRateVal').textContent = Number(r).toFixed(2) + '×';
    };
    if ($('wikiBtn')) $('wikiBtn').onclick = () => {
      const view = $('wikiView');
      if (view && !view.hidden) closeWiki(); else openWiki();
    };
    if ($('wikiFootBtn')) $('wikiFootBtn').onclick = () => openWiki();
    $('heroRandomBtn').onclick = () => { const list = visibleGames(); if (list.length) openGame(SM.choice(list).id); };
    $('heroEduBtn').onclick = () => {
      state.group = 'edu'; state.filter = 'all'; state.shown = PAGE;
      document.getElementById('categoryTabs').scrollIntoView?.({ behavior: 'smooth' });
      renderTabs(); renderSubTabs(); renderGrid();
    };
    $('heroKidsBtn').onclick = () => {
      if (state.group === 'kids' && state.section === 'kids') {
        const list = visibleGames();
        if (list.length) openGame(SM.choice(list).id);
        return;
      }
      goKids(state.group === 'kids' ? 'kids' : 'all');
    };
    $('heroWordBtn').onclick = () => {
      if (state.group === 'kids' && state.section === 'word') {
        const list = visibleGames();
        if (list.length) openGame(SM.choice(list).id);
        return;
      }
      goKids('word');
    };
    if ($('heroHistoryBtn')) $('heroHistoryBtn').onclick = () => openHistory('all');
    if ($('resultHistoryBtn')) $('resultHistoryBtn').onclick = () => {
      const game = state.games.find((g) => g.id === state.current);
      openHistory(game && /^word-/.test(game.category) ? 'word' : 'kids');
    };
    if ($('historyCloseBtn')) $('historyCloseBtn').onclick = closeHistory;
    if ($('historyClearBtn')) $('historyClearBtn').onclick = clearHistoryRecords;
    const historyMask = document.querySelector('[data-history-close]');
    if (historyMask) historyMask.onclick = closeHistory;
    const historyTabs = $('historyTabs');
    if (historyTabs) historyTabs.querySelectorAll('button[data-scope]').forEach((b) => {
      b.onclick = () => {
        if (state.history.scope === b.dataset.scope) return;
        state.history.scope = b.dataset.scope;
        syncHistoryTabs();
        loadHistory();
      };
    });
    $('loadMore').onclick = () => { state.shown += PAGE; renderGrid(); };
    $('favPlayBtn').onclick = async () => {
      if (!state.current) return;
      const fav = !state.favorites.includes(state.current);
      try {
        const r = await post('/api/favorites', { game_id: state.current, favorite: fav });
        state.favorites = r.favorites; updateFavButton(); updateStatsUI(); renderTabs(); renderGrid();
      } catch (_) {}
    };
    $('searchInput').oninput = (e) => { state.query = e.target.value; state.shown = PAGE; syncSearchClear(); renderGrid(); };
    if ($('searchClear')) $('searchClear').onclick = () => {
      $('searchInput').value = ''; state.query = ''; state.shown = PAGE;
      syncSearchClear(); renderGrid(); $('searchInput').focus();
    };
    const backTop = $('backTop');
    if (backTop) {
      backTop.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
      window.addEventListener('scroll', () => {
        const hubVisible = $('hubView') && !$('hubView').hidden;
        backTop.hidden = !(hubVisible && window.scrollY > 520);
        updateWikiActive();
      }, { passive: true });
    }
    $('randomBtn').onclick = () => { const list = visibleGames(); if (list.length) openGame(SM.choice(list).id); };
    window.addEventListener('keydown', (e) => {
      const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
      const k = SM.normKey(e);
      if (k === 'esc' && $('historyModal') && !$('historyModal').hidden) { e.preventDefault(); closeHistory(); return; }
      if ($('historyModal') && !$('historyModal').hidden) return;
      if (!typing && k === 'esc' && $('wikiView') && !$('wikiView').hidden) { closeWiki(); return; }
      if (typing) return;
      if (!state.current) {
        if (k === 'f' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) togglePlatformFullscreen();
        return;
      }
      if (['left', 'right', 'up', 'down', 'space'].includes(k)) e.preventDefault();
      if (k === 'esc') {
        if (state.instance && state.instance._rulesOpen) { e.preventDefault(); state.instance.hideRules(); return; }
        if (isFullscreen()) { e.preventDefault(); exitFullscreen(); return; }
        if (state.platformFs) { e.preventDefault(); exitPlatformFullscreen(); return; }
        backToHub(); return;
      }
      if (k === 'f' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { toggleFullscreen(); return; }
      if (k === 'r' && !e.repeat) { launchGame(state.current); return; }
      if (k === 'm' && !e.repeat) { $('muteBtn').click(); return; }
      if (k === 'v' && !e.repeat) { toggleVoice(); return; }
      if (!$('resultOverlay').hidden) return;
      if (state.instance) state.instance.keyDown(k, e);
    });
    window.addEventListener('keyup', (e) => {
      if (!state.instance || !state.current) return;
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      state.instance.keyUp(SM.normKey(e), e);
    });
    window.addEventListener('blur', () => { if (state.instance) state.instance.keys.clear(); });
    bindTouchControls();
    /* 地址栏 hash 变化（分享链接 / 前进后退 / 手动改地址）也要进入对应页面 */
    window.addEventListener('hashchange', () => {
      const hash = location.hash || '';
      const mw = /^#wiki(?:\/(.+))?$/.exec(hash);
      if (mw) {
        let target = '';
        try { target = mw[1] ? decodeURIComponent(mw[1]) : ''; } catch (_) {}
        openWiki(target);
        return;
      }
      const m = /^#play\/(.+)$/.exec(hash);
      if (!m) return;
      let id = '';
      try { id = decodeURIComponent(m[1]); } catch (_) { return; }
      if (state.games.some((g) => g.id === id) && (state.current !== id || $('playView').hidden)) openGame(id);
    });
    bindCanvas();
  }

  async function init() {
    bindGlobal();
    /* 手机 APK 离线版里不需要下载 APK 的入口 */
    if (window.SM_APP_MODE) {
      document.querySelectorAll('[data-apk-download]').forEach((el) => { el.hidden = true; });
    }
    try { const saved = localStorage.getItem('smgames_difficulty'); if (saved) SM.setDifficulty(saved); } catch (_) {}
    try { state.loop = localStorage.getItem('smgames_loop') === '1'; } catch (_) {}
    try {
      const savedRate = localStorage.getItem('smgames_voice_rate');
      if (savedRate && SM.Voice) SM.Voice.setRate(savedRate);
    } catch (_) {}
    syncDifficultyUI(); syncFxUI(); syncVoiceUI(); syncSearchClear(); syncLoopUI();
    try {
      const [catalog, usersInfo] = await Promise.all([api('/api/games'), api('/api/users')]);
      state.games = catalog.games;
      state.users = usersInfo.users || [];
      let want = null;
      try { want = localStorage.getItem('smgames_user'); } catch (_) {}
      const pick = (want && state.users.some((u) => u.id === want)) ? want : usersInfo.current;
      state.user = state.users.find((u) => u.id === pick) || state.users[0] || null;
      if (state.user && state.user.id !== usersInfo.current) {
        try { await post('/api/users/select', { user_id: state.user.id }); } catch (_) {}
      }
      const store = await api('/api/scores');
      applySnapshot(store);
      const registered = SM.registerDynamic(state.games);
      console.info(`已注册 ${registered} 款配置化游戏，总计 ${SM.ids().length} 款`);
    } catch (err) {
      console.error(err);
      $('resultLine').textContent = '无法连接后端服务，请以 python server.py 启动后再访问。';
    }
    updateStatsUI(); renderUserSwitch(); renderRecent(); renderTabs(); renderSubTabs(); renderGrid();
    // 支持 #play/<游戏ID> 与 #wiki[/<主题>] 深链：刷新页面或分享链接可直接进入
    try {
      const hash = location.hash || '';
      const mw = /^#wiki(?:\/(.+))?$/.exec(hash);
      if (mw) {
        openWiki(mw[1] ? decodeURIComponent(mw[1]) : '');
      } else {
        const m = /^#play\/(.+)$/.exec(hash);
        if (m) {
          const id = decodeURIComponent(m[1]);
          if (state.games.some((g) => g.id === id)) openGame(id);
        }
      }
    } catch (_) {}
  }
  document.addEventListener('DOMContentLoaded', init);
})();
