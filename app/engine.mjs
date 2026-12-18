import {createAccess,sessionKey} from './access.mjs'
import {styles,land,quote,moveQuote,serviceCost,services,serviceNames,ornaments,effects,prices,decor,kinds} from './public/catalog.mjs'
import {poolSize,orderOf} from './public/copy.mjs'
const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase()
function ok(test,msg,code=400){if(!test)throw Object.assign(new Error(msg),{code})}
const index=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
export function rosterIndex(rows){
 ok(Array.isArray(rows)&&rows.length===30,'白名单必须恰好 30 组')
 const aliases=new Map(), groups=new Map()
 for(const r of rows){
  ok(/^[a-zA-Z][a-zA-Z0-9_-]{1,20}$/.test(r.id)&&!(r.id in {})&&!groups.has(r.id),'住户编号重复或不合法')
  ok(['男','女'].includes(r.gender)&&Array.isArray(r.aliases)&&r.aliases.length,'需要填写性别及昵称')
  groups.set(r.id,r)
  for(const a of r.aliases){
   const k=norm(a)
   ok(typeof a==='string'&&k&&k.length<=48&&!aliases.has(k),'昵称为空、过长或重复')
   aliases.set(k,r.id)
  }
 }
 return {aliases,groups}
}
function initial(id){
 return {id,coins:10000000,plot:0,name:'',choice:[0,0,0],owned:[[],[],[]],staff:Array(5).fill(-1),hired:[[],[],[],[],[]],items:[],logs:['收到入住金 1,000 万'],event:null,version:0,requests:[],checkin:{last:''}}
}
function log(p,msg){ p.logs=[msg,...p.logs].slice(0,16) }
function pay(p,cost){
 ok(Number.isSafeInteger(cost)&&cost>=0,'金额无效')
 ok(p.coins>=cost*10000,'金币不足，请换个搭配')
 p.coins-=cost*10000
}
// 入账与 pay 对称：退货、搬家退差价、签到共用。只接受非负整数，并保证总额不越界。
function credit(p,amount){
 ok(Number.isSafeInteger(amount)&&amount>=0,'金额无效')
 const total=p.coins+amount
 ok(Number.isSafeInteger(total),'金额超出范围')
 p.coins=total
}// 自然日按北京时间（UTC+8）计算，不依赖服务器本地时区
const dayKey=t=>new Date(t+28800000).toISOString().slice(0,10)
// 文案轮换：每户存「种子 + 各池指针」，排列由种子确定性重算，存档体积恒定；
// 另在园区层维护每个池最近发出的 RING 条索引，尽量让不同住户拿到不同文案。
const RING=30
function draw(w,p,key){
 const n=poolSize(key)
 ok(n>0,'文案尚未就绪')
 p.copy??={seed:crypto.getRandomValues(new Uint32Array(1))[0],ptr:{},at:{}}
 w.ring??={}
 const used=w.ring[key]||(w.ring[key]=[])
 const order=orderOf(key,p.copy.seed,n)
 const at=p.copy.ptr[key]||0
 // 同一住户走完一轮前不重复；跨住户尽量避开园区最近用过的条目
 let k=0
 while(k<n&&used.includes(order[(at+k)%n]))k++
 const idx=order[(at+k)%n]
 p.copy.ptr[key]=at+k+1
 p.copy.at[key]=idx
 used.push(idx)
 if(used.length>RING)used.shift()
 return idx
}
const NEEDS_PLOT=new Set(['hire','call','rename','place','move','checkin'])
// 园区服务定数：每个工种配 5 台机器人 + 5 名真人（5 工种 × 10 = 50 个实体）。
// 独享独占 1 个实体；共享最多 3 户共用 1 个实体，因此总服务能力最多 50 × 3 = 150（= 30 户 × 5 工种）。
const POOL=5,SHARE=3
const kindOf=mode=>mode<2?0:1            // 0 机器人，1 真人
const isShared=mode=>mode%2===0
const kindName=k=>k?'真人':'机器人'
const serviceLabel=(j,m)=>serviceNames[m]+services[j]
// 某工种某类实体的占用；skip 用于聘请时先把自己当前占的位置腾出来
function poolOf(w,j,k,skip){
 let solo=0,share=0
 for(const q of Object.values(w.people)){
  if(q.id===skip)continue
  const m=q.staff?.[j]
  if(!Number.isInteger(m)||m<0||kindOf(m)!==k)continue
  if(isShared(m))share++;else solo++
 }
 return {solo,share,units:solo+Math.ceil(share/SHARE)}
}
// 换成某模式后是否还有实体可用
function canHire(w,p,j,m){
 const k=kindOf(m),{solo,share}=poolOf(w,j,k,p.id)
 const units=isShared(m)?solo+Math.ceil((share+1)/SHARE):solo+1+Math.ceil(share/SHARE)
 return units<=POOL
}
const fullMsg=(j,m)=>'「'+serviceLabel(j,m)+'」名额已满：园区每个工种的'+kindName(kindOf(m))+'只有 '+POOL+' 个，独享独占 1 个，共享最多 '+SHARE+' 户共用 1 个'
// 追溯：仍在占用超限服务的住户，除退还与只读/领取类动作外一律拦截
const OVERCAP_FREE=new Set(['refund','outing','arrive','checkin'])
function overCap(w,p){
 const out=[]
 for(const [j,m] of (p.staff||[]).entries()){
  if(!Number.isInteger(m)||m<0)continue
  if(poolOf(w,j,kindOf(m)).units>POOL)out.push([j,m])
 }
 return out
}
// 共享分组：同工种同类的共享住户按住户编号排序，每 3 户编为一组，共用同一个实体
function crewOf(w,p,j){
 const m=p.staff?.[j]
 if(!Number.isInteger(m)||m<0||!isShared(m))return []
 const list=Object.values(w.people).filter(q=>q.staff?.[j]===m).sort((a,b)=>a.id<b.id?-1:1)
 const at=list.findIndex(q=>q.id===p.id)
 if(at<0)return []
 const from=Math.floor(at/SHARE)*SHARE
 return list.slice(from,from+SHARE).filter(q=>q.id!==p.id).map(q=>q.id)
}
// 退货按实付价退款，每件单独扣 5% 交易税（与集市手续费同口径：万 × 500）
const refundOf=base=>base*9500
const showWan=n=>String(n/10000)
function nameOf(s,world,id){
 ok(typeof s==='string','请给院子取名')
 const name=s.trim()
 ok(name.length&&[...name].length<=14&&!/[<>\u0000-\u001f\u007f]/.test(name),'院名需为 1 至 14 个字，不能含尖括号或换行')
 ok(!Object.values(world.people).some(p=>p.id!==id&&norm(name)===norm(p.name)),'已有同名院落，请另取一个名字')
 return name
}
function apply(w,p,a){
 const t=a.type
 // 未入住时仍可逛园区、买摆件、挂售、撤单、买入、退货；其余动作需要先有院子
 if(NEEDS_PLOT.has(t))ok(p.plot,'请先选地入住')
 // 仍在占用超限服务的住户，必须先退还该服务才能做别的
 if(!OVERCAP_FREE.has(t)){
  const over=overCap(w,p)
  ok(!over.length,'你占用的「'+over.map(([j,m])=>serviceLabel(j,m)).join('、')+'」名额已超出园区定数，请先退还该服务')
 }
 switch(t){
  case 'checkin':{
   const today=dayKey(Date.now())
   p.checkin??={last:''}
   ok(p.checkin.last!==today,'今天已经签过到啦')
   p.checkin.last=today
   credit(p,100000)
   log(p,'每日签到　+10 万')
   break
  }
  case 'arrive':{
   // 到达某处公共设施：轮换该场所的到达文案，不产生任何费用
   ok(index(a.place,9),'请选择园区内的公共设施')
   draw(w,p,'p'+a.place+'.0')
   break
  }
  case 'outing':{
   ok(index(a.place,9)&&index(a.option,2),'请选择园区内的活动')
   p.outings??={}
   p.outings[a.place]=a.option
   // 活动结果文案随每次参加轮换
   draw(w,p,'p'+a.place+'.'+(a.option+1))
   break
  }
  case 'build':{
   // 改造小院只能在自己地块上；换地块请走 move 动作
   ok(index(a.plot-1,30)&&Number.isInteger(a.plot)&&(!p.plot||p.plot===a.plot),'地块无效，如需换地块请使用搬家')
   ok(!Object.values(w.people).some(q=>q.id!==p.id&&q.plot===a.plot),'这块地已有人入住，请另选一块')
   ok(Array.isArray(a.choice)&&a.choice.length===3&&a.choice.every(n=>index(n,styles.length)),'风格无效')
   const name=nameOf(a.name,w,p.id)
   const price=quote(p,a.choice,a.plot)
   ok(a.price===price,'报价已变化，请重新确认')
   pay(p,price)
   log(p,(p.plot?'更新':'入住')+'「'+name+'」'+(price?'　−'+price+' 万':'　免费'))
   p.plot=a.plot;p.name=name;p.choice=a.choice
   p.choice.forEach((s,k)=>{if(!p.owned[k].includes(s))p.owned[k].push(s)})
   break
  }
  case 'rename':p.name=nameOf(a.name,w,p.id);break
  case 'move':{
   // 搬家：只换地皮，院名、风格、摆件、服务全部原样跟随。按地价差额结算，不收手续费。
   ok(Number.isInteger(a.plot)&&index(a.plot-1,30),'地块无效')
   ok(a.plot!==p.plot,'你已经住在这块地上了')
   ok(!Object.values(w.people).some(q=>q.id!==p.id&&q.plot===a.plot),'这块地已有人入住，请另选一块')
   const diff=moveQuote(p.plot,a.plot)
   ok(a.price===diff,'报价已变化，请重新确认')
   // pay() 以「万」为单位，credit() 以金币为单位（1 万 = 10000 金币）
   if(diff>0)pay(p,diff)
   else if(diff<0)credit(p,-diff*10000)
   const from=land[p.plot-1].name
   p.plot=a.plot
   log(p,'从'+from+'搬到'+land[a.plot-1].name+(diff>0?'　−'+diff+' 万':diff<0?'　+'+showWan(-diff*10000)+' 万':'　地价相同'))
   break
  }
  case 'hire':{
   const {job,mode}=a
   ok(index(job,5)&&index(mode,4),'服务无效')
   ok(p.staff[job]!==mode,'已在服务中')
   ok(canHire(w,p,job,mode),fullMsg(job,mode))
   const price=p.hired[job].includes(mode)?0:serviceCost(job,mode)
   pay(p,price)
   if(price)p.hired[job].push(mode)
   p.staff[job]=mode
   log(p,'更换'+services[job]+(price?'　−'+price+' 万':'　免费'))
   break
  }
  case 'call':{
   const j=a.job,mode=p.staff[j]
   ok(index(j,5)&&index(mode,4),'请先聘请服务人员')
   // 服务文案每次呼叫都换一条；索引随事件一起下发给同组住户，保证共享时看到同一句
   p.event={job:j,mode,time:Date.now(),msg:effects[j],copy:draw(w,p,'s'+j)}
   // 共享只传给共用同一个实体的同组住户（最多另外 2 户）
   for(const id of crewOf(w,p,j))w.people[id].shared={...p.event,source:p.id}
   break
  }
  case 'shop':{
   ok(index(a.sku,ornaments.length),'未找到这件物品')
   ok(p.items.length<60,'仓库已满，最多保留 60 件')
   const [label,price]=ornaments[a.sku]
   pay(p,price)
   // cost 记录实际支付价：退货按它退款，避免二手低价买入后按原价退的套利
   p.items.push({id:crypto.randomUUID(),sku:a.sku,slot:-1,price:0,cost:price})
   log(p,'购入'+label+'　−'+price+' 万')
   break
  }
  case 'place':case 'sell':case 'cancel':{
   const item=p.items.find(i=>i.id===a.item)
   ok(item,'摆件不属于你')
   if(t==='cancel'){ok(item.price>0,'该物品没有挂牌');item.price=0;break}
   ok(!item.price,'请先撤回挂单')
   if(t==='place'){
    ok(a.slot===-1||index(a.slot,5),'位置无效')
    if(a.slot!==-1)p.items.forEach(i=>{if(i.slot===a.slot)i.slot=-1})
    item.slot=a.slot
   }else{
    const price=ornaments[item.sku][1]
    ok(item.slot===-1,'请先收回摆件')
    ok(Number.isInteger(a.price)&&a.price>=Math.ceil(price/2)&&a.price<=price,'售价限原价的一半至原价，单位为整万')
    ok(p.items.filter(it=>it.price).length<5,'最多同时挂售 5 件')
    item.price=a.price
    item.listing=crypto.randomUUID()
   }
   break
  }
  case 'buy':{
   const seller=Object.values(w.people).find(u=>u.items.some(i=>i.price&&i.listing===a.listing))
   ok(seller&&seller.id!==p.id,'已售出、已撤单或是你自己的物品')
   const item=seller.items.find(i=>i.listing===a.listing)
   ok(item&&item.price===a.price&&item.price>0,'价格发生变化，请重试')
   ok(p.items.length<60,'仓库已满')
   const cost=item.price,fee=cost*500
   pay(p,cost)
   seller.coins+=cost*10000-fee
   seller.items=seller.items.filter(i=>i!==item)
   seller.version++
   const title=ornaments[item.sku][0]
   log(seller,'售出'+title+'　+'+cost*9500+' 金币（已扣 5%）')
   log(p,'买入'+title+'　−'+cost+' 万')
   p.items.push({id:item.id,sku:item.sku,slot:-1,price:0,cost})
   break
  }
  case 'refund':{
   // 逐件退货：每件按实际支付价退款，单独扣 5% 交易税
   const kind=a.kind
   if(kind==='house'){
    // 一键退房 = 退地皮 + 退当前使用的三件风格，内部仍逐件计税
    ok(p.plot,'你还没有房子可退')
    const base=land[p.plot-1].cost+p.choice.reduce((sum,n,k)=>sum+prices[k][n],0)
    const name=p.name,parts=p.choice.map((n,k)=>decor[k][n]).join(' · ')
    let back=0
    for(const it of p.items)if(it.slot>=0){it.slot=-1;back++}
    p.choice.forEach((n,k)=>{p.owned[k]=p.owned[k].filter(x=>x!==n)})
    p.plot=0;p.name='';p.choice=[0,0,0]
    credit(p,refundOf(base))
    log(p,'退房「'+name+'」（'+parts+'）　+'+showWan(refundOf(base))+' 万（已扣 5%）'+(back?'，'+back+' 件摆件已收回仓库':''))
    break
   }
   if(kind==='land'){
    ok(p.plot,'你还没有房子可退')
    const base=land[p.plot-1].cost,name=p.name
    let back=0
    for(const it of p.items)if(it.slot>=0){it.slot=-1;back++}
    p.plot=0;p.name='';p.choice=[0,0,0]
    credit(p,refundOf(base))
    log(p,'退还地皮「'+name+'」　+'+showWan(refundOf(base))+' 万（已扣 5%）'+(back?'，'+back+' 件摆件已收回仓库':''))
    break
   }
   if(kind==='style'){
    const k=a.category,n=a.style
    ok(index(k,3)&&index(n,styles.length),'风格无效')
    ok(p.owned[k].includes(n),'你没有这套风格')
    // 住着院子时正在使用的风格不能退，避免出现「住着但没付费」的状态
    ok(!p.plot||p.choice[k]!==n,'正在使用这套风格，请先换一套')
    p.owned[k]=p.owned[k].filter(x=>x!==n)
    credit(p,refundOf(prices[k][n]))
    log(p,'退还'+kinds[k]+'「'+decor[k][n]+'」　+'+showWan(refundOf(prices[k][n]))+' 万（已扣 5%）')
    break
   }
   if(kind==='service'){
    const j=a.job,m=a.mode
    ok(index(j,5)&&index(m,4),'服务无效')
    ok(p.hired[j].includes(m),'你没有聘请这款服务')
    // 服务允许直接退正在使用的那款：退后该工种无人服务，同时释放园区名额
    p.hired[j]=p.hired[j].filter(x=>x!==m)
    if(p.staff[j]===m)p.staff[j]=-1
    credit(p,refundOf(serviceCost(j,m)))
    log(p,'退还'+serviceNames[m]+services[j]+'　+'+showWan(refundOf(serviceCost(j,m)))+' 万（已扣 5%）')
    break
   }
   if(kind==='item'){
    const item=p.items.find(i=>i.id===a.item)
    ok(item,'摆件不属于你')
    ok(item.slot<0,'请先收回摆件')
    ok(!item.price,'请先撤回挂单')
    // 老存档没有 cost 时按商品原价兜底
    const base=item.cost??ornaments[item.sku][1]
    p.items=p.items.filter(i=>i!==item)
    credit(p,refundOf(base))
    log(p,'退还'+ornaments[item.sku][0]+'　+'+showWan(refundOf(base))+' 万（已扣 5%）')
    break
   }
   ok(false,'无法执行此操作')
  }
  default:ok(false,'无法执行此操作')
 }
}
const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'private, no-store','x-content-type-options':'nosniff'}})
export function createGame(db,rows){
 const {groups,aliases}=rosterIndex(rows)
 const space='residents-v1'
 const access=createAccess(db,space)
 async function read(){
  const r=await db.first('SELECT rev,body FROM courtyard_world WHERE space=?',space)
  return r?{rev:r.rev,w:JSON.parse(r.body)}:{rev:0,w:{people:{}}}
 }
 async function change(id,a){
  for(let i=0;i<12;i++){
   const {rev,w}=await read()
   let p=w.people[id]
   if(!a&&p)return
   if(!p){ok(!a,'请重新登录',401);p=w.people[id]=initial(id)}
   if(a){
    ok(typeof a.request==='string'&&/^[0-9a-f-]{20,48}$/i.test(a.request),'缺少请求编号')
    if(p.requests.includes(a.request))return
    ok(a.version===p.version,'存档在另一处有更新，已同步，请重新确认',409)
    apply(w,p,a)
    p.requests=[a.request,...p.requests].slice(0,40)
    p.version++
   }
   const data=JSON.stringify(w)
   const success=rev?await db.run('UPDATE courtyard_world SET rev=rev+1,body=? WHERE space=? AND rev=?',data,space,rev):await db.run('INSERT OR IGNORE INTO courtyard_world(space,rev,body) VALUES(?,1,?)',space,data)
   if(success)return
  }
  ok(false,'同时操作的人较多，请稍后重试',409)
 }
 async function snapshot(id){
  const {rev,w}=await read()
  const online=await db.all('SELECT uid,visiting FROM courtyard_sessions WHERE space=? AND active>?',space,Date.now()-22000)
  const me=w.people[id];ok(me,'请重新登录',401)
  const publicPeople=Object.values(w.people).filter(p=>groups.has(p.id)).map(p=>({
   id:p.id,gender:groups.get(p.id).gender,name:p.name,plot:p.plot,choice:p.choice,staff:p.staff,event:p.event,shared:p.shared,
   ownerName:p.plot?groups.get(p.id).aliases[0]:null,
   online:online.some(s=>s.uid===p.id),
   visitors:[...new Set(online.filter(s=>s.visiting===p.id&&s.uid!==p.id).map(s=>s.uid))],
   display:p.items.filter(i=>i.slot>=0).map(({sku,slot})=>({sku,slot})),
   listings:p.items.filter(i=>i.price>0).map(({sku,listing,price})=>({sku,listing,price}))
  }))
 const {requests,...own}=me
 // today 由服务端给出，前端不自行判定日期，避免客户端时钟偏差造成「以为已签」
 const checkin={last:own.checkin?.last||'',today:dayKey(Date.now())}
 // 服务定数：每个工种机器人/真人各 5 个实体的占用，以及我共用同一实体的同组住户
 const pools=services.map((_,j)=>[0,1].map(k=>({...poolOf(w,j,k),cap:POOL,seats:SHARE})))
 const crew=services.map((_,j)=>crewOf(w,me,j))
 // 每款服务当前是否还能换上（已排除自己占用的位置），前端不再自行推算
 const avail=services.map((_,j)=>[0,1,2,3].map(m=>canHire(w,me,j,m)))
 const over=overCap(w,me).map(([j,m])=>({job:j,mode:m,label:serviceLabel(j,m)}))
 // 文案索引：前端按「池名 → 索引」取文案，不自行推算轮换
 const copy=me.copy?.at||{}
 return {rev,me:{...own,checkin,crew,avail,over,copy,displayName:groups.get(id).aliases[0],gender:groups.get(id).gender},pools,people:publicPeople}
 }
 return async (req,ip)=>{
  try{
   const endpoint=new URL(req.url).pathname
   if(endpoint==='/api/info')return json({demo:false,login:'resident-code'})
   ok(req.method==='POST'&&(req.headers.get('content-type')||'').includes('application/json'),'请求无效',405)
   const raw=await req.text();ok(raw.length<4000,'请求过长')
   let a;try{a=JSON.parse(raw)}catch{ok(false,'数据错误')}
   ok(a&&typeof a==='object','请求无效')
   const now=Date.now()
   if(endpoint==='/api/check'||endpoint==='/api/login'){
    const uid=typeof a.nickname==='string'&&a.nickname.length<=48?aliases.get(norm(a.nickname)):null
    const step=await access(endpoint,a,uid,ip)
    if(endpoint==='/api/check')return json(step)
    await change(uid,null)
    const token=crypto.randomUUID()+crypto.randomUUID()
    await db.run('DELETE FROM courtyard_sessions WHERE active<?',now-86400000)
    await db.run('INSERT INTO courtyard_sessions(token,space,uid,active) VALUES(?,?,?,?)',sessionKey(token),space,uid,now)
    return json({token,...await snapshot(uid)})
   }
   // 令牌优先取请求体 key（部分反向代理会剥离 Authorization 头），其次兼容 Bearer 头
   const fromBody=typeof a.key==='string'&&/^[a-f0-9-]{72}$/.test(a.key)?a.key:''
   const fromHeader=(req.headers.get('authorization')||'').match(/^Bearer ([a-f0-9-]{72})$/)?.[1]||''
   const token=sessionKey(fromBody||fromHeader)
   const session=await db.first('SELECT * FROM courtyard_sessions WHERE token=? AND space=?',token,space)
   ok(session&&session.active>now-86400000&&groups.has(session.uid),'登录已过期，请重新输入昵称',401)
   const uid=session.uid
   if(endpoint==='/api/exit'){
    await db.run('DELETE FROM courtyard_sessions WHERE token=?',token)
    return json({ok:true})
   }
   if(endpoint==='/api/action')await change(uid,a)
   else ok(endpoint==='/api/state','请求不存在',404)
   const visit=groups.has(a.visiting)&&a.visiting!==uid?a.visiting:null
   if(session.active<now-6500||visit!==session.visiting)await db.run('UPDATE courtyard_sessions SET active=?,visiting=? WHERE token=?',now,visit,token)
   return json(await snapshot(uid))
  }catch(err){
   if(!Number.isInteger(err.code))console.error(err.message)
   return json({error:Number.isInteger(err.code)?err.message:'保存暂时不可用，请稍后重试'},Number.isInteger(err.code)?err.code:500)
  }
 }
}
