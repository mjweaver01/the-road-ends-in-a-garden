// The music. It begins with one held note and a few warm chords. On the road a soft drum keeps the pace of his steps and
// stops when he falls, and slow voices lean closer and closer against the chord and against each other. In the darkness they
// drop away one by one. At "It is finished" the last of them comes to rest, and one plain chord is left. When he dies that
// stops too, and there is nothing at all to hear until the lamp at the tomb. Then the first note comes back, and this time the
// whole chord is there with it.
// The browser makes the sound; there is no recording. It is written for this walk and is not a tune from anywhere else.
import { clamp, track } from './kit.js';
import { T } from './story.js';

const STEP = { C: 1, D: 9 / 8, Eb: 6 / 5, E: 5 / 4, F: 4 / 3, G: 3 / 2, A: 5 / 3, Bb: 16 / 9, B: 15 / 8 };           // pure intervals
const hz = n => STEP[n.slice(0, -1)] * 2 ** (n.at(-1) - 4) * 261.333, list = t => t.split(' ');
// pad: the notes that are held. harp: the notes the harp may choose from; none of them rubs against the pad
const CHORD = {
  C: { pad: list('C3 G3 C4 E4 G4'), harp: list('G4 C5 D5 E5 G5') },
  F: { pad: list('F3 C4 G4 A4'), harp: list('A4 C5 G5 A5') },
  G: { pad: list('G3 D4 G4 B4'), harp: list('G4 B4 D5 G5') },
  Am: { pad: list('A3 C4 E4 G4'), harp: list('C5 E5 G5') },
  night: { soft: .8, pad: list('C3 G3 D4 G4'), harp: list('C5 D5 G5') },
  walkF: { soft: .7, pad: list('F3 C4 G4'), harp: list('C5 G5') },
  walkC: { soft: .7, pad: list('C3 G3 C4 G4'), harp: list('C5 D5 G5') },
  walkG: { soft: .7, pad: list('G3 C4 D4 G4'), harp: list('D5 G5') },
  noon: { soft: .55, pad: list('C3 G3 G4'), harp: [] },
  noonF: { soft: .55, pad: list('F3 C4 G4'), harp: [] },
  home: { soft: .6, pad: list('C3 G3 C4 E4'), harp: [] },
  lamp: { soft: .42, pad: list('C3 G3'), harp: [] },
  note: { soft: .5, pad: list('G4'), harp: [] },
  rest: { pad: list('C3 G3 C4 E4 G4 C5'), harp: list('C5 E5 G5') }
};
const VOICES = [
  { notes: list('G4 F4 E4 F4'), beat: 4.6, loud: .085, heard: [[6.05, 0], [6.3, .55], [6.9, .55], [7.2, .15], [8.1, .2], [8.4, .6], [8.9, .3], [10, .75], [13.3, .9], [15.2, 1], [15.8, .8], [15.98, 0]] },
  { notes: list('C5 B4 C5 D5'), beat: 5.7, loud: .055, heard: [[9.9, 0], [10.4, .7], [11.2, .5], [12.6, .9], [13.3, .8], [15.1, 1], [15.5, .3], [15.7, 0]] },
  { notes: list('E4 F4 E4 D4'), beat: 3.7, loud: .075, heard: [[8.9, 0], [9.6, .22], [11.2, .45], [12.2, .7], [13.2, .9], [15.2, 1], [15.8, .7], [15.98, 0]] }
].map(p => ({ ...p, heard: track(p.heard) }));
export const SILENT = [16.335, 18.16], RETURN = 19.12, FULL = 19.40;
/** which chords go round at the place s on the page, how much the harp plays, and how loud the drum is */
const HOME = 16.02;                                                     // "It is finished": the two voices stop leaning, and one plain chord is left
const mood = s => s < .74 ? { round: ['C', 'F', 'C', 'G'], harp: .55 } : s < 2 ? { round: ['night', 'walkF'], harp: .28 } : s < 3.05 ? { round: ['C', 'F', 'Am', 'G'], harp: .4 }
  : s < 4.05 ? { round: ['Am', 'F'], harp: .25 } : s < 15.2 ? { round: ['walkC', 'walkF', 'walkG', 'walkF'], harp: s < 9 ? .22 : s < 13 ? .10 : .05, drum: s < 12.95 ? .17 : 0 } : s < HOME ? { round: ['noon', 'noonF'], harp: 0 } : s < SILENT[0] ? { round: ['home'], harp: 0 }
  : s < SILENT[1] ? null : s < 18.94 ? { round: ['lamp'], harp: 0 } : s < RETURN ? null : s < FULL ? { round: ['note'], harp: 0 } : s < 19.95 ? { round: ['rest'], harp: .5 } : { round: ['C', 'F', 'C', 'G'], harp: .65 };
const LAST = 10.5, GAP = .9;                                          // seconds a chord is held, and how long its strange notes have to die away before the next chord's come in

// The whole instrument in one audio context. plan(now, s) writes the notes for the next moment, for the place s on the page.
export function choir(ctx, small) {
  const all = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), hall = ctx.createConvolver(), soft = ctx.createBiquadFilter(), limit = ctx.createDynamicsCompressor();
  const rate = ctx.sampleRate, len = Math.floor(rate * (small ? 2.6 : 4.2)), room = ctx.createBuffer(2, len, rate);   // a wide, dark room, made of fading noise
  for (let c = 0; c < 2; c++) { const d = room.getChannelData(c); let a = 0, b = 0; for (let i = 0; i < len; i++) { const k = i / len, w = .30 - .25 * k; a += ((Math.random() * 2 - 1) - a) * w; b += (a - b) * w; d[i] = b * (1 - k) ** 2.4 * Math.min(1, i / (rate * .03)); } }
  hall.buffer = room; all.gain.value = 0; dry.gain.value = .8; wet.gain.value = .9; soft.type = 'lowpass'; soft.frequency.value = 4200; soft.Q.value = .3; limit.threshold.value = -16; limit.ratio.value = 3; limit.attack.value = .02; limit.release.value = .5;
  dry.connect(soft); hall.connect(wet); wet.connect(soft); soft.connect(all); all.connect(limit); limit.connect(ctx.destination);

  const held = new Map();                                                // the notes of the pad that are sounding
  const lines = VOICES.map(p => ({ p, next: 0, i: 0 })); let beat = 0, seed = 11, next = 0, turn = -1, was = '', pluck = 0, step = 0, chord = null; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const voice = (at, parts, pan, out) => { const p = ctx.createStereoPanner(); p.pan.value = pan; for (const [type, f, cents, g] of parts) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = cents; v.gain.value = g; o.connect(v); v.connect(out); o.start(at); out.stops.push(o); } out.connect(p); p.connect(dry); p.connect(hall); };
  const hold = (n, at, i, count, soft) => {
    const f = hz(n), g = ctx.createGain(), loud = .102 * (5 / count) ** .3 * soft * Math.min(1, (330 / f) ** .5); g.stops = []; g.gain.setValueAtTime(0, at); g.gain.setTargetAtTime(loud, at, 1.5);
    voice(at, [['sine', f, -2.5, .62], ['sine', f, 2.5, .62], ['triangle', f, 0, .20], ['sine', f * 2, 1, .17], ['sine', f * 3, -1, .05]], (i % 2 ? 1 : -1) * (.12 + .09 * i), g); held.set(n, g);
  };
  const letGo = (n, at) => { const g = held.get(n); held.delete(n); g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, .5); for (const o of g.stops) o.stop(at + 5); };
  const sing = (n, at, long, loud) => {                                  // a note that swells and fades, for the slow tunes
    const f = hz(n), g = ctx.createGain(), up = Math.min(.7, long * .3); g.stops = []; g.gain.setValueAtTime(0, at); g.gain.setTargetAtTime(loud, at, up * .5); g.gain.setTargetAtTime(0, at + long * .72, long * .16);
    voice(at, [['sine', f, -3, .5], ['sine', f, 3, .5], ['triangle', f, 0, .22], ['sine', f * 2, 0, .16], ['sine', f * 3, 0, .05]], (rnd() - .5) * .9, g); for (const o of g.stops) o.stop(at + long * 2);
  };
  const step_ = (at, loud) => {                                           // a soft drum, the weight of a step
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(92, at); o.frequency.exponentialRampToValueAtTime(58, at + .16); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .018); g.gain.setTargetAtTime(0, at + .03, .13); o.connect(g); g.connect(dry); g.connect(hall); o.start(at); o.stop(at + 1.4);
  };
  const touch = (n, at, loud, ring) => {                                 // one string of the harp
    const f = hz(n), g = ctx.createGain(); g.stops = []; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + .022); g.gain.setTargetAtTime(0, at + .03, ring);
    voice(at, [['sine', f, 0, .8], ['triangle', f, 2, .2], ['sine', f * 2, 0, .24], ['sine', f * 3, 0, .09], ['sine', f * 4, 0, .035]], (rnd() - .5) * .7, g); for (const o of g.stops) o.stop(at + ring * 8);
  };
  const hush = at => { for (const n of [...held.keys()]) letGo(n, at); chord = null; next = 0; was = ''; };
  return {
    all,
    /** forget what was planned, so that the music begins afresh */
    clear(now) { hush(now); },
    plan(now, s) {
      const m = mood(s); if (!m) { if (held.size) hush(now); return; }
      const key = m.round.join();
      if (key !== was) { const start = was === '' || key === 'rest'; was = key; turn = -1; next = start ? 0 : Math.min(next, Math.max(now, next - LAST + 3)); }            // the page has moved on: do not wait for the end of a long chord
      if (now + .3 >= next) {
        const at = Math.max(now, next), name = m.round[turn = (turn + 1) % m.round.length], to = CHORD[name], first = !held.size, open = name === 'rest';
        for (const n of [...held.keys()]) if (!to.pad.includes(n)) letGo(n, at);
        to.pad.forEach((n, i) => { if (!held.has(n)) hold(n, at + (first || open ? .02 : GAP) + i * (open ? .34 : .22), i, to.pad.length, to.soft || 1); });
        if (open && turn === 0) 'C4 E4 G4 C5 E5 G5'.split(' ').forEach((n, i) => touch(n, at + .5 + i * .24, .08, 1.5));
        chord = { ...to, name, from: at + (first ? 1.2 : GAP + .6), till: at + LAST - .4 }; next = at + LAST; pluck = chord.from;
      }
      for (const v of lines) {
        const { notes, beat, loud } = v.p, l = s < SILENT[0] ? loud * v.p.heard(s) : 0; if (l < .004) { v.next = now + rnd() * beat; v.i = 0; continue; }
        while (v.next < now + .3) { if (v.next >= now - .05) sing(notes[v.i % notes.length], v.next, beat, l); v.next = Math.max(v.next, now - beat) + beat; v.i++; }
      }
      if (m.drum) { if (beat < now - 1) beat = now + .1; while (beat < now + .3) { const l = m.drum * (1 - clamp(T.fall(s) * 1.6)) * clamp((s - 4.05) / .3); if (l > .01) step_(beat, l * (step++ % 2 ? .72 : 1)); beat += 1.18 + .25 * clamp((s - 9) / 4); } } else beat = 0;
      while (chord && pluck < now + .3 && pluck < chord.till - .8) {
        if (pluck >= now && chord.harp.length && rnd() < m.harp) touch(chord.harp[Math.floor(rnd() * chord.harp.length)], pluck, .055 + .05 * rnd(), 1.1); pluck += [.9, .9, 1.35, 1.8][Math.floor(rnd() * 4)];
      }
    }
  };
}

// Off until someone turns it on; silent whenever the page is out of sight.
export function music(place, small) {
  const Kind = globalThis.AudioContext || globalThis.webkitAudioContext; if (!Kind) return null;
  let ctx, band, timer = 0, rest = 0, on = false;
  const beat = () => { if (ctx.state === 'running') band.plan(ctx.currentTime + .05, clamp(place(), 0, 21)); };
  const volume = (v, t) => { band.all.gain.cancelScheduledValues(ctx.currentTime); band.all.gain.setTargetAtTime(v, ctx.currentTime, t); };
  document.addEventListener('visibilitychange', () => { if (on) document.hidden ? ctx.suspend() : ctx.resume(); });
  return {
    get on() { return on; },
    set(want) {
      if (want === on) return; on = want; clearTimeout(rest);
      if (on) { if (!ctx) { ctx = new Kind(); band = choir(ctx, small); } ctx.resume(); beat(); volume(.62, 1.2); timer = setInterval(beat, 100); }
      else { clearInterval(timer); volume(0, .35); rest = setTimeout(() => ctx.suspend(), 2200); }
    },
  };
}
