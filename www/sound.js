/* Sonidos básicos sintetizados. Canales: tropas, efectos, enemigos. */
(function () {
'use strict';
let ac = null, noiseBuf = null; const last = {}, vol = {musica:60, general:70, tropas:70, efectos:70, enemigos:70};
try { Object.assign(vol, JSON.parse(localStorage.getItem('vol'))); } catch (e) { /* sin almacenamiento */ }
function init() {
  if (!ac) { ac = new AudioContext(); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state === 'suspended') ac.resume();
  if (musicOn && !timer) startMusic();
}
function set(k, v) { vol[k] = +v; if (bus) bus.gain.value = musicGain(); try { localStorage.setItem('vol', JSON.stringify(vol)); } catch (e) { /* da igual */ } }
function env(src, v, dur, at) { const a = ac.createGain(); a.gain.setValueAtTime(v, at); a.gain.exponentialRampToValueAtTime(0.001, at + dur); src.connect(a).connect(ac.destination); src.start(at); src.stop(at + dur); }
function tone(v, type, f0, f1, dur, delay) { const at = ac.currentTime + (delay || 0), o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); env(o, v, dur, at); }
function noise(v, freq, dur, delay) { const at = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.connect(ac.destination);
  const a = ac.createGain(); a.gain.setValueAtTime(v * 2, at); a.gain.exponentialRampToValueAtTime(0.001, at + dur); s.connect(a).connect(f); s.start(at); s.stop(at + dur); }
const SOUNDS = {
  coin:['efectos', 150, v => { tone(v, 'sine', 1300, 1300, 0.08); tone(v, 'sine', 1750, 1750, 0.15, 0.08); }],
  flag:['efectos', 150, v => { noise(v, 700, 0.15); tone(v, 'triangle', 500, 800, 0.15); }],
  splash:['efectos', 500, v => { noise(v, 600, 0.5); noise(v * 0.7, 1500, 0.3, 0.1); }],
  place:['efectos', 120, v => { noise(v, 250, 0.15); tone(v, 'sine', 160, 70, 0.15); }],
  holy:['tropas', 600, v => [330, 415, 494].forEach(f => tone(v, 'sine', f, f * 1.02, 0.5))],
  click:['efectos', 60, v => tone(v, 'triangle', 700, 500, 0.06)],
  step:['tropas', 280, v => noise(v * 0.4, 300, 0.05)],
  melee:['tropas', 220, v => { noise(v, 3000, 0.09); tone(v * 0.5, 'square', 900, 600, 0.08); }],
  shoot:['tropas', 200, v => { noise(v, 1800, 0.12); tone(v * 0.5, 'triangle', 500, 150, 0.1); }],
  work:['efectos', 420, v => { tone(v, 'square', 220, 90, 0.07); noise(v * 0.5, 1200, 0.05); }],
  death:['tropas', 150, v => tone(v, 'sawtooth', 300, 60, 0.35)],
  enemy:['enemigos', 250, v => tone(v, 'sawtooth', 140, 70, 0.18)],
  cannon:['efectos', 250, v => { noise(v * 1.5, 120, 0.3); tone(v, 'sine', 100, 40, 0.3); }],
  built:['efectos', 300, v => { tone(v, 'triangle', 440, 440, 0.12); tone(v, 'triangle', 660, 660, 0.2, 0.12); }],
  heal:['tropas', 900, v => [660, 880, 1100].forEach((f, i) => tone(v * 0.6, 'sine', f, f, 0.25, i * 0.09))],
  anvil:['efectos', 800, v => { tone(v, 'square', 1500, 1400, 0.06); tone(v, 'sine', 2300, 2250, 0.3); noise(v, 4000, 0.05); }],
  chat:['efectos', 100, v => tone(v, 'sine', 900, 1200, 0.1)],
  wave:['enemigos', 1000, v => { tone(v * 1.5, 'sawtooth', 110, 160, 0.9); tone(v, 'sawtooth', 165, 220, 0.9, 0.15); }],
  win:['efectos', 1000, v => [523, 659, 784, 1046].forEach((f, i) => tone(v * 1.5, 'triangle', f, f, 0.35, i * 0.18))],
  lose:['efectos', 1000, v => [392, 330, 262, 196].forEach((f, i) => tone(v * 1.5, 'sawtooth', f, f * 0.97, 0.45, i * 0.3))]
};
function play(name) {
  if (!ac) return; const [ch, gap, fn] = SOUNDS[name], now = performance.now();
  if (now - (last[name] || 0) < gap) return; last[name] = now;
  const v = vol.general / 100 * vol[ch] / 100 * 0.14; if (v > 0.0005) fn(v);
}
/* Música original de la pantalla de inicio: cuerdas, tambores, arpa y trompa en re dórico. */
let musicOn = false, timer = null, bus = null, step = 0, when = 0;
const musicGain = () => vol.musica / 100 * vol.general / 100 * 0.5;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function voice(type, n, at, dur, v, attack, cutoff) {
  const o = ac.createOscillator(), a = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.value = cutoff;
  a.gain.setValueAtTime(0.0001, at); a.gain.linearRampToValueAtTime(v, at + attack); a.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(f).connect(a).connect(bus); o.start(at); o.stop(at + dur + 0.05);
}
function drum(at, v, freq, dur) {
  const o = ac.createOscillator(), a = ac.createGain(); o.frequency.setValueAtTime(freq * 2, at); o.frequency.exponentialRampToValueAtTime(freq, at + 0.08);
  a.gain.setValueAtTime(v, at); a.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(a).connect(bus); o.start(at); o.stop(at + dur);
  const s = ac.createBufferSource(), b = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq * 9;
  b.gain.setValueAtTime(v * 0.5, at); b.gain.exponentialRampToValueAtTime(0.0001, at + 0.12); s.connect(f).connect(b).connect(bus); s.start(at); s.stop(at + 0.14);
}
const CHORDS = [[50,57,62,65],[48,55,60,64],[50,57,62,65],[43,55,59,62],[46,53,58,62],[48,55,60,64],[45,52,57,60],[50,57,62,66]];
/* Melodía: [nota, duración en corcheas]; 0 = silencio. Un compás = 8. */
const TUNE = [[74,3],[76,1],[77,2],[74,2], [76,4],[72,2],[0,2], [74,2],[77,2],[81,3],[79,1], [79,4],[74,4], [77,3],[79,1],[77,2],[74,2], [76,2],[79,2],[76,2],[72,2], [72,3],[71,1],[69,4], [74,8]];
const MELODY = []; { let p = 0; for (const [n, d] of TUNE) { MELODY[p] = [n, d]; p += d; } }
const BEAT = 60 / 92 / 2;
function schedule() {
  while (when < ac.currentTime + 0.5) {
    const i = step % 8, bar = Math.floor(step / 8) % 8, loop = Math.floor(step / 64), ch = CHORDS[bar];
    if (i === 0) { for (const n of ch) { voice('sawtooth', n, when, BEAT * 9, 0.05, 0.5, 900); voice('sawtooth', n + 0.08, when, BEAT * 9, 0.04, 0.6, 900); } voice('triangle', ch[0] - 12, when, BEAT * 8, 0.22, 0.05, 600); }
    voice('triangle', ch[[0,1,2,3,2,1,2,3][i]] + 12, when, BEAT * 2.2, 0.07, 0.005, 2500);
    if (i === 0 || i === 3 || i === 4) drum(when, i === 0 ? 0.5 : 0.28, 55, 0.5);
    if (i === 6) drum(when, 0.22, 90, 0.3);
    if (bar % 4 === 3 && i === 7) drum(when, 0.3, 70, 0.3);
    const m = loop > 0 || bar >= 0 ? MELODY[step % 64] : null;
    if (m && m[0]) { voice(loop % 2 ? 'square' : 'sawtooth', m[0] - 12, when, BEAT * m[1] * 1.05, loop % 2 ? 0.05 : 0.09, 0.09, 1500); voice('sine', m[0], when, BEAT * m[1], 0.05, 0.12, 4000); }
    step++; when += BEAT;
  }
}
function startMusic() {
  bus = ac.createGain(); bus.gain.value = musicGain(); bus.connect(ac.destination); step = 0; when = ac.currentTime + 0.1; schedule(); timer = setInterval(schedule, 150);
}
function music(on) {
  musicOn = on;
  if (on) { if (ac && !timer) startMusic(); }
  else if (timer) { clearInterval(timer); timer = null; bus.gain.setTargetAtTime(0, ac.currentTime, 0.2); const old = bus; bus = null; setTimeout(() => old.disconnect(), 1500); }
}
window.Sound = {init, set, play, vol, music};
})();
