// The garden. There is only one, and it is seen three times: at evening, at midnight and at sunrise.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, dice, solid, airy, set, NOISE, LIGHT, lerp, clamp } from './kit.js';
import { Mason, stone, plain } from './mason.js';

export const bend = u => 1.25 * Math.sin(u * .085) * clamp(u / 12) * clamp((62 - u) / 20);
const bump = (x, u) => .16 * Math.sin(x * .43 + 1.3) * Math.sin(u * .27) + .07 * Math.sin(x * 1.1 + u * .7) + .5 * Math.max(0, Math.abs(x) - 12) * .06;
export const ground = (x, u) => { const off = Math.abs(x - bend(u)); return bump(x, u) * clamp((off - .9) / 2.4) * clamp((Math.abs(u) - 1) / 4) * clamp((58 - u) / 6); };
export const spot = (u, off = 0, up = 0) => V(bend(u) + off, ground(bend(u) + off, u) + up, -u);

const BARK_F = `${NOISE}${LIGHT}varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){vec3 N=normalize(vN);float g=noise(vec3(vU.x*22.,vU.y*3.4,1.)),k=noise(vec3(vU.x*60.,vU.y*9.,5.));float d=g*.7+k*.3;vec3 T=normalize(cross(N,vec3(0.,1.,.01)));N=normalize(N+T*(g-.5)*1.2);
 vec3 c=mix(vec3(.062,.050,.040),vec3(.27,.235,.19),d*d*1.5);c=mix(c,vec3(.12,.14,.07),.35*smoothstep(.5,.8,noise(vW*2.3)));gl_FragColor=vec4(air(lit(c,vW,N,.9,vT.a,.01),vW),1.);}`;
const BARK_V = `attribute vec4 tint;varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
vec4 w=M*vec4(position,1.);vW=w.xyz;vU=uv;vN=mat3(M)*normal;vT=tint;gl_Position=projectionMatrix*viewMatrix*w;}`;
const LEAF_V = `attribute vec4 leaf;attribute vec3 grain;uniform float time;varying vec2 p;varying vec3 vW,vN;varying vec3 vG;varying float vD;${NOISE}
void main(){mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
 float a=grain.x*6.283,b=(grain.y-.5)*2.2;vec3 X=vec3(cos(a),sin(b)*.7,sin(a)),N=normalize(vec3(-sin(a)*.6,1.,cos(a)*.6)+(grain.zxy-.5)*1.4);vec3 Y=normalize(cross(N,X));X=normalize(cross(Y,N));
 vec4 c=M*vec4(leaf.xyz,1.);float sway=noise(vec3(c.xz*.35+time*.25,time*.35))-.5;vec3 q=c.xyz+(X*position.x+Y*position.y)*leaf.w*length(M[0].xyz)+vec3(sway*.10,sway*.05,sway*.07);
 p=position.xy;vW=q;vN=N;vG=grain;vec4 v=viewMatrix*vec4(q,1.);vD=-v.z;gl_Position=projectionMatrix*v;}`;
// a spray of narrow leaves on one stem
const SPRAY = `float spray(vec2 p){float y=p.y*.5+.5;float r=1e3;float n=5.;float i=floor(y*n+.0);for(float k=-1.;k<2.;k++){float j=clamp(i+k,0.,n-1.);vec2 o=vec2(abs(p.x),y-(j+.12)/n);vec2 d=normalize(vec2(.86,.42));float t=clamp(dot(o,d),0.,.80);vec2 e=o-d*t;float w=.105*sin(clamp(t/.80,0.,1.)*2.7+.35);r=min(r,length(e)-w);}
 r=min(r,max(abs(p.x)-.02,abs(p.y)-.95));return r;}`;
const LEAF_F = `${NOISE}${LIGHT}${SPRAY}uniform float lush,time;varying vec2 p;varying vec3 vW,vN;varying vec3 vG;varying float vD;
void main(){float r=spray(p),e=fwidth(r);float a=1.-smoothstep(-e,e,r-.012*smoothstep(16.,40.,vD));if(a<.32)discard;vec3 N=normalize(vN);bool back=!gl_FrontFacing;if(dot(N,eye-vW)<0.)N=-N;
 vec3 c=mix(vec3(.095,.125,.062),vec3(.155,.185,.095),vG.x);c=mix(c,vec3(.075,.16,.030)*(.7+.8*vG.y),lush);if(back)c=mix(c,vec3(.24,.26,.21),.55*(1.-lush));
 float s=sunlit(vW,N);vec3 o=lit(c,vW,N,.55,.35+.5*vG.z,.03);vec3 V=normalize(vW-eye);
 o+=c*vec3(1.5,1.35,.5)*sunCol*s*pow(max(dot(V,sunDir),0.),1.5)*.85;gl_FragColor=vec4(air(o,vW),a);}`;

/** A tree with a twisted trunk: its wood as one mesh and the places of its leaves. */
export function tree(seed, { tall = 3.1, leaves = 1800, spread = 1, thick = .30, up = .55 } = {}) {
  const r = dice(seed), pos = [], nor = [], uv = [], tint = [], idx = [], tips = [];
  const limb = (p, dir, rad, len, deep) => {
    const n = 5, seg = deep > 1 ? 6 : 10; let q = p.clone(), d = dir.clone(), base = -1;
    for (let j = 0; j <= n; j++) {
      const t = j / n, R = rad * (1 - .42 * t) * (deep === 0 ? 1 + .55 * Math.pow(1 - t, 4) : 1), X = V(0, 0, 1).cross(d).normalize(), Y = d.clone().cross(X), k = pos.length / 3;
      for (let i = 0; i <= seg; i++) { const a = i / seg * 6.2832, w = 1 + (deep < 2 ? .22 * Math.sin(a * 3 + t * 5 + seed) + .12 * Math.sin(a * 5 - t * 7) : 0), v = X.clone().multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a)); pos.push(q.x + v.x * R * w, q.y + v.y * R * w, q.z + v.z * R * w); nor.push(v.x, v.y, v.z); uv.push(i / seg * rad * 5, q.y + t); tint.push(1, 1, 1, deep ? .55 : lerp(.5, .75, t)); }
      if (base >= 0) for (let i = 0; i < seg; i++) { const a = base + i, b = k + i; idx.push(a, a + 1, b, b, a + 1, b + 1); } base = k;
      if (j < n) { d.add(V((r() - .5) * .75, (r() - .35) * (deep ? .5 : .25), (r() - .5) * .75)).normalize(); q = q.clone().addScaledVector(d, len / n); }
    }
    if (deep >= 3 || rad < .022) { tips.push(q); return; }
    const m = deep === 0 ? 4 : 2 + (r() < .55 ? 1 : 0), a0 = r() * 6.28;
    for (let i = 0; i < m; i++) { const a = a0 + i / m * 6.2832 + (r() - .5) * .8, out = V(Math.cos(a) * spread, up + r() * .55, Math.sin(a) * spread).normalize(); limb(q, d.clone().multiplyScalar(.45).add(out).normalize(), rad * (.50 + .12 * r()), len * (.66 + .2 * r()), deep + 1); }
  };
  limb(V(0, -.15, 0), V((r() - .5) * .5, 1, (r() - .5) * .5).normalize(), thick, tall * .52, 0);
  const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', f(pos, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('uv', f(uv, 2)); g.setAttribute('tint', f(tint, 4)); g.setIndex(idx);
  const lp = [], lf = [], lg = [], li = [], size = .15 * tall / 3; for (let i = 0; i < leaves; i++) { const c = tips[Math.floor(r() * tips.length)], R = .52 * tall / 3 * Math.cbrt(r()), a = r() * 6.28, z = r() * 2 - 1, h = Math.sqrt(1 - z * z), L = [c.x + Math.cos(a) * h * R, c.y + z * R * .72 + .05, c.z + Math.sin(a) * h * R], G = [r(), r(), clamp(.35 + .5 * (L[1] - tall * .75) / tall + .3 * z)]; const w = size * (.75 + .6 * r()); for (const [x, y] of [[-.62, -1], [.62, -1], [.62, 1], [-.62, 1]]) { lp.push(x / .62, y, 0); lf.push(...L, w); lg.push(...G); } const k = i * 4; li.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const l = new THREE.BufferGeometry(); l.setAttribute('position', f(lp, 3)); l.setAttribute('leaf', f(lf, 4)); l.setAttribute('grain', f(lg, 3)); l.setIndex(li);
  return { wood: g, leaves: l, tips };
}
const LUSH = { value: 1 };
export const bark = () => solid(BARK_V, BARK_F), foliage = () => solid(LEAF_V, LEAF_F, { lush: LUSH }, { side: THREE.DoubleSide, alphaToCoverage: true });
export const LEAF_SHADE_V = LEAF_V, LEAF_SHADE_F = `${SPRAY}varying vec2 p;void main(){if(spray(p)>.03)discard;gl_FragColor=vec4(1.);}`;
/** the same few trees, set down in many places: [which, x, y, z, turn, size] */
export function grove(parent, kinds, spots, shade, where) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), bm = bark(), lm = foliage(); kinds.forEach((t, k) => { const own = spots.filter(q => q[0] === k); if (!own.length) return; for (const [g, m, kind] of [[t.wood, bm, ''], [t.leaves, lm, 'leaf']]) { const o = new THREE.InstancedMesh(g, m, own.length); own.forEach((q, i) => o.setMatrixAt(i, M.compose(V(q[1], q[2], q[3]), Q.setFromAxisAngle(Y, q[4]), V(q[5], q[5], q[5])))); o.frustumCulled = false; parent.add(o); shade?.(o, where, kind); } });
}

const EARTH_F = `${NOISE}${LIGHT}uniform float path,gold;varying vec3 vW,vN;varying vec2 vU;void main(){vec2 p=vW.xz;float n=noise(vec3(p*.6,0.)),m=noise(vec3(p*3.1,3.)),f=noise(vec3(p*13.,8.)),g=noise(vec3(p*41.,2.));float off=vU.x;float edge=smoothstep(1.35+.5*n,.55+.35*m,off);
 float e=.03;vec3 N=normalize(vN+vec3((noise(vec3(p*7.+vec2(e,0.)*7.,1.))-noise(vec3(p*7.-vec2(e,0.)*7.,1.)))*1.5,0.,(noise(vec3(p*7.+vec2(0.,e)*7.,1.))-noise(vec3(p*7.-vec2(0.,e)*7.,1.)))*1.5));
 vec3 grass=mix(vec3(.052,.062,.026),vec3(.105,.098,.042),n)*(.6+.6*m);float peb=smoothstep(.62,.72,f);vec3 way=mix(vec3(.215,.165,.110),vec3(.335,.275,.195),m)*(.72+.35*g+.45*peb);vec3 c=mix(grass,way,edge);float leaf=smoothstep(.74,.80,noise(vec3(p*9.,20.)));c=mix(c,vec3(.17,.12,.05),leaf*.5);
 gl_FragColor=vec4(air(lit(c,vW,N,.95,.62+.3*edge,.01),vW),1.);}`;
const BLADE_V = `attribute vec4 at;attribute vec3 sh;uniform vec3 eye;uniform float time;varying float vT,vS;varying vec3 vW;varying float vF;${NOISE}
void main(){float t=position.y;vec3 b=at.xyz;float far=length(b-eye);float h=sh.x*smoothstep(.5,2.,far);float gust=noise(vec3(b.xz*.3+vec2(time*.35,time*.1),time*.12));float lean=sh.z+(.15+.6*gust)*.55;vec3 side=normalize(vec3(eye.z-b.z,0.,-(eye.x-b.x)));float bloom=step(.965,at.w);
 vec3 p=b+side*position.x*(.0065+.00055*far)*(1.-t*t*.85+bloom*step(.9,t)*3.6);p.y+=h*t*(1.-.16*lean*lean*t);p.x+=h*lean*t*t*.7;p.z+=h*(sh.y-.5)*.6*t*t;vT=t;vS=sh.y;vF=bloom*step(.9,t);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const BLADE_F = `${NOISE}${LIGHT}uniform float lush,flowers;varying float vT,vS;varying vec3 vW;varying float vF;void main(){vec3 c=mix(vec3(.050,.085,.024),vec3(.155,.150,.050),vS*vS);c=mix(c*vec3(1.1,.9,.8),c,lush);c=mix(c,vS<.4?vec3(.62,.045,.030):vS<.7?vec3(.66,.60,.50):vec3(.50,.22,.42),vF*flowers);float s=sunlit(vW,vec3(0.,1.,0.));vec3 V=normalize(vW-eye);
 vec3 o=c*(mix(gndCol,skyCol,.75)*(.20+.8*vT)+sunCol*s*(.30+.9*pow(max(dot(V,sunDir),0.),4.)*vT)*max(sunDir.y*1.5+.25,.2));for(int i=0;i<${6};i++){vec3 L=lampP[i].xyz-vW;float d2=dot(L,L),w=1.-smoothstep(.5,1.,sqrt(d2)/lampP[i].w);o+=c*lampC[i]*w*(.25+.6*vT)/(.12+d2);}gl_FragColor=vec4(air(o,vW),1.);}`;

export function garden(scene, shade, maps, { small }) {
  const g = new THREE.Group(), r = dice(11); scene.add(g); const place_ = (u, y, x) => [x, y, -u];
  // ---- the ground: finer near the path ----
  const xs = []; for (let i = -40; i <= 40; i++) xs.push(Math.sign(i) * Math.pow(Math.abs(i) / 40, 1.9) * 60); const us = []; for (let u = -34; u < 62; u += .8) us.push(u);
  const P = [], N = [], T = [], I = []; for (const u of us) for (const q of xs) { const x = bend(u) + q, e = .2; P.push(x, ground(x, u), -u); const n = V(ground(x - e, u) - ground(x + e, u), 2 * e, ground(x, u + e) - ground(x, u - e)).normalize(); N.push(n.x, n.y, n.z); T.push(Math.abs(q), u); }
  const w = xs.length; for (let j = 0; j < us.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; I.push(a, a + 1, a + w, a + w, a + 1, a + w + 1); }
  const f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k), eg = new THREE.BufferGeometry(); eg.setAttribute('position', f(P, 3)); eg.setAttribute('normal', f(N, 3)); eg.setAttribute('uv', f(T, 2)); eg.setIndex(I);
  const earth = new THREE.Mesh(eg, solid(`varying vec3 vW,vN;varying vec2 vU;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vU=uv;gl_Position=projectionMatrix*viewMatrix*w;}`, EARTH_F, {}, { side: THREE.DoubleSide })); earth.frustumCulled = false; g.add(earth);
  // ---- grass ----
  const GN = small ? 15000 : 42000, rows = 3, bl = new THREE.InstancedBufferGeometry(), bp = [], bi = []; for (let j = 0; j < rows; j++) bp.push(-1, j / rows, 0, 1, j / rows, 0); bp.push(0, 1, 0); for (let j = 0; j < rows - 1; j++) bi.push(j * 2, j * 2 + 1, j * 2 + 2, j * 2 + 1, j * 2 + 3, j * 2 + 2); bi.push(rows * 2 - 2, rows * 2 - 1, rows * 2);
  bl.setAttribute('position', f(bp, 3)); bl.setIndex(bi); const at = new Float32Array(GN * 4), sh = new Float32Array(GN * 3);
  for (let i = 0; i < GN; i++) { const u = -14 + 72 * Math.pow(r(), 1.15), s = r() < .5 ? -1 : 1, q = .85 + .5 * r() + 11 * Math.pow(r(), 1.7), x = bend(u) + s * q, tuft = .5 + .5 * Math.sin(x * 1.9 + Math.sin(u * 1.3) * 2) * Math.sin(u * 1.7 + 1), wall = Math.abs(u) < 1 ? .3 : 1; at.set([x, ground(x, u) - .02, -u, r()], i * 4); sh.set([(.10 + .26 * tuft * r() + .16 * r() * r()) * clamp((q - .7) / 1.2, .35, 1) * wall, r(), (r() - .5) * .7], i * 3); }
  bl.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); bl.setAttribute('sh', new THREE.InstancedBufferAttribute(sh, 3)); bl.instanceCount = GN; const flowers = { value: 0 };
  const grass = new THREE.Mesh(bl, solid(BLADE_V, BLADE_F, { lush: LUSH, flowers }, { side: THREE.DoubleSide })); grass.frustumCulled = false; g.add(grass);
  // ---- trees ----
  const K = small ? .5 : 1, kinds = [tree(3, { leaves: 2400 * K }), tree(8, { leaves: 2200 * K, tall: 3.4, thick: .34 }), tree(21, { leaves: 2600 * K, tall: 2.9, spread: 1.25, thick: .38 })], spots = [];
  spots.push([2, bend(27) + 5.2, 0, -27, 3.6, 1.8], [0, bend(9) - 3.1, 0, -9, 2, 1.35], [1, bend(13) + 4.6, 0, -13, 1, 1.4]);
  for (let i = 0; i < 700 && spots.length < (small ? 26 : 36); i++) { const u = 4 + 52 * r(), s = r() < .5 ? -1 : 1, x = bend(u) + s * (2.9 + 15 * Math.pow(r(), 1.3)); if (u > 17 && x > -2.6 && x < 5.4 && !(u < 24 && x > 4.6)) continue; if (spots.some(q => Math.hypot(q[1] - x, -q[3] - u) < 4.1)) continue; spots.push([Math.floor(r() * 3), x, ground(x, u) - .05, -u, r() * 6.28, 1.15 + .7 * r()]); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = -4 - i * 5 - r() * 2, x = s * (6 + 5 * r()); spots.push([i % 3, x, ground(x, u), -u, r() * 6, 1.2 + .5 * r()]); }
  grove(g, kinds, spots, shade, 'garden');

  // ---- the way in: two great stones and a low wall. After the third day the door of the tomb stands in its place ----
  const before = new THREE.Group(), after = new THREE.Group(); g.add(before, after); const mk = (b, m, to, cast) => { const q = b.geometry(), o = new THREE.Mesh(q, m); o.frustumCulled = false; to.add(o); if (cast) shade(q, 'garden', cast); return o; };
  const gate = new Mason(place_), rough = (m, u0, u1, y1, x0, x1, k = 1) => { const n = 4, W = (t, a) => .05 * Math.sin(t * 7 + a * 5); let last = null; for (let j = 0; j <= n; j++) { const t = j / n, y = -.3 + (y1 + .3) * t, s = 1 - .10 * t; const c = [(u0 + u1) / 2, (x0 + x1) / 2], hu = (u1 - u0) / 2 * s, hx = (x1 - x0) / 2 * s, ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b], i) => [c[0] + a * hu + W(t, i), y, c[1] + b * hx + W(t + 2, i)]); if (last) for (let i = 0; i < 4; i++) { const a = last[i], b = last[(i + 1) % 4], d = ring[(i + 1) % 4], e = ring[i], L = i % 2 ? x1 - x0 : u1 - u0; m.quad(a, b, d, e, [[0, a[1]], [L, b[1]], [L, d[1]], [0, e[1]]], [k, k, k, .75]); } last = ring; } m.quad(last[0], last[1], last[2], last[3], [[0, 0], [1, 0], [1, 1], [0, 1]], [k, k, k, 1]); };
  for (const s of [-1, 1]) { rough(gate, -.45, .5, 2.9, s > 0 ? 1.35 : -2.25, s > 0 ? 2.25 : -1.35, .8); for (let x = 2.3; x < 17; x += .95) rough(gate, -.34, .34, .82 + .22 * Math.sin(x * 5), s > 0 ? x : -x - 1, s > 0 ? x + 1 : -x, .72 + .12 * Math.sin(x * 9)); }
  mk(gate, stone(maps.rock, 1.1), before, 'before');
  // the sword of fire at the gate, which turned every way
  const fire = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4), airy(`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `${NOISE}uniform float alpha,time;varying vec2 p;void main(){vec2 q=p+vec2(0.,1.95);float t=time;
   float w=(fbm(vec3(q.x*2.2,q.y*1.4-t*1.5,t*.35))-.5);float low=exp(-max(q.y-.05,0.)*(1.6+1.6*noise(vec3(q.x*3.,t*1.2,3.))))*smoothstep(-.05,.10,q.y)*(1.-smoothstep(1.25,1.62,abs(q.x)));float tongues=smoothstep(.30,.62,fbm(vec3(q.x*3.4,q.y*1.5-t*2.1,t*.4))+.42*low)*low;
   float a=.95*sin(t*.55);mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));vec2 b=R*(q-vec2(0.,1.35));b.y+=w*.16;float L=(1.-smoothstep(.9,1.30,abs(b.x)));float blade=exp(-abs(b.y)*34.)*L*2.8+exp(-abs(b.y)*7.)*L*.55*(.6+.8*noise(vec3(b.x*4.-t*2.,b.y*5.,t)));
   vec3 c=vec3(1.,.42,.10)*tongues*3.4+vec3(1.,.62,.24)*blade*1.6+vec3(1.,.9,.7)*exp(-abs(b.y)*60.)*L*3.;c*=(1.-smoothstep(1.7,2.15,abs(p.x)))*smoothstep(-2.,-1.9,p.y);gl_FragColor=vec4(c*alpha,0.);}`, { alpha: { value: 0 } }, { side: THREE.DoubleSide })); fire.position.set(0, 1.93, 0); fire.frustumCulled = false; fire.renderOrder = 6; before.add(fire);

  // ---- the front of the tomb, cut in the rock, seen from inside and out ----
  const rock = new Mason(place_), DW = .42, DH = 1.12; { const F = (x0, x1, y0, y1, a = .8) => rock.quad([.5, y0, x0], [.5, y0, x1], [.5, y1, x1], [.5, y1, x0], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [1, 1, 1, a]); F(-14, -DW, -.6, 4.6); F(DW, 14, -.6, 4.6); F(-DW, DW, DH, 4.6); F(-DW, DW, -.6, .01); rock.quad([.5, 4.6, -14], [.5, 4.6, 14], [-9, 6, 14], [-9, 6, -14], [[-14, 0], [14, 0], [14, 9], [-14, 9]], [1, 1, 1, 1]); }
  chamber(rock, i => -i, 0, .5, DW, DH); mk(rock, stone(maps.rock, 1), after, 'after');
  const cloth = new Mason(place_); linen(cloth, i => -i, 0); mk(cloth, plain(), after);
  const stoneM = new THREE.Mesh(boulder(), stone(maps.rock, 1)); stoneM.frustumCulled = false; after.add(stoneM); shade(stoneM, 'garden', 'after');
  const crack = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.7), airy(`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `${NOISE}uniform float alpha,time;varying vec2 p;void main(){vec2 q=abs(p-vec2(0.,-.02))-vec2(${(DW - .01).toFixed(3)},${(DH / 2 - .01).toFixed(3)});float d=abs(max(q.x,q.y));float n=.35+1.1*noise(vec3(p*5.,1.));float a=(exp(-d*150.)*5.+exp(-d*17.)*.42)*n*n;gl_FragColor=vec4(vec3(1.,.80,.52)*a*alpha,0.);}`, { alpha: { value: 0 } })); crack.position.set(0, DH / 2, .02); crack.renderOrder = 6; after.add(crack);

  // ---- the city on its hill, across the valley, by night ----
  const far = new Mason(place_), lights = []; for (let i = 0; i < 95; i++) { const x = -70 + 140 * r(), h = 9 + 7 * Math.exp(-(((x - 8) / 40) ** 2)), u = 84 + 34 * r(), y = h * (.35 + .5 * (u - 84) / 34), wd = 3 + 6 * r(), H = 3 + 4 * r(); far.box(u, 0, x, u + 6, y + H, x + wd, [.5, .5, .56, .7], 'bu'); if (r() < .55) lights.push([x + wd * r(), y + H * (.3 + .5 * r()), -u + .1]); } far.box(80, 0, -80, 82, 8, 80, [.55, .55, .6, .8], 'bu'); for (let x = -78; x < 80; x += 3.2) far.box(80, 8, x, 82, 9.2, x + 1.8, [.55, .55, .6, .8], 'u');
  const city = mk(far, stone(maps.wall), g); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', f(lights.flat(), 3)); const wins = new THREE.Points(lg, airy(`uniform float px;void main(){vec4 c=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*c;gl_PointSize=max(px*.42/-c.z,1.6);}`, `uniform float alpha;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(vec3(1.,.55,.2)*1.5*(1.-smoothstep(.2,1.,r))*alpha,0.);}`, { alpha: { value: 1 } })); wins.frustumCulled = false; g.add(wins);
  return {
    group: g, fire, crack, city, wins, before, after, flowers, lush: LUSH, kinds, stone: stoneM, grass,
    fewer() { bl.instanceCount = Math.round(bl.instanceCount * .6); },
    roll(t) { const x = 1.55 * t; stoneM.position.set(x, .74, -.72); stoneM.rotation.set(0, 0, -x / .78); }
  };
}

/** The room of the tomb. in_(i) says where a place i metres in from the door is; side + is to the right as you look out. */
export function chamber(m, in_, x0, out, DW, DH) {
  const q = (a, b, c, d, uv, ao) => m.quad(a, b, c, d, uv, [.92, .88, .82, ao * .55]), W = 1.3, D = 2.95, H = 1.95, i0 = in_(0), i1 = in_(D), t = in_(-out), Z = z => x0 + z;
  const w = (z0, z1, y0, y1) => q([i0, y0, Z(z0)], [i0, y0, Z(z1)], [i0, y1, Z(z1)], [i0, y1, Z(z0)], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], .10); w(-W, -DW, 0, H); w(DW, W, 0, H); w(-DW, DW, DH, H);
  for (const s of [-1, 1]) { q([i0, 0, Z(s * DW)], [t, 0, Z(s * DW)], [t, DH, Z(s * DW)], [i0, DH, Z(s * DW)], [[0, 0], [out, 0], [out, DH], [0, DH]], .5); q([i0, 0, Z(s * W)], [i1, 0, Z(s * W)], [i1, H, Z(s * W)], [i0, H, Z(s * W)], [[0, 0], [D, 0], [D, H], [0, H]], .12); }
  q([i0, DH, Z(-DW)], [t, DH, Z(-DW)], [t, DH, Z(DW)], [i0, DH, Z(DW)], [[0, 0], [out, 0], [out, .8], [0, .8]], .4); q([t, .01, Z(-W)], [i1, .01, Z(-W)], [i1, .01, Z(W)], [t, .01, Z(W)], [[0, 0], [D, 0], [D, 2.6], [0, 2.6]], .22);
  q([i0, H, Z(-W)], [i1, H, Z(-W)], [i1, H, Z(W)], [i0, H, Z(W)], [[0, 0], [D, 0], [D, 2.6], [0, 2.6]], .06); q([i1, 0, Z(-W)], [i1, 0, Z(W)], [i1, H, Z(W)], [i1, H, Z(-W)], [[0, 0], [2.6, 0], [2.6, H], [0, H]], .05);
  // the bench where they laid him, on the right as you look out
  const b0 = in_(.35), b1 = in_(2.6), bz = .58, bh = .52; q([b0, 0, Z(bz)], [b1, 0, Z(bz)], [b1, bh, Z(bz)], [b0, bh, Z(bz)], [[0, 0], [2.2, 0], [2.2, bh], [0, bh]], .22); q([b0, bh, Z(bz)], [b1, bh, Z(bz)], [b1, bh, Z(W)], [b0, bh, Z(W)], [[0, 0], [2.2, 0], [2.2, .7], [0, .7]], .26); q([b0, 0, Z(bz)], [b0, bh, Z(bz)], [b0, bh, Z(W)], [b0, 0, Z(W)], [[0, 0], [bh, 0], [bh, .7], [0, .7]], .22);
}
/** the linen clothes lying, and the cloth for the head folded in a place by itself (John 20:6-7) */
export function linen(m, in_, x0, y0 = 0) {
  const n = 14, k = 5, r = dice(4), h = (a, b) => .53 + y0 + .055 * Math.sin(b * Math.PI) + .022 * Math.sin(a * 23 + b * 4) + .014 * Math.sin(a * 41 - b * 9), P = (a, b) => [in_(.95 + 1.15 * a), h(a, b), x0 + .66 + .5 * b + .03 * Math.sin(a * 13)];
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) m.quad(P(i / n, j / k), P((i + 1) / n, j / k), P((i + 1) / n, (j + 1) / k), P(i / n, (j + 1) / k), [[.02, .02], [.02, .02], [.02, .02], [.02, .02]], [.62, .585, .52, .4]);
  for (let j = 0; j < 3; j++) { const y = .525 + y0 + j * .028, a = in_(2.36 - .01 * j), b = in_(2.58 - .015 * j); m.box(Math.min(a, b), y, x0 + .80 + .01 * j, Math.max(a, b), y + .026, x0 + 1.06, [.62, .585, .52, .4]); }
}
/** a rough round stone, broad enough to close the door */
export function boulder() {
  const g = new THREE.IcosahedronGeometry(1, 4), p = g.attributes.position, uv = [], tint = []; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), b = 1 + .06 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 4.3) + .04 * Math.sin(v.x * 11 + v.y * 9), k = Math.max(Math.hypot(v.x, v.y), .001), R = Math.min(1, k * 1.25) / k; p.setXYZ(i, v.x * R * .78 * b, v.y * R * .78 * b, v.z * .24 * b); uv.push(v.x, v.y + v.z); tint.push(1, .97, .92, .8); }
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(tint), 4)); g.computeVertexNormals(); return g;
}
