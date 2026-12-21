const memoryPolicy=require('./low-memory.cjs')
const fs=require('node:fs'),p=require('node:path'),os=require('node:os')
const {execFileSync,spawnSync}=require('node:child_process')
function binaries(renderer,temp){
 if(process.platform!=='win32')return
 const ff=renderer.RenderInternals.getExecutablePath({type:'ffmpeg',logLevel:'error',indent:false})
 const base=p.dirname(ff)
 const names=['ffmpeg.exe','ffprobe.exe']
 if(names.every(n=>spawnSync(p.join(base,n),['-version'],{timeout:5000,windowsHide:true}).status===0))return
 console.warn('Bundled FFmpeg probe failed. Using system FFmpeg and FFprobe.')
 const dir=p.join(temp,'bin')
 fs.mkdirSync(dir)
 for(const name of fs.readdirSync(base)){
  if(/\.dll$|^remotion\.exe$/i.test(name))fs.copyFileSync(p.join(base,name),p.join(dir,name))
 }
 for(const name of names){
  const path=execFileSync('where.exe',[name],{encoding:'utf8'}).trim().split(/\r?\n/)[0]
  const target=p.join(dir,name)
  fs.copyFileSync(path,target)
  execFileSync(target,['-version'],{timeout:5000,stdio:'ignore'})
 }
 return dir
}
async function timed(label,ms,work){
 let timer
 const start=Date.now()
 console.log('Starting',label)
 try{return await Promise.race([work(),new Promise((_,reject)=>{
  timer=setTimeout(()=>reject(Error(label+' timed out after '+ms+'ms')),ms)
 })])}finally{clearTimeout(timer);console.log(label,Date.now()-start,'ms')}
}
// Remotion 4.0.538 uses filter_script options removed by FFmpeg 9.
// Restrict the adapter to our temporary directory, never modify installed dependencies.
function adaptFilters(modules,dir){
 if(!dir)return
 const version=execFileSync(p.join(dir,'ffmpeg.exe'),['-version'],{encoding:'utf8'})
 const modern=/^ffmpeg version (?:n)?(?:9|[1-9]\d+)\./.test(version)
 const api=require(p.join(modules,'@remotion/renderer/dist/call-ffmpeg.js'))
 const original=api.callFf
 const flags=modern?{'-filter_script:a':'-/filter:a','-filter_complex_script':'-/filter_complex','-filter_script:v':'-/filter:v'}:{}
 const encoders=execFileSync(p.join(dir,'ffmpeg.exe'),['-hide_banner','-encoders'],{encoding:'utf8'})
 if(!encoders.includes('libfdk_aac'))flags.libfdk_aac='aac'
 api.callFf=opts=>opts.binariesDirectory===dir&&opts.bin==='ffmpeg'
  ?original({...opts,args:opts.args.map(arg=>Object.hasOwn(flags,arg)?flags[arg]:arg)})
  :original(opts)
 return ()=>{api.callFf=original}
}
module.exports=async(plan,c,dir,entry)=>{
 if(!entry&&plan.compositions.some(x=>x.shots.some(s=>s.layout==='custom')))throw Error('provide reviewed JSX entry')
 const {bundle}=require(p.join(c.modules,'@remotion/bundler'))
 const {selectComposition,renderMedia,openBrowser,makeCancelSignal}=require(p.join(c.modules,'@remotion/renderer'))
 const temp=fs.mkdtempSync(p.join(dir,'fmd-')),pub=p.join(temp,'public')
 const env={TMP:process.env.TMP,TEMP:process.env.TEMP}
 process.env.TMP=process.env.TEMP=temp; let browser,restoreFilters
 try{
  fs.mkdirSync(pub)
  const binariesDirectory=binaries(require(p.join(c.modules,'@remotion/renderer')),temp)
  restoreFilters=adaptFilters(c.modules,binariesDirectory)
  const assets=Object.fromEntries(plan.assets.map(a=>{
   const file=a.id+p.extname(a.path)
   fs.copyFileSync(p.resolve(dir,a.path),p.join(pub,file))
   return [a.id,file]
  }))
  fs.writeFileSync(p.join(temp,'plan.json'),JSON.stringify({...plan,assets,useBrowserVideo:Boolean(binariesDirectory)}))
  const entryPoint=entry||p.join(__dirname,'scene.jsx')
  const serveUrl=await timed("bundle",120000,()=>bundle({entryPoint,rootDir:p.dirname(entryPoint),publicDir:pub,outDir:p.join(temp,'bundle'),enableCaching:false,
   webpackOverride:w=>({...w,resolve:{...w.resolve,modules:[c.modules,...(w.resolve.modules||['node_modules'])],alias:{...w.resolve.alias,'fmd-plan':p.join(temp,'plan.json')}}})}))
  const browserExecutable=c.browser
  await memoryPolicy.wait('浏览器')
  browser=await timed('browser',60000,()=>openBrowser('chrome',{browserExecutable}))
  const opts={binariesDirectory,serveUrl,browserExecutable,puppeteerInstance:browser}
  for(const x of plan.compositions){
   await memoryPolicy.wait('合成 '+x.id)
   const composition=await timed('select '+x.id,60000,()=>selectComposition({...opts,id:x.id}))
   if(composition.durationInFrames!==x.frames||['fps','width','height'].some(k=>composition[k]!==plan.render[k]))throw Error('composition spec mismatch')
   console.log('Rendering',x.id)
   await memoryPolicy.wait('渲染 '+x.id)
   const {cancel,cancelSignal}=makeCancelSignal()
   const staged=p.join(temp,x.output)
   let timer,last=-1,logged=0
   const onProgress=({renderedFrames:r,encodedFrames:e})=>{
    if(r+e<=last)return
    last=r+e
    clearTimeout(timer)
    timer=setTimeout(()=>{console.error('Stalled',x.id,r,e);cancel()},150000)
    if(r===1||e===x.frames||Date.now()-logged>5000){
     console.log(x.id,'rendered',r,'encoded',e,'total',x.frames)
     logged=Date.now()
    }
   }
   onProgress({renderedFrames:0,encodedFrames:0})
   try{await renderMedia({cancelSignal,...opts,composition,outputLocation:staged,overwrite:true,...memoryPolicy.renderOptions,onProgress,
    ...(x.alpha?{codec:'prores',proResProfile:'4444',imageFormat:'png',pixelFormat:'yuva444p10le',audioCodec:'pcm-16'}:{codec:'h264',imageFormat:'png',colorSpace:'bt709',pixelFormat:'yuv420p',crf:17,audioCodec:'aac'})})
    fs.copyFileSync(staged,p.join(dir,x.output),fs.constants.COPYFILE_EXCL)
    fs.unlinkSync(staged)
   }finally{clearTimeout(timer)}
  }
 }catch(err){
  console.error('Render failed:',err.message)
  throw err
 }finally{
  restoreFilters?.()
  for(const [key,value] of Object.entries(env)){
   if(value===undefined)delete process.env[key]
   else process.env[key]=value
  }
  if(browser){
   try{
    if(process.platform==='win32'&&browser.connection?.send){
     await timed('chrome shutdown',4000,()=>browser.connection.send('Browser.close')).catch(()=>{})
    }
    await timed('close',8000,()=>browser.close({silent:true}))
   }catch(e){console.warn(e.message);browser.disconnect?.()}
  }
  if(p.dirname(temp)===p.resolve(dir)&&p.basename(temp).startsWith('fmd-')){
   try{fs.rmSync(temp,{recursive:true,force:true,maxRetries:4,retryDelay:250})}
   catch(e){console.warn('Temporary directory cleanup failed:',e.message)}
  }
 }
}
