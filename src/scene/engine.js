// Puts the walk together and draws one frame of it for one value of s.
import * as THREE from 'three';
import { T, SIX, place } from './story.js';
import { V, U, LAMPS, set, star, clamp, lerp, ease, lin, dice, appear, solid, airy, NOISE } from './kit.js';
import { bake } from './bake.js';
import { at, half, smooth, turn, facing, HILL } from './way.js';
import { street } from './street.js';
import { garden, spot, bend, LEAF_SHADE_V, LEAF_SHADE_F } from './garden.js';
import { hill, FLOOR, ROCK, TOMB, land } from './hill.js';
import { beyond } from './beyond.js';
import { heaven } from './heaven.js';
import { person, gather, flames, walker } from './folk.js';
import { things } from './things.js';
import { cross } from './cross.js';
import { veil } from './veil.js';
import { post } from './post.js';
import { THIN } from './mason.js';

export { T };
export function build(tallQ) {
  const canvas = document.getElementById('scene');
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) return null;
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const small = Math.min(screen.width, screen.height) < 700;
  // no antialiasing on the canvas itself: the scene is drawn into a multisampled target instead (post.js)
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
  gl.toneMapping = THREE.NoToneMapping; gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.sortObjects = true; gl.info.autoReset = false;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.75), level = 0;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .06, 700), opt = { ratio, small }, r = dice(41);
  const maps = bake(gl, small ? 512 : 1024);

  // ----- everything that throws a shadow is drawn a second time, from the sun, into a picture of depths -----
  const S = small ? 1024 : 2048, depth = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); depth.compareFunction = THREE.LessEqualCompare; depth.minFilter = depth.magFilter = THREE.LinearFilter;
  const shadeT = new THREE.WebGLRenderTarget(S, S, { depthTexture: depth, generateMipmaps: false }), shadeScene = new THREE.Scene(), sunCam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 120), groups = {};
  gl.setRenderTarget(shadeT); gl.clear(); gl.setRenderTarget(null);                      // so that it can be read even if the page opens in the dark
  U.shadeMap.value = depth; U.shadeR.value = 1.5 / S;
  const dark = new THREE.ShaderMaterial({ vertexShader: `void main(){mat4 M=modelMatrix;
#ifdef USE_INSTANCING
M=M*instanceMatrix;
#endif
gl_Position=projectionMatrix*viewMatrix*M*vec4(position,1.);}`, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide }), leafy = new THREE.ShaderMaterial({ vertexShader: LEAF_SHADE_V, fragmentShader: LEAF_SHADE_F, uniforms: { time: U.time }, side: THREE.DoubleSide });
  // what thins away in the last street takes its shadow with it
  const thinDark = gone => new THREE.ShaderMaterial({ vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `${NOISE}\n#define THIN\n${THIN}varying vec3 vW;void main(){if(gone>0.&&worn(vW)<0.)discard;gl_FragColor=vec4(1.);}`, uniforms: { gone }, side: THREE.DoubleSide });
  const room_ = k => groups[k] ||= (() => { const g = new THREE.Group(); shadeScene.add(g); return g; })();
  const shade = (o, where, kind) => {
    const thin = kind?.gone, m = thin ? thinDark(thin) : kind === 'leaf' ? leafy : dark; if (thin) kind = null; let t;
    if (o.isBufferGeometry) t = new THREE.Mesh(o, m); else if (o.isInstancedMesh) { t = new THREE.InstancedMesh(o.geometry, m, o.count); t.instanceMatrix = o.instanceMatrix; } else if (o.isGroup) { o.traverse(q => { if (q.isMesh) { q.material = dark; q.frustumCulled = false; } }); t = o; } else { t = new THREE.Mesh(o.geometry, m); o.updateMatrix(); t.matrixAutoUpdate = false; t.matrix = o.matrix; }
    t.traverse(q => { q.frustumCulled = false; }); (kind && kind !== 'leaf' ? room_(where + ':' + kind) : room_(where)).add(t); return t;
  };
  const sizeS = new THREE.Matrix4(), sunAt = V(0, 0, 0), mid = V(0, 0, 0);

  // ----- the places -----
  const road = new THREE.Group(), eden = new THREE.Group(); scene.add(road, eden);
  const city = street(road, shade, maps), mount = hill(road, shade, maps, opt), plot = garden(eden, shade, maps, opt), last = beyond(eden, shade, maps, opt), sky = heaven(scene, opt);
  const he = walker(shade), stuff = things(road, shade, maps, { ...opt, goods: city.goods }), calvary = cross(road, shade, maps), curtain = veil(road, at(482));

  // ----- the people -----
  const side = person({ arms: 'down' }), pick = o => { let k = r(), w; for (w in o) if ((k -= o[w]) < 0) break; return w; };
  const line = [], N = small ? 30 : 52; for (let i = 0; i < N; i++) { const d = -26 + 36 * Math.pow(i / N, .92) + r() * .6, w = d > -2 ? .95 : 2.3; line.push({ d, off: (r() - .5) * 2 * w + (d < -2 ? .5 : 0), v: .8 + .35 * r(), who: pick({ woman: .32, walker: .27, man: .21, elder: .07, child: .13 }), k: .93 + .12 * r(), face: 0, light: r() < .85 ? 1 : 0, moves: 1, p: [0, 0, 0] }); const f = line.at(-1); if (f.who === 'child') f.k *= .66; if (f.who === 'elder') { f.light = 0; f.old = true; } if (f.light) f.rod = 'candle'; }
  const pilgrims = gather(road, line, r), tapers = flames(road, N, .085);
  const women = []; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const d = 155.6 + i * 1.0 + r() * .5 + (s > 0 ? 3.1 : 0), off = s * (half(d) - .50 - .30 * r()), p = at(d, off); women.push({ p: p.toArray(), face: facing(d, -s * 1.05 + (r() - .5) * .5), who: pick({ grief: .45, woman: .40, child: .15 }), k: .90 + .08 * r(), light: 0 }); if (women.at(-1).who === 'child') women.at(-1).k *= .66; }
  const daughters = gather(road, women, r, shade, 'first');
  const by = []; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const d = 106.6 + i * 1.25 + r() * .5, off = s * (half(d) - .40), p = at(d, off); by.push({ p: p.toArray(), face: facing(d, -s * 1.2 + (r() - .5) * .6), who: ['man', 'woman', 'elder', 'man', 'child', 'walker'][by.length], k: .95 + .09 * r(), light: 0, old: by.length === 2 }); if (by.at(-1).who === 'child') by.at(-1).k *= .68; }
  const near = gather(road, by, r, shade, 'first');
  const mary = gather(road, [{ who: 'grief', p: at(83.5, -half(83) - .42, .05).toArray(), face: facing(83.5, 1.15), k: .97, light: 0, a: .36, b: .8 }], r, shade, 'first');
  const buriers = gather(road, [{ who: 'walker', p: [TOMB.x - 1.15, FLOOR, -TOMB.d + 1.15], face: .9, k: 1.02, light: 0, a: .2, b: .6 }, { who: 'man', old: true, p: [TOMB.x + .95, FLOOR, -TOMB.d + 1.9], face: -.7, k: .99, light: 0, a: .62, b: .4 }], r, shade, 'hill');
  // Mary, Joseph and the pilgrims are drawn. Outside the court only the shadows of the soldiers are.
  const guard = new THREE.Group(); { const o = at(0); guard.position.copy(o); guard.rotation.y = -turn(24); } for (const [d, off] of [[24.7, -1.35], [24.0, -2.5], [24.2, .75], [23.4, 2.3]]) { const m = new THREE.Mesh(side), q = V(off, 0, -d); m.position.copy(q); m.rotation.y = .6; const sp = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 2.3, 6)); sp.position.copy(q).add(V(.34, 1.15, .1)); const hd = new THREE.Mesh(new THREE.ConeGeometry(.06, .26, 6)); hd.position.copy(q).add(V(.34, 2.4, .1)); const sh = new THREE.Mesh(new THREE.BoxGeometry(.62, 1.02, .08)); sh.position.copy(q).add(V(-.2, .72, .24)); guard.add(m, sp, hd, sh); } shade(guard, 'court');
  const angels = gather(plot.after, [{ who: 'angel', p: [.98, .16, .74], face: -1.40, k: .78, white: true, light: 0 }, { who: 'angel', p: [.95, .16, 1.86], face: -1.42, k: .76, white: true, light: 0 }], r);
  const men = []; for (let i = 0; i < 9; i++) men.push({ who: i % 2 ? pick({ man: .6, walker: .4 }) : 'walker', rod: i % 2 ? null : 'torch', moves: 1, u: 26 + i * 1.5 + r(), off: (i % 2 ? 1 : -1) * (.45 + .6 * r()), k: .98 + .1 * r(), light: 0, face: 0, p: [0, 0, 0] });
  const band = gather(eden, men, r, shade, 'band'), torch = flames(eden, 5, .27, '#ff9a45');

  // ----- the six lights, and the one that walks in the garden -----
  const six = SIX.map(([name], i) => { const m = star(['#cfe0ff', '#ffb38a', '#ffd9a0', '#c4b4ff', '#ffc8d0', '#ff8a4a'][i], .55); scene.add(m); return m; });
  const lightWalk = star('#ffe2b0', 1.5); eden.add(lightWalk); const lampF = flames(road, 2, .10), film = post(gl, opt);
  // dust in the air
  const DN = small ? 260 : 620, dp = new Float32Array(DN * 3).map(() => r()), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const motes = new THREE.Points(dg, airy(`uniform float time,px;uniform vec3 eye,box_;uniform vec3 from;varying float a;void main(){vec3 b=box_;vec3 q=position*b+vec3(sin(time*.21+position.y*40.)*.3,-time*.05-position.x*time*.06,cos(time*.17+position.x*40.)*.3);q=from+mod(q-from+b*.5,b)-b*.5;vec4 c=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*c;float d=-c.z;gl_PointSize=clamp(px*.011*(.5+position.z)/d,1.,7.);a=smoothstep(.4,1.6,d)*smoothstep(.5*b.z,.25*b.z,d)*min(1.,px*.011/d);vW=q;}`.replace('varying float a;', 'varying float a;varying vec3 vW;'),
    `${NOISE}varying float a;varying vec3 vW;uniform float alpha;uniform vec3 sunCol,skyCol;uniform mat4 shadeM;uniform highp sampler2DShadow shadeMap;void main(){vec3 q=(shadeM*vec4(vW,1.)).xyz*.5+.5;float s=texture(shadeMap,vec3(q.xy,q.z-.001));float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4((sunCol*s*.16+skyCol*.04)*(1.-smoothstep(.2,1.,r))*a*alpha,0.);}`, { alpha: { value: 0 }, box_: { value: V(7, 4, 16) }, from: { value: V(0, 0, 0) } })); motes.frustumCulled = false; motes.renderOrder = 7; scene.add(motes);

  // ----- words that sit in the scene -----
  const layer = document.getElementById('labels'), tags = [], wp = V(0, 0, 0);
  const tag = (text, where, vis, cls = '') => { const el = document.createElement('span'); el.textContent = text; el.className = cls; layer.append(el); tags.push({ el, where, vis }); };
  SIX.forEach(([name, a, b], i) => { tag(name, () => six[i].position, appear(a + .0, a + .02, a + .05, a + .09), 'low'); });

  // ---------- one frame ----------
  let W = 1, Hh = 1, tall = tallQ.matches, yaw = 0, pitch = 0, vy = 0, dragging = false, panelBox = null, shook = null;
  const pos = V(0, 0, 0), aim = V(0, 0, 0), tmp = V(0, 0, 0), sph = new THREE.Spherical(), heart = new THREE.Vector2(), feet = V(0, 0, 0);
  function size() { W = innerWidth; Hh = canvas.clientHeight || innerHeight; tall = tallQ.matches; gl.setPixelRatio(ratio); gl.setSize(W, Hh, false); film.size(Math.round(W * ratio), Math.round(Hh * ratio)); for (const l of tags) l.w = 0; }
  const mul = (c, k) => c.map(x => x * k), mix = (a, b, t) => a.map((x, i) => lerp(x, b[i], t)), rad = Math.PI / 180;
  const lamps = []; const lamp = (p, col, k, reach) => { if (k > .002) lamps.push([p, col, k, reach]); };
  // Which way you look on the road, worked out beforehand and smoothed, so that you come round each corner slowly.
  const CUT = 11.98, look = (() => {
    const S0 = 4, dS = .005, N = Math.round((13 - S0) / dS), raw = [], out = [], near = a => a - Math.round(a / 6.2832) * 6.2832, dir = (q, p) => Math.atan2(q.x - p.x, q.z - p.z);
    for (let i = 0; i <= N; i++) { const s = S0 + i * dS, p = at(...T.cam(s)), w = T.swing(s); let a = dir(at(...T.aim(s)), p); if (w < 1) { const b = dir(at(...T.from(s)), p); a = b + near(a - b) * w; } raw.push(i ? raw[i - 1] + near(a - raw[i - 1]) : a); }
    const cut = Math.floor((CUT - S0) / dS); for (let i = 0; i <= N; i++) { const w = T.soft(S0 + i * dS) / dS, k = Math.ceil(w * 2.4); let sum = 0, n = 0; for (let j = -k; j <= k; j++) { let m = clamp(i + j, 0, N); if ((m > cut) !== (i > cut)) m = i > cut ? cut + 1 : cut; const g = Math.exp(-j * j / (2 * w * w)); sum += raw[m] * g; n += g; } out.push(sum / n); }
    return { S0, dS, N, cut, out };
  })(), way = s => { const { S0, dS, N, cut, out } = look, x = clamp((s - S0) / dS, 0, N), i = Math.min(N - 1, Math.floor(x)); return i === cut ? out[s <= CUT ? cut : cut + 1] : lerp(out[i], out[i + 1], x - i); };
  function frame(s, t) {
    U.time.value = t; gl.info.reset(); lamps.length = 0;
    const g = k => T[k](s), where = place(s), inEden = where === 'garden', c = g('cam'), a = g('aim'), asp = W / Hh;
    const stand = (q, v) => inEden ? v.copy(spot(q[0], q[1], q[2])) : v.copy(at(q[0], q[1], q[2]));
    stand(c, pos); stand(a, aim);
if (s > 4 && s < 12.98) { const q = way(s), R = Math.hypot(aim.x - pos.x, aim.z - pos.z); aim.x = pos.x + Math.sin(q) * R; aim.z = pos.z + Math.cos(q) * R; }
    if (c[0] > 1 && c[2] > 1.4) pos.y += .022 * Math.sin(c[0] * 4.1);                     // the rise and fall of walking
    const shift = tall ? g('side') : g('shift') * clamp((asp - 1.2) / .5, .55, 1), lift = tall ? g('lift') : 0;
    cam.fov = 2 * Math.atan(Math.tan(g('fov') * rad / 2) * (tall ? 1.28 : Math.max(1, 1.45 / asp))) / rad; cam.aspect = asp;
    sph.setFromVector3(tmp.copy(aim).sub(pos)); sph.theta += yaw + .006 * Math.sin(t * .13); sph.phi = clamp(sph.phi + pitch + .004 * Math.sin(t * .17 + 1), .3, 2.7); aim.copy(pos).add(tmp.setFromSpherical(sph));
    // the ground shakes, gently, and is still again after a few seconds even if you stay where you are
    const q_ = inEden ? 0 : g('quake'); if (q_ < .01) shook = null; else { shook ??= t; const k = q_ * Math.exp(-(t - shook) * .55) * .5; pos.y += k * (.020 * Math.sin(t * 11.3) + .012 * Math.sin(t * 17.9 + 1)); pos.x += k * .016 * Math.sin(t * 9.1 + 2); aim.y += k * .05 * Math.sin(t * 7.7); }
    cam.position.copy(pos); cam.lookAt(aim); cam.setViewOffset(W, Hh, -shift * W, lift * Hh, W, Hh); cam.updateMatrixWorld(); U.eye.value.copy(pos); U.px.value = Hh * ratio / Math.tan(cam.fov * rad / 2) / 2;

    // ----- light -----
    const [el, az] = g('sun'); U.sunDir.value.setFromSphericalCoords(1, (90 - el) * rad, (inEden ? az : 180 - az) * rad);
    U.glowDir.value.copy(U.sunDir.value); U.glowDir.value.y = Math.max(.02, U.glowDir.value.y * (s < 1 || s > 19 ? .8 : 1)); U.glowDir.value.normalize();
    for (const k of ['sunCol', 'top', 'hor', 'glow']) U[k].value = g(k); U.skyCol.value = g('sky'); U.gndCol.value = g('gnd'); U.fogD.value = g('fog'); U.mist.value = g('mist'); U.cloud.value = g('cloud');

    road.visible = !inEden; eden.visible = inEden;
    if (inEden) {
      const dawn = s > 19; plot.before.visible = !dawn; plot.after.visible = dawn; plot.city.visible = plot.wins.visible = s > 1 && s < 2.1; last.group.visible = s > 19.4; plot.flowers.value = dawn ? 1 : .25; plot.lush.value = s < 1 ? 1 : dawn ? .8 : .12;
      const fi = g('fire'); set(plot.fire, 'alpha', fi); plot.fire.visible = fi > .003; if (fi > .003) lamp([Math.sin(t * .55) * .5, 1.3, .9], [1, .45, .14], fi * 9 * (.9 + .1 * Math.sin(t * 9)), 16);
      // someone walks between the trees: at evening, and again in the morning
      const w = dawn ? clamp((s - 19.4) / .9) : clamp(s / .8), q = dawn ? spot(30 - w * 7, 2.6 - 1.6 * w, 1.35) : spot(35 - 5 * Math.sin(w * 3), 5.2 - w * 8.4, 1.4), al = dawn ? clamp((s - 19.62) / .15) * clamp((20.22 - s) / .2) : clamp((.92 - s) / .25); lightWalk.position.copy(q); set(lightWalk, 'alpha', al * .42); lightWalk.visible = al > .01; lamp(q.toArray(), [1, .74, .42], al * 9, 17);
      const tt = g('torches'), come = g('coming'); band.mesh.visible = tt > .01; torch.alpha(tt);
      if (tt > .01) { men.forEach((f, i) => { const u = f.u - come * 10.5, p = spot(u, f.off, .02 * Math.sin(t * 2 + i)); f.p = p.toArray(); f.face = 0; if (i % 2 === 0) { const x = p.x - .105 * f.k, y = p.y + 2.0 * f.k, z = p.z + .36 * f.k; torch.set(i / 2, x, y, z, 1); if (i < 8) lamp([x, y + .2, z + .1], [1, .46, .14], tt * 5.2 * (.88 + .12 * Math.sin(t * 8 + i * 3)), 13); } }); band.place(); }
      if (dawn) { plot.roll(g('roll')); const ck = g('crack') * (1 - clamp(g('roll') * 2.6)); set(plot.crack, 'alpha', ck * 1.2); plot.crack.visible = ck > .003; const wh = g('white'); angels.set("own", .04 + .15 * wh); lamp([.1, 1.25, 1.35], [1, .92, .8], .55 * wh, 4); lamp([0, .8, .1], [1, .78, .5], ck * .35, 3); }
    } else {
      const within = s > 16.46 && s <= 16.71;                                             // inside the temple, for the veil
      pilgrims.mesh.visible = s < 3.1; const cd = g('candles'); tapers.alpha(cd);
      if (s < 3.1) { const w = g('pilgrims'); line.forEach((f, i) => { const d = f.d + w * 30 * f.v + .1 * Math.sin(t * .6 + i), off = f.off * clamp((d < -2 ? 1 : d < 8 ? .62 : 1 + (d - 8) * .16)), p = at(d, clamp(off, -half(clamp(d, -20, 40)) + .4, half(clamp(d, -20, 40)) - .4), .015 * Math.sin(t * 2.2 + i * 2)); f.p = p.toArray(); f.face = Math.PI - turn(d) + .12 * Math.sin(i * 7); f.light = f.light && Math.max(cd, .002); }); pilgrims.place(); line.forEach((f, i) => tapers.set(i, ...(f.tip || [0, -99, 0]), f.light ? 1 : 0)); }
      const [first, second, last_] = [s < 11.4, s > 8.8 && s <= 11.98, s > 11.98 && s < 13]; city.parts.first.visible = first; city.parts.second.visible = second; const gone = g('gone'); city.gone.value = gone; city.parts.last.visible = last_ && gone < 1; mount.group.visible = s > 11.98 && !within; set(mount.earth, 'rent', g('rent')); calvary.frame(within ? 0 : s, g); curtain.frame(within, g('veil')); daughters.mesh.visible = s > 9.6 && first; near.mesh.visible = s > 5.8 && s < 9; mary.mesh.visible = s > 5 && s < 7.2; buriers.mesh.visible = s > 11.98 && !within; stuff.frame(s, t, g);
      const lm = g('lamp'); lampF.mesh.visible = (s > 5.8 && s < 7.4) || s > 18; lampF.alpha(1);
      if (s < 10) { const p = at(84.2, -half(83) - .22, 1.95); lampF.set(0, p.x, p.y, p.z, lm); lampF.set(1, 0, -99, 0, 0); if (lampF.mesh.visible) lamp([p.x, p.y + .05, p.z + .06], [1, .56, .2], lm * 1.5 * (.92 + .08 * Math.sin(t * 7)), 6); }
      if (s > 18) { const k = g('tomb'), p = [TOMB.x - .72, FLOOR + 1.02, -TOMB.d + .95], q = [TOMB.x + .55, FLOOR + .66, -TOMB.d - 1.0], fl = .92 + .08 * Math.sin(t * 7) * Math.sin(t * 4.3); lampF.set(0, ...p, clamp(k * 1.2)); lampF.set(1, ...q, clamp(k * 1.2)); lamp([p[0], p[1] + .12, p[2] + .1], [1, .56, .21], k * 3.2 * fl, 15); lamp([q[0], q[1] + .1, q[2]], [1, .56, .21], k * 1.0 * fl, 5); }
    }
    // lamps, nearest things first
    for (let i = 0; i < LAMPS; i++) { const l = lamps[i]; if (l) { U.lampP.value[i].set(...l[0], l[3]); U.lampC.value[i].set(...mul(l[1], l[2])); } else { U.lampP.value[i].set(0, -999, 0, .1); U.lampC.value[i].set(0, 0, 0); } }

    // ----- the one we follow -----
    const step = c[0] * 2.05, fall = g('fall'); let there = false;
    if (inEden) { if (s > 1.1 && s < 2) { feet.copy(spot(c[0] + 4.4, .1)); there = true; he.pose({ p: feet, face: Math.PI, cross: false, lift: 0, step: 0 }); } else if (s > 19.6 && s < 20.45) { feet.copy(spot(Math.max(12, c[0] + 7), .35)); there = true; he.pose({ p: feet, face: 0, cross: false, lift: 0, step: t * .0 }); } }
    else if (s > 4.02 && s < 12.98 && !(s > 10.84 && s < 11.13)) { const d = c[0] + g('ahead'), gone = city.gone.value; feet.copy(at(d, .12)); if (d > 386.5) feet.y = gone < .5 ? smooth(387) : land(.12, d - HILL); there = true; he.pose({ p: feet, face: Math.PI - turn(d), fall, lift: g('lifting'), help: g('help'), cross: true, step: d * 2.05 * (1 - fall) }); }
    if (!there) { he.pose({ there: false }); feet.copy(inEden ? spot(c[0] + 6, 0) : at(Math.min(c[0] + 5, 406), 0)); }

    // ----- the six lights -----
    SIX.forEach(([, from, till], i) => {
      const m = six[i], on = s > from && s < till + .05 && !(s > 16.42 && s < 16.76); m.visible = on; if (!on) return; const born = ease((s - from) / .06), end = ease((s - till + .10) / .10), ph = i * 1.05;
      if (inEden && s < 1.02) { const k = ease((s - from) / .09); tmp.set(lerp(0, (i - 2.5) * .46, k), 1.5 + .5 * Math.sin(ph * 2) * k + .06 * Math.sin(t * .9 + ph), lerp(-.6, 3.6 + .5 * Math.cos(ph * 3), k)); tmp.add(V(bend(0), 0, 0)); }
      else { const d = c[0] + 9.5 + 1.1 * Math.sin(ph * 2.3), off = (i - 2.5) * .34 + .16 * Math.sin(t * .4 + ph), up = 2.25 + .30 * Math.sin(ph * 3.1) + .07 * Math.sin(t * .8 + ph); tmp.copy(inEden ? spot(d, off, up) : at(d, off, up)); if (!inEden && c[0] > 384) { const f = new THREE.Vector3().subVectors(aim, pos).normalize(); tmp.copy(pos).addScaledVector(f, 6).add(V((i - 3.6) * .5, 1.05 + .1 * Math.sin(t * .8 + ph), 0)); } }
      if (i === 4) wp.set(.78, FLOOR + .6, -208); else if (i === 5) wp.set(ROCK.x + .15, FLOOR + ROCK.top - .35 + 2.70, -ROCK.d - .30); else wp.copy(feet).add(V(0, .35, 0)); m.position.copy(tmp).lerp(wp, end); set(m, 'alpha', born * (1 - ease((s - till + .012) / .035)) * (.55 + .5 * Math.sin(end * 3.14)) * (s < 1 ? .9 : .6) * (i === 5 ? clamp((14 - s) / .2) + clamp((s - 17) / .1) : 1)); set(m, 'size', .30 + .28 * end);
    });
    const du = g('dust') + (s > 10.9 && s < 11.3 ? .6 : 0); motes.visible = !inEden && s > 3 && s < 13; set(motes, 'alpha', .5 + 1.6 * du); motes.material.uniforms.from.value.copy(pos).addScaledVector(tmp.subVectors(aim, pos).setY(0).normalize(), 7).add(V(0, .2, 0));

    // ----- shadows -----
    const sun = Math.max(...g('sunCol')) > .01; U.shadeOn.value = sun ? 1 : 0;
    if (sun) {
      const R = inEden || s > 12 ? 24 : 15, fwd = tmp.subVectors(aim, pos).setY(0).normalize(); mid.copy(pos).addScaledVector(fwd, R * .72); mid.y = pos.y; sunCam.left = sunCam.bottom = -R; sunCam.right = sunCam.top = R; sunCam.near = 1; sunCam.far = 110; sunCam.updateProjectionMatrix();
      sunAt.copy(mid).addScaledVector(U.sunDir.value, 55); sunCam.position.copy(sunAt); sunCam.up.set(0, 1, 0); sunCam.lookAt(mid); sunCam.updateMatrixWorld();
      // move in whole steps of the picture, so that the edges of the shadows do not crawl as you walk
      const step_ = 2 * R / S; tmp.copy(mid).applyMatrix4(sunCam.matrixWorldInverse); const wx = V(1, 0, 0).applyQuaternion(sunCam.quaternion), wy = V(0, 1, 0).applyQuaternion(sunCam.quaternion), px_ = mid.dot(wx), py_ = mid.dot(wy); sunCam.position.addScaledVector(wx, Math.round(px_ / step_) * step_ - px_).addScaledVector(wy, Math.round(py_ / step_) * step_ - py_); sunCam.updateMatrixWorld();
      U.shadeM.value.multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse);
      const on = { first: !inEden && city.parts.first.visible, second: !inEden && city.parts.second.visible, last: !inEden && city.parts.last.visible, hill: !inEden && mount.group.visible && s > 12 && city.gone.value > 0, court: s > 2.9 && s < 3.95, garden: inEden, 'garden:before': inEden && s < 2.5, 'garden:after': s > 19, 'garden:last': s > 19.5, band: s > 1.1 && s < 2, all: true }; for (const k in groups) groups[k].visible = !!on[k];
      U.shadeMap.value = null; gl.setRenderTarget(shadeT); gl.clear(); gl.render(shadeScene, sunCam); U.shadeMap.value = depth;
    }
    sky.frame(cam, g('night'));

    // ----- draw, then the finish -----
    const h = tmp.copy(U.sunDir.value).multiplyScalar(100).add(pos).project(cam); heart.set(h.x * .5 + .5, h.y * .5 + .5); const front = U.sunDir.value.dot(tmp.subVectors(aim, pos).normalize()) > .2;
    gl.setRenderTarget(film.main); gl.clear(); gl.render(scene, cam);
    film.draw({ at: heart, bloom: g('bloom'), shafts: front ? g('rays') : 0, exposure: g('exposure'), time: t, day: 0, tone: mix([1, 1, 1], mul(g('glow'), 1 / Math.max(.05, ...g('glow'))), .6), knee: .9, dark: g('dark') });

    for (const l of tags) {
      const v = l.vis(s); if (v < .01) { if (l.on) { l.el.style.opacity = 0; l.on = false; } continue; }
      const q = tmp.copy(l.where()).project(cam), w = l.w || (l.w = l.el.offsetWidth / 2), x = (q.x * .5 + .5) * W, y = (-q.y * .5 + .5) * Hh + 20, hit = panelBox && x + w > panelBox.left - 12 && x - w < panelBox.right + 12 && y > panelBox.top - 18 && y < panelBox.bottom + 12;
      l.on = true; l.el.style.opacity = q.z > 1 || hit || x - w < 0 || x + w > W - (tall ? 0 : 50) || y < 14 ? 0 : v; l.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    }
  }

  // looking around by drag
  let px = 0, py = 0;
  addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button')) return; dragging = true; px = e.clientX; py = e.clientY; });
  addEventListener('pointermove', e => { if (!dragging) return; const dx = (e.clientX - px) / W, dy = (e.clientY - py) / Hh; px = e.clientX; py = e.clientY; vy = dx * 1.6; yaw = clamp(yaw + dx * 1.6, -1.5, 1.5); if (e.pointerType === 'mouse') pitch = clamp(pitch - dy * 1.1, -.5, .5); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { dragging = false; });
  const turn_ = dt => { if (!dragging) { yaw = clamp(yaw + vy * dt * 6, -1.5, 1.5); vy *= Math.exp(-dt * 5); const k = Math.exp(-dt * .5); yaw *= k; pitch *= k; } return dragging || Math.abs(yaw) + Math.abs(pitch) + Math.abs(vy) > .003; };
  // when a device can't keep up: fewer pixels first, then less antialiasing, then fewer pixels again
  const slower = () => { if (level > 5) return false; level++; if (level === 2) { film.antialias(2); plot.fewer(); } else if (ratio > .8) ratio = Math.max(.8, ratio - .25); size(); return true; };
  // While nothing moves, hand the places that have not been seen yet to the graphics card, a few things at a time, so that none of
  // them makes the walk stop for a moment when it first comes into view. Answers false when all is done.
  let todo = null; const warm = () => {
    if (!todo) { todo = []; for (const [root, target, eye] of [[scene, film.main, cam], [shadeScene, shadeT, sunCam]]) root.traverse(o => { if (o.isMesh || o.isPoints) todo.push([root, target, eye, o]); }); }
    const first = todo[0]; if (!first) return false; const [root, target, eye] = first, now = []; let size_ = 0; while (todo.length && todo[0][0] === root && now.length < 6 && size_ < 150000) { const o = todo.shift()[3]; now.push(o); size_ += o.geometry.attributes.position?.count ?? 0; }
    const was = []; root.traverse(o => { if (o === root) return; was.push([o, o.visible, o.frustumCulled]); const one = o.isMesh || o.isPoints; o.visible = one ? now.includes(o) || o.children.length > 0 : true; if (now.includes(o)) o.frustumCulled = false; });
    const map = U.shadeMap.value; if (target === shadeT) U.shadeMap.value = null; const full = target.scissor.clone(); target.scissor.set(0, 0, 1, 1); target.scissorTest = true; gl.setRenderTarget(target); gl.render(root, eye); target.scissor.copy(full); target.scissorTest = false; gl.setRenderTarget(null); U.shadeMap.value = map;
    for (const [o, v, f] of was) { o.visible = v; o.frustumCulled = f; } return true;
  };
  return { warm, size, frame, turn: turn_, canvas, gl, scene, setPanel: b => { panelBox = b; }, slower };
}
