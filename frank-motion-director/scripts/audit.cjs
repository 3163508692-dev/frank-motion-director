const fs=require('fs'),p=require('path')
module.exports=({c,table,cases,audio,components,missing,read})=>{
 const privateDir=p.dirname(c.cache)
 const probes=fs.existsSync(p.join(privateDir,'probe.json'))?read(p.join(privateDir,'probe.json')):{}
 const byCase=new Map(cases.map(x=>[x.skill+':'+x.id,x]))
 const bySound=new Map(audio.map(x=>[String(x.id),x]))
 const byComponent=new Map(components.map(x=>[String(x.id),x]))
 for(const row of table.values()){
   const [origin,...parts]=row.id.split(':'),key=parts.join(':')
   const comp=origin==='Frank'?byComponent.get(key):null
   const raw=(origin==='SFX'?bySound.get(key):byCase.get(row.id)||comp)||{}
   row.origin=origin
   row.original=raw.url||raw.source&&origin==='SFX'&&raw.source||''
   row.media=row.paths.find(q=>/\.(mp4|ogg|wav|mov|webm)$/i.test(q))||''
   row.poster=row.paths.find(q=>/\.(jpg|png|webp)$/i.test(q))||''
   row.code=[raw.source].flat().filter(q=>typeof q==="string"&&p.isAbsolute(q)&&fs.existsSync(q))
   if(origin==='Lemo'){
    const folder=p.join(privateDir,'lemo','styles',key,'demo')
    const poster=typeof raw.design==="string"&&raw.design.trim()&&p.resolve(p.dirname(raw.design),'../../docs/readme/cards',key+'-poster.webp')
    if(fs.existsSync(folder)&&fs.readdirSync(folder).length){
     row.code=[folder];row.paths.push(folder)
     row.alternateCode=folder
    }
    if(!poster)row.warnings=["missing design"]
    if(poster&&fs.existsSync(poster)){row.poster=poster;row.paths.push(poster)}
   }
   row.probe=probes[row.id]||null
   row.preview=row.media?(row.probe?.error?'探测失败':origin==='SFX'?'音频':'视频'):row.poster?'静态':'仅链接'
   row.rights=origin==='OneTake'?'非商用限制':origin==='SFX'&&/CC0/.test(row.license)?'CC0':origin==='Lemo'?'分项许可':'代码与媒体分核'
   row.reuse=comp?.reuse||({OneTake:'仅参考运镜，商业复用需另核',Lemo:'核对 CREDITS、依赖和资产，源码不等于可直接渲染',Shotcraft:'保留许可，检查模板依赖与媒体',SFX:'核对逐文件许可和音量'})[origin]||'待核'
   const t=[row.name,row.id,...row.tags].join(' ')
   row.ability=origin==='SFX'?raw.category:/zoom|pan\b|dolly|camera|镜头|运镜|聚焦|推近|缩放|一镜到底|放大/i.test(t)?'运镜':/wipe|transition|match.cut|转场|过渡|交接/i.test(t)?'转场':/字|标题|typography|text|typewriter/i.test(t)?'排版':/图表|数据|chart|数字|graph/i.test(t)?'数据':'构图与演示'
   row.style=origin==='SFX'?'声音':origin==='Lemo'?raw.effect||'视觉实验':/游戏|pixel|像素|game/i.test(t)?'微缩游戏世界':/极简|minimal/i.test(t)?'极简视觉艺术':row.ability==='排版'?'高级动态排版':row.ability==='数据'?'工程可视化':/粒子|shader|场域|generative/i.test(t)?'程序化艺术':/摄影|实拍|拼贴|collage/i.test(t)?'混合媒介':/电影|cinema/i.test(t)?'电影级数字艺术':'产品动态展示'
   row.scene=origin==='SFX'?raw.use:/开场|intro|logo/i.test(t)?'开场':/录屏|screen|网页|界面|ui\b/i.test(t)?'录屏':row.ability==='数据'?'数据解读':/教程|操作|解释|步骤/i.test(t)?'教程':'产品介绍'
 }
}
