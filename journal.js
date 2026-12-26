// The camp almanac. Battle effects live in combat.js; save data holds IDs only.
(() => {
  'use strict';
  const families=['火','冰','草'], elements=['flame','ice','leaf'];
  const moves=[
    ['燈火彈','火球命中時爆開，初始半徑 54。','雙燈引路','千燈追月','熾心火','長明燈海'],
    ['連珠焰','攻速提高 30%，每發傷害降低 18%。','流火雙星','天火流星','煉星焰','流焰長河'],
    ['炎隕石','爆風半徑增加 30，傷害提高 20%，攻速降低 20%。','雙隕','星落如雨','熔岩隕','地火燎原'],
    ['冰潮','冰流起初可命中 3 個敵人，緩速 1.35 秒。','雙潮','銀浪奔流','冰川','碎冰潮汐'],
    ['穿冰槍','每發冰槍可額外貫穿 2 個敵人。','雙鋒冰槍','萬仞冰林','寒晶槍','冰晶迸裂'],
    ['凝霧箭','緩速時間延長 1 秒，達 2.35 秒。','霧羽連弦','霜羽驟雨','霧凇箭','千里霜華'],
    ['旋葉','每輪射出 3 片會追蹤目標的飛葉。','雙旋葉','青嵐葉舞','翡翠刃','翠影回鋒'],
    ['飛葉陣','每輪射出 4 片追蹤葉，單片傷害降低 18%。','風葉陣','萬葉成潮','尖葉陣','飛花逐影'],
    ['月刃葉','每輪射出 2 片追蹤葉，單片傷害提高 30%。','弦月雙刃','滿月輪舞','月牙刃','流月折光']
  ].map(([name,desc,a,b,c,d])=>({name,desc,branches:[[a,b],[c,d]]}));
  const finalEffects=[
    ['攻速再提高 25%，優先鎖定首領。','留下半徑 65 的火場，持續 2 秒。每 0.5 秒造成 25% 傷害，重疊處不加倍。'],
    ['攻速再提高 25%，每發再多貫穿 2 個敵人。','命中時對半徑 65 內的其他敵人造成 50% 傷害，並緩速 1.5 秒。'],
    ['攻速再提高 25%，每 5 輪有 1 輪飛葉數量加倍。','命中後彈向 140 範圍內另一個敵人，造成 70% 傷害。']
  ];
  const pathEffects=(moveId,path)=>[path===0?'每輪多射 1 發。':'傷害提高 40%。',finalEffects[Math.floor(moveId/3)][path]];
  const items=[
    ['山蜜桃','生命上限增加 20。',0],
    ['赤牙墜','傷害提高 10%。',0],
    ['引星鈴','拾取半徑增加 45。',0],
    ['逐風靴','移動速度提高 12%。',35],
    ['雲雀羽','衝刺冷卻從 3 秒縮短為 2 秒。',45],
    ['青岩盾','每次受到的傷害減少 2，最低為 1。',55],
    ['疾弦弓','攻速提高 15%。',65],
    ['甘露瓶','每升一級回復 10 點生命。',55],
    ['還魂花','首次受到致命傷時回復一半生命，每局限一次。',100],
    ['淘星袋','擊倒賺到的星砂，每 4 顆多送 1 顆。',65],
    ['雙燕鏢','每輪多射 1 發。',125],
    ['長生枝','每 5 秒回復 5 點生命。',85]
  ].map(([name,desc,price])=>({name,desc,price}));

  const groups=['狩獵','招式','歷練','勝績'];
  // Each medal has an immutable key and a target. High-water marks, totals and
  // sets of distinct discoveries are separate, so they survive page reloads.
  const badges=[
    ['first','林間初試','單局擊倒 25 個敵人',5,'mostKills',25],
    ['hundred','百獸退散','單局擊倒 100 個敵人',10,'mostKills',100],
    ['horde','千軍過境','累計擊倒 1,000 個敵人',20,'kills',1000],
    ['guard','迎擊前哨','首次擊倒菁英',5,'elites',1],
    ['twins','穿越雙關','單局擊倒 2 隻菁英',10,'mostElites',2],
    ['veteran','林道巡守','累計擊倒 20 隻菁英',25,'elites',20],
    ['firstEvo','破繭','首次進化到第二階',5,'stage',1],
    ['lastEvo','月下蛻變','首次進化到第三階',10,'finals',1],
    ['fork','岔路相逢','累計選過兩種進化路線',10,'paths',2],
    ['six','六脈歸一','火、冰、草三系的兩條路線都達到第三階',35,'routes',6],
    ['variety','百川匯流','單局取得 6 種不同的強化卡',10,'cards',6],
    ['nine','九式皆通','用 9 種起始招式各達到第二階',30,'moves',9],
    ['dash','踏風行','單局衝刺 10 次',10,'dashes',10],
    ['midnight','夜巡者','單局存活 60 秒',5,'seconds',60],
    ['dodge','葉不沾衣','連續 30 秒未受傷',15,'noHit',30],
    ['ghost','穿霧無痕','連續 60 秒未受傷',25,'noHit',60],
    ['travel','三靈同行','火、冰、草三系都達到第二階',15,'families',3],
    ['kit','行囊滿載','帶 6 種不同物品各存活 30 秒',20,'gear',6],
    ['victory','長夜破曉','首次擊倒首領',10,'wins',1],
    ['bosses','三戰三捷','擊敗 3 種不同的首領招式組合',20,'bosses',3],
    ['elements','三色曙光','火、冰、草三系都通關',25,'winners',3],
    ['champion','霧森守護者','累計通關 10 次',35,'wins',10],
    ['bare','輕裝遠行','不攜帶物品通關',30,'bare',1],
    ['radiant','滿月歸途','通關時剩餘生命達上限的 80%',40,'hp',80]
  ].map(([key,name,desc,reward,metric,target],index)=>({key,name,desc,reward,metric,target,group:groups[Math.floor(index/6)]}));
  const powers=[
    ['引星','每局首次升級時，吸回場上全部掉落物。','firstEvo','magnet'],
    ['晨露','開局 20 秒後回復 15 點生命。','first','heart'],
    ['疾行','每局首次衝刺後立即恢復冷卻。','dash','dash'],
    ['月盾','每局首次進化後獲得 4 秒無敵。','ghost','shield'],
    ['伏擊','首領登場時削去 5% 生命。','victory','swords'],
    ['餘燼','每局首次低於三成生命時，若仍存活，回復 20 點生命。','six','flame']
  ].map(([name,desc,key,icon])=>({name,desc,key,icon}));
  function syncPowers(rec){
    if(!Array.isArray(rec.unlocked)) rec.unlocked=[];
    if(!Array.isArray(rec.active)) rec.active=[];
    // Remember the order separately so manually disabling one never causes
    // another passive to re-equip itself on the next visit.
    powers.forEach((p,i)=>{
      if(!rec.earned[p.key]||rec.unlocked.includes(i))return;
      rec.unlocked.push(i);
      if(rec.unlocked.length<=2&&!rec.active.includes(i))rec.active.push(i);
    });
    rec.active=Array.from(new Set(rec.active.filter(i=>powers[i]&&rec.earned[powers[i].key]))).slice(0,2);
  }
  const storage=()=>window.save;
  const family=()=>Math.max(0,Math.floor(Number(window.chosen)||0))%3;
  const whole=n=>Number.isSafeInteger(n)&&n>=0?n:0;
  const carry=n=>whole(n)<5?whole(n):0;
  function ensure(){
    const s=storage();
    if(!Array.isArray(s.moves)) s.moves=[];
    for(let i=0;i<3;i++)if(!Number.isInteger(s.moves[i])||Math.floor(s.moves[i]/3)!==i) s.moves[i]=3*i;
    if(!Array.isArray(s.owned)) s.owned=[];
    for(let i=0;i<3;i++) if(!s.owned.includes(i))s.owned.push(i);
    if(!items[s.item]||!s.owned.includes(s.item)) s.item=-1;
    s.bank=whole(s.bank);
    const rec=s.journal ||= {};
    rec.stats ||= {};
    rec.earned ||= {};
    s.killsRemainder=carry(s.killsRemainder);
    // Existing players have already finished their first run. An aborted
    // adventure does not count and must leave this one-off gift available.
    s.firstGiftClaimed=s.firstGiftClaimed===true||rec.stats.runs>0;
    s.rescues=whole(s.rescues);
    syncPowers(rec);
    return s;
  }
  function earnedPowers(){const rec=ensure().journal;return powers.map(p=>!!rec.earned[p.key]);}
  function passives(){const rec=ensure().journal;return powers.map((_,i)=>rec.active.includes(i));}
  const move=()=>ensure().moves[family()], item=()=>ensure().item;
  const progress=(stats,metric)=>Array.isArray(stats[metric])?stats[metric].length:(stats[metric]||0);
  const settlements=new WeakMap();
  // Read-only comparison for QA. Neither the price nor the payout of the
  // proposed bag can enter a live receipt.
  function trial(kills,previousRemainder=0){
    const kill=Math.floor((whole(kills)+carry(previousRemainder))/5);
    return {kill,currentBag:Math.floor(kill/4),proposedBag:Math.min(6,Math.floor(kill/2))};
  }
  function settle(g,chosen=window.chosen){
    if(settlements.has(g))return settlements.get(g);
    if(g.state!=='win'&&g.state!=='dead'){
      const remainder=carry(storage().killsRemainder);
      return {kill:0,evo:0,boss:0,bonus:0,gift:0,medals:[],total:0,previousRemainder:remainder,
        remainder,rescued:false,rescues:whole(storage().rescues),unlockedRescue:false};
    }
    const s=ensure(), {stats,earned}=s.journal;
    const weapon=moves[g.move]?g.move:s.moves[whole(chosen)%3], f=Math.floor(weapon/3);
    const gear=g.item??s.item, won=g.state==='win';
    const previousRemainder=s.killsRemainder, kills=whole(g.kills);
    const kill=Math.floor((kills+previousRemainder)/5), remainder=(kills+previousRemainder)%5;
    const evo=g.p.tier>=1?10:0, boss=won?25:0, bonus=gear===9?Math.floor(kill/4):0;
    const gift=s.firstGiftClaimed?0:15, rescued=!!g.rescued;
    const rescues=s.rescues+Number(rescued), unlockedRescue=rescued&&rescues===3;
    const count=(k,n=1)=>stats[k]=(stats[k]||0)+n;
    const best=(k,n)=>stats[k]=Math.max(stats[k]||0,n||0);
    const add=(k,n)=>{const seen=stats[k] ||= []; if(!seen.includes(n))seen.push(n)};
    count('runs');count('kills',kills);count('elites',g.elites||0);
    best('mostKills',kills);best('mostElites',g.elites);best('stage',g.p.tier);
    best('seconds',Math.floor(g.time+1e-6));best('noHit',Math.floor(g.maxNoHit+1e-6));
    best('dashes',g.dashes);best('cards',new Set((g.taken||[]).map(c=>c.id??c)).size);
    if(g.time+1e-6>=30&&gear>=0)add('gear',gear);
    if(g.p.tier>=1){
      add('families',f);add('moves',weapon);
      if(g.path===0||g.path===1){
        add('paths',g.path);
        if(g.p.tier>=2)add('routes',2*f+g.path);
      }
    }
    if(g.p.tier>=2)count('finals');
    if(won){
      count('wins');add('winners',f);add('bosses',g.variant);
      if(gear===-1)count('bare');
      best('hp',Math.floor(100*g.p.hp/g.p.maxhp));
    }
    const medals=[];
    for(const a of badges){
      if(!earned[a.key]&&progress(stats,a.metric)>=a.target){
        earned[a.key]=true;medals.push({name:a.name,reward:a.reward});
      }
    }
    const total=kill+evo+boss+bonus+gift+medals.reduce((n,m)=>n+m.reward,0);
    const receipt={kill,evo,boss,bonus,gift,medals,total,previousRemainder,remainder,
      rescued,rescues,unlockedRescue};
    settlements.set(g,receipt);
    syncPowers(s.journal);
    s.firstGiftClaimed=true;
    s.killsRemainder=remainder;
    s.rescues=rescues;
    s.bank+=total;
    window.persist();
    return receipt;
  }
  // Tiny original pixel icons. Upper-left highlights stay legible at 1x.
  const palette={k:'#100f2a',s:'#572d44',b:'#a35239',o:'#f68736',g:'#ffca43',y:'#fff0a4',w:'#fffef3',r:'#e84a53',p:'#ff95aa',a:'#c52f63',c:'#86f7f6',t:'#25c7b3',v:'#278885',n:'#273c77',u:'#4276c5',h:'#b5d8ff',m:'#b4eb61',l:'#54be4b',j:'#357135',d:'#8653cc',f:'#ecadff'};
  const graphics=[
    ['......jb..m..','......jbmlj..','...jlmjbllj..','..jmlljblj...','..jlljjbjj...','..opppppprr..','.opwwppprrra.','.opwppprrrra.','.opppprrorra.','.orrrrrooraa.','..arrrorraa..','...aaarraa...','.....aaa.....'],
    ['..g.......g..','..b.......b..','..bg.....gb..','...bg...gb...','....bgggb....','....gywggb...','...brroorrb..','...gwwwyhyb..','...bwwyyhs...','...bwyhhs....','...byhs......','..bhhs.......','.ss..........'],
    ['.....bgb.....','....bygyb....','.....bgb.....','....gyyyg....','...gywwygb...','..gywyyggob..','..gyygorgob..','..gygorrrob..','.byygorrroob.','.ggggggggggg.','.bbbbbbbbbbb.','.....gbg.....','......b......'],
    ['.........hhc.','....hhhuuc...','...cwwcccu...','....uvtccv...','....byyyyvb..','....ngggnb...','....nccuvn...','...nuccuvn...','..nccuuunn...','.bvuuuuuun...','.gyyyyyggb...','.bbbbbbbbb...','.............'],
    ['.........wwc.','........wccv.','......wwcccv.','.....wccwwcv.','....wccwwcv..','...wccwwv....','...ccwwvccv..','..ccwwccvv...','..vwwcvv.....','..ywv........','.gy..........','go...........','.............'],
    ['......y......','....yyggg....','..yyghhhggg..','.yghhhuuuung.','.gnhuutttung.','.gnutwcctung.','.gnutcctvung.','.gnuttvvvung.','..gnuvvvung..','..ognuuungb..','...ognnngb...','.....ogb.....','......b......'],
    ['.........ygo.','........ygbo.','......yggbbh.','.....ygb..h..','....ygb..h...','....bg..h....','...bg..h.....','...bg.h......','..ygbh.......','.ygbh........','.gbh.........','.ob..........','.............'],
    ['....ggggg....','....bboob....','...hwwwwch...','....hcuch....','....hcuch....','...hwcccch...','..hwcccccth..','.hwwuuuttcch.','.hwctttcctth.','.hctccctttuh.','.hutttttuuuh.','..huuuuuunh..','...hhhhhhh...'],
    ['.....pfp.....','....pfwfp....','..pppfpfppp..','.pfwfpapfwfp.','.pfppgygppfp.','..pagywygap..','.pfppgygppfp.','.ppwppappwpp.','..paaamaapp..','..lm..l..ml..','...llmlmll...','.....jl......','.....j.......'],
    ['...gyg.ygy...','...bogggob...','....bgggb....','...myyyyy....','...booogb....','..boogggoob..','.booooyyggob.','.boogywygoob.','.boogyyggoob.','.bbooogooobb.','.sbbbooobbbs.','..sbbbbbbbs..','...sssssss...'],
    ['...........h.','..........hc.','......h..hcu.','.....hcchcun.','....huuwwun..','...hunhunn...','..hccuh.byg..','.hccwun.gyb..','.huunn...b...','.nn.byg......','....gyb......','.....b.......','.............'],
    ['.......jlllmm','.......jlmmlj','..j..jjlmmllj','..lljlmljljj.','..lmlmjjb....','..lmlljb.....','...jjbb..jlll','.....bbjlmmlj','....bbjllmllj','...bb.jjjjjj.','..bb.........','.bb..........','.............']
  ];
  function itemIcon(i){
    const pixels=graphics[i], paths={};
    pixels.forEach((line,y)=>[...line].forEach((pixel,x)=>{
      if(palette[pixel])paths[pixel]=(paths[pixel]||'')+'M'+x+' '+y+'h1v1h-1z';
    }));
    return '<svg class="jPixel" viewBox="0 0 13 13" shape-rendering="crispEdges" aria-hidden="true">'+
      Object.entries(paths).map(([k,d])=>'<path fill="'+palette[k]+'" d="'+d+'"/>').join('')+'</svg>';
  }
  const icon=key=>window.icon(key);
  const sand=value=>'<span class="jSand" aria-label="'+value+' 星砂">'+icon('gem')+value+'</span>';
  const tabNames=['招式','物品','成就'];
  const symbols=['swords','gem','trophy'];
  function showMoves(){
    const f=family(), current=move(), active=moves[current], seen=storage().journal.stats.moves||[];
    const moveButtons=moves.map((m,i)=>{
      if(Math.floor(i/3)!==f)return '';
      return '<button data-move="'+i+'" class="jMove" aria-pressed="'+(i===current)+'">'+
        '<span class="jTop">'+icon(elements[f])+'<b>'+m.name+'</b><small>'+(i===current?'使用中':seen.includes(i)?'已進化':'')+'</small></span>'+
        '<span>'+m.desc+'</span></button>';
    }).join('');
    const routes=active.branches.map((branch,j)=>{
      const effects=pathEffects(current,j), seen=(storage().journal.stats.routes||[]).includes(2*f+j);
      return '<div class="jPath"><div class="jTop">'+icon(j?'bolt':'bow')+'<b>'+(j?'重擊路線':'連射路線')+'</b>'+
        '<small>'+(seen?'本系已達成':'')+'</small></div>'+
        branch.map((name,t)=>'<div class="jStep"><span>Lv.'+(t?9:5)+'</span><div><strong>'+name+'</strong><div>'+effects[t]+'</div></div></div>').join('')+'</div>';
    }).join('');
    return '<div class="jHelp">幫'+families[f]+'系夥伴挑一招帶進森林。</div>'+
      '<div class="jMoves jFam'+f+'">'+moveButtons+'</div>'+
      '<div class="jRouteTitle">'+active.name+'的進化路線</div>'+
      '<div class="jHelp">升到 Lv.5 時二選一，Lv.9 沿原路線自動進化。</div>'+
      '<div class="jPaths">'+routes+'</div>';
  }
  function showItems(pending){
    const s=storage();
    return '<div class="jHelp">每局帶一件，買過就永久擁有。前三件免費。</div>'+
      '<div class="jLedger">'+icon('gem')+'<div>再打倒 <b>'+(5-s.killsRemainder)+'</b> 隻就有 1 顆星砂。'+
      '<span>每 5 隻換 1 顆，這次沒湊滿，下次接著算。'+(s.firstGiftClaimed?'':'首局通關或倒下再送 15 顆。')+'</span></div></div>'+
      '<div class="jItems">'+items.map((it,i)=>{
        const owned=s.owned.includes(i), active=s.item===i, short=s.bank<it.price;
        const action=owned?active?'卸下':'裝備':short?'差 '+(it.price-s.bank):pending===i?'確認購買':'購買';
        const confirm=pending===i&&!owned;
        return '<div class="jItem'+(active?' jActive':'')+'"><div class="jTop">'+itemIcon(i)+'<b>'+it.name+'</b>'+
          '<small>'+(active?'裝備中':owned?it.price?'已持有':'免費':sand(it.price))+'</small></div>'+
          '<div>'+it.desc+'</div>'+
          '<div class="jItemFoot">'+(confirm?'<button data-cancel="'+i+'">取消</button>':'')+
          '<button data-gear="'+i+'" class="'+(confirm?'jBuy':'')+'" aria-label="'+it.name+'，'+action+(short&&!owned?' 星砂':'')+'"'+(!owned&&short?' disabled':'')+'>'+
          action+(!owned&&short?icon('gem'):'')+'</button></div></div>';
      }).join('')+'</div>';
  }
  function showBadges(){
    const {stats,earned}=storage().journal, saved=storage().rescues;
    const active=passives(), full=active.filter(Boolean).length===2;
    const talents=powers.map((p,i)=>{
      const a=badges.find(b=>b.key===p.key), unlocked=!!earned[p.key];
      const label=active[i]?'停用':full?'已滿':'啟用';
      return '<div class="jPower'+(active[i]?' jActive':'')+'"><div class="jTop">'+icon(p.icon)+'<b>'+p.name+'</b>'+
        '<small>'+(active[i]?'生效中':unlocked?'已解鎖':'未解鎖')+'</small></div><div>'+p.desc+'</div>'+
        (unlocked?'<button aria-label="'+p.name+'，'+label+'" data-power="'+i+'" aria-pressed="'+active[i]+'"'+(full&&!active[i]?' disabled':'')+'>'+label+'</button>':
          '<div class="jMissing">'+a.name+'・'+a.desc+'</div>')+'</div>';
    }).join('');
    const missing={
      families:families.map(f=>f+'系'), winners:families.map(f=>f+'系'),
      paths:['連射','重擊'], routes:families.flatMap(f=>[f+'系連射',f+'系重擊']),
      moves:moves.map(m=>m.name),gear:items.map(it=>it.name)
    };
    const familiesIcons=['skull','book','dash','trophy'];
    return '<div class="jLedger">'+icon('heart')+'<div><b>救救小靈獸</b>　'+
      (saved>=3?'已加入營地<span>回營地就能選牠出發。':'已救 '+saved+' / 3 次<span>站進求救圈 3 秒，救滿 3 次就能一起出發。')+
      '</span></div></div>'+
      '<div class="jTop jGroup">'+icon('bolt')+'<b>永久能力</b><small>已啟用 '+active.filter(Boolean).length+' / 2</small></div>'+
      '<div class="jHelp">最先獲得的兩項會自動啟用。可免費更換，下局生效，不占物品欄。'+(full?'要換能力，請先停用一項。':'')+'</div>'+
      '<div class="jPowers">'+talents+'</div><div class="jHelp">點開分類看進度。通關或倒下時，每個新成就都會發一次星砂。</div>'+
      groups.map((group,j)=>{
        const list=badges.filter(a=>a.group===group);
        return '<details class="jSection" data-group="'+j+'"'+(j===0?' open':'')+'><summary class="jTop jGroup">'+icon(familiesIcons[j])+'<b>'+group+'</b><small>'+list.filter(a=>earned[a.key]).length+' / '+list.length+'</small></summary>'+
          '<div class="jMedals">'+list.map(a=>{
            const done=!!earned[a.key], target=a.target, n=Math.min(target,progress(stats,a.metric));
            const unit=a.metric==='hp'?'%':'';
            const left=!done&&missing[a.metric]&&n?missing[a.metric].filter((_,id)=>!(stats[a.metric]||[]).includes(id)):[];
            const power=powers.find(p=>p.key===a.key);
            return '<div class="jBadge'+(done?' jDone':'')+'"><div class="jTop"><b>'+a.name+'</b><small>'+sand('+'+a.reward)+'</small></div>'+
              '<div>'+a.desc+'</div>'+
              (power?'<div class="jUnlock">'+(done?'已解鎖':'解鎖')+'被動・'+power.name+'</div>':'')+
              (left.length?'<div class="jMissing">尚未完成　'+left.join('、')+'</div>':'')+
              '<div class="jProgress"><div><span style="width:'+100*n/target+'%"></span></div>'+
              (done?'已領取':n+unit+' / '+target+unit)+'</div></div>';
          }).join('')+'</div></details>';
      }).join('');
  }
  function open(tab=0){
    const s=ensure();
    if(![0,1,2].includes(tab))tab=0;
    const tabs=tabNames.map((n,i)=>'<button data-tab="'+i+'" aria-pressed="'+(i===tab)+'">'+icon(symbols[i])+n+'</button>').join('');
    window.dialog('冒險手冊','<div class="jTabs" role="group" aria-label="手冊分類">'+tabs+'</div><div class="jSub"></div><div class="jBody"></div>','journal');
    const panel=document.querySelector('#panel'), body=panel.querySelector('.jBody');
    let pending=-1;
    function update(keepPosition=false,focus=''){
      const scroll=keepPosition?body.scrollTop:0;
      const openGroups=keepPosition?[...body.querySelectorAll('.jSection')].map(el=>el.open):[];
      const summary=[
        families[family()]+'系・'+moves[move()].name,
        s.item<0?'未攜帶物品':'攜帶・'+items[s.item].name,
        '達成 '+badges.filter(a=>s.journal.earned[a.key]).length+' / '+badges.length
      ];
      panel.querySelector('.jSub').innerHTML='<b>'+summary[tab]+'</b>'+sand(s.bank);
      body.innerHTML=[showMoves,showItems,showBadges][tab](pending);
      if(openGroups.length)body.querySelectorAll('.jSection').forEach((el,i)=>{el.open=!!openGroups[i]});
      body.scrollTop=scroll;
      if(focus)body.querySelector(focus)?.focus({preventScroll:true});
    }
    panel.querySelector('.jTabs').onclick=e=>{
      const button=e.target.closest('[data-tab]');if(!button)return;
      tab=Number(button.dataset.tab);pending=-1;
      panel.querySelectorAll('[data-tab]').forEach(n=>n.setAttribute('aria-pressed',String(n===button)));
      update();
    };
    body.onclick=e=>{
      const b=e.target.closest('button');if(!b||b.disabled)return;
      const {move:weapon,gear,cancel,power}=b.dataset;
      if(power!==undefined){
        const id=Number(power), p=powers[id], rec=s.journal;
        if(!p||!rec.earned[p.key])return;
        if(rec.active.includes(id))rec.active=rec.active.filter(n=>n!==id);
        else if(rec.active.length<2)rec.active.push(id);
        else return;
        window.persist();update(true,'[data-power="'+id+'"]');
        window.toast((rec.active.includes(id)?'已啟用':'已停用')+p.name);
      }else if(weapon!==undefined){
        const id=Number(weapon);if(!moves[id]||Math.floor(id/3)!==family())return;
        s.moves[family()]=id;
        window.persist();window.refreshHero();update(true,'[data-move="'+id+'"]');
      }else if(cancel!==undefined){
        pending=-1;update(true,'[data-gear="'+cancel+'"]');
      }else if(gear!==undefined){
        const id=Number(gear), it=items[id];if(!it)return;
        let notice;
        if(!s.owned.includes(id)){
          if(s.bank<it.price)return;
          if(pending!==id){pending=id;update(true,'[data-gear="'+id+'"]');return;}
          s.bank-=it.price;s.owned.push(id);s.item=id;notice='已購買並裝備'+it.name;
        }else{
          s.item=s.item===id?-1:id;notice=(s.item===id?'已裝備':'已卸下')+it.name;
        }
        pending=-1;window.persist();window.refreshHero();update(true,'[data-gear="'+id+'"]');window.toast(notice);
      }
    };
    update();
  }
  window.Journal={moves,items,badges,move,item,ensure,settle,trial,open,pathEffects,itemIcon,powers,passives,earnedPowers};
})();
