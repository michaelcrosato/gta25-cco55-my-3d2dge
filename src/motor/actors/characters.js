// The characters registry (PLAN.md 8.11): def('characters', id, spec) for every protagonist (and, later, the named
// cast). A character is data: its name, its looks (outfits: PedRig looks), its ability, where it starts and what it
// carries, the colour the UI marks it with, and its switch vignette (where it is found, a pose and a line).
// short (the HUD's name) is the name's first word in capitals when the name is text; a name given as a Line (U6) is
// never cut or capitalised here, so a spec with one gives its short too (else the HUD shows the whole name)
import { declare } from '../core/registry.js';
import { shape } from '../core/schema.js';

declare('characters', shape({
  name: { type: 'string', req: true }, short: { type: 'string', def: s => (typeof s.name === 'string' ? s.name.split(' ')[0].toUpperCase() : s.name) },
  role: { type: 'string', def: '' }, color: { type: 'string', def: '#ffe066' },
  outfits: { type: 'array', req: true }, outfitNames: { type: 'array', def: [] },
  ability: { type: 'string', def: '' }, protagonist: { type: 'boolean', def: false },
  start: { type: 'object', def: { poi: 'safehouse', weapons: ['fists'], ammo: {} } },
  vignette: { type: 'object', def: null }, bio: { type: 'string', def: '' },
}));
