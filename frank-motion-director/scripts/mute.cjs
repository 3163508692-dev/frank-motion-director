module.exports=shot=>{
 const value=shot.muteApproval?.trim()||''
 return /^approved:\s*\S.+$/i.test(value)&&!/(pending|denied|rejected|unconfirmed|not approved|未确认|待确认|未同意|不同意|未授权|拒绝|待定)/i.test(value)
}
