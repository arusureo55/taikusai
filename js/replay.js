// 決着の瞬間のスロー再生。競技中の選手、小物、カメラの位置を1秒30回ためておき、見せ場の前後だけを残す
const Replay = (() => {
  const HZ = 30, KEEP = 2.3, AFTER = .75; let fr = [], t = 0, acc = 0, due = -1, heroes = [], clip = null, cut = null;
  const put = (a, o) => { const p = o.position, q = o.quaternion, s = o.scale; a.push(p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z, o.visible ? 1 : 0); };
  const nodes = h => [h.root, ...h.nodes];
  function snap() { const objs = [], a = []; World.props.traverse(o => { if (o !== World.props && !o.isInstancedMesh) { objs.push(o); put(a, o); } }); const b = []; heroes.forEach(h => nodes(h).forEach(o => put(b, o))); const c = World.cam; return { t, objs, a: new Float32Array(a), b: new Float32Array(b), cam: [c.p.x, c.p.y, c.p.z, c.l.x, c.l.y, c.l.z], lit: World.lit.slice() }; }
  const take = () => { const f = fr.filter(x => x.t >= due - KEEP && x.t <= due + AFTER + .05); cut = f.length > 10 ? f : cut; due = -1; };
  const put2 = (o, A, B, i, u) => { const l = j => A[i + j] + (B[i + j] - A[i + j]) * u; o.position.set(l(0), l(1), l(2)); let d = 0; for (let j = 3; j < 7; j++) d += A[i + j] * B[i + j]; const s = d < 0 ? -1 : 1, q = j => A[i + j] * (1 - u) + B[i + j] * s * u; o.quaternion.set(q(3), q(4), q(5), q(6)).normalize(); o.scale.set(l(7), l(8), l(9)); o.visible = A[i + 10] > .5; };
  return {
    begin(hs) { heroes = hs; fr = []; cut = null; clip = null; due = -1; t = acc = 0; },
    tick(dt) { if (!dt) return; t += dt; acc += dt; if (acc < 1 / HZ) return; acc %= 1 / HZ; fr.push(snap()); if (fr.length > HZ * 5) fr.shift(); if (due >= 0 && t > due + AFTER) take(); },
    mark() { due = t; },
    // 競技が終わったら小物を預かる
    close() { if (due >= 0) take(); clip = cut && { f: cut, place: World.placeName, heroes: [...new Set(heroes)], hs: heroes, held: [...new Set(heroes)].map(h => h.held.map(o => [o, o.parent])) }; if (clip) World.keepProps(); fr = []; cut = null; return !!clip; },
    get has() { return !!clip; },
    // 見せる準備をして、1回分の時間を進める関数を返す。終わると false を返す
    play() { const c = clip; World.place(c.place); World.backProps(); c.heroes.forEach((h, i) => { h.reset(); c.held[i].forEach(([o, p]) => { p.add(o); h.held.push(o); }); }); let p = c.f[0].t, i = 0; const end = c.f[c.f.length - 1].t;
      return dt => { p += dt; while (i < c.f.length - 2 && c.f[i + 1].t <= p) i++; const A = c.f[i], B = c.f[i + 1], u = clamp((p - A.t) / (B.t - A.t), 0, 1), same = A.objs.length === B.objs.length; World.props.traverse(o => { o.userData.seen = false; }); A.objs.forEach((o, k) => { o.userData.seen = true; put2(o, A.a, same ? B.a : A.a, k * 11, u); }); World.props.children.forEach(o => { if (!o.userData.seen && !o.isInstancedMesh) o.visible = false; });
        let k = 0; c.hs.forEach(h => nodes(h).forEach(o => put2(o, A.b, B.b, 11 * k++, u))); const q = A.cam.map((v, j) => v + (B.cam[j] - v) * u); World.light(...A.lit); World.look(...q, true); return p < end; }; },
    stop() { World.keepProps(); }
  };
})();
