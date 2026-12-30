/* Dibujo 2.5D con los sprites recortados de las láminas. */
(function () {
'use strict';
const S = window.Sim, M = window.MANIFEST, TW = 32, TH = 16;
const iso = (x, y) => ({x:(x - y) * TW, y:(x + y) * TH});
const EMP = ['egipto','azteca','persia','roma','vikingos','japon'];
const imgs = {};
let emps = [0,1,2,3,4,5], colors = [0,1,2,3,4,5];
const setPlayers = ps => { emps = ps.map(p => p.emp); colors = ps.map(p => p.color); };
const colorOf = i => S.PCOLORS[colors[i]];
function img(n) { let i = imgs[n]; if (!i) { i = imgs[n] = new Image(); i.src = 'art4/' + n + '.webp'; } return i; }
const ready = i => i.complete && i.width > 0;
const ART = ['ayuntamiento','casa','cuartel','aserradero','minaoro','minapiedra','puerto','portal','minauranio','muro','puerta','mercado'];
for (const e of EMP) {
  for (const b of ART) img('b_' + e + '_' + b);
  img('x_' + e + '_barco'); img('x_' + e + '_dios');
  for (const t of ['aldeano','arquero','espada','piquero','caballero','especial','heroe']) for (const [k] of M[e + '_' + t].d) img('u_' + e + '_' + t + '_' + k);
}
for (const n of ['sombra','golem','cultista']) img('x_' + n);
function poly(g, pts, fill) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); }
function oval(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); }
function shadow(g, rx) { oval(g, rx * 0.22, rx * 0.08, rx * 1.05, rx * 0.44, '#1a100030'); oval(g, 0, 0, rx * 0.7, rx * 0.3, '#1a100058'); }
function stars(g, n, y) { if (n < 2) return; g.fillStyle = '#ffd21f'; g.strokeStyle = '#4a3308'; g.lineWidth = 2; g.font = 'bold 12px sans-serif'; const s = '★'.repeat(n), x = -g.measureText(s).width / 2; g.strokeText(s, x, y); g.fillText(s, x, y); g.font = '10px sans-serif'; }

/* ---------- edificios ---------- */
/* Granja, Herrería y Templo no tienen lámina: se componen sobre la casa de cada imperio. */
function extras(g, type, t) {
  if (type === 'granja') {
    poly(g, [[-6,8],[34,-12],[64,3],[24,23]], '#8a5f2c');
    g.strokeStyle = '#e8c14a'; g.lineWidth = 2;
    for (let r = 0; r < 4; r++) for (let k = 0; k < 8; k++) { const x = -1 + k * 5 + r * 8, y = 9 - k * 2.5 + r * 4, s = Math.sin(t * 2 + k + r) * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y - 7); g.stroke(); oval(g, x + s, y - 8, 1.6, 2.6, '#ffdd66'); }
  } else if (type === 'herreria') {
    oval(g, 44, 14, 16, 7, '#3a2a1a70'); poly(g, [[34,4],[56,4],[50,10],[47,10],[50,18],[40,18],[43,10],[38,9]], '#3d434d'); poly(g, [[34,4],[56,4],[53,6],[36,6]], '#8d98a8');
    oval(g, -40, 14, 12, 6, '#5a4634'); for (let k = 0; k < 3; k++) oval(g, -40 + Math.sin(t * 9 + k * 2) * 3, 9 - k * 4 - Math.abs(Math.sin(t * 7 + k)) * 3, 6 - k * 1.5, 7 - k * 1.5, ['#ff6a1a','#ffae2a','#ffe27a'][k]);
    for (let k = 0; k < 3; k++) { const a = (t * 0.6 + k / 3) % 1; oval(g, -34 + a * 10, -34 - a * 30, 5 + a * 8, 4 + a * 6, 'rgba(90,90,90,' + (0.4 * (1 - a)).toFixed(2) + ')'); }
  } else {
    for (const x of [-48, 48]) { g.fillStyle = '#d9d2c2'; g.fillRect(x - 4, -12, 8, 26); g.fillStyle = '#8a6a30'; g.fillRect(x - 7, -16, 14, 5); oval(g, x, -21 - Math.abs(Math.sin(t * 8 + x)) * 2, 4, 6, '#ffb52a'); }
    oval(g, 0, -66, 13 + Math.sin(t * 3) * 2, 13 + Math.sin(t * 3) * 2, '#fff0a055'); oval(g, 0, -66, 8, 8, '#ffd21f');
    g.strokeStyle = '#ffd21f'; g.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + t * 0.5; g.beginPath(); g.moveTo(Math.cos(a) * 10, -66 + Math.sin(a) * 10); g.lineTo(Math.cos(a) * 15, -66 + Math.sin(a) * 15); g.stroke(); }
  }
}
function building(g, b, t) {
  const d = S.BUILDINGS[b.type], e = EMP[emps[b.owner]], composed = !ART.includes(b.type);
  const im = imgs['b_' + e + '_' + (composed ? 'casa' : b.type)], k = Math.max(0.08, b.prog), size = d.size;
  stars(g, b.tier, size * TH + 14);
  if (!ready(im)) return;
  let w = size * TW * 2.05, base = size * TH, flip = 1, dx = 0;
  if (b.type === 'muro') { w = 46; base = 17; flip = b.alongX ? -1 : 1; }
  else if (b.type === 'puerta') { w = 92; base = 26; flip = b.alongX ? -1 : 1; }
  else if (composed) { w = size * TW * 1.5; base = size * TH * 0.7; dx = b.type === 'granja' ? -18 : 0; }
  const h = w * im.height / im.width;
  if (b.type !== 'puerto' && b.type !== 'muro') oval(g, w * 0.09, base * 0.2 - 4, w * 0.54, w * 0.2, '#1a100038');
  g.save(); g.translate(dx, 0); g.scale(flip, 1);
  if (k < 1) {
    g.globalAlpha = 0.25; g.drawImage(im, -w / 2, base - h, w, h); g.globalAlpha = 1;
    g.drawImage(im, 0, im.height * (1 - k), im.width, im.height * k, -w / 2, base - h * k, w, h * k);
    g.strokeStyle = '#7a5130'; g.lineWidth = 2; g.strokeRect(-w * 0.35, base - h * k - 4, w * 0.7, 3);
  } else g.drawImage(im, -w / 2, base - h, w, h);
  g.restore();
  if (composed && k >= 1) extras(g, b.type, t);
  if (b.queue && b.queue.length) { const q = b.queue[0]; g.fillStyle = '#000a'; g.fillRect(-18, base + 3, 36, 5); g.fillStyle = '#ffd24a'; g.fillRect(-18, base + 3, 36 * (1 - q.left / q.total), 5); }
}

/* ---------- unidades ---------- */
const HEIGHT = {aldeano:36, arquero:39, espada:40, piquero:44, caballero:50, heroe:50, sacerdote:40, sombra:40, golem:58, cultista:42, jefe:90, dios:104};
const ESP_H = [46, 44, 74, 50, 42, 40]; // por imperio: Anubis, Jaguar, Elefante, Cuadriga, Hacha, Ninja
const heightOf = u => u.type.startsWith('esp') && u.type !== 'espada' ? ESP_H[+u.type[3]] : HEIGHT[u.type];
const tinted = new Map();
function robe(im) { // Sacerdote: aldeano con hábito blanco
  if (!tinted.has(im)) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.filter = 'brightness(1.55) saturate(.35)'; x.drawImage(im, 0, 0); tinted.set(im, c); }
  return tinted.get(im);
}
function frame(e, type, dir) {
  const t = type === 'sacerdote' ? 'aldeano' : /^esp\d$/.test(type) ? 'especial' : type, [k, flip] = M[e + '_' + t].d[dir];
  return {name:'u_' + e + '_' + t + '_' + k, flip};
}
function sprite(u) {
  if (u.owner < 0) return {im:imgs['x_' + (u.type === 'jefe' ? 'golem' : u.type)], flip:u.dir >= 1 && u.dir <= 3 ? -1 : 1};
  const e = EMP[emps[u.owner]];
  if (u.type === 'dios') return {im:imgs['x_' + e + '_dios'], flip:u.dir >= 1 && u.dir <= 3 ? -1 : 1};
  const f = frame(e, u.type, u.dir), im = imgs[f.name];
  return {im:u.type === 'sacerdote' && ready(im) ? robe(im) : im, flip:f.flip};
}
function staff(g, h, t, healing) {
  g.strokeStyle = '#8a6030'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(9, 0); g.lineTo(11, -h - 4); g.stroke();
  oval(g, 11, -h - 8, healing ? 7 + Math.sin(t * 10) * 2 : 5, healing ? 7 : 5, '#ffe27aaa'); oval(g, 11, -h - 8, 3, 3, '#fff6c0');
}
function unit(g, u, t, simT) {
  if (u.type === 'barco') {
    const im = imgs['x_' + EMP[emps[u.owner]] + '_barco']; if (!ready(im)) return;
    const w = 92, h = w * im.height / im.width, flip = u.dir >= 5 ? -1 : 1, bob = Math.sin(t * 2 + u.id) * 2;
    oval(g, 0, 4, 46, 14, '#0a2a4060'); if (u.anim === 'walk') for (let k = 1; k < 4; k++) oval(g, -flip * (30 + k * 12), 6 + k * 2, 9 + k * 3, 3, 'rgba(230,250,255,' + 0.35 / k + ')');
    g.save(); g.translate(0, bob); g.scale(flip, 1); g.rotate(Math.sin(t * 1.5 + u.id) * 0.03); g.drawImage(im, -w / 2, -h + 14, w, h); g.restore();
    g.fillStyle = colorOf(u.owner); g.fillRect(-18, 18, 36, 4); g.fillStyle = '#fff'; g.fillText(u.cargo.length + '/30', -12, -h + 8); return;
  }
  const {im, flip} = sprite(u); if (!im || !(im.width > 0)) return;
  const h = heightOf(u), w = h * im.width / im.height, ph = t * 10 + u.id, D = u.dir * Math.PI / 4, vx = Math.sin(D), vy = -Math.cos(D);
  shadow(g, Math.min(w * 0.42, 34));
  if (u.owner >= 0) { g.strokeStyle = colorOf(u.owner); g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, Math.min(w * 0.45, 28), Math.min(w * 0.2, 12), 0, 0, 7); g.stroke(); }
  if (u.type === 'dios') oval(g, 0, -h / 2, w * 0.6 + Math.sin(t * 3) * 3, h * 0.55, '#ffe88a30');
  if (u.type === 'jefe') oval(g, 0, -h / 2, w * 0.6, h * 0.55, '#ff30204a');
  let x = 0, y = 0, rot = 0, sy = 1;
  if (u.anim === 'walk') { y = -Math.abs(Math.sin(ph)) * 3; rot = Math.sin(ph) * 0.07; }
  else if (u.anim === 'melee') { const k = Math.max(0, Math.sin(ph * 1.2)); x = vx * k * 8; y = vy * k * 4; rot = (vx >= 0 ? 1 : -1) * k * 0.18; }
  else if (u.anim === 'shoot') x = -vx * Math.max(0, Math.sin(ph * 0.8)) * 3;
  else if (u.anim === 'work') { rot = Math.sin(ph) * 0.2; sy = 1 - Math.max(0, Math.sin(ph)) * 0.08; }
  else sy = 1 + Math.sin(t * 2 + u.id) * 0.015;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, sy);
  g.save(); g.scale(flip, 1); g.drawImage(im, -w / 2, -h + 3, w, h);
  if (simT - u.hurt < 0.15) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6; g.drawImage(im, -w / 2, -h + 3, w, h); }
  g.restore();
  if (u.type === 'sacerdote') staff(g, h, t, u.anim === 'heal');
  g.restore();
  if (simT - u.healed < 0.3) { g.fillStyle = '#6cff6c'; g.font = 'bold 13px sans-serif'; g.fillText('✚', 6, -h - ((t * 20) % 10)); g.font = '10px sans-serif'; }
  if (u.anim === 'work') oval(g, vx * 12, -6 + Math.sin(ph * 2) * 3, 2, 2, '#ffe9a0');
  if (u.anim === 'melee' && Math.sin(ph * 1.2) > 0.6) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); const a = Math.atan2(vy, vx); g.arc(vx * 9, -h * 0.45 + vy * 6, 12, a - 1, a + 1); g.stroke(); }
}
function corpse(g, c, age) {
  const u = c.u;
  if (u.type === 'barco') { g.globalAlpha = Math.max(0, 1 - age / 1.5); g.translate(0, age * 14); const im = imgs['x_' + EMP[emps[u.owner]] + '_barco']; if (ready(im)) g.drawImage(im, -46, -60, 92, 92 * im.height / im.width); return; }
  const {im, flip} = sprite(u); if (!im || !(im.width > 0)) return;
  const h = heightOf(u), w = h * im.width / im.height, k = Math.min(1, age / 0.45);
  oval(g, 0, 0, w * 0.5 * (1 + k), w * 0.2, '#5a000040');
  g.globalAlpha = Math.max(0, 1 - Math.max(0, age - 0.8) / 0.8);
  g.rotate(k * k * 1.5 * (u.id % 2 ? 1 : -1)); g.scale(flip, 1); g.drawImage(im, -w / 2, -h + 3, w, h);
}

/* ---------- terreno ---------- */
const rnd = n => { const v = Math.sin(n * 127.1 + 0.7) * 43758.5453; return v - Math.floor(v); };
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, h = (a, b) => rnd(a * 57 + b * 131);
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return h(xi, yi) * (1 - u) * (1 - v) + h(xi + 1, yi) * u * (1 - v) + h(xi, yi + 1) * (1 - u) * v + h(xi + 1, yi + 1) * u * v;
}
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
/* [hierba/arena base, manchas, borde de playa, detalle] por imperio; el último es la isla central. */
const LAND = [['#d9bd7c','#c49e5c','#ecd9a4','#9a8a4a'], ['#5f8f3a','#86793c','#d8c58a','#3f7a2a'], ['#c59a62','#a9824a','#e2c791','#8a8a3a'],
  ['#86a447','#a58f54','#dcc88e','#5c8a30'], ['#dfe7ea','#a9b7a6','#f4f7f8','#6f8a70'], ['#7ea84e','#98a058','#ddcc96','#4f8432'], ['#b08a5a','#8c6a44','#cfb282','#6a6a48']];
const terrain = new Map();
function islandCanvas(i, emp) {
  const key = i + '_' + emp; if (terrain.has(key)) return terrain.get(key);
  const s = S.ISLANDS[i], L = LAND[i === 6 ? 6 : emp], W = Math.ceil((s.r + 1) * TW * 2.9), H = Math.ceil(W / 2) + 40;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), ox = W / 2, oy = H / 2 - 12;
  const center = iso(s.x, s.y), at = (wx, wy) => { const p = iso(wx, wy); return [p.x - center.x + ox, p.y - center.y + oy]; };
  const ring = (grow, wob) => { const pts = []; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, r = s.r + grow + (noise(Math.cos(a) * 4 + i * 9, Math.sin(a) * 4) - 0.5) * wob; pts.push(at(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r)); } return pts; };
  const coast = ring(0.55, 0.7);
  poly(g, coast.map(p => [p[0], p[1] + 20]), '#4a3420'); poly(g, coast.map(p => [p[0], p[1] + 13]), '#6e4e30'); poly(g, coast.map(p => [p[0], p[1] + 6]), '#94704a'); poly(g, coast, L[2]);
  // Relieve: mapa de alturas con ruido e iluminación desde arriba-izquierda (solo visual).
  const sw = W >> 1, sh = H >> 1, low = document.createElement('canvas'); low.width = sw; low.height = sh;
  const lg = low.getContext('2d'), data = lg.createImageData(sw, sh), a = rgb(L[0]), b = rgb(L[1]), beach = rgb(L[2]);
  const height = (x, y) => noise(x * 0.22, y * 0.22) * 0.7 + noise(x * 0.55, y * 0.55) * 0.3;
  for (let py = 0; py < sh; py++) for (let px = 0; px < sw; px++) {
    const ix = px * 2 - ox + center.x, iy = py * 2 - oy + center.y, wx = (ix / TW + iy / TH) / 2, wy = (iy / TH - ix / TW) / 2, d = Math.hypot(wx - s.x, wy - s.y);
    if (d > s.r + 0.3) continue;
    const h = height(wx, wy), light = 1 + (h - height(wx - 0.7, wy - 0.7)) * 1.5 + (noise(wx * 3.1, wy * 3.1) - 0.5) * 0.13 + (h - 0.5) * 0.18;
    const mix = Math.max(0, Math.min(1, (noise(wx * 0.33 + 40, wy * 0.33) - 0.48) * 3.2)), edge = Math.max(0, Math.min(1, (d + noise(wx, wy) * 1.6 - s.r + 0.6))), o = (py * sw + px) * 4;
    for (let n = 0; n < 3; n++) data.data[o + n] = ((a[n] * (1 - mix) + b[n] * mix) * (1 - edge) + beach[n] * edge) * light;
    data.data[o + 3] = 255 * Math.max(0, Math.min(1, (s.r + 0.3 - d) * 2));
  }
  lg.putImageData(data, 0, 0); g.drawImage(low, 0, 0, W, H);
  // Detalles planos: matas, flores, piedrecitas.
  for (let n = 0; n < s.r * s.r * 3; n++) {
    const an = rnd(i * 100 + n) * 6.283, d = Math.sqrt(rnd(i * 300 + n + 1)) * (s.r - 0.9), [x, y] = at(s.x + Math.cos(an) * d, s.y + Math.sin(an) * d), k = n % 9;
    if (k < 6) { g.strokeStyle = k % 2 ? L[3] : L[1]; g.lineWidth = 1.1; g.beginPath(); for (let j = -2; j <= 2; j++) { g.moveTo(x + j * 1.3, y); g.lineTo(x + j * 2.4 + rnd(n + j), y - 3 - rnd(n * 3 + j) * (emp === 0 || i === 6 ? 2 : 5)); } g.stroke(); }
    else if (k < 8) { oval(g, x + 1, y + 1, 3.4, 1.8, '#00000040'); oval(g, x, y, 3, 2, '#a89c88'); oval(g, x - 1, y - 0.7, 1.4, 0.9, '#d6ccba'); }
    else if (emp !== 0 && i !== 6) for (let j = 0; j < 5; j++) oval(g, x + (rnd(n + j) - 0.5) * 16, y + (rnd(n - j) - 0.5) * 8, 1.4, 1.2, ['#fff','#ff6a4a','#e9d35a','#fff','#cfe8ff','#ffb3cb'][emp]);
  }
  g.strokeStyle = '#ffffff50'; g.lineWidth = 2; g.beginPath(); coast.forEach((p, n) => n ? g.lineTo(p[0], p[1] + 20) : g.moveTo(p[0], p[1] + 20)); g.closePath(); g.stroke();
  const out = {c, x:center.x - ox, y:center.y - oy, shore:ring(1.1, 0.7).map(p => [p[0] + center.x - ox, p[1] + center.y - oy + 16])};
  terrain.set(key, out); return out;
}
function island(g, i, emp, t) {
  const L = islandCanvas(i, emp), path = () => { g.beginPath(); L.shore.forEach((p, n) => n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
  path(); g.lineJoin = 'round'; g.strokeStyle = '#3fb7b838'; g.lineWidth = 70; g.stroke(); g.strokeStyle = '#6fd6c848'; g.lineWidth = 34; g.stroke();
  g.strokeStyle = 'rgba(240,255,255,' + (0.35 + 0.25 * Math.sin(t * 1.8 + i)).toFixed(2) + ')'; g.lineWidth = 5 + Math.sin(t * 1.8 + i) * 3; g.setLineDash([26, 9, 8, 9]); g.lineDashOffset = -t * 9; g.stroke(); g.setLineDash([]);
  g.drawImage(L.c, L.x, L.y);
}

/* ---------- mar ---------- */
let caustic = null;
function causticPattern(g) {
  if (!caustic) {
    const c = document.createElement('canvas'), S0 = 384; c.width = c.height = S0; const x = c.getContext('2d'), d = x.createImageData(S0, S0);
    const wrap = (u, v, n, off) => { const xi = Math.floor(u), yi = Math.floor(v), fx = u - xi, fy = v - yi, h = (a, b) => rnd(((a % n + n) % n) * 57 + ((b % n + n) % n) * 131 + off), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
      return h(xi, yi) * (1 - sx) * (1 - sy) + h(xi + 1, yi) * sx * (1 - sy) + h(xi, yi + 1) * (1 - sx) * sy + h(xi + 1, yi + 1) * sx * sy; };
    for (let py = 0; py < S0; py++) for (let px = 0; px < S0; px++) {
      const u = px / S0, v = py / S0, n = wrap(u * 5, v * 5, 5, 3) * 0.65 + wrap(u * 11, v * 11, 11, 9) * 0.35, o = (py * S0 + px) * 4;
      d.data[o] = 130; d.data[o + 1] = 215; d.data[o + 2] = 230; d.data[o + 3] = Math.pow(Math.max(0, 1 - Math.abs(n - 0.5) * 7), 2) * 62 + Math.max(0, wrap(u * 3, v * 3, 3, 20) - 0.5) * 70;
    }
    x.putImageData(d, 0, 0); caustic = g.createPattern(c, 'repeat');
  }
  return caustic;
}
function sea(g, x0, y0, x1, y1, t) {
  const grad = g.createLinearGradient(x0, y0, x0, y1); grad.addColorStop(0, '#1b5c86'); grad.addColorStop(1, '#17486e'); g.fillStyle = grad; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (const [sx, sy, al] of [[9, 4, 0.85], [-6, 7, 0.6]]) {
    const ox = (t * sx) % 384, oy = (t * sy) % 384; g.save(); g.globalAlpha = al; g.translate(ox, oy * 0.5); g.scale(1, 0.5); g.fillStyle = causticPattern(g);
    g.fillRect(x0 - ox - 384, (y0 - oy * 0.5) * 2 - 768, x1 - x0 + 768, (y1 - y0) * 2 + 1536); g.restore();
  }
  g.lineWidth = 2; g.lineCap = 'round';
  for (let iy = Math.floor(y0 / 46); iy <= y1 / 46; iy++) for (let ix = Math.floor(x0 / 110); ix <= x1 / 110; ix++) {
    const r = rnd(ix * 31 + iy * 57), ph = t * 0.9 + r * 6.28, x = ix * 110 + r * 80 + Math.sin(ph) * 12, y = iy * 46 + rnd(r * 99) * 30 + Math.cos(ph) * 3, a = 0.55 * Math.max(0, Math.sin(ph));
    if (a < 0.03) continue;
    g.strokeStyle = 'rgba(225,245,255,' + a.toFixed(2) + ')'; g.beginPath(); g.moveTo(x - 16, y); g.quadraticCurveTo(x - 7, y - 7, x, y - 1); g.quadraticCurveTo(x + 8, y - 5, x + 15, y); g.stroke();
  }
}
function whale(g, age) {
  const x = -40 + age * 80, y = -Math.sin(age * Math.PI) * 46, a = (age - 0.5) * 1.9;
  for (const [sx, k] of [[-38, age], [38, 1 - age]]) if (k < 0.3) { for (let i = 0; i < 7; i++) oval(g, sx + (i - 3) * 7, -Math.sin((k / 0.3) * Math.PI) * (8 + i % 3 * 6), 3, 3, '#dff4ffcc'); oval(g, sx, 2, 26 * (0.5 + k * 2), 7, '#ffffff40'); }
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1.6, 1.6);
  oval(g, 0, 0, 30, 12, '#2f4a63'); oval(g, 3, 5, 24, 6, '#c9d8e2');
  poly(g, [[-26,0],[-43,-11],[-38,0],[-43,11]], '#2f4a63'); poly(g, [[0,6],[-10,18],[8,9]], '#25394d'); oval(g, 19, -3, 2, 2, '#0a1018'); g.restore();
}
/* ---------- puentes, banderas y recursos ---------- */
function bridge(g, s) {
  const a = iso(s.x1, s.y1), b = iso(s.x2, s.y2), dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), nx = -dy / l * 20, ny = dx / l * 14;
  poly(g, [[a.x + nx, a.y + ny + 14], [b.x + nx, b.y + ny + 14], [b.x - nx, b.y - ny + 14], [a.x - nx, a.y - ny + 14]], '#00000035');
  poly(g, [[a.x + nx, a.y + ny], [b.x + nx, b.y + ny], [b.x - nx, b.y - ny], [a.x - nx, a.y - ny]], '#9a6b3e');
  g.strokeStyle = '#5d3b1f'; g.lineWidth = 2; g.beginPath();
  for (let d = 0; d <= l; d += 11) { const k = d / l; g.moveTo(a.x + dx * k + nx, a.y + dy * k + ny); g.lineTo(a.x + dx * k - nx, a.y + dy * k - ny); }
  g.stroke();
  for (const side of [1, -1]) { g.strokeStyle = '#c79a5e'; g.lineWidth = 3; g.beginPath(); g.moveTo(a.x + nx * side, a.y + ny * side - 8); g.lineTo(b.x + nx * side, b.y + ny * side - 8); g.stroke();
    g.fillStyle = '#5d3b1f'; for (let d = 0; d <= l; d += 33) g.fillRect(a.x + dx * d / l + nx * side - 2, a.y + dy * d / l + ny * side - 10, 4, 11); }
}
function flag(g, color, t) { oval(g, 0, 0, 9, 4, '#00000050'); g.fillStyle = '#5d3b1f'; g.fillRect(-1.5, -34, 3, 34); poly(g, [[1,-34],[20,-30 + Math.sin(t * 6) * 3],[1,-21]], color); }
function pyramid(g, w, h, col, dark) { poly(g, [[-w,0],[0,w / 2],[0,-h]], col); poly(g, [[0,w / 2],[w,0],[0,-h]], dark); }
function tree(g, E) {
  shadow(g, 13); g.fillStyle = '#6b4a2a'; g.fillRect(-2.5, -20, 5, 20);
  if (E < 3) for (const [x, y] of [[-10,-21],[10,-21],[-7,-30],[7,-30],[0,-34]]) { oval(g, x * 0.8, y, 9, 4, '#2c6a2e'); oval(g, x * 0.8 - 2, y - 1.5, 6, 2.4, '#5ba645'); }
  else if (E === 5) for (const [x, y] of [[-7,-24],[7,-24],[0,-32]]) { oval(g, x, y, 9, 8, '#d97f9d'); oval(g, x - 2, y - 2, 5, 5, '#f8c0d2'); }
  else for (let i = 0; i < 3; i++) { g.save(); g.translate(0, -9 - i * 8); pyramid(g, 13 - i * 3, 17, E === 4 ? '#487a5c' : '#4f8a40', E === 4 ? '#28493a' : '#2c5728'); g.restore(); }
}
function ore(g, c, t, glow) {
  shadow(g, 18); if (glow) oval(g, 0, 0, 26, 13, 'rgba(80,255,120,' + (0.25 + 0.1 * Math.sin(t * 3)) + ')');
  for (const [x, y, w, h] of [[-10,0,9,15],[9,2,8,12],[0,6,10,20],[-4,-3,7,17]]) { g.save(); g.translate(x, y); pyramid(g, w, h, c[0], c[1]); poly(g, [[-w * 0.4,-h * 0.35],[0,-h],[-1,-h * 0.4]], '#ffffff55'); g.restore(); }
}
window.Render = {iso, building, unit, corpse, tree, ore, oval, poly, frame, island, sea, whale, bridge, flag, rnd, setPlayers, colorOf, EMP, TW, TH};
})();
