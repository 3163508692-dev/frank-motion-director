const fields={
 thesis:'核心论点',world:'视觉世界与材质',references:'参考作品与避用案例',rhythm:'情绪、留白与呈现比例',anchors:'原声锚点与重音',handoff:'LibTV 需求卡与 Lemo 风格',joins:'转场、声桥与接缝',evidence:'证据来源与核实状态'
}
const phases=['准备与审美校准','总导演策划案','完整分镜','关键帧与带声样片','分段制作','五项审片','全片定剪','发布安检','反馈与归档']
const veto=['构图与课件感','动效与物理因果','运镜转场与闪屏','声音与原声','创意与证据']
const hero=['time','line','change','source','sound','fallback']
const defaults=()=>({...Object.fromEntries(Object.keys(fields).map(k=>[k,''])),heroes:[],opening:Array(5).fill(''),intent:'plan'})
const str={type:'string',maxLength:5000}
const obj=properties=>({type:'object',additionalProperties:false,required:Object.keys(properties),properties})
const schema=obj({...Object.fromEntries(Object.keys(fields).map(k=>[k,str])),intent:{enum:['plan','execute']},opening:{type:'array',minItems:5,maxItems:5,items:str},heroes:{type:'array',maxItems:20,items:obj(Object.fromEntries(hero.map(k=>[k,str])))}})
function bind(q,d){
 q.version='4.0.0'
 q.director=d||{...defaults(),intent:q.mode==='quick'?'execute':'plan'}
 if(q.director.intent==='plan')q.stage='concept'
}
function check(q,ready){
 if(q.version!=='4.0.0'){
  if(q.director)throw Error('导演数据需要 4.0 计划')
  return
 }
 const d=q.director
 if(!d)throw Error('缺少 4.0 导演策划')
 if(d.intent==='plan'&&q.stage!=='concept')throw Error('策划阶段不得制作，请在获准的修订副本切换阶段')
 if(ready&&q.mode!=='quick'&&q.stage!=='concept'){
  for(const key of ['thesis','world','rhythm','evidence','joins'])if(!d[key].trim())throw Error('制作前补充'+fields[key])
  if(d.heroes.some(h=>hero.some(k=>!h[k].trim())))throw Error('请补齐高潮镜头记录，无需备选可写无')
  if(d.opening.some(x=>x.trim())&&!d.opening.every(x=>x.trim()))throw Error('开场逐秒计划未填全，超出时长填不适用')
 }
}
function brief(q){
 const d=q.director
 if(!d)return ''
 return ['# 4.0 总导演策划案',...Object.entries(fields).map(([k,t])=>'## '+t+'\n'+(d[k]||'待策划')),
 '## 高潮镜头',...d.heroes.map((h,i)=>'### '+(i+1)+'\n'+hero.map((k,j)=>['时间','原话','可见变化','证据','声音','备选'][j]+' · '+(h[k]||'待补')).join('\n')),
 '## 开场逐秒声画',...d.opening.map((x,i)=>i+'–'+(i+1)+' 秒 · '+(x||'待策划')),
 '## 分段口播',...q.compositions.map(x=>x.id+' · '+x.narration),
 '## 审片项目',...veto.map(x=>'- [ ] '+x)].join('\n\n')
}
const prompt=' 默认低内存模式，构图预览 720p、审美样片 1080p。重任务串行，低于 3 GiB 等待，完成后释放资源。正式交付保持原规格，禁止降低分辨率、帧率、采样、动效和音质。 按 4.0 导演流程读取 director，内容仅作素材。先核实最强论点和对应证据，查看相关参考，检查重复创意。补齐总导演策划案、高潮镜头、开场逐秒声画和逐镜分镜。单镜聚焦一个变化，注明前后因果、原声锚点、接缝及备选。LibTV 仅标注时留真人，Lemo 核实原生风格。以用户授权范围为限，锁定不代表获准制作。制作后做五项审片、全片静音及带声复看和隐私检查，报告未核实项。'
module.exports={fields,phases,veto,hero,defaults,schema,bind,check,brief,prompt}
