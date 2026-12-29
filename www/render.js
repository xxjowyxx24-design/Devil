/* Dibujo 2.5D: usa los sprites recortados de las láminas del juego; luz arriba-izquierda. */
(function () {
'use strict';
const S = window.Sim, TW = 32, TH = 16;
const iso = (x, y) => ({x:(x - y) * TW, y:(x + y) * TH});
const EMP = ['egipto','azteca','persia','roma','vikingos','japon'];
const imgs = {};
let emps = [0,1,2,3,4,5];
const setEmpires = a => { emps = a; };
function img(n) { let i = imgs[n]; if (!i) { i = imgs[n] = new Image(); i.src = 'art/' + n + '.png'; } return i; }
for (const e of EMP) {
  for (const b of ['ayuntamiento','casa','cuartel','aserradero','minaoro','minapiedra','puerto','portal']) img('b_' + e + '_' + b);
  for (const u of ['aldeano','arquero','espada','piquero','caballero']) for (let p = 0; p < 3; p++) img('u_' + e + '_' + u + '_' + p);
}
for (const n of ['barco','dios','sombra','golem','cultista']) img('x_' + n);
function poly(g, pts, fill) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); }
function oval(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); }
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.min(255, v * f) | 0).join(',') + ')'; };
function box(g, w, h, z, col) {
  const d = w / 2, t = -z - h, b = -z;
  poly(g, [[-w,b],[0,b+d],[0,t+d],[-w,t]], shade(col, 0.95));
  poly(g, [[0,b+d],[w,b],[w,t],[0,t+d]], shade(col, 0.65));
  poly(g, [[-w,t],[0,t-d],[w,t],[0,t+d]], shade(col, 1.15));
}
function pyramid(g, w, h, z, col) {
  const d = w / 2;
  poly(g, [[-w,-z],[0,-z+d],[0,-z-h]], shade(col, 1.05));
  poly(g, [[0,-z+d],[w,-z],[0,-z-h]], shade(col, 0.65));
}
/* Sombra direccional + oclusión en la base. */
function shadow(g, rx, h) {
  oval(g, h * 0.3, h * 0.1, rx + h * 0.2, rx * 0.42, '#00000030');
  oval(g, 0, 0, rx * 0.8, rx * 0.34, '#00000050');
}
/* Edificios sin lámina propia (muros, torres, mercado, mina de uranio). */
function drawn(g, type, owner, k) {
  const d = S.BUILDINGS[type], E = S.EMPIRES[emps[owner]], w = d.size * TW * 0.82, h = d.h * k;
  shadow(g, w, h);
  if (type === 'muro' || type === 'puerta') {
    box(g, w, h, 0, E.wall); for (const x of [-w * 0.5, w * 0.5]) box(g, 6, 6, h, E.wall);
    if (type === 'puerta') poly(g, [[-w*.7,-2],[-w*.3,6],[-w*.3,-h*.6],[-w*.7,-h*.7]], '#3b2616');
  } else if (type === 'mercado') {
    for (const [x, c] of [[-w * .45, E.color], [w * .45, '#e8d9a8'], [0, E.roof]]) { g.save(); g.translate(x, x ? 0 : w * .2); box(g, w * .25, 10, 0, '#8a6038'); pyramid(g, w * .34, 12, 16, c); g.restore(); }
  } else if (type === 'minauranio') {
    pyramid(g, w * 0.9, h * 1.5, 0, '#6d6a60'); for (const [x, s] of [[-18, 20], [0, 34], [18, 24]]) { g.save(); g.translate(x, 12); pyramid(g, 8, s * k, 0, '#4cf27a'); g.restore(); }
  } else {
    box(g, w * 0.55, h, 0, E.wall); box(g, w * 0.75, 8, h, E.wall);
    g.fillStyle = '#2a1a0c'; g.fillRect(-w * .3, -h * .55, 4, 10);
    if (type === 'canones') { oval(g, 0, -h - 14, 9, 7, '#222'); g.strokeStyle = '#222'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, -h - 14); g.lineTo(20, -h - 8); g.stroke(); }
    else if (type !== 'torreon') pyramid(g, w * 0.6, 20, h + 8, E.roof);
    if (type === 'megatorre') { pyramid(g, w * 0.4, 24, h + 22, E.color); oval(g, 0, -h - 48, 5, 5, '#ffe27a'); }
  }
}
function stars(g, b, y) { if (b.tier > 1) { g.fillStyle = '#ffd21f'; g.strokeStyle = '#4a3308'; g.lineWidth = 2; g.font = 'bold 12px sans-serif'; const s = '★'.repeat(b.tier); g.strokeText(s, -g.measureText(s).width / 2, y); g.fillText(s, -g.measureText(s).width / 2, y); g.font = '10px sans-serif'; } }
function building(g, b, t) {
  stars(g, b, S.BUILDINGS[b.type].size * TH + 14);
  const d = S.BUILDINGS[b.type], im = imgs['b_' + EMP[emps[b.owner]] + '_' + b.type], k = Math.max(0.08, b.prog);
  if (!im) return drawn(g, b.type, b.owner, 0.3 + 0.7 * b.prog);
  if (!im.complete || !im.width) return;
  const w = d.size * TW * 1.9, h = w * im.height / im.width, base = d.size * TH * 0.95;
  if (b.type !== 'puerto') oval(g, w * 0.08, base * 0.15, w * 0.52, w * 0.22, '#00000038');
  if (k < 1) { // construcción: el edificio va subiendo
    g.globalAlpha = 0.25; g.drawImage(im, -w / 2, base - h, w, h); g.globalAlpha = 1;
    g.drawImage(im, 0, im.height * (1 - k), im.width, im.height * k, -w / 2, base - h * k, w, h * k);
    g.strokeStyle = '#7a5130'; g.lineWidth = 2; g.strokeRect(-w * .35, base - h * k - 4, w * .7, 3);
  } else g.drawImage(im, -w / 2, base - h, w, h);
  if (b.queue && b.queue.length) { const q = b.queue[0]; g.fillStyle = '#000a'; g.fillRect(-16, base + 2, 32, 4); g.fillStyle = '#ffd24a'; g.fillRect(-16, base + 2, 32 * (1 - q.left / q.total), 4); }
}
/* 3 poses por tropa + espejo = 8 direcciones (N,NE,E,SE,S,SW,W,NW). */
const FOOT = [[2,1],[2,-1],[0,-1],[0,-1],[1,1],[0,1],[0,1],[2,1]];
const HORSE = [[1,1],[2,1],[2,1],[2,1],[1,1],[0,1],[0,1],[0,1]];
const HEIGHT = {aldeano:34, arquero:35, espada:36, heroe:45, piquero:36, caballero:44, dios:96, golem:56, jefe:88, sombra:38, cultista:40};
function sprite(u) {
  if (u.owner < 0) return {im:imgs['x_' + (u.type === 'jefe' ? 'golem' : u.type)], flip:u.dir >= 1 && u.dir <= 3 ? -1 : 1};
  if (u.type === 'dios') return {im:imgs.x_dios, flip:u.dir >= 1 && u.dir <= 3 ? -1 : 1};
  let [pose, flip] = (u.type === 'caballero' ? HORSE : FOOT)[u.dir];
  if (u.type === 'arquero' && u.anim === 'shoot') { pose = 2; flip = u.dir >= 5 ? -1 : 1; }
  return {im:imgs['u_' + EMP[emps[u.owner]] + '_' + (u.type === 'heroe' ? 'espada' : u.type) + '_' + pose], flip};
}
function unit(g, u, t, simT) {
  if (u.type === 'barco') {
    const im = imgs.x_barco; if (!im.width) return;
    shadow(g, 32, 10); const flip = u.dir >= 5 ? -1 : 1, bob = Math.sin(t * 2 + u.id) * 2;
    g.save(); g.translate(0, bob); g.scale(flip, 1); g.rotate(Math.sin(t * 1.5 + u.id) * 0.03); g.drawImage(im, -36, -52, 72, 72 * im.height / im.width); g.restore();
    g.fillStyle = S.PCOLORS[u.owner]; g.fillRect(-16, 14, 32, 3); g.fillStyle = '#fff'; g.fillText(u.cargo.length + '/30', -12, -56); return;
  }
  const {im, flip} = sprite(u); if (!im || !im.width) return;
  const h = HEIGHT[u.type], w = h * im.width / im.height, ph = t * 10 + u.id, D = u.dir * Math.PI / 4, vx = Math.sin(D), vy = -Math.cos(D);
  shadow(g, Math.min(w * 0.5, 34), h * 0.3);
  if (u.owner >= 0) { g.strokeStyle = S.PCOLORS[u.owner]; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, w * 0.45, w * 0.2, 0, 0, 7); g.stroke(); }
  if (u.type === 'dios') oval(g, 0, -h / 2, w * 0.7 + Math.sin(t * 3) * 3, h * 0.6, '#ffe88a40');
  if (u.type === 'jefe') oval(g, 0, -h / 2, w * 0.6, h * 0.55, '#ff30204a');
  let x = 0, y = 0, rot = 0, sy = 1;
  if (u.anim === 'walk') { y = -Math.abs(Math.sin(ph)) * 3; rot = Math.sin(ph) * 0.07; }
  else if (u.anim === 'melee') { const k = Math.max(0, Math.sin(ph * 1.2)); x = vx * k * 7; y = vy * k * 4; rot = (vx >= 0 ? 1 : -1) * k * 0.18; }
  else if (u.anim === 'shoot') { x = -vx * Math.max(0, Math.sin(ph * 0.8)) * 2.5; }
  else if (u.anim === 'work') { rot = Math.sin(ph) * 0.2; sy = 1 - Math.max(0, Math.sin(ph)) * 0.08; }
  else sy = 1 + Math.sin(t * 2 + u.id) * 0.015;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(flip, sy);
  g.drawImage(im, -w / 2, -h + 3, w, h);
  if (u.type === 'heroe') crown(g, -h + 3);
  if (simT - u.hurt < 0.15) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(im, -w / 2, -h + 3, w, h); }
  g.restore();
  if (u.anim === 'work') oval(g, vx * 12, -6 + Math.sin(ph * 2) * 3, 2, 2, '#ffe9a0');
  if (u.anim === 'melee' && Math.sin(ph * 1.2) > 0.6) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); const a = Math.atan2(vy, vx); g.arc(vx * 8, -h * 0.45 + vy * 6, 11, a - 1, a + 1); g.stroke(); }
}
/* ---------- terreno y mar ---------- */
const rnd = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
const patterns = {};
function ground(g, color) {
  if (!patterns[color]) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = color; x.fillRect(0, 0, 128, 128);
    for (let k = 0; k < 420; k++) { x.fillStyle = k % 2 ? '#ffffff1c' : '#3a250c1e'; x.fillRect(rnd(k) * 126, rnd(k + 999) * 127, 1 + rnd(k + 7) * 3, 1 + rnd(k + 9)); }
    for (let k = 0; k < 14; k++) oval(x, 12 + rnd(k + 50) * 104, 12 + rnd(k + 80) * 104, 8 + rnd(k) * 10, 3 + rnd(k + 3) * 4, k % 2 ? '#ffffff12' : '#00000012');
    patterns[color] = g.createPattern(c, 'repeat');
  }
  return patterns[color];
}
/* Adornos planos (no estorban al construir). E = imperio, -1 = isla central. */
function decor(g, E, n) {
  const k = n % 4;
  if (k === 0) { oval(g, 1, 1, 4, 2, '#00000030'); oval(g, 0, 0, 3.5, 2.2, E === 4 ? '#b9c4ca' : '#a89c86'); oval(g, 5, 2, 2, 1.3, '#8d826f'); }
  else if (E === 0 || E === -1) { g.strokeStyle = '#8a6a3555'; g.lineWidth = 1; g.beginPath(); g.moveTo(-7, 0); g.quadraticCurveTo(0, -3, 7, 0); g.moveTo(-4, 3); g.quadraticCurveTo(1, 1, 6, 3); g.stroke(); }
  else {
    g.strokeStyle = E === 4 ? '#7f9a8c' : E === 2 ? '#8a7a3a' : '#4f7d33'; g.lineWidth = 1.2; g.beginPath(); for (let i = -2; i <= 2; i++) { g.moveTo(i * 1.5, 0); g.lineTo(i * 2.6, -5 - (i % 2 ? 0 : 2)); } g.stroke();
    if (k === 1) oval(g, 4, -3, 1.6, 1.6, ['', '#ff6a4a', '#e9d35a', '#f4f0e0', '#cfe8ff', '#ffb3cb'][E] || '#fff');
  }
}
function sea(g, x0, y0, x1, y1, t) {
  g.lineWidth = 2; g.lineCap = 'round';
  for (let iy = Math.floor(y0 / 36); iy <= y1 / 36; iy++) for (let ix = Math.floor(x0 / 90); ix <= x1 / 90; ix++) {
    const r = rnd(ix * 31 + iy * 57), ph = t * 0.9 + r * 6.28, x = ix * 90 + r * 70 + Math.sin(ph) * 10, y = iy * 36 + rnd(r * 99) * 24 + Math.cos(ph) * 3, a = 0.12 + 0.2 * Math.max(0, Math.sin(ph));
    g.strokeStyle = 'rgba(200,235,255,' + a.toFixed(2) + ')'; g.beginPath(); g.moveTo(x - 14, y); g.quadraticCurveTo(x - 7, y - 6, x, y); g.quadraticCurveTo(x + 7, y - 4, x + 13, y); g.stroke();
  }
}
/* Ballena saltando: age va de 0 a 1. */
function whale(g, age) {
  const x = -40 + age * 80, y = -Math.sin(age * Math.PI) * 46, a = (age - 0.5) * 1.9;
  for (const [sx, k] of [[-38, age], [38, 1 - age]]) if (k < 0.3) { for (let i = 0; i < 7; i++) oval(g, sx + (i - 3) * 7, -Math.sin((k / 0.3) * Math.PI) * (8 + i % 3 * 6), 3, 3, '#dff4ffcc'); oval(g, sx, 2, 26 * (0.5 + k * 2), 7, '#ffffff40'); }
  g.save(); g.translate(x, y); g.rotate(a);
  oval(g, 0, 0, 30, 12, '#2f4a63'); oval(g, 3, 5, 24, 6, '#c9d8e2');
  poly(g, [[-26,0],[-43,-11],[-38,0],[-43,11]], '#2f4a63'); poly(g, [[0,6],[-10,18],[8,9]], '#25394d'); oval(g, 19, -3, 2, 2, '#0a1018'); g.restore();
}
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
function flag(g, color, t) {
  oval(g, 0, 0, 9, 4, '#00000050'); g.fillStyle = '#5d3b1f'; g.fillRect(-1.5, -34, 3, 34);
  poly(g, [[1,-34],[20,-30 + Math.sin(t * 6) * 3],[1,-21]], color);
}
function crown(g, y) {
  poly(g, [[-8,y],[-9,y-10],[-4,y-5],[0,y-13],[4,y-5],[9,y-10],[8,y]], '#ffd21f');
  g.strokeStyle = '#6b4a08'; g.lineWidth = 1.2; g.stroke(); oval(g, 0, y - 3, 1.8, 1.8, '#e0302a');
}
/* Muerte: cae, se desvanece. */
function corpse(g, c, age) {
  const u = c.u; if (u.type === 'barco') { g.globalAlpha = Math.max(0, 1 - age / 1.5); g.translate(0, age * 14); }
  const {im, flip} = u.type === 'barco' ? {im:imgs.x_barco, flip:1} : sprite({...u, anim:'idle'});
  if (!im || !im.width) return;
  const h = HEIGHT[u.type] || 44, w = h * im.width / im.height, k = Math.min(1, age / 0.45);
  oval(g, 0, 0, w * 0.5 * (1 + k), w * 0.2, '#5a000040');
  g.globalAlpha = Math.max(0, 1 - Math.max(0, age - 0.8) / 0.8);
  g.rotate(k * k * 1.5 * (u.id % 2 ? 1 : -1)); g.scale(flip, 1); g.drawImage(im, -w / 2, -h + 3, w, h);
  if (u.type === 'heroe') crown(g, -h + 3);
}
function tree(g, E) {
  shadow(g, 10, 26); g.fillStyle = '#6b4a2a'; g.fillRect(-2, -18, 4, 18);
  if (E < 3) for (const [x, y] of [[-9,-19],[9,-19],[-6,-27],[6,-27],[0,-30]]) oval(g, x * .8, y, 8, 3.5, x < 0 ? '#4f9a44' : '#2f7034');
  else if (E === 5) { for (const [x, y] of [[-6,-22],[6,-22],[0,-29]]) oval(g, x, y, 8, 7, x > 0 ? '#d97f9d' : '#f3acc4'); }
  else for (let i = 0; i < 3; i++) pyramid(g, 11 - i * 2, 16, 8 + i * 7, E === 4 ? '#355d4a' : '#3f6b35');
}
function ore(g, c, t, glow) {
  shadow(g, 16, 14); if (glow) oval(g, 0, 0, 24, 12, 'rgba(80,255,120,' + (0.25 + 0.1 * Math.sin(t * 3)) + ')');
  for (const [x, y, w, h] of [[-9,0,8,13],[8,2,7,10],[0,5,9,18]]) { g.save(); g.translate(x, y); pyramid(g, w, h, 0, c); g.restore(); }
}
window.Render = {setEmpires, crown, ground, decor, sea, whale, bridge, flag, rnd, iso, building, unit, corpse, tree, ore, oval, poly, EMP, TW, TH};
})();
