/* 扩展引擎共享工具：儿童界面风格、通用题库与绘图组件 */
(function () {
  const { W, H, C, rand, randInt, choice, shuffle, fillRound, text, centerText, fillBg } = SM;
  const E = SM.Ext;

  const PASTEL = ['#fff7e6', '#eaf7ff', '#f3ecff', '#e9fff3', '#ffeef2', '#fff4e0'];
  const BRIGHT = ['#ff6b6b', '#ffa94d', '#ffd43b', '#51cf66', '#4dabf7', '#b197fc', '#f06595', '#20c997'];

  function kidBg(ctx, idx = 0) {
    fillBg(ctx, PASTEL[idx % PASTEL.length]);
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    for (let i = 0; i < 12; i++) {
      const x = (i * 137 + 40) % W, y = (i * 89 + 30) % H;
      ctx.beginPath(); ctx.arc(x, y, 12 + (i % 3) * 6, 0, 7); ctx.fill();
    }
  }
  function kidCard(ctx, x, y, w, h, fill = '#ffffff', stroke = '#d7e2f5', r = 16, lw = 2) {
    fillRound(ctx, x, y, w, h, r, fill, stroke, lw);
  }
  function kidButton(ctx, x, y, w, h, label, color = BRIGHT[0], size = 20, active = true) {
    fillRound(ctx, x, y, w, h, 14, active ? color : '#d6deec', active ? 'rgba(0,0,0,.12)' : '#c3cde0', 2);
    text(ctx, label, x + w / 2, y + h / 2, size, active ? '#ffffff' : '#7c8aa5', 'center', '800');
  }
  function kidTitle(ctx, title, sub = '', color = '#364a72') {
    text(ctx, title, 20, 28, 20, color, 'left', '800');
    if (sub) text(ctx, sub, W - 20, 28, 13, '#7889aa', 'right', '600');
  }
  function feedback(g, ok, msg = '', combo = 0) {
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
  function progress(ctx, cur, total, color = '#51cf66') {
    const w = W - 40;
    fillRound(ctx, 20, H - 26, w, 10, 5, '#e2e9f5');
    fillRound(ctx, 20, H - 26, Math.max(0, w * clamp(cur / Math.max(1, total), 0, 1)), 10, 5, color);
  }
  const clamp = SM.clamp;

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

  // 生成数学题：返回 {q, a, choices?}
  function mathQuestion(topic, rnd = Math.random) {
    const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    let q, a;
    switch (topic) {
      case 'add5': case 'add10': { const m = topic === 'add5' ? 5 : 10, x = ri(1, m), y = ri(1, m - x || 1); q = `${x} + ${y} = ?`; a = x + y; break; }
      case 'sub5': case 'sub10': { const m = topic === 'sub5' ? 5 : 10, x = ri(2, m), y = ri(1, x); q = `${x} − ${y} = ?`; a = x - y; break; }
      case 'add20': { const x = ri(6, 14), y = ri(6, 9); q = `${x} + ${y} = ?`; a = x + y; break; }
      case 'sub20': { const x = ri(11, 20), y = ri(3, 9); q = `${x} − ${y} = ?`; a = x - y; break; }
      case 'add100': { const x = ri(1, 8) * 10, y = ri(1, 9 - x / 10 || 1) * 10; q = `${x} + ${y} = ?`; a = x + y; break; }
      case 'mul25': { const x = ri(2, 5), y = ri(2, 9); q = `${x} × ${y} = ?`; a = x * y; break; }
      case 'mul69': { const x = ri(6, 9), y = ri(2, 9); q = `${x} × ${y} = ?`; a = x * y; break; }
      case 'div': { const y = ri(2, 9), a0 = ri(2, 9); q = `${y * a0} ÷ ${y} = ?`; a = a0; break; }
      case 'compare': { const x = ri(1, 99), y = ri(1, 99); q = `${x} ○ ${y}，应填？`; a = ['<', '>', '='][Math.sign(x - y) + 1]; return { q, a, choices: ['<', '>', '='] }; }
      case 'make10': { const x = ri(1, 9); q = `${x} + ? = 10`; a = 10 - x; break; }
      case 'pattern': { const d = ri(2, 5), s = ri(1, 12); q = `${s}, ${s + d}, ${s + 2 * d}, ${s + 3 * d}, ?`; a = s + 4 * d; break; }
      case 'clock': { const h = ri(1, 12), m = choice([0, 30]); q = m ? `时钟指向 ${h}:30，是几点半？` : `时针指向 ${h}，分针指向 12，是几点？`; a = m ? `${h}点半` : `${h}点`; return { q, a, choices: shuffle([`${h}点`, `${h}点半`, `${(h % 12) + 1}点`, `${(h % 12) + 1}点半`]) }; }
      case 'money': { const x = ri(1, 9), y = ri(1, 9); q = `一支铅笔 ${x} 元，一块橡皮 ${y} 元，一共几元？`; a = x + y; break; }
      case 'parity': { const x = ri(1, 50); q = `${x} 是？`; a = x % 2 ? '单数' : '双数'; return { q, a, choices: ['单数', '双数'] }; }
      case 'split': { const s = ri(5, 15), x = ri(1, s - 1); q = `${s} 可以分成 ${x} 和几？`; a = s - x; break; }
      case 'addblank': { const x = ri(1, 15), a0 = ri(1, 15); q = `${x} + ? = ${x + a0}`; a = a0; break; }
      case 'subblank': { const x = ri(5, 20), a0 = ri(1, x); q = `${x} − ? = ${x - a0}`; a = a0; break; }
      case 'chain': { const x = ri(2, 9), y = ri(2, 9), z = ri(1, 8); q = `${x} + ${y} − ${z} = ?`; a = x + y - z; break; }
      case 'double': { const x = ri(2, 9); q = `${x} 的 2 倍是多少？`; a = x * 2; break; }
      case 'square': { const x = ri(2, 9); q = `${x} × ${x} = ?`; a = x * x; break; }
      case 'mix': { return mathQuestion(choice(['add10', 'sub10', 'add20', 'mul25', 'make10']), rnd); }
      case 'neighbor': { const x = ri(2, 48); q = `${x} 后面的一个数是几？`; a = x + 1; break; }
      case 'sequence': { const s = ri(1, 20); q = `${s}, ${s + 1}, ${s + 2}, ?`; a = s + 3; break; }
      case 'more': { const x = ri(3, 20), y = ri(3, 20); q = `${x} 和 ${y} 中较大的数是？`; a = Math.max(x, y); break; }
      case 'unit': { const x = ri(1, 9); q = `${x} 米 = 多少分米？`; a = x * 10; break; }
      case 'inverse': { const x = ri(4, 15), y = ri(2, 9); q = `? − ${y} = ${x}`; a = x + y; break; }
      case 'countdown': { const x = ri(5, 20); q = `从 ${x} 倒数 3 个数是？`; a = x - 3; break; }
      case 'next': { const x = choice([2, 4, 5, 10]); const s = ri(1, 8) * x; q = `${s}, ${s + x}, ?（每次加 ${x}）`; a = s + 2 * x; break; }
      case 'odd': { const x = ri(1, 9) * 2 - 1; q = `比 ${x} 大的下一个单数是？`; a = x + 2; break; }
      case 'even': { const x = ri(1, 9) * 2; q = `比 ${x} 大的下一个双数是？`; a = x + 2; break; }
      case 'big': { const x = ri(1, 8) * 10; q = `${x} + 30 = ?`; a = x + 30; break; }
      case 'frog': { const x = ri(2, 10), y = ri(2, 8); q = `青蛙从 ${x} 跳 3 格再跳 ${y} 格，到几？`; a = x + 3 + y; break; }
      default: { const x = ri(2, 12), y = ri(2, 9); q = `${x} + ${y} = ?`; a = x + y; }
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

  SM.Kids = { PASTEL, BRIGHT, BANK, ANTONYMS, IDIOMS, EN_WORDS, PINYIN, SHAPES, SHAPE_ICON,
    kidBg, kidCard, kidButton, kidTitle, feedback, progress, mathQuestion, numChoices };
})();
