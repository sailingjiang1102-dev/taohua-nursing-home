// 运行 node test.mjs。仅使用演示名单与独立临时数据库，不读取正式名单或玩家存档。
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { spawn,execFileSync } from 'node:child_process'
import { once } from 'node:events'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { land, quote, styles, decor, prices, services, serviceNames, serviceCost, ornaments, effects } from './public/catalog.mjs'

import { spots, districtsX, venues, closest, gardens, width, height } from './public/park-layout.mjs'

test('30 处院落与分散在三个片区的公共设施可独立选中', () => {
  assert.equal(spots.length, land.length)
  assert.equal(venues.length, 9)
  for (const region of [0, 1, 2]) {
    const homes = spots.filter(s => s.region === region)
    const publicSites = venues.filter(s => s.region === region && s.i !== 8)
    assert.equal(homes.length, 10)
    assert.ok(publicSites.length >= 2)
    for (const site of publicSites) {
      assert.ok(homes.some(s => s.y < site.y) && homes.some(s => s.y > site.y))
      assert.ok(Math.abs(site.x - districtsX[region]) < 180)
    }
  }
  const boxes = [
    ...spots.map(s => ({...s, w:width*.1175, h:height*.099})),
    ...venues.map(s => ({...s, w:width*(s.i===8 ? .29:.102), h:height*(s.i===8 ? .172:.1015)})),
    ...gardens.map(([, x, y]) => ({x, y, w:width*.103, h:height*.095}))
  ]
  for(const [i,a] of boxes.entries()){
    assert.ok(a.x>=a.w/2 && a.x+a.w/2<=width && a.y>=a.h/2-.1 && a.y+a.h/2<=height)
    for(const b of boxes.slice(i+1)){
      assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2 || Math.abs(a.y-b.y)>=(a.h+b.h)/2, '重叠位置 '+[a.x,a.y,b.x,b.y])
    }
  }
  assert.equal(closest(spots[24])[0].i,7)
  assert.equal(closest(spots[26])[0].i,5)
  assert.equal(closest(spots[2])[0].i,0)
})

const roster = JSON.parse(readFileSync(new URL('roster.demo.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''))
const files = ['server.mjs', 'engine.mjs', 'access.mjs', 'reset-access.mjs', 'schema.sql', 'roster.demo.json', 'public/catalog.mjs', 'public/copy.mjs', 'public/copy-0.mjs', 'public/copy-1.mjs', 'public/copy-2.mjs', 'public/copy-3.mjs', 'public/copy-4.mjs', 'public/copy-5.mjs', 'public/copy-6.mjs', 'public/copy-7.mjs', 'public/copy-8.mjs', 'public/copy-svc.mjs']
const host = '127.0.0.1'

async function fixture(t,fixedNow) {
  const dir = mkdtempSync(join(tmpdir(), 'peach-test-'))
  const db = join(dir, 'test.sqlite')
  let proc, origin
  async function stop() {
    if (proc && proc.exitCode === null && proc.signalCode === null) {
      const done = once(proc, 'exit')
      proc.kill()
      await done
    }
  }
  t.after(async () => {
    await stop()
    for (const path of [...files.map(f => join(dir, f)), db, db+'-shm', db+'-wal', db+'-journal']) {
      if (existsSync(path)) unlinkSync(path)
    }
    for (const path of [join(dir, 'public'), join(dir, 'data'), dir]) if (existsSync(path)) rmdirSync(path)
  })
  mkdirSync(join(dir, 'public'))
  for (const f of files) copyFileSync(new URL(f, import.meta.url), join(dir, f))
  async function restart() {
    await stop()
    const probe = createServer().listen(0, host)
    await once(probe, 'listening')
    const port = probe.address().port
    await new Promise(resolve => probe.close(resolve))
    origin = 'http://' + host + ':' + port
    const clock=fixedNow?['--import','data:text/javascript,'+encodeURIComponent('Date.now=()=>'+fixedNow)]:[]
    proc = spawn(process.execPath, [...clock,'server.mjs'], {
      windowsHide: true, cwd: dir, stdio: ['ignore', 'pipe', 'pipe'],
      env: {...process.env, PEACH_HOST: host, PEACH_PORT: String(port), PEACH_DB: db, PEACH_ROSTER:join(dir,'roster.demo.json'), PEACH_PROXY:'', PEACH_ORIGIN:''}
    })
    let errors = ''
    proc.stderr.on('data', buf => {errors += buf})
    await new Promise((resolve, reject) => {
      const fail = () => reject(new Error('测试服务启动失败 ' + errors))
      const timeout = setTimeout(fail, 8000)
      proc.once('error', reject)
      proc.once('exit', () => {clearTimeout(timeout); fail()})
      proc.stdout.once('data', () => {clearTimeout(timeout); resolve()})
    })
  }
  async function api(path, token, body = {}, expected = 200) {
    const res = await fetch(origin + '/api/' + path, {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: {'content-type': 'application/json', ...(token ? {authorization: 'Bearer ' + token} : {})},
      body: JSON.stringify(body)
    })
    const data = await res.json()
    if (expected !== null) {
      assert.equal(res.status, expected, path + ' ' + (body.type || '') + ' ' + (data.error || res.status))
      if (expected !== 200) assert.ok(data.error)
    }
    return {status: res.status, ...data}
  }
  await restart()
  return {api, restart, stop, dir, db, get origin(){return origin}}
}

test('30 块不同面积的地皮，8 × 8 × 8 套混搭均能入住', () => {
  assert.equal(roster.length, 30)
  assert.equal(land.length, 30)
  assert.equal(new Set(land.map(p => p.area)).size, 30)
  assert.equal(styles.length, 8)
  assert.deepEqual(decor.map(row => new Set(row).size), [8,8,8])
  const blank = {plot: 0, owned: [[],[],[]]}
  for (const [idx, plot] of land.entries()) {
    assert.equal(plot.id, idx + 1)
    for (const [u,a] of prices[0].entries()) for (const [v,b] of prices[1].entries()) for (const [w,c] of prices[2].entries()) {
      const cost = quote(blank, [u,v,w], plot.id)
      assert.equal(cost, plot.cost + a + b + c)
      assert.ok(cost > 0 && cost <= 1000)
    }
  }
})

test('H5 接口联机验收', async t => {
  const {api, restart} = await fixture(t)
  const code=randomUUID()
  const login = async nickname => {
    const {challenge,needsSetup}=await api('check',null,{nickname})
    return api('login',null,{nickname,challenge,code,...(needsSetup?{confirm:code}:{})})
  }
  const state = (p, visiting = null) => api('state', p.token, {visiting})
  const action = (p, payload) => ({version: p.me.version, request: randomUUID(), ...payload})
  const post = (p, data, code) => api('action', p.token, data, code)
  async function act(p, data, code = 200) {
    const result = await post(p, action(p, data), code)
    if (code === 200) p.me = result.me
    return result
  }
  const build = (p, plot, choice = [1, 0, 5]) => ({
    type: 'build', plot, name: '花园' + plot, choice, price: quote(p.me, choice, plot)
  })
  const players = []
  let owner, other, alias, row, buyer, itemId

  await t.test('未授权请求被拒绝，30 组名单各发一次入住金', async () => {
    assert.equal((await api('info')).login, 'resident-code')
    await api('check', null, {nickname:'这位不在测试名单'}, 403)
    await api('state', null, {}, 401)
    for (const r of roster) {
      const p = await login(r.aliases[0])
      assert.equal(p.me.id, r.id)
      assert.equal(p.me.gender, r.gender)
      assert.equal(p.me.coins, 10000000)
      assert.equal(p.me.version, 0)
      players.push(p)
    }
    assert.equal(players.at(-1).people.length, 30)
    assert.ok(players.at(-1).people.every(p=>p.ownerName===null))
  })

  await t.test('公共区免费开放，未建房也能参观，足迹只随本人存档', async () => {
    const visitor=players[5]
    for(let place=0;place<9;place++){
      for(const option of [0,1]){
        await act(visitor,{type:'outing',place,option})
        assert.equal(visitor.me.outings[place],option)
      }
    }
    await act(visitor,{type:'outing',place:9,option:0},400)
    await act(visitor,{type:'outing',place:0,option:-1},400)
    const again=await login(roster[5].aliases[1])
    assert.equal(again.me.plot,0)
    assert.equal(again.me.coins,10000000)
    assert.deepEqual(again.me.outings,visitor.me.outings)
    assert.ok(!('outings' in (await state(players[0])).people.find(q=>q.id===visitor.me.id)))
  })

  await t.test('两人抢地只有一笔扣款，同组别名共享进度，重试不重复扣款', async () => {
    const pair = players.slice(0, 2)
    const attempts = pair.map(p => action(p, build(p, 1)))
    const results = await Promise.all(pair.map((p,k) => post(p, attempts[k], null)))
    assert.deepEqual(results.map(r => r.status).sort(), [200,400])
    const k = results.findIndex(r => r.status === 200)
    owner = pair[k]; other = pair[1-k]; row = roster[k]
    owner.me = results[k].me
    assert.equal(owner.me.coins, 10000000 - attempts[k].price * 10000)
    assert.deepEqual(owner.me.choice, [1,0,5])
    assert.deepEqual((await post(owner, attempts[k])).me, owner.me)
    assert.deepEqual((await state(other)).me, other.me)
    alias = await login('  ' + row.aliases[1] + '  ')
    assert.deepEqual(alias.me, owner.me)
    await act(owner, {type:'rename', name:'晚樱小院'})
    await act(alias, {type:'rename', name:'过时的修改'}, 409)
    assert.deepEqual((await state(alias)).me, owner.me)
    await act(other, {...build(other,2), name:'晚樱小院'}, 400)
    await act(other, {...build(other,2), price:0}, 400)
    await act(owner, {type:'rename', name:' '}, 400)
    await act(owner, build(owner, 2), 400)
  })

  await t.test('30 户能分别入住，切换已购装修免费', async () => {
    await act(other, build(other, 2))
    for (let n = 2; n < 30; ++n) {
      const p = players[n], plan = build(p,n+1,[n%8,(n+1)%8,(n+2)%8])
      await act(p,plan)
      assert.equal(p.me.coins, 10000000-plan.price*10000)
    }
    const {people} = await state(owner)
    assert.deepEqual(people.map(p => p.plot).sort((a,b) => a-b), land.map(p => p.id))
    const before = other.me.coins
    await act(other, build(other,2,[1,0,4]))
    await act(other, build(other,2,[1,0,5]))
    assert.equal(other.me.coins, before-prices[2][4]*10000)
  })

  await t.test('5 工种 × 4 种服务模式均能购买、调用、切换', async () => {
    assert.equal(services.length, 5)
    assert.equal(serviceNames.length, 4)
    await act(owner, {type:'call', job:0}, 400)
    let balance = owner.me.coins
    for (const job of services.keys()) {
      for (const mode of serviceNames.keys()) {
        await act(owner, {type:'hire',job,mode})
        balance -= serviceCost(job,mode)*10000
        assert.equal(owner.me.coins, balance)
        assert.equal(owner.me.staff[job], mode)
        await act(owner, {type:'call',job})
        assert.equal(owner.me.event.msg, effects[job])
        assert.equal(owner.me.event.mode, mode)
      }
      await act(owner, {type:'hire',job,mode:0})
      assert.equal(owner.me.coins, balance)
    }
  })

  await t.test('在线互访仅展示公开信息，退出后访客标记和会话失效', async () => {
    const guest = players.at(-1)
    const visit = await state(guest, owner.me.id)
    const host = visit.people.find(p => p.id === owner.me.id)
    assert.ok(host.online && host.visitors.includes(guest.me.id))
    assert.deepEqual(host.choice, owner.me.choice)
    assert.equal(host.name, '晚樱小院')
    assert.equal(host.ownerName, row.aliases[0])
    assert.ok(!JSON.stringify(host).includes(row.aliases[1]))
    for (const key of ['coins','items','logs','aliases','requests']) assert.ok(!(key in host))
    const reply = await state(owner, guest.me.id)
    assert.ok(reply.people.find(p => p.id === guest.me.id).visitors.includes(owner.me.id))
    await api('exit', guest.token)
    await api('state', guest.token, {}, 401)
    const next = (await state(owner)).people
    assert.equal(next.find(p => p.id === guest.me.id).online, false)
    assert.deepEqual(next.find(p => p.id === owner.me.id).visitors, [])
  })

  await t.test('摆放、收回、锁物、撤单与旧报价失效', async () => {
    await act(owner, {type:'shop',sku:0})
    itemId = owner.me.items[0].id
    const place = {type:'place',item:itemId,slot:2}
    const sell = {type:'sell',item:itemId,price:ornaments[0][1]}
    await act(owner, place)
    const host = (await state(other)).people.find(p=>p.id===owner.me.id)
    assert.deepEqual(host.display, [{sku:0,slot:2}])
    await act(owner, sell, 400)
    await act(owner, {...place,slot:-1})
    await act(owner, {...sell,price:1}, 400)
    await act(owner, sell)
    await act(owner, place, 400)
    const stale = {type:'buy',listing:owner.me.items[0].listing,price:sell.price}
    await act(owner, stale, 400)
    await act(owner, {type:'cancel',item:itemId})
    await act(owner, sell)
    await act(other, stale, 400)
  })

  await t.test('两名买家抢购，成交一次，卖家收到 95%，原物过户', async () => {
    const buyers = [other,players[2]], before = buyers.map(p=>p.me.coins)
    const sellerCoins = owner.me.coins, {listing,price} = owner.me.items[0]
    const attempts = buyers.map(p => action(p,{type:'buy',listing,price}))
    const results = await Promise.all(buyers.map((p,k)=>post(p,attempts[k],null)))
    assert.deepEqual(results.map(r=>r.status).sort(),[200,400])
    const k = results.findIndex(r=>r.status===200)
    buyer = buyers[k];buyer.me = results[k].me
    assert.equal(buyer.me.coins,before[k]-price*10000)
    assert.deepEqual(buyer.me.items,[{id:itemId,sku:0,slot:-1,price:0,cost:price}])
    assert.deepEqual((await post(buyer,attempts[k])).me,buyer.me)
    assert.deepEqual((await state(buyers[1-k])).me,buyers[1-k].me)
    owner.me = (await state(owner)).me
    assert.equal(owner.me.coins,sellerCoins+price*9500)
    assert.equal(owner.me.items.length,0)
    await act(owner,{type:'place',item:itemId,slot:1},400)
  })

  await t.test('同一临时库重启，别名恢复家园、余额、物品与服务', async () => {
    await restart()
    const restored = await login(row.aliases[1])
    assert.deepEqual(restored.me, owner.me)
    assert.equal(restored.people.filter(p=>p.plot).length,30)
    assert.equal(Object.keys((await login(roster[5].aliases[0])).me.outings).length,9)
    for(const p of restored.people)assert.equal(p.ownerName,roster.find(r=>r.id===p.id).aliases[0])
    const buyerAgain = await login(roster.find(r=>r.id===buyer.me.id).aliases[1])
    assert.deepEqual(buyerAgain.me,buyer.me)
  })
})

test('同组只能首次认领一次，换码不动玩家存档', async t => {
 const f=await fixture(t)
 const {api,db,dir}=f
 const [nickname,alias]=roster[0].aliases
 const code=randomUUID()
 const check=nickname=>api('check',null,{nickname})
 const tickets=await Promise.all([check(nickname),check(alias)])
 assert(tickets.every(x=>x.needsSetup))
 await api('login',null,{nickname,code},410)
 await api('login',null,{nickname,challenge:tickets[0].challenge,code,confirm:'mismatch'},400)
 const trials=[nickname,alias].map((name,i)=>({nickname:name,code:code+i,confirm:code+i,challenge:tickets[i].challenge}))
 const results=await Promise.all(trials.map(k=>api('login',null,k,null)))
 assert.deepEqual(results.map(a=>a.status).sort(),[200,409])
 const winner=results.findIndex(a=>a.status===200)
 const token=results[winner].token
 assert.equal(results[winner].me.coins,10000000)
 const again=await check(alias)
 assert.equal(again.needsSetup,false)
 await api('login',null,{nickname:alias,challenge:again.challenge,code:code+(1-winner)},403)
 const p=await api('login',null,{nickname:alias,challenge:again.challenge,code:code+winner})
 await api('action',p.token,{type:'outing',place:1,option:1,request:randomUUID(),version:0})
 const inspect=new DatabaseSync(db,{readOnly:true})
 const hashes=inspect.prepare('SELECT * FROM courtyard_access').all()
 assert.equal(hashes.length,1)
 assert.equal(hashes[0].digest.length,64)
 assert(!JSON.stringify(hashes).includes(code))
 assert(!inspect.prepare('SELECT token FROM courtyard_sessions').all().some(x=>x.token===token))
 inspect.close()
 await f.stop()
 execFileSync(process.execPath,['reset-access.mjs',roster[0].id,'--confirm'],{cwd:dir,env:{...process.env,PEACH_DB:db,PEACH_ROSTER:join(dir,'roster.demo.json')},windowsHide:true})
 await f.restart()
 await api('state',token,{},401)
 const reset=await check(nickname)
 assert.equal(reset.needsSetup,true)
 const next=randomUUID()
 const saved=await api('login',null,{nickname,challenge:reset.challenge,code:next,confirm:next})
 assert.equal(saved.me.version,1)
 assert.equal(saved.me.outings[1],1)
 assert.equal(saved.me.coins,10000000)
})

test('每日签到：要求已入住、同日只签一次、重放不重复入账',async t=>{
 const {api}=await fixture(t)
 const code=randomUUID()
 const p=await (async()=>{const {challenge,needsSetup}=await api('check',null,{nickname:roster[0].aliases[0]});return api('login',null,{nickname:roster[0].aliases[0],challenge,code,...(needsSetup?{confirm:code}:{})})})()
 const act=async(data,expected=200)=>{const r=await api('action',p.token,{version:p.me.version,request:randomUUID(),...data},expected);if(expected===200)p.me=r.me;return r}
 assert.match(p.me.checkin.today,/^\d{4}-\d{2}-\d{2}$/)
 assert.equal(p.me.checkin.last,'')
 // 未入住不能签到
 await act({type:'checkin'},400)
 // 未入住可以买摆件、挂售、撤单，但不能摆放、聘请、改名
 await act({type:'shop',sku:0})
 assert.equal(p.me.items[0].cost,ornaments[0][1])
 const itemId=p.me.items[0].id
 await act({type:'place',item:itemId,slot:0},400)
 await act({type:'hire',job:0,mode:0},400)
 await act({type:'rename',name:'无房小院'},400)
 await act({type:'sell',item:itemId,price:ornaments[0][1]})
 await act({type:'cancel',item:itemId})
 // 入住后签到成功，入账 10 万
 const plan={type:'build',plot:1,name:'签到小院',choice:[0,0,0],price:quote(p.me,[0,0,0],1)}
 await act(plan)
 const before=p.me.coins
 const payload={version:p.me.version,request:randomUUID(),type:'checkin'}
 const first=await api('action',p.token,payload)
 p.me=first.me
 assert.equal(p.me.coins,before+100000)
 assert.equal(p.me.checkin.last,p.me.checkin.today)
 assert.ok(p.me.logs[0].includes('签到'))
 // 同日再签被拒（新的请求编号）
 await act({type:'checkin'},400)
 assert.equal(p.me.coins,before+100000)
 // 同一请求编号重放：幂等返回成功，且不重复入账
 const replay=await api('action',p.token,payload)
 assert.equal(replay.me.coins,before+100000)
 assert.equal(replay.me.version,p.me.version)
})

test('签到日期按北京时间计算',()=>{
 const dayKey=t=>new Date(t+28800000).toISOString().slice(0,10)
 assert.equal(dayKey(Date.UTC(2026,11,17,15,59,59)),'2026-12-17')
 assert.equal(dayKey(Date.UTC(2026,11,17,16,0,0)),'2026-12-18')
 assert.equal(dayKey(Date.UTC(2026,11,31,16,0,0)),'2027-01-01')
})

test('服务定数：每工种 5 机器人 + 5 真人，独享占 1 个、共享 3 户共用 1 个，超限追溯拦截',async t=>{
 const {api,stop,restart,db}=await fixture(t)
 const code=randomUUID()
 const login=async i=>{const nick=roster[i].aliases[0];const {challenge,needsSetup}=await api('check',null,{nickname:nick});return api('login',null,{nickname:nick,challenge,code,...(needsSetup?{confirm:code}:{})})}
 const ps=[]
 for(let i=0;i<16;i++)ps.push(await login(i))
 const act=async(p,data,expected=200)=>{const r=await api('action',p.token,{version:p.me.version,request:randomUUID(),...data},expected);if(expected===200)p.me=r.me;return r}
 for(const [i,p] of ps.entries())await act(p,{type:'build',plot:i+1,name:'院落'+i,choice:[0,0,0],price:quote(p.me,[0,0,0],i+1)})
 // 共享机器人：3 户共用 1 个，15 户正好占满 5 个实体，第 16 户被拒
 for(let i=0;i<15;i++)await act(ps[i],{type:'hire',job:0,mode:0})
 assert.match((await act(ps[15],{type:'hire',job:0,mode:0},400)).error,/只有 5 个/)
 // 机器人与真人各自独立计池：同一工种的真人仍可聘请
 for(let i=0;i<15;i++)await act(ps[i],{type:'hire',job:1,mode:2})
 assert.match((await act(ps[15],{type:'hire',job:1,mode:2},400)).error,/只有 5 个/)
 // 独享机器人：每户独占 1 个，5 户占满
 for(let i=0;i<5;i++)await act(ps[i],{type:'hire',job:2,mode:1})
 assert.match((await act(ps[5],{type:'hire',job:2,mode:1},400)).error,/只有 5 个/)
 // 独享真人同理
 for(let i=0;i<5;i++)await act(ps[i],{type:'hire',job:4,mode:3})
 assert.match((await act(ps[5],{type:'hire',job:4,mode:3},400)).error,/只有 5 个/)
 // 混合占用：2 户独享占 2 个实体后，共享只剩 3 个实体 = 9 户
 for(let i=0;i<2;i++)await act(ps[i],{type:'hire',job:3,mode:1})
 for(let i=2;i<11;i++)await act(ps[i],{type:'hire',job:3,mode:0})
 assert.match((await act(ps[11],{type:'hire',job:3,mode:0},400)).error,/只有 5 个/)
 // 共享传播只到共用同一实体的同组住户（最多另外 2 户），不是全部同款住户
 await act(ps[0],{type:'call',job:0})
 const after=(await api('state',ps[0].token))
 const got=after.people.filter(q=>q.shared&&q.shared.source===ps[0].me.id)
 assert.equal(got.length,2)
 const ids=after.people.filter(q=>q.staff[0]===0).map(q=>q.id).sort()
 const at=ids.indexOf(ps[0].me.id)
 const group=ids.slice(Math.floor(at/3)*3,Math.floor(at/3)*3+3)
 assert.deepEqual(got.map(q=>q.id).sort(),group.filter(id=>id!==ps[0].me.id).sort())
 // 追溯：构造历史超限数据（6 户独享真人），超限住户必须先退
 await stop()
 const patch=new DatabaseSync(db)
 const world=JSON.parse(patch.prepare("SELECT body FROM courtyard_world WHERE space='residents-v1'").get().body)
 const target=world.people[ps[5].me.id]
 target.staff[4]=3;target.hired[4]=[3]
 patch.prepare("UPDATE courtyard_world SET body=? WHERE space='residents-v1'").run(JSON.stringify(world))
 patch.close()
 await restart()
 const fresh=await api('state',ps[5].token)
 ps[5].me=fresh.me
 assert.match((await act(ps[5],{type:'rename',name:'超限小院'},400)).error,/超出园区定数/)
 await act(ps[5],{type:'outing',place:0,option:0})
 const before=ps[5].me.coins
 await act(ps[5],{type:'refund',kind:'service',job:4,mode:3})
 assert.equal(ps[5].me.coins,before+serviceCost(4,3)*9500)
 assert.equal(ps[5].me.staff[4],-1)
 // 退掉超限服务后恢复正常
 await act(ps[5],{type:'rename',name:'超限小院'})
 assert.equal(ps[5].me.name,'超限小院')
})

test('逐件退货：每件扣 5%，按实付价退，使用中拦截',async t=>{
 const {api}=await fixture(t)
 const code=randomUUID()
 const login=async i=>{const nick=roster[i].aliases[0];const {challenge,needsSetup}=await api('check',null,{nickname:nick});return api('login',null,{nickname:nick,challenge,code,...(needsSetup?{confirm:code}:{})})}
 const a=await login(0),b=await login(1)
 const act=async(p,data,expected=200)=>{const r=await api('action',p.token,{version:p.me.version,request:randomUUID(),...data},expected);if(expected===200)p.me=r.me;return r}
 await act(a,{type:'build',plot:1,name:'退货小院',choice:[0,0,0],price:quote(a.me,[0,0,0],1)})
 // 商店买入摆件，再以半价卖给邻居
 await act(a,{type:'shop',sku:0})
 const itemId=a.me.items[0].id
 await act(a,{type:'sell',item:itemId,price:6})
 await act(b,{type:'buy',listing:a.me.items[0].listing,price:6})
 assert.equal(b.me.items[0].cost,6)
 // 卖家存档被买方成交改动，先同步再继续操作
 a.me=(await api('state',a.token)).me
 // 二手买入按成交价退，不是按原价
 const before=b.me.coins
 await act(b,{type:'refund',kind:'item',item:b.me.items[0].id})
 assert.equal(b.me.coins,before+6*9500)
 assert.equal(b.me.items.length,0)
 // 使用中的风格不能退；换一套后可退
 assert.match((await act(a,{type:'refund',kind:'style',category:0,style:0},400)).error,/正在使用/)
 await act(a,{type:'shop',sku:1})
 await act(a,{type:'place',item:a.me.items[0].id,slot:0})
 assert.match((await act(a,{type:'refund',kind:'item',item:a.me.items[0].id},400)).error,/请先收回摆件/)
 // 正在使用的服务可以直接退，退后无人服务
 await act(a,{type:'hire',job:2,mode:3})
 const hireCost=serviceCost(2,3)
 const beforeService=a.me.coins
 await act(a,{type:'refund',kind:'service',job:2,mode:3})
 assert.equal(a.me.coins,beforeService+hireCost*9500)
 assert.equal(a.me.staff[2],-1)
 // 重复退同一件被拒
 await act(a,{type:'refund',kind:'service',job:2,mode:3},400)
 // 一键退房：地皮 + 当前三件风格，逐件计税
 const base=land[0].cost+prices[0][0]+prices[1][0]+prices[2][0]
 const beforeHouse=a.me.coins
 await act(a,{type:'refund',kind:'house'})
 assert.equal(a.me.coins,beforeHouse+base*9500)
 assert.equal(a.me.plot,0)
 assert.equal(a.me.name,'')
 assert.deepEqual(a.me.owned,[[],[],[]])
 // 退房后摆件回到仓库且可继续退
 assert.ok(a.me.items.every(i=>i.slot===-1))
 await act(a,{type:'refund',kind:'house'},400)
})

test('搬家：只换地皮、按差额补退、不收手续费，占用与非法输入拦截',async t=>{
 const {api}=await fixture(t)
 const code=randomUUID()
 const login=async i=>{const nick=roster[i].aliases[0];const {challenge,needsSetup}=await api('check',null,{nickname:nick});return api('login',null,{nickname:nick,challenge,code,...(needsSetup?{confirm:code}:{})})}
 const a=await login(0),b=await login(1)
 const act=async(p,data,expected=200)=>{const r=await api('action',p.token,{version:p.me.version,request:randomUUID(),...data},expected);if(expected===200)p.me=r.me;return r}
 await act(a,{type:'build',plot:1,name:'搬家小院',choice:[2,3,4],price:quote(a.me,[2,3,4],1)})
 await act(b,{type:'build',plot:2,name:'邻居小院',choice:[0,0,0],price:quote(b.me,[0,0,0],2)})
 // 先摆一件摆件、聘一项服务，确认搬家后原样跟随
 await act(a,{type:'shop',sku:0})
 await act(a,{type:'place',item:a.me.items[0].id,slot:0})
 await act(a,{type:'hire',job:0,mode:1})
 const itemBefore=a.me.items[0].id,staffBefore=[...a.me.staff],nameBefore=a.me.name
 // 边界：搬到自己的地、搬到已占用地、非法地块、报价不符
 assert.match((await act(a,{type:'move',plot:1,price:0},400)).error,/你已经住在这块地上了/)
 assert.match((await act(a,{type:'move',plot:2,price:6},400)).error,/这块地已有人入住/)
 assert.match((await act(a,{type:'move',plot:31,price:0},400)).error,/地块无效/)
 assert.match((await act(a,{type:'move',plot:0,price:0},400)).error,/地块无效/)
 assert.match((await act(a,{type:'move',plot:5,price:999},400)).error,/报价已变化/)
 // 搬贵：1 号(100) → 5 号(124)，补 24 万
 const diffUp=land[4].cost-land[0].cost
 assert.equal(diffUp,24)
 const beforeUp=a.me.coins
 await act(a,{type:'move',plot:5,price:diffUp})
 assert.equal(a.me.plot,5)
 assert.equal(a.me.coins,beforeUp-diffUp*10000)
 // 搬便宜：5 号(124) → 3 号(112)，退 12 万（退差价不收手续费）
 const diffDown=land[2].cost-land[4].cost
 assert.equal(diffDown,-12)
 const beforeDown=a.me.coins
 await act(a,{type:'move',plot:3,price:diffDown})
 assert.equal(a.me.plot,3)
 assert.equal(a.me.coins,beforeDown-diffDown*10000)
 // 院名、风格、摆件、服务全部原样跟随
 assert.equal(a.me.name,nameBefore)
 assert.deepEqual(a.me.choice,[2,3,4])
 assert.equal(a.me.items[0].id,itemBefore)
 assert.equal(a.me.items[0].slot,0)
 assert.deepEqual(a.me.staff,staffBefore)
 // 原地不动的报价为 0 也被拒（重复搬家）
 assert.match((await act(a,{type:'move',plot:3,price:0},400)).error,/你已经住在这块地上了/)
 // 搬家后仍可正常改造小院（地皮已付，改造只算风格）
 const restyle=quote(a.me,[5,3,4],3)
 assert.equal(restyle,prices[0][5])
 await act(a,{type:'build',plot:3,name:'搬家小院',choice:[5,3,4],price:restyle})
 assert.equal(a.me.choice[0],5)
 // 搬家与退房组合无套利：搬贵再搬回原处，净额为 0
 const before=a.me.coins
 await act(a,{type:'move',plot:1,price:land[0].cost-land[2].cost})
 assert.equal(a.me.coins,before-(land[0].cost-land[2].cost)*10000)
 assert.equal(a.me.plot,1)
})

test('文案池：32 个池各 100 条、池内不重复、索引越界安全回落', async () => {
  const { poolKeys, poolSize, textAt, orderOf, placePools, servicePools } = await import('./public/copy.mjs')
  assert.equal(poolKeys.length, 32)
  assert.equal(placePools.length, 9)
  assert.equal(servicePools.length, 5)
  for (const key of poolKeys) {
    const list = Array.from({ length: poolSize(key) }, (_, i) => textAt(key, i))
    assert.equal(list.length, 100, key + ' 条数应为 100')
    assert.equal(new Set(list).size, 100, key + ' 池内有重复文案')
    assert.ok(list.every(s => typeof s === 'string' && s.length >= 8), key + ' 存在残句')
  }
  // 越界、缺失、负数一律回落到第 0 条，保证老存档与异常数据也能显示
  assert.equal(textAt('p0.0', 999), textAt('p0.0', 0))
  assert.equal(textAt('p0.0', -1), textAt('p0.0', 0))
  assert.equal(textAt('p0.0', undefined), textAt('p0.0', 0))
  assert.equal(textAt('不存在的池', 0), '')
  // 排列由种子确定性重算：同种子同结果，不同种子不同结果
  const a = orderOf('p0.0', 12345, 100), b = orderOf('p0.0', 12345, 100), c = orderOf('p0.0', 54321, 100)
  assert.deepEqual(a, b)
  assert.notDeepEqual(a, c)
  assert.deepEqual([...a].sort((x, y) => x - y), Array.from({ length: 100 }, (_, i) => i))
})

test('文案轮换：同一住户不重复、跨住户尽量错开、共享服务同组同文', async t => {
  const { api } = await fixture(t)
  const code = randomUUID()
  const login = async i => { const nick = roster[i].aliases[0]; const { challenge, needsSetup } = await api('check', null, { nickname: nick }); return api('login', null, { nickname: nick, challenge, code, ...(needsSetup ? { confirm: code } : {}) }) }
  const a = await login(0), b = await login(1)
  const act = async (p, data, expected = 200) => { const r = await api('action', p.token, { version: p.me.version, request: randomUUID(), ...data }, expected); if (expected === 200) p.me = r.me; return r }
  // 到达文案：同一位住户连续到达同一场所，索引不重复
  const seen = new Set()
  for (let n = 0; n < 100; n++) {
    await act(a, { type: 'arrive', place: 3 })
    const idx = a.me.copy['p3.0']
    assert.ok(Number.isInteger(idx) && idx >= 0 && idx < 100)
    assert.ok(!seen.has(idx), '同一住户在同一场所出现了重复文案')
    seen.add(idx)
  }
  assert.equal(seen.size, 100)
  // 非法场所被拒
  assert.match((await act(a, { type: 'arrive', place: 9 }, 400)).error, /公共设施/)
  // 活动结果文案随选项分别轮换
  await act(a, { type: 'outing', place: 3, option: 0 })
  assert.ok(Number.isInteger(a.me.copy['p3.1']))
  await act(a, { type: 'outing', place: 3, option: 1 })
  assert.ok(Number.isInteger(a.me.copy['p3.2']))
  assert.equal(a.me.outings[3], 1)
  // 跨住户：另一位住户到达同一场所，拿到的索引与前一位最近用过的错开
  const recent = [...seen].slice(-30)
  await act(b, { type: 'arrive', place: 3 })
  assert.ok(!recent.includes(b.me.copy['p3.0']), '跨住户拿到了近期已用文案')
  // 服务文案每次呼叫都换，且共享同组住户拿到同一条
  for (const p of [a, b]) await act(p, { type: 'build', plot: p === a ? 1 : 2, name: '轮换小院' + p.me.id, choice: [0, 0, 0], price: quote(p.me, [0, 0, 0], p === a ? 1 : 2) })
  await act(a, { type: 'hire', job: 0, mode: 0 })
  await act(b, { type: 'hire', job: 0, mode: 0 })
  const first = (await act(a, { type: 'call', job: 0 })).me.event.copy
  const second = (await act(a, { type: 'call', job: 0 })).me.event.copy
  assert.notEqual(first, second)
  // 共享文案写在接收方身上：b 与 a 共用同一个实体，应看到与 a 本次相同的那一句
  const bState = (await api('state', b.token)).people.find(q => q.id === b.me.id)
  assert.equal(bState.shared.copy, second, '共享同组应看到同一句服务文案')
  assert.equal(bState.shared.source, a.me.id)
})

test('老存档没有文案字段时仍可正常展示', async t => {
  const { api, stop, restart, db } = await fixture(t)
  const code = randomUUID()
  const { challenge, needsSetup } = await api('check', null, { nickname: roster[0].aliases[0] })
  const p = await api('login', null, { nickname: roster[0].aliases[0], challenge, code, ...(needsSetup ? { confirm: code } : {}) })
  await api('action', p.token, { type: 'outing', place: 1, option: 0, request: randomUUID(), version: p.me.version })
  await stop()
  const patch = new DatabaseSync(db)
  const world = JSON.parse(patch.prepare("SELECT body FROM courtyard_world WHERE space='residents-v1'").get().body)
  delete world.people[p.me.id].copy
  patch.prepare("UPDATE courtyard_world SET body=? WHERE space='residents-v1'").run(JSON.stringify(world))
  patch.close()
  await restart()
  const fresh = await api('state', p.token)
  assert.deepEqual(fresh.me.copy, {})
  // 服务事件没有 copy 字段时，前端回落原有文案（此处只验证接口不报错）
  assert.ok(fresh.me.outings[1] === 0)
})

test('健康检查、错误限流和名单隔离',async t=>{
 const f=await fixture(t)
 assert.equal(await (await fetch(f.origin+'/healthz')).text(),'ok')
 for(const path of ['roster.json','private/roster.json','app/engine.mjs','schema.sql','state/peach.sqlite','roster.demo.json']){
  assert.equal((await fetch(f.origin+'/'+path)).status,404)
 }
 for(let i=0;i<45;i++)await f.api('check',null,{nickname:'不在名单'},403)
 await f.api('check',null,{nickname:'不在名单'},429)
})

async function farmFixture(t){
 const f=await fixture(t)
 const code=randomUUID(), nickname=roster[0].aliases[0]
 const {challenge}=await f.api('check',null,{nickname})
 const p=await f.api('login',null,{nickname,challenge,code,confirm:code})
 const act=async (data,status=200)=>{
  const r=await f.api('action',p.token,{version:p.me.version,request:randomUUID(),...data},status)
  if(status===200)p.me=r.me
  return r
 }
 const doFarm=(op,extra={},status)=>act({type:'farm',op,...extra},status)
 const back=(op,extra={},status)=>act({type:'refund',kind:'farm',op,...extra},status)
 const build=()=>act({type:'build',plot:1,name:'桃花田',choice:[0,0,0],price:quote(p.me,[0,0,0],1)})
 // 只回拨隔离库里的照料日期，不改生产时钟，不开放日期参数。
 const past=()=>{
  const db=new DatabaseSync(f.db)
  try{
   const w=JSON.parse(db.prepare('SELECT body FROM courtyard_world').get().body)
   const farm=w.people[p.me.id].farm
   for(const x of [...farm.beds,...farm.birds])x.last='2001-08-01'
   db.prepare('UPDATE courtyard_world SET body=?,rev=rev+1').run(JSON.stringify(w))
  }finally{db.close()}
 }
 return {f,p,act,doFarm,back,build,past}
}

test('自留地 · 旧户默认空地，未入住拦截，浇水按地块限次，出售幂等',async t=>{
 const {p,doFarm:d,build,back,f}=await farmFixture(t)
 assert.equal(p.me.farm.beds[0].paid,0)
 await d('seed',{k:0,price:1},400)
 await build()
 const start=p.me.coins
 await d('bed',{k:1,price:10})
 await d('seed',{k:0,price:0},400)
 await d('seed',{k:0,price:1})
 await d('sow',{k:1,seed:0})
 await back('seed',{k:0,price:1},400)
 await back('bed',{k:1,price:10},400)
 await d('harvest',{k:1},400)
 await d('water',{k:1})
 assert.equal(p.me.farm.beds[1].last,p.me.checkin.today)
 await d('harvest',{k:1})
 await d('harvest',{k:1},400)
 const request=randomUUID()
 for(const qty of [0,-1,.1,2,'1'])await d('sell',{k:0,qty,price:p.me.food.prices[0],day:p.me.food.day},400)
 await d('sell',{k:0,qty:1,price:25},400)
 const sale={k:0,qty:1,price:p.me.food.prices[0],day:p.me.food.day,request}
 await d('sell',sale);await d('sell',sale)
 assert.equal(p.me.coins,start-110000+sale.price)
 await back('bed',{k:1,price:10})
 await d('bed',{k:1,price:10})
 await d('seed',{k:0,price:1})
 await d('sow',{k:1,seed:0})
 await d('water',{k:1,today:'2099-01-01'},400)
 await f.restart()
 assert.deepEqual((await f.api('state',p.token)).me.farm,p.me.farm)
})

test('自留地 · 玉米加工、鸡鸭成年次日下蛋、捡蛋、出售、离线及退款',async t=>{
 const {p,doFarm:d,build,back,past}=await farmFixture(t)
 await build()
 const start=p.me.coins
 await d('seed',{k:2,price:2})
 await d('sow',{k:0,seed:2})
 await d('water',{k:0})
 await d('water',{k:0},400)
 past()
 await d('water',{k:0});await d('harvest',{k:0});await d('mill')
 await d('mill',{},400)
 assert.equal(p.me.farm.grain,12)
 await back('feed',{price:.5},400)
 await d('bird',{k:0,price:5},400)
 for(const k of [0,1]){
  await d('shed',{k,price:k?20:15})
  await d('bird',{k,price:k?8:5})
  await back('shed',{k,price:k?20:15},400)
 }
 const id=p.me.farm.birds[0].id
 await d('name',{id,name:'小花'})
 await d('name',{id,name:'<bad>'},400)
 await d('buyFeed',{qty:10,price:5})
 await d('feed',{id})
 await d('feed',{id},400)
 await d('feed')
 assert.equal(p.me.farm.grain,9)
 assert.equal(p.me.farm.feed,10)
 for(let i=2;i<=6;i++){
  past()
  await d('feed')
  await d('feed',{},400)
  assert.deepEqual(p.me.farm.nest,[Math.max(0,i-3),Math.max(0,i-5)])
 }
 assert.equal(p.me.farm.feed,4)
 assert.equal(p.me.farm.birds[0].name,'小花')
 await d('collect')
 await d('collect',{},400)
 const {prices:rates,day}=p.me.food
 const eggIncome=rates[6]*3+rates[7]
 await d('sell',{k:6,qty:3,price:rates[6],day})
 await d('sell',{k:7,qty:1,price:rates[7],day})
 assert.equal(p.me.coins,start-550000+eggIncome)
 await back('bird',{id,price:50},400)
 await back('bird',{id,price:5})
 await back('shed',{k:0,price:15})
 await back('feed',{price:.5})
 assert.equal(p.me.coins,start-550000+eggIncome+194750)
})

test('自留地 · 满舍、饲料不足、访客只读、并发、搬家与退房恢复',async t=>{
 const {p,doFarm:d,build,act,f,back}=await farmFixture(t)
 await build()
 await d('shed',{k:0,price:15})
 for(let i=0;i<6;i++)await d('bird',{k:0,price:5})
 await d('bird',{k:0,price:5},400)
 await d('buyFeed',{qty:1,price:.5})
 await d('feed',{},400)
 assert.equal((await f.api('state',p.token)).me.farm.feed,1)
 const version=p.me.version
 const replies=await Promise.all([0,1].map(()=>f.api('action',p.token,{type:'farm',op:'feed',id:p.me.farm.birds[0].id,version,request:randomUUID()},null)))
 assert.deepEqual(replies.map(r=>r.status).sort(),[200,409])
 p.me=replies.find(r=>r.status===200).me
 const farm=p.me.farm
 assert.equal(farm.feed,0)
 const r=await act({type:'move',plot:2,price:6})
 assert.deepEqual(p.me.farm,farm)
 const view=r.people[0].farm
 assert.equal(view.birds.length,6)
 assert.deepEqual(Object.keys(view.birds[0]).sort(),['age','kind'])
 assert.equal(view.feed,undefined)
 const leaving=await act({type:'refund',kind:'land'})
 assert.equal(leaving.people[0].farm,null)
 await d('feed',{},400)
 await build()
 assert.deepEqual(p.me.farm,farm)
 await d('seed',{k:1,price:2})
 await act({type:'refund',kind:'house'})
 await back('seed',{k:1,price:2})
 assert.deepEqual(p.me.farm,farm)
})

test('农贸市场与小院的按钮可完成播种、收购、养禽和退还',async t=>{
 const {p,build,act}=await farmFixture(t)
 await build()
 const {farm,farmCard}=await import('./public/farm.mjs')
 const {market}=await import('./public/market.mjs')
 const callbacks=new Map()
 let html='',view=null,seq=0
 const ctx={
  get me(){return p.me},get view(){return view},get people(){return []},
  esc:String,money:n=>n+' 万',clear:()=>callbacks.clear(),
  button(label,fn){const id=++seq;callbacks.set(id,fn);return '<button data-n="'+id+'">'+label+'</button>'},
  open(title,body){html=title+body;assert.doesNotMatch(html,/undefined|NaN|\$\{/)},
  farm:()=>farm(ctx,2),
  async act(data,cb){const r=await act(data);view=r.people[0].farm;cb()}
 }
 async function click(label){
  const re=/<button data-n="(\d+)">([^<]+)<\/button>/g
  const btn=[...html.matchAll(re)].find(m=>m[2]===label)
  assert.ok(btn,'找不到按钮 '+label)
  await callbacks.get(+btn[1])()
 }
 const start=p.me.coins
 market(ctx)
 for(const label of ['花鸟农贸市场 · 买苗、买种、卖收成','买 1 万','确认支付 1 万','选种','播种','浇水','收获','仓房','全卖','确认出售'])await click(label)
 assert.equal(p.me.coins,start-10000+p.me.food.prices[0])
 for(const label of ['禽舍','搭建 15 万','确认支付 15 万','买苗 5 万','确认支付 5 万','去农贸','10 份','确认支付 5 万','全喂 · 用 1 份'])await click(label)
 assert.equal(p.me.farm.feed,9)
 assert.match(html,/成长 1\/3 天/)
 const neighbor=farmCard({id:'p02',farm:view},p.me,ctx.button,()=>{})
 assert.match(neighbor,/只读参观/)
 assert.doesNotMatch(neighbor,/去打理|毛球/)
 await click('仓房');await click('退还');await click('确认退还')
 assert.equal(p.me.farm.feed,8)
 assert.equal(p.me.coins,start-10000+p.me.food.prices[0]-250000+4750)
})

test('全部六款作物的成本、天数与收购价可独立结算',async t=>{
 const {p,build,doFarm:d,past}=await farmFixture(t)
 await build()
 for(const [k,[price,days,sale]] of [[1,1,2.5],[2,2,6],[2,2,5],[4,3,12],[8,5,25],[30,10,70]].entries()){
  const start=p.me.coins
  await d('seed',{k,price});await d('sow',{k:0,seed:k})
  for(let i=0;i<days;i++){
   await d('harvest',{k:0},400)
   past();await d('water',{k:0})
  }
  await d('harvest',{k:0});const unit=p.me.food.prices[k]
  assert.ok(unit>=sale*10000&&unit<=sale*12000)
  await d('sell',{k,price:unit,qty:1,day:p.me.food.day})
  assert.equal(p.me.coins,start+unit-price*10000)
 }
})


import {foodToday,five} from './engine.mjs'
import {goods} from './public/catalog.mjs'
test('食堂 · 北京时间分三批放量、午夜清算、八样行情保底且每日全园一致',()=>{
 const at=s=>Date.parse('2026-12-18T'+s+':00+08:00')
 const get=(s,w={})=>foodToday(w,'p01',at(s))
 const a=get('00:00'),b=get('12:00'),c=get('18:00')
 assert.deepEqual(a,get('11:59'));assert.deepEqual(b,get('17:59'))
 for(const [i,r] of c.orders.entries()){
  assert.equal(r.released,r.total)
  assert.ok(r.released>b.orders[i].released&&b.orders[i].released>a.orders[i].released)
  assert.equal(r.price,Math.round(c.prices[r.k]*1.3))
 }
 const old={kitchen:{day:'2026-12-17',used:[123],expense:10,thanks:[{}]}}
 assert.deepEqual(get('00:00',old),a)
 assert.deepEqual(a.prices,foodToday({},'p02',at('23:59')).prices)
 assert.notDeepEqual(a.prices,a.yesterday)
 assert.deepEqual(a.yesterday,foodToday({},'p01',at('00:00')-1).prices)
 for(const [k,g] of goods.entries())assert.ok(a.prices[k]>=g.sale*10000&&Number.isSafeInteger(a.prices[k]))
})
test('棋盘 · 四向五连、长连、断点与行尾不能跨行',()=>{
 for(const step of [1,13,12,14]){
  const arr=[40,1,40+step,2,40+step*2,3,40+step*3,4,40+step*4]
  if(step===12)for(let j=0;j<arr.length;j+=2)arr[j]+=5
  assert.equal(five(arr),true)
  assert.equal(five(arr.slice(0,-2)),false)
 }
 assert.equal(five([10,41,11,42,12,43,13,44,14]),false)
 assert.equal(five([1,41,2,42,3,43,5,44,6]),false)
 assert.equal(five([1,41,2,42,3,43,5,44,6,45,4]),true)
})
async function village(t,count=3,fixedNow){
 const f=await fixture(t,fixedNow)
 const all=[]
 const state=async p=>{
  const r=await f.api('state',p.token)
  Object.assign(p,r);return r
 }
 const act=async(p,data,status=200)=>{
  const r=await f.api('action',p.token,{version:p.me.version,request:randomUUID(),...data},status)
  if(r.status===200)Object.assign(p,r)
  return r
 }
 for(let i=0;i<count;i++){
  const code=randomUUID(),nickname=roster[i].aliases[0]
  const {challenge}=await f.api('check',null,{nickname})
  const p=await f.api('login',null,{nickname,challenge,code,confirm:code})
  const choice=[0,0,0]
  await act(p,{type:'build',plot:i+1,choice,name:'桃源'+(i+1),price:quote(p.me,choice,i+1)})
  all.push(p)
 }
 const patch=fn=>{
  const db=new DatabaseSync(f.db)
  try{
   const w=JSON.parse(db.prepare('SELECT body FROM courtyard_world').get().body)
   fn(w)
   db.prepare('UPDATE courtyard_world SET body=?,rev=rev+1').run(JSON.stringify(w))
  }finally{db.close()}
 }
 const chess=(p,op,data={},status)=>act(p,{type:'chess',op,...data},status)
 const start=async(split=true,invite=null)=>{
  await chess(all[0],'open',{tier:1,split,invite,fee:30000})
  return all[0].me.hall.rooms[0].id
 }
 return {all,f,act,state,patch,chess,start}
}
test('食堂 · 单户限额、入账去重、过期价拒绝、两户争最后一份只成交一次',async t=>{
 const {all,act,state,patch}=await village(t)
 const [a,b,c]=all,k=6
 const {day,prices,orders}=a.me.food
 const offer=orders.find(q=>q.k===k)
 const {price,limit}=offer
 patch(w=>{for(const p of all){w.people[p.me.id].farm=structuredClone(p.me.farm);w.people[p.me.id].farm.produce[k]=10}})
 const start=a.me.coins
 const supply={type:'deliver',day,k,price,qty:limit,request:randomUUID()}
 await act(a,{...supply,day:'2000-01-01'},400)
 await act(a,{...supply,price:price+1},400)
 await act(a,{...supply,qty:limit+1},400)
 await act(a,{type:'farm',op:'sell',k,qty:1,price:prices[k],day:'2000-01-01'},400)
 await act(a,supply);await act(a,supply)
 assert.equal(a.me.coins,start+limit*price)
 assert.equal(a.me.farm.produce[k],10-limit)
 assert.equal(a.me.food.thanks[0].name,a.me.name)
 assert.equal(a.me.food.expense,limit*price)
 await act(a,{...supply,request:randomUUID(),qty:1},400)
 patch(w=>{w.kitchen.used[k]=offer.released-1})
 const both=await Promise.all([b,c].map(p=>act(p,{type:'deliver',day,k,price,qty:1},null)))
 assert.deepEqual(both.map(x=>x.status).sort(),[200,400])
 await state(b);await state(c)
 assert.equal(b.me.farm.produce[k]+c.me.farm.produce[k],19)
 assert.equal(b.me.food.expense,(limit+1)*price)
 assert.equal(c.me.food.orders.find(o=>o.k===k).left,0)
})
test('棋牌室 · 定向邀约、婉拒、撤桌、无余额不扣款、同时入座与重试',async t=>{
 const {all:[a,b,c],state,chess,start,patch}=await village(t)
 const total=a.me.coins+b.me.coins+c.me.coins
 let table=await start(false,b.me.id)
 await state(c);assert.equal(c.me.hall.rooms.length,0)
 await chess(c,'join',{table,fee:30000,split:false},400)
 await chess(b,'decline',{table});await state(a)
 table=await start();await chess(a,'cancel',{table})
 assert.equal(a.me.hall.earned,0)
 table=await start(true)
 const cash=b.me.coins
 patch(w=>{w.people[b.me.id].coins=0})
 await chess(b,'join',{table,fee:30000,split:true},400)
 patch(w=>{w.people[b.me.id].coins=cash})
 await state(a);assert.equal(a.me.hall.earned,0)
 const data={table,fee:30000,split:true,request:randomUUID()}
 const results=await Promise.all([b,c].map(p=>chess(p,'join',data,null)))
 assert.deepEqual(results.map(r=>r.status).sort(),[200,400])
 const winner=results[0].status===200?b:c
 await chess(winner,'join',data)
 await state(a);await state(b);await state(c)
 assert.equal(a.me.hall.earned,30000)
 assert.equal(a.me.hall.stats.paid,15000)
 assert.equal(winner.me.hall.stats.paid,15000)
 assert.equal(a.me.coins+b.me.coins+c.me.coins,total-30000)
})
test('棋牌室 · 轮次和观战权限、断线重连、五连获胜、输赢不转账、战绩有界',async t=>{
 const {all:[a,b,c],f,state,chess,start}=await village(t)
 const cash=a.me.coins,other=b.me.coins
 const table=await start(false)
 await chess(b,'join',{table,split:false,fee:30000});await state(a)
 await chess(c,'play',{table,ply:0,cell:25},400)
 await chess(b,'play',{table,ply:0,cell:25},400)
 await chess(a,'play',{table,ply:0,cell:169},400)
 await chess(a,'play',{table,ply:1,cell:25},400)
 for(const [ply,cell] of [80,1,81,2,82,3,83,4,84].entries()){
  if(ply===1)await chess(b,'play',{table,ply,cell:80},400)
  await chess(ply%2?b:a,'play',{table,ply,cell})
  if(ply===4){
   await f.restart();await state(c);await state(a)
   assert.deepEqual(c.me.hall.rooms[0].moves,[80,1,81,2,82])
   assert.deepEqual(c.me.hall.rooms,a.me.hall.rooms)
  }
 }
 await state(b)
 assert.equal(a.me.coins,cash-30000);assert.equal(b.me.coins,other)
 assert.deepEqual(a.me.hall.recent[0].moves,[80,1,81,2,82,3,83,4,84])
 assert.equal(a.me.hall.stats.wins,1);assert.equal(b.me.hall.stats.losses,1)
 assert.equal(a.me.hall.rooms.length,0)
 assert.equal(b.me.hall.stats.history[0].opponent,a.me.name)
 for(let i=0;i<9;i++){
  const table=await start()
  await chess(b,'join',{table,fee:30000,split:true})
  await chess(b,'resign',{table});await state(a)
 }
 assert.equal(a.me.hall.stats.best,10)
 assert.equal(a.me.hall.stats.history.length,8)
 assert.equal(a.me.hall.recent.length,6)
 assert.equal(a.me.hall.leaders[0].wins,10)
})
test('棋牌室 · 等桌过期免费，超时负场只结算一次，重新进入可继续开桌',async t=>{
 const {all:[a,b],patch,state,chess,start,act}=await village(t,2)
 const expire=()=>patch(w=>{w.tables[0].until=Date.now()-1000})
 await start();expire();await state(a)
 assert.equal(a.me.hall.rooms.length,0);assert.equal(a.me.hall.earned,0)
 const table=await start(false)
 await chess(b,'join',{table,fee:30000,split:false});await state(a)
 await act(a,{type:'refund',kind:'land'},400)
 expire();await state(a);await state(a);await state(b)
 assert.equal(a.me.hall.stats.losses,1);assert.equal(b.me.hall.stats.wins,1)
 await start()
 await state(b)
 assert.equal(b.me.hall.stats.wins,1);assert.equal(b.me.hall.earned,30000)
})


test('食堂和棋桌的按钮 · 从收购交货到邀请、入座、确认落子与认输',async t=>{
 const {all:[a,b],patch,state,act}=await village(t,2,mealTime('09:00'))
 const {diningPanel}=await import('./public/dining.mjs')
 const {foodPanel}=await import('./public/farm.mjs')
 const {chess}=await import('./public/chess.mjs')
 patch(w=>{w.people[a.me.id].farm=structuredClone(a.me.farm);w.people[a.me.id].farm.produce[6]=2})
 await state(a)
 let player=a, html='',seq=0
 const buttons=new Map()
 const ctx={
  get me(){return {...player.me,hall:{...player.me.hall,now:player.serverTime}}},
  get people(){return player.people},
  money:n=>n+' 万',esc:String,
  clear:()=>buttons.clear(),
  button(label,fn,cls,extra=''){
   const id=++seq
   buttons.set(id,{label,fn,extra})
   return '<button data-n="'+id+'">'+label+'</button>'
  },
  open(title,body){html=body;assert.doesNotMatch(html,/NaN|undefined|\$\{/)},
  dine:state=>diningPanel(ctx,state),
  food:(id,hint)=>foodPanel(ctx,id,hint),
  chess:(id,point)=>chess(ctx,id,point),
  act:async(data,cb)=>{await act(player,data);cb()}
 }
 async function tap(title){
  const entry=[...buttons].find(([id,v])=>(v.label.startsWith(title)||v.extra.includes(title))&&html.includes('data-n="'+id+'"')&&!v.extra.includes('disabled'))
  assert.ok(entry,'缺少按钮 '+title)
  await entry[1].fn()
 }
 ctx.food('market');await tap('食堂采购');await tap('交 2 份');await tap('确认交货')
 assert.equal(player.me.farm.produce[6],0)
 await tap('园区账本');assert.match(html,/累计棋牌室/)
 const balance=a.me.coins
 await tap('去食堂点餐');await tap('茶点');await tap('增加豆花');await tap('增加豆花')
 await tap('结账 / 请客');await tap('桃源2');await tap('继续点餐');await tap('早餐')
 await tap('免费领');assert.equal(a.me.coins,balance)
 await tap('回到菜单');await tap('结账 / 请客');assert.match(html,/已选 1 户/)
 assert.match(html,/确认支付 0.6 万/);await tap('减少豆花');await tap('确认支付 0.3 万')
 assert.equal(a.me.coins,balance-3000);assert.match(html,/已邀请 桃源2/)
 await tap('回到菜单');assert.doesNotMatch(html,/结账 \/ 请客/)
 player=b;await state(b);ctx.dine();await tap('茶点');await tap('增加豆花')
 await tap('结账 / 请客');await tap('桃源1');await tap('继续点餐');await tap('请柬');await tap('免费赴约')
 assert.match(html,/桃源1 请客/);assert.equal(b.me.dining.revenue,3000)
 await tap('回到菜单');await tap('结账 / 请客')
 assert.match(html,/已选 1 户/);assert.match(html,/豆花/);assert.match(html,/确认支付 0.3 万/)
 player=a;await state(a)
 ctx.chess();await tap('选茶开桌');await tap('桃源2');await tap('确认开桌')
 player=b;await state(b);ctx.chess();await tap('入座');await tap('确认入座并开局')
 player=a;await state(a);ctx.chess();await tap('第7行第7列 空位')
 assert.equal(a.me.hall.rooms[0].moves.length,0)
 await tap('确认落子');assert.deepEqual(a.me.hall.rooms[0].moves,[84])
 player=b;await state(b);ctx.chess();await tap('认输');await tap('确认认输')
 assert.equal(b.me.hall.stats.losses,1)
 await tap('棋友榜');await tap('回看');await tap('上一步')
 assert.match(html,/第 0 \/ 1 手/)
 await tap('下一步');assert.match(html,/第 1 \/ 1 手/)
})


import {serveMeal,diningToday} from './engine.mjs'
const mealTime=h=>Date.parse('2026-12-18T'+h+':00+08:00')
function mealWorld(){
 const people={}
 for(const id of ['a','b','c'])people[id]={id,name:'小院'+id,coins:1000000,version:0,plot:1,logs:[]}
 return {people}
}
test('食堂 · 北京时间切餐、零余额免费、每餐一次、错过无损失',()=>{
 const w=mealWorld(),{a,b}=w.people
 a.coins=0
 const before=structuredClone(b)
 for(const [i,[start,end,name]] of [['00:00','04:59','热水'],['05:00','10:59','白粥'],['11:00','16:59','蛋炒饭'],['17:00','23:59','阳春面']].entries()){
  const now=mealTime(start),{day,period,basicTaken}=diningToday(w,a,now)
  assert.equal(period,i);assert.equal(basicTaken,false)
  const input={op:'basic',day,period}
  serveMeal(w,a,input,now)
  assert.deepEqual(a.lastMeal.items,[[name,1]])
  assert.equal(diningToday(w,a,mealTime(end)).basicTaken,true)
  assert.throws(()=>serveMeal(w,a,input,mealTime(end)),/领过/)
  assert.throws(()=>serveMeal(w,a,input,mealTime(end)+60000),/更换/)
  diningToday(w,b,now)
 }
 assert.equal(a.coins,0);assert.deepEqual(b,before)
 assert.equal(diningToday(w,a,mealTime('05:00')+86400000).basicTaken,false)
})
test('食堂 · 旧账补锅，混合来源按锅出菜，售罄不回补，跨日清台',()=>{
 const w=mealWorld(),{a}=w.people,now=mealTime('12:00')
 const {day,period}=diningToday(w,a,now)
 w.kitchen={day,byHome:{a:[0,0,1,1,1,1,0,1],b:[0,0,0,0,0,0,1,1]}}
 assert.deepEqual(diningToday(w,a,now).specials.map(s=>s.left),[4,3,4,8,6])
 const order={op:'order',day,period,lines:[{group:'local',i:0,qty:4,price:60000}],total:240000}
 serveMeal(w,a,order,now)
 assert.deepEqual(a.lastMeal.sources,['小院a','小院b'])
 assert.throws(()=>serveMeal(w,a,order,now),/余量/)
 assert.equal(a.coins,760000)
 const next=diningToday(w,a,now+86400000)
 assert.ok(next.specials.every(s=>!s.left));assert.equal(next.revenue,0);assert.equal(next.totalRevenue,240000)
})
test('食堂 · 茶点全天、按份核价、拒绝改价和超支、请客只付一桌、请柬到期',()=>{
 const w=mealWorld(),{a,b,c}=w.people,now=mealTime('02:00')
 const {day,period}=diningToday(w,a,now)
 const line={group:'snack',i:0,price:3000,qty:3}
 const order={day,period,op:'order',lines:[line],total:9000,guests:['b','c']}
 for(const bad of [{total:0},{guests:['a']},{guests:['b','b']},{guests:['x']},{lines:[line,line]},...[
  {qty:1.2},{qty:0},{qty:100},{price:1},{i:-1},{group:'main'},{group:'local',price:60000}
 ].map(v=>({lines:[{...line,...v}]}))]){
  assert.throws(()=>serveMeal(w,a,{...order,...bad},now))
 }
 a.coins=8999;assert.throws(()=>serveMeal(w,a,order,now),/余额/);assert.equal(b.mealInvites,undefined)
 a.coins=9000;serveMeal(w,a,order,now)
 assert.equal(a.coins,0);assert.equal(w.mealIncome.total,9000)
 const invitation={op:'attend',ticket:b.mealInvites[0].id}
 assert.throws(()=>serveMeal(w,a,invitation,now))
 serveMeal(w,b,invitation,now+86399999)
 assert.equal(b.coins,1000000);assert.equal(b.lastMeal.total,0)
 assert.throws(()=>serveMeal(w,b,invitation,now+86399999))
 assert.throws(()=>serveMeal(w,c,invitation,now+86400000))
 assert.equal(diningToday(w,c,now+86400000).invites.length,0)
})
test('食堂 · 旧请柬没有来源仍可免费赴约，不沿用上一笔付款编号',()=>{
 const w=mealWorld(),{a}=w.people,now=mealTime('12:00')
 a.lastMeal={orderRequest:randomUUID(),sources:['之前的供货户']}
 const ticket={id:randomUUID(),host:'老邻居',items:[['奶香玉米烙',1]],until:now+60000}
 a.mealInvites=[ticket]
 serveMeal(w,a,{op:'attend',ticket:ticket.id},now)
 assert.deepEqual(a.lastMeal.sources,[])
 assert.equal(a.lastMeal.host,ticket.host)
 assert.deepEqual(a.lastMeal.items,ticket.items)
 assert.equal(a.lastMeal.total,0)
 assert.equal(a.coins,1000000)
 assert.ok(!Object.hasOwn(a.lastMeal,'orderRequest'))
 assert.equal(a.mealInvites.length,0)
})
test('食堂 · 实际交鸭蛋、凑锅、整桌请客去重、重启赴约、两户抢最后一份',async t=>{
 const {all,f,act,state,patch}=await village(t,3,mealTime('12:00'))
 const [a,b,c]=all,{day,period}=a.me.dining
 const price=a.me.food.orders.find(q=>q.k===7).price
 patch(w=>{for(const p of all){w.people[p.me.id].farm=structuredClone(p.me.farm);w.people[p.me.id].farm.produce[7]=1}})
 const supply={type:'deliver',day,k:7,price,qty:1}
 const pumpkin=p=>p.me.dining.specials.find(s=>s.i===1)
 await act(a,supply);assert.equal(pumpkin(a).left,0)
 await act(b,supply);assert.equal(pumpkin(b).left,3)
 const line={group:'local',i:1,qty:1,price:25000}
 const buy={type:'dine',day,period,op:'order',lines:[line],total:25000}
 const order={...buy,request:randomUUID(),guests:[c.me.id],lines:[{...line,qty:2},{group:'main',i:3,price:25000,qty:1}],total:75000}
 const money=b.me.coins
 await act(b,order);await act(b,order)
 assert.equal(b.me.coins,money-75000);assert.equal(pumpkin(b).left,1)
 assert.deepEqual(b.me.dining.receipt.sources,[a.me.name,b.me.name])
 assert.equal(b.me.dining.receipt.orderRequest,order.request)
 assert.equal(b.me.dining.revenue,75000);assert.equal(b.me.food.expense,2*price)
 assert.ok(b.people.every(p=>!p.mealInvites&&!p.lastMeal))
 await f.restart();await state(c)
 assert.equal(c.me.dining.invites.length,1)
 assert.deepEqual(c.me.dining.invites[0].sources,[a.me.name,b.me.name])
 assert.ok(!JSON.stringify(c).includes(order.request))
 await state(b);assert.equal(b.me.dining.receipt.orderRequest,order.request)
 const attend={type:'dine',op:'attend',ticket:c.me.dining.invites[0].id}
 const original=c.me.coins
 await act(c,attend);await act(c,attend,400)
 assert.equal(c.me.coins,original);assert.equal(c.me.dining.basicTaken,false)
 assert.deepEqual(c.me.dining.receipt.sources,b.me.dining.receipt.sources)
 assert.ok(!Object.hasOwn(c.me.dining.receipt,'orderRequest'))
 assert.ok(!JSON.stringify(c).includes(order.request))
 const results=await Promise.all([a,c].map(p=>act(p,buy,null)))
 assert.deepEqual(results.map(r=>r.status).sort(),[200,400])
 await state(b)
 assert.equal(pumpkin(b).left,0);assert.equal(b.me.dining.totalRevenue,100000)
})

// 运行实际结账按钮和 act，替换浏览器外壳；付款、查单使用真实 HTTP 和隔离 SQLite。
async function checkoutFixture(t,fault){
 const {all:[a,b],f,state}=await village(t,2,Date.parse('2026-12-19T09:00:00+08:00'))
 await state(a)
 const {diningPanel}=await import('./public/dining.mjs')
 const {foodPanel}=await import('./public/farm.mjs')
 const requests=[],before=a.me.coins
 let loseQuery=false
 async function transport(path,options){
  const cmd=JSON.parse(options.body)
  if(path==='/api/state'&&loseQuery){loseQuery=false;throw Error('暂时离线')}
  if(cmd.type!=='dine'||cmd.op!=='order')return fetch(f.origin+path,options)
  requests.push({request:cmd.request,version:cmd.version})
  if(requests.length===1&&fault==='before')throw Error('请求未送达')
  const result=await fetch(f.origin+path,options)
  if(requests.length===1&&['502','offline','400','empty'].includes(fault)){
   await result.arrayBuffer()
   loseQuery=fault==='offline'
   if(fault==='400')return Response.json({error:'网关异常'},{status:400})
   if(fault==='empty')return Response.json({})
   return new Response('Bad Gateway',{status:502})
  }
  return result
 }
 const sheet={addEventListener(){},showModal(){this.open=true},close(){this.open=false}}
 const alert={scrollIntoView(){}}
 const doc={querySelector:s=>s==='#sheet'?sheet:s==='#modal-error'?alert:{addEventListener(){}}}
 const values=new Map()
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)}
 const source=readFileSync(new URL('public/app.mjs',import.meta.url),'utf8')
  .replace(/^import .*$/gm,'').split(/\r?\nstart\(\)\r?\n/)[0]
 const mount=Function('document','localStorage','sessionStorage','fetch','diningPanel','foodPanel','initial',
  source+'\nrender=()=>{}; page="home"; token=initial.token; assign(initial); showDining(); return {popFns,showFood,poll}')
 const {popFns,showFood,poll}=mount(doc,storage,storage,transport,diningPanel,foodPanel,a)
 async function tap(...labels){
  for(const label of labels){
   const btn=[...sheet.innerHTML.matchAll(/<button\b([^>]*)>(.*?)<\/button>/gs)].find(([,attr,body])=>
    !attr.includes('disabled')&&(body===label||attr.includes('aria-label="'+label+'"')))
   assert.ok(btn,'缺少按钮 '+label)
   await popFns.get(Number(btn[1].match(/data-x="(\d+)"/)[1]))()
  }
 }
 const pay='确认支付 0.3 万'
 const buy=()=>tap('茶点','增加豆花','结账 / 请客','桃源2',pay)
 async function verify(count){
  await state(a);await state(b)
  assert.equal(before-a.me.coins,3000*count)
  assert.equal(a.me.dining.totalRevenue,3000*count)
  assert.equal(b.me.dining.invites.length,count)
  assert.match(sheet.innerHTML,/已结账/);assert.doesNotMatch(sheet.innerHTML,/确认支付/)
  assert.equal(values.has('peach-meal'),false)
 }
 return {requests,buy,verify,pay,tap,sheet,showFood,poll}
}
test('食堂 · 付款成功但网关返回 502，自动核实小票，再点相同菜可另开新单',async t=>{
 const {buy,verify,tap,requests}=await checkoutFixture(t,'502')
 await buy();await verify(1);assert.equal(requests.length,1)
 await tap('回到菜单');await buy();await verify(2)
 assert.notEqual(requests[0].request,requests[1].request)
})
test('食堂 · 写库后回执和查单均中断，手动重试只扣一次',async t=>{
 const {buy,verify,tap,pay,requests}=await checkoutFixture(t,'offline')
 await buy();await tap(pay);await verify(1)
 assert.deepEqual(requests[1],requests[0])
})
for(const fault of ['400','empty'])test('食堂 · 网关改写回执为 '+fault+' 仍能定位已付小票',async t=>{
 const {buy,verify,requests}=await checkoutFixture(t,fault)
 await buy();await verify(1);assert.equal(requests.length,1)
})
test('食堂 · 请求未送达，原单可以安全重试',async t=>{
 const {buy,verify,tap,pay,requests}=await checkoutFixture(t,'before')
 await buy();await tap(pay);await verify(1)
 assert.deepEqual(requests[1],requests[0])
})
test('食堂 · 请求未送达后先领免费餐，点菜和客人仍保留',async t=>{
 const {buy,verify,tap,pay,requests,sheet}=await checkoutFixture(t,'before')
 await buy();await tap('继续点餐','早餐','免费领白粥','回到菜单','结账 / 请客')
 assert.match(sheet.innerHTML,/已选 1 户/)
 await tap(pay);await verify(1)
 assert.notEqual(requests[0].request,requests[1].request)
})
test('食堂 · 恢复联网后轮询核单，旧付款按钮消失',async t=>{
 const {buy,verify,poll,requests}=await checkoutFixture(t,'offline')
 await buy();await poll();await verify(1);assert.equal(requests.length,1)
})
test('食堂 · 小白菜采购价精确到 1 金币',async t=>{
 const {sheet,showFood}=await checkoutFixture(t)
 showFood('kitchen')
 assert.match(sheet.innerHTML,/小白菜[\s\S]*?3\.4125 万/)
 assert.doesNotMatch(sheet.innerHTML,/3\.413 万/)
})
