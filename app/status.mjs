// Operator-only checks. Output contains no aliases, group IDs, tokens, or codes.
import {readFileSync,existsSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {rosterIndex} from './engine.mjs'
const file=process.env.PEACH_DB
if(!file||!existsSync(file))throw Error('尚未找到公网数据库')
const {groups,aliases}=rosterIndex(JSON.parse(readFileSync(process.env.PEACH_ROSTER,'utf8').replace(/^\uFEFF/,'')))
const db=new DatabaseSync(file,{readOnly:true})
try{
 db.exec('BEGIN')
 if(db.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw Error('存档完整性异常')
 const rows=db.prepare("SELECT body FROM courtyard_world WHERE space='residents-v1'").get()
 const players=rows?Object.values(JSON.parse(rows.body).people):[]
 const claims=db.prepare("SELECT uid FROM courtyard_access WHERE space='residents-v1'").all()
 if(claims.some(c=>!groups.has(c.uid))||players.some(p=>!groups.has(p.id)))throw Error('存档中的组号和名单不一致')
 console.log(JSON.stringify({groups:groups.size,aliases:aliases.size,claimed:claims.length,players:players.length,houses:players.filter(p=>p.plot).length}))
 db.exec('COMMIT')
}finally{db.close()}
