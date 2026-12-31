import { build, generate, targets, echoes, midi, noteName, whereIs } from './music.js';
import { strands, chordNotes, chordLabel } from './levels.js';
import { lessons, lessonsFor } from './lessons.js';
import { chapters, contents, chapterNow, concertReady, openLevels, nextIn, partsToday, strandOf, path } from './path.js';
import { concert } from './concert.js';
import { teach } from './lesson.js';
import { scoreTimed, soundingTimes, mistakes, scoreWaiting, weakFinger, dynamics, pedalling, hardBar, nextMove, isWrongKey, strayKeys } from './scoring.js';
import { fresh, applyResult, current, stepOf, playing, canSlow, slower, faster, isLearned, dueReview, dayKey, addDays, startFix, fixTempo, fixResult, guide } from './progress.js';
import { buildReport, timedDetail, fullName } from './report.js';
import * as piano from './piano.js';
import { draw } from './staff.js';
import * as awake from './awake.js';

const KEY = 'piano-practice';
const app = document.getElementById('app');
const h = (tag, props = {}, ...kids) => {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...kids.filter(k => k != null));
  return el;
};
// A numbered button can be pressed with that white key, counted from the far left of the piano
const num = (key, el) => { el.dataset.key = key; return el; };
let lastMenu = -Infinity;
piano.onMenu(key => {
  awake.stir();
  const now = performance.now();
  const button = document.querySelector(`[data-key="${key}"]`);
  if (!button || (key.length === 1 && now - lastMenu < 300)) return false;
  lastMenu = now;
  button.click();
  return true;
});
addEventListener('pointerdown', () => { piano.wake(); awake.stir(); });
piano.onInput(awake.stir);
const awakeNote = h('p', { className: 'dim', hidden: true }, 'This browser won’t let the app keep the screen on. On an iPad, set Settings, Display & Brightness, Auto-Lock to Never while you practise.');
awake.state.onchange = () => { awakeNote.hidden = !awake.state.refused; };

const load = () => { try { return { ...fresh(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return fresh(); } };
let saved = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(saved));
const today = () => dayKey();
const dayOf = key => (saved.days[key] ||= { seconds: 0, blocks: {} });
const seconds = key => saved.days[key]?.seconds || 0;
let leave = () => {};

// ---------- recordings: every attempt, kept in this browser for the last 30 practice days ----------
const TAPES = 'piano-recordings';
const loadTapes = () => { try { return JSON.parse(localStorage.getItem(TAPES)) || {}; } catch { return {}; } };
let tapes = loadTapes(), tapeProblem = false;
function saveTapes() {
  const keys = Object.keys(tapes).sort();
  while (keys.length > 30) delete tapes[keys.shift()];
  try { localStorage.setItem(TAPES, JSON.stringify(tapes)); tapeProblem = false; } catch { tapeProblem = true; }
}
function record(attempt) {
  const at = new Date().toTimeString().slice(0, 5);
  (tapes[today()] ||= { note: '', attempts: [] }).attempts.push({ at, lines: [], ...attempt });
  saveTapes();
}

// ---------- piano connection ----------
const stateText = document.getElementById('pianostate');
const connected = () => piano.state.inputs.length > 0;
let was = null;
piano.state.onchange = () => {
  stateText.textContent = connected() ? 'Piano connected. Numbers are its white keys, from the far left.' : 'No piano connected';
  document.body.classList.toggle('piano', connected());
  // Plugging in opens the screen that was waiting; unplugging stops practice
  if (was !== null && was !== connected()) { was = connected(); route(); }
  was = connected();
  if (was) awake.stir();
};
function connector() {
  const problem = h('p', { id: 'problem' });
  problem.setAttribute('role', 'status');
  const button = h('button', { id: 'connect', className: 'main', onclick: async () => {
    piano.wake();
    problem.textContent = '';
    problem.textContent = await piano.connect();
  } }, 'Connect piano');
  return { button, problem };
}
function needPiano() {
  const { button, problem } = connector();
  app.replaceChildren(
    h('h1', {}, 'Connect your piano'),
    h('p', {}, 'Plug in the piano and switch it on. Practice opens as soon as it’s connected.'),
    h('div', { className: 'actions' }, button, h('button', { onclick: () => go('#home') }, 'Back')), problem);
}

// ---------- on-screen keys ----------
function keyboard(low, high) {
  const box = h('div', { className: 'keys' }), els = {};
  const black = n => [1, 3, 6, 8, 10].includes(n % 12);
  let whites = 0;
  for (let n = low; n <= high; n++) if (!black(n)) whites++;
  const w = 100 / whites;
  let i = 0;
  for (let n = low; n <= high; n++) {
    const b = black(n), el = h('div', { className: `key ${b ? 'b' : 'w'}` });
    el.dataset.midi = n;
    el.style.width = `${b ? w * 0.62 : w}%`;
    el.style.left = `${b ? i * w - w * 0.31 : i * w}%`;
    if (!b) i++;
    if (n % 12 === 0) el.append(h('span', { className: n === 60 ? 'middle' : '' }, 'C'));
    els[n] = el;
    box.append(el);
  }
  const off = piano.onInput(e => { if (e.type !== 'pedal') els[e.midi]?.classList.toggle('down', e.type === 'on'); });
  return { box, off,
    // A key that wasn't the right one, shown long enough to see after a quick press
    wrong: n => { const el = els[n]; if (!el) return; clearTimeout(el.timer); el.classList.add('wrong'); el.timer = setTimeout(() => el.classList.remove('wrong'), 1200); },
    // fingers: which finger goes on a marked key, by key number
    hint: (list = [], fingers = {}) => Object.entries(els).forEach(([n, el]) => {
      el.classList.toggle('hint', list.includes(Number(n)));
      if (fingers[n]) el.dataset.finger = fingers[n]; else delete el.dataset.finger;
    }),
    light: (n, on) => els[n]?.classList.toggle('demo', on),
    dark: () => Object.values(els).forEach(el => el.classList.remove('demo')) };
}

// ---------- a small celebration ----------
// A step gets a few notes, a level more, and a concert the most
function cheer(big, step) {
  const box = h('div', { className: 'cheer' }, ...Array.from({ length: big ? 28 : step ? 5 : 12 }, (_, i) => {
    const el = h('span', {}, '♪♫♩♬'[i % 4]);
    el.style.left = `${4 + Math.random() * 92}%`; el.style.animationDelay = `${Math.random() * (big ? 1.2 : 0.4)}s`;
    return el;
  }));
  box.setAttribute('aria-hidden', 'true');
  document.body.append(box);
  setTimeout(() => box.remove(), 4200);
  if (step) return;
  const t = performance.now() + 150, run = piano.timeline();
  [72, 76, 79, 84].forEach((m, i) => run.note(m, t + i * 90, 700, 46));
}

// ---------- one level ----------
const HAND = { r: 'Right hand', l: 'Left hand', both: 'Hands together' };
function practice(strand, level, root, onWork) {
  let spot = saved.spots[level.id];
  if (spot?.step !== stepOf(saved, level)) spot = null; // the level has moved on since
  let run = null, stops = [], music = null, climbed = false;
  let part = null, fix = null, fixed = false;       // the first and last bar being repaired, and how the repair is going
  let move = null, tried = false, heard = false; // what the last attempt calls for, and what you have done so far
  let paused = null; // the answers so far, in an exercise without a beat that was stopped halfway
  // The step you just passed, with its music, so it can be played again. That never changes your progress.
  let last = null, repeating = false;
  const progress = () => (repeating ? last.progress : saved);
  const step = () => playing(progress(), level);
  const name = n => noteName(n, music?.built.key);
  const tempo = () => (fix ? fixTempo(fix) : step().bpm);
  const say = (text, cls = '', more = '') => { note.className = cls; note.replaceChildren(text, more ? h('small', {}, more) : ''); };
  const listen = fn => { piano.setPlaying(true); const off = piano.onInput(fn); stops.push(off); return off; };
  const halt = () => { run?.stop(); run = null; stops.forEach(f => f()); stops = []; keys.dark(); piano.setPlaying(false); };

  const stepLine = h('p', { className: 'dim' });
  const startLine = h('p', { className: 'dim' });
  const stage = h('div'), note = h('div', { id: 'say' }), actions = h('div', { className: 'actions' }), tipBox = h('div');
  // One tip at a time: each step brings the next one, and the rest are a tap away
  const showTip = () => {
    const i = Math.min(stepOf(progress(), level), level.tips.length - 1), rest = level.tips.filter((_, k) => k !== i);
    tipBox.replaceChildren(h('p', { className: 'tip' }, level.tips[i]), rest.length ? h('details', {}, h('summary', {}, 'More tips'), h('ul', { className: 'tips' }, ...rest.map(t => h('li', {}, t)))) : '');
  };
  note.setAttribute('role', 'status');
  const deep = level.spec?.left && midi(level.spec.left.split(' ')[0]) < 48;
  const keys = keyboard(deep || level.improv || strand.id === 'technique' || strand.id === 'pieces' ? 36 : 48, 84);
  root.replaceChildren(
    tipBox, stepLine, stage, note, actions, startLine, keys.box,
  );

  // Keeps your place in this level, so it can go on from here after a break
  const remember = () => {
    onWork?.();
    if (repeating) return;
    saved.spots[level.id] = { step: stepOf(saved, level), source: level.spec && music.source, hard: music?.hard, move, fix, fixed, paused };
    save();
  };
  const tape = (result, more = {}) => {
    const s = step();
    record({ part: strand.title, title: level.title, hands: s.hands && HAND[s.hands].toLowerCase(), bpm: tempo() || undefined, result, ...more });
  };
  const describe = () => {
    showTip();
    const s = step(), n = level.steps.length;
    if (part) { stepLine.textContent = `Fixing bars ${partName()}: ${tempo()} beats a minute${fix.down ? `, on the way to ${fix.bpm}` : ''}`; return; }
    const what = [s.hands && HAND[s.hands], s.bpm ? `${s.bpm} beats a minute${s.bpm < s.full ? `, slowed down from ${s.full}` : ''}` : level.spec ? 'No beat, take your time' : ''].filter(Boolean).join(', ');
    const where = repeating ? `Step ${last.number} of ${n} once more, just for practice` : isLearned(saved, level) ? 'Learned, playing to keep it fresh' : `Step ${stepOf(saved, level) + 1} of ${n}`;
    const help = level.spec && s.bpm ? { bar: '. No arrow now, only the bar is shaded', none: '. Nothing marks the place, so keep your eyes one note ahead' }[guide(progress(), level)] || '' : '';
    stepLine.textContent = (what ? `${where}: ${what.toLowerCase()}` : where) + help;
  };
  const buttons = (...list) => actions.replaceChildren(...list.filter(Boolean).map(([label, fn, main], i) => {
    const el = h('button', { onclick: () => { piano.wake(); fn(); }, className: main ? 'main' : '' }, label);
    // Faster is touch only, because every key is taken
    return label === 'Faster' ? el : num({ Stop: '1+2', 'Hear it again': '1+3', Slower: 4 }[label] || i + 1, el);
  }));

  function finish(result, text, more, next = result.pass ? 'on' : 'again') {
    halt();
    if (repeating) {
      paused = null; repeating = false;
      say(`${text} ${result.pass ? 'Good.' : `Step ${last.number} still counts as passed.`}`, result.pass ? 'good' : 'bad', more);
      describe();
      return ready(true);
    }
    const before = isLearned(saved, level), was = stepOf(saved, level) + 1;
    const passed = { steps: { ...saved.steps }, slow: { ...saved.slow }, learned: { ...saved.learned } };
    const outcome = applyResult(saved, strand.levels, level, result, today());
    save();
    climbed = outcome === 'up';
    if (outcome === 'learned') {
      const news = path.filter(l => isLearned(saved, l) && !passed.learned[l.id]).map(l => l.id), day = dayOf(today());
      day.learned = [...new Set([...(day.learned || []), ...news])];
      cheer();
    } else if (climbed) cheer(false, true);
    last = climbed || outcome === 'learned' ? { progress: passed, number: was, music, learned: outcome === 'learned' } : null;
    paused = null;
    // When the app has already made it easier, hear it that way before you play
    const eased = ['slower', 'down', 'review-slower'].includes(outcome);
    move = eased ? 'listen' : next === 'slower' && !canSlow(saved, level) ? (music.hard ? 'fix' : 'again') : next;
    if (move === 'fix' && !music.hard) move = 'again';
    if (result.pass) { delete saved.spots[level.id]; save(); } else remember();
    const here = stepOf(saved, level) + 1, tempo = step().bpm ? `, at ${step().bpm} beats a minute` : '';
    const tail = {
      learned: `Level learned. ${concertReady(saved)?.levels.includes(level.id) ? 'That was the last one in this chapter, so your concert is ready!' : 'It will come back for review tomorrow.'}`,
      up: here > was + 1 ? `Very secure, so you’ve jumped past step ${was + 1}. Next is step ${here}${tempo}.` : `Next is step ${here}${tempo}.`,
      down: 'Let’s make it easier for a moment and build back up.',
      slower: 'Let’s take it slower. Pass it here and the speed comes back.',
      faster: step().bpm < step().full ? 'Now a little faster.' : 'Now back at the planned speed.',
      reviewed: 'Still there. The next review will be later.',
      'review-again': 'A little rusty. It will come back tomorrow.',
      'review-slower': 'A little rusty, so take it slower now. It will come back tomorrow.',
      stay: { on: 'Good.', slower: 'Too fast for now. Let’s take it down and get it right.', fix: `Bars ${music?.hard && barNames(music.hard)} need some care.` }[move] || 'Try it again.',
    }[outcome];
    say(`${text} ${tail}`, result.pass ? 'good' : 'bad', more);
    describe();
    actions.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    ready(true);
  }

  // ----- playing in time -----
  function showScore(fingers) {
    stage.innerHTML = '';
    const box = h('div', { id: 'score' });
    stage.append(box);
    music.view = draw(box, music.built, { fingers });
  }
  // Marks each note while it lasts, with the arrow above the newest ones
  function follow(first, last, time) {
    const { built, view } = music, starts = new Map();
    for (const e of built.events) {
      if (e.rest || e.bar < first || e.bar > last) continue;
      run.at(time(e.beat), () => view.mark(e, 'now'));
      run.at(time(e.beat + e.beats) - 30, () => view.mark(e));
      starts.set(e.beat, [...(starts.get(e.beat) || []), e]);
    }
    starts.forEach((evs, beat) => run.at(time(beat), () => view.point(evs, false)));
  }
  function timed() {
    halt();
    piano.wake();
    tried = true;
    remember();
    const { built, view } = music, bpm = tempo(), beatMs = 60000 / bpm;
    view.clear(); keys.hint();
    const [first, last] = part || [0, built.bars - 1], help = guide(progress(), level, !!fix);
    const notes = built.notes.filter(n => n.bar >= first && n.bar <= last);
    const from = first * built.time, beats = (last - first + 1) * built.time;
    const start = performance.now() + 400 + built.time * beatMs;
    const time = beat => start + (beat - from) * beatMs;
    const played = [], pedal = [], expected = notes.map(n => ({ midi: n.midi, t: time(n.beat), len: n.beats * beatMs }));
    run = piano.timeline();
    for (let b = -built.time; b < beats; b++) run.click(start + b * beatMs, ((b % built.time) + built.time) % built.time === 0);
    for (let b = 0; b < built.time; b++) run.at(start - (built.time - b) * beatMs, () => say(`Get ready: ${b + 1}`));
    for (let b = first; b <= last; b++) run.at(time(b * built.time) - 60, () => { if (help !== 'none') view.bar(b); if (b === first) say('Play'); });
    if (help === 'arrow') follow(first, last, time);
    listen(e => {
      if (e.type === 'on' && e.t > start - beatMs * 0.5) {
        played.push({ midi: e.midi, t: e.t, v: e.v });
        if (isWrongKey(expected, e.midi, e.t, beatMs)) {
          keys.wrong(e.midi);
          view.flag(notes[expected.reduce((a, x, i) => (Math.abs(x.t - e.t) < Math.abs(expected[a].t - e.t) ? i : a), 0)].ev, e.midi);
        }
      }
      if (e.type === 'off') { const p = played.findLast(x => x.midi === e.midi && x.held == null); if (p) p.held = e.t - p.t; }
      if (e.type === 'pedal') pedal.push(e);
    });
    buttons(['Stop', () => { tape(`Stopped after ${played.length} notes.`); halt(); view.bar(-1); view.clear(); say('Stopped.'); ready(true); }]);
    run.at(time(from + beats) + 250, () => {
      view.bar(-1); view.point();
      soundingTimes(played, pedal, time(from + beats));
      const r = scoreTimed(expected, played, beatMs);
      built.events.filter(e => !e.rest && e.bar >= first && e.bar <= last).forEach(e => {
        const has = test => notes.some((n, i) => n.ev === e && test(i));
        view.mark(e, has(i => !r.hits[i]) ? 'bad' : !r.pass && has(i => r.off[i]) ? 'off' : 'good');
      });
      const slips = mistakes(expected, r, beatMs), stray = strayKeys(expected, r);
      view.unflag();
      stray.forEach(s => view.flag(notes[s.index].ev, s.midi, s.kind));
      const legend = stray.some(s => s.kind === 'wrong') ? ' Each red cross is a key you played that isn’t in the music.' : '';
      const more = coach(r, notes, played, slips, { pedal, time, beatMs, lastBeat: beats });
      const text = `${r.right} of ${r.total} notes right.`, hard = hardBar(notes, r);
      tape(`${text} ${r.pass ? 'Passed.' : 'Not passed.'} ${more}`, { ...timedDetail({ notes, result: r, beatMs, pedal, start: time(0) }), bar: part ? partName() : undefined });
      if (part) {
        halt();
        const clean = r.pass && r.right === r.total && !r.extras, was = fixResult(fix, clean);
        fixed = was === 'done';
        const tail = {
          'once-more': 'Clean. Once more, to make sure.',
          faster: `Clean twice in a row. Now at ${tempo()} beats a minute.`,
          done: 'That’s fixed. Now put it back into the music.',
          again: 'Not clean yet. Same bars, same tempo.',
          slower: `Let’s take these bars down to ${tempo()} beats a minute.`,
        }[was];
        say(`${text} ${tail}`, clean ? 'good' : 'bad', clean ? '' : more + legend);
        describe(); remember();
        ready(true);
      } else {
        // The hard bar, together with the bar that leads into it
        music.hard = hard && built.bars > 2 ? [Math.max(0, hard.bar - 1), Math.max(1, hard.bar)] : null;
        finish(r, text, more + legend, nextMove(r, hard));
      }
    });
  }
  // "Bar 2: you played F instead of E." for the first two mistakes
  const explain = (notes, slips) => slips.slice(0, 2).map(({ index, played }) => {
    const n = notes[index], want = name(n.midi);
    const what = played == null ? `you missed the ${want}` : played === n.midi ? `the ${want} came at the wrong time` : played % 12 === n.midi % 12
      ? `you played ${want} in the wrong octave` : `you played ${name(played)} instead of ${want}`;
    return `Bar ${n.bar + 1}: ${what}.`;
  }).join(' ');
  function coach(r, notes, played, slips, { pedal, time, beatMs, lastBeat }) {
    if (!played.length) return 'I didn’t hear any notes.';
    if (level.check === 'dynamics' && r.pass && !part) {
      const d = dynamics(notes, r.hits, lastBeat);
      if (!d.pass) { r.pass = r.strong = false; r.notesRight = true; return 'The notes are right. Now make the second half clearly louder than the first.'; }
    }
    if (level.check === 'pedal' && r.pass && !part) {
      const p = pedalling([...new Set(notes.map(n => n.beat))].map(time), pedal, beatMs);
      if (!p.pass) { r.pass = r.strong = false; r.notesRight = true; return `Clean pedal changes: ${p.good} of ${p.total}. Lift as the new chord sounds, then press again.`; }
    }
    if (r.lengthOk < 0.75 && r.accuracy >= 0.9 && r.steady >= 0.8) return r.short >= r.long
      ? `The notes and timing are right, but ${r.short} of them were let go too early. Hold each key until the next one goes down.`
      : `The notes and timing are right, but ${r.long} of them were held too long. Let each key come up as the next one goes down.`;
    if (r.extras > 1) return `${r.extras} extra notes slipped in. Slow is fine, so aim for no guesses. ${explain(notes, slips)}`;
    if (r.late > 40) return 'You are a little behind the beat. Look ahead to the next note while you play this one.';
    if (r.late < -40) return 'You are ahead of the beat. Let the click come to you.';
    if (r.steady < 0.8) {
      const { bar, early, late, worst } = hardBar(notes, r);
      const how = late && !early ? 'dragged' : early && !late ? 'rushed' : 'was uneven';
      const where = worst == null ? '' : ` The ${name(notes[worst].midi)} came ${r.off[worst] > 0 ? 'late' : 'early'}.`;
      return `${worst == null ? 'The timing wandered.' : `Bar ${bar + 1} ${how}.${where}`} Orange notes were off the beat. Count out loud as you play.`;
    }
    const weak = strand.id === 'technique' && level.check !== 'dynamics' && weakFinger(notes, r.hits);
    if (weak) return `Timing is steady. Finger ${weak.finger} of your ${weak.hand === 'r' ? 'right' : 'left'} hand is softer than the rest, so give it a little more weight.`;
    if (r.pass && r.accuracy < 0.9) return `One slip, and you kept going. That’s how to read in time. ${explain(notes, slips)}`;
    return r.accuracy >= 0.9 ? `Steady, within about ${r.drift} ms. ${explain(notes, slips)}` : explain(notes, slips);
  }
  function demo() {
    halt();
    run = piano.timeline();
    keys.hint();
    const { built, view } = music, beatMs = 60000 / (tempo() || 60), start = performance.now() + 300;
    const [first, last] = part || [0, built.bars - 1], bars = built.notes.filter(n => n.bar >= first && n.bar <= last), from = first * built.time;
    let end = 0;
    view.clear();
    follow(first, last, beat => start + (beat - from) * beatMs);
    bars.forEach(n => { const t = start + (n.beat - from) * beatMs; run.note(n.midi, t, n.beats * beatMs * 0.95, n.hand === 'r' ? 66 : 52); run.at(t, () => { view.bar(n.bar); keys.light(n.midi, true); }); run.at(t + n.beats * beatMs * 0.95, () => keys.light(n.midi, false)); end = Math.max(end, t + n.beats * beatMs); });
    say('Listen');
    buttons(['Stop', () => { halt(); view.bar(-1); view.clear(); ready(tried); }]);
    run.at(end + 100, () => { halt(); heard = true; view.bar(-1); view.clear(); say('Your turn.'); ready(tried); });
  }

  // ----- reading without a beat -----
  const noteAt = () => `note ${paused.tries.length + 1} of ${targets(music.built).length}`;
  const showTries = () => targets(music.built).slice(0, paused.tries.length).forEach((x, k) => x.notes.forEach(n => music.view.mark(n.ev, paused.tries[k].wrong ? 'bad' : 'past')));
  function waiting() {
    halt();
    tried = true;
    const { built, view } = music, list = targets(built), tries = paused?.tries || [];
    let i = tries.length, wrong = paused?.wrong || 0, since = performance.now(), got = new Set();
    view.clear(); keys.hint();
    if (paused) showTries();
    const keep = () => { paused = tries.length || wrong ? { tries, wrong } : null; remember(); };
    keep();
    const show = () => { list[i].notes.forEach(n => view.mark(n.ev, 'now')); view.point(list[i].notes.map(n => n.ev)); };
    show();
    say('Play the note under the arrow. I’ll wait.');
    buttons(['Stop', () => { halt(); view.point(); say(paused ? `Stopped at ${noteAt()}.` : 'Stopped.'); ready(true); }]);
    listen(e => {
      if (e.type !== 'on') return;
      const need = list[i].notes.map(n => n.midi);
      if (!need.includes(e.midi)) {
        wrong++; keep();
        keys.wrong(e.midi); view.unflag(); view.flag(list[i].notes[0].ev, e.midi);
        if (wrong === 1) say(need.some(n => n % 12 === e.midi % 12) ? 'Right letter, wrong octave.' : `That was ${name(e.midi)}. Is the note ${e.midi < need[0] ? 'higher' : 'lower'}?`, 'bad');
        else { say(`${need.some(n => n % 12 === e.midi % 12) ? 'Right letter, wrong octave.' : `That was ${name(e.midi)}.`} It’s ${need.map(name).join(' and ')}. ${need.length > 1 ? 'The keys are' : 'The key is'} marked below.`, 'bad'); keys.hint(need); }
        return;
      }
      got.add(e.midi);
      if (!need.every(n => got.has(n))) return;
      tries.push({ wrong, ms: e.t - since, name: need.map(fullName).join('+') });
      list[i].notes.forEach(n => view.mark(n.ev, wrong ? 'bad' : 'past'));
      if (wrong) say('Yes.', 'good');
      view.unflag(); keys.hint(); wrong = 0; since = e.t; got = new Set();
      if (++i < list.length) { keep(); return show(); }
      view.point();
      list.forEach((x, k) => x.notes.forEach(n => view.mark(n.ev, tries[k].wrong ? 'bad' : 'good')));
      const r = scoreWaiting(tries);
      tape(`${r.right} of ${r.total} right first time, about ${r.pace.toFixed(1)} s a note, no click. ${r.pass ? 'Passed.' : 'Not passed.'}`, {
        lines: [`each note, with seconds to find it: ${tries.map(x => `${x.name} ${(x.ms / 1000).toFixed(1)}${x.wrong ? ` (${x.wrong} wrong first)` : ''}`).join(', ')}`],
      });
      finish(r, `${r.right} of ${r.total} right first time.`, `About ${r.pace.toFixed(1)} seconds a note.${r.accuracy >= 0.85 && !r.pass ? ' Aim for 3 seconds or less.' : ''}`);
    });
  }

  // ----- ear and chords -----
  function earRound() {
    halt();
    const { type, chords } = level.ear, phrases = type === 'echo' && echoes(level.ear), total = 8, tries = paused?.tries || [];
    const prompt = h('div', { className: 'prompt' });
    stage.replaceChildren(prompt);
    const answers = paused?.answers || [];
    remember();
    let want = [], heard = [], held = new Set(), wrong = 0, open = false, since = 0, setup, last = '';
    const listenAgain = () => {
      run?.stop(); run = piano.timeline(); open = false; heard = [];
      const t = performance.now() + 250, chord = type !== 'echo';
      want.forEach((m, k) => run.note(m, t + (chord ? 0 : k * 650), chord ? 1300 : 600));
      run.at(t + (chord ? 1400 : want.length * 650), () => { open = true; since = performance.now(); });
    };
    const next = () => {
      heard = []; held.clear(); wrong = 0; keys.hint();
      if (tries.length === total) {
        const r = scoreWaiting(tries.map(x => ({ ...x, ms: 0 })));
        stage.replaceChildren();
        tape(`${r.right} of ${r.total} right first time. ${r.pass ? 'Passed.' : 'Not passed.'}`, { lines: answers });
        return finish(r, `${r.right} of ${r.total} right first time.`);
      }
      // Never the same request twice running, unless you have to listen: there it would give the answer away
      do {
        if (type === 'echo') {
          want = phrases[Math.floor(Math.random() * phrases.length)];
          setup = `Listen, then play it back. It starts on C.`;
        } else {
          const name = chords[Math.floor(Math.random() * chords.length)];
          want = chordNotes(name);
          if (type === 'build') setup = `Play ${chordLabel(name)}`;
          if (type === 'quality') setup = `This chord is built on ${name[0]}. Major or minor? Play it.`;
          if (type === 'invert') {
            const turn = 1 + Math.floor(Math.random() * 2);
            want = [...want.slice(turn), ...want.slice(0, turn).map(n => n + 12)];
            setup = `Play ${chordLabel(name)} with ${noteName(want[0])} at the bottom`;
          }
        }
      } while ((type === 'build' || type === 'invert') && `${want}${setup}` === last && tries.length);
      last = `${want}${setup}`;
      prompt.textContent = setup;
      say(`${tries.length + 1} of ${total}`);
      if (type === 'echo' || type === 'quality') listenAgain(); else { open = true; since = performance.now(); }
    };
    const answer = (good, got) => {
      open = false;
      answers.push(`${type === 'echo' ? 'Echo' : setup} [${want.map(fullName).join(' ')}]: ${good ? 'right' : `played ${got.map(fullName).join(' ')}`}`);
      if (good) { tries.push({ wrong, ms: performance.now() - since }); paused = { tries, answers }; remember(); say('Yes.', 'good'); run ||= piano.timeline(); run.at(performance.now() + 900, next); return; }
      wrong++;
      if (wrong >= 2) keys.hint(want);
      // In an echo the last key is the one that went wrong. In a chord, any key that doesn't belong.
      const bad = type === 'echo' ? got.slice(-1) : got.filter(n => !want.some(w => w % 12 === n % 12));
      bad.forEach(n => keys.wrong(n));
      const what = type === 'echo' ? `Note ${got.length} was wrong: you played ${noteName(got[got.length - 1])}.`
        : bad.length ? `${bad.map(n => noteName(n)).join(' and ')} ${bad.length > 1 ? 'don’t' : 'doesn’t'} belong here.` : 'Right notes, but another one goes at the bottom.';
      say(`${what} ${wrong >= 2 ? 'The keys are marked below. Play them and listen.' : 'Try again.'}`, 'bad');
      heard = []; open = true;
      if (type === 'echo' && wrong < 3) listenAgain();
    };
    listen(e => {
      if (e.type === 'off') return held.delete(e.midi);
      if (e.type !== 'on') return;
      if (e.midi > 24) held.add(e.midi);
      if (!open || e.midi <= 24) return;
      if (type === 'echo') {
        heard.push(e.midi);
        // Any octave is fine, as long as the shape is the same
        const shift = heard[0] - want[0];
        if (shift % 12 || e.midi - want[heard.length - 1] !== shift) answer(false, heard);
        else if (heard.length === want.length) answer(true, heard);
      } else if (held.size === 3) {
        const got = [...held].sort((a, b) => a - b);
        const same = got.map(n => n % 12).sort().join() === want.map(n => n % 12).sort().join();
        answer(same && (type === 'build' || got[0] % 12 === want[0] % 12), got);
      }
    });
    buttons(type === 'echo' || type === 'quality' ? ['Hear it again', listenAgain] : null, ['Stop', () => { halt(); stage.replaceChildren(); say(paused ? `Stopped after ${tries.length} of ${total}.` : 'Stopped.'); ready(true); }]);
    next();
  }

  // ----- improvising -----
  function improvise() {
    halt();
    remember();
    const { allow, chords } = level.improv, beatMs = 60000 / step().bpm, start = performance.now() + 500, rounds = 6;
    const range = []; for (let n = 60; n <= 84; n++) if (allow.includes(n % 12)) range.push(n);
    keys.hint(range);
    run = piano.timeline();
    const mine = [];
    const bars = chords.length * rounds;
    for (let b = 0; b < bars; b++) chords[b % chords.length].split('+').map(midi).forEach((m, k) => {
      run.note(m, start + (b * 4 + (k ? 1 : 0)) * beatMs, (k ? 2.8 : 3.8) * beatMs, 42);
    });
    listen(e => { if (e.type === 'on') mine.push(e); });
    const tapeIt = ended => tape(`${ended} ${mine.length} notes, nothing scored.`, {
      lines: [`chords, one a bar: ${chords.join(', ')}`, `notes at beat: ${mine.map(e => `${fullName(e.midi)} ${(1 + (e.t - start) / beatMs).toFixed(1)} v${e.v}`).join(', ') || 'none'}`],
    });
    say('Play over the chords with the marked keys. Nothing is scored.');
    buttons(['Stop', () => { tapeIt('Stopped early.'); halt(); keys.hint(); say('Stopped.'); ready(true); }]);
    run.at(start + bars * 4 * beatMs, () => {
      keys.hint();
      const played = mine.length >= 12;
      tapeIt('Played to the end.');
      finish({ pass: played, strong: false }, played ? 'That was yours.' : 'You left it nearly empty.', played ? 'Was there an idea you liked? Play it again now before you forget it.' : 'Try just two notes, over and over.');
    });
  }

  // ----- between attempts -----
  function newMusic(source = level.spec && generate(level.spec)) {
    part = fix = move = paused = null;
    if (level.spec) music = { built: build(source), source };
    else if (level.score) music = { built: build(level.score, step().hands || 'both'), hands: step().hands };
    if (music) showScore(level.spec ? 'first' : 'all');
  }
  const barNames = bars => `${bars[0] + 1} and ${bars[1] + 1}`, partName = () => barNames(part);
  // Hear the hard bars slowly, then repair them
  function startFixing() {
    part = music.hard; fix = startFix(step().bpm); fixed = false;
    remember(); describe(); demo();
  }
  function leaveFixing() {
    part = fix = null; fixed = false; move = 'again';
    remember(); music.view.clear(); describe(); say('');
  }
  // Marks where the hands go before you start
  function position() {
    const fingers = {};
    startLine.textContent = '';
    if (level.spec) for (const [pool, order] of [[level.spec.right, '12345'], [level.spec.left, '54321']]) pool?.split(' ').forEach((n, i) => { fingers[midi(n)] = order[i]; });
    else if (level.score) {
      const begin = part ? part[0] : 0, words = [];
      for (const [side, name] of [['r', 'right'], ['l', 'left']]) {
        const e = music.built[side].find(x => !x.rest && x.bar >= begin);
        if (!e) continue;
        e.midis.forEach((m, i) => { fingers[m] = e.fingers[i]; });
        words.push(`${name} finger ${e.fingers[0]} on ${whereIs(e.midis[0])}`);
      }
      startLine.textContent = `To start: ${words.join(', ')}. The numbers on the keys are fingers, and 1 is the thumb.`;
    }
    keys.hint(Object.keys(fingers).map(Number), fingers);
  }
  function repeat() {
    repeating = true; paused = null;
    if (music !== last.music) { music = last.music; showScore(level.spec ? 'first' : 'all'); }
    describe(); say('');
    (level.ear ? earRound : level.improv ? improvise : step().bpm ? timed : waiting)();
  }
  function ready(again = false) {
    // Stopped halfway through playing a step again
    if (repeating && !paused) { repeating = false; describe(); }
    // A new step can use the other hand, so the music on screen may no longer be the music to play
    const moved = level.score && music.hands !== step().hands;
    const hear = () => { if (moved) newMusic(); demo(); };
    if (!moved) position(); else { startLine.textContent = ''; keys.hint(); }
    const go = level.ear ? earRound : level.improv ? improvise : () => (step().bpm ? timed() : waiting());
    const onward = () => { climbed = repeating = false; last = null; };
    const fresh = () => { onward(); newMusic(); describe(); say(''); go(); };
    if (part) return buttons(fixed ? ['Put it back', () => { leaveFixing(); timed(); }, true] : [`Play bars ${partName()}`, timed, true], ['Listen', demo], ['Whole thing', () => { leaveFixing(); ready(true); }]);
    if (paused && repeating) return buttons(['Carry on', go, true], ['Start again', repeat], ['Leave it', () => { paused = null; say(''); ready(true); }]);
    if (paused) return buttons(['Carry on', go, true], ['Start again', () => { paused = null; go(); }], level.spec && ['New music', fresh]);
    const orStep = text => (climbed ? `Go to step ${stepOf(saved, level) + 1}` : text);
    if (last?.learned) return buttons(['Next level', () => mount(current(saved, strand.levels)), true], ['Play this again', repeat], level.spec && ['New music', fresh]);
    const once = last && [`Play step ${last.number} again`, repeat];
    // The music stays as it is, so you can try the same thing at another speed
    const change = fn => () => { fn(saved, level); save(); describe(); say(''); ready(again); };
    const speed = [canSlow(saved, level) && ['Slower', change(slower)], step().bpm < step().full && ['Faster', change(faster)]];
    // After a poor attempt the main button is the repair, not another try
    const replay = level.spec ? ['Same music again', go] : ['Play again', timed];
    if (again && !moved && move === 'slower') return buttons(['Slow it down', () => { slower(saved, level); save(); move = 'again'; describe(); say(''); demo(); }, true], replay, ['Listen', hear]);
    if (again && !moved && move === 'fix') return buttons([`Fix bars ${barNames(music.hard)}`, startFixing, true], replay, ['Listen', hear], ...speed);
    if (again && move === 'listen' && !level.ear && !level.improv) return buttons(['Hear it first', () => { move = 'again'; hear(); }, true], !moved && replay);
    if (level.spec) {
      if (!again) return buttons(['Start', go, true], ...speed);
      return move === 'on' ? buttons([orStep('New music'), fresh, true], once || replay, ['Listen', hear], ...speed) : buttons([...replay, true], ['Listen', hear], spot && ['New music', fresh], ...speed);
    }
    if (!level.score) return buttons([again ? orStep('Go again') : 'Start', () => { onward(); go(); }, true], once);
    const start = ['Start', () => { onward(); timed(); }];
    if (strand.id === 'pieces' && !tried && !heard && !isLearned(saved, level) && saved.steps[level.id] == null && !saved.fails[level.id]) return buttons(['Listen first', hear, true], start, ...speed);
    buttons([again ? orStep('Play again') : 'Start', () => { onward(); if (again) newMusic(); timed(); }, true], once, ['Listen', hear], ...speed);
  }
  const mount = next => { stop(); root.dispatchEvent(new CustomEvent('level', { detail: next })); };
  const stop = () => { halt(); keys.off(); };
  newMusic(spot?.source);
  if (spot) {
    ({ move, fix, fixed, paused } = spot);
    if (music) music.hard = spot.hard;
    if (fix) part = music.hard;
    if (paused && !level.ear) showTries();
    say(fix ? `You left off fixing bars ${partName()}.` : paused ? `You left off at ${level.ear ? `question ${Math.min(8, paused.tries.length + 1)} of 8` : noteAt()}.`
      : level.spec ? 'This is the music you had last time.' : 'You left off here.');
  }
  describe(); ready(!!move);
  return stop;
}

// ---------- where you left off ----------
// from is 'session' for daily practice or 'level' for something opened from the list
const setPlace = (from, strand, id) => { saved.place = { from, strand, id, day: today() }; save(); };
function whereLeft() {
  const p = saved.place, spot = p && saved.spots[p.id], strand = p && strands.find(s => s.id === p.strand);
  if (!p) return null;
  const lesson = lessons.find(l => l.id === p.id), level = strand?.levels.find(l => l.id === p.id);
  if (!lesson && !level) return null;
  let at = '';
  if (lesson) at = spot ? `card ${spot.card + 1} of ${lesson.cards.length}` : 'at the start';
  else if (spot?.fix) at = `fixing bars ${spot.hard.map(b => b + 1).join(' and ')}`;
  else if (spot?.paused) at = level.ear ? `question ${Math.min(8, spot.paused.tries.length + 1)} of 8` : `note ${spot.paused.tries.length + 1} of ${targets(build(spot.source || level.score)).length}`;
  else at = isLearned(saved, level) ? 'already learned' : `step ${stepOf(saved, level) + 1} of ${level.steps.length}`;
  const [y, m, d] = p.day.split('-').map(Number);
  const when = p.day === today() ? 'Earlier today' : p.day === addDays(today(), -1) ? 'Yesterday' : new Date(y, m - 1, d).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' });
  return { ...p, when, text: `${strand && lesson ? `${strand.title}, theory` : strand?.title || 'Theory'}: ${(lesson || level).title}, ${at}` };
}

// ---------- screens ----------
function levelScreen(strand, level, { left, length, onNext, nextLabel, count, onLevel, onWork }) {
  let stop = () => {};
  const root = h('div'), title = h('h1'), clock = h('span', { className: 'clock' });
  const next = num(5, h('button', { onclick: onNext }, nextLabel));
  const show = l => { stop(); title.textContent = l.title; stop = practice(strand, l, root, () => onWork?.(l)); };
  root.addEventListener('level', e => (onLevel ? onLevel(e.detail) : show(e.detail)));
  let remaining = left;
  const tick = () => {
    if (document.hidden) return;
    dayOf(today()).seconds++;
    if (dayOf(today()).seconds % 5 === 0) save();
    remaining--;
    count?.();
    paint();
  };
  const full = left && (length || left), rest = h('i'), bar = left == null ? '' : h('div', { className: 'timebar' }, rest);
  if (bar) bar.setAttribute('aria-hidden', 'true');
  const paint = () => {
    if (left == null) return;
    rest.style.width = `${full ? Math.max(0, Math.min(100, remaining / full * 100)) : 0}%`;
    clock.textContent = remaining > 0 ? `${strand.title}: ${Math.ceil(remaining / 60)} min left` : `${strand.title}: time’s up. Move on, or stay if you’re enjoying it`;
    next.className = remaining > 0 ? '' : 'main';
  };
  app.replaceChildren(h('div', { className: 'top' }, title, clock), bar, root, h('div', { className: 'actions' }, next));
  paint(); show(level);
  const timer = setInterval(tick, 1000);
  leave = () => { clearInterval(timer); stop(); save(); };
  scrollTo(0, 0);
}

function lessonScreen(lesson, onEnd, onWork) {
  leave();
  const root = h('div'), from = saved.spots[lesson.id];
  const again = from && h('div', { className: 'actions' }, h('span', { className: 'dim' }, `You left off at card ${from.card + 1}.`),
    h('button', { onclick: () => { delete saved.spots[lesson.id]; lessonScreen(lesson, onEnd, onWork); } }, 'Start the lesson again'));
  app.replaceChildren(h('div', { className: 'top' }, h('h1', {}, lesson.title), h('span', { className: 'clock' }, 'Theory')), root, again || '');
  const stop = teach({ h, num, keyboard, from, onCard: (card, slips) => { saved.spots[lesson.id] = { card, slips }; onWork?.(); save(); }, onEnd: (finished, slips) => {
    delete saved.spots[lesson.id];
    if (saved.place?.id === lesson.id) saved.place = null;
    saved.lessons[lesson.id] ||= finished ? 'done' : 'skipped';
    if (finished) saved.lessons[lesson.id] = 'done';
    record({ part: 'Theory', title: lesson.title, result: finished ? `Finished, ${slips} slips on the way.` : 'Skipped.' });
    leave(); leave = () => {};
    onEnd();
  } }, lesson, root);
  const timer = setInterval(() => { if (!document.hidden) dayOf(today()).seconds++; }, 1000);
  leave = () => { clearInterval(timer); stop(); save(); };
  scrollTo(0, 0);
}

function concertScreen(chapter, onEnd) {
  leave();
  const root = h('div'), day = dayOf(today());
  app.replaceChildren(h('div', { className: 'top' }, h('h1', {}, chapter.song.title), h('span', { className: 'clock' }, `Concert: ${chapter.title}`)), root);
  const stop = concert({ h, num, keyboard, cheer }, chapter, root, {
    kept: saved.concerts[chapter.id],
    onPlayed: (take, done, names) => {
      const before = saved.concerts[chapter.id];
      // A weaker try doesn't replace a performance you finished
      if (done || !before?.done) saved.concerts[chapter.id] = { ...take, done: done || !!before?.done, day: today() };
      if (done && !before?.done) day.concerts = [...(day.concerts || []), chapter.id];
      save();
      record({ part: 'Concert', title: chapter.song.title, bpm: take.bpm, result: `${take.right} of ${take.total} notes right, with a backing band.`, lines: [`played: ${names.join(' ')}`] });
    },
    onEnd: () => { leave(); leave = () => {}; onEnd(); },
  });
  const timer = setInterval(() => { if (!document.hidden) dayOf(today()).seconds++; }, 1000);
  leave = () => { clearInterval(timer); stop(); save(); };
  scrollTo(0, 0);
}

// Today's parts at a glance, in one line
const glance = parts => h('p', { className: 'glance' }, ...parts.map(p => h('span', { className: p.done ? 'ok' : '' }, `${p.done ? '✓ ' : ''}${p.strand.title}`)));

// Between two parts: what you just did, one thing to do next, and a way out
function between(said) {
  leave(); leave = () => {};
  const parts = partsToday(saved, today()), todo = parts.filter(p => !p.done), root = h('div');
  if (!todo.length) return go('#home');
  let i = 0;
  const show = () => {
    const p = todo[i], lesson = p.level && lessonsFor(saved, p.level)[0];
    root.replaceChildren(h('p', { className: 'dim' }, 'Next up'), h('div', { className: 'nextup' }, lesson ? `Short lesson: ${lesson.title}` : p.level?.title || `${p.strand.title}: a quick review`),
      h('p', { className: 'dim' }, lesson ? `Then ${p.strand.title.toLowerCase()}` : `${p.strand.title}, ${p.minutes} minutes`),
      h('div', { className: 'actions' }, num(1, h('button', { className: 'main', onclick: () => { piano.wake(); session(p.strand.id); } }, 'Go')),
        todo.length > 1 ? num(2, h('button', { onclick: () => { i = (i + 1) % todo.length; show(); } }, 'Something else')) : '',
        num(5, h('button', { onclick: () => go('#home') }, 'Stop here'))));
  };
  app.replaceChildren(h('h1', {}, said), glance(parts), root, h('p', { className: 'dim' }, 'Everything is saved, so stopping here is fine too.'));
  show(); scrollTo(0, 0);
}

function session(pick) {
  const day = dayOf(today());
  // A chapter that is ready ends in its concert, offered once a day
  const ready = concertReady(saved);
  if (ready && day.offered !== ready.id) { day.offered = ready.id; save(); return concertScreen(ready, () => between(saved.concerts[ready.id]?.done ? '♫ Concert done' : 'Saved for later')); }
  // Go on in the part you were in, even if that was another day, and then take the parts still to do
  const place = saved.place?.from === 'session' ? saved.place : null, todo = partsToday(saved, today()).filter(p => !p.done);
  const part = todo.find(p => p.strand.id === (pick || place?.strand)) || todo[0];
  if (!part) return location.hash === '#home' ? home() : go('#home');
  const { strand } = part;
  const done = () => { day.blocks[strand.id] = true; saved.place = null; save(); const c = concertReady(saved); if (c && day.offered !== c.id) return session(); between(`✓ ${strand.title} done`); };
  // Start with something due for review, then the level being learned
  const review = strand.id !== 'improvising' && dueReview(saved, strand.levels, today());
  const spent = (day.spent ||= {});
  const total = part.minutes * 60;
  const onward = () => { const l = nextIn(saved, strand); return l && !isLearned(saved, l) ? learn() : done(); };
  const open = (level, label, onNext) => { setPlace('session', strand.id, level.id); levelScreen(strand, level, { onLevel: onward, length: total, left: Math.max(0, total - (spent[strand.id] || 0)), onNext, nextLabel: label, count: () => { spent[strand.id] = (spent[strand.id] || 0) + 1; } }); };
  // Theory comes right before the level that needs it, and doesn't use up the time for this part
  const learn = () => {
    leave(); leave = () => {};
    const now = nextIn(saved, strand);
    if (!now) return done();
    const [lesson] = lessonsFor(saved, now);
    if (lesson) { setPlace('session', strand.id, lesson.id); lessonScreen(lesson, () => { saved.place = null; save(); between(saved.lessons[lesson.id] === 'done' ? `✓ ${lesson.title}` : 'Skipped for now'); }); } else open(now, 'Next part', done);
  };
  const past = place?.strand === strand.id && place.id !== review?.id; // already beyond the review
  if (review && !past && review !== part.level) open(review, part.level ? 'Go to today’s level' : 'Next part', learn);
  else learn();
}

function home() {
  leave(); leave = () => {};
  const day = saved.days[today()], blocks = day?.blocks || {};
  const parts = partsToday(saved, today()), chapter = chapterNow(saved), ready = concertReady(saved);
  const finished = parts.every(p => p.done), begun = parts.some(p => p.done || day?.spent?.[p.strand.id]);
  const place = whereLeft();
  const plan = () => { saved.place = null; if (finished) { day.blocks = {}; day.spent = {}; } save(); piano.wake(); go('#session'); };
  const planLabel = finished ? 'Another round' : place ? 'Today’s practice' : 'Go';
  const other = place && (place.from === 'level' || place.day !== today()); // somewhere outside today's practice
  const minutes = p => { const used = day?.spent?.[p.strand.id]; return used ? `${Math.max(0, Math.ceil((p.minutes * 60 - used) / 60))} min left` : `${p.minutes} min`; };
  const week = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
  const titles = ids => ids.map(id => path.find(l => l.id === id).title).join(', ');
  // One thing to do next. A lesson comes first if the level needs it.
  const next = parts.find(p => !p.done), lesson = next?.level && lessonsFor(saved, next.level)[0];
  const upcoming = place ? place.text : lesson ? `Short lesson: ${lesson.title}` : next && (next.level?.title || `${next.strand.title}: a quick review`);
  const played = Object.keys(saved.days).filter(k => seconds(k) >= 60 && k !== today()).sort().pop();
  const back = played && played <= addDays(today(), -4) && !begun;
  const { button, problem } = connector();
  const road = () => {
    if (!chapter) return null;
    const got = chapter.levels.filter(id => saved.learned[id]).length, all = chapter.levels.length;
    const bar = h('div', { className: 'road' }, ...chapter.levels.map(id => h('i', { className: saved.learned[id] ? 'has' : '' })), h('b', {}, '♫'));
    bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', `${got} of ${all} learned, then the concert`);
    return h('div', { className: 'chapter' }, h('h2', {}, `Chapter ${chapters.indexOf(chapter) + 1} of ${chapters.length}: ${chapter.title}`), bar,
      h('p', { className: 'dim' }, `${got} of ${all} learned. At the end you play ${chapter.song.title.replace(/ \(.*/, '')} with a band.`));
  };
  const mastered = chapters.filter(c => saved.concerts[c.id]?.done), songs = path.filter(l => l.leads && isLearned(saved, l));
  app.replaceChildren(...[
    h('h1', {}, finished ? 'Done for today' : back ? 'Good to see you again' : 'Today’s practice'),
    finished ? h('p', {}, `You practised for ${Math.round(day.seconds / 60)} minutes.${day.learned?.length ? ` New today: ${titles(day.learned)}.` : ''} Anything more is a bonus.`)
      : back ? h('p', {}, 'Nothing is lost. One short part is a good start.') : null,
    ready ? h('div', { className: 'left' }, h('p', {}, h('strong', {}, 'Your concert is ready')), h('p', {}, `You’ve learned everything in “${ready.title}”. Now play ${ready.song.title} with a band.`)) : null,
    finished && !place ? null : h('div', {}, h('p', { className: 'dim' }, place ? `Where you left off, ${place.when.toLowerCase().replace(/^(\w+day)/, x => x[0].toUpperCase() + x.slice(1))}` : 'Next up'), h('div', { className: 'nextup' }, upcoming),
      !place && !lesson && next ? h('p', { className: 'dim' }, `${next.strand.title}, ${minutes(next)}`) : null),
    h('div', { className: 'actions' },
      !connected() ? button : place
        ? num(1, h('button', { className: 'main', onclick: () => { piano.wake(); go(place.from === 'level' ? `#level/${place.id}` : '#session'); } }, 'Continue'))
        : num(1, h('button', { className: 'main', onclick: plan }, planLabel)),
      connected() && other ? num(4, h('button', { onclick: plan }, planLabel)) : '',
      num(2, h('button', { onclick: () => go('#levels') }, 'Learning path')),
      connected() && ready ? num(5, h('button', { onclick: () => { piano.wake(); go(`#concert/${ready.id}`); } }, 'Play your concert')) : '',
      Object.keys(tapes).length ? num(3, h('button', { onclick: () => go('#feedback') }, 'Get AI feedback')) : ''),
    connected() ? null : problem,
    awakeNote,
    glance(parts),
    road(),
    mastered.length || songs.length ? h('h2', {}, 'What you can do now') : null,
    mastered.length || songs.length ? h('ul', { className: 'tips' }, ...mastered.map(c => h('li', {}, `You can ${c.can}.`)),
      ...mastered.map(c => h('li', {}, 'You played ', h('a', { href: `#concert/${c.id}` }, c.song.title), ` with a band. Open it to hear yourself.`)),
      songs.length ? h('li', {}, `${songs.length === 1 ? 'A piece' : `${songs.length} pieces`} you can play: `, ...songs.flatMap((l, i) => [i ? ', ' : '', h('a', { href: `#level/${l.id}` }, l.title)])) : null) : null,
    h('h2', {}, 'Minutes you’ve played this week'),
    h('div', { className: 'week' }, ...week.map(k => {
      const [y, m, d] = k.split('-').map(Number), min = Math.round(seconds(k) / 60);
      return h('div', { className: min ? 'has' : '' }, h('b', {}, min ? String(min) : ''), new Date(y, m - 1, d).toLocaleDateString('en', { weekday: 'short' }));
    })),
    h('p', { className: 'dim' }, 'The piano tells this app which keys you press, when and how hard. It can’t see your hands, so check your posture yourself, and see a teacher now and then if you can.'),
  ].filter(Boolean));
}

let chosen = null;
function levels() {
  leave(); leave = () => {};
  const box = h('textarea', { placeholder: 'Paste a backup here to restore it' });
  box.setAttribute('aria-label', 'Backup');
  const told = h('p', { className: 'dim' }, 'Progress is kept in this browser only. Use a backup to move it to another device.');
  // Every row is a lesson, a level or a concert
  const row = ({ lesson, level }) => (lesson ? { id: lesson.id, title: lesson.title, kind: 'Theory', done: saved.lessons[lesson.id] === 'done' }
    : { id: level.id, title: level.title, kind: strandOf(level).title, done: isLearned(saved, level), open: openLevels(saved).includes(level), more: level.teaches && `Teaches ${level.teaches}. A step towards ${level.leads}.` });
  const parts = chapters.map(c => ({ chapter: c, levels: [...contents(c).map(row), { id: c.id, title: c.song.title, kind: 'Concert', concert: true, done: !!saved.concerts[c.id]?.done, open: concertReady(saved) === c, more: 'Play it with a band, then hear yourself.' }] }));
  const all = parts.flatMap(s => s.levels), nowIn = s => s.levels.find(l => !l.done) || s.levels[0];
  const hashOf = l => `#${l.concert ? 'concert' : 'level'}/${l.id}`;
  let at = Math.max(0, all.findIndex(l => l.id === (chosen || openLevels(saved)[0]?.id)));
  const choose = i => {
    document.getElementById(`row-${all[at].id}`).classList.remove('chosen');
    at = Math.max(0, Math.min(all.length - 1, i));
    chosen = all[at].id;
    const row = document.getElementById(`row-${chosen}`);
    row.classList.add('chosen');
    row.scrollIntoView({ block: 'center' });
  };
  const nextPart = () => {
    const s = parts[(parts.findIndex(x => x.levels.includes(all[at])) + 1) % parts.length];
    choose(all.indexOf(nowIn(s)));
  };
  const bar = h('div', { className: 'actions sticky' },
    num(1, h('button', { className: 'main', onclick: () => { piano.wake(); go(hashOf(all[at])); } }, 'Open marked row')),
    num(2, h('button', { onclick: () => choose(at + 1) }, 'Down')),
    num(3, h('button', { onclick: () => choose(at - 1) }, 'Up')),
    num(4, h('button', { onclick: nextPart }, 'Next chapter')),
    num(5, h('button', { onclick: () => go('#home') }, 'Back')));
  app.replaceChildren(
    h('h1', {}, 'Learning path'),
    h('p', { className: 'dim' }, 'Everything in the order that builds up best. Daily practice follows it for you. Already know something? Open a later level and pass it, and the earlier ones of the same kind count as learned.'),
    bar,
    ...parts.flatMap((s, i) => [h('h2', {}, `Chapter ${i + 1}: ${s.chapter.title}`), h('p', { className: 'dim' }, `Afterwards you can ${s.chapter.can}.`), h('ul', { className: 'rows' }, ...s.levels.map(l => h('li', { id: `row-${l.id}`, className: l.concert ? 'concert' : '' },
      h('span', { className: l.done ? 'ok' : 'dim' }, l.done ? (l.concert ? '♫ Played' : l.kind === 'Theory' ? 'Done' : 'Learned') : l.open ? (l.concert ? 'Ready' : 'Learning now') : l.concert ? '♫' : ''),
      h('span', {}, l.title, h('div', { className: 'dim' }, l.more ? `${l.kind}. ${l.more}` : l.kind)),
      h('button', { onclick: () => { piano.wake(); chosen = l.id; go(hashOf(l)); } }, 'Open'))))]),
    h('h2', {}, 'Backup'), told, box,
    h('div', { className: 'actions' },
      h('button', { onclick: () => { box.value = JSON.stringify(saved); box.select(); navigator.clipboard?.writeText(box.value).then(() => { told.textContent = 'Backup copied.'; }, () => { told.textContent = 'Copy the text below.'; }); } }, 'Copy backup'),
      h('button', { onclick: () => {
        try {
          const data = JSON.parse(box.value);
          if (data.version !== 1 || !data.learned || !data.days || !data.steps || !data.fails) throw 0;
          if (!confirm('Replace the progress in this browser with the backup?')) return;
          saved = { ...fresh(), ...data }; save(); levels(); scrollTo(0, 0);
        } catch { told.textContent = 'That isn’t a backup from this app, so nothing was changed.'; }
      } }, 'Restore'),
      h('a', { href: 'test.html' }, 'Test the piano connection')),
  );
  document.getElementById(`row-${all[at].id}`).classList.add('chosen');
  if (chosen) choose(at);
}

function feedback(day) {
  const days = Object.keys(tapes).sort().reverse();
  if (!tapes[day]) day = days[0];
  if (!day) {
    return app.replaceChildren(h('h1', {}, 'AI feedback'), h('p', {}, 'Nothing recorded yet. Every exercise you play is recorded, so come back after some practice.'),
      h('div', { className: 'actions' }, num(5, h('button', { onclick: () => go('#home') }, 'Back'))));
  }
  const nice = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const tapeOf = tapes[day], told = h('p', { className: 'dim' });
  told.setAttribute('role', 'status');
  const view = h('textarea', { readOnly: true, className: 'tall' }), mine = h('textarea', { value: tapeOf.note, placeholder: 'My left wrist felt tense in the scales. Bar 3 was hard to read.' });
  view.setAttribute('aria-label', 'Report'); mine.id = 'mine';
  const fill = () => {
    view.value = buildReport(day, tapeOf, {
      minutes: Math.max(1, Math.round(seconds(day) / 60)),
      earlier: days.filter(k => k < day).slice(0, 5).map(k => [k, tapes[k]]),
      learned: strands.flatMap(s => s.levels.filter(l => isLearned(saved, l)).map(l => l.title)),
      levels: strands.map(s => [s.title, s.levels.map(l => l.title)]),
    });
  };
  mine.oninput = () => { tapeOf.note = mine.value; saveTapes(); fill(); };
  fill();
  const copied = () => { told.textContent = 'Copied. Paste it into a chat with your AI agent.'; };
  const pickDay = h('select', { id: 'day', onchange: () => go(`#feedback/${pickDay.value}`) }, ...days.map(k => h('option', { value: k, selected: k === day }, `${nice(k)}, ${tapes[k].attempts.length} attempts`)));
  app.replaceChildren(
    h('h1', {}, 'AI feedback'),
    h('p', {}, 'Every exercise is recorded: the keys, timing, touch and pedal, but no sound. Give the report to any AI agent, such as Claude or ChatGPT. It includes the questions to answer.'),
    h('label', { htmlFor: 'day' }, 'Practice day'), pickDay,
    h('label', { htmlFor: 'mine' }, 'What the piano can’t tell it (optional)'), mine,
    h('div', { className: 'actions' },
      num(1, h('button', { className: 'main', onclick: async () => {
        try { await navigator.clipboard.writeText(view.value); copied(); } catch {
          view.select();
          if (document.execCommand('copy')) copied(); else told.textContent = 'Copying didn’t work here. Select the report below and copy it.';
        }
      } }, 'Copy report')),
      num(2, h('button', { onclick: () => {
        const url = URL.createObjectURL(new Blob([view.value], { type: 'text/markdown' }));
        h('a', { href: url, download: `piano-${day}.md` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } }, 'Save as file')),
      h('button', { onclick: () => {
        if (!confirm(`Delete the recording from ${nice(day)}? Your progress stays.`)) return;
        delete tapes[day]; saveTapes(); go('#feedback');
      } }, 'Delete recording'),
      num(5, h('button', { onclick: () => go('#home') }, 'Back'))),
    told, h('h2', {}, 'The report'), view,
    h('p', { className: 'dim' }, tapeProblem ? 'This browser is out of space, so new practice isn’t being recorded. Delete an old recording.' : 'Recordings stay in this browser until you share them. The last 30 practice days are kept.'),
  );
}

const go = hash => { if (location.hash === hash) route(); else location.hash = hash; };
function route() {
  leave(); leave = () => {};
  const [name, id] = location.hash.slice(1).split('/');
  if (!connected() && (name === 'session' || name === 'level' || name === 'concert')) return needPiano();
  if (name === 'session') return session();
  if (name === 'levels') return levels();
  if (name === 'feedback') return feedback(id);
  const show = name === 'concert' && chapters.find(c => c.id === id);
  if (show) return concertScreen(show, () => go('#home'));
  if (name === 'level') {
    const lesson = lessons.find(l => l.id === id);
    if (lesson) return lessonScreen(lesson, () => go('#levels'), () => setPlace('level', null, lesson.id));
    const s = strands.find(x => x.levels.some(l => l.id === id));
    if (s) return levelScreen(s, s.levels.find(l => l.id === id), {
      onWork: l => setPlace('level', s.id, l.id), nextLabel: 'Back to the path',
      onNext: () => { if (saved.place?.from === 'level') saved.place = null; go('#levels'); },
    });
  }
  home();
}
addEventListener('hashchange', route);
addEventListener('pagehide', () => leave());
// Coming back to a page the browser had put aside: open the same screen again
addEventListener('pageshow', e => { if (e.persisted) route(); });
piano.state.onchange();
piano.reconnect();
route();
