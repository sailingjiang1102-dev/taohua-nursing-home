import {districts,modules,land,styles,decor,prices,moveQuote} from './catalog.mjs'
import {scene,icon} from './art.mjs'
import {landscape} from './park-landscape.mjs'
import {hall} from './park-hall.mjs'
import {buildings,nearby,pinnedCard} from './commons.mjs'
import {courts} from './park-courts.mjs'
import {fronts} from './park-fronts.mjs'
import {width,height,districtsX,spots,venues,marks} from './park-layout.mjs'

// All path and water names share the same coordinate system as the panorama.
const landmarks=marks.map(([name,x,y,kind=''])=>`<span class="park-mark ${kind}" style="left:${x/width*100}%;top:${y/height*100}%">${name}</span>`).join('')
let guide=false
const imgURL=(vb,content)=>URL.createObjectURL(new Blob([
 `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">${content}</svg>`
],{type:'image/svg+xml'}))
const houses=[]
let background
const house=i=>houses[i]??=imgURL('180 10 600 375',window.peachHouse(i))
const lotNo=i=>String(i).padStart(2,'0')
function grounds(){
 // Keep clearings, wooden gates and flower beds below every interactive house.
 let state=97
 const rand=()=>((state=state*48271%2147483647)/2147483647)
 const brush=(x,y,i)=>{
  let fill=['#739f56','#648f5a','#709f6d'][i],leaf=['#9abe68','#87b56d','#95bd77'][i]
  let c=`<g transform="translate(${x} ${y})"><ellipse rx="28" ry="6" fill="#324c412a"/>`
  for(let j=-1;j<=1;j++){
   const r=Math.round(9+rand()*7)
   c+=`<circle cx="${j*12}" cy="${-r+2}" r="${r}" fill="${fill}"/><circle cx="${j*12-2}" cy="${-r-1}" r="${r-2}" fill="${leaf}"/>`
  }
  for(let j=0;j<8;j++){
   c+=`<circle cx="${Math.round(rand()*37)-19}" cy="${-Math.round(4+rand()*14)}" r="${j%2?2.6:3.7}" fill="${j%3?['#f59b8b','#ffd569','#b4b6ed'][i]:'#fff6d3'}"/>`
  }
  return c+'</g>'
 }
 const fence=`<g id="parkFieldRail" fill="#edd09b" stroke="#ad845e" stroke-width="1.6"><path d="M-39-12h78v6h-78z"/><path d="M-32 0v-20l4-4 4 4V0Zm28 0v-20l4-4 4 4V0Zm28 0v-20l4-4 4 4V0Z"/><path d="M-38-12h76" stroke="#fff3cc" stroke-width="2"/></g>`
 return `<defs>${fence}</defs>`+spots.map(({region,x,y},i)=>{
  const w=75+Math.round(i*.48),r=43+Math.round(i*.27)
  const colors=[['#c1d989','#d4e69f'],['#b3d889','#c3e1a3'],['#b0d8a0','#c4e2ae']][region]
  let details=''
  for(let k=0;k<12;k++){
   const a=rand()*Math.PI*2,dx=Math.round(Math.cos(a)*w*(.59+.4*rand())),dy=Math.round(Math.sin(a)*r*(.51+.4*rand()))
   details+=`<path d="M${dx} ${dy}l-3-5m3 5 2-6m-2 6 6-3" fill="none" stroke="${k%2?'#8bb964':'#f0efb0'}" stroke-width="2" stroke-linecap="round" opacity=".88"/>`
  }
  const dir=i%2?1:-1
  return `<g transform="translate(${x} ${y})"><ellipse cy="10" rx="${w+5}" ry="${r+1}" fill="#6b9c602e"/>
  <ellipse cy="6" rx="${w+5}" ry="${r+1}" fill="${colors[0]}"/><ellipse cy="3" rx="${w}" ry="${r}" fill="${colors[1]}" opacity=".73"/>
  ${details}<g transform="translate(${dir*42} -19) rotate(${dir*10})"><use href="#parkFieldRail"/></g>
  ${brush(-dir*(w-15),28,region)}
  ${i%3===1?brush(dir*(w-6),16,region):''}
  </g>`
 }).join('')
}
function picture(){
 if(!background)background=imgURL(`0 0 ${width} ${height}`,landscape()+grounds()+courts()+fronts()+hall())
 return background
}
const priceMin=prices.reduce((total,list)=>total+Math.min(...list),0)
let region=-1
let pinned=null
export function locateVenue(i){
 pinned=i
 region=venues[i].region
 guide=false
 lastScroll=null
}
let lastScroll=null
export function resetPark(){
 pinned=null
 guide=false
 region=-1
 lastScroll=null
}
export function parkView(ctx){
 const {me,people,plot,esc,button,money,onLot,visit,edit,home,sign,move}=ctx
 const occupied=people.filter(p=>p.plot).sort((a,b)=>a.plot-b.plot)
 const owners=new Map(occupied.map(p=>[p.plot,p]))
 const l=land[plot-1],p=owners.get(plot)
 // 已入住住户点选空地：显示搬家差额（搬贵补、搬便宜退，不收手续费）
 const moveBox=()=>{
  const diff=moveQuote(me.plot,plot),mine=land[me.plot-1]
  const afford=diff<=0||me.coins>=diff*10000
  const cost=diff>0?`需补地价差额 ${money(diff)}`:diff<0?`退还地价差额 ${money(-diff)}`:'两块地价格相同，无需补退'
  return `<div class="detail"><div class="line"><span>你现在住</span><b>${esc(mine.name)}</b></div>
 <div class="line"><span>搬到这里</span><b>${esc(l.name)}</b></div>
 <div class="line"><span>地价差额</span>${cost}</div></div>
 ${button(afford?'搬到这里':'金币不足，无法搬家',()=>move(plot,diff),'primary large',afford?'':'disabled')}
 <small>院名、风格、摆件和服务全部原样跟随，搬家不收手续费。</small>
 ${button('定位我的小院',()=>focusLot(me.plot),'btn large')}`
 }
 const landlord=person=>esc(person.ownerName||(person.id===me.id?me.displayName:'住户 '+person.id.slice(1)))
 const makeDetail=person=>`${esc(person.name)} · 主人 ${landlord(person)}`
 const select=(i,remember=true)=>{
  pinned=null
  const current=document.querySelector('.park-window')
  lastScroll=remember&&current?{x:current.scrollLeft,y:current.scrollTop}:null
  if(region>=0)region=spots[i-1].region
  onLot(i)
  if(remember&&matchMedia('(max-width:680px)').matches){
   const detail=document.querySelector('.plot-detail')
   if(detail.getBoundingClientRect().bottom>innerHeight-85)detail.scrollIntoView({block:'nearest'})
  }
 }
 const changeZone=k=>{
  if(k<0)guide=false
  region=k
  if(k<0||spots[plot-1].region===k)select(plot,false)
  else select(occupied.find(person=>spots[person.plot-1].region===k)?.plot||k*10+1,false)
 }
 const focusLot=i=>{
  select(i,false)
  document.querySelector('.park-shell').scrollIntoView({block:'start',behavior:'instant'})
 }
 const toggleGuide=()=>{
  guide=!guide
  if(guide&&region<0&&document.querySelector('.park-window').clientWidth<765){
   region=spots[plot-1].region
   select(plot,false)
  }else{
   keepMapPosition()
   onLot(plot)
  }
 }
 const zones=['桃花全景',...districts].map((name,n)=>button(name,()=>changeZone(n-1),region===n-1?'picked':'',`aria-pressed="${region===n-1}"`)).join('')
 const lots=land.map(({id,name,area},i)=>{
  const q=owners.get(id),loc=spots[i]
  const flag=q?`<img class="park-house" alt="${styles[q.choice[0]]} · ${decor[0][q.choice[0]]}" src="${house(q.choice[0])}" draggable="false">
   <span class="park-doorplate">
    <b>${esc(q.name)}</b><span>${landlord(q)}</span>
   </span>`:`<span class="park-post">${lotNo(id)}</span>`
  const hint=name+'，'+(q?makeDetail(q)+'，'+decor[0][q.choice[0]]:area+' 平方米，空地')
  const attrs=`style="--px:${loc.x/width*100}%;--py:${loc.y/height*100}%" data-plot="${id}" aria-label="${hint}" title="${hint}" aria-pressed="${id===plot}"`
  return button(flag,()=>select(id),'lot park-lot '+(q?'has-house':'vacant')+(q?.id===me.id?' my-place':''),attrs)
 }).join('')
 const directory=occupied.map(q=>button(`<img alt="" src="${house(q.choice[0])}"><span class="dir-text"><b>${esc(q.name)}</b><small>主人　${landlord(q)}</small></span><span class="dir-number">${lotNo(q.plot)} 号</span>`,()=>focusLot(q.plot),'park-address'+(q.plot===plot?' selected':''),`aria-label="定位${makeDetail(q)}" title="${makeDetail(q)}"`)).join('')
 const detail=p?`<div class="park-photo">${scene(p.choice,false,p.display)}</div>
 <div class="park-title line"><h2>${esc(p.name)}</h2><span class="${p.online?'pill':'tag'}">${p.online?'在线':'离线'}</span></div>
 <div class="park-name">${icon('profile')}<span>主人　<b>${landlord(p)}</b>${me.id===p.id?'（我）':''}</span></div>
 <div class="park-meta">${l.name}　${l.area} m²</div>
 <div class="park-meta">${p.choice.map((s,k)=>decor[k][s]).join(' · ')}</div>
 ${button(me.id===p.id?'回到我的小院':'进院串门',me.id===p.id?home:()=>visit(p.id),'primary large')}`:`
 <div class="line"><h2>${l.name}</h2><span class="pill">空地</span></div>
 <div class="line"><strong>${l.area} 平方米</strong>${money(l.cost)}</div>
 <p class="hint">${['春日花径，满园桃花。','竹下幽兰，花香入户。','隔水望山，临湖听风。'][spots[plot-1].region]}</p>
 ${me.plot?moveBox():`<div class="detail"><div class="line"><span>房屋、庭院与室内</span>${money(priceMin)} 起</div><div class="line"><b>入住最低花费</b>${money(l.cost+priceMin)}</div></div>${button('选这里，开始搭建',edit,'primary large')}<small>可先试搭，确认入住才扣款。</small>`}`
 const nameTags=districts.map((name,i)=>`<span aria-hidden="true" class="park-sign" style="left:${[16.2,48.3,81.2][i]}%">${name}</span>`).join('')
 // 签到状态完全由服务端给出的日期决定，不使用客户端时钟
 const signed=!!me.checkin?.last&&me.checkin.last===me.checkin.today
 const canSign=!!me.plot&&!signed
 const signText=!me.plot?'签到 · 先选地入住':signed?'今日已签到':'签到 +10 万'
 const signTip=!me.plot?'先挑选一块地、建好院子，才能每日签到':signed?'明天再来，每天可领 10 万养老金':'每日签到一次，领取 10 万养老金'
 const signButton=button(signText,()=>{if(canSign)sign()},'park-link signin'+(canSign?'':' off'),`aria-disabled="${!canSign}" title="${signTip}"`)
 return `<section class="park-board" aria-label="桃花园区鸟瞰">
 <div class="park-bar">
  <div class="park-tabs" role="group" aria-label="桃花园区视角与公共设施">${zones}${button(modules.commons,()=>ctx.visitPlace(),'commons-button','title="山茶广场 · 查看九处公共设施"')}</div>
  <span class="park-total">已入住 <b>${occupied.length}</b> / 30　空地 <b>${30-occupied.length}</b></span>
 ${signButton}
 </div>
 <div class="park-window${region>=0?' enlarged':''}" data-region="${region}">
  <div class="park-world${guide?' guided':''}">
   <img class="park-bg" src="${picture()}" draggable="false" alt="桃花养老院外景，桃花里、兰花巷和荷花湾分布在牡丹主楼以南，紫藤河由北向南汇入睡莲湖">
   ${buildings(button,ctx.visitPlace,pinned)}${nameTags}${lots}${landmarks}
  </div>
 </div>
 <div class="park-key">${button(guide?'收起导览':'鸢尾导览',toggleGuide,'park-link route-toggle',`aria-pressed="${guide}" aria-label="${guide?'收起导览':'鸢尾导览'}" title="查看道路、桥梁和水系的花名"`)}
 <span>${pinned!==null?'点击标出的建筑参观':guide?'道路、桥亭与水系':region<0?'点木牌选地，点建筑参观':'滑动地图，点房屋串门'}</span>
 ${button(region<0?'放大所在片区':'返回全景',()=>changeZone(region<0?spots[plot-1].region:-1),'park-link')}</div>
 </section>
 <aside class="park-info">
  <section class="panel plot-detail" aria-live="polite">${pinned===null?detail+nearby(spots[plot-1],button,ctx.visitPlace):pinnedCard(pinned,button,ctx.visitPlace,()=>focusLot(plot),me)}</section>
  <section class="panel park-list"><div class="line"><h3>紫薇院落簿</h3><small>${occupied.length} 户</small></div>
   ${directory?`<div class="park-directory">${directory}</div>`:'<p class="hint">第一户入住后，这里会出现房屋、院名和主人。</p>'}
  </section>
 </aside>`
}
export function keepMapPosition(){
 const box=document.querySelector('.park-window')
 if(!box)return
 lastScroll={x:box.scrollLeft,y:box.scrollTop}
}
function enablePan(box){
 let start
 box.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||e.clientX>=box.getBoundingClientRect().left+box.clientWidth||e.clientY>=box.getBoundingClientRect().top+box.clientHeight)return
  start={id:e.pointerId,x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop}
 })
 box.addEventListener('pointermove',e=>{
  if(e.pointerId!==start?.id||!(e.buttons&1))return
  const dx=e.clientX-start.x,dy=e.clientY-start.y
  if(!box.hasPointerCapture(start.id)){
   if(Math.hypot(dx,dy)<6)return
   box.setPointerCapture(start.id)
   box.classList.add('dragging')
  }
  box.scrollTo(start.left-dx,start.top-dy)
 })
 const finish=()=>{start=null;box.classList.remove('dragging')}
 for(const event of ['pointerup','pointercancel','lostpointercapture'])box.addEventListener(event,finish)
}
export function positionPark(plot){
 const box=document.querySelector('.park-window'),dir=document.querySelector('.park-directory')
 if(!box)return
 if(+box.dataset.region>=0)enablePan(box)
 const focus=dir?.querySelector('.selected')
 if(focus)dir.scrollTop=focus.offsetTop-dir.offsetTop-(dir.clientHeight-focus.offsetHeight)/2
 if(lastScroll){box.scrollLeft=lastScroll.x;box.scrollTop=lastScroll.y}
 else if(+box.dataset.region>=0){
  const r=+box.dataset.region
  const target=venues[pinned]
  box.scrollLeft=(target?.x??districtsX[r])/width*box.scrollWidth-box.clientWidth/2
  box.scrollTop=(target?.y??spots[plot-1].y)/height*box.scrollHeight-box.clientHeight/2
 }
 lastScroll=null
}
