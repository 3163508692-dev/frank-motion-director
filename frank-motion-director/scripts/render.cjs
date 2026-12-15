const fs=require('node:fs'),p=require('node:path'),os=require('node:os')
module.exports=async(plan,c,dir,entry)=>{
 if(!entry&&plan.compositions.some(x=>x.shots.some(s=>s.layout==='custom')))throw Error('provide reviewed JSX entry')
 const {bundle}=require(p.join(c.modules,'@remotion/bundler'))
 const {selectComposition,renderMedia,openBrowser,makeCancelSignal}=require(p.join(c.modules,'@remotion/renderer'))
 const temp=fs.mkdtempSync(p.join(dir,'fmd-')),pub=p.join(temp,'public')
 fs.mkdirSync(pub)
 process.env.TMP=process.env.TEMP=temp; let browser
 try{
  const assets=Object.fromEntries(plan.assets.map(a=>{
   const file=a.id+p.extname(a.path)
   fs.copyFileSync(a.path,p.join(pub,file))
   return [a.id,file]
  }))
  fs.writeFileSync(p.join(temp,'plan.json'),JSON.stringify({...plan,assets}))
  const entryPoint=entry||p.join(__dirname,'scene.jsx')
  const serveUrl=await bundle({entryPoint,rootDir:p.dirname(entryPoint),publicDir:pub,outDir:p.join(temp,'bundle'),enableCaching:false,
   webpackOverride:w=>({...w,resolve:{...w.resolve,modules:[c.modules,...(w.resolve.modules||['node_modules'])],alias:{...w.resolve.alias,'fmd-plan':p.join(temp,'plan.json')}}})})
  const browserExecutable=c.browser
  browser=await openBrowser('chrome',{browserExecutable})
  const opts={serveUrl,browserExecutable,puppeteerInstance:browser}
  for(const x of plan.compositions){
   const composition=await selectComposition({...opts,id:x.id})
   if(composition.durationInFrames!==x.frames||['fps','width','height'].some(k=>composition[k]!==plan.render[k]))throw Error('composition spec mismatch')
   console.log('Rendering',x.id)
   const {cancel,cancelSignal}=makeCancelSignal(); let timer; const reset=()=>{clearTimeout(timer);timer=setTimeout(cancel,150000)}; reset(); try{await renderMedia({cancelSignal,...opts,composition,outputLocation:p.join(dir,x.output),overwrite:false,concurrency:2,onProgress:({renderedFrames:r,encodedFrames:e})=>{reset();if((r+e)%30===0)console.log(r,e)},
    ...(x.alpha?{codec:'prores',proResProfile:'4444',imageFormat:'png',pixelFormat:'yuva444p10le',audioCodec:'pcm-16'}:{codec:'h264',imageFormat:'png',colorSpace:'bt709',pixelFormat:'yuv420p',crf:17,audioCodec:'aac'})})}finally{clearTimeout(timer)}
  }
 }finally{
  if(browser)await browser.close({silent:true})
  if(p.dirname(temp)===p.resolve(dir)&&p.basename(temp).startsWith('fmd-'))fs.rmSync(temp,{recursive:true,force:true})
 }
}
