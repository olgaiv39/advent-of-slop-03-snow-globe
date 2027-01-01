import assert from 'node:assert/strict';
import test from 'node:test';
import { AssetCache } from '../src/assets.ts';
import { framing } from '../src/geometry.ts';

test('a failed plate cannot evict other in-flight or decoded artwork',async()=>{
  let completeRoom;
  let loads=[];
  const room=new Promise(resolve=>{completeRoom=resolve;});
  let failed=false;
  const assets=new AssetCache(async name=>{
    loads.push(name);
    if(name==='room')return room;
    if(!failed){failed=true;throw Error('rejected plate');}
    return 'wood';
  });
  const a=assets.get('room');
  await assert.rejects(assets.get('base'),/rejected plate/);
  const b=assets.get('room');
  assert.equal(a,b);
  const retry=assets.get('base');
  completeRoom('studio');
  assert.deepEqual(await Promise.all([a,b,retry]),['studio','studio','wood']);
  assert.equal(await assets.get('room'),'studio');
  assert.deepEqual(loads,['room','base','base']);
});

test('framing retains authored globe bounds on short, tall and postcard surfaces',()=>{
  for(const [actual,expected] of [
    [framing(320,510,'tall'),[160,266.22,145.92]],
    [framing(2400,1800,'postcard'),[1605.6,862.2,624.6]],
  ])for(const [i,value] of Object.values(actual).entries())assert.ok(Math.abs(value-expected[i])<1e-10);
  const globe=framing(390,844,'quiet');
  assert.equal(globe.x,195);
  assert.ok(globe.r<195);
});
