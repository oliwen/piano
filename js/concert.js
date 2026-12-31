// The end of a chapter: play a song with the app as your band, then hear yourself
import { build, noteName } from './music.js';
import { scoreTimed, soundingTimes } from './scoring.js';
import { band } from './path.js';
import * as piano from './piano.js';
import { draw } from './staff.js';

// kept: what is saved from last time. onPlayed gets the new take, onEnd leaves.
export function concert({ h, num, keyboard, cheer }, chapter, root, { kept, onPlayed, onEnd }) {
  const { song } = chapter, built = build(song.score), total = built.bars * built.time;
  const others = band(song, built, song.lead ? build({ time: built.time, rh: song.lead }).notes : []);
  const keys = keyboard(36, 84), box = h('div', { id: 'score' }), note = h('div', { id: 'say' }), actions = h('div', { className: 'actions' });
  note.setAttribute('role', 'status');
  root.replaceChildren(
    h('p', {}, `${song.by || 'You play the music below, and the app is your band.'} Nobody is counting mistakes. If you slip, keep going.`),
    box, note, actions, keys.box);
  const view = draw(box, built, { fingers: 'all' });
  let run = null, off = null, take = kept, slow = 0, played = false;
  const say = (text, cls = '', more = '') => { note.className = cls; note.replaceChildren(text, more ? h('small', {}, more) : ''); };
  const quiet = () => { run?.stop(); run = null; off?.(); off = null; keys.dark(); piano.setPlaying(false); view.bar(-1); view.point(); };
  const button = (key, label, fn, main) => num(key, h('button', { className: main ? 'main' : '', onclick: () => { piano.wake(); fn(); } }, label));
  const bpm = () => Math.round(song.bpm * 0.85 ** slow);
  const mark = () => { const first = built.notes.filter(n => n.beat === Math.min(...built.notes.map(x => x.beat))); keys.hint(first.map(n => n.midi), Object.fromEntries(first.map(n => [n.midi, n.finger]))); };

  function offer() {
    mark();
    actions.replaceChildren(
      button(1, played ? 'Finish' : 'Start the concert', played ? onEnd : perform, true),
      played ? button(2, 'Play it again', perform) : button(2, 'Hear it first', () => listen()),
      take ? button(3, played ? 'Hear yourself' : 'Hear yourself last time', () => listen(take)) : '',
      slow < 2 ? button(4, 'Slower', () => { slow++; say(`Now at ${bpm()} beats a minute.`); offer(); }) : '',
      played ? '' : button(5, 'Later', onEnd));
  }
  // Without a take the app plays your part too
  function listen(mine) {
    quiet(); view.clear(); keys.hint();
    const ms = 60000 / (mine?.bpm || bpm()), start = performance.now() + 400;
    run = piano.timeline();
    others.forEach(n => run.note(n.midi, start + n.beat * ms, n.beats * ms * 0.9, n.v));
    const part = mine ? mine.notes.map(([midi, beat, beats, v]) => ({ midi, beat, beats, v })) : built.notes.map(n => ({ ...n, v: 74 }));
    part.forEach((n, i) => {
      // A key played again has to come up first
      const again = part.slice(i + 1).find(x => x.midi === n.midi && x.beat > n.beat), beats = Math.min(n.beats, again ? again.beat - n.beat - 0.05 : Infinity);
      const t = start + n.beat * ms;
      run.note(n.midi, t, Math.max(40, beats * ms * 0.95), n.v);
      run.at(t, () => keys.light(n.midi, true)); run.at(t + beats * ms * 0.9, () => keys.light(n.midi, false));
    });
    for (let b = 0; b < built.bars; b++) run.at(start + b * built.time * ms, () => view.bar(b));
    say(mine ? 'This is you, with the band.' : 'Listen');
    actions.replaceChildren(button('1+2', 'Stop', () => { quiet(); say(''); offer(); }));
    run.at(start + total * ms + 300, () => { quiet(); say(mine ? 'That was you.' : 'Your turn.', mine ? 'good' : ''); offer(); });
  }
  function perform() {
    quiet(); view.clear(); keys.hint();
    const speed = bpm(), ms = 60000 / speed, start = performance.now() + 400 + built.time * ms, end = start + total * ms;
    const mine = [], pedal = [{ down: piano.state.pedal, t: -Infinity }];
    run = piano.timeline();
    for (let b = 0; b < built.time; b++) { const t = start - (built.time - b) * ms; run.click(t, b === 0); run.at(t, () => say(`Get ready: ${b + 1}`)); }
    run.at(start - 60, () => say('Play'));
    others.forEach(n => run.note(n.midi, start + n.beat * ms, n.beats * ms * 0.9, n.v));
    for (let b = 0; b < built.bars; b++) run.at(start + b * built.time * ms - 60, () => view.bar(b));
    const starts = new Map();
    built.events.filter(e => !e.rest).forEach(e => { starts.set(e.beat, [...(starts.get(e.beat) || []), e]); run.at(start + e.beat * ms, () => view.mark(e, 'now')); run.at(start + (e.beat + e.beats) * ms - 30, () => view.mark(e, 'past')); });
    starts.forEach((evs, beat) => run.at(start + beat * ms, () => view.point(evs, false)));
    piano.setPlaying(true);
    off = piano.onInput(e => {
      if (e.type === 'on' && e.t > start - ms * 0.5) mine.push({ midi: e.midi, t: e.t, v: e.v });
      if (e.type === 'off') { const p = mine.findLast(x => x.midi === e.midi && x.held == null); if (p) p.held = e.t - p.t; }
      if (e.type === 'pedal') pedal.push(e);
    });
    actions.replaceChildren(button('1+2', 'Stop', () => { quiet(); view.clear(); say('Stopped. Start again when you like.'); offer(); }));
    run.at(end + 300, () => {
      quiet();
      soundingTimes(mine, pedal, end);
      const r = scoreTimed(built.notes.map(n => ({ midi: n.midi, t: start + n.beat * ms })), mine, ms);
      built.events.filter(e => !e.rest).forEach(e => view.mark(e, built.notes.some((n, i) => n.ev === e && r.hits[i]) ? 'good' : 'past'));
      const share = r.right / r.total, done = share >= 0.6;
      if (!mine.length) { say('I didn’t hear any notes. Start again when you’re ready.'); return offer(); }
      played = done;
      const two = x => Math.round(x * 100) / 100;
      take = { bpm: speed, right: r.right, total: r.total, notes: mine.map(p => [p.midi, two((p.t - start) / ms), two(p.sounding / ms), p.v]) };
      onPlayed(take, done, mine.map(p => `${noteName(p.midi)}${Math.floor(p.midi / 12) - 1}`));
      if (done) cheer(true);
      const count = `${r.right} of ${r.total} notes right.`;
      if (done) say(share >= 0.95 ? 'Bravo! That was a real performance.' : 'Bravo! You played it with a band.', 'good', `${count} You can now ${chapter.can}.`);
      else say('You kept going, and that’s the hard part. Try it slower, or hear it first.', '', count);
      offer();
    });
  }
  offer();
  return () => { quiet(); keys.off(); };
}
