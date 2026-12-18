// All views share a doorway at (480,350), in the garden's 960×600 coordinates.
(() => {
  'use strict';
  window.peachHouse = function (styleIndex) {
    const i = Math.max(0, Math.min(7, Math.trunc(Number(styleIndex)) || 0));
    const key = 'hs' + i + '-';
    const ink = '#504342', dark = '#503932', cream = '#fff1d2', snow = '#fff9e8';
    const a = [], put = s => a.push(s);
    const ref = id => 'url(#' + key + id + ')';
    function gradient(id, top, bottom, end = 0) {
      put('<linearGradient id="' + key + id + '" x2="' + end + '" y2="1"><stop stop-color="' + top + '"/><stop offset="1" stop-color="' + bottom + '"/></linearGradient>');
    }
    function paint(f,s,w,o) {
      return 'fill="' + (f || 'none') + '" stroke="' + (s || 'none') + '"' + (s ? ' stroke-width="' + (w || 1) + '"' : '') + (o == null ? '' : ' opacity="' + o + '"');
    }
    function r(x,y,w,h,f,s,sw,rad=0,o) {
      put('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" '+paint(f,s,sw,o)+'/>');
    }
    function p(d,f,s,w,o) { put('<path d="'+d+'" '+paint(f,s,w,o)+'/>'); }
    function l(d,s,w,o) { p(d,null,s,w,o); }
    function e(x,y,u,v,f,s,w,o) {
      put('<ellipse cx="'+x+'" cy="'+y+'" rx="'+u+'" ry="'+v+'" '+paint(f,s,w,o)+'/>');
    }
    const g = t => put('<g transform="'+t+'">'), end = () => put('</g>');
    const at = (x,y) => g('translate('+x+' '+y+')');
    const pair = fn => {fn();g('translate(960 0) scale(-1 1)');fn();end();};
    function repeat(n,fn) {for(let j=0;j<n;++j)fn(j);}
    function pattern(id,w,h,fn) {
      put('<pattern id="'+key+id+'" width="'+w+'" height="'+h+'" patternUnits="userSpaceOnUse">');fn();put('</pattern>');
    }
    put('<g stroke-linecap="round" stroke-linejoin="round"><defs>');
    gradient('glaze','#416375','#a5c6bb',.35);
    gradient('light','#ca9358','#fff0af',.28);
    gradient('wall','#d3bfa8','#fff6df',.24);
    gradient('snow','#d1d9d1','#fffcec',.2);
    gradient('wood','#945538','#5b372d',.26);
    gradient('dome','#72c7dd','#21589c',.65);
    gradient('shoji','#d29c65','#ffeebe');
    const roofTones = [['#698085','#30414a'],['#677987','#253540'],['#776963','#493e40'],['#748597','#344d63'],['#525d60','#263a43'],['#819aa3','#52757f'],['#6e8194','#38455e'],['#63aec7','#215a9a']];
    gradient('slate',...roofTones[i],.16);
    pattern('brick',26,13,()=>{
      r(0,0,26,13,'#b76f53');
      r(8,0,13,6,'#c7825c'); r(0,7,14,6,'#a75c47');
      l('M0 .5H26M0 7H26M8 0V7M21 7V13','#e9b68d',1);
    });
    pattern('timber',10,14,()=>{
      r(0,0,10,14,i===4?'#b64234':'#c08455');
      r(0,0,3,14,i===4?'#923427':'#865035');
      r(3,0,1.4,14,i===4?'#d86043':'#e9aa6b');
    });
    pattern('tiles',18,12,()=>{
      l('M0 0 Q4.5 4 9 0 T18 0M-4.5 6Q0 10 4.5 6T13.5 6T22.5 6M0 12Q4.5 16 9 12T18 12','#192631',1.45,.55);
      l('M0 4H18M0 10H18',snow,.8,.16);
    });
    pattern('siding',18,9,()=>{
      r(0,0,18,9,'#f4eedb');r(0,0,18,1.4,'#c9c9b9');r(0,2,18,1.5,snow);
    });
    pattern('lattice',12,12,()=>{
      r(0,0,12,12,'#ffe4aa');l('M1 0V12M0 1H12M7 0V12','#6c4532',1.8);
    });
    put('</defs>');
    function roof(d) {p(d,ref('slate'),ink,2.5);p(d,ref('tiles'));}
    function shadow(x,y,w,h=15) {r(x,y,w,h,'#392a30',null,0,0,.19);}
    function ledge(x,y,w,h=7,col=cream) {
      shadow(x+4,y+3,w,h+3);r(x,y,w,h,col,ink,1.1,1);l('M'+(x+2)+' '+(y+1)+'h'+(w-4),snow,1.2,.75);
    }
    function steps(w=108,y=341) {
      r(480-w/2-12,y+15,w+26,5,'#594435',null,0,3,.29);
      for(let j=2;j>=0;j--){
        const x=480-w/2-6*j,Y=y+6*j,W=w+12*j;
        r(x,Y,W,6,'#aa947b','#786657',1,1); r(x,Y,W,3.4,'#eed9b7');l('M'+x+' '+Y+'h'+W,snow,1);
      }
    }
    function pane(x,y,w,h,trim=snow,cols=2,rows=2,lit=false,sill=true) {
      at(x,y);shadow(2,2,w,h+3);
      r(0,0,w,h,trim,ink,1.4,1.5);
      r(4,4,w-8,h-8,lit?ref('light'):ref('glaze'),ink,1);
      if(!lit) {
        p('M5 '+h*.56+' L'+w*.47+' 5 H'+w*.75+' L5 '+(h-6)+'Z',snow,null,0,.22);
        p('M'+w*.5+' '+(h-5)+'L'+(w-5)+' '+h*.42+' V'+h*.58+'L'+w*.68+' '+(h-5)+'Z',snow,null,0,.24);
      }
      shadow(4,4,w-8,4);
      for(let n=1;n<cols;n++)r(3+(w-8)*n/cols,4,2.6,h-8,trim);
      for(let n=1;n<rows;n++)r(4,3+(h-8)*n/rows,w-8,2.6,trim);
      if(sill) ledge(-4,h-1,w+8,5,trim);
      end();
    }
    function arch(w,h) {
      const u=w/2;
      return 'M'+(-u)+' '+h+'V'+u+'a'+u+' '+u+' 0 0 1 '+w+' 0V'+h+'Z';
    }
    function door(x,y,w,h,col,arched=true,trim=cream) {
      at(x,y);
      const shape=arched?arch(w,h):'M'+(-w/2)+' '+h+'V0H'+w/2+'V'+h+'Z';
      p(shape,col,ink,12);p(shape,col,trim,9);p(shape,col,dark,1.8);
      if(arched){
        const u=w/2-5;
        p('M-'+u+' '+w/2+'a'+u+' '+u+' 0 0 1 '+u*2+' 0Z',ref('light'),dark,1.4);
        l('M0 '+w/2+'v-'+u+'M0 '+w/2+'l-'+u*.72+' -'+u*.7+'M0 '+w/2+'l'+u*.72+' -'+u*.7,trim,2);
      } else pane(-w/2+6,6,w-12,24,trim,3,1,true,false);
      const fy=arched?w/2+6:35;
      for (const side of [-1,1]){
        const px=side<0?-w/2+6:3;
        r(px,fy,w/2-9,h-fy-8,col,'#382723',1.5,1.8);l('M'+(px+2)+' '+(fy+2)+'h'+(w/2-14)+'M'+(px+2)+' '+(fy+2)+'V'+(h-11),cream,1.5,.38);
      }
      e(w*.27,h*.64,3.7,3.8,'#f4ba66',dark,1);
      end();
    }
    // Layered foliage and flowers, shared by window boxes and climbing vines.
    function tuft(x,y,s=1,flower='#e66b65') {
      g('translate('+x+' '+y+') scale('+s+')');
      p('M-18 3Q-24 -6 -14 -6Q-15 -13 -6 -10Q-3 -18 5 -10Q15 -14 15 -6Q24 -6 19 2Q14 8 3 6Q-9 12 -18 3Z','#486e4d');
      p('M-16 -2Q-21 -7 -12 -9Q-9 -15 -4 -11Q1 -19 8 -10Q17 -12 16 -6Q8 -7 6 -3Q1 -8 -7 -2Z','#83ad61');
      l('M-12 -6q3 -4 5 -2M-3 -10q4 -4 7 -1','#bcd67c',2.3);
      if(flower){
        e(-7,-5,3.8,3.7,flower);e(5,-8,4,3.7,flower);e(11,-1,3.2,3,flower);e(-1,1,2.8,2.8,cream);e(-8,-6,1.4,1.5,'#ffe7a5');
      }
      end();
    }
    function pot(x,y,s=1,flower) {
      g('translate('+x+' '+y+') scale('+s+')');
      e(3,1,19,4,dark,null,0,.24);
      p('M-15 -21H15L10 0H-10Z','#ba6945','#784735',1.6);
      p('M-12 -19H5L2 -2H-8Z','#de9562');
      r(-17,-23,34,6,'#e8a06a','#854e39',1.5,2);tuft(0,-26,1.15,flower);end();
    }
    function box(x,y,w,col) {
      r(x,y,w,11,'#895542',ink,1.2,2);r(x-2,y,w+4,4,'#cc8552',ink,1);
      repeat(3,n=>tuft(x+w*(n+.5)/3,y-2,w/95,col));
    }
    function chimney(x,y,fill=ref('brick')) {
      r(x,y,32,83,fill,ink,2);shadow(x+24,y,8,83);ledge(x-5,y,42,8,'#be9a7b');
    }
    function base(x,y,w,wall) {
      r(x,y,w,345-y,wall,ink,2.2);
      shadow(x,y,w,21);
      r(x,332,w,13,'#b4a48e',ink,1.8);
      l('M'+x+' 335h'+w,'#eddec3',2);
      shadow(x+w-13,y,13,330-y);
    }
    function sloped(x1,x2,y1,y2,wing,curve) {
      const w=x2-x1;
      let d='M'+x1+' '+y1+' Q'+(x1-17)+' '+(y2-11)+' '+(x1-wing)+' '+(y2-curve)+' Q'+(x1+30)+' '+(y2+6)+' 480 '+y2+' Q'+(x2-30)+' '+(y2+6)+' '+(x2+wing)+' '+(y2-curve)+' Q'+(x2+17)+' '+(y2-11)+' '+x2+' '+y1+'Z';
      roof(d);
      repeat(32,n=>{
        const u=(n+.5)/32, z=Math.pow(Math.abs(u*2-1),4);
        const X=x1+w*u,Y=y2-curve*z-2,X2=x1-wing+(w+wing*2)*u;
        const path='M'+X+' '+(y1+3)+'Q'+((X+X2)/2)+' '+(y2-14)+' '+X2+' '+Y;
        l(path,'#293039',3.6,.85);l(path,'#bcc9c9',1.5,.62);
        e(X2,Y,3.5,3,'#4b5963','#263641',1);
      });
      l('M'+(x1-7)+' '+(y1-4)+'q0 5 7 5H'+x2+'q7 0 7 -5',ink,8);
      l('M'+(x1-7)+' '+(y1-6)+'q0 5 7 5H'+x2+'q7 0 7 -5','#93a4a1',3);
    }
    function lantern(x,y,c='#d24d39') {
      at(x,y);l('M0 0V16M0 45V60','#8d442d',2.8);
      r(-8,10,16,6,'#c69042',dark,1.5,1);
      e(0,30,15,18,c,'#8f3429',1.7);e(0,30,9,18,'#ed6440');
      e(-2,28,4,15,'#f89349');r(-7,46,14,5,'#c89545',dark,1.3,1);
      l('M-2 55V65M1 55V68M4 55V64',c,2);end();
    }
    // Cast shadow sits on the ground, never on the sky.
    e(486,349,243,19,'#41543d',null,0,.2);
    e(483,345,224,13,'#503c31',null,0,.25);
    if(i===0) {
      base(272,143,416,ref('wall'));
      sloped(326,634,102,172,65,20);
      pair(()=>{
        p('M261 334V176L278 163V141L295 132V112L318 99V80L353 93V132L339 151V334Z',ref('wall'),ink,2.5);
        l('M256 177L276 162V139L293 130V110L316 97V78L355 91','#323e48',9);
        l('M256 173L274 159V137L291 128V108L314 95V74L355 87','#697d82',3);
        r(262,322,80,23,'#6c7775',ink,1.4);ledge(256,317,87,6,'#9a9b90');
        e(299,231,24,24,ref('glaze'),'#897967',7);
        e(299,231,18,18,'none','#75432d',3);
        l('M279 231H319M299 211V251M286 219H312V243H286Z','#603b2b',2.5);
      });
      r(338,170,284,174,ref('wood'),dark,2);
      repeat(12,n=>{r(344+23*n,176,19,30,ref('lattice'),dark,1);});
      r(340,211,280,125,'#753f2d',dark,2);
      repeat(8,n=>{
        let x=346+n*34;
        r(x,232,30,102,'#864331',dark,1.3);
        r(x+4,236,22,60,ref('lattice'),dark,2);
        r(x+4,301,22,27,'#82402f',dark,2);
      });
      pair(()=>{
        r(330,218,14,120,ref('wood'),dark,1.2);ledge(327,328,20,11,'#aba69b');
        r(407,222,9,110,ref('wood'),dark,1);ledge(405,326,13,12,'#a69b89');
        e(471,302,3,4,'#edbd5a',dark,1.5);
      });
      sloped(338,622,187,226,42,18);
      r(439,218,82,21,'#2f4c4b','#cca96d',2.5,3);
      l('M451 229H469M491 229H509M480 222L487 229L480 236L473 229Z','#ffe7a8',1.6);
      lantern(360,226);lantern(600,226);
      ledge(322,335,316,9,'#b0a692');steps(119);
      pot(309,349,1.1,'#ef8986');pot(650,349,1.1,'#ef8986');
    } else if(i===1) {
      base(276,144,408,'#9f6949');
      r(291,150,378,65,'#58382d',dark,2);
      repeat(8,n=>r(295+n*47,162,41,44,ref('lattice'),dark,2));
      sloped(304,656,100,161,55,8);
      r(265,165,430,10,'#6d4330',dark,1.5);
      r(275,214,410,120,'#684735',dark,3);
      pair(()=>{
        r(287,222,126,99,ref('shoji'),dark,2);
        repeat(9,n=>r(289+15*n,222,3.4,100,dark));
        repeat(4,n=>r(287,238+n*20,125,3.2,dark));
        r(414,220,12,113,ref('wood'),dark,1.5);
        r(439,224,41,110,ref('lattice'),dark,3);
        r(437,295,43,36,'#976247',dark,2);
        repeat(5,n=>r(441+8*n,295,3,35,dark));
        r(270,221,10,119,ref('wood'),dark,1.5);
      });
      ledge(258,320,444,13,'#9b6442');r(258,331,444,7,dark);
      repeat(20,n=>l('M'+(263+n*22)+' 322l-3 8','#704631',1.4));
      sloped(279,681,189,224,38,6);
      l('M428 235H532',dark,5);
      for(const x of [431,465,499]) p('M'+x+' 231h31v50q-16 5 -31 1Z','#334e58','#192e3a',1.5);
      e(480,253,10,10,'none','#f3dfb6',2.5);
      p('M480 245q8 9 0 15q-8 -6 0 -15Z','#f3dfb6');
      lantern(390,222);pot(571,327,1,'#eea480');pot(646,334,.82,false);
      steps(123,338);
    } else if(i===2) {
      chimney(535,76);chimney(287,111);
      base(277,170,406,ref('brick'));
      roof('M266 222L316 130H644L694 222Z');
      ledge(267,217,426,10,dark);
      pair(()=>{
        p('M282 341V180L351 99L420 180V341Z',ref('brick'),ink,2.2);
        p('M282 196V181L351 99L420 181V196Z','#f2d7a5',dark,2);
        l('M280 194H422M351 110V194M322 188L351 155L380 188M310 158V192M392 158V192',dark,6);
        l('M268 198L351 98L434 198',dark,17);
        l('M267 196L351 95L435 196','#6b5046',10);
        l('M267 192L351 91L435 192','#ab7657',3);
        pane(329,148,44,44,cream,2,2,true);
        p('M289 309V239L308 220H392L411 239V309Z','#e2caa8',ink,2);
        pane(311,232,78,63,cream,3,3);pane(291,237,20,58,cream,1,3);pane(389,237,20,58,cream,1,3);
        roof('M284 239L305 217H395L416 239Z');ledge(288,297,124,8,cream);
        box(312,302,77,'#dd625b');r(281,326,138,16,'#9c8674',ink,1.5);
        tuft(286,330,1.6,false);tuft(311,338,1.1,'#fee5aa');
      });
      p('M424 341V239L480 196L536 239V341Z','#eed4ab',ink,2);
      roof('M412 243L480 182L548 243L538 249L480 204L422 249Z');
      door(480,239,62,104,'#476858',true,'#e2b87e');
      l('M273 325Q329 260 289 217T324 135M336 159Q315 150 311 208M664 329Q681 282 665 243','#485f36',3.8);
      [[285,303],[295,279],[293,252],[287,224],[274,196],[292,171],[312,146],[332,158],[318,181],[312,198],[672,296],[670,278],[660,257],[679,313]].forEach(([x,y],j)=>tuft(x,y,j%2?.67:.89,j%3?false:'#d7846d'));
      steps(90);pot(425,347,.9,'#e88075');pot(535,347,.9,'#e88075');
    } else if(i===3) {
      chimney(603,102,'#b86f54');
      base(273,157,414,ref('siding'));
      roof('M249 185L290 112H670L711 185Z');
      ledge(249,182,462,9,snow);
      pair(()=>{
        p('M315 173V123L351 94L387 123V173Z',ref('siding'),ink,2);
        l('M306 126L351 90L396 126','#33495e',9);
        l('M309 128L351 95L393 128',snow,4);
        pane(330,119,42,51,snow,2,3);
        pane(306,229,65,70,snow,2,3,true);
        for(const x of [287,370]){
          r(x,228,19,73,'#4a6879',ink,1.3);
          repeat(10,n=>l('M'+(x+2)+' '+(234+n*6)+'h15','#8ba0a4',2));
        }
      });
      door(480,238,55,100,'#a14a3e',false,snow);
      pane(430,238,18,91,snow,1,4);pane(512,238,18,91,snow,1,4);
      r(259,325,442,17,'#b5a18a',ink,2);ledge(250,320,460,10,snow);
      pair(()=>{
        repeat(15,n=>r(275+n*10,290,4,31,snow,'#9f978e',.7));
        ledge(264,285,159,6,snow);
        for(const x of [256,398]) {
          r(x,212,18,108,snow,'#76675f',1.3);shadow(x+13,212,5,108);
          ledge(x-4,212,26,9,snow);ledge(x-4,310,26,10,snow);ledge(x-2,304,22,6,snow);
        }
        box(307,291,62,'#dc605b');pot(410,332,.9,'#f37566');
      });
      roof('M242 219L271 188H689L718 219Z');ledge(243,215,474,10,snow);
      p('M383 219L480 132L577 219Z',ref('siding'),ink,2);
      l('M381 218L480 130L579 218','#33495e',11);
      l('M383 222L480 136L577 222',snow,6);
      e(480,183,20,20,'#698e9f',ink,2);e(480,183,17,17,'none',snow,5);l('M465 183H495M480 168V198',snow,3);
      steps(120,339);tuft(262,339,1.5,'#f48d7d');tuft(695,340,1.5,'#f48d7d');
    } else if(i===4) {
      chimney(528,83,'#7d6d5f');
      base(277,238,406,ref('timber'));
      roof('M247 248L301 175H659L713 248Z');
      ledge(249,244,462,10,snow);
      pair(()=>{
        r(268,249,15,93,cream,ink,1);
        pane(293,261,64,62,cream,2,2,true);
      });
      p('M368 342V187L480 78L592 187V342Z',ref('timber'),ink,2);
      p('M368 208V187L480 78L592 187V208L480 102Z','#362531',null,0,.19);
      pair(()=>{
        r(365,185,14,158,snow,ink,1);
        pane(392,241,42,69,snow,2,3);pane(427,152,48,62,snow,2,3,true);
        r(385,329,62,13,'#978979',ink,1);
      });
      l('M342 212L480 72L618 212','#344247',17);
      l('M344 216L480 80L616 216',snow,10);
      e(480,119,13,13,'#49616e',snow,4);
      l('M467 119H493M480 106V132',snow,2.5);
      door(480,250,54,94,'#355860',false,snow);
      ledge(441,234,78,10,snow);
      l('M438 234H522','#394e52',6);
      steps(81);pot(417,342,.78,'#f8cf88');pot(542,342,.78,'#f8cf88');
      pair(()=>{
        r(283,304,7,41,dark);
        for(let j=0;j<3;j++){
          const x=284,y=309-j*20,w=26-j*5;
          p('M'+x+' '+(y-31)+'l-'+w+' 42q'+w+' 9 '+(w*2)+' 0Z',['#325849','#3f6e59','#52886c'][j]);
        }
      });
    } else if(i===5) {
      base(271,221,405,'#e2d8bf');
      r(295,113,323,124,ref('snow'),ink,1.8);
      r(308,125,169,100,'#364349',ink,1.8);
      pane(312,129,160,92,'#34464b',4,1,false,false);
      r(479,119,139,111,ref('timber'),ink,1);
      pane(509,134,94,71,'#433d3c',2,1,true,false);
      shadow(297,116,321,18);
      p('M272 101L303 86H638L656 101Z','#d0c5ae',ink,1.8);
      r(272,100,384,19,snow,ink,2);shadow(272,114,384,5);
      r(272,119,23,107,snow,ink,1.5);
      r(282,186,207,36,'#acdadd','#486a6f',1,.5,.55);
      l('M282 185H489M282 185V222M353 185V222M424 185V222M489 185V222','#38484a',2.5);
      r(264,221,195,19,snow,ink,2);
      r(270,237,173,106,'#c3aa88',ink,2);
      pane(282,244,146,90,'#364748',4,1,false,false);
      shadow(270,236,174,18);
      r(436,218,96,127,'#514439',ink,1.6);
      r(450,236,61,108,ref('timber'),ink,2);
      l('M497 279V310',dark,5);l('M496 278V308','#f7d591',2.5);
      r(514,236,14,98,ref('light'),dark,1);
      r(531,213,159,132,ref('snow'),ink,2);
      pane(548,232,126,88,'#37474a',3,1,false,false);
      p('M428 211L455 194H695L712 211Z','#c9bba3',ink,2);
      r(428,209,284,16,'#fff9eb',ink,2);
      shadow(435,225,254,11);
      r(641,121,32,87,'#807c71',ink,1.8);
      r(634,116,39,91,'#a69980',ink,1.5);
      repeat(5,n=>l('M634 '+(126+n*16)+'h39','#766d62',1.3));
      repeat(4,n=>tuft(563+33*n,198,.95,false));r(541,196,146,13,'#927051',ink,1);
      steps(112);r(286,326,118,23,'#c8b99c',ink,1.3,2);
      repeat(4,n=>tuft(302+28*n,323,.94,n%2?false:'#f9d085'));pot(655,349,1.32,false);
    } else if(i===6) {
      chimney(304,91,'#d9bb92');chimney(624,91,'#d9bb92');
      base(278,171,404,'#f4deb1');
      roof('M263 183L292 115L317 95H643L668 115L697 183Z');
      l('M293 115H667','#465265',5);l('M293 113H667','#a4a8a4',1.8);
      ledge(262,178,436,11,snow);
      pair(()=>{
        for(const x of [277,407]){
          r(x,189,14,147,'#e6c99d',ink,1);
          repeat(11,n=>r(x-1,189+n*13,16,12,'#f6e4c0','#c39e79',.6));
        }
        for(const x of [301,356]){
          pane(x,197,41,48,snow,2,3,true);
          pane(x,269,41,53,snow,2,3);
          ledge(x-3,265,47,5,snow);
        }
        ledge(276,249,148,9,snow);
        box(317,315,67,'#d87671');
        at(348,113);p(arch(58,63),snow,ink,2);
        p('M-35 30Q-32 -5 0 -5Q32 -5 35 30',null,ink,8);
        l('M-35 30Q-32 -5 0 -5Q32 -5 35 30',cream,5);
        pane(-20,21,40,41,cream,2,2);end();
      });
      r(417,161,126,179,'#f4e4c3',ink,2);
      roof('M404 161Q436 143 442 100Q480 74 518 100Q524 143 556 161Z');
      at(480,104);e(0,22,18,24,'#557383',cream,6);l('M-17 22H17M0 1V43',cream,2.8);end();
      ledge(406,156,148,9,snow);
      pane(441,171,78,67,snow,4,3);
      door(480,251,63,93,'#55766f',true,snow);
      ledge(414,238,132,10,snow);
      l('M420 214H540M420 236H540',ink,3.5);
      repeat(10,n=>{const x=421+12*n;l('M'+x+' 214v22',ink,1.6);e(x+6,225,4.5,8,'none',ink,1.4);});
      steps(93);pot(420,344,1.1,false);pot(540,344,1.1,false);
    } else {
      base(279,199,403,ref('snow'));
      pair(()=>{
        r(277,161,148,87,'#fdf9e8',ink,1.8,7);
        ledge(270,156,156,11,snow);
        r(298,125,90,36,'#ece9d7',ink,1.5,6);ledge(293,121,100,9,snow);
        pane(315,179,56,48,'#28649a',2,2);
        r(263,230,172,112,ref('snow'),ink,2,8);
        ledge(252,228,184,12,snow);
        at(339,254);p(arch(67,77),'#add5d3','#cabda0',8);p(arch(67,77),'#9fcad1','#23679e',4);
        l('M0 0V77M-34 36H34M-34 55H34','#f8f2df',3.5);
        for(let z=0;z<2;z++) {
          const x=z===0?-58:35;r(x,29,23,48,'#2e79a9','#264e74',1.2);
          repeat(7,k=>l('M'+(x+4)+' '+(33+k*6)+'h15','#6fb3d1',1.6));
        }
        end();box(305,322,67,'#d94f79');
      });
      r(393,171,174,172,'#fffbea',ink,1.8,8);
      p('M395 167C394 67 566 67 565 167Z',ref('dome'),'#275485',2.6);
      p('M410 146Q421 103 474 99Q447 107 431 146Z','#c8e9f0',null,0,.47);
      e(480,88,6,7,'#3380b0',ink,1.6);
      ledge(385,163,190,12,'#f9f5df');
      at(480,184);p(arch(34,42),'#2b688e','#c7c7b0',4);l('M0 0V40M-17 21H17',snow,2.4);end();
      door(480,241,68,102,'#1d729f',true,'#b6d6d6');
      steps(104);
      l('M598 337C613 315 572 304 592 258S609 197 652 211M589 260Q565 214 539 217M611 215Q638 212 677 241','#775338',5);
      [[590,295],[591,272],[589,245],[575,226],[546,217],[613,210],[646,213],[662,222],[676,239],[599,227],[559,221],[638,205],[569,240]].forEach(([x,y],j)=>tuft(x,y,.85+j%3*.17,j%2?'#cf396a':'#ef6690'));
      pot(395,348,1.16,'#df4480');pot(562,347,.9,'#fcac75');
    }
    put('</g>');
    return a.join('');
  };
})();
