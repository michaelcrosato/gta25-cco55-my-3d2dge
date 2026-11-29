// The field guide (PLAN.md 8.18: Help, a page a topic): what a new player needs and nothing a manual would hold back.
// Glyph tokens show the player's own buttons ({onFoot:interact}: △, Y or E), each in the context it belongs to. Its
// words: guide.lines.json (U6), a topic's title and its paragraphs (guide.<topic>, guide.<topic>.1 ...).
import { lines, str } from '../../motor/index.js';
import LINES from './guide.lines.json' with { type: 'json' };
const T = lines(LINES, 'guide');   // (its words: guide.lines.json, U6)

// a topic: its title (text when it is read: MOTOR's guide capitalises it, as the list and the page show it) and its n
// paragraphs, Lines
const topic = (id, n) => ({ get title() { return str(T(id)); }, lines: Array.from({ length: n }, (_, i) => T(`${id}.${i + 1}`)) });
export const GUIDE = [topic('basics', 3), topic('foot', 3), topic('driving', 3), topic('fighting', 3), topic('law', 3), topic('crew', 3), topic('jobs', 3), topic('views', 3), topic('saving', 2)];
