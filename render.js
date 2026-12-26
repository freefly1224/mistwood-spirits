// Arena art in world pixels. The simulation owns every timer and hitbox.
(() => {
  'use strict';
  const tau=Math.PI*2,{cos,sin,round,min,max,hypot}=Math;
  const ink='#10132d', cream='#fff8ce', bossColors=['#ff668b','#74e8ff','#ffac49'];
  const elements=['#e7ddc7','#ff8b36','#63baff','#ffde36','#95ed55','#72eaff','#fa8166','#d790ff','#e1ad70','#b3c4ff','#ff76bc','#b7dc4b','#d0b27c','#b195ff','#a588fb','#ab94b8','#c2d8e4','#ffa3dc'];
  const glows=new Map(), masks=new WeakMap();
  function canvas(size){
    const c=document.createElement('canvas');c.width=c.height=size;return c;
  }
  function glow(c,x,y,r,col,alpha){
    let sprite=glows.get(col);
    if(!sprite){
      sprite=canvas(72);
      const v=sprite.getContext('2d'),gr=v.createRadialGradient(36,36,0,36,36,36);
      gr.addColorStop(0,col);gr.addColorStop(.38,col+'86');gr.addColorStop(1,col+'00');
      v.fillStyle=gr;v.fillRect(0,0,72,72);glows.set(col,sprite);
    }
    c.globalAlpha=alpha;c.drawImage(sprite,x-r,y-r,2*r,2*r);c.globalAlpha=1;
  }
  function disk(c,x,y,r,fill,stroke,width=1){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function ring(c,x,y,r,col,width=2,start=0,len=tau){
    c.beginPath();c.arc(x,y,r,start,start+len);c.lineWidth=width;c.strokeStyle=col;c.stroke();
  }
  function oval(c,x,y,w,h,fill,stroke,width=1){
    c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function poly(c,fill,points,stroke,lw=1){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let k=2;k<points.length;k+=2)c.lineTo(points[k],points[k+1]);
    c.closePath();
    if(stroke){c.lineWidth=lw;c.strokeStyle=stroke;c.stroke()}
    c.fillStyle=fill;c.fill();
  }
  function glyph(rows,palette,scale=2){
    const a=canvas(rows.length*scale),c=a.getContext('2d');
    rows.forEach((row,j)=>Array.from(row).forEach((ch,i)=>{
      if(palette[ch]){c.fillStyle=palette[ch];c.fillRect(i*scale,j*scale,scale,scale)}
    }));
    return a;
  }
  const gem=['...x...','..xhx..','.xwhmx.','xhwlmdx','.xlmdx.','..xdx..','...x...'];
  const items=[
    glyph(gem,{x:'#112d51',h:'#afffff',w:'#ffffff',l:'#37eede',m:'#20c5ed',d:'#1c79ba'}),
    glyph(gem,{x:'#1a1845',h:'#fff8ff',w:'#ffffff',l:'#b299ff',m:'#9e6dfe',d:'#7540c7'}),
    glyph(gem,{x:'#512444',h:'#fffcd3',w:'#ffffff',l:'#fff246',m:'#ffaa2d',d:'#ee623c'},3),
    glyph(['.........','.xxx.xxx.','xhhlxlllx','xwlllllmx','xhllllmmx','.xllmmmx.','..xmmmx..','...xmx...','....x....'],
      {x:'#521537',w:'#ffffff',h:'#ffccba',l:'#ff6473',m:'#d62456'})
  ];
  const crown=glyph(['...........','.....x.....','x...xwx...x','xw.xwwwx.wx','xgxwgggwxgx','.xgggrgggx.','.xgggrgggx.','.xdddddddx.','.xwwgggggx.','..xxxxxxx..','...........'],
    {x:ink,w:'#fffbc8',g:'#ffc93f',d:'#df732e',r:'#f85055'});
  function sprite(c,art,x,y,size,face,flash=0){
    const a=round(x),b=round(y),half=size/2;
    c.save();c.translate(a,b);
    if(face<0)c.scale(-1,1);
    c.imageSmoothingEnabled=art.width>88;
    c.drawImage(art,-half,-half,size,size);
    if(flash>0){
      let mask=masks.get(art);
      if(!mask){
        const side=min(art.width,144);mask=canvas(side);
        const k=mask.getContext('2d');k.drawImage(art,0,0,side,side);
        k.globalCompositeOperation='source-in';k.fillStyle='#fff7e4';k.fillRect(0,0,side,side);
        masks.set(art,mask);
      }
      c.globalAlpha=min(.85,flash);c.drawImage(mask,-half,-half,size,size);
    }
    c.restore();
  }
  function field(c,f,t,intensity){
    const {x,y,r}=f;
    c.globalAlpha=intensity;
    disk(c,x,y,r,'#ff8d291c','#ffb3388a',1.5);
    ring(c,x,y,r-4,'#ffb232b3',2,t*1.6,1.8);
    ring(c,x,y,r-4,'#ffb232b3',2,t*1.6+Math.PI,1.8);
    for(let j=0;j<8;j++){
      const a=j*2.4+t*.38, glow=(t*1.8+j*.382)%1;
      const px=x+cos(a)*r*(.35+.1*(j%6)),py=y+sin(a)*r*(.35+.1*(j%6))-glow*11;
      c.fillStyle=j%2?'#ff9b43':'#ffd660';c.fillRect(round(px),round(py),3,3+round(5*glow));
    }
    c.globalAlpha=1;
  }
  function warning(c,z,t){
    const {x,y,r}=z,charge=1-z.t/z.duration;
    const pulse=window.save?.lowFx?.5:.5+.5*sin(t*16);
    c.save();c.beginPath();c.arc(x,y,r,0,tau);c.clip();
    c.strokeStyle='#ff7d8060';c.lineWidth=3;c.beginPath();
    for(let xx=-2*r;xx<=2*r;xx+=15){c.moveTo(x+xx,y-r);c.lineTo(x+xx+2*r,y+r)}
    c.stroke();c.restore();
    disk(c,x,y,r,'#ff25462f','#551628',5);
    ring(c,x,y,r,'#ff5062',3);
    c.globalAlpha=.19+.14*pulse;
    disk(c,x,y,r*charge,'#ff352c');
    c.globalAlpha=1;
    ring(c,x,y,r*charge,'#ffbf9d',1.5);
    ring(c,x,y,r,'#ffedde',3,-Math.PI/2,tau*charge);
    for(let k=0;k<4;k++){
      const a=k*tau/4+Math.PI/4,px=x+cos(a)*(r-5),py=y+sin(a)*(r-5);
      c.fillStyle='#fff6d0';c.fillRect(round(px-2),round(py-2),5,5);
    }
  }
  function charge(c,e,t){
    const len=280*(e.windup>0?.55:e.charge),r=e.r;
    c.save();c.translate(e.x,e.y);c.rotate(e.angle);
    c.fillStyle='#ff37452b';c.fillRect(0,-r,len,2*r);
    c.fillStyle=e.windup>.15?'#ff947c':'#ffdf9f';
    c.fillRect(0,-r,len,2);c.fillRect(0,r-2,len,2);
    for(let j=len;j>7;j-=32){
      const v=j-10+(t*36%9);
      poly(c,'#ff695c',[v-5,-7,v,-7,v+7,0,v,7,v-5,7,v+2,0],'#501531',2);
    }
    c.restore();
  }
  function enemy(c,g,e,t){
    const {kind,x,y,elite,phase}=e,boss=kind===4;
    const size=boss?122:elite?64:[36,34,38,46][kind];
    const sway=sin(t*(kind===1?13:boss?3.8:8)+phase),lift=kind===1?5:boss?5:kind===0?2.5:1.5;
    const cy=y+round(sway*lift)-1,frame=+(sway>0);
    const aura=boss?bossColors[g.variant]:'#ffcb57';
    oval(c,x,y+size*.34,size*.37,size*.113,'#020d21a8');
    if(boss||elite){
      glow(c,x,y,size*.86,aura,.46);
      oval(c,x,y+size*.29,size*.53,size*.18,null,aura+'ae',2);
      for(let j=0;j<5;j++){
        const a=t*(boss?1.2:2)+j*tau/5;
        c.fillStyle=aura;c.fillRect(round(x+cos(a)*.54*size)-2,round(y+size*(.29+.18*sin(a)))-2,4,4);
      }
    }
    if(e.slow>0){
      oval(c,x,y+size*.32,size*.41,size*.14,'#83ecff66','#a1faff',1.5);
      for(const d of [-1,1]){
        const px=x+d*size*.38,py=y+size*.32;
        poly(c,'#9feeff',[px-4,py,px+d*3,py-11,px+4,py+1],'#2773a5',1.5);
      }
    }
    const art=(e.code&&window.Pics.get(e.code))||window.foeSprite(kind,frame);
    sprite(c,art,x,cy,size,e.face,window.save?.lowFx?0:e.flash/.1);
    if(boss&&e.hp<e.maxhp*.45){
      const a=t*2;
      for(let j=0;j<3;j++)ring(c,x,y,size*.51,aura+'cc',2,a+j*tau/3,.73);
    }
    if(elite)c.drawImage(crown,round(x)-11,round(cy-size*.5-19));
    const injured=e.hp<e.maxhp;
    if(injured&&!boss){
      const width=elite?52:size-10,a=round(x-width/2),b=round(y+size*.46+2);
      c.fillStyle=ink;c.fillRect(a-1,b-1,width+2,5);
      c.fillStyle='#4b2949';c.fillRect(a,b,width,3);
      c.fillStyle=elite?'#ffd66a':e.slow>0?'#8af3ff':'#ff7987';c.fillRect(a,b,max(1,round(width*e.hp/e.maxhp)),3);
    }
    if(boss&&e.shieldFlash>0){
      c.save();c.globalAlpha=.35+e.shieldFlash*2;
      for(let i=0;i<3;i++)ring(c,x,cy,size*.48,'#b6f5ff',2.3,i*tau/3-t*.7,.91);
      c.restore();
    }
    if(e.types?.length&&window.Types){
      const m=window.Types.mult(g.attackType,e.types,boss);
      if((boss||elite)&&m!==1){
        const px=round(x),py=round(cy-size*.5-(elite?29:13));
        const text=m>1?'◆ 有效！':m===0?'⊘ 無效':m===.25&&boss?'◇ 被擋住':'◇ 不太有效';
        const tw=text.length*14+12;
        c.fillStyle='#08192fe8';c.fillRect(px-tw/2,py-11,tw,22);
        c.font='900 14px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';
        c.fillStyle=m>1?'#fff087':'#bfdeff';c.fillText(text,px,py);
      }else if(m===0){
        const a=round(x+size*.31),b=round(cy-size*.35);
        disk(c,a,b,6,'#20203c','#cbd4eb',1.5);
        c.fillStyle='#ccd6ef';c.fillRect(a-3,b-1,6,2);
      }
    }
  }
  function player(c,g,t){
    const p=g.p,{x,y,tier}=p,foot=y+19+tier, color=elements[g.attackType]||'#ffbb54';
    const size=54+tier*4,step=sin(t*(p.moving?17:4)),frame=p.moving?+(step>0):t%4.3>4.14?2:0;
    const art=window.heroSprite(tier,frame);
    const lift=round(step*(p.moving?2.6:1.7));
    oval(c,x,foot,23,8,'#081630b9','#112236',3);
    glow(c,x,y,58+tier*11,color,.37+.11*tier);
    oval(c,x,foot,24+tier*3,8+tier,null,cream,2);
    if(tier>0){
      oval(c,x,foot,28+tier*3,10+tier,null,color,1.5);
      for(let j=0;j<2*tier;j++){
        const a=t*2.7+j*tau/(2*tier);
        const px=x+cos(a)*(29+tier*3),py=foot+sin(a)*(10+tier);
        disk(c,px,py,3,cream,color,2);
      }
    }
    if(p.ifr>0||p.slow>0){
      const aura=p.slow>0?'#7ee7ff':'#c3fffa';
      disk(c,x,y,31+tier*2,aura+'22',aura+'b8',1.5);
      for(let j=0;j<3;j++)ring(c,x,y,32+tier*2,aura,2.5,t*4+j*tau/3,.63);
    }
    sprite(c,art,x,y-2+lift,size,p.face,p.ifr>0&&!window.save?.lowFx?.22+.2*sin(t*30):0);
    const by=round(y-size*.5-15+sin(t*4)*2),a=round(x);
    poly(c,'#ffca49',[a-8,by,a+8,by,a,by+8],ink,4);
    c.fillStyle='#fff6c8';c.fillRect(a-7,by,14,2);
  }
  function shot(c,b,family){
    const x=b.x,y=b.y,r=b.r;
    const col=b.enemy?b.color:elements[b.attackType]||b.color;
    glow(c,x,y,r*2.3,col,.54);
    if(b.enemy){
      disk(c,x,y,r+1,'#941a49',ink,2);
      disk(c,x,y,r-1,col,'#ffd1ba',1.6);
      disk(c,x-1,y-1,r*.38,'#fff6e7');
      return;
    }
    c.save();c.translate(x,y);c.rotate(Math.atan2(b.vy,b.vx));c.scale(r/7,r/7);
    if(family===0){
      poly(c,col+'a1',[-28,-2,-12,-2,-20,-7,1,-5,1,5,-15,7,-10,4]);
      disk(c,0,0,7,col,'#fff7af',1.5);
      poly(c,'#fffad1',[-12,0,1,-4,4,0,1,4]);
    }else if(family===1){
      poly(c,col,[-20,0,-3,-6,12,0,-3,6],'#eaffff',2);
      poly(c,'#ffffff',[-11,0,-3,-4,10,0]);
      poly(c,col+'ae',[-22,-5,-9,-5,-13,-3]);
    }else{
      poly(c,col,[-12,5,-6,-4,2,-7,11,-5,6,4,-3,7],'#deffba',2);
      poly(c,'#fffad3',[-14,7,-1,-1,9,-4,-3,3]);
    }
    c.restore();
  }
  function pulse(c,e){
    const k=e.t/e.duration;
    c.globalAlpha=k;
    const {x,y,r,color}=e;
    if(color==='#ff9957'||color==='#ff7a8e'){
      disk(c,x,y,r,color+'36','#fff7b3',3);
      ring(c,x,y,r*.88,color,6);
    }else if(color==='#ffe664'){
      poly(c,'#fffac8',[x+3,y-73,x-11,y-29,x-1,y-30,x-3,y,x+11,y-37,x+3,y-36,x+12,y-73],color,4);
      ring(c,x,y,r,color,3);
    }else if(color==='#8ef4ff'){
      disk(c,x,y,r,'#93f2ff2a',color,4);
      for(let j=0;j<14;j++){
        const px=x+r*cos(j*tau/14),py=y+r*sin(j*tau/14);
        poly(c,'#d4ffff',[px-4,py,px,py-11,px+4,py,px,py+8],color,2);
      }
    }else ring(c,x,y,r,color,3);
    c.globalAlpha=1;
  }
  function numbers(c,batch,w,h){
    c.textAlign='center';c.textBaseline='bottom';c.strokeStyle='#081027';c.lineWidth=3.5;
    // Combine a volley landing on one target, preserving the type modifier.
    // Work on display values only, never mutate events in the simulation.
    const places=[],groups=[];
    for(let i=batch.length-1;i>=0;i--){
      const ev=batch[i],n=ev.r===13?parseInt(ev.text,10):0;
      if(!n){groups.push(ev);continue}
      const suffix=ev.text.slice(String(n).length);
      const match=groups.find(v=>v.sum&&v.suffix===suffix&&Math.abs(ev.t-v.t)<.13&&
          Math.abs(ev.x-v.x)<18&&Math.abs(ev.y-v.y)<16);
      if(match){match.sum+=n;match.text=match.sum+suffix}
      else groups.push({...ev,sum:n,suffix});
    }
    for(const {x,y,r,t,color,text} of groups){
      const hero=r>=15,critical=text.includes('有效！');
      if(!hero&&places.length>min(19,w*h/17000+6))continue;
      const size=max(14,r)+(critical?1:0);
      const width=text.length*size*.6;
      let b=y-4;
      for(let j=0;j<3;j++){
        if(!places.some(p=>Math.abs(x-p.x)<(p.w+width)*.5+6&&Math.abs(b-p.b)<size))break;
        b-=size+2;
      }
      if(y-b>42&&!hero)continue;
      places.push({x,b,w:width});
      c.globalAlpha=min(1,t*6);
      c.font='900 '+size+'px system-ui,sans-serif';
      c.fillStyle=hero?color:critical?'#ffef74':text.includes('不太')||text.includes('無效')?'#b9d7fa':color;
      c.strokeText(text,x,b);c.fillText(text,x,b);
    }
    c.globalAlpha=1;
  }
  function compass(c,w,h,b,p,variant){
    const x=b.x-p.x,y=b.y-p.y;
    if(Math.abs(x)<w/2-8&&Math.abs(y)<h/2-8)return;
    const edge=min((w/2-30)/Math.abs(x||.01),(h/2-min(100,h*.23))/Math.abs(y||.01));
    const px=w/2+x*edge,py=h/2+y*edge,col=bossColors[variant];
    disk(c,px,py,17,'#110f28ed',col,2.5);
    sprite(c,(b.code&&window.Pics.get(b.code))||window.foeSprite(4,0),px,py,28,1);
    c.save();c.translate(px,py);c.rotate(Math.atan2(y,x));
    poly(c,col,[19,-7,29,0,19,7],ink,3);c.restore();
  }
  window.paintBattle=function(c,g,w,h,stick){
    const {p,time:t}=g,ox=round(w/2-p.x),oy=round(h/2-p.y);
    window.drawForest(c,p.x,p.y,w,h,t);
    c.imageSmoothingEnabled=false;c.lineJoin='round';c.lineCap='round';
    c.save();c.translate(ox,oy);
    const near=(e,r)=>e.x>=-ox-r&&e.x<=w-ox+r&&e.y>=-oy-r&&e.y<=h-oy+r;
    const foes=g.foes.filter(e=>e.hp>0&&near(e,e.r*2+20)).sort((a,b)=>a.y-b.y);
    const density=min(1,10/max(1,g.fields.length));
    for(const f of g.fields)if(near(f,f.r))field(c,f,t,min(1,f.t*3)*density);
    if(g.rescue){
      const {x,y,r,progress,inside,code}=g.rescue;
      disk(c,x,y,r,'#28c68a42','#143342',6);
      ring(c,x,y,r,'#77ffc6',3);
      ring(c,x,y,r-5,'#fff0a0',5,-Math.PI/2,tau*progress);
      sprite(c,window.Pics.get(code)||window.foeSprite(0,0),x,y,35,1);
      c.save();c.textAlign='center';c.textBaseline='middle';c.font='bold 15px system-ui';
      const note=inside?'再等 '+Math.max(1,Math.ceil(3*(1-progress)))+' 秒':'救救我！';
      c.fillStyle='#09283a';c.fillRect(x-36,y-r-26,72,23);
      c.fillStyle='#aeffdb';c.fillText(note,x,y-r-14);c.restore();
    }
    for(const z of g.zones)if(near(z,z.r))warning(c,z,t);
    for(const e of g.foes)if(e.windup>0||e.charge>0)charge(c,e,t);
    for(const d of g.drops){
      if(!near(d,24))continue;
      const item=d.heal?3:d.value>2?2:d.value>1?1:0,img=items[item];
      const x=round(d.x),y=round(d.y+sin(d.x*.23+t*5)*2);
      oval(c,x,y+6,6,3,'#092337a9');
      glow(c,x,y,item>=2?23:15,['#1af3e5','#aa73ff','#ffd06a','#ff507c'][item],.53);
      c.drawImage(img,x-(img.width>>1),y-(img.width>>1));
    }
    for(const e of foes)enemy(c,g,e,t);
    if(g.helper){
      const f=g.helper;
      oval(c,f.x,f.y+10,15,5,'#18654d88','#73ffc5',1.5);
      sprite(c,window.Pics.get(f.code)||window.foeSprite(0,0),f.x,f.y,27,f.face);
      disk(c,f.x,f.y-17,3,'#78ffba','#113827');
    }
    const batch=[];
    for(const e of g.effects){
      if(!near(e,e.r+64))continue;
      if(e.type==='spark'){
        c.globalAlpha=min(1,e.t*6);c.fillStyle=e.color;
        const v=round(e.r);c.fillRect(round(e.x),round(e.y),v,v);c.globalAlpha=1;
      }else if(e.type==='ring')pulse(c,e);
      else if(e.type==='text'&&(window.save?.numbers!==false||e.r!==13))batch.push(e);
    }
    const family=Math.floor(g.move/3);
    for(const b of g.bullets)if(!b.enemy&&near(b,30))shot(c,b,family);
    player(c,g,t);
    for(const b of g.bullets)if(b.enemy&&near(b,20))shot(c,b,family);
    numbers(c,batch,w,h);
    c.restore();
    if(p.hp<p.maxhp*.28||p.slow>0){
      const tone=p.slow>0?'#48cfff':'#ff3242',r=hypot(w,h)*.5;
      const edge=c.createRadialGradient(w/2,h/2,r*.4,w/2,h/2,r);
      edge.addColorStop(0,tone+'00');edge.addColorStop(1,tone+'70');c.fillStyle=edge;
      c.globalAlpha=.55+.22*sin(t*5);c.fillRect(0,0,w,h);c.globalAlpha=1;
    }
    if(g.boss?.hp>0)compass(c,w,h,g.boss,p,g.variant);
    if(g.rescue&&(!near(g.rescue,-28))){
      const q=g.rescue,x=q.x-p.x,y=q.y-p.y,k=min((w/2-30)/Math.abs(x||.01),(h/2-78)/Math.abs(y||.01));
      const cx=w/2+x*k,cy=h/2+y*k;
      disk(c,cx,cy,17,'#11323d','#74ffc1',2);
      sprite(c,window.Pics.get(q.code)||window.foeSprite(0,0),cx,cy,29,1);
      c.save();c.translate(cx,cy);c.rotate(Math.atan2(y,x));poly(c,'#83ffc8',[19,-6,27,0,19,6],ink,2);c.restore();
    }
    if(stick){
      const {x,y,dx,dy}=stick,k=min(1,35/(hypot(dx,dy)||1));
      disk(c,x,y,42,'#09132b56','#cfffffa1',2);
      disk(c,x+k*dx,y+k*dy,19,'#9af5f2a8','#eaffffdd',2);
    }
  };
})();
