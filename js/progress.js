const REVIEW_DAYS = [1, 3, 7, 16, 35];
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

export const fresh = () => ({ version: 1, steps: {}, fails: {}, learned: {}, days: {}, slow: {}, lessons: {}, place: null, spots: {}, concerts: {} });
// concerts holds the last performance at the end of each chapter, by chapter.
// place is the screen you were on last. spots holds how far you got in each unfinished lesson or level, by id.
export const isLearned = (s, level) => !!s.learned[level.id];
export const current = (s, levels) => levels.find(l => !isLearned(s, l)) || levels[levels.length - 1];
export const stepOf = (s, level) => Math.min(s.steps[level.id] || 0, level.steps.length - 1);

// The step to play now. Each time a level is slowed down, its tempo drops by 15%, to 30 at the lowest.
const planned = (s, level) => level.steps[isLearned(s, level) ? level.steps.length - 1 : stepOf(s, level)];
const slowed = (bpm, times) => (times ? Math.min(bpm, Math.max(30, Math.round(bpm * 0.85 ** times))) : bpm);
export function playing(s, level) {
  const step = planned(s, level);
  return step.bpm ? { ...step, bpm: slowed(step.bpm, s.slow[level.id] || 0), full: step.bpm } : step;
}

// Repairing two bars: start slower than the piece, and rise a notch after two clean plays in a row.
// One clean play at the piece's own tempo and they can go back in.
const lower = (bpm, down) => slowed(bpm, down + 1) < slowed(bpm, down);
export const startFix = bpm => ({ bpm, down: lower(bpm, 0) ? 1 : 0, streak: 0, misses: 0 });
export const fixTempo = fix => slowed(fix.bpm, fix.down);
// Returns 'once-more', 'faster', 'done', 'again' or 'slower'
export function fixResult(fix, clean) {
  if (clean) {
    fix.misses = 0;
    if (!fix.down) return 'done';
    if (++fix.streak < 2) return 'once-more';
    fix.streak = 0; fix.down--;
    return 'faster';
  }
  fix.streak = 0;
  if (++fix.misses < 2 || !lower(fix.bpm, fix.down)) return 'again';
  fix.misses = 0; fix.down++;
  return 'slower';
}
// How much the screen shows you the place while you read in time: the arrow, then only the bar, then nothing.
// When the music is slowed down or being repaired, one step of help comes back.
export function guide(s, level, fixing) {
  if (!level.spec) return 'arrow';
  const at = (isLearned(s, level) ? level.steps.length - 1 : stepOf(s, level)) - (fixing || s.slow[level.id] ? 1 : 0);
  return ['arrow', 'bar', 'none'][Math.max(0, Math.min(2, at))];
}
export function canSlow(s, level) {
  const { bpm } = planned(s, level), times = s.slow[level.id] || 0;
  return !!bpm && !level.improv && slowed(bpm, times + 1) < slowed(bpm, times);
}
export function slower(s, level) {
  if (!canSlow(s, level)) return false;
  s.slow[level.id] = (s.slow[level.id] || 0) + 1;
  s.fails[level.id] = 0;
  return true;
}
export function faster(s, level, times = 1) {
  s.slow[level.id] = Math.max(0, (s.slow[level.id] || 0) - times);
  s.fails[level.id] = 0;
}

export const dueReview = (s, levels, today) => levels
  .filter(l => s.learned[l.id] && s.learned[l.id].due <= today)
  .sort((a, b) => (s.learned[a.id].due < s.learned[b.id].due ? -1 : 1))[0];

// Returns 'learned', 'up', 'down', 'faster', 'slower', 'reviewed', 'review-again', 'review-slower' or 'stay'
export function applyResult(s, levels, level, result, today) {
  const known = s.learned[level.id];
  // A pass below the planned tempo earns some of the speed back. Only full tempo counts as progress.
  if (result.pass && s.slow[level.id]) { faster(s, level, result.strong ? 2 : 1); return 'faster'; }
  if (known) {
    if (known.due > today) {
      if (result.pass) { s.fails[level.id] = 0; return 'stay'; }
      s.fails[level.id] = (s.fails[level.id] || 0) + 1;
      return s.fails[level.id] >= 3 && slower(s, level) ? 'slower' : 'stay';
    }
    known.stage = result.pass ? Math.min(known.stage + 1, REVIEW_DAYS.length - 1) : 0;
    known.due = addDays(today, REVIEW_DAYS[known.stage]);
    if (result.pass) return 'reviewed';
    return slower(s, level) ? 'review-slower' : 'review-again';
  }
  const step = stepOf(s, level);
  if (!result.pass) {
    s.fails[level.id] = (s.fails[level.id] || 0) + 1;
    if (s.fails[level.id] < 3) return 'stay';
    if (step === 0 || s.slow[level.id]) return slower(s, level) ? 'slower' : 'stay';
    s.fails[level.id] = 0;
    s.steps[level.id] = step - 1;
    return 'down';
  }
  s.fails[level.id] = 0;
  const next = step + (result.strong && !level.everyStep ? 2 : 1);
  if (next < level.steps.length) { s.steps[level.id] = next; return 'up'; }
  // Learning a later level first means the earlier ones are already within reach
  for (const l of levels.slice(0, levels.indexOf(level) + 1)) {
    if (!s.learned[l.id]) s.learned[l.id] = { stage: 0, due: addDays(today, 1) };
  }
  return 'learned';
}
