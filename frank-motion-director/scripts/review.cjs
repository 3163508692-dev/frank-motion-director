const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto')
const {veto}=require('./workflow.cjs'),{digest}=require('./seal.cjs')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
async function fingerprint(f){
 const h=crypto.createHash('sha256')
 for await(const b of fs.createReadStream(f))h.update(b)
 return h.digest('hex')
}
async function run(q,dir,file){
 const hash=digest(q),report={planDigest:hash,reviewer:'',independent:false,silentPlayback:false,audioPlayback:false,privacyChecked:false,joinsChecked:false,scenes:[]}
 for(const x of q.compositions){
  const f=p.join(dir,x.output),qa=read(f+'.qa.json')
  if(qa.id!==x.id||qa.technical!=='pass'||qa.planDigest!==hash||!qa.videoSha256||qa.videoSha256!==await fingerprint(f))throw Error(x.id+' 当前视频缺少匹配的技术验收')
  report.scenes.push({id:x.id,videoSha256:qa.videoSha256,checks:veto.map(item=>({item,status:'pending',frames:[],reason:''}))})
 }
 if(!file)return report
 const a=read(file)
 if(a.planDigest!==hash||!a.reviewer?.trim()||a.scenes.length!==report.scenes.length||['silentPlayback','audioPlayback','privacyChecked','joinsChecked'].some(k=>a[k]!==true))throw Error('计划、审片人或全片检查未完成')
 for(const [i,x] of report.scenes.entries()){
  const y=a.scenes[i]
  if(y.id!==x.id||y.videoSha256!==x.videoSha256||y.checks.length!==veto.length)throw Error('审片版本不匹配')
  for(const [j,k] of veto.entries()){
   const v=y.checks[j]
   if(v.item!==k||v.status!=='pass'||!v.reason?.trim()||!Array.isArray(v.frames)||!v.frames.length||v.frames.some(t=>!Number.isInteger(t)||t<0||t>=q.compositions[i].frames))throw Error(x.id+' 未通过 '+k)
  }
 }
 return {record:'完整',planDigest:hash,reviewer:a.reviewer,reviewType:a.independent===true?'申报独立复核':'自检',userApproval:'另行确认'}
}
module.exports=run
