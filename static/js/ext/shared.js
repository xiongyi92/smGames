/* 扩展引擎共享工具：童趣主题画面、吉祥物与通用题库 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, fillRound, text, centerText, fillBg, clamp } = SM;
  const E = SM.Ext;

  const PASTEL = ['#fff7e6', '#eaf7ff', '#f3ecff', '#e9fff3', '#ffeef2', '#fff4e0'];
  const BRIGHT = ['#ff6b6b', '#ffa94d', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#f06595', '#20c997'];

  /* 六套童趣主题：晴空草地 / 樱花糖果 / 星夜梦境 / 森林蝴蝶 / 蜜糖乐园 / 蓝天泡泡 */
  const THEMES = [
    { sky: ['#9be0ff', '#eefaff'], hill: '#b4f09a', hill2: '#86df85', accent: '#ff6b6b', cloud: '#ffffff', flower: ['#ff6b6b', '#ffd43b', '#f06595'] },
    { sky: ['#ffcfe3', '#fff4e6'], hill: '#ffd8b1', hill2: '#ffb59c', accent: '#f06595', cloud: '#fff9fc', flower: ['#f06595', '#ffa94d', '#ffd43b'] },
    { sky: ['#c8b8ff', '#eaf2ff'], hill: '#b6e5ff', hill2: '#8ecbff', accent: '#7950f2', cloud: '#ffffff', flower: ['#b197fc', '#ffd43b', '#4dabf7'] },
    { sky: ['#a8efd0', '#effff3'], hill: '#a9e89f', hill2: '#76d994', accent: '#20c997', cloud: '#ffffff', flower: ['#ffd43b', '#f06595', '#ffffff'] },
    { sky: ['#ffdba8', '#fff8e3'], hill: '#ffd4a3', hill2: '#ffb478', accent: '#ff922b', cloud: '#fffdf7', flower: ['#ff6b6b', '#ffd43b', '#51cf66'] },
    { sky: ['#aed8ff', '#f0f8ff'], hill: '#bdeebd', hill2: '#8ce0ba', accent: '#4dabf7', cloud: '#ffffff', flower: ['#4dabf7', '#f06595', '#ffd43b'] },
  ];
  const nowSec = () => (typeof performance !== 'undefined' && performance.now ? performance.now() / 1000 : Date.now() / 1000);
  function shade(hex, amt) {
    const h = String(hex).replace('#', '');
    if (h.length !== 6) return hex;
    const n = parseInt(h, 16);
    const f = (v) => clamp(Math.round(v + amt), 0, 255);
    return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  function vGradient(ctx, y, h, a, b) {
    try {
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, a); g.addColorStop(1, b);
      return g;
    } catch (_) { return a; }
  }
  function starShape(ctx, x, y, r, points = 5, inner = 0.44) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const a = i * Math.PI / points - Math.PI / 2;
      const rr = i % 2 ? r * inner : r;
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /* 动态童趣背景：渐变天空、彩虹、太阳、飘云、气泡、双层波浪草地与小花 */
  function kidBg(ctx, idx = 0, t = nowSec()) {
    const th = THEMES[Math.abs(Math.floor(idx)) % THEMES.length];
    ctx.fillStyle = vGradient(ctx, 0, H, th.sky[0], th.sky[1]);
    ctx.fillRect(0, 0, W, H);
    // 彩虹弧
    ctx.save(); ctx.globalAlpha = .32;
    ['#ff6b6b', '#ffa94d', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc'].forEach((col, i) => {
      ctx.strokeStyle = col; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(42, 42, 104 - i * 8, .05, Math.PI / 2); ctx.stroke();
    });
    ctx.restore();
    // 太阳与缓缓旋转的光芒
    const sx = W - 56, sy = 58;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(t * .22);
    ctx.strokeStyle = 'rgba(255, 190, 50, .8)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24); ctx.lineTo(Math.cos(a) * 31, Math.sin(a) * 31); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(sx, sy, 18, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff3bf'; ctx.beginPath(); ctx.arc(sx - 5, sy - 5, 6, 0, 7); ctx.fill();
    // 缓慢飘动的云
    ctx.fillStyle = th.cloud; ctx.globalAlpha = .78;
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 185 + t * (11 + i * 3)) % (W + 170)) - 85;
      const cy = 58 + (i % 2) * 30;
      [[0, 0, 15], [17, -6, 19], [36, 1, 14]].forEach(([dx, dy, r]) => {
        ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, 7); ctx.fill();
      });
    }
    ctx.globalAlpha = 1;
    // 上浮泡泡与闪光星
    for (let i = 0; i < 9; i++) {
      const bx = (i * 83 + 35) % W;
      const by = H - ((t * (14 + (i % 3) * 6) + i * 67) % (H + 40));
      ctx.globalAlpha = .3 + .2 * Math.sin(t * 2 + i);
      if (i % 3 === 0) { starShape(ctx, bx, by, 5 + i % 3, 4, .3); ctx.fillStyle = '#ffffff'; ctx.fill(); }
      else { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(bx, by, 5 + (i % 3) * 3, 0, 7); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
    // 双层波浪草地
    const hill = (yBase, amp, col, phase) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, yBase + Math.sin(x / 90 + phase + t * .35) * amp);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    };
    hill(H - 44, 7, th.hill2, 1.2);
    hill(H - 30, 6, th.hill, .2);
    // 小花
    for (let i = 0; i < 7; i++) {
      const fx = 38 + i * 92, fy = H - 22 + Math.sin(i * 2.1) * 4;
      const c = th.flower[i % th.flower.length];
      for (let k = 0; k < 5; k++) {
        const a = k * 1.256;
        ctx.fillStyle = c; ctx.beginPath(); ctx.arc(fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3, 0, 7); ctx.fill();
      }
      ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, 7); ctx.fill();
    }
  }

  /* 立体软阴影卡片 */
  function kidCard(ctx, x, y, w, h, fill = '#ffffff', stroke = '#dbe7ff', r = 18, lw = 2) {
    fillRound(ctx, x + 2, y + 5, w, h, r, 'rgba(60, 96, 160, .16)');
    fillRound(ctx, x, y, w, h, r, fill, stroke, lw);
    ctx.save(); ctx.globalAlpha = .55;
    fillRound(ctx, x + 8, y + 5, w - 16, Math.min(11, h / 4), 5, '#ffffff');
    ctx.restore();
  }

  /* 3D 糖果按钮：厚度阴影 + 渐变 + 顶部高光 */
  function kidButton(ctx, x, y, w, h, label, color = BRIGHT[0], size = 20, active = true) {
    const r = Math.min(16, h / 3);
    const base = active ? color : '#cdd8ea';
    fillRound(ctx, x + 1, y + 5, w, h, r, shade(base, -40));
    fillRound(ctx, x, y, w, h, r, vGradient(ctx, y, h, shade(base, 22), base), active ? 'rgba(255,255,255,.85)' : '#b8c6dc', 2);
    ctx.save(); ctx.globalAlpha = active ? .34 : .18;
    fillRound(ctx, x + 8, y + 5, w - 16, Math.min(10, h * .24), 5, '#ffffff');
    ctx.restore();
    if (label !== '') text(ctx, label, x + w / 2, y + h / 2 + 1, size, active ? '#ffffff' : '#7c8aa5', 'center', '800');
  }

  /* 顶部胶囊标题 + 计分/生命/计时信息 */
  function kidTitle(ctx, title, sub = '', color = '#364a72') {
    fillRound(ctx, 14, 10, 300, 44, 22, 'rgba(255,255,255,.93)', '#dbe7ff', 2);
    fillRound(ctx, 18, 14, 36, 36, 18, '#ffd43b', '#f59f00', 1.5);
    text(ctx, '🐻', 36, 33, 19, '#2b3f6b', 'center');
    text(ctx, title, 64, 32, 19, color, 'left', '800');
    if (sub) {
      const s = String(sub);
      const w = clamp(165 + s.length * 9, 190, W - 330);
      fillRound(ctx, W - w - 14, 10, w, 44, 22, 'rgba(255,255,255,.93)', '#dbe7ff', 2);
      text(ctx, s, W - w / 2 - 14, 32, 13, '#4a5f8a', 'center', '700');
    }
  }

  /* 会眨眼、会挥手的小鸡吉祥物，答对时星星眼欢呼，答错时鼓励 */
  let mood = 'happy', moodTime = 0;
  function setMood(m) { mood = m; moodTime = nowSec(); }
  function mascot(ctx, x, y, m = null, scale = 1) {
    const curM = m || (nowSec() - moodTime < 1.1 ? mood : 'happy');
    const t = nowSec();
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 3.2) * 2.5);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(60,96,160,.16)';
    ctx.beginPath(); ctx.ellipse(0, 27, 19, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(-14, -17, 8, 0, 7); ctx.arc(14, -17, 8, 0, 7); ctx.fill();
    ctx.fillStyle = vGradient(ctx, -20, 42, '#ffe066', '#ffb703');
    ctx.beginPath(); ctx.arc(0, 0, 21, 0, 7); ctx.fill();
    ctx.strokeStyle = '#f59f00'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,107,107,.45)';
    ctx.beginPath(); ctx.arc(-12, 6, 4, 0, 7); ctx.arc(12, 6, 4, 0, 7); ctx.fill();
    const blink = (t % 3.6) < .12;
    if (curM === 'cheer') {
      ctx.strokeStyle = '#2b3f6b'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      [-8, 8].forEach(ex => { starShape(ctx, ex, -4, 5.5, 4, .3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); });
    } else if (blink || curM === 'oops') {
      ctx.strokeStyle = '#2b3f6b'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      [-8, 8].forEach(ex => {
        ctx.beginPath();
        if (curM === 'oops') ctx.arc(ex, -3, 4, 0, 7);
        else { ctx.moveTo(ex - 4, -3); ctx.lineTo(ex + 4, -3); }
        ctx.stroke();
      });
    } else {
      ctx.fillStyle = '#2b3f6b';
      ctx.beginPath(); ctx.arc(-8, -4, 3.2, 0, 7); ctx.arc(8, -4, 3.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(-9, -5, 1.2, 0, 7); ctx.arc(7, -5, 1.2, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#2b3f6b'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    ctx.beginPath();
    if (curM === 'cheer') ctx.arc(0, 5, 6, 0, Math.PI);
    else if (curM === 'oops') ctx.arc(0, 12, 3.5, 0, 7);
    else ctx.arc(0, 6, 5, .15, Math.PI - .15);
    ctx.stroke();
    const wave = curM === 'cheer' ? Math.sin(t * 12) * .5 : 0;
    ctx.save(); ctx.translate(-20, 6); ctx.rotate(.4 + wave); ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(-3, 0, 5, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.translate(20, 6); ctx.rotate(-.4 - wave); ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(3, 0, 5, 0, 7); ctx.fill(); ctx.restore();
    ctx.restore();
  }

  /* 统一的「小老师出题卡」：吉祥物 + 彩色标签 + 自适应大字号题目 */
  function kidQuestion(ctx, title, prompt, idx = 0, y = 90, h = 125) {
    kidCard(ctx, 40, y, W - 80, h, '#ffffff', '#dbe7ff', 20);
    mascot(ctx, 84, y + h / 2 + 2, null, .78);
    const tagW = clamp(36 + String(title).length * 16, 90, 180);
    fillRound(ctx, 126, y + 12, tagW, 24, 12, THEMES[Math.abs(idx) % THEMES.length].accent);
    text(ctx, title, 126 + tagW / 2, y + 24, 12, '#ffffff', 'center', '800');
    const str = String(prompt);
    const size = str.length > 24 ? 23 : str.length > 16 ? 28 : 36;
    text(ctx, str, (126 + W - 56) / 2, y + h * .64, size, '#2b3f6b', 'center', '800');
    text(ctx, '✨', W - 68, y + 26, 19);
  }

  function feedback(g, ok, msg = '', combo = 0) {
    setMood(ok ? 'cheer' : 'oops');
    if (ok) {
      const label = msg || (combo >= 3 ? `太棒了！连对 ${combo} 题！` : combo >= 2 ? '答对啦！真厉害！' : '答对啦！⭐');
      if (typeof g.celebrate === 'function') g.celebrate({ text: label, combo });
      else g.beep(760, 0.11, 'triangle');
      g.hint(label);
    } else {
      g.beep(220, 0.18, 'sine');
      g.hint(msg || '再试一次哦～');
    }
  }

  /* 分段星星糖果进度条 */
  function progress(ctx, cur, total, color = '#51cf66') {
    const w = W - 60, x = 30, y = H - 24;
    fillRound(ctx, x + 1, y + 3, w, 12, 6, 'rgba(60,96,160,.16)');
    fillRound(ctx, x, y, w, 12, 6, '#ffffff', '#d7e6ff', 1.5);
    const n = clamp(total || 8, 3, 20);
    const segW = (w - 8) / n;
    for (let i = 0; i < n; i++) {
      fillRound(ctx, x + 4 + i * segW + 1, y + 2, segW - 2, 8, 4, i < cur ? color : '#e9f0fb');
    }
    const px = x + 4 + clamp(cur / Math.max(1, total), 0, 1) * (w - 8);
    text(ctx, '⭐', px, y - 2, 13);
    text(ctx, '🏆', x + w + 12, y + 6, 15);
  }

  // 题库
  const BANK = {
    fruit: [['🍎', '苹果', 'apple'], ['🍌', '香蕉', 'banana'], ['🍇', '葡萄', 'grape'], ['🍉', '西瓜', 'watermelon'],
      ['🍓', '草莓', 'strawberry'], ['🍊', '橙子', 'orange'], ['🍑', '桃子', 'peach'], ['🥝', '猕猴桃', 'kiwi'],
      ['🍍', '菠萝', 'pineapple'], ['🥭', '芒果', 'mango'], ['🍒', '樱桃', 'cherry'], ['🍐', '梨', 'pear']],
    animal: [['🐶', '小狗', 'dog'], ['🐱', '小猫', 'cat'], ['🐰', '兔子', 'rabbit'], ['🐼', '熊猫', 'panda'],
      ['🦊', '狐狸', 'fox'], ['🐻', '小熊', 'bear'], ['🐯', '老虎', 'tiger'], ['🦁', '狮子', 'lion'],
      ['🐸', '青蛙', 'frog'], ['🐵', '猴子', 'monkey'], ['🐷', '小猪', 'pig'], ['🐨', '考拉', 'koala']],
    color: [['🔴', '红色', 'red'], ['🟡', '黄色', 'yellow'], ['🔵', '蓝色', 'blue'], ['🟢', '绿色', 'green'],
      ['🟣', '紫色', 'purple'], ['🟠', '橙色', 'orange'], ['⚫', '黑色', 'black'], ['⚪', '白色', 'white']],
    number: [['1️⃣', '一', 'one'], ['2️⃣', '二', 'two'], ['3️⃣', '三', 'three'], ['4️⃣', '四', 'four'],
      ['5️⃣', '五', 'five'], ['6️⃣', '六', 'six'], ['7️⃣', '七', 'seven'], ['8️⃣', '八', 'eight'],
      ['9️⃣', '九', 'nine'], ['🔟', '十', 'ten']],
    body: [['👀', '眼睛', 'eye'], ['👂', '耳朵', 'ear'], ['👃', '鼻子', 'nose'], ['👄', '嘴巴', 'mouth'],
      ['✋', '手', 'hand'], ['🦶', '脚', 'foot'], ['🦷', '牙齿', 'tooth'], ['💇', '头发', 'hair']],
    family: [['👨', '爸爸', 'father'], ['👩', '妈妈', 'mother'], ['👦', '哥哥', 'brother'], ['👧', '姐姐', 'sister'],
      ['👴', '爷爷', 'grandfather'], ['👵', '奶奶', 'grandmother'], ['👶', '宝宝', 'baby']],
    food: [['🍞', '面包', 'bread'], ['🍚', '米饭', 'rice'], ['🍜', '面条', 'noodles'], ['🍕', '披萨', 'pizza'],
      ['🍔', '汉堡', 'hamburger'], ['🥛', '牛奶', 'milk'], ['🍳', '鸡蛋', 'egg'], ['🧀', '奶酪', 'cheese']],
    vehicle: [['🚗', '汽车', 'car'], ['🚌', '公交车', 'bus'], ['🚲', '自行车', 'bike'], ['✈️', '飞机', 'plane'],
      ['🚂', '火车', 'train'], ['🚢', '轮船', 'ship'], ['🚑', '救护车', 'ambulance'], ['🚀', '火箭', 'rocket']],
    school: [['📚', '书', 'book'], ['✏️', '铅笔', 'pencil'], ['🎒', '书包', 'bag'], ['📏', '尺子', 'ruler'],
      ['🖍️', '蜡笔', 'crayon'], ['✂️', '剪刀', 'scissors'], ['📝', '本子', 'notebook']],
    nature: [['☀️', '太阳', 'sun'], ['🌙', '月亮', 'moon'], ['⭐', '星星', 'star'], ['☁️', '云', 'cloud'],
      ['🌧️', '雨', 'rain'], ['🌈', '彩虹', 'rainbow'], ['🌲', '树', 'tree'], ['🌊', '海', 'sea']],
    clothes: [['👕', 'T恤', 'shirt'], ['👖', '裤子', 'pants'], ['👗', '裙子', 'dress'], ['🧢', '帽子', 'cap'],
      ['🧦', '袜子', 'socks'], ['👟', '鞋子', 'shoes'], ['🧥', '外套', 'coat']],
    sport: [['⚽', '足球', 'football'], ['🏀', '篮球', 'basketball'], ['🏓', '乒乓球', 'pingpong'], ['🏸', '羽毛球', 'badminton'],
      ['🎾', '网球', 'tennis'], ['🏊', '游泳', 'swim'], ['🏃', '跑步', 'run']],
    music: [['🎹', '钢琴', 'piano'], ['🎸', '吉他', 'guitar'], ['🥁', '鼓', 'drum'], ['🎻', '小提琴', 'violin'],
      ['🎺', '小号', 'trumpet'], ['🎵', '音乐', 'music']],
    home: [['🛏️', '床', 'bed'], ['🪑', '椅子', 'chair'], ['🛋️', '沙发', 'sofa'], ['🚪', '门', 'door'],
      ['🪟', '窗', 'window'], ['💡', '灯', 'lamp'], ['🍽️', '桌子', 'table']],
    job: [['👨‍⚕️', '医生', 'doctor'], ['👮', '警察', 'police'], ['👩‍🏫', '老师', 'teacher'], ['👨‍🍳', '厨师', 'chef'],
      ['👨‍🌾', '农民', 'farmer'], ['✈️', '飞行员', 'pilot'], ['💇', '理发师', 'hairdresser']],
    emotion: [['😊', '开心', 'happy'], ['😢', '难过', 'sad'], ['😠', '生气', 'angry'], ['😨', '害怕', 'afraid'],
      ['😲', '惊讶', 'surprised'], ['😴', '困', 'sleepy'], ['🥰', '喜爱', 'love']],
    week: [['1', '星期一', 'Monday'], ['2', '星期二', 'Tuesday'], ['3', '星期三', 'Wednesday'], ['4', '星期四', 'Thursday'],
      ['5', '星期五', 'Friday'], ['6', '星期六', 'Saturday'], ['7', '星期日', 'Sunday']],
    month: [['1', '一月', 'January'], ['2', '二月', 'February'], ['3', '三月', 'March'], ['4', '四月', 'April'],
      ['5', '五月', 'May'], ['6', '六月', 'June'], ['7', '七月', 'July'], ['8', '八月', 'August'],
      ['9', '九月', 'September'], ['10', '十月', 'October'], ['11', '十一月', 'November'], ['12', '十二月', 'December']],
    prep: [['⬆️', '上面', 'on'], ['⬇️', '下面', 'under'], ['⬅️', '左边', 'left'], ['➡️', '右边', 'right'],
      ['↔️', '中间', 'between'], ['📦', '里面', 'in']],
    flower: [['🌸', '樱花', 'sakura'], ['🌻', '向日葵', 'sunflower'], ['🌷', '郁金香', 'tulip'], ['🌹', '玫瑰', 'rose'],
      ['🌼', '菊花', 'daisy'], ['💐', '花束', 'bouquet']],
    ocean: [['🐳', '鲸鱼', 'whale'], ['🐙', '章鱼', 'octopus'], ['🐬', '海豚', 'dolphin'], ['🦀', '螃蟹', 'crab'],
      ['🐢', '海龟', 'turtle'], ['🦈', '鲨鱼', 'shark'], ['🐚', '贝壳', 'shell']],
    space: [['🪐', '土星', 'Saturn'], ['🌕', '月亮', 'moon'], ['🚀', '火箭', 'rocket'], ['👨‍🚀', '宇航员', 'astronaut'],
      ['☄️', '彗星', 'comet'], ['🛸', '飞碟', 'UFO']],
    dino: [['🦖', '霸王龙', 'T-Rex'], ['🦕', '长颈龙', 'brachiosaurus'], ['🦎', '蜥蜴', 'lizard'], ['🐊', '鳄鱼', 'crocodile'],
      ['🥚', '恐龙蛋', 'egg'], ['🦴', '化石', 'fossil']],
  };
  const ANTONYMS = [['大', '小'], ['多', '少'], ['上', '下'], ['左', '右'], ['高', '矮'], ['长', '短'],
    ['黑', '白'], ['热', '冷'], ['快', '慢'], ['开', '关'], ['早', '晚'], ['前', '后'],
    ['里', '外'], ['新', '旧'], ['甜', '苦'], ['哭', '笑'], ['轻', '重'], ['胖', '瘦']];
  const IDIOMS = ['画蛇添足', '守株待兔', '亡羊补牢', '井底之蛙', '狐假虎威', '拔苗助长',
    '刻舟求剑', '对牛弹琴', '掩耳盗铃', '自相矛盾', '叶公好龙', '斤斤计较'];
  const EN_WORDS = ['apple', 'banana', 'cat', 'dog', 'sun', 'moon', 'book', 'pencil', 'car', 'bus',
    'fish', 'bird', 'star', 'tree', 'cake', 'milk', 'hand', 'eye', 'red', 'blue', 'green', 'happy',
    'school', 'water', 'flower', 'house', 'train', 'plane', 'rabbit', 'panda'];
  const PINYIN = [['妈', 'mā'], ['爸', 'bà'], ['大', 'dà'], ['小', 'xiǎo'], ['山', 'shān'], ['水', 'shuǐ'],
    ['火', 'huǒ'], ['木', 'mù'], ['人', 'rén'], ['口', 'kǒu'], ['手', 'shǒu'], ['目', 'mù'],
    ['日', 'rì'], ['月', 'yuè'], ['花', 'huā'], ['草', 'cǎo'], ['天', 'tiān'], ['地', 'dì'],
    ['风', 'fēng'], ['雨', 'yǔ'], ['牛', 'niú'], ['羊', 'yáng'], ['马', 'mǎ'], ['鸟', 'niǎo']];
  const SHAPES = ['圆形', '正方形', '三角形', '长方形', '星形', '心形', '菱形', '椭圆'];
  const SHAPE_ICON = ['⭕', '🟦', '🔺', '▭', '⭐', '❤️', '🔷', '🟠'];

  // 生成数学题：返回 {q, a, choices?}；grade 0~6 控制数字范围，默认 1
  function mathQuestion(topic, rnd = Math.random, grade = 1) {
    const g = Math.max(0, Math.min(6, grade | 0));
    const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
    const cap = [10, 20, 50, 100, 500, 1000, 10000][g];
    const addCap = topic === 'add5' ? (g <= 1 ? 5 : cap)
      : topic === 'add10' ? (g <= 1 ? 10 : cap)
        : topic === 'add20' ? (g <= 1 ? 20 : cap) : cap;
    let q, a;
    switch (topic) {
      case 'add5': case 'add10': case 'add20': {
        const m = addCap, x = ri(1, Math.max(2, m - 1)), y = ri(1, Math.max(1, m - x));
        q = `${x} + ${y} = ?`; a = x + y; break;
      }
      case 'sub5': case 'sub10': case 'sub20': {
        const m = topic === 'sub5' ? (g <= 1 ? 5 : cap)
          : topic === 'sub10' ? (g <= 1 ? 10 : cap) : (g <= 1 ? 20 : cap);
        const x = ri(2, m), y = ri(1, x); q = `${x} − ${y} = ?`; a = x - y; break;
      }
      case 'add100': {
        const step = g <= 2 ? 10 : g <= 4 ? 100 : 1000;
        const n = Math.max(2, Math.floor(cap / step));
        const x = ri(1, n) * step, y = ri(1, n) * step;
        q = `${x} + ${y} = ?`; a = x + y; break;
      }
      case 'mul25': case 'mul69': {
        let x, y;
        if (g <= 2) { x = ri(2, topic === 'mul25' ? 5 : 9); y = ri(2, 9); }
        else if (g === 3) { x = ri(2, 9); y = ri(2, 9); }
        else if (g === 4) { x = ri(10, 99); y = ri(2, 9); }
        else if (g === 5) { x = ri(10, 99); y = ri(10, 99); }
        else { x = ri(100, 999); y = ri(10, 99); }
        q = `${x} × ${y} = ?`; a = x * y; break;
      }
      case 'div': {
        let y, a0;
        if (g <= 2) { y = ri(2, 9); a0 = ri(2, 9); }
        else if (g === 3) { y = ri(2, 9); a0 = ri(10, 99); }
        else if (g === 4) { y = ri(10, 99); a0 = ri(2, 9); }
        else if (g === 5) { y = ri(10, 99); a0 = ri(10, 99); }
        else { y = ri(100, 999); a0 = ri(10, 99); }
        q = `${y * a0} ÷ ${y} = ?`; a = a0; break;
      }
      case 'compare': {
        const m = Math.max(10, cap * 10), x = ri(1, m), y = ri(1, m);
        q = `${x} ○ ${y}，应填？`; a = ['<', '>', '='][Math.sign(x - y) + 1];
        return { q, a, choices: ['<', '>', '='] };
      }
      case 'make10': {
        const target = g <= 1 ? 10 : g <= 3 ? 100 : g <= 4 ? 1000 : 10000;
        const x = ri(1, target - 1); q = `${x} + ? = ${target}`; a = target - x; break;
      }
      case 'pattern': {
        const d = ri(2, g <= 2 ? 5 : 20), s = ri(1, g <= 2 ? 12 : 100);
        q = `${s}, ${s + d}, ${s + 2 * d}, ${s + 3 * d}, ?`; a = s + 4 * d; break;
      }
      case 'clock': {
        const h = ri(1, 12), m = g <= 1 ? pick([0, 30]) : pick([0, 15, 30, 45]);
        q = m ? `时钟指向 ${h}:${String(m).padStart(2, '0')}，是几点几分？` : `时针指向 ${h}，分针指向 12，是几点？`;
        a = m ? `${h}点${m}分` : `${h}点`;
        return { q, a, choices: shuffle([`${h}点`, `${h}点15分`, `${h}点30分`, `${h}点45分`]) };
      }
      case 'money': {
        if (g <= 1) { const x = ri(1, 9), y = ri(1, 9); q = `一支铅笔 ${x} 元，一块橡皮 ${y} 元，一共几元？`; a = x + y; }
        else if (g === 2) { const x = ri(2, 20), y = ri(2, 20); q = `一本书 ${x} 元，一支笔 ${y} 元，一共几元？`; a = x + y; }
        else { const x = ri(2, 50); q = `买 ${x} 元的文具，付 100 元，找回几元？`; a = 100 - x; }
        break;
      }
      case 'parity': {
        const x = ri(1, Math.max(20, cap * 2)); q = `${x} 是？`;
        a = x % 2 ? '单数' : '双数'; return { q, a, choices: ['单数', '双数'] };
      }
      case 'split': {
        const s = ri(5, g <= 1 ? 15 : cap), x = ri(1, s - 1);
        q = `${s} 可以分成 ${x} 和几？`; a = s - x; break;
      }
      case 'addblank': {
        const x = ri(1, cap), a0 = ri(1, cap);
        q = `${x} + ? = ${x + a0}`; a = a0; break;
      }
      case 'subblank': {
        const x = ri(2, cap), a0 = ri(1, x - 1);
        q = `${x} − ? = ${x - a0}`; a = a0; break;
      }
      case 'chain': {
        const m = g <= 1 ? 9 : cap, x = ri(2, m), y = ri(2, m), z = ri(1, Math.max(1, Math.min(m, x + y - 1)));
        q = `${x} + ${y} − ${z} = ?`; a = x + y - z; break;
      }
      case 'double': {
        const x = ri(2, g <= 1 ? 9 : cap), k = g <= 1 ? 2 : pick([2, 3, 4]);
        q = `${x} 的 ${k} 倍是多少？`; a = x * k; break;
      }
      case 'square': {
        const x = ri(2, g <= 1 ? 9 : g <= 3 ? 20 : 100);
        q = `${x} × ${x} = ?`; a = x * x; break;
      }
      case 'mix': {
        const pool = g <= 2 ? ['add10', 'sub10', 'add20', 'mul25', 'make10']
          : ['add20', 'sub20', 'mul25', 'div', 'chain', 'pattern', 'addblank'];
        return mathQuestion(pick(pool), rnd, g);
      }
      case 'neighbor': {
        const x = ri(2, Math.max(10, cap)); q = `${x} 后面的一个数是几？`; a = x + 1; break;
      }
      case 'sequence': {
        const step = g <= 2 ? 1 : pick([2, 3, 5, 10]), s = ri(1, Math.max(10, cap));
        q = `${s}, ${s + step}, ${s + 2 * step}, ?`; a = s + 3 * step; break;
      }
      case 'more': {
        const x = ri(3, Math.max(20, cap)), y = ri(3, Math.max(20, cap));
        q = `${x} 和 ${y} 中较大的数是？`; a = Math.max(x, y); break;
      }
      case 'unit': {
        const x = ri(1, g <= 2 ? 9 : 99);
        if (g <= 2) { q = `${x} 米 = 多少分米？`; a = x * 10; }
        else if (g <= 4) { q = `${x} 米 = 多少厘米？`; a = x * 100; }
        else { q = `${x} 千克 = 多少克？`; a = x * 1000; }
        break;
      }
      case 'inverse': {
        const x = ri(4, cap), y = ri(2, cap);
        q = `? − ${y} = ${x}`; a = x + y; break;
      }
      case 'countdown': {
        const x = ri(5, Math.max(20, cap)); q = `从 ${x} 倒数 3 个数是？`; a = x - 3; break;
      }
      case 'next': {
        const step = pick(g <= 2 ? [2, 4, 5, 10] : [2, 3, 4, 5, 6, 10, 25]);
        const s = ri(1, g <= 2 ? 8 : 20) * step;
        q = `${s}, ${s + step}, ?（每次加 ${step}）`; a = s + 2 * step; break;
      }
      case 'odd': {
        const x = ri(1, g <= 2 ? 9 : Math.max(2, Math.floor(cap / 2))) * 2 - 1;
        q = `比 ${x} 大的下一个单数是？`; a = x + 2; break;
      }
      case 'even': {
        const x = ri(1, g <= 2 ? 9 : Math.max(2, Math.floor(cap / 2))) * 2;
        q = `比 ${x} 大的下一个双数是？`; a = x + 2; break;
      }
      case 'big': {
        const step = g <= 2 ? 10 : g <= 4 ? 100 : 1000;
        const x = ri(1, Math.max(8, Math.floor(cap / step))) * step, y = step * 3;
        q = `${x} + ${y} = ?`; a = x + y; break;
      }
      case 'frog': {
        const x = ri(2, Math.max(10, cap)), y = ri(2, Math.max(8, cap));
        q = `青蛙从 ${x} 跳 3 格再跳 ${y} 格，到几？`; a = x + 3 + y; break;
      }
      default: {
        const x = ri(2, Math.max(12, cap)), y = ri(2, 9);
        q = `${x} + ${y} = ?`; a = x + y;
      }
    }
    return { q, a };
  }

  function numChoices(answer, count = 4, rnd = Math.random) {
    const set = new Set([answer]);
    let guard = 0;
    while (set.size < count && guard++ < 100) {
      const d = Math.floor(rnd() * 13) - 6;
      set.add(Math.max(0, answer + (d || 1)));
    }
    while (set.size < count) set.add(answer + set.size);
    return shuffle([...set]);
  }

  SM.Kids = { PASTEL, BRIGHT, THEMES, BANK, ANTONYMS, IDIOMS, EN_WORDS, PINYIN, SHAPES, SHAPE_ICON,
    kidBg, kidCard, kidButton, kidTitle, mascot, kidQuestion, setMood, feedback, progress, mathQuestion, numChoices };
})();
