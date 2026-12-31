/* 益智逻辑：10 款 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, fillRound, text, centerText, fillBg, button, Particles } = SM;

  /* 11. 2048 */
  SM.register('game2048', (g) => {
    let board, over, won, sx, sy;
    function addTile() {
      const empty = [];
      board.forEach((r, y) => r.forEach((v, x) => { if (!v) empty.push([x, y]); }));
      if (!empty.length) return;
      const [x, y] = choice(empty);
      board[y][x] = Math.random() < .9 ? 2 : 4;
    }
    function canMove() {
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        if (!board[y][x]) return true;
        if (x < 3 && board[y][x] === board[y][x + 1]) return true;
        if (y < 3 && board[y][x] === board[y + 1][x]) return true;
      }
      return false;
    }
    const TILE_COLORS = { 2: '#2b3c66', 4: '#385488', 8: '#e07a5f', 16: '#f2aa4c', 32: '#f78c6b', 64: '#ef476f', 128: '#ffd166', 256: '#ffd166', 512: '#06d6a0', 1024: '#4cc9f0', 2048: '#b565f7' };
    g.setup = () => {
      board = Array.from({ length: 4 }, () => Array(4).fill(0));
      addTile(); addTile(); over = false; won = false; sx = sy = null; g.setScore(0);
      g.hint('方向键 / WASD 或滑动合并相同数字');
    };
    function move(dx, dy) {
      if (over) return;
      let changed = false;
      const order = [];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) order.push([x, y]);
      order.sort((a, b) => (dy ? (dy > 0 ? b[1] - a[1] : a[1] - b[1]) : (dx > 0 ? b[0] - a[0] : a[0] - b[0])));
      for (const [x, y] of order) {
        const v = board[y][x];
        if (!v) continue;
        let nx = x, ny = y;
        while (true) {
          const tx = nx + dx, ty = ny + dy;
          if (tx < 0 || tx > 3 || ty < 0 || ty > 3) break;
          if (!board[ty][tx]) { nx = tx; ny = ty; }
          else if (board[ty][tx] === v) { board[ty][tx] = v * 2; board[y][x] = 0; g.addScore(v * 2); g.beep(400 + Math.log2(v * 2) * 60, 0.06); changed = true; break; }
          else break;
        }
        if (nx !== x || ny !== y) { board[ny][nx] = v; board[y][x] = 0; changed = true; }
      }
      if (!changed) return;
      addTile();
      if (board.some((r) => r.includes(2048)) && !won) { won = true; g.hint('达成 2048！可继续挑战更高分'); }
      if (!canMove()) { over = true; g.finish(true, `无可移动方块，最终得分 ${g.score}`); }
    }
    g.onKeyDown = (k) => {
      const m = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      if (m[k]) move(m[k][0], m[k][1]);
    };
    g.onPointerDown = (x, y) => { sx = x; sy = y; };
    g.onPointerUp = (x, y) => {
      if (sx === null) return;
      const dx = x - sx, dy = y - sy;
      if (Math.hypot(dx, dy) > 25) move(Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : 0, Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy));
      sx = sy = null;
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '2048', 40, 30, C.gold);
      const s = 86, gap = 10, ox = (W - (4 * s + 3 * gap)) / 2, oy = 80;
      fillRound(ctx, ox - 10, oy - 10, 4 * s + 3 * gap + 20, 4 * s + 3 * gap + 20, 14, '#131c34', C.line);
      board.forEach((row, y) => row.forEach((v, x) => {
        const px = ox + x * (s + gap), py = oy + y * (s + gap);
        fillRound(ctx, px, py, s, s, 10, v ? (TILE_COLORS[v] || '#b565f7') : '#1c2745');
        if (v) text(ctx, v, px + s / 2, py + s / 2, v > 999 ? 26 : v > 99 ? 32 : 38, '#fff', 'center', '800');
      }));
      text(ctx, '滑动或按方向键合并数字', W / 2, 460, 13, C.dim, 'center');
    };
  });

  /* 12. 迷你数独 4x4 */
  SM.register('sudoku', (g) => {
    let grid, solution, fixed, sel, mistakes, t0;
    function generate() {
      const nums = [1, 2, 3, 4];
      solution = [];
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const v = nums[((x + (y % 2 ? 2 : 0) + Math.floor(y / 2)) % 4)];
        (solution[y] ||= [])[x] = v;
      }
      // 随机置换数字、行对、列对以保持 2x2 宫有效
      const p = shuffle([1, 2, 3, 4]);
      solution = solution.map((r) => r.map((v) => p[v - 1]));
      if (Math.random() < .5) { [solution[0], solution[1]] = [solution[1], solution[0]]; }
      if (Math.random() < .5) { [solution[2], solution[3]] = [solution[3], solution[2]]; }
      if (Math.random() < .5) { for (const r of solution) [r[0], r[1]] = [r[1], r[0]]; }
      if (Math.random() < .5) { for (const r of solution) [r[2], r[3]] = [r[3], r[2]]; }
      grid = solution.map((r) => r.slice());
      fixed = grid.map((r) => r.map(() => false));
      const cells = shuffle([0, 1, 2, 3].flatMap((y) => [0, 1, 2, 3].map((x) => [x, y])));
      for (const [x, y] of cells.slice(0, 7)) { grid[y][x] = 0; fixed[y][x] = false; }
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if (grid[y][x]) fixed[y][x] = true;
    }
    const s = 76, ox = (W - 4 * s) / 2 - 60, oy = 78;
    g.setup = () => { generate(); sel = null; mistakes = 0; t0 = g.time; g.setScore(0); g.hint('先点空格，再按数字键 1-4 或点右侧数字'); };
    g.onPointerDown = (x, y) => {
      if (x >= ox && x < ox + 4 * s && y >= oy && y < oy + 4 * s) {
        sel = { x: Math.floor((x - ox) / s), y: Math.floor((y - oy) / s) };
        if (fixed[sel.y][sel.x]) sel = null;
        return;
      }
      const bx = 430;
      for (let n = 1; n <= 4; n++) {
        const by = 90 + (n - 1) * 74;
        if (rectHit(x, y, { x: bx, y: by, w: 80, h: 58 }) && sel) place(n);
      }
      const clearBtn = { x: 430, y: 390, w: 80, h: 44 };
      if (rectHit(x, y, clearBtn) && sel && !fixed[sel.y][sel.x]) grid[sel.y][sel.x] = 0;
    };
    function place(n) {
      if (!sel || fixed[sel.y][sel.x]) return;
      grid[sel.y][sel.x] = n;
      const row = grid[sel.y], col = grid.map((r) => r[sel.x]);
      const box = [];
      const bx = Math.floor(sel.x / 2) * 2, by = Math.floor(sel.y / 2) * 2;
      for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) box.push(grid[by + dy][bx + dx]);
      const dup = new Set(row).size < 4 || new Set(col).size < 4 || new Set(box).size < 4;
      if (dup) { mistakes++; g.beep(170, 0.12, 'sawtooth'); g.hint('冲突！同一行/列/宫不能重复'); }
      else g.beep(560, 0.05, 'triangle');
      if (grid.every((r, y) => r.every((v, x) => v === solution[y][x]))) {
        g.setScore(Math.max(100, 500 - Math.floor(g.time - t0) * 5 - mistakes * 30));
        g.finish(true, `用时 ${(g.time - t0).toFixed(1)}s，错误 ${mistakes} 次`);
      }
    }
    g.onKeyDown = (k) => { if ('1234'.includes(k)) place(Number(k)); };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '迷你数独', 38, 26, C.accent);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const px = ox + x * s, py = oy + y * s;
        const selected = sel && sel.x === x && sel.y === y;
        fillRound(ctx, px + 2, py + 2, s - 4, s - 4, 6, selected ? '#243c6b' : '#141e36', selected ? C.accent : '#2a3758');
        if (grid[y][x]) text(ctx, grid[y][x], px + s / 2, py + s / 2, 30, fixed[y][x] ? C.text : C.gold, 'center', '700');
      }
      ctx.strokeStyle = C.accent; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ox + 2 * s, oy); ctx.lineTo(ox + 2 * s, oy + 4 * s);
      ctx.moveTo(ox, oy + 2 * s); ctx.lineTo(ox + 4 * s, oy + 2 * s); ctx.stroke();
      for (let n = 1; n <= 4; n++) button(ctx, 430, 90 + (n - 1) * 74, 80, 58, String(n), { color: C.accent });
      button(ctx, 430, 390, 80, 44, '清除', { color: C.red, size: 14 });
      text(ctx, `错误 ${mistakes}  用时 ${(g.time - t0).toFixed(1)}s`, ox, 430, 13, C.dim);
    };
  });

  /* 13. 数字华容道 */
  SM.register('slidepuzzle', (g) => {
    let tiles, moves, t0, blank;
    const s = 92, ox = (W - 3 * s) / 2, oy = 84;
    function slide(idx) {
      const bx = blank % 3, by = Math.floor(blank / 3);
      const x = idx % 3, y = Math.floor(idx / 3);
      if (Math.abs(bx - x) + Math.abs(by - y) !== 1) return false;
      tiles[blank] = tiles[idx]; tiles[idx] = 0; blank = idx; moves++;
      g.beep(480, 0.04, 'triangle');
      return true;
    }
    g.setup = () => {
      tiles = [1, 2, 3, 4, 5, 6, 7, 8, 0]; blank = 8; moves = 0; t0 = g.time;
      let prev = -1;
      for (let i = 0; i < 120; i++) {
        const nb = shuffle([0, 1, 2, 3].filter((n) => Math.abs(n % 3 - blank % 3) + Math.abs(Math.floor(n / 3) - Math.floor(blank / 3)) === 1 && n !== prev));
        if (!nb.length) break;
        prev = blank; slide(nb[0]);
      }
      moves = 0; t0 = g.time; g.setScore(0);
      g.hint('点击空格旁边的数字块，复原 1~8');
    };
    g.onPointerDown = (x, y) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx > 2 || cy < 0 || cy > 2) return;
      if (slide(cy * 3 + cx) && tiles.every((v, i) => v === (i + 1) % 9)) {
        g.setScore(Math.max(100, 600 - moves * 4 - Math.floor(g.time - t0) * 3));
        g.finish(true, `${moves} 步完成，用时 ${(g.time - t0).toFixed(1)}s`);
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '数字华容道', 40, 26, C.accent);
      fillRound(ctx, ox - 10, oy - 10, 3 * s + 20, 3 * s + 20, 14, '#131c34', C.line);
      tiles.forEach((v, i) => {
        if (!v) return;
        const x = ox + (i % 3) * s, y = oy + Math.floor(i / 3) * s;
        fillRound(ctx, x + 3, y + 3, s - 6, s - 6, 10, '#2a3d6d', C.accent);
        text(ctx, v, x + s / 2, y + s / 2, 36, '#fff', 'center', '800');
      });
      text(ctx, `步数 ${moves}   用时 ${(g.time - t0).toFixed(1)}s`, W / 2, 420, 14, C.dim, 'center');
    };
  });

  /* 14. 扫雷 */
  SM.register('minesweeper', (g) => {
    const cols = 9, rows = 8, mines = 10, s = 42, ox = (W - cols * s) / 2, oy = 95;
    let cells, started, flags, t0;
    function neighbors(x, y) {
      const out = [];
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (dx || dy) if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) out.push([nx, ny]);
      }
      return out;
    }
    function placeMines(sx, sy) {
      const safe = new Set([sy * cols + sx, ...neighbors(sx, sy).map(([x, y]) => y * cols + x)]);
      const pool = shuffle(Array.from({ length: cols * rows }, (_, i) => i).filter((i) => !safe.has(i)));
      pool.slice(0, mines).forEach((i) => { cells[Math.floor(i / cols)][i % cols].mine = true; });
      cells.forEach((row, y) => row.forEach((c, x) => { c.n = neighbors(x, y).filter(([nx, ny]) => cells[ny][nx].mine).length; }));
    }
    function reveal(x, y) {
      const c = cells[y][x];
      if (c.open || c.flag) return;
      c.open = true;
      if (c.mine) {
        g.beep(120, 0.35, 'sawtooth');
        cells.forEach((r) => r.forEach((m) => { if (m.mine) m.open = true; }));
        g.finish(false, '踩到地雷了！'); return;
      }
      g.beep(520, 0.03, 'sine', 0.03); g.addScore(5);
      if (c.n === 0) neighbors(x, y).forEach(([nx, ny]) => reveal(nx, ny));
    }
    g.setup = () => {
      cells = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ mine: false, open: false, flag: false, n: 0 })));
      started = false; flags = 0; t0 = g.time; g.setScore(0); g.hint('左键翻开，右键插旗，第 1 次点击绝对安全');
    };
    g.onPointerDown = (x, y, btn) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return;
      const c = cells[cy][cx];
      if (btn === 2) {
        if (!c.open) { c.flag = !c.flag; flags += c.flag ? 1 : -1; g.beep(360, 0.04); }
      } else {
        if (!started) { placeMines(cx, cy); started = true; t0 = g.time; }
        reveal(cx, cy);
        if (g.ended) return;
        const opened = cells.flat().filter((m) => m.open && !m.mine).length;
        if (opened === cols * rows - mines) {
          g.addScore(200); g.finish(true, `扫雷成功！用时 ${(g.time - t0).toFixed(1)}s`);
        }
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '扫雷', 38, 26, C.gold);
      text(ctx, `🚩 ${flags}/${mines}   用时 ${started ? (g.time - t0).toFixed(1) : '0.0'}s`, W / 2, 66, 14, C.dim, 'center');
      const NC = ['', C.accent, C.green, C.gold, C.orange, C.red, C.purple, '#fff', '#aaa'];
      cells.forEach((row, y) => row.forEach((c, x) => {
        const px = ox + x * s, py = oy + y * s;
        fillRound(ctx, px + 2, py + 2, s - 4, s - 4, 5, c.open ? (c.mine ? C.red : '#1a2742') : '#324676', c.open ? '#253355' : '#4b6296');
        if (c.flag && !c.open) text(ctx, '🚩', px + s / 2, py + s / 2, 18);
        else if (c.open && c.mine) text(ctx, '💣', px + s / 2, py + s / 2, 18);
        else if (c.open && c.n) text(ctx, c.n, px + s / 2, py + s / 2, 20, NC[c.n], 'center', '800');
      }));
    };
  });

  /* 15. 连连看 */
  SM.register('linkmatch', (g) => {
    const cols = 8, rows = 6, s = 56, ox = (W - cols * s) / 2, oy = 85;
    const ICONS = ['🍎', '🍋', '🍇', '🍉', '🍒', '🍓', '🥝', '🍑', '🥥', '🍍', '🥕', '🌽'];
    let grid, sel, pairs, t0;
    function boardWithPairs() {
      const icons = [];
      for (let i = 0; i < (cols * rows) / 2; i++) icons.push(ICONS[i % ICONS.length], ICONS[i % ICONS.length]);
      const b = shuffle(icons);
      const out = [];
      for (let y = 0; y < rows; y++) out.push(b.slice(y * cols, (y + 1) * cols));
      return out;
    }
    // BFS 最多两次转弯，允许从棋盘外绕行（外扩一圈）
    function canLink(a, b) {
      if (grid[a.y][a.x] !== grid[b.y][b.x] || !grid[a.y][a.x]) return false;
      const W2 = cols + 2, H2 = rows + 2;
      const start = [a.x + 1, a.y + 1], end = [b.x + 1, b.y + 1];
      const passable = (x, y) => x >= 0 && x < W2 && y >= 0 && y < H2 &&
        ((x === start[0] && y === start[1]) || (x === end[0] && y === end[1]) ||
          x === 0 || x === W2 - 1 || y === 0 || y === H2 - 1 || !grid[y - 1][x - 1]);
      const q = [[start[0], start[1], -1, 0]];
      const seen = new Set();
      while (q.length) {
        const [x, y, dir, turns] = q.shift();
        if (x === end[0] && y === end[1]) return true;
        for (const [dx, dy, nd] of [[1, 0, 0], [-1, 0, 1], [0, 1, 2], [0, -1, 3]]) {
          const nx = x + dx, ny = y + dy, nt = turns + (dir !== -1 && dir !== nd ? 1 : 0);
          if (nt > 2 || !passable(nx, ny)) continue;
          const key = `${nx},${ny},${nd},${nt}`;
          if (seen.has(key)) continue;
          seen.add(key); q.push([nx, ny, nd, nt]);
        }
      }
      return false;
    }
    function hasPair() {
      const byIcon = {};
      grid.forEach((r, y) => r.forEach((v, x) => { if (v) (byIcon[v] ||= []).push({ x, y }); }));
      return Object.values(byIcon).some((list) => {
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) if (canLink(list[i], list[j])) return true;
        return false;
      });
    }
    g.setup = () => {
      grid = boardWithPairs(); sel = null; pairs = 0; t0 = g.time; g.setScore(0);
      while (!hasPair()) grid = boardWithPairs();
      g.hint('点击两个相同图案，连线转弯不超过 2 次即可消除');
    };
    g.onPointerDown = (x, y) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= cols || cy < 0 || cy >= rows || !grid[cy][cx]) return;
      const cur = { x: cx, y: cy };
      if (!sel) { sel = cur; return; }
      if (sel.x === cx && sel.y === cy) { sel = null; return; }
      if (canLink(sel, cur)) {
        grid[sel.y][sel.x] = null; grid[cy][cx] = null; sel = null; pairs++;
        g.addScore(20); g.beep(660, 0.07, 'triangle');
        if (pairs === cols * rows / 2) {
          g.setScore(g.score + Math.max(0, 200 - Math.floor(g.time - t0) * 3));
          g.finish(true, `全部消除！用时 ${(g.time - t0).toFixed(1)}s`); return;
        }
        if (!hasPair()) {
          const remain = grid.flat().filter(Boolean);
          const reshuffled = shuffle(remain);
          let k = 0;
          grid = grid.map((r) => r.map((v) => v ? reshuffled[k++] : null));
          g.hint('无可用连线，已自动重排');
        }
      } else { sel = cur; g.beep(180, 0.06); }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '连连看', 38, 26, C.pink);
      text(ctx, `已消除 ${pairs}/${cols * rows / 2} 对   用时 ${(g.time - t0).toFixed(1)}s`, W / 2, 66, 13, C.dim, 'center');
      grid.forEach((row, y) => row.forEach((v, x) => {
        const px = ox + x * s, py = oy + y * s;
        const isSel = sel && sel.x === x && sel.y === y;
        fillRound(ctx, px + 3, py + 3, s - 6, s - 6, 8, isSel ? '#2d4778' : '#1b2742', isSel ? C.gold : C.line);
        if (v) text(ctx, v, px + s / 2, py + s / 2, 27);
      }));
    };
  });

  /* 16. 宝石三消 */
  SM.register('match3', (g) => {
    const n = 7, s = 48, ox = (W - n * s) / 2 - 30, oy = 80;
    const GEMS = ['🔴', '🟡', '🟢', '🔵', '🟣'];
    let board, sel, moves, scoreTarget;
    function noMatch(b) {
      for (let y = 0; y < n; y++) for (let x = 0; x < n - 2; x++) if (b[y][x] && b[y][x] === b[y][x + 1] && b[y][x] === b[y][x + 2]) return false;
      for (let x = 0; x < n; x++) for (let y = 0; y < n - 2; y++) if (b[y][x] && b[y][x] === b[y + 1][x] && b[y][x] === b[y + 2][x]) return false;
      return true;
    }
    function makeBoard() {
      let b;
      do { b = Array.from({ length: n }, () => Array.from({ length: n }, () => choice(GEMS))); } while (!noMatch(b));
      return b;
    }
    function findMatches(b) {
      const set = new Set();
      for (let y = 0; y < n; y++) for (let x = 0; x < n - 2; x++)
        if (b[y][x] === b[y][x + 1] && b[y][x] === b[y][x + 2]) { set.add(`${x},${y}`); set.add(`${x + 1},${y}`); set.add(`${x + 2},${y}`); }
      for (let x = 0; x < n; x++) for (let y = 0; y < n - 2; y++)
        if (b[y][x] === b[y + 1][x] && b[y][x] === b[y + 2][x]) { set.add(`${x},${y}`); set.add(`${x},${y + 1}`); set.add(`${x},${y + 2}`); }
      return set;
    }
    function resolve() {
      let combo = 0;
      while (true) {
        const m = findMatches(board);
        if (!m.size) break;
        combo++; g.addScore(m.size * 10 * combo); g.beep(500 + combo * 100, 0.08, 'triangle');
        m.forEach((key) => { const [x, y] = key.split(',').map(Number); board[y][x] = null; });
        for (let x = 0; x < n; x++) {
          const stack = [];
          for (let y = n - 1; y >= 0; y--) if (board[y][x]) stack.push(board[y][x]);
          for (let y = n - 1; y >= 0; y--) board[y][x] = stack[n - 1 - y] || choice(GEMS);
        }
      }
      return combo;
    }
    g.setup = () => { board = makeBoard(); sel = null; moves = 25; scoreTarget = 1000; g.setScore(0); g.hint('交换相邻宝石连成三消，25 步内拿到 1000 分'); };
    g.onPointerDown = (x, y) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      if (!sel) { sel = { x: cx, y: cy }; return; }
      if (Math.abs(sel.x - cx) + Math.abs(sel.y - cy) !== 1) { sel = { x: cx, y: cy }; return; }
      const a = sel, b = { x: cx, y: cy };
      [board[a.y][a.x], board[b.y][b.x]] = [board[b.y][b.x], board[a.y][a.x]];
      const combo = resolve(); sel = null;
      if (combo === 0) {
        [board[a.y][a.x], board[b.y][b.x]] = [board[b.y][b.x], board[a.y][a.x]];
        g.beep(170, 0.08); g.hint('无法形成三消，换一组试试'); return;
      }
      moves--;
      if (g.score >= scoreTarget) { g.finish(true, `剩余 ${moves} 步达成目标！`); return; }
      if (moves <= 0) { g.finish(false, `步数用尽，得分 ${g.score} / ${scoreTarget}`); }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '宝石三消', 36, 26, C.purple);
      text(ctx, `目标 1000 分   剩余步数 ${moves}`, W / 2, 62, 14, C.dim, 'center');
      board.forEach((row, y) => row.forEach((v, x) => {
        const px = ox + x * s, py = oy + y * s;
        const isSel = sel && sel.x === x && sel.y === y;
        fillRound(ctx, px + 2, py + 2, s - 4, s - 4, 8, isSel ? '#344b7d' : '#18223b', isSel ? C.gold : C.line);
        text(ctx, v, px + s / 2, py + s / 2, 24);
      }));
      text(ctx, '提示：点击两个相邻宝石交换', ox + n * s + 12, 120, 12, C.dim);
    };
  });

  /* 17. 推箱子 */
  SM.register('sokoban', (g) => {
    const LEVELS = [
      ['#######', '#..#..#', '#.#$#.#', '#.#.$.#', '#..@.##', '#######'],
      ['########', '#......#', '#.##$#.#', '#..@$..#', '#..#.#.#', '#......#', '########'],
      ['########', '#..#...#', '#.#$#.##', '#..@#.##', '#.#$...#', '#..#...#', '########'],
    ];
    const s = 46;
    let lvl, grid, player, boxes, targets, steps, pushes;
    function load(i) {
      const L = LEVELS[i]; grid = L.map((r) => r.split(''));
      boxes = []; targets = []; steps = 0; pushes = 0;
      L.forEach((r, y) => [...r].forEach((ch, x) => {
        if (ch === '@') player = { x, y };
        if (ch === '$') boxes.push({ x, y });
        if (ch === '*') { boxes.push({ x, y }); targets.push({ x, y }); }
        if (ch === '.') targets.push({ x, y });
      }));
    }
    g.setup = () => { lvl = 0; load(0); g.setScore(0); g.hint('方向键/WASD 推箱子，Z 撤销上一步'); };
    function isWall(x, y) { return !grid[y] || grid[y][x] === '#'; }
    function boxAt(x, y) { return boxes.find((b) => b.x === x && b.y === y); }
    g.onKeyDown = (k) => {
      const m = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      if (k === 'z' && history.length) {
        const h = history.pop(); boxes = h.boxes; player = h.player; steps = h.steps; pushes = h.pushes; g.beep(300, 0.04); return;
      }
      if (!m[k]) return;
      const [dx, dy] = m[k], nx = player.x + dx, ny = player.y + dy;
      if (isWall(nx, ny)) return;
      const hist = { boxes: boxes.map((b) => ({ ...b })), player: { ...player }, steps, pushes };
      const b = boxAt(nx, ny);
      if (b) {
        const bx = nx + dx, by = ny + dy;
        if (isWall(bx, by) || boxAt(bx, by)) return;
        b.x = bx; b.y = by; pushes++; g.beep(260, 0.06, 'triangle');
      }
      history.push(hist); player = { x: nx, y: ny }; steps++;
      if (boxes.every((b) => targets.some((t) => t.x === b.x && t.y === b.y))) {
        g.addScore(200);
        if (++lvl >= LEVELS.length) { g.finish(true, `三关全部通关！总步数 ${steps}`); return; }
        load(lvl); history = []; g.hint('进入第 ' + (lvl + 1) + ' 关');
      }
    };
    let history = [];
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '推箱子', 32, 26, C.orange);
      const rows = grid.length, cols = grid[0].length;
      const ox = (W - cols * s) / 2, oy = (H - rows * s) / 2 + 18;
      grid.forEach((r, y) => r.forEach((ch, x) => {
        const px = ox + x * s, py = oy + y * s;
        fillRound(ctx, px + 1, py + 1, s - 2, s - 2, 4, ch === '#' ? '#334b86' : '#141d33');
        if (ch === '.' || ch === '*') {
          ctx.strokeStyle = C.gold; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, 8, 0, 7); ctx.stroke();
        }
      }));
      boxes.forEach((b) => {
        const px = ox + b.x * s, py = oy + b.y * s;
        const onTarget = targets.some((t) => t.x === b.x && t.y === b.y);
        fillRound(ctx, px + 5, py + 5, s - 10, s - 10, 6, onTarget ? C.green : C.orange);
        text(ctx, '📦', px + s / 2, py + s / 2, 20);
      });
      const px = ox + player.x * s, py = oy + player.y * s;
      text(ctx, '🙂', px + s / 2, py + s / 2, 26);
      text(ctx, `第 ${lvl + 1}/3 关   步数 ${steps}   推动 ${pushes}   Z 撤销`, W / 2, H - 22, 13, C.dim, 'center');
    };
  });

  /* 18. 汉诺塔 */
  SM.register('hanoi', (g) => {
    const N = 4;
    let pegs, moves, from, t0;
    const pegX = [150, 320, 490], baseY = 390, dw = 22, dh = 22;
    g.setup = () => {
      pegs = [[4, 3, 2, 1], [], []]; moves = 0; from = null; t0 = g.time;
      g.setScore(0); g.hint('把全部圆盘移到最右柱，大盘不能压小盘');
    };
    function clickPeg(i) {
      if (from === null) { if (pegs[i].length) { from = i; g.beep(420, 0.05); } return; }
      if (from === i) { from = null; return; }
      const disk = pegs[from][pegs[from].length - 1];
      const top = pegs[i][pegs[i].length - 1];
      if (top !== undefined && disk > top) { g.beep(150, 0.12, 'sawtooth'); g.hint('大盘不能放在小盘上！'); from = null; return; }
      pegs[from].pop(); pegs[i].push(disk); moves++; from = null; g.beep(560, 0.06, 'triangle');
      if (pegs[2].length === N) {
        g.setScore(Math.max(100, 500 - Math.max(0, moves - 15) * 20));
        g.finish(true, `${moves} 步完成（理论最少 15 步），用时 ${(g.time - t0).toFixed(1)}s`);
      }
    }
    g.onPointerDown = (x, y) => {
      pegX.forEach((px, i) => { if (x > px - 65 && x < px + 65 && y > 120 && y < 420) clickPeg(i); });
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '汉诺塔', 36, 26, C.gold);
      text(ctx, `步数 ${moves}   最少 15 步   用时 ${(g.time - t0).toFixed(1)}s`, W / 2, 62, 13, C.dim, 'center');
      fillRound(ctx, 60, baseY, W - 120, 14, 5, '#334b86');
      pegX.forEach((px, i) => {
        fillRound(ctx, px - 5, 150, 10, baseY - 150, 4, '#4a639e');
        if (from === i) ctx.strokeStyle = C.gold, ctx.lineWidth = 3, ctx.strokeRect(px - 65, 145, 130, baseY - 130);
        pegs[i].forEach((disk, idx) => {
          const w = dw * disk + 18, y = baseY - (idx + 1) * dh - 2;
          fillRound(ctx, px - w / 2, y, w, dh - 2, 5, SM.COLORS[(disk - 1) % SM.COLORS.length]);
          text(ctx, disk, px, y + dh / 2 - 1, 13, '#09101e', 'center', '800');
        });
        text(ctx, '柱 ' + (i + 1), px, baseY + 30, 13, C.dim, 'center');
      });
    };
  });

  /* 19. 熄灯游戏 */
  SM.register('lightsout', (g) => {
    const n = 4, s = 70, ox = (W - n * s) / 2, oy = 95;
    let on, moves;
    function toggle(x, y) {
      if (x < 0 || x >= n || y < 0 || y >= n) return;
      on[y][x] = !on[y][x];
    }
    g.setup = () => {
      on = Array.from({ length: n }, () => Array(n).fill(false)); moves = 0;
      for (let i = 0; i < 10; i++) toggle(randInt(0, n - 1), randInt(0, n - 1));
      if (on.flat().every((v) => !v)) toggle(0, 0);
      g.setScore(0); g.hint('点击灯泡翻转自身与上下左右，熄灭全部灯');
    };
    g.onPointerDown = (x, y) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      toggle(cx, cy); toggle(cx - 1, cy); toggle(cx + 1, cy); toggle(cx, cy - 1); toggle(cx, cy + 1);
      moves++; g.beep(460, 0.05, 'triangle');
      if (on.flat().every((v) => !v)) {
        g.setScore(Math.max(80, 300 - moves * 10));
        g.finish(true, `${moves} 步全部熄灭！`);
      }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '熄灯游戏', 36, 26, C.gold);
      text(ctx, '步数 ' + moves, W / 2, 66, 13, C.dim, 'center');
      on.forEach((row, y) => row.forEach((v, x) => {
        const px = ox + x * s, py = oy + y * s;
        fillRound(ctx, px + 4, py + 4, s - 8, s - 8, 12, v ? C.gold : '#1a2440', v ? '#fff2c2' : '#2d3c60');
        text(ctx, v ? '💡' : '○', px + s / 2, py + s / 2, v ? 28 : 16);
      }));
    };
  });

  /* 20. 点数字 */
  SM.register('numberseq', (g) => {
    const n = 5, s = 62, ox = (W - n * s) / 2, oy = 74;
    let nums, target, mistakes, t0, particles;
    g.setup = () => {
      nums = shuffle(Array.from({ length: 25 }, (_, i) => i + 1));
      target = 1; mistakes = 0; t0 = g.time; particles = new Particles();
      g.setScore(0); g.hint('按 1 → 25 的顺序快速点击数字');
    };
    g.onPointerDown = (x, y) => {
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      const idx = cy * n + cx;
      if (nums[idx] === target) {
        g.beep(500 + target * 10, 0.04, 'triangle'); g.addScore(10);
        particles.burst(ox + cx * s + s / 2, oy + cy * s + s / 2, C.green, 6, 70);
        nums[idx] = 0; target++;
        if (target > 25) {
          g.setScore(Math.max(100, g.score + Math.max(0, 300 - Math.floor(g.time - t0) * 8 - mistakes * 20)));
          g.finish(true, `用时 ${(g.time - t0).toFixed(1)}s，误点 ${mistakes} 次`);
        }
      } else { mistakes++; g.beep(150, 0.1, 'sawtooth'); g.hint('点错啦，请找 ' + target); }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '依次点击 1 → 25', 34, 24, C.accent);
      text(ctx, `当前目标 ${Math.min(target, 25)} / 25   误点 ${mistakes}   用时 ${(g.time - t0).toFixed(1)}s`, W / 2, 60, 13, C.dim, 'center');
      nums.forEach((v, i) => {
        if (!v) return;
        const x = ox + (i % n) * s, y = oy + Math.floor(i / n) * s;
        fillRound(ctx, x + 3, y + 3, s - 6, s - 6, 8, v === target ? C.green : '#1c2745', v === target ? '#a8ffe0' : C.line);
        text(ctx, v, x + s / 2, y + s / 2, 22, v === target ? '#07131f' : C.text, 'center', '700');
      });
      particles.render(ctx);
    };
  });
})();
