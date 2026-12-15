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
const route=t=>/实验|探索|试验|新材质/.test(t)?'experiment':/精品|开场|重点产品|重要原理|核心原理/.test(t)?'premium':'quick'
const {profile,lookup,contract}=require('./profile.cjs')
const {digest}=require('./seal.cjs')
function validate(plan,ready=false,base=process.cwd()){
 const check=ajv()
 assert(check(plan),JSON.stringify(check.errors))
 if(plan.seal)assert(plan.seal===digest(plan),'plan changed after sealing')
 if(plan.version==='3.0.0-beta.1'&&plan.approval.trim())assert(plan.seal,'approval requires seal')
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
   if(['recording','image'].includes(s.layout))asset(s.media,s.layout)
   else if(s.layout==='type')assert(!s.media,'unexpected media')
  }
  assert(frame===x.frames,'frame count')
  for(const a of x.sfx){assert(a.frame<x.frames,'SFX outside composition');asset(a.asset,'sound')}
  if(plan.mode==='premium'&&plan.stage==='sample')assert(x.frames>=3*fps&&x.frames<=5*fps,'premium sample 3-5s')
  if(x.acceptance.technical==='pass'||x.acceptance.visual==='pass')assert(x.acceptance.report.trim(),'missing QA evidence')
 }
 contract(plan,c,ready,base)
 if(!ready)return
 checkAudio(plan)
 assert(plan.stage!=='concept','concept only')
 if(plan.stage==='final'&&plan.mode!=='quick')assert(plan.approval.trim()&& !/^(pending|none|未确认|待确认)$/i.test(plan.approval.trim()),'approval required')
 for(const a of plan.assets){
  assert(a.allowed.includes(plan.scope),'rights denied '+a.id)
  assert(fs.statSync(p.resolve(base,a.path)).isFile(),'asset unavailable '+a.path)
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
async function main(){
 const [cmd,file,...args]=process.argv.slice(2)
 if(['palette','registry'].includes(cmd)){console.log(JSON.stringify(lookup(profile(c),cmd,file),null,2));return}
 if(cmd==='doctor'){
  ajv();console.log('Plan validation OK')
  if(!fs.existsSync(c.cache))console.log('Optional reference library missing. Planning works without it.')
  runtime()
  for(const bin of ['ffmpeg','ffprobe'])console.log(run(bin,['-version'],{encoding:'utf8'}).split('\n')[0])
  console.log(process.version,c.defaults)
  for(const m of ['remotion','react','@remotion/renderer','@remotion/bundler'])console.log(m,read(p.join(c.modules,m,'package.json')).version)
  assert(fs.existsSync(c.browser),'browser missing');ajv();console.log('browser + schema OK');return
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
 if(cmd==='route'){console.log(JSON.stringify({mode:route([file,...args].join(' ')),feedback:memory(),defaults:{...c.defaults,mediaPolicy:require('../assets/production-plan.json').mediaPolicy},history:profile(c)?.data},null,2));return}
 assert(['validate','ready','render','qa'].includes(cmd),'doctor | index | search | route | feedback | validate | ready | render | qa')
 const plan=read(file),dir=p.dirname(p.resolve(file))
 validate(plan,['ready','render'].includes(cmd),dir)
 if(args.includes('--expect'))assert(args[args.indexOf('--expect')+1]===digest(plan),'expected plan digest mismatch')
 if(cmd==='render'&&plan.batch?.type==='transparent'&&(!args[0]||args[0]==='--expect'))throw Error('transparent information layout needs reviewed JSX')
 if(cmd==='render')for(const a of plan.assets)a.path=p.resolve(dir,a.path)
 if(cmd==='render'){
  runtime()
  for(const x of plan.compositions)assert(!fs.existsSync(p.join(dir,x.output)),'output exists, increment revision and use a fresh directory')
  await require('./render.cjs')(plan,c,dir,args[0]&&args[0]!=='--expect'&&p.resolve(args[0]))
 }
 if(cmd==='qa')checkAudio(plan)
 if(cmd==='qa'||cmd==='render')require('./qa.cjs')(plan,dir)
 console.log(cmd,'OK',plan.compositions.map(x=>x.id))
}
module.exports={digest,validate,route,memory,c}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1})
