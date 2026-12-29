// Small makers used by every part of the scene: numbers, tracks, materials, and the light that all of them share.
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const lerp = (a, b, t) => a + (b - a) * t;
const toLinear = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
/** '#rrggbb', and how bright it is, as linear light */
export const lin = (h, k = 1) => [1, 3, 5].map(i => toLinear(parseInt(h.slice(i, i + 2), 16) / 255) * k);
/** A value that follows keys [s, value]. Two keys at the same place make a cut. */
export function track(keys) {
  keys = keys.map(([s, v, k]) => [s, typeof v === 'string' ? lin(v, k) : v]);
  return s => {
    if (s <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) if (s <= keys[i][0]) {
      const [s0, a] = keys[i - 1], [s1, b] = keys[i], t = ease((s - s0) / (s1 - s0));
      return Array.isArray(a) ? a.map((x, j) => lerp(x, b[j], t)) : lerp(a, b, t);
    }
    return keys[keys.length - 1][1];
  };
}
export const appear = (a, b, c, d) => track([[a, 0], [b, 1], [c, 1], [d, 0]]);
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
/** a row of numbers that looks like chance and is the same every time */
export const dice = seed => { let n = seed * 7919 % 2147483647 || 7; const r = () => (n = n * 16807 % 2147483647) / 2147483647; r(); r(); r.in = (a, b) => a + (b - a) * r(); r.of = l => l[Math.floor(r() * l.length)]; r.gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-6)) * Math.cos(6.2832 * r()); return r; };

export const LAMPS = 6;
// one copy of each of these, shared by reference, so that setting it once sets it everywhere
export const U = {
  time: { value: 0 }, eye: { value: V(0, 0, 1) }, px: { value: 1 },
  sunDir: { value: V(0, .5, 1) }, sunCol: { value: [0, 0, 0] }, skyCol: { value: [0, 0, 0] }, gndCol: { value: [0, 0, 0] },
  top: { value: [0, 0, 0] }, hor: { value: [0, 0, 0] }, glow: { value: [0, 0, 0] }, glowDir: { value: V(0, .1, -1) }, fogD: { value: .01 }, mist: { value: 0 }, cloud: { value: 0 }, night: { value: 0 },
  lampP: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 1)) }, lampC: { value: Array.from({ length: LAMPS }, () => V(0, 0, 0)) },
  shadeMap: { value: null }, shadeM: { value: new THREE.Matrix4() }, shadeR: { value: 1 / 2048 }, shadeOn: { value: 0 }
};
const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
/** something solid */
export const solid = (vertexShader, fragmentShader, uniforms = {}, extra = {}) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...U, ...uniforms }, ...extra });
/** something seen through: alpha 0 adds light, alpha 1 covers what is behind */
export const airy = (vertexShader, fragmentShader, uniforms = {}, extra = {}) => solid(vertexShader, fragmentShader, uniforms, { ...over, ...extra });
export const set = (m, k, v) => { m.material.uniforms[k].value = v; };

export const NOISE = `
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+7.1;a*=.5;}return s;}`;

// The sky by direction. The far edge of the ground and everything seen through the air use the same colours.
export const SKY = `
uniform vec3 top,hor,glow,glowDir;
vec3 heaven(vec3 d,float most){float y=max(d.y,0.);float s=min(max(dot(d,glowDir),0.),most);
 vec3 c=mix(hor,top,1.-exp(-y*3.4));float az=pow(max(dot(normalize(vec3(d.x,.0001,d.z)),normalize(vec3(glowDir.x,.0001,glowDir.z))),0.),3.);
 return c+glow*(.30*exp(-y*7.)*az+.16*pow(s,10.)+.5*pow(s,70.));}`;

// One way of lighting for everything: the sun or the moon with its shadows, the open sky, light thrown back by the
// ground, a few lamps, and the air between.
export const LIGHT = `
uniform vec3 eye,sunDir,sunCol,skyCol,gndCol;uniform float fogD,mist,shadeR,shadeOn;uniform vec4 lampP[${LAMPS}];uniform vec3 lampC[${LAMPS}];
uniform highp sampler2DShadow shadeMap;uniform mat4 shadeM;${SKY}
float sunlit(vec3 P,vec3 N){if(shadeOn<.5)return 1.;vec4 c=shadeM*vec4(P+N*.035,1.);vec3 q=c.xyz*.5+.5;q.z-=.0006;
 vec2 e=min(q.xy,1.-q.xy);if(min(e.x,e.y)<.005||q.z>1.)return 1.;float s=0.;float a=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
 for(int i=0;i<8;i++){float f=float(i)+.5;vec2 o=vec2(cos(f*2.4),sin(f*2.4))*sqrt(f/8.);s+=texture(shadeMap,vec3(q.xy+R*o*shadeR,q.z));}return mix(1.,s/8.,smoothstep(.005,.06,min(e.x,e.y)));}
vec3 lit(vec3 base,vec3 P,vec3 N,float rough,float ao,float shine){
 vec3 V=normalize(eye-P);vec3 c=base*mix(gndCol,skyCol,.5+.5*N.y)*ao;
 float nl=max(dot(N,sunDir),0.);if(nl>0.){float s=sunlit(P,N);vec3 H=normalize(V+sunDir);float nh=max(dot(N,H),0.),p=mix(120.,8.,rough);c+=sunCol*nl*s*(base+shine*(p+8.)*.04*pow(nh,p));}
 for(int i=0;i<${LAMPS};i++){vec3 L=lampP[i].xyz-P;float d2=dot(L,L);if(d2>lampP[i].w*lampP[i].w)continue;float d=sqrt(d2);L/=d;float w=1.-smoothstep(.5,1.,d/lampP[i].w);
  float k=max(dot(N,L)*.85+.15,0.);vec3 H=normalize(V+L);float p=mix(120.,8.,rough);c+=lampC[i]*w/(.12+d2)*(base*k+shine*(p+8.)*.02*pow(max(dot(N,H),0.),p)*step(0.,dot(N,L)));}
 return c;}
vec3 air(vec3 c,vec3 P){vec3 D=P-eye;float d=length(D);D/=d;vec3 f=heaven(normalize(vec3(D.x,max(D.y,.02),D.z)),.97);float k=exp(-d*fogD-mist*max(0.,1.-exp(-d*.05))*exp(-max(P.y,0.)*.35));return mix(f,c,k);}`;

export const BILLBOARD_V = `uniform float size;varying vec2 p;void main(){p=position.xy;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=p*size;gl_Position=projectionMatrix*c;}`;
/** A point of light. Its wide halo comes from the bloom, so here it is only a small bright heart and a soft edge. */
export function star(col, size) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), airy(BILLBOARD_V,
    `uniform vec3 col;uniform float alpha;varying vec2 p;void main(){float r=length(p);if(r>1.)discard;float k=pow(1.-r,2.);float a=(exp(-r*r*300.)*9.+exp(-r*9.)*.8*k+k*k*.07)*alpha;gl_FragColor=vec4(mix(col,vec3(1.),exp(-r*22.)*.5)*a,0.);}`,
    { col: { value: lin(col) }, size: { value: size }, alpha: { value: 1 } }));
  m.renderOrder = 8; m.frustumCulled = false; return m;
}
