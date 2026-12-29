// Third-person shooter engine: Buffet Heist, Lab Lockdown, Attendance War.
import {THREE,clamp,lerp,rnd,pick,angDiff,rng,Batch,sign,sky,lights,canvasTex,makeChar,makeCat,animChar,mesh,basic,legPiece,Particles,foodMesh,disposeScene} from './core.js?v=4';
import {HEROES,CAST,FULL} from './data.js?v=4';
import {sfx} from './audio.js?v=4';
const V=THREE.Vector3;
const ICONS=['auto','cow','dosa','leg','cone'];
function icon(g,k,x,y,s){g.save();g.translate(x,y);g.scale(s/100,s/100);const R=(c,a,b,w,h,r=6)=>{g.fillStyle=c;g.beginPath();g.roundRect(a,b,w,h,r);g.fill();},E=(c,a,b,rx,ry=rx)=>{g.fillStyle=c;g.beginPath();g.ellipse(a,b,rx,ry,0,0,7);g.fill();};
  if(k==='auto'){R('#2b2530',-34,-34,60,12);R('#ffc21a',-34,-6,72,28);R('#1f9d55',-34,12,72,10);R('#2b2530',-32,-24,6,22);R('#2b2530',16,-24,6,22);E('#111',-20,26,10);E('#111',26,26,10);}
  if(k==='cow'){R('#f4efe6',-34,-14,56,32,14);E('#6b4226',-10,-2,12,9);E('#f4efe6',30,-14,14,12);E('#e8a6a0',38,-8,8,7);R('#d9ccb8',-28,14,8,20);R('#d9ccb8',10,14,8,20);E('#111',30,-18,3);}
  if(k==='dosa'){E('#e8e8ee',0,8,42,20);E('#d9923a',0,0,38,12);E('#f0b45c',-6,-3,28,6);E('#5fd13c',26,14,8,5);}
  if(k==='leg'){E('#c77a2b',-8,-10,24,22);R('#fff3d6',4,4,34,9,4);E('#fff3d6',38,4,7);E('#fff3d6',38,14,7);}
  if(k==='cone'){g.fillStyle='#ff6a1a';g.beginPath();g.moveTo(0,-36);g.lineTo(22,26);g.lineTo(-22,26);g.fill();R('#fff',-12,-4,24,9,0);R('#ff6a1a',-32,24,64,9,2);}
  g.restore();}
export class Shooter{
  constructor(ms,heroKey,ui){
    this.ms=ms;this.ui=ui;this.key=heroKey;this.hero=HEROES[heroKey];const s=this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(64,1,.1,600);this.t=0;this.state='idle';this.box=[];this.en=[];this.proj=[];this.rings=[];this.pick=[];this.shake=0;this.dmg=0;this.nap=0;
    this.b=new Batch();this['build_'+ms.id]();this.b.build(s);
    this.fx=new Particles(s,320);
    const m=this.m=makeChar(this.hero.look,heroKey,this.hero.gun.food);s.add(m);
    this.p={x:this.spawn[0],z:this.spawn[1],y:0,vy:0,yaw:this.spawn[2]||0,pitch:-.05,vx:0,vz:0,fT:0,pow:35,rockets:2,shield:0,inv:0,dash:0,dcd:0,rush:0};
    this.cat.g=makeCat(1.1);this.cat.g.position.set(this.cat.x,this.cat.y||0,this.cat.z);this.cat.g.rotation.y=this.cat.r||0;s.add(this.cat.g);
    this.decoyM=null;this.wave=-1;this.phase=0;
  }
  // ---- world helpers ----
  solid(x,z,w,d,h){this.box.push({x,z,hx:w/2,hz:d/2,h});}
  crate(c,x,y,z,w,h,d,ry=0){this.b.add('box',c,x,y+h/2,z,w,h,d,ry);if(y<1)this.solid(x,z,w,d,y+h);}
  floor(draw,size,rep){const t=canvasTex(256,256,draw);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);const m=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshLambertMaterial({map:t}));m.rotation.x=-Math.PI/2;m.receiveShadow=true;this.scene.add(m);}
  sg(t,x,y,z,w,h,ry=0,bg,fg){const s=sign(t,w,h,bg,fg);s.position.set(x,y,z);s.rotation.y=ry;this.scene.add(s);}
  people(n,f){for(let i=0;i<n;i++){const [x,z,r]=f(i),L={skin:pick(['#b9764a','#8f5a3a','#c98a5c','#d8a078']),shirt:pick(['#ff2e74','#ffb000','#39d9b0','#7a3fb0','#e8506a','#fff3dc']),pants:pick(['#fff3dc','#5b2a63','#26304f']),hair:'#1b1210',style:pick(['side','bun','pony','turban']),band:pick(['#ff2e74','#ffb000'])};const c=makeChar(L,'x');c.position.set(x,0,z);c.rotation.y=r;this.scene.add(c);(this.crowd||(this.crowd=[])).push(c);}}
  build_buffet(){
    this.bounds=[25,31];this.spawn=[0,-26,0];const b=this.b;
    this.sun=lights(this.scene,{hemi:['#ffc9e2','#7a3050',1.6],sun:['#ffe0a8',2,[14,32,-12]],fog:['#6b1f52',40,130]});this.sky=sky(this.scene,'#1b0a33','#5a1d5c','#c23c7a');
    this.floor((g,w,h)=>{g.fillStyle='#a81f4f';g.fillRect(0,0,w,h);g.strokeStyle='#ffb000';g.lineWidth=5;for(let r=16;r<120;r+=26){g.beginPath();for(let a=0;a<=64;a++){const q=a/64*Math.PI*2,k=r+Math.sin(q*8)*6;g.lineTo(128+Math.cos(q)*k,128+Math.sin(q)*k);}g.stroke();}g.fillStyle='#ff7a1a';for(const [x,y]of[[0,0],[256,0],[0,256],[256,256]]){g.beginPath();g.arc(x,y,40,0,7);g.fill();}},90,9);
    for(const s of[-1,1]){for(let z=-30;z<=30;z+=6){b.add('cyl','#ffd9a0',s*26,4.5,z,.8,9,.8);b.add('sph','#ffb000',s*26,9.2,z,1.3,1.3,1.3);b.add('box',(z/6)%2?'#ff2e74':'#ffb000',s*26.6,5.6,z+3,.3,6.8,5.4);b.add('box','#fff3dc',s*26.5,2,z+3,.5,.5,5.6);
        for(let k=0;k<7;k++)b.add('sph',k%2?'#ff7a1a':'#ffc21a',s*25.8,7.6-Math.sin(k/6*Math.PI)*1.3,z+k,.45,.45,.45);}}
    for(const s of[-1,1])for(let x=-24;x<=24;x+=6){b.add('box',(x/6)%2?'#7a1fa0':'#ff2e74',x+0,4.6,s*32.4,6,9.2,.4);b.add('sph','#ffb000',x+3,9.4,s*32.2,1.2,1.2,1.2);}
    // mandap stage
    this.crate('#ffb000',0,0,24,17,.7,9);b.add('box','#ff2e74',0,.72,24,16,.1,8);for(const s of[-1,1])for(const z of[21,27]){b.add('cyl','#fff3dc',s*7,3.6,z,.6,6,.6);b.add('cyl','#ff7a1a',s*7,2.2,z,.8,.4,.8);b.add('cyl','#ff7a1a',s*7,4.8,z,.8,.4,.8);}b.add('box','#7a1025',0,6.9,24,16.5,.7,8.4);b.add('cone','#ffb000',0,9,24,9,3.6,7);b.add('sph','#fff3dc',0,11,24,1,1,1);
    this.sg('SOMEBODY WEDS\nSOMEBODY',0,5.2,28.4,9,3,Math.PI,'#7a1025','#ffc21a');
    this.plate=legPiece(.01);b.add('cyl','#ffd23a',0,1.1,24,2.4,.2,2.4);b.add('cyl','#c9ced6',0,.9,24,1.2,.5,1.2);
    // buffet tables
    const food=['#ffa92e','#5fd13c','#c7401a','#fff3dc','#c77a2b','#ffde59'];for(const [x,z,L]of[[-13,-8,12],[13,-8,12],[-13,9,12],[13,9,12]]){this.crate('#fff3dc',x,0,z,2.6,1.15,L);b.add('box','#ff2e74',x,.6,z,2.7,.3,L+.1);for(let k=-2;k<=2;k++){b.add('cyl','#c9ced6',x,1.35,z+k*2.2,1.7,.4,1.7);b.add('hemi',food[(k+7)%6],x,1.5,z+k*2.2,1.5,.6,1.5);}}
    for(const [x,z]of[[-5,-3],[5,-3],[0,5],[-6,13],[6,13],[-20,0],[20,0]]){b.add('cyl','#fff3dc',x,.95,z,2.8,.12,2.8);b.add('cyl','#c23c7a',x,.5,z,2.4,.9,2.4);this.solid(x,z,2.3,2.3,1);b.add('sph','#ffb000',x,1.2,z,.5,.5,.5);for(let k=0;k<4;k++){const a=k*Math.PI/2+.6;b.add('box','#ffd9a0',x+Math.cos(a)*2,.5,z+Math.sin(a)*2,.6,.12,.6,-a);b.add('box','#ffd9a0',x+Math.cos(a)*2.3,.9,z+Math.sin(a)*2.3,.1,.9,.6,-a);}}
    for(let z=-24;z<=18;z+=8)for(let k=-12;k<=12;k++)b.add('sph',['#ffb000','#ff5a9a','#5fffd0','#fff'][(k+12)%4],k*2.1,9.4-Math.cos(k/12*1.5)*2.6,z,.3,.3,.3,0,0,0,1);
    for(const [x,z]of[[0,-10],[0,10]]){b.add('cone','#ffd23a',x,8.6,z,4.4,1.6,4.4,0,Math.PI);b.add('sph','#ffefb0',x,8,z,2,1.2,2,0,0,0,1);}
    this.people(16,i=>[(i%2?1:-1)*(21+(i%3)*1.6),-24+i*3.1,(i%2?-1:1)*Math.PI/2]);
    this.cat={x:-22.5,z:24,r:2.3};
    this.waves=[['cater',5],['cater',4,'bouncer',3],['cater',6,'bouncer',4,'drummer',1]];
  }
  build_lab(){
    this.bounds=[14,72];this.spawn=[0,-66,0];const b=this.b;this.narrow=1;
    this.sun=lights(this.scene,{hemi:['#a9c8ff','#4a2a6a',1.5],sun:['#cfe0ff',1.7,[8,36,-10]],fog:['#2a1c58',24,95]});this.sky=sky(this.scene,'#0d0a2a','#2a1c58','#5a35a0');
    this.floor((g,w,h)=>{g.fillStyle='#5a4f8a';g.fillRect(0,0,w,h);g.fillStyle='#665b9a';g.fillRect(0,0,128,128);g.fillRect(128,128,128,128);g.strokeStyle='#3b3168';g.lineWidth=4;g.strokeRect(0,0,128,128);g.strokeRect(128,128,128,128);},180,30);
    for(const s of[-1,1]){b.add('box','#6a5aa8',s*15,3.2,0,1,6.4,148);b.add('box','#ff2e74',s*14.45,2.4,0,.1,.16,148,0,0,0,1);b.add('box','#5fffd0',s*14.45,5.6,0,.1,.12,148,0,0,0,1);}
    for(const s of[-1,1])b.add('box','#6a5aa8',0,3.2,s*73,30,6.4,1);
    this.gates=[];for(const z of[-36,-6,24]){for(const s of[-1,1]){b.add('box','#8878c8',s*9.5,3.2,z,11,6.4,1.4);this.solid(s*9.5,z,11,1.4,9);}const d=mesh([['rb','#ff7a1a',-2,3,0,3.9,6,.6],['rb','#ff7a1a',2,3,0,3.9,6,.6],['box','#2b2530',0,3,.32,8,.5,.1],['box','#2b2530',0,3,-.32,8,.5,.1]]);d.position.set(0,0,z);this.scene.add(d);const bx={x:0,z,hx:4.2,hz:.7,h:9};this.box.push(bx);this.gates.push({d,bx,open:0});}
    this.terms=[];for(const [x,z,r]of[[-11.5,-41,1],[11.5,-11,-1],[-11.5,19,1]]){b.add('box','#c9ced6',x,.6,z,1.6,1.2,2);this.solid(x,z,1.6,2,1.3);const m=mesh([['rb','#2b2530',0,1.9,0,.3,1.3,1.8]]);m.position.set(x,0,z);this.scene.add(m);const sc=sign('HACK ME',1.6,1.1,'#5fffd0','#1b0a33');sc.position.set(x+r*.2,1.9,z);sc.rotation.y=r*Math.PI/2;this.scene.add(sc);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.9,.9,8,16,1,true),basic('#5fffd0',{transparent:true,opacity:.25,side:THREE.DoubleSide,depthWrite:false}));beam.position.set(x+r*2,4,z);this.scene.add(beam);this.terms.push({x:x+r*2,z,done:0,beam,sc});}
    const desk=(x,z)=>{this.crate('#d8c9a8',x,0,z,5,1.05,1.5);for(const k of[-1.5,0,1.5]){b.add('box','#2b2530',x+k,1.55,z,1.05,.8,.12);b.add('box',pick(['#4fc3f7','#5fffd0','#3b5bff']),x+k,1.55,z-.07,.9,.65,.02,0,0,0,1);}};
    for(const [x,z]of[[-6,-56],[6,-56],[-6,-49],[6,-49],[7,-42],[-7,-28],[7,-28],[-7,-20],[2,-14],[-9,-12],[8,2],[-4,4],[6,12],[-6,12],[7,18]])desk(x,z);
    for(const [x,z]of[[-12.5,-60],[12.5,-46],[12.5,-24],[-12.5,-2],[12.5,8]])this.rack(x,z);
    for(const [x,z]of[[-10.5,34],[10.5,34],[-10.5,52],[10.5,52]])this.rack(x,z);
    this.crate('#8878c8',0,0,66,16,.6,8);b.add('cyl','#ffd23a',0,1.2,68,3,1.2,3);b.add('cyl','#5fffd0',0,4.4,69,.2,7,.2,0,0,0,1);
    this.sg('SILENCE: SERVERS\nARE JUDGING YOU',0,5,-72.4,9,2.6,0,'#5fffd0','#1b0a33');this.sg('ERROR 404\nCHAIRS NOT FOUND',-14.4,4,-52,6,2.2,Math.PI/2,'#ff2e74','#fff3dc');this.sg('TURN IT OFF.\nLEAVE IT OFF.',14.4,4,-30,6,2.2,-Math.PI/2,'#ffb000');this.sg('CTRL+C CTRL+V\nCTRL+REGRET',-14.4,4,6,6,2.2,Math.PI/2,'#5fffd0');
    this.lasers=[];for(const z of[-31,-24,-1,6,13]){const l=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,28,6),basic('#ff2e74'));l.rotation.z=Math.PI/2;l.position.set(0,.55,z);this.scene.add(l);this.lasers.push({l,z,a:rnd(6),w:2.6});}
    for(const [x,z,r]of[[0,-50,6],[4,-40,5],[-5,-24,7],[5,-14,6],[0,1,8],[-5,14,6],[6,8,6]])this.drone(x,z,r);
    this.cat={x:12.4,z:-20,r:-1.6};
    this.tiles=[];
  }
  rack(x,z){this.crate('#3a2f66',x,0,z,2,4.4,3);for(let k=0;k<6;k++)this.b.add('box',k%3?'#5fffd0':'#ff2e74',x,.7+k*.62,z,2.06,.08,2.4,0,0,0,1);}
  build_war(){
    this.bounds=[29,29];this.round=29;this.spawn=[0,-20,0];const b=this.b;
    this.sun=lights(this.scene,{hemi:['#b8b0ff','#6a3a4a',1.5],sun:['#dfe6ff',2,[-18,34,-10]],fog:['#3a2566',45,170]});this.sky=sky(this.scene,'#100a30','#33236b','#8a3f88');
    this.floor((g,w,h)=>{g.fillStyle='#c2703f';g.fillRect(0,0,w,h);g.strokeStyle='#a65a30';g.lineWidth=4;for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=64)g.strokeRect(x+(y%64?32:0),y,64,32);},140,22);
    for(let k=0;k<4;k++){const R=31+k*2.4,n=46;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;if(Math.cos(a)>.72)continue;b.add('box',k%2?'#e8c9a0':'#d8a878',Math.sin(a)*R,(k+1)*.5,Math.cos(a)*R,R*2*Math.PI/n+.2,(k+1)*1,2.5,a);}}
    this.crate('#5b2a63',0,0,23,22,1,8);b.add('box','#ff2e74',0,.6,18.95,22,.3,.1);b.add('box','#7c1025',0,6,28,24,11,.6);for(let k=-5;k<=5;k++)b.add('cyl',k%2?'#a01535':'#7c1025',k*2.1,6,27.5,2.2,11,1);b.add('box','#ffb000',0,11.6,27.4,25,1.4,1.4);
    this.sg('DEAN\'S SHORT ANNOUNCEMENT\n(PART 1 OF 90)',0,8.4,26.8,13,3.2,Math.PI,'#fff3dc','#7c1025');
    for(const s of[-1,1]){for(let k=0;k<3;k++){b.add('box','#241c33',s*13.5,1.2+k*2.1,23,3,2,2.4);b.add('cyl','#5c5470',s*13.5,1.2+k*2.1,21.75,1.6,.1,1.6,0,Math.PI/2);b.add('cyl','#ffb000',s*13.5,1.2+k*2.1,21.7,.5,.1,.5,0,Math.PI/2);}this.solid(s*13.5,23,3,2.4,7);b.add('cyl','#8a7a96',s*20,7,18,.4,14,.4);b.add('box','#fff6cf',s*20,14,18,3,1.4,.4,-s*.7,0,0,1);}
    for(const [x,z,w,d,h]of[[-11,-6,5,1.4,1.3],[11,-6,5,1.4,1.3],[0,-3,1.4,5,1.3],[-14,8,1.4,5,1.3],[14,8,1.4,5,1.3],[-6,8,3,1.4,1.3],[6,8,3,1.4,1.3]]){this.crate('#8a5a3a',x,0,z,w,h,d);b.add('box','#c98a52',x,h+.05,z,w+.2,.12,d+.2);}
    for(const [x,z]of[[-20,-12],[20,-12],[-9,-19],[9,-19]]){b.add('cyl','#e8c9a0',x,.5,z,3.2,1,3.2);this.solid(x,z,2.8,2.8,1);b.add('cyl','#6b4230',x,2.6,z,.6,4,.6);b.add('sph','#3fa36f',x,5.6,z,5,3.6,5);b.add('sph','#58c48a',x+1,6.4,z,3,2.4,3);}
    const r=rng(5);for(let i=0;i<30;i++){const a=i/30*Math.PI*2,R=62+r()*16;b.add('win'+i%3,['#c98ac9','#e8a06a','#7fa6d8'][i%3],Math.sin(a)*R,8,Math.cos(a)*R,12,16+r()*12,12,a);}
    for(let i=0;i<40;i++){const a=i/40*Math.PI*2;if(Math.cos(a)>.72)continue;b.add('sph',['#ffb000','#ff5a9a','#5fffd0'][i%3],Math.sin(a)*37,6+Math.abs(Math.sin(i*.8)),Math.cos(a)*37,.5,.5,.5,0,0,0,1);}
    this.people(18,i=>{const a=.9+i*.25;return[Math.sin(a)*33.4,Math.cos(a)*33.4,a+Math.PI];});this.crowd.forEach(c=>c.position.y=2);
    this.cat={x:24.5,z:-6,r:-1.8};this.waves=[['register',7],['register',9,'bouncer',3],['register',11,'cater',4]];
  }
  // ---- enemies ----
  add(o){const e=Object.assign({x:0,z:0,y:0,vx:0,vz:0,hp:30,max:30,r:.6,h:1.9,cd:rnd(1,3),t:rnd(9),hit:0,sp:3,yaw:0},o);if(!e.g)e.g=makeChar(e.L,'x',e.gun);e.g.position.set(e.x,e.y,e.z);this.scene.add(e.g);this.en.push(e);return e;}
  drone(x,z,R){const g=new THREE.Group();const b=mesh([['sph','#ece6ff',0,0,0,1.1,.7,1.1],['sph','#ff2e74',0,-.05,.42,.42,.36,.3],['cyl','#5b2a9d',0,.3,0,.7,.16,.7],...[[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].map(p=>['cyl','#3a2f66',p[0],.15,p[1],.8,.06,.8]),['box','#3a2f66',0,.1,0,2.3,.08,.12,0,.785],['box','#3a2f66',0,.1,0,2.3,.08,.12,0,-.785]]);g.add(b);const c=new THREE.Mesh(new THREE.ConeGeometry(2.7,4.2,20,1,true),basic('#ffe08a',{transparent:true,opacity:.24,side:THREE.DoubleSide,depthWrite:false}));c.position.y=-2.1;g.add(c);g.cone=c;g.h=1;
    this.add({k:'drone',g,x,z,y:4.1,cx:x,cz:z,R,hp:26,max:26,r:.9,h:.8,al:0,fly:1});}
  wavespawn(w){for(let i=0;i<w.length;i+=2)for(let n=0;n<w[i+1];n++){const k=w[i];let a=rnd(6.3),x,z,tr=0;do{a=rnd(6.3);const R=this.round?rnd(12,22):rnd(12,26);x=Math.sin(a)*R*(this.round?1:.8);z=Math.cos(a)*R;}while(((x-this.p.x)**2+(z-this.p.z)**2<130||this.blocked(x,z,1)||(this.round&&z>17))&&tr++<40);
      const u={skin:pick(['#b9764a','#8f5a3a','#c98a5c']),hair:'#1b1210',boss:1};
      if(k==='cater')this.add({k,x,z,hp:40,max:40,sp:3.4,L:{...u,shirt:'#fff',pants:'#2b2530',style:'turban',band:'#ff2e74',plate:1,tache:1}});
      if(k==='bouncer')this.add({k,x,z,hp:75,max:75,sp:5,r:.75,L:{...u,shirt:'#26222e',pants:'#26222e',style:'bald',hair:'#111',specs:1,big:1}});
      if(k==='drummer')this.add({k,x,z,hp:110,max:110,sp:2.6,r:.8,L:{...u,shirt:'#ffb000',pants:'#ff2e74',style:'turban',band:'#5fffd0',big:1,tache:2}});
      if(k==='register')this.register(x,z);}
    sfx('whistle');}
  register(x,z){const g=new THREE.Group(),L=new THREE.Group(),R=new THREE.Group();for(const [q,s]of[[L,-1],[R,1]]){q.add(mesh([['box','#7c1025',s*.55,0,0,1.1,.09,1.4],['box','#fff8ea',s*.52,.08,0,1,.1,1.28],['box','#5b6fd6',s*.52,.14,.2,.7,.02,.05],['box','#5b6fd6',s*.52,.14,0,.7,.02,.05],['box','#ff3b3b',s*.52,.14,-.25,.5,.02,.12]]));g.add(q);}g.add(mesh([['sph','#fff',-.2,.2,.72,.26,.26,.2],['sph','#fff',.2,.2,.72,.26,.26,.2],['sph','#111',-.2,.2,.82,.1,.1,.08],['sph','#111',.2,.2,.82,.1,.1,.08]]));g.L=L;g.R=R;this.add({k:'register',g,x,z,y:rnd(4,7),hp:22,max:22,r:.85,h:.6,sp:6,fly:1,cd:rnd(1.5,5)});}
  boss(id){const C=CAST[id],[x,z]=id==='firewall'?[0,58]:id==='decibel'?[0,22]:[0,18];const b=this.bossE=this.add({k:id,boss:1,x,z,y:id==='decibel'?1:0,hp:id==='xerox'?620:id==='firewall'?430:760,r:.9,h:2.2,sp:id==='xerox'?4.6:2.6,L:{...C.look,boss:1,big:1},gun:id==='decibel'?'mic':null,yaw:Math.PI});b.max=b.hp;this.ui.boss(C.name,1);this.ui.big(C.name.toUpperCase()+'!');this.ui.bark(id);sfx('wave');this.ui.obj({xerox:'Find the REAL Captain Xerox. The copies get blurrier.',firewall:'Shoot the correct CAPTCHA tiles to drop the shield.',decibel:'JUMP over the shockwaves. Feed the Dean.'}[id]);
    if(id==='firewall'){b.shield=1;const s=new THREE.Mesh(new THREE.SphereGeometry(2.1,20,14),basic('#ff2e74',{transparent:true,opacity:.35,depthWrite:false}));s.position.y=1.2;b.g.add(s);b.sh=s;this.captcha();this.spin=0;this.arms=[0,1].map(i=>{const l=new THREE.Mesh(new THREE.BoxGeometry(24,.16,.16),basic('#ff2e74'));l.position.set(0,.5,46);this.scene.add(l);return l;});}}
  captcha(){for(const t of this.tiles)this.scene.remove(t.m);this.tiles=[];const k=this.cap=pick(ICONS),L=[k,k,k];while(L.length<9)L.push(pick(ICONS.filter(q=>q!==k)));L.sort(()=>Math.random()-.5);
    L.forEach((q,i)=>{const t=canvasTex(128,128,g=>{g.fillStyle='#ece6ff';g.fillRect(0,0,128,128);g.strokeStyle='#5b2a9d';g.lineWidth=8;g.strokeRect(4,4,120,120);icon(g,q,64,64,120);}),m=new THREE.Mesh(new THREE.BoxGeometry(2.5,2.5,.25),basic('#fff',{map:t}));m.position.set((i%3-1)*2.8,8.6-Math.floor(i/3)*2.8,64);m.rotation.y=Math.PI;this.scene.add(m);this.tiles.push({m,ok:q===k,done:0});});
    this.ui.captcha(({auto:'AUTO-RICKSHAWS',cow:'COWS',dosa:'DOSAS',leg:'LEG PIECES',cone:'TRAFFIC CONES'})[k]);}
  // ---- player api ----
  perk(k){const p=this.p;if(k==='rockets')p.rockets+=3;if(k==='shield')p.shield=16;if(k==='boost'||k==='power')p.pow=100;}
  backdrop(t){const a=t*.1+(this.narrow?0:2.6),c=this.cam;if(this.narrow){c.position.set(Math.sin(t*.2)*4,3.4,-68+((t*1.6)%26));c.lookAt(0,1.6,-30);}else{c.position.set(Math.sin(a)*17,6,Math.cos(a)*17-2);c.lookAt(0,2,6);}this.m.visible=true;this.idle(t);this.sun.follow(new V(0,0,this.narrow?-50:0));}
  idle(t){(this.crowd||[]).forEach((c,i)=>animChar(c,t+i,0,{wave:(i+Math.floor(t/3))%3===0}));animChar(this.m,t,0,{wave:1});this.m.position.set(this.p.x,this.p.y,this.p.z);this.m.rotation.y=this.p.yaw;}
  start(){this.state='go';this.ui.obj(this.ms.goal);this.ui.bark('H','start');this.ui.boss(null);this.nextT=2;if(this.narrow)this.ui.big('SNEAK!');}
  blocked(x,z,r,y=0){return this.box.some(b=>y<b.h-.25&&Math.abs(x-b.x)<b.hx+r&&Math.abs(z-b.z)<b.hz+r);}
  slide(o,r){for(const b of this.box){if(o.y>=b.h-.3)continue;const dx=o.x-b.x,dz=o.z-b.z,px=b.hx+r-Math.abs(dx),pz=b.hz+r-Math.abs(dz);if(px>0&&pz>0){if(px<pz)o.x+=Math.sign(dx||1)*px;else o.z+=Math.sign(dz||1)*pz;}}
    if(this.round){const d=Math.hypot(o.x,o.z);if(d>this.round-1){o.x*=(this.round-1)/d;o.z*=(this.round-1)/d;}}else{o.x=clamp(o.x,-this.bounds[0]+.7,this.bounds[0]-.7);o.z=clamp(o.z,-this.bounds[1]+.7,this.bounds[1]-.7);}}
  ground(x,z,y){let g=0;for(const b of this.box)if(y>=b.h-.3&&Math.abs(x-b.x)<b.hx+.25&&Math.abs(z-b.z)<b.hz+.25)g=Math.max(g,b.h);return g;}
  aimPoint(){const c=this.cam,o=c.position,d=c.getWorldDirection(new V());let best=null,bs=this.ui.touch?.2:.075;const L=[...this.en.filter(e=>!e.out).map(e=>new V(e.x,e.y+e.h*.55,e.z)),...this.tiles?.filter(t=>!t.done).map(t=>t.m.position)||[]];for(const q of L){const v=q.clone().sub(o),n=v.length();if(n>70||(q.x-this.p.x)*d.x+(q.z-this.p.z)*d.z<0)continue;const a=v.angleTo(d)-.45/n;if(a<bs){bs=a;best=q;}}
    this.aimed=best;if(best)return best.clone();let t=60;if(d.y<-.01)t=Math.min(t,-o.y/d.y);return o.clone().addScaledVector(d,t);}
  shoot(from,to,o){const m=o.rocket?mesh([['cyl','#ff2e74',0,0,0,.3,.9,.3,Math.PI/2],['cone','#ffb000',0,0,.65,.42,.4,.42,Math.PI/2],['cyl','#c9a26b',.12,0,-.9,.05,1.6,.05,Math.PI/2]]):foodMesh(o.food,o.color||'#fff',o.size||.2);m.position.copy(from);this.scene.add(m);const v=to.clone().sub(from).normalize();if(o.spread){v.x+=rnd(-1,1)*o.spread;v.y+=rnd(-1,1)*o.spread;v.z+=rnd(-1,1)*o.spread;}v.normalize().multiplyScalar(o.speed);m.lookAt(from.clone().add(v));this.proj.push({m,v,l:o.life||2.2,...o});}
  hurt(d,why){const p=this.p;if(this.state!=='go'||p.inv>0)return;if(p.shield>0){sfx('zap');p.shield=Math.max(0,p.shield-2);this.ui.pop('BLOCKED!',this.scr(p.x,p.y+2.3,p.z));p.inv=.25;return;}this.dmg+=d*this.hero.armour;p.inv=.35;this.shake=Math.min(.7,.25+d*.03);sfx('hurt');this.ui.hp(1-this.dmg/100);this.ui.flash();if(Math.random()<.22)this.ui.bark('H','hit');if(this.dmg>=100)this.end(false,why||'Attendance below 75%. You are officially detained.');}
  scr(x,y,z){const q=new V(x,y,z).project(this.cam);return q.z<1&&q.z>-1?q:null;}
  hitE(e,d,pos,col){if(e.out||e.sink)return;if(e.shield){sfx('zap');this.ui.pop('SHIELDED',this.scr(e.x,e.y+3,e.z));return;}e.hp-=d;e.hit=.18;if(e.k==='drone')e.al=5;if(e.boss){this.ui.boss(CAST[e.k].name,e.hp/e.max);if(Math.random()<.07)this.ui.bark(e.k);}
    if(e.k==='xerox'&&e.boss){const s=Math.floor(e.hp/e.max*4);if(s<(e.st??3)&&e.hp>0){e.st=s;this.clones(3-s);}}
    if(e.hp<=0){e.out=1;e.ot=0;sfx('full');this.p.pow=Math.min(100,this.p.pow+(e.boss?0:e.clone?5:12));this.ui.pop(e.clone?pick(['PAPER JAM!','JUST A COPY','LOW TONER']):pick(FULL),this.scr(e.x,e.y+2.4,e.z));this.fx.burst({x:e.x,y:e.y+1,z:e.z},e.clone?['#fff','#4fc3f7']:[col||'#ffb000','#ff2e74','#fff'],e.boss?80:18,e.boss?11:6);if(!e.boss&&Math.random()<.25)this.ui.bark('H','kill');if(!e.boss&&!e.clone&&Math.random()<.34)this.drop(e.x,e.z);if(e.boss)this.end(true,{xerox:'Captain Xerox is out of toner, paper and dignity.',firewall:'Humanity: verified. Vault: open. Wi-Fi: still bad.',decibel:'For the first time in 31 years, the campus is quiet.'}[e.k]);}}
  drop(x,z){const k=pick(['heal','rocket','heal']),m=k==='heal'?mesh([['cyl','#c9ced6',0,0,0,.6,.7,.6],['cyl','#8a4b22',0,.36,0,.52,.04,.52],['cyl','#c9ced6',0,-.36,0,.9,.08,.9]]):mesh([['cyl','#ff2e74',0,0,0,.3,.9,.3],['cone','#ffb000',0,.65,0,.42,.4,.42],['cyl','#c9a26b',.12,-.8,0,.05,1.2,.05]]);m.position.set(x,.9,z);this.scene.add(m);this.pick.push({k,m,l:16});}
  clones(n){this.ui.big(['','COPY!','COPY OF A COPY!','COPY OF A COPY OF A COPY!'][n]);sfx('zap');const b=this.bossE,q=[0,.35,.6,.85][n],mix=(c)=>'#'+new THREE.Color(c).lerp(new THREE.Color('#cfd6da'),q).getHexString(),L=CAST.xerox.look;for(let i=0;i<3+n;i++){const a=i/(3+n)*6.28;const e=this.add({k:'clone',clone:n,x:b.x+Math.cos(a)*3,z:b.z+Math.sin(a)*3,hp:34-n*8,max:34,sp:4.4-n*.7,h:2.2,r:.8,L:{...L,shirt:mix(L.shirt),skin:mix(L.skin),pants:mix(L.pants),hair:mix('#222'),apron:'#fff',boss:1,big:1}});e.g.scale.x*=1+n*.14;e.g.scale.y*=1-n*.08;this.slide(e,.8);}const a=rnd(6.3);b.x+=Math.cos(a)*6;b.z+=Math.sin(a)*6;this.slide(b,1);}
  power(){const p=this.p,k=this.key;p.pow=0;sfx('power');this.ui.bark('H','power');if(k==='proxy'){if(this.decoyM)this.scene.remove(this.decoyM);this.decoyM=makeChar(this.hero.look,this.key);this.decoyM.position.set(p.x,p.y,p.z);this.decoyM.rotation.y=p.yaw;this.decoyM.scale.z=.12;this.scene.add(this.decoyM);this.decoy={x:p.x,z:p.z,y:p.y,l:7};}
    if(k==='jaya'){this.dmg=Math.max(0,this.dmg-38);this.ui.hp(1-this.dmg/100);p.shield=9;}if(k==='baba')this.nap=6;if(k==='kavya')p.rush=7;if(k==='bisi'){sfx('meow');this.ring(p.x,p.z,'#ffb000',1);for(const e of this.en)if((e.x-p.x)**2+(e.z-p.z)**2<200)this.hitE(e,65);}this.fx.burst({x:p.x,y:1,z:p.z},[this.hero.color,'#ffb000','#fff'],40,9);}
  ring(x,z,color,mine,y=0,sp=11){const m=new THREE.Mesh(new THREE.TorusGeometry(1,.09,6,48),basic(color));m.rotation.x=Math.PI/2;m.position.set(x,y+.35,z);this.scene.add(m);this.rings.push({m,x,z,r:1,mine,sp});}
  boom(P,r,d){this.fx.burst(P,['#ff2e74','#ffb000','#5fffd0','#fff'],46,11,.26);sfx('crash');this.shake=Math.max(this.shake,.35);for(const e of [...this.en])if(!e.out&&(e.x-P.x)**2+(e.y+1-P.y)**2+(e.z-P.z)**2<r*r)this.hitE(e,d);}
  end(win,why){if(this.state==='over')return;this.state='over';this.win=win;sfx(win?'win':'lose');this.ui.captcha(null);this.ui.end(win,why,win?(this.dmg<35?3:this.dmg<70?2:1):0);}
  update(dt,inp){
    this.t+=dt;const p=this.p,go=this.state==='go',H=this.hero;
    p.yaw-=inp.lx;p.pitch=clamp(p.pitch-inp.ly,-.75,.6);const rush=p.rush>0?1.45:1;
    // movement
    const mx=go&&!this.hack?inp.mx:0,mz=go&&!this.hack?inp.mz:0,ln=Math.max(1,Math.hypot(mx,mz)),sp=(6.4+H.stats.speed*.16)*rush*(p.dash>0?2.7:1);const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),wx=(fx*mz-fz*mx)/ln*sp,wz=(fz*mz+fx*mx)/ln*sp,k=1-Math.exp(-dt*13);p.vx=lerp(p.vx,wx,k);p.vz=lerp(p.vz,wz,k);
    if(inp.dash){inp.dash=0;if(p.dcd<=0&&go){p.dash=.2;p.dcd=.9;p.inv=.3;sfx('jump');if(!mx&&!mz){p.vx=fx*16;p.vz=fz*16;}}}
    p.dash-=dt;p.dcd-=dt;p.inv-=dt;p.fT-=dt;p.rush-=dt;p.shield=Math.max(0,p.shield-dt);this.nap=Math.max(0,this.nap-dt);p.pow=Math.min(100,p.pow+dt*1.8);
    p.x+=p.vx*dt;p.z+=p.vz*dt;this.slide(p,.45);const gy=this.ground(p.x,p.z,p.y);if(inp.jump&&p.y<=gy+.02&&go){p.vy=9.6;p.y+=.03;sfx('jump');}inp.jump=0;p.vy-=25*dt;p.y+=p.vy*dt+12.5*dt*dt;if(p.y<=gy){p.y=gy;p.vy=0;}
    const s=Math.hypot(p.vx,p.vz);this.m.position.set(p.x,p.y,p.z);const mv=s>1&&!(inp.fire||p.fT>-.6);this.m.rotation.y+=angDiff(mv?Math.atan2(p.vx,p.vz):p.yaw,this.m.rotation.y)*Math.min(1,dt*14);
    animChar(this.m,this.t,s,{aim:mv?null:p.pitch,air:p.y>gy+.1});this.m.visible=!(p.inv>0&&p.dash<=0&&Math.floor(this.t*22)%2);
    this.camera(dt);const aim=this.aimPoint();this.ui.aim(!!this.aimed);
    if(go&&!this.hack){const from=new V(p.x-fz*.42+fx*.8,p.y+1.35,p.z+fx*.42+fz*.8);
      if(inp.fire&&p.fT<=0){const g=H.gun;p.fT=Math.max(p.fT,-dt)+g.rate/(p.rush>0?2:1);for(let i=0;i<g.n;i++)this.shoot(from,aim,{...g,mine:1});sfx('shot');this.fx.add(from.x,from.y,from.z,fx*3,1,fz*3,g.color,.3,.15);this.shake=Math.max(this.shake,.05);}
      if(inp.rocket){inp.rocket=0;if(p.rockets>0){p.rockets--;this.shoot(from,aim,{rocket:1,mine:1,speed:30,dmg:75,splash:5.5,life:3,tg:this.aimed&&this.en.find(e=>!e.out&&Math.hypot(e.x-this.aimed.x,e.z-this.aimed.z)<.5)});sfx('boost');this.shake=.25;}else sfx('bad');}
      if(inp.power){inp.power=0;if(p.pow>=100)this.power();else sfx('bad');}}
    const ed=dt*(this.nap>0?.22:1);
    this.updE(ed,go);this.updP(dt,ed,go);
    this.rings=this.rings.filter(r=>{const d=r.mine?dt:ed;r.r+=r.sp*d;r.m.scale.set(r.r,r.r,1+r.r*.1);if(go&&!r.mine){const q=Math.hypot(p.x-r.x,p.z-r.z);if(Math.abs(q-r.r)<.55&&p.y<r.m.position.y+.35&&!r.h){r.h=1;this.hurt(15,'The Dean\'s announcement flattened you. Jump over the rings next time.');}}if(r.r>34){this.scene.remove(r.m);return false;}return true;});
    this.pick=this.pick.filter(q=>{q.l-=dt;q.m.rotation.y+=dt*3;q.m.position.y=.9+Math.sin(this.t*4)*.12;if((q.m.position.x-p.x)**2+(q.m.position.z-p.z)**2<2.4){q.l=0;sfx('pick');if(q.k==='heal'){this.dmg=Math.max(0,this.dmg-14);this.ui.hp(1-this.dmg/100);this.ui.pop('KAAPI! +ATTENDANCE',this.scr(p.x,p.y+2.3,p.z));}else{p.rockets++;this.ui.pop('+1 ROCKET',this.scr(p.x,p.y+2.3,p.z));}}if(q.l<=0){this.scene.remove(q.m);return false;}return true;});
    if(this.decoy){this.decoy.l-=dt;this.decoyM.rotation.z=Math.sin(this.t*9)*.1;if(this.decoy.l<=0){this.fx.burst({x:this.decoy.x,y:1,z:this.decoy.z},['#c9a26b','#fff'],24);this.scene.remove(this.decoyM);this.decoy=null;}}
    const c=this.cat;if(c.g.visible){c.g.tail.rotation.z=Math.sin(this.t*4)*.5;if((c.x-p.x)**2+(c.z-p.z)**2<6){c.g.visible=false;sfx('meow');this.fx.burst({x:c.x,y:.6,z:c.z},'#f28a2e',20);this.ui.paw();}}
    if((this.ct=(this.ct||0)+dt)>.06){this.ct=0;(this.crowd||[]).forEach((q,i)=>animChar(q,this.t+i,0,{wave:(i+Math.floor(this.t/3))%4===0}));}
    if(go)this['flow_'+this.ms.id](dt,inp);this.fx.update(dt);this.sun.follow(new V(p.x,0,p.z));this.sky.position.set(p.x,0,p.z);
    this.ui.shoot({rockets:p.rockets,pow:p.pow,shield:p.shield>0});
  }
  flow_waves(dt,boss){if(this.bossE)return;const left=this.en.filter(e=>!e.out).length;if(this.wave>=0)this.ui.stat(left+'<small> hungry</small>',`Wave ${this.wave+1}/${this.waves.length}`);if(left===0){this.nextT-=dt;if(this.nextT<=0){this.nextT=2.2;this.wave++;if(this.wave>=this.waves.length)this.boss(boss);else{this.ui.big('WAVE '+(this.wave+1));this.wavespawn(this.waves[this.wave]);}}}}
  flow_buffet(dt){this.flow_waves(dt,'xerox');if(this.bossE)this.ui.stat(this.en.filter(e=>e.clone&&!e.out).length+'<small> copies</small>','Boss');}
  flow_war(dt){this.flow_waves(dt,'decibel');if(this.bossE)this.ui.stat(this.en.filter(e=>e.k==='register'&&!e.out).length+'<small> registers</small>','Boss');}
  flow_lab(dt,inp){const p=this.p;
    for(const l of this.lasers){l.l.position.z=l.z+Math.sin(this.t*.9+l.a)*l.w;if(Math.abs(p.z-l.l.position.z)<.35&&p.y<.45)this.hurt(9,'Lasered. In a lab with no chairs.');}
    this.gates.forEach(g=>{if(g.open&&g.d.position.y>-6.2)g.d.position.y-=dt*5;});
    let near=null;this.terms.forEach((t,i)=>{t.beam.material.opacity=t.done?0:.18+Math.sin(this.t*5)*.1;if(!t.done&&(t.x-p.x)**2+(t.z-p.z)**2<4.5)near=[t,i];});
    if(this.hack){if(inp.seq){const d=inp.seq;inp.seq=null;if(d===this.hack.s[this.hack.n]){this.hack.n++;sfx('ok');if(this.hack.n>=this.hack.s.length){const {t,i}=this.hack;t.done=1;this.hack=null;this.ui.hack(null);sfx('power');this.gates[i].open=1;this.gates[i].bx.h=-1;this.ui.big(['ACCESS GRANTED','PASSWORD WAS "PASSWORD"','I\'M IN. (WE\'RE IN.)'][i]);this.p.pow=Math.min(100,this.p.pow+30);return;}}else{sfx('bad');this.hack.n=0;this.shake=.2;for(const e of this.en)if(e.k==='drone'&&Math.abs(e.z-p.z)<22)e.al=3;}this.ui.hack(this.hack);}
      if(inp.cancel){inp.cancel=0;this.hack=null;this.ui.hack(null);}}
    else{this.ui.prompt(near?'Press E to hack':null);if(near&&inp.use){this.hack={t:near[0],i:near[1],n:0,s:Array.from({length:5+near[1]},()=>pick('UDLR'))};this.ui.prompt(null);this.ui.hack(this.hack);inp.seq=null;}}
    inp.use=0;
    const d=this.terms.filter(t=>t.done).length;if(!this.bossE){this.ui.stat(d+'<small>/3 hacked</small>',this.en.some(e=>e.al>0&&!e.out)?'SPOTTED!':'Undetected');if(d===3){this.ui.obj('The vault is ahead. Go through the last door.');if(p.z>30){this.boss('firewall');this.gates[2].open=0;this.gates[2].bx.h=9;this.gates[2].d.position.y=0;}}}
    else{const b=this.bossE;if(!b.out){this.spin+=dt*(this.nap>0?.15:.62);this.arms.forEach((l,i)=>{const a=this.spin*(i?-1:1)+i;l.rotation.y=a;const dx=p.x,dz=p.z-46,r=Math.hypot(dx,dz),perp=Math.abs(dx*Math.sin(a)+dz*Math.cos(a));if(perp<.35&&r<12&&p.y<.45)this.hurt(7,'You failed the CAPTCHA. Physically.');});
        if(b.shield){this.ui.stat(this.tiles.filter(t=>t.ok&&!t.done).length+'<small> tiles left</small>','Shield up');}else{b.open-=dt;this.ui.stat(Math.ceil(b.open)+'<small> s</small>','SHIELD DOWN!');if(b.open<=0){b.shield=1;b.sh.visible=true;this.captcha();this.ui.bark('firewall');sfx('zap');}}}}
  }
  updE(dt,go){const p=this.p;
    this.en=this.en.filter(e=>{const g=e.g;e.t+=dt;e.hit=Math.max(0,e.hit-dt);
      if(e.out){e.ot+=dt;if(e.fly){e.y=Math.max(.3,e.y-dt*8);g.rotation.z+=dt*6;if(g.cone)g.cone.visible=false;}else if(g.legs){animChar(g,e.t,0,{sit:1});g.position.y=e.y-.62*g.scale.y;g.rotation.y+=dt*(e.boss?1:.5);}if(e.fly)g.position.set(e.x,e.y,e.z);if(e.ot>(e.clone?.35:2.4)&&!e.boss){this.scene.remove(g);return false;}return true;}
      const T=this.decoy&&e.k!=='drone'?this.decoy:p,dx=T.x-e.x,dz=T.z-e.z,d=Math.hypot(dx,dz)||1,ux=dx/d,uz=dz/d;let vx=0,vz=0,shout=0;e.cd-=dt;
      const bolt=(o={})=>{const f=new V(e.x+ux*.9,e.y+(o.fy??1.4),e.z+uz*.9),lead=d/(o.speed||15)*.45,to=new V(T.x+(T===p?p.vx*lead:0),(T.y||0)+1,T.z+(T===p?p.vz*lead:0));this.shoot(f,to,{speed:15,dmg:9,size:.2,life:4,food:'plate',...o});};
      if(go)switch(e.k){
        case'cater':case'drummer':{const want=e.k==='cater'?11:8,s=d>want+2?1:d<want-3?-1:0,st=Math.sin(e.t*.8+e.max)*.8;vx=(ux*s-uz*st)*e.sp;vz=(uz*s+ux*st)*e.sp;if(e.cd<0){if(e.k==='cater'){e.cd=rnd(1.8,3.2);bolt();}else{e.cd=3.4;this.ring(e.x,e.z,'#ffb000',0,0,9);sfx('wave');}}break;}
        case'bouncer':{if(e.ch>0){e.ch-=dt;vx=e.dx*13;vz=e.dz*13;if(d<1.7&&T===p){this.hurt(14);p.vx=ux*22;p.vz=uz*22;e.ch=0;}}else{vx=ux*e.sp*.75;vz=uz*e.sp*.75;if(e.wind>0){vx=vz=0;e.wind-=dt;if(e.wind<=0){e.ch=.85;e.dx=ux;e.dz=uz;}}else if(e.cd<0&&d<13){e.cd=rnd(3,4.4);e.wind=.6;this.ui.pop('!',this.scr(e.x,e.y+3,e.z));}}break;}
        case'drone':{const a=e.t*.55+e.cx;if(e.al>0){e.al-=dt;const h=d>9?1:d<6?-1:0;e.x+=ux*h*4*dt;e.z+=uz*h*4*dt;e.x=clamp(e.x,-13,13);const gz=[-36,-6,24].filter((z,i)=>!this.gates[i].open);for(const z of gz)if(Math.sign(e.z-z)!==Math.sign(e.cz-z))e.z=z+Math.sign(e.cz-z)*1.5;if(e.cd<0&&d<20){e.cd=1.5;bolt({food:'bolt',color:'#ff2e74',size:.17,speed:17,dmg:8,fy:-.1});sfx('zap');}g.cone.material.color.set('#ff2e74');}else{const tx=e.cx+Math.cos(a)*e.R,tz=e.cz+Math.sin(a*1.3)*e.R*.7;e.x=lerp(e.x,tx,dt*1.2);e.z=lerp(e.z,tz,dt*1.2);g.cone.material.color.set('#ffe08a');if(d<2.5&&p.y<3){e.al=7;sfx('whistle');this.ui.pop('SPOTTED!',this.scr(e.x,e.y+1,e.z));}}e.y=4.1+Math.sin(e.t*2)*.2;break;}
        case'register':{if(e.dv>0){e.dv-=dt;e.x+=e.dx*15*dt;e.z+=e.dz*15*dt;e.y=Math.max(1.1,e.y+e.dy*15*dt);if((T.x-e.x)**2+(T.z-e.z)**2<1.7&&Math.abs((T.y||0)+1-e.y)<1.5){if(T===p){this.hurt(10);this.ui.pop('ABSENT!',this.scr(p.x,p.y+2.5,p.z));}e.dv=0;}}else{const a=e.t*.5+e.max+e.sp,R=9;e.x+=(T.x+Math.cos(a)*R-e.x)*dt*.8;e.z+=(T.z+Math.sin(a)*R-e.z)*dt*.8;e.y=lerp(e.y,5+Math.sin(e.t*1.7),dt*2);if(e.cd<0){e.cd=rnd(3,6);const D=new V(dx,1-e.y,dz).normalize();e.dx=D.x;e.dy=D.y;e.dz=D.z;e.dv=1.1;}}break;}
        case'clone':{if(e.clone>=2&&Math.sin(e.t*1.3+e.x)>0){vx=Math.sin(e.t*2)*e.sp;vz=Math.cos(e.t*2.2)*e.sp;}else{vx=ux*e.sp*.8;vz=uz*e.sp*.8;}if(e.cd<0){e.cd=rnd(2.4,4.4);if(Math.random()<1.1-e.clone*.3)bolt({food:'paper',size:.17,dmg:6});else this.ui.pop('?',this.scr(e.x,e.y+3,e.z));}break;}
        case'xerox':{const st=Math.sin(e.t*.7)*1.1,s=d>12?1:d<7?-1:0;vx=(ux*s-uz*st)*e.sp;vz=(uz*s+ux*st)*e.sp;if(e.cd<0){e.cd=1.7;for(let i=-2;i<=2;i++){const a=Math.atan2(ux,uz)+i*.17;this.shoot(new V(e.x+ux,e.y+1.6,e.z+uz),new V(e.x+Math.sin(a)*d,(T.y||0)+1,e.z+Math.cos(a)*d),{food:'paper',size:.2,speed:14,dmg:9,life:3});}sfx('zap');}break;}
        case'firewall':{e.x=Math.sin(e.t*.5)*6;if(!e.shield){e.x=Math.sin(e.t*.9)*4;}if(e.cd<0){e.cd=e.shield?2.3:1.3;for(const o of[-.16,.16]){const a=Math.atan2(ux,uz)+o;this.shoot(new V(e.x,1.7,e.z-1),new V(e.x+Math.sin(a)*d,(p.y||0)+1,e.z+Math.cos(a)*d),{food:'bolt',color:'#ff2e74',size:.2,speed:15,dmg:6,life:4});}sfx('zap');}break;}
        case'decibel':{const rage=e.hp<e.max*.5;if(!e.land&&e.hp<e.max*.75){e.land=1;this.ui.big('ENCORE!');for(let i=0;i<4;i++)this.register(rnd(-15,15),rnd(-10,10));}if(e.land){vx=ux*(d>7?3.4:0)-uz*Math.sin(e.t*.6)*2.4;vz=uz*(d>7?3.4:0)+ux*Math.sin(e.t*.6)*2.4;}if(rage&&!e.r2){e.r2=1;this.ui.big('VOLUME: ALL OF IT');for(let i=0;i<6;i++)this.register(rnd(-15,15),rnd(-10,10));}
          if(e.cd<0){e.n=(e.n||0)+1;if(e.n%3){e.cd=rage?1.7:2.5;this.ring(e.x,e.z,'#ff3b3b',0,this.ground(p.x,p.z,p.y)>.9?0:0,rage?13:11);sfx('wave');this.shake=.2;}else{e.cd=1.8;for(let i=-3;i<=3;i++){const a=Math.atan2(ux,uz)+i*.2;this.shoot(new V(e.x+ux,e.y+2,e.z+uz),new V(e.x+Math.sin(a)*d,(T.y||0)+1,e.z+Math.cos(a)*d),{food:'bolt',color:'#ffb000',size:.24,speed:13,dmg:9,life:4});}}}shout=e.cd<.5||e.cd>1.6;break;}
      }
      if(!e.fly&&e.k!=='firewall'){e.x+=vx*dt;e.z+=vz*dt;if(e.boss&&e.k==='decibel'&&!e.land)e.y=1;else{for(const o of this.en)if(o!==e&&!o.fly&&!o.out){const qx=e.x-o.x,qz=e.z-o.z,q=Math.hypot(qx,qz);if(q<e.r+o.r&&q>0){e.x+=qx/q*(e.r+o.r-q)*.5;e.z+=qz/q*(e.r+o.r-q)*.5;}}const y0=e.y;this.slide(e,e.r);e.y=lerp(y0,this.ground(e.x,e.z,y0),Math.min(1,dt*10));}}
      g.position.set(e.x,e.y+(e.k==='firewall'?.6:0),e.z);const ty=Math.atan2(ux,uz);g.rotation.y+=angDiff(ty,g.rotation.y)*Math.min(1,dt*8);const q=e.hit>0?1.12:1;if(!e.bs)e.bs=g.scale.clone();g.scale.copy(e.bs).multiplyScalar(q);
      if(e.k==='register'){const f=Math.sin(e.t*(e.dv>0?30:12))*.6+.25;g.L.rotation.z=-f;g.R.rotation.z=f;}else if(g.legs)animChar(g,e.t,Math.hypot(vx,vz),{shout,aim:e.cd<.4&&e.k!=='bouncer'?0:null,wave:e.wind>0});
      return true;});}
  updP(dt,ed,go){const p=this.p;this.proj=this.proj.filter(q=>{const d=q.mine?dt:ed;q.l-=d;if(q.rocket&&q.tg&&!q.tg.out){const s=q.v.length();q.v.normalize().lerp(new V(q.tg.x,q.tg.y+1,q.tg.z).sub(q.m.position).normalize(),Math.min(1,dt*6)).normalize().multiplyScalar(s);q.m.lookAt(q.m.position.clone().add(q.v));}
      const a=q.m.position,steps=Math.ceil(q.v.length()*d/.7)||1;let dead=q.l<=0;
      for(let i=0;i<steps&&!dead;i++){a.addScaledVector(q.v,d/steps);
        if(a.y<.05||this.box.some(b=>a.y<b.h&&Math.abs(a.x-b.x)<b.hx&&Math.abs(a.z-b.z)<b.hz)||Math.abs(a.x)>this.bounds[0]+4||Math.abs(a.z)>this.bounds[1]+3){dead=1;if(q.mine){if(q.rocket)this.boom(a,q.splash,q.dmg);else{this.fx.burst(a,q.color,5,3);if(q.splash)for(const e of this.en)if((e.x-a.x)**2+(e.z-a.z)**2+(e.y+1-a.y)**2<q.splash**2)this.hitE(e,q.dmg*.6);}}break;}
        if(q.mine){for(const t of this.tiles||[])if(!t.done&&this.bossE?.shield&&Math.abs(a.x-t.m.position.x)<1.35&&Math.abs(a.y-t.m.position.y)<1.35&&Math.abs(a.z-t.m.position.z)<.6){dead=1;if(t.ok){t.done=1;t.m.material.color.set('#5fff8a');sfx('pick');this.fx.burst(a,'#5fffd0',16);if(!this.tiles.some(x=>x.ok&&!x.done)){const b=this.bossE;b.shield=0;b.sh.visible=false;b.open=9;this.ui.captcha(null);this.ui.big('YOU ARE HUMAN!');sfx('power');}}else{t.done=1;t.m.material.color.set('#ff5a5a');sfx('bad');p.inv=0;this.hurt(6);this.ui.pop('ARE YOU A ROBOT?',this.scr(a.x,a.y,a.z));}break;}
          if(!dead)for(const e of this.en)if(!e.out&&q.last!==e&&(a.x-e.x)**2+(a.z-e.z)**2<(e.r+(q.size||.2)*.8)**2&&a.y>e.y-(e.fly?e.h:.1)&&a.y<e.y+e.h+.35){
            if(q.rocket){this.boom(a,q.splash,q.dmg);dead=1;break;}sfx('splat');this.fx.burst(a,q.color,8,4);this.hitE(e,q.dmg,a,q.color);if(q.splash){for(const o of[...this.en])if(o!==e&&!o.out&&(o.x-a.x)**2+(o.z-a.z)**2+(o.y+1-a.y)**2<q.splash**2)this.hitE(o,q.dmg*.6);}
            const n=q.bounce>0&&this.en.filter(o=>o!==e&&!o.out).sort((x,y)=>(x.x-a.x)**2+(x.z-a.z)**2-(y.x-a.x)**2-(y.z-a.z)**2)[0];if(n&&(n.x-a.x)**2+(n.z-a.z)**2<150){q.bounce--;q.last=e;q.v.copy(new V(n.x,n.y+n.h*.5,n.z).sub(a).normalize().multiplyScalar(40));q.l=1;}else dead=1;break;}}
        else{const T=this.decoy;if(T&&(a.x-T.x)**2+(a.z-T.z)**2<.6&&a.y<T.y+2){dead=1;this.fx.burst(a,'#c9a26b',8);}else if(go&&(a.x-p.x)**2+(a.z-p.z)**2<.42&&a.y>p.y&&a.y<p.y+2){dead=1;this.hurt(q.dmg);this.fx.burst(a,['#fff','#ff2e74'],8,4);}}}
      if(q.rocket)this.fx.add(a.x,a.y,a.z,rnd(-1,1),rnd(-1,1),rnd(-1,1),pick(['#ffb000','#ff2e74','#fff','#5fffd0']),.24,.4,2);else if(!q.rocket)q.m.rotation.x+=dt*8;
      if(dead){this.scene.remove(q.m);return false;}return true;});}
  camera(dt){const p=this.p,c=this.cam;if(this.state==='over'&&this.win){const a=this.t*.35,b=this.bossE;c.position.set(b.x+Math.sin(a)*7,3.2,b.z+Math.cos(a)*7);c.lookAt(b.x,1.4,b.z);return;}
    const fx=Math.sin(p.yaw),fz=Math.cos(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);this.cy=lerp(this.cy??p.y,p.y,Math.min(1,dt*10));const hx=p.x-fz*.85,hz=p.z+fx*.85,hy=this.cy+1.95;let D=4.6;for(let i=1;i<=9;i++){const q=i/9*4.6,x=hx-fx*cp*q,z=hz-fz*cp*q,y=hy-sp*q;if(this.box.some(b=>y<b.h&&Math.abs(x-b.x)<b.hx+.25&&Math.abs(z-b.z)<b.hz+.25)||(this.narrow&&(Math.abs(x)>14||Math.abs(z)>72))){D=Math.max(.8,q-.6);break;}}
    this.cd=lerp(this.cd??D,D,Math.min(1,dt*(D<(this.cd??D)?30:6)));this.shake=Math.max(0,this.shake-dt*1.5);c.position.set(hx-fx*cp*this.cd+rnd(-1,1)*this.shake*.2,Math.max(.25,hy-sp*this.cd+rnd(-1,1)*this.shake*.2),hz-fz*cp*this.cd);c.lookAt(c.position.x+fx*cp,c.position.y+sp,c.position.z+fz*cp);c.updateMatrixWorld();}
  map(g,s){const p=this.p,k=s/2/26;g.clearRect(0,0,s,s);g.save();g.translate(s/2,s/2);g.rotate(p.yaw);const X=x=>-(x-p.x)*k,Y=z=>-(z-p.z)*k;g.fillStyle='#5b2a63';g.beginPath();g.arc(0,0,s/2,0,7);g.fill();g.fillStyle='#a888b8';for(const b of this.box)if(b.h>0)g.fillRect(X(b.x)-b.hx*k,Y(b.z)-b.hz*k,b.hx*2*k,b.hz*2*k);
    const dot=(x,z,c,r)=>{g.fillStyle=c;g.beginPath();g.arc(X(x),Y(z),r,0,7);g.fill();};for(const e of this.en)if(!e.out)dot(e.x,e.z,e.boss?'#ffb000':'#ff2e74',e.boss?8:5);(this.terms||[]).forEach(t=>t.done||dot(t.x,t.z,'#5fffd0',6));this.pick.forEach(q=>dot(q.m.position.x,q.m.position.z,'#fff',3));g.restore();g.fillStyle='#fff3dc';g.beginPath();g.moveTo(s/2,s/2-9);g.lineTo(s/2+7,s/2+7);g.lineTo(s/2-7,s/2+7);g.fill();}
  dispose(){disposeScene(this.scene);}
}
