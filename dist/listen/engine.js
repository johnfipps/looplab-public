import {decodeBank,bankSample} from '../banks.js';
export {decodeBank};
import {StudioAudio} from '../audio.js';
import {makeTrack} from '../core.js';

export const instruments={
 drums:['Drums','Listen for changes in the snare and hats as the same hits repeat.'],
 pbass:['P-Bass','Listen for the string attack on hard notes and the rounded low end.'],
 epiano:['Rhodes','Listen for a softer bell tone that grows into a gritty attack.'],
 piano:['Piano','Listen for the hammer attack and the beating between strings.'],
 eguitar:['Electric guitar','Listen for pick definition and breakup on the loudest notes.'],
 fuzzguitar:['Fuzz guitar','Listen for sustain and how the high frequencies soften.']
};
const drums=['kick','snare','closed','crash'];
class BankPlayer extends StudioAudio{
 constructor(bank){super();this.bank=bank;this.round=new Map()}
 async prepareTracks(tracks){for(const t of tracks)this.channel(t)}
 play(t,p,time,d,v){this.level=v;return super.play(t,p,time,d,v)}
 sampleFor(type,pitch){return bankSample(this.bank,type,pitch,this.level,this.round)}
}
export function exercise(id,stress){
 const events=[];
 const kit=id==='drums',base=id==='pbass'?40:60;
 if(stress){
  for(let j=0;j<4;j++)for(let i=0;i<24;i++)
   events.push([kit?i%4:0,kit?60:base+i,j*.75,.6,.22]);
 }else if(kit){
  for(let i=0;i<16;i++){
   const index=Math.floor(i/4);
   events.push([index,60,i*.29,.2,index===3?[.32,.58,.85,1][i%4]:.78]);
  }
 }else{
  for(let i=0;i<6;i++)events.push([0,base,i*.48,.38,[.29,.38,.53,.72,.84,1][i]]);
  for(const interval of [0,7,12])events.push([0,base+interval,3.14,1.4,.67]);
 }
 return events;
}
export async function compare(id,enhanced,stress,bytes){
 const start=performance.now();
 const player=enhanced?new BankPlayer(await decodeBank(id,bytes)):new StudioAudio();
 // The bank includes its own tine envelope. Use the sampled piano's release path.
 const tracks=(id==='drums'?drums:[enhanced&&id==='epiano'?'piano':id]).map((type,i)=>makeTrack(type,type,i));
 player.getTracks=()=>tracks;
 const ctx=new OfflineAudioContext(2,44100*(stress?6:7),44100);
 player.setup(.65,ctx);
 await player.ready;
 const ready=performance.now();
 const samples=enhanced?[...player.bank.values()].flat():[...player.samples.values()];
 const memory=samples.reduce((a,b)=>a+b.length*4,0);
 for(const [i,p,t,d,v] of exercise(id,stress))player.play(tracks[i],p,t+.04,d,v);
 const buffer=await ctx.startRendering();
 const end=performance.now();
 const data=buffer.getChannelData(0);
 let power=0,peak=0;
 for(const v of data){power+=v*v;peak=Math.max(peak,Math.abs(v))}
 if(!(power>0))throw Error('Silent render');
 return {buffer,memory,peak,rms:Math.sqrt(power/data.length),prep:ready-start,render:end-ready};
}
