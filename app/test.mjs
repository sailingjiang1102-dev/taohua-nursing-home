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

async function fixture(t) {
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
    proc = spawn(process.execPath, ['server.mjs'], {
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
