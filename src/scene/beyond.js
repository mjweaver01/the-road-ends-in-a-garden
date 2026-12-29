// The last street in the Bible: a gate that is never shut, a pure river, and the tree of life on either side of it
// (Revelation 21:25 and 22:1-3).
import * as THREE from 'three';
import { V, dice, solid, airy, set, NOISE, LIGHT, clamp } from './kit.js';
import { Mason, stone } from './mason.js';
import { tree, grove } from './garden.js';

export function beyond(scene, shade, maps, { small }) {
  const g = new THREE.Group(), r = dice(23); scene.add(g); const f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k), pl = (u, y, x) => [x, y, -u];
  // ---- the open gate ----
  const w = new Mason(pl), W = 4.2, B = [1.28, 1.24, 1.16]; const wallC = a => [...B, a];
  for (const s of [-1, 1]) { w.box(60, -.5, s > 0 ? W : -34, 62, 5.2, s > 0 ? 34 : -W, wallC(.9)); w.box(59.4, -.5, s > 0 ? W - .1 : -W - 2.4, 62.6, 7.4, s > 0 ? W + 2.4 : -W + .1, wallC(.95)); for (let x = W + 3; x < 33; x += 1.9) w.box(60, 5.2, s > 0 ? x : -x - 1, 62, 6, s > 0 ? x + 1 : -x, wallC(1)); }
  const N = 20, pt = j => { const t = j / N * Math.PI; return [-Math.cos(t) * W, 4.6 + Math.sin(t) * 3.4]; };
  for (let j = 0; j < N; j++) { const p = pt(j), q = pt(j + 1), k = 1 + .9 / 4.2, P = [p[0] * k, 4.6 + (p[1] - 4.6) * 1.28], Q = [q[0] * k, 4.6 + (q[1] - 4.6) * 1.28]; w.quad([59.6, p[1], p[0]], [59.6, q[1], q[0]], [59.6, Q[1], Q[0]], [59.6, P[1], P[0]], [[j * .5, 0], [j * .5 + .5, 0], [j * .5 + .5, .9], [j * .5, .9]], wallC(.95)); w.quad([59.6, p[1], p[0]], [62.4, p[1], p[0]], [62.4, q[1], q[0]], [59.6, q[1], q[0]], [[0, j * .5], [2.8, j * .5], [2.8, j * .5 + .5], [0, j * .5 + .5]], wallC(.6)); w.quad([59.6, P[1], P[0]], [59.6, Q[1], Q[0]], [62.4, Q[1], Q[0]], [62.4, P[1], P[0]], [[0, j * .5], [0, j * .5 + .5], [2.8, j * .5 + .5], [2.8, j * .5]], wallC(1)); }
  const wg = w.geometry(), wm = new THREE.Mesh(wg, stone(maps.wall, .7)); wm.frustumCulled = false; g.add(wm); shade(wg, 'garden', 'last');
  // ---- the street of gold, "as it were transparent glass" (21:21), on both sides of the water ----
  const p = new Mason(pl); for (const s of [-1, 1]) for (let u = 58; u < 150; u += 4) p.quad([u, .02, s * 1.55], [u, .02, s * 5.4], [u + 4, .02, s * 5.4], [u + 4, .02, s * 1.55], [[1.55 * s, u], [5.4 * s, u], [5.4 * s, u + 4], [1.55 * s, u + 4]], [1.75, 1.35, .72, 1]); const pm = new THREE.Mesh(p.geometry(), stone(maps.pave, .5)); pm.material.uniforms.wet.value = .85; pm.frustumCulled = false; g.add(pm);
  const kerb = new Mason(pl); for (const s of [-1, 1]) for (let u = 60; u < 150; u += 3) kerb.box(u, -.3, s > 0 ? 1.4 : -1.66, u + 2.96, .12, s > 0 ? 1.66 : -1.4, wallC(1)); const km = new THREE.Mesh(kerb.geometry(), stone(maps.wall, .6)); km.frustumCulled = false; g.add(km);
  // ---- the river, "clear as crystal" ----
  const river = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 92, 1, 1), solid(`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, `${NOISE}${LIGHT}uniform float time;varying vec3 vW;void main(){vec2 p=vW.xz*vec2(1.6,.8);float t=time*.9;vec2 r=vec2(noise(vec3(p*2.1-vec2(0.,t),t*.3)),noise(vec3(p*2.1+vec2(7.,-t),t*.3)))-.5;r+=.5*(vec2(noise(vec3(p*6.-vec2(0.,t*2.),t*.6)),noise(vec3(p*6.+vec2(3.,-t*2.),t*.6)))-.5);vec3 N=normalize(vec3(r.x*.34,1.,r.y*.34)),D=normalize(vW-eye),R=reflect(D,N);R.y=abs(R.y);float f=.10+.9*pow(1.-max(dot(-D,N),0.),4.);
    vec3 c=mix(vec3(.05,.22,.25)*(.6+.8*noise(vec3(vW.xz*3.,1.)))*(skyCol+.25*sunCol*max(sunDir.y,0.)),heaven(R,1.)*1.05,f);c+=sunCol*pow(max(dot(R,sunDir),0.),260.)*5.*sunlit(vW,vec3(0.,1.,0.));gl_FragColor=vec4(air(c,vW),1.);}`)); river.rotation.x = -Math.PI / 2; river.position.set(0, -.02, -104); river.frustumCulled = false; g.add(river);
  // ---- meadow on both sides ----
  const md = new THREE.Mesh(new THREE.PlaneGeometry(240, 150), solid(`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, `${NOISE}${LIGHT}varying vec3 vW;void main(){vec2 p=vW.xz;float n=noise(vec3(p*.12,0.)),m=noise(vec3(p*.9,2.)),k=noise(vec3(p*7.,4.));vec3 c=mix(vec3(.075,.125,.035),vec3(.17,.185,.06),n)*(.6+.5*m+.4*k);c=mix(c,vec3(.52,.42,.20),step(.80,noise(vec3(p*5.,9.)))*.5);gl_FragColor=vec4(air(lit(c,vW,vec3(0.,1.,0.),.9,.9,.02),vW),1.);}`)); md.rotation.x = -Math.PI / 2; md.position.set(0, -.06, -135); md.frustumCulled = false; g.add(md);
  // ---- the tree of life, a trunk on either side and one crown ----
  const K = small ? .5 : 1, big = [tree(31, { leaves: 6200 * K, tall: 3.3, thick: .36, spread: 1.1 }), tree(47, { leaves: 2200 * K, tall: 3 })], spots = [[0, -4.0, -.1, -86, .4, 4.0], [0, 4.2, -.1, -86.6, 2.6, 4.0]];
  for (let i = 0; i < (small ? 8 : 14); i++) { const s = i % 2 ? 1 : -1; spots.push([1, s * (11 + 26 * r()), -.1, -(72 + 60 * r()), r() * 6, 1.8 + r()]); } grove(g, big, spots, shade, 'garden', 'last');
  // twelve manner of fruits
  const fr = [], M = new THREE.Matrix4(); for (const [, x, y, z, t, k] of spots.slice(0, 2)) for (let i = 0; i < 90; i++) { const q = big[0].tips[Math.floor(r() * big[0].tips.length)], c = Math.cos(t), s = Math.sin(t), X = q.x + (r() - .5) * .3, Z = q.z + (r() - .5) * .3; fr.push([x + (X * c + Z * s) * k, y + (q.y - .12 * r()) * k, z + (-X * s + Z * c) * k]); }
  const fm = new THREE.InstancedMesh(new THREE.SphereGeometry(.13, 8, 6), solid(`varying vec3 vW,vN,vC;void main(){mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);vW=w.xyz;vN=mat3(m)*normal;float k=fract(float(gl_InstanceID)*.618);vC=k<.33?vec3(.75,.30,.05):k<.66?vec3(.70,.10,.06):vec3(.80,.55,.12);gl_Position=projectionMatrix*viewMatrix*w;}`, `${NOISE}${LIGHT}varying vec3 vW,vN,vC;void main(){vec3 N=normalize(vN);gl_FragColor=vec4(air(lit(vC,vW,N,.3,.8,.1)+vC*.25,vW),1.);}`), fr.length); fr.forEach((q, i) => fm.setMatrixAt(i, M.makeTranslation(...q))); fm.frustumCulled = false; g.add(fm);
  return { group: g };
}
