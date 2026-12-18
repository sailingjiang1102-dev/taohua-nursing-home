// 托管沙箱启动包装：把平台的 PORT 约定映射到应用自身的环境变量。
// 原交付包（WorkBuddy-公网部署）未做任何修改；本文件仅存在于托管发布目录。
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(fileURLToPath(import.meta.url))

// 沙箱要求监听平台注入的 PORT，并绑定 0.0.0.0
process.env.PEACH_HOST = '0.0.0.0'
process.env.PEACH_PORT = process.env.PORT || '3000'

// 存档与正式名单使用绝对路径（server.mjs 启动后会 chdir 到 app/）
process.env.PEACH_DB = process.env.PEACH_DB || join(root, 'state', 'peach.sqlite')
process.env.PEACH_ROSTER = process.env.PEACH_ROSTER || join(root, 'private', 'roster.json')

// 站点源：与平台实际分配的域名精确一致，/api/ 的 Origin 校验据此生效
process.env.PEACH_ORIGIN = process.env.PEACH_ORIGIN || 'https://taohua-nursing-home.app.workbuddy.host'

// 不设 PEACH_PROXY：沙箱反代不保证提供 X-Real-IP，限流按连接地址计算
await import('./app/server.mjs')
