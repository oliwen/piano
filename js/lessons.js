// Short theory lessons. Each card asks you to do something first; "then" explains what you just did.
// "before" lists the levels that need the lesson, so it turns up right when it's useful.
// Card types: play (notes in order), together (a chord), tap (a rhythm on any key), choose (pick an answer).
//   foot (keys and pedal, one step at a time), change (pedal changes on the beat; guide: the line shows while you play)
//   fingers: one for each key, shown with the marks
//   places: the key under each finger, thumb first, from that note on, drawn as a hand that moves      from: where the hand starts
//   numbers: show the finger numbers written in the music
//   show: mark the key from the start      any: every octave counts      staff: read the notes from a score
//   x in a rhythm is a tap, r is a rest    loose: only when you tap counts, not how long you hold
export const lessons = [
  { id: 'l-keys', title: 'Find your way around the keys', before: ['t-five-r', 'r-treble', 'e-two', 'p-question', 'i-black'], cards: [
    { ask: 'The black keys come in groups of two and three. Press a group of two together.', together: 'C#4 D#4', any: true, hint: 'Look for two black keys with a wider gap on each side.' },
    { ask: 'Now press the white key just to the left of any group of two.', play: 'C4', any: true, hint: 'It touches the left side of the two black keys.', then: 'That’s C. Every C on the piano looks the same: just left of two black keys.' },
    { ask: 'One C has a special name. Play the marked key, near the middle of the piano.', play: 'C4', show: true, then: 'That’s middle C, your home base.' },
    { ask: 'White keys follow the alphabet. Play the marked keys and watch the names.', play: 'C4 D4 E4 F4 G4 A4 B4 C5', show: true, then: 'C D E F G A B, then C again. After G, the alphabet starts over at A.' },
    { ask: 'No marks this time. Play any D.', play: 'D4', any: true, hint: 'D sits between the two black keys.' },
    { ask: 'Play any F.', play: 'F4', any: true, hint: 'F is just left of a group of three black keys.' },
    { ask: 'Play any G.', play: 'G4', any: true, hint: 'G is the next white key after F.' },
  ] },
  { id: 'l-fingers', title: 'Finger numbers', before: ['t-five-r', 'p-question'], cards: [
    { ask: 'Your fingers have numbers, and the thumb is 1. Put your right thumb on middle C and play one finger at a time.', hand: 'r', play: 'C4 D4 E4 F4 G4', fingers: '12345', show: true },
    { ask: 'Keep your right hand there. Play finger 3.', hand: 'r', play: 'E4', hint: 'Finger 3 is the longest one.' },
    { ask: 'Play finger 5.', hand: 'r', play: 'G4', hint: 'Finger 5 is the little finger.' },
    { ask: 'The left hand is a mirror. Put your little finger on the marked C and play up to your thumb.', hand: 'l', play: 'C3 D3 E3 F3 G3', fingers: '54321', show: true },
    { ask: 'Keep your left hand there. Play finger 1.', hand: 'l', play: 'G3', hint: 'Finger 1 is always the thumb, in both hands.', then: 'Small numbers by the notes tell you which finger to use. The app can’t see your hands, so this part is up to you.' },
  ] },
  { id: 'l-beat', title: 'Feel the beat', before: ['t-five-r', 'r-treble-time', 'p-question'], cards: [
    { ask: 'Music has a pulse, like walking. Tap any key once with each click.', tap: 'q x x x x | x x x x', bpm: 66, loose: true, then: 'That’s the beat. We count it in fours, and each group of four is called a bar.' },
    { ask: 'A black note with a stem lasts one beat. A hollow one lasts two, so hold it while you count 1, 2.', tap: 'h x x | q x x h x', bpm: 66, then: 'You just read a rhythm. The shape of a note tells you how long it lasts.' },
    { ask: 'Which one lasts longer?', shapes: ['q', 'h'], choose: ['Black note', 'Hollow note'], answer: 1, hint: 'Think of the one you held while you counted 1, 2.' },
    { ask: 'A hollow note without a stem lasts four beats. Hold it for the whole bar.', tap: 'q x x h x | w x', bpm: 66 },
  ] },
  { id: 'l-treble', title: 'Your first notes on the page', before: ['t-five-r', 'r-treble', 'p-question'], cards: [
    { ask: 'Listen. Does the sound go up or down?', listen: 'C4 D4 E4 F4 G4', choose: ['Up', 'Down'], answer: 0, hint: 'Listen again. Each note is a little higher than the last.', then: 'Moving right on the piano goes up. On the page, going up means the notes climb.' },
    { ask: 'This is middle C. It sits on its own little line. Play it.', staff: { rh: 'w C4' }, show: true },
    { ask: 'One step up on the page is one key to the right. Climb from C to F.', staff: { rh: 'q C4 D4 E4 F4' }, hint: 'Just move one white key at a time.' },
    { ask: 'The curl of this sign wraps around the line for G. Play G.', staff: { rh: 'w G4' }, hint: 'G is where finger 5 rests when your thumb is on middle C.', then: 'The sign is called the treble clef. It’s mostly for the right hand, and its curl always shows you G.' },
    { ask: 'Up, down or the same? Follow the shape.', staff: { rh: 'q C4 D4 D4 E4' }, hint: 'If two notes sit at the same height, play the same key again.' },
    { ask: 'Your turn to read. Take your time.', staff: { rh: 'q G4 F4 E4 F4 | E4 D4 h C4' }, hint: 'Look at whether it goes up or down first, then move one key.' },
  ] },
  { id: 'l-bass', title: 'The left hand’s notes', before: ['t-five-l', 'r-bass', 'p-question'], cards: [
    { ask: 'Lower notes get their own sign, the bass clef. Its two dots sit around the line for F. Play the marked F.', staff: { lh: 'w F3' }, show: true, then: 'Treble clef shows you G. Bass clef shows you F. From there you count steps.' },
    { ask: 'One step up from F is G.', staff: { lh: 'w G3' }, hint: 'One white key to the right of F.' },
    { ask: 'Now walk down from F to C.', staff: { lh: 'q F3 E3 D3 C3' }, hint: 'One white key to the left each time.' },
    { ask: 'Which sign is mostly for the left hand?', choose: ['Treble clef', 'Bass clef'], answer: 1, hint: 'It’s the one with two dots.' },
    { ask: 'Read this one with your left hand.', staff: { lh: 'q C3 D3 E3 F3 | G3 F3 h E3' }, hint: 'Little finger on C. Every step is the next finger.' },
  ] },
  { id: 'l-rests', title: 'Silence counts too', before: ['r-switch', 'p-question'], cards: [
    { ask: 'A rest is a beat of silence. Tap on 1, 2 and 3, and let go for 4.', tap: 'q x x x r | x x x r', bpm: 66, notation: true, then: 'The squiggle is a one-beat rest. You keep counting, but you don’t play.' },
    { ask: 'The rest can come anywhere. Keep counting through it.', tap: 'q x r x x | x x r x', bpm: 66, notation: true },
    { ask: 'A small block hanging from a line means a whole bar of silence. Play, wait four beats, then play.', tap: 'q x x x x | w r | q x x h x', bpm: 72, notation: true, then: 'You’ll see this when one hand waits while the other plays.' },
  ] },
  { id: 'l-skips', title: 'Steps and skips', before: ['r-skips'], cards: [
    { ask: 'A step moves to the next white key. Play these steps.', staff: { rh: 'q C4 D4 E4 D4' }, hint: 'One key at a time.' },
    { ask: 'A skip jumps over one key. Play C, miss out D, and play E.', staff: { rh: 'h C4 E4' }, hint: 'Miss out one white key.', then: 'Look at the page: a step goes from a line to a space. A skip goes from a line to the next line, or a space to the next space.' },
    { ask: 'Is this a step or a skip?', picture: { rh: 'h E4 G4' }, choose: ['Step', 'Skip'], answer: 1, hint: 'Both notes sit on lines, with a space between them.' },
    { ask: 'Now mix them.', staff: { rh: 'q C4 E4 F4 G4 | E4 D4 h C4' }, hint: 'Line to line is a skip. Line to space is a step.' },
  ] },
  { id: 'l-position', title: 'Move your hand to a new place', before: ['p-light', 'r-g', 'r-high', 'r-low', 'r-f'], cards: [
    { ask: 'So far, your right thumb has lived on middle C. Play up from there, one finger for each key.', play: 'C4 D4 E4 F4 G4', fingers: '12345', places: { 0: 'C4 D4 E4 F4 G4' }, show: true, then: 'The five keys under your fingers are called a hand position.' },
    { ask: 'Slide your whole hand to the right until your thumb is on G. Same fingers, new keys.', play: 'G4 A4 B4 C5 D5', fingers: '12345', from: 'C4 D4 E4 F4 G4', places: { 0: 'G4 A4 B4 C5 D5' }, show: true },
    { ask: 'Your thumb is on G. Which note is under finger 3?', choose: ['E', 'B', 'D'], answer: 1, hint: 'Count up from the thumb: G, A, B.', then: 'Finger 3 was on E before, and now it’s on B. So a number tells you the finger, never the note.' },
    { ask: 'The left hand moves in the same way. Slide it down until your little finger is on the marked A.', play: 'A2 B2 C3 D3 E3', fingers: '54321', from: 'G3 F3 E3 D3 C3', places: { 0: 'E3 D3 C3 B2 A2' }, show: true },
    { ask: 'In music, the number by the first note tells you where your hand goes. This one starts with your thumb on D.', staff: { rh: 'q D4/1 E4/2 F4/3 G4/4' }, numbers: true, hint: 'D is one key to the right of middle C.' },
    { ask: 'Look at the first note and its number. Where does your thumb go?', picture: { rh: 'q E4/2 D4/1 E4/2 F4/3 | G4/4 F4/3 h E4/2' }, numbers: true, choose: ['C', 'D', 'E'], answer: 1, hint: 'The first note is E, played with finger 2. The thumb is one key to the left.' },
    { ask: 'Set your whole hand first, then play it.', staff: { rh: 'q E4/2 D4/1 E4/2 F4/3 | G4/4 F4/3 h E4/2' }, numbers: true, hint: 'Finger 2 on E and your thumb on D. The other fingers fall on the next keys.', then: 'Do this before every piece: find the first number, then place the whole hand, not just one finger.' },
  ] },
  { id: 'l-cross', title: 'Thumb under, finger over', before: ['t-scale-r', 't-scale-l'], cards: [
    { ask: 'A scale has eight notes, but you have five fingers. Play C, D, E, then tuck your right thumb under and play F with it.', play: 'C4 D4 E4 F4', fingers: '1231', places: { 0: 'C4 D4 E4 F4 G4', 3: 'F4 G4 A4 B4 C5' }, show: true, then: 'The thumb passed under, and now your hand has five new keys.' },
    { ask: 'Do it again and keep going, all the way to C.', play: 'C4 D4 E4 F4 G4 A4 B4 C5', fingers: '12312345', places: { 0: 'C4 D4 E4 F4 G4', 3: 'F4 G4 A4 B4 C5' }, show: true },
    { ask: 'Coming down, it’s the other way round. After your thumb on F, cross finger 3 over it to E.', play: 'G4 F4 E4 D4 C4', fingers: '21321', places: { 0: 'F4 G4 A4 B4 C5', 2: 'C4 D4 E4 F4 G4' }, show: true, then: 'In the right hand, the thumb goes under on the way up, and finger 3 goes over on the way down.' },
    { ask: 'The left hand is a mirror. Going up, play as far as your thumb on G, then cross finger 3 over to A.', play: 'C3 D3 E3 F3 G3 A3 B3 C4', fingers: '54321321', places: { 0: 'G3 F3 E3 D3 C3', 5: 'C4 B3 A3 G3 F3' }, show: true },
    { ask: 'Your right hand has just played E with finger 3, and the tune climbs on to high C. Which finger takes F?', choose: ['Finger 4', 'The thumb'], answer: 1, hint: 'With finger 4 on F, you run out of fingers at G.' },
    { ask: 'No marks now. Play the scale from middle C with your right hand, and pass the thumb under after E.', play: 'C4 D4 E4 F4 G4 A4 B4 C5', hint: 'One white key at a time. Fingers 1 2 3, then 1 2 3 4 5.', then: 'The app hears the notes but can’t see your fingers. Did your thumb go under after E? If not, try it once more slowly.' },
  ] },
  { id: 'l-reach', title: 'Open your hand, then close it', before: ['p-twinkle', 'p-grace'], cards: [
    { ask: 'Some tunes reach just outside five keys. Play C with your right thumb, then open your hand and play A with finger 5.', play: 'C4 A4', fingers: '15', places: { 0: 'C4 D4 E4 F4 G4', 1: 'C4 E4 F4 G4 A4' }, show: true, then: 'Your hand opened by one key. Keep it loose. If it feels tight, let the thumb leave its key.' },
    { ask: 'Now with G on the way. Finger 4 takes it, so finger 5 is ready for A.', play: 'C4 G4 A4 G4', fingers: '1454', places: { 0: 'C4 D4 E4 F4 G4', 1: 'C4 E4 F4 G4 A4' }, show: true },
    { ask: 'Afterwards, close your hand again. Lift finger 4 from G, put it on F, and walk down.', play: 'G4 F4 E4 D4 C4', fingers: '44321', places: { 0: 'C4 E4 F4 G4 A4', 1: 'C4 D4 E4 F4 G4' }, show: true, then: 'The same finger on two different keys means: lift and move. Do it between phrases, where a singer would breathe.' },
    { ask: 'With your thumb on C, G is normally for finger 5. Why does it say 4 here?', picture: { rh: 'q C4/1 C4/1 G4/4 G4/4 | A4/5 A4/5 h G4/4' }, numbers: true, choose: ['To play G softer', 'To save finger 5 for A'], answer: 1, hint: 'Look at the note after the two Gs.', then: 'A number you didn’t expect is a sign: your hand is about to open or move.' },
    { ask: 'Play it, and follow the numbers.', staff: { rh: 'q C4/1 C4/1 G4/4 G4/4 | A4/5 A4/5 h G4/4' }, numbers: true, hint: 'After C, go up to G. A is one step above it.', then: 'You’ll meet this one again soon, in a tune you know.' },
  ] },
  { id: 'l-eighths', title: 'Two notes in one beat', before: ['t-broken', 'r-eighths', 'p-ode'], cards: [
    { ask: 'Split a beat in half and count “1 and 2 and”. Tap on every word.', tap: 'e x x x x x x x x', bpm: 56, then: 'Each of those lasts half a beat. They’re called eighth notes, and they’re often joined with a beam.' },
    { ask: 'Mix long and short. The click stays the same.', tap: 'q x x e x x q x', bpm: 56, notation: true },
    { ask: 'How many of these fit in one beat?', shapes: ['e'], choose: ['One', 'Two', 'Four'], answer: 1, hint: 'You said a number and “and” for each beat.' },
    { ask: 'One more. Say the count out loud.', tap: 'e x x q x e x x q x | q x x h x', bpm: 56, notation: true },
  ] },
  { id: 'l-dotted', title: 'What a dot does', before: ['p-ode', 'r-dotted'], cards: [
    { ask: 'Tap this first. Hold the long note for two full beats.', tap: 'h x q x x', bpm: 56, notation: true },
    { ask: 'A dot adds half as much again: one beat becomes one and a half. Hold through 2, then tap on the “and”.', tap: 'qd x e x h x', bpm: 56, notation: true, then: 'That long, short, long is how each line of Ode to Joy ends.' },
    { ask: 'How long is a one-beat note with a dot?', shapes: ['qd'], choose: ['One beat', 'One and a half', 'Three beats'], answer: 1, hint: 'One beat, plus half of that.' },
    { ask: 'Now put it after a steady bar.', tap: 'q x x x x | qd x e x h x', bpm: 56, notation: true },
  ] },
  { id: 'l-chords', title: 'Build a chord', before: ['e-chords', 't-pedal', 'p-close', 'p-chords'], cards: [
    { ask: 'Play C, skip a key, play E, skip a key, play G.', play: 'C4 E4 G4', fingers: '135', show: true },
    { ask: 'Now press all three together.', together: 'C4 E4 G4', show: true, then: 'That’s a chord. This one is C major, named after its lowest note.' },
    { ask: 'Same shape, new start. Build a chord on F: play one, skip one.', together: 'F4 A4 C5', hint: 'F, skip G, A, skip B, C.' },
    { ask: 'And one on G.', together: 'G4 B4 D5', hint: 'G, skip A, B, skip C, D.', then: 'C, F and G. A great many songs need little more than these three chords.' },
  ] },
  { id: 'l-minor', title: 'Major and minor', before: ['e-quality', 'p-close', 'p-chords'], cards: [
    { ask: 'Play C major.', together: 'C4 E4 G4', hint: 'C, E and G.' },
    { ask: 'Move only the middle finger, one key to the left, onto the black key. Play all three.', together: 'C4 D#4 G4', show: true, then: 'One key changed the whole mood. That’s C minor, and this black key is called E flat here.' },
    { ask: 'Listen to two chords. Which one is minor?', listen: 'C4+E4+G4 C4+D#4+G4', choose: ['The first', 'The second'], answer: 1, hint: 'Minor tends to sound darker.' },
    { ask: 'And this time?', listen: 'F4+G#4+C5 F4+A4+C5', choose: ['The first', 'The second'], answer: 0, hint: 'Listen to the middle note. In minor it’s one key lower.' },
  ] },
  { id: 'l-inversions', title: 'Same chord, less moving', before: ['e-inversions', 't-pedal', 'p-close', 'p-chords'], cards: [
    { ask: 'Play C major with your right hand, and keep your hand there.', together: 'C4 E4 G4', hint: 'C, E and G.' },
    { ask: 'Leave your little finger on G. Move the other two one key to the left, and play all three.', together: 'B3 D4 G4', fingers: '125', show: true },
    { ask: 'You just played B, D and G. Which chord is that?', choose: ['F major', 'G major', 'C major'], answer: 1, hint: 'Put them a skip apart, as when you built chords: G, B, D.', then: 'It’s G major with B at the bottom. Same three notes in a new order: that’s called an inversion.' },
    { ask: 'Now F major. Leave your thumb on C, and find F and A above it.', together: 'C4 F4 A4', fingers: '135', show: true, then: 'F major with C at the bottom. Your thumb didn’t move at all.' },
    { ask: 'No marks this time. Play G major with B at the bottom.', together: 'B3 D4 G4', hint: 'B, D and G, with your little finger on G.', then: 'C, F and G, and your hand stays almost still. That’s how players go smoothly from chord to chord.' },
  ] },
  { id: 'l-pedal', title: 'Change the pedal cleanly', before: ['t-pedal', 'p-ballad'], cards: [
    { ask: 'Use the right pedal, or the only one, with your right foot. Keep your heel on the floor and follow the steps.', foot: 'down C3 off up', then: 'The pedal keeps notes ringing after you let go. Lift it, and they stop.' },
    { ask: 'Take your foot off the pedal and listen. The same two chords come twice. Which time is clean?', listen: 'F4+A4+C5~ G4+B4+D5 r F4+A4+C5 G4+B4+D5', choose: ['The first time', 'The second time'], answer: 1, hint: 'In the other one, the old chord is still ringing under the new one.', then: 'The first time, the old chord rang on into the new one. That’s what happens if the pedal stays down.' },
    { ask: 'Now join two notes with no gap and no blur. Play the new note first, then lift and press again.', foot: 'C3 down off F3 up down off', then: 'Your foot moves just after your hand. The new note is already sounding, so nobody hears the change.' },
    { ask: 'Now with a beat. Play and lift on 1, press on 2. Hold each key until the pedal is down.', change: { lh: 'w C3/5 | F3/2 | G3/1 | C3/5' }, names: 'C F G C', bpm: 60, guide: true },
    { ask: 'The same with chords. The line stays hidden until you’ve played, so let your ears tell you if it’s clean.', change: { rh: 'w C4+E4+G4/135 | C4+F4+A4/135 | B3+D4+G4/125 | C4+E4+G4/135' }, names: 'C F G C', bpm: 56, then: 'That’s how pianists join chords smoothly. Ballads and film music use it all the time.' },
  ] },
  { id: 'l-symbols', title: 'Read chord names', before: ['p-close', 'p-chords'], cards: [
    { ask: 'Song sheets often write the chord’s name above the music. A letter alone means major. Play C.', together: 'C4 E4 G4', hint: 'C major: C, E and G.' },
    { ask: 'What does Em mean?', choose: ['E major', 'E minor'], answer: 1, hint: 'The small m stands for the darker kind.', then: 'A small m means minor. No m means major.' },
    { ask: 'This one is Am. Start from C major and move only your little finger, one key to the right.', together: 'C4 E4 A4', fingers: '125', show: true, then: 'Am is A, C and E. Here C is at the bottom, so your hand hardly moves.' },
    { ask: 'The left hand often plays the note the chord is named after. Which note goes with Am?', choose: ['C', 'E', 'A'], answer: 2, hint: 'Look at the letter in the name.', then: 'So the right hand can take the nearest shape, and the left hand tells you which chord it is.' },
    { ask: 'Play F, with C at the bottom.', together: 'C4 F4 A4', hint: 'F major is F, A and C. Put your thumb on C.', then: 'Now you can read C, F, G and Am. That’s enough for a great many songs.' },
  ] },
  { id: 'l-sharps', title: 'Sharps and G major', before: ['t-g-major', 'r-g', 'p-minuet', 'p-greensleeves'], cards: [
    { ask: 'A sharp means the very next key to the right. Play F, then F sharp.', play: 'F4 F#4', show: true, hint: 'F sharp is the black key touching the right side of F.' },
    { ask: 'Listen to this scale from G. Does it sound right at the end?', listen: 'G4 A4 B4 C5 D5 E5 F5 G5', choose: ['It sounds right', 'Something is off'], answer: 1, hint: 'Listen to the last two notes.', then: 'The F is too low. A scale wants its last step to be tiny, so F becomes F sharp.' },
    { ask: 'Play it with F sharp and hear the difference.', play: 'G4 A4 B4 C5 D5 E5 F#5 G5', fingers: '12312345', show: true },
    { ask: 'A sharp at the start of the music covers every F. Read this.', staff: { key: 'G', rh: 'q D5 E5 F#5 G5' }, hint: 'The third note is written on the F line, so it’s F sharp.', then: 'That’s the key signature. One sharp means you’re in G major here.' },
    { ask: 'A sharp can also sit right in front of one note. Then it counts only until the end of that bar.', staff: { rh: 'q A4 G#4 h A4' }, hint: 'G sharp is the black key between G and A.' },
  ] },
  { id: 'l-flats', title: 'Flats and F major', before: ['r-f'], cards: [
    { ask: 'A flat means the very next key to the left. Play B, then B flat.', key: 'F', play: 'B4 Bb4', show: true, hint: 'B flat is the black key touching the left side of B.', then: 'You may know this key as A sharp. It’s the same key with two names, and the music tells you which one to use.' },
    { ask: 'Listen to five notes going up from F. Do they sound like the start of a normal major scale?', listen: 'F4 G4 A4 B4 C5', choose: ['Yes', 'One note is off'], answer: 1, hint: 'Listen to the fourth note, just before the last.', then: 'The B is too high. It wants to sit close to A, so B becomes B flat.' },
    { ask: 'Play it with B flat and hear the difference.', key: 'F', play: 'F4 G4 A4 Bb4 C5', hand: 'r', fingers: '12345', show: true },
    { ask: 'One flat at the start of the music covers every B. Read this.', staff: { key: 'F', rh: 'q A4 Bb4 C5 Bb4' }, hint: 'The second note is written on the B line, so it’s B flat.', then: 'That’s the key signature. One flat means you’re in F major here.' },
  ] },
  { id: 'l-three', title: 'Counting in three', before: ['p-minuet', 'p-grace'], cards: [
    { ask: 'Some music goes in threes, like a waltz. Tap a strong 1, then a light 2 and 3.', tap: 'q x x x | x x x', time: 3, bpm: 84, notation: true, then: 'The top number at the start says 3: three beats in every bar.' },
    { ask: 'Listen. Is this in three or in four?', listen: 'C3 E4 E4 C3 E4 E4 C3 E4 E4', choose: ['Three', 'Four'], answer: 0, hint: 'Count from each low note to the next.' },
    { ask: 'A two-beat note with a dot fills the bar: two plus one makes three.', tap: 'q x x x | hd x', time: 3, bpm: 84, notation: true },
    { ask: 'Now with some beats split in half.', tap: 'q x e x x x x | q x x x', time: 3, bpm: 66, notation: true },
  ] },
  { id: 'l-low', title: 'Lower notes for the left hand', before: ['p-light', 't-g-major', 'r-low'], cards: [
    { ask: 'You know this C. Walk down from it to G.', staff: { lh: 'q C3 B2 A2 G2' }, show: true, then: 'Your new landmark: low G sits on the bottom line of the bass clef.' },
    { ask: 'Find that landmark again.', staff: { lh: 'w G2' }, hint: 'It’s the G below the C you started from.' },
    { ask: 'One step up from the bottom line.', staff: { lh: 'w A2' }, hint: 'One white key to the right of low G.' },
    { ask: 'Press these two together: low A with your little finger, E with your thumb.', together: 'A2 E3', show: true, then: 'That’s an open fifth. It’s wide and hollow, which is why it suits big landscapes and film music.' },
    { ask: 'Read this one.', staff: { lh: 'q G2 A2 B2 C3 | B2 A2 h G2' }, hint: 'Start on the bottom line. Every note is one step away.' },
  ] },
  { id: 'l-high', title: 'Higher notes for the right hand', before: ['t-scale-r', 'r-g', 'r-high', 'p-grace'], cards: [
    { ask: 'Start on the G you know and climb to C.', staff: { rh: 'q G4 A4 B4 C5' }, show: true, then: 'Your new landmark: this C sits in the third space, just above the middle line.' },
    { ask: 'Find that landmark again.', staff: { rh: 'w C5' }, hint: 'It’s the next C above middle C.' },
    { ask: 'Keep climbing.', staff: { rh: 'q C5 D5 E5 F5' }, hint: 'One white key at a time.' },
    { ask: 'This one rests on top of the staff.', staff: { rh: 'w G5' }, hint: 'It’s one step above the F you just reached.', then: 'High G sits on top, just as low G sits on the bottom line of the bass clef.' },
    { ask: 'Use your landmarks to read this one.', staff: { rh: 'q C5 D5 C5 B4 | A4 B4 h C5' }, hint: 'Start in the third space, then move by step.' },
  ] },
  { id: 'l-offbeat', title: 'Landing between the beats', before: ['p-offbeat'], cards: [
    { ask: 'Tap eight quick notes and count them 1 2 3, 1 2 3, 1 2.', tap: 'e x x x x x x x x', bpm: 56 },
    { ask: 'Now tap only on each “1”: two longer notes, then a shorter one.', tap: 'qd x x q x', bpm: 56, notation: true, then: 'Your second tap came between two clicks. Pushing against the beat like that is called syncopation, and pop music is full of it.' },
    { ask: 'Which of those three taps fell between two clicks?', choose: ['The first', 'The second', 'The third'], answer: 1, hint: 'The first and third came right on a click.' },
    { ask: 'Go from steady to pushing. Keep feeling the click underneath.', tap: 'q x x x x | qd x x q x', bpm: 60, notation: true },
  ] },
];

export const lessonsFor = (saved, level) => lessons.filter(l => l.before.includes(level.id) && !saved.lessons[l.id]);
