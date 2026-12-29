// Everything is synthesised: no audio files.
let ac, master, music, noiseBuf, eng, on = true, bpm = 0, step = 0, next = 0, timer;
const SCALE = [0,2,4,7,9,12,14,16,19,21];
const RIFF = [[0,-1,2,3,-1,4,3,2,0,-1,2,4,5,-1,4,-1],[4,-1,3,2,-1,3,4,5,7,-1,5,4,3,-1,2,-1],[0,0,2,-1,3,3,2,-1,4,4,5,-1,3,2,0,-1],[5,-1,-1,4,3,-1,2,-1,3,-1,-1,2,0,-1,0,-1]];
export function initAudio(){
  if(ac){ if(ac.state==='suspended') ac.resume().catch(()=>{}); return; }
  try{
    ac = new (window.AudioContext||window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = on?.6:0;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    music = ac.createGain(); music.gain.value = .3; music.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
    timer = setInterval(tick, 60);
  }catch(e){ ac = null; }
}
export const muted = () => !on;
export function toggleMute(){ on=!on; if(master) master.gain.value = on?.6:0; return !on; }
export function setMusic(b){ bpm=b; step=0; if(ac) next=ac.currentTime+.1; }
export function duck(v){ if(music) music.gain.setTargetAtTime(v?.12:.3, ac.currentTime, .2); }
function tone(f,t,d,type='square',g=.2,to=null,out=master){
  const o=ac.createOscillator(), a=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,t);
  if(to) o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);
  a.gain.setValueAtTime(g,t); a.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(a); a.connect(out); o.start(t); o.stop(t+d+.02);
}
function noise(t,d,g,freq,out=master,type='bandpass'){
  const s=ac.createBufferSource(), a=ac.createGain(), f=ac.createBiquadFilter(); s.buffer=noiseBuf; f.type=type; f.frequency.value=freq;
  a.gain.setValueAtTime(g,t); a.gain.exponentialRampToValueAtTime(.001,t+d); s.connect(f); f.connect(a); a.connect(out); s.start(t,Math.random()*.5,d+.05);
}
function tick(){
  if(!ac||!bpm) return;
  if(next < ac.currentTime-.5) next = ac.currentTime;
  while(next < ac.currentTime+.18){
    const s=step%16, bar=Math.floor(step/16), sp=60/bpm/4, t=next, riff=RIFF[Math.floor(bar/2)%4];
    if([0,3,6,8,11,14].includes(s)) tone(s%8===0?130:105,t,.16,'sine',.9,45,music);       // dhol bass
    if([2,4,7,10,12,13,15].includes(s)) noise(t,.05,.35,s%4===0?1900:3200,music);          // dhol slap
    if(s%2===0) noise(t,.02,.12,8000,music,'highpass');
    if([0,6,8,14].includes(s)) tone(73.4*(bar%4===3?1.335:1),t,sp*2.2,'sawtooth',.16,null,music);
    const n=riff[s]; if(n>=0 && bar%8!==7){ const f=293.7*2**(SCALE[n]/12); tone(f*1.02,t,sp*1.7,'sawtooth',.11,f,music); tone(f*2,t,sp*1.2,'square',.03,null,music); }
    next += sp; step++;
  }
}
const FX = {
  shot:t=>{tone(420,t,.12,'square',.12,130);noise(t,.07,.18,900);},
  splat:t=>{noise(t,.16,.35,500);tone(200,t,.12,'sine',.3,60);},
  full:t=>{tone(160,t,.32,'sawtooth',.2,70);tone(95,t+.08,.3,'square',.1,60);},
  hurt:t=>{tone(300,t,.2,'sawtooth',.2,90);},
  jump:t=>tone(260,t,.16,'sine',.25,560),
  pick:t=>{[660,880,1320].forEach((f,i)=>tone(f,t+i*.06,.14,'triangle',.25));},
  power:t=>{[330,440,554,660,880].forEach((f,i)=>tone(f,t+i*.05,.3,'sawtooth',.12));},
  crash:t=>{noise(t,.35,.6,320);tone(110,t,.3,'square',.2,40);},
  boost:t=>{noise(t,.5,.35,1400);tone(180,t,.45,'sawtooth',.14,620);},
  whistle:t=>{for(let i=0;i<9;i++) tone(2300+(i%2)*260,t+i*.045,.06,'square',.09);},
  wave:t=>{tone(90,t,.7,'sawtooth',.35,45);tone(1500,t,.5,'sine',.07,2600);},
  zap:t=>tone(1400,t,.12,'sawtooth',.1,300),
  ok:t=>tone(880,t,.1,'triangle',.25), bad:t=>tone(140,t,.25,'square',.18,90),
  beep:t=>tone(520,t,.18,'square',.18), go:t=>tone(1040,t,.45,'square',.2),
  meow:t=>{tone(520,t,.18,'sawtooth',.14,900);tone(900,t+.17,.35,'sawtooth',.14,420);},
  moo:t=>{tone(150,t,.6,'sawtooth',.25,105);},
  horn:t=>{tone(440,t,.22,'square',.07);tone(554,t,.22,'square',.07);},
  win:t=>{[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,t+i*.11,.3,'square',.13));},
  lose:t=>{[392,370,349,311].forEach((f,i)=>tone(f,t+i*.24,.4,'sawtooth',.14,f*.94));},
};
export function sfx(n){ if(ac&&on&&FX[n]) try{FX[n](ac.currentTime);}catch(e){} }
export function blip(p){ if(ac&&on) tone(p*(.9+Math.random()*.25),ac.currentTime,.055,'triangle',.16); }
export function engine(v){ // null stops it
  if(!ac) return;
  if(v==null){ if(eng){ try{eng.o.stop();eng.p.stop();}catch(e){} eng=null; } return; }
  if(!eng){ const o=ac.createOscillator(),p=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter(); o.type='sawtooth';p.type='square';f.type='lowpass';f.frequency.value=520;g.gain.value=.07;o.connect(f);p.connect(f);f.connect(g);g.connect(master);o.start();p.start();eng={o,p,f}; }
  const t=ac.currentTime; eng.o.frequency.setTargetAtTime(48+v*105,t,.06); eng.p.frequency.setTargetAtTime(24+v*53,t,.06); eng.f.frequency.setTargetAtTime(350+v*700,t,.1);
}
