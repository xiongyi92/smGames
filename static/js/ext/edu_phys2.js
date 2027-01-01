/* 学科乐园·物理乐园（进阶 17 套互动实验）：
 * 经典力学：单摆计时器 / 弹簧测力计 / 速度与路程 / 能量转化站 / 卫星轨道
 * 流体与压强：浮力实验室 / 压强实验室
 * 电路：串并联电路 / 欧姆定律 / 导体与绝缘体
 * 磁学：磁极与指南针 / 电磁感应
 * 光学：凸透镜成像 / 光的折射 / 影子与小孔成像
 * 声学：声音实验室   热学：热传递实验室
 */
(function () {
  const E = SM.Ext, K = SM.Kids, U = SM.Edu;
  const { W, H, clamp, randInt, choice, shuffle, rectHit, text, fillRound } = SM;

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
  function hit(x, y, bx, by, bw, bh) { return rectHit(x, y, { x: bx, y: by, w: bw, h: bh }); }
  /* 通用「− 值 +」步进按钮 + 主按钮，返回 'dec' | 'inc' | 'go' | '' */
  function stepper(x, y, decLabel, incLabel, goLabel, goColor) {
    if (hit(x, y, 70, 388, 120, 50)) return 'dec';
    if (hit(x, y, 205, 388, 120, 50)) return 'inc';
    if (hit(x, y, 400, 388, 170, 50)) return 'go';
    return '';
  }
  function stepperRender(ctx, decLabel, incLabel, goLabel, goColor) {
    K.kidButton(ctx, 70, 388, 120, 50, decLabel, '#4dabf7', 17);
    K.kidButton(ctx, 205, 388, 120, 50, incLabel, '#ffa94d', 17);
    K.kidButton(ctx, 400, 388, 170, 50, goLabel, goColor || '#51cf66', 17);
  }

  /* ===== 经典力学 ===== */

  /* p-pendulum: 单摆周期与摆长 */
  E['p-pendulum'] = (g, c) => {
    const PERIODS = [0.8, 1.2, 1.6, 2.0, 2.4, 2.8];
    let st, len, target, swinging, t0;
    function ask() { len = randInt(1, 6); target = randInt(1, 6); swinging = false; t0 = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('调节摆长，让单摆的周期刚好等于目标秒数！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || swinging) return;
      const a = stepper(x, y, '摆长 −', '摆长 +', '⏱ 放开摆动');
      if (a === 'dec') { len = clamp(len - 1, 1, 6); g.beep(420, 0.04); }
      else if (a === 'inc') { len = clamp(len + 1, 1, 6); g.beep(620, 0.04); }
      else if (a === 'go') { swinging = true; t0 = g.time; g.beep(700, 0.06); }
    };
    g.update = () => {
      timer(g, c, st);
      if (swinging && g.time - t0 > 1.9) {
        swinging = false;
        const ok = len === target;
        judge(g, c, st, ok, ok ? `周期正好 ${PERIODS[target - 1].toFixed(1)} 秒！` : `摆长${len < target ? '太短' : '太长'}了，周期不是 ${PERIODS[target - 1].toFixed(1)} 秒`);
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '单摆计时器', st, c, g, 1);
      K.kidCard(ctx, 40, 82, W - 80, 290);
      const px = 320, py = 152, L = 48 + len * 24;
      const ang = swinging ? Math.cos((g.time - t0) * Math.PI * 2 / PERIODS[len - 1]) * 0.55 : 0.38;
      const bx = px + Math.sin(ang) * L, by = py + Math.cos(ang) * L;
      fillRound(ctx, px - 64, py - 14, 128, 12, 6, '#8fa3c8');
      ctx.strokeStyle = '#4dabf7'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(bx, by); ctx.stroke();
      ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.arc(bx, by, 16, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, `🎯 目标周期 ${PERIODS[target - 1].toFixed(1)} 秒`, 320, 106, 17, '#ff6b6b', 'center', '800');
      text(ctx, `当前摆长 ${len} 档 · 周期约 ${PERIODS[len - 1].toFixed(1)} 秒`, 320, 346, 16, '#2b3f6b', 'center', '800');
      stepperRender(ctx, '摆长 −', '摆长 +', '⏱ 放开摆动', '#51cf66');
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* p-spring: 弹簧测力计（胡克定律） */
  E['p-spring'] = (g, c) => {
    let st, n, target, measuring, t0;
    function ask() { n = 0; target = randInt(1, 5); measuring = false; t0 = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('挂上砝码，让弹簧指针指到目标刻度！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || measuring) return;
      const a = stepper(x, y, '砝码 −', '砝码 +', '📏 测量刻度');
      if (a === 'dec') { n = clamp(n - 1, 0, 6); g.beep(420, 0.04); }
      else if (a === 'inc') { n = clamp(n + 1, 0, 6); g.beep(620, 0.04); }
      else if (a === 'go') { measuring = true; t0 = g.time; g.beep(680, 0.06); }
    };
    g.update = () => {
      timer(g, c, st);
      if (measuring && g.time - t0 > 0.6) {
        measuring = false;
        const ok = n === target;
        judge(g, c, st, ok, ok ? `指针正好指向第 ${target} 格！` : `现在是第 ${n} 格，目标是第 ${target} 格`);
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '弹簧测力计', st, c, g, 2);
      K.kidCard(ctx, 40, 82, W - 80, 290);
      const ext = n * 16, top = 104, springEnd = 128 + ext;
      fillRound(ctx, 120, top - 8, 150, 10, 5, '#8fa3c8');
      ctx.strokeStyle = '#b197fc'; ctx.lineWidth = 4; ctx.beginPath();
      for (let i = 0; i <= 16; i++) {
        const yy = 132 + (ext + 10) * i / 16;
        const xx = 195 + (i % 2 ? 16 : -16);
        if (i === 0) ctx.moveTo(195, yy); else ctx.lineTo(xx, yy);
      }
      ctx.stroke();
      fillRound(ctx, 170, springEnd + 14, 50, 16, 6, '#adb5bd');
      if (n > 0) {
        for (let i = 0; i < n; i++) fillRound(ctx, 162, springEnd + 36 + i * 20, 66, 17, 6, '#ffa94d', '#e8590c', 2);
        text(ctx, `${n} 个砝码`, 195, springEnd + 44 + n * 20, 13, '#2b3f6b', 'center', '700');
      }
      // 刻度尺
      fillRound(ctx, 470, 100, 16, 240, 6, '#e7f5ff', '#4dabf7', 2);
      for (let i = 0; i <= 6; i++) {
        const yy = 128 + i * 16;
        ctx.strokeStyle = '#4dabf7'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(470, yy); ctx.lineTo(458, yy); ctx.stroke();
        text(ctx, String(i), 446, yy, 12, '#2b3f6b', 'center', '700');
      }
      ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(486, 128 + target * 16); ctx.lineTo(548, 128 + target * 16); ctx.stroke();
      text(ctx, `目标 ${target} 格`, 520, 92, 15, '#ff6b6b', 'center', '800');
      text(ctx, `当前 ${n} 格`, 320, 348, 16, '#2b3f6b', 'center', '800');
      stepperRender(ctx, '砝码 −', '砝码 +', '📏 测量刻度', '#51cf66');
      K.progress(ctx, st.correct, c.target || 8, '#b197fc');
    };
  };

  /* p-motion: 速度 = 路程 ÷ 时间 */
  E['p-motion'] = (g, c) => {
    let st, v, t, dist, opts, chosen, running, x, elapsed;
    function ask() {
      t = randInt(2, 5); v = randInt(2, 4); dist = v * t;
      opts = shuffle([v - 1, v, v + 1]); chosen = 0; running = false; x = 0; elapsed = 0;
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('路程 ÷ 时间 = 速度，选出刚好准时到达的速度！'); };
    g.onPointerDown = (x0, y0) => {
      if (st.end || running) return;
      for (let i = 0; i < 3; i++) if (hit(x0, y0, 60 + i * 180, 360, 165, 56)) { chosen = opts[i]; running = true; x = 0; elapsed = 0; g.beep(600, 0.05); return; }
    };
    g.update = (dt) => {
      timer(g, c, st);
      if (!running) return;
      elapsed += dt; x = chosen * elapsed;
      if (chosen > v && x >= dist) {
        running = false;
        judge(g, c, st, false, '太快了，提前冲过了终点');
        if (!st.end) ask();
      } else if (elapsed >= t) {
        running = false;
        const ok = chosen === v;
        judge(g, c, st, ok, ok ? `刚好 ${t} 秒到达终点！` : '太慢了，时间到还没到终点');
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '速度与路程', st, c, g, 3);
      K.kidCard(ctx, 40, 82, W - 80, 262);
      text(ctx, `🏁 路程 ${dist} 格 · 限时 ${t} 秒 · 该选多快？`, 320, 112, 17, '#2b3f6b', 'center', '800');
      fillRound(ctx, 70, 250, 500, 16, 8, '#d3f9d8', '#8ce99a', 2);
      const endX = 70 + 500;
      text(ctx, '🏁', endX - 8, 238, 30);
      const px = 80 + clamp(x / dist, 0, 1) * (500 - 40);
      text(ctx, '🚗', px, 232, 32);
      text(ctx, `已走 ${Math.min(x, dist).toFixed(1)} 格 · 用时 ${Math.min(elapsed, t).toFixed(1)} 秒`, 320, 300, 14, '#62779f', 'center', '700');
      fillRound(ctx, 80, 322, 480, 10, 5, '#e7f5ff', '#4dabf7', 1);
      fillRound(ctx, 80, 322, clamp(elapsed / t, 0, 1) * 480, 10, 5, '#ffa94d');
      opts.forEach((o, i) => K.kidButton(ctx, 60 + i * 180, 360, 165, 56, `${o} 格/秒`, chosen === o && running ? '#ff922b' : K.BRIGHT[i], 18));
      K.progress(ctx, st.correct, c.target || 8, '#51cf66');
    };
  };

  /* p-energy: 动能与势能转化（能量守恒） */
  E['p-energy'] = (g, c) => {
    let st, h, target, running, t;
    function ask() { h = 1; target = randInt(1, 5); running = false; t = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('能量守恒：小球能冲上多高，由出发高度决定！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || running) return;
      const a = stepper(x, y, '高度 −', '高度 +', '🎢 释放小球');
      if (a === 'dec') { h = clamp(h - 1, 1, 5); g.beep(420, 0.04); }
      else if (a === 'inc') { h = clamp(h + 1, 1, 5); g.beep(620, 0.04); }
      else if (a === 'go') { running = true; t = 0; g.beep(700, 0.06); }
    };
    g.update = (dt) => {
      timer(g, c, st);
      if (!running) return;
      t += dt;
      if (t > 1.5) {
        running = false;
        const ok = h === target;
        judge(g, c, st, ok, ok ? '小球刚好冲上目标平台！' : h < target ? '能量不够，没冲上平台' : '能量太多，冲过平台啦');
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '能量转化站', st, c, g, 4);
      K.kidCard(ctx, 40, 82, W - 80, 290);
      const base = 320, lv = (n) => base - n * 34;
      // 左斜坡（出发）与右斜坡（冲上）
      ctx.fillStyle = '#b4f09a';
      ctx.beginPath(); ctx.moveTo(80, base + 12); ctx.lineTo(80, lv(5)); ctx.lineTo(300, base + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#a5d8ff';
      ctx.beginPath(); ctx.moveTo(300, base + 12); ctx.lineTo(520, lv(5)); ctx.lineTo(520, base + 12); ctx.closePath(); ctx.fill();
      // 目标平台
      fillRound(ctx, 470, lv(target) - 8, 96, 12, 5, '#ffd43b', '#f59f00', 2);
      text(ctx, '🎯', 560, lv(target) - 26, 22);
      text(ctx, `目标高度 ${target} 档`, 500, lv(target) - 34, 13, '#e8590c', 'center', '800');
      // 小球位置
      let bx = 80, by = lv(h);
      if (running) {
        if (t < 0.6) { const k = t / 0.6; bx = 80 + k * 220; by = lv(h) + k * (base - lv(h)); }
        else { const k = Math.min(1, (t - 0.6) / 0.8); bx = 300 + k * 220; by = base - k * (base - lv(h)); }
      }
      ctx.fillStyle = '#ff922b'; ctx.beginPath(); ctx.arc(bx, by - 14, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
      text(ctx, `出发高度 ${h} 档`, 320, 350, 16, '#2b3f6b', 'center', '800');
      stepperRender(ctx, '高度 −', '高度 +', '🎢 释放小球', '#51cf66');
      K.progress(ctx, st.correct, c.target || 8, '#20c997');
    };
  };

  /* p-orbit: 卫星轨道与宇宙速度 */
  E['p-orbit'] = (g, c) => {
    let st, speed, target, launched, t;
    function ask() { speed = 3; target = randInt(1, 5); launched = false; t = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('速度太快会飞走，太慢会掉下来，调到刚好绕地球转！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || launched) return;
      const a = stepper(x, y, '速度 −', '速度 +', '🛰️ 发射卫星');
      if (a === 'dec') { speed = clamp(speed - 1, 1, 5); g.beep(420, 0.04); }
      else if (a === 'inc') { speed = clamp(speed + 1, 1, 5); g.beep(620, 0.04); }
      else if (a === 'go') { launched = true; t = 0; g.beep(720, 0.07); }
    };
    g.update = (dt) => {
      timer(g, c, st);
      if (!launched) return;
      t += dt;
      if (t > 1.6) {
        launched = false;
        const ok = speed === target;
        judge(g, c, st, ok, ok ? '卫星进入稳定圆轨道！' : speed < target ? '速度太慢，卫星掉回地面了' : '速度太快，卫星飞离地球了');
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '卫星轨道', st, c, g, 0);
      K.kidCard(ctx, 40, 82, W - 80, 290);
      const ex = 320, ey = 218, R = 58 + target * 24;
      ctx.strokeStyle = '#b197fc'; ctx.lineWidth = 3; ctx.setLineDash([8, 7]);
      ctx.beginPath(); ctx.ellipse(ex, ey, R, R * 0.62, 0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, `🎯 目标轨道 ${target} 档`, ex, ey - R * 0.62 - 20, 15, '#7048e8', 'center', '800');
      text(ctx, '🌍', ex, ey, 62);
      let sx = ex, sy = ey - R * 0.62 - 8;
      if (launched) {
        const k = Math.min(1, t / 1.4);
        if (speed === target) {
          const a = t * 2.4; sx = ex + Math.cos(a) * R; sy = ey + Math.sin(a) * R * 0.62;
        } else if (speed < target) {
          const rr = R - k * (R - 34); const a = t * 2.4; sx = ex + Math.cos(a) * rr; sy = ey + Math.sin(a) * rr * 0.62;
        } else {
          const rr = R + k * 190; const a = 1.2; sx = ex + Math.cos(a) * rr; sy = ey - Math.sin(a) * rr * 0.62;
        }
      }
      text(ctx, '🛰️', sx, sy, 30);
      text(ctx, `发射速度 ${speed} 档`, 320, 350, 16, '#2b3f6b', 'center', '800');
      stepperRender(ctx, '速度 −', '速度 +', '🛰️ 发射卫星', '#51cf66');
      K.progress(ctx, st.correct, c.target || 8, '#7048e8');
    };
  };

  /* ===== 流体与压强 ===== */

  /* p-buoyancy: 浮力与浮沉条件 */
  E['p-buoyancy'] = (g, c) => {
    const OBJECTS = [
      ['🪵', '木块', 0.6], ['🍎', '苹果', 0.8], ['🧊', '冰块', 0.9], ['🧴', '塑料瓶', 0.9],
      ['🥚', '鸡蛋', 1.05], ['🪨', '石块', 2.5], ['🔩', '铁钉', 7.8], ['🥄', '铁勺', 7.8],
    ];
    const LIQUIDS = [['💧', '水', 1.0, '#a5d8ff'], ['🫒', '食用油', 0.92, '#ffe066'], ['🧂', '盐水', 1.2, '#b2f2bb'], ['🍯', '蜂蜜', 1.4, '#ffd8a8']];
    let st, obj, liquids, task, picked, result;
    function ask() {
      obj = choice(OBJECTS);
      liquids = shuffle(LIQUIDS.slice()).slice(0, 4);
      task = obj[2] < 1.4 ? '浮' : '沉';
      picked = -1; result = null;
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('液体密度大于物体密度，物体就会浮起来！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || result !== null) return;
      for (let i = 0; i < 4; i++) {
        if (hit(x, y, 60 + (i % 2) * 270, 300 + Math.floor(i / 2) * 62, 250, 52)) {
          picked = i;
          const floats = liquids[i][2] > obj[2];
          const ok = task === '浮' ? floats : !floats;
          result = ok;
          judge(g, c, st, ok, ok ? `${obj[1]}在${liquids[i][1]}里${floats ? '浮起来' : '沉下去'}了，答对啦！` : `${obj[1]}密度 ${obj[2]}，${liquids[i][1]}密度 ${liquids[i][2]}，应该${floats ? '浮' : '沉'}哦`);
          return;
        }
      }
    };
    g.update = () => {
      timer(g, c, st);
      if (result !== null && !st.end) { result = null; ask(); }
    };
    g.render = (ctx) => {
      frame(ctx, '浮力实验室', st, c, g, 1);
      K.kidCard(ctx, 40, 82, W - 80, 200);
      text(ctx, `任务：让 ${obj[0]} ${obj[1]}（密度 ${obj[2]}）${task === '浮' ? '浮起来' : '沉下去'}`, 320, 108, 17, '#2b3f6b', 'center', '800');
      // 烧杯
      fillRound(ctx, 220, 130, 200, 130, 14, 'rgba(255,255,255,.7)', '#4dabf7', 3);
      const liq = picked >= 0 ? liquids[picked] : null;
      if (liq) fillRound(ctx, 226, 160, 188, 94, 10, liq[3]);
      text(ctx, '🧪', 320, 200, 46);
      text(ctx, liq ? `${liq[0]} ${liq[1]}（密度 ${liq[2]}）` : '选一种液体倒进烧杯', 320, 272, 14, '#62779f', 'center', '700');
      liquids.forEach((l, i) => K.kidButton(ctx, 60 + (i % 2) * 270, 300 + Math.floor(i / 2) * 62, 250, 52, `${l[0]} ${l[1]}（${l[2]}）`, K.BRIGHT[i], 16));
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* p-pressure: 压强 = 压力 ÷ 受力面积 */
  E['p-pressure'] = (g, c) => {
    const AREAS = [['小', 1], ['中', 2], ['大', 4]];
    let st, force, areaIdx, target, measuring, t0;
    function ask() {
      const f = choice([2, 4, 6, 8]), a = choice([1, 2]);
      target = f / a; force = 4; areaIdx = 1; measuring = false; t0 = 0;
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('压强 = 压力 ÷ 受力面积，调出让压强等于目标值！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || measuring) return;
      if (hit(x, y, 70, 388, 120, 50)) { force = clamp(force - 2, 2, 8); g.beep(420, 0.04); return; }
      if (hit(x, y, 205, 388, 120, 50)) { force = clamp(force + 2, 2, 8); g.beep(620, 0.04); return; }
      if (hit(x, y, 400, 388, 170, 50)) { measuring = true; t0 = g.time; g.beep(680, 0.06); return; }
      for (let i = 0; i < 3; i++) if (hit(x, y, 110 + i * 145, 300, 130, 54)) { areaIdx = i; g.beep(520 + i * 60, 0.04); return; }
    };
    g.update = () => {
      timer(g, c, st);
      if (measuring && g.time - t0 > 0.5) {
        measuring = false;
        const val = force / AREAS[areaIdx][1];
        const ok = Math.abs(val - target) < 0.001;
        judge(g, c, st, ok, ok ? `压强正好是 ${target}！` : `当前压强 ${val}，目标是 ${target}`);
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '压强实验室', st, c, g, 2);
      K.kidCard(ctx, 40, 82, W - 80, 200);
      text(ctx, `🎯 目标压强 ${target}`, 320, 110, 17, '#ff6b6b', 'center', '800');
      fillRound(ctx, 150, 236, 340, 14, 7, '#d3f9d8', '#8ce99a', 2);
      // 受力面积：钉子/垫板
      const aw = 40 + AREAS[areaIdx][1] * 26;
      fillRound(ctx, 320 - aw / 2, 224, aw, 12, 5, '#ffa94d', '#e8590c', 2);
      fillRound(ctx, 250, 176, 140, 48, 10, '#ff6b6b', '#c92a2a', 2);
      text(ctx, `压力 ${force} N`, 320, 200, 16, '#fff', 'center', '800');
      text(ctx, `受力面积 ${AREAS[areaIdx][0]}（${AREAS[areaIdx][1]}）`, 320, 264, 14, '#62779f', 'center', '700');
      text(ctx, `当前压强 = ${force} ÷ ${AREAS[areaIdx][1]} = ${force / AREAS[areaIdx][1]}`, 320, 344, 15, '#2b3f6b', 'center', '800');
      for (let i = 0; i < 3; i++) K.kidButton(ctx, 110 + i * 145, 300, 130, 54, `面积${AREAS[i][0]}`, areaIdx === i ? '#ff922b' : K.BRIGHT[i], 17);
      K.kidButton(ctx, 70, 388, 120, 50, '压力 −', '#4dabf7', 17);
      K.kidButton(ctx, 205, 388, 120, 50, '压力 +', '#ffa94d', 17);
      K.kidButton(ctx, 400, 388, 170, 50, '📏 测量压强', '#51cf66', 17);
      K.progress(ctx, st.correct, c.target || 8, '#ffa94d');
    };
  };

  /* ===== 电路 ===== */

  /* p-series: 串联与并联电阻 */
  E['p-series'] = (g, c) => {
    const PAIRS = [[6, 3], [4, 4], [6, 6], [8, 8], [12, 4], [6, 12], [2, 2], [10, 10], [12, 6], [4, 12]];
    let st, r1, r2, targetMode, target, mode, measuring, t0;
    function ask() {
      const p = choice(PAIRS); r1 = p[0]; r2 = p[1];
      targetMode = choice(['series', 'parallel']);
      target = targetMode === 'series' ? r1 + r2 : r1 * r2 / (r1 + r2);
      mode = targetMode === 'series' ? 'parallel' : 'series';
      measuring = false; t0 = 0;
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('串联电阻相加，并联电阻变小，选对连接方式让总电阻等于目标！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || measuring) return;
      if (hit(x, y, 90, 300, 210, 54)) { mode = 'series'; g.beep(540, 0.04); return; }
      if (hit(x, y, 340, 300, 210, 54)) { mode = 'parallel'; g.beep(640, 0.04); return; }
      if (hit(x, y, 400, 388, 170, 50)) { measuring = true; t0 = g.time; g.beep(700, 0.06); }
    };
    g.update = () => {
      timer(g, c, st);
      if (measuring && g.time - t0 > 0.5) {
        measuring = false;
        const total = mode === 'series' ? r1 + r2 : r1 * r2 / (r1 + r2);
        const ok = Math.abs(total - target) < 0.001;
        judge(g, c, st, ok, ok ? `总电阻正好是 ${target} 欧！` : `当前总电阻 ${total} 欧，目标是 ${target} 欧`);
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '串并联电路', st, c, g, 3);
      K.kidCard(ctx, 40, 82, W - 80, 200);
      text(ctx, `🎯 目标总电阻 ${target} 欧`, 320, 110, 17, '#ff6b6b', 'center', '800');
      // 两个电阻
      fillRound(ctx, 150, 150, 120, 54, 10, '#e7f5ff', '#4dabf7', 3);
      text(ctx, `${r1} 欧`, 210, 177, 18, '#1c7ed6', 'center', '800');
      fillRound(ctx, 370, 150, 120, 54, 10, '#e7f5ff', '#4dabf7', 3);
      text(ctx, `${r2} 欧`, 430, 177, 18, '#1c7ed6', 'center', '800');
      // 连接示意
      ctx.strokeStyle = '#495057'; ctx.lineWidth = 4;
      if (mode === 'series') { ctx.beginPath(); ctx.moveTo(120, 177); ctx.lineTo(150, 177); ctx.moveTo(270, 177); ctx.lineTo(370, 177); ctx.moveTo(490, 177); ctx.lineTo(530, 177); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(120, 177); ctx.lineTo(150, 177); ctx.moveTo(270, 177); ctx.lineTo(300, 177); ctx.lineTo(300, 240); ctx.lineTo(150, 240); ctx.lineTo(150, 204); ctx.moveTo(370, 177); ctx.lineTo(400, 177); ctx.lineTo(400, 240); ctx.lineTo(430, 240); ctx.lineTo(430, 204); ctx.moveTo(490, 177); ctx.lineTo(530, 177); ctx.stroke(); }
      const total = mode === 'series' ? r1 + r2 : r1 * r2 / (r1 + r2);
      text(ctx, `当前连接：${mode === 'series' ? '串联' : '并联'} · 总电阻 ${total} 欧`, 320, 262, 14, '#62779f', 'center', '700');
      K.kidButton(ctx, 90, 300, 210, 54, '串联（相加）', mode === 'series' ? '#ff922b' : '#adb5bd', 17);
      K.kidButton(ctx, 340, 300, 210, 54, '并联（变小）', mode === 'parallel' ? '#ff922b' : '#adb5bd', 17);
      K.kidButton(ctx, 400, 388, 170, 50, '⚡ 测量总电阻', '#51cf66', 16);
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* p-ohm: 欧姆定律 I = U / R */
  E['p-ohm'] = (g, c) => {
    let st, R, I, U, cur, measuring, t0;
    function ask() { R = choice([2, 3, 4, 6]); I = randInt(1, 4); U = R * I; cur = 1; measuring = false; t0 = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('欧姆定律：电流 = 电压 ÷ 电阻，把电流表调到正确读数！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || measuring) return;
      const a = stepper(x, y, '电流 −', '电流 +', '⚡ 通电检测');
      if (a === 'dec') { cur = clamp(cur - 1, 1, 6); g.beep(420, 0.04); }
      else if (a === 'inc') { cur = clamp(cur + 1, 1, 6); g.beep(620, 0.04); }
      else if (a === 'go') { measuring = true; t0 = g.time; g.beep(700, 0.06); }
    };
    g.update = () => {
      timer(g, c, st);
      if (measuring && g.time - t0 > 0.5) {
        measuring = false;
        const ok = cur === I;
        judge(g, c, st, ok, ok ? `电流 ${I} 安，灯泡正常发光！` : `电压 ${U} ÷ 电阻 ${R} 应该等于 ${I} 安`);
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '欧姆定律', st, c, g, 2);
      K.kidCard(ctx, 40, 82, W - 80, 200);
      text(ctx, `🔋 电压 ${U} 伏   ·   🧱 电阻 ${R} 欧`, 320, 112, 17, '#2b3f6b', 'center', '800');
      fillRound(ctx, 110, 150, 420, 106, 14, '#fff9db', '#ffd43b', 3);
      text(ctx, '🔋', 150, 200, 40);
      text(ctx, `U = ${U}V`, 150, 238, 13, '#e8590c', 'center', '800');
      fillRound(ctx, 250, 172, 110, 56, 10, '#e7f5ff', '#4dabf7', 3);
      text(ctx, `${R} Ω`, 305, 200, 18, '#1c7ed6', 'center', '800');
      text(ctx, '💡', 470, 196, 44);
      ctx.globalAlpha = clamp(0.25 + cur * 0.14, 0.25, 1);
      text(ctx, '✨', 470, 196, 44);
      ctx.globalAlpha = 1;
      text(ctx, `电流表：${cur} 安`, 320, 266, 16, '#2b3f6b', 'center', '800');
      stepperRender(ctx, '电流 −', '电流 +', '⚡ 通电检测', '#51cf66');
      K.progress(ctx, st.correct, c.target || 8, '#ffd43b');
    };
  };

  /* p-conductor: 导体与绝缘体 */
  E['p-conductor'] = (g, c) => {
    const ITEMS = [
      ['🔩', '铁钉', true], ['🪙', '硬币', true], ['✏️', '铅笔芯', true], ['🥄', '铜勺', true], ['🗝️', '铁钥匙', true],
      ['🧽', '橡皮', false], ['📏', '塑料尺', false], ['🪵', '干木条', false], ['🥛', '玻璃杯', false], ['🧻', '纸巾', false], ['🔘', '塑料纽扣', false],
    ];
    let st, item, result, picked, t0;
    function ask() { item = choice(ITEMS); result = null; picked = ''; t0 = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('容易导电的是导体，不容易导电的是绝缘体！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || result !== null) return;
      if (hit(x, y, 80, 320, 220, 64)) picked = '导体';
      else if (hit(x, y, 340, 320, 220, 64)) picked = '绝缘体';
      else return;
      const ok = (picked === '导体') === item[2];
      result = ok; t0 = g.time;
      judge(g, c, st, ok, ok ? `${item[1]}是${item[2] ? '导体，灯泡亮啦' : '绝缘体，灯泡不亮'}！` : `${item[1]}其实是${item[2] ? '导体' : '绝缘体'}哦`);
    };
    g.update = () => {
      timer(g, c, st);
      if (result !== null && g.time - t0 > 0.9) { result = null; if (!st.end) ask(); }
    };
    g.render = (ctx) => {
      frame(ctx, '导体与绝缘体', st, c, g, 5);
      K.kidCard(ctx, 40, 82, W - 80, 220);
      text(ctx, `把 ${item[0]} ${item[1]} 接入电路，会亮灯吗？`, 320, 112, 17, '#2b3f6b', 'center', '800');
      text(ctx, item[0], 320, 190, 62);
      // 电池 + 灯泡
      text(ctx, '🔋', 120, 200, 40); text(ctx, picked && item[2] ? '💡' : '⚪', 520, 200, 44);
      ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(150, 200); ctx.lineTo(240, 200); ctx.moveTo(400, 200); ctx.lineTo(490, 200); ctx.stroke();
      text(ctx, result === null ? '选择：它是导体还是绝缘体？' : (item[2] ? '💡 灯泡亮了 → 导体' : '⚪ 灯泡不亮 → 绝缘体'), 320, 272, 15, '#62779f', 'center', '700');
      K.kidButton(ctx, 80, 320, 220, 64, '⚡ 导体', '#ff922b', 20);
      K.kidButton(ctx, 340, 320, 220, 64, '🛡️ 绝缘体', '#4dabf7', 20);
      K.progress(ctx, st.correct, c.target || 8, '#f06595');
    };
  };

  /* ===== 磁学 ===== */

  /* p-magnetpole: 磁极相互作用 */
  E['p-magnetpole'] = (g, c) => {
    let st, p1, p2, result, picked, t0;
    function ask() { p1 = choice(['N', 'S']); p2 = choice(['N', 'S']); result = null; picked = ''; t0 = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('同名磁极相互排斥，异名磁极相互吸引！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || result !== null) return;
      if (hit(x, y, 80, 330, 220, 60)) picked = '吸引';
      else if (hit(x, y, 340, 330, 220, 60)) picked = '排斥';
      else return;
      const ok = (picked === '排斥') === (p1 === p2);
      result = ok; t0 = g.time;
      judge(g, c, st, ok, ok ? (p1 === p2 ? '同名磁极相互排斥！' : '异名磁极相互吸引！') : (p1 === p2 ? `${p1} 和 ${p2} 同名，应该相互排斥` : `${p1} 和 ${p2} 异名，应该相互吸引`));
    };
    g.update = () => {
      timer(g, c, st);
      if (result !== null && g.time - t0 > 0.9) { result = null; if (!st.end) ask(); }
    };
    g.render = (ctx) => {
      frame(ctx, '磁极与指南针', st, c, g, 3);
      K.kidCard(ctx, 40, 82, W - 80, 230);
      const drawMag = (cx, pole, dir) => {
        fillRound(ctx, cx - 70, 170, 70, 56, 8, '#ff8787', '#e03131', 2);
        fillRound(ctx, cx, 170, 70, 56, 8, '#74c0fc', '#1c7ed6', 2);
        text(ctx, 'N', cx - 35, 198, 22, '#fff', 'center', '800');
        text(ctx, 'S', cx + 35, 198, 22, '#fff', 'center', '800');
        text(ctx, '🧲', cx + dir * 96, 198, 30);
      };
      drawMag(210, p1, 1);
      drawMag(430, p2, -1);
      text(ctx, `左边磁铁朝右是 ${p1} 极，右边磁铁朝左是 ${p2} 极`, 320, 120, 15, '#2b3f6b', 'center', '800');
      text(ctx, result === null ? '它们会相互吸引还是排斥？' : (p1 === p2 ? '同极 → 相互排斥' : '异极 → 相互吸引'), 320, 262, 16, '#62779f', 'center', '700');
      K.kidButton(ctx, 80, 330, 220, 60, '🧲 相互吸引', '#51cf66', 19);
      K.kidButton(ctx, 340, 330, 220, 60, '💥 相互排斥', '#ff6b6b', 19);
      K.progress(ctx, st.correct, c.target || 8, '#f06595');
    };
  };

  /* p-induction: 电磁感应（切割磁感线产生电流） */
  E['p-induction'] = (g, c) => {
    let st, strength, speed, target, measuring, t0, cur;
    function ask() { strength = 1; speed = 1; target = choice([1, 2, 3, 4, 6, 9]); measuring = false; t0 = 0; cur = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('磁力越强、拉得越快，感应电流就越大！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || measuring) return;
      if (hit(x, y, 60, 300, 150, 46)) { strength = clamp(strength - 1, 1, 3); g.beep(420, 0.04); return; }
      if (hit(x, y, 225, 300, 150, 46)) { strength = clamp(strength + 1, 1, 3); g.beep(620, 0.04); return; }
      if (hit(x, y, 60, 352, 150, 46)) { speed = clamp(speed - 1, 1, 3); g.beep(440, 0.04); return; }
      if (hit(x, y, 225, 352, 150, 46)) { speed = clamp(speed + 1, 1, 3); g.beep(660, 0.04); return; }
      if (hit(x, y, 420, 330, 170, 60)) { measuring = true; t0 = g.time; cur = strength * speed; g.beep(700, 0.06); }
    };
    g.update = () => {
      timer(g, c, st);
      if (measuring && g.time - t0 > 0.6) {
        measuring = false;
        const ok = cur === target;
        judge(g, c, st, ok, ok ? `感应电流正好 ${target} 格！` : `现在电流 ${cur} 格，目标 ${target} 格`);
        if (!st.end) ask();
      }
    };
    g.render = (ctx) => {
      frame(ctx, '电磁感应', st, c, g, 1);
      K.kidCard(ctx, 40, 82, W - 80, 200);
      text(ctx, `🎯 目标电流 ${target} 格`, 320, 110, 17, '#ff6b6b', 'center', '800');
      // 磁铁
      fillRound(ctx, 110, 150, 60, 100, 8, '#ff8787', '#e03131', 2);
      fillRound(ctx, 170, 150, 60, 100, 8, '#74c0fc', '#1c7ed6', 2);
      text(ctx, 'N', 140, 200, 22, '#fff', 'center', '800'); text(ctx, 'S', 200, 200, 22, '#fff', 'center', '800');
      text(ctx, '磁力 ' + '★'.repeat(strength) + '☆'.repeat(3 - strength), 170, 270, 14, '#62779f', 'center', '700');
      // 导体棒与电流表
      fillRound(ctx, 320, 160, 180, 16, 8, '#ffd43b', '#f59f00', 2);
      text(ctx, '导体棒', 410, 150, 13, '#e8590c', 'center', '800');
      ctx.strokeStyle = '#495057'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(500, 168); ctx.lineTo(540, 168); ctx.lineTo(540, 220); ctx.stroke();
      text(ctx, '🔌', 540, 240, 30);
      const deg = clamp(cur, 0, 9) * 9;
      ctx.save(); ctx.translate(410, 232); ctx.rotate((deg - 40) * Math.PI / 180);
      ctx.strokeStyle = '#e03131'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -46); ctx.stroke(); ctx.restore();
      text(ctx, `⚡ ${cur} 格`, 410, 268, 15, '#2b3f6b', 'center', '800');
      text(ctx, `磁力 ${strength} × 速度 ${speed}`, 170, 360, 14, '#2b3f6b', 'center', '800');
      K.kidButton(ctx, 60, 300, 150, 46, '磁力 −', '#4dabf7', 15);
      K.kidButton(ctx, 225, 300, 150, 46, '磁力 +', '#ffa94d', 15);
      K.kidButton(ctx, 60, 352, 150, 46, '速度 −', '#4dabf7', 15);
      K.kidButton(ctx, 225, 352, 150, 46, '速度 +', '#ffa94d', 15);
      K.kidButton(ctx, 420, 330, 170, 60, '🧲 拉动导体', '#51cf66', 17);
      K.progress(ctx, st.correct, c.target || 8, '#20c997');
    };
  };

  /* ===== 光学 ===== */

  /* p-lens: 凸透镜成像规律 */
  E['p-lens'] = (g, c) => {
    const CASES = [['倒立缩小', 'u > 2f'], ['倒立等大', 'u = 2f'], ['倒立放大', 'f < u < 2f'], ['正立放大', 'u < f']];
    let st, f, u, answer, choices, result, picked, t0;
    function ask() {
      f = choice([2, 3]);
      const k = randInt(0, 3);
      if (k === 0) u = 2 * f + randInt(1, 2);
      else if (k === 1) u = 2 * f;
      else if (k === 2) u = f + 1;
      else u = f - 1;
      answer = CASES[k][0];
      choices = shuffle([answer, ...CASES.map((x) => x[0]).filter((x) => x !== answer)]).slice(0, 4);
      result = null; picked = ''; t0 = 0;
    }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('物距大于 2 倍焦距成倒立缩小像，小于焦距成正立放大像！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || result !== null) return;
      for (let i = 0; i < 4; i++) {
        const cx = 60 + (i % 2) * 270, cy = 306 + Math.floor(i / 2) * 62;
        if (hit(x, y, cx, cy, 250, 52)) {
          picked = choices[i]; result = picked === answer; t0 = g.time;
          judge(g, c, st, result, result ? `答对啦！u = ${u}，f = ${f}，成${answer}的像` : `u = ${u}，f = ${f}，应该成「${answer}」的像`);
          return;
        }
      }
    };
    g.update = () => {
      timer(g, c, st);
      if (result !== null && g.time - t0 > 0.9) { result = null; if (!st.end) ask(); }
    };
    g.render = (ctx) => {
      frame(ctx, '凸透镜成像', st, c, g, 2);
      K.kidCard(ctx, 40, 82, W - 80, 200);
      text(ctx, `焦距 f = ${f} 格  ·  物距 u = ${u} 格`, 320, 110, 17, '#2b3f6b', 'center', '800');
      // 主光轴与透镜
      ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(60, 190); ctx.lineTo(580, 190); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#4dabf7'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(320, 190, 12, 56, 0, 0, 7); ctx.stroke();
      text(ctx, '🔍', 320, 190, 30);
      [2 * f, f].forEach((d, i) => {
        const fx = 320 - d * 26;
        text(ctx, i === 0 ? '2F' : 'F', fx, 214, 12, '#62779f', 'center', '700');
        ctx.fillStyle = '#62779f'; ctx.beginPath(); ctx.arc(fx, 190, 3, 0, 7); ctx.fill();
      });
      const ox = clamp(320 - u * 26, 70, 316);
      ctx.strokeStyle = '#ff922b'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(ox, 190); ctx.lineTo(ox, 142); ctx.stroke();
      text(ctx, '🕯️', ox, 132, 26);
      text(ctx, result === null ? '猜一猜：会成什么样的像？' : `成「${answer}」的像`, 320, 268, 15, '#62779f', 'center', '700');
      choices.forEach((ch, i) => K.kidButton(ctx, 60 + (i % 2) * 270, 306 + Math.floor(i / 2) * 62, 250, 52, ch, K.BRIGHT[i], 17));
      K.progress(ctx, st.correct, c.target || 8, '#4dabf7');
    };
  };

  /* p-refract: 光的折射 */
  E['p-refract'] = (g, c) => {
    const CASES = [
      ['空气 → 水', '变小'], ['水 → 空气', '变大'], ['空气 → 玻璃', '变小'],
      ['玻璃 → 空气', '变大'], ['水 → 玻璃', '变小'], ['空气 → 玻璃砖', '变小'],
    ];
    const OPTS = ['变小', '变大', '不变'];
    let st, cs, result, picked, t0;
    function ask() { cs = choice(CASES); result = null; picked = ''; t0 = 0; }
    g.setup = () => { st = lab(g, c); g.setScore(0); ask(); g.hint('光从空气斜射入水或玻璃，折射角变小；反过来则变大！'); };
    g.onPointerDown = (x, y) => {
      if (st.end || result !== null) return;
      for (let i = 0; i < 3; i++) {
        if (hit(x, y, 50 + i * 185, 340, 170, 56)) {
          picked = OPTS[i]; result = picked === cs[1]; t0 = g.time;
          judge(g, c, st, result, result ? `答对啦！光从${cs[0]}，折射角${cs[1]}` : `光从${cs[0]}，折射角应该${cs[1]}`);
          return;
        }
      }
    };
    g.update = () => {
      timer(g, c, st);
      if (result !== null && g.time - t0 > 0.9) { result = null; if (!st.end) ask(); }
    };
    g.render = (ctx) => {
      frame(ctx, '光的折射', st, c, g, 4);
      K.kidCard(ctx, 40, 82, W - 80, 220);
      text(ctx, `光线从 ${cs[0]}，折射角会怎么变？`, 320, 110, 17, '#2b3f6b', 'center', '800');
      // 分界面
      ctx.strokeStyle = '#4dabf7'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(70, 200); ctx.lineTo(570, 200); ctx.stroke();
      ctx.fillStyle = 'rgba(77,171,247,.16)'; ctx.fillRect(70, 200, 500, 78);
      text(ctx, '空气', 100, 178, 13, '#62779f', 'center', '700');
      text(ctx, '水 / 玻璃', 120, 232, 13, '#1c7ed6', 'center', '700');
      // 法线
      ctx.strokeStyle = '#adb5bd'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.moveTo(320, 130); ctx.lineTo(320, 272); ctx.stroke(); ctx.setLineDash([]);
      // 入射光线（空气→介质，折射角变小）
      ctx.strokeStyle = '#ff922b'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(220, 140); ctx.lineTo(320, 200); ctx.stroke();
      const bent = result === null ? 24 : (cs[1] === '变大' ? 52 : cs[1] === '变小' ? 24 : 38);
      ctx.strokeStyle = '#e8590c';
      ctx.beginPath(); ctx.moveTo(320, 200); ctx.lineTo(320 + bent * 1.6, 270); ctx.stroke();
      text(ctx, '💡', 206, 134, 26);
      text(ctx, result === null ? '选一选折射角的变化' : `折射角${cs[1]}`, 320, 292, 15, '#62779f', 'center', '700');
      OPTS.forEach((o, i) => K.kidButton(ctx, 50 + i * 185, 340, 170, 56, o, K.BRIGHT[i], 19));
      K.progress(ctx, st.correct, c.target || 8, '#ffa94d');
    };
  };

  /* p-shadow: 影子与小孔成像（光沿直线传播） */
  E['p-shadow'] = (g, c) => {
    const QS = [
      { q: '小孔成像所成的像是？', a: '倒立的实像', opts: ['倒立的实像', '正立的虚像', '和物体一样正立'], e: '🕳️' },
      { q: '手电筒靠近物体时，墙上的影子会？', a: '变大', opts: ['变大', '变小', '不变'], e: '🔦' },
      { q: '物体靠近墙（光屏）时，影子会？', a: '变小', opts: ['变小', '变大', '不变'], e: '🌑' },
      { q: '晴天里，早上的影子比中午？', a: '更长', opts: ['更长', '更短', '一样长'], e: '🌞' },
      { q: '光在同种均匀介质中是怎样传播的？', a: '沿直线传播', opts: ['沿直线传播', '沿曲线传播', '随意拐弯'], e: '💡' },
      { q: '排队时只看前面同学的后脑勺，利用的是？', a: '光沿直线传播', opts: ['光沿直线传播', '光的反射', '光的折射'], e: '🧍' },
    ];
    const cfg = Object.assign({ tag: '影子与小孔成像', barColor: '#b197fc' }, c);
    U.quiz(g, cfg, () => {
      const it = choice(QS);
      return { prompt: it.q, emoji: it.q.length <= 12 ? it.e : '', answer: it.a, choices: U.choices(it.a, it.opts, 3) };
    });
  };

  /* ===== 声学 ===== */

  /* p-sound: 声音的三要素与传播 */
  E['p-sound'] = (g, c) => {
    const QS = [
      { q: '用力敲鼓，鼓声的什么发生了变化？', a: '响度', opts: ['响度', '音调', '音色'], e: '🥁' },
      { q: '尺子伸出桌面越长，振动发出的音调？', a: '越低', opts: ['越低', '越高', '不变'], e: '📏' },
      { q: '把闹钟放进抽成真空的罩子里，铃声？', a: '听不到了', opts: ['听不到了', '变得更大', '和原来一样'], e: '🔔' },
      { q: '声音在空气中传播的速度大约是？', a: '340 米/秒', opts: ['340 米/秒', '30 米/秒', '3000 米/秒'], e: '💨' },
      { q: '调节琴弦的松紧，改变的是声音的？', a: '音调', opts: ['音调', '响度', '音色'], e: '🎸' },
      { q: '不同乐器演奏同一个音，听起来不同是因为？', a: '音色不同', opts: ['音色不同', '音调不同', '响度不同'], e: '🎺' },
      { q: '声音不能在下面哪种环境里传播？', a: '真空', opts: ['真空', '空气', '水中'], e: '🚀' },
    ];
    const cfg = Object.assign({ tag: '声音实验室', barColor: '#4dabf7' }, c);
    U.quiz(g, cfg, () => {
      const it = choice(QS);
      return { prompt: it.q, emoji: it.q.length <= 12 ? it.e : '', answer: it.a, choices: U.choices(it.a, it.opts, 3) };
    });
  };

  /* ===== 热学 ===== */

  /* p-heat: 热传递与热胀冷缩 */
  E['p-heat'] = (g, c) => {
    const QS = [
      { q: '铁勺放进热汤里，勺柄也变热了，这是？', a: '热传导', opts: ['热传导', '热对流', '热辐射'], e: '🥄' },
      { q: '烧水时水上下翻滚，热水上升冷水下降，这是？', a: '热对流', opts: ['热对流', '热传导', '热辐射'], e: '🫖' },
      { q: '太阳晒暖了大地，热量是通过什么传来的？', a: '热辐射', opts: ['热辐射', '热传导', '热对流'], e: '☀️' },
      { q: '热量总是怎样传递的？', a: '从高温物体传向低温物体', opts: ['从高温物体传向低温物体', '从低温物体传向高温物体', '两边同时传向对方'], e: '🌡️' },
      { q: '冬天摸铁块比木头凉，是因为？', a: '铁传热比木头快', opts: ['铁传热比木头快', '铁的温度更低', '木头会发热'], e: '🔩' },
      { q: '温度计里的液体受热后会？', a: '膨胀上升', opts: ['膨胀上升', '收缩下降', '保持不变'], e: '🌡️' },
      { q: '暖气片让整个房间变暖，主要靠？', a: '热对流', opts: ['热对流', '热传导', '热辐射'], e: '🔥' },
      { q: '夏天架设电线要留点余量，是因为？', a: '热胀冷缩', opts: ['热胀冷缩', '电线会变重', '风会吹长'], e: '⚡' },
    ];
    const cfg = Object.assign({ tag: '热传递实验室', barColor: '#ffa94d' }, c);
    U.quiz(g, cfg, () => {
      const it = choice(QS);
      return { prompt: it.q, emoji: it.q.length <= 12 ? it.e : '', answer: it.a, choices: U.choices(it.a, it.opts, 3) };
    });
  };
})();
