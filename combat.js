// Fixed-step simulation. Positions are in world space; rendering and input live outside this module.
(() => {
  'use strict';
  const TAU=Math.PI*2, len=Math.hypot, chance=Math.random;
  const colors=['#ff973c','#55e4ff','#a7fb5b'];
  const powerNames=['引星','晨露','疾行','月盾','伏擊','餘燼'];
  const nextXP=[0,16,23,31,46,63,87,109,124,144,164,185];
  const damage=[21,20,13], pace=[.42,.39,.41];
  const cardData=[
    ['熾星之力','攻擊傷害提高 25%','flame',5],
    ['疾風連射','每秒攻擊次數提高 22%','bow',4],
    ['雙生星芒','每次攻擊多射出一發','gem',2],
    ['雷鳴','每 3 秒落雷，攻擊 3 個敵人','bolt',3],
    ['凝霜','每 4 秒冰震，緩速附近敵人','ice',3],
    ['鐵壁','每次受到的傷害減少 2 點','shield',3],
    ['生命之種','生命上限增加 25，並回復 40 點','heart',4],
    ['風行','移動速度提高 12%','wind',3],
    ['引星石','拾取範圍增加 65，吸回地上星光','magnet',3],
    ['新芽','每 5 秒回復 4 點生命','leaf',4]
  ];
  function card(id,level) {
    let [name,desc,icon]=cardData[id];
    if(id===3)desc='每 3 秒落雷，攻擊 '+(2+level)+' 個敵人';
    if(id===4&&level>1)desc='冰震範圍擴大，傷害再提高';
    if(id===9)desc='每 5 秒回復 '+(4*level)+' 點生命';
    return {id,name,desc,icon,level};
  }

  window.newRun=(hero=0,boosts=[0,0,0],move=hero*3,item=-1,passives=[])=>{
    const [strength=0,vitality=0,magnet=0]=boosts;
    const maxhp=100+vitality*12+(item===0?20:0);
    // Weapon selection is independent from a companion's appearance.
    const family=Math.floor(move/3);
    const moveDamage=damage[family]*[1,.82,1.2,1,1,1,1,.82,1.3][move];
    const moveRate=(move===1?1.3:move===2?.8:1)*(item===6?1.15:1);
    const moveCount=(family===2?(move===7?4:move===8?2:3):1)+(item===10?1:0);
    const p={x:0,y:0,hp:maxhp,maxhp,lv:1,xp:0,need:nextXP[1],evo:false,tier:0,face:1,ifr:0,dashCd:0,dashing:0,moving:false,slow:0};
    const g={state:'play',time:0,kills:0,p,choices:[],taken:[],foes:[],bullets:[],zones:[],drops:[],effects:[],boss:null,variant:0,onEvent:()=>{},
      hero,move,item,path:-1,dashes:0,elites:0,maxNoHit:0,revived:false,fields:[],hard:false,
      rescue:null,rescued:false,helper:null,
      attackType:[1,5,4][family],onSpawn:null,
      multiplier:(a,e)=>window.Types?.mult(a,e.types,e.kind===4)??1};
    const upgrades=cardData.map(()=>0);
    // Never mutate the saved loadout. Each activated passive can fire once per run.
    const ready=new Set(powerNames.map((_,i)=>i).filter(i=>passives[i]).slice(0,2));
    function activate(i){
      if(!ready.delete(i))return false;
      g.onEvent('passive',powerNames[i]);
      return true;
    }
    let mx=1,my=0,shot=0,storm=0,frost=0,regen=0,spawnIn=.38,stage=0,pattern=0;
    let lastHurt=0,itemHealAt=5,leafVolleys=0,nextStrike=0,strikes=0;
    const power=()=> (1+strength*.08)*(1+upgrades[0]*.25)*(1+.34*p.tier)*(item===1?1.1:1)*(g.path===1?1.4:1);
    function fx(type,x,y,r,color,duration,text='',vx=0,vy=0) {
      if(g.effects.length>165) g.effects.shift();
      g.effects.push({type,x,y,r,color,t:duration,duration,text,vx,vy,span:r});
    }
    const ring=(x,y,r,c,d=.25)=>fx('ring',x,y,r,c,d);
    function sparks(x,y,c,n=5){
      for(let i=0;i<n;i++){
        const a=chance()*TAU,s=chance()*120+30;
        fx('spark',x,y,1.5+chance()*2,c,.16+chance()*.23,'',Math.cos(a)*s,Math.sin(a)*s);
      }
    }
    function updateEffects(dt) {
      for(let i=g.effects.length-1;i>=0;i--){
        const a=g.effects[i]; a.t-=dt;
        if(a.t<=0){g.effects.splice(i,1);continue}
        a.x+=a.vx*dt;a.y+=a.vy*dt;
        if(a.type==='ring') a.r=a.span*(1-.82*Math.pow(a.t/a.duration,2));
      }
    }
    function heal(value){
      const gain=Math.min(value,p.maxhp-p.hp);
      if(gain<1) return;
      p.hp+=gain;
      fx('text',p.x,p.y-20,15,'#a1ff8c',.78,'+'+gain,0,-45);
    }
    function vacuum(){ for(const d of g.drops)d.fly=true }
    function levelUp(){
      p.xp-=p.need; p.lv++; p.need=nextXP[p.lv]||205;
      if(p.lv===2&&activate(0))vacuum();
      if(item===7)heal(10);
      if(p.lv===5||p.lv===9){
        p.evo=true;p.tier++;heal(30);p.ifr=Math.max(p.ifr,p.lv===5&&activate(3)?4:1.1);
        vacuum();sparks(p.x,p.y,colors[hero],22);ring(p.x,p.y,155,colors[hero],.65);
        g.onEvent('evolve');
      }
      const pool=[];
      upgrades.forEach((v,i)=>{if(v<cardData[i][3])pool.push(i)});
      if(pool.length<4){heal(30); return}
      g.choices=[];
      // Leave at least one offensive option whenever one is available.
      for(let j=0;j<4;j++){
        const n=j===0 ? pool.filter(id=>id<=4).length||pool.length : pool.length;
        const id=pool.splice(Math.floor(chance()*n),1)[0];
        g.choices.push(card(id,upgrades[id]+1));
      }
      g.state='level';g.onEvent('level');
    }
    g.choosePath=i=>{
      if(p.lv!==5||g.path!==-1||(i!==0&&i!==1))return false;
      g.path=i;
      ring(p.x,p.y,105,colors[family],.52);
      return true;
    };
    g.pick=id=>{
      if(g.state!=='level'||!g.choices.some(c=>c.id===id))return false;
      if(p.lv===5&&g.path===-1)g.choosePath(0);
      upgrades[id]++;
      if(id===6){p.maxhp+=25;heal(40)}
      if(id===8)vacuum();
      const current=g.taken.find(c=>c.id===id);
      if(current)current.level++;else g.taken.push(card(id,1));
      g.choices=[];g.state='play'; p.ifr=Math.max(p.ifr,.5);return true;
    };
    g.reward=()=>Math.floor(g.kills/5)+(p.evo?10:0)+(g.state==='win'?25:0);
    g.dash=()=>{
      if(g.state!=='play'||p.dashCd>0)return false;
      p.dashing=.21;p.ifr=Math.max(.36,p.ifr);p.dashCd=item===4?2:3;p.slow=0;g.dashes++;
      if(g.dashes===1&&activate(2))p.dashCd=0;
      ring(p.x,p.y,46,colors[hero]);g.onEvent('dash');return true;
    };
    let labelAt=0,blockedAt=0;
    function effectiveness(attackType,defender){
      const mult=g.multiplier?.(attackType,defender)??1;
      if(defender.kind===4&&mult===.25){
        if(attackType===g.attackType&&g.time>=blockedAt){
          blockedAt=g.time+4;g.onEvent('blocked',window.Types.label(mult,true));
        }
      }else if(mult!==1&&g.time>=labelAt&&(defender!==p||mult===0)){
        const label=window.Types?.label(mult);
        if(label){
          labelAt=g.time+.82;
          fx('text',defender.x,defender.y-(defender.r||30)-14,14,
            mult>1?'#fff18d':'#c3e0ff',.72,label,0,-34);
        }
      }
      return mult;
    }
    function hurt(dmg,slow=0,attackType=0){
      if(p.ifr>0||g.state!=='play')return;
      const mult=effectiveness(attackType,p);
      if(!mult)return;
      const raw=Math.min(attackType===13&&dmg>=20?100:(g.hard?8:7),Math.round(dmg*mult));
      const amount=Math.max(1,Math.round(raw*(g.rescue?.inside ? .8 : 1))-upgrades[5]*2-(item===5?2:0));
      lastHurt=g.time;
      p.hp=Math.max(0,p.hp-amount);p.ifr=.75;p.slow=slow;
      fx('text',p.x,p.y-32,17,'#ff868b',.75,'−'+amount,0,-45);sparks(p.x,p.y,'#ff8e96',7);
      g.onEvent('hurt');
      if(p.hp>0&&p.hp<p.maxhp*.3&&activate(5))heal(20);
      if(p.hp===0&&item===8&&!g.revived){
        g.revived=true;p.ifr=2;p.slow=0;heal(Math.ceil(p.maxhp/2));
        ring(p.x,p.y,130,'#ffd768',.67);sparks(p.x,p.y,'#fff2a7',22);
        fx('text',p.x,p.y-46,17,'#fff2a7',1.4,'復活',0,-30);
        g.onEvent('revive');
      }
      if(p.hp<=0){g.state='dead';g.onEvent('dead')}
    }
    function hit(e,amount,color,slow=0,attackType=g.attackType){
      if(e.hp<=0||g.state!=='play')return;
      const mult=effectiveness(attackType,e);
      if(!mult)return;
      let dealt=Math.max(1,Math.round(amount*mult));
      if(e.kind===4){
        // Sum all damage sources for this boss in a one-second bucket. Only
        // charge the difference, so order and number of projectiles don't matter.
        const beat=Math.floor(g.time-e.spawnedAt+1e-7);
        if(e.beat!==beat){e.beat=beat;e.raw=0;e.done=0}
        e.raw+=dealt;
        const K=e.maxhp*.045;
        const now=Math.round(K*e.raw/(K+e.raw));
        dealt=now-e.done;e.done=now;
        e.shieldFlash=.16;
        if(!dealt)return;
      }
      e.hp=Math.max(0,e.hp-dealt);e.flash=.085;
      if(slow>0)e.slow=Math.max(e.slow,slow);
      fx('text',e.x+chance()*10-5,e.y-e.r,13,color,.44,String(dealt),0,-40);
      g.onEvent('hit');
      if(e.hp>0)return;
      g.kills++;sparks(e.x,e.y,color,e.kind===4?25:e.elite?15:5);
      if(e.kind===4){g.state='win';g.onEvent('win');return}
      g.drops.push({x:e.x,y:e.y,value:e.elite?9:e.kind>=2?2:1,heal:false});
      if(e.elite||chance()<(g.hard?.008:.013))g.drops.push({x:e.x+12,y:e.y-8,value:15,heal:true});
      if(e.elite){g.elites++;vacuum();g.onEvent('eliteDown',e)}
    }
    function spawn(kind,angle,radius,elite=false){
      const factor=1+(Math.min(g.time,90)*.033+Math.max(0,Math.min(g.time,90)-36)*.037)*0.54;
      const r=elite?24:[13,11,14,17,41][kind];
      const hp=kind===4?(g.hard?21000:12400):Math.ceil((elite?155:[13,10,23,33][kind])*factor*(g.hard?1.22:1));
      const x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius;
      const e={x,y,kind,r,hp,maxhp:hp,flash:0,slow:0,elite,face:x>p.x?-1:1,spawnedAt:g.time,shieldFlash:0,
        speed:[60,119,69,80,83][kind]+chance()*13+Math.min(g.time,90)*.46,
        phase:chance()*TAU,attack:.72+chance()*.65,zone:1.5,charge:0,windup:0,vx:0,vy:0};
      g.onSpawn?.(e);g.foes.push(e);return e;
    }
    for(let i=0;i<8;i++)spawn(0,(i+.5)*TAU/8,149+15*i);
    let announced=-1;
    function wave(dt){
      if(stage<3&&announced!==stage&&g.time+1e-7>=(stage+1)*40-10){
        announced=stage;g.onEvent('warning',(stage+1)*40);
      }
      if(stage<3&&g.time+1e-7>=(stage+1)*40){
        stage++;
        if(stage===3){
          g.boss=spawn(4,-Math.PI/2,190);
          if(activate(4))g.boss.hp-=Math.round(g.boss.maxhp*.05);
          ring(g.boss.x,g.boss.y,90,'#ff75ac',.85);g.onEvent('boss',g.boss);
        } else {
          const elite=spawn(stage===1?3:2,Math.atan2(my,mx)+.54,218,true);
          ring(elite.x,elite.y,58,'#ffc854',.6);
          g.onEvent('elite',elite);
        }
      }
      spawnIn-=dt;
      if(spawnIn>0)return;
      spawnIn=(.8+chance()*.38)/((g.boss?1.8:1.65+.056*g.time)*(g.hard?1.14:1));
      if(g.foes.length>=78)return;
      let a=chance()*TAU;
      if(p.moving&&chance()<.46)a=Math.atan2(my,mx)+chance()*2.3-1.15;
      const roll=chance();
      let kind=g.time>34&&roll<.16?3:g.time>22&&roll>.85?2:g.time>10&&roll>.55?1:0;
      spawn(kind,a,234+chance()*88);
    }
    function target(x,y,range,excluded){
      let found=null,dist=range*range;
      for(const e of g.foes){
        if(e.hp<=0||excluded?.has(e))continue;
        const v=(x-e.x)**2+(y-e.y)**2;
        if(v<dist){dist=v;found=e}
      }
      return found;
    }
    let offered=false,assistAt=0;
    function rescue(dt){
      if(!offered&&g.time+1e-7>=55&&g.time<67){
        // Choose a nearby visible spot that avoids active red circles.
        const r=44;
        let best=null,bestScore=-Infinity;
        for(let i=0;i<24;i++){
          const angle=Math.atan2(my,mx)+TAU*i/12;
          const distance=i<12?90:124;
          const x=p.x+distance*Math.cos(angle),y=p.y+distance*Math.sin(angle);
          if(g.zones.some(z=>len(z.x-x,z.y-y)<z.r+r+5))continue;
          const crowd=g.foes.filter(e=>e.hp>0&&len(e.x-x,e.y-y)<r+e.r+12).length;
          const score=-crowd+Math.cos(angle)*mx*.4+Math.sin(angle)*my*.4-(i<12?0:8);
          if(score>bestScore){bestScore=score;best={x,y,r,progress:0,inside:false,until:70,code:'M1-A'}}
        }
        if(best){
          offered=true;g.rescue=best;
          g.onEvent('rescue',best);
        }
      }
      const q=g.rescue;
      if(!q)return;
      q.inside=len(p.x-q.x,p.y-q.y)<=q.r;
      q.progress=q.inside?Math.min(1,q.progress+dt/3):0;
      if(q.progress>=1-1e-7){
        g.rescued=true;g.rescue=null;
        g.helper={x:q.x,y:q.y,face:p.face,code:q.code};
        ring(q.x,q.y,65,'#8df3c8',.6);
        g.onEvent('rescued',g.helper);
      }else if(g.time+1e-7>=q.until){
        g.rescue=null;g.onEvent('missedRescue');
      }
    }
    function assist(dt){
      const h=g.helper;
      h.face=p.face;
      h.x+=(p.x-34*p.face-h.x)*Math.min(1,dt*8);
      h.y+=(p.y+23-h.y)*Math.min(1,dt*8);
      if(g.time<assistAt)return;
      const e=target(h.x,h.y,195);
      if(!e)return;
      assistAt=g.time+1.4;
      const color='#97ffd3';
      for(let j=0;j<9;j++){
        fx('spark',h.x+(e.x-h.x)*j/9,h.y+(e.y-h.y)*j/9,2.5,color,.18);
      }
      // A single weak tap with no projectile, splash, upgrades or chain.
      hit(e,7,color,0,g.attackType);
    }
    function projectile(x,y,a,s,r,color,enemy,dmg,slow=0,attackType=g.attackType){
      const b={x,y,r,vx:Math.cos(a)*s,vy:Math.sin(a)*s,color,enemy,dmg,slow,attackType,life:enemy?4:1.05,
        pierced:enemy?null:new Set(),left:family===1?3+p.tier+(move===4?2:0)+(p.tier===2&&g.path===0?2:0):1};
      g.bullets.push(b);return b;
    }
    function attack(dt){
      shot-=dt;storm-=dt;frost-=dt;regen-=dt;
      if(item===11&&g.time+1e-7>=itemHealAt){itemHealAt+=5;heal(5)}
      if(upgrades[9]&&regen<=0){heal(upgrades[9]*4);regen=5}
      if(upgrades[4]&&frost<=0){
        const r=121+upgrades[4]*28;ring(p.x,p.y,r,'#8ef4ff',.45);
        for(const e of g.foes)if(len(p.x-e.x,p.y-e.y)<r+e.r)hit(e,16*upgrades[4]*power(),'#9feeff',1.7,5);
        frost=4;
      }
      if(upgrades[3]&&storm<=0){
        const seen=new Set();
        for(let i=0;i<upgrades[3]+2;i++){
          const q=target(p.x,p.y,261,seen);if(!q)break;
          seen.add(q);ring(q.x,q.y,33,'#ffe664');sparks(q.x,q.y,'#ffe664');
          hit(q,(18+upgrades[3]*7)*power(),'#ffe664',0,3);
        }
        if(seen.size)storm=3;
      }
      if(shot>0||g.state!=='play')return;
      const bossInRange=g.boss && len(g.boss.x-p.x,g.boss.y-p.y)<380 ? g.boss : null;
      const rapid=p.tier===2&&g.path===0;
      const closest=(rapid&&family===0&&bossInRange)||target(p.x,p.y,250)||bossInRange;
      if(!closest)return;
      const double=rapid&&family===2&&++leafVolleys%5===0;
      const count=(moveCount+upgrades[2]+(p.tier===2?1:0)+(g.path===0?1:0))*(double?2:1), used=new Set();
      const base=moveDamage*power();
      for(let i=0;i<count;i++){
        const e=i===0?closest:target(p.x,p.y,262,used)||closest;
        const offset=used.has(e)?(i%2?1:-1)*.064*Math.ceil(i/2):0;
        used.add(e);
        const x=e.x-p.x,y=e.y-p.y,speed=family===2?425:505;
        const lead=Math.min(.28,len(x,y)/speed)*.7;
        let a=Math.atan2(y+e.vy*lead,x+e.vx*lead)+offset;
        if(family===2)a+=(i%2?1:-1)*(.18+.08*i);
        const b=projectile(p.x,p.y,a,speed,(family===2?5:7)+p.tier,colors[family],false,base,family===1?(move===5?2.35:1.35):0);
        b.seek=family===2?e:null;
      }
      // Preserve fractions of a fixed step so firing-rate upgrades add their full effect.
      shot=Math.max(-dt,shot)+pace[family]/((1+upgrades[1]*.22+.09*p.tier)*moveRate*(rapid?1.25:1));
      g.onEvent('shoot');
    }
    function impact(b,e){
      if(family===0){
        g.fields.push({x:b.x,y:b.y,r:65,t:2,duration:2,next:1.5,dmg:b.dmg*.25,attackType:b.attackType});
      }else if(family===1){
        ring(b.x,b.y,65,b.color,.22);
        for(const z of g.foes)if(z!==e&&len(z.x-b.x,z.y-b.y)<65+z.r)hit(z,b.dmg*.5,b.color,1.5,b.attackType);
      }else{
        const z=target(e.x,e.y,140,new Set([e]));
        if(!z)return;
        ring(z.x,z.y,29,b.color,.22);
        for(let i=1;i<6;i++)fx('spark',e.x+(z.x-e.x)*i/6,e.y+(z.y-e.y)*i/6,2,b.color,.19);
        hit(z,b.dmg*.7,b.color,0,b.attackType);
      }
    }
    function updateFields(dt){
      for(let i=g.fields.length-1;i>=0;i--){
        const f=g.fields[i];
        f.t-=dt;
        if(f.t<=f.next+1e-7){
          f.next-=.5;
          for(const e of g.foes){
            // Every victim has one burn cooldown, even where several fires overlap.
            if(e.hp<=0||e.burnUntil>g.time+1e-7||len(e.x-f.x,e.y-f.y)>e.r+f.r)continue;
            e.burnUntil=g.time+.5;
            hit(e,f.dmg,'#ffbc60',0,f.attackType);
          }
        }
        if(f.t<=1e-7)g.fields.splice(i,1);
      }
    }
    function updateBullets(dt){
      for(let i=g.bullets.length-1;i>=0;i--){
        const b=g.bullets[i];
        if(b.seek){
          if(b.seek.hp<=0)b.seek=target(b.x,b.y,210);
          if(b.seek){
            const a=Math.atan2(b.seek.y-b.y,b.seek.x-b.x),k=Math.min(1,dt*14);
            b.vx+=(Math.cos(a)*430-b.vx)*k;b.vy+=(Math.sin(a)*430-b.vy)*k;
          }
        }
        b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
        if(b.enemy){
          if(len(b.x-p.x,b.y-p.y)<b.r+13){
            hurt(b.dmg,b.slow,b.attackType);b.life=0;
          }
        } else {
          for(const e of g.foes){
            if(e.hp<=0||b.pierced.has(e)||(b.x-e.x)**2+(b.y-e.y)**2>(b.r+e.r)**2)continue;
            b.pierced.add(e);hit(e,b.dmg,b.color,b.slow,b.attackType);
            if(family===0){
              const radius=54+p.tier*14+(move===2?30:0);ring(b.x,b.y,radius,'#ff9957',.22);
              for(const z of g.foes)if(z!==e&&len(z.x-b.x,z.y-b.y)<radius+z.r)hit(z,b.dmg*.72,'#ffb866',0,b.attackType);
            }
            if(p.tier===2&&g.path===1)impact(b,e);
            if(--b.left<=0){b.life=0;break}
          }
        }
        if(b.life<=0)g.bullets.splice(i,1);
      }
    }
    // A marked area never tracks the player after being placed. Changing direction
    // and dashing both evade the strike. These timings depend only on the mode.
    function mark(x,y,r,duration,attackType,damage,slow=0){
      g.zones.push({x,y,r,t:duration,duration,attackType,damage,slow});
    }
    let stoppedFor=0;
    function forestStrike(dt){
      // The second warning always lands at the spot it marked. Running in,
      // rescuing, and making a card choice never build up this timer.
      stoppedFor=(p.moving||g.time<40||g.rescue?.inside||g.boss)?0:stoppedFor+dt;
      if(stoppedFor>=5){
        stoppedFor=0;
        mark(p.x,p.y,60,1.2,13,26);
      }
      if(!nextStrike)nextStrike=g.hard?11:16;
      if(g.time<nextStrike||g.boss)return;
      strikes++;
      const lead=p.moving?(g.hard?113:122):0,duration=g.hard?.76:.81;
      const x=p.x+mx*lead,y=p.y+my*lead;
      mark(x,y,g.hard?72:70,duration,13,g.hard?31:30);
      if(g.hard&&g.time>35&&strikes%2===0){
        mark(p.x-mx*54,p.y-my*54,48,duration+.24,13,24);
      }
      if(g.time>28)mark(p.x,p.y,57,duration+.99,13,g.hard?29:20);
      nextStrike+=g.hard?4.4:6.4;
    }
    function bossAttack(e,a,dt,d){
      const type=g.variant,c=['#ff678a','#62e5ff','#ffa148'][type];
      const rage=e.hp<e.maxhp*.45;
      e.zone-=dt;
      if(e.attack<=0&&d<390){
        const count=type===0?(rage?18:13):type===1?3:rage?9:7;
        const lead=p.moving?Math.min(d*.6,125):0;
        const aim=Math.atan2(p.y+my*lead-e.y,p.x+mx*lead-e.x);
        for(let i=0;i<count;i++){
          const dir=type===0?i*TAU/count+pattern*.32:aim+(i-(count-1)/2)*(type===1?.33:.21);
          projectile(e.x,e.y,dir,(type===0?148:type===1?187:175)*(g.hard?1.15:1),7,c,true,g.hard?15:12,type===1?1.25:0,e.types?.[0]??0);
        }
        if(g.hard||type===0)projectile(e.x,e.y,aim,219,9,c,true,15,0,e.types?.[0]??0);
        pattern++;e.attack=(type===0?2.05:type===1?1.45:1.8)*(rage?.77:1)*(g.hard?.8:1);
      }
      if(e.zone<=0){
        const status=type===1?1.1:0,atk=e.types?.[0]??0;
        const duration=g.hard?.72:.84,lead=p.moving?117:0;
        mark(p.x+mx*lead,p.y+my*lead,rage?72:64,duration,atk,g.hard?22:18,status);
        if(type!==0||g.hard)mark(p.x,p.y,55,duration+.16,atk,15,status);
        if(type===2||g.hard)mark(p.x-mx*115,p.y-my*115,54,duration+.3,atk,15,status);
        e.zone=(rage?2.1:2.85)*(g.hard?.78:1);
      }
    }
    function moveFoes(dt){
      for(const e of g.foes){
        if(e.hp<=0)continue;
        e.slow=Math.max(0,e.slow-dt);e.flash=Math.max(0,e.flash-dt);e.attack-=dt;
        const x=p.x-e.x,y=p.y-e.y,d=len(x,y);
        if(Math.abs(x)>2)e.face=x>0?1:-1;
        let a=Math.atan2(y,x),s=e.speed*(g.hard?1.12:1);
        if(e.kind===1)a+=.52*Math.sin(g.time*6+e.phase);
        if(e.kind===2){
          if(d<208)s=d<135?-37:0;
          if(e.attack<=0&&d<310){
            const count=e.elite?3:1;
            for(let i=0;i<count;i++)projectile(e.x,e.y,a+.27*(i-(count-1)/2),146,6,'#ff77c7',true,9,0,e.types?.[0]??0);
            e.attack=e.elite?2:3.35;
          }
        }
        if(e.kind===3){
          if(e.charge>0){a=e.angle;s=280;e.charge-=dt}
          else if(e.windup>0){
            s=0;e.windup-=dt;
            if(e.windup<=0)e.charge=.55;
          }else if(d<180&&e.attack<=0){
            e.attack=3.6;e.windup=.57;e.angle=a;ring(e.x,e.y,e.r+18,'#ffa56f',.55);
          }
        }
        if(e.kind===4){
          e.shieldFlash=Math.max(0,e.shieldFlash-dt);
          s=Math.min(335,(g.hard?94:72)+Math.max(0,d-120)*1.32);
          bossAttack(e,a,dt,d);
        }
        if(e.elite&&d>210)s=248;
        if(e.slow>0)s*=e.kind===4?.86:.55;
        e.vx=Math.cos(a)*s;e.vy=Math.sin(a)*s;
        e.x+=e.vx*dt;e.y+=e.vy*dt;
        if(d<e.r+12)hurt(e.elite?15:[9,8,9,13,18][e.kind],0,e.types?.[0]??0);
        if(g.state!=='play')return;
      }
      // Soft separation keeps dense waves readable while preserving a path through them.
      for(let i=0;i<g.foes.length;i++){
        const a=g.foes[i];
        for(let j=0;j<i;j++){
          const b=g.foes[j],x=b.x-a.x,y=b.y-a.y,r=(a.r+b.r)*.88;
          if(Math.abs(x)>r||Math.abs(y)>r)continue;
          const d=len(x,y)||1;if(d>=r)continue;
          const k=(r-d)/d*.23;
          a.x-=x*k;a.y-=y*k;b.x+=x*k;b.y+=y*k;
        }
      }
      for(let i=g.zones.length-1;i>=0;i--){
        const z=g.zones[i];z.t-=dt;
        if(z.t<=0){
          if(len(z.x-p.x,z.y-p.y)<z.r+5)hurt(z.damage,z.slow,z.attackType);
          ring(z.x,z.y,z.r,'#ff7a8e',.4);sparks(z.x,z.y,'#ffa694',10);g.zones.splice(i,1);
        }
      }
    }
    function loot(dt){
      const reach=114+magnet*20+upgrades[8]*65+(item===2?45:0);
      if(p.lv===1&&g.time>5) vacuum();
      for(let i=g.drops.length-1;i>=0;i--){
        const q=g.drops[i],x=p.x-q.x,y=p.y-q.y,d=len(x,y);
        if(d<reach)q.fly=true;
        if(q.fly){
          const speed=Math.max(410,d*5);
          if(d<Math.max(17,speed*dt)){
            if(q.heal)heal(q.value);else{p.xp+=q.value;g.onEvent('xp')}
            g.drops.splice(i,1);
          }else{
            q.x+=x/d*speed*dt;q.y+=y/d*speed*dt;
          }
        }else if(d>780)g.drops.splice(i,1);
      }
      if(p.xp>=p.need)levelUp();
    }
    g.step=(dt,dx=0,dy=0)=>{
      if(g.state!=='play'||dt<=0)return;
      g.time+=dt;
      if(g.time+1e-7>=20&&activate(1))heal(15);
      g.maxNoHit=Math.max(g.maxNoHit,g.time-lastHurt);
      p.dashCd=p.dashCd<=dt+1e-8?0:p.dashCd-dt;p.ifr=Math.max(0,p.ifr-dt);p.slow=Math.max(0,p.slow-dt);
      updateEffects(dt);
      p.moving=!!(dx||dy||p.dashing);
      if(p.dashing>0){
        p.x+=mx*dt*558;p.y+=my*dt*558;p.dashing=Math.max(0,p.dashing-dt);
        fx('spark',p.x,p.y,5,colors[hero],.21);
      }else if(dx||dy){
        const n=len(dx,dy);mx=dx/n;my=dy/n;
        if(Math.abs(mx)>.02)p.face=mx>0?1:-1;
        const speed=159*(1+upgrades[7]*.12)*(p.slow>0?.63:1)*(item===3?1.12:1);
        p.x+=mx*speed*dt;p.y+=my*speed*dt;
      }
      wave(dt);forestStrike(dt);rescue(dt);moveFoes(dt);
      if(g.state!=='play')return;
      updateFields(dt);
      if(g.state==='play'&&g.helper)assist(dt);
      if(g.state==='play'){attack(dt);updateBullets(dt)}
      for(let i=g.foes.length-1;i>=0;i--){
        const e=g.foes[i];
        if(e.hp<=0||(!e.elite&&e.kind!==4&&len(e.x-p.x,e.y-p.y)>670))g.foes.splice(i,1);
      }
      if(g.state==='play')loot(dt);
    };
    return g;
  };
})();
