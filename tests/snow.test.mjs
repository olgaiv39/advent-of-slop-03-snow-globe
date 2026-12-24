import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Snowfield,sphere} from '../src/snow.ts';

const advance=(f,seconds,start=0)=>{
  for(let i=1;i<=seconds*60;i++)f.update(1/60,start+i/60);
};
const resting=f=>f.flakes.filter(p=>p.rest).length;
function bounded(f){
  for(const p of f.flakes){
    assert.ok(Object.values(p).filter(v=>typeof v==='number').every(Number.isFinite));
    assert.ok(Math.hypot(p.x,p.y,p.z)<=sphere+1e-8);
    assert.ok(p.y<=.67+.067*p.z+1e-8);
  }
}
test('seeded flakes and depth sizes are reproducible',()=>{
  const a=new Snowfield(346,9077),b=new Snowfield(346,9077);
  assert.deepEqual(a.flakes,b.flakes);
  assert.ok(new Set(a.flakes.map(p=>p.size)).size>200);
  assert.ok(a.flakes.some(p=>p.z<-.4)&&a.flakes.some(p=>p.z>.4));
  bounded(a);
  a.shake(.9,-1);b.shake(.9,-1);advance(a,6);advance(b,6);
  assert.deepEqual(a.flakes,b.flakes);
});
test('a shake lifts resting flakes and most settle in 15–30 seconds',()=>{
  const f=new Snowfield(346,9077),initial=resting(f);
  assert.ok(initial>190);
  f.shake(1);
  assert.equal(resting(f),0);
  advance(f,5);bounded(f);
  assert.ok(resting(f)<70);
  advance(f,15,5);bounded(f);
  assert.ok(resting(f)>f.flakes.length*.76);
  advance(f,10,20);bounded(f);
  assert.ok(resting(f)>f.flakes.length*.79);
});
test('rapid repeated stirring and a skipped frame remain bounded',()=>{
  const f=new Snowfield(346,81);
  for(let i=0;i<20;i++){f.shake(2,i%2?1:-1);f.update(20,i);bounded(f);}
  advance(f,29,20);bounded(f);
  assert.ok(resting(f)>225);
});
