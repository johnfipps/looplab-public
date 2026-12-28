const drums=['kick','snare','closed','crash'];
const roots=[36,48,60,72,84];
const rate=24000;
export async function decodeBank(id,bytes){
 // Decode straight to the bank sample rate, independent of speaker settings.
 const ctx=new OfflineAudioContext(1,1,rate);
 const raw=await ctx.decodeAudioData(bytes);
 const bank=new Map();
 let at=0;
 const kit=id==='drums';
 for(const [i,key] of (kit?drums:roots).entries()){
  const length=Math.round((kit?[.85,.55,.25,2.3][i]:2.8)*rate);
  const variants=[];
  for(let j=0;j<(kit?9:3);j++){
   const sample=ctx.createBuffer(1,length,rate);
   if(at+length>raw.length)throw Error('Incomplete bank');
   sample.copyToChannel(raw.getChannelData(0).subarray(at,at+length),0);
   variants.push(sample);
   at+=length+1200;
  }
  bank.set(key,variants);
 }
 return bank;
}

export function bankSample(bank,type,pitch,velocity,round){
 const drum=drums.includes(type);
 const key=drum?type:Math.max(36,Math.min(84,Math.round(pitch/12)*12));
 const level=velocity<.45?0:velocity<.8?1:2;
 const count=round.get(key)||0;
 if(drum)round.set(key,(count+1)%3);
 return {buffer:bank.get(key)[drum?level*3+count:level],rate:drum?1:2**((pitch-key)/12)};
}

export function bankId({type,kit}){
 if(drums.includes(type))return kit==='tr808'?'drums':null;
 return ['pbass','piano','epiano','eguitar','fuzzguitar'].includes(type)?type:null;
}

async function loadBank(id){
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(),3000);
 try{
  const response=await fetch(new URL('listen/'+id+'.ogg',import.meta.url),{signal:controller.signal});
  if(!response.ok)throw Error('Sample bank unavailable');
  return await decodeBank(id,await response.arrayBuffer());
 }finally{clearTimeout(timer)}
}

// A pool holds only active instruments. An export takes its own snapshot of
// the entries, sharing immutable buffers and pending work but never counters.
export class BankPool{
 constructor(load=loadBank){
  this.load=load;
  this.entries=new Map();
  this.round=new Map();
 }
 fork(){
  const pool=new BankPool(this.load);
  pool.entries=new Map(this.entries);
  return pool;
 }
 reset(){this.round.clear()}
 retain(tracks){
  const active=new Set(tracks.map(bankId));
  for(const id of this.entries.keys())if(!active.has(id))this.entries.delete(id);
 }
 async prepare(track){
  const id=bankId(track);
  if(!id)return false;
  let entry=this.entries.get(id);
  if(!entry){
   entry={};
   this.entries.set(id,entry);
   entry.ready=this.load(id).then(bank=>{entry.bank=bank;return true},()=>false);
  }
  return entry.ready;
 }
 sample(track,pitch,velocity){
  const bank=this.entries.get(bankId(track))?.bank;
  if(bank)return bankSample(bank,track.type,pitch,velocity,this.round);
 }
}
