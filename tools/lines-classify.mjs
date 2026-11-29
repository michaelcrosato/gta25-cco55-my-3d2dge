// The content's words, told from its ids (PLAN-52IN1.md U6, D59): each string literal and template in a file of
// src/game, its context (the property key it is the value of, or the call and argument it is passed to, climbing
// through arrays, ternaries, ||/??, '+' joins, templates, arrow bodies, returns and .toUpperCase()), and its class:
//   id      : ids, keys, enum tokens, colours, key codes, block maps, paths (never a line);
//   visible : words a player reads (a line);
//   dev     : developer text (the Proving Ground, knob labels, bench checks, console and errors: a dev. line or none).
// Read from U6's map of the game's words (2,362 visible strings in src/game, 263 of them reviewed by hand); used by
// tools/lines-move.mjs and kept in step with what it moves.
// ---- areas
export function area(rel) {
  const r = rel.replace(/^src\/game\//, '');
  if (/^proving\/|^districts\/proving\/|^scenes\/proving\.js$|^districts\/hello\//.test(r)) return 'dev:proving';
  if (r.startsWith('missions/')) return 'missions';
  if (r.startsWith('activities/') || r.startsWith('arcade/') || r.startsWith('rounds/')) return 'activities';
  if (r.startsWith('stunts/') || r.startsWith('collectibles/')) return 'stunts+tokens';
  if (r.startsWith('events/')) return 'events';
  if (r.startsWith('reels/')) return 'reels';
  if (r.startsWith('moments/')) return 'moments';
  if (/^districts\/[^/]+\/landmarks\.js$/.test(r)) return 'landmarks';
  if (r.startsWith('districts/')) return 'districts';
  if (r.startsWith('interiors/')) return 'interiors';
  if (r.startsWith('radio/')) return 'radio';
  if (r.startsWith('vehicles/')) return 'vehicles';
  if (r.startsWith('weapons/')) return 'weapons';
  if (r === 'gangs.js' || r === 'peds/gangs.js') return 'gangs';
  if (r.startsWith('peds/') || r.startsWith('characters/')) return 'peds+crew';
  if (r === 'economy.js') return 'economy';
  if (r === 'crimes.js' || r === 'police.js') return 'crimes+police';
  if (r === 'save.js' || r === 'tune.js') return 'save+tune';
  if (r.startsWith('ui/')) return 'ui';
  if (r.startsWith('scenes/')) return 'scenes:' + r.slice(7, -3);
  return 'other';
}

// ---- contexts
const VISIBLE_KEYS = new Set(['name', 'text', 'label', 'title', 'brief', 'lines', 'sub', 'lost', 'caption', 'about', 'djLines', 'reason',
  'talk', 'billboards', 'shopNames', 'artist', 'legend', 'body', 'goal', 'outfitNames', 'shows', 'line', 'done', 'meet', 'after', 'bio',
  'damaged', 'where', 'yes', 'no', 'hud', 'info', 'objective', 'unit', 'jingle', 'dj', 'help', 'note', 'verb', 'prompt', 'say', 'msg',
  'message', 'toast', 'card', 'cards', 'choices', 'heading_text', 'tip', 'tips', 'credit', 'credits', 'value', 'right', 'left', 'top_text',
  'enterCar', 'carjack', 'mount', 'breakIn', 'wrecked', 'busted', 'time', 'cash', 'full', 'have', 'none', 'wanted', 'mission', 'down',
  'busy', 'same', 'unknown', 'road', 'wet', 'grass', 'sand', 'oil', 'ice', 'deep', 'water', 'saints', 'rats', 'gnomes', 'cortez',
  'retiree', 'brute', 'saint', 'zephyr', 'why', 'stations', 'desc', 'hint', 'fail', 'win', 'subtitle', 'header', 'footer', 'confirm',
  'question', 'answer', 'options', 'intro_text']);
// keys whose string value is an id / enum / look (checked before VISIBLE_KEYS when the value is a lowercase token)
const ID_KEYS = new Set(['id', 'kind', 'color', 'weapons', 'face', 'zones', 'tag', 'blocks', 'style', 'roof', 'cloth', 'floor', 'def', 'role',
  'tags', 'palette', 'surface', 'gang', 'top', 'side', 'pants', 'hairs', 'wall', 'vehicle', 'arch', 'district', 'builds', 'class', 'coat',
  'model', 'outfits', 'hair', 'select', 'near', 'align', 'requires', 'faction', 'sleeves', 'driver', 'stones', 'radio', 'horn', 'item',
  'phone', 'plays', 'boot', 'belt', 'mark', 'idles', 'view', 'at', 'colors', 'chain', 'dir', 'icon', 'timeOfDay', 'codes', 'poi', 'from',
  'shape', 'build', 'outfit', 'base', 'music', 'dark', 'light', 'classes', 'form', 'views', 'slot', 'drive', 'ads', 'projectile', 'sound',
  'what', 'shop', 'beats', 'setup', 'hoodMap', 'gangs', 'vehicles', 'axis', 'mortar', 'hi', 'lo', 'speck', 'filler', 'unlock', 'targets',
  'turf', 'skin', 'kit', 'rhythm', 'pose', 'pattern', 'hq', 'rival', 'grunt', 'enforcer', 'roots', 'roles', 'property', 'interior', 'times',
  'surfaces', 'route', 'knob', 'freq', 'genre', 'wave', 'cat', 'scene', 'shutters', 'owner', 'run', 'tow', 'ability', 'to', 'via',
  'crossing', 'chase', 'driveBy', 'backdrop', 'zone', 'mode', 'prop', 'source', 'bot', 'fire', 'weather', 'trim', 'tool', 'opens', 'gate',
  'hoods', 'flee', 'clip', 'racers', 'boss', 'bat', 'level', 'scale', 'intro', 'verse', 'chorus', 'bridge', 'update', 'bg', 'tint',
  'safehouse', 'hospital', 'police', 'a', 'b', 'c', 'beyond', '@', 'deck', 'door', 'paint', 'amount', 'follow', 'passengers', 'shoot',
  'outline', 'current', 'map', 'active', 'key', 'gold', 'silver', 'bronze', 'border', 'station', 'cause', 'depthColor', 'state', 'wing',
  'type', 'seed', 'clock', 'actor', 'act', 'event', 'on', 'glyph', 'font', 'board', 'oneway', 'spawn', 'look', 'cell', 'lane', 'gear',
  'heading', 'lamp', 'mood', 'track', 'song', 'bus', 'hold', 'assist', 'way', 'plan', 'giver', 'giverAt', 'path', 'href', 'src', 'ammo',
  'glass-heights', 'ironside', 'lowtown', 'sfx', 'anim', 'pick', 'pin', 'kindOf', 'tier', 'when']);
// calls: callee -> 'id' (all args ids), 'visible' (string args visible), or { arg: index -> kind }
const CALLS = {
  'm.say': 'visible', 'mm.say': 'visible', 'm.objective': 'visible', 'mm.objective': 'visible', 'm.failIf': 'visible', 'mm.failIf': 'visible',
  'm.fail': 'visible', 'mm.fail': 'visible', 'P.text': 'visible', 'P.title': 'visible', 'P.holdPrompt': 'visible', 'P.width': 'visible',
  'font.text': 'visible', 'font.width': 'visible', 'E.font.text': 'visible', '?.pop': 'visible', 'pop': 'visible', 'this.pop': 'visible',
  'body.push': 'visible', 'go': 'visible', 'sneak': 'visible', 'moment': 'visible', 'walk': 'visible', 'until': 'visible', 'drive': 'visible',
  'fly': 'visible', 'wave': { 2: 'visible' }, 'door': 'visible', 'hookOp': 'visible', 'grab': 'visible', 'saveAtDoor': 'visible', 'stopAt': { 0: 'visible', 2: 'visible' },
  'douse': 'visible', 'drop': 'visible', 'stopped': 'visible', '?._start': 'visible', 'this._start': 'visible', 'toast': 'visible',
  'subtitle': 'visible', 'm.toast': 'visible', 'm.card': 'visible', 'm.note': 'visible', 'm.hint': 'visible', 'm.tip': 'visible',
  'm.subtitle': 'visible', 'm.choose': 'visible', 'm.choice': 'visible', 'm.ask': 'visible',
  'L': { 1: 'visible' }, 'K': { 1: 'visible' }, 'NS': { 4: 'visible' }, 'EW': { 4: 'visible' }, 'paint': { 1: 'visible' },
  'stand': 'id', 'def': 'id', 'get': 'id', 'all': 'id', 'm.one': 'id', 'mm.one': 'id', 'm.place': 'id', 'ensure.vehicle': 'id',
  'ensure.ped': 'id', 'spawn.vehicle': 'id', 'spawn.ped': 'id', 'spawn.prop': 'id', 'spawn.pickup': 'id', 'm.as': 'id', 'm.tagged': 'id',
  'mm.tagged': 'id', 'm.enter': 'id', 'm.adopt': 'id', 'mm.adopt': 'id', 'BUS.emit': 'id', 'BUS.on': 'id', 'BUS.mute': 'id', 'BUS.unmute': 'id',
  'expose': 'id', 'query.get': 'id', 'seat': 'id', 'pick': 'id', 'both': 'id', 'B': 'id', 'C': 'id', 'G': 'id', 'W': 'id', 'Q': 'id',
  'wall': 'id', 'pair': 'id', 'look': 'id', 'rng.pick': 'id', 'defMission': 'id', 'defActivity': 'id', 'defReel': 'id', 'defMoment': 'id',
  'm.view': 'id', 'mm.view': 'id', 'm.on': 'id', 'mm.on': 'id', 'gun': 'id', 'ammo': 'id', 'brick': 'id', 'neon': 'id', 'rect': 'id',
  'stucco': 'id', 'E.hex': 'id', 'metal': 'id', 'stone': 'id', 'shed': 'id', 'marble': 'id', 'glass': 'id', 'm.kill': 'id', 'm.truce': 'id',
  'mm.truce': 'id', 'm.weather': 'id', 'm.music': 'id', 'spot': 'id', 'human.update': 'id', 'm.at': 'id', 'm.interior': 'id', 'm.garaged': 'id',
  'm.reach': 'id', 'm.switchTo': 'id', 'm.chase': 'id', 'm.stash': 'id', 'respect': 'id', 'branch': 'id', 'along': 'id', 'm.protect': 'id',
  'tap': 'id', 'B.tap': 'id', 'Z.tap': 'id', 'B.down': 'id', 'B.codeValue': 'id', 'spawnDummy': 'id', 'fund.add': 'id', 'city.poi': 'id',
  'C.poi': 'id', 'doorRing': 'id', 'input.pressed': 'id', 'toggles.has': 'id', 'posts': 'id', 'collar': 'id', 'barrels': 'id', 'p.hold': 'id',
  'game.go': 'id', 'game.setView': 'id', 'RNG.stream': 'id', 'm.collect': 'id', 'm.curb': 'id', 'ring': 'id', 'm.pay': 'id', 'mm.ally': 'id',
  'm.ally': 'id', 'm.follow': 'id', 'car': 'id', 'cityZone': 'id', 'F.spawn': 'id', 'a.bus': 'id', 'playSong': 'id', 'settingRows': 'id',
  'views.context': 'id', 'leave': 'id', 'compose': 'id', 'band.addColorStop': 'id', 'drawGlyph': 'id', 'glyphWidth': 'id', 'rows': 'id',
  'lens': 'id', 'lamp': 'id', 'wheel': 'id', 'tyre': 'id', 'm.standDown': 'id', 'mm.crewPed': 'id', '?.open': 'id', '?.raise': 'id',
  'm.clearSpot': 'id', 'm.marker': 'id', 'stalls': 'id', 'standing': 'id', 'weather.set': 'id', 'fleet.spawn': 'id', 'makeBody': 'id',
  'tag.startsWith': 'id', 'R.fail': 'id', 'R.quit': 'id', '?.write': 'id', 'phoneIcon': 'id', 'cityFor': 'id', 'document.getElementById': 'id',
  'document.querySelector': 'id', 'document.createElement': 'id', 'W.clear': 'id', 'w.set': 'id', 'inv.select': 'id', 'wanted.set': 'id',
  'openPause': 'id', '?.sort': 'id', 'S.rng': 'id', 'px.disc': 'id', 'px.rect': 'id', 'P.fill': 'id', 'stripes': 'id', 'g.createPattern': 'id',
  '?.includes': 'id', '?.filter': 'id', '?.indexOf': 'id', '?.reduce': 'id', '?.find': 'id', '?.map': 'id', 'rampageMoment': { 0: 'id', 1: 'id' },
  'rampage': 'id', 'saint': 'id', 'job': { 0: 'id', 2: 'id' }, 'labZone': { 0: 'id' }, 'setting': 'id', 'Array.from': 'id', 'm.spawn': 'id',
  '?.toLocaleString': 'id', 'price.toLocaleString': 'id', 'fund.toLocaleString': 'id', 'TARGET.toLocaleString': 'id', '?.padStart': 'id',
  '?.split': 'id', '?.join': 'id', 'r.join': 'id', 'problems.join': 'id', '?.replace': 'id', 'id.replace': 'id', 'k.replace': 'id',
  '?.repeat': 'id', '?.fill': 'id', 'String': 'id', 'Object.defineProperty': 'id', '?.test': 'id', 'ensure': 'id', 'P': { 1: 'dev' },
  'm.remove': 'id', 'm.spawnAt': 'id', 'transit': 'id', 'Q.get': 'id', 'parse': 'id', 'm.gate': 'id', 'gate': 'id',
  'knob': { 0: 'dev', 1: 'id', 2: 'dev', 7: 'dev' }, 'console.warn': 'dev', 'console.log': 'dev', 'console.error': 'dev', 'Error': 'dev', 'S.fail': 'dev', 'lines.push': 'dev',
  'checks.map': 'dev', 'sliders.map': 'dev', 'empty.push': 'dev', 'bad.unshift': 'dev', 'bench': 'dev', 'check': 'dev',
};
const DEV_KEYS = new Set(['check', 'note_dev']);

// value shapes
const COLOR = /^(#[0-9a-fA-F]{3,8}( [a-z]+)?|rgba?\(.*\)|hsla?\(.*\))$/;
const KEYCODE = /^(Key[A-Z]|Digit\d|Numpad|Arrow(Up|Down|Left|Right)|Pad\d+|Backquote|Bracket(Left|Right)|Shift(Left|Right)?|Control(Left|Right)?|Alt(Left|Right)?|Space|Enter|Escape|Tab|Backspace|Minus|Equal|Comma|Period|Slash|Semicolon|Quote|Backslash)$/;
const IDTOKEN = /^[a-z0-9_.:\-/@#$%*+]+$/;   // lowercase token, no spaces (incl. 'saints_holy_rollers', 'club-chrome-door', 'x.x.x.')

function nameOfCallee(c) {
  if (c.type === 'Identifier') return c.name;
  if (c.type === 'MemberExpression') {
    const p = c.property.name ?? c.property.value ?? '?';
    let o = c.object;
    const on = o.type === 'Identifier' ? o.name : o.type === 'ThisExpression' ? 'this' : o.type === 'MemberExpression' ? (o.property.name ?? '?') : '?';
    return on + '.' + p;
  }
  if (c.type === 'ChainExpression') return nameOfCallee(c.expression);
  return '?';
}
function keyName(k) { return k.type === 'Identifier' ? k.name : k.type === 'Literal' ? String(k.value) : '?'; }

export function contextOf(node, parents) {
  // climb through value-preserving wrappers
  let child = node, upper = false, glued = false;
  for (let i = parents.length - 1; i >= 0; i--) {
    const p = parents[i];
    switch (p.type) {
      case 'ArrayExpression': case 'ConditionalExpression': case 'LogicalExpression': case 'ParenthesizedExpression': case 'SpreadElement':
      case 'ChainExpression': case 'AwaitExpression': case 'YieldExpression': case 'SequenceExpression':
        if (p.type === 'ConditionalExpression' && p.test === child) return { ctx: 'test', upper, glued };
        child = p; continue;
      case 'BinaryExpression':
        if (p.operator === '+') { glued = true; child = p; continue; }
        if (['===', '!==', '==', '!=', 'in', 'instanceof'].includes(p.operator)) return { ctx: 'cmp', upper, glued };
        return { ctx: 'op', upper, glued };
      case 'TemplateLiteral': glued = true; child = p; continue;
      case 'MemberExpression':
        if (p.object === child) {
          const call = parents[i - 1], prop = p.property.name;
          if (call && call.type === 'CallExpression' && call.callee === p) {
            if (prop === 'toUpperCase') { upper = true; child = call; i--; continue; }
            if (['toLowerCase', 'trim', 'padEnd', 'padStart', 'concat', 'slice', 'repeat'].includes(prop)) { child = call; i--; continue; }
            return { ctx: 'method:' + prop, upper, glued };   // ('x'.split(...), arr.includes(...) on a literal array)
          }
          return { ctx: 'member', upper, glued };
        }
        return { ctx: 'index', upper, glued };   // (obj['key'])
      case 'ArrowFunctionExpression': if (p.body === child) { child = p; continue; } return { ctx: 'param', upper, glued };
      case 'ReturnStatement': {   // up to the function, then on
        let j = i - 1; while (j >= 0 && !/Function/.test(parents[j].type)) j--;
        if (j < 0) return { ctx: 'top', upper, glued };
        i = j; child = parents[j]; continue;
      }
      case 'FunctionExpression': case 'FunctionDeclaration': child = p; continue;
      case 'Property': if (p.value === child) return { ctx: 'key:' + keyName(p.key), upper, glued }; return { ctx: 'propkey', upper, glued };
      case 'MethodDefinition': return { ctx: 'key:' + keyName(p.key), upper, glued };
      case 'PropertyDefinition': return { ctx: 'key:' + keyName(p.key), upper, glued };
      case 'ObjectExpression': child = p; continue;
      case 'CallExpression': case 'NewExpression': {
        const name = nameOfCallee(p.callee), arg = p.arguments.indexOf(child);
        return { ctx: 'call:' + name, arg, upper, glued };
      }
      case 'AssignmentExpression': return { ctx: 'assign:' + (p.left.type === 'MemberExpression' ? (p.left.property.name ?? '?') : p.left.name ?? '?'), upper, glued };
      case 'VariableDeclarator': return { ctx: 'var:' + (p.id.name ?? '?'), upper, glued };
      case 'SwitchCase': return { ctx: 'case', upper, glued };
      case 'ImportDeclaration': case 'ExportNamedDeclaration': case 'ExportAllDeclaration': case 'ImportExpression': return { ctx: 'import', upper, glued };
      case 'ExpressionStatement': return { ctx: 'stmt', upper, glued };
      case 'UnaryExpression': return { ctx: 'unary', upper, glued };
      case 'TaggedTemplateExpression': return { ctx: 'tagged', upper, glued };
      default: return { ctx: 'other:' + p.type, upper, glued };
    }
  }
  return { ctx: 'top', upper, glued };
}

export function classify(r) {
  const v = r.text, t = v.trim(), dev = r.area.startsWith('dev');
  if (!t || !/[A-Za-z]/.test(t)) return 'id';
  if (r.ctx === 'import' || r.ctx === 'cmp' || r.ctx === 'case' || r.ctx === 'index' || r.ctx === 'propkey' || r.ctx === 'test') return 'id';
  if (COLOR.test(t) || KEYCODE.test(t)) return 'id';
  const k = r.ctx.startsWith('key:') ? r.ctx.slice(4) : null;
  if (k === 'blocks' || k === 'rhythm' || k === 'intro' || k === 'verse' || k === 'chorus' || k === 'bridge' || k === 'heading' || k === 'face' || k === 'clip' || k === 'codes') return 'id';
  // reviewed overrides
  if (k === 'verb' && /^src\/game\/moments\//.test(r.file)) return 'id';          // (the session protocol's VERB list: an id)
  if (k === 'reason' && IDTOKEN.test(t)) return 'id';
  if (r.ctx === 'var:GAME_ID') return 'id';
  if (k === 'role' && r.file === 'src/game/characters/crew.js') return dev ? 'dev' : 'visible';
  if (/\?dev=|\?selftest=/.test(t)) return 'dev';
  const text = () => dev ? 'dev' : 'visible';
  if (r.ctx.startsWith('call:')) {
    const c = CALLS[r.ctx.slice(5)];
    const kind = typeof c === 'string' ? c : c && typeof c === 'object' ? (c[r.arg] || null) : null;
    if (kind === 'dev') return 'dev';
    if (kind === 'id') return 'id';
    if (kind === 'visible') return text();
  }
  if (/^[A-Z]$/.test(t) || /^[a-z]+[A-Z][A-Za-z0-9]*$/.test(t)) return 'id';
  if (k && DEV_KEYS.has(k)) return IDTOKEN.test(t) ? 'id' : 'dev';
  if (k && VISIBLE_KEYS.has(k) && !(IDTOKEN.test(t) && ID_KEYS.has(k))) {
    if (IDTOKEN.test(t) && !r.tpl && ['name', 'label', 'title', 'text', 'sub', 'lines'].indexOf(k) < 0) return 'id';
    return text();
  }
  if (k && ID_KEYS.has(k)) return IDTOKEN.test(t) || !/\s/.test(t) ? 'id' : (r.unsure = true, text());
  if (IDTOKEN.test(t)) return 'id';
  if (/^[A-Z][a-z]+(_[A-Z][a-z]+)+$/.test(t)) return 'id';   // ('Dance_Loop': a clip name)
  r.unsure = true;   // (prose in an unlisted context: reviewed by hand, all player text or dev text by area)
  return text();
}
