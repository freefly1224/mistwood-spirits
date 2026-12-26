// A single seamless, hand-pixelled forest floor. Coordinates wrap on both axes.
(() => {
  const S=1024, M=S-1, SCALE=2, PERIOD=S*SCALE;
  let floor, pollen;
  function grow() {
    const tile=document.createElement('canvas');
    tile.width=tile.height=S;
    const g=tile.getContext('2d'), image=g.createImageData(S,S);
    const data=new Uint32Array(image.data.buffer), height=new Float32Array(S*S);
    let seed=0x9f53d17;
    const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
    const n=limit=>Math.floor(limit*rnd()), rand=span=>n(span*2+1)-span;
    const index=(x,y)=>((y&M)<<10)+(x&M);
    const ink=(rgb)=>((rgb&255)<<16)|(rgb&65280)|(rgb>>16)|0xff000000;
    const put=(x,y,c)=>{data[index(x,y)]=ink(c)};
    const tint=(x,y,c,t)=>{
      const i=index(x,y), a=data[i];
      data[i]=0xff000000|(((a&255)*(1-t)+(c>>16)*t)|0)|
        ((((a>>8)&255)*(1-t)+((c>>8)&255)*t)<<8)|
        ((((a>>16)&255)*(1-t)+(c&255)*t)<<16);
    };
    function oval(x,y,w,h,c,t) {
      for(let j=-h;j<=h;j++){
        const span=Math.round(Math.sqrt(1-j*j/(h*h))*w);
        for(let i=-span;i<=span;i++)tint(x+i,y+j,c,t);
      }
    }
    function glow(x,y,w,h,c,t){
      for(let j=-h;j<=h;j++)for(let i=-w;i<=w;i++){
        const a=1-j*j/(h*h)-i*i/(w*w);
        if(a>0)tint(x+i,y+j,c,a*a*t);
      }
    }

    // Periodic value noise, with a slightly longer horizontal grass grain.
    function octave(w,h,amount) {
      const noise=Float32Array.from({length:w*h},()=>amount*(2*rnd()-1));
      for(let y=0;y<S;y++){
        const v=y*h/S, y0=v|0, y1=(y0+1)%h, f=v-y0, t=f*f*(3-2*f);
        let i=y*S;
        for(let x=0;x<S;x++){
          const u=x*w/S, x0=u|0, x1=(x0+1)%w, a=u-x0, k=a*a*(3-2*a);
          const l=noise[y0*w+x0]*(1-t)+noise[y1*w+x0]*t;
          const r=noise[y0*w+x1]*(1-t)+noise[y1*w+x1]*t;
          height[i++]+=l+(r-l)*k;
        }
      }
    }
    octave(6,8,.52); octave(14,22,.37); octave(32,48,.22);
    octave(64,104,.145); octave(160,256,.083);
    const moss=[0x0b2b38,0x0c313b,0x0e383e,0x0e3c40,0x104042,0x134744,0x164e48,0x185449,0x1c594b].map(ink);
    const road=[0x0d303b,0x103642,0x133c46,0x173f48,0x1a424b].map(ink);
    const path=new Uint8Array(S*S);
    for(let y=0;y<S;y++){
      const v=y/S*Math.PI*2;
      const center=190+116*Math.sin(v)+34*Math.sin(v*3+.7)-12*Math.cos(v*5);
      const width=35+10*Math.sin(v*4+.4);
      for(let x=0;x<S;x++){
        const i=index(x,y), value=height[i], d=Math.abs(((x-center+1536)&M)-512);
        const level=Math.max(0,Math.min(8,Math.round(4+value*5+(rnd()-.5)*.5)));
        const track=width-d+value*30+rand(3);
        if(track>0){
          data[i]=road[Math.min(4,level>>1)]; path[i]=1;
        }else data[i]=moss[level];
      }
    }

    // Swathes of leaves, broken shadows and grass blades follow the turf.
    for(let k=0;k<34000;k++){
      const x=n(S),y=n(S),dark=rnd()<.53;
      const c=dark?0x041b2c:0x559b70;
      for(let p=0,m=1+n(6);p<m;p++){
        const a=x+rand(5),b=y+rand(3);
        const i=index(a,b),t=(path[i] ? .05 : .11)+rnd()*.071;
        tint(a,b,c,t); tint(a+1,b,c,t);
        if(rnd()<.45){tint(a+2,b-1,c,t);tint(a+1,b-1,c,t);}
      }
    }
    function grass(x,y,scale=1) {
      const t=.18+.16*rnd(),c=rnd()<.6?0x68ae72:0x3eaa8a;
      for(let j=0,m=2+n(3);j<m;j++){
        const a=x+rand(3),b=y+rand(1),h=1+n(3*scale),side=rand(1);
        tint(a,b+1,0x00122d,.45); tint(a+1,b+1,0x00122d,.32);
        for(let i=0;i<h;i++){
          const px=a+Math.round(side*i*.6);
          tint(px,b-i,c,t*(.52+i*.2));tint(px+1,b-i,0x03152c,.26);
        }
        tint(a+Math.round(side*h*.6),b-h,c,t);
      }
    }
    for(let k=0;k<4900;k++){
      const x=n(S),y=n(S);
      if(!path[index(x,y)]||n(10)===0)grass(x,y);
    }
    function pebble(x,y,w){
      const t=.5+rnd()*.25;
      oval(x,y+1,w+1,1,0x071e30,.64);
      for(let i=-w;i<=w;i++){
        tint(x+i,y,0x214453,t);
        if(Math.abs(i)<w)tint(x+i,y-1,0x3d6665,t);
      }
      tint(x-w,y,0x416867,t);
    }
    for(let k=0;k<430;k++){
      const x=n(S),y=n(S);
      if(path[index(x,y)]||rnd()<.36){
        for(let i=0;i<3;i++)pebble(x+rand(8),y+rand(6),1+n(3));
      }
    }

    // Painted sprites for small, receding pieces of woodland scenery.
    const paint=(x,y,lines,palette,mirror=false)=>{
      for(let j=0;j<lines.length;j++){
        const row=lines[j];
        for(let i=0;i<row.length;i++){
          const c=palette[row[i]];
          if(c)put(x+(mirror?-i:i),y+j,c);
        }
      }
    };
    const fern=[
      '         h         ',
      '    h    hg   hh   ',
      '    hh   lg  hl    ',
      '     lg   g hlm    ',
      ' hh  llg  g lg  hh ',
      '   hhlmg ggmg hhl  ',
      '    gglg glg glmmg ',
      '  hhhgmgmggmggg    ',
      ' hlmgggggggmmghhh  ',
      ' gmhhlmmgmglgmmmlh ',
      '  hlmmgmmggmmlhgmg ',
      '  gmggggmg ggmmlh  ',
      '    gg  g   gggg   '
    ];
    const leaves=[
      {m:0x0c3039,g:0x105045,l:0x1c6a52,h:0x328362},
      {m:0x0c2937,g:0x0f4347,l:0x145653,h:0x22705f},
      {m:0x0a2936,g:0x133d40,l:0x15534c,h:0x17644e}
    ];
    const bush=(x,y,shade)=>{
      oval(x,y,11,4,0x061a2c,.62);
      paint(x-9,y-10,fern,leaves[shade]);
    };
    const cap=[
      '   hh   ',
      '  hllg  ',
      ' hllglg ',
      ' lglggg ',
      'gmmmmmmg',
      '   sm   ',
      '   ms   ',
    ];
    const caps=[
      {s:0x4a676b,m:0x262e45,g:0x743f5b,l:0xa55b67,h:0xcf8b74},
      {s:0x39666c,m:0x18334a,g:0x24688b,l:0x2e8f9f,h:0x60b4aa},
      {s:0x58746b,m:0x243543,g:0x745049,l:0xa6784c,h:0xcba367}
    ];
    const mushroom=(x,y,p)=>{
      oval(x,y,4,1,0x03182a,.68);paint(x-4,y-6,cap,caps[p]);
      glow(x,y-4,10,8,[0xff5c92,0x3eebdf,0xe8b554][p],.155);
    };
    const runes=[
      ['..r..','.rsr.','r.s.r','.rsr.','..r..','..s..'],
      ['r...r','.r.r.','..s..','.rsr.','r.s.r','..r..'],
      ['r.s.r','r.s.r','.rsr.','..r..','..s..']
    ];
    function stone(x,y,runic) {
      const w=8+n(8),h=4+n(4),split=rand(w-4);
      oval(x,y+3,w+2,h,0x041b30,.76);
      for(let j=-h;j<=h;j++){
        const edge=Math.max(0,Math.abs(j)-h+3);
        const left=-w+edge+n(2),right=w-edge-n(2);
        for(let i=left;i<=right;i++) {
          const crack=i===split+Math.floor(j/3)&&j>0;
          put(x+i,y+j+2,0x102a3b);
          put(x+i,y+j+1,i<=0?0x1b4050:0x173743);
          let c=j===-h||i===left?0x376067:j===h||i===right?0x234654:
           ((i+3*j<w*.4)?0x2a525b:0x274c57);
          if(n(16)===0)c=0x20444e;
          put(x+i,y+j,crack?0x153341:c);
        }
      }
      if(runic){
        paint(x-2,y-3,runes[n(runes.length)],{r:0x358382,s:0x52a69b});
        glow(x,y,13,10,0x24ddbb,.1);
      }
      for(let j=0;j<11;j++) {
        const side=rand(2),a=x-w+n(6)+side,b=y+h-2+rand(2);
        oval(a,b,2,1,0x0e473d,.91);tint(a,b-1,0x4c8a5b,.65);
      }
      grass(x-w+2,y+h,1.25);grass(x+w-2,y+h-1);
    }
    const flowers=[[0x457e93,0x6ea8bb],[0x756699,0xac90bb],[0x9e914d,0xceb67b],[0x3f8785,0x62b288]];
    function flower(x,y,p){
      const [petal,mid]=flowers[p];
      put(x,y+2,0x12433e); put(x,y+1,0x29735a); put(x+1,y+1,0x306e56);
      put(x-1,y,petal); put(x,y-1,petal); put(x+1,y,petal); put(x,y,mid);
    }
    for(let j=0;j<135;j++){
      const x=n(S),y=n(S),p=n(4);
      for(let i=0,l=3+n(6);i<l;i++)flower(x+rand(10),y+rand(6),p);
    }
    for(let j=0;j<55;j++){
      const x=n(S),y=n(S);
      if(path[index(x,y)]&&n(2))continue;
      stone(x+rand(10),y-9,false);stone(x,y+4,n(3)===0);
      if(n(2))pebble(x+13,y+9,3);
    }
    for(let j=0;j<158;j++){
      const x=n(S),y=n(S),p=n(3);
      if(path[index(x,y)])continue;
      glow(x,y,36,25,0x041c2b,.46);
      for(let i=0,l=1+n(5);i<l;i++)bush(x+rand(16),y+rand(8),n(3));
      if(j%3===0){
        mushroom(x+1,y+7,p); mushroom(x+9,y+10,p);
        if(n(2))mushroom(x-5,y+13,p);
      }else if(n(2)){
        for(let i=0;i<7;i++)flower(x+rand(17),y+7+rand(6),p);
      }
      grass(x+rand(8),y+11,1.5);
    }
    for(let k=0;k<400;k++){
      const x=n(S),y=n(S),dir=n(2)?1:-1;
      const c=[0x797244,0x496f49,0x376c5a,0x77604c][n(4)];
      for(let j=0;j<3;j++){
        const a=x+rand(12),b=y+rand(8);
        tint(a,b+1,0x02192b,.53); tint(a+dir,b+1,0x02192b,.53);
        tint(a,b,c,.7); tint(a+dir,b,c,.9); tint(a+dir,b-1,c,.67);
        tint(a+2*dir,b-1,c,.86);
      }
    }
    pollen=Array.from({length:110},()=>[n(PERIOD),n(PERIOD),rnd()*6.28]);
    g.putImageData(image,0,0);
    return tile;
  }
  const wrap=x=>(x%PERIOD+PERIOD)%PERIOD;
  if(window.requestIdleCallback)window.requestIdleCallback(()=>{
    if(!floor)floor=grow();
  });
  window.drawForest=function(ctx,camX,camY,width,height,time=0) {
    if(!floor)floor=grow();
    const x0=-wrap(Math.round(camX-width/2)), y0=-wrap(Math.round(camY-height/2));
    ctx.save();ctx.imageSmoothingEnabled=false;
    for(let i=x0;i<width;i+=PERIOD)for(let j=y0;j<height;j+=PERIOD){
      const left=Math.max(0,Math.floor(-i/SCALE)), top=Math.max(0,Math.floor(-j/SCALE));
      const w=Math.min(S,Math.ceil((width-i)/SCALE))-left, h=Math.min(S,Math.ceil((height-j)/SCALE))-top;
      ctx.drawImage(floor,left,top,w,h,i+left*SCALE,j+top*SCALE,w*SCALE,h*SCALE);
    }
    ctx.fillStyle='#d6e68a';
    for(let k=0;k<pollen.length;k++){
      const [a,b,p]=pollen[k];
      const fade=Math.cos(time*1.55+p*13);
      if(fade<.12)continue;
      const x=wrap(a+x0+10*Math.sin(time*.51+p)+2)-2;
      const y=wrap(b+y0+7*Math.sin(time*.69+p*6)+2)-2;
      for(let i=x;i<width;i+=PERIOD)for(let j=y;j<height;j+=PERIOD){
        ctx.globalAlpha=.55*fade;ctx.fillRect(i|0,j|0,2,2);
        ctx.globalAlpha=.08*fade;ctx.fillRect((i|0)-2,(j|0)-2,6,6);
      }
    }
    ctx.restore();
  };
})();
