const assert=require('node:assert/strict'),fs=require('node:fs'),p=require('node:path')
const {validate,digest}=require('../frank-motion-director/scripts/director.cjs')
const flow=require('../frank-motion-director/scripts/workflow.cjs')
const review=require('../frank-motion-director/scripts/review.cjs')
const plan=()=>structuredClone(require('../frank-motion-director/assets/production-plan.json'))
async function test(){
 const q=plan()
 assert.equal(q.version,'4.0.0')
 const d=flow.defaults()
 flow.bind(q,d);validate(q)
 assert.equal(q.stage,'concept')
 assert.throws(()=>validate(q,true),/concept/)
 q.stage='final';assert.throws(()=>validate(q),/策划阶段/)
 q.stage='concept';q.seal=digest(q)
 d.world='changed';assert.throws(()=>validate(q),/changed/)
 for(const version of ['3.0.0-alpha.1','3.0.0-beta.1']){
  const a=plan();a.version=version;delete a.director;a.seal=digest(a);validate(a,true)
 }
 const a=plan();a.mode='premium';a.compositions[0].shots[0].end=a.compositions[0].frames=120
 a.director.thesis='';assert.throws(()=>validate(a,true),/核心论点/)
 const v=plan()
 const dir=fs.mkdtempSync(p.join(require('node:os').tmpdir(),'fmd-review-'))
 const clip=p.join(dir,v.compositions[0].output),record=p.join(dir,'report.json')
 const write=(path,obj)=>fs.writeFileSync(path,JSON.stringify(obj))
 try{
  fs.writeFileSync(clip,'fixture')
  write(clip+'.qa.json',{technical:'pass',id:'Signal',planDigest:digest(v),videoSha256:require('node:crypto').createHash('sha256').update('fixture').digest('hex')})
  const r=await review(v,dir)
  write(record,r);await assert.rejects(review(v,dir,record))
  Object.assign(r,{reviewer:'fixture',silentPlayback:true,audioPlayback:true,privacyChecked:true,joinsChecked:true})
  for(const c of r.scenes[0].checks)Object.assign(c,{frames:[0],status:'pass',reason:'fixture'})
  write(record,r);await review(v,dir,record)
  r.scenes[0].checks[1].frames=[60];write(record,r);await assert.rejects(review(v,dir,record),/未通过/)
  fs.appendFileSync(clip,'change');await assert.rejects(review(v,dir,record),/技术验收/)
 }finally{for(const name of [clip,clip+'.qa.json',record])if(fs.existsSync(name))fs.unlinkSync(name);fs.rmdirSync(dir)}
 console.log('V4: workflow, legacy, mandatory brief, review, frames, hash OK')
}
test().catch(e=>{console.error(e);process.exitCode=1})
