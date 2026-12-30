(function () {
'use strict';
const S = window.Sim, R = window.Render, Snd = window.Sound, $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d'), mini = $('mini'), mg = mini.getContext('2d');
let G = null, me = 0, host = true, room = null, running = false, paused = false;
let cam = {x:55, y:55, z:0.9}, sel = [], mode = null, ghost = null, menuOpen = null;
let corpses = [], seen = new Map(), shown = new Map(), ended = '', myEmp = 0, myColor = 0, lobbyColors = [0,1,2,3,4,5], toastT = 0, diff = 'normal', offerSeen = 0;
const empOf = i => G.players[i].emp;

function send(c) { if (!G) return; if (host) S.command(G, me, c); else room.cmd(c); Snd.play('click'); }

/* ---------- menú, salas, pausa, chat ---------- */
const show = (id, on) => $(id).classList.toggle('hide', !on);
const screen = id => { for (const n of ['pick','mp','lobby']) show(n, n === id); show('card', id !== 'home'); show('home', id === 'home'); };
const nick = () => $('name').value.trim() || 'Jugador';
function begin() {
  Snd.music(false); running = true; paused = false; ended = ''; corpses = []; seen.clear(); shown.clear(); lastWave = 0; $('log').textContent = '';
  show('menu', false); document.querySelectorAll('.game').forEach(e => e.classList.remove('hide'));
  cam.x = S.ISLANDS[me].x; cam.y = S.ISLANDS[me].y; sel = []; menuOpen = null; mode = null; ghost = null; bar();
}
function leaveGame() { if (room) room.close(); setTimeout(() => location.reload(), room ? 300 : 0); }
function colorGrid(el, chosen, taken, pick) {
  el.textContent = '';
  S.PCOLORS.forEach((col, n) => {
    const b = document.createElement('button'); b.style.background = col; b.className = n === chosen ? 'on' : ''; b.setAttribute('aria-label', 'Color ' + (n + 1));
    b.disabled = taken.includes(n) && n !== chosen; b.onclick = () => { Snd.play('click'); pick(n); }; el.appendChild(b);
  });
}
function empGrid(el, chosen, pick) {
  el.textContent = '';
  S.EMPIRES.forEach((E, n) => {
    const b = document.createElement('button'), im = document.createElement('img'); im.src = 'art4/b_' + R.EMP[n] + '_ayuntamiento.webp'; b.className = n === chosen ? 'on' : '';
    b.append(im, E.name); b.onclick = () => { Snd.play('click'); pick(n); }; el.appendChild(b);
  });
}
const soloGrid = () => {
  empGrid($('emps1'), myEmp, n => { myEmp = n; soloGrid(); });
  colorGrid($('cols1'), myColor, [], n => { myColor = n; soloGrid(); });
  $('diffs').textContent = '';
  for (const [k, name] of [['facil','Fácil'],['normal','Normal'],['experto','Experto']]) { const b = document.createElement('button'); b.textContent = name; b.className = k === diff ? 'on' : ''; b.onclick = () => { Snd.play('click'); diff = k; soloGrid(); }; $('diffs').appendChild(b); }
};
$('solo').onclick = () => { Snd.init(); screen('pick'); soloGrid(); };
$('back2').onclick = () => screen('home');
$('go').onclick = () => {
  me = 0; host = true; room = null;
  const players = [{name:nick(), emp:myEmp, color:myColor}];
  for (let i = 1; i < 6; i++) { const e = Math.floor(Math.random() * 6); players.push({name:'IA ' + i + ' (' + S.EMPIRES[e].name + ')', emp:e, ai:true}); }
  G = S.createGame({players, diff, seed:Date.now() % 1e9}); begin();
};
$('multi').onclick = () => { Snd.init(); screen('mp'); };
$('back').onclick = () => screen('home');
function onNet(m) {
  if (m.t === 'error') { $('status').textContent = m.text; alert(m.text); }
  else if (m.t === 'room') {
    me = m.you; screen('lobby');
    $('players').textContent = '';
    for (let i = 0; i < 6; i++) { const p = m.players[i], d = document.createElement('div'); d.textContent = (i + 1) + '. ' + (p ? p.name + ' — ' + S.EMPIRES[p.emp].name + (p.ready ? ' ✔ Listo' : '') : 'libre'); if (p) { d.style.color = S.PCOLORS[p.color]; lobbyColors[i] = p.color; } $('players').appendChild(d); }
    empGrid($('emps2'), m.players[me].emp, n => room.empire(n));
    colorGrid($('cols2'), m.players[me].color, m.players.filter((p, i) => p && i !== me).map(p => p.color), n => room.color(n));
    $('roomcode').textContent = 'Código: ' + m.code;
    show('start', me === 0); $('start').disabled = !m.players.every(p => !p || p.ready);
  } else if (m.t === 'start') {
    G = host ? S.createGame({players:m.players.map((p, i) => p ? {name:p.name, emp:p.emp, color:p.color} : {name:'IA ' + i, emp:i, ai:true}), seed:Date.now() % 1e9}) : null; begin();
  } else if (m.t === 'cmd' && host && G) { S.command(G, m.from, m.c); }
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
$('more').onclick = () => show('end', false);
function toast(text, icon) { $('toast').textContent = (icon || '🔒') + ' ' + text; show('toast', true); clearTimeout(toastT); toastT = setTimeout(() => show('toast', false), 3000); }
$('audio').onclick = $('audio2').onclick = () => { Snd.init(); show('sounds', true); };
$('soundsok').onclick = () => show('sounds', false);
document.querySelectorAll('[data-v]').forEach(i => { i.value = Snd.vol[i.dataset.v]; i.oninput = () => Snd.set(i.dataset.v, i.value); });
function addChat(m) {
  const d = document.createElement('div'), b = document.createElement('b');
  b.textContent = m.name + ': '; b.style.color = G ? R.colorOf(m.from) : S.PCOLORS[lobbyColors[m.from]]; d.append(b, m.text); $('log').appendChild(d); $('log').scrollTop = 1e6;
  if ($('chat').classList.contains('hide')) show('unread', true);
  if (m.from !== me) Snd.play('chat');
}
$('bchat').onclick = () => { $('chat').classList.toggle('hide'); show('unread', false); };
$('chatform').onsubmit = e => {
  e.preventDefault(); const text = $('chatin').value.trim(); if (!text) return; $('chatin').value = '';
  if (room) room.chat(text); else addChat({from:me, name:nick(), text});
};
/* Música de la pantalla de inicio (el WebView la deja sonar sin tocar). */
Snd.init(); Snd.music(true);
addEventListener('pointerdown', () => Snd.init());

/* ---------- HUD y botones ---------- */
let barSig = '';
function bar() { barSig = ''; }
const RES_ICON = {wood:'🪵', stone:'🪨', gold:'🪙', food:'🌾'};
const RES = ['wood','stone','gold','food'];
const COST = c => RES.map((r, i) => c[i] ? RES_ICON[r] + c[i] : '').filter(Boolean).join(' ');
const ORDER_ICON = {attackmove:'attack', move:'move', patrol:'patrol', repair:'repair'};
/* Frase con lo que falta para pagar, o '' si alcanza. */
const lack = (p, c) => { const f = ['madera','piedra','oro','comida'].map((n, i) => [n, (c[i] || 0) - p[RES[i]]]).filter(x => x[1] > 0).map(x => Math.ceil(x[1]) + ' de ' + x[0]); return f.length ? 'Te faltan ' + f.join(' y ') : ''; };
const upArt = (emp, t) => R.frame(emp, t, 3).name;
const focus = e => { cam.x = e.x; cam.y = e.y; sel = [e.id]; menuOpen = null; mode = null; bar(); };
function refreshBar() {
  if (!G) return;
  sel = sel.filter(id => S.byId(G, id));
  const es = sel.map(id => S.byId(G, id)), p = G.players[me], b = es[0] && es[0].k === 'b' && es[0].owner === me ? es[0] : null;
  const sub = [], main = [], side = [], mine = G.ents.filter(e => e.owner === me), emp = R.EMP[p.emp];
  const add = (list, text, icon, fn, opt) => list.push({text, icon, fn, ...opt});
  const trainButtons = bl => {
    for (const t of S.trainsFor(bl.type, p.emp)) {
      const d = S.UNITS[t], q = bl.queue.filter(x => x.type === t), head = bl.queue[0] && bl.queue[0].type === t ? bl.queue[0] : null;
      const pp = S.pop(G, me), isl = S.islandAt(bl.x, bl.y), bonus = isl >= 0 && isl < 6 && isl !== me;
      const why = bl.prog < 1 ? 'Termina de construir el edificio' : bl.queue.length >= 5 ? 'La cola está llena: espera a que salga una tropa' : t !== 'barco' && !bonus && pp.used >= pp.cap ? (pp.cap < S.MAX_POP ? 'Población al máximo: construye una Casa' : 'Has llegado al límite de ' + S.MAX_POP + ' de población') : lack(p, d.cost);
      const name = /^esp\d$/.test(t) ? d.name : d.name.split(' ')[0];
      add(sub, name + ' ' + COST(d.cost), t === 'barco' ? 'x_' + emp + '_barco' : upArt(emp, t), () => send({a:'train', type:t, ids:[bl.id]}), {why, cool:head ? head.left / head.total : 0, badge:q.length, priest:t === 'sacerdote'});
    }
  };
  if (mode && (mode.build || mode.bridge)) {
    const why = !ghost ? (mode.bridge ? 'Toca la isla a la que quieres llegar' : 'Toca el terreno para elegir dónde construir') : mode.bridge ? S.bridgeError(G, me, ghost.x, ghost.y) : ghost.x2 !== undefined ? (wallInfo().n ? '' : 'No hay sitio o falta piedra') : S.placeError(G, me, mode.build, ghost.x, ghost.y);
    add(sub, 'CONFIRMAR', why ? 'i_ok_off' : 'i_ok', () => { send(mode.bridge ? {a:'bridge', x:ghost.x, y:ghost.y} : {a:'build', type:mode.build, ...ghost, ids:sel}); Snd.play('place'); mode = null; ghost = null; bar(); }, {wide:true, why});
    add(sub, 'CANCELAR', 'i_no', () => { mode = null; ghost = null; bar(); }, {wide:true});
  } else if (menuOpen === 'build') {
    for (const [k, d] of Object.entries(S.BUILDINGS)) {
      if (k === 'ayuntamiento' && mine.some(e => e.type === 'ayuntamiento')) continue;
      const why = k === 'minauranio' && !p.hero ? 'Necesitas entrenar un Héroe en el Cuartel' : lack(p, d.cost);
      const made = !ART.includes(k);
      add(sub, d.name.replace('Portal de Invocación', 'Portal') + ' ' + COST(d.cost), made ? 'i_build' : 'b_' + emp + '_' + k, () => { mode = {build:k}; ghost = null; if (k === 'muro') toast('Toca el inicio y después el final de la muralla', '🧱'); bar(); }, {why, thumb:made ? k : null});
    }
    add(sub, 'Puente 🪵200 🪨100', 'b_' + emp + '_puerto', () => { mode = {bridge:true}; ghost = null; toast('Toca la isla a la que quieres llegar', '🌉'); bar(); }, {why:lack(p, S.BRIDGE_COST)});
  } else if (b) {
    trainButtons(b);
    if (b.type === 'mercado' && b.prog >= 1) {
      if (G.war) add(sub, 'Comercio cerrado', 'i_trade', () => {}, {why:'El comercio terminó en el minuto 10'});
      else {
        const pairs = []; for (const x of RES) for (const w of RES) if (x !== w) pairs.push([x, w]);
        const label = (a, c) => '100' + RES_ICON[a] + '→' + S.exchangeGet(a, c) + RES_ICON[c];
        for (const o of G.offers) if (o.to === me) add(sub, 'Aceptar de ' + G.players[o.from].name + ': das ' + o.get + RES_ICON[o.want] + ' recibes 100' + RES_ICON[o.give], 'i_ok', () => { send({a:'accept', offer:o.id}); Snd.play('coin'); }, {why:p[o.want] < o.get ? 'No tienes suficiente para aceptar' : ''});
        for (const [a, c] of pairs) add(sub, 'Mercado ' + label(a, c), 'i_trade', () => { send({a:'trade', give:a, want:c}); Snd.play('coin'); }, {why:p[a] < 100 ? 'Necesitas 100 ' + RES_ICON[a] : ''});
        for (const q of G.players) if (q.i !== me && q.alive) for (const [a, c] of pairs) add(sub, q.name + ' ' + label(a, c), 'i_trade', () => { send({a:'trade', to:q.i, give:a, want:c}); Snd.play('coin'); }, {why:p[a] < 100 ? 'Necesitas 100 ' + RES_ICON[a] : ''});
      }
    }
    if (b.type === 'herreria') for (const [k, u] of Object.entries(S.UPGRADES)) {
      const lvl = p[k] + 1, q = b.queue.find(x => x.type === 'up_' + k), cost = S.upgradeCost(lvl);
      const why = b.prog < 1 ? 'Termina de construir la Herrería' : lvl > 3 ? 'Esa mejora ya está al máximo' : mine.some(e => e.queue && e.queue.some(x => x.type === 'up_' + k)) ? 'Ya se está investigando' : lack(p, cost);
      add(sub, (k === 'atk' ? 'Daño ' : 'Defensa ') + (lvl > 3 ? 'MAX' : lvl + ' ' + COST(cost)), k === 'atk' ? 'i_attack' : 'i_hold', () => { send({a:'upgrade', kind:k, ids:[b.id]}); Snd.play('anvil'); }, {why, cool:q ? q.left / q.total : 0});
    }
    if (S.trainsFor(b.type, p.emp).length || b.type === 'portal') add(sub, 'Punto de reunión', 'i_rally', () => { mode = {rally:b.id}; toast('Toca dónde deben ir las nuevas unidades', '🚩'); bar(); }, {on:mode && mode.rally === b.id});
    if (b.type !== 'ayuntamiento') add(sub, 'Demoler', 'i_demolish', () => { send({a:'demolish', ids:[b.id]}); sel = []; });
    if (b.type === 'portal') {
      const why = b.prog < 1 ? 'Termina de construir el Portal' : b.queue.length ? 'Ya se está invocando' : mine.some(e => e.type === 'dios') ? 'Solo puedes tener un Super Dios' : p.uranium < 100 ? 'Necesitas 100 de Uranio (tienes ' + (p.uranium | 0) + '): construye una Mina de Uranio en la isla central' : '';
      add(sub, b.queue.length ? Math.ceil(b.queue[0].left) + ' s' : 'Invocar (100☢️)', 'x_' + emp + '_dios', () => send({a:'summon', ids:[b.id]}), {why, cool:b.queue[0] ? b.queue[0].left / b.queue[0].total : 0});
    }
  } else if (es.length) {
    const why = es.some(e => e.type === 'aldeano') ? '' : 'Para reparar selecciona algún Aldeano';
    for (const [n, a] of [['Atacar','attackmove'],['Mover','move'],['Patrullar','patrol'],['Reparar','repair']]) add(sub, n, 'i_' + ORDER_ICON[a], () => { mode = {order:a}; bar(); }, {on:mode && mode.order === a, why:a === 'repair' ? why : ''});
    add(sub, 'Parar', 'i_stop', () => send({a:'stop', ids:sel})); add(sub, 'Mantener Terreno', 'i_hold', () => send({a:'hold', ids:sel}));
    if (es.some(e => e.cargo && e.cargo.length)) add(sub, 'Desembarcar', 'i_rally', () => send({a:'unload', ids:sel}));
  }
  if (es.length && !(mode && (mode.build || mode.bridge))) sub.unshift({text:'Cancelar selección', icon:'i_no', wide:true, fn:() => { sel = []; mode = null; menuOpen = null; bar(); }});
  const pick = f => () => { sel = G.ents.filter(e => e.owner === me && e.k === 'u' && f(e)).map(e => e.id); menuOpen = null; mode = null; bar(); };
  add(main, 'CONSTRUIR', 'i_build', () => { menuOpen = menuOpen === 'build' ? null : 'build'; mode = null; bar(); }, {on:menuOpen === 'build'});
  const barracks = mine.filter(e => e.type === 'cuartel').sort((a, c) => c.prog - a.prog || (a.queue.length - c.queue.length))[0];
  add(main, 'TROPAS', 'i_train', () => focus(barracks), {on:!!b && b.type === 'cuartel', why:barracks ? '' : 'Para entrenar tropas necesitas un Cuartel (CONSTRUIR → Cuartel)'});
  const army = mine.filter(e => e.k === 'u' && e.type !== 'aldeano' && e.type !== 'barco' && e.type !== 'sacerdote'), auto = army.length > 0 && army.every(e => e.order && e.order.a === 'auto');
  add(main, 'ATAQUE AUTO', 'i_attack', () => { send({a:auto ? 'stop' : 'auto', ids:army.map(e => e.id)}); toast(auto ? 'Ataque automático desactivado' : 'Tus tropas buscarán enemigos solas', '⚔️'); bar(); }, {on:auto, why:army.length ? '' : 'Primero entrena tropas en el Cuartel'});
  add(side, 'TODAS LAS TROPAS', 'i_rally', pick(e => e.type !== 'aldeano' && e.type !== 'barco'));
  add(side, 'ALDEANOS', 'i_gather', pick(e => e.type === 'aldeano'));
  add(side, 'MI BASE', 'b_' + emp + '_ayuntamiento', () => { const t = mine.find(e => e.type === 'ayuntamiento'); if (t) focus(t); else { cam.x = S.ISLANDS[me].x; cam.y = S.ISLANDS[me].y; } });
  // Solo se reconstruye el DOM si algo cambió (si no, se perderían los toques).
  for (const o of [...sub, ...main, ...side]) whys.set(o.text, o.why); // cantidades al día
  const sig = JSON.stringify([sub, main, side].map(l => l.map(o => [o.text, o.icon, o.why ? 1 : 0, !!o.on, o.badge, Math.round((o.cool || 0) * 20)])));
  if (sig === barSig) return; barSig = sig;
  for (const [el, list] of [[$('sub'), sub], [$('main'), main], [$('side'), side]]) {
    const scroll = el.scrollLeft; el.textContent = '';
    for (const o of list) {
      const bt = document.createElement('button'); bt.onclick = () => { Snd.play('click'); if (o.why) return toast(whys.get(o.text) || o.why); o.fn(); refreshBar(); }; bt.setAttribute('aria-label', o.text);
      if (o.wide) { bt.className = 'wide'; bt.style.backgroundImage = 'url(art4/' + o.icon + '.webp)'; }
      else {
        bt.className = 'ic' + (o.on ? ' on' : '') + (o.icon.startsWith('i_') && !o.thumb ? '' : ' art');
        const pic = document.createElement('div'), label = document.createElement('b'); pic.className = 'pic';
        const img = document.createElement('div'); img.className = 'img';
        if (o.thumb) { bt.classList.add('art'); img.appendChild(thumb(o.thumb)); }
        else img.style.backgroundImage = 'url(art4/' + o.icon + '.webp)';
        if (o.priest) img.classList.add('priest');
        pic.appendChild(img);
        if (o.cool) { const c = document.createElement('div'); c.className = 'cool'; c.style.background = 'conic-gradient(#0009 ' + o.cool * 360 + 'deg,transparent 0)'; pic.appendChild(c); }
        label.textContent = (o.badge ? '×' + o.badge + ' ' : '') + o.text; bt.append(pic, label);
      }
      if (o.why) bt.classList.add('locked');
      el.appendChild(bt);
    }
    el.scrollLeft = scroll;
  }
}
const whys = new Map();
const ART = ['ayuntamiento','casa','cuartel','aserradero','minaoro','minapiedra','puerto','portal','minauranio','muro','puerta','mercado'];
/* Granja, Herrería y Templo: miniatura dibujada (sin toDataURL, que falla con archivos locales). */
function thumb(type) {
  R.setPlayers(G.players);
  const c = document.createElement('canvas'); c.width = c.height = 120; const x = c.getContext('2d'), size = S.BUILDINGS[type].size;
  x.translate(60, 84); const k = Math.min(1.2, 2 / size); x.scale(k, k); R.building(x, {type, owner:me, prog:1, queue:[], tier:1}, 0); return c;
}
const mmss = v => { v = Math.max(0, Math.ceil(v)); return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };
let lastWave = 0;
function hud() {
  const p = G.players[me], pp = S.pop(G, me);
  $('hud').textContent = '';
  const chip = (icon, text, cls) => { const s = document.createElement('span'), i = document.createElement('img'); i.src = icon.includes('.') ? icon : 'art4/' + icon + '.webp'; s.append(i, text); if (cls) s.className = cls; $('hud').appendChild(s); };
  chip('h_wood', p.wood | 0); chip('h_stone', p.stone | 0); chip('h_gold', p.gold | 0); chip('food.svg', p.food | 0); chip('h_uranium', (p.uranium | 0) + '/100'); chip('h_pop', pp.used + '/' + pp.cap + (pp.bonus ? ' +' + pp.bonus : ''));
  if (G.war) { chip('i_attack', 'GUERRA · quedan ' + G.players.filter(q => q.alive).length, 'war'); chip('h_dove', mmss(G.t), 'war'); }
  else { chip('h_wave', G.t + G.waveT >= S.TRUCE ? 'Sin más oleadas' : 'Oleada ' + (G.wave + 1) + ' en ' + mmss(G.waveT)); chip('h_dove', 'Tregua ' + mmss(S.TRUCE - G.t)); }
  $('msg').textContent = G.msgs.filter(m => (m.owner < 0 || m.owner === me) && G.t - m.t < 4).map(m => m.text).slice(-2).join(' · ');
  if (G.wave > lastWave) Snd.play('wave'); lastWave = G.wave;
  const last = G.offers.filter(o => o.to === me).at(-1);
  if (last && last.id > offerSeen) { offerSeen = last.id; Snd.play('coin'); }
  const result = !p.alive ? 'lose' : G.winner === me ? 'win' : '';
  if (result && ended !== result) {
    ended = result; const win = result === 'win';
    $('endtitle').textContent = win ? 'Victoria' : 'Derrota'; $('end').dataset.r = result;
    $('endtext').textContent = win ? 'Eres el último imperio en pie.' : 'Tu imperio ha caído.';
    show('trophy', win); show('skull', !win); show('more', !win && !!room && host); show('end', true); show('pause', false); Snd.play(result);
  }
}
/* Sonidos y muertes a partir de lo que cambia (vale igual para anfitrión e invitados). */
const builtSeen = new Set();
function effects(t) {
  const now = new Map();
  for (const e of G.ents) {
    now.set(e.id, e);
    if (!onScreen(e)) continue;
    if (e.k === 'b') { if (e.queue.length && e.queue[0].type.startsWith('up_')) Snd.play('anvil'); if (e.prog < 1) builtSeen.add(e.id); else if (builtSeen.delete(e.id)) Snd.play('built'); continue; }
    if (e.type === 'dios' && e.anim !== 'idle') Snd.play('holy');
    if (e.anim === 'heal') Snd.play('heal');
    else if (e.anim === 'walk') Snd.play('step');
    else if (e.anim === 'melee') Snd.play(e.owner < 0 ? 'enemy' : 'melee');
    else if (e.anim === 'shoot') Snd.play(e.owner < 0 ? 'enemy' : 'shoot');
    else if (e.anim === 'work') Snd.play('work');
  }
  for (const [id, e] of seen) if (!now.has(id) && e.k === 'u' && G.players[e.owner >= 0 ? e.owner : me].alive && !(G.war && e.owner < 0) && !G.ents.some(s => s.cargo && s.cargo.some(c => c.id === id))) { corpses.push({u:{...e}, t}); if (onScreen(e)) Snd.play('death'); }
  seen = now; corpses = corpses.filter(c => t - c.t < 1.6).slice(-60);
}
function onScreen(e) { const s = toScreen(e.x, e.y); return s.x > -40 && s.x < innerWidth + 40 && s.y > -40 && s.y < innerHeight + 60; }

/* ---------- cámara y toques ---------- */
const toScreen = (x, y) => { const a = R.iso(x, y), c = R.iso(cam.x, cam.y); return {x:(a.x - c.x) * cam.z + innerWidth / 2, y:(a.y - c.y) * cam.z + innerHeight / 2}; };
const toWorld = (sx, sy) => { const c = R.iso(cam.x, cam.y), ix = (sx - innerWidth / 2) / cam.z + c.x, iy = (sy - innerHeight / 2) / cam.z + c.y; return {x:(ix / R.TW + iy / R.TH) / 2, y:(iy / R.TH - ix / R.TW) / 2}; };
function wallInfo() {
  let stone = G.players[me].stone, n = 0;
  const tiles = S.wallLine(ghost.x, ghost.y, ghost.x2, ghost.y2).map(q => { const err = S.placeError(G, me, 'muro', q.x, q.y), ok = !err && stone >= 10; if (ok) { stone -= 10; n++; } return {...q, ok}; });
  return {tiles, n};
}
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
  if (mode && mode.bridge) { ghost = {x:w.x, y:w.y}; return bar(); }
  if (mode && mode.build) {
    const at = {x:Math.round(w.x), y:Math.round(w.y)};
    if (mode.build === 'muro' && ghost) { ghost.x2 = at.x; ghost.y2 = at.y; } else ghost = at;
    return bar();
  }
  if (mode && mode.rally) { send({a:'rally', ids:[mode.rally], x:w.x, y:w.y}); Snd.play('flag'); mode = null; return bar(); }
  const units = sel.map(id => S.byId(G, id)).filter(e => e && e.k === 'u');
  if (mode && mode.order) {
    const a = mode.order;
    if (a === 'repair') { if (hitE && hitE.owner === me) send({a, ids:sel, target:hitE.id}); else toast('Toca un edificio tuyo dañado'); }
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
/* Puntos de mar abierto donde saltan las ballenas. */
const WHALES = [0,1,2,3,4,5].flatMap(k => { const a = -Math.PI * 3 / 4 + (k + 0.5) * Math.PI / 3; return [{x:55 + Math.cos(a) * 49, y:55 + Math.sin(a) * 49}].concat(k % 2 ? [{x:55 + Math.cos(a) * 18, y:55 + Math.sin(a) * 18}] : []); });
function whales(t) {
  WHALES.forEach((q, k) => {
    const age = ((t + k * 5.3) % 17) / 2.2; if (age > 1) return;
    const p = R.iso(q.x, q.y); g.save(); g.translate(p.x, p.y); R.whale(g, age); g.restore();
    if (onScreen(q)) Snd.play('splash');
  });
}
function draw(t) {
  R.setPlayers(G.players);
  const dpr = devicePixelRatio || 1;
  if (cv.width !== innerWidth * dpr || cv.height !== innerHeight * dpr) { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#1f5f8b'; g.fillRect(0, 0, innerWidth, innerHeight);
  const c = R.iso(cam.x, cam.y);
  g.translate(innerWidth / 2, innerHeight / 2); g.scale(cam.z, cam.z); g.translate(-c.x, -c.y);
  const hw = innerWidth / 2 / cam.z + 60, hh = innerHeight / 2 / cam.z + 60;
  R.sea(g, c.x - hw, c.y - hh, c.x + hw, c.y + hh, t);
  whales(t);
  S.ISLANDS.forEach((s, i) => R.island(g, i, i < 6 ? empOf(i) : 0, t));
  for (const s of G.bridges) R.bridge(g, s);
  for (const e of G.ents) if (e.k === 'b' && e.rally && e.owner === me && sel.includes(e.id)) { const p = R.iso(e.rally.x, e.rally.y); g.save(); g.translate(p.x, p.y); R.flag(g, R.colorOf(me), t); g.restore(); }
  const list = [];
  const push = (x, y, fn) => list.push({d:x + y, x, y, fn});
  S.NODES.forEach((n, i) => {
    for (let k = 0; k < 14; k++) { const x = n.forest.x + Math.cos(k * 2.4) * (0.4 + k % 5 * 0.45), y = n.forest.y + Math.sin(k * 2.4) * (0.4 + k % 4 * 0.5); if (!G.ents.some(e => e.type === 'aserradero' && Math.hypot(e.x - x, e.y - y) < 1.6)) push(x, y, () => R.tree(g, empOf(i))); }
    for (const [key, col, type] of [['gold',['#ffd24a','#b07e14'],'minaoro'],['stone',['#c3c6cc','#777b82'],'minapiedra']]) if (!G.ents.some(e => e.type === type && Math.hypot(e.x - n[key].x, e.y - n[key].y) <= 3)) push(n[key].x, n[key].y, () => R.ore(g, col, t));
  });
  for (const u of S.URANIUM) if (!G.ents.some(e => e.type === 'minauranio' && Math.hypot(e.x - u.x, e.y - u.y) < 2)) push(u.x, u.y, () => R.ore(g, ['#7dff9a','#22a84a'], t, true));
  for (const e of G.ents) {
    let q = e;
    if (e.k === 'u') { let v = shown.get(e.id); if (!v || Math.hypot(v.x - e.x, v.y - e.y) > 3) shown.set(e.id, v = {x:e.x, y:e.y}); v.x += (e.x - v.x) * 0.25; v.y += (e.y - v.y) * 0.25; q = v; }
    push(q.x, q.y, () => {
    const big = e.k === 'b' ? S.BUILDINGS[e.type].size * 28 : 13;
    if (sel.includes(e.id)) { g.strokeStyle = '#ffe27a'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, big, big / 2, 0, 0, 7); g.stroke(); }
    g.save(); if (e.k === 'b') R.building(g, e, t); else R.unit(g, e, t, G.t); g.restore();
    if (e.hp < e.max || e.prog < 1) { const top = e.k === 'b' ? S.BUILDINGS[e.type].size * 30 + 14 : e.type === 'dios' ? 108 : e.type === 'jefe' ? 94 : e.type === 'golem' ? 62 : e.type === 'esp2' ? 78 : 54; g.fillStyle = '#300'; g.fillRect(-12, -top, 24, 3); g.fillStyle = e.owner < 0 ? '#f55' : '#5e5'; g.fillRect(-12, -top, 24 * Math.max(0, e.hp / e.max), 3); }
    });
  }
  for (const c of corpses) push(c.u.x, c.u.y, () => { g.save(); R.corpse(g, c, t - c.t); g.restore(); });
  list.sort((a, b) => a.d - b.d);
  for (const o of list) { const p = R.iso(o.x, o.y); g.save(); g.translate(p.x, p.y); o.fn(); g.restore(); }
  for (const s of G.shots) {
    const k = Math.min(1, Math.max(0, (G.t - s.t) / 0.3)), a = R.iso(s.x, s.y), b = R.iso(s.tx, s.ty), h = (s.h || 14) * (1 - k);
    R.oval(g, a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k - h - 8, s.big ? 5 : 2, s.big ? 5 : 2, s.big ? '#222' : '#fff3c0'); if (s.big) Snd.play('cannon'); else if (s.h) Snd.play('shoot');
  }
  if (mode && mode.bridge && ghost) {
    const br = S.bridgePlan(G, me, ghost.x, ghost.y);
    if (br) { g.globalAlpha = S.bridgeError(G, me, ghost.x, ghost.y) ? 0.35 : 0.75; R.bridge(g, br); g.globalAlpha = 1; }
  }
  if (mode && mode.build && ghost && ghost.x2 !== undefined) {
    for (const q of wallInfo().tiles) { const p = R.iso(q.x, q.y); g.save(); g.translate(p.x, p.y); g.globalAlpha = q.ok ? 0.75 : 0.3; R.poly(g, [[-32,0],[0,16],[32,0],[0,-16]], q.ok ? '#3f6' : '#f33'); R.building(g, {type:'muro', owner:me, prog:1, queue:[], tier:1, alongX:Math.abs(ghost.x2 - ghost.x) >= Math.abs(ghost.y2 - ghost.y)}, t); g.restore(); }
    const p = R.iso(ghost.x2, ghost.y2), n = wallInfo().n; g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.fillText(n + ' muros · ' + n * 10 + ' piedra', p.x - 45, p.y + 32); g.font = '10px sans-serif';
  } else if (mode && mode.build && ghost) {
    const bad = S.placeError(G, me, mode.build, ghost.x, ghost.y), p = R.iso(ghost.x, ghost.y);
    g.save(); g.translate(p.x, p.y); g.globalAlpha = 0.6; const w = S.BUILDINGS[mode.build].size * 32;
    R.poly(g, [[-w,0],[0,w/2],[w,0],[0,-w/2]], bad ? '#f33' : '#3f6'); R.building(g, {type:mode.build, owner:me, prog:1, queue:[], tier:1}, t); g.restore();
    if (bad) { g.fillStyle = '#fff'; g.fillText(bad, p.x - 60, p.y + 30); }
  }
  if (box) { g.setTransform(dpr, 0, 0, dpr, 0, 0); g.strokeStyle = '#6f6'; g.strokeRect(box.x, box.y, box.x2 - box.x, box.y2 - box.y); }
  // minimapa
  const k = 240 / 110; mg.fillStyle = '#1e5a86'; mg.fillRect(0, 0, 240, 240);
  S.ISLANDS.forEach((s, i) => { R.oval(mg, s.x * k, s.y * k, s.r * k + 2, s.r * k + 2, '#d8c58a'); R.oval(mg, s.x * k, s.y * k, s.r * k, s.r * k, i < 6 ? S.EMPIRES[empOf(i)].ground : '#b08a5a'); });
  mg.strokeStyle = '#c79a5e'; mg.lineWidth = 4; for (const s of G.bridges) { mg.beginPath(); mg.moveTo(s.x1 * k, s.y1 * k); mg.lineTo(s.x2 * k, s.y2 * k); mg.stroke(); } mg.lineWidth = 1;
  for (const u of S.URANIUM) R.oval(mg, u.x * k, u.y * k, 4, 4, '#4cf27a');
  for (const e of G.ents) { mg.fillStyle = e.owner < 0 ? '#111' : R.colorOf(e.owner); const z = e.k === 'b' ? 5 : 3; mg.fillRect(e.x * k - z / 2, e.y * k - z / 2, z, z); }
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
