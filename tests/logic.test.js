import test from 'node:test';
import assert from 'node:assert/strict';
import { build, generate, midi, targets, echoes, whereIs, noteName } from '../js/music.js';
import { strands, reading, technique, pieces, ear, chordNotes } from '../js/levels.js';
import { lessons, lessonsFor } from '../js/lessons.js';
import { chapters, path, contents, band, openLevels, partsToday, concertReady, chapterNow, nextIn } from '../js/path.js';
import { scoreTimed, soundingTimes, mistakes, pedalling, pedalChanges, dynamics, weakFinger, scoreWaiting, hardBar, nextMove, isWrongKey, strayKeys } from '../js/scoring.js';
import { playedTempo, timedDetail, buildReport } from '../js/report.js';
import { fresh, applyResult, current, dueReview, addDays, playing, canSlow, slower, startFix, fixTempo, fixResult, guide } from '../js/progress.js';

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
    evs.forEach((e, i) => { const p = evs[i - 1]; if (p && e.midis.length === 1 && p.fingers === e.fingers && p.midis[0] !== e.midis[0]) found.push(`${l.id} ${h} bar ${e.bar + 1}`); });
  }
  // These move the hand between phrases or after a long note, and their tips say so. Chord shapes may slide.
  assert.deepEqual(found, ['p-twinkle r bar 3', 'p-twinkle r bar 11', 'p-grace r bar 5', 'p-greensleeves r bar 9']);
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
test('each pedal change says what went wrong', () => {
  const chords = [0, 4000, 8000], p = (...list) => list.map(([down, t]) => ({ down: down === 'down', t }));
  const is = (list, want, why) => assert.deepEqual(pedalChanges(chords, p(...list), 1000), want, why);
  is([['down', 1000], ['up', 4000], ['down', 5000], ['up', 8050], ['down', 9000]], ['good', 'good', 'good'], 'up on 1, down on 2');
  is([['down', -500], ['up', 4000], ['down', 4300], ['up', 8000], ['down', 8300]], ['good', 'good', 'good'], 'down before the start');
  is([['down', 1000]], ['good', 'held', 'held']);
  is([['down', 1000], ['up', 3000], ['down', 5000], ['up', 9000], ['down', 9500]], ['good', 'early', 'late']);
  is([['down', 1000], ['up', 4000]], ['good', 'open', 'unused']);
  is([], ['open', 'unused', 'unused']);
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

test('echo exercises can’t be guessed', () => {
  for (const l of ear.filter(x => x.ear.type === 'echo')) {
    const all = echoes(l.ear), pool = l.ear.pool.split(' ').map(midi);
    assert.ok(all.length >= 3, `${l.id} has ${all.length} answers`);
    assert.equal(new Set(all.map(String)).size, all.length);
    assert.ok(all.every(p => p[0] === 60 && p.length === l.ear.length && p.every(n => pool.includes(n))), l.id);
  }
});
test('note length counts', () => {
  const want = exp.map(e => ({ ...e, len: 1000 })), end = 4000;
  const run = (held, pedal = []) => { const p = play(x => ({ ...x, held })); soundingTimes(p, pedal, end); return scoreTimed(want, p, 1000); };
  assert.ok(run(950).strong);
  assert.ok(run(600).pass, 'slightly detached is fine');
  assert.ok(!run(30).pass);
  assert.equal(run(30).short, 4);
  assert.ok(run(30, [{ down: true, t: -10 }]).pass, 'the pedal can hold the notes');
  assert.ok(!run(30, [{ down: true, t: -10 }, { down: false, t: 5 }]).pass, 'a pedal that is up can’t');
  assert.equal(run(1900).long, 4);
  const last = play((p, i) => ({ ...p, held: i < 3 ? 950 : undefined }));
  soundingTimes(last, [], end);
  assert.ok(scoreTimed(want, last, 1000).strong, 'a last note still held is full length');
});
test('one slip is allowed in a short exercise, two are not', () => {
  const want = Array.from({ length: 8 }, (_, i) => ({ midi: 60 + i, t: i * 1000 }));
  const wrong = n => want.map((e, i) => ({ ...e, v: 60, midi: i < n ? 40 : e.midi }));
  assert.ok(scoreTimed(want, wrong(1), 1000).pass);
  assert.ok(!scoreTimed(want, wrong(1), 1000).strong);
  assert.ok(!scoreTimed(want, wrong(2), 1000).pass);
  assert.ok(!scoreTimed(want.slice(0, 3), wrong(1).slice(0, 3), 1000).pass, 'not in a single bar');
});
test('tempo drops when it’s too hard and comes back with passes', () => {
  const s = fresh(), l = technique[0], day = '2026-12-31', fail = { pass: false }, pass = { pass: true };
  assert.deepEqual([1, 2, 3].map(() => applyResult(s, technique, l, fail, day)), ['stay', 'stay', 'slower']);
  assert.equal(playing(s, l).bpm, 51);
  assert.equal(applyResult(s, technique, l, pass, day), 'faster');
  assert.equal(playing(s, l).bpm, 60);
  assert.equal(applyResult(s, technique, l, pass, day), 'up');
  while (canSlow(s, l)) slower(s, l);
  assert.equal(playing(s, l).bpm, 30);
  assert.equal(slower(s, l), false);
  assert.ok(!canSlow(s, reading[0]), 'nothing to slow without a beat');
});
test('a failed review slows down, and only full tempo counts as reviewed', () => {
  const s = fresh(), l = technique[0];
  s.learned[l.id] = { stage: 2, due: '2027-01-01' };
  assert.equal(applyResult(s, technique, l, { pass: false }, '2027-01-01'), 'review-slower');
  assert.equal(playing(s, l).bpm, 78);
  assert.equal(applyResult(s, technique, l, { pass: true }, '2027-01-02'), 'faster');
  assert.equal(s.learned[l.id].due, '2027-01-02');
  assert.equal(applyResult(s, technique, l, { pass: true }, '2027-01-02'), 'reviewed');
});
test('pieces speed up by less than 20% at a time with hands together', () => {
  for (const p of pieces) {
    const both = p.steps.filter(x => x.hands === 'both').map(x => x.bpm);
    both.slice(1).forEach((b, i) => assert.ok(b > both[i] && b / both[i] < 1.2, `${p.id} ${both[i]} to ${b}`));
  }
  assert.deepEqual(pieces.map(p => p.steps.at(-1).bpm), [80, 80, 88, 76, 88, 72, 69, 84, 96, 96, 84, 80, 80, 100, 104, 92, 84]);
});

test('mistakes name the key played instead, or nothing', () => {
  const played = [exp[0], { midi: 63, t: 1050 }, exp[3]].map(e => ({ ...e, v: 60 }));
  assert.deepEqual(mistakes(exp, scoreTimed(exp, played, 1000), 1000), [{ index: 1, played: 63 }, { index: 2, played: null }]);
});
test('keys are described from middle C', () => {
  assert.deepEqual([60, 67, 72, 74, 48, 43].map(whereIs), ['middle C', 'the G above middle C', 'the C above middle C', 'the second D above middle C', 'the C below middle C', 'the second G below middle C']);
});

test('lessons are well formed and tied to real levels', () => {
  const ids = strands.flatMap(x => x.levels.map(l => l.id));
  for (const l of lessons) {
    l.before.forEach(id => assert.ok(ids.includes(id), `${l.id}: ${id}`));
    l.cards.forEach((c, i) => {
      const at = `${l.id} card ${i + 1}`;
      assert.equal([c.foot, c.change, c.tap, c.choose, c.together, c.play || c.staff].filter(Boolean).length, 1, at);
      if (c.choose) assert.ok(c.choose[c.answer] && c.choose.length <= 3 && c.hint, at);
      if (c.staff || c.picture) fullBars(build(c.staff || c.picture), at);
      if (c.change) { fullBars(build(c.change), at); assert.equal(c.names.split(' ').length, targets(build(c.change)).length, at); }
      if (c.places) {
        const notes = c.play.split(' ');
        let place;
        notes.forEach((n, j) => { place = c.places[j]?.split(' ') || place; assert.equal(place[c.fingers[j] - 1], n, `${at}: the drawn finger is on the key it plays`); });
      }
      if (c.numbers) assert.ok(build(c.staff || c.picture).events.every(e => e.rest || e.fingers), at);
      if (c.foot) assert.ok(c.foot.split(' ').every(x => ['up', 'down', 'off'].includes(x) || midi(x)), at);
      if (c.tap) fullBars(build({ time: c.time, rh: c.tap.replace(/x/g, 'G4') }), at);
      if (c.fingers) assert.equal(c.fingers.length, (c.play || c.together).split(' ').length, at);
      for (const n of [c.play, c.together, c.listen].filter(Boolean).join(' ').split(/[ +]/).map(n => n.replace('~', '')).filter(n => n && n !== 'r')) assert.ok(midi(n) >= 36 && midi(n) <= 84, at);
    });
  }
});
test('theory arrives before the level that needs it, once', () => {
  const s = fresh();
  assert.deepEqual(lessonsFor(s, technique[0]).map(l => l.id), ['l-keys', 'l-fingers', 'l-beat', 'l-treble']);
  s.lessons = { 'l-keys': 'done', 'l-fingers': 'skipped', 'l-beat': 'done', 'l-treble': 'done' };
  assert.deepEqual(lessonsFor(s, pieces[0]).map(l => l.id), ['l-bass', 'l-rests']);
  // No piece or exercise uses a rest, short note, dot, sharp or three-time that hasn't been explained
  const needs = { 'l-eighths': b => b.events.some(e => e.dur[0] === 'e'), 'l-dotted': b => b.events.some(e => e.dur === 'qd'), 'l-rests': b => b.events.some(e => e.rest), 'l-sharps': b => b.key !== 'C' || b.events.some(e => e.pitches.some(p => p.includes('#'))), 'l-flats': b => b.key === 'F', 'l-symbols': b => !!b.chords, 'l-inversions': b => b.r.some(e => e.midis.length === 3 && e.midis[2] - e.midis[0] > 7), 'l-three': b => b.time === 3, 'l-bass': b => b.l.length > 0, 'l-low': b => b.l.some(e => e.midis.some(m => m < 48)), 'l-high': b => b.r.some(e => e.midis.some(m => m > 69)), 'l-offbeat': b => b.events.some((e, i, all) => e.dur === 'qd' && all[i + 1]?.dur === 'qd') };
  for (const list of [technique, pieces, reading]) for (const [id, used] of Object.entries(needs)) {
    const first = list.find(l => used(build(l.score || generate(l.spec))));
    if (!first) continue;
    const by = list.findIndex(l => lessons.find(x => x.id === id).before.includes(l.id));
    assert.ok(by >= 0 && by <= list.indexOf(first), `${id} is needed by ${first.id}`);
  }
});
test('the hard bar is the one with most missed notes, then the most unsteady one', () => {
  const notes = [0, 0, 1, 1, 2, 2].map(bar => ({ bar })), hit = { dt: 0 };
  assert.equal(hardBar(notes, { hits: Array(6).fill(hit), off: [0, 0, 0, 0, 0, 0] }), null);
  assert.equal(hardBar(notes, { hits: [hit, hit, hit, hit, null, hit], off: [0, 0, 130, 0, 0, 0] }).bar, 2);
  const late = hardBar(notes, { hits: Array(6).fill(hit), off: [0, 0, 130, 160, 0, -125] });
  assert.deepEqual([late.bar, late.late, late.early, late.worst], [1, 2, 0, 3]);
});
test('what comes next depends on how it went', () => {
  const r = { pass: false, right: 8, extras: 0, accuracy: 0.8, steady: 0.9 };
  assert.equal(nextMove({ ...r, pass: true }, null), 'on');
  assert.equal(nextMove(r, { bar: 1 }), 'fix');
  assert.equal(nextMove({ ...r, accuracy: 0.5 }, { bar: 1 }), 'slower');
  assert.equal(nextMove({ ...r, accuracy: 1, steady: 0.3 }, { bar: 1 }), 'slower');
  assert.equal(nextMove(r, null), 'again');
  assert.equal(nextMove({ ...r, right: 0, accuracy: 0 }, { bar: 0 }), 'again', 'silence is not a reason to slow down');
  assert.equal(nextMove({ ...r, notesRight: true }, { bar: 1 }), 'again', 'only the loudness or the pedal was missing');
});
test('unsteady notes are measured from the player’s own beat', () => {
  const expected = [0, 1, 2, 3, 4, 5].map(i => ({ midi: 60 + i, t: i * 1000 }));
  const r = scoreTimed(expected, expected.map((e, i) => ({ midi: e.midi, t: e.t + 50 + (i === 3 ? 200 : 0), v: 60 })), 1000);
  assert.deepEqual(r.off, [0, 0, 0, 200, 0, 0]);
});
test('repairing bars: slow until clean twice, then once at full tempo', () => {
  const fix = startFix(66);
  assert.equal(fixTempo(fix), 56);
  assert.equal(fixResult(fix, true), 'once-more');
  assert.equal(fixResult(fix, false), 'again');
  assert.equal(fixResult(fix, true), 'once-more', 'a slip starts the count again');
  assert.equal(fixResult(fix, true), 'faster');
  assert.equal(fixTempo(fix), 66);
  assert.equal(fixResult(fix, false), 'again');
  assert.equal(fixResult(fix, false), 'slower');
  assert.equal(fixTempo(fix), 56);
  fixResult(fix, true); fixResult(fix, true);
  assert.equal(fixResult(fix, true), 'done');
  const slowest = startFix(30);
  assert.equal(fixTempo(slowest), 30);
  assert.equal(fixResult(slowest, false), 'again');
  assert.equal(fixResult(slowest, false), 'again', 'never below 30');
  assert.equal(fixResult(slowest, true), 'done');
});
test('the arrow fades with each step, and help returns when it gets hard', () => {
  const s = fresh(), level = reading.find(l => l.id === 'r-dotted');
  assert.equal(guide(s, level), 'arrow');
  s.steps[level.id] = 1;
  assert.equal(guide(s, level), 'bar');
  s.steps[level.id] = 2;
  assert.equal(guide(s, level), 'none');
  assert.equal(guide(s, level, true), 'bar', 'while repairing bars');
  slower(s, level);
  assert.equal(guide(s, level), 'bar', 'while slowed down');
  s.slow = {}; s.learned[level.id] = { stage: 0, due: '2026-12-30' };
  assert.equal(guide(s, level), 'none', 'in a review');
  assert.equal(guide(fresh(), pieces[0]), 'arrow', 'pieces keep it');
});
test('reading says where each hand goes, and F major has B flat', () => {
  const tip = id => reading.find(l => l.id === id).tips[0];
  assert.match(tip('r-treble'), /right thumb on middle C\./);
  assert.match(tip('r-high'), /right thumb on the C above middle C\./);
  assert.match(tip('r-low'), /left little finger on the second G below middle C\./);
  assert.match(tip('r-together'), /right thumb on middle C, left little finger on the C below middle C\./);
  assert.equal(noteName(midi('Bb4'), 'F'), 'B♭');
  assert.equal(noteName(midi('A#4')), 'A♯');
});
test('chord names match the music', () => {
  const named = pieces.filter(p => p.score.chords);
  assert.deepEqual(named.map(p => p.id), ['p-close', 'p-chords', 'p-canon', 'p-ballad', 'p-offbeat']);
  for (const p of named) {
    const b = build(p.score);
    assert.equal(b.chords.length, b.bars, p.id);
    b.chords.forEach((names, bar) => names.forEach((name, i) => {
      const at = `${p.id} bar ${bar + 1} ${name}`, from = (bar + i / names.length) * b.time, to = from + b.time / names.length;
      const tones = [0, name.endsWith('m') ? 3 : 4, 7].map(n => (midi(`${name[0]}4`) + n) % 12);
      assert.equal(b.l.find(e => e.beat === from).midis[0] % 12, tones[0], at);
      for (const e of [...b.l, ...b.r.filter(x => x.midis.length > 1)]) if (e.beat >= from && e.beat < to) for (const m of e.midis) assert.ok(tones.includes(m % 12) || p.id === 'p-offbeat', at);
    }));
  }
});
test('inversions come before the pieces and ear levels that build on them', () => {
  const order = ear.map(l => l.id);
  assert.equal(order.indexOf('e-inversions'), order.indexOf('e-chords') + 1);
  const s = fresh();
  assert.deepEqual(lessonsFor(s, pieces.find(p => p.id === 'p-close')).map(l => l.id), ['l-chords', 'l-minor', 'l-inversions', 'l-symbols']);
});
test('a wrong key is told apart from a right key at the wrong moment', () => {
  const beat = 1000, expected = [60, 62, 64].map((m, i) => ({ midi: m, t: i * beat }));
  assert.equal(isWrongKey(expected, 62, 1050, beat), false);
  assert.equal(isWrongKey(expected, 62, 1480, beat), false); // late, but still the right key
  assert.equal(isWrongKey(expected, 61, 1050, beat), true);
  assert.equal(isWrongKey(expected, 64, 1050, beat), true);  // the next note, a whole beat too soon
  const eighths = [60, 62].map((m, i) => ({ midi: m, t: i * 500 }));
  assert.equal(isWrongKey(eighths, 62, 0, beat), true);
  const kinds = presses => strayKeys(expected, scoreTimed(expected, presses.map(([midi, t]) => ({ midi, t, v: 60 })), beat)).map(s => [s.index, s.midi, s.kind]);
  assert.deepEqual(kinds([[60, 0], [62, 1000], [64, 2000]]), []);
  assert.deepEqual(kinds([[60, 0], [63, 1010], [64, 2000]]), [[1, 63, 'wrong']]);
  assert.deepEqual(kinds([[60, 0], [62, 1450], [64, 2000]]), [[1, 62, 'late']]);
  assert.deepEqual(kinds([[60, 0], [62, 1000], [62, 1300], [64, 2000]]), [[1, 62, 'twice']]);
});

test('the path holds every level and lesson once, in an order that builds up', () => {
  const all = strands.flatMap(s => s.levels);
  assert.equal(path.length, all.length);
  assert.equal(new Set(path).size, all.length);
  assert.ok(path.every(Boolean));
  for (const s of strands) assert.deepEqual(path.filter(l => s.levels.includes(l)), s.levels, `${s.id} keeps its own order`);
  const shown = chapters.flatMap(contents).filter(x => x.lesson).map(x => x.lesson.id);
  assert.deepEqual([...shown].sort(), lessons.map(l => l.id).sort());
  const before = (a, b) => assert.ok(path.findIndex(l => l.id === a) < path.findIndex(l => l.id === b), `${a} before ${b}`);
  before('t-touch', 'p-light'); before('r-eighths', 'p-ode'); before('e-inversions', 'p-close'); before('t-pedal', 'p-ballad'); before('r-bass', 'p-question');
});
test('concerts fit what has been learned, and the band keeps off your keys', () => {
  for (const { id, song } of chapters) {
    const b = build(song.score);
    fullBars(b, id);
    if (song.lead) fullBars(build({ time: b.time, rh: song.lead }), id);
    assert.equal(song.chords.split('|').length, b.bars, id);
    assert.ok(b.events.every(e => e.rest || e.fingers.length === e.midis.length), `${id} has fingers`);
    const lead = song.lead ? build({ rh: song.lead }).notes : [], others = band(song, b, lead), mine = new Set(b.notes.map(n => n.midi));
    assert.ok(others.length > b.bars && others.every(n => !mine.has(n.midi) && n.midi >= 36 && n.midi <= 84 && n.beat + n.beats <= b.bars * b.time), id);
    assert.equal(others.filter(n => lead.some(l => l.midi === n.midi && l.beat === n.beat)).length, lead.length, `${id}: the whole tune is there`);
    assert.ok(b.notes.every(n => n.midi >= 36 && n.midi <= 84), id);
  }
});
test('daily practice follows the path', () => {
  const s = fresh(), day = '2026-12-31', ids = () => partsToday(s, day).map(p => p.strand.id);
  assert.deepEqual(ids(), ['improvising', 'technique', 'ear', 'reading'], 'music first, and the first piece waits for its notes');
  assert.ok(partsToday(s, day).every(p => p.minutes <= 5), 'short parts');
  const learn = id => { s.learned[id] = { stage: 0, due: '2027-02-01' }; };
  ['i-black', 't-five-r', 'e-two'].forEach(learn);
  assert.ok(ids().includes('pieces'));
  assert.equal(nextIn(s, strands[4]).id, 'i-black', 'there is always something to improvise');
  assert.equal(concertReady(s), undefined);
  chapters[0].levels.forEach(learn);
  assert.equal(concertReady(s), chapters[0]);
  assert.equal(chapterNow(s), chapters[1]);
  s.concerts['c-first'] = { done: true };
  assert.equal(concertReady(s), undefined);
  // At every point on the way there are at least two kinds of practice, and never a dead end
  for (const l of path) { learn(l.id); assert.ok(partsToday(s, day).length >= 2, l.id); }
  assert.equal(openLevels(s).length, 0);
  assert.equal(partsToday(s, day).length, 5, 'when all is learned, all parts stay open');
});
