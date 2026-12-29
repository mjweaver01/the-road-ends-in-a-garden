// People. Those who stand by the road are modeled in src/figures/sculpt.py. He is never drawn: he has a body here only so that
// the light can throw his shadow on the stones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, solid, airy, set, clamp, NOISE, LIGHT, BILLBOARD_V, lin } from './kit.js';

import { PEOPLE } from './figures.js';

const FOLK_V = `attribute vec3 kin;attribute vec4 flame,way;attribute vec3 part;uniform float time;uniform vec3 neck;varying vec3 vW,vN,vL;varying vec3 vK;varying vec4 vF;varying vec2 vP;
void main(){vec3 q=position,n=normal;float ph=kin.x*41.+kin.y*17.;
 // the head turns a little now and then, and nobody stands quite still
 float w=part.z;if(w>0.){float t=(.16*sin(time*.23+ph)+.08*sin(time*.61+ph*2.))*w*way.x,c=cos(t),s=sin(t);mat2 R=mat2(c,-s,s,c);q-=neck;q.xz=R*q.xz;n.xz=R*n.xz;q+=neck;}
 float h=max(q.y,0.);q.x+=(sin(time*.55+ph)*.010+sin(time*1.9+ph)*.006*way.y)*h*way.x;q.z+=sin(time*.41+ph*1.3)*.007*h*way.x;float hem=max(0.,.75-q.y);q.z+=sin(time*3.1+ph+q.x*6.)*.045*hem*way.y;q.y+=.0025*sin(time*1.3+ph)*step(1.,q.y)*way.x;
 mat4 M=modelMatrix*instanceMatrix;vec4 W=M*vec4(q,1.);vW=W.xyz;vL=position;vK=kin;vP=part.xy;vN=mat3(M)*n;vF=vec4((modelMatrix*vec4(flame.xyz,1.)).xyz,flame.w);gl_Position=projectionMatrix*viewMatrix*W;}`;
const FOLK_F = `${NOISE}${LIGHT}uniform float time,own;varying vec3 vW,vN,vL;varying vec3 vK;varying vec4 vF;varying vec2 vP;
// wool and linen as they were: undyed, or dyed with walnut, madder, weld and indigo
vec3 wool(float k){return k<.16?vec3(.20,.115,.07):k<.30?vec3(.20,.068,.05):k<.44?vec3(.075,.10,.145):k<.56?vec3(.155,.135,.07):k<.70?vec3(.27,.175,.085):k<.84?vec3(.13,.125,.12):vec3(.30,.235,.165);}
vec3 linen(float k){return k<.45?vec3(.46,.39,.29):k<.7?vec3(.38,.28,.18):k<.88?vec3(.52,.47,.39):vec3(.25,.27,.29);}
void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float ao=vP.x,k=floor(vP.y+.5),white=step(1.5,vK.z),rough=.85;vec3 c;
 float yarn=noise(vL*vec3(150.,38.,150.)),blot=noise(vL*vec3(9.,5.,9.)+vK.x*30.);
 if(k<.5&&(vL.y<.022||abs(vL.y-.088)<.007||abs(vL.z-.085-vL.y*.3)<.009&&vL.y<.07))c=vec3(.13,.075,.04)*(.8+.4*yarn);
 else if(k<.5){c=mix(vec3(.50,.30,.19),vec3(.27,.145,.085),fract(vK.y*7.3));c=mix(c,c*vec3(1.12,.86,.80),.6*noise(vL*34.));rough=.6;}
 else if(k<1.5){c=mix(vec3(.045,.028,.02),vec3(.11,.062,.035),fract(vK.x*5.1));c=mix(c,vec3(.36,.34,.31),step(.5,fract(vK.z)));c*=.78+.44*noise(vL*vec3(60.,16.,60.));rough=.7;}
 else if(k<2.5){c=linen(vK.y)*(.84+.22*yarn)*(.9+.2*blot);float band=1.-smoothstep(.009,.012,abs(abs(vL.x)-.083));c=mix(c,wool(fract(vK.x*3.3+.21))*.8,band*step(.66,fract(vK.y*11.))*.8);}
 else if(k<3.5){c=wool(vK.x)*(.80+.30*yarn)*(.86+.28*blot);}
 else if(k<4.5)c=vec3(.20,.125,.07)*(.7+.6*noise(vL*vec3(60.,9.,60.)));
 else c=vec3(.66,.56,.38);
 if(white>.5){float l=dot(c,vec3(.4));c=k<.5?mix(c,vec3(.56,.36,.24),.7):k<1.5?mix(c,vec3(.13,.075,.045),.7):vec3(.88,.86,.81)*(.93+.07*yarn);}
 vec3 o=lit(c,vW,N,rough,ao*mix(.6,1.,smoothstep(.0,.9,vL.y)),k<.5?.03:.012);
 if(vF.w>0.){vec3 L=vF.xyz-vW;float d=length(L);float fl=.88+.12*sin(time*7.+vK.x*50.)*sin(time*4.3+vK.y*31.);o+=c*vec3(1.,.55,.2)*fl*vF.w*max(dot(N,L/d)*.75+.25,0.)*mix(ao,1.,.4)*1.7/(.10+d*d*2.4);if(k>4.5)o+=vec3(1.,.5,.16)*vF.w*.5*smoothstep(.10,.0,d);}
 vec3 E=normalize(eye-vW);o+=c*own*white*(.52+.34*N.y+.22*N.z)*mix(.30,1.,ao)*mix(1.,.42,step(k,1.5))+vec3(1.,.95,.86)*own*white*.45*pow(1.-max(dot(N,E),0.),2.5);
 gl_FragColor=vec4(air(o,vW),1.);}`;

// ---------- the figures ----------
const made = {};
export function figure(who) {
  if (made[who]) return made[who]; const f = PEOPLE[who], raw = Uint8Array.from(atob(f.data), c => c.charCodeAt(0)), b = raw.buffer, n = f.v, q = new Uint16Array(b, 0, n * 3), N = new Int8Array(b, n * 6, n * 3), X = new Uint8Array(b, n * 9, n * 2), at = n * 11 + (n * 5 % 2);
  const P = new Float32Array(n * 3), D = new Float32Array(n * 3), K = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) { const k = i % 3; P[i] = f.lo[k] + q[i] / 65535 * (f.hi[k] - f.lo[k]); D[i] = N[i] / 127; }
  for (let i = 0; i < n; i++) { const u = clamp((P[i * 3 + 1] - f.neck[1] + .03) / .10); K[i * 3] = X[i * 2] / 255; K[i * 3 + 1] = X[i * 2 + 1]; K[i * 3 + 2] = X[i * 2 + 1] === 4 ? 0 : u * u * (3 - 2 * u); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(D, 3)); g.setAttribute('part', new THREE.BufferAttribute(K, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b.slice(at, at + f.t * 6)), 1)); return made[who] = g;
}
// where each of them would hold a candle, and where a torch
const HOLD = { walker: [-.100, 1.415, .335], woman: [.005, 1.335, .262], man: [.075, 1.285, .272], child: [.145, 1.215, .275], grief: [-.02, 1.52, .27], elder: null, angel: null }, TORCH = [-.105, 2.02, .36];
const RODS = { candle: [.0095, .17, 5], torch: [.021, 1.05, 4] };
function rod(kind) { const [r, h, k] = RODS[kind], g = new THREE.CylinderGeometry(r * .8, r, h, 7).toNonIndexed(); g.translate(0, -h / 2, 0); if (kind === 'torch') g.rotateX(.10); g.deleteAttribute('uv'); const n = g.attributes.position.count, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([1, k, 0], i * 3); g.setAttribute('part', new THREE.BufferAttribute(p, 3)); return g; }

const clean = g => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
const lathe = (pts, seg = 14, n = 18) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p)).reverse()).getPoints(n), seg);
export function person({ arms = 'fold', seated = false, bow = 0 } = {}) {
  const parts = [];
  if (seated) { const b = lathe([[0, 1.02], [.07, 1.01], [.14, .975], [.215, .92], [.25, .80], [.25, .60], [.27, .42], [.30, .30]]); b.scale(1, 1, .74); parts.push(b); const lap = new THREE.CapsuleGeometry(.17, .30, 4, 10); lap.rotateX(Math.PI / 2); lap.scale(1.25, .9, 1); lap.translate(0, .46, .24); parts.push(lap); const shin = lathe([[.02, .60], [.16, .56], [.20, .40], [.22, .2], [.27, .02], [.25, 0]]); shin.scale(1.05, 1, .72); shin.translate(0, 0, .46); parts.push(shin); }
  else { const b = lathe([[0, 1.50], [.07, 1.49], [.13, 1.455], [.205, 1.40], [.245, 1.30], [.252, 1.14], [.245, .9], [.27, .6], [.315, .3], [.37, .02], [.35, 0]]); b.scale(1, 1, .72); parts.push(b); }
  const dy = seated ? -.48 : 0;
  const head = new THREE.SphereGeometry(.105, 12, 9); head.scale(.92, 1.2, 1.02); head.translate(0, 1.625, .02);
  const drape = lathe([[.02, 1.80], [.080, 1.785], [.130, 1.725], [.148, 1.63], [.138, 1.54], [.150, 1.46], [.225, 1.365], [.258, 1.25]], 14, 14); drape.scale(1, 1, .9); drape.translate(0, 0, -.022);
  const h = mergeGeometries([clean(head), clean(drape)]); if (bow) { h.translate(0, -1.42, 0); h.rotateX(bow); h.translate(0, 1.42, .02); } h.translate(0, dy, 0); parts.push(h);
  for (const d of [1, -1]) { const g = new THREE.CapsuleGeometry(.054, .25, 3, 8); if (arms === 'fold') { g.rotateX(2.25); g.rotateY(-d * .5); g.translate(d * .125, 1.12 + dy, .19); } else { g.rotateX(.12); g.translate(d * .235, 1.12 + dy, .03); } parts.push(g); }
  const g = mergeGeometries(parts.map(clean)); g.computeBoundingSphere(); return g;
}
/** A gathering. Each one: { who, p: [x, y, z], face: angle, k: size, light: 0 or how bright a candle, white, old, moves: 0 to 1, rod } */
export function gather(parent, list, r, shade, setName) {
  const root = new THREE.Group(), kinds = {}; parent.add(root); list.forEach(f => { f.a ??= r(); f.b ??= r(); f.moves ??= 0; f.still ??= 1; (kinds[f.who] ??= []).push(f); if (f.rod) (kinds[f.rod] ??= []).push(f); });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), tip = V(0, 0, 0), sets = Object.entries(kinds).map(([who, fs]) => {
    const n = fs.length, isRod = who in RODS, g = isRod ? rod(who) : figure(who).clone(), kin = new Float32Array(n * 3), way = new Float32Array(n * 4), fa = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    fs.forEach((f, i) => { kin.set([f.a, f.b, (f.white ? 2 : 0) + (f.old ? .6 : 0)], i * 3); way.set([isRod ? 0 : f.still, f.moves, 0, 0], i * 4); });
    g.setAttribute('kin', new THREE.InstancedBufferAttribute(kin, 3)); g.setAttribute('way', new THREE.InstancedBufferAttribute(way, 4)); g.setAttribute('flame', fa);
    const m = new THREE.InstancedMesh(g, solid(FOLK_V, FOLK_F, { own: { value: 0 }, neck: { value: V(...(isRod ? [0, 0, 0] : PEOPLE[who].neck)) } }), n); m.frustumCulled = false; root.add(m); if (shade) shade(m, setName); return { m, fs, fa, isRod };
  });
  const place = () => { for (const f of list) { const h = f.rod === 'torch' ? TORCH : HOLD[f.who]; if (h && (f.light || f.rod)) f.tip = tip.set(...h).multiplyScalar(f.k).applyAxisAngle(Y, f.face).add(V(...f.p)).toArray(); }
    for (const { m, fs, fa, isRod } of sets) { fs.forEach((f, i) => { Q.setFromAxisAngle(Y, f.face); m.setMatrixAt(i, M.compose(V(...(isRod ? f.tip : f.p)), Q, V(f.k * (isRod ? 1 : .96 + .08 * f.a), f.k, f.k))); if (f.light && f.tip) fa.setXYZW(i, ...f.tip, f.light); }); m.instanceMatrix.needsUpdate = true; fa.needsUpdate = true; } };
  // where they touch the ground it is darker
  let under = null; if (!list[0].white) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); under = new THREE.InstancedMesh(g, airy(`varying vec2 p;void main(){p=position.xz*2.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}`, `varying vec2 p;void main(){float r=dot(p,p);gl_FragColor=vec4(0.,0.,0.,.62*pow(max(1.-r,0.),1.6));}`, {}, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), list.length); under.frustumCulled = false; under.renderOrder = 3; root.add(under); }
  const placeAll = () => { place(); if (under) { list.forEach((f, i) => { Q.setFromAxisAngle(Y, f.face); tip.set(...f.p); tip.y = (f.ground ?? f.p[1]) + .012; under.setMatrixAt(i, M.compose(tip, Q, V(.72 * f.k, 1, .80 * f.k))); }); under.instanceMatrix.needsUpdate = true; } };
  placeAll(); return { mesh: root, list, place: placeAll, set(k, v) { for (const { m } of sets) set(m, k, v); } };
}

/** Small flames, one for each place: candles, lamps and torches. */
export function flames(parent, n, size, col = '#ffb35c') {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); g.setAttribute('at', at); g.instanceCount = n;
  const m = new THREE.Mesh(g, airy(`attribute vec4 at;uniform float size;varying vec2 p;varying float vS,vA;void main(){p=position.xy;vS=fract(at.x*3.7+at.z*1.3);vA=at.w;vec4 c=viewMatrix*vec4(at.xyz,1.);c.xy+=p*size*vec2(1.,1.35)+vec2(0.,size*.55);gl_Position=projectionMatrix*c;}`,
    `${NOISE}uniform vec3 col;uniform float alpha,time;varying vec2 p;varying float vS,vA;void main(){float t=time*1.7+vS*40.;vec2 q=p*vec2(1.,1.);float h=q.y*.5+.5;q.x+=(noise(vec3(vS*9.,h*2.2-t,t*.3))-.5)*.55*h;float w=.30*sqrt(max(h-.12,0.))*(1.-smoothstep(.35,.98,h)*1.0);float f=smoothstep(w,w*.25,abs(q.x))*step(.12,h)*(1.-smoothstep(.6,.97,h));
     float core=smoothstep(w*.7,0.,abs(q.x))*(1.-smoothstep(.25,.7,h))*step(.12,h);float halo=exp(-dot(p*vec2(1.,.8),p*vec2(1.,.8))*4.5)*.10*(1.-smoothstep(.6,1.,length(p)));vec3 c=col*(f*2.6+halo)+vec3(1.,.86,.62)*core*4.5;gl_FragColor=vec4(c*alpha*vA,0.);}`, { col: { value: lin(col) }, size: { value: size }, alpha: { value: 1 } }));
  m.frustumCulled = false; m.renderOrder = 7; parent.add(m);
  return { mesh: m, set(i, x, y, z, a) { at.setXYZW(i, x, y, z, a); at.needsUpdate = true; }, alpha(a) { set(m, 'alpha', a); m.visible = a > .003; } };
}

/** The one we follow, and the one who helps him. Only the shadow pass ever sees them. */
export function walker(shade) {
  const root = new THREE.Group(), body = new THREE.Group(), wood = new THREE.Group(), other = new THREE.Group(), man = person({ arms: 'fold' });
  const m = new THREE.Mesh(man), box = (w, h, d) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d));
  const bare = lathe([[.02, 1.80], [.085, 1.77], [.115, 1.66], [.10, 1.54], [.07, 1.49], [.19, 1.42]], 12, 10); body.add(m, new THREE.Mesh(bare)); root.add(body);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .42, 3, 8)); arm.rotation.set(2.1, 0, .35); arm.position.set(.24, 1.42, .16); body.add(arm);
  const up = box(.17, 3.9, .15), ac = box(2.15, .18, .16); up.position.y = -.75; wood.add(up, ac); root.add(wood);
  const o = new THREE.Mesh(man); o.rotation.y = .1; other.add(o); const arm2 = arm.clone(); other.add(arm2); root.add(other);
  shade(root, 'all');
  return {
    root,
    /** at a point, facing angle; fall 0..1; wood 0..1 how far the beam is lifted; help 0..1; plain: without the cross */
    pose({ p, face, fall = 0, lift = 1, help = 0, cross = true, step = 0, there = true }) {
      root.visible = there; if (!there) return; root.position.copy(p); root.rotation.y = face;
      const sway = Math.sin(step) * .035; body.rotation.set(.16 * lift * (cross ? 1 : 0) + 1.0 * fall, 0, sway); body.position.set(0, .05 * Math.abs(Math.cos(step)) * (1 - fall) - .42 * fall, -.10 * fall);
      wood.visible = cross; const low = 1 - lift; // the crossing rests on the shoulder and the foot drags behind, until someone lifts it
      const y = (1.50 - 1.0 * fall) * lift + .14 * low + .04 * Math.abs(Math.cos(step)) * lift, foot = .1 + .95 * help * (1 - fall), tilt = Math.asin(Math.max(-1, Math.min(1, (y - foot) / 2.62)));
      wood.position.set(-.26 - .5 * low, y, .06 + .25 * fall); wood.rotation.set(Math.PI / 2 - tilt, 0, sway * .6 + .05 * fall);
      other.visible = help > .01; other.position.set(-.30 - (1 - help) * 2.3, .04 * Math.abs(Math.sin(step)), -1.75); other.rotation.set(.12, -(1 - help) * .8, 0);
    }
  };
}
