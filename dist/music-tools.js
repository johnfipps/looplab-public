export const scales={
 'Major':[0,2,4,5,7,9,11],
 'Natural minor':[0,2,3,5,7,8,10],
 'Major pentatonic':[0,2,4,7,9],
 'Minor pentatonic':[0,3,5,7,10],
 'Blues':[0,3,5,6,7,10]
};
export const chords={
 'Single note':[0], 'Major':[0,4,7], 'Minor':[0,3,7],
 'Power chord':[0,7], 'Dominant 7':[0,4,7,10],
 'Major 7':[0,4,7,11], 'Minor 7':[0,3,7,10]
};
export function inScale(pitch,key,scale){
 return scales[scale].includes((pitch-key+120)%12);
}
export function snap(pitch,key,scale){
 for(let d=0;d<=12;d++){
  for(const p of [pitch-d,pitch+d])if(p>=36&&p<=84&&inScale(p,key,scale))return p;
 }
 return pitch;
}
export function fits(group,others){
 return group.every(n=>n.pitch>=36&&n.pitch<=84&&n.step>=0&&n.step<16&&n.length<=16-n.step
  && !others.some(o=>o.pitch===n.pitch&&o.step<n.step+n.length-1e-8&&n.step<o.step+o.length-1e-8));
}
export function shift(group,steps,semitones){
 return group.map(n=>({...n,step:n.step+steps,pitch:n.pitch+semitones}));
}
export function intersects(n,p1,p2,s1,s2){
 return n.pitch>=Math.min(p1,p2)&&n.pitch<=Math.max(p1,p2)
  &&n.step<Math.max(s1,s2)+1&&n.step+n.length>Math.min(s1,s2);
}
// Keep the written rhythm intact. A delay is measured in fractions of one step.
export function humanize(notes,amount,random=Math.random){
 for(const note of notes){
  note.microDelay=random()*.18*amount;
  note.velocity=Math.max(.01,Math.min(1,(note.velocity??.8)+(random()*2-1)*.18*amount));
 }
}
