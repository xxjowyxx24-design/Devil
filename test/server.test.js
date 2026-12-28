const test = require('node:test'), assert = require('node:assert');
const {start} = require('../server/server.js');
function client(port) {
  const ws = new WebSocket('ws://127.0.0.1:' + port), q = [], w = [];
  ws.onmessage = e => { const m = JSON.parse(e.data); w.length ? w.shift()(m) : q.push(m); };
  return {ws, open:new Promise(r => ws.onopen = r), send:o => ws.send(JSON.stringify(o)), next:() => q.length ? Promise.resolve(q.shift()) : new Promise(r => w.push(r))};
}
test('sala: código de 5 dígitos, listo, comenzar y retransmisión', async () => {
  const s = start(0); await new Promise(r => s.once('listening', r));
  const a = client(s.address().port), b = client(s.address().port); await a.open; await b.open;
  a.send({t:'create', name:'A'}); const room = await a.next(); assert.match(room.code, /^\d{5}$/);
  b.send({t:'join', code:room.code, name:'B'}); await a.next(); assert.strictEqual((await b.next()).you, 1);
  a.send({t:'start'}); assert.strictEqual((await a.next()).t, 'error');
  a.send({t:'ready'}); await a.next(); await b.next(); b.send({t:'ready'}); await a.next(); await b.next();
  a.send({t:'start'}); assert.strictEqual((await a.next()).t, 'start'); await b.next();
  b.send({t:'cmd', c:{a:'hero'}}); assert.deepStrictEqual(await a.next(), {t:'cmd', from:1, c:{a:'hero'}});
  a.send({t:'state', s:{big:'x'.repeat(100000)}}); assert.strictEqual((await b.next()).s.big.length, 100000);
  a.ws.close(); assert.strictEqual((await b.next()).t, 'closed');
  b.ws.close(); s.close();
});
