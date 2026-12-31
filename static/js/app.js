/* 平台主程序：大厅渲染、游戏生命周期、成绩与收藏持久化 */
(function () {
  const $ = (id) => document.getElementById(id);
  const CATS = [
    { id: 'all', name: '全部游戏', icon: '🎮' },
    { id: 'action', name: '动作街机', icon: '🚀' },
    { id: 'puzzle', name: '益智逻辑', icon: '🧩' },
    { id: 'memory', name: '记忆脑力', icon: '🧠' },
    { id: 'reflex', name: '反应挑战', icon: '⚡' },
    { id: 'strategy', name: '棋牌策略', icon: '♟️' },
    { id: 'casual', name: '休闲技巧', icon: '🎯' },
    { id: 'favorites', name: '我的收藏', icon: '❤️' },
  ];
  const CAT_NAMES = Object.fromEntries(CATS.map((c) => [c.id, c.name]));

  const state = {
    games: [],
    scores: {},
    plays: {},
    favorites: [],
    totalPlays: 0,
    filter: 'all',
    query: '',
    current: null,
    instance: null,
  };

  async function api(path, opts) {
    const res = await fetch(path, opts);
    if (!res.ok) throw new Error('请求失败: ' + res.status);
    return res.json();
  }
  function post(path, data) {
    return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function stars(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }

  function visibleGames() {
    const q = state.query.trim().toLowerCase();
    return state.games.filter((g) => {
      if (state.filter === 'favorites' && !state.favorites.includes(g.id)) return false;
      if (state.filter !== 'all' && state.filter !== 'favorites' && g.category !== state.filter) return false;
      if (!q) return true;
      return (g.name + ' ' + g.en + ' ' + g.desc + ' ' + CAT_NAMES[g.category]).toLowerCase().includes(q);
    });
  }

  function renderTabs() {
    $('categoryTabs').innerHTML = CATS.map((c) => {
      let count = state.games.length;
      if (c.id === 'favorites') count = state.favorites.length;
      else if (c.id !== 'all') count = state.games.filter((g) => g.category === c.id).length;
      return `<button class="tab ${state.filter === c.id ? 'active' : ''}" data-cat="${c.id}">${c.icon} ${c.name}<span class="num">${count}</span></button>`;
    }).join('');
    $('categoryTabs').querySelectorAll('.tab').forEach((b) => {
      b.onclick = () => { state.filter = b.dataset.cat; renderTabs(); renderGrid(); };
    });
  }

  function renderGrid() {
    const list = visibleGames();
    $('resultLine').textContent = `当前显示 ${list.length} 款游戏${state.query ? '（搜索：' + state.query + '）' : ''}`;
    $('emptyState').hidden = list.length > 0;
    $('gameGrid').innerHTML = list.map((g) => {
      const best = state.scores[g.id] || 0;
      const plays = state.plays[g.id] || 0;
      const fav = state.favorites.includes(g.id);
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
      </article>`;
    }).join('');
    $('gameGrid').querySelectorAll('.card').forEach((card) => {
      card.onclick = (e) => {
        if (e.target.closest('.fav-btn')) return;
        openGame(card.dataset.id);
      };
      card.onkeydown = (e) => { if (e.key === 'Enter') openGame(card.dataset.id); };
    });
    $('gameGrid').querySelectorAll('.fav-btn').forEach((btn) => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const id = btn.dataset.fav;
        const fav = !state.favorites.includes(id);
        try {
          const r = await post('/api/favorites', { game_id: id, favorite: fav });
          state.favorites = r.favorites;
          $('heroFavs').textContent = state.favorites.length;
          renderTabs(); renderGrid();
          if (state.current === id) updateFavButton();
        } catch (err) { setHint('收藏失败：' + err.message); }
      };
    });
  }

  function updateStatsUI() {
    $('heroGames').textContent = state.games.length;
    $('heroPlays').textContent = state.totalPlays;
    $('heroFavs').textContent = state.favorites.length;
    $('statPill').textContent = '🎮 ' + state.totalPlays;
  }

  function setHint(msg) { $('playHint').textContent = msg; }

  function updateFavButton() {
    if (!state.current) return;
    $('favPlayBtn').textContent = state.favorites.includes(state.current) ? '❤️' : '🤍';
  }

  function openGame(id) {
    const game = state.games.find((g) => g.id === id);
    if (!game) return;
    state.current = id;
    $('hubView').hidden = true;
    $('playView').hidden = false;
    $('playIcon').textContent = game.icon;
    $('playName').textContent = game.name;
    $('playEn').textContent = game.en + ' · ' + CAT_NAMES[game.category];
    $('playControls').textContent = game.controls;
    $('playDesc').textContent = game.desc;
    $('resultOverlay').hidden = true;
    $('hudScore').textContent = '0';
    $('hudBest').textContent = state.scores[id] || 0;
    updateFavButton();
    setHint('准备就绪，开始吧！');
    launchGame(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function launchGame(id) {
    if (state.instance) { state.instance.dispose(); state.instance = null; }
    $('resultOverlay').hidden = true;
    $('hudScore').textContent = '0';
    $('hudBest').textContent = state.scores[id] || 0;
    const canvas = $('gameCanvas');
    if (!SM.has(id)) {
      setHint('游戏模块加载失败：' + id);
      return;
    }
    try {
      state.instance = SM.create(id, canvas, {
        onScore: (v) => { $('hudScore').textContent = v; },
        onHint: (msg) => { setHint(msg); },
        onFinish: (score, win, msg) => onGameFinish(id, score, win, msg),
      });
      state.instance.start();
    } catch (err) {
      console.error(err);
      setHint('启动失败：' + err.message);
    }
  }

  async function onGameFinish(id, score, win, msg) {
    $('resultEmoji').textContent = win ? (score > 0 ? '🎉' : '✅') : '💥';
    $('resultTitle').textContent = win ? '挑战成功' : '游戏结束';
    $('resultMsg').textContent = msg || (win ? '干得漂亮！' : '再试一次吧～');
    $('resultScore').textContent = score;
    $('resultBest').textContent = '';
    $('resultOverlay').hidden = false;
    try {
      const r = await post('/api/scores', { game_id: id, score });
      state.scores[id] = r.best;
      state.plays[id] = r.plays;
      state.totalPlays += 1;
      updateStatsUI();
      $('hudBest').textContent = r.best;
      $('resultBest').textContent = r.is_new_best ? '🏆 新纪录！' : `历史最高 ${r.best}`;
      renderTabs(); renderGrid();
    } catch (err) {
      $('resultBest').textContent = '成绩同步失败';
    }
  }

  function backToHub() {
    if (state.instance) { state.instance.dispose(); state.instance = null; }
    state.current = null;
    $('playView').hidden = true;
    $('hubView').hidden = false;
    renderTabs(); renderGrid();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function canvasPos(e) {
    const canvas = $('gameCanvas');
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * SM.W / rect.width,
      y: (e.clientY - rect.top) * SM.H / rect.height,
    };
  }

  function bindCanvas() {
    const canvas = $('gameCanvas');
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', (e) => {
      if (!state.instance) return;
      canvas.setPointerCapture?.(e.pointerId);
      const p = canvasPos(e);
      state.instance.pointer('down', p.x, p.y, e.button);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!state.instance) return;
      const p = canvasPos(e);
      state.instance.pointer('move', p.x, p.y, e.button);
    });
    window.addEventListener('pointerup', (e) => {
      if (!state.instance) return;
      const p = canvasPos(e);
      state.instance.pointer('up', p.x, p.y, e.button);
    });
  }

  function bindGlobal() {
    $('brandHome').onclick = backToHub;
    $('backBtn').onclick = backToHub;
    $('resultBackBtn').onclick = backToHub;
    $('restartBtn').onclick = () => state.current && launchGame(state.current);
    $('againBtn').onclick = () => state.current && launchGame(state.current);
    $('muteBtn').onclick = () => {
      SM.setMuted(!SM.isMuted());
      $('muteBtn').textContent = SM.isMuted() ? '🔇' : '🔊';
    };
    $('favPlayBtn').onclick = async () => {
      if (!state.current) return;
      const fav = !state.favorites.includes(state.current);
      try {
        const r = await post('/api/favorites', { game_id: state.current, favorite: fav });
        state.favorites = r.favorites;
        updateFavButton(); renderTabs(); renderGrid();
      } catch (_) {}
    };
    $('searchInput').oninput = (e) => { state.query = e.target.value; renderGrid(); };
    $('randomBtn').onclick = () => {
      const list = visibleGames();
      if (list.length) openGame(SM.choice(list).id);
    };
    window.addEventListener('keydown', (e) => {
      const typing = document.activeElement && document.activeElement.tagName === 'INPUT';
      if (!state.current) return;
      if (typing) return;
      const k = SM.normKey(e);
      if (['left', 'right', 'up', 'down', 'space'].includes(k)) e.preventDefault();
      if (k === 'esc') { backToHub(); return; }
      if (k === 'r' && !e.repeat) { launchGame(state.current); return; }
      if (k === 'm' && !e.repeat) { $('muteBtn').click(); return; }
      // 结算浮层出现后不再转发按键
      if (!$('resultOverlay').hidden) return;
      if (state.instance) state.instance.keyDown(k, e);
    });
    window.addEventListener('keyup', (e) => {
      if (!state.instance || !state.current) return;
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      state.instance.keyUp(SM.normKey(e), e);
    });
    window.addEventListener('blur', () => {
      if (state.instance) state.instance.keys.clear();
    });
    bindCanvas();
  }

  async function init() {
    bindGlobal();
    try {
      const [catalog, store] = await Promise.all([api('/api/games'), api('/api/scores')]);
      state.games = catalog.games;
      state.scores = store.scores;
      state.plays = store.plays;
      state.favorites = store.favorites;
      state.totalPlays = store.total_plays;
    } catch (err) {
      console.error(err);
      $('resultLine').textContent = '无法连接后端服务，请以 python server.py 启动后再访问。';
    }
    updateStatsUI();
    renderTabs();
    renderGrid();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
