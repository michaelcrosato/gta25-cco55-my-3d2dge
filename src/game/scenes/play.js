// Free roam in Lowtown (PLAN.md 9.1; M2: the city in all three views; M3: the crew on foot and the fights; M4: the
// vehicles: get in with △ / E by any door, jack the driver, drive, bail out; the L's trains and the MPD Eye). The three
// protagonists live in the city as Peds: Dex starts at the safehouse (#play/<poi> starts him at any point of interest:
// #play/bank-door, #play/marina), Viv at the Greasy Spoke, Gus at the car wash. The player possesses one through the
// HumanController's Intent; hold d-pad down (Z) for the character wheel and the switch camera, hold L1 (Q) for the
// weapon wheel. Pickups lie where the district puts them; Molotovs, grenades and rockets light the Fire grid. Crimes
// earn stars (M6: the police come; lose them out of sight, at Spray & Pray in a car, or a star with a bribe); WRECKED
// wakes you at the hospital, NABBED at the precinct without your guns, each for a fee. The world
// clock runs from night (?time=day | dusk | night | dawn | <hour>) and the weather changes with it (?weather=clear |
// overcast | rain | storm | fog holds one); Dock Road's drawbridge lifts every 3 game hours (?bridge=up starts it up).
// ?crowd=1 tops the real crowd and cars round the focus up to the perf gate's 40 walkers and 20 cars with stand-ins
// (presentation only); ?traffic=0 empties the streets and sidewalks; ?tour=1 drives the camera round the district's tour
// at car speed and ?perf=1 records each frame's times (tools/perf.mjs).
// M7: the First Lowtown Bank. △ / E at its door (or at the sewer grate round the side) fades into the interior; the city
// stands still meanwhile (its clock, weather, traffic, crowd and police unstepped, its BUS scope muted, its hash kept), and
// the interior runs its own guards, CCTV and noise (MOTOR's InteriorRun). Taken from behind, a guard goes down quietly
// (the attack button); seen past the counter, with a gun out or wanted, the guards come; a camera that sees you raises the
// alarm and the stars. △ at a door goes back out: by the door you came in, to the spot you left; by the other, to its
// own. #interior/bank starts inside.
// M8: the career (career.js) on top: the missions and their givers, the activities, the random events, the shops, the
// properties, the tokens, the stunt jumps, the hold-ups, the phone (d-pad up / T: jobs, cabs, contacts, completion) and
// the save (△ at the safehouse; the autosave after a mission or a job). #mission/<id>/<stage> starts a mission at a
// stage; ?bot=1 has the mission bot play it (?bot=pad: its wishes kept for a pad, tools/bot.mjs --pad); ?load=<slot>
// loads a save (the title's NEW GAME starts the prologue).
// M11: the attract mode plays it too (PLAY.make(app, demo)): a fresh world from demo.seed() each time it is entered, a
// blank save never written, the career's demo (the director's reels, played by its bot), no pause, no phone, the
// views the director's.
import { E, def, get, all, expose, BUS, RNG, TUNE, knob, FloorChunks, WorldClock, Weather, Drawbridge, Transit, Crossings, Arcade, skyAt, indoorSky, InteriorRun, drawBoxModel, carModel,
  Ped, Crew, Combat, CombatFX, Wheel, WeaponWheel, wheelPointer, drawPedHud, drawAimMarks, losClear, clearIntent, makeIntent,
  Fleet, VehicleFX, drawVehicle, drawTrain, drawVehicleHud, spawnFleet, boardingFor, inReach, exitFor, standable, boxDistance, stationLabel, modelOf, SpeedZoom, CityLife, AutoPlayer, roadsOf, flyer, aloft,
  Radar, drawWanted, hudLayout, drawSubtitle, setting, toggled, flashScale, resetActorIds, DIFFICULTY, Onboarding, Radio, AudioDirector, SfxMap, Rumble, Haptics, PhotoMode, Overlays, devScreen, WEATHERS, lines, str, up, lineMore } from '../../motor/index.js';
import { VIGNETTE_PROPS } from '../characters/vignette-props.js';
import { Career } from './career.js';
import { cityFor, citySeed } from './lowtown.js';
import { pauseScreen } from '../ui/pause.js';
import { TIPS } from '../ui/tips.js';
import { makeSaves, blankSave, normalizeSave } from '../save.js';
import LINES from './play.lines.json' with { type: 'json' };
const T = lines(LINES, 'play');   // (its words: play.lines.json, U6)

/** the perf stand-ins: walkers and parked cars at fixed offsets round the focus (a seeded spread, the same each run).
 *  The walkers are the engine's classic rigs, the crowd's look (D13): the protagonists keep the detailed one */
function standIns() {
  const r = E.rng(77), pick = l => l[Math.floor(r() * l.length)], peds = [], cars = [];
  for (let i = 0; i < 40; i++) {
    const c = pick(['#c84a3a', '#3a6ac8', '#e8c040', '#3a8a5a', '#8a3a8a', '#e0e0e4']);
    peds.push({ ox: (r() * 2 - 1) * 170, oy: (r() * 2 - 1) * 150, ph: r() * 6.3, sp: 30 + r() * 25, rig: new E.Humanoid({ size: .9, style: 'classic', build: pick(['chibi', 'heroic', 'bulky']), outfit: pick(['shirt', 'coat', 'tunic']), hair: pick(['short', 'spiky', 'long', 'bald']), weapon: null,
      colors: { skin: pick(['#c8906a', '#8a5a3a', '#e0b090', '#5a3a2a']), hair: pick(['#1e1a22', '#6a4a2a', '#c8a050']), cloth: c, coat: E.shade(c, -.3), pants: pick(['#2a3048', '#3a3a3a', '#5a4a3a']), boot: '#18161c' } }) });
  }
  for (let i = 0; i < 20; i++) cars.push({ ox: (r() * 2 - 1) * 190, oy: (r() * 2 - 1) * 160, h: pick([0, Math.PI / 2, Math.PI, -Math.PI / 2]), model: carModel({ color: pick(['#c8423a', '#3a6ac8', '#d8c8a0', '#3a8a5a', '#2a2a30', '#e0e0e4']) }) });
  return { peds, cars };
}
knob('Camera', 'camLead', 'Driving look-ahead', .32, 0, 1, .02, 'Seconds of a vehicle\'s travel the ISO camera looks ahead of it');
knob('Wanted', 'hospitalFee', 'Hospital bill', 100, 0, 5000, 10, 'What WRECKED costs ($)');
knob('Wanted', 'bailFee', 'Bail', 250, 0, 5000, 10, 'What NABBED costs ($), the guns aside');
knob('Wanted', 'resprayFee', 'Respray', 100, 0, 5000, 10, 'What Spray & Pray charges to lose the stars ($)');
knob('Wanted', 'cardTime', 'WRECKED and NABBED last', 3.2, 1, 10, .1, 'Seconds the card shows before the respawn');
const NOAIM = { candidates: [], level: 'off' };
const REFUSED = { wanted: T('refused.wanted'), mission: T('refused.mission'), down: T('refused.down'), busy: null, same: null, unknown: null };   // (by the crew's reason code)
const DOWN = { wrecked: { text: T('down.wrecked'), color: '#ff3a3a', tint: ['#280000', .35] }, nabbed: { text: T('down.nabbed'), color: '#5a9aff', tint: ['#000828', .35] } };
const DOOR_R = 22, DOOR_FADE = .3;   // (how near a door's spot you stand to go through it; each half of its fade, s)

export const PLAY = {
  /** demo: the attract mode's ({ seed() -> the world's seed }), or null; opts.district: one of the Proving Ground's
   *  districts, played as free roam alone (a district the career plays comes by a crossing, a save, a job's deep link or
   *  ?dev=1&district=<id>); opts.bot: the career's bot plays what it starts (the mission bench) */
  make(app, demo = null, opts = {}) {
    const { game, views, human, footprint, links, stage, bindings: B } = app;
    let city, map, cityR, floor, clock, weather, bridges = [], hoodName = '', tour = null, rec = null, crowd = null;
    let crew, combat, fx, weaponWheel, switchWheel, holdS = 0, toast = null, down = null, prevView = null, mouse0 = null, radar = null, inShop = false, lastCause = null;
    let fleet, vfx, zoom, fleetCount = null, lastRadio = null, lastT = 0, board = null, life = null, unsub = [], auto = null;
    let inside = null, transit = null, door = null, takedown = null, rails = null, stairs = null, lcar = null, spot = null, cab = null;   // (spot: an interior's spot in reach, a cabinet; cab: the cabinet played)   // (the interior the player is in; a door's fade; the door or the guard the prompt offers)
    let district = 'lowtown';   // (the district played: Lowtown, Ironside, a Proving Ground one)
    let crossings = null, leaving = null;   // (the district's crossings to the others; leaving: the crossing being made, the fade under way)
    let career = null, save = null;   // (M8: the career on top of free roam, and the save it plays)
    let switchLatch = false;   // (the character wheel opened by a press, Settings, ACCESS)
    // photo mode (PLAN.md 8.22): the world stands still while the camera roams; a photo frames the bodies and the cars
    const photo = new PhotoMode({ game, stage, views, bindings: B, canvas: () => (typeof document !== 'undefined' ? document.getElementById('game') || document.querySelector('canvas') : null),
      bodies: () => (inside ? inside.run.combat.bodies : combat ? combat.bodies : []), vehicles: () => (inside || !fleet ? [] : fleet.vehicles) });
    const tips = new Onboarding(game, TIPS); let playT = 0, wheelT = 0;   // (the first-time hints; seconds of play, and at the wheel)
    // 52in1's round (PLAN-52IN1.md U4, U5): the session (motor/hub/session.js), its round (a rounds entry, or a moment's:
    // motor/hub/moments.js momentRound), its report, and
    // whether its job has begun (a job over once begun ends the round)
    let session = null, round = null, report = null, begun = false;
    // the page's address (?key=value: a deep link's switches, the tools' and the tests'): none of it in a round, whose
    // world and player come from the round alone, the same on every copy whatever the link (PLAN-52IN1.md SES-4; its
    // mission bot, a test's or a tool's, comes by scenes/session.js)
    const page = k => (session ? null : links.query.get(k));
    // the sound (M10, presentation): the radio's stations as timelines (the same each seed), the director playing what
    // the possessed one's vehicle is tuned to and a job's score, the continuous voices and the SFX map; fed each frame
    let radio = null, sound = null, sfx = null, rumble = null, haptics = null, crowdNear = 0, crowdT = 0, lastF = 0;
    let pilot = null;   // (tests and tools: a function (dt, ped) -> Intent in place of the player's controller)
    let slow = 1;   // (a job's slow motion: m.slowmo)
    const saves = makeSaves();
    const lead = [0, 0];
    const idle = makeIntent(), TOUR_SPEED = 300;   // (the tour: a sports car's top speed, PLAN.md 7.6)
    const hero = () => crew.ped, chOf = id => get('characters', id);
    function spawnCrew(startPoi) {
      crew = new Crew(); combat = new Combat({ game, city });
      const taken = [];
      for (const ch of all('characters').filter(c => c.protagonist)) {
        const first = !crew.active; let at = (first && startPoi && city.poi(startPoi)) || city.poi(ch.start.poi) || city.poi('safehouse');
        // (a deep link to another one's hangout puts the possessed one on that spot: the other stands a few steps aside)
        if (taken.some(q => Math.hypot(q.x - at.x, q.y - at.y) < 16)) at = [[-22, 0], [22, 0], [0, 22], [0, -22], [-30, 18], [30, 18]].map(([dx, dy]) => ({ x: at.x + dx, y: at.y + dy }))
          .find(q => city.walkable(Math.floor(q.x / city.T), Math.floor(q.y / city.T)) && !taken.some(o => Math.hypot(o.x - q.x, o.y - q.y) < 16)) || at;
        taken.push(at);
        const p = new Ped({ x: at.x, y: at.y, faction: 'crew', character: ch.id, look: ch.outfits[0], weapons: ch.start.weapons, ammo: ch.start.ammo, ability: ch.ability });
        const gun = ch.start.weapons.find(w => w !== 'fists'); if (gun) p.inv.select(gun);
        crew.add(ch.id, p); combat.add(p);
      }
      for (const s of city.pickupSpots) combat.pickups.place({ kind: s.kind, item: s.item, amount: s.amount, x: s.x, y: s.y, respawn: s.respawn });
      fleet = new Fleet({ city, combat, bridges, game });
      const fl = get('fleets', district) || get('fleets', 'lowtown'); fleetCount = fl ? spawnFleet(fleet, city, fl, city.seed) : null;   // (the district's own: Lowtown's for a lab)
      rails = new Transit(city, fleet);   // (the L's stations: their stairs, boarding a stopped train, riding it)
      if (life) life.dispose();
      life = page('traffic') === '0' ? null : new CityLife({ city, fleet, combat, footprint, spec: fl || {}, respect: save.respect, isPlayer: id => !!crew.ped && crew.ped.id === id });   // (?traffic=0: an empty city; respect: the save's)
    }
    // the vehicle the possessed one could get into now: the nearest in reach, by its nearest door (the driver's seat)
    function boardTarget(p) {
      let best = null;
      for (const v of fleet.near(p.x, p.y, 70)) { if (!inReach(p, v)) continue; const plan = boardingFor(p, v, 0); if (plan && (!best || plan.dist < best.dist)) best = plan; }
      return best;
    }
    const PROMPT = { enterCar: 'prompt.get_in', carjack: 'prompt.jack', mount: 'prompt.ride', breakIn: 'prompt.break_in' };   // (by the boarding's kind: its prompt's line)
    // what a pickup does for the one who walks over it (true: it was used)
    function take(p, k) {
      const c = career && career.take(p, k); if (c !== null && c !== undefined) return c;   // (a Moto Token, a mission's item)
      if (k.kind === 'health') { if (p.vitals.health >= 100) return false; p.vitals.heal(k.amount); return true; }
      if (k.kind === 'armor') { if (p.vitals.armor >= 100) return false; p.vitals.addArmor(k.amount); return true; }
      if (k.kind === 'weapon') { const had = p.inv.has(k.item); p.inv.give(k.item, k.amount); if (!had) toast = { text: get('weapons', k.item)?.name || k.item, caps: true, t: 2 }; BUS.emit('pickup', { item: k.item, by: p.id }); return true; }
      if (k.kind === 'ammo') { if (!p.inv.has(k.item)) return false; p.inv.give(k.item, k.amount); return true; }
      if (k.kind === 'cash') { crew.fund += k.amount; BUS.emit('cash', { amount: k.amount, reason: 'pickup' }); toast = { text: T('toast.cash', { amount: String(k.amount) }), t: 1.5 }; return true; }
      if (k.kind === 'bribe') { const W = wanted(); if (!W || !W.stars) return false; W.lose(1); BUS.emit('pickup', { item: 'bribe', by: p.id }); toast = { text: T('toast.bribed'), t: 2 }; return true; }   // (a star off; left lying with none)
      BUS.emit('pickup', { item: k.kind, by: p.id }); return true;
    }
    const wanted = () => life && life.wanted;
    const turfOf = () => all('gangs').map(q => ({ hoods: q.turf, color: q.colors[0], pattern: q.pattern }));   // (the radar's hatching)
    const stars = () => { const W = wanted(); return W ? W.stars : 0; };
    // WRECKED and NABBED: the card for downTime, then a fresh start at the hospital or the precinct, a fee, the stars
    // cleared (and, nabbed, the guns gone: not a job's tools)
    function respawn(kind, who = null) {
      const p = who || hero(), poi = city.poi(kind === 'nabbed' ? 'precinct' : 'hospital'), fee = kind === 'nabbed' ? TUNE.bailFee : TUNE.hospitalFee;   // (who: the one who went down)
      // (out on the sidewalk in front, the nearest within 4 tiles: a forecourt has its trees, and one stood in front of them)
      const TS = city.T, cx = Math.floor(poi.x / TS), cy = Math.floor(poi.y / TS); let at = null;   // (TS: a tile's size; T is the lines')
      for (let r = 0; r <= 4 && !at; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++)
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && city.surfaceAt(cx + dx, cy + dy) === 'walk' && city.walkable(cx + dx, cy + dy) && (!at || Math.hypot(dx, dy) < at.d)) at = { x: (cx + dx + .5) * TS, y: (cy + dy + .5) * TS, d: Math.hypot(dx, dy) };
      at = at || poi;
      if (p.seat) p.seat.vehicle.unseat(p); p.boarding = null;
      if (p.dead) p.revive(at.x, at.y); else { p.place(at.x, at.y, 0); p.mover.vx = p.mover.vy = 0; }
      if (kind === 'nabbed') { const gone = p.inv.strip((id, spec) => spec.keep); if (gone.length) BUS.emit('confiscated', { weapons: gone }); }
      const paid = Math.min(crew.fund, fee); crew.fund -= paid; BUS.emit('cash', { amount: -paid, reason: kind === 'nabbed' ? 'bail' : 'hospital' });
      if (life && life.police) life.police.reset(kind);
      game.cam.snap = true;   // (a cut to the hospital or the precinct, not a slide across town)
      toast = { text: T(kind === 'nabbed' ? 'toast.bail' : 'toast.hospital', { amount: String(paid) }), t: 2.5 };
      BUS.emit('respawn', { kind, x: Math.round(at.x), y: Math.round(at.y) });
    }
    // Spray & Pray's bay: its frontage out at the curb, in front of the door (the door stands back across the sidewalk,
    // and turning in off Canal Street a car's turning circle swung it into the lamp posts short of the door's reach)
    let bay = null;
    const sprayBay = () => {
      const shop = city && city.poi('spray-pray'); if (!shop) return null; if (bay && bay.shop === shop) return bay.at;
      const G = roadsOf(city).graph, n = G.nearestLane(shop.x, shop.y, null, 0, 200), q = n && G.pointOn(n.lane, n.s);
      bay = { shop, at: q ? [Math.round(shop.x + (q[0] - shop.x) * .6), Math.round(shop.y + (q[1] - shop.y) * .6)] : [shop.x, shop.y] }; return bay.at;
    };
    // Spray & Pray: drive in wanted and out of sight, pay, and the car comes out another colour with the stars gone
    function respray(p, v) {
      const W = wanted(), at = sprayBay(); if (!W || !W.stars || !at || v.driver !== p || v.speed > 40 || Math.hypot(v.x - at[0], v.y - at[1]) > 44) { inShop = false; return; }
      if (W.seen) { if (!inShop) toast = { text: T('toast.watched'), t: 2 }; inShop = true; return; }   // (said once a visit; out of sight, it goes ahead)
      if (inShop === 'broke') return; inShop = true;
      if (crew.fund < TUNE.resprayFee) { toast = { text: T('toast.broke', { fee: String(TUNE.resprayFee) }), t: 2 }; inShop = 'broke'; return; }
      if (crew.fund < TUNE.resprayFee) { toast = { text: T('toast.broke', { fee: String(TUNE.resprayFee) }), t: 2 }; return; }
      crew.fund -= TUNE.resprayFee; BUS.emit('cash', { amount: -TUNE.resprayFee, reason: 'respray' });
      const pal = v.def.palette || [v.color], next = pal[(Math.max(0, pal.indexOf(v.color)) + 1) % pal.length]; v.color = next !== v.color ? next : '#' + ((parseInt(v.color.slice(1), 16) ^ 0x5a5a5a) >>> 0).toString(16).padStart(6, '0');
      v.flats = 0; if (v.body) v.body.flat = 0;
      W.clear('respray'); BUS.emit('respray', { vehicle: v.id, color: v.color }); toast = { text: T('toast.resprayed', { fee: String(TUNE.resprayFee) }), t: 2.5 };
    }
    // the player's aim assist and the damage they take (Settings, GAME): theirs to choose; the bot's always the defaults,
    // and a 52in1 round's (one set of rules on every copy, whatever a player sets from the pause: PLAN-52IN1.md 3.3)
    const fixedRules = () => !!session || !!(career && career.bot);
    const assist = () => (fixedRules() ? 'standard' : setting(game, 'aimAssist', 'standard'));
    const hurtScale = () => (fixedRules() ? 1 : DIFFICULTY[setting(game, 'difficulty', 'normal')] || 1);
    const aimCtx = () => ({ candidates: combat.bodies.filter(b => b.aimable && !b.dead), toScreen: (x, y, z) => views.screenVec(x, y, z), los: (s, c) => losClear(map, s, c, city.decks), level: assist() });
    function switchItems() {
      const ANG = { dex: Math.PI, viv: -Math.PI / 2, gus: 0 };
      const items = crew.order.map(id => {
        const m = crew.member(id), ch = chOf(id), hood = city.hoodAtPoint(m.ped.x, m.ped.y), ok = crew.canSwitch(id, { wanted: stars() });
        return { id, label: ch.name, short: ch.short, sub: id === crew.active ? T('wheel.you') : T('wheel.where', { place: hood ? hood.name : T('lowtown'), health: Math.round(m.ped.health) }), color: ch.color, angle: ANG[id], disabled: id !== crew.active && !ok.ok,
          icon: (g, x, y, r) => { const s = Math.round(r * 1.6); m.ped.rig.portrait(g, Math.round(x - s / 2), Math.round(y - s / 2), s, { frame: false, bg: null }); } };
      });
      return { items, sel: Math.max(0, crew.order.indexOf(crew.active)) };
    }
    // the dev menu and its overlays (?dev=1; PLAN.md 8.23): ` or the pause's DEV MENU
    const devOn = () => page('dev') === '1', overlays = new Overlays(); let devKey0 = false;
    function openDev() {
      const S = app.ui.screens; if (!devOn() || demo || S.top) return false;
      S.open(devScreen(app, { overlays, toast: s => { toast = { text: s, t: 2 }; },
        world: { hour: () => clock.hour, setHour: h => clock.set(h), weather: () => weather.state || 'clear', weathers: WEATHERS, setWeather: s => weather.set(s),
          stars: () => stars(), setStars: n => { const w = life && life.wanted; if (w) { if (n) w.set(n, 'dev'); else w.clear(); } },
          pois: city.pois.filter(q => q.kind !== 'door').map(q => q.id), teleport: id => { const q = city.poi(id); if (q) { const n = roadsOf(city).walks.nearestNode(q.x, q.y, 400); hero().place(n ? n.x : q.x, n ? n.y : q.y); game.cam.snap = true; } },
          vehicles: all('vehicles').map(d => d.id), spawn: id => { const p = hero(), v = fleet.spawn(id, p.x + 40, p.y, 0, { owner: 'world' }); if (v) fleet.wake(v); } },
        go: { missions: all('missions').map(m => ({ id: m.id, title: up(m.title || m.id), stages: (m.stages || []).map(s => s.id) })), activities: all('activities').map(a => ({ id: a.id, title: up(a.title || a.id), levels: a.levels || 1 })),
          start: (id, q) => career.startMission(id, q), zones: all('provingZones').map(z => z.id), zone: id => game.go('proving', { route: ['proving', id] }),
          // (a district the career plays, the game carried there as by a crossing, at its safehouse)
          districts: all('districts').filter(d => d.career).map(d => ({ id: d.id, name: up(d.name), go: () => game.go('play', { carry: carryOut(d.id, { stars: 0, vehicle: null }) }) })) } }));
      return true;
    }
    // into photo mode, when free to (not in the demo, a card, a wheel, the switch, a fade, WRECKED or NABBED)
    function enterPhoto() { if (demo || !crew || crew.switching || (career && career.busy) || weaponWheel.open || switchWheel.open || transit || down) return false; return photo.enter(hero()); }
    function trySwitch(id, forced = false, free = false) {   // (free: a reel's switch, as a player's but in its job)
      const r = crew.request(id, forced ? { forced: true, H0: stage.top.H || 320 } : { wanted: stars(), mission: !free && career && career.running ? career.R.spec : null, H0: stage.top.H || 320, vignetteAt: who => { const v = chOf(who).vignette, q = v && city.poi(v.poi); return q ? [q.x, q.y] : null; } },
        (m, fresh, at) => { if (fresh && at) m.ped.place(at[0], at[1], 0); });
      if (!r.ok) { if (REFUSED[r.reason]) toast = { text: REFUSED[r.reason], t: 2 }; return; }
      prevView = views.active; if (prevView !== 'top') game.setView('top');
    }
    // the doors: a city door (a 'door' point of interest with its interior) the body stands at, on foot
    function cityDoor(p) {
      if (p.seat || p.boarding || p.dead) return null; let best = null, bd = DOOR_R;
      for (const q of city.pois) if (q.kind === 'door' && q.interior) { const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { best = q; bd = d; } }
      return best;
    }
    // into an interior by a city door: the interior's own run and world, the city held still (its BUS scope muted)
    function goInside(poi) {
      const p = hero(), spec = get('interiors', poi.interior), d = spec.doors.find(q => q.from === poi.id) || spec.doors[0];
      const run = new InteriorRun({ id: poi.interior, game: game.headless ? null : game, isPlayer: id => crew.order.some(k => crew.member(k).ped.id === id),
        crime: e => { const W = wanted(); if (W) W.crime({ ...e, x: poi.x, y: poi.y }); } });   // (the alarm: the police hear of it at the door)
      const back = { x: p.x, y: p.y, z: p.z, facing: p.mover.facing, poi: poi.id, weapon: p.inv.current };
      p.aiming = false; p.inv.select('fists');   // (in through a door, the gun put away: drawing it again is for the guards to see)
      run.enter(p, d.id); p.mover.vx = p.mover.vy = 0;
      const M = run.map, fl = new FloorChunks({ w: M.w * M.T, h: M.h * M.T, paint: (g, x0, y0, x1, y1) => run.city.painter.paint(g, x0, y0, x1, y1) });
      inside = { id: poi.interior, run, back, map: M, city: run.city, floor: fl, name: spec.name };
      BUS.mute('world'); stage.setWorld({ map: M, city: run.city, floor: fl });
      game.cam.bounds = v => M.bounds(v); game.cam.snap = true; if (!game.headless) fl.warm(p.x, p.y, 420);
      BUS.emit('interior', { id: poi.interior, door: d.id, enter: true });
    }
    // back out by door d (null: carried out, WRECKED): by the door you came in, to the spot you left; by another, to its own
    function goOutside(d) {
      const p = hero(), I0 = inside; I0.run.leave(p); I0.run.dispose(); inside = null; takedown = null;
      BUS.unmute('world'); stage.setWorld({ map, city, floor });
      game.cam.bounds = v => map.bounds(v); game.cam.snap = true;
      if (d) {
        const same = d.from === I0.back.poi, q = same ? I0.back : city.poi(d.from) || I0.back;
        p.place(q.x, q.y, same ? I0.back.z : 0); p.mover.vx = p.mover.vy = 0; p.mover.facing = same ? I0.back.facing + Math.PI : Math.PI / 2;
        if (p.inv.current === 'fists' && I0.back.weapon && p.inv.has(I0.back.weapon)) p.inv.select(I0.back.weapon);   // (the gun back in hand, if it was)
      }
      if (!game.headless) floor.warm(p.x, p.y, 420);
      BUS.emit('interior', { id: I0.id, door: d ? d.id : null, enter: false });
    }
    // a door's fade: dark over DOOR_FADE, through the door at the dark, light again (the simulation's steps time it)
    const through = go => { transit = { t: 0, go, done: false }; };
    // a crossing (EXPANSION.md 2.1): the possessed one in an open crossing's gate, on foot or at the wheel, and the play
    // scene enters again with the district beyond (one map at a time, through the scene's fade): the save as it stands
    // (the career's snapshot, its district the new one), the view, the stars, and what they drive (its definition,
    // paint, mods, damage, radio and speed), set down at the far end of the same bridge. A job holds the bridge
    function crossAt(p, v) {
      if (leaving || !crossings || demo || session || (v && aloft(v))) return;   // (on the bridge: a helicopter or a plane in the air crosses nothing, and turns at the world's edge; a 52in1 round never travels, SES-3)
      const c = crossings.at(v ? v.x : p.x, v ? v.y : p.y); if (!c) return;
      if (career.R.active) { if (!toast) toast = { text: REFUSED.mission, t: 2 }; return; }
      leaving = { crossing: c.id, to: c.to };
      BUS.emit('crossing', { from: district, to: c.to, crossing: c.id, vehicle: v && v.driver === p ? v.def.id : null });
      game.go('play', { carry: carryOut(c.to, { via: c.via }) });
    }
    // what a re-entry carries to district `to` (o: more of it, or in its place)
    function carryOut(to, o = {}) {
      const p = hero(), v = p.seat && p.seat.vehicle, drives = v && v.driver === p ? v : null, snap = career.snapshot(); snap.district = to;
      return { to, from: district, save: snap, view: views.active, stars: stars(), vehicle: drives ? { ...drives.toJSON(), speed: Math.max(0, drives.body ? drives.body.u : 0), radio: drives.radio } : null, ...o };
    }
    // is a crossing open by the save's story? (?dev=1&bridges=open: every one)
    const opens = c => !c.opens || save.missions.done.includes(c.opens) || (devOn() && !demo && page('bridges') === 'open');
    // a crossing the story has just opened (the job that opens it done): the scene enters again where it stands, its
    // city built with the way through, the game carried as by a crossing
    function reopen() {
      const p = hero(), v = p.seat && p.seat.vehicle, at = v && v.driver === p ? v : null;
      leaving = { to: district };
      game.go('play', { carry: carryOut(district, { here: at ? { x: at.x, y: at.y, heading: at.heading } : { x: p.x, y: p.y, heading: p.mover.facing } }) });
    }
    // coming in by a crossing: set down at its arrival (a vehicle on the nearest lane running in), facing in, rolling on
    // as it came off the bridge; the stars as they were. Entering again where one stood (here): there, as one was
    function arrive(c) {
      const a = c.here || crossings.arrival(c.via); if (!a) return;
      const p = hero(), V = c.vehicle && get('vehicles', c.vehicle.def) ? c.vehicle : null; let x = a.x, y = a.y;
      if (V) {
        const G = roadsOf(city).graph, n = !c.here && G.nearestLane(x, y, a.heading, 0, 120), q = n && G.pointOn(n.lane, n.s); if (q) { x = q[0]; y = q[1]; }
        const v = fleet.spawn(V.def, x, y, a.heading, { color: V.color, mods: V.mods, owner: 'world' }), D = V.damage;
        if (D) { v.damage.health = Math.min(v.damage.max, D.health); Object.assign(v.damage.dents, D.dents || {}); v.damage.state = D.state === 'wrecked' ? 'smoking' : D.state; }
        if (V.radio) v.radio = V.radio;
        v.sit(p, 0); p.place(v.x, v.y, 0);
        if (v.body) v.body.u = Math.min(V.speed || 0, 120);
        fleet.wake(v);
      } else { p.place(x, y, 0); p.mover.facing = a.heading; }
      if (c.stars && life && life.wanted) life.wanted.set(c.stars, 'crossing');
      BUS.emit('arrived', { district, crossing: c.via });
      game.cam.snap = true; footprint.update(p.x, p.y);
    }
    // an arcade cabinet (play/arcade.js): its kit's own game, on a canvas of its own in a browser, drawn into its bezel
    function openCabinet() {
      const kit = get('arcadeKits', 'shooter'); if (!kit) return;
      const canvas = game.headless || typeof document === 'undefined' ? null : document.createElement('canvas');
      cab = { arcade: new Arcade({ E, kit, canvas }), canvas }; BUS.emit('arcadeOpen', { kit: kit.id });
    }
    // the cabinet's bezel (a dark frame, its marquee lit in the kit's colour) round the kit's screen, as tall as the frame
    // allows with the way back (the prompt) below it
    function drawCabinet(g, W, H) {
      const F = cab.arcade.frame, kit = cab.arcade.kit, h = Math.round(H * .8), w = Math.round(h * kit.res[0] / kit.res[1]), x = Math.round((W - w) / 2), y = Math.round(H * .08);
      g.fillStyle = 'rgba(5,4,14,.82)'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#14122a'; g.fillRect(x - 10, y - 18, w + 20, h + 26); g.fillStyle = kit.color; g.fillRect(x - 10, y - 18, w + 20, 12);
      E.font.text(g, str(kit.title), Math.round(W / 2), y - 16, '#07061a', { align: 'center', outline: false });
      if (F) { g.imageSmoothingEnabled = false; g.drawImage(F.img, 0, 0, F.w, F.h, x, y, w, h); }
    }
    function closeCabinet() { if (!cab) return; const A = cab.arcade; BUS.emit('arcadeClose', { kit: A.kit.id, best: A.state.best }); A.dispose(); cab = null; }
    // a door's spot on the floor: a ring that breathes, in the door's colour (yellow in, green out); a mission's marker too
    function doorRing(x, y, color, r = 9, z = 0) {   // (z: a ring up on a deck, the L's platform stairs)
      const t = game.real; stage.floor((g, P) => {
        const k = 1 + .12 * Math.sin(t * 4), pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2, q = P.proj(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, z); if (!q) return; pts.push(q); }
        g.strokeStyle = color; g.lineWidth = 1.5; g.globalAlpha = .85; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const q of pts) g.lineTo(q[0], q[1]); g.stroke(); g.globalAlpha = 1;
      });
    }
    // a hoop in the air (a mission marker's: a Crop Duster's ring, an Air Race's gate, EXPANSION.md X4): upright across
    // the way it is flown through (h), pulsing, drawn in depth with what stands round it, lit (it reads at night)
    function hoop(x, y, z, color, r = 40, h = 0) {
      const t = game.real, c = Math.cos(h + Math.PI / 2), s = Math.sin(h + Math.PI / 2);
      stage.shape(x, y, z, (g, P) => {
        const k = 1 + .06 * Math.sin(t * 4), pts = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, q = P.proj(x + c * Math.cos(a) * r * k, y + s * Math.cos(a) * r * k, z + Math.sin(a) * r * k); if (!q) return; pts.push(q); }
        g.strokeStyle = color; g.lineWidth = Math.max(1.5, 3 * pts[0][2]); g.globalAlpha = .9; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const q of pts) g.lineTo(q[0], q[1]); g.stroke(); g.globalAlpha = 1;
      }, { emissive: true });
    }
    // indoors: the interior's lamps, its guards and cameras, its doors, the possessed one and the fights' effects
    function drawInside(p, fx0, fy0) {
      const R = inside.run, T = R.map.T;
      R.lights((x, y, z, rad, c) => stage.light(x, y, z, rad, 1, c ? { color: c } : undefined));
      R.draw(stage);
      for (const d of R.spec.doors) { const m = R.city.marks[d.mark]; if (m && m.length) doorRing((m[0][0] + .5) * T, (m[0][1] + .5) * T, '#7aff8a'); }
      p.draw(stage, { xray: true });
      fx.draw(stage, R.combat, [fx0, fy0]);
      drawAimMarks(stage, p, game.real);
    }
    // the world the career and its missions see (live: the scene makes its parts again on enter)
    const world = {
      game, stage,
      setView: v => { if (demo && demo.view) demo.view(v); else if (game.views.includes(v)) game.setView(v); },   // (a job's m.view(); the attract mode's: its kiosk's VIEW may hold one throughout)
      get city() { return city; }, get fleet() { return fleet; }, get combat() { return combat; }, get crew() { return crew; }, get life() { return life; },
      arcade: () => (cab ? cab.arcade : null),   // (the cabinet being played: the bot reads its kit's state)
      get clock() { return clock; }, get weather() { return weather; }, get roads() { return city ? roadsOf(city) : null; }, get junctions() { return life ? life.junctions : null; },
      get bot() { return !!(career && career.bot); },
      wanted: () => wanted(),
      sprayBay: () => sprayBay(),   // (where a car is resprayed: [x, y], or null)
      cash: (n, why) => { crew.fund = Math.max(0, crew.fund + n); BUS.emit('cash', { amount: n, reason: why }); },
      respect: (g, d, why) => { if (life && life.gangs) life.gangs.add(g, d, why); else save.respect[g] = Math.max(-100, Math.min(100, (save.respect[g] || 0) + d)); },
      possess: id => { if (crew.possess(id)) game.cam.snap = true; },
      switchTo: (id, o = {}) => trySwitch(id, !o.vignette, !!o.vignette),
      enter: (id, doorId) => { const spec = get('interiors', id), d = spec && (spec.doors.find(q => q.id === doorId) || spec.doors[0]); if (d && !inside) goInside(city.poi(d.from)); },
      leave: () => { if (inside) goOutside(inside.run.spec.doors.find(q => q.from === inside.back.poi) || inside.run.spec.doors[0]); },
      inside: () => inside,
      snap: () => { game.cam.snap = true; const p = hero(), v = p.seat && p.seat.vehicle; footprint.update(v ? v.x : p.x, v ? v.y : p.y); },
      fade: go => through(go),
      ring: (x, y, color, r) => doorRing(x, y, color, r),
      hoop: (x, y, z, color, r, h) => hoop(x, y, z, color, r, h),
      outfit: i => { const ch = chOf(crew.active), look = ch && ch.outfits[i]; if (look) { hero().rig.setLook(look); crew.member(crew.active).outfit = i; } },
      stash: (v, id, at) => career && career.stash(v, id, at),
      garaged: id => (career ? career.garaged(id) : null),
      slowmo: k => { slow = Math.max(.1, Math.min(1, +k || 1)); },
      photo: () => enterPhoto(),   // (the phone's SNAP)
      endMission: () => {},
    };
    const subtitle = (P, name, color, line, y) => { if (setting(game, 'subtitles', true)) drawSubtitle(P, str(name), color, str(line), y); };   // (a name or a line that is a Line: its words here, where drawn)
    // the GPS line on the radar, in a vehicle: the quickest way by road to the waypoint, or to the job's marker (worked
    // out again twice a second, or when the goal moves: presentation, nothing reads it back)
    let gps = null;
    function gpsRoute(v) {
      const goal = v && !inside && career ? career.gpsGoal() : null; if (!goal) { gps = null; return null; }
      const t = game.real; if (gps && gps.goal[0] === goal[0] && gps.goal[1] === goal[1] && t - gps.t < .5) return gps.pts;
      const R = roadsOf(city), r = R.gps.routeTo(v.x, v.y, v.heading, goal[0], goal[1], { z: v.z || 0 });
      gps = { goal, t, pts: r ? [[v.x, v.y], ...r.lanes.map(i => R.graph.lanes[i].b), goal] : null }; return gps.pts;
    }
    // the sound for this frame: the radio tuned in the possessed one's vehicle at the radio clock (play time: saved, so
    // a station picks up where it was), a job's score, the engines and sirens round the focus, the weather and the
    // street's murmur, footsteps, horns held and the gangs' payphones ringing (presentation: read only)
    function feedSound(p, pv, fx0, fy0) {
      if (!sound || game.headless) return;
      const t = game.real, dt = Math.min(.1, Math.max(0, t - lastF)); lastF = t;
      if (!inside && life && (crowdT -= dt) <= 0) { crowdT = .5; crowdNear = Math.min(1, life.pedsNear(fx0, fy0, 180).length / 15); }
      const near = inside ? [] : fleet.vehicles.filter(v => Math.abs(v.x - fx0) < 700 && Math.abs(v.y - fy0) < 700 && !v.wrecked && v.cls !== 'rail');
      const mine = pv && pv.driver === p ? pv : null;
      const club = inside && inside.run.spec.music && get('stations', inside.run.spec.music) ? inside.run.spec.music : null;   // (an interior that names a station plays it: Club Chrome's VELVET)
      sound.frame({ station: club || (mine ? mine.radio : 'off'), t: save.playtime, volume: setting(game, 'radio', .8), score: career.R.active ? career.R.music : null, dt, x: {
        listener: { x: fx0, y: fy0 }, weather: inside ? null : { rain: weather.rain, wind: weather.state === 'storm' ? 1 : weather.cloud * .3 }, zone: inside ? { crowd: 0, city: .1 } : { crowd: crowdNear, city: .4 },
        vehicles: near.filter(v => v.speed > 5 || v === mine).map(v => ({ id: v.id, x: v.x, y: v.y, speed: v.speed, slip: v.body && v.body.felt ? Math.abs(v.body.felt.slip) * (v.speed > 60 ? 1 : 0) : 0, mine: v === mine })),
        sirens: near.filter(v => v.siren).map(v => ({ id: v.id, x: v.x, y: v.y, vx: v.body ? v.body.vx : 0, vy: v.body ? v.body.vy : 0, kind: v.def.role === 'police' ? 'two' : 'wail' })) } });
      const T = city.T, sp = Math.hypot(p.mover.vx, p.mover.vy);
      rumble.frame(dt); haptics.frame(dt);
      sfx.frame(dt, { steps: !pv && !p.dead && !inside ? { speed: sp, surface: city.surfaceAt(Math.floor(p.x / T), Math.floor(p.y / T)), wet: weather.wet > .3 } : !pv && inside ? { speed: sp, surface: 'plaza' } : null,
        horns: near.filter(v => v.horn).map(v => ({ id: v.id, x: v.x, y: v.y, kind: v.def.horn })),
        rings: inside || career.R.active ? [] : career.available().filter(m => m.giver && m.giver.phone).map(m => { const at = career.giverOf(m); return at && Math.hypot(at[0] - fx0, at[1] - fy0) < 320 ? { x: at[0], y: at[1], gang: m.giver.phone } : null; }).filter(Boolean) });
    }
    // the pause (PLAN.md 8.18): ours, over the game held still; the engine's auto-pause comes to it (MOTOR's uiFrame)
    const U = app.ui.screens;
    const pauseView = { get session() { return session; }, get city() { return city; }, get career() { return career; }, get crew() { return crew; }, get save() { return save; }, get turf() { return turfOf(); },
      player: () => { const p = hero(), v = p.seat && p.seat.vehicle; return v ? { x: v.x, y: v.y, facing: v.heading } : { x: p.x, y: p.y, facing: p.mover.facing }; },
      quitToTitle: () => { U.closeAll(); game.go('title'); },
      get dev() { return devOn() && !demo ? () => { U.closeAll(); openDev(); } : null; } };
    // a 52in1 round held: before the hub's start (its card, its countdown) and once it's over for this copy (reported, or
    // ended by the hub). The hub owns the round's clock, and nothing opens the pause then, whatever blurred the page (a
    // click on the hub's own card in its page); in play the pause is the player's, the hub's clock running on under it
    // (PLAN-52IN1.md 3.3)
    const held = () => !!session && (!session.playing || session.over);
    function openPause(reason, tab) { if (demo || U.isOpen || !career || held()) return false; U.open(pauseScreen(app, pauseView, { reason, tab })); return true; }
    return {
      // (the engine pauses on its own only for what it alone sees: the page hidden, the window left, a controller
      // unplugged; the pause button is ours, read in the step, so a pause is a step's input like any other. Never over a
      // round held)
      get pausable() { return !demo && !U.isOpen && !(career && career.busy) && !held() && !game.input.pressed('pause'); },
      openPause: reason => openPause(reason),
      pauseScreen: tab => pauseScreen(app, pauseView, { tab }),   // (the pause as a screen, for the Proving Ground's UI gallery)
      // (the attract mode's hold on it: the career, where the camera looks, the stars, the interior)
      get career() { return career; },
      focus() { const p = hero(), v = p.seat && p.seat.vehicle, h = stage.top.hold; return h ? [h.x, h.y] : v ? [v.x, v.y] : [p.x, p.y]; },
      stars: () => stars(),
      inside: () => !!inside,
      enter(data) {
        // (every world from its seed, every stream from the start, and its actors' ids from 1, as a boot's: the attract
        // mode's from the reel's seed; a game's from the page's, whatever ran before it in the session: ids pace the brains)
        RNG.seed(demo ? demo.seed() : app.seed); resetActorIds();   // (in a 52in1 session app.seed is the round's: the same world on every copy)
        session = (!demo && data && data.session) || null; round = session ? data.round : null; report = null; begun = false;
        const Q = k => (demo ? null : page(k));   // (the attract mode takes nothing from the page's link; a round, nothing from it at all)
        const route = (!demo && data && data.route) || [], into = route[0] === 'interior' ? get('interiors', route[1] || 'bank') : null;   // (#interior/bank: in at its first door)
        // (a slot that won't read, damaged or gone: a new game from the start, and the player told: PLAN.md 7.8)
        const slot = (!demo && data && data.load) || Q('load'), read = slot ? saves.read(slot) : null, loaded = read ? read.data : null, broke = slot && !loaded ? (read && read.error) || 'empty' : null;
        // a crossing's carry (EXPANSION.md 2.1): the save as it was at the bridge, the view, the stars, the vehicle
        const carry = !demo && data && data.carry ? data.carry : null; leaving = null;
        save = normalizeSave(carry ? carry.save : loaded || blankSave());
        // the district: a Proving Ground lab's; a crossing's; the dev menu's GO; ?dev=1&district=<id>; a deep-linked job's
        // own; a loaded save's; Lowtown
        const dq = !demo && devOn() ? page('district') : null, job = route[0] === 'mission' ? get('missions', route[1]) || get('activities', route[1]) : null;
        district = opts.district || [carry && carry.to, data && data.district, dq, job && (job.district || 'lowtown'), loaded && save.district].find(id => id && get('districts', id)) || 'lowtown';
        const open = (get('districts', district).crossings || []).filter(opens).map(c => c.id);   // (its bridges open by the story: the city built so)
        ({ city, render: cityR } = cityFor(district, district === 'lowtown' ? citySeed(session ? null : links) : get('districts', district).seed, open));
        if (!demo && !carry) { const dv = page('view') || setting(game, 'defaultView', 'iso'); if (game.views.includes(dv) && views.active !== dv) game.setView(dv); }   // (Settings, Display: the view a game starts in; the attract's are its director's; a crossing keeps the one it was made in)
        crossings = new Crossings(city, c => open.includes(c.id));
        map = city.map;
        floor = new FloorChunks({ w: map.w * map.T, h: map.h * map.T, paint: (g, x0, y0, x1, y1) => city.painter.paint(g, x0, y0, x1, y1) });
        stage.setWorld({ map, city, floor });
        clock = new WorldClock(Q('time') || 'night');
        const w = Q('weather'); weather = new Weather(w ? { state: w, fixed: true } : {});
        bridges = city.drawbridges.map(b => new Drawbridge(b, city)); cityR.bridges = bridges;
        if (Q('bridge') === 'up') bridges.forEach(b => b.raiseNow());
        tour = Q('tour') === '1' && city.tour.length ? { leg: 0, at: [...city.tour[0]] } : null;
        rec = Q('perf') === '1' ? { update: [], render: [], steps: [], frames: 0 } : null; stage.profFlush = Q('prof') === '1';   // (?prof=1: the depth views' sections timed with their raster: tools/_prof)
        crowd = Q('crowd') === '1' ? standIns() : null;
        spawnCrew(into ? into.doors[0].from : route[0] === 'mission' ? null : route[1]);
        if (tour) hero().place(city.tour[0][0], city.tour[0][1]);
        // ?auto=<poi>: the AutoPlayer takes the possessed protagonist there (walking, or driving a long way)
        const goal = Q('auto') && city.poi(Q('auto'));
        auto = goal ? new AutoPlayer({ city, roads: roadsOf(city), fleet, junctions: life ? life.junctions : null }).goto(goal.x, goal.y) : null;
        footprint.update(hero().x, hero().y);   // (the rings round the focus before the first step: traffic spawns round it)
        fx = new CombatFX(game); weaponWheel = new WeaponWheel(B); switchWheel = new Wheel({ title: T('wheel.crew') });
        holdS = 0; toast = broke ? { text: T(broke === 'empty' ? (slot === 'auto' ? 'load.empty_auto' : 'load.empty_slot') : slot === 'auto' ? 'load.damaged_auto' : 'load.damaged_slot', { slot: String(slot) }), t: 6 } : null; down = null; prevView = null; slow = 1; stage.top.hold = null; zoom = new SpeedZoom(); vfx = new VehicleFX(game); lastRadio = null; board = null; radar = null; inShop = false;
        if (inside) { inside.run.dispose(); inside = null; BUS.unmute('world'); } transit = null; door = null; takedown = null;
        for (const u of unsub) u(); unsub = [BUS.on('encore', () => { toast = { text: T('toast.encore'), t: 3 }; }, 'scene'),   // (the Marching Mimes, flattened)
          BUS.on('busted', e => { if (!down) { down = { kind: 'nabbed', t: 0, by: e.by, who: hero() }; crew.abort(); } }, 'scene'),   // (abort: a switch under way is called off)
          BUS.on('kill', e => { if (e.target === hero().id) lastCause = e.kind || 'unknown'; }, 'scene')];
        game.cam.bounds = v => map.bounds(v);
        if (!game.headless) floor.warm(hero().x, hero().y, 420);
        if (into) goInside(city.poi(into.doors[0].from));
        if (career) career.dispose();
        career = demo ? new Career({ app, world, save, saves, bot: true, demo: true }) : new Career({ app, world, save, saves, round: !!session, bot: opts.bot || (session ? data.bot || false : page('bot') === 'pad' ? 'pad' : page('bot') === '1'), lab: !get('districts', district).career, god: page('god') === '1' });
        radio ||= new Radio({ stations: all('stations'), ads: Object.fromEntries(all('radioAds').map(a => [a.id, a])), seed: app.seed });
        if (sound) sound.dispose(); sound = new AudioDirector(game, { radio });
        if (sfx) sfx.dispose(); sfx = new SfxMap(game, () => { const q = hero(), v = q.seat && q.seat.vehicle; return v ? [v.x, v.y] : [q.x, q.y]; }, { isPlayer: id => !!crew.ped && crew.ped.id === id, where: id => { const v = fleet.vehicles.find(q => q.id === id); return v ? [v.x, v.y] : null; } }).attach();
        if (rumble) rumble.dispose(); rumble = new Rumble(game, { player: () => crew && crew.ped, off: () => !!demo }).attach();   // (the controller's: never in the demo)
        if (haptics) haptics.dispose(); haptics = new Haptics(game, { hid: game.haptics, player: () => crew && crew.ped, off: () => !!demo, stars, color: () => { const c = crew && chOf(crew.active); return c && c.color; } });   // (a DualSense's triggers and light, L7)
        career.start({ loaded: !!loaded || !!carry, newGame: !carry && (!!(data && data.newGame) || !!broke), mission: route[0] === 'mission' ? route[1] : null, stage: route[0] === 'mission' ? route[2] : undefined, level: (data && data.level) || +page('level') || undefined });
        if (session) {   // reported as it goes; once when it's over; at once at the hub's time-up; nothing after its end
          report = (timeUp = false) => session.result(round.result(career.R, { timeUp, time: session.time() }));
          session.onTimeUp = () => report(true);
          // (the hub's end: no input and no sound from then on, SES-5: every screen closed, the game's audio muted, the world
          // held by update's hold and no pause to open)
          session.onEnd = () => { U.closeAll(); try { game.audio.mute(true); } catch (e) { /* no audio */ } if (sound) { sound.dispose(); sound = null; } if (haptics) haptics.dispose(); haptics = null; };
        }
        if (carry) arrive(carry);
        expose('career', career); expose('pilot', f => { pilot = f || null; }); expose('context', () => (cab ? 'arcade' : hero().seat ? 'vehicle' : 'onFoot')); expose('sound', sound); expose('radio', radio);   // (context: the controls in use, for a pad pilot)
        expose('crossings', crossings);
        expose('snapshot', () => { const p = hero(), v = p.seat && p.seat.vehicle; return { scene: 'play', district, view: views.active, hero: [p.x, p.y, p.z].map(v => Math.round(v)), hood: str(hoodName), time: clock.label(), weather: weather.state,
          crew: crew.active, health: Math.round(p.health), armor: Math.round(p.armor), weapon: p.inv.current, switching: crew.switching, fund: crew.fund,
          vehicle: v ? v.def.id : null, speed: v ? Math.round(v.speed) : 0, boarding: p.boarding ? p.boarding.plan.kind : null, vehicles: fleet.vehicles.length, awake: fleet.awake, traffic: life && life.traffic ? life.traffic.count : 0, peds: life && life.crowd ? life.crowd.count : 0,
          stars: stars(), down: down ? down.kind : null, interior: inside ? inside.id : null, alarm: inside ? !!inside.run.alarm : false, door: door ? door.id || door.label : null, career: career ? career.debug() : null }; });
        expose('teleport', (x, y) => { if (inside) { closeCabinet(); goOutside(null); } hero().place(x, y); game.cam.snap = true; });   // (from indoors: out first, the city's coordinates)
        expose('photo', photo);   // (photo mode: tests, the e2e's PNG)
        expose('overlays', overlays);   // (the dev overlays: the e2e draws them in every view)
        expose('interior', () => inside); expose('views', views); expose('stage', stage); expose('life', life); expose('auto', auto); expose('city', city); expose('clock', clock); expose('weather', weather); expose('bridges', bridges); expose('crew', crew); expose('combat', combat); expose('fleet', fleet); expose('fleetCount', fleetCount);
        expose('perf', () => ({ ...rec, floor: { ...floor.stats, kept: floor.chunks.size }, walls: map.wallCache(), solids: map.solids.length, depth: stage.depth ? { ...stage.depth.stats } : null }));
        // (indoors the city's part stands as it was at the door: the possessed one counted where it went in; the interior's
        // own part, its guards, its fights and where the possessed one is in it, follows)
        game.stateHash = () => [...crew.order.flatMap(id => { const p = crew.member(id).ped, at = inside && inside.run.player === p ? inside.back : p; return [Math.round(at.x * 8), Math.round(at.y * 8), Math.round(at.z * 8), Math.round(p.health * 10)]; }),
          crew.order.indexOf(crew.active), Math.round(clock.hour * 60), weather.index, Math.round(weather.wet * 100), ...bridges.map(b => Math.round(b.lift * 100)), combat.hash(), fleet.hash(), ...(life ? life.hash() : []), ...(inside ? inside.run.hash() : []), crew.fund, ...(career ? career.hash() : [])];
      },
      exit() { closeCabinet(); photo.exit(); if (sound) { sound.dispose(); sound = null; } if (sfx) { sfx.dispose(); sfx = null; } if (rumble) { rumble.dispose(); rumble = null; } if (haptics) { haptics.dispose(); haptics = null; } if (career) { career.dispose(); career = null; } game.lights.enabled = false; game.timeScale = 1; stage.top.hold = null; game.setZoom(1); if (inside) { inside.run.dispose(); inside = null; BUS.unmute('world'); } if (life) { life.dispose(); life = null; } if (auto) { auto.dispose(); auto = null; } for (const u of unsub) u(); unsub = []; },
      update(dt) {
        const real = dt / Math.max(.05, game.timeScale);
        if (photo.active) {   // photo mode: the world held still, the camera free (nothing below runs: no clock, no traffic, no job)
          photo.update(real); game.timeScale = 1;
          stage.update(real, { vehicle: false, vel: null }); stage.turnInput(real, null, true); if (stage.rig) game.focus(stage.rig.x, stage.rig.y, 16);
          return;
        }
        if (session) {   // 52in1's round: ready once the round is set up (no key press: the hub's card answers); still until the hub's clock starts it, and once it's over
          session.ready();
          if (held()) {   // (the camera on the player's start and the place named, nothing stepped)
            const q = hero(), qv = q.seat && q.seat.vehicle, x = qv ? qv.x : q.x, y = qv ? qv.y : q.y;
            if (!inside) { footprint.update(x, y); const hd = city.hoodAtPoint(x, y); hoodName = hd ? hd.name : ''; }
            stage.update(real, { vehicle: false, vel: null }); game.focus(x, y, Math.max(0, (qv ? qv.z : q.z) || 0) + 16); if (!session.playing) game.cam.snap = true;
            return;
          }
        }
        if (!demo && !session && !app.ui.took && (B.tap('photo', 'onFoot') || B.tap('photo', 'vehicle')) && enterPhoto()) return;   // (Create / B)
        if (devOn()) { const k = B.codeValue('Backquote') > 0; if (k && !devKey0 && openDev()) { devKey0 = k; return; } devKey0 = k; }   // (`: the dev menu)
        if (!demo && !app.ui.took && !career.busy && (B.tap('pause', 'onFoot') || game.input.pressed('pause') || B.tap('map', 'onFoot'))) { const map = B.tap('map', 'onFoot'); if (openPause(null, map ? 'map' : null)) return; }   // (Options, Esc, P: the pause; the touchpad, M, Tab: its map)
        if (transit) { transit.t += dt; if (!transit.done && transit.t >= DOOR_FADE) { transit.done = true; transit.go(); } if (transit.t >= DOOR_FADE * 2) transit = null; }
        weather.flashK = flashScale(game);   // (its lightning on the screen: Settings' SCREEN FLASHES and REDUCE MOTION; the look only)
        if (!inside) {   // (indoors the city stands still: its clock, its weather, its bridges)
          const h0 = clock.hour; clock.update(dt); const hours = ((clock.hour - h0) + 24) % 24;
          weather.update(dt, hours);
          for (const b of bridges) b.update(dt, hours, br => crew.order.some(id => br.contains(crew.member(id).ped.x, crew.member(id).ped.y)) || fleet.vehicles.some(v => v.cls !== 'boat' && !aloft(v) && br.contains(v.x, v.y)) || combat.bodies.some(q => br.contains(q.x, q.y)));   // (it waits while anyone, or any vehicle, is on it)
        }
        // the switch camera: TOP, held where the crew says, until control passes
        const wasSwitching = crew.switching, cam = crew.update(dt);
        if (cam) { stage.top.hold = { x: cam.x, y: cam.y, H: cam.H }; game.focus(cam.x, cam.y, 1); }
        else if (wasSwitching) { stage.top.hold = null; if (prevView && prevView !== 'top') game.setView(prevView); prevView = null; }
        const p = hero(), busy = crew.switching || weaponWheel.open || switchWheel.open || (transit && !transit.done);
        // the wheels: held open, picked on release
        const toggles = human.toggles = toggled(game);   // (Settings, ACCESS: what a press toggles instead of a hold)
        weaponWheel.update(real, p, { game, blocked: crew.switching || switchWheel.open || !!p.seat || !!p.boarding, toggle: toggles.has('wheel') });   // (in a vehicle L1 is the nitro)
        if (!crew.switching && !p.dead && !inside) {   // the character wheel: hold d-pad down (Z), point, let go on another (not indoors); or press, point, press
          if (toggles.has('switch')) { if (B.tap('switch', 'onFoot')) switchLatch = !switchLatch; } else switchLatch = false;
          if ((toggles.has('switch') ? switchLatch : B.down('switch', 'onFoot')) && !weaponWheel.open) { holdS += real; if (!switchWheel.open && (toggles.has('switch') || holdS >= TUNE.wheelHold)) { const w = switchItems(); switchWheel.show(w.items, w.sel); mouse0 = null; } }
          else { switchLatch = false; if (switchWheel.open) { const it = switchWheel.hide(); if (it && it.id !== crew.active) trySwitch(it.id); } holdS = 0; }
          if (switchWheel.open) { const ptr = wheelPointer(game, B, mouse0); if (ptr.mouse && !mouse0) mouse0 = ptr.mouse; switchWheel.update(real, { dir: ptr.dir }); }
        }
        game.timeScale = Math.min(weaponWheel.open || switchWheel.open ? TUNE.wheelSlow : 1, p.ability ? p.ability.timeScale : 1, slow);
        // the player's intent (nothing while a wheel is open, the switch camera flies or the vignette plays): the vehicle
        // controls while seated, on foot otherwise
        const seated = p.seat && p.seat.vehicle;
        let I = pilot ? pilot(dt, p) : auto && !inside ? auto.update(dt, p, { t: life ? life.t : 0, pedsNear: life ? (x, y, r) => life.pedsNear(x, y, r) : null, wet: weather.wet }) : human.update(cab ? 'arcade' : seated ? 'vehicle' : 'onFoot', p);
        I = career.update(dt, { p, I, inside, busy, down });   // (the career: the bot's Intent while it plays a mission; none while a card is up)
        if (session) {   // the round's standing as it goes (the client sends it about once a second); over once its job is
          const R = career.R; if (round.progress) { const s = round.progress(R); session.progress(s.score, s.label); }   // (a moment sends none: its result alone)
          if (R.state === 'running') begun = true; else if (begun) report();
        }
        if (busy || down) I = clearIntent(I);   // (WRECKED, NABBED: the card plays out)
        if (cab) {   // at the cabinet: its kit flown by the stick, ✕ fire, ○ bomb; △ steps away; the player stands
          if (!inside || busy || down || p.dead) closeCabinet();
          else {
            const A = cab.arcade, was = A.state.over;
            A.step(dt, { up: I.move[1] < -.35, down: I.move[1] > .35, left: I.move[0] < -.35, right: I.move[0] > .35, fire: !!I.down.fire, bomb: !!I.down.roll });
            const st = A.state; if (st.over && !was) BUS.emit('arcadeEnd', { kit: A.kit.id, score: st.score, best: st.best });
            if (I.tap.interact) closeCabinet();
            I = clearIntent(I);
          }
        }
        if (I.tap.phone && !inside && !career.busy && !demo) { career.phone(); I = clearIntent(I); }   // (d-pad up / T: the phone)
        // a door: a city door's spot, or inside one of the interior's own (its marked cells)
        door = !busy && !down && !p.dead && !p.seat && !p.boarding && !p.onTrain ? (inside ? inside.run.doorAt(p) : cityDoor(p)) : null;
        // the L: a station's stairs within reach, a stopped train's door from the platform (riding: off at a stop)
        stairs = !door && !inside && rails && !busy && !down && !p.boarding ? rails.stairsAt(p) : null;
        spot = !door && inside && !cab && !busy && !down && !p.boarding && !p.dead && inside.run.spotAt ? inside.run.spotAt(p) : null;
        lcar = !door && !stairs && !inside && rails && !busy && !down && !p.boarding ? rails.trainAt(p) : null;
        if (rails && rails.riding(p)) { if (I.tap.interact && !busy && !p.dead) rails.alight(p); I = clearIntent(I); }
        else if (!busy && !p.dead && I.tap.interact && !p.boarding) {   // △ / E: through a door; up or down a station's stairs; aboard the L; get in (the nearest door of a vehicle), or get out
          if (door) { const d = door; through(inside ? () => goOutside(d) : () => goInside(d)); I = clearIntent(I); }
          else if (spot && spot.id === 'arcade') { openCabinet(); I = clearIntent(I); }
          else if (spot) { BUS.emit('spot', { interior: inside.id, spot: spot.id, by: p.id }); I = clearIntent(I); }   // (another spot: the job's to answer, a valve shut)
          else if (stairs) { const to = stairs.to, st = stairs; through(() => { p.place(to[0], to[1], to[2]); game.cam.snap = true; BUS.emit('stairs', { station: st.station.name, up: st.up }); }); I = clearIntent(I); }
          else if (lcar) { rails.board(p, lcar.train, lcar.car); BUS.emit('boardL', { station: lcar.train.station }); I = clearIntent(I); }
          else if (career.prompt && !seated) { career.prompt.act(); I = clearIntent(I); }   // (a shop's door, a property, the safehouse)
          else if (seated && flyer(seated) && !seated.body.landed) toast = { text: T('toast.set_down'), t: 1.5 };   // (a helicopter is left on the ground: L1 / Shift lets it down)
          else if (seated) p.leave(exitFor(p, seated, (x, y) => standable(city, x, y, seated.z) && !fleet.near(x, y, 2).some(o => o !== seated && boxDistance(o, x, y) < 4)));   // (on the car's own level: a car on the deck lets out on the deck)
          else if (!inside) { const plan = boardTarget(p); if (plan) p.board(plan); }
        }
        // a takedown: from behind and close, a guard who isn't hunting you (the attack button, instead of a swing)
        const td = inside ? inside.run : career.R.active ? career.R.actors : null;   // (indoors the bank's guards; outdoors a mission's)
        takedown = td && !busy && !down && !p.dead && !p.mover.action ? td.takedownFor(p) : null;
        if (takedown && I.tap.attack) { td.takedown(p, takedown); I.tap.attack = I.down.attack = false; takedown = null; }
        if (crew.vignette && crew.vignette.who === crew.active) {
          const moved = Math.hypot(I.move[0], I.move[1]) > .3 || I.down.aim || Object.values(I.tap).some(Boolean);   // (any press ends it)
          if (moved) { crew.endVignette(); p.posing = null; } else { p.posing = crew.vignette.pose; I = clearIntent(I); }
        } else p.posing = null;
        if (tour && !inside) {   // the camera tour: the possessed body rides straight legs between the tour's corners at car speed (from the
          // tour's own point: a car or a body in its way pushes it aside a moment, never holds the tour up)
          const A = tour.at, to = city.tour[(tour.leg + 1) % city.tour.length], dx = to[0] - A[0], dy = to[1] - A[1], d = Math.hypot(dx, dy), step = TOUR_SPEED * dt;
          if (d <= step) { A[0] = to[0]; A[1] = to[1]; tour.leg = (tour.leg + 1) % city.tour.length; } else { A[0] += dx / d * step; A[1] += dy / d * step; }
          p.place(A[0], A[1]);
          p.mover.vx = dx / (d || 1) * TOUR_SPEED; p.mover.vy = dy / (d || 1) * TOUR_SPEED; p.mover.facing = Math.atan2(dy, dx); I = clearIntent(I);
        }
        const night = clock.hour >= 19 || clock.hour < 6.5;
        if (inside) {   // indoors: the possessed one in the interior's world, then its guards, its cameras and its fights
          const R = inside.run;
          p.lazyRig = false; p.hurtScale = hurtScale(); p.update(dt, I, { map: R.map, city: R.city, combat: R.combat, fleet: null, aim: { candidates: R.combat.bodies.filter(b => b.aimable && !b.dead), toScreen: (x, y, z) => views.screenVec(x, y, z), los: (a, c) => losClear(R.map, a, c), level: assist() } });
          R.update(dt, { player: p, wanted: stars() });
        } else {
          { const pv = p.seat && p.seat.vehicle; footprint.update(pv ? pv.x : p.x, pv ? pv.y : p.y); }   // (the focus where it is now: a teleport, a switch or the hospital may have moved it)
          if (life) life.update(dt, { night, wet: weather.wet, player: p.seat && p.seat.vehicle && p.seat.vehicle.driver === p ? p.seat.vehicle : null, ped: p, others: crew.order.map(id => crew.member(id).ped), bridges });
          fleet.update(dt, { intent: v => (v.driver === p ? I : (life && life.intentFor(v)) || career.intentFor(v) || clearIntent(idle)), peds: combat.bodies, night, wet: weather.wet });
          const W = { map, city, combat, fleet, aim: aimCtx() }, W0 = { map, city, combat, fleet, aim: NOAIM };
          const hs = hurtScale();
          for (const id of crew.order) { const q = crew.member(id).ped; if (q.onTrain) continue; q.lazyRig = q !== p; q.hurtScale = hs; q.update(dt, q === p ? I : clearIntent(idle), q === p ? W : W0); }   // (the others stand about: posed when drawn, aiming at nothing; one riding the L is carried)
          if (rails) rails.update();
          combat.update(dt, { wet: weather.wet, takers: [p], take });
        }
        // what the possessed one drives: its name on getting in, the station when it changes; the driving zoom
        const v = p.seat && p.seat.vehicle;
        if (v && lastRadio === null) { toast = { text: v.def.name, caps: true, t: 2.2 }; lastRadio = v.radio; }
        else if (v && v.radio !== lastRadio) { lastRadio = v.radio; toast = { text: stationLabel(v.radio), t: 2 }; }
        if (!v) lastRadio = null;
        if (!tour) stage.zoomTo(down && down.kind === 'nabbed' ? 1.6 : zoom.update(dt, !!v, v ? v.speed : 0));   // (the bust camera: in close)
        board = !v && !p.boarding && !p.dead && !busy && !inside && !door && !career.prompt && !career.busy ? boardTarget(p) : null;
        { const drv = v && v.driver === p ? v : null, sp = drv ? 0 : Math.hypot(p.mover.vx, p.mover.vy), spec = p.inv.spec(); playT += real; wheelT = drv ? wheelT + real : 0;   // (the first-time hints: what the player can do now)
          tips.update(real, { off: !!session || !!career.bot || !!pilot || !!auto || !!tour || crew.switching, board, v: drv, vt: wheelT, moving: sp > 20, gun: !!(spec && spec.mag), weapons: p.inv.slots ? Object.values(p.inv.slots).filter(Boolean).length + 1 : 1, free: !career.R.active && !career.busy, wanted: stars() > 0, inside: !!inside, t: playT }); }
        // WRECKED (dead) or NABBED (the police's `busted`): the card, then the respawn
        if (p.dead && (!down || down.kind !== 'wrecked')) { down = { kind: 'wrecked', t: 0, who: p }; crew.abort(); BUS.emit('wrecked', { cause: lastCause || 'unknown' }); lastCause = null; }   // (down mid-switch: the switch is called off, they are still the one played)
        if (down) { down.t += dt; if (down.t > TUNE.cardTime) { const k = down.kind, who = down.who; down = null; if (inside) goOutside(null); respawn(k, who); } }
        if (v && !down) respray(p, v);
        if (!inside && !busy && !down && !p.dead && !p.boarding) crossAt(p, v);   // (over a bridge to the next district)
        if (!demo && !session && !leaving && !inside && !down && !career.R.active && !career.busy && crossings.list.some(c => c.open !== opens(c))) reopen();   // (a bridge the story opened just now)
        if (!busy && !down && !demo) views.context(v ? 'vehicle' : 'foot', v ? v.speed / ((v.body && v.body.h.top) || 260) : 0);   // (the view kept on foot and in a vehicle; Auto. The attract's are its director's)
        stage.update(dt, { vehicle: !!v, vel: v && v.body ? [v.body.vx, v.body.vy] : [p.mover.vx, p.mover.vy], heading: v ? v.heading : p.mover.facing });   // (MODE 7's Auto-rail, the chase camera's heading)
        if (I.tap.view && !busy) views.next();
        stage.turnInput(real, I, busy);   // (the turn buttons: a tap a quarter, held a spin; a turn under way lands while busy)
        if (toast) { toast.t -= real; if (toast.t <= 0) toast = null; }
        const q = hero(), qv = q.seat && q.seat.vehicle, fx1 = qv ? qv.x : q.x, fy1 = qv ? qv.y : q.y;
        if (inside) hoodName = inside.name; else { footprint.update(fx1, fy1); const hd = city.hoodAtPoint(fx1, fy1); hoodName = hd ? hd.name : ''; }
        // the camera leads a moving vehicle by a third of a second (eased: presentation only, nothing reads it back)
        const k = Math.min(1, real * 2.5), want = qv ? [qv.body.vx * TUNE.camLead, qv.body.vy * TUNE.camLead] : [0, 0];
        lead[0] += (want[0] - lead[0]) * k; lead[1] += (want[1] - lead[1]) * k;
        if (stage.rig) game.focus(stage.rig.x, stage.rig.y, 16);   // (the camera rig holds every view: photo mode, a cut-scene)
        else if (!cam) game.focus(fx1 + (stage.depth ? 0 : lead[0]), fy1 + (stage.depth ? 0 : lead[1]), Math.max(0, (qv ? qv.z : q.z) || 0) + 16);   // (TOP leads by itself; MODE 7 rides its rail. At the focus's own height: a helicopter in the air, a platform of the L, a deck's road, never the street under them)
      },
      draw(r) {
        if (rec) { const st = game.stats; rec.update.push(+st.updateMs.toFixed(3)); rec.render.push(+st.renderMs.toFixed(3)); rec.steps.push(st.steps); rec.frames++; }
        const p = hero(), hold = stage.top.hold, pv = p.seat && p.seat.vehicle, pr = photo.active ? photo.rig : null, fx0 = pr ? pr.x : hold ? hold.x : pv ? pv.x : p.x, fy0 = pr ? pr.y : hold ? hold.y : pv ? pv.y : p.y;
        stage.setSky(inside ? indoorSky(clock.hour) : skyAt(clock.hour, weather));
        stage.begin(r, { focus: [fx0, fy0], vel: hold ? [0, 0] : pv ? [pv.body.vx, pv.body.vy] : [p.mover.vx, p.mover.vy], speed01: pv ? Math.min(1, pv.speed / 300) : 0, vehicle: !!pv, player: [p.x, p.y, p.z] });
        const vg = crew.vignette;
        if (inside) { drawInside(p, fx0, fy0); stage.end(); } else {
        cityR.queue(stage, fx0, fy0, hold ? Math.min(1400, 520 * hold.H / 320) : stage.mode7 ? 700 : 520, stage.world.lamps, [p.x, p.y, p.z]);
        for (const q of city.pois) if (q.kind === 'door' && q.interior && Math.abs(q.x - fx0) < 400 && Math.abs(q.y - fy0) < 400) doorRing(q.x, q.y, '#ffe066');
        if (rails) for (const st of rails.stations) for (const sd of st.sides) {   // (the L's stairs: blue rings at the foot and the top)
          if (Math.abs(sd.foot[0] - fx0) < 400 && Math.abs(sd.foot[1] - fy0) < 400) { doorRing(sd.foot[0], sd.foot[1], '#7ab8ff'); doorRing(sd.top[0], sd.top[1], '#7ab8ff', 9, sd.top[2]); }
        }
        if (life) life.draw(stage, fx0, fy0, hold ? 1400 : stage.mode7 ? 760 : 600);
        if (crowd) {   // (presentation only: offsets round the focus, walking in place along their own line, topping the real crowd up to the gate's 40)
          const t = game.real, realPeds = life ? life.pedsNear(p.x, p.y, 200).filter(q => q.crowd && Math.abs(q.x - p.x) < 200 && Math.abs(q.y - p.y) < 170).length : 0;
          for (const c of crowd.peds.slice(realPeds)) {
            const x = p.x + c.ox + Math.sin(t * .4 + c.ph) * 40, y = p.y + c.oy, vx = Math.cos(t * .4 + c.ph) * 16;
            stage.actor(x, y, 0, (g, sx, sy, v) => c.rig.draw(g, sx, sy, v), { shadow: 4, crowd: true, key: c.rig, pose: dt => c.rig.update(dt, { x, y, z: 0, vx, vy: 0, vz: 0, facing: vx >= 0 ? 0 : Math.PI, air: false }) });
          }
          // the cars only top up the real ones round the focus to the gate's 20 (M4's fleet is real; M5 brings the traffic)
          const real = fleet.near(p.x, p.y, 240).filter(v => !aloft(v)).length;
          for (const c of crowd.cars.slice(real)) { const x = p.x + c.ox, y = p.y + c.oy; stage.shape(x, y, 0, (g, P) => drawBoxModel(g, P, c.model, x, y, 0, c.h, { lit: true }), { kept: { key: c, r: 34, h: 24 }, kind: 'car', reach: [34, 0, 32] }); }   // (drawn as the cars they stand in for are: hidden by MODE 7's walls, faded into its haze)
        }
        // the crew where they stand (the possessed one seen through walls), a vignette's prop beside its protagonist
        for (const id of crew.order) {
          const q = crew.member(id).ped; if (q.onTrain || Math.abs(q.x - fx0) > 900 || Math.abs(q.y - fy0) > 900) continue;   // (riding the L: inside its car)
          q.draw(stage, q === p ? { xray: true } : { crowd: true, key: q.rig });   // (the others stand about: kept images, D13)
        }
        // the fleet round the focus (parked ones are kept images), the L's trains, their effects
        const dtr = Math.min(.1, game.real - lastT), reach = hold ? 1400 : stage.mode7 ? 760 : 600; lastT = game.real;
        for (const v of fleet.vehicles) if (Math.abs(v.x - fx0) < reach && Math.abs(v.y - fy0) < reach && stage.onScreen(v.x, v.y, v.z, v.z + v.height, v.hl + 8)) drawVehicle(stage, v, { dt: dtr, night: stage.world.lamps });
        for (const tr of fleet.trains) if (Math.abs(tr.cars[0].x - fx0) < reach + 200 && Math.abs(tr.cars[0].y - fy0) < reach + 200) drawTrain(stage, tr, modelOf(tr.line.def), { color: tr.line.def.palette[0], night: stage.world.lamps });
        vfx.draw(stage, fleet, [fx0, fy0]);
        career.draw(stage, fx0, fy0, reach);   // (the mission's peds and props, its markers; the givers' and the starts' rings)
        if (vg && VIGNETTE_PROPS[vg.prop]) { const q = crew.member(vg.who).ped, x = q.x + 14, y = q.y + 4; stage.shape(x, y, 0, (g, P) => drawBoxModel(g, P, VIGNETTE_PROPS[vg.prop], x, y, 0, vg.prop === 'moto' ? Math.PI / 2 : 0, { lit: true })); }
        fx.draw(stage, combat, [fx0, fy0]);
        if (!crew.switching) drawAimMarks(stage, p, game.real);
        stage.end();
        if (overlays.any) { const rd = roadsOf(city); overlays.draw(stage, r, { graph: rd.graph, junctions: life ? life.junctions : null, walks: rd.walks, fleet, bodies: combat.bodies, focus: [fx0, fy0], reach: 500, stats: { ...game.stats } }); }
        }
        if (photo.active) r.overlay(g => photo.drawLook(g, r.bw, r.bh));   // (photo mode's look, over the whole frame, outside or in: in the picture and its PNG)
        if (cab && cab.canvas) { cab.arcade.draw(); r.overlay(g => drawCabinet(g, r.bw, r.bh)); }   // (the cabinet's screen, in its bezel, over the club: an interior's frame)
        feedSound(p, pv, fx0, fy0);
      },
      // the HUD on the UI layer (PLAN.md 8.18), inside the safe area: where and when at the top left, the weapon, the
      // stars and a job's timer at the top right, the radar (with the GPS line in a vehicle) and the bars at the bottom
      // left, the vehicle at the bottom right, the prompts, the objective and the subtitles at the foot, the wheels,
      // the toasts and pops; then WRECKED or NABBED, then a door's fade over all of it
      hud(P) {
        if (photo.active) { photo.legend(P); return; }   // (photo mode: the HUD off, the legend only, never in the picture)
        const p = hero(), pv = p.seat && p.seat.vehicle, hold = stage.top.hold, fx0 = hold ? hold.x : pv ? pv.x : p.x, fy0 = hold ? hold.y : pv ? pv.y : p.y;
        const L = hudLayout(P), ch = chOf(crew.active), t = game.real, cx = P.W / 2, vg = crew.vignette;
        const where = T('hud.where', { place: up(hoodName || T('lowtown')), time: clock.label(), view: up(views.name) });   // (the view's name: its Line, in the player's language)
        if (!demo && !cab) P.text(where, L.sx0, L.sy0, '#ffe066', { plate: true });   // (the attract mode's bug stands there; the plate: over the Glass Tower's sign it had not read)
        if (!crew.switching && !down) tips.draw(P, L.sx0, L.sy0 + 12 + L.m);   // (under the line, as far as the font makes it tall: U6 P7)
        if (!crew.switching && !cab) {   // (at the cabinet: its screen and the way back, the street's HUD off as a menu has it)
          drawPedHud(P, p, { color: ch.color, name: str(T('hud.cash', { name: ch.short, cash: String(crew.fund) })), weapon: !(demo && app.kiosk) });   // (a kiosk's demo: its menu button stands at the top right)
          radar ||= new Radar(city, { turf: turfOf() }); radar.r = L.R;
          if (!inside) radar.draw(P, L.radar[0], L.radar[1], { focus: [fx0, fy0], heading: pv && !pv.def.tool ? pv.heading : null, player: p, police: life && life.police, blips: career.blips(), route: gpsRoute(pv), t });   // (indoors: no street map)
          drawWanted(P.g, L.stars[0], L.stars[1], wanted(), t);
          if (pv) drawVehicleHud(P, pv, { radio: str(stationLabel(pv.radio)), speedo: setting(game, 'speedometer', false) });
        }
        if (inside && inside.run.alarm && Math.floor(t * 2.5) % 2 === 0) P.text(T('hud.alarm'), Math.round((L.sx0 + P.width(where) + L.sx1 - 86) / 2), L.sy0 + 4, '#ff3a30', { align: 'center', scale: 2 });   // (midway from the line's end to the weapon's box: centred on the screen, THE VELVET CASINO's line had run under it)
        const prompt = crew.switching || down ? null : door ? [inside ? T(door.id === 'sewer' ? 'prompt.leave_sewer' : 'prompt.leave_street') : door.label ? T('prompt.enter', { place: up(door.label) }) : T('prompt.enter_door'), inside ? '#7aff8a' : '#ffe066']
          : cab ? [T('prompt.step_away'), cab.arcade.kit.color] : spot ? [spot.verb ? T('prompt.spot', { verb: spot.verb, thing: spot.label }) : T('prompt.play', { thing: spot.label }), '#5af0ff']
          : stairs ? [T(stairs.up ? 'prompt.up_l' : 'prompt.down_street', { station: up(stairs.station.label) }), '#7ab8ff']
          : lcar ? [T('prompt.board_l', { station: up(rails.label(lcar.train.station)) }), '#7ab8ff']
          : rails && rails.riding(p) ? (p.onTrain.train.state === 'stop' ? [T('prompt.get_off', { station: up(rails.label(p.onTrain.train.station)) }), '#7ab8ff'] : [T('prompt.on_l'), '#7ab8ff'])
          : takedown ? [T('prompt.takedown'), '#ff8a5a'] : board ? [T(board.locked ? PROMPT.breakIn : PROMPT[board.kind], { vehicle: up(board.vehicle.def.name) }), '#ffe066'] : null;
        if (prompt && !demo) P.prompt(prompt[0], cx, L.prompt, { align: 'center', color: prompt[1] });   // (the attract mode's PRESS ANY BUTTON stands there)
        career.hud(P, { blocked: !!prompt || crew.switching, objective: !cab, high: !!stage.mode7, tip: !crew.switching && !down && tips.width(P) ? L.sx0 + tips.width(P) : 0 });
        weaponWheel.draw(P); switchWheel.draw(P);
        if (vg && vg.line && vg.who === crew.active) subtitle(P, chOf(vg.who).short, chOf(vg.who).color, vg.line, L.sub + 2);
        else if (pv && pv.driver === p && pv.radio && pv.radio !== 'off' && radio && setting(game, 'djChatter', true) && !(career.R.lines || career.events.R.lines)) {   // (the radio's words: its DJ, its ads, its callers)
          const ln = radio.line(pv.radio, save.playtime), st = ln && get('stations', pv.radio); if (ln) subtitle(P, ln.name, st ? st.color : '#ffe066', ln.text, L.sub + 2);
        }
        if (crew.switching) P.text(up(chOf(crew.seq.to).name), cx, L.sy1 - 30 - lineMore(2), chOf(crew.seq.to).color, { align: 'center', scale: 2 });
        if (toast) P.text(toast.caps ? up(toast.text) : toast.text, cx, L.sy0 + 38 + 2 * L.m, '#ffe066', { align: 'center' });
        if (down && down.t > .6) {   // WRECKED and NABBED: the tint, the bands, the word, what it costs
          const D = DOWN[down.kind]; P.fill(0, 0, P.W, P.H, D.tint[0], D.tint[1]); P.fill(0, 0, P.W, L.sy0 + 8, '#05030c'); P.fill(0, L.sy1 - 8, P.W, P.H - L.sy1 + 8, '#05030c');
          const m3 = lineMore(3);   // (the word at scale 3 as tall as the font makes it, the bill under it)
          P.fill(0, P.H / 2 - 24, P.W, 50 + m3 + lineMore(1), '#05030c', .66);   // (a band behind the word and the bill: the street's own signs read through nothing)
          P.text(D.text, cx, P.H / 2 - 16, D.color, { align: 'center', scale: 3 });
          P.text(down.kind === 'nabbed' ? T('down.bail', { fee: String(TUNE.bailFee) }) : T('down.hospital', { fee: String(TUNE.hospitalFee) }), cx, P.H / 2 + 12 + m3, '#f0ecff', { align: 'center' });
        }
        if (transit) { const k = transit.t / DOOR_FADE, a = k < 1 ? k : 2 - k; P.fill(0, 0, P.W, P.H, '#05030c', E.clamp(a, 0, 1)); }   // (a door's fade)
      },
    };
  },
};
def('scenes', 'play', PLAY);
def('scenes', 'interior', { make: app => PLAY.make(app) });   // (#interior/bank: the same free roam, started inside)
def('scenes', 'mission', { make: app => PLAY.make(app) });   // (#mission/<id>/<stage>: the same, a mission started at a stage)
