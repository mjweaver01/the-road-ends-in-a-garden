// The city: the gate, the court, and the street with its arches, doors, steps, awnings and market.
// The street is the one that pilgrims walk today. Its turns are taken off a street map (way.js); its stones are drawn after
// photographs, and not measured from them. Where two streets meet, their walls end on the same line, so no corner is open.
import * as THREE from 'three';
import { dice, clamp, lerp } from './kit.js';
import { WAY, half, smooth, paving, STEPS, meet, frame, side } from './way.js';
import { church, dome } from './church.js';
import { Mason, stone, plain } from './mason.js';

const W = [1, 1, 1, 1], tone = (k, a = 1, w = 0) => [k * (1 + w * .10), k, k * (1 - w * .14), a];
const DOOR = [.050, .098, .082], WOOD = [.17, .085, .045], BLUE = [.05, .10, .16], DARK = [.012, .010, .010], ROSE = [.24, .085, .07];
const NUM = { I: 'I', V: 'V', X: 'X' };

export function street(scene, shade, maps) {
  // coordinates for the builder: x is along a street, y is up, z is how far to the right of its middle.
  // `use` turns to one street. Beyond its two ends (lo, hi) a street keeps the height and the width that it has there.
  let L, H; const kinds = () => ({ wall: new Mason(), floor: new Mason(), paint: new Mason() }), made = { first: kinds(), second: kinds(), last: kinds() }; let { wall, floor, paint } = made.first; const r = dice(5);
  const legs = k => { ({ wall, floor, paint } = made[k]); };
  let on; const use = (q, lo, hi, D = d => d) => { on = q; for (const m of [wall, floor, paint]) m.place = frame(q); L = d => smooth(clamp(D(d), lo, hi)); H = d => half(clamp(D(d), lo, hi)); return q; };

  // ---- the paving. A stretch may start and end aslant, along the wall of the street that it meets ----
  const strip = (l0, r0, l1, r1, a = .62, w0) => { const n = Math.max(1, Math.ceil(Math.max(l1 - l0, r1 - r0) / 2)); for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n, dl = lerp(l0, l1, p), dr = lerp(r0, r1, p), el = lerp(l0, l1, q), er = lerp(r0, r1, q), w = w0 ?? H((dl + dr) / 2) + .25, v = w0 ?? H((el + er) / 2) + .25; floor.quad([dl, L(dl), -w], [dr, L(dr), w], [er, L(er), v], [el, L(el), -v], [[-w, dl], [w, dr], [v, er], [-v, el]], [1, 1, 1, a]); } };
  const steps = q => { for (let k = 0; k < q.n; k++) { const t = (q.to - q.from) / q.n, d = q.from + k * t, y = paving(d + t * .5), y0 = paving(d - t * .5), w = H(d) + .25; floor.quad([d, y0 - .02, -w], [d, y0 - .02, w], [d, y, w], [d, y, -w], [[-w, y0], [w, y0], [w, y], [-w, y]], tone(1.05, .5)); floor.quad([d, y, -w], [d, y, w], [d + t + .01, y, w], [d + t + .01, y, -w], [[-w, d], [w, d], [w, d + t], [-w, d + t]], tone(1, .62)); } };

  // ---- a face of wall with openings in it ----
  // holes: [from, to, bottom, top, arched?, how deep, what fills it]
  const face = (d0, d1, off, side, y0, h, holes = [], k = 1, warm = 0, col) => {
    const top = y0 + h, sky = y => clamp(.30 + .62 * (y - y0) / Math.max(h, 5), .3, .95), T = y => shadeOf(k, sky(y)), shadeOf = (k, a) => col ? [col[0] * k, col[1] * k, col[2] * k, a] : tone(k, a, warm);
    const piece = (a, b, lo, hi) => { if (hi - lo < .01 || b - a < .01) return; for (let d = a; d < b - .001;) { const e = Math.min(b, d + 2.4); wall.quad([d, lo, off(d)], [e, lo, off(e)], [e, hi, off(e)], [d, hi, off(d)], [[d, lo], [e, lo], [e, hi], [d, hi]], [T(lo), T(lo), T(hi), T(hi)]); d = e; } };
    const cuts = [...new Set([d0, d1, ...holes.flatMap(q => [q[0], q[1]])])].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], in_ = holes.filter(q => q[0] <= a + .001 && q[1] >= b - .001).sort((p, q) => p[2] - q[2]); let y = y0 - .3; for (const q of in_) { piece(a, b, y, q[2]); y = q[3]; } piece(a, b, y, top); }
    for (const [a, b, lo, hi, arch, deep = .28, fill] of holes) {
      const oa = off(a), ob = off(b), o = (oa + ob) / 2, s = o + side * deep, c = (a + b) / 2, R = (b - a) / 2, spring = arch ? hi - R * arch : hi, S = shadeOf(k * .9, .34);
      wall.quad([a, lo, oa], [a, lo, s], [a, spring, s], [a, spring, oa], [[0, lo], [deep, lo], [deep, spring], [0, spring]], S); wall.quad([b, lo, s], [b, lo, ob], [b, spring, ob], [b, spring, s], [[0, lo], [deep, lo], [deep, spring], [0, spring]], S);
      if (lo > y0 + .1) wall.quad([a, lo, o - side * .05], [b, lo, o - side * .05], [b, lo, s], [a, lo, s], [[a, 0], [b, 0], [b, deep], [a, deep]], shadeOf(k * 1.05, .8));
      const N = arch ? 9 : 1, pt = t => arch ? [c - Math.cos(t * Math.PI) * R, spring + Math.sin(t * Math.PI) * R * arch] : [lerp(a, b, t), hi];
      for (let j = 0; j < N; j++) { const p = pt(j / N), q = pt((j + 1) / N), op = off(p[0]), oq = off(q[0]); wall.quad([p[0], p[1], op], [q[0], q[1], oq], [q[0], q[1], s], [p[0], p[1], s], [[j * .3, 0], [j * .3 + .3, 0], [j * .3 + .3, deep], [j * .3, deep]], S); if (arch) wall.quad([p[0], p[1], op], [p[0], hi + .001, op], [q[0], hi + .001, oq], [q[0], q[1], oq], [[p[0], p[1]], [p[0], hi], [q[0], hi], [q[0], q[1]]], [T(p[1]), T(hi), T(hi), T(q[1])]); }
      if (fill) { const g = fill === DARK ? 1 : .8, A = [...fill, .4 * g]; paint.quad([a, lo, s], [b, lo, s], [b, spring, s], [a, spring, s], [[a, lo], [b, lo], [b, spring], [a, spring]], A); if (arch) for (let j = 0; j < N; j++) { const p = pt(j / N), q = pt((j + 1) / N); paint.quad([p[0], spring, s], [q[0], spring, s], [q[0], q[1], s], [p[0], p[1], s], [[p[0], spring], [q[0], spring], [q[0], q[1]], [p[0], p[1]]], A); } }
    }
    { const lo = Math.max(y0 + 3, top - 3); if (top - lo > .3 && Math.abs(off(d0)) < 4) wall.quad([d0, lo, off(d0) + side * .8], [d1, lo, off(d1) + side * .8], [d1, top, off(d1) + side * .8], [d0, top, off(d0) + side * .8], [[d0, lo], [d1, lo], [d1, top], [d0, top]], shadeOf(k * .95, .6)); }                   // the back of it, for where the next house is lower
    wall.quad([d0, top, off(d0)], [d1, top, off(d1)], [d1, top, off(d1) + side * .8], [d0, top, off(d0) + side * .8], [[d0, 0], [d1, 0], [d1, .8], [d0, .8]], shadeOf(k * 1.05, 1));
  };
  // ---- an arch or a vault across the street, from d0 to d1 ----
  const span = (d0, d1, spring, rise, top, o = {}) => {
    const c = (d0 + d1) / 2, wl = o.l ?? -H(c) - .05, wr = o.r ?? H(c) + .05, y = L(c), m = (wl + wr) / 2, R = (wr - wl) / 2, N = 14, k = o.k ?? 1, pt = j => { const t = j / N * Math.PI; return [m - Math.cos(t) * R, y + spring + Math.sin(t) * rise]; };
    for (let j = 0; j < N; j++) {
      const p = pt(j), q = pt(j + 1), hi = y + top, S = tone(k * .92, .26, .4), F = tone(k, .6, .3);
      wall.quad([d0, p[1], p[0]], [d1, p[1], p[0]], [d1, q[1], q[0]], [d0, q[1], q[0]], [[d0, j * .42], [d1, j * .42], [d1, j * .42 + .42], [d0, j * .42 + .42]], S);
      for (const [d, f] of [[d0, 1], [d1, 0]]) { const a = [d, p[1], p[0]], b = [d, q[1], q[0]], e = [d, hi, q[0]], g = [d, hi, p[0]], uv = [[p[0], p[1]], [q[0], q[1]], [q[0], hi], [p[0], hi]]; f ? wall.quad(a, b, e, g, uv, F) : wall.quad(b, a, g, e, [uv[1], uv[0], uv[3], uv[2]], F); }
    }
    wall.quad([d0, y + top, wl], [d0, y + top, wr], [d1, y + top, wr], [d1, y + top, wl], [[wl, d0], [wr, d0], [wr, d1], [wl, d1]], tone(k * 1.05, 1));
  };

  // ================================================ the first stretch ================================================
  const { pilate, valley, stepped, market, steps28, lane, coptic, tanners, court } = WAY;
  use(pilate, -60, 57); strip(-48, -48, -1, -1, 1, 5); strip(-1, -1, 7, 7, 1, 2); strip(7, 7, 36.6, 36.6, 1);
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

  // ---- houses, one after another down one side (s) of a street, from d0 to d1 ----
  // first, last: the height of the house at a corner, which the street round the corner shares. sun: a low side, that lets the light in.
  const CORNER = 6.2, TALL = [5.6, 9.2], SUN = [3.3, 4.5];
  // what is on each wall at the height of a sign: corners of houses, openings and awnings, so that a station's sign finds a clear piece
  const busy = [], keep = (s, a, b, cost) => busy.push({ on, s, a, b, cost });
  const houses = (s, d0, d1, { h = TALL, first, last, shops = false, holes: mine_ = [], blank = false, climb = .5 } = {}) => {
    let d = d0; const off = (extra) => x => s * (H(x) + extra);
    while (d < d1 - .01) {
      let e = Math.min(d1, d + r.in(5.2, 10.5)); if (d1 - e < 4.2) e = d1; const f = d === d0 && first, l = e === d1 && last, base = Math.min(L(d), L(e)) - .4, hgt = (l || f || r.in(...h)) + Math.abs(L(e) - L(d)) * climb, cap = base + hgt - .5, out = f || l ? 0 : r.in(-.10, .14), k = r.in(.86, 1.12), w = r.in(-.4, 1), holes = [], mine = mine_.filter(q => q[0] >= d && q[1] <= e);
      let x = d + r.in(.5, 1.1); const lift = x => L(x) - base; // the wall is built level; its doors follow the street
      for (const q of mine) holes.push([q[0], q[1], base + lift((q[0] + q[1]) / 2) + q[2], base + lift((q[0] + q[1]) / 2) + q[3], q[4], q[5], q[6]]);
      while (!blank && x < e - 1.4) {
        const free = b => !mine.some(q => b > q[0] - .5 && x < q[1] + .5), y = base + lift(x + .6), t = r();
        if (shops ? t < .86 : t < .62) { const wd = shops ? r.in(1.7, 2.3) : r.in(.95, 1.5), hi = Math.min(y + (shops ? 2.5 : r.in(2.15, 2.6)), cap); if (x + wd < e - .3 && free(x + wd) && hi - y > 1.8) holes.push([x, x + wd, y + .06, hi, r() < .55 ? (shops ? .45 : 1) : 0, r.in(.16, .4), r.of(shops ? [DOOR, DOOR, DARK, WOOD, BLUE] : [DOOR, DOOR, WOOD, BLUE])]); x += wd + r.in(.4, 1.6); }
        else { const wd = r.in(.55, .85); if (free(x + wd) && cap > y + 2.1) holes.push([x, x + wd, y + 1.5, Math.min(y + 2.5, cap), r() < .4 ? 1 : 0, .3, DARK]); x += wd + r.in(.8, 2.4); }
      }
      if (hgt > 6) for (let x = d + r.in(.8, 1.8); x < e - 1.2; x += r.in(1.9, 3.4)) if (!holes.some(q => q[3] > base + 3.7 && q[0] < x + .8 && q[1] > x)) holes.push([x, x + .75, base + lift(x) + 3.95, base + lift(x) + 5.15, r() < .6 ? 1 : 0, .22, r.of([DARK, DARK, WOOD, DOOR])]);
      if (d !== d0) keep(s, d - .55, d + 1.0, 100); for (const [a, b, lo, hi] of holes) if (lo < base + lift(a) + 2.9 && hi > base + lift(a) + 1.95) keep(s, a - .38, b + .38, 100);
      face(d, e, off(out), s, base, hgt, holes, k, w); if (!f) wall.quad([d, base, s * (H(d) + 1.2)], [d, base, s * (H(d) - .3 + Math.min(0, out))], [d, base + hgt, s * (H(d) - .3 + Math.min(0, out)) + s * .3], [d, base + hgt, s * (H(d) + 1.2)], [[0, 0], [1, 0], [1, hgt], [0, hgt]], tone(k, .6, w));
      if (!l) wall.quad([e, base, s * (H(e) + 1.2)], [e, base, s * (H(e) + out)], [e, base + hgt, s * (H(e) + out)], [e, base + hgt, s * (H(e) + 1.2)], [[0, 0], [1, 0], [1, hgt], [0, hgt]], tone(k, .6, w));
      for (const [a, b, lo, hi, , deep] of holes) if (hi - lo > 1.8 && lo < base + lift(a) + .3 && deep < .9 && !shops && hgt > 3.6 && r() < .34) { keep(s, a - .6, b + .65, 100); keep(s, a - .6, b + 3.5, 3); awn(a - .25, b + .25, hi + .35, s, off(out)((a + b) / 2), .95, [.045, .046, .05]); }
      d = e;
    }
  };
  // the house that shuts off the far end of a side street
  const shut = (d, dir, h = 7.4) => { const y = L(d) - .5, w = H(d) + .5, t = .4 * dir; wall.box(Math.min(d, d + t), y, -w, Math.max(d, d + t), y + h, w, tone(.98, .6, .4)); const g = d - dir * .03; paint.quad([g, y + .5, -.6], [g, y + .5, .6], [g, y + 2.8, .6], [g, y + 2.8, -.6], [[0, 0], [1.2, 0], [1.2, 2.3], [0, 2.3]], [...DOOR, .5]); for (const x of [-1.5, .9]) paint.quad([g, y + 4.4, x], [g, y + 4.4, x + .7], [g, y + 5.6, x + .7], [g, y + 5.6, x], [[0, 0], [.7, 0], [.7, 1.2], [0, 1.2]], [...DARK, .5]); };

  // a small roof over a shop door, on two brackets
  function awn(a, b, y, s, o, deep, col) { paint.quad([a, y, o], [b, y, o], [b, y - deep * .42, o - s * deep], [a, y - deep * .42, o - s * deep], [[0, a], [0, b], [deep, b], [deep, a]], [...col, .8]); paint.quad([a, y - deep * .42, o - s * deep], [b, y - deep * .42, o - s * deep], [b, y - deep * .42 - .12, o - s * deep], [a, y - deep * .42 - .12, o - s * deep], [[a, 0], [b, 0], [b, .1], [a, .1]], [...col.map(x => x * .7), .7]); }

  // ---- small things that the streets have ----
  const drum = (d, off, h, rad) => { const n = 18, y = L(d) - .1; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832, p = (t, k) => [d + Math.cos(t) * rad * k, 0, off + Math.sin(t) * rad * k], q = (P, Y) => [P[0], Y, P[2]], A = p(a, 1), B = p(b, 1), A2 = p(a, .9), B2 = p(b, .9); floor.quad(q(B, y), q(A, y), q(A2, y + h), q(B2, y + h), [[j * .16 + .16, 0], [j * .16, 0], [j * .16, h], [j * .16 + .16, h]], tone(1.15, .7)); floor.quad(q(A2, y + h), q(B2, y + h), [d, y + h, off], [d, y + h, off], [[0, 0], [.1, 0], [.1, .1], [0, .1]], tone(1.2, .9)); } };
  // the round plates that mark the stops, with their numbers
  const plate = (num, want, s, up = 2.35, fixed = false) => { const cost = d => busy.reduce((t, q) => t + (q.on === on && q.s === s && d > q.a && d < q.b ? q.cost : 0), Math.abs(d - want)); let d = want; if (!fixed) for (let x = -4; x <= 4; x += .1) if (cost(want + x) < cost(d) - .001) d = want + x; keep(s, d - .4, d + .4, 100);
    // round, and set at a slight angle, so that its face looks a little toward the one who comes
    const R = .33, n = 28, y = L(d) + up, C = Math.cos(.3), Q = Math.sin(.3), o = s * (H(d) - .08 - R * Q), at = (x, yy, out = 0) => [d + x * C - out * Q, y + yy, o - s * (x * Q + out * C)], back = (x, yy) => [d + x * C, y + yy, s * (H(d) + .05)], uv = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832, p = [Math.cos(a) * R, Math.sin(a) * R], q = [Math.cos(b) * R, Math.sin(b) * R]; paint.quad(at(0, 0), at(...p), at(...q), at(0, 0), uv, [.035, .032, .03, .9]); paint.quad(at(...p), at(...q), back(...q), back(...p), uv, [.20, .165, .12, .6]); }
    const G2 = [.72, .55, .30, 1.2], bar = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l * w, ny = (x1 - x0) / l * w, q = (x, yy) => at(-s * x * wide, yy * 1.7, .012); paint.quad(q(x0 - nx, y0 - ny), q(x1 - nx, y1 - ny), q(x1 + nx, y1 + ny), q(x0 + nx, y0 + ny), [[.02, .02], [.02, .02], [.02, .02], [.02, .02]], G2); };
    const wd = { I: .055, V: .13, X: .13 }, full = [...num].reduce((a, c) => a + wd[c], 0), wide = Math.min(1.7, .46 / full); let x = -full / 2; for (const c of num) { const w = wd[c], m = x + w / 2; if (c === 'I') bar(m, -.11, m, .11, .013); if (c === 'V') { bar(m - .048, .11, m, -.11, .013); bar(m + .048, .11, m, -.11, .013); } if (c === 'X') { bar(m - .048, .11, m + .048, -.11, .013); bar(m + .048, .11, m - .048, -.11, .013); } x += w; } };

  // a piece of wall w long, near d, with nothing on it
  const clear = (want, s, w) => {  let b = want, m = 1e9; for (let x = -5; x <= 5; x += .1) { const a = want + x, c = Math.abs(x) + busy.reduce((t, q) => t + (q.on === on && q.s === s && a + w > q.a && a < q.b ? q.cost : 0), 0); if (c < m) { m = c; b = a; } } keep(s, b - .3, b + w + .3, 100); return b; };

  // ---- where the streets meet: for each wall, how far along it the corner stands ----
  const w1 = half(57), w2 = half(80), w3 = half(103), w4 = half(142), w5 = half(150), m = half(215), e = half(240), n1 = half(260), n2_ = half(275), S = [-1, 1], E = .25, F = .21;
  const cut = (p, a, q, b) => S.map(s => meet(p, s * a, q, b)), nearA = cut(pilate, w1, valley, -w2), nearC = cut(stepped, w3, valley, w2), mk0 = cut(stepped, w4, market, -m), mk1 = cut(stepped, w5, market, m);
  const gap = l => l.map(q => q[1]).sort((a, b) => a - b), aA = gap(nearA), aC = gap(nearC), a0 = gap(mk0), a1 = gap(mk1);

  // from the gate, past the great arch, down into the valley
  strip(36.6, 36.6, ...cut(pilate, w1 + E, valley, -w2 - F).map(q => q[0])); houses(-1, 37.2, nearA[0][0], { h: SUN, last: 4.4 }); houses(1, 37.2, nearA[1][0], { last: CORNER });
  // the great arch after the second stop
  span(47.4, 49.6, 3.2, 2.35, 7.6, { k: .94 }); wall.box(47.2, L(48) + 7.6, -2.7, 49.8, L(48) + 7.9, 2.7, tone(1, 1)); for (const x of [-1.1, .5]) paint.box(47.36, L(48) + 6.05, x, 47.42, L(48) + 7.1, x + .6, [...DARK, 1]);
  for (const s of S) wall.box(47.4, L(48) + 4, s < 0 ? -2.6 : 2.4, 49.6, L(48) + 7.6, s < 0 ? -2.4 : 2.6, tone(.94, .8)); plate('II', 45.6, 1);

  // the valley street runs across: right to the Damascus Gate, left with the road
  const gate = side(valley, 88.4, 97, 27), nearG = cut(gate, 1.9, valley, -w2), aG = gap(nearG), y2 = [71.2, 77.4];
  use(valley, 63, 95); strip(38, 38, 121, 121);
  houses(1, 39, aC[0], { last: CORNER }); houses(1, aC[1], 121, { first: CORNER }); shut(39, -1); shut(121, 1);
  houses(-1, 39, aA[0], { last: CORNER }); houses(-1, aA[1], y2[0], { first: 4.4, last: 5.4 }); houses(-1, y2[1], aG[0], { first: 3, last: 5.2, holes: [[82.6, 84.4, .1, 2.75, 1, 1.5, [.06, .035, .02]]] }); houses(-1, aG[1], 121, { first: 5.2 });
  for (const [a, b, sp, up, top] of [[65.4, 66.6, 3.7, 1.6, 6.3], [79.0, 80.1, 3.9, 1.5, 6.1]]) span(a, b, sp, up, top, { k: r.in(.88, 1.05) });
  plate('III', 69.6, -1); plate('IV', 81.6, -1, 2.5);
  // a small yard by the third stop, open to the street: the sun comes in over it, and the chapel stands behind
  { const [a, b] = y2, y = L(74), o = -w2, back = o - 8.2; floor.quad([a, y, o - E], [b, y, o - E], [b, y, back], [a, y, back], [[a, 0], [b, 0], [b, 8], [a, 8]], tone(1, .9)); for (const [d, k] of [[a - .35, 0], [b, 1]]) wall.box(d, y - .4, back - .3, d + .35, y + (k ? 2.2 : 5), o + .02, tone(1, .7, .3));
    wall.box(b, y - .4, o - .8, b + .3, y + 4.8, o + .02, tone(1, .7, .3)); wall.box(a - .3, y - .4, back - .5, b + .3, y + 4.3, back, tone(1.02, .8, .4)); wall.box(a - .4, y + 4.3, back - .6, b + .4, y + 4.55, back + .16, tone(1.08, 1, .4)); { const g = back + .02, c = (a + b) / 2; paint.quad([c - .7, y, g], [c + .7, y, g], [c + .7, y + 2.4, g], [c - .7, y + 2.4, g], [[0, 0], [1.4, 0], [1.4, 2.4], [0, 2.4]], [...WOOD, .6]); for (let j = 0; j < 9; j++) { const p = t => [c - Math.cos(t / 9 * Math.PI) * .7, y + 2.4 + Math.sin(t / 9 * Math.PI) * .7]; const [x0, y0] = p(j), [x1, y1] = p(j + 1); paint.quad([x0, y + 2.4, g], [x1, y + 2.4, g], [x1, y1, g], [x0, y0, g], [[0, 0], [0, 0], [0, 0], [0, 0]], [...WOOD, .6]); } } dome(wall, paint, 74.3, y + 4.4, back - 2.4, 1.7, .9); }
  // and the side street on the left, further down, that the sun looks along
  use(gate, 90, 90, () => 90); H = () => 1.9; strip(...cut(gate, 1.9 + E, valley, -w2 - F).map(q => q[0]), 27, 27); houses(-1, nearG[0][0], 27, { first: 5.2, h: [4.2, 5.6] }); houses(1, nearG[1][0], 27, { first: 5.2, h: [4.2, 5.6] }); shut(27, 1, 5.4);

  // the fifth stop is at the corner: right, and up the steps
  use(stepped, 102, 142); strip(...cut(stepped, w3 + E, valley, w2 + F).map(q => q[0]), STEPS[0].from, STEPS[0].from); steps(STEPS[0]); strip(STEPS[0].to, STEPS[0].to, ...cut(stepped, w4 + E, market, -m - F).map(q => q[0]), .5);
  houses(-1, nearC[0][0], mk0[0][0], { h: SUN, first: CORNER, last: 5 }); houses(1, nearC[1][0], mk0[1][0], { first: CORNER, last: 5 });
  for (const [a, b, sp, up, top] of [[111.2, 112.1, 3.7, 1.5, 5.9], [114.2, 115, 3.9, 1.5, 6.1], [122.4, 123.3, 3.8, 1.5, 6], [137.6, 140.6, 2.9, 1.5, 5.4]]) span(a, b, sp, up, top, { k: r.in(.88, 1.05) });
  // a wooden oriel window, as in the photographs, on the right between the fifth and the sixth stop
  { const d = 116.4, o = H(d), y = L(d); paint.box(d, y + 4.0, o - .85, d + 1.7, y + 6.1, o + .2, [...ROSE, .8]); for (let i = 0; i < 4; i++) paint.box(d + .12 * i, y + 3.75 - i * .22, o - .85 + (i + 1) * .19, d + 1.7 - .12 * i, y + 4 - i * .22, o + .2, [...ROSE.map(x => x * .85), .5]); for (let i = 0; i < 3; i++) paint.box(d + .12 + i * .53, y + 4.55, o - .90, d + .5 + i * .53, y + 5.75, o - .84, [...DARK, .8]); }
  plate('V', 103.4, -1); plate('VI', 122, -1);
  // the sixth: a brown door with bands and studs, and a piece of an old column built into the wall beside it
  { const q = busy.filter(q => q.on === on && q.s < 0 && q.cost > 50 && q.b - q.a > 1.7 && q.b - q.a < 2.1).sort((a, b) => Math.abs(a.a - 117) - Math.abs(b.a - 117))[0], d = q.a + .38, w = q.b - q.a - .76, o = -H(d) + .10, y = L(d + w), i = [.17, .15, .13, .8]; paint.box(d, y - .3, o - .3, d + w, y + 2.2, o + .05, [.19, .095, .042, .8]); wall.box(d - .16, y + 2.2, o - .3, d + w + .16, y + 2.6, o + .1, tone(1.1, .8)); for (const x of [-.16, w]) wall.box(d + x, y - .4, o - .3, d + x + .16, y + 2.2, o + .08, tone(1.06, .7));
    for (let k = 0; k < 6; k++) { const h = y + .2 + k * .36; paint.box(d + .03, h, o + .04, d + w - .03, h + .07, o + .06, i); for (let j = 0; j < 7; j++) paint.box(d + .08 + j * w / 7.2, h + .01, o + .06, d + .13 + j * w / 7.2, h + .06, o + .085, i); } drum(d + w + .5, o + .02, 1.3, .2); }
  // straight over the market street is the narrower one, with the eighth stop
  use(stepped, 148, 174); strip(...cut(stepped, w5 + E, market, m + F).map(q => q[0]), 174, 174); houses(-1, mk1[0][0], 174, { first: 5, h: SUN }); houses(1, mk1[1][0], 174, { first: 5, h: [5.6, 7.6] }); shut(174, 1); plate('VIII', 158.4, -1, 2.6); { const d = clear(159.8, -1, .6) + .02, o = -H(d) + .09, y = L(d) + 1.2; wall.box(d, y, o - .1, d + .56, y + .56, o + .05, tone(1.2, .9)); for (const [a, b, u, v] of [[.255, .09, .305, .47], [.14, .30, .42, .35]]) paint.box(d + a, y + b, o + .04, d + u, y + v, o + .056, [.10, .075, .05, .5]); }   // the carved stone at the eighth span(165.6, 166.8, 3.4, 1.7, 6.2);

  // ================================================ the second stretch ================================================
  // the market street, under its roof of sheets and boards with gaps that let the light in
  const nearE = cut(steps28, e, market, m), aE = gap(nearE);
  legs('second'); use(market, 203, 229); strip(180, 180, 252, 252, .5); shut(180, -1, 5); shut(252, 1, 5);
  houses(-1, 180, a0[0], { h: [4.4, 5.2], shops: true, last: 5 }); houses(-1, a0[1], 252, { h: [4.4, 5.2], shops: true, first: 5 }); houses(1, 180, a1[0], { h: [4.4, 5.2], shops: true, last: 5, holes: [[a1[0] - 2.1, a1[0] - .6, .04, 2.75, .5, 1.7, DARK]] }); houses(1, a1[1], aE[0], { h: [4.4, 5.2], shops: true, first: 5, last: 5 }); houses(1, aE[1], 252, { h: [4.4, 5.2], shops: true, first: 5 });
  // the seventh stop is across the market, facing you: a chapel, with a pillar of the old Roman street standing in it
  drum(a1[0] - 1.25, H(198) + .78, 2.5, .34); plate('VII', a1[0] - 1.35, 1, 3.3, true);
  for (const [from, to] of [[180.3, 195.6], [205.4, 251.6]]) for (let d = from; d < to;) { const e = Math.min(to, d + r.in(1.1, 2.5)), y = L(d) + 3.75, w = H(d), sag = r.in(.1, .4), col = r.of([[.30, .235, .15], [.20, .15, .10], [.14, .06, .045], [.24, .21, .17], [.10, .115, .12]]), n = 6; for (let j = 0; j < n; j++) { const a = -w + j / n * 2 * w, b = -w + (j + 1) / n * 2 * w, f = t => y + .75 - sag * (1 - (t / w) ** 2) + .1 * Math.sin(d * 3 + t); paint.quad([d, f(a), a], [e, f(a) + .06, a], [e, f(b) + .06, b], [d, f(b), b], [[d, a], [e, a], [e, b], [d, b]], [...col, .55]); } d = e + (r() < .6 ? r.in(.12, .5) : 0); }
  // what the shops put out: sacks of spice, baskets, brass
  const goods = [], spice = [[.52, .23, .035], [.42, .07, .025], [.30, .17, .06], [.55, .36, .07], [.20, .13, .06]], lay = (from, to, w) => { for (const s of S) for (let d = from; d < to; d += r.in(1.0, 1.9)) { const R = r.in(.24, .36), h = r.in(.42, .72), col = r.of(spice); if (r() < .8 && !(s > 0 && d > aE[0] - .8 && d < aE[1] + .8)) goods.push([frame(market)(d, L(d), s * (w - .10 - R)), R, h, col]); } }; lay(205, 244, m); lay(183, 193, m);

  // right, up the twenty-eight wide steps
  const outE = meet(steps28, e, lane, n1), inE = meet(steps28, -e, lane, -n1), outL = meet(lane, -n1, coptic, -n2_), inL = meet(lane, n1, coptic, n2_);
  use(steps28, 235, 253); strip(...cut(steps28, e + E, market, m + F).map(q => q[0]), STEPS[1].from, STEPS[1].from); steps(STEPS[1]); strip(STEPS[1].to, STEPS[1].to, ...cut(steps28, e + E, lane, -n1 - F).map(q => q[0]));
  houses(-1, nearE[0][0], inE[0], { h: SUN, first: 5, last: 4.6, climb: .9 }); houses(1, nearE[1][0], outE[0], { h: [5.6, 7.4], first: 5, last: 5, climb: .9 });
  // left at the top, and along the winding lane: a high house on the right, a low wall on the left, and the church's dome beyond
  use(lane, 258, 264); strip(256 - e - .5, 256 - e - .5, ...cut(lane, n1 + E, coptic, n2_ + F).map(q => q[0])); houses(-1, inE[1], outL[0], { first: 4.6, last: 4.6 }); houses(1, outE[1], inL[0], { first: 5, last: 6.4 });
  use(lane, 258, 264); { const y = L(256) - .02; floor.quad([253, y, -2.6], [253, y, 2.2], [268, y, 2.2], [268, y, -2.6], [[-2.6, 253], [2.2, 253], [2.2, 268], [-2.6, 268]], tone(1, .6)); }
  use(coptic, 268, 290); strip(266 - n1 - .5, 266 - n1 - .5, 284.4, 284.4); houses(-1, outL[1], 284, { h: [2.5, 2.9], first: 2.7, blank: true }); houses(1, inL[1], 284, { h: [6.4, 8.4], first: 6.4 });
  { const o = -H(279) + .42, y = L(279.6), k = [.16, .045, .03, .8]; drum(279.6, o, 2.1, .3); paint.box(279.27, y + 1.2, o - .025, 279.32, y + 1.6, o + .025, k); paint.box(279.27, y + 1.42, o - .115, 279.32, y + 1.475, o + .115, k);   // the pillar of the ninth, with its cross
    const g = -H(282) + .03; paint.box(281.2, y, g - .1, 282.3, y + 2.1, g + .03, [.045, .13, .075, .8]); wall.box(281.05, y + 2.1, g - .1, 282.45, y + 2.3, g + .08, tone(1.08, .9)); for (const x of [281.05, 282.3]) wall.box(x, y, g - .1, x + .15, y + 2.1, g + .08, tone(1.05, .8)); } plate('IX', 277.6, 1, 2.5);
  { const y = L(284), w = n2_; span(283.4, 284.6, 2.1, .95, 4.3, { l: -1.0, r: 1.0 }); for (const s of S) wall.box(283.4, y - .4, s < 0 ? -w - .4 : 1, 284.6, y + 4.3, s < 0 ? -1 : w + .4, tone(1.02, .7, .4)); wall.box(283.3, y + 4.3, -w - .5, 284.8, y + 4.55, w + .5, tone(1.08, 1, .4)); wall.box(290, y - .5, -2, 290.3, y + 4, 2, tone(.7, .1)); for (const s of S) wall.box(284.6, y - .5, s < 0 ? -1.3 : 1, 290, y + 4, s < 0 ? -1 : 1.3, tone(.7, .1)); wall.box(284.6, y + 3.05, -1.3, 290, y + 3.3, 1.3, tone(.7, .1)); strip(284.4, 284.4, 290, 290, .1, 1.1);
    paint.box(283.32, y + 4.55, -.05, 283.42, y + 5.6, .05, [.03, .028, .025, .8]); paint.box(283.32, y + 5.1, -.3, 283.42, y + 5.2, .3, [.03, .028, .025, .8]); dome(wall, paint, 306, y + 3.2, -4.5, 6.4, 4.6, true); }

  // ================================================ the last stretch ================================================
  // Souq al-Dabbagha, the tanners' street; and at its end a small archway, with the court behind it
  legs('last'); use(tanners, 350, 374); strip(348, 348, 373.8, 373.8); houses(-1, 348, 372.4, { h: SUN, shops: true, last: 5.6 }); houses(1, 348, 372.4, { h: TALL, shops: true, last: CORNER }); shut(348, -1);
  { const y = L(373), g = 372.1, e = 373.7; span(g, e, 1.95, .85, 6.4, { l: -1.2, r: 1.2, k: 1.03 }); for (const s of S) wall.box(g, y - .4, s < 0 ? -3.4 : 1.2, e, y + 6.4, s < 0 ? -1.2 : 3.4, tone(1.02, .7, .4)); wall.box(g - .1, y + 6.4, -3.4, e + .1, y + 6.65, 3.4, tone(1.08, 1, .4)); wall.box(g - .06, y + 2.98, -1.45, g + .02, y + 3.16, 1.45, tone(1.12, .9, .4));
    paint.box(e, y + .04, 1.22, e + 1.1, y + 2.3, 1.28, [.10, .17, .17, .7]); }
  church({ wall, floor, paint, y: smooth(387), face, r });

  const group = new THREE.Group(), parts = {}, gone = { value: 0 };
  for (const k in made) { const g = parts[k] = new THREE.Group(), thin = k === 'last' ? { gone } : null, add = (b, m, cast = true) => { const q = b.geometry(), o = new THREE.Mesh(q, m); o.frustumCulled = false; g.add(o); if (cast) shade(q, k, thin ? { gone } : undefined); return o; }; add(made[k].wall, stone(maps.wall, 1, {}, thin)); add(made[k].floor, stone(maps.pave, .9, {}, thin), !!thin); add(made[k].paint, plain(thin)); group.add(g); }
  scene.add(group);
  return { group, parts, goods, gone };
}
