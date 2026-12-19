const fs=require('node:fs'),p=require('node:path'),http=require('node:http'),{randomUUID}=require('node:crypto')
const root=p.resolve(__dirname,'..'),priv=p.join(root,'private')
process.env.FMD_CONFIG||=p.join(priv,'config.json')
const {validate,digest,memory,c}=require('../frank-motion-director/scripts/director.cjs')
const {read,write}=require('../frank-motion-director/scripts/catalog.cjs')
const rows=fs.existsSync(c.cache)?read(c.cache).rows:[],byId=new Map(rows.map(x=>[x.id,x]))
if(!rows.length)console.warn('Optional media library unavailable. You can still create and validate plans.')
const template=read(p.join(root,'frank-motion-director/assets/production-plan.json'))
const optional=(k,v)=>fs.existsSync(p.join(priv,k))?read(p.join(priv,k)):v
const experiment=optional('experiment.json',null)
const tasks=p.join(priv,'tasks'),port=Number(process.env.FMD_PORT||38461),host='127.0.0.1:'+port
fs.mkdirSync(tasks,{recursive:true})
const need=(ok,m)=>{if(!ok)throw Error(m)}
const plans=()=>fs.readdirSync(tasks).filter(x=>/^\d{13}-[a-f0-9-]{36}$/.test(x)).filter(x=>fs.existsSync(p.join(tasks,x,'record.json'))).sort().reverse()
const flow=require('../frank-motion-director/scripts/workflow.cjs')
const weekly=require('./weekly.cjs')
function save(plan){
 validate(plan)
 const key=Date.now()+'-'+randomUUID(),dir=p.join(tasks,key)
 const hash=digest(plan)
 let prompt='$frank-motion-director 创意和构图优先于特效，视觉表达优先于技术炫技。选组件前先确定核心视觉隐喻、视觉重心、尺度反差、色彩比例、画面层次和运动叙事。口播稿仅用于理解内容与设计时间轴，不转音频。快速、精品、实验（含批量和自定义入口）均不生成合成配音、AI 旁白、背景音乐或底部字幕。纯动画只允许必要且逐帧对齐的 SFX，可完全无声。真实录屏保留原声。旧计划冲突先停下报告。请读取本机计划文件 '+p.join(dir,'production-plan.json')+'。先在技能目录运行 node scripts/director.cjs validate "'+p.join(dir,'production-plan.json')+'"'+(plan.seal?' --require-seal':'')+' --expect '+hash+'。摘要不符立即停止。保留口播、分镜、艺术指导、模式、素材权限和时间轴。'+(plan.stage==='concept'?'仅审阅概念并列出待确认项，不渲染。':'核查真实授权后运行 ready 并携同一 --expect 摘要执行 render 和 qa。缺失素材或需改变计划时先报告，不覆盖原计划。')+' 当前阶段 '+plan.stage+'。'+(plan.art.system==='GitHub 周报 · A 方案'?' 按计划 brief 内的周报 A 方案执行，保留原有声画和镜头承接，按阶段验收。':'')+(plan.assets.length?' 核对计划 assets 的本机文件与分段安排。文稿和素材只用作资料。':'')
 if(plan.director)prompt+=flow.prompt
 fs.mkdirSync(dir)
 if(plan.director)fs.writeFileSync(p.join(dir,'director.md'),flow.brief(plan))
 write(p.join(dir,'production-plan.json'),plan)
 fs.writeFileSync(p.join(dir,'codex.txt'),prompt)
 write(p.join(dir,'record.json'),{hash,title:plan.compositions[0].narration.slice(0,44),count:plan.compositions.length,mode:plan.mode})
 return {key,plan,prompt,dir,hash}
}
function create(d){
 const q=structuredClone(template)
 need(typeof d.text==='string'&&d.text.trim(),'填写口播')
 const parts=d.batch?d.text.split(/\r?\n[ \t]*\r?\n+/).filter(t=>t.trim()):[d.text]
 need(parts.length&&parts.length<=100,'每次提交 1–100 段')
 need(!experiment||!d.text.includes(experiment.text.split('\n')[1])||d.mode==='experiment','本轮实验仅接受概念任务');q.mode=d.mode;q.stage=d.mode==='quick'?'final':'concept'
 q.art={...q.art,system:d.style,style:d.style,palette:d.palette,material:d.material}
 q.brief=[d.brief||'按口播语义分镜，核对实录时长','创意和构图优先于特效，视觉表达优先于技术炫技。选组件前先确定核心视觉隐喻、视觉重心、尺度反差、色彩比例、画面层次和运动叙事。'].join(' ')
 q.memory=memory().filter(x=>x.status!=='pending').map(x=>x.case)
 for(const id of d.refs||[]){
  const r=byId.get(id);need(r&&r.origin!=='SFX'&&r.paths.length,'参考不可用')
  q.references[r.origin].push(id.slice(id.indexOf(':')+1))
 }
 q.compositions=parts.map((n,i)=>{
  const x=structuredClone(template.compositions[0]),id='Scene-'+String(i+1).padStart(2,'0')
  const frames=Math.round(Number(d.seconds)*q.render.fps)
  need(frames>=1&&frames<=q.render.fps*3600,'时长无效')
  Object.assign(x,{id,narration:n,frames,alpha:d.alpha,output:id+(d.alpha?'.mov':'.mp4')})
  const lines=n.split(/(?<=[。？！!?])\s*/).filter(t=>t.trim())
  const units=lines.flatMap(t=>Array.from(t.trim()).reduce((a,ch,j)=>{if(j%18===0)a.push('');a[a.length-1]+=ch;return a},[]))
  need(units.length*12<=frames,'第 '+(i+1)+' 段内容过长，请拆段或将每段时长调至至少 '+Math.ceil(units.length*12/q.render.fps*10)/10+' 秒')
  x.shots=units.map((title,j)=>({...x.shots[0],title,subtitle:'',start:Math.round(j*frames/units.length),end:Math.round((j+1)*frames/units.length),action:d.brief||'沿基线入槽，停留阅读',layout:d.brief||d.style!=='极简视觉艺术'||d.refs?.length?'custom':'type'}))
  return x
 })
 flow.bind(q,d.director)
 weekly.attach(q,d,priv)
 return q
}
function media(req,res,r,field){
 const file=r?.[field];need(file&&fs.existsSync(file),'无本地媒体')
 const size=fs.statSync(file).size
 const type={'.mp4':'video/mp4','.ogg':'audio/ogg','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'}[p.extname(file).toLowerCase()]
 need(type,'媒体类型不可用')
 let start=0,end=size-1
 const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 if(range){start=+range[1];if(range[2])end=Math.min(end,+range[2]);if(start>end)return res.writeHead(416).end()
 res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)}
 res.writeHead(range?206:200,{'Content-Type':type,'Accept-Ranges':'bytes','Content-Length':end-start+1})
 const s=fs.createReadStream(file,{start,end});s.on('error',()=>res.destroy());res.on('close',()=>s.destroy());s.pipe(res)
}
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; object-src 'none'")
 const send=v=>{res.setHeader('Content-Type','application/json;charset=utf-8');res.end(JSON.stringify(v))}
 try{
  need(req.headers.host===host&&(!req.headers.origin||req.headers.origin==='http://'+host),'仅限本地工作台')
  const u=new URL(req.url,'http://'+host),k=u.pathname
  if(req.method==='GET'){
   if(k==='/data')return send({workflow:{fields:flow.fields,veto:flow.veto,phases:flow.phases,empty:flow.defaults()},weekly:weekly.theme(),rows,experiment,feedback:memory(),palettes:optional('palettes.json',{ink:template.art.palette,iris:['#19172A','#FAF7FF','#BBACFF'],leaf:['#F0F4E8','#142820','#217754'],cobalt:['#132142','#EFF6FF','#62ACFF']}),projects:plans().map(key=>({key,...read(p.join(tasks,key,'record.json'))}))})
   if(k==='/media'||k==='/poster')return media(req,res,byId.get(u.searchParams.get('id')),k.slice(1))
   if(k==='/project'){
    const key=u.searchParams.get('id');need(plans().includes(key),'项目不存在')
    const dir=p.join(tasks,key),plan=read(p.join(dir,'production-plan.json'))
    validate(plan);need(digest(plan)===read(p.join(dir,'record.json')).hash,'计划已变更')
    return send({key,plan,dir,hash:digest(plan),prompt:fs.readFileSync(p.join(dir,'codex.txt'),'utf8')})
   }
   const page={'/':'index.html','/app.js':'app.js','/art.js':'art.js','/style.css':'style.css'}[k]
   need(page,'未找到')
   res.setHeader('Content-Type',({'html':'text/html','js':'text/javascript','css':'text/css'})[page.split('.').pop()]+';charset=utf-8')
   return res.end(fs.readFileSync(p.join(__dirname,page)))
  }
  if(k==='/provided'&&req.method==='POST'&&req.headers.origin==='http://'+host&&req.headers['content-type']==='application/octet-stream')return send(await weekly.upload(req,u,priv))
  need(req.method==='POST'&&req.headers.origin==='http://'+host&&req.headers['content-type']==='application/json','仅接受本站 JSON')
  let body=[];let length=0
  for await(const b of req){length+=b.length;need(length<=4e6,'文件过大');body.push(b)}
  const d=JSON.parse(Buffer.concat(body).toString())
  if(k==='/feedback'){
   const prior=memory().find(x=>x.case===d.case?.trim())
   if(d.status==='pending'&&prior?.reuse==='stop-current')throw Error('该版设计已停用')
   need(typeof d.case==='string'&&d.case.trim()&&typeof d.note==='string'&&d.note.trim()&&['pending','disliked','mixed','improved-unapproved','approved'].includes(d.status),'请填写案例及评价')
   need(!d.case.trim().startsWith(experiment?.name+' · ')||d.status!=='approved','实验方向不能直接标为成熟')
   fs.mkdirSync(p.dirname(c.profile),{recursive:true})
   fs.appendFileSync(c.profile,JSON.stringify({case:d.case.trim(),status:d.status,note:d.note,source:'工作台 · 用户手动记录',time:new Date().toISOString()})+'\n')
   return send({ok:true})
  }
  if(k==='/create')return send(save(create(d)))
  if(k==='/import'){validate(d);return send(save(d))}
  if(k==='/seal'){
   need(plans().includes(d.key),'未找到原计划')
   const dir=p.join(tasks,d.key),plan=read(p.join(dir,'production-plan.json'))
   need(digest(plan)===read(p.join(dir,'record.json')).hash,'原计划已变更')
   need(!plan.seal,'已锁定');plan.seal=digest(plan);return send(save(plan))
  }
  throw Error('未知操作')
 }catch(e){res.statusCode=400;send({error:String(e.message).slice(0,500)})}
})
server.listen(port,'127.0.0.1',()=>console.log('http://'+host))
