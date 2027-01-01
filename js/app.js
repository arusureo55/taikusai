// 画面、入力、大会の進行、記録の保存
const $ = id => document.getElementById(id);
const sym = t => `<span class="sym ${t.shape}" style="--c:${t.css}"></span>`;
const UI = (() => {
  const c = {}; const set = (k, v, f) => { if (c[k] !== v) { c[k] = v; f(v); } }; let sayT;
  const restart = (el, cls) => { el.classList.remove('go'); void el.offsetWidth; if (cls !== undefined) el.className = 'u ' + cls; el.classList.add('go'); };
  const at = (el, p) => { el.hidden = !p; if (p) el.style.transform = `translate(${p[0]}px,${p[1]}px)`; };
  return {
    reset() { for (const k in c) delete c[k]; ['ring', 'mark', 'tug', 'map', 'ban', 'big', 'gauge', 'ecg', 'note', 'steps', 'tag'].forEach(i => $(i).hidden = true); $('ov').getContext('2d').clearRect(0, 0, 9999, 9999); $('shade').style.opacity = $('edge').style.opacity = 0; $('play').classList.remove('lo'); document.querySelectorAll('.zone').forEach(e => e.remove()); UI.sides('左', '右'); UI.side(0); $('chips').innerHTML = ''; $('pop').className = 'u out'; $('pop').textContent = ''; $('flash').className = 'u'; $('say').style.opacity = 0; $('act').className = 'u'; },
    hud(a, b, n) { set('t', a, v => $('ttl').textContent = v); set('s', b, v => $('sub').textContent = v); set('n', n, v => $('num').textContent = v); },
    chips(a) { set('ch', a ? a.join('|') : '', () => $('chips').innerHTML = a ? a.map((x, i) => `<span class="${i === App.me ? 'me' : ''}">${sym(TEAMS[i])}${x}</span>`).join('') : ''); },
    gauge(l, v, mark, col) { const g = $('gauge'); set('gl', l, () => { g.hidden = !l; g.firstElementChild.textContent = l || ''; }); if (!l) return; const [i, b] = g.lastElementChild.children; i.style.width = (clamp(v, 0, 1) * 100).toFixed(1) + '%'; set('gc', col, () => i.style.background = col); set('gm', mark, () => { b.hidden = mark === null; b.style.left = mark * 100 + '%'; }); },
    button(a, b, mode) { set('b', a + '|' + b + mode, () => { $('act').hidden = !a; $('act').className = 'u ' + (mode || ''); if (a) { const o = $('act').firstElementChild; o.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; o.append(s); } } }); if (mode === 'lr') UI.gaugeNote = b; },
    hot(v) { set('hot', v, () => $('act').classList.toggle('hot', v)); },
    lr(d) { const e = $('act').lastElementChild.children[d < 0 ? 0 : 1]; e.classList.add('dn'); setTimeout(() => e.classList.remove('dn'), 70); },
    pop(t, k) { const e = $('pop'); e.textContent = t; e.style.fontSize = t.length > 6 ? Math.max(26, Math.round(340 / t.length)) + 'px' : ''; restart(e, 'out ' + k); },
    say(t) { const e = $('say'); e.textContent = t; e.style.opacity = 1; clearTimeout(sayT); sayT = setTimeout(() => e.style.opacity = 0, 1900); },
    ring(p, u) { at($('ring'), p); if (p) { $('ring').firstElementChild.style.transform = `scale(${(1 + Math.max(-.15, u) * 2.2).toFixed(3)})`; $('ring').classList.toggle('on', Math.abs(u) < .1); } },
    mark(p) { at($('mark'), p); }, banner(t) { set('ban', t, () => { $('ban').hidden = !t; $('ban').textContent = t || ''; if (t) Sfx.warn(); }); },
    big(a, b) { set('big', a + '|' + b, () => { const e = $('big'); e.hidden = !a; if (a) e.innerHTML = `<div class="out">${a}</div>${b ? `<p>${b}</p>` : ''}`; }); },
    tug(v, a, b) { const e = $('tug'), [f, x, y, k] = e.children; e.hidden = false; const p = 50 + clamp(v, -100, 100) / 2; k.style.left = p + '%'; f.style.left = Math.min(50, p) + '%'; f.style.width = Math.abs(p - 50) + '%'; f.style.background = v > 0 ? a.css : b.css; x.style.background = a.css; y.style.background = b.css; },
    map(ps, m) { const e = $('map'); if (e.hidden || e.childElementCount < 2) { e.hidden = false; e.innerHTML = '<em>ゴール</em><s></s>' + m.map(x => `<i style="bottom:calc(16px + (100% - 42px)*${x})"></i>`).join('') + ps.map(p => `<b class="${p[2] ? 'me' : ''}" style="--c:${TEAMS[p[0]].css}"><span class="sym ${TEAMS[p[0]].shape}"></span></b>`).join(''); } [...e.querySelectorAll('b')].forEach((b, i) => b.style.bottom = `calc(16px + (100% - 42px)*${ps[i][1].toFixed(4)})`); },
    flash() { restart($('flash'), ''); },
    sides(a, b) { const e = $('act').lastElementChild.children; e[0].textContent = a; e[1].textContent = b; },
    side(n) { set('sd', n, () => [...$('act').lastElementChild.children].forEach((e, i) => e.classList.toggle('nx', n === 2 || n === (i ? 1 : -1)))); },
    tag(a, p) { const e = $('tag'); at(e, a && p); if (a) set('tg', a, () => { e.innerHTML = ''; const b = document.createElement('b'); b.textContent = a; e.append(b); }); if (a && p) e.style.transform = `translate(calc(${p[0].toFixed(1)}px - 50%),${p[1].toFixed(1)}px)`; },
    note(a) { set('nt', a ? a.join() : '', () => { const e = $('note'); e.hidden = !a; if (a) { e.firstElementChild.style.transform = `rotate(${a[1]}rad)`; e.lastElementChild.textContent = a[0]; } }); },
    steps(a, i) { set('stp', i, () => { const e = $('steps'); e.hidden = false; e.innerHTML = a.map((x, j) => `<span class="${j < i ? 'ok' : j === i ? 'on' : ''}">${x}</span>`).join(''); }); },
    edge(v) { set('eg', v, () => $('edge').style.opacity = v); },
    shade(v, c) { set('sh', v + (c || ''), () => { const e = $('shade'); if (v) e.style.background = c || '#0b1438'; e.style.opacity = v; }); },
    draw(f) { const c = $('ov'), g = c.getContext('2d'), k = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); if (f) f(g, w, h); },
    // 集中線
    speed(v) { if (!v && !c.spd) return; c.spd = v; UI.draw(v ? (g, w, h) => { g.strokeStyle = '#ffffffb0'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 14; i++) { const y = h * (.2 + Math.random() * .6), s = Math.random() < .5; const x = s ? 0 : w; g.moveTo(x, y); g.lineTo(x + (s ? 1 : -1) * w * (.1 + Math.random() * .16), y); } g.stroke(); } : null); },
    // 指で描いた線
    line(a) { UI.draw(a && a.length > 1 ? (g, w, h) => { g.lineCap = g.lineJoin = 'round'; for (const [c, n] of [['#14204a', 15], ['#ffd21a', 9]]) { g.strokeStyle = c; g.lineWidth = n; g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] * w, p[1] * h)); g.stroke(); } const z = a[a.length - 1]; g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(z[0] * w, z[1] * h, 17, 0, 7); g.stroke(); } : null); },
    // 体の傾きを示す半円の目盛り
    arc(a, fall, warn) { UI.draw(a === null ? null : (g, w) => { const x = w / 2, y = 268, r = Math.min(120, w * .31), A = d => -Math.PI / 2 + d * Math.PI / 180 * 1.9, seg = (p, q, c) => { g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, A(p), A(q)); g.stroke(); }; g.lineWidth = 24; seg(-fall - 2, fall + 2, '#14204a'); g.lineWidth = 15; seg(-fall, -warn, '#ff3b3b'); seg(-warn, -12, '#ffd21a'); seg(-12, 12, '#2fc877'); seg(12, warn, '#ffd21a'); seg(warn, fall, '#ff3b3b'); const b = A(clamp(a, -fall, fall)); g.lineCap = 'round'; for (const [c, n] of [['#14204a', 13], ['#fff', 7]]) { g.strokeStyle = c; g.lineWidth = n; g.beginPath(); g.moveTo(x + Math.cos(b) * (r - 34), y + Math.sin(b) * (r - 34)); g.lineTo(x + Math.cos(b) * (r + 10), y + Math.sin(b) * (r + 10)); g.stroke(); } }); },
    // 心電図。u は拍の中の位置、w は止まる時間の割合
    ecg(u, w) { const c = $('ecg'); c.hidden = u === null; $('play').classList.toggle('lo', u !== null); if (u === null) return; const k = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'); if (c.width !== Math.round(W * k)) { c.width = Math.round(W * k); c.height = Math.round(H * k); } g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); const S = W / 2, X0 = W / 2; const hot = Math.abs(u - .5) <= w / 2; for (let n = -1; n < 3; n++) { const x = X0 + (n + .5 - u) * S; g.fillStyle = hot && n === 0 ? '#ffd21a' : '#ffd21a66'; g.fillRect(x - w * S / 2, 5, w * S, H - 10); } g.strokeStyle = '#5cf2a0'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); for (let x = 0; x <= W; x += 2) { const q = (((x - X0) / S + u) % 1 + 1) % 1, y = q < .06 ? -q / .06 * 20 : q < .12 ? -20 + (q - .06) / .06 * 32 : q < .16 ? 12 - (q - .12) / .04 * 12 : q > .9 ? -Math.sin((q - .9) / .1 * Math.PI) * 4 : 0; g[x ? 'lineTo' : 'moveTo'](x, H / 2 + y); } g.stroke(); g.fillStyle = '#fff'; g.fillRect(X0 - 1.5, 3, 3, H - 6); }
  };
})();

const Store = (() => { const K = 'star-taiikusai-1'; let d = { best: {}, set: {}, daily: {}, tour: null, wins: 0, plays: 0 }; try { d = { ...d, ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch (e) {} d.set = { vol: .8, vib: true, q: 'auto', color: 'normal', hand: 'right', net: true, ...d.set }; return { d, save() { try { localStorage.setItem(K, JSON.stringify(d)); } catch (e) {} } }; })();

const DAILY = [['とび箱で15段を跳ぶ', r => r.id === 'vault' && r.raw >= 15], ['ハードルで30秒残る', r => r.id === 'hurdle' && r.raw >= 30], ['壁押しで1回勝つ', r => r.id === 'wall' && r.won], ['フラッグで旗を1本取る', r => r.id === 'flag' && r.won], ['ラストランを走り切る', r => r.id === 'run'], ['とび箱で13段を跳ぶ', r => r.id === 'vault' && r.raw >= 13], ['ハードルで20秒残る', r => r.id === 'hurdle' && r.raw >= 20],
  ['平均台を渡り切る', r => r.id === 'beam' && r.raw > 200], ['アーチェリーで20点取る', r => r.id === 'archery' && r.raw >= 20], ['うんていで30本渡る', r => r.id === 'bars' && r.raw > 200], ['ナインゴールで5つ入れる', r => r.id === 'nine' && r.raw >= 5], ['キックで20点取る', r => r.id === 'kick' && r.raw >= 20], ['ゴルフで40点取る', r => r.id === 'golf' && r.raw >= 40], ['障害物コースで壁まで進む', r => r.id === 'course' && r.raw >= 50]];

const App = (() => {
  const D = Store.d, scr = $('scr'); let ev = null, mode = 'home', paused = false, count = 0, tour = null, solo = null, menu = null, tick = null; let last = performance.now();
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const daily = () => { const d = new Date(); return DAILY[Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5) % DAILY.length]; };
  const app = { me: D.team || 0, level: D.level || 'easy' };
  const show = html => { scr.innerHTML = html; scr.scrollTop = 0; };
  const on = (id, f) => { const e = $(id); if (e) e.onclick = () => { Sfx.init(); Sfx.ui(); f(); }; };
  const each = (sel, f) => scr.querySelectorAll(sel).forEach(e => e.onclick = () => { Sfx.init(); Sfx.ui(); f(e); });
  function leave() { ev = null; $('play').hidden = true; UI.reset(); Sfx.music(0); Sfx.crowd(.05); menu = null; World.cheer(.3); }

  function home() {
    leave(); mode = 'home'; tour = solo = null; app.me = D.team || 0; World.place('stadium'); World.light(0, 1, 0);
    const hs = [[1, 0, -1.02, -.35], [0, 0, 0, .55], [2, 0, 1.02, -.35], [3, 0, .35, -1.15]].map(([t, m, x, z], i) => { const h = World.hero(TEAMS[t], m); h.reset(); h.root.position.set(x, 0, z); return h; });
    World.cam.k = 3; menu = () => { hs.forEach((h, i) => (i === 1 || Math.sin(World.clock * .7 + i * 2) > .1) ? h.cheer(World.clock * .7 + i) : h.idle(World.clock)); const d = World.fit(3.1, 5.6); World.look(Math.sin(World.clock * .3) * .5, 1.7, d + .4, 0, .82, 0); };
    menu(); World.look(0, 1.7, World.fit(3.1, 5.6) + .4, 0, .82, 0, true);
    const q = daily(), done = D.daily[today()];
    show(`<div style="display:flex;justify-content:space-between"><button class="txt" id="rec">記録</button><button class="txt" id="opt">設定</button></div><h1 class="out">全力!<br>スター体育祭</h1><div class="sp"></div><div class="pill">今日のお題 ${q[0]}${done ? '(達成)' : ''}</div>
      ${D.tour ? '<button class="btn w" id="cont">前回の続き<small>' + D.tour.i + '種目まで終了</small></button>' : ''}<button class="btn" id="tour">1人で大会<small>コンピューターと5種目で競う</small></button><button class="btn o" id="party">みんなで大会<small>2〜4人。1台でも、離れていても</small></button><button class="btn g" id="solo">記録に挑戦<small>好きな1種目だけ</small></button>`);
    on('tour', team); on('party', together); on('solo', soloMenu); on('rec', records); on('opt', settings); on('cont', () => { tour = D.tour; app.me = tour.me; app.level = tour.level; intro(); });
  }
  function together() { leave(); mode = 'party'; tour = solo = null; home0(); show(`<h2>みんなで大会</h2><div class="sp"></div>${D.set.net ? '<button class="btn o" id="mk">ルームを作る<small>離れた友だちを招待する</small></button><button class="btn o" id="jn">ルームに入る<small>ルームコードを入れる</small></button>' : '<div class="pill">オンライン対戦は設定でオフになっています</div>'}<button class="btn" id="one">この1台で遊ぶ<small>端末を回して2〜4人</small></button><button class="txt" id="back">もどる</button>`); on('mk', () => Online.make()); on('jn', () => Online.door()); on('one', () => Party.setup()); on('back', home); }
  // 種目選び。おまかせか、4種目を自分で選ぶ。坂道ラストランは必ず最後
  const PICKABLE = ALL_EVENTS.filter(e => e !== 'run');
  const okPicks = a => Array.isArray(a) && a.length === 4 && new Set(a).size === 4 && a.every(e => PICKABLE.includes(e));
  const order = a => [...(okPicks(a) ? a : shuffle(PICKABLE).slice(0, 4)), 'run'];
  function choose(now, done) { let p = okPicks(now) ? now.slice() : []; const draw = () => { const y = scr.scrollTop; show(`<h2>種目を選ぶ</h2><div class="pill">4種目を順番に選ぶ。最後は坂道ラストラン</div><div class="g2">${PICKABLE.map(k => `<button class="btn w pk ${p.includes(k) ? 'on' : ''}" data-e="${k}">${p.includes(k) ? `<b>${p.indexOf(k) + 1}</b>` : ''}${EVENT_INFO[k].name}</button>`).join('')}</div><div class="sp"></div><button class="btn" id="ok" ${p.length === 4 ? '' : 'disabled'}>${p.length === 4 ? 'これで決定' : 'あと' + (4 - p.length) + '種目'}</button><button class="txt" id="auto">おまかせにする</button>`); scr.scrollTop = y; each('[data-e]', e => { const k = e.dataset.e; p = p.includes(k) ? p.filter(x => x !== k) : p.length < 4 ? [...p, k] : p; draw(); }); on('ok', () => done(p)); on('auto', () => done(null)); }; draw(); }
  const pickText = a => okPicks(a) ? a.map(k => EVENT_INFO[k].name).join('、') : 'おまかせ(毎回ちがう4種目)';
  function team() {
    leave(); mode = 'team'; World.place('stadium'); let hs = [];
    const line = () => { World.place('stadium'); hs = [0, 1, 2, 3].map(i => { const h = World.hero(TEAMS[app.me], i); h.reset(); h.root.position.set((i - 1.5) * .82, 0, i % 2 ? .1 : -.25); return h; }); }; line();
    menu = () => { hs.forEach((h, i) => i === Math.floor(World.clock / 1.5) % 4 ? h.cheer(World.clock) : h.idle(World.clock)); const d = World.fit(3.5, 5); World.look(0, 1.3, d, 0, -.25, 0); };
    const draw = () => { show(`<h2>チームを選ぶ</h2><div class="sp"></div><div class="teams">${TEAMS.map(t => `<button data-t="${t.id}" class="${t.id === app.me ? 'on' : ''}" style="--c:${t.css}">${sym(t)} ${t.name}<small>${t.note}</small></button>`).join('')}</div>
      <div class="pill">コンピューターの強さ</div><div class="seg">${Object.keys(LEVELS).map(k => `<button data-l="${k}" class="${k === app.level ? 'on' : ''}">${LEVELS[k]}</button>`).join('')}</div><button class="btn w" id="evs" style="font-size:17px">種目を選ぶ<small style="color:#4b5a86">${pickText(D.picks)}</small></button><button class="btn" id="go">大会を始める</button><button class="txt" id="back">もどる</button>`); on('evs', () => choose(D.picks, p => { D.picks = p; Store.save(); draw(); }));
      each('[data-t]', e => { app.me = +e.dataset.t; line(); draw(); }); each('[data-l]', e => { app.level = e.dataset.l; draw(); }); on('back', home);
      on('go', () => { D.team = app.me; D.level = app.level; tour = { me: app.me, level: app.level, i: 0, order: order(D.picks), pts: [0, 0, 0, 0], used: [0, 1, 2, 3].map(() => [0, 0, 0, 0]), mvp: {} }; Store.save(); intro(); }); }; draw();
  }
  function soloMenu() { leave(); mode = 'solo'; home0(); show(`<h2>記録に挑戦</h2><div class="sp"></div><div class="g2">${ALL_EVENTS.map(k => `<button class="btn w" data-e="${k}">${EVENT_INFO[k].name}<small style="color:#4b5a86">${k === 'course' && week() ? '今週 ' + week().label : D.best[k] ? D.best[k].label : 'まだ記録なし'}</small></button>`).join('')}</div><button class="txt" id="back">もどる</button>`); each('[data-e]', e => { solo = e.dataset.e; tour = null; intro(); }); on('back', home); }
  const week = () => D.week && D.week.no === weekNo() ? D.week : null;
  function home0() { World.place('stadium'); const h = World.hero(TEAMS[app.me], 0); h.reset(); menu = () => { h.idle(World.clock); World.look(0, 1.6, 7, 0, .3, 0); }; }
  function records() { leave(); mode = 'rec'; home0(); show(`<h2>記録</h2><div class="card pad li">${ALL_EVENTS.map(k => `<div style="grid-template-columns:1fr auto;padding:3px 10px"><span>${EVENT_INFO[k].name}</span><b>${D.best[k] ? D.best[k].label : 'まだなし'}</b></div>`).join('')}<div style="grid-template-columns:1fr auto;padding:3px 10px"><span>障害物コース 今週</span><b>${week() ? week().label : 'まだなし'}</b></div></div><div class="card pad li"><div style="grid-template-columns:1fr auto"><span>大会で遊んだ回数</span><b>${D.plays}回</b></div><div style="grid-template-columns:1fr auto"><span>総合優勝</span><b>${D.wins}回</b></div><div style="grid-template-columns:1fr auto"><span>達成したお題</span><b>${Object.keys(D.daily).length}個</b></div></div><div class="sp"></div><button class="btn" id="back">もどる</button>`); on('back', home); }
  function settings() { const y = mode === 'set' ? scr.scrollTop : 0; leave(); mode = 'set'; home0(); const S = D.set, seg = (k, o) => `<div class="seg">${o.map(([v, t]) => `<button data-k="${k}" data-v='${JSON.stringify(v)}' class="${S[k] === v ? 'on' : ''}">${t}</button>`).join('')}</div>`, row = (t, h) => `<div><p>${t}</p>${h}</div>`;
    show(`<h2>設定</h2><div class="card pad set">${row('音量', seg('vol', [[0, 'なし'], [.4, '小'], [.8, '大']]))}${row('振動', seg('vib', [[true, 'あり'], [false, 'なし']]))}${row('画質', seg('q', [['auto', '自動'], ['high', 'きれい'], ['low', '軽い']]))}${row('利き手の配置', seg('hand', [['right', '右手'], ['left', '左手']]))}${row('チームの色', seg('color', [['normal', '標準'], ['safe', '見分けやすい']]) + '<p class="on-note" id="colnote" hidden>ページを開き直すと切り替わります</p>')}${row('オンライン対戦', seg('net', [[true, '使う'], [false, '使わない']]))}</div><div class="sp"></div><button class="btn" id="back">もどる</button>`); scr.scrollTop = y;
    each('[data-k]', e => { const k = e.dataset.k, v = JSON.parse(e.dataset.v); if (S[k] === v) return; const set = () => { S[k] = v; apply(); Store.save(); if (k === 'color' && window.starNet) return location.reload(); settings(); if (k === 'color') { const e = $('colnote'); if (e) e.hidden = false; } }; if (k === 'net' && v) guard(set); else set(); }); on('back', home); }
  // 子どもだけでオンラインを有効にできないようにする、保護者向けの確認
  function guard(done) { const a = 12 + Math.floor(Math.random() * 8), b = 6 + Math.floor(Math.random() * 4), d = $('dim'); d.classList.add('on'); d.innerHTML = `<div class="card"><h2 style="box-shadow:none">保護者の方へ</h2><p class="on-note">オンライン対戦を使えるようにします。答えを入れてください。</p><label class="on-f">${a} × ${b} =<input id="gq" inputmode="numeric" autocomplete="off" maxlength="4"></label><p class="on-msg" id="gm"></p><button class="btn" id="g1">決定</button><button class="btn w" id="g2">やめる</button></div>`; on('g1', () => { if (+$('gq').value === a * b) { d.classList.remove('on'); done(); } else $('gm').textContent = '答えがちがいます。'; }); on('g2', () => d.classList.remove('on')); }
  function apply() { const S = D.set; Sfx.set(S.vol, S.vib); $('stage').classList.toggle('left', S.hand === 'left'); World.autoQuality = S.q === 'auto'; const q = S.q === 'low' ? 0 : 2; if (apply.q !== S.q) { apply.q = S.q; World.setQuality(q); } }

  const howTo = id => `<div class="card pad how2"><ol class="how">${EVENT_INFO[id].how.map(x => `<li>${x}</li>`).join('')}</ol><div class="demo ${EVENT_INFO[id].demo}" aria-hidden="true"><i></i></div></div>`;
  function intro() {
    leave(); mode = 'intro'; const id = tour ? tour.order[tour.i] : solo, I = EVENT_INFO[id], T = TEAMS[app.me], used = tour ? tour.used[app.me] : [0, 0, 0, 0];
    let sel = [0, 1, 2, 3].filter(i => used[i] < 2).sort((a, b) => T.members[b].a[I.ab] - T.members[a].a[I.ab])[0];
    World.place('studio'); World.light(0, 1, 0); const hs = T.members.map((_, i) => { const h = World.hero(T, i); h.reset(); return h; }); let pos = sel;
    const order = i => { let d = i - pos; d -= Math.round(d / 4) * 4; return d; };
    menu = dt => { let d = sel - pos; d -= Math.round(d / 4) * 4; pos += d * Math.min(1, (dt || 0) * 9); hs.forEach((h, i) => { const k = order(i); h.root.visible = Math.abs(k) < 1.6; h.root.position.set(k * 1.25, Math.max(0, .16 - Math.abs(k) * .4), -Math.abs(k) * .7); i === sel ? h.pose({ aL: .75, aR: .75, eL: 1.3, eR: 1.3, sL: -.3, sR: -.3, y: Math.sin(World.clock * 3) * .01, mouth: .5 }, .2) : h.idle(World.clock); }); const f = World.fit(1.9, 5.5); World.look(0, 1.4, f, 0, .62, 0); };
    menu(0); World.look(0, 1.3, World.fit(1.9, 5.5), 0, .62, 0, true);
    const draw = () => { const m = T.members[sel], left = 2 - used[sel]; show(`<h2>${tour ? '第' + (tour.i + 1) + '種目 ' : ''}${I.name}</h2>${howTo(id)}${tour && id === 'run' && delay(app.me) ? `<div class="pill">得点差で ${delay(app.me).toFixed(2)}秒 遅れてスタート</div>` : ''}<div class="sp"></div>
      <div class="card pad"><div class="nav"><button id="pv" aria-label="前の選手">‹</button><div><b>${m.name}</b><small>${sym(T)} ${T.name}${tour ? ' 出場 あと' + left + '回' : ''}</small></div><button id="nx" aria-label="次の選手">›</button></div><div class="st">${['瞬発力', 'パワー', '持久力'].map((n, i) => `<span class="${i === I.ab ? 'k' : ''}">${n}</span><div><i style="width:${m.a[i]}%"></i></div>`).join('')}</div></div><button class="btn" id="go">${left ? 'この選手で出る' : 'もう出られません'}</button><button class="txt" id="back">${tour ? '中断してホームへ' : 'もどる'}</button>`);
      on('pv', () => { sel = (sel + 3) % 4; draw(); }); on('nx', () => { sel = (sel + 1) % 4; draw(); }); on('back', () => tour ? home() : soloMenu()); on('go', () => { if (used[sel] < 2) start(id, sel); }); }; draw();
  }
  const delay = t => Math.min(TUNE.delayMax, (Math.max(...tour.pts) - tour.pts[t]) * TUNE.delayPerPoint);
  let cur = null;
  function start(id, sel) {
    leave(); show(''); mode = 'play'; paused = false; const lin = cur && cur.id === id && cur.lin && cur.retry ? cur.lin : TEAMS.map((T, t) => { if (t === app.me) return sel; const u = tour ? tour.used[t] : [0, 0, 0, 0], ok = [0, 1, 2, 3].filter(i => u[i] < 2); return ok.sort((a, b) => T.members[b].a[EVENT_INFO[id].ab] - T.members[a].a[EVENT_INFO[id].ab])[Math.floor(Math.random() * Math.min(2, ok.length))]; });
    cur = { id, sel, lin }; $('play').hidden = false; UI.reset(); World.cheer(.35);
    const heroes = lin.map((m, t) => World.hero(TEAMS[t], m)); Replay.begin(heroes);
    ev = Events[id]({ heroes, me: app.me, level: app.level, solo: !tour, best: D.best[id] && D.best[id].raw, delays: tour ? [0, 1, 2, 3].map(delay) : [0, 0, 0, 0] });
    count = id === 'flag' || id === 'wall' ? .3 : 2.2; app.cd = null; ev.update(0);
  }
  function restart() { if (cur.again) return cur.again(); cur.retry = true; const c = cur; start(c.id, c.sel); }
  // オンライン大会用。種目を online.js の部品で始め、終わったら done に渡す
  function playOnline(id, lin, opt, make, done, again) { leave(); show(''); mode = 'play'; paused = false; cur = { id, sel: lin[app.me], lin, online: done, again }; $('play').hidden = false; UI.reset(); World.cheer(.35); const heroes = lin.map((m, t) => World.hero(TEAMS[t], m)); Replay.begin(heroes); ev = make({ heroes, me: app.me, delays: [0, 0, 0, 0], ...opt }); count = id === 'flag' || id === 'wall' ? .3 : 2.2; app.cd = null; ev.update(0); }
  // スロー再生。画面をタップすると飛ばせる
  function replay(done) { leave(); mode = 'replay'; const go = Replay.play(); let on1 = true; const end = () => { if (!on1) return; on1 = false; menu = null; Replay.stop(); show(''); done(); }; show('<div class="out rp">スロー再生</div><div class="sp"></div><button class="txt" id="rpx">とばす</button>'); replay.end = end; on('rpx', end); menu = dt => { if (!go(dt * .5)) end(); }; go(0); }
  const rpBtn = () => Replay.has ? '<button class="txt" id="rp">もう一度見る</button>' : '';
  function finish() {
    Replay.close();
    if (cur.online) { const e = ev, done = cur.online; leave(); mode = 'online'; return done(e); }
    const e = ev; if (Replay.has) return replay(() => { ev = e; settle(); }); settle();
  }
  function settle() {
    const id = cur.id, I = EVENT_INFO[id], res = ev.result(), mine = res.find(r => r.team === app.me); const best = D.best[id]; let isBest = false;
    if ((!tour ? true : id === 'vault' || id === 'hurdle' || NEW_EVENTS.includes(id)) && mine.raw > 0 && (!best || mine.raw > best.raw)) { D.best[id] = { raw: mine.raw, label: mine.label }; isBest = true; }
    if (id === 'course' && mine.raw > 0 && !(week() && week().raw >= mine.raw)) D.week = { no: weekNo(), raw: mine.raw, label: mine.label };
    res.sort((a, b) => b.key - a.key || (tour ? tour.pts[b.team] - tour.pts[a.team] : 0)); const same = (a, b) => a.key === b.key && (id !== 'run' || !tour || tour.pts[a.team] === tour.pts[b.team]);
    res.forEach((r, i) => { r.rank = i && same(r, res[i - 1]) ? res[i - 1].rank : i + 1; });
    const q = daily(), chk = { id, raw: mine.raw, won: id === 'wall' ? (ev.s.wins || []).some(Boolean) : id === 'flag' ? (tour ? ev.s.stage === 1 && (ev.s.mine || mine.rank < 4 && ev.s.order[2] === app.me) : mine.raw > 0) : mine.rank === 1 }; let dl = false; if (!D.daily[today()] && q[1](chk)) { D.daily[today()] = 1; dl = true; }
    const lin = cur.lin; cur.retry = false; cur.lin = null; leave(); mode = 'result';
    if (tour) { res.forEach(r => { r.p = id === 'run' ? 0 : TUNE.points[r.rank - 1]; tour.pts[r.team] += r.p; tour.used[r.team][lin[r.team]]++; const k = r.team + '_' + lin[r.team]; tour.mvp[k] = (tour.mvp[k] || 0) + (id === 'run' ? TUNE.points[r.rank - 1] : r.p); }); tour.i++; D.tour = tour.i < 5 ? tour : null; Store.save(); if (id === 'run') return podium(res); }
    Store.save();
    const view = () => { leave(); mode = 'result'; const top = tour ? res[0].team : app.me, h = World.hero(TEAMS[top], lin[top]); World.place('stadium'); World.light(0, 1, 0); h.reset(); if (!tour || mine.rank === 1) Sfx.win();
    const happy = tour || mine.raw > 0; if (happy) World.confetti(0, 2, 0, 6); menu = () => { happy ? h.cheer(World.clock) : h.sad(World.clock); World.look(0, 1.4, World.fit(2.6, 5), 0, .45, 0); }; World.look(0, 1.4, World.fit(2.6, 5), 0, .45, 0, true);
    const extra = (isBest ? '<div class="pill">自己ベスト更新!</div>' : '') + (dl ? '<div class="pill">今日のお題を達成!</div>' : '');
    if (tour) { show(`<h2>${I.name}の結果</h2><div class="out" style="font-size:54px;text-align:center">${mine.rank}位</div>${extra}<div class="sp"></div><div class="card pad li">${res.map(r => `<div class="${r.team === app.me ? 'me' : ''}">${sym(TEAMS[r.team])}<span>${TEAMS[r.team].name}<br><em>${r.label}</em></span><b>+${r.p}点</b><b>計${tour.pts[r.team]}</b></div>`).join('')}</div>${rpBtn()}<button class="btn" id="nx">${tour.i === 4 ? '最終種目へ' : '次の種目へ'}</button>`); on('nx', intro); }
    else { show(`<h2>${I.name}の記録</h2><div class="out" style="font-size:${mine.label.length > 8 ? 31 : 44}px;text-align:center">${mine.label}</div>${extra}<div class="sp"></div><div class="pill">自己ベスト ${D.best[id] ? D.best[id].label : 'まだなし'}</div>${id === 'course' && week() ? `<div class="pill">今週の記録 ${week().label}</div>` : ''}${rpBtn()}<button class="btn" id="ag">もう一度</button><div class="row"><button class="btn o" id="ch">種目を選ぶ</button><button class="btn w" id="hm">ホーム</button></div>`); const sel = lin[app.me]; on('ag', () => start(id, sel)); on('ch', soloMenu); on('hm', home); }
    on('rp', () => replay(view)); }; view();
  }
  function podium(res) {
    mode = 'podium'; World.place('stadium'); World.light(0, 1.2, 0); D.plays++; const mine = res.find(r => r.team === app.me); if (mine.rank === 1) { D.wins++; Sfx.win(); } else mine.rank < 3 ? Sfx.win() : Sfx.lose(); Store.save(); Sfx.roar(); World.cheer(1);
    const win = res.filter(r => r.rank === 1).map(r => r.team), key = Object.keys(tour.mvp).filter(k => win.includes(+k.split('_')[0])).sort((a, b) => tour.mvp[b] - tour.mvp[a])[0].split('_');
    const P = [[0, 1.1, 0], [-1.25, .7, 0], [1.25, .45, 0], [2.12, 0, .35]]; const hs = res.map((r, i) => { const m = r.team === +key[0] ? +key[1] : cur && r.team === app.me ? cur.sel : 0; const h = World.hero(TEAMS[r.team], m); h.reset(); h.root.position.set(...P[i]); if (i < 3) { const b = World.box(1.22, P[i][1], 1, 0xffffff, P[i][0], P[i][1] / 2, 0, true); b.receiveShadow = true; World.props.add(b, World.box(1.24, .06, 1.02, 0xffdd3d, P[i][0], P[i][1] - .02, 0)); const t = World.mesh(new THREE.PlaneGeometry(.4, .4), new THREE.MeshBasicMaterial({ map: World.textTex(String(r.rank), TEAMS[r.team].css, '#fff', 96, 96, 84) }), P[i][0], P[i][1] / 2 - .02, .505); World.props.add(t); } return h; });
    const cup = new THREE.Group(), gold = World.mat(0xffc928); cup.add(World.cyl(.2, .09, .28, gold, 0, .32, 0, true), World.cyl(.03, .03, .14, gold, 0, .13, 0, true), World.cyl(.12, .14, .07, gold, 0, .035, 0, true)); for (const s of [-1, 1]) { const r = World.mesh(new THREE.TorusGeometry(.09, .02, 8, 18), gold, s * .21, .33, 0); cup.add(r); } World.props.add(cup); World.confetti(0, 3, 0, 60);
    menu = () => { hs.forEach((h, i) => i === 0 ? h.pose({ sL: 2.9, sR: 2.9, aL: -.12, aR: -.12, eL: .15, eR: .15, y: Math.sin(World.clock * 5) * .02, mouth: 1 }, .3) : i < 3 ? h.cheer(World.clock * .8) : h.sad(World.clock)); cup.position.set(0, 1.1 + 1.98 + Math.sin(World.clock * 5) * .02, .03); const d = World.fit(4.9, 7); World.look(Math.sin(World.clock * .4) * .7, 2.1, d, .3, .75, 0); }; menu();
    const me = mine.rank, mt = TEAMS[+key[0]].members[+key[1]];
    show(`<h2>総合優勝 ${win.map(t => sym(TEAMS[t]) + ' ' + TEAMS[t].name).join('・')}</h2><div class="out" style="font-size:40px;text-align:center">${me === 1 ? '優勝おめでとう!' : 'あなたは' + me + '位'}</div><div class="sp"></div><div class="card pad li">${res.map(r => `<div class="${r.team === app.me ? 'me' : ''}">${sym(TEAMS[r.team])}<span>${r.rank}位 ${TEAMS[r.team].name}</span><em>4種目 ${tour.pts[r.team]}点</em><b>${r.label}</b></div>`).join('')}</div><div class="pill">最優秀選手 ${mt.name}</div><button class="txt" id="img">記念画像を保存・共有</button><div class="row"><button class="btn" id="ag">もう一度大会へ</button><button class="btn w" id="hm">ホーム</button></div>`); on('ag', team); on('hm', home); on('img', () => photo(win.map(t => TEAMS[t]), res, mt.name));
  }
  // 表彰台の3D画面に順位を重ねて1枚の画像にする
  async function photo(win, res, mvp) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 1080, H = c.height = 1350, src = $('gl'); World.frame(0, 0); const k = Math.max(W / src.width, 930 / src.height), w = W / k, h = 930 / k; g.drawImage(src, (src.width - w) / 2, Math.max(0, (src.height - h) * .14), w, h, 0, 0, W, 930);
    const F = s => `900 ${s}px "M PLUS Rounded 1c","Hiragino Maru Gothic ProN",sans-serif`, tx = (s, x, y, z, col, al = 'left', o) => { g.font = F(z); g.textAlign = al; if (o) { g.lineJoin = 'round'; g.strokeStyle = '#14204a'; g.lineWidth = o; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); };
    g.fillStyle = '#fff'; g.fillRect(0, 930, W, 420); tx('全力!スター体育祭', W / 2, 105, 84, '#ffd21a', 'center', 22); tx('総合優勝 ' + win.map(t => t.name).join('・'), W / 2, 1010, 58, '#14204a', 'center');
    res.forEach((r, i) => { const x = i % 2 ? 570 : 70, y = 1095 + Math.floor(i / 2) * 82; g.fillStyle = TEAMS[r.team].css; g.fillRect(x, y - 42, 14, 54); tx(r.rank + '位 ' + TEAMS[r.team].name, x + 32, y, 44, '#14204a'); }); const d = new Date(); tx('最優秀選手 ' + mvp, 70, 1290, 34, '#4b5a86'); tx(`${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`, W - 70, 1290, 34, '#4b5a86', 'right');
    const b = await new Promise(r => c.toBlob(r, 'image/png')), name = 'star-taiikusai.png', file = new File([b], name, { type: 'image/png' }), e = $('img'), say = t => { if (e) e.textContent = t; };
    try { const dl = window.claude && claude.use && !window.starNet ? await claude.use('downloads') : null; if (dl) { await dl.save({ filename: name, data: b }); return say('画像を保存しました'); } if (!window.starNet) return say('この画面では保存できません。画面を撮影してください'); if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: '全力!スター体育祭' }); return say('画像を共有しました'); } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); say('画像を保存しました'); } catch (x) { say(x && x.name === 'AbortError' ? '記念画像を保存・共有' : '保存できませんでした。もう一度押してください'); }
  }
  function pause(v) { if (mode === 'play' && cur && cur.online) { if (cur.again) { /* みんなで大会は普通に止められる */ } else { if (v) Online.menu(); return; } } if (mode !== 'play' || paused === v) return; paused = v; const d = $('dim'); d.classList.toggle('on', v); Sfx.hush(v); if (ev) { ev.release(0); if (ev.point) ev.point('cancel'); if (ev.touch) ev.touch('cancel'); } if (!v) return; d.innerHTML = `<div class="card"><h2 style="box-shadow:none">一時停止</h2><button class="btn" id="p1">つづける</button><button class="btn o" id="p2">この種目を最初から</button><button class="btn w" id="p3">${cur.again ? 'やめてホームへ' : tour ? '中断してホームへ' : 'ホームへ'}</button></div>`; on('p1', () => pause(false)); on('p2', () => { pause(false); restart(); }); on('p3', () => { pause(false); cur = null; home(); }); }

  // 入力。競技中は画面のどこを押してもよい
  const pad = $('pad'), P = new Map(); const late = () => clamp((performance.now() - last) / 1000, 0, .04);
  const live = () => mode === 'play' && ev && !paused && count <= 0;
  const down = (x) => { $('act').firstElementChild.classList.add('dn'); if (live()) ev.press(x, late()); }, up = () => { $('act').firstElementChild.classList.remove('dn'); if (ev && !paused) ev.release(late()); };
  pad.addEventListener('pointerdown', e => { Sfx.init(); e.preventDefault(); const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, df = live() && ev.defer && ev.defer(); P.set(e.pointerId, { x: e.clientX, df, x01: x, sw: false }); try { pad.setPointerCapture(e.pointerId); } catch (_) {} if (!df) down(x); ray('down', e); });
  // 指の位置をそのまま使う種目へ渡す。最初に触れた指だけを追う
  let lead = null; const ray = (k, e) => { const r = pad.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (ev && ev.touch && !paused) { if (k !== 'down' || live()) ev.touch(k, e.pointerId, x, y); return; } if (!ev || !ev.point) return; if (k === 'down') { if (lead !== null || !live()) return; lead = e.pointerId; } if (lead !== e.pointerId) return; if (k === 'up') lead = null; if (!paused) ev.point(k, x, y * r.height / r.width, x, y); };
  pad.addEventListener('pointermove', e => { const p = P.get(e.pointerId); if (!p) return; ray('move', e); const d = e.clientX - p.x; if (Math.abs(d) > 26) { p.x = e.clientX; p.sw = true; if (live()) ev.swipe(d); } });
  const end = e => { const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); ray('up', e); if (mode === 'replay') return replay.end(); if (p.df && !p.sw && e.type === 'pointerup') down(p.x01); if (!P.size) up(); };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => { if (mode !== 'play') return; if (e.key === 'Escape' || e.key === 'p') return pause(!paused); if (paused || e.repeat) { if (!paused && e.key === ' ') e.preventDefault(); return; } const L = e.key === 'ArrowLeft', R = e.key === 'ArrowRight'; if (L || R) { e.preventDefault(); if (cur.id === 'flag' || cur.id === 'beam') { if (live()) ev.swipe(L ? -1 : 1); } else down(L ? .2 : .8); } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); Sfx.init(); down(.5); } });
  addEventListener('keyup', e => { if (mode === 'play' && [' ', 'Enter', 'ArrowLeft', 'ArrowRight'].includes(e.key)) up(); });
  $('pause').onclick = () => pause(true); document.addEventListener('visibilitychange', () => { if (document.hidden) mode === 'play' ? pause(true) : Sfx.hush(true); else if (!paused) Sfx.hush(false); });

  function step(dt) {
    if (mode === 'play' && ev) { if (count > 0) { count -= dt; const n = count > .25 ? Math.ceil((count - .2) / .667) : 0; if (count < 2.1 && cur.id !== 'flag' && cur.id !== 'wall' && n !== app.cd) { app.cd = n; if (n) { UI.big(n); Sfx.count(); } } if (count <= 0) { if (cur.id !== 'flag' && cur.id !== 'wall') { UI.big(null); if (cur.id !== 'run' || !tour) { UI.pop('スタート!', 'best'); Sfx.go(); } } if (cur.id !== 'hurdle') Sfx.music(cur.id === 'run' ? 152 : cur.id === 'flag' ? 0 : 132); } ev.update(0); } else { const q = dt * (ev.slow || 1); ev.update(q); Replay.tick(q); if (ev.over) finish(); } }
    else if (menu) menu(dt);
  }
  function frame(now) { requestAnimationFrame(frame); const real = (now - last) / 1000; last = now; const dt = clamp(real, 0, .05); if (!app.manual) { if (!paused) step(dt); Sfx.tick(); World.frame(paused ? 0 : dt * (ev && ev.slow || 1), mode === 'play' ? real : 0); } }
  Object.defineProperties(app, Object.getOwnPropertyDescriptors({ home, start, step, pause, intro, team, get ev() { return ev; }, get mode() { return mode; }, get tour() { return tour; }, set tour(v) { tour = v; }, get count() { return count; } }));
  app.curId = () => cur && cur.id;
  app.startSolo = id => { solo = id; tour = null; start(id, 0); };
  // 終わった種目から記録 {v, f} を取り出す。回し遊びとルーム対戦で使う
  const extract = (id, e, t) => { if (e.rec) { const [v, f] = e.rec(); return { v, f }; } const s = e.s; if (id === 'vault') return { v: s.best, f: s.fails }; if (id === 'hurdle') return { v: e.result().find(x => x.team === t).raw, f: e.ps[0].miss }; if (id === 'flag') { const b = Math.min(...s.runs); return { v: b < 90 ? Math.round(b * 100) / 100 : 0, f: 0 }; } return { v: Math.round(s.me.fin * 100) / 100, f: 0 }; };
  // 選手を選ぶ3Dの回転台
  const carousel = (T, get) => { World.place('studio'); World.light(0, 1, 0); const hs = T.members.map((_, i) => { const h = World.hero(T, i); h.reset(); return h; }); let pos = get(); menu = dt => { const sel = get(); let d = sel - pos; d -= Math.round(d / 4) * 4; pos += d * Math.min(1, (dt || 0) * 9); hs.forEach((h, i) => { let k = i - pos; k -= Math.round(k / 4) * 4; h.root.visible = Math.abs(k) < 1.6; h.root.position.set(k * 1.25, Math.max(0, .16 - Math.abs(k) * .4), -Math.abs(k) * .7); h.idle(World.clock); }); World.look(0, 1.4, World.fit(1.9, 5.5), 0, .62, 0); }; menu(0); };
  const statHtml = (m, ab) => `<div class="st">${['瞬発力', 'パワー', '持久力'].map((n, i) => `<span class="${i === ab ? 'k' : ''}">${n}</span><div><i style="width:${m.a[i]}%"></i></div>`).join('')}</div>`;
  app.kit = { extract, carousel, statHtml, set mode(v) { mode = v; },  choose, order, pickText, howTo, okPicks, replay, rpBtn, apply, home0 };
  app.online = { show, on, leave, podium, play: playOnline, menu: f => { menu = f; f(0); }, mode: m => { mode = m; } };
  // ホーム画面に追加したときの名前とアイコン。自分で置いた場所でだけ使う
  if (window.starNet) for (const [r, h] of [['manifest', 'manifest.json'], ['icon', 'icon.png'], ['apple-touch-icon', 'icon.png']]) { const l = document.createElement('link'); l.rel = r; l.href = h; document.head.append(l); }
  apply(); (document.fonts && document.fonts.load ? Promise.race([document.fonts.load('900 40px "M PLUS Rounded 1c"', '0123456789'), new Promise(r => setTimeout(r, 1500))]) : Promise.resolve()).catch(() => {}).then(() => { $('load').remove(); app.home(); const m = /^#room-([A-Za-z0-9]{6})$/.exec(location.hash); if (m && D.set.net) Online.door(m[1].toUpperCase()); requestAnimationFrame(t => { last = t; frame(t); }); });
  return app;
})();
