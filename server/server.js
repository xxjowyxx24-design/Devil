/* Servidor de salas sin dependencias: WebSocket mínimo + retransmisión anfitrión <-> invitados.
   Uso: node server/server.js  (puerto 8080 o variable PORT) */
'use strict';
const http = require('http'), crypto = require('crypto');
const MAX_MSG = 2 * 1024 * 1024;
const rooms = new Map();

function frame(text) {
  const d = Buffer.from(text), n = d.length;
  let h;
  if (n < 126) h = Buffer.from([0x81, n]);
  else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x81; h[1] = 126; h.writeUInt16BE(n, 2); }
  else { h = Buffer.alloc(10); h[0] = 0x81; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([h, d]);
}
const send = (c, o) => { if (c && !c.sock.destroyed) c.sock.write(frame(typeof o === 'string' ? o : JSON.stringify(o))); };
const info = r => r.slots.map(c => c && {name:c.name, ready:c.ready});
const broadcast = r => r.slots.forEach((c, i) => send(c, {t:'room', code:r.code, you:i, hostSlot:r.host, players:info(r)}));

function handle(c, raw) {
  let m; try { m = JSON.parse(raw); } catch (e) { return; }
  if (!m || typeof m !== 'object') return;
  const r = c.room;
  if ((m.t === 'create' || m.t === 'join') && !r) {
    let room;
    if (m.t === 'create') {
      let code; do code = String(crypto.randomInt(10000, 100000)); while (rooms.has(code));
      room = {code, slots:Array(6).fill(null), host:0, started:false}; rooms.set(code, room);
    } else {
      room = rooms.get(String(m.code));
      if (!room) return send(c, {t:'error', text:'No existe esa sala'});
      if (room.started) return send(c, {t:'error', text:'La partida ya ha comenzado'});
    }
    const i = room.slots.indexOf(null);
    if (i < 0) return send(c, {t:'error', text:'Sala llena (6/6)'});
    c.room = room; c.slot = i; c.name = String(m.name || 'Jugador').slice(0, 14); c.ready = false; room.slots[i] = c;
    return broadcast(room);
  }
  if (!r) return;
  const isHost = c.slot === r.host;
  if (m.t === 'ready' && !r.started) { c.ready = !c.ready; broadcast(r); }
  else if (m.t === 'start' && isHost && !r.started) {
    if (!r.slots.every(p => !p || p.ready)) return send(c, {t:'error', text:'Faltan jugadores por marcar Listo'});
    r.started = true; r.slots.forEach(p => send(p, {t:'start', hostSlot:r.host, players:info(r)}));
  } else if (m.t === 'cmd' && r.started && !isHost) send(r.slots[r.host], {t:'cmd', from:c.slot, c:m.c});
  else if (m.t === 'state' && r.started && isHost) r.slots.forEach(p => { if (p && p !== c && p.sock.writableLength < MAX_MSG) send(p, raw); });
}
function leave(c) {
  const r = c.room; if (!r) return; c.room = null; r.slots[c.slot] = null;
  if (c.slot === r.host) { r.slots.forEach(p => { if (p) { send(p, {t:'closed'}); p.room = null; } }); rooms.delete(r.code); }
  else if (r.started) send(r.slots[r.host], {t:'left', slot:c.slot});
  else broadcast(r);
}
function onData(c, chunk) {
  c.buf = Buffer.concat([c.buf, chunk]);
  while (c.buf.length >= 2) {
    const b = c.buf, op = b[0] & 15, fin = b[0] & 128, masked = b[1] & 128;
    let n = b[1] & 127, o = 2;
    if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); o = 4; }
    else if (n === 127) { if (b.length < 10) return; n = Number(b.readBigUInt64BE(2)); o = 10; }
    if (!masked || n > MAX_MSG) return c.sock.destroy();
    if (b.length < o + 4 + n) return;
    const key = b.subarray(o, o + 4), data = Buffer.from(b.subarray(o + 4, o + 4 + n));
    for (let i = 0; i < data.length; i++) data[i] ^= key[i & 3];
    c.buf = b.subarray(o + 4 + n);
    if (op === 8) return c.sock.end();
    if (op === 9) { if (data.length < 126) c.sock.write(Buffer.concat([Buffer.from([0x8a, data.length]), data])); continue; }
    if (op === 1 || op === 0) {
      c.parts.push(data); c.size += data.length;
      if (c.size > MAX_MSG) return c.sock.destroy();
      if (fin) { const text = Buffer.concat(c.parts).toString(); c.parts = []; c.size = 0; handle(c, text); }
    }
  }
}
function start(port) {
  const server = http.createServer((q, s) => { s.end('Servidor de Imperios: Oleadas'); });
  server.on('upgrade', (req, sock) => {
    const k = req.headers['sec-websocket-key']; if (!k) return sock.destroy();
    const accept = crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
    const c = {sock, buf:Buffer.alloc(0), parts:[], size:0};
    sock.on('data', d => onData(c, d)); sock.on('error', () => {}); sock.on('close', () => leave(c));
  });
  server.listen(port);
  return server;
}
if (require.main === module) { const p = process.env.PORT || 8080; start(p); console.log('Escuchando en el puerto ' + p); }
module.exports = {start};
