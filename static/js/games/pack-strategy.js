/* 棋牌策略：10 款 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, clamp, dist, rectHit, fillRound, text, centerText, fillBg, button, Particles } = SM;

  /* 41. 井字棋 */
  SM.register('tictactoe', (g) => {
    const s = 110, ox = (W - 3 * s) / 2, oy = 90;
    let board, done;
    const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    function winner(b) {
      for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
      return b.every(Boolean) ? 'D' : null;
    }
    function minimax(b, turn) {
      const w = winner(b);
      if (w) return w === 'O' ? 10 : w === 'X' ? -10 : 0;
      let best = turn === 'O' ? -99 : 99;
      for (let i = 0; i < 9; i++) if (!b[i]) {
        b[i] = turn;
        const v = minimax(b, turn === 'O' ? 'X' : 'O');
        b[i] = null;
        best = turn === 'O' ? Math.max(best, v) : Math.min(best, v);
      }
      return best;
    }
    function ai() {
      let best = -99, move = -1;
      for (let i = 0; i < 9; i++) if (!board[i]) {
        board[i] = 'O'; const v = minimax(board, 'X'); board[i] = null;
        if (v > best) { best = v; move = i; }
      }
      if (move >= 0) { board[move] = 'O'; g.beep(360, 0.06); }
      const w = winner(board);
      if (w) end(w);
    }
    function end(w) {
      done = true;
      if (w === 'X') { g.setScore(100); g.finish(true, '你赢了 AI（居然赢了！）'); }
      else if (w === 'D') { g.setScore(30); g.finish(true, '平局，势均力敌'); }
      else g.finish(false, 'AI 获胜，再挑战一次吧');
    }
    g.setup = () => { board = Array(9).fill(null); done = false; g.setScore(0); g.hint('你执 X 先手，与无敌 AI 对弈'); };
    g.onPointerDown = (x, y) => {
      if (done) return;
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx > 2 || cy < 0 || cy > 2) return;
      const i = cy * 3 + cx;
      if (board[i]) return;
      board[i] = 'X'; g.beep(560, 0.06, 'triangle');
      const w = winner(board);
      if (w) { end(w); return; }
      ai();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '井字棋 · 你(X) vs AI(O)', 38, 24, C.accent);
      for (let i = 1; i < 3; i++) {
        ctx.strokeStyle = C.line; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(ox + i * s, oy); ctx.lineTo(ox + i * s, oy + 3 * s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, oy + i * s); ctx.lineTo(ox + 3 * s, oy + i * s); ctx.stroke();
      }
      board.forEach((v, i) => {
        if (!v) return;
        const x = ox + (i % 3) * s + s / 2, y = oy + Math.floor(i / 3) * s + s / 2;
        text(ctx, v, x, y, 58, v === 'X' ? C.gold : C.red, 'center', '800');
      });
    };
  });

  /* 42. 五子棋 */
  SM.register('gomoku', (g) => {
    const n = 11, s = 34, ox = (W - (n - 1) * s) / 2, oy = (H - (n - 1) * s) / 2 + 12;
    let board, done, last;
    const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
    function countDir(x, y, dx, dy, who) {
      let c = 1;
      for (const sign of [-1, 1]) {
        let k = 1;
        while (x + dx * k * sign >= 0 && x + dx * k * sign < n && y + dy * k * sign >= 0 && y + dy * k * sign < n &&
               board[y + dy * k * sign][x + dx * k * sign] === who) { c++; k++; }
      }
      return c;
    }
    function checkWin(x, y, who) { return DIRS.some(([dx, dy]) => countDir(x, y, dx, dy, who) >= 5); }
    function evalPoint(x, y, who) {
      if (board[y][x]) return -1;
      let sc = 0;
      for (const [dx, dy] of DIRS) {
        for (const sign of [1, -1]) {
          let run = 0, open = false;
          for (let k = 1; k <= 4; k++) {
            const nx = x + dx * k * sign, ny = y + dy * k * sign;
            if (nx < 0 || nx >= n || ny < 0 || ny >= n) break;
            if (board[ny][nx] === who) run++;
            else { open = !board[ny][nx]; break; }
          }
          sc += run * (open ? 12 : 3) + run * run * 2;
        }
      }
      return sc;
    }
    function aiMove() {
      let best = -1, bx = -1, by = -1;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (board[y][x]) continue;
        if (last && dist(x, y, last.x, last.y) > 3) continue;
        board[y][x] = 2; const attack = evalPoint(x, y, 2); board[y][x] = 0;
        board[y][x] = 1; const defend = evalPoint(x, y, 1); board[y][x] = 0;
        const sc = attack * 1.1 + defend;
        if (sc > best) { best = sc; bx = x; by = y; }
      }
      if (bx < 0) return;
      board[by][bx] = 2; last = { x: bx, y: by }; g.beep(340, 0.06);
      if (checkWin(bx, by, 2)) { done = true; g.finish(false, 'AI 先连成五子'); }
      else if (board.flat().every(Boolean)) { done = true; g.setScore(50); g.finish(true, '棋盘填满，平局'); }
    }
    g.setup = () => { board = Array.from({ length: n }, () => Array(n).fill(0)); done = false; last = null; g.setScore(0); g.hint('你执黑先手，先连成五子获胜'); };
    g.onPointerDown = (x, y) => {
      if (done) return;
      const gx = Math.round((x - ox) / s), gy = Math.round((y - oy) / s);
      if (gx < 0 || gx >= n || gy < 0 || gy >= n || board[gy][gx]) return;
      board[gy][gx] = 1; last = { x: gx, y: gy }; g.beep(580, 0.06, 'triangle');
      if (checkWin(gx, gy, 1)) { done = true; g.setScore(200); g.finish(true, '五子连珠，你赢了！'); return; }
      aiMove();
    };
    g.render = (ctx) => {
      fillBg(ctx, '#d8b27a');
      fillRound(ctx, 15, 15, W - 30, H - 30, 8, '#d8b27a');
      ctx.strokeStyle = '#6b4f2a'; ctx.lineWidth = 1.2;
      for (let i = 0; i < n; i++) {
        ctx.beginPath(); ctx.moveTo(ox, oy + i * s); ctx.lineTo(ox + (n - 1) * s, oy + i * s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox + i * s, oy); ctx.lineTo(ox + i * s, oy + (n - 1) * s); ctx.stroke();
      }
      board.forEach((row, y) => row.forEach((v, x) => {
        if (!v) return;
        const cx = ox + x * s, cy = oy + y * s;
        ctx.fillStyle = v === 1 ? '#111' : '#fff';
        ctx.beginPath(); ctx.arc(cx, cy, 13, 0, 7); ctx.fill();
        if (last && last.x === x && last.y === y) { ctx.strokeStyle = C.red; ctx.lineWidth = 2; ctx.stroke(); }
      }));
      text(ctx, '● 你   ○ AI', 320, 22, 14, '#3b2a10', 'center', '700');
    };
  });

  /* 43. 四子棋 */
  SM.register('connect4', (g) => {
    const cols = 7, rows = 6, s = 56, ox = (W - cols * s) / 2, oy = 78;
    let board, done;
    function drop(col, who) {
      for (let y = rows - 1; y >= 0; y--) if (!board[y][col]) { board[y][col] = who; return y; }
      return -1;
    }
    function winAt(x, y, who) {
      const D = [[1,0],[0,1],[1,1],[1,-1]];
      return D.some(([dx, dy]) => {
        let c = 1;
        for (const sgn of [-1, 1]) {
          let k = 1;
          while (x + dx*k*sgn >= 0 && x + dx*k*sgn < cols && y + dy*k*sgn >= 0 && y + dy*k*sgn < rows &&
                 board[y + dy*k*sgn][x + dx*k*sgn] === who) { c++; k++; }
        }
        return c >= 4;
      });
    }
    function scoreBoard(who) {
      let sc = 0;
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (board[y][x] !== who) continue;
        sc += 1 + y * 0.1;
        if (x + 1 < cols && board[y][x + 1] === who) sc += 3;
        if (y + 1 < rows && board[y + 1][x] === who) sc += 2;
      }
      return sc;
    }
    function ai() {
      let best = -99, bc = -1;
      for (let c = 0; c < cols; c++) {
        const y = drop(c, 2);
        if (y < 0) continue;
        let v = 0;
        if (winAt(c, y, 2)) v = 9999;
        else {
          v = scoreBoard(2) - scoreBoard(1);
          for (let c2 = 0; c2 < cols; c2++) {
            if (!board[0][c2]) {
              const y2 = drop(c2, 1);
              if (winAt(c2, y2, 1)) v -= 500;
              board[y2][c2] = 0;
            }
          }
          v += rand(0, 3);
        }
        board[y][c] = 0;
        if (v > best) { best = v; bc = c; }
      }
      if (bc < 0) return;
      const y = drop(bc, 2); g.beep(360, 0.06);
      if (winAt(bc, y, 2)) { done = true; g.finish(false, 'AI 连成四子'); }
      else if (board[0].every(Boolean)) { done = true; g.setScore(50); g.finish(true, '平局'); }
    }
    g.setup = () => { board = Array.from({ length: rows }, () => Array(cols).fill(0)); done = false; g.setScore(0); g.hint('点击列投入红棋，先连成四子获胜'); };
    g.onPointerDown = (x, y) => {
      if (done) return;
      const c = Math.floor((x - ox) / s);
      if (c < 0 || c >= cols) return;
      const r = drop(c, 1);
      if (r < 0) return;
      g.beep(560, 0.06, 'triangle');
      if (winAt(c, r, 1)) { done = true; g.setScore(150); g.finish(true, '四子连线，你赢了！'); return; }
      if (board[0].every(Boolean)) { done = true; g.setScore(50); g.finish(true, '平局'); return; }
      ai();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '四子棋 · 你(红) vs AI(黄)', 36, 22, C.accent);
      fillRound(ctx, ox - 12, oy - 12, cols * s + 24, rows * s + 24, 12, '#254f9e');
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        ctx.fillStyle = C.bg;
        ctx.beginPath(); ctx.arc(ox + x * s + s / 2, oy + y * s + s / 2, 21, 0, 7); ctx.fill();
        if (board[y][x]) {
          ctx.fillStyle = board[y][x] === 1 ? C.red : C.gold;
          ctx.beginPath(); ctx.arc(ox + x * s + s / 2, oy + y * s + s / 2, 21, 0, 7); ctx.fill();
        }
      }
      text(ctx, '点击任意列落子', W / 2, H - 20, 12, C.dim, 'center');
    };
  });

  /* 44. 黑白棋 */
  SM.register('reversi', (g) => {
    const n = 6, s = 62, ox = (W - n * s) / 2, oy = 82;
    let board, done;
    const D = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
    function flips(x, y, who) {
      if (board[y][x]) return [];
      const all = [];
      for (const [dx, dy] of D) {
        const line = [];
        let nx = x + dx, ny = y + dy;
        while (nx >= 0 && nx < n && ny >= 0 && ny < n && board[ny][nx] === 3 - who) { line.push([nx, ny]); nx += dx; ny += dy; }
        if (line.length && nx >= 0 && nx < n && ny >= 0 && ny < n && board[ny][nx] === who) all.push(...line);
      }
      return all;
    }
    function validMoves(who) {
      const out = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (flips(x, y, who).length) out.push({ x, y });
      return out;
    }
    function place(x, y, who) {
      const fl = flips(x, y, who);
      if (!fl.length) return false;
      board[y][x] = who; fl.forEach(([fx, fy]) => { board[fy][fx] = who; });
      g.beep(who === 1 ? 560 : 360, 0.06); return true;
    }
    function ai() {
      const moves = validMoves(2);
      if (!moves.length) return;
      let best = moves[0], bs = -99;
      for (const m of moves) {
        const fl = flips(m.x, m.y, 2);
        board[m.y][m.x] = 2;
        fl.forEach(([fx, fy]) => { board[fy][fx] = 2; });
        const sc = fl.length + ((m.x === 0 || m.x === n - 1) && (m.y === 0 || m.y === n - 1) ? 10 : 0) + rand(0, 1.5);
        fl.forEach(([fx, fy]) => { board[fy][fx] = 1; });
        board[m.y][m.x] = 0;
        if (sc > bs) { bs = sc; best = m; }
      }
      place(best.x, best.y, 2);
    }
    function turnCheck() {
      if (!validMoves(1).length && !validMoves(2).length) {
        const p = board.flat().filter((v) => v === 1).length, a = board.flat().filter((v) => v === 2).length;
        done = true;
        g.setScore(p * 20);
        g.finish(p >= a, `终局 你 ${p} : ${a} AI${p === a ? '（平局）' : ''}`);
      }
    }
    g.setup = () => {
      board = Array.from({ length: n }, () => Array(n).fill(0));
      board[2][2] = board[3][3] = 2; board[2][3] = board[3][2] = 1;
      done = false; g.setScore(0); g.hint('你执黑，夹住白棋可翻转，终局棋子多者胜');
    };
    g.onPointerDown = (x, y) => {
      if (done) return;
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      if (!place(cx, cy, 1)) { g.beep(160, 0.06); return; }
      if (validMoves(2).length) ai(); else g.hint('AI 无棋可下，继续落子');
      turnCheck();
    };
    g.render = (ctx) => {
      fillBg(ctx, '#0d4a35');
      centerText(ctx, '黑白棋 · 你(黑) vs AI(白)', 36, 22, C.gold);
      fillRound(ctx, ox - 8, oy - 8, n * s + 16, n * s + 16, 10, '#12694a', '#2ea06e', 2);
      const moves = new Set(validMoves(1).map((m) => m.y * n + m.x));
      board.forEach((row, y) => row.forEach((v, x) => {
        const px = ox + x * s, py = oy + y * s;
        ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.strokeRect(px, py, s, s);
        if (v) {
          ctx.fillStyle = v === 1 ? '#101820' : '#f4f7ff';
          ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, 22, 0, 7); ctx.fill();
        } else if (moves.has(y * n + x)) {
          ctx.fillStyle = 'rgba(255,209,102,.5)';
          ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, 6, 0, 7); ctx.fill();
        }
      }));
      const p = board.flat().filter((v) => v === 1).length, a = board.flat().filter((v) => v === 2).length;
      text(ctx, `你 ${p}  :  ${a} AI`, W / 2, H - 20, 15, C.gold, 'center');
    };
  });

  /* 45. 国际跳棋（简化） */
  SM.register('checkers', (g) => {
    const n = 8, s = 48, ox = (W - n * s) / 2, oy = 70;
    let board, sel, done, turn;
    function initBoard() {
      board = Array.from({ length: n }, () => Array(n).fill(0));
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if ((x + y) % 2 === 1) { if (y < 3) board[y][x] = 2; else if (y > 4) board[y][x] = 1; }
      }
    }
    function movesOf(x, y) {
      const p = board[y][x]; if (!p) return [];
      const dirs = p === 1 || p === 3 ? [[-1,-1],[1,-1]] : [[-1,1],[1,1]];
      const extra = p === 3 || p === 4 ? [[-1,1],[1,1],[-1,-1],[1,-1]] : [];
      const all = [...new Map([...dirs, ...extra].map((d) => [d.join(), d])).values()];
      const out = [];
      for (const [dx, dy] of all) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= n || ny < 0 || ny >= n || board[ny][nx]) continue;
        out.push({ x: nx, y: ny, cap: null });
        const jx = x + dx * 2, jy = y + dy * 2;
        if (jx >= 0 && jx < n && jy >= 0 && jy < n && !board[jy][jx] && board[ny][nx] && (board[ny][nx] % 2) !== (p % 2)) {
          out.push({ x: jx, y: jy, cap: [nx, ny] });
        }
      }
      return out;
    }
    function apply(x, y, m, who) {
      const p = board[y][x];
      board[y][x] = 0;
      if (m.cap) board[m.cap[1]][m.cap[0]] = 0;
      let np = p;
      if (who === 1 && m.y === 0) np = 3;
      if (who === 2 && m.y === n - 1) np = 4;
      board[m.y][m.x] = np;
    }
    function checkEnd() {
      const p = board.flat().filter((v) => v === 1 || v === 3).length;
      const a = board.flat().filter((v) => v === 2 || v === 4).length;
      if (!p || !a) {
        done = true; g.setScore(p ? 200 : p * 20);
        g.finish(p > a, p > a ? '吃光对手棋子，你赢了！' : '棋子被吃光，AI 获胜');
        return true;
      }
      return false;
    }
    function ai() {
      let best = null, bs = -99;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (board[y][x] !== 2 && board[y][x] !== 4) continue;
        for (const m of movesOf(x, y)) {
          const sc = (m.cap ? 50 : 0) + m.y * 2 + rand(0, 3);
          if (sc > bs) { bs = sc; best = { x, y, m }; }
        }
      }
      if (best) { apply(best.x, best.y, best.m, 2); g.beep(360, 0.06); }
      checkEnd();
    }
    g.setup = () => { initBoard(); sel = null; done = false; turn = 1; g.setScore(0); g.hint('你执红(下方)，斜走斜吃，到底线升王'); };
    g.onPointerDown = (x, y) => {
      if (done || turn !== 1) return;
      const cx = Math.floor((x - ox) / s), cy = Math.floor((y - oy) / s);
      if (cx < 0 || cx >= n || cy < 0 || cy >= n) return;
      if (sel) {
        const m = movesOf(sel.x, sel.y).find((v) => v.x === cx && v.y === cy);
        if (m) {
          apply(sel.x, sel.y, m, 1); g.beep(560, 0.06, 'triangle'); sel = null; turn = 2;
          if (!checkEnd()) setTimeout(() => { if (!done) { ai(); turn = 1; } }, 260);
          return;
        }
      }
      sel = (board[cy][cx] === 1 || board[cy][cx] === 3) ? { x: cx, y: cy } : null;
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '国际跳棋 · 你(红) vs AI(蓝)', 34, 20, C.accent);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const px = ox + x * s, py = oy + y * s;
        ctx.fillStyle = (x + y) % 2 ? '#334773' : '#18223c'; ctx.fillRect(px, py, s, s);
        const v = board[y][x];
        if (v) {
          ctx.fillStyle = v % 2 === 1 ? C.red : C.accent;
          ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, 17, 0, 7); ctx.fill();
          ctx.strokeStyle = '#fff8'; ctx.lineWidth = 2; ctx.stroke();
          if (v > 2) text(ctx, '👑', px + s / 2, py + s / 2, 16);
        }
        if (sel && sel.x === x && sel.y === y) { ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.strokeRect(px + 2, py + 2, s - 4, s - 4); }
        else if (sel && movesOf(sel.x, sel.y).some((m) => m.x === x && m.y === y)) {
          ctx.fillStyle = 'rgba(255,209,102,.45)'; ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, 7, 0, 7); ctx.fill();
        }
      }
      text(ctx, '点击己方棋子，再点高亮目标格', W / 2, H - 20, 12, C.dim, 'center');
    };
  });

  /* 46. 尼姆取石 */
  SM.register('nim', (g) => {
    let piles, done, lastMove;
    function checkEnd(taker) {
      if (piles.every((p) => p === 0)) {
        done = true;
        // 拿走最后一颗者输
        if (taker === 1) g.finish(false, '你拿走了最后一颗石子，输了！');
        else { g.setScore(150); g.finish(true, 'AI 拿到最后一颗，你赢了！'); }
        return true;
      }
      return false;
    }
    function ai() {
      const xor = piles.reduce((a, b) => a ^ b, 0);
      let take = null;
      for (let i = 0; i < piles.length; i++) {
        const target = piles[i] ^ xor;
        if (target < piles[i]) { take = { i, n: piles[i] - target }; break; }
      }
      if (!take) {
        const avail = piles.map((v, i) => v ? i : -1).filter((i) => i >= 0);
        const i = choice(avail);
        take = { i, n: randInt(1, Math.min(3, piles[i])) };
      }
      piles[take.i] -= take.n;
      lastMove = `AI 从第 ${take.i + 1} 堆取走 ${take.n} 颗`;
      g.beep(360, 0.06); checkEnd(2);
    }
    g.setup = () => { piles = [7, 9, 11]; done = false; lastMove = ''; g.setScore(0); g.hint('每次从一堆取 1~3 颗，取走最后一颗者输'); };
    g.onPointerDown = (x, y) => {
      if (done) return;
      let pile = -1, cnt = 0;
      for (let i = 0; i < 3; i++) if (rectHit(x, y, { x: 70 + i * 175, y: 170, w: 150, h: 190 })) pile = i;
      for (let n = 1; n <= 3; n++) if (rectHit(x, y, { x: 130 + (n - 1) * 130, y: 390, w: 110, h: 44 })) cnt = n;
      if (pile < 0 || !piles[pile] || !cnt || cnt > piles[pile]) return;
      piles[pile] -= cnt; lastMove = `你从第 ${pile + 1} 堆取走 ${cnt} 颗`;
      g.beep(560, 0.06, 'triangle');
      if (!checkEnd(1)) ai();
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '尼姆取石', 36, 26, C.gold);
      text(ctx, '每次从一堆取 1~3 颗，拿到最后一颗者输', W / 2, 60, 13, C.dim, 'center');
      piles.forEach((p, i) => {
        const x = 70 + i * 175;
        fillRound(ctx, x, 170, 150, 190, 12, '#16213b', p ? C.line : C.green);
        for (let k = 0; k < p; k++) {
          const col = k % 5, row = Math.floor(k / 5);
          ctx.fillStyle = SM.COLORS[i % 6];
          ctx.beginPath(); ctx.arc(x + 35 + col * 20, 330 - row * 22, 8, 0, 7); ctx.fill();
        }
        text(ctx, `第 ${i + 1} 堆：${p}`, x + 75, 195, 14, C.text, 'center');
      });
      for (let n = 1; n <= 3; n++) button(ctx, 130 + (n - 1) * 130, 390, 110, 44, '取 ' + n + ' 颗', { color: C.accent });
      text(ctx, lastMove, W / 2, 455, 12, C.gold, 'center');
    };
  });

  /* 47. 石头剪刀布 */
  SM.register('rps', (g) => {
    const MOVES = ['✊', '✌️', '🖐'];
    const NAMES = ['石头', '剪刀', '布'];
    let rounds, winP, winA, draw, history, last, aiBias;
    g.setup = () => { rounds = 0; winP = 0; winA = 0; draw = 0; history = []; last = ''; aiBias = [1, 1, 1]; g.setScore(0); g.hint('五局三胜，AI 会学习你的出拳偏好'); };
    function play(p) {
      // AI 预测玩家最常出的手势并克制，加上随机性
      history.forEach((h) => { aiBias[h]++; });
      const predict = history.length ? aiBias.indexOf(Math.max(...aiBias)) : -1;
      const a = Math.random() < .55 ? (predict + 2) % 3 : randInt(0, 2);
      history.push(p);
      let res = '平局';
      if ((p + 1) % 3 === a) { winP++; res = '你赢了！'; g.addScore(25); g.beep(740, 0.1, 'triangle'); }
      else if ((a + 1) % 3 === p) { winA++; res = 'AI 赢了'; g.beep(200, 0.12, 'sawtooth'); }
      else { draw++; g.beep(440, 0.06); }
      rounds++; last = `你 ${MOVES[p]}  vs  AI ${MOVES[a]}  ·  ${res}`;
      if (winP >= 3) { g.finish(true, `比分 ${winP}:${winA}，你赢了！`); return; }
      if (winA >= 3) { g.finish(false, `比分 ${winP}:${winA}，AI 获胜`); return; }
      if (rounds >= 7) { g.finish(winP >= winA, `7 局结束，比分 ${winP}:${winA}`); }
    }
    g.onPointerDown = (x, y) => {
      for (let i = 0; i < 3; i++) if (rectHit(x, y, { x: 80 + i * 170, y: 330, w: 140, h: 80 })) { play(i); return; }
    };
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '石头剪刀布', 36, 26, C.pink);
      text(ctx, `你 ${winP}  :  ${winA} AI   平 ${draw}   第 ${Math.min(rounds + 1, 7)} 局`, W / 2, 62, 14, C.dim, 'center');
      text(ctx, last || '选择你的出拳', W / 2, 220, 20, C.gold, 'center');
      MOVES.forEach((m, i) => button(ctx, 80 + i * 170, 330, 140, 80, `${m} ${NAMES[i]}`, { color: SM.COLORS[i], size: 17 }));
    };
  });

  /* 48. 21 点 */
  SM.register('blackjack', (g) => {
    const SUITS = ['♠', '♥', '♦', '♣'];
    let deck, player, dealer, done, msg;
    function newDeck() { return shuffle(SUITS.flatMap((s) => [1,2,3,4,5,6,7,8,9,10,10,10,11].map((v) => ({ s, v })))); }
    function draw() { return deck.pop(); }
    function val(hand) {
      let sum = hand.reduce((a, c) => a + c.v, 0), aces = hand.filter((c) => c.v === 11).length;
      while (sum > 21 && aces--) sum -= 10;
      return sum;
    }
    function cardStr(c) { return c.s + (c.v === 1 ? 'A' : c.v === 11 ? 'K' : c.v); }
    function deal() {
      deck = newDeck(); player = [draw(), draw()]; dealer = [draw(), draw()]; done = false;
      msg = '要牌、停牌或双倍？';
      if (val(player) === 21) stand();
    }
    function finishRound(mult = 1) {
      done = true;
      while (val(dealer) < 17) dealer.push(draw());
      const p = val(player), d = val(dealer);
      let delta = 0;
      if (p > 21) { delta = -20; msg = `爆牌 (${p})，输 20 分`; }
      else if (d > 21 || p > d) { delta = 30 * mult; msg = d > 21 ? `庄家爆牌，你赢 ${delta} 分！` : `你 ${p} > 庄家 ${d}，赢 ${delta} 分！`; }
      else if (p === d) { msg = `平局 (${p})`; }
      else { delta = -20 * mult; msg = `你 ${p} < 庄家 ${d}，输 ${20 * mult} 分`; }
      g.setScore(Math.max(0, g.score + delta));
      g.finish(delta > 0, msg);
    }
    function stand() { if (!done) finishRound(1); }
    function hit() {
      if (done) return;
      player.push(draw()); g.beep(520, 0.05);
      if (val(player) > 21) finishRound(1);
      else if (val(player) === 21) stand();
    }
    g.setup = () => { g.setScore(100); deal(); g.hint('尽量接近 21 点且不爆牌，初始筹码 100'); };
    g.onPointerDown = (x, y) => {
      if (rectHit(x, y, { x: 80, y: 390, w: 130, h: 50 })) hit();
      else if (rectHit(x, y, { x: 230, y: 390, w: 130, h: 50 })) stand();
      else if (rectHit(x, y, { x: 380, y: 390, w: 130, h: 50 }) && !done && player.length === 2) {
        player.push(draw()); finishRound(2);
      }
    };
    g.render = (ctx) => {
      fillBg(ctx, '#0d402c');
      centerText(ctx, '21 点 · Blackjack', 34, 24, C.gold);
      text(ctx, '庄家', 60, 95, 15, C.dim);
      dealer.forEach((c, i) => {
        const hidden = !done && i === 1;
        fillRound(ctx, 110 + i * 58, 70, 48, 68, 6, hidden ? '#1c4f8a' : '#f4f7ff');
        text(ctx, hidden ? '🂠' : cardStr(c), 134 + i * 58, 104, hidden ? 26 : 17, hidden ? '#fff' : (c.s === '♥' || c.s === '♦' ? C.red : '#111'), 'center', '800');
      });
      if (done) text(ctx, '点数 ' + val(dealer), 110 + dealer.length * 58 + 10, 104, 14, C.gold);
      text(ctx, '你', 60, 235, 15, C.dim);
      player.forEach((c, i) => {
        fillRound(ctx, 110 + i * 58, 210, 48, 68, 6, '#f4f7ff');
        text(ctx, cardStr(c), 134 + i * 58, 244, 17, (c.s === '♥' || c.s === '♦' ? C.red : '#111'), 'center', '800');
      });
      text(ctx, '点数 ' + val(player), 110 + player.length * 58 + 10, 244, 14, C.gold);
      button(ctx, 80, 390, 130, 50, '要牌', { color: C.green });
      button(ctx, 230, 390, 130, 50, '停牌', { color: C.gold });
      button(ctx, 380, 390, 130, 50, '双倍', { color: C.accent, active: !done && player.length === 2 });
      text(ctx, msg, W / 2, 340, 14, C.text, 'center');
    };
  });

  /* 49. 卡牌比大小 */
  SM.register('war', (g) => {
    let mine, theirs, pot, msg, busy;
    function split() {
      const d = shuffle(Array.from({ length: 52 }, (_, i) => ({ rank: i % 13 + 1, suit: ['♠','♥','♦','♣'][Math.floor(i / 13)] })));
      mine = d.slice(0, 26); theirs = d.slice(26); pot = []; busy = false; msg = '点击翻牌比大小';
    }
    function cardStr(c) { return c.suit + (c.rank === 1 ? 'A' : c.rank === 11 ? 'J' : c.rank === 12 ? 'Q' : c.rank === 13 ? 'K' : c.rank); }
    function reveal() {
      if (busy || !mine.length || !theirs.length) return;
      const a = mine.pop(), b = theirs.pop(); pot.push(a, b);
      g.beep(520, 0.05);
      if (a.rank > b.rank) { const gain = shuffle(pot); mine.unshift(...gain); pot = []; msg = `你 ${cardStr(a)} 胜 ${cardStr(b)}！`; g.addScore(10); }
      else if (b.rank > a.rank) { const gain = shuffle(pot); theirs.unshift(...gain); pot = []; msg = `AI ${cardStr(b)} 胜 ${cardStr(a)}`; }
      else { msg = `平局 ${cardStr(a)}！再翻一张决胜负`; }
      if (!mine.length || !theirs.length) {
        const win = theirs.length === 0;
        g.setScore(g.score + (win ? 100 : 0));
        g.finish(win, win ? '你赢下全部牌堆！' : '牌堆耗尽，AI 获胜');
      }
    }
    g.setup = () => { split(); g.setScore(0); g.hint('点按钮或卡牌翻牌，点数大者收走两张'); };
    g.onKeyDown = (k) => { if (k === 'space') reveal(); };
    g.onPointerDown = () => reveal();
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '卡牌比大小', 36, 26, C.gold);
      text(ctx, `你的牌 ${mine.length}   :   ${theirs.length} AI牌   ${pot.length ? '奖池 ' + pot.length : ''}`, W / 2, 62, 14, C.dim, 'center');
      const topM = mine[mine.length - 1], topA = theirs[theirs.length - 1];
      fillRound(ctx, 130, 140, 120, 170, 12, '#f4f7ff');
      text(ctx, topM ? cardStr(topM) : '🂠', 190, 225, 28, topM && (topM.suit === '♥' || topM.suit === '♦') ? C.red : '#111', 'center', '800');
      fillRound(ctx, 390, 140, 120, 170, 12, '#f4f7ff');
      text(ctx, topA ? cardStr(topA) : '🂠', 450, 225, 28, topA && (topA.suit === '♥' || topA.suit === '♦') ? C.red : '#111', 'center', '800');
      text(ctx, '你', 190, 130, 14, C.accent, 'center'); text(ctx, 'AI', 450, 130, 14, C.red, 'center');
      button(ctx, 230, 350, 180, 56, '翻牌 (空格)', { color: C.accent });
      text(ctx, msg, W / 2, 430, 14, C.gold, 'center');
    };
  });

  /* 50. 猜密码 Mastermind */
  SM.register('mastermind', (g) => {
    const P = [C.red, C.gold, C.green, C.accent, C.purple, C.orange];
    const NAMES = ['红', '黄', '绿', '蓝', '紫', '橙'];
    let code, guesses, cur, attempts;
    function feedback(guess) {
      let black = 0, white = 0;
      const remC = [], remG = [];
      for (let i = 0; i < 4; i++) { if (guess[i] === code[i]) black++; else { remC.push(code[i]); remG.push(guess[i]); } }
      remG.forEach((v) => { const i = remC.indexOf(v); if (i >= 0) { white++; remC.splice(i, 1); } });
      return { black, white };
    }
    g.setup = () => {
      code = Array.from({ length: 4 }, () => randInt(0, 5));
      guesses = []; cur = []; attempts = 8; g.setScore(0);
      g.hint('猜出 4 位颜色密码：黑=位置与颜色都对，白=颜色对位置错');
    };
    g.onPointerDown = (x, y) => {
      for (let i = 0; i < 6; i++) if (rectHit(x, y, { x: 60 + i * 88, y: 385, w: 76, h: 58 })) {
        if (cur.length < 4) { cur.push(i); g.beep(440 + i * 50, 0.05); }
        return;
      }
      if (rectHit(x, y, { x: 60, y: 330, w: 110, h: 40 })) cur = [];
      if (rectHit(x, y, { x: 470, y: 330, w: 110, h: 40 }) && cur.length === 4) submit();
    };
    g.onKeyDown = (k) => {
      if (k === 'back' && cur.length) cur.pop();
      if ('123456'.includes(k) && cur.length < 4) cur.push(Number(k) - 1);
      if (k === 'enter' && cur.length === 4) submit();
    };
    function submit() {
      const fb = feedback(cur);
      guesses.push({ colors: cur.slice(), ...fb });
      g.beep(fb.black === 4 ? 880 : 520, 0.1, 'triangle');
      if (fb.black === 4) {
        g.setScore((attempts - guesses.length + 1) * 100);
        g.finish(true, `仅用 ${guesses.length} 次猜出密码！`); return;
      }
      cur = [];
      if (guesses.length >= attempts) g.finish(false, `密码是 ${code.map((c) => NAMES[c]).join('·')}`);
    }
    g.render = (ctx) => {
      fillBg(ctx);
      centerText(ctx, '猜密码 · Mastermind', 34, 24, C.purple);
      text(ctx, `剩余 ${attempts - guesses.length} 次   ● 位置颜色全对   ○ 仅颜色对`, W / 2, 54, 12, C.dim, 'center');
      guesses.forEach((row, i) => {
        const y = 78 + i * 30;
        row.colors.forEach((c, j) => { ctx.fillStyle = P[c]; ctx.beginPath(); ctx.arc(70 + j * 34, y, 11, 0, 7); ctx.fill(); });
        text(ctx, '●'.repeat(row.black) + '○'.repeat(row.white), 260, y, 15, C.gold);
      });
      const cy = 78 + guesses.length * 30;
      if (guesses.length < attempts) {
        for (let j = 0; j < 4; j++) {
          ctx.strokeStyle = cur[j] !== undefined ? P[cur[j]] : C.line; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(70 + j * 34, cy, 12, 0, 7); ctx.stroke();
          if (cur[j] !== undefined) { ctx.fillStyle = P[cur[j]]; ctx.beginPath(); ctx.arc(70 + j * 34, cy, 9, 0, 7); ctx.fill(); }
        }
      }
      button(ctx, 60, 330, 110, 40, '清空', { color: C.red, size: 14 });
      button(ctx, 470, 330, 110, 40, '提交', { color: C.green, size: 14, active: cur.length === 4 });
      P.forEach((col, i) => button(ctx, 60 + i * 88, 385, 76, 58, NAMES[i], { color: col, size: 14 }));
    };
  });
})();
