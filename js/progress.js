const REVIEW_DAYS = [1, 3, 7, 16, 35];
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

export const fresh = () => ({ version: 1, steps: {}, fails: {}, learned: {}, days: {} });
export const isLearned = (s, level) => !!s.learned[level.id];
export const current = (s, levels) => levels.find(l => !isLearned(s, l)) || levels[levels.length - 1];
export const stepOf = (s, level) => Math.min(s.steps[level.id] || 0, level.steps.length - 1);
export const dueReview = (s, levels, today) => levels
  .filter(l => s.learned[l.id] && s.learned[l.id].due <= today)
  .sort((a, b) => (s.learned[a.id].due < s.learned[b.id].due ? -1 : 1))[0];

// Returns 'learned', 'up', 'down', 'reviewed', 'review-again' or 'stay'
export function applyResult(s, levels, level, result, today) {
  const known = s.learned[level.id];
  if (known) {
    if (known.due > today) return 'stay';
    known.stage = result.pass ? Math.min(known.stage + 1, REVIEW_DAYS.length - 1) : 0;
    known.due = addDays(today, REVIEW_DAYS[known.stage]);
    return result.pass ? 'reviewed' : 'review-again';
  }
  const step = stepOf(s, level);
  if (!result.pass) {
    s.fails[level.id] = (s.fails[level.id] || 0) + 1;
    if (s.fails[level.id] < 3 || step === 0) return 'stay';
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
