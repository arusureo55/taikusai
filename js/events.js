// 5種目。各種目は {press, release, swipe, update, over, result} を持つ部品。
// ctx = { heroes:[4チーム分の選手], me:自分のチーム番号, level, solo:記録に挑戦か, delays:[最終種目の遅れ] }
// result() は [{team, key(大きいほど上位), label}] を返す
const Events = {};
const EVENT_INFO = {
  vault: { name: '巨大とび箱', ab: 0, place: 'stadium', demo: 'lr', how: ['左右を交互にタップして勢いをためる', '縮む輪が重なったらタップで跳ぶ', '箱の真上でもう一度タップ'], short: 'どこまで高い段を跳べるか' },
  wall: { name: '壁押しバトル', ab: 1, place: 'stadium', demo: 'hold', how: ['長押しで力をため、離して押す', 'ためすぎると息切れする', '相手に「!」が出たら短くタップで踏ん張る'], short: '1対1で壁を押し合う' },
  hurdle: { name: 'ぐるぐるハードル', ab: 2, place: 'stadium', demo: 'tap', how: ['黒い低いハードルは短くタップ', 'オレンジの高いハードルは長押し', '3回ぶつかると落ちる'], short: '回るハードルを跳び続ける' },
  flag: { name: 'フラッグダッシュ', ab: 0, place: 'beach', demo: 'side', how: ['「GO!」が出たらタップで走る', '左右にスワイプで狙う旗を変える', '砂浜の青い帯に入ったらタップで飛び込む'], short: '少ない旗を奪い合う' },
  run: { name: '坂道ラストラン', ab: 2, place: 'road', demo: 'hold', how: ['長押しで加速、離すと体力が戻る', '上り坂では体力の減りが速い', '走者の真後ろは体力が減りにくい'], short: '先にゴールしたチームが優勝' }
};

/* ---------- 1. 巨大とび箱 ---------- */
Events.vault = ctx => {
  const T = TUNE.vault, W = World, me = ctx.heroes[ctx.me], ab = abil(me.m, 0), BH = .2;
  W.place('stadium'); W.light(0, 1, 0);
  const lane = W.box(34, .02, 2.6, 0xf28d7c, -4, .01, 0); lane.receiveShadow = true; W.props.add(lane);
  const matt = W.box(4.6, .5, 3, 0x2e62d9, 4.6, .25, 0, true); W.props.add(matt);
  const board = W.box(1.1, .1, 1, 0xffdf3f, -2.35, .2, 0, true); board.rotation.z = .24; W.props.add(board);
  const boxes = []; for (let i = 0; i < T.maxDan; i++) { const g = new THREE.Group(); const b = W.box(1, BH * .93, 1.15, i % 2 ? 0xe9bd7e : 0xdba965, 0, 0, 0, true); b.receiveShadow = true; const p = W.mesh(new THREE.PlaneGeometry(.3, .19), new THREE.MeshBasicMaterial({ map: W.textTex(String(i + 1), '#7a4c1c', null, 96, 64, 52), transparent: true }), 0, 0, .582); g.add(b, p); g.userData.b = b; W.props.add(g); boxes.push(g); }
  const pad = W.box(1.05, .16, 1.2, 0xffffff, 0, 0, 0, true); W.props.add(pad);
  const s = { t: 0, clock: T.time, dan: T.startDan, best: 0, fails: 0, here: 0, phase: 'set', pt: 0, power: 0, last: 0, over: false, endAt: 0, tries: 0 };
  const cpu = ctx.heroes.map((h, i) => { const r = T.cpu[ctx.level]; return { v: Math.round(rnd(r[0] - .49, r[1] + .49)), f: Math.floor(rnd(1, 4)) }; });
  const myBest = ctx.best || 0;
  const win = d => T.ok * (d >= T.narrowFrom ? Math.pow(T.narrow, d - T.narrowFrom + 1) : 1);
  const need = () => Math.min(.99, T.need + (s.dan - T.startDan) * T.needStep);
  const H = () => s.dan * BH;
  function stack() { boxes.forEach((g, i) => { g.visible = i < s.dan; g.position.set(0, BH * (i + .5), 0); g.rotation.set(0, 0, 0); g.userData.b.scale.x = lerp(1.62, 1.08, i / Math.max(9, s.dan - 1)); g.userData.v = null; }); pad.position.set(0, H() + .06, 0); pad.rotation.set(0, 0, 0); pad.userData.v = null; }
  function next() { if (s.clock <= 0 || s.here >= 2 || s.dan > T.maxDan || s.cleared) { s.phase = 'end'; s.endAt = s.t + 1.3; Sfx.crowd(.05); UI.button(null); return; } s.phase = 'run'; s.pt = 0; s.power = 0; s.last = 0; s.jump = s.hand = null; s.tries++; stack(); me.reset(); me.root.rotation.y = Math.PI / 2; UI.button('左右を交互にタップ', '勢いをためる', 'lr');
    const hot = myBest && s.dan >= myBest; Sfx.crowd(hot ? .012 : .07); if (hot) { UI.say(s.dan > myBest ? '自己ベスト更新なるか!' : '自己ベストに並ぶ段です!'); } else if (s.tries === 1) UI.say('まずは10段からの挑戦です!'); s.hot = hot; s.hb = 0; }
  function crash(why) { s.phase = 'fail'; s.pt = 0; s.fails++; s.here++; Replay.mark(); Sfx.crash(); Sfx.vibrate([60, 40, 90]); W.cam.shake = 1; UI.pop(why, 'bad'); UI.ring(null); UI.button(null); UI.say(pick(['ああっと、崩れた!', '箱に埋まりました!', '惜しい! もう一度!'])); boxes.forEach((g, i) => { if (i > s.dan * .35) g.userData.v = [rnd(.3, 3.2), rnd(.5, 3), rnd(-1.4, 1.8), rnd(-5, 5)]; }); pad.userData.v = [2.5, 3, .6, 4]; s.fx = me.root.position.clone(); W.puff(0, H() * .5, .5, 10, 1.6); }
  function judge(e) { e = Math.abs(e); return e <= T.perfect ? 2 : e <= win(s.dan) ? 1 : 0; }
  const show = (j, e) => { UI.pop(j === 2 ? '最高!' : j ? '成功!' : e < 0 ? '早い!' : '遅い!', j === 2 ? 'best' : j ? 'ok' : 'bad'); j === 2 ? Sfx.best() : j ? Sfx.good() : Sfx.tap(); if (j) Sfx.vibrate(j === 2 ? 30 : 15); };
  stack(); me.reset(); me.root.position.set(-16, 0, 0); me.root.rotation.y = Math.PI / 2;
  const X0 = -16, XT = -2.15, tJump = T.run + T.approach;
  const o = {
    s, press(x, late) { const pt = s.pt + late;
      if (s.phase === 'run') { if (pt < T.run) { const side = x < .5 ? -1 : 1; UI.lr(side); if (side !== s.last) { s.power = Math.min(1, s.power + T.tapGain * ab); s.last = side; Sfx.step(); } }
        else if (!s.jump && pt > tJump - .5) { const e = pt - tJump, j = judge(e); s.jump = j || -1; show(j, e); if (j) { s.phase = 'fly'; s.ft = -late; s.pt = late; UI.button('タップで手をつく', '輪が重なったら'); if (s.power < need()) { s.weak = true; } else s.weak = false; Sfx.jump(); W.puff(XT, 0, 0, 4); } } }
      else if (s.phase === 'fly' && !s.hand && pt > .15) { const e = pt - T.flight, j = judge(e); s.hand = j || -1; if (!s.weak) show(j, e); } },
    release() {}, swipe() {},
    update(dt) { s.t += dt; s.pt += dt; if (dt && s.phase === 'set') next(); if (s.phase !== 'end' && s.phase !== 'set') s.clock = Math.max(0, s.clock - dt);
      const p = me.root.position; if (s.hot && (s.phase === 'run' || s.phase === 'fly')) { s.hb -= dt; if (s.hb < 0) { Sfx.heart(); s.hb = .75; } }
      if (s.phase === 'set') me.idle(W.clock);
      if (s.phase === 'run') { s.power = Math.max(0, s.power - T.leak * dt); const u = s.pt / tJump; p.x = lerp(X0, XT, Math.min(u, 1.04)); me.run(dt, 11 + s.power * 9, .5, .2 + s.power * .15); if (s.pt > T.run && !s.sw) { s.sw = true; UI.button('タップで跳ぶ', '輪が重なったら'); } if (s.pt < T.run) s.sw = false;
        if (s.pt > T.run && !s.jump) UI.ring(W.project(-2.2, .5, .4), (tJump - s.pt) / T.approach); else UI.ring(null);
        if ((s.jump === -1 && s.pt > tJump + .1) || s.pt > tJump + win(s.dan)) { if (!s.jump) show(0, 1); crash('失敗'); } }
      else if (s.phase === 'fly') { const u = Math.min(s.pt / T.flight, 1.04), top = H() + .12; p.x = lerp(XT, -.12, u); p.y = .25 + (top - .25) * (1 - Math.pow(1 - Math.min(u, 1), 1.8)); me.pose({ y: 0, lean: .5 + u * .5, sL: 2.2, sR: 2.2, aL: .1, aR: .1, eL: .1, eR: .1, hL: u * 1.1, hR: u * 1.1, sp: u * 1.05, kL: .3, kR: .3, head: -.6, mouth: .8 }, .3);
        if (!s.hand) UI.ring(W.project(0, H() + .15, .4), (T.flight - s.pt) / T.flight); else UI.ring(null);
        if (s.weak && s.pt > T.flight * .72) { crash('勢い不足'); }
        else if (s.pt >= T.flight && (s.hand || s.pt > T.flight + win(s.dan))) { if (!s.hand) show(0, 1); if (s.hand > 0) { s.phase = 'land'; s.pt = 0; UI.ring(null); s.up = s.jump === 2 && s.hand === 2 ? 2 : 1; s.best = s.dan; if (s.up === 2) UI.say('完ぺき! 2段アップ!'); else UI.say(s.dan + '段成功!'); Replay.mark(); UI.button(null); Sfx.roar(); W.cheer(1); s.hopY = p.y; } else crash('失敗'); } }
      else if (s.phase === 'land') { const u = s.pt / T.land; if (u < 1) { p.x = lerp(0, 3.6, u); p.y = Math.max(.5, s.hopY + 1.5 * u - (s.hopY + 1) * u * u); me.pose({ lean: .3 * (1 - u), sL: 1.2, sR: 1.2, aL: 1.3 * u, aR: 1.3 * u, hL: 1 - u * .8, hR: 1 - u * .8, sp: .9 * (1 - u), mouth: 1 }, .25); } else { if (!s.pf) { s.pf = true; W.puff(3.6, .5, 0, 6); } p.y = .5; me.root.rotation.y = lerp(Math.PI / 2, 0, smooth(u - 1)); me.cheer(W.clock); }
        if (s.pt > T.land + .85) { s.pf = false; W.cheer(.35); if (s.dan >= T.maxDan) s.cleared = true; s.dan = Math.min(T.maxDan, s.dan + s.up); s.here = 0; next(); } }
      else if (s.phase === 'fail') { const k = Math.min(1, s.pt / .5); p.x = lerp(s.fx.x, s.fx.x - .5, k); p.y = Math.max(.12, s.fx.y + 1.2 * s.pt - 9 * s.pt * s.pt); me.root.rotation.x = -k * 1.35; me.pose({ sL: 2 + Math.sin(W.clock * 20) * .3, sR: 2 - Math.sin(W.clock * 20) * .3, aL: .8, aR: .8, hL: .8, hR: .5, kL: .5, mouth: 1 }, .3);
        for (const g of [...boxes, pad]) { const v = g.userData.v; if (v) { v[1] -= 11 * dt; g.position.x += v[0] * dt; g.position.y += v[1] * dt; g.position.z += v[2] * dt; g.rotation.z -= v[3] * dt; if (g.position.y < .14) { g.position.y = .14; v[1] *= -.3; v[0] *= .7; v[2] *= .7; v[3] *= .5; } } }
        if (s.pt > 1.7) next(); }
      else if (s.phase === 'end') { UI.ring(null); if (me.root.rotation.x) me.reset(), me.root.position.set(-2.6, 0, 1.6); s.best >= 10 ? me.cheer(W.clock) : me.sad(W.clock); if (s.t > s.endAt) o.over = true; }
      // 横から。段が上がるほど引く
      const d = W.fit(4.4, (H() + 3.4) / .6), cx = s.phase === 'run' ? Math.max(p.x + 1.1, -14) : s.phase === 'land' ? lerp(-.4, 2.2, Math.min(1, s.pt)) : -.8, cy = (H() + 1.6) * .5; if (s.phase !== 'set' || s.t === 0) { W.cam.k = s.phase === 'run' ? 9 : 5; W.look(cx + d * .1, cy + d * .1, d, cx, cy, 0, s.pt <= dt && s.phase === 'run'); }
      const f = clamp(1 - s.clock / T.time, 0, 1);
      UI.hud('巨大とび箱', s.phase === 'end' ? '記録 ' + s.best + '段' : s.dan + '段に挑戦' + (s.here ? ' あと1回' : ''), Math.ceil(s.clock) + '秒');
      if (!ctx.solo) UI.chips(ctx.heroes.map((h, i) => i === ctx.me ? (s.best ? s.best + '段' : '挑戦中') : Math.max(10, Math.min(cpu[i].v, Math.floor(10 + (cpu[i].v - 9) * f * 1.15))) + '段')); else UI.chips(null);
      UI.gauge(s.phase === 'run' ? '勢い' : null, s.power, need(), '#ffb200'); },
    result: () => ctx.heroes.map((h, i) => { const v = i === ctx.me ? s.best : cpu[i].v, f = i === ctx.me ? s.fails : cpu[i].f; return { team: i, key: v * 100 - f, label: v ? v + '段' : '記録なし', raw: v }; })
  }; return o;
};

/* ---------- 2. 壁押しバトル ---------- */
Events.wall = ctx => {
  const T = TUNE.wall, W = World, C = T.cpu[ctx.level], SC = 2.5 / 100;
  const others = shuffle([0, 1, 2, 3].filter(i => i !== ctx.me)), semi = [ctx.me, others[0]], other = [others[1], others[2]];
  const me = ctx.heroes[ctx.me];
  W.place('stadium'); W.light(0, 1, 0);
  const fl = W.box(9, .12, 3.4, 0xe4edff, 0, .06, 0); fl.receiveShadow = true; W.props.add(fl);
  const gl = [-1, 1].map(d => { const g = W.box(.12, .02, 3.4, 0xffffff, d * 3.1, .13, 0); W.props.add(g); return g; });
  const wall = new THREE.Group(); wall.add(W.box(.16, 2.7, .16, 0xffffff, 0, 1.35, 1.1, true), W.box(.16, 2.7, .16, 0xffffff, 0, 1.35, -1.1, true), W.box(.16, .16, 2.36, 0xffffff, 0, 2.66, 0, true)); const glass = W.mesh(new THREE.BoxGeometry(.07, 2.5, 2.1), new THREE.MeshLambertMaterial({ color: 0xbfe4ff, transparent: true, opacity: .38 }), 0, 1.35, 0); wall.add(glass); W.props.add(wall);
  const s = { round: 0, t: 0, over: false, phase: 'set', pos: 0, clock: T.time, order: null }; let A, B;
  const mk = h => ({ h, charge: 0, hold: false, ht: 0, stun: 0, braceT: -9, braces: 0, ease: 0, lunge: 0, ab: abil(h.m, 1) });
  function begin(opp, name) { s.opp = opp; s.name = name; s.pos = s.vis = 0; s.clock = T.time; s.ext = false; s.pt = 0; s.phase = 'ready'; ctx.heroes.forEach(h => h.root.visible = false); A = mk(me); B = mk(ctx.heroes[opp]); s.A = A; s.B = B; for (const [f, d] of [[A, -1], [B, 1]]) { f.h.reset(); f.h.root.rotation.y = -d * Math.PI / 2; } gl[0].material = W.mat(A.h.team.color); gl[1].material = W.mat(B.h.team.color); B.wait = rnd(.6, 1.1); UI.button('長押しでためて、離して押す', '「!」が出たら短くタップで踏ん張る'); UI.big(name, B.h.team.name + 'と対戦'); }
  const f = c => (4 * c * c + 8 * c);
  function push(P, Q, c) { let v = f(c) * P.ab; const cut = s.t - Q.braceT <= T.braceWin && s.t >= Q.braceT; if (Q === B && !cut && B.cd <= 0 && !B.tell && Math.random() < C.brace) { B.braceT = s.t; B.cd = 1; return push(P, Q, c); } if (cut) { v *= 1 - T.braceCut; Q.braces++; Q.braceOK = true; Sfx.brace(); if (Q === A) { UI.pop('踏ん張った!', 'best'); Sfx.vibrate(25); } else UI.pop('受け止められた', 'bad'); } s.pos += (P === A ? 1 : -1) * v; P.lunge = 1; Sfx.push(c); W.puff(P.h.root.position.x, .1, .2, 3 + Math.round(c * 4), .6 + c * .5); if (P === A) Sfx.vibrate(12); if (v > 9) W.cam.shake = .5; }
  function hold(P, dt) { if (P.hold) { P.ht += dt; P.charge = Math.min(1, P.ht / T.full); if (P.ht > T.full + T.exhaustAfter) { P.hold = false; P.charge = 0; P.stun = T.exhaust; P.tired = true; if (P === A) { UI.pop('息切れ', 'bad'); Sfx.bad(); } } } if (P.stun > 0) { P.stun -= dt; if (P.stun <= 0) P.tired = false; } P.lunge = Math.max(0, P.lunge - dt * 4); }
  function ai(dt) { const P = B; P.cd = Math.max(0, (P.cd || 0) - dt); if (P.stun > 0) return; if (P.tell) { P.tell -= dt; if (P.tell <= 0) { P.tell = 0; P.hold = false; push(P, A, P.charge); P.charge = 0; P.wait = rnd(...C.gap); UI.mark(null); } return; }
    if (P.hold) { const left = P.target * T.full - P.ht; if (left <= T.tell) { P.tell = Math.max(.35, Math.min(T.tell, left > 0 ? left : .35)); Sfx.warn(); } return; } P.wait -= dt; if (P.wait <= 0) { P.hold = true; P.ht = 0; P.target = rnd(...C.c); if (ctx.level === 'hard' && A.hold) P.target = Math.random() < .5 ? .7 : 1; } }
  function finish(w) { s.phase = 'won'; s.pt = 0; s.w = w; Replay.mark(); UI.button(null); UI.mark(null); const won = w === 0; UI.pop(won ? '勝ち!' : '負け…', won ? 'best' : 'bad'); won ? (Sfx.win(), Sfx.roar(), W.cheer(1)) : Sfx.lose(); s.wins = s.wins || []; s.wins.push(won); s.sec = T.time - s.clock; }
  const o = { s, over: false,
    press() { if (s.phase !== 'play' || A.stun > 0) return; A.hold = true; A.ht = 0; A.charge = 0; },
    release(late) { if (!A || !A.hold) return; A.hold = false; const ht = A.ht + late, c = A.charge; A.charge = 0; if (s.phase !== 'play') return; if (ht < T.tap) { A.braceT = s.t; A.braceOK = false; A.braceEnd = s.t + T.braceWin; } else push(A, B, c); },
    swipe() {},
    update(dt) { s.t += dt; s.pt = (s.pt || 0) + dt; if (s.phase === 'set') begin(semi[1], ctx.solo ? '1本勝負' : '準決勝');
      if (s.phase === 'ready' && s.pt > 1.3) { s.phase = 'play'; UI.big(null); Sfx.go(); UI.say('さあ、押し合い開始!'); W.cheer(.5); }
      if (s.phase === 'play') { s.clock -= dt; hold(A, dt); hold(B, dt); ai(dt);
        if (A.braceEnd && s.t > A.braceEnd) { if (!A.braceOK) { A.stun = T.braceMiss; } A.braceEnd = 0; }
        if (Math.abs(s.pos) > 80 && !s.hot) { s.hot = true; UI.say(s.pos > 0 ? 'あと少しで押し切る!' : '追い込まれた! 踏ん張れ!'); Sfx.music(168); } if (Math.abs(s.pos) < 70) s.hot = false;
        if (Math.abs(s.pos) >= 100) { s.pos = clamp(s.pos, -100, 100); finish(s.pos > 0 ? 0 : 1); s.ko = true; }
        else if (s.clock <= 0) { if (Math.abs(s.pos) > .5) { s.ko = false; s.clock = 0; finish(s.pos > 0 ? 0 : 1); } else if (!s.ext) { s.ext = true; s.clock = T.extra; UI.say('延長5秒!'); } else { s.ko = false; s.clock = 0; finish(A.braces === B.braces ? (Math.random() < .5 ? 0 : 1) : A.braces > B.braces ? 0 : 1); } } }
      if (s.phase === 'won' && s.pt > 2.4) { W.cheer(.35); Sfx.music(ctx.solo ? 0 : 132); const won = s.w === 0; if (ctx.solo) o.over = true; else if (!s.final) { const p = Math.random() < .5 ? 0 : 1; s.ow = other[p]; s.ol = other[1 - p]; s.final = won ? 1 : 2; s.l1 = won ? semi[1] : ctx.me; begin(won ? s.ow : s.ol, won ? '決勝' : '3位決定戦'); }
        else { const opp = s.opp, w = won ? ctx.me : opp, l = won ? opp : ctx.me; if (s.final === 1) { const third = Math.random() < .5; s.order = [w, l, third ? s.ol : s.l1, third ? s.l1 : s.ol]; } else { const f = Math.random() < .5; s.order = [f ? semi[1] : s.ow, f ? s.ow : semi[1], w, l]; } o.over = true; } }
      s.vis = lerp(s.vis || 0, s.pos, 1 - Math.exp(-14 * dt)); const wx = s.vis * SC; wall.position.x = wx;
      for (const [P, d] of [[A, -1], [B, 1]]) { const h = P.h, r = h.root, lg = P.lunge; h.flush = lerp(h.flush, P.charge, .2);
        if (s.phase === 'won') { const win = (s.w === 0) === (P === A); r.position.x += ((wx + d * 1.25) - r.position.x) * .1; r.rotation.y = lerp(r.rotation.y, 0, .08); win ? h.cheer(W.clock) : h.sad(W.clock); }
        else { const c = P.charge, back = c * .12 - lg * .05, tr = P.tired || P.stun > 0; r.position.x = wx + d * (.8 + back); r.position.y = .12; const l = tr ? .25 : .62 + c * .12 + lg * .1, sh = c * Math.sin(W.clock * 50) * .015; h.pose({ y: -.1 - c * .06 + sh, lean: l, sL: tr ? .4 : 1.5 + l, sR: tr ? .4 : 1.5 + l, aL: -.05, aR: -.05, eL: tr ? .2 : .25 + c * .7, eR: tr ? .2 : .25 + c * .7, hL: .75, hR: -.65 - lg * .2, kL: .75 + c * .2, kR: .25, head: tr ? .5 : -.35, mouth: c > .6 || lg ? 1 : .2 }, .35); if (c > .8 && Math.random() < .15) W.puff(r.position.x + d * .4, .1, .2, 1, .4); } }
      if (B.tell && s.phase === 'play') UI.mark(W.project(B.h.root.position.x, 2.15, 0)); else UI.mark(null);
      const dd = W.fit(4.3, 6); W.cam.k = 5; W.look(wx + .3, 2.3, dd, wx, 1.15, 0, s.t <= dt);
      UI.hud('壁押しバトル', s.name + (s.ext ? ' 延長' : ''), Math.ceil(Math.max(0, s.clock)) + '秒'); UI.tug(s.vis, A.h.team, B.h.team); UI.gauge('ため', A.charge, .97, A.tired ? '#9aa3bd' : A.ht > T.full + .15 && A.hold ? '#ff4b3a' : '#1f6dff'); },
    result() { if (ctx.solo) { const w = s.w === 0; return [{ team: ctx.me, key: 1, label: w ? (s.ko ? s.sec.toFixed(1) + '秒で勝ち' : '判定勝ち') : '負け', raw: w ? (s.ko ? 300 - s.sec : 200 + s.pos) : Math.max(0, 100 + s.pos) }, { team: s.opp, key: w ? 0 : 2, label: w ? '負け' : '勝ち' }]; }
      return s.order.map((t, i) => ({ team: t, key: 4 - i, label: ['優勝', '準優勝', '3位決定戦 勝ち', '3位決定戦 負け'][i], raw: 0 })); }
  }; return o;
};

/* ---------- 3. ぐるぐるハードル ---------- */
Events.hurdle = ctx => {
  const T = TUNE.hurdle, W = World, order = [ctx.me, ...[0, 1, 2, 3].filter(i => i !== ctx.me)], RAD = 2.25;
  W.place('stadium'); W.light(0, .5, 0);
  const plat = W.cyl(3.5, 3.5, .1, 0xeef4ff, 0, .75, 0, false, 48); plat.receiveShadow = true; W.props.add(plat, W.cyl(3.5, 3.9, .7, 0xffe45c, 0, .35, 0, false, 48));
  const rim = W.mesh(new THREE.TorusGeometry(3.5, .09, 8, 60), 0xff8a2a, 0, .78, 0); rim.rotation.x = Math.PI / 2; W.props.add(rim);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; W.props.add(W.mesh(new THREE.SphereGeometry(.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), Math.sin(a) * 3.78, .42, Math.cos(a) * 3.78)); }
  W.props.add(W.cyl(.32, .36, .75, 0x2f74ea, 0, 1.17, 0, true));
  const arms = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); g.position.y = .8; const mk = (h, m, stripe) => { const a = new THREE.Group(); const b = W.cyl(.055, .055, 3, m, 0, h, 1.75, true, 10); b.rotation.x = Math.PI / 2; a.add(b); for (const z of [1.1, 3.05]) a.add(W.cyl(.045, .045, h, m, 0, h / 2, z, true, 8)); if (stripe) for (let i = 0; i < 4; i++) { const w = W.cyl(.06, .06, .3, 0xffffff, 0, h, .7 + i * .66, false, 10); w.rotation.x = Math.PI / 2; a.add(w); } g.add(a); return a; }; g.userData.low = mk(.33, 0x2b2f42); g.userData.high = mk(.68, 0xff7a1a, true); W.props.add(g); return g; });
  // 通過時刻を先に決める
  const times = [1.6], high = {}; while (times[times.length - 1] < T.time + 3) { const t = times[times.length - 1]; times.push(t + T.gaps[clamp(Math.floor(t / 10), 0, 5)]); }
  for (let i = 0; i < times.length;) { const n = T.high[clamp(Math.floor(times[i] / 10), 0, 5)]; if (!n) { i++; continue; } const lo = high[i - 1] ? 1 : 0, k = i + lo + Math.floor(Math.random() * (n - lo)); if (k < times.length) high[k] = true; i += n; }
  const s = { t: 0, n: 0, over: false, phase: 'play', times, high }, C = T.cpu[ctx.level];
  const ps = order.map((team, j) => { const h = ctx.heroes[team]; h.reset(); const ph = j * Math.PI / 2; h.root.position.set(Math.sin(ph) * RAD, .8, Math.cos(ph) * RAD); h.root.rotation.y = ph; const p = { team, h, ph, miss: 0, out: 0, safe: -9, js: -9, air: 0, bump: 0, on: true }; if (j) { const end = rnd(...C), last = times.findIndex(t => t >= Math.min(end, T.time)); p.bad = new Set(); if (end < T.time) { p.bad.add(last); const pool = shuffle([...Array(Math.max(1, last - 3)).keys()].map(i => i + 1).filter(i => i < last - 2)); p.bad.add(pool[0]); const q = pool.find(i => Math.abs(i - pool[0]) > 2); p.bad.add(q); } else for (let i = 0; i < Math.floor(rnd(0, 3)); i++) p.bad.add(Math.floor(rnd(5 + i * 20, 24 + i * 20))); } return p; });
  if (ctx.solo) ps.slice(1).forEach(p => { p.h.root.visible = false; p.on = false; });
  const me = ps[0], safe = T.safe * (2 - abil(me.h.m, 2)); let held = false, buf = -9;
  const jump = (p, t, hi) => { p.js = t; p.hi = hi; p.air = hi ? T.highAir : T.low; if (p === me) { Sfx.jump(); W.puff(p.h.root.position.x, .82, p.h.root.position.z, 2, .5); } };
  function hit(p, i) { p.miss++; p.bump = s.t; p.safe = s.t + (p === me ? safe : T.safe); const last = p.miss >= T.misses; if (p === me) { Sfx.bad(); Sfx.vibrate(80); W.cam.shake = .8; UI.pop('ミス ' + p.miss + '/3', 'bad'); if (p.miss === 2) UI.say('もう後がない!'); } if (last) { p.out = s.t; p.on = false; if (p === me) UI.say('ここで脱落!'), Replay.mark(); else UI.say(p.h.team.name + 'が脱落!'); } }
  UI.button('短いタップで低く跳ぶ', '長押しで高く跳ぶ');
  const o = { s, ps, over: false,
    press(x, late) { held = true; const t = s.t + late; if (!me.on || s.phase !== 'play') return; if (t < me.js + me.air) { buf = t; return; } jump(me, t, false); }, release() { held = false; }, swipe() {},
    update(dt) { s.t += dt; const t = s.t;
      if (me.on && buf > 0 && t >= me.js + me.air) { if (t - buf < .13) jump(me, t, false); buf = -9; }
      if (me.on && held && !me.hi && t - me.js >= T.hold && t < me.js + me.air) { me.hi = true; me.air = T.highAir; }
      while (s.n < times.length && t >= times[s.n] + T.grace && s.phase === 'play') { const i = s.n, ht = times[i], hi = !!high[i]; for (const p of ps) { if (!p.on) continue; if (p === me) { if (ht < p.safe) continue; const inAir = ht >= p.js - T.grace && ht <= p.js + p.air + T.grace; if (!inAir || (hi && !p.hi && !(held && t - p.js < T.hold + .02))) hit(p, i); } else if (p.bad.has(i)) hit(p, i); } s.n++; }
      if (s.bn !== s.n) { s.bn = s.n; }
      const bi = times.findIndex(x => x > t); if (bi !== s.beat) { s.beat = bi; if (dt && s.phase === 'play') Sfx.beat(high[bi]); }
      // 腕の角度
      let k = bi < 0 ? times.length - 1 : bi, a = k === 0 ? -(times[0] - t) / T.gaps[0] : k - 1 + (t - times[k - 1]) / (times[k] - times[k - 1]);
      arms.forEach((g, i) => { let c = i; while (c < a - .5) c += 4; const hi = !!high[c]; g.rotation.y = (c - a) * Math.PI / 2; g.userData.low.visible = !hi; g.userData.high.visible = hi; });
      const nx = times.findIndex(x => x > t); const soon = high[nx] || (high[nx + 1]); UI.banner(s.phase === 'play' && me.on && soon ? '高いハードルが来る!' : null);
      const lvl = Math.floor(t / 10); if (lvl !== s.lvl) { s.lvl = lvl; if (lvl > 0 && lvl < 6 && s.phase === 'play') UI.say(lvl === 3 ? '高いハードルが混ざります!' : 'スピードアップ!'); W.cheer(.25 + lvl * .1); }
      for (const p of ps) { const h = p.h, r = h.root; if (!r.visible) continue; if (p !== me && p.on) { const n = times[s.n]; if (n && !p.bad.has(s.n) && n - t < (high[s.n] ? .3 : .22) && t > p.js + p.air) jump(p, t, high[s.n]); }
        if (p.out) { const u = t - p.out; const d = RAD + Math.min(1, u / .6) * 2.5; r.position.set(Math.sin(p.ph) * d, Math.max(0, .8 + 2.4 * u - 6 * u * u), Math.cos(p.ph) * d); if (u < .9) { r.rotation.x = -u * 1.6; h.pose({ aL: 1.8, aR: 1.8, sL: 1, sR: 1, hL: .9, hR: .6, mouth: 1 }, .3); } else { r.rotation.x = lerp(r.rotation.x, 0, .15); if (p !== me) { r.rotation.y = p.ph + Math.PI; h.cheer(W.clock); } else h.sad(W.clock); } continue; }
        const u = (t - p.js) / p.air; if (u >= 0 && u < 1) { const hh = (p.hi ? .95 : .6) * 4 * u * (1 - u); r.position.y = .8 + hh; const q = Math.sin(u * Math.PI); h.pose({ hL: q * 1.1, hR: q * 1.1, sp: .04 + q * .35, kL: q * 1.5, kR: q * 1.5, aL: .3 + q * 1.1, aR: .3 + q * 1.1, eL: .6, eR: .6, mouth: .8 }, .5); }
        else { r.position.y = .8; const b = t - p.bump < .5; if (b) h.pose({ lean: .6, aL: 1.4, aR: 1.4, sL: .8, sR: .8, hL: .4, kL: .7, mouth: 1 }, .4); else if (s.phase === 'end' && !p.out) h.cheer(W.clock); else { const w = Math.sin(t * 10 + p.ph); h.pose({ y: -.03 + w * .015, kL: .3, kR: .3, hL: .2, hR: .2, aL: .3, aR: .3, eL: 1, eR: 1 }, .35); } } r.visible = !(t < p.safe && !b2(t)); }
      if (s.phase === 'play' && (me.out || t >= T.time)) { s.phase = 'end'; s.end = t; UI.button(null); if (!me.out) { Replay.mark(); UI.pop('完走!', 'best'); Sfx.win(); Sfx.roar(); W.cheer(1); s.t = Math.max(s.t, T.time); } }
      if (s.phase === 'end' && t - s.end > 2.2) o.over = true;
      const d = W.fit(6.1, 9); W.cam.k = 5; W.look(0, .8 + d * .52, d * .92, 0, .75, .5, s.t <= dt);
      const el = Math.min(T.time, me.out || (s.phase === 'end' ? T.time : t)); UI.hud('ぐるぐるハードル', 'ミス ' + me.miss + '/3', (ctx.solo || s.phase === 'end') ? el.toFixed(1) + '秒' : Math.ceil(T.time - el) + '秒');
      UI.chips(ctx.solo ? null : ctx.heroes.map((h, i) => { const p = ps.find(q => q.team === i); return p.out ? '脱落' : 'ミス' + p.miss; })); UI.gauge(null); },
    result() { return ps.filter(p => !ctx.solo || p === me).map(p => { let tm = p.out, m = p.miss; if (!tm && p !== me && s.t < T.time) { const L = [...p.bad].sort((a, b) => a - b); m = Math.min(3, L.length); tm = L.length >= 3 ? times[L[2]] : T.time; } if (!tm) tm = T.time; tm = Math.min(tm, T.time); return { team: p.team, key: Math.round(tm * 10) * 10 - m, label: tm >= T.time ? '完走 ミス' + m : tm.toFixed(1) + '秒', raw: Math.round(tm * 10) / 10 }; }); }
  }; const b2 = t => Math.floor(t * 14) % 2 === 0; return o;
};

/* ---------- 4. フラッグダッシュ ---------- */
Events.flag = ctx => {
  const T = TUNE.flag, W = World, C = T.cpu[ctx.level], me = ctx.heroes[ctx.me];
  W.place('beach');
  const flags = [0, 1].map(() => { const g = new THREE.Group(); g.add(W.cyl(.035, .035, 1.5, 0xffffff, 0, .75, 0, true, 8)); const c = W.mesh(new THREE.ConeGeometry(.3, .8, 3), 0xf33b3b, .42, 1.25, 0, true); c.rotation.z = -Math.PI / 2; c.scale.z = .12; g.add(c); W.props.add(g); return g; });
  const flat = (o, y) => { o.rotation.x = -Math.PI / 2; o.position.y = y; W.props.add(o); return o; };
  const ring = flat(W.mesh(new THREE.RingGeometry(.62, .8, 40), new THREE.MeshBasicMaterial({ color: 0x1f6dff, side: THREE.DoubleSide })), .07);
  const band = flat(W.mesh(new THREE.PlaneGeometry(1.7, T.dive[1] - T.dive[0]), new THREE.MeshBasicMaterial({ color: 0x1f6dff, transparent: true, opacity: .55 })), .055);
  const lines = [0, 1, 2, 3].map(i => flat(W.mesh(new THREE.PlaneGeometry(.1, 1), new THREE.MeshBasicMaterial({ color: TEAMS[i].color, transparent: true, opacity: .75 })), .05));
  const s = { t: 0, over: false, stage: 0, phase: 'set', pt: 0, runs: [] }; let ps = [], pos = [];
  function round(teams, n, name) { s.name = name; s.n = n; s.phase = 'ready'; s.pt = 0; s.wait = rnd(...T.wait) + 1.1; s.taken = Array(n).fill(null); s.goShown = false; ctx.heroes.forEach(h => h.root.visible = false); pos = n === 2 ? [-1.55, 1.55] : [0]; flags.forEach((f, i) => { f.visible = i < n; f.position.set(pos[i] || 0, 0, -T.dist); f.rotation.set(0, 0, 0); }); lines.forEach(l => l.visible = false);
    const list = teams.includes(ctx.me) ? [...teams.filter(x => x !== ctx.me)] : teams; const mid = Math.floor(teams.length / 2); if (teams.includes(ctx.me)) list.splice(teams.length > 2 ? (Math.random() < .5 ? 1 : 2) : mid, 0, ctx.me); const gap = teams.length > 2 ? 1.35 : 1.8;
    ps = list.map((team, i) => { const h = ctx.heroes[team], x = (i - (list.length - 1) / 2) * gap; h.reset(); h.root.position.set(x, .2, 0); h.root.rotation.set(Math.PI / 2, 0, 0); const human = team === ctx.me; const p = { team, h, x, z: 0, st: 'lie', human, v: 0, slow: 0, ab: abil(h.m, 0), tg: n === 2 ? (x < 0 ? 0 : 1) : 0 }; if (!human) { p.react = rnd(...C.r); if (n === 2 && Math.random() < .3) p.tg = 1 - p.tg; p.good = Math.random() < C.d; p.diveAt = p.good ? rnd(1.6, 2.4) : Math.random() < .5 ? rnd(2.7, 3.2) : -1; p.v0 = rnd(.97, 1.02); } else p.v0 = 1; return p; }); s.me = ps.find(p => p.human); s.false = false;
    UI.big(name, n === 2 ? '旗は2本' : ctx.solo ? '旗に触れるまでの時間' : '旗は1本'); UI.button('合図を待つ', '「GO!」が出たらタップ', 'wait'); }
  function start(p, t) { p.st = 'rise'; p.rt = t; }
  function dive(p) { const d = T.dist + p.z; p.st = 'dive'; p.dt = 0; p.dz = p.z; p.dx = p.x; p.ok = d <= T.dive[1] && d >= .2; p.len = d <= T.dive[1] ? d : 2; p.dur = p.ok ? p.len / 9 : .32; if (p.human) { if (d > T.dive[1]) { UI.pop('早すぎ!', 'bad'); Sfx.bad(); } else if (d < T.dive[0]) UI.pop('遅い!', 'bad'), p.lateHit = true; else { UI.pop('最高!', 'best'); Sfx.best(); } Sfx.vibrate(20); } else if (d < T.dive[0]) p.lateHit = true; }
  function touch(p) { if (s.taken[p.tg] !== null) return miss(p); s.taken[p.tg] = p; p.st = 'got'; p.got = s.pt - s.go; Sfx.roar(); if (p.human) { Replay.mark(); Sfx.good(); Sfx.vibrate([30, 30, 60]); } s.slowT = .35; UI.say(p.human ? '旗を取った!' : p.h.team.name + 'が旗を取った!'); }
  function miss(p) { const free = s.taken.findIndex(x => x === null); if (free < 0) { p.st = 'lost'; return; } p.tg = free; if (p.st === 'dive') { p.st = 'down'; p.dn = .6; } else p.slow = .15; }
  const o = { s, over: false, get slow() { return s.slowT > 0 ? .35 : 1; },
    press(x, late) { const p = s.me; if (!p) return; if (s.phase === 'ready' && s.pt > 1.1 && !s.false) { s.false = true; UI.pop('フライング!', 'bad'); Sfx.bad(); return; } if (s.phase !== 'go') return; if (p.st === 'lie' && !s.false) { start(p, s.pt + late); Sfx.tap(); p.r = s.pt + late - s.go; } else if (p.st === 'run' && T.dist + p.z < 5 && s.pt - p.rt > 1) dive(p); },
    defer: () => s.me && s.me.st === 'run' && s.n === 2,
    release() {}, swipe(d) { const p = s.me; if (!p || s.n < 2 || (p.st !== 'run' && p.st !== 'rise') || s.phase !== 'go') return; const to = d < 0 ? 0 : 1; if (to === p.tg || s.taken[to]) return; p.tg = to; p.slow += T.change; Sfx.tap(); },
    update(dt) { s.t += dt; s.pt += dt; if (s.slowT > 0) s.slowT -= dt; const all = [0, 1, 2, 3];
      if (s.phase === 'set') { ctx.solo ? round([ctx.me], 1, '1本目') : round(all, 2, '1回戦'); }
      if (s.phase === 'ready') { if (s.pt > 1.1) UI.big(null); if (s.pt > 1.1 && !s.hush) { s.hush = true; Sfx.crowd(.01); UI.say('静かになりました…'); } if (s.pt >= s.wait) { s.phase = 'go'; s.go = s.pt; s.hush = false; Sfx.crowd(.12); W.cheer(.8); Sfx.go(); Sfx.vibrate(120); UI.flash(); UI.pop('GO!', 'best'); UI.button('タップで走る', ''); if (s.false && s.me) start(s.me, s.go + T.falseStart + .2); } }
      if (s.phase === 'go') { const g = s.pt - s.go;
        for (const p of ps) { if (p.st === 'lie' && !p.human && g >= p.react) start(p, s.go + p.react);
          if (p.st === 'rise' && s.pt - p.rt >= T.rise) { p.st = 'run'; if (p.human) UI.button(s.n === 2 ? '左右にスワイプで旗を選ぶ' : 'タップで飛び込む', '青い帯に入ったらタップで飛び込む'); }
          if (p.st === 'run') { p.v = Math.min(T.speed, p.v + 16 * dt); let v = p.v * p.ab * p.v0; if (p.slow > 0) { p.slow -= dt; v *= .1; } p.z -= v * dt; const d = T.dist + p.z, tx = pos[p.tg]; if (d > .1) p.x += (tx - p.x) * clamp(v * dt / Math.max(d, 1.2), 0, 1) * 1.25; if (s.taken[p.tg]) miss(p); if (!p.human && p.diveAt > 0 && d <= p.diveAt && p.st === 'run') dive(p); else if (d <= .45) { p.z = -T.dist + .45; p.wait = (p.wait || 0) + dt; if (p.wait > T.late) touch(p); } }
          else if (p.st === 'dive') { p.dt += dt; const u = Math.min(1, p.dt / p.dur); p.z = p.dz - p.len * u + (p.ok ? .1 * u : 0); p.x = lerp(p.dx, p.ok ? pos[p.tg] : p.x, u); if (u >= 1) { W.puff(p.x, 0, p.z, 6, 1); if (p.ok) { if (p.lateHit && p.dt < p.dur + T.late) continue; touch(p); } else { p.st = 'down'; p.dn = T.early; } } }
          else if (p.st === 'down') { p.dn -= dt; if (p.dn <= 0) { p.st = 'run'; p.v = 2; p.diveAt = -1; } } }
        if (s.taken.every(x => x) || g > 14) { s.phase = 'done'; s.pt = 0; UI.button(null); Sfx.crowd(.06); const won = s.taken.some(x => x && x.human); s.sec = s.me && s.me.got; if (s.me) UI.pop(won ? (ctx.solo ? s.me.got.toFixed(2) + '秒' : '旗をゲット!') : '取れなかった…', won ? 'best' : 'bad'); } }
      if (s.phase === 'done' && s.pt > 2.3) { W.cheer(.35); if (ctx.solo) { s.runs.push(s.me.got || 99); if (s.runs.length < 2) round([ctx.me], 1, '2本目'); else o.over = true; }
        else if (s.stage === 0) { s.stage = 1; const w = s.taken.filter(Boolean).map(p => p.team), l = all.filter(x => !w.includes(x)); s.w = w; s.l = l; const mine = w.includes(ctx.me); s.mine = mine; round(mine ? w : l, 1, mine ? '2回戦' : '3位決定戦'); }
        else { const win = s.taken[0] ? s.taken[0].team : ps[0].team, lose = ps.find(p => p.team !== win).team, r = shuffle(s.mine ? s.l : s.w); s.order = s.mine ? [win, lose, ...r] : [...r, win, lose]; o.over = true; } }
      for (const p of ps) { const r = p.h.root, h = p.h, u = p.st === 'rise' ? clamp((s.pt - p.rt) / T.rise, 0, 1) : 1; r.position.x = p.x; r.position.z = p.z;
        if (p.st === 'lie') { r.position.y = .2; r.rotation.set(Math.PI / 2, 0, 0); h.pose({ sL: 2.5, sR: 2.5, eL: .9, eR: .9, aL: .5, aR: .5, head: -.25 }, .4); }
        else if (p.st === 'rise') { r.position.y = lerp(.2, 0, u); r.rotation.set(Math.PI / 2 * (1 - smooth(u * 1.3)), Math.PI * smooth(u), 0); h.pose({ y: -.25 * (1 - u), hL: 1 * (1 - u) + .3, hR: .2, kL: 1.4 * (1 - u), kR: 1.2 * (1 - u), sL: .8, lean: .4 }, .4); }
        else if (p.st === 'run') { r.position.y = 0; r.rotation.set(0, Math.PI + clamp((p.x - pos[p.tg]) * .06, -.3, .3), 0); h.run(dt, 8 + p.v * 1.6, .5, .3); if (Math.random() < dt * 9) W.puff(p.x, 0, p.z + .2, 1, .5); }
        else if (p.st === 'dive' || p.st === 'down') { const q = p.st === 'dive' ? Math.min(1, p.dt / p.dur) : p.dn < .4 ? p.dn / .4 : 1; r.rotation.set(1.5 * q, Math.PI, 0); r.position.y = .2 * q + (p.st === 'dive' ? Math.sin(q * Math.PI) * .35 : 0); h.pose({ sL: 3, sR: 3, aL: .05, aR: .05, eL: 0, eR: 0, hL: -.1, hR: .1, head: -.6, mouth: 1 }, .4); }
        else if (p.st === 'got') { const k = clamp((s.phase === 'done' ? s.pt : 0) * 2, 0, 1); r.rotation.set(1.5 * (1 - k) * (r.rotation.x > 0 ? 1 : 0), Math.PI * (1 - k), 0); r.position.y = .2 * (1 - k); r.position.z = p.z + k * .5; h.cheer(W.clock); const f = flags[p.tg]; f.position.set(p.x + .3 * k, k * 1.35, r.position.z); f.rotation.z = -.2 * k; } else { r.position.y = 0; r.rotation.set(0, Math.PI, 0); h.sad(W.clock); } }
      const m = s.me, show = m && s.phase !== 'done'; ring.visible = !!show; band.visible = !!show && (m.st === 'run' || m.st === 'rise' || m.st === 'lie'); if (show) { ring.position.set(pos[m.tg], .07, -T.dist); ring.scale.setScalar(1 + Math.sin(W.clock * 6) * .08); band.position.set(pos[m.tg], .055, -T.dist + (T.dive[0] + T.dive[1]) / 2); const d = T.dist + m.z, inB = m.st === 'run' && d <= T.dive[1] && d >= T.dive[0]; band.material.color.setHex(inB ? 0xffd21a : 0x1f6dff); UI.hot(inB); } else UI.hot(false);
      ps.forEach(p => { const l = lines[p.team]; if (s.phase === 'go' && p.st === 'run' && !s.taken[p.tg]) { const dx = pos[p.tg] - p.x, dz = -T.dist - p.z, L = Math.hypot(dx, dz); l.visible = L > 1; l.scale.set(1, Math.min(L, 6), 1); const q = Math.min(L, 6) / L / 2; l.position.set(p.x + dx * q, .05, p.z + dz * q); l.rotation.z = Math.atan2(-dx, -dz); } else l.visible = false; });
      const mz = m ? m.z : Math.min(...ps.map(p => p.z)), mx = m ? m.x : 0, near = clamp((T.dist + mz) / T.dist, 0, 1), dd = 8.5 - near * 1.7; W.cam.k = 8; W.look(mx * .55, 3.7, mz + dd, mx * .4, -.05, mz - 3.4, s.t <= dt || (s.phase === 'ready' && s.pt <= dt)); W.light(mx, 0, mz - 2);
      const left = m ? Math.max(0, T.dist + m.z) : 0; const rk = {}; ps.slice().sort((a, b) => (b.st === 'got') - (a.st === 'got') || a.z - b.z).forEach((p, i) => rk[p.team] = i + 1);
      UI.hud('フラッグダッシュ', s.name + (ctx.solo ? '' : ' 旗は' + s.n + '本'), s.phase === 'ready' ? '待て…' : s.phase === 'done' ? (s.sec ? s.sec.toFixed(2) + '秒' : 'そこまで') : 'あと' + Math.ceil(left) + 'm'); UI.chips(ctx.solo ? null : ctx.heroes.map((h, i) => rk[i] ? (s.phase === 'ready' ? '待機' : rk[i] + '位') : '−')); UI.gauge(null); },
    result() { if (ctx.solo) { const b = Math.min(...s.runs); return [{ team: ctx.me, key: 1, label: b < 90 ? b.toFixed(2) + '秒' : '記録なし', raw: b < 90 ? 100 - b : 0 }]; } return s.order.map((t, i) => ({ team: t, key: 4 - i, label: ['2回戦 勝ち', '2回戦 負け', '3位決定戦 勝ち', '3位決定戦 負け'][i], raw: 0 })); }
  }; return o;
};

/* ---------- 5. 坂道ラストラン ---------- */
Events.run = ctx => {
  const T = TUNE.run, W = World, [A1, A2, A3, G] = W.segEnds;
  W.place('road'); W.cam.k = 6;
  const s = { t: 0, over: false, phase: 'play', slowT: 0 };
  const seg = d => d < A1 ? 0 : d < A2 ? 1 : d < A3 ? 2 : 3;
  const lanes = [-.75, .75, -2.1, 2.1], ord = [ctx.me, ...[0, 1, 2, 3].filter(i => i !== ctx.me)];
  const ps = ord.map((team, j) => { const h = ctx.heroes[team]; h.reset(); h.root.rotation.y = Math.PI; return { team, h, x: lanes[j], d: 0, st: 100, tired: 0, on: false, human: j === 0, delay: ctx.delays[team], ab: abil(h.m, 2), fin: 0, outs: 0, exh: { easy: 2, normal: 1, hard: 0 }[ctx.level], v0: j ? rnd(.965, 1.015) : 1, j: rnd(-6, 6) }; });
  if (ctx.solo) ps.length = 1, ctx.heroes.forEach((h, i) => { if (i !== ctx.me) h.root.visible = false; });
  const me = ps[0]; s.me = me; s.ps = ps; let hold = false;
  function plan(p) { const g = seg(p.d), st = p.st + p.j; if (g === 3) return p.on ? p.st > .8 || p.d > G - 12 : p.st > Math.min(35, (G - p.d) / 5.5 * 2 + 4); // 直線
    if (p.outs < p.exh && (ctx.level === 'easy' || g === 1)) return p.on ? true : st > (ctx.level === 'easy' ? 45 : 60);
    if (g === 2) return p.on ? p.st > (ctx.level === 'hard' ? 30 : 45) : st > 55; if (g === 0) return p.on ? p.st > (ctx.level === 'hard' ? 22 : 40) : st > 70; return p.on ? p.st > 70 : st > (ctx.level === 'easy' ? 80 : 90); }
  function sim(dt) { for (const p of ps) { if (p.fin) { p.d += T.speed * .7 * dt * Math.max(0, 1 - (s.t - p.fin) / 2.5); continue; } if (s.t < p.delay) continue; p.on = p.ext ? p.ext() : p.human ? hold : plan(p); let v = T.speed; if (p.tired > 0) { p.tired -= dt; v *= T.tiredSpeed; p.on = false; p.st = Math.min(T.max, p.st + T.regen * dt); }
        else if (p.on) { v *= T.boost; let dr = T.drain * T.seg[seg(p.d)][1] / p.ab; p.wind = ps.some(q => q !== p && q.d > p.d && q.d - p.d < T.draft + .4 && Math.abs(q.x - p.x) < 2.2); if (p.wind) dr *= 1 - T.draftCut; p.st -= dr * dt; if (p.st <= 0) { p.st = 0; p.tired = T.tired; p.outs++; if (p.human) { UI.pop('体力切れ', 'bad'); Sfx.bad(); Sfx.vibrate(90); } } }
        else p.st = Math.min(T.max, p.st + T.regen * dt); p.v = v * p.v0; const pd = p.d; p.d += p.v * dt; if (p.d >= G) { p.fin = s.t - (p.d - G) / p.v; } } }
  UI.button('長押しで加速', '離すと体力が戻る');
  const o = { s, over: false, get slow() { return s.slowT > 0 ? .35 : 1; }, press() { hold = true; }, release() { hold = false; }, swipe() {}, sim,
    update(dt) { s.t += dt; if (s.slowT > 0) s.slowT -= dt; if (dt) sim(dt);
      const sg = seg(me.d); if (sg !== s.sg && !me.fin) { s.sg = sg; if (sg) UI.say(['', '上り坂! 体力に気をつけて!', '下り坂! ここが勝負どころ!', '最後の直線! 残りを出し切れ!'][sg]); if (sg === 3) { Sfx.music(176); W.cheer(.9); } }
      if (me.delay > s.t && !ctx.multi) UI.big('あと' + Math.ceil(me.delay - s.t), '得点差のぶん待ちます'); else if (!s.st) { s.st = true; UI.big(null); if (dt) { Sfx.go(); UI.pop('スタート!', 'best'); } else s.st = false; }
      if (me.fin && s.phase === 'play' && (!ctx.multi || ps.every(p => p.fin || !p.ext))) { Replay.mark(); s.phase = 'end'; s.end = s.t; s.slowT = .5; UI.button(null); UI.flash(); Sfx.roar(); Sfx.win(); W.cheer(1); s.rank = ps.filter(p => p.fin && p.fin <= me.fin).length; UI.pop(ctx.solo || ctx.multi ? 'ゴール!' : s.rank + '位でゴール!', 'best'); W.confetti(0, W.height(G) + 2.4, -G - 2, 4); }
      if (s.phase === 'end' && s.t - s.end > 2.8) { let n = 0; while (ps.some(p => !p.fin) && n++ < 6000) { s.t += .02; sim(.02); } o.over = true; }
      for (const p of ps) { const r = p.h.root; r.position.set(p.x, W.height(p.d), -p.d); r.rotation.set(0, Math.PI, 0); p.h.flush = lerp(p.h.flush, p.tired > 0 ? 1 : clamp(.4 - p.st / 100, 0, .4), .1); if (p.fin && s.t - p.fin > .7) { r.rotation.y = Math.PI + smooth(s.t - p.fin - .7) * Math.PI; p.h.cheer(W.clock); } else if (s.t < p.delay || !dt) p.h.pose({ lean: .35, hL: .5, hR: -.4, kL: .5, kR: .3, sL: -.6, sR: .8, eL: 1.3, eR: 1.3, head: -.3 }, .3); else p.h.run(dt, p.tired > 0 ? 6 : p.on ? 15 : 11, .5, p.tired > 0 ? .5 : p.on ? .32 : .15); if (p.on && Math.random() < dt * 8) W.puff(p.x, W.height(p.d), -p.d + .2, 1, .5); }
      const lead = Math.max(...ps.map(p => p.d)), y = W.height(me.d), ay = W.height(me.d + 9), k = me.fin ? 1 : 0, back = 6.9; W.cam.k = 7; if (k) W.look(me.x * .5, y + 2.4, -me.d - 5.2, me.x * .5, y + 1, -me.d, false); else W.look(me.x * .5, W.height(me.d - back) + 3.3, -me.d + back, me.x * .3, lerp(y, ay, .55) + .6, -me.d - 5.5, s.t <= dt); W.light(me.x, y, -me.d);
      const rank = me.fin ? s.rank : 1 + ps.filter(p => p !== me && p.d > me.d).length, gap = (lead - me.d) / T.speed;
      if (rank !== s.lr) { if (s.lr && rank < s.lr && !me.fin && s.t > me.delay + 1) { UI.say(rank === 1 ? '首位に立った!' : rank + '位に上がった!'); Sfx.good(); } s.lr = rank; }
      UI.hud('坂道ラストラン', ctx.solo ? T.seg[sg][2] : gap > .05 && !me.fin ? '首位まで ' + gap.toFixed(1) + '秒' : me.fin ? 'ゴール' : '首位', ctx.solo ? (me.fin || s.t).toFixed(1) + '秒' : rank + '位'); UI.chips(null); UI.map(ps.map(p => [p.team, clamp(p.d / G, 0, 1), p.human]), [A1 / G, A2 / G, A3 / G]); UI.gauge(me.fin ? null : me.wind && me.on ? '追い風' : '体力', me.st / 100, null, me.tired > 0 ? '#ff4b3a' : '#17b364'); },
    result: () => ps.map(p => ({ team: p.team, key: -Math.round(p.fin * 100), label: p.fin.toFixed(2) + '秒', raw: 200 - p.fin }))
  }; return o;
};
