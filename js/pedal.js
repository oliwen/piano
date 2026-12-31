// The two pedal cards in the lessons: one step at a time without a beat, then changes on the beat
import { build, targets, midi, noteName } from './music.js';
import { scoreTimed, soundingTimes, pedalChanges } from './scoring.js';
import * as piano from './piano.js';

// A foot seen from the side. The heel stays put and the toes tip down with the pedal.
function footPicture(h) {
  const box = h('div', { className: 'foot' });
  box.innerHTML = `<svg viewBox="0 0 210 104" aria-hidden="true">
    <path class="floor" d="M4 98H206"/>
    <g class="tip"><path class="lever" d="M116 66H200"/><path class="shoe" d="M34 90V46q0-8 9-8h22q8 0 11 7 6 11 24 14l36 6q13 3 13 13v2q0 6-7 6H70l-3 4z"/></g>
    <circle class="heel" cx="40" cy="93" r="5"/></svg>`;
  const word = h('b');
  box.append(word);
  const show = down => { box.classList.toggle('down', down); word.textContent = down ? 'Pedal down' : 'Pedal up'; };
  show(piano.state.pedal);
  return { box, show };
}

// ----- one thing at a time, at your own pace -----
// foot: 'C3 down off F3 up down off'. A note is pressed and held, off lets the keys go, up and down are the pedal.
export function pedalSteps(card, { h, keys, stage, say, listen, done, slip, actions, skip }) {
  const names = { down: 'Pedal down', up: 'Pedal up', off: 'Let go of the key' };
  const list = card.foot.split(' ').map(kind => (names[kind] ? { kind, text: names[kind] } : { kind: 'note', midi: midi(kind), text: `Play ${noteName(midi(kind))}` }));
  const foot = footPicture(h), rows = list.map(s => h('li', {}, s.text));
  stage.append(h('div', { className: 'footrow' }, foot.box, h('ol', { className: 'footsteps' }, ...rows)));
  const held = new Set();
  let at = 0, key = null; // the key that should be sounding
  const paint = () => {
    rows.forEach((el, i) => { el.className = i < at ? 'done' : i === at ? 'now' : ''; });
    keys.hint(list[at]?.kind === 'note' ? [list[at].midi] : []);
  };
  const met = s => (s.kind === 'note' ? held.has(s.midi) : s.kind === 'off' ? !held.has(key) : piano.state.pedal === (s.kind === 'down'));
  const go = () => {
    while (at < list.length && met(list[at])) { if (list[at].kind === 'note') key = list[at].midi; at++; }
    paint();
    if (at === list.length) done('Yes, that’s it.');
  };
  const again = why => { slip(); at = 0; key = null; paint(); say(`${why} Let go of everything and start again from step 1.`, 'bad'); };
  paint();
  listen(e => {
    const s = list[at];
    if (e.type === 'pedal') {
      foot.show(e.down);
      // Lifting is only wrong while the pedal is what keeps the sound going
      if (!e.down && s.kind !== 'up' && list.slice(0, at).some(x => x.kind === 'down')) return again('The pedal came up too soon, so the sound stopped.');
    }
    if (e.type === 'on') {
      held.add(e.midi);
      if (s.kind === 'note' && e.midi !== s.midi) { slip(); keys.wrong(e.midi); return say(`That was ${noteName(e.midi)}. The key is marked below.`, 'bad'); }
      if (s.kind === 'down' && !piano.state.pedal && e.midi !== key) say('Now the pedal. If nothing happens when you press it, check that its cable is in the piano’s sustain socket.', 'bad');
    }
    if (e.type === 'off') {
      held.delete(e.midi);
      if (e.midi === key && (s.kind === 'down' || s.kind === 'up') && list[at - 1].kind !== 'off') return again('You let go of the key before the pedal was down, so the sound stopped.');
    }
    if (met(s)) say('');
    go();
  });
  actions.replaceChildren(skip('1+2'));
}

// ----- change on the beat, with the foot drawn as a line -----
const X = 64, BEAT = 58, UP = 14, DOWN = 44;
const ADVICE = {
  early: 'You lifted before the new chord, which leaves a gap. Play first, then lift.',
  late: 'The old chord hung on too long. Lift right as you play the new one.',
  held: 'The pedal stayed down, so the chords ran together. Lift it each time you play a new chord.',
  open: 'You lifted at the right time, but the pedal has to go down again. Press it on 2.',
  unused: 'The pedal wasn’t down before the change. Press it on 2 and keep it there until the next chord.',
};

export function pedalBeat(card, { h, keys, stage, say, listen, done, slip, actions, skip, button, next, quiet, setRun }) {
  const built = build(card.change), chords = targets(built), time = built.time, total = built.bars * time, ms = 60000 / card.bpm;
  const names = card.names.split(' '), width = X + total * BEAT + 8;
  const foot = footPicture(h), lane = h('div', { className: 'lane' });
  const x = beat => X + beat * BEAT;
  // Lift on 1, press on 2
  const aim = `M${x(0)} ${UP}${Array.from({ length: built.bars }, (_, b) => `H${x(b * time + 1)}V${DOWN}H${x((b + 1) * time)}V${UP}`).join('')}`;
  lane.innerHTML = `<svg viewBox="0 0 ${width} 184" role="img" aria-label="Aim: lift the pedal on beat 1 and press it on beat 2">
    ${chords.map((c, i) => `<rect class="chordbar" x="${x(c.beat) + 2}" y="4" width="${c.notes[0].beats * BEAT - 4}" height="34" rx="6"/><text class="name" x="${x(c.beat) + 14}" y="27">${names[i]}</text>`).join('')}
    ${Array.from({ length: total }, (_, b) => `<text class="count" x="${x(b)}" y="62">${(b % time) + 1}</text>`).join('')}
    <g class="aim" transform="translate(0 66)"><text x="0" y="34">Aim</text><path d="${aim}"/></g>
    <g transform="translate(0 124)"><text class="who" x="0" y="34">You</text><path class="you"/></g>
    <g class="marks"></g><path class="playhead" d="M0 0V180"/></svg>`;
  const you = lane.querySelector('.you'), marks = lane.querySelector('.marks'), head = lane.querySelector('.playhead'), target = lane.querySelector('.aim');
  stage.append(h('div', { className: 'footrow' }, foot.box, lane));
  let tries = 0, frame = 0;
  // Without the guide the drawing waits until you have played, unless you got stuck
  const guide = on => { target.style.visibility = you.parentNode.style.visibility = on ? '' : 'hidden'; };
  const shown = () => card.guide || tries > 1;
  const who = text => { lane.querySelector('.who').textContent = text; };
  const reset = () => { who('You'); cancelAnimationFrame(frame); you.removeAttribute('d'); marks.replaceChildren(); head.style.visibility = 'hidden'; };
  reset(); guide(shown());
  const mark = c => keys.hint(c ? c.notes.map(n => n.midi) : [], c ? Object.fromEntries(c.notes.map(n => [n.midi, n.finger])) : {});
  mark(chords[0]);

  function go(mine) {
    quiet(); piano.wake(); reset(); say(''); guide(!mine || shown()); who(mine ? 'You' : 'Demo');
    const start = performance.now() + 400 + time * ms, end = start + total * ms, at = beat => start + beat * ms;
    const played = [], pedal = [{ down: mine && piano.state.pedal, t: -Infinity }], run = piano.timeline();
    // A frame may still be waiting when everything is stopped, so stopping the run stops the drawing too
    setRun({ ...run, stop() { cancelAnimationFrame(frame); run.stop(); } });
    const step = e => { pedal.push(e); foot.show(e.down); };
    foot.show(pedal[0].down);
    const line = now => {
      const beat = Math.min(total, (now - start) / ms), y = p => (p.down ? DOWN : UP);
      head.style.visibility = beat >= 0 ? '' : 'hidden';
      head.setAttribute('transform', `translate(${x(Math.max(0, beat))} 0)`);
      if (beat < 0) return;
      const inside = pedal.filter(p => p.t > start && p.t < end);
      you.setAttribute('d', `M${x(0)} ${y(pedal.findLast(p => p.t <= start))}${inside.map(p => `H${x((p.t - start) / ms)}V${y(p)}`).join('')}H${x(beat)}`);
    };
    const tick = () => { line(performance.now()); frame = requestAnimationFrame(tick); };
    tick();
    for (let b = -time; b < total; b++) run.click(at(b), ((b % time) + time) % time === 0);
    for (let b = 0; b < time; b++) run.at(at(b - time), () => say(`${mine ? 'Get ready' : 'Watch the foot'}: ${b + 1}`));
    run.at(start - 60, () => say(mine ? 'Play' : 'Listen'));
    mark(chords[0]);
    chords.slice(1).forEach(c => run.at(at(c.beat - 1), () => mark(c)));
    if (!mine) {
      chords.forEach((c, i) => {
        const len = (chords[i + 1]?.beat ?? total) - c.beat;
        c.notes.forEach(n => {
          run.note(n.midi, at(c.beat), len * ms - 20);
          run.at(at(c.beat), () => keys.light(n.midi, true));
          run.at(at(c.beat + 1.5), () => keys.light(n.midi, false));
        });
        run.at(at(c.beat), () => { step({ down: false, t: performance.now() }); say('Play and lift'); });
        run.at(at(c.beat + 1), () => { step({ down: true, t: performance.now() }); say('Press'); });
      });
      run.at(end, () => step({ down: false, t: end }));
      run.at(end + 200, () => { quiet(); foot.show(piano.state.pedal); say('Your turn.'); reset(); guide(shown()); mark(chords[0]); offer(true); });
    } else {
      listen(e => {
        if (e.type === 'pedal') step(e);
        if (e.type === 'on' && e.t > start - ms * 0.5) played.push({ midi: e.midi, t: e.t, v: e.v });
        if (e.type === 'off') { const p = played.findLast(q => q.midi === e.midi && q.held == null); if (p) p.held = e.t - p.t; }
      });
      run.at(end + 250, () => {
        line(end); quiet(); guide(true); head.style.visibility = 'hidden';
        soundingTimes(played, pedal, end);
        const r = scoreTimed(built.notes.map(n => ({ midi: n.midi, t: at(n.beat) })), played, ms);
        const results = pedalChanges(chords.map(c => at(c.beat)), pedal, ms), good = results.filter(v => v === 'good').length;
        marks.innerHTML = results.map((v, i) => `<text class="${v === 'good' ? 'ok' : 'miss'}" x="${x(chords[i].beat) + chords[i].notes[0].beats * BEAT - 16}" y="27">${v === 'good' ? '✓' : '✕'}</text>`).join('');
        const gaps = played.filter(p => p.sounding < ms * 2.5).length, used = pedal.some(p => p.down);
        if (r.accuracy >= 0.75 && good >= results.length * 0.75 && gaps < 2) return done(`Yes. ${good} of ${results.length} changes were clean.`);
        tries++; slip();
        const worst = Object.keys(ADVICE).map(k => [k, results.filter(v => v === k).length]).sort((a, b) => b[1] - a[1])[0][0];
        say(!played.length ? 'I didn’t hear any notes. Play the marked keys on each 1.'
          : !used ? 'I didn’t hear the pedal. If you did press it, check that its cable is in the piano’s sustain socket.'
            : r.accuracy < 0.75 ? 'Some notes were missed or came at another time. Play the marked keys on each 1, and let the foot follow.'
              : good < results.length * 0.75 ? ADVICE[worst]
                : 'Good foot, but the keys came up too soon. Hold them until the pedal is down.', 'bad');
        mark(chords[0]); offer(true);
      });
    }
    actions.replaceChildren(button('1+2', 'Stop', () => { quiet(); reset(); guide(shown()); foot.show(piano.state.pedal); mark(chords[0]); say('Stopped.'); offer(true); }));
  }
  // The first time, watching comes before trying
  const offer = ready => actions.replaceChildren(...(ready || !card.guide
    ? [button(1, tries ? 'Try again' : 'Start', () => go(true), true), button(2, 'Watch and listen', () => go(false))]
    : [button(1, 'Watch and listen', () => go(false), true), button(2, 'Start', () => go(true))]),
  ...(tries > 1 ? [button(3, 'Move on', next)] : []), skip(5));
  offer(false);
}
