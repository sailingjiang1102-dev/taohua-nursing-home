import {randomBytes, scrypt, timingSafeEqual, createHash} from 'node:crypto'
import {promisify} from 'node:util'

const derive = promisify(scrypt)
const options = {N:32768, r:8, p:3, maxmem:64*1024*1024}
export const sessionKey = token => createHash('sha256').update(token).digest('hex')
function requireThat(ok,message,code=400){
 if(!ok)throw Object.assign(new Error(message),{code})
}

// A nickname check does not reserve the group. SQLite decides the first successful claim.
export function createAccess(db,space){
 const challenges=new Map(),limits=new Map()
 let active=0
 const find=id=>db.first('SELECT salt,digest FROM courtyard_access WHERE space=? AND uid=?',space,id)
 function limit(key,max,windowMs){
  const now=Date.now()
  let slot=limits.get(key)
  if(!slot||slot.until<=now){
   if(limits.size>=4000){
    for(const [k,v] of limits)if(v.until<=now)limits.delete(k)
    requireThat(limits.size<4000,'请求繁忙，请稍后再试',429)
   }
   slot={count:0,until:now+windowMs}
   limits.set(key,slot)
  }
  requireThat(++slot.count<=max,'操作次数较多，请稍后再试',429)
 }
 return async function access(endpoint,a,id,ip){
  if(endpoint==='/api/check'){
   limit('check:'+ip,45,60000)
   requireThat(id,'这个昵称不在白名单内，请核对后再试',403)
   for(const [key,t] of challenges)if(t.until<Date.now())challenges.delete(key)
   requireThat(challenges.size<1500,'请求繁忙，请稍后再试',429)
   const needsSetup=!find(id)
   const challenge=randomBytes(24).toString('hex')
   challenges.set(challenge,{id,needsSetup,until:Date.now()+300000})
   return {needsSetup,challenge}
  }
  limit('login:'+ip,45,60000)
  const ticket=challenges.get(a.challenge)
  requireThat(id&&ticket?.id===id&&ticket.until>Date.now(),'请重新验证昵称',410)
  const old=find(id)
  requireThat(ticket.needsSetup===!old,'该组的入住码状态已变更，请重新验证昵称',409)
  const code=a.code
  requireThat(typeof code==='string','入住码格式无效')
  if(!old)requireThat(a.confirm===code,'两次输入的入住码不一致')
  requireThat(active<3,'验证人数较多，请稍后再试',429)
  const budget='group:'+id
  limit(budget,8,300000)
  const salt=old?.salt||randomBytes(16).toString('hex')
  active++
  let digest
  try{digest=await derive(code,Buffer.from(salt,'hex'),32,options)}
  finally{active--}
  if(!old){
   const created=db.run('INSERT OR IGNORE INTO courtyard_access(space,uid,salt,digest) VALUES(?,?,?,?)',space,id,salt,digest.toString('hex'))
   requireThat(created===1,'该组已有人设置入住码，请重新验证昵称',409)
  }else{
   requireThat(timingSafeEqual(digest,Buffer.from(old.digest,'hex')),'入住码不正确，请重新输入',403)
  }
  challenges.delete(a.challenge)
  limits.delete(budget)
 }
}
