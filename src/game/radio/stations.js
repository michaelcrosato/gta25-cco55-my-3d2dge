// Lowtown's six stations (PLAN.md 9.9, 19): their music made by MOTOR's composer from each genre and a seed, their DJs'
// lines, their ads and their jingles; LOWDOWN TALK's call-ins over a bed. Words only (subtitles): the radio has no
// voices. All original: the ads mock Lowtown's own businesses. SURF CITY and VELVET (HANDOFF L4) bring genres of their
// own (def('genres')): surf rock's twang and drive, and a lounge's brushed swing. Its words are lines (U6), but for
// the ones that name who says them ("PHIL: ...", "CALLER: ...", a DJ's "WHEELZ: ..."): MOTOR's radio reads a line's
// speaker from its text, and a Line it shows as the station's or its DJ's own, so those stay text for now.
import { def, lines } from '../../motor/index.js';
import LINES from './stations.lines.json' with { type: 'json' };
const T = lines(LINES, 'radio.stations');   // (its words: stations.lines.json, U6)

const ADS = {
  kwiklux: { name: T('ad.kwiklux.name'), lines: [T('ad.kwiklux.1'), T('ad.kwiklux.2'), T('ad.kwiklux.3')] },
  boombox: { name: T('ad.boombox.name'), lines: [T('ad.boombox.1'), T('ad.boombox.2')] },
  chapel: { name: T('ad.chapel.name'), lines: [T('ad.chapel.1'), T('ad.chapel.2'), T('ad.chapel.3')] },
  gutterball: { name: T('ad.gutterball.name'), lines: [T('ad.gutterball.1'), T('ad.gutterball.2')] },
  general: { name: T('ad.general.name'), lines: [T('ad.general.1'), T('ad.general.2')] },
  leadfarm: { name: T('ad.leadfarm.name'), lines: [T('ad.leadfarm.1'), T('ad.leadfarm.2')] },
  marina: { name: T('ad.marina.name'), lines: [T('ad.marina.1'), T('ad.marina.2')] },
  burger: { name: T('ad.burger.name'), lines: [T('ad.burger.1'), T('ad.burger.2')] },
};
for (const [id, ad] of Object.entries(ADS)) def('radioAds', id, ad);

def('stations', 'crash', { name: T('crash.name'), freq: '101.1', dj: T('crash.dj_name'), genre: 'synth-punk', color: '#ff5a3a', seed: 101,
  songs: [{ title: T('crash.song.1.title'), artist: T('crash.song.1.artist') }, { title: T('crash.song.2.title'), artist: T('crash.song.2.artist') }, { title: T('crash.song.3.title'), artist: T('crash.song.3.artist') }],
  djLines: [T('crash.dj.1'), T('crash.dj.2'), T('crash.dj.3'), 'CRASH FM: music to total your car to.'],
  ads: ['boombox', 'leadfarm'], jingle: T('crash.jingle') });
def('stations', 'wheelz', { name: T('wheelz.name'), freq: '88.8', dj: T('wheelz.dj_name'), genre: 'boom-bap', color: '#ffd23a', seed: 888,
  songs: [{ title: T('wheelz.song.1.title'), artist: T('wheelz.song.1.artist') }, { title: T('wheelz.song.2.title'), artist: T('wheelz.song.2.artist') }, { title: T('wheelz.song.3.title'), artist: T('wheelz.song.3.artist') }],
  djLines: [T('wheelz.dj.1'), T('wheelz.dj.2'), 'WHEELZ: we bring the bass, you bring the trunk.', T('wheelz.dj.4')],
  ads: ['gutterball', 'kwiklux'], jingle: T('wheelz.jingle') });
def('stations', 'neon', { name: T('neon.name'), freq: '85.0', dj: T('neon.dj_name'), genre: 'synthwave', color: '#ff6ad8', seed: 850,
  songs: [{ title: T('neon.song.1.title'), artist: T('neon.song.1.artist') }, { title: T('neon.song.2.title'), artist: T('neon.song.2.artist') }, { title: T('neon.song.3.title'), artist: T('neon.song.3.artist') }],
  djLines: [T('neon.dj.1'), T('neon.dj.2'), T('neon.dj.3'), 'NEON DRIVE: the long way home.'],
  ads: ['chapel', 'general'], jingle: T('neon.jingle') });
def('stations', 'lowdown', { name: T('lowdown.name'), freq: '1210 AM', dj: T('lowdown.dj_name'), genre: 'talk', color: '#8ad0ff', seed: 1210,
  talk: [
    ['PHIL: You\'re on LOWDOWN TALK. Go ahead, caller.', 'CALLER: The Lawn Gnomes moved my mailbox. Again.', 'PHIL: Did you move it back?', 'CALLER: It moved back by itself. Phil, I\'m scared.'],
    ['PHIL: Today\'s topic: are the Chrome Saints a gang or a car club?', 'CALLER: They blessed my hubcaps, Phil.', 'PHIL: Then they\'re a church. Next caller.'],
    ['CALLER: Why does the drawbridge go up every three hours?', 'PHIL: So the boats feel included. Next.'],
    ['PHIL: A listener asks: is the bank safe? Folks, it\'s a bank. Nothing is safe.', 'CALLER: My cousin works there. He says the vault hums.', 'PHIL: Your cousin should see a doctor.'],
    ['CALLER: There\'s a man in a mime suit on Dock Road.', 'PHIL: Is he doing anything?', 'CALLER: He\'s doing everything, Phil. Silently.'],
    ['PHIL: The Harbor Rats say the docks are theirs. The docks say nothing. Docks never do.', 'PHIL: Stay low, Lowtown. Back after this.'],
  ],
  djLines: [T('lowdown.dj.1')], ads: ['general', 'chapel', 'kwiklux'], jingle: T('lowdown.jingle') });

def('genres', 'surf-rock', { bpm: [154, 170], scale: 'mixo', roots: ['E', 'A', 'D'], progs: [[0, 3, 4, 3], [0, 6, 3, 4], [0, 0, 3, 4]],
  bass: { wave: 'triangle', rhythm: 'x.x.x.x.x.x.x.x.', vol: .2 },
  drums: { intro: 'k.......s.......', verse: 'k.h.s.h.k.k.s.h.', chorus: 'k.hks.hsk.hks.hh', bridge: 'k...s...k...s.s.' },
  lead: { wave: 'square', lo: 64, hi: 83, rhythm: ['xxxxx.x.', 'x.xxx.xx', 'xx.xxx..'], leap: 2, vol: .09 },
  keys: { wave: 'pulse', kind: 'stab', vol: .05 }, form: [['intro', 2], ['verse', 8], ['chorus', 8], ['verse', 8], ['chorus', 8], ['bridge', 4], ['chorus', 8], ['outro', 2]] });
def('genres', 'lounge', { bpm: [112, 124], scale: 'dorian', roots: ['F', 'C', 'G', 'D'], progs: [[1, 4, 0, 0], [0, 5, 1, 4], [3, 2, 1, 4]],
  bass: { wave: 'triangle', rhythm: 'x..x..x.x..x..x.', vol: .24, low: true },
  drums: { intro: 'h...h...h...h...', verse: 'k..h.hk.s..h.h..', chorus: 'k..h.hk.s.hh.hk.', bridge: 'h.h.h.h.h.h.h.h.' },
  lead: { wave: 'sine', lo: 65, hi: 79, rhythm: ['x...x.x.', '.x..x...', 'x.x...x.'], leap: 2, vol: .11 },
  keys: { wave: 'triangle', kind: 'chord', vol: .05 }, swing: true, form: [['intro', 4], ['verse', 8], ['chorus', 8], ['verse', 8], ['bridge', 4], ['chorus', 8], ['outro', 4]] });

def('stations', 'surf', { name: T('surf.name'), freq: '97.3', dj: T('surf.dj_name'), genre: 'surf-rock', color: '#3ad8c8', seed: 973,
  songs: [{ title: T('surf.song.1.title'), artist: T('surf.song.1.artist') }, { title: T('surf.song.2.title'), artist: T('surf.song.2.artist') }, { title: T('surf.song.3.title'), artist: T('surf.song.3.artist') }],
  djLines: [T('surf.dj.1'), T('surf.dj.2'), T('surf.dj.3'), T('surf.dj.4')],
  ads: ['marina', 'burger'], jingle: T('surf.jingle') });
def('stations', 'velvet', { name: T('velvet.name'), freq: '92.1', dj: T('velvet.dj_name'), genre: 'lounge', color: '#c89aff', seed: 921,
  songs: [{ title: T('velvet.song.1.title'), artist: T('velvet.song.1.artist') }, { title: T('velvet.song.2.title'), artist: T('velvet.song.2.artist') }, { title: T('velvet.song.3.title'), artist: T('velvet.song.3.artist') }],
  djLines: [T('velvet.dj.1'), T('velvet.dj.2'), T('velvet.dj.3'), 'VELVET: smooth enough to drive to, slow enough to get away with.'],
  ads: ['chapel', 'burger', 'marina'], jingle: T('velvet.jingle') });

