/* Hand-pixelled forest companions. Integer scanlines keep their edges crisp
   at both map scale and portrait scale. */
(() => {
  const cache = new Map();
  window.spiritSprite = (i, evolved = false, frame = 0) => {
    // Legacy callers pass a boolean. Stage 2 is the third, fully awakened form.
    const finalForm = evolved === 2;
    const key = [i, finalForm ? 2 : +!!evolved, frame].join('-');
    if(cache.has(key)) return cache.get(key);
    const out = document.createElement('canvas');
    out.width = out.height = 64;
    const c = out.getContext('2d'), px = Array(4096).fill('');
    const step = frame === 1 ? 1 : 0, blink = frame === 2;
    const ink = '16132a', cocoa = '442033', auburn = '973235',
          ivory = 'ffefc5', light = 'fffceb', butter = 'ffe686', gold = 'ffb23b';
    function dot(col,x,y,w=1,h=1){
      for(let j=Math.max(0,y);j<Math.min(64,y+h);++j)
        for(let u=Math.max(0,x);u<Math.min(64,x+w);++u) px[u+j*64]=col;
    }
    function oval(col,x,y,rx,ry){
      for(let d=-ry;d<=ry;d++){
        const r = Math.floor((rx+.45)*Math.sqrt(1-(d/(ry+.45))**2));
        dot(col,x-r,y+d,2*r+1);
      }
    }
    // Filled polygon including a one-pixel closed edge.
    function p(col,...v){
      const crossings = [];
      for(let j=0,k=v.length-2;j<v.length;k=j,j+=2){
        const x=v[k],y=v[k+1],dx=v[j]-x,dy=v[j+1]-y;
        const steps=Math.max(Math.abs(dx),Math.abs(dy));
        for(let s=0;s<steps;s++) dot(col,Math.round(x+dx*s/steps),Math.round(y+dy*s/steps));
        for(let r=Math.min(y,y+dy);r<Math.max(y,y+dy);++r)
          (crossings[r] ||= []).push(Math.round(x+(r-y)*dx/dy));
      }
      crossings.forEach((a,y)=>{
        a.sort((a,b)=>a-b);
        for(let k=0;k<a.length;k+=2) dot(col,a[k],y,a[k+1]-a[k]+1);
      });
    }
    function eye(x,y,wide,shade,iris,shine){
      const w = wide?4:3;
      if(blink){
        p(ink,x-w-1,y+1,x-2,y-1,x+2,y-1,x+w+1,y+1,x+2,y+1,x,y,x-2,y+1);
        return;
      }
      oval(ink,x,y,w,5);
      dot(ink,x-w-1,y-4,3,2);
      oval(shade,x,y+1,w-1,3);
      dot(iris,x-w+2,y+3,2*w-3,1);
      dot(shine,x,y+4,2);
      oval('16142a',x,y-1,w-2,3);
      dot('ffffff',x-2,y-3,3,2); dot('ffffff',x-2,y-1,2);
      dot('fff6e1',x+w-2,y+1);
    }
    function glint(x,y,size,col=butter){
      dot(col,x,y-size,1,2*size+1);
      dot(col,x-size,y,2*size+1);
      dot(light,x,y);
    }
    function gem(x,y,hue,shade){
      p(ink,x,y-5,x+4,y,x,y+5,x-4,y);
      p(butter,x,y-4,x+3,y,x,y+4,x-3,y);
      p(shade,x,y-3,x+2,y,x,y+3,x-2,y);
      p(hue,x,y-3,x+1,y,x,y+1,x-2,y);
      dot(light,x-1,y-1,2);
    }
    function redPanda(){
      const rust=finalForm?'e64621':'cc3d2c', orange=finalForm?'ff8c18':'f56827', peach=finalForm?'ffcf46':'ff9842',
        blue='154661', teal='08878c', mint='36dbbc', caramel='eda061',
        brown='602635', coral='f67e53';
      const flame = (x,y) => {
        p(orange,x-4,y+2,x-7,y-2,x-6,y-9,x-4,y-6,x-1,y-12,x-1,y-16,x+4,y-12,x+5,y-8,x+8,y-11,x+8,y-5,x+6,y+1);
        p(gold,x-5,y-2,x-5,y-6,x-2,y-4,x+1,y-10,x+1,y-13,x+4,y-9,x+4,y-5,x+7,y-7,x+5,y-1,x+1,y+2);
        p(butter,x-4,y-1,x,y-6,x+1,y-8,x+2,y-3,x+5,y-4,x+4,y,x+1,y+2);
        p(light,x-2,y+1,x+1,y-4,x+3,y,x,y+3);
      };
      // Raised striped tail, its tip cupping a little lamp flame.
      if(finalForm){
        flame(54,56-step*2);
        p(rust,2,44,9,49,15,52,31,54,46,51,61,44,58,51,44,58,20,60,6,55);
        p(gold,3,46,13,53,40,56,59,47,56,51,42,57,20,59,8,54);
      }
      if(evolved){ flame(12,18); flame(9,29); glint(4,12,1); }
      else flame(10-step,29-step);
      p(cocoa,30,55,22,56,13,54,7,50,4,45,2,38,3,32,6,26,9,29,13,28,16,24,17,30,20,28,20,37,25,43,32,46);
      p(rust,30,53,22,54,14,52,9,48,5,42,3,37,4,31,7,28,11,30,16,26,16,32,18,30,20,38,26,44);
      p(orange,4,39,4,32,6,27,11,30,16,25,17,34,20,39,14,48,11,48,7,44);
      p(auburn,4,40,6,35,13,32,18,33,19,38,11,38,6,42,6,44);
      p(brown,12,51,14,46,18,42,21,40,25,44,19,49,18,54);
      p(peach,6,42,8,41,12,40,8,45,8,44);
      p(caramel,4,35,5,29,8,25,12,28,16,24,17,30,15,33,12,32,12,34,9,33,5,36);
      p(ivory,5,32,6,27,10,26,13,27,16,24,15,29,12,31,12,29,8,32,9,30);
      dot(butter,3,34,1,4);
      // Back legs and soft bib.
      oval(ink,35,50,15,9);
      oval(brown,34,49,14,9);
      oval(orange,37,48,12,9);
      oval(rust,32,52,7,4);
      oval(caramel,41,51,7,6); oval(ivory,42,50,6,5);
      function paw(x,y){
        oval(ink,x,y,5,3);oval(cocoa,x,y-1,5,2);
        dot('904340',x-3,y-2,4);dot('b25a41',x-3,y-1,1);
        dot('2d1830',x+1,y,1,2); dot('2d1830',x+3,y,1,2);
      }
      paw(43+step*3,57-step*3); paw(28-step*2,57);
      p(ink,47,45,51,45,51,51,49,54,46,54,44,51);
      oval(brown,48,49,2,4);dot(cocoa,46,51,4,2);
      p(cocoa,29,45,36,45,37,51,35,54,30,54,27,51);
      oval(brown,32,49,4,3);dot('9c4132',29,49,1,2);
      // Flowing turquoise scarf ends.
      if(finalForm){
        p(blue,29,44,20,46,11,45,3,40,4,49,9,54,16,55,12,59,22,56,28,51);
        p(teal,26,46,19,48,11,47,4,42,5,48,12,52,18,52,15,57,23,53);
        p(mint,25,47,17,49,8,47,5,44,8,49,17,51);
        dot(butter,8,51,4);dot(gold,12,52,6);
      }
      p(blue,31,41,22,40,15,37+step,10,38+step,14,41+step,12,44+step,19,43+step,24,46,30,47);
      p(mint,27,43,20,40,15,38+step,12,38+step,16,41+step,20,41+step);
      p(teal,29,44,23,42,16,41+step,14,43+step,20,42+step,24,45,28,46);
      p(blue,30,44,21,46,17,51,21,50,22,53,27,51,32,47);
      p(teal,30,44,22,47,19,50,23,49,23,51,27,49);
      dot(mint,21,47,3);
      p(ink,25,39,51,37,51,44,46,48,38,49,29,47,25,44);
      p(teal,26,39,50,38,50,44,45,47,37,48,29,46,26,43);
      p(mint,28,41,35,44,48,44,44,46,36,46,30,44);
      dot('bcffe0',31,44,4);
      if(evolved) gem(41,48,'fff570','ec631f');
      else {
        oval(cocoa,41,48,3,3);oval(gold,41,48,2,2);
        dot(butter,39,47,4,2);dot(light,40,47,2);dot(auburn,41,49,1,2);
      }
      // Ears, large ivory tufts and ear shadows.
      p(cocoa,19,25,15,19,14,12,16,7,21,6,29,9,34,15,32,22);
      p(caramel,19,23,15,16,15,11,17,7,22,7,29,11,32,17,28,21);
      p(ivory,17,19,15,13,17,8,21,7,26,9,30,13,25,15,21,21);
      p(brown,19,20,17,14,18,10,22,10,28,14,28,18,24,22);
      p(coral,21,20,19,15,20,12,23,13,28,18,24,19);
      p(ivory,23,23,19,19,22,19,21,16,26,19);
      p(cocoa,42,15,48,8,54,6,57,7,59,12,58,19,55,25,45,22);
      p(caramel,44,16,48,10,54,7,57,8,58,14,56,21,53,22);
      p(ivory,45,16,50,9,54,7,56,8,57,13,54,19);
      p(brown,47,15,53,10,55,10,56,16,54,21);
      p(coral,49,16,54,13,54,19);
      // Face silhouette.
      p(cocoa,16,28,21,26,23,20,29,15,36,12,47,13,54,18,57,24,58,27,61,30,59,31,61,35,57,35,57,38,50,42,42,44,32,43,24,41,18,37,19,35,14,34,18,31);
      p(rust,18,28,22,26,24,20,30,15,37,13,46,14,53,18,56,24,57,28,60,30,58,31,60,34,56,34,56,37,49,41,41,43,32,42,25,40,20,37,20,34,16,33,20,31);
      p(orange,20,28,22,24,27,18,32,15,39,13,46,14,52,18,55,23,56,29,53,32,45,34,35,30,29,32,23,31);
      p(peach,23,24,29,17,35,14,44,14,49,16,43,16,41,18,36,17,32,19,30,18,27,22);
      p(orange,30,17,28,11,35,13,40,9,40,12,46,11,44,15,36,18);
      p(peach,29,12,34,13,35,15,40,10,39,14,44,12,41,15,36,16);
      dot(butter,37,13,2); dot(butter,31,13,2);
      // Cream cheeks and rust eye masks.
      p(caramel,18,29,25,30,29,33,40,36,50,32,56,29,59,30,57,32,60,34,55,34,56,37,50,40,43,42,33,42,25,39,20,37,21,35,16,33,21,32);
      p(ivory,18,29,24,30,29,33,36,36,43,33,55,31,59,30,56,32,58,34,55,34,54,37,50,39,43,41,34,40,27,38,21,35,23,34,17,33,22,32);
      p(auburn,22,31,28,25,34,25,38,30,37,34,33,35,31,37,30,35,28,36,28,34,26,35);
      p(auburn,46,32,49,25,53,25,56,29,55,33,53,36,51,35,49,36);
      p(ivory,24,26,26,23,29,21,33,21,35,23,31,24,28,27,28,25);
      p(ivory,47,22,50,21,53,22,55,26,51,24,48,24);
      dot(light,28,22,4); dot(light,49,22,2);
      eye(32,30,true,'8f3020','ff762d',gold);
      eye(51,30,false,'8f3020','ff762d',gold);
      dot('ff9679',23,34,4,2);dot('ff9679',54,34,3,2);
      dot(coral,24,34);dot(coral,26,34);dot(coral,55,34);
      oval(light,42,36,6,4);
      p(cocoa,39,33,44,33,44,34,42,35,41,35);
      dot('ac5250',40,33,2);
      dot(cocoa,41,36,2);dot(cocoa,39,37,2);dot(cocoa,43,37,2);
      if(evolved){
        p('ae4921',30,14,29,7,36,10,40,3,45,10,51,7,49,15,41,18);
        p(gold,31,14,30,8,37,11,40,4,44,11,50,8,48,14,40,17);
        p(butter,31,11,37,13,40,6,44,13,49,10,47,14,40,16,33,14);
        gem(40,13,mint,teal);
        glint(25,6,1); glint(59,38,2);
        if(finalForm){
          // An ember coronet with gilt flares and a moving ribbon of fire.
          for(const d of [-1,1]){
            const flare=(col,...coords)=>p(col,...coords.map((v,k)=>k%2?v:40+d*v));
            flare('bb4922',5,16,10,8,16,3,16,10,12,14,16,13,12,17,6,19);
            flare(gold,5,15,11,9,15,5,14,10,10,15,14,14,11,16,6,18);
            flare(butter,6,16,11,10,15,5,12,11,8,16);
            flare(light,7,15,13,9,9,14);
          }
          gem(40,13,'a9fffe','109ea2');
          p(butter,38,20,41,18,43,20,41,25);dot(light,40,20,2);
          p(rust,3,53,13,56,31,57,48,55,55,52,61,44,60,52,54,57,46,59,26,61,11,58);
          p(gold,4,54,12,56,24,58,41,57,54,53,60,47,58,53,47,58,28,60,13,58);
          p(light,12,57,26,58,40,57,55,53,47,57,29,59);
          glint(49,56,2);glint(19,58,2);glint(5,37-step*2,2);
        }
      } else {
        p(butter,38,21,41,18,43,20,41,24);
        dot(light,40,20,2);
      }
    }
    function owl(){
      const deep='222956', navy='214078', blue=finalForm?'5543c0':'1a70b2', mid=finalForm?'6674ec':'209ecb',
        aqua=finalForm?'5aceff':'40e3e1', foam='adfff4', ice='e8fffa', periwinkle='9bcaf0';
      if(finalForm){
        // Layered crescent pinions and two droplet-shaped tail feathers.
        for(const d of [-1,1]){
          const feather=(col,...coords)=>p(col,...coords.map((v,k)=>k%2?v:32+d*v));
          feather(navy,8,46,21,43,29,56,22,55,26,60,14,58,8,54);
          feather(mid,8,47,21,45,27,55,19,53,24,59,14,57,7,53);
          feather(foam,11,50,18,52,22,57,16,55);
          feather(blue,14,38,21,23,30,11+step*2,30,27,26,31,30,29,30,36,23,44);
          feather(aqua,14,38,22,24,29,14+step*2,29,26,23,33,29,30,28,36,23,40);
          feather(ice,17,37,27,23,29,15+step*2,28,25,24,31);
          feather(butter,17,38,26,33,29,30,27,35);
        }
      }
      // Tail fan and talons.
      p(deep,26,42,17,46,9,53,19,52,15,57,27,54,28,50);
      p(mid,24,44,17,47,12,51,20,50,17,54,25,52);
      p(aqua,23,45,18,47,14,50,20,48);
      for(const x of [27-step*2,43+step*2]){
        const y=x>30?58-3*step:58;
        oval(cocoa,x,y,5,2);oval(gold,x,y,4,1);
        dot(butter,x-2,y-1,2);dot(butter,x+1,y-1,2);
        dot(auburn,x,y,1,2);dot(auburn,x+3,y,1,2);
      }
      oval(deep,34,43,19,15);
      oval(blue,34,42,18,15);
      oval(periwinkle,36,45,15,12);
      oval(ice,36,44,13,11);
      p(foam,26,42,43,41,42,46,37,49,33,47,30,48);
      for(const [x,y] of [[33,49],[41,49],[37,52]]){
        p('77ccd9',x-2,y-1,x,y,x+2,y-1,x,y+1);
      }
      function wing(x,d){
        const y=35-step*6;
        function fin(color,...coords){
          p(color,...coords.map((v,k)=>k%2===0?x+d*v:y+v));
        }
        fin(deep,0,1,8,4,15,-3,15,5,13,9,16,8,14,14,9,17,11,18,7,20,0,18,-2,14);
        fin(blue,0,3,8,5,14,0,14,5,10,11,14,10,13,13,7,17,9,18,4,19,0,16,-1,14);
        fin(mid,1,5,8,6,14,0,12,6,8,10,3,11,10,10,13,11,7,15,3,15,0,13);
        fin(aqua,3,5,8,5,14,0,12,5,8,8,3,9);
        fin(foam,8,6,14,0,13,3,10,6);
        fin(aqua,5,12,14,10,10,13,4,14);
        fin(foam,7,12,13,10,12,11);
        fin(periwinkle,1,16,5,16,9,18,5,18);
        if(finalForm){
          fin(gold,0,11,7,9,13,3,11,8,7,11,2,12);
          fin(butter,1,11,8,9,13,4,9,9);
          gem(x+3*d,y+12,foam,mid);
        }
      }
      wing(46,1);wing(19,-1);
      // Mantle, scalloped white down and a pearl clasp.
      p(navy,20,34,49,34,45,44,39,48,32,47,24,45,27,44,21,43);
      p(mid,22,36,48,35,44,43,38,46,30,45,27,43,30,43);
      p(aqua,26,39,46,38,43,42,37,44,31,43);
      oval(cocoa,37,45,4,4);oval(gold,37,45,3,3);
      oval('9787cb',37,45,2,2);oval('f8d4ff',37,44,2,1);
      dot(ice,36,43,2,2);
      // Rounded head.
      oval(deep,34,26,22,16);
      oval(mid,34,26,21,15);
      p(blue,14,22,15,31,26,40,41,40,53,34,54,25,42,26);
      p(aqua,16,20,21,15,28,12,38,11,46,14,50,18,41,16,38,17,33,15,29,17,27,16,24,18);
      p(foam,22,15,29,12,37,12,42,14,34,13,31,14);
      // Heart-shaped facial disk.
      oval(periwinkle,28,30,13,11); oval(periwinkle,45,30,10,10);
      oval(ice,28,29,12,10);oval(ice,45,29,9,9);
      p(ice,24,34,48,32,50,36,42,40,36,42,29,39);
      p(foam,33,22,36,26,39,22,38,28,36,30);
      oval(navy,28,30,9,8); oval(navy,46,30,7,7);
      oval(blue,28,30,8,7); oval(blue,46,30,6,6);
      oval(aqua,28,31,7,6); oval(aqua,46,31,5,5);
      eye(29,30,true,'2665aa','1cb7dd','b2ffff');
      eye(46,30,true,'2665aa','1cb7dd','b2ffff');
      // Twin wave crests.
      function wave(x,d){
        function tuft(color,...coords){
          p(color,...coords.map((v,k)=>k%2===0?x+d*v:v));
        }
        tuft(deep,0,24,3,18,11,13,20,11,25,6,25,12,23,16,26,15,23,22,18,25,19,28,14,27,10,23,6,23,1,27);
        tuft(blue,1,24,5,18,12,14,20,12,24,9,23,14,20,18,25,16,22,21,16,24,18,26,14,25,10,22,5,22,1,26);
        tuft(aqua,2,23,6,17,14,14,19,13,24,9,21,15,15,18,9,19);
        tuft(foam,2,23,8,17,16,15,22,12,19,15,13,17,8,18);
        tuft(ice,2,24,7,20,15,19,22,18,17,22,10,21,6,21);
        tuft(foam,12,21,22,18,19,21,16,22);
      }
      wave(36,-1); wave(36,1);
      p(cocoa,34,33,37,31,40,33,37,37);
      p(gold,35,33,37,32,39,33,37,36);
      dot(butter,36,33,3);
      dot('fc9ea6',20,35,4,2);dot('fc9ea6',50,35,3,2);
      p(navy,32,17,36,13,40,17,36,24);
      p(aqua,33,17,36,14,39,17,36,22);
      dot(ice,35,16,2,3);
      if(evolved){
        p(navy,20,12,16,3,29,10,36,2,43,10,54,4,50,14,37,18);
        p(gold,21,12,18,5,30,11,36,3,43,11,52,6,49,13,36,17);
        p(butter,19,7,29,12,36,5,43,12,51,7,47,13,36,15,26,13);
        gem(36,13,foam,blue);
        glint(9,28,2);glint(56,7,1,foam);
        glint(14,57,2,aqua);
        if(finalForm){
          // A breaking pearl wave frames the crown.
          p(gold,12,10,17,11,26,6,36,2,46,4,54,8,59,8,55,11,47,8,36,5,24,9,17,13);
          p(ice,13,10,18,10,27,5,36,1,46,3,54,7,58,8,54,9,45,5,36,3,26,7,18,11);
          gem(36,12,ice,mid);
          glint(20,9,2);glint(51,7,2);
          p(gold,23,41,31,44,37,50,45,44,50,42,47,46,38,53,29,47);
          p(butter,28,44,36,49,44,45,38,51);
          gem(37,46,'ccffff',blue);
        }
      }else{
        p(blue,25,13,27,9,33,6,39,7,42,10,37,9,35,12,31,12);
        p(aqua,27,11,29,8,34,6,38,7,33,9,31,11);
        dot(ice,32,7,4);
      }
    }

    function deer(){
      const shade='194255', moss='18796d', green='28b587',
        fern=finalForm?'a4e882':'74db8d', mint=finalForm?'d6fb95':'adf5a1', pale='e7ffbc',
        rose='cf486b', pink='ff97ab', soft='ffd7c7', amber='c96731';
      const flower=(x,y)=>{
        oval(rose,x,y,4,3);oval(rose,x,y,3,4);
        for(const [dx,dy] of [[-3,-1],[0,-3],[3,-1],[-2,2],[2,2]]){
          oval(pink,x+dx,y+dy,1,1);dot(soft,x+dx,y+dy-1,2);
        }
        oval(gold,x,y,1,1);dot(butter,x-1,y-1,2);
      };
      // Billowing leaf tail and spotted haunch.
      p(shade,16,50,9,47,4,42,2,35-step*3,8,37-step*3,6,32-step*2,13,35,18,42);
      p(green,14,48,9,46,5,41,3,36-step*3,9,38-step*3,7,33-step*2,12,35,17,42);
      p(mint,13,47,7,43,4,37-step*3,11,42,9,36-step,15,41);
      p(ivory,11,47,5,43,3,37-step*3,9,44);
      function foot(x,y,back){
        p(shade,x-3,49,x+4,49,x+3,y-3,x+4,y,x-2,y,x-4,y-1);
        p(back?moss:fern,x-2,49,x+3,49,x+2,y-3,x-2,y-3);
        dot(back?green:mint,x-1,y-5,4,2);
        dot(back?amber:gold,x-2,y-2,5);
        dot(back?cocoa:auburn,x-2,y-1,6);
      }
      foot(25+step*3,58,true);foot(42+step*2,58-step*3,true);
      oval(shade,27,46,16,10);
      oval(green,27,46,15,9);
      oval(fern,25,45,13,7);
      oval(mint,24,44,10,6);
      oval('ecbd77',30,52,8,3);
      oval(ivory,30,51,8,3);
      foot(16-step*2,60-step*2,false);foot(36-step,60,false);
      oval(green,18,48,6,6);
      oval(fern,19,47,6,6);
      p(mint,13,46,15,42,20,40,24,41,20,42,17,45);
      dot(light,16,43,3,2);dot(ivory,20,47,3,2);dot(light,22,43,2,2);
      // Collar of leaves.
      p(moss,23,39,47,40,45,48,42,47,39,54,35,51,31,53,31,49,25,50,27,45,22,45);
      p(green,24,39,47,41,44,47,42,44,39,52,35,49,32,51,32,46,27,49,28,44,24,44);
      p(fern,25,39,45,40,44,45,41,44,39,50,37,45,33,49,34,44,28,47,30,43);
      p(mint,28,41,44,42,38,46,38,44,33,46);
      if(evolved)gem(39,47,pink,rose);
      else{oval(amber,39,46,2,2); oval(gold,39,45,2,1);dot(butter,38,45,2);}
      // Long ears with rose-coloured folds.
      p(shade,22,30,13,29,8,25,6,17,15,17,22,20,26,25);
      p(green,22,29,14,28,9,24,7,18,15,18,21,21,25,25);
      p(mint,7,18,14,18,20,21,21,24,15,21,10,21);
      p(ivory,9,20,15,20,22,25,20,28,13,26);
      p(pink,11,21,15,22,21,25,19,27,15,26);
      p(shade,47,23,54,17,62,15,60,24,56,28,49,30);
      p(fern,49,23,54,18,61,16,59,23,55,27,49,29);
      p(ivory,50,25,55,20,60,18,57,24,53,27);
      p(pink,51,25,58,20,56,24,53,26);
      // Ornate golden boughs with buds.
      function antler(x,d){
        function a(col,...coords){
          p(col,...coords.map((v,k)=>k%2===0?x+d*v:v));
        }
        a(auburn,-2,20,0,14,2,11,1,6,3,5,5,9,8,8,10,4,12,4,12,9,7,13,4,15,4,20);
        a(amber,-1,19,1,14,3,11,2,6,4,9,6,10,9,8,11,4,11,9,6,13,3,15,3,19);
        a(gold,0,18,1,14,3,11,2,6,4,10,7,10,11,5,10,9,5,12,2,15,2,18);
        a(butter,1,15,3,11,6,11,4,12);a(butter,8,9,11,5,10,8);
        if(evolved){
          a(amber,2,12,-2,7,-2,3,1,5,3,10);
          a(gold,2,11,-1,6,-1,4,1,6);
          a(moss,7,10,10,6,17,5,15,10,11,12);
          a(fern,8,10,11,7,16,6,14,10,11,11);
          a(mint,10,9,16,6,13,9);
        }
        a(moss,4,14,10,12,15,13,12,16,7,16);
        a(fern,5,14,10,13,14,13,11,15,8,15);
        a(pale,7,14,12,13,10,14);
      }
      antler(29,-1);antler(44,1);
      // Cheek fur, face markings, forehead sprout.
      oval(shade,36,30,18,14);
      oval(green,36,30,17,13);
      oval(fern,37,29,16,12);
      p(mint,21,29,23,23,29,19,37,17,47,19,51,24,44,21,43,25,39,23,35,27,33,23,29,26,27,24);
      p(pale,22,26,26,21,32,19,40,18,44,20,38,20,34,22,30,21,27,23);
      p('efbc85',19,31,25,33,34,33,41,35,52,31,53,38,48,42,41,44,31,43,24,41,21,38,17,37,20,35,16,33);
      p(ivory,18,32,23,34,26,30,34,33,41,35,50,30,53,36,48,41,40,43,33,42,25,40,22,37,18,37,22,35);
      p(mint,23,27,28,26,31,28,29,32,24,34,22,33);
      dot(light,25,26,3,2);dot(light,24,29,2);dot(light,49,26,2,2);
      eye(32,32,true,moss,fern,butter);
      eye(48,32,false,moss,fern,butter);
      dot(pink,23,36,5,2);dot(pink,50,36,3,2);
      oval(light,41,38,5,3);
      p(cocoa,39,35,43,35,42,37,40,37);
      dot(amber,40,35,2);
      dot(cocoa,41,38);dot(cocoa,39,39,2);dot(cocoa,42,39,2);
      p(pale,37,27,40,23,43,27,40,31);
      p(gold,39,27,40,25,41,27,40,29);
      p(moss,37,19,31,17,28,11,34,12,36,15,39,10,45,9,43,15);
      p(fern,37,18,32,16,30,12,34,13,36,16,40,11,44,10,42,14);
      dot(pale,40,12,3);dot(mint,32,13,2);
      flower(23,21);
      if(evolved){flower(51,21);flower(35,14); glint(12,32,2); glint(57,44,1);}
      if(finalForm){
        // Boughs in full blossom and a cape of drifting petals.
        for(const [x,y] of [[14,10],[23,6],[48,6],[56,11]]) flower(x,y);
        p(rose,23,21,30,17,36,15,46,15,51,21,42,19,35,20);
        p(pink,25,20,34,15,41,15,49,18,38,18,31,20);
        flower(34,12);gem(39,18,soft,rose);
        p(rose,34,45,26,41,18,39,9,40,3,36-step*3,5,44,11,49,8,53,19,52,16,56,24,54,30,50);
        p(pink,32,45,23,41,14,42,5,39-step*3,7,44,14,47,10,52,22,49,18,55,26,51);
        p(soft,27,44,16,42,6,40-step*3,12,45,20,45,13,50);
        p(butter,28,43,21,46,16,46,21,47,28,45);
        flower(28,44);flower(21,42);
        glint(16,49,2);
        for(const [x,y] of [[6,11+step*2],[58,33-step*2],[52,54+step*2],[4,55-step*2]]){
          p(rose,x-2,y+2,x-1,y-1,x+2,y-2,x+1,y+1);
          p(pink,x-2,y+1,x,y-1,x+2,y-2,x,y+1);
          dot(soft,x,y-1,2);
        }
      }
    }

    [redPanda, owl, deer][i]();
    const rim = ['ffeaa9','b1fff7','fff9b2'][i];
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
      let j = x+64*y, col = px[j];
      if(!col && (px[j+1]||px[j-1]||px[j-64]||px[j+64])){
        col=ink;
        if(!px[j-64] && y<42 && (px[j+64]||px[j+1] && px[j+65])) col=rim;
      }
      if(col){ c.fillStyle = '#'+col; c.fillRect(x,y,1,1); }
    }
    cache.set(key,out);
    return out;
  };
})();

