import { build, generate, targets, midi, noteName } from './music.js';
import { strands, chordNotes, chordLabel } from './levels.js';
import { scoreTimed, scoreWaiting, weakFinger, dynamics, pedalling } from './scoring.js';
import { fresh, applyResult, current, stepOf, isLearned, dueReview, dayKey, addDays } from './progress.js';
import { buildReport, timedDetail, fullName } from './report.js';
import * as piano from './piano.js';
import { draw } from './staff.js';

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
  const now = performance.now();
  const button = document.querySelector(`[data-key="${key}"]`);
  if (!button || (key.length === 1 && now - lastMenu < 300)) return false;
  lastMenu = now;
  button.click();
  return true;
});
addEventListener('pointerdown', () => piano.wake());

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch { return fresh(); } };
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
    els[n] = el;
    box.append(el);
  }
  const off = piano.onInput(e => { if (e.type !== 'pedal') els[e.midi]?.classList.toggle('down', e.type === 'on'); });
  return { box, off, hint: (list = []) => Object.entries(els).forEach(([n, el]) => el.classList.toggle('hint', list.includes(Number(n)))) };
}

// ---------- one level ----------
const HAND = { r: 'Right hand', l: 'Left hand', both: 'Hands together' };
function practice(strand, level, root) {
  let run = null, stops = [], music = null, onlyBar = null;
  const step = () => (isLearned(saved, level) ? level.steps[level.steps.length - 1] : level.steps[stepOf(saved, level)]);
  const say = (text, cls = '', more = '') => { note.className = cls; note.replaceChildren(text, more ? h('small', {}, more) : ''); };
  const listen = fn => { piano.setPlaying(true); const off = piano.onInput(fn); stops.push(off); return off; };
  const halt = () => { run?.stop(); run = null; stops.forEach(f => f()); stops = []; piano.setPlaying(false); };

  const stepLine = h('p', { className: 'dim' });
  const stage = h('div'), note = h('div', { id: 'say' }), actions = h('div', { className: 'actions' });
  note.setAttribute('role', 'status');
  const keys = keyboard(level.improv || strand.id === 'technique' || strand.id === 'pieces' ? 36 : 48, 84);
  root.replaceChildren(
    h('ul', { className: 'tips' }, ...level.tips.map(t => h('li', {}, t))),
    stepLine, stage, note, actions, keys.box,
  );

  const tape = (result, more = {}) => {
    const s = step();
    record({ part: strand.title, title: level.title, hands: s.hands && HAND[s.hands].toLowerCase(), bpm: s.bpm || undefined, result, ...more });
  };
  const describe = () => {
    const s = step(), n = level.steps.length;
    const what = [s.hands && HAND[s.hands], s.bpm ? `${s.bpm} beats a minute` : level.spec ? 'No beat, take your time' : ''].filter(Boolean).join(', ');
    const where = isLearned(saved, level) ? 'Learned, playing to keep it fresh' : `Step ${stepOf(saved, level) + 1} of ${n}`;
    stepLine.textContent = what ? `${where}: ${what.toLowerCase()}` : where;
  };
  const buttons = (...list) => actions.replaceChildren(...list.filter(Boolean).map(([label, fn, main], i) => num(label === 'Stop' ? '1+2' : label === 'Hear it again' ? '1+3' : i + 1, h('button', { onclick: () => { piano.wake(); fn(); }, className: main ? 'main' : '' }, label))));

  function finish(result, text, more) {
    halt();
    const before = isLearned(saved, level);
    const outcome = applyResult(saved, strand.levels, level, result, today());
    save();
    const tail = {
      learned: 'Level learned. It will come back for review tomorrow.',
      up: result.strong && !level.everyStep ? 'Very secure, so you skip a step.' : 'On to the next step.',
      down: 'Let’s make it easier for a moment and build back up.',
      reviewed: 'Still there. The next review will be later.',
      'review-again': 'A little rusty. It will come back tomorrow.',
      stay: result.pass ? 'Good.' : 'Try it again.',
    }[outcome];
    say(`${text} ${tail}`, result.pass ? 'good' : 'bad', more);
    describe();
    actions.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    ready(true, outcome === 'learned' && !before);
  }

  // ----- playing in time -----
  function showScore(fingers) {
    stage.innerHTML = '';
    const box = h('div', { id: 'score' });
    stage.append(box);
    music.view = draw(box, music.built, { fingers });
  }
  function timed() {
    halt();
    piano.wake();
    const { built, view } = music, bpm = step().bpm, beatMs = 60000 / bpm;
    view.clear(); keys.hint();
    const first = onlyBar ?? 0, last = onlyBar ?? built.bars - 1;
    const notes = built.notes.filter(n => n.bar >= first && n.bar <= last);
    const from = first * built.time, beats = (last - first + 1) * built.time;
    const start = performance.now() + 400 + built.time * beatMs;
    const time = beat => start + (beat - from) * beatMs;
    const played = [], pedal = [];
    run = piano.timeline();
    for (let b = -built.time; b < beats; b++) run.click(start + b * beatMs, ((b % built.time) + built.time) % built.time === 0);
    for (let b = 0; b < built.time; b++) run.at(start - (built.time - b) * beatMs, () => say(`Get ready: ${b + 1}`));
    for (let b = first; b <= last; b++) run.at(time(b * built.time) - 60, () => { view.bar(b); if (b === first) say('Play'); });
    listen(e => {
      if (e.type === 'on' && e.t > start - beatMs * 0.5) played.push({ midi: e.midi, t: e.t, v: e.v });
      if (e.type === 'off') { const p = played.findLast(x => x.midi === e.midi && x.held == null); if (p) p.held = e.t - p.t; }
      if (e.type === 'pedal') pedal.push(e);
    });
    buttons(['Stop', () => { tape(`Stopped after ${played.length} notes.`); halt(); view.bar(-1); say('Stopped.'); ready(true); }]);
    run.at(time(from + beats) + 250, () => {
      view.bar(-1);
      const r = scoreTimed(notes.map(n => ({ midi: n.midi, t: time(n.beat) })), played, beatMs);
      const missed = {};
      notes.forEach((n, i) => { if (!r.hits[i]) missed[n.bar] = (missed[n.bar] || 0) + 1; });
      built.events.filter(e => !e.rest && e.bar >= first && e.bar <= last).forEach(e => view.mark(e, notes.some((n, i) => n.ev === e && !r.hits[i]) ? 'bad' : 'good'));
      const worst = Object.entries(missed).sort((a, b) => b[1] - a[1])[0];
      music.worst = worst && built.bars > 1 ? Number(worst[0]) : null;
      const more = coach(r, notes, played, { pedal, time, beatMs, lastBeat: beats });
      const text = `${r.right} of ${r.total} notes right.`;
      tape(`${text} ${r.pass ? 'Passed.' : 'Not passed.'} ${more}`, { ...timedDetail({ notes, result: r, beatMs, pedal, start: time(0) }), bar: onlyBar == null ? undefined : onlyBar + 1 });
      if (onlyBar != null) {
        halt();
        say(`Bar ${onlyBar + 1}: ${text}`, r.pass ? 'good' : 'bad', r.pass ? 'Play it once more, then go back to the whole thing.' : more);
        ready(true);
      } else finish(r, text, more);
    });
  }
  function coach(r, notes, played, { pedal, time, beatMs, lastBeat }) {
    if (!played.length) return 'I didn’t hear any notes.';
    if (level.check === 'dynamics' && r.pass && onlyBar == null) {
      const d = dynamics(notes, r.hits, lastBeat);
      if (!d.pass) { r.pass = r.strong = false; return 'The notes are right. Now make the second half clearly louder than the first.'; }
    }
    if (level.check === 'pedal' && r.pass && onlyBar == null) {
      const p = pedalling([...new Set(notes.map(n => n.beat))].map(time), pedal, beatMs);
      if (!p.pass) { r.pass = r.strong = false; return `Clean pedal changes: ${p.good} of ${p.total}. Lift as the new chord sounds, then press again.`; }
    }
    if (r.extras > 1) return `${r.extras} extra notes slipped in. Slow is fine, so aim for no guesses.`;
    if (r.late > 40) return 'You are a little behind the beat. Look ahead to the next note while you play this one.';
    if (r.late < -40) return 'You are ahead of the beat. Let the click come to you.';
    if (r.steady < 0.8) return `Your timing wandered by about ${r.drift} ms. Count out loud as you play.`;
    const weak = strand.id === 'technique' && level.check !== 'dynamics' && weakFinger(notes, r.hits);
    if (weak) return `Timing is steady. Finger ${weak.finger} of your ${weak.hand === 'r' ? 'right' : 'left'} hand is softer than the rest, so give it a little more weight.`;
    return r.accuracy >= 0.9 ? `Steady, within about ${r.drift} ms.` : 'The red notes were missed.';
  }
  function demo() {
    halt();
    run = piano.timeline();
    const { built, view } = music, beatMs = 60000 / step().bpm, start = performance.now() + 300;
    const bars = onlyBar == null ? built.notes : built.notes.filter(n => n.bar === onlyBar), from = (onlyBar ?? 0) * built.time;
    let end = 0;
    bars.forEach(n => { const t = start + (n.beat - from) * beatMs; run.note(n.midi, t, n.beats * beatMs * 0.95, n.hand === 'r' ? 66 : 52); run.at(t, () => view.bar(n.bar)); end = Math.max(end, t + n.beats * beatMs); });
    say('Listen');
    buttons(['Stop', () => { halt(); view.bar(-1); ready(true); }]);
    run.at(end + 100, () => { halt(); view.bar(-1); say('Your turn.'); ready(true); });
  }

  // ----- reading without a beat -----
  function waiting() {
    halt();
    const { built, view } = music, list = targets(built), tries = [];
    let i = 0, wrong = 0, since = performance.now(), got = new Set();
    view.clear(); keys.hint();
    const show = () => { list[i].notes.forEach(n => view.mark(n.ev, 'now')); view.point(list[i].notes.map(n => n.ev)); };
    show();
    say('Play the note under the arrow. I’ll wait.');
    buttons(['Stop', () => { halt(); view.point(); say('Stopped.'); ready(true); }]);
    listen(e => {
      if (e.type !== 'on') return;
      const need = list[i].notes.map(n => n.midi);
      if (!need.includes(e.midi)) {
        wrong++;
        if (wrong === 1) say(need.some(n => n % 12 === e.midi % 12) ? 'Right letter, wrong octave.' : `That was ${noteName(e.midi)}. Is the note ${e.midi < need[0] ? 'higher' : 'lower'}?`);
        else { say(`It’s ${need.map(noteName).join(' and ')}. The key is marked below.`); keys.hint(need); }
        return;
      }
      got.add(e.midi);
      if (!need.every(n => got.has(n))) return;
      tries.push({ wrong, ms: e.t - since, name: need.map(fullName).join('+') });
      list[i].notes.forEach(n => view.mark(n.ev, wrong ? 'bad' : 'past'));
      if (wrong) say('Yes.');
      keys.hint(); wrong = 0; since = e.t; got = new Set();
      if (++i < list.length) return show();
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
    const { type, pool, length, maxStep, chords } = level.ear, total = 8, tries = [];
    const prompt = h('div', { className: 'prompt' });
    stage.replaceChildren(prompt);
    const answers = [];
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
      do {
        if (type === 'echo') {
          const p = pool.split(' ').map(midi); let k = 0;
          want = [p[0]];
          while (want.length < length) {
            const size = 1 + Math.floor(Math.random() * maxStep), to = k + (Math.random() < 0.5 ? -size : size);
            if (p[to]) { k = to; want.push(p[k]); }
          }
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
      } while (`${want}${setup}` === last && tries.length);
      last = `${want}${setup}`;
      prompt.textContent = setup;
      say(`${tries.length + 1} of ${total}`);
      if (type === 'echo' || type === 'quality') listenAgain(); else { open = true; since = performance.now(); }
    };
    const answer = (good, got) => {
      open = false;
      answers.push(`${type === 'echo' ? 'Echo' : setup} [${want.map(fullName).join(' ')}]: ${good ? 'right' : `played ${got.map(fullName).join(' ')}`}`);
      if (good) { tries.push({ wrong, ms: performance.now() - since }); say('Yes.', 'good'); run ||= piano.timeline(); run.at(performance.now() + 900, next); return; }
      wrong++;
      if (wrong >= 2) keys.hint(want);
      say(wrong >= 2 ? 'The keys are marked below. Play them and listen.' : 'Not quite. Try again.', 'bad');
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
    buttons(type === 'echo' || type === 'quality' ? ['Hear it again', listenAgain] : null, ['Stop', () => { halt(); stage.replaceChildren(); say('Stopped.'); ready(true); }]);
    next();
  }

  // ----- improvising -----
  function improvise() {
    halt();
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
  function newMusic() {
    onlyBar = null;
    if (level.spec) music = { built: build(generate(level.spec)) };
    else if (level.score) music = { built: build(level.score, step().hands || 'both') };
    if (music) showScore(level.spec ? 'first' : 'all');
  }
  function ready(again = false, learned = false) {
    const go = level.ear ? earRound : level.improv ? improvise : () => (step().bpm ? timed() : waiting());
    const fresh = () => { newMusic(); say(''); go(); };
    if (learned) return buttons(['Next level', () => mount(current(saved, strand.levels)), true], ['Play this again', fresh]);
    if (level.spec) return buttons([again ? 'New music' : 'Start', again ? fresh : go, true], again && ['Same music again', go]);
    if (!level.score) return buttons([again ? 'Go again' : 'Start', go, true]);
    if (onlyBar != null) return buttons([`Bar ${onlyBar + 1} again`, timed, true], ['Listen', demo], ['Whole thing', () => { newMusic(); ready(); say(''); }]);
    const bar = music.worst;
    buttons([again ? 'Play again' : 'Start', () => { if (again) newMusic(); timed(); }, true], ['Listen', demo],
      again && bar != null && [`Practise bar ${bar + 1}`, () => { onlyBar = bar; music.worst = null; timed(); }]);
  }
  const mount = next => { stop(); root.dispatchEvent(new CustomEvent('level', { detail: next })); };
  const stop = () => { halt(); keys.off(); };
  describe(); newMusic(); ready();
  return stop;
}

// ---------- screens ----------
function levelScreen(strand, level, { left, onNext, nextLabel, count }) {
  let stop = () => {};
  const root = h('div'), title = h('h1'), clock = h('span', { className: 'clock' });
  const next = num(5, h('button', { onclick: onNext }, nextLabel));
  const show = l => { stop(); title.textContent = l.title; stop = practice(strand, l, root); };
  root.addEventListener('level', e => show(e.detail));
  let remaining = left;
  const tick = () => {
    if (document.hidden) return;
    dayOf(today()).seconds++;
    if (dayOf(today()).seconds % 5 === 0) save();
    remaining--;
    count?.();
    paint();
  };
  const paint = () => {
    if (left == null) return;
    clock.textContent = remaining > 0 ? `${strand.title}: ${Math.ceil(remaining / 60)} min left` : `${strand.title}: time’s up, finish when you’re ready`;
    next.className = remaining > 0 ? '' : 'main';
  };
  app.replaceChildren(h('div', { className: 'top' }, title, clock), root, h('div', { className: 'actions' }, next));
  paint(); show(level);
  const timer = setInterval(tick, 1000);
  leave = () => { clearInterval(timer); stop(); save(); };
  scrollTo(0, 0);
}

function session() {
  const day = dayOf(today());
  const i = strands.findIndex(s => !day.blocks[s.id]);
  if (i < 0) return home();
  const strand = strands[i];
  const done = () => { day.blocks[strand.id] = true; save(); leave(); leave = () => {}; session(); };
  // Start with something due for review, then the level being learned
  const review = strand.id !== 'improvising' && dueReview(saved, strand.levels, today());
  const now = current(saved, strand.levels), spent = (day.spent ||= {});
  const total = strand.minutes * 60;
  const open = (level, label, onNext) => levelScreen(strand, level, { left: Math.max(0, total - (spent[strand.id] || 0)), onNext, nextLabel: label, count: () => { spent[strand.id] = (spent[strand.id] || 0) + 1; } });
  const after = strands[i + 1] ? `Go to ${strands[i + 1].title.toLowerCase()}` : 'Finish for today';
  if (review && review !== now) open(review, 'Go to today’s level', () => { leave(); open(now, after, done); });
  else open(now, after, done);
}

function home() {
  leave(); leave = () => {};
  const day = saved.days[today()], blocks = day?.blocks || {};
  const finished = strands.every(s => blocks[s.id]), begun = strands.some(s => blocks[s.id]);
  const week = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6));
  const total = strands.reduce((a, s) => a + s.minutes, 0);
  const { button, problem } = connector();
  app.replaceChildren(...[
    h('h1', {}, finished ? 'Done for today' : 'Today’s practice'),
    h('p', { className: 'dim' }, finished ? `You practised for ${Math.round(day.seconds / 60)} minutes. Anything more is a bonus.` : `${total} minutes in five parts. Stop between parts if you need to, and it will pick up where you left off.`),
    h('ul', { className: 'rows' }, ...strands.map(s => h('li', {},
      h('strong', {}, s.title), h('span', {}, `${current(saved, s.levels).title}`, h('div', { className: 'dim' }, s.why)),
      blocks[s.id] ? h('span', { className: 'end ok' }, 'Done') : h('span', { className: 'end' }, `${s.minutes} min`)))),
    h('div', { className: 'actions' },
      !connected() ? button : finished
        ? num(1, h('button', { className: 'main', onclick: () => { day.blocks = {}; day.spent = {}; save(); go('#session'); } }, 'Practise another round'))
        : num(1, h('button', { className: 'main', onclick: () => { piano.wake(); go('#session'); } }, begun ? 'Continue' : 'Start practice')),
      num(2, h('button', { onclick: () => go('#levels') }, 'All levels')),
      Object.keys(tapes).length ? num(3, h('button', { onclick: () => go('#feedback') }, 'Get AI feedback')) : ''),
    connected() ? null : problem,
    h('h2', {}, 'Last seven days, in minutes'),
    h('div', { className: 'week' }, ...week.map(k => {
      const [y, m, d] = k.split('-').map(Number), min = Math.round(seconds(k) / 60);
      return h('div', { className: min ? 'has' : '' }, h('b', {}, String(min)), new Date(y, m - 1, d).toLocaleDateString('en', { weekday: 'short' }));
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
  const all = strands.flatMap(s => s.levels);
  let at = Math.max(0, all.findIndex(l => l.id === (chosen || current(saved, strands[0].levels).id)));
  const choose = i => {
    document.getElementById(`row-${all[at].id}`).classList.remove('chosen');
    at = Math.max(0, Math.min(all.length - 1, i));
    chosen = all[at].id;
    const row = document.getElementById(`row-${chosen}`);
    row.classList.add('chosen');
    row.scrollIntoView({ block: 'center' });
  };
  const nextPart = () => {
    const s = strands[(strands.findIndex(x => x.levels.includes(all[at])) + 1) % strands.length];
    choose(all.indexOf(current(saved, s.levels)));
  };
  const bar = h('div', { className: 'actions sticky' },
    num(1, h('button', { className: 'main', onclick: () => { piano.wake(); go(`#level/${all[at].id}`); } }, 'Open marked level')),
    num(2, h('button', { onclick: () => choose(at + 1) }, 'Down')),
    num(3, h('button', { onclick: () => choose(at - 1) }, 'Up')),
    num(4, h('button', { onclick: nextPart }, 'Next part')),
    num(5, h('button', { onclick: () => go('#home') }, 'Back')));
  app.replaceChildren(
    h('h1', {}, 'All levels'),
    h('p', { className: 'dim' }, 'Already know something? Open a later level and pass it. Everything before it is then marked as learned.'),
    bar,
    ...strands.flatMap(s => [h('h2', {}, s.title), h('ul', { className: 'rows' }, ...s.levels.map((l, i) => h('li', { id: `row-${l.id}` },
      h('span', { className: isLearned(saved, l) ? 'ok' : 'dim' }, isLearned(saved, l) ? 'Learned' : l === current(saved, s.levels) ? 'Learning now' : `Level ${i + 1}`),
      h('span', {}, l.title, l.teaches ? h('div', { className: 'dim' }, `Teaches ${l.teaches}`) : null),
      h('button', { onclick: () => { piano.wake(); chosen = l.id; go(`#level/${l.id}`); } }, 'Open'))))]),
    h('h2', {}, 'Backup'), told, box,
    h('div', { className: 'actions' },
      h('button', { onclick: () => { box.value = JSON.stringify(saved); box.select(); navigator.clipboard?.writeText(box.value).then(() => { told.textContent = 'Backup copied.'; }, () => { told.textContent = 'Copy the text below.'; }); } }, 'Copy backup'),
      h('button', { onclick: () => {
        try {
          const data = JSON.parse(box.value);
          if (data.version !== 1 || !data.learned || !data.days || !data.steps || !data.fails) throw 0;
          if (!confirm('Replace the progress in this browser with the backup?')) return;
          saved = data; save(); levels(); scrollTo(0, 0);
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
  if (!connected() && (name === 'session' || name === 'level')) return needPiano();
  if (name === 'session') return session();
  if (name === 'levels') return levels();
  if (name === 'feedback') return feedback(id);
  if (name === 'level') {
    const s = strands.find(x => x.levels.some(l => l.id === id));
    if (s) return levelScreen(s, s.levels.find(l => l.id === id), { onNext: () => go('#levels'), nextLabel: 'Back to all levels' });
  }
  home();
}
addEventListener('hashchange', route);
addEventListener('pagehide', () => leave());
piano.state.onchange();
piano.reconnect();
route();
