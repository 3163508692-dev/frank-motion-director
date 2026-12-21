// Keep the QA API synchronous. Only small aggregates cross the worker boundary.
const {spawn,execFileSync}=require('node:child_process')
const {createInterface}=require('node:readline')
module.exports=job=>JSON.parse(execFileSync(process.execPath,[__filename],{
 input:JSON.stringify(job),encoding:'utf8',windowsHide:true,maxBuffer:16*1024*1024
}))
async function scan({file,kind,windows=[],start=0,length}){
 const audio=kind==='audio',alpha=kind==='alpha'
 await require('./low-memory.cjs').wait('验收解码')
 const args=['-nostdin','-v','error','-xerror','-threads','1','-filter_threads','1']
 if(start)args.push('-ss',String(start))
 args.push('-i',file)
 if(length)args.push('-t',String(length))
 if(audio)args.push('-map','0:a:0','-ac','2','-ar','48000','-f','f32le','-')
 else args.push('-map','0:v:0','-vf',(alpha?'alphaextract,format=gray':'scale=128:72')+',signalstats,metadata=print:file=-','-f','null','-')
 const child=spawn('ffmpeg',args,{windowsHide:true,stdio:['ignore','pipe','pipe']})
 let err=''
 child.stderr.on('data',b=>{err=(err+b).slice(-2000)})
 const done=new Promise(resolve=>{
  child.on('error',e=>{err=e.message;resolve(-1)})
  child.on('close',resolve)
 })
 const out={}
 if(audio){
  const sorted=windows.map(([lo,hi],id)=>({id,lo:Math.floor(lo*48000),hi:Math.ceil(hi*48000)})).sort((a,b)=>a.lo-b.lo)
  const active=new Set(),peaks=windows.map(()=>0)
  let pos=0,n=0,carry=Buffer.alloc(0),peak=0
  for await(const part of child.stdout){
   const buf=carry.length?Buffer.concat([carry,part]):part
   let i=0
   for(;i+8<=buf.length;i+=8,n++){
    while(pos<sorted.length&&sorted[pos].lo<=n)active.add(sorted[pos++])
    const level=Math.max(Math.abs(buf.readFloatLE(i)),Math.abs(buf.readFloatLE(i+4)))
    peak=Math.max(peak,level)
    for(const window of active){
     if(n>=window.hi)active.delete(window)
     else peaks[window.id]=Math.max(peaks[window.id],level)
    }
   }
   carry=buf.subarray(i)
  }
  if(carry.length||!Number.isFinite(peak))throw Error('invalid PCM')
  Object.assign(out,{peak,peaks,seconds:n/48000})
 }else{
  let lo,frames=0,mixedFrames=0,darkFrames=0
  for await(const line of createInterface({input:child.stdout,crlfDelay:Infinity})){
   const m=line.match(/^lavfi.signalstats.Y(MIN|MAX)=(\d+)/)
   if(!m)continue
   if(m[1]==='MIN')lo=Number(m[2])
   else{
    frames++
    if(lo<40&&+m[2]>80)mixedFrames++
    if(+m[2]<26)darkFrames++
   }
  }
  Object.assign(out,{frames,mixedFrames,darkFrames})
 }
 if(await done!==0)throw Error(err||'ffmpeg failed')
 return out
}
if(require.main===module){
 const job=JSON.parse(require('node:fs').readFileSync(0,'utf8'))
 scan(job).then(out=>console.log(JSON.stringify(out))).catch(e=>{console.error(e.message);process.exitCode=1})
}
