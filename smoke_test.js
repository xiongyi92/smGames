/* 全量无头冒烟测试：33060 款 × 三档难度 */
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ROOT = __dirname;

const noop = () => {};
const ctx = new Proxy({}, {
  get(t, p) {
    if (p === 'measureText') return (s) => ({ width: String(s).length * 10 });
    if (p === 'createLinearGradient' || p === 'createRadialGradient' || p === 'createPattern')
      return () => ({ addColorStop: noop });
    if (p in t) return t[p];
    return noop;
  },
  set(t, p, v) { t[p] = v; return true; },
});
const canvas = { width: 640, height: 480, getContext: () => ctx, style: {}, addEventListener: noop };
global.window = global;
global.document = { addEventListener: noop, getElementById: () => null, createElement: () => ({ style: {}, getContext: () => ctx }) };
global.requestAnimationFrame = () => 0;
global.cancelAnimationFrame = noop;
global.addEventListener = noop;
global.scrollTo = noop;
global.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
global.devicePixelRatio = 1;

const files = [
  'static/js/engine.js', 'static/js/ext/fx_layer.js', 'static/js/voice.js', 'static/js/ext/shared.js',
  'static/js/ext/general1.js', 'static/js/ext/general2.js',
  'static/js/ext/kids1.js', 'static/js/ext/kids2.js',
  'static/js/ext/edu_data.js', 'static/js/ext/edu_phys.js', 'static/js/ext/edu_phys2.js', 'static/js/ext/edu_chem.js',
  'static/js/ext/edu_chinese.js', 'static/js/ext/edu_math.js', 'static/js/ext/edu_art.js',
  'static/js/ext/edu_science.js', 'static/js/ext/edu_bio_data.js', 'static/js/ext/edu_bio.js',
  'static/js/ext/word.js',
  'static/js/games/pack-action.js', 'static/js/games/pack-puzzle.js', 'static/js/games/pack-memory.js',
  'static/js/games/pack-reflex.js', 'static/js/games/pack-strategy.js', 'static/js/games/pack-casual.js',
  'static/js/rules.js',
];
for (const f of files) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), { filename: f });
}
const SM = global.SM;
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, 'games.json'), 'utf8'));
const registered = SM.registerDynamic(catalog);
console.log(`目录 ${catalog.length} 款，已动态注册 ${registered}，引擎实例总数 ${SM.ids().length}`);

let errors = 0, cases = 0, ruleErrors = 0, eduCelebrate = 0;
const errorSamples = [];
function fail(msg) {
  errors++;
  if (errorSamples.length < 25) errorSamples.push(msg);
}
const diffs = ['easy', 'normal', 'hard'];
for (const diff of diffs) {
  SM.setDifficulty(diff);
  for (const item of catalog) {
    cases++;
    let g;
    try {
      // 规则校验
      const r = SM.Rules.forGame(item, diff);
      if (!r || !r.goal || !Array.isArray(r.steps) || !r.controls || !r.win || !r.diffTip)
        throw new Error('规则不完整');
      if (item.category.startsWith('edu-') && !r.goal.trim()) throw new Error('学科规则目标为空');
    } catch (e) { ruleErrors++; fail(`[规则 ${diff} ${item.id}] ${e.message}`); }
    try {
      g = SM.create(item.id, canvas, {
        onScore: noop, onHint: noop, onFinish: (score, win, msg) => {
          if (typeof score !== 'number' || typeof win !== 'boolean') throw new Error('结算参数错误');
        },
      });
      SM.Fx.announce('🎮', item.name);
      g.start();
      g.render(ctx);
      g.update(0.016);
      g.render(ctx);
      if (g.rules) { g.showRules(); g.render(ctx); g.hideRules(); }
      g.pointer('down', 100, 150, 0);
      g.pointer('move', 200, 250, 0);
      g.pointer('up', 200, 250, 0);
      for (const k of ['1', '2', '3', '4', 'space', 'left', 'right', 'up', 'down', 'enter']) {
        if (g.onKeyDown) g.onKeyDown(k);
      }
      g.update(0.05);
      g.render(ctx);
      if (g.celebrate) {
        g.celebrate();
        g.update(0.016);
        g.render(ctx);
        g._updateFx && g._updateFx(0.016);
        g._renderFx && g._renderFx(ctx);
        if (item.category.startsWith('edu-')) eduCelebrate++;
      }
      g.dispose();
    } catch (e) {
      fail(`[${diff} ${item.id} ${item.engine || 'classic'}] ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`);
      try { g && g.dispose && g.dispose(); } catch (_) {}
    }
  }
  console.log(`难度 ${diff} 完成，累计用例 ${cases}，错误 ${errors}`);
}
console.log('--- 结果 ---');
console.log(`总用例: ${cases}，运行错误: ${errors}，规则错误: ${ruleErrors}，学科庆祝动效覆盖: ${eduCelebrate}`);
if (errorSamples.length) console.log(errorSamples.join('\n'));
process.exit(errors ? 1 : 0);
