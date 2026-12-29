import {THREE,clamp,rnd,pick,photos,makeChar,makeVehicle,makeCat,animChar,legPiece,Batch,sky,lights,sign,Particles,disposeScene,mesh} from './core.js?v=4';
import {HEROES,CREW,CAST,MISSIONS,STORIES,RULES} from './data.js?v=4';
import {Race} from './drive.js?v=4';import {Shooter} from './shoot.js?v=4';import {Fly} from './fly.js?v=4';
import {initAudio,toggleMute,muted,setMusic,sfx,blip,duck,engine} from './audio.js?v=4';
const $=i=>document.getElementById(i),KEY='backbench1',DEF=Object.fromEntries(Object.entries(HEROES).map(([k,h])=>[k,h.name]));
let save={hero:'proxy',stars:{},paws:{},names:{},photos:{},ending:null,sens:1};try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));return true;}catch(e){return false;}};
for(const k in save.names)if(HEROES[k]&&save.names[k])HEROES[k].name=save.names[k];
if(!HEROES[save.hero])save.hero='proxy';
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
// The CrazyGames build (see build-crazygames.sh) has no photo or name editor.
const CG=document.documentElement.dataset.build==='cg';
if(CG){for(const k in HEROES)HEROES[k].name=DEF[k];save.photos={};save.names={};}
const touch=matchMedia('(pointer:coarse)').matches;document.body.classList.toggle('touch',touch);
// ---------- renderer ----------
const R=new THREE.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.12;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
let pr=Math.min(devicePixelRatio||1,touch?1.4:1.75),W=1,H=1;
function size(){W=innerWidth;H=innerHeight;R.setPixelRatio(pr);R.setSize(W,H,false);const s=mode||title;if(s){s.cam.aspect=W/H;s.cam.updateProjectionMatrix();}}
addEventListener('resize',size);
// ---------- portraits ----------
const pics={};
function shoot(look,key){const s=new THREE.Scene();s.add(new THREE.HemisphereLight('#fff','#a07090',2.4));const d=new THREE.DirectionalLight('#ffe6c0',2.4);d.position.set(2,3,4);s.add(d);const c=makeChar(look,key);c.rotation.y=.32;s.add(c);const cam=new THREE.PerspectiveCamera(26,1,.1,20),k=look.big?1.25:1;if(look.cat){cam.position.set(0,1.2,3.6);cam.lookAt(0,.85,0);}else{cam.position.set(0,1.72*k,3.05*k);cam.lookAt(0,1.6*k,0);}R.setPixelRatio(1);R.setSize(240,240,false);R.setClearColor(0,0);R.render(s,cam);const u=R.domElement.toDataURL('image/png');disposeScene(s);return u;}
function portraits(){for(const k in HEROES)pics[k]=shoot(HEROES[k].look,k);for(const k in CAST)if(CAST[k].look&&k!=='cat')pics[k]=shoot({...CAST[k].look,boss:1},'x');pics.cat=pics.bisi;pics.narr='';size();}
// ---------- title scene ----------
let title,mode=null,screen='title',paused=false;
function makeTitle(){const s=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,W/H,.1,600),b=new Batch();lights(s,{hemi:['#c9b0ff','#7a3050',1.7],sun:['#ffd9a0',2.4,[14,22,16]],fog:['#8a3570',40,210],span:20});sky(s,'#1a0b38','#6a2470','#ff7a5a');
  b.add('cyl','#c2703f',0,-.5,0,17,1,17);b.add('cyl','#ffb000',0,-.75,0,18,.5,18);const g=new THREE.Mesh(new THREE.PlaneGeometry(700,700),new THREE.MeshLambertMaterial({color:'#5a2f62'}));g.rotation.x=-Math.PI/2;g.position.y=-1;s.add(g);
  for(let i=0;i<46;i++){const a=2.1+i/46*2.1,q=46+(i%4)*17,h=12+(i*7%23);b.add('win'+i%3,['#e86a92','#f2a65a','#6fc3b2','#b78be0','#f0d078'][i%5],Math.sin(a)*q,h/2-1,Math.cos(a)*q,11,h,11,a);b.add('box','#3d2b4d',Math.sin(a)*q,h-.8,Math.cos(a)*q,12,.6,12,a);}
  b.add('box','#fff3dc',0,5,-26,34,12,8);b.add('box','#ff2e74',0,11.4,-26,36,1,9);for(let k=-7;k<=7;k++)b.add('cyl','#ffd9a0',k*2.2,4.4,-21.6,.7,10.8,.7);b.add('cone','#7c1025',0,14.6,-24,18,5.5,6);const sg=sign('SRI CHAOS INSTITUTE\nOF TECHNOLOGY',15,3.4,'#7c1025','#ffc21a');sg.position.set(0,9.2,-20.9);s.add(sg);
  for(let k=-16;k<=16;k++)b.add('sph',['#ffb000','#ff5a9a','#5fffd0'][(k+16)%3],k*1.1,8.6-Math.cos(k/16*1.5)*2.2,-7,.3,.3,.3,0,0,0,1);for(const x of[-17.6,17.6])b.add('cyl','#ff2e74',x,4,-7,.5,10,.5);
  b.add('cyl','#ffd23a',0,.3,-1,2.6,.6,2.6);b.add('cyl','#7c1025',0,.8,-1,1.9,.5,1.9);b.build(s);
  const lp=legPiece(1.15);lp.position.set(0,3.1,-1);s.add(lp);const cs=CREW.map((k,i)=>{const c=makeChar(HEROES[k].look,k,HEROES[k].gun.food),x=[-3.9,-1.9,2,4][i];c.position.set(x,0,[1,2,2,1][i]);c.rotation.y=-x*.09;s.add(c);return c;});
  const v1=makeVehicle('auto','#ffc21a');v1.position.set(-6.6,0,-1.6);v1.rotation.y=.7;const v2=makeVehicle('bike','#7a3fb0');v2.position.set(6.5,0,-1.2);v2.rotation.y=-.8;const cat=makeCat(1);cat.position.set(.95,1.05,-.6);s.add(v1,v2,cat);const fx=new Particles(s,160);
  title={scene:s,cam,t:0,upd(dt){this.t+=dt;const t=this.t,port=W/H<1;lp.rotation.y=t*.9;lp.position.y=3.1+Math.sin(t*1.6)*.15;cs.forEach((c,i)=>animChar(c,t+i*1.7,0,{wave:i===Math.floor(t/2.4)%4,aim:i===(Math.floor(t/2.4)+1)%4?.4:null}));cat.tail.rotation.z=Math.sin(t*3)*.6;const d=port?21:14.5;cam.position.set(Math.sin(t*.16)*2.6+(port?0:-2.6),3.1,d);cam.lookAt(port?0:-2.9,port?1.4:2.5,0);if(Math.random()<.25)fx.add(rnd(-9,9),7,rnd(-5,4),rnd(-.4,.4),-.3,0,pick(['#ff7a1a','#ffc21a','#ff2e74']),.13,3.4,.6);fx.update(dt);}};size();}
// ---------- ui helpers ----------
const show=id=>{screen=id;for(const e of document.querySelectorAll('.screen'))e.hidden=e.id!==id;$('hud').hidden=id!=='hud'&&id!=='pause';document.body.dataset.s=id;if(id!=='hud'&&document.pointerLockElement)document.exitPointerLock();};
let barkT=0,popN=0;
const nm=s=>s; // names are read live from HEROES
const ui={touch,
  obj(t){if($('obj').textContent!==t)$('obj').textContent=t;},hp(v){$('hpf').style.width=clamp(v,0,1)*100+'%';$('hpn').textContent=Math.round(75+clamp(v,0,1)*25)+'%';$('hp').classList.toggle('low',v<.3);},
  boss(n,v){$('boss').hidden=!n;if(n){$('bossn').textContent=n;$('bossf').style.width=clamp(v,0,1)*100+'%';}},
  big(t){const e=$('big');e.textContent=t;e.className='';void e.offsetWidth;e.className=String(t).length>13?'go long':'go';},
  stat(a,b){if(this._a!==a){this._a=a;$('st1').innerHTML=a;}if(this._b!==b){this._b=b;$('st2').textContent=b;}},
  pop(t,q){if(!q||popN>14)return;popN++;const e=document.createElement('b');e.className='pop';e.textContent=t;e.style.left=clamp((q.x+1)/2*100,6,94)+'%';e.style.top=clamp((1-q.y)/2*100,12,80)+'%';$('pops').append(e);setTimeout(()=>{e.remove();popN--;},850);},
  bark(who,kind){const now=performance.now();if(now<barkT&&kind!=='power')return;barkT=now+3600;const h=who==='H',C=h?HEROES[save.hero]:CAST[who],t=pick(h?C.lines[kind]:C.lines);$('bk').hidden=false;$('bkp').src=pics[h?save.hero:who];$('bkn').textContent=C.name;$('bkt').textContent=t;$('bk').style.setProperty('--c',C.color);for(let i=0;i<5;i++)setTimeout(()=>blip(who==='cat'?700:h?300:170),i*70);clearTimeout(this.bt);this.bt=setTimeout(()=>$('bk').hidden=true,3300);},
  flash(){const e=$('flash');e.className='';void e.offsetWidth;e.className='go';},
  aim(on,x,y){const e=$('cross');e.classList.toggle('on',on);if(x!==undefined){e.style.left=(x+1)*50+'%';e.style.top=(1-y)*50+'%';}},
  race(o){$('spd').hidden=false;$('spdn').textContent=Math.round(Math.abs(o.v)*3.1);this.gear(o);},shoot(o){this.gear(o);$('hp').classList.toggle('sh',!!o.shield);},
  gear(o){const a=o.ammo===undefined?'':o.ammo;if(this._am!==a){this._am=a;$('ammo').hidden=o.ammo===undefined;$('ammon').textContent=a;}if(this._r!==o.rockets){this._r=o.rockets;$('rkn').textContent=o.rockets;}const p=Math.floor(o.pow);if(this._p!==p){this._p=p;$('pw').style.setProperty('--p',p+'%');$('pw').classList.toggle('full',p>=100);$('tPw').classList.toggle('full',p>=100);}},
  prompt(t){$('prompt').hidden=!t;if(t)$('prompt').textContent=touch?'Tap HACK':t.replace('E',key('E'));$('tUse').hidden=!t;},
  hack(h){$('hack').hidden=!h;if(h){$('hackr').innerHTML=h.s.map((c,i)=>`<i class="${i<h.n?'ok':i===h.n?'cur':''}">${{U:'↑',D:'↓',L:'←',R:'→'}[c]}</i>`).join('');}},
  captcha(t){$('cap').hidden=!t;if(t)$('capt').textContent=t;},
  paw(){const id=cur.id;if(!save.paws[id]){save.paws[id]=1;store();}const n=Object.keys(save.paws).length;this.big(`PAW PRINT ${n}/6`);if(n===6)setTimeout(()=>this.big('BISI UNLOCKED!'),1500);},
  end(win,why,stars){setTimeout(()=>finish(win,why,stars),win?3000:1700);duck(true);}
};
const unlocked=k=>k!=='bisi'||Object.keys(save.paws).length>=6||save.stars.rocket;
// ---------- input ----------
const inp={gas:0,brake:0,steer:0,drift:0,fire:0,rocket:0,power:0,mx:0,mz:0,lx:0,ly:0,jump:0,dash:0,use:0,seq:null,cancel:0,touch},K={},T={sx:0,sy:0,fire:0,drift:0,brake:0};
let mouse=0;
const kd=e=>{if(e.target.matches?.('input,textarea'))return;const c=e.code;if(screen==='story'&&(c==='Space'||c==='Enter')){if(e.target.closest?.('#choices'))return;e.preventDefault();if(!e.repeat)advance();return;}
  if(c==='KeyM'&&!e.repeat){toggleMute();muteLbl();}if((c==='Escape'||c==='KeyP')&&!e.repeat){if(screen==='hud'){if(mode?.hack)inp.cancel=1;else pause();}else if(screen==='pause')resume();return;}
  if(screen!=='hud')return;if(/Arrow|Space|Tab/.test(c))e.preventDefault();if(e.repeat)return;K[c]=1;
  if(mode?.hack){const d={ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R'}[c];if(d)inp.seq=d;return;}
  if(c==='KeyQ')inp.power=1;if(c==='KeyR'||(c==='KeyE'&&cur.kind!=='shoot'))inp.rocket=1;if(c==='KeyE')inp.use=1;if(c==='Space')inp.jump=1;if(c.startsWith('Shift'))inp.dash=1;};
addEventListener('keydown',kd);addEventListener('keyup',e=>{K[e.code]=0;});addEventListener('blur',()=>{for(const k in K)K[k]=0;mouse=0;});
const cv=$('gl');let drag=null,moved=false;
const lock=()=>{if(touch||cur?.kind==='race')return;try{const q=cv.requestPointerLock?.();q?.catch?.(()=>{});}catch(e){}};
cv.addEventListener('mousedown',e=>{if(screen!=='hud'||touch)return;if(!document.pointerLockElement)lock();if(e.button===0)mouse=1;if(e.button===2)inp.rocket=1;});
addEventListener('mouseup',()=>mouse=0);addEventListener('contextmenu',e=>{if(screen==='hud')e.preventDefault();});
addEventListener('mousemove',e=>{if(screen!=='hud'||touch)return;const k=.0024*save.sens;if(cur.kind==='fly'&&!document.pointerLockElement){mode.p.ax=e.clientX/W*2-1;mode.p.ay=1-e.clientY/H*2;return;}inp.lx+=clamp(e.movementX,-160,160)*k;inp.ly+=clamp(e.movementY,-160,160)*k;});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&screen==='hud'&&mode?.state==='go'&&cur.kind!=='race')pause();});
// touch
const pads={};
function stick(el){let id=null,x0,y0;const k=$('knob');el.addEventListener('pointerdown',e=>{id=e.pointerId;el.setPointerCapture(id);const r=el.getBoundingClientRect();x0=r.left+r.width/2;y0=r.top+r.height/2;mv(e);});const mv=e=>{if(e.pointerId!==id)return;let x=(e.clientX-x0)/46,y=(e.clientY-y0)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}T.sx=x;T.sy=y;k.style.transform=`translate(${x*40}px,${y*40}px)`;};el.addEventListener('pointermove',mv);const up=e=>{if(e.pointerId===id){id=null;T.sx=T.sy=0;k.style.transform='';}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);}
stick($('stick'));
function hold(id,on,off){const e=$(id);e.addEventListener('pointerdown',v=>{v.preventDefault();e.setPointerCapture(v.pointerId);on();});for(const n of['pointerup','pointercancel'])e.addEventListener(n,()=>off?.());}
hold('tFire',()=>T.fire=1,()=>T.fire=0);hold('tRk',()=>inp.rocket=1);hold('tPw',()=>inp.power=1);hold('tJump',()=>{inp.jump=1;T.drift=1;},()=>T.drift=0);hold('tUse',()=>inp.use=1);hold('tPause',()=>pause());
cv.addEventListener('pointerdown',e=>{if(touch&&screen==='hud')drag=[e.pointerId,e.clientX,e.clientY];});cv.addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag[0]){inp.lx+=(e.clientX-drag[1])*.006*save.sens;inp.ly+=(e.clientY-drag[2])*.0045*save.sens;drag[1]=e.clientX;drag[2]=e.clientY;}});for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(drag&&e.pointerId===drag[0])drag=null;});
for(const b of document.querySelectorAll('#hackp button'))b.addEventListener('click',()=>inp.seq=b.dataset.d);
function gather(dt){const L=K.KeyA||0,Rr=K.KeyD||0,U=K.KeyW||0,D=K.KeyS||0,l=K.ArrowLeft||0,r=K.ArrowRight||0,u=K.ArrowUp||0,d=K.ArrowDown||0;
  if(cur.kind==='race'){inp.steer=clamp((Rr||r)-(L||l)+T.sx*1.15,-1,1);inp.gas=(U||u||touch)?1:0;inp.brake=(D||d||T.sy>.75)?1:0;if(inp.brake)inp.gas=0;inp.drift=(K.ShiftLeft||K.ShiftRight||T.drift)?1:0;inp.fire=(K.Space||K.KeyF||mouse||T.fire)?1:0;}
  else{inp.mx=clamp(Rr-L+T.sx,-1,1);inp.mz=clamp(U-D-T.sy,-1,1);const s=cur.kind==='fly'?1.6:2.1;ui.keysAim=l||r||u||d;if(!mode.hack){inp.lx+=(r-l)*s*dt;inp.ly+=(d-u)*s*.6*dt;}inp.fire=(mouse||K.KeyF||K.Enter||T.fire)?1:0;}}
// ---------- flow ----------
let cur=null,lines=[],li=0,typing=null,after=null,perk=null;
let fails={};
function build(m){mode=new({race:Race,fly:Fly,shoot:Shooter})[m.kind](m,save.hero,ui);const n=Math.min(4,fails[m.id]||0);if(n)mode.hero={...mode.hero,armour:mode.hero.armour*(1-n*.15)};} // each failed try softens hits a little
function open(m){cur=m;initAudio();show('load');$('loadt').textContent=m.name;setTimeout(()=>{if(mode)mode.dispose();build(m);mode.st=0;size();perk=null;setMusic(m.bpm*.75);duck(true);
  $('cardn').textContent='Chapter '+(MISSIONS.indexOf(m)+1);$('cardt').textContent=m.name;story(m.intro,play);const c=$('card');c.className='';void c.offsetWidth;c.className='go';},60);}
function story(L,done){lines=[...L];li=-1;after=done;$('choices').innerHTML='';show('story');advance();}
const who=k=>k==='H'?HEROES[save.hero]:HEROES[k]||CAST[k];
function advance(){if($('choices').children.length)return;if(typing){clearInterval(typing.i);$('dt').textContent=typing.t;typing=null;return;}li++;const l=lines[li];if(!l){const f=after;after=null;f&&f();return;}
  if(l.q){$('dp').hidden=true;$('dlg').dataset.w='q';$('dn').textContent='You decide';$('dt').textContent=l.q;$('dlg').style.setProperty('--c','#5fffd0');$('dh').hidden=true;$('choices').innerHTML=l.a.map((a,i)=>`<button data-i="${i}">${esc(a[0])}</button>`).join('');$('choices').firstChild.focus({preventScroll:true});for(const b of $('choices').children)b.onclick=()=>{const a=l.a[+b.dataset.i];sfx('pick');if(cur.id==='rocket'&&['split','greedy','cat'].includes(a[1])){save.ending=a[1];store();}else perk=a[1];$('choices').innerHTML='';$('dh').hidden=false;lines.splice(li+1,0,a[2]);advance();};return;}
  const [k,t]=l,C=who(k),p=pics[k==='H'?save.hero:k];$('dh').hidden=false;$('dp').hidden=!p;if(p)$('dp').src=p;$('dlg').dataset.w=k;$('dn').textContent=C.name;$('dlg').style.setProperty('--c',C.color);const T=t;let n=0;$('dt').textContent='';const pitch=k==='cat'?700:k==='narr'?0:140+(k.charCodeAt(0)*37%230);if(k==='cat')sfx('meow');if(/PHWEE/.test(t))sfx('whistle');typing={t:T,i:setInterval(()=>{n+=2;$('dt').textContent=T.slice(0,n);if(pitch&&n%6===0)blip(pitch);if(n>=T.length){clearInterval(typing.i);typing=null;}},24)};}
const HELP={race:[['W A S D / arrows','Drive'],['Shift + steer','Drift, release for boost'],['Space','Throw food'],['E or R','Diwali rocket'],['Q','Power']],shoot:[['W A S D','Move'],['Mouse or arrow keys','Look'],['Click or F','Fire'],['R or right click','Diwali rocket'],['Space / Shift','Jump / dash'],['Q','Power'],['E','Hack']],fly:[['W A S D','Fly the bench'],['Mouse or arrow keys','Aim'],['Click or F','Fire'],['R or right click','Diwali rocket'],['Space','Barrel roll'],['Q','Power']]};
const THELP={race:[['Left stick','Steer (gas is automatic)'],['Drift','Hold while steering'],['Food / Rocket','Shoot'],['Power','Tap when it glows']],shoot:[['Left stick','Move'],['Drag the screen','Look'],['Food / Rocket','Shoot, aim helps you'],['Jump','Hop over rings and lasers'],['Power','Tap when it glows']],fly:[['Left stick','Fly the bench'],['Drag the screen','Aim'],['Food / Rocket','Shoot'],['Jump','Barrel roll'],['Power','Tap when it glows']]};
// Keys are read by position, so show the letters printed on this keyboard (ZQSD on AZERTY).
let layout=null;const key=c=>(layout?.get('Key'+c)||c).toUpperCase();
const keys=t=>t.replace(/\b[A-Z]\b/g,key);
const helpHTML=k=>(touch?THELP:HELP)[k].map(r=>`<div><dt>${touch?r[0]:keys(r[0])}</dt><dd>${r[1]}</dd></div>`).join('');
function play(){show('ready');$('rt').textContent=cur.name;$('rg').textContent=cur.goal;$('rh').innerHTML=helpHTML(cur.kind);const h=HEROES[save.hero];$('rp').textContent=`${h.power}: ${h.pdesc}`;$('go').focus({preventScroll:true});}
function begin(){initAudio();for(const k in K)K[k]=0;mouse=0;inp.lx=inp.ly=0;inp.jump=inp.dash=inp.rocket=inp.power=inp.use=0;inp.seq=null;show('hud');paused=false;const h=HEROES[save.hero];$('hudp').src=pics[save.hero];$('hudn').textContent=h.name;$('pwn').textContent=h.power;$('pwk').textContent=key('Q');$('spd').hidden=true;$('ammo').hidden=true;ui._am=ui._r=ui._p=ui._a=ui._b=null;$('cross').hidden=cur.kind==='race';$('cross').style.left=$('cross').style.top='50%';$('map').hidden=cur.kind==='fly';$('tJump').textContent=cur.kind==='race'?'Drift':cur.kind==='fly'?'Roll':'Jump';ui.hp(1);ui.captcha(null);ui.hack(null);ui.prompt(null);$('bk').hidden=true;if(perk)mode.perk(perk);mode.start();setMusic(cur.bpm);duck(false);lock();}
function pause(){if(screen!=='hud'||!mode||mode.state==='over')return;paused=true;engine(null);duck(true);show('pause');$('ph').innerHTML=helpHTML(cur.kind);$('resume').focus({preventScroll:true});}
function resume(){paused=false;duck(false);for(const k in K)K[k]=0;show('hud');lock();}
function finish(win,why,stars){if(!mode||screen!=='hud'&&screen!=='pause')return;paused=false;if(!win)fails[cur.id]=(fails[cur.id]||0)+1;if(win){delete fails[cur.id];save.stars[cur.id]=Math.max(save.stars[cur.id]||0,stars);store();}
  const res=()=>{show('result');const last=cur.id==='rocket';$('rst').textContent=win?(last?'You survived the semester':'Mission passed'):'Detained!';$('rsw').textContent=win?why:why+' Grace marks applied: hits will hurt less next time.';$('rss').innerHTML=win?[1,2,3].map(i=>`<i class="${i<=stars?'on':''}">★</i>`).join(''):'';$('rsl').textContent='“'+pick(HEROES[save.hero].lines[win?'win':'lose'])+'”';$('rsp').src=pics[save.hero];$('next').hidden=!win;$('next').textContent=last?'Back to the campus':'Next: '+(MISSIONS[MISSIONS.indexOf(cur)+1]?.name||'');$('retry').textContent=win?'Play again':'Try again';(win?$('next'):$('retry')).focus({preventScroll:true});};
  setMusic(cur.bpm*.7);if(win)story(cur.outro,res);else res();}
function retry(){const m=cur,p=perk;show('load');$('loadt').textContent=m.name;setTimeout(()=>{mode.dispose();build(m);size();perk=p;begin();},60);}
function home(){if(mode){mode.dispose();mode=null;}cur=null;paused=false;engine(null);if(title)disposeScene(title.scene);makeTitle();show('title');setMusic(96);duck(true);titleUI();}
function titleUI(){const n=MISSIONS.findIndex(m=>!save.stars[m.id]),any=Object.keys(save.stars).length;$('startb').textContent=n<0?'Play again':any?'Continue: '+MISSIONS[n].name:'Start the story';$('startb2').textContent=$('startb').textContent;guide();muteLbl();}
const muteLbl=()=>{for(const b of document.querySelectorAll('.mute'))b.textContent=muted()?'Sound: off':'Sound: on';};
// ---------- opening page guide ----------
const KIND={shoot:['Shooting','Missions 1, 3 and 4'],race:['Racing','Missions 2 and 5'],fly:['Flying','Mission 6']};
function guide(){
  $('gs').innerHTML=MISSIONS.map(m=>`<li class="k-${m.id}"><em>${MISSIONS.indexOf(m)+1}</em><div><h3>${m.name}</h3><small>${STORIES[m.id][0]}</small><p>${STORIES[m.id][1]}</p></div></li>`).join('');
  $('gr').innerHTML=RULES.map(r=>`<li><b>${r[0]}</b> ${r[1]}</li>`).join('');
  $('gct').textContent=touch?'These are the touch controls. Tap II to pause.':`P pauses and ${key('M')} turns the sound off. On a phone you get touch buttons instead.`.replace('P ',key('P')+' ');
  $('gc').innerHTML=Object.entries(KIND).map(([k,t])=>`<section><h3>${t[0]}</h3><small>${t[1]}</small><dl class="keys">${helpHTML(k)}</dl></section>`).join('');
  $('gp').innerHTML=Object.keys(HEROES).map(k=>{const h=HEROES[k],ok=unlocked(k);return`<section style="--c:${h.color}"><span class="pf"><img src="${pics[k]}" alt="" ${ok?'':'class="lock"'}></span><div><small>${ok?esc(h.name):'Secret pirate'}</small><h3>${h.power}</h3><p>${h.pdesc}</p><p><b>${h.weapon}:</b> ${h.wdesc}</p></div></section>`;}).join('');
}
// ---------- crew + map screens ----------
let sel=save.hero;
function crew(){show('crew');const ks=Object.keys(HEROES);$('cl').innerHTML=ks.map(k=>{const ok=unlocked(k);return`<button data-k="${k}" aria-pressed="${k===sel}" style="--c:${HEROES[k].color}" ${ok?'':'disabled'}><img src="${pics[k]}" alt="" ${ok?'':'class="lock"'}><span>${ok?esc(HEROES[k].name):'Find 6 paw prints'}</span></button>`;}).join('');for(const b of $('cl').children)b.onclick=()=>{sel=b.dataset.k;save.hero=sel;store();sfx('ok');crew();};
  const h=HEROES[sel];$('cimg').src=pics[sel];$('cn').textContent=h.name;$('cr').textContent=h.role;$('cd').innerHTML=[['Drives',h.drive],['Weapon',`${h.weapon}. ${h.wdesc}.`],['Power',`${h.power}. ${h.pdesc}`]].map(r=>`<div><dt>${r[0]}</dt><dd>${r[1]}</dd></div>`).join('');$('cs').innerHTML=Object.entries(h.stats).map(([k,v])=>`<div><span>${k[0].toUpperCase()+k.slice(1)}</span><b><i style="width:${v*10}%"></i></b></div>`).join('');$('edit').hidden=CG||sel==='bisi';$('crew').style.setProperty('--c',h.color);}
function missions(){show('miss');$('ml').innerHTML=MISSIONS.map((m,i)=>`<button data-i="${i}" class="k-${m.id}"><em>${i+1}</em><span><b>${m.name}</b><small>${m.tag}</small></span><i>${'★'.repeat(save.stars[m.id]||0)}<u>${'★'.repeat(3-(save.stars[m.id]||0))}</u></i><s>${save.paws[m.id]?'Paw found':'Paw hidden'}</s></button>`).join('');for(const b of $('ml').children)b.onclick=()=>open(MISSIONS[+b.dataset.i]);}
// ---------- photo editor ----------
let ed={im:null,z:1,x:0,y:0};
function editor(){show('editor');ed={im:null,z:1,x:0,y:0};$('en').value=HEROES[sel].name;$('ez').value=1;$('file').value='';$('em').textContent='';draw();}
function draw(){const g=$('ec').getContext('2d');g.clearRect(0,0,256,256);g.fillStyle='#5b2a63';g.fillRect(0,0,256,256);const im=ed.im||photos[sel];if(im){const s=(ed.im?256/Math.min(im.width,im.height)*ed.z:1),w=(ed.im?im.width:256)*s,h=(ed.im?im.height:256)*s;if(ed.im){ed.x=clamp(ed.x,-(w-256)/2,(w-256)/2);ed.y=clamp(ed.y,-(h-256)/2,(h-256)/2);}g.drawImage(im,128-w/2+ed.x,128-h/2+ed.y,w,h);}
  $('eg').hidden=false;$('ehint').textContent=im?'Drag the photo so the eyes sit on the line.':'No photo yet. The cartoon face is used.';$('ezl').hidden=!ed.im;$('erase').hidden=!photos[sel];}
$('file').onchange=e=>{const f=e.target.files[0];if(!f)return;const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{ed={im,z:1,x:0,y:0};$('ez').value=1;draw();URL.revokeObjectURL(u);};im.onerror=()=>{$('em').textContent='That file did not open as a picture. Try a JPG or PNG.';};im.src=u;};
$('ez').oninput=e=>{ed.z=+e.target.value;draw();};let ep=null;$('ec').addEventListener('pointerdown',e=>{ep=[e.clientX,e.clientY];$('ec').setPointerCapture(e.pointerId);});$('ec').addEventListener('pointermove',e=>{if(!ep||!ed.im)return;const k=256/$('ec').clientWidth;ed.x+=(e.clientX-ep[0])*k;ed.y+=(e.clientY-ep[1])*k;ep=[e.clientX,e.clientY];draw();});for(const n of['pointerup','pointercancel'])$('ec').addEventListener(n,()=>ep=null);
$('esave').onclick=()=>{const n=$('en').value.trim().slice(0,22);HEROES[sel].name=n||DEF[sel];save.names[sel]=n&&n!==DEF[sel]?n:'';const fin=()=>{const ok=store();pics[sel]=shoot(HEROES[sel].look,sel);size();if(title&&!mode){disposeScene(title.scene);makeTitle();}if(ok)crew();else $('em').textContent='Saved for now, but this browser will not remember it after you close the page.';};if(ed.im){draw();const u=$('ec').toDataURL('image/jpeg',.85),im=new Image();im.onload=()=>{photos[sel]=im;save.photos[sel]=u;fin();};im.src=u;}else fin();};
$('erase').onclick=()=>{delete photos[sel];delete save.photos[sel];store();pics[sel]=shoot(HEROES[sel].look,sel);size();ed.im=null;draw();if(title){disposeScene(title.scene);makeTitle();}};
// ---------- buttons ----------
const on=(i,f)=>$(i).onclick=()=>{initAudio();sfx('ok');f();};
for(const b of['startb','startb2'])on(b,()=>{setMusic(96);const n=MISSIONS.findIndex(m=>!save.stars[m.id]);open(MISSIONS[n<0?0:n]);});const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';on('howb',()=>$('guide').scrollIntoView({behavior:calm()}));on('topb',()=>$('title').scrollTo({top:0,behavior:calm()}));on('missb',missions);on('crewb',crew);on('cback',()=>{titleUI();show('title');});on('mback',()=>show('title'));on('cgo',missions);on('edit',editor);on('ecancel',crew);on('go',begin);on('resume',resume);on('restart',retry);on('quit',home);on('retry',retry);on('rmap',()=>{home();missions();});
on('next',()=>{const n=MISSIONS[MISSIONS.indexOf(cur)+1];n?open(n):home();});on('skip',()=>{if(typing){clearInterval(typing.i);typing=null;}$('choices').innerHTML='';const f=after;after=null;f&&f();});$('story').addEventListener('click',e=>{if(!e.target.closest('button'))advance();});
for(const b of document.querySelectorAll('.mute'))b.onclick=()=>{initAudio();toggleMute();muteLbl();};$('sens').value=save.sens;$('sens').oninput=e=>{save.sens=+e.target.value;store();};
for(const n of['touchend','click'])addEventListener(n,()=>initAudio());
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
// ---------- loop ----------
let last=0,acc=0,frames=0,mapT=0;const mg=$('map').getContext('2d');
function step(dt){if(mode){if(screen==='hud'&&!paused){gather(dt);let r=dt;while(r>1e-4){const d=Math.min(r,1/45);mode.update(d,inp);inp.lx=inp.ly=0;r-=d;}inp.use=inp.seq&&!mode.hack?0:inp.use;if((mapT+=dt)>.07){mapT=0;mode.map(mg,180);}}else if(screen==='story'||screen==='ready'||screen==='load'||screen==='result'){mode.st=(mode.st||0)+dt;if(mode.state==='over'){if(mode.kind!==0)mode.update(Math.min(dt,.03),{...inp,mx:0,mz:0,lx:0,ly:0,fire:0,gas:0,steer:0,brake:0,drift:0});}else mode.backdrop(mode.st);}return mode;}title.upd(dt);return title;}
function frame(t){requestAnimationFrame(frame);const dt=Math.min(.1,(t-last)/1000||.016);last=t;const s=step(dt);R.render(s.scene,s.cam);
  if(screen==='hud'&&!paused){acc+=dt;if(++frames===50){const f=frames/acc;if(f<38&&pr>.7){pr=Math.max(.7,pr*.8);size();}else if(f<26&&R.shadowMap.enabled){R.shadowMap.enabled=false;mode.scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});}frames=acc=0;}}}
window.__game={get mode(){return mode;},get screen(){return screen;},inp,K,open,begin,save,MISSIONS,finish,step};
async function boot(){try{await Promise.race([Promise.all([document.fonts.load('60px Shrikhand'),document.fonts.load('700 20px "Baloo 2"')]),new Promise(r=>setTimeout(r,1800))]);}catch(e){}
  await Promise.all(Object.entries(save.photos||{}).map(([k,u])=>new Promise(r=>{const im=new Image();im.onload=()=>{photos[k]=im;r();};im.onerror=r;im.src=u;})));
  try{layout=await navigator.keyboard?.getLayoutMap?.();}catch(e){}
  if(CG)$('crewb').textContent='Crew';
  portraits();makeTitle();titleUI();show('title');requestAnimationFrame(frame);}
boot().catch(e=>{console.error(e);$('loadt').textContent='This browser could not start 3D graphics. Try Chrome, Edge or Safari with hardware acceleration on.';});
