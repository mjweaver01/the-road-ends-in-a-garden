// The sky, its clouds and its stars. It is drawn last of the solid things, so that only the part you can see costs anything.
import * as THREE from 'three';
import { solid, airy, set, NOISE, SKY, dice, V } from './kit.js';

export function heaven(scene, { ratio, small }) {
  const u = { iP: { value: new THREE.Matrix4() }, cW: { value: new THREE.Matrix3() } };
  const dome = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), solid(`uniform mat4 iP;uniform mat3 cW;varying vec3 vD;void main(){vec4 a=iP*vec4(position.xy,1.,1.);vD=cW*(a.xyz/a.w);gl_Position=vec4(position.xy,1.,1.);}`,
    `${NOISE}${SKY}uniform float cloud,time;varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=heaven(d,1.);
     if(cloud>.01&&d.y>0.){vec2 p=d.xz/(d.y+.16);vec3 b=vec3(p*.7+vec2(time*.006,0.),1.7);vec2 w=vec2(noise(b*1.7),noise(b*1.7+9.))-.5;b.xy+=w*.8;float n=fbm(b),m=fbm(b+vec3(normalize(glowDir.xz+1e-4)*.3,0.));float k=smoothstep(mix(.60,.18,cloud),mix(.82,.62,cloud),n)*smoothstep(.0,.16,d.y);float e=clamp((n-m)*2.6+.45,0.,1.);float s=max(dot(d,glowDir),0.);
      vec3 dark=mix(top,hor,.35)*mix(.85,.5,cloud),lit_=mix(hor*1.1,glow*.9+hor*.5,pow(s,3.));c=mix(c,mix(dark,lit_,e*(.4+.6*s)),k*.8);}
     c+=(hash(vec3(gl_FragCoord.xy,1.))-.5)*.006*(c+.01);gl_FragColor=vec4(c,1.);}`, u, { depthWrite: false })); dome.frustumCulled = false; dome.renderOrder = 4; scene.add(dome);
  const r = dice(3), n = small ? 700 : 1500, p = [], w = []; for (let i = 0; i < n; i++) { const v = V(r.gauss(), Math.abs(r.gauss()), r.gauss()).normalize(); p.push(v.x, v.y, v.z); w.push((1.3 + 1.6 * r() ** 3 + 5 * r() ** 14) * ratio, .25 + .6 * r() + 2 * r() ** 16, r(), r()); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('w', new THREE.BufferAttribute(new Float32Array(w), 4));
  const stars = new THREE.Points(g, airy(`attribute vec4 w;uniform float time;uniform vec3 eye;varying float a;varying vec3 c;void main(){gl_Position=projectionMatrix*viewMatrix*vec4(eye+position*300.,1.);gl_PointSize=w.x;a=w.y*(.75+.25*sin(time*(.5+w.z*2.)+w.w*40.))*smoothstep(.03,.35,position.y);c=mix(vec3(.7,.82,1.),vec3(1.,.86,.7),step(.7,w.z));}`,
    `uniform float alpha;varying float a;varying vec3 c;void main(){float r=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(c*(1.-smoothstep(.1,1.,r))*a*alpha,0.);}`, { alpha: { value: 0 } })); stars.frustumCulled = false; stars.renderOrder = 5; scene.add(stars);
  return { frame(cam, night) { u.iP.value.copy(cam.projectionMatrix).invert(); u.cW.value.setFromMatrix4(cam.matrixWorld); stars.visible = night > .01; set(stars, 'alpha', night); } };
}
