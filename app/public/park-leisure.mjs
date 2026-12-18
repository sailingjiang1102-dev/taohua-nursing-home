// Four independent façades, all framed at 160 × 120, ground level 111.
const cache = []
export function leisureBuilding(i){
  if(!Number.isInteger(i) || i<0 || i>3) return ''
  if(cache[i]) return cache[i]
  const key='leisure'+i+'-'
  let defs=''
  const paint=(f,s,w,a)=>' fill="'+(f||'none')+'"'+(s?' stroke="'+s+'" stroke-width="'+(w||1)+'"':'')+(a===undefined?'':' opacity="'+a+'"')
  const r=(x,y,w,h,f,s,b,k=0,a)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+k+'"'+paint(f,s,b,a)+'/>'
  const p=(d,f,s,b,a)=>'<path d="'+d+'"'+paint(f,s,b,a)+'/>'
  const l=(d,s,b,a)=>p(d,null,s,b,a)
  const e=(x,y,w,h,f,s,b,a)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'"'+paint(f,s,b,a)+'/>'
  const g=(x,y,body,scale=1,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+scale+')">'+body+'</g>'
  const many=(n,fn)=>Array.from({length:n},(_,k)=>fn(k)).join('')
  const grad=(name,top,base,dir='.16')=>{
    defs+='<linearGradient id="'+key+name+'" x2="'+dir+'" y2="1"><stop stop-color="'+top+'"/><stop offset="1" stop-color="'+base+'"/></linearGradient>'
    return 'url(#'+key+name+')'
  }
  const brown='#64412d',wood='#98552f',gold='#ecac49',cream='#fff6d8',pine='#284e48',blue='#275473'
  const glass=grad('glass','#6396a3','#c2e9da','.56')
  const wall=grad('plaster','#fff5ce','#e2ad76')
  const darkwood=grad('wood','#b76d40','#753922')
  const bushes=grad('shrub','#b5d65c','#438450')
  const shrub=(x,y,z=1)=>g(x,y,e(0,0,16,4,'#203925',null,1,.23)+
    p('M-14 0Q-18-8-10-9Q-10-16-4-14Q-1-21 6-14Q11-14 10-8Q17-8 14 0Q0 4-14 0',bushes,'#40784d',1.2)+
    l('M-9-7q0-5 5-5M-1-14q2-3 5 0M7-6q3-2 5 1','#d8ee91',1.8)+
    e(-6,-5,1.7,1.7,'#ffefad')+e(4,-8,1.9,1.9,'#ffd486'),z)
  const door=(x,y,w,h,c)=>{
    const half=w/2
    return g(x,y,r(0,0,w,h,glass,c,2)+p('M2 2H'+(w-2)+'L2 '+h*.58+'Z',cream,null,0,.29)+
      l('M'+half+' 0V'+h+'M0 9H'+w+'M0 '+(h-6)+'H'+w,c,2)+
      l('M'+(half-3)+' '+(h*.54)+'v6M'+(half+3)+' '+(h*.54)+'v6',cream,1.7))
  }
  const steps=(x,w)=>g(x,104,p('M0 0h'+w+'l6 6H-6Z','#eee4c8','#877359',1)+
    r(-6,6,w+12,2.6,'#bfa582','#897456',.9,1)+l('M-2 2.7H'+(w+2),'#c6af8b',1.3))
  const base=e(80,109,77,8,'#334e37',null,1,.22)+e(80,108,68,5,'#36442a',null,1,.23)+r(13,99,134,10,'#bbae90','#66533d',1.6,2)
  let s=base
  if(i===0){
    const teal=grad('roof','#599b8c','#276459')
    // Glass-fronted reading room with two deep bookshelves and a gilded spine.
    s+=r(14,33,132,70,wall,brown,1.8,2)+r(20,49,120,49,glass,pine,2)
    for(const x of [21,101]){
      const spines=['#c5583c','#ffc867','#39776d','#e1d1a0','#49718a','#a85648']
      const shelf=many(3,j=>g(0,9+j*11,many(8,k=>{
        const h=6+(k+j*2)%4
        return r(2+4.4*k,11-h,3.9,h,spines[(k*5+j)%6],null,0,.4)
      })+r(0,11,38,1.8,wood)))
      s+=g(x,52,r(0,0,38,44,'#764733')+shelf+
        r(0,0,38,8,'#b7ddd2')+p('M0 0H30L0 39ZM20 44L38 17V27L26 44Z','#fff9e6',null,0,.27)+
        l('M19 0V45M0 9H38',pine,1.9)+r(0,0,38,45,null,pine,1.5))
    }
    s+=door(65,49,30,56,pine)+r(9,39,142,8,'#d2914d',brown,1.5,2)
    s+=p('M6 40L22 18H138L154 40Z',teal,pine,2)+many(11,k=>l('M'+(27+k*10.6)+' 21l'+((k-5)*2.1)+' 17','#a7ceb0',1.25,.73))
    s+=r(17,15,126,6,'#327166',pine,1.6,2)+l('M20 16H139','#a7d6b8',1.5)
    s+=p('M48 45V22L80 4L112 22V45Z',wall,brown,1.7)+l('M44 24L80 4L116 24',pine,4)
    s+=p('M54 17Q72 13 80 21Q88 13 106 17L106 40Q92 37 80 44Q68 37 54 40Z',gold,brown,2)
    s+=p('M57 13Q69 11 80 18Q91 11 103 13V36Q90 34 80 40Q70 34 57 36Z',cream,brown,1.7)
    s+=l('M80 18V40',wood,1.8)+l('M61 20Q68 19 75 23M61 26Q68 25 75 29M85 23Q92 19 99 20M85 29Q92 25 99 26','#bc8754',1.65)
    s+=steps(60,40)+shrub(17,108)+shrub(141,107,.87)
  }
  if(i===1){
    const tile=grad('tiles','#7d98a0','#314f5c')
    const night='#293e46'
    s+=r(14,43,132,61,wall,brown,1.6)+r(19,54,122,40,'#ffe7a1',brown,2)
    for(const x of [21,99]){
      s+=g(x,57,r(0,0,40,38,null,brown,2)+many(4,k=>l('M'+(5+k*10)+' 0v38M0 '+(5+k*9)+'h40',wood,1.6)))
    }
    s+=door(65,52,30,53,brown)+r(10,44,140,11,darkwood,brown,2)+l('M13 50H147',gold,1.5)
    for(const x of [13,59,94,140]){
      s+=r(x,47,7,56,darkwood,brown,1.1)+r(x-2,96,11,8,'#cbb99b',brown,1,1)+r(x-2,51,11,5,'#df9750',brown,1,1)
    }
    s+=p('M4 32Q20 35 33 14H127Q140 35 156 32Q146 51 80 48Q14 51 4 32Z',tile,night,2)
    s+=many(13,k=>l('M'+(37+k*7.2)+' 16Q'+(34+k*7.7)+' 28 '+(16+k*10.7)+' '+(41-(k-6)**2*.15),'#acc1bf',1.6))
    s+=l('M27 9Q29 15 35 14H125Q131 15 133 9M4 33Q14 46 80 45Q146 46 156 33',night,5)
    s+=l('M27 8Q29 13 35 12H125Q131 13 133 8M4 32Q14 45 80 44Q146 45 156 32','#90afad',1.8)
    for(const x of [30,130]) s+=g(x,49,l('M0 0V29',wood,2)+e(0,14,9,11,'#db4f33','#8b2c21',1.3)+e(0,14,4,10,'#ff8460')+r(-4,2,8,3,gold)+r(-4,23,8,3,gold))
    // A Go board and stones in place of a written shop sign.
    s+=g(80,29,r(-27,-21,54,43,'#e9b65f',brown,2.4,5)+
      many(4,k=>l('M'+(-18+k*12)+' -16V16M-20 '+(-15+10*k)+'H20','#9f602e',1.2))+
      e(-12,-5,9,9,'#303139','#24232a',1.5)+e(-15,-8,3.3,2,'#858582')+
      e(10,5,10,10,'#fff9df','#754830',1.5)+e(7,2,4,3,'#fff'))
    s+=steps(62,36)+shrub(18,109,.95)+shrub(143,108)
    s+=g(114,97,r(-12,-12,24,24,'#ffefc9',brown,2,4)+e(-5,-5,2.5,2.5,'#aa3925')+e(5,5,2.5,2.5,'#aa3925')+e(0,0,2.5,2.5,'#aa3925'),.94,11)
  }
  if(i===2){
    const azure=grad('sports','#315f84','#8bd0d4','.48')
    const sea=grad('metal','#83d9da','#298f9f')
    const black='#224456'
    s+=r(11,37,138,67,'#eff2e4',blue,1.7,4)+r(15,45,130,53,azure,blue,1.6,2)
    s+=p('M16 47H61L27 97H16ZM75 46H88L56 97H41ZM99 97L131 47H144V59L121 97Z','#ebfff8',null,0,.31)
    for(const x of [34,53,72,91,110,129]) s+=r(x,45,3.5,54,'#e0ece7',blue,.65)
    s+=r(15,59,130,3.4,'#e5efdf',blue,.8)
    s+=p('M7 35L132 11L151 22V39L7 51Z',sea,blue,1.8)+l('M5 34L132 9L152 21',blue,5)+l('M6 33L132 8L152 20',cream,2)
    s+=p('M6 47L152 34V41L6 54Z',cream,blue,1.6)
    s+=r(61,60,37,45,cream,blue,1.3)+door(65,64,29,41,blue)
    // Fitness equipment is visible through the glazing.
    for(const x of [31,113]){
      s+=g(x,90,e(-5,0,7,7,'#9abeb8',black,2)+l('M-5 0L7-13L13 0H-5L-2-13M7-13L5-17H11M-8-13H0',black,2.8)+e(-5,0,2,2,cream))
    }
    s+=g(79,28,r(-30,-18,60,36,cream,blue,2.5,11)+
      g(0,0,r(-24,-3,48,6,'#dd8351',black,1.4,2)+
        many(2,k=>g(k?15:-15,0,r(-4.5,-12,9,24,black,blue,1,3)+r(k?6:-11,-8,5,16,blue,black,1,2)+l('M-2 -8V5','#729ead',1.5))),1,-11))
    s+=steps(62,35)+shrub(16,107,.91)+shrub(141,108,1.08)
  }
  if(i===3){
    const scarlet='#e85e43', cherry='#a73729'
    s+=r(14,30,132,74,wall,brown,1.8,2)+r(17,52,126,46,glass,pine,1.4)
    for(const x of [20,99])s+=g(x,62,r(0,0,42,34,darkwood,brown,1.3)+
      many(3,j=>g(0,2+j*11,many(5,k=>r(2+8*k,0,6,8,[scarlet,'#f9d97c','#69ac7b','#f3b68a'][((k+j)%4)],null,1,1))+r(0,7,42,2,cream))))
    s+=door(65,57,30,48,pine)
    s+=r(12,20,136,20,grad('market','#6eaa67','#3e794f'),pine,1.8,4)+r(15,23,130,14,null,'#cbe590',1.3,3)
    // An apple-shaped crest over the striped canopy.
    s+=g(80,22,e(0,2,20,19,cream,pine,2)+
      p('M0-3Q-16-11-13 4Q-10 16 0 13Q12 17 14 2Q14-10 0-3Z',scarlet,cherry,1.3)+
      l('M0-3Q-1-11-4-14',brown,2.4)+p('M1-8Q4-17 14-15Q12-6 1-8','#79b249',pine,1.2)+l('M-9 4Q-10-1-7-1',cream,2.5))
    s+=p('M6 54L16 37H144L154 54V60H6Z',cream,brown,1.7)
    s+=many(11,k=>{
      const left=6+k*148/11,right=left+148/11,top=16+k*128/11
      const color=k%2?cream:scarlet
      return p('M'+left+' 54L'+top+' 37H'+(top+128/11)+'L'+right+' 54Z',color)+
        p('M'+left+' 54V58q6.72 9 13.45 0V54Z',k%2?'#ffe6b1':'#cd442e',brown,.79)
    })+l('M14 37H146M6 54H154',brown,1.3)
    s+=steps(62,36)+shrub(13,108,.74)+shrub(146,108,.76)
    for(const x of [23,48]){
      s+=g(x,99,r(-12,-8,24,18,wood,brown,1.2,1)+
        many(6,k=>e(-8+(k%3)*8,-8-(k<3?6:0),4.6,4.8,x===23?(k%2?'#90bc48':'#639a49'):(k%2?'#f68132':'#f9bd34'),k%2?'#936535':'#526b2d',.65))+
        r(-12,-5,24,6,'#e9ae65',brown,.86)+r(-12,2,24,6,'#dfa45c',brown,.86))
    }
    s+=g(116,94,p('M-13-10H16L12 3H-10Z','#bdd7ca',blue,1.8)+l('M-23-16H-16L-9 8H14M-12-4H14M-5-10L-4 3M2-10V3M9-10L8 3',blue,1.6)+e(-6,12,3.5,3.5,blue)+e(11,12,3.5,3.5,blue)+l('M-24-16H-18',scarlet,3))
  }
  return cache[i]='<defs>'+defs+'</defs><g stroke-linecap="round" stroke-linejoin="round">'+s+'</g>'
}
