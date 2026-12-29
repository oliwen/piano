// Input from the piano and sound out, with a built-in synth if the piano can’t play notes sent to it
const listeners = new Set();
let access, ctx, live = [];
export const state = { inputs: [], outputs: [], onchange: () => {} };
export const onInput = fn => { listeners.add(fn); return () => listeners.delete(fn); };
const emit = e => listeners.forEach(fn => fn(e));

function message(e) {
  const [s, a, b] = e.data;
  if (s >= 0xF0) return;
  const now = performance.now();
  const t = Math.abs(e.timeStamp - now) < 1000 ? e.timeStamp : now;
  const type = s & 0xF0;
  if (type === 0x90 && b > 0) emit({ type: 'on', midi: a, v: b, t });
  else if (type === 0x80 || type === 0x90) emit({ type: 'off', midi: a, t });
  else if (type === 0xB0 && a === 64) emit({ type: 'pedal', down: b >= 64, t });
}

function refresh() {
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
export function click(t, strong) { tone(strong ? 1500 : 1000, when(t), 0.05, 0.25, 'square'); }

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
    click,
    stop() {
      if (stopped) return;
      stopped = true;
      timers.forEach(clearTimeout);
      live.forEach(o => { try { o.stop(); } catch { /* already ended */ } });
      sounding.forEach(m => state.outputs.forEach(p => p.send([0x80, m, 0])));
    },
  };
}
