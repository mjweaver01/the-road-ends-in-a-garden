// The veil of the temple, torn "from the top to the bottom" (Matthew 27:51). Exodus 26:31 gives the colours: blue, purple,
// scarlet and fine linen, with cherubim worked into it. How it looked in the temple of that day we don't know.
import * as THREE from 'three';
import { V, solid, NOISE } from './kit.js';

const TEAR = `float zg(float n){return abs(fract(n)-.5)*2.-.5;}
float tear(float y){return .30*zg(y*.13+.1)+.12*zg(y*.61+.3)+.035*zg(y*2.9);}
float gap(float y){float tip=14.4-rip*15.8,k=max(0.,y-tip);return k<=0.?0.:.16*pow(k,.95)+.10*min(k,1.);}`;
export function veil(parent, at) {
  const g = new THREE.Group(); g.position.copy(at); parent.add(g); const rip = { value: 0 }, u = { rip };
  // two halves, so that they can part. x: 0 at the tear, 1 at the outer edge. The camera looks along +z
  const geo = s => { const q = new THREE.PlaneGeometry(1, 1, 60, 90), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + .5, (p.getY(i) + .5) * 13.4, s); return q; };
  const M = solid(`${TEAR.replace('float zg', 'uniform float rip,time;float zg')}varying vec3 vW,q;varying float fold;vec3 hang(vec3 p){float s=p.z,y=p.y,o=gap(y),W=5.6,e=tear(y),near=1.-p.x,x=e*near+s*(p.x*W+o*pow(near,1.6));float f=p.x*W*s+e;float bunch=1.+1.6*o*near;
    float z=.15*bunch*sin(f*6.3+.5*sin(y*.5))+.05*sin(f*15.+y*.4)-o*.55*near*near+.04*sin(time*.5+y*.8+f)*near;return vec3(x,y,z);}
   void main(){vec3 p=hang(position);q=vec3(position.x*5.6*position.z+tear(position.y),position.y,position.z);fold=cos(q.x*6.3+.5*sin(q.y*.5));vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    `${NOISE}uniform float rip,time;varying vec3 vW,q;varying float fold;${TEAR}
   // one wing: long feathers laid out round the shoulder, and a row of short ones over them
   float wing(vec2 p,float a0,float a1,float R,float k){float r=length(p),a=atan(p.y,p.x);if(a<a0-.02||a>a1+.02)return 0.;float t=clamp((a-a0)/(a1-a0),0.,1.),f=fract(t*k)-.5,far=R*(.55+.45*sin(.5+t*1.7))*(1.-.34*f*f);float m=(1.-smoothstep(far-.05,far,r))*smoothstep(.12,.22,r)*smoothstep(-.02,.03,min(a-a0,a1-a)+.02);float quill=(1.-smoothstep(.38,.47,abs(f)))*(.72+.28*smoothstep(.02,.07,abs(f)));float in_=far*.48,row=smoothstep(.0,.045,abs(r-in_));return m*(.22+.78*quill)*(.35+.65*row);}
   // a cherub, standing, one wing up toward the middle and one at its side. There is no face
   float cherub(vec2 p){float up=wing(p-vec2(-.10,.52),1.75,3.05,2.05,9.),back=wing(p-vec2(.12,.50),.10,1.35,1.75,8.),low=wing(vec2(p.x-.10,p.y-.42),-1.45,-.18,1.7,8.)*.8,low2=wing(vec2(-p.x-.10,p.y-.42),-1.45,-.35,1.55,7.)*.8;
    float robe=(1.-smoothstep(.0,.04,abs(p.x)-.16-.20*clamp((.5-p.y)/2.2,0.,1.)))*smoothstep(-1.75,-1.70,p.y)*(1.-smoothstep(.60,.66,p.y))*(.62+.38*smoothstep(.2,.8,abs(sin(p.x*22.))));float hd=length(p-vec2(-.02,.88)),head=(1.-smoothstep(.145,.165,hd)),ring=(1.-smoothstep(.012,.028,abs(hd-.27)));return max(max(max(up,back),max(low,low2)),max(max(robe*.9,head*.9),ring));}
   void main(){vec2 p=q.xy;float weave=.80+.22*noise(vec3(p*vec2(36.,14.),1.)),old=.75+.45*noise(vec3(p*.7,4.));
    vec3 blue=vec3(.018,.028,.080),purple=vec3(.052,.017,.060),red=vec3(.135,.016,.017),line=vec3(.30,.26,.20),gold=vec3(.27,.185,.075);
    float y=mod(p.y-.9,5.6),lv=floor((p.y-.9)/5.6);vec3 c=mix(blue,purple,smoothstep(.15,.85,noise(vec3(p*vec2(.35,.5),2.))));
    float e=min(y,5.6-y);c=mix(c,red,(1.-smoothstep(.22,.24,e)));c=mix(c,line,(1.-smoothstep(.010,.022,abs(e-.27))));c=mix(c,gold,(1.-smoothstep(.010,.022,abs(e-.34)))*.8);float dia=abs(fract(p.x*2.4)-.5)*2.;c=mix(c,line,(1.-smoothstep(.04,.10,abs(dia*.13+.02-e)))*(1.-smoothstep(.18,.20,e))*.6);
    vec2 k=vec2(abs(p.x)-2.05,y-2.62);float ch=p.y>.9?cherub(k):0.;c=mix(c,gold*1.15,ch*.85);
    float hemx=smoothstep(.0,.09,abs(q.x-tear(q.y)));c=mix(line*.8,c,mix(1.,hemx,step(.001,gap(q.y))));
    // two lamps low on either side, and the light that comes through
    float sh=.40+.60*smoothstep(-1.,1.,fold);vec3 L=vec3(1.,.58,.28)*(.96+.04*sin(time*6.)*sin(time*3.7))*(3.4*exp(-length(vec2(abs(p.x)-3.2,(p.y-1.8)*.50))*.36));c=mix(vec3(dot(c,vec3(.3,.5,.2))),c,.78);vec3 o=c*L*sh*weave*old*1.25;
    float near=gap(q.y)*exp(-abs(q.x-tear(q.y))*1.5);o+=c*vec3(1.,.92,.78)*near*2.0*(1.-.45*sh)*weave;
    gl_FragColor=vec4(o,1.);}`, u, { side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(geo(s), M); m.frustumCulled = false; g.add(m); }
  const flat = (w, h, f, x, y, z, rx = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), solid(`varying vec2 p;varying vec3 vW;void main(){p=position.xy;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, `${NOISE}uniform float rip,time;varying vec2 p;varying vec3 vW;${f}`, u, { side: THREE.DoubleSide })); m.position.set(x, y, z); m.rotation.x = rx; m.frustumCulled = false; g.add(m); return m; };
  // what is behind it: a still, pale light, that grows as the cloth opens
  flat(34, 30, `void main(){float r=length(p*vec2(.16,.075));vec3 c=mix(vec3(1.,.95,.84),vec3(.55,.42,.32),clamp(r,0.,1.))*(.10+.52*rip)*exp(-r*r*1.1);gl_FragColor=vec4(c,1.);}`, 0, 6.5, 2.4);
  // the walls on either side of it, and above, are lost in the dark
  for (const x of [-15.6, 15.6]) flat(20, 40, `void main(){vec3 c=vec3(.12,.10,.085)*(.6+.6*noise(vW*vec3(.9,2.4,1.)));gl_FragColor=vec4(c*vec3(1.,.58,.28)*1.1*exp(-length(vec2(abs(vW.x)-4.4,(vW.y-1.)*.55))*.5),1.);}`, x, 10, .55); flat(40, 24, `void main(){gl_FragColor=vec4(0.,0.,0.,1.);}`, 0, 25.4, .5);
  // the paving in front, with the lamplight and a strip of the other light on it
  flat(40, 24, `void main(){float d=12.-p.y;vec2 k=fract(vec2(p.x*.55,d*.55))-.5;float joint=(1.-smoothstep(.47,.49,max(abs(k.x),abs(k.y))));vec3 c=vec3(.13,.115,.10)*(.7+.5*noise(vec3(p*1.4,1.)))*(.5+.5*joint);float lamp=exp(-length(vec2(abs(p.x)-3.4,(d-1.2)*.8))*.5);vec3 o=c*vec3(1.,.55,.24)*lamp*2.2+c*vec3(1.,.93,.8)*rip*rip*3.2*exp(-abs(p.x)*(1.4-.5*rip))*exp(-d*.16);gl_FragColor=vec4(o,1.);}`, 0, 0, -12, -Math.PI / 2);
  return { group: g, frame(on, k) { g.visible = on; rip.value = k; } };
}
