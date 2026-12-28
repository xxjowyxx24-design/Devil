const test = require('node:test'), assert = require('node:assert');
const S = require('../www/sim.js');
const run = (G, sec) => { for (let i = 0; i < sec * 10; i++) S.tick(G, 0.1); };
const game = () => S.createGame({players:[{name:'Yo'}]});

test('8 direcciones', () => {
  const got = [[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]].map(([x,y]) => S.dirOf(x,y));
  assert.deepStrictEqual(got, [0,1,2,3,4,5,6,7]);
});
test('no se construye en isla ajena ni casa en la central', () => {
  const G = game(), o = S.ISLANDS[1];
  assert.match(S.placeError(G, 0, 'casa', o.x + 6, o.y), /ajenas/);
  assert.match(S.placeError(G, 0, 'casa', 55, 55), /central/);
});
test('mina de uranio requiere héroe', () => {
  const G = game(), u = S.URANIUM[0];
  assert.match(S.placeError(G, 0, 'minauranio', u.x, u.y), /Héroe/);
  S.command(G, 0, {a:'hero'});
  G.players[0].stone = 500; G.players[0].gold = 500;
  assert.strictEqual(S.placeError(G, 0, 'minauranio', u.x, u.y), null);
});
test('aserradero produce 7/s y oro 5/s', () => {
  const G = game(), p = G.players[0], n = S.NODES[0];
  S.add(G, 'b', 'aserradero', 0, n.forest.x, n.forest.y, true);
  S.add(G, 'b', 'minaoro', 0, n.gold.x, n.gold.y, true);
  const w = p.wood, g = p.gold; run(G, 10);
  assert.ok(Math.abs(p.wood - w - 70) < 1); assert.ok(Math.abs(p.gold - g - 50) < 1);
});
test('transporte: subir y bajar tropas', () => {
  const G = game(), s = S.ISLANDS[0];
  const ship = S.add(G, 'u', 'barco', 0, s.x + s.r * 0.75, s.y + s.r * 0.75);
  const u = S.add(G, 'u', 'espada', 0, s.x + s.r * 0.6, s.y + s.r * 0.6);
  S.command(G, 0, {a:'board', ids:[u.id], target:ship.id}); run(G, 4);
  assert.strictEqual(ship.cargo.length, 1);
  S.command(G, 0, {a:'unload', ids:[ship.id]});
  assert.strictEqual(ship.cargo.length, 0);
});
test('20 minutos de partida sin errores; la IA construye y entrena', () => {
  const G = S.createGame({players:[{name:'Yo'}]});
  run(G, 240);
  assert.ok(G.wave >= 2);
  assert.ok(G.ents.some(e => e.type === 'cuartel' && e.owner === 1), 'cuartel IA');
  const alive = G.players.filter(p => p.alive).length;
  console.log('oleada', G.wave, 'vivos a los 4 min', alive, 'entidades', G.ents.length);
  run(G, 960);
  console.log('oleada', G.wave, 'vivos a los 20 min', G.players.filter(p => p.alive).length);
});

test('primera oleada a los 2:00 y victoria a los 10:00, con opción de seguir', () => {
  const G = game(); G.players[0].ai = false;
  run(G, 119); assert.strictEqual(G.wave, 0); run(G, 2); assert.strictEqual(G.wave, 1);
  for (const e of G.ents) if (e.owner === 0) { e.hp = e.max = 1e9; }
  run(G, 481); assert.ok(G.victory && G.over);
  S.command(G, 0, {a:'endless'}); const w = G.wave; run(G, 30); assert.ok(!G.over && G.wave > w);
});
