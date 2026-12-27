import test from 'node:test';
import assert from 'node:assert/strict';
import {chords,scales,snap,inScale,fits,shift,intersects,humanize} from '../dist/music-tools.js';
import {freshProject,normalize} from '../dist/core.js';
import {playPatternStep} from '../dist/audio.js';

test('every key and scale snaps to a nearest visible scale tone',()=>{
 for(const scale in scales)for(let key=0;key<12;key++)for(let p=36;p<=84;p++){
  const q=snap(p,key,scale);
  assert.ok(q>=36&&q<=84&&inScale(q,key,scale));
  for(let i=36;i<=84;i++)if(Math.abs(i-p)<Math.abs(q-p))assert.ok(!inScale(i,key,scale));
 }
});
test('group translation preserves chord intervals, fractional steps and dynamics',()=>{
 const notes=chords.Minor.map(i=>({pitch:i+60,step:.125,length:1,velocity:.7}));
 const next=shift(notes,3,-2);
 assert.deepEqual(next.map(n=>n.pitch),[58,61,65]);
 assert.equal(next[0].step,3.125);
 assert.equal(next[1].velocity,.7);
 assert.equal(notes[0].step,.125);
 assert.ok(fits(next,notes));
 assert.ok(!fits(shift(notes,15,0),[]));
 assert.ok(!fits(shift(notes,0,18),[]));
 assert.ok(!fits(shift(notes,-1,0),[]));
 assert.ok(!fits(shift(notes,0,3),notes));
 assert.ok(fits(shift(notes,1,0),notes));
});
test('marquee includes sustained tails in either direction',()=>{
 const n={pitch:65,step:1,length:3};
 assert.ok(intersects(n,68,61,5,3));
 assert.ok(intersects(n,61,68,3,5));
 assert.ok(!intersects(n,61,68,4,5));
});
test('humanize survives project load, delays onset and keeps the written end and expression',()=>{
 const project=freshProject();
 const notes=[{pitch:62,step:15,length:1,velocity:.96,expression:[{offset:1,bend:.5,mod:0}]}];
 humanize(notes,1,()=>1);
 project.patterns[0].parts[4].notes=notes;
 const p=normalize(project);
 const n=p.patterns[0].parts[4].notes[0];
 assert.equal(n.velocity,1);
 assert.equal(n.microDelay,.18);
 const hits=[],points=[];
 const audio={play(t,p,start,duration){hits.push({start,duration});return {express(pt,time){points.push(time)}}}};
 playPatternStep(audio,p.tracks,p.patterns[0],{tempo:120,swing:0,time:0},15,1.875);
 assert.ok(hits[0].start>1.875);
 assert.equal(hits[0].start+hits[0].duration,2);
 assert.deepEqual(points,[2]);
});
