const fs=require('node:fs')
module.exports=(q,dir)=>{
 const s=fs.statfsSync(dir),free=s.bavail*s.bsize
 const raw=q.render.width*q.render.height*q.compositions.reduce((n,x)=>n+x.frames*(x.alpha?4:3),0)
 return {freeGiB:+(free/2**30).toFixed(2),raw8BitGiB:+(raw/2**30).toFixed(2),fullRawFits:free>=raw,note:'按计划目录计算一份 8 位 RGB 或 RGBA 原始帧。编码、缓存和母版另计。优先流式分段，未删除文件。'}
}
