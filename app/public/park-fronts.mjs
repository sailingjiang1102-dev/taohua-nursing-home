// Small forecourts behind the separate building and address layers.
let cached
export function fronts(){
  if(cached)return cached
  const group=(x,y,children,s=1,angle=0)=>'<g transform="translate('+x+' '+y+') rotate('+angle+') scale('+s+')">'+children+'</g>'
  const path=(d,fill,stroke,w=1,alpha=1)=>'<path d="'+d+'" fill="'+(fill||'none')+'" stroke="'+(stroke||'none')+'" stroke-width="'+w+'" opacity="'+alpha+'"/>'
  const line=(d,c,w=1,a)=>path(d,null,c,w,a)
  const oval=(x,y,w,h,c,a=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'" opacity="'+a+'"/>'
  const box=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" rx="'+r+'"/>'
  const many=(n,fn)=>Array.from({length:n},(_,k)=>fn(k)).join('')
  const shade=(x,y,w,h)=>oval(x,y,w,h,'#365936',.24)
  const dark='#5c4330',cream='#fff6d9',pine='#305c52',red='#da5742'
  const green=(x,y,size=1,color='#f6d95d')=>group(x,y,shade(0,0,14,4)+
    path('M-12 0Q-16-7-9-8Q-11-16-3-14Q4-20 6-13Q13-13 11-6Q17-1 11 1Q4 5-12 0','#418352')+
    path('M-11-5Q-10-12-6-11Q-4-19 2-15Q8-17 9-10Q17-6 6-5Q-1 0-11-5','#8abb4d')+
    line('M-7-8q2-4 5-3M3-12q3-1 4 1','#d3e887',2)+oval(-6,-5,2.1,2.2,color)+oval(4,-8,2.3,2.2,color)+oval(8,-3,1.9,1.9,cream),size)
  const lamp=(x,y)=>group(x,y,shade(0,0,9,3)+box(-2,-31,4,31,pine,1)+box(-4,-4,8,5,pine,1)+
    box(-6,-38,12,12,pine,2)+box(-4,-36,8,8,'#ffe598',1)+path('M-8-37L0-44L8-37Z',pine)+oval(0,-34,2.7,2.7,cream))
  function base(color){
    return shade(0,31,104,27)+
      path('M-76-19Q-101-12-98 20Q-103 44-73 50Q-32 57 39 54Q85 57 99 35Q107 7 83-14Z',color,'#b6ab78',1.6)+
      path('M-76-3Q-101 10-93 32Q-90 42-76 42H82Q98 37 94 16Q91-2 80-3Z','#fffbdf',null,1,.46)+
      line('M-93 20h187M-91 32H93M-79 43H78M-88 20l-1 11M-81 32l-2 9M88 20l1 11M81 32l2 9M-69 21l-2 11M69 21l2 11','#b7a678',1.2,.55)+
      shade(1,35,80,8)
  }
  const wheel=(x,y,r)=>oval(x,y,r,r,'#374b48')+oval(x,y,r*.52,r*.52,'#d4e0ce')
  const ambulance=group(93,35,shade(0,4,23,6)+
    path('M-21 0V-8L-15-10L-10-18H17Q21-18 21-14V0Z','#fffdf0','#49605b',1.6)+
    path('M-14-9L-9-16H-5V-9Z','#5196a2')+box(-3,-17,3,15,'#e8dfc1')+
    box(-20,-5,40,3,red)+box(5,-20,8,3,red,1)+box(8,-15,3.3,10,red)+box(5,-12,9.5,3.3,red)+
    box(-21,-7,4,3,'#ffcb55',1)+wheel(-12,1,4.8)+wheel(12,1,4.8),.88)
  const chair=group(95,31,shade(0,8,17,5)+wheel(8,6,4)+oval(-5,0,11,11,pine)+oval(-5,0,8,8,'#c1d3c3')+
    line('M-5 0L-14-21H-19M-7-6H4L10 2H14',pine,2.8)+
    line('M-10-16L-5-5H4','#5186a7',5)+oval(-5,0,2.6,2.6,pine)+line('M-5-12H5V-7',dark,2))
  // Both accessible entrances meet this gently curving ramp along the western edge.
  const curve='M315 475Q289 474 287 492C285 528 300 547 290 578Q279 612 316 613'
  const pathWest=line(curve,'#89a45e',26)+line(curve,'#c5a26a',23)+line(curve,'#fff0bc',20)+
    many(9,j=>line('M'+(j<3?280:j<6?285:281)+' '+(493+13*j)+'l15 -1','#d6c28d',1.3))+
    [[276,493],[279,522],[283,550],[277,580],[278,604],[298,493],[302,521],[305,550],[300,579],[301,599]].map(([x,y])=>
      line('M'+x+' '+y+'v-11','#716447',3)+oval(x,y-11,2.5,2.2,'#f9f1c7')).join('')+
    ['M276 482C273 512 291 531 277 569Q274 581 278 593','M298 482C297 513 312 529 300 568Q296 578 301 588'].map(d=>
      line(d,'#786349',4.1)+line(d,'#fff7cc',1.8)).join('')
  const hospital=group(379,443,base('#e8e1c5')+green(-88,6,1.13,cream)+green(91,-5,1.16,cream)+
    lamp(-95,5)+green(87,48,.88,'#ffc09b')+ambulance)
  const rehab=group(380,582,base('#f0e1b9')+green(-89,-9,.94,'#f79697')+green(86,-2,1.22,'#f79697')+
    lamp(97,-2)+green(76,48,1.14,'#f79697')+chair)
  function basket(x,y,fruit){
    return group(x,y,shade(1,3,15,4)+box(-12,-11,24,14,'#98643a',2)+
      many(7,k=>oval(-9+(k%4)*6+(k>3?3:0),k>3?-15:-10,3.7,4,fruit[k%2]))+
      box(-13,-7,26,4,'#f1be65',.9)+box(-13,-2,26,4,'#e5a754',.9)+line('M-10-7v8M10-7v8',dark,.9),1,-6)
  }
  const cart=group(89,38,shade(0,6,22,5)+line('M-14-36V-4M14-36V-4',dark,2)+
    box(-17,-16,34,18,'#b6773a',2)+box(-17,-12,34,4,'#f3c277')+box(-17,-6,34,4,'#d7984f')+
    many(5,k=>oval(-13+k*6.5,-17-(k%2)*2,4,5,['#97bb45','#ed7051','#f5c32f'][k%3]))+
    path('M-19-27L-15-39H15L19-27Z',cream,dark,1.3)+
    many(5,k=>path('M'+(-19+7.6*k)+'-27L'+(-15+6*k)+'-39h6l'+(-2.4+k*1.6)+' 12v2q-3.8 5-7.6 0Z',k%2?cream:red))+
    wheel(-10,4,4.5)+wheel(10,4,4.5),1)
  const shop=group(1253,721,base('#f3dfb2')+green(91,-7,1.12,'#ffda4a')+green(-90,9,1.02,'#ffd04e')+
    basket(-91,27,['#d9562d','#fa7a47'])+basket(-83,45,['#8bb845','#d6d94a'])+cart)
  const blossom=group(-88,36,shade(0,0,17,6)+path('M-6 1Q1-8-4-25L-15-36L-4-31L0-47L4-32L16-42L5-24Q0-6 6 1Z','#815538')+
    [[-7,-37],[7,-37],[-1,-50]].map(([x,y])=>group(x,y,
      path('M-11 4Q-18 1-12-8Q-9-15-2-12Q6-17 11-8Q19-3 11 5Q8 11 1 7Q-7 10-11 4','#b95167')+
      path('M-12 0Q-16-7-8-10Q-6-17 2-13Q10-15 12-7Q17-1 8 3Q3 7-2 3Q-11 7-12 0','#f396a8')+
      path('M-11-5Q-10-12-5-11Q1-18 6-10Q12-4 2-5Q-6 0-11-5','#ffd0bd')+
      oval(-6,-6,2,2,cream)+oval(4,-10,1.7,1.7,cream))).join(''))
  const board=group(91,35,shade(0,5,20,6)+
    box(-4,-10,8,13,'#8c6844')+oval(0,4,10,3,'#8c6844')+oval(0,-7,18,8,dark)+oval(0,-10,18,8,'#f0c474')+
    line('M-13-12H13M-13-9H13M-7-16V-5M0-16V-4M7-16V-5','#a77239',1)+
    oval(-6,-11,3,2,'#252b30')+oval(5,-9,3,2,cream)+oval(5,-14,3,1.7,'#252b30')+
    box(-16,6,5,8,'#8f6443')+oval(-13,6,7,3,'#ddb478')+box(10,6,5,8,'#8f6443')+oval(13,6,7,3,'#ddb478'))
  const club=group(1476,999,base('#ead6ac')+blossom+green(-96,44,.9,'#fee1d7')+green(91,6,1.18,'#f79393')+board)
  return cached='<g pointer-events="none" stroke-linecap="round" stroke-linejoin="round">'+hospital+rehab+pathWest+shop+club+'</g>'
}
