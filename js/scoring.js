const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

// Too short is under half the written length. Too long is still down well after the note has ended.
function lengthOf(e, h, beatMs) {
  if (!e.len || h?.held == null) return 'ok';
  if ((h.sounding ?? h.held) < e.len * 0.5) return 'short';
  return h.held > e.len + Math.max(400, beatMs * 0.5) ? 'long' : 'ok';
}

// How long each note sounds: a key let go while the pedal is down rings until the pedal comes up
export function soundingTimes(played, pedal, end) {
  for (const p of played) {
    p.held ??= Math.max(0, end - p.t);
    const off = p.t + p.held, last = pedal.findLast(x => x.t <= off);
    p.sounding = last?.down ? (pedal.find(x => !x.down && x.t > off)?.t ?? Math.max(end, off)) - p.t : p.held;
  }
}

// expected: [{midi, t, len}] and played: [{midi, t, v, held, sounding}], times in ms
export function scoreTimed(expected, played, beatMs) {
  const window = Math.min(400, beatMs * 0.45);
  const used = new Set();
  const hits = expected.map(e => {
    let best = -1;
    played.forEach((p, i) => {
      if (used.has(i) || p.midi !== e.midi || Math.abs(p.t - e.t) > window) return;
      if (best < 0 || Math.abs(p.t - e.t) < Math.abs(played[best].t - e.t)) best = i;
    });
    if (best < 0) return null;
    used.add(best);
    return { dt: played[best].t - e.t, v: played[best].v, held: played[best].held, sounding: played[best].sounding };
  });
  const good = hits.filter(Boolean);
  // A constant delay comes from the speakers or the device, not from the player
  const raw = median(good.map(h => h.dt));
  const offset = Math.max(-120, Math.min(120, raw));
  const errors = good.map(h => Math.abs(h.dt - offset));
  const limit = Math.min(120, beatMs * 0.2);
  const extras = played.length - used.size;
  const accuracy = Math.max(0, (good.length - extras * 0.5) / expected.length);
  // In a short exercise a single slip costs too large a share, so one is always allowed
  const missed = expected.length - good.length;
  const oneSlip = expected.length >= 6 && missed <= 1 && extras <= 1;
  const lengths = hits.map((x, i) => (x ? lengthOf(expected[i], x, beatMs) : null));
  const short = lengths.filter(x => x === 'short').length, long = lengths.filter(x => x === 'long').length;
  const lengthOk = good.length ? 1 - (short + long) / good.length : 0;
  const steady = good.length ? errors.filter(e => e <= limit).length / good.length : 0;
  return {
    hits, extras, extraNotes: played.filter((_, i) => !used.has(i)), accuracy, steady, drift: Math.round(mean(errors)), late: raw - offset,
    right: good.length, total: expected.length,
    // How far each note was from the beat, in ms, for those too far off. Minus is early.
    off: hits.map(x => (x && Math.abs(x.dt - offset) > limit ? Math.round(x.dt - offset) : 0)),
    short, long, lengthOk,
    pass: (accuracy >= 0.9 || oneSlip) && steady >= 0.8 && lengthOk >= 0.75,
    strong: accuracy >= 0.97 && steady >= 0.92 && lengthOk >= 0.9,
  };
}

// The bar that needs work most, or null. A missed note weighs more than an unsteady one.
export function hardBar(notes, { hits, off }) {
  const by = new Map();
  notes.forEach((n, i) => {
    const b = by.get(n.bar) || { bar: n.bar, trouble: 0, early: 0, late: 0, worst: null };
    if (!hits[i]) b.trouble += 2;
    if (off[i]) {
      b.trouble++;
      b[off[i] < 0 ? 'early' : 'late']++;
      if (b.worst == null || Math.abs(off[i]) > Math.abs(off[b.worst])) b.worst = i;
    }
    by.set(n.bar, b);
  });
  const [top] = [...by.values()].sort((a, b) => b.trouble - a.trouble);
  return top?.trouble ? top : null;
}

// What a teacher would do next: 'on', 'slower', 'fix' the hard bar, or play it 'again'
export function nextMove(r, hard) {
  if (r.pass) return 'on';
  // Nothing played, or right notes that still need the loudness or the pedal
  if ((!r.right && !r.extras) || r.notesRight) return 'again';
  if (r.accuracy < 0.6 || r.steady < 0.5) return 'slower';
  return hard ? 'fix' : 'again';
}

// What went wrong at each missed note: the wrong key played in its place, or null if nothing was
export function mistakes(expected, { hits, extraNotes }, beatMs) {
  const left = [...extraNotes];
  return expected.flatMap((e, index) => {
    if (hits[index]) return [];
    const near = left.filter(p => Math.abs(p.t - e.t) <= beatMs * 0.5).sort((a, b) => Math.abs(a.t - e.t) - Math.abs(b.t - e.t))[0];
    if (near) left.splice(left.indexOf(near), 1);
    return [{ index, played: near ? near.midi : null }];
  });
}

// While you play: is this key wrong for this moment? A right key a little early or late is not a wrong key.
export function isWrongKey(expected, midi, t, beatMs) {
  const window = Math.min(400, beatMs * 0.45), nearest = Math.min(...expected.map(e => Math.abs(e.t - t)));
  return !expected.some(e => e.midi === midi && Math.abs(e.t - t) <= Math.max(window, nearest));
}

// Afterwards: every press that matched no note, with the note it was closest to.
// kind is 'wrong' for another key, or 'early', 'late' or 'twice' for the right one.
export function strayKeys(expected, { hits, extraNotes }) {
  return extraNotes.map(p => {
    const near = expected.map((e, index) => ({ e, index, gap: Math.abs(e.t - p.t) }))
      .sort((a, b) => a.gap - b.gap || (b.e.midi === p.midi) - (a.e.midi === p.midi) || !!hits[a.index] - !!hits[b.index])[0];
    const kind = near.e.midi !== p.midi ? 'wrong' : hits[near.index] ? 'twice' : p.t < near.e.t ? 'early' : 'late';
    return { index: near.index, midi: p.midi, kind };
  });
}

// The finger that plays clearly softer than the rest, if there is one
export function weakFinger(notes, hits) {
  const by = {};
  notes.forEach((n, i) => { if (hits[i] && n.finger) (by[n.hand + n.finger] ||= []).push(hits[i].v); });
  const all = mean(hits.filter(Boolean).map(h => h.v));
  const [low] = Object.entries(by).filter(([, v]) => v.length >= 2).map(([k, v]) => [k, mean(v)]).sort((a, b) => a[1] - b[1]);
  return low && low[1] < all * 0.78 ? { hand: low[0][0], finger: low[0][1] } : null;
}

// Second half clearly louder than the first
export function dynamics(notes, hits, lastBeat) {
  const half = side => mean(notes.flatMap((n, i) => (hits[i] && (n.beat >= lastBeat / 2) === side ? [hits[i].v] : [])));
  const ratio = half(true) / (half(false) || 1);
  return { ratio, pass: ratio >= 1.35 };
}

// What the foot did at each chord: good, early or late (when it lifted), held (never lifted),
// open (not pressed again) or unused (it wasn't down before the change)
export function pedalChanges(chordTimes, pedal, beatMs) {
  const downAt = t => !!pedal.findLast(p => p.t <= t)?.down;
  return chordTimes.map((t, i) => {
    const next = chordTimes[i + 1] ?? t + beatMs * 4;
    const up = i === 0 || pedal.some(p => !p.down && p.t > t - 200 && p.t < t + 350);
    const down = pedal.some(p => p.down && p.t > t - 50 && p.t < next - 200) || (i === 0 && downAt(t));
    if (up) return down ? 'good' : 'open';
    if (downAt(t)) return pedal.some(p => !p.down && p.t >= t + 350 && p.t < next - 200) ? 'late' : 'held';
    return pedal.some(p => !p.down && p.t > chordTimes[i - 1] + 350 && p.t <= t - 200) ? 'early' : 'unused';
  });
}
// Legato pedal: up as each new chord sounds, then down again before the next one
export function pedalling(chordTimes, pedal, beatMs) {
  const good = pedalChanges(chordTimes, pedal, beatMs).filter(x => x === 'good').length;
  return { good, total: chordTimes.length, pass: good >= chordTimes.length * 0.75 };
}

export function scoreWaiting(tries) {
  const first = tries.filter(t => !t.wrong).length;
  const pace = median(tries.map(t => t.ms)) / 1000;
  const accuracy = first / tries.length;
  return { right: first, total: tries.length, accuracy, pace, pass: accuracy >= 0.85 && pace <= 3, strong: accuracy >= 0.95 && pace <= 1.6 };
}
