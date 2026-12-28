/* Dibujo isométrico 2.5D procedural: luz desde arriba-izquierda, sombra hacia abajo-derecha. */
(function () {
'use strict';
const S = window.Sim, TW = 32, TH = 16;
const iso = (x, y) => ({x:(x - y) * TW, y:(x + y) * TH});
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.min(255, v * f) | 0).join(',') + ')'; };
function poly(g, pts, fill) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = fill; g.fill(); }
function oval(g, x, y, rx, ry, fill) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = fill; g.fill(); }
/* Prisma isométrico centrado en (0,0), semiancho w, altura h, base a la altura z. */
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
function shadow(g, rx, h) {
  oval(g, h * 0.35, h * 0.12, rx + h * 0.3, rx * 0.45 + h * 0.08, '#00000038');
  oval(g, 0, 0, rx, rx * 0.48, '#00000040');
}
function building(g, b, t) {
  const d = S.BUILDINGS[b.type], E = S.EMPIRES[b.owner], w = d.size * TW * 0.82, k = 0.3 + 0.7 * b.prog, h = d.h * k;
  shadow(g, w, h);
  if (b.type === 'puerto') {
    box(g, w, 6, -2, '#8a6038'); for (const x of [-w * 0.5, w * 0.5]) box(g, 4, 14, 4, '#5d4126');
    box(g, w * 0.3, 14, 4, E.wall); return;
  }
  if (b.type === 'muro' || b.type === 'puerta') {
    box(g, w, h, 0, E.wall); for (const x of [-w * 0.5, w * 0.5]) box(g, 6, 6, h, E.wall);
    if (b.type === 'puerta') poly(g, [[-w*.7,-2],[-w*.3,6],[-w*.3,-h*.6],[-w*.7,-h*.7]], '#3b2616');
    return;
  }
  if (d.res) {
    if (d.res === 'wood') { box(g, w * 0.6, h * 0.5, 0, '#8a6038'); pyramid(g, w * 0.8, h * 0.8, h * 0.5, E.roof); for (let i = 0; i < 3; i++) oval(g, w * 0.4 + i * 7, w * 0.25 - i * 3, 5, 5, '#b5834d'); }
    else { const c = {gold:'#d8a928', stone:'#9a9ca0', uranium:'#3ee06a'}[d.res];
      pyramid(g, w * 0.95, h * 1.6, 0, '#8d7a63'); poly(g, [[-w*.45,w*.18],[-w*.15,w*.34],[-w*.15,-h*.4],[-w*.45,-h*.5]], '#1c140c');
      for (let i = 0; i < 4; i++) box(g, 6, 6, -w * 0.3 + i * 2, c); }
    return;
  }
  if (d.range) { // torres
    box(g, w * 0.55, h, 0, E.wall); box(g, w * 0.75, 8, h, E.wall);
    if (b.type === 'canones') { oval(g, 0, -h - 14, 9, 7, '#222'); g.strokeStyle = '#222'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, -h - 14); g.lineTo(20, -h - 8); g.stroke(); }
    else pyramid(g, w * 0.6, 20, h + 8, E.roof);
    if (b.type === 'megatorre') { pyramid(g, w * 0.4, 24, h + 22, E.color); oval(g, 0, -h - 48, 5, 5, '#ffe27a'); }
    return;
  }
  box(g, w * 1.02, 5, 0, shade(E.wall, 0.7).startsWith('rgb') ? '#8b8172' : E.wall);
  if (b.type === 'portal') {
    box(g, w * 0.7, 8, 5, E.wall);
    for (const x of [-w * 0.45, w * 0.45]) { g.save(); g.translate(x, 0); box(g, 7, h * 0.7, 12, E.wall); g.restore(); }
    pyramid(g, 12, h, 14, '#e8b93a'); oval(g, 0, -h - 20, 8 + Math.sin(t * 4) * 2, 8, '#fff3a0aa');
  } else if (b.type === 'mercado') {
    for (const [x, c] of [[-w * .45, E.color], [w * .45, '#e8d9a8'], [0, E.roof]]) { g.save(); g.translate(x, x ? 0 : w * .2); box(g, w * .25, 10, 5, '#8a6038'); pyramid(g, w * .34, 12, 22, c); g.restore(); }
  } else if (b.type === 'cuartel') {
    box(g, w * 0.8, h * 0.6, 5, E.wall); pyramid(g, w * 0.85, h * 0.5, 5 + h * 0.6, E.roof);
    g.fillStyle = '#4a3308'; g.fillRect(-w * .9, -34, 2, 34); poly(g, [[-w*.9,-34],[-w*.9+16,-29],[-w*.9,-22]], E.color);
  } else if (E.style === 'pyramid') {
    for (let i = 0; i < 4; i++) box(g, w * (0.85 - i * 0.18), h / 4, 5 + i * h / 4, E.wall); box(g, w * 0.16, h * 0.3, 5 + h, E.roof);
  } else if (E.style === 'pagoda') {
    const n = d.size > 3 ? 3 : d.size > 2 ? 2 : 1;
    for (let i = 0; i < n; i++) { const f = 1 - i * 0.24; box(g, w * 0.6 * f, h * 0.45, 5 + i * h * 0.62, E.wall); pyramid(g, w * 0.95 * f, h * 0.38, 5 + h * 0.45 + i * h * 0.62, E.roof); }
  } else {
    box(g, w * 0.78, h * 0.65, 5, E.wall);
    g.fillStyle = shade(E.wall, 1.25); for (let i = 1; i < 5; i++) g.fillRect(-w * .78 + i * w * .15, -h * .65 - 3 + i * w * .075, 3, h * .65);
    const top = 5 + h * 0.65;
    if (E.style === 'dome') { box(g, w * .45, 8, top, E.wall); oval(g, 0, -top - 14, w * .3, h * .32, E.roof); oval(g, -w * .1, -top - 20, w * .08, h * .08, '#ffffff66'); pyramid(g, 4, 10, top + h * .28 + 12, '#e8b93a'); }
    else if (E.style === 'flat') { box(g, w * .82, 5, top, E.wall); box(g, w * .35, h * .35, top + 5, E.wall); box(g, w * .38, 3, top + 5 + h * .35, E.roof); }
    else pyramid(g, w * 0.92, h * 0.6, top, E.roof);
  }
  poly(g, [[-w*.45,w*.17],[-w*.27,w*.26],[-w*.27,w*.26-14],[-w*.45,w*.17-14]], '#2a1a0c');
}
/* Ángulo en pantalla de cada dirección N, NE, ... NW. */
const DIRS = [0,1,2,3,4,5,6,7].map(i => ({x:Math.sin(i * Math.PI / 4), y:-Math.cos(i * Math.PI / 4)}));
function unit(g, u, t, simT) {
  const def = S.UNITS[u.type], v = DIRS[u.dir], walk = u.anim === 'walk', ph = t * 9 + u.id;
  if (u.type === 'barco') {
    shadow(g, 30, 16); const sx = v.x * 26, sy = v.y * 13, bob = Math.sin(t * 2 + u.id) * 2; g.translate(0, bob);
    poly(g, [[sx,sy-10],[-v.y*13,v.x*7-10],[-sx,-sy-10],[v.y*13,-v.x*7-10]], '#8a5a32');
    poly(g, [[sx,sy-10],[v.y*13,-v.x*7-10],[-sx,-sy-10],[0,8]], '#5d3b1f');
    g.fillStyle = '#4a3018'; g.fillRect(-1, -52, 3, 42); poly(g, [[-18,-48],[18,-48],[14,-26],[-14,-26]], '#efe2c0');
    g.fillStyle = S.EMPIRES[u.owner].color; g.fillRect(-14, -40, 28, 6);
    g.fillStyle = '#fff'; g.fillText(u.cargo.length + '/30', -10, -56); return;
  }
  const enemy = u.owner < 0;
  const col = enemy ? {sombra:'#2b2440', golem:'#8b8b84', cultista:'#5a1d52', jefe:'#6e2f22'}[u.type] : u.type === 'aldeano' ? '#cdb891' : S.EMPIRES[u.owner].color;
  const sc = u.type === 'dios' ? 2.6 : u.type === 'jefe' ? 2.1 : u.type === 'golem' ? 1.6 : 1;
  shadow(g, 8 * sc, 14 * sc); g.scale(sc, sc);
  if (u.type === 'dios') oval(g, 0, -13, 13 + Math.sin(t * 3) * 2, 19, '#ffe88a44');
  const mounted = u.type === 'caballero', lift = mounted ? 10 : 0;
  const bob = walk ? Math.abs(Math.sin(ph)) * 1.5 : Math.sin(t * 2 + u.id) * 0.4;
  const swing = walk ? Math.sin(ph) * 3 : 0;
  if (mounted) {
    g.strokeStyle = '#3e2a1a'; g.lineWidth = 2.5; for (const [x, s] of [[-7,1],[-3,-1],[3,1],[7,-1]]) { g.beginPath(); g.moveTo(x, -8); g.lineTo(x + swing * s, 0); g.stroke(); }
    oval(g, 0, -10 - bob, 10 - Math.abs(v.y) * 4, 6, '#7a5130');
    oval(g, v.x * 11, -15 - bob + v.y * 4, 4, 5, '#8c6040');
  } else {
    g.strokeStyle = shade('#6b4a30', enemy ? 0.5 : 1); g.lineWidth = 3;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 2.5, -8); g.lineTo(s * 2.5 + v.x * swing * s, v.y * swing * s * 0.5); g.stroke(); }
  }
  const y = -lift - bob, act = u.anim === 'melee' || u.anim === 'work' ? Math.sin(t * 12 + u.id) * 0.8 : 0;
  const weapon = () => {
    const ca = Math.cos(act), sa = Math.sin(act), ax = v.x * ca - v.y * sa, ay = (v.x * sa + v.y * ca) * 0.6;
    const hx = -v.y * 5, hy = y - 12 + v.x * 2;
    const line = (len, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(hx - ax * 3, hy - ay * 3); g.lineTo(hx + ax * len, hy + ay * len); g.stroke(); };
    if (u.type === 'arquero' || u.type === 'cultista' || (mounted && u.anim === 'shoot')) {
      if (u.type === 'cultista') { line(9, '#3a2416', 2); oval(g, hx + ax * 10, hy + ay * 10, 3, 3, '#d66bff'); }
      else { g.strokeStyle = '#8a5a2a'; g.lineWidth = 2; g.beginPath(); const a = Math.atan2(v.y, v.x); g.arc(hx + v.x * 3, hy + v.y * 2, 7, a - 1.3, a + 1.3); g.stroke(); }
    } else if (u.type === 'piquero') { line(18, '#7a5130', 1.6); oval(g, hx + ax * 19, hy + ay * 19, 2, 2, '#dfe6ee'); }
    else if (u.type === 'aldeano') { line(8, '#7a5130', 2); if (u.anim === 'work') oval(g, hx + ax * 9, hy + ay * 9, 3, 2, '#999'); }
    else if (u.type !== 'golem' && u.type !== 'barco') { line(11, '#e4ebf2', 2.4); line(2, '#c99c38', 4); }
  };
  if (v.y < 0) weapon();
  poly(g, [[-5,y-6],[0,y-4],[0,y-18],[-5,y-16]], shade2(col, 1.15));
  poly(g, [[0,y-4],[5,y-6],[5,y-16],[0,y-18]], shade2(col, 0.72));
  oval(g, 0, y - 21, 4, 4.3, u.type === 'golem' ? '#a3a39a' : u.type === 'sombra' ? '#14101f' : '#c98d62');
  if (!enemy && u.type !== 'aldeano') oval(g, 0, y - 23.5, 4.5, 2.6, u.type === 'dios' ? '#ffe27a' : shade2(col, 0.8));
  if (v.y > -0.5) { const ex = v.x * 2; g.fillStyle = enemy ? '#ff5a4a' : '#201008'; g.fillRect(ex - 2, y - 22, 1.5, 1.5); g.fillRect(ex + 1, y - 22, 1.5, 1.5); }
  if (u.type === 'espada') oval(g, v.y * 5 + v.x * 2, y - 10, 4 + Math.max(0, v.y), 5.5, '#c99c38');
  if (v.y >= 0) weapon();
  if (simT - u.hurt < 0.15) oval(g, 0, y - 12, 7, 11, '#ff2a2a88');
}
function shade2(c, f) { return shade(c, f); }
function tree(g, E) {
  shadow(g, 9, 30); g.fillStyle = '#6b4a2a'; g.fillRect(-2, -18, 4, 18);
  if (E === 0 || E === 1 || E === 2) for (const [x, y] of [[-9,-19],[9,-19],[-6,-27],[6,-27],[0,-30]]) oval(g, x * .8, y, 8, 3.5, x < 0 ? '#4f9a44' : '#2f7034');
  else if (E === 5) { for (const [x, y] of [[-6,-22],[6,-22],[0,-29]]) oval(g, x, y, 8, 7, x > 0 ? '#d97f9d' : '#f3acc4'); }
  else for (let i = 0; i < 3; i++) pyramid(g, 11 - i * 2, 16, 8 + i * 7, E === 4 ? '#355d4a' : '#3f6b35');
}
function ore(g, c, t, glow) {
  shadow(g, 16, 14); if (glow) oval(g, 0, 0, 24, 12, 'rgba(80,255,120,' + (0.25 + 0.1 * Math.sin(t * 3)) + ')');
  for (const [x, y, w, h] of [[-9,0,8,13],[8,2,7,10],[0,5,9,18]]) { g.save(); g.translate(x, y); pyramid(g, w, h, 0, c); g.restore(); }
}
window.Render = {iso, building, unit, tree, ore, oval, poly, TW, TH};
})();
