/* Dibujo 2.5D: usa los sprites recortados de las láminas del juego; luz arriba-izquierda. */
(function () {
'use strict';
const S = window.Sim, TW = 32, TH = 16;
const iso = (x, y) => ({x:(x - y) * TW, y:(x + y) * TH});
const EMP = ['egipto','azteca','persia','roma','vikingos','japon'];
const imgs = {};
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
  const d = S.BUILDINGS[type], E = S.EMPIRES[owner], w = d.size * TW * 0.82, h = d.h * k;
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
function building(g, b, t) {
  const d = S.BUILDINGS[b.type], im = imgs['b_' + EMP[b.owner] + '_' + b.type], k = Math.max(0.08, b.prog);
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
const HEIGHT = {aldeano:34, arquero:35, espada:36, piquero:36, caballero:44, dios:96, golem:56, jefe:88, sombra:38, cultista:40};
function sprite(u) {
  if (u.owner < 0) return {im:imgs['x_' + (u.type === 'jefe' ? 'golem' : u.type)], flip:u.dir >= 1 && u.dir <= 3 ? -1 : 1};
  if (u.type === 'dios') return {im:imgs.x_dios, flip:u.dir >= 1 && u.dir <= 3 ? -1 : 1};
  let [pose, flip] = (u.type === 'caballero' ? HORSE : FOOT)[u.dir];
  if (u.type === 'arquero' && u.anim === 'shoot') { pose = 2; flip = u.dir >= 5 ? -1 : 1; }
  return {im:imgs['u_' + EMP[u.owner] + '_' + u.type + '_' + pose], flip};
}
function unit(g, u, t, simT) {
  if (u.type === 'barco') {
    const im = imgs.x_barco; if (!im.width) return;
    shadow(g, 32, 10); const flip = u.dir >= 5 ? -1 : 1, bob = Math.sin(t * 2 + u.id) * 2;
    g.save(); g.translate(0, bob); g.scale(flip, 1); g.rotate(Math.sin(t * 1.5 + u.id) * 0.03); g.drawImage(im, -36, -52, 72, 72 * im.height / im.width); g.restore();
    g.fillStyle = S.EMPIRES[u.owner].color; g.fillRect(-16, 14, 32, 3); g.fillStyle = '#fff'; g.fillText(u.cargo.length + '/30', -12, -56); return;
  }
  const {im, flip} = sprite(u); if (!im || !im.width) return;
  const h = HEIGHT[u.type], w = h * im.width / im.height, ph = t * 10 + u.id, D = u.dir * Math.PI / 4, vx = Math.sin(D), vy = -Math.cos(D);
  shadow(g, Math.min(w * 0.5, 34), h * 0.3);
  if (u.owner >= 0) { g.strokeStyle = S.EMPIRES[u.owner].color; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, w * 0.45, w * 0.2, 0, 0, 7); g.stroke(); }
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
  if (simT - u.hurt < 0.15) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.7; g.drawImage(im, -w / 2, -h + 3, w, h); }
  g.restore();
  if (u.anim === 'work') oval(g, vx * 12, -6 + Math.sin(ph * 2) * 3, 2, 2, '#ffe9a0');
  if (u.anim === 'melee' && Math.sin(ph * 1.2) > 0.6) { g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); const a = Math.atan2(vy, vx); g.arc(vx * 8, -h * 0.45 + vy * 6, 11, a - 1, a + 1); g.stroke(); }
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
window.Render = {iso, building, unit, corpse, tree, ore, oval, poly, EMP, TW, TH};
})();
