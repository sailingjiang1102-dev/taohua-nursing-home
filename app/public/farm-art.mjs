// 自留地的远景与小图标共用同一套图形。画面只取公开的作物和禽类生长状态。
import {crops,poultry} from './catalog.mjs'
const times=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const oval=(x,y,w,h,c)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/>`
const at=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`
const leaf=(a,c)=>`<path transform="rotate(${a})" d="M0 0 Q-17 -14 0 -28 Q14 -12 0 0" fill="${c}"/>`
const shoots=leaf(-55,'#478356')+leaf(44,'#77a546')+leaf(0,'#a0c45e')
function plant(k,progress=1){
 if(progress<1)return at(0,0,.42+.54*progress,shoots)
 return [
  leaf(-49,'#397b44')+leaf(45,'#5e973a')+leaf(-20,'#90c54e')+leaf(15,'#c7df66')+'<path d="M-9 -13 Q0 5 10 -16 L5 0 H-5Z" fill="#f6f5ba"/>',
  at(2,-19,.6,shoots)+'<path d="M-6 -9Q-11 -23 4 -21Q18 -18 6 -7L-7 4Z" fill="#f58031"/><path d="M-3 -16l6 2m-8 3 6 2" stroke="#ffcb68" stroke-width="2"/>',
  '<path d="M-3 0V-35H2V0" fill="#698639"/>'+oval(2,-21,7,16,'#ffc236')+'<path d="M0 1Q-18 -4 -18 -26Q-3 -22 0 -9Q7 -24 20 -26Q14 -6 0 1" fill="#619743"/><path d="M0 0L14 -22" stroke="#96bf4a" stroke-width="4"/>',
  shoots+oval(-8,-9,10,10,'#c83e2c')+oval(7,-12,11,11,'#f35e33')+oval(5,-16,3,2,'#ffbc77')+at(6,-20,.24,shoots),
  oval(0,-11,19,14,'#356a43')+'<path d="M-5 -23Q-19 -12 -5 1M5 -23Q19 -12 5 1M0 -25V2" stroke="#8bb747" stroke-width="4" fill="none"/>',
  at(0,-19,.55,shoots)+oval(0,-12,7,11,'#f2c271')+'<path d="M0 -8Q-10 -4 -9 4M0 -8L8 1" fill="none" stroke="#efc780" stroke-width="4"/>'+oval(1,-28,5,4,'#c7372a')
 ][k]
}
function bird(k,adult){
 const color=adult?(k?'#fffdf1':'#c86a36'):'#ffda59'
 return `<path d="M-6 -10V0h-6M6 -10V0H0" fill="none" stroke="#ba6127" stroke-width="3" stroke-linecap="round"/>
 <path d="M8 -22Q23 -21 25 -29Q26 -12 13 -11" fill="${adult&&!k?'#345449':color}"/>
 ${oval(2,-15,19,13,color)}
 <path d="M-6 -19Q1 -11 16 -20Q8 -2 -5 -10Q-9 -14 -6 -19" fill="${adult?(k?'#dedaca':'#913f25'):'#e9a633'}"/>
 ${adult&&!k?oval(-13,-38,5,6,'#c03927')+oval(-6,-37,5,5,'#c03927')+oval(-16,-23,5,7,'#c03927'):''}
 ${oval(-10,-28,11,11,color)}
 ${k?oval(-23,-26,8,3,'#e88727'):'<path d="M-20 -31L-28 -27L-19 -24Z" fill="#ec8d23"/>'}
 ${oval(-14,-30,2.3,2.4,'#3a2d22')}${oval(-14.6,-31,.7,.7,'white')}`
}
export function farmIcon(kind,i,adult=false){
 const img=kind==='bird'?bird(i,adult):kind==='egg'?oval(0,-18,14,19,i?'#9fcec2':'#e2ab70')+oval(-5,-25,4,6,'rgba(255,255,255,0.45)') :
 kind==='feed'?'<path d="M-12 -40H12L7 -31Q30 -6 13 0H-13Q-30 -6 -7 -31Z" fill="#c18b52"/><path d="M-11 -32H11" stroke="#764729" stroke-width="3"/>'+at(0,-4,.54,plant(2)):plant(i)
 return `<svg class="farm-icon" viewBox="-32 -50 64 60" aria-hidden="true">${oval(0,1,21,4,'rgba(125,125,65,0.2)')}${img}</svg>`
}
const hut=(x,duck)=>at(x,72,.87,`
 <path d="M-45 11V-24L0 -58L45 -24V11Z" fill="#b87545"/>
 <path d="M-39 10V-22L0 -50L39 -22V10Z" fill="#eab06a"/>
 <path d="M-58 -22L0 -67L58 -22L50 -16L0 -53L-50 -16Z" fill="${duck?'#316352':'#9f4330'}"/>
 <path d="M-57 -24L0 -68L57 -24" fill="none" stroke="${duck?'#649684':'#e07d50'}" stroke-width="6"/>
 <path d="M-14 10V-7a14 14 0 0 1 28 0V10" fill="#623f2c"/>
 ${oval(0,-34,7,7,'#875032')}
 <path d="M-20 18L-13 7H13L20 18" fill="#f7cf84"/>`)
export function farmScene(view){
 const {beds=[null],sheds=[],birds=[]}=view??{}
 const plots=beds.map((c,i)=>{
  if(c===false)return ''
  const x=29+(i%2)*134-(i>1?13:0),y=i<2?87:141
  return at(x,y,1,`<path fill="#986140" d="M8 0H125L116 42H-5Z"/><path fill="#bf8554" d="M8 -5H125L116 36H-5Z"/>
   <path d="M11 6H114M6 23H109" stroke="#93583b" stroke-width="5" stroke-linecap="round"/>
   ${times(8,j=>at(20+j%4*28-(j>3?5:0),7+(j>3?19:0),.78,c?plant(c.sku,c.days/crops[c.sku].days):oval(0,-1,3,1.6,'#e5aa69')))}`)
 }).join('')
 const positions=[0,0]
 const flock=birds.map(({kind,age})=>{
  const i=positions[kind]++
  const adult=age>=poultry[kind].days
  const scale=adult ? .91 : .56+age*.045
  return at(303+kind*124+i%2*55+(Math.floor(i/2)%2)*10,108+Math.floor(i/2)*35,scale,
   oval(0,0,21,5,'rgba(77,96,46,0.22)')+(i%3===0?'<g transform="scale(-1 1)">'+bird(kind,adult)+'</g>':bird(kind,adult)))
 }).join('')
 return `<svg class="farm-scene" viewBox="0 0 540 196" role="img" aria-label="自留地，${beds.filter(c=>c).length} 块地种有庄稼，${birds.length} 只鸡鸭">
 <path fill="#cfe7db" d="M0 0h540v196H0z"/>${oval(177,29,19,19,'#fff1bd')}
 <path d="M0 52Q67 -14 149 45Q205 11 290 47Q368 -25 540 46V77H0Z" fill="#99c5ac"/>
 <path d="M0 58Q68 17 177 52T360 38T540 60V105H0Z" fill="#6a9b79"/>
 <path d="M0 58Q121 47 258 59T540 56V196H0Z" fill="#bdd47e"/>
 <path d="M0 87Q107 42 295 80T540 73V196H0Z" fill="#d7df8c"/>
 <path d="M-4 44H544M-4 57H544" stroke="#ffebbd" stroke-width="6"/>
 ${times(25,i=>at(i*23,66,1,'<path d="M-5 0V-29L0 -35L5 -29V0" fill="#fff4d4"/>'))}
 ${[0,274,530].map((x,i)=>at(x,67,1,`<path d="M0 0V-40" stroke="#8e583c" stroke-width="8"/>${oval(-17,-43,25,18,'#e58c89')}${oval(13,-37,25,20,'#f2a693')}${oval(0,-55,25,21,'#ffc4ae')}${times(12,j=>oval(j*23%45-23,j*17%42-64,3,2,'#fff0cb'))}`)).join('')}
 ${times(60,i=>oval(i*73%536,76+i*17%119,3,1.7,i%2?'#fff8cf':'#a6bd69'))}
 ${oval(457,145,98,42,'#acc570')}${oval(457,143,95,39,'#92ccbd')}${oval(450,140,82,31,'#82bbb2')}
 <path d="M399 148h25m-12 7h30m30 -20h22m-15 6h33" stroke="#d5ebe0" stroke-width="3" stroke-linecap="round"/>
 ${plots}${sheds[0]?hut(351,false):''}${sheds[1]?hut(457,true):''}${flock}
 ${times(11,i=>at(i*53,202,.52+(i%3)*.22,shoots+oval(1,-24,5,5,i%2?'#fff7db':'#fc926d')))}</svg>`
}
