// node test.js : 규칙 판정 + 모든 인원수 자동 대전
const assert = require('assert'), { Game, ROLES, FATES } = require('./game.js');
function table(roles) { const g = new Game('T', () => {}); g.cfg.bots = false; g.cfg.n = roles.length; roles.forEach((r, i) => g.join('p' + i, null)); g.start(); g.stop(); g.players.forEach((p, i) => { p.role = roles[i]; p.act = null; }); g.day = 2; g.go = (ph, d, n) => { g.phase = ph; g.next = n; }; return g; }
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
(async () => {
  const wins = {};
  await Promise.all([4, 5, 6, 7, 8, 9, 10, 11, 12].flatMap(n => Array.from({ length: 12 }, () => new Promise((ok, no) => {
    const g = new Game('B', () => {}, 2); g.cfg.n = n; g.cfg.solos = n % 3; g.join('나'); g.P(0).bot = true; g.start(); assert.equal(g.players.length, n);
    const lim = setTimeout(() => no(new Error('안 끝남 ' + n)), 20000), f = g.finish.bind(g);
    g.finish = (...a) => { f(...a); wins[a[0]] = (wins[a[0]] || 0) + 1; clearTimeout(lim); g.stop(); ok(); };
  }))));
  console.log('통과. 봇 대전 승리:', wins);
})();
