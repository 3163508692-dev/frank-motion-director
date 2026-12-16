const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto')
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const write=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
function index(c){
 const files=['visual-case','component','sfx'].map(k=>p.join(c.catalog,k+'-index.json'))
 const hash=crypto.createHash('sha256')
 for(const file of files)hash.update(fs.readFileSync(file))
 const key=hash.digest('hex'), old=fs.existsSync(c.cache)?read(c.cache):{}
 const table=new Map(),missing=new Set()
 const [cases,components,audio]=files.map(read)
 for(const x of [...cases,...components,...audio]){
   const id=(x.skill||(x.path?'SFX':'Frank'))+':'+x.id
   const row=table.get(id)||{id,name:x.name,tags:[x.effect,x.use,x.category].flat().filter(Boolean),license:x.license||'unknown',paths:[],unavailable:[]}
   for(const path of [x.preview,x.poster,x.design,x.path,...(x.path?[]:[x.source].flat())].filter(Boolean)){
     if(typeof path!=="string"||!p.isAbsolute(path))continue
     const ok=fs.existsSync(path),list=ok?row.paths:row.unavailable
     if(!list.includes(path))list.push(path)
     if(!ok)missing.add(path)
   }
   if(x.path)row.source=x.source
   table.set(id,row)
 }
 require('./audit.cjs')({c,table,cases,audio,components,missing,read})
 const summary={input:cases.length+components.length+audio.length,unique:table.size,warnings:[...table.values()].filter(r=>r.warnings).length,missing:missing.size}
 write(c.cache,{key,summary,rows:[...table.values()]})
 console.log({...summary,unchanged:key===old.key})
}
module.exports={read,write,index}
