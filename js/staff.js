import { noteName } from './music.js';

const VF = () => window.Vex.Flow;
const INK = '#1d2024';

// Draws the score and returns handles for colouring notes and following the bar
export function draw(box, built, { fingers = 'all' } = {}) {
  const { Renderer, Stave, StaveNote, Voice, Formatter, Beam, Accidental, Annotation, StaveConnector, Dot } = VF();
  box.innerHTML = '';
  const width = Math.max(320, box.clientWidth);
  const busy = built.events.some(e => e.dur === 'e');
  const perLine = width < 560 ? (busy ? 1 : 2) : 4;
  const lines = Math.ceil(built.bars / perLine);
  const two = built.r.length > 0 && built.l.length > 0;
  const names = built.chords ? 26 : 0; // room for chord names above each line
  const gap = 105, lineHeight = (two ? 255 : 150) + names, top = 22 + names;
  const renderer = new Renderer(box, Renderer.Backends.SVG);
  renderer.resize(width, lines * lineHeight + 10);
  const ctx = renderer.getContext();
  ctx.setFillStyle(INK); ctx.setStrokeStyle(INK);
  const els = new Map(), boxes = [];

  const make = (ev, i, again) => {
    const clef = ev.hand === 'r' ? 'treble' : 'bass';
    const dotted = ev.dur[1] === 'd';
    const letter = ev.dur[0] === 'e' ? '8' : ev.dur[0];
    const keys = ev.rest ? [clef === 'treble' ? 'b/4' : 'd/3'] : ev.pitches.map(p => `${p.slice(0, -1).toLowerCase()}/${p.slice(-1)}`);
    const note = new StaveNote({ clef, keys, duration: letter + (ev.rest ? 'r' : ''), dots: dotted ? 1 : 0, auto_stem: true, align_center: ev.rest && letter === 'w' });
    if (dotted) Dot.buildAndAttach([note], { all: true });
    if (ev.fingers && !again && (fingers === 'all' || (fingers === 'first' && i === 0))) {
      const a = new Annotation([...ev.fingers].join('-'));
      a.setFont('system-ui, sans-serif', 12, 'normal');
      a.setVerticalJustification(ev.hand === 'r' ? Annotation.VerticalJustify.TOP : Annotation.VerticalJustify.BOTTOM);
      note.addModifier(a, 0);
    }
    return note;
  };

  // A chord repeated within a bar shows its fingers once, or the numbers run together
  const repeats = (e, p) => !!p && e.pitches.length > 1 && e.pitches.join() === p.pitches.join() && e.fingers === p.fingers;
  for (let bar = 0; bar < built.bars; bar++) {
    const col = bar % perLine, line = Math.floor(bar / perLine);
    const lead = built.key === 'C' ? 70 : 85;
    const w = (width - 24 - lead) / perLine;
    const x = col ? 14 + lead + w * col : 14, bw = col ? w : w + lead;
    const y = top + line * lineHeight;
    const parts = [], beams = [];
    [['r', 'treble'], ['l', 'bass']].filter(([h]) => built[h].length).forEach(([h, clef], row) => {
      const stave = new Stave(x, y + row * gap, bw);
      if (!col) stave.addClef(clef).addKeySignature(built.key);
      if (!bar) stave.addTimeSignature(`${built.time}/4`);
      if (!row) stave.setMeasure(bar + 1);
      if (bar === built.bars - 1) stave.setEndBarType(VF().Barline.type.END);
      const evs = built[h].filter(e => e.bar === bar);
      const notes = evs.map((e, k) => make(e, built[h].filter(n => !n.rest).indexOf(e), repeats(e, evs[k - 1])));
      const voice = new Voice({ num_beats: built.time, beat_value: 4 }).addTickables(notes);
      Accidental.applyAccidentals([voice], built.key);
      // Left-hand beams go above, clear of the finger numbers below
      beams.push(...Beam.generateBeams(notes, h === 'l' ? { stem_direction: 1 } : {}));
      parts.push({ stave, voice, evs, notes });
    });
    const start = Math.max(...parts.map(p => p.stave.getNoteStartX()));
    parts.forEach(p => p.stave.setNoteStartX(start));
    const f = new Formatter();
    parts.forEach(p => f.joinVoices([p.voice]));
    f.format(parts.map(p => p.voice), x + bw - start - 18);
    parts.forEach(p => { p.stave.setContext(ctx).draw(); p.voice.draw(ctx, p.stave); });
    beams.forEach(b => b.setContext(ctx).draw());
    (built.chords?.[bar] || []).forEach((name, i, all) => {
      const beat = (bar + i / all.length) * built.time;
      const at = parts.map(p => p.notes[p.evs.findIndex(e => e.beat === beat)]).find(Boolean);
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('class', 'chord');
      text.setAttribute('x', at.getAbsoluteX());
      text.setAttribute('y', y - 8);
      text.textContent = name;
      box.querySelector('svg').append(text);
    });
    if (built.marks[bar]) {
      const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      text.setAttribute('class', 'dynamic');
      text.setAttribute('x', parts[0].notes[0].getAbsoluteX());
      text.setAttribute('y', parts[0].stave.getYForLine(4) + 42);
      text.textContent = built.marks[bar];
      box.querySelector('svg').append(text);
    }
    if (two) {
      const join = type => new StaveConnector(parts[0].stave, parts[1].stave).setType(type).setContext(ctx).draw();
      if (!col) { join(StaveConnector.type.BRACE); }
      join(StaveConnector.type.SINGLE_LEFT);
      if (bar === built.bars - 1) join(StaveConnector.type.BOLD_DOUBLE_RIGHT);
    }
    parts.forEach(p => p.evs.forEach((e, i) => els.set(e, p.notes[i].getSVGElement())));
    boxes.push({ x, y: y + 6, w: bw, h: two ? gap + 100 : 110 });
  }

  const svg = box.querySelector('svg');
  const shade = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  shade.setAttribute('class', 'barshade');
  shade.setAttribute('visibility', 'hidden');
  svg.prepend(shade);
  // The note to play now: a band behind it and an arrow above it, so it doesn't rely on colour
  const pointer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  pointer.setAttribute('class', 'pointer');
  shade.after(pointer);
  // Keys you played that aren't in the music: a cross where that note would be written, with its name
  const flags = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  flags.setAttribute('class', 'flags');
  svg.append(flags);
  const height = (n, name) => 'CDEFGAB'.indexOf(name[0]) + 7 * Math.floor(n / 12);
  return {
    flag(ev, midi, kind = 'wrong') {
      // The path alone, because the notehead's group also holds the finger number
      const head = els.get(ev)?.querySelector('.vf-notehead path')?.getBBox(), b = boxes[ev.bar];
      if (!head) return;
      const y0 = head.y + head.height / 2, right = head.x + head.width;
      if (kind !== 'wrong') {
        flags.insertAdjacentHTML('beforeend', `<text class="timing" x="${head.x + head.width / 2}" y="${y0 + 24}">${kind}</text>`);
        return;
      }
      const name = noteName(midi, built.key), low = ev.midis[0];
      // Half a line space for every step up or down, kept inside the bar's own area
      const up = height(midi, name) - height(low, noteName(low, built.key));
      const y = Math.max(b.y + 4, Math.min(b.y + b.h - 8, y0 - up * 5)), x = right + 8;
      flags.insertAdjacentHTML('beforeend', `<path d="M${x - 5} ${y - 5}l10 10m0 -10l-10 10"/><text x="${x}" y="${midi > low ? y - 9 : y + 21}">${name}</text>`);
    },
    unflag() { flags.innerHTML = ''; },
    mark(ev, cls) { const el = els.get(ev); if (el) { el.classList.remove('good', 'bad', 'off', 'now', 'past'); if (cls) el.classList.add(cls); } },
    clear() { els.forEach(el => el?.classList.remove('good', 'bad', 'off', 'now', 'past')); pointer.innerHTML = ''; flags.innerHTML = ''; },
    point(evs, scroll = true) {
      pointer.innerHTML = '';
      if (!evs) return;
      const b = boxes[evs[0].bar], heads = evs.map(e => els.get(e).querySelector('.vf-notehead').getBBox());
      const mid = heads.reduce((a, r) => a + r.x + r.width / 2, 0) / heads.length;
      pointer.innerHTML = `<rect x="${mid - 15}" y="${b.y + 6}" width="30" height="${b.h - 6}" rx="6"/><path d="M${mid - 9} ${b.y - 10}h18l-9 12z"/>`;
      if (scroll) pointer.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
    bar(i) {
      const b = boxes[i];
      shade.setAttribute('visibility', b ? 'visible' : 'hidden');
      if (!b) return;
      shade.setAttribute('x', b.x); shade.setAttribute('y', b.y);
      shade.setAttribute('width', b.w); shade.setAttribute('height', b.h);
      shade.scrollIntoView({ block: 'center', behavior: 'smooth' });
    },
  };
}
