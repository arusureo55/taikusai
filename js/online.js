// オンライン大会(ルーム対戦)。合言葉の部屋に2〜4人で集まり、5種目を同時に競う。
// 通信は claude の room 機能だけを使う。各自が「自分の今の状態」を流し、進行役(部屋を作った人。抜けたら次の人)が
// 進行と採点をまとめて g として流す。届いた値はほかの人の入力なので、必ず clean を通してから使う。
const Online = (() => {
  const EV = ['vault', 'wall', 'hurdle', 'flag', 'run'], TEAM4 = [0, 1, 2, 3], NEED = 2, AWAY = 8000, BEAT = 4000, STALE = 14000, now = () => performance.now();
  const LIMIT = { vault: 100, wall: 60, hurdle: 85, flag: 60, run: 100, pick: 60, res: 30, end: 60 }; // 秒。待つ上限
  const WALL_TELL = 0.45; // 相手の押しが届いてから当たるまで。通信の遅れがあっても踏ん張れるようにする
  let cap = null, R = null, H = null, me = null, g = null, st = {}, off = [], timer = 0, view = '', since = 0, seen = {}, memo = {}, key = '', keep = null, downAt = 0, fail = '', busy = false, beat = 0, beatAt = 0;

  /* ---------- 小さな道具 ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const int = (v, a, b, d) => Number.isInteger(v) && v >= a && v <= b ? v : d;
  const num = (v, a, b, d) => typeof v === 'number' && isFinite(v) && v >= a && v <= b ? v : d;
  const nick = s => String(typeof s === 'string' ? s : '').replace(/[\p{C}\s]+/gu, ' ').trim().slice(0, 8);
  const hash = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (const ch of s) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return [(a >>> 0), (b >>> 0)]; };
  const seeded = s => { let a = hash(s)[0]; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const word = s => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
  const roomName = s => 'sp-' + hash('taiikusai:' + word(s)).map(n => n.toString(36)).join('-');
  const newId = () => Array.from({ length: 10 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
  const store = { get(k) { try { return sessionStorage.getItem('star-on-' + k) || ''; } catch (e) { return ''; } }, set(k, v) { try { sessionStorage.setItem('star-on-' + k, v); } catch (e) {} } };

  /* ---------- 届いた値の点検 ---------- */
  const cleanSt = x => { if (!x || typeof x !== 'object' || typeof x.k !== 'string') return {}; const o = { k: x.k.slice(0, 40), y: x.y === true, m: int(x.m, 0, 3, -1) };
    if (x.r && typeof x.r === 'object') o.r = { v: num(x.r.v, 0, 999, 0), f: int(x.r.f, 0, 99, 0), win: int(x.r.win, 0, 3, -1) };
    if (Array.isArray(x.p)) o.p = x.p.slice(0, 4).map(v => num(v, 0, 999, 0));
    if (x.w && typeof x.w === 'object') { const w = x.w; o.w = { q: (Array.isArray(w.q) ? w.q : []).slice(-12).filter(a => Array.isArray(a) && int(a[0], 1, 9999, 0)).map(a => [a[0], num(a[1], 0, 1, 0)]), rn: int(w.rn, 0, 9999, 0), rs: num(w.rs, 0, 9999, 0), br: int(w.br, 0, 999, 0), h: w.h === true, win: int(w.win, 0, 3, -1), ko: w.ko === true, ext: w.ext === true }; }
    return o; };
  const grid = (a, hi) => TEAM4.map(t => TEAM4.map(i => int(Array.isArray(a) && Array.isArray(a[t]) ? a[t][i] : 0, 0, hi, 0)));
  const PH = ['lobby', 'pick', 'go', 'res', 'end'], isPid = p => typeof p === 'string' && /^[a-z0-9]{10}$/.test(p);
  const cleanG = x => { if (!x || typeof x !== 'object' || !PH.includes(x.ph) || !int(x.rev, 1, 1e9, 0) || !isPid(x.h)) return null; const o = { rev: x.rev, h: x.h, ph: x.ph }; if (x.ph === 'lobby') return o;
    const seats = (Array.isArray(x.seats) ? x.seats : []).slice(0, 4).filter(s => Array.isArray(s) && isPid(s[0]) && int(s[1], 0, 3, -1) >= 0).map(s => [s[0], s[1], nick(s[2])]); if (new Set(seats.map(s => s[1])).size !== seats.length || !seats.length) return null;
    if (!Array.isArray(x.order) || x.order.length !== 5 || new Set(x.order).size !== 5 || !x.order.every(e => EV.includes(e))) return null;
    const pair = m => Array.isArray(m) && m.length === 2 && m.every(p => Array.isArray(p) && p.length === 2) && new Set(m.flat()).size === 4 && m.flat().every(t => int(t, 0, 3, -1) >= 0);
    Object.assign(o, { seed: String(x.seed).slice(0, 12), lv: LEVELS[x.lv] ? x.lv : 'easy', i: int(x.i, 0, 4, 0), w: int(x.w, 0, 1, 0), order: x.order.slice(), seats, pts: TEAM4.map(t => int(Array.isArray(x.pts) ? x.pts[t] : 0, 0, 99, 0)), used: grid(x.used, 9), mvp: grid(x.mvp, 99), lin: TEAM4.map(t => int(Array.isArray(x.lin) ? x.lin[t] : 0, 0, 3, 0)), m: pair(x.m) ? x.m.map(p => p.slice()) : null, res: null });
    if (Array.isArray(x.res) && x.res.length === 4 && new Set(x.res.map(r => r && r[0])).size === 4 && x.res.every(r => Array.isArray(r) && int(r[0], 0, 3, -1) >= 0)) o.res = x.res.map(r => [r[0], int(r[1], 1, 4, 4), int(r[2], 0, 10, 0), num(r[3], 0, 999, 0), int(r[4], 0, 99, 0)]);
    if ((o.ph === 'res' || o.ph === 'end') && !o.res) return null; if (o.ph === 'go' && o.order[o.i] === 'wall' && !o.m) return null; return o; };

  /* ---------- 部屋の人 ---------- */
  function players() { const by = {}; if (!R) return []; for (const p of R.peers()) { if (p.kind === 'agent') continue; const d = p.sameTab ? me && { ...me, st, g } : p.presence || {}; if (!d || !isPid(d.pid) || (!p.sameTab && Date.now() - p.updatedAt > STALE)) continue; // 合図が途絶えた人は数えない
    const o = { pid: d.pid, o: int(d.o, 1, 9999, 9999), t: int(d.t, 0, 3, 0), nk: nick(d.nk), lv: LEVELS[d.lv] ? d.lv : 'easy', st: cleanSt(d.st), g: cleanG(d.g), mine: p.sameTab, at: p.updatedAt || 0 }; const q = by[o.pid]; if (!q || (!q.mine && (o.mine || o.at > q.at))) by[o.pid] = o; } return Object.values(by).sort((a, b) => a.o - b.o || (a.pid < b.pid ? -1 : 1)); }
  const here = pid => seen[pid] !== undefined && now() - seen[pid] < AWAY;
  const keyOf = x => x.ph === 'lobby' ? 'lobby' : [x.seed, x.i, x.ph, x.w].join('.');
  const stOf = pid => { const s = memo[pid]; return s && s.k === key ? s : { m: -1 }; };
  const seatOf = t => g.seats.find(s => s[1] === t);
  const ev = () => g.order[g.i];
  const send = patch => { if (!R) return; R.presence(patch).catch(e => { if (e && /revoked|not_granted|capability|not_permitted/.test(e.code)) lost(); }); };
  const pub = p => { Object.assign(st, p); send({ st: { ...st } }); };
  const setG = x => { g = x; send({ g }); };

  /* ---------- 採点(全員が同じ計算をできるよう、CPU の記録は種から作る) ---------- */
  const R2 = (r, a, b) => a + r() * (b - a);
  const hTimes = () => { const T = TUNE.hurdle, a = [1.6]; while (a[a.length - 1] < T.time + 3) { const t = a[a.length - 1]; a.push(t + T.gaps[clamp(Math.floor(t / 10), 0, 5)]); } return a; };
  function cpu(id, t) { const r = seeded([g.seed, g.i, id, t].join(':')), m = TEAMS[t].members[g.lin[t]];
    if (id === 'vault') { const c = TUNE.vault.cpu[g.lv]; return { v: Math.round(R2(r, c[0] - .49, c[1] + .49)), f: 1 + Math.floor(r() * 3) }; }
    if (id === 'hurdle') { const T = TUNE.hurdle, end = R2(r, ...T.cpu[g.lv]), ts = hTimes(), bad = []; let last = ts.findIndex(x => x >= end); if (end < T.time) { const a = 1 + Math.floor(r() * (last / 2 - 2)); bad.push(a, a + 3 + Math.floor(r() * Math.max(1, last - a - 6)), last); return { v: Math.min(60, Math.round((ts[last] + T.grace) * 10) / 10), f: 3, bad }; } const n = Math.floor(r() * 3); for (let i = 0; i < n; i++) bad.push(5 + i * 20 + Math.floor(r() * 18)); return { v: 60, f: n, bad }; }
    if (id === 'flag') { const c = TUNE.flag.cpu[g.lv]; return { v: Math.round((3.45 / abil(m, 0) + R2(r, ...c.r) + (r() < c.d ? r() * .08 : .3)) * 100) / 100, f: 0 }; }
    if (id === 'run') return { v: Math.round((delay(t) + { easy: 53.3, normal: 52.6, hard: 51.6 }[g.lv] + R2(r, -.7, 1.7)) * 100) / 100, f: 0 };
    return { v: 0, f: 0 }; }
  const delay = t => Math.min(TUNE.delayMax, (Math.max(...g.pts) - g.pts[t]) * TUNE.delayPerPoint);
  // ありえない記録は受け取らない
  const fair = (id, t, r) => { const v = r.v, ok = id === 'vault' ? Number.isInteger(v) && (v === 0 || (v >= TUNE.vault.startDan && v <= TUNE.vault.maxDan)) : id === 'hurdle' ? v <= TUNE.hurdle.time : id === 'flag' ? v === 0 || v >= 2.9 : v >= delay(t) + World.total / (TUNE.run.speed * TUNE.run.boost) - .1; return ok ? { v, f: r.f } : { v: id === 'run' ? 999 : 0, f: 0 }; };
  const rankKey = (id, r) => id === 'vault' ? r.v * 100 - r.f : id === 'hurdle' ? Math.round(r.v * 10) * 10 - r.f : id === 'flag' ? (r.v ? -Math.round(r.v * 100) : -1e6) : -Math.round(r.v * 100);
  const label = (id, r, rank) => id === 'vault' ? (r.v ? r.v + '段' : '記録なし') : id === 'hurdle' ? (r.v >= 60 ? '完走 ミス' + r.f : r.v.toFixed(1) + '秒') : id === 'flag' ? (r.v ? r.v.toFixed(2) + '秒' : '記録なし') : id === 'run' ? (r.v >= 999 ? 'ゴールできず' : r.v.toFixed(2) + '秒') : ['優勝', '準優勝', '3位決定戦 勝ち', '3位決定戦 負け'][rank - 1];
  function score(rows) { const id = ev(), pts = g.pts.slice(), used = g.used.map(a => a.slice()), mvp = g.mvp.map(a => a.slice()), run = id === 'run';
    rows.sort((a, b) => b.key - a.key || (run ? g.pts[b.team] - g.pts[a.team] : 0)); rows.forEach((r, i) => { const q = rows[i - 1]; r.rank = q && q.key === r.key && (!run || g.pts[q.team] === g.pts[r.team]) ? q.rank : i + 1; });
    rows.forEach(r => { const p = TUNE.points[r.rank - 1]; if (!run) pts[r.team] += p; used[r.team][g.lin[r.team]]++; mvp[r.team][g.lin[r.team]] += p; r.p = run ? 0 : p; });
    step({ ph: run ? 'end' : 'res', pts, used, mvp, res: rows.map(r => [r.team, r.rank, r.p, r.v, r.f]) }); }

  /* ---------- 進行役の仕事 ---------- */
  const step = p => { setG({ ...g, ...p, rev: g.rev + 1, h: me.pid }); };
  const best = (t, id) => TEAM4.filter(i => g.used[t][i] < 2).sort((a, b) => TEAMS[t].members[b].a[EVENT_INFO[id].ab] - TEAMS[t].members[a].a[EVENT_INFO[id].ab]);
  function lead() {
    const id = ev(), el = (now() - since) / 1000, act = g.seats.filter(s => here(s[0]));
    if (g.ph === 'pick') { if (!act.every(s => stOf(s[0]).y) && el < LIMIT.pick) return; const r = seeded(g.seed + ':lin' + g.i); const lin = TEAM4.map(t => { const s = seatOf(t), b = best(t, id), m = s ? stOf(s[0]).m : -1; if (s) return b.includes(m) ? m : b[0]; return b[Math.floor(r() * Math.min(2, b.length))]; }); const m = mix(TEAM4, seeded(g.seed + ':wall')); step({ ph: 'go', lin, w: 0, m: id === 'wall' ? [[m[0], m[1]], [m[2], m[3]]] : null }); }
    else if (g.ph === 'go' && id === 'wall') { const out = g.m.map((m, n) => { const hs = g.seats.filter(s => m.includes(s[1])), coin = m[seeded([g.seed, g.w, n, 'coin'].join(':'))() < .5 ? 0 : 1]; if (!hs.length) return coin; const ok = hs.filter(s => here(s[0])); if (!ok.length) return hs.length === 1 ? m.find(t => t !== hs[0][1]) : coin; const j = ok.map(s => stOf(s[0]).r).find((r, i) => r && m.includes(r.win) && (ok[i] === hs[0] || ok.length === 1)); return j ? j.win : el > LIMIT.wall ? coin : -1; });
      if (out.includes(-1)) return; const lose = g.m.map((m, n) => m.find(t => t !== out[n])); if (g.w === 0) step({ w: 1, m: [out, lose] }); else score([out[0], lose[0], out[1], lose[1]].map((team, i) => ({ team, key: 4 - i, v: 0, f: 0 }))); }
    else if (g.ph === 'go') { const rows = []; for (const t of TEAM4) { const s = seatOf(t); let r; if (!s) r = cpu(id, t); else { const q = stOf(s[0]); if (q.r) r = fair(id, t, q.r); else if (!here(s[0]) || el > LIMIT[id]) r = !q.p ? cpu(id, t) : id === 'run' ? { v: 999, f: 0 } : fair(id, t, { v: q.p[0], f: q.p[1] || 0 }); else return; } rows.push({ team: t, key: rankKey(id, r), v: r.v, f: r.f }); } score(rows); }
    else if (g.ph === 'res') { if (act.every(s => stOf(s[0]).y) || el > LIMIT.res) step({ ph: 'pick', i: g.i + 1, w: 0, m: null, res: null }); }
    else if (g.ph === 'end') { if (act.every(s => stOf(s[0]).y) || el > LIMIT.end) setG({ rev: g.rev + 1, h: me.pid, ph: 'lobby' }); }
  }
  function begin(ps) { const seed = newId(); setG({ rev: (g ? g.rev : 0) + 1, h: me.pid, ph: 'pick', seed, lv: me.lv, i: 0, w: 0, order: [...mix(EV.slice(0, 4), seeded(seed)), 'run'], seats: ps.map(p => [p.pid, p.t, p.nk]), pts: [0, 0, 0, 0], used: grid(), mvp: grid(), lin: [0, 0, 0, 0], m: null, res: null }); }

  /* ---------- くり返しの見回り ---------- */
  function tick() {
    if (!R || !me) return; const ps = players(), t = now(); ps.forEach(p => { seen[p.pid] = t; if (p.st.k) memo[p.pid] = p.st; });
    const up = R.connected(); if (up) downAt = 0; else if (!downAt) downAt = t; net(downAt && t - downAt > 3000);
    if (downAt) { ps.length = 0; for (const p in seen) seen[p] = t; } // 切れている間は、相手が抜けたとみなさない
    for (const p of ps) if (!p.mine && p.g && (!g || p.g.rev > g.rev || (p.g.rev === g.rev && p.g.h < g.h))) { if (p.g.ph !== 'lobby' && !p.g.seats.some(s => s[0] === me.pid)) continue; g = p.g; send({ g }); }
    if (!downAt && g && g.ph !== 'lobby') { if (g.h !== me.pid && !here(g.h)) { const n = g.seats.find(s => here(s[0])); if (n && n[0] === me.pid) step({}); } if (g.h === me.pid && key === keyOf(g)) lead(); if (!R || !g) return; }
    if ((!g || g.ph === 'lobby') && !downAt) seat(ps); if (!R) return;
    const k = g ? keyOf(g) : 'lobby'; if (k !== key) { key = k; since = t; if (k === 'lobby') { memo = {}; st = {}; send({ st: null }); } else { st = {}; pub({ k, y: false }); } VIEW[g ? g.ph : 'lobby'](); }
    if (refresh) refresh(ps);
    if (t - beatAt > BEAT) { beatAt = t; send({ b: beat = (beat + 1) % 1000 }); }
  }
  // 待合室: 5人目は断り、チームが重なったら後から来た人をずらす
  function seat(ps) { const i = ps.findIndex(p => p.mine); if (i < 0) return; if (i > 3) return quit('この部屋は満員です(4人まで)'); const front = ps.slice(0, i).map(p => p.t); if (front.includes(me.t)) { const all = ps.filter(p => !p.mine).map(p => p.t); me.t = TEAM4.find(t => !all.includes(t)); App.me = me.t; send({ t: me.t }); } }

  /* ---------- 入る、出る ---------- */
  async function enter(phrase, name, make) {
    if (busy) return; busy = true; fail = ''; const say = t => { const e = $('on-msg'); if (e) e.textContent = t; };
    try { say('部屋を探しています…'); if (!cap) cap = window.claude && claude.use ? await Promise.race([claude.use('room'), new Promise(r => setTimeout(r, 15000, null))]) : null;
      if (!cap) throw 'この開き方では部屋を使えません。Claudeにログインし、自分あてに共有されたリンクから開いてください。';
      const r = await cap.join(roomName(phrase)); R = r; await new Promise(q => { let n = 0; const w = setInterval(() => { if ((r.connected() && ++n >= 10) || n > 40) { clearInterval(w); q(); } else if (!r.connected()) n += .5; }, 250); });
      if (App.mode !== 'online') { await r.leave(); R = null; return; }
      if (!r.connected()) throw '通信できませんでした。電波のよい場所で、もう一度お試しください。';
      let pid = store.get('pid'); if (!isPid(pid)) pid = newId(); me = null; const ps = players(), game = ps.map(p => p.g).filter(x => x && x.ph !== 'lobby').sort((a, b) => b.rev - a.rev)[0], back = game && game.seats.find(s => s[0] === pid);
      if (make && ps.length && !back) throw 'その合言葉はもう使われています。別の合言葉にするか「部屋に入る」を押してください。'; if (!make && !ps.length) throw 'その合言葉の部屋は見つかりません。'; if (game && !back) throw 'この部屋は大会の途中です。終わるまでお待ちください。'; if (!back && ps.length >= 4) throw 'この部屋は満員です(4人まで)。';
      if (!back && ps.some(p => p.pid === pid)) pid = newId(); store.set('pid', pid); store.set('word', phrase); store.set('nick', name);
      const taken = ps.map(p => p.t), want = App.me; me = { pid, o: 1 + Math.max(0, ...ps.map(p => p.o < 9999 ? p.o : 0)), t: back ? back[1] : taken.includes(want) ? TEAM4.find(t => !taken.includes(t)) : want, nk: name, lv: App.level, phrase };
      keep = { me: App.me, level: App.level }; App.me = me.t; g = null; st = {}; seen = {}; memo = {}; key = ''; downAt = 0; send({ pid, o: me.o, t: me.t, nk: me.nk, lv: me.lv, st: null, g: null });
      const err = () => lost(); off = [r.onPeers(tick, err)]; timer = setInterval(tick, 200); tick();
    } catch (e) { if (R) { R.leave().catch(() => {}); R = null; } me = null; say(typeof e === 'string' ? e : e && e.code === 'not_permitted' || e && e.code === 'not_granted' ? 'このアカウントでは部屋を使えません。' : '部屋に入れませんでした。少し待ってからお試しください。'); }
    finally { busy = false; }
  }
  function drop() { clearInterval(timer); off.forEach(f => f()); off = []; if (R) R.leave().catch(() => {}); R = null; me = null; g = null; st = {}; refresh = null; key = ''; net(false); $('dim').classList.remove('on'); if (keep) { App.me = keep.me; App.level = keep.level; keep = null; } App.tour = null; }
  function quit(msg) { drop(); if (msg) { door(); $('on-msg').textContent = msg; } else App.home(); }
  const lost = () => { if (R) quit('部屋との通信が切れました。'); };
  function net(v) { let e = $('on-net'); if (!v) { if (e) e.remove(); return; } if (!e) { e = document.createElement('div'); e.id = 'on-net'; e.textContent = '通信が不安定です。つなぎ直しています…'; $('stage').append(e); } }

  /* ---------- 画面 ---------- */
  let refresh = null; const VIEW = {};
  const put = (id, html) => { const e = $(id); if (e && e._h !== html) { e._h = html; e.innerHTML = html; } };
  function open(html) { H = App.online; H.leave(); H.mode('online'); $('dim').classList.remove('on'); refresh = null; H.show(html); }
  const row = (t, name, r, mine) => `<div class="${mine ? 'me' : ''}">${sym(TEAMS[t])}<span>${name}</span><em>${r}</em></div>`;
  const who = t => { const s = seatOf(t); return TEAMS[t].name + (s ? ' ' + esc(s[2] || 'プレイヤー') : ''); };
  function line(teams) { World.place('stadium'); World.light(0, 1, 0); const hs = teams.map((t, i) => { const h = World.hero(TEAMS[t], 0); h.reset(); h.root.position.set((i - (teams.length - 1) / 2) * .82, 0, i % 2 ? .1 : -.25); return h; }); H.menu(() => { hs.forEach((h, i) => i === Math.floor(World.clock / 1.5) % hs.length ? h.cheer(World.clock) : h.idle(World.clock)); World.look(0, 1.3, World.fit(3.5, 5), 0, -.25, 0); }); }

  function door() { open(`<h2>オンライン大会</h2><div class="sp"></div><div class="card pad set"><label class="on-f">合言葉<input id="on-word" maxlength="20" autocomplete="off" placeholder="友だちと同じ言葉を入れる"></label><label class="on-f">あなたの呼び名(8文字まで)<input id="on-nick" maxlength="8" autocomplete="off" placeholder="プレイヤー"></label><p class="on-msg" id="on-msg" aria-live="polite"></p></div><button class="btn" id="on-join">部屋に入る</button><button class="btn o" id="on-make">この合言葉で部屋を作る</button><div class="pill on-note">リンクと合言葉を知っている人が参加できます</div><button class="txt" id="on-back">もどる</button>`);
    line(TEAM4); $('on-word').value = store.get('word'); $('on-nick').value = store.get('nick'); const go = make => { const w = $('on-word').value, n = nick($('on-nick').value); if (word(w).length < 2) { $('on-msg').textContent = '合言葉を2文字以上で入れてください。'; return; } if (busy) return; document.activeElement && document.activeElement.blur(); enter(w.trim(), n, make); };
    H.on('on-join', () => go(false)); H.on('on-make', () => go(true)); H.on('on-back', () => App.home()); }

  VIEW.lobby = () => { App.tour = null; open(`<h2>待合室</h2><div class="card pad"><p class="on-note">合言葉</p><p class="on-key">${esc(me.phrase)}</p></div><div class="sp"></div><div class="card pad on-l" id="on-list"></div><div class="teams" id="on-teams"></div><div id="on-ctl" class="set"></div><button class="txt" id="on-out">部屋を出る</button>`); let shown = ''; H.on('on-out', () => quit());
    refresh = ps => { if (!ps.length) return; const lead = ps[0], mine = lead.mine, taken = ps.filter(p => !p.mine).map(p => p.t), sig = ps.map(p => p.t).join(); if (sig !== shown) { shown = sig; line(ps.map(p => p.t)); }
      put('on-list', ps.map((p, i) => row(p.t, esc(p.nk || 'プレイヤー') + (p.mine ? '(あなた)' : ''), i ? '' : '進行役', p.mine)).join('') + (ps.length < 4 ? `<p class="on-note">空いた${4 - ps.length}チームはコンピューターが入ります</p>` : ''));
      const th = TEAMS.map(t => `<button data-t="${t.id}" class="${t.id === me.t ? 'on' : ''}" style="--c:${t.css}" ${taken.includes(t.id) ? 'disabled' : ''}>${sym(t)} ${t.name}<small>${taken.includes(t.id) ? 'ほかの人が選択中' : t.note}</small></button>`).join(''); if ($('on-teams')._h !== th) { put('on-teams', th); $('on-teams').querySelectorAll('button').forEach(b => b.onclick = () => { Sfx.ui(); me.t = +b.dataset.t; App.me = me.t; send({ t: me.t }); tick(); }); }
      const ch = mine ? `<div class="seg">${Object.keys(LEVELS).map(k => `<button data-l="${k}" class="${k === me.lv ? 'on' : ''}">${LEVELS[k]}</button>`).join('')}</div><button class="btn" id="on-go" ${ps.length < NEED ? 'disabled' : ''}>${ps.length < NEED ? '友だちを待っています' : ps.length + '人で大会を始める'}</button>` : `<div class="pill" style="justify-self:center">強さ ${LEVELS[lead.lv]} 進行役の開始待ち</div>`;
      if ($('on-ctl')._h !== ch) { put('on-ctl', ch); $('on-ctl').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { Sfx.ui(); me.lv = b.dataset.l; send({ lv: me.lv }); tick(); }); H.on('on-go', () => { const q = players(); if (q.length >= NEED && q[0].mine && new Set(q.map(p => p.t)).size === q.length) { begin(q.slice(0, 4)); tick(); } }); } }; };

  const left = s => Math.max(0, Math.ceil(s - (now() - since) / 1000));
  VIEW.pick = () => { const id = ev(), I = EVENT_INFO[id], T = TEAMS[me.t], used = g.used[me.t]; App.me = me.t = (g.seats.find(s => s[0] === me.pid) || [0, me.t])[1]; let sel = best(me.t, id)[0], pos = sel, rdy = false; open('');
    World.place('studio'); World.light(0, 1, 0); const hs = T.members.map((_, i) => { const h = World.hero(T, i); h.reset(); return h; });
    H.menu(dt => { let d = sel - pos; d -= Math.round(d / 4) * 4; pos += d * Math.min(1, (dt || 0) * 9); hs.forEach((h, i) => { let k = i - pos; k -= Math.round(k / 4) * 4; h.root.visible = Math.abs(k) < 1.6; h.root.position.set(k * 1.25, Math.max(0, .16 - Math.abs(k) * .4), -Math.abs(k) * .7); i === sel && rdy ? h.cheer(World.clock) : h.idle(World.clock); }); World.look(0, 1.4, World.fit(1.9, 5.5), 0, .62, 0); });
    const draw = () => { const m = T.members[sel], n = 2 - used[sel]; H.show(`<h2>第${g.i + 1}種目 ${I.name}</h2><div class="card pad"><ol class="how">${I.how.map(x => `<li>${x}</li>`).join('')}</ol></div><div class="pill" id="on-st"></div><div class="sp"></div><div class="card pad"><div class="nav"><button id="on-pv" aria-label="前の選手" ${rdy ? 'disabled' : ''}>‹</button><div><b>${m.name}</b><small>${sym(T)} ${T.name} 出場 あと${n}回</small></div><button id="on-nx" aria-label="次の選手" ${rdy ? 'disabled' : ''}>›</button></div><div class="st">${['瞬発力', 'パワー', '持久力'].map((a, i) => `<span class="${i === I.ab ? 'k' : ''}">${a}</span><div><i style="width:${m.a[i]}%"></i></div>`).join('')}</div></div><button class="btn" id="on-ok" ${rdy || !n ? 'disabled' : ''}>${rdy ? 'ほかの人を待っています' : n ? 'この選手で出る' : 'もう出られません'}</button><button class="txt" id="on-out">部屋を出る</button>`);
      H.on('on-pv', () => { sel = (sel + 3) % 4; draw(); }); H.on('on-nx', () => { sel = (sel + 1) % 4; draw(); }); H.on('on-ok', () => { rdy = true; pub({ m: sel, y: true }); draw(); tick(); }); H.on('on-out', menu); refresh && refresh(); }; 
    refresh = () => put('on-st', (id === 'run' && delay(me.t) ? `得点差で ${delay(me.t).toFixed(2)}秒 遅れてスタート<br>` : id === 'flag' ? '2回走り、速いほうの時間で競います<br>' : '') + `準備できた人 ${g.seats.filter(s => stOf(s[0]).y).length}/${g.seats.filter(s => here(s[0])).length || 1} あと${left(LIMIT.pick)}秒`); draw(); };

  function waiting() { const id = ev(); open(`<h2>${EVENT_INFO[id].name}</h2><div class="sp"></div><div class="card pad on-l" id="on-list"></div><div class="pill">全員が終わるのを待っています</div><button class="txt" id="on-out">部屋を出る</button>`); line([me.t]); H.on('on-out', menu); refresh = () => put('on-list', TEAM4.map(t => { const s = seatOf(t), q = s && stOf(s[0]); return row(t, who(t), !s ? 'コンピューター' : id === 'wall' ? (q.r ? '終了' : here(s[0]) ? '競技中' : '不在') : q.r ? label(id, q.r) : here(s[0]) ? '競技中' : '不在', t === me.t); }).join('')); }

  VIEW.res = () => { const id = ev(), mine = g.res.find(r => r[0] === me.t), h = World.hero(TEAMS[g.res[0][0]], g.lin[g.res[0][0]]); open(`<h2>${EVENT_INFO[id].name}の結果</h2><div class="out" style="font-size:54px;text-align:center">${mine[1]}位</div><div class="sp"></div><div class="card pad li">${g.res.map(r => `<div class="${r[0] === me.t ? 'me' : ''}">${sym(TEAMS[r[0]])}<span>${who(r[0])}<br><em>${label(id, { v: r[3], f: r[4] }, r[1])}</em></span><b>+${r[2]}点</b><b>計${g.pts[r[0]]}</b></div>`).join('')}</div><button class="btn" id="on-ok">${g.i === 3 ? '最終種目へ' : '次の種目へ'}</button>`);
    World.place('stadium'); World.light(0, 1, 0); h.reset(); if (mine[1] === 1) Sfx.win(); World.confetti(0, 2, 0, 6); H.menu(() => { h.cheer(World.clock); World.look(0, 1.4, World.fit(2.6, 5), 0, .45, 0); }); H.on('on-ok', () => { pub({ y: true }); $('on-ok').disabled = true; $('on-ok').textContent = 'ほかの人を待っています'; tick(); }); };

  VIEW.end = () => { open(''); const mvp = {}; TEAM4.forEach(t => TEAM4.forEach(i => { if (g.mvp[t][i]) mvp[t + '_' + i] = g.mvp[t][i]; })); App.tour = { pts: g.pts, mvp }; H.podium(g.res.map(r => ({ team: r[0], rank: r[1], label: label('run', { v: r[3] }) }))); H.mode('online'); const a = $('ag'), b = $('hm'); a.textContent = '部屋へもどる'; b.textContent = '部屋を出る'; H.on('ag', () => { pub({ y: true }); const e = $('ag'); e.disabled = true; e.textContent = 'ほかの人を待っています'; tick(); }); H.on('hm', () => quit());
    const c = document.querySelectorAll('#scr .li > div'); g.res.forEach((r, i) => { if (c[i]) c[i].querySelector('span:not(.sym)').textContent = r[1] + '位 ' + TEAMS[r[0]].name + (seatOf(r[0]) ? ' ' + (seatOf(r[0])[2] || 'プレイヤー') : ''); }); };

  /* 競技中のメニュー。通信対戦なので時間は止めない */
  function menu() { if (document.hidden || !R) return; const d = $('dim'); d.classList.add('on'); d.innerHTML = '<div class="card"><h2 style="box-shadow:none">部屋を出ますか?</h2><p class="on-note">競技は止まりません。同じ合言葉で入り直すと、続きから戻れます。</p><button class="btn" id="on-c1">つづける</button><button class="btn w" id="on-c2">部屋を出る</button></div>'; H.on('on-c1', () => d.classList.remove('on')); H.on('on-c2', () => quit()); }

  /* ---------- 競技。元の種目はそのまま使い、外から相手の動きを入れる ---------- */
  const mute = (f, list) => { const c = UI.chips; UI.chips = () => {}; try { f(); } finally { UI.chips = c; } UI.chips(list()); };
  const other = t => { const s = seatOf(t); return s ? stOf(s[0]) : null; };
  const wrap = (o, f) => Object.assign(Object.create(o), { update: f });
  const PLAY = {
    vault(ctx) { const o = Events.vault({ ...ctx, solo: true }), s = o.s, C = TEAM4.map(t => cpu('vault', t)); let sentP = ''; return wrap(o, dt => { mute(() => o.update(dt), () => TEAM4.map(t => { const q = other(t); let v = t === me.t ? s.best : seatOf(t) ? (q.p ? q.p[0] : 0) : Math.max(10, Math.min(C[t].v, Math.floor(10 + (C[t].v - 9) * clamp(1 - s.clock / TUNE.vault.time, 0, 1) * 1.15))); return v ? v + '段' : '挑戦中'; })); const p = [s.best, s.fails]; if (p.join() !== sentP) { sentP = p.join(); pub({ p }); } }); },
    hurdle(ctx) { const o = Events.hurdle({ ...ctx, solo: false }), s = o.s, T = TUNE.hurdle, r = seeded([g.seed, g.i, 'high'].join(':')), high = s.high; for (const k in high) delete high[k]; // 高いハードルの並びを全員でそろえる
      for (let i = 0; i < s.times.length;) { const n = T.high[clamp(Math.floor(s.times[i] / 10), 0, 5)]; if (!n) { i++; continue; } const lo = high[i - 1] ? 1 : 0, k = i + lo + Math.floor(r() * (n - lo)); if (k < s.times.length) high[k] = true; i += n; }
      const mine = o.ps[0]; o.ps.slice(1).forEach(p => { p.bad = new Set(seatOf(p.team) ? [] : cpu('hurdle', p.team).bad); }); let sentP = '';
      return wrap(o, dt => { for (const p of o.ps) if (p !== mine && p.on && seatOf(p.team)) { const q = other(p.team); if (q.p && q.p[1] > p.miss && !p.bad.has(s.n)) p.bad.add(s.n); } o.update(dt); const p = [Math.floor(Math.min(T.time, mine.out || s.t)), mine.miss]; if (p.join() !== sentP) { sentP = p.join(); pub({ p }); } }); },
    flag(ctx) { const o = Events.flag({ ...ctx, solo: true }), s = o.s; let n = 0; return wrap(o, dt => { mute(() => o.update(dt), () => TEAM4.map(t => { const q = other(t), v = t === me.t ? Math.min(99, ...s.runs) : !seatOf(t) ? (n ? cpu('flag', t).v : 0) : q.p ? q.p[0] : 0; return v && v < 90 ? v.toFixed(2) : '挑戦中'; })); if (s.runs.length !== n) { n = s.runs.length; const b = Math.min(...s.runs); pub({ p: [b < 90 ? Math.round(b * 100) / 100 : 0, 0] }); } }); },
    run(ctx) { const o = Events.run({ ...ctx, solo: false, delays: TEAM4.map(delay) }), s = o.s, G = World.total, rest = s.ps.slice(1); let tx = -9; rest.forEach(p => { p.v0 = 0; p.c = seatOf(p.team) ? null : cpu('run', p.team).v; });
      return wrap(o, dt => { for (const p of rest) { p.st = 100; if (p.fin) continue; let to = p.d; if (p.c) { to = G * clamp((s.t - p.delay) / (p.c - p.delay), 0, 1); if (s.t >= p.c) p.fin = p.c; } else { const q = other(p.team); if (q.p) { if (!p.last || p.last !== q.p[0]) { p.last = q.p[0]; p.lt = now(); } to = Math.min(G, q.p[0] + q.p[1] * Math.min(1, (now() - p.lt) / 1000)); } if (q.r && q.r.v < 999 && s.t >= q.r.v) p.fin = q.r.v; } if (p.fin) p.d = G; else p.d = Math.min(G - .02, Math.max(p.d, p.c ? to : lerp(p.d, to, 1 - Math.exp(-8 * dt)))); }
        o.update(dt); if (s.t - tx > .12 && !s.me.fin) { tx = s.t; pub({ p: [Math.round(s.me.d * 100) / 100, Math.round((s.me.v || 0) * 10) / 10] }); } if (s.me.fin && !st.r) pub({ r: { v: Math.round(s.me.fin * 100) / 100, f: 0 } }); }); },
    wall(ctx) { const m = g.m.find(x => x.includes(me.t)), opp = m.find(t => t !== me.t), seat2 = seatOf(opp), name = g.w ? (m === g.m[0] ? '決勝' : '3位決定戦') : '準決勝', heroes = TEAM4.map(t => ctx.heroes[t === me.t ? me.t : opp]);
      const o = Events.wall({ ...ctx, heroes, solo: true }), q = o.s; let named = false; const title = () => { if (!named && q.name) { named = true; q.name = name; UI.big(name, who(opp) + 'と対戦'); } };
      if (!seat2) return wrap(o, dt => { o.update(dt); title(); });
      // 自分の押しはすぐ動かして見せ、相手側で「踏ん張り」を判定した値が届いたら置き換える
      const ref = g.seats.findIndex(s => s[1] === me.t) < g.seats.findIndex(s => s[1] === opp); let out = [], pend = [], inS = 0, rn = 0, got = 0, seq = 0, over = 0, ext = false, win = -1, ko = false, block = 0, hold = false, clk = 0; const queue = [];
      const tell = () => pub({ w: { q: out, rn, rs: Math.round(inS * 100) / 100, br: q.A ? q.A.braces : 0, h: hold, win, ko, ext } });
      const x = wrap(o, dt => { clk += dt; const w = stOf(seat2[0]).w, B = q.B; let hit = false, p0 = 0, conf = 0;
        if (B) { B.wait = B.cd = 1e9; }
        if (w) for (const [n, c] of w.q) if (n > got) { got = n; queue.push({ c, due: clk + WALL_TELL }); }
        if (B && q.phase === 'play') { if (w) { pend = pend.filter(a => a[0] > w.rn); if (w.br > block) { block = w.br; UI.pop('受け止められた', 'bad'); Sfx.brace(); } }
          if (!B.tell) { if (queue.length) { const a = queue.shift(); B.charge = a.c; B.tell = Math.max(.02, a.due - clk); Sfx.warn(); } else B.charge = w && w.h ? Math.min(1, B.charge + dt) : 0; }
          conf = (w ? w.rs : 0) - inS; q.pos = clamp(conf + pend.reduce((a, b) => a + b[1], 0), -99, 99); hit = B.tell > 0 && B.tell <= dt; if (hit) q.pos = Math.max(q.pos, -80); p0 = q.pos;
          if (win < 0) { if (q.clock <= dt + .02) { over += dt; q.clock = dt + .01; }
            if (ref) { if (Math.abs(conf) >= 100) { win = conf > 0 ? me.t : opp; ko = true; } else if (over > .8) { if (Math.abs(conf) > .5) win = conf > 0 ? me.t : opp; else if (!ext) { ext = q.ext = true; over = 0; q.clock = TUNE.wall.extra; UI.say('延長5秒!'); tell(); } else { const a = q.A.braces, b = w ? w.br : 0; win = a === b ? m[seeded([g.seed, g.w, 'tie'].join(':'))() < .5 ? 0 : 1] : a > b ? me.t : opp; } } }
            else if (w) { if (w.ext && !ext) { ext = q.ext = true; over = 0; q.clock = TUNE.wall.extra; UI.say('延長5秒!'); } if (m.includes(w.win)) { win = w.win; ko = w.ko; } }
            if (win < 0 && !here(seat2[0])) { win = me.t; UI.say('相手が部屋を出ました'); }
            if (win >= 0) { pub({ r: { v: 0, f: 0, win } }); tell(); hit = false; } }
          if (win >= 0) { const sg = win === me.t ? 1 : -1; B.tell = 0; q.pos = sg * (ko ? 100 : clamp(sg * conf, 1, 99)); q.clock = ko ? Math.max(q.clock, dt + .01) : 0; } }
        o.update(dt); title(); if (hit && !B.tell) { inS += p0 - q.pos; rn++; tell(); } });
      x.press = () => { o.press(); if (q.A && q.A.hold && !hold) { hold = true; tell(); } };
      x.release = late => { const p0 = q.pos, c = q.A ? q.A.charge : 0; o.release(late); const dv = q.pos - p0, was = hold; hold = false; if (dv > .01 && win < 0) { seq++; pend.push([seq, dv]); out = [...out, [seq, Math.round(c * 100) / 100]].slice(-10); tell(); } else if (was) tell(); };
      return x; }
  };
  VIEW.go = () => { const id = ev(); open(''); const k = key; H.play(id, g.lin, { level: g.lv, best: 0 }, PLAY[id], e => { if (key !== k || !R) return; const s = e.s; let r; if (id === 'vault') r = { v: s.best, f: s.fails }; else if (id === 'hurdle') { const m = e.result().find(x => x.team === me.t); r = { v: m.raw, f: e.ps[0].miss }; } else if (id === 'flag') { const b = Math.min(...s.runs); r = { v: b < 90 ? Math.round(b * 100) / 100 : 0, f: 0 }; } else if (id === 'run') r = { v: Math.round(s.me.fin * 100) / 100, f: 0 }; else r = st.r || { v: 0, f: 0, win: s.w === 0 ? me.t : g.m.find(x => x.includes(me.t)).find(t => t !== me.t) }; if (!st.r) pub({ r }); waiting(); tick(); }); };

  document.addEventListener('visibilitychange', () => { if (document.hidden && R) Sfx.hush(true); });
  return { door, menu, tick, home() { const a = $('tour'); if (!a) return; const b = document.createElement('button'); b.className = 'btn o'; b.id = 'online'; b.innerHTML = 'オンライン大会<small>合言葉の部屋で2〜4人</small>'; a.after(b); App.online.on('online', door); }, get g() { return g; }, get me() { return me; }, get st() { return st; }, players };
})();
