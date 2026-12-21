const os=require('node:os'),net=require('node:net'),{setTimeout:sleep}=require('node:timers/promises')
const GiB=2**30,limit=3*GiB
const renderOptions=Object.freeze({concurrency:1,disallowParallelEncoding:true})
// One OS-owned endpoint across the installed skill and workbench. No stale lock file on crash.
const endpoint=process.platform==='win32'?'\\\\.\\pipe\\frank-motion-director-4-heavy':{host:'127.0.0.1',port:38469,exclusive:true}
function status(free=os.freemem()){
 return {mode:'low-memory',availableMiB:Math.floor(free/2**20),minimumMiB:3072,canStart:free>=limit,heavyJobs:1,designShortEdge:720,reviewShortEdge:1080,delivery:'preserve-plan',...renderOptions}
}
async function wait(label,read=os.freemem,pause=sleep){
 let count=0
 while(true){
  const state=status(read())
  if(state.canStart)return
  if(count++%6===0)console.error('[低内存] '+label+' 等待可用内存达到 3072 MiB，当前 '+state.availableMiB+' MiB。5 秒后复查。')
  await pause(5000)
 }
}
function acquire(){
 return new Promise((resolve,reject)=>{
  const s=net.createServer(c=>c.destroy())
  s.once('error',e=>e.code==='EADDRINUSE'?resolve(null):reject(e))
  s.listen(endpoint,()=>resolve(s))
 })
}
async function run(label,work){
 let n=0
 for(;;){
  const s=await acquire()
  if(s){
   try{await wait(label);return await work()}
   finally{await new Promise(resolve=>s.close(resolve))}
  }
  if(n++%15===0)console.error('[低内存] '+label+' 正在等待上一项制作任务释放资源。')
  await sleep(2000)
 }
}
module.exports={status,wait,run,renderOptions}
