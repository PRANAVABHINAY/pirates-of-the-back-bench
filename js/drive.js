// Racing engine: Hostel Road GP and Leg Piece Express.
import {THREE,clamp,lerp,rnd,pick,angDiff,rng,Batch,sign,sky,lights,canvasTex,makeChar,makeVehicle,makeCat,animChar,mesh,basic,legPiece,Particles,foodMesh,disposeScene} from './core.js?v=4';
import {HEROES,CAST,SIGNS,FULL,CREW} from './data.js?v=4';
import {sfx,engine} from './audio.js?v=4';
const V=THREE.Vector3;
const TRACKS={
  gp:{W:8,laps:3,pts:[[0,0,-150],[70,0,-160],[125,0,-120],[118,0,-50],[60,0,-22],[55,0,30],[115,3,60],[130,9,115],[80,9,155],[10,4,140],[-30,0,95],[-22,0,40],[-70,0,10],[-130,0,30],[-160,0,-25],[-135,0,-90],[-70,0,-118]]},
  express:{W:10,laps:99,pts:[[0,0,-250],[110,0,-262],[210,0,-215],[250,0,-110],[205,5,-20],[215,11,80],[260,11,170],[210,11,255],[100,8,265],[20,2,215],[-60,0,235],[-150,0,265],[-235,0,205],[-225,0,100],[-160,0,40],[-190,0,-50],[-250,0,-120],[-200,0,-215],[-100,0,-225]]}
};
export class Race{
  constructor(ms,heroKey,ui){
    this.ms=ms;this.ui=ui;this.exp=ms.id==='express';this.hero=HEROES[heroKey];this.key=heroKey;this.T=TRACKS[ms.id];
    const s=this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(68,1,.2,700);this.t=0;this.state='idle';this.shake=0;this.proj=[];this.haz=[];this.items=[];this.timeScale=1;
    this.sun=lights(s,this.exp?{hemi:['#b9c4ff','#8a4a68',1.9],sun:['#ffd0a0',1.9,[40,45,-20]],fog:['#6b3560',70,330],span:42}:{hemi:['#c9b4ff','#7a456c',2.1],fog:['#51265c',60,300],span:42});
    this.sky=sky(s,...(this.exp?['#1c1140','#6d2f6e','#c25a5a']:['#160a30','#4b1f63','#b0447a']));
    this.fx=new Particles(s);this.buildTrack();this.buildCity();this.spawn();
  }
  buildTrack(){
    const c=new THREE.CatmullRomCurve3(this.T.pts.map(p=>new V(...p)),true,'centripetal'),N=this.N=this.exp?900:560;this.len=c.getLength();
    this.P=c.getSpacedPoints(N).slice(0,N);this.seg=this.len/N;
    this.D=this.P.map((p,i)=>{const a=this.P[(i+N-1)%N],b=this.P[(i+1)%N];return new V(b.x-a.x,0,b.z-a.z).normalize();});
    this.C=this.P.map((p,i)=>Math.abs(angDiff(Math.atan2(this.D[(i+6)%N].x,this.D[(i+6)%N].z),Math.atan2(this.D[i].x,this.D[i].z)))/(6*this.seg));
    const W=this.T.W,pos=[],uv=[],ix=[];
    for(let i=0;i<=N;i++){const j=i%N,p=this.P[j],d=this.D[j];pos.push(p.x-d.z*-W,p.y+.03,p.z+d.x*-W,p.x-d.z*W,p.y+.03,p.z+d.x*W);uv.push(0,i*this.seg/14,1,i*this.seg/14);if(i<N){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
    const r=rng(9),tex=canvasTex(256,256,(x,w,h)=>{x.fillStyle='#5d5270';x.fillRect(0,0,w,h);for(let i=0;i<900;i++){x.fillStyle=r()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.1)';x.fillRect(r()*w,r()*h,3,3);}x.fillStyle='#ffc63a';x.fillRect(12,0,6,h);x.fillRect(w-18,0,6,h);x.fillStyle='#f4ecff';x.fillRect(w/3-3,0,6,h*.5);x.fillRect(w*2/3-3,0,6,h*.5);});tex.wrapT=THREE.RepeatWrapping;
    const m=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide}));m.receiveShadow=true;this.scene.add(m);
    const gr=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.MeshLambertMaterial({color:this.exp?'#5b3f55':'#4d3a5c'}));gr.rotation.x=-Math.PI/2;gr.position.y=-.05;gr.receiveShadow=true;this.scene.add(gr);
  }
  at(i,off,h=0){const n=this.N;i=((i%n)+n)%n;const a=Math.floor(i),f=i-a,p=this.P[a],q=this.P[(a+1)%n],d=this.D[a];return new V(lerp(p.x,q.x,f)-d.z*off,lerp(p.y,q.y,f)+h,lerp(p.z,q.z,f)+d.x*off);}
  head(i){const d=this.D[((Math.floor(i)%this.N)+this.N)%this.N];return Math.atan2(d.x,d.z);}
  clear(x,z,r){let m=1e9;for(let i=0;i<this.N;i+=3){const p=this.P[i],d=(p.x-x)**2+(p.z-z)**2;if(d<m)m=d;}return Math.sqrt(m)>this.T.W+r;}
  buildCity(){
    const b=new Batch(),r=rng(this.exp?41:23),W=this.T.W,N=this.N,cols=['#e86a92','#f2a65a','#6fc3b2','#b78be0','#f0d078','#7fa6e8','#e8806a'],taken=[];
    b.lit=this.exp?.7:.95;
    for(let i=0;i<N;i++){const p=this.P[i],d=this.D[i],h=Math.atan2(d.x,d.z);for(const s of[-1,1]){const x=p.x-d.z*s*(W+.25),z=p.z+d.x*s*(W+.25);b.add('box',i%4<2?'#ff2e74':'#fff3dc',x,p.y+.28,z,.5,.62,this.seg*1.25,h);if(p.y>1.2)b.add('box','#7c6a8c',x,p.y-.6,z,.7,1.3,this.seg*1.3,h);}
      if(p.y>2.5&&i%10===0){b.add('box','#8a7898',p.x,p.y-1,p.z,W*1.9,.7,1.4,h);b.add('cyl','#a394b0',p.x,p.y/2-.6,p.z,2.2,p.y-1,2.2);}
      if(i%14===0){const s=i%28?1:-1,q=this.at(i,s*(W+1.6));b.add('cyl','#372a48',q.x,q.y+3.2,q.z,.16,6.6,.16);const e=this.at(i,s*(W-1));b.add('box','#372a48',(q.x+e.x)/2,q.y+6.4,(q.z+e.z)/2,2.7,.12,.12,h);b.add('sph','#ffe3a0',e.x,q.y+6.3,e.z,.7,.3,.7,0,0,0,1);}}
    let sg=0;
    for(let i=0;i<N;i+=this.exp?5:4)for(const s of[-1,1]){
      const w=9+r()*8,D=9+r()*7,H=(8+r()*(this.exp?34:18)),off=W+4+D/2+r()*5,p=this.at(i,s*off),h=this.head(i);
      if(!this.clear(p.x,p.z,D/2+2)||taken.some(q=>(q[0]-p.x)**2+(q[1]-p.z)**2<((q[2]+Math.max(w,D))*.62)**2))continue;
      taken.push([p.x,p.z,Math.max(w,D)]);
      if(r()<.14){this.tree(b,p.x,0,p.z,r);this.tree(b,p.x+4,0,p.z+3,r);continue;}
      const c=cols[Math.floor(r()*7)];b.add('win'+Math.floor(r()*3),c,p.x,H/2,p.z,D,H,w,h);b.add('box','#3d2b4d',p.x,H+.2,p.z,D+.7,.5,w+.7,h);b.add('box','#f7e3c0',p.x,3.4,p.z,D+.9,.3,w+.6,h);
      if(r()<.6)b.add('cyl','#22222c',p.x+1.5,H+1.4,p.z,2,2,2);
      if(r()<.5&&sg<26){const S=sign(SIGNS[sg++%SIGNS.length],6.5,2.8,pick(['#ffb000','#ff2e74','#fff3dc','#39d9b0']),'#2a0f2e');const q=this.at(i,s*(off-D/2-.25),5.6);q.y=5.6;S.position.copy(q);S.rotation.y=h+(s>0?Math.PI/2:-Math.PI/2);this.scene.add(S);}
    }
    for(let k=0;k<160;k++){const x=(r()-.5)*(this.exp?720:480),z=(r()-.5)*(this.exp?760:480);if(this.clear(x,z,4)&&!taken.some(q=>(q[0]-x)**2+(q[1]-z)**2<150))this.tree(b,x,0,z,r);}
    // start gate and string lights
    const flags=(i,txt)=>{for(const s of[-1,1]){const q=this.at(i,s*(W+1));b.add('cyl','#ff2e74',q.x,q.y+4,q.z,.6,8,.6);}const g=sign(txt,W*2+1,2.6,'#ff2e74','#fff3dc'),q=this.at(i,0,7.2);g.position.copy(q);g.rotation.y=this.head(i)+Math.PI;this.scene.add(g);};
    flags(8,this.exp?'OUTER RING ROAD OF REGRET':'HOSTEL ROAD GRAND PRIX');
    if(this.exp){flags(230,'TOLL: ONE EXCUSE');flags(480,'GOA THIS WAY (NOT REALLY)');flags(700,'SPEED LIMIT: LOL');}else{flags(200,'BOYS HOSTEL: NO FAN, ONLY HOPE');flags(400,'LIBRARY (DECORATIVE)');}
    for(let i=20;i<N;i+=this.exp?60:36)for(let k=-8;k<=8;k++){const q=this.at(i,k/8*W);b.add('sph',['#ffb000','#ff2e74','#5fffd0'][(k+8)%3],q.x,q.y+6.6-Math.cos(k/8*1.5)*1.6,q.z,.26,.26,.26,0,0,0,1);}
    // boost pads and crates
    this.pads=[];for(let i=40;i<N;i+=this.exp?75:62){const o=(r()-.5)*W,p=this.at(i,o),h=this.head(i);this.pads.push({i,o});for(let k=0;k<3;k++){const q=this.at(i+k*1.1,o,.1);b.add('box',k%2?'#ff2e74':'#5fffd0',q.x,q.y,q.z,3.4,.05,1.1,h,0,0,1);}}
    b.build(this.scene);
    for(let i=60;i<N;i+=this.exp?70:58)for(const k of[-.6,0,.6]){const m=mesh([['rb','#ffb000',0,0,0,1.2,1.2,1.2],['box','#ff2e74',0,0,0,1.24,.24,1.24],['box','#ff2e74',0,0,0,.24,1.24,1.24]]);m.position.copy(this.at(i,k*W,1.1));this.scene.add(m);this.items.push({m,on:1,t:0});}
    if(!this.exp){this.cows=[];for(const [i,o] of[[150,3.5],[330,-4],[470,2]]){const c=makeVehicle('cow');c.position.copy(this.at(i,o));c.rotation.y=this.head(i)+1.3;this.scene.add(c);this.cows.push(c);}}else this.cows=[];
    const ci=this.exp?345:255;this.cat=makeCat(1.5);this.cat.position.copy(this.at(ci,W*.78));this.cat.rotation.y=this.head(ci)+Math.PI;this.scene.add(this.cat);
  }
  tree(b,x,y,z,r){const h=2+r()*2;b.add('cyl','#6b4230',x,h/2,z,.5,h,.5);b.add('sph',pick(['#2f8f6b','#3fa36f','#d8579a']),x,h+1.3,z,3.6+r(),3+r(),3.6+r());}
  veh(def,i,off,o){const v=Object.assign({i,off:0,vx:0,vz:0,v:0,h:this.head(i),y:0,vy:0,lap:0,hp:100,spin:0,boost:0,ghost:0,shield:0,drift:0,dc:0,steer:0,prog:0,last:i},o);v.g=def;const p=this.at(i,off);v.x=p.x;v.z=p.z;v.y=p.y;def.position.copy(p);def.rotation.y=v.h;this.scene.add(def);return v;}
  spawn(){
    const h=this.hero,rider=makeChar(h.look,this.key,h.gun.food),g=makeVehicle(h.vehicle,h.color,{rider});
    this.p=this.veh(g,this.exp?this.N-16:this.N-14,2.5,{me:1,max:h.max,acc:h.acc,steerK:h.steer,grip:h.grip,name:h.name,ammo:this.exp?99:8,rockets:1,pow:40});this.p.lap=-1;
    this.racers=[this.p];this.traffic=[];
    if(!this.exp){
      const others=CREW.filter(k=>k!==this.key).slice(0,3);
      others.forEach((k,n)=>{const H=HEROES[k],v=this.veh(makeVehicle(H.vehicle,H.color,{rider:makeChar(H.look,k,H.gun.food)}),this.N-14+(n%2?5:0)+n*2,[-2.5,5,-5.5][n],{ai:1,max:H.max*[.9,.93,.95][n],acc:H.acc,steerK:H.steer,grip:H.grip,name:H.name,lane:[-3,3,0][n],key:k,color:H.color});v.lap=-1;this.racers.push(v);});
      const w=this.veh(makeVehicle('bike','#39d98a',{rider:makeChar({skin:'#a06a45',shirt:'#39d98a',pants:'#333',hair:'#111',style:'side',boss:1},'x')}),this.N-4,-3,{ai:1,max:33.5,acc:18,steerK:2.4,grip:7,name:'Night Guard Nagu',lane:-2,color:'#39d98a'});w.lap=-1;this.racers.push(w);
      const T=this.torque=this.veh(makeVehicle('kart','#ff7a1a',{rider:makeChar({...CAST.torque.look,boss:1},'x')}),this.N-3,3,{ai:1,max:39,acc:22,steerK:2.7,grip:7,name:CAST.torque.name,lane:1.5,torque:1,color:'#ff7a1a'});T.lap=-1;this.racers.push(T);
      const lp=legPiece(.32);lp.position.set(.4,1.25,.2);T.g.b.add(lp);
    }else{
      this.bus=this.veh(makeVehicle('bus','#ffc21a'),24,0,{bus:1,max:31,name:CAST.whistle.name,hp:100});const w=makeChar({...CAST.whistle.look,boss:1},'x');w.position.set(0,3.3,-3.4);w.rotation.y=Math.PI;this.bus.g.b.add(w);this.bus.w=w;
      const s=sign('SRI CHAOS BUS\nHONK IF DETAINED',2.6,.9,'#fff3dc','#7c1025');s.position.set(0,1.6,-4.3);s.rotation.y=Math.PI;this.bus.g.b.add(s);const l=legPiece(.6);l.position.set(0,4.2,1.8);this.bus.g.b.add(l);this.bus.lp=l;
      const kinds=['auto','car','car','auto','hatch','cow'];for(let n=0;n<17;n++){const k=kinds[n%6];this.traffic.push(this.veh(makeVehicle(k,pick(['#ffc21a','#7fa6e8','#f4efe6','#e8806a','#39d9b0'])),70+n*49,[-6.5,-1.5,4,7][n%4],{lane:[-6.5,-1.5,4,7][n%4],max:k==='cow'?0:9+n%5,k}));}
    }
    this.time=this.exp?165:0;
  }
  perk(k){const p=this.p;if(k==='rockets')p.rockets+=3;if(k==='shield')p.shield=14;if(k==='boost'||k==='power')p.pow=100;}
  backdrop(t){const p=this.p,a=t*.12+2.4,q=this.at(p.i+6,0);this.cam.position.set(q.x+Math.sin(a)*15,q.y+5.5,q.z+Math.cos(a)*15);this.cam.lookAt(q.x,q.y+1.4,q.z);this.sun.follow(q);this.fx.update(.016);}
  start(){this.state='count';this.count=3.6;this.last=4;this.camPos=null;this.ui.obj(this.ms.goal);this.ui.boss(this.exp?CAST.whistle.name:null,1);}
  progress(v){return v.lap*this.N+v.i;}
  physics(v,dt,inp){
    const fx=Math.sin(v.h),fz=Math.cos(v.h);let vf=v.vx*fx+v.vz*fz,vl=v.vx*fz-v.vz*fx;
    const max=(v.max+(v.boost>0?13:0)+(v.ghost>0?4:0)+(v.pickup||0))*(v.slow||1);
    if(v.spin>0){v.spin-=dt;inp={gas:0,brake:0,steer:0};vf*=Math.exp(-1.6*dt);}
    if(inp.gas) vf+=v.acc*(v.boost>0?2:1)*inp.gas*Math.max(0,1-vf/max)*1.5*dt; else vf*=Math.exp(-.7*dt);
    if(vf>max) vf=lerp(vf,max,Math.min(1,dt*1.6)); if(inp.brake) vf=Math.max(-7,vf-34*dt);
    v.steer=lerp(v.steer,inp.steer,Math.min(1,dt*9));const air=v.air;
    const dr=inp.drift&&Math.abs(vf)>12&&Math.abs(v.steer)>.25&&!air;
    if(dr){v.drift=1;v.dc=Math.min(2,v.dc+dt);if(v.me&&Math.random()<.7){const c=v.dc>1.2?'#ff2e74':v.dc>.6?'#ffb000':'#e9ddff';this.fx.add(v.x-fx*1,v.y+.2,v.z-fz*1,rnd(-2,2),rnd(3),rnd(-2,2),c,.2,.35);}}
    else{if(v.drift&&v.dc>.6){v.boost=Math.max(v.boost,v.dc>1.2?1.5:.8);if(v.me){sfx('boost');this.ui.pop(v.dc>1.2?'MEGA DRIFT!':'DRIFT!',this.scr(v));v.pow=Math.min(100,v.pow+10);}}v.drift=0;v.dc=0;}
    v.h-=v.steer*v.steerK*(dr?1.32:1)*clamp(vf/14,-1,1)*(1-.32*clamp(vf/v.max,0,1))*dt*(air?.3:1);
    vl*=Math.exp(-(dr?v.grip*.34:v.grip*1.3)*dt);
    const f2=Math.sin(v.h),g2=Math.cos(v.h);v.vx=fx*vf+fz*vl;v.vz=fz*vf-fx*vl;v.v=vf;v.x+=v.vx*dt;v.z+=v.vz*dt;v.boost=Math.max(0,v.boost-dt);v.ghost=Math.max(0,v.ghost-dt);v.shield=Math.max(0,v.shield-dt);
    this.local(v);const W=this.T.W-.9;
    if(Math.abs(v.off)>W){const s=Math.sign(v.off),d=this.D[v.i],rx=-d.z,rz=d.x,ov=Math.abs(v.off)-W;v.x-=rx*s*ov;v.z-=rz*s*ov;const vn=v.vx*rx+v.vz*rz;if(vn*s>0){v.vx-=rx*vn*1.35;v.vz-=rz*vn*1.35;if(Math.abs(vn)>7){v.vx*=.8;v.vz*=.8;if(v.me){sfx('crash');this.shake=.5;this.fx.burst({x:v.x,y:v.y+.6,z:v.z},['#ffb000','#fff'],10);this.hurt(Math.abs(vn)*.25);}}const th=this.head(v.i);v.h+=angDiff(th,v.h)*Math.min(1,dt*5);}v.off=s*W;}
    const gy=this.gy;if(v.air){v.vy-=26*dt;v.y+=v.vy*dt+13*dt*dt;if(v.y<=gy){v.y=gy;v.air=0;if(v.me){this.shake=.25;}}}else v.y=gy;
    // visual
    const g=v.g;g.position.set(v.x,v.y,v.z);g.rotation.y=v.h+(v.spin>0?v.spin*11:0)+(dr?-v.steer*.3:0);const two=g.type==='scooter'||g.type==='bike';g.b.rotation.z=lerp(g.b.rotation.z,v.steer*clamp(vf/20,0,1)*(two?.42:-.09),Math.min(1,dt*9));g.b.rotation.x=v.air?-.15:-clamp((v.boost>0?.1:0),0,.2);g.wheels.forEach(w=>w.rotation.x+=vf*dt*2.8);g.front.forEach(w=>w.rotation.y=-v.steer*.4);
    if(v.boost>0||v.ghost>0)this.fx.add(v.x-f2*1.4,v.y+.5,v.z-g2*1.4,rnd(-1,1)-f2*4,rnd(2),rnd(-1,1)-g2*4,v.ghost>0?'#9fe3ff':pick(['#ffb000','#ff5a2e','#fff']),.26,.3,0);
  }
  local(v){let best=1e9,bi=v.i;const n=this.N;for(let k=-10;k<=14;k++){const j=(v.i+k+n*2)%n,p=this.P[j],d=(p.x-v.x)**2+(p.z-v.z)**2;if(d<best){best=d;bi=j;}}
    if(bi-v.i<-n/2)v.lap++;else if(bi-v.i>n/2)v.lap--;v.i=bi;const p=this.P[bi],d=this.D[bi],dx=v.x-p.x,dz=v.z-p.z;v.off=-dx*d.z+dz*d.x;const al=clamp((dx*d.x+dz*d.z)/this.seg,-1,1),q=this.P[(bi+(al>0?1:n-1))%n];this.gy=lerp(p.y,q.y,Math.abs(al));}
  ai(v,dt){
    const n=this.N,look=Math.round((7+Math.abs(v.v)*.38)/this.seg),pp=this.progress(this.p),me=this.progress(v),gap=(pp-me)*this.seg;
    if(!v.lt||(v.lt-=dt)<=0){v.lt=rnd(1.5,4);v.lane=rnd(-1,1)*(this.T.W-2.6);}
    let lane=v.lane;for(const o of[...this.haz,...this.cows.map(c=>({x:c.position.x,z:c.position.z,r:1.4}))]){const dx=o.x-v.x,dz=o.z-v.z,f=dx*Math.sin(v.h)+dz*Math.cos(v.h);if(f>0&&f<24&&Math.abs(dx*Math.cos(v.h)-dz*Math.sin(v.h))<2.6)lane+=lane>0?-5:5;}
    const t=this.at(v.i+look,clamp(lane,-this.T.W+2,this.T.W-2)),st=clamp(-angDiff(Math.atan2(t.x-v.x,t.z-v.z),v.h)*2.4,-1,1);
    let c=0;for(let k=0;k<20;k+=4)c=Math.max(c,this.C[(v.i+look+k)%n]);
    v.pickup=clamp(gap*.05,v.torque?-2.4:-5,v.torque?3:4);v.slow=this.napT>0?.45:1;const want=Math.min(v.max+3,Math.sqrt(30/Math.max(c,.004)));
    v.fc=(v.fc??rnd(5,9))-dt;if(v.fc<0){v.fc=rnd(6,12);const tg=this.racers.find(o=>o!==v&&{d:(this.progress(o)-me)*this.seg}.d>5&&(this.progress(o)-me)*this.seg<38);if(tg&&(tg.me||Math.random()<.4))this.fire(v,v.torque?'spanner':'vada',tg);}
    this.physics(v,dt,{gas:v.v<want?1:0,brake:v.v>want+6?1:0,steer:st});
  }
  fire(v,food,tg,rocket){
    const f=new V(Math.sin(v.h),0,Math.cos(v.h));const m=rocket?mesh([['cyl','#ff2e74',0,0,0,.3,.9,.3,Math.PI/2],['cone','#ffb000',0,0,.65,.42,.4,.42,Math.PI/2],['cyl','#c9a26b',.12,0,-.9,.05,1.6,.05,Math.PI/2]]):foodMesh(food,'#fff',.24);m.position.set(v.x+f.x*1.6,v.y+1.1,v.z+f.z*1.6);this.scene.add(m);
    this.proj.push({m,o:v,tg,v:f.multiplyScalar(Math.max(v.v,0)+(rocket?30:34)),l:rocket?4:2.2,dmg:rocket?7:Math.max(.16,this.hero.gun.rate*.7)*2.2,rocket,col:rocket?'#ffb000':v.me?this.hero.gun.color:'#c77a2b'});if(v.me)sfx(rocket?'boost':'shot');
  }
  target(range=80){const p=this.p,fx=Math.sin(p.h),fz=Math.cos(p.h);let b=null,bs=1e9;for(const v of[...(this.exp?[this.bus]:this.racers),...this.haz.filter(h=>h.shoot)]){if(v===p)continue;const dx=v.x-p.x,dz=v.z-p.z,d=Math.hypot(dx,dz),c=(dx*fx+dz*fz)/d;if(d<range&&c>.82){const s=d*(1.6-c)*(v.bus?1.25:1);if(s<bs){bs=s;b=v;}}}return b;}
  hitV(v,dmg,by){
    if(v.ghost>0)return;if(v.shield>0){sfx('zap');if(v.me)this.ui.pop('BLOCKED!',this.scr(v));v.shield=Math.max(0,v.shield-3);return;}
    if(v.bus){v.hp-=dmg;this.busHit=.3;this.ui.boss(CAST.whistle.name,v.hp/100);if(Math.random()<.16)this.ui.bark('whistle');return;}
    if(v.spin>0)return;v.spin=v.me?.75:1.25;v.vx*=.55;v.vz*=.55;sfx(v.me?'hurt':'full');this.ui.pop(pick(FULL),this.scr(v));if(v.me){this.hurt(7*this.hero.armour);this.shake=.6;}else if(by&&by.me){by.pow=Math.min(100,by.pow+16);this.score=(this.score||0)+1;if(v.torque)this.ui.bark('torque');else if(Math.random()<.5)this.ui.bark('H','kill');}
  }
  hurt(d){this.dmg=Math.min(100,(this.dmg||0)+d);this.ui.hp(1-this.dmg/100);if(this.dmg>=100&&this.state==='go')this.end(false,'Your attendance dropped below 75%. Detained mid-corner.');}
  scr(v){const q=new V(v.x,(v.y||0)+2.6,v.z).project(this.cam);return q.z<1?q:null;}
  power(){const p=this.p;p.pow=0;sfx('power');this.ui.bark('H','power');const k=this.key;if(k==='proxy')p.ghost=4.5;if(k==='jaya'){p.shield=7;p.boost=2;this.dmg=Math.max(0,(this.dmg||0)-35);this.ui.hp(1-this.dmg/100);}if(k==='baba')this.napT=5;if(k==='kavya')p.boost=4.2;if(k==='bisi'){p.ghost=3;p.boost=3;sfx('meow');}}
  end(win,why){if(this.state==='over')return;this.state='over';this.win=win;engine(null);this.overT=0;sfx(win?'win':'lose');this.ui.end(win,why,win?clamp(3-(this.dmg>45?1:0)-(this.exp?(this.time<25?1:0):(this.place>1?1:0)),1,3):0);}
  haze(type,i,off,o={}){let m;if(type==='mattress')m=mesh([['rb','#ff7fb0',0,.3,0,2.6,.55,1.7],['box','#fff',0,.3,0,.3,.58,1.72],['box','#fff',.8,.3,0,.2,.58,1.72]]);else if(type==='tiffin')m=mesh([['cyl','#c9ced6',0,.45,0,1.1,.85,1.1],['cyl','#ff2e74',0,.93,0,1.15,.12,1.15],['tor','#8a909a',0,1.1,0,.8,.8,1]]);else if(type==='gate')m=mesh([['rb','#ff3b3b',0,1.1,0,4,.35,.3],['rb','#fff',0,.6,0,4,.3,.3],['rb','#fff',-1,1.1,0,.6,.37,.33],['rb','#fff',1,1.1,0,.6,.37,.33],['cyl','#444',-1.7,.6,0,.18,1.2,.18],['cyl','#444',1.7,.6,0,.18,1.2,.18],['sph','#ffb000',0,1.5,0,.4,.4,.4]]);else m=foodMesh('kettle','#fff',.5);
    const p=this.at(i,off);m.position.copy(p);m.rotation.y=this.head(i);this.scene.add(m);const h={m,type,x:p.x,z:p.z,y:p.y,r:type==='gate'?2.1:type==='mattress'?1.5:.9,l:o.l||14,shoot:type!=='mattress',...o};if(o.from){h.fy=3.4;h.vy=6;h.y0=p.y;}this.haz.push(h);return h;}
  update(dt,inp){
    this.t+=dt;const p=this.p;
    if(this.state==='count'){this.count-=dt;const c=Math.ceil(this.count);if(c!==this.last&&c<=3){this.last=c;this.ui.big(c>0?c:'GO!');sfx(c>0?'beep':'go');if(c<=0){this.state='go';this.ui.bark('H','start');}}}
    const go=this.state==='go',ctl=go?{gas:inp.gas,brake:inp.brake,steer:inp.steer,drift:inp.drift}:{gas:0,brake:this.state==='over'?1:0,steer:0};
    if(go&&inp.gas===0&&!inp.brake&&inp.touch)ctl.gas=1;
    if(this.napT>0)this.napT-=dt;
    this.physics(p,dt,ctl);engine(this.state==='over'?null:clamp(p.v/45,0,1.2));
    animChar(p.g.rider,this.t,0,{sit:1,aim:null});if(!p.g.rider.cat){p.g.rider.head.rotation.y=-p.steer*.4;if((p.fT||0)>0){p.g.rider.arms[1].rotation.x=-1.6;}}
    p.fT=Math.max(-1,(p.fT||0)-dt);p.pow=Math.min(100,p.pow+dt*2.6);
    if(go){
      if(inp.fire&&p.fT<=0){if(p.ammo>0){const f=this.exp?Math.max(.16,this.hero.gun.rate*.7):.45;p.fT=f;if(!this.exp)p.ammo--;this.fire(p,this.hero.gun.food,this.target());}else{p.fT=.4;sfx('bad');}}
      if(inp.rocket){inp.rocket=0;if(p.rockets>0){p.rockets--;this.fire(p,'r',this.target(150),1);}else sfx('bad');}
      if(inp.power){inp.power=0;if(p.pow>=100)this.power();else sfx('bad');}
    }
    for(const v of this.racers)if(v.ai){if(this.state==='count')this.physics(v,dt,{gas:0,brake:0,steer:0});else if(v.done&&0);else this.ai(v,dt*(1));}
    // racer contact
    for(let a=0;a<this.racers.length;a++)for(let b=a+1;b<this.racers.length;b++){const A=this.racers[a],B=this.racers[b],dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz)||1,R=(A.g.rad+B.g.rad)*.82;if(d<R&&!A.ghost&&!B.ghost&&Math.abs(A.y-B.y)<2){const k=(R-d)/2,x=dx/d,z=dz/d;A.x-=x*k;A.z-=z*k;B.x+=x*k;B.z+=z*k;const rv=(A.vx-B.vx)*x+(A.vz-B.vz)*z;if(rv>0){A.vx-=x*rv*.7;A.vz-=z*rv*.7;B.vx+=x*rv*.7;B.vz+=z*rv*.7;if(A.me&&rv>5)sfx('crash');}}}
    this.updTraffic(dt);this.updWorld(dt,go);this.updProj(dt);if(this.exp)this.updBus(dt,go);else this.updRace(dt,go);
    this.fx.update(dt);this.camera(dt);if(this.state==='over')this.overT+=dt;
    this.ui.race({v:p.v,ammo:this.exp?'∞':p.ammo,rockets:p.rockets,pow:p.pow});
  }
  updTraffic(dt){const p=this.p;for(const c of this.traffic){
      const ahead=((c.i-p.i+this.N*1.5)%this.N)-this.N/2;if(ahead<-22){c.fi=null;c.i=(p.i+Math.floor(rnd(95,190)))%this.N;const q=this.at(c.i,c.lane);c.x=q.x;c.z=q.z;c.knock=0;}
      c.fi=(c.fi??c.i)+c.max*dt/this.seg*(this.napT>0?.4:1);c.i=Math.floor(c.fi)%this.N;const q=this.at(c.fi,c.lane+(c.knock||0));c.x=q.x;c.z=q.z;c.g.position.copy(q);if(c.bump>0){c.bump-=dt;c.g.position.y+=Math.sin(c.bump*8)*.5;}c.g.rotation.y=this.head(c.fi)+(c.k==='cow'?1.4:0);c.g.wheels.forEach(w=>w.rotation.x+=c.max*dt*2);
      this.solid(c.x,c.z,q.y,c.g.rad,c.k==='cow',c);}
    for(const c of this.cows){this.solid(c.position.x,c.position.z,c.position.y,1.1,1);c.b.rotation.x=Math.sin(this.t*2)*.03;}}
  solid(x,z,y,r,cow,c){const p=this.p;if(p.ghost>0||p.y-y>1.3)return;const dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)||1,R=r+p.g.rad*.7;if(d<R){const nx=dx/d,nz=dz/d;p.x+=nx*(R-d);p.z+=nz*(R-d);const vn=p.vx*nx+p.vz*nz;if(vn<0){p.vx-=nx*vn*1.4;p.vz-=nz*vn*1.4;p.vx*=.7;p.vz*=.7;if(vn<-5){sfx(cow?'moo':'crash');if(!cow)sfx('horn');this.shake=.5;this.ui.pop(cow?'MOO.':pick(['AYYO!','HORN PLEASE!','ADJUST MAADI!']),this.scr({x,y,z}));if(p.shield<=0)this.hurt(cow?2:4*this.hero.armour);this.fx.burst({x:p.x,y:p.y+.7,z:p.z},['#ffb000','#fff'],12);if(c)c.bump=.4;}}}}
  updWorld(dt,go){const p=this.p,W=this.T.W;
    for(const it of this.items){it.m.rotation.y+=dt*2;if(!it.on){it.t-=dt;if(it.t<=0){it.on=1;it.m.visible=true;}continue;}for(const v of this.racers)if((v.x-it.m.position.x)**2+(v.z-it.m.position.z)**2<5.3){it.on=0;it.t=7;it.m.visible=false;if(v.me){sfx('pick');this.dmg=Math.max(0,(this.dmg||0)-5);this.ui.hp(1-this.dmg/100);this.fx.burst(it.m.position,['#ffb000','#ff2e74'],10);const r=Math.random();if(r<.4){v.rockets=Math.min(9,v.rockets+1);this.ui.pop('+1 ROCKET',this.scr(v));}else if(r<.75){v.ammo=Math.min(99,v.ammo+5);v.pow=Math.min(100,v.pow+15);this.ui.pop('TIFFIN REFILL',this.scr(v));}else{v.boost=1.6;sfx('boost');this.ui.pop('GHEE BOOST',this.scr(v));}}break;}}
    for(const v of this.racers)for(const d of this.pads)if(Math.abs(v.i-d.i)<3&&Math.abs(v.off-d.o)<2.2&&v.boost<.6){v.boost=1.1;if(v.me)sfx('boost');}
    this.haz=this.haz.filter(h=>{h.l-=dt;h.m.rotation.y+=h.type==='gate'?0:dt;if(h.fy>0){h.vy-=20*dt;h.fy=Math.max(0,h.fy+h.vy*dt);h.m.position.y=h.y0+h.fy;}
      for(const v of this.racers)if(!v.ghost&&v.y-h.y<1.4&&!(h.fy>1.5)){const dx=v.x-h.x,dz=v.z-h.z;let hit;if(h.type==='gate'){const a=h.m.rotation.y,l=dx*Math.cos(a)-dz*Math.sin(a),f=dx*Math.sin(a)+dz*Math.cos(a);hit=Math.abs(l)<2.5&&Math.abs(f)<1.2;}else hit=dx*dx+dz*dz<(h.r+v.g.rad*.6)**2;
        if(hit){h.l=0;if(h.type==='mattress'){v.vy=9;v.air=1;if(v.me){sfx('jump');this.ui.pop('BOING!',this.scr(v));}}else{this.fx.burst({x:h.x,y:h.y+1,z:h.z},['#fff','#ff3b3b','#ffb000'],18,7);if(v.shield>0){v.shield-=2;}else{v.vx*=.45;v.vz*=.45;if(v.me){this.hurt(5*this.hero.armour);this.shake=.7;sfx('crash');if(Math.random()<.5)this.ui.bark('H','hit');}else v.spin=.8;}}break;}}
      if(h.l<=0){this.scene.remove(h.m);return false;}return true;});
    const c=this.cat;if(c.visible){c.tail.rotation.z=Math.sin(this.t*4)*.5;if((p.x-c.position.x)**2+(p.z-c.position.z)**2<9){c.visible=false;sfx('meow');this.fx.burst(c.position,'#f28a2e',20);this.ui.paw();}}
  }
  updProj(dt){this.proj=this.proj.filter(q=>{q.l-=dt;if(q.tg&&(q.tg.hp===undefined&&q.tg.l<=0))q.tg=null;
      if(q.tg){const t=new V(q.tg.x,(q.tg.y||0)+(q.tg.bus?2:.9),q.tg.z).sub(q.m.position),sp=q.v.length();t.normalize();q.v.normalize().lerp(t,Math.min(1,dt*(q.rocket?9:5.5))).normalize().multiplyScalar(sp);}
      q.m.position.addScaledVector(q.v,dt);if(q.rocket){q.m.lookAt(q.m.position.clone().add(q.v));this.fx.add(q.m.position.x,q.m.position.y,q.m.position.z,rnd(-1,1),rnd(-1,1),rnd(-1,1),pick(['#ffb000','#ff2e74','#fff','#5fffd0']),.24,.4,2);}else q.m.rotation.x+=dt*9;
      const P=q.m.position;for(const v of[...this.racers,...(this.bus?[this.bus]:[])])if(v!==q.o){let hit;if(v.bus){const dx=P.x-v.x,dz=P.z-v.z,f=dx*Math.sin(v.h)+dz*Math.cos(v.h),l=dx*Math.cos(v.h)-dz*Math.sin(v.h);hit=Math.abs(f)<4.6&&Math.abs(l)<1.8&&P.y<v.y+4.6;}else hit=(P.x-v.x)**2+(P.z-v.z)**2<(v.g.rad+.55)**2&&Math.abs(P.y-v.y-1)<2;if(hit){q.l=0;sfx(q.rocket?'crash':'splat');this.fx.burst(P,q.rocket?['#ff2e74','#ffb000','#5fffd0','#fff']:q.col,q.rocket?40:12,q.rocket?11:5,q.rocket?.26:.18);this.hitV(v,q.dmg,q.o);break;}}
      if(q.l>0&&q.o.me)for(const h of this.haz)if(h.shoot&&(P.x-h.x)**2+(P.z-h.z)**2<(h.r+.7)**2&&P.y<h.y+3.5){h.l=0;q.l=0;sfx('splat');this.fx.burst(P,['#fff',q.col],14);this.p.pow=Math.min(100,this.p.pow+4);break;}
      if(q.l<=0){this.scene.remove(q.m);return false;}return true;});}
  updRace(dt,go){const p=this.p;if(go)this.time+=dt;const R=[...this.racers].sort((a,b)=>(b.done?1e6-b.done:this.progress(b))-(a.done?1e6-a.done:this.progress(a)));this.place=R.indexOf(p)+1;
    for(const v of this.racers)if(!v.done&&v.lap>=this.T.laps){v.done=R.indexOf(v)+1;if(v.me){const w=p.done<this.torque.done||!this.torque.done;this.end(w,w?`You finished P${this.place}. Torque is filing a complaint with physics.`:'Professor Torque crossed the line first. You owe him a lab record.');}}
    if(go&&p.lap===1&&!this.curfew){this.curfew=1;this.ui.big('CURFEW!');sfx('whistle');this.ui.bark('whistle');}
    if(go&&p.lap>=1){this.gt=(this.gt||0)-dt;if(this.gt<=0){this.gt=5.2;const i=p.i+Math.round(75/this.seg),gap=Math.floor(rnd(3));for(let k=0;k<3;k++)if(k!==gap)this.haze('gate',i,(k-1)*5.1,{l:9});sfx('whistle');}}
    this.ui.stat(`P${this.place}<small>/6</small>`,`Lap ${clamp(p.lap+1,1,3)}/3`);
    if(go&&Math.abs(angDiff(p.h,this.head(p.i)))>2.2&&p.v>5)this.ui.obj('WRONG WAY, GENIUS');else if(go)this.ui.obj(this.ms.goal);
  }
  updBus(dt,go){const b=this.bus,p=this.p;const gap=(this.progress(b)-this.progress(p)-(b.lap===0&&p.lap===-1?0:0))*this.seg;
    if(this.state!=='count'){let sp=go?clamp(p.v*.6+lerp(24,6,clamp((gap-18)/45,0,1)),12,46):Math.max(0,b.v-14*dt);if(this.win)sp=Math.max(0,b.v-16*dt);if(this.napT>0)sp*=.75;b.v=lerp(b.v,sp,Math.min(1,dt*1.8));b.fi=(b.fi??b.i)+b.v*dt/this.seg;const o=b.i;b.i=Math.floor(b.fi)%this.N;if(b.i<o-this.N/2)b.lap++;b.off=Math.sin(this.t*.55)*5*(go?1:.3);const q=this.at(b.fi,b.off);b.x=q.x;b.z=q.z;b.y=q.y;b.h=this.head(b.fi)+Math.cos(this.t*.55)*-.07;b.g.position.copy(q);b.g.rotation.y=b.h;b.g.b.rotation.z=Math.sin(this.t*3)*.025+(this.busHit>0?Math.sin(this.t*50)*.04:0);b.g.wheels.forEach(w=>w.rotation.x+=b.v*dt*2);}
    b.lp.rotation.y+=dt*2;this.busHit=Math.max(0,(this.busHit||0)-dt);animChar(b.w,this.t,0,{wave:1});
    if(b.hp<70)this.fx.add(b.x,b.y+3.6,b.z,rnd(-1,1),rnd(2,4),rnd(-1,1),b.hp<35?pick(['#ff5a2e','#ffb000','#5a4a66']):'#8a7a96',.5,.9,-2);
    this.solid(b.x-Math.sin(b.h)*2.4,b.z-Math.cos(b.h)*2.4,b.y,1.7,0);
    if(!go)return;this.time=Math.max(0,this.time-dt);const k=1-clamp(this.time/165,0,1),u=this.sky.material.uniforms;u.a.value.set('#1c1140').lerp(new THREE.Color('#4f8fd6'),k);u.b.value.set('#6d2f6e').lerp(new THREE.Color('#ff9e6b'),k);u.c.value.set('#c25a5a').lerp(new THREE.Color('#ffe08a'),k);u.s.value=1-k;this.scene.fog.color.set('#6b3560').lerp(new THREE.Color('#f0a878'),k);
    const ph=b.hp>66?0:b.hp>33?1:2;if(ph!==this.ph){this.ph=ph;if(ph){this.ui.big(ph===1?'CURFEW MODE!':'FULL PANIC!');sfx('whistle');this.ui.bark('whistle');}}
    this.dt=(this.dt??2)-dt;if(this.dt<=0&&gap<95){this.dt=[1.5,1.7,1.05][ph];if(ph>=1&&Math.random()<.5){const g=Math.floor(rnd(4));for(let q=0;q<4;q++)if(q!==g)this.haze('gate',b.i-3,(q-1.5)*5,{l:8});sfx('whistle');}else for(let q=0;q<=ph;q++)this.haze(pick(['tiffin','kettle','mattress','tiffin']),b.i-5-q*3,clamp(b.off+rnd(-6,6),-8.5,8.5),{l:9,from:1});}
    this.ui.stat(`${Math.floor(this.time/60)}:${String(Math.floor(this.time%60)).padStart(2,'0')}`,`Sunrise · bus ${Math.max(0,Math.round(gap))} m`);
    if(b.hp<=0){this.fx.burst({x:b.x,y:b.y+2,z:b.z},['#ff2e74','#ffb000','#5fffd0','#fff'],90,13,.35);this.end(true,'The bus coughs, wheezes and gives up. Same, bus. Same.');}
    else if(this.time<=0)this.end(false,'The sun is up, the bus is gone, and finals start in three hours.');
  }
  camera(dt){const p=this.p,c=this.cam,k=1-Math.exp(-dt*(p.spin>0?1:6));this.ch=this.ch===undefined?p.h:this.ch+angDiff(p.h,this.ch)*k;const D=this.exp?7.6:7,f=clamp(p.v/45,0,1.2);let tx=p.x-Math.sin(this.ch)*(D+f*1.3),tz=p.z-Math.cos(this.ch)*(D+f*1.3),ty=p.y+3.3;
    if(this.state==='over'){const a=this.t*.4;tx=p.x+Math.sin(a)*8;tz=p.z+Math.cos(a)*8;ty=p.y+3;}
    this.cy=this.cy===undefined?ty:lerp(this.cy,ty,Math.min(1,dt*8));c.position.set(tx,this.cy,tz);this.shake=Math.max(0,this.shake-dt*1.6);c.position.x+=rnd(-1,1)*this.shake*.35;c.position.y+=rnd(-1,1)*this.shake*.3;
    c.lookAt(p.x+Math.sin(this.ch)*5,p.y+1.5,p.z+Math.cos(this.ch)*5);const fov=66+f*13+(p.boost>0?7:0);if(Math.abs(c.fov-fov)>.05){c.fov=lerp(c.fov,fov,Math.min(1,dt*5));c.updateProjectionMatrix();}this.sun.follow(new V(p.x+Math.sin(p.h)*14,p.y,p.z+Math.cos(p.h)*14));this.sky.position.set(p.x,0,p.z);}
  map(g,s){const m=this.exp?285:178,k=s/2/m,X=x=>s/2-x*k,Y=z=>s/2-z*k;g.clearRect(0,0,s,s);g.lineJoin='round';g.strokeStyle='#fff3dc';g.lineWidth=7;g.beginPath();this.P.forEach((p,i)=>i%6||(i?g.lineTo(X(p.x),Y(p.z)):g.moveTo(X(p.x),Y(p.z))));g.closePath();g.stroke();g.strokeStyle='#5b2a63';g.lineWidth=4;g.stroke();
    const dot=(v,c,r)=>{g.fillStyle=c;g.strokeStyle='#2a0f2e';g.lineWidth=2;g.beginPath();g.arc(X(v.x),Y(v.z),r,0,7);g.fill();g.stroke();};this.racers.slice(1).forEach(v=>dot(v,v.color,5));if(this.bus)dot(this.bus,'#ffc21a',8);dot(this.p,'#5fffd0',7);}
  dispose(){engine(null);disposeScene(this.scene);}
}
