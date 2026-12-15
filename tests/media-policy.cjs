const assert=require('node:assert/strict')
const {validate}=require('../frank-motion-director/scripts/director.cjs')
const template=require('../frank-motion-director/assets/production-plan.json')
for(const mode of ['quick','premium','experiment']){
 const q=structuredClone(template)
 q.mode=mode
 q.compositions[0].frames=q.compositions[0].shots[0].end=120
 validate(q,true)
 for(const key of ['bgm','syntheticVoice','aiNarration','bottomSubtitles']){
  assert.equal(q.mediaPolicy[key],false)
  const t=structuredClone(q);t.mediaPolicy[key]=true
  assert.throws(()=>validate(t),/const/)
 }
 delete q.mediaPolicy
 validate(q,true)
 q.assets.push({kind:'other',id:'Guide',path:'guide.wav',allowed:['internal'],license:'test',evidence:'test',source:'test'})
 validate(q)
 assert.throws(()=>validate(q,true),/outside SFX/)
}
console.log('3 modes, legacy plans, 12 overrides, guide audio OK')
