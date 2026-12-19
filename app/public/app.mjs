import {diningPanel} from './dining.mjs'
import {chess} from './chess.mjs'
import {farm,farmCard,foodPanel} from './farm.mjs'
import {modules,styles,categories,kinds,decor,prices,palette,land,serviceNames,services,serviceCost,actions,quote,effects} from './catalog.mjs'
import {textAt} from './copy.mjs'
import {icon,scene} from './art.mjs'
import {parkView,resetPark,positionPark,keepMapPosition,locateVenue} from './park.mjs'
import {tour} from './commons.mjs'
import {market} from './market.mjs'
const $=s=>document.querySelector(s)
const app=$('#app'),sheet=$('#sheet')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const money=n=>`<span class="money"><i class="coin"></i>${n.toLocaleString('zh-CN',{maximumFractionDigits:4})} 万</span>`
// 令牌持久化到 localStorage：关页、重开浏览器都能自动进入，无需再输昵称与入住码
// 仍兼容读取 sessionStorage，避免本次升级把已登录的标签页踢下线
const readKey=()=>localStorage.getItem('peach-key')||sessionStorage.getItem('peach-key')||null
let me,people=[],pools=[],rev=0,page='map',inside=false,plot=1,choice=[1,0,5],tab=0,draft='',visiting=null,token=readKey(),busy=false,polling=false,timeout,seq=0,modalPage='',job=0
const mainFns=new Map(),popFns=new Map()
function button(label,fn,cls='btn',extra='',pop=false){
 const id=++seq
 ;(pop?popFns:mainFns).set(id,fn)
 return `<button type="button" data-x="${id}" class="${cls}" ${extra}>${label}</button>`
}
const pb=(...args)=>button(args[0],args[1],args[2],args[3],true)
for(const [el,fns] of [[app,mainFns],[sheet,popFns]]){
 el.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-x]')
  if(!b||busy)return
  fns.get(+b.dataset.x)?.()
 })
}
const rows=fn=>people.map(fn).join('')
const getPerson=id=>people.find(p=>p.id===id)
const who=p=>p.name?esc(p.name):'住户 '+p.id.slice(1)
// 服务实体类别：0 机器人，1 真人
const kindOf=mode=>mode<2?0:1
const owner=i=>people.find(p=>p.plot===i)
const cash=()=>money(me.coins/10000)
const badge=p=>`<span class="${p.online?'pill':'tag'}">${p.online?'在线':'离线'}</span>`
function open(title,html,kind=''){
 modalPage=kind
 sheet.innerHTML=`<div class="modalhead"><h2>${esc(title)}</h2>${pb('×',close,'close','aria-label="关闭"')}</div><div class="modalbody">${html}<div role="alert" class="error" id="modal-error"></div></div>`
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
}
function close(){modalPage='';sheet.close();popFns.clear()}
sheet.addEventListener('cancel',()=>{modalPage='';popFns.clear()})
sheet.addEventListener('click',e=>{if(e.target===sheet){const r=sheet.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()}})
function notify(s){
 if(sheet.open){$('#modal-error').textContent=s;$('#modal-error').scrollIntoView({block:'nearest'});return}
 clearTimeout(timeout);$('#notice').textContent=s;timeout=setTimeout(()=>$('#notice').textContent='',3200)
}
async function api(path,body={}){
 const headers={'content-type':'application/json'}
 const auth=path==='login'||path==='check'
 if(!auth&&token)headers.Authorization='Bearer '+token
 // 令牌同时写入请求体 key：部分反向代理会剥离 Authorization 头，仅靠请求头会导致登录后立刻 401
 const r=await fetch('/api/'+path,{method:'POST',headers,body:JSON.stringify(auth?body:{...body,visiting,key:token})})
 const data=await r.json()
 if(!r.ok){if(!auth&&r.status===401&&token)reset();throw Object.assign(new Error(data.error),{status:r.status})}
 if((path==='action'||path==='state')&&(!data?.me?.dining||!data.me.hall||!Array.isArray(data.people)))throw Error('存档回执不完整')
 return data
}
function assign(data){
 me=data.me;me.hall.now=data.serverTime;people=data.people;pools=data.pools||[];rev=data.rev
}
// 同一笔未确认付款始终沿用原请求号和存档版本。刷新时只核单，不自动付款。
let pendingMeal=null
function rememberMeal(order){
 pendingMeal=order
 try{
  if(order)sessionStorage.setItem('peach-meal',JSON.stringify({id:me.id,request:order.request}))
  else sessionStorage.removeItem('peach-meal')
 }catch{} // 浏览器可能禁用存储，页内重试仍使用内存中的请求号。
}
function reset(){
 rememberMeal(null);diningState={}
 token=null;me=null;visiting=null;people=[];pools=[];rev=0;inside=false;page='map';draft=''
 // 会话失效（401）或主动退出时，两处存储一并清除，确保不会残留旧令牌
 localStorage.removeItem('peach-key');sessionStorage.removeItem('peach-key');close();entry()
}
function enter(data){
 resetPark()
 assign(data);plot=me.plot||land.find(l=>!owner(l.id))?.id||1;page=me.plot?'home':'map';visiting=null;inside=false;render()
 let previous
 try{previous=JSON.parse(sessionStorage.getItem('peach-meal'))}catch{}
 if(previous){
  rememberMeal(null)
  if(previous.id===me.id&&previous.request){
   if(me.dining.receipt?.orderRequest===previous.request)showDining({tab:'receipt'})
   else notify('上次付款结果未确认，请先核对小票和收支记录。')
  }
 }
}
async function poll(){
 if(!token||busy||polling||!me)return
 const oldToken=token
 polling=true
 try{
  const data=await api('state')
  if(busy||oldToken!==token||data.rev<rev)return
  const newDay=data.me.checkin.today!==me.checkin.today
  const focused=modalPage.startsWith('tea-')?modalPage.slice(4):''
  const priorTable=me.hall?.rooms.find(t=>t.id===focused)
  const hallChanged=JSON.stringify(me.hall?.rooms)!==JSON.stringify(data.me.hall.rooms)||me.hall?.earned!==data.me.hall.earned
  const newMeal=newDay||me.dining.period!==data.me.dining.period
  const diningChanged=JSON.stringify(me.dining)!==JSON.stringify(data.me.dining)
  const foodChanged=JSON.stringify(me.food)!==JSON.stringify(data.me.food)
  const seats=person=>JSON.stringify(person.hall.rooms.filter(t=>[t.host,t.invite,t.guest].includes(person.id)).map(t=>[t.id,t.guest]))
  const changed=diningChanged||seats(me)!==seats(data.me)||newDay||JSON.stringify(data.people)!==JSON.stringify(people)||data.me.version!==me.version
  const edited=me.version!==data.me.version
  assign(data)
  if(sheet.open&&modalPage.startsWith('tea-')&&!['tea-form','tea-review'].includes(modalPage)){
   const key=modalPage.slice(4)
   const table=me.hall.rooms.find(t=>t.id===key)
   const clock=sheet.querySelector('.tea-clock')
   if(clock&&table)clock.textContent=Math.max(0,Math.ceil((table.until-me.hall.now)/1000))+' 秒'
   const top=sheet.scrollTop
   if((priorTable?JSON.stringify(priorTable)!==JSON.stringify(table):hallChanged)||edited){
    const seated=me.hall.rooms.find(t=>t.guest&&[t.host,t.guest].includes(me.id))
    showChess(key==='lobby'&&seated&&edited?seated.id:key)
    sheet.scrollTop=top
   }
  }
  if(sheet.open&&modalPage==='dining'&&(diningChanged||edited||changed)){
   if(newMeal||!me.plot){
    showDining()
    if(newMeal)notify('已换餐，菜单和待结餐单已刷新。')
   }else showDining(diningState,true)
  }
  if(sheet.open&&modalPage.startsWith('food-')&&(foodChanged||edited||hallChanged||diningChanged)){
   const top=sheet.scrollTop
   showFood(modalPage.slice(5));sheet.scrollTop=top
  }
  if(sheet.open&&modalPage==='order-check'&&(newDay||edited)){
   showFood('kitchen','订单或库存有变化，请核对后重新交货。')
  }
  if(sheet.open&&modalPage==='farm'&&(edited||newDay)){close();notify(newDay?'新的一天开始了，农活已刷新。':'家人更新了自留地，请重新打开。')}
  if(edited&&page==='edit'){close();goHome();notify('另一处已更新存档，已载入最新院落')}
  else if(changed){
   if(page==='edit'){
    if($('#online-count'))$('#online-count').textContent=onlineCount()
   }else{if(page==='map')keepMapPosition();render()}
   if(sheet.open&&modalPage==='people'){const top=sheet.scrollTop;popFns.clear();neighbors();sheet.scrollTop=top}
  }
  if($('.connection'))$('.connection').textContent=''
 }catch(e){if($('.connection'))$('.connection').textContent='连接中断，正尝试恢复…'}
 finally{polling=false}
}
async function payMeal(data){
 const signature=JSON.stringify(data)
 if(pendingMeal?.signature!==signature){
  rememberMeal({signature,request:crypto.randomUUID(),version:me.version})
 }
 const {request,version}=pendingMeal
 let reply
 try{
  reply=await api('action',{...data,request,version})
 }catch(e){
  if(!me)return
  // 网关可能改写响应。任何错误都先核单，不能仅凭状态码推断未扣款。
  try{reply=await api('state')}catch{}
  if(!me)return
  if(reply){assign(reply);render()}
  showDining(data.day===me.dining.day&&data.period===me.dining.period?diningState:{})
  if(pendingMeal&&reply&&e.status===400){
   rememberMeal(null);notify(e.message)
  }else if(pendingMeal)notify('尚未确认付款。可重试原单，已支付的订单不会重复扣款。')
  return
 }
 assign(reply);render()
 showDining(diningState)
}
async function act(data,callback){
 if(busy)return
 busy=true
 try{
  if(page==='map')keepMapPosition()
  if(data.type==='dine'&&data.op==='order')return await payMeal(data)
  const reply=await api('action',{...data,request:crypto.randomUUID(),version:me.version})
  // 同一版本的其他操作已成功，未送达的原单不可能再成交。
  if(pendingMeal?.version===me.version)rememberMeal(null)
  assign(reply);close();render();callback?.()
 }catch(e){
  if(e.status===409&&me){const info=await api('state');assign(info);close();goHome();if(data.type==='chess')showChess();if(data.type==='dine')showDining()}
  else if(data.type==='dine'){
   try{
    const before=me.dining
    assign(await api('state'));render()
    showDining(before.day===me.dining.day&&before.period===me.dining.period?diningState:{})
   }catch{}
  }
  else if(data.type==='deliver'||data.type==='chess'){
   try{assign(await api('state'));close();render();if(data.type==='deliver')showFood('kitchen');else showChess()}catch{}
  }
  notify(e.status?e.message:'暂时无法保存，请检查连接后重试')
 }finally{busy=false}
}
function entry(){
 mainFns.clear()
 app.innerHTML=`<div class="entry">
 <div class="entry-art">${scene([0,0,0],false,[],true)}</div>
 <div class="fall" aria-hidden="true">${Array.from({length:20},(_,i)=>`<i style="left:${(i*37)%100}%;animation-delay:-${i*.91}s;animation-duration:${8+i%7}s"></i>`).join('')}</div>
 <form class="ticket" id="login" method="post" autocomplete="off"></form>
 </div>`
 loginStep()
}
function loginStep(nickname='',ticket=null,message=''){
 const form=$('#login')
 const setup=ticket?.needsSetup
 const action=!ticket?'验证昵称':setup?'设置并入住':'进入养老院'
 const lead=!ticket?'一方小院，三两知己。':setup?'首次入住，请设置入住码。':'欢迎回来，请输入入住码。'
 form.parentElement.classList.toggle('code-entry',!!ticket)
 form.innerHTML=`<div class="crest"><img src="/flower.svg" alt=""></div>
 <h1>桃花养老院</h1><p class="lead">${lead}</p>
 ${!ticket?`<label>住户昵称<input id="nickname" name="nickname" maxlength="48" autocomplete="username" placeholder="输入白名单中的昵称" value="${esc(nickname)}"></label>`:`
 <div class="resident-name"><b>${esc(nickname)}</b><button type="button" class="link" id="switch-nickname">更换昵称</button></div>
 <label>${setup?'设置入住码':'入住码'}<input id="code" type="password" autocomplete="${setup?'new-password':'current-password'}" placeholder="${setup?'任意字符':'请输入入住码'}" aria-describedby="code-tip"></label>
 <small id="code-tip">${setup?'区分大小写，可使用任意字符。':'区分大小写。忘记入住码请联系院主。'}</small>
 ${setup?'<label>确认入住码<input id="confirm" type="password" autocomplete="new-password" placeholder="请再输入一次入住码"></label>':''}`}
 <div id="entry-error" class="error" role="alert">${esc(message)}</div>
 <button class="primary large" id="go" type="submit">${action}</button>
 <div class="entry-notes"><small>${ticket?'同组昵称共用一个入住码和同一份进度。':'每组仅发放一次 1,000 万金币，同组昵称共用入住码和进度。入住后，组内首个昵称会显示在园区。'}${setup?'忘记入住码请联系院主。':''}</small></div>`
 const error=$('#entry-error'),submit=$('#go'),change=$('#switch-nickname')
 const field=ticket?$('#code'):$('#nickname')
 const confirm=$('#confirm')
 if(change)change.onclick=()=>loginStep(nickname)
 field.focus()
 if(!ticket&&nickname)field.select()
 function reject(target,msg){
  error.textContent=msg
  target.focus()
  target.select()
 }
 form.onsubmit=async event=>{
  event.preventDefault()
  if(busy)return
  const nick=ticket?nickname:field.value.trim()
  if(!nick)return reject(field,'请先输入昵称')
  if(ticket){
   const code=field.value
   if(setup&&confirm.value!==code)return reject(confirm,'两次输入的入住码不同，请重新确认')
  }
  busy=true
  error.textContent=''
  submit.disabled=true
  if(change)change.disabled=true
  field.readOnly=true
  if(confirm)confirm.readOnly=true
  submit.textContent=ticket?'正在开门…':'正在验证…'
  try{
   if(!ticket){
    const check=await api('check',{nickname:nick})
    if(typeof check.needsSetup!=='boolean'||!check.challenge)throw new Error()
    loginStep(nick,check)
    return
   }
   const data=await api('login',{nickname:nick,challenge:ticket.challenge,code:field.value,...(setup?{confirm:confirm.value}:{})})
   token=data.token
   localStorage.setItem('peach-key',token);sessionStorage.removeItem('peach-key')
   enter(data)
   window.scrollTo(0,0)
  }catch(e){
   if(e.status===409||e.status===410){
    loginStep(nick,null,e.status===410?'验证已过期，请重新验证昵称。':'入住码状态已变化，请重新验证昵称。')
   }else{
    error.textContent=e.status&&e.message?e.message:'暂时连不上游戏，请稍后重试。'
    if(!ticket||e.status===403)field.select()
   }
  }finally{
   busy=false
   field.readOnly=false
   if(confirm)confirm.readOnly=false
   if(change)change.disabled=false
   submit.disabled=false
   submit.textContent=action
  }
 }
}
function onlineCount(){return people.filter(p=>p.online).length}
function nav(){
 const link=(k,s,fn,sel=false)=>button(icon(k)+s,fn,sel?'on':'')
 return `<header><div class="logo inline"><img src="/flower.svg" alt="">桃花养老院</div>
 <nav aria-label="主要功能">${link('map',modules.map,()=>goto('map'),page==='map')+link('home',modules.home,()=>me.plot?goto('home'):edit(),['home','edit'].includes(page))+link('people',modules.neighbors+'<span class="count" id="online-count">'+onlineCount()+'</span>',neighbors,page==='visit')+link('bell',modules.staff,()=>resident(()=>staff(0)))+link('store',modules.market,()=>resident(showMarket))}</nav>
 <div class="row hud">${cash()}${button(icon('profile')+esc(me.displayName),profile,'user','aria-label="紫罗兰入住证 · 个人资料与退出"')}</div></header><div class="connection" role="status"></div>`
}
function resident(fn){if(me.plot)fn();else notify('先挑选一块地，建好院子再来吧')}
function goto(where){
 close();visiting=null;page=where;inside=false
 if(where==='map')resetPark()
 if(me.plot)plot=me.plot
 render();window.scrollTo(0,0);poll()
}
function goHome(){goto(me.plot?'home':'map')}
function render(){
 if(!me)return
 mainFns.clear()
 const content=page==='map'?mapPage():page==='edit'?editPage():homePage()
 app.innerHTML=`<div class="shell${page==='map'?' park-shell':''}">${nav()}<div class="work">${content}</div></div>`
 if(page==='map')positionPark(plot)
 if($('#name'))$('#name').oninput=e=>{draft=e.target.value;$('.plaque b').textContent=draft.trim()||land[plot-1].name}
}
function placeCtx(){
 return {me,open,act,button:pb,dine:showDining,food:showFood,chess:showChess,visitPlace,reopen:showPlace,shop:showMarket,services:()=>staff(0),
  locate:k=>{
   close();locateVenue(k);render()
   $('.park-window').scrollIntoView({block:'center'})
  }
 }
}
// 到达公共设施：先向服务端要一条新的到达文案，再打开详情
async function visitPlace(i){
 if(i===undefined)return tour(placeCtx())
 if(busy||!me)return tour(placeCtx(),i)
 busy=true
 try{
  const reply=await api('action',{type:'arrive',place:i,request:crypto.randomUUID(),version:me.version})
  assign(reply)
 }catch(e){
  // 轮换失败不阻塞参观：沿用上一次索引（文案池会回落到第 0 条）
  if(e.status===401)return
 }finally{busy=false}
 tour(placeCtx(),i)
}
// 参加完活动后重新打开同一处，不再重复计为一次到达
function showPlace(i){tour(placeCtx(),i)}
function mapPage(){
 return parkView({me,people,plot,esc,button,money,visit,edit,visitPlace,home:goHome,onLot:i=>{plot=i;render()},
  sign:()=>act({type:'checkin'},()=>notify('签到成功，养老金 +10 万')),
  move:(to,diff)=>confirmMove(to,diff)})
}
// 搬家前必须二次确认：明确列出从哪搬到哪、补退多少，避免误触直接换地
function confirmMove(to,diff){
 const from=land[me.plot-1],target=land[to-1]
 const settle=diff>0?`需补地价差额 ${money(diff)}`:diff<0?`退还地价差额 ${money(-diff)}`:'两块地价格相同，无需补退'
 open('确认搬家',`<h3>${esc(from.name)} → ${esc(target.name)}</h3>
 <p>院名「${esc(me.name)}」、三件风格、庭院摆件、已聘服务和自留地全部原样跟随，只更换地皮。</p>
 <div class="line"><span>面积</span><b>${from.area} m² → ${target.area} m²</b></div>
 <div class="line"><span>地价结算</span>${settle}</div>
 <div class="line"><span>搬家手续费</span>不收取</div>
 <div class="line"><span>当前余额</span>${cash()}</div>
 ${pb('确认搬家',()=>act({type:'move',plot:to,price:diff},()=>{plot=to;close();notify('已搬到'+target.name)}),'primary large')}
 ${pb('再想想',()=>close(),'ghost')}`)
}
function edit(k=0){
 if(!me.plot&&owner(plot)){notify('这块地已经有人住了，请换一块');return}
 if(page!=='edit'){
  if(me.plot){plot=me.plot;choice=[...me.choice];draft=me.name}
  else if(!draft){choice=[1,0,5];draft=''}
 }
 page='edit';tab=Number.isInteger(k)?k:0;inside=tab===2;visiting=null
 render();window.scrollTo(0,0)
}
const combo=c=>c.map((s,k)=>decor[k][s]).join(' · ')
function stage(model,display,title,sub){
 return `<div class="stage"><div class="art">${scene(model,inside,display,true)}</div><div class="plaque"><b class="song">${esc(title)}</b><div class="meta">${sub}</div></div>
 <div class="views">${['看院子','进屋'].map((s,k)=>button(s,()=>{inside=!!k;if(page==='edit')tab=k?2:0;render()},inside===!!k?'on':'')).join('')}</div></div>`
}
function editPage(){
 const l=land[plot-1],cost=quote(me,choice,plot),left=me.coins/10000-cost
 const opts=styles.map((s,i)=>{
  const has=me.owned[tab].includes(i)
  return button(`<div class="line"><b><i class="chip" style="--swatch:${palette[i]}"></i>${s}</b>${choice[tab]===i?'<span class="check">✓</span>':''}</div><div class="line"><small>${decor[tab][i]}</small><span class="money">${has?'已购':prices[tab][i]+'万'}</span></div>`,()=>{choice[tab]=i;inside=tab===2;render()},'option '+(choice[tab]===i?'sel':''),`aria-pressed="${choice[tab]===i}"`)
 }).join('')
 return `<section class="board">${stage(choice,me.items,draft||l.name,l.name+'　'+l.area+' m² · 试搭')}
 <div class="boardline"><b>${combo(choice)}</b>${button(me.plot?'放弃修改':'换块地',goHome,'link')}</div></section>
 <section class="panel editor">
 <div class="line"><h2>芙蓉工坊</h2><span class="pill">${me.plot?'改造小院':'搭建小院'}</span></div>
 <input id="name" class="namefield" placeholder="给你的院落取个名字" aria-label="院落名称" maxlength="14" value="${esc(draft)}">
 <div class="toggle">${categories.map((s,i)=>button(s,()=>{tab=i;inside=i===2;render()},tab===i?'on':'')).join('')}</div>
 <div class="options">${opts}</div>
 <div class="checkout"><div class="line price"><span>${me.plot?'本次花费':'含地皮合计'}</span>${money(cost)}</div>
 ${button(left<0?'余额不足，请调整':me.plot?'保存改造':'确认入住',confirmBuild,'primary large',left<0?'disabled':'')}</div>
 </section>`
}
function confirmBuild(){
 if(!draft.trim()){notify('请先给院落取个名字');$('#name').focus();return}
 const cost=quote(me,choice,plot),l=land[plot-1]
 open('确认'+(me.plot?'改造':'入住'),`<h3>${esc(draft.trim())}</h3>
 <div class="detail"><div class="line"><span>${l.name}　${l.area} m²</span>${me.plot?'已购':money(l.cost)}</div>
 ${choice.map((s,k)=>`<div class="line"><span>${styles[s]} · ${decor[k][s]}</span>${me.owned[k].includes(s)?'已购':money(prices[k][s])}</div>`).join('')}</div>
 <div class="line"><b>本次支付</b>${money(cost)}</div><div class="line">剩余金币 ${money(me.coins/10000-cost)}</div>
 <small>${me.plot?'已购风格可随时免费换回。':'一人一处住宅；入住后可在园区点选空地搬家。'}</small>
 ${pb(me.plot?'保存并应用':'支付并入住',()=>act({type:'build',choice,plot,name:draft,price:cost},()=>{goHome();notify('已保存到「'+me.name+'」')}),'primary large')}`)
}
function homePage(){
 const p=getPerson(visiting||me.id)
 if(!p?.plot){page='map';visiting=null;return mapPage()}
 const l=land[p.plot-1],selves=!visiting
 const visitors=p.visitors.map(getPerson).filter(Boolean)
 const peopleHere=visitors.map(who).join('、')
 const last=p.shared&&p.shared.time>(p.event?.time||0)?p.shared:p.event
 const work=p.staff.map((mode,j)=>mode<0?'':`<span class="pill">${serviceNames[mode]}${services[j]}</span>`).join('')
 return `<section class="board">${stage(p.choice,p.display,p.name,l.name+'　'+l.area+' m²')}
 <div class="boardline"><div class="row">${badge(p)}<b>${l.name}　${l.area} m²</b></div>
 ${selves?button(icon('edit')+' 改院名',rename,'btn'):button('回到自己家',goHome,'btn')}</div>
 ${peopleHere?`<div class="detail"><div class="inline">${icon('people')} 正在做客 · ${peopleHere}</div></div>`:''}
 ${selves?townLinks():''}
 ${farmCard(p,me,button,showFarm)}
 </section>
 <section class="panel"><div class="line"><h2>${selves?modules.home:modules.neighbors}</h2><span class="pill">${selves?'已自动保存':'只读参观'}</span></div>
 <h3 style="overflow-wrap:anywhere">${who(p)}</h3>
 ${p.ownerName?`<div class="park-name">${icon('profile')}<span>主人　<b>${esc(p.ownerName)}</b></span></div>`:''}
 <div class="detail">${p.choice.map((s,k)=>`<div class="line"><span>${kinds[k]}</span><b>${styles[s]} · ${decor[k][s]}</b></div>`).join('')}</div>
 ${selves?button(icon('edit')+' 改造小院',()=>edit(inside?2:0),'primary large'):button('逛逛其他邻居',neighbors,'primary large')}
 <div class="divider"></div>
 <div class="line"><h3>${modules.staff}</h3>${selves?button('管理服务',()=>staff(0),'link'):''}</div>
 ${work?`<div class="chips">${work}</div>`:'<p class="hint">暂未聘请服务人员</p>'}
 ${last?`<div class="detail"><b>${serviceNames[last.mode]}${services[last.job]} · 最近服务</b><small>${last.source&&getPerson(last.source)?'与「'+who(getPerson(last.source))+'」共享。':''}${serviceText(last)}</small></div>`:''}
 <div class="line"><h3>庭院摆件 · ${p.display.length} / 5</h3>${selves?button('挑选摆件',showMarket,'link'):''}</div>
 </section>`
}
function townLinks(){
 const room=me.hall.rooms.find(t=>t.host===me.id||t.guest===me.id)
 const invite=me.hall.rooms.some(t=>t.invite===me.id)
 const title=room?(room.guest?'返回棋局':'等待棋友'):invite?'棋友邀约':'五子棋'
 const waiting=me.dining.invites.length
 return '<div class="town-links">'+button(waiting?'饭局请柬 '+waiting+'<i class="tea-dot"></i>':'桂花食堂',()=>showDining(waiting?{tab:'invite'}:{}))+button('今日行情',()=>showFood('market'))+button(title+(invite||room?'<i class="tea-dot"></i>':''),()=>showChess())+'</div>'
}
function townContext(){
 return {me,people,button:pb,open,esc,act,money,clear:()=>popFns.clear(),dine:showDining,food:showFood,chess:showChess,farm:showFarm,
  reload:async()=>{const key=modalPage;await poll();if(sheet.open&&modalPage===key)showFood(key.slice(5))}}
}
function showChess(id='',point=null){
 const top=sheet.scrollTop
 chess(townContext(),id,point)
 if(point!==null)sheet.scrollTop=top
}
let diningState={}
function showDining(state={},keep=false){
 const y=sheet.scrollTop
 let warning=''
 if(pendingMeal){
  if(me.dining.receipt?.orderRequest===pendingMeal.request){
   rememberMeal(null)
   state={tab:'receipt'};keep=false
  }else if(me.version!==pendingMeal.version){
   // 例如另一端已领取基础餐，覆盖了上次小票。不能用新版本重付旧单。
   rememberMeal(null)
   state={};keep=false
   warning='存档已更新，已停止重试。请先核对小票和收支记录。'
  }
 }
 diningState=state
 diningPanel(townContext(),state)
 if(keep)sheet.scrollTop=y
 if(warning)notify(warning)
}
function showFood(which,hint){foodPanel(townContext(),which,hint)}
function showFarm(tab=0){
 farm({food:showFood,get me(){return me},get view(){return getPerson(me.id)?.farm},button:pb,esc,money,open,act,clear:()=>popFns.clear()},tab)
}
function showMarket(){market({farm:()=>showFarm(2),get me(){return me},get people(){return people},button:pb,esc,money,open,act,close,notify})}
function rename(){
 open('院落取名',`<label class="stack">院落名称<input id="rename" maxlength="14" value="${esc(me.name)}"></label><small>最多 14 个字，院名会显示在桃花园区和丁香邻里中。</small>${pb('保存院名',()=>act({type:'rename',name:$('#rename').value},()=>notify('已更换门牌')),'primary large')}`)
}
function neighbors(){
 const others=people.filter(p=>p.id!==me.id).sort((a,b)=>Number(b.online)-Number(a.online)||a.id.localeCompare(b.id))
 open(modules.neighbors,`<div class="between"><span class="meta">在线含自己 · ${onlineCount()} 人</span><span class="meta">已入住 ${people.filter(p=>p.plot).length} / 30</span></div>
 <a class="btn second" href="/" rel="noopener" target="_blank">新开一个窗口，登录另一位住户</a>
 <div>${others.map(p=>`<div class="sheetline"><span class="badge">${icon(p.plot?'home':'profile')}</span><div class="grow"><h3>${who(p)}　${badge(p)}</h3>
 <small>${p.plot?(p.ownerName?'主人 '+esc(p.ownerName)+' · ':'')+land[p.plot-1].name+' · '+combo(p.choice):'正在选地搭建'}</small>
 ${p.plot?`<div class="meta">已聘 ${p.staff.filter(n=>n>=0).length} 种服务，摆放 ${p.display.length} 件</div>`:''}
 </div>${p.plot?pb('串门',()=>visit(p.id)):''}</div>`).join('')||'<p class="empty">还没有邻居来报到。<br>在新标签页登录另一组昵称，就能互相串门。</p>'}</div>`,'people')
}
function visit(id){
 close();visiting=id;page='visit';inside=false;render();window.scrollTo(0,0);poll()
}
// 退还给系统：按实际支付价退款，每件单独扣 5% 交易税
const refundWan=base=>base*9500/10000
function askRefund(title,parts,base,data,done){
 open('退还给系统',`<h3>${esc(title)}</h3>
 <div class="detail">${parts.map(([k,v])=>`<div class="line"><span>${esc(k)}</span>${money(v)}</div>`).join('')}
 <div class="line"><span>交易税（5%）</span>${money(base*500/10000)}</div>
 <div class="line"><b>实际退款</b>${money(refundWan(base))}</div></div>
 ${['land','house'].includes(data.kind)?'<small>摆件退回仓库，自留地保留并暂停生产。等待中的棋桌会免费撤桌，进行中的棋局请先下完或认输。</small>':'<small>确认后将移除本件资产，款项直接到账。</small>'}
 ${pb('确认退还',()=>act(data,()=>notify(done)),'primary large')}${pb('再想想',close,'ghost large')}`)
}
function refundPanel(){
 const rows=[]
 if(me.plot){
  const plotCost=land[me.plot-1].cost
  const parts=[[land[me.plot-1].name,plotCost],...me.choice.map((n,k)=>[decor[k][n],prices[k][n]])]
  const house=parts.reduce((s,[,v])=>s+v,0)
  rows.push(`<div class="sheetline"><div class="grow"><h3>整院退还</h3><small>地皮 + 当前三件风格，逐件计税。自留地保留、暂停生产</small></div>${pb('退还',()=>askRefund('整院退还',parts,house,{type:'refund',kind:'house'},'已退房，款项已入账'),'btn')}</div>`)
  rows.push(`<div class="sheetline"><div class="grow"><h3>只退地皮</h3><small>保留已购风格和自留地，生产暂停</small></div>${pb('退还',()=>askRefund('只退地皮',[[land[me.plot-1].name,plotCost]],plotCost,{type:'refund',kind:'land'},'已退还地皮'),'btn')}</div>`)
 }
 for(const [k,list] of me.owned.entries())for(const n of list){
  const used=!!me.plot&&me.choice[k]===n
  rows.push(`<div class="sheetline"><div class="grow"><h3>${esc(decor[k][n])}</h3><small>${kinds[k]}${used?' · 使用中，需先换一套':''}</small></div>${pb('退还',()=>askRefund(decor[k][n],[[kinds[k],prices[k][n]]],prices[k][n],{type:'refund',kind:'style',category:k,style:n},'已退还'+decor[k][n]),'btn',used?'disabled':'')}</div>`)
 }
 for(const [j,list] of me.hired.entries())for(const m of list){
  const cost=serviceCost(j,m)
  rows.push(`<div class="sheetline"><div class="grow"><h3>${serviceNames[m]}${services[j]}</h3><small>${me.staff[j]===m?'使用中，退后该工种无人服务':'未在使用'}</small></div>${pb('退还',()=>askRefund(serviceNames[m]+services[j],[['聘请费用',cost]],cost,{type:'refund',kind:'service',job:j,mode:m},'已退还'+serviceNames[m]+services[j]),'btn')}</div>`)
 }
 return rows.length?`<h3>退还给系统</h3><div>${rows.join('')}</div><small>按实际支付价退款，每件收取 5% 交易税。摆件请到${modules.market}的仓库退还。</small>`:''
}
function profile(){
 open('紫罗兰入住证',`<div class="detail">
 <div class="line"><b>${esc(me.displayName)}　${me.gender}</b><small>住户 ${me.id.slice(1)}</small></div>
 <div class="line">${me.plot?esc(me.name):'尚未入住'}${cash()}</div></div>
 ${me.farm?pb('自留地仓房 · 农家物件退还',()=>showFarm(3),'btn'):''}
 ${refundPanel()}
 <h3>金盏花账本</h3><div>${me.logs.map(s=>`<div class="sheetline"><span class="compact">${esc(s)}</span></div>`).join('')}</div>
 <small>已确认的变更保存在服务器上，同组昵称共享进度。未确认的试搭会在退出时取消。</small>
 ${pb('退出并换个昵称',async()=>{busy=true;try{await api('exit')}catch{}finally{busy=false;reset()}},'ghost large')}`)
}
function staff(j=0){
 job=j
 const active=me.staff[j]
 // 定数由服务端给出：每个工种机器人 5 个、真人 5 个；独享占 1 个，共享 3 户共用 1 个
 const cap=pools[j]||[{units:0,cap:5,solo:0,share:0,seats:3},{units:0,cap:5,solo:0,share:0,seats:3}]
 const usedOf=m=>cap[kindOf(m)].units
 // 规则（几户共用 1 个实体）+ 本款当前户数；池占用 units 是独享与共享合计，不是本款单独占用
 const ruleOf=m=>{const c=cap[kindOf(m)];return m%2===0?(c.seats??3)+' 户共用 1 个 · 现 '+c.share+' 户在用':'1 户独占 1 个 · 现 '+c.solo+' 户在用'}
 // 是否还有名额由服务端判定（已排除自己当前占用的位置），前端只负责显示
 const leftOf=m=>me.avail?.[j]?.[m]??true
 const shared=(me.crew?.[j]||[]).map(getPerson).filter(Boolean)
 const over=me.over||[]
 open(modules.staff,`<div class="line"><small>一次聘请，长期可用</small>${cash()}</div>
 ${over.length?`<p class="accent" role="alert">你占用的「${over.map(o=>o.label).join('、')}」已超出园区定数，请先退还。</p>${over.map(o=>pb('退还'+o.label,()=>act({type:'refund',kind:'service',job:o.job,mode:o.mode},()=>notify('已退还'+o.label)),'primary large')).join('')}`:''}
 <div class="jobs">${services.map((s,i)=>pb(s,()=>staff(i),i===j?'on':'')).join('')}</div>
 <div class="detail"><div class="line"><b>${services[j]} · ${actions[j]}</b>${active>=0?'<span class="pill">'+serviceNames[active]+'</span>':'未聘请'}</div>
 ${active>=0?`<small>${active%2===0?'与你共用同一个'+(active<2?'机器人':'真人')+' · '+(shared.length?shared.map(who).join('、'):'目前只有你'):'只为你的院落提供服务'}</small>${pb(actions[j],()=>act({type:'call',job:j},()=>serviceResult(j)),'primary')}`:''}
 </div>
 <div class="tiles">${serviceNames.map((s,m)=>{
  const has=me.hired[j].includes(m)
  const full=active!==m&&!leftOf(m)
  return pb(`<div class="inline">${icon(m<2?'robot':'profile')}<b>${s}</b></div>
  <small>${ruleOf(m)}　${kindOf(m)?'真人':'机器人'}池已占 ${usedOf(m)} / ${cap[kindOf(m)].cap} 个</small>
  <div>${active===m?'使用中':full?'名额已满':has?'免费切换':money(serviceCost(j,m))}</div>`,()=>confirmService(j,m),'option '+(active===m?'sel':''),active===m||full?'disabled':'')
 }).join('')}</div>
 <small>真人由游戏角色扮演。园区服务有定数：每个工种只有 5 台机器人、5 名真人；独享独占 1 个，共享最多 3 户共用 1 个。共享时一户呼叫，同组住户一起收到本次服务；独享只服务你家。每个工种同时使用一款，可免费切回已聘款。</small>`)
}
function confirmService(j,m){
 const price=me.hired[j].includes(m)?0:serviceCost(j,m)
 open('确认聘请',`<h3>${serviceNames[m]}${services[j]}</h3>
 <p>${actions[j]} · ${m%2===0?'与选择同款的其他住户共同使用':'专属你的院落'}</p>
 <div class="line">一次支付 ${money(price)}</div><div class="line">当前余额 ${cash()}</div>
 ${pb('确认使用',()=>act({type:'hire',job:j,mode:m},()=>staff(j)),'primary large',price*10000>me.coins?'disabled':'')}
 ${pb('返回选择',()=>staff(j),'ghost')}`)
}
// 服务文案：优先用服务端轮换下发的索引，老存档没有 copy 字段时回落原有文案
const serviceText=ev=>Number.isInteger(ev?.copy)?textAt('s'+ev.job,ev.copy):effects[ev.job]
function serviceResult(j){
 const peers=(me.crew?.[j]||[]).map(getPerson).filter(Boolean)
 open(serviceNames[me.staff[j]]+services[j],`<div class="detail"><div class="inline"><span class="badge">${icon(['bell','home','store','tree','map'][j])}</span><b>${serviceText(me.event)}</b></div></div>
 ${peers.length?'<small>本次服务也送到了 '+peers.map(who).join('、')+'。</small>':''}
 ${j===0?`<p>今日安排　庭院品茶、到邻居家串门、傍晚逛海棠集市。</p>`:''}
 ${pb(['去串门','查看我的庭院','进屋享用','去看花','前往桃花园区'][j],()=>{if(j===0)neighbors();else{goto(j===4?'map':'home');inside=j===2;render()}},'primary large')}
 ${pb('返回百合服务',()=>staff(j),'ghost')}`)
}
async function start(){
 try{
  if(token){enter(await api('state'));return}
 }catch(e){if(token&&e.status!==401)notify('上次连接中断，请重新进入')}
 entry()
}
start()
let beats=0
setInterval(()=>{if(!document.hidden||++beats%4===0)poll()},2400)
document.addEventListener('visibilitychange',poll)
window.addEventListener('pageshow',poll)
