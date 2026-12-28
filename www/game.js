(function () {
'use strict';
const S = window.Sim, R = window.Render, $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d'), mini = $('mini'), mg = mini.getContext('2d');
let G = null, me = 0, host = true, ws = null, running = false;
let cam = {x:55, y:55, z:0.7}, sel = [], mode = null, ghost = null, menuOpen = null;

/* ---------- sonido sintetizado ---------- */
let ac = null; const last = {};
function beep(kind, freq, dur) {
  if (!ac || performance.now() - (last[kind] || 0) < 180) return; last[kind] = performance.now();
  const v = $('v_general').value / 100 * $('v_' + kind).value / 100 * 0.12; if (!v) return;
  const o = ac.createOscillator(), a = ac.createGain(); o.type = kind === 'enemigos' ? 'sawtooth' : 'triangle'; o.frequency.value = freq;
  a.gain.setValueAtTime(v, ac.currentTime); a.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(a).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
}
function send(c) { if (host) S.command(G, me, c); else ws.send(JSON.stringify({t:'cmd', c})); beep('tropas', 440, 0.1); }

/* ---------- menú y sala ---------- */
function begin() {
  running = true; $('menu').classList.add('hide'); for (const id of ['hud','bar','mini']) $(id).classList.remove('hide');
  cam.x = S.ISLANDS[me].x; cam.y = S.ISLANDS[me].y; sel = []; menuOpen = null; mode = null; bar();
}
$('solo').onclick = () => { ac = ac || new AudioContext(); me = 0; host = true; G = S.createGame({players:[{name:$('name').value || 'Jugador'}], seed:Date.now() % 1e9}); begin(); };
function connect(first) {
  ac = ac || new AudioContext();
  let url = $('server').value.trim(); if (!url) return alert('Escribe la dirección del servidor');
  if (!/^wss?:\/\//.test(url)) url = 'ws://' + url;
  if (ws) ws.close();
  try { ws = new WebSocket(url); } catch (e) { return alert('Dirección no válida'); }
  ws.onopen = () => ws.send(JSON.stringify(first));
  ws.onerror = () => alert('No se pudo conectar con el servidor');
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.t === 'error') alert(m.text);
    else if (m.t === 'room') {
      me = m.you; $('home').classList.add('hide'); $('lobby').classList.remove('hide');
      $('players').textContent = ''; for (let i = 0; i < 6; i++) { const p = m.players[i], d = document.createElement('div'); d.textContent = (i + 1) + '. ' + S.EMPIRES[i].name + ' — ' + (p ? p.name + (p.ready ? ' ✔ Listo' : '') : 'libre'); $('players').appendChild(d); }
      $('roomcode').textContent = 'Código: ' + m.code;
      $('start').classList.toggle('hide', me !== m.hostSlot); $('start').disabled = !m.players.every(p => !p || p.ready);
    } else if (m.t === 'start') {
      host = m.hostSlot === me;
      if (host) G = S.createGame({players:m.players.map(p => p && {name:p.name}), seed:Date.now() % 1e9});
      else G = null;
      begin();
    } else if (m.t === 'cmd' && host) S.command(G, m.from, m.c);
    else if (m.t === 'state' && !host) G = m.s;
    else if (m.t === 'left' && host && G) { G.players[m.slot].ai = true; }
    else if (m.t === 'closed') { alert('El anfitrión ha salido'); location.reload(); }
  };
}
const nick = () => $('name').value || 'Jugador';
$('create').onclick = () => connect({t:'create', name:nick()});
$('join').onclick = () => /^\d{5}$/.test($('code').value) ? connect({t:'join', code:$('code').value, name:nick()}) : alert('El código tiene 5 dígitos');
$('ready').onclick = () => ws.send(JSON.stringify({t:'ready'}));
$('start').onclick = () => ws.send(JSON.stringify({t:'start'}));
$('leave').onclick = () => location.reload();

/* ---------- HUD y botones ---------- */
let barSig = '';
function bar() { barSig = ''; }
function refreshBar() {
  if (!G) return;
  sel = sel.filter(id => S.byId(G, id));
  const es = sel.map(id => S.byId(G, id)), p = G.players[me], b = es[0] && es[0].k === 'b' ? es[0] : null;
  const sub = [], main = [];
  const add = (list, text, fn, opt) => list.push({text, fn, ...opt});
  if (mode && mode.build) {
    add(sub, '✔ CONFIRMAR', () => { if (ghost) { send({a:'build', type:mode.build, x:ghost.x, y:ghost.y, ids:sel}); mode = null; ghost = null; bar(); } }, {cls:'ok', off:!ghost || !!S.placeError(G, me, mode.build, ghost.x, ghost.y)});
    add(sub, '✖ CANCELAR', () => { mode = null; ghost = null; bar(); }, {cls:'no'});
  } else if (menuOpen === 'build') {
    for (const [k, d] of Object.entries(S.BUILDINGS)) add(sub, d.name + ' ' + [['🪵',d.cost[0]],['🪨',d.cost[1]],['🪙',d.cost[2]]].filter(c => c[1]).map(c => c.join('')).join(' '), () => { mode = {build:k}; ghost = null; bar(); }, {off:p.wood < d.cost[0] || p.stone < d.cost[1] || p.gold < d.cost[2]});
  } else if (menuOpen === 'trade') {
    for (const q of G.players) if (q.i !== me && q.alive) for (const [k, n] of [['wood','🪵'],['stone','🪨'],['gold','🪙']]) add(sub, '100' + n + ' → ' + S.EMPIRES[q.i].name, () => send({a:'trade', to:q.i, res:k}), {off:p[k] < 100});
  } else if (b) {
    for (const t of (b.prog >= 1 && S.TRAINS[b.type]) || []) { const d = S.UNITS[t]; add(sub, d.name + ' ' + d.cost.filter(x => x).join('/') + (b.queue.length ? ' (' + b.queue.length + ')' : ''), () => send({a:'train', type:t, ids:[b.id]})); }
    if (b.type === 'ayuntamiento') add(sub, p.hero ? 'Héroe ✔' : 'Mejora de Héroe 300🪙', () => send({a:'hero'}), {off:p.hero || p.gold < 300});
    if (b.type === 'portal') add(sub, b.queue.length ? 'Invocando… ' + Math.ceil(b.queue[0].left) + 's' : 'Invocar Super Dios (100 Uranio)', () => send({a:'summon', ids:[b.id]}), {off:p.uranium < 100 || b.queue.length > 0});
  } else if (es.length) {
    const orders = [['Atacar','attackmove'],['Mover','move'],['Patrullar','patrol'],['Guarecer','board'],['Reparar','repair']];
    for (const [n, a] of orders) add(sub, n, () => { mode = {order:a}; bar(); }, {on:mode && mode.order === a});
    add(sub, 'Parar', () => send({a:'stop', ids:sel})); add(sub, 'Mantener Terreno', () => send({a:'hold', ids:sel}));
    if (es.some(e => e.cargo && e.cargo.length)) add(sub, 'Desembarcar', () => send({a:'unload', ids:sel}), {cls:'ok'});
  }
  const toggle = m => () => { menuOpen = menuOpen === m ? null : m; mode = null; bar(); };
  add(main, 'CONSTRUIR', toggle('build'), {on:menuOpen === 'build'});
  add(main, 'COMERCIAR', toggle('trade'), {on:menuOpen === 'trade', off:!G.ents.some(e => e.owner === me && e.type === 'mercado' && e.prog >= 1)});
  const pick = f => () => { sel = G.ents.filter(e => e.owner === me && e.k === 'u' && f(e)).map(e => e.id); menuOpen = null; mode = null; bar(); };
  add(main, 'TROPAS', pick(e => e.type !== 'aldeano' && e.type !== 'barco'));
  add(main, 'ALDEANOS', pick(e => e.type === 'aldeano'));
  add(main, '⌂', () => { cam.x = S.ISLANDS[me].x; cam.y = S.ISLANDS[me].y; sel = G.ents.filter(e => e.owner === me && e.type === 'ayuntamiento').map(e => e.id); menuOpen = null; bar(); });
  // Solo se reconstruye el DOM si algo cambió (si no, se perderían los toques).
  const sig = JSON.stringify([sub, main].map(l => l.map(o => [o.text, !!o.off, !!o.on])));
  if (sig === barSig) return; barSig = sig;
  for (const [el, list] of [[$('sub'), sub], [$('main'), main]]) {
    el.textContent = '';
    for (const o of list) { const bt = document.createElement('button'); bt.textContent = o.text; bt.disabled = !!o.off; bt.className = (o.cls || '') + (o.on ? ' on' : ''); bt.onclick = () => { o.fn(); refreshBar(); }; el.appendChild(bt); }
  }
}
const mmss = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
let lastMsg = -1, lastWave = 0;
function hud() {
  const p = G.players[me], pp = S.pop(G, me);
  $('hud').textContent = '';
  for (const t of ['🪵 Madera: ' + (p.wood | 0), '🪨 Piedra: ' + (p.stone | 0), '🪙 Oro: ' + (p.gold | 0), '☢️ Uranio: ' + (p.uranium | 0) + '/100', '👥 Población: ' + pp.used + '/' + pp.cap + (pp.bonus ? ' +' + pp.bonus : ''), G.t < S.TRUCE ? 'TREGUA ISLA CENTRAL: ' + mmss(S.TRUCE - G.t) : 'ISLA CENTRAL EN GUERRA', 'Oleada ' + G.wave]) { const s = document.createElement('span'); s.textContent = t; $('hud').appendChild(s); }
  $('msg').textContent = G.msgs.filter(m => (m.owner < 0 || m.owner === me) && G.t - m.t < 4).map(m => m.text).slice(-2).join(' · ');
  if (G.wave > lastWave) beep('enemigos', 90, 0.8); lastWave = G.wave;
}

/* ---------- cámara y toques ---------- */
const toScreen = (x, y) => { const a = R.iso(x, y), c = R.iso(cam.x, cam.y); return {x:(a.x - c.x) * cam.z + innerWidth / 2, y:(a.y - c.y) * cam.z + innerHeight / 2}; };
const toWorld = (sx, sy) => { const c = R.iso(cam.x, cam.y), ix = (sx - innerWidth / 2) / cam.z + c.x, iy = (sy - innerHeight / 2) / cam.z + c.y; return {x:(ix / R.TW + iy / R.TH) / 2, y:(iy / R.TH - ix / R.TW) / 2}; };
const ptr = new Map(); let drag = null, box = null, holdT = 0;
cv.onpointerdown = e => {
  cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, {x:e.clientX, y:e.clientY});
  if (ptr.size === 1) { drag = {x:e.clientX, y:e.clientY, moved:false}; holdT = setTimeout(() => { if (drag && !drag.moved) box = {x:drag.x, y:drag.y, x2:drag.x, y2:drag.y}; }, 350); }
};
cv.onpointermove = e => {
  const o = ptr.get(e.pointerId); if (!o) return;
  if (ptr.size === 2) {
    const [a, b] = [...ptr.values()], before = Math.hypot(a.x - b.x, a.y - b.y); o.x = e.clientX; o.y = e.clientY;
    cam.z = Math.max(0.35, Math.min(2.5, cam.z * Math.hypot(a.x - b.x, a.y - b.y) / (before || 1))); if (drag) drag.moved = true; return;
  }
  if (box) { box.x2 = e.clientX; box.y2 = e.clientY; }
  else if (drag && (drag.moved || Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10)) {
    drag.moved = true; const a = toWorld(o.x, o.y), b = toWorld(e.clientX, e.clientY); cam.x += a.x - b.x; cam.y += a.y - b.y;
  }
  o.x = e.clientX; o.y = e.clientY;
};
cv.onpointerup = cv.onpointercancel = e => {
  ptr.delete(e.pointerId); clearTimeout(holdT);
  if (box) {
    const x0 = Math.min(box.x, box.x2), x1 = Math.max(box.x, box.x2), y0 = Math.min(box.y, box.y2), y1 = Math.max(box.y, box.y2);
    sel = G.ents.filter(q => q.owner === me && q.k === 'u').filter(q => { const s = toScreen(q.x, q.y); return s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1; }).map(q => q.id);
    box = null; menuOpen = null; bar();
  } else if (drag && !drag.moved && ptr.size === 0 && e.type === 'pointerup') tap(e.clientX, e.clientY);
  if (!ptr.size) drag = null;
};
addEventListener('wheel', e => { cam.z = Math.max(0.35, Math.min(2.5, cam.z * (e.deltaY < 0 ? 1.1 : 0.9))); });
function pickAt(sx, sy) {
  let best = null, bd = 1e9;
  for (const q of G.ents) {
    const s = toScreen(q.x, q.y), big = q.k === 'b' ? S.BUILDINGS[q.type].size * 16 : 14;
    const d = Math.hypot(sx - s.x, sy - (s.y - 12 * cam.z));
    if (d < big * cam.z + 8 && d < bd) { bd = d; best = q; }
  }
  return best;
}
function tap(sx, sy) {
  if (!G) return;
  const w = toWorld(sx, sy), hitE = pickAt(sx, sy);
  if (mode && mode.build) { ghost = {x:Math.round(w.x), y:Math.round(w.y)}; return bar(); }
  const units = sel.map(id => S.byId(G, id)).filter(e => e && e.k === 'u');
  if (mode && mode.order) {
    const a = mode.order;
    if (a === 'board' || a === 'repair') { if (hitE && hitE.owner === me) send({a, ids:sel, target:hitE.id}); }
    else if (a === 'attackmove' && hitE && hitE.owner !== me) send({a:'attack', ids:sel, target:hitE.id});
    else send({a, ids:sel, x:w.x, y:w.y});
    mode = null;
  } else if (hitE && hitE.owner === me) {
    if (hitE.type === 'barco' && units.some(u => u.type !== 'barco')) send({a:'board', ids:sel, target:hitE.id});
    else if (hitE.k === 'b' && units.some(u => u.type === 'aldeano') && (hitE.prog < 1 || hitE.hp < hitE.max)) send({a:'repair', ids:sel, target:hitE.id});
    else sel = [hitE.id];
  } else if (units.length) {
    if (hitE) send({a:'attack', ids:sel, target:hitE.id}); else send({a:'move', ids:sel, x:w.x, y:w.y});
  } else sel = [];
  menuOpen = null; bar();
}
mini.onclick = e => { const r = mini.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; const k = (x - 0.5) * 2 * 55, l = (y - 0.5) * 2 * 55; cam.x = 55 + k; cam.y = 55 + l; };

/* ---------- dibujo ---------- */
function island(s, i, t) {
  const E = i < 6 ? S.EMPIRES[i] : {ground:'#c0965f'}, pts = [];
  for (let k = 0; k < 48; k++) { const a = k / 48 * Math.PI * 2, r = s.r + 0.35 + Math.sin(a * 7 + i) * 0.25; const p = R.iso(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); pts.push([p.x, p.y]); }
  R.poly(g, pts.map(p => [p[0], p[1] + 24]), '#ffffff30');
  R.poly(g, pts.map(p => [p[0], p[1] + 16]), '#6e4a2c');
  R.poly(g, pts.map(p => [p[0], p[1] + 6]), '#9b7048');
  R.poly(g, pts, E.ground);
}
function draw(t) {
  const dpr = devicePixelRatio || 1;
  if (cv.width !== innerWidth * dpr || cv.height !== innerHeight * dpr) { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#1f5f8b'; g.fillRect(0, 0, innerWidth, innerHeight);
  const c = R.iso(cam.x, cam.y);
  g.translate(innerWidth / 2, innerHeight / 2); g.scale(cam.z, cam.z); g.translate(-c.x, -c.y);
  S.ISLANDS.forEach((s, i) => island(s, i, t));
  const list = [];
  const push = (x, y, fn) => list.push({d:x + y, x, y, fn});
  S.NODES.forEach((n, i) => {
    for (let k = 0; k < 14; k++) { const x = n.forest.x + Math.cos(k * 2.4) * (0.4 + k % 5 * 0.45), y = n.forest.y + Math.sin(k * 2.4) * (0.4 + k % 4 * 0.5); if (!G.ents.some(e => e.type === 'aserradero' && Math.hypot(e.x - x, e.y - y) < 1.6)) push(x, y, () => R.tree(g, i)); }
    for (const [key, col, type] of [['gold','#e6b52e','minaoro'],['stone','#a5a8ad','minapiedra']]) if (!G.ents.some(e => e.type === type && Math.hypot(e.x - n[key].x, e.y - n[key].y) <= 3)) push(n[key].x, n[key].y, () => R.ore(g, col, t));
  });
  for (const u of S.URANIUM) if (!G.ents.some(e => e.type === 'minauranio' && Math.hypot(e.x - u.x, e.y - u.y) < 2)) push(u.x, u.y, () => R.ore(g, '#4cf27a', t, true));
  for (const e of G.ents) push(e.x, e.y, () => {
    const big = e.k === 'b' ? S.BUILDINGS[e.type].size * 24 : 11;
    if (sel.includes(e.id)) { g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, big, big / 2, 0, 0, 7); g.stroke(); }
    g.save(); if (e.k === 'b') R.building(g, e, t); else R.unit(g, e, t, G.t); g.restore();
    if (e.hp < e.max || e.prog < 1) { const top = e.k === 'b' ? S.BUILDINGS[e.type].h + 36 : e.type === 'dios' ? 76 : 32; g.fillStyle = '#300'; g.fillRect(-12, -top, 24, 3); g.fillStyle = e.owner < 0 ? '#f55' : '#5e5'; g.fillRect(-12, -top, 24 * Math.max(0, e.hp / e.max), 3); }
  });
  list.sort((a, b) => a.d - b.d);
  for (const o of list) { const p = R.iso(o.x, o.y); g.save(); g.translate(p.x, p.y); o.fn(); g.restore(); }
  for (const s of G.shots) {
    const k = Math.min(1, Math.max(0, (G.t - s.t) / 0.3)), a = R.iso(s.x, s.y), b = R.iso(s.tx, s.ty), h = (s.h || 14) * (1 - k);
    R.oval(g, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - h - 8, s.big ? 5 : 2, s.big ? 5 : 2, s.big ? '#222' : '#fff3c0'); beep('efectos', 700, 0.05);
  }
  if (mode && mode.build && ghost) {
    const bad = S.placeError(G, me, mode.build, ghost.x, ghost.y), p = R.iso(ghost.x, ghost.y);
    g.save(); g.translate(p.x, p.y); g.globalAlpha = 0.6; const w = S.BUILDINGS[mode.build].size * 32;
    R.poly(g, [[-w,0],[0,w/2],[w,0],[0,-w/2]], bad ? '#f33' : '#3f6'); R.building(g, {type:mode.build, owner:me, prog:1}, t); g.restore();
    if (bad) { g.fillStyle = '#fff'; g.fillText(bad, p.x - 60, p.y + 30); }
  }
  if (box) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.strokeStyle = '#6f6'; g.strokeRect(box.x, box.y, box.x2 - box.x, box.y2 - box.y); }
  // minimapa
  const k = 240 / 110; mg.fillStyle = '#1b4d74'; mg.fillRect(0, 0, 240, 240);
  S.ISLANDS.forEach((s, i) => R.oval(mg, s.x * k, s.y * k, s.r * k, s.r * k, i < 6 ? S.EMPIRES[i].ground : '#c0965f'));
  for (const u of S.URANIUM) R.oval(mg, u.x * k, u.y * k, 4, 4, '#4cf27a');
  for (const e of G.ents) { mg.fillStyle = e.owner < 0 ? '#f22' : S.EMPIRES[e.owner].color; const z = e.k === 'b' ? 5 : 3; mg.fillRect(e.x * k - z / 2, e.y * k - z / 2, z, z); }
  mg.strokeStyle = '#fff'; mg.strokeRect(cam.x * k - 12, cam.y * k - 12, 24, 24);
}

/* ---------- bucle ---------- */
let prev = performance.now(), acc = 0, netAcc = 0, uiAcc = 0;
function step(now) {
  const dt = Math.min(0.25, (now - prev) / 1000); prev = now;
  if (!running || !G) return;
  if (host) {
    acc += dt; while (acc >= 0.05) { S.tick(G, 0.05); acc -= 0.05; }
    netAcc += dt; if (ws && ws.readyState === 1 && netAcc >= 0.1) { netAcc = 0; ws.send(JSON.stringify({t:'state', s:G})); }
  }
  uiAcc += dt; if (uiAcc > 0.2) { uiAcc = 0; hud(); refreshBar(); }
}
(function frame(now) { if (running && G) draw((now || 0) / 1000); requestAnimationFrame(frame); })();
// Temporizador aparte: el anfitrión sigue simulando aunque no se esté dibujando.
setInterval(() => step(performance.now()), 33);
window.__game = () => G;
})();
