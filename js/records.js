// 種目ごとの記録の決まり。1人用、回し遊び、ルーム対戦のすべてがここを使う。
// 記録は {v, f}。v が大きいほど上位。時間を競う種目は、ゴールすると v = 1000 - 秒、できなければ進んだ量(100以下)。
const REC = (() => {
  const goal = v => v > 200, sec = v => (1000 - v).toFixed(2) + '秒', mid = (r, a) => a[0] + r() * (a[1] - a[0]), C = (id, lv) => TUNE[id].cpu[lv], r2 = x => Math.round(x * 100) / 100;
  const s1 = v => (1000 - v).toFixed(1) + '秒'; // short は画面上の小さな欄に出す短い形
  return {
    vault: { key: (v, f) => v * 100 - f, label: v => v ? v + '段' : '記録なし', fair: v => Number.isInteger(v) && (v === 0 || v >= TUNE.vault.startDan && v <= TUNE.vault.maxDan), cpu: (r, lv) => ({ v: Math.round(mid(r, C('vault', lv))), f: 1 + Math.floor(r() * 3) }) },
    hurdle: { key: (v, f) => Math.round(v * 10) * 10 - f, label: (v, f) => v >= 60 ? '完走 ミス' + f : v.toFixed(1) + '秒', fair: v => v <= 60, cpu: (r, lv) => { const t = Math.min(60, mid(r, C('hurdle', lv))); return { v: Math.round(t * 10) / 10, f: t >= 60 ? Math.floor(r() * 3) : 3 }; } },
    flag: { key: v => v ? -Math.round(v * 100) : -1e6, label: v => v ? v.toFixed(2) + '秒' : '記録なし', fair: v => v === 0 || v >= 2.9, cpu: (r, lv) => { const c = C('flag', lv); return { v: r2(3.45 + mid(r, c.r) + (r() < c.d ? r() * .08 : .3)), f: 0 }; } },
    beam: { key: (v, f) => goal(v) ? Math.round(v * 100) * 100 - f : Math.round(v * 100), label: v => goal(v) ? sec(v) : v.toFixed(1) + 'm', short: v => goal(v) ? s1(v) : Math.floor(v) + 'm', fair: v => v <= 30 || goal(v) && 1000 - v >= 30 / TUNE.beam.speed - .2 && 1000 - v <= 46, cpu: (r, lv) => { const x = r2(mid(r, C('beam', lv))), f = Math.floor(r() * 3); return x > 45 ? { v: r2(20 + Math.min(9.5, (52 - x) * 1.4)), f } : { v: lv === 'easy' ? x : 1000 - x, f }; } },
    archery: { key: (v, f) => v * 1000 - f, label: v => v + '点', fair: v => Number.isInteger(v) && v <= 40, cpu: (r, lv) => ({ v: Math.round(mid(r, C('archery', lv))), f: Math.round(mid(r, [5, 70])) }) },
    bars: { key: (v, f) => goal(v) ? Math.round(v * 100) * 100 : v * 100 - f, label: v => goal(v) ? sec(v) : v + '本', short: v => goal(v) ? s1(v) : v + '本', fair: v => v < 30 || goal(v) && 1000 - v >= 10 && 1000 - v <= 46, cpu: (r, lv) => ({ v: r2(1000 - mid(r, C('bars', lv))), f: 0 }) },
    nine: { key: (v, f) => v * 1000 - (v ? f : 0), label: v => v >= 9 ? '全制覇' : v + 'つ', fair: v => Number.isInteger(v) && v <= 9, cpu: (r, lv) => { const v = Math.round(mid(r, C('nine', lv))); return { v, f: r2(Math.min(45, 20 + r() * 25)) }; } },
    kick: { key: (v, f) => v * 100 + f, label: (v, f) => v + '点 ' + f + '枚', short: v => v + '点', fair: (v, f) => Number.isInteger(v) && v <= 45 && f <= 9, cpu: (r, lv) => { const v = Math.round(mid(r, C('kick', lv))); return { v, f: clamp(Math.round(v / 6.3 + r() - .5), 1, 7) }; } },
    golf: { key: (v, f) => v * 100 + f, label: (v, f) => v + '点 カップイン' + f, short: v => v + '点', fair: v => Number.isInteger(v) && v <= 600, cpu: (r, lv) => { const v = Math.round(mid(r, C('golf', lv))); return { v, f: Math.round(v / 24 + r()) }; } },
    course: { key: (v, f) => goal(v) ? Math.round(v * 100) * 100 - f : Math.round(v * 100) - f / 100, label: v => goal(v) ? sec(v) : ['飛び石', '揺れる丸太', '壁登り', '綱登り'][Math.min(3, Math.floor(v / 25))] + 'まで', short: v => goal(v) ? s1(v) : ['石', '丸太', '壁', '綱'][Math.min(3, Math.floor(v / 25))] + 'まで', fair: v => v <= 100 || goal(v) && 1000 - v >= 19 && 1000 - v <= 61, cpu: (r, lv) => { const x = r2(mid(r, C('course', lv))); return lv === 'easy' ? { v: x, f: 50 } : x > 60 ? { v: 75 + Math.floor(r() * 20), f: 55 } : { v: 1000 - x, f: Math.floor(r() * 2) }; } },
    run: { key: v => -Math.round(v * 100), label: v => v >= 999 ? 'ゴールできず' : v.toFixed(2) + '秒' }
  };
})();
const ALL_EVENTS = ['vault', 'wall', 'hurdle', 'flag', 'beam', 'archery', 'bars', 'nine', 'kick', 'golf', 'course', 'run'];
const NEW_EVENTS = ['beam', 'archery', 'bars', 'nine', 'kick', 'golf', 'course'];
const seededRand = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619); return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// 障害物コースの配置は毎週変わる。日本の暦の月曜で切り替える
const weekNo = () => { const d = new Date(); return Math.floor(((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5 + 3) / 7); };
