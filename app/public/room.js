/* Eight self-contained interiors. All coordinates refer to the 960 x 600 room. */
(() => {
  'use strict';
  const scenes = [];
  window.peachRoom = index => {
    const i = Number(index);
    const n = Number.isInteger(i) && i >= 0 && i < 8 ? i : 0;
    return scenes[n] || (scenes[n] = draw(n));
  };

  function draw(n) {
    const id = 'rm' + n + '-';
    const ink = '#49342e', cream = '#fff4d9', gold = '#c0914f', sun = '#fffadc';
    const dark = '#352623', oak = '#b97e49', walnut = '#75482f', rose = '#d8897d';
    let defs = '', count = 0, seed = n + 178;
    const random = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296);
    const repeat = (num,fn) => Array.from({length:num},(_,k)=>fn(k)).join('');
    const paint = (color,opacity) => ' fill="'+color+'"'+(opacity==null?'':' opacity="'+opacity+'"');
    const pen = (color,width) => color?' stroke="'+color+'" stroke-width="'+width+'"':'';
    const rect = (x,y,w,h,c,r=0,a=1,s,b=1) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"'+paint(c,a)+pen(s,b)+'/>';
    const oval = (x,y,w,h,c,a=1,s,b=1) => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'"'+paint(c,a)+pen(s,b)+'/>';
    const circ = (x,y,r,c,a,s,b) => oval(x,y,r,r,c,a,s,b);
    const path = (d,c,s,b=1,a=1) => '<path d="'+d+'"'+paint(c,a)+pen(s,b)+'/>';
    const line = (d,c,b=1,a=1) => path(d,'none',c,b,a);
    const poly = (p,c,a=1,s,b=1) => '<polygon points="'+p+'"'+paint(c,a)+pen(s,b)+'/>';
    const group = (data,t='',a=1) => '<g transform="'+t+'" opacity="'+a+'">'+data+'</g>';
    const place = (x,y,data,z=1,angle=0) => group(data,'translate('+x+' '+y+') rotate('+angle+') scale('+z+')');
    const url = k => 'url(#'+id+k+')';
    function gradient(a,b,c,dir='v') {
      const k = ++count;
      defs += '<linearGradient id="'+id+k+'" x1="0" y1="0" x2="'+(dir==='v'?0:1)+'" y2="'+(dir==='h'?0:1)+'"><stop stop-color="'+a+'"/>'+
        (c?'<stop offset=".51" stop-color="'+b+'"/>':'')+'<stop offset="1" stop-color="'+(c||b)+'"/></linearGradient>';
      return url(k);
    }
    function clip(mask,stuff) {
      const k = ++count;
      defs += '<clipPath id="'+id+k+'">'+mask+'</clipPath>';
      return '<g clip-path="'+url(k)+ '">'+stuff+'</g>';
    }
    function shadow(x,y,w,h,p=.17) {
      return oval(x,y,w,h,'#3c251f',p*.52)+oval(x,y,w*.78,h*.67,'#3c251f',p*.68);
    }
    const wood = gradient('#a0623f','#814a32','#543021');
    const bronze = gradient('#8e5b34','#f4d089','#986134','h');
    const china = gradient('#cebd9f','#fff9e6','#c9c2ab','h');
    const clay = gradient('#92482e','#e79d65','#aa5131','h');
    const rattan = gradient('#eacc96','#c89155','#9b5f2c');
    const paleWood = gradient('#f3ca90','#ca8a52');
    const water = gradient('#4da4ad','#96d4cc','#d6e7ca');
    const sky = gradient('#8bc8d6','#fff1cd');
    const palette = [
      ['#ded2b7','#fff5dc','#d7c4a7','#c89d70','#e7be86','#633a28'],
      ['#d9be93','#f6e8c7','#d9bb91','#aaa566','#e7d9a0','#805032'],
      ['#adb39a','#637a6a','#465c52','#94603f','#c48452','#603325'],
      ['#c8bea6','#fdf5e6','#ead9c7','#c0956d','#e7bd91','#885134'],
      ['#ece6d9','#fffcf4','#e7ddc8','#d2b693','#f0d4ad','#c09261'],
      ['#bfb7a9','#dcd6c7','#b9b5ab','#a7a49a','#e0d9c8','#3b3936'],
      ['#f4e2c9','#fff5df','#ebd7bd','#cfab83','#e7cab2','#ccad71'],
      ['#ebdbc2','#fffdee','#f5e4c6','#d89b6b','#f2c493','#ebdabd']
    ][n];
    const [ceiling,wall,low,floor,front,trim] = palette;
    const fillWall = gradient(low,wall,low);
    const frame = (x,y,w,h,c,b=3,r=0) => rect(x,y,w,h,'none',r,1,c,b);
    function shell() {
      let t = rect(0,0,960,600,ceiling);
      t += rect(94,54,772,340,fillWall);
      t += poly('0,0 94,54 94,394 0,474',gradient(wall,low,null,'h'));
      t += poly('960,0 866,54 866,394 960,474',gradient(low,wall,null,'h'));
      t += poly('0,0 94,54 94,394 0,474',ink,n===2?.32:.095);
      t += poly('960,0 866,54 866,394 960,474',ink,.18);
      t += poly('0,474 94,394 866,394 960,474 960,600 0,600',gradient(floor,front));
      if (n===1) {
        t += line('M0 487H960M263 394L110 600M620 394L735 600M93 394L0 474M867 394L960 474M432 487L410 600','#788252',9);
        t += line('M0 481H960M268 394L115 600M625 394L740 600M437 487L415 600',cream,1.7,.6);
        t += repeat(49,k=>{const y=396+k*4;return line('M'+Math.max(0,94-(y-394)*1.18)+' '+y+'H'+Math.min(960,866+(y-394)*1.18),ink,.65,.1);});
      } else {
        const tile = n===7||n===5;
        const num = tile?6:16;
        t+=repeat(num+1,k=>{
          const x=94+k*772/num, x2=480+(x-480)*2.34;
          return line('M'+x+' 394L'+x2+' 600',ink,tile?1.6:1,.23) +
            line('M'+(x+2)+' 394L'+(x2+2)+' 600',cream,1.5,.26);
        });
        const rows = tile?[432,493,584]:[409,429,456,494,546];
        rows.forEach(y=>{
          const x=Math.max(0,94-(y-394)*1.18);
          t+=line('M'+x+' '+y+'H'+(960-x),ink,tile?1.7:1,.2);
          t+=line('M'+x+' '+(y+1.5)+'H'+(960-x),cream,1.7,.24);
        });
      }
      const seam='M0 467L94 388H866L960 467';
      t+=line(seam,trim,14)+line('M0 457L94 378H866L960 457',trim,3);
      t+=line('M0 463L94 384H866L960 463',cream,1.5,.52);
      t+=line('M0 0L94 54H866L960 0',trim,n===5?4:13);
      t+=line('M0 10L94 64H866L960 10',ink,5,.15);
      if ([0,1,2,3,7].includes(n)) {
        t+=rect(84,52,17,344,wood)+rect(859,52,17,344,wood);
        t+=line('M90 57V392M865 57V392',cream,2,.21);
        t+=poly('165,0 198,0 250,54 225,54',wood)+poly('772,0 805,0 738,54 714,54',wood);
      }
      return t;
    }
    function landscape(w,h,kind) {
      let t=rect(0,0,w,h,sky);
      t+=circ(w*(kind==='sea'?.53:.7),h*.27,Math.min(w,h)*.12,'#fff6d9');
      t+=oval(w*.25,h*.24,w*.18,h*.022,sun,.72)+oval(w*.17,h*.22,w*.05,h*.028,sun,.7);
      t+=oval(w*.77,h*.37,w*.16,h*.019,sun,.65);
      t+=group(path('M0 59 Q13 37 27 49 T50 51 T71 42 Q86 48 100 38 V100H0 Z','#87b5ac')+
        path('M0 66 Q17 45 36 58 T71 57 Q90 55 100 44 V98H0Z','#649c94'),'scale('+w/100+' '+h/100+')');
      if (kind==='sea'||kind==='lake') {
        t+=rect(0,h*.59,w,h*.41,water);
        t+=repeat(14,()=>rect(random()*w,h*(.62+random()*.34),w*(.02+random()*.18),1+random()*2,cream,1,.65));
        if(kind==='sea') t+=place(w*.58,h*.73,path('M-17 0h38l-6 6h-25Z','#87603d')+path('M0 -35V-3H-14Z M3 -28V-3H16Z',sun),Math.min(w,h)/230);
        else t+=path('M0 '+h*.81+' Q'+w*.35+' '+h*.98+' '+w+' '+h*.92+'V'+h+'H0Z','#6b945f');
      } else {
        t+=rect(0,h*.68,w,h*.32,'#a1bc72');
        const colors=kind==='maple'?['#f9c56e','#dc7441','#c9613b','#e79a54']:kind==='blossom'?['#e88887','#ffc1a9','#f9aca6','#f7d7c0']:['#43816c','#6b9969','#9dba66','#6b9b77'];
        t+=repeat(11,k=>{const x=w*k/10;const y=(.55+random()*.17)*h;
          return rect(x-2,y,4,h*.27,'#866345')+circ(x,y,Math.min(w,h)*(.105+random()*.07),colors[k%4]);});
        t+=oval(w*.3,h*.94,w*.6,h*.12,'#c2cc81');
        t+=repeat(20,k=>circ(random()*w,(.84+random()*.15)*h,1.5+random()*1.7,[sun,'#f5b4a6','#d7816f'][k%3]));
      }
      return t;
    }
    function windowView(x,y,w,h,kind='garden',shape='rect',c=cream,cols=3,rows=2,b=7) {
      const shapePath = shape==='circle' ? oval(w/2,h/2,w/2,h/2,cream):
        shape==='arch'?path('M0 '+h+'V'+w/2+'a'+w/2+' '+w/2+' 0 0 1 '+w+' 0V'+h+'Z',cream):rect(0,0,w,h,cream);
      // The three sea-facing arches look out onto one panorama.
      let inner = kind==='sea' ? place(145-x,0,landscape(664,h,kind)) : landscape(w,h,kind);
      inner+=poly('0,0 '+w*.42+',0 0,'+h*.68,cream,.2);
      inner+=poly(w*.68+',0 '+w*.8+',0 '+w*.14+','+h+' 0,'+h,cream,.16);
      if(cols>1) inner+=repeat(cols-1,k=>rect(w*(k+1)/cols-b*.29,0,b*.58,h,c));
      if(rows>1) inner+=repeat(rows-1,k=>rect(0,h*(k+1)/rows-b*.29,w,b*.58,c));
      return place(x,y,group(shapePath.replace('fill="'+cream+'"','fill="#462d1f" stroke="#462d1f" stroke-width="'+(b+4)+'"'),'translate(2 5)',.12)+
        clip(shapePath,inner)+shapePath.replace('fill="'+cream+'"','fill="none" stroke="'+c+'" stroke-width="'+b+'"')+
        (shape==='circle'?'':rect(-10,h,w+20,10,c,2)+rect(-10,h+6,w+20,4,ink,0,.16)));
    }
    function rug(x,y,w,h,c,edge,pattern=true) {
      const p = '0,0 260,0 317,95 -57,95';
      const d = poly('-3,4 263,4 321,99 -61,99',dark,.12)+poly(p,c)+
        poly('5,5 255,5 306,89 -46,89','none',.86,edge,2)+poly('11,10 249,10 297,84 -37,84','none',.86,edge,1);
      const decor = pattern ? repeat(10,k=>place(4+k*28,74,poly('-6,0 0,-6 6,0 0,6',edge,.66)+circ(0,0,1.5,c)))+
        repeat(24,k=>line('M'+(-53+k*15.8)+' 96l-2 5',c,3)):'';
      return group(d+decor,'translate('+x+' '+y+') scale('+w/260+' '+h/95+')');
    }
    function leaves(x,y,z=1,kind='tree',pot=clay) {
      const large=kind==='tree'||kind==='lemon', bloom=kind==='flower'||kind==='rose';
      let s=shadow(0,0,48,9);
      if(large) s+=line('M-2 -36 Q12 -96 -5 -175M2 -96Q14 -122 46 -148M-1 -126Q-33 -151 -39 -153','#6e4b30',8);
      const count=large?26:15;
      s+=repeat(count,k=>{
        const a= (-1.23+2.46*k/count), radius=(large?72:58)*(.45+.55*random());
        const xx=Math.sin(a)*radius,yy=(large?-126:-50)-Math.cos(a)*radius*(.6+random()*.75);
        const c=['#326953','#6c965d','#779f66','#457c61','#93ad63'][k%5];
        const leaf=place(xx,yy,path('M0 0Q-21 -14 0 -44Q20 -25 0 0Z',c)+line('M0 0L0 -31',sun,1.1,.32),.52+random()*.6,a*68);
        const stem=line('M0 '+(large?-107:-37)+'Q'+xx*.36+' '+(yy+9)+' '+xx+' '+yy,'#547345',2.2);
        return stem+leaf;
      });
      if(bloom||kind==='lemon') s+=repeat(bloom?13:9,k=>{
        const x=Math.cos(k*2.4)*(k+2)*4,y=(bloom?-105:-163)+Math.sin(k*2.4)*(k+3)*3.3;
        return kind==='lemon'?place(x,y,oval(0,0,7,10,'#f3ba37')+circ(-2,-4,2,'#ffed80'),1,21):
          place(x,y,circ(0,0,10,kind==='rose'?['#cd4e5b','#e8817c','#f9a68d'][k%3]:[cream,'#fff8f1','#fac682'][k%3])+circ(-1,0,5,'#f1ab75')+circ(2,-3,2,sun));
      });
      s+=path('M-33 -45L-24 -4Q0 6 24 -4L33 -45Z',pot,ink,1.3)+rect(-36,-51,72,11,pot,4)+line('M-31 -40H31',ink,3,.27)+line('M-27 -31H27M-26 -24H26',cream,2,.56);
      return place(x,y,s,z);
    }
    function shelf(x,y,w,h,c=wood) {
      const colors=['#984c3b','#c09157','#596968','#c4aa82','#465053','#ae7851','#efe1bb'];
      let d=rect(0,0,w,h,c,3)+rect(9,10,w-18,h-62,'#4c3228');
      const row=(h-64)/4;
      d+=repeat(4,j=>{
        let s=rect(6,10+(j+1)*row,w-12,7,c);
        for(let a=13;a<w-19;) {
          const bw=6+Math.floor(random()*8),bh=(.44+random()*.42)*row,yy=10+(j+1)*row-bh;
          s+=rect(a,yy,bw,bh,colors[Math.floor(random()*colors.length)],1)+rect(a+1,yy+4,bw-2,2,'#efd89e',0,.72);
          a+=bw+2;
        }
        return s;
      });
      return place(x,y,d+rect(-6,-5,w+12,11,c,2)+frame(8,h-45,w/2-11,37,ink,1.8)+frame(w/2+3,h-45,w/2-11,37,ink,1.8)+circ(w/2-12,h-27,4,gold)+circ(w/2+12,h-27,4,gold));
    }
    function tea(x,y,z=1,c=china) {
      let s=shadow(0,0,67,12)+oval(0,-3,60,11,walnut,1,oak,2);
      s+=line('M13 -31C39 -54 43 -15 18 -12',c,5);
      s+=path('M-10 -20Q-26 -20 -30 -35L-41 -36Q-36 -14 -16 -10Z',c)+oval(0,-19,24,16,c)+oval(0,-34,16,5,c)+circ(0,-40,4,oak);
      s+=line('M-19 -14Q0 -8 18 -14',gold,2);
      for(const px of [-41,39]) s+=place(px,0,path('M-11 -14L-8 -2Q0 3 8 -2L11 -14Z',c)+oval(0,-14,11,3.4,'#9c5b32',1,cream,1.5));
      return place(x,y,s,z);
    }
    function books(x,y,z=1) {
      return place(x,y,repeat(3,k=>place(-32+k*3,-k*9,rect(0,-9,64,10,['#bf684a','#446662','#9a7449'][k],1)+rect(3,-7,60,5,cream),1,k===1?3:0)),z);
    }
    function pendant(x,h,r,type='paper') {
      let s=line('M0 0V'+h,ink,3)+rect(-9,h-7,18,18,bronze,2);
      if (type==='ring') {
        s+=line('M-97 0V'+h+' M97 0V'+h,ink,1.5)+oval(0,h,r,19,'none',1,'#6e5c43',9)+oval(0,h+3,r,19,'none',1,sun,4);
      } else if (type==='paper') {
        s+=oval(0,h+r,r*.93,r,gradient('#e9bd87','#fff7d9','#eab773','h'));
        s+=repeat(9,k=>{const a=(k-4)/5,dx=r*.93*Math.sqrt(1-a*a);return line('M'+(-dx)+' '+(h+r+r*a)+'q'+dx+' 4 '+(dx*2)+' 0','#c58e59',1.6,.58);});
        s+=rect(-8,h+2*r-2,16,6,ink,2);
      } else {
        s+=place(0,h,path('M-50 42Q-45 1 0 0Q45 1 50 42Z',rattan)+repeat(11,k=>line('M0 1Q'+(k-5)*8+' 13 '+(k-5)*9.5+' 41','#916230',1.7,.64))+oval(0,42,50,8,sun,1,oak,2)+circ(0,44,7,cream),r/50);
      }
      return place(x,0,s);
    }
    function art(x,y,w,h,style,edge=oak) {
      let s=rect(4,5,w,h,ink,0,.13)+rect(0,0,w,h,cream,1,1,edge,5);
      if(style==='ink') {
        s+=circ(w*.65,h*.26,Math.min(w,h)*.147,'#c65b49')+group(path('M5 85L22 63L35 68L50 42L72 67L95 62V90H5Z','#97a89a')+path('M4 90Q18 56 37 77T64 69T96 73V92H4Z','#507165')+line('M16 32q4 -3 8 0q4 -5 7 -4M40 24q4 -3 8 0q2 -3 6 -5',ink,1.3),'scale('+w/100+' '+h/100+')');
        s+=rect(w*.74,h*.78,7,10,'#a64539');
      } else if(style==='leaf') {
        s+=line('M'+w*.45+' '+h*.88+'Q'+w*.73+' '+h*.55+' '+w*.49+' '+h*.2,'#557352',2);
        s+=repeat(7,k=>place(w*(.53+Math.sin(k*.49)*.05),h*(.31+.082*k),oval(0,-h*.09,w*.075,h*.133,k%2?'#8ba779':'#60816a'),1,k%2?-56:56));
      } else {
        s+=rect(7,7,w-14,h-14,'#e4d9c1')+circ(.38*w,.32*h,w*.19,'#d3825a')+path('M8 '+h*.75+'Q'+w*.45+' '+h*.31+' '+(w-8)+' '+h*.62+' V'+(h-8)+'H8Z','#658270');
      }
      return place(x,y,s);
    }
    function cushion(x,y,c,angle=0,z=1,kind=0) {
      const outline='M-30 -32Q0 -25 30 -32Q27 -4 31 26Q-1 32 -31 26Q-24 -2 -30 -32Z';
      let d=place(1,4,path(outline,ink,null,0,.2))+path(outline,c,cream,1.1)+line('M-27 20Q0 28 26 22',ink,3,.14);
      if(kind===1)d+=repeat(5,k=>rect(-21+10*k,-27,3,52,cream,0,.76));
      if(kind===2)d+=poly('0,-23 22,-2 0,19 -22,-2','none',1,cream,2)+poly('0,-12 10,-2 0,7 -10,-2',cream,.64);
      if(!kind)d+=line('M-26 -27L-13 -16M26 22L16 13M-26 22L-18 13',ink,1.2,.18);
      return place(x,y,d,z,angle);
    }
    function sofa(x,y,z,colors,type=0) {
      const [hi,mid,base,accent,other]=colors;
      const soft=gradient(hi,mid,base), round=type===1?8:23;
      let d=shadow(0,0,248,27,.26);
      for(const k of [-194,194])d+=place(k,-6,type===3?path('M-11 -29Q13 -21 2 -6Q0 0 9 0Q1 6 -5 1V-28Z',gold):poly('-9,-23 9,-23 5,5 -5,5',walnut));
      d+=rect(-222,-139,444,118,soft,round)+rect(-226,-68,452,47,soft,13);
      if(type===3) {
        const profile='M-208 -62V-127Q-202 -173 -124 -154Q-70 -153 -48 -178Q-4 -213 48 -178Q81 -153 124 -154Q202 -173 208 -127V-62Z';
        d+=path(profile,soft,gold,9)+line('M-196 -133Q-191 -161 -120 -146Q-64 -143 -45 -169Q0 -201 45 -169Q64 -143 120 -146Q191 -161 196 -133',cream,3);
        d+=repeat(4,j=>repeat(j===0?3:8,k=>circ((j===0?-46:-163)+k*46+(j%2?4:0),-151+j*22,2.4,base)));
        d+=path('M-21 -192Q-38 -217 -8 -205Q0 -227 8 -205Q38 -217 21 -192L0 -199Z',bronze);
        d+=line('M-219 -24Q-155 -26 -128 -19Q-78 -12 -34 -21Q0 -10 34 -21Q78 -12 128 -19Q155 -26 219 -24',gold,7);
      } else {
        d+=repeat(3,k=>rect(-189+127*k,-149,126,85,soft,round,1,hi,1.8));
        d+=repeat(3,k=>line('M'+(-177+127*k)+' -137h101',cream,2,.4));
      }
      d+=repeat(3,k=>rect(-193+129*k,-82,128,39,soft,round*.42,1,hi,1.5));
      d+=line('M-186 -61H187',cream,2,.45);
      for(const a of [-1,1]) {
        d+=rect(a*207-24,-104,48,79,soft,round);
        if(type===2||type===3)d+=circ(a*207,-101,27,soft,1,type===3?gold:hi,3)+circ(a*207,-101,17,'none',.39,hi,2);
      }
      if(type===1)d+=rect(66,-66,159,65,soft,11)+rect(69,-63,152,43,hi,10,.77);
      d+=cushion(-152,-104,accent,-14,1.03,0)+cushion(-106,-92,other,8,.89,1)+cushion(147,-103,other,14,1.03,2)+cushion(96,-94,accent,-12,.76);
      return place(x,y,d,z);
    }
    function table(x,y,w,h,c=wood,type=0) {
      const r=w/2;
      let d=shadow(0,2,r+23,22);
      for(const u of [-1,1])d+=place(u*(r-28),0,group(type===1?
        path('M-16 '+(-h)+' Q15 '+(-h*.68)+' 0 -6Q-4 1 7 -2Q10 6 -6 3 Q-16 -8 -9 -22 L-34 '+(-h)+'Z',gold):
        poly('-13,'+-h+' 3,'+-h+' 8,0 -1,0',type===2?'#343939':walnut),'scale('+u+' 1)'));
      if(type===3) d+=rect(-r+28,-h+10,w-56,16,c,2)+rect(-r,-h,w,16,c,3)+poly(-r+','+-h+' '+(-r+22)+','+(-h-32)+' '+(r-22)+','+(-h-32)+' '+r+','+-h,oak);
      else d+=oval(0,-h+12,r,26,type===1?gold:c)+rect(-r,-h,w,12,c)+oval(0,-h,r,26,c,1,type===2?'#394349':type===1?gold:'#e7bc8a',2);
      return place(x,y,d);
    }
    function curtain(x,top,height,c,mirror=false) {
      const h=height;
      const d=path('M-21 0H63Q65 '+(h*.32)+' 12 '+(h*.58)+'Q39 '+(h*.78)+' 46 '+h+'Q10 '+(h+11)+' -35 '+h+'Q-14 '+(h*.64)+' -21 0Z',c);
      const folds=repeat(4,k=>line('M'+(-14+k*22)+' 3Q'+(-13+k*17)+' '+(h*.39)+' '+(-14+k*7)+' '+(h*.58)+'L'+(-22+k*18)+' '+h,cream,4,.3));
      return group(d+folds+rect(-22,h*.57,39,10,bronze,3)+line('M12 '+h*.6+'l9 33',gold,3)+oval(22,h*.71,5,10,gold),'translate('+x+' '+top+') scale('+(mirror?-1:1)+' 1)');
    }
    function lamp(x,y,z) {
      return place(x,y,shadow(0,0,53,9)+oval(0,-4,43,8,bronze)+rect(-4,-182,8,180,bronze)+
        poly('-40,-215 40,-215 60,-144 -60,-144',gradient('#e7c997','#fff8d9','#edce9a','h'))+
        oval(0,-144,60,7,sun,1,gold,1.5)+line('M28 -139v34',gold,1.5)+circ(28,-103,3,gold),z);
    }
    const slats=(x,w) => repeat(Math.ceil(w/15),k=>rect(x+k*15,62,12,317,trim)+rect(x+k*15+1,63,2,316,cream,1,.28));
    const ray=(x,w,dir) => poly(x+',395 '+(x+w)+',395 '+(x+w+dir+43)+',600 '+(x+dir)+',600',sun,.31);
    function candle(x,y,z=1) {
      return place(x,y,oval(0,-1,13,4,bronze)+rect(-3,-17,6,17,gold)+oval(0,-17,9,3,gold)+rect(-4,-43,8,26,cream,1)+path('M0 -43Q-8 -49 1 -61Q8 -48 0 -43Z','#ffc55f')+circ(0,-48,3,sun),z);
    }
    let s = shell();
    if(n===0) {
      s+=rect(92,72,773,12,wood)+windowView(266,91,288,288,'blossom','circle',wood,1,1,12);
      s+=ray(332,144,222)+shelf(111,116,122,279)+art(615,109,96,196,'ink',walnut)+art(742,109,68,196,'leaf',walnut);
      for(const x of [613,740]) s+=rect(x-8,99,x===613?115:90,8,wood)+rect(x-8,306,x===613?115:90,8,wood);
      s+=pendant(265,49,35)+pendant(828,44,39);
      s+=rug(222,410,523,131,'#557572','#e1c593');
      s+=leaves(803,431,1.23,'tree',china)+leaves(111,460,.72,'flower',china);
      // Ming scholar's chair and the writing desk.
      s+=place(448,0,line('M-61 361L-53 242Q-10 231 53 242L61 361M-17 243V349M17 243V349',walnut,10)+
        line('M-76 229Q-70 244 -25 239H25Q70 244 76 229',wood,10)+rect(-11,258,22,46,wood,5)+poly('0,270 7,279 0,288 -7,279',gold));
      s+=table(462,468,423,118,wood,3)+rect(273,361,378,13,wood,1)+line('M283 397H641',walnut,8);
      s+=poly('392,326 519,326 546,351 377,351','#f3e2bf')+rect(394,323,124,5,cream,2)+rect(377,348,168,6,cream,2);
      s+=line('M410 330l21 9 42 -6 24 10M422 344l36 -5','#647860',2,.7);
      s+=books(322,338,.94)+place(600,334,line('M0 -25l-14 -46M-5 -27l13 -43M9 -25l13 -37',walnut,3)+rect(-15,-35,30,35,china,4)+line('M-15 -16H15','#416174',3));
      s+=table(748,496,142,82,wood)+tea(748,410,.9,china);
      s+=leaves(171,540,1.21,'tree',gradient('#315361','#f5e7cc','#43555e','h'));
    }
    if(n===1) {
      s+=rect(94,73,762,18,wood)+windowView(235,95,481,279,'maple','rect',walnut,1,1,10);
      s+=ray(361,181,-185)+ray(586,63,-124);
      for(const x of [104,661]) {
        s+=rect(x,96,194,282,gradient('#f0d6ab','#fff5d7','#e6cca1'),0,1,walnut,7);
        s+=repeat(5,k=>rect(x+30+k*32,98,4,274,walnut))+repeat(7,k=>rect(x,128+35*k,193,4,walnut));
        s+=rect(x+3,347,186,28,wood);
      }
      s+=line('M96 376H862M98 89H862',walnut,7)+pendant(477,33,44);
      s+=rect(67,367,155,73,wood,3)+rect(58,360,174,13,oak,2)+rect(78,389,135,5,ink);
      s+=leaves(142,358,.83,'rose',china);
      s+=place(750,385,line('M-22 0L-17 -85H17L22 0',ink,4)+rect(-35,-113,70,99,gradient('#e4b579','#fff1bd','#e5b172','h'),5,1,walnut,4)+line('M-34 -99H34M-34 -32H34M-13 -111V-16M13 -111V-16',walnut,3));
      const zab=(x,y,z,c)=>place(x,y,shadow(0,6,76,19)+rect(-60,-21,120,38,c,12)+poly('-54,-37 46,-37 64,0 -62,0',c,1,cream,1)+line('M-43 -30H40L52 -6H-49Z',cream,1.8,.55)+circ(1,-18,3,cream),z);
      s+=zab(472,404,.86,'#557465')+zab(262,478,.98,'#ad634a')+zab(695,473,.98,'#556c62');
      s+=table(473,474,340,59,wood,3)+tea(464,403,1.12,china)+books(595,407,.76);
      s+=zab(472,551,1.2,'#476a61')+leaves(859,515,1.1,'tree',clay);
    }
    if(n===2) {
      s+=repeat(6,k=>frame(109+k*125,84,113,276,'#a09668',2))+rect(97,304,764,8,wood);
      s+=windowView(131,99,189,233,'garden','arch','#d0b177',2,3,7)+ray(184,124,249);
      s+=curtain(124,79,309,gradient('#78302e','#b9644a','#752d2a','h'))+curtain(327,79,309,gradient('#78302e','#b9644a','#752d2a','h'),true);
      s+=shelf(683,103,160,292)+rug(213,402,538,147,'#8f3733','#e9b469');
      s+=rect(382,216,257,181,'#af8263')+rect(393,219,235,179,'#ead0a5')+rect(425,243,172,149,'#472c27',24);
      s+=rect(373,202,276,19,wood,3)+rect(367,196,289,12,oak,3)+rect(387,218,247,8,bronze,1);
      for(const x of [394,605]) s+=rect(x,232,23,152,bronze)+rect(x-4,231,31,10,cream)+rect(x-5,374,33,16,cream);
      s+=oval(510,339,77,51,'#af4626',.38);
      s+=repeat(6,k=>place(456+k*22,377,path('M0 0Q-31 -24 3 -59Q-2 -35 13 -30Q27 -7 0 0Z',k%2?'#f69d33':'#e76125')+path('M-7 -6Q-15 -15 0 -36Q17 -13 5 -6Z','#ffde77'),.8+random()*.58));
      s+=line('M440 362H583M444 376H579M450 351V389M475 351V389M500 351V389M525 351V389M550 351V389M575 351V389',dark,4);
      s+=poly('378,391 645,391 673,412 350,412',walnut)+rect(350,412,323,8,wood);
      s+=art(452,77,114,103,'ink',gold)+candle(407,195,1.15)+candle(431,195,.8)+leaves(610,194,.52,'rose',bronze);
      s+=lamp(126,443,1.03)+leaves(852,470,1.2,'tree',bronze);
      s+=place(286,478,shadow(0,0,149,22)+rect(-94,-39,17,40,wood,3)+rect(76,-39,17,40,wood,3)+
        path('M-99 -50Q-87 -111 -101 -168Q-117 -235 -59 -214Q0 -245 59 -214Q117 -235 101 -168Q87 -111 99 -50Z',gradient('#b66e42','#87462d','#67362a'),oak,4)+
        repeat(4,j=>repeat(5,k=>circ((k-2)*32+4*(j%2),-189+24*j,3,'#673827')))+
        rect(-100,-97,200,72,wood,28)+rect(-86,-105,172,47,'#bb6e40',18,1,'#eaa572',2)+
        repeat(2,k=>rect(-121+k*195,-131,47,102,wood,20)+circ(-98+k*195,-123,29,wood,1,'#de9b66',3))+
        cushion(16,-126,'#455e50',-9,1,2));
      s+=table(652,482,182,105,wood)+tea(665,377,.95,china)+books(583,390,.62);
      s+=place(424,532,shadow(0,3,87,14)+rect(-55,-29,11,32,wood)+rect(46,-29,11,32,wood)+rect(-76,-56,152,37,wood,13)+oval(0,-55,75,15,'#ba7147'));
    }
    if(n===3) {
      s+=repeat(12,k=>line('M102 '+(77+k*26)+'H858','#b59c79',1.35,.58));
      s+=windowView(260,96,436,235,'garden','rect',cream,5,3,10)+ray(240,328,252);
      s+=rect(197,77,571,8,wood,4)+curtain(235,85,297,china)+curtain(730,85,297,china,true);
      s+=art(115,140,84,113,'leaf',walnut)+art(766,115,71,90,'ink',walnut)+art(766,220,71,83,'abstract',walnut);
      s+=pendant(476,52,61,'woven');
      s+=rug(197,416,573,144,'#657985','#fff0cf')+lamp(799,435,1.14)+leaves(121,445,1.16,'tree',rattan);
      s+=sofa(474,450,1.09,['#e7a372','#bc6d42','#87472f','#405566','#eece90'],2);
      s+=table(488,532,304,62,wood,3)+tea(442,458,1.08,china)+books(585,462,1);
      s+=table(171,477,137,110,wood)+leaves(166,363,.68,'flower',china);
      s+=leaves(844,531,.94,'flower',rattan);
    }
    if(n===4) {
      s+=slats(674,181)+windowView(125,82,211,282,'lake','rect',cream,2,2,10)+ray(146,157,294);
      s+=art(387,117,100,129,'abstract',oak)+art(518,94,112,152,'leaf',oak);
      s+=rect(691,194,140,10,paleWood,2)+books(777,193,.75)+leaves(724,193,.55,'tree',china);
      s+=pendant(319,65,59,'woven')+pendant(238,39,35,'woven');
      s+=rug(199,402,546,154,'#e6d7ba','#fef4e3',false);
      s+=repeat(6,k=>place(200+103*k,498,line('M-48 6L0 -42L48 6L0 44Z','#bd946c',3,.6)));
      s+=leaves(143,435,1.19,'tree',china)+sofa(502,455,1.08,['#c8d0ae','#a5b195','#768c78','#e19a59','#fff1d0'],1);
      s+=table(398,505,209,81,paleWood)+books(429,422,.9)+tea(352,423,.68,china);
      s+=table(550,536,148,65,paleWood)+leaves(553,470,.46,'flower',china);
      s+=lamp(793,440,1.03)+leaves(843,507,1.13,'plant',rattan);
    }
    if(n===5) {
      s+=windowView(100,65,484,307,'lake','rect','#363d3e',4,1,9)+ray(144,91,296)+ray(278,94,315)+ray(402,90,309);
      s+=slats(743,119)+rect(588,65,175,306,gradient('#cac9c3','#e9e6da','#cdcbc4','d'));
      s+=line('M635 66L623 121L691 169L649 255L730 366M743 66L734 124L690 163M592 221L637 255L646 296','#faf6eb',2.3,.7);
      s+=rect(618,147,200,117,'#332f28',5)+rect(623,152,190,106,gradient('#394044','#1f292c','#434d4c','d'),2);
      s+=rect(590,294,255,66,'#63594a',4)+rect(589,289,257,10,'#413934',3)+line('M677 301V356M761 301V356','#332a25',2);
      s+=books(807,289,.75)+leaves(635,289,.56,'tree',china);
      s+=pendant(427,94,128,'ring')+pendant(473,131,91,'ring');
      s+=rug(181,407,574,141,'#939992','#ced1c5',false);
      s+=sofa(363,450,1.09,['#fff6e0','#e6dfcc','#b0a992','#677578','#b48560'],1);
      s+=table(496,519,282,62,gradient('#565a55','#222c2d'),2)+tea(470,457,.88,bronze)+books(562,455,.73);
      s+=place(750,472,shadow(0,0,96,18)+rect(-55,-83,110,81,'#59493e',12)+rect(-82,-129,164,91,gradient('#d3a473','#ac6d3e'),38)+rect(-77,-86,154,60,gradient('#edbc88','#a66b44'),31)+cushion(9,-94,'#48595a',4,.8));
      s+=leaves(880,516,1.34,'tree',gradient('#50575a','#313d3e','#1d2627','h'));
    }
    if(n===6) {
      s+=repeat(5,k=>frame(109+151*k,79,139,215,'#d6b98d',3,5)+frame(114+151*k,84,129,205,cream,4,5)+frame(109+151*k,311,139,56,'#d6b98d',2,4));
      s+=line('M95 68H865M95 300H865',gold,3);
      s+=windowView(143,85,183,258,'blossom','arch',cream,3,3,10)+ray(162,121,238);
      s+=curtain(130,75,311,gradient('#be9683','#f7d9bd','#b88978','h'))+curtain(335,75,311,gradient('#be9683','#f7d9bd','#b88978','h'),true);
      s+=oval(639,183,84,107,bronze)+oval(639,183,76,99,gradient('#cbc8ba','#fbf3db','#adc2c0','d'),1,cream,3);
      s+=path('M579 213L649 99L681 108L606 251Z',cream,null,0,.3);
      s+=repeat(19,k=>place(639,183,oval(0,-109,6,10,bronze),1,k*360/19));
      s+=leaves(789,397,1.09,'rose',china);
      s+=place(482,83,line('M0 -90V10',gold,4)+rect(-7,-36,14,79,bronze,6)+
        repeat(4,k=>{const x=[-74,-39,39,74][k];return line('M0 2Q'+x+' 65 '+x+' 0',gold,4)+candle(x,0,.71)+place(x,25,poly('0,-5 5,12 0,25 -5,12','#fff9d8',1,gold,1));})+oval(0,15,17,7,bronze)+poly('0,20 -7,36 0,51 7,36',sun,1,gold,2));
      s+=oval(481,489,363,81,'#c9927f')+oval(481,489,354,76,'#ead5b7',1,'#fff1cb',3)+oval(481,489,322,66,'none',1,'#b88670',3);
      s+=sofa(501,461,1.04,['#f7dbcd','#e4afa1','#bd7e74','#f8efdd','#b69a5f'],3);
      s+=table(465,531,275,71,china,1)+tea(452,456,1.02,china)+candle(566,460,.75);
      s+=table(190,472,126,102,china,1)+leaves(194,370,.82,'rose',china)+leaves(869,512,.96,'flower',clay);
    }
    if(n===7) {
      for(let k=0;k<3;k++){
        const x=145+237*k;
        s+=windowView(x,86,190,269,'sea','arch','#e7d5af',1,1,13)+ray(x,125,144);
      }
      s+=rect(98,365,764,19,cream)+rect(98,369,764,7,'#46778b');
      s+=curtain(118,67,328,china)+curtain(840,67,328,china,true);
      s+=pendant(366,56,46,'woven')+pendant(588,33,37,'woven');
      s+=oval(467,492,332,76,rattan)+repeat(7,k=>oval(467,492,314-27*k,71-k*7,'none',.8,'#edcfa2',2));
      s+=leaves(813,436,1.32,'lemon',clay);
      s+=sofa(447,439,1.09,['#fffdf5','#f2efdc','#d3cbb7','#316c95','#77a69f']);
      s+=table(466,521,241,69,china,1)+oval(466,452,107,22,'#3d7791')+oval(466,452,94,18,'#dde5d4');
      s+=repeat(14,k=>place(466+98*Math.cos(k*Math.PI/7),452+19*Math.sin(k*Math.PI/7),oval(0,0,4,2,cream)));
      s+=tea(437,450,.87,china)+leaves(530,459,.45,'flower',clay);
      s+=leaves(121,485,1.06,'lemon',clay)+leaves(829,531,.86,'flower',gradient('#244277','#6998b6','#284472','h'));
    }
    // A single tint and fine top edge bring the room together in the main scene.
    s+=rect(0,0,960,600,'#ffe8a2',0,.036);
    return '<defs>'+defs+'</defs><g stroke-linecap="round" stroke-linejoin="round">'+s+'</g>';
  }
})();
