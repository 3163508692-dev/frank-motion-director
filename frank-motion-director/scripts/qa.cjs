const {execFileSync:run}=require('node:child_process'),p=require('node:path')
const {write}=require('./catalog.cjs')
module.exports=(plan,dir)=>{
 const {fps,width,height}=plan.render
 for(const x of plan.compositions){
  const file=p.join(dir,x.output)
  const streams=JSON.parse(run('ffprobe',['-v','error','-show_streams','-of','json',file])).streams
  const v=streams.find(s=>s.codec_type==='video'),a=streams.find(s=>s.codec_type==='audio')
  const errors=[],test=(ok,msg)=>{if(!ok)errors.push(msg)}
  const [num,den]=v.avg_frame_rate.split('/').map(Number)
  test(v.width===width&&v.height===height&&num===fps*den&&+v.nb_frames===x.frames&&Math.abs(+v.duration-x.frames/fps)<.5/fps,'geometry/time')
  test(x.alpha?v.codec_name==='prores'&&v.profile==='4444'&&v.pix_fmt.startsWith('yuva444'):v.codec_name==='h264'&&v.pix_fmt==='yuv420p','codec')
  const ff=(...args)=>run('ffmpeg',['-nostdin','-v','error','-xerror','-i',file,...args],{maxBuffer:64*1024*1024})
  ff('-map','0:v','-map','0:a?','-f','null','-')
  const result={id:x.id,revision:plan.revision,frames:v.nb_frames,format:v.pix_fmt,audio:a?.codec_name,errors,visual:'pending'}
  if(x.alpha&&v.pix_fmt.startsWith('yuva')){
   const data=ff('-vf','alphaextract,format=gray,signalstats,metadata=print:file=-','-an','-f','null','-').toString()
   const vals=k=>Array.from(data.matchAll(new RegExp('lavfi.signalstats.Y'+k+'=(\\d+)','g')),m=>+m[1])
   const lo=vals('MIN'),hi=vals('MAX')
   result.mixedFrames=lo.filter((m,i)=>m<40&&hi[i]>80).length
   test(lo.length===x.frames&&result.mixedFrames>0,'no real transparency')
  }else if(!x.alpha){
   const data=ff('-vf','scale=128:72,signalstats,metadata=print:file=-','-an','-f','null','-').toString()
   result.darkFrames=Array.from(data.matchAll(/lavfi.signalstats.YMAX=(\d+)/g)).filter(m=>+m[1]<26).length
   test(result.darkFrames<x.frames,'black video')
  }
  test(!streams.some(s=>s.codec_type==='subtitle'),'subtitle stream')
  test(streams.filter(s=>s.codec_type==='audio').length<=1,'extra audio track')
  const ids=new Set([...x.shots.filter(s=>!s.muteApproval).map(s=>s.media),...(x.direction?.assetIds||[]).filter(id=>!x.shots.some(s=>s.media===id))])
  const original=plan.assets.filter(m=>m.kind==='recording'&&ids.has(m.id)).some(m=>
   run('ffprobe',['-v','error','-select_streams','a','-show_entries','stream=index','-of','csv=p=0',p.resolve(dir,m.path)]).toString().trim())
  result.audioReview='pending'
  if(!original&&!x.sfx.length)test(!a,'unplanned audio track')
  if(original||x.sfx.length){
   test(a&&a.codec_name===(x.alpha?'pcm_s16le':'aac')&&+a.sample_rate===48000&&a.channels===2,'audio spec')
   if(a&&x.sfx.length){
    const buf=ff('-vn','-ac','1','-ar','48000','-f','f32le','-')
    const samples=new Float32Array(buf.buffer,buf.byteOffset,buf.length/4)
    function peak(start,end){let n=0;for(let i=start;i<Math.min(end,samples.length);i++)n=Math.max(n,Math.abs(samples[i]));return n}
    result.peak=peak(0,samples.length)
    test(result.peak<1,'audio clipping')
    result.cues=x.sfx.map(s=>{const i=Math.floor(48000*s.frame/fps);return peak(i,i+12000)})
    test(result.cues.every(n=>n>.0001),'silent cue window')
   }
  }
  result.technical=errors.length?'fail':'pass'
  write(file+'.qa.json',result);console.log(result)
  if(errors.length)throw Error(errors.join(', '))
 }
}
