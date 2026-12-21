const policy=require('../frank-motion-director/scripts/low-memory.cjs')
const assert=require('node:assert/strict')
const {fork}=require('node:child_process')
const {setTimeout:sleep}=require('node:timers/promises')
async function test(){
 if(process.argv[2]==='child'){
  process.send('starting')
  await policy.run('子任务',async()=>process.send('entered'))
  return
 }
 let waits=0
 await policy.wait('模拟低内存',()=>waits===0?3071*2**20:3072*2**20,async ms=>{assert.equal(ms,5000);waits++})
 assert.equal(waits,1)
 assert.deepEqual(policy.renderOptions,{concurrency:1,disallowParallelEncoding:true})
 let done,entered=false
 await policy.run('主任务',async()=>{
  const c=fork(__filename,['child'],{windowsHide:true})
  done=new Promise(resolve=>c.once('exit',resolve))
  await new Promise(resolve=>c.on('message',x=>{if(x==='starting')resolve();else entered=true}))
  await sleep(600)
  assert(!entered)
 })
 assert.equal(await done,0)
 assert(entered)
 await assert.rejects(policy.run('异常',async()=>{throw Error('test')}),/test/)
 await policy.run('恢复',async()=>{})
 console.log('threshold, exclusion across processes, resume and lock release OK')
}
test().catch(e=>{console.error(e);process.exitCode=1})
