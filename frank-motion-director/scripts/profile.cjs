const fs=require('node:fs'),p=require('node:path')
const {read}=require('./catalog.cjs')
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
function profile(c){
 if(!c.profile)return null
 const dir=p.join(p.dirname(c.profile),'legacy-v2')
 if(!fs.existsSync(p.join(dir,'active.json')))return null
 const data=read(p.join(dir,'active.json'))
 let colors,registry
 return {data,colors:()=>colors??=read(p.join(dir,data.colors)),registry:()=>registry??=read(p.join(dir,data.registry))}
}
function palette(db,query){
 const entries=db.colors().palettes
 const found=Object.entries(entries).find(([id,x])=>[id,x.name,...x.alias].some(s=>s.toLowerCase()===query.toLowerCase()))
 check(found,'unknown palette '+query)
 const [id,{name,tokens}]=found
 return {id,name,tokens,palette:[tokens.background,tokens.text,tokens.primary,...Object.entries(tokens).filter(([k])=>!['background','text','primary'].includes(k)).map(([,v])=>v)]}
}
function lookup(db,cmd,key){
 check(db,'private profile unavailable')
 if(cmd==='palette')return palette(db,key||db.colors().default)
 const {cases,roots}=db.registry()
 return {roots,cases:cases.filter(x=>!key||[x.segment,x.shotcraft,x.frank,x.onetake].some(k=>k.toLowerCase().includes(key.toLowerCase())))}
}
function contract(q,c,ready,base){
 const b=q.batch,db=profile(c)
 for(const x of q.compositions){
   if(x.direction){
    for(const id of x.direction.assetIds||[])check(q.assets.some(a=>a.id===id),'unknown segment asset')
    if(x.direction.sourceTime)check(x.direction.assetIds?.some(id=>q.assets.some(a=>a.id===id&&a.kind==='recording')),'source time needs recording')
   }
 }
 if(b){
  const urls=new Set(),ids=new Set(q.compositions.map(x=>x.id))
  for(const s of b.sources){
   const url=new URL(s.url)
   check(/^https?:$/.test(url.protocol),'source protocol')
   url.hash=''
   check(!urls.has(url.href),'duplicate official URL')
   urls.add(url.href)
   check(s.segments.every(id=>ids.has(id)),'unknown source segment')
   if(ready)check(s.status==='captured','unverified source')
  }
  if(['provided','animation'].includes(b.materialPolicy))check(!urls.size,'external source prohibited')
  if(b.paletteId==='native'||b.paletteId==='custom')check(b.type==='lemo'||b.type==='libtv'||b.colorEvidence?.trim(),'color exception required')
  else if(db){
   const theme=palette(db,b.paletteId)
   check(q.art.palette.map(x=>x.toUpperCase()).join()===theme.palette.join(),'palette mismatch '+theme.id)
   if(b.type==='lemo')check(b.colorEvidence?.trim(),'Lemo preset requires explicit request')
  }else if(ready)throw Error('private palette missing')
  if(ready)check(!b.face&&b.type!=='face','face planning only')
  for(const a of q.assets){
   if(a.kind==='sound'||a.kind==='font')continue
   if(ready)check(a.origin,'asset origin required')
   if(!a.origin)continue
   if(a.origin==='official'){
    check(['official','mixed'].includes(b.materialPolicy),'official acquisition prohibited')
    const u=new URL(a.source);u.hash=''
    check(urls.has(u.href),'undeclared official URL')
   }
   if(a.origin==='provided')check(['provided','mixed'].includes(b.materialPolicy),'provided media prohibited')
  }
  for(const x of q.compositions){
   if(['transparent','typography'].includes(b.type))check(x.alpha,'Alpha required')
   if(['recording','fullscreen','mixed'].includes(b.type))check(!x.alpha,'MP4 required')

  }
 }
 if(!ready)return
 if(!db){check(!q.compositions.some(x=>x.sfx.length),'SFX registry unavailable');return}
 let sounds
 for(const x of q.compositions)for(const cue of x.sfx){
  const a=q.assets.find(v=>v.id===cue.asset)
  sounds??=read(db.registry().sfx.index)
  const file=p.resolve(base,a.path)
  const match=sounds.find(r=>p.resolve(r.path)===file)
  check(match?.valid===true&&/^CC0\b/i.test(match.license)&&/^CC0\b/i.test(a.license),'SFX needs valid local CC0 entry: '+cue.asset)
 }
}
module.exports={profile,lookup,contract}
