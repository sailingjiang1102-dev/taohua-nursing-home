import { modules, ornaments } from './catalog.mjs'
import { token, scene } from './art.mjs'

const spots = ['左前','左后','中前','右后','右前']
const tabs = ['木兰摆件铺','紫菀摊位','铃兰仓库']
const titleOf = item => ornaments[item.sku][0]
const priceOf = item => ornaments[item.sku][1]

export function market(ctx) {
  const { button, esc, money, open, act } = ctx
  const listed = () => ctx.me.items.filter(it => it.price > 0)
  const neighbors = () => ctx.people.filter(p => p.id !== ctx.me.id)
    .flatMap(p => p.listings.map(it => ({...it, seller:p.name})))
    .sort((a,b) => a.sku - b.sku || a.price - b.price)
  const message = text => text ? '<div class="detail" role="status"><div class="inline"><span class="check">✓</span><span class="grow">'+text+'</span></div></div>' : ''
  const warning = text => text ? '<p class="accent" role="alert">'+text+'</p>' : ''
  const line = (name, value) => '<div class="line"><span>'+name+'</span>'+value+'</div>'
  const primary = (label,fn,disabled=false) => button(label,fn,'primary large',disabled?'disabled':'')
  const back = (label,fn) => button(label,fn,'ghost large')
  const row = (item,detail,actions='') => '<div class="sheetline"><span aria-hidden="true" style="display:flex;flex-shrink:0">'+token(item.sku)+'</span><div class="grow"><h3>'+titleOf(item)+'</h3>'+detail+'</div>'+actions+'</div>'

  function show(tab,success='') {
    const me = ctx.me
    const mine = me.items
    const count = listed().length
    const links = tabs.map((label,k) => button(label,()=>show(k),tab===k?'on':'','aria-pressed="'+(tab===k)+'"')).join('')
    let hint='', content=''
    if(tab===0) {
      hint='每次购入一件。摆件先放进仓库，随后可在院内试摆。'
      content=ornaments.map(([label,price],sku)=>{
        const owned=mine.filter(it=>it.sku===sku).length
        return row({sku},'<div class="row">'+money(price)+(owned?'<small>已有 '+owned+' 件</small>':'')+'</div>',
          button('购买',()=>purchase({sku,price}),'btn','aria-label="购买'+label+'"'))
      }).join('')
    } else if(tab===1) {
      hint='这里只展示其他住户出售的摆件。自己的挂单可在仓库撤回。'
      content=neighbors().map(it=>row(it,'<small>来自「'+esc(it.seller)+'」</small><div class="row">'+money(it.price)+'<small>原价 '+priceOf(it)+' 万</small></div>',
        button('买入',()=>purchase(it),'btn','aria-label="买入'+titleOf(it)+'"'))).join('')
      if(!content) content='<div class="empty"><p>邻居还没有摆摊</p><small>你可以先从仓库挂售一件闲置摆件。</small></div>'+back('去铃兰仓库',()=>show(2))
    } else {
      hint='共 '+mine.length+' / 60 件　已摆放 '+mine.filter(it=>it.slot>=0).length+' / 5　挂售中 '+count+' / 5'
      content=mine.slice().reverse().map(it=>{
        if(it.price) return row(it,'<div class="row"><span class="tag">挂售中</span>'+money(it.price)+'</div>',button('撤单',()=>cancel(it)))
        if(it.slot>=0) return row(it,'<small>院内 · '+spots[it.slot]+'</small>',
          '<div class="inline">'+button('换位',()=>arrange(it))+button('收回',()=>act({type:'place',item:it.id,slot:-1},()=>show(2,titleOf(it)+'已收回仓库，可重新摆放或挂售。')))+'</div>')
        return row(it,'<small>实付 '+(it.cost??priceOf(it))+' 万</small>','<div class="inline">'+button('摆放',()=>arrange(it))+button('挂售',()=>sell(it),'btn',count>=5?'disabled':'')+button('退还',()=>refund(it))+'</div>')
      }).join('')
      if(count>=5) hint+='。请先撤单或等待成交，再挂售新摆件。'
      if(!content) content='<div class="empty"><p>还没有摆件</p><small>去木兰摆件铺给院子挑个小物件吧。</small></div>'+back('去木兰摆件铺',()=>show(0))
    }
    open(modules.market,button('花鸟农贸市场 · 买苗、买种、卖收成',ctx.farm,'btn large')+'<div class="toggle">'+links+'</div>'+message(success)+line('可用金币',money(me.coins/10000))+
      '<div><p class="hint">'+hint+'</p>'+content+'</div>')
  }

  function purchase(it) {
    const fromSeller=!!it.listing
    const me=ctx.me, price=it.price
    const issue=me.items.length>=60?'仓库已满，最多持有 60 件摆件。':me.coins<price*10000?'金币不足，暂时无法购买。':''
    const data=fromSeller?{type:'buy',listing:it.listing,price}:{type:'shop',sku:it.sku}
    const buy=()=>act(data,()=>{
      const item=ctx.me.items.find(t=>t.sku===it.sku && !me.items.some(old=>old.id===t.id))
      const feedback=titleOf(it)+'已放入仓库，支付 '+price+' 万金币。'
      if(!item) return show(2,feedback)
      open('购买成功',message(feedback)+line('剩余金币',money(ctx.me.coins/10000))+
        primary('现在摆放',()=>arrange(item))+back('查看仓库',()=>show(2))+back('继续逛逛',()=>show(fromSeller?1:0)))
    })
    open('确认购买',row(it,'<small>'+(fromSeller?'来自「'+esc(it.seller)+'」':tabs[0])+'</small>')+
      '<div class="detail">'+line('当前余额',money(me.coins/10000))+line('支付金额',money(price))+
      (!issue?line('购买后余额',money((me.coins-10000*price)/10000)):'')+'</div>'+
      warning(issue)+primary('确认支付 '+price+' 万',buy,!!issue)+back('返回'+tabs[fromSeller?1:0],()=>show(fromSeller?1:0)))
  }

  function arrange(it,pos) {
    const me=ctx.me
    // 未入住时只能买、卖、撤单；摆放需要院子
    if(!me.plot){show(2,'请先选地入住，才能在院子里摆放摆件。');return}
    const placed=me.items.filter(other=>other.id!==it.id && other.slot>=0)
    if(pos==null) pos=it.slot>=0 ? it.slot : Math.max(0,spots.findIndex((_,k)=>!placed.some(obj=>obj.slot===k)))
    const old=placed.find(other=>other.slot===pos)
    const preview=placed.filter(other=>other.slot!==pos).concat({...it,slot:pos})
    const spotButtons=spots.map((label,k)=>button(label,()=>arrange(it,k),k===pos?'on':'','aria-pressed="'+(k===pos)+'"')).join('')
    const describe=old?'原位置的'+titleOf(old)+'将收回仓库。':pos===it.slot?'当前正在使用这个位置。':'这个位置空着，可以直接摆放。'
    const save=()=>act({type:'place',item:it.id,slot:pos},()=>{
      ctx.notify(titleOf(it)+'已摆在院子'+spots[pos]+'方'+(old?'，'+titleOf(old)+'已收回仓库':''))
    })
    open('试摆'+titleOf(it),'<div class="art" style="border-radius:16px">'+scene(me.choice,false,preview)+'</div><div class="jobs">'+spotButtons+'</div>'+
      '<p class="hint">'+describe+'</p>'+primary('放在'+spots[pos]+'方',save,pos===it.slot)+back('返回仓库',()=>show(2)))
  }

  function sell(it,previous) {
    const max=priceOf(it), min=Math.ceil(max/2)
    const next=()=>{
      const input=document.querySelector('#sheet #stall-price')
      if(!input) return
      const price=Number(input.value)
      if(!Number.isSafeInteger(price) || price<min || price>max) {
        input.setCustomValidity('请输入 '+min+' 至 '+max+' 之间的整数。')
        input.reportValidity()
        return
      }
      const confirm=()=>act({type:'sell',item:it.id,price},()=>show(2,titleOf(it)+'已挂售，售价 '+price+' 万金币。'))
      const proceeds=price*9500
      open('确认挂售',row(it,'<small>上架后需先撤单才能摆放。</small>')+
        '<div class="detail">'+line('挂牌价',money(price))+line('成交手续费（5%）',money(price*500/10000))+
        line('售出后实收',money(proceeds/10000))+'</div>'+
        primary('确认挂售',confirm)+back('修改售价',()=>sell(it,price)))
    }
    const price=previous??Math.max(min,Math.floor(max*.8))
    open('挂售摆件',row(it,'<small>原价 '+max+' 万金币</small>')+
      '<div class="detail"><label class="line" for="stall-price"><b>售价</b><span class="inline"><input type="number" inputmode="numeric" id="stall-price" class="pricefield" required min="'+min+'" max="'+max+'" step="1" value="'+price+'">万金币</span></label>'+
      '<p class="hint">可售 '+min+' 至 '+max+' 万，按整万定价。成交后收取 5% 手续费，未售出可免费撤单。</p></div>'+
      primary('核对售价',next)+back('返回仓库',()=>show(2)))
    const field=document.querySelector('#sheet #stall-price')
    if(field) {
      field.addEventListener('input',()=>field.setCustomValidity(''))
      field.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();next()}})
    }
  }

  function refund(it) {
    const base=it.cost??priceOf(it)
    open('退还给系统',row(it,'<small>按实际支付价退款，收取 5% 交易税</small>')+
      '<div class="detail">'+line('实际支付',money(base))+line('交易税（5%）',money(base*500/10000))+
      line('实际退款',money(base*9500/10000))+'</div><small>退还后不可恢复。</small>'+
      primary('确认退还',()=>act({type:'refund',kind:'item',item:it.id},()=>show(2,titleOf(it)+'已退还，款项已入账。')))+
      back('返回仓库',()=>show(2)))
  }

  function cancel(it) {
    open('撤回挂单',row(it,'<small>当前售价 '+it.price+' 万金币</small>')+
      '<p>撤单免费。摆件将回到仓库，邻居不能再购买。</p>'+
      primary('确认撤单',()=>act({type:'cancel',item:it.id},()=>show(2,titleOf(it)+'已撤单并放回仓库。')))+back('继续挂售',()=>show(2)))
  }
  show(0)
}