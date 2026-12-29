// The coat laid over a boulder: the cloth follows the stone, stands off it in soft folds, and spreads where it meets the
// ground.
import * as THREE from 'three';
const S = { hx: .58, hy: .42, hz: .44, n: 2.8 };
export const boulderAt = (x, y, z) => { // how far out this direction the stone reaches
  const m = Math.pow(Math.pow(Math.abs(x) / S.hx, S.n) + Math.pow(Math.abs(y) / S.hy, S.n) + Math.pow(Math.abs(z) / S.hz, S.n), 1 / S.n);
  return (1 + .04 * Math.sin(x / m * 7 + 1) * Math.sin(z / m * 8) + .03 * Math.sin(y / m * 9 + x / m * 5)) / m;
};
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function drape(nu = 150, nv = 90, floor = -.12) {
  const P = new Float32Array(nu * nv * 3), uv = new Float32Array(nu * nv * 2), ix = [], bump = (x, c, w) => Math.exp(-Math.pow((x - c) / w, 2));
  // each fold: where it starts on top, where it ends at the hem, how wide, how high
  const F = [[-.33, -.44, .030, .7], [-.24, -.27, .022, 1], [-.17, -.19, .018, .5], [-.05, -.10, .030, 1.1], [.02, .01, .018, .6], [.07, .10, .026, .9], [.17, .22, .020, .6], [.24, .31, .030, 1.1], [.35, .42, .024, .7]];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1) - .5, v = j / (nv - 1), k = j * nu + i, hem = .015 * Math.sin(u * 19 + 1) + .02 * Math.sin(u * 7);
    const a = -1.0 + v * (2.95 + hem * 3), x = u * (.70 + .16 * v) + .05 * Math.sin(v * 2.4) - .05, q = Math.max(0, 1 - Math.pow(Math.abs(x) / S.hx, 2) * .55);
    let dx = x, dy = Math.cos(a) * S.hy * q, dz = Math.sin(a) * S.hz * q; const f = boulderAt(dx, dy, dz); dx *= f; dy *= f; dz *= f;
    const down = sm(.30, .85, v); let h = 0; for (const [s, e, w, t] of F) { const c = s + (e - s) * v + .012 * Math.sin(v * 9 + s * 30), ww = w * (.8 + .9 * down); h += t * (.35 + .65 * down) * bump(u, c, ww); }
    h += .10 * Math.sin(v * 14 + u * 9 + Math.sin(u * 13) * 1.5) * bump(v, .45, .16) + .06 * Math.sin(v * 31 - u * 12); // creases across the top
    const l = Math.hypot(dx, dy, dz), off = .010 + .047 * Math.max(0, h) + .10 * sm(.86, 1, v) * (.4 + .6 * h);
    let X = dx + dx / l * off * .5, Y = dy + dy / l * off * (1 - down), Z = dz + (dz / l) * off * (.4 + .6 * down) + off * .4 * down; if (Y < floor) { Z += (floor - Y) * .55 * (Z > 0 ? 1 : -1); Y = floor + .02 * Math.max(0, h); }
    P[k * 3] = X; P[k * 3 + 1] = Y; P[k * 3 + 2] = Z; uv[k * 2] = u + .5; uv[k * 2 + 1] = v; if (i + 1 < nu && j + 1 < nv) ix.push(k, k + nu, k + 1, k + 1, k + nu, k + nu + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
