// The career (PLAN.md 8.15, 8.16, 9.4, 9.5): what the play scene runs on top of free roam. It holds the save's
// progress and plays it through MOTOR's systems:
//   - the missions: a giver's marker (a gang's payphone, a character's hangout, the planning board) for every mission
//     whose requirements are met; walk into it for the JOB card (✕ start, ○ later). One mission (or activity) at a
//     time in MOTOR's MissionRuntime: the objective line, the timer, the subtitles, the markers on the floor and the
//     radar; JOB BLOWN (✕ retry the stage, ○ quit to free roam); JOB DONE (the medal, the rewards, the bonus
//     objectives). #mission/<id>/<stage> starts one at a stage;
//   - the activities: a race's start (drive into it), a MAYHEM's skull, a job from the phone in its vehicle;
//   - the random events, in a runtime of their own, while free;
//   - the economy: the seven shops' cards at their doors (a drive-in one opens to a stopped vehicle), the two
//     properties (bought at their door, their till collected by walking up), the cab skip (the phone's Cabs), Moto
//     Tokens, stunt jumps, Kwik-Lux hold-ups;
//   - the save: written at the safehouse (△ SAVE, slot 1) and to the autosave after a mission or a job; ?load=<slot>
//     (or the title's) loads one;
//   - the bot (?bot=1, or a test's): the MissionBot plays the running mission and answers the cards.
// The cards are screens of the 10-foot kit on the UI layer (≤ 6 items a page, ✕ confirms, ○ and Options back out), over
// the game, which plays on under them: each card is a model ({ id, title, color, body, items, back, confirm, auto }, the
// bot's and the tools' handle) shown by cardScreen.
import { E, all, get, BUS, TUNE, knob, MissionRuntime, AmbientEvents, MissionBot, Economy, CONFIRM_ABOVE, amountOf, completion, Collectibles, StuntJumps, Holdups,
  RNG, roadsOf, clearIntent, List, UI, settingsScreen, slotsScreen, hudLayout, footWidth, drawSubtitle, wrapLines, setting, lines, str, up, num, lineKey, isLine, compareShown, lineStep, lineMore, cutTo } from '../../motor/index.js';
import { makeSaves, blankSave, normalizeSave, PROTAGONISTS } from '../save.js';
import LINES from './career.lines.json' with { type: 'json' };
const T = lines(LINES, 'career');   // (its words: career.lines.json, U6)

knob('Economy', 'cabBase', 'Cab flag fall', 20, 0, 500, 5, 'What a cab costs to start ($)');
knob('Economy', 'cabRate', 'Cab fare per 100 u', 4, 0, 100, 1, 'What a cab costs per 100 units of the trip ($)');
knob('Missions', 'giverReach', 'Giver reach', 18, 6, 60, 1, 'How near a mission\'s marker you walk to be offered the job (u)');
knob('Missions', 'botRetries', 'Bot retries', 4, 0, 10, 1, 'How many times the bot retries a failed stage before it quits (as a player plays it again)');
const MEDAL = { gold: '#ffd23a', silver: '#d8dce8', bronze: '#d08a4a' };
const REASON = { wrecked: T('reason.wrecked'), busted: T('reason.busted'), time: T('reason.time') };   // (keyed by the failure's lineKey: a content reason's own words never steer it)
const MEDALS = { gold: T('medal.gold'), silver: T('medal.silver'), bronze: T('medal.bronze') };
const WHY = { cash: T('no_cash'), full: T('shop.full'), have: T('shop.fitted'), vehicle: T('shop.drive_in'), none: '—' };   // (a shop row's reason it can't be bought)
const PLUS = T('cash_plus').line, MINUS = T('cash_minus').line;   // (a pop's money line: a big number)
const signed = d => num(d, { sign: true });   // (a respect change: +5, -3, in the player's language)
const gangName = g => (get('gangs', g) || { name: g }).name;
const SHOP_R = 20, DRIVE_R = 44, PROP_R = 22, START_STOP = 10;   // (START_STOP: an activity's start asks once the vehicle in it is this slow)
const giverAt = (city, spec) => { const g = spec.giver || {}, gang = g.phone && get('gangs', g.phone), id = g.at || (gang ? gang.phone : null), q = id && city.poi(id); return q ? [q.x, q.y] : null; };

export class Career {
  /** o: { app, world (the play scene's W), save (the save's data, normalized: the scene's own, its respect the gangs'
   *  too), saves (a SaveStore), bot, demo (the attract mode's: the reels its bot plays, no offers, no random events, no
   *  hold-ups, no cards, nothing ever written), round (a 52in1 round's: nothing written) } */
  constructor(o) {
    this.app = o.app; this.W = o.world; this.save = o.save || normalizeSave(blankSave()); this.saves = o.saves || makeSaves(); this.demo = !!o.demo; this.lab = !!o.lab;   // (lab: a district the career doesn't play, the Proving Ground's: free roam alone, no tokens, hold-ups or random events)
    this.round = !!o.round;   // (a 52in1 round: PLAN-52IN1.md U4; its end is the hub's)
    this.saves.locked = this.demo || this.lab || this.round;   // (neither the demo nor a lab ever writes: PLAN.md 7.8, 8.19; nor a round)
    /** god (?god=1, the bot tools' --god: D29): the crew take no harm, nor what they drive, and their guns never run dry */
    this.god = !!o.god; this._godRides = new Set();
    const W = this.W, fund = { get: () => W.crew.fund, add: (n, why) => { W.crew.fund = Math.max(0, W.crew.fund + n); BUS.emit('cash', { amount: n, reason: why }); } };
    this.econ = new Economy({ save: this.save, fund });
    this.R = new MissionRuntime({ world: () => W, save: this.save, onEnd: r => this._ended(r) });
    this.events = new AmbientEvents({ world: () => W, save: this.save, onEnd: r => this._eventEnded(r) });
    this.district = (W.city && W.city.id) || 'lowtown';   // (EXPANSION.md 2.1: its missions, jobs, tokens and stunts alone)
    this.stunts = new StuntJumps({ save: this.save, district: this.district }); this.holdups = null; this.tokens = null;
    this.bot = o.bot ? new MissionBot({ city: W.city, roads: roadsOf(W.city), fleet: W.fleet, junctions: W.junctions, pad: o.bot === 'pad' }) : null;
    this.padMode = o.bot === 'pad'; this.botI = null;   // (the pad pilot's: the bot's Intent kept for a tool to press on a pad, the player's controller read instead)
    this.card = null; this.prompt = null; this.pops = []; this.waypoint = null; this.visited = null; this.t = 0; this.hours = 0; this.botTries = 0; this.unsub = [];
  }
  get busy() { return !!this.card; }
  get running() { return this.R.active; }
  /** after the scene's world is made: the fund, the tokens, the clerks, a loaded save applied; o.mission starts one */
  start(o = {}) {
    const W = this.W, S = this.save;
    W.crew.fund = S.crewFund;
    this.tokens = this.lab ? null : new Collectibles({ combat: W.combat, save: S, district: this.district }).place();
    this.garage = {};   // (the stashed vehicles: back where they were left)
    for (const q of S.garage) { if (!q || !q.id || !q.def || !Array.isArray(q.at)) continue; const v = W.fleet.spawn(q.def, q.at[0], q.at[1], q.at[2] || 0, { color: q.color, mods: q.mods, owner: 'world' }); v.stashed = q.id; this.garage[q.id] = v; }
    this.holdups = this.lab ? null : new Holdups({ city: W.city, combat: W.combat, rng: RNG.stream('shops') });
    if (o.loaded) this._apply(S);
    for (const u of this.unsub) u();
    this.unsub = [BUS.on('busted', () => { if (this.R.state === 'running') this.R.fail('busted'); }, 'scene')];
    if (this.demo) return;   // (the attract mode: its director starts the reels)
    if (o.mission) {   // (#mission/<id>/<stage>: an unknown one is said, and free roam goes on)
      const act = !get('missions', o.mission) && !!get('activities', o.mission);
      if (!act && !get('missions', o.mission)) console.warn('MOTOR: #mission/' + o.mission + ': no such mission or activity');
      else this.startMission(o.mission, { stage: o.stage, activity: act, level: o.level });
    }
    else if (o.newGame) { const intro = all('missions').find(m => m.giver && m.giver.intro && !S.missions.done.includes(m.id)); if (intro) this.startMission(intro.id); }
  }
  dispose() { for (const u of this.unsub) u(); this.unsub = []; if (this.R.active) this.R.quit('scene'); if (this.events.active) this.events.R.quit('scene'); if (this.holdups) this.holdups.dispose(); if (this.bot) this.bot.dispose(); }
  /** the attract mode's: a reel (def('reels')) played by the bot, or the one playing stopped */
  startReel(id) { this.card = null; this.R.start(id, { reel: true }); }
  stopReel() { if (this.R.active) this.R.quit('cut'); }
  /** start a mission or an activity (o.activity) by id, at o.stage, at o.level */
  startMission(id, o = {}) {
    if (this.events.active) this.events.R.quit('busy');
    this.card = null; this.botTries = 0;
    const lvl = o.activity ? o.level || Math.min((get('activities', id).levels || 1), (this.save.activities[id] || 0) + 1) : 1;
    this.R.start(id, { stage: o.stage, activity: !!o.activity, level: lvl });
  }
  /** the missions on offer: requirements met, not done (in the registry's order) */
  available() {
    const S = this.save, done = S.missions.done; if (this.lab) return [];   // (a lab: free roam alone, no job on offer)
    return all('missions').filter(m => m.district === this.district && !done.includes(m.id) && (m.requires || []).every(r => done.includes(r)) && (!m.unlock || m.unlock(S, this.W)) && giverAt(this.W.city, m));
  }
  // Spray & Pray's bay while the player can pay for a respray (the bot's way to lose the stars), else null
  _respray() { const q = this.W.sprayBay ? this.W.sprayBay() : null; return q && this.W.crew.fund >= (TUNE.resprayFee ?? 100) ? q : null; }
  /** where a mission's giver stands: [x, y] (its marker), or null */
  giverOf(m) { return giverAt(this.W.city, m); }
  /** the activities with a place to start: [{ spec, at }] (jobs start from the phone) */
  startable() { if (this.lab) return []; return all('activities').filter(a => a.start && a.start.at && a.kind !== 'event' && a.district === this.district).map(a => ({ spec: a, at: this.W.city.poi(a.start.at) ? [this.W.city.poi(a.start.at).x, this.W.city.poi(a.start.at).y] : a.start.at })); }
  // ---- each step
  /** ctx: { p (the possessed ped), I (its intent), inside, busy (a wheel, the switch camera, a door's fade), down
   *  (WRECKED or NABBED playing), dt }. Returns the Intent to use: the bot's while it plays */
  update(dt, ctx) {
    const W = this.W, p = ctx.p, S = this.save; this.t += dt;
    S.crewFund = W.crew.fund; S.playtime += dt;
    // the clock: each midnight pays the properties
    const day = W.clock.day; if (this.lastDay !== undefined) for (let k = this.lastDay; k < day; k++) { this.econ.midnight(id => get('properties', id)); S.gameDay++; }
    this.lastDay = day; this.hours = day * 24 + W.clock.hour;
    for (const q of this.pops) q.t -= dt; this.pops = this.pops.filter(q => q.t > 0);
    let I = ctx.I;
    this.botI = null;
    if (this.god) this._god();
    if (this.bot && this.R.state === 'running' && !ctx.busy && !ctx.down) { const B = this.bot.update(dt, p, this.R, { t: W.life ? W.life.t : 0, pedsNear: W.life ? (x, y, r) => W.life.pedsNear(x, y, r) : null, wet: W.weather.wet, wanted: W.wanted(), police: W.life && W.life.police, inside: ctx.inside, heat: W.combat && W.combat.fire ? (x, y) => W.combat.fire.heatAt(x, y) : null, respray: this._respray(), arcade: W.arcade ? W.arcade() : null }); if (this.padMode) this.botI = B; else I = B; }
    if (this.card) I = clearIntent(I);   // (the card's own input is the screens': MOTOR's step wrapper gave it first)
    this.R.update(dt);   // (WRECKED or NABBED fails the job at once; JOB BLOWN waits for the card)
    if (this.demo) { const v = p.seat && p.seat.vehicle, st = this.stunts.update(dt, v && v.driver === p ? v : null); if (st && st.ok) this.pop(T('stunt', { name: up(st.name) }), T('pts', { score: st.score }), '#5af0ff'); return I; }   // (the attract mode: its director sees a reel's end; a stunt still shows)
    // (in a 52in1 round no JOB BLOWN or JOB DONE: nothing to retry or quit, no screen after it; the play scene reports the
    // job's end to the hub and holds the world, SES-7, SES-8)
    if (this.R.state === 'failed' && !ctx.down && !this.card && !this.round) this._blown();
    if (this.R.state === 'passed' && !this.card && !this.round) this._jobDone();
    if (this.R.choosing && !this.card && !this.R.picked) this._choice();
    if (!this.lab) this.events.update(dt, { free: !this.R.active && !ctx.inside, hold: !!this.card, player: p });
    // free roam: the givers, the starts, the shops, the properties, the safehouse; the stunts and the tokens always
    const v = p.seat && p.seat.vehicle;
    const st = this.stunts.update(dt, v && v.driver === p ? v : null);
    if (st && st.ok) { if (st.reward) this.econ.fund.add(st.reward, 'stunt'); this.pop(T(st.first ? 'stunt_unique' : 'stunt', { name: up(st.name) }), st.reward ? T('cash_plus', { cash: st.reward }) : T('pts', { score: st.score }), '#5af0ff'); }
    this.prompt = null;
    if (!ctx.inside && !ctx.down && !ctx.busy && !this.card && !p.dead) {
      const hu = this.holdups && this.holdups.update(dt, p, { hours: this.hours, crime: e => { const w = W.wanted(); if (w) w.crime(e); } });
      if (hu) this.pop(T('holdup', { shop: up(hu.name) }), T('holdup.cash', { cash: hu.cash }), '#ff8a5a');
      if (!this.R.active) this._free(p, v, I);
      else { this.visited = null; const h = this.R.objective && this.R.objective.hint; if (h && h.kind === 'goto' && h.interact && !v) this._doors(p, h.at); }   // (a job's own △ at a door: the prologue's save)
    }
    if (this.bot && !this.R.active && this.R.state === 'idle' && this.card && this.card.auto) this.card.auto();
    return I;
  }
  // free roam's offers: a giver walked into, an activity's start, a drive-in shop, a door's prompt. A marker the player
  // is standing in when free roam begins (a spawn at the chapel, on the prologue's) asks only once they have left it;
  // once its card is answered (or not asked), the door under it answers again (the chapel's SAVE, the diner's SHOP). A
  // visit lasts till the player is twice the marker's reach away: stepping about a door under a giver asks nothing again
  _free(p, v, I) {
    if (p.onTrain) return;   // (riding the L: the markers it passes over offer nothing)
    const W = this.W, C = W.city, R2 = TUNE.giverReach, quiet = !this.armed, P = v || p; this.armed = true;
    const visit = (id, at, r) => { this.visited = id; this.visitAt = [at[0], at[1], r * 2]; };
    if (!v && !p.boarding) for (const m of this.available()) { const at = giverAt(C, m); if (Math.hypot(at[0] - p.x, at[1] - p.y) < R2) { if (this.visited !== m.id) { visit(m.id, at, R2); if (!quiet) { this._jobCard(m); return; } } this._doors(p, null); return; } }
    for (const { spec, at } of this.startable()) {
      const need = spec.start.vehicle; if (need && !v) continue; if (spec.start.foot && v) continue;
      const r = spec.start.radius || 26; if (Math.hypot(at[0] - P.x, at[1] - P.y) < r) { if (v && v.speed > START_STOP) return; if (this.visited !== spec.id) { visit(spec.id, at, r); if (!quiet) this._activityCard(spec); } return; }   // (a vehicle stopped in the start: driving by it asks nothing)
    }
    const A = this.visitAt; if (!A || Math.hypot(A[0] - P.x, A[1] - P.y) > A[2]) this.visited = null;
    // a drive-in shop: the vehicle stopped in its yard
    if (v && v.driver === p && v.speed < 6) for (const s of all('shops')) { if (!s.drive) continue; const q = C.poi(s.poi); if (q && Math.hypot(q.x - v.x, q.y - v.y) < DRIVE_R) { if (this.shopVisit !== s.id) { this.shopVisit = s.id; this._shopCard(s, { ped: p, vehicle: v }); } return; } }
    if (v && v.speed > 30) this.shopVisit = null;
    if (v) return;
    this._doors(p, null);
  }
  // on foot at a door (near only, when given): a shop, a property, the safehouse
  _doors(p, only) {
    const C = this.W.city, near = q => !only || Math.hypot(q.x - only[0], q.y - only[1]) < 30;
    for (const s of all('shops')) { if (s.drive) continue; const q = C.poi(s.poi); if (q && near(q) && Math.hypot(q.x - p.x, q.y - p.y) < SHOP_R) { this.prompt = { text: T('prompt.shop', { shop: up(s.name) }), color: s.color, act: () => this._shopCard(s, { ped: p }) }; return; } }
    for (const pr of all('properties')) {
      const q = C.poi(pr.poi); if (!q || !near(q) || Math.hypot(q.x - p.x, q.y - p.y) > PROP_R) continue;
      const own = this.econ.owned(pr.id);
      if (own) { const n = this.econ.collect(pr.id); if (n) this.pop(up(pr.name), T('cash_plus', { cash: n }), '#5aff8a'); return; }
      const price = Math.round(amountOf(pr.price)); this.prompt = { text: T('prompt.buy', { property: up(pr.name), price }), color: '#5aff8a', act: () => this._buyProperty(pr) }; return;
    }
    const safe = C.poi('safehouse'); if (safe && !this.lab && !this.demo && near(safe) && Math.hypot(safe.x - p.x, safe.y - p.y) < SHOP_R) this.prompt = { text: T('prompt.save'), color: '#7af0ff', act: () => this.saveScreen() };
  }
  // god (D29): each step the crew can't be hurt, their rides neither (and a ride left goes back to the world's rules),
  // and the gun in hand is full
  _god() {
    const C = this.W.crew, rides = new Set();
    for (const id of C.order) {
      const p = C.member(id).ped; p.god = true;
      const v = p.seat && p.seat.vehicle; if (v && v.damage) { rides.add(v); v.damage.immune = true; }
      const w = p.inv.current, sp = get('weapons', w); if (sp && (sp.mag || sp.ammo)) { p.inv.ammo[w] = Math.max(p.inv.ammo[w] || 0, sp.ammo || sp.mag); if (sp.mag) p.inv.mag[w] = sp.mag; }
    }
    for (const v of this._godRides) if (!rides.has(v) && v.damage) v.damage.immune = false;
    this._godRides = rides;
  }
  /** keep a vehicle in the save's garage (a mission's stash), and the one kept under an id (null: gone or wrecked) */
  stash(v, id, at = null) {
    const S = this.save, q = { id, def: v.def.id, color: v.color, mods: { ...v.mods }, at: at || [Math.round(v.x), Math.round(v.y), +v.heading.toFixed(3)] };
    S.garage = S.garage.filter(g => g.id !== id); S.garage.push(q); v.stashed = id; v.owner = 'world'; this.garage[id] = v;
  }
  garaged(id) { const v = this.garage && this.garage[id]; return v && !v.wrecked && this.W.fleet.vehicles.includes(v) ? v : null; }
  /** a pickup walked over: a Moto Token or a mission's item (true: used); null: not the career's */
  take(p, k) {
    if (k.kind === 'token') { const f = this.tokens && this.tokens.found(k); if (!f) return true; if (f.reward) this.econ.fund.add(f.reward, 'token'); if (f.all) this.econ.fund.add(f.all, 'tokens'); this.pop(T('token', { got: f.of - f.left, of: f.of }), T('cash_plus', { cash: f.reward + f.all }), '#ff7ac8'); return true; }
    if (k.kind === 'item') { BUS.emit('pickup', { item: k.item, by: p.id }); return true; }
    return null;
  }
  /** a mission vehicle's driver's Intent (the fleet asks) */
  intentFor(v) { return (this.R.actors && this.R.active && this.R.actors.intentFor(v)) || (this.events.R.actors && this.events.active && this.events.R.actors.intentFor(v)) || null; }
  /** a big-number pop: a title and a line, a few seconds */
  pop(title, line, color = '#ffe066') { this.pops.push({ title, line, color, t: 2.6 }); if (this.pops.length > 3) this.pops.shift(); }
  // ---- the run's ends
  _ended(r) {
    if (this.demo) return;
    if (r.passed && (r.kind === 'mission' || (get('activities', r.id) || {}).kind === 'job') && setting(this.app.game, 'autosave', true)) this.write('auto');   // (the autosave: after missions and jobs, PLAN.md 8.19; Settings, Game, can turn it off)
  }
  _eventEnded(r) { if (r.passed) { const c = r.rewards && r.rewards.cash; this.pop(r.title ? up(r.title) : T('nice'), c ? T('cash_plus', { cash: c }) : '', '#7aff8a'); } }
  // ---- the cards: { id, title, color, body: [lines], items: [{ label, sub, right, disabled, act }], sel, legend, back,
  // confirm (no items: ✕ continues), auto (the bot's answer), medal, style ('phone') }, each shown as a screen
  _open(card) {
    const U = this.app.ui.screens, mine = U.top && U.top.career === this;
    this.card = { sel: 0, ...card };
    const scr = cardScreen(this, this.card); if (mine) U.replace(scr); else U.open(scr);   // (one card at a time: the next in its place)
  }
  close() { const U = this.app.ui.screens; if (this.card && U.top && U.top.career === this) U.back(); this.card = null; }
  _jobCard(m) {
    // (the pay, then each gang's respect change beside it: whole lines side by side, each its own)
    const rw = m.rewards || {}, pay = Object.entries(rw.respect || {}).reduce((row, [g, d]) => T('job.and', { a: row, b: T('job.respect', { gang: gangName(g), delta: signed(d) }) }), T('cash', { cash: rw.cash || 0 }));
    this._open({ id: 'job', title: up(m.title), color: (m.gang && get('gangs', m.gang) && get('gangs', m.gang).colors[0]) || '#ffe066',
      body: [...(m.brief || []), '', pay, m.plays && m.plays !== 'any' ? T('job.plays_as', { name: up((get('characters', m.plays) || { name: m.plays }).name) }) : ''].filter((l, i, a) => l !== '' || a[i - 1] !== ''),
      items: [this._start(T('job.start'), () => this.startMission(m.id)), { label: T('not_now'), act: () => this.close() }],
      auto: () => { this.close(); this.startMission(m.id); } });   // (the campaign's bot: its stars lost before it walks up)
  }
  /** a card's START: refused while wanted (a job or an activity never begins with stars on: lose them first, as for a
   *  switch or a cab, so none of their stages' clean slates is a way out of them) */
  _start(label, go, sub) {
    const hot = this._stars() > 0;
    return { label, sub: hot ? T('not_wanted') : sub, disabled: hot, act: () => { if (this._stars() > 0) return; this.close(); go(); } };
  }
  _stars() { const w = this.W.wanted(); return w ? w.stars : 0; }
  _activityCard(a) {
    const next = Math.min(a.levels || 1, (this.save.activities[a.id] || 0) + 1), rw = (a.rewardsFor ? a.rewardsFor(next) : a.rewards) || {};
    this._open({ id: 'activity', title: up(a.title), color: '#5af0ff', body: [...(a.brief || []), '', a.levels > 1 ? T('act.level_pay', { level: String(next), of: String(a.levels), cash: rw.cash || 0 }) : T('cash', { cash: rw.cash || 0 })],   // (the level: which one, as text)
      items: [this._start(T('act.start'), () => this.startMission(a.id, { activity: true, level: next })), { label: T('not_now'), act: () => this.close() }],
      auto: () => { this.close(); this.startMission(a.id, { activity: true, level: next }); } });
  }
  _blown() {
    const R = this.R;
    if (this.bot) { if (this.botTries < TUNE.botRetries) { this.botTries++; R.retry(); } else R.quit(); return; }
    this._open({ id: 'blown', title: T('blown'), color: '#ff3a3a', body: [(REASON[lineKey(R.failure || '')] || up(R.failure || ''))],
      items: [{ label: T('retry'), act: () => { this.close(); R.retry(); } }, { label: T('quit'), act: () => { this.close(); R.quit(); } }], back: () => { this.close(); R.quit(); } });
  }
  _jobDone() {
    const R = this.R, r = R.result || {};
    if (this.bot) { R.done(); return; }
    const rw = r.rewards || {}, body = [];
    if (r.kind === 'activity' && (get('activities', r.id) || {}).levels > 1) body.push(T('done.level', { level: String(r.level) }));   // (the level: which one, as text)
    body.push({ text: T('cash_plus', { cash: rw.cash || 0 }), color: '#7aff8a', scale: 2 });   // (the big number)
    for (const [g, d] of Object.entries(rw.respect || {})) body.push(T('done.respect', { gang: up(gangName(g)), delta: signed(d) }));
    for (const b of r.bonus || []) body.push(T(b.ok ? 'done.bonus_ok' : 'done.bonus_no', { bonus: b.text }));
    body.push(T('done.time', { time: `${Math.floor(r.elapsed / 60)}:${String(Math.floor(r.elapsed % 60)).padStart(2, '0')}` }));
    this._open({ id: 'done', title: T('done'), color: '#7aff8a', medal: r.kind === 'mission' ? r.medal : null, body, items: [], confirm: () => { this.close(); R.done(); }, back: () => { this.close(); R.done(); } });
  }
  _choice() {
    const R = this.R, c = R.choosing;
    this._open({ id: 'choice', title: c.title ? up(c.title) : T('choose'), color: '#ffe066', body: [], items: c.options.map(o => ({ label: up(o.text), sub: o.sub || '', disabled: o.disabled, act: () => { this.close(); R.picked = o.id; } })), back: () => {} });
  }
  // ---- shops and properties
  _shopCard(s, ctx) {
    const items = s.items.filter(it => !it.unlock || this.save.missions.done.includes(it.unlock) || it.kind !== 'weapon').map(it => {
      const c = this.econ.check(it, ctx), why = c.reason === 'none' && it.kind === 'ammo' ? T('shop.no_gun') : (Object.hasOwn(WHY, c.reason) && WHY[c.reason]) || '';
      return { label: up(it.name), right: T('cash', { cash: c.price }), sub: c.ok ? '' : why, disabled: !c.ok, act: () => (c.confirm ? this._confirm(s, it, ctx, c.price) : this._buy(s, it, ctx)) };
    });
    this._open({ id: 'shop', title: up(s.name), color: s.color, body: [T('cash_label', { cash: this.W.crew.fund })], items, shop: s, ctx, back: () => this.close() });
  }
  _buy(s, it, ctx) {
    const r = this.econ.buy(s.id, it, { ...ctx, outfit: i => this.W.outfit && this.W.outfit(i) });
    if (r.ok) this.pop(up(it.name), T('cash_minus', { cash: r.price }), s.color);
    const sel = this.card ? this.card.sel : 0; this._shopCard(s, ctx); this.card.sel = sel;   // (the card again: what can be bought now)
  }
  _confirm(s, it, ctx, price) {
    this._open({ id: 'confirm', title: T('buy_q', { item: up(it.name) }), color: s.color, body: [T('cash', { cash: price })], items: [{ label: T('no'), act: () => this._shopCard(s, ctx) }, { label: T('buy_it'), act: () => this._buy(s, it, ctx) }], back: () => this._shopCard(s, ctx) });
  }
  _buyProperty(pr) {
    const price = Math.round(amountOf(pr.price)), go = () => { const r = this.econ.buyProperty(pr.id, pr); this.close(); if (r.ok) this.pop(T('prop.yours', { property: up(pr.name) }), T('cash_minus', { cash: price }), '#5aff8a'); else this.pop(T('no_cash'), T('cash', { cash: price }), '#ff5a4a'); };
    if (price > CONFIRM_ABOVE) this._open({ id: 'confirm', title: T('buy_q', { item: up(pr.name) }), color: '#5aff8a', body: [T('cash', { cash: price }), T('prop.pays', { cash: Math.round(amountOf(pr.income)) })], items: [{ label: T('no'), act: () => this.close() }, { label: T('buy_it'), act: go }] });
    else go();
  }
  // ---- the phone (PLAN.md 8.18): CONTACTS (the jobs' givers, Lowtown Cabs), TEXTS, JOBS, SNAP, SETTINGS; a job the
  // vehicle you sit in can start now comes first
  phone() {
    if (this.card || this.R.active) return;
    const W = this.W, p = W.crew.ped, v = p.seat && p.seat.vehicle, items = []; this._phoneSel = 0;
    for (const a of all('activities').filter(q => q.kind === 'job' && q.start && q.start.vehicle && v && v.driver === p && fits(q.start.vehicle, v))) {
      const next = Math.min(a.levels || 1, (this.save.activities[a.id] || 0) + 1);
      items.push({ ...this._start(up(a.title), () => this.startMission(a.id, { activity: true, level: next }), T('phone.start_level', { level: String(next), of: String(a.levels || 1) })), label: up(a.title), icon: 'job', color: '#ffd23a' });   // (the level: which one, as text)
    }
    const offers = this.available().length, texts = this._textList().length;
    items.push({ label: T('phone.contacts'), sub: T('phone.offers', { count: offers }), icon: 'contacts', act: this._app(() => this._contacts()) });
    items.push({ label: T('phone.texts'), sub: texts ? T('phone.unread', { count: texts }) : T('phone.nothing_new'), icon: 'texts', act: this._app(() => this._texts()) });
    items.push({ label: T('phone.jobs'), sub: T('phone.jobs_sub'), icon: 'jobs', act: this._app(() => this._jobs()) });
    items.push({ label: T('phone.snap'), sub: T('phone.snap_sub'), icon: 'snap', disabled: !this.W.photo, act: () => { this.close(); if (this.W.photo) this.W.photo(); } });
    const bombs = W.fleet.bombsBy(W.crew.order.map(id => W.crew.member(id).ped.id));   // (PLAN.md 8.8: a car bomb set off from the phone)
    if (bombs.length) items.push({ label: T('phone.detonate'), sub: bombs.length > 1 ? T('phone.bombs', { count: bombs.length }) : T('phone.the_car', { car: up(bombs[0].def.name) }), icon: 'bomb', color: '#ff5a4a', act: () => { this.close(); for (const v of bombs) W.fleet.detonate(v); } });
    items.push({ label: T('phone.settings'), icon: 'settings', act: () => this.app.ui.screens.open(settingsScreen(this.app)) });
    this._open({ id: 'phone', style: 'phone', title: T('phone.title'), color: '#7af0ff', body: [], items, legend: T('legend.phone') });
  }
  _cabs() {
    const W = this.W, p = W.crew.ped, kinds = new Set(['safehouse', 'shop', 'property', 'gang', 'landmark', 'hospital', 'police', 'marina']), stars = W.wanted() ? W.wanted().stars : 0, v = p.seat && p.seat.vehicle;
    const dests = W.city.pois.filter(q => kinds.has(q.kind) && q.label).sort((a, b) => compareShown(a.label, b.label));   // (in the order the player reads them, in their language)
    const why = stars ? T('not_wanted') : v ? T('cabs.on_foot') : '';
    this._open({ id: 'cabs', style: 'phone', title: T('cabs.title', { city: up((W.city.spec && W.city.spec.name) || 'Lowtown') }), color: '#ffd23a', body: [why || T('cash_label', { cash: W.crew.fund })], back: () => this._contacts(),
      items: dests.map(q => { const fee = this.cabFee(p, q); return { label: up(q.label), right: T('cash', { cash: fee }), icon: 'cab', disabled: !!why || fee > W.crew.fund, act: () => this.cab(q) }; }) });
  }
  phone_() { const sel = this._phoneSel || 0; this.close(); this.phone(); if (this.card) { this.card.sel = Math.min(sel, this.card.items.length - 1); this._phoneSel = sel; } }   // (back on the app it opened)
  _app(open) { return () => { this._phoneSel = this.card ? this.card.sel : 0; open(); }; }
  /** a cab's fare from the ped to a point of interest */
  cabFee(p, q) { return Math.round(TUNE.cabBase + Math.hypot(q.x - p.x, q.y - p.y) / 100 * TUNE.cabRate); }
  /** the cab skip: a fade, the fare, and there on foot */
  cab(q) {
    const W = this.W, p = W.crew.ped, fee = this.cabFee(p, q); if (fee > W.crew.fund) return false;
    this.close(); this.econ.fund.add(-fee, 'cab'); BUS.emit('cab', { to: q.id, fee });
    W.fade(() => { p.place(q.x, q.y, 0); p.mover.vx = p.mover.vy = 0; W.snap(); });
    return true;
  }
  // a giver's name: the gang's, the crew member's (Viv's, a line, where the job's place names none of them: she plans
  // them), or the planning board
  _giverName(m) {
    if (m.gang) return up(gangName(m.gang));
    if (!(m.giver && m.giver.at)) return T('phone.crew');
    const c = get('characters', String(m.giver.at).split('-')[0]);
    return up(c ? c.name : get('characters', 'viv').short);
  }
  _mark(m) { const at = giverAt(this.W.city, m); this.waypoint = at; this.close(); this.pop(T('marked'), up(m.title), '#7af0ff'); }
  _contacts() {
    const stars = this.W.wanted() ? this.W.wanted().stars : 0;
    const items = [{ label: T('phone.cabs'), sub: stars ? T('not_wanted') : T('phone.ride'), icon: 'cab', color: '#ffd23a', act: () => this._cabs() },
      ...this.available().map(m => ({ label: this._giverName(m), sub: up(m.title), icon: 'pin', color: (m.gang && get('gangs', m.gang) ? get('gangs', m.gang).colors[0] : '#ffe066'), act: () => this._mark(m) }))];
    this._open({ id: 'contacts', style: 'phone', title: T('phone.contacts'), color: '#7af0ff', body: [], items, back: () => this.phone_() });
  }
  // the texts: a line from each giver with a job on offer
  _textList() { return this.available().filter(m => (m.brief || []).length); }
  _texts() {
    const list = this._textList(), items = list.map(m => ({ label: this._giverName(m), sub: up(m.title), icon: 'texts', act: () => this._text(m) }));
    this._open({ id: 'texts', style: 'phone', title: T('phone.texts'), color: '#7af0ff', body: items.length ? [] : [T('phone.nothing_new')], items, back: () => this.phone_() });
  }
  _text(m) {   // (the brief's lines, wrapped where the phone draws them: wrap)
    this._open({ id: 'text', style: 'phone', title: this._giverName(m), color: (m.gang && get('gangs', m.gang) ? get('gangs', m.gang).colors[0] : '#7af0ff'), body: [...(m.brief || [])], wrap: 160,
      items: [{ label: T('phone.mark'), icon: 'pin', act: () => this._mark(m) }], back: () => this._texts() });
  }
  _jobs() {
    const W = this.W, p = W.crew.ped, v = p.seat && p.seat.vehicle;
    const items = all('activities').filter(a => a.kind === 'job' && a.start && a.start.vehicle && a.district === this.district).map(a => {
      const next = Math.min(a.levels || 1, (this.save.activities[a.id] || 0) + 1), ok = !!v && v.driver === p && fits(a.start.vehicle, v), need = [].concat(a.start.vehicle)[0];
      if (ok) return { ...this._start(up(a.title), () => this.startMission(a.id, { activity: true, level: next }), T('phone.start_level', { level: String(next), of: String(a.levels || 1) })), label: up(a.title), icon: 'job' };   // (the level: which one, as text)
      return { label: up(a.title), sub: T('phone.in_vehicle', { vehicle: up((get('vehicles', need) || {}).name || String(need)) }), icon: 'job', disabled: true, act: () => {} };
    });
    this._open({ id: 'jobs', style: 'phone', title: T('phone.jobs'), color: '#ffd23a', body: items.length ? [] : [T('phone.no_jobs')], items, back: () => this.phone_() });
  }
  // ---- saving
  /** the save from the live world */
  snapshot() {
    const W = this.W, S = this.save, out = JSON.parse(JSON.stringify(S));
    out.crewFund = W.crew.fund; out.active = W.crew.active; out.clock = W.clock.hour; out.weather = W.weather.state; out.district = this.district;
    for (const id of PROTAGONISTS) { const m = W.crew.member(id); if (!m) continue; const j = m.ped.toJSON(), q = out.protagonists[id]; q.pos = j.pos; q.health = j.health; q.armor = j.armor; q.weapons = j.weapons; q.ammo = j.ammo; q.current = j.current; q.ability = j.ability; q.outfit = m.outfit || 0; q.map = this.district; if (j.stats) q.stats = { ...q.stats, ...j.stats }; }
    if (W.life && W.life.gangs) out.respect = { ...W.life.gangs.respect };
    out.completion = completion(S).pct;
    return out;
  }
  /** the safehouse's save: the three slots as cards (over a used one asked first) */
  saveScreen() { this.app.ui.screens.open(slotsScreen(this.app, { mode: 'save', saves: this.saves, onSave: slot => this.write(slot, true) })); }
  /** write the save to a slot (toast: say so) */
  write(slot, toast = false) {
    if (this.demo || this.lab) return { ok: false, reason: this.demo ? 'the demo' : 'a lab' };   // (the attract mode and the Proving Ground never write)
    if (this.R.state === 'running' && this.R.stage && this.R.stage.passOnSave && !this.saves.locked) this.R.pass();   // (a job's own save step, the prologue's last: the job passes first, so the save holds it done and paid)
    const r = this.saves.write(slot, this.snapshot()); if (r.ok) BUS.emit('save', { slot });
    if (toast) this.pop(r.ok ? T('saved') : T('not_saved'), r.ok ? T('slot', { slot: String(slot) }) : up(r.reason || ''), r.ok ? '#7af0ff' : '#ff5a4a');
    return r;
  }
  // a loaded save on the live world: where each one stands, what they carry, who is played, the hour
  _apply(S) {
    const W = this.W;
    for (const id of PROTAGONISTS) {
      const m = W.crew.member(id), q = S.protagonists[id]; if (!m || !q) continue; const p = m.ped;
      if (q.pos && (q.map || 'lowtown') === this.district) p.place(q.pos[0], q.pos[1], q.pos[2] || 0);   // (one saved in another district stands at their start here)
      p.vitals.health = q.health; p.vitals.armor = q.armor;
      // (the guns as saved, and only those: the start kit's a confiscation took stays gone; each magazine full from its
      // rounds; the one in hand)
      p.inv.strip(); for (const w of q.weapons) if (w !== 'fists') p.inv.give(w, 0, true);
      for (const [w, n] of Object.entries(q.ammo || {})) if (p.inv.has(w)) { const sp = get('weapons', w); p.inv.ammo[w] = n; p.inv.mag[w] = sp && sp.mag ? Math.min(sp.mag, n) : n; }
      if (q.current && p.inv.has(q.current)) p.inv.select(q.current);
      for (const [k, v] of Object.entries(q.stats || {})) if (Number.isFinite(v) && k in p.stats) p.stats[k] = v;   // (the stats raised by doing, PLAN.md 8.11)
      if (p.ability) p.ability.meter = q.ability || 0;
      const look = q.outfit && (get('characters', id) || { outfits: [] }).outfits[q.outfit]; if (look) { m.outfit = q.outfit; p.rig.setLook(look); }   // (Threads' outfit, worn again)
    }
    if (S.active && S.active !== W.crew.active) W.crew.possess(S.active);
    if (W.clock.set) W.clock.set(S.clock);
    if (W.weather && W.weather.set && !W.weather.fixed && S.weather) W.weather.set(S.weather);   // (the weather it was saved in; a ?weather= holds its own)
    W.snap();
  }
  // ---- drawing (inside the stage: floor rings, the mission's peds and props; the overlay: everything else)
  draw(stage, fx, fy, reach) {
    const W = this.W, t = W.game.real || 0, ring = W.ring;
    if (this.R.actors && this.R.active) this.R.actors.draw(stage, fx, fy, reach);
    if (this.events.R.actors && this.events.active) this.events.R.actors.draw(stage, fx, fy, reach);
    if (this.holdups) this.holdups.draw(stage, fx, fy, reach);
    const near = (x, y) => Math.abs(x - fx) < reach && Math.abs(y - fy) < reach;
    for (const mk of this.R.markers) {
      if (mk.gone) continue; const a = mk.actor, x = a ? a.x : mk.at[0], y = a ? a.y : mk.at[1]; if (!near(x, y)) continue;
      if (mk.hoop && W.hoop) W.hoop(x, y, mk.at[2] || 0, mk.color, mk.r, mk.hoop.h || 0);   // (a ring in the air)
      else if (mk.ring) ring(x, y, mk.color, a ? Math.max(10, (a.hl || 8) + 4) : mk.r, t);
    }
    if (!this.R.active) {
      for (const m of this.available()) { const at = giverAt(W.city, m); if (near(at[0], at[1])) ring(at[0], at[1], (m.gang && get('gangs', m.gang) ? get('gangs', m.gang).colors[0] : '#ffe066'), 12, t); }
      for (const { at } of this.startable()) if (near(at[0], at[1])) ring(at[0], at[1], '#5af0ff', 22, t);
      if (this.waypoint && near(this.waypoint[0], this.waypoint[1])) ring(this.waypoint[0], this.waypoint[1], '#7af0ff', 16, t);
    }
  }
  /** where the GPS leads: the waypoint, else the running job's first marker on the radar ([x, y] or null) */
  gpsGoal() {
    if (this.waypoint) return this.waypoint;
    if (!this.R.active) return null;
    const mk = this.R.markers.find(q => !q.gone && q.blip); if (!mk) return null; const a = mk.actor;
    return a ? [Math.round(a.x / 16) * 16, Math.round(a.y / 16) * 16] : mk.at;   // (a moving goal in steps of a tile: the line is worked out again as it moves)
  }
  /** the radar's blips: [{ x, y, color, shape }] (o.waypoint false: without the waypoint, which the big map draws itself) */
  blips(o = {}) {
    const out = [];
    // (the job's own markers and the waypoint pinned to the rim when far: which way to go)
    if (this.R.active) { for (const mk of this.R.markers) if (!mk.gone && mk.blip) { const a = mk.actor; out.push({ x: a ? a.x : mk.at[0], y: a ? a.y : mk.at[1], color: mk.color, shape: a ? 'diamond' : 'square', edge: true }); } }
    else {
      for (const m of this.available()) { const at = giverAt(this.W.city, m), g = m.gang && get('gangs', m.gang); out.push({ x: at[0], y: at[1], color: g ? g.colors[0] : '#ffe066', shape: g ? g.icon || 'square' : 'square', label: m.title }); }
      for (const { at } of this.startable()) out.push({ x: at[0], y: at[1], color: '#5af0ff', shape: 'flag' });
      if (this.waypoint && o.waypoint !== false) out.push({ x: this.waypoint[0], y: this.waypoint[1], color: '#7af0ff', shape: 'flag', edge: true });
    }
    return out;
  }
  /** the HUD's part, on the UI layer: the objective, the timer, the race's checkpoint, the subtitles (Settings: on by
   *  default, the speaker's name in colour), the pops, a hold-up's bar, the prompt at a door (o.blocked: another's;
   *  o.objective false: the objective off, a cabinet's screen in front of the street; o.high: the objective at the top,
   *  over the skyline: MODE 7 and the chase camera hold the player's vehicle where its band would be; o.tip: the right edge
   *  of a hint's box at the top left, the band below it) */
  hud(P, o = {}) {
    const R = this.R, t = this.W.game.real || 0, L = hudLayout(P), cx = P.W / 2, fw = footWidth(P);
    if (R.state === 'running' && R.objective && !this.card && !this.demo && o.objective !== false) {   // (on a band of its own: over a busy street it had blurred into the scene)
      // (a control named in it, '{interact} to hop on': drawn in the player's own glyphs)
      const tok = r => /\{[a-zA-Z]+(:[a-zA-Z]+)?\}/.test(r), wd = r => (tok(r) ? P.promptWidth(r) : P.width(r));
      const rows = wrapLines(P, str(R.objective.text), fw - 14).slice(0, 2), bw = Math.min(fw, Math.max(...rows.map(wd)) + 14), y = o.high ? (o.tip && o.tip + 6 > cx - bw / 2 ? L.sy0 + 37 + 2 * L.m : L.sy0 + 24 + L.m) : L.objective, LH = lineStep(1);   // (o.tip: the right edge of the hint's box at the top left; at the top the band goes below it where they would meet)   // (its lines the font's: U6 P7)
      P.fill(cx - bw / 2, y - 3, bw, rows.length * LH + 5, '#05030c', .6);
      rows.forEach((r, i) => (tok(r) ? P.prompt(r, cx, y + i * LH, { align: 'center', color: '#f0ecff' }) : P.text(r, cx, y + i * LH, '#f0ecff', { align: 'center' })));
    }
    if (R.timer && R.state === 'running' && !this.demo) { const s = Math.ceil(R.timer.left), txt = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; P.text(R.timer.label ? T('timer', { label: R.timer.label, time: txt }) : txt, L.timer[0], L.timer[1], s <= 10 && Math.floor(t * 3) % 2 ? '#ff5a4a' : '#ffe066', { align: 'right', scale: 2 }); }
    if (R.course && R.state === 'running' && !this.demo) P.text(T('checkpoint', { n: String(R.checkpoint + 1 + R.lap * R.course.length), of: String(R.course.length * (R.laps || 1)) }), L.timer[0], L.timer[1] + (R.timer ? 18 + lineMore(2) : 0), '#5af0ff', { align: 'right' });   // (the checkpoint ahead: which one, a position, as text)
    const Ls = R.lines || this.events.R.lines; if (Ls && Ls.list[Ls.i] && setting(this.app.game, 'subtitles', true)) drawSubtitle(P, str(Ls.name), Ls.color, str(Ls.list[Ls.i]), L.sub);   // (the speaker and the line, in the player's language)
    const popH = 30 + lineMore(1) + lineMore(2);   // (a pop: its title's line and its sum's at scale 2)
    this.pops.forEach((q, i) => { const y = L.sy0 + 54 + 2 * L.m + i * popH, a = Math.min(1, q.t * 2), cash = isLine(q.line) ? q.line.line : '', big = cash === PLUS || cash === MINUS; P.g.globalAlpha = a; P.text(q.title, cx, y, q.color, { align: 'center' }); if (q.line) P.text(q.line, cx, y + lineStep(1), big ? (cash === MINUS ? '#ff8a5a' : '#7aff8a') : '#f0ecff', { align: 'center', scale: big ? 2 : 1 }); P.g.globalAlpha = 1; });   // (a sum of money, by its line: a big number)
    const hp = this.holdups && this.holdups.progress(); if (hp) P.holdPrompt(T('holdup.prompt'), cx + (P.rtl ? -9 : 9), L.hold, hp.t, { align: 'center', color: '#ff8a5a' });   // (the hold-up: the ring fills while the gun stays on them; the ring and its words centred together, the ring at the words' start: their right in a right-to-left language)
    if (this.prompt && !this.card && !o.blocked) P.prompt(this.prompt.text, cx, L.prompt, { align: 'center', color: this.prompt.color });
  }
  /** the career's share of the sim hash */
  hash() { const S = this.save; return [...this.R.hash(), ...this.events.hash(), S.missions.done.length, S.collectibles.length, S.stunts.length, S.properties.length, ...(this.holdups ? this.holdups.hash() : [])]; }
  /** for game.debug.snapshot() */
  debug() {
    const R = this.R;
    return { mission: R.active || R.state === 'passed' ? R.id : null, state: R.state, stage: R.stage ? R.stage.id : null, objective: R.objective ? str(R.objective.text) : null, hint: R.objective && R.objective.hint ? R.objective.hint.kind : null,
      timer: R.timer ? Math.ceil(R.timer.left) : null, card: this.card ? this.card.id : null, event: this.events.active ? this.events.R.id : null, completion: completion(this.save).pct, actors: R.actors ? R.actors.count : 0 };
  }
}
// does a vehicle fit an activity's start.vehicle (a definition id, a class, a role, or a list of them)?
function fits(need, v) { const l = Array.isArray(need) ? need : [need]; return l.some(n => n === v.def.id || n === v.cls || n === v.def.role || n === v.def.model); }
// a card as a screen of the kit: its lines over its list (the card's own sel, so a card made again keeps its place), ○
// and Options back out (a choice can't be backed out of), a card without items continues on ✕ or a click
function cardScreen(C, card) {
  const items = card.items || [], list = items.length ? new List({ id: 'card-' + card.id, items, color: card.color }) : null;
  if (list) { card.sel = Math.max(0, Math.min(items.length - 1, card.sel || 0)); Object.defineProperty(list, 'sel', { get: () => card.sel, set: v => { card.sel = v; }, configurable: true }); }
  const back = () => { if (card.back) card.back(); else C.close(); };
  const scr = {
    id: card.id, career: C, title: card.title, color: card.color, w: 320, list, sticky: true,
    info: [...(card.medal ? [{ text: MEDALS[card.medal] || up(card.medal), color: MEDAL[card.medal] || UI.ink, scale: 2 }] : []), ...(card.body || [])],
    legend: card.legend || (items.length ? (card.back && card.id === 'choice' ? T('legend.select') : T('legend.select_back')) : T('legend.continue')),
    back: () => { back(); return true; },
    update(nav, mouse) {
      if (nav.close) { back(); return 'back'; }
      if (!items.length && (nav.confirm || mouse.click) && card.confirm) { card.confirm(); return 'confirm'; }
      return null;
    },
  };
  if (card.style === 'phone') scr.draw = (P, U, live) => drawPhone(P, scr, card, C, live);
  return scr;
}
// the phone: a handset at the foot of the screen's right, one column of big rows with an icon each, its time at the top;
// its lines the font's (U6, P7), and in a right-to-left language its rows mirrored: the icon at the right, the words
// from the right, the time at the top right and the card's name at the top left
function drawPhone(P, scr, card, C, live = true) {
  const rows = (card.body || []).flatMap(l => (card.wrap ? E.font.wrap(str(l), card.wrap, {}) : [l]));   // (a text's lines wrapped to the handset, in the player's language)
  const m = lineMore(1), LH = lineStep(1), list = scr.list, [, sy0, sx1, sy1] = P.safe, body = rows.length, fixed = 44 + m + body * LH + (body ? 4 : 0) + 26 + m + 8;
  // (six rows a page, as tall as the screen allows; at HUD size Large or Huge on 320 x 180 UI pixels, fewer a page: a row
  // never under 20 for its label and its line under it (and the more their lines need), the frame inside the safe area:
  // one row a page where two would leave it, a language's taller lines at HUD size Huge)
  const r0 = 20 + 2 * m, per = Math.max(1, Math.min(6, Math.floor((sy1 - sy0 - fixed) / r0))); if (list) list.per = per;
  const items = list ? list.items : [], page = list ? list.page : 0, pages = list ? list.pages : 1, shown = items.slice(page * per, page * per + per);
  const RH = Math.max(r0, Math.min(r0 + 4, Math.floor((sy1 - sy0 - fixed) / per))), w = 188, h = fixed - 8 + per * RH, x = sx1 - w - 4, y = Math.max(sy0 + 4, sy1 - h - 4), box = [x, x + w];
  P.shade(.35);
  P.panel(x - 4, y - 4, w + 8, h + 8, { kind: 'phone', bg: ['#0c0a16', '#05030c'], border: '#4a4470' });
  P.fill(x + 4, y + 6, w - 8, h - 12, '#141026');
  const cw = P.text(C.W.clock && C.W.clock.label ? C.W.clock.label() : '', x + 10, y + 10, UI.mute, { box }).w;
  // (the page count between the clock and the card's name, 6 clear of each; a name that leaves it no room is cut to)
  const pw = P.pagesWidth(page, pages), room = w - 20 - cw - (pw ? pw + 12 : 6), title = P.width(card.title) > room ? cutTo(q => P.width(q), str(card.title), room) : card.title;
  const tw = P.text(title, x + w - 10, y + 10, card.color || UI.cyan, { align: 'right', box }).w;
  if (pages > 1) P.pages(page, pages, Math.max(x + 16 + cw + pw, Math.min(x + w / 2 + 12, x + w - 16 - tw)), y + 10, box);
  let yy = y + 26 + m;
  for (const l of rows) { P.text(l, x + w / 2, yy, UI.dim, { align: 'center' }); yy += LH; }
  if (body) yy += 4;
  if (list) {
    list.rows = [];
    shown.forEach((it, i) => {
      const k = page * per + i, on = k === list.sel, ry = yy + i * RH - (on ? 1 : 0), col = it.disabled ? UI.off : on ? UI.ink : UI.dim;
      if (on && live) P.focus(x + 6, ry - 1, w - 12, RH, card.color || UI.cyan);
      phoneIcon(P, it.icon || 'dot', P.rtl ? x + w - 28 : x + 12, ry + 4 + (m >> 1), it.disabled ? UI.off : it.color || card.color || UI.cyan);
      P.text(it.label, x + 34, ry + 3, col, { box });
      const sub = it.right !== undefined ? (it.sub ? T('phone.row', { right: it.right, sub: it.sub }) : it.right) : it.sub;
      if (sub) P.text(sub, x + 34, ry + 13 + m, it.disabled ? UI.off : UI.mute, { box });
      list.rows.push({ i: k, x: x + 6, y: yy + i * RH, w: w - 12, h: RH });
    });
    P.rec.list(list.id, shown.length, page, pages, list.rows.map(r => ({ label: str(items[r.i].label), x: r.x, y: r.y, w: r.w, h: r.h })), live);
  }
  P.legend(scr.legend, x + w / 2, y + h - 16 - m);
}
// a phone row's icon, 16 x 16, drawn by code
function phoneIcon(P, kind, x, y, c) {
  const f = (a, b, w, h) => P.fill(x + a, y + b, w, h, c);
  if (kind === 'contacts') { f(5, 1, 6, 6); f(3, 9, 10, 6); }
  else if (kind === 'texts') { f(1, 2, 14, 9); f(4, 11, 3, 3); }
  else if (kind === 'jobs' || kind === 'job') { f(5, 2, 6, 2); f(1, 4, 14, 10); P.fill(x + 1, y + 8, 14, 1, '#141026'); }
  else if (kind === 'snap') { f(1, 4, 14, 10); f(5, 2, 6, 2); P.fill(x + 6, y + 7, 4, 4, '#141026'); }
  else if (kind === 'settings') { f(6, 1, 4, 14); f(1, 6, 14, 4); f(3, 3, 10, 10); P.fill(x + 6, y + 6, 4, 4, '#141026'); }
  else if (kind === 'cab') { f(2, 6, 12, 6); f(4, 3, 8, 3); P.fill(x + 3, y + 12, 3, 3, '#05030c'); P.fill(x + 10, y + 12, 3, 3, '#05030c'); }
  else if (kind === 'pin') { f(4, 1, 8, 8); f(6, 9, 4, 3); f(7, 12, 2, 3); }
  else if (kind === 'bomb') { f(4, 6, 8, 8); f(3, 8, 10, 4); f(6, 4, 4, 2); f(9, 1, 2, 3); P.fill(x + 11, y, 2, 2, '#ffe066'); }
  else f(5, 5, 6, 6);
}
