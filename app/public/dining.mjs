import {goods,mealPeriods,teaSnacks,localDishes} from './catalog.mjs'
import {mealStory} from './dining-copy.mjs'

function mealBowl(period){
 const broth=['#a5ced2','#fffbeb','#ffc059','#b46832'][period]
 const topping=['','<path d="M27 40q6-9 13-5t14 1q9-2 14 5" stroke="#ead9b7" fill="none"/>',
 '<path d="M15 44Q18 29 29 32Q42 14 57 30Q78 26 83 44" fill="#ffda7d"/><path stroke="#ef9143" stroke-width="4" d="M32 36l6-1m14-4l4 1m-9 10l4 1m17-6l4 3"/>',
 '<path d="M22 43q9-10 24 0t29-1M27 39q12-10 27 1t18-1M31 35q8-7 25 1t11-7l-1-12m-5 18l1-18" stroke="#ffe4a0" stroke-width="2" fill="none"/><path stroke="#4b3223" stroke-width="3" d="M49 18L96 4M50 21L97 10"/>'][period]
 return `<svg aria-hidden="true" viewBox="0 0 104 86"><ellipse cx="49" cy="78" rx="38" ry="5" fill="#451c2355"/>
 <path stroke="#fff6db" stroke-width="2" stroke-linecap="round" fill="none" opacity=".65" d="M28 24c6-6-7-9 0-17m11 13c6-6-6-9 0-16"/>
 <rect x="32" y="68" width="34" height="9" rx="4" fill="#f5dbae"/>
 <path fill="#ffedca" d="M6 43Q12 75 49 74T92 43"/><ellipse cx="49" cy="43" rx="43" ry="11" fill="#fff7dc"/>
 <ellipse cx="49" cy="43" rx="38" ry="8" fill="${broth}"/>${topping}
 ${period>1?'<path d="M30 42l5 2m22-5l4-2m-19 2l3-4m18 8l5 1" stroke="#5e883e" stroke-width="4"/>':''}
 <path fill="none" stroke="#32685d" stroke-width="3" d="M10 51Q50 68 88 51M22 62Q50 72 76 62"/></svg>`
}

export function diningPanel(ctx,state={}){
 ctx.clear()
 const {me,people,esc,money,button:b,act}=ctx
 const {day,period,specials,basicTaken,invites,receipt}=me.dining
 const menu=mealPeriods[period],cash=n=>money(n/10000)
 // 领取基础餐或赴约只切换小票，原餐单仍对应点菜时的日期和餐次。
 if(state.day&&(state.day!==day||state.period!==period))state={tab:state.tab==='receipt'?'receipt':'main'}
 const {tab='main',lines=[],guests=[]}=state
 const go=(patch,keep=false)=>ctx.dine({...state,...patch},keep)
 const submit=data=>act({type:'dine',day,period,...data},()=>{
  if(data.op==='order')ctx.dine({tab:'receipt'})
  else go({tab:'receipt',day,period})
 })
 const qty=lines.reduce((v,l)=>v+l.qty,0),total=lines.reduce((v,l)=>v+l.price*l.qty,0)
 const names=list=>list.map(esc).join('、')
 const items=list=>list.map(([n,q])=>esc(n)+' × '+q).join('、')
 const head=`<div class="meal-head"><div><small>${day.slice(5)}　·　北京时${menu.hours}</small>
  <h3>${menu.name} · ${menu.basic}</h3><span>${me.plot?'每户免费一份，随意来吃':'入住后就能点餐'}</span></div>${mealBowl(period)}</div>`
 const buyers=people.filter(p=>p.plot&&p.id!==me.id)
 const stock=i=>specials.find(s=>s.i===i)?.left??0
 const shortage=lines.some(l=>l.group==='local'&&l.qty>stock(l.i))
 const invalid=guests.some(id=>!buyers.some(p=>p.id===id))
 function row(group,i,detail=''){
  const [name,price]=group==='local'?[localDishes[i].name,localDishes[i].price]:(group==='main'?menu.items:teaSnacks)[i]
  const match=l=>l.group===group&&l.i===i
  const n=lines.find(match)?.qty??0
  const max=group==='local'?Math.min(99,stock(i)):99
  const step=(delta)=>{
   const next=n+delta
   const updated=n?lines.map(l=>match(l)?{...l,qty:next}:l).filter(l=>l.qty):[...lines,{group,i,price,qty:next}]
   go({lines:updated,tab:updated.length?tab:group},true)
  }
  const control=(d,disabled)=>b(d<0?'−':'＋',()=>step(d),'meal-step','aria-label="'+(d<0?'减少':'增加')+name+'"'+(disabled?' disabled':''))
  return `<div class="meal-row"><div class="between"><div class="grow"><b>${name}</b><div>${cash(price)}<small> / 份</small></div></div>
  ${me.plot&&((max&&!(group==='local'&&!period))||n)?'<div class="meal-qty">'+control(-1,!n)+'<b>'+n+'</b>'+control(1,n>=max)+'</div>':''}</div>
  ${n>max?'<p class="accent">只剩 '+max+' 份，请减量。</p>':''}${detail}</div>`
 }
 function special(s){
  const missing=s.missing.filter(([,n])=>n).map(([k,n])=>goods[k].name+' × '+n).join('、')
  const note=s.left?'余 '+s.left+' 份 · 本锅来自 '+names(s.homes):'等待开锅 · 还差 '+missing
  return row('local',s.i,'<small class="meal-local">'+note+'</small>')
 }
 function table(){
  const select=p=>{
   const on=guests.includes(p.id)
   return b((on?'✓ ':'')+esc(p.name),()=>go({guests:on?guests.filter(id=>id!==p.id):guests.concat(p.id)},true),on?'btn':'ghost','aria-pressed="'+on+'"')
  }
  const warning=shortage?'限定菜余量变了，请调整份数。':me.coins<total?'余额不足，请减少份数。':invalid?'邻居已离开，请重新选客。':''
  return `<h3>核对餐单 · ${qty} 份</h3>${lines.map(l=>row(l.group,l.i)).join('')}
   <div class="meal-note">${cash(me.coins)} 余额 · 合计 ${cash(total)}${me.coins>=total?'<br>结账后还剩 '+cash(me.coins-total):''}</div>
   <h3>请邻居同桌${guests.length?' · 已选 '+guests.length+' 户':''}</h3>
   <small>${buyers.length?'不选就是自己吃。大家分享这一桌，份数和总价不变。请柬 24 小时内有效，客人免费赴约。':'还没有邻居入住，先自己享用吧。'}</small>
   <div class="meal-friends">${buyers.map(select).join('')}${guests.length?b('清空邀请',()=>go({guests:[]},true),'link'):''}</div>
   <p class="accent">${warning||'确认即用餐，餐费计入园区账本，不能退单。'}</p>
   ${b('确认支付 '+total/10000+' 万',()=>submit({op:'order',lines,total,guests}),'primary large',warning?'disabled':'')}
   ${b('继续点餐',()=>go({tab:state.back||'main'}),'ghost large')}`
 }
 function ticket(){
  const r=receipt
  return `<div class="meal-paper"><small>桂花食堂　·　${r.day} ${mealPeriods[r.period].name}</small>
   <h3>${r.host?esc(r.host)+' 请客':r.basic?'免费享用':'已结账'}</h3><p>${items(r.items)}</p>
   ${r.guests?.length?'<p>已邀请 '+names(r.guests)+'</p>':''}
   ${r.sources?.length?'<small>食材来自 '+names(r.sources)+'</small>':''}
   <div class="between"><b>实付 ${cash(r.total)}</b><small>余额 ${cash(me.coins)}</small></div>
   <p class="meal-note">${mealStory(r)}</p></div>
   ${b('回到菜单',()=>go({tab:'main'}),'primary large')}`
 }
 function inbox(){
  if(!invites.length)return '<p class="meal-note">暂时没有请柬。点好菜，在结账时就能请邻居来吃饭。</p>'
  return invites.map(g=>`<div class="meal-paper"><h3>${esc(g.host)} 请你吃饭</h3>
   <p>${items(g.items)}</p><small>请在北京时间 ${new Date(g.until+28800000).toISOString().slice(5,16).replace('T',' ')} 前赴约</small>
   ${b('免费赴约',()=>submit({op:'attend',ticket:g.id}),'primary large',me.plot?'':'disabled')}</div>`).join('')
 }
 const body=()=>{
  if(tab==='check')return table()
  if(tab==='receipt'&&receipt)return ticket()
  const links=[['main',menu.name],['local','限定'],['snack','茶点'],['invite','请柬'+(invites.length?' '+invites.length:'')]]
  const nav=links.map(([key,label])=>b(label,()=>go({tab:key}),tab===key?'on':'','aria-pressed="'+(key===tab)+'"')).join('')
  const basic=me.plot?b(basicTaken?'这餐已领过':'免费领'+menu.basic,()=>submit({op:'basic'}),'btn',basicTaken?'disabled':''):''
  const detail=tab==='invite'?inbox():tab==='local'?
   '<small>'+(period?'邻居送货，凑齐就开锅。今天的菜今天吃完。':'早上五点开始供应，夜里可以先送货。')+'</small>'+specials.map(special).join(''):
   tab==='snack'?'<small>全天供应，随时来坐坐。</small>'+teaSnacks.map((_,i)=>row('snack',i)).join(''):
   '<div class="between"><b>'+menu.basic+' · 免费</b>'+basic+'</div><small>不来吃也没关系，不会扣钱。'+(period?'加菜按份收费。':'夜里另有七样茶点。')+'</small>'+menu.items.map((_,i)=>row('main',i)).join('')
  return `${head}<div class="meal-tabs">${nav}</div>${detail}
   <div class="between">${b('食堂采购',()=>ctx.food('kitchen'),'link')}${receipt?b('上次小票',()=>go({tab:'receipt'}),'link'):''}${b('园区账本',()=>ctx.food('book'),'link')}</div>
   ${qty?'<div class="meal-bar"><div><small>共 '+qty+' 份</small><br>'+cash(total)+'</div>'+b('结账 / 请客',()=>go({tab:'check',back:tab}),'primary')+'</div>':'<small>余额 '+cash(me.coins)+'</small>'}`
 }
 ctx.open('桂花长者食堂','<div class="meal">'+body()+'</div>','dining')
}
