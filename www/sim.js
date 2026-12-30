/* Simulación autoritativa (la ejecuta el anfitrión). Sin dependencias ni DOM. */
(function (root) {
'use strict';
const SIZE = 110, C = 55;
const EMPIRES = [
 {name:'Egipto',  color:'#e3b23c', wall:'#d9bd84', roof:'#c99a3f', ground:'#dcc48a', style:'flat',    god:'Ra'},
 {name:'Azteca',  color:'#2fa66a', wall:'#a9a58c', roof:'#4f8f63', ground:'#7fa858', style:'pyramid', god:'Quetzalcóatl'},
 {name:'Persia',  color:'#2b8fc9', wall:'#c07a55', roof:'#2b8fc9', ground:'#c9a071', style:'dome',    god:'Ahura Mazda'},
 {name:'Roma',    color:'#c23a2e', wall:'#e9e6dc', roof:'#b8533a', ground:'#a3b267', style:'gable',   god:'Júpiter'},
 {name:'Vikingos',color:'#7d8fa8', wall:'#8a6038', roof:'#5d4126', ground:'#dfe6e8', style:'gable',   god:'Thor'},
 {name:'Japón',   color:'#d0567a', wall:'#6b3b2e', roof:'#353a4a', ground:'#93b565', style:'pagoda',  god:'Susanoo'}
];
// cost: [madera, piedra, oro]
// coste: [madera, piedra, oro, comida]
const BUILDINGS = {
 ayuntamiento:{name:'Ayuntamiento', cost:[300,200,0,0], hp:2000, size:4, h:52, time:40},
 casa:        {name:'Casa',         cost:[50,0,0,0],    hp:300,  size:2, h:24, time:10, pop:5},
 granja:      {name:'Molino / Granja', cost:[70,0,0,0], hp:350,  size:2, h:24, time:10, res:'food', rate:6},
 cuartel:     {name:'Cuartel',      cost:[150,50,0,0],  hp:900,  size:3, h:30, time:20},
 herreria:    {name:'Herrería',     cost:[150,100,0,0], hp:700,  size:3, h:30, time:20},
 templo:      {name:'Templo',       cost:[150,150,50,0],hp:800,  size:3, h:40, time:25},
 muro:        {name:'Muro',         cost:[0,10,0,0],    hp:600,  size:1, h:20, time:3},
 puerta:      {name:'Puerta',       cost:[20,20,0,0],   hp:600,  size:1, h:24, time:5},
 mercado:     {name:'Mercado',      cost:[120,0,0,0],   hp:500,  size:3, h:22, time:15},
 aserradero:  {name:'Aserradero',   cost:[60,0,0,0],    hp:400,  size:2, h:22, time:10, res:'wood', rate:7, on:'forest'},
 minaoro:     {name:'Mina de Oro',  cost:[100,0,0,0],   hp:400,  size:2, h:24, time:12, res:'gold', rate:5, on:'gold'},
 minapiedra:  {name:'Mina de Piedra',cost:[80,0,0,0],   hp:400,  size:2, h:24, time:12, res:'stone',rate:5, on:'stone'},
 minauranio:  {name:'Mina de Uranio',cost:[200,200,100,0],hp:1000,size:2,h:28, time:30, res:'uranium',rate:20/60, on:'uranium'},
 puerto:      {name:'Puerto',       cost:[120,0,0,0],   hp:700,  size:3, h:12, time:15, on:'coast'},
 portal:      {name:'Portal de Invocación', cost:[200,300,200,0], hp:1200, size:3, h:60, time:30}
};
const UNITS = {
 aldeano:  {name:'Aldeano',   cost:[0,0,0,50],   hp:60,   dmg:5,   range:0.9, cd:1.2, speed:2.4, time:8},
 arquero:  {name:'Arquero',   cost:[40,0,20,20], hp:70,   dmg:12,  range:5.5, cd:1.3, speed:2.4, time:10},
 espada:   {name:'Espada y Escudo', cost:[20,0,20,40], hp:140, dmg:17, range:0.9, cd:1.1, speed:2.3, time:10},
 piquero:  {name:'Piquero',   cost:[40,0,0,40],  hp:110,  dmg:15,  range:1.4, cd:1.3, speed:2.2, time:10, vsBig:2.5},
 caballero:{name:'Caballero', cost:[40,0,50,60], hp:200,  dmg:22,  range:0.9, ranged:4.5, cd:1.2, speed:3.8, time:16},
 heroe:    {name:'Héroe',     cost:[0,0,120,100],hp:210,  dmg:26,  range:0.9, cd:1.0, speed:2.4, time:25},
 sacerdote:{name:'Sacerdote', cost:[0,0,80,40],  hp:70,   dmg:0,   range:4,   cd:1.0, speed:2.2, time:15, heal:9},
 esp0:     {name:'Guerrero de Anubis',   cost:[0,0,60,80],   hp:190, dmg:25, range:0.9, cd:1.0, speed:2.6, time:14},
 esp1:     {name:'Guerrero Jaguar',      cost:[0,0,50,90],   hp:160, dmg:22, range:0.9, cd:0.8, speed:3.3, time:13},
 esp2:     {name:'Elefante de Guerra',   cost:[0,0,120,160], hp:450, dmg:32, range:1.4, cd:1.6, speed:1.7, time:24, big:true},
 esp3:     {name:'Cuadriga de Combate',  cost:[60,0,80,100], hp:270, dmg:24, range:1.1, cd:1.1, speed:3.6, time:20, big:true},
 esp4:     {name:'Guerrero de Doble Hacha', cost:[30,0,40,80], hp:175, dmg:29, range:0.9, cd:1.0, speed:2.5, time:14},
 esp5:     {name:'Ninja de Doble Katana',   cost:[0,0,70,70],  hp:120, dmg:24, range:0.9, cd:0.65, speed:3.8, time:13},
 barco:    {name:'Barco de Transporte', cost:[150,0,0,0], hp:500, dmg:0, range:0, cd:1, speed:4, time:15, naval:true, cap:30},
 dios:     {name:'Super Dios', cost:[0,0,0,0],  hp:8000, dmg:200, range:1.8, cd:1.5, speed:2, time:60, big:true},
 sombra:   {name:'Saqueador de las Sombras', hp:50,  dmg:8,  range:0.9, cd:0.9, speed:3.2, bounty:4},
 golem:    {name:'Golem de Piedra', hp:320, dmg:24, range:1.1, cd:1.8, speed:1.3, big:true, bounty:15},
 cultista: {name:'Cultista Oscuro', hp:70,  dmg:12, range:5,   cd:1.6, speed:1.9, bounty:8},
 jefe:     {name:'Jefe de Asedio',  hp:1800,dmg:70, range:1.6, cd:2.0, speed:1.2, big:true, bounty:120}
};
const UPGRADES = {atk:{name:'Mejora de daño', effect:0.15}, def:{name:'Mejora de defensa', effect:0.12}};
const upgradeCost = lvl => [0,0,100 * lvl,100 * lvl];
const trainsFor = (type, emp) => ({ayuntamiento:['aldeano'], cuartel:['arquero','espada','piquero','caballero','heroe','esp' + emp], templo:['sacerdote'], puerto:['barco']})[type] || [];
const FIRST_WAVE = 120, WAVE_EVERY = 120, TRUCE = 600, TIER_TIME = 180, MAX_POP = 50;
const TIER_MUL = [1, 1.25, 1.5], TIER_SPEED = [1, 1.25, 1.5];
/* Valor de cada recurso (inverso a lo que cuesta producirlo): así el cambio es justo. */
const VALUE = {wood:5, stone:7, gold:7, food:6}, RES_ES = {wood:'madera', stone:'piedra', gold:'oro', food:'comida'};
const exchangeGet = (give, want) => Math.floor(100 * VALUE[give] / VALUE[want]);
const BRIDGE_COST = [200,100,0];

const PCOLORS = ['#ffd21f','#35d07f','#3aa8ff','#ff4b3e','#e8ecf5','#ff77b7','#a066ff','#ff9326'];
const ISLANDS = [];
for (let i = 0; i < 6; i++) {
  const a = -Math.PI * 3 / 4 + i * Math.PI / 3;
  ISLANDS.push({x: Math.round(C + Math.cos(a) * 38), y: Math.round(C + Math.sin(a) * 38), r: 15});
}
ISLANDS.push({x: C, y: C, r: 11});
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const islandAt = (x, y) => ISLANDS.findIndex(s => Math.hypot(x - s.x, y - s.y) < s.r);
function nodesFor(i) {
  const s = ISLANDS[i], out = Math.atan2(s.y - C, s.x - C);
  const p = (a, d) => ({x: Math.round(s.x + Math.cos(a) * d), y: Math.round(s.y + Math.sin(a) * d)});
  return {forest: p(out, 11), gold: p(out + 1.9, 10), stone: p(out - 1.9, 10), coast: p(out + Math.PI, 14)};
}
const NODES = [0,1,2,3,4,5].map(nodesFor);
const URANIUM = [{x:C,y:C-6},{x:C-6,y:C+4},{x:C+6,y:C+4}];

function createGame(opts) {
  const G = {t:0, nextId:1, wave:0, waveT:FIRST_WAVE, war:false, winner:-1, diff:['facil','normal','experto'].includes(opts.diff) ? opts.diff : 'normal', bridges:[], offers:[], players:[], ents:[], shots:[], msgs:[], over:false, rnd: opts.seed || 12345};
  for (let i = 0; i < 6; i++) {
    const p = opts.players[i] || {name:'IA ' + EMPIRES[i].name, ai:true};
    G.players.push({i, name:p.name, ai:!!p.ai, emp: p.emp >= 0 && p.emp < 6 ? p.emp | 0 : i, color: freeColor(G, p.color, opts.players.map(q => q && q.color)), atk:0, def:0, wood:420, stone:350, gold:400, food:400, uranium:0, alive:true, hero:false});
    const s = ISLANDS[i];
    add(G, 'b', 'ayuntamiento', i, s.x, s.y, true);
    for (let k = 0; k < 4; k++) add(G, 'u', 'aldeano', i, s.x - 2 + k, s.y + 4, true);
  }
  return G;
}
function freeColor(G, c, wanted) { const used = G.players.map(p => p.color); if (c >= 0 && c < PCOLORS.length && !used.includes(c)) return c | 0; const free = PCOLORS.map((_, n) => n).filter(n => !used.includes(n)); return free.find(n => !wanted.includes(n)) ?? free[0]; }
function rand(G) { G.rnd = (G.rnd * 16807) % 2147483647; return G.rnd / 2147483647; }
function add(G, k, type, owner, x, y, done) {
  const d = k === 'b' ? BUILDINGS[type] : UNITS[type];
  const e = {id:G.nextId++, k, type, owner, x, y, hp:d.hp, max:d.hp, cd:0};
  if (k === 'b') { e.prog = done ? 1 : 0; e.tier = 1; e.born = done ? G.t : -1; e.queue = []; if (!done) e.hp = d.hp * 0.1; }
  else { e.dir = 4; e.anim = 'idle'; e.order = null; if (d.cap) e.cargo = []; }
  G.ents.push(e);
  return e;
}
const byId = (G, id) => G.ents.find(e => e.id === id);
const say = (G, owner, text) => { G.msgs.push({owner, text, t:G.t}); if (G.msgs.length > 20) G.msgs.shift(); };
function pop(G, i) {
  let used = 0, bonus = 0, cap = 10;
  for (const e of G.ents) {
    if (e.owner !== i) continue;
    if (e.k === 'b') { if (e.prog >= 1) cap += BUILDINGS[e.type].pop || 0; for (const q of e.queue) if (q.bonus) bonus++; else if (q.type !== 'barco' && q.type !== 'dios' && !q.type.startsWith('up_')) used++; }
    else {
      const all = e.cargo ? e.cargo : [e];
      for (const u of all) if (u.type !== 'barco' && u.type !== 'dios') { if (u.bonus) bonus++; else used++; }
    }
  }
  return {used, cap: Math.min(MAX_POP, cap), bonus};
}
const canPay = (p, c) => p.wood >= c[0] && p.stone >= c[1] && p.gold >= c[2] && p.food >= (c[3] || 0);
const pay = (p, c) => { p.wood -= c[0]; p.stone -= c[1]; p.gold -= c[2]; p.food -= c[3] || 0; };

/* Devuelve null si se puede construir, o el motivo en español. */
function placeError(G, i, type, x, y) {
  const d = BUILDINGS[type], p = G.players[i];
  if (!d) return 'Edificio desconocido';
  if (!p.alive) return 'Has sido eliminado';
  const isl = islandAt(x, y);
  if (d.on === 'uranium') {
    if (!p.hero) return 'Necesitas entrenar un Héroe en el Cuartel';
    if (!URANIUM.some(u => dist(u, {x, y}) < 2)) return 'Debe ir sobre una grieta de Uranio';
  } else if (isl === 6) return 'En la isla central solo se permiten Minas de Uranio';
  else if (d.on === 'coast') {
    if (!ISLANDS.some((s, n) => n < 6 && (n === i || !G.players[n].alive) && Math.abs(Math.hypot(x - s.x, y - s.y) - s.r) < 2)) return 'El Puerto va en la orilla de tu isla';
  } else {
    if (isl < 0) return 'No se puede construir en el mar';
    if (isl !== i && G.players[isl].alive) return 'No puedes construir en islas ajenas';
    const n = NODES[isl];
    if (d.on) { if (dist(n[d.on], {x, y}) > 3) return 'Debe ir junto a: ' + {forest:'bosque', gold:'mena de oro', stone:'mena de piedra'}[d.on]; }
    else if ([n.forest, n.gold, n.stone].some(q => dist(q, {x, y}) < d.size / 2 + 1)) return 'Ocupa un recurso';
  }
  if (G.ents.some(e => e.k === 'b' && Math.max(Math.abs(e.x - x), Math.abs(e.y - y)) < (BUILDINGS[e.type].size + d.size) / 2 - 0.01)) return 'Espacio ocupado';
  if (!canPay(p, d.cost)) return 'Recursos insuficientes';
  return null;
}

function swap(a, b, give, want, get) { a[give] -= 100; b[give] += 100; b[want] -= get; a[want] += get; }
function wallLine(x, y, x2, y2) {
  let a = Math.round(x), b = Math.round(y); const c = Math.round(x2), d = Math.round(y2), out = [{x:a, y:b}];
  while ((a !== c || b !== d) && out.length < 40) { if (Math.abs(c - a) >= Math.abs(d - b)) a += Math.sign(c - a); else b += Math.sign(d - b); out.push({x:a, y:b}); }
  return out;
}
/* ---------- puentes ---------- */
function segDist(x, y, s) {
  const dx = s.x2 - s.x1, dy = s.y2 - s.y1, k = Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(x - s.x1 - dx * k, y - s.y1 - dy * k);
}
const onLand = (G, x, y) => islandAt(x, y) >= 0 || G.bridges.some(s => segDist(x, y, s) < 1);
/* Saltos desde la isla t a cada isla a través de puentes. */
function hops(G, t) {
  const d = {[t]:0}, q = [t];
  while (q.length) { const a = q.shift(); for (const s of G.bridges) { const b = s.a === a ? s.b : s.b === a ? s.a : -1; if (b >= 0 && d[b] === undefined) { d[b] = d[a] + 1; q.push(b); } } }
  return d;
}
const nearIsland = (x, y) => ISLANDS.reduce((m, s, n) => Math.hypot(x - s.x, y - s.y) - s.r < Math.hypot(x - ISLANDS[m].x, y - ISLANDS[m].y) - ISLANDS[m].r ? n : m, 0);
const adjacent = (a, b) => a !== b && dist(ISLANDS[a], ISLANDS[b]) - ISLANDS[a].r - ISLANDS[b].r <= 14;
function bridgePlan(G, i, x, y) {
  const b = nearIsland(x, y), net = Object.keys(hops(G, i)).map(Number);
  const a = net.filter(n => adjacent(n, b)).sort((m, n) => dist(ISLANDS[m], ISLANDS[b]) - dist(ISLANDS[n], ISLANDS[b]))[0];
  if (a === undefined) return null;
  const A = ISLANDS[a], B = ISLANDS[b], l = dist(A, B), ux = (B.x - A.x) / l, uy = (B.y - A.y) / l;
  return {a, b, owner:i, x1:A.x + ux * (A.r - 1), y1:A.y + uy * (A.r - 1), x2:B.x - ux * (B.r - 1), y2:B.y - uy * (B.r - 1)};
}
function bridgeError(G, i, x, y) {
  const b = nearIsland(x, y), p = G.players[i];
  if (!p.alive) return 'Has sido eliminado';
  if (hops(G, i)[b] !== undefined) return 'Ya tienes paso a esa isla: toca otra';
  if (b === 6 && G.t < TRUCE) return 'A la isla central solo se llega en barco hasta el minuto 10';
  if (!bridgePlan(G, i, x, y)) return 'Demasiado lejos: construye primero un puente a una isla vecina';
  if (!canPay(p, BRIDGE_COST)) return 'El puente cuesta 200 de madera y 100 de piedra';
  return null;
}
/* Siguiente punto para ir por tierra hasta (x,y), cruzando puentes. */
function route(G, u, x, y) {
  const goal = {x, y}, ti = islandAt(x, y);
  if (ti < 0 || !G.bridges.length) return goal;
  const ci = islandAt(u.x, u.y), d = hops(G, ti);
  if (ci === ti) return goal;
  if (ci < 0) {
    const s = G.bridges.find(s => segDist(u.x, u.y, s) < 1);
    if (!s || d[s.a] === undefined) return goal;
    return d[s.a] < d[s.b] ? {x:s.x1, y:s.y1} : {x:s.x2, y:s.y2};
  }
  for (const s of G.bridges) {
    const fwd = s.a === ci && d[s.b] === d[ci] - 1, back = s.b === ci && d[s.a] === d[ci] - 1;
    if (!fwd && !back) continue;
    const A = fwd ? {x:s.x1, y:s.y1} : {x:s.x2, y:s.y2}, B = fwd ? {x:s.x2, y:s.y2} : {x:s.x1, y:s.y1};
    return segDist(u.x, u.y, s) < 0.6 ? B : A;
  }
  return goal;
}

/* Órdenes de jugadores (también las que llegan por red): se validan aquí. */
function command(G, i, c) {
  const p = G.players[i];
  if (!p || !c) return;
  if (G.over) return;
  const mine = (c.ids || []).map(id => byId(G, id)).filter(e => e && e.owner === i);
  if (c.a === 'build' && c.type === 'muro' && Number.isFinite(c.x2)) {
    let n = 0, err = null;
    const builders = mine.filter(u => u.type === 'aldeano');
    for (const t of wallLine(c.x, c.y, c.x2, c.y2)) {
      const e = placeError(G, i, 'muro', t.x, t.y);
      if (e) { err = e; continue; }
      pay(p, BUILDINGS.muro.cost); const b = add(G, 'b', 'muro', i, t.x, t.y, false); b.alongX = Math.abs(c.x2 - c.x) >= Math.abs(c.y2 - c.y);
      if (!n++) for (const u of builders.length ? builders : G.ents.filter(u => u.owner === i && u.type === 'aldeano' && !u.order).slice(0, 3)) u.order = {a:'build', target:b.id};
    }
    if (err) say(G, i, n ? 'Muro incompleto: ' + err : err);
  } else if (c.a === 'build') {
    const x = Math.round(c.x), y = Math.round(c.y);
    const err = placeError(G, i, c.type, x, y);
    if (err) return say(G, i, err);
    pay(p, BUILDINGS[c.type].cost);
    const b = add(G, 'b', c.type, i, x, y, false);
    let builders = mine.filter(u => u.type === 'aldeano');
    if (!builders.length) builders = G.ents.filter(u => u.owner === i && u.type === 'aldeano' && !u.order).slice(0, 2);
    // Las minas de uranio se levantan solas: los aldeanos no cruzan el mar sin barco.
    for (const u of builders) u.order = {a:'build', target:b.id};
  } else if (c.a === 'train') {
    const b = mine[0];
    if (!b || b.k !== 'b' || b.prog < 1 || !trainsFor(b.type, p.emp).includes(c.type)) return;
    const d = UNITS[c.type], isl = islandAt(b.x, b.y), bonus = isl >= 0 && isl < 6 && isl !== i;
    const pp = pop(G, i);
    if (c.type !== 'barco' && !bonus && pp.used >= pp.cap) return say(G, i, 'Población al máximo: construye Casas');
    if (!canPay(p, d.cost)) return say(G, i, 'Recursos insuficientes');
    if (b.queue.length >= 5) return;
    pay(p, d.cost);
    b.queue.push({type:c.type, left:d.time / 1.1, total:d.time / 1.1, bonus: bonus && c.type !== 'barco'});
  } else if (c.a === 'upgrade') {
    const b = mine[0], k = c.kind;
    if (!b || b.type !== 'herreria' || b.prog < 1 || !UPGRADES.hasOwnProperty(k)) return;
    const lvl = p[k] + 1;
    if (lvl > 3) return say(G, i, 'Esa mejora ya está al máximo');
    if (G.ents.some(e => e.owner === i && e.queue && e.queue.some(q => q.type === 'up_' + k))) return say(G, i, 'Ya se está investigando');
    if (!canPay(p, upgradeCost(lvl))) return say(G, i, 'Recursos insuficientes');
    pay(p, upgradeCost(lvl)); b.queue.push({type:'up_' + k, left:20, total:20});
  } else if (c.a === 'summon') {
    const b = mine[0];
    if (!b || b.type !== 'portal' || b.prog < 1) return;
    if (p.uranium < 100) return say(G, i, 'Necesitas 100 de Uranio');
    if (G.ents.some(e => e.owner === i && e.type === 'dios') || b.queue.length) return say(G, i, 'Solo un Super Dios por jugador');
    p.uranium -= 100; b.queue.push({type:'dios', left:60, total:60});
    say(G, -1, p.name + ' está invocando a ' + EMPIRES[p.emp].god);
  } else if (c.a === 'accept') {
    const o = G.offers.find(o => o.id === c.offer && o.to === i);
    if (!o || G.t >= TRUCE) return;
    const from = G.players[o.from];
    if (from[o.give] < 100) return say(G, i, 'Ya no tiene esos recursos');
    if (p[o.want] < o.get) return say(G, i, 'Te faltan ' + Math.ceil(o.get - p[o.want]) + ' de ' + RES_ES[o.want]);
    swap(from, p, o.give, o.want, o.get); G.offers = G.offers.filter(q => q !== o);
    say(G, from.i, p.name + ' acepta tu cambio'); say(G, i, 'Cambio hecho');
  } else if (c.a === 'trade') {
    if (G.t >= TRUCE) return say(G, i, 'El comercio terminó en el minuto 10');
        if (!G.ents.some(e => e.owner === i && e.type === 'mercado' && e.prog >= 1)) return say(G, i, 'Necesitas un Mercado');
    const {give, want} = c;
    if (!VALUE.hasOwnProperty(give) || !VALUE.hasOwnProperty(want) || give === want) return;
    if (p[give] < 100) return say(G, i, 'Necesitas 100 de ' + RES_ES[give]);
    const get = exchangeGet(give, want);
    if (c.to === undefined) { p[give] -= 100; p[want] += get; return say(G, i, 'Mercado: 100 de ' + RES_ES[give] + ' por ' + get + ' de ' + RES_ES[want]); }
    const to = G.players[c.to];
    if (!to || to === p || !to.alive) return;
    if (to.ai) {
      if (to[want] < get + 100) return say(G, i, to.name + ' rechaza el cambio');
      swap(p, to, give, want, get); return say(G, i, to.name + ' acepta: recibes ' + get + ' de ' + RES_ES[want]);
    }
    G.offers = G.offers.filter(o => !(o.from === i && o.to === to.i));
    G.offers.push({id:G.nextId++, from:i, to:to.i, give, want, get, t:G.t});
    say(G, to.i, p.name + ' ofrece 100 de ' + RES_ES[give] + ' por ' + get + ' de ' + RES_ES[want] + ' (mira COMERCIAR)');
  } else if (c.a === 'bridge') {
    const x = Number(c.x), y = Number(c.y), err = bridgeError(G, i, x, y);
    if (err) return say(G, i, err);
    pay(p, BRIDGE_COST); const br = bridgePlan(G, i, x, y);
    G.bridges.push(br); say(G, i, 'Puente construido');
  } else if (c.a === 'rally') {
    for (const b of mine) if (b.k === 'b') b.rally = {x:Number(c.x), y:Number(c.y)};
  } else if (c.a === 'auto') {
    for (const u of mine) if (u.k === 'u' && u.type !== 'aldeano' && u.type !== 'barco') u.order = {a:'auto'};
  } else if (c.a === 'demolish') {
    for (const b of mine) if (b.k === 'b' && b.type !== 'ayuntamiento') b.hp = 0;
  } else if (c.a === 'unload') {
    for (const s of mine) if (s.cargo) unload(G, s);
  } else {
    mine.filter(e => e.k === 'u').forEach((u, n) => {
      const off = {x:(n % 5) * 0.7 - 1.4, y: Math.floor(n / 5) * 0.7};
      let to = {x: Number(c.x) + off.x, y: Number(c.y) + off.y};
      if (u.type === 'barco') { const n = islandAt(to.x, to.y); if (n >= 0) to = shore(n, to, 1.2); }
      if (c.a === 'stop') u.order = null;
      else if (c.a === 'hold') u.order = {a:'hold'};
      else if (c.a === 'move') u.order = {a:'move', ...to};
      else if (c.a === 'attackmove') u.order = {a:'attackmove', ...to};
      else if (c.a === 'patrol') u.order = {a:'patrol', ...to, bx:u.x, by:u.y};
      else if (c.a === 'attack') u.order = {a:'attack', target:c.target};
      else if (c.a === 'repair') { if (u.type === 'aldeano') u.order = {a:'build', target:c.target}; }
      else if (c.a === 'board') u.order = {a:'board', target:c.target};
    });
  }
}
function unload(G, s) {
  const isl = ISLANDS.findIndex(q => Math.hypot(s.x - q.x, s.y - q.y) < q.r + 3);
  if (isl < 0) return say(G, s.owner, 'Acerca el barco a una orilla');
  const q = ISLANDS[isl], a = Math.atan2(s.y - q.y, s.x - q.x);
  s.cargo.forEach((u, n) => {
    u.x = q.x + Math.cos(a) * (q.r - 1.5 - Math.floor(n / 6) * 0.6) + (n % 6 - 3) * 0.3 * -Math.sin(a);
    u.y = q.y + Math.sin(a) * (q.r - 1.5 - Math.floor(n / 6) * 0.6) + (n % 6 - 3) * 0.3 * Math.cos(a);
    u.order = null; u.boarded = false; G.ents.push(u);
  });
  s.cargo = [];
}

function hostile(G, a, b) {
  if (a.owner === b.owner) return false;
  if (a.owner < 0 || b.owner < 0) return !(islandAt(b.x, b.y) === 6 && G.t < TRUCE);
  // Cooperativo durante la tregua; después, todos contra todos.
  return G.t >= TRUCE;
}
/* Dirección 0..7 = N,NE,E,SE,S,SW,W,NW en pantalla isométrica. */
function dirOf(dx, dy) {
  const sx = dx - dy, sy = (dx + dy) / 2;
  return (Math.round(Math.atan2(sx, -sy) / (Math.PI / 4)) + 8) % 8;
}
/* Punto de la orilla de la isla n en dirección a q (off > 0: en el agua). */
function shore(n, q, off) { const s = ISLANDS[n], a = Math.atan2(q.y - s.y, q.x - s.x); return {x:s.x + Math.cos(a) * (s.r + off), y:s.y + Math.sin(a) * (s.r + off)}; }
/* Navegación: rodea las islas que se interponen. */
function sail(G, u, x, y, dt) {
  let dx = x - u.x, dy = y - u.y; const l = Math.hypot(dx, dy);
  if (l < 0.3) return true;
  dx /= l; dy /= l;
  const s = Math.min(l, UNITS.barco.speed * dt);
  for (const q of ISLANDS) {
    const rx = u.x - q.x, ry = u.y - q.y, d = Math.hypot(rx, ry) || 1;
    if (Math.hypot(u.x + dx * s - q.x, u.y + dy * s - q.y) < q.r + 0.8) {
      let tx = -ry / d, ty = rx / d; if (tx * dx + ty * dy < 0) { tx = -tx; ty = -ty; }
      const out = d < q.r + 0.9 ? 0.4 : 0; dx = tx + rx / d * out; dy = ty + ry / d * out; break;
    }
  }
  u.dir = dirOf(dx, dy); u.anim = 'walk'; u.x += dx * s; u.y += dy * s;
  return false;
}
function stepTo(G, u, x, y, dt) {
  const d = UNITS[u.type];
  if (Math.hypot(x - u.x, y - u.y) < 0.15) return true;
  const w = u.owner >= 0 ? route(G, u, x, y) : {x, y}, dx = w.x - u.x, dy = w.y - u.y, l = Math.hypot(dx, dy) || 1;
  const s = Math.min(l, d.speed * dt), nx = u.x + dx / l * s, ny = u.y + dy / l * s;
  u.dir = dirOf(dx, dy); u.anim = 'walk';
  const land = onLand(G, nx, ny);
  if (u.owner >= 0 && !land) { u.anim = 'idle'; return true; }
  {
    const wall = G.ents.find(e => e.k === 'b' && hostile(G, u, e) && (e.type === 'muro' || e.type === 'puerta') && Math.abs(e.x - nx) < 0.7 && Math.abs(e.y - ny) < 0.7);
    if (wall) { u.block = wall.id; return false; }
  }
  u.x = nx; u.y = ny;
  return false;
}
function reach(a, t) { return t.k === 'b' ? BUILDINGS[t.type].size / 2 : 0; }
function hit(G, a, t, dmg) {
  if (a.k === 'u' && UNITS[a.type].vsBig && UNITS[t.type] && (UNITS[t.type].big || t.type === 'caballero')) dmg *= UNITS[a.type].vsBig;
  if (a.k === 'u' && a.owner >= 0) dmg *= 1 + UPGRADES.atk.effect * G.players[a.owner].atk;
  if (t.k === 'u' && t.owner >= 0) dmg *= 1 - UPGRADES.def.effect * G.players[t.owner].def;
  t.hp -= dmg; t.hurt = G.t; t.by = a.owner;
}
function strike(G, u, t, dt) {
  const d = UNITS[u.type], gap = dist(u, t) - reach(u, t);
  const far = d.ranged && gap > 1.6, range = far ? d.ranged : d.range;
  if (gap > range) return false;
  u.dir = dirOf(t.x - u.x, t.y - u.y);
  const shoot = far || range > 2;
  u.anim = shoot ? 'shoot' : 'melee';
  if (u.cd <= 0) {
    u.cd = d.cd; hit(G, u, t, far ? d.dmg * 0.7 : d.dmg);
    if (shoot) G.shots.push({x:u.x, y:u.y, tx:t.x, ty:t.y, t:G.t});
  }
  return true;
}
function nearest(G, u, r, filter) {
  let best = null, bd = r;
  for (const e of G.ents) {
    if (e === u || !(e.hp > 0) || !hostile(G, u, e) || (filter && !filter(e))) continue;
    const q = dist(u, e) - reach(u, e);
    if (q < bd) { bd = q; best = e; }
  }
  return best;
}

/* Sacerdote: cura a los suyos (y a los aliados durante la tregua); no ataca. */
function thinkPriest(G, u, dt) {
  const d = UNITS.sacerdote, o = u.order, ally = e => e !== u && e.k === 'u' && e.owner >= 0 && e.type !== 'barco' && (e.owner === u.owner || !G.war) && islandAt(e.x, e.y) === islandAt(u.x, u.y);
  if (o && (o.a === 'move' || o.a === 'attackmove' || o.a === 'patrol')) { if (stepTo(G, u, o.x, o.y, dt)) u.order = null; return; }
  if (o && o.a === 'board') { const s = byId(G, o.target); if (s && s.cargo && s.cargo.length < 30) { if (dist(u, s) < 3.5) { u.order = null; u.boarded = true; s.cargo.push(u); } else { const n = islandAt(u.x, u.y), to = n >= 0 ? shore(n, s, -0.3) : s; stepTo(G, u, to.x, to.y, dt); } return; } u.order = null; }
  let best = null, bd = o && o.a === 'auto' ? 200 : 8;
  for (const e of G.ents) if (ally(e) && e.hp < e.max && dist(u, e) < bd) { bd = dist(u, e); best = e; }
  if (best) {
    if (bd > d.range) { if (!(o && o.a === 'hold')) stepTo(G, u, best.x, best.y, dt); return; }
    u.anim = 'heal'; u.dir = dirOf(best.x - u.x, best.y - u.y); best.hp = Math.min(best.max, best.hp + d.heal * dt); best.healed = G.t;
  } else if (o && o.a === 'auto') {
    const f = G.ents.find(e => ally(e) && e.owner === u.owner && e.type !== 'aldeano' && e.type !== 'sacerdote');
    if (f && dist(u, f) > 2.5) stepTo(G, u, f.x, f.y, dt);
  }
}
function thinkUnit(G, u, dt) {
  const d = UNITS[u.type], o = u.order;
  u.anim = 'idle'; u.cd -= dt;
  if (u.owner < 0) {
    let t = (u.block && byId(G, u.block)) || nearest(G, u, 6);
    if (!t) { u.block = 0; t = nearest(G, u, 200, e => islandAt(e.x, e.y) === u.home); }
    if (!t) t = nearest(G, u, 200, e => e.k === 'b' && e.type === 'ayuntamiento');
    if (t && !strike(G, u, t, dt)) stepTo(G, u, t.x, t.y, dt);
    return;
  }
  if (d.heal) return thinkPriest(G, u, dt);
  if (d.naval) { if (o && o.a !== 'hold' && sail(G, u, o.x, o.y, dt)) u.order = null; return; }
  if (!o || o.a === 'hold' || o.a === 'attackmove' || o.a === 'patrol') {
    const t = u.type === 'aldeano' ? nearest(G, u, 1.5) : nearest(G, u, o && o.a === 'hold' ? (d.ranged || d.range) + 0.5 : Math.max(4.5, d.ranged || d.range));
    if (t) { if (!strike(G, u, t, dt) && !(o && o.a === 'hold')) stepTo(G, u, t.x, t.y, dt); return; }
  }
  if (!o) {
    if (u.type === 'aldeano') {
      const b = G.ents.find(e => e.k === 'b' && e.owner === u.owner && (e.prog < 1 || e.hp < e.max) && islandAt(e.x, e.y) === islandAt(u.x, u.y));
      if (b) u.order = {a:'build', target:b.id};
    }
    return;
  }
  if (o.a === 'auto') {
    const net = hops(G, Math.max(0, islandAt(u.x, u.y)));
    const t = nearest(G, u, 200, e => net[islandAt(e.x, e.y)] !== undefined);
    if (t && !strike(G, u, t, dt)) stepTo(G, u, t.x, t.y, dt);
    return;
  }
  if (o.a === 'move' || o.a === 'attackmove') { if (stepTo(G, u, o.x, o.y, dt)) u.order = null; }
  else if (o.a === 'patrol') { if (stepTo(G, u, o.x, o.y, dt)) u.order = {a:'patrol', x:o.bx, y:o.by, bx:o.x, by:o.y}; }
  else if (o.a === 'attack') {
    const t = byId(G, o.target);
    if (!t || !hostile(G, u, t)) u.order = null; else if (!strike(G, u, t, dt)) stepTo(G, u, t.x, t.y, dt);
  } else if (o.a === 'build') {
    const b = byId(G, o.target);
    if (!b || b.owner !== u.owner || (b.prog >= 1 && b.hp >= b.max)) { u.order = null; return; }
    if (dist(u, b) > BUILDINGS[b.type].size / 2 + 0.8) { if (stepTo(G, u, b.x, b.y, dt)) u.order = null; return; }
    u.anim = 'work'; u.dir = dirOf(b.x - u.x, b.y - u.y);
    const def = BUILDINGS[b.type];
    if (b.prog < 1) b.prog = Math.min(1, b.prog + dt / def.time);
    b.hp = Math.min(b.max, b.hp + b.max * dt / def.time);
  } else if (o.a === 'board') {
    const s = byId(G, o.target);
    if (!s || !s.cargo || s.owner !== u.owner || s.cargo.length >= 30) { u.order = null; return; }
    if (dist(u, s) < 3.5) { u.order = null; u.boarded = true; s.cargo.push(u); }
    else {
      const n = islandAt(u.x, u.y), to = n >= 0 ? shore(n, s, -0.3) : s;
      if (stepTo(G, u, to.x, to.y, dt)) u.anim = 'idle';
    }
  }
}

function thinkBuilding(G, b, dt) {
  const d = BUILDINGS[b.type], p = G.players[b.owner];
  if (d.on === 'uranium' && b.prog < 1) { b.prog = Math.min(1, b.prog + dt / d.time); b.hp = Math.min(b.max, b.hp + b.max * dt / d.time); }
  if (b.prog < 1) return;
  if (b.born < 0) b.born = G.t;
  const tier = 1 + Math.min(2, Math.floor((G.t - b.born) / TIER_TIME));
  if (tier > b.tier) { const max = d.hp * TIER_MUL[tier - 1]; b.hp += max - b.max; b.max = max; b.tier = tier; say(G, b.owner, d.name + ' sube a nivel ' + tier); }
  const mul = TIER_MUL[b.tier - 1];
  if (d.res) p[d.res] = Math.min(d.res === 'uranium' ? 100 : 99999, p[d.res] + d.rate * mul * dt);
  if (d.range) {
    b.cd -= dt;
    if (b.cd <= 0) {
      const ts = G.ents.filter(e => e.k === 'u' && e.hp > 0 && hostile(G, b, e) && dist(b, e) < d.range).sort((a, c) => dist(b, a) - dist(b, c)).slice(0, d.targets);
      if (ts.length) {
        b.cd = d.cd;
        for (const t of ts) { hit(G, b, t, d.dmg * mul); G.shots.push({x:b.x, y:b.y, tx:t.x, ty:t.y, t:G.t, h:d.h, big:!!d.area}); }
      }
    }
  }
  const q = b.queue[0];
  if (q) {
    q.left -= dt * TIER_SPEED[b.tier - 1];
    if (q.left <= 0) {
      b.queue.shift();
      if (q.type.startsWith('up_')) { const k = q.type.slice(3); p[k]++; say(G, b.owner, UPGRADES[k].name + ' nivel ' + p[k]); return; }
      const s = ISLANDS[Math.max(0, islandAt(b.x, b.y))];
      let x = b.x, y = b.y + d.size / 2 + 0.6;
      if (q.type === 'barco') { const i = ISLANDS.reduce((m, c, n) => dist(c, b) < dist(ISLANDS[m], b) ? n : m, 0), c = ISLANDS[i], a = Math.atan2(b.y - c.y, b.x - c.x); x = c.x + Math.cos(a) * (c.r + 1.5); y = c.y + Math.sin(a) * (c.r + 1.5); }
      else if (islandAt(x, y) < 0) { x = (b.x + s.x) / 2; y = (b.y + s.y) / 2; }
      const u = add(G, 'u', q.type, b.owner, x, y);
      if (q.bonus) u.bonus = true;
      if (q.type === 'heroe') p.hero = true;
      if (b.rally) { const n = islandAt(b.rally.x, b.rally.y), to = q.type === 'barco' && n >= 0 ? shore(n, b.rally, 1.2) : b.rally; u.order = {a:q.type === 'aldeano' || q.type === 'barco' ? 'move' : 'attackmove', x:to.x, y:to.y}; }
    }
  }
}

function spawnWave(G) {
  G.wave++;
  const n = G.wave, mult = 1 + (n - 1) * 0.08;
  say(G, -1, '¡Oleada ' + n + '!');
  const spawn = (type, isl, k) => {
    const s = ISLANDS[isl], a = rand(G) * Math.PI * 2;
    const e = add(G, 'u', type, -1, s.x + Math.cos(a) * (s.r - 0.5), s.y + Math.sin(a) * (s.r - 0.5));
    e.hp = e.max = Math.round(e.max * k); e.home = isl;
  };
  G.players.forEach(p => {
    if (!p.alive) return;
    for (let k = 0; k < Math.min(8, 1 + n); k++) spawn(n >= 3 && k === 0 ? 'golem' : n >= 2 && k % 4 === 3 ? 'cultista' : 'sombra', p.i, mult);
    if (n === 4) spawn('jefe', p.i, 0.5);
  });
}

/* IA compañera. Fácil: economía. Normal: ataca en guerra. Experto: ejército temprano e invasiones continuas. */
const AI = {
  facil:  {villagers:6, army:8,  queue:1, farms:3, heroAt:420, prepare:840, board:8, income:0},
  normal: {villagers:5, army:24, queue:2, farms:3, heroAt:200, prepare:420, board:6, income:0},
  experto:{villagers:8, army:40, queue:4, farms:4, heroAt:90,  prepare:240, board:4, income:1.5}
};
function thinkAI(G, p) {
  const i = p.i, mine = G.ents.filter(e => e.owner === i), has = t => mine.filter(e => e.type === t).length;
  const s = ISLANDS[i], n = NODES[i], cfg = AI[G.diff];
  p.wood += cfg.income * 2; p.stone += cfg.income; p.gold += cfg.income * 2; p.food += cfg.income * 2; // cada 2 s
  const tryBuild = (type, x, y) => {
    for (let r = 0; r < 4; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++)
      if (!placeError(G, i, type, x + dx, y + dy)) { command(G, i, {a:'build', type, x:x + dx, y:y + dy}); return true; }
    return false;
  };
  const house = () => { for (let k = 0; k < 16; k++) if (tryBuild('casa', Math.round(s.x + Math.cos(k * 0.9) * (6 + k % 3 * 2.5)), Math.round(s.y + Math.sin(k * 0.9) * (6 + k % 3 * 2.5)))) return; };
  const pp = pop(G, i), bar = mine.find(e => e.type === 'cuartel' && e.prog >= 1), th = mine.find(e => e.type === 'ayuntamiento');
  const army = mine.filter(e => e.k === 'u' && e.type !== 'aldeano' && e.type !== 'barco').length;
  if (!has('aserradero')) tryBuild('aserradero', n.forest.x, n.forest.y);
  else if (!has('minaoro')) tryBuild('minaoro', n.gold.x, n.gold.y);
  else if (!has('minapiedra')) tryBuild('minapiedra', n.stone.x, n.stone.y);
  else if (!has('granja')) tryBuild('granja', s.x - 5, s.y + 2);
  else if (!has('cuartel')) tryBuild('cuartel', s.x + 5, s.y - 1);
  else if (has('granja') < cfg.farms) tryBuild('granja', s.x - 5 + has('granja') * 3, s.y + 6);
  else if (pp.used >= pp.cap - 2 && pp.cap < MAX_POP && army < cfg.army) house();
  else if (!has('herreria') && G.diff !== 'facil') tryBuild('herreria', s.x + 1, s.y - 7);
  else if (!has('templo') && G.diff === 'experto') tryBuild('templo', s.x - 6, s.y - 6);
  const forge = mine.find(e => e.type === 'herreria' && e.prog >= 1), temple = mine.find(e => e.type === 'templo' && e.prog >= 1);
  if (forge && !forge.queue.length && army >= 4) { const k = p.atk <= p.def ? 'atk' : 'def'; if (p[k] < 3 && canPay(p, upgradeCost(p[k] + 1))) command(G, i, {a:'upgrade', kind:k, ids:[forge.id]}); }
  if (temple && !temple.queue.length && has('sacerdote') < 2 && army >= 6 && pp.used < pp.cap) command(G, i, {a:'train', type:'sacerdote', ids:[temple.id]});
  if (th && !th.queue.length && has('aldeano') < cfg.villagers && pp.used < pp.cap) command(G, i, {a:'train', type:'aldeano', ids:[th.id]});
  if (bar && pp.used < pp.cap && bar.queue.length < cfg.queue && army < cfg.army && canPay(p, [40,0,50,80]))
    command(G, i, {a:'train', type:!has('heroe') && G.t > cfg.heroAt ? 'heroe' : ['espada','arquero','piquero','caballero','esp' + p.emp][Math.floor(rand(G) * 5)], ids:[bar.id]});
  if (G.t > cfg.prepare) invade(G, p, mine, cfg.board);
}

/* IA: Puerto, barco, embarcar, cruzar y arrasar. */
function invade(G, p, mine, board) {
  const i = p.i, home = ISLANDS[i], c = NODES[i].coast;
  const port = mine.find(e => e.type === 'puerto');
  const army = mine.filter(e => e.k === 'u' && e.type !== 'aldeano' && e.type !== 'barco');
  // Tropas ya desembarcadas: atacar lo más cercano de esa isla.
  if (G.war) for (const u of army) {
    const n = islandAt(u.x, u.y);
    if (n === i || (u.order && u.order.a === 'attack')) continue;
    const t = nearest(G, u, 60, e => islandAt(e.x, e.y) === n);
    if (t) u.order = {a:'attack', target:t.id};
  }
  if (!port) {
    for (let r = 0; r < 4; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++)
      if (!placeError(G, i, 'puerto', c.x + dx, c.y + dy)) return command(G, i, {a:'build', type:'puerto', x:c.x + dx, y:c.y + dy});
    return;
  }
  const ship = mine.find(e => e.type === 'barco');
  if (!ship) { if (port.prog >= 1 && !port.queue.length) command(G, i, {a:'train', type:'barco', ids:[port.id]}); return; }
  if (!G.war) return;
  const dock = shore(i, port, 1.2), foes = G.players.filter(q => q.alive && q.i !== i);
  if (!foes.length) return;
  const foe = foes.sort((a, b) => dist(ISLANDS[a.i], home) - dist(ISLANDS[b.i], home))[0];
  const ready = army.filter(u => islandAt(u.x, u.y) === i);
  if (ship.cargo.length && (ship.cargo.length >= board + 2 || !ready.length || ship.sailing)) {
    ship.sailing = true;
    const to = shore(foe.i, ship, 1.2);
    if (dist(ship, to) < 1.5) { unload(G, ship); ship.sailing = false; ship.order = null; }
    else ship.order = {a:'move', x:to.x, y:to.y};
  } else if (dist(ship, dock) > 1.5) ship.order = {a:'move', x:dock.x, y:dock.y};
  else if (ready.length >= board || ship.cargo.length) for (const u of ready) u.order = {a:'board', target:ship.id};
}

function tick(G, dt) {
  if (G.over) return;
  G.t += dt; G.waveT -= dt;
  if (!G.war && G.t >= TRUCE) {
    G.war = true; G.ents = G.ents.filter(e => e.owner >= 0);
    say(G, -1, '¡GUERRA! Fin de la tregua, las oleadas y el comercio. Solo puede quedar uno');
  }
  if (!G.war && G.waveT <= 0) { spawnWave(G); G.waveT = WAVE_EVERY; }
  G.aiT = (G.aiT || 0) - dt;
  if (G.aiT <= 0) { G.aiT = 2; for (const p of G.players) if (p.ai && p.alive) thinkAI(G, p); }
  for (const e of G.ents.slice()) {
    if (e.hp <= 0 || e.boarded && !G.ents.includes(e)) continue;
    if (e.k === 'u') { e.boarded = false; thinkUnit(G, e, dt); } else thinkBuilding(G, e, dt);
  }
  for (const e of G.ents) if (e.hp <= 0 && e.owner < 0 && e.by >= 0) { G.players[e.by].gold += UNITS[e.type].bounty; e.by = -1; }
  G.ents = G.ents.filter(e => e.hp > 0 && !e.boarded);
  G.shots = G.shots.filter(s => G.t - s.t < 0.3);
  G.offers = G.offers.filter(o => G.t - o.t < 40 && G.t < TRUCE);
  for (const p of G.players) {
    if (p.alive && !G.ents.some(e => e.owner === p.i && (e.type === 'ayuntamiento' || e.type === 'aldeano'))) {
      p.alive = false; G.ents = G.ents.filter(e => e.owner !== p.i); say(G, -1, p.name + ' ha sido eliminado. Su isla queda libre.');
    }
  }
  const alive = G.players.filter(p => p.alive);
  if (alive.length <= 1 || alive.every(p => p.ai)) {
    G.over = true; G.winner = alive.length === 1 ? alive[0].i : -1;
    say(G, -1, alive.length === 1 ? '¡' + alive[0].name + ' es el último en pie!' : 'Fin de la partida');
  }
}

const api = {SIZE, EMPIRES, BUILDINGS, UNITS, UPGRADES, upgradeCost, trainsFor, ISLANDS, NODES, URANIUM, TRUCE, PCOLORS, MAX_POP, BRIDGE_COST, exchangeGet, wallLine, bridgePlan, bridgeError, onLand, createGame, command, tick, placeError, pop, islandAt, dirOf, add, byId};
if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
