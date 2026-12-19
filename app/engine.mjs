import {createAccess,sessionKey} from './access.mjs'
import {mealPeriods,teaSnacks,localDishes,boardSize,waitMs,turnMs,teaRooms,menus,foodLimits,crops,goods,corn,poultry,bedPrices,feedPrice,millYield,birdLimit,styles,land,quote,moveQuote,serviceCost,services,serviceNames,ornaments,effects,prices,decor,kinds} from './public/catalog.mjs'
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
const NEEDS_PLOT=new Set(['dine','deliver','chess','farm','hire','call','rename','place','move','checkin'])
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
// 农场按户保存，地块的浇水日期独立于作物和购买记录，避免同日收获后重复刷地。
function farmOf(p){
 const f=p.farm??{}
 return {
  beds:Array.from({length:bedPrices.length},(_,i)=>({paid:i===0?0:null,last:'',crop:null,...f.beds?.[i]})),
  sheds:f.sheds??[null,null], birds:f.birds??[], nest:f.nest??[0,0],
  seeds:f.seeds??crops.map(()=>0), produce:f.produce??goods.map(()=>0),
  seedCost:f.seedCost??crops.map(c=>c.seed), feedCost:f.feedCost??feedPrice,
  grain:f.grain??0, feed:f.feed??0
 }
}
function farmView(p){
 if(!p.plot||!p.farm)return null
 const f=farmOf(p)
 return {beds:f.beds.map(b=>b.paid===null?false:b.crop),sheds:f.sheds.map(n=>n!==null),
  birds:f.birds.map(({kind,age})=>({kind,age}))}
}
function runFarm(p,a,refund=false,now=Date.now()){
 const f=p.farm=farmOf(p), today=dayKey(now)
 const {op,k,id}=a
 const bird=f.birds.find(b=>b.id===id)
 const flock=j=>f.birds.filter(b=>b.kind===j)
 const bed=index(k,f.beds.length)?f.beds[k]:null
 const animal=index(k,2)?poultry[k]:null
 const veg=index(k,crops.length)?crops[k]:null
 const paid=(label,price)=>{
  // 饲料每份 5000 金币，不能套用只接收整万的 pay。
  const coins=price*10000
  ok(Number.isSafeInteger(coins)&&coins>0&&a.price===price,'请核对价格')
  ok(p.coins>=coins,'金币不足')
  p.coins-=coins
  log(p,label+'　−'+price+' 万')
 }
 const giveBack=(label,price)=>{
  ok(price>0&&a.price===price,'请核对实付价')
  credit(p,refundOf(price))
  log(p,'退还'+label+'　+'+showWan(refundOf(price))+' 万（已扣 5%）')
 }
 if(refund){
  switch(op){
   case 'bed':
    ok(bed?.paid>0&&!bed.crop,'只能退还空置的付费菜地')
    giveBack('第'+(k+1)+'块菜地',bed.paid);bed.paid=null;return
   case 'shed':
    ok(animal&&f.sheds[k]!==null&&!flock(k).length,'请先安置好舍里的鸡鸭')
    giveBack(animal.name+'舍',f.sheds[k]);f.sheds[k]=null;return
   case 'bird':
    ok(bird,'没有这只鸡鸭')
    giveBack(bird.name,bird.paid);f.birds=f.birds.filter(b=>b!==bird);return
   case 'seed':
    ok(veg&&f.seeds[k]>0,'没有可退的种子')
    giveBack(veg.name+'种子',f.seedCost[k]);f.seeds[k]--;return
   case 'feed':
    ok(f.feed>0,'只有购入且未使用的饲料可以退')
    giveBack('饲料一份',f.feedCost);f.feed--;return
   default:ok(false,'无法退还')
  }
 }
 switch(op){
  case 'bed':
   ok(bed&&bed.paid===null,'菜地已开垦或不存在')
   paid('开垦第'+(k+1)+'块菜地',bedPrices[k]);bed.paid=bedPrices[k];break
  case 'seed':
   ok(veg&&f.seeds[k]<99,'请检查种类，每种最多存 99 包')
   ok(!f.seeds[k]||f.seedCost[k]===veg.seed,'请先用完或退还旧价种子')
   f.seedCost[k]=veg.seed
   paid(veg.name+'种子',veg.seed);f.seeds[k]++;break
  case 'sow':
   ok(bed&&bed.paid!==null&&!bed.crop,'请选空地')
   ok(index(a.seed,crops.length)&&f.seeds[a.seed]>0,'请先购买种子')
   f.seeds[a.seed]--;bed.crop={sku:a.seed,days:0};break
  case 'water':{
   const c=bed?.crop
   ok(c&&c.days<crops[c.sku].days,'请选择生长中的作物')
   ok(bed.last!==today,'这块地今天浇过了，明天再来吧')
   bed.last=today;c.days++;break
  }
  case 'harvest':{
   const c=bed?.crop
   ok(c&&c.days>=crops[c.sku].days,'还没有成熟的作物')
   f.produce[c.sku]++;bed.crop=null;break
  }
  case 'mill':
   ok(f.produce[corn]>0,'需要一份玉米')
   f.produce[corn]--;f.grain+=millYield;break
  case 'shed':
   ok(animal&&f.sheds[k]===null,'禽舍已建或种类无效')
   paid('搭建'+animal.name+'舍',animal.shed);f.sheds[k]=animal.shed;break
  case 'bird':{
   ok(animal&&f.sheds[k]!==null,'请先搭建相应的禽舍')
   const group=flock(k)
   ok(group.length<birdLimit,'禽舍已经住满了')
   paid('购入小'+animal.name+'苗',animal.cost)
   const name=animal.names.find(n=>!group.some(b=>b.name===n))
   f.birds.push({id:crypto.randomUUID(),kind:k,name,age:0,last:'',eggs:0,paid:animal.cost});break
  }
  case 'name':{
   const name=typeof a.name==='string'?a.name.trim():''
   ok(bird&&name&&[...name].length<=10&&!/[<>\u0000-\u001f\u007f]/.test(name),'名字需为 1 至 10 个字，不能含尖括号或换行')
   bird.name=name;break
  }
  case 'buyFeed':
   ok([1,10].includes(a.qty)&&f.feed+a.qty<=999,'每次可买 1 或 10 份，最多存 999 份')
   ok(!f.feed||f.feedCost===feedPrice,'请先用完或退还旧价饲料')
   f.feedCost=feedPrice
   paid('饲料 × '+a.qty,feedPrice*a.qty);f.feed+=a.qty;break
  case 'feed':{
   const group=id===undefined?f.birds.filter(b=>b.last!==today):[bird]
   ok(group.length&&group.every(b=>b&&b.last!==today),'没有待喂的鸡鸭')
   const count=group.reduce((s,b)=>s+poultry[b.kind].ration,0)
   ok(f.feed+f.grain>=count,'饲料不足，可去买饲料或用玉米加工')
   const grain=Math.min(f.grain,count)
   f.grain-=grain;f.feed-=count-grain
   for(const b of group){
    b.last=today
    if(b.age<poultry[b.kind].days)b.age++
    else{b.eggs++;f.nest[b.kind]++}
   }
   break
  }
  case 'collect':
   ok(f.nest.some(n=>n>0),'窝里还没有蛋')
   f.nest.forEach((n,i)=>{f.produce[crops.length+i]+=n;f.nest[i]=0});break
  case 'sell':{
   const n=a.qty
   ok(index(k,goods.length)&&Number.isSafeInteger(n)&&n>0&&f.produce[k]>=n,'请核对库存和出售数量')
   const item=goods[k]
   const unit=quotes(today)[k]
   ok(a.day===today&&a.price===unit,'收购价已变，请重新确认')
   const coins=unit*n
   credit(p,coins);f.produce[k]-=n
   log(p,'农贸收购 · '+item.name+' × '+n+'　+'+showWan(coins)+' 万');break
  }
  default:ok(false,'没有这项农活')
 }
}

// 北京时间的当日行情。最低为原收购价，所有报价、扣款都用整数金币。
function quotes(day){
 const serial=Date.parse(day+'T00:00:00Z')/86400000
 return goods.map((item,k)=>{
  const phase=(serial*(k%4+1)+Math.floor(serial/7)*3+k*7)%5
  const bonus=[0,15,5,20,10][phase]
  return item.sale*100*(100+bonus)
 })
}
export function foodToday(w,id,now){
 const day=dayKey(now),hour=new Date(now+28800000).getUTCHours()
 const batch=hour<12?1:hour<18?2:3
 const prices=quotes(day),yesterday=quotes(dayKey(now-86400000))
 const book=w.kitchen?.day===day?w.kitchen:{}
 const serial=Date.parse(day+'T00:00:00Z')/86400000
 const menu=menus[serial%menus.length]
 const orders=menu.items.map(k=>{
  const [total,limit]=foodLimits[k]
  const used=book.used?.[k]??0, mine=book.byHome?.[id]?.[k]??0
  const released=Math.ceil(total*batch/3)
  const left=released-used
  return {k,total,limit,used,mine,released,left,can:Math.max(0,Math.min(limit-mine,left)),price:Math.round(prices[k]*1.3)}
 })
 return {day,prices,yesterday,batch,next:batch===1?'12:00':batch===2?'18:00':'明天 00:00',
  title:menu.title,orders,thanks:book.thanks??[],expense:book.expense??0}
}
// 供货一经收购，按到货顺序凑齐一锅就加工。每种原料的上界是当天采购限额。
// 旧版当日已有的交货，按各户台账补回来源；新交货保留成交时的院名。
function pantry(w,day){
 const book=w.kitchen?.day===day?w.kitchen:{}
 if(book.pantry)return book.pantry
 const bin={raw:goods.map(()=>[]),trays:localDishes.map(()=>[])}
 for(const [id,amounts] of Object.entries(book.byHome??{})){
  for(const [k,qty] of amounts.entries()){
   if(qty)bin.raw[k].push(...Array(qty).fill(w.people[id]?.name||'园区邻居'))
  }
 }
 cookReady(bin)
 return bin
}
function cookReady(bin){
 localDishes.forEach((dish,i)=>{
  while(dish.need.every(([k,n])=>bin.raw[k].length>=n)){
   const homes=dish.need.flatMap(([k,n])=>bin.raw[k].splice(0,n))
   bin.trays[i].push({left:dish.yield,homes:[...new Set(homes)]})
  }
 })
}
function mealClock(now){
 const hour=new Date(now+28800000).getUTCHours()
 return {day:dayKey(now),period:hour<5?0:hour<11?1:hour<17?2:3}
}
function diningGuest(p,now){
 return (p.mealInvites??[]).filter(g=>g.until>now)
}
export function diningToday(w,p,now){
 const {day,period}=mealClock(now),bin=pantry(w,day)
 const keys=menus[(Date.parse(day+'T00:00:00Z')/86400000)%menus.length].items
 const specials=localDishes.map(({name,price,need},i)=>{
  const trays=bin.trays[i]
  const left=trays.reduce((n,b)=>n+b.left,0)
  return {i,name,price,left,homes:trays[0]?.homes??[],missing:need.map(([k,n])=>[k,Math.max(0,n-bin.raw[k].length)]),
   today:need.every(([k])=>keys.includes(k))}
 }).filter(s=>s.today||s.left)
 return {day,period,specials,basicTaken:p.mealClaims?.[period]===day,
  invites:diningGuest(p,now),receipt:p.lastMeal??null,
  revenue:w.mealIncome?.day===day?w.mealIncome.amount:0,totalRevenue:w.mealIncome?.total??0}
}
function dinnerReceipt(now,items,total,extra={}){
 return {...mealClock(now),items,total,story:Math.floor(Math.random()*65536),...extra}
}
export function serveMeal(w,p,a,now){
 const {day,period}=mealClock(now)
 ok(p.plot,'请先选地入住')
 if(a.op==='attend'){
  const inbox=diningGuest(p,now),ticket=inbox.find(g=>g.id===a.ticket)
  ok(ticket,'这份邀请已经用过或已过期')
  p.mealInvites=inbox.filter(g=>g!==ticket)
  p.lastMeal=dinnerReceipt(now,ticket.items,0,{host:ticket.host,sources:ticket.sources??[]})
  log(p,'赴「'+ticket.host+'」的约 · 已由邻居结账')
  return
 }
 ok(a.day===day&&a.period===period,'餐次已经更换，请重新点餐')
 const menu=mealPeriods[period]
 if(a.op==='basic'){
  p.mealClaims??=mealPeriods.map(()=>'')
  ok(p.mealClaims[period]!==day,'这一餐已经领过了')
  p.mealClaims[period]=day
  p.lastMeal=dinnerReceipt(now,[[menu.basic,1]],0,{basic:true})
  log(p,menu.name+' · '+menu.basic+'　免费')
  return
 }
 ok(a.op==='order'&&Array.isArray(a.lines)&&a.lines.length>0&&a.lines.length<=24,'请核对餐单')
 const guests=a.guests??[]
 ok(Array.isArray(guests)&&guests.length<=29&&new Set(guests).size===guests.length,'请核对受邀住户')
 const friends=guests.map(id=>{
  const q=typeof id==='string'&&Object.hasOwn(w.people,id)&&w.people[id]
  ok(q&&q!==p&&q.plot,'只能邀请其他已经入住的邻居')
  ok(diningGuest(q,now).length<8,'「'+q.name+'」的请柬已满，本单未扣款')
  return q
 })
 const seen=new Set(),items=[],specials=[]
 let total=0
 for(const line of a.lines){
  ok(line&&typeof line==='object','菜品无效')
  const {group,i,qty}=line
  ok(Number.isInteger(qty)&&qty>0&&qty<=99,'每道菜限 1 到 99 份')
  ok(['main','snack','local'].includes(group),'菜品无效')
  const list=group==='main'?menu.items:group==='snack'?teaSnacks:localDishes
  ok(index(i,list.length)&&!seen.has(group+i),'菜品无效或重复')
  seen.add(group+i)
  const [name,unit]=group==='local'?[list[i].name,list[i].price]:list[i]
  if(group==='local'){
   ok(period!==0,'限定菜从早餐开始供应')
   specials.push({i,qty})
  }
  ok(unit===line.price,'菜价已变，请重新核对')
  items.push([name,qty]);total+=qty*unit
 }
 ok(Number.isSafeInteger(total)&&total>0&&a.total===total,'请重新核对总价')
 ok(p.coins>=total,'余额不足，请减少份数')
 const bin=pantry(w,day)
 for(const {i,qty} of specials){
  ok(bin.trays[i].reduce((s,b)=>s+b.left,0)>=qty,'「'+localDishes[i].name+'」余量不足，请重新点餐')
 }
 const previous=w.mealIncome??{}
 const income={day,amount:(previous.day===day?previous.amount:0)+total,total:(previous.total??0)+total}
 ok(Number.isSafeInteger(income.total),'账本金额超出范围')
 const sources=new Set()
 for(const {i,qty} of specials){
  let rest=qty
  const trays=bin.trays[i]
  while(rest){
   const first=trays[0],n=Math.min(first.left,rest)
   first.homes.forEach(name=>sources.add(name))
   first.left-=n;rest-=n
   if(!first.left)trays.shift()
  }
 }
 if(specials.length)w.kitchen.pantry=bin
 w.mealIncome=income;p.coins-=total
 // 一桌只结一次，来宾收到的是已付的请柬。赴约不再扣库存或占免费餐。
 const ticket={id:crypto.randomUUID(),host:p.name,items,sources:[...sources],until:now+86400000}
 for(const q of friends){
  q.mealInvites=[ticket,...diningGuest(q,now)]
  q.version++
  log(q,'「'+p.name+'」请你吃饭，24 小时内可到桂花食堂赴约')
 }
 p.lastMeal=dinnerReceipt(now,items,total,{guests:friends.map(q=>q.name),sources:[...sources],orderRequest:a.request})
 log(p,(friends.length?'请客 · '+friends.length+' 户':'桂花食堂')+' · '+items[0][0]+(items.length>1?'等':'')+'　−'+showWan(total)+' 万')
}

function deliverFood(w,p,a,now){
 const {k,qty}=a,f=farmOf(p),board=foodToday(w,p.id,now)
 const order=board.orders.find(o=>o.k===k)
 ok(order&&board.day===a.day&&order.price===a.price,'食堂菜单或价格已更新，请重新确认')
 ok(Number.isSafeInteger(qty)&&qty>0&&f.produce[k]>=qty,'仓房里没有这么多收成')
 ok(qty<=order.can,'其他邻居刚送了货，或已达到今日限额，请刷新采购单')
 if(w.kitchen?.day!==board.day)w.kitchen={day:board.day,used:goods.map(()=>0),byHome:{},thanks:[],expense:0}
 const book=w.kitchen,coins=qty*order.price
 book.pantry=pantry(w,board.day)
 book.pantry.raw[k].push(...Array(qty).fill(p.name))
 cookReady(book.pantry)
 const home=book.byHome[p.id]??=goods.map(()=>0)
 home[k]+=qty;book.used[k]+=qty;book.expense+=coins
 f.produce[k]-=qty;p.farm=f;credit(p,coins)
 book.thanks=[{name:p.name,k,qty},...book.thanks].slice(0,6)
 log(p,'桂花食堂 · '+goods[k].name+' × '+qty+'　+'+showWan(coins)+' 万')
}
// 一户最多参与一桌，棋盘只记落子顺序。对局结束时清桌，个人仅保留最近 8 局。
function teaStats(p){
 return {wins:0,losses:0,draws:0,streak:0,best:0,losing:0,paid:0,history:[],...p.tea}
}
function hallToday(w,id){
 const rooms=(w.tables??[]).filter(t=>t.guest||!t.invite||[t.host,t.invite].includes(id))
 return {rooms,earned:w.teaIncome??0,stats:teaStats(w.people[id]),
  recent:w.teaRecent??[],leaders:Object.values(w.people).filter(p=>p.tea?.wins&&p.plot)
   .map(p=>({name:p.name,wins:p.tea.wins,best:p.tea.best}))
   .sort((a,b)=>b.wins-a.wins||b.best-a.best).slice(0,5)}
}
function occupied(t,id){return t.host===id||t.guest===id}
function toMove(t){return t.moves.length%2?t.guest:t.host}
export function five(moves){
 const n=boardSize,last=moves.at(-1),x=last%n,y=Math.floor(last/n)
 const own=new Set(moves.filter((_,i)=>i%2===(moves.length-1)%2))
 for(const [dx,dy] of [[1,0],[0,1],[1,1],[1,-1]]){
  let count=1
  for(const sign of [-1,1]){
   for(let step=1;step<5;step++){
    const col=x+step*dx*sign,row=y+step*dy*sign
    if(!index(col,n)||!index(row,n)||!own.has(row*n+col))break
    count++
   }
  }
  if(count>=5)return true
 }
 return false
}
function endTable(w,t,winner,reason,actor,now){
 w.tables=w.tables.filter(room=>room!==t)
 if(!t.guest)return
 const a=w.people[t.host],b=w.people[t.guest]
 const summary={id:t.id,black:a.name,white:b.name,win:winner===null?'和棋':winner===a.id?'黑胜':'白胜',reason,day:dayKey(now),count:t.moves.length}
 w.teaRecent=[{...summary,moves:t.moves},...(w.teaRecent??[])].slice(0,6)
 for(const player of [a,b]){
  const s=player.tea=teaStats(player)
  const result=winner===null?'和':winner===player.id?'胜':'负'
  if(result==='和')s.draws++
  else if(result==='胜')s.wins++
  else s.losses++
  s.streak=result==='胜'?s.streak+1:0
  s.best=Math.max(s.best,s.streak)
  s.losing=result==='负'?s.losing+1:0
  s.history=[{...summary,result,opponent:player===a?b.name:a.name},...s.history].slice(0,8)
  log(player,'五子棋 · 对阵「'+s.history[0].opponent+'」 · '+reason+'（'+result+'）')
  if(player.id!==actor)player.version++
 }
}
// 服务端按截止时间判定。离线时不依赖浏览器定时器，恢复连接时先补结算。
function clearExpired(w,now){
 const expired=(w.tables??[]).filter(t=>t.until<=now)
 for(const t of expired){
  if(!t.guest){w.people[t.host].version++;log(w.people[t.host],'梅花棋牌室 · 等座到期，已免费撤桌')}
  endTable(w,t,toMove(t)===t.host?t.guest:t.host,'超时',null,t.until)
 }
 return expired.length>0
}
function runTable(w,p,a,now){
 const rooms=(w.tables??=[])
 const mine=rooms.find(t=>occupied(t,p.id))
 if(a.op==='open'){
  ok(!mine,'请先结束当前棋桌')
  const {tier,split,invite=null}=a
  ok(index(tier,teaRooms.length)&&typeof split==='boolean'&&a.fee===teaRooms[tier].fee,'请重新选择茶位')
  if(invite!==null)ok(typeof invite==='string'&&invite!==p.id&&w.people[invite]?.plot&&!rooms.some(t=>occupied(t,invite)),'这位邻居暂时不能入座')
  ok(p.coins>=a.fee/(split?2:1),'茶位费不足')
  rooms.push({id:crypto.randomUUID(),host:p.id,guest:null,tier,split,fee:a.fee,invite,moves:[],until:now+waitMs})
  return
 }
 const t=rooms.find(t=>t.id===a.table)
 ok(t&&t.until>now,'棋桌已结束，请返回大厅')
 if(a.op==='join'){
  ok(!mine&&!t.guest&&(!t.invite||t.invite===p.id),'这桌已有棋友或仅限受邀住户')
  ok(a.fee===t.fee&&a.split===t.split,'茶位费用已变，请重新确认')
  const host=w.people[t.host],share=t.split?t.fee/2:0
  ok(host.plot&&!overCap(w,host).length,'开桌住户暂时无法对局')
  ok(host.coins>=t.fee-share&&p.coins>=share,'茶位费不足，双方均未扣款')
  for(const [q,amount] of [[host,t.fee-share],[p,share]]){
   q.coins-=amount;q.tea=teaStats(q);q.tea.paid+=amount
   log(q,'梅花棋牌室 · '+teaRooms[t.tier].name+(amount?'　−'+showWan(amount)+' 万':' · 邻居请客'))
  }
  w.teaIncome=(w.teaIncome??0)+t.fee
  ok(Number.isSafeInteger(w.teaIncome),'院方账本金额超出范围')
  t.guest=p.id;t.invite=null;t.until=now+turnMs;host.version++;return
 }
 if(a.op==='decline'){
  ok(!t.guest&&t.invite===p.id,'没有这份邀请')
  w.people[t.host].version++
  return endTable(w,t,null,'谢绝',p.id,now)
 }
 ok(mine===t,'你没有在这一桌入座')
 if(a.op==='cancel'){
  ok(!t.guest,'棋局已经开始')
  return endTable(w,t,null,'撤桌',p.id,now)
 }
 ok(t.guest,'请等待另一位棋友')
 const other=t.host===p.id?t.guest:t.host
 if(a.op==='resign')return endTable(w,t,other,'认输',p.id,now)
 ok(a.op==='play'&&toMove(t)===p.id,'还没有轮到你')
 ok(a.ply===t.moves.length&&index(a.cell,boardSize**2)&&!t.moves.includes(a.cell),'棋盘已变或此处已有棋子')
 t.moves.push(a.cell)
 if(five(t.moves))return endTable(w,t,p.id,'五子连珠',p.id,now)
 if(t.moves.length===boardSize**2)return endTable(w,t,null,'满盘',p.id,now)
 t.until=now+turnMs
}

function apply(w,p,a,now){
 const t=a.type
 // 未入住时仍可逛园区、买摆件、挂售、撤单、买入、退货；其余动作需要先有院子
 if(NEEDS_PLOT.has(t))ok(p.plot,'请先选地入住')
 // 仍在占用超限服务的住户，必须先退还该服务才能做别的
 if(!OVERCAP_FREE.has(t)){
  const over=overCap(w,p)
  ok(!over.length,'你占用的「'+over.map(([j,m])=>serviceLabel(j,m)).join('、')+'」名额已超出园区定数，请先退还该服务')
 }
 switch(t){
  case 'farm':return runFarm(p,a,false,now)
  case 'dine':return serveMeal(w,p,a,now)
  case 'deliver':return deliverFood(w,p,a,now)
  case 'chess':return runTable(w,p,a,now)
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
   if(kind==='farm')return runFarm(p,a,true)
   if(kind==='land'||kind==='house'){
    // 开桌后若退房，撤销等待桌。进行中的棋局先由住户明确认输或下完。
    const seat=w.tables?.find(t=>occupied(t,p.id))
    if(seat){
     ok(!seat.guest,'请先下完这盘棋或在棋牌室认输，再退房')
     endTable(w,seat,null,'撤桌',p.id,now)
    }
   }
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
    const now=Date.now()
    clearExpired(w,now)
    ok(a.version===p.version,'存档在另一处有更新，已同步，请重新确认',409)
    apply(w,p,a,now)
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
  const now=Date.now()
  // 只读快照先展示到期结果，下一次成功写入时与原动作一同落库。
  clearExpired(w,now)
  const me=w.people[id];ok(me,'请重新登录',401)
  const publicPeople=Object.values(w.people).filter(p=>groups.has(p.id)).map(p=>({
   id:p.id,gender:groups.get(p.id).gender,name:p.name,plot:p.plot,choice:p.choice,staff:p.staff,event:p.event,shared:p.shared,
   farm:farmView(p),ownerName:p.plot?groups.get(p.id).aliases[0]:null,
   online:online.some(s=>s.uid===p.id),
   visitors:[...new Set(online.filter(s=>s.visiting===p.id&&s.uid!==p.id).map(s=>s.uid))],
   display:p.items.filter(i=>i.slot>=0).map(({sku,slot})=>({sku,slot})),
   listings:p.items.filter(i=>i.price>0).map(({sku,listing,price})=>({sku,listing,price}))
  }))
 const {requests,tea,mealClaims,mealInvites,lastMeal,...own}=me
 // today 由服务端给出，前端不自行判定日期，避免客户端时钟偏差造成「以为已签」
 const checkin={last:own.checkin?.last||'',today:dayKey(now)}
 // 服务定数：每个工种机器人/真人各 5 个实体的占用，以及我共用同一实体的同组住户
 const pools=services.map((_,j)=>[0,1].map(k=>({...poolOf(w,j,k),cap:POOL,seats:SHARE})))
 const crew=services.map((_,j)=>crewOf(w,me,j))
 // 每款服务当前是否还能换上（已排除自己占用的位置），前端不再自行推算
 const avail=services.map((_,j)=>[0,1,2,3].map(m=>canHire(w,me,j,m)))
 const over=overCap(w,me).map(([j,m])=>({job:j,mode:m,label:serviceLabel(j,m)}))
 // 文案索引：前端按「池名 → 索引」取文案，不自行推算轮换
 const copy=me.copy?.at||{}
 return {rev,serverTime:now,me:{...own,dining:diningToday(w,me,now),food:foodToday(w,id,now),hall:hallToday(w,id),farm:farmOf(me),checkin,crew,avail,over,copy,displayName:groups.get(id).aliases[0],gender:groups.get(id).gender},pools,people:publicPeople}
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
