// The city: the gate, the court, and the street with its arches, doors, steps, awnings and market.
// The street is the one that pilgrims walk today, drawn after photographs of it and not measured from them.
import * as THREE from 'three';
import { dice, clamp, lerp } from './kit.js';
import { at, half, middle, smooth, paving, STEPS } from './way.js';
import { Mason, stone, plain } from './mason.js';

const W = [1, 1, 1, 1], tone = (k, a = 1, w = 0) => [k * (1 + w * .10), k, k * (1 - w * .14), a];
const DOOR = [.050, .098, .082], WOOD = [.17, .085, .045], BLUE = [.05, .10, .16], DARK = [.012, .010, .010], ROSE = [.24, .085, .07];
const NUM = { I: 'I', V: 'V', X: 'X' };

export function street(scene, shade, maps) {
  // coordinates for the builder: x is along the road, y is up from the paving, z is how far to the right
  const along = (d, y, off) => [middle(d) + off, y, -d], wall = new Mason(along), floor = new Mason(along), rock = new Mason(along), paint = new Mason(along), r = dice(5);

  // ---- the paving, cut into its steps ----
  const strip = (d0, d1, h, wl, wr, a = .62) => { for (let d = d0; d < d1 - .001;) { const e = Math.min(d1, d + 2), y0 = h ?? smooth(d), y1 = h ?? smooth(e), A = d < 6 || (d > 7 && d < 36) ? 1 : a; floor.quad([d, y0, -wl(d)], [d, y0, wr(d)], [e, y1, wr(e)], [e, y1, -wl(e)], [[-wl(d), d], [wr(d), d], [wr(e), e], [-wl(e), e]], [1, 1, 1, A]); d = e; } };
  const wide = d => half(d) + .25;
  strip(-48, -1, undefined, () => 5, () => 5); strip(-1, 7, undefined, () => 2, () => 2); strip(7, 36.6, undefined, wide, wide); strip(36.6, STEPS[0].from, undefined, wide, wide);
  for (const q of STEPS) for (let k = 0; k < q.n; k++) { const t = (q.to - q.from) / q.n, d = q.from + k * t, y = paving(d + t * .5), y0 = paving(d - t * .5) - (k ? 0 : 0), w = wide(d); floor.quad([d, y0 - .02, -w], [d, y0 - .02, w], [d, y, w], [d, y, -w], [[-w, y0], [w, y0], [w, y], [-w, y]], tone(1.05, .5)); floor.quad([d, y, -w], [d, y, w], [d + t + .01, y, w], [d + t + .01, y, -w], [[-w, d], [w, d], [w, d + t], [-w, d + t]], tone(1, .62)); }
  strip(STEPS[0].to, STEPS[1].from, undefined, wide, wide, .5); strip(STEPS[1].to, 186.5, undefined, wide, wide);

  // ---- a face of wall with openings in it ----
  // holes: [from, to, bottom, top, arched?, how deep, what fills it]
  const face = (d0, d1, off, side, y0, h, holes = [], k = 1, warm = 0) => {
    const top = y0 + h, sky = y => clamp(.30 + .62 * (y - y0) / Math.max(h, 5), .3, .95), T = y => tone(k, sky(y), warm);
    const piece = (a, b, lo, hi) => { if (hi - lo < .01 || b - a < .01) return; for (let d = a; d < b - .001;) { const e = Math.min(b, d + 2.4); wall.quad([d, lo, off(d)], [e, lo, off(e)], [e, hi, off(e)], [d, hi, off(d)], [[d, lo], [e, lo], [e, hi], [d, hi]], [T(lo), T(lo), T(hi), T(hi)]); d = e; } };
    const cuts = [...new Set([d0, d1, ...holes.flatMap(q => [q[0], q[1]])])].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], in_ = holes.filter(q => q[0] <= a + .001 && q[1] >= b - .001).sort((p, q) => p[2] - q[2]); let y = y0 - .3; for (const q of in_) { piece(a, b, y, q[2]); y = q[3]; } piece(a, b, y, top); }
    for (const [a, b, lo, hi, arch, deep = .28, fill] of holes) {
      const oa = off(a), ob = off(b), o = (oa + ob) / 2, s = o + side * deep, c = (a + b) / 2, R = (b - a) / 2, spring = arch ? hi - R * arch : hi, S = tone(k * .9, .34, warm);
      wall.quad([a, lo, oa], [a, lo, s], [a, spring, s], [a, spring, oa], [[0, lo], [deep, lo], [deep, spring], [0, spring]], S); wall.quad([b, lo, s], [b, lo, ob], [b, spring, ob], [b, spring, s], [[0, lo], [deep, lo], [deep, spring], [0, spring]], S);
      if (lo > y0 + .1) wall.quad([a, lo, o - side * .05], [b, lo, o - side * .05], [b, lo, s], [a, lo, s], [[a, 0], [b, 0], [b, deep], [a, deep]], tone(k * 1.05, .8, warm));
      const N = arch ? 9 : 1, pt = t => arch ? [c - Math.cos(t * Math.PI) * R, spring + Math.sin(t * Math.PI) * R * arch] : [lerp(a, b, t), hi];
      for (let j = 0; j < N; j++) { const p = pt(j / N), q = pt((j + 1) / N), op = off(p[0]), oq = off(q[0]); wall.quad([p[0], p[1], op], [q[0], q[1], oq], [q[0], q[1], s], [p[0], p[1], s], [[j * .3, 0], [j * .3 + .3, 0], [j * .3 + .3, deep], [j * .3, deep]], S); if (arch) wall.quad([p[0], p[1], op], [p[0], hi + .001, op], [q[0], hi + .001, oq], [q[0], q[1], oq], [[p[0], p[1]], [p[0], hi], [q[0], hi], [q[0], q[1]]], [T(p[1]), T(hi), T(hi), T(q[1])]); }
      if (fill) { const g = fill === DARK ? 1 : .8, A = [...fill, .4 * g]; paint.quad([a, lo, s], [b, lo, s], [b, spring, s], [a, spring, s], [[a, lo], [b, lo], [b, spring], [a, spring]], A); if (arch) for (let j = 0; j < N; j++) { const p = pt(j / N), q = pt((j + 1) / N); paint.quad([p[0], spring, s], [q[0], spring, s], [q[0], q[1], s], [p[0], p[1], s], [[p[0], spring], [q[0], spring], [q[0], q[1]], [p[0], p[1]]], A); } }
    }
    wall.quad([d0, top, off(d0)], [d1, top, off(d1)], [d1, top, off(d1) + side * .8], [d0, top, off(d0) + side * .8], [[d0, 0], [d1, 0], [d1, .8], [d0, .8]], tone(k * 1.05, 1, warm));
  };
  // ---- an arch or a vault across the street, from d0 to d1 ----
  const span = (d0, d1, spring, rise, top, o = {}) => {
    const c = (d0 + d1) / 2, wl = o.l ?? -half(c) - .05, wr = o.r ?? half(c) + .05, y = smooth(c), m = (wl + wr) / 2, R = (wr - wl) / 2, N = 14, k = o.k ?? 1, pt = j => { const t = j / N * Math.PI; return [m - Math.cos(t) * R, y + spring + Math.sin(t) * rise]; };
    for (let j = 0; j < N; j++) {
      const p = pt(j), q = pt(j + 1), hi = y + top, S = tone(k * .92, .26, .4), F = tone(k, .6, .3);
      wall.quad([d0, p[1], p[0]], [d1, p[1], p[0]], [d1, q[1], q[0]], [d0, q[1], q[0]], [[d0, j * .42], [d1, j * .42], [d1, j * .42 + .42], [d0, j * .42 + .42]], S);
      for (const [d, f] of [[d0, 1], [d1, 0]]) { const a = [d, p[1], p[0]], b = [d, q[1], q[0]], e = [d, hi, q[0]], g = [d, hi, p[0]], uv = [[p[0], p[1]], [q[0], q[1]], [q[0], hi], [p[0], hi]]; f ? wall.quad(a, b, e, g, uv, F) : wall.quad(b, a, g, e, [uv[1], uv[0], uv[3], uv[2]], F); }
    }
    wall.quad([d0, y + top, wl], [d0, y + top, wr], [d1, y + top, wr], [d1, y + top, wl], [[wl, d0], [wr, d0], [wr, d1], [wl, d1]], tone(k * 1.05, 1));
  };

  // ---- the gate in the city wall ----
  const G = y => tone(.96, clamp(.5 + y * .05, 0, 1), .3), front = -1;
  for (const s of [-1, 1]) { wall.box(-1, -3.4, s > 0 ? 1.75 : -26, 1.4, 10.5, s > 0 ? 26 : -1.75, G(5)); for (let x = 2.3; x < 25; x += 2.1) wall.box(-1, 10.5, s > 0 ? x : -x - 1.2, -.3, 11.6, s > 0 ? x + 1.2 : -x, G(9)); wall.box(-2.6, -3.4, s > 0 ? 6.2 : -9.8, -1, 12.2, s > 0 ? 9.8 : -6.2, G(6)); }
  span(-1, 6.6, 3.1, 1.95, 10.5, { l: -1.76, r: 1.76, k: .95 });
  for (const s of [-1, 1]) wall.quad([1.4, -.4, s * 1.75], [6.6, -.4, s * 1.75], [6.6, 3.4, s * 1.75], [1.4, 3.4, s * 1.75], [[1.4, -.4], [6.6, -.4], [6.6, 3.4], [1.4, 3.4]], tone(.9, .3));
  for (let y = 7.1; y < 8.6; y += 2) { paint.box(-1.06, y, -.32, -.96, y + 1.25, .32, [...DARK, 1]); }

  // ---- the paved court of the first stop ----
  const bays = (a, n, w, g) => Array.from({ length: n }, (_, i) => [a + i * (w + g), a + i * (w + g) + w, .15, 4.1, 1, 1.1, [.10, .085, .065]]);
  for (const s of [-1, 1]) face(6.6, 36.6, () => s * 7.5, s, 0, 6.4, bays(8.2, 6, 3.4, 1.3), 1.02, .3);
  for (const s of [-1, 1]) wall.box(6.5, -.3, s > 0 ? 1.75 : -7.6, 7.1, 6.4, s > 0 ? 7.6 : -1.75, tone(1, .7)); 
  { const portal = [[-7.6, -1.75], [1.75, 7.6]]; for (const [a, b] of portal) wall.box(36.2, -.3, a, 37.2, 6.4, b, tone(1, .7, .3)); span(36.2, 37.2, 2.9, 1.76, 6.4, { l: -1.76, r: 1.76 }); }
  // the seat, on three steps against the far wall
  for (let i = 0; i < 3; i++) floor.box(33.2 + i * .42, 0, 2.5 + i * .3, 36.3, .19 * (i + 1) + .2, 6.9 - i * .3, tone(1.1, .85)); wall.box(35.1, .7, 3.8, 35.8, 1.25, 5.6, tone(1.1, .8)); wall.box(35.65, .7, 3.8, 35.95, 2.1, 5.6, tone(1.08, .8));
  // the low block that the thorns lie on
  floor.box(26.35, .1, .15, 27.25, .84, 1.35, tone(1.12, .9));

  // ---- the houses, one after another down both sides ----
  const special = { // openings that a stop needs: side, from, to, bottom, top, arched, depth
    l: [[76.2, 78.0, .1, 2.75, 1, 1.5, [.06, .035, .02]]], r: [] };
  for (const s of [-1, 1]) {
    let d = 37.2; const off = (extra, a, b) => x => s * (half(clamp(x, 37.2, 184)) + extra);
    while (d < 183.8) {
      const market = d > 133 && d < 160, end = Math.min(184, d + r.in(5.2, 10.5)), e = end > 180 ? 184 : end, base = smooth(d) - .4, hgt = market ? r.in(4.4, 5.2) : r.in(5.6, 9.2), out = r.in(-.10, .14), k = r.in(.86, 1.12), w = r.in(-.4, 1), holes = [], mine = special[s < 0 ? 'l' : 'r'].filter(q => q[0] >= d && q[1] <= e);
      let blocked = special[s < 0 ? 'l' : 'r'].some(q => q[0] < e && q[1] > d && !mine.includes(q)); if (blocked) { d = d; }
      let x = d + r.in(.5, 1.1); const lift = x => smooth(x) - base; // the wall is built level; its doors follow the street
      for (const q of mine) holes.push([q[0], q[1], base + lift((q[0] + q[1]) / 2) + q[2], base + lift((q[0] + q[1]) / 2) + q[3], q[4], q[5], q[6]]);
      while (x < e - 1.4) {
        const free = b => !mine.some(q => b > q[0] - .5 && x < q[1] + .5), y = base + lift(x + .6), t = r();
        if (market ? t < .86 : t < .62) { const wd = market ? r.in(1.7, 2.3) : r.in(.95, 1.5), hi = market ? 2.5 : r.in(2.15, 2.6); if (x + wd < e - .3 && free(x + wd)) holes.push([x, x + wd, y + .06, y + hi, r() < .55 ? (market ? .45 : 1) : 0, r.in(.16, .4), r.of(market ? [DOOR, DOOR, DARK, WOOD, BLUE] : [DOOR, DOOR, WOOD, BLUE])]); x += wd + r.in(.4, 1.6); }
        else { const wd = r.in(.55, .85); if (free(x + wd)) holes.push([x, x + wd, y + 1.5, y + 2.5, r() < .4 ? 1 : 0, .3, DARK]); x += wd + r.in(.8, 2.4); }
      }
      if (hgt > 6) for (let x = d + r.in(.8, 1.8); x < e - 1.2; x += r.in(1.9, 3.4)) if (!holes.some(q => q[3] > base + 3.7 && q[0] < x + .8 && q[1] > x)) holes.push([x, x + .75, base + lift(x) + 3.95, base + lift(x) + 5.15, r() < .6 ? 1 : 0, .22, r.of([DARK, DARK, WOOD, DOOR])]);
      face(d, e, off(out), s, base, hgt, holes, k, w); wall.quad([d, base, s * (half(d) + 1.2)], [d, base, s * (half(d) - .3 + Math.min(0, out))], [d, base + hgt, s * (half(d) - .3 + Math.min(0, out)) + s * .3], [d, base + hgt, s * (half(d) + 1.2)], [[0, 0], [1, 0], [1, hgt], [0, hgt]], tone(k, .6, w));
      for (const [a, b, lo, hi, , deep] of holes) if (hi - lo > 1.8 && lo < base + lift(a) + .3 && deep < .9 && !market && r() < .34) awn(a - .25, b + .25, hi + .35, s, off(out)((a + b) / 2), .95, [.045, .046, .05]);
      d = e;
    }
  }
  // a small roof over a shop door, on two brackets
  function awn(a, b, y, s, o, deep, col) { paint.quad([a, y, o], [b, y, o], [b, y - deep * .42, o - s * deep], [a, y - deep * .42, o - s * deep], [[0, a], [0, b], [deep, b], [deep, a]], [...col, .8]); paint.quad([a, y - deep * .42, o - s * deep], [b, y - deep * .42, o - s * deep], [b, y - deep * .42 - .12, o - s * deep], [a, y - deep * .42 - .12, o - s * deep], [[a, 0], [b, 0], [b, .1], [a, .1]], [...col.map(x => x * .7), .7]); }

  // ---- the great arch after the second stop, and the flying arches beyond it ----
  span(47.4, 49.6, 3.2, 2.35, 7.6, { k: .94 }); wall.box(47.2, smooth(48) + 7.6, -2.7, 49.8, smooth(48) + 7.9, 2.7, tone(1, 1)); for (const x of [-1.1, .5]) paint.box(47.36, smooth(48) + 6.05, x, 47.42, smooth(48) + 7.1, x + .6, [...DARK, 1]);
  for (const [a, b, sp, up, top] of [[60.5, 61.4, 3.9, 1.5, 6], [69, 70.2, 3.7, 1.6, 6.3], [83.4, 86.6, 2.9, 1.7, 6], [98.6, 99.5, 3.7, 1.5, 5.9], [101.6, 102.4, 3.9, 1.5, 6.1], [109.4, 110.3, 3.8, 1.5, 6], [127.6, 133.4, 2.9, 1.5, 6.2]]) span(a, b, sp, up, top, { k: r.in(.88, 1.05) });
  // a wooden oriel window, as in the photographs, on the right between the fifth and the sixth stop
  { const d = 103.4, o = half(d), y = smooth(d); paint.box(d, y + 4.0, o - .85, d + 1.7, y + 6.1, o + .2, [...ROSE, .8]); for (let i = 0; i < 4; i++) paint.box(d + .12 * i, y + 3.75 - i * .22, o - .85 + (i + 1) * .19, d + 1.7 - .12 * i, y + 4 - i * .22, o + .2, [...ROSE.map(x => x * .85), .5]); for (let i = 0; i < 3; i++) paint.box(d + .12 + i * .53, y + 4.55, o - .90, d + .5 + i * .53, y + 5.75, o - .84, [...DARK, .8]); }

  // ---- the market: a roof of sheets and boards with gaps that let the light in ----
  for (let d = 134.6; d < 159.6;) { const e = Math.min(159.6, d + r.in(1.1, 2.5)), y = smooth(d) + 3.75, w = half(d), sag = r.in(.1, .4), col = r.of([[.30, .235, .15], [.20, .15, .10], [.14, .06, .045], [.24, .21, .17], [.10, .115, .12]]), n = 6; for (let j = 0; j < n; j++) { const a = -w + j / n * 2 * w, b = -w + (j + 1) / n * 2 * w, f = t => y + .75 - sag * (1 - (t / w) ** 2) + .1 * Math.sin(d * 3 + t); paint.quad([d, f(a), a], [e, f(a) + .06, a], [e, f(b) + .06, b], [d, f(b), b], [[d, a], [e, a], [e, b], [d, b]], [...col, .55]); } d = e + (r() < .6 ? r.in(.12, .5) : 0); }
  // what the shops put out: sacks of spice, baskets, brass
  const goods = []; for (const s of [-1, 1]) for (let d = 137; d < 158; d += r.in(1.0, 1.9)) if (r() < .8 && !(s > 0 && d > 145.4 && d < 148.4)) goods.push([d, s, r.in(.24, .36), r.in(.42, .72), r.of([[.52, .23, .035], [.42, .07, .025], [.30, .17, .06], [.55, .36, .07], [.20, .13, .06]])]);

  // ---- the pillar by the seventh stop and the one by the ninth ----
  const drum = (d, off, h, rad) => { const n = 18, y = smooth(d) - .1; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832, p = (t, k) => [d + Math.cos(t) * rad * k, 0, off + Math.sin(t) * rad * k], q = (P, Y) => [P[0], Y, P[2]], A = p(a, 1), B = p(b, 1), A2 = p(a, .9), B2 = p(b, .9); floor.quad(q(B, y), q(A, y), q(A2, y + h), q(B2, y + h), [[j * .16 + .16, 0], [j * .16, 0], [j * .16, h], [j * .16 + .16, h]], tone(1.15, .7)); floor.quad(q(A2, y + h), q(B2, y + h), [d, y + h, off], [d, y + h, off], [[0, 0], [.1, 0], [.1, .1], [0, .1]], tone(1.2, .9)); } };
  drum(124.4, -half(124.4) + .42, 3.4, .33); drum(177.6, -half(177.6) + .4, 1.9, .3);

  // ---- the end of the street: a last arch, and the wall of the old city on both sides ----
  span(183, 185, 3.2, 1.9, 8.2, { l: -1.76, r: 1.76 }); for (const s of [-1, 1]) { const y = smooth(184); wall.box(183, y - 7, s > 0 ? 1.7 : -30, 185, y + 8.2, s > 0 ? 30 : -1.7, tone(.95, .8)); for (let x = 2.3; x < 29; x += 2.2) wall.box(184.4, y + 8.2, s > 0 ? x : -x - 1.2, 185, y + 9.3, s > 0 ? x + 1.2 : -x, tone(.95, 1)); }

  // ---- the round plates that mark the stops, with their numbers ----
  const plate = (num, d, s, up = 2.35) => { const o = s * (half(d) - .10), y = smooth(d) + up, R = .30, n = 24; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832; paint.quad([d, y, o], [d + Math.cos(a) * R, y + Math.sin(a) * R, o], [d + Math.cos(b) * R, y + Math.sin(b) * R, o], [d, y, o], [[0, 0], [0, 0], [0, 0], [0, 0]], [.035, .032, .03, .9]); paint.quad([d + Math.cos(a) * R, y + Math.sin(a) * R, o], [d + Math.cos(b) * R, y + Math.sin(b) * R, o], [d + Math.cos(b) * R, y + Math.sin(b) * R, o + s * .14], [d + Math.cos(a) * R, y + Math.sin(a) * R, o + s * .14], [[0, 0], [0, 0], [0, 0], [0, 0]], [.05, .045, .04, .6]); }
    const G2 = [.72, .55, .30, 1.2], z = o - s * .012, bar = (x0, y0, x1, y1, w) => { const L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L * w, ny = (x1 - x0) / L * w, q = (x, yy) => [d - s * x * 1.75, y + yy * 1.7, z]; paint.quad(q(x0 - nx, y0 - ny), q(x1 - nx, y1 - ny), q(x1 + nx, y1 + ny), q(x0 + nx, y0 + ny), [[.02, .02], [.02, .02], [.02, .02], [.02, .02]], G2); };
    const wd = { I: .055, V: .13, X: .13 }, full = [...num].reduce((a, c) => a + wd[c], 0); let x = -full / 2; for (const c of num) { const w = wd[c], m = x + w / 2; if (c === 'I') bar(m, -.11, m, .11, .013); if (c === 'V') { bar(m - .048, .11, m, -.11, .013); bar(m + .048, .11, m, -.11, .013); } if (c === 'X') { bar(m - .048, .11, m + .048, -.11, .013); bar(m + .048, .11, m - .048, -.11, .013); } x += w; } };
  plate('II', 45.6, -1); plate('III', 64.2, -1); plate('IV', 75.4, -1, 2.5); plate('V', 91, -1); plate('VI', 110.2, -1); plate('VII', 126.2, -1); plate('VIII', 149.4, -1, 2.9); plate('IX', 179.4, -1);

  const group = new THREE.Group(), add = (b, m, cast = true) => { const g = b.geometry(), o = new THREE.Mesh(g, m); o.frustumCulled = false; group.add(o); if (cast) shade(g, 'city'); return o; };
  const w_ = add(wall, stone(maps.wall)), f_ = add(floor, stone(maps.pave, .9), false), p_ = add(paint, plain());
  scene.add(group);
  return { group, goods, floor: f_, wall: w_ };
}
