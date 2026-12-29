// Every level teaches one skill. A step is a tempo (bpm) plus, for pieces, which hands play.
const at = (...bpms) => bpms.map(bpm => ({ bpm }));
const FIVE_R = 'q C4/1 D4/2 E4/3 F4/4 | G4/5 F4/4 E4/3 D4/2 | C4/1 D4/2 E4/3 F4/4 | G4/5 E4/3 h C4/1';
const FIVE_L = 'q C3/5 D3/4 E3/3 F3/2 | G3/1 F3/2 E3/3 D3/4 | C3/5 D3/4 E3/3 F3/2 | G3/1 E3/3 h C3/5';
const SCALE_R = 'q C4/1 D4/2 E4/3 F4/1 | G4/2 A4/3 B4/4 C5/5 | C5/5 B4/4 A4/3 G4/2 | F4/1 E4/3 D4/2 C4/1';
const SCALE_L = 'q C3/5 D3/4 E3/3 F3/2 | G3/1 A3/3 B3/2 C4/1 | C4/1 B3/2 A3/3 G3/1 | F3/2 E3/3 D3/4 C3/5';

export const technique = [
  { id: 't-five-r', title: 'Five fingers, right hand', steps: at(60, 76, 92), score: { rh: FIVE_R },
    tips: ['Sit so your forearms are level with the keys.', 'Curve your fingers as if holding a small ball, and keep your wrist loose.', 'Let each key come up just as the next one goes down.'] },
  { id: 't-five-l', title: 'Five fingers, left hand', steps: at(60, 76, 92), score: { lh: FIVE_L },
    tips: ['The little finger starts here. Keep it curved, not flat.', 'Rest the fingers that aren’t playing on their keys.'] },
  { id: 't-five-both', title: 'Five fingers, hands together', steps: at(50, 63, 76), score: { rh: FIVE_R, lh: FIVE_L },
    tips: ['Your hands use opposite fingers on the same note. Go slowly enough to feel each pair.', 'Listen for the two notes landing as one sound.'] },
  { id: 't-touch', title: 'Soft, then loud', steps: at(60, 72), score: { rh: FIVE_R }, check: 'dynamics',
    tips: ['Play the first two bars softly and the last two loudly.', 'For loud notes, let the weight of your arm fall into the key. Don’t hit it.', 'The speed of the key makes the volume, so soft means slow.'] },
  { id: 't-scale-r', title: 'C major scale, right hand', steps: at(56, 69, 84), score: { rh: SCALE_R },
    tips: ['After finger 3, pass your thumb under to F.', 'Start moving the thumb early, while finger 2 plays.', 'Keep your elbow still. The hand glides sideways.'] },
  { id: 't-scale-l', title: 'C major scale, left hand', steps: at(56, 69, 84), score: { lh: SCALE_L },
    tips: ['After the thumb on G, cross finger 3 over to A.', 'Keep the hand quiet as it crosses. No twist in the wrist.'] },
  { id: 't-contrary', title: 'Scale in opposite directions', steps: at(50, 60, 72),
    score: {
      rh: 'q C5/1 D5/2 E5/3 F5/1 | G5/2 A5/3 B5/4 C6/5 | C6/5 B5/4 A5/3 G5/2 | F5/1 E5/3 D5/2 C5/1',
      lh: 'q C4/1 B3/2 A3/3 G3/1 | F3/2 E3/3 D3/4 C3/5 | C3/5 D3/4 E3/3 F3/2 | G3/1 A3/3 B3/2 C4/1' },
    tips: ['Both thumbs start, and both hands use the same fingers all the way.', 'The thumbs pass under at the same moment.'] },
  { id: 't-pedal', title: 'Changing the pedal', steps: at(56, 66), check: 'pedal',
    score: { rh: 'w C4+E4+G4/135 | w C4+F4+A4/135 | w B3+D4+G4/125 | w C4+E4+G4/135', lh: 'w C3/5 | w F3/2 | w G3/1 | w C3/5' },
    tips: ['Keep your heel on the floor and press with the ball of your foot.', 'Lift the pedal as the new chord sounds, then press again straight after.', 'If the chords blur together, you lifted too late or not far enough.'] },
  { id: 't-parallel', title: 'C major scale, hands together', steps: at(46, 58, 72), score: { rh: SCALE_R, lh: SCALE_L },
    tips: ['The thumbs now cross at different times. That is the whole difficulty.', 'Both third fingers play together on E and on A. Use those as checkpoints.'] },
  { id: 't-g-major', title: 'G major scale, hands together', steps: at(46, 58, 72),
    score: { key: 'G',
      rh: 'q G4/1 A4/2 B4/3 C5/1 | D5/2 E5/3 F#5/4 G5/5 | G5/5 F#5/4 E5/3 D5/2 | C5/1 B4/3 A4/2 G4/1',
      lh: 'q G2/5 A2/4 B2/3 C3/2 | D3/1 E3/3 F#3/2 G3/1 | G3/1 F#3/2 E3/3 D3/1 | C3/2 B2/3 A2/4 G2/5' },
    tips: ['Same fingers as C major, with one black key: F sharp.', 'Move your hand slightly into the keys before you reach the F sharp.'] },
  { id: 't-broken', title: 'Broken chords in eighths', steps: at(50, 60, 72),
    score: {
      rh: 'e C4/1 E4/3 G4/5 E4/3 C4/1 E4/3 G4/5 E4/3 | C4/1 F4/3 A4/5 F4/3 C4/1 F4/3 A4/5 F4/3 | B3/1 D4/2 G4/5 D4/2 B3/1 D4/2 G4/5 D4/2 | C4/1 E4/3 G4/5 E4/3 h C4/1',
      lh: 'w C3/5 | w F3/2 | w G3/1 | w C3/5' },
    tips: ['Rock gently from the wrist and forearm. Don’t reach with the fingers.', 'Keep the left hand quieter than the right.'] },
];

const EASY = [['q', 'q', 'q', 'q'], ['h', 'q', 'q'], ['q', 'q', 'h'], ['h', 'h']];
const EIGHTHS = [['q', 'q', 'e', 'e', 'q'], ['e', 'e', 'q', 'q', 'q'], ['q', 'e', 'e', 'h'], ['q', 'q', 'q', 'q']];
const place = spec => [
  spec.right && `right thumb on ${spec.right[0] === 'C' ? 'middle C' : 'the G above middle C'}`,
  spec.left && 'left little finger on the C below middle C',
].filter(Boolean).join(', ');
const read = (id, title, steps, spec, tips) => ({ id, title, steps, spec, tips: [`Hand position: ${place(spec)}. Leave one finger on each white key.`, ...tips] });
const wait = [{ bpm: 0 }, { bpm: 0 }];

export const reading = [
  read('r-treble', 'Treble clef: C to G', wait, { right: 'C4 D4 E4 F4 G4', rhythms: [['q', 'q', 'q', 'q']], maxStep: 1 },
    ['The curl of the treble clef wraps around the line for G.', 'Middle C sits on its own short line below the staff.', 'Read the direction, up, down or same, before you think of the letter.']),
  read('r-treble-time', 'Treble clef in time', at(50, 60, 72), { right: 'C4 D4 E4 F4 G4', rhythms: EASY, maxStep: 1 },
    ['Look through all four bars before you start.', 'If you miss a note, let it go and stay with the beat.', 'A hollow note with a stem lasts two beats.']),
  read('r-bass', 'Bass clef: C to G', wait, { left: 'C3 D3 E3 F3 G3', rhythms: [['q', 'q', 'q', 'q']], maxStep: 1 },
    ['The two dots of the bass clef sit either side of the line for F.', 'Find F first, then count by steps from there.']),
  read('r-bass-time', 'Bass clef in time', at(50, 60, 72), { left: 'C3 D3 E3 F3 G3', rhythms: EASY, maxStep: 1 },
    ['Keep your eyes on the music. Your hand already covers all five keys.']),
  read('r-switch', 'Both clefs, one hand at a time', at(50, 60, 69), { mode: 'alternate', right: 'C4 D4 E4 F4 G4', left: 'C3 D3 E3 F3 G3', rhythms: EASY, maxStep: 1, ending: ['w'] },
    ['Put both hands in place before you begin.', 'While one hand plays the long note, look ahead to the other.']),
  read('r-skips', 'Steps and skips', at(50, 60, 72), { right: 'C4 D4 E4 F4 G4', rhythms: EASY, maxStep: 2 },
    ['Line to space is a step. Line to line, or space to space, is a skip.']),
  read('r-bass-skips', 'Steps and skips, bass clef', at(50, 60, 72), { left: 'C3 D3 E3 F3 G3', rhythms: EASY, maxStep: 2 },
    ['Look at the shape first. Skips look wider than steps.']),
  read('r-together', 'First hands-together reading', at(46, 54, 63), { right: 'C4 D4 E4 F4 G4', left: 'C3 D3 E3 F3 G3', leftDur: 'w', rhythms: EASY, maxStep: 1, ending: ['h', 'h'] },
    ['Read from the bottom up at the start of each bar.', 'The left hand has one long note per bar. Hold it for all four beats.']),
  read('r-eighths', 'Eighth notes', at(46, 54, 63), { right: 'C4 D4 E4 F4 G4', rhythms: EIGHTHS, maxStep: 1 },
    ['Count “1 and 2 and”. Two joined notes share one beat.']),
  read('r-g', 'G major, five notes', at(50, 60, 69), { key: 'G', right: 'G4 A4 B4 C5 D5', rhythms: EASY, maxStep: 2 },
    ['The sharp at the start means every F is F sharp, though this level doesn’t reach one yet.',]),
  read('r-together-half', 'Hands together, busier left hand', at(44, 52, 60), { right: 'C4 D4 E4 F4 G4', left: 'C3 D3 E3 F3 G3', leftDur: 'h', rhythms: EASY, maxStep: 2 },
    ['Look for the beats where both hands move together. Those are your anchors.']),
];

const twice = [{}, {}];
export const ear = [
  { id: 'e-two', title: 'Echo two notes', steps: twice, ear: { type: 'echo', pool: 'C4 D4 E4', length: 2, maxStep: 2 },
    tips: ['Listen, sing or hum it, then play. Singing is the part that trains your ear.', 'The first note is always C.'] },
  { id: 'e-three', title: 'Echo three notes', steps: twice, ear: { type: 'echo', pool: 'C4 D4 E4 F4 G4', length: 3, maxStep: 1 },
    tips: ['Ask one thing at a time: did it go up, down or stay?'] },
  { id: 'e-chords', title: 'Build major chords', steps: twice, ear: { type: 'build', chords: ['C', 'F', 'G'] },
    tips: ['A chord here is three notes, each a skip apart: root, third, fifth.', 'Use fingers 1, 3 and 5 of the right hand.'] },
  { id: 'e-quality', title: 'Major or minor?', steps: twice, ear: { type: 'quality', chords: ['C', 'Cm', 'F', 'Fm', 'G', 'Gm'] },
    tips: ['Major tends to sound bright and minor darker.', 'Only the middle note changes. In minor it is one key lower.'] },
  { id: 'e-four', title: 'Echo four notes with skips', steps: twice, ear: { type: 'echo', pool: 'C4 D4 E4 F4 G4', length: 4, maxStep: 2 },
    tips: ['Hold the whole phrase in your head before you touch a key.'] },
  { id: 'e-six', title: 'Six chords in C major', steps: twice, ear: { type: 'build', chords: ['C', 'Dm', 'Em', 'F', 'G', 'Am'] },
    tips: ['All six use only white keys. Slide the same hand shape along.', 'These six chords carry a huge share of the songs you know.'] },
  { id: 'e-intervals', title: 'Hear the jump from C', steps: twice, ear: { type: 'echo', pool: 'C4 D4 E4 F4 G4 A4 B4 C5', length: 2, maxStep: 7 },
    tips: ['Compare it with tunes you know. A jump of five notes opens “Twinkle, Twinkle”.'] },
  { id: 'e-inversions', title: 'Chords with a new bottom note', steps: twice, ear: { type: 'invert', chords: ['C', 'F', 'G'] },
    tips: ['Same three notes, different order. Inversions let your hand move less between chords.'] },
];

const learn = (slow, full) => [
  { bpm: slow, hands: 'r' }, { bpm: slow, hands: 'l' }, { bpm: Math.round(slow * 0.85), hands: 'both' }, { bpm: full, hands: 'both' },
];
export const pieces = [
  { id: 'p-question', title: 'Question and answer', teaches: 'passing a tune between the hands', everyStep: true, steps: [{ bpm: 60, hands: 'both' }, { bpm: 80, hands: 'both' }],
    score: {
      rh: 'q C4/1 D4/2 E4/3 G4/5 | w r | q G4/5 F4/4 E4/3 D4/2 | w r | q C4/1 E4/3 h G4/5 | w r | q G4/5 E4/3 D4/2 D4/2 | w C4/1',
      lh: 'w r | q G3/1 F3/2 E3/3 D3/4 | w r | q C3/5 E3/3 h G3/1 | w r | q G3/1 E3/3 h C3/5 | w r | w C3/5' },
    tips: ['Make it sound like one player, with no gap when the hands swap.', 'Shape each phrase: lean in a little, then relax.'] },
  { id: 'p-ode', title: 'Ode to Joy (Beethoven)', teaches: 'a melody over long left-hand notes', everyStep: true, steps: learn(66, 88),
    score: {
      rh: 'q E4/3 E4/3 F4/4 G4/5 | G4/5 F4/4 E4/3 D4/2 | C4/1 C4/1 D4/2 E4/3 | qd E4/3 e D4/2 h D4/2 | q E4/3 E4/3 F4/4 G4/5 | G4/5 F4/4 E4/3 D4/2 | C4/1 C4/1 D4/2 E4/3 | qd D4/2 e C4/1 h C4/1',
      lh: 'w C3/5 | w G3/1 | w C3/5 | w G3/1 | w C3/5 | w G3/1 | w C3/5 | h G3/1 C3/5' },
    tips: ['Let the right hand sing and keep the left hand quiet.', 'In bars 4 and 8 the first note is longer than it looks: one and a half beats.'] },
  { id: 'p-twinkle', title: 'Ah, vous dirai-je, maman (traditional)', teaches: 'reaching outside five notes, and a moving left hand', everyStep: true, steps: learn(69, 96),
    score: {
      rh: 'q C4/1 C4/1 G4/4 G4/4 | A4/5 A4/5 h G4/4 | q F4/4 F4/4 E4/3 E4/3 | D4/2 D4/2 h C4/1 | q G4/5 G4/5 F4/4 F4/4 | E4/3 E4/3 h D4/2 | q G4/5 G4/5 F4/4 F4/4 | E4/3 E4/3 h D4/2 | q C4/1 C4/1 G4/4 G4/4 | A4/5 A4/5 h G4/4 | q F4/4 F4/4 E4/3 E4/3 | D4/2 D4/2 h C4/1',
      lh: 'h C3/5 E3/3 | F3/2 E3/3 | D3/4 C3/5 | G3/1 C3/5 | E3/3 D3/4 | C3/5 G3/1 | E3/3 D3/4 | C3/5 G3/1 | C3/5 E3/3 | F3/2 E3/3 | D3/4 C3/5 | G3/1 C3/5' },
    tips: ['Finger 4 takes the first G, so finger 5 is ready for A.', 'Lift your hand between phrases to move finger 4 from G to F.', 'Play the middle section softer, like an echo.'] },
  { id: 'p-river', title: 'Broken chord study', teaches: 'a steady accompaniment under a slow tune', everyStep: true, steps: learn(60, 84),
    score: {
      rh: 'h E4/3 G4/5 | w E4/3 | h D4/2 F4/4 | w D4/2 | h E4/3 G4/5 | h E4/3 C4/1 | h D4/2 F4/4 | w E4/3',
      lh: 'q C3/5 G3/1 E3/3 G3/1 | C3/5 G3/1 E3/3 G3/1 | B2/5 G3/1 D3/3 G3/1 | B2/5 G3/1 D3/3 G3/1 | C3/5 G3/1 E3/3 G3/1 | C3/5 G3/1 E3/3 G3/1 | B2/5 G3/1 D3/3 G3/1 | w C3+E3+G3/531' },
    tips: ['This left-hand pattern is called an Alberti bass. Mozart used it everywhere.', 'Roll the left hand from side to side, and keep the thumb light.'] },
  { id: 'p-minuet', title: 'Minuet in G, opening (Petzold)', teaches: 'two independent hands in three-time', everyStep: true, steps: learn(72, 104),
    score: { key: 'G', time: 3,
      rh: 'q D5/5 e G4/1 A4/2 B4/3 C5/4 | q D5/5 G4/1 G4/1 | q E5/3 e C5/1 D5/2 E5/3 F#5/4 | q G5/5 G4/1 G4/1 | q C5/4 e D5/5 C5/4 B4/3 A4/2 | q B4/3 e C5/4 B4/3 A4/2 G4/1 | q F#4/2 e G4/1 A4/2 B4/3 G4/1 | hd A4/2',
      lh: 'h G3/5 q A3/4 | hd B3/3 | hd C4/2 | hd B3/3 | hd A3/4 | hd G3/5 | q D4/1 B3/3 G3/5 | q D4/1 D3/5 e C4/1 B3/2' },
    tips: ['Feel one strong beat followed by two lighter ones.', 'Bars 7 and 8 are the hardest, because the left hand moves most there.'] },
];

export const improvising = [
  { id: 'i-black', title: 'Black keys only', steps: at(66, 76), improv: { allow: [1, 3, 6, 8, 10], chords: ['F#2+C#3+A#3', 'D#2+A#2+F#3'] },
    tips: ['Any black key works, so you can’t play a wrong note.', 'Start with two notes. Leave gaps.'] },
  { id: 'i-five', title: 'Five notes over three chords', steps: at(66, 80), improv: { allow: [0, 2, 4, 5, 7], chords: ['C3+E3+G3', 'F2+C3+A3', 'G2+D3+B3', 'C3+E3+G3'] },
    tips: ['Play a short idea, then repeat it with one note changed.', 'End some phrases on C and hear how it settles.'] },
  { id: 'i-minor', title: 'A minor, five notes', steps: at(63, 76), improv: { allow: [9, 0, 2, 4, 7], chords: ['A2+E3+C4', 'F2+C3+A3', 'C3+G3+E4', 'G2+D3+B3'] },
    tips: ['Tell a story: start low and quiet, build up, then come back down.'] },
  { id: 'i-all', title: 'All the white keys', steps: at(66, 84), improv: { allow: [0, 2, 4, 5, 7, 9, 11], chords: ['C3+G3+E4', 'A2+E3+C4', 'F2+C3+A3', 'G2+D3+B3'] },
    tips: ['If a note sounds tense, move one step and it will resolve.', 'Land on a note of the chord when the chord changes.'] },
];

export const strands = [
  { id: 'technique', title: 'Technique', minutes: 6, levels: technique, why: 'Even, relaxed fingers' },
  { id: 'reading', title: 'Reading', minutes: 8, levels: reading, why: 'New music every time' },
  { id: 'ear', title: 'Ear and chords', minutes: 5, levels: ear, why: 'Hear it, then play it' },
  { id: 'pieces', title: 'Piece', minutes: 8, levels: pieces, why: 'Put the skills to work' },
  { id: 'improvising', title: 'Improvise', minutes: 3, levels: improvising, why: 'Make something up' },
];

const ROOT = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69 };
export function chordNotes(name) {
  const root = ROOT[name[0]];
  return [root, root + (name.endsWith('m') ? 3 : 4), root + 7];
}
export const chordLabel = name => `${name[0]} ${name.endsWith('m') ? 'minor' : 'major'}`;
