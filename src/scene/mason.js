// Builds walls, floors, arches, doors and boxes and joins them into one mesh for each kind of stone.
import * as THREE from 'three';
import { solid, NOISE, LIGHT } from './kit.js';

export class Mason {
  constructor(place) { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; this.place = place || ((x, y, z) => [x, y, z]); }
  /** four corners, going round; uv in metres; tint is [r, g, b, how much open sky it sees] */
  quad(a, b, c, d, uv, tint) {
    const P = [a, b, c, d].map(q => this.place(...q)), k = this.p.length / 3, A = new THREE.Vector3(...P[0]), n = new THREE.Vector3(...P[2]).sub(A).cross(new THREE.Vector3(...P[3]).sub(new THREE.Vector3(...P[1]))).normalize();
    P.forEach((q, j) => { this.p.push(...q); this.n.push(n.x, n.y, n.z); this.u.push(...uv[j]); this.c.push(...(Array.isArray(tint[0]) ? tint[j] : tint)); }); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** a box from (x0,y0,z0) to (x1,y1,z1) in the builder's own coordinates */
  box(x0, y0, z0, x1, y1, z1, tint = [1, 1, 1, 1], skip = '') {
    const T = tint, q = (a, b, c, d, uv) => this.quad(a, b, c, d, uv, T);
    if (!skip.includes('f')) q([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    if (!skip.includes('b')) q([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [[x1, y0], [x0, y0], [x0, y1], [x1, y1]]);
    if (!skip.includes('r')) q([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [[-z1, y0], [-z0, y0], [-z0, y1], [-z1, y1]]);
    if (!skip.includes('l')) q([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [[-z0, y0], [-z1, y0], [-z1, y1], [-z0, y1]]);
    if (!skip.includes('t')) q([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [[x0, -z1], [x1, -z1], [x1, -z0], [x0, -z0]]);
    if (!skip.includes('u')) q([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [[x0, -z0], [x1, -z0], [x1, -z1], [x0, -z1]]);
  }
  geometry() {
    const g = new THREE.BufferGeometry(), f = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('uv', f(this.u, 2)); g.setAttribute('tint', f(this.c, 4)); g.setIndex(this.i); return g;
  }
}

export const STONE_V = `attribute vec4 tint;varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vU=uv*.25;vN=mat3(modelMatrix)*normal;vT=tint;gl_Position=projectionMatrix*viewMatrix*w;}`;
// Some walls can thin away: from the top down, like dust with the light on it, as `gone` goes from 0 to 1.
export const THIN = `
#ifdef THIN
uniform float gone;float worn(vec3 w){return .55*fbm(w*.8)+.30*noise(w*3.1)+.22*noise(w*11.)-(gone*2.35-(1.-clamp((w.y-7.9)/15.,0.,1.))*1.2);}
#endif
`;
const STONE_F = `${NOISE}${LIGHT}${THIN}uniform sampler2D mapA,mapB;uniform float bump,wet;varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;
void main(){
#ifdef THIN
 float left=1.;if(gone>0.){left=worn(vW);if(left<0.)discard;}
#endif
 vec4 A=texture2D(mapA,vU),B=texture2D(mapB,vU);vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
 vec3 dx=dFdx(vW),dy=dFdy(vW);vec2 ux=dFdx(vU),uy=dFdy(vU);vec3 T=normalize(dx*uy.y-dy*ux.y+1e-6),Bt=normalize(dy*ux.x-dx*uy.x+1e-6);float sg=sign(ux.x*uy.y-ux.y*uy.x);vec3 m=B.xyz*2.-1.;m.xy*=bump;
 vec3 M=normalize(T*sg*m.x+Bt*sg*m.y+N*m.z);
 float big=noise(vW*vec3(.31,.23,.31)),mid=noise(vW*vec3(.9,.35,.9)+9.);vec3 c=A.rgb*A.rgb*vT.rgb*(.70+.60*big)*(.82+.36*mid);c=mix(c,c*vec3(1.06,.98,.88),big);
 float ao=vT.a*mix(.45,1.,smoothstep(.12,.55,A.a));float ro=mix(B.a,min(B.a,.24),wet);
 gl_FragColor=vec4(air(lit(c,vW,M,ro,ao,mix(.02,.16,(1.-smoothstep(.25,.75,ro)))+wet*.08),vW),1.);
#ifdef THIN
 gl_FragColor.rgb+=vec3(1.,.72,.42)*1.6*step(.001,gone)*(1.-smoothstep(0.,.035,left));
#endif
}`;
const thinly = thin => thin ? { defines: { THIN: 1 } } : {};
export const stone = (maps, bump = 1, extra = {}, thin = null) => solid(STONE_V, STONE_F, { mapA: { value: maps[0] }, mapB: { value: maps[1] }, bump: { value: bump }, wet: { value: 0 }, ...thin }, { side: THREE.DoubleSide, ...extra, ...thinly(thin) });
// painted wood and metal, cloth, plaster: no picture, only a little unevenness
const PLAIN_F = `${NOISE}${LIGHT}${THIN}varying vec3 vW,vN;varying vec2 vU;varying vec4 vT;void main(){
#ifdef THIN
 if(gone>0.&&worn(vW)<0.)discard;
#endif
 vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;vec2 u=vU*4.;float board=smoothstep(.0,.05,abs(fract(u.x*6.5)-.5)*2.-.02);float g=.72+.5*noise(vec3(u.x*30.,u.y*2.6,1.))*noise(vec3(u*3.,4.))+.12*noise(vec3(u*44.,2.));
 vec3 c=vT.rgb*g*mix(.55,1.,board);gl_FragColor=vec4(air(lit(c,vW,N,.7,vT.a,.03),vW),1.);}`;
export const plain = (thin = null) => solid(STONE_V, PLAIN_F, { ...thin }, { side: THREE.DoubleSide, ...thinly(thin) });
