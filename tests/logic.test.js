import test from 'node:test';
import assert from 'node:assert/strict';
import { build, generate, midi, targets } from '../js/music.js';
import { strands, reading, technique, pieces, chordNotes } from '../js/levels.js';
import { scoreTimed, pedalling, dynamics, weakFinger, scoreWaiting } from '../js/scoring.js';
import { playedTempo, timedDetail, buildReport } from '../js/report.js';
import { fresh, applyResult, current, dueReview, addDays } from '../js/progress.js';

const fullBars = (b, name) => {
  for (const hand of ['r', 'l']) {
    if (!b[hand].length) continue;
    for (let bar = 0; bar < b.bars; bar++) {
      const sum = b[hand].filter(e => e.bar === bar).reduce((a, e) => a + e.beats, 0);
      assert.equal(sum, b.time, `${name} ${hand} bar ${bar + 1}`);
    }
  }
};

test('every written score has full bars and playable fingerings', () => {
  for (const l of [...technique, ...pieces]) {
    const b = build(l.score);
    fullBars(b, l.id);
    for (const n of b.notes) assert.match(String(n.finger), /^[1-5]$/, l.id);
    for (const e of b.events) assert.ok(e.rest || e.fingers.length === e.midis.length, l.id);
  }
});
test('a finger never plays two different notes in a row, except by a deliberate shift', () => {
  const found = [];
  for (const l of [...technique, ...pieces]) for (const h of ['r', 'l']) {
    const evs = build(l.score)[h].filter(e => !e.rest);
    evs.forEach((e, i) => { const p = evs[i - 1]; if (p && p.fingers === e.fingers && p.midis[0] !== e.midis[0]) found.push(`${l.id} ${h} bar ${e.bar + 1}`); });
  }
  // Twinkle moves the hand between two phrases, after a long note
  assert.deepEqual(found, ['p-twinkle r bar 3', 'p-twinkle r bar 11']);
});
test('generated reading stays in range, fills bars and ends on the key note', () => {
  for (const l of reading) for (let i = 0; i < 200; i++) {
    const b = build(generate(l.spec));
    fullBars(b, l.id);
    const allowed = new Set(`${l.spec.right || ''} ${l.spec.left || ''}`.trim().split(/\s+/).map(midi));
    assert.ok(b.notes.every(n => allowed.has(n.midi)), l.id);
    assert.equal(b.notes[b.notes.length - 1].midi % 12, midi((l.spec.key || 'C') + '4') % 12, l.id);
  }
});
test('level ids are unique', () => {
  const ids = strands.flatMap(s => s.levels.map(l => l.id));
  assert.equal(new Set(ids).size, ids.length);
});

const exp = [60, 62, 64, 65].map((m, i) => ({ midi: m, t: i * 1000 }));
const play = (f = x => x) => exp.map((e, i) => f({ midi: e.midi, t: e.t, v: 60 }, i));
test('timed scoring', () => {
  assert.ok(scoreTimed(exp, play(), 1000).strong);
  assert.ok(scoreTimed(exp, play(p => ({ ...p, t: p.t + 80 })), 1000).strong, 'constant delay is forgiven');
  assert.ok(!scoreTimed(exp, play((p, i) => ({ ...p, t: p.t + (i % 2 ? 200 : -200) })), 1000).pass, 'uneven fails');
  assert.ok(!scoreTimed(exp, play().slice(1), 1000).pass, 'missing note fails');
  assert.ok(!scoreTimed(exp, [], 1000).pass);
  assert.equal(scoreTimed(exp, [...play(), { midi: 70, t: 0, v: 50 }], 1000).extras, 1);
});
test('touch, pedal and weak finger', () => {
  const notes = [0, 1, 2, 3].map(i => ({ beat: i, hand: 'r', finger: String(1 + (i % 2)) }));
  assert.ok(dynamics(notes, [{ v: 30 }, { v: 30 }, { v: 60 }, { v: 60 }], 4).pass);
  assert.ok(!dynamics(notes, [{ v: 60 }, { v: 60 }, { v: 60 }, { v: 60 }], 4).pass);
  assert.deepEqual(weakFinger(notes, [{ v: 70 }, { v: 30 }, { v: 70 }, { v: 30 }]), { hand: 'r', finger: '2' });
  const chords = [0, 4000, 8000];
  const good = chords.flatMap(t => [{ down: false, t: t + 50 }, { down: true, t: t + 300 }]);
  assert.ok(pedalling(chords, good, 1000).pass);
  assert.ok(!pedalling(chords, [{ down: true, t: 100 }], 1000).pass, 'holding it down throughout fails');
});
test('waiting score', () => {
  assert.ok(scoreWaiting(Array(16).fill({ wrong: 0, ms: 1000 })).strong);
  assert.ok(!scoreWaiting(Array(16).fill({ wrong: 1, ms: 1000 })).pass);
});
test('progress: steps, skipping ahead, review', () => {
  const s = fresh(), day = '2026-12-31';
  assert.equal(current(s, technique), technique[0]);
  assert.equal(applyResult(s, technique, technique[0], { pass: true, strong: true }, day), 'up');
  assert.equal(applyResult(s, technique, technique[0], { pass: true }, day), 'learned');
  assert.equal(current(s, technique), technique[1]);
  assert.equal(dueReview(s, technique, day), undefined);
  assert.equal(dueReview(s, technique, '2027-01-01'), technique[0]);
  assert.equal(applyResult(s, technique, technique[0], { pass: true }, '2027-01-01'), 'reviewed');
  assert.equal(s.learned[technique[0].id].due, '2027-01-04');
  s.steps[technique[4].id] = 2;
  applyResult(s, technique, technique[4], { pass: true }, day);
  assert.equal(current(s, technique), technique[5]);
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
});
test('chords and targets', () => {
  assert.deepEqual(chordNotes('Am'), [69, 72, 76]);
  assert.equal(targets(build(technique[2].score))[0].notes.length, 2);
});

test('played tempo is measured, not assumed', () => {
  const at = ms => [0, 1, 2, 3, 4, 5, 6, 7].map(b => ({ beat: b, t: b * ms }));
  assert.equal(playedTempo(at(1000)), 60);
  assert.equal(playedTempo(at(960)), 62.5);
  assert.equal(playedTempo(at(1000).slice(0, 3)), null, 'too few notes to say');
});
test('attempt detail and report', () => {
  const notes = build({ rh: 'q C4/1 D4/2 E4/3 F4/4 | G4/5 F4/4 E4/3 D4/2' }).notes;
  const start = 5000, want = notes.map(n => ({ midi: n.midi, t: start + n.beat * 1000 }));
  const played = want.filter((_, i) => i !== 5).map((e, i) => ({ midi: e.midi, t: e.t - i * 20, v: 50 + i, held: 900 }));
  played.push({ midi: 70, t: start + 2500, v: 40 });
  const d = timedDetail({ notes, result: scoreTimed(want, played, 1000), beatMs: 1000, start, pedal: [{ down: true, t: start + 1000 }] });
  assert.ok(d.tempo > 60, 'rushing shows as a faster tempo');
  assert.match(d.lines[0], /^bar 1 \(average -30 ms\): C4R1 0 v50 h90, D4R2 -20 v51 h90/);
  assert.match(d.lines[1], /F4R4 MISSED/);
  assert.equal(d.lines[2], 'extra notes: A#4 at beat 3.5');
  assert.equal(d.lines[3], 'pedal: down 2.00');
  const a = { at: '18:00', part: 'Technique', title: 'Five fingers', bpm: 60, result: 'Passed.', ...d };
  const text = buildReport('2026-12-29', { note: 'Wrist hurt', attempts: [a] }, { minutes: 30, earlier: [['2026-12-28', { attempts: [a] }]], learned: ['X'], levels: [['Technique', ['X', 'Y']]] });
  for (const bit of ['click at 60, played at', 'Wrist hurt', '### 2026-12-28', 'Learned: X', '- Technique: X; Y']) assert.ok(text.includes(bit), bit);
  assert.ok(!/undefined|NaN|null/.test(text));
});
