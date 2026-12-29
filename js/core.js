import * as THREE from './three.module.min.js?v=4';
export { THREE };
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
export const angDiff=(a,b)=>{let d=(a-b)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;};
export function rng(seed){return()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};}

// ---------- geometry ----------
const G={}; const geo=(k,f)=>G[k]||(G[k]=f());
function roundBox(w,h,d,r){
  const g=new THREE.BoxGeometry(w,h,d,4,4,4),p=g.attributes.position,n=g.attributes.normal,v=new THREE.Vector3(),c=new THREE.Vector3();
  r=Math.min(r,w/2,h/2,d/2);
  const snap=(x,s)=>{const q=Math.round((x/s+.5)*4);return[-s/2,-s/2+r*.45,0,s/2-r*.45,s/2][q];};
  for(let i=0;i<p.count;i++){ v.set(snap(p.getX(i),w),snap(p.getY(i),h),snap(p.getZ(i),d)); c.set(clamp(v.x,-w/2+r,w/2-r),clamp(v.y,-h/2+r,h/2-r),clamp(v.z,-d/2+r,d/2-r)); v.sub(c); if(v.lengthSq()<1e-9) v.set(n.getX(i),n.getY(i),n.getZ(i)); v.normalize(); n.setXYZ(i,v.x,v.y,v.z); p.setXYZ(i,c.x+v.x*r,c.y+v.y*r,c.z+v.z*r); }
  return g;
}
const unit={box:()=>new THREE.BoxGeometry(1,1,1),cyl:()=>new THREE.CylinderGeometry(.5,.5,1,14),cone:()=>new THREE.ConeGeometry(.5,1,12),sph:()=>new THREE.SphereGeometry(.5,16,12),hemi:()=>new THREE.SphereGeometry(.5,18,9,0,Math.PI*2,0,Math.PI/2),tor:()=>new THREE.TorusGeometry(.5,.1,8,20)};
export const U=k=>geo(k,unit[k]);
const M4=new THREE.Matrix4(),Q=new THREE.Quaternion(),E3=new THREE.Euler(),P3=new THREE.Vector3(),S3=new THREE.Vector3();
const mat4=(x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>M4.compose(P3.set(x,y,z),Q.setFromEuler(E3.set(rx,ry,rz)),S3.set(sx,sy,sz));
// parts: [type,color,x,y,z,sx,sy,sz,rx,ry,rz]; type 'rb' is a rounded box
export function merge(parts){
  const pos=[],nor=[],col=[],c=new THREE.Color();
  for(const [t,color,x,y,z,sx,sy,sz,rx,ry,rz] of parts){
    const g=(t==='rb'?roundBox(sx,sy,sz,Math.min(sx,sy,sz)*.38):U(t).clone()).toNonIndexed();
    g.applyMatrix4(t==='rb'?mat4(x,y,z,1,1,1,rx,ry,rz):mat4(x,y,z,sx,sy,sz,rx,ry,rz)); c.set(color);
    const a=g.attributes.position.array,b=g.attributes.normal.array; for(let i=0;i<a.length;i+=3){pos.push(a[i],a[i+1],a[i+2]);nor.push(b[i],b[i+1],b[i+2]);col.push(c.r,c.g,c.b);}
  }
  const o=new THREE.BufferGeometry(); o.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); o.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); o.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); return o;
}
const ramp=(()=>{const t=new THREE.DataTexture(new Uint8Array([110,110,110,255,190,190,190,255,255,255,255,255]),3,1);t.minFilter=t.magFilter=THREE.NearestFilter;t.needsUpdate=true;return t;})();
export const toonV=new THREE.MeshToonMaterial({vertexColors:true,gradientMap:ramp});
export const mesh=(parts,mat=toonV)=>{const m=new THREE.Mesh(merge(parts),mat);m.castShadow=true;m.receiveShadow=true;return m;};
export const basic=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});

export class Batch{
  constructor(){this.g={};}
  add(type,color,x,y,z,sx,sy,sz,ry=0,rx=0,rz=0,glow=0){const k=type+(glow?'!':'');(this.g[k]||(this.g[k]=[])).push([color,x,y,z,sx,sy,sz,rx,ry,rz]);return this;}
  build(scene){
    const c=new THREE.Color();
    for(const k in this.g){ const L=this.g[k],glow=k.endsWith('!'),t=k.replace('!',''); let m;
      if(t.startsWith('win')){const w=winTex(+t[3]);m=new THREE.MeshLambertMaterial({map:w.map,emissiveMap:w.em,emissive:'#ffffff',emissiveIntensity:this.lit??.9});}
      else m=glow?new THREE.MeshBasicMaterial():new THREE.MeshLambertMaterial();
      const im=new THREE.InstancedMesh(t.startsWith('win')?U('box'):U(t),m,L.length);
      L.forEach((p,i)=>{im.setMatrixAt(i,mat4(...p.slice(1)));im.setColorAt(i,c.set(p[0]));}); im.castShadow=!glow; im.receiveShadow=!glow; im.frustumCulled=false; scene.add(im);
    } this.g={};
  }
}
export function canvasTex(w,h,draw,srgb=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
const winTex=i=>geo('win'+i,()=>{const r=rng(77+i*31),on=[];for(let j=0;j<32;j++)on.push(r()<.42?pick(['#ffd27a','#ffe9b8','#9fe3ff','#ffb35c']):null);
  const cell=(g,f)=>{for(let y=0;y<8;y++)for(let x=0;x<4;x++)f(x*32+7,y*32+7,on[y*4+x]);};
  return{map:canvasTex(128,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#d9d3d8';for(let y=0;y<8;y++)g.fillRect(0,y*32+28,w,3);cell(g,(x,y,o)=>{g.fillStyle=o||'#4a4460';g.fillRect(x,y,18,18);});}),
    em:canvasTex(128,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);cell(g,(x,y,o)=>{if(o){g.fillStyle=o;g.fillRect(x,y,18,18);}});})};});
export function sign(text,w,h,bg='#ffb000',fg='#2a0f2e'){
  const t=canvasTex(512,Math.round(512*h/w),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=fg;g.lineWidth=10;g.strokeRect(14,14,W-28,H-28);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const L=text.split('\n');let s=Math.min(H/(L.length+.7),130);g.font=`${s}px Shrikhand, "Baloo 2", Impact, sans-serif`;const mw=Math.max(...L.map(l=>g.measureText(l).width));if(mw>W-70){s*=(W-70)/mw;g.font=`${s}px Shrikhand, "Baloo 2", Impact, sans-serif`;}L.forEach((l,i)=>g.fillText(l,W/2,H/2+(i-(L.length-1)/2)*s*1.08));});
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));
}
export function sky(scene,top,mid,bot){
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new THREE.Color(top)},b:{value:new THREE.Color(mid)},c:{value:new THREE.Color(bot)},s:{value:1}},
    vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p;uniform vec3 a,b,c;uniform float s;float h(vec2 q){return fract(sin(dot(q,vec2(12.9,78.2)))*43758.5);}void main(){vec3 d=normalize(p);float y=d.y;vec3 k=y<.18?mix(c,b,smoothstep(-.02,.18,y)):mix(b,a,smoothstep(.18,.75,y));vec2 q=floor(vec2(atan(d.z,d.x)*150.,y*170.));float st=step(.993,h(q))*smoothstep(.12,.4,y)*s;gl_FragColor=vec4(k+st*.7*h(q+3.),1.);\n#include <colorspace_fragment>\n}'});
  const o=new THREE.Mesh(new THREE.SphereGeometry(480,24,16),m); o.frustumCulled=false; o.renderOrder=-1; scene.add(o); return o;
}
export function lights(scene,{hemi=['#b9a4ff','#5a3550',1.5],sun=['#ffe2b8',2.2,[30,50,20]],fog=['#5a2b5e',60,260],span=34}={}){
  scene.add(new THREE.HemisphereLight(...hemi)); const d=new THREE.DirectionalLight(sun[0],sun[1]); d.off=new THREE.Vector3(...sun[2]); d.castShadow=true; d.shadow.mapSize.set(1536,1536); const c=d.shadow.camera; c.left=c.bottom=-span;c.right=c.top=span;c.near=1;c.far=170; d.shadow.bias=-.0006; d.shadow.normalBias=.05; scene.add(d,d.target); scene.fog=new THREE.Fog(...fog); d.follow=p=>{d.target.position.copy(p);d.position.copy(p).add(d.off);}; d.follow(new THREE.Vector3()); return d;
}

// ---------- faces ----------
export const photos={}; // heroKey -> loaded image
function drawFace(g,L,mood){
  g.clearRect(0,0,256,256); const ink='#1d1016';
  const eye=(x)=>{const R=L.wide?27:22;g.fillStyle='#fff';g.beginPath();g.ellipse(x,112,R,R*1.12,0,0,7);g.fill();g.fillStyle=ink;g.beginPath();g.arc(x+3,115,L.wide?9:12,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(x+8,109,4,0,7);g.fill();
    if(L.sleepy||mood==='smug'){g.fillStyle=L.skin;g.fillRect(x-32,80,64,L.sleepy?34:22);g.strokeStyle=ink;g.lineWidth=5;g.beginPath();g.moveTo(x-24,L.sleepy?114:102);g.lineTo(x+24,L.sleepy?114:102);g.stroke();}};
  if(!L.patch) eye(88); eye(168);
  g.strokeStyle=L.hair||ink;g.lineWidth=11;g.lineCap='round';const a=L.boss?12:-4;
  g.beginPath();g.moveTo(64,76-a);g.lineTo(108,76+a);g.moveTo(148,76+a);g.lineTo(192,76-a);g.stroke();
  if(L.patch){g.fillStyle=ink;g.beginPath();g.ellipse(88,112,29,26,0,0,7);g.fill();g.lineWidth=6;g.strokeStyle=ink;g.beginPath();g.moveTo(20,70);g.lineTo(88,100);g.lineTo(240,60);g.stroke();}
  g.fillStyle='rgba(60,10,10,.25)';g.beginPath();g.ellipse(128,146,13,9,0,0,7);g.fill();
  if(L.beard){g.fillStyle=L.hair;g.beginPath();g.moveTo(46,140);g.quadraticCurveTo(128,170,210,140);g.quadraticCurveTo(200,256,128,256);g.quadraticCurveTo(56,256,46,140);g.fill();}
  g.fillStyle='#5a1420';g.beginPath();g.moveTo(94,178);g.quadraticCurveTo(128,L.boss?176:186,162,178);g.quadraticCurveTo(128,L.boss?214:226,94,178);g.fill();g.fillStyle='#fff';g.fillRect(104,180,48,8);
  if(L.tache){g.fillStyle=L.hair||ink;g.beginPath();const w=L.tache===2?62:42;g.moveTo(128,158);g.quadraticCurveTo(128-w*.6,150,128-w,L.tache===2?146:172);g.quadraticCurveTo(128-w*.5,186,128,170);g.quadraticCurveTo(128+w*.5,186,128+w,L.tache===2?146:172);g.quadraticCurveTo(128+w*.6,150,128,158);g.fill();}
  if(L.specs){g.strokeStyle='#ffb000';g.lineWidth=8;for(const x of[86,170]){g.beginPath();g.arc(x,112,36,0,7);g.stroke();}g.beginPath();g.moveTo(122,110);g.lineTo(134,110);g.stroke();}
  if(L.visor){g.fillStyle=L.visor;g.beginPath();g.roundRect(34,84,188,52,20);g.fill();g.fillStyle='rgba(255,255,255,.65)';g.fillRect(50,94,70,7);}
}
function faceTex(L,key){
  const im=photos[key];
  return canvasTex(256,256,(g)=>{ if(im){g.drawImage(im,0,0,256,256);g.globalCompositeOperation='destination-in';const r=g.createRadialGradient(128,128,96,128,128,128);r.addColorStop(0,'#000');r.addColorStop(1,'transparent');g.fillStyle=r;g.fillRect(0,0,256,256);} else drawFace(g,L); });
}
// ---------- characters (face +z, feet at y=0, about 1.8 tall) ----------
export function makeCat(s=1){
  const o='#f28a2e',d='#c4601a',w='#fff1dc',k='#1d1016',g=new THREE.Group();
  const b=mesh([['sph',o,0,.34,0,.42,.4,.72],['sph',w,0,.28,.12,.32,.3,.44],['sph',o,0,.68,.34,.46,.4,.4],['cone',o,-.14,.9,.32,.16,.2,.1],['cone',o,.14,.9,.32,.16,.2,.1],['sph',w,0,.6,.5,.22,.15,.14],['sph',k,-.1,.71,.52,.07,.1,.05],['sph',k,.1,.71,.52,.07,.1,.05],['sph','#ff6b8a',0,.65,.57,.05,.04,.04],['box',d,0,.55,-.1,.3,.02,.05],['box',d,0,.54,-.22,.3,.02,.05],...[[-.12,.2],[.12,.2],[-.12,-.22],[.12,-.22]].map(p=>['cyl',o,p[0],.1,p[1],.11,.22,.11])]);
  const t=mesh([['cyl',o,0,.22,0,.08,.46,.08],['sph',d,0,.46,0,.1,.12,.1]]); t.position.set(0,.4,-.32); t.rotation.x=-.5; g.add(b,t); g.tail=t; g.scale.setScalar(s); return g;
}
export function makeChar(L,key,gun){
  const g=new THREE.Group(), body=new THREE.Group(); g.add(body); g.body=body;
  if(L.cat){ const c=makeCat(1.7); body.add(c); g.cat=c; g.arms=[];g.legs=[]; if(gun){const m=gunMesh(gun);m.position.set(.45,.9,.2);body.add(m);} g.h=1.7; return g; }
  const sk=L.skin,sh=L.shirt,pa=L.pants,ha=L.hair;
  const T=[['rb',sh,0,1.08,0,.62,.68,.38],['rb',pa,0,.75,0,.56,.22,.36],['cyl',sk,0,1.45,0,.18,.14,.18]];
  if(L.overall) T.push(['rb',L.overall,0,.94,.02,.6,.42,.42],['box',L.overall,-.18,1.27,.17,.08,.32,.06],['box',L.overall,.18,1.27,.17,.08,.32,.06]);
  if(L.apron) T.push(['rb',L.apron,0,.98,.17,.46,.66,.1]);
  if(L.coat) T.push(['rb',L.coat,-.24,.98,0,.2,.9,.44],['rb',L.coat,.24,.98,0,.2,.9,.44],['rb',L.coat,0,.98,-.14,.62,.9,.16]);
  if(L.tie) T.push(['box',L.tie,0,1.14,.2,.1,.44,.03],['rb','#fff',0,1.36,.12,.3,.14,.2]);
  if(L.beads) for(let i=0;i<9;i++){const a=i/8*Math.PI;T.push(['sph','#8a3a1a',Math.cos(a)*.2,1.38-Math.sin(a)*.24,.2,.08,.08,.08]);}
  if(L.plate) T.push(['rb','#fff',0,1.0,.17,.44,.6,.08]);
  body.add(mesh(T));
  const head=new THREE.Group(); head.position.y=1.76; const H=[['sph',sk,0,0,0,.62,.68,.6],['sph',sk,-.31,-.02,0,.1,.16,.12],['sph',sk,.31,-.02,0,.1,.16,.12]];
  const cap=(c,y=.03)=>H.push(['hemi',c,0,y,-.04,.7,.72,.68]);
  switch(L.style){
    case'bandana':H.push(['hemi',L.band,0,.07,-.03,.665,.62,.66],['cyl','#fff3dc',0,.09,-.03,.672,.07,.664],['sph','#fff3dc',0,.27,.2,.15,.15,.1],['sph',L.band,-.03,.28,.25,.035,.04,.03],['sph',L.band,.03,.28,.25,.035,.04,.03],['sph',L.band,.3,.06,-.24,.17,.17,.17],['cone',L.band,.34,-.1,-.34,.13,.36,.06,.5,0,.2],['cone',L.band,.26,-.12,-.36,.12,.32,.06,.6,0,-.2],['rb',ha,0,-.08,-.18,.6,.3,.34]);break;
    case'bun':cap(ha);H.push(['sph',ha,0,.4,-.12,.3,.28,.3],['rb',ha,0,-.02,-.2,.62,.36,.3]);break;
    case'long':cap(ha);H.push(['rb',ha,0,-.22,-.2,.72,.72,.3],['rb',ha,-.31,-.2,-.05,.12,.6,.3],['rb',ha,.31,-.2,-.05,.12,.6,.3],['sph',ha,0,.38,-.1,.24,.2,.24]);break;
    case'pony':cap(ha);H.push(['sph',ha,0,.2,-.38,.24,.24,.24],['rb',ha,0,-.12,-.44,.18,.62,.18,.2]);break;
    case'side':cap(ha);H.push(['rb',ha,.1,.28,.14,.5,.14,.3,0,0,-.15]);break;
    case'bob':cap(ha);H.push(['rb',ha,0,-.08,-.14,.74,.5,.44],['rb',ha,0,.24,.2,.56,.14,.2]);break;
    case'wild':cap(ha);for(let i=0;i<9;i++){const a=i/9*Math.PI*2;H.push(['cone',ha,Math.cos(a)*.3,.22+(i%2)*.1,Math.sin(a)*.24-.12,.2,.34,.2,Math.sin(a)*.9,0,-Math.cos(a)*.9]);}break;
    case'bald':H.push(['rb',ha,-.28,-.02,-.1,.14,.22,.34],['rb',ha,.28,-.02,-.1,.14,.22,.34],['rb',ha,0,-.04,-.24,.5,.2,.18]);break;
    case'cap':cap(L.cap,.1);H.push(['rb',L.cap,0,.12,.34,.52,.06,.3],['rb',ha,0,-.06,-.2,.62,.24,.26],['sph','#ffb000',0,.24,.28,.12,.12,.06]);break;
    case'turban':cap(L.band,.08);H.push(['rb',L.band,0,.14,0,.76,.2,.74],['rb',L.band,0,.3,0,.6,.2,.6],['cone','#ffb000',0,.5,.2,.14,.3,.06]);break;
    default:cap(ha||'#222');
  }
  if(L.goggles) H.push(['rb','#3a2a20',0,.2,.02,.7,.08,.64],['cyl','#8fe8ff',-.13,.22,.31,.2,.08,.2,1.4],['cyl','#8fe8ff',.13,.22,.31,.2,.08,.2,1.4]);
  head.add(mesh(H));
  const f=new THREE.Mesh(geo('face',()=>new THREE.SphereGeometry(.315,22,16,Math.PI/2-1,2,.72,1.75)),new THREE.MeshBasicMaterial({map:faceTex(L,key),transparent:true,polygonOffset:true,polygonOffsetFactor:-2})); f.scale.set(1,1.1,.98); f.material.color.set('#f1e8ee'); head.add(f); body.add(head); g.head=head; g.face=f;
  const limb=(x,y,parts)=>{const p=new THREE.Group();p.position.set(x,y,0);p.add(mesh(parts));body.add(p);return p;};
  const sl=L.coat||sh;
  g.arms=[-1,1].map(s=>limb(s*.39,1.34,[['rb',sl,0,-.14,0,.19,.36,.2],['rb',sk,0,-.42,0,.14,.32,.15],['sph',sk,0,-.6,0,.17,.17,.17]]));
  g.legs=[-1,1].map(s=>limb(s*.15,.74,[['rb',pa,0,-.32,0,.23,.64,.25],['rb','#f4efe2',0,-.66,.06,.24,.15,.4]]));
  if(gun){const m=gunMesh(gun);m.position.set(0,-.62,.12);m.rotation.x=Math.PI/2;g.arms[1].add(m);g.gun=m;}
  if(L.big) g.scale.setScalar(1.25); g.h=1.9*(L.big?1.25:1); return g;
}
function gunMesh(food){
  const c={biryani:'#ffa92e',chutney:'#5fd13c',idli:'#fff8ea',vada:'#c77a2b',fish:'#7fc7e8',mic:'#333'}[food]||'#ffa92e';
  if(food==='mic') return mesh([['cyl','#333',0,0,.1,.09,.4,.09,Math.PI/2],['sph','#bbb',0,0,.36,.2,.2,.2]]);
  return mesh([['cyl','#8d99a8',0,0,.25,.22,.75,.22,Math.PI/2],['cyl','#5c6775',0,0,.62,.3,.12,.3,Math.PI/2],['cyl',c,0,0,.69,.22,.02,.22,Math.PI/2],['sph',c,0,.2,.06,.34,.34,.34],['rb','#3a2a20',0,-.16,.02,.1,.28,.12],['cyl','#ff2e74',0,0,.0,.25,.08,.25,Math.PI/2]]);
}
export function animChar(g,t,speed,o={}){
  const w=Math.min(1,speed/5), s=Math.sin(t*(7+speed*.7))*w;
  if(g.cat){g.cat.tail.rotation.z=Math.sin(t*4)*.5;g.body.position.y=Math.abs(Math.sin(t*9))*w*.2;return;}
  g.legs[0].rotation.x=s*.9;g.legs[1].rotation.x=-s*.9;g.arms[0].rotation.x=-s*.8;
  g.arms[1].rotation.x=o.aim!=null?-Math.PI/2-o.aim:s*.8; g.arms[1].rotation.z=0;g.arms[0].rotation.z=.12;
  if(o.air){g.legs[0].rotation.x=-.7;g.legs[1].rotation.x=.4;g.arms[0].rotation.z=1.4;}
  if(o.sit){g.legs[0].rotation.x=g.legs[1].rotation.x=-1.4;g.arms[0].rotation.x=g.arms[1].rotation.x=-1.15;}
  if(o.wave){g.arms[1].rotation.x=-2.7;g.arms[1].rotation.z=Math.sin(t*9)*.35;g.arms[0].rotation.x=-.3;}
  if(o.shout){g.arms[1].rotation.x=-1.9;}
  g.body.position.y=o.sit?0:Math.abs(s)*.07+Math.sin(t*2.6)*.012; g.body.rotation.z=o.lean||0;
}
// ---------- vehicles (forward +z) ----------
const wheel=(r,w)=>mesh([['cyl','#1a171c',0,0,0,r*2,w,r*2,0,0,Math.PI/2],['cyl','#c9ced6',0,0,0,r*1.1,w*1.08,r*1.1,0,0,Math.PI/2],['box','#8a909a',0,0,0,w*1.1,r*1,r*.22]]);
export function makeVehicle(type,color,o={}){
  const g=new THREE.Group(),b=new THREE.Group();g.add(b);g.b=b;g.wheels=[];g.front=[];let P,W,seat=[0,.35,-.15],rad=1.1;
  const dark='#2b2530',chr='#cfd4db';
  if(type==='scooter'){P=[['rb',color,0,.62,-.5,.5,.46,.95],['rb',dark,0,.92,-.42,.42,.14,.9],['rb',color,0,.36,.12,.42,.12,.8],['rb',color,0,.74,.62,.52,.85,.16,-.25],['cyl',chr,0,1.15,.55,.05,.5,.05,-.25],['cyl',dark,0,1.34,.48,.05,.76,.05,0,0,Math.PI/2],['sph','#fff6cf',0,1.16,.68,.24,.24,.16],['rb',color,0,.52,.92,.26,.12,.5],['sph','#ff3b3b',0,.72,-.98,.2,.14,.1],['cyl',chr,.27,.35,-.75,.12,.55,.12,Math.PI/2],['rb','#6b3f1f',0,1.12,-.95,.5,.44,.42]];W=[[0,.28,.92,.28,.16,1],[0,.28,-.72,.28,.18,0]];seat=[0,.28,-.3];}
  if(type==='bike'){P=[['rb',color,0,.86,.2,.36,.34,.7],['rb',dark,0,.9,-.45,.36,.14,.85],['rb',chr,0,.5,0,.36,.42,.5],['cyl',chr,.24,.38,-.5,.13,1.1,.13,Math.PI/2],['cyl',chr,0,.75,.75,.08,.95,.08,-.45],['cyl',dark,0,1.22,.45,.05,.9,.05,0,0,Math.PI/2],['cyl','#fff6cf',0,1.03,.86,.3,.14,.3,Math.PI/2],['rb',color,0,.76,-.95,.24,.1,.5],['rb',color,0,.8,1.02,.22,.08,.5],['sph','#ff3b3b',0,.88,-1.18,.16,.12,.08]];W=[[0,.38,1.02,.38,.16,1],[0,.38,-.82,.38,.18,0]];seat=[0,.26,-.35];}
  if(type==='auto'){P=[['rb',color,0,.62,-.25,1.3,.62,1.7],['rb','#1f9d55',0,.42,-.2,1.36,.24,1.75],['rb',color,0,.66,.85,.78,.7,.6],['rb','#2b2b2b',0,1.86,-.25,1.34,.14,1.95],['rb',dark,0,1.05,-.75,1.1,.7,.18],['rb',dark,0,.92,-.5,1.1,.14,.5],...[[-.6,.6],[.6,.6],[-.6,-1],[.6,-1]].map(p=>['cyl',dark,p[0],1.4,p[1],.06,.95,.06]),['sph','#fff6cf',-.24,.76,1.14,.2,.2,.1],['sph','#fff6cf',.24,.76,1.14,.2,.2,.1],['box','#ff3b3b',-.5,.72,-1.11,.18,.12,.04],['box','#ff3b3b',.5,.72,-1.11,.18,.12,.04],['rb','#ffb000',0,1.72,-1.1,1.1,.2,.05]];W=[[0,.28,.98,.28,.18,1],[-.6,.28,-.75,.28,.2,0],[.6,.28,-.75,.28,.2,0]];seat=[0,.32,.05];rad=1.3;}
  if(type==='hatch'||type==='car'){P=[['rb',color,0,.62,0,1.5,.55,2.9],['rb',dark,0,1.06,-.75,1.3,.46,1.05],['rb',color,0,1.32,-.78,1.2,.1,.85],['rb','#fff',0,.92,.7,.4,.04,1.2],['sph','#fff6cf',-.5,.66,1.42,.3,.22,.12],['sph','#fff6cf',.5,.66,1.42,.3,.22,.12],['box','#ff3b3b',-.55,.72,-1.46,.26,.14,.04],['box','#ff3b3b',.55,.72,-1.46,.26,.14,.04],['rb',dark,0,.4,1.4,1.4,.16,.2],['cyl',chr,.4,.36,-1.5,.14,.2,.14,Math.PI/2]];if(type==='car')P.push(['rb',dark,0,1.1,0,1.3,.5,1.5],['rb',color,0,1.38,0,1.2,.1,1.3]);else P.push(['box',dark,0,1.3,-1.45,1.4,.06,.3],['box',dark,-.5,1.1,-1.42,.06,.4,.1],['box',dark,.5,1.1,-1.42,.06,.4,.1]);W=[[-.7,.32,.95,.32,.22,1],[.7,.32,.95,.32,.22,1],[-.7,.32,-.95,.32,.22,0],[.7,.32,-.95,.32,.22,0]];seat=[0,.3,.1];rad=1.5;}
  if(type==='kart'){P=[['rb',color,0,.42,0,1.2,.3,2.3],['rb','#c9ced6',0,.62,.85,.8,.3,.7],['rb',dark,0,.8,-.4,.7,.7,.16],['rb','#8a8f98',0,.75,-.95,.9,.5,.5],['cyl',chr,-.35,1.1,-1,.12,.6,.12],['cyl',chr,.35,1.1,-1,.12,.6,.12],['box','#e8e4da',-.3,.6,.2,.62,.34,.08,0,.5],['box','#e8e4da',.4,.6,-.6,.1,.4,.7],['box',color,0,1.35,-1.2,1.6,.08,.4],['cyl','#ffc63a',.4,.95,.2,.08,.4,.08],['sph','#ffb000',.4,1.2,.2,.26,.32,.24],['sph','#ff3b3b',0,.6,-1.24,.3,.12,.06]];W=[[-.75,.32,.8,.32,.3,1],[.75,.32,.8,.32,.3,1],[-.75,.38,-.8,.38,.4,0],[.75,.38,-.8,.38,.4,0]];seat=[0,.05,-.1];rad=1.4;}
  if(type==='bus'){P=[['rb',color,0,1.9,0,2.9,2.5,8.4],['box','#fff',0,1.35,0,2.94,.3,8.2],['rb','#fff',0,3.2,0,2.6,.16,7.6],['rb',dark,0,2.2,4.16,2.4,1.1,.14],['rb',dark,0,2.4,-4.16,2,.8,.14],...[-3,-1.8,-.6,.6,1.8,3].flatMap(z=>[['rb','#ffe9a8',-1.44,2.35,z,.08,.8,.95],['rb','#ffe9a8',1.44,2.35,z,.08,.8,.95]]),['sph','#fff6cf',-1,1.05,4.2,.4,.4,.16],['sph','#fff6cf',1,1.05,4.2,.4,.4,.16],['box','#ff3b3b',-1.15,1.2,-4.22,.36,.26,.06],['box','#ff3b3b',1.15,1.2,-4.22,.36,.26,.06],['rb',dark,0,.75,-4.2,2.8,.24,.2],['rb','#8a5a2b',-.6,3.55,-1,1.1,.6,1.4],['rb','#5fa8d3',.6,3.5,.6,.9,.5,1.2],['cyl','#ff2e74',.4,3.5,-2.4,.7,1.6,.7,0,0,Math.PI/2]];W=[[-1.3,.5,2.6,.5,.4,1],[1.3,.5,2.6,.5,.4,1],[-1.3,.5,-2.6,.5,.4,0],[1.3,.5,-2.6,.5,.4,0]];rad=2.6;}
  if(type==='cow'){P=[['rb','#f4efe6',0,1.0,0,.75,.75,1.5],['rb','#6b4226',.1,1.1,-.3,.72,.62,.6],['rb','#f4efe6',0,1.35,.9,.42,.42,.6],['rb','#e8a6a0',0,1.26,1.2,.32,.24,.14],['cone','#d9c9a3',-.2,1.68,.8,.1,.3,.1,0,0,.4],['cone','#d9c9a3',.2,1.68,.8,.1,.3,.1,0,0,-.4],['sph','#1d1016',-.21,1.42,1,.06,.1,.1],['sph','#1d1016',.21,1.42,1,.06,.1,.1],...[[-.25,.5],[.25,.5],[-.25,-.5],[.25,-.5]].map(p=>['cyl','#e6dccb',p[0],.35,p[1],.17,.7,.17]),['cyl','#ffb000',0,1.12,.72,.5,.1,.5,1.2],['cyl','#f4efe6',0,1,-.8,.06,.7,.06,.2]];W=[];rad=1;}
  b.add(mesh(P)); for(const [x,y,z,r,w,f] of W){const p=new THREE.Group();p.position.set(x,y,z);const m=wheel(r,w);p.add(m);b.add(p);g.wheels.push(m);if(f)g.front.push(p);}
  g.seat=seat;g.rad=rad;g.type=type;
  if(o.rider){o.rider.position.set(...seat);const k=type==='auto'?.8:.86;o.rider.scale.multiplyScalar(k);b.add(o.rider);g.rider=o.rider;animChar(o.rider,0,0,{sit:1});}
  return g;
}
export function legPiece(s=1){
  const m=new THREE.Mesh(merge([['sph','#ffc21a',0,.25,0,.9,1.05,.8],['sph','#ffb000',.05,-.2,0,.55,.8,.5],['cyl','#fff3d6',.05,-.75,0,.16,.7,.16],['sph','#fff3d6',-.04,-1.12,0,.24,.22,.22],['sph','#fff3d6',.15,-1.12,0,.24,.22,.22]]),new THREE.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.28,emissive:'#a85a00',emissiveIntensity:.55})); m.scale.setScalar(s); m.castShadow=true; return m;
}
// ---------- particles ----------
export class Particles{
  constructor(scene,n=260){this.m=new THREE.InstancedMesh(U('box'),new THREE.MeshBasicMaterial(),n);this.m.frustumCulled=false;this.p=[];this.i=0;this.c=new THREE.Color();for(let i=0;i<n;i++){this.p.push({l:0,x:0,y:-99,z:0,vx:0,vy:0,vz:0,s:0,g:9});this.m.setMatrixAt(i,mat4(0,-99,0,0,0,0));this.m.setColorAt(i,this.c.set('#fff'));}scene.add(this.m);}
  add(x,y,z,vx,vy,vz,color,s=.14,l=.6,g=12){const i=this.i=(this.i+1)%this.p.length;Object.assign(this.p[i],{x,y,z,vx,vy,vz,s,l,L:l,g});this.m.setColorAt(i,this.c.set(color));this.m.instanceColor.needsUpdate=true;}
  burst(p,color,n=12,sp=5,s=.16){for(let i=0;i<n;i++)this.add(p.x,p.y,p.z,rnd(-sp,sp),rnd(sp*1.2),rnd(-sp,sp),Array.isArray(color)?pick(color):color,s*rnd(.6,1.4),rnd(.35,.8));}
  update(dt){this.p.forEach((q,i)=>{if(q.l<=0&&q.y===-99)return;q.l-=dt;if(q.l<=0){q.y=-99;this.m.setMatrixAt(i,mat4(0,-99,0,0,0,0));return;}q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;if(q.y<.05&&q.vy<0){q.vy*=-.3;q.vx*=.7;q.vz*=.7;}const s=q.s*Math.min(1,q.l/q.L*1.6);this.m.setMatrixAt(i,mat4(q.x,q.y,q.z,s,s,s,q.l*7,q.l*5,0));});this.m.instanceMatrix.needsUpdate=true;}
}
const foodCache={};
export function foodMesh(f,color,size){
  const k=f+size; if(!foodCache[k]) foodCache[k]=merge({biryani:[['sph','#ffa92e',0,0,0,2,1.8,2],['sph','#7a3a12',.5,.5,.4,.8,.7,.8],['sph','#fff3c4',-.6,.3,.5,.7,.7,.7],['cone','#49b52e',0,.95,0,.4,.6,.4]],chutney:[['sph','#5fd13c',0,0,0,2,2,2]],idli:[['sph','#fff8ea',0,0,0,2.2,.9,2.2]],vada:[['tor','#c77a2b',0,0,0,1.9,1.9,3,1.2]],fish:[['sph','#7fc7e8',0,0,0,1,1.2,2.8],['cone','#4f9cc4',0,0,-1.6,1.4,1.1,.4,Math.PI/2]],plate:[['cyl','#dfe5ea',0,0,0,2.4,.25,2.4],['sph','#7a2d12',0,.25,0,1.1,.9,1.1]],paper:[['box','#ffffff',0,0,0,2.2,.12,2.8],['box','#4fc3f7',0,.08,.2,1.6,.06,.3],['box','#4fc3f7',0,.08,-.4,1.6,.06,.3]],bolt:[['sph',color,0,0,0,1,1,2.6]],spanner:[['box','#c9ced6',0,0,0,.6,.4,3],['box','#c9ced6',0,0,1.5,1.4,.4,.7]],kettle:[['sph','#c9ced6',0,0,0,2,1.8,2],['cone','#c9ced6',1.1,.2,0,.5,1,.5,0,0,-1],['tor','#2b2530',0,1,0,1.2,1.2,1]]}[f]).scale(size,size,size);
  const m=new THREE.Mesh(foodCache[k],toonV); m.castShadow=true; return m;
}
export function disposeScene(s){s.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.material&&o.material!==toonV&&!o.isInstancedMesh){o.material.map?.dispose?.();o.material.dispose?.();}});}
