(function () {
'use strict';
const S = window.Sim, R = window.Render, Snd = window.Sound, $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d'), mini = $('mini'), mg = mini.getContext('2d');
let G = null, me = 0, host = true, room = null, running = false, paused = false;
let cam = {x:55, y:55, z:0.9}, sel = [], mode = null, ghost = null, menuOpen = null;
let corpses = [], seen = new Map(), shown = new Map(), ended = '', endlessAsked = false;

function send(c) { if (!G) return; if (host) S.command(G, me, c); else room.cmd(c); Snd.play('click'); }

/* ---------- menú, salas, pausa, chat ---------- */
const show = (id, on) => $(id).classList.toggle('hide', !on);
const nick = () => $('name').value.trim() || 'Jugador';
function begin() {
  running = true; paused = false; ended = ''; corpses = []; seen.clear(); shown.clear(); lastWave = 0; $('log').textContent = '';
  show('menu', false); document.querySelectorAll('.game').forEach(e => e.classList.remove('hide'));
  cam.x = S.ISLANDS[me].x; cam.y = S.ISLANDS[me].y; sel = []; menuOpen = null; mode = null; ghost = null; bar();
}
function leaveGame() { if (room) room.close(); setTimeout(() => location.reload(), room ? 300 : 0); }
$('solo').onclick = () => { Snd.init(); me = 0; host = true; room = null; G = S.createGame({players:[{name:nick()}], seed:Date.now() % 1e9}); begin(); };
$('multi').onclick = () => { Snd.init(); show('home', false); show('mp', true); };
$('back').onclick = () => { show('mp', false); show('home', true); };
function onNet(m) {
  if (m.t === 'error') { $('status').textContent = m.text; alert(m.text); }
  else if (m.t === 'room') {
    me = m.you; show('mp', false); show('lobby', true);
    $('players').textContent = '';
    for (let i = 0; i < 6; i++) { const p = m.players[i], d = document.createElement('div'); d.textContent = (i + 1) + '. ' + S.EMPIRES[i].name + ' — ' + (p ? p.name + (p.ready ? ' ✔ Listo' : '') : 'libre'); $('players').appendChild(d); }
    $('roomcode').textContent = 'Código: ' + m.code;
    show('start', me === 0); $('start').disabled = !m.players.every(p => !p || p.ready);
  } else if (m.t === 'start') {
    G = host ? S.createGame({players:m.players.map(p => p && {name:p.name}), seed:Date.now() % 1e9}) : null; begin();
  } else if (m.t === 'cmd' && host && G) { if (m.c && m.c.a !== 'endless') S.command(G, m.from, m.c); }
  else if (m.t === 'state' && !host && running) G = m.s;
  else if (m.t === 'chat') addChat(m);
  else if (m.t === 'left' && host && G) G.players[m.slot].ai = true;
  else if (m.t === 'closed') { alert('Se ha perdido la conexión con la sala'); location.reload(); }
}
async function connect(create) {
  Snd.init();
  if (!create && !/^\d{5}$/.test($('code').value)) return alert('El código tiene 5 dígitos');
  $('status').textContent = 'Conectando…'; $('create').disabled = $('join').disabled = true;
  host = create;
  try { room = create ? await Net.create(nick(), onNet) : await Net.join($('code').value, nick(), onNet); }
  catch (e) { $('status').textContent = 'No se pudo conectar. Revisa tu Internet.'; }
  $('create').disabled = $('join').disabled = false;
}
$('create').onclick = () => connect(true);
$('join').onclick = () => connect(false);
$('ready').onclick = () => room.ready();
$('start').onclick = () => room.start();
$('leave').onclick = leaveGame;
$('bmenu').onclick = () => { paused = true; show('pause', true); };
$('resume').onclick = () => { paused = false; show('pause', false); };
$('quit').onclick = leaveGame;
$('exit').onclick = leaveGame;
$('more').onclick = () => { ended = ''; show('end', false); S.command(G, me, {a:'endless'}); };
$('audio').onclick = $('audio2').onclick = () => { Snd.init(); show('sounds', true); };
$('soundsok').onclick = () => show('sounds', false);
document.querySelectorAll('[data-v]').forEach(i => { i.value = Snd.vol[i.dataset.v]; i.oninput = () => Snd.set(i.dataset.v, i.value); });
function addChat(m) {
  const d = document.createElement('div'), b = document.createElement('b');
  b.textContent = m.name + ': '; b.style.color = S.EMPIRES[m.from].color; d.append(b, m.text); $('log').appendChild(d); $('log').scrollTop = 1e6;
  if ($('chat').classList.contains('hide')) show('unread', true);
  if (m.from !== me) Snd.play('chat');
}
$('bchat').onclick = () => { $('chat').classList.toggle('hide'); show('unread', false); };
$('chatform').onsubmit = e => {
  e.preventDefault(); const text = $('chatin').value.trim(); if (!text) return; $('chatin').value = '';
  if (room) room.chat(text); else addChat({from:me, name:nick(), text});
};
/* Decoración del menú con los propios edificios y tropas. */
[['b_egipto_ayuntamiento',2,4,200],['b_roma_ayuntamiento',76,5,200],['b_japon_ayuntamiento',3,58,190],['b_vikingos_ayuntamiento',75,60,200],['b_azteca_ayuntamiento',20,30,120],['b_persia_ayuntamiento',68,32,130],['u_roma_espada_1',21,70,34],['u_egipto_arquero_1',26,76,30],['u_japon_caballero_0',70,72,56],['x_dios',17,8,50]].forEach(([n, x, y, w]) => {
  const i = document.createElement('img'); i.src = 'art/' + n + '.png'; i.style.cssText = 'left:' + x + '%;top:' + y + '%;width:' + w + 'px'; $('deco').appendChild(i);
});

/* ---------- HUD y botones ---------- */
let barSig = '';
function bar() { barSig = ''; }
const COST = c => [['🪵',c[0]],['🪨',c[1]],['🪙',c[2]]].filter(x => x[1]).map(x => x.join('')).join(' ');
const ORDER_ICON = {attackmove:'attack', move:'move', patrol:'patrol', board:'garrison', repair:'repair'};
function refreshBar() {
  if (!G) return;
  sel = sel.filter(id => S.byId(G, id));
  const es = sel.map(id => S.byId(G, id)), p = G.players[me], b = es[0] && es[0].k === 'b' && es[0].owner === me ? es[0] : null;
  const sub = [], main = [], mine = G.ents.filter(e => e.owner === me);
  const add = (list, text, icon, fn, opt) => list.push({text, icon, fn, ...opt});
  const trainButtons = bl => {
    for (const t of S.TRAINS[bl.type] || []) {
      const d = S.UNITS[t], q = bl.queue.filter(x => x.type === t), head = bl.queue[0] && bl.queue[0].type === t ? bl.queue[0] : null;
      add(sub, d.name.split(' ')[0] + ' ' + COST(d.cost), t === 'barco' ? 'x_barco' : 'u_' + R.EMP[me] + '_' + t + '_1', () => send({a:'train', type:t, ids:[bl.id]}), {off:!(p.wood >= d.cost[0] && p.gold >= d.cost[2]), cool:head ? head.left / head.total : 0, badge:q.length, unit:true});
    }
  };
  if (mode && mode.build) {
    const ok = ghost && !S.placeError(G, me, mode.build, ghost.x, ghost.y);
    add(sub, 'CONFIRMAR', ok ? 'i_ok' : 'i_ok_off', () => { send({a:'build', type:mode.build, x:ghost.x, y:ghost.y, ids:sel}); mode = null; ghost = null; bar(); }, {wide:true, off:!ok});
    add(sub, 'CANCELAR', 'i_no', () => { mode = null; ghost = null; bar(); }, {wide:true});
  } else if (menuOpen === 'build') {
    for (const [k, d] of Object.entries(S.BUILDINGS)) add(sub, d.name.replace('Torre de ', 'T. ').replace('Portal de Invocación', 'Portal') + ' ' + COST(d.cost), 'b_' + R.EMP[me] + '_' + k, () => { mode = {build:k}; ghost = null; bar(); }, {off:p.wood < d.cost[0] || p.stone < d.cost[1] || p.gold < d.cost[2], building:k});
  } else if (menuOpen === 'trade') {
    for (const q of G.players) if (q.i !== me && q.alive) for (const [k, n] of [['wood','🪵'],['stone','🪨'],['gold','🪙']]) add(sub, '100' + n + ' a ' + S.EMPIRES[q.i].name, 'i_trade', () => send({a:'trade', to:q.i, res:k}), {off:p[k] < 100});
  } else if (menuOpen === 'troops') {
    const bs = mine.filter(e => e.k === 'b' && e.prog >= 1 && (e.type === 'cuartel' || e.type === 'puerto'));
    const c = bs.find(e => e.type === 'cuartel'), port = bs.find(e => e.type === 'puerto');
    if (c) trainButtons(c); if (port) trainButtons(port);
    if (!c) add(sub, 'Construye un Cuartel', 'b_' + R.EMP[me] + '_cuartel', () => { menuOpen = 'build'; bar(); });
  } else if (b) {
    if (b.prog >= 1) trainButtons(b);
    if (b.type === 'ayuntamiento') add(sub, p.hero ? 'Héroe ✔' : 'Héroe 🪙300', 'i_upgrade', () => send({a:'hero'}), {off:p.hero || p.gold < 300});
    else add(sub, 'Demoler', 'i_demolish', () => { send({a:'demolish', ids:[b.id]}); sel = []; });
    if (b.type === 'portal') add(sub, b.queue.length ? Math.ceil(b.queue[0].left) + ' s' : 'Invocar (100☢️)', 'x_dios', () => send({a:'summon', ids:[b.id]}), {off:p.uranium < 100 || b.queue.length > 0, cool:b.queue[0] ? b.queue[0].left / b.queue[0].total : 0, unit:true});
  } else if (es.length) {
    for (const [n, a] of [['Atacar','attackmove'],['Mover','move'],['Patrullar','patrol'],['Guarecer','board'],['Reparar','repair']]) add(sub, n, 'i_' + ORDER_ICON[a], () => { mode = {order:a}; bar(); }, {on:mode && mode.order === a});
    add(sub, 'Parar', 'i_stop', () => send({a:'stop', ids:sel})); add(sub, 'Mantener Terreno', 'i_hold', () => send({a:'hold', ids:sel}));
    if (es.some(e => e.cargo && e.cargo.length)) add(sub, 'Desembarcar', 'i_rally', () => send({a:'unload', ids:sel}));
  }
  const toggle = m => () => { menuOpen = menuOpen === m ? null : m; mode = null; bar(); };
  const pick = f => () => { sel = G.ents.filter(e => e.owner === me && e.k === 'u' && f(e)).map(e => e.id); menuOpen = null; mode = null; bar(); };
  add(main, 'CONSTRUIR', 'i_build', toggle('build'), {on:menuOpen === 'build'});
  add(main, 'COMERCIAR', 'i_trade', toggle('trade'), {on:menuOpen === 'trade', off:!mine.some(e => e.type === 'mercado' && e.prog >= 1)});
  add(main, 'TROPAS', 'i_train', toggle('troops'), {on:menuOpen === 'troops'});
  add(main, 'ALDEANOS', 'i_gather', pick(e => e.type === 'aldeano'));
  add(main, 'TODAS LAS TROPAS', 'i_rally', pick(e => e.type !== 'aldeano' && e.type !== 'barco'));
  add(main, 'MI BASE', 'b_' + R.EMP[me] + '_ayuntamiento', () => { cam.x = S.ISLANDS[me].x; cam.y = S.ISLANDS[me].y; sel = G.ents.filter(e => e.owner === me && e.type === 'ayuntamiento').map(e => e.id); menuOpen = null; mode = null; bar(); });
  // Solo se reconstruye el DOM si algo cambió (si no, se perderían los toques).
  const sig = JSON.stringify([sub, main].map(l => l.map(o => [o.text, o.icon, !!o.off, !!o.on, o.badge, Math.round((o.cool || 0) * 20)])));
  if (sig === barSig) return; barSig = sig;
  for (const [el, list] of [[$('sub'), sub], [$('main'), main]]) {
    const scroll = el.scrollLeft; el.textContent = '';
    for (const o of list) {
      const bt = document.createElement('button'); bt.disabled = !!o.off; bt.onclick = () => { Snd.play('click'); o.fn(); refreshBar(); }; bt.setAttribute('aria-label', o.text);
      if (o.wide) { bt.className = 'wide'; bt.style.backgroundImage = 'url(art/' + o.icon + '.png)'; }
      else {
        bt.className = 'ic' + (o.on ? ' on' : '') + (o.icon === 'i_build' || o.icon === 'i_attack' ? ' chained' : '');
        const pic = document.createElement('div'), label = document.createElement('b'); pic.className = 'pic';
        const drawnIcon = o.building && !HAS_ART.includes(o.building);
        const name = o.off && bt.className.includes('chained') ? o.icon + '_off' : o.on && o.icon === 'i_attack' ? 'i_active' : o.icon;
        if (drawnIcon) pic.style.backgroundImage = 'url(' + thumb(o.building) + ')';
        else pic.style.backgroundImage = 'url(art/' + name + '.png)';
        if (o.icon[0] !== 'i') { pic.style.backgroundSize = 'contain'; pic.style.backgroundRepeat = 'no-repeat'; pic.style.backgroundColor = '#d9c28c'; }
        if (o.cool) { const c = document.createElement('div'); c.className = 'cool'; c.style.background = 'conic-gradient(#0009 ' + o.cool * 360 + 'deg,transparent 0)'; pic.appendChild(c); }
        label.textContent = (o.badge ? '×' + o.badge + ' ' : '') + o.text; bt.append(pic, label);
      }
      el.appendChild(bt);
    }
    el.scrollLeft = scroll;
  }
}
const HAS_ART = ['ayuntamiento','casa','cuartel','aserradero','minaoro','minapiedra','puerto','portal'];
const thumbs = {};
function thumb(type) {
  if (!thumbs[type]) {
    const c = document.createElement('canvas'); c.width = c.height = 100; const x = c.getContext('2d'), size = S.BUILDINGS[type].size;
    x.translate(50, 74); const k = Math.min(1.1, 1.7 / size); x.scale(k, k); R.building(x, {type, owner:me, prog:1, queue:[]}, 0); thumbs[type] = c.toDataURL();
  }
  return thumbs[type];
}
const mmss = v => { v = Math.max(0, Math.ceil(v)); return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };
let lastWave = 0;
function hud() {
  const p = G.players[me], pp = S.pop(G, me);
  $('hud').textContent = '';
  const next = !G.endless && G.t + G.waveT >= S.GOAL ? '🏆 VICTORIA EN ' + mmss(S.GOAL - G.t) : '⚔️ OLEADA ' + (G.wave + 1) + ' EN ' + mmss(G.waveT);
  for (const t of ['🪵 ' + (p.wood | 0), '🪨 ' + (p.stone | 0), '🪙 ' + (p.gold | 0), '☢️ ' + (p.uranium | 0) + '/100', '👥 ' + pp.used + '/' + pp.cap + (pp.bonus ? ' +' + pp.bonus : ''), next, G.t < S.TRUCE ? '🕊️ TREGUA ISLA CENTRAL: ' + mmss(S.TRUCE - G.t) : 'ISLA CENTRAL EN GUERRA', G.endless ? '∞' : '⏱ ' + mmss(G.t) + ' / 10:00']) { const s = document.createElement('span'); s.textContent = t; $('hud').appendChild(s); }
  $('msg').textContent = G.msgs.filter(m => (m.owner < 0 || m.owner === me) && G.t - m.t < 4).map(m => m.text).slice(-2).join(' · ');
  if (G.wave > lastWave) Snd.play('wave'); lastWave = G.wave;
  const result = G.victory ? (p.alive ? 'win' : 'lose') : !p.alive ? 'lose' : '';
  if (result && ended !== result) {
    ended = result; const win = result === 'win';
    $('endtitle').textContent = win ? '¡VICTORIA!' : 'DERROTA';
    $('endtext').textContent = win ? 'Tu imperio ha resistido las oleadas.' : 'Tu imperio ha caído en la oleada ' + G.wave + '.';
    show('trophy', win); show('broken', !win); show('more', win && host); show('end', true); Snd.play(result);
  } else if (!result && ended) { ended = ''; show('end', false); }
}
/* Sonidos y muertes a partir de lo que cambia (vale igual para anfitrión e invitados). */
const builtSeen = new Set();
function effects(t) {
  const now = new Map();
  for (const e of G.ents) {
    now.set(e.id, e);
    if (!onScreen(e)) continue;
    if (e.k === 'b') { if (e.prog < 1) builtSeen.add(e.id); else if (builtSeen.delete(e.id)) Snd.play('built'); continue; }
    if (e.anim === 'walk') Snd.play('step');
    else if (e.anim === 'melee') Snd.play(e.owner < 0 ? 'enemy' : 'melee');
    else if (e.anim === 'shoot') Snd.play(e.owner < 0 ? 'enemy' : 'shoot');
    else if (e.anim === 'work') Snd.play('work');
  }
  for (const [id, e] of seen) if (!now.has(id) && e.k === 'u' && !G.victory && !G.ents.some(s => s.cargo && s.cargo.some(c => c.id === id))) { corpses.push({u:{...e}, t}); if (onScreen(e)) Snd.play('death'); }
  seen = now; corpses = corpses.filter(c => t - c.t < 1.6).slice(-60);
}
function onScreen(e) { const s = toScreen(e.x, e.y); return s.x > -40 && s.x < innerWidth + 40 && s.y > -40 && s.y < innerHeight + 60; }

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
function miniMove(e) { const r = mini.getBoundingClientRect(), k = v => Math.max(0, Math.min(1, v)) * 110; cam.x = k((e.clientX - r.left) / r.width); cam.y = k((e.clientY - r.top) / r.height); }
mini.onpointerdown = e => { mini.setPointerCapture(e.pointerId); miniMove(e); };
mini.onpointermove = e => { if (mini.hasPointerCapture(e.pointerId)) miniMove(e); };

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
  for (const e of G.ents) {
    let q = e;
    if (e.k === 'u') { let v = shown.get(e.id); if (!v || Math.hypot(v.x - e.x, v.y - e.y) > 3) shown.set(e.id, v = {x:e.x, y:e.y}); v.x += (e.x - v.x) * 0.25; v.y += (e.y - v.y) * 0.25; q = v; }
    push(q.x, q.y, () => {
    const big = e.k === 'b' ? S.BUILDINGS[e.type].size * 28 : 13;
    if (sel.includes(e.id)) { g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, big, big / 2, 0, 0, 7); g.stroke(); }
    g.save(); if (e.k === 'b') R.building(g, e, t); else R.unit(g, e, t, G.t); g.restore();
    if (e.hp < e.max || e.prog < 1) { const top = e.k === 'b' ? S.BUILDINGS[e.type].size * 30 + 14 : e.type === 'dios' ? 102 : e.type === 'jefe' ? 94 : e.type === 'golem' ? 62 : 48; g.fillStyle = '#300'; g.fillRect(-12, -top, 24, 3); g.fillStyle = e.owner < 0 ? '#f55' : '#5e5'; g.fillRect(-12, -top, 24 * Math.max(0, e.hp / e.max), 3); }
    });
  }
  for (const c of corpses) push(c.u.x, c.u.y, () => { g.save(); R.corpse(g, c, t - c.t); g.restore(); });
  list.sort((a, b) => a.d - b.d);
  for (const o of list) { const p = R.iso(o.x, o.y); g.save(); g.translate(p.x, p.y); o.fn(); g.restore(); }
  for (const s of G.shots) {
    const k = Math.min(1, Math.max(0, (G.t - s.t) / 0.3)), a = R.iso(s.x, s.y), b = R.iso(s.tx, s.ty), h = (s.h || 14) * (1 - k);
    R.oval(g, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - h - 8, s.big ? 5 : 2, s.big ? 5 : 2, s.big ? '#222' : '#fff3c0'); if (s.big) Snd.play('cannon'); else if (s.h) Snd.play('shoot');
  }
  if (mode && mode.build && ghost) {
    const bad = S.placeError(G, me, mode.build, ghost.x, ghost.y), p = R.iso(ghost.x, ghost.y);
    g.save(); g.translate(p.x, p.y); g.globalAlpha = 0.6; const w = S.BUILDINGS[mode.build].size * 32;
    R.poly(g, [[-w,0],[0,w/2],[w,0],[0,-w/2]], bad ? '#f33' : '#3f6'); R.building(g, {type:mode.build, owner:me, prog:1, queue:[]}, t); g.restore();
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
    if (!(paused && !room)) { acc += dt; while (acc >= 0.05) { S.tick(G, 0.05); acc -= 0.05; } } // en solitario el menú pausa
    netAcc += dt; if (room && netAcc >= 0.2) { netAcc = 0; room.state(G); }
  }
  effects(now / 1000);
  uiAcc += dt; if (uiAcc > 0.2) { uiAcc = 0; hud(); refreshBar(); }
}
(function frame(now) { if (running && G) draw((now || 0) / 1000); requestAnimationFrame(frame); })();
// Temporizador aparte: el anfitrión sigue simulando aunque no se esté dibujando.
setInterval(() => step(performance.now()), 33);
window.__game = () => G;
})();
