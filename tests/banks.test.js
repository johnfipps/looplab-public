import test from 'node:test';
import assert from 'node:assert/strict';
import {BankPool,bankId,bankSample} from '../dist/banks.js';

const snare={type:'snare',kit:'tr808'};
const kit=new Map([['snare',Array.from({length:9},(_,i)=>i)]]);
test('only the four default drums and five melodic instruments use the new banks',()=>{
 for(const type of ['snare','kick','closed','crash']){
  assert.equal(bankId({type,kit:'tr808'}),'drums');
  assert.equal(bankId({type,kit:'rock'}),null);
 }
 for(const type of ['tom','clap','open','bass','synth'])assert.equal(bankId({type,kit:'tr808'}),null);
 for(const type of ['pbass','epiano','piano','fuzzguitar','eguitar'])assert.equal(bankId({type}),type);
});
test('bank loads are shared across drums and export, rotation is independent',async()=>{
 let loads=0;
 const pool=new BankPool(async()=>{loads++;return kit});
 const ready=pool.prepare(snare);
 const offline=pool.fork();
 await Promise.all([ready,pool.prepare({...snare,type:'kick'}),offline.prepare(snare)]);
 assert.equal(loads,1);
 const hit=(p,v)=>p.sample(snare,60,v).buffer;
 assert.deepEqual([hit(pool,.2),hit(pool,.2),hit(pool,.2),hit(pool,.2)],[0,1,2,0]);
 assert.equal(hit(offline,.6),3);
 assert.equal(hit(pool,.9),7);
 pool.reset();
 assert.equal(hit(pool,.9),6);
 pool.retain([{type:'piano'}]);
 assert.equal(pool.sample(snare,60,1),undefined);
 assert.equal(hit(offline,.9),7);
});
test('melodic layers use the nearest root and preserve pitch',()=>{
 const bank=new Map([[60,['soft','medium','hard']]]);
 for(const [v,layer] of [[.44,'soft'],[.45,'medium'],[.8,'hard']]){
  const result=bankSample(bank,'piano',63,v,new Map());
  assert.equal(result.buffer,layer);
  assert.equal(result.rate,2**.25);
 }
});
test('missing banks fall back consistently through export and retry after reselection',async()=>{
 let tries=0;
 const pool=new BankPool(async()=>{if(!tries++)throw Error('offline');return kit});
 assert.equal(await pool.prepare(snare),false);
 assert.equal(pool.sample(snare,60,.5),undefined);
 assert.equal(await pool.fork().prepare(snare),false);
 pool.retain([]);
 assert.equal(await pool.prepare(snare),true);
});
