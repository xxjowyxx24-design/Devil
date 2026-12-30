/* Salas solo con código: retransmisión por un broker MQTT público (WebSocket seguro).
   El móvil del creador hace de "servidor de sala". Sin dependencias. */
(function (root) {
'use strict';
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const cat = a => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const str = s => { const b = typeof s === 'string' ? enc.encode(s) : s; return cat([Uint8Array.of(b.length >> 8, b.length & 255), b]); };
function packet(head, body) {
  const len = []; let n = body.length;
  do { let d = n % 128; n = Math.floor(n / 128); len.push(n ? d | 128 : d); } while (n);
  return cat([Uint8Array.of(head, ...len), body]);
}
/* Cliente MQTT 3.1.1 mínimo (QoS 0). */
function mqtt(url, sub, will, onMsg, onDown) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url, 'mqtt'); ws.binaryType = 'arraybuffer';
    let buf = new Uint8Array(0), ping = 0, up = false;
    const timer = setTimeout(() => { ws.close(); reject(new Error('timeout')); }, 7000);
    const api = {
      pub:(topic, data) => { if (ws.readyState === 1) ws.send(packet(0x30, cat([str(topic), data]))); },
      close:() => { up = false; clearInterval(ping); if (ws.readyState === 1) ws.send(Uint8Array.of(0xe0, 0)); ws.close(); },
      busy:() => ws.bufferedAmount > 200000
    };
    ws.onopen = () => {
      const id = 'imp' + Math.random().toString(36).slice(2, 12);
      const body = [str('MQTT'), Uint8Array.of(4, will ? 6 : 2, 0, 30), str(id)];
      if (will) body.push(str(will.topic), str(will.data));
      ws.send(packet(0x10, cat(body)));
    };
    ws.onmessage = e => {
      buf = cat([buf, new Uint8Array(e.data)]);
      for (;;) {
        let n = 0, mul = 1, i = 1, c;
        do { if (i >= buf.length) return; c = buf[i++]; n += (c & 127) * mul; mul *= 128; } while (c & 128);
        if (buf.length < i + n) return;
        const type = buf[0] >> 4, body = buf.slice(i, i + n); buf = buf.slice(i + n);
        if (type === 2) ws.send(packet(0x82, cat([Uint8Array.of(0, 1), str(sub), Uint8Array.of(0)])));
        else if (type === 9) { clearTimeout(timer); up = true; ping = setInterval(() => ws.send(Uint8Array.of(0xc0, 0)), 15000); resolve(api); }
        else if (type === 3) { const tl = body[0] * 256 + body[1]; onMsg(body.slice(2 + tl)); }
      }
    };
    ws.onclose = () => { clearTimeout(timer); clearInterval(ping); if (up) onDown(); else reject(new Error('cerrado')); };
    ws.onerror = () => {};
  });
}
const pipe = async (bytes, T) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new T('deflate-raw'))).arrayBuffer());
async function pack(o) {
  const b = enc.encode(JSON.stringify(o));
  if (b.length < 1000 || typeof CompressionStream === 'undefined') return cat([Uint8Array.of(0), b]);
  return cat([Uint8Array.of(1), await pipe(b, CompressionStream)]);
}
const unpack = async d => JSON.parse(dec.decode(d[0] ? await pipe(d.subarray(1), DecompressionStream) : d.subarray(1)));

const clean = s => String(s || 'Jugador').slice(0, 14);
const brokerOf = code => code[0] < '5' ? 0 : 1;

/* on(evento): {t:'room'|'start'|'cmd'|'state'|'chat'|'left'|'closed'|'error'} */
async function create(name, on, brokers) {
  brokers = brokers || BROKERS;
  const first = Math.random() < 0.5 ? 0 : 1;
  for (const b of [first, 1 - first]) {
    const code = String(b ? 50000 + Math.floor(Math.random() * 50000) : 10000 + Math.floor(Math.random() * 40000));
    try { return await host(brokers[b], code, clean(name), on); } catch (e) { /* probar el otro */ }
  }
  throw new Error('Sin conexión a Internet');
}
async function host(url, code, name, on) {
  const base = 'imperios-oleadas/v4/' + code + '/', slots = [{id:'host', name, emp:0, color:0, ready:false}, null, null, null, null, null];
  let started = false, chain = Promise.resolve(), link;
  const out = o => { chain = chain.then(async () => link.pub(base + 'g', await pack(o))); return chain; };
  const list = () => slots.map(p => p && {name:p.name, emp:p.emp, color:p.color, ready:p.ready});
  const takeColor = (i, c) => { if (c >= 0 && c < 8 && !slots.some((p, n) => p && n !== i && p.color === c)) slots[i].color = c | 0; };
  const room = () => { const m = {t:'room', code, players:list()}; out(m); on({...m, you:0}); };
  const slotOf = id => slots.findIndex(p => p && p.id === id);
  const chat = (i, text) => { const m = {t:'chat', from:i, name:slots[i].name, text:String(text).slice(0, 140)}; out(m); on(m); };
  link = await mqtt(url, base + 'h', {topic:base + 'g', data:cat([Uint8Array.of(0), enc.encode('{"t":"closed"}')])}, async d => {
    let m; try { m = await unpack(d); } catch (e) { return; }
    const i = slotOf(m.id);
    if (m.t === 'join' && typeof m.id === 'string') {
      const free = slots.indexOf(null);
      if (started || free < 0) return out({t:'denied', to:m.id, text:started ? 'La partida ya ha comenzado' : 'Sala llena (6/6)'});
      if (i < 0) slots[free] = {id:m.id, name:clean(m.name), emp:free, color:[0,1,2,3,4,5,6,7].find(c => !slots.some(p => p && p.color === c)), ready:false};
      out({t:'welcome', to:m.id, you:slotOf(m.id)}); room();
    } else if (i < 1) return;
    else if (m.t === 'empire' && !started && m.emp >= 0 && m.emp < 6) { slots[i].emp = m.emp | 0; room(); }
    else if (m.t === 'color' && !started) { takeColor(i, m.color); room(); }
    else if (m.t === 'ready' && !started) { slots[i].ready = !slots[i].ready; room(); }
    else if (m.t === 'cmd' && started) on({t:'cmd', from:i, c:m.c});
    else if (m.t === 'chat') chat(i, m.text);
    else if (m.t === 'left') { slots[i] = null; if (started) on({t:'left', slot:i}); else room(); }
  }, () => on({t:'closed'}));
  room();
  return {
    host:true,
    ready:() => { slots[0].ready = !slots[0].ready; room(); },
    empire:n => { slots[0].emp = n; room(); },
    color:n => { takeColor(0, n); room(); },
    start:() => {
      if (!slots.every(p => !p || p.ready)) return on({t:'error', text:'Faltan jugadores por marcar Listo'});
      started = true; const m = {t:'start', players:list()}; out(m); on(m);
    },
    chat:text => chat(0, text),
    state:s => { if (!link.busy()) out({t:'state', s}); },
    close:() => { out({t:'closed'}).then(() => link.close()); }
  };
}
async function join(code, name, on, brokers) {
  brokers = brokers || BROKERS;
  const base = 'imperios-oleadas/v4/' + code + '/', id = Math.random().toString(36).slice(2, 12);
  let you = -1, chain = Promise.resolve(), link, timer;
  const out = async o => link.pub(base + 'h', await pack({...o, id}));
  const incoming = async d => {
    const m = await unpack(d);
    if (m.t === 'welcome' && m.to === id) { you = m.you; clearTimeout(timer); }
    else if (m.t === 'denied' && m.to === id) { clearTimeout(timer); on({t:'error', text:m.text}); link.close(); }
    else if (you < 0) return;
    else if (m.t === 'room') on({...m, you});
    else if (m.t === 'start') on({...m, you});
    else if (['state', 'chat', 'closed'].includes(m.t)) on(m);
  };
  link = await mqtt(brokers[brokerOf(code)], base + 'g', {topic:base + 'h', data:cat([Uint8Array.of(0), enc.encode(JSON.stringify({t:'left', id}))])},
    d => { chain = chain.then(() => incoming(d)).catch(() => {}); }, () => on({t:'closed'}));
  timer = setTimeout(() => { on({t:'error', text:'No existe esa sala'}); link.close(); }, 6000);
  await out({t:'join', name:clean(name)});
  return {host:false, ready:() => out({t:'ready'}), empire:n => out({t:'empire', emp:n}), color:n => out({t:'color', color:n}), cmd:c => out({t:'cmd', c}), chat:text => out({t:'chat', text}), close:() => { out({t:'left'}).then(() => link.close()); }};
}
const api = {create, join, BROKERS};
if (typeof module !== 'undefined') module.exports = api; else root.Net = api;
})(this);
