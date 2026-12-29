// Outside the gate: an old quarry with a knob of rock left standing in it, a few walled plots, and a tomb.
// The quarry, the plots and the vines are what the digging under the church has found. Their shapes here are imagined.
import * as THREE from 'three';
import { V, dice, solid, set, NOISE, LIGHT, clamp, ease } from './kit.js';
import { smooth as road, HILL } from './way.js';
import { Mason, stone, plain, STONE_V } from './mason.js';
import { tree, grove, chamber, linen, boulder } from './garden.js';

const smooth = d => road(d + HILL);
export const FLOOR = smooth(210), ROCK = { x: 0, d: 221, top: 4.7 }, TOMB = { x: 9, d: 246 };
const n2 = (() => { const h = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }; return (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b; }; })();
/** the height of the ground on the hill */
export function land(x, d) {
  const way = smooth(Math.min(d, 210)), near = Math.abs(x), wob = 2.4 * (n2(x * .12, d * .12) - .5);
  // cut faces at the sides, in the square steps that quarrymen leave
  const side = Math.max(clamp((near - 12 - wob * 2) / 13), clamp((d - 250) / 9)), cut = Math.floor((side * 1.2 + .35 * n2(x * .16 + 9, d * .16)) * 4) / 4 * 5.6 * ease(side * 3), slope = -.45 * clamp((205 - d) / 3) * (1 - .9 * clamp((d - 188) / 8));   // the court is laid over it
  const dx = (x - ROCK.x) / 1.25, dd = d - ROCK.d, a = Math.atan2(dd, dx), R = Math.hypot(dx, dd) * (1 + .16 * Math.sin(a * 3 + 1) + .09 * Math.sin(a * 7)), raw = ROCK.top * (1 - ease((R - 1.5) / 2.9)) * (.93 + .14 * n2(x * 1.3, d * 1.3)), led = .62 + .25 * n2(x * .5, d * .5), knob = raw * .42 + .58 * led * (Math.floor(raw / led) + ease(clamp((raw / led % 1) * 2.6 - 1.6))) - .55 * ease((R - 1.2) / 1) * ease((3.4 - R) / 1) * n2(x * 2 + 5, d * 1.4);
  const flat = d > 236 && d < 247 && x > 3 && x < 17 ? 0 : 1, rough = (.30 * (n2(x * .55, d * .55) - .5) + .12 * (n2(x * 1.9, d * 1.9) - .5)) * ease((near - .8) / 2.4) * flat;
  return Math.max(way + cut + slope + rough, FLOOR + knob - (R > 4.6 ? 9 : 0));
}
const ROCK_F = `${NOISE}${LIGHT}uniform sampler2D mapA,mapB;uniform float rent;varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;
// where the rock splits: a line from the foot of the cross down the north side, and how wide it stands open there
float zig(float n){return abs(fract(n)-.5)*2.-.5;}
float cleft(float n){return .05+.05*n+.40*zig(n*.31+.2)+.20*zig(n*.83)+.075*zig(n*2.3+.4)+.05*(noise(vec3(n*7.,1.,1.))-.5);}
float wide(float n,float w){return w*(1.-smoothstep(rent*12.5-3.5,rent*12.5,n))*smoothstep(-.6,.3,n)*mix(1.,.30,clamp(n/11.,0.,1.))*(.72+.5*noise(vec3(n*2.6,4.,2.)));}
vec3 split(vec3 c,vec3 V,float dx,float w){float a=abs(dx);if(w<.002||a>w+.09)return c;if(a<w){float run=(w-dx*sign(V.x))/max(abs(V.x),.04),deep=run*(.35+abs(V.y));return c*mix(.02,.30,exp(-deep*7.));}
 float e=1.-smoothstep(w,w+.05+.03*noise(vW*14.),a);return mix(c,c*1.35+.01,e*.45);}
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 w=pow(abs(N),vec3(4.));w/=w.x+w.y+w.z;vec3 P=vW*.36;vec4 ax=texture2D(mapA,P.zy),ay=texture2D(mapA,P.xz),az=texture2D(mapA,P.xy),bx=texture2D(mapB,P.zy),by=texture2D(mapB,P.xz),bz=texture2D(mapB,P.xy);
 vec4 A=ax*w.x+ay*w.y+az*w.z;vec3 mx=bx.xyz*2.-1.,my=by.xyz*2.-1.,mz=bz.xyz*2.-1.;float cliff=1.-smoothstep(.55,.9,N.y);if(cliff>.01){vec3 q=vW*vec3(.55,2.1,.55)+vec3(0.,.5*noise(vW*.4),0.);float e=.14,b0=fbm(q);vec3 gr=vec3(fbm(q+vec3(e,0.,0.)),fbm(q+vec3(0.,e,0.)),fbm(q+vec3(0.,0.,e)))-b0;N=normalize(N-(gr-N*dot(gr,N))/e*.42*cliff);{float along=abs(N.x)>abs(N.z)?vW.z:vW.x;vec2 cu=vec2(along/1.25+.5*step(1.,mod(vW.y,1.24)/.62),vW.y/.62)+.05*vec2(noise(vW*1.3),noise(vW*1.7+5.));vec2 e2=min(fract(cu),1.-fract(cu))*vec2(1.25,.62);float wild=length(vec2(vW.x,vW.z+221.))<6.?0.:1.;float cut=1.-smoothstep(.015,.05,min(e2.x*1.6,e2.y));cut*=wild*smoothstep(.30,.55,noise(vec3(floor(cu)*.7,3.))*.5+.5*noise(vW*.35+9.));float tool=sin(along*34.+vW.y*21.+4.*noise(vW*1.1));A.rgb*=mix(1.,1.-.42*cut+.05*tool*smoothstep(.4,.7,noise(vW*.8+2.)),cliff);A.rgb*=mix(1.,.86+.26*noise(vec3(floor(cu)*1.7,1.)),cliff*wild);}
 A.rgb*=mix(1.,.80+.34*smoothstep(.3,.7,b0),cliff);}
 vec3 M=normalize(N+vec3(0.,mx.y,mx.x)*w.x+vec3(my.x,0.,my.y)*w.y+vec3(mz.x,mz.y,0.)*w.z);
 float big=noise(vW*.21),mid=noise(vW*.9+4.);float flat_=smoothstep(.75,.95,N.y);vec3 c=A.rgb*A.rgb*(.62+.6*big)*(.8+.4*mid);vec3 dirt=mix(vec3(.17,.125,.080),vec3(.27,.205,.135),mid)*(.8+.4*noise(vW*vec3(9.,1.,9.)));float soil=flat_*.85*smoothstep(.34,.78,fbm(vec3(vW.xz*.38,2.))+.30*(noise(vec3(vW.xz*4.3,3.))-.5)+.12*(noise(vec3(vW.xz*17.,5.))-.5)+.25*vT.r)*(1.-smoothstep(3.,4.2,vW.y-${(FLOOR).toFixed(3)}));c=mix(c,dirt,soil);
 c=mix(c,vec3(.115,.12,.055),soil*smoothstep(.55,.72,noise(vec3(vW.xz*1.7,7.)))*.65);
 vec3 o_=lit(c,vW,mix(M,N,soil*.6),.92,vT.a*mix(.55,1.,smoothstep(.2,.6,A.a)),.02);float n_=-vW.z-221.;if(rent>.001&&n_>-1.&&n_<13.&&abs(vW.x)<5.){vec3 V_=normalize(vW-eye);float cx=cleft(n_)+.10*(noise(vW*vec3(1.,3.,1.))-.5);o_=split(o_,V_,vW.x-cx,wide(n_,.15));if(n_>2.6)o_=split(o_,V_,vW.x-cx-(n_-2.6)*.42-.10*zig(n_*1.9),wide(n_,.055)*(1.-smoothstep(5.,8.5,n_)));if(n_>4.2)o_=split(o_,V_,vW.x-cx+(n_-4.2)*.55+.12*zig(n_*1.6),wide(n_,.045)*(1.-smoothstep(6.,10.,n_)));}
 gl_FragColor=vec4(air(o_,vW),1.);}`;

export function hill(scene, shade, maps, { small }) {
  const g = new THREE.Group(), r = dice(17); scene.add(g); const f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
  // ---- the land ----
  const nx = small ? 130 : 190, nd = small ? 120 : 180, P = [], N = [], T = [], I = [], X = i => { const t = i / (nx - 1) * 2 - 1; return Math.sign(t) * (Math.abs(t) * 14 + Math.pow(Math.abs(t), 3) * 46); }, D = j => 185.4 + j / (nd - 1) * 76;
  for (let j = 0; j < nd; j++) for (let i = 0; i < nx; i++) { const x = X(i), d = D(j), y = land(x, d), e = .22; P.push(x, y, -d); const n = V(land(x - e, d) - land(x + e, d), 2 * e, land(x, d + e) - land(x, d - e)).normalize(); N.push(n.x, n.y, n.z); T.push(d > 234 && d < 246.5 && x > 2 && x < 18 ? 1 : 0, 0, 0, clamp(.62 + .10 * (y - FLOOR), .5, 1)); }
  for (let j = 0; j < nd - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, x = X(i), x1 = X(i + 1), d = D(j), d1 = D(j + 1); if (d1 > TOMB.d + .1 && d < TOMB.d + 4.2 && x1 > TOMB.x - 2.4 && x < TOMB.x + 2.4) continue; I.push(a, a + 1, a + nx, a + nx, a + 1, a + nx + 1); }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', f(P, 3)); lg.setAttribute('normal', f(N, 3)); lg.setAttribute('uv', f(new Array(P.length / 3 * 2).fill(0), 2)); lg.setAttribute('tint', f(T, 4)); lg.setIndex(I);
  const rockM = solid(STONE_V, ROCK_F, { mapA: { value: maps.rock[0] }, mapB: { value: maps.rock[1] }, rent: { value: 0 } }, { side: THREE.DoubleSide }), earth = new THREE.Mesh(lg, rockM); earth.frustumCulled = false; g.add(earth); shade(lg, 'hill');

  // ---- the front of the tomb and the room behind it ----
  const m = new Mason((d, y, x) => [x, y + FLOOR, -d]), DW = .42, DH = 1.12, F = TOMB.d; { const q = (x0, x1, y0, y1) => m.quad([F, y0, x0], [F, y0, x1], [F, y1, x1], [F, y1, x0], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], [1, .97, .92, .8]), c = TOMB.x; q(1, c - DW, -.6, 4.4); q(c + DW, 19, -.6, 4.4); q(c - DW, c + DW, DH, 4.4); q(c - DW, c + DW, -.6, .01); m.quad([F, 4.4, 1], [F, 4.4, 19], [F + 7, 5.6, 19], [F + 7, 5.6, 1], [[0, 0], [18, 0], [18, 7], [0, 7]], [1, 1, 1, 1]);
    // the wall goes on under the door, where the ground stops short of it; then a square frame cut round the door
    for (const s of [-1, 1]) m.box(F - .07, -.1, s > 0 ? c + DW + .14 : c - DW - .30, F + .01, DH + .30, s > 0 ? c + DW + .30 : c - DW - .14, [1.05, 1, .95, .9]); m.box(F - .07, DH + .14, c - DW - .30, F + .01, DH + .30, c + DW + .30, [1.05, 1, .95, .9]); }
  const inner = new Mason((d, y, z) => [TOMB.x - z, y + FLOOR, -d]); chamber(inner, i => TOMB.d + .5 + i, 0, .5, DW, DH);
  const add = (b, M, cast) => { const q = b.geometry(), o = new THREE.Mesh(q, M); o.frustumCulled = false; g.add(o); if (cast) shade(q, 'hill'); return o; }; add(m, stone(maps.rock, 1), true); add(inner, stone(maps.rock, 1), true);
  const st = new THREE.Mesh(boulder(), stone(maps.rock, 1)); st.position.set(TOMB.x + 1.55, FLOOR + .74, -TOMB.d + .22); st.rotation.z = -.6; st.frustumCulled = false; g.add(st);
  const cl = new Mason((d, y, z) => [TOMB.x - z, y + FLOOR, -d]); linen(cl, i => TOMB.d + .5 + i, 0);

  // ---- what the quarrymen left: blocks still standing in their channels, and a few cut loose ----
  const cutM = new Mason((d, y, x) => [x, y, -d]), blockAt = (x, d, w, h, l, sink = .12) => { const y = Math.min(land(x, d), land(x + w, d), land(x, d + l), land(x + w, d + l)) - sink, t = .92 + .16 * r(); cutM.box(d, y, x, d + l, y + h + sink, x + w, [t, t * .97, t * .92, .9]); };
  for (const [x0, d0, nx_, nd_, h] of [[-7.4, 212.4, 3, 2, .62], [4.6, 209.6, 3, 2, .50], [5.4, 216.4, 2, 2, .74], [-9.2, 219.5, 2, 3, .9]]) for (let i = 0; i < nx_; i++) for (let j = 0; j < nd_; j++) if (r() < .84) blockAt(x0 + i * 1.12, d0 + j * .84, 1.0, h * (r() < .3 ? .45 : 1), .72);
  for (const [x, d, w, h, l] of [[-3.6, 210.8, .9, .46, .6], [3.1, 214.0, .8, .44, .62], [-5.0, 217.6, .95, .5, .55], [6.9, 213.4, .7, .5, .7]]) blockAt(x, d, w, h, l, .03);
  add(cutM, stone(maps.rock, 1), true);

  // ---- the walled plots: loose stones in rows ----
  const lumps = [], row = (x0, d0, x1, d1) => { const L = Math.hypot(x1 - x0, d1 - d0); for (let t = 0; t < L; t += .30) for (let k = 0; k < 2; k++) { const u = t / L, s = .15 + .12 * r(); lumps.push([x0 + (x1 - x0) * u + (r() - .5) * .16, FLOOR + .10 + k * .20, d0 + (d1 - d0) * u + (r() - .5) * .16, s]); } };
  row(3.2, 236.6, 6.6, 236.2); row(3.2, 236.6, 3.0, 244.6); row(11.2, 236, 17, 236.4); row(11.2, 236, 11.3, 241); row(3.1, 240.6, 6.5, 240.4);
  const lump = new THREE.IcosahedronGeometry(1, 1), lm = new THREE.InstancedMesh(lump, solid(`varying vec3 vW,vN;void main(){mat4 M=modelMatrix*instanceMatrix;vec4 w=M*vec4(position,1.);vW=w.xyz;vN=mat3(M)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`, `${NOISE}${LIGHT}varying vec3 vW,vN;void main(){vec3 c=mix(vec3(.26,.21,.15),vec3(.44,.38,.30),noise(vW*3.))*(.7+.5*noise(vW*17.));gl_FragColor=vec4(air(lit(c,vW,normalize(vN),.9,.6,.01),vW),1.);}`), lumps.length), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  lumps.forEach(([x, y, d, s], i) => { Q.setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6)); lm.setMatrixAt(i, M.compose(V(x, y, -d), Q, V(s * (1 + .5 * r()), s * .8, s))); }); lm.frustumCulled = false; g.add(lm); shade(lm, 'hill');
  // vines and small olives
  const K = small ? .5 : 1, kinds = [tree(5, { leaves: 420 * K, tall: 2.6, thick: .16, spread: 1.6, up: .15 }), tree(13, { leaves: 1900 * K, tall: 3 })], spots = [];
  for (let i = 0; i < 9; i++) spots.push([0, 3.9 + (i % 3) * 1.05 + r() * .2, FLOOR, -(237.5 + Math.floor(i / 3) * 1.7 + r() * .3 + (i >= 6 ? .8 : 0)), r() * 6, .40 + .08 * r()]); for (let i = 0; i < 6; i++) spots.push([0, 12.2 + (i % 3) * 1.5, FLOOR, -(237.4 + Math.floor(i / 3) * 1.8), r() * 6, .42 + .06 * r()]);
  spots.push([1, 4.3, FLOOR, -243.8, 1, .95], [1, 13.6, FLOOR, -242.8, 3, 1.15], [1, -7.4, land(-7.4, 232), -232, 3, 1], [1, 16.6, land(16.6, 233), -233, 2, 1.2]);
  grove(g, kinds, spots, shade, 'hill');
  return { group: g, earth, stone: st };
}
