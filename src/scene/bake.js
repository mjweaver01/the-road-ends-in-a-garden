// The stone. Three patterns are worked out once on the graphics card when the page opens, coursed wall, worn paving and
// cut rock, and kept as repeating pictures four metres wide. Reading a picture stays calm far down a street, where a
// pattern worked out afresh for every pixel would shimmer.
import * as THREE from 'three';

const F = `precision highp float;varying vec2 v;uniform int kind,out_;uniform float px;
float h1(vec2 p){p=fract(p*vec2(.1031,.1131));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float pn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}
float pf(vec2 uv,float per,float o){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*pn(uv*per+o,per);per*=2.;a*=.5;}return s;}
// a course of stones: which stone, and how far from its joint
vec4 rows(vec2 uv,int k){float y=uv.y*4.,b=0.,t=0.;int c=0;float H[10]=float[10](.42,.36,.48,.30,.44,.38,.34,.46,.40,.42);float G[7]=float[7](.62,.50,.66,.54,.48,.64,.56);
 if(k==0){for(int i=0;i<10;i++){t=b+H[i];if(y<t||i==9){c=i;break;}b=t;}}else{for(int i=0;i<7;i++){t=b+G[i];if(y<t||i==6){c=i;break;}b=t;}}
 float n=k==0?floor(6.+3.*h1(vec2(float(c),3.))):floor(4.+3.*h1(vec2(float(c),9.)));float w=4./n,x=mod(uv.x*4.+h1(vec2(float(c),5.))*4.,4.);
 float i=floor(x/w);float j0=(h1(vec2(mod(i,n),float(c)+20.))-.5)*.62,j1=(h1(vec2(mod(i+1.,n),float(c)+20.))-.5)*.62,m=0.;
 float a0=(i+j0)*w,a1=(i+1.+j1)*w;if(x<a0){m=-1.;a1=a0;a0=(i-1.+(h1(vec2(mod(i-1.,n),float(c)+20.))-.5)*.62)*w;}else if(x>a1){m=1.;a0=a1;a1=(i+2.+(h1(vec2(mod(i+2.,n),float(c)+20.))-.5)*.62)*w;}
 vec2 q=vec2(min(x-a0,a1-x),min(y-b,t-y));float r=.035;vec2 e=max(r-q,0.);float d=min(min(q.x,q.y),r)-max(length(e)-0.,0.)*.0;d=q.x<r&&q.y<r?r-length(e):min(q.x,q.y);
 return vec4(d,h1(vec2(mod(i+m,n)+3.,float(c)+40.)),h1(vec2(mod(i+m,n)+8.,float(c)+70.)),float(c));}
float height(vec2 uv,out vec3 col,out float ro){
 float w1=pf(uv,8.,3.),w2=pf(uv,24.,11.),w3=pf(uv,64.,5.);
 if(kind<2){vec2 u=uv+vec2(w2-.5,pf(uv,24.,31.)-.5)*(kind==0?.010:.008);u=fract(u);vec4 s=rows(u,kind);
  float jw=kind==0?.0075:.0055;float j=smoothstep(jw*.4,jw*2.2+.012*s.z,s.x);
  if(kind==0){float rough=mix(.25,1.,step(.45,s.z));float face=(w2-.5)*.9*rough+(w3-.5)*.55;float pit=smoothstep(.62,.74,w3)*.5;
   float round_=smoothstep(0.,.11,s.x);float hh=j*(.55+.25*round_+.32*face-.16*pit+.10*s.y);
   vec3 a=vec3(.68,.565,.405),b=vec3(.745,.66,.52),c=vec3(.60,.515,.40),e=vec3(.70,.53,.385);col=s.y<.34?a:s.y<.62?b:s.y<.85?c:e;col*=.80+.34*s.z;col*=.74+.52*w1;col=mix(col,col*vec3(.62,.56,.48),pit);
   col*=.90+.22*(w2-.5)*2.;col=mix(vec3(.44,.365,.27)*(.7+.6*w2),col,j);ro=mix(1.,.86,j);return hh;}
  float wear=smoothstep(0.,.16,s.x);float tilt=(s.y-.5)*.16;float hh=j*(.62+.18*wear+.10*(w1-.5)+.10*(w2-.5)*(1.-.6*wear)+.05*(w3-.5)+tilt);
  col=mix(vec3(.545,.475,.375),vec3(.66,.60,.50),s.y);col=mix(col,vec3(.55,.45,.36),step(.8,s.z)*.7);col*=.72+.56*w1;col*=.92+.2*(w3-.5)*2.;
  float vein=(1.-smoothstep(.0,.03,abs(pf(uv,8.,60.+s.w)-.5)))*.35;col*=1.-vein*.5;col=mix(vec3(.30,.25,.19),col,j);ro=mix(1.,mix(.72,.30,wear*smoothstep(.25,.7,w1+.25*s.z)),j);return hh;}
 // rock: level beds, broken faces, and the slanting marks of a pick
 float r1=1.-abs(pf(uv,4.,2.)*2.-1.),bed=pf(uv*vec2(1.,5.),4.,1.),thin=pf(uv*vec2(1.,8.),8.,17.);float worked=smoothstep(.46,.60,pf(uv,4.,44.));float line=uv.x*44.+uv.y*20.+5.*(w1-.5);float cut=abs(fract(line)-.5)*2.;cut*=smoothstep(.30,.55,pn(vec2(floor(line)*3.,uv.y*32.),64.));
 float pit=smoothstep(.60,.72,w3)*.5;float hh=.34*w1+.26*bed+.16*thin+.12*(w2-.5)+.08*(w3-.5)+worked*.07*cut-.10*pit;
 col=mix(vec3(.56,.475,.355),vec3(.72,.645,.52),bed*.7+w2*.4);col*=.66+.56*w1;col=mix(col,vec3(.60,.42,.28),smoothstep(.52,.72,thin)*.35);col*=1.-.3*pit;ro=.92;return hh;}
void main(){vec3 c,z;float r,q;float h=height(v,c,r);if(out_==0){gl_FragColor=vec4(sqrt(c),h);return;}
 float k=kind==0?.020:kind==1?.012:.085;float hx=height(fract(v+vec2(px,0.)),z,q)-height(fract(v-vec2(px,0.)),z,q),hy=height(fract(v+vec2(0.,px)),z,q)-height(fract(v-vec2(0.,px)),z,q);
 vec2 g=-vec2(hx,hy)*k/(2.*px*4.);vec3 n=normalize(vec3(g,1.));gl_FragColor=vec4(n*.5+.5,r);}`;

export function bake(gl, size) {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new THREE.Scene();
  const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: F, uniforms: { kind: { value: 0 }, out_: { value: 0 }, px: { value: 1 / size } }, depthTest: false, depthWrite: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; scene.add(quad);
  const old = gl.getRenderTarget(), out = [0, 1, 2].map(kind => [0, 1].map(what => {
    const t = new THREE.WebGLRenderTarget(size, size, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) });
    m.uniforms.kind.value = kind; m.uniforms.out_.value = what; gl.setRenderTarget(t); gl.render(scene, cam); return t.texture;
  }));
  gl.setRenderTarget(old); m.dispose(); quad.geometry.dispose();
  return { wall: out[0], pave: out[1], rock: out[2] };
}
