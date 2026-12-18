// Map icons and the larger facility previews use the same 160 × 120 artwork.
const ink = '#57483e', white = '#fff8e3'
const r = (x,y,w,h,f,s='none',z=1.3,rx=0) =>
  '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+z+'"/>'
const p = (d,f,s='none',w=1.4) => '<path d="'+d+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const l = (d,s,w=1.4) => p(d,'none',s,w)
const e = (x,y,rx,ry,f,s='none',w=1.4) => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+w+'"/>'
const repeat = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('')
const at = (x,y,s,art) => '<g transform="translate('+x+' '+y+') scale('+s+')">'+art+'</g>'
function draw(i) {
  const grad = (key,a,b) => '<linearGradient id="care'+i+key+'" x2=".15" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>'
  const fill = key => 'url(#care'+i+key+')'
  const [light,shade] = [['#94cdc0','#287e7b'],['#92b8dd','#455591'],['#ed926a','#ae473b'],['#859898','#304251']][i]
  const defs = '<defs>'+grad('Roof',light,shade)+grad('Pane','#466275','#addece')+grad('Wall','#dbceb4','#fff9e6')+grad('Gold','#df9952','#fff0ac')+'</defs>'
  const roof = fill('Roof'), wall = fill('Wall'), gold = fill('Gold')
  function windowPane(x,y,w,h,n=2,warm=false,trim=white) {
    return r(x,y,w,h,warm?gold:fill('Pane'),ink,1.4,1)+
      p('M'+(x+1)+' '+(y+h*.61)+'l'+(w*.4)+' -'+(h*.55)+'h'+(w*.18)+'L'+(x+1)+' '+(y+h*.9)+'Z','#ffffff45')+
      repeat(n-1,j=>r(x+(j+1)*w/n-.8,y+.7,1.6,h-1.4,trim))+
      r(x+.7,y+h*.34,w-1.4,1.4,trim)+r(x-1.4,y+h,w+2.8,2.6,trim,ink,.8,.6)
  }
  function shrub(x,y,k=1,col='#f78d72') {
    return at(x,y,k,p('M-15 0Q-17 -7 -10 -7Q-8 -14 0 -11Q9 -14 10 -7Q18 -7 15 0Q2 4 -15 0Z','#46714c')+
      p('M-14 -3Q-15 -10 -9 -9Q-6 -15 0 -11Q8 -15 10 -8Q16 -8 15 -4Q8 -6 4 -3Q-2 -7 -5 -3Z','#87b85e')+
      l('M-9 -6l2 -1M5 -8l2 -1',col,4)+l('M-2 -9l1 -1M2 -3h1M10 -4h1','#fff0b6',2.8))
  }
  function steps(x,y,w) {
    return repeat(3,j=>r(x-w/2-3*j,y+3*j,w+6*j,4,'#baa48a','#82664f',.9)+r(x-w/2-3*j,y+3*j,w+6*j,1.8,'#fff1ce'))
  }
  let art = e(80,108,78,8,'#40563345')
  if (i===0) {
    // An open portico, low wards and a small teal ambulance.
    const cross = p('M-5 -16H5V-5H16V5H5V16H-5V5H-16V-5H-5Z','#069881','#167467',1)
    art += r(10,43,140,63,wall,ink,1.9,2)+r(10,97,140,10,'#6dac9d',ink)+
      p('M4 46L17 29H143L156 46Z',roof,ink,1.7)+r(4,45,152,5,'#2e7773',ink,1.3,1)+
      r(11,50,138,5,'#68473630')+
      [15,109].map(x=>windowPane(x,55,36,14,3)+windowPane(x,77,36,15,3)).join('')+
      r(53,15,55,90,'#f9f9e9',ink,1.7,2)+r(55,16,51,5,'#d1dcca')+
      p('M46 13L56 5H105L115 13Z',roof,ink,1.5)+r(46,12,69,5,'#419c8d',ink,1.4,1)+
      e(80.5,39,20,20,'#d4e9d8','#46988b',1.6)+e(80.5,39,17.5,17.5,'#fffdf0')+
      at(80.5,39,.9,cross)+
      r(61,69,39,35,'#34686b',ink,1.5)+windowPane(64,72,33,30,2)+l('M78 88V94M83 88V94',white,1.3)+
      p('M47 70L56 61H105L114 70Z',roof,ink,1.6)+r(47,69,67,4,'#408878',ink)+
      r(53,73,5,31,white,ink)+r(102,73,5,31,white,ink)+steps(80,102,42)+shrub(142,106,.96)+shrub(119,110,.65)+
      at(3,78,1,
        e(29,32,29,3,'#50423342')+r(36,0,8,5,'#45a0c5',ink,1,1.6)+
        p('M2 28V7Q2 3 6 3H38Q42 3 45 7L52 17L57 19V28Z','#fffdf2',ink,1.8)+
        p('M38 7H44L50 16H38Z','#6fa7b7',ink,1.3)+r(3,20,53,5,'#319a8c')+r(53,20,4,4,'#ffcb67')+
        at(19,12,.42,cross)+[12,44].map(x=>e(x,28,5.3,5.3,'#39444a')+e(x,28,2.6,2.6,'#b4c3c5')).join(''))
  } else if (i===1) {
    // The ramp slopes gently down from the left doorway to the path at right.
    art += r(12,42,136,55,wall,ink,1.7)+r(10,86,140,18,'#939db5',ink)+
      p('M5 43L18 29H140L155 43Z',roof,ink,1.7)+r(5,42,150,5,'#55679c',ink,1.2,1.5)+
      windowPane(107,53,35,24,3)+windowPane(17,54,29,32,2,true)+
      p('M46 88V36A34 29 0 0 1 114 36V88Z','#fbecd0',ink,1.8)+
      l('M41 39A39 32 0 0 1 119 39',ink,8)+l('M41 39A39 32 0 0 1 119 39','#617eb1',5.5)+
      e(80,39,26,26,'#475e9b',white,3)+
      e(76,23,4.8,4.8,white)+
      l('M76 32L79 43H89L94 52L98 50M78 37H89M72 37A10 10 0 1 0 85 49',white,4.3)+
      r(49,68,62,17,'#8ba7bc',ink)+windowPane(53,68,54,16,4)+
      l('M49 67H111','#566b9d',4)+
      p('M11 84H65L154 105V111H131L63 95H11Z','#cfb996',ink,1.4)+
      p('M12 84H65L154 105H137L61 89H12Z','#fff1cb','#917959',.8)+
      l('M39 89V73H62L142 92V106M65 75V90M91 82V96M117 87V102','#4f5e74',3.2)+
      l('M39 72H62L142 91','#f8f2de',1.2)+
      shrub(16,108,.95,'#bd9cde')+shrub(41,109,.88,'#b59bdb')+shrub(65,107,.63,'#b59bdb')
  } else if (i===2) {
    // A gabled home with a large heart, glowing windows and a flowering peach.
    art += r(111,19,14,36,'#c67454',ink,1.5)+r(108,17,20,6,'#e19868',ink,1.4,1)+
      r(13,58,134,48,'#ffe8b5',ink,1.8)+r(13,95,134,11,'#d58056',ink,1.2)+
      p('M4 61L24 30H136L156 61Z',roof,ink,1.9)+
      repeat(3,j=>l('M'+(22-5*j)+' '+(36+j*9)+'h'+(116+10*j),'#8b402c85',1.6))+
      r(4,60,152,5,'#a55337',ink,1.4,1)+windowPane(20,70,30,22,2,true,'#935034')+windowPane(111,70,28,22,2,true,'#935034')+
      p('M49 105V44L80 13L111 44V105Z','#fff4d8',ink,1.7)+
      l('M39 51L80 9L121 51',ink,11)+l('M39 51L80 9L121 51','#df7352',8)+l('M43 52L80 15L117 52','#ffda9c',2.8)+
      p('M80 60C75 56 59 47 61 37C62 27 75 27 80 35C85 27 98 27 99 37C101 47 85 56 80 60Z','#e24c52','#a7353c',1.6)+
      l('M65 39Q66 32 73 34','#ffa999',3.4)+
      p('M64 103V81A16 16 0 0 1 96 81V103Z','#9c5236',ink,1.5)+
      p('M69 82A11 11 0 0 1 91 82Z',gold,ink,1.2)+l('M80 71V103M68 86H92','#673728',1.6)+
      e(76,92,1.4,1.4,'#ffe994')+e(84,92,1.4,1.4,'#ffe994')+steps(80,102,39)+
      l('M21 107Q25 89 14 78M20 93L31 79','#764737',4)+
      e(14,73,12,12,'#de7869')+e(28,71,12,14,'#ed9285')+e(19,63,14,13,'#ffb399')+
      l('M10 63L14 59M22 55L25 56M26 65L30 64M9 74L11 73M24 77L27 75','#ffe8c9',3)+
      shrub(18,108,1.04)+shrub(42,108,.75)+shrub(135,106,1.14)+shrub(115,110,.72)
  } else {
    // A dark tiled eave, hanging lanterns and a bowl with chopsticks on the sign.
    const lantern = e(0,0,6.6,8.8,'#bd3428','#89281b',1.4)+e(0,0,3.6,8,'#ff7940')+r(-3,-10,6,3,'#e1a544',ink,.8)+r(-3,7,6,3,'#e1a544',ink,.8)+l('M0 10V15','#cc4223',2.4)
    art += r(13,49,134,56,'#f8dfae',ink,1.7)+r(13,88,134,17,'#a24e30',ink)+
      windowPane(22,64,31,24,4,true,'#773f28')+windowPane(107,64,31,24,4,true,'#773f28')+
      r(58,61,44,44,'#844330',ink,1.8)+windowPane(63,69,34,33,2,true,'#7d402b')+
      [13,54,100,141].map(x=>r(x,55,6,49,'#ae472b',ink,1)+r(x-1,98,8,7,'#d9bb85',ink,1)).join('')+
      r(11,49,138,11,'#86432a',ink,1.8)+r(11,58,138,3,'#e3a853',ink,1)+
      p('M3 37Q26 40 38 16H122Q134 40 157 37Q143 54 80 51Q17 54 3 37Z',roof,'#283841',2.3)+
      repeat(17,j=>{
        const t=(j-8)/9,u=Math.round(80+t*42),v=Math.round(80+t*75)
        return l('M'+u+' 17Q'+(u+Math.round(t*7))+' 41 '+v+' '+Math.round(50-10*t**6),'#a4b7ad',1.55)
      })+l('M30 11Q31 16 39 16H121Q129 16 130 11','#284047',5.5)+
      l('M30 9Q31 14 39 14H121Q129 14 130 9','#8ca199',1.8)+
      r(54,58,52,15,'#c15436',ink,1.2,2)+l('M67 62V73M80 62V73M93 62V73','#ffd694',1.9)+
      e(80,34,27,27,'#713326',ink,1.8)+e(80,34,24,24,'#b64c2e','#ffdd89',2.8)+
      l('M84 35L94 17M89 35L99 21','#ffe9a4',3.3)+
      l('M70 31C63 26 75 24 70 19M78 30C72 26 82 22 78 17',white,2.5)+
      p('M62 34H98Q96 48 80 48Q64 48 62 34Z',white)+r(70,48,20,3,white,'none',1,1)+
      l('M68 37H92','#e4ad5e',1.8)+at(29,69,1,lantern)+at(131,69,1,lantern)+
      steps(80,102,44)+shrub(16,107,.94)+shrub(42,110,.61)+shrub(139,107,1.1)+shrub(117,110,.62)
  }
  return '<g stroke-linecap="round" stroke-linejoin="round">'+defs+art+'</g>'
}

const buildings = [0,1,2,3].map(draw)
export function careBuilding(i) { return buildings[i] ?? buildings[0] }
