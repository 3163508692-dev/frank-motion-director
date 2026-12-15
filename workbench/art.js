function plate(canvas,index){
 const w=canvas.width=984,h=canvas.height=800,g=canvas.getContext('2d')
 let seed=383
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const {sin,cos,PI,sqrt,abs,pow}=Math
 const rect=(c,x=0,y=0,a=w,b=h)=>{g.fillStyle=c;g.fillRect(x,y,a,b)}
 if(index===0){
  rect('#04161b')
  const glow=g.createRadialGradient(487,388,0,487,388,570)
  glow.addColorStop(0,'#21605b');glow.addColorStop(1,'#020e15');rect(glow)
  g.globalCompositeOperation='lighter'
  for(let j=0;j<200;j++){
   let u=j/200,phase=PI*2*u
   for(let k=0;k<450;k++){
    let t=k/450,l=t*PI*2
    let r=300+82*sin(3*l+phase)+34*cos(5*l-phase)+40*sin(phase)
    let x=485+1.08*r*cos(l)+57*sin(2*l+phase),y=398+.74*r*sin(l)-110*sin(l*2+phase*.4)+40*cos(phase)
    const size=rnd()**5*2+.5
    rect(j%19===0?'#ff873a90':j%5===0?'#b6fff36a':'#63dbd533',x,y,size,size)
   }
  }
  for(let k=0;k<2400;k++){
   let a=rnd()*6.28,r=rnd()**2*125,s=rnd()*2.8
   rect('#ff9e4788',485+r*cos(a),400+r*sin(a)*.68,s,s)
  }
  const core=g.createRadialGradient(485,400,0,485,400,100)
  core.addColorStop(0,'#ffc470');core.addColorStop(.17,'#f96518');core.addColorStop(1,'#ff570000');rect(core)
 }else if(index===1){
  rect('#f1ede3')
  g.fillStyle='#161619';g.font='1000 434px Arial Black, Arial';g.textBaseline='alphabetic'
  g.save();g.translate(35,0);g.scale(911/g.measureText('FL').width,1);g.fillText('FL',0,382);g.restore()
  g.save();g.translate(36,0);g.scale(914/g.measureText('OW').width,1);g.fillText('OW',0,717);g.restore()
  g.translate(492,400);g.rotate(-.24);rect('#ff5029',-610,-54,1220,108)
  g.fillStyle='#141416';g.font='bold 43px Microsoft YaHei';g.textAlign='center';g.fillText('输 入     →     分 流     →     汇 合',0,15)
  g.resetTransform();g.textAlign='left';g.font='bold 21px Consolas';g.fillText('Motion   /   Flow',40,43);g.fillText('01 — 03',837,765)
 }else{
  const frame=g.createImageData(w,h)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const u=(x-492)/380,v=(y-400)/380
   let i=(x+y*w)*4,a=Math.atan2(v,u),r=sqrt(u*u+v*v)
   let d=r-.78-.13*sin(2*a+.6)-.062*cos(3*a)
   let light=pow(.5+.5*cos(5*a+1.5),3)
   let q=d/.255,inside=abs(q)<1
   let edge=inside?Math.asin(q):0
   let f=6*edge+4*a+1.15*sin(4*a+edge)+2.3*sin(2*a-1)
   let shine=inside?pow(.5+.5*cos(f),10)*.95+pow(abs(q),11)*.95+pow(.5+.5*sin(f*.48),5)*.31:0
   const halo=Math.exp(-abs(d)*3.9)*light
   for(let c=0;c<3;c++){
    let base=[17,14,43][c]+halo*[78,53,173][c]+(u-v)*[5,5,13][c]
    let spectral=inside?(65+61*cos(f*.55+c*1.6+sin(a)*3))*(.58+light):0
    frame.data[i+c]=base+shine*[210,213,236][c]+spectral
   }
   frame.data[i+3]=255
  }
  g.putImageData(frame,0,0)
  g.translate(492,400);g.rotate(-.38)
  for(let k=0;k<25;k++)rect('#ff76440d',-610,-k,1220,2*k)
  rect('#ff7849',-610,-3,1220,6);rect('white',-610,0,1220,1)
  for(let x of [-330,330]){rect('#ffffff',x,-24,2,48);rect('#ffffff',x-9,-9,18,18)}
 }
 g.resetTransform();g.globalCompositeOperation='source-over'
 const im=g.getImageData(0,0,w,h)
 for(let i=0;i<im.data.length;i+=4){const n=(rnd()-.5)*7;for(let j=0;j<3;j++)im.data[i+j]+=n}
 g.putImageData(im,0,0)
}
