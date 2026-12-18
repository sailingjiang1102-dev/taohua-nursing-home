// 公众场所与服务的文案池。无任何依赖，前后端共用同一份。
// 约定：服务端负责轮换并下发「索引」，前端只按索引取文案，不自行推算，避免两端算法漂移。
import p0 from './copy-0.mjs'
import p1 from './copy-1.mjs'
import p2 from './copy-2.mjs'
import p3 from './copy-3.mjs'
import p4 from './copy-4.mjs'
import p5 from './copy-5.mjs'
import p6 from './copy-6.mjs'
import p7 from './copy-7.mjs'
import p8 from './copy-8.mjs'
import svc from './copy-svc.mjs'

export const PER_POOL=100
export const PLACE_COUNT=9
export const SERVICE_COUNT=5

// 每个场所 3 个池：0 到达文案，1 第一项活动结果，2 第二项活动结果
export const placePools=[p0,p1,p2,p3,p4,p5,p6,p7,p8]
export const servicePools=svc

const slots={}
placePools.forEach((set,i)=>set.forEach((list,k)=>{slots['p'+i+'.'+k]=list}))
servicePools.forEach((list,j)=>{slots['s'+j]=list})

export const poolKeys=Object.keys(slots)
export const poolSize=key=>slots[key]?.length||0
// 索引越界或缺失时回落到第 0 条，保证老存档与异常数据也能正常显示
export const textAt=(key,index)=>{
  const list=slots[key]
  if(!list||!list.length)return ''
  return list[Number.isInteger(index)&&index>=0&&index<list.length?index:0]
}

function hashOf(s){
  let h=2166136261
  for(const ch of s){h^=ch.codePointAt(0);h=Math.imul(h,16777619)}
  return h>>>0
}
function rngOf(a){
  return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
}
// 由「池名 + 住户种子」确定性地洗出全排列：同一位住户在同一池内走完一轮之前不会重复，
// 且不需要记录「已用列表」——只存种子与指针，存档体积恒定。
export function orderOf(key,seed,n){
  const rnd=rngOf(hashOf(key)^(seed>>>0))
  const list=Array.from({length:n},(_,i)=>i)
  for(let i=n-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
  return list
}
