import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {instruments,exercise} from '../dist/listen/engine.js';

test('all preview banks are present and fit the compressed 1 MiB budget',async()=>{
 let total=0;
 for(const id of Object.keys(instruments)){
  const bytes=await readFile(new URL('../dist/listen/'+id+'.ogg',import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'OggS');
  total+=bytes.length;
 }
 assert.ok(total<1048576);
});
test('each instrument has equal test bursts and all three audition levels',()=>{
 for(const id of Object.keys(instruments)){
  const events=exercise(id,true);
  assert.equal(events.length,96);
  for(const time of [0,.75,1.5,2.25])assert.equal(events.filter(e=>e[2]===time).length,24);
  assert.equal(new Set(exercise(id,false).map(e=>e[4]<.45?0:e[4]<.8?1:2)).size,3);
 }
});
