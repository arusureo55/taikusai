// 調整値。仕様書の初期値。ここだけ直せば難しさを変えられる。
const TUNE = {
  points: [10, 6, 3, 1],
  delayPerPoint: 0.1, delayMax: 3,      // 仕様書の初期値は 0.25 と 8。逆転がほぼ起きないため試作で縮めた
  ability: 0.05,                       // 能力の影響は最大5%
  vault: { time: 60, startDan: 10, maxDan: 26, run: 2.6, approach: 0.75, flight: 0.7, land: 0.75,
    perfect: 0.05, ok: 0.12, narrowFrom: 16, narrow: 0.95, need: 0.5, needStep: 0.03, tapGain: 0.055, leak: 0.02,
    cpu: { easy: [12, 14], normal: [15, 18], hard: [19, 23] } },
  wall: { time: 20, extra: 5, full: 1, exhaustAfter: 0.5, exhaust: 1, braceWin: 0.25, braceCut: 0.7, braceMiss: 0.5, tap: 0.18, tell: 0.5,
    cpu: { easy: { c: [0.5, 0.75], gap: [0.3, 0.7], brace: 0.1 }, normal: { c: [0.8, 1], gap: [0.05, 0.4], brace: 0.3 }, hard: { c: [0.92, 1], gap: [0.02, 0.15], brace: 0.5 } } },
  hurdle: { time: 60, gaps: [1.2, 1.1, 1.0, 0.9, 0.8, 0.7], high: [0, 0, 0, 5, 4, 4], low: 0.45, highAir: 0.6, hold: 0.2, grace: 0.06, safe: 1, misses: 3,
    cpu: { easy: [20, 30], normal: [30, 45], hard: [45, 62] } },
  flag: { wait: [1.5, 4], dist: 20, speed: 7, rise: 0.45, falseStart: 0.5, change: 0.15, dive: [1.5, 2.5], early: 1, late: 0.2,
    cpu: { easy: { r: [0.45, 0.6], d: 0.5 }, normal: { r: [0.3, 0.45], d: 0.7 }, hard: { r: [0.22, 0.32], d: 0.9 } } },
  run: { speed: 5.5, seg: [[15, 1, '平地'], [20, 1.8, '上り坂'], [10, 0.5, '下り坂'], [15, 1, '最後の直線']], max: 100, drain: 8, boost: 1.3, regen: 6, tired: 2, tiredSpeed: 0.6, draft: 2, draftCut: 0.15 },
  beam: { time: 45, len: 30, speed: 1.5, fall: 30, warn: 25, grow: 0.25, mult: [1, 1.2, 1.5], push: 30, lean: 1.3, swipe: 27, redo: 1.5,
    cpu: { easy: [11, 18], normal: [38, 50], hard: [28, 35] } },                      // やさしいは進む距離、ほかは秒
  archery: { time: 10, draw: 1, rings: [[0.2, 10], [0.44, 8], [0.7, 5], [1, 2]], bpm: [80, 140], still: 0.3, stillMax: 0.42, sway: 0.42, wind: 0.24, gain: 2.6,
    cpu: { easy: [8, 16], normal: [18, 26], hard: [28, 38] } },                       // stillMax: 拍が速いとき、止まる時間が1拍に占める割合の上限
  bars: { time: 45, n: 30, beat: 0.9, min: 0.6, faster: 0.955, best: 0.08, ok: 0.18, slip: 1, falls: 3, from: 16, vary: 0.2,
    cpu: { easy: [33, 42], normal: [24, 32], hard: [17, 23] } },
  nine: { time: 45, balls: 12, reload: 1.5, assist: 0.08, speed: [1.1, 4.3], move: 2,
    cpu: { easy: [3, 4], normal: [5, 7], hard: [7, 9] } },
  kick: { time: 8, balls: 6, bend: 0.5, blur: 0.15, wallFrom: 3, keeperFrom: 5, keeper: 3,
    cpu: { easy: [10, 16], normal: [18, 26], hard: [28, 38] } },
  golf: { time: 60, next: 0.8, dist: [8, 20], wind: 1.5, windEvery: 20, last: 10, max: 24, pull: 0.55, roll: 3, shake: 0.05,
    cpu: { easy: [20, 35], normal: [45, 65], hard: [80, 110] } },
  course: { time: 60, lose: 3, falls: 3, sink: 1, jump: 0.2, grip: 4, rest: 0.5, slide: 2,
    cpu: { easy: [50, 72], normal: [50, 64], hard: [40, 48] } }                       // やさしいは進み具合(%)、ほかは秒
};

const TEAMS = [
  { id: 0, name: '競技組', color: 0x1f6dff, css: '#1f6dff', shape: 'circle', note: '本気で記録を狙う', members: [
    { name: '元体操選手', no: 7, a: [80, 45, 55], hair: 'curly', hc: 0x1c1a20 }, { name: '元力士', no: 3, a: [40, 90, 50], hair: 'bun', hc: 0x221d22 },
    { name: '元マラソン選手', no: 9, a: [55, 35, 90], hair: 'short', hc: 0xb98a3a }, { name: '元スキー選手', no: 1, a: [65, 60, 55], hair: 'side', hc: 0x6b3f22 }] },
  { id: 1, name: 'お笑い組', color: 0xff7a1a, css: '#ff7a1a', shape: 'tri', note: '転び方が派手', members: [
    { name: '漫才のボケ', no: 4, a: [60, 50, 70], hair: 'twin', hc: 0x5f3a20 }, { name: '漫才のツッコミ', no: 6, a: [75, 55, 50], hair: 'short', hc: 0x1f1d25 },
    { name: '一発芸人', no: 8, a: [45, 80, 55], hair: 'spike', hc: 0xc9a04a }, { name: 'ものまね芸人', no: 10, a: [50, 45, 85], hair: 'curly', hc: 0x4a2d1b }] },
  { id: 2, name: '音楽組', color: 0x12a558, css: '#12a558', shape: 'square', note: '決めポーズが華やか', members: [
    { name: 'アイドル', no: 5, a: [70, 35, 75], hair: 'side', hc: 0x262744 }, { name: 'ロック歌手', no: 11, a: [60, 75, 45], hair: 'spike', hc: 0x9c2f4a },
    { name: 'ドラマー', no: 12, a: [45, 70, 65], hair: 'short', hc: 0x2a2130 }, { name: '演歌歌手', no: 13, a: [50, 55, 75], hair: 'bun', hc: 0x1d1b22 }] },
  { id: 3, name: 'ドラマ組', color: 0xec1e79, css: '#ec1e79', shape: 'dia', note: '大げさな演技が武器', members: [
    { name: '刑事役の俳優', no: 2, a: [65, 65, 50], hair: 'pony', hc: 0xb98a3a }, { name: '時代劇の剣士', no: 14, a: [80, 55, 45], hair: 'bun', hc: 0x1a181e },
    { name: '子役出身の俳優', no: 15, a: [55, 40, 85], hair: 'twin', hc: 0x70452a }, { name: '悪役の名優', no: 16, a: [40, 85, 55], hair: 'short', hc: 0x7c7c88 }] }
];
// 「色の見分けやすさ」を強調にしたときの配色。起動時に切り替える
try { if ((JSON.parse(localStorage.getItem('star-taiikusai-1') || '{}').set || {}).color === 'safe') [0x0072b2, 0xe69f00, 0x009e73, 0xcc79a7].forEach((c, i) => { TEAMS[i].color = c; TEAMS[i].css = '#' + c.toString(16).padStart(6, '0'); }); } catch (e) {}
const LEVELS = { easy: 'やさしい', normal: 'ふつう', hard: '本気' };
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const abil = (m, i) => 1 + TUNE.ability * clamp((m.a[i] - 50) / 40, -1, 1) ;
