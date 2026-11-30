// GRAND THEFT MOTO: the entry point. It makes the game and the app (MOTOR's shared pieces), imports every content
// module (they register themselves), and starts the scene named by the deep link (#title by default; kiosk devices
// start in the attract mode; inside a 52in1 session, the round's: scenes/session.js). Nothing here touches the DOM, so the same bundle runs headless in Node for the tests.
import './motor/core/prelude.js';   // (first: the deterministic Math, D33; the page has run it before the engine already)
import * as MOTOR from './motor/index.js';
import { E, all, readLinks, route, installHandle, expose, createApp, wrapScenes, hubClient, guardStart, lines, str } from './motor/index.js';
import { GAME } from './about.js';
import { CONTENT_FILES } from 'virtual:content';
import LINES from './main.lines.json' with { type: 'json' };
const T = lines(LINES, 'boot');   // (its words: main.lines.json, U6)

const links = readLinks(), parts = route(links.hash);
const game = new E.Game({ canvas: 'screen', res: 'ps1', expand: { maxW: 1800, maxH: 1400 }, view: 'iso', menu: false, corner: false, id: GAME.id });
// (inside a 52in1 session only: an error that stops the game starting, before the round says ready(), tells the hub
// once, AIHub.fail, instead of leaving it waiting: SES-6. Outside one nothing is installed)
if (hubClient()) guardStart(game);
const H = installHandle(game);
const app = createApp({ game, links });
expose('content', CONTENT_FILES);
expose('motor', MOTOR);   // MOTOR's whole API on the console handle (tools, tests, the dev menu)

const scenes = wrapScenes(app, all('scenes'));
// (inside a 52in1 session, straight into the round, whatever the link: PLAN-52IN1.md U4; the page's first line says so)
const scene = hubClient() ? 'session' : scenes[parts[0]] ? parts[0] : app.kiosk ? 'attract' : 'title';
game.start({ scenes, scene, data: { route: parts }, boot: { title: GAME.title, messages: [str(T('paving')), str(T('lights'))] } });   // (the boot screen's lines, as text: the engine shows them as given)
if (links.query.get('view') && game.views.includes(links.query.get('view'))) game.setView(links.query.get('view'));   // ?view=iso|top|side7
H.ready = true;
