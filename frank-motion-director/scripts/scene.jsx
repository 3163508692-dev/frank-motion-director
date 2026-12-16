import muted from './mute.cjs'
import React from 'react'
import {AbsoluteFill,Composition,Audio,Img,Html5Video,OffthreadVideo,Sequence,registerRoot,staticFile,useCurrentFrame} from 'remotion'
import plan from 'fmd-plan'
const {art,assets,render}=plan
const [bg,ink,accent]=art.palette
const Recording=plan.useBrowserVideo?Html5Video:OffthreadVideo
function Shot({s}){
 const f=useCurrentFrame(),len=s.end-s.start
 const t=1-Math.pow(1-Math.min(1,f/Math.min(18,len*.42)),4)
 const media=s.media?staticFile(assets[s.media]):null
 const style={width:'100%',height:'100%',objectFit:'cover',transform:'scale('+(1+.055*f/len)+')'}
 return <AbsoluteFill style={{alignItems:'center',justifyContent:'center',fontFamily:art.font,color:ink}}>
  {s.layout==='recording'&&<AbsoluteFill><Recording trimBefore={s.sourceStartFrame} trimAfter={s.sourceEndFrame} muted={muted(s)} src={media} style={style}/><AbsoluteFill style={{background:'linear-gradient(transparent,rgba(0,0,0,.58),transparent)'}}/></AbsoluteFill>}
  <div style={{textAlign:'center',width:'90%',opacity:t,transform:'translateY('+((1-t)*render.height*.085)+'px)',marginTop:0}}>
   {s.layout==='image'&&<Img src={media} style={{width:'32%',maxHeight:render.height*.15,objectFit:'contain'}}/>}
   <div style={{overflow:'hidden',fontSize:render.width*Math.min(.088,.85/Array.from(s.title).length),lineHeight:1.35,fontWeight:800,letterSpacing:'-.025em'}}>
    <div style={{transform:'translateY('+((1-t)*100)+'%)'}}>{s.title}</div>
   </div>
   <div style={{height:Math.max(2,render.height*.006),width:(t*9)+'%',background:accent,margin:'1.6% auto'}}/>
   <div style={{fontSize:render.width*.026,opacity:t*t,letterSpacing:'.08em'}}>{s.subtitle}</div>
  </div>
 </AbsoluteFill>
}
function Scene({x}){
 return <AbsoluteFill style={{backgroundColor:x.alpha?'transparent':bg}}>
  {x.shots.map(s=><Sequence key={s.start} from={s.start} durationInFrames={s.end-s.start}><Shot s={s}/></Sequence>)}
  {x.sfx.map((a,i)=><Sequence key={i} from={a.frame}><Audio src={staticFile(assets[a.asset])} volume={a.gain}/></Sequence>)}
 </AbsoluteFill>
}
registerRoot(()=> <>{plan.compositions.map(x=><Composition key={x.id} {...render} id={x.id} durationInFrames={x.frames} component={Scene} defaultProps={{x}}/>)}</>)
