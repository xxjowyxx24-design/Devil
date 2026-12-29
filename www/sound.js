/* Sonidos básicos sintetizados. Canales: tropas, efectos, enemigos. */
(function () {
'use strict';
let ac = null, noiseBuf = null; const last = {}, vol = {general:70, tropas:70, efectos:70, enemigos:70};
try { Object.assign(vol, JSON.parse(localStorage.getItem('vol'))); } catch (e) { /* sin almacenamiento */ }
function init() {
  if (!ac) { ac = new AudioContext(); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  if (ac.state === 'suspended') ac.resume();
}
function set(k, v) { vol[k] = +v; try { localStorage.setItem('vol', JSON.stringify(vol)); } catch (e) { /* da igual */ } }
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
window.Sound = {init, set, play, vol};
})();
