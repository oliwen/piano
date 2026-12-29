// Turns practice into a text report that an AI agent can read
import { NAMES } from './music.js';

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const signed = n => { const r = Math.round(n) || 0; return (r > 0 ? '+' : '') + r; };
export const fullName = n => NAMES[n % 12].replace('♯', '#') + (Math.floor(n / 12) - 1);

// The speed actually played: the best straight line through the played notes
export function playedTempo(points) {
  if (new Set(points.map(p => p.beat)).size < 4) return null;
  const mb = mean(points.map(p => p.beat)), mt = mean(points.map(p => p.t));
  const slope = points.reduce((a, p) => a + (p.beat - mb) * (p.t - mt), 0) / points.reduce((a, p) => a + (p.beat - mb) ** 2, 0);
  return slope > 0 ? Math.round(600000 / slope) / 10 : null;
}

// notes and hits line up by index. Returns the lines for one attempt played to the click.
export function timedDetail({ notes, result, beatMs, pedal = [], start = 0 }) {
  const points = notes.flatMap((n, i) => (result.hits[i] ? [{ beat: n.beat, t: n.beat * beatMs + result.hits[i].dt }] : []));
  const tempo = playedTempo(points);
  const bars = [...new Set(notes.map(n => n.bar))].map(bar => {
    const dts = [];
    const text = notes.flatMap((n, i) => {
      if (n.bar !== bar) return [];
      const h = result.hits[i], who = `${fullName(n.midi)}${n.hand === 'l' ? 'L' : 'R'}${n.finger}`;
      if (!h) return [`${who} MISSED`];
      dts.push(h.dt);
      const held = h.held == null ? '' : ` h${Math.round(100 * h.held / (n.beats * beatMs))}`;
      return [`${who} ${signed(h.dt)} v${h.v}${held}`];
    }).join(', ');
    return `bar ${bar + 1} (average ${dts.length ? `${signed(mean(dts))} ms` : 'none played'}): ${text}`;
  });
  if (result.extraNotes?.length) bars.push(`extra notes: ${result.extraNotes.map(p => `${fullName(p.midi)} at beat ${(1 + (p.t - start) / beatMs).toFixed(1)}`).join(', ')}`);
  if (pedal.length) bars.push(`pedal: ${pedal.map(p => `${p.down ? 'down' : 'up'} ${(1 + (p.t - start) / beatMs).toFixed(2)}`).join(', ')}`);
  return { tempo, lines: bars };
}

const headline = a => {
  const how = [a.hands, a.bpm && `click at ${a.bpm}`, a.tempo && `played at ${a.tempo}`, a.bar && `${String(a.bar).includes('and') ? 'bars' : 'bar'} ${a.bar} only`].filter(Boolean).join(', ');
  return `${a.part}: ${a.title}${how ? ` (${how})` : ''}. ${a.result}`;
};

export function buildReport(day, recording, { minutes, earlier = [], learned = [], levels = [] }) {
  const out = [
    '# Piano practice report', '',
    'You are an experienced, encouraging piano teacher. I practise about 30 minutes a day and want to learn to play properly, not just get through songs. Read this record of my practice and tell me:', '',
    '1. **Tempo and rhythm.** Do I rush, drag or wobble? Say where, such as a bar, a note length or a hand, and quote the numbers.',
    '2. **What went well**, with evidence.',
    '3. **What to practise next.** At most three things, most important first. For each, give a short exercise, a tempo and how I’ll know it’s fixed. Use levels from my app where they fit.',
    '4. **A plan for my next 30 minutes.**', '',
    'Keep it honest and specific. Point out patterns that repeat, not single slips, and say so when there is too little data to judge. This record can’t show posture, tension or which finger I really used, so ask me about those and don’t guess.', '',
    '## How to read it', '',
    '- It comes from the piano’s key data, not from audio. The app plays a click in the exercises that have a tempo.',
    '- `E4R3 +35 v62 h95` means: E4, right hand, suggested finger 3, 35 ms after the click, key speed (loudness) 62 of 127, held for 95% of its written length. Minus means early.',
    '- A similar delay on every note can come from the speakers or the device. Look at how the timing changes, not only at the average.',
    '- “Played at” is the speed I really kept, fitted through all the notes that matched. C4 is middle C. Beats count from 1.', '',
    `## Practice on ${day}`, '',
    `Minutes: about ${minutes}. Attempts: ${recording.attempts.length}.`,
  ];
  if (recording.note?.trim()) out.push('', `My own notes: ${recording.note.trim()}`);
  recording.attempts.forEach((a, i) => {
    out.push('', `### ${i + 1}. ${a.at} ${headline(a)}`);
    out.push(...a.lines.map(l => `- ${l}`));
  });
  if (earlier.length) {
    out.push('', '## Earlier days, results only');
    for (const [key, r] of earlier) out.push('', `### ${key}`, ...r.attempts.map(a => `- ${headline(a)}`));
  }
  out.push('', '## Levels in my app', '', `Learned: ${learned.join('; ') || 'none yet'}`, '');
  out.push(...levels.map(([part, list]) => `- ${part}: ${list.join('; ')}`));
  return out.join('\n') + '\n';
}
