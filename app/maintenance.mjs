// SQLite snapshots include the game and the residents' code hashes. Never publish these files.
import { DatabaseSync, backup } from 'node:sqlite'
import { createHash, randomUUID } from 'node:crypto'
import { existsSync, linkSync, lstatSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join } from 'node:path'

process.umask(0o077)
const file = process.env.PEACH_DB || '/state/peach.sqlite'
const dir = join(dirname(file), 'backups')
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
const definitions = db => JSON.stringify(db.prepare('SELECT type,name,sql FROM sqlite_schema ORDER BY name').all())
const model = new DatabaseSync(':memory:')
model.exec(schema)
const expected = definitions(model)
model.close()

function check(ok, message) {
  if (!ok) throw new Error(message)
}
function validate(db) {
  db.exec('PRAGMA trusted_schema=OFF')
  check(definitions(db) === expected, '数据库结构与此版本不匹配')
  check(db.prepare('PRAGMA quick_check').get().quick_check === 'ok', 'SQLite 完整性检查失败')
  for (const {space, rev, body} of db.prepare('SELECT * FROM courtyard_world').all()) {
    check(space === 'residents-v1' && Number.isSafeInteger(rev) && rev > 0, '存档版本无效')
    const people = JSON.parse(body)?.people
    check(people && typeof people === 'object' && !Array.isArray(people), '存档数据格式错误')
  }
  for (const {space, uid, salt, digest} of db.prepare('SELECT * FROM courtyard_access').all()) {
    check(space === 'residents-v1' && uid && /^[a-f0-9]{32}$/.test(salt) && /^[a-f0-9]{64}$/.test(digest), '入住码记录格式错误')
  }
  check(!db.prepare('SELECT 1 FROM courtyard_sessions LIMIT 1').get(), '备份仍包含登录会话')
}
const checksum = path => createHash('sha256').update(readFileSync(path)).digest('hex').slice(0,16)
const standalone = path => !['-wal','-shm','-journal'].some(s => existsSync(path+s))

async function save() {
  check(lstatSync(file).isFile(), '存档路径必须为普通文件')
  mkdirSync(dir, {recursive:true, mode:0o700})
  check(lstatSync(dir).isDirectory(), '备份目录不能是符号链接')
  const tmp = join(dir, '.' + randomUUID() + '.tmp')
  writeFileSync(tmp, '', {flag:'wx', mode:0o600})
  try {
    const live = new DatabaseSync(file, {readOnly:true})
    try { await backup(live, tmp) } finally { live.close() }
    const copy = new DatabaseSync(tmp)
    try {
      check(definitions(copy) === expected, '存档结构与此版本不匹配')
      copy.exec('PRAGMA journal_mode=DELETE; PRAGMA secure_delete=ON; DELETE FROM courtyard_sessions; VACUUM;')
      validate(copy)
    } finally { copy.close() }
    const stamp = new Date().toISOString().replace(/[-:.]/g, '')
    const name = 'peach-' + stamp + '-' + checksum(tmp) + '.sqlite'
    linkSync(tmp, join(dir, name)) // Atomic publication without replacing any existing backup.
    return name
  } finally { unlinkSync(tmp) }
}

// Stop the game first. Keep the old data and its replacement in one SQLite transaction.
async function restore(name) {
  const match = /^peach-\d{8}T\d{9}Z-([a-f0-9]{16})\.sqlite$/.exec(name)
  check(match, '请使用备份命令输出的完整文件名，不要带路径')
  const src = join(dir, name)
  check(lstatSync(dir).isDirectory() && lstatSync(src).isFile(), '备份必须是普通文件')
  check(standalone(src), '请选择单文件备份')
  check(checksum(src) === match[1], '备份校验失败，请检查文件完整性')
  const copy = new DatabaseSync(src, {readOnly:true})
  try {
    validate(copy)
    const previous = lstatSync(file, {throwIfNoEntry:false})
    check(previous ? previous.isFile() : standalone(file), '请先检查存档路径和遗留日志')
    const db = new DatabaseSync(file)
    try {
      db.exec('BEGIN IMMEDIATE')
      if (previous) console.log('恢复前备份', await save())
      else db.exec(schema)
      db.exec('DELETE FROM courtyard_sessions; DELETE FROM courtyard_world; DELETE FROM courtyard_access;')
      const putWorld = db.prepare('INSERT INTO courtyard_world (space,rev,body) VALUES (?,?,?)')
      const putAccess = db.prepare('INSERT INTO courtyard_access (space,uid,salt,digest) VALUES (?,?,?,?)')
      for (const row of copy.prepare('SELECT * FROM courtyard_world').all()) putWorld.run(row.space,row.rev,row.body)
      for (const row of copy.prepare('SELECT * FROM courtyard_access').all()) putAccess.run(row.space,row.uid,row.salt,row.digest)
      validate(db)
      db.exec('COMMIT')
    } catch (err) {
      if (db.isTransaction) db.exec('ROLLBACK')
      throw err
    } finally { db.close() }
  } finally { copy.close() }
  console.log('恢复完成，所有住户需重新登录')
}

try {
  check(isAbsolute(file), 'PEACH_DB 必须是绝对路径')
  const [mode, name, extra] = process.argv.slice(2)
  if (mode === 'backup' && name === undefined) console.log(await save())
  else if (mode === 'restore' && name && extra === undefined) await restore(name)
  else throw new Error('用法为 node maintenance.mjs backup 或 node maintenance.mjs restore <备份文件名>')
} catch (err) {
  console.error('维护失败，' + (err instanceof SyntaxError ? '存档内容无效' : err.message))
  process.exitCode = 1
}
