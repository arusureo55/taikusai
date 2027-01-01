// 3Dの会場、選手、カメラ
const World = (() => {
  const canvas = document.getElementById('gl');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 0.5, 0.1, 400);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mats = {};
  const mat = (c, o) => { const k = c + JSON.stringify(o || 0); return mats[k] || (mats[k] = new THREE.MeshLambertMaterial({ color: c, ...o })); };
  const TC = TEAMS.map(t => t.color);

  // 空
  const sky = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 256);
    l.addColorStop(0, '#5fa8f0'); l.addColorStop(0.55, '#b5dcfa'); l.addColorStop(1, '#e8f5ff'); g.fillStyle = l; g.fillRect(0, 0, 4, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  scene.background = sky;
  scene.fog = new THREE.Fog(0xc4e2fa, 60, 190);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe6e4f2, 2.0));
  const sun = new THREE.DirectionalLight(0xfff3dd, 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
  const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 10; sc.bottom = -9; sc.near = 1; sc.far = 50;
  scene.add(sun, sun.target);
  const lit = [0, 1, 0]; function light(x, y, z) { lit[0] = x; lit[1] = y; lit[2] = z; sun.position.set(x + 6, y + 16, z + 10); sun.target.position.set(x, y, z); }

  function mesh(geo, m, x = 0, y = 0, z = 0, shadow) { const o = new THREE.Mesh(geo, typeof m === 'number' ? mat(m) : m); o.position.set(x, y, z); if (shadow) o.castShadow = true; return o; }
  const box = (w, h, d, c, x, y, z, s) => mesh(new THREE.BoxGeometry(w, h, d), c, x, y, z, s);
  const cyl = (a, b, h, c, x, y, z, s, n = 24) => mesh(new THREE.CylinderGeometry(a, b, h, n), c, x, y, z, s);
  function textTex(txt, color, bg, w = 128, h = 96, size = 70) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); }
    g.fillStyle = color; g.font = `900 ${size}px "M PLUS Rounded 1c",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + size * 0.06);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  // 観客。まとめて描く
  const crowds = [];
  function crowd(parent, seats, big = 1) {
    const cols = [0x2f74ea, 0xf28a2c, 0x1fa565, 0xe03088, 0xf5d32f, 0xffffff], hairs = [0x1f1c26, 0x5b3920, 0xb08a45, 0x2b2c48], skin = [0xf3c3a2, 0xe8b08c, 0xd79b77];
    const geo = { b: new THREE.CylinderGeometry(0.13, 0.2, 0.62, 8), h: new THREE.SphereGeometry(0.17, 10, 8), r: new THREE.SphereGeometry(0.182, 10, 5, 0, 7, 0, 1.5), a: new THREE.CylinderGeometry(0.035, 0.045, 0.46, 5) };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V(big, big, big), col = new THREE.Color();
    for (let g = 0; g < 3; g++) {
      const list = seats.filter((_, i) => i % 3 === g), grp = new THREE.Group(), n = list.length; if (!n) continue;
      const up = list.map(() => Math.random() < 0.6);
      const mk = (geo, cnt) => { const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial(), cnt); im.frustumCulled = false; grp.add(im); return im; };
      const B = mk(geo.b, n), H = mk(geo.h, n), R = mk(geo.r, n), A = mk(geo.a, n * 2);
      list.forEach((p, i) => {
        const c = pick(cols), sk = pick(skin), ry = p[3] || 0;
        q.setFromEuler(e.set(0, ry, 0));
        const put = (im, idx, x, y, z, rz, colr) => { const o = V(x * big, y * big, z * big).applyQuaternion(q); const qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, rz)); m4.compose(o.add(V(p[0], p[1], p[2])), qq, s); im.setMatrixAt(idx, m4); im.setColorAt(idx, col.setHex(colr)); };
        put(B, i, 0, 0.31, 0, 0, c); put(H, i, 0, 0.76, 0, 0, sk); put(R, i, 0, 0.78, -0.015, 0, pick(hairs));
        const u = up[i]; put(A, i * 2, 0.23, u ? 0.72 : 0.36, 0.02, u ? -0.35 : 0.3, sk); put(A, i * 2 + 1, -0.23, u ? 0.72 : 0.36, 0.02, u ? 0.35 : -0.3, sk);
      });
      parent.add(grp); crowds.push({ grp, ph: g * 2.1, y: 0 });
    }
  }
  let cheer = 0.3;
  function cloud(parent, x, y, z, s) { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); [[0, 0, 1], [1.1, -0.15, 0.75], [-1.1, -0.2, 0.7], [0.4, 0.4, 0.7]].forEach(a => { const b = mesh(new THREE.SphereGeometry(1, 14, 10), m, a[0], a[1], 0); b.scale.set(a[2], a[2] * 0.7, a[2] * 0.5); g.add(b); }); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g); }

  // 会場1: 競技場
  const stadium = new THREE.Group();
  {
    const g = mesh(new THREE.PlaneGeometry(120, 80), 0x4f9cff); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; stadium.add(g);
    stadium.add(box(70, 1.15, 0.3, 0xffffff, 0, 0.58, -6.2));
    for (let i = -11; i <= 11; i++) stadium.add(box(2.8, 0.72, 0.06, [0x2f7cf6, 0xff9440, 0x2fc890, 0xe93fa6][(i + 44) % 4], i * 3, 0.6, -6.03));
    const seats = [];
    for (let r = 0; r < 8; r++) { stadium.add(box(70, 0.62, 1.05, r % 2 ? 0xc3d2f3 : 0xd3def8, 0, 0.75 + r * 0.62, -7.2 - r * 1.05)); for (let i = -42; i <= 42; i++) if (Math.random() < 0.88) seats.push([i * 0.74 + (r % 2) * 0.37 + rnd(-.06, .06), 1.06 + r * 0.62, -7.2 - r * 1.05]); }
    stadium.add(box(70, 1.6, 0.5, 0x8fa7e0, 0, 6.4, -15.6));
    crowd(stadium, seats);
    for (const [yy, z] of [[8.6, -11], [9.8, -14]]) {
      const pts = []; for (let i = -30; i <= 30; i++) { const x = i * 1.1, y = yy + 0.55 * Math.pow(((x + 66) % 11 - 5.5) / 5.5, 2); pts.push(V(x, y, z)); if (i % 2 === 0) { const t = mesh(new THREE.ConeGeometry(0.33, 0.75, 3), TC[(i / 2 + 60) % 4], x, y - 0.38, z); t.rotation.x = Math.PI; t.scale.z = 0.1; stadium.add(t); } }
      stadium.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0xffffff })));
    }
    cloud(stadium, -9, 17, -40, 3); cloud(stadium, 12, 21, -45, 3.6); cloud(stadium, 1, 26, -50, 3);
  }
  // 会場2: 砂浜
  const beach = new THREE.Group();
  {
    const g = mesh(new THREE.PlaneGeometry(90, 90), 0xf0dcae); g.rotation.x = -Math.PI / 2; g.position.z = -14; g.receiveShadow = true; beach.add(g);
    const sea = mesh(new THREE.PlaneGeometry(260, 120), new THREE.MeshBasicMaterial({ color: 0x3f9df0 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.03, -88); beach.add(sea);
    const foam = mesh(new THREE.PlaneGeometry(260, 1), new THREE.MeshBasicMaterial({ color: 0xffffff })); foam.rotation.x = -Math.PI / 2; foam.position.set(0, 0.05, -28); beach.add(foam); beach.userData.foam = foam;
    const bump = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 10, 6), mat(0xe2c890), 130), m = new THREE.Matrix4();
    for (let i = 0; i < 130; i++) { const s = rnd(.4, 1.1); m.compose(V(rnd(-9, 9), 0, rnd(-26, 6)), new THREE.Quaternion(), V(s, 0.09, s * .6)); bump.setMatrixAt(i, m); } beach.add(bump);
    const seats = [];
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const b = box(0.2, 0.8, 2.7, TC[(i + (s > 0 ? 2 : 0)) % 4], s * 5.6, 0.4, 3 - i * 2.9); beach.add(b); beach.add(box(0.24, 0.12, 2.75, 0xffffff, s * 5.6, 0.85, 3 - i * 2.9)); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) if (Math.random() < .85) seats.push([s * (6.3 + r * .8), 0.1 + r * .3, 4 - i * 2.9 - k * .72, -s * Math.PI / 2]); }
    crowd(beach, seats, 1.25);
    cloud(beach, -14, 15, -90, 5); cloud(beach, 16, 22, -95, 6); cloud(beach, 2, 30, -100, 5);
  }
  // 会場3: 坂道
  const road = new THREE.Group(), R = TUNE.run, segLen = R.seg.map(s => s[0] * R.speed), total = segLen.reduce((a, b) => a + b, 0);
  const A1 = segLen[0], A2 = A1 + segLen[1], A3 = A2 + segLen[2];
  const height = s => 13 * smooth((s - A1) / (A2 - A1)) - 9 * smooth((s - A2) / (A3 - A2));
  {
    const ribbon = (w0, w1, dy, m, st = 3) => { const p = [], ix = []; let n = 0; for (let s = -30; s <= total + 90; s += st) { p.push(w0, height(s) + dy, -s, w1, height(s) + dy, -s); if (n) { const a = n * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } n++; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const o = mesh(g, m); o.receiveShadow = true; o.frustumCulled = false; road.add(o); };
    ribbon(-45, 45, -0.06, mat(0x6ccf72)); ribbon(-3.3, 3.3, 0, mat(0x8f9fcb)); ribbon(-3.5, -3.25, 0.02, mat(0xffffff)); ribbon(3.25, 3.5, 0.02, mat(0xffffff));
    const dn = Math.floor(total / 5), dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.02, 2), mat(0xffffff), dn), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const fence = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.7, 2.7), mat(0xfefefe), 260), tr = new THREE.InstancedMesh(new THREE.SphereGeometry(1.5, 10, 8), mat(0x2f9d56), 120), tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.2, .28, 2, 6), mat(0x9b6a42), 120);
    const slope = s => Math.atan2(height(s + 1) - height(s - 1), 2);
    for (let i = 0; i < dn; i++) { const s = i * 5; q.setFromEuler(e.set(slope(s), 0, 0)); m.compose(V(0, height(s) + 0.02, -s), q, V(1, 1, 1)); dash.setMatrixAt(i, m); }
    const col = new THREE.Color(), seats = [];
    for (let i = 0; i < 260; i++) { const s = Math.floor(i / 2) * 2.8 - 12, x = (i % 2 ? 1 : -1) * 4.3; q.setFromEuler(e.set(slope(s), 0, 0)); m.compose(V(x, height(s) + .35, -s), q, V(1, 1, 1)); fence.setMatrixAt(i, m); fence.setColorAt(i, col.setHex(TC[(Math.floor(i / 2) + i % 2 * 2) % 4])); if (Math.random() < .8) seats.push([x + Math.sign(x) * rnd(.6, 1), height(s) + .1, -s, -Math.sign(x) * 1.2]); if (Math.random() < .6) seats.push([x + Math.sign(x) * rnd(1.4, 2), height(s) + .25, -s - 1, -Math.sign(x) * 1.2]); }
    for (let i = 0; i < 120; i++) { const s = i * (total + 60) / 120, x = (i % 2 ? 1 : -1) * rnd(8, 17), k = rnd(.8, 1.5); m.compose(V(x, height(s) + 2.6 * k, -s), new THREE.Quaternion(), V(k, k * 1.2, k)); tr.setMatrixAt(i, m); m.compose(V(x, height(s) + .8, -s), new THREE.Quaternion(), V(1, 1, 1)); tk.setMatrixAt(i, m); }
    [dash, fence, tr, tk].forEach(o => { o.frustumCulled = false; road.add(o); });
    crowd(road, seats, 1.25);
    const arch = (s, txt, c) => { const g = new THREE.Group(); g.add(cyl(.2, .2, 4.4, c, -3.6, 2.2, 0), cyl(.2, .2, 4.4, c, 3.6, 2.2, 0), box(7.9, 1.1, .4, c, 0, 4.7, 0)); const p = mesh(new THREE.PlaneGeometry(5, 1), new THREE.MeshBasicMaterial({ map: textTex(txt, '#fff', null, 640, 128, 96), transparent: true }), 0, 4.7, .22); g.add(p); g.position.set(0, height(s), -s); road.add(g); };
    arch(0, 'START', 0x2f7cf6); arch(total, 'GOAL', 0xec3f94);
    for (const s of [A1, A2, A3]) arch(s, { [A1]: '上り坂', [A2]: '下り坂', [A3]: 'ラスト!' }[s], 0xff9330);
    cloud(road, -30, 45, -total - 70, 9); cloud(road, 30, 55, -total - 70, 10);
  }
  // 会場5: ゴルフ場
  const green = new THREE.Group();
  {
    const g = mesh(new THREE.PlaneGeometry(140, 120), 0x3fae62); g.rotation.x = -Math.PI / 2; g.position.z = -30; g.receiveShadow = true; green.add(g);
    for (let i = 0; i < 9; i++) { const s = mesh(new THREE.PlaneGeometry(140, 2.6), 0x49ba6c); s.rotation.x = -Math.PI / 2; s.position.set(0, .004, 4 - i * 5.2); s.receiveShadow = true; green.add(s); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), tr = new THREE.InstancedMesh(new THREE.SphereGeometry(1.7, 12, 9), mat(0x2c8f4d), 132), tk = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .32, 2.4, 7), mat(0x94613a), 44);
    for (let i = 0; i < 44; i++) { const x = (i - 22) * 1.9 + rnd(-.5, .5), z = -29 - (i % 3) * 3 - Math.abs(x) * -.14, k = rnd(.9, 1.35); m.compose(V(x, 1.1, z), q, V(1, 1, 1)); tk.setMatrixAt(i, m); [[0, 3.6, 1], [-.9, 2.9, .78], [.95, 3, .74]].forEach((a, j) => { m.compose(V(x + a[0] * k, a[1] * k, z + j * .3), q, V(a[2] * k, a[2] * k, a[2] * k)); tr.setMatrixAt(i * 3 + j, m); }); }
    tr.castShadow = true; tr.frustumCulled = tk.frustumCulled = false; green.add(tr, tk);
    const seats = []; for (const s of [-1, 1]) for (let i = 0; i < 26; i++) if (Math.random() < .8) seats.push([s * (7.5 + (i % 2) * .8), 0, 2 - Math.floor(i / 2) * 1.5, -s * 1.3]); crowd(green, seats, 1.2);
    cloud(green, -12, 17, -60, 4); cloud(green, 11, 22, -64, 5);
  }
  // 会場4: 選手選び
  const studio = new THREE.Group();
  { const w = mesh(new THREE.PlaneGeometry(40, 24), new THREE.MeshBasicMaterial({ color: 0x5c97f5 }), 0, 6, -5); studio.add(w); for (let i = -4; i < 5; i++) { const s = mesh(new THREE.PlaneGeometry(1.5, 34), new THREE.MeshBasicMaterial({ color: 0x79aeff }), i * 4, 6, -4.9); s.rotation.z = -.5; studio.add(s); }
    const f = mesh(new THREE.PlaneGeometry(40, 20), 0x3f78e0); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; studio.add(f); const d = cyl(1, 1.1, .16, 0xffffff, 0, .08, 0); d.receiveShadow = true; studio.add(d); }
  const places = { stadium, beach, road, studio, green };
  Object.values(places).forEach(p => { p.visible = false; scene.add(p); });
  const props = new THREE.Group(); scene.add(props);

  // 選手
  const G = { head: new THREE.SphereGeometry(.3, 28, 22), hair: new THREE.SphereGeometry(.317, 28, 14, 0, Math.PI * 2, 0, 1.42), band: new THREE.TorusGeometry(.303, .026, 8, 32), s: new THREE.SphereGeometry(1, 14, 10),
    torso: new THREE.LatheGeometry([[0, 0], [.17, 0], [.19, .03], [.185, .2], [.165, .36], [.12, .43], [0, .46]].map(p => new THREE.Vector2(...p)), 20),
    shorts: new THREE.LatheGeometry([[0, -.1], [.12, -.1], [.19, -.02], [.195, .06], [.17, .1], [0, .1]].map(p => new THREE.Vector2(...p)), 18),
    sleeve: new THREE.CapsuleGeometry(.068, .1, 5, 10), arm: new THREE.CapsuleGeometry(.045, .16, 5, 10), thigh: new THREE.CapsuleGeometry(.088, .13, 5, 12), shin: new THREE.CapsuleGeometry(.055, .2, 5, 10), sock: new THREE.CylinderGeometry(.062, .062, .09, 12), bib: new THREE.PlaneGeometry(.23, .17) };
  const REST = { y: 0, lean: 0, sL: 0, sR: 0, aL: .22, aR: .22, eL: .25, eR: .25, hL: 0, hR: 0, sp: .04, kL: .04, kR: .04, head: 0, headY: 0, twist: 0, mouth: 0 };
  const cache = {};
  function hero(team, mi) {
    const key = team.id + '_' + mi; if (cache[key]) return cache[key];
    const m = team.members[mi], skin = new THREE.MeshLambertMaterial({ color: [0xf6c9a8, 0xeebb96, 0xd9a27c][(m.no) % 3] }), base = skin.color.clone();
    const root = new THREE.Group(); root.rotation.order = 'YXZ';
    const body = new THREE.Group(); body.position.y = .66; root.add(body);
    const add = (p, geo, mt, x, y, z, sx, sy, sz) => { const o = mesh(geo, mt, x, y, z, true); if (sx) o.scale.set(sx, sy, sz); p.add(o); return o; };
    const shirt = mat(team.color), white = mat(0xffffff), hair = mat(m.hc), blk = mat(0x15131c);
    add(body, G.shorts, white, 0, 0, 0);
    const torso = new THREE.Group(); torso.position.y = .06; body.add(torso);
    add(torso, G.torso, shirt, 0, 0, 0);
    const bm = new THREE.MeshLambertMaterial({ map: textTex(String(m.no), team.css, '#fff') });
    const b1 = mesh(G.bib, bm, 0, .2, .2), b2 = mesh(G.bib, bm, 0, .2, -.2); b1.rotation.x = -.06; b2.rotation.y = Math.PI; b2.rotation.x = .06; torso.add(b1, b2);
    const head = new THREE.Group(); head.position.y = .7; torso.add(head);
    add(head, G.head, skin, 0, 0, 0, 1, .96, .96);
    const hr = add(head, G.hair, hair, 0, .02, -.012); hr.rotation.x = -.42;
    const bd = add(head, G.band, shirt, 0, .085, 0); bd.rotation.x = Math.PI / 2 - .12; bd.scale.set(1, .97, 1.5);
    const face = (x, y, z, s, sx, sy, sz, mt) => { const o = mesh(G.s, mt, x, y, z); o.scale.set(s * sx, s * sy, s * sz); head.add(o); return o; };
    for (const s of [-1, 1]) { face(s * .1, -.015, .272, .034, .85, 1.35, .5, blk); face(s * .1 + .008, .012, .289, .011, 1, 1, .6, white); face(s * .17, -.09, .235, .036, 1.2, .7, .5, mat(0xff9aa8)); face(s * .295, -.02, 0, .055, .6, 1, 1, skin); }
    const mouth = face(0, -.115, .27, .03, 1, .5, .5, mat(0xa32b38));
    const H = m.hair, hs = (x, y, z, s) => add(head, G.s, hair, x, y, z, s, s, s);
    if (H === 'bun') hs(0, .33, -.08, .1); if (H === 'twin') { hs(.27, .16, -.1, .105); hs(-.27, .16, -.1, .105); } if (H === 'side') hs(.25, .2, -.12, .12);
    if (H === 'curly') for (let i = -2; i <= 2; i++) { hs(i * .105, .275 - Math.abs(i) * .03, .02, .085); hs(i * .1, .27 - Math.abs(i) * .03, -.13, .085); }
    if (H === 'pony') { const p = add(head, G.s, hair, 0, .02, -.36, .075, .2, .075); p.rotation.x = .35; }
    if (H === 'spike') for (let i = -2; i <= 2; i++) { const c = add(head, new THREE.ConeGeometry(.08, .22, 8), hair, i * .1, .33 - Math.abs(i) * .035, -.03); c.rotation.z = -i * .28; }
    const J = {};
    for (const [k, s] of [['L', 1], ['R', -1]]) {
      const sh = new THREE.Group(); sh.position.set(s * .175, .37, 0); torso.add(sh); add(sh, G.sleeve, shirt, 0, -.07, 0); add(sh, G.arm, skin, 0, -.13, 0, .95, .7, .95);
      const el = new THREE.Group(); el.position.y = -.21; sh.add(el); add(el, G.arm, skin, 0, -.09, 0); add(el, G.s, skin, 0, -.21, 0, .068, .068, .068);
      const hp = new THREE.Group(); hp.position.set(s * .095, -.03, 0); body.add(hp); add(hp, G.thigh, white, 0, -.1, 0); add(hp, G.shin, skin, 0, -.2, 0, 1.15, .75, 1.15);
      const kn = new THREE.Group(); kn.position.y = -.3; hp.add(kn); add(kn, G.shin, skin, 0, -.1, 0); add(kn, G.sock, white, 0, -.2, 0); add(kn, G.s, shirt, 0, -.275, .035, .07, .055, .12);
      J['s' + k] = sh; J['e' + k] = el; J['h' + k] = hp; J['k' + k] = kn;
    }
    const cur = { ...REST };
    const held = [];
    const h = { root, team, m, mi, cur, J, held, nodes: [body, torso, head, ...Object.values(J), mouth], ph: Math.random() * 6, flush: 0,
      // 手に道具を持たせる。reset で外れる
      hold(o, side) { J['e' + side].add(o); o.position.y -= .21; held.push(o); return o; },
      pose(p, k = 1) { for (const n in REST) cur[n] += ((p[n] === undefined ? REST[n] : p[n]) - cur[n]) * k; const c = cur;
        body.position.y = .66 + c.y; torso.rotation.set(c.lean, c.twist, 0); head.rotation.set(c.head, c.headY, 0);
        J.sL.rotation.set(-c.sL, 0, c.aL); J.sR.rotation.set(-c.sR, 0, -c.aR); J.eL.rotation.x = -c.eL; J.eR.rotation.x = -c.eR;
        J.hL.rotation.set(-c.hL, 0, c.sp); J.hR.rotation.set(-c.hR, 0, -c.sp); J.kL.rotation.x = c.kL; J.kR.rotation.x = c.kR;
        mouth.scale.set(.03 + .012 * c.mouth, .014 + .034 * c.mouth, .015); skin.color.copy(base).lerp(RED, h.flush * .6); },
      run(dt, rate, k = .5, lean = .22) { h.ph += dt * rate; const s = Math.sin(h.ph), c = Math.cos(h.ph); h.pose({ y: Math.abs(c) * .05 - .02, lean, sL: -s * 1, sR: s * 1, aL: .16, aR: .16, eL: 1.4, eR: 1.4, hL: s * .95 + .15, hR: -s * .95 + .15, kL: .35 + .85 * Math.max(0, -c), kR: .35 + .85 * Math.max(0, c), head: -lean * .7, mouth: .3 }, k); },
      idle(t, k = .2) { const s = Math.sin(t * 3 + mi); h.pose({ y: s * .008, aL: .24 + s * .03, aR: .24 + s * .03, lean: .02, headY: Math.sin(t * .9 + mi * 2) * .15 }, k); },
      cheer(t, k = .3) { const s = Math.sin(t * 9 + mi); h.pose({ y: Math.max(0, s) * .12, aL: 2.5 + s * .15, aR: 2.5 + s * .15, eL: .2, eR: .2, kL: .1 + Math.max(0, -s) * .4, kR: .1 + Math.max(0, -s) * .4, hL: Math.max(0, -s) * .2, hR: Math.max(0, -s) * .2, mouth: 1 }, k); },
      sad(t, k = .2) { h.pose({ lean: .35, head: .4, aL: .1, aR: .1, sL: .25, sR: .25, eL: .05, eR: .05 }, k); },
      reset() { held.splice(0).forEach(o => o.parent && o.parent.remove(o)); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.setScalar(1); root.visible = true; h.flush = 0; h.pose({}); } };
    h.pose({}); root.visible = false; scene.add(root); return cache[key] = h;
  }
  const RED = new THREE.Color(0xff3b2f);

  // 紙吹雪、土煙
  const PN = 160, conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, .09), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), PN), cp = [], cm = new THREE.Matrix4(), ce = new THREE.Euler(), cq = new THREE.Quaternion(), one = V(1, 1, 1);
  { const c = new THREE.Color(); for (let i = 0; i < PN; i++) { cp.push({ p: V(0, 0, 0), v: V(0, 0, 0), r: Math.random() * 9 }); conf.setColorAt(i, c.setHex([0x2f7cf6, 0xff9440, 0x2fc890, 0xe93fa6, 0xffe14a][i % 5])); } conf.frustumCulled = false; conf.visible = false; scene.add(conf); }
  let confOn = 0;
  function confetti(x, y, z, on = 5) { confOn = on; conf.visible = true; cp.forEach(a => { a.p.set(x + rnd(-3, 3), y + rnd(1, 6), z + rnd(-2, 2.5)); a.v.set(rnd(-.4, .4), rnd(-1.5, -.7), 0); a.top = y + 6; a.bot = y - 2.4; }); }
  const DN = 40, dust = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: .8 }), DN), dp = []; dust.frustumCulled = false; scene.add(dust); let di = 0;
  for (let i = 0; i < DN; i++) dp.push({ p: V(0, -99, 0), v: V(0, 0, 0), l: 0 });
  function puff(x, y, z, n = 5, s = 1) { for (let i = 0; i < n; i++) { const d = dp[di++ % DN]; d.p.set(x + rnd(-.1, .1), y + .05, z + rnd(-.1, .1)); d.v.set(rnd(-1, 1) * s, rnd(.3, 1.2) * s, rnd(-.6, .6) * s); d.l = 1; d.s = s; } }

  // カメラ
  const cam = { p: V(0, 2, 8), l: V(0, 1, 0), tp: V(0, 2, 8), tl: V(0, 1, 0), k: 4, shake: 0 };
  const look = (px, py, pz, lx, ly, lz, snap) => { cam.tp.set(px, py, pz); cam.tl.set(lx, ly, lz); if (snap || cam.snap) { cam.snap = false; cam.p.copy(cam.tp); cam.l.copy(cam.tl); } };
  const TAN = Math.tan(20 * Math.PI / 180);
  const fit = (w, h) => Math.max(h / (2 * TAN), w / (2 * TAN * camera.aspect));   // この幅と高さが入る距離
  let auto = { n: 0, sum: 0, low: 0 }, quality = 2, W = 0, H2 = 0;
  function size() { const r = canvas.parentElement.getBoundingClientRect(); W = r.width; H2 = r.height; renderer.setPixelRatio(quality === 2 ? Math.min(devicePixelRatio || 1, 2) : quality === 1 ? Math.min(devicePixelRatio || 1, 1.25) : 1); renderer.setSize(W, H2, false); camera.aspect = W / Math.max(1, H2); camera.updateProjectionMatrix(); }
  function setQuality(q) { quality = q; renderer.shadowMap.enabled = q > 0; sun.castShadow = q > 0; scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; }); size(); }
  let placeName = '';
  function place(name) { placeName = name; for (const k in places) places[k].visible = k === name; for (const k in cache) cache[k].root.visible = false; clearProps(); conf.visible = false; confOn = 0; cam.shake = 0; cam.k = 4; cam.snap = true; scene.fog.far = name === 'road' ? 150 : 190; }
  // スロー再生用。競技の小物を捨てずに預かり、次の競技が始まるときに捨てる
  const stash = new THREE.Group();
  const drop = g => { while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse(o => { if (o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose(); }); } };
  const keepProps = () => { drop(stash); while (props.children.length) stash.add(props.children[0]); return stash; };
  const backProps = () => { clearProps(); while (stash.children.length) props.add(stash.children[0]); };
  function clearProps() { while (props.children.length) { const c = props.children[0]; props.remove(c); c.traverse(o => { if (o.geometry && !Object.values(G).includes(o.geometry)) o.geometry.dispose(); }); } }
  const pv = V(0, 0, 0);
  // 画面の位置(0〜1)から、奥行き z の面の上の点と、高さ y の面の上の点
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  const aimAt = (x, y, z) => { v2.set(x * 2 - 1, 1 - y * 2); ray.setFromCamera(v2, camera); const o = ray.ray.origin, d = ray.ray.direction, k = (z - o.z) / d.z; return [o.x + d.x * k, o.y + d.y * k]; };
  function project(x, y, z) { pv.set(x, y, z).project(camera); return [(pv.x + 1) / 2 * W, (1 - pv.y) / 2 * H2]; }
  let clock = 0;
  function motion(dt) {
    clock += dt; const k = 1 - Math.exp(-cam.k * dt); cam.p.lerp(cam.tp, k); cam.l.lerp(cam.tl, k); cam.shake = Math.max(0, cam.shake - dt * 1.6);
    camera.position.copy(cam.p); if (cam.shake) camera.position.add(V(rnd(-1, 1), rnd(-1, 1), 0).multiplyScalar(cam.shake * .16)); camera.lookAt(cam.l);
    crowds.forEach(c => { c.grp.position.y = Math.abs(Math.sin(clock * (4 + cheer * 5) + c.ph)) * (.03 + cheer * .16); });
    if (conf.visible) { cp.forEach((a, i) => { a.p.addScaledVector(a.v, dt); a.r += dt * 5; if (a.p.y < a.bot && confOn > 0) a.p.y = a.top; cm.compose(a.p, cq.setFromEuler(ce.set(a.r, a.r * .7, i)), one); conf.setMatrixAt(i, cm); }); conf.instanceMatrix.needsUpdate = true; confOn -= dt; if (confOn < -5) conf.visible = false; }
    let live = 0; dp.forEach(d => { if (d.l <= 0) return; { d.l -= dt * 1.8; d.p.addScaledVector(d.v, dt); d.v.multiplyScalar(.95); } const s = d.l > 0 ? (1.6 - d.l) * d.s * 1.3 * Math.min(1, d.l * 3) : 0; cm.compose(d.p, cq.identity(), V(s, s, s)); dust.setMatrixAt(live++, cm); }); dust.count = live; dust.visible = live > 0; dust.instanceMatrix.needsUpdate = true;
    if (beach.visible) beach.userData.foam.position.z = -28 + Math.sin(clock) * .5;
  }
  function frame(dt, real) {
    motion(dt); renderer.render(scene, camera);
    // 動きが重い端末では影と細かさを落とす
    if (real > 0 && real < .5) { auto.n++; auto.sum += real; if (auto.n >= 90) { const avg = auto.sum / auto.n; auto.n = auto.sum = 0; if (avg > 1 / 42 && quality > 0 && World.autoQuality) { if (++auto.low >= 2) { auto.low = 0; setQuality(quality - 1); } } else auto.low = 0; } }
  }
  addEventListener('resize', size); size();
  return { camera, lit, aimAt, keepProps, backProps, get placeName() { return placeName; }, get aspect() { return camera.aspect; }, scene, props, hero, place, look, fit, project, frame, motion, light, confetti, puff, mesh, box, cyl, mat, textTex, cam, height, total, segEnds: [A1, A2, A3, total], V, setQuality, size, autoQuality: true, cheer: v => { cheer = v; }, get clock() { return clock; }, renderer };
})();
