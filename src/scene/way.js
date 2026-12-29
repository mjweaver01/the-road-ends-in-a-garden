// The line of the road. It follows the real one, turn for turn, off a street map of the Old City: north is -z and east is +x.
// A place on it is given by three numbers: how far along (d, in metres), how far to the right of the middle, and how high
// above the paving. The walk has three stretches, each with its own run of d:
//   -60 to 174   from the city gate (0) down to the valley street, up the stepped street to the market, and across it to the eighth stop
//   180 to 290   back to the market street (200), along it, up the twenty-eight steps, and by a winding lane to the ninth
//   350 to 462   the last street, the small archway (374), the four steps down (385 to 386), the front court of the church (to 404),
//                and the hill and garden behind it
import { track, V, clamp, lerp } from './kit.js';

const rad = Math.PI / 180;
/** one straight street: from d0 to d1, running toward a compass bearing */
const reach = (d0, d1, bearing, at, ref) => { const a = bearing * rad, ux = Math.sin(a), uz = -Math.cos(a); return { d0, d1, a, ux, uz, nx: -uz, nz: ux, x: at[0] - ux * (ref - 0), z: at[1] - uz * (ref - 0) }; };
export const on = (q, d, off) => [q.x + q.ux * d + q.nx * off, q.z + q.uz * d + q.nz * off];
const next = (q, d1, bearing) => reach(q.d1, d1, bearing, on(q, q.d1, 0), q.d1);

const pilate = reach(-60, 60, 251, [60, 0], 0), valley = next(pilate, 100, 150), stepped = next(valley, 174, 267);
const market = reach(200, 232, 178, on(stepped, 145, 0), 200), steps28 = next(market, 256, 270), lane = next(steps28, 266, 184), coptic = next(lane, 290, 262);
// The last street comes in at the south-east corner of the court, onto the paving above its steps, and there you turn right.
const court = reach(382.7, 462, 0, [0, -182.7], 382.7), tanners = reach(350, 382.7, 275, [0, -182.7], 382.7);
export const WAY = { pilate, valley, stepped, market, steps28, lane, coptic, tanners, court };
const all = [pilate, valley, stepped, market, steps28, lane, coptic, tanners, court];
const CORNERS = { 60: 3, 100: 2.5, 232: 2.4, 256: 1.7, 266: 1.7, 382.7: 1.8 };        // how soon you begin to turn before each one

// streets are never quite straight: how far each one sways, and nothing near its corners
const sway = track([[-60, 3], [-24, .8], [0, 0], [106, 0], [120, -.7], [131, .35], [138, 0], [400, 0]]);
// The first street runs down into the valley. After the fifth stop the way is narrow and climbs in steps; there are twenty-eight to the ninth.
const rise = track([[-60, -2.6], [-26, -1.9], [0, 0], [44, 0], [55, -.6], [66, -.6], [94, -1], [138, -1], [139, -.9], [152, -.9], [174, -.3], [195, -.9], [206, -.9], [228, -.8], [249, -.8], [272, -.6], [290, -.6], [291, 5.24], [385.2, 5.24], [386.5, 4.6], [470, 4.6]]);
export const STEPS = [{ from: 107, to: 134.5, up: 3.5, n: 25 }, { from: 235.4, to: 250.8, up: 4.2, n: 28 }];
export const HILL = 200;                                                            // the hill keeps its own measure: d less this
const fall = d => { const t = clamp((d - 388) / 15); return 5.6 * t * t * (3 - 2 * t); }, climb = d => STEPS.reduce((h, q) => h + (d < q.from || (q === STEPS[1] && d > 300) ? 0 : q.up * clamp((d - q.from) / (q.to - q.from))), 0);
export const smooth = d => rise(d) + climb(d) - fall(d);
/** the height of the paving, with its steps */
export const paving = d => rise(d) + STEPS.reduce((h, q) => h + (d <= q.from || (q === STEPS[1] && d > 300) ? 0 : d >= q.to ? q.up : Math.ceil((d - q.from) / (q.to - q.from) * q.n) * q.up / q.n), 0);
export const half = track([[-30, 9], [-1, 9], [0, 1.75], [6.5, 1.75], [7, 7.5], [36, 7.5], [36.5, 2.5], [96, 2.5], [101, 2.1], [107, 2.1], [114, 1.95], [141, 1.95], [147, 2.45], [174, 2.3], [195, 2.7], [231, 2.7], [234, 2.3], [253, 2.3], [257, 1.6], [264, 1.6], [268, 1.85], [290, 1.85], [350, 2.1], [382, 2.1], [383, 9], [462, 9]]);

const find = d => all.find(q => d >= q.d0 && d <= q.d1) || (d < 187 ? stepped : d < 200 ? market : d < 320 ? coptic : d < 350 ? tanners : court);
// where you are on the walk itself: round each corner in a curve
function line(d) {
  const q = find(d);
  for (const k in CORNERS) { const D = +k, c = CORNERS[k], t = (d - D + c) / (2 * c); if (t > 0 && t < 1) { const i = all.findIndex(w => w.d1 === D), p = all[i], n = all[i + 1], A = on(p, D - c, 0), P = on(p, D, 0), B = on(n, D + c, 0), f = j => (1 - t) ** 2 * A[j] + 2 * t * (1 - t) * P[j] + t * t * B[j], g = j => (1 - t) * (P[j] - A[j]) + t * (B[j] - P[j]); let b = n.a - p.a; b -= Math.round(b / 6.2832) * 6.2832; const dx = g(0), dz = g(1); let a = Math.atan2(dx, -dz); a += Math.round((p.a - a) / 6.2832) * 6.2832; return [f(0), f(1), a]; } }
  const e = .5, w = Math.atan2(sway(d + e) - sway(d - e), 2 * e), o = on(q, d, sway(d)); return [o[0], o[1], q.a + w];
}
export const at = (d, off = 0, up = 0) => { const [x, z, a] = line(d); return V(x + Math.cos(a) * off, smooth(d) + up, z + Math.sin(a) * off); };
/** which way the road runs at d, as an angle: 0 is north, and east is a quarter turn on */
export const turn = d => line(d)[2];
/** which way someone stands who would face `a` if the road ran north */
export const facing = (d, a) => a - turn(d);

/** Where a wall line of one street meets a wall line of another: how far along each of them. */
export function meet(p, a, q, b) {
  const [x0, z0] = on(p, 0, a), [x1, z1] = on(q, 0, b), dx = x1 - x0, dz = z1 - z0, k = p.ux * q.uz - p.uz * q.ux;
  return [(dx * q.uz - dz * q.ux) / k, (dx * p.uz - dz * p.ux) / k];
}
/** the same street seen by the builder: along it, up, and to the right of its middle */
export const frame = q => (d, y, off) => { const [x, z] = on(q, d, d > q.d0 && d < q.d1 ? off + sway(d) : off); return [x, y, z]; };
/** a side street that leaves q at d, toward a compass bearing */
export const side = (q, d, bearing, length) => reach(0, length, bearing, on(q, d, 0), 0);
