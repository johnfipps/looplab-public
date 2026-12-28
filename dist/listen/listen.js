import {compare,instruments} from './engine.js?v=3';
const $=id=>document.getElementById(id);
let ctx,current,pair,side=0,active=[],started,frame,request=0,registration;
const canvas=document.querySelector('canvas'),g=canvas.getContext('2d');
function draw(){
 const data=pair[side].buffer.getChannelData(0);
 g.clearRect(0,0,1400,180);
 g.fillStyle=side?'#90d4ff':'#c5f57b';
 for(let x=0;x<1400;x+=5){
  let max=0;
  for(let i=Math.floor(x*data.length/1400);i<(x+5)*data.length/1400;i++)max=Math.max(max,Math.abs(data[i]));
  const h=Math.max(1,80*max/pair[side].peak);
  g.fillRect(x,90-h,3,2*h);
 }
 if(active.length){
  g.fillStyle='white';g.fillRect(1400*((ctx.currentTime-started)/7%1),0,3,180);
  frame=requestAnimationFrame(draw);
 }
}
function stop(){
 cancelAnimationFrame(frame);
 for(const {source} of active){source.onended=null;source.stop();source.disconnect()}
 active=[];$('play').textContent='▶ Play';
 if(pair)draw();
}
function choose(i){
 side=i;
 for(const [j,key] of ['A','B'].entries()){
  $(key).setAttribute('aria-pressed',i===j);
  if(active.length)active[j].gain.gain.setTargetAtTime(i===j?active[j].level:0,ctx.currentTime,.008);
 }
 cancelAnimationFrame(frame);
 if(pair)draw();
}
$('A').onclick=()=>choose(0);$('B').onclick=()=>choose(1);
$('loop').onchange=()=>{for(const a of active)a.source.loop=$('loop').checked};
$('play').onclick=async()=>{
 if(active.length)return stop();
 ctx??=new AudioContext();
 await ctx.resume();
 if(!pair||active.length)return;
 const rms=Math.min(.075,...pair.map(p=>.85*p.rms/p.peak));
 started=ctx.currentTime+.025;
 active=pair.map((p,i)=>{
  const source=ctx.createBufferSource(),gain=ctx.createGain(),level=rms/p.rms;
  source.buffer=p.buffer;source.loop=$('loop').checked;gain.gain.value=i===side?level:0;
  source.connect(gain).connect(ctx.destination);
  source.start(started);return {source,gain,level};
 });
 active[0].source.onended=stop;
 $('play').textContent='■ Stop';draw();
};
window.addEventListener('pagehide',stop);
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key.toLowerCase()==='a')choose(0);
 if(e.key.toLowerCase()==='b')choose(1);
 if(e.key==='Escape')stop();
});
async function load(id,stress=false){
 const token=++request;
 stop();current=id;
 if(!stress){pair=null;g.clearRect(0,0,1400,180)}
 $('play').disabled=$('test').disabled=true;
 $('hint').textContent=instruments[id][1];
 $('status').textContent=stress?'Running test…':'Preparing both versions…';
 $('info').textContent='';
 document.querySelector('tbody').replaceChildren();
 for(const b of document.querySelectorAll('nav button'))b.setAttribute('aria-pressed',b.id===id);
 try{
  const response=await fetch(id+'.ogg',{cache:'no-cache'});
  if(!response.ok)throw Error('Bank unavailable');
  const bytes=await response.arrayBuffer(),size=bytes.byteLength;
  if(token!==request)return;
  const a=await compare(id,false,stress);
  if(token!==request)return;
  const b=await compare(id,true,stress,bytes);
  if(token!==request)return;
  if(!stress)pair=[a,b];
  $('info').textContent=(stress?'24-note test':'Listening example')+' · '+instruments[id][0]+' · '+Math.round(size/1024)+' KiB download for B';
  for(const [name,key,unit] of [['Preparation','prep',' ms'],['Sample memory','memory',' MiB'],['Render time','render',' ms']]){
   const row=document.querySelector('tbody').insertRow();
   row.insertCell().textContent=name;
   for(const result of [a,b])row.insertCell().textContent=(unit===' ms'?result[key].toFixed(1):(result[key]/1048576).toFixed(2))+unit;
  }
  $('status').textContent='Ready · Press A or B to switch';
  $('play').disabled=$('test').disabled=false;
  draw();
 }catch(e){
  if(token===request)$('status').textContent='Could not load. Reconnect and select the instrument again.';
  console.error(e);
 }
}
for(const [id,[name]] of Object.entries(instruments)){
 const button=document.createElement('button');button.id=id;button.textContent=name;
 button.onclick=()=>load(id);
 document.querySelector('nav').append(button);
}
$('test').onclick=()=>load(current,true);
$('offline').onclick=async()=>{
 $('offline').disabled=true;
 $('cacheState').textContent='Saving…';
 try{
  await navigator.serviceWorker.register('./sw.js');
  registration=await navigator.serviceWorker.ready;
  const cache=await caches.open('sound-check-v1');
  await cache.addAll(['./','./index.html','./listen.js?v=3','./engine.js?v=3','../banks.js','../audio.js','../core.js','../demo-song.js','../sounds.js','../science-chicken.svg','../vendor/fonts/fonts.css',...['dm-sans','space-grotesk'].flatMap(n=>[400,500,600,700].map(w=>'../vendor/fonts/'+n+'-'+w+'.woff')),...Object.keys(instruments).map(id=>new Request(id+'.ogg',{cache:'reload'}))]);
  $('cacheState').textContent='Saved for offline listening on this device.';
 }catch(e){$('cacheState').textContent='Could not save. Check your connection and browser storage.'}
 $('offline').disabled=false;
};
load('drums');
