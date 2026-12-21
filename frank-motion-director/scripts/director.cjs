const fs=require('node:fs'),p=require('node:path')
const {execFileSync:run}=require('node:child_process')
const {read,write,index}=require('./catalog.cjs')
const assert=(ok,msg)=>{if(!ok)throw Error(msg)}

const cfg=p.resolve(process.env.FMD_CONFIG||p.join(__dirname,'../../private/config.json'))
const c={profile:'feedback.jsonl',cache:'cases.json',defaults:{width:1920,height:1080,fps:30},...(fs.existsSync(cfg)?read(cfg):{})}
c.modules=p.resolve(p.dirname(cfg),c.modules||p.resolve(__dirname,'../../node_modules'))
if(c.browser)c.browser=p.resolve(p.dirname(cfg),c.browser)
if(c.catalog)c.catalog=p.resolve(p.dirname(cfg),c.catalog)
function runtime(){
 assert(c.browser&&fs.existsSync(c.browser),'Rendering needs Chromium. Set browser in private/config.json or FMD_CONFIG.')
 for(const m of ['remotion','react','react-dom','@remotion/renderer','@remotion/bundler'])assert(fs.existsSync(p.join(c.modules,m,'package.json')),'Missing optional renderer dependency: '+m+' (see README)')
}
for(const k of ['profile','cache'])if(c[k])c[k]=p.resolve(p.dirname(cfg),c[k])
function ajv(){
 try{return new (require('ajv'))({allErrors:true}).compile(read(p.join(__dirname,'../assets/production-plan.schema.json')))}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
 const deps=p.join(c.modules||'.','.pnpm')
 const sub=fs.existsSync(deps)?fs.readdirSync(deps).find(x=>x.startsWith('ajv@8.')):null
 const A=sub?require(p.resolve(deps,sub,'node_modules/ajv')):require(require.resolve('ajv',{paths:[c.modules||process.cwd()]}))
 return new A({allErrors:true}).compile(read(p.join(__dirname,'../assets/production-plan.schema.json')))
}
function memory(){
 const map=new Map()
 if(c.profile&&fs.existsSync(c.profile))for(const line of fs.readFileSync(c.profile,'utf8').trim().split(/\r?\n/).filter(Boolean)){
  const x=JSON.parse(line);if(x.status!=='pending'||!map.has(x.case)||map.get(x.case).status==='pending')map.set(x.case,x)
 }
 return [...map.values()]
}
function route(t,explicit){
 if(explicit!==undefined){assert(['quick','premium','experiment'].includes(explicit),'invalid mode');return explicit}
 const named=t.match(/\b(quick|premium|experiment)\b|(快速|精品|实验)(?:模式|制作|版|档)/i)
 if(named)return named[1]?.toLowerCase()||({快速:'quick',精品:'premium',实验:'experiment'})[named[2]]
 if(/^(?:请用|用|选择|使用|指定)?快速/.test(t.trim()))return 'quick'
 return /实验|探索|试验|新材质/.test(t)?'experiment':/精品|开场|重点产品|重要原理|核心原理/.test(t)?'premium':'quick'
}
const {profile,lookup,contract}=require('./profile.cjs')
const {digest}=require('./seal.cjs')
function validate(plan,ready=false,base=process.cwd()){
 const check=ajv()
 assert(check(plan),JSON.stringify(check.errors))
 if(plan.seal)assert(plan.seal===digest(plan),'plan changed after sealing')
 if(plan.version!=='3.0.0-alpha.1'&&plan.approval.trim())assert(plan.seal,'approval requires seal')
 const {width,height,fps}=plan.render
 assert(!(width%2||height%2),'even dimensions required')
 const distinct=xs=>assert(new Set(xs.map(x=>x.toLowerCase())).size===xs.length,'duplicate id/output')
 distinct(plan.assets.map(a=>a.id))
 distinct(plan.compositions.map(x=>x.id))
 distinct(plan.compositions.map(x=>x.output))
 const asset=(id,kind)=>assert(plan.assets.some(a=>a.id===id&&a.kind===kind),'missing '+kind+' '+id)
 for(const x of plan.compositions){
  assert(/^[\p{L}\p{N}_ -]+\.(mov|mp4)$/u.test(x.output)&&x.output.endsWith(x.alpha?'.mov':'.mp4'),'unsafe output or wrong format')
  let frame=0
  for(const s of x.shots){
   assert(s.start===frame&&s.end>s.start,'timeline gap/overlap')
   frame=s.end
   if(s.muteApproval!==undefined){
    assert(['recording','custom'].includes(s.layout)&&require('./mute.cjs')(s),'muteApproval requires approved: <evidence>')
   }
   if(s.sourceStartFrame!==undefined||s.sourceEndFrame!==undefined){
    assert(s.layout==='recording'&&s.sourceEndFrame-s.sourceStartFrame===s.end-s.start,'recording trim must match shot length')
   }
   if(['recording','image'].includes(s.layout))asset(s.media,s.layout)
   else if(s.layout==='type')assert(!s.media,'unexpected media')
  }
  assert(frame===x.frames,'frame count')
  for(const a of x.sfx){assert(a.frame<x.frames,'SFX outside composition');asset(a.asset,'sound')}
  if(plan.mode==='premium'&&plan.stage==='sample')assert(x.frames>=3*fps&&x.frames<=5*fps,'premium sample 3-5s')
  if(x.acceptance.technical==='pass'||x.acceptance.visual==='pass')assert(x.acceptance.report.trim(),'missing QA evidence')
 }
 contract(plan,c,ready,base)
 require('./workflow.cjs').check(plan,ready)
 if(!ready)return
 checkAudio(plan)
 assert(plan.stage!=='concept','concept only')
 if(plan.stage==='final'&&plan.mode!=='quick')assert(plan.approval.trim()&& !/^(pending|none|未确认|待确认)$/i.test(plan.approval.trim()),'approval required')
 for(const a of plan.assets){
  assert(a.allowed.includes(plan.scope),'rights denied '+a.id)
  assert(fs.statSync(p.resolve(base,a.path)).isFile(),'asset unavailable '+a.path)
 }
 const durations=new Map()
 for(const shot of plan.compositions.flatMap(x=>x.shots)){
  if(shot.sourceEndFrame===undefined)continue
  const path=p.resolve(base,plan.assets.find(a=>a.id===shot.media).path)
  if(!durations.has(path))durations.set(path,Number(run('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=duration','-of','csv=p=0',path],{encoding:'utf8'}).trim()))
  assert(shot.sourceEndFrame<=durations.get(path)*fps+.001,'recording trim outside source')
 }
 const known=new Set(memory().map(x=>x.case))
 for(const name of plan.memory)assert(known.has(name),'unknown feedback '+name)
 let cache
 for(const [k,ids] of Object.entries(plan.references))for(const id of ids){
  assert(fs.existsSync(c.cache),'Optional reference cache missing. Configure cache or leave references empty.')
  cache??=read(c.cache).rows
  const row=cache.find(r=>r.id===k+':'+id)
  assert(row&&row.paths.some(x=>fs.existsSync(x)),'reference unavailable '+k+':'+id)
 }
}
function checkAudio(plan){
 const cues=plan.compositions.flatMap(x=>x.sfx)
 for(const a of plan.assets){
  if(a.kind==='sound')assert(cues.some(s=>s.asset===a.id),'undeclared sound outside SFX: '+a.id)
  else assert(!/\.(wav|mp3|aac|m4a|flac|ogg|opus|aif[f]?|wma|ac3|mid|midi)$/i.test(a.path),'external audio outside SFX: '+a.id)
 }
 for(const s of cues)assert(s.action?.trim(),'SFX needs visible action')
}
const memoryPolicy=require('./low-memory.cjs')
async function main(){
 const [cmd,file,...args]=process.argv.slice(2)
 if(cmd==='memory')return console.log(JSON.stringify(memoryPolicy.status(),null,2))
 if(['render','qa','review'].includes(cmd))return memoryPolicy.run(cmd,()=>execute(cmd,file,args))
 return execute(cmd,file,args)
}
async function execute(cmd,file,args){
 if(['palette','registry'].includes(cmd)){console.log(JSON.stringify(lookup(profile(c),cmd,file),null,2));return}
 if(cmd==='doctor'){
  ajv();console.log('Plan validation OK')
  if(!fs.existsSync(c.cache))console.log('Optional reference library missing. Planning works without it.')
  runtime()
  for(const bin of ['ffmpeg','ffprobe'])console.log(run(bin,['-version'],{encoding:'utf8'}).split('\n')[0])
  console.log(process.version,c.defaults)
  for(const m of ['remotion','react','@remotion/renderer','@remotion/bundler'])console.log(m,read(p.join(c.modules,m,'package.json')).version)
  assert(fs.existsSync(c.browser),'browser missing');ajv();console.log('browser + schema OK')
  if(process.platform==='win32'){
   const api=require(p.join(c.modules,'@remotion/renderer')).RenderInternals
   for(const type of ['ffmpeg','ffprobe']){
    const exe=api.getExecutablePath({type,indent:false,logLevel:'error'})
    const probe=require('node:child_process').spawnSync(exe,['-version'],{timeout:5000,windowsHide:true})
    console.log('Remotion',type,probe.status===0?'OK':'failed ('+probe.status+'), system fallback enabled')
   }
  }
  return
 }
 if(cmd==='index'){assert(c.catalog,'Optional catalog missing. Configure catalog before indexing.');return index(c)}
 if(cmd==='search'){
  assert(fs.existsSync(c.cache),'Optional reference library unavailable. Configure cache or skip search.')
  const terms=[file,...args].map(t=>t.toLowerCase())
  console.log(JSON.stringify(read(c.cache).rows.filter(r=>terms.every(t=>[r.id,r.name,...r.tags].join(' ').toLowerCase().includes(t))).slice(0,8),null,2));return
 }
 if(cmd==='feedback'){
  const [status,note,source]=args
  assert(file&&note&&source&&['approved','disliked','mixed','improved-unapproved','pending'].includes(status),'case status note source')
  fs.mkdirSync(p.dirname(c.profile),{recursive:true})
  fs.appendFileSync(c.profile,JSON.stringify({case:file,status,note,source,time:new Date().toISOString()})+'\n');return
 }
 if(cmd==='route'){console.log(JSON.stringify({workflow:'4.0.0',memoryPolicy:memoryPolicy.status(),phases:require('./workflow.cjs').phases,mode:route([file,...args].join(' '),args.includes('--mode')?(args[args.indexOf('--mode')+1]||''):undefined),feedback:memory(),defaults:{...c.defaults,mediaPolicy:require('../assets/production-plan.json').mediaPolicy},history:profile(c)?.data},null,2));return}
 assert(['validate','ready','render','qa','brief','storage','review'].includes(cmd),'memory | brief | storage | review | doctor | index | search | route | feedback | validate | ready | render | qa')
 const plan=read(file),dir=p.dirname(p.resolve(file))
 validate(plan,['ready','render'].includes(cmd),dir)
 if(args.includes('--require-seal'))assert(plan.seal,'sealed plan required')
 if(args.includes('--expect'))assert(args[args.indexOf('--expect')+1]===digest(plan),'expected plan digest mismatch')
 const entry=args.filter((v,i)=>v!=='--require-seal'&&v!=='--expect'&&args[i-1]!=='--expect')[0]
 if(cmd==='review')return console.log(JSON.stringify(await require('./review.cjs')(plan,dir,entry),null,2))
 if(cmd==='storage')return console.log(JSON.stringify(require('./storage-check.cjs')(plan,dir)))
 if(cmd==='brief')return console.log(require('./workflow.cjs').brief(plan)||plan.brief||'旧计划')
 if(cmd==='render'&&plan.batch?.type==='transparent'&&!entry)throw Error('transparent information layout needs reviewed JSX')
 if(cmd==='render'){
  runtime()
  for(const x of plan.compositions)assert(!fs.existsSync(p.join(dir,x.output)),'output exists, increment revision and use a fresh directory')
  await require('./render.cjs')(plan,c,dir,entry&&p.resolve(entry))
 }
 if(cmd==='qa')checkAudio(plan)
 if(cmd==='qa'||cmd==='render'){await memoryPolicy.wait('技术验收');require('./qa.cjs')(plan,dir)}
 console.log(cmd,'OK',plan.compositions.map(x=>x.id))
}
module.exports={digest,validate,route,memory,c}
if(require.main===module)main().catch(e=>{
 console.error(e.message)
 process.exitCode=1
}).finally(()=>{
 // Some renderer handles outlive browser shutdown on Windows. CLI only.
 if(process.argv[2]==='render')setTimeout(()=>process.exit(process.exitCode||0),1000).unref()
})
