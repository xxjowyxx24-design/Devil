/* Sala completa contra un broker MQTT de mentira (el público no es accesible en las pruebas). */
const test = require('node:test'), assert = require('node:assert'), http = require('http'), crypto = require('crypto');
const Net = require('../www/net.js');
function broker() {
  const subs = new Map();
  const frame = d => { const n = d.length; let h = n < 126 ? Buffer.from([0x82, n]) : n < 65536 ? Buffer.from([0x82, 126, n >> 8, n & 255]) : null;
    if (!h) { h = Buffer.alloc(10); h[0] = 0x82; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); } return Buffer.concat([h, d]); };
  const socks = new Set();
  const s = http.createServer();
  s.on('upgrade', (req, sock) => {
    socks.add(sock);
    const a = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + a + '\r\nSec-WebSocket-Protocol: mqtt\r\n\r\n');
    let raw = Buffer.alloc(0);
    sock.on('error', () => {}); sock.on('close', () => subs.delete(sock));
    sock.on('data', chunk => {
      raw = Buffer.concat([raw, chunk]);
      while (raw.length >= 6) {
        let n = raw[1] & 127, o = 2;
        if (n === 126) { n = raw.readUInt16BE(2); o = 4; } else if (n === 127) { n = Number(raw.readBigUInt64BE(2)); o = 10; }
        if (raw.length < o + 4 + n) return;
        if ((raw[0] & 15) === 8) return sock.end();
        const key = raw.subarray(o, o + 4), p = Buffer.from(raw.subarray(o + 4, o + 4 + n)); for (let i = 0; i < p.length; i++) p[i] ^= key[i & 3];
        raw = raw.subarray(o + 4 + n);
        let i = 1; while (p[i++] & 128); const body = p.subarray(i), type = p[0] >> 4;
        if (type === 1) sock.write(frame(Buffer.from([0x20, 2, 0, 0])));
        if (type === 8) { subs.set(sock, body.subarray(4, 4 + body.readUInt16BE(2)).toString()); sock.write(frame(Buffer.from([0x90, 3, 0, 1, 0]))); }
        if (type === 3) { const t = body.subarray(2, 2 + body.readUInt16BE(0)).toString(); for (const [c, sub] of subs) if (sub === t) c.write(frame(p)); }
      }
    });
  });
  s.listen(0);
  return {s, stop:() => { socks.forEach(x => x.destroy()); s.close(); }};
}
function inbox() {
  const q = [], w = [];
  return {on:m => w.push(m) && q.splice(0).forEach(f => f()), find:async t => { for (;;) { const i = w.findIndex(m => m.t === t); if (i >= 0) return w.splice(0, i + 1).pop(); await new Promise(r => q.push(r)); } }};
}
test('sala con código: unirse, listo, chat, comenzar, órdenes y estado', {timeout:15000}, async () => {
  const b = broker(); await new Promise(r => b.s.once('listening', r));
  const url = 'ws://127.0.0.1:' + b.s.address().port, urls = [url, url], A = inbox(), B = inbox();
  const h = await Net.create('Ana', A.on, urls), code = (await A.find('room')).code;
  assert.match(code, /^\d{5}$/);
  const g = await Net.join(code, 'Beto', B.on, urls);
  assert.strictEqual((await B.find('room')).you, 1);
  h.start(); await A.find('error');
  await g.empire(0); h.empire(0); h.ready(); await g.ready(); await new Promise(r => setTimeout(r, 200));
  await g.chat('hola'); assert.strictEqual((await A.find('chat')).text, 'hola'); assert.strictEqual((await B.find('chat')).name, 'Beto');
  h.start(); assert.deepStrictEqual((await B.find('start')).players.slice(0, 2).map(p => p.emp), [0, 0]);
  await g.cmd({a:'hero'}); assert.deepStrictEqual((await A.find('cmd')).c, {a:'hero'});
  h.state({big:'x'.repeat(50000)}); assert.strictEqual((await B.find('state')).s.big.length, 50000);
  h.close(); await B.find('closed'); g.close(); await new Promise(r => setTimeout(r, 200)); b.stop();
});
