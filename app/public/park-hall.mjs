// One landmark for the entrance of the park. All coordinates are in the map's viewBox.
const ref = key => 'url(#parkHall' + key + ')'
const repeat = (n, fn) => Array.from({length:n}, (_,j)=>fn(j)).join('')
const use = (name,x,y,k=1) => '<use href="#parkHall'+name+'" transform="translate('+x+' '+y+') scale('+k+')"/>'
const rect = (x,y,w,h,f,s='none',sw=1) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+sw+'"/>'
const post = (x,y,h,w=7) =>
  rect(x-w/2,y,w,h,ref('Red'),'#674030',1.1) +
  rect(x-w/2-2,y,w+4,5,'#c78b57','#6e412b') +
  rect(x-w/2-1,y+h-7,w+2,7,'#b6aa90','#786757') +
  rect(x-w/2-2,y+h-8,w+4,3,'#e8d6b4','#786757',.65)

// A gently bowed eave. The rafters fan out from the pitched ridge.
function roof(x,y,w,h,spread,lift) {
  const a=w/2, b=a-spread, n=Math.round(w/8)
  const edge = 'M-'+a+' '+(h-lift)+' Q-'+(a-23)+' '+(h+3)+' 0 '+h+' Q'+(a-23)+' '+(h+3)+' '+a+' '+(h-lift)
  const shape = edge+' Q'+(b+10)+' '+(h-11)+' '+b+' 0 H-'+b+' Q-'+(b+10)+' '+(h-11)+' -'+a+' '+(h-lift)+'Z'
  const ridge = 'M-'+(b+8)+' -5 Q-'+(b+7)+' 0 -'+b+' 0 H'+b+' Q'+(b+7)+' 0 '+(b+8)+' -5'
  const ribs = repeat(n-1,j=>{
    const t=2*(j+1)/n-1, x1=Math.round(t*b),x2=Math.round(t*a),y2=Math.round(h-lift*t**8)
    return 'M'+x1+' 2Q'+x1+' '+(h-9)+' '+x2+' '+y2
  })
  return '<g transform="translate('+x+' '+y+')">'+
    '<path d="'+edge+'" transform="translate(0 5)" fill="none" stroke="#583c32" stroke-width="5"/>'+
    '<path d="'+edge+'" transform="translate(0 3)" fill="none" stroke="#cb8b4d" stroke-width="2.5"/>'+
    '<path d="'+shape+'" fill="'+ref('Tile')+'" stroke="#273d43" stroke-width="2.2"/>'+
    '<path d="'+ribs+'" fill="none" stroke="#20333c" stroke-width="3"/>'+
    '<path d="'+ribs+'" transform="translate(-.7 -.5)" fill="none" stroke="#91a5a5" stroke-width="1.5"/>'+
    '<path d="'+edge+'" fill="none" stroke="#243642" stroke-width="3.5"/>'+
    '<path d="'+edge+'" fill="none" stroke="#a8b4aa" stroke-width="1.8" stroke-dasharray="2 5.8"/>'+
    '<path d="'+ridge+'" fill="none" stroke="#283d43" stroke-width="6"/>'+
    '<path d="'+ridge+'" transform="translate(0 -1.5)" fill="none" stroke="#8ea5a2" stroke-width="2.2"/>'+
    '</g>'
}

const defs = `<defs>
  <linearGradient id="parkHallTile" x2=".16" y2="1"><stop stop-color="#84989a"/><stop offset=".65" stop-color="#465d68"/><stop offset="1" stop-color="#30414d"/></linearGradient>
  <linearGradient id="parkHallWall" x2=".14" y2="1"><stop stop-color="#c3b5a3"/><stop offset=".45" stop-color="#f8e9d0"/><stop offset="1" stop-color="#fffae9"/></linearGradient>
  <linearGradient id="parkHallRed"><stop stop-color="#bc5538"/><stop offset=".35" stop-color="#db7146"/><stop offset="1" stop-color="#8b3726"/></linearGradient>
  <linearGradient id="parkHallSky" x2="0" y2="1"><stop stop-color="#456264"/><stop offset="1" stop-color="#a0c7b3"/></linearGradient>
  <pattern id="parkHallGrid" patternUnits="userSpaceOnUse" width="13" height="12">
    <rect width="13" height="12" fill="#ffe5ac"/>
    <path d="M1 0V12M7 0V12M0 1H13M0 8H6V4H13" fill="none" stroke="#73432b" stroke-width="1.55"/>
  </pattern>
  <g id="parkHallLantern">
    <path d="M0 0V8M0 25V35" stroke="#713a26" stroke-width="2"/>
    <rect x="-4" y="6" width="8" height="4" fill="#d99435" stroke="#793e2f"/>
    <ellipse cy="17" rx="9" ry="10.5" fill="#c02d25" stroke="#86291e" stroke-width="1.2"/>
    <ellipse cy="17" rx="5.8" ry="10" fill="#f35037"/>
    <ellipse cx="-1" cy="16" rx="2.3" ry="8.6" fill="#ff9950"/>
    <rect x="-4" y="25" width="8" height="3.4" fill="#e6ab40" stroke="#8c4221"/>
    <path d="M-1 31L-2 37M1 31L2 37M0 33V39" stroke="#d84028" stroke-width="1.8"/>
  </g>
  <g id="parkHallBloom">
    <path d="M-17 5Q-26 3 -20 -8Q-17 -14 -11 -11Q-6 -21 3 -15Q12 -17 15 -10Q24 -9 22 0Q19 9 11 7Q4 15 -6 10Q-15 13 -17 5Z" fill="#c86b65"/>
    <path d="M-21 -1Q-25 -10 -17 -14Q-14 -18 -9 -14Q-5 -21 2 -18Q9 -21 14 -13Q24 -14 22 -5Q22 3 14 1Q10 9 2 4Q-4 10 -11 4Q-17 6 -21 -1Z" fill="#f1948b"/>
    <path d="M-19 -10Q-17 -19 -9 -15Q-4 -23 2 -19Q9 -20 12 -14Q20 -14 17 -8Q12 -4 6 -8Q-2 0 -9 -7Q-16 -3 -19 -10Z" fill="#ffc0a8"/>
    <path d="M-15 -11Q-13 -15 -10 -13M-4 -15Q-2 -18 1 -16M-6 -8L-4 -9M7 -11L9 -12M-11 0L-9 -1M8 1L11 -1" stroke="#ffedc8" stroke-width="2.9" fill="none"/>
  </g>
  <g id="parkHallPeach">
    <ellipse cy="1" rx="27" ry="6" fill="#405836" opacity=".32"/>
    <path d="M-7 1Q-1 -16 -6 -27Q-10 -35 -21 -44Q-6 -40 -3 -34L-6 -51L1 -49Q-1 -40 3 -32Q11 -39 23 -44Q10 -32 7 -26Q2 -14 7 1Z" fill="#874e37" stroke="#704334" stroke-width="1.3"/>
    <path d="M-3 -4Q1 -22 -3 -29L-12 -38M1 -23Q5 -31 12 -36" fill="none" stroke="#bf8059" stroke-width="2"/>
    ${use('Bloom',-17,-46,.96)}${use('Bloom',15,-48,1.1)}${use('Bloom',-2,-62,1.18)}${use('Bloom',1,-43,.75)}
  </g>
  <g id="parkHallShrub">
    <path d="M-22 0Q-23 -13 -13 -9Q-10 -18 0 -14Q10 -19 15 -9Q25 -12 23 0Q6 7 -22 0Z" fill="#446c46"/>
    <path d="M-20 -4Q-23 -14 -12 -12Q-9 -19 0 -15Q9 -22 13 -12Q22 -14 20 -7Q12 -9 7 -4L0 -8Q-7 -4 -12 -6Z" fill="#8db95f"/>
    <path d="M-17 -7L-14 -8M-7 -13L-4 -14M12 -7L15 -9M1 -4L3 -6" stroke="#ffedb4" stroke-width="4.5"/>
    <path d="M-11 -4L-9 -6M6 -12L9 -13" stroke="#ff9385" stroke-width="5.5"/>
  </g>
  <g id="parkHallMoon">
    <circle r="15.2" fill="url(#parkHallSky)" stroke="#645344" stroke-width="4.5"/>
    <circle r="17.8" fill="none" stroke="#ba9d76" stroke-width="1.7"/>
    <path d="M-15 0H15M0 -15V15M-10 -10H10V10H-10Z" fill="none" stroke="#683d2e" stroke-width="2"/>
  </g>
</defs>`

// Build the west gallery and its horse-head gable once, then mirror it on the east.
function wing() {
  return `
    <path d="M600 189V93H702V116H746V189Z" fill="url(#parkHallWall)" stroke="#766554" stroke-width="2"/>
    <path d="M609 100H698V110H609Z" fill="#665044" opacity=".25"/>
    ${rect(604,110,78,35,ref('Grid'),'#704330',3)}
    ${rect(596,148,93,41,ref('Wall'),'#70594a')}
    ${rect(600,147,106,10,'#806052')}
    ${roof(646,70,136,30,27,10)}
    <path d="M587 182V108L598 103V87L609 81V61L632 70V92L625 103V187Z" fill="url(#parkHallWall)" stroke="#746252" stroke-width="1.8"/>
    <path d="M582 110L597 102V86L608 80V60L633 69" stroke="#354955" stroke-width="6" fill="none"/>
    <path d="M582 108L595 100V85L606 79V57L635 67" stroke="#879c9e" stroke-width="2" fill="none"/>
    ${use('Moon',606,131,.74)}
    ${rect(635,102,5,52,'#824434')}${rect(658,102,5,52,'#824434')}${rect(680,102,5,52,'#824434')}
    ${rect(607,144,129,45,ref('Sky'),'#563f30',2)}
    ${rect(610,146,124,13,'#745044')}${rect(611,153,125,4,'#f5c681')}
    ${repeat(13,j=>rect(616+j*9,173,3.5,13,'#a04e35','#673f31',.9))}
    ${rect(610,171,130,4,'#e19b5c','#754833',1)}
    ${[611,642,674,706].map(x=>post(x,149,40)).join('')}
    ${roof(668,125,173,23,31,9)}
    ${use('Lantern',643,149,.8)}${use('Lantern',696,149,.8)}
    ${rect(594,187,140,10,'#8c8270','#6d584b',1.4)}${rect(590,185,145,5,'#efe1bf','#806a56',1)}
    ${use('Peach',589,201,.93)}
    ${use('Shrub',570,202,.8)}${use('Shrub',607,205,1.08)}${use('Shrub',638,200,.85)}
  `
}

function entrance() {
  return `
    ${rect(738,57,184,54,ref('Wall'),'#775641',2)}
    ${rect(762,63,136,38,ref('Grid'),'#603c31',3)}
    ${repeat(7,j=>post(764+j*22,58,45,5))}
    ${rect(730,62,200,6,'#855033','#523d30',1.5)}
    ${roof(830,29,241,33,48,14)}
    <path d="M817 29Q824 30 830 21Q836 30 843 29" fill="#758989" stroke="#344552" stroke-width="2"/>
    ${use('Lantern',749,64,.86)}${use('Lantern',911,64,.86)}
    ${rect(706,119,248,79,ref('Wall'),'#685644',2)}
    ${rect(706,180,248,16,'#908a7e','#685644',1)}
    ${rect(706,179,248,5,'#cfc0aa','#998572',1)}
    ${[736,924].map(x=>use('Moon',x,155)).join('')}
    ${rect(759,117,142,78,'#643e31','#593d33',2)}
    ${repeat(6,j=>rect(766+22*j,141,18,37,ref('Grid'),'#b87548',1.5)+rect(766+22*j,179,18,13,'#934832','#d38a50',1.2))}
    <path d="M807 193V153H853V193Z" fill="#482e28"/>
    <path d="M814 192V156H846V192Z" fill="#976342"/>
    <path d="M817 192V158H843V192Z" fill="#ffe2a6"/>
    <path d="M807 193V154L817 158V189ZM853 193V154L843 158V189Z" fill="#7d3e2c" stroke="#c9854c"/>
    ${[707,761,799,861,899,953].map(x=>post(x,121,75,9)).join('')}
    ${rect(702,118,256,12,'#85422e','#5d3d32',2)}
    ${rect(702,129,256,3,'#dd9955','#6d4933')}
    ${roof(830,93,304,31,50,13)}
    ${use('Lantern',719,126,1.12)}${use('Lantern',941,126,1.12)}
    ${use('Lantern',776,147,.83)}${use('Lantern',884,147,.83)}
    <rect x="757" y="112" width="146" height="42" rx="4" fill="#392e25" opacity=".59"/>
    <rect x="755" y="110" width="150" height="40" rx="5" fill="#a15a32" stroke="#4a3527" stroke-width="2"/>
    <rect x="759" y="113" width="142" height="34" rx="3" fill="#214643" stroke="#ffd88b" stroke-width="2"/>
    <path d="M762 119H767V116M898 119H893V116M762 141H767V144M898 141H893V144" stroke="#ffce76" fill="none" stroke-width="1.5"/>
    <text x="830" y="138.4" font-family="STKaiti,KaiTi,'Noto Serif SC','Songti SC',SimSun,serif" font-weight="bold" font-size="24" text-anchor="middle" fill="#ffdf96" stroke="#ffdf96" stroke-width=".45" textLength="122" lengthAdjust="spacingAndGlyphs">桃花养老院</text>
    ${rect(696,193,268,10,'#a29178','#6e5b4b',1.3)}
    ${rect(692,191,276,5,'#f8e9ce','#8c785e',1)}
    ${repeat(4,n=>rect(778-5*n,193+n*5,104+10*n,6,'#b49b83','#796957',1)+rect(777-5*n,192+n*5,106+10*n,3.6,'#fff0cf','#927c60',.7))}
    ${[760,900].map(x=>use('Shrub',x,204,.83)).join('')}
    ${[721,939].map(x=>use('Shrub',x,199,1.02)).join('')}
    ${[699,961].map(x=>use('Shrub',x,206,.93)).join('')}
  `
}
const drawing = `<g stroke-linecap="round" stroke-linejoin="round">
  ${defs}
  <ellipse cx="830" cy="196" rx="269" ry="18" fill="#405633" opacity=".27"/>
  <path d="M782 207H878L900 245H760Z" fill="#e3cfaa"/>
  <path d="M779 218H881M768 233H892M830 208V218M802 218L799 233M858 218L861 233M830 233V245" fill="none" stroke="#b89d75" stroke-width="1.3" opacity=".7"/>
  <g id="parkHallWing">${wing()}</g>
  <use href="#parkHallWing" transform="translate(1660 0) scale(-1 1)"/>
  ${entrance()}
</g>`

export function hall() { return drawing }
