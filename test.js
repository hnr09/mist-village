// node test.js : 규칙 판정 + 모든 인원수 자동 대전
const assert = require('assert'), { Game, ROLES, FATES } = require('./game.js');
function table(roles) { const g = new Game('T', () => {}); g.cfg.bots = false; g.cfg.n = roles.length; roles.forEach((r, i) => g.join('p' + i, null)); g.start(); g.stop(); g.players.forEach((p, i) => { p.role = roles[i]; p.act = p.mask = p.bond = null; }); g.day = 2; g.weather = 'clear'; g.go = (ph, d, n) => { g.phase = ph; g.next = n; }; return g; }
const act = (g, ...a) => { a.forEach(([i, kind, to]) => assert(g.setAct(g.P(i), kind, to), kind)); g.resolve(); };
let g = table(['fog', 'med', 'bell', 'lens', 'candle']);
act(g, [0, 'attack', 2], [1, 'med', 2], [2, 'bell', 2], [3, 'lens', 2], [4, 'candle', 0]);
assert.deepEqual([g.deaths, g.bells, g.saved], [[], [2], [2]]);
assert(g.chat.some(c => c.to === 3 && /p0/.test(c.text) && /p1/.test(c.text)) && g.chat.some(c => c.to === 4 && /푸른 불/.test(c.text)));
assert(!g.targets(g.P(1), 'med').some(p => p.id === 2), '약등 연속 금지');
g = table(['fog', 'net', 'bell', 'rope', 'candle']); act(g, [0, 'attack', 2], [1, 'net', 2]);
assert(!g.deaths.length && g.P(0).wet);
g = table(['weed', 'net', 'bell', 'rope', 'candle']); act(g, [0, 'attack', 2], [3, 'rope', 0]); assert(!g.deaths.length);
g = table(['weed', 'net', 'bell', 'rope', 'candle']); act(g, [0, 'weed', 2], [4, 'candle', 2]); assert.equal(g.P(4).sus, 2);
g = table(['fog', 'net', 'bell', 'rope', 'candle']); act(g, [0, 'attack', 2]); assert.deepEqual(g.deaths, [2]);
g.dawn(); assert(FATES[g.view(g.P(1)).players[2].fate] && !g.view(g.P(1)).players[0].fate); g.P(2).alive = true; g.phase = 'resolve';
const v = g.view(g.P(1)); assert(v.players.every(p => p.id === 1 || !p.role) && !v.trips.length && !v.deaths.length, '비밀 정보 노출');
g = table(['fog', 'crate', 'bell', 'rope', 'candle']); g.crates = [2, 3]; act(g, [1, 'light']); g.next(); assert.deepEqual(g.result.ids, [1]);
g = table(['fog', 'raft', 'bell', 'rope', 'candle']); g.votes = { 0: 1, 2: 1, 3: -1 }; g.exile(); assert(g.P(1).won && !g.P(1).alive);
g = table(['fog', 'raft', 'bell', 'rope', 'candle']); g.votes = { 0: 1, 2: -1 }; g.exile(); assert.equal(g.exiled, null);
g = table(['fog', 'lens', 'boat', 'candle', 'bell', 'med']); act(g, [0, 'fog', 4], [1, 'lens', 4], [3, 'candle', 4], [2, 'boat', 1]);
assert.equal(g.chat.filter(c => /연막이 짙어서/.test(c.text)).length, 2); assert(g.chat.some(c => c.to === 2 && /p1.*p4네로/.test(c.text)));
g = table(['fog', 'weed', 'boat', 'candle', 'bell', 'med']); g.setAct(g.P(0), 'attack', 2); g.setAct(g.P(1), 'attack', 3); assert(!g.P(0).act, '습격은 하룻밤 한 번');
g.day = 1; assert(!g.targets(g.P(0), 'attack').length, '첫날 습격 없음');
// 새 직업
const notes = (g, i) => g.chat.filter(c => c.to === i).map(c => c.text).join();
g = table(['fog', 'haunted', 'candle', 'boat', 'bell', 'med']); g.P(1).mask = 'med'; act(g, [0, 'attack', 2], [1, 'med', 2]); assert.deepEqual(g.deaths, [2]); assert(!JSON.stringify(g.view(g.P(1))).includes('haunted'));
g.day = 3; g.deaths = []; g.dawn(); assert.equal(g.view(g.P(1)).players[1].role, 'haunted');
g = table(['fog', 'gull', 'med', 'net', 'bell', 'candle', 'lens']); act(g, [0, 'attack', 5], [1, 'steal', 5], [2, 'med', 5], [3, 'net', 5], [4, 'bell', 5]); assert.deepEqual([g.deaths, g.bells], [[5], []]);
const duel = () => { const g = table(['sniper', 'fog', 'haunted', 'med', 'net', 'bell', 'boat']); g.P(2).mask = 'candle'; for (const p of g.players) p.shots = p.shotDay = 0; g.phase = 'day'; g.end = Date.now() + 30000; g.dur = 60; return g; };
g = duel(); g.shoot(g.P(0), 2, 'candle'); assert(!g.P(0).alive && g.P(2).alive, '가짜 직업을 부르면 저격수가 탈락');
g = duel(); g.shoot(g.P(0), 1, 'fog'); g.shoot(g.P(3), 2, 'haunted'); g.shoot(g.P(0), 2, 'constructor'); assert(g.alive.length === 7);
g.shoot(g.P(0), 2, 'haunted'); assert(g.P(0).alive && !g.P(2).alive && g.phase === 'splash'); g.next(); assert(g.phase === 'day' && g.resumed); g.shoot(g.P(0), 3, 'med'); assert(g.P(3).alive, '하루 한 번');
g = table(['crate', 'fog', 'bell', 'rope', 'candle']);
{ const w = g.watch('눈').p; g.phase = 'day'; let v = g.view(w); assert(v.players.every(p => !p.alive || !p.role) && !v.crates.length && !v.trips.length && !v.absent); g.cmd(w.id, { t: 'vote', to: 1 }); g.cmd(w.id, { t: 'chat', text: '하이' }); assert(!g.view(g.P(1)).chat.some(c => /하이/.test(c.text))); g.cfg.open = true; assert(g.view(w).players.every(p => p.role)); g.phase = 'lobby'; g.players.pop(); g.cmd(w.id, { t: 'sit' }); assert(g.P(w.id) && !g.watchers.length); }
// 날씨, 유언, 기록, 칭호
const wx = (w, roles, ...a) => { const g = table(roles); g.weather = w; act(g, ...a); return g; };
g = wx('fog', ['fog', 'candle', 'lens', 'boat', 'bell'], [1, 'candle', 0], [2, 'lens', 0], [3, 'boat', 0]); assert.equal(g.chat.filter(c => /안개가 짙어서/.test(c.text)).length, 3);
g = wx('moon', ['fog', 'candle', 'med', 'boat', 'bell'], [1, 'candle', 4], [2, 'med', 4]); assert(/집에 2명이/.test(notes(g, 4)) && /집에 0명이/.test(notes(g, 1)));
for (let i = 0; i < 40; i++) { g = wx('storm', ['fog', 'weed', 'med', 'boat', 'bell'], [0, 'attack', 2]); assert(g.trips[0].to > 2 && g.deaths[0] === g.trips[0].to, '동료 집이나 원래 집으로는 안 간다'); }
g = table(['fog', 'candle', 'med', 'boat', 'bell']); g.cmd(2, { t: 'will', text: ' 범인은\n0번 ' + 'x'.repeat(200) }); assert(g.P(2).will.length === 100 && !JSON.stringify(g.view(g.P(1))).includes('범인은')); act(g, [0, 'attack', 2]); g.dawn(); assert(/p2의 유언: "범인은 0번/.test(g.chat.map(c => c.text).join())); g.cmd(2, { t: 'will', text: '수정' }); assert(/범인/.test(g.P(2).will));
assert(!g.view(g.P(1)).history.length); g.votes = { 1: 0, 3: 0 }; g.exile(); g.finish('village', [1], '', ''); const end = g.view(g.P(1)); assert(end.history.length === 1 && end.history[0].exiled === 0 && end.history[0].fates[2] && end.result.titles.some(t => t.title === '의심의 별' && t.id === 0));
g = table(['fog', 'guard', 'med', 'boat', 'bell']); act(g, [0, 'attack', 4], [1, 'guard', 4]); assert.deepEqual(g.deaths, [1]); assert(/대신해서 막아섰/.test(notes(g, 4)));
g = table(['fog', 'guard', 'med', 'rope', 'bell']); act(g, [0, 'attack', 4], [1, 'guard', 4], [2, 'med', 4]); assert.deepEqual(g.deaths, []);
g = table(['fog', 'guard', 'med', 'rope', 'bell']); act(g, [0, 'attack', 4], [1, 'guard', 4], [3, 'rope', 1]); assert.deepEqual(g.deaths, [4]);
for (const rv of [0, 1, 2]) { g = table(['fog', 'candle', 'med', 'boat', 'bell']); g.cfg.reveal = rv; act(g, [0, 'attack', 2]); g.dawn(); const p = g.view(g.P(1)).players[2], log = g.chat.map(c => c.text).join(); assert.deepEqual([p.role, p.team], [rv === 2 ? 'med' : null, rv ? 'village' : null]); assert.equal(/직업은 의사/.test(log), rv === 2); assert.equal(/마을 쪽/.test(log), rv === 1); assert.equal(g.view(g.P(2)).players[0].role, 'fog', '탈락자는 다 본다'); }
g = new Game('W', () => {}); g.join('a'); g.cmd(0, { t: 'will', text: '미리' }); g.start(); g.stop(); assert.equal(g.P(0).will, '미리');
for (let i = 0; i < 300; i++) { const g = new Game('R', () => {}); g.cfg.n = 4 + i % 9; g.join('a'); g.start(); g.stop(); const R = g.players.map(p => p.role), f = g.players.find(p => g.side(p) === 'ghost'); assert(R.filter(k => k === 'haunted').length < 2 && R.filter(k => k === 'sniper').length < 2 && !(R.length < 8 && R.includes('sniper'))); if (g.absent) assert(!R.includes(g.absent)); assert.equal(g.view(f).absent, g.absent); assert(g.players.filter(p => g.side(p) !== 'ghost').every(p => !g.view(p).absent)); }
(async () => {
  const wins = {};
  await Promise.all([4, 5, 6, 7, 8, 9, 10, 11, 12].flatMap(n => Array.from({ length: 12 }, () => new Promise((ok, no) => {
    const g = new Game('B', () => {}, 2); g.cfg.n = n; g.cfg.solos = n % 3; g.join('나'); g.P(0).bot = true; g.start(); assert.equal(g.players.length, n);
    const lim = setTimeout(() => no(new Error('안 끝남 ' + n)), 20000), f = g.finish.bind(g);
    g.finish = (...a) => { f(...a); wins[a[0]] = (wins[a[0]] || 0) + 1; clearTimeout(lim); g.stop(); ok(); };
  }))));
  console.log('통과. 봇 대전 승리:', wins);
})();
