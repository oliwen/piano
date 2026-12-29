const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

// expected: [{midi, t}] and played: [{midi, t, v}], times in ms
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
    return { dt: played[best].t - e.t, v: played[best].v, held: played[best].held };
  });
  const good = hits.filter(Boolean);
  // A constant delay comes from the speakers or the device, not from the player
  const raw = median(good.map(h => h.dt));
  const offset = Math.max(-120, Math.min(120, raw));
  const errors = good.map(h => Math.abs(h.dt - offset));
  const limit = Math.min(120, beatMs * 0.2);
  const extras = played.length - used.size;
  const accuracy = Math.max(0, (good.length - extras * 0.5) / expected.length);
  const steady = good.length ? errors.filter(e => e <= limit).length / good.length : 0;
  return {
    hits, extras, extraNotes: played.filter((_, i) => !used.has(i)), accuracy, steady, drift: Math.round(mean(errors)), late: raw - offset,
    right: good.length, total: expected.length,
    pass: accuracy >= 0.9 && steady >= 0.8,
    strong: accuracy >= 0.97 && steady >= 0.92,
  };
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

// Legato pedal: up as each new chord sounds, then down again before the next one
export function pedalling(chordTimes, pedal, beatMs) {
  let good = 0;
  chordTimes.forEach((t, i) => {
    const next = chordTimes[i + 1] ?? t + beatMs * 4;
    const up = i === 0 || pedal.some(p => !p.down && p.t > t - 200 && p.t < t + 350);
    const down = pedal.some(p => p.down && p.t > t - 50 && p.t < next - 200);
    if (up && down) good++;
  });
  return { good, total: chordTimes.length, pass: good >= chordTimes.length * 0.75 };
}

export function scoreWaiting(tries) {
  const first = tries.filter(t => !t.wrong).length;
  const pace = median(tries.map(t => t.ms)) / 1000;
  const accuracy = first / tries.length;
  return { right: first, total: tries.length, accuracy, pace, pass: accuracy >= 0.85 && pace <= 3, strong: accuracy >= 0.95 && pace <= 1.6 };
}
