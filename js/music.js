// Scores are written as text: a duration (w h q e, with d for dotted) applies to every
// note after it, "/3" is a finger, "+" joins a chord, "r" is a rest and "|" ends a bar.
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const BEATS = { w: 4, h: 2, q: 1, e: 0.5 };

export function midi(name) {
  const [, l, acc, oct] = name.match(/^([A-G])([#b]?)(\d)$/);
  return PC[l] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + (Number(oct) + 1) * 12;
}
export const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
// In F major the black key between A and B is written as B flat
export const noteName = (n, key) => (key === 'F' && n % 12 === 10 ? 'B♭' : NAMES[n % 12]);

// Where a key is, in words: "middle C", "the G above middle C", "the second G below middle C"
export function whereIs(n) {
  if (n === 60) return 'middle C';
  const second = n > 72 || n < 48;
  return `the ${second ? 'second ' : ''}${noteName(n)} ${n > 60 ? 'above' : 'below'} middle C`;
}

export function parse(text, hand) {
  const events = [];
  let dur = 'q', beat = 0, bar = 0;
  for (const tok of (text || '').trim().split(/\s+/).filter(Boolean)) {
    if (tok === '|') { bar++; continue; }
    if (/^[whqe]d?$/.test(tok)) { dur = tok; continue; }
    const [names, fingers] = tok.split('/');
    const beats = BEATS[dur[0]] * (dur[1] ? 1.5 : 1);
    const rest = names === 'r';
    const pitches = rest ? [] : names.split('+');
    events.push({ hand, bar, beat, beats, dur, rest, pitches, midis: pitches.map(midi), fingers: fingers || '' });
    beat += beats;
  }
  return events;
}

export function build(score, hands = 'both') {
  const time = score.time || 4;
  const r = hands === 'l' ? [] : parse(score.rh, 'r');
  const l = hands === 'r' ? [] : parse(score.lh, 'l');
  const events = [...r, ...l];
  const notes = events.flatMap(ev => ev.midis.map((m, i) => ({
    midi: m, beat: ev.beat, beats: ev.beats, bar: ev.bar, hand: ev.hand, finger: ev.fingers[i] || '', ev,
  }))).sort((a, b) => a.beat - b.beat || a.midi - b.midi);
  return { key: score.key || 'C', time, marks: score.marks || {}, chords: score.chords?.split('|').map(bar => bar.trim().split(/\s+/)), r, l, events, notes, bars: Math.max(...events.map(e => e.bar)) + 1 };
}

// Notes that start together, for exercises that wait for you
export function targets(built) {
  const out = [];
  for (const n of built.notes) {
    const last = out[out.length - 1];
    if (last && last.beat === n.beat) last.notes.push(n);
    else out.push({ beat: n.beat, bar: n.bar, notes: [n] });
  }
  return out;
}

const pick = (list, rand) => list[Math.floor(rand() * list.length)];

function melody(pool, tonics, rhythm, maxStep, rand, free = false) {
  const count = rhythm.flat().length;
  for (;;) {
    const line = [free ? Math.floor(rand() * pool.length) : pick(tonics, rand)];
    while (line.length < count) {
      const prev = line[line.length - 1];
      const size = rand() < 0.12 ? 0 : 1 + Math.floor(rand() * maxStep);
      const next = prev + (rand() < 0.5 ? -size : size);
      if (pool[next]) line.push(next);
    }
    const variety = new Set(line).size >= (count >= 8 ? 4 : count > 1 ? 2 : 1);
    if ((free || tonics.includes(line[count - 1])) && variety) return line.map(i => pool[i]);
  }
}

// Every phrase an echo exercise can ask for. "same" lets a note stay where it is.
export function echoes({ pool, length, maxStep, same }) {
  const notes = pool.split(' ').map(midi);
  let lines = [[0]];
  while (lines[0].length < length) {
    lines = lines.flatMap(line => notes.flatMap((_, to) => {
      const size = Math.abs(to - line[line.length - 1]);
      return size <= maxStep && (size || same) ? [[...line, to]] : [];
    }));
  }
  return lines.map(line => line.map(i => notes[i]));
}

// Writes new sight-reading music each time
export function generate(spec, rand = Math.random) {
  const bars = spec.bars || 4;
  const rhythm = Array.from({ length: bars }, (_, i) => (i === bars - 1 ? spec.ending || ['h', 'h'] : pick(spec.rhythms, rand)));
  const write = (names, rh) => {
    let i = 0;
    return rh.map(bar => bar.map(d => `${d} ${names[i++]}`).join(' ')).join(' | ');
  };
  const tonic = pool => pool.flatMap((n, i) => (n.startsWith(spec.key || 'C') && !n.includes('#') ? [i] : []));
  const rp = spec.right?.split(' '), lp = spec.left?.split(' ');
  const out = { key: spec.key || 'C', time: 4 };
  if (spec.mode === 'alternate') {
    const right = [], left = [];
    for (let b = 0; b < bars; b++) {
      const pool = b % 2 ? lp : rp;
      const text = write(melody(pool, tonic(pool), [rhythm[b]], spec.maxStep, rand, b < bars - 1), [rhythm[b]]);
      (b % 2 ? left : right).push(text);
      (b % 2 ? right : left).push('w r');
    }
    out.rh = right.join(' | ');
    out.lh = left.join(' | ');
    return out;
  }
  if (rp) out.rh = write(melody(rp, tonic(rp), rhythm, spec.maxStep, rand), rhythm);
  if (lp && !rp) out.lh = write(melody(lp, tonic(lp), rhythm, spec.maxStep, rand), rhythm);
  if (lp && rp) {
    const top = parse(out.rh, 'r');
    const parts = [];
    for (let b = 0; b < bars; b++) {
      const slots = spec.leftDur === 'h' ? [0, 2] : [0];
      parts.push(slots.map(s => {
        const above = top.find(e => e.beat <= b * 4 + s && e.beat + e.beats > b * 4 + s).midis[0];
        const good = lp.filter(n => [0, 3, 4, 7, 8, 9].includes((above - midi(n)) % 12));
        const last = b === bars - 1 && s === slots[slots.length - 1];
        return `${spec.leftDur} ${last ? lp[0] : pick(good.length ? good : lp, rand)}`;
      }).join(' '));
    }
    out.lh = parts.join(' | ');
  }
  return out;
}
