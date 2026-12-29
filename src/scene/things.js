// The things you pass: the crown of thorns, the cloth, what the market sells, the small green tree and the coat.
import * as THREE from 'three';
import { drape, boulderAt } from './drape.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { V, dice, solid, airy, set, NOISE, LIGHT, clamp } from './kit.js';
import { at, half, turn } from './way.js';
import { Mason, plain, STONE_V } from './mason.js';
import { tree, grove } from './garden.js';
import { ROCK, FLOOR, land } from './hill.js';

const TWIG_F = `${NOISE}${LIGHT}varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){vec3 c=mix(vec3(.060,.034,.018),vec3(.20,.125,.066),noise(vW*vec3(60.,60.,60.)))*vT.rgb;gl_FragColor=vec4(air(lit(c,vW,normalize(vN),.6,.7,.06),vW),1.);}`;
export function things(parent, shade, maps, { goods, small }) {
  const r = dice(29), add = (g, m, set_) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; parent.add(o); if (set_) shade(o, set_); return o; };
  const bare = (g, k = 1) => { const n = g.index ? g.toNonIndexed() : g, c = n.attributes.position.count; for (const a of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(a)) n.deleteAttribute(a); n.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(c * 4).fill(1).map((_, i) => i % 4 === 3 ? 1 : k), 4)); return n; };
  // ---- the crown: long twigs wound round one another, with thorns ----
  const parts = []; for (let k = 0; k < 7; k++) { const ph = r() * 6.28, pts = Array.from({ length: 41 }, (_, i) => { const a = i / 40 * 6.2832 * (1 + (k % 2) * .0), w = a * (3 + k % 3) + ph, R = .118 + .017 * Math.cos(w) + .004 * r(); return V(Math.cos(a) * R, .016 * Math.sin(w) + .006 * (r() - .5) + .004 * k, Math.sin(a) * R * 1.12); }), c = new THREE.CatmullRomCurve3(pts, true); parts.push(bare(new THREE.TubeGeometry(c, 90, .0052 + .0016 * r(), 5, true)));
    for (let i = 0; i < 13; i++) { const t = r(), p = c.getPoint(t), out = V(p.x, 0, p.z).normalize().multiplyScalar(r() < .62 ? 1 : -.7).add(V(r() - .5, (r() - .3) * 1.1, r() - .5)).normalize(), L = .030 + .034 * r(), g = new THREE.ConeGeometry(.0034, L, 5); g.translate(0, L / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), out)); g.translate(p.x, p.y, p.z); parts.push(bare(g, 1.5)); } }
  const crown = add(mergeGeometries(parts), solid(STONE_V, TWIG_F)); { const p = at(26.78, .74, .872); crown.position.copy(p); crown.rotation.set(.10, .5 - turn(26.78), .06); crown.scale.setScalar(1.22); shade(crown, 'court'); }

  // ---- the white cloth on a line across the lane: nothing is drawn on it ----
  const cg = new THREE.PlaneGeometry(1, 1, 26, 30), cd = 119.4, cp = at(cd, .34, 0);
  const cloth = new THREE.Mesh(cg, solid(`uniform float time,stir;varying vec3 vW,vN;varying vec2 q;vec3 hang(vec2 p){float y=(.5-p.y);float x=p.x*1.25;float f=.055*sin(x*15.+1.)+.03*sin(x*31.+2.);float b=stir*(.16*sin(time*.9+y*2.2+x*2.)+.05*sin(time*2.1+y*5.));return vec3(x+.03*sin(y*3.+1.)*y,-y*1.75+.05*x*x*4.,f*(.35+.65*y)+b*y);}void main(){vec3 p=hang(position.xy),a=hang(position.xy+vec2(.01,0.)),b=hang(position.xy+vec2(0.,.01));vN=mat3(modelMatrix)*normalize(cross(a-p,b-p));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;q=position.xy;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `${NOISE}${LIGHT}varying vec3 vW,vN;varying vec2 q;void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float th=.97+.03*sin(q.x*900.)*sin(q.y*1400.);vec3 c=vec3(.84,.80,.72)*th*(.92+.14*noise(vec3(q*9.,1.)));vec3 o=lit(c,vW,N,.9,.95,.0);vec3 M=-N;float nl=max(dot(M,sunDir),0.);o+=c*sunCol*nl*sunlit(vW,M)*.42;gl_FragColor=vec4(air(o,vW),1.);}`, { stir: { value: 1 } }, { side: THREE.DoubleSide })); cloth.position.copy(cp).add(V(0, 3.42, 0)); cloth.frustumCulled = false; cloth.rotation.y = -turn(cd); parent.add(cloth);
  const rope = []; { const w = half(cd) + .1, a = at(cd, -w, 3.62), b = at(cd, w, 3.66), n = 16, c = new THREE.CatmullRomCurve3(Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n).add(V(0, -.24 * (1 - (i / n * 2 - 1) ** 2), 0)))); rope.push(bare(new THREE.TubeGeometry(c, 30, .012, 5))); } add(mergeGeometries(rope), solid(STONE_V, TWIG_F));
  const shadeCloth = new Mason(); shadeCloth.quad([-.62, -1.75, 0], [.62, -1.75, 0], [.62, 0, 0], [-.62, 0, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, 1, 1, 1]); { const o = new THREE.Mesh(shadeCloth.geometry()); o.position.copy(cloth.position); o.rotation.y = cloth.rotation.y; shade(o, 'first'); }

  // ---- the market: sacks, baskets, hanging lamps ----
  const m = new Mason(), sack = (p, R, h, col) => { const n = 14, ring = (t, k) => Array.from({ length: n }, (_, j) => { const a = j / n * 6.2832; return [p.x + Math.cos(a) * R * k * (1 + .04 * Math.sin(a * 5)), p.y + h * t, p.z + Math.sin(a) * R * k]; }), L = [[0, .92], [.35, 1.08], [.8, 1], [.94, 1.07], [1, 1.02], [.94, .92]].map(q => ring(...q)), S = [.34, .26, .16]; for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n; m.quad(L[i][j], L[i][k], L[i + 1][k], L[i + 1][j], [[j * .07, i * .1], [j * .07 + .07, i * .1], [j * .07 + .07, i * .1 + .1], [j * .07, i * .1 + .1]], [...S, .4 + .1 * i]); } const top = [p.x, p.y + h * 1.18, p.z], e = L.at(-1); for (let j = 0; j < n; j++) m.quad(e[j], e[(j + 1) % n], top, top, [[.02, .02], [.02, .02], [.02, .02], [.02, .02]], [...col, .85]); };
  for (const [p, R, h, col] of goods) sack(V(...p), R, h, col);
  const wares = add(m.geometry(), plain(), 'second');
  // ---- the one green thing in the street ----
  const pot = new THREE.LatheGeometry([[.0, 0], [.17, 0], [.23, .16], [.25, .30], [.21, .42], [.24, .47], [.21, .47], [.19, .41], [0, .41]].map(p => new THREE.Vector2(...p)), 20), pp = at(157.4, half(157) - .85, 0); const potM = add(bare(pot), solid(STONE_V, `${NOISE}${LIGHT}varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec3 c=vec3(.36,.155,.075)*(.75+.5*noise(vW*11.));gl_FragColor=vec4(air(lit(c,vW,N,.7,.7,.03),vW),1.);}`)); potM.position.copy(pp); shade(potM, 'first');
  const sap = tree(9, { leaves: small ? 260 : 460, tall: 2.6, thick: .10, spread: .8 }); const green = new THREE.Group(); parent.add(green); grove(green, [sap], [[0, pp.x, pp.y + .40, pp.z, .4, .62]], shade, 'first');
  const lushG = green.children[1]; lushG.material = lushG.material.clone(); for (const k in lushG.material.uniforms) if (k !== 'lush') lushG.material.uniforms[k] = green.children[0].material.uniforms[k] ?? lushG.material.uniforms[k]; lushG.material.uniforms.lush = { value: 1.35 };

  // ---- the coat, folded on the rock: "the coat was without seam, woven from the top throughout" (John 19:23) ----
  const kd = 208, kx = .78, ky = land(kx, kd), bl = new THREE.SphereGeometry(1, 40, 28), q = bl.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), f = boulderAt(x, y, z); q.setXYZ(i, x * f, y * f, z * f); } bl.computeVertexNormals(); const block = add(bare(bl), solid(STONE_V, `${NOISE}${LIGHT}uniform sampler2D mapA;varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){vec4 A=texture2D(mapA,vW.xz*.3+vW.y*.2);vec3 c=A.rgb*A.rgb*(.8+.4*noise(vW*3.));gl_FragColor=vec4(air(lit(c,vW,normalize(vN),.9,.8,.02),vW),1.);}`, { mapA: { value: maps.rock[0] } })); block.position.set(kx, ky + .13, -kd); shade(block, 'hill');
  const coat = add(bare(drape()), solid(STONE_V, `${NOISE}${LIGHT}varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float weave=noise(vec3(vU*vec2(170.,420.),2.)),band=1.-smoothstep(.013,.016,abs(abs(vU.x-.5)-.235)),hem=1.-smoothstep(.016,.02,abs(vU.y-.93));vec3 c=mix(vec3(.47,.41,.335),vec3(.62,.56,.47),noise(vec3(vU*vec2(9.,30.),1.)))*(.86+.24*weave);c=mix(c,vec3(.20,.045,.050),max(band,hem)*.85);gl_FragColor=vec4(air(lit(c,vW,N,.95,.8,.0),vW),1.);}`, {}, { side: THREE.DoubleSide })); coat.position.copy(block.position); coat.scale.setScalar(1.22); block.scale.setScalar(1.22); coat.rotation.y = 0; shade(coat, 'hill');

  // the linen in one man's arms, and the jars of myrrh and aloes
  const roll = new THREE.CapsuleGeometry(.105, .42, 6, 14), rp = roll.attributes.position; for (let i = 0; i < rp.count; i++) { const x = rp.getX(i), y = rp.getY(i), z = rp.getZ(i), k = 1 + .07 * Math.sin(y * 24 + Math.atan2(z, x) * 2); rp.setXYZ(i, x * k, y, z * k * .8); } roll.computeVertexNormals(); roll.rotateZ(Math.PI / 2); const linenM = add(bare(roll), plain()); { const t = linenM.geometry.attributes.tint, u = linenM.geometry.attributes.uv; for (let i = 0; i < t.count; i++) { t.setXYZW(i, .92, .87, .78, .8); u.setXY(i, .08, u.getY(i)); } } linenM.position.set(9.72, FLOOR + 1.16, -243.86); linenM.rotation.y = -.7;
  const jar = [[0, 0], [.09, 0], [.17, .12], [.19, .27], [.14, .41], [.07, .47], [.075, .53], [.10, .56], [.06, .56], [0, .50]].map(p => new THREE.Vector2(...p)); for (const [x, z, k] of [[7.25, -244.9, 1], [7.62, -245.05, .8]]) { const o = add(bare(new THREE.LatheGeometry(jar, 20)), potM.material, null); o.position.set(x, FLOOR, z); o.scale.setScalar(k); o.updateMatrix(); shade(o, 'hill'); }
  return {
    frame(s, t, g) {
      wares.visible = s > 8.8 && s <= 11.98;
      crown.visible = s > 2.8 && s < 4.1; cloth.visible = s > 7.2 && s < 9.2; set(cloth, 'stir', .25 + .75 * clamp(1 - Math.abs(s - 8.5) * 2.2)); green.visible = potM.visible = s > 9.8 && s < 11.3; coat.visible = s > 13 && s < 14.1; block.visible = s > 11.9 && s < 16; linenM.visible = s > 18;
    }
  };
}
