// The end of the street: the front court of the Church of the Holy Sepulchre, drawn after photographs of it, old and new.
// The doors, the windows over them and the bell tower are the Crusaders' work, of the twelfth century.
const LEAD = [.150, .160, .172], GOLD = [.62, .40, .09], GLASS = [.020, .022, .026], IRON = [.03, .032, .034], TILE = [.26, .085, .045], WOOD = [.13, .062, .034], DARK = [.010, .009, .009];
const flat = [[.02, .02], [.02, .02], [.02, .02], [.02, .02]];

/** A drum with windows, and a leaden dome on it. (a, c) is its middle on the ground, in the builder's own two level directions. */
export function dome(wall, paint, a, y, c, R, tall, cross = false) {
  const n = R > 3 ? 40 : 20, p = (t, r) => [a + Math.cos(t) * r, c + Math.sin(t) * r], q = (t, r, h) => { const [x, z] = p(t, r); return [x, h, z]; }, T = i => i / n * 6.2832;
  for (let i = 0; i < n; i++) {
    const s = T(i), e = T(i + 1), u = R * 6.2832 / n; wall.quad(q(s, R, y), q(e, R, y), q(e, R, y + tall), q(s, R, y + tall), [[i * u, 0], [i * u + u, 0], [i * u + u, tall], [i * u, tall]], [1.06, 1, .9, .9]);
    for (const [r0, h0, r1, h1] of [[R + .02, y + tall - .3, R + .22, y + tall - .12], [R + .22, y + tall - .12, R + .22, y + tall + .06], [R + .22, y + tall + .06, R * .93, y + tall + .1]]) wall.quad(q(s, r0, h0), q(e, r0, h0), q(e, r1, h1), q(s, r1, h1), [[i * u, 0], [i * u + u, 0], [i * u + u, .2], [i * u, .2]], [1.1, 1.03, .93, .9]);
    const m = R > 3 ? 7 : 4; for (let j = 0; j < m; j++) { const f = k => [Math.cos(k / m * 1.5708) * R * .95, y + tall + Math.sin(k / m * 1.5708) * R * .92], [r0, h0] = f(j), [r1, h1] = f(j + 1), k = i % 2 ? 1 : .86; paint.quad(q(s, r0, h0), q(e, r0, h0), q(e, r1, h1), q(s, r1, h1), flat, [LEAD[0] * k, LEAD[1] * k, LEAD[2] * k, .9]); }
  }
  // windows, round at the top, with a grille
  const w = R > 3 ? 12 : 6, half = R > 3 ? .62 : .26, lo = y + tall * .22, hi = y + tall * .62; for (let i = 0; i < w; i++) { const t = (i + .5) / w * 6.2832, r = R + .03, g = x => q(t + x / R, r, 0), at = (x, h) => { const v = g(x); return [v[0], h, v[2]]; }; paint.quad(at(-half, lo), at(half, lo), at(half, hi), at(-half, hi), flat, [...GLASS, .8]); for (let j = 0; j < 8; j++) { const f = k => at(-Math.cos(k / 8 * Math.PI) * half, hi + Math.sin(k / 8 * Math.PI) * half); paint.quad(at(0, hi), f(j), f(j + 1), at(0, hi), flat, [...GLASS, .8]); } }
  if (cross) { const h = y + tall + R * .92; for (const [x, z, k, v] of [[.09, .09, h - .1, h + 2.1], [.09, .75, h + 1.25, h + 1.43], [.75, .09, h + 1.25, h + 1.43]]) paint.box(a - x, k, c - z, a + x, v, c + z, [...GOLD, 1]); }
}

export function church({ wall, floor, paint, y, face, r }) {
  const Z = -204, abs = (x, h, z) => [x, h + y, z + Z]; for (const m of [wall, floor, paint]) m.place = abs;
  const honey = [1.03, .90, .70], pale = [1.08, 1.02, .92], old = [.98, .92, .83], tint = (c, k = 1, a = .8) => [...c.map(x => x * k), a];
  // a face of wall that looks south (z = its place) with openings: [from, to, bottom, top, arched, how deep, fill]
  const S = (x0, x1, y0, h, z, holes, c, k) => face(x0, x1, () => z, -1, y0, h, holes, 1, 0, tint(c, k)), side = (z0, z1, y0, h, x, out, holes, c) => { for (const m of [wall, paint]) m.place = (a, b, o) => abs(o, b, a); face(z0, z1, () => x, out, y0, h, holes, 1, 0, tint(c)); for (const m of [wall, paint]) m.place = abs; };
  const ring = (c, at, r0, r1, z0, z1, col, n = 22, rib = 0) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI, p = (t, R, z) => [c - Math.cos(t) * R, at + Math.sin(t) * R, z], T = tint(col, 1 - (i % 2) * rib, .8), D = tint(col, .85, .45), f = z1 - (i % 2) * rib * .25, uv = [[i * .3, 0], [i * .3 + .3, 0], [i * .3 + .3, r1 - r0], [i * .3, r1 - r0]]; wall.quad(p(a, r0, f), p(b, r0, f), p(b, r1, f), p(a, r1, f), uv, T); wall.quad(p(a, r0, z0), p(b, r0, z0), p(b, r0, f), p(a, r0, f), uv, D); wall.quad(p(a, r1, f), p(b, r1, f), p(b, r1, z0), p(a, r1, z0), uv, T); } };
  const post = (x, z, h0, h1, R, col) => { const n = 9; for (let j = 0; j < n; j++) { const a = j / n * 6.2832, b = (j + 1) / n * 6.2832; wall.quad([x + Math.cos(b) * R, h0, z + Math.sin(b) * R], [x + Math.cos(a) * R, h0, z + Math.sin(a) * R], [x + Math.cos(a) * R, h1, z + Math.sin(a) * R], [x + Math.cos(b) * R, h1, z + Math.sin(b) * R], [[j * .1, 0], [j * .1 + .1, 0], [j * .1 + .1, h1 - h0], [j * .1, h1 - h0]], col); } wall.box(x - R * 1.7, h1, z - R * 1.7, x + R * 1.7, h1 + .34, z + R * 1.7, tint(pale, .95)); wall.box(x - R * 1.5, h0 - .02, z - R * 1.5, x + R * 1.5, h0 + .16, z + R * 1.5, tint(pale, .9)); };
  const ledge = (x0, x1, h, z, out, col = honey) => { wall.box(x0, h, z - .1, x1, h + .26, z + out, tint(col, 1.05, 1)); wall.box(x0, h - .14, z - .1, x1, h, z + out * .6, tint(col, .92, .7)); for (let x = x0 + .2; x < x1 - .2; x += .55) wall.box(x, h - .34, z - .1, x + .22, h - .14, z + out * .7, tint(col, .96, .6)); };
  const grille = (c, w, lo, hi, z) => { const t = .025; for (let x = c - w; x <= c + w + .01; x += w / 2) paint.box(x - t, lo, z, x + t, hi - .12 * Math.abs(x - c), z + .03, [...IRON, .8]); for (let h = lo + .35; h < hi - .2; h += .4) paint.box(c - w, h - t, z, c + w, h + t, z + .03, [...IRON, .8]); };

  // ---- the front with its two doors: x is to the right, z toward you ----
  const L = -9.6, R = 1.6, D = [-6.0, -1.7];
  S(L, R, 0, 16, 0, D.flatMap(c => [[c - 1.98, c + 1.98, 0, 6.35, 1, 1.25, null], [c - 1.55, c + 1.55, 9.35, 13.75, 1, .7, null]]), honey);
  D.forEach((c, i) => {
    // the door, deep in its arches
    for (const [r0, r1, z] of [[1.98, 2.32, .20], [1.66, 1.98, -.30], [1.36, 1.66, -.66]]) ring(c, 4.37, r0, r1, -1.25, z, honey, 26, z > 0 ? .16 : .05);
    for (const s of [-1, 1]) { for (const [a, b, z] of [[1.66, 1.98, -.42], [1.36, 1.66, -.78]]) wall.box(Math.min(c + s * a, c + s * b), 0, -1.25, Math.max(c + s * a, c + s * b), 4.37, z, tint(honey, .96, .55)); for (const [x, z] of [[1.86, -.22], [1.56, -.56], [2.14, .10]]) post(c + s * x, z, 0, 4.0, .105, [.92, .92, .92, .75]); }
    wall.quad([c - 1.4, 3.9, -1.2], [c + 1.4, 3.9, -1.2], [c + 1.4, 5.9, -1.2], [c - 1.4, 5.9, -1.2], [[0, 0], [2.8, 0], [2.8, 2], [0, 2]], tint(honey, .84, .5)); wall.box(c - 1.38, 3.78, -1.25, c + 1.38, 4.37, -1.05, tint(pale, .95, .6));
    if (i) wall.quad([c - 1.4, 0, -1.12], [c + 1.4, 0, -1.12], [c + 1.4, 3.8, -1.12], [c - 1.4, 3.8, -1.12], [[0, 0], [2.8, 0], [2.8, 3.8], [0, 3.8]], tint(old, .95, .5));
    else { paint.quad([c - 1.4, 0, -1.2], [c + 1.4, 0, -1.2], [c + 1.4, 3.8, -1.2], [c - 1.4, 3.8, -1.2], flat, [...DARK, .1]); paint.box(c - 1.36, .02, -1.18, c - .62, 3.74, -1.06, [...WOOD, .6]); paint.box(c + 1.22, .02, -1.2, c + 1.36, 3.74, -.72, [...WOOD, .5]); }
    // the window over it
    for (const [r0, r1, z] of [[1.55, 1.92, .18], [1.2, 1.55, -.28]]) ring(c, 12.2, r0, r1, -.7, z, honey, 24, z > 0 ? .16 : .05);
    for (const s of [-1, 1]) { wall.box(Math.min(c + s * 1.2, c + s * 1.55), 9.35, -.7, Math.max(c + s * 1.2, c + s * 1.55), 12.2, -.28, tint(honey, .95, .6)); post(c + s * 1.38, -.12, 9.4, 11.86, .09, [.92, .92, .92, .8]); }
    wall.quad([c - 1.25, 9.35, -.62], [c + 1.25, 9.35, -.62], [c + 1.25, 13.6, -.62], [c - 1.25, 13.6, -.62], [[0, 0], [2.5, 0], [2.5, 4.2], [0, 4.2]], tint(honey, .9, .6)); paint.quad([c - .72, 9.9, -.58], [c + .72, 9.9, -.58], [c + .72, 12.1, -.58], [c - .72, 12.1, -.58], flat, [...GLASS, .5]); for (let j = 0; j < 10; j++) { const f = k => [c - Math.cos(k / 10 * Math.PI) * .72, 12.1 + Math.sin(k / 10 * Math.PI) * .72, -.58]; paint.quad([c, 12.1, -.58], f(j), f(j + 1), [c, 12.1, -.58], flat, [...GLASS, .5]); } grille(c, .72, 9.9, 12.8, -.56);
  });
  ledge(L, R, 8.2, 0, .5); ledge(L, R, 16, 0, .55); for (const [a, b] of [[L, D[0] - 1.92], [D[0] + 1.92, D[1] - 1.92], [D[1] + 1.92, R]]) if (b - a > .1) wall.box(a, 12.02, 0, b, 12.28, .16, tint(honey, 1.02));
  // the small ladder that nobody may move
  for (const x of [-2.42, -2.02]) paint.box(x - .03, 8.46, .12, x + .03, 10.5, .19, [.17, .10, .05, .8]); for (let h = 8.7; h < 10.4; h += .32) paint.box(-2.42, h, .13, -2.02, h + .05, .18, [.17, .10, .05, .8]);
  for (let x = L; x < R; x += .5) paint.box(x, 16.26, .1, x + .025, 17.2, .125, [...IRON, 1]); paint.box(L, 17.18, .1, R, 17.22, .13, [...IRON, 1]);
  for (const b of [[-.06, 16.3, .06, 18.5], [-.5, 17.62, .5, 17.76]]) paint.box(-3.85 + b[0], b[1], -.4, -3.85 + b[2], b[3], -.28, [...GOLD, 1]);

  // ---- to the right of it, set back, a great window; and before that the little domed chapel, with its stair ----
  S(R, 9.4, 0, 14.4, -1, [[4.2, 6.8, 9.2, 13.2, 1, .5, GLASS]], honey, .97); wall.quad([R, 0, 0], [R, 0, -1], [R, 16, -1], [R, 16, 0], [[0, 0], [1, 0], [1, 16], [0, 16]], tint(honey, .8, .6)); ring(5.5, 11.9, 1.3, 1.65, -1, -.8, honey, 22, .14); grille(5.5, 1.3, 9.2, 13.1, -1.45); ledge(R, 9.4, 14.4, -1, .5);
  const [a, b, f] = [3.0, 7.3, 3.2]; S(a, b, 0, 4.2, f, [[4.3, 6.0, 0, 2.9, 1, .4, DARK]], old, .97); side(-1, f, 0, 4.2, a, 1, [], old); side(-1, f, 0, 8.2, b, -1, [], old);
  S(a, b, 4.2, 4.2, f, [[3.9, 6.4, 4.95, 7.75, 1, .45, GLASS]], old, 1.02); side(-1, f, 4.2, 4.2, a, 1, [[-.1, 2.1, 4.4, 7.4, 1, .45, GLASS]], old); ring(5.15, 6.5, 1.25, 1.62, f, f + .14, old, 20, .16); grille(5.15, 1.25, 4.95, 7.7, f - .42); for (const x of [3.72, 6.58]) post(x, f + .10, 4.5, 6.2, .1, [.95, .95, .95, .8]);
  ledge(a - .2, b + .2, 4.3, f, .32, old); ledge(a - .2, b + .2, 8.3, f, .36, old); wall.box(a - .3, 8.3, -1, b + .3, 8.56, f + .1, tint(old, 1.05, 1)); wall.box(a - .25, 4.3, -1, a + .05, 4.56, f, tint(old, 1.05, 1)); dome(wall, paint, 5.15, 8.5, 1.1, 1.5, .9);
  for (let k = 0; k < 17; k++) { const h = (k + 1) * 4.2 / 17, z = 5.4 - k * .3; floor.box(1.85, 0, z - .32, a, h, z, tint(pale, 1.02 - .02 * (k % 2), .8)); } wall.box(1.55, 0, .3, 1.85, 1.0, 5.5, tint(old, 1, .8)); for (let k = 0; k < 6; k++) wall.box(1.55, 1.0, .3, 1.85, 1.0 + (6 - k) * .72, .3 + (k + 1) * .85, tint(old, 1, .8));

  // ---- to the left the bell tower, that has lost its top ----
  const t0 = -16.6, t1 = L, tz = 3.4, TH = 20.4; S(t0, t1, 0, TH, tz, [[-15.4, -13.8, 16.2, 19.4, 1, .6, DARK], [-12.4, -10.8, 16.2, 19.4, 1, .6, DARK], [-14.6, -11.6, 9.8, 14, 1, .3, null]], pale); wall.quad([-14.8, 9.6, tz - .3], [-11.4, 9.6, tz - .3], [-11.4, 14.1, tz - .3], [-14.8, 14.1, tz - .3], [[0, 0], [3.4, 0], [3.4, 4.5], [0, 4.5]], tint(pale, .9, .6)); side(-3, tz, 0, TH, t1, -1, [[-.6, .9, 16.2, 19.4, 1, .6, DARK], [1.4, 2.7, 16.2, 19.4, 1, .6, DARK], [1.0, 2.1, 6.2, 8.2, 1, .4, GLASS]], pale);
  for (const h of [15.4, 8.8]) { wall.box(t0, h, tz - .1, t1 + .12, h + .22, tz + .12, tint(pale, 1.05)); wall.box(t1 - .1, h, -3, t1 + .12, h + .22, tz + .12, tint(pale, 1.05)); } const e = .55, m = [(t0 + t1) / 2, TH + 1.9, (tz - 3) / 2], q = [[t0 - e, TH, tz + e], [t1 + e, TH, tz + e], [t1 + e, TH, -3 - e], [t0 - e, TH, -3 - e]]; for (let i = 0; i < 4; i++) paint.quad(q[i], q[(i + 1) % 4], m, m, flat, [...TILE, .9]); paint.quad(q[0], q[1], q[2], q[3], flat, [.05, .025, .015, .3]);

  // ---- the court: chapels along the left, a monastery on the right, and the wall that you came in by ----
  const W = -10.6, X = 9.4, B = 23; side(tz, B, 0, 7.6, W, -1, [[6.2, 7.2, 3.6, 5.4, 1, .35, GLASS], [10.4, 12.2, 4, 6.2, 1, .4, GLASS], [15.0, 16.1, 0, 2.6, 1, .5, WOOD], [18.2, 19.2, 3.4, 5.2, 1, .35, GLASS]], old); wall.box(W - .8, 7.6, tz, W + .1, 7.9, B, tint(old, 1.05, 1));
  for (const [z, h, w] of [[4.6, 6.0, 2.1], [12.9, 5.6, 1.6]]) { const p = [[W, z - w], [W + 1.0, z - w * .5], [W + 1.0, z + w * .5], [W, z + w]]; for (let i = 0; i < 3; i++) { const [u, v] = [p[i], p[i + 1]], l = Math.hypot(v[0] - u[0], v[1] - u[1]); wall.quad([u[0], 0, u[1]], [v[0], 0, v[1]], [v[0], h, v[1]], [u[0], h, u[1]], [[i * 2, 0], [i * 2 + l, 0], [i * 2 + l, h], [i * 2, h]], tint(old, 1.02, .8)); } wall.quad([p[0][0], h, p[0][1]], [p[1][0], h, p[1][1]], [p[2][0], h, p[2][1]], [p[3][0], h, p[3][1]], flat, tint(old, 1.05, 1)); paint.quad([W + 1.015, 2.2, z - .26], [W + 1.015, 2.2, z + .26], [W + 1.015, 3.5, z + .26], [W + 1.015, 3.5, z - .26], flat, [...GLASS, .5]); }
  side(f, B, 0, 10.4, X, 1, [[4.6, 5.8, 0, 2.7, 1, .5, WOOD], [9.6, 10.8, 0, 2.7, 1, .5, WOOD], [15.2, 16.4, 0, 2.7, 1, .5, WOOD], [6.6, 7.5, 5.6, 7.3, 1, .35, GLASS], [12, 12.9, 5.6, 7.3, 1, .35, GLASS], [17.4, 18.3, 5.6, 7.3, 1, .35, GLASS]], old); wall.box(X - .1, 10.4, f, X + .8, 10.7, B, tint(old, 1.05, 1)); side(-1, f, 0, 10.4, X, 1, [], old);
  for (const [x0, x1] of [[W - .4, -1.35], [1.35, X + .4]]) wall.box(x0, -.4, B, x1, 5.8, B + .5, tint(old, 1, .8));
  for (let x = W - .1; x < X; x += 2.5) for (let z = -1.3; z < B; z += 2.43) { const x1 = Math.min(X + .1, x + 2.5), z1 = Math.min(B + .02, z + 2.43); floor.quad([x, 0, z1], [x1, 0, z1], [x1, 0, z], [x, 0, z], [[x, z1], [x1, z1], [x1, z], [x, z]], [1.02, .97, .9, .95]); }
  // what is left of a row of columns
  for (const [x, h] of [[-7.4, .5], [-4.6, .34], [5.2, .42], [7.4, .6]]) post(x, 19.6, 0, h, .34, tint(pale, 1.05, .9));
}
