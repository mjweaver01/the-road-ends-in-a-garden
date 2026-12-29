// The three crosses on the rock, those who stood there, the city wall behind them, and the stones that came down.
// He is only a shape here, dark against the light: there is no face, and no wound.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, dice, solid, airy, set, NOISE, LIGHT, clamp, lerp, ease } from './kit.js';
import { Mason, stone, STONE_V } from './mason.js';
import { figure, gather } from './folk.js';
import { ROCK, FLOOR, land } from './hill.js';

const WOOD_F = `${NOISE}${LIGHT}varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){vec3 c=vec3(.10,.07,.05)*(.6+.8*noise(vW*vec3(20.,3.,20.)));gl_FragColor=vec4(air(lit(c,vW,normalize(vN),.9,.5,.0),vW),1.);}`;
// the head goes down on the neck
const SHAPE_V = `attribute vec3 part;uniform float bow;uniform vec3 neck;varying vec3 vW,vN;varying float head;void main(){vec3 q=position,n=normal;head=step(neck.y,position.y)*step(abs(position.x),.17);float w=part.z*(1.-smoothstep(.17,.23,abs(q.x)));float a=.12*w+.40*bow*w,b=(.10+.46*bow)*w;q-=neck;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a)),Z=mat2(cos(b),sin(b),-sin(b),cos(b));q.yz=R*q.yz;n.yz=R*n.yz;q.xy=Z*q.xy;n.xy=Z*n.xy;q+=neck;q.y-=.012*bow*(1.-smoothstep(.0,1.5,abs(q.y-1.2)));vec4 W=modelMatrix*vec4(q,1.);vW=W.xyz;vN=mat3(modelMatrix)*n;gl_Position=projectionMatrix*viewMatrix*W;}`;
const SHAPE_F = `${NOISE}${LIGHT}uniform float rim;varying vec3 vW,vN;varying float head;void main(){vec3 N=normalize(vN),E=normalize(eye-vW);vec3 c=vec3(.052,.036,.028)*(.8+.4*noise(vW*30.));vec3 o=lit(c,vW,N,.9,.6,.0);float f=pow(1.-max(dot(N,E),0.),4.5)*(1.-.8*head);o+=vec3(1.,.72,.46)*rim*f*(.35+.65*max(N.y,0.))+(skyCol*.55+glow*.20)*f*(.25+.75*max(N.y,0.));gl_FragColor=vec4(air(o,vW),1.);}`;

export function cross(parent, shade, maps) {
  const g = new THREE.Group(), wm = solid(STONE_V, WOOD_F), top = FLOOR + ROCK.top - .35, cz = -ROCK.d; parent.add(g);
  const bare = q => { const n = q.toNonIndexed(), c = n.attributes.position.count; n.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(c * 4).fill(1), 4)); return n; }, box = (w, h, d, x, y, z) => { const q = new THREE.BoxGeometry(w, h, d); q.translate(x, y, z); return bare(q); };
  const put = (o, cast = true) => { o.frustumCulled = false; g.add(o); if (cast) shade(o, 'hill'); return o; };
  // the cross in the middle, with the board that Pilate had written over it (John 19:19)
  const wood = new THREE.Mesh(mergeGeometries([box(.17, 4.2, .17, 0, 1.85, 0), box(2.36, .16, .17, 0, 3.12, .03), box(.50, .26, .04, 0, 3.72, -.10)]), wm); wood.position.set(ROCK.x, top, cz); put(wood);
  const body = (who, x, y, z, turn) => { const m = new THREE.Mesh(figure(who), solid(SHAPE_V, SHAPE_F, { bow: { value: 0 }, rim: { value: 0 }, neck: { value: V(0, 1.44, .02) } }, { side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.y = Math.PI + turn; return put(m); };
  const he = body('cross', ROCK.x, top + 3.12 - 1.90, cz - .125, 0);
  // the two others, lower down on the rock
  for (const [who, x, d, h, up, a] of [['right', 4.5, 219.4, 2.95, 1.88, -.16], ['left', -4.6, 219.8, 3.05, 1.96, .14]]) { const y = land(x, d) - .1, w = new THREE.Mesh(mergeGeometries([box(.15, h + .75, .15, 0, (h + .75) / 2 - .2, 0), box(2.0, .14, .15, 0, h, .03)]), wm); w.position.set(x, y, -d); w.rotation.y = a; put(w); body(who, x - Math.sin(a) * .14, y + h + .05 - up, -d - Math.cos(a) * .14, a); }
  // the last light: one thin line down the outline of it
  const edge = put(new THREE.Mesh(new THREE.PlaneGeometry(5, 7), airy(`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `uniform float alpha;varying vec2 p;float bx(vec2 q,vec2 h){vec2 d=abs(q)-h;return length(max(d,0.))+min(max(d.x,d.y),0.);}void main(){float x=p.x-.09;float d=abs(x);float a=(exp(-d*190.)*1.2+exp(-d*16.)*.05)*smoothstep(-2.1,-.6,p.y)*(1.-smoothstep(1.7,2.15,p.y));float e=abs(p.y-1.30);a+=(exp(-e*190.)*.62+exp(-e*16.)*.03)*(1.-smoothstep(1.,1.27,abs(p.x)));gl_FragColor=vec4(vec3(1.,.72,.46)*a*alpha,0.);}`, { alpha: { value: 0 } })), false); edge.position.set(ROCK.x, top + 1.9, cz - .095); edge.rotation.y = Math.PI; edge.renderOrder = 6;

  // ---- "Now there stood by the cross of Jesus his mother, and his mother's sister, Mary the wife of Cleophas, and Mary Magdalene" (John 19:25), and John ----
  const r = dice(77), stood = (who, x, d, face, k, a, b) => ({ who, p: [x, land(x, d) + .01, -d], face, k, light: 0, a, b });
  const those = gather(parent, [stood('grief', -1.75, 226.5, .30, .97, .36, .8), stood('man', -1.12, 226.95, .10, 1.0, .31, .3), stood('woman', -2.55, 226.7, .42, .95, .12, .5), stood('grief', 1.95, 226.8, -.34, .96, .72, .2)], r, shade, 'hill');

  // ---- the city wall, not far off: "the place where Jesus was crucified was nigh to the city" (John 19:20) ----
  const m = new Mason((d, y, x) => [x, y, -d]), base = FLOOR - 1, T = [1, .97, .92, .8];
  m.box(183.4, base, -64, 185.2, base + 9.4, 64, T); for (let x = -63; x < 63; x += 2.3) m.box(184.5, base + 9.4, x, 185.2, base + 10.5, x + 1.3, T); for (const x of [-34, -9, 15, 41]) { m.box(182.6, base, x, 187.0, base + 11.6, x + 5.4, T); for (let k = 0; k < 3; k++) m.box(186.3, base + 11.6, x + .1 + k * 1.95, 187.0, base + 12.6, x + 1.3 + k * 1.95, T); }
  const wall = put(new THREE.Mesh(m.geometry(), stone(maps.wall || maps.rock, 1)), false);

  // ---- stones that break off when the ground shakes, and roll to the foot of the rock ----
  const N = 18, lump = new THREE.IcosahedronGeometry(1, 0), rocks = new THREE.InstancedMesh(lump, solid(`varying vec3 vW,vN;void main(){mat4 M=modelMatrix*instanceMatrix;vec4 w=M*vec4(position,1.);vW=w.xyz;vN=mat3(M)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`, `${NOISE}${LIGHT}varying vec3 vW,vN;void main(){vec3 c=mix(vec3(.26,.21,.15),vec3(.44,.38,.30),noise(vW*5.))*(.7+.5*noise(vW*19.));gl_FragColor=vec4(air(lit(c,vW,normalize(vN),.9,.6,.01),vW),1.);}`), N), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); put(rocks, false);
  const fall = Array.from({ length: N }, (_, i) => { const a = -1.1 + 2.2 * r(), d0 = ROCK.d + .8 + 1.4 * r(), x0 = -.8 + 1.6 * r(), len = 2.6 + 2.6 * r(); return { x0, d0, x1: x0 + Math.sin(a) * len, d1: d0 + Math.cos(a) * len, s: .05 + .11 * r() ** 2, wait: .10 + .55 * r(), spin: 3 + 5 * r(), a: r() * 6 }; });
  const drop = k => fall.forEach((f, i) => { const t = clamp((k - f.wait) / .38), u = 1 - (1 - t) * (1 - t), x = lerp(f.x0, f.x1, u), d = lerp(f.d0, f.d1, u), y = land(x, d), hop = .22 * Math.abs(Math.sin(u * 9 + f.a)) * (1 - u); Q.setFromEuler(E.set(f.a + f.spin * u, f.a * 2, f.spin * u * .6)); const z = t > 0 ? f.s : .0001; rocks.setMatrixAt(i, M.compose(V(x, y + f.s * .55 + hop, -d), Q, V(z * 1.25, z * .85, z))); rocks.instanceMatrix.needsUpdate = true; });
  drop(0); let was = 0;
  return {
    frame(s, k) {
      g.visible = s > 13.02 && s < 18; those.mesh.visible = s > 13.5 && s < 18; wall.visible = s > 13.45; if (!g.visible) return;
      const o = k('outline'); set(edge, 'alpha', o); edge.visible = o > .003; set(he, 'rim', o * .6); set(he, 'bow', k('bow'));
      const f = k('rent'); rocks.visible = f > 0; if (f !== was) { drop(f); was = f; }
    }
  };
}
