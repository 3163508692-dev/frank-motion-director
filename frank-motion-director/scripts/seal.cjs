function canonical(v){
 if(Array.isArray(v))return '['+v.map(canonical).join(',')+']'
 if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}'
 return JSON.stringify(v)
}
function digest(plan){
 const {seal,...data}=plan
 return require('node:crypto').createHash('sha256').update(canonical(data)).digest('hex')
}
module.exports={digest}
