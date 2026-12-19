import {venues,closest,width,height,gardens} from './park-layout.mjs'
import {modules,districts} from './catalog.mjs'
import {textAt} from './copy.mjs'
import {careBuilding} from './park-care.mjs'
import {leisureBuilding} from './park-leisure.mjs'
import {hall} from './park-hall.mjs'

// Fixed IDs are stored with the resident, independently of map coordinates.
// intro 与活动结果文案不在此处硬编码：由服务端轮换后下发索引（me.copy），再从文案池取。
const places=[
 {name:'玉兰医院',side:'桃花里 · 芍药医护区',picks:['认识导诊员','逛候诊花园']},
 {name:'芍药康复中心',sign:'芍药康复',side:'桃花里 · 芍药医护区',picks:['走一走暖廊','参观康复大厅']},
 {name:'萱草日间照护站',sign:'萱草照护站',side:'桃花里 · 萱草花园',picks:['参加花艺课','听一段老歌']},
 {name:'桂花长者食堂',sign:'桂花食堂',side:'兰花巷 · 山茶广场',picks:['尝家常套餐','尝软食套餐']},
 {name:'茉莉图书馆',side:'荷花湾 · 玉兰桥畔',picks:['读《桃溪来信》','翻园区老相册']},
 {name:'梅花棋牌室',side:'荷花湾 · 桂花巷',picks:['围观象棋','学摆围棋']},
 {name:'木棉健身房',side:'兰花巷 · 木棉球场',picks:['参加晨间操','体验骑行']},
 {name:'向日葵超市',side:'荷花湾 · 海棠桥畔',picks:['试吃新鲜水果','参观日用品区']},
 {name:'牡丹服务中心',side:'北门 · 牡丹主楼',picks:['咨询园区路线','体验园区接驳车']}
]
// 池名规则：p{场所}.0 到达文案，p{场所}.{1|2} 两项活动结果；索引缺失时回落第 0 条
export const introOf=(me,i)=>textAt('p'+i+'.0',me?.copy?.['p'+i+'.0'])
const resultOf=(me,i,k)=>textAt('p'+i+'.'+(k+1),me?.copy?.['p'+i+'.'+(k+1)])
const images=[]
function picture(i){
 if(!images[i]){
  const art=i===8?hall():i<4?careBuilding(i):leisureBuilding(i-4)
  const view=i===8?'544 5 572 242':'0 0 160 120'
  images[i]=URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${view}">${art}</svg>`],{type:'image/svg+xml'}))
 }
 return images[i]
}
export function nearby(spot,button,show){
 return `<div class="park-near"><small>附近</small>${closest(spot).map(({i})=>button(places[i].sign||places[i].name,()=>show(i),'near-link',`aria-label="附近的${places[i].name}" title="${places[i].name}"`)).join('')}</div>`
}
export function pinnedCard(i,button,show,back,me){
 const loc=places[i]
 return `<div class="venue-art"><img alt="" src="${picture(i)}"></div>
 <h2>${loc.name}</h2><b class="park-meta">${loc.side}</b><p class="hint">${introOf(me,i)}</p>
 ${button('进去参观',()=>show(i),'primary large')}
 ${button('返回所选地块',back,'link')}`
}
export function buildings(button,show,pin){
 const extras=gardens.map(([name,x,y,i])=>button(`<span>${name}</span>`,()=>show(i),'park-garden',`style="left:${x/width*100}%;top:${y/height*100}%" aria-label="逛逛${name}" title="${name}"`)).join('')
 return extras+venues.map(({i,x,y})=>{
  const {name,sign}=places[i]
  return button(
   (i<8?`<img src="${picture(i)}" alt="" draggable="false">`:'')+`<span>${sign||name}</span>`,
   ()=>show(i),'park-building'+(i===8?' main-hall':'')+(pin===i?' pinned':''),
   `data-venue="${i}" style="--at:${x/width*100}%;--row:${y/height*100}%" aria-label="参观${name}" title="${name}"`
 )}).join('')
}
export function tour({me,open,button,act,visitPlace,reopen,shop,services,locate,dine,food,chess},i){
 const done=me.outings||{}
 const count=Object.keys(done).length
 if(i===undefined){
  const order=[0,1,2,8,3,6,4,7,5]
  open(modules.commons,`<div class="line"><strong>蒲公英足迹　${count} / 9</strong><small>免费体验</small></div>
  <div class="commons-grid">${order.map(k=>button(`<img alt="" src="${picture(k)}"><b>${places[k].name}</b><small>${k===8?'北门':districts[venues[k].region]}</small>${done[k]!==undefined?'<span class="check" aria-label="已到访">✓</span>':''}`,()=>visitPlace(k),'commons-card',`aria-label="${places[k].name}" aria-description="${done[k]!==undefined?'已到访':'未到访'}"`)).join('')}</div>
  <div class="town-links">${button('桂花食堂',()=>dine(),'btn')}${button('今日行情',()=>food('market'),'btn')}${button('五子棋',()=>chess(),'btn')}</div>
  <p class="hint">9 处公共设施分布在住宅之间和北门。原有体验全部免费。食堂基础餐免费，加菜按份收费。梅花棋牌室另设付费棋桌，围观免费。</p>`)
  return
 }
 const loc=places[i]
 const pass=done[i]!==undefined
 const more=i===3?button('食堂点餐',()=>dine(),'primary'):i===5?button('五子棋大厅',()=>chess(),'primary'):i===7&&me.plot?button('逛'+modules.market,shop,'ghost'):i===8&&me.plot?button('管理'+modules.staff,services,'ghost'):''
 open(loc.name,`<div class="venue-art"><img alt="${loc.name}外观" src="${picture(i)}"></div>
 <div class="line"><b>${loc.side}</b><span class="pill">${pass?'已到访':'免费参观'}　${count} / 9</span></div>
 <p>${introOf(me,i)}</p>
 ${button('在地图上定位',()=>locate(i),'link locate-place')}
 <div class="venue-actions">${loc.picks.map((name,k)=>button(name,()=>act({type:'outing',place:i,option:k},()=>reopen(i)),done[i]===k?'primary':'btn')).join('')}</div>
 ${pass?`<div class="detail" role="status"><b>${loc.picks[done[i]]}</b><p>${resultOf(me,i,done[i])}</p></div>`:''}
 <div class="line">${button('返回'+modules.commons,()=>visitPlace(),'ghost grow')}${more}</div>`)
}
