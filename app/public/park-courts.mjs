// Open-air gardens for the park. Their buildings and captions are separate map controls.
const ellipse=(x,y,w,h,c,s='none',b=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+b+'"/>'
const path=(d,c,s='none',b=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+b+'"/>'
const line=(d,s,b)=>path(d,'none',s,b)
const group=(x,y,art,t='')=>'<g transform="translate('+x+' '+y+') '+t+'">'+art+'</g>'
const repeat=(n,fn)=>Array.from({length:n},(_,j)=>fn(j)).join('')
const shade='#28473136', cream='#fff6cf', wood='#845435', dark='#524034'
const use=(id,x,y,t='')=>'<use href="#parkCourt'+id+'" transform="translate('+x+' '+y+') '+t+'"/>'
const flower=(x,y,c)=>group(x,y,
  path('M-3 0Q-6-4-2-4Q0-9 2-4Q7-4 4 0Q6 4 2 3Q-1 7-3 3Q-7 3-3 0',c)+
  ellipse(0,0,1.5,1.5,'#ffcf5a'))
const bush=(x,y,c=cream,k=1)=>group(x,y,
  ellipse(0,1,23,5,shade)+
  path('M-21 0Q-26-10-14-9Q-13-17-3-14Q8-20 14-10Q25-12 22 0Q7 6-21 0','#4e824c')+
  path('M-22-4Q-25-13-15-11Q-10-20-3-15Q6-20 11-13Q22-14 21-6Q12-9 6-5Q-2-9-9-4Q-17-8-22-4','#88b856')+
  line('M-17-6l1-2M-8-11l4-1M10-9l2-1','#c1d979',2)+
  flower(-10,-7,c)+flower(3,-10,c)+flower(15,-5,c)+ellipse(0,-3,2,2,cream),'scale('+k+')')
const personHead=(
  ellipse(0,0,6.9,7.1,'#ffd09b','#956446',1)+
  path('M-6 3Q-12-6-4-9Q4-12 8-4L3-3L1-6Q-1-2-4-2L-5 3Z','#625247')+
  ellipse(4,-.5,1.1,1.3,dark)+ellipse(1.5,2,1.6,1,'#ed947a'))
const bench=(
  ellipse(0,2,25,5,shade)+
  line('M-17 1v-19M17 1v-19','#675244',3.5)+
  path('M-22-20h44v9h-44Z M-21-9h42l3 5h-48Z','#dea161',wood,1.4)+
  line('M-21-16H21M-23-5H23','#9b5a39',1.5)+line('M-21-19H21M-20-8H20','#ffe2a3',1.5))
const defs='<defs><g id="parkCourtHead">'+personHead+'</g><g id="parkCourtBench">'+bench+'</g></defs>'

function base(turf,paving,flip=false){
  return group(0,0,
    ellipse(-3,12,193,45,shade)+
    path('M-193 14C-202-14-168-39-115-43C-55-47-39-35 7-42C90-54 171-43 190-15C210 15 172 49 109 51C46 53 8 39-52 48C-108 57-181 48-193 14Z',turf,'#91b764',1.3)+
    path('M-179 1Q-157-33-95-32Q-54-32-12-19C34-13 66-47 133-29Q200-11 168 21Q143 47 94 37C41 26 16 41-40 31Q-93 22-132 31Q-190 41-179 1Z',paving,'#d2b27c',1.3)+
    path('M-183 2Q-157-33-95-32Q-54-32-12-19C34-13 66-47 133-29Q200-11 168 21', 'none','#fff2c8',2.8)+
    line('M-15 15Q25 15 60 5M18 13L20 19M37 10L39 16M142 26Q171 16 171-1','#c5946670',1.4)+
    bush(-175,20,'#f3a493',.83)+bush(-153,32,cream,.61)+
    repeat(5,n=>line('M'+(-167+n*5)+' -14l-3 -5m3 5 2-5','#75a04e',1.8)),
    flip?'scale(-1 1)':'')
}

function dayGarden(){
  const bed=(x,y,k,c)=>group(x,y,
    ellipse(0,5,33,9,shade)+
    path('M-28-7H28V3Q0 16-28 3Z','#af623c',wood,1.3)+
    ellipse(0,-6,28,10,'#8c5734','#e0a269',3)+
    line('M-17 1V6M0 3V9M17 2V6','#db9260',1.7)+
    repeat(8,j=>group(-22+j*6,-5+(j%2)*3,
      line('M0 0l-4-6M0 0l4-8M0 0v-10',j%2?'#658c40':'#8ab446',2.2)+
      flower(0,-10+(j%3)*2,c[j%c.length]))),'scale('+k+')')
  const gardener=group(98,26,
    ellipse(2,2,16,4,shade)+
    line('M-3-12L-5 0M2-12L5 0','#4c6670',5)+
    line('M-7 0h4M3 0h4',dark,3.4)+
    path('M-6-10L-5-22Q-2-27 5-24L10-13L3-8Z','#ef9561','#af583e',1.3)+
    path('M-4-21L0-20L5-24L7-21L6-14L0-10L-4-13Z','#426963')+
    use('Head',4,-30,'rotate(18)')+
    ellipse(4,-35,13,4,'#f1c476','#936039',1.2)+
    path('M-3-35Q-3-45 5-44Q12-44 12-35Z','#ffdb90','#966839',1)+
    line('M-2-37H11','#d97147',2.8)+
    line('M4-20L12-15L18-17','#f6bc83',4.5)+
    path('M12-14L24-18L26-14L35-19L36-16L27-9L16-5Z','#4faaa7','#386b65',1.3)+
    line('M15-15Q13-23 21-19','#386b65',2)+
    line('M36-17Q43-18 46-13M37-14Q41-14 42-10','#62bad0',2))
  return group(270,860,
    base('#b6d677','#f1d79e')+
    path('M23 21C43 11 76 12 79-6C80-18 104-21 116-20L142-14C105-13 98-6 95 5Q90 23 50 32Z','#c1ce75')+
    use('Bench',47,-17,'scale(.97)')+bush(69,-26,'#ffb956',.73)+
    bed(133,-14,.94,['#ff8641','#fff4ca','#ffc84c'])+bush(170,-8,'#ed9995',.82)+
    repeat(5,n=>ellipse(26+n*13,14+Math.cos(n*1.4)*5,5.8,3.4,cream,'#b69e76',1))+
    bed(48,36,1.18,['#ec634a','#ff9275','#ffdc53'])+gardener+
    bed(151,33,1.13,['#ff9f37','#fff3ac','#ffb847'])+
    bush(178,29,'#ffdf71',.8)+bush(78,44,'#ffb891',.6)+
    line('M103 40l-4-6M103 40l1-6M103 40l4-4','#76a648',2.2))
}

function square(){
  const fountain=group(138,11,
    ellipse(1,10,46,19,shade)+ellipse(0,5,42,18,'#baa183','#91775b',1.5)+
    ellipse(0,0,43,18,'#fff3cd','#998263',1.5)+ellipse(0,0,37,14,'#5fc3cf','#72aab3',1.2)+
    ellipse(0,-1,29,9,'#8cdbdb')+ellipse(0,-2,15,6,'#438f9a')+
    path('M-13 0Q-6-7-6-18H6Q6-5 13 0Q0 5-13 0Z','#f0d4a3','#a38665',1.4)+
    path('M-21-19Q-18-8 0-8Q17-8 21-19Z','#e1bd8a','#997555',1.4)+
    ellipse(0,-19,21,7,'#6dc7ce','#ffefbf',2.5)+
    line('M0-20Q-16-56-30-1M0-20Q17-56 30 1M0-20V-40','#56afc6',4.1)+
    line('M-1-21Q-15-56-30-1M1-21Q17-56 30 1M-1-21V-41M-4-21Q-17-37-18-16M5-21Q16-36 17-17','#e2fffb',2.3)+
    line('M-14-15Q-14 1-19 5M13-15Q13-4 17 3M-31 1H-26M22 2H30M-8 8H2','#e2fffb',2)+
    ellipse(-7,-37,2,2,'#effff4')+ellipse(5,-43,2.3,2.3,'#70c7dd'))
  const chair=path('M-6-2L-9-20H-4L-2-10H7V-6H-4L-5 0Z','#9f5d38',wood,1)+line('M5-8L7 0',wood,2.5)
  const patio=group(52,8,
    ellipse(0,9,41,13,shade)+group(-26,10,chair)+group(26,10,chair,'scale(-1 1)')+
    line('M0-4V11M-7 12H7',wood,4)+ellipse(0,-5,22,9,'#905535')+
    ellipse(0,-8,22,9,'#fff5da','#c89161',1.7)+
    line('M0-9V-39',wood,3)+ellipse(-11,-6,5,2.6,'#ebac64')+
    ellipse(9,-9,4,3,'#709d98')+ellipse(9,-11,4,2,'#f6fcdb')+
    path('M-36-23L-4-46H4L36-23Q31-15 24-20Q18-13 10-18Q0-12-10-18Q-19-13-24-20Q-31-15-36-23Z','#ed7656','#b3543a',1.2)+
    path('M-24-20L-3-46H0L-10-18Q-19-13-24-20M24-20L3-46H0L10-18Q19-13 24-20','#fff1bf')+
    ellipse(0,-46,4,3,'#cd6439'))
  return group(807,582,
    base('#bada8c','#ecd3a9')+
    ellipse(96,3,93,37,'#f7e3b9','#c8a485',2)+
    ellipse(96,3,84,31,'none','#d9b691',1.3)+
    repeat(10,n=>line('M'+(41+n*11)+' 35l'+(n-5)+' 6','#c6a17a',1.5))+
    bush(86,-31,'#ffc34d',.81)+bush(170,-18,'#ffd45c',.89)+
    patio+fountain+use('Bench',80,42,'scale(.88)')+
    bush(34,40,'#ef9676',.82)+bush(167,39,'#ffbd57',.83))
}

function sports(){
  const player=(x,y,top,dir)=>group(x,y,
    ellipse(-1,1,16,4,shade)+
    line('M-3-11L-12-1M0-11L9-7L11 0','#f1b882',4.1)+
    line('M-13 0h4M10 0h4','#fffae3',3.6)+
    path('M-7-13L-3-21L4-22L6-11L0-8Z',top,'#4a5851',1.1)+
    line('M-4-11L-7-8M0-11L4-9','#3b5861',5)+
    line('M-2-18L-12-15M4-19L13-22','#ffcb92',3.7)+
    line('M13-22L20-28','#765e45',2.2)+
    ellipse(23,-31,5,6.5,'#ffffff76',cream,1.8)+
    use('Head',3,-26,'scale(.9)')+
    path('M-4-29Q-3-38 6-34L9-31H14Q14-28 8-28Z',cream,'#726854',.8),'scale('+dir+' 1)')
  return group(807,999,
    base('#aed47c','#ebcea2',true)+
    path('M-184-36H-29L-5 42H-197Z','#3c8e77','#689b68',2.1)+
    path('M-175-29H-38L-19 34H-186Z','#67b798','#fffee3',2.6)+
    path('M-176-20H-35M-184 25H-22M-136-29L-141 34M-75-29L-67 34M-138 3H-72M-105-29V34','none','#fff6c7',1.55)+
    path('M-106-35L-99-20V40L-106 34Z','#326e623d')+
    path('M-108-46L-100 20V38L-108-28Z','#e9f3d572','#fff5c8',1.3)+
    line('M-108-48V-28M-100 19V39','#335856',3)+
    line('M-108-47L-100 20','#fffdf3',2.8)+
    player(-151,22,'#ee704c',1)+player(-56,4,'#5a77cd',-1)+
    ellipse(-118,-19,3.7,3.7,'#f9ee56','#b9913e',1)+
    line('M-121-16L-124-14M-123-20L-126-19',cream,1.65)+
    bush(-174,-36,'#ffe2ad',.82)+bush(-30,45,'#f6ae83',.77)+bush(-177,47,'#f5d59b',.68))
}

function reading(){
  const canopy=group(111,-9,
    ellipse(0,11,70,12,shade)+
    repeat(4,n=>line('M'+(-58+38*n)+'-27V16','#7a5035',7)+line('M'+(-59+38*n)+'-27V16','#d59a5e',3))+
    path('M-69-24L-59-39H63L69-24Z','#cb9560',wood,1.5)+
    repeat(11,n=>line('M'+(-61+n*12)+'-38l-2 14','#ffda94',4))+
    line('M-70-24H70','#875532',6)+line('M-70-25H70','#e0af68',2.8)+
    repeat(6,n=>bush(-55+n*22,-30+(n%2)*4,n%2?'#fdfbf0':'#ffeab6',.7))+
    [-59,-23,53].map(x=>group(x,-28,
      path('M-5-3Q-8 5-3 9Q-5 17 0 20Q6 16 3 11Q9 4 6-3Z','#5d984b')+
      flower(-1,2,whiteFlower)+flower(2,10,cream))).join(''))
  const reader=group(96,17,
    use('Bench',0,0)+line('M-1-8L2 4M4-8L8 4','#596579',4.6)+
    path('M-9-7L-8-19Q-3-26 3-20L8-9Z','#b78abb','#775577',1)+
    use('Head',-3,-26,'rotate(15)')+
    path('M0-15L8-13L16-16V-6L8-3L0-6Z',whiteFlower,'#947552',1.3)+
    line('M8-13V-4M2-12l4 1M10-10l4-1','#978675',1.1)+
    line('M-4-12L1-8M16-10L15-8','#fec28f',3))
  return group(1364,443,
    base('#b4da96','#f3ddb1')+
    path('M19 35Q34 9 52 13Q88 25 116 14Q147 4 177 21Q143 50 96 42Q54 35 19 35','#b7cf76')+
    repeat(7,n=>ellipse(43+n*16,29+Math.sin(n*.77)*7,6.6,4,'#f9eac6','#b7a278',1.1))+
    canopy+use('Bench',145,9,'scale(.82)')+reader+
    bush(41,11,whiteFlower,.97)+bush(27,27,cream,.8)+bush(166,32,whiteFlower,1.15)+bush(137,42,'#e9dafa',.7))
}
const whiteFlower='#fffef8'
const art='<g stroke-linecap="round" stroke-linejoin="round">'+defs+dayGarden()+square()+sports()+reading()+'</g>'
export function courts(){return art}
