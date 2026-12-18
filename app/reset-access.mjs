// Stop the app before running this local-only command. No HTTP route can reset access.
import {DatabaseSync} from 'node:sqlite'
import {existsSync, readFileSync} from 'node:fs'
import {rosterIndex} from './engine.mjs'
const [id,confirm]=process.argv.slice(2)
const file=process.env.PEACH_DB
if(!file||!existsSync(file))throw Error('未找到现有数据库，取消重置')
const {groups}=rosterIndex(JSON.parse(readFileSync(process.env.PEACH_ROSTER,'utf8').replace(/^\uFEFF/,'')))
if(!groups.has(id)||confirm!=='--confirm')throw Error('请先核实本人身份，提供准确组号和 --confirm')
const db=new DatabaseSync(file)
try{
 db.exec('BEGIN IMMEDIATE')
 const result=db.prepare("DELETE FROM courtyard_access WHERE space='residents-v1' AND uid=?").run(id)
 if(!result.changes)throw Error('此组尚未设置入住码，无需重置')
 db.prepare("DELETE FROM courtyard_sessions WHERE space='residents-v1' AND uid=?").run(id)
 db.exec('COMMIT')
 console.log(id+' 原入住码及会话已作废，存档保留。请住户立即自行设置新码。')
}finally{db.close()}
