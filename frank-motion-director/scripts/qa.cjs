const fs=require('node:fs'),p=require('node:path'),crypto=require('node:crypto')
const {execFileSync:run}=require('node:child_process')
const scan=require('./scan.cjs'),muted=require('./mute.cjs')
const probe=file=>JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',file],{timeout:30000,windowsHide:true})).streams

function publish(path,data){
 const tmp=path+'.'+crypto.randomUUID()+'.tmp'
 try{
  fs.writeFileSync(tmp,JSON.stringify(data,null,2)+'\n',{flag:'wx'})
  fs.renameSync(tmp,path)
 }finally{fs.rmSync(tmp,{force:true})}
}
function fingerprint(file){
 const hash=crypto.createHash('sha256'),buf=Buffer.allocUnsafe(1024*1024)
 const fd=fs.openSync(file,'r')
 try{
  let n
  while((n=fs.readSync(fd,buf,0,buf.length,null)))hash.update(buf.subarray(0,n))
  return hash.digest('hex')
 }finally{fs.closeSync(fd)}
}
function inspect(plan,x,dir,file,result){
 const {fps,width,height}=plan.render
 const streams=probe(file),test=(ok,msg)=>{if(!ok)result.errors.push(msg)}
 const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
 if(!v)throw Error('video missing')
 const [num,den]=v.avg_frame_rate.split('/').map(Number)
 Object.assign(result,{frames:v.nb_frames,format:v.pix_fmt,audio:a?.codec_name})
 test(v.width===width&&v.height===height&&den>0&&num===fps*den&&+v.nb_frames===x.frames&&Math.abs(+v.duration-x.frames/fps)<.5/fps,'geometry/time')
 test(x.alpha?v.codec_name==='prores'&&v.profile==='4444'&&v.pix_fmt.startsWith('yuva444'):v.codec_name==='h264'&&v.pix_fmt==='yuv420p','codec')
 test(streams.filter(s=>s.codec_type==='video').length===1,'extra video track')
 test(!streams.some(s=>s.codec_type==='subtitle'),'subtitle stream')
 test(streams.filter(s=>s.codec_type==='audio').length<=1,'extra audio track')
 const video=scan({file,kind:x.alpha?'alpha':'video'})
 test(video.frames===x.frames,'decoded frame count')
 if(x.alpha){
  result.mixedFrames=video.mixedFrames
  test(video.mixedFrames>0,'no real transparency')
 }else{
  result.darkFrames=video.darkFrames
  test(video.darkFrames<x.frames,'black video')
 }
 const windows=x.sfx.map(s=>[s.frame/fps,s.frame/fps+.25])
 const sources=new Map(plan.assets.filter(m=>m.kind==='recording').map(m=>[m.id,p.resolve(dir,m.path)]))
 const audioTracks=new Map()
 function hasAudio(path){
  if(!audioTracks.has(path))audioTracks.set(path,probe(path).some(t=>t.codec_type==='audio'))
  return audioTracks.get(path)
 }
 let original=false
 result.recordings=[]
 for(const s of x.shots){
  const path=sources.get(s.media)
  if(!path||muted(s)||!hasAudio(path))continue
  original=true
  const start=(s.sourceStartFrame||0)/fps,length=(s.end-s.start)/fps
  const src=scan({file:path,kind:'audio',start,length})
  result.recordings.push({start:s.start,sourcePeak:src.peak,index:windows.length})
  windows.push([s.start/fps,s.end/fps])
 }
 for(const id of x.direction?.assetIds||[]){
  if(!x.shots.some(s=>s.media===id)&&sources.has(id)&&hasAudio(sources.get(id)))original=true
 }
 if(!original&&!x.sfx.length)test(!a,'unplanned audio track')
 else test(a&&a.codec_name===(x.alpha?'pcm_s16le':'aac')&&+a.sample_rate===48000&&a.channels===2,'audio spec')
 if(a){
  const mix=scan({file,kind:'audio',windows})
  result.peak=mix.peak
  result.audioSeconds=mix.seconds
  test(mix.peak<1,'audio clipping')
  result.cues=mix.peaks.slice(0,x.sfx.length)
  test(result.cues.every(n=>n>.0001),'silent cue window')
  for(const rec of result.recordings){
   rec.outputPeak=mix.peaks[rec.index]
   const end=windows[rec.index][1]
   delete rec.index
   if(rec.sourcePeak>.0001){
    test(rec.outputPeak>.0001,'silent recording at frame '+rec.start)
    test(mix.seconds+.05>=end,'short audio at frame '+rec.start)
   }
  }
 }
}
module.exports=(plan,dir)=>{
 const failures=[],planDigest=require('./seal.cjs').digest(plan)
 for(const x of plan.compositions){
  const file=p.join(dir,x.output),report=file+'.qa.json'
  const result={id:x.id,revision:plan.revision,planDigest,checkedAt:new Date().toISOString(),
   visual:'pending',audioReview:'pending',technical:'pending',errors:[]}
  try{
   if(fs.existsSync(report)){
    const archive=p.join(dir,'.qa-history')
    fs.mkdirSync(archive,{recursive:true})
    fs.copyFileSync(report,p.join(archive,crypto.randomUUID()+'.json'),fs.constants.COPYFILE_EXCL)
   }
   publish(report,result)
   result.videoSha256=fingerprint(file)
   inspect(plan,x,dir,file,result)
  }catch(e){result.errors.push(e.message.slice(0,2000))}
  result.technical=result.errors.length?'fail':'pass'
  try{publish(report,result)}catch(e){result.errors.push('report write: '+e.message);result.technical='fail'}
  console.log(x.id,result.technical,result.errors)
  if(result.errors.length)failures.push(x.id+': '+result.errors.join(', '))
 }
 if(failures.length)throw Error(failures.join('\n'))
}
