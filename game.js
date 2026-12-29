// 물안개 마을 규칙 엔진. 서버(server.js)와 브라우저(혼자 연습)가 같이 쓴다.
(function (root) {
const ROLES = {
  candle: { name: '탐정', side: 'village', kind: 'candle', verb: '조사하기', desc: '밤마다 한 명을 골라 악당인지 아닌지 알아내.',
    how: '고른 집에 촛불을 켜. 불이 푸르면 악당, 붉으면 악당이 아니야. 중립은 붉게 나와. 누명꾼이 손댄 집은 악당이 아니어도 푸르게 나오고, 연막이 깔린 집은 결과를 못 봐.', tip: '푸른 불이 한 번 나왔다고 확신하지 마. 다음 날 밤 한 번 더 조사하면 누명인지 가려낼 수 있어.' },
  lens: { name: '파수꾼', side: 'village', kind: 'lens', verb: '망원경 설치', self: 1, desc: '고른 집에 밤새 누가 찾아왔는지 이름을 전부 봐.',
    how: '자기 집에도 설치할 수 있어. 누가 왔는지만 나오고 무슨 일을 했는지는 안 나와. 연막이 깔리면 아무것도 못 봐. 묶여서 못 나간 사람은 안 나와.', tip: '습격당할 것 같은 집을 지켜봐. 그 집 주인이 쓰러지면 방문자 중에 범인이 있어.' },
  net: { name: '함정꾼', side: 'village', kind: 'net', verb: '그물 설치', self: 1, desc: '고른 집에 그물을 쳐서 찾아온 한 명을 붙잡아.',
    how: '여러 명이 오면 그중 한 명만 무작위로 걸려. 걸린 사람은 그날 밤 능력도 습격도 실패하고, 아침에 흠뻑 젖은 모습으로 모두에게 드러나. 경비원과 다른 함정꾼은 안 걸려. 자기 집에도 칠 수 있어.', tip: '젖은 사람이 꼭 악당은 아니야. 의사나 탐정이 걸렸을 수도 있으니 어디에 왜 갔는지 물어봐.' },
  med: { name: '의사', side: 'village', kind: 'med', verb: '보호하기', desc: '고른 집 주민을 그날 밤 습격에서 살려.',
    how: '약등을 걸어두면 습격이 와도 무사해. 자기 자신은 못 지키고, 같은 사람을 이틀 연속으로 지킬 수도 없어. 살려내면 너와 그 주민에게만 알려줘.', tip: '직업을 밝힌 탐정처럼 악당이 노릴 만한 사람을 지켜.' },
  bell: { name: '종지기', side: 'village', kind: 'bell', verb: '경보종 설치', self: 1, desc: '고른 집이 습격당하면 마을 전체에 종이 울려.',
    how: '의사가 살려내서 아무도 안 쓰러져도 종은 울려. 습격을 막아주지는 않아. 자기 집에도 달 수 있고, 하룻밤만 유지돼.', tip: '아무도 안 쓰러졌는데 종이 울렸다면 의사가 막은 거야. 그 집 주인은 악당이 아니라는 증거가 돼.' },
  boat: { name: '미행꾼', side: 'village', kind: 'boat', verb: '미행하기', desc: '고른 사람이 밤에 누구 집에 갔는지 알아내.',
    how: '종이배를 띄워 뒤를 밟아. 집에 있었거나 묶여 있었으면 "집에 있었어"라고 나와. 무엇을 했는지는 안 나오고, 그 사람 집에 연막이 깔리면 실패해.', tip: '습격당한 집에 간 사람을 찾으면 큰 단서야. 낮에 한 말과 실제로 간 곳이 다른지도 확인해봐.' },
  rope: { name: '경비원', side: 'village', kind: 'rope', verb: '가두기', desc: '고른 사람이 그날 밤 집 밖으로 못 나가게 해.',
    how: '배를 묶어서 남의 집에 가는 능력과 습격을 전부 막아. 폭죽장수가 불을 붙이는 것도 막아. 자기 집에 설치하는 건 못 막고, 다른 경비원에게는 안 통해.', tip: '누군가를 가둔 밤에 습격이 없었다면 그 사람을 의심해볼 만해. 단, 의사가 막았을 수도 있어.' },
  fog: { name: '연막꾼', side: 'ghost', kind: 'fog', verb: '연막 치기', desc: '고른 집을 연막으로 덮어서 마을의 정보 수집을 막아.',
    how: '그 집에서는 탐정, 파수꾼, 미행꾼이 아무 결과도 못 얻어. 의사, 경보종, 그물은 못 막아. 습격을 맡은 밤에는 연막을 못 써.', tip: '동료가 습격할 집에 연막을 치면 파수꾼이 봐도 안 들켜.' },
  weed: { name: '누명꾼', side: 'ghost', kind: 'weed', verb: '누명 씌우기', desc: '고른 사람이 탐정에게 악당으로 보이게 해.',
    how: '그날 밤 그 집을 조사하면 무조건 푸른 불이 나와. 하룻밤만 유지되고, 탐정이 조사하지 않으면 효과가 없어. 습격을 맡은 밤에는 못 써.', tip: '낮에 의심받은 사람에게 써. 탐정이 확인하러 갈 확률이 높아.' },
  crate: { name: '폭죽장수', side: 'solo', kind: 'crate', verb: '폭죽 상자 설치', desc: '집마다 폭죽을 숨겨두고 한꺼번에 터뜨리면 혼자 이겨.',
    how: '하룻밤에 한 집씩 설치해. 살아있는 다른 집 절반 이상에 놓으면 불 붙이기 버튼이 켜져. 상자는 계속 남지만 아침마다 상자 개수가 모두에게 알려져. 불 붙이는 밤에 갇히면 실패해.', tip: '필요한 개수가 되면 바로 터뜨려. 끌수록 의심받아.' },
  raft: { name: '광대', side: 'solo', kind: '', verb: '', desc: '투표로 쫓겨나면 이겨. 일부러 의심을 사.',
    how: '밤 능력은 없으니 "오늘 밤은 쉬기"를 눌러. 쫓겨나도 게임은 계속되고, 끝날 때 이긴 팀과 함께 승자로 나와. 습격당해 쓰러지면 못 이겨.', tip: '대놓고 보내달라고 하면 들켜. 말을 살짝 바꾸거나 거짓 직업을 대봐.' },
};
const SIDES = {
  village: { name: '마을', goal: '투표로 악당을 전부 쫓아내면 승리' },
  ghost: { name: '악당', goal: '살아있는 악당 수가 나머지와 같거나 많아지면 승리', more: '악당끼리는 서로 알고 밤에 채팅할 수 있어. 둘째 밤부터 능력 대신 습격을 고를 수 있는데, 팀 전체에서 하룻밤에 한 번이고 마지막에 고른 사람이 맡아.' },
  solo: { name: '중립', goal: '어느 편도 아니고 자기 목표를 이루면 승리' },
};
const FATES = { wave: '큰 파도에 휩쓸려 갔어', weed: '물풀에 발목이 감겨 끌려갔어', bubble: '거대한 물방울에 갇혀 날아갔어', whirl: '소용돌이에 빙글빙글 빨려 들어갔어', ice: '꽁꽁 얼어서 둥둥 떠내려갔어' };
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
      players: this.players.map(p => ({ id: p.id, seat: p.seat, name: p.name, animal: p.animal, bot: p.bot, on: p.on, alive: p.alive, wet: !!p.wet, fate: this.phase === 'dawn' && this.deaths.includes(p.id) ? p.fate : null, done: this.phase === 'day' && !!p.ready, role: this.phase !== 'lobby' && knows(p) ? p.role : null })),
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
    this.say('sys', `주민 ${n}명 중 악당 ${g}명, 중립 ${s}명이 숨어 있어.`);
    this.night();
  }
  toLobby() { this.stop(); this.players = this.players.filter(p => p.on && !p.bot); for (const p of this.players) Object.assign(p, { alive: true, role: null, wet: false, act: null }); this.chat = []; this.day = 0; this.go('lobby', 0); }

  night() {
    this.day++; this.claim = null;
    for (const p of this.players) Object.assign(p, { act: null, ready: false, wet: false });
    this.say('sys', this.day === 1 ? '첫째 밤이야. 첫날은 습격이 없어.' : `${this.day}일째 밤이 왔어.`);
    this.go('night', this.hurry(this.cfg.night) + (this.day === 1 ? 5 : 0), // 첫날은 직업 카드 읽는 시간을 더 준다
      () => this.resolve());
  }
  hurry(s) { return this.alive.some(p => p.on && !p.bot) ? s : Math.min(s, 12); }

  resolve() {
    const trips = this.trips = this.alive.filter(p => p.act && p.act.kind !== 'rest').map(p => ({ who: p.id, to: p.act.to, kind: p.act.kind, out: 'ok' }));
    const tell = (id, text) => this.say('me', text, null, id), nm = id => this.P(id).name;
    const ok = k => trips.filter(t => t.kind === k && t.out === 'ok');
    const to = k => ok(k).map(t => t.to);
    // 1 밧줄 → 2 그물 → 3 설치 → 4 습격 → 5 정보
    const roped = to('rope');
    for (const t of trips) if (roped.includes(t.who) && t.kind !== 'rope' && (t.to !== t.who || t.kind === 'light')) { t.out = 'roped'; tell(t.who, '경비원이 배를 묶어서 아무 데도 못 갔어.'); }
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
      if (med.includes(t.to)) { this.saved.push(t.to); tell(t.to, '밤에 습격당했지만 의사가 지켜줬어.'); tell(t.who, `${nm(t.to)}네 집은 의사가 지키고 있어서 습격에 실패했어.`); }
      else this.deaths.push(t.to);
    }
    for (const t of ok('med')) if (this.saved.includes(t.to)) tell(t.who, `네가 지킨 덕분에 ${nm(t.to)}이(가) 습격에서 살았어!`);
    const visitors = h => trips.filter(x => x.to === h && x.who !== h && x.out !== 'roped');
    for (const t of trips) {
      if (t.out !== 'ok' || !['candle', 'lens', 'boat'].includes(t.kind)) continue;
      const w = nm(t.to), me = this.P(t.who);
      if (this.fogged.includes(t.to)) { tell(t.who, `${w}네는 연막이 짙어서 아무것도 못 알아냈어.`); continue; }
      if (t.kind === 'candle') {
        const blue = this.side(this.P(t.to)) === 'ghost' || weed.includes(t.to);
        if (blue) me.sus = t.to;
        tell(t.who, `${w} 조사 결과: ${blue ? '푸른 불! 악당으로 보여.' : '붉은 불. 악당이 아니야.'}`);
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
    for (const id of this.deaths) { const p = this.P(id); p.alive = false; p.fate = pick(Object.keys(FATES)); this.say('sys', `${p.name}: ${FATES[p.fate]}. 직업은 ${ROLES[p.role].name}.`); }
    if (!this.deaths.length) this.say('sys', '밤사이 모두 무사했어.');
    for (const id of this.bells) this.say('sys', `밤에 ${this.P(id).name}네 종이 울렸어!`);
    const wet = this.alive.filter(p => p.wet).map(p => p.name);
    if (wet.length) this.say('sys', `${wet.join(', ')} 흠뻑 젖어 있네?`);
    const c = this.alive.filter(p => this.crates.includes(p.id)).length;
    if (c) this.say('sys', `마을에서 화약 냄새가 나. 숨겨진 상자 ${c}개.`);
    this.go('dawn', this.deaths.length ? 8 : 5, () => this.over() || this.go('day', this.hurry(this.cfg.day), () => { this.votes = {}; this.go('vote', this.hurry(this.cfg.vote), () => this.exile()); }));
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
      if (s) { this.claim = s.id; this.talk(p, `나 탐정인데 ${s.name} 조사했더니 악당으로 나왔어!`); } else if (Math.random() < .5) this.talk(p, pick(LINES)); else return;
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
const api = { Game, ROLES, SIDES, FATES, ANIMALS, LIMITS, autoGhosts };
if (typeof module !== 'undefined') module.exports = api; else root.Mist = api;
})(globalThis);
