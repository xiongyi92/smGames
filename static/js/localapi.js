/* 手机 APK 离线模式：用 localStorage 复刻服务端 /api/* 接口，桌面浏览器不受影响。
 * 触发方式：WebView 注入的 window.AndroidApp、SM_APP_MODE，或调试用 ?appmode=1。
 */
(function () {
  const SM = window.SM;
  if (!SM) return;
  const APP = !!(window.AndroidApp || window.SM_APP_MODE === true || /[?&]appmode=1(?:&|$)/.test(location.search));
  if (!APP) return;
  window.SM_APP_MODE = true;

  const USERS = [
    { id: 'xiongxueyu', name: '熊学宇', avatar: '🦊', color: '#4da3ff' },
    { id: 'xiongxuehao', name: '熊学浩', avatar: '🐯', color: '#ffa94d' },
  ];
  const KEY = 'smgames_app_store_v1';
  const MAX_SCORE = 10000000;

  let store = null;
  let catalog = null;
  let catalogIds = null;
  let readyPromise = null;

  function blankUser(u) {
    return {
      id: u.id, name: u.name, avatar: u.avatar, color: u.color,
      scores: {}, plays: {}, recent: {}, favorites: [], total_plays: 0, history: [],
    };
  }
  function blank() {
    const users = {};
    USERS.forEach((u) => { users[u.id] = blankUser(u); });
    return { version: 2, current: USERS[0].id, users };
  }
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function mergeUser(dst, src) {
    if (!isObj(src)) return;
    ['scores', 'plays', 'recent'].forEach((k) => { if (isObj(src[k])) dst[k] = src[k]; });
    if (Array.isArray(src.favorites)) dst.favorites = src.favorites.filter((x) => typeof x === 'string');
    if (typeof src.total_plays === 'number' && isFinite(src.total_plays)) dst.total_plays = Math.max(0, Math.floor(src.total_plays));
    if (Array.isArray(src.history)) dst.history = src.history.filter((x) => isObj(x)).slice(-500);
  }
  function normalize(raw) {
    const out = blank();
    if (isObj(raw) && isObj(raw.users)) {
      USERS.forEach((u) => { if (isObj(raw.users[u.id])) mergeUser(out.users[u.id], raw.users[u.id]); });
      if (raw.current && out.users[raw.current]) out.current = raw.current;
    }
    return out;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (_) {}
  }
  async function ensure() {
    if (!readyPromise) {
      readyPromise = (async () => {
        let seed = null;
        try {
          const r = await fetch('/store-seed.json', { cache: 'no-store' });
          if (r.ok) seed = await r.json();
        } catch (_) {}
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) {}
        store = normalize(saved || seed || blank());
        if (!saved) save();
      })();
    }
    return readyPromise;
  }
  async function ensureCatalog() {
    if (catalog) return catalog;
    const r = await fetch('/games.json', { cache: 'force-cache' });
    if (!r.ok) throw new Error('游戏数据加载失败');
    const data = await r.json();
    catalog = Array.isArray(data) ? data : (data.games || []);
    catalogIds = new Set(catalog.map((g) => g.id));
    return catalog;
  }
  function meta(uid) {
    const u = store.users[uid];
    const scores = u.scores || {};
    const best = Object.keys(scores).reduce((sum, k) => sum + (Number(scores[k]) || 0), 0);
    return {
      id: uid, name: u.name, avatar: u.avatar, color: u.color,
      total_plays: Number(u.total_plays) || 0,
      games_played: Object.keys(u.plays || {}).length,
      favorites: (u.favorites || []).length,
      best_total: Math.max(0, Math.round(best)),
    };
  }
  function snapshot(uid) {
    const snap = JSON.parse(JSON.stringify(store.users[uid]));
    delete snap.history; // 答题历史走 /api/history 单独拉取
    snap.user = meta(uid);
    snap.users = USERS.map((u) => meta(u.id));
    snap.current = uid;
    return snap;
  }
  function resolve(uid, payload) {
    if (uid && store.users[uid]) return uid;
    if (payload) {
      const v = payload.user || payload.user_id;
      if (v && store.users[v]) return v;
    }
    return store.users[store.current] ? store.current : USERS[0].id;
  }
  function num(v, high, def = 0) {
    const n = Math.round(Number(v));
    if (!isFinite(n)) return def;
    return Math.max(0, Math.min(high, n));
  }
  function buildHistoryEntry(game, score, result) {
    const cat = String((game && game.category) || '');
    if (!/^(kids-|word-)/.test(cat)) return null;
    if (!isObj(result)) result = {};
    const win = !!result.win;
    const cfg = isObj(game.cfg) ? game.cfg : {};
    const entry = {
      ts: Math.floor(Date.now() / 1000), game_id: game.id, name: game.name || '',
      category: cat, engine: game.engine || '', score,
      win, correct: num(result.correct, 1000), total: num(result.total, 1000),
      wrong: num(result.wrong, 1000), duration: num(result.duration, 86400),
    };
    if (cat.indexOf('word-') === 0) {
      entry.total = 1; entry.correct = win ? 1 : 0;
    } else {
      if (entry.total < entry.correct) entry.total = entry.correct;
      if (!entry.total && (entry.correct || entry.wrong)) entry.total = entry.correct + entry.wrong;
    }
    if (cfg.topic) entry.topic = String(cfg.topic).slice(0, 40);
    if (cat.indexOf('word-') === 0) {
      if (cfg.text) entry.question = String(cfg.text).slice(0, 240);
      entry.answer = String(cfg.answerText || cfg.answer || '').slice(0, 60);
      if (cfg.grade) entry.grade = cfg.grade;
    }
    return entry;
  }
  function historyPage(uid, scope, limit) {
    limit = Math.max(1, Math.min(500, parseInt(limit, 10) || 200));
    let hist = (store.users[uid].history || []).filter((e) => isObj(e));
    if (scope === 'kids') hist = hist.filter((e) => String(e.category || '').indexOf('kids-') === 0);
    else if (scope === 'word') hist = hist.filter((e) => String(e.category || '').indexOf('word-') === 0);
    let correct = 0, wrong = 0;
    hist.forEach((e) => { correct += Math.max(0, Number(e.correct) || 0); wrong += Math.max(0, Number(e.wrong) || 0); });
    const d = new Date(); d.setHours(0, 0, 0, 0);
    const today0 = Math.floor(d.getTime() / 1000);
    const answered = correct + wrong;
    return {
      user: meta(uid), scope: scope || 'all', total: hist.length,
      entries: hist.slice(-limit).reverse(),
      summary: {
        entries: hist.length, correct, wrong, answered,
        rate: answered ? Math.round(correct * 100 / answered) : 0,
        today: hist.filter((e) => (Number(e.ts) || 0) >= today0).length,
      },
    };
  }
  function bad(msg) { throw new Error('请求失败: ' + msg); }

  async function api(path, opts) {
    await ensure();
    opts = opts || {};
    const u = new URL(path, location.origin);
    const p = u.pathname;
    const method = String(opts.method || 'GET').toUpperCase();
    const headers = opts.headers || {};
    let payload = null;
    if (opts.body) { try { payload = JSON.parse(opts.body); } catch (_) { bad('400'); } }
    const uid = resolve(headers['X-User-Id'] || headers['x-user-id'] || u.searchParams.get('user'), payload);

    if (method === 'GET' && p === '/api/health') return { status: 'ok', games: (await ensureCatalog()).length, users: USERS.length };
    if (method === 'GET' && p === '/api/games') {
      const games = await ensureCatalog();
      return { games, count: games.length };
    }
    if (method === 'GET' && p === '/api/users') return { users: USERS.map((x) => meta(x.id)), current: store.current };
    if (method === 'GET' && p === '/api/scores') return snapshot(uid);
    if (method === 'GET' && p === '/api/favorites') return { user: meta(uid), favorites: store.users[uid].favorites.slice() };
    if (method === 'GET' && p === '/api/stats') {
      const s = store.users[uid];
      return {
        user: meta(uid),
        total_plays: Number(s.total_plays) || 0,
        games_played: Object.keys(s.plays || {}).length,
        favorites: (s.favorites || []).length,
        total_best: Object.keys(s.scores || {}).reduce((sum, k) => sum + (Number(s.scores[k]) || 0), 0),
      };
    }
    if (method === 'GET' && p === '/api/history') {
      return historyPage(uid, u.searchParams.get('scope') || 'all', u.searchParams.get('limit') || 200);
    }
    if (method === 'GET' && p.startsWith('/api/scores/')) {
      const gid = decodeURIComponent(p.slice('/api/scores/'.length));
      const s = store.users[uid];
      return {
        user: meta(uid), game_id: gid,
        best: Number(s.scores[gid]) || 0,
        plays: Number(s.plays[gid]) || 0,
        recent: s.recent[gid] || [],
      };
    }

    if (method === 'POST' && p === '/api/users/select') {
      const id = payload && payload.user_id;
      if (!store.users[id]) bad('400');
      store.current = id;
      save();
      return snapshot(id);
    }
    if (method === 'POST' && p === '/api/users/clear') {
      const id = payload && payload.user_id;
      if (!store.users[id]) bad('400');
      const metaUser = USERS.find((x) => x.id === id);
      store.users[id] = blankUser(metaUser);
      save();
      return snapshot(id);
    }
    if (method === 'POST' && p === '/api/history/clear') {
      store.users[uid].history = [];
      save();
      return { user: meta(uid), cleared: true };
    }

    if (method === 'POST' && p === '/api/scores') {
      const gid = String((payload && payload.game_id) || '');
      if (!catalogIds) await ensureCatalog();
      if (!catalogIds.has(gid)) bad('400');
      let score = Number(payload && payload.score);
      if (!isFinite(score)) bad('分数无效');
      score = Math.max(0, Math.min(MAX_SCORE, Math.round(score)));
      const s = store.users[uid];
      const prev = Number(s.scores[gid]) || 0;
      s.scores[gid] = Math.max(prev, score);
      s.plays[gid] = (Number(s.plays[gid]) || 0) + 1;
      s.total_plays = (Number(s.total_plays) || 0) + 1;
      const hist = s.recent[gid] || (s.recent[gid] = []);
      hist.push({ score, ts: Math.floor(Date.now() / 1000) });
      s.recent[gid] = hist.slice(-20);
      const game = (await ensureCatalog()).find((x) => x.id === gid);
      const entry = game ? buildHistoryEntry(game, score, payload && payload.result) : null;
      if (entry) {
        if (!Array.isArray(s.history)) s.history = [];
        s.history.push(entry);
        if (s.history.length > 500) s.history = s.history.slice(-500);
      }
      save();
      return {
        user: meta(uid), game_id: gid, score,
        best: s.scores[gid], plays: s.plays[gid],
        is_new_best: score > prev,
      };
    }
    if (method === 'POST' && p === '/api/favorites') {
      const gid = String((payload && payload.game_id) || '');
      if (!catalogIds) await ensureCatalog();
      if (!catalogIds.has(gid)) bad('400');
      const s = store.users[uid];
      let fav = payload ? payload.favorite : true;
      if (typeof fav === 'string') fav = !['', '0', 'false', 'no', 'off'].includes(fav.trim().toLowerCase());
      else fav = !!fav;
      if (fav && !s.favorites.includes(gid)) s.favorites.push(gid);
      if (!fav) s.favorites = s.favorites.filter((x) => x !== gid);
      save();
      return { user: meta(uid), favorites: s.favorites.slice() };
    }
    bad('404');
  }

  SM.LocalAPI = {
    api,
    isApp: true,
    userCount: USERS.length,
    reset() {
      try { localStorage.removeItem(KEY); } catch (_) {}
      store = null; readyPromise = null;
    },
  };
})();
