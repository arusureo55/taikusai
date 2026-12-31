// 効果音と拍。すべてその場で合成する
const Sfx = (() => {
  let ac, out, crowdG, vol = 0.8, vib = true;
  function init() { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try {
    ac = new C(); out = ac.createGain(); out.gain.value = vol; out.connect(ac.destination);
    const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < n; i++) { l = l * .93 + (Math.random() * 2 - 1) * .07; d[i] = l * 3; }
    noiseB = b; const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = .5; crowdG = ac.createGain(); crowdG.gain.value = .05; s.connect(f).connect(crowdG).connect(out); s.start(); } catch (e) { ac = null; } }
  let noiseB;
  function tone(f, d = .12, type = 'square', g = .12, to, at = 0) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), a = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(a).connect(out); o.start(t); o.stop(t + d + .02); }
  function noise(d = .2, f = 1200, g = .3, at = 0) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noiseB; q.type = 'lowpass'; q.frequency.value = f; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(q).connect(a).connect(out); s.start(t, Math.random()); s.stop(t + d); }
  const S = {
    init, tap: () => tone(520, .05, 'triangle', .16), step: () => noise(.06, 700, .25), ui: () => { tone(660, .06, 'triangle', .2); tone(990, .08, 'triangle', .14, 0, .05); },
    good: () => { tone(660, .1, 'square', .07); tone(880, .16, 'square', .07, 0, .08); }, best: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, .16, 'square', .07, 0, i * .06)),
    bad: () => { tone(240, .35, 'sawtooth', .1, 80); noise(.4, 500, .6); }, crash: () => { noise(.7, 700, 1); for (let i = 0; i < 5; i++) tone(rnd(110, 190), .1, 'triangle', .3, 60, i * .07); },
    go: () => { tone(1320, .4, 'square', .14); tone(1980, .4, 'square', .08); }, count: () => tone(660, .12, 'square', .1), jump: () => tone(300, .18, 'triangle', .22, 620), push: p => { noise(.18, 900, .5 + p * .5); tone(110, .16, 'triangle', .35, 55); },
    brace: () => { tone(190, .1, 'square', .14); tone(1200, .12, 'triangle', .14); }, warn: () => { tone(1040, .07, 'square', .08); tone(1040, .07, 'square', .08, 0, .1); }, heart: () => { tone(66, .12, 'sine', .7, 44); tone(60, .14, 'sine', .55, 40, .17); },
    beat: hi => { tone(120, .14, 'sine', .55, 45); noise(.05, 5000, .12); if (hi) tone(880, .1, 'square', .06); },
    win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .24, 'square', .07, 0, i * .12)), lose: () => [392, 349, 311, 262].forEach((f, i) => tone(f, .26, 'triangle', .16, 0, i * .17)),
    crowd: v => { if (ac) crowdG.gain.setTargetAtTime(v, ac.currentTime, .25); }, roar: () => { if (!ac) return; const t = ac.currentTime; crowdG.gain.cancelScheduledValues(t); crowdG.gain.setTargetAtTime(.5, t, .08); crowdG.gain.setTargetAtTime(.07, t + .7, .5); },
    vibrate: p => { if (vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} },
    set: (v, b) => { vol = v; vib = b; if (out) out.gain.value = v; }, hush: on => { if (ac) { on ? ac.suspend() : ac.resume(); } }
  };
  // 簡単な伴奏
  const bass = [131, 131, 165, 131, 175, 175, 196, 196], mel = [523, 0, 659, 784, 0, 659, 587, 0, 698, 0, 880, 784, 698, 0, 587, 0]; let next = 0, bi = 0, on = 0;
  S.music = bpm => { on = bpm; next = 0; };
  S.tick = () => { if (!ac || !on || ac.state !== 'running') return; const st = 30 / on; if (next < ac.currentTime - .2) next = ac.currentTime + .05; while (next < ac.currentTime + .12) { const at = next - ac.currentTime; if (bi % 2 === 0) { tone(90, .1, 'sine', .3, 45, at); tone(bass[(bi / 2) % 8], st * 1.6, 'triangle', .13, 0, at); } else noise(.03, 6000, .07, at); const m = mel[bi % 16]; if (m) tone(m, st * .8, 'square', .018, 0, at); bi++; next += st; } };
  return S;
})();
