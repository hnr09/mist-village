// 실행: node server.js  (Node 18+, 설치할 패키지 없음)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { Game } = require('./game.js');
const PORT = process.env.PORT || 3000, rooms = new Map();
const FILES = { '/': ['index.html', 'text/html'], '/game.js': ['game.js', 'text/javascript'] };

function newRoom() {
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let code;
  do code = Array.from({ length: 4 }, () => abc[crypto.randomInt(abc.length)]).join(''); while (rooms.has(code));
  const room = { tokens: new Map(), streams: new Map(), seen: Date.now() };
  room.game = new Game(code, (p, view) => room.streams.get(p.id)?.write(`data: ${JSON.stringify(view)}\n\n`));
  rooms.set(code, room); return room;
}
const body = req => new Promise((ok, no) => { let s = ''; req.on('data', d => { s += d; if (s.length > 4000) { no(new Error('too big')); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(s)); } catch (e) { no(e); } }); req.on('error', no); });

http.createServer(async (req, res) => {
  const json = (o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  try {
    const url = new URL(req.url, 'http://x');
    if (FILES[url.pathname]) { const [f, t] = FILES[url.pathname]; res.writeHead(200, { 'content-type': t + '; charset=utf-8', 'cache-control': 'no-cache' }); return res.end(fs.readFileSync(path.join(__dirname, f))); }
    if (url.pathname === '/api/ping') return json({ mist: true });
    if (url.pathname === '/api/join' && req.method === 'POST') {
      const m = await body(req);
      if (!m.code && rooms.size >= 200) return json({ err: '서버에 방이 너무 많아.' });
      const room = m.code ? rooms.get(String(m.code).toUpperCase()) : newRoom();
      if (!room) return json({ err: '그런 방이 없어. 코드를 확인해줘.' });
      const r = (m.watch ? room.game.watch(m.name) : room.game.join(m.name, m.animal)); if (r.err) return json(r);
      const token = crypto.randomUUID(); room.tokens.set(token, r.p.id);
      return json({ code: room.game.code, token });
    }
    const room = rooms.get(url.searchParams.get('room')), id = room?.tokens.get(url.searchParams.get('token'));
    if (id === undefined || !room.game.who(id)) return json({ err: '끊긴 방이야.' }, 404);
    if (url.pathname === '/api/stream') {
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', 'x-accel-buffering': 'no' });
      room.streams.get(id)?.end(); room.streams.set(id, res); room.game.back(id);
      const beat = setInterval(() => res.write(':\n\n'), 15000);
      return res.on('close', () => { clearInterval(beat); if (room.streams.get(id) !== res) return; room.streams.delete(id); setTimeout(() => room.streams.has(id) || room.game.leave(id), 8000); });
    }
    if (url.pathname === '/api/cmd' && req.method === 'POST') { room.game.cmd(id, await body(req)); return json({}); }
    json({ err: 'not found' }, 404);
  } catch { if (!res.headersSent) json({ err: '잘못된 요청이야.' }, 400); }
}).listen(PORT, () => {
  console.log(`물안개 마을 열림: http://localhost:${PORT}`);
  for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`같은 와이파이 친구: http://${a.address}:${PORT}`);
});
setInterval(() => { for (const [c, r] of rooms) { if (r.streams.size) r.seen = Date.now(); else if (Date.now() - r.seen > 300000) { r.game.stop(); rooms.delete(c); } } }, 60000).unref();
