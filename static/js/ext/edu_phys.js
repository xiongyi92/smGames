/* 学科乐园·物理乐园：重力、弹力、摩擦、杠杆、滑轮、磁力、电路、光学 8 套互动实验引擎 */
(function () {
  const E = SM.Ext, K = SM.Kids, U = SM.Edu;
  const { W, H, clamp, randInt, choice, shuffle, rectHit, text, centerText, fillRound } = SM;

  function lab(g, c) { return { correct: 0, lives: c.lives || 5, combo: 0, t0: g.time, end: false }; }
  function judge(g, c, st, ok, msg) {
    if (st.end) return;
    K.feedback(g, ok, msg, ok ? st.combo + 1 : 0);
    if (ok) { st.correct++; st.combo++; g.addScore(15 + Math.min(st.combo, 5) * 3); }
    else { st.lives--; st.combo = 0; }
    if (st.correct >= (c.target || 8)) { st.end = true; g.finish(true, `物理实验全对！得分 ${g.score} ⭐`); }
    else if (st.lives <= 0) { st.end = true; g.finish(false, `完成 ${st.correct} 次实验，再试一次吧！`); }
  }
  function frame(ctx, title, st, c, g, idx = 0) {
    K.kidBg(ctx, c.bg ?? idx);
    K.kidTitle(ctx, title, `完成 ${st.correct}/${c.target || 8}   ♥ ${st.lives}${c.limit ? `   ⏱ ${Math.max(0, c.limit - (g.time - st.t0)).toFixed(0)}s` : ''}`);
  }
  function timer(g, c, st) {
    if (c.limit && !st.end && g.time - st.t0 >= c.limit) { st.end = true; g.finish(st.correct >= 3, `时间到！完成 ${st.correct} 次`); }
  }
  function btnHit(x, y, bx, by, bw, bh) { return rectHit(x, y, { x: bx, y: by, w: bw, h: bh }); }

  /* p-gravity: 重力抛物线投球 */
  E['p-gravity'] = (g, c) => {
    let st, power, tx, ball, flying, grav;
    function ask() { power = 4; tx = randInt(360, 540); ball = null; flying = false; grav = c.gravity || 520; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('调整力度，把小球投进篮筐！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || flying) return;
      if (btnHit(x, y, 70, 385, 120, 54)) { power = clamp(power - 1, 1, 10); g.beep(420, 0.04); }
      else if (btnHit(x, y, 205, 385, 120, 54)) { power = clamp(power + 1, 1, 10); g.beep(620, 0.04); }
      else if (btnHit(x, y, 420, 385, 150, 54)) {
        ball = { x: 95, y: 330, vx: power * 27, vy: -power * 15 }; flying = true; g.beep(700, 0.08);
      }
    };
    g.update = (dt) => {
      timer(g, c, st);
      if (!flying || !ball) return;
      ball.vy += grav * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      const zone = c.zone || 40;
      if (Math.abs(ball.x - tx) < zone && Math.abs(ball.y - 320) < 34) {
        flying = false; judge(g, c, st, true, '完美入筐！🏀'); if (!st.end) ask();
      } else if (ball.y > H + 20 || ball.x > W + 20) {
        flying = false; judge(g, c, st, false, '没进篮筐，调调力度～'); if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '重力投篮实验', st, c, g, 0);
      K.kidCard(ctx, 40, 82, W - 80, 284);
      fillRound(ctx, 40, 348, W - 80, 18, 8, '#b4f09a');
      fillRound(ctx, tx - 36, 310, 72, 14, 6, '#ff6b6b');
      fillRound(ctx, tx - 30, 324, 60, 40, 8, 'rgba(255,107,107,.25)', '#ff6b6b', 2);
      text(ctx, '🧺', tx, 332, 26);
      text(ctx, '🚀', 95, 330, 30);
      if (ball) { ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.arc(ball.x, ball.y, 12, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
      text(ctx, `力度 ${power}`, 145, 412, 18, '#2b3f6b', 'center', '800');
      K.kidButton(ctx, 70, 385, 120, 54, '− 减小', '#4dabf7', 17);
      K.kidButton(ctx, 205, 385, 120, 54, '+ 增大', '#ffa94d', 17);
      K.kidButton(ctx, 420, 385, 150, 54, '🏀 发射', '#51cf66', 18);
      K.progress(ctx, st.correct, c.target || 8, '#ff6b6b');
    };
  };

  /* p-bounce: 弹性高度实验 */
  E['p-bounce'] = (g, c) => {
    let st, elastic, targetElastic, zoneY, y, vy, running;
    function ask() {
      elastic = 1;
      targetElastic = randInt(1, 4);
      zoneY = [300, 240, 180, 120][targetElastic - 1];
      y = 100; vy = 0; running = false;
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('选择弹性大小，让小球弹进目标高度圆环！'); };
    g.onPointerDown = (x, y0) => {
      if (st.end || running) return;
      for (let i = 0; i < 4; i++) if (btnHit(x, y0, 60 + i * 132, 380, 118, 60)) { elastic = i + 1; g.beep(480 + i * 80, 0.05); return; }
      if (btnHit(x, y0, 250, 310, 140, 52)) { y = 100; vy = 0; running = true; g.beep(640, 0.06); }
    };
    g.update = (dt) => {
      timer(g, c, st);
      if (!running) return;
      vy += 620 * dt; y += vy * dt;
      if (y >= 340) {
        y = 340;
        vy = -vy * (0.42 + elastic * 0.13);
        if (Math.abs(vy) < 25) {
          running = false;
          judge(g, c, st, elastic === targetElastic, elastic === targetElastic ? '弹得刚刚好！' : '高度不对，换个弹性试试');
          if (!st.end) ask();
        }
      }
      if (running && Math.abs(y - zoneY) < (c.zone || 26) && vy < 0) {
        running = false;
        const ok = elastic === targetElastic;
        judge(g, c, st, ok, ok ? '弹进目标圈啦！' : '高度对了，但弹性等级选错啦');
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '弹力实验室', st, c, g, 1);
      K.kidCard(ctx, 40, 82, W - 80, 284);
      ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(320, zoneY, 110, 22, 0, 0, 7); ctx.stroke();
      text(ctx, '🎯 目标高度', 320, zoneY - 34, 15, '#ff6b6b', 'center', '800');
      fillRound(ctx, 120, 340, 400, 14, 7, '#b4f09a');
      ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.arc(320, y, 14, 0, 7); ctx.fill();
      K.kidButton(ctx, 250, 310, 140, 52, '⬇ 释放', '#51cf66', 18);
      for (let i = 0; i < 4; i++) K.kidButton(ctx, 60 + i * 132, 380, 118, 60, `弹性 ${i + 1}`, i + 1 === elastic ? '#ff922b' : '#4dabf7', 17);
      K.progress(ctx, st.correct, c.target || 8, '#ffa94d');
    };
  };

  /* p-friction: 摩擦力滑行 */
  E['p-friction'] = (g, c) => {
    let st, mat, push, x, vx, moving, targetX;
    function ask() { mat = randInt(0, 3); push = 3; x = 90; vx = 0; moving = false; targetX = randInt(320, 520); }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('选择地面材质和推力，让木块停在目标区！'); };
    g.onPointerDown = (x0, y0) => {
      if (st.end || moving) return;
      if (btnHit(x0, y0, 70, 385, 120, 54)) { push = clamp(push - 1, 1, 6); g.beep(420, 0.04); }
      else if (btnHit(x0, y0, 205, 385, 120, 54)) { push = clamp(push + 1, 1, 6); g.beep(620, 0.04); }
      else if (btnHit(x0, y0, 420, 385, 150, 54)) { x = 90; vx = push * 85; moving = true; g.beep(680, 0.06); }
    };
    g.update = (dt) => {
      timer(g, c, st);
      if (!moving) return;
      const mu = U.PHYS_MATERIALS[mat][1];
      vx = Math.max(0, vx - mu * 900 * dt); x += vx * dt;
      if (vx <= 0.5) {
        moving = false;
        const ok = Math.abs(x - targetX) < (c.zone || 42);
        judge(g, c, st, ok, ok ? '停得真准！' : `差一点，停在 ${Math.round(x)} 了`);
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '摩擦力滑行赛', st, c, g, 4);
      K.kidCard(ctx, 40, 82, W - 80, 284);
      const m = U.PHYS_MATERIALS[mat];
      fillRound(ctx, 50, 320, W - 100, 30, 10, ['#dff3ff', '#f3e0c8', '#ffdfe8', '#ffe9c9'][mat]);
      fillRound(ctx, targetX - 32, 290, 64, 60, 10, 'rgba(81,207,102,.25)', '#51cf66', 3);
      text(ctx, '🏁', targetX, 320, 28);
      fillRound(ctx, x, 286, 42, 34, 8, '#a0522d', '#6b3b1e', 2);
      text(ctx, `${m[2]} ${m[0]} · 摩擦 ${m[1]}`, 320, 120, 18, '#2b3f6b', 'center', '800');
      text(ctx, `推力 ${push}`, 145, 412, 18, '#2b3f6b', 'center', '800');
      K.kidButton(ctx, 70, 385, 120, 54, '− 减小', '#4dabf7', 17);
      K.kidButton(ctx, 205, 385, 120, 54, '+ 增大', '#ffa94d', 17);
      K.kidButton(ctx, 420, 385, 150, 54, '🛷 推出', '#51cf66', 18);
      K.progress(ctx, st.correct, c.target || 8, '#20c997');
    };
  };

  /* p-lever: 杠杆平衡 */
  E['p-lever'] = (g, c) => {
    let st, left, right, ld, rd;
    function ask() { left = randInt(1, 3); right = randInt(1, 3); ld = randInt(1, 3); rd = randInt(1, 3); }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('调整砝码数量，让左右两边力矩相等！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      const rows = [[90, 200, 385, 110], [220, 330, 385, 110], [350, 460, 385, 110], [480, 590, 385, 110]];
      for (let i = 0; i < 4; i++) {
        const [x1, x2, y1, y2] = rows[i];
        if (btnHit(x, y, x1, y1, x2 - x1, y2 - y1)) {
          if (i === 0) left = clamp(left - 1, 0, 6);
          else if (i === 1) left = clamp(left + 1, 0, 6);
          else if (i === 2) right = clamp(right - 1, 0, 6);
          else right = clamp(right + 1, 0, 6);
          g.beep(540, 0.04); return;
        }
      }
      if (btnHit(x, y, 250, 310, 140, 52)) {
        const ok = left * ld === right * rd && left > 0;
        judge(g, c, st, ok, ok ? '天平平衡啦！⚖️' : `左边 ${left * ld}，右边 ${right * rd}，还不平衡`);
        if (!st.end) ask();
      }
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '杠杆平衡实验', st, c, g, 5);
      K.kidCard(ctx, 40, 82, W - 80, 284);
      const tilt = clamp((right * rd - left * ld) * 6, -24, 24);
      ctx.save(); ctx.translate(320, 210); ctx.rotate(tilt * Math.PI / 180);
      fillRound(ctx, -220, -8, 440, 16, 8, '#4dabf7');
      text(ctx, '⚖️', 0, -34, 34); ctx.restore();
      text(ctx, `左臂 ${ld} 格 × ${left} 个 = ${left * ld}`, 175, 130, 16, '#2b3f6b', 'center', '800');
      text(ctx, `右臂 ${rd} 格 × ${right} 个 = ${right * rd}`, 465, 130, 16, '#2b3f6b', 'center', '800');
      K.kidButton(ctx, 250, 310, 140, 52, '✅ 检测平衡', '#51cf66', 17);
      K.kidButton(ctx, 90, 385, 110, 54, '左 −', '#ff6b6b', 18);
      K.kidButton(ctx, 220, 385, 110, 54, '左 +', '#ffa94d', 18);
      K.kidButton(ctx, 350, 385, 110, 54, '右 −', '#ff6b6b', 18);
      K.kidButton(ctx, 480, 385, 110, 54, '右 +', '#ffa94d', 18);
      K.progress(ctx, st.correct, c.target || 8, '#b197fc');
    };
  };

  /* p-pulley: 滑轮省力 */
  E['p-pulley'] = (g, c) => {
    const SETUPS = [['定滑轮', '不省力，只改变方向', 1, '🔧'], ['动滑轮', '省一半力', 2, '⚙️'], ['滑轮组', '省四分之三力', 4, '🛠️']];
    let st, weight, need, picks;
    function ask() { weight = randInt(4, 16) * 2; need = Math.ceil(weight / choice([1, 2, 4])); picks = []; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('选出能省力的滑轮组合，吊起重物！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (let i = 0; i < 3; i++) {
        if (btnHit(x, y, 60 + i * 180, 260, 165, 92)) {
          const ok = SETUPS[i][2] >= Math.ceil(weight / 5);
          judge(g, c, st, ok, ok ? `${SETUPS[i][0]}吊起来了！` : '省力不够，换更强的滑轮组');
          if (!st.end) ask();
          return;
        }
      }
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '滑轮起吊机', st, c, g, 3);
      K.kidCard(ctx, 60, 88, W - 120, 120);
      text(ctx, `🪨 重物 ${weight} 千克`, W / 2, 126, 26, '#2b3f6b', 'center', '800');
      text(ctx, '提示：重物越重，需要越省力的滑轮组合', W / 2, 172, 15, '#62779f', 'center', '600');
      SETUPS.forEach((s, i) => K.kidButton(ctx, 60 + i * 180, 260, 165, 92, `${s[3]}\n${s[0]}`, K.BRIGHT[i], 18));
      SETUPS.forEach((s, i) => text(ctx, s[1], 142 + i * 180, 372, 12, '#5b7098', 'center', '600'));
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* p-magnet: 磁力分拣 */
  E['p-magnet'] = (g, c) => {
    let st, items, mx, my, got;
    function ask() {
      const iron = [['⚙️', '齿轮', true], ['🔩', '螺丝', true], ['🥫', '铁罐', true], ['🔑', '钥匙', true]];
      const non = [['🪵', '木头', false], ['🍎', '苹果', false], ['🧸', '玩具', false], ['🪨', '石头', false]];
      items = shuffle([choice(iron), choice(iron), choice(non), choice(non), choice(non)])
        .map((it, i) => ({ ...it, x: 120 + (i % 3) * 170, y: 145 + Math.floor(i / 3) * 100, taken: false }));
      mx = 320; my = 260; got = 0;
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('移动磁铁吸起铁制品，避开木头和食物！'); };
    g.onPointerMove = (x, y) => { if (!st.end) { mx = clamp(x, 30, W - 30); my = clamp(y, 80, 400); } };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (const it of items) {
        if (it.taken || Math.hypot(x - it.x, y - it.y) > 44) continue;
        if (it.iron) { it.taken = true; got++; g.beep(780, 0.07, 'triangle'); if (got >= 2) { judge(g, c, st, true, '铁制品分拣完成！🧲'); if (!st.end) ask(); } }
        else judge(g, c, st, false, `${it[1]}不是铁做的哦～`);
        return;
      }
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '磁力分拣站', st, c, g, 5);
      K.kidCard(ctx, 40, 82, W - 80, 300);
      text(ctx, `已吸起铁制品 ${got}/2`, 320, 108, 16, '#2b3f6b', 'center', '800');
      items.forEach(it => { if (!it.taken) text(ctx, it[0], it.x, it.y, 40); });
      text(ctx, '🧲', mx, my, 42);
      K.progress(ctx, st.correct, c.target || 8, '#f06595');
    };
  };

  /* p-circuit: 电路连通 */
  E['p-circuit'] = (g, c) => {
    let st, rots, target;
    function ask() { rots = [randInt(0, 3), randInt(0, 3), randInt(0, 3), randInt(0, 3)]; target = [0, 1, 2, 3]; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('点击开关/导线旋转到正确方向，点亮小灯泡！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      for (let i = 0; i < 4; i++) if (btnHit(x, y, 70 + i * 130, 260, 115, 92)) { rots[i] = (rots[i] + 1) % 4; g.beep(520 + i * 50, 0.04); return; }
      if (btnHit(x, y, 240, 380, 160, 54)) {
        const ok = rots.every((v, i) => v === target[i]);
        judge(g, c, st, ok, ok ? '电路通了，灯泡亮啦！💡' : '还有元件方向不对，再转转看');
        if (!st.end) ask();
      }
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '小小电路师', st, c, g, 2);
      K.kidCard(ctx, 50, 88, W - 100, 270);
      text(ctx, '🔋', 60, 190, 44);
      for (let i = 0; i < 4; i++) {
        const bx = 70 + i * 130;
        K.kidButton(ctx, bx, 260, 115, 92, ['─', '│', '┌', '┘'][rots[i]], rots[i] === target[i] ? '#51cf66' : K.BRIGHT[i], 34);
      }
      text(ctx, '💡', 570, 190, 44);
      K.kidButton(ctx, 240, 380, 160, 54, '⚡ 通电检测', '#ffd43b', 18);
      K.progress(ctx, st.correct, c.target || 8, '#ffd43b');
    };
  };

  /* p-optics: 光的反射 */
  E['p-optics'] = (g, c) => {
    let st, m1, m2, goal;
    function ask() { m1 = randInt(0, 3); m2 = randInt(0, 3); goal = randInt(0, 3); }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('旋转两面镜子，把光线反射到目标星星！'); };
    g.onPointerDown = (x, y) => {
      if (st.end) return;
      if (btnHit(x, y, 60, 370, 220, 58)) { m1 = (m1 + 1) % 4; g.beep(560, 0.04); }
      else if (btnHit(x, y, 360, 370, 220, 58)) { m2 = (m2 + 1) % 4; g.beep(660, 0.04); }
      else if (btnHit(x, y, 250, 300, 140, 52)) {
        const ok = m1 === goal && m2 === goal;
        judge(g, c, st, ok, ok ? '光线准确命中目标！✨' : '光线偏了，再调整镜子角度');
        if (!st.end) ask();
      }
    };
    g.update = () => timer(g, c, st);
    g.render = (ctx) => {
      frame(ctx, '镜子光路实验', st, c, g, 2);
      K.kidCard(ctx, 40, 82, W - 80, 280);
      ctx.strokeStyle = m1 === goal && m2 === goal ? '#51cf66' : '#ffd43b';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(60, 190); ctx.lineTo(220, 190); ctx.lineTo(320, 120 + m1 * 30); ctx.lineTo(430, 190); ctx.lineTo(540, 190); ctx.stroke();
      text(ctx, '🔦', 48, 190, 34);
      text(ctx, '🪞', 220, 190, 34); text(ctx, '🪞', 430, 190, 34);
      text(ctx, '⭐', 570, 190, 40);
      text(ctx, `目标角度：${goal + 1} 号`, 320, 108, 15, '#2b3f6b', 'center', '800');
      K.kidButton(ctx, 60, 370, 220, 58, `🪞 镜子一：${m1 + 1} 号`, '#4dabf7', 17);
      K.kidButton(ctx, 360, 370, 220, 58, `🪞 镜子二：${m2 + 1} 号`, '#b197fc', 17);
      K.kidButton(ctx, 250, 300, 140, 52, '✨ 发射光线', '#ffd43b', 17);
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };
})();
