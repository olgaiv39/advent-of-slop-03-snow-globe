import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roofMounts,roofWords} from '../src/rooftops.ts';

test('Victory Square keeps the exact Cyrillic and mounts each letter on the correct building',()=>{
  assert.deepEqual(roofWords,['ПОДВИГ НАРОДА','БЕССМЕРТЕН']);
  const mounts=roofMounts();
  assert.equal(mounts.length,22);
  for(const [side,word] of roofWords.entries()){
    const glyphs=mounts.filter(m=>m.side===side);
    assert.equal(glyphs.map(m=>m.ch).join(''),word.replace(' ',''));
    assert.ok(glyphs.every((m,i)=>m.path?.startsWith('M')&&m.y>.23&&m.y<.35&&
      (side===0?m.x<.43:m.x>.58)&&(i===0||m.x>glyphs[i-1].x)));
  }
});
