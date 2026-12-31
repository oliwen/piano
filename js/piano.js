// Input from the piano and sound out, with a built-in synth if the piano can’t play notes sent to it
const listeners = new Set();
let access, ctx, live = [];
export const state = { inputs: [], outputs: [], pedal: false, onchange: () => {} };
export const onInput = fn => { listeners.add(fn); return () => listeners.delete(fn); };
// Between exercises the six lowest white keys steer the app. While you play, all 88 keys are
// notes, and only pairs with the very lowest key work: 1+2 stops, 1+3 replays in ear exercises.
const MENU = [21, 23, 24, 26, 28, 29];
const low = new Set();
let menu = () => {}, playing = false, endedAt = -Infinity;
export const onMenu = fn => { menu = fn; };
export function setPlaying(on) {
  if (playing && !on) endedAt = performance.now();
  playing = on;
  document.body.classList.toggle('playing', on);
}
const emit = e => {
  if (e.type === 'off') low.delete(e.midi);
  if (e.type === 'on') {
    if (e.midi <= 24) low.add(e.midi);
    for (const [other, name] of [[23, '1+2'], [24, '1+3']]) {
      if (low.has(21) && low.has(other) && (e.midi === 21 || e.midi === other) && menu(name)) return;
    }
    if (!playing && e.midi <= 29) {
      // A last low note played late must not press a button
      if (MENU.includes(e.midi) && performance.now() - endedAt > 1000) menu(String(MENU.indexOf(e.midi) + 1));
      return;
    }
  }
  listeners.forEach(fn => fn(e));
};

function message(e) {
  const [s, a, b] = e.data;
  if (s >= 0xF0) return;
  const now = performance.now();
  const t = Math.abs(e.timeStamp - now) < 1000 ? e.timeStamp : now;
  const type = s & 0xF0;
  if (type === 0x90 && b > 0) emit({ type: 'on', midi: a, v: b, t });
  else if (type === 0x80 || type === 0x90) emit({ type: 'off', midi: a, t });
  else if (type === 0xB0 && a === 64) {
    // Some pedals send every small movement, and only a real change counts
    if (state.pedal === b >= 64) return;
    state.pedal = b >= 64;
    emit({ type: 'pedal', down: state.pedal, t });
  }
}

function refresh() {
  low.clear(); state.pedal = false;
  state.inputs = []; state.outputs = [];
  access.inputs.forEach(p => { if (p.state !== 'disconnected') { p.onmidimessage = message; state.inputs.push(p); } });
  access.outputs.forEach(p => { if (p.state !== 'disconnected') state.outputs.push(p); });
  state.onchange();
}

export async function connect() {
  if (!navigator.requestMIDIAccess) return 'This browser can’t read a piano. Use Chrome or Edge on a computer, or MIDIWeb Browser on an iPad.';
  try {
    access = await navigator.requestMIDIAccess();
    access.onstatechange = refresh;
    refresh();
    return state.inputs.length ? '' : 'No piano found. Check the cable and that the piano is on.';
  } catch {
    return 'The browser refused access to the piano. Allow MIDI for this page, then try again.';
  }
}
export async function reconnect() {
  try { if ((await navigator.permissions.query({ name: 'midi' })).state === 'granted') await connect(); } catch { /* ask with the button instead */ }
}

export function wake() {
  ctx ||= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== 'running') ctx.resume();
}
const when = t => ctx.currentTime + Math.max(0, (t - performance.now()) / 1000);

function tone(freq, start, length, peak, type) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  o.connect(g).connect(ctx.destination);
  o.start(start); o.stop(start + length + 0.02);
  live.push(o);
  o.onended = () => { live = live.filter(x => x !== o); };
}
function click(t, strong) { tone(strong ? 1500 : 1000, when(t), 0.05, 0.25, 'square'); }

// Collects everything scheduled for one exercise so it can be stopped at once
export function timeline() {
  const timers = [], sounding = new Set();
  let stopped = false;
  const at = (t, fn) => timers.push(setTimeout(fn, Math.max(0, t - performance.now())));
  return {
    at,
    note(midi, t, ms, v = 62) {
      if (!state.outputs.length) return tone(440 * 2 ** ((midi - 69) / 12), when(t), Math.max(0.5, ms / 1000), 0.18, 'triangle');
      at(t, () => { sounding.add(midi); state.outputs.forEach(p => p.send([0x90, midi, v])); });
      at(t + ms, () => { sounding.delete(midi); state.outputs.forEach(p => p.send([0x80, midi, 0])); });
    },
    // Browsers keep sound off until the page is touched, so until then the piano ticks instead
    click(t, strong) {
      if (ctx.state === 'running' || !state.outputs.length || navigator.userActivation?.hasBeenActive) click(t, strong);
      else this.note(strong ? 108 : 103, t, 60, strong ? 50 : 34);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      timers.forEach(clearTimeout);
      live.forEach(o => { try { o.stop(); } catch { /* already ended */ } });
      sounding.forEach(m => state.outputs.forEach(p => p.send([0x80, m, 0])));
    },
  };
}
