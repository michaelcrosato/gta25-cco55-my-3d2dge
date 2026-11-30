# Decisions

This log records every deviation, exception, and call made without an answer. It is never cleaned up. The format
follows the engine's own log (`docs/DECISIONS.md` in my-3D2dge): the call, its principle, why, whether it was answered,
and where it landed.

## D1 · 2026-10-17 · ES modules bundled by esbuild, not the engine's shared-scope join
- **Principle:** common ground (the doctrine's principle 7). The repository chose its own tech stack.
- **Call:** MOTOR and the game are ES modules. `tools/build.mjs` bundles them with esbuild into one IIFE and inlines it
  after the engine in `dist/index.html`. Content is discovered at build time, so adding content never edits an index
  file.
- **Why:**
  - explicit imports give seams that parallel workers can't collide on;
  - modules can be imported in Node tests;
  - it is standard tooling.

  The engine's own join (its D5) is grandfathered there and doesn't bind this repository.
- **Answered:** no (a reversible call). **Landed in:** M0.

## D2 · 2026-10-17 · A canvas 10-foot UI instead of E.Shell and the HTML standard menus
- **Principle:** standard features ("don't build your own").
- **Call:** `new E.Game({ menu: false, corner: false })`. MOTOR draws its own pause, settings, controls and HUD on a
  canvas UI layer at integer scales. `game.settings` and the engine's input APIs stay underneath.
- **Why:** E.Shell's CSS is fixed at 11-14 px with no UI scale (`ENG:7412-7444`), so it isn't readable at 10 ft. The
  canvas font has no ✕ ○ □ △.
- **Answered:** no. **Landed in:** M0, with the UI itself in M9. This is also engine feedback.

## D3 · 2026-10-17 · Model identifiers stay out of repository files
- **Principle:** an environment rule. Model identifiers belong in chat replies, not in pushed files.
- **Call:** the Source Information in `README.md`, `src/about.js` and the built HTML gives the AI lab and the effort
  level. Each run's chat report names the exact model.
- **Answered:** the brief asked for the model in the README and the HTML; this rule takes precedence, and the owner can
  add the line by hand. **Landed in:** planning, then M0.

## D4 · 2026-10-17 · "Side Scroll mode 7" is the engine's side scrolling with depth
- **Principle:** reading the brief.
- **Call:** the third view is my-3D2dge's own *Side scrolling with depth (Mode 7)* (`src/labs.json:37`,
  `src/stress.game.js:615-844`), generalized for a city as SIDE7. A free-turning chase camera is in the backlog.
- **Answered:** no. The owner was told and can override before or during the run. **Landed in:** PLAN.md v1.1.

## D5 · 2026-10-17 · Implementation started inside the planning session
- **Principle:** process.
- **Call:** this session's `/goal` stop hook judged the brief's "Done" clause, the full build, and kept blocking the
  session from ending once planning was done.
- **What happened instead:** rather than idle in a loop, the run started M0 at once and goes milestone by milestone,
  committing and pushing as it goes.
- **Resuming:** a later `/clear` plus the `GOAL.md` run resumes from `PROGRESS.md`.
- **Answered:** no. The owner was told and can stop the run at any time with `/goal clear`. **Landed in:** M0.

## D6 · 2026-10-17 · Playwright pinned to 1.56.1
- **Principle:** pin what agents know.
- **Call:** `playwright@1.56.1` is the release built for Chromium build 1194, the one `/opt/pw-browsers` ships. The
  engine repo's `^1.56.0` resolves to 1.64.1, which expects Chromium 156.
- **Answered:** no. **Landed in:** M0.

## D7 · 2026-10-17 · The M0 hello block draws its floor with `TileMap.drawFloor`
- **Principle:** PLAN.md section 8.4 ("never call `drawFloor` on the city map").
- **Call:** the 32×32 test block is small enough for the engine's whole-map bake. The chunked floor replaces it for
  Lowtown in M2.
- **Answered:** no. **Landed in:** M0.

## D8 · 2026-10-17 · SIDE7 uses a level camera with a shifted lens, not a pitched one
- **Principle:** respect the look (GTA2's upright city, the SNES Mode 7 games the view is named after).
- **Call:** the stress test's depth view pitches its camera 14° down, so walls converge toward a point below the screen.
  In a hall that is barely seen; in a city of 8-storey towers beside the camera, the towers lean. MOTOR's SIDE7 keeps
  the camera level and shifts the lens to put the horizon where the 14° pitch puts it:
  - the floor recedes exactly as from the pitched camera (the same rows, the same horizon);
  - walls, lamp posts and figures stay upright, as in Super Mario Kart and F-Zero;
  - a wall's front face projects to a rectangle and its side faces have vertical edges, so textured faces need about
    half the quads (609 → 251 in the view lab).
- **Answered:** no (a reversible call: `Side7View.frame` holds the projection). **Landed in:** M1, spike S1.

## D9 · 2026-10-17 · The M1 hello block moves to the chunked floor (D7 superseded)
- **Principle:** one floor path for every view.
- **Call:** every scene now draws through MOTOR's Stage, whose depth views read the floor chunks. The hello block paints
  its chunks from its own `floorTex` (`paintTileMapFloor`). `?floor=engine` still draws the engine's bake in ISO, for
  the side-by-side check (`docs/media/m1/s2-floor-engine-vs-chunks.png`: 1.0% of pixels differ).
- **Answered:** no. **Landed in:** M1.

## D10 · 2026-10-17 · The performance budgets, from the M1 spikes' measurements
- **Principle:** PLAN.md 7.11 ("budgets come from measurement"), measured where the gates run: headless Chromium 141
  with no GPU, at 1920×1080 (a 480×270 buffer), medians over 8-10 s after a 3 s warm-up (`tools/perf.mjs`).
- **What was measured** (PROGRESS.md has the tables):

  | Scenario | Draw median |
  |---|---|
  | baseline: the title (the upscale to the screen alone is 1.3-1.5 ms) | 2.5 ms |
  | ISO, 160×160 city, standing / lapping at 300 u/s / lapping at zoom .65 | 5.4-6.1 / 7.6 / 10.0 ms |
  | ISO, the view lab with 41 rigs (crowd on the fast path) | 7.0-7.5 ms |
  | TOP-DOWN, the view lab / the 160×160 city | 6.1-6.2 / 5.5-5.7 ms |
  | MODE 7, the view lab with 41 rigs / the 160×160 city | 11.3-11.9 / 9.0-9.4 ms |
  | update, per frame (two 1/120 s steps): five cars, or 41 walkers | 0.2-0.4 ms |

- **Call:** the plan's targets stand: draw medians of 9 ms in ISO and 11 ms in TOP and SIDE7, and 1.5 ms of update per
  step. The gates allow 15% over a target (ISO ≤ 10.4 ms, TOP and SIDE7 ≤ 12.7 ms) and run on the M2+ perf scenarios
  (Lowtown at night in the rain, 20 cars and 40 peds in view). p99 is reported, not gated.
- **Where the time goes, and the levers:**
  - ISO's walls cost about 2.5 µs per wall-block `drawImage` (about 600 at zoom .65), not pixels. The lever: merging a
    building's roof-only blocks into one image, if Lowtown's gate fails at the driving zoom.
  - MODE 7's rigs cost about 3.5 ms for 41. The lever: crowd rigs drawn every other frame from a cached image, as the
    engine's `every` does in ISO. M7 takes it, since the view lab sits over the 11 ms target, though inside the gate.
  - The present (the upscale to the screen, and the raster of the frame's queued drawing) is 3-7 ms in this GPU-less
    browser and near zero on a real GPU. The gates keep it in, as the worst case.
- **Answered:** no. **Landed in:** M1.

## D11 · 2026-10-17 · Night in ISO: GTM-PATCH 7 for the lighting, and MOTOR's own glows instead of the engine's glow mask
- **Principle:** budgets come from measurement (PLAN.md 7.11); patch only where an extension can't reach (PLAN.md 12).
- **What was measured:** Lowtown at night in ISO drew in 24.4 ms standing at the bank and 22.9 ms on the tour (the
  budget is 10.4). `lights.render` cost 8.2 ms (its tint curve alone, `Math.exp` three times a lit pixel, 17% of the
  frame); the engine's glow mask, which redraws every glow after the dark and masks it behind whatever stands in
  front, cost three full-frame composites (about 3 ms in this GPU-less browser); and the city renderer queued 1,626
  deck slabs a frame, almost all off screen (7.1 ms).
- **Call:**
  - GTM-PATCH 7 (not in the plan's list of six; 5 is still audio, 6 still unneeded): a light-field table for the
    tint, and `lights.res`, the light field on a grid twice as coarse, scaled up smoothly. `TUNE.lightRes` is 2.
  - Lamp halos and neon are MOTOR glows (`stage.glow`): drawn after the lights in an overlay, each only where no wall
    drawn this frame stands in front of it (checked down the screen from the point against the walls' drawn heights,
    the cut-away included). Nothing is queued as emissive, so the engine never builds its mask. A glow is all or
    nothing: one half behind a corner shows whole (rare at these sizes). Turning the mask off instead let halos float
    over rooftops.
  - The city renderer culls to the screen (`stage.onScreen`); sign boards are drawn once per size and blitted.
- **Result:** 6.0 ms standing and 7.6 ms on the tour at night (p99 15.8); 5.7 ms by day. TOP 6.6 ms, MODE 7 11.6 ms
  on the night tour.
- **Known gap:** the canvas light has no heights, so roofs catch pools from the street behind them (a light patch,
  or a dark one where no lamp reaches). The GPU path's height buffer is the lever if it reads badly in the
  neighbourhood screenshots.
- **Answered:** no. **Landed in:** M2.

## D12 · 2026-10-17 · The ISO quarter turn orbits, with flat blocks while it turns
- **Principle:** the plan's reason, not its letter. PLAN.md 5.1 says never rotate continuously, because every new yaw
  re-bakes every wall block.
- **Call:** a quarter turn orbits the camera in 3° steps for 0.3 s, but the walls are drawn as flat-shaded boxes (one
  `r.box` a building lot, at its cut-away height) while it turns, so nothing bakes at the in-between yaws. The final
  yaw's wall blocks bake within a time budget during the orbit (9 ms a frame, 14 while it waits at the end; a fresh
  screenful is about 120-145 ms of baking), and the textured walls return when they are ready, or after 0.45 s at
  most. An image-space turn of the last frame was tried first: rotating the ground plane under ISO's projection
  smears everything upright into streaks.
- **Answered:** no. **Landed in:** M2.

## D13 · 2026-10-17 · The perf gate measured with stand-ins; crowds drawn as kept images of the classic rig
- **Principle:** measure what will ship (PLAN.md 7.11). PLAN.md 8.4's gate is ISO at night in the rain with 20 cars
  and 40 peds in view, but cars arrive in M4 and peds in M5.
- **Call:**
  - `?crowd=1` puts stand-ins in view: 40 walkers and 20 parked cars at fixed offsets round the focus, drawn the way
    the real ones will be. They are presentation only. `tools/perf.mjs` runs them as `lowtown-gate` (ISO),
    `lowtown-gate-top` and `lowtown-gate-side7`.
  - A crowd body is the engine's classic rig, not the detailed one. The protagonists and named characters keep HD:
    a classic rig draws about three times cheaper, and reads as GTA2's simple peds against the detailed hero.
  - A crowd body is drawn into an image of its own every `TUNE.crowdEvery` frames: 4, so 15 a second, the rate of
    classic townsfolk. Its rig is posed only then. The image is reused where the body stands in between, and the
    redraws are staggered across the crowd. The engine's own `every` does this on its composite path only, which costs
    more than the fast path it would replace.
  - A shape that looks the same each frame, such as a parked car, can be kept the same way (`stage.shape(..., {
    kept })`). Its image is redrawn when the view or its size on screen changes.
- **Measured:** ISO at the gate, 9.3-10.0 ms median over three runs (the gate is 10.4); TOP 8.4 ms. MODE 7 is 14-16 ms
  against 12.7, and 11.8-13.1 ms with no crowd. D10 gave MODE 7's crowd lever to M7, and M7 keeps it.
- **Answered:** no. **Landed in:** M2.

## D14 · 2026-10-17 · M3's calls: weapons drawn in the rig (GTM-PATCH 8), the crew's shared fund, climbing, lock-on on screen
- **Principle:** extend first, patch only past a private member (PLAN.md 12); the simulation never reads the frame
  being drawn (7.3).
- **Calls:**
  - **GTM-PATCH 8.** The engine draws one model per weapon kind (a pistol, a sword, a staff). A rig's
    `weaponDraw(api)` hook lets MOTOR draw its eleven weapons among the limbs. A gun on the far side is behind the
    arm that holds it, which drawing over the rig afterwards can't do without the rig's private projection. The
    engine's own kind still sets the pose ('gun' points, 'sword' swings).
  - **Long guns.** A two-handed model brings the left hand to its foregrip by two-bone IK after the rig's pose. Where
    the grip is out of reach, the hand stops short at the shoulder: a stylized shouldered pose.
  - **The crew fund.** The three protagonists share one wallet: a simplification of GTA V's three.
  - **Climbing.** A jump climbs a ledge up to `TUNE.climbMax` 34: one-storey roofs (24), garages (32) and containers.
    The engine's default of 82 would put most of Lowtown's roofs one jump away.
  - **Lock-on.** The 70° cone is judged on screen through each view's linear, camera-free projection
    (`views.screenVec`): a player input, like the stick turned into the world, not the frame being drawn.
  - **Mouse buttons.** A second mouse button pressed while one is held fires no pointerdown: aim with the right
    button, fire with the left. MOTOR keeps the engine's held buttons in step with `e.buttons`
    (`input/mouse-chords.js`), with no patch.
  - **Weapon rates.** Melee chains at the weapon's rate; the engine's combo alone cuts each move's recovery short.
    A dry magazine reloads once its last shot has cycled, so a magazine takes mag / rate + reload. The bench measures
    every gun at its spec's DPS exactly, and fists and the bat within 6%.
- **Answered:** no. **Landed in:** M3.

## D15 · 2026-10-17 · M4's calls: models by id with kits, one tyre model for land vehicles, sleeping fleets, boarding as engine actions
- **Principle:** grow by content, not architecture (PLAN.md 7.4); the simulation is plain arithmetic at the fixed step
  (7.3); reuse the engine's actions (8.8).
- **Calls:**
  - **The `vehicles` contract changed.** `model` was a size object; it is now a `vehicleModels` id, and `kit` names
    a set of extra parts on that model. Variants are definitions over one model and a kit: the Retiree is the Cortez
    with the wagon kit; the Medic, the MPD Rhino and the Strongbox are kits on the Hauler; the Drill Rig is the
    Hookline's flatbed. That keeps the slice's 13 models and 19 definitions.
  - **One tyre model.** Cars, trucks, tow trucks and bikes share the bicycle-model body; classes differ by handling
    numbers. The body follows the ground: deck tops and ramps, drawbridge leaves. Where the ground falls away it flies,
    and it lands with a squash. Boats (`BoatBody`) and the heli (`HeliBody`) have bodies of their own. The L's cars run
    on a `RailLine` with no body. A bike's lean and wheelie are drawn, not simulated.
  - **The towed car rides on one axle.** The end on the hook has no grip and doesn't steer. The joint is a
    spring-damper whose stiffness is set from the pair's effective mass, a frequency (`TUNE.towHz`) and a damping
    ratio, so it stays stiff and stable at the fixed step.
  - **Fleets sleep.** A vehicle nobody drives that has come to rest is skipped until something touches it: a car, a
    shot, a blast, a ped getting in, a tow. A 128-unit grid finds neighbours, so Lowtown's 60-odd parked cars cost
    nothing until hit. Parked cars draw as kept images, redrawn when their dents, lights or doors change.
  - **Boarding is the engine's actions.** Entering, a carjack, a break-in, mounting, exiting and a bail-out are
    `E.ACTIONS` entries played against the vehicle's live pose. The carjack is a paired action that moves the victim,
    the takedown's pattern. The walk to the door is the ped's own and is cancelled by pushing away. The driver's seat
    can be reached by any door: from the passenger side the ped slides across.
  - **Chains.** A vehicle's explosion is a Combat blast, so it hurts, lights fires and sets off barrels. Any vehicle
    whose box is within `TUNE.carChain` (48 u) of the blast's centre goes up after `TUNE.chainDelay`: a car's half
    length plus a parking gap, so cars parked nose to tail chain. A blast also sets off any burning vehicle it reaches.
  - **Street furniture gives way.** Lamps, hydrants, bins, benches, newsstands and payphones are breakable solids. A
    vehicle above `TUNE.propBreak` knocks them over: their solid drops flat (`map.solids` is never rebuilt) and the city
    renderer draws them down. A city outlives scenes, so a new Fleet stands them up again.
  - **The radio is a stub.** A `stations` registry with Lowtown's four names; d-pad left and right step through
    them and 'off', and the HUD names the one tuned in. M10 brings the music.
  - **The handling suite runs per definition.** `sim/vehicle/handling.js` measures every definition by its class
    against its spec: 0-200 (or 0-100) within 10%, the top speed within 5%, dry braking within 10%, wet braking at
    least 15% longer, skidpad grip, a handbrake drift, no tunnelling at 400 u/s. Boats, the heli and the L have their
    own checks. FAN-OUT A1's workers tuned against it.
- **Answered:** no. **Landed in:** M4.

## D16 · 2026-10-17 · M4's close: box models in a painter's order, three reactions carried, the run handed off
- **Principle:** fix every look note at its cause (the renderer, not each model); keep the architecture and one
  working instance; never cut silently (the `/goal`); the owner's word on scope.
- **Calls:**
  - **Box models are drawn in a painter's order.** The models were first drawn in a fixed role order (wheels, body,
    trim, glass, roof, lamps, siren). Far-end lamps and bumpers then showed through the body, so content had to layer
    lids and end caps against it. A first fix sorted the outside parts by their centres against the model's middle.
    FAN-OUT A1's review found where that fails:
    - a light bar on a cab roof is lost from behind;
    - on a long body, a locker on the near flank at the far end vanishes, and one on the far flank at the near end
      shows through.

    The order is now pairwise: two parts a plane separates go far one first, by the side of the plane the camera is
    on. That side comes from the view's depth gradient (`P.depth3`) in the model's frame. Overlapping parts keep their
    roles' order, except an outside part sunk into a core box: it is drawn after the box only when the face it pokes
    out of faces the camera. The order is kept per model for each of the 8 octants, so a frame only reads it. Open
    doors are fitted in each frame. A wreck on its roof needs no special case. The models made for the role order
    look the same or better (checked from 8 headings in every view).
  - **The gate's stand-in cars top up the real ones.** PLAN.md 8.4's gate has 20 cars and 40 peds in view. With
    M4's fleet real, `?crowd=1` draws stand-in cars only to make up 20 with the real vehicles near the focus; before,
    they were drawn on top of them. Interleaved with M3's build, M4 measures the same within noise. This machine
    puts both builds at about the 10.4 ms gate, not inside it, so the margin is carried to M7 and M13 (HANDOFF.md).
  - **Carried, not cut.** Three reactions need systems that come later. Until then the hooks fire and the BUS carries
    the event:
    - the carjacked driver's flee-or-fight comes with PedBrain (M5): the driver is thrown down and `carjack` is
      emitted;
    - the heat from a break-in or a carjack comes with the wanted system (M6): `crime` is emitted;
    - the Boom Box Garage's shop screen comes with M8. The mods (paint, armour, nitro, oil, mines, the roof MG, the
      car bomb) work and are tested.
  - **The run is handed off after M4.** The owner asked for M4 to be finished, for M5 not to be started, and for
    the pull request to be merged, with a fresh session to continue.
    - Work begun on M5 during M4 is parked in `docs/handoff/m5-draft/`, out of the build, lint and tests. It holds
      the lane graph, the GPS and the signals, which work and are tested, and a draft DriverBrain that still stalls.
    - `docs/HANDOFF.md` says where the next session starts, and gives its `/goal` prompt.
    - `GOAL.md` and PLAN.md section 20 keep the original prompt unchanged: it is the contract's.
- **Answered:** the handoff was the owner's request. **Landed in:** M4.

## D17 · 2026-10-19 · M5's roads: one-way streets beside their parking, arcs a turning circle fits, the L raised
- **Principle:** grow by content, not architecture (PLAN.md 7.4); PLAN.md 8.9's Accept (no deadlock, no cars inside
  each other, zero signal violations by calm drivers); fix a look or a stall at its cause.
- **What the M5 draft ran into:** M4's curb parking stands in the draft's street lanes (a parked car spans 12..38 u
  from a street's centre line, the lane's car 7..33), so traffic drove into parked cars; every car's turning circle
  (53-79 u) was wider than the junctions' corners (about 47 u), so turns swung into other lanes; and several pieces of
  geometry trapped long vehicles.
- **Calls:**
  - **One-way streets, single moving lanes.** Lowtown's streets are one-way (`oneway` on a road: 'N' 'S' 'E' 'W'),
    parked at their right-hand curb, the lane 7 u left of the middle. A clockwise ring (Terrace Road, Seawall Drive,
    Brick Lane, Gnome Row) holds alternating streets inside it; Canal Street and Wharf Street run west, so the south
    of the canal stays connected. The two avenues are two-way with one lane each way beside the median: their outer
    lanes are the parking lanes, as painted. Decks and ramps have one lane each way, 16 u from the centre line (the
    inside of a bend clears the inner railing). Less than a tenth of the road (stubs where one-way streets run off the
    network) is unreachable and pruned. The painter draws one-way arrows and the parking lane's line.
  - **Turns are arcs.** A turn connector is a circular arc of `TURN_R` 72 tangent to both lanes; where the box is too
    tight, it leaves its lane before the box and joins the next one past it (`fromS`, `toS`), or takes the largest
    radius a short lane leaves room for (63 at the least). Connectors are kept as point paths.
  - **Every road vehicle turns inside 60 u at full lock.** The Cortez, Retiree, Fed Sedan, Brute and Cruiser get
    .58 of lock; the Hauler, Medic, Rhino, Strongbox and Saint .62; the Pumper .66. The handling suite passes for all
    19 definitions. A driver takes each turn at the speed its lock, fading with speed, still holds that arc.
  - **Junction reservations** (`nav/junctions.js`) replace the draft's claims: connectors whose paths come within a
    car's width conflict; a ready driver is granted its connector when no holder and no driver ready longer has a
    conflicting one. All-way stops take turns; a left turn on a green gets its gap; a red queue or a full exit blocks
    nobody.
  - **The L at z 112** (the plan's 100): the Pumper (42 tall) and the vans clear it where it crosses the Loop (64).
  - **Builder fixes:** no railing stands between two road decks at one height (the gap's stub had walled off the Loop's
    lane); nothing is planted where a deck's slab would cut through it (palms under the west ramps); no pillar stands
    within four cells of a junction's box; a road deck's square notches get a three-step apron (a turning van's body
    swings across them); lanes avoid static solids.
  - **Body fixes:** a deck's tread is driven onto within a step plus a slope's rise along the body, ahead or behind
    (a long van could neither start up a ramp nor come down one); a body's second collision pass runs only after a push.
  - **LOD and slicing (PLAN.md 7.11):** within `fpFull` of the focus a traffic car drives on its physics; beyond it, its
    brain moves it along its lane, sensing every third step. The Fleet keeps sleeping vehicles in a grid of their own.
  - **Traffic density:** `trafficCars` 34 at full density (the neighbourhood, night .6 and rain .8 scale it). The plan's
    cap of 28 moving vehicles was for physics; most traffic is kinematic beyond 400 u, and 22 cars spread over the 760 u
    disc put barely two in sight.
- **Measured:** 30 cars for 10 minutes on Lowtown's lanes (`tools/traffic-probe.mjs`, physical and kinematic, seeds 7, 31,
  97): no cars inside each other, no unexplained stall longer than 1.7 s, mean speed about 50 u/s, no crash damage.
- **Answered:** no. **Landed in:** M5.

## D18 · 2026-10-19 · M5's city: gliding crowds, fills on arrival, units that get there, sirens that leave room
- **Principle:** PLAN.md 7.11 (LOD and time-slicing to stay inside D10's budgets), 8.10's Accept, and fix a look or a
  stall at its cause; reuse the engine where it serves (`E.sees`, `E.hears`, the mocap libraries, the engine's own
  `tools/anim-set.mjs`).
- **Calls:**
  - **The sidewalks are a graph of lines** (`nav/sidewalks.js`): each walk band's middle line, cut at corners and at the
    crosswalks (crossing edges tied to their junction's signal), with a clearance mask for every 16 u piece (where on it
    a body fits past lamps, hydrants, benches and palms). A piece no body fits through drops its edge.
  - **A calm ped glides** (`ai/pedbrain.js`): it moves along its line with no physics, on half the steps near the focus
    and a quarter far; one that reacts (flees, fights, is hurt, floored or burning, stands off its line) runs on its
    feet, on its physics. Its rig is posed only when it is drawn. Peds keep to their lines' free offsets and step round
    the player.
  - **The crowd keeps a disc of its own** (`crowdIn` 420, `crowdOut` 540), smaller than the traffic's 620-760: peds are
    slow and only the near ones are seen. Spread over the traffic's disc, 140 peds put two to five on screen, and the
    street at noon read empty; in their own disc at `crowdDensity` 2 peds per 100 u of sidewalk line (the same total,
    about 140 by day; `crowdNight` and `crowdRain` .55 each, at most 200; by neighbourhood: Neon Mile 1.25, Palm Park
    1, Brick .8, the harbour .7) there are 24-40 within 250 u. A new arrival fades in over .8 s, so one put down at a
    corner of a zoomed-out view never pops. Foot cops patrol near the precinct; the gangs' hangouts come with M6's
    gangs.
  - **The disc fills when the focus arrives somewhere** (the scene starts, a teleport, a switch, the hospital: a jump
    of more than half the annulus's inner radius). Nothing round it has been seen, so the crowd fills it (beyond 60 u)
    and the traffic too (beyond 100 u); otherwise both come in only through the annulus. The play scene moves the
    footprint to the focus before the city steps, so a jump never spawns round the old place. Traffic is put down short
    of a stop line by 40 u, at a speed it can stop from, and never on a car put down the same step.
  - **Witnesses** (`E.sees` in a 3.6 rad cone to 260 u, `E.hears` for shots and blasts): at most three phone in a
    crime, each by its phone trait; a violent crime's witness stands back beyond 120 u (nearer, everyone runs, the
    brave aside). The call goes through after 2-4 s unless the witness is hurt, scared or killed first; a `report`
    sends the police.
  - **Crossing on the signal:** on its walk light a ped steps off unless a car is on the crossing or a third of a second
    from rolling onto it (the cars yield: the plan's "crosses at crosswalks on the signal"); at an unlit crossing it
    waits for a gap. Measuring the approach from a crossing's middle had kept a dozen peds 54 s at the long crossing
    over an avenue. A ped at a crossing's curb is never asked to stop and chat.
  - **Emergency units** (`ai/emergency.js`) come from the annulus, picked by one reverse Dijkstra from the scene
    (`GPS.costsTo`: a one-way street can make the nearest spawn the farthest), sirens on, by the GPS. A unit parks where
    it stops while its crew is out (kinematic, passed like any stopped car); a crew held up near the scene for 3 s (by
    another unit parked there, on a street with no way round) gets out and walks the rest, round vehicles by the
    corners of their boxes. The Medic comes 6 s after a body; its paramedics kneel 4-6 s, and a non-story ped is
    revived 6 times in 10. The Pumper comes 3 s after a fire and turns its cannon on what burns within its reach (150 u)
    near the scene. The police search a report's scene for about 9 s.
  - **Sirens:** a car with a siren coming up behind pulls over into a gap on its right wide enough to clear the siren's
    way (the two half-widths and room), and waits there; with none (a street parked up on both sides) it drives on at
    its own speed, and one that has stood 3 s with the siren stopped behind it leads it on instead. The draft's "ease
    right and slow" pushed parked cars along at 3 u/s with the Medic crawling behind.
  - **The one-way lane 10 u left of the middle** (D17's 7): the Medic and the Pumper pass a car parked at the curb.
  - **The far LOD takes a car only near its line** (12 u): one pulled over or pushed further off stays physical until it
    is back; putting it on its line had landed one on the car stopped beside it.
  - **The Marching Mimes:** six in single file 18 u apart (13 read as a clump in ISO), spawned only with the whole file
    in the annulus; hurt one and all six come for the attacker at once (a fellow's stray punch in the brawl doesn't
    count); flatten all six with a vehicle and the BUS hears `encore` (the toast: ENCORE!).
  - **Fire spreads a patch, not the park** (`fireHop` .8 to .62, as `sim/fire.js` says it should): a 4-second Molotov on
    Palm Park's grass grew to about 700 cells at .8, to about 40 now. The Pumper's cannon douses from 12 u off its
    nozzle (it began at 30 u, past a fire at the truck's feet).
  - **Two M4 effects never showed:** the water cannon's jet and a burst hydrant's spray gave their particles `life`
    equal to `max` (`life` is a particle's age), so each died on its first step. Fixed; the jet fans out wider. And
    one showed when it shouldn't: the MPD Eye's searchlight beam at noon; it is drawn after dark only.
  - **Mocap:** the clips GTM plays (the crowd's idles, the paramedics' kneel, the cower) are cut from the vendored
    Quaternius and Mesh2Motion sets by the engine's own `tools/anim-set.mjs` into `vendor/my-3d2dge/mocap/sets/gtm.js`
    (8 clips, 38 KB), its hash in `VERSION.json` (`tools/mocap-cut.mjs`): PLAN.md 6.2's "our cut clip set".
  - **The AutoPlayer core** (`ai/autoplayer.js`) writes the same Intent a pad does: it walks the sidewalk graph, takes
    the nearest car it can reach for a trip beyond 420 u (carjacking its driver, as a player would), and drives the GPS
    route with a quicker DriverBrain that still stops for lights. `?auto=<poi>` sends the possessed protagonist there.
  - **The headless harness runs the game in an ordinary global object** (`vm.constants.DONT_CONTEXTIFY`): a
    contextified sandbox answers every global lookup through an interceptor, and `Math.floor` in the crowd's loops cost
    a hundred times what it costs in a browser. The page and the harness then run the same city step for step
    (compared frame by frame for 12 s).
  - **Costs found on the way:** aim assist tests sight last and gives up after four candidates (with a crowd in the
    cone it had cost 13 ms a step); Bindings caches its derived maps; map solids share one shape (V8 keeps the
    collision loop monomorphic); the Fleet's ped and train passes test bounding boxes first.
  - **Drawing the crowd** (PROGRESS.md has the measurements): an actor off the screen is skipped in every view (in ISO
    its contact shadow had still been queued; TOP-DOWN and MODE 7 had drawn every crowd body in reach), and in MODE 7
    a body drawn smaller than .7 has its kept image redrawn half as often (ISO's bodies draw at 1.41, TOP-DOWN's at
    1.1: neither is touched). Against M4's build on one machine, interleaved, M5 draws the ISO gate 12-23% faster,
    TOP-DOWN and MODE 7 the same; scaled to the gate's machine ISO and TOP-DOWN are inside their gates, and MODE 7
    stays about M4's 14 ms, over its 12.7: M7's lever (D10). The update costs about 1 ms a step on a machine twice as
    slow as the gate's (budget 1.5).
  - **The soak's terms** (`tests/city-soak.mjs`): a red run is a calm driver onto a signalled connector red for half a
    second (one committed on amber may reach its connector just after the change); a wait at a crossing up to one
    signal cycle (30 s) is a wait, not stuck; the traffic's mean-speed band is 20-90 u/s (stops, queues and crossings
    included; about 40 by day, 45 at night).
- **Answered:** no. **Landed in:** M5.

## D19 · 2026-10-19 · M6's law and order: heat a cop sees, units that get there unseen, NABBED and WRECKED, gangs on their turf
- **Principle:** PLAN.md 8.13 and 8.14 and M6's Accept, GTA V's search-and-evade; the engine's perception where it
  serves (`E.sees`, `E.Suspicion`); one fighting brain for everyone who fights on foot; a look fixed at its cause.
- **Calls:**
  - **Crimes are content** (`def('crimes')`: heat, `report`, `violent`, `severity`; `src/game/crimes.js`, 15 of
    them). A crime earns heat only when the police hear of it: a cop's own eyes file it with half again
    (`copSeenMul` 1.5), a civilian's report at its face value. A crime against someone counts once a victim for 30 s (a
    beating's punches; the cop and the witness telling of the same thing); against no one, once in 6 s within 120 u (an
    SMG's burst). Heat to stars at 20 / 60 / 150 / 300 / 600.
  - **Traffic offences** (speeding over 230 u/s, a red light entered) are crimes only in a cop's sight, and nobody else
    minds them (`report: false`, severity 0: no witness phones them in, no driver panics).
  - **The police's own violence is `lawful`** (a field on the crime event): nobody phones in an officer's shots, though
    the crowd still runs from them; and an officer on its beat is never a witness for the crowd (it files what it sees).
  - **Who sees:** an officer on foot in a 2.6 rad cone to 240 u, a crew in its car or at a roadblock all round to 300
    (240), the Eye all round to 520 from above. An alley halves every sight; under a deck the ground units see .6 as
    far and the Eye nothing. A crime in a cop's sight fills its `Suspicion` (a violent or grave one at once, a mild one
    over a moment's look), and its alert files the crime.
  - **The tiers are content** (`def('policeTiers', '1'..'5')`): 1★ a cruiser, arresting; 2★ two, shooting; 3★ three, the
    Eye and a roadblock; 4★ two cruisers, two SWAT vans, two roadblocks and a spike strip; 5★ two cruisers, a SWAT van,
    three Feds' sedans (they flank) and two strips. **The Feds carry the Buzzsaw:** the plan says rifles, and the
    slice's arsenal (9.7's eleven) has none; SWAT carry the Persuader. SWAT and the Feds are new archetypes (9.8 names
    them), armoured 60 and 40.
  - **Units come from the annulus** (Traffic.dispatch) and are driven by `police/pursuit.js`: the GPS route re-planned
    as the player moves; within 170 u on a clear line, straight at them (a stop short of a body on foot or a stopped
    car; a PIT at a moving car's rear quarter), braking for anyone on foot in the way. **Out of every view's sight**
    (beyond the spawn ring's inner edge) a unit held up in a queue slips ahead along its route past it: nobody pulls
    over for a siren they can't see, and the first units had sat in a jam at a light half a kilometre off. In sight it
    waits like anyone. Its crew gets out at the player on foot or stopped (within 90 u and seen, or held up 3 s within
    320 u), and runs back to drive on when the player drives off (beyond 140 u at over 60 u/s).
  - **One fighter brain** (`ai/fighter.js`) for the police's officers and the gangs' members: close to range and a clear
    line of fire (round a wall's corner; a step aside when a car stands in the line, which had soaked up a whole gang's
    fire until it blew up and took them with it), then bursts a little off each time; a bat swung in close; a Molotov or
    a grenade now and then at a throw's distance.
  - **Bodies posed only when drawn shoot from their body** (a hand held out at the shoulder), never their rig's joints:
    the officers' first shots had come from wherever their rig was last drawn (a view would have moved a shot).
  - **Officers already about join in:** a patrol officer of the crowd, or the pair a report sent to look round
    (emergency.js), who sees the player wanted is handed to the chase (`Crowd.release`, `Emergency.handOver`).
  - **Roadblocks and spike strips** go down on the lane ahead of a driving player, at its first point in the annulus,
    clear of each other; the police's own cars never ride their strips. A strip bursts a car's tyres (`flats`: grip and
    drive down 45%, the wheel tugging, sparks off the rims). Both go once passed and out of sight.
  - **NABBED** (`busted`): a cop within 12 u of the player on foot while slow (under 35 u/s) or unarmed for .8 s, or
    within 16 u of the driver's door of their stopped car (under 4 u/s) for 1.5 s. The police hold still; the bust
    camera (zoom 1.6) and the card for 3.2 s; then the precinct, bail ($250), every weapon taken but a job's tools
    (the weapons' new `keep`: the Snap), the stars cleared. **WRECKED** (D14's WASTED renamed, the plan's word): the
    card, the hospital, its bill ($100). Every fee a TUNE knob. The respawn is the sidewalk in front of the door (the
    hospital's forecourt palm had stood in front of the protagonist), the camera cuts to it (it had slid across town),
    and a revived body is on its feet at once (its rig's get-up played out).
  - **Respray:** in a car at Spray & Pray (within 44 u, under 40 u/s), wanted, and nobody seeing: $100, the next colour
    of the car's palette, its tyres mended, the stars gone. Seen: "NOT WHILE THEY'RE WATCHING". **Bribes:** four in
    Lowtown's alleys, a star each, left lying with none.
  - **Switching is refused while wanted:** the crew wheel and the switch pass the stars to `Crew.canSwitch`.
  - **The radar** (`ui/radar.js`, ahead of M9 because M6 needs its cones): round, at the bottom left, north-up on foot
    and the vehicle's heading up in one; the city baked a pixel a tile; each gang's turf hatched sparsely in its colour
    and pattern; police blips (cars red and blue by turns, officers dots, the Eye a diamond, pinned to the rim beyond
    it); while wanted, the search circle and the cops' sight (TUNE `radarCones`: an officer's cone, a car's or the
    Eye's all-round sight a faint ring; filled, they had turned the radar red). The stars: five outlined, the earned
    ones gold, flashing while the police search. M9 adds the GPS line and the rest.
  - **Gangs are content** (`def('gangs')`, `src/game/gangs.js`) with one field the plan's list lacks: `beats`, where its
    patrols walk by its borders, so rival patrols meet. Respect (the save's, -100..100): -5 for a member killed, +1 with
    the gang whose rival it was, -2 for a gang car damaged (once a car in 10 s). Hostile at -20: members in their turf
    come for the player on sight; friendly at 40: a punch let go once in 10 s, and members go for whoever goes for the
    player. Three hang out at each HQ and two walk each beat while the place is near (the crowd's ring, `Crowd.group`);
    gang cars are 30% of a turf's traffic and keep to it (`DriverBrain` `keep`); a hostile gang's driver who sees the
    player near gets out to fight. Rival members who see each other start a turf war: every member of both sides within
    240 u joins; it ends when a side is down or gone, or after 60 s; the same two not again there within 45 s.
  - **The BUS catalogue grows** (`core/events.js`): M5's dispatch, onScene, revived and encore; M6's roadblock, spikes,
    spiked, respray, respawn, confiscated, turfWar and turfWarEnd; crime gains vehicle and lawful, report its by,
    victim, witness and severity, busted how, wanted why, respect value and why.
  - **Shop signs are drawn in slices along their wall**, each ordered at its own spot on the wall's foot: the
    protagonist at the Greasy Spoke's door had been drawn under its sign (the lamp beside it lifted the board's order),
    and one sort key for the whole board put it under its own wall.
  - **A unit never parks inside a junction, nor where nobody can pass it, and a dead crew doesn't keep its car** (found
    by the 10-minute soak, the first with gangs and police about). A unit stopped with its front at its call's point:
    by a lane's start its body was still on the junction's connector, and its crew got out there; a second unit called
    to the same scene stood behind it in the junction for good. A unit now stands only where it may (Traffic.parkable):
    on a lane, short of its end by room for the traffic to go round it, and far enough along it to leave a car room
    behind it past the lane's `clearS` (the road graph's point where a car's tail is out of the junction and off the
    zebra: one stopped just out of a junction had left the car behind it on the connector, over the crossing, for its
    whole call). Its stop is on the nearest lane with room for that and for a pass ahead, else for that alone, else the
    nearest (the Pumper aside: it stops as near the fire as it can, and sprays, as before); a unit held up waits until
    it stands where it may before its crew gets out (a call's, and the police's own in a jam), unless it is held behind
    a car that won't move, when the way is blocked already. A driver enters a junction only when the lane beyond has
    room for it past `clearS`: a queue no longer backs up over a crossing. A car behind a unit at its scene with no way
    round has a cause, the scene ('scene', in the soak's causes, its longest wait reported apart): it still tries to go
    round, every 0.75 s. A call's crew all dead ends the call: a living one aboard takes
    the wheel, and with none the car is left as any abandoned car (it had waited for them for good). One Medic serves a
    street's bodies (calls merge within 180 u, not 90: three units had parked nose to tail at one fight). **The tow:** a
    car the traffic left with nobody alive at the wheel (its driver killed in a fight, or out to fight) is taken away
    once it has stood 10 s beyond the spawn ring's inner edge, out of every view's sight: one had blocked its lane, and
    a crossing beside it, for good. A gang car is sent home only from a lane with room to stop (a new way taken just
    short of a light had run its red), and a way with no goal (the GPS's road home) ends in ordinary driving. A ped
    held at a crossing's curb for 20 s, longer than any light keeps it (a parked car shoved onto the zebra by the
    traffic had held one there 37 s), turns and takes another way from its corner. A far car going round something is
    put beside its path by the pass's offset, as a near car steers it: on its line it had driven through the car it was
    going round.
  - **The AutoPlayer core's long drive** (`city-life.test.mjs`) gets 180 s instead of 120: the gangs' fights in the
    street and the police's calls slow the city (it arrives in about 150 s).
- **Answered:** no. **Landed in:** M6.

## D20 · 2026-10-19 · M7's views and the bank: memory and a dissolve, MODE 7's lenses, a city that stands still, guards that come to look
- **Principle:** PLAN.md 5.2-5.5, 8.2, 8.5 and 8.21 and M7's Accept; the engine's perception and paired actions where
  they serve (`E.sees`, `E.hears`, `E.Suspicion`, `E.FlowField`, `E.ACTIONS.takedown`); presentation never read back.
- **Calls:**
  - **The view manager remembers a view per context** (on foot, in a vehicle), each back on getting out or in; a deep
    link's view stays until the player picks another. **Auto** (off by default, a TUNE knob) picks ISO on foot and
    TOP-DOWN at speed; the player's own switch holds until they get out.
  - **A switch, and a turn of MODE 7's rail, dissolve** the last frame into the live view over 0.35 s in a 4x4 Bayer
    order (`render/crossfade.js`), over the world and under the HUD; into ISO the buildings stand as flat blocks under
    it while the walls bake a few milliseconds a frame (the quarter turn's way).
  - **MODE 7's lenses** (`RIGS`): on foot h 70 with the focus 110-260 ahead; in a vehicle h 90, 160-380 ahead, the
    field widening by up to 12 degrees with speed; **indoors h 50, 64-190 ahead, 58 degrees** (the room's own: the
    city's put the camera outside the bank's walls with a quarter of the screen black). Eased, never cut. **Auto-rail**
    (a knob, on) turns the rail, through the dissolve, to the axis a vehicle has held for 1.5 s at over 40 u/s with nine
    tenths of its speed along it. A body right in front of MODE 7's lens (nearer than .7 of the near distance), the
    player's aside, is drawn see-through: two guards between the camera and the player had filled the screen.
  - **MODE 7's sky** is the hour's backdrop above the horizon, its skyline turning with the rail, its foot fading into
    the haze; indoors a dark ceiling, no backdrop past the walls in ISO (`indoorSky`).
  - **The camera rig** (`stage.setRig`) holds every view on a point, a zoom and a heading, for photo mode and
    cut-scenes; the scene's focus follows it.
  - **The depth views' light pass works at a quarter of the buffer's size** (`TUNE.depthLightRes` 4: the dark and the
    lamps' pools, scaled up smoothly). Measured with every other part kept, side by side with a fresh baseline: the
    whole pass cost 4.4 ms a frame here, the quarter-size one 0.8; the pools are soft gradients, and the coarser field
    doesn't show.
  - **The interior's data** (`def('interiors')`) is PLAN.md 8.21's list as the builder needs it: its size is its
    ASCII `blocks`' own; `legend` and `types` say what each character is; the `doors` carry the spawns (`at`) and the
    exits (`from`, the city's door point of interest); `rooms` name the parts, one `public` (the lobby); `guards`,
    `cameras`, `lights` and `music` as listed. `validateInterior` checks it and reports which rooms each door reaches.
  - **The BUS gains a scope and a mute** (`interior`; `BUS.mute(scope)` / `unmute`: a muted scope's listeners hear
    nothing) and three events (`interior` in and out, `alarm`, `takedown`), catalogued in `core/events.js`.
  - **Inside, the city stands still**: its clock, weather, bridges, traffic, crowd, police, gangs and the crew's other
    two are not stepped, its BUS scope ('world') is muted, and its share of the hash counts the player where they went
    in. Out by the door you came in, you are back on that spot (the city's hash the same as going in, and the same as a
    twin's that never went in, after as long in the city); out by another door, at its own point of interest. A fresh
    `InteriorRun` each visit (its own RNG streams and combat): the bank is as it was each time; missions H2 and H4 will
    hold their own runs (M8).
  - **Through a door the gun is put away** (fists) and given back outside: a gun drawn inside is the player's own act,
    and the guards' cue. The protagonists carry one in hand in the city, and every visit had begun with the guards on
    the alarm.
  - **What the guards and cameras mind:** the player outside a public room (past the counter), a gun out, aiming,
    wanted, or the alarm up. A guard's mind is an `E.Suspicion` (rise 1.8, decay .25): it notices (turns to look),
    searches (goes where it last saw them), then fights with the police's and the gangs' fighter brain, round the
    counter and through the doorways by a flow field. Seeing the player while alert, a guard raises **the alarm**: every
    guard alerted where the player is, and the crime `bankAlarm` (60 heat: 2 stars) filed at the city's door: the
    police are waiting outside. A camera that sees what a guard would mind fills its own mind (rise 2.4) and raises
    the alarm by itself; a guard killed raises it too.
  - **Noise:** a sprint close by (60 u) turns a guard to look; **a shot** (heard to 280 u, half as far through a wall)
    **sends every guard who hears it to where it came from**, to look round there for 2.5 s (where it can't walk, a look
    that way). `Suspicion.hear` alone caps at searching and decays below it within a fraction of a second: the guards
    had turned and gone back to their rounds.
  - **A takedown** is offered from behind (within 1.1 rad of the guard's back) and close (20 u) on a guard that isn't
    hunting the player; the attack button does it instead of a swing (the prompt says so). The engine's paired action
    holds the guard (`Ped.held`), then it is down for good. Quiet: no alarm, unless another guard or a camera sees it.
  - **Cut-aways indoors:** ISO's is a dollhouse's (every wall on the camera's side within 16 cells of the player drops
    to its stub: an interior's wall cells are each their own lot, and the city's rule had dropped single cells round the
    player's box); MODE 7 drops every wall nearer than the focus; TOP-DOWN needs none. Furniture lower than a body
    (`cut: false`) stays.
  - **A ped's wait at a crossing's curb counts at the spot where it stands** (D19's 20 s give-up, amended), whatever
    its state, until it has moved 4 u away: a ped that fled to a curb and calmed down there had started its wait again
    from nothing (the day soak's new route: 38.5 s behind a lorry stopped on the zebra).
  - **8.5's see-through verdict has a fixture:** `#proving/occluder`, a tall block between MODE 7's camera and a
    magenta marker; its self-test (in the e2e suite) counts the marker's pixels: none behind the block, all of it
    stepped out.
  - **The gate's figures are read against M2's own build**, measured in the same rounds as the build being judged (this
    machine is slower than the gate's, by a different factor in each view, and its own speed drifts by up to 8% from one
    run to the next): a build's median over M2's in that round, times M2's median on the gate's machine (ISO 9.65 ms,
    TOP-DOWN 8.4, MODE 7 15.2). M5's and M6's "scaled to the gate's machine" figures had used M4's ratio for every view
    and read low; PROGRESS.md corrects them.
  - **The draw levers M7 landed** (each measured against a fresh baseline beside it, then interleaved with the build
    before): the depth views' light pass at a quarter size; a kept image only for a shape small on screen (parked cars
    near MODE 7's lens had kept images hundreds of pixels a side, redrawn every few frames: 3.9 million pixels a frame);
    ISO's sky backdrop drawn only where the map's edge is in sight; a moving car's image kept in ISO (its look the same
    wherever it is) while its heading (2 degree steps), lean, steering and lights hold; **ISO's floor chunks projected
    once per view and copied** (the turned blit was the floor's whole cost, about 5 ms a frame here; the copies match
    the blits pixel for pixel, but for a 2% alpha fringe at the map's edge and a few texel-edge samples at zoom .65); a
    crowd body more than 160 u (|dx| + |dy|) from the player redrawn every 6 frames instead of 4; a deck cell a few pixels
    across drawn plainly.
  - **What they reach, and what M13 carries** (PLAN.md 16's polish pass; the gate stands): TOP-DOWN 9.9 ms against its
    12.7, inside. ISO about 11.4 against 10.4 (over by about a tenth: 10.9 and 11.8 in two rounds). MODE 7 about 18
    against 12.7: M2's own MODE 7 was already over its gate (14.4-16.0, the crowd lever then to come), and since then the
    city has filled with real traffic, crowds, police, gangs and the elevated decks; against M2's own build it has grown
    as much as ISO has (1.18 times each). A view switch's dissolve is 0.35 s and
    never moves the simulation, but at the gate (the tour at 300 u/s in the rain) the first frame into a view, and in ISO
    the frame the walls' bake-in times out, run past 33 ms on the gate's machine (the caches filling: TOP-DOWN's face
    textures, ISO's walls). M13's levers: MODE 7's floor as one raster (a row of pixels per screen row, read from the
    chunks' pixels, not 420 drawImage calls), deck cells merged into runs, far bodies and cars as simple shapes, the
    spans' textures to a nearer distance, the sky band kept between frames; ISO's roofs merged into one image a building
    (D10's lever); each view's caches warmed before a switch needs them, and the walls' bake-in finished under its
    budget rather than all at once. M7's own Accept ("medians within budget in all views") passes for TOP-DOWN and moves
    to M13 for ISO and MODE 7.
- **Answered:** no. **Landed in:** M7.

## D21 · 2026-10-19 · M8's career: ops that clean up after themselves, a bot that plays from the hints, a pad pass, interim cards
- **Principle:** PLAN.md 8.15, 8.16, 9.4, 9.5 and M8's Accept; the staged contract frozen in M1 kept whole (stages of
  a setup and a generator run), everything added to it optional.
- **Calls:**
  - **An op is `{ step, start, end, nav }`**: `start` when the run yields it, `step` each simulation step until it
    returns `{ value }`, `end` when it finishes or the stage stops under it, `nav` where it wants the player (the
    GPS line's and the bot's goal). Markers made, and the objective set, while an op starts are its own and go with
    it: a delivery's ring and its line never outlive it. The m API grew the verbs content needed (`reach`, `enter`,
    `evade`, `kill` with a count, `collect`, `photo` of a ped or a point, `sequence`, `remove`, `curb` and `lane`
    spots, `as`, `interior` and `outside`, `on`, `fire` and `heat`, `allowWanted`, `crewPed`, `stash` and `garaged`,
    `view`), all listed in docs/CONTENT-GUIDE.md. The mission and activity shapes gained optional fields (`plays`,
    `allowSwitch`, `unlock`; an activity's `kind`, `brief`, `rewardsFor`, `where`); the BUS's `photo` gained the
    Snap's `dir` (a photo of a point needs it), and four events (`purchase`, `property`, `holdup`, `cab`).
  - **One slot for a mission or an activity**; the random events run in a second runtime (the BUS scope `event`) only
    while the first is idle and the player is outdoors, and a job starting quits one. Tokens, stunt jumps and hold-ups
    are passive frameworks, on in free roam (the stunts always).
  - **A retry starts the stage from its setup** with what the stage spawned released first, and the player put out of
    a mission car that goes too (a retried delivery had left its wreck across the lane, and the bot behind it).
    Content code that throws fails the job with the reason `error`, logged and kept in `R.errors`, instead of stopping
    the scene.
  - **The bot** (`ai/missionbot.js`) plays any objective from its hint's kind and data, through the AutoPlayer's
    moves, which M8 widens: into one given vehicle (its door, another door when one is blocked; a door walked to before
    △, so the scene's own straight walk is a step), a stop seated at the goal, an off-road last stretch at a crawl,
    straight walks where the way is open (a palm's trunk or a post in the way counted), a sidestep and then another
    start node when a walk is stuck or no nearer its waypoint, a goal's height (a deck's lanes). It drives as a player
    does: through the lights and stop signs, first into a junction's box (the driver brain's siren mode, with no siren
    sounding), round a queue that has not moved for a few seconds mid-lane (the brain's `squeeze`; never at a
    junction's line, where a pass overshoots the turn), into a box that stays shut past that, off a jammed exit when
    the other way costs little more (a route that keeps off the lane past it; a lorry's U-turn at the map's edge is
    worse than waiting), off the road toward a point farther along its route when a jam still holds it, back onto
    the nearest lane when lost far from its goal, and out of a car stuck for good (not taken again); carefully when a
    delivery's health counts. It never takes a police car, an ambulance or a fire engine on its own. On the way
    somewhere it loses any stars first, unless a timer runs or the stage allows them; it fights with its best loaded
    gun, from farther off and in longer bursts than a gang's grunt, backing off as it fires from one come close; it rams (backing off for another run when pressed
    against the target at a crawl), tows (lined up on the car's axis past whichever end has room, backed straight onto
    it), shoots from a passenger seat, sprays the Pumper's cannon, photographs, and sneaks a stealth path (an outdoor
    guard that has seen it is fought: outdoors there is no unease to wait out). A retry starts it afresh, and it
    retries a failed stage up to TUNE.botRetries (2) times. `m.curb` turns down only the spots a stopped vehicle
    stands in (traffic going by is no matter: the old rule had sent a stage's car 440 u off).
  - **What the slice's content needed of MOTOR**, found by a gym of one fixture mission per hint kind before the
    fan-out: a swing now meets vehicles and props too (the nearest side of each box in reach and in the arc; a car
    dented is `vandalism`), since G1's bat had no way to dent a Saints car; a stage's kit can be the mission's alone
    (`loadout({ only: true })`, the player's own weapons back when it ends); a `kill` counts a vehicle on fire as done
    (its wreck is coming, and its blast kills whoever stands at it: the bot backs away); a point can carry a height
    (`[x, y, z]`, the Loop's deck: `reach` and `race` count it, `m.lane` snaps to it, the bot routes up there); and
    `m.save` reads the save (QUIET's respect terms).
  - **Two MOTOR bugs the gym turned up:** a goal behind the car on the lane it is on was a one-lane route the brain
    took for arrived (the GPS now routes round the block back onto it, and the brain skips a goal behind it: a tow
    hooked facing away from its drop-off had driven off-road at it); and a roadblock with no room ahead (traffic where
    its two cars go) waited the whole 18 s before the next try (now 3 s; a spike strip the same).
  - **What the workers found in MOTOR** (each verified, fixed, and covered by a test; the workers worked round them in
    content meanwhile): the player's shots left from the posed hand, and the engine starts a Humanoid's clock at a
    random time (its idle sway), so the same game did not play the same twice: a PedRig now starts it at a phase from
    its ped's id; `m.place` threw on a vehicle (a body's speed is read from its axes); a fleeing car's next stop read
    lane fields that do not exist (NaN), and it drove off the roads and stopped for good; a fighter's line of fire saw
    the map's cells only, not the solids the shots stop at (pillars, containers, crates: it emptied its gun into
    one), and now samples the line as a bullet does; the engine's sight reads a target's `crouch`, which a Ped never
    had (crouching now shows a body lower and less, outdoors and in the bank); one press of the Snap filed a
    `shooting` crime (the street panicked, the police came); a stage's wanted cap or floor outlived its job. And what
    the Rats' chain needed: an explosive prop (`explosive` on `m.spawn.prop`: Combat's `makeExplosive`, its fuse in
    fire, gone with the job), a gang on the player's side for a job (`m.ally`: strays on its members rally no one and
    cost no respect, and none go for the player on sight), and `m.alerted(tag)` for a stealth stage's fail.
  - **What the merge found after them** (the same chains run again on the fixed MOTOR, each death traced): a body
    nearer than the posed gun's muzzle (18 u out) took no shot at all, the bullet starting past it (now a point-blank
    hit); a reload only ran in a step the trigger was stepped, so a beating every second held it off for good (its
    clock now runs every step); a bat's floor-swing every second kept a player down for good (TUNE.upGrace: just up,
    a swing hurts but doesn't floor again); and a burning body lit the cell under it, which lit it again, so it burned
    till it died, running or seated (a body already alight, just out, or in a car isn't lit by the fire under it).
    The bot learned what those deaths asked of a player: it shoots the nearest target in the open first (a fighter
    in cover can wait); it runs from any car on fire, the one it just left too; on foot it never steps into fire
    (round it, else it waits for it to burn down; standing in it, out by a way it can walk); a ram that only shoves
    its target along is backed off for a harder run, and rams that do no harm for 20 s it finishes on foot (with
    fewer than two stars); a job's own car (a delivery's) is never given up in a jam, and its stars are lost in that
    car, not another; losing the stars it drives into Spray & Pray once out of sight (the career tells it where, and
    that the fee is in hand); and a turn it keeps failing (a long truck at a corner's post) is kept off its next route.
  - **FAN-OUT A2 runs eight workers, not six.** PLAN.md M8 names one per gang chain, one for P0, one for the heist and
    one for the jobs and activities. The heist's finale (LOUD and QUIET, the switching, the MODE 7 getaway, the
    credits) weighs as much as its three setups together, and the side content splits cleanly into the activities
    with levels (jobs, races, MAYHEM) and the placed things (tokens, stunt jumps, random events): each half has its own
    worker, each owning disjoint new files, two at a time (the machine's cores less two). S1 was written first, by
    hand, as the reference the workers copy.
  - **The scripted human-style pass is the same bot through a gamepad**: its wishes are pressed on a pad by the pad
    pilot (`ai/padpilot.js`) each step, and the game reads the pad through the bindings and the HumanController (the
    camera-relative sticks, the dead zone, presses and releases; weapons stepped with the d-pad, never picked from the
    inventory). Whatever passes that way a player with a DualSense could do. `node tools/bot.mjs --pad`.
  - **The bot campaign** (`tools/bot-campaign.mjs`, in test:full; PLAN.md 15.4): a new game from the title's NEW GAME,
    played to 100% by the mission bot. Between one thing and the next it travels by the dev teleport, on foot to the
    sidewalk nearest where it is going (PLAN.md 8.20 allows the campaign that, never the attract mode); the rest it
    does as a player would, through the scene's own seams: a giver's marker walked into (the bot accepts the JOB
    card), a job from the phone in its vehicle (taken where the fleet parks it: the precinct's cruisers, the depot's
    Pumper, a moped at the Gas'n'Sip), a race's start driven into in the fastest car near it, a MAYHEM's start walked
    into, a token walked and climbed onto (a jump up each ledge of its way), a stunt driven at flat out from its
    approach, a property's BUY prompt pressed and its confirm card accepted. Stars left over from a job are lost first
    (the bot's own evade, now public for free roam). A property short of cash waits for the pay of what comes after
    it, or of a job played again at its top level; anything that fails is tried again after the rest, three times in
    all. The career's `giverOf(m)` says where a mission's giver stands.
  - **The cards are M8's interim 10-foot screens** (≤ 6 items a page with a page count, ✕ confirms, ○ backs out, a
    focus frame that pulses, a legend in the player's glyphs): the JOB card at a giver, JOB BLOWN, JOB DONE, a choice,
    the shops, a confirm above $5,000, the phone (jobs in a job's vehicle, Lowtown Cabs, contacts, completion). M9
    rebuilds them with the UI kit. While a card is up, Esc and Options back out of it instead of pausing.
  - **Givers:** a mission is offered at its giver's point (a gang's payphone, a character's hangout, the planning
    board) once its `requires` (and `unlock`) hold; `giver.intro` starts with a new game. The title's ✕ continues the
    latest save, or starts a new game.
  - **The economy** keeps every price as a `Prices` knob, a weapon on Lead Farm's shelves once its mission is done (the
    M3 placeholders `m3`... now name the missions), the Kwik-Lux chain as three stores of one shop with a till each,
    Boom Box and Spray & Pray as drive-in shops; a property is bought once and pays into a till at every midnight (the
    clock's day turning) up to its cap, collected by walking up to it. Completion's seven categories weigh 420, 120,
    60, 90, 100, 100 and 110 tenths of a percent (missions, jobs at level 3, races, MAYHEMs, stunts, tokens,
    properties): exactly 100 with everything done.
  - **Saves:** △ SAVE at the safehouse writes slot 1, and the autosave follows each mission and job passed; during a
    mission only a step that asks for it (a `goto` hint with `interact`) offers a door's prompt (the prologue's save).
    A stashed vehicle is kept in the save's garage and stands where it was left after a load.
  - **Hold-ups:** a Kwik-Lux's clerk stands at the counter (its door); a gun held on them for TUNE.holdupTime empties
    the till at the counter and files a `holdup` (60 heat: two stars, the store's silent alarm); that store is shut to
    hold-ups for a game day.
  - **FAN-OUT A2 paused at the weekly usage limit** (part 2b). Three of the eight workers' results are merged: `rats`
    (part 2a), then `heist-finale` and `gnomes` as written (each of their four missions passes through the bot on
    seeds 1-3 and through the pad on part 2a's MOTOR). The workflow was stopped with `heist-setups` and `jobs` mid-way:
    their files are kept as work in progress in `docs/handoff/m8-a2/wip/`, outside the build, with their last runs in
    that folder's README. `saints`, `prologue` and `extras` never started. The H4 and Gnomes workers' MOTOR requests
    were each checked against the code. The 18 real gaps are prepared as one patch (`docs/handoff/m8-a2/motor-patch.py`)
    but not applied, because a MOTOR change moves every bot run, and validating it (all merged content again, both
    ways) would not fit before the limit. Four are left for a call: H13 (MODE 7's heading), G5 (fighting back a
    passer-by), G7 (three stars) and G9 (a pier's walls, which changes the harbour's map). Nothing is cut: the next
    session finishes M8 from `docs/HANDOFF.md`.

## D22 · 2026-10-21 · M8's close: the backlog validated, the four open requests settled, the rest of A2
- **Principle:** PLAN.md 8.15 (every mission through the bot on seeds 1-3) and M8's Accept (and through a pad); D21's
  rule that a MOTOR change re-runs every merged mission both ways; a worker's request is fixed in MOTOR with a test.
- **Calls:**
  - **The prepared patch applied** (`docs/handoff/m8-a2/motor-patch.py`: H2-H12, G1-G4, G6, G8, G10, G11) and checked
    as D21 said: `npm test`, then every merged mission through the bot on seeds 1-3 and through the pad, and the bot
    gym. Each fix has its test (`tests/sim/mission-motor.test.mjs`). The content's workarounds moved onto the new
    pieces: G1's passer-by (`m.shoo`) and its clock (`m.countdown`), G2's night (`m.hour`) and its rider (the runtime's
    own now), G3's drums (`m.blast`) and its truce (`m.truce('rats')`), H4's cameras (`loopCameras`) and its troopers
    (riding in their seats); with the heat dropped before the cap lifts (G8) a stage clears its stars in one call.
  - **H13, MODE 7's heading from a mission: done.** `m.view('side7', { heading })` holds the rail looking that way
    (Auto-rail and the player's quarter turns held off) till the next `m.view` or the job's end (`Stage.pointRail`).
    H4's standoff, Viv's window and the start of Gus's tow are now MODE 7 looking back east along the deck, the van
    and the roadblock in view (PLAN.md 9.4's set piece is MODE 7 throughout; the worker had put Viv's part in ISO).
  - **What H13 turned up: the pad pilot aimed off in MODE 7.** It turned a world direction into a stick with
    `screenVec`, whose depth is squashed (the lock-on's cone on screen), while the HumanController reads a stick back
    with `screenDirToGround`, which isn't: a target a little off the rail's axis was aimed at far off it. Views now
    give `groundDirToScreen`, the exact inverse (a unit test round-trips it in every view and on every rail). Nothing
    had aimed through the pad in MODE 7 before.
  - **And a pressed trigger read as a full one.** The bindings took a pad button's value as `max(value, pressed ? 1 :
    0)`; browsers call an analog trigger pressed from about an eighth of its travel (Chromium's 30/255), so on a real
    DualSense R2 would have been on or off (PLAN.md 8.1's analog throttle), and through the pad pilot a throttle over a
    half was a full one (the bot gym's follow lost its mark that way). Now a trigger's travel is its value; a press
    that reports none is a full one.
  - **A calm driver's patience with people about a crossing** (`TUNE.pedPatience`, 5 s by a calm driver's patience;
    the bot's own styles sooner): a crowd round a body at a corner kept crossing in front of a calm driver through
    every green, and held a mission's car (the bot gym's followed Saint) and the bot behind it for a minute and more.
    Out of patience, a driver gives up a crossing's wide berth (14 u) and keeps only a body's width (5 u): it edges
    past the people about the zebra, and still stops for one in its way. Every merged mission ran again on it, both
    ways, and the gym.
  - **A fighter stuck on its way steps aside** (`ai/fighter.js`): stuck, it routed by the sidewalks from the node
    nearest it, and when that node lay past a parked car it walked into the same car again every 0.8 s, for good (the
    bot gym's kill through the pad stood 190 s against a Brute; gang and police fighters use the same walk). Stuck a
    second time, it now takes a step to one side, then the other the time after (the AutoPlayer's remedy).
  - **What those two fixes moved:** with the city's fighters no longer stuck behind parked cars, two runs that had
    passed failed on seed 3, and each showed a gap rather than bad luck. R3: the city's own Saints, hostile, now
    reached the container yard's fight and shredded the bot (a third of its damage); the job's Saints are Fender's
    crew and no more, so R3 holds a truce with the city's Saints (`m.truce('saints')`), and a job may now hold several
    gangs out of its fight (the gangs' `allies` is a set). H4: the bot gave up the Hookline when it hadn't got nearer
    a Strongbox looping the bank's block for 45 s, and the stage fails when Gus leaves it; a `kill` hint can now name
    the vehicle the job is done from (`vehicle`: boarded first, held through any jam, never left on foot), and H4's ram
    names it.
  - **A police car left in the lane by its crew was never parked to the traffic** (`police.js` `_crewOut`; the
    emergency services' own already was): it kept the cause it last stopped for, so every driver behind took it for a
    queue and waited, and with the junctions round it the bank's block locked solid for minutes (H4's Strongbox, on its
    round, and the Hookline after it, seed 2). Its brain is parked now while the crew is out, and the traffic goes
    round it; and the bot's ram, held at a crawl short of its target behind a queue, backs off and slants past it.
  - **G5, fighting back a passer-by: left in content.** The bot is a player's proxy that keeps out of trouble: a
    civilian who swings back is sent running (`m.shoo`); it never starts a brawl with the street (the heat it earns
    would be the content's problem). CONTENT-GUIDE.md says so.
  - **G7, three stars: content never asks the bot to shake them.** The Eye sees 520 u except under the decks and the
    roadblocks sit on the routes: a player hides under the Loop and resprays (M6's tests prove both), but the bot's
    evade can't plan that. A stage the bot must get through stays below three stars, or drives its three through to
    a point where the story drops them (G2's diner). CONTENT-GUIDE.md says so; the workers' brief too.
  - **G9, a pier's buildings: done.** A pier's (or quay's) planks are ground a building lot can stand on
    (`world/builder.js`): the Harbor Rats' Boathouse and the Lighthouse stand on their piers, walls and roofs (they
    were bare planks with a sign). The Boathouse sits two cells back from its pier's landward end, so G3's fuel drums
    stand on open planks by the footbridge; its dressing moved off the building. R1-R3 and G3 re-run with the rest.
  - **J1, a checkpoint's height: done** (the jobs worker's trial): a racer's or a route's checkpoint with a height
    counts only up there (`within`), as the player's own already did.
  - **For the rest of A2, four small pieces of m** so content never reaches into the world (the WIP had used `m.W`):
    `m.fund` and `m.pay(n, why)` (H2's bribe), `m.eta(at)` (a job's fair clock by road), `m.byId(id)` (a BUS event's
    body or vehicle: MAYHEM's count); and a mission driver chases a tagged actor as well as the player (`drive: {
    chase: tag }`: S2's ambush on Fender's car).
  - **Part 3b, the heist setups merged (H1-H3)** with the heist-setups worker's seven requests (H14-H20 in
    `docs/handoff/m8-a2/motor-requests.md`), each settled in MOTOR with its test:
    - **The bot never holds the brake on a car rolling back** (H14, H15): `body.js` reads a brake held at u < -.5, or
      at a stop for .2 s, as reverse drive, so the bot's idle stop (a line said, no objective) ran H3's tow truck 200 u
      backwards down a one-way street, and an AutoPlayer at its stop backed off its drop. Now the throttle stops one
      rolling back and a stopped one sits on its handbrake. **A hooked tow is the job's own** (H16): held through a
      jam, never abandoned, and the end to hook is chosen by the parked cars round it, not the traffic going by.
    - **A running interior has a read interface** (H17): `m.inside.run.watch()`, a copy (each guard's round corner,
      cell, facing, mind and sight; each camera's sweep phase and mind; the alarm, the loop, the pass). H2's radio
      man times every leg from it and H4 counts the guards still up from it; nothing in content reads the run's
      insides any more.
    - **A staff pass** (H19): `m.inside.run.pass(on)`: nobody minds the player past the counter, though a gun out,
      a wanted face or the alarm still count. PLAN.md 9.4's H2 is "stealth past guards and cameras to photograph the
      plans, or bribe the janitor": the worker's bribe only looped the CCTV and left the guards to slip, which made it
      the stealth way with $500 less. With the pass, the bribe is the janitor's mop: in, through and out with no
      takedown and no waiting (silver by design: the $500 is the bonus lost), 62-64 s on seeds 1-3 against the quiet
      way's 130-137 s gold.
    - **A leash** (H18): `leash` (u) on `m.spawn.ped` for an enemy or a guard: past it from where it was put, it gives
      up and walks back, and only a fresh hurt turns it on the way (H1's showroom bouncers chased Dex 2,000 u; H1
      keeps its `m.remove` once the star is lost, which the bot runs prove).
    - **The stealth bot backs off when seen** (H20): it stood still whenever any guard indoors was uneasy, even in
      that guard's sight, so the suspicion climbed to the alarm. Seen by one that wonders, it now backs off the way it
      came; unseen, it waits at cover as before.
    - **H4 adopts H1's garaged Zephyr** (`m.adopt`): played after H1 the getaway car is the job's own and stays put.
      The worker also found H4's ram stage failing after another mission in the same game (Gus's Hookline never
      catching the Strongbox in the traffic an earlier job leaves): left for the bot campaign (M8.4), which plays the
      missions in sequence.
    - Every merged mission ran again on all of it: 33 runs on seeds 1-3, 11 through the pad, the gym 13/13 both
      ways, and H2's bribe branch on seeds 1-3.
  - **Part 3c, the rest of A2 merged**: the jobs worker's six activities (the Moto Courier, Vigilante and
    Firefighter jobs at three levels, the Loop Sprint and Harbor Hustle races, three MAYHEMs), the extras worker's
    25 Moto Tokens, five stunt jumps and four random events (with `tests/sim/side-content.test.mjs`), the saints
    worker's S2 and S3, and the prologue P0. Their 34 requests (J2-J16, E1-E6, S1-S6, P1-P6 in
    `docs/handoff/m8-a2/motor-requests.md`) were each checked against the code; the real gaps are in MOTOR with tests
    in `tests/sim/mission-motor.test.mjs` and `tests/sim/city-life.test.mjs`, the rest settled there with the reason:
    - **Mission drivers** (J5, J6, E4, S1): a point with no height is the ground's, from up on a deck too (the guess
      from the driver's own height routed Loop Sprint's ground checkpoints along the deck); a route's or a race's point
      off the lanes counts once the driver has stopped as near as the lanes go (it sat at its route's end for good);
      `drive: { siren: true }`; and the crew `m.spawn.vehicle` seats rides in its seats (the bodies stayed where the
      car was made, so shots at it never found them).
    - **Small m** (J7, J8, J9, E5, P3): `m.place(p, { in, seat })` moves a ped over to another seat of its car;
      `m.fire(at, r, fuel, { vigor, spread: false })`; `m.kill(tag, { vehicle })` keeps the vehicle in its hint;
      `m.spawn.ped(..., { aimable: false })` (the lock-on passes a victim over); `m.curb(at, { within })`.
    - **Stunt ramps are terrain** (E1): a landmark may carry decks, and kind `ramp` gets no lanes and nothing piled on
      it: the Container Stack's kicker and the half-built car park make two of the five jumps possible at all.
    - **The bot** (S3, P6, P2): a drive-by only at a target with a clear line (its own car no blocker); one press of
      △ each beat at a prompt (the chapel's SAVE wrote the slot 165 times in one stand); and headless runs keep their
      saves in memory, so the career's SAVE and autosave work as a player's. J10's held vehicle pick was tried and
      dropped: it sent Boom Gangs' rockets at far cars they never reached (seed 3 failed where the nearest-each-step
      pick passes gold).
    - **A gridlock breaker in traffic** (P4): a ring of stopped drivers, each waiting on the next with no room to back
      off (two nose to nose at the Loop's north-east corner held S1 seed 2's bot on the ramp for 570 s; Gnome Row x
      Loop Avenue gridlocked for minutes in the prologue worker's runs), breaks after `TUNE.gridlock` (4 s): the
      one with the lowest id creeps through a moment.
    - **Free roam's offers** (career.js): an activity's start asks only once the car in it is slow (driving past the
      Neon Mile Kwik-Lux opened Loop Sprint's card, which held the AutoPlayer's input and stopped the car among a
      gang war's dead); and a marker the player stands in when free roam begins (the prologue's giver at the chapel)
      asks only after they have left it.
    - **H4 after the stunt ramps**: the ramps change the city enough that a police car the bank's alarm brought was
      parked in the getaway lane on seeds 2 and 3; H4's getaway now moves those to the curb as it already moved the
      morning's wrecks (with the gridlock breaker, all three seeds pass).
    - **Firefighter's calls**: on L3 seed 1's pad run a Rats turf war broke out by the Neon Mile Kwik-Lux; their
      shotgun pellets set the call's car off (it is made at 30% health, smoking), and the blast chained through a
      parked Saint into Engine 9. While a call runs its cars now take no hurt (only its clock sets them off), and
      are cars like any other once it is out.
    - Every merged mission, activity level and event ran again on all of it: 96 of 96 runs on seeds 1-3 (26 ids,
      each activity at every level), 32 of 32 through the pad on seed 1 (Firefighter's L3 after the fix above;
      all twelve of its runs again, both ways), and the bot gym 13 of 13 both ways.
- **Answered:** no. **Landed in:** M8.

## D23 · 2026-10-21 · M9's 10-foot UI: our own layer and our own pause, cards on the kit, settings that reach play
- **Principle:** PLAN.md 8.18's rules (canvas UI primary; the UI layer at an integer scale by HUD size; six items a
  page; ✕/○/L1-R1/△/□/Options; 5% safe area; pad, keyboard and mouse; a sound on each move) and 7.3 (a deterministic,
  replayable simulation); the engine's public API only.
- **Calls:**
  - **The HUD and every menu draw on MOTOR's UI layer** (`#ui` over the game's canvas, `src/motor/ui/layer.js`): its
    scale is the game's S (Standard), S + 1 (Large) or S + 2 (Huge), never so big that 320 x 180 UI pixels no longer
    fit; text only in the 5 x 7 font at scale 1 or more. The HUD's labels had used the engine's 3 x 5 `tiny` font: all
    of them moved to the 5 x 7 one, and the HUD to the safe area (the radar a sixth of the screen's height, the
    ability's name left off where the foot's prompt needs the room, the vehicle's panel at the bottom right, the
    objective and the subtitles between them). Every frame records what it drew (text with its scale, prompts with any
    unresolved glyph token, the focus, each list's rows, panels, tabs) for `tools/ui-audit.mjs`.
  - **Our own pause, read in the step.** The pause button (Options, Esc, P) and the map button (the touchpad, M, Tab)
    are a step's input like any other: the pause screen opens in the step, and while a screen that pauses is open the
    scene's update doesn't run (the engine's timers and particles aside, which no simulation reads: the hash stands
    still, a test says so). The engine pauses by itself only for what it alone sees (the page hidden, the window left,
    a controller unplugged): the play scene's `pausable` is false while its own pause key is down or a screen is open,
    and the UI frame, the one hook that runs while the engine holds, hands its pause to ours (`uiFrame`). The engine's
    PAUSED overlay never shows, and the music ducks under our pause.
  - **The screen stack** draws the top screen alone over the game (a question draws over the screen it asks about);
    ○ goes back one; Options closes down to a sticky screen (the title's menu stays; a card answers it as ○).
  - **The career's cards keep their model** (`career.card`: id, items, act; the bot and `tools/bot-campaign.mjs`
    answer it) and are shown as screens of the kit (`cardScreen`). A purchase's question puts NO first (the safe answer
    under the thumb): the campaign tool picks BUY by its label. JOB DONE's medal and cash are big.
  - **The phone** is CONTACTS (each job's giver, a waypoint on a press, and Lowtown Cabs), TEXTS (a line from each giver
    with a job on offer), JOBS (each vehicle job, and the one the vehicle you sit in can start: also first on the
    phone itself), SNAP (photo mode: M12) and SETTINGS; big rows with an icon, one column, at the bottom right; back
    from an app returns to its row.
  - **Settings:** the engine's store with MOTOR's added (`ui/settings.js`), in five tabs. PLAN's controller
    *sensitivity* is the stick's dead zone (the twin-stick aim is a direction: there is no speed to scale); the button
    symbols are Auto, PlayStation, Xbox, Nintendo or Keyboard; *Sharp MODE 7* gives the game's buffer the screen's own
    resolution while MODE 7 is the view (the stress test's `depthResolution`: `screen.setOptions`), with the overlays'
    pixels drawn at the game's size and the UI layer keeping the game's scale; colourblind markers move the markers'
    hues onto the Okabe-Ito palette (the shapes and the turf's patterns say it as well). **Difficulty** (the damage the
    crew takes: 0.7, 1, 1.35) and **aim assist** (off, low, standard) are simulation inputs the player chooses: a
    session replays with the settings it was played with, and the bot and the tests always play the defaults.
    ACCESS: sprint and aim toggled latch on a press; crouch is a toggle by default (as it was) and can be held; the
    wheels toggled open on a press and pick on the next.
  - **Rebinding** is per context (on foot, in a vehicle, photo mode), paged by group (MOVING, DOING, FIGHTING, CAMERA
    AND MENUS), the device in use's buttons: ✕ waits for the next press (Options or Esc cancels), a button another
    action of the context holds is refused and said; the menus' keys, chords, held modifiers and release taps stay
    fixed. The capture ignores its first step: the engine's raw presses arrive a step after the bindings see them, and
    the ✕ that began it had bound itself.
  - **Keys PLAN left open:** △ (more) is R and □ (filter) is F on the keyboard; a right click goes back with the mouse;
    the map zooms on L2/R2, - and = and the wheel.
  - **The map** is the radar's own picture of the district, panned, zoomed, filtered by kind, with a legend and a
    waypoint; in a vehicle the radar draws the GPS line to the waypoint, or to the running job's marker.
  - **Onboarding:** a hint the first time each verb becomes possible (`ui/onboarding.js`, the verbs in
    `src/game/ui/tips.js`), once ever (kept in the settings as `tipsSeen`), never for the bot.
- **Why:** the engine's HTML menus are not TV-scaled (PLAN 8.18, rule 1); a pause handled in a draw would leave a
  headless replay stuck paused; the cards' model is what the bot plays.
- **Answered:** no. **Landed in:** M9.

## D24 · 2026-10-21 · M10's sound: MOTOR's own sequencer on the engine's buses, radio timelines on the play clock
- **Principle:** PLAN.md 8.17 (the engine's `music()` not reused for the radio; its note syntax kept; everything through
  the engine's buses); 7.3 (sound is presentation: no simulation reads it); section 12 (patch only to reach private
  state).
- **Calls:**
  - **GTM-PATCH 5:** `audio.bus('sfx' | 'music' | 'master')`, the gain nodes the engine's own sounds and music play
    through, so MOTOR's voices follow the master volume, the effects and music levels, mute and the ducking.
  - **The sequencer** (`audio/sequencer.js`) schedules ahead on any context (the realtime one in play, an offline one
    in the tests), many sequences at once, each on its own timeline (a song started at t0 is heard (now - t0) in), with
    its own seeded noise and a voice cap that drops notes rather than grow the graph.
  - **The composer** (`audio/composer.js`) makes songs in the engine's note syntax from a genre's template and a seed:
    synth-punk (CRASH FM), boom-bap chip beats (WHEELZ), synthwave (NEON DRIVE), a talk bed (LOWDOWN TALK), and two
    score cues (chase, tension). The same seed makes the same song.
  - **The radio** (`audio/radio.js`): each station a timeline (song, the DJ's line, song, an ad, ... the jingle;
    LOWDOWN TALK's six call-ins and three ads over its bed), built from its spec and the game's seed. Its clock is the
    save's play time, so tuning in finds a station where it has got to, and a loaded game picks the radio up where it
    was. The DJs', the ads' and the callers' words show as subtitles with the speaker's name (Settings, Audio: DJ
    chatter); the radio has its own volume, under the music level.
  - **A job's score:** `m.music('chase' | 'tension' | null)`; the radio ducks to 35% under it, and the job's end lets
    it go. Cued in R1's stakeout, R2's sneak, G2's evade, H4's sewer and its deck chase.
  - **AudioX** (`audio/audiox.js`): the four nearest engines (the player's own first; the pitch from the speed, a
    squeal by the tyres' slip), up to three sirens (two-tone for the police, a wail for the rest) with a Doppler shift,
    rain and wind by the weather, the crowd's murmur by the people near and the city's hum; panned and falling off with
    distance, on the effects bus.
  - **The SFX map** (`audio/sfxmap.js`): the BUS's events (explosions, crashes, hits, pickups, cash, stunts, a respray,
    a job passed or failed, WRECKED, NABBED, a star gained, a save) heard near the listener and quieter farther off;
    doors and takedowns the player's own only; footsteps by the surface; horns held, by class; each gang's payphone
    ringing near a job on offer. The guns and swings stay combat's; the menus' sounds, the screens'.
  - **The title's tune** is the engine's `music()` (the one thing PLAN leaves it), a composed synthwave loop.
  - **Headless there is no sound** (the director never starts), and nothing in the simulation reads any of it.
- **Answered:** no. **Landed in:** M10.

## D25 · 2026-10-21 · M11's show: reels the bot plays, a director with a watchdog, the play scene as its stage, taps that stay
- **Principle:** PLAN.md 8.20 (into and out of the attract mode, the AutoPlayer, the director, kiosk and mobile, its
  Accept), 9.11 (the five reels) and M11; D21 (the bot plays any objective from its hint); the simulation deterministic
  and the views presentation only.
- **Calls:**
  - **Reels are content staged as missions** (`defReel`, `src/game/reels/`): the MissionRuntime plays one as kind
    `reel` (it pays nothing, is never recorded, and says each stage as an `attractBeat`), the mission bot plays it from
    its hints, and each stage names its view (the camera plan) and a caption. "The AutoPlayer's full behaviours" are the
    mission bot's (which drives through the AutoPlayer): drive, carjack, shoot and throw, take down, evade, follow hints.
  - **The play scene is the demo's stage** (`PLAY.make(app, demo)`): each reel in a fresh world (`RNG.seed(attract seed
    + the reels so far)`, its own state objects, the city's layout the game's own), a blank save never written, and the
    career's demo mode: no offers, random events, hold-ups or cards, never a write. No pause, no phone; the views are
    the director's; the HUD's place-and-time line gives way to the logo's bug and DEMO badge; a job's objective, timer and
    checkpoints are not shown (the captions say what is happening). The rumble is off; the streams are handed back as
    a boot leaves them (`RNG.seed(app.seed)`) when the demo ends, so it never shapes a game.
  - **MOTOR's Director** (`ai/director.js`): the reels in an order its seed shuffles each time round (never the same
    one twice running), a card after two reels, then after three (the title card, HOW TO PLAY with a DualSense drawn
    and every button's job read from the bindings, LOWTOWN'S MOST WANTED from the save slots and the city's legends),
    and the watchdog: a cut when the camera's focus has not moved and no op has begun for TUNE.attractStall (6 s), a
    reel past its time, or one failed. It counts what the show has shown for the soak (reels run, ended and cut; the
    views; the bank; the most stars; explosions; switches made by the switch camera, not a mission's possess).
  - **Any input leaves within one step:** MOTOR's `wokeBy` reads GTM-PATCH(4)'s raw state (a key bound or not, a pad's
    button, stick or trigger, a pad newly connected, the mouse, a touch); the pads are counted at the demo's first step
    (the engine fills them in its tick, so a pad there at boot is no new connection).
  - **The kiosk** (`?kiosk=1`, or a coarse pointer and no fine one): a tap stays in the demo; the MENU button (top right,
    in the margin over the HUD) opens sound, volume, the view (the show's, or one throughout) and About; a tap anywhere
    else says BEST WITH A CONTROLLER at most every 30 s; a key or a controller opens the title. A finger's tap is a
    click on the UI layer, so every M9 menu answers taps. `createApp` turns the engine's touch stick off everywhere.
  - **The title's menus count as the title** for the idle timer, except while a rebind waits for its button (it gives
    up after 8 s of its own).
  - **Where the bot needed a hand, the reels say so in their scripting:** Hot Pursuit's three stars run down Motor
    Avenue ahead of the roadblock 3★ brings, then cut to Spray & Pray's apron, because the shop's door is out of a car's
    reach from Canal Street (the bot's evade could never respray there: carried to M13 as a map fix); Joyride climbs
    the north-west ramp because the Loop's west leg runs south; Turf War's Gus leads with his Molotov (a fighter with
    no gun now throws first), backs off the fire and fights alone (his spray found his own ally); Heist Tease starts
    Viv at the counter's gate as the lobby guard's round comes by; Switch! plays the vignettes (`m.switchTo(id, {
    vignette: true })`).
  - **Small MOTOR pieces for it:** `m.slowmo(k)` (a job's slow motion, undone at its end), `m.weather` held till the
    job ends (`Weather.set`/`release`: the m API's call had nothing to call), the `drive` hint (full throttle on a
    heading), a `switch` event's `camera`.
  - **The soak** (`tools/attract-soak.mjs`): 30 virtual minutes on seeds 1-3 headless and 5 drawn in Chromium, judged
    as PLAN.md 8.20 asks (errors, counts, heap, every reel, the views, the bank, three stars, an explosion, a switch);
    `tools/record-attract.mjs` captures the show to MP4 and GIF with ffmpeg.
- **Answered:** no. **Landed in:** M11.

## D26 · 2026-10-22 · M12's tools: a photo is the Snap's, the Proving Ground as districts, a recipe a test, District 2 behind the bridge
- **Principle:** PLAN.md 8.22 (photo mode), 8.23 (the Proving Ground, its zones and their self-tests; the dev tools),
  M12 (the handoff docs: a recipe per content type, each followed to the letter by a test; District 2 as content);
  section 4's "content is added, not architecture".
- **Calls:**
  - **A photo is the Snap's event** (`play/photo.js`): Create (or the phone's SNAP) freezes the simulation and hands the
    camera to a free rig tethered to the player (TUNE.photoReach), its three views and zoom; ✕ emits the same `photo`
    BUS event the Snap does (its subjects: what lies within TUNE.photoFrame of the picture's middle), so `m.photo`
    completes either way, and a browser also saves the drawn frame as a PNG. The legend is on the UI layer, never in
    the picture.
  - **The dev tools are MOTOR's screens** (`ui/dev.js`, `debug/overlays.js`, `?dev=1`, the backquote key): the tuning
    pages are every knob by its section, live; the overlays draw what the simulation thinks in any view through the
    stage's projector and change nothing; GO starts any mission at any stage, any activity at a level, any zone, and
    District 2.
  - **The Proving Ground is districts** (`src/game/districts/proving/`): the town (64 x 64: three avenues each way, nine
    signalled junctions, the three doors the play scene needs, its four corners as points of interest so the bot's
    evade has somewhere to run) for the zones that need a city's simulation, and the handling ground (96 x 64: the
    slalom and its kicker, the skidpad, six surface strips, the boat basin). Each zone is a `provingZones` entry; most
    are `labZone`s over the play scene in one of them, its knobs held where the zone wants them. A lab district's
    career offers nothing (the prologue's giver stands at any safehouse).
  - **New surfaces** for the strips: wet, oil and ice (SURFACE_GRIP), painted and gripped like the others.
  - **The mission bench is a kind of its own** (`defBench`: a reel's terms, never paid or recorded): one tiny job per
    objective, each starting at the safehouse door and taking its car away when it passes, in a town held to 14 cars.
    `m.collect`'s hint now moves to the nearest piece still about.
  - **The 10-foot audit is MOTOR's** (`ui/record.js` auditRecord): the UI zone opens every screen in every glyph set in
    Chromium and audits each drawn frame by the same rules as `tools/ui-audit.mjs`.
  - **The stress pad** asks for the knobs' tops (200 cars, a crowd of 300); the town's lanes hold about fifty cars,
    so its self-test wants 40 and the crowd 240 (Lowtown's own budgets are the perf suite's).
  - **A recipe is a fixture and a test** (`tests/recipes/<type>.test.mjs`, `.mjs` as every test here): the fixture is the
    one file the recipe describes, bundled in as if it were at the path the recipe names (`loadGame({ extra })`,
    `bundle({ extra })`: its imports resolved from there, nothing else edited), and the test proves it end to end in
    play (the fleet drives the new car, the bot passes the new mission and job, Threads sells the new outfit, the new
    district loads...). Fifteen types; they run in `npm test` (about a minute).
  - **Songs are content** (`def('songs')`: PLAN.md 8.17's note syntax, by hand): a station plays its composer's songs,
    then the ones written for it. **Outfits stay data on the characters** (a look pushed onto each protagonist's
    `outfits`, the same index for all three, and a shop item naming it): no `outfits` registry. **A prop may be
    painted** (`paint`: a barricade's barrels), and **a district may hang a sign on a wall** (`signs`: Lowtown's
    "BRIDGE CLOSED: GNOMES ON STRIKE" at Loop Avenue's west end, PLAN.md 9.1's hook for District 2, missing until now).
    Both are drawn only: the simulation is the same.
  - **District 2 is the block behind the closed bridge** (`src/game/districts/district2/`, 48 x 40): Loop Avenue carries
    on west from the bridge the Gnomes have barricaded, a block of the Brickyard's warehouses between four streets, the
    three doors; loaded only with `?dev=1` (`&district=district2`, or GO), free roam alone.
- **Answered:** no. **Landed in:** M12.

## D27 · 2026-10-22 · M8's last: a bot with manners, a gang's own job in peace, a campaign that travels as a player does
- **Principle:** PLAN.md 15.4 (a headless bot campaign reaches 100%), M8's Accept (every mission through the bot and by a
  scripted human-style pass), D21 (the bot plays from the hints, as a player would).
- **Calls (part 4c):**
  - **The AutoPlayer looks before its unstick moves** (`_footIn`): it never backs into someone behind it or swings into
    someone ahead (a cop by a cruiser parked at its scene stands in the lane beside it); held, it waits a while (6 s)
    and then plans afresh.
  - **At a star or more, stopped, with a cop on foot near its door, it pulls away at once** (`_copAt`): round whatever
    holds it, away from the cop (backing first only when the cop is ahead), as a player floors it before the hand is on
    the door (NABBED is a cop at the door of a car going under 4 for 1.5 s).
  - **Wedged** (`_wedged`): 5 s with nothing to wait for (no light, no queue, nobody within 30 ahead) and no more than a
    rock back and forth (10 u), at street level: off the road round it, as the progress check's second try does, but
    without its 30 s wait (the brain's own back-off needs room behind, and a long truck in a corner has none: H4's
    Hookline through the pad sat 50 s like that).
  - **A delivery that must arrive whole is driven with care** (`deliver`'s hint carries `health`): the evade style
    'careful', and the bot's fighter holds its fire while a bystander stands in its line (`careful`).
  - **A car nobody drives gives when shoved** (`shoved`: its handbrake off, its tyres' grip at 3%, the low-speed
    kinematic clamp off while it slides): the gridlock breaker's shove now moves a car parked broadside. **Never a
    job's car** (`owner: 'mission'`): H4's roadblock cruiser, shoved off its lane by the queue behind it, put the
    Hookline's hook-up point off the Loop's deck.
  - **A gang's own job comes with its truce** (`MissionRuntime.start`, a mission's `gang`): the gang whose job it is
    leaves the player be while it runs, however they stand (the campaign reaches the Saints' S1 after the Rats' and the
    Gnomes' chains have turned them hostile), lifted when it ends like any truce. A player working for a gang isn't
    shot at by it.
  - **`m.standDown(kind)`:** a job that is the city's service holds the city's own off (Firefighter: the player is the
    engine on call, and the city's own Pumper, sent to the same fires, jammed the street with the player's).
  - **The campaign travels as a player does** (`tools/bot-campaign.mjs`): a mission that runs past its cap is quit (it
    had run on into the next item); a race's start is driven to after a teleport there, in a car parked near it, else
    one waiting at a red light there (jacked), else one parked anywhere; a job's first-named vehicle comes before the
    rest (Vigilante's cruiser, not the SWAT truck); a stunt's run-up is lined up at a crawl, backed to its start and
    stopped there before the run (a car still turning as it floors it misses a three-cell kicker); a car the player
    can't reach (one parked up on the Loop, walked to from the street under it) is passed over for the next; and each
    failure says what hurt the player and their vehicle, by source.
- **Calls (part 4d),** from the next campaign:
  - **A truce holds for the ones already coming:** a hostile gang's car that sees the player drives on in a truce (its
    driver no longer gets out to fight), and a member already going for the player stands down when one starts. Before,
    the truce only stopped new fights, so S1's Saints, hostile by then, kept coming at the player doing their own job.
  - **The Moto Courier rides in a truce with all three gangs** (as the other jobs do with theirs): a parcel van's rider
    is nobody's business, and a level-3 route across hostile turf was a gunfight on a bike.
  - **The races start on their grid** (`m.clearTraffic(at, r)`: the city's traffic within r of a point taken off the
    road at once, never a unit on a call): the marshals clear the grid's stretch, the leader waits at its front, and the
    race's setup puts the player's car in its slot. The old way in (drive up into the empty slot) jammed: a racer parked
    in a live lane stopped the traffic behind it, and nobody, player or bot, could get by it into the slot.
  - **The AutoPlayer routes from where it is, whichever way it faces:** no route along the lane it faces (a one-way
    leading off it) is tried after a U-turn, then from the nearest lane either way. A car left with no route wandered
    the lanes: a short trip went round the city. A car it gives up on stays given up on while the trip lasts
    (`board()` had forgotten them: the mission bot, given up on one it could not reach, had come back to it after the
    next, round and round).
  - **Crossfire spares the player** (the `Fighter`'s `spare`): a gang's member whose gang isn't after the player (not
    hostile to them, or in a truce) holds its fire while the player or their car is anywhere its shots could go (by its
    line of fire, as wide as its gun's spread makes it and on past its target; a moving car where it will be in a
    moment), throws nothing that would land near them, and shoots at no car beside them (a car shot at may blow up).
    S1's cars had been shot to wrecks driving past fights that weren't the player's: a turf war between the Rats and
    the Saints, and a Saint fighting a friendly Gnome by the player's car. A hostile gang's crossfire still flies.
  - **A door the stage needs is kept clear** (`m.clearSpot(at, r)`: a car left standing on a spot, nobody in it and not
    the job's own, towed at once): H4's lobby and H2's front door clear the bank's door step as the stage starts and
    once a second while the player walks up. The campaign's H4 had stood 40 minutes at the bank: a car left on the door
    step kept Viv out of the door's reach, as it would have kept a player out.
  - **S2's fight can always end:** the last Rats are called off once 45 s have gone by with none of them within the
    booth window's reach (the convoy jammed, no lane behind it clear for the next Brute: the fight could never end, for a
    player too).
  - **The police nab on the player's level:** the arrest at a stopped car's door took a cop at the door's x and y,
    whatever the height, so a cop on the street under the Loop arrested a player stopped on the ramp above (S1's first
    bust in the validation); both arrests (at the door, and cuffed on foot) now want the cop within 12 of the player's
    level.
  - **Wanted, the bot waits for no cop:** the AutoPlayer's unstick moves (back off, swing out, off the road) never wait
    for a cop on foot in their way while the player is wanted, and with one within 45 of the car they wait for nobody:
    they had held the car still for a bystander, or for the cop himself, while the cop walked up to the door.
  - **A jam left behind is forgotten:** the AutoPlayer's stall count (three stalls and it gets out, at street level)
    starts again once the last stall is 300 behind. Drag Mass's race car had been left the moment it came down the
    ramp, the stalls up on the deck counted against it.
  - **A car it can't get into is given up on by the clock:** the mission bot's 12 s for getting into the car it picked
    count the scene's walks to a door it can't reach (they had stopped the count: the campaign's bot stood 8 minutes by
    a parked Brute's door).
  - **An empty car before a carjack:** the AutoPlayer and the mission bot take an empty, parked car before one with
    someone in it, unless that one is 60 nearer: a carjack is a crime the witnesses phone in, and S1's trips had gone on
    with a star.
  - **The campaign's tool:** a long mission's state every 5 minutes in its log; a teleport takes the player out of a car
    first (campaign4 had sat an hour at one spot, every teleport after failing); an activity's start is driven to in the
    car the roads bring there quickest; items started on the way to another are quit. **A rescue:** a car two minutes
    within 40 u at the bot's wheel is put back on the nearest lane that leads on, facing its way, and the bot's route
    made afresh: a hauler in the north edge's dead-end stub, or wedged among the Loop's pillars at its south-west
    corner, which a player backs out of and the bot's driving can't. Each rescue is logged and counted in the result.
    The per-mission runs (`tools/bot.mjs`) have no rescue: each mission passes there on its own.
  - **The bot retries as a player does:** a failed stage is played again up to 4 times (`TUNE.botRetries`, 2 before),
    and a run in `tools/bot.mjs` has 1,800 s of game (900 before). The bot is a weaker driver than a player in a tight
    spot, and it doesn't defend itself on foot: a few runs failed three times in a row on what a later try gets past.
    S1 on seed 2 spent its 900 s on one long attempt (two Rats its driving had provoked beat it on foot by the Fish
    Market) and passes on its fifth; Firefighter's level 2 on seed 1 lost three quick calls in one jam of its own making
    (its Pumper had shoved a parked car into the street to the fire) and passes on its fourth. The retries are in each
    run's line of the log, so a mission that needs them is seen; a run that passes within two plays the same as before
    (the runs are deterministic, and the retries come only after a failure).
- **CI: the push is refused.** Since the run resumed on 2026-10-21, every push to the branch is refused with a 403 (the
  Claude GitHub App has no access to the repository for the owner's organization). PLAN.md 6.1's fallback, taken: the
  gate is `npm test` and `npm run test:full` run here, their evidence in PROGRESS.md; the commits wait locally, and the
  owner is told how to restore the access (install the app for the organization, or reconnect GitHub in claude.ai's
  settings), after which one push carries them all.
- **Answered:** no. **Landed in:** M8 (parts 4c and 4d).

## D28 · 2026-10-22 · M13: the controller's rumble, the knob list as a doc, where a frame goes, the look notes, the perf pass
- **Principle:** PLAN.md 13's M13 (polish, performance, FAN-OUT B, the writing, the release) and 15 (the Definition of
  Done); 8.1 (the rumble profiles), 7.4 (TUNE: every knob listed), 7.11 (budgets come from measurement), D10 and D20.
- **Calls:**
  - **The rumble profiles were never wired** (8.1 lists them; nothing played them): `input/rumble.js` plays them
    through the engine's `input.rumble`, scaled by the Vibration setting: a crash by how hard, the player's own shots
    by the weapon (each weapon's `rumble`), a blow the player lands, a blast by its nearness and size, a heartbeat
    under a quarter of the health, a landing by how hard. Only the player's; never headless; never in the attract mode
    (a demo would buzz a pad left on the table). The engine's own `hitFx` rumble is off: it can't tell the demo.
  - **`docs/TUNING.md` is the knob list, generated** (`tools/tuning-doc.mjs`), and `npm test` fails when it is stale
    (the step "tuning current"), as "dist current" does for the build.
  - **Draw-side profiling** (`?prof=1`): each section of a depth view's frame, and each kind of item (faces, bodies,
    cars, deck cells, glows...), timed with its raster paid where it is drawn. Only with the flag: a clock read an
    item costs.
  - **The look notes:** the title's tagline and the attract mode's captions on bands (the signs behind them ran into
    the words); WRECKED and NABBED on a band of their own (a world label showed through the big word); the
    streetlamps' light, halo and wet-street streak in sodium orange (PLAN.md 10: they had read a pale cream against the
    neon).
  - **Spray & Pray's bay** (D20's carried map fix): the respray happens within 44 of a bay out at the curb in front of
    the door (six tenths of the way from the door to the nearest lane), not of the door itself. The door stands back
    across the sidewalk between two lamp posts, and turning in off Canal Street a car's turning circle swung it into the
    posts short of the door's reach: the bot's evade could never respray there, and a player had to shuffle in. The bot
    is sent to the bay (`world.sprayBay()`); the Hot Pursuit reel's apron is within reach of it.
  - **The gate is read as D20 says, by the tool:** `tools/perf.mjs --gate` measures M2's own build (its
    dist/index.html at `0c3d575`, from git) in turn with the build in each round, the pair's order swapped each round,
    and puts each view on the gate's machine as its median over M2's times M2's figure there (ISO 9.65, TOP-DOWN 8.4,
    MODE 7 15.2); the update is read a step (each frame's update over its steps, the same factor) against D10's 1.5 ms.
    test:full runs it.
  - **Where the depth views' frame went** (switches in a scratch build, each part left out in turn, interleaved; a CPU
    profile): MODE 7's textured faces are paid by the pixel (an affine pattern fill is about ten times a flat fill a
    pixel in the GPU-less Chromium of the gate, acceleration flags or not; a plain scaled blit about a fifth of a
    pattern), the walls beside the lens ran far off the screen, and nothing hid what the nearer walls hide. So, each
    exact or within a pixel: a textured quad cut to the screen before its fill; a front face (an upright rectangle on
    screen under MODE 7's level camera) as scaled blits; MODE 7's floor as one raster (D20's lever); **occlusion in
    MODE 7** (a face wholly nearer than a thing hides it over the face's columns from its top down, the camera being
    level and every wall standing on the floor: faces, bodies, deck cells, cars, lamps and props left out when hidden);
    a moving car kept as an image in MODE 7 while small on screen and its bearing holds (2 degrees); the lamps' warmth
    added over the pools' box only. In ISO: one kept image shared by the props of a model and facing and by the deck
    cells of a variant (the projection is the same everywhere there); the walls prebaked a third of a second ahead of
    the camera, not in a ring round the screen. In every view: the kit's text kept as images. D20's other levers (deck
    cells merged into runs, far bodies as simple shapes, ISO's roofs merged, the sky band kept) were not needed: the
    sky band costs half a millisecond, and the rest change the look.
  - **The floor chunks' cap holds in every view:** only ISO's draw moved the chunks' frame on, so TOP-DOWN and MODE 7
    never evicted a chunk (68-70 kept against the cap of 48 on the tour; the map's own size the only bound).
  - **Not taken:** the engine's present (a full-screen clear before the upscale) and its wall bakes and light field are
    the engine's (PLAN.md 12: patch only where an extension can't reach); the crowd's rigs redrawn less often (a
    choppier walk) and the depth views' light at nearest-neighbour scaling (blocky pools) change the look.
- **Answered:** no. **Landed in:** M13 (parts 1 to 3).

## D29 · 2026-10-22 · M13's FAN-OUT B: forty-seven findings, each a test; performance out of the Definition of Done; bots that may not die
- **Principle:** PLAN.md 13's M13 ("FAN-OUT B: eight adversarial reviewers ... return findings as failing tests; the main
  agent fixes them and re-runs test:full") and 15 (the Definition of Done); the owner's two directions of 2026-10-22.
- **The owner's calls:**
  - **Performance is no longer part of the Definition of Done.** The owner: assume the hardware is unlimited; detail,
    enemies, effects, lights and shadows may be as rich as a scene needs; FPS targets, optimization and performance
    configuration come at a later time. So PLAN.md 15's item 8 keeps "Determinism and replay: both pass" and drops
    "Performance: the medians are within the logged budgets"; D10's and D20's budgets gate no milestone (nor PLAN.md
    7.11's, nor a milestone's perf acceptance); the "perf gates" step leaves test:full. `tools/perf.mjs` (and its `--gate`, read against M2's build as D28 says) stays for that
    later work, and M13's levers (D28) stay in. What FAN-OUT B found that grows without bound (canvases, chunks) is
    fixed all the same: memory that only grows is a bug, not a budget.
  - **The bots may play invulnerable** (the owner left it to the run): `?god=1` (the tools' `--god`): each step the
    crew take no harm (`Ped.god`), nor the vehicles they sit in (`Damage.immune`: no hit, no flip fire, no explosion),
    and the gun in hand is full. The campaign plays god by default (`--mortal` to play without): it proves the way to
    100% (the progression, the economy, completion), and a long session's chance deaths had cost it hours. Each
    mission's beatability stays the mission bot's to prove, mortal, on seeds 1-3 and through a pad (tools/bot.mjs
    without `--god`).
- **The calls FAN-OUT B's fixes make** (eight reviewers, one an area; 47 findings, each a test under `tests/review/`
  that failed until its fix, now a step of `npm test`):
  - **Vehicles:** OVERDRIVE works at the wheel (driving fast and near misses fill it, the Ability button switches it,
    the driver's handling reaches the car: `ctl.handle`); a bail-out dives out of its own door, outward, and stops
    short of a wall or the deck's edge; getting in and out, the tow hook and the water cannon keep to their level (12
    u); a carjack cut short lets its victim go; a car bomb is fitted 'ignition' or 'remote' (DETONATE on the phone); a
    parked car on the drawbridge holds it down.
  - **Traffic and peds:** the drawbridge closes its gates to traffic and the crowd before it lifts, and rises only
    when the span is clear; a driver stops short of a raised span and reroutes; **a ped held at a curb by a car standing
    still goes another way after a moment (1.5 s), not 20 s**, and a driver passes a still ped off the road a body's
    width away (the curb stand-off: each had waited for the other); a car nobody drives in a junction's exit is gone
    round, not waited for; a unit's crew left on foot when it is lost join the crowd; a stolen unit is lost to its call.
  - **Wanted and gangs:** **a crash between two cars dents both**, blamed on the other's driver (`vehicleDamage`'s
    `by`), so ramming a gang's car costs D19's -2; who went down mid-switch is the one revived; the Eye flies off when
    its chase ends; a burning death is the fire-starter's (`fire.src`, `burnBy`); a kill in a vehicle carries the
    victim's gang and faction; `fought` ends with the stand-down.
  - **Missions:** **a job or an activity never starts while wanted** (NOT WHILE WANTED on its card and the phone, as a
    switch and a cab already were, GTA V's rule: the stages' clean slates had been a free way out of four stars); a
    giver standing on a door asks once a visit (a visit ends twice its reach away) and the door answers again (the
    chapel's SAVE, the diner's SHOP); a random event goes on under a card (a card only holds off the next); H4's lobby
    is cleared only by its guards going down; a job's car crews are entries of their own (released wherever they end
    up), and a protagonist riding in a job's car gets out at a door when it goes; a load puts the outfit back on.
  - **Saves:** each write is stamped afresh and numbered (`seq`), and CONTINUE takes the newest; a load restores the
    stats, the outfit, the ability meter, the weapons exactly as saved (a confiscated gun stays gone) and the weather;
    a damaged slot is passed by and said ("SLOT 1 IS DAMAGED"), and a load that won't read starts a new game and says
    so; a schema "1" reads as 1; MIGRATIONS[0] keeps what a save already has; the Proving Ground and the demo never
    write (the store locked); a stage may be `passOnSave` (the prologue's last: the save it asks for holds it done and
    paid); **every world starts from its seed with its actors' ids from 1** (`RNG.seed`, `resetActorIds`, in each
    PLAY.enter and the attract mode's exit): a game after the demo, or a second new game, is a boot's.
  - **The 10-foot UI:** a trigger's travel is its value (a browser's "pressed" from an eighth of the way is not a full
    press); **the press that closes a screen is spent** (`Bindings.spendHeld`: no roll, jump or drive-by from ○
    RESUME); the mouse aims while the engine says it does (`aimSource`), a key between; REBIND refuses a button held as
    part of another action's chord, modifier or release tap, and P; SCREEN FLASHES and REDUCE MOTION reach MOTOR's own
    lightning and the photo shutter (`flashScale`); at HUD Large and Huge a list pages fewer rows, a long legend takes
    two lines, and the phone pages four rows; EXTRAS opens the Proving Ground's menu of PLAN.md 8.23's eight zones,
    and over a zone Options, Esc, P or a browser back opens it with RESUME and BACK TO TITLE. The UI audit runs at HUD
    Huge by pad too (test:full).
  - **The attract mode:** an input in the title's fade into the demo leaves it; a reel's slow motion is undone before
    the fade out; the pointer's pending tap, wheel and held button are drained when the demo leaves and when any
    screen opens; the kiosk's About goes back by a tap, and an unattended kiosk menu closes after 45 s; the kiosk's VIEW
    holds through the reels' own `m.view`; Hot Pursuit runs with no roadblock (`m.wanted.blocks(false)`: the traffic
    queued behind one had held its chase till the watchdog cut it, 24 of 30 seeds in the shipped city); the soak plays
    the shipped page (seed 0) besides seeds 1-3.
  - **Memory:** the lamp halos, their wet streaks and the pickup tokens are bounded caches of quantised sizes (a bigger
    one drawn from the largest image); a glow wholly off the buffer is not drawn; a crowd body's kept image grows in
    16-pixel steps, and one taller than 160 pixels on screen is drawn directly; the floor chunks are trimmed to their
    cap every frame; floor marks and wakes are cut to the buffer before their pixels are stepped.
- **Answered:** the owner's two directions (2026-10-22). **Landed in:** M13 (part 4).

## D30 · 2026-10-22 · M13's part 5: the bot after FAN-OUT B, the campaign's stalls, the look pass on the matrix
- **Principle:** D21's rule (a MOTOR, bot or map change re-runs every merged mission and activity, both ways, and the bot
  gym); PLAN.md 15.4 (the campaign to 100%) as D29 has it played (god); PLAN.md 10's matrix, a verdict a row, every
  look note fixed. A stall the campaign finds is fixed where it lives (MOTOR, the content, or the campaign's tool), with
  a test.
- **Calls:**
  - **The pull-away is from a cop coming for the door** (the AutoPlayer: close, or closing on the car), not from any
    cop within 80: one holding off at range and shooting had it backing and swinging out round and round (H4 seed 3
    failed at the ram; in god mode Bingo Night stood still at three stars, for ever).
  - **The Eye is lost under a deck.** It sees all round from above (police.js), so no drive away loses three stars
    and a respray is never reached unseen: the mission bot's evade, with the Eye up, drives under the L or the Loop
    and holds there while the stars flash out; seen there, on to another stretch away from the police. The free-roam
    evade (the campaign's between jobs) now retargets as the mission evade does.
  - **The player's fighter goes round a car that blocks its shot** once 3 s of steps aside clear nothing (the gym's
    kill: two Rats behind a parked truck). Only the careful fighter, the mission bot's: the gangs' and the police's keep
    their steps.
  - **A wedged far car is put back on its path.** A car off its line can't go over to the far LOD (snap), so one
    wedged out of the full simulation stayed wedged: a long truck turned across Dock Road at the Loop's foot held a
    queue a thousand units long, and H1's bike ride with it, for good. After 8 s barely moving it is put down at the
    first place ahead on its path with room (WEDGED, `DriverBrain.unwedge`).
  - **A point to be reached in a vehicle is driven to in it, never out of it** (`m.reach`'s `inVehicle` reaches the bot's
    hint: the AutoPlayer holds the car through a jam, as it does a job's own): H4's getaway failed on "Dex left the
    getaway car" when a jam made the bot give the car up.
  - **A car given up on stays given up on for a minute** whatever goals follow (`AutoPlayer.shuns`): each new goal had
    cleared the list, and S1's bot walked at one Zephyr out of reach by Club Chrome for 40 minutes.
  - **A trip's counts are the trip's.** The AutoPlayer's boxed-in count, its unstick moves, the clock of its walk to a
    door and its hops on foot ran on from trip to trip, and two AutoPlayers live for hours in the campaign (its own,
    and the career's mission bot's): once three boxes were behind it anywhere it got out of the car at the next, once
    20 s of walks to doors were it gave a car up at a glance, and after its first hop it never walked straight again,
    each walk begun from a farther node. A new goal starts them at nothing (the walk's clock is a car's, the hops a
    place's). The per-mission runs start each mission with a new game, which is why only the campaign met it.
  - **A vehicle to board off the bot's level is far,** and the drive near it goes to its level: S1's bot, driving the
    Loop over Gutterball Lanes, counted the Gnomes' Brute below as near, got out on the deck and walked it for good.
    And the AutoPlayer gets out of a car boxed in a fourth time at street level only, as a stall's: out on a deck, a
    walk has no way down.
  - **A car past its goal on its way's last lane stops there** (`DriverBrain`): a Medic braking for its stop behind a
    car had run past it, read the goal behind it as the next time round, and with nowhere on stood at its lane's end
    for good, its speed running on in place; the queue behind never queued, and test:full's city soak failed on it (a
    stall of 25.7 s with no cause). It came in with FAN-OUT B's part 4, whose timings first ran a unit past its stop.
  - **A traffic car despawned takes its crew with it.** A police unit goes back to the traffic with its crew aboard as
    combat bodies; despawned out of sight, it left them standing there as bodies nobody moved. One, knocked along
    Dock Road by the cars, came to rest on the drawbridge, whose lift waits for its span to clear: it never lifted
    again, and the campaign's two stunts over it failed hours later.
  - **A car the player gets out of is towed once out of sight,** as the traffic's own abandoned cars already were: 10 s
    beyond the spawn ring's inner edge, nobody in it, not burning, never a job's. One parked when the world was made
    (the curbs', a landmark's own, which keep their spot as `home`) goes back to its spot instead, when that is clear
    and out of sight too: the fire station's Pumper is there again for the next call. Nothing had taken them: the
    campaign's bot left the Pumper across the road the courier's first drop ran down, and the bike sat behind it,
    retry after retry. A player who leaves cars in the road blocks it the same way.
  - **Content:** a retry of H1's garage stage puts Dex beside Lefty (it had put him the far side of where the Loop's
    ramp meets the sidewalk, with no way round on foot). The gang shoot-out's tip is for a hand in it: the crew putting
    the rivals down with no rival hit by the player (a gun's, a fist's or their car's) ends it quietly, as the crew
    wiped out does. test:full's gang sim found it: an idle player's respect moved when the random event came up beside
    them and the crew won on its own.
  - **The campaign's tool:** a stunt's line-up stops against the way the car rolls (holding the brake while it backed
    drove it back faster, into the canal behind the Canal's run-up); a failed jump says why. A race's start card asks a
    stopped car, so the campaign holds it still a moment there (Harbor Hustle had "not started" 10 u from its start).
    A car it could not board is passed over for ten minutes, not for good (the only Pumper). A job that starts on the
    way while it is about a token, a stunt or a property is quit at once, as on the way to another job: whatever
    runs, the career's bot has the controls. The stars a job's car brought (a police car broken into for Vigilante,
    a cop watching) are lost in it before the phone, which offers no job while wanted. A stunt's run starts at its
    run-up's start, reached by the dev teleport as the campaign travels between items (PLAN.md 8.20): the car with
    the player in it put down there facing the takeoff; the line-up, the run-up and the jump are driven. Driven
    there hours into a campaign, it had met the city's jams (a junction's exit held on the way up to the Loop Gap's
    stub had it out of car after car; by the canal it stood 30 u short with no room to turn).
  - **The 10-foot UI at HUD Huge** (320 x 180 UI pixels; test:full's audit at that size by pad, which had not run to
    its end since FAN-OUT B added it): the pause map's legend, shown, ran 2 px under the safe area in its one column,
    and so did the STATS tab's second row of cards. The map lays its legend out in two columns (or more) when it is
    too short for one, clear of the district's name; a card grid pages fewer rows when its screen is short of room,
    as a list already did (one row of three, MORE to page). At the Standard size both lay out as before. And the
    audit's own walk visits the safehouse's save after the job stops: the prologue's giver stands at the safehouse's
    door (since A2's prologue), so a new game's first card there is its JOB card, not the save's slots.
  - **The page from a static server** (PLAN.md 15.3): the tab's icon is inline in the page (an SVG of MOTO's M), so a
    server is asked for nothing beyond the page; the smoke test plays it from file:// and from a static server.
  - **The look pass:** the flat roofs' clutter (a stair hut, skylights, a duct, a chimney on brick, an aerial or a dish
    on the tall, more units) on the builder's own stream (`roofs+`), none of it solid; a style's neon (`style.neon`:
    tubes up its street corners, more shop signs; Neon Mile's); TOP-DOWN draws a thing standing on a roof after the
    roof. Accepted as at M2 (D11): the night light field's soft dark between the lamps' pools.
  - **The gym's kill fixture on seed 1** (two armed Rats, the police joining at three stars, then a detour round a
    jammed exit) failed with the bot through part 5's first commits and passed through the pad; it passes both ways
    since `6d4df84`. A fixture of the gym's, not content: it was never tuned to pass.
- **Landed in:** M13 (part 5: `9843969`, `6efaf9c`, `409e551`, `1805e75` and after).

## D31 · 2026-10-23 · M13's close: determinism is per runtime; the slice played in the page itself
- **Principle:** PLAN.md 7.3's proofs (the same seed and Intents give the same hash with or without drawing, in every
  view; a recorded session replays exactly) and 15.3 (the page plays from file:// and from a static server).
- **Calls:**
  - **Determinism holds within a runtime, not across runtimes.** Node 22's V8 (12.4) and Chromium 141's differ in the
    last bit of `Math.pow`, `Math.sin` and `Math.cos` for a few arguments in a hundred (a probe of 20,000 each:
    2,367, 646 and 646 differ), and the simulation runs on them (MOTOR, and the vendored engine's own `E.Mover`), so
    one seed played in Node and in a browser drifts apart: the headless bot runs and the page play different games
    after a while. Every proof of 7.3 holds as written, each within its runtime: the same-seed and view hashes in Node
    (the unit and sim tests), the recorded drive replayed checksum for checksum in Chromium (`tests/e2e/replay.mjs`).
    A recording replayed in another browser, or a bot run expected to match the page step for step, is not promised.
    Making it so would take MOTOR's own sine, cosine and power and a patch through the engine's movement code: not in
    the plan; a limit recorded for later.
  - **The page itself plays the missions through** (from file://, in Chromium, the mission bot at the browser's own
    frame rate: `?bot=1#mission/<id>`), as evidence beside the headless campaign, which stays 15.4's proof.
- **Landed in:** M13 (its acceptance).

## D32 · 2026-10-24 · After the merge: the container's Chromium 153, and what is left as one list
- **Principle:** PLAN.md 6.1 (the stack: Playwright pinned for the container's Chromium), 0 (scope changes only here)
  and 19 (the expansion path); HANDOFF's rule that a paused run resumes exactly.
- **Calls:**
  - **Playwright stays at 1.56.1.** The cloud container's Chromium is now 153 (build 1243) at the same path, where D6
    pinned 1.56.1 for 141 (build 1194). Driven through `CHROMIUM_PATH`, it passed every step of `npm test` on
    `1a1f955` (2026-10-24), and the mission bot and `tools/perf.mjs` run on it. So the pin holds; a bump waits for a
    failure that needs one. D31's drift holds against 153 too (in a probe of 20,000 arguments each, `pow` differed on
    2,022, `sin` on 711 and `cos` on 660), so a seed played headless and in the page still drifts apart.
  - **What is left is one ordered list,** `docs/HANDOFF.md`'s L1-L8, and its `/goal` finishes it:
    - determinism across runtimes comes first, because it moves every bot run, and that is cheapest before more
      content exists;
    - then the known limits, whose bot fixes move the runs too;
    - then performance, D29's later: the budgets met (or the owner's targets), a quality setting, and the perf step
      back in test:full, superseding D29's first call when it lands;
    - then PLAN.md 19's backlog on Lowtown, and `docs/EXPANSION.md`, written and recorded here before any of the
      expansion is built, then built;
    - then the platforms;
    - and last the owner's items (the upstream offer, the DualSense checklist, the merges), prepared and put to the
      owner.
  - `GOAL.md` and `docs/handoff/m8-a2/` are records now: each says so at its top, so neither is pasted or picked up
    again.
- **Answered:** no. The owner asked for one goal that finishes all the unfinished work and plans; the list and its
  order are this entry's calls. **Landed in:** after M13 (docs only).

## D33 · 2026-10-24 · L1: one seed, one game in every runtime: MOTOR's own Math, and drawing that never touches the clock
- **Principle:** PLAN.md 7.3 (the same seed and Intents give the same hash, with or without drawing, in every view; a
  recorded session replays exactly) and 12 (patch the engine only where an extension can't reach); D31's limit, which
  HANDOFF's L1 is.
- **Calls:**
  - **The page computes with MOTOR's deterministic Math.** A probe of every Math function over 200,000 arguments each
    (Node 22's V8 12.4 against Chromium 153) found all the transcendental ones differing in the last bit for some
    arguments (`sin` 3%, `atan2` 18%, `pow` 10%...), and only `sqrt` and `hypot` alike. Node's V8 computes them with
    fdlibm (its build has no libm trig), Chromium's with other libraries. `src/motor/core/dmath.js` ports V8 12.4's own
    fdlibm (`src/base/ieee754.cc`: `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `exp`, `pow`) and its `hypot`
    builtin (`src/builtins/math.tq`) to plain arithmetic, which every engine rounds alike. So Node's results are exactly
    what Node gave before: checked bit for bit over ten million arguments a function, random bit patterns and the
    special values, and the same code gives the same bits in Chromium. The headless game is unchanged step for step
    (the same hashes with and without it, 240 s of four scenarios), so no merged run moves.
  - **Installed on `Math` before the engine, not threaded through the call sites.** `src/motor/core/prelude.js` is the
    page's first script and the headless loaders' first step (`tools/build.mjs` `prelude()`; the bundle imports it too).
    It puts the functions on `Math`, so the engine (its preset views compute `sin` and `cos` as it loads), its mocap
    player, MOTOR and the content all compute alike with no engine patch and no edit at a thousand call sites. Drawing
    computes with them too: the page makes about 3,000 such calls a frame, some 60 microseconds at JS speed.
    `tests/unit/dmath.test.mjs` holds each function to Node's own, and every Math function the page's scripts call to
    the exact ones or these. `src/` writes `Math.pow`, never `**` (pow without `Math.pow`; a lint rule and the same
    test; four squares in the fleet, the driver and the junctions became `sq()`, two audio curves `Math.pow`, the scale
    yard's storeys `Math.pow`: each the same number in Node). The engine's one `**` is in a light pool's drawing.
  - **Drawing never touches the simulation's clock.** With the Math fixed, the bot's Holy Rollers on seed 2 still parted
    at 65 s, and only when the page drew: `VehicleFX.draw` played a car's explosion through the engine's
    `particles.explosion`, whose default hit-stop (`game.freeze(.042)`) stopped the simulation at the next frame drawn
    near the wreck (within 600 u of the camera), while the headless game, which never draws, never stopped. In a
    browser that made the game depend on its frame rate and its camera. The blast's own hit-stop is the simulation's
    already (Combat's `onBlast` plays the explosion in the step); the drawn one is `freeze: false` now.
  - **The proof is a step of the gate.** `tests/e2e/cross-runtime.mjs` plays free roam in the traffic and the crowd,
    Holy Rollers by the mission bot and the attract mode's reels, headless and in the built page in Chromium (the
    page's own loop held, every chunk run by `game.advance`, drawn every quarter second), and `game.stateHash()` must
    match at every 5 s: 60 s in `npm test`, 600 s in `test:full`. Before these calls it failed at 20 s and 35 s.
- **What it gives:** a bot run in the page plays the headless run's game, and a recording plays the same in another
  runtime: checked against Node 22 in Chromium 153 here and, through CI's `npm test`, in the Chromium 141 that
  Playwright 1.56.1 installs there. (Every JS engine rounds IEEE arithmetic alike; Firefox and Safari are not here to
  run.) D31's limit is gone; HANDOFF's known limits drop it.
- **Answered:** no. **Landed in:** after M13 (L1).

## D34 · 2026-10-24 · L2: the known limits, each fixed where it lives or kept with its reason
- **Principle:** HANDOFF's L2 (fix each limit where it lives, with a test, or keep it with an entry that says why);
  D21's rule (a MOTOR change re-runs every merged mission both ways); D22's G5 and G7, which this revisits.
- **Calls:**
  - **A glow's halo is cut by the walls in front of it** (ISO, `Stage._frontTop`). A night light (a head, tail or
    siren lamp, a streetlamp, a muzzle's flash) was drawn whole unless a wall hid its very point, so a lamp just behind
    a roof showed its halo over that roof. Now each glow learns how far under its point the nearest wall in front tops
    out: hidden at 0 or less, whole past the halo's reach (24 px), and in between clipped column by column along those
    walls' tops (a roof's edge runs aslant on screen: one flat cut showed beside it). Only a glow that is cut pays for
    the columns. A unit test walks a lamp back from a block (hidden, then cut, then whole) and checks the columns.
  - **A rider sits at its own vehicle's height.** A model's seat may give `z` (the rider over the vehicle's base);
    `seatHeight` (model.js) reads it, else the class's (7 on a bike, 6 in anything else), and getting on, riding and
    getting off use the same. The Sparrow's rider sits at 7 on its 10.6 saddle, the Vandal's at 8.2 on its 11.8; the
    `bikeParts` kit puts its seat at its saddle. A boat's rider had boarded at 4 and ridden at 6 (a jump as the scene
    ended): 6 both now. A sim test holds each bike's rider, getting on and riding, to its saddle.
  - **The bot's cover from the Eye is on the lanes under the decks, and it holds there.** Its cover points were the
    centres of road cells under a deck's high cells; some lay past a lane's end, so the route ended short and the car
    crawled in sight of the Eye (and of the units that came) till it was shot to a wreck. Now they are points every 24
    along the ground lanes under a high stretch, 48 in from either end of it (a car stopped short is still under it),
    chosen by the police's cars round them and the drive there (`GPS.costsFrom`, one search from the car to every
    lane: by the crow's way a spot across a one-way street sent it a thousand units round). Under any deck on the way
    (the police's own rule, `underDeck`, now exported from police.js) the car is hidden and held still while the
    stars flash out; seen there for 3 s, or at all with a unit within 80 or a cop on foot within 100 (a unit sees 180
    under a deck), it moves on to a spot 200 or more from there (within 100 of where it was seen it is not hidden),
    a trip of its own (its stall clock afresh); a spot not reached in a minute, or one it stops short of in sight for
    5 s, gives way to another. `bot-manners` tests the points, the hold and the move.
  - **The last stretch backs off what holds it.** The AutoPlayer's crawl to a goal off the road had no unstick: the
    gym's long Brute at the Gnomes' HQ swung its tail into a deck's pillar (or its nose into a parked car) as it turned
    off the lane, sat out the 15 s stall, went round the block and met the same pillar, five times (316 s). Held still
    1.5 s, it now backs off and goes round as the way out of a jam does (102 s on seed 1; 35 s and 39 s on 2 and 3, as
    before).
  - **Pinned on foot, the bot starts over.** Within 40 of one spot for 20 s on a walk, the cars it gave up on are taken
    again and the walk restarts from the nearest node (D31's pocket cycled its start nodes for good). A unit test.
  - **Kept: three stars are still content's to avoid (G7 stands).** The gym's `evade3` (a Zephyr at three stars from
    the safehouse, the Eye up), seeds 1-5 within 900 s each, now passes on four (3, 3, 1 and 2 tries lost to a wreck
    or a bust first) and misses one; on the L1 commit it passed three (1, 1 and 2 lost) and failed two. Played
    invulnerable (`--god`, as the campaign plays between jobs), where only the hiding counts, it passes three where
    it passed one. A mortal car is lost to bullets more than to the Eye:
    cops on foot at 30-40 u shooting while it is stopped or crawling (a queue, a junction, the last stretch), 18 a hit.
    Tried and not taken, each passing no more seeds: a quicker bolt from cover; driving away from a cop on foot at
    once; a 6 s stall when chased with the off-road way round at the first (at one star its sidewalks earned a second
    star and the police's guns: the Proving Ground bench's evade was shot to a wreck). Which seeds pass moves with any
    change. So a stage the bot must get through stays below three stars, or drives its
    three through to where the story drops them; the gym plays `evade3` and reports it, but its runs don't fail the
    gym (`LIMITS`).
  - **Kept: a passer-by who hits the bot is sent running, not fought (G5 stands).** The gym's `passerby` (a docker who
    keeps swinging at it) has the bot walk on to the diner in 8 s on seeds 1-3: being hit costs it nothing it needs,
    and a brawl with the street earns heat a stage would have to answer for.
  - **A delivery kept free of stars, the pad's retries: no longer limits.** S1 (the long Brute's delivery) passed on
    seeds 1-3 with no retry (gold, gold, silver), and the gym through the pad passed all 13 fixtures with none
    retried on the L1 commit; both are steps of test:full, so a retry there shows.
  - **The gym is a step of test:full, both ways** (`tools/botgym.mjs`, promoted from A2's probe): a fixture per hint
    kind and per known limit (`evade3`, `haul`, `passerby`), on seeds 1-3 and through a pad on seed 1; `--god` plays
    it invulnerable.
  - **Kept: a long truck at a tight corner costs time.** A failing turn is kept off the next route, and the last
    stretch's unstick (above) took the gym's `haul` from 316 s to 102 s on seed 1 and from 167 s to 38 s on seed 5
    (35 s and 39 s on seeds 2 and 3, as before), but on seed 4 the Brute still loses minutes wedged at the corners west
    of the HQ and takes 769 s, as it did. It gets there, slowly.
  - **A tow truck lines up in the road, facing the way it must stand.** L2's closing run failed the gym's `tow` on
    seed 3 (it had passed seeds 1 and 2; seeds 4 and 5 had never passed): the car at a kerb in a row of parked cars,
    the bot staged the Hookline on the car's axis behind it, which on a one-way street meant turning an 80-unit truck
    round to face up it; it drove wide, started backing while still rolling forward (the hook got farther, so it gave
    up in 2.5 s), and on its second try wedged itself across the street at the corner for good. Now the truck stands
    on the nearest lane running the way it must face, beside the car's end (`MissionBot._towStage`), and gets there
    along a route that ends on such a lane (`GPS.routeTo`'s `toHeading`, the AutoPlayer's `heading`); it brakes to a
    stop before it backs, turns at a crawl, gives a staging point it gets no nearer for 25 s up for the other end,
    and a long vehicle wedged at a kerb backs half a second longer for each 10 units past 30 of its half length. The
    gym's `tow`: seeds 1-5 pass but seed 4 (92, 93, 124 and 105 s); on seed 4 the Hookline, parked at a kerb by a
    junction facing the map's edge with cars at both its ends, never gets out of its spot (as on the L1 commit),
    which is the long truck's tight corner above.
  - **The campaign sets out on a job from the middle of town.** Its next closing run passed every step but the
    campaign, at 96%: the moto courier's level 3 failed three times at its first drop, its Sparrow the one nearest
    where the last item had left the player, in a far corner at rush hour. The campaign now takes a job's vehicle
    nearest the middle of town (`tools/bot-campaign.mjs`), as a player setting out on a job would; the whole campaign
    reached 100% after 2.87 h of game.
- **Answered:** no. **Landed in:** after M13 (L2).

## D35 · 2026-10-25 · L3: every view inside its budget, the look kept, and the perf gate back in test:full
- **Principle:** HANDOFF's L3 (the budgets met without cutting the look, a quality setting for slower machines, the perf
  step back in test:full with an entry that supersedes D29's first call); D10's budgets read as D20 says (each view
  against M2's build, measured in turn); PLAN.md 7.11 (budgets come from measurement) and 12 (extend before patching).
- **Where it stood:** on L2's head the gate read ISO 10.43 ms (budget 10.4), TOP-DOWN 9.39 (12.7) and MODE 7 13.51
  (12.7); L2's closing commit had read 10.60, 9.07 and 13.77.
- **How the frame was read:** a frame's main-thread time is its JS and the raster of what it queued, paid when the
  buffer is presented (`_present`'s drawImage was 3.5 of MODE 7's 9.3 ms). So each part was weighed by leaving it out
  of every other frame in one page (the two halves see the same streets; the harness's own noise is about 2%), and
  each change by builds measured in turn on fresh pages, the mean of four rounds. MODE 7: bodies about a quarter of
  the frame, cars a ninth, the light pass a tenth, decks 8%, the floor 5%; ISO: the engine's light field a quarter,
  the city's shapes a fifth (cars 8%), the crowd 16%, the walls 13%.
- **Calls:**
  - **A crowd body's redraw is drawn into a pixel array** (`render/pixel-ctx.js`): what a rig draws is opaque
    whole-pixel rectangles in `#rrggbb`, a hundred-odd a redraw, so they are written straight into a Uint32Array and
    put into the body's kept image with one putImageData, and only the box they cover is put and drawn on the frame.
    Anything else a draw asks for (a path, an image, a transform, alpha, another colour form, a fractional edge) bails
    to the canvas. The same pixels: every redraw in 8 s of each gate (2,438 in ISO, 1,404 in MODE 7) compared equal.
    ISO about 3.5%, MODE 7 about 2%.
  - **MODE 7 draws nothing nearer walls hide:** `_cull7` already knew where the faces wholly nearer than an item top
    out over its columns; an item that shows above them now stops at the lowest of those tops (`clipY`): a wall face's
    fill (`texturedFace`'s yMax), a body's or a car's image. The same pixels; about 1%.
  - **MODE 7's decks a row at a time:** a deck's cells side by side across the rail at one height (the slope along
    the rail) are one slab, its underside and its textured top one face each (`drawDeckRun`, the face split up to
    log2 of its length more times), each cell's open edges and railings as before: 191 draw items a frame became 28.
    About 2%.
  - **MODE 7 gathers the city from its lens's wedge,** not the square round the focus (`Side7View.wedge`): what lies
    outside it is off the screen. About 1.3%.
  - **Bodies, cars, props and decks fade into MODE 7's haze as the walls do** (`Stage._haze`, `HAZE_GONE`, `HAZY`):
    they had been drawn crisp to the far clip while the buildings round them faded into the fog, and those past 450
    along the rail were a tenth of the frame. They now take the walls' fog as transparency, and past 85% (where a wall
    goes flat into the fog) they are not drawn; a lamp's light, a glow, a sign and a marker still show through it. This
    changes the look in the distance, toward the fog the scene already had; `HAZE_GONE = 1` and no fade put it back (one
    constant, for the owner, L8). About 3%. (The gate's stand-in cars, which make up the 20 cars in view, are drawn as
    the cars they stand in for: hidden by the walls, faded by the haze.)
  - **A crowd body right by MODE 7's lens is kept at the largest size a body is kept at and enlarged smoothly** where it
    stands: too big to keep, it had been drawn whole every frame (about five a frame in the gate, at four or five times
    a body's size, a twentieth of the frame); now it is soft, as a thing too near a lens is. About 3.5%.
  - **Kept from part 1 (`b7df89d`):** the depth views' light map scaled up only over the box its holes cover, and the
    Graphics setting (Settings, Display): Full, the default and the whole look, or Fast for a slower machine (the light
    maps at a third and a sixth, the crowd animated two thirds as often, half the rain).
  - **Tried and not taken** (each measured, none kept): kept shapes redrawn by their skew instead of every 8 frames
    (+2%), drawn directly (+7%); kept bodies drawn at a capped scale and enlarged (+1.6%), kept up to 400 px (noise,
    and the review's 256 px bound); each pool's warmth straight onto the frame (+3%); the present's black fill skipped
    (none); the engine's light field walked in row spans, composited over lit boxes, or with a tighter cell loop (0 to
    +3.5%: its boxes cover the frame); a row's roof-only wall blocks as one image (+2.3%); a headlight's beam from a
    sprite (noise); the browser's own Math in the drawing (none); a wall's side slices joined where nothing between
    overlaps them (they seldom are: most lie in the fog, where joining would band it); props kept one image each in
    the depth views (+1%); a body drawn this frame through a scratch pixel array (+1.9%); the light maps scaled without
    smoothing (-3%, but MODE 7's light would turn blocky where ISO's is smooth: not taken). Left in ISO: the player's
    own composite (outline, rim) and x-ray, 1.55 ms of its frame, are the engine's.
- **The gate:** the "perf gates" step is back in test:full (superseding D29's first call), first, while the machine is
  quiet, as the median of five rounds: one round's readings vary about ±1.5%, five rounds' medians far less (ISO read
  10.08-10.25 over six runs on these builds). The reading of record (five rounds, alone): ISO 10.25 ms (budget 10.4),
  TOP-DOWN 9.05 (12.7), MODE 7 12.13 (12.7); the update 0.81-0.97 ms a step (1.5).
- **Answered:** no. **Landed in:** after M13 (L3).

## D36 · 2026-10-25 · L4: PLAN.md 19's backlog on Lowtown
- **Principle:** HANDOFF's L4 (each through the bot on seeds 1-3 and through the pad, a recipe if it is a new kind,
  counted toward 100%); GOAL.md's rules (MOTOR in src/motor, content in src/game, no runtime dependency, network or
  binary asset; a deterministic, view-independent, headless-testable simulation; the controller-first UI).
- **Calls:**
  - **The chase camera is a fourth view** (`render/depth/chase.js`, a MODE 7 lens): it swings behind what the player
    drives or the way they walk, the swing turned in the simulation's step (`stage.update`, which maps the stick:
    turned in the draw, a frame rate changed the run), pulled in short of a wall between it and the player, R3 cycles
    to it and ] / [ swing it a quarter. Nothing simulated reads it.
  - **Photo filters and two stations.** Photo mode's F / R1 cycles a look over the frame (noir, sepia, vapour, ARCADE,
    postcard): the picture and its PNG. SURF CITY 97.3 (surf rock) and VELVET 92.1 (lounge) join the dial, two ads
    with them: their genres are their own, a template each for the composer (`def('genres')`: surf rock's drive in
    mixolydian, a lounge's brushed swing in dorian), and the composer gains the pentatonic and blues scales for others.
  - **Paramedic and Tow Truck, three levels each** (jobs four and five). A tow's car is impounded when it comes within
    130 of the precinct's gate on the hook; the stage's own check stops watching it then (removed at the gate, it had
    read as a wreck and failed the stage). A ticket's car is left in the traffic lane, square to it; its clock is the
    road's time to the car and then the car's to the impound (it had been the truck's own to the impound: a ticket
    across town from both ran out on the way back); a retry gives a fresh Hookline a block short of the car (the last
    one could be wedged at a kerb, or in the jam that ran the clock out). The bot's staging is L2's (D34), a truck's
    length farther out; a missed hook pulls forward along the car's axis and backs again, twice, before staging anew
    (a re-route at each miss had sent it round the block for a hair's offset at the hook); a rig pinned at a kerb with
    a car on its hook backs a moment (never backing at all, it had pushed at a bench for minutes). The bot on seeds
    1-3 at each level: 9 of 9 (8 gold); before these, 3 of 9.
  - **The player flies a helicopter** (`HeliBody`'s pilot mode): Channel 6's SkyCam on its pad on Marquee Plaza. The
    stick yaws, R2 / L2 push on and back, R1 climbs, L1 descends, and it holds its height between; let down slow over
    flat ground or a roof it settles, and only on the ground is it boarded or left (SET DOWN FIRST otherwise). With
    nobody at the controls it sinks and settles; the AI's (the Eye) flies as before. A landed one is met by cars. Its
    job, SkyCam (job six): stories to get on camera, a smash's wreck or a chase, held over steadily for 5-7 s. The bot
    flies it straight at a cruising height clear of the roofs (`AutoPlayer._fly`), held over a point (`hover`) or a
    mover (`follow`), set down to land.
  - **The L is boarded** (`world/transit.js`): each station's stairs on either side (the sidewalk's foot, the
    platform's top; △, a fade), a stopped train's doors from the platform (△ boards; the rider is hidden, carried with
    its car, never run over by it), and off at any later stop (△). Its job, L Courier (job seven, started on foot at
    Palm station): parcels to stations by train. The bot climbs to the side whose train reaches the stop sooner, waits
    at the platform's edge, boards, and gets off there (a `rail` hint). A parcel's clock is the longest wait for a
    train (the loop's time, its run, dwells and the slowing round each stop, over the trains on it: about 43 s), the
    ride stretched by the level, and a grace: the wait is most of a parcel's time (the stops are 2-19 s apart by
    train), and a clock of the ride and a grace alone ran out at level 3 whenever a train had just left (2 retries on
    seeds 1 and 2). The bot on seeds 1-3 at each level: 9 of 9, no retries.
  - **Club Chrome has an inside** (`interiors/club-chrome.js`): the hall, the bar, the dance floor (a lit-tile surface,
    `dance`) under the DJ's stage, the VIP lounge, Father Fender's office; the Saints' bouncers mind the office, a gun
    and a wanted face; dancers (an interior's `patrons`, a mocap clip each); VELVET plays inside (an interior's `music`
    names a station). An interior may have several public rooms, and spots (a marked cell to act at).
  - **An arcade cabinet runs an engine starter kit** (`play/arcade.js`): CHROME RAIDERS in the club's lounge is the
    engine's shooter slice, vendored and verbatim (`vendor/my-3d2dge/reference/starter-30-shooter.js`, bundled as text),
    run as a second engine game that never loops: the play scene steps it while the player stands at it and draws it
    into a bezel; the five names the starter file shares with its slices are given (a best score, prompts, the corner,
    a padded score, no touch); the kit's dice are its own (seeded per play, swapped in for Math.random while it runs, so
    the game's stream is untouched and the same steps make the same play). Its controls are an `arcade` context (the
    stick, ✕, ○; △ steps away), so a person, the bot and the bot through a pad play it alike. Its high score (10,000
    in a play) is a new activity kind, `arcade`, and a checklist category, Arcade high scores (2%: MAYHEM's 9% to 8%,
    the stunts' 10% to 9%).
  - **The cabinet, seen.** Its screen is drawn over an interior's frame as well as the street's (it had been drawn in
    the street's branch only: never in the club), from the kit's own buffer at the kit's resolution (the engine sizes
    a canvas to where it sits on the page, and the cabinet's sits nowhere: it had shown one grey pixel, stretched); the
    kit is given the engine's `lerp` too (a sixth name its starter file shares, read only in its drawing: the headless
    tests never drew it; ESLint's no-undef over the kit with the cabinet's names now finds none missing). At the
    cabinet the street's HUD is off, as a menu has it (its screen and the way back, STEP AWAY, under the bezel).
    Photo mode's look is drawn indoors too (the same branch had kept it from interiors).
  - **The camera at the focus's height.** ISO and TOP centre on the focus where it is, up in the air, on a platform of
    the L or on a deck's road (they had centred on the street under it: a helicopter at 120 sat cut off at the top of
    the frame); MODE 7's and the chase camera's lens rides that much higher, eased, still behind and above it. In
    MODE 7 and the chase camera the objective's band is at the top, over the skyline (their lens holds the player's
    vehicle where the band had been). Presentation only: the views' sim-hash tests still hold.
  - **Found through the pad** (its runs take other lines through the traffic, so they met what the bot's had not):
    the bot's driving sees a drawbridge's gates shut, as traffic does (it had not: a job's fresh truck met a rising
    leaf at full tilt, flew past its turn and into a dead end at the map's edge); a driver held at a stop sign behind a
    car nobody drives goes round it, as it would anywhere (the halt it waited for never came: a car left on a stop line
    held the street behind it for good, a Hookline sent for that very car in the queue); the tow bot tries a car's
    other end only when a lane runs that way by it (on a one-way street the far end faced the wrong way up it: no route
    came in that way, and the truck arrived on the cross street at speed and drove off to the map's edge to turn).
    (Tried and not taken: a ticket's car left mid-block, shoved along by the traffic going round it and staged for from
    places the truck could not reach; staging again whenever the car had been nudged, which sent the truck off on
    fresh routes for a car's length; and a towing rig kept off the decks, where Lowtown's one-way streets leave no way
    to the impound without the Loop's ramp, which a rig climbs at 60-100 u/s straight on.)
  - **Found by the campaign** (its runs set out the way a player does, so it met what the deep links had not): the
    SkyCam's pad had been laid on Marquee Plaza's fountain, its skids up on the rim and its doors over the basin, out
    of a ped's reach; it stands south of the fountain now. The campaign counts the helicopter the player flies as the
    next level's (only a landed one had counted, and the last level ends in the air). The Car Park Roof's run-up starts
    in the building site's frontage, off Chapel Street (a car parked at the kerb had stood across a run-up from the
    street: the stunt had passed in earlier campaigns only on the cars and the parking it happened to meet). And an
    activity that fails waits behind the rest before it is tried again, as the campaign's TRIES always said (it had
    been tried back to back: the Paramedic's first level met the same jam on Harborfront's streets three times over;
    an ambulance's siren run on a call, to part it, was tried and not taken: the traffic pulling over held it up as
    often as it let it by). The landmarks' own vehicles (a spot's, a pad's: the Medic at Lowtown General, the SkyCam,
    the precinct's cruisers, the Hookline) are kept: once one is wrecked, sunk or towed off, the tow puts a fresh one
    at its home, out of sight (`fleet.keep`; a wrecked SkyCam had taken its job with it for good, and the campaign had
    found no Medic left to start the Paramedic's in). Loop Avenue's east end, run out to the bay with nothing between
    the road and the water, has a sea wall across it (the Causeway's place): a Medic driven on past the end of the
    road had gone into the harbour, and the one lent where it went in after it; a Paramedic's retry with no Medic to
    drive is lent one at Lowtown General's bay. The bot's helicopter, pushing on and going nowhere for a second, climbs
    48 before going on (a tower's corner under a skid, the point its look ahead sampled clear beyond it, had held the
    SkyCam against the tower's side till the story was lost: building heights aren't cell-aligned, so no fixed set of
    sample points is sure).
  - **The recipes.** The new kinds each have one in docs/CONTENT-GUIDE.md: a helicopter a player flies, an L line's
    stations, an interior's patrons and spots, an arcade kit, an arcade high score, and a station's genre of its own
    (`def('genres')`, the station recipe's fixture now bringing one).
  - **What test:full found.** A car holding a junction whose nose is over the line but short of the box obeys a red as
    one still before the line does (it had gone on its old green once the box ahead cleared); a turf war whose middle
    the focus has left beyond the crowd's ring is over, its fighters walking off (one out there had gone on unseen and
    stood three of them in a junction, the traffic waiting on them). The controls screens' fourth tab is ARCADE, a tab
    strip closes up where it would leave the safe area, and BUTTON LAYOUT pages what doesn't fit. A job's driving car
    carries its driver's brain (`drivenBy`), so the bot behind a race's rival at a red waits as it waits in traffic; a
    Firefighter retry keeps the engine on its own way. Traffic shoves a wreck in its way after TUNE.gridlock s (a car
    nobody drives, 4 x that: its driver may come back), so a turf war's wrecks at a junction's mouth no longer stand the
    streets round it; the bot with a car on its hook never goes round (a car nobody drives ahead is pushed on), and any
    bot boxed in by a car nobody drives shoves it every other time; a mission car that stops driving drops its
    `drivenBy`. A car its driver left on a drawbridge's span is towed, in sight too, once the gate has shut for a lift
    and it has stood a minute (the bridge waits for its span to clear; the player's own car it waits on as before).
- **Answered:** no. **Landed in:** after M13 (L4).

## D37 · 2026-10-26 · L5: the expansion's plan, `docs/EXPANSION.md`, and its scope
- **Principle:** HANDOFF's L5 (`docs/EXPANSION.md` in PLAN.md's form, its scope recorded here before any of it is built)
  and PLAN.md 19's shape for the full game (3 districts x 3 gangs plus 3 heists, the bridges opening with the story, one
  map at a time, the content packs: planes, more boats, more weapons). PLAN.md stays the contract for what EXPANSION.md
  does not change, and section 0's rule holds for it: scope changes come here, never cut silently.
- **Calls:**
  - **Two districts more, three gangs each.** Ironside (District 2, grown from its stub west across the canal: the
    works) holds the Lawn Gnomes' union turf, the Rust Monks and the Volt Boys; Glass Heights (District 3, east across
    the bay at the end of the Loop Causeway: the money) holds the Velvet Syndicate, the Yacht Club and the Chrome Saints
    uptown. A gang in two districts keeps one respect.
  - **18 missions:** each new gang's two, and each district's heist in two setups and a finale (Blackout at the Ironside
    Power Station, House Edge at the Velvet Casino), each finale played by all three protagonists. With the slice's 14:
    32. Each district's heist opens once two of its gangs' first jobs are done.
  - **The bridges open with the story:** Loop Avenue's west bridge (the Gnomes' strike) when The Big Withdrawal is done;
    the Loop Causeway, Loop Avenue carried east from the sea wall, when Blackout is done. **One map at a time:** a
    crossing fades out, loads the other district and carries the player, the vehicle, the crew, the time, the weather
    and the stars over (`save.district`). The career is per district (a mission, an activity, a token set and a stunt
    name theirs); only a job holds a bridge. Streaming two districts at once stays left for later, as PLAN.md 19 leaves
    it, until a profiler says the fade is the only seam left and both fit the budgets.
  - **The content packs:** planes (a `plane` class: the Duster, the Gull seaplane), boats (the Splash, Moneybags, the
    Yacht Club's Regatta), weapons (the Nail Gun, the Flare Gun, the Tesla Coil), and the gangs' and the jobs' vehicles
    (the Scrapper, the Bucket, the Velvet limo, the Limo).
  - **Side content a district:** a job at three levels (Crop Duster; Limo), a race (the Ironside Air Race; the Heights
    Regatta), a MAYHEM, 3 stunt jumps, 15 Moto Tokens, 2 properties, a hold-up, an attract reel; the slice's random
    events in each. The checklist's categories count every district; their weights stay.
  - **Milestones X1-X8,** each closed as PLAN.md's are (its acceptance, the page building and playing, committed and
    pushed, PROGRESS.md's evidence): districts in play and Ironside's map; planes; Ironside's gangs and missions;
    Ironside's side content; Glass Heights' map and the Causeway; boats, and Glass Heights' gangs and missions; its side
    content; the full game verified. Planes come before the missions that fly them (Short Circuit, Blackout) and boats
    with the ones that sail (Overboard, Flare Up): the bot learns each first. The Definition of Done: a headless bot
    campaign at 100% across the three districts, every view in every district, the perf gate in each.
  - **Not in it:** more arcade cabinets or radio stations (the slice's stay as they are), streaming, and any change to
    the engine beyond PLAN.md 12's process.
- **Answered:** no. **Landed in:** L5.

## D38 · 2026-10-26 · X1: districts in play, and Ironside's map
- **Principle:** EXPANSION.md 2.1 and 2.2, and X1's acceptance; PLAN.md 19 (one map at a time across a bridge fade); D21
  (after a map change, the merged content again).
- **Calls:**
  - **A crossing is content.** A district names its crossings (`crossings`: a gate of cells at a road's end at the map's
    edge, the way out, the district beyond and the crossing one comes in by there, where one is set down, and the
    mission that opens it). **A closed crossing is the city built without it:** `buildCity(id, seed, { open })` cuts a
    crossing's `openings` out of the walls (after everything else is laid out) and leaves out the signs and props that
    bar it (`gate: <its id>`) only while it is open, so a district whose bridges are shut is the one it was before they
    were drawn. MOTOR's `Crossings` (`world/crossing.js`) answers which open crossing a point stands in and where one
    comes in. The play scene, finding the possessed one in an open gate on foot or at the wheel, enters again with the
    district beyond (the engine's scene fade: the old scene stands still under it); and when the story opens a bridge
    (the job that opens it done, the career idle), it enters again where it stands, its city built with the way through.
  - **What crosses:** the career's snapshot (the save as it stands, its district the new one), the view, the stars and
    the vehicle driven (its definition, paint, mods, damage, station and speed, up to 120: it rolls off the bridge onto
    the nearest lane running in). The rest of the crew stand at their own spots in the new district (its safehouse where
    theirs isn't there). The scene reseeds on entering, as on every entry, so a crossing replays the same.
  - **Only a job holds a bridge** ("NOT DURING THIS JOB"): the stars cross, and the chase goes on.
  - **The career is per district.** A mission, an activity, a set of Moto Tokens and a stunt jump name their district
    (Lowtown's when unsaid) and are offered, laid out and counted there alone; a district with `career: true` plays the
    career (one without, a Proving Ground lab, is free roam). A save records its district (`save.district`) and loads
    there; a protagonist saved in another district stands at their own spot. The dev menu's GO carries the game to a
    district's safehouse. Random events happen in any district (theirs are relative to the player).
  - **Ironside is District 2, grown from its stub** (the stub's `district2` retired): 128 x 112, the Foundry, Scrapyard
    Flats and Voltage Row, the canal and the river, Ironside Avenue carried over the works on the Flyover, Loop Avenue
    over the canal on the east bridge; its doors (the flat over Sudsy's, St. Sooty's Clinic, the 9th Precinct), its
    landmarks (Union Hall, the rail yard, the smelting works, the Scrap Cathedral, the crusher yard, Spray & Pray West,
    the Power Station, Substation 9, the Airstrip), its fleet, traffic and crowd, its signs and billboards. Its gangs,
    missions and side content are X3's and X4's.
  - **Lowtown plays as it did.** Its embankment and the strike's notice stand across Loop Avenue's west end as before
    until The Big Withdrawal is done; open, the embankment's two columns there are cut back out (`openings`) and the
    notice taken down. A run on the closed Lowtown hashes the same as before X1, step for step (a first try ran the
    avenue to the edge through a gap in the embankment and laid a picket of barrels across it: the gap split the
    embankment's strip of ground in two, which dealt every lot in Lowtown anew, the barrels on Gnome Row's sidewalk
    moved where the crowd fills in, and a traffic car turning at the dead end met the barrels where the embankment had
    been; the gang, property and camera tests read a different city). The Big Withdrawal's credits now say the strike is
    off.
  - **The map** shows the bridges, a closed one greyed and marked CLOSED.
  - **The checks:** Ironside's 10-minute city soak joins test:full's; the screenshot matrix shoots its three
    neighbourhoods. The random events' test now stands a player at the start of every ground lane rather than a sample
    of 40 (the stalled car finds a spot from about one lane start in ten, before X1 as after: a sample's lanes move with
    the road graph); two events no longer pick a spot on the cell past a lane's end in the sea.
  - **PLAN.md 15.9's** "the District 2 stub loads" is now "Ironside loads": it is District 2.
- **Answered:** no. **Landed in:** X1.

## D39 · 2026-10-26 · X2: planes
- **Principle:** EXPANSION.md X2 (the plane class, the Duster and the Gull, the AutoPlayer flying them) and section 6's
  controls (a plane on the helicopter's buttons); GOAL.md's rules (a deterministic, view-independent simulation).
- **Calls:**
  - **A plane is a class of its own** (`sim/vehicle/plane.js`, `class: 'plane'`): on its gear it rolls as a slow car
    (the throttle, the brake, a taxi's steering, never backwards) and past its rotation speed R1 lifts it off; in the
    air the stick banks it and the bank turns it (the tighter the slower), the throttle sets its speed, a climb costs
    speed and a dive gives it, and R1 / L1 climb and descend with the height held between (as the helicopter has it,
    for the 10-foot pad). Under its stall speed its wings let go until it is 15% past it again: its nose drops and it
    falls. It sets down level, slow and gently on what it can land on (a landplane the ground, a seaplane the water);
    anything else, a wall flown into among it, is a crash, and a landplane on the water goes under.
  - **It meets things with its fuselage** (the handling's width, 14 for the Duster): its wings pass over a lamp or a
    car, and its doors are reachable (a wingspan's box had put them inside it, and the bot could never board).
  - **It never leaves its district:** within 240 of the world's edge, flying out, it banks round hard toward the middle
    whatever the stick says; an aircraft in the air crosses no bridge (a crossing is for what is on the bridge).
  - **The bot flies it** (`AutoPlayer._plane`): off the ground along the run it faces if clear for its roll, else the
    clearest of the compass's eight nearest the goal's way, turned onto it at a taxi; in the air at a cruising height
    clear of what stands below and ahead, banked toward the goal; a `goto` hint's `land` (the strip's heading) brings
    it down: an approach point 700 back along the strip at 150 (swung wide to come round onto the line), the glide in
    lined up and slow to touch down 300 short of the strip's end, and stopped; off the line, too fast near the ground or
    not down 60 short of the end, round again, and never a stall.
  - **The Duster** stands on Ironside Airstrip's apron (a fleet `pads` entry, kept as the SkyCam is); the runway is a
    lot that gets no clutter (laid as a yard, it had been strewn with the builder's crates, which held the plane on its
    stand). **The Gull** is built and flown on the open sea (its moorings come with Glass Heights, X5).
  - **The checks:** the handling suite's plane checks (its takeoff, its climb, its top speed, its height held, a banked
    turn, a stall, a gentle landing); the planes' sim test; the gym's `plane` fixture (the Duster off the strip, over
    Union Hall and down again) on seeds 1-3 and through a pad. A helicopter still counts as aloft wherever it stands,
    as the slice has it, so Lowtown plays as before.
- **Answered:** no. **Landed in:** X2.

## D40 · 2026-10-26 · X3: Ironside's gangs and missions
- **Principle:** EXPANSION.md 3, 4 and X3's acceptance (each mission through the bot on seeds 1-3 and through a pad, the
  interior validated and tested, the recipes, the HQs and the interior read in every view); D21 after the MOTOR and bot
  changes it needed.
- **Calls:**
  - **A gang can be in more than one district.** Its spec takes a district's HQ (`hqs: { district: poi }`) and rival
    (`rivals: { district: gang }`), and its beats name their district; `gangs.rival(id)` answers for the district in
    play. The Lawn Gnomes hold the Foundry and Palm Terraces' turf, their Ironside HQ the Union Hall, their rival there
    the Rust Monks (in Lowtown still the Saints). A mission giver in another district names its gang and its phone (`{
    phone: gang, at: poi }`).
  - **The Rust Monks** (✚, rivets; the Scrap Cathedral; the Scrapper, a crane truck; the Nail Gun, the Slugger) and
    **the Volt Boys** (⚡, chevrons; Substation 9; the Bucket, a cherry picker; the Zap-O-Matic, the Tesla Coil), each
    with its grunt and enforcer, its payphone, its turf (Scrapyard Flats; Voltage Row), its rival (the Volt Boys; the
    Gnomes). The Nail Gun and the Tesla Coil are Lead Farm's once each gang's first job is done.
  - **Nine missions:** Picket Line and Scab Labour (the Gnomes), Holy Scrap and Sermon on the Mound (the Monks), Live
    Wire and Short Circuit (the Volt Boys), and Blackout's two setups (Grid Map, The Lineman) and its finale, from the
    planning board once two of Ironside's gangs' first jobs are done. Blackout is played by all three: Gus cuts the line
    from the Bucket, Viv shuts the turbines inside the Power Station, Dex flies the payroll out in the Duster.
  - **The Ironside Power Station,** an interior (36 x 22): the lobby (the public's), the corridor with a wall down its
    middle, the control room under its camera, the turbine hall and the switchyard; three guards, four cameras; the
    plans on the control room's wall; the turbines' three valves are spots with a verb (SHUT), △ at one told on the BUS
    (`spot`).
  - **MOTOR's part:** a mission car's driver can be given orders (`m.drive(v, { to, style })`, a `slow` style: a bus on
    its round); a mission car that stops driving drops its `drivenBy`; the bot's ram backs off steering away, and a
    back-off is over once the target is out of reach (D21's re-run of the slice: one left standing had braked the bot
    the moment it caught The Big Withdrawal's Strongbox up again, on seed 3 till the police shot the Hookline); the
    AutoPlayer's box clock reads a brain made that step by the last one's cause (a chase's goal moves every few seconds,
    each move a new brain, and the clock had started again each time: Sermon on the Mound's Brute stood behind a hostile
    Volt Boy in the lane to the job's end; held over every fresh brain, it had rounded queues in chases, and Scab
    Labour's Brute missed its buses); a `chase`
    names the car to chase in (`vehicle`); a `goto` takes waypoints (`path`, walked straight first: indoors no walk
    graph runs) and, for a plane, `taxi` (along the ground to it, never off it).
  - **Found by the bot** (each a fix in the mission, not a softer check): a sneak's path ran into a scrap pile in the
    Cathedral's yard; the chase sent the bot on foot looking for a car of its own; the control room's camera gate
    reckoned one walking speed and the bot walked faster into its cone (it reckons four now, 26-38 u/s); a retry still
    inside the station kept the last try's alarm; leaving by the front door, the stage's end, had counted as leaving it;
    the valves' and the door's hints stood a cell short of △'s reach; the way to the turbine hall runs through the lobby
    (a path); the Duster was flown to the hangar instead of taxied; the Bucket, nose west in its yard, had a truck's
    turn to make in four cells and sawed at the lamps till the police had it (nose to the road now).
  - **The slice's checks, widened:** the mission lint knows Ironside's nine; respect starts at nothing for five gangs;
    the Scrapper takes its model's class (tow); the weapon recipe's fixture is a Staple Gun (the Nail Gun is Ironside's
    own).
- **Answered:** no. **Landed in:** X3.

## D41 · 2026-10-26 · X4: Ironside's side content
- **Principle:** EXPANSION.md 5 and X4's acceptance (each activity through the bot on seeds 1-3 and a pad; the campaign
  completes Lowtown and Ironside); D21 after the MOTOR and bot changes it needed.
- **Calls:**
  - **Crop Duster** (a job, three levels; the Duster from the phone's JOBS): rings hung over the allotments' rows and
    round the runway, flown through in order against the clock, 12, 16 and 24 of them (one and a half, two and three
    times round the field). A ring counts within 50 across and 30 of its height. The field is flown at a dusting pace
    (the bot's 130 u/s): at the Duster's top speed its turns are too wide for the rings.
  - **The Ironside Air Race** is flown against the board, not against rivals in the air: the Airstrip's three best
    times (21, 24 and 28 s) are the racers, a podium beats the third, the purse pays by the place. There is no AI
    pilot (the AutoPlayer flies the player's plane, and the slice's racers are road drivers); the board makes the race
    the same each time. Twelve gates round the works, taxied to the line on the runway, a countdown, a false start
    fails. The bot flies it in 21.8 s on every seed: second, behind Ace Malone.
  - **MAYHEM: Nail the Scrappers:** the Nail Gun against ten of the Monks' Scrappers round the Scrap Cathedral; eight
    in 1:30. All three of Ironside's gangs are out of it (a Gnome patrol walks its beat through the targets).
  - **The stunts:** the Flyover's End (a spur off the Flyover's west side, over the Monks' yard: a road deck like the
    Loop Gap, whose lanes join none of the Flyover's, so the road graph keeps none on it and the traffic never takes
    it), the Slag Heap (a kicker and a landing on the slag tip, a new lot north of Substation 9) and the Crusher Yard (a
    kicker in Monk & Sons' yard, beside the crusher); the slag tip, the allotments and the airstrip are lots of the
    runway's kind (no trees, lamps or crates); a deck takes a `surface` (the Slag Heap's of dross, `'slag'`), and a
    `noSpawn` zone keeps parked cars off each kicker's run-up (the look read found one at the Slag Heap's foot).
  - **15 Moto Tokens** on what the map fixes; none on a deck: a body walking up a ramp's lane is knocked back down it
    by the traffic (the spur's token is under its end).
  - **The properties** (Sudsy's Launderette, the Airstrip's hangar) and **the hold-up** (the Ironside Kwik-Lux on
    Crusher Lane); a property names its district (`district`, Lowtown's when unsaid).
  - **The attract reel** CROP DUSTER plays in Ironside: a reel names its district (`district`), and the attract mode
    enters it.
  - **MOTOR's part:** the AutoPlayer flies a plane through a goal with a height (never circling it, kept 40 over what
    stands there) and at a goal's speed (`goto`'s `speed`); a mission marker can be a hoop in the air (`hoop`); a plane
    that flies into a wall or a lamp stops there and drops (it had hung stalled against a lamp for good); a crowd's
    gang member a job has out of it never squares up to the player's aim; the campaign plays each district's own and
    crosses an open bridge to the next.
  - **Found by X4's runs** (D21 again, and the first campaign through both districts), each mended:
    - **the save** kept the respect of the slice's three gangs alone: the Rust Monks' and the Volt Boys' went back to 0
      at every entry of the play scene (a load, each crossing); it keeps every gang's now;
    - **Sermon on the Mound's Bucket** (X3) runs rings round the crusher yard's block, a loop of its four streets, and
      is caught on its tail with it stopped (72 between their middles, a truck's and a car's): free to flee anywhere, it
      had wedged itself at the world's edge while the bot's Brute stood in the west bridge's jam, past the campaign's
      limit three times running;
    - **the player's enemies in the road:** a gang member going for the player is `hostile`, as a job's enemies are,
      and the AutoPlayer's driving waits for none of them (Volt Boys in their turf had stood round the Brute for good);
    - **a plane at a taxi** brakes within the goal's reach whichever way it faces (the Duster had circled the Air Race's
      start for good), turns round for a goal behind it the side its wings have room (Blackout's Duster, landed west, had
      turned for the hangar into the strip's edge and stood against the wall there till the police shot it to a wreck),
      and on the ground counts the plane's distance, not its cockpit's;
    - **The Lineman** clears the yard of a try's leftovers before the Bucket is set down, and its evade keeps the bot in
      the Bucket (`evade`'s `vehicle`); **Scab Labour** clears Loop Avenue's traffic on the buses' way as the stage
      starts;
    - **the campaign** turns down an offer on its way to a token, a stunt or a property (it had taken Sermon on the
      Mound's at the Monks' payphone with every step, and never reached the Flyover's End token by it);
    - **a plane on the ground under a goal up in the air** (a ring) takes off for it: arrived by its distance alone,
      Crop Duster's Duster, left on the runway under the first ring, had sat there to the job's end, and the Air Race
      found no Duster after it;
    - **Sermon on the Mound's heat** (the yard's and the chase's, held back while they lasted) is cleared with them:
      lifted alone, it had come down on the crew as four stars, and Live Wire after it was played with the police on it.
- **Answered:** no. **Landed in:** X4.

## D42 · 2026-10-26 · X5: Glass Heights' map and the Loop Causeway
- **Principle:** EXPANSION.md 2.1 and 2.3, and X5's acceptance (X1's, for the Causeway and Glass Heights); D38: a
  closed crossing's city is the one built without it, one map at a time.
- **Calls:**
  - **Glass Heights, District 3** (128 x 112): Cathedral Hill along the north (the Glass Tower over the bay, the
    Heights' tallest, its jetty out into the water across Bayshore Drive; St. Chrome's Cathedral; the Bellevue, whose
    penthouse is the crew's safehouse; the Observatory), the Strip either side of Loop Avenue (the Velvet Casino behind
    its fountain, the Hotel Riviera, the Grand Palms, Heights PD, Spray & Pray Heights), Marina Heights above the sea
    along the south (Heights General, the Yacht Club and its pier, the marina's three piers). The bay down the west
    edge, the open sea on the east and the south, an embankment along the north; Summit Road, Bluewater Drive, Marina
    Drive and Bayshore Drive a clockwise ring of one-way streets, the streets inside it alternate, Heights Avenue and
    Loop Avenue two-way. Glass, white marble and gold on the hill, plum, gold and neon on the Strip, stucco and sunset
    pink by the sea.
  - **The Loop Causeway:** Loop Avenue on east from Lowtown's sea wall over the bay. Lowtown keeps its side short: the
    sea wall's column across the avenue's end, cut out as the Causeway's first span once it is open, is its gate (as
    the west bridge's is the embankment's two columns), its deck going on over the water to the map's edge (the road
    had stopped at the bay in the look read); the crossing of the bay is drawn in Glass Heights, Loop Avenue
    over the water to the map's edge (a bridge, railed), its gate the first two columns. Shut on a new game (the sea
    wall stands and CAUSEWAY CLOSED is on it), open once Blackout is done (its last card says so); shut, Lowtown is the
    city it was. Glass Heights' end is always open: it is only reached over the Causeway. The notice is a board on
    posts on the wall's top (on the wall's west face, the ISO camera from the south-east had seen half of it past the
    wall), and Lowtown's span is railed as Glass Heights' is (MOTOR: an opening names its railings, `rails`, a deck cut
    out over the water having had none: a road's railings come with its walks).
  - **The Gull's moorings** (EXPANSION.md X2): alongside the Yacht Club's pier, afloat.
  - **Its streets** have the slice's cars and people, their spawn zones naming the three neighbourhoods (Zephyrs and
    Saints more often than across the bay); its gangs come in X6, with the Velvet Casino's interior and door, and its
    side content (a lift span on the Causeway among it) in X7.
  - **Landmark ids are one namespace** for every district (the registry's): Heights PD and the marina are
    `heights-pd` and `heights-marina` (named as Lowtown's, they had taken those ones' places, the registry's warning
    the only sign); Glass Heights' test holds that nothing registers twice.
- **Answered:** no. **Landed in:** X5.

## D43 · 2026-10-26 · X6: boats, and Glass Heights' gangs and missions
- **Principle:** EXPANSION.md 3, 4, 6 and 7, and X6's acceptance (X3's, and the bot gym's `boat` fixture on seeds 1-3
  and through a pad); D21: after a MOTOR, bot or map change every merged mission is played again.
- **Calls:**
  - **The gangs** (the gang recipe): the Velvet Syndicate (plum and gold, a spade, damask; the Strip; the Velvet
    Casino; the Velvet limo; the Buzzsaw and the Persuader) and the Yacht Club (navy and white, an anchor, **bands**,
    not EXPANSION's stripes: the Saints' are diagonal stripes, and two of a kind didn't read apart on the radar;
    Marina Heights; the Club's pier; the Regatta and the Zephyr; the Snub and the Flare Gun). The Saints hold Cathedral
    Hill as well, St. Chrome's their HQ there. Rivals by district: the Saints and the Club, the Club and the Syndicate,
    the Syndicate and the Saints.
  - **The vehicles:** the Splash (a jet-ski, the marina's for hire), the Regatta (the Club's launch, the gang's), and
    Moneybags (the Syndicate's floating casino, boarded at its stern); the Velvet limo and a white one for hire,
    **76 long**, not a stretch's 92: at 92 and 84 it stuck across the Heights' junctions on its turns.
  - **The Flare Gun** (the Yacht Club's, Lead Farm's once Overboard is done): one slow flare that sets what it hits
    burning (a body, a vehicle: MOTOR's `catchFire`), and a small pool of fire where it lands (the Molotov's fire).
  - **The Velvet Casino** (the interior recipe): the entrance hall and the floor public, the staff corridor, the cage
    and the vault behind it (sealed but by its door), the roof and its fire escape (a second door, from the
    casino-back); three hoods with a snub each (MOTOR: an interior's guard may name its own `weapons`, the house's,
    not its archetype's street guns), four cameras, patrons. **The vault opens** once cracked (MOTOR: `R.open(mark)`
    clears a mark's walls for the run; the guards' flow fields find the way in).
  - **The missions** as EXPANSION.md 4, with these changes:
    - **GH2 The Gull** sets the seaplane down on the sea off the south shore, west of the marina, in along the shore
      over its low roofs, not by the Glass Tower's jetty: the bay under the hill's towers has no room for the circuit
      (the Gull circled it, or flew into a tower on the way), and the jetty's water lay at the world's edge, inside the
      planes' turn-back band.
    - **GH3 House Edge:** Viv in by night on a staff pass (Dolores's, GV2's croupier: a guard minds staff nowhere),
      the vault cracked and the take bagged (its dye pack: the alarm), out up to the roof and down the fire escape;
      Gus rams the Syndicate's cage van, pulled up under the fire escape, till it is wrecked past driving, and drives
      her to Marina Drive; Dex flies the take low over Bilge's boat off the south-east point and sets the Gull down off
      the south shore again, dark. **The heat:** none while the house handles its own vault (a mob casino doesn't call
      the police), three stars from the rams on Casino Row, **four once the Gull is up**: at four on the drive the
      police had shot the Brute alight and Gus down on the walk. The night of the job the Heights' gangs keep the peace
      (below) and a truce: the Club's flares in a turf war on Casino Row had set the cars round the Brute alight.
    - **GY2 Flare Up:** the Saints' meet is on the Observatory's paved forecourt (on the park its trees took the
      flares), its Saints flee-role behind their cars, the Splash moored at the walk below.
    - **GS1, GY1:** the Zephyrs that chase the chrome Saint keep their distance (a chase's `keep`), firing from the
      seat; the Commodore's flares go from the Regatta's other seat (a seated rider's `driveBy`).
  - **The map:** the marina's piers stop four rows short of the map's edge, the Club's three (the Gull alongside its
    east side, its door on the pier): to row 110 they had walled the marina's west off from the Club's east. The
    Observatory's lot is a paved forecourt (GY2). Two payphones (the Syndicate's, the Club's), the casino's doors.
  - **MOTOR:** a seated rider's drive-by (`driveBy`, with an aim profile), a chase that keeps its distance (`keep`),
    a guard that minds only its own hurt, a phone's camera that is no gun indoors, the Flare Gun's projectile and its
    bystander band (the player's fighter holds a flare over people within its spread or just past its target), the
    boat on the AutoPlayer's sea course **round what lies moored** (the cells under a vehicle stopped on the water the
    shore's: the Regatta had pushed at the Gull's tail for good, and burned), a plane's approach point inside the
    world's edge and its circuit at the cruise's height till near it, **the planes' world-edge guard on a predicted
    exit** (within 1.5 s of 24 off the edge it banks round, as before till it no longer flies out; along the edge it
    flies on), a seaplane afloat boarded from the shore, and `m.peace()`: no turf war starts while a job runs (one
    under way runs its course), lifted when it ends.
  - **The bot gym's `boat` fixture** starts on the quay by the Bilge Rat (the sail measured, not a drive across
    Lowtown's jams: from the safehouse, seed 2 had been busted in one).
  - **From X6's runs of all merged content** (D21 again after each):
    - **The AutoPlayer's off-route replan** is for a car far from its goal (300 u), and never for a goal it must face
      a way: there the last lanes are the approach's to work out (Holy Scrap's tow truck, re-routed as it went, came
      at its last wreck where it couldn't face it; at Tow's level 3 an owner got to its car first). It still re-plans
      after .6 s off its route: waited 2.5 s, a Medic past its turn was up the Loop's ramp and stuck on its deck.
    - **A shot at a car lower than the shooter's muzzle** (a posed rig's, at the shoulder: the player's and the
      crew's in hand) goes at its flank, not level along the aim over its roof. The car aimed at is the one under the
      mouse's point, or with the aim free (a stick's) the first along its line within range, unless a lock is held;
      it beats what the assist pulled to beyond it. **The assist with a point** never pulls to a target more than
      `pointPast` (40 u) beyond it. A body posed only when drawn (the crowd's, the police's, the gangs') holds its gun
      lower, under a roof already, and a bike's rider sits in the open, a body: neither changes. Flare Up's flares had
      flown over the Saints' cars or to a passer-by the assist found past them, and a pad player's would have too.
    - **The bot** shoots a car with the aim free: the lock is for bodies, and grabbed a passer-by beyond it.
    - **GY2 Flare Up** keeps the peace and a truce with the Syndicate at the meet: a turf war on Cathedral Hill had
      a Velvet hood's shotgun take Dex down among the cars.
    - **The Snap aims free:** no lock and no assist (a camera, not a gun): through a pad, Floor Plan's photograph of
      the vault's door had swung to a guard by it, every time.
    - **GS1 Communion** keeps the peace on the hill (the city's Saints and Yacht hoods shooting it out round the chrome
      had flared Dex down, through a pad), and the Club's two Zephyrs are armoured (Lugnut's Buzzsaw had blown one up
      alongside the chrome, and Dex with it).
    - **The services' crews get back in** past a parked car: a door against one, in by a clear door (`boardingFor`'s
      `o.clear`, a slide across); a car between, round it first (the walk to a door a straight one); and a body pressed
      against a car no longer finds every way out of there cut (the detour drew its side in to it). A Fed Sedan at the
      Grand Palms' curb had stranded a Medic's crew and left the unit in Casino Row's one lane for good; a unit left so
      on Observatory Lane had held Communion's chrome Saint in its queue past any clock.
- **Answered:** no. **Landed in:** X6.

## D44 · 2026-10-27 · X7: Glass Heights' side content

- **Asked:** EXPANSION.md 5's side content for Glass Heights: Limo, the Heights Regatta, its MAYHEM, three stunts, 15
  Moto Tokens, two properties, its hold-up and its attract reel (the Strip at night).
- **Decided:**
  - **Limo** (`job_limo`, three levels): Heights Limousines' fares, met at a door of the Heights (twelve: the hotels,
    the casino, the Glass Tower, St. Chrome's, the Observatory, the Yacht Club, Heights General, the Bellevue, the
    marina, Heights PD, Villa Marisol) and driven to the door they name, each leg a fair drive by the road from the last
    (6 to 16 s of `m.eta`); two fares at level 1, three at 2, four at 3. Each ride runs against its own clock, the
    road's time stretched (40 to 48 s and 3.8 to 4.4 times `m.eta`: a limo driven gently is slow, stopping at the reds,
    a van's turning circle round the one-way blocks), and the fare's patience: every knock the car takes costs it
    (260 to 400 for a whole car's worth), at none they get out; the tip by how smooth it was. In a limo: the Grand
    Palms' white one for hire at its curb (the fleet's), the Syndicate's black; on foot (a deep link, a retry) Heights
    Limousines lends one at the Grand Palms' curb, and one burning, a wreck or half gone is replaced. The bot drives it
    in a new style, `smooth` (below).
  - **The Heights Regatta** (`race_heights_regatta`): any boat, round the Heights by sea through ten buoys (out of the
    bay, along the south shore clear of the piers, round the south-east point, up the east shore to the line off the
    Strip), **against the Yacht Club's board**, its three best times (28, 32, 38 s), not boats on the course: the
    racers MOTOR gives a race drive the road graph alone. A podium by the board; the purse by the place.
  - **MAYHEM: Flare the Limos** (`mayhem_flare_limos`): the Flare Gun on nine Velvet limos parked round the Velvet
    Casino; seven set alight in 1:30, the city's own counting too. It holds the peace while it runs (the rampage
    helper's `peace`): where three gangs' turfs meet, a turf war had set the limos alight and shot the player down.
  - **The three stunts:** **the Villa Pool** (EXPANSION.md's villa: Villa Marisol's garden on Heights Avenue, a kicker
    off the avenue's east walk, over the pool onto a landing on the far lawn); **the Velvet Fountain** in place of the
    Causeway's lift span (the bay is the Causeway's whole span, its west end the district's edge and its crossing: a
    span raised would cut the district off, and a jump over it would end at the crossing), a kicker up the casino's
    forecourt from Heights Avenue's west walk, over the fountain (from the avenue's middle, its traffic had stopped the
    car short each try); **the Palms Newsstand** in place of the marina pier (no pier has room to land, each ending in
    open sea a few rows out), a kicker up the Grand Palms' forecourt from Bluewater Drive, over the hotel's newsstand.
  - **15 Moto Tokens** in Glass Heights alone; the marina's is `mt-heights-marina` (as `mt-marina-pier` it had been
    Lowtown's too, the one counting both). **Two properties:** the Glass Tower penthouse ($60,000, $1,600 a night, its
    till $8,000) and the Marina berth ($30,000, $900, $4,500). **The hold-up:** the Strip's Kwik-Lux, a new shop on
    Casino Row's north side, on the Kwik-Lux loop. **The map:** Villa Marisol (its lawn, the villa, the pool), the
    Kwik-Lux, the Grand Palms' newsstand, the three kickers and the landing (terrain decks, as Ironside's).
  - **The reel THE STRIP:** night, a Zephyr GT south down Heights Avenue past the casino's neon in MODE 7, east along
    Casino Row past the Grand Palms in ISO, down Bluewater Drive to the marina, TOP; out of the Loop's junction (north of
    it, a queue at its lights had the watchdog cut it). The attract soak names every reel now, the districts' too
    (Crop Duster had been left off its list).
  - **TOP's ground beyond the map** takes a district's `beyond`, its sea (Glass Heights' bay had ended in a flat grey
    at the map's edge): the sea's colour by day, the hour's dark by night.
  - **MOTOR:**
    - **The AutoPlayer's `smooth` style,** a chauffeur's: through the lights and round what stands as a player, never
      squeezing round a queue (`player`'s squeeze had put the limo on the walk past a jam, wedged against the sea wall;
      `calm`, stopped in the queues, was knocked about and wrecked).
    - `m.deliver`'s `style` (how the bot drives it; `careful` when unsaid) and a `goto` hint's `style`.
  - **From X7's runs of all merged content and the campaign:**
    - **A plane's approach** goes out 600 past its approach point to come round onto the line, not 300 (its own
      turning circle: Blackout's Duster came back over the point still turning, and circled it till the police shot it
      down), and **Blackout's Duster lands east**, in over the open country west of the strip, stopped short of the
      hangar: landing west, its approach lay out at Ironside's edge over the sea, with no room to come round.
    - **The bot rams a target coming at it, or standing, along open road head on** (within 700, the line between
      them all road at their level and no car on it), straight at it: by the GPS's way round to its lane, Scab Labour's
      Brute had gone round Ironside's one-way blocks to the next bus while it drove on to the gates. With a car on the
      line it takes the GPS's way still: straight on into a queue at the lights, Vigilante's cruiser had sat behind it
      while the suspect got away (level 3, the second run).
    - **The Big Withdrawal's standoff** clears the deck round it of traffic (200): a car stopped in the jam between the
      getaway and the van had held the bot's fire for good, its line never clear (seed 2, the second run).
    - **The campaign tool crosses by way of a district between:** with nothing left where it is and no open bridge
      to a district with something left, it crosses to one whose own open bridges reach one (Ironside's way to Glass
      Heights is by Lowtown); a campaign had stopped in Ironside with all of Glass Heights to play.
    - **The Crusher Yard's run-up** starts on Crusher Lane's south walk, the kicker's climb the rest (from the lane's
      middle, its traffic stopped the car short each try).
    - **Paramedic's clocks** a little longer (3.2 to 2.7 times the road's time and 34 to 29 s): level 3's patients had
      not waited two calls a run, and the campaign's three tries ran out on it.
- **Answered:** no. **Landed in:** X7.

## D45 · 2026-10-27 · X8: the full game, verified

- **Asked:** EXPANSION.md X8: the campaign across three districts, the perf gate in each, the docs, the screenshot
  matrix in every district; accepted by EXPANSION.md 9.
- **Decided:**
  - **The campaign across the three districts** (`tools/bot-campaign.mjs`): a new game played to 100%, each
    district's items in it, crossing by the bridges the story opens (by way of a district between where no bridge from
    here reaches one with something left, D44's addendum). Three things it met in Glass Heights, each the tool's:
    - **A boat for a race:** its pick of a vehicle had passed boats over, so the Heights Regatta never started; a boat
      is picked when one is asked for, and held still in the start once there, its way taken off it (astern while it
      makes way, ahead while it drifts astern): on its handbrake, which holds no boat, the Splash had glided on out of
      the start.
    - **A landmark's own vehicle lost on the way** (the Grand Palms' limo, burnt): none about for a job that asks for
      it, the campaign goes away from its home a while, as a player comes back to it later, and the city parks a fresh
      one there (traffic's keepers: MOTOR's own since M4). It never had: a car burnt beside it stood within its home's
      room, and **a wreck was never towed** (MOTOR, below).
    - **A run-up's start never on the water:** backed off the Palms Newsstand's run-up for Bluewater Drive's traffic,
      the car had been put in the sea past the drive's east side three tries running; with no room, a moment for the
      traffic to pass.
  - **MOTOR, from the runs:**
    - **A wreck is towed as a car left is** (out of sight, after 10 s; a mission's own stay): one burnt by a
      landmark's curb had kept its own vehicle from coming back for good, and with it a job (the Limo's).
    - **The bot's evade picks another place when it gets no nearer the last in 20 s,** that one passed over from then
      on: through a pad, the Lineman's Bucket had wedged at a curb short of the airstrip's hangar, between two parked
      cars, for the run's whole 30 minutes (D21 on X7's last code, 72 of 73).
  - **Two jobs' clocks** (D21 on 731bf12, 217 of 219, and the campaign): **Limo's** ride timed from the limo itself, the
    way it faces (from the door with no heading, the GPS had timed the Bellevue to the Marina as 10 s of road, the limo
    facing the other way down a one-way street with a loop of the east shore to drive first), its clocks a little looser
    (4.8 to 4.2 times the road's time and 52 to 48 s; level 3's knocks 360 a car's worth, not 400): hours into the
    campaign, in the evening's traffic, its level 3 had been late fare after fare. **Tow's** level 3 at 3.4 and 48 s (at
    3.2 and 44, seed 2's fourth ticket had its owner there first every try).
  - **The campaign's rescue** (a vehicle 120 s stuck, put back on its lane): stuck again where it was put, it tows the
    wrecks round it too, in sight or not (a crash scene's wrecks across a junction had held its traffic, and the Limo's
    limo in it, for good, the rescue putting it back in the same jam).
  - **The city soaks in Ironside and Glass Heights** (test:full's: 10 minutes each by day, held to the 90-second soak's
    bounds) had failed since X6 brought Glass Heights its gangs: their turf wars leave wrecks in the streets, and the
    city around a wreck had not coped. Each mended in MOTOR's traffic and crowd:
    - **A siren behind a car yielding to it with no room to pull over**, itself waiting in a queue, waits as the queue
      does (its cause the queue): it had stood with no cause for half a minute behind a turf war's wreck at a junction.
    - **A far car (kinematic) stuck behind a wreck it can't shove** hops past it along its own lane when the road past it
      is clear, never past the lane's end into a junction's box (where it had met the cross traffic): with no bump to
      shove with, it had crept through the wreck as if it weren't there, on into a unit parked at its scene.
    - **A pass round something that moves off** keeps out of the lane while it is still alongside (a bike round a unit
      whose crew had just got back in had swung back in onto the unit pulling away).
    - **Pinned with no room behind to back off**, a car's nose on the corner of a wreck it goes round, the car behind
      backs off a moment (when it has room) and the wreck gives as a car shoved aside does: two had stood there for good.
    - **A ped kept off a crossing a car stands on**, the next few turns; on a stub of sidewalk with no other way, back the
      way it came: it had come round to the same crossing again and again, waiting 40 s.
    - **A ped on its feet just out of a line's reach walks to it:** `rejoin`'s reach half a unit shorter than the call
      to it, it had stood still between them for good.
    - **One Medic a death:** a body the Medic has been for and left lies its time out, never called for again (a second
      Medic sent to it had marked it attended once more, and kept it).
    - **The soak's red run** is a car over its stop line on red: one over it before the red, held up on the zebra past
      it by the people crossing, clears the box after (a red run counted at the box, a bike's).
    - **A gang fight with one the world has let go of ends:** a member whose target the crowd has put away out past
      its ring (or whose car has gone) stands down, as one whose target is dead (the gang sim's: a Saint had stood two
      minutes shooting at a Rat no longer in the world, the shots meeting nothing).
    - **test:full's third run** (the gang fix moved every soak) found more, each mended where it lives:
      - **A unit parked out of the physics stands when knocked:** its body's speed cleared once nothing pushes it (a
        passing car's knock had left 55 u/s on a parked cruiser for good, and the Medic behind it waited on it to move
        off; a car pushing it still pushes it, as the player in a stolen Medic does).
      - **Traffic's GPS routes never turn back in a dead end's stub** (`gps.route`'s `noDeadEnds`, for the service units
        and a gang's cars driven home): a stub at a district's edge turns back through the wall beyond it, and a limo
        had stood there nose to the wall.
      - **A far car that can't hop past a car nobody drives** (the lane full to its end, or in a junction's box) marks it,
        and the tow takes a marked car where far cars go unseen, though nobody ever left it: a turf war's wrecks one
        behind another, and a parked car knocked into a box (one with a home goes home).
      - **A pass's obstacle knocked well on** (more than 30 from where the pass was planned, and not beside us) is a car
        like any other, a leader once ahead, and the pass merges back over its next stretch as at any end, never at
        once; scraped along a little as we go by, it is still what we go round (a Saint had stopped for good beside a
        Tow job's car it brushed, the street behind it, and the owner got there first).
      - **At a crawl the tyres never throw a car about** (`body.js`): a step of sideways grip that would reverse a slide
        stops it (two parked cars knocked into a slow slide had swung side to side each step, never slow enough to
        sleep, and crept into the lane), and a car held by its brake or handbrake never gathers speed (the front tyres
        on a wheel left turned had crept one held at a red over its line).
      - **An amber is no go from a stand at the line** (a far hauler halted there had taken the box on the last of it).
      - **A far car breaks a gridlock's ring by hopping past** onto the lane beyond, where there is room (it has no bump
        to shove with: it had driven on through a bike); from a junction's box, the whole of it onto that lane, a long
        one's too (a Scrapper's hop had come up short of it, a ring in Ironside's j13 for 75 s), and a car parked at the
        curb, clear of the lanes, is no car in the landing's way.
      - **A squeezer goes into a box only when no holder of a crossing way stands in it** (`Junctions.occupied`), and
        **a panicking driver**, through any light and the reservations still, **never into such a box, nor where
        another as scared goes through crossing its way** (`Junctions.rush`: seen there by another as scared alone,
        never by a grant or a squeezer; calm again short of the box, it asks as anyone does): a bike scared by shots
        had locked itself nose to nose with a turning car, 27 s, and two cars scared by Drag Mass's racers, unseen by
        each other, had locked so in c45 for good. (Panic taken as a siren's turn in the box instead had the Monks'
        blockade queue Picket Line's soup van under their guns; a squeezer that waited on a scared car's rush had
        stood 100 s at j28 behind one stuck in the box, a Tow ticket lost.)
      - **A car wedged off its line is never put back into a junction's box but on its green** (one put down in it on
        the red had gone on through it).
      - **A ped fleeing on its feet into a wall or a ramp's side** runs along it a while, one way, then the other (one
        had run at the Flyover's on-ramp for 15 s).
      - **A troupe's file is put down with each follower's place on its leader's trail out of sight** too (a mime had
        come in at 368 from the focus, past the edge's end).
      - **An ally never shoots at a car beside the one it rides in** (`actors.js`, within a wreck's blast of it,
        `fighter.js`'s `BLAST`): shot to a wreck there it blows up on its own (Lugnut's Buzzsaw had wrecked
        Communion's chrome Saint so, a Zephyr burning alongside it in a queue).
      - **The bot's way never turns back in a dead end's stub** unless nothing else goes (`autoplayer.js`, `noDeadEnds`
        first): the Harbor's stub turns back through the sea, and the bot had driven Holy Rollers' Saint into it.
      - **No long-vehicle rule in the boxes:** one this round had taken the box from every other lane for a long vehicle
        turning (two left turns locked nose to nose, misread), and a limo turning had held Drag Mass's racers at the
        Harbor for good. Boxes conflict by their curves alone.
      - **The bot gym keeps the city's gangs at peace** (`tools/botgym.mjs`, as `m.peace()` does for a job): it measures
        the bot at each hint, and the turf wars are the missions' and the campaign's to meet (on seed 3 one broke out
        by the follow's mark and shot its Saint to a wreck beside the bot). **Its tow fixture's car has its spot
        cleared**, as the Tow job's has (`m.clearSpot`): one parked nose to its front, on a one-way street, had left
        the truck no end to hook. The gym had last passed whole at L4's close; seed 3's tow failed from X6's close on.
      - **The Heights Regatta clears its course and lines a boat up on its start:** at the start the Club tows away
        what was left standing on the line itself (`m.clearSpot` along each leg, 16 either side: the moorings, 24 off
        it and more, stay), and a boat come to the line turned the other way is put on it bow south, as a retry and a
        deep link always were. The campaign, test:full's last step, had stopped at 98.5% on it twice: a Splash sailed
        in from the north had turned round at the green; then the two Gulls The Gull and House Edge set down in the bay,
        across the south shore's line, had stranded it in the shallows swung round them (41 s, off the podium, five
        times). With both: 27.2 s, first, against the board's 28, 32 and 38.
      - **The campaign's stunt run waits for its run-up to clear** (`tools/bot-campaign.mjs`, up to 30 s, as a player
        waits for the gap): a car queued at a light across the Villa Pool's line, its tail in it, had been shoved
        along at 2 u/s for the run's whole 25 s, three tries running, and the campaign stopped at 99.2%.
      - **The soak's own measures:** a crossing of the stop line under a siren is no calm red run when the call ends
        before the box (as a panic that ends there, `soak-red-run.test.mjs`), and the line is crossed by the car's
        front, as the driver reads it (where a line stands at a lane's start straight out of another box, j3's, a car
        in on the green and queued there with its centre still in that box had been counted on the red); two bikes
        side by side, closer than 14 and clear, are no overlap (the bound is the pair's widths when narrower). Two sim
        tests read what they mean, not an instant: the Monks go for the player within 3 s (four of them can have shot
        the player down by the third), and a gang car out of its turf counts only when nothing drives it home, a few
        seconds on (one carried over the border a moment before the look is on its way back, or is sent at the gangs'
        next look, every 2 s).
  - **The perf gate in each district** (`tools/perf.mjs --gate`): Ironside's and Glass Heights' tours (night, rain,
    the crowd at full, as Lowtown's) in each view, each read against M2's Lowtown view measured in the same round (M2
    has neither district), within the same budgets.
  - **The screenshot matrix in every district** (`tools/shot-matrix.mjs`): the ten neighbourhoods, each by day, at
    dusk and at night, in ISO, TOP-DOWN and MODE 7 (90 shots), read one neighbourhood at a time
    (`docs/media/x8/`). An interior is shot in its own district (the Power Station in Ironside, the Velvet Casino in
    Glass Heights).
  - **The HUD's words on plates** (the look read): the place line, the protagonist and the cash, the weapon's name and
    the stars over a translucent dark plate, the weapon's box less see-through (.78): over the Glass Tower's sign, the
    Gilded Lily's, Zappo Cola's, a white crossing or a pale wall they had not read.
  - **The docs:** README for the full game; ARCHITECTURE's proofs; this.
- **Answered:** no. **Landed in:** X8.

## D46 · 2026-10-27 · L7: a desktop wrapper, and the DualSense's own haptics by WebHID

- **Asked:** HANDOFF L7: a desktop wrapper (Electron or Tauri, for desktops and the Steam Deck) round the one-file page,
  which stays unchanged, the wrapper a dev dependency with its own build output; and real DualSense haptics and
  adaptive triggers through WebHID on desktop Chrome, with the rumble as the fallback.
- **Decided:**
  - **Electron, not Tauri:** Tauri's Linux webview is WebKitGTK, which has no WebHID and reports a DualSense with other
    button numbers (QA-DUALSENSE 6): on Linux and the Steam Deck the triggers would never answer, and the pad would read
    as Firefox's and Safari's do. Electron is Chromium: the page plays as it does in Chrome, WebHID and the Gamepad API
    alike.
  - **`desktop/`, a package of its own** (`desktop/package.json`: Electron and `@electron/packager` its dev
    dependencies, its own lock): the game's own install, CI's `npm test` job and a session's setup never fetch it.
    `npm run desktop` runs it in the tree, `npm run desktop:build` packs it (`desktop/out/`, ignored). Electron fetches
    its binary on first use, not at install.
  - **The wrapper** (`desktop/main.cjs`) loads `dist/index.html` unchanged from the file it is (packed beside it), full
    screen with no browser round it (F11 out and in; Esc stays the game's pause); the page's process sandboxed with no
    Node; a DualSense or DualSense Edge granted to the page's WebHID with no chooser and nothing else granted; every
    request off the machine cancelled (the page needs none); no other window and no navigation off the page; a photo
    saved into Pictures. macOS keeps an app menu for ⌘Q.
  - **The DualSense by WebHID** (`src/motor/input/dualsense-hid.js`): its output report as the Linux driver
    (hid-playstation) writes it, by USB (report 0x02) and by Bluetooth (0x31, its sequence tag and CRC-32 seeded 0xA2);
    each part behind its own valid flag, so a report for the motors leaves the triggers and the light as they were; one
    report a frame at most, of what changed. The triggers in Sony's zone forms (feedback, weapon, vibration). Opened
    where the page has one granted (the desktop app: at once; Chrome and Edge: SETTINGS, CONTROLS, DualSense haptics,
    switched on with a key or a click, the browser's prompt needing one, a pad's button can't); opened again when it is
    plugged in again.
  - **What it plays** (`src/motor/input/haptics.js`, presentation only, never headless): R2 and L2 by what the player
    holds (a gun's break by its kick, an automatic's buzz at its rate, a heavy one's long pull, slack when empty or
    reloading; a car's throttle and brake by its weight, the engine coughing when it smokes, slack in the air; a plane's
    stall shaking R2; boats and the helicopter light); the light bar the character's colour (Dex red, Viv teal, Gus
    orange), the police's red and blue under stars, a red pulse badly hurt; the player lights the stars. The pause, the
    map and the menus free the triggers; the attract mode rests them and dims the light. The rumble goes out in the same
    report while a DualSense is open, else by the Gamepad API as before.
  - **Proved** by tests of the report's bytes against the driver's layout (and the CRC), of the effects by state, and of
    the wrapper against a stand-in Electron (in `npm test`); Electron itself by CI's `desktop` job (its binary from
    Electron's releases: the page loaded under a virtual display, the game up, WebHID there, the network shut, a
    window.open refused; the Linux build packed, an artifact). How it feels is the owner's: QA-DUALSENSE 6 and 7.
  - **Not here:** this container can't fetch Electron's binary from its releases (github.com is outside its network
    policy), and a mirror's copy was not run: the wrapper's run of record is CI's.
- **Answered:** no. **Landed in:** L7.

## D47 · 2026-10-28 · L8: the owner's items, prepared and put to the owner

- **Asked:** HANDOFF L8: the offer upstream (the seven patches' issue texts and the feedback F7, brought up to date with
  L1-L7), the DualSense checklist for a person with the pad and a TV, and each PR's review and merge, each prepared,
  with nothing leaving the repository without the owner's say-so.
- **Decided:**
  - **The offer upstream, brought up to date and not sent:** `vendor/my-3d2dge/PATCHES.md` keeps its seven issue texts
    as written (no patch was added or changed after the slice; the engine's files last moved at M10) and says what the
    later work put on them; `docs/FEEDBACK-FOR-ENGINE.md`'s F7 has a header for the full game and six new points,
    F7.17-F7.22 (a second game inside the first, one map at a time, planes and boats, the DualSense past the Gamepad
    API, the page in a desktop wrapper, performance at a city's size), each checked against the code and DECISIONS.
    Filing them is the owner's.
  - **The release docs final for the full game** (PLAN.md 15.10-11): `docs/ENGINE-ANALYSIS.md` (the districts, planes
    and boats, the arcade's second `E.Game`, the DualSense by WebHID, the call-site counts again, the frame within its
    budgets since D35), and the Source Information in `README.md` and `src/about.js` (the page's header and Credits &
    About): Chromium 153 from L1 on, Electron in CI, and the effort as each session's metadata confirms it (max for
    the slice, xhigh for L1-L8).
  - **Credits & About's pages** (MOTOR's `docScreen`): a heading or a row's label is kept with the line after it, a
    paragraph's last line never starts a page alone, and a gap that would end a page no longer opens an empty one
    (`tests/unit/ui.test.mjs`, at every page height from 56 to 236 UI pixels). The UI audit now walks every page
    (5 at 1080p, 6 at 720p, 12 at HUD Huge), not the first four.
  - **The DualSense checklist** stays `docs/QA-DUALSENSE.md` (sections 1-7, about 20 minutes), the PR's review and
    merge the owner's; HANDOFF's L8 box stays open until they are done.
- **Answered:** no. **Landed in:** L8.

## D48 · 2026-10-28 · The camera turns in every view: a tap a quarter, held a spin (the owner's request)

- **Asked:** the owner, after L8: let the camera rotate, "just like it did in Final Fantasy Tactics and Xenogears on
  PS1" for the isometric view, smoothly in TOP-DOWN, and smoothly to any angle in MODE 7; then commit, push and merge
  (squash). Until now ISO turned a quarter on a tap, MODE 7's rail a quarter through the crossfade, and TOP-DOWN stayed
  north up.
- **Decided:**
  - **One control for every view, the turn buttons as they were** ([ and ], or R3 held with the right stick pushed):
    a tap (shorter than 0.2 s) turns a quarter, eased round; held, the camera spins (TUNE `spinRate`, 150° a second,
    eased up to speed over a tenth of a second). Let go, **ISO settles on the next of its eight rests ahead** (every
    45°: Final Fantasy Tactics' quarter turns and Xenogears' free spin coming to rest), **TOP-DOWN and MODE 7 stay where
    they stop** (any heading; one within 4° of a quarter lands on it), and a tap from any heading goes on to the next
    quarter. A landing eases in (at 9 times the turn left a second, never slower than 90° a second). The chase camera
    keeps its own: a quarter swing a tap, its heading after the player's. ISO rests at 45° because its textured walls
    bake per yaw: eight rests keep the bakes to a few, kept in the bounded cache (GTM-PATCH 2); a probe drew the walls
    right at 30°, 45° and 135° first.
  - **In the step, never in a frame drawn** (`Stage.turnInput`, called by the play scene and the Proving Ground's zones
    each step): the heading maps the stick, so a turn moves the camera the same headless and in the page, and the
    simulation never reads it (the same run hashes the same turned or not: `tests/sim/camera-turn.test.mjs`). ISO's
    yaw moves in 3° steps while it turns, drawn with the flat blocks the old quarter turn used (nothing to bake), the
    walls of the yaw it lands on baking meanwhile; landed, the bake-in finishes them.
  - **TOP-DOWN at any heading** (`TopView.heading`): its projection, its inverse, the stick and the screen vectors, the
    chunk range and the rigs' views (3° steps) turned about the screen's centre; the floor chunks drawn under the view's
    own ground transform with their aprons (as ISO's, so no seam shows); a roof as its four corners with the north-up
    bevel's lit and shaded edges by where they face on screen. North up is the old projection exactly.
  - **MODE 7 at any heading** (`Side7View.aligned`): on a quarter it draws with the rail's own fast paths as before (its
    floor raster along one axis, its slices, front faces and decks a row at a time); off one, with the chase camera's
    drawing (the floor stepped in both axes, the four faces sliced a tile wide, the tops cut at the near plane, decks a
    cell each), which moved from `ChaseView` into `Side7View` so both share it. A turn orbits the rail about the focus,
    keeping it where it stands on screen. Auto-rail and a mission's set piece (`m.view('side7', { heading })`) still
    turn it to a quarter through the crossfade; Auto-rail waits while the player turns it, and a set piece's rail holds
    against a spin as against a tap.
  - **Not changed:** the radar stays north up (its N), as it was through ISO's quarter turns; the perf gate's views are
    all on a quarter, so their numbers stand.
- **Proved** by `tests/sim/camera-turn.test.mjs` (in each view, through the keys: a tap a quarter, a spin and where it
  lands, the stick and the screen by the heading, a set piece's rail holding, the hash untouched) and
  `tests/unit/depth.test.mjs` (TOP-DOWN's floor inverting at any heading and north up unchanged; MODE 7's axes, inverse
  and orbit off a quarter, its own drawing back on one), and shots read in each view by day, at night in the rain and in
  the bank.
- **Answered:** the owner asked. **Landed in:** after L8, before the merge.

## D49 · 2026-10-29 · Control schemes: MODERN (the right stick turns the camera) by default, ORIGINAL kept
- **Asked:** the owner, playing with a pad: holding R3 and pushing the right stick to turn the camera is not intuitive,
  and the player needs orienting quickly. First asked for L1 and R1; then: several schemes, defaulting to the layout of
  today's open-city games ("why re-invent the wheel"), with the older games' layouts in the menu.
- **Found:** none of those games turns the camera with the shoulders. The recent ones turn it with the right stick,
  which is free there until L2 aims; here the right stick always aimed (the twin-stick layout of the GTA 2 heritage),
  which is why D48 put the turn on R3 held. L1 and R1 hold the weapon wheel and the reload on foot, the nitro and the
  handbrake in a car, and climb and descend in the air.
- **Decided:**
  - **A control scheme is a whole map of defaults** (`SCHEMES` in `src/motor/input/bindings.js`), picked in SETTINGS,
    CONTROLS, Control scheme. Each keeps the player's rebinds apart (ORIGINAL's where every rebind was saved before);
    a player who had rebound buttons before starts in ORIGINAL, everyone else in MODERN. `?controls=` picks one for a
    session, unsaved (a test plays ORIGINAL with it).
  - **MODERN, the default:** ORIGINAL with the pad laid out as those games lay it out. The right stick turns the camera
    (the D48 turn: a flick a quarter, held a spin, ISO settling on an eighth); while L2 is held it aims instead (at the
    wheel, while the drive-by's ○ is: the stick aims the drive-by or a turret, and before that the drive-by takes its
    own target off the side, as it always did with the stick at rest). ○ reloads; L2 with □ rolls, and □ under L2
    doesn't jump (a held-modifier combo's second button serves the combo alone while the modifier is held); L3 sounds
    the horn; R1 on foot is free. The keys and the mouse are ORIGINAL's.
  - **ORIGINAL:** the layout as it was, unchanged.
  - **Not yet** (a later step, with the owner): the older games' layouts (one with the camera centred by a button and
    the gas and brake on ✕ and □, one with the shoulders' jobs of the game after it), view changes on Create, and
    flying on the triggers and the shoulders. Their names stay generic on screen (MODERN, CLASSIC, RETRO), as the
    Credits promise no names or text from those games; the docs say which each follows.
- **The bot:** the mission bot writes Intents and never meets a scheme. The pad pilot reads the bindings, so it plays
  MODERN now: it holds L2 while it aims on foot, presses L2 with □ to roll, and at the wheel pushes the right stick only
  while the drive-by fires. The simulation never reads the camera (D48), so no hash moves.
- **Proved** by `tests/unit/input.test.mjs` (the stick a turn, held a spin, an aim under L2; ○, L2 with □ and □ alone;
  L3's horn and ○'s drive-by aim at the wheel; a switch and its saved rebinds; the legacy player's ORIGINAL; the rebind
  rule beside a combo) and `tests/sim/camera-turn.test.mjs` (in play through a pad: a flick a quarter, a spin landing
  on an eighth, the camera held under L2 while the stick aims; ORIGINAL's stick aiming).
- **Answered:** the owner asked. **Landed in:** after L8 (the branch of the HANDOFF fix's PR).

## D50 · 2026-10-29 · A free camera, to try: every view turned smoothly by the stick, and tilted where it can be
- **Asked:** the owner: a smooth camera the player fully controls in every view, at least around, and up and down if it
  can be, as a setting to try; then: TOP-DOWN turns only, no tilt.
- **Decided:**
  - **SETTINGS, DISPLAY, Free camera** (off by default; the knob `freeCam`). On, the camera stick (the right stick in
    MODERN while L2 is up, R3 held with it in ORIGINAL; [ and ] at full speed) turns the view at the speed it is
    pushed, squared past the dead zone so a light push turns it slowly (`freeTurn`, 180° a second at full), and the
    view stays where it is let go: no quarters, no rests, no Auto-rail. Up and down tilt it (`freeTilt`, 40° a second):
    ISO's pitch between 18° and 39° (30° as made: past about 40° the engine's draw order slips, a tree behind a building
    showing over its roof, read in shots at 40°, 45°, 50° and 55°), MODE 7's and CHASE's lens pitch between 6° and 40°
    (14° as made), the lens riding up or down with it round the focus so the player stays where they sit on screen
    (`Side7View.lift`; under 6° the lens is down among the parked cars); TOP-DOWN only turns, as the owner asked (its
    camera stays straight above at its height). The chase camera still follows the player's heading as it did, from
    wherever the stick left it.
  - **ISO at any yaw and tilt:** the engine view swapped for one at that pitch (the view manager passes a view of the
    same id through with nothing to notify), the yaw and the pitch in 3° steps while they move, each step drawn with
    D48's flat blocks, and the walls baked where it stops, as after a turn. The bounded wall cache (GTM-PATCH 2) keeps
    the extra yaws and tilts' bakes within its pixels.
  - **The Intent gains `look`** (the frozen contract grows by a field, nothing changed): the camera stick's push on
    screen, filled by the HumanController while the stick is the camera's, read by the Stage in the step and never by
    the simulation.
  - **Off again,** the tilts go back as made and ISO lands on its nearest rest.
- **Proved** by `tests/sim/camera-turn.test.mjs` (through a pad: a slow turn left where it stopped, ISO tilting toward
  overhead and keeping it across a switch of view, TOP-DOWN turning and never tilting or climbing, MODE 7 turning off
  the quarters and tilting, all back as made when it is switched off; the same run hashes the same with it turning and
  tilting or not) and shots read in ISO, MODE 7 and CHASE at their tilts.
- **Answered:** the owner asked (to try). **Landed in:** after D49, on the same branch.

## D51 · 2026-10-29 · The free camera's CHASE: an orbit as modern open-city games have
- **Asked:** the owner, trying D50: "I couldn't get it to tilt up or down to work ... I was expecting a fully
  controllable camera like in the modern GTA games."
- **Found:** with a pad, the tilt worked in the build (a fake standard pad driving the page: ISO 30° to 39° and back
  to 18°, CHASE 14° to 40° and 6°). What it gave was small (ISO's ±10°, its draw order the limit), it was only on the
  pad (the keys turn, nothing tilts; the mouse aims), and ORIGINAL (a player who rebound buttons before D49 starts
  there) gives the stick to the camera only with R3 held. And no view behaved as those games' cameras do: CHASE, the
  view behind the player, swung back behind them as they walked.
- **Decided:** with the free camera on, CHASE orbits the player as those games' cameras do:
  - **it stays where the stick leaves it** on foot (no swinging back behind), and at the wheel comes round behind the
    car 1.5 s after the stick lets go;
  - **it tilts from low, looking up past the player (-8°), to high above them (60°)**, the lens riding round them so
    they keep their place on screen (`Side7View.lift`, the lens never under the street);
  - **it keeps them in sight:** a wall between the lens and their chest brings it in, sliding down its sight line so
    they keep their place on screen, only nearer (no nearer than 50; still short of the wall there, under its roof, the
    walls between cut to their stubs); CHASE's old raise of the horizon while it is in (which kept the feet on their row
    at the lens's height) gives way to the slide, which keeps them there by itself;
  - **what comes between fades:** a prop, a tree or palm, a car, or a sign (and a lit sign's glow) over the player on
    screen and nearer the lens is drawn see-through (.3).
  - ISO, MODE 7 and TOP-DOWN keep D50's turns and tilts. The setting's help points at CHASE (R3 cycles the views).
- **Not done:** the mouse turning the camera (it aims at the ground here: a camera on the mouse means aiming at the
  screen's middle, those games' way, a change of the whole aim on the keys and mouse); the owner's call.
- **Proved** by `tests/sim/camera-turn.test.mjs` (through a pad in CHASE: the stick turns it round the player, it stays
  there while they walk on ahead and to the side, it tilts to 60° and to -8°, off it is as made) and shots read in
  CHASE at -8°, 14°, 35°, 50° and 60° from behind the safehouse (backed against its wall: the slide, the faded tree
  and sign), and at headings 20°, 60°, 100°, 200°, 240° and 320° by day, at dusk and at night in the rain.
- **Answered:** the owner asked. **Landed in:** after D50, on the same branch.

## D52 · 2026-11-28 · The engine upgrade and the go-live on 52in1: the plan, `PLAN-52IN1.md`, and its scope
- **Asked:** the owner: upgrade the game to the latest my-3D2dge; bring it up to date with 52in1's protocols (the hub's
  `lib/hub/README.md`, `languages.md` and `catalogue.md`); plan the upgrade and the go-live in a plan file; and give a
  /goal, under 4,000 characters, that runs it, fixing the problems found on the way and taking small improvements that
  are easily done.
- **Found** (the survey, 2026-11-28; `PLAN-52IN1.md` section 1 has it in full):
  - a fresh cloud container passes `npm test` (19 steps, 12.6 min) on Chromium 158 with the pinned Playwright 1.56.1,
    and, its network now open, runs the desktop wrapper's Electron smoke, which D46 left to CI;
  - the game is already on 52in1's wall, as `games/gta25-index.html`, `main`'s build byte for byte, taken in by hand
    and shown through an override, with no `hub:` tags, session client or line list in its page;
  - the hub's checker on today's build: 10 ✗ and 3 !; in a browser, the world stops short of the sides at 21:9;
  - the engine has moved 123 releases (v0.46.1 to v0.108.11), taking up AI Hub Languages v1, the hub's settings and
    controller chords, a DualSense module with the hub's channel, `audio.bus` (GTM-PATCH 5's purpose) and
    `E.Humanoid.weapon` (GTM-PATCH 8's); patches 1-4 and 7 have no upstream equivalent, and the session recorder still
    clears every key in a page's storage on a replay.
- **Decided:**
  - **The plan is `PLAN-52IN1.md`,** at the repository's root and in PLAN.md's form, as EXPANSION.md was for L5. It is
    not PLAN.md itself, which stays the contract (and whose section 20 GOAL.md must match), nor `plan.md`, which a
    case-insensitive file system would take for PLAN.md.
  - **Its milestones are U0-U8,** listed in HANDOFF; its /goal is its section 9 and HANDOFF's copy, which goal-sync now
    holds identical (and plain ASCII, under 4,000 characters).
  - **The hub's pages are the spec, read where they live,** and vendored with their versions at U0; a page that has
    moved on since the plan wins, logged here.
  - **The modes:** parallel (a MAYHEM rampage dealt by the round's seed, to be settled by playing it) and at least eight
    moments, a new content kind; ghost is optional; shared world and split-screen are out of the phase (the plan's
    section 8).
  - **`hub:model` and D3:** the committed page carries every catalogue tag but `hub:model` and `hub:effort`, which
    `tools/package.mjs` stamps into the package only, from what the session confirms of itself. The owner may amend D3
    instead.
  - **The hand-in is a new build of the game on the wall,** `gta25-index-v2.html`, which keeps its slug, page, votes,
    plays and ratings; the owner may choose a fresh slug instead.
  - **No translating in this phase:** the game is made ready (Languages v1's *Building*), and the hub translates it as
    it comes in, unless the owner asks otherwise.
  - **Nothing reaches 52in1 without the owner's go-ahead** (U8), and then only by 52in1's own rules.
  - **The stale lines found on the way** are fixed with the plan: HANDOFF's "in flight" D49-D51 (merged by PR 5), its
    "Merged" line, its container note (Chromium 158), and PROGRESS's opening paragraph. D32 stays as written.
- **Answered:** the owner asked for the plan and the goal; the calls above are this entry's. **Landed in:** docs only,
  before U0 (`claude/bold-lamport-9qcz4q`).

## D53 · 2026-11-28 · U0: the hub's files vendored, and the versions this phase builds to
- **Asked:** `PLAN-52IN1.md` U0: the hub's files vendored and checked; the hub's versions and the engine release to
  take, recorded here.
- **Decided:**
  - **The hub, as of michaelcrosato/52in1 `37e2d82`** (2026-11-28): AI Hub Session Protocol v1 with client **1.4.0**,
    AI Hub Catalogue v1, AI Hub Languages v1. `tools/hub-sync.mjs` copies `lib/hub/`'s `session.js`, `harness.html`,
    `bridge.js`, `round.js`, `catalogue-check.mjs`, the three pages and the LICENSE (MIT) into `vendor/52in1-hub/`, with
    each file's sha256 in its `VERSION.json`; `tools/vendor-check.mjs` holds each to its hash (none is ever patched:
    the hub replaces only an unmodified client in a page). The pages are re-read at each milestone; a newer one is
    synced in with `tools/hub-sync.mjs --expect <sha>` and logged here.
  - **The engine release: my-3D2dge v0.108.11 at `d033d37c4378b04a646356f2cbfd095ebd7c0994`** (2026-11-20), the newest
    on its `main` when U0 closed (checked again then; no newer release). U1 vendors it; a newer one is taken mid-phase
    only for a fix this phase needs (`PLAN-52IN1.md` 3.1).
- **Proved** by `tools/vendor-check.mjs` (a byte added to a vendored hub file fails it; the file restored passes) and
  the vendored checker run from its new place on today's build: the same 10 ✗ and 3 ! as `PLAN-52IN1.md` 1.3.
- **Answered:** the plan's call. **Landed in:** U0.
- **Amended** 2026-11-29 (D60): the hub re-vendored as of michaelcrosato/52in1 `40dc02b` (2026-11-29), where only
  `languages.md` had moved; the versions are the same: AI Hub Session Protocol v1 with client **1.4.0**, AI Hub
  Catalogue v1, AI Hub Languages v1.

## D54 · 2026-11-28 · U1: the engine at v0.108.11; five patches carried, two retired for upstream's own, one new
- **Asked:** `PLAN-52IN1.md` U1: vendor the newest my-3D2dge (v0.108.11 at `d033d37`, D53), re-apply or retire the
  patches, move MOTOR over, and prove every merged mission and activity again.
- **Decided:**
  - **How the patches came across:** a three-way merge (`git merge-file --diff3`: the pristine v0.46.1, the patched
    v0.46.1, v0.108.11): 12 of the 19 hunks applied clean; the 15 conflicts were settled by hand, each keeping
    upstream's code and adding the patch's lines to it (upstream's shared keyboard, claimed pads and its Create +
    Options rule all kept beside patch 4's raw state). The walls' region was rewritten on upstream's own code, since
    upstream had grown its own visible-window scan (`_seen`) there.
  - **Retired:** patch 5 (`audio.bus`: upstream's own since v0.86.0, with a voice bus and 52in1's volumes) and patch 8
    (the weapon hook: upstream's `E.Humanoid.weapon(id, { draw })` since v0.89.0; MOTOR registers `gtm-gun` and
    `gtm-sword` with the built-in kinds' poses in `src/motor/actors/ped-rig.js`). Patch 1's `map.cutAt` hook too:
    upstream's `map.isFront` is a map's to replace (v0.52.0), and MOTOR's `cutFirst(map)` asks `cutAt` first.
  - **New:** patch 9: the session recorder keeps the page's own storage only (the prefixes the page names in
    `MY3D2DGE_SESSION_KEYS`, which the build writes into the page's first script: the game's
    `my3d2dge:GrandTheftMoto-5S:` keys, the record flag, this page's language choice), never `ai-hub:`, and a replay
    removes just those keys where it called `localStorage.clear()` (CAT-6).
  - **The engine's modules:** genre systems moved out of the core; the arcade cabinet's shooter kit names
    `@modules arcade`, so `engine/modules/arcade.js` is vendored and loaded after the engine in the page and in every
    headless loader (`MODULES` in `tools/build.mjs`). `engine/modules/dualsense.js` is vendored for U3.
  - **The look kept first:** the city's maps keep the wall light the game was drawn with
    (`light: E.V3.norm([-.6, -.8, 0])`; v0.57.0 made the default view-relative); a Humanoid rig gets a seed from its
    PedRig's phase, so its blinks never draw from `Math.random` (v0.89.0's own stream). Amended 2026-11-29 (U1's
    perf gate): the player's x-ray in ISO keeps its tint without a ring round it (`XRAY = { xray: { outline: null } }`
    in `src/motor/render/stage.js`): v0.108's default `r.xrayOutline` drew one unasked, the body tinted and copied five
    more times a frame (about 3% of the ISO gate, 10.42 ms against its 10.4); the hidden part's 45% see-through tint
    (v0.108's, for the checker) stays: it costs the same.
  - **Pad timing:** MOTOR reads the pads through patch 4's raw state, so v0.107.0's quarter-second hold on Create and
    v0.87.0's Options-under-Create rule don't reach its controls; U2 puts the hub's chord rule into MOTOR's bindings.
- **Proved** by `tests/unit/engine-patches.test.mjs` (16 tests, moved to the public names: `isFront`,
  `lights.refresh()`, the light in the wall cache's key), `tests/unit/engine-upstream.test.mjs` (the retired patches'
  replacements, through MOTOR's own code) and `tests/review/determinism/storage-session.test.mjs` (patch 9 in the built
  page); on the first run of the unit and sim suites three of 475 tests failed, all for moved names (the arcade's module,
  `isFront`, the cache's key), none for the simulation.
- **Answered:** the plan's calls. **Landed in:** U1.

## D55 · 2026-11-28 · U2: the page's card on the wall, the whole window at every shape, the hub's controller chord
- **Asked:** `PLAN-52IN1.md` U2: the catalogue's head (CAT-1, CAT-2), the whole window (CAT-4), the frame's rules
  (CAT-5, CAT-6, CAT-8, CAT-10), with the hub's checker in the gate.
- **Decided:**
  - **The head** opens as AI Hub Catalogue v1 gives it: `<meta charset>` at byte 63 (the Source Information comment,
    which GOAL.md wants in the HTML header, moved inside `<head>` after the tags), the card (`<title>` as
    `NAME — TAGLINE`, the description, `theme-color` `#ff7a2a` from MOTO's gradient, the inline icon) and the hub tags,
    from `src/about.js`'s `HUB`, one source as the Source Information is. Placeholders wait for the session client
    (U4) and the line list (U6). The values are the plan's (3.2): the description says isometric, where the wall's
    override says top-down.
  - **The hub's checker in `npm test`:** `tools/catalogue-gate.mjs` runs the vendored `catalogue-check.mjs --offline` on a
    package made from `dist/`; each problem left is owed by a named later milestone (hub:model and hub:effort, U7's
    stamp; the covers, U7; hub:session, U4; game-lines, U6; navigator.hid, U3), and one no longer reported fails the
    step too, so the list only shrinks. From 10 ✗ and 3 ! (1.3) it is 4 ✗ and 2 !, all owed.
  - **The whole window:** `expand`'s caps rise from 560 x 320 to 1800 x 1400. At 16:9 nothing changes (480 x 270 at
    1080p, the perf gate's shape); wider and taller windows show more city instead of bands, and a desktop window at a
    device scale of 1 keeps whole-number pixels (the engine's own rule), so odd shapes draw more pixels rather than
    blur. `tests/e2e/window.mjs` (an `npm test` step) asks the engine's screen at eleven shapes; `test:full` adds the UI
    audit at 21:9 and upright.
  - **The hub's chord in MOTOR's bindings** (CAT-8): MOTOR reads the pads raw (GTM-PATCH 4), where the engine's own
    Create hold doesn't reach, so `bindings._hubChord()` does the same: Create held back a quarter second, Create +
    Options the hub's and no one's, Options under a held Create no press. A tap of Create still opens photo mode, on
    release. PS stays locked out of rebinding. Amended 2026-11-29 (the raw readers): GTM-PATCH 4's activity clock and
    the attract mode's wake (`wokeBy`) read the pads by the same rule (`raw.pads[i].used`), so holding PS, or Create and
    Options, neither wakes the demo nor moves an idle clock (the title's, the kiosk's), here and on 52in1 alike; any
    other button still does, Create a quarter second late or as a tap is let go. A held-back Create still makes its pad
    the one in use, so its tap and the chord are read where they are held.
  - **The rest of the frame's rules hold already:** the arcade kit's "dialog" left with the upgrade (the new kit calls
    no `prompt`); `localStorage.clear()` left with GTM-PATCH 9; patch 9 itself no longer names the hub's prefix, which
    the checker reads as touching it; the smoke and the window test fail on a console error; nothing opens a window
    or navigates.
- **Proved** by `tests/unit/hub-head.test.mjs`, the catalogue step, `tests/e2e/window.mjs` (it fails at 2100 x 900 and
  every wider shape on the old caps: bands of 210 to 800 px), and three new input tests (failing without the chord).
- **Answered:** the plan's calls. **Landed in:** U2.
- **Amended** at U7, from the check of section 6: the gate hears a game frame's console in a session (CAT-10):
  `tests/e2e/hub-harness.mjs` fails a run on a console error, or an uncaught error or rejection, in a game frame, from
  before the frame has loaded (the vendored harness counts only uncaught errors after it); the hub's `aihub` and
  `aihub-seed` are held to reach nothing, in a session or out of one (CAT-9, `tests/sim/hub-params.test.mjs`).

## D56 · 2026-11-28 · U3: the player's volumes and the DualSense through 52in1's channel
- **Asked:** `PLAN-52IN1.md` U3: SET-1 to SET-4 (AI Hub Catalogue v1, *Settings and the DualSense*).
- **Decided:**
  - **Volumes (SET-1)** come with the engine: MOTOR's sounds all play through the engine's buses (its voices and
    sequencer on `sfx`, the radio and the score on `music`; nothing connects to the context's destination itself), and
    upstream's volume chain multiplies them by 52in1's Music and Sound effects (v0.108.0), again on `change`, never
    applying a master volume. The game's own volume settings still multiply.
  - **Rumble (SET-2)** stays the game's, scaled by the hub: inside 52in1 it goes by the Gamepad API (the hub's channel
    has no motors), on a page of its own by WebHID's report as L7 built it.
  - **The DualSense (SET-3):** `src/motor/input/hub-dualsense.js`'s `HubDualSense` wears `DualSenseHID`'s face, so
    `Haptics` drives either: inside 52in1 the light bar and the adaptive triggers go through
    `AIHubSettings.dualsense` (MOTOR's Sony-zone effects as the hub's `resist`, `weapon`, `vibrate`), each only while the
    player allows it there, only what changed; the player lights are the hub's (the seat); turned off, the triggers let
    go and the light bar goes back to the hub. `dualSenseFor(game)` never reads `navigator.hid` inside the hub. Upstream's
    `engine/modules/dualsense.js` does the same, but its `attach()` puts rows in the engine's `game.settings`, which the
    game doesn't use (D23): adapting MOTOR's own path cost less than moving the settings.
  - **The tag (SET-4):** `hub:dualsense` names `light bar, adaptive triggers, haptics`; the game's `gamepad` tag holds.
    The checker's warning that the page opens a controller itself stays, answered in `tools/catalogue-gate.mjs` (WebHID
    on the game's own page only).
  - `docs/QA-DUALSENSE.md` gets section 7b, for a person with the pad on 52in1.
- **Proved** by `tests/unit/hub-dualsense.test.mjs` (the effects' mapping; only changes sent, each flag honoured, the light
  bar given back; WebHID never read inside the hub; the rumble's path in and out of it) and
  `tests/unit/engine-upstream.test.mjs` (52in1's volumes on MOTOR's buses, and again on `change`).
- **Answered:** the plan's calls. **Landed in:** U3.
- **Amended** at U7, from the check of section 6 (SET-4, the whole game on any controller): npm test's English ledger
  walks every screen by pad at 720p, and now fails when the UI audit's own rules fail on that walk (the 10-foot rules,
  the safe area, texts over each other, the direction, page errors, the attract mode's cards), where it read the audit's
  result only for a message. A timeout in that walk (the attract mode's cards wait on the demo) is the audit's failure.

## D57 · 2026-11-29 · U4: 52in1's sessions, and Rampage, the parallel round
- **Asked:** `PLAN-52IN1.md` U4: SES-1 to SES-7 and SES-9 (AI Hub Session Protocol v1), section 3.3's parallel round.
- **Decided:**
  - **The client (SES-1):** `vendor/52in1-hub/session.js` (1.4.0) pasted unmodified by the build as the page's first
    script, right after `<meta charset>`; the session tags (SES-2) from `src/about.js` `HUB.session` and
    `HUB.multiplayer` (`parallel 1-4`; moments join at U5).
  - **MOTOR's layer** (`src/motor/hub/session.js`, generic): `HubSession` over `window.AIHub` (connect with every online
    mode the game's rounds offer, the round's seed and `rng(label)`, `ready()` once, `playing` from the hub's clock,
    `progress()` only a number and only while the round runs, `result()` once, time-up, end and leave heard, nothing
    after the end) and the `rounds` registry kind (`{ mode, pick(rng), score(R), stats(R) }`).
  - **Straight into the round (SES-3, SES-7):** with `AIHub.active` (the page's first line says), `main.js` opens the
    `session` scene whatever the link: no title, attract mode, kiosk, menu or prompt. It connects, sets `app.seed` to the
    round's (the world, its streams and the radio: SES-4), deals the round's job with `rng('round')` and goes into it.
    `connect()` answering null: the title, as on the game's own page. The play scene in a round holds the world still
    (the camera on the player's start, the place named) until `AIHub.time()` reaches 0, and again once it's over; no
    onboarding hints, photo mode, dev menu, nor the pause's QUIT THE JOB and QUIT TO TITLE (the hub's PS button
    leaves); the save store locked (and the client gives the round an empty storage of its own anyway). The pause, its
    settings and its help stay; the hub's clock runs on under it.
  - **Reports (SES-5):** the round's `score(R)` every step (the client sends the latest about once a second), the result
    once when its job ends (passed or failed, once begun), at once at the hub's time-up; on the hub's end the sound and
    the DualSense's extras stop and the world is held. **SES-6:** `leave` recorded (a parallel round needs nothing
    more); `fail()` when the round can't start.
  - **Rampage** (`src/game/rounds/rampage.js`) as section 3.3 proposed: one of the five MAYHEMs, dealt by the round's
    seed, from its skull with its weapon, against its own clock; the score its count (the MAYHEM's `count`, `need` and
    `label` now kept in its runtime data), stats its count and the seconds left. The card's howto now reads `WASD or
    left stick to move; mouse or right stick to aim; click or R2 to fire` (76): a rampage starts on foot with its
    weapon, so aiming says more than getting in, which the plan's draft named. Three minutes covers the longest
    (150 s, and its opening lines).
- **Proved** by `tests/unit/hub-session.test.mjs` (the layer on a stand-in client), `tests/sim/hub-round.test.mjs` (the
  game headless in a session: straight into a dealt MAYHEM, ready once, held in the countdown with the camera on its
  start, progress, one result at time-up and at the job's end with the bot, nothing after; two copies on one seed the
  same job and the same world, apart only through a player who plays otherwise; without a hub the title) and
  `tests/e2e/hub-harness.mjs` in `npm test` (52in1's harness, unmodified, as `hub-check` plays it: 1 and 2 players on
  `latency=150&jitter=50&loss=5`, and the host leaving: every check passes). The catalogue gate's owed `hub:session`
  is gone.
- **Answered:** the plan's calls; the howto as above. **Landed in:** U4.
- **Amended** after U4's review: the howto (and `hub:controls`) now say `mouse or L2+right stick to aim` (79): a session
  starts on the default scheme, MODERN, where the right stick turns the camera and aims only while L2 is held.
- **Amended** at U6's close, from a check of section 6 (each with its test, failing before its fix):
  - **The pause in a round:** it holds the player's own world while the hub's clock runs on (PLAN-52IN1.md 3.3), and
    nothing opens it before the hub's start or once the round is over, the engine's auto-pause on a blur included
    (`13a947d`). 52in1's own examples never pause in a round; HANDOFF leaves that to the owner.
  - **The page's address:** a round reads none of it (SES-4, `bdcaa13`): no deep link's switch (`?dev=1&district=`,
    `?load=`, `?time=`, `?weather=`, `?god=1`, `?view=`, ...) reaches its world or its player; `?lang=` and `?controls=`
    are the player's own and stay. A test plays a round with the mission bot through `__GTM_ROUND__ = { bot }`, set
    before the page's scripts, never by the address.
  - **fail() once:** MOTOR's `HubSession.fail()` sends once and nothing after it, nor after the hub's end (`ee0bbbb`).
- **Amended** at U7, from the check of section 6 (every rule of section 2 with its proof):
  - **fail() where the game can't start (SES-6, `0112428`):** inside a session, from the page's start until the round
    says ready(), an error that stops the game starting sends `AIHub.fail` once, naming what failed ("could not start:
    error in <where>: <message>"): one the engine reports through `game.fail` (its boot, its update and draw, its hooks;
    heard on `game.onError`, after any handler it had, which still runs first) and, in a browser, the window's uncaught
    error and unhandled rejection. MOTOR's `guardStart(game)` (`src/motor/hub/session.js`) does it, installed by
    `main.js` before `game.start` only when `hubClient()` is active; outside a session nothing is installed. After
    ready() an error is the engine's to report and the round goes on, as on the game's own page. The one fail is the
    client's, shared with `HubSession.fail`; nothing is sent after it (a session's `connect()` sends no hello and
    rejects, so the session scene shows its note) nor after the hub's end, which the client's record keeps whoever
    heard it. An opaque "Script error." (another origin's script: an extension's, since the game loads nothing from
    other sites) is not the game failing. Not covered: an error before `main.js` runs (the engine's own script, a page
    that can't be parsed), which would need a listener in the page ahead of the bundle; and a job's own set-up throwing,
    which MOTOR's mission runtime catches and fails as a job (the round then reports its result, as for any failed job).
  - **Evidence the check found missing, each a test:** the howto's form (SES-2, `tests/unit/hub-howto.test.mjs`: keys
    first, rows split by `;`, by the checker's own keycap rule, copied and held to its text); two copies of a moment on
    one seed playing the same world, and nothing drawn once a moment ends (SES-8, `tests/sim/moment-copies.test.mjs`).

## D58 · 2026-11-29 · U5: moments, ten stretches of the game, each played as it is
- **Asked:** `PLAN-52IN1.md` U5: SES-8 and SES-9 for moments (AI Hub Session Protocol v1, *Moments*): at least eight
  moments from different districts and with different verbs, the `moment` recipe and its test, each cleared by the bot
  on seeds 1-3 and failed by a player who does nothing, the harness in moments.
- **Decided:**
  - **The kind** (`src/motor/hub/moments.js`, generic): a moment names a stretch the game has, `from: [an activity or
    mission, its stage, a level]`, and plays that stage as it is (its setup places the player and the kit; its run
    gives the objectives, so the mission bot plays a moment from the stage's own hints), with on top: its set-up from
    `AIHub.rng(info.moment)` in a session (the world's seed off it), the stage's countdown held to the moment's
    seconds (or one of its own), `cleared(m)` clearing it by itself alone (by default, the stage's run ending),
    `failed(m)`, the stage's objective in the moment's words, `during(m)` for what the HUD reads, and every spoken line
    of the stretch passed by, nested ones too (it opens straight in). The plan's shape
    (`{ setup(m, rng), cleared, failed, hint }` with a hint of its own) gave way to this: playing the stretch's own run
    keeps the bot's hints and the HUD's readouts without writing either again. Each registers an activity of the new
    kind `moment` (never offered, never counted); the build reads the registry from the bundle run headless and writes
    one `hub:moment` tag each.
  - **Ten moments** (src/game/moments/), from three districts and eight verbs, the counts and seconds set from the
    mission bot's runs so it clears each with a third of the clock or more to spare on seeds 1-3:
    `zap-rats` defeat 20 s (six Rats; the bot 5-7 s), `saints-cars` hit 40 (two cars burning; 24), `boom-gangs`
    destroy 25 (six gang cars; 8-10), `nail-scrappers` shoot 30 (five trucks; 16-21), `flare-limos` destroy 35 (four
    limos; 13-18), `duster-rings` fly 30 (twelve rings; 18), `regatta-buoys` steer 40 (ten buoys; 27),
    `air-gates` race 45 (twelve gates; 22), `purse-snatcher` catch 15 (on foot, fists; 2-3), `loop-lap` race 45 (a
    lap of the Loop's two; 30-32). The candidates were checked against their stretches by a read-only design pass
    and then by the bot: `harbor-hustle` is out (the bot's lap takes 77-93 s, and one seed failed); `paramedic-run`
    and `vigilante` need a set-up that reaches into their stages' internals; a stunt jump (`loop-gap`) has no stage a
    moment can name (the stunts are free-roam data; the one jump stage is a reel's), so it would need a small stage of
    its own; `lose-the-heat` and `limo-bay` were not taken up. They wait, in HANDOFF. A published id is kept for good.
  - **Sessions:** `moments` is offered once five are registered (`hub:multiplayer` `parallel 1-4, moments 1-4`, and
    the moments card's own goal, howto and minutes); the session scene opens the welcome's moment, its set-up
    drawing from the hub; a moments round sends no progress and one `{ won, time }`, at its end or at the hub's
    time-up (cleared then only when won by lasting). The `rounds` interface became `progress(R)` and
    `result(R, { timeUp, time })` for both.
- **Proved** by `tests/unit/moments.test.mjs` (the checks, the verbs read from the vendored README, the stream, the
  report), `tests/recipes/moment.test.mjs` (one new file, end to end), `tests/sim/moments.test.mjs` (each moment opened
  straight in, no lines, its countdown, failed by an idle player, cleared by the bot on seed 1), the moments-mode test
  in `tests/sim/hub-round.test.mjs`, and 52in1's harness in moments at 1 and 2 players and with the host leaving in
  `npm test`; `test:full` plays every moment once through the harness and on seeds 1-3 through the mission bot.
- **Answered:** the plan's calls, with the moment shape and the list above. **Landed in:** U5.

## D59 · 2026-11-29 · U6: every word a line, resolved where it is drawn
- **Asked:** `PLAN-52IN1.md` U6, section 3.4, LNG-1 to LNG-7 (AI Hub Languages v1, *Building*).
- **Decided** (from a read-only design pass: five maps of the engine's language API, MOTOR's drawing, the content's
  and MOTOR's words and the saves; three designs judged and merged, kept in the session's notes):
  - **The rule:** the simulation holds ids, values and Lines (`{ line, vars }`, frozen plain data from MOTOR's
    `src/motor/text/lines.js`), never translated text; a Line becomes text only where it is drawn (MOTOR's pen and
    screens call `str()`) or sent to the hub, through `E.t` with its English as the fallback. The mission bot and the
    attract director key on `lineKey()` (a string's key is the string, a Line's its id and values), so a language can
    never steer the simulation; `tests/sim/lang-hash.test.mjs` plays the bot's scenarios in the three test languages
    against the English hash ledger.
  - **Where the words live:** a `*.lines.json` beside each module that shows them (`{ lines, notes, max, names, brief }`),
    imported and registered by it (`lines(json, prefix)` returns `T(local, vars)`); the build writes the page's
    `game-lines` block from the same files, the kits' files and the page's engine's own 260 lines. Headless, MOTOR loads
    the registry into the engine itself, in the language `?lang=` asks.
  - **The Critical rule** lives in `str()`: an empty, broken or missing translation, a dropped tag or a blank left open
    shows the English (MOTOR's own filler, which a test holds equal to `E.t`'s English); an id no file gives shows the id.
  - **Tags:** MOTOR's prompt tokens (`{onFoot:interact}`) pass through `E.t` and the test languages untouched (the engine
    leaves anything in braces), and MOTOR draws them as glyphs; lines move to the spec's `{key:<context>_<action>}` by the
    end of U6, which MOTOR's prompt parser learns.
  - **Developer text** (the Proving Ground, the dev menu and overlays, the tuning knobs, the Source Information and
    engine analysis) goes under `dev.` ids, which the translation step skips; the knobs register theirs from their
    own declarations.
  - **Kept out of the lines:** fields never drawn (a vehicle's `about`, the crew's `bio`, `role` and `outfitNames`, the
    street names), validators, logs and thrown errors, and the hub's own tags (it translates its card itself). The L
    stations keep their English names as identities (the transit compares them) and show a line.
  - **Open calls taken as recommended:** the engine's boot and failure words that are not lines are reported in
    FEEDBACK-FOR-ENGINE rather than patched; the engine's 260 lines are all merged (pruning them waits on LNG-7's
    measure); shop signs and billboards become lines, their brands in `names`; right to left mirrors text boxes,
    menus, prompts, subtitles, the phone and the map legend, never the world or the HUD's places.
  - **English stays as it was:** the English ledger (`tests/e2e/en-ledger.mjs`: every word the UI audit's pad walk draws,
    with its width and scale) and the hash ledger (`tests/sim/hash-ledger.test.mjs`) are held through every step.
- **Amended at U6's close (2026-11-29):**
  - **The tags stay MOTOR's.** The page's control tag `{key:jump}` is its example; what it asks is that the game fill a
    control tag with what does the action on the device in use, and that a translation copy every tag exactly (*Tags*,
    *Controls*). MOTOR's `{onFoot:interact}` does both, and names the binding's context too, which the same action
    needs (on foot and at the wheel). The move to `{key:<context>_<action>}` planned above is dropped: it would rewrite
    every prompt line and MOTOR's prompt parser for nothing a player or a translator sees.
  - **The radio's speakers:** a talk line is `{ who, say }`, each a Line (MOTOR's radio still reads a `NAME: ` prefix
    from text), so a call-in's caller and a DJ's station show in the player's language.
  - **The names lists as each move made them.** Each file's `names` came from the move that made it; making them agree
    from file to file is left (the owner, 2026-11-29: a translation runs once and its quality is not reviewed), noted
    in HANDOFF.
  - **LOWTOWN'S MOST WANTED** names each save's district: it showed LOWTOWN for every slot, a fault the move found; a
    save made in Ironside now reads IRONSIDE.
  - **Laid out by the font (P7):** MOTOR's 10-foot UI measures with `E.font` (`src/motor/text/measure.js`), never
    under the 5 x 7 font's own steps, so English stays where it was; it wraps between words in every script
    (`src/motor/text/wrap.js`) and mirrors its boxes right to left. The UI audit fails two texts drawn over each other
    and a text laid against its direction (`src/motor/ui/record.js`).
  - **The three walks** (LNG-5, `a68088c`): the UI audit's rules for each test language: in en-XA every text drawn is a
    whole line in its brackets (a cut or plain text is a line missing); in zh-XC no `?` the English lacks and no U+FFFD;
    in ar-XB, run with `--latin`, no Latin letter drawn (each letter of a line is drawn in Arabic, so a Latin one is text
    that never went through `E.t`). All three walk in `test:full`.
  - **The size (LNG-7):** `tools/lines-size.mjs` measures it: the page 4.4 MiB, 2,672 lines to translate (71,671 characters of English, the `dev.` lines left out), about 143 KB a language: 5.7 MiB with the hub's first set (9 languages), 8.1 MiB with its second (26 in all), 15.5 MiB with all 79, inside the catalogue's 25 MiB. Every one of the hub's language sets fits.
- **Answered:** the plan's calls, and the design's open questions as above. **Landed in:** U6.
- **Amended** at U7, from the check of section 6 (each with its test, failing before its fix):
  - **Amounts in the player's language (LNG-2):** D62.
  - **Capitals in the text's language (LNG-2, `ed52372`):** `up()` capitalised in the player's language whatever the
    text; a line shown in its English (none in the player's language, or the Critical rule's) now takes English capitals
    and one in the player's language theirs (Turkish i is İ), each Line inside it by its own. A translation word for
    word its English reads as English: the engine can't say whether a line is translated (FEEDBACK F8).
  - **Saves keep ids and numbers (LNG-6, `9940d00`):** the game wrote none but ids and numbers already; a save read now
    keeps them alone, whatever words an older or hand-edited one carried (a word where an id belongs falls back to the
    field's default). Every id the game has is held to the save's form (`SAVE_ID`), so none is dropped as a save loads.

## D60 · 2026-11-29 · The hub's pages re-read: 52in1 at `40dc02b`, where one page moved (Languages v1's *Checks*)
- **Asked:** the goal (a page that has moved past the plan wins, logged here; D52, D53): 52in1's `lib/hub/` read again
  against U0's copy (`37e2d82`) and vendored again; for each change, what it asks of a game and whether the game does
  it; what is small and safe done here, the rest listed.
- **Found** (michaelcrosato/52in1 `40dc02bf48f89004b900b96532e83e0b37d87521`, its `main` on 2026-11-29; four commits
  touch `lib/hub/` since `37e2d82`: `2822a33`, `b398cf1`, `d7f2e12`, `8ceb5a9`):
  - **Unchanged, byte for byte:** the client `session.js` (1.4.0), `harness.html`, `bridge.js`, `round.js`,
    `catalogue-check.mjs`, `README.md` (AI Hub Session Protocol v1), `catalogue.md` (AI Hub Catalogue v1) and the
    LICENSE keep their sha256. No protocol's version moved.
  - **`languages.md` (AI Hub Languages v1), *Checks* and *Choosing a model*** (`8ceb5a9`: the hub's call of 2026-11-29,
    a translation is made once and never reviewed): the back-translation is gone (a few of a language's longer lines
    put back into English, and the language kept out of the block when their meaning did not come back), and so is the
    advice to check a weaker language's work more closely; the notes on missing lines, names, writing system and
    length are now "noted, not rejected, and nobody reviews them". What a translation must be to be kept (valid JSON,
    the original's ids, its tags exactly, the plural forms its language needs) is unchanged, and so is *Building*, the
    part a game follows.
  - **A new page, `retrofit-catalogue.md`** (`2822a33`, its check step changed by `d7f2e12`): what 52in1's
    `scripts/retrofit.mjs run --catalogue` asks of the model that brings an older game on the wall up to Catalogue v1
    and Languages v1's *Building*. It asks nothing the three pages don't (the head; nothing from other sites, the
    game's own connections among them; every word a line in `game-lines`, shown through `t()`; the test languages,
    the translations read, `<html lang>`, a Language menu), and names two checks of 52in1's own, outside `lib/hub/`:
    `retrofit.mjs check --catalogue` (`checkCatalogue` in `scripts/lib/retrofit.mjs`: the checker's ✗, every
    non-`dev.` line's id in the code, and the code around `t()` found by its words) and `hub-check --lines` (the game
    at `?lang=en-XA`, 1280 × 800: every string drawn by a canvas's `fillText` or `strokeText` and the page's text, on
    the first screen, after Enter and Space and after Escape, failed where it is plain English).
- **Decided:**
  - **Vendored again at `40dc02b`** by `tools/hub-sync.mjs --expect`, its default `SHA` moved with it: `VERSION.json`'s
    commit and date and `languages.md`'s hash are the only changes. D53's versions line is amended, not rewritten.
  - **`retrofit-catalogue.md` is not vendored,** as U0 left `retrofit.md`, `retrofit-moments.md`,
    `retrofit-settings.md`, `companion.js` and `examples/` (all in `lib/hub/` at `37e2d82` already): it is 52in1's tool
    for its own older games, not a page the game follows, and the game comes in at U8 as a new build by `pnpm ingest`,
    not by a retrofit.
  - **What each change asks, and where the game stands:**
    - *No back-translation:* nothing of a game; it is the hub's translating step. **Done already:** nothing here relied
      on it. What keeps a broken line off the screen is LNG-4's Critical rule (`str()`, D59;
      `tests/unit/lines.test.mjs`), unchanged. With length noted and read by nobody, a long translation is the
      layout's to hold, and it does: boxes grow with their text, lines wrap between words and long infos go in pages
      (U6 P7), and the walks in the test languages (`tools/ui-audit.mjs --lang`) fail a stop where text runs past its
      box or over another. **Done in this commit:** `tests/unit/hub-vendor.test.mjs` pins the vendored hub to
      `40dc02b`, hub-sync's default to it, this entry and D53's amendment to it, and *Checks* as it now reads.
    - *Choosing a model for the weaker languages:* nothing of a game. **Left** to U8 step 3, the owner's (HANDOFF): with
      no back-translation, a language a model garbles goes in as it comes back, so the languages and the model chosen
      there are the only guard.
    - *`retrofit.mjs check --catalogue`* (run here on today's `dist/index.html`, from a scratch clone of 52in1 at
      `40dc02b`): every line shown by the code, the three test languages, `game-translations` read and `<html lang>`
      set all pass; 2 problems: `no hub:model` (owed: U7's stamp) and "no Language menu ... (Intl.DisplayNames)", a
      false report: the game's Language menu (`src/motor/ui/menus.js` `languageRows`, D59) names each language by the
      engine's `E.lang.name`, which reaches `Intl.DisplayNames` as `Intl[k]` with `k` `'DisplayNames'` (`LANG_INTL`),
      a spelling the check's pattern misses. **Left**, 52in1's (HANDOFF): the check runs only in a retrofit, which the
      game never goes through; nothing changes here to please a pattern.
    - *`hub-check --lines`* (replayed here once on `dist/index.html`: its walk and 52in1's own `plainText`): no errors
      and no plain English, because it sees no word of the game's at all: MOTOR draws its pixel font from a bitmap and
      calls `fillText` only for a letter the font lacks, and the page has no text of its own. **Done already,** and
      more strictly, by the game's own walks: `tools/ui-audit.mjs --lang ar-XB --latin` fails a stop on any Latin
      letter left on the screen outside a key's pill (D59).
    - *The retrofit's pick:* `retrofit.mjs pick --catalogue` lists every game on the wall whose page the checker fails,
      and the wall's `gta25-index.html` (`main`'s build from before this phase, with no `hub:` tags) is one. The pass
      paused on 2026-11-29 picks by model, and neither its file's name nor its override names one, so that pass
      leaves it out.
      **Left** for the owner (HANDOFF): until U8's build replaces it, a retrofit of that page would be overtaken.
- **Proved** by `tests/unit/hub-vendor.test.mjs` (2 of its 4 tests fail on the copy at `37e2d82`: the pin and *Checks*;
  all 4 pass after), `tools/vendor-check.mjs` (52in1's hub @ `40dc02b`, client 1.4.0, 9 files), and the catalogue step
  and the vendored checker on `dist/index.html`, the same before and after (4 problems, each owed or answered; 114
  checks, 1 failed: `hub:model`, U7's).
- **Answered:** the goal's rule; the calls above are this entry's. **Landed in:** after U6's layout, before U7.

## D61 · 2026-11-29 · U1-U6 close together, on one `test:full` on the head; a gate the harness's timers fail is run again
- **Asked:** PLAN-52IN1.md 0 and 4 close each milestone with `npm run test:full` passing alone on its last commit.
- **Decided:** U1 to U6 close together, on one `test:full` run alone on the head after U6's last commit, its evidence in
  each milestone's PROGRESS row. Why: the machine is shared and one full run takes hours; each milestone's last commit
  was followed by fixes in its own area (U2's resize, U4's round, U5's harness), so a run on the old commit would prove
  a build since replaced; and every step of `test:full` covers all six. A `npm test` that fails only in 52in1's harness
  with a moment's results past its grace on the poor network (HANDOFF: the harness's timers, not the game) is run
  again on the same tree before anything is committed, and the failed run is recorded in the commit's PROGRESS line.
- **Answered:** the plan's process, by this entry. **Landed in:** U6's close.
- **Amended** at U7: `test:full` ran alone on `8d7f8ff` (U6's close and U7's docs): 47 of its 48 steps passed (the
  first run stopped at two hours, the most a background command may run here, in the mission bot, 43 steps passed;
  the rest were run one by one as the runner runs them, on the same tree); the bot campaign was left for the next run.
  The check of section 6 that followed found two rules not held, SES-6 (U4) and LNG-2 (U6), and two more held with a
  gap (LNG-2's capitals, LNG-6's reading of older saves), and five held without a whole proof; their fixes and tests
  changed code U4 and U6 built. So U1 to U7 close together, on one `test:full` alone on the PR's head after them, run in
  parts by the runner itself (`tools/test-run.mjs --from` and `--to`, `2fb6c1c`), each part alone on the machine.

## D62 · 2026-11-30 · Amounts go to their lines as numbers; what isn't an amount stays text
- **Asked:** the check of `PLAN-52IN1.md` section 6, LNG-2 (AI Hub Languages v1, *Numbers, dates and controls*:
  "format them in the player's language with `Intl.NumberFormat`"; "Numbers that aren't amounts: pass a year, a code
  or a room number as text"). U6 (`f9d8577`) had kept the English by handing about sixty amounts to their lines as text
  (`String(n)`), so no language wrote them its own way, and the English didn't group them either ($12500 on the HUD
  beside a shop's $12,500).
- **Decided:** an amount (money, a price, a count, a score, seconds counted, a share in per cent) goes to its line as a
  number, and `E.t` writes it in the language of the line shown. MOTOR's `src/motor/text/lines.js` adds `num(n, {
  places })` and `num(d, { sign: true })`, plain data a Line's blanks may hold, which `str()` writes (0.0%, 61.5 s,
  +5), and `amount(n)` for a number drawn in no line (the HUD's and the weapon wheel's rounds, a slider's value); both
  write in the player's language, a test language in its source's.
- **What isn't an amount stays text:** a slot's, a turbine's, a level's or a save's day number, a version, a code, the
  clock and the play time, a radio frequency, the arcade cabinet's zero-padded counter, and a position: "k of n"
  (Parcel 2 of 5, a wave, the checkpoint ahead, a page, a place on the board) is a position; "done of need" (RINGS 3/8,
  MOTO TOKEN 3/100, a checklist's 4/12) is a count, and goes as numbers. `dev.` text keeps its raw values.
- **The English that changed, on purpose:** an amount of 1,000 or more is grouped, as the page writes it: the HUD's
  cash ("DEX $12,500"), a shop's price pop ("-$1,500"), a reward ("+$2,600"), a property's card ("PAYS $1,200 EVERY
  MIDNIGHT"), a stunt's points ("1,500 PTS"), rounds over 999 ("30 / 1,050"). Under 1,000 every string reads as before;
  no stop of the English ledger draws one, so it stands as recorded. The widest checked ($999,999,999 and 100 / 99,899
  rounds) fits at every HUD size. CONTENT-GUIDE gives the rule.
- **Known, for later:** the 5 x 7 font has no U+202F or U+00A0 (French's and Russian's group separators), so such an
  amount of 1,000 or more is drawn in the device's font, as any letter the pixel font lacks (FEEDBACK F8); a line not
  yet translated shows English words around the player's number format (no line mixes the two, and the hub translates
  every line at once); in a language whose digits aren't Latin by default, amounts take its digits and positions keep
  Latin ones.
- **Proved** by `tests/unit/numbers.test.mjs` (German loaded: the HUD's cash, a price and a count read 12.500; in
  English 12,500; failing before) and `tests/unit/lines.test.mjs` (num and amount in English, German and ar-XB, the
  Critical fallback). **Landed in:** `d533ac7`.

## D63 · 2026-11-30 · U8 begun on the owner's go-ahead: merged and on 52in1 as it stands, English only
- **Asked:** the owner, 2026-11-30, while the campaign's stall was being found: commit, push, merge and deploy to
  52in1 what there is. Asked which languages go in with it (52in1's own rule translates a game in the commit that
  brings it), the owner chose English only for now.
- **Decided:** the PR is merged to `main` and the package of `6a10e82` goes onto 52in1 by its own rules, with no
  translations: the game shows its English in every language until the owner asks for them (`translate.mjs --games`
  and `--catalogue gta25-index`, as 52in1's CLAUDE.md gives it, noted in 52in1's HANDOFF). The bot campaign's stall
  (97.4%, PROGRESS) is fixed after it, in its own commit, with the campaign run again.
- **A new build on 52in1 replaces the old** (52in1's `docs/nightly-import.md`, *A new build of a game on the wall*;
  the page wins over PLAN-52IN1.md 3.2's "the older a click away"): its import never adds a build to a game it finds on
  the wall, so the old build and its strip come out first (git history keeps them), the new one lands as
  `games/gta25-index-v2.html` under the game's slug, keeps the old build's date, its override keeps only what the new
  page doesn't change, and its strip is the package's covers.
- **Answered:** the owner, in this session. **Landed in:** U8.
