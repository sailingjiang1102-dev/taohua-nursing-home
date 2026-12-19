import {teaRooms,boardSize,turnMs,waitMs} from './catalog.mjs'

// 棋盘、战绩、费用都以服务端快照为准。圈选交点只在本地预览，点确认后落子。
export function chess(ctx,target='',point=null){
 const {me,people,button:b,esc,open,act,money}=ctx
 const {rooms,stats,now,recent,leaders,earned}=me.hall
 const mine=rooms.find(t=>[t.host,t.guest].includes(me.id))
 const label=id=>esc(people.find(q=>q.id===id)?.name||'邻居')
 const fee=n=>money(n/10000)
 const row=(caption,info,actions='')=>`<div class="farm-row"><div class="grow"><b>${caption}</b><small>${info}</small></div><div class="farm-actions">${actions}</div></div>`
 const tab=(text,fn,on)=>b(text,fn,on?'on':'')
 const lobby=()=>ctx.chess('lobby')
 const back=()=>b('返回大厅',lobby,'ghost large')
 const send=(op,data,go='')=>act({type:'chess',op,...data},()=>ctx.chess(go))
 const show=(title,html,key='tea-form')=>open(title,'<div class="farm-body tea-body">'+html+'</div>',key)
 const offer=t=>teaRooms[t.tier].name+' · '+t.fee/10000+' 万/桌 · '+(t.split?'两人平摊':'桌主请客')
 function create(tier=0,split=false,invite=null){
  ctx.clear()
  const r=teaRooms[tier],due=r.fee/(split?2:1)
  const guests=people.filter(p=>p.plot&&p.id!==me.id&&p.online&&!rooms.some(t=>[t.host,t.guest].includes(p.id)))
  const options=teaRooms.map((v,i)=>b(`<b>${v.name}</b><small>${v.snack} · ${v.fee/10000} 万</small>`,()=>create(i,split,invite),i===tier?'tea-seat selected':'tea-seat')).join('')
  show('选一桌好茶',`<div class="tea-seats">${options}</div>
   <div class="jobs">${tab('我请客',()=>create(tier,false,invite),!split)}${tab('各出一半',()=>create(tier,true,invite),split)}</div>
   <b>谁来下棋？</b><div class="row">${b('公开等座',()=>create(tier,split),invite?'ghost':'btn')}
   ${guests.map(p=>b(esc(p.name),()=>create(tier,split,p.id),p.id===invite?'btn':'ghost')).join('')}</div>
   <p class="farm-note">${invite?'单独邀请「'+label(invite)+'」':'任意一户邻居都能入座'}。你执黑先行。等座 ${waitMs/60000} 分钟，开局前可免费撤桌。开局后茶位费不退，输赢只记战绩。</p>
   <div class="line">开局时你支付 ${fee(due)}</div>
   ${b('确认开桌',()=>send('open',{tier,split,invite,fee:r.fee}),'primary large',me.coins<due?'disabled':'')}
   ${me.coins<due?'<small>余额不足，请换一桌茶。</small>':''}${back()}`)
 }
 function join(t){
  ctx.clear()
  const due=t.split?t.fee/2:0
  show('确认入座',`<b>和「${label(t.host)}」下五子棋</b><p>${offer(t)}</p>
   <div class="line">你支付 ${fee(due)}</div>
   <p class="farm-note">你执白后手。确认后开局，茶位费归院方，不随胜负退还或转让。每手限时 ${turnMs/60000} 分钟。</p>
   ${b('确认入座并开局',()=>send('join',{table:t.id,split:t.split,fee:t.fee}),'primary large',me.coins<due?'disabled':'')}
   ${me.coins<due?'<small>余额不足。</small>':''}${back()}`)
 }
 function resign(t){
  ctx.clear()
  show('确认认输',`<p>这盘棋将记一次负场。已收的茶位费不变。</p>`+
   b('确认认输',()=>send('resign',{table:t.id},'stats'),'primary large')+
   b('继续下棋',()=>ctx.chess(t.id),'ghost large'))
 }
 function review(r){
  const ply=point===null?r.moves.length:Math.max(0,Math.min(point,r.moves.length))
  const moves=r.moves.slice(0,ply)
  const step=(label,k)=>b(label,()=>ctx.chess(r.id,k),'btn',k<0||k>r.moves.length?'disabled':'')
  const cells=Array.from({length:boardSize**2},(_,i)=>{
   const x=i%boardSize,y=Math.floor(i/boardSize),at=moves.indexOf(i)
   const cls=at<0?'':at%2?'white':'black'
   return '<span class="stone '+cls+' '+(i===moves.at(-1)?'last ':'')+(x===0?'west ':x===boardSize-1?'east ':'')+(y===0?'north':y===boardSize-1?'south':'')+'"></span>'
  }).join('')
  show('棋局回看',`<div class="line tea-players"><span>● ${esc(r.black)}</span><span>○ ${esc(r.white)}</span></div>
   <div class="farm-ok">${r.win} · ${r.reason}　 第 ${ply} / ${r.moves.length} 手</div>
   <div class="tea-board" style="--size:${boardSize}" aria-label="终局回放">${cells}</div>
   <div class="line">${step('上一步',ply-1)} ${step('下一步',ply+1)} ${step('终局',r.moves.length)}</div>
   <div class="line">${b('返回大厅',lobby,'ghost')}${b('我的战绩',()=>ctx.chess('stats'),'btn')}</div>`,'tea-review')
 }
 function table(t){
  const {host,guest,id,moves}=t
  const own=t===mine
  const seconds=Math.max(0,Math.ceil((t.until-now)/1000))
  const timer=`<b class="tea-clock" data-table="${id}">${seconds} 秒</b>`
  if(!guest){
   show('候客中',`<div class="tea-head"><small>${offer(t)}</small><h3>${t.invite?'等「'+label(t.invite)+'」来赴约':'茶已沏好，等一位棋友'}</h3></div>
   <div class="line">自动撤桌还剩 ${timer}</div><small>尚未扣费。等待期间可以离开棋牌室，邻居入座后即开始计时。</small>`+
   b('免费撤桌',()=>send('cancel',{table:id}),'btn large')+back(),'tea-'+id)
   return
  }
  const black=moves.length%2===0,turn=black?host:guest,active=turn===me.id
  const n=boardSize
  const cells=Array.from({length:n*n},(_,i)=>{
   const x=i%n,y=Math.floor(i/n),played=moves.indexOf(i)
   const color=played<0?'':played%2?'white':'black'
   const tag=played<0?(point===i?'候选':'空位'):played%2?'白子':'黑子'
   const star=[3,6,9].includes(x)&&[3,6,9].includes(y)&&(x!==6&&y!==6||x===y)
   const cls=['stone',color,played>=0&&played===moves.length-1?'last':'',point===i?'aim':'',star?'star':'',x===0?'west':x===n-1?'east':'',y===0?'north':y===n-1?'south':''].join(' ')
   return b('',()=>ctx.chess(id,i),cls,`aria-label="第${y+1}行第${x+1}列 ${tag}" ${active&&!color?'':'disabled'}`)
  }).join('')
  show(own?'梅花五子棋':'观棋不语',`<div class="line tea-players"><span>● ${label(host)}</span><span>○ ${label(guest)}</span></div>
   <div class="line"><b>${active?'轮到你了':(black?'黑方':'白方')+'思考中'} · 第 ${moves.length+1} 手</b>${timer}</div>
   <div class="tea-board" style="--size:${n}">${cells}</div>
   ${active?b(point===null?'先点交叉处选位置':'确认落子 · '+(Math.floor(point/n)+1)+' 行 '+(point%n+1)+' 列',()=>send('play',{table:id,ply:moves.length,cell:point},id),'primary large',point===null?'disabled':''):''}
   <small>${offer(t)}。横、竖、斜连成五子即胜。红点是最后一手。离开页面仍计时。</small>
   <div class="line">${b('大厅',lobby,'ghost')}${own?b('认输',()=>resign(t),'link'):'免费围观'}</div>`,'tea-'+id)
 }
 ctx.clear()
 const id=target||mine?.id||'lobby'
 const current=rooms.find(t=>t.id===id)
 if(current)return table(current)
 const finished=recent.find(r=>r.id===id)
 if(finished?.moves)return review(finished)
 const navigation=`<div class="jobs">${tab('开桌大厅',lobby,id==='lobby')}${tab('我的战绩',()=>ctx.chess('stats'),id==='stats')}${tab('棋友榜',()=>ctx.chess('rank'),id==='rank')}</div>`
 if(id==='stats'){
  const {wins,losses,draws,streak,best,paid,history}=stats
  const badges=[wins+losses+draws&&'初入江湖',wins>=10&&'桃花棋手',best>=10&&'独孤求败',losses>=30&&'屡败屡战',paid>=1000000&&'茶桌常客'].filter(Boolean)
  return show('梅花棋牌室',navigation+`<div class="tea-head"><small>个人战绩</small><h3>${wins} 胜　${losses} 负　${draws} 和</h3><p>连胜 ${streak} · 最高 ${best} · 茶费 ${paid/10000} 万</p></div>
  <div class="row">${badges.map(x=>'<span class="pill">'+x+'</span>').join('')}</div><b>最近 8 局</b>`+
  (history.map(h=>row(h.result+' · 对阵「'+esc(h.opponent)+'」',h.day+' · '+h.count+' 手 · '+h.reason)).join('')||'<small>还没有下完一局。</small>'),'tea-stats')
 }
 if(id==='rank')return show('梅花棋牌室',navigation+'<h3>累计胜场前五</h3>'+
  (leaders.map((q,i)=>row((i+1)+'　'+esc(q.name),q.wins+' 胜 · 最高连胜 '+q.best)).join('')||'<small>等第一盘棋分出胜负。</small>')+
  '<h3>最近对局</h3>'+recent.map(h=>row(esc(h.black)+' 对 '+esc(h.white),h.win+' · '+h.reason+' · '+h.count+' 手',h.moves?b('回看',()=>ctx.chess(h.id),'btn'):'')).join(''),'tea-rank')
 const waiting=rooms.filter(t=>!t.guest&&t!==mine)
 const playing=rooms.filter(t=>t.guest&&t!==mine)
 const last=stats.history[0]
 const headline=last?'上一局对「'+esc(last.opponent)+'」 · '+last.result+'（'+last.reason+'）':''
 show('梅花棋牌室',navigation+
  `<div class="tea-head"><small>梅花雅集　/　十三路五子棋</small><h3>一壶茶，等一位棋友</h3><p>每手 ${turnMs/60000} 分钟，超时判负。围观免费，胜负只记战绩。</p></div>
  ${headline?'<div class="farm-ok" role="status">'+headline+'</div>':''}
  <div class="line">余额 ${fee(me.coins)} ${mine?b(mine.guest?'返回对局':'查看我的桌',()=>ctx.chess(mine.id),'primary'):me.plot?b('选茶开桌',()=>create(),'primary'):'入住后可开桌'}</div>
  <h3>等候入座 · ${waiting.length}</h3>`+
  (waiting.map(t=>row((t.invite?'专程邀请 · ':'')+label(t.host),offer(t),
   (!mine&&me.plot?b('入座',()=>join(t),'btn'):'')+(t.invite?b('婉拒',()=>send('decline',{table:t.id}),'ghost'):''))).join('')||'<small>暂无空桌，约邻居来下一盘吧。</small>')+
  '<h3>正在对弈 · '+playing.length+'</h3>'+playing.map(t=>row(label(t.host)+' 对 '+label(t.guest),t.moves.length+' 手 · '+offer(t),b('围观',()=>ctx.chess(t.id),'btn'))).join('')+
  '<small>院方累计茶位费 '+earned/10000+' 万。选桌后可公开等人或单独邀请在线邻居。</small>','tea-lobby')
}
