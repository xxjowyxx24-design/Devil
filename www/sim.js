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
const BUILDINGS = {
 ayuntamiento:{name:'Ayuntamiento', cost:[300,200,0], hp:2000, size:4, h:52, time:40},
 casa:        {name:'Casa',         cost:[50,0,0],    hp:300,  size:2, h:24, time:10, pop:5},
 cuartel:     {name:'Cuartel',      cost:[150,50,0],  hp:900,  size:3, h:30, time:20},
 muro:        {name:'Muro',         cost:[0,10,0],    hp:600,  size:1, h:20, time:3},
 puerta:      {name:'Puerta',       cost:[20,20,0],   hp:600,  size:1, h:24, time:5},
 torreon:     {name:'Torreón',      cost:[20,60,0],   hp:900,  size:2, h:44, time:12, range:6, dmg:8,  cd:1.2, targets:1},
 flechas:     {name:'Torre de Flechas', cost:[80,60,0],  hp:600, size:2, h:52, time:15, range:8,  dmg:12, cd:0.8, targets:1},
 canones:     {name:'Torre de Cañones', cost:[100,150,60],hp:800,size:2, h:44, time:25, range:7,  dmg:35, cd:2.2, targets:3, area:true},
 megatorre:   {name:'MegaTorre',    cost:[250,300,200],hp:1400,size:3, h:74, time:40, range:9,  dmg:14, cd:0.4, targets:3},
 mercado:     {name:'Mercado',      cost:[120,0,0],   hp:500,  size:3, h:22, time:15},
 aserradero:  {name:'Aserradero',   cost:[60,0,0],    hp:400,  size:2, h:22, time:10, res:'wood', rate:7, on:'forest'},
 minaoro:     {name:'Mina de Oro',  cost:[100,0,0],   hp:400,  size:2, h:24, time:12, res:'gold', rate:5, on:'gold'},
 minapiedra:  {name:'Mina de Piedra',cost:[80,0,0],   hp:400,  size:2, h:24, time:12, res:'stone',rate:5, on:'stone'},
 minauranio:  {name:'Mina de Uranio',cost:[200,200,100],hp:1000,size:2,h:28, time:30, res:'uranium',rate:10/60, on:'uranium'},
 puerto:      {name:'Puerto',       cost:[120,0,0],   hp:700,  size:3, h:12, time:15, on:'coast'},
 portal:      {name:'Portal de Invocación', cost:[200,300,200], hp:1200, size:3, h:60, time:30}
};
const UNITS = {
 aldeano:  {name:'Aldeano',   cost:[0,0,50],  hp:60,   dmg:4,   range:0.9, cd:1.2, speed:2.4, time:8},
 arquero:  {name:'Arquero',   cost:[40,0,30], hp:70,   dmg:10,  range:5.5, cd:1.3, speed:2.4, time:10},
 espada:   {name:'Espada y Escudo', cost:[20,0,50], hp:140, dmg:14, range:0.9, cd:1.1, speed:2.3, time:10},
 piquero:  {name:'Piquero',   cost:[50,0,20], hp:110,  dmg:12,  range:1.4, cd:1.3, speed:2.2, time:10, vsBig:2.5},
 caballero:{name:'Caballero', cost:[60,0,90], hp:200,  dmg:18,  range:0.9, ranged:4.5, cd:1.2, speed:3.8, time:16},
 barco:    {name:'Barco de Transporte', cost:[150,0,0], hp:500, dmg:0, range:0, cd:1, speed:4, time:15, naval:true, cap:30},
 dios:     {name:'Super Dios', cost:[0,0,0],  hp:8000, dmg:200, range:1.8, cd:1.5, speed:2, time:60, big:true},
 sombra:   {name:'Saqueador de las Sombras', hp:50,  dmg:8,  range:0.9, cd:0.9, speed:3.2, bounty:4},
 golem:    {name:'Golem de Piedra', hp:320, dmg:24, range:1.1, cd:1.8, speed:1.3, big:true, bounty:15},
 cultista: {name:'Cultista Oscuro', hp:70,  dmg:12, range:5,   cd:1.6, speed:1.9, bounty:8},
 jefe:     {name:'Jefe de Asedio',  hp:1800,dmg:70, range:1.6, cd:2.0, speed:1.2, big:true, bounty:120}
};
const TRAINS = {ayuntamiento:['aldeano'], cuartel:['arquero','espada','piquero','caballero'], puerto:['barco']};
const FIRST_WAVE = 120, WAVE_EVERY = 75, TRUCE = 600, GOAL = 600;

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
  const G = {t:0, nextId:1, wave:0, waveT:FIRST_WAVE, endless:false, victory:false, players:[], ents:[], shots:[], msgs:[], over:false, rnd: opts.seed || 12345};
  for (let i = 0; i < 6; i++) {
    const p = opts.players[i] || {name:'IA ' + EMPIRES[i].name, ai:true};
    G.players.push({i, name:p.name, ai:!!p.ai, wood:420, stone:350, gold:500, uranium:0, alive:true, hero:false});
    const s = ISLANDS[i];
    add(G, 'b', 'ayuntamiento', i, s.x, s.y, true);
    for (let k = 0; k < 4; k++) add(G, 'u', 'aldeano', i, s.x - 2 + k, s.y + 4, true);
  }
  return G;
}
function rand(G) { G.rnd = (G.rnd * 16807) % 2147483647; return G.rnd / 2147483647; }
function add(G, k, type, owner, x, y, done) {
  const d = k === 'b' ? BUILDINGS[type] : UNITS[type];
  const e = {id:G.nextId++, k, type, owner, x, y, hp:d.hp, max:d.hp, cd:0};
  if (k === 'b') { e.prog = done ? 1 : 0; e.queue = []; if (!done) e.hp = d.hp * 0.1; }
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
    if (e.k === 'b') { if (e.prog >= 1) cap += BUILDINGS[e.type].pop || 0; for (const q of e.queue) if (q.bonus) bonus++; else if (q.type !== 'barco' && q.type !== 'dios') used++; }
    else {
      const all = e.cargo ? e.cargo : [e];
      for (const u of all) if (u.type !== 'barco' && u.type !== 'dios') { if (u.bonus) bonus++; else used++; }
    }
  }
  return {used, cap: Math.min(30, cap), bonus};
}
const canPay = (p, c) => p.wood >= c[0] && p.stone >= c[1] && p.gold >= c[2];
const pay = (p, c) => { p.wood -= c[0]; p.stone -= c[1]; p.gold -= c[2]; };

/* Devuelve null si se puede construir, o el motivo en español. */
function placeError(G, i, type, x, y) {
  const d = BUILDINGS[type], p = G.players[i];
  if (!d) return 'Edificio desconocido';
  if (!p.alive) return 'Has sido eliminado';
  const isl = islandAt(x, y);
  if (d.on === 'uranium') {
    if (!p.hero) return 'Requiere la mejora de Héroe (Ayuntamiento)';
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

/* Órdenes de jugadores (también las que llegan por red): se validan aquí. */
function command(G, i, c) {
  const p = G.players[i];
  if (!p || !c) return;
  if (c.a === 'endless') { if (G.victory) { G.victory = false; G.over = false; G.endless = true; G.waveT = 20; } return; }
  if (G.over) return;
  const mine = (c.ids || []).map(id => byId(G, id)).filter(e => e && e.owner === i);
  if (c.a === 'build') {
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
    if (!b || b.k !== 'b' || b.prog < 1 || !(TRAINS[b.type] || []).includes(c.type)) return;
    const d = UNITS[c.type], isl = islandAt(b.x, b.y), bonus = isl >= 0 && isl < 6 && isl !== i;
    const pp = pop(G, i);
    if (c.type !== 'barco' && !bonus && pp.used >= pp.cap) return say(G, i, 'Población al máximo: construye Casas');
    if (!canPay(p, d.cost)) return say(G, i, 'Recursos insuficientes');
    if (b.queue.length >= 5) return;
    pay(p, d.cost);
    b.queue.push({type:c.type, left:d.time, total:d.time, bonus: bonus && c.type !== 'barco'});
  } else if (c.a === 'hero') {
    if (p.hero) return;
    if (!canPay(p, [0,0,300])) return say(G, i, 'La mejora de Héroe cuesta 300 de oro');
    p.gold -= 300; p.hero = true; say(G, i, 'Mejora de Héroe completada');
  } else if (c.a === 'summon') {
    const b = mine[0];
    if (!b || b.type !== 'portal' || b.prog < 1) return;
    if (p.uranium < 100) return say(G, i, 'Necesitas 100 de Uranio');
    if (G.ents.some(e => e.owner === i && e.type === 'dios') || b.queue.length) return say(G, i, 'Solo un Super Dios por jugador');
    p.uranium -= 100; b.queue.push({type:'dios', left:60, total:60});
    say(G, -1, p.name + ' está invocando a ' + EMPIRES[i].god);
  } else if (c.a === 'trade') {
    const to = G.players[c.to], k = c.res;
    if (!to || to === p || !to.alive || !['wood','stone','gold'].includes(k)) return;
    if (!G.ents.some(e => e.owner === i && e.type === 'mercado' && e.prog >= 1)) return say(G, i, 'Necesitas un Mercado');
    if (p[k] < 100) return say(G, i, 'Recursos insuficientes');
    p[k] -= 100; to[k] += 100; say(G, to.i, p.name + ' te envía 100 de ' + {wood:'madera', stone:'piedra', gold:'oro'}[k]);
  } else if (c.a === 'demolish') {
    for (const b of mine) if (b.k === 'b' && b.type !== 'ayuntamiento') b.hp = 0;
  } else if (c.a === 'unload') {
    for (const s of mine) if (s.cargo) unload(G, s);
  } else {
    mine.filter(e => e.k === 'u').forEach((u, n) => {
      const off = {x:(n % 5) * 0.7 - 1.4, y: Math.floor(n / 5) * 0.7};
      const to = {x: Number(c.x) + off.x, y: Number(c.y) + off.y};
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
    u.order = null; G.ents.push(u);
  });
  s.cargo = [];
}

function hostile(G, a, b) {
  if (a.owner === b.owner) return false;
  if (a.owner < 0 || b.owner < 0) return !(islandAt(b.x, b.y) === 6 && G.t < TRUCE);
  // Cooperativo: entre jugadores solo se pueden atacar las minas de uranio tras la tregua.
  return b.type === 'minauranio' && G.t >= TRUCE;
}
/* Dirección 0..7 = N,NE,E,SE,S,SW,W,NW en pantalla isométrica. */
function dirOf(dx, dy) {
  const sx = dx - dy, sy = (dx + dy) / 2;
  return (Math.round(Math.atan2(sx, -sy) / (Math.PI / 4)) + 8) % 8;
}
function stepTo(G, u, x, y, dt) {
  const d = UNITS[u.type], dx = x - u.x, dy = y - u.y, l = Math.hypot(dx, dy);
  if (l < 0.15) return true;
  const s = Math.min(l, d.speed * dt), nx = u.x + dx / l * s, ny = u.y + dy / l * s;
  u.dir = dirOf(dx, dy); u.anim = 'walk';
  const land = islandAt(nx, ny) >= 0;
  if (u.owner >= 0 && (d.naval ? land : !land)) { u.anim = 'idle'; return true; }
  if (u.owner < 0) {
    const wall = G.ents.find(e => e.k === 'b' && (e.type === 'muro' || e.type === 'puerta' || e.type === 'torreon') && Math.abs(e.x - nx) < 0.7 && Math.abs(e.y - ny) < 0.7);
    if (wall) { u.block = wall.id; return false; }
  }
  u.x = nx; u.y = ny;
  return false;
}
function reach(a, t) { return t.k === 'b' ? BUILDINGS[t.type].size / 2 : 0; }
function hit(G, a, t, dmg) {
  if (a.k === 'u' && UNITS[a.type].vsBig && UNITS[t.type] && (UNITS[t.type].big || t.type === 'caballero')) dmg *= UNITS[a.type].vsBig;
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
  if (d.naval) { if (o && o.a !== 'hold' && stepTo(G, u, o.x, o.y, dt)) u.order = null; return; }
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
      const q = ISLANDS[islandAt(u.x, u.y)];
      if (stepTo(G, u, s.x, s.y, dt) && q) u.anim = 'idle';
    }
  }
}

function thinkBuilding(G, b, dt) {
  const d = BUILDINGS[b.type], p = G.players[b.owner];
  if (d.on === 'uranium' && b.prog < 1) { b.prog = Math.min(1, b.prog + dt / d.time); b.hp = Math.min(b.max, b.hp + b.max * dt / d.time); }
  if (b.prog < 1) return;
  if (d.res) p[d.res] = Math.min(d.res === 'uranium' ? 100 : 99999, p[d.res] + d.rate * dt);
  if (d.range) {
    b.cd -= dt;
    if (b.cd <= 0) {
      const ts = G.ents.filter(e => e.k === 'u' && e.owner < 0 && e.hp > 0 && dist(b, e) < d.range).sort((a, c) => dist(b, a) - dist(b, c)).slice(0, d.targets);
      if (ts.length) {
        b.cd = d.cd;
        for (const t of ts) { hit(G, b, t, d.dmg); G.shots.push({x:b.x, y:b.y, tx:t.x, ty:t.y, t:G.t, h:d.h, big:!!d.area}); }
      }
    }
  }
  const q = b.queue[0];
  if (q) {
    q.left -= dt;
    if (q.left <= 0) {
      b.queue.shift();
      const s = ISLANDS[Math.max(0, islandAt(b.x, b.y))];
      let x = b.x, y = b.y + d.size / 2 + 0.6;
      if (q.type === 'barco') { const i = ISLANDS.reduce((m, c, n) => dist(c, b) < dist(ISLANDS[m], b) ? n : m, 0), c = ISLANDS[i], a = Math.atan2(b.y - c.y, b.x - c.x); x = c.x + Math.cos(a) * (c.r + 1.5); y = c.y + Math.sin(a) * (c.r + 1.5); }
      else if (islandAt(x, y) < 0) { x = (b.x + s.x) / 2; y = (b.y + s.y) / 2; }
      const u = add(G, 'u', q.type, b.owner, x, y);
      if (q.bonus) u.bonus = true;
    }
  }
}

function spawnWave(G) {
  G.wave++;
  const n = G.wave;
  say(G, -1, '¡Oleada ' + n + '!');
  const mult = 1 + (n - 1) * 0.12;
  const spawn = (type, isl) => {
    const s = ISLANDS[isl], a = rand(G) * Math.PI * 2;
    const e = add(G, 'u', type, -1, s.x + Math.cos(a) * (s.r - 0.5), s.y + Math.sin(a) * (s.r - 0.5));
    e.hp = e.max = Math.round(e.max * mult); e.home = isl;
  };
  G.players.forEach(p => {
    if (!p.alive) return;
    const count = Math.min(40, 1 + n);
    for (let k = 0; k < count; k++) spawn(n >= 4 && k % 6 === 5 ? 'golem' : n >= 3 && k % 4 === 3 ? 'cultista' : 'sombra', p.i);
    if (n % 5 === 0) spawn('jefe', p.i);
  });
  if (G.t >= TRUCE) for (let k = 0; k < Math.min(20, n); k++) spawn('cultista', 6);
}

/* IA compañera: economía, casas, cuartel, torres y ejército. */
function thinkAI(G, p) {
  const i = p.i, mine = G.ents.filter(e => e.owner === i), has = t => mine.filter(e => e.type === t).length;
  const s = ISLANDS[i], n = NODES[i];
  const tryBuild = (type, x, y) => {
    for (let r = 0; r < 4; r++) for (let dx = -r; dx <= r; dx++) for (let dy = -r; dy <= r; dy++)
      if (!placeError(G, i, type, x + dx, y + dy)) { command(G, i, {a:'build', type, x:x + dx, y:y + dy}); return true; }
    return false;
  };
  const pp = pop(G, i), bar = mine.find(e => e.type === 'cuartel' && e.prog >= 1), th = mine.find(e => e.type === 'ayuntamiento');
  if (!has('aserradero')) tryBuild('aserradero', n.forest.x, n.forest.y);
  else if (!has('minaoro')) tryBuild('minaoro', n.gold.x, n.gold.y);
  else if (!has('minapiedra')) tryBuild('minapiedra', n.stone.x, n.stone.y);
  else if (!has('cuartel')) tryBuild('cuartel', s.x + 5, s.y - 1);
  else if (pp.used >= pp.cap - 1 && pp.cap < 30) tryBuild('casa', s.x - 6, s.y - 3);
  else if (has('flechas') < 4) tryBuild('flechas', s.x + [6,-6,0,0][has('flechas')], s.y + [6,-6,8,-8][has('flechas')]);
  if (th && has('aldeano') < 4 && pp.used < pp.cap) command(G, i, {a:'train', type:'aldeano', ids:[th.id]});
  if (bar && pp.used < pp.cap && bar.queue.length < 2) command(G, i, {a:'train', type:['espada','arquero','piquero','caballero'][Math.floor(rand(G) * 4)], ids:[bar.id]});
}

function tick(G, dt) {
  if (G.over) return;
  G.t += dt; G.waveT -= dt;
  if (!G.endless && G.t >= GOAL && G.players.some(p => p.alive && !p.ai)) {
    G.victory = true; G.over = true; G.ents = G.ents.filter(e => e.owner >= 0); G.shots = [];
    say(G, -1, '¡Victoria! Habéis resistido 10 minutos'); return;
  }
  if (G.waveT <= 0) { spawnWave(G); G.waveT = WAVE_EVERY; }
  G.aiT = (G.aiT || 0) - dt;
  if (G.aiT <= 0) { G.aiT = 2; for (const p of G.players) if (p.ai && p.alive) thinkAI(G, p); }
  for (const e of G.ents.slice()) {
    if (e.hp <= 0 || e.boarded && !G.ents.includes(e)) continue;
    if (e.k === 'u') { e.boarded = false; thinkUnit(G, e, dt); } else thinkBuilding(G, e, dt);
  }
  for (const e of G.ents) if (e.hp <= 0 && e.owner < 0 && e.by >= 0) { G.players[e.by].gold += UNITS[e.type].bounty; e.by = -1; }
  G.ents = G.ents.filter(e => e.hp > 0 && !e.boarded);
  G.shots = G.shots.filter(s => G.t - s.t < 0.3);
  for (const p of G.players) {
    if (p.alive && !G.ents.some(e => e.owner === p.i && (e.type === 'ayuntamiento' || e.type === 'aldeano'))) {
      p.alive = false; say(G, -1, p.name + ' ha sido eliminado. Su isla queda libre.');
    }
  }
  if (G.players.every(p => !p.alive || p.ai)) { G.over = true; say(G, -1, 'Fin de la partida. Oleada alcanzada: ' + G.wave); }
}

const api = {SIZE, EMPIRES, BUILDINGS, UNITS, TRAINS, ISLANDS, NODES, URANIUM, TRUCE, GOAL, createGame, command, tick, placeError, pop, islandAt, dirOf, add, byId};
if (typeof module !== 'undefined') module.exports = api; else root.Sim = api;
})(this);
