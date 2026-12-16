const fs=require('node:fs'),p=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict'),test=require('node:test')
const root=p.resolve(process.argv[2]||p.join(__dirname,'../frank-motion-director')),dir=fs.mkdtempSync(p.resolve('review-'))
const {validate,route,digest}=require(p.join(root,'scripts/director.cjs'))
const qa=require(p.join(root,'scripts/qa.cjs'))
const plan=()=>structuredClone(require(p.join(root,'assets/production-plan.json')))
const file=p.join(dir,'Signal.mp4')
const exec=(...args)=>cp.execFileSync('ffmpeg',['-v','error','-nostdin',...args])
function video(out,track){
 exec('-f','lavfi','-i','color=white:size=64x64:rate=30',...(track?['-f','lavfi','-i',track,'-ac','2','-ar','48000','-c:a','aac']:[]),'-t','2','-c:v','libx264','-pix_fmt','yuv420p',out)
}
function recording(){
 let q=plan();q.render.width=q.render.height=64
 q.assets=[{id:'rec',kind:'recording',path:'source.mp4',source:'test',evidence:'fixture',license:'test',allowed:['internal']}]
 Object.assign(q.compositions[0].shots[0],{layout:'recording',media:'rec'})
 return q
}
test('example and sealed edit',()=>{let q=plan();validate(q);q.seal=digest(q);q.revision++;assert.throws(()=>validate(q),/changed after sealing/)})
test('timeline gap rejected',()=>{let q=plan();q.compositions[0].shots[0].start=1;assert.throws(()=>validate(q),/timeline/)})
test('explicit quick',()=>assert.equal(route('快速模式，制作产品开场'),'quick'))
test('direction without batch',()=>{let q=plan();q.compositions[0].direction={assetIds:['missing'],sourceTime:'10-12s'};assert.throws(()=>validate(q,true,dir))})
video(p.join(dir,'source.mp4'),'sine=frequency=440:sample_rate=48000')
test('pending is not consent to mute',()=>{

 let q=recording();q.compositions[0].shots[0].muteApproval='pending';assert.throws(()=>validate(q,true,dir))
})
test('silent replacement must not pass as original audio',()=>{
 let q=recording(); video(file,'anullsrc=r=48000:cl=stereo');validate(q,true,dir)
 try{qa(q,dir)}catch{}
 assert.equal(JSON.parse(fs.readFileSync(file+'.qa.json')).technical,'fail')
})
test('failed probe invalidates previous pass',()=>{
 let q=plan();q.render.width=q.render.height=64
 q.compositions[0].output='probe.mp4';const file=p.join(dir,'probe.mp4');video(file);qa(q,dir)
 fs.writeFileSync(file,'invalid');assert.throws(()=>qa(q,dir))
 assert.equal(JSON.parse(fs.readFileSync(file+'.qa.json')).technical,'fail')
})
test('Lemo without design should be reported without crashing',()=>{
 const c={catalog:dir,cache:p.join(dir,'cache.json')}
 for(const k of ['visual-case','component','sfx'])fs.writeFileSync(p.join(dir,k+'-index.json'),JSON.stringify(k==='visual-case'?[{id:'demo',skill:'Lemo',name:'Demo'}]:[]))
 require(p.join(root,'scripts/catalog.cjs')).index(c)
})
test.after(()=>console.log('Fixtures:',dir))

test('350 seconds SFX analysis stays within buffer limits',()=>{
 const out=p.join(dir,'long.mp4')
 exec('-f','lavfi','-i','color=white:size=64x64:rate=2','-f','lavfi','-i','sine=sample_rate=48000','-ac','2','-t','350','-c:v','libx264','-c:a','aac',out)
 const q=plan();q.render={width:64,height:64,fps:2}
 const x=q.compositions[0];x.output='long.mp4';x.frames=x.shots[0].end=700
 x.sfx=[{asset:'tone',frame:0,gain:1,action:'test'}]
 q.assets=[{id:'tone',kind:'sound',source:'test',license:'test',allowed:['internal'],path:'tone.wav',evidence:'fixture'}]
 exec('-i',out,'-vn',p.join(dir,'tone.wav'))
 qa(q,dir)
})

test('approved mute and negative forms',()=>{
 const q=recording(),s=q.compositions[0].shots[0]
 for(const note of ['待确认','未同意','approved: pending','approved: 未授权']){
  s.muteApproval=note;assert.throws(()=>validate(q,true,dir),/muteApproval/)
 }
 s.muteApproval='approved: test fixture 1';validate(q,true,dir)
})
test('source trim boundaries and missing end',()=>{
 const q=recording(),s=q.compositions[0].shots[0]
 s.sourceStartFrame=0;assert.throws(()=>validate(q,true,dir),/trim/)
 s.sourceEndFrame=60;validate(q,true,dir)
 s.sourceStartFrame=1;s.sourceEndFrame=61;assert.throws(()=>validate(q,true,dir),/outside source/)
})
test('bad first composition still checks later output',()=>{
 const q=plan();q.render.width=q.render.height=64
 const x=q.compositions[0];x.output='missing.mp4'
 q.compositions.push({...x,id:'Good',output:'good.mp4'})
 video(p.join(dir,'good.mp4'))
 assert.throws(()=>qa(q,dir),/Signal/)
 for(const [name,state] of [['missing','fail'],['good','pass']]){
  const r=JSON.parse(fs.readFileSync(p.join(dir,name+'.mp4.qa.json')))
  assert.equal(r.technical,state);assert.equal(r.planDigest,digest(q))
 }
})
test('strict seal and explicit mode',()=>{
 const q=plan(),path=p.join(dir,'lock.json'),cli=p.join(root,'scripts/director.cjs')
 const check=()=>cp.spawnSync(process.execPath,[cli,'validate',path,'--expect',digest(q),'--require-seal']).status
 fs.writeFileSync(path,JSON.stringify(q));assert.notEqual(check(),0)
 q.seal=digest(q);fs.writeFileSync(path,JSON.stringify(q));assert.equal(check(),0)
 assert.equal(route('开场实验','premium'),'premium')
})
test('silent source track does not trigger a false positive',()=>{
 const q=recording();q.assets[0].path='silent-src.mp4';q.compositions[0].output='silent-copy.mp4'
 const source=p.join(dir,'silent-src.mp4')
 video(source,'anullsrc=r=48000:cl=stereo')
 fs.copyFileSync(source,p.join(dir,'silent-copy.mp4'));qa(q,dir)
})
test('SFX anti-phase stereo channels do not cancel during QA',()=>{
 const q=plan();q.render.width=q.render.height=64
 const x=q.compositions[0];x.output='stereo.mp4';x.sfx=[{frame:0,asset:'tone',action:'fixture',gain:1}]
 video(p.join(dir,x.output),'aevalsrc=0.1*sin(440*2*PI*t)|-0.1*sin(440*2*PI*t):s=48000')
 qa(q,dir)
})
