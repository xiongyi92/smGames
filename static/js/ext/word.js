/* 小学数学应用题：单题作答引擎 w-apply
 * 支持 A/B/C/D 选择与数字键盘输入两种模式；答对/答错后展示分步解析。
 */
(function () {
  const E = SM.Ext, K = SM.Kids;
  const { W, H, clamp, text, fillRound, rectHit } = SM;
  const GRADE_NAMES = { 1: '一年级', 2: '二年级', 3: '三年级', 4: '四年级', 5: '五年级', 6: '六年级' };
  const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];
  const FIELD = { x: 80, y: 246, w: 320, h: 52 };
  const SUBMIT = { x: 414, y: 246, w: 132, h: 52 };
  const FINISH_BTN = { x: (W - 240) / 2, y: 382, w: 240, h: 46 };
  const WAIT_WIN = 8, WAIT_LOSE = 6;
  const PY = SM.Pinyin || null;

  function mw(ctx, s, size, weight = '800') {
    ctx.font = `${weight} ${size}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    try { return ctx.measureText(String(s)).width; } catch (_) { return String(s).length * size; }
  }
  const NO_START = '，。？！、；：）】》”’%…·';
  function wrap(ctx, str, maxW, size, weight = '600') {
    const s = String(str || '');
    ctx.font = `${weight} ${size}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
    const lines = [];
    let cur = '';
    for (const ch of s) {
      if (ch === '\n') { lines.push(cur); cur = ''; continue; }
      const w = (() => { try { return ctx.measureText(cur + ch).width; } catch (_) { return (cur + ch).length * size; } })();
      if (cur && w > maxW) {
        if (NO_START.includes(ch)) cur += ch;
        else { lines.push(cur); cur = ch; }
      } else cur += ch;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  /* 逐字注音排版：汉字的格子宽度取「汉字宽」与「拼音宽」的较大值，避免拼音互相压住 */
  function cellWidth(ctx, tok, qSize, pSize) {
    const cw = mw(ctx, tok.ch, qSize, '700');
    if (!tok.py) return cw;
    return Math.max(cw, mw(ctx, tok.py, pSize, '600') + 2);
  }
  function wrapPy(ctx, str, maxW, qSize, pSize) {
    const tokens = PY
      ? PY.annotate(str)
      : Array.from(String(str || '')).map((ch) => ({ ch, py: '' }));
    const lines = [];
    let cur = [], curW = 0;
    for (const tok of tokens) {
      if (tok.ch === '\n') { lines.push(cur); cur = []; curW = 0; continue; }
      const w = cellWidth(ctx, tok, qSize, pSize);
      if (cur.length && curW + w > maxW) {
        if (NO_START.includes(tok.ch)) { cur.push(tok); curW += w; continue; }
        lines.push(cur); cur = [tok]; curW = w;
      } else { cur.push(tok); curW += w; }
    }
    if (cur.length) lines.push(cur);
    return lines;
  }
  function optionRect(i) {
    const w = 258, h = 66, gx = 24, gy = 12, x0 = 50, y0 = 252;
    return { x: x0 + (i % 2) * (w + gx), y: y0 + Math.floor(i / 2) * (h + gy), w, h };
  }
  function keyRect(i) {
    return { x: 184 + (i % 3) * 94, y: 306 + Math.floor(i / 3) * 40, w: 84, h: 34 };
  }

  E['w-apply'] = (g, c) => {
    const grade = c.grade || 1;
    const gradeName = GRADE_NAMES[grade] || '小学';
    const unit = c.unit || '';
    const isChoice = c.mode === 'choice';
    let st, input = '';
    let questionRect = { x: 30, y: 62, w: 580, h: 118 };

    function setupState() {
      st = {
        lives: c.lives || 3, wrong: 0, solved: false, win: false,
        reveal: false, enterAt: 0, finished: false, gain: 0, readAt: 0,
        msg: '', wrongChoices: new Set(),
      };
      input = '';
      g.setScore(0);
      g.hint(isChoice ? '读清题目，点出一张正确的答案卡片吧！' : '读清题目，输入答案后按 Enter 或点「提交」。');
    }

    function pushInput(ch) {
      if (st.reveal || st.finished) return;
      if (ch === '.') {
        if (input.includes('.')) return;
        if (!input) input = '0';
      } else if (input === '0') {
        input = ch;
        g.beep(520, 0.03);
        return;
      } else if (!/^[0-9]$/.test(ch)) {
        return;
      }
      if (input.length >= 8) return;
      input += ch;
      g.beep(520, 0.03);
    }

    function judge(ok) {
      if (st.reveal || st.finished) return;
      if (ok) {
        st.solved = true;
        st.gain = Math.max(25, 100 - st.wrong * 25);
        g.addScore(st.gain);
        if (K.setMood) K.setMood('cheer');
        if (typeof g.celebrate === 'function') g.celebrate({ text: '答对啦！⭐', combo: 1, light: true });
        else g.beep(880, 0.12, 'triangle');
        g.hint(`答对啦！答案：${c.answerText}，看看分步解析`);
        reveal(true);
      } else {
        st.wrong++;
        st.lives--;
        input = '';
        st.msg = c.hint && c.hintText ? `再想想：${c.hintText}` : '答案不对，再读一遍题目试试～';
        if (K.setMood) K.setMood('oops');
        g.beep(200, 0.16, 'sine');
        g.hint(st.msg);
        if (st.lives <= 0) reveal(false);
      }
    }

    function reveal(win) {
      st.reveal = true;
      st.win = !!win;
      st.enterAt = g.time;
      st.msg = win ? `答对啦！答案：${c.answerText}` : `正确答案：${c.answerText}`;
    }

    function finishNow() {
      if (!st.reveal || st.finished) return;
      st.finished = true;
      g.reportStats({ correct: st.win ? 1 : 0, total: 1, wrong: st.wrong });
      g.finish(st.win, st.win
        ? `答对啦！答案：${c.answerText}，得分 ${g.score}`
        : `正确答案是 ${c.answerText}，看看解析再试一次吧`);
    }

    function choose(i) {
      if (st.reveal || st.finished) return;
      if (!c.choices || i < 0 || i >= c.choices.length || st.wrongChoices.has(i)) return;
      const ok = String(c.choices[i]) === String(c.answerText);
      if (!ok) st.wrongChoices.add(i);
      judge(ok);
    }

    function submitInput() {
      if (st.reveal || st.finished) return;
      if (!input || input === '.' || !isFinite(Number(input))) {
        st.msg = '先输入一个数字，再点「提交」哦';
        g.beep(240, 0.08, 'triangle');
        return;
      }
      judge(Math.abs(Number(input) - Number(c.answer)) <= 0.001);
    }

    /* 点题目听读：语音关闭时自动打开，并把按钮状态同步到顶栏/侧栏 */
    function readQuestion() {
      if (!st || st.reveal || st.finished) return;
      if (!SM.Voice || !SM.Voice.supported) {
        g.hint('当前浏览器不支持语音朗读，换用 Edge / Chrome 就能听题啦');
        return;
      }
      if (!SM.Voice.isEnabled()) SM.Voice.setEnabled(true);
      st.readAt = g.time;
      const ok = SM.Voice.speak(c.text, { priority: 3, force: true, rate: 0.96 });
      if (!ok) g.hint('暂时无法朗读，请再点一次题目');
    }

    g.setup = setupState;

    g.onKeyDown = (k) => {
      if (!st) return;
      if (st.reveal) {
        if (k === 'enter' || k === 'space') finishNow();
        return;
      }
      if (st.solved || st.finished) return;
      if (isChoice) {
        if (/^[1-4]$/.test(k)) choose(Number(k) - 1);
        return;
      }
      if (/^[0-9]$/.test(k)) pushInput(k);
      else if (k === '.') pushInput('.');
      else if (k === 'back') input = input.slice(0, -1);
      else if (k === 'enter') submitInput();
    };

    g.onPointerDown = (x, y) => {
      if (!st) return;
      if (st.reveal) {
        if (rectHit(x, y, FINISH_BTN)) finishNow();
        return;
      }
      if (st.solved || st.finished) return;
      /* 点题目卡片任意位置都能听读 */
      if (rectHit(x, y, questionRect)) { readQuestion(); return; }
      if (isChoice) {
        for (let i = 0; i < 4; i++) {
          if (rectHit(x, y, optionRect(i))) { choose(i); return; }
        }
        return;
      }
      for (let i = 0; i < KEYPAD.length; i++) {
        if (rectHit(x, y, keyRect(i))) {
          const k = KEYPAD[i];
          if (k === 'back') input = input.slice(0, -1);
          else pushInput(k);
          return;
        }
      }
      if (rectHit(x, y, SUBMIT)) submitInput();
    };

    g.update = () => {
      if (st.reveal && !st.finished && g.time - st.enterAt >= (st.win ? WAIT_WIN : WAIT_LOSE)) finishNow();
    };

    g.render = (ctx) => {
      K.kidBg(ctx, grade - 1, g.time);
      K.kidTitle(ctx, '应用题小课堂', `${gradeName} · ${c.topic || '应用题'} · ♥ ${st.lives}`);

      /* 题目卡片：逐字拼音，点题目听读 */
      const qlen = Array.from(String(c.text || '')).length;
      let qSize = 20, pSize = 10;
      if (qlen > 42) { qSize = 18; pSize = 9; }
      let qlines = wrapPy(ctx, c.text, 524, qSize, pSize);
      if (qlines.length > 2) { qSize = 16; pSize = 8; qlines = wrapPy(ctx, c.text, 524, qSize, pSize); }
      if (qlines.length > 3) { qSize = 14; pSize = 7; qlines = wrapPy(ctx, c.text, 524, qSize, pSize); }
      if (qlines.length > 4) { qSize = 13; pSize = 6.5; qlines = wrapPy(ctx, c.text, 524, qSize, pSize); }
      const lh = pSize + qSize + 5;
      const cardH = clamp(64 + qlines.length * lh + 8, 118, 166);
      questionRect = { x: 30, y: 62, w: 580, h: cardH };
      K.kidCard(ctx, 30, 62, 580, cardH, '#ffffff', '#dbe7ff', 20);
      fillRound(ctx, 46, 74, 38, 38, 19, '#fff3bf', '#ffe066', 2);
      text(ctx, c.icon || '📝', 65, 93, 20, '#2b3f6b', 'center');
      const topic = c.topic || '应用题';
      const tw = clamp(30 + topic.length * 15, 76, 170);
      fillRound(ctx, 96, 78, tw, 26, 13, '#4dabf7');
      text(ctx, topic, 96 + tw / 2, 91, 13, '#ffffff', 'center', '800');
      fillRound(ctx, 512, 78, 82, 26, 13, '#e7f5ff', '#a5d8ff', 1);
      text(ctx, '🔊 读题', 553, 91, 12, '#1c7ed6', 'center', '800');
      const y0 = 126;
      qlines.forEach((tokens, i) => {
        const pyY = y0 + i * lh;
        const chY = pyY + pSize / 2 + 2 + qSize / 2;
        let x = 52;
        tokens.forEach((tok) => {
          const w = cellWidth(ctx, tok, qSize, pSize);
          if (tok.py) text(ctx, tok.py, x + w / 2, pyY, pSize, '#8a9bbb', 'center', '600');
          text(ctx, tok.ch, x + w / 2, chY, qSize, '#2b3f6b', 'center', '700');
          x += w;
        });
      });

      /* 状态 / 操作提示 */
      const reading = st.readAt && g.time - st.readAt < 2.6;
      const status = st.msg || (reading
        ? '🔊 正在读题…再点题目可以重听'
        : isChoice ? '点击答案卡片或按 1~4 · 点题目可听读' : '输入答案后按 Enter · 点题目可听读');
      text(ctx, status, W / 2, 238, 12.5, st.msg ? '#e8590c' : reading ? '#1c7ed6' : '#62779f', 'center', '600');

      if (isChoice) {
        for (let i = 0; i < 4; i++) {
          const r = optionRect(i);
          const v = c.choices && c.choices[i] != null ? String(c.choices[i]) : '';
          const bad = st.wrongChoices.has(i);
          const fs = v.length > 8 ? 16 : v.length > 6 ? 18 : 22;
          K.kidButton(ctx, r.x, r.y, r.w, r.h, v, bad ? '#adb5bd' : K.BRIGHT[i % K.BRIGHT.length], fs, !bad);
          ctx.fillStyle = 'rgba(255,255,255,.92)';
          ctx.beginPath(); ctx.arc(r.x + 22, r.y + 20, 12, 0, 7); ctx.fill();
          text(ctx, 'ABCD'[i], r.x + 22, r.y + 20, 12, bad ? '#868e96' : '#62779f', 'center', '800');
          if (bad) text(ctx, '✗', r.x + r.w - 18, r.y + 18, 16, '#e03131', 'center', '800');
        }
        K.mascot(ctx, W - 78, 438, null, 0.82);
        text(ctx, '先找已知条件，再想数量关系～', 40, 436, 13, '#5b7591', 'left', '600');
      } else {
        K.kidCard(ctx, FIELD.x, FIELD.y, FIELD.w, FIELD.h, '#ffffff', '#dbe7ff', 16);
        text(ctx, '答案', FIELD.x + 18, FIELD.y + 15, 11, '#8a9bbb', 'left', '700');
        const shown = input || '?';
        const vw = mw(ctx, shown, 26);
        text(ctx, shown, FIELD.x + 18, FIELD.y + 34, 26, input ? '#2b3f6b' : '#b9c6dc', 'left', '800');
        let cx = FIELD.x + 18 + vw + 5;
        if (unit) {
          const uw = mw(ctx, unit, 15, '700');
          text(ctx, unit, cx, FIELD.y + 37, 15, '#62779f', 'left', '700');
          cx += uw + 5;
        }
        if (Math.floor(g.time * 2) % 2 === 0) text(ctx, '▌', cx, FIELD.y + 33, 22, '#4dabf7', 'left', '800');
        K.kidButton(ctx, SUBMIT.x, SUBMIT.y, SUBMIT.w, SUBMIT.h, '提交 ✓', '#51cf66', 20);
        for (let i = 0; i < KEYPAD.length; i++) {
          const r = keyRect(i), k = KEYPAD[i];
          K.kidButton(ctx, r.x, r.y, r.w, r.h, k === 'back' ? '⌫' : k, k === 'back' ? '#adb5bd' : K.BRIGHT[(i + 2) % K.BRIGHT.length], 19);
        }
        K.mascot(ctx, W - 78, 416, null, 0.64);
      }

      /* 分步解析 */
      if (st.reveal) {
        ctx.fillStyle = 'rgba(30, 50, 90, .45)';
        ctx.fillRect(0, 0, W, H);
        K.kidCard(ctx, 34, 40, 572, 400, '#fffdf5', st.win ? '#8ce99a' : '#ffc9c9', 22);
        fillRound(ctx, 54, 58, 160, 30, 15, st.win ? '#51cf66' : '#ff6b6b');
        text(ctx, st.win ? '✅ 答对啦' : '💡 正确答案', 134, 73, 15, '#ffffff', 'center', '800');
        if (st.win && st.gain) text(ctx, `+${st.gain} 分`, W - 62, 73, 16, '#e8590c', 'right', '800');
        text(ctx, `答案：${c.answerText}`, 54, 112, 24, '#2b3f6b', 'left', '800');

        let y = 148;
        (c.steps || []).forEach((s, i) => {
          fillRound(ctx, 56, y - 10, 20, 20, 10, '#4dabf7');
          text(ctx, String(i + 1), 66, y, 12, '#ffffff', 'center', '800');
          const ls = wrap(ctx, s, 470, 17);
          ls.forEach((ln, j) => text(ctx, ln, 86, y + j * 23, 17, '#3a4f6e', 'left', '600'));
          y += Math.max(1, ls.length) * 23 + 8;
        });
        if (c.hint && c.hintText && y < 336) {
          const hs = wrap(ctx, `💡 ${c.hintText}`, 486, 13).slice(0, 2);
          hs.forEach((ln, j) => text(ctx, ln, 54, y + j * 18, 13, '#e8590c', 'left', '600'));
        }

        const wait = st.win ? WAIT_WIN : WAIT_LOSE;
        const left = Math.max(0, Math.ceil(wait - (g.time - st.enterAt)));
        text(ctx, `${left} 秒后自动结算，也可以点按钮`, W / 2, 364, 12, '#62779f', 'center', '600');
        K.kidButton(ctx, FINISH_BTN.x, FINISH_BTN.y, FINISH_BTN.w, FINISH_BTN.h,
          st.win ? '完成本题 →' : '结束本关', st.win ? '#51cf66' : '#4dabf7', 18);
      }
    };
  };
})();
