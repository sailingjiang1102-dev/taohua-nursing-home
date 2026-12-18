import { DatabaseSync } from 'node:sqlite'
import {createServer} from 'node:http'
import {existsSync,readFileSync,mkdirSync} from 'node:fs'
import {dirname,isAbsolute} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createGame,rosterIndex} from './engine.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
process.umask(0o077)
const roster=process.env.PEACH_ROSTER
const filePath=process.env.PEACH_DB
if(!roster||!existsSync(roster))throw new Error('正式白名单缺失，无法启动。')
if(!filePath||!isAbsolute(filePath))throw new Error('需要为 PEACH_DB 指定绝对路径。')
let rows
try{rows=JSON.parse(readFileSync(roster,'utf8').replace(/^\uFEFF/,''))}
catch{throw new Error('请检查白名单格式与权限。')}
mkdirSync(dirname(filePath),{recursive:true})
const db=new DatabaseSync(filePath)
db.exec('PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;')
db.exec(readFileSync('schema.sql','utf8'))
const game=createGame({
 first:(sql,...params)=>db.prepare(sql).get(...params),
 run:(sql,...params)=>db.prepare(sql).run(...params).changes,
 all:(sql,...params)=>db.prepare(sql).all(...params)
},rows)
const {groups,aliases}=rosterIndex(rows)
const host=process.env.PEACH_HOST||'127.0.0.1',port=Number(process.env.PEACH_PORT||8765)
const mime={html:'text/html',js:'text/javascript',mjs:'text/javascript',css:'text/css',svg:'image/svg+xml'}
const server=createServer({requestTimeout:15000,headersTimeout:12000},async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'; form-action 'self'")
  res.setHeader('Referrer-Policy','no-referrer')
  if(path==='/healthz'){
   db.prepare('SELECT 1 FROM courtyard_access LIMIT 1').get()
   res.writeHead(200,{'Content-Type':'text/plain'})
   return res.end('ok')
  }
  if(path.startsWith('/api/')){
   // 同源判定：除 PEACH_ORIGIN 外，同时认可请求自身的 Host，避免本地预览（127.0.0.1:3000）被误判为跨站
   let sameSite=false
   if(req.headers.origin&&req.headers.host){
    try{const o=new URL(req.headers.origin);sameSite=o.host===req.headers.host}catch{}
   }
   if(req.headers['sec-fetch-site']==='cross-site'||(req.headers.origin&&process.env.PEACH_ORIGIN&&req.headers.origin!==process.env.PEACH_ORIGIN&&!sameSite)){
    res.writeHead(403,{'Content-Type':'application/json'})
    return res.end(JSON.stringify({error:'请从游戏页面登录'}))
   }
   const ip=(process.env.PEACH_PROXY==='caddy'&&req.headers['x-real-ip'])||req.socket.remoteAddress
   // 只读汇总：仅返回数字，不含昵称、组号、入住码、令牌或任何存档内容
   if(path==='/api/status'&&req.method==='GET'){
    const world=db.prepare("SELECT body FROM courtyard_world WHERE space='residents-v1'").get()
    const people=world?Object.values(JSON.parse(world.body).people):[]
    const claims=db.prepare("SELECT uid FROM courtyard_access WHERE space='residents-v1'").all()
    const intact=db.prepare('PRAGMA quick_check').get().quick_check==='ok'
    const consistent=!claims.some(c=>!groups.has(c.uid))&&!people.some(p=>!groups.has(p.id))
    res.writeHead(200,{'Content-Type':'application/json'})
    return res.end(JSON.stringify({groups:groups.size,aliases:aliases.size,claimed:claims.length,players:people.length,houses:people.filter(p=>p.plot).length,integrity:intact&&consistent}))
   }
   const parts=[];let size=0
   for await(const chunk of req){size+=chunk.length;if(size>16384){res.writeHead(413);return res.end()}parts.push(chunk)}
   const result=await game(new Request('http://localhost'+path,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(parts):undefined}),ip)
   res.writeHead(result.status,Object.fromEntries(result.headers))
   return res.end(Buffer.from(await result.arrayBuffer()))
  }
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);return res.end()}
  const file=path==='/'?'index.html':path.slice(1)
  if(!/^[a-zA-Z0-9_-]+\.(?:html|m?js|css|svg)$/.test(file)||!existsSync('public/'+file)){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',mime[file.split('.').pop()]+'; charset=utf-8')
  res.end(readFileSync('public/'+file))
 }catch(e){console.error(e.message);res.writeHead(500);res.end()}
})
server.listen(port,host,()=>console.log('桃花养老院服务就绪，端口 '+port))
for(const event of ['SIGTERM','SIGINT'])process.on(event,()=>server.close(()=>db.close()))
