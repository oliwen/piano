// One order through everything: eight chapters, each ending in a concert where the app is your band
import { strands } from './levels.js';
import { lessons } from './lessons.js';
import { isLearned, current, dueReview } from './progress.js';
import { midi } from './music.js';

// In a concert, score is your part, chords is the band's (one or two a bar, - for silence), and lead is a tune the band plays on top
const twice = text => `${text} | ${text}`;
const MORNING = o => `q G${o}/5 E${o}/3 D${o}/2 | C${o}/1 D${o}/2 E${o}/3 | G${o}/5 E${o}/3 D${o}/2 | q C${o}/1 e D${o}/2 E${o}/3 D${o}/2 E${o}/3 | q G${o}/4 E${o}/2 G${o}/4 | A${o}/5 E${o}/2 A${o}/5 | G${o}/5 E${o}/3 D${o}/2 | hd C${o}/1`;
export const chapters = [
  { id: 'c-first', title: 'First notes', can: 'find your way around the keys and read your first notes in both hands',
    levels: ['i-black', 't-five-r', 'e-two', 'r-treble', 'r-treble-time', 't-five-l', 'r-bass', 'p-question'],
    song: { title: 'Mary Had a Little Lamb (American nursery song)', bpm: 84, style: 'pop', chords: 'C | C | G | C | C | C | G | C',
      score: { rh: 'q E4/3 D4/2 C4/1 D4/2 | E4/3 E4/3 h E4/3 | q D4/2 D4/2 h D4/2 | q E4/3 G4/5 h G4/5 | q E4/3 D4/2 C4/1 D4/2 | E4/3 E4/3 E4/3 E4/3 | D4/2 D4/2 E4/3 D4/2 | w C4/1' } } },
  { id: 'c-hands', title: 'Two hands', can: 'play with both hands and keep a tune going over long notes',
    levels: ['t-five-both', 'r-bass-time', 'e-three', 'r-switch', 'p-clair', 'r-skips', 'p-lightly'],
    song: { title: 'When the Saints Go Marching In (traditional)', bpm: 92, style: 'pop', chords: 'C | C | C | C | C | C | C | G | C | C | C | F | C | C | G | C',
      score: {
        rh: 'q r C4/1 E4/3 F4/4 | w G4/5 | q r C4/1 E4/3 F4/4 | w G4/5 | q r C4/1 E4/3 F4/4 | h G4/5 E4/3 | C4/1 E4/3 | w D4/2 | q r E4/3 E4/3 D4/2 | hd C4/1 q C4/1 | h E4/3 q G4/5 G4/5 | w F4/4 | q r r E4/3 F4/4 | h G4/5 E4/3 | C4/1 D4/2 | w C4/1',
        lh: 'w C3/5 | C3/5 | C3/5 | C3/5 | C3/5 | C3/5 | C3/5 | G3/1 | C3/5 | C3/5 | C3/5 | F3/2 | C3/5 | C3/5 | G3/1 | C3/5' } } },
  { id: 'c-rhythm', title: 'Rhythm and colour', can: 'play soft and loud, build chords, and read short and dotted notes',
    levels: ['t-touch', 'r-bass-skips', 'e-chords', 'p-light', 'i-five', 'r-together', 'r-eighths', 'p-ode'],
    song: { title: 'Jingle Bells (James Pierpont)', bpm: 92, style: 'pop', chords: 'C | C | C | C | F | C | G | G | C | C | C | C | F | C | G | C',
      score: {
        rh: 'q E4/3 E4/3 h E4/3 | q E4/3 E4/3 h E4/3 | q E4/3 G4/5 qd C4/1 e D4/2 | w E4/3 | q F4/4 F4/4 qd F4/4 e F4/4 | q F4/4 E4/3 E4/3 e E4/3 E4/3 | q E4/3 D4/2 D4/2 E4/3 | h D4/2 G4/5 | q E4/3 E4/3 h E4/3 | q E4/3 E4/3 h E4/3 | q E4/3 G4/5 qd C4/1 e D4/2 | w E4/3 | q F4/4 F4/4 qd F4/4 e F4/4 | q F4/4 E4/3 E4/3 e E4/3 E4/3 | q G4/5 G4/5 F4/4 D4/2 | w C4/1',
        lh: 'w C3/5 | C3/5 | C3/5 | C3/5 | F3/2 | C3/5 | G3/1 | G3/1 | C3/5 | C3/5 | C3/5 | C3/5 | F3/2 | C3/5 | G3/1 | C3/5' } } },
  { id: 'c-chords', title: 'Chords', can: 'move smoothly between C, G, Am and F, and play from chord names',
    levels: ['t-scale-r', 'e-inversions', 'p-largo', 'e-quality', 'p-close', 'i-minor', 'p-chords'],
    song: { title: 'City Lights', by: 'Written for this app. You play the chords, and the band plays the tune.', bpm: 76, style: 'bass', chords: 'C | G | Am | F | C | G | F | C',
      lead: 'q r C5 D5 E5 | hd D5 q B4 | q r C5 D5 E5 | w C5 | q r E5 F5 G5 | hd G5 q D5 | qd F5 e E5 q D5 C5 | w C5',
      score: { chords: 'C | G | Am | F | C | G | F | C', rh: 'h C4+E4+G4/135 C4+E4+G4/135 | B3+D4+G4/125 B3+D4+G4/125 | C4+E4+A4/125 C4+E4+A4/125 | C4+F4+A4/135 C4+F4+A4/135 | C4+E4+G4/135 C4+E4+G4/135 | B3+D4+G4/125 B3+D4+G4/125 | C4+F4+A4/135 C4+F4+A4/135 | w C4+E4+G4/135' } } },
  { id: 'c-places', title: 'All over the keys', can: 'play scales, move your hand and follow a tune across a whole octave',
    levels: ['t-scale-l', 'r-g', 'e-four', 'p-twinkle', 'r-high', 't-contrary', 'p-grace'],
    song: { title: 'Joy to the World (Lowell Mason, after Handel)', bpm: 88, style: 'pop', chords: 'C G | C | C G | C | F | G | C | C | C | C | C | C | C | G | G | C | C | C G | C',
      score: { rh: 'h C5/5 qd B4/4 e A4/3 | hd G4/2 q F4/1 | h E4/3 D4/2 | hd C4/1 q G4/2 | hd A4/3 q A4/3 | hd B4/4 q B4/4 | hd C5/5 q C5/5 | q C5/5 B4/4 A4/3 G4/2 | qd G4/2 e F4/1 q E4/2 C5/5 | C5/5 B4/4 A4/3 G4/2 | qd G4/5 e F4/4 q E4/3 E4/3 | E4/3 E4/3 E4/3 e E4/3 F4/4 | hd G4/5 e F4/4 E4/3 | q D4/2 D4/2 D4/2 e D4/2 E4/3 | hd F4/4 e E4/3 D4/2 | q C4/1 h C5/5 q A4/3 | qd G4/2 e F4/1 q E4/3 F4/4 | h E4/3 D4/2 | w C4/1' } } },
  { id: 'c-pedal', title: 'Flowing with the pedal', can: 'change the pedal cleanly and let a left hand flow under a melody',
    levels: ['r-low', 't-pedal', 'p-river', 'e-six', 'r-f', 'p-canon', 'p-ballad'],
    song: { title: 'Morning Mood (after Grieg)', by: 'Change the pedal on beat 1 of every bar. In bar 9 the tune moves down an octave.', bpm: 88, style: 'roll', chords: twice('C | C | Am | Am | Em | Am | G | C'),
      score: { time: 3, rh: `${MORNING(5)} | ${MORNING(4)}` } } },
  { id: 'c-black', title: 'Black keys and minor', can: 'play in G major and A minor, with black keys along the way',
    levels: ['t-parallel', 'r-dotted', 'i-all', 'p-greensleeves', 't-g-major', 'p-minuet', 'e-intervals'],
    song: { title: 'In the Hall of the Mountain King (after Grieg)', by: 'Start on tiptoe, and get louder as you go.', bpm: 66, style: 'pop', chords: 'Am | B A# | Am | C | Am | B A# | Am | Am',
      score: { rh: 'e A4/1 B4/2 C5/3 D5/4 E5/5 C5/3 q E5/5 | e D#5/4 B4/2 q D#5/4 e D5/4 A#4/2 q D5/4 | e A4/1 B4/2 C5/1 D5/2 E5/3 C5/1 E5/3 A5/5 | G5/4 E5/2 C5/1 E5/2 h G5/4 | e A4/1 B4/2 C5/3 D5/4 E5/5 C5/3 q E5/5 | e D#5/4 B4/2 q D#5/4 e D5/4 A#4/2 q D5/4 | e A4/1 B4/2 C5/1 D5/2 E5/3 C5/1 E5/3 A5/5 | q E5/5 C5/3 h A4/1' } } },
  { id: 'c-together', title: 'Everything together', can: 'play against the beat, take big leaps and carry a whole song with two hands',
    levels: ['t-broken', 'r-together-half', 'p-offbeat', 'p-clouds'],
    song: { title: 'Auld Lang Syne (Scottish folk tune)', bpm: 80, style: 'roll', chords: '- | G | D | G | C | G | D | C D | G | G | D | G | C | G | D | C D | G',
      score: { key: 'G',
        rh: 'hd r q D4/1 | qd G4/2 e G4/2 q G4/2 B4/4 | qd A4/3 e G4/2 q A4/3 B4/4 | qd G4/1 e G4/1 q B4/2 D5/4 | hd E5/5 q E5/5 | qd D5/5 e B4/4 q B4/4 G4/2 | qd A4/3 e G4/2 q A4/3 B4/4 | qd G4/2 e E4/1 q E4/1 D4/1 | hd G4/3 q E5/5 | qd D5/5 e B4/4 q B4/4 G4/2 | qd A4/3 e G4/2 q A4/3 E5/5 | qd D5/5 e B4/4 q B4/4 D5/5 | hd E5/5 q E5/5 | qd D5/5 e B4/4 q B4/4 G4/2 | qd A4/3 e G4/2 q A4/3 B4/4 | qd G4/2 e E4/1 q E4/1 D4/1 | w G4/3',
        lh: 'w r | h G2/5 D3/1 | D3/1 A2/4 | G2/5 D3/1 | C3/2 G2/5 | G2/5 D3/1 | D3/1 A2/4 | C3/2 D3/1 | w G2/5 | h G2/5 D3/1 | D3/1 A2/4 | G2/5 D3/1 | C3/2 G2/5 | G2/5 D3/1 | D3/1 A2/4 | C3/2 D3/1 | w G2/5' } } },
];

export const path = chapters.flatMap(c => c.levels.map(id => strands.flatMap(s => s.levels).find(l => l.id === id)));
export const strandOf = level => strands.find(s => s.levels.includes(level));
// What a chapter holds, in order. A lesson stands before the first level that needs it.
export function contents(chapter) {
  const first = l => path.find(x => l.before.includes(x.id)).id;
  return chapter.levels.flatMap(id => [...lessons.filter(l => first(l) === id).map(lesson => ({ lesson })), { level: path.find(l => l.id === id) }]);
}
const complete = (s, c) => c.levels.every(id => s.learned[id]);
export const chapterNow = s => chapters.find(c => !complete(s, c));
export const concertReady = s => chapters.find(c => complete(s, c) && !s.concerts[c.id]?.done);

// The next five levels on the path are open, so there is always a mix but no part runs far ahead
export const openLevels = s => path.filter(l => !isLearned(s, l)).slice(0, 5);
export function nextIn(s, strand) {
  const next = openLevels(s).find(l => strand.levels.includes(l));
  if (next || strand.id !== 'improvising') return next || (chapterNow(s) ? undefined : current(s, strand.levels));
  // There is always room for making something up
  return strand.levels.findLast(l => isLearned(s, l));
}
// Today's parts in path order. Each is five minutes at most, so the end is always in sight.
export function partsToday(s, today) {
  const done = s.days[today]?.blocks || {}, at = x => { const l = nextIn(s, x); return l && !isLearned(s, l) ? path.indexOf(l) : path.length; };
  const parts = strands.filter(x => done[x.id] || nextIn(s, x) || dueReview(s, x.levels, today));
  return parts.sort((a, b) => !!done[b.id] - !!done[a.id] || at(a) - at(b)).map(x => ({ strand: x, level: nextIn(s, x), done: !!done[x.id], minutes: Math.min(5, x.minutes) }));
}

// ----- the band -----
const triad = name => { const root = midi(`${name.replace('m', '')}2`), [a, b, c] = [root, root + (name.endsWith('m') ? 3 : 4), root + 7]; return { root, tones: [a, b, c].map(n => 48 + (n % 12)).sort((x, y) => x - y) }; };
// Every note the band plays: { midi, beat, beats, v }. It leaves out keys you play yourself.
export function band(song, built, lead = []) {
  const { time } = built, out = [], yours = new Set(built.notes.map(n => n.midi));
  const add = (midi, beat, beats, v) => out.push({ midi, beat, beats, v });
  song.chords.split('|').forEach((bar, b) => {
    const names = bar.trim().split(/\s+/), size = time / names.length;
    names.forEach((name, i) => {
      if (name === '-') return;
      const { root, tones } = triad(name), at = b * time + i * size, last = b === built.bars - 1;
      if (last || song.style === 'bass') { add(root, at, size, 50); if (last) tones.forEach(n => add(n, at, size, 40)); return; }
      if (song.style === 'roll') { [root, ...tones, tones[1], tones[0], tones[1], tones[2]].slice(0, size * 2).forEach((n, k) => add(n, at + k / 2, k ? 0.5 : 1.5, k ? 36 : 48)); return; }
      for (let k = 0; k < size; k++) if (k % 2) tones.forEach(n => add(n, at + k, 0.5, 38)); else add(k % 4 ? root + 7 : root, at + k, 1, 52);
    });
  });
  lead.forEach(n => add(n.midi, n.beat, n.beats, 60));
  return out.filter(n => !yours.has(n.midi));
}
