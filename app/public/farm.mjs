import {bedPrices,crops,goods,corn,poultry,feedPrice,millYield,birdLimit} from './catalog.mjs'
import {farmScene,farmIcon} from './farm-art.mjs'

const tabs=['菜地','禽舍','农贸','仓房']
const sum=ns=>ns.reduce((s,n)=>s+n,0)
function chores(me){
 const f=me.farm, today=me.checkin.today
 if(!f)return ''
 const ripe=f.beds.filter(b=>b.crop&&b.crop.days>=crops[b.crop.sku].days).length
 const thirsty=f.beds.filter(b=>b.crop&&b.crop.days<crops[b.crop.sku].days&&b.last!==today).length
 const hungry=f.birds.filter(b=>b.last!==today).length
 return [[ripe,'块可收'],[thirsty,'块待浇'],[hungry,'只待喂'],[sum(f.nest),'枚待捡']].filter(([n])=>n).map(([n,s])=>n+s).join(' · ')
}
export function farmCard(p,me,button,show){
 const mine=p.id===me.id
 if(!mine&&!p.farm)return ''
 const view=p.farm
 const count=view?.birds.length??0, planted=view?.beds.filter(Boolean).length??0
 const label=mine?chores(me)||(count+planted?'今天的活儿忙完了，歇一歇吧。':'第一块地免费，种棵小白菜试试。'):`${planted} 块地有庄稼 · 鸡鸭 ${count} 只`
 return `<div class="farm-card"><div class="line"><h3>${mine?'我的自留地':'邻家的自留地'}</h3>${mine?button('去打理',()=>show(0),'btn'):'<small>只读参观</small>'}</div>${farmScene(view)}<small>${label}</small></div>`
}
export function farm(ctx,start=0){
 const {esc,button:btn,open,act,money}=ctx
 let tab=start
 const render=(title,html)=>open(title,html,'farm')
 const line=(text,value)=>`<div class="line"><b>${text}</b>${value}</div>`
 const row=(pic,title,info,actions)=>`<div class="farm-row">${pic}<div class="grow"><b>${title}</b><small>${info}</small></div><div class="farm-actions">${actions}</div></div>`
 const note=txt=>`<p class="farm-note">${txt}</p>`
 const back=()=>btn('返回'+tabs[tab],()=>show(tab),'ghost large')
 const link=(label,target)=>btn(label,()=>show(target),'btn')
 function send(op,data,message,to=tab,refund=false){
  return act({type:refund?'refund':'farm',...(refund?{kind:'farm'}:{}),op,...data},()=>show(to,message))
 }
 function confirm(title,info,label,run){
  render(title,note(info)+btn(label,run,'primary large')+back())
 }
 function buy(label,what,op,k,price,to,qty){
  return btn(label,()=>{
   const left=ctx.me.coins/10000-price
   const action=left>=0?btn('确认支付 '+price+' 万',()=>send(op,{k,qty,price},what+'已备好。',to),'primary large'):note('金币不足，请先去仓房卖些收成。')
   render(what,line('余额',money(ctx.me.coins/10000))+line('花费',money(price))+(left>=0?line('付完还剩',money(left)):'')+action+back())
  },'btn')
 }
 function refund(name,op,k,price,id){
  const amount=price*9500/10000
  return btn('退还',()=>confirm('退还'+name,`实付 ${price} 万，扣除 5% 后退回 ${amount} 万。${op==='bird'?'送回后不再保留这只鸡鸭的成长记录。':''}`,'确认退还',()=>send(op,{k,price,id},'已退回 '+amount+' 万。',3,true)),'ghost')
 }
 function sow(k){
  const f=ctx.me.farm
  const items=crops.map((c,i)=>row(farmIcon('veg',i),c.name,`${c.days} 个浇水日 · 种子 ${f.seeds[i]} 包`,
   f.seeds[i]?btn('播种',()=>send('sow',{k,seed:i},c.name+'种下啦。',0),'primary'):buy('买 '+c.seed+' 万',c.name+'种子','seed',i,c.seed,0))).join('')
  render('第'+(k+1)+'块地 · 选种',note('有种子就能播种。买来的种子可以先留着，不会过期。')+items+back())
 }
 function fields(f,today){
  let list=''
  for(const [k,b] of f.beds.entries()){
   const title='第'+(k+1)+'块地'
   if(b.paid===null){
    list+=row('',title,'尚未开垦',buy('开垦 '+bedPrices[k]+' 万',title,'bed',k,bedPrices[k],0))
    continue
   }
   if(!b.crop){
    list+=row('',title,b.last===today?'今天浇过水，新苗明天再浇':'空地 · 可以播种',btn('选种',()=>sow(k),'primary'));continue
   }
   const {sku,days}=b.crop,c=crops[sku],ripe=days>=c.days
   const action=ripe?btn('收获',()=>send('harvest',{k},c.name+'已入仓，可以出售了。'),'primary'):
    b.last===today?'<small>已浇水</small>':btn('浇水',()=>send('water',{k},days+1===c.days?c.name+'成熟了！':'浇好了，明天再来。'),'btn')
   list+=row(farmIcon('veg',sku),title+' · '+c.name,`${ripe?'已成熟':days+' / '+c.days+' 个浇水日'}<progress max="${c.days}" value="${days}"></progress>`,action)
  }
  return note('每天每块地浇一次。小白菜当天就能收，玉米可以磨成饲料。')+list
 }
 function rename(b){
  render('起个小名',`<label class="stack">最多 10 个字<input id="bird-name" value="${esc(b.name)}" maxlength="20"></label>`+
   btn('保存名字',()=>send('name',{id:b.id,name:document.querySelector('#bird-name').value},'新名字记住啦。'),'primary large')+back())
 }
 function barn(f,today){
  const waiting=f.birds.filter(b=>b.last!==today)
  const need=sum(waiting.map(b=>poultry[b.kind].ration))
  const total=f.grain+f.feed
  let out=line('饲料 '+total+' 份',need&&total>=need?btn('全喂 · 用 '+need+' 份',()=>send('feed',{},'全都吃饱啦。'),'primary'):link('去农贸',2))
  if(need>total)out+=note('全部喂饱还差 '+(need-total)+' 份饲料，也可以先单独喂。')
  if(sum(f.nest))out+=line('鸡蛋 '+f.nest[0]+' · 鸭蛋 '+f.nest[1],btn('捡蛋入仓',()=>send('collect',{},'捡了 '+sum(f.nest)+' 枚蛋，快去仓房看看。'),'primary'))
  return out+poultry.map((a,k)=>{
   const group=f.birds.filter(b=>b.kind===k),built=f.sheds[k]!==null
   return row(farmIcon('bird',k,true),a.name+'舍'+(built?' · '+group.length+'/'+birdLimit:''),`每天 ${a.ration} 份饲料，喂满 ${a.days} 天成年，以后每喂一天产 1 枚蛋。`,
    built?(group.length<birdLimit?buy('买苗 '+a.cost+' 万','小'+a.name+'苗','bird',k,a.cost,1):'已满'):buy('搭建 '+a.shed+' 万',a.name+'舍','shed',k,a.shed,1))+
    group.map(b=>{
     const adult=b.age>=a.days, fed=b.last===today
     const desc=adult?'已成年 · 共下 '+b.eggs+' 枚蛋':'幼'+a.name+' · 成长 '+b.age+'/'+a.days+' 天'
     const mood=fed?(adult?'在树荫下打盹。':'跟着你跑了两步。'):'正往食盆里探头。'
     return row(farmIcon('bird',k,adult),esc(b.name),desc+'<br>'+mood,
      (fed?'<small>今日已喂</small>':btn('喂 '+a.ration+' 份',()=>send('feed',{id:b.id},adult?'窝里多了一枚'+a.name+'蛋！':b.age+1===a.days?'长大啦！下次喂食就能收蛋了。':'又长大了一点。'),'btn'))+btn('改名',()=>rename(b),'link'))
    }).join('')
  }).join('')+note('先吃自家磨的粮。漏喂只暂停成长或产蛋，鸡鸭不会走丢。')
 }
 function shop(f){
  return (ctx.food?btn('今日行情 · 查看收购价',()=>ctx.food('market'),'btn large'):'')+line('花鸟农贸市场',link('去卖收成',3))+
   poultry.map((a,k)=>row(farmIcon('bird',k),'小'+a.name+'苗',`${a.cost} 万 / 只 · 每天吃 ${a.ration} 份`,f.sheds[k]===null?link('先搭'+a.name+'舍',1):f.birds.filter(b=>b.kind===k).length>=birdLimit?'已满':buy('买一只','小'+a.name+'苗','bird',k,a.cost,1))).join('')+
   row(farmIcon('feed'),'饲料','每份 '+feedPrice+' 万 · 现有 '+(f.grain+f.feed)+' 份',[1,10].map(n=>buy(n+' 份','饲料 × '+n,'buyFeed',0,n*feedPrice,1,n)).join(''))+
   '<h3>种子铺</h3>'+crops.map((c,k)=>row(farmIcon('veg',k),c.name+'种子',`浇 ${c.days} 天 · 今日 ${ctx.me.food.prices[k]/10000} 万<br>库存 ${f.seeds[k]} 包`,buy('买 '+c.seed+' 万',c.name+'种子','seed',k,c.seed,0))).join('')
 }
 function store(f){
  const sales=goods.map((g,k)=>{
   const qty=f.produce[k]
   if(!qty)return ''
   const {day,prices}=ctx.me.food,price=prices[k]
   const sell=n=>btn(n===qty?'全卖':'卖一份',()=>confirm('出售'+g.name,`按每份 ${price/10000} 万，出售 ${n} 份，一共 ${price*n/10000} 万。`,'确认出售',()=>send('sell',{k,qty:n,price,day},'卖出'+g.name+'，收入 '+(n*price/10000)+' 万。')),'btn')
   const mill=btn('磨饲料',()=>confirm('磨玉米','用 1 份玉米换 '+millYield+' 份自制饲料，加工后不能退换。','确认加工',()=>send('mill',{},'磨好了，饲料 +'+millYield)),'btn')
   return row(k<crops.length?farmIcon('veg',k):farmIcon('egg',k-crops.length),g.name+' × '+qty,'每份 '+price/10000+' 万',(qty>1?sell(1):'')+sell(qty)+(k===corn?mill:''))
  }).join('')
  const stock=f.seeds.map((n,k)=>n?row(farmIcon('veg',k),crops[k].name+'种子 × '+n,'未播种',refund('一包种子','seed',k,f.seedCost[k])):'').join('')+
   row(farmIcon('feed'),'饲料 · '+(f.feed+f.grain)+' 份','自制 '+f.grain+' · 买入 '+f.feed,f.feed?refund('一份饲料','feed',0,f.feedCost):'')+
   f.birds.map(b=>row(farmIcon('bird',b.kind,b.age>=poultry[b.kind].days),esc(b.name),poultry[b.kind].name+' · 实付 '+b.paid+' 万',refund('这只'+poultry[b.kind].name,'bird',b.kind,b.paid,b.id))).join('')+
   f.sheds.map((price,k)=>price===null?'':row('',poultry[k].name+'舍',price+' 万',f.birds.some(b=>b.kind===k)?'<small>使用中</small>':refund('禽舍','shed',k,price))).join('')+
   f.beds.map((b,k)=>b.paid?row('','第'+(k+1)+'块地',b.paid+' 万',b.crop?'<small>使用中</small>':refund('菜地','bed',k,b.paid)):'').join('')
  return (ctx.food&&ctx.me.plot?btn('食堂采购 · 加价 30%',()=>ctx.food('kitchen'),'btn large'):'')+(ctx.me.plot?'<h3>存放的收成 · 普通收购</h3>'+(sales||note('收来的菜和捡到的蛋会放在这里，卖给收购商就能换金币。')):note('退房期间暂停生产，重新入住后恢复。'))+
   '<h3>农家物件 · 逐件退还</h3><small>按实付价退回 95%。已耗用的种子、饲料及自制饲料不能退。</small>'+stock
 }
 function show(target,message=''){
  const {farm:f,checkin,coins,plot}=ctx.me
  tab=plot?target:3
  ctx.clear()
  const menu=plot?'<div class="jobs">'+tabs.map((t,k)=>btn(t,()=>show(k),tab===k?'on':'','aria-pressed="'+(tab===k)+'"')).join('')+'</div>':''
  const scene=tab<=1?farmScene(ctx.view):''
  render('桃花自留地',`<div class="farm-body">${menu}${line('<small>北京时间 · '+checkin.today+'</small>',money(coins/10000))}${message?'<div class="farm-ok" role="status">'+esc(message)+'</div>':''}${scene}${[fields,barn,shop,store][tab](f,checkin.today)}</div>`)
 }
 show(start)
}


export function foodPanel(ctx,which='kitchen',hint=''){
 ctx.clear()
 const {me,button:b,open,act,money,esc}=ctx
 const {day,title,prices,yesterday,orders,thanks,expense,batch,next}=me.food
 const kitchen=which==='kitchen'
 const amount=n=>money(n/10000)
 const goodIcon=k=>k<crops.length?farmIcon('veg',k):farmIcon('egg',k-crops.length)
 const nav=(key,name)=>b(name,()=>ctx.food(key),which===key?'on':'')
 const titleBar=`<div class="jobs">${nav('kitchen','食堂采购')}${nav('market','今日行情')}${nav('book','园区账本')}</div>`
 const sell=(k,qty,price,label)=>{
  return b(label,()=>{
   const item=goods[k].name,verb=kitchen?'交给桂花食堂':'卖给收购商'
   const data=kitchen?{type:'deliver',k,qty,day,price}:{type:'farm',op:'sell',k,qty,day,price}
   open('确认交货',`<div class="detail"><h3>${item} × ${qty}</h3><p>${verb}，每份 ${price/10000} 万</p>
    <div class="line"><b>预计收入</b>${amount(qty*price)}</div></div>`+
    b('确认交货',()=>act(data,()=>ctx.food(which,'已交付'+item+' × '+qty+'，收入 '+(qty*price/10000)+' 万。')),'primary large')+
    b('返回查看',()=>ctx.food(which),'ghost large'),'order-check')
  },'btn')
 }
 function row(k,order){
  const stock=me.farm.produce[k],n=me.plot?Math.min(stock,order?.can??stock):0
  const price=order?.price??prices[k],delta=prices[k]-yesterday[k]
  const info=order?`本批可收 ${order.left} / 已放出 ${order.released}，全天 ${order.total} 份<br>我已供 ${order.mine} / ${order.limit} · 市价 ${prices[k]/10000} 万`:
   `${delta===0?'与昨日持平':(delta>0?'比昨日涨 ':'比昨日跌 ')+Math.abs(delta)/10000+' 万'} · 保底 ${goods[k].sale} 万`
  const status=!me.plot?'入住后可供货':order?.mine>=order?.limit?'今日已供满':order?.left===0?'本批已满':'暂无存货'
  return `<div class="farm-row">${goodIcon(k)}<div class="grow"><b>${goods[k].name}</b>　${amount(price)}
   <small>${info}<br>库存 ${stock} 份</small></div><div class="farm-actions">${n?(n>1?sell(k,1,price,'交 1 份'):'')+sell(k,n,price,'交 '+n+' 份'):'<small>'+status+'</small>'}</div></div>`
 }
 const head=`<div class="food-head"><small>${day}　·　北京时间</small><h3>${kitchen?esc(title):which==='book'?'园区收支公示':'八样时鲜，今日收购'}</h3>
 <p>${kitchen?'第 '+batch+' 批 · 下次放量 '+next+' · 比市价高 30%':which==='book'?'餐费和茶位费归院方，供货款归住户。':'每天零点换价，普通收购不限量。'}</p></div>`
 const thanksList=thanks.length?thanks.map(r=>`<p>「${esc(r.name)}」送来 ${goods[r.k].name} × ${r.qty}</p>`).join(''):'今天还在等第一份食材。'
 const body=kitchen?orders.map(o=>row(o.k,o)).join('')+`<div class="detail"><b>今日供货致谢</b>${thanksList}</div>`:
  which==='book'?`<div class="detail"><div class="line"><b>今天食堂餐费收入</b>${amount(me.dining.revenue)}</div>
  <div class="line"><b>累计食堂餐费收入</b>${amount(me.dining.totalRevenue)}</div>
  <div class="line"><b>今天食堂采购支出</b>${amount(expense)}</div>
  <div class="line"><b>累计棋牌室茶位收入</b>${amount(me.hall.earned)}</div></div><small>餐费、采购款和茶位费分开记录。院方收入不计入院长个人余额。</small>`:
  goods.map((_,k)=>row(k)).join('')
 open(kitchen?'桂花长者食堂':which==='book'?'园区账本':'花鸟农贸市场',`<div class="farm-body">${titleBar}${head}
 ${b('去食堂点餐',()=>ctx.dine(),'btn large')}
 ${hint?'<div class="farm-ok" role="status">'+esc(hint)+'</div>':''}
 <div class="line"><span>我的余额　${amount(me.coins)}</span>${b('刷新',ctx.reload,'ghost')}</div>
 ${body}${me.plot?b('回自留地',()=>ctx.farm(0),'ghost large'):''}</div>`,'food-'+which)
}
