const test = require('node:test'), assert = require('node:assert');
const S = require('../www/sim.js');
const run = (G, sec) => { for (let i = 0; i < sec * 10; i++) S.tick(G, 0.1); };
const game = () => S.createGame({players:[{name:'Yo'}]});
const tough = (G, i) => { for (const e of G.ents) if (e.owner === i) e.hp = e.max = 1e9; };

test('8 direcciones', () => {
  assert.deepStrictEqual([[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]].map(([x,y]) => S.dirOf(x,y)), [0,1,2,3,4,5,6,7]);
});
test('imperios repetidos', () => {
  const G = S.createGame({players:[{name:'A', emp:3}, {name:'B', emp:3}]});
  assert.deepStrictEqual([G.players[0].emp, G.players[1].emp], [3, 3]);
});
test('no se construye en isla ajena ni casa en la central', () => {
  const G = game(), o = S.ISLANDS[1];
  assert.match(S.placeError(G, 0, 'casa', o.x + 6, o.y), /ajenas/);
  assert.match(S.placeError(G, 0, 'casa', 55, 55), /central/);
});
test('el Héroe se entrena en el cuartel y desbloquea el uranio', () => {
  const G = game(), u = S.URANIUM[0], s = S.ISLANDS[0];
  assert.match(S.placeError(G, 0, 'minauranio', u.x, u.y), /Héroe/);
  const c = S.add(G, 'b', 'cuartel', 0, s.x + 5, s.y, true);
  S.command(G, 0, {a:'train', type:'heroe', ids:[c.id]}); run(G, 26);
  assert.ok(G.players[0].hero); assert.ok(Math.abs(S.UNITS.heroe.hp / S.UNITS.espada.hp - 1.5) < 0.05 && Math.abs(S.UNITS.heroe.dmg / S.UNITS.espada.dmg - 1.5) < 0.05);
});
test('aserradero 7/s y oro 5/s', () => {
  const G = game(), p = G.players[0], n = S.NODES[0];
  S.add(G, 'b', 'aserradero', 0, n.forest.x, n.forest.y, true); S.add(G, 'b', 'minaoro', 0, n.gold.x, n.gold.y, true);
  const w = p.wood, g = p.gold; run(G, 10);
  assert.ok(Math.abs(p.wood - w - 70) < 1); assert.ok(Math.abs(p.gold - g - 50) < 1);
});
test('embarcar, rodear islas y desembarcar en isla rival', () => {
  const G = game(), s = S.ISLANDS[0], far = S.ISLANDS[3];
  const ship = S.add(G, 'u', 'barco', 0, s.x + (s.r + 1.2) * 0.707, s.y + (s.r + 1.2) * 0.707);
  const u = S.add(G, 'u', 'espada', 0, s.x - 6, s.y + 6);
  S.command(G, 0, {a:'board', ids:[u.id], target:ship.id}); run(G, 15);
  assert.strictEqual(ship.cargo.length, 1);
  S.command(G, 0, {a:'move', ids:[ship.id], x:far.x, y:far.y}); run(G, 40);
  assert.ok(Math.abs(Math.hypot(ship.x - far.x, ship.y - far.y) - far.r - 1.2) < 1.5, 'llega a la orilla');
  S.command(G, 0, {a:'unload', ids:[ship.id]});
  assert.strictEqual(S.islandAt(u.x, u.y), 3);
});
test('minuto 10: fin de oleadas y comercio, todos contra todos', () => {
  const G = game(); G.players[0].ai = false;
  run(G, 119); assert.strictEqual(G.wave, 0); run(G, 2); assert.strictEqual(G.wave, 1);
  tough(G, 0); run(G, 481);
  assert.ok(G.war); assert.ok(!G.ents.some(e => e.owner < 0));
  const w = G.wave; run(G, 100); assert.strictEqual(G.wave, w);
  S.command(G, 0, {a:'trade', give:'gold', want:'wood'}); assert.match(G.msgs.at(-1).text, /comercio/);
});
test('las IAs cruzan el mar y atacan', () => {
  const G = game(); G.players[0].ai = false;
  run(G, 120); tough(G, 0);
  let invaded = false;
  for (let k = 0; k < 160 && !G.over; k++) {
    run(G, 10); tough(G, 0);
    if (G.war && G.ents.some(e => e.k === 'u' && e.owner >= 0 && e.type !== 'barco' && ![e.owner, -1, 6].includes(S.islandAt(e.x, e.y)))) invaded = true;
  }
  console.log('t', Math.round(G.t), 'vivos', G.players.filter(p => p.alive).length, 'fin', G.over);
  assert.ok(invaded || G.players.filter(p => !p.alive).length > 0);
});
test('gana el último en pie', () => {
  const G = game(); G.ents = G.ents.filter(e => e.owner === 0); run(G, 1);
  assert.ok(G.over); assert.strictEqual(G.winner, 0);
});

const rich = G => Object.assign(G.players[0], {wood:5000, stone:5000, gold:5000});
test('muros en fila', () => {
  const G = game(), s = S.ISLANDS[0]; rich(G);
  S.command(G, 0, {a:'build', type:'muro', x:s.x - 5, y:s.y + 7, x2:s.x + 3, y2:s.y + 9});
  assert.strictEqual(G.ents.filter(e => e.type === 'muro').length, 11);
  assert.strictEqual(G.players[0].stone, 5000 - 110);
});
test('puente: las tropas cruzan andando y el ataque auto llega', () => {
  const G = game(), a = S.ISLANDS[0], b = S.ISLANDS[1]; rich(G);
  const u = S.add(G, 'u', 'caballero', 0, a.x - 6, a.y + 6);
  S.command(G, 0, {a:'bridge', x:b.x, y:b.y}); assert.strictEqual(G.bridges.length, 1);
  S.command(G, 0, {a:'move', ids:[u.id], x:b.x + 5, y:b.y + 5}); run(G, 25);
  assert.strictEqual(S.islandAt(u.x, u.y), 1);
  assert.match(S.bridgeError(G, 0, 55, 55), /barco/);
});
test('comercio justo: mercado y ofertas entre jugadores', () => {
  const G = S.createGame({players:[{name:'A'}, {name:'B'}]}), [a, b] = G.players, s = S.ISLANDS[0];
  S.add(G, 'b', 'mercado', 0, s.x - 6, s.y, true);
  S.command(G, 0, {a:'trade', give:'wood', want:'gold'});
  assert.deepStrictEqual([a.wood, a.gold], [320, 471]);
  S.command(G, 0, {a:'trade', to:1, give:'gold', want:'wood'});
  S.command(G, 1, {a:'accept', offer:G.offers[0].id});
  assert.deepStrictEqual([a.gold, a.wood, b.gold, b.wood], [371, 460, 500, 280]);
});
test('punto de reunión, ataque automático y niveles de edificios', () => {
  const G = game(), s = S.ISLANDS[0], th = G.ents.find(e => e.type === 'ayuntamiento' && e.owner === 0);
  S.command(G, 0, {a:'rally', ids:[th.id], x:s.x + 6, y:s.y + 6});
  S.command(G, 0, {a:'train', type:'aldeano', ids:[th.id]}); run(G, 20);
  const v = G.ents.filter(e => e.owner === 0 && e.type === 'aldeano').at(-1);
  assert.ok(Math.hypot(v.x - s.x - 6, v.y - s.y - 6) < 1);
  const w = S.add(G, 'u', 'espada', 0, s.x, s.y + 6), foe = S.add(G, 'u', 'sombra', -1, s.x - 12, s.y); foe.home = 0;
  S.command(G, 0, {a:'auto', ids:[w.id]}); run(G, 8); assert.ok(foe.hp < foe.max);
  tough(G, 0); const hp = th.max; run(G, 370); assert.strictEqual(th.tier, 3); assert.ok(th.max > S.BUILDINGS.ayuntamiento.hp && hp > 0);
});
test('población máxima 50 y oleadas cada 2 minutos', () => {
  const G = game(), s = S.ISLANDS[0]; assert.strictEqual(S.MAX_POP, 50);
  for (let k = 0; k < 12; k++) S.add(G, 'b', 'casa', 0, s.x, s.y, true);
  assert.strictEqual(S.pop(G, 0).cap, 50); tough(G, 0);
  run(G, 121); assert.strictEqual(G.wave, 1); run(G, 118); assert.strictEqual(G.wave, 1); run(G, 3); assert.strictEqual(G.wave, 2);
});
test('dificultades: el experto tiene más ejército que el fácil', () => {
  const army = diff => { const G = S.createGame({players:[{name:'Yo'}], diff}); for (let k = 0; k < 59; k++) { tough(G, 0); run(G, 10); }
    return G.ents.filter(e => e.k === 'u' && e.owner > 0 && e.type !== 'aldeano' && e.type !== 'barco').length + G.ents.reduce((n, e) => n + (e.cargo ? e.cargo.length : 0), 0); };
  const f = army('facil'), n = army('normal'), x = army('experto'); console.log('ejército', f, n, x); assert.ok(x > n && n > f);
});
test('comida: la granja produce y las tropas la gastan', () => {
  const G = game(), p = G.players[0], s = S.ISLANDS[0], c = S.add(G, 'b', 'cuartel', 0, s.x + 5, s.y, true);
  S.add(G, 'b', 'granja', 0, s.x - 5, s.y, true);
  const f = p.food; run(G, 10); assert.ok(Math.abs(p.food - f - 60) < 1);
  p.food = 0; S.command(G, 0, {a:'train', type:'espada', ids:[c.id]}); assert.strictEqual(c.queue.length, 0);
  assert.ok(!Object.keys(S.BUILDINGS).some(k => /flechas|canones|torre/i.test(k)));
});
test('herrería mejora y el sacerdote cura', () => {
  const G = game(), p = G.players[0], s = S.ISLANDS[0];
  const h = S.add(G, 'b', 'herreria', 0, s.x + 5, s.y, true); Object.assign(p, {gold:1000, food:1000});
  S.command(G, 0, {a:'upgrade', kind:'atk', ids:[h.id]}); run(G, 21); assert.strictEqual(p.atk, 1);
  const w = S.add(G, 'u', 'espada', 0, s.x, s.y + 6); w.hp = 10; S.add(G, 'u', 'sacerdote', 0, s.x + 1, s.y + 6); run(G, 3); assert.ok(w.hp > 25);
});
test('cada jugador tiene su color, sin repetir', () => {
  const G = S.createGame({players:[{name:'A', color:5}, null, {name:'C', color:1}]});
  const c = G.players.map(q => q.color); assert.strictEqual(c[0], 5); assert.strictEqual(c[2], 1); assert.strictEqual(new Set(c).size, 6);
});
