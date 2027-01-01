// GitHub Pages など、ファイルを置くだけの場所で動く通信。online.js が使う room 機能と同じ形を用意する。
// 自前のサーバーは持たず、誰でも使える公開の中継所(MQTT)を2か所同時に使う。片方が止まっても続けられる。
// 中継所は誰でものぞけるので、中身は合言葉から作った鍵で暗号化する。合言葉を知らない人には読めず、まぎれ込めない。
(() => {
  if (window.claude && window.claude.use) return;
  const HUBS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
  const GAP = 100, GONE = 20000, MAX = 12, LIMIT = 4096, enc = new TextEncoder(), dec = new TextDecoder();
  const hex = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => b.toString(16).padStart(2, '0')).join('');
  async function secret(name) {
    const base = await crypto.subtle.importKey('raw', enc.encode(name), 'PBKDF2', false, ['deriveBits']);
    const b = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('star-taiikusai/v1'), iterations: 300000 }, base, 512));
    return { key: await crypto.subtle.importKey('raw', b.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), topic: 'star-taiikusai/v1/' + Array.from(b.slice(32, 48), x => x.toString(16).padStart(2, '0')).join('') };
  }
  async function join(name) {
    const { key, topic } = await secret(name), me = hex(8), others = new Map(), subs = new Set(), up = new Set();
    let mine = {}, n = 0, over = false, queued = false, told = false, clients = [], clock = 0;
    const peer = (id, presence, seq) => Object.freeze({ peer: id, by: null, kind: 'viewer', guest: true, isMe: id === me, sameTab: id === me, presence, updatedAt: Date.now(), seq });
    const list = () => [peer(me, { ...mine }, 0), ...others.values()];
    const fire = () => { if (told) return; told = true; setTimeout(() => { told = false; const peers = list(); subs.forEach(f => f({ peers, joined: [], left: [], updated: [] })); }, 0); };
    async function say(m, to) { m = JSON.stringify({ i: me, n: ++n, ...m }); const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(m))), out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12); for (const q of to || up) q.publish(topic, out, { qos: 0 }); }
    const flush = () => { queued = false; if (!over && up.size && Object.keys(mine).length) say({ p: mine }); };
    const later = () => { if (!queued) { queued = true; setTimeout(flush, GAP); } };
    async function hear(data) {
      if (over || data.length < 29 || data.length > LIMIT + 200) return; let m;
      try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: data.slice(0, 12) }, key, data.slice(12)))); } catch (e) { return; }
      if (over || !m || typeof m.i !== 'string' || !/^[0-9a-f]{16}$/.test(m.i) || m.i === me || !Number.isInteger(m.n)) return;
      const had = others.get(m.i);
      if (m.h) { later(); return; } // 来たばかりの人に、自分の今の状態を知らせる
      if (m.x) { if (others.delete(m.i)) fire(); return; }
      if ((had && m.n <= had.seq) || (!had && others.size >= MAX) || !m.p || typeof m.p !== 'object' || Array.isArray(m.p)) return;
      others.set(m.i, peer(m.i, m.p, m.n)); fire();
    }
    // スマホで画面を戻したときは、待たずにつなぎ直す
    const wake = () => { if (!document.hidden && !over) clients.forEach(c => { if (!c.connected) c.reconnect(); }); };
    const bye = () => { if (!over && up.size) say({ x: 1 }); };
    const stop = () => { over = true; subs.clear(); clearInterval(clock); document.removeEventListener('visibilitychange', wake); window.removeEventListener('pagehide', bye); clients.forEach(c => c.end(true)); up.clear(); };
    const room = { name, peers: list, connected: () => up.size > 0,
      presence(d) { if (over) return Promise.reject({ code: 'invalid_argument', message: 'left' }); const x = { ...mine }; for (const k in d) if (d[k] === null) delete x[k]; else x[k] = JSON.parse(JSON.stringify(d[k])); if (enc.encode(JSON.stringify(x)).length > LIMIT) return Promise.reject({ code: 'invalid_argument', message: '4KiB' }); mine = x; later(); fire(); return Promise.resolve(); },
      onPeers(f) { subs.add(f); fire(); return () => subs.delete(f); },
      async leave() { if (over) return; const p = up.size ? say({ x: 1 }) : null; over = true; subs.clear(); try { await p; } catch (e) {} setTimeout(stop, 300); } };
    document.addEventListener('visibilitychange', wake); window.addEventListener('pagehide', bye);
    clock = setInterval(() => { for (const [k, o] of others) if (up.size && Date.now() - o.updatedAt > GONE) { others.delete(k); fire(); } }, 2000);
    return new Promise((ok, no) => {
      const t = setTimeout(() => { stop(); no({ code: 'upstream_error', message: 'no hub' }); }, 12000);
      clients = HUBS.map(u => { const c = mqtt.connect(u, { clientId: 'star-' + hex(8), clean: true, keepalive: 20, reconnectPeriod: 1500, connectTimeout: 7000, queueQoSZero: false, resubscribe: false });
        c.on('connect', () => c.subscribe(topic, { qos: 0 }, e => { if (e || over) return; up.add(c); clearTimeout(t); ok(room); say({ h: 1 }, [c]); later(); fire(); }));
        c.on('close', () => { up.delete(c); fire(); }); c.on('error', () => {}); c.on('message', (_, d) => hear(d)); return c; });
    });
  }
  window.starNet = true;
  window.claude = { use: async c => c === 'room' && window.mqtt && window.crypto && crypto.subtle ? Object.freeze({ join }) : null };
})();
