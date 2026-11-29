// Credits & About (PLAN.md 8.18): the Source Information block, then, apart, the engine analysis in brief, then the
// engine's credit with its MIT notice, then the game's own. One source for these words: src/about.js (the page's header
// comment and README.md carry the same). Their lines: credits.lines.json (U6), the game's and the engine's credits
// under credits., the Source Information and the engine analysis, developer text, under dev.about. (the translation
// step skips them); the MIT licence is shown as it is written, in English, in every language: its lines under
// dev.about.licence., which the translation step skips too (a line all the same, so a test language shows it as one:
// en-XA's brackets, LNG-5). about.js's own words are registered under the same ids as the file's, so the two can never
// say different things (lines() throws as this loads).
import { docScreen, lines, str } from '../../motor/index.js';
import { SOURCE_INFO, ENGINE_SUMMARY, ENGINE_CREDIT, GAME_CREDIT, GAME } from '../../about.js';
import LINES from './credits.lines.json' with { type: 'json' };

const under = p => ({ lines: Object.fromEntries(Object.entries(LINES.lines).filter(([id]) => id.startsWith(p + '.'))) });
const T = lines(under('credits'), 'credits', 'credits.lines.json'), D = lines(under('dev.about'), 'dev.about', 'credits.lines.json');   // (its words: credits.lines.json, U6)
const each = (list, id) => Object.fromEntries(list.map((t, i) => [`${id}.${i + 1}`, t]));
lines({ lines: { 'credits.game': GAME.title, ...each(GAME_CREDIT, 'credits.game'), 'credits.engine.1': ENGINE_CREDIT[0] } }, 'credits', 'src/about.js');
lines({ lines: { ...each(SOURCE_INFO.map(r => r[1]), 'dev.about.info'), ...Object.fromEntries(SOURCE_INFO.map((r, i) => [`dev.about.info.${i + 1}.label`, r[0]])), ...each(ENGINE_SUMMARY, 'dev.about.engine'), ...each(ENGINE_CREDIT.slice(1), 'dev.about.licence') } }, 'dev.about', 'src/about.js');

export function creditsScreen(o = {}) {
  // (the sections as text, str() as the screen opens: MOTOR's docScreen capitalises its headings and labels and wraps
  // its paragraphs by their words)
  return docScreen({ id: 'credits', title: T('title'), full: !!o.full, tapBack: o.tapBack, sections: [
    { title: str(D('info')), rows: SOURCE_INFO.map((r, i) => [str(D(`info.${i + 1}.label`)), str(D(`info.${i + 1}`))]) },
    { title: str(D('engine')), lines: ENGINE_SUMMARY.map((t, i) => str(D(`engine.${i + 1}`))) },
    { title: str(T('engine')), lines: [str(T('engine.1')), ...ENGINE_CREDIT.slice(1).map((t, i) => str(D(`licence.${i + 1}`)))] },   // (the licence as it is written)
    { title: str(T('game')), lines: GAME_CREDIT.map((t, i) => str(T(`game.${i + 1}`))) },
  ] });
}
