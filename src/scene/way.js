// The line of the road. A place on it is given by three numbers: how far along (d, in metres from the city gate), how far
// to the right of the middle, and how high above the paving. Everything in the city and on the hill is built from these.
import { track, V, clamp } from './kit.js';

const mid = track([[-60, 3], [-24, .8], [0, 0], [44, 0], [68, -1.5], [92, 1.1], [116, -1], [136, .6], [160, .2], [184, 0], [400, 0]]);
// Up to the fifth stop the street is nearly flat; then it narrows and climbs in steps; and there are twenty-eight steps to the ninth.
const rise = track([[-60, -2.6], [-26, -1.9], [0, 0], [44, .25], [92, .4]]);
export const STEPS = [{ from: 93, to: 121, up: 3.5, n: 25 }, { from: 162.5, to: 176.5, up: 4.2, n: 28 }];
export const smooth = d => rise(d) + STEPS.reduce((h, q) => h + q.up * clamp((d - q.from) / (q.to - q.from)), 0) - 5.6 * (() => { const t = clamp((d - 186) / 17); return t * t * (3 - 2 * t); })();
/** the height of the paving, with its steps */
export const paving = d => rise(d) + STEPS.reduce((h, q) => h + (d <= q.from ? 0 : d >= q.to ? q.up : Math.ceil((d - q.from) / (q.to - q.from) * q.n) * q.up / q.n), 0);
export const half = track([[-30, 9], [-1, 9], [0, 1.75], [6.5, 1.75], [7, 7.5], [36, 7.5], [36.5, 2.5], [84, 2.35], [98, 1.95], [131, 1.85], [135, 2.75], [159, 2.75], [162, 1.7], [185, 1.7]]);
export const middle = mid;
export const at = (d, off = 0, up = 0) => V(mid(d) + off, smooth(d) + up, -d);
/** which way the road runs at d, as an angle */
export const turn = d => Math.atan2(mid(d + 1) - mid(d - 1), 2);
