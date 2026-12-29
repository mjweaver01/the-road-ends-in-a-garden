"""Models the people who stand by the road, and writes them to src/scene/figures.js.

Each figure is put together from soft shapes (a skull, a jaw, arms, cloth that hangs from the shoulders and the belt),
turned into a surface, and then simplified until it is light enough for a phone. Run it again only to change a figure:
    pip install numpy scipy scikit-image fast-simplification
    python3 src/figures/sculpt.py
"""
import base64, json, os, sys
from multiprocessing import Pool
import numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs

V = lambda *a: np.array(a, float)
SKIN, HAIR, TUNIC, MANTLE, WOOD = range(5)

# ---------- shapes. P is a tuple (x, y, z) of arrays; every shape gives the distance to its surface, below 0 inside ----------
def sph(P, c, r): return np.sqrt(sum((p - q) ** 2 for p, q in zip(P, c))) - r
def ell(P, c, r):
    a = [(p - q) / k for p, q, k in zip(P, c, r)]; k0 = np.sqrt(sum(x * x for x in a)); k1 = np.sqrt(sum((x / k) ** 2 for x, k in zip(a, r))) + 1e-9
    return k0 * (k0 - 1) / k1
def cap(P, a, b, r0, r1=None):
    r1 = r0 if r1 is None else r1; a, b = V(*a), V(*b); d = b - a; t = np.clip(sum((p - q) * e for p, q, e in zip(P, a, d)) / (d @ d + 1e-12), 0, 1)
    return np.sqrt(sum((p - q - t * e) ** 2 for p, q, e in zip(P, a, d))) - (r0 + (r1 - r0) * t)
def su(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def ss(a, b, k): return -su(-a, b, k)                          # a without b
def si(a, b, k): return -su(-a, -b, k)                         # only where both are
def many(k, *s):
    o = s[0]
    for x in s[1:]: o = su(o, x, k)
    return o
def step(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def rot(v, ax, a):
    c, s = np.cos(a), np.sin(a); x, y, z = v
    return {'x': (x, c * y - s * z, s * y + c * z), 'y': (c * x + s * z, y, -s * x + c * z), 'z': (c * x - s * y, s * x + c * y, z)}[ax]
def ridge(f): return np.sqrt(np.sin(f) ** 2 + .02) - .55         # the round folds and narrow valleys of cloth

class Figure:
    """One person. bend: the pose, given as joints; see the list at the foot."""
    def __init__(s, **k):
        d = dict(hemT=.10, hemM=.36, head=(0, 0, 0), lean=0., tall=1., veil=False, beard=.5, long=False, mantle='left', stride=0., armR=((-.205, 1.12, .02), (-.17, .93, .16)), armL=((.205, 1.12, .02), (.13, 1.05, .19)), belt=True, seed=1, staff=None, broad=1., child=False, seat=False, age=0.)
        d.update(k); s.__dict__.update(d)
        s.shR, s.shL = V(-.165 * s.broad, 1.385, -.01), V(.165 * s.broad, 1.385, -.01)
        s.neck = V(0, 1.45, -.012); s.hc = V(0, 1.60, .012)
    # the back leans from the hips up; the head turns on the neck
    def unlean(s, P):
        if not s.lean: return P
        x, y, z = P; w = step(.75, 1.25, y); a = s.lean * w; c, q = np.cos(a), np.sin(a); y0 = y - .92; return (x, .92 + c * y0 + q * z, -q * y0 + c * z)
    def headspace(s, P):
        x, y, z = [p - q for p, q in zip(P, s.neck)]; w = 1.
        t, n, r = s.head; v = rot((x, y, z), 'y', -t); v = rot(v, 'x', -n); v = rot(v, 'z', -r); k = 1.24 if s.child else 1.
        return tuple((a + b - c) / k for a, b, c in zip(v, s.neck, s.hc)), k
    def fsh(s, Q):                                                # the head, about its own middle
        x, y, z = Q
        if not s.beard: x = x * (1 + .16 * step(-.03, -.10, y)); Q = (x, y, z)                                 # a softer jaw
        X = np.abs(x); M = (X, y, z)
        d = ell(Q, (0, .025, -.014), (.073, .088, .092)); d = su(d, ell(Q, (0, -.034, .020), (.055, .080, .066)), .03)
        d = su(d, cap(M, (.0, -.086, .050), (.016, -.084, .046), .023), .028); d = su(d, cap(M, (.052, -.045, -.006), (.022, -.084, .036), .016), .03)
        d = su(d, sph(M, (.034, -.024, .052), .024), .022)
        if not s.beard: d = su(d, ell(M, (.026, -.050, .040), (.026, .034, .030)), .028); d = su(d, ell(Q, (0, -.056, .060), (.026, .020, .020)), .022)
        d = su(d, cap(M, (.010, .024, .076), (.040, .021, .064), .010), .016)
        d = ss(d, sph(M, (.030, .000, .099), .017), .016); d = su(d, ell(M, (.030, .001, .069), (.0155, .0125, .0125)), .004)
        d = su(d, cap(Q, (0, .014, .078), (0, -.024, .093), .0075, .0105), .010); d = su(d, sph(M, (.0095, -.028, .084), .0072), .006)
        d = su(d, cap(M, (0, -.0505, .0800), (.018, -.0535, .0705), .0062, .004), .006); d = su(d, cap(M, (0, -.0610, .0785), (.015, -.0595, .0705), .0070, .004), .005)
        d = su(d, ell(M, (.075, -.006, -.010), (.010, .028, .018)), .008)
        d = su(d, cap(Q, (0, -.06, -.018), (0, -.20, -.030), .047, .056), .025); return d
    def strands(s, Q, f=1.): x, y, z = Q; a = np.arctan2(x, z + .02); return .0028 * np.sin(a * 23 * f + 5 * np.sin(y * 24 + s.seed) + s.seed) + .0022 * np.sin(a * 41 * f - y * 55) + .0025 * np.sin(y * 70 + a * 9)
    def hair(s, Q):
        x, y, z = Q; X = np.abs(x); d = ell(Q, (0, .030, -.020), (.084, .096, .101)); d = su(d, ell(Q, (0, -.040, -.058), (.066, .062, .052)), .03)
        if s.long: d = su(d, ell(Q, (0, -.13, -.055), (.080, .11, .045)), .05); d = su(d, cap((X, y, z), (.066, -.02, -.01), (.072, -.17, -.012), .026, .018), .03)
        d = d + s.strands(Q); line = .064 - .030 * step(.030, .062, X) + .004 * np.sin(x * 90 + s.seed)            # the hair begins here above the brow
        return ss(d, np.maximum(y - line, .004 + .020 * step(-.03, -.08, y) - z), .008)
    def whiskers(s, Q):
        x, y, z = Q; X = np.abs(x); L = s.beard; d = ell(Q, (0, -.082 - .018 * L, .036), (.051, .046 + .028 * L, .052 + .004 * L)); d = su(d, cap((X, y, z), (.062, -.025, .002), (.050, -.072, .020), .013), .022)
        d = su(d, cap((X, y, z), (.004, -.0425, .0855), (.024, -.056, .070), .0058, .0045), .005); d += s.strands((x, y, z), .8) * .9
        up = -.047 + .012 * step(.028, .055, X) + .05 * step(.050, .062, X); d = si(d, np.minimum(y - up, 99), .006) if L else d
        return ss(d, ell(Q, (0, -.0565, .088), (.017, .0055, .02)), .004)
    def trunk(s, P, grow=0.):
        x, y, z = P; b = s.broad
        ys = [0, .10, .35, .60, .80, .92, 1.03, 1.15, 1.28, 1.37, 1.43, 1.50]; rx = [.23, .222, .20, .188, .184, .182, .160, .172, .186, .176, .10, .06]; rz = [.185, .18, .165, .150, .140, .138, .118, .122, .124, .100, .076, .055]
        f = 1 + (0 if not s.child else -.10); RX = np.interp(y, ys, rx) * b * f + grow; RZ = np.interp(y, ys, rz) * f + grow; cz = np.interp(y, ys, [.01, .01, .005, 0, -.005, -.01, 0, .004, .006, -.006, -.014, -.02]); RZ = RZ + s.stride * .30 * step(.85, .1, y) if s.stride else RZ
        return si((np.sqrt((x / RX) ** 2 + ((z - cz) / RZ) ** 2) - 1) * np.minimum(RX, RZ) * .9, y - 1.455 - grow * .5, .03)
    def arm(s, P, side, r0, r1, to=1.):
        S, (E, W) = (s.shR, s.armR) if side < 0 else (s.shL, s.armL); E, W = V(*E), V(*W); d = cap(P, S, E, r0, (r0 + r1) / 2); W = E + (W - E) * to
        return su(d, cap(P, E, W, (r0 + r1) / 2, r1), .03)
    def hand(s, P, side):
        E, W = map(lambda a: V(*a), s.armR if side < 0 else s.armL); d = W - E; d /= np.linalg.norm(d); up = V(0, 1, 0) - d * d[1]; up = up / (np.linalg.norm(up) + 1e-6); out = np.cross(up, d) * side; k = .85 if s.child else 1.
        hold = getattr(s, 'grip', 0) and side < 0; o = cap(P, E, W, .040, .026); C = W + d * .045 * k; o = su(o, cap(P, W + d * .012, C, .025, .030), .02)
        for i in range(4):
            q = C + d * .018 + up * (.025 - .0165 * i) * k; n = q + d * .034 * k - out * .010; t = (n - d * .012 - out * .030) if hold else n + d * .028 * k - out * .020; o = su(o, cap(P, q, n, .0092, .0085), .006); o = su(o, cap(P, n, t, .0085, .0072), .004)
        a = W + d * .025 + up * .022; b = a + d * .035 + up * .022 - out * .012; return su(o, cap(P, a, b, .0115, .009), .01)
    def legs(s, P):
        o = None
        for d in (-1, 1):
            f = s.stride * d; hip, knee, ank = V(d * .085, .88, 0), V(d * .085, .47, .03 + f * .55), V(d * .088, .075, -.015 + f)
            if s.seat: hip, knee, ank = V(d * .10, .55, .05), V(d * .105, .54, .46), V(d * .10, .075, .47)
            a = many(.02, cap(P, hip, knee, .075, .052), cap(P, knee, ank, .054, .034)); a = su(a, cap(P, ank + V(0, -.028, -.02), ank + V(d * .012, -.048, .13), .034, .024), .03); o = a if o is None else np.minimum(o, a)
        return o
    def tunic(s, P):
        x, y, z = P; a = np.arctan2(x, z * 1.25); w = .6 * np.sin(y * 3.1 + s.seed) + .5 * np.sin(a * 2 + s.seed * 1.7)
        low = step(1.02, .25, y); fold = (.006 + .020 * low) * ridge(a * 6.5 + w * 1.2 + s.seed) + .006 * low * ridge(a * 15 + w * 2 + y * 2)
        top = step(1.02, 1.12, y); fold = fold * (1 - top) + top * .006 * ridge(a * 5 + y * 9 + w * 2)
        d = s.trunk(P, .010); d = d - fold
        if s.seat:
            d = np.maximum(d, .50 - y); lap = many(.10, cap(P, (-.10, .555, .02), (-.115, .565, .46), .105, .095), cap(P, (.10, .555, .02), (.115, .565, .46), .105, .095)); shin = many(.10, cap(P, (-.11, .54, .47), (-.13, .12, .50), .095, .125), cap(P, (.11, .54, .47), (.13, .12, .50), .095, .125))
            b = np.arctan2(x, z - .3); lf = .016 * ridge(x * 30 + 2.2 * np.sin(y * 5 + s.seed) + 1.2 * np.sin(z * 6)) * step(.60, .30, y) + .006 * ridge(z * 17 + 3 * np.sin(x * 6 + s.seed)) * step(.45, .60, y); d = su(d, su(lap, shin, .06) - lf, .07)
        else:
            L = many(.05, *[cap(P, (q * .085, .88, 0), (q * .085, .47, .03 + s.stride * q * .55), .100, .088) for q in (-1, 1)]); d = su(d, L, .06)
        if s.belt and not s.seat: d = d + .018 * np.exp(-((y - 1.03 + .012 * np.sin(a * 2)) / .022) ** 2) - .010 * np.exp(-((y - 1.085 + .01 * np.sin(a * 5)) / .030) ** 2) * (1 + ridge(a * 9))
        for q in (-1, 1):
            Sx, (E, W) = (s.shR, s.armR) if q < 0 else (s.shL, s.armL); E = V(*E); W = V(*W); t = E + (W - E) * .45; f = .006 * ridge(y * 46 + x * 30 + s.seed); sl = su(cap(P, Sx, E, .066, .068), cap(P, E, t, .068, .062), .03) - f; sl = np.maximum(sl, sum((p - r) * n for p, r, n in zip(P, t, (W - E) / np.linalg.norm(W - E)))); d = su(d, sl, .035)
        d = np.maximum(d, s.hemT + .012 * np.sin(a * 5 + s.seed) + .008 * np.sin(a * 11) - y); return ss(d, ell(P, (0, 1.475, .035), (.070, .075, .085)), .01)
    def cloak(s, P):                                              # the mantle, thrown over the left shoulder and brought round under the right arm
        x, y, z = P; grow = .028; a = np.arctan2(x, z * 1.2); d = s.trunk(P, grow)
        arm = su(cap(P, s.shL, s.armL[0], .078, .084), cap(P, s.armL[0], V(*s.armL[0]) + (V(*s.armL[1]) - V(*s.armL[0])) * .6, .084, .075), .04); d = su(d, arm, .05)
        d = su(d, s.tunic(P) - .012, .02)
        # it hangs from the arm that holds it
        E = V(*s.armL[0]); W = V(*s.armL[1]); mid = E + (W - E) * .45; hang = cap(P, mid + V(.02, -.02, .0), mid + V(.03, -.52, -.03), .050, .068) if s.mantle == 'left' else 9.; d = su(d, hang, .05)
        q = np.arctan2(x - .15, 1.42 - y); fan = .014 * ridge(q * 10 + 1.4 * np.sin(z * 9 + s.seed) + s.seed) + .006 * ridge(q * 23 + z * 14 + s.seed); v = .017 * ridge(a * 7.5 + .7 * np.sin(y * 4 + s.seed)) ; m = step(1.0, .7, y); d = d - (fan * (1 - m) + v * m) - .004 * np.sin(y * 9 + a * 3 + s.seed)
        edge = y - (1.44 + 1.05 * (x - .125)) - .02 * np.sin(z * 14 + s.seed); d = si(d, np.where(True, edge, edge), .02)  # above this slanting edge there is none
        rest = s.hemM + .10 * np.sin(a * 1. + .8 + s.seed) + .015 * np.sin(a * 8) - y; return np.maximum(d, rest)
    def veilcloth(s, P, Q):                                       # the mantle worn over the head, down the back and over both arms
        x, y, z = P; qx, qy, qz = Q; X = np.abs(qx); k = 1.24 if s.child else 1.
        h = ell(Q, (0, .020, -.022), (.100, .115, .116)); h = su(h, cap(Q, (0, -.03, -.045), (0, -.15, -.050), .092, .105), .05); h = h - .0055 * ridge(np.arctan2(qx, qz + .02) * 5 + 7 * qy + 2 * np.sin(qy * 21 + s.seed)) * step(.10, -.02, qy)
        open_ = np.maximum(-(qz - (.022 + .10 * step(-.055, -.14, qy) - .02 * step(.0, .09, qy))), 0) ; hole = ell(Q, (0, -.022, .098), (.063 + .0 * qy, .098, .088)); h = ss(h, hole, .012)
        a = np.arctan2(x, z * 1.2); d = s.trunk(P, .034); arms = [su(cap(P, S, E, .083, .086), cap(P, E, V(*E) + (V(*W) - V(*E)) * .62, .086, .078), .04) for S, (E, W) in ((s.shR, s.armR), (s.shL, s.armL))]; d = many(.06, d, *arms); d = su(d, s.tunic(P) - .012, .02)
        for (E, W), q in ((s.armR, -1), (s.armL, 1)): m = V(*E) + (V(*W) - V(*E)) * .5; d = su(d, cap(P, m, m + V(.02 * q, -.42, -.05), .055, .072), .06)
        d = d - (.018 * step(1.35, .8, y) + .006) * ridge(a * 7 + .9 * np.sin(y * 4.2 + s.seed) + s.seed) - .006 * ridge(a * 16 + y * 5) * step(1.3, .9, y)
        # drawn together under the chin, open below it
        gap = np.maximum(np.abs(x - .012 * np.sin(y * 13)) - (.012 + .22 * step(1.30, .55, y)), -z); d = ss(d, -(-gap), .02) if True else d
        d = np.maximum(d, y - 1.455 - .02 * step(.0, -.08, z)); d = np.maximum(d, s.hemM + .05 * np.cos(a) + .02 * np.sin(a * 6 + s.seed) - y); return su(d, h * k, .045)

def grid(lo, hi, h):
    ax = [np.arange(a, b + h, h) for a, b in zip(lo, hi)]; return np.meshgrid(*ax, indexing='ij')
def surface(f, lo, hi, h, tris):
    G = grid(lo, hi, h); D = f(tuple(g.astype(np.float32) for g in G)).astype(np.float32)
    if D.min() > 0 or D.max() < 0: return None
    v, t, _, _ = marching_cubes(np.pad(D, 1, constant_values=.05), 0); v = (v - 1) * h + V(*lo)
    return v.astype(np.float32), t.astype(np.int64)
def thin(v, t, n):
    if len(t) > n: v, t = fs.simplify(v, t.astype(np.int32), target_count=int(n), agg=3)
    return v, t
def grad(f, v, e=.004):
    P = v.T; g = np.stack([f(tuple(P[j] + (e if j == i else 0) for j in range(3))) - f(tuple(P[j] - (e if j == i else 0) for j in range(3))) for i in range(3)], 1); return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)

def make(F, budget):
    body = lambda P: F.unlean(P); Hs = lambda P: F.headspace(body(P))
    skinH = lambda P: (lambda q: F.fsh(q[0]) * q[1])(Hs(P)); hair = lambda P: (lambda q: F.hair(q[0]) * q[1])(Hs(P)); wh = lambda P: (lambda q: F.whiskers(q[0]) * q[1])(Hs(P))
    limbs = lambda P: np.minimum(np.minimum(F.hand(body(P), -1), F.hand(body(P), 1)), F.legs(P)); tun = lambda P: F.tunic(body(P))
    man = (lambda P: F.veilcloth(body(P), Hs(P)[0])) if F.veil else (lambda P: F.cloak(body(P))) if F.mantle else None
    nc = F.neck.copy(); a = F.lean; nc = V(0, .92 + np.cos(a) * (nc[1] - .92) - 0, np.sin(a) * (nc[1] - .92)); lo = nc + V(-.17, -.20, -.21); hi = nc + V(.17, .33, .27)
    parts = [(SKIN, skinH, lo, hi, .0042, .22), (HAIR, hair, lo, hi, .0055, .10)]
    if F.beard: parts.append((HAIR, wh, lo, hi, .0045, .09))
    zf = .62 if F.seat or F.lean > .2 else .5; A, B = V(-.52, -.02, -.42 - abs(F.stride)), V(.52, 1.85, zf + abs(F.stride)); parts += [(SKIN, limbs, A, B, .0062, .20), (TUNIC, tun, A, B, .0085, .30)]
    if man: parts.append((MANTLE, man, A, B, .0085, .32))
    if F.staff: parts.append((WOOD, lambda P: cap(P, F.staff[0], F.staff[1], .016, .012) + .003 * np.sin(P[1] * 14), A, B, .006, .02))
    fields = [p[1] for p in parts]; out = []; tot = sum(p[5] for p in parts)
    for i, (kind, f, lo, hi, h, share) in enumerate(parts):
        m = surface(f, lo, hi, h, 0)
        if m is None: continue
        v, t = m
        # drop what lies hidden under something else
        hid = np.zeros(len(v), bool)
        for j, g in enumerate(fields):
            if j != i: hid |= g(tuple(v.T)) < -.006
        t = t[~hid[t].all(1)]; used = np.unique(t); re = np.full(len(v), -1); re[used] = np.arange(len(used)); v, t = v[used], re[t]
        if len(t) < 8: continue
        v, t = thin(v, t, budget * share / tot); n = grad(f, v)
        ao = np.zeros(len(v))
        for d in (.02, .05, .10, .17):
            q = v + n * d; ao += np.clip((d - np.min([g(tuple(q.T)) for g in fields], 0)) / d, 0, 1) * (.4 if d < .04 else .25)
        out.append((v, t, n, np.clip(1 - ao * .8, .12, 1), kind))
    # brows and lashes: thin dark lines laid on the face
    def line(pts, r, kind=HAIR):
        v, t = [], []; m = len(pts)
        for i, p in enumerate(pts):
            w = r * np.sin(np.pi * (i + .6) / (m + .2)) ** .5
            for k in range(3): a = k * 2.094 + .5; v.append(p + V(0, np.sin(a) * w, np.cos(a) * w * .8))
        for i in range(m - 1):
            for k in range(3): a, b = i * 3 + k, i * 3 + (k + 1) % 3; t += [[a, a + 3, b], [b, a + 3, b + 3]]
        v = np.array(v); return v, np.array(t), np.tile(V(0, 0, 1), (len(v), 1))
    def toworld(q):                                                # from the head's own space to the figure's
        k = 1.24 if F.child else 1.; v = tuple((q * k + F.hc - F.neck).T); t, n, r = F.head; v = rot(v, 'z', r); v = rot(v, 'x', n); v = rot(v, 'y', t); p = np.stack(v, 1) + F.neck
        if F.lean: a = F.lean; y0 = p[:, 1] - .92; p = np.stack([p[:, 0], .92 + np.cos(a) * y0 - np.sin(a) * p[:, 2], np.sin(a) * y0 + np.cos(a) * p[:, 2]], 1)
        return p
    if not F.beard:                                                # the line where the lips meet
        xs = np.linspace(-1, 1, 7); q = np.stack([xs * .0195, -.0562 + .0016 * np.abs(xs) ** 2 - .0008, np.full(7, .12)], 1)
        for _ in range(40): q[:, 2] -= F.fsh(tuple(q.T)) * .8
        p = toworld(q); v, t, n = line(p, .0013); out.append((v, t, grad(skinH, v), np.full(len(v), .38), SKIN))
    for sd in (-1, 1):
        for y, r, w, z0, cu in ((.0245, .0036, .021, .0, .006), (-.0035, .0019, .0155, .0, -.0045)):
            xs = np.linspace(-1, 1, 7); q = np.stack([sd * (.030 + xs * w), y + cu * (1 - xs ** 2), np.full(7, .12)], 1)
            for _ in range(40): q[:, 2] -= F.fsh(tuple(q.T)) * .8                    # let it down on the skin
            q[:, 2] += r * .25; p = toworld(q); v, t, n = line(p, r); n = grad(skinH, v); out.append((v, t if sd > 0 else t[:, ::-1], n, np.ones(len(v)), HAIR))
    return out

def pack(out, F):
    v = np.concatenate([o[0] for o in out]); off = np.cumsum([0] + [len(o[0]) for o in out]); t = np.concatenate([o[1] + k for o, k in zip(out, off)]); n = np.concatenate([o[2] for o in out]); ao = np.concatenate([o[3] for o in out]); kind = np.concatenate([np.full(len(o[0]), o[4]) for o in out])
    lo, hi = v.min(0), v.max(0); q = np.round((v - lo) / (hi - lo) * 65535).astype('<u2'); N = np.round(n * 127).astype('i1'); extra = np.stack([np.round(ao * 255), kind], 1).astype('u1')
    raw = q.tobytes() + N.tobytes() + extra.tobytes() + (b'\0' if (len(v) * 3 + len(v) * 2) % 2 else b'') + t.astype('<u2').tobytes()
    a = F.lean; nk = [0, .92 + np.cos(a) * (F.neck[1] - .92), np.sin(a) * (F.neck[1] - .92)]
    return dict(v=len(v), t=len(t), lo=[round(float(x), 5) for x in lo], hi=[round(float(x), 5) for x in hi], neck=[round(float(x), 4) for x in nk], data=base64.b64encode(raw).decode()), (v, t, n, ao, kind)

# ---------- the one on the cross, and the two beside him. Only ever seen dark against the light, so there is no face here ----------
def hung(tris=2600, seed=1., arms=(.80, .50), head=(.16, .20, -.10), crown=True, knees=.17, turn=0.):
    """Hands on the beam, feet on the post. y = 0 at the feet; the beam is at 1.40 + arms[1]."""
    ax, ay = arms; neck = V(0, 1.44, .02); hc = V(0, 1.60, .035)
    def headspace(P): x, y, z = [p - q for p, q in zip(P, neck)]; v = rot((x, y, z), 'y', -head[0]); v = rot(v, 'x', -head[1]); v = rot(v, 'z', -head[2]); return tuple(a + b - c for a, b, c in zip(v, neck, hc))
    def limb(P):
        x, y, z = P; X = np.abs(x); M = (X, y, z); chest = ell(P, (0, 1.24, .030), (.158, .190, .112)); d = su(chest, cap(M, (.128, 1.33, .0), (.088, 1.02, .0), .058, .046), .05); d = su(d, ell(P, (0, 1.02, .008), (.128, .17, .085)), .06); d = su(d, ell(P, (0, .88, -.005), (.158, .115, .110)), .06)
        d = su(d, cap(M, (.0, 1.40, .01), (.15, 1.385, .0), .058, .060), .05); d = su(d, cap(P, (0, 1.38, .01), (0, 1.52, .03), .050, .047), .03)
        d = d + .004 * np.sin(y * 62) * np.exp(-((y - 1.17) / .09) ** 2) * step(.02, .10, X) * step(-.02, .04, z)                       # ribs, just enough to break the edge
        d = su(d, many(.02, cap(M, (.165, 1.385, .0), (.165 + (ax - .165) * .50, 1.385 + ay * .42, -.015), .050, .040), cap(M, (.165 + (ax - .165) * .50, 1.385 + ay * .42, -.015), (ax - .03, 1.385 + ay * .96, -.045), .039, .025)), .05)
        d = su(d, many(.012, cap(M, (ax - .03, 1.385 + ay * .97, -.045), (ax + .045, 1.40 + ay, -.02), .027, .030), cap(M, (ax + .04, 1.40 + ay, -.02), (ax + .085, 1.375 + ay, .035), .022, .012)), .02)
        for q in (-1, 1): hip, kn, an, toe = V(q * .080, .86, .0), V(q * .062 + turn, .47, knees - .012 * q), V(q * .030 + turn * .3, .10, .015 + .03 * q), V(q * .022 + turn * .2, -.03, .085 + .03 * q); d = su(d, many(.02, cap(P, hip, kn, .080, .053), cap(P, kn, an, .052, .030), cap(P, an, toe, .034, .022)), .03)
        return d
    def skull(P): return F0.fsh(headspace(P))
    F0 = Figure(seed=seed, beard=.6, long=True)
    hair = lambda P: su(F0.hair(headspace(P)), F0.whiskers(headspace(P)), .01)
    def thorns(P): x, y, z = headspace(P); a = np.arctan2(x, z + .015); r = np.sqrt((x / .094) ** 2 + ((z + .015) / .108) ** 2); w = .010 * np.sin(a * 9 + seed); return np.sqrt(((r - 1) * .10) ** 2 + (y - .062 - w) ** 2) - .013 - .007 * np.maximum(0, np.sin(a * 17) * np.sin(a * 7 + 2)) ** 2
    def cloth(P):                                                 # a cloth about the hips
        x, y, z = P; a = np.arctan2(x, z * 1.2); d = many(.05, ell(P, (0, .88, .0), (.176, .10, .130)), cap(P, (-.082, .84, .01), (-.070, .66, .085), .098, .080), cap(P, (.082, .84, .01), (.070, .66, .085), .098, .080)); d = d - .010 * ridge(a * 6 + y * 9 + seed) - .010 * np.exp(-((y - .93) / .025) ** 2)
        d = su(d, cap(P, (.145, .90, .05), (.168, .66, .06), .034, .052) - .010 * ridge(x * 60 + y * 8), .05); return np.maximum(np.maximum(d, y - .975 - .03 * x / .17), .60 + .03 * np.sin(a * 3 + 1) - y)
    fields = [limb, skull, hair, cloth] + ([thorns] if crown else []); kinds = [SKIN, SKIN, HAIR, TUNIC, HAIR]; share = [.50, .10, .16, .24, .24]; out = []
    for i, f in enumerate(fields):
        big = i in (0, 3); m = surface(f, V(-1.0, -.12, -.30) if big else V(-.24, 1.28, -.24), V(1.0, 1.95, .40) if big else V(.24, 1.92, .34), .0095 if big else .006, 0); v, t = m; hid = np.zeros(len(v), bool)
        for j, g in enumerate(fields):
            if j != i: hid |= g(tuple(v.T)) < -.006
        t = t[~hid[t].all(1)]; used = np.unique(t); re = np.full(len(v), -1); re[used] = np.arange(len(used)); v, t = thin(v[used], re[t], tris * share[i]); out.append((v, t, grad(f, v), np.ones(len(v)), kinds[i]))
    class K: lean = 0.
    K.neck = neck; return out, K
HUNG = dict(cross=dict(), left=dict(seed=4., tris=1100, arms=(.66, .56), head=(-.45, .30, .16), crown=False, knees=.24, turn=.05), right=dict(seed=8., tris=1100, arms=(.72, .48), head=(.50, .06, -.05), crown=False, knees=.12, turn=-.04))

PEOPLE = dict(
    man=dict(seed=1.3, beard=.55, head=(.18, .10, 0), armR=((-.225, 1.12, -.02), (-.215, .90, .10)), armL=((.215, 1.13, .02), (.10, 1.10, .20)), hemT=.17, hemM=.34),
    walker=dict(seed=2.1, beard=.35, head=(-.10, .04, 0), stride=.15, grip=1, armR=((-.215, 1.14, .05), (-.13, 1.22, .27)), armL=((.225, 1.12, -.06), (.20, .92, .06)), hemT=.30, hemM=.52),
    woman=dict(seed=3.7, beard=0, veil=True, broad=.88, head=(.12, .22, .05), armR=((-.19, 1.12, .03), (-.03, 1.15, .19)), armL=((.19, 1.11, .03), (.05, 1.08, .20)), hemT=.05, hemM=.30),
    grief=dict(seed=4.4, beard=0, veil=True, broad=.87, lean=.16, head=(-.10, .50, .06), armR=((-.18, 1.13, .10), (-.035, 1.33, .17)), armL=((.18, 1.10, .06), (.02, 1.10, .19)), hemT=.05, hemM=.34),
    elder=dict(seed=5.2, beard=1., broad=.95, lean=.24, veil=True, head=(.05, -.02, 0), grip=1, armR=((-.215, 1.12, .06), (-.24, 1.05, .28)), armL=((.20, 1.11, .02), (.10, 1.05, .18)), hemT=.10, hemM=.36, staff=((-.262, .0, .46), (-.262, 1.36, .30))),
    child=dict(seed=6.1, beard=0, child=True, mantle=None, belt=False, broad=.80, head=(.25, -.16, 0), armR=((-.19, 1.13, .0), (-.20, .93, .09)), armL=((.19, 1.13, .02), (.16, 1.04, .19)), hemT=.32),
    angel=dict(seed=7.5, beard=0, long=True, seat=True, belt=False, mantle=None, broad=.92, head=(.42, .14, .03), armR=((-.215, 1.09, .08), (-.085, .76, .30)), armL=((.215, 1.09, .08), (.075, .765, .31)), hemT=.05),
)
budget = dict(man=3600, walker=3600, woman=3400, grief=3400, elder=3400, child=2300, angel=4200)
def one(k):
    if k in HUNG: return k, pack(*hung(**HUNG[k]))[0]
    F = Figure(**PEOPLE[k]); d, m = pack(make(F, budget[k]), F)
    if os.environ.get('LOOK'): np.savez(os.path.join(os.environ['LOOK'], f'fig_{k}.npz'), v=m[0], t=m[1], n=m[2], ao=m[3], kind=m[4])
    return k, d

if __name__ == '__main__':
    pick = sys.argv[1:] or list(PEOPLE) + list(HUNG); here = os.path.dirname(os.path.abspath(__file__)); path = os.path.join(here, '..', 'scene', 'figures.js'); all_ = {}
    if os.path.exists(path): all_ = json.loads(open(path).read().split('PEOPLE = ', 1)[1].rstrip().rstrip(';'))
    with Pool(4) as pool:
        for k, d in pool.imap_unordered(one, pick): all_[k] = d; print(k, d['v'], 'points', d['t'], 'triangles', len(d['data']) // 1024, 'KB', flush=True)
    open(path, 'w').write('// Written by src/figures/sculpt.py: the people who stand by the road.\nexport const PEOPLE = ' + json.dumps(all_, separators=(',', ':')) + ';\n')
