const assert=require('node:assert/strict')
const {validate,digest}=require('../frank-motion-director/scripts/director.cjs')
const a=structuredClone(require('../frank-motion-director/assets/production-plan.json'))
a.seal=digest(a)
validate(a,true)
assert.equal(digest(Object.fromEntries(Object.entries(a).reverse())),a.seal)
for(const change of [q=>q.compositions[0].narration+='x',q=>q.art.material='new',q=>q.compositions[0].shots[0].camera='new',q=>q.scope='public']){
 const b=structuredClone(a);change(b)
 assert.throws(()=>validate(b),/changed/)
}
const alpha=structuredClone(a)
delete alpha.seal;delete alpha.director;alpha.version='3.0.0-alpha.1';validate(alpha,true)
console.log('seal, key order, changes and Alpha compatibility passed')
