// 물안개 마을 규칙 엔진. 서버(server.js)와 브라우저(혼자 연습)가 같이 쓴다.
(function (root) {
const ROLES = {
  candle: { name: '향초지기', side: 'village', kind: 'candle', verb: '향초 켜기', desc: '고른 집에 향초를 켜. 물귀신이면 푸르게 타.' },
  lens: { name: '망루지기', side: 'village', kind: 'lens', verb: '망원경 설치', self: 1, desc: '고른 집에 누가 찾아왔는지 전부 봐.' },
  net: { name: '그물꾼', side: 'village', kind: 'net', verb: '그물 치기', self: 1, desc: '그 집에 온 한 명을 낚아. 능력은 실패하고, 아침에 모두 앞에서 흠뻑 젖어 있어.' },
  med: { name: '약초꾼', side: 'village', kind: 'med', verb: '약등 걸기', desc: '고른 집을 그날 밤 습격에서 지켜. 자기 집, 같은 집 연속은 안 돼.' },
  bell: { name: '종지기', side: 'village', kind: 'bell', verb: '종 달기', self: 1, desc: '그 집이 습격당하면 종이 울려서 마을 전체가 알게 돼.' },
  boat: { name: '종이배꾼', side: 'village', kind: 'boat', verb: '종이배 띄우기', desc: '종이배가 고른 주민을 따라가서 어디로 갔는지 알려줘.' },
  rope: { name: '밧줄꾼', side: 'village', kind: 'rope', verb: '배 묶기', desc: '고른 주민의 배를 묶어서 그날 밤 못 나가게 해.' },
  fog: { name: '안개귀신', side: 'ghost', kind: 'fog', verb: '안개 깔기', desc: '고른 집에 향초·망원경·종이배가 안 통하게 해. 습격 대신 쓰는 능력이야.' },
  weed: { name: '물풀귀신', side: 'ghost', kind: 'weed', verb: '물풀 묻히기', desc: '고른 집의 향초를 푸르게 타게 해서 누명을 씌워. 습격 대신 쓰는 능력이야.' },
  crate: { name: '폭죽장수', side: 'solo', kind: 'crate', verb: '폭죽 상자 설치', desc: '다른 집 절반 이상에 상자를 놓고 불을 붙이면 축제가 열려 혼자 승리해.' },
  raft: { name: '떠돌이', side: 'solo', kind: '', verb: '', desc: '투표로 뗏목에 태워지면 승리야. 밤에는 할 일이 없어.' },
};
const VILLAGE = ['candle', 'lens', 'net', 'med', 'bell', 'boat', 'rope'];
const ANIMALS = ['otter', 'frog', 'duck', 'cat', 'fox', 'rabbit', 'turtle', 'bear', 'raccoon', 'mouse', 'penguin', 'axolotl'];
const BOTS = ['보리', '콩이', '단추', '모찌', '도토리', '호두', '감자', '누룽지', '달래', '오디', '수수', '참깨'];
const LINES = ['어젯밤 다들 어디 갔었어?', '난 집에만 있었어.', '너무 조용한 사람이 수상해.', '젖은 사람 없어?', '일단 정보부터 모으자.', '난 진짜 마을 편이야!', '성급하게 태우지 말자.'];
const LIMITS = { n: [4, 12], ghosts: [0, 4], solos: [0, 2], night: [15, 90], day: [20, 240], vote: [10, 60] };

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const deal = (pool, n) => { let r = []; while (r.length < n) r = r.concat(shuffle(pool)); return r.slice(0, n); };
const autoGhosts = n => n < 7 ? 1 : n < 11 ? 2 : 3;

class Game {
  constructor(code, push, second = 1000) {
    Object.assign(this, { code, push, second, players: [], chat: [], phase: 'lobby', day: 0, dur: 0, end: 0, timers: [], seq: 0, nextId: 0,
      cfg: { n: 8, ghosts: 0, solos: 1, night: 30, day: 60, vote: 25, bots: true } });
  }
  P(id) { return this.players.find(p => p.id === id); }
  get alive() { return this.players.filter(p => p.alive); }
  side(p) { return ROLES[p.role]?.side; }

  join(name, animal, bot = false) {
    if (this.phase !== 'lobby') return { err: '이미 게임이 시작된 방이야.' };
    if (this.players.length >= this.cfg.n) return { err: '방이 꽉 찼어.' };
    const used = this.players.map(p => p.animal), free = ANIMALS.filter(a => !used.includes(a));
    const ids = this.players.map(p => p.seat);
    const p = { id: this.nextId++, seat: [...Array(12).keys()].find(i => !ids.includes(i)), name: String(name || '').trim().slice(0, 8) || '주민',
      animal: free.includes(animal) ? animal : pick(free), bot, on: true, alive: true };
    this.players.push(p);
    this.host ??= p.id;
    this.update();
    return { p };
  }
  leave(id) { // 대기실이면 제거, 게임 중이면 봇이 이어서 한다
    const p = this.P(id); if (!p) return;
    p.on = false;
    if (this.phase === 'lobby') this.players = this.players.filter(q => q !== p);
    if (this.host === id) this.host = this.players.find(q => q.on && !q.bot)?.id;
    this.update(); this.checkDone();
  }
  back(id) { const p = this.P(id); if (p) { p.on = true; this.host ??= id; this.update(); } }

  say(ch, text, from = null, to = null) { this.chat.push({ id: ++this.seq, ch, text, from, to }); if (this.chat.length > 300) this.chat.shift(); }
  update() { for (const p of this.players) if (!p.bot && p.on) this.push(p, this.view(p)); }

  view(me) {
    const all = !me.alive || this.phase === 'end', ghost = this.side(me) === 'ghost';
    const knows = p => all || p === me || !p.alive || (ghost && this.side(p) === 'ghost');
    return {
      code: this.code, me: me.id, host: this.host, cfg: this.cfg, phase: this.phase, day: this.day,
      dur: this.dur, left: Math.max(0, (this.end - Date.now()) / 1000),
      players: this.players.map(p => ({ id: p.id, seat: p.seat, name: p.name, animal: p.animal, bot: p.bot, on: p.on, alive: p.alive, wet: !!p.wet, done: this.phase === 'day' && !!p.ready, role: this.phase !== 'lobby' && knows(p) ? p.role : null })),
      act: me.act || null, ready: !!me.ready, lastMed: me.last, canLight: me.role === 'crate' && this.cratesReady(me), crateGoal: this.crateGoal(me),
      crates: me.role === 'crate' || all ? this.crates || [] : [],
      mates: ghost || all ? this.alive.filter(p => p !== me && this.side(p) === 'ghost' && p.act).map(p => ({ id: p.id, ...p.act })) : [],
      trips: this.phase === 'resolve' ? this.tripsFor(me, all, ghost) : [],
      deaths: this.phase === 'dawn' ? this.deaths : [], bells: this.phase === 'dawn' ? this.bells : [], saved: this.phase === 'dawn' && all ? this.saved : [],
      votes: this.phase === 'vote' || this.phase === 'exile' ? this.votes : {}, exiled: this.phase === 'exile' ? this.exiled : null,
      result: this.phase === 'end' ? this.result : null,
      chat: this.chat.filter(c => c.ch === 'all' || c.ch === 'sys' || c.to === me.id || (c.ch === 'ghost' && (ghost || all)) || (c.ch === 'dead' && all)).slice(-80),
    };
  }
  tripsFor(me, all, ghost) {
    const mine = this.trips.find(t => t.who === me.id && t.out === 'ok');
    return this.trips.flatMap(t => {
      if (all || t.who === me.id || (ghost && this.side(this.P(t.who)) === 'ghost')) return [t];
      const seen = mine && !this.fogged.includes(mine.to) && ((mine.kind === 'lens' && t.to === mine.to) || (mine.kind === 'boat' && t.who === mine.to));
      return seen && t.out !== 'roped' && t.to !== t.who ? [{ who: t.who, to: t.to, kind: '?', out: 'ok' }] : [];
    });
  }
  crateGoal(me) { return Math.ceil((this.alive.length - (me.alive ? 1 : 0)) / 2); }
  cratesReady(me) { return this.alive.filter(p => p !== me && this.crates?.includes(p.id)).length >= this.crateGoal(me); }

  cmd(id, m) {
    const p = this.P(id); if (!p || !m || typeof m !== 'object') return;
    if (m.t === 'cfg' && id === this.host && this.phase === 'lobby') {
      const L = LIMITS[m.k];
      if (m.k === 'bots') this.cfg.bots = !!m.v;
      else if (L && Object.hasOwn(LIMITS, m.k) && Number.isInteger(m.v)) this.cfg[m.k] = Math.min(L[1], Math.max(L[0], m.k === 'n' ? Math.max(m.v, this.players.length) : m.v));
    } else if (m.t === 'start' && id === this.host && this.phase === 'lobby') return this.start();
    else if (m.t === 'again' && id === this.host && this.phase === 'end') return this.toLobby();
    else if (m.t === 'chat') { if (!this.talk(p, m.text)) return; }
    else if (m.t === 'act' && this.phase === 'night' && p.alive) { if (!this.setAct(p, m.kind, m.to)) return; }
    else if (m.t === 'vote' && this.phase === 'vote' && p.alive && (m.to === -1 || (m.to !== id && this.P(m.to)?.alive))) this.votes[id] = m.to;
    else if (m.t === 'ready' && this.phase === 'day' && p.alive) p.ready = !p.ready;
    else return;
    this.update(); this.checkDone();
  }
  talk(p, text) {
    text = String(text ?? '').trim().slice(0, 120); if (!text) return false;
    const quiet = this.phase === 'night' || this.phase === 'resolve';
    const ch = this.phase === 'lobby' || this.phase === 'end' ? 'all' : !p.alive ? 'dead' : !quiet ? 'all' : this.side(p) === 'ghost' ? 'ghost' : null;
    if (ch) this.say(ch, text, p.id);
    return !!ch;
  }
  targets(p, kind) {
    const r = ROLES[p.role];
    if (kind === 'attack') return r.side === 'ghost' && this.day > 1 ? this.alive.filter(q => this.side(q) !== 'ghost') : [];
    if (!kind || kind !== r.kind) return [];
    return this.alive.filter(q => (r.self || q !== p) && !(kind === 'med' && q.id === p.last) && !(kind === 'crate' && this.crates.includes(q.id)));
  }
  setAct(p, kind, to) {
    if (kind === 'rest') p.act = { kind };
    else if (kind === 'light' && p.role === 'crate' && this.cratesReady(p)) p.act = { kind, to: p.id };
    else if (this.targets(p, kind).some(q => q.id === to)) {
      if (kind === 'attack') for (const q of this.alive) if (q !== p && q.act?.kind === 'attack') q.act = null; // 습격은 하룻밤 한 번, 마지막에 고른 귀신이 맡는다
      p.act = { kind, to };
    } else return false;
    return true;
  }
  checkDone() {
    const human = p => p.on && !p.bot, A = this.alive;
    if (this.phase === 'night' && A.every(p => p.act || (!p.on && !p.bot))) this.soon(1);
    if (this.phase === 'vote' && A.every(p => p.id in this.votes || (!p.on && !p.bot))) this.soon(1.5);
    if (this.phase === 'day' && A.some(human) && A.filter(human).every(p => p.ready)) this.soon(.5);
  }
  soon(s) { if (this.end - Date.now() > s * this.second) { clearTimeout(this.main); this.main = setTimeout(this.next, s * this.second); this.dur -= (this.end - Date.now()) / 1000 - s; this.end = Date.now() + s * this.second; this.update(); } }

  go(phase, dur, next) {
    this.stop(); this.phase = phase; this.dur = dur; this.next = next; this.end = Date.now() + dur * this.second;
    if (next) this.main = setTimeout(next, dur * this.second);
    this.update();
    if (['night', 'day', 'vote'].includes(phase)) for (const p of this.alive) if (p.bot || !p.on) this.bot(p, phase);
  }
  stop() { clearTimeout(this.main); this.timers.forEach(clearTimeout); this.timers = []; }
  later(s, f) { this.timers.push(setTimeout(f, s * this.second)); }

  start() {
    const c = this.cfg;
    if (c.bots) for (const name of shuffle(BOTS.filter(b => !this.players.some(p => p.name === b)))) if (this.players.length < c.n) this.join(name, null, true);
    const n = this.players.length;
    if (n < 4) { this.say('sys', '최소 4명이 필요해. 봇 채우기를 켜거나 친구를 더 불러줘.'); return this.update(); }
    const g = Math.min(c.ghosts || autoGhosts(n), Math.floor((n - 1) / 2)), s = Math.min(c.solos, Math.max(0, n - 2 * g - 1));
    const roles = shuffle([...deal(['fog', 'weed'], g), ...deal(['crate', 'raft'], s), ...deal(VILLAGE, n - g - s)]);
    this.players.forEach((p, i) => Object.assign(p, { role: roles[i], alive: true, act: null, ready: false, wet: false, last: null, won: false, sus: null }));
    Object.assign(this, { day: 0, crates: [], chat: [], claim: null, result: null, votes: {} });
    this.say('sys', `주민 ${n}명 중 물귀신 ${g}명, 외톨이 ${s}명이 숨어 있어.`);
    this.night();
  }
  toLobby() { this.stop(); this.players = this.players.filter(p => p.on && !p.bot); for (const p of this.players) Object.assign(p, { alive: true, role: null, wet: false, act: null }); this.chat = []; this.day = 0; this.go('lobby', 0); }

  night() {
    this.day++; this.claim = null;
    for (const p of this.players) Object.assign(p, { act: null, ready: false, wet: false });
    this.say('sys', this.day === 1 ? '첫째 밤이야. 첫날은 습격이 없어.' : `${this.day}일째 밤이 왔어.`);
    this.go('night', this.hurry(this.cfg.night), () => this.resolve());
  }
  hurry(s) { return this.alive.some(p => p.on && !p.bot) ? s : Math.min(s, 12); }

  resolve() {
    const trips = this.trips = this.alive.filter(p => p.act && p.act.kind !== 'rest').map(p => ({ who: p.id, to: p.act.to, kind: p.act.kind, out: 'ok' }));
    const tell = (id, text) => this.say('me', text, null, id), nm = id => this.P(id).name;
    const ok = k => trips.filter(t => t.kind === k && t.out === 'ok');
    const to = k => ok(k).map(t => t.to);
    // 1 밧줄 → 2 그물 → 3 설치 → 4 습격 → 5 정보
    const roped = to('rope');
    for (const t of trips) if (roped.includes(t.who) && t.kind !== 'rope' && (t.to !== t.who || t.kind === 'light')) { t.out = 'roped'; tell(t.who, '배가 묶여 있어서 아무 데도 못 갔어.'); }
    for (const t of ok('net')) {
      const v = pick(trips.filter(x => x.to === t.to && x.who !== x.to && x.out === 'ok' && !['rope', 'net'].includes(x.kind)));
      if (v) { v.out = 'netted'; this.P(v.who).wet = true; tell(v.who, '그물에 걸려 물에 빠졌어. 능력은 실패!'); }
      tell(t.who, v ? '그물에 누가 걸렸어! 아침에 젖은 주민을 찾아봐.' : '그물은 텅 비어 있었어.');
    }
    this.fogged = to('fog');
    const weed = to('weed'), med = to('med'), bell = to('bell');
    for (const t of ok('med')) this.P(t.who).last = t.to;
    for (const p of this.alive) if (p.role === 'med' && !ok('med').some(t => t.who === p.id)) p.last = null;
    this.crates.push(...to('crate').filter(h => !this.crates.includes(h)));
    this.deaths = []; this.bells = []; this.saved = [];
    for (const t of ok('attack')) {
      if (bell.includes(t.to)) this.bells.push(t.to);
      if (med.includes(t.to)) { this.saved.push(t.to); tell(t.to, '밤에 습격당했지만 약등이 지켜줬어.'); tell(t.who, `${nm(t.to)}네 약등 때문에 실패했어.`); }
      else this.deaths.push(t.to);
    }
    for (const t of ok('med')) if (this.saved.includes(t.to)) tell(t.who, `네 약등이 ${nm(t.to)}을(를) 살렸어!`);
    const visitors = h => trips.filter(x => x.to === h && x.who !== h && x.out !== 'roped');
    for (const t of trips) {
      if (t.out !== 'ok' || !['candle', 'lens', 'boat'].includes(t.kind)) continue;
      const w = nm(t.to), me = this.P(t.who);
      if (this.fogged.includes(t.to)) { tell(t.who, `${w}네는 안개가 짙어서 아무것도 못 봤어.`); continue; }
      if (t.kind === 'candle') {
        const blue = this.side(this.P(t.to)) === 'ghost' || weed.includes(t.to);
        if (blue) me.sus = t.to;
        tell(t.who, `${w}네 향초가 ${blue ? '푸르게 탔어. 물귀신일지도!' : '붉게 탔어. 물귀신은 아니야.'}`);
      } else if (t.kind === 'lens') {
        const v = shuffle(visitors(t.to).filter(x => x.who !== t.who).map(x => nm(x.who)));
        tell(t.who, `${w}네 방문자: ${v.join(', ') || '없음'}`);
      } else {
        const x = trips.find(x => x.who === t.to && x.out !== 'roped' && x.to !== x.who);
        tell(t.who, x ? `${w}은(는) ${nm(x.to)}네로 갔어.` : `${w}은(는) 집에 있었어.`);
      }
    }
    const fest = ok('light')[0];
    this.go('resolve', 9.5, () => fest ? this.finish('solo', [fest.who], '폭죽 축제가 열렸다!', 'festival') : this.dawn());
  }
  dawn() {
    for (const id of this.deaths) { const p = this.P(id); p.alive = false; this.say('sys', `${p.name}네 등불이 꺼졌어. 직업은 ${ROLES[p.role].name}.`); }
    if (!this.deaths.length) this.say('sys', '밤사이 모두 무사했어.');
    for (const id of this.bells) this.say('sys', `밤에 ${this.P(id).name}네 종이 울렸어!`);
    const wet = this.alive.filter(p => p.wet).map(p => p.name);
    if (wet.length) this.say('sys', `${wet.join(', ')} 흠뻑 젖어 있네?`);
    const c = this.alive.filter(p => this.crates.includes(p.id)).length;
    if (c) this.say('sys', `마을에서 화약 냄새가 나. 숨겨진 상자 ${c}개.`);
    this.go('dawn', 6, () => this.over() || this.go('day', this.hurry(this.cfg.day), () => { this.votes = {}; this.go('vote', this.hurry(this.cfg.vote), () => this.exile()); }));
  }
  exile() {
    const count = {}; for (const v of Object.values(this.votes)) count[v] = (count[v] || 0) + 1;
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]);
    this.exiled = top[0] && +top[0][0] !== -1 && top[0][1] !== top[1]?.[1] ? +top[0][0] : null;
    if (this.exiled === null) { this.say('sys', '의견이 모이지 않아 아무도 떠나지 않았어.'); return this.go('exile', 3.5, () => this.night()); }
    const p = this.P(this.exiled); p.alive = false; if (p.role === 'raft') p.won = true;
    this.say('sys', `${p.name}이(가) 뗏목에 실려 떠났어. 직업은 ${ROLES[p.role].name}.`);
    this.go('exile', 8, () => this.over() || this.night());
  }
  over() {
    const g = this.alive.filter(p => this.side(p) === 'ghost').length, rest = this.alive.length - g;
    if (g && g < rest) return false;
    const side = g ? 'ghost' : 'village';
    this.finish(side, this.players.filter(p => this.side(p) === side).map(p => p.id), g ? '마을이 물에 잠겼다' : '안개가 걷혔다', side);
    return true;
  }
  finish(side, ids, title, look) { this.result = { side, title, look, ids: [...new Set([...ids, ...this.players.filter(p => p.won).map(p => p.id)])] }; this.say('sys', title); this.go('end', 0); }

  bot(p, phase) {
    const wait = 1.5 + Math.random() * 5;
    if (phase === 'night') this.later(wait, () => {
      const r = ROLES[p.role], mateHits = this.alive.some(q => q !== p && q.act?.kind === 'attack');
      const kind = p.role === 'crate' && this.cratesReady(p) ? 'light' : r.side === 'ghost' && this.day > 1 && !mateHits ? 'attack' : r.kind;
      const t = pick(this.targets(p, kind));
      this.cmd(p.id, { t: 'act', kind: t || kind === 'light' ? kind : 'rest', to: t?.id });
    });
    if (phase === 'day') this.later(wait * 2, () => {
      const s = p.sus !== null && this.P(p.sus)?.alive ? this.P(p.sus) : null;
      if (s) { this.claim = s.id; this.talk(p, `내 향초가 ${s.name}네에서 푸르게 탔어!`); } else if (Math.random() < .5) this.talk(p, pick(LINES)); else return;
      this.update();
    });
    if (phase === 'vote') this.later(wait, () => {
      const can = this.alive.filter(q => q !== p && !(this.side(p) === 'ghost' && this.side(q) === 'ghost')), has = id => can.some(q => q.id === id);
      const wet = pick(can.filter(q => q.wet)), lead = pick(Object.values(this.votes).filter(has));
      const to = has(p.sus) ? p.sus : has(this.claim) && Math.random() < .8 ? this.claim : wet && Math.random() < .5 ? wet.id : lead !== undefined && Math.random() < .5 ? lead : Math.random() < .35 ? -1 : pick(can).id;
      this.cmd(p.id, { t: 'vote', to });
    });
  }
}
const api = { Game, ROLES, ANIMALS, LIMITS, autoGhosts };
if (typeof module !== 'undefined') module.exports = api; else root.Mist = api;
})(globalThis);
