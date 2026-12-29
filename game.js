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
  guard: { name: '문지기', side: 'village', kind: 'guard', verb: '대신 막아서기', desc: '고른 집 앞을 지키다가 습격이 오면 그 사람 대신 쓰러져.',
    how: '자기 집은 못 지켜. 의사가 같이 지키고 있으면 아무도 안 쓰러져. 갇히거나 그물에 걸리면 못 막아. 막아선 사실은 지켜준 사람에게만 알려줘.', tip: '정체가 확인된 탐정처럼 꼭 살려야 할 사람을 지켜.' },
  haunted: { name: '홀린 주민', side: 'village', kind: '', verb: '', desc: '안개에 홀려서 다른 직업인 줄 알고 있었어. 능력은 전부 가짜였어.',
    how: '시작할 때 다른 마을 직업 카드를 받아. 똑같이 행동하지만 효과가 없고, 정보는 엉터리로 나와. 셋째 날 아침에 안개에서 깨어나 진짜 정체를 알게 돼.', tip: '깨어나면 그동안 말한 정보가 가짜였다고 빨리 알려줘.' },
  fog: { name: '연막꾼', side: 'ghost', kind: 'fog', verb: '연막 치기', desc: '고른 집을 연막으로 덮어서 마을의 정보 수집을 막아.',
    how: '그 집에서는 탐정, 파수꾼, 미행꾼이 아무 결과도 못 얻어. 의사, 경보종, 그물은 못 막아. 습격을 맡은 밤에는 연막을 못 써.', tip: '동료가 습격할 집에 연막을 치면 파수꾼이 봐도 안 들켜.' },
  weed: { name: '누명꾼', side: 'ghost', kind: 'weed', verb: '누명 씌우기', desc: '고른 사람이 탐정에게 악당으로 보이게 해.',
    how: '그날 밤 그 집을 조사하면 무조건 푸른 불이 나와. 하룻밤만 유지되고, 탐정이 조사하지 않으면 효과가 없어. 습격을 맡은 밤에는 못 써.', tip: '낮에 의심받은 사람에게 써. 탐정이 확인하러 갈 확률이 높아.' },
  gull: { name: '도둑갈매기', side: 'ghost', kind: 'steal', verb: '물건 훔치기', desc: '고른 집에 그날 밤 설치된 물건을 훔쳐.',
    how: '약등, 경보종, 그물, 망원경이 효과를 못 내고, 폭죽 상자도 사라져. 그물에 걸리지 않아. 주인은 도둑맞은 걸 알게 돼. 습격을 맡은 밤에는 못 써.', tip: '동료가 습격할 집을 먼저 털면 의사가 지켜도 소용없어.' },
  sniper: { name: '저격수', side: 'ghost', kind: '', verb: '', min: 8, desc: '낮 토론 중에 한 명의 직업을 맞히면 그 사람을 탈락시켜.',
    how: '커다란 물풍선 새총을 쏴. 틀리면 네가 탈락해. 하루에 한 번, 한 게임에 두 번까지 쏠 수 있고 진짜 직업을 맞혀야 해. 밤에는 습격만 할 수 있어. 8명 이상일 때만 나와.', tip: '직업을 스스로 밝힌 사람을 노려. 홀린 주민이면 빗나가니 조심해.' },
  crate: { name: '폭죽장수', side: 'solo', kind: 'crate', verb: '폭죽 상자 설치', desc: '집마다 폭죽을 숨겨두고 한꺼번에 터뜨리면 혼자 이겨.',
    how: '하룻밤에 한 집씩 설치해. 살아있는 다른 집 절반 이상에 놓으면 불 붙이기 버튼이 켜져. 상자는 계속 남지만 아침마다 상자 개수가 모두에게 알려져. 불 붙이는 밤에 갇히면 실패해.', tip: '필요한 개수가 되면 바로 터뜨려. 끌수록 의심받아.' },
  raft: { name: '광대', side: 'solo', kind: '', verb: '', desc: '투표로 쫓겨나면 이겨. 일부러 의심을 사.',
    how: '밤 능력은 없어서 자동으로 쉬어. 쫓겨나도 게임은 계속되고, 끝날 때 이긴 팀과 함께 승자로 나와. 습격당해 쓰러지면 못 이겨.', tip: '대놓고 보내달라고 하면 들켜. 말을 살짝 바꾸거나 거짓 직업을 대봐.' },
};
const SIDES = {
  village: { name: '마을', goal: '투표로 악당을 전부 쫓아내면 승리' },
  ghost: { name: '악당', goal: '살아있는 악당 수가 나머지와 같거나 많아지면 승리', more: '악당끼리는 서로 알고 밤에 채팅할 수 있어. 둘째 밤부터 능력 대신 습격을 고를 수 있는데, 팀 전체에서 하룻밤에 한 번이고 마지막에 고른 사람이 맡아.' },
  solo: { name: '중립', goal: '어느 편도 아니고 자기 목표를 이루면 승리' },
};
const FATES = { wave: '큰 파도에 휩쓸려 갔어', weed: '물풀에 발목이 감겨 끌려갔어', bubble: '거대한 물방울에 갇혀 날아갔어', whirl: '소용돌이에 빙글빙글 빨려 들어갔어', ice: '꽁꽁 얼어서 둥둥 떠내려갔어' };
const WEATHER = { clear: { name: '맑음' }, fog: { name: '짙은 안개', desc: '탐정, 파수꾼, 미행꾼이 아무것도 알아내지 못해.' }, moon: { name: '보름달', desc: '밤사이 자기 집에 몇 명이 왔는지 모두가 알게 돼.' }, storm: { name: '폭풍', desc: '배 한 척이 엉뚱한 집으로 떠내려가.' } };
const TITLES = { vote: ['의심의 별', '#표를 받았어'], net: ['물에 젖은 단골', '그물에 #번 걸렸어'], guest: ['인기 맛집', '손님이 #명 왔어'], trip: ['밤마실 대장', '밤에 #번 나갔어'], chat: ['광장의 확성기', '#번 말했어'] };
const VILLAGE = ['candle', 'lens', 'net', 'med', 'bell', 'boat', 'rope', 'guard'];
const ANIMALS = ['otter', 'frog', 'duck', 'cat', 'fox', 'rabbit', 'turtle', 'bear', 'raccoon', 'mouse', 'penguin', 'axolotl'];
const BOTS = ['보리', '콩이', '단추', '모찌', '도토리', '호두', '감자', '누룽지', '달래', '오디', '수수', '참깨'];
const LINES = ['어젯밤 다들 어디 갔었어?', '난 집에만 있었어.', '너무 조용한 사람이 수상해.', '젖은 사람 없어?', '일단 정보부터 모으자.', '난 진짜 마을 편이야!', '성급하게 태우지 말자.'];
const LIMITS = { n: [4, 12], ghosts: [0, 4], solos: [0, 2], night: [15, 90], day: [20, 240], vote: [10, 60] };

const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const deal = (pool, n, more = pool) => { let r = shuffle(pool); while (r.length < n) r = r.concat(shuffle(more)); return r.slice(0, n); };
const autoGhosts = n => n < 8 ? 1 : n < 12 ? 2 : 3; // 봇전 승률로 맞춘 값

class Game {
  constructor(code, push, second = 1000) {
    Object.assign(this, { code, push, second, players: [], watchers: [], chat: [], phase: 'lobby', day: 0, dur: 0, end: 0, timers: [], seq: 0, nextId: 0,
      cfg: { n: 8, ghosts: 0, solos: 1, night: 30, day: 60, vote: 25, bots: true, open: false, weather: true, reveal: 2 } });
  }
  P(id) { return this.players.find(p => p.id === id); }
  get alive() { return this.players.filter(p => p.alive); }
  side(p) { return ROLES[p.role]?.side; }
  face(p) { return p.mask || p.role; } // 본인이 알고 있는 직업
  who(id) { return this.P(id) || this.watchers.find(w => w.id === id); }
  watch(name) {
    if (this.watchers.length >= 20) return { err: '관전 자리가 꽉 찼어.' };
    const p = { id: this.nextId++, name: String(name || '').trim().slice(0, 8) || '관전자', on: true, watch: true };
    this.watchers.push(p); this.update(); return { p };
  }

  join(name, animal, bot = false, id = this.nextId++) {
    if (this.phase !== 'lobby') return { err: '이미 게임이 시작된 방이야.' };
    if (this.players.length >= this.cfg.n) return { err: '방이 꽉 찼어.' };
    const used = this.players.map(p => p.animal), free = ANIMALS.filter(a => !used.includes(a));
    const ids = this.players.map(p => p.seat);
    const p = { id, seat: [...Array(12).keys()].find(i => !ids.includes(i)), name: String(name || '').trim().slice(0, 8) || '주민',
      animal: free.includes(animal) ? animal : pick(free), bot, on: true, alive: true };
    this.players.push(p);
    this.host ??= p.id;
    this.update();
    return { p };
  }
  leave(id) {
    if (this.watchers.some(w => w.id === id)) { this.watchers = this.watchers.filter(w => w.id !== id); return this.update(); }
    // 대기실이면 제거, 게임 중이면 봇이 이어서 한다
    const p = this.P(id); if (!p) return;
    p.on = false;
    if (this.phase === 'lobby') this.players = this.players.filter(q => q !== p);
    if (this.host === id) this.host = this.players.find(q => q.on && !q.bot)?.id;
    this.update(); this.checkDone();
  }
  back(id) { const p = this.who(id); if (p) { p.on = true; if (!p.watch) this.host ??= id; this.update(); } }

  say(ch, text, from = null, to = null) { this.chat.push({ id: ++this.seq, ch, text, from, to }); if (this.chat.length > 300) this.chat.shift(); }
  update() { for (const p of [...this.players, ...this.watchers]) if (!p.bot && p.on) this.push(p, this.view(p)); }

  view(me) {
    const all = this.phase === 'end' || (me.watch ? this.cfg.open : !me.alive), ghost = this.side(me) === 'ghost';
    const knows = p => all || p === me || (!p.alive && this.cfg.reveal === 2) || (ghost && this.side(p) === 'ghost');
    return {
      code: this.code, me: me.id, gid: this.gid, watch: !!me.watch, watchers: this.watchers.length, weather: this.phase === 'lobby' ? 'clear' : this.weather, will: me.will || '', history: this.phase === 'end' ? this.history : [], absent: ghost && this.phase !== 'lobby' ? this.absent : null, shots: me.role === 'sniper' ? 2 - me.shots : 0, shotToday: me.shotDay === this.day, splash: this.phase === 'splash' ? this.splash : null, resumed: this.resumed,
      host: this.host, cfg: this.cfg, phase: this.phase, day: this.day,
      dur: this.dur, left: Math.max(0, (this.end - Date.now()) / 1000),
      players: this.players.map(p => ({ id: p.id, seat: p.seat, name: p.name, animal: p.animal, bot: p.bot, on: p.on, alive: p.alive, wet: !!p.wet, team: !p.alive && this.phase !== 'lobby' && this.cfg.reveal ? this.side(p) : null, fate: this.phase === 'dawn' && this.deaths.includes(p.id) ? p.fate : null, done: this.phase === 'day' && !!p.ready, role: this.phase !== 'lobby' && knows(p) ? (p === me && !all ? this.face(p) : p.role) : null })),
      act: me.act || null, ready: !!me.ready, lastMed: me.last, canLight: me.role === 'crate' && this.cratesReady(me), crateGoal: this.crateGoal(me),
      crates: me.role === 'crate' || all ? this.crates || [] : [],
      mates: ghost || all ? this.alive.filter(p => p !== me && this.side(p) === 'ghost' && p.act).map(p => ({ id: p.id, ...p.act })) : [],
      trips: this.phase === 'resolve' ? this.tripsFor(me, all, ghost) : [],
      deaths: this.phase === 'dawn' ? this.deaths : [], bells: this.phase === 'dawn' ? this.bells : [], saved: this.phase === 'dawn' && all ? this.saved : [],
      votes: this.phase === 'vote' || this.phase === 'exile' ? this.votes : {}, exiled: this.phase === 'exile' ? this.exiled : null,
      result: this.phase === 'end' ? this.result : null,
      chat: this.chat.filter(c => c.ch === 'all' || c.ch === 'sys' || c.to === me.id || (c.ch === 'ghost' && (ghost || all)) || (c.ch === 'dead' && all && !me.watch) || (c.ch === 'watch' && me.watch)).slice(-80),
    };
  }
  tripsFor(me, all, ghost) {
    const mine = this.trips.find(t => t.who === me.id && t.out === 'ok' && me.role !== 'haunted'); // 홀린 주민에게는 진짜 정보를 안 보낸다
    return this.trips.flatMap(t => {
      if (all || t.who === me.id || (ghost && this.side(this.P(t.who)) === 'ghost')) return [t];
      const seen = mine && !this.fogged.includes(mine.to) && ((mine.kind === 'lens' && t.to === mine.to) || (mine.kind === 'boat' && t.who === mine.to));
      return seen && t.out !== 'roped' && t.to !== t.who ? [{ who: t.who, to: t.to, kind: '?', out: 'ok' }] : [];
    });
  }
  crateGoal(me) { return Math.ceil((this.alive.length - (me.alive ? 1 : 0)) / 2); }
  cratesReady(me) { return this.alive.filter(p => p !== me && this.crates?.includes(p.id)).length >= this.crateGoal(me); }

  cmd(id, m) {
    const w = this.watchers.find(w => w.id === id);
    if (w && m && typeof m === 'object') {
      if (m.t === 'chat') { const text = String(m.text ?? '').trim().slice(0, 120); if (text) { this.say('watch', `${w.name}: ${text}`); this.update(); } }
      if (m.t === 'sit' && this.phase === 'lobby') { const r = this.join(w.name, m.animal, false, id); if (r.p) { this.watchers = this.watchers.filter(x => x !== w); this.update(); } }
      return;
    }
    const p = this.P(id); if (!p || !m || typeof m !== 'object') return;
    if (m.t === 'cfg' && id === this.host && this.phase === 'lobby') {
      const L = LIMITS[m.k];
      if (['bots', 'open', 'weather'].includes(m.k)) this.cfg[m.k] = !!m.v;
      else if (m.k === 'reveal' && [0, 1, 2].includes(m.v)) this.cfg.reveal = m.v;
      else if (L && Object.hasOwn(LIMITS, m.k) && Number.isInteger(m.v)) this.cfg[m.k] = Math.min(L[1], Math.max(L[0], m.k === 'n' ? Math.max(m.v, this.players.length) : m.v));
    } else if (m.t === 'start' && id === this.host && this.phase === 'lobby') return this.start();
    else if (m.t === 'again' && id === this.host && this.phase === 'end') return this.toLobby();
    else if (m.t === 'chat') { if (!this.talk(p, m.text)) return; }
    else if (m.t === 'act' && this.phase === 'night' && p.alive) { if (!this.setAct(p, m.kind, m.to)) return; }
    else if (m.t === 'vote' && this.phase === 'vote' && p.alive && (m.to === -1 || (m.to !== id && this.P(m.to)?.alive))) this.votes[id] = m.to;
    else if (m.t === 'will' && p.alive && this.phase !== 'end') p.will = String(m.text ?? '').replace(/\s+/g, ' ').trim().slice(0, 100);
    else if (m.t === 'ready' && this.phase === 'day' && p.alive) p.ready = !p.ready;
    else if (m.t === 'shot') return this.shoot(p, m.to, m.role);
    else return;
    this.update(); this.checkDone();
  }
  talk(p, text) {
    text = String(text ?? '').trim().slice(0, 120); if (!text) return false;
    const quiet = this.phase === 'night' || this.phase === 'resolve';
    const ch = this.phase === 'lobby' || this.phase === 'end' ? 'all' : !p.alive ? 'dead' : !quiet ? 'all' : this.side(p) === 'ghost' ? 'ghost' : null;
    if (ch) { this.say(ch, text, p.id); if (p.stat) p.stat.chat++; }
    return !!ch;
  }
  // 탈락자 공개 범위: 2 직업, 1 편만, 0 비공개
  tag(p) { return [``, ` ${SIDES[this.side(p)].name} 쪽이었어.`, ` 직업은 ${ROLES[p.role].name}.`][this.cfg.reveal]; }
  lastWords(p) { if (p.will) this.say('sys', `${p.name}의 유언: "${p.will}"`); }
  shoot(p, to, role) {
    const q = this.P(to);
    if (this.phase !== 'day' || !p.alive || p.role !== 'sniper' || p.shots >= 2 || p.shotDay === this.day || !q?.alive || this.side(q) === 'ghost' || typeof role !== 'string' || !Object.hasOwn(ROLES, role)) return;
    p.shots++; p.shotDay = this.day; const hit = q.role === role, v = hit ? q : p, left = (this.end - Date.now()) / this.second, dur = this.dur;
    v.alive = false; this.splash = { id: v.id, hit };
    this.say('sys', hit ? `${v.name}: 날아온 물풍선에 맞아 풍덩 빠졌어.${this.tag(v)}` : `${v.name}: 저격이 빗나가서 물풍선이 되돌아왔어. 저격수였어!`);
    this.lastWords(v);
    this.go('splash', 5, () => this.over() || this.talkTime(Math.max(5, left), dur));
  }
  talkTime(left, dur = left) { this.resumed = left < dur; this.go('day', left, () => { this.votes = {}; this.go('vote', this.hurry(this.cfg.vote), () => this.exile()); }); this.dur = dur; this.update(); }
  targets(p, kind) {
    const r = ROLES[this.face(p)];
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
    this.stop(); this.phase = phase; if (phase !== 'day') this.resumed = false; this.dur = dur; this.next = next; this.end = Date.now() + dur * this.second;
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
    const g = Math.min(c.ghosts || autoGhosts(n), Math.floor((n - 1) / 2)), s = Math.min(c.solos, n < 6 ? 0 : n < 9 ? 1 : 2) /* 사람이 적으면 마을 편 자리를 지킨다 */;
    const roles = shuffle([...deal(['fog', 'weed', 'gull', 'sniper'].filter(k => n >= (ROLES[k].min || 0)), g, ['fog', 'weed', 'gull']), ...deal(['crate', 'raft'], s), ...deal([...VILLAGE, 'haunted'], n - g - s, VILLAGE)]);
    this.gid = Math.random().toString(36).slice(2);
    this.players.forEach((p, i) => Object.assign(p, { role: roles[i], alive: true, act: null, ready: false, wet: false, last: null, won: false, sus: null, shots: 0, shotDay: 0, loud: false, stat: { vote: 0, net: 0, guest: 0, trip: 0, chat: 0 }, mask: roles[i] === 'haunted' ? pick(VILLAGE) : null }));
    this.absent = pick(VILLAGE.filter(k => !this.players.some(p => p.role === k || p.mask === k))) || null; // 악당에게만 알려주는, 이번 판에 없는 직업
    Object.assign(this, { day: 0, crates: [], history: [], weather: 'clear', chat: [], claim: null, result: null, votes: {} });
    this.say('sys', `주민 ${n}명 중 악당 ${g}명, 중립 ${s}명이 숨어 있어.`);
    this.night();
  }
  toLobby() { this.stop(); this.players = this.players.filter(p => p.on && !p.bot); for (const p of this.players) Object.assign(p, { alive: true, role: null, wet: false, act: null, will: '' }); this.chat = []; this.day = 0; this.go('lobby', 0); }

  night() {
    this.day++; this.claim = null;
    for (const p of this.players) Object.assign(p, { act: null, ready: false, wet: false });
    for (const p of this.alive) if (!this.targets(p, 'attack').length && !this.targets(p, ROLES[this.face(p)].kind).length && !(p.role === 'crate' && this.cratesReady(p))) p.act = { kind: 'rest' }; // 할 일이 없으면 자동으로 쉰다
    this.say('sys', this.day === 1 ? '첫째 밤이야. 첫날은 습격이 없어.' : `${this.day}일째 밤이 왔어.`);
    this.weather = this.cfg.weather && this.day > 1 ? pick(Object.keys(WEATHER)) : 'clear';
    if (this.weather !== 'clear') this.say('sys', `오늘 밤 날씨는 ${WEATHER[this.weather].name}. ${WEATHER[this.weather].desc}`);
    this.go('night', this.hurry(this.cfg.night) + (this.day === 1 ? 5 : 0), // 첫날은 직업 카드 읽는 시간을 더 준다
      () => this.resolve());
  }
  hurry(s) { return this.alive.some(p => p.on && !p.bot) ? s : Math.min(s, 12); }

  resolve() {
    const trips = this.trips = this.alive.filter(p => p.act && p.act.kind !== 'rest').map(p => ({ who: p.id, to: p.act.to, kind: p.act.kind, out: 'ok' }));
    const tell = (id, text) => this.say('me', text, null, id), nm = id => this.P(id).name;
    const fake = t => this.P(t.who).role === 'haunted', ok = k => trips.filter(t => t.kind === k && t.out === 'ok' && !fake(t));
    const to = k => ok(k).map(t => t.to);
    // 1 밧줄 → 2 도둑 → 3 그물 → 4 설치 → 5 습격 → 6 정보
    const roped = to('rope');
    for (const t of trips) if (roped.includes(t.who) && t.kind !== 'rope' && (t.to !== t.who || t.kind === 'light')) { t.out = 'roped'; tell(t.who, '경비원이 배를 묶어서 아무 데도 못 갔어.'); }
    if (this.weather === 'storm') { // 습격은 떠내려가도 동료 집에는 안 간다
      const t = pick(trips.filter(t => t.out === 'ok' && t.to !== t.who && t.kind !== 'rope')), q = t && pick(this.alive.filter(q => q.id !== t.who && q.id !== t.to && !(t.kind === 'attack' && this.side(q) === 'ghost')));
      if (q) { t.to = q.id; tell(t.who, `폭풍에 떠밀려서 ${q.name}네에 도착했어!`); }
    }
    const stolen = to('steal');
    for (const t of trips) if (stolen.includes(t.to) && t.out === 'ok' && ['med', 'bell', 'net', 'lens'].includes(t.kind)) { t.out = 'stolen'; tell(t.who, `${nm(t.to)}네에 설치한 걸 누가 훔쳐 갔어!`); }
    for (const t of ok('net')) {
      const v = pick(trips.filter(x => x.to === t.to && x.who !== x.to && x.out === 'ok' && !['rope', 'net', 'steal'].includes(x.kind)));
      if (v) { v.out = 'netted'; this.P(v.who).wet = true; tell(v.who, '그물에 걸려 물에 빠졌어. 능력은 실패!'); }
      tell(t.who, v ? '그물에 누가 걸렸어! 아침에 젖은 주민을 찾아봐.' : '그물은 텅 비어 있었어.');
    }
    this.fogged = this.weather === 'fog' ? this.alive.map(p => p.id) : to('fog');
    const weed = to('weed'), med = to('med'), bell = to('bell');
    for (const t of ok('med')) this.P(t.who).last = t.to;
    for (const p of this.alive) if (this.face(p) === 'med' && !ok('med').some(t => t.who === p.id)) p.last = null;
    this.crates.push(...to('crate').filter(h => !this.crates.includes(h)));
    this.crates = this.crates.filter(h => !stolen.includes(h));
    this.deaths = []; this.bells = []; this.saved = [];
    for (const t of ok('attack')) {
      if (bell.includes(t.to)) this.bells.push(t.to);
      if (med.includes(t.to)) { this.saved.push(t.to); tell(t.to, '밤에 습격당했지만 의사가 지켜줬어.'); tell(t.who, `${nm(t.to)}네 집은 의사가 지키고 있어서 습격에 실패했어.`); }
      else {
        const w = ok('guard').find(x => x.to === t.to && !this.deaths.includes(x.who));
        if (w) { tell(t.to, `${nm(w.who)}이(가) 널 대신해서 막아섰어.`); tell(t.who, `문지기가 ${nm(t.to)}을(를) 대신해서 쓰러졌어.`); }
        this.deaths.push(w ? w.who : t.to);
      }
    }
    for (const t of ok('med')) if (this.saved.includes(t.to)) tell(t.who, `네가 지킨 덕분에 ${nm(t.to)}이(가) 습격에서 살았어!`);
    const visitors = h => trips.filter(x => x.to === h && x.who !== h && x.out !== 'roped');
    for (const t of trips) {
      if (t.out !== 'ok' || !['candle', 'lens', 'boat', 'net'].includes(t.kind)) continue;
      const w = nm(t.to), me = this.P(t.who);
      if (fake(t) && !(this.weather === 'fog' && t.kind !== 'net')) { // 홀린 주민의 정보는 진짜 결과와 상관없이 지어낸다
        const others = shuffle(this.alive.filter(q => q !== me && q.id !== t.to)).map(q => q.name), coin = Math.random() < .5;
        tell(me.id, t.kind === 'candle' ? `${w} 조사 결과: ${coin ? '푸른 불! 악당으로 보여.' : '붉은 불. 악당이 아니야.'}` : t.kind === 'lens' ? `${w}네 방문자: ${others.slice(0, Math.floor(Math.random() * 3)).join(', ') || '없음'}` : t.kind === 'boat' ? (coin && others[0] ? `${w}은(는) ${others[0]}네로 갔어.` : `${w}은(는) 집에 있었어.`) : '그물은 텅 비어 있었어.');
        if (t.kind === 'candle' && coin) me.sus = t.to;
        continue;
      }
      if (t.kind === 'net') continue;
      if (this.fogged.includes(t.to)) { tell(t.who, `${w}네는 ${this.weather === 'fog' ? '안개가' : '연막이'} 짙어서 아무것도 못 알아냈어.`); continue; }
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
    const guests = h => visitors(h).length;
    if (this.weather === 'moon') for (const p of this.alive) tell(p.id, `달빛에 비친 그림자: 어젯밤 우리 집에 ${guests(p.id)}명이 왔어.`);
    for (const p of this.alive) { p.stat.guest += guests(p.id); const t = trips.find(t => t.who === p.id); if (t && t.to !== t.who && t.out !== 'roped') p.stat.trip++; if (t?.out === 'netted') p.stat.net++; }
    this.history.push({ day: this.day, weather: this.weather, alive: this.alive.map(p => p.id), crates: [...this.crates], trips: trips.map(t => ({ ...t, fake: fake(t) })), deaths: [...this.deaths], bells: [...this.bells], saved: [...this.saved], fates: {}, exiled: null });
    const fest = ok('light')[0];
    this.go('resolve', 9.5, () => fest ? this.finish('solo', [fest.who], '폭죽 축제가 열렸다!', 'festival') : this.dawn());
  }
  dawn() {
    for (const id of this.deaths) { const p = this.P(id); p.alive = false; p.fate = this.history.at(-1).fates[id] = pick(Object.keys(FATES)); this.say('sys', `${p.name}: ${FATES[p.fate]}.${this.tag(p)}`); this.lastWords(p); }
    if (this.day === 3) for (const p of this.alive) if (p.role === 'haunted') { p.mask = null; this.say('me', '안개가 걷혔어. 사실 넌 홀린 주민이었어! 지금까지 얻은 정보는 믿지 마.', null, p.id); }
    if (!this.deaths.length) this.say('sys', '밤사이 모두 무사했어.');
    for (const id of this.bells) this.say('sys', `밤에 ${this.P(id).name}네 종이 울렸어!`);
    const wet = this.alive.filter(p => p.wet).map(p => p.name);
    if (wet.length) this.say('sys', `${wet.join(', ')} 흠뻑 젖어 있네?`);
    const c = this.alive.filter(p => this.crates.includes(p.id)).length;
    if (c) this.say('sys', `마을에서 화약 냄새가 나. 숨겨진 상자 ${c}개.`);
    this.go('dawn', this.deaths.length ? 8 : 5, () => this.over() || this.talkTime(this.hurry(this.cfg.day)));
  }
  exile() {
    for (const v of Object.values(this.votes)) if (v !== -1) this.P(v).stat.vote++;
    const count = {}; for (const v of Object.values(this.votes)) count[v] = (count[v] || 0) + 1;
    const top = Object.entries(count).sort((a, b) => b[1] - a[1]);
    this.exiled = top[0] && +top[0][0] !== -1 && top[0][1] !== top[1]?.[1] ? +top[0][0] : null;
    if (this.exiled === null) { this.say('sys', '의견이 모이지 않아 아무도 떠나지 않았어.'); return this.go('exile', 3.5, () => this.night()); }
    const p = this.P(this.exiled); p.alive = false; if (p.role === 'raft') p.won = true;
    this.say('sys', `${p.name}이(가) 뗏목에 실려 떠났어.${this.tag(p)}`); this.lastWords(p); if (this.history.length) this.history.at(-1).exiled = p.id;
    this.go('exile', 8, () => this.over() || this.night());
  }
  over() {
    const g = this.alive.filter(p => this.side(p) === 'ghost').length, rest = this.alive.length - g;
    if (g && g < rest) return false;
    const side = g ? 'ghost' : 'village';
    this.finish(side, this.players.filter(p => this.side(p) === side).map(p => p.id), g ? '마을이 물에 잠겼다' : '안개가 걷혔다', side);
    return true;
  }
  titles() {
    return Object.entries(TITLES).flatMap(([k, [title, why]]) => { const max = Math.max(...this.players.map(p => p.stat?.[k] || 0)); return max ? [{ id: pick(this.players.filter(p => p.stat?.[k] === max)).id, title, why: why.replace('#', max) }] : []; });
  }
  finish(side, ids, title, look) { this.result = { titles: this.titles(), side, title, look, ids: [...new Set([...ids, ...this.players.filter(p => p.won).map(p => p.id)])] }; this.say('sys', title); this.go('end', 0); }

  bot(p, phase) {
    const wait = 1.5 + Math.random() * 5;
    if (phase === 'night') this.later(wait, () => {
      if (!p.alive || p.act) return;
      const r = ROLES[this.face(p)], mateHits = this.alive.some(q => q !== p && q.act?.kind === 'attack');
      const kind = p.role === 'crate' && this.cratesReady(p) ? 'light' : r.side === 'ghost' && this.day > 1 && !mateHits ? 'attack' : r.kind;
      const t = pick(this.targets(p, kind));
      this.cmd(p.id, { t: 'act', kind: t || kind === 'light' ? kind : 'rest', to: t?.id });
    });
    if (phase === 'day') this.later(wait * 2, () => {
      const loud = p.role === 'sniper' && this.players.find(q => q.alive && q.loud); if (loud && Math.random() < .5) return this.shoot(p, loud.id, 'candle');
      const s = p.sus !== null && this.P(p.sus)?.alive ? this.P(p.sus) : null;
      if (s) { this.claim = s.id; p.loud = true; this.talk(p, `나 탐정인데 ${s.name} 조사했더니 악당으로 나왔어!`); } else if (Math.random() < .5) this.talk(p, pick(LINES)); else return;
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
const api = { Game, ROLES, SIDES, FATES, WEATHER, TITLES, ANIMALS, LIMITS, autoGhosts };
if (typeof module !== 'undefined') module.exports = api; else root.Mist = api;
})(globalThis);
