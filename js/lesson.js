// Runs one theory lesson, card by card
import { build, targets, midi, noteName } from './music.js';
import { scoreTimed, soundingTimes } from './scoring.js';
import * as piano from './piano.js';
import { draw } from './staff.js';
import { pedalSteps, pedalBeat } from './pedal.js';

const NOTE = {
  q: '<ellipse cx="14" cy="42" rx="8" ry="6"/><path d="M22 42V8"/>',
  h: '<ellipse class="hollow" cx="14" cy="42" rx="8" ry="6"/><path d="M22 42V8"/>',
  w: '<ellipse class="hollow" cx="16" cy="42" rx="10" ry="6"/>',
  e: '<ellipse cx="14" cy="42" rx="8" ry="6"/><path d="M22 42V8q2 8 10 14"/>',
};
const shape = dur => `<svg viewBox="0 0 38 52" class="note" aria-hidden="true">${NOTE[dur[0]]}${dur[1] ? '<circle cx="31" cy="41" r="2.5"/>' : ''}</svg>`;

// A hand above the keyboard: five numbered fingers that move to the keys they belong on
function handOver(h, keyboard) {
  const dots = [1, 2, 3, 4, 5].map(f => h('i', { className: `f${f}` }, h('b', {}, f))), box = h('div', { className: 'handover', hidden: true }, ...dots);
  box.setAttribute('aria-hidden', 'true');
  const middle = n => { const { left, width } = keyboard.querySelector(`[data-midi="${n}"]`).style; return parseFloat(left) + parseFloat(width) / 2; };
  return {
    box,
    hide() { box.hidden = true; dots.forEach(d => { d.className = d.className.split(' ')[0]; d.style.left = ''; }); },
    // place: the key for each finger, thumb first. first: a finger that crosses, so it goes before the rest
    move(place, first) {
      box.hidden = false;
      place.split(' ').map(midi).forEach((n, i) => {
        dots[i].style.transitionDelay = first && i + 1 !== first ? '.45s' : '0s';
        dots[i].classList.toggle('crossing', i + 1 === first);
        dots[i].style.left = `${middle(n)}%`;
      });
    },
    point: f => dots.forEach((d, i) => d.classList.toggle('on', i + 1 === Number(f))),
  };
}

export function teach({ h, num, keyboard, onEnd, onCard, from }, lesson, root) {
  const keys = keyboard(36, 84);
  const count = h('div', { className: 'road cards' }), ask = h('div', { className: 'prompt' }), stage = h('div');
  const note = h('div', { id: 'say' }), actions = h('div', { className: 'actions' });
  note.setAttribute('role', 'status');
  const over = handOver(h, keys.box);
  root.replaceChildren(count, ask, stage, note, actions, over.box, keys.box);
  let at = Math.min(from?.card || 0, lesson.cards.length - 1), slips = from?.slips || 0, run = null, off = null;

  const say = (text, cls = '') => { note.className = cls; note.textContent = text; };
  const quiet = () => { run?.stop(); run = null; off?.(); off = null; keys.dark(); piano.setPlaying(false); };
  const listen = fn => { piano.setPlaying(true); off = piano.onInput(fn); };
  const button = (key, label, fn, main) => num(key, h('button', { className: main ? 'main' : '', onclick: () => { piano.wake(); fn(); } }, label));
  const skip = key => button(key, 'Skip lesson', () => { quiet(); onEnd(false, slips); });
  const next = () => { if (++at < lesson.cards.length) { onCard?.(at, slips); show(); } else { quiet(); onEnd(true, slips); } };

  // Straight on after a quick task; wait when there is something to read, or something worth playing again
  function done(text = 'Yes.') {
    const card = lesson.cards[at], { then } = card, music = card.play || card.staff?.rh || card.staff?.lh || '';
    const long = card.tap || card.change || card.foot || music.split(' ').length > 2;
    quiet(); keys.hint();
    say(then || text, 'good');
    if (then || long || at === lesson.cards.length - 1) {
      return actions.replaceChildren(button(1, at === lesson.cards.length - 1 ? 'Finish' : 'Next', next, true),
        card.choose && !card.listen ? '' : button(2, card.choose ? 'Listen again' : 'Play again', show));
    }
    actions.replaceChildren();
    run = piano.timeline();
    run.at(performance.now() + 1100, next);
  }
  function hear(text, after) {
    run?.stop(); keys.dark();
    run = piano.timeline();
    const start = performance.now() + 250, sounds = text.split(' '), gap = text.includes('+') ? 1400 : 480;
    // r is a silence, and ~ after a chord lets it ring on through the next one
    sounds.forEach((s, i) => s !== 'r' && s.replace('~', '').split('+').map(midi).forEach(m => {
      run.note(m, start + i * gap, gap * (s.endsWith('~') ? 1.95 : 0.95));
      run.at(start + i * gap, () => keys.light(m, true));
      run.at(start + i * gap + gap * 0.9, () => keys.light(m, false));
    }));
    run.at(start + sounds.length * gap, () => after?.());
  }
  function hand(side) {
    const tops = [58, 22, 8, 18, 40], order = side === 'r' ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
    const box = h('div', { className: 'hand' });
    box.innerHTML = `<svg viewBox="0 0 170 130" role="img" aria-label="${side === 'r' ? 'Right' : 'Left'} hand, fingers numbered from the thumb">${order.map((f, x) =>
      `<g data-finger="${f + 1}"><rect x="${x * 34 + 3}" y="${tops[f]}" width="28" height="${126 - tops[f]}" rx="14"/><text x="${x * 34 + 17}" y="${tops[f] + 22}">${f + 1}</text></g>`).join('')}</svg>`;
    stage.append(box);
    return f => box.querySelectorAll('g').forEach(g => g.classList.toggle('on', g.dataset.finger === f));
  }
  const score = (box, music, time, numbers) => draw(box, build({ time, ...music }), { fingers: numbers ? 'all' : 'none' });
  function scoreBox() { const box = h('div', { id: 'score' }); stage.append(box); return box; }

  // ----- play these notes, one after another -----
  function play(card) {
    const point = card.hand && hand(card.hand), name = n => noteName(n, card.key || card.staff?.key);
    const built = card.staff && build(card.staff), view = built && draw(scoreBox(), built, { fingers: card.numbers ? 'all' : 'none' });
    const list = built ? targets(built).map(t => ({ midi: t.notes[0].midi, ev: t.notes[0].ev })) : card.play.split(' ').map(n => ({ midi: midi(n) }));
    let i = 0, wrong = 0;
    const cue = () => {
      const { midi: m, ev } = list[i], f = card.fingers?.[i];
      keys.hint(card.show ? [m] : [], f ? { [m]: f } : {});
      if (f) point?.(f);
      const place = card.places?.[i];
      // One step along with a new place means a finger crosses. From one card to the next, the whole hand slides.
      if (place) {
        if (i || !card.from) over.move(place, i && Math.abs(m - list[i - 1].midi) <= 2 && card.fingers[i] !== card.fingers[i - 1] ? Number(f) : 0);
        else { over.move(card.from); run = piano.timeline(); run.at(performance.now() + 900, () => over.move(place)); }
      }
      if (card.places) over.point(f);
      if (ev) { view.mark(ev, 'now'); view.point([ev]); }
    };
    cue();
    listen(e => {
      if (e.type !== 'on') return;
      const { midi: want, ev } = list[i];
      if (card.any ? e.midi % 12 !== want % 12 : e.midi !== want) {
        wrong++; slips++;
        keys.wrong(e.midi);
        if (ev) { view.unflag(); view.flag(ev, e.midi); }
        say(!card.any && e.midi % 12 === want % 12 ? 'Right letter, but another octave. Use the one near middle C.' : `That was ${name(e.midi)}. ${wrong > 1 || !card.hint ? 'The key is marked below.' : card.hint}`, 'bad');
        if (wrong > 1) keys.hint([want]);
        return;
      }
      if (ev) { view.mark(ev, 'good'); view.unflag(); }
      wrong = 0;
      say(`${name(want)}.`);
      if (++i < list.length) return cue();
      view?.point();
      done(list.length > 1 ? 'Yes, that’s it.' : `Yes, ${name(want)}.`);
    });
    actions.replaceChildren(skip('1+2'));
  }

  // ----- press these keys at the same time -----
  function together(card) {
    const want = card.together.split('+').join(' ').split(' ').map(midi), held = new Set();
    const letters = list => [...list].map(n => n % 12).sort((a, b) => a - b).join();
    const fingers = Object.fromEntries([...(card.fingers || '')].map((f, i) => [want[i], f]));
    let wrong = 0;
    keys.hint(card.show ? want : [], card.show ? fingers : {});
    listen(e => {
      if (e.type === 'off') return held.delete(e.midi);
      if (e.type !== 'on') return;
      held.add(e.midi);
      if (held.size < want.length) return;
      const got = [...held].sort((a, b) => a - b);
      const close = got[got.length - 1] - got[0] === want[want.length - 1] - want[0];
      if (letters(got) === letters(want) && close) return done();
      wrong++; slips++;
      got.filter(n => !want.some(w => w % 12 === n % 12)).forEach(n => keys.wrong(n));
      say(wrong > 1 || !card.hint ? 'Not quite. The keys are marked below. Let go and press them together.' : `Not quite. ${card.hint}`, 'bad');
      if (wrong > 1) keys.hint(want, fingers);
    });
    actions.replaceChildren(skip('1+2'));
  }

  // ----- tap a rhythm on any key -----
  function tap(card) {
    const time = card.time || 4, music = { time, rh: card.tap.replace(/x/g, 'G4') }, built = build(music);
    const view = card.notation && score(scoreBox(), music, time);
    const blocks = new Map(), rows = h('div', { className: 'beats' });
    for (let b = 0; b < built.bars; b++) {
      const evs = built.r.filter(e => e.bar === b), size = evs.some(e => e.beats % 1) ? 0.5 : 1;
      rows.append(h('div', { className: 'beatbar' }, ...evs.map(e => {
        const words = [];
        for (let x = e.beat - b * time; x < e.beat - b * time + e.beats; x += size) words.push(x % 1 ? 'and' : x + 1);
        const el = h('div', { className: e.rest ? 'block rest' : 'block' });
        el.innerHTML = `${e.rest ? '<em>rest</em>' : shape(e.dur)}<span>${words.join(' ')}</span>`;
        el.style.flex = `${e.beats} 1 0`;
        blocks.set(e, el);
        return el;
      })));
    }
    stage.append(rows);
    let tries = 0;
    const clear = () => blocks.forEach(el => el.classList.remove('now', 'good', 'bad'));
    const offer = () => actions.replaceChildren(
      button(1, tries ? 'Try again' : 'Start', () => go(true), true), button(2, 'Listen', () => go(false)),
      ...(tries > 1 ? [button(3, 'Move on', next)] : []), skip(5));
    function go(mine) {
      quiet(); piano.wake(); clear(); say('');
      const ms = 60000 / card.bpm, start = performance.now() + 400 + time * ms, total = built.bars * time, end = start + total * ms;
      const played = [], pedal = [];
      run = piano.timeline();
      for (let b = -time; b < total; b++) run.click(start + b * ms, ((b % time) + time) % time === 0);
      for (let b = 0; b < time; b++) run.at(start - (time - b) * ms, () => say(`${mine ? 'Get ready' : 'Listen'}: ${b + 1}`));
      run.at(start - 60, () => say(mine ? 'Tap' : 'Listen'));
      built.r.forEach(e => {
        const t = start + e.beat * ms;
        run.at(t - 30, () => blocks.get(e).classList.add('now'));
        run.at(t + e.beats * ms - 40, () => blocks.get(e).classList.remove('now'));
        if (!mine && !e.rest) run.note(67, t, e.beats * ms * 0.9);
      });
      if (!mine) run.at(end + 100, () => { quiet(); say('Your turn.'); offer(); });
      else {
        listen(e => {
          if (e.type === 'on' && e.t > start - ms * 0.5) played.push({ key: e.midi, midi: 67, t: e.t, v: e.v });
          if (e.type === 'off') { const p = played.findLast(x => x.key === e.midi && x.held == null); if (p) p.held = e.t - p.t; }
          if (e.type === 'pedal') pedal.push(e);
        });
        run.at(end + 250, () => {
          soundingTimes(played, pedal, end);
          const r = scoreTimed(built.notes.map(n => ({ midi: 67, t: start + n.beat * ms, len: card.loose ? undefined : n.beats * ms })), played, ms);
          built.notes.forEach((n, i) => blocks.get(n.ev).classList.add(r.hits[i] ? 'good' : 'bad'));
          // Kinder than an exercise: this is about understanding the count
          if (r.accuracy >= 0.75 && r.steady >= 0.6 && r.lengthOk >= 0.7) return done('Yes, you’ve got it.');
          tries++; slips++;
          quiet();
          say(!played.length ? 'I didn’t hear any taps. Use any key on the piano.'
            : r.right < r.total * 0.75 ? 'Some taps were missed or came at another time. Press Listen and count along first.'
              : r.extras > 1 ? 'There were a few extra taps. Tap only where there’s a note.'
                : r.lengthOk < 0.7 ? (r.short >= r.long ? 'Good timing, but hold the notes for their full count.' : 'Good timing, but let go sooner.')
                  : 'The right number of taps, but not quite with the click. Count out loud.', 'bad');
          offer();
        });
      }
      actions.replaceChildren(button('1+2', 'Stop', () => { quiet(); clear(); say('Stopped.'); offer(); }));
    }
    offer();
  }

  // ----- pick an answer -----
  function choose(card) {
    if (card.shapes) { const box = h('div', { className: 'shapes' }); box.innerHTML = card.shapes.map(shape).join(''); stage.append(box); }
    if (card.picture) score(scoreBox(), card.picture, 4, card.numbers);
    const answer = i => {
      if (i === card.answer) return done();
      slips++;
      say(`Not quite. ${card.hint}`, 'bad');
      if (card.listen) hear(card.listen);
    };
    actions.replaceChildren(...card.choose.map((label, i) => button(i + 1, label, () => answer(i))),
      card.listen ? button(4, 'Hear it again', () => hear(card.listen)) : '', skip(5));
    if (card.listen) hear(card.listen);
  }

  function show() {
    quiet(); keys.hint(); over.hide(); piano.wake();
    const card = lesson.cards[at];
    root.dataset.card = at;
    count.replaceChildren(...lesson.cards.map((_, i) => h('i', { className: i < at ? 'has' : i === at ? 'here' : '' })), h('span', { className: 'dim' }, `${at + 1} of ${lesson.cards.length}`));
    ask.textContent = card.ask;
    stage.replaceChildren(); say('');
    const tools = { h, keys, stage, say, listen, done, actions, skip, button, next, quiet, slip: () => { slips++; }, setRun: r => { run = r; } };
    if (card.foot) return pedalSteps(card, tools);
    if (card.change) return pedalBeat(card, tools);
    (card.tap ? tap : card.choose ? choose : card.together ? together : play)(card);
  }
  show();
  return () => { quiet(); keys.off(); };
}
