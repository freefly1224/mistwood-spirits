/* 霧森靈獸 · single-player controller. State changes happen only on simulation ticks or deliberate UI input. */
(()=>{
'use strict';
const arena=$('arena'),home=$('home'),world=$('world'),pen=world.getContext('2d',{alpha:false});
const baseNames=['燈尾狸','潮羽鴞','芽角鹿'],bossNames=['焰冠獸','冰霧獸','雷翼獸'];
const colors={1:'#ffac65',2:'#78caff',3:'#ffdf76',4:'#a4f068',5:'#91edff',12:'#ecca9a'};
const emblem={1:'flame',2:'water',3:'bolt',4:'leaf',5:'ice',12:'rock'};
const actionNames=['打得更痛','射得更快','多射一發','召喚落雷','冰凍敵人','減少傷害','補血又變壯','跑得更快','吸回亮晶晶','慢慢補血'];
const $on=(id,fn)=>$(id).onclick=fn;
const fmt=s=>[Math.floor((s+1e-6)/60),Math.floor(s+1e-6)%60].map(x=>String(x).padStart(2,'0')).join(':');
const preferences=['numbers','lowFx','vibrate'];
let g=null,paused=false,stick=null,keys=new Set(),last=0,acc=0,frame=0,messageUntil=0,turnStart=0;
let lastAttack=-1,lastHud=-1, stageAt=0,teaching=0,heros=[],pickTime=0,actZone='';
const initial=()=>chosen%3;
const alt=()=>save.alt[initial()];
const other=()=>g.attackType===Types.main[initial()]?alt():Types.main[initial()];
const withType=(t,word='')=>icon(emblem[t])+word+Types.names[t];
const custom=(i=chosen,tier=0)=>{
  if(i===9)return 'M1-A';
  for(let k=tier+1;k>=1;k--){const code='H'+(i+1)+'-'+k;if(Pics.get(code))return code}
  return null;
};
const heroName=(i=chosen,t=0)=>Pics.name(custom(i,t))||(i===9?'小霧鼠':baseNames[i%3]);
function getHero(i,tier=0,motion=0){
  const code=custom(i,tier);
  return (code&&Pics.get(code))||(i===9?foeSprite(0,motion):spiritSprite(i%3,tier,motion));
}
window.heroSprite=(t,fr)=>getHero(chosen,t,fr);
const defense=()=>Pics.types(custom(chosen,g.p.tier))||(chosen===9?[0]:[[1],[2,9],[4]][initial()]);
function norm(){
  Journal.ensure();
  save.boosts=[0,1,2].map(i=>Math.min(3,Math.max(0,Math.trunc(+save.boosts?.[i]||0))));
  save.alt=Types.backup.map((n,i)=>Types.backup.includes(save.alt?.[i])?save.alt[i]:n);
  document.body.classList.toggle('quiet',!!save.lowFx);
}
norm();
function choose(i){
  if(g)return;
  chosen=i;save.chosen=i;persist();refreshHero();tone([480,655,565][initial()]);
  $('hero').animate?.([{translate:'0 0'},{translate:'0 -10%'},{translate:'0 0'}],{duration:save.lowFx?1:260});
}
window.refreshHero=()=>{
  if(g)return;
  heros=[0,1,2];
  for(let i=3;i<9;i++)if(Pics.get('H'+(i+1)+'-1'))heros.push(i);
  if(save.rescues>=3)heros.push(9);
  if(!heros.includes(chosen)){if(chosen>=3&&!loaded)return;chosen=0}
  $('portraits').replaceChildren();
  for(const i of heros){
    const b=document.createElement('button'),c=document.createElement('canvas');c.width=c.height=160;
    b.setAttribute('aria-pressed',String(chosen===i));b.setAttribute('aria-label',heroName(i));b.title=heroName(i);
    b.onclick=()=>choose(i);b.append(c);paint(c,getHero(i));$('portraits').append(b);
    if(i===chosen)requestAnimationFrame(()=>b.scrollIntoView?.({block:'nearest',inline:'nearest'}))
  }
  $('bank').textContent=save.bank;
  const t=Types.main[initial()],el=$('element');
  el.innerHTML=withType(t,'')+'系';el.style.color=colors[t];el.style.borderColor=colors[t];
  $('cname').textContent=heroName();
  $('desc').textContent=Journal.moves[Journal.move()].name+'　·　'+['一擊炸開一群','穿過敵人，讓牠變慢','飛葉追著敵人跑'][initial()];
  $('mode').textContent=save.hard?'挑戰':'一般';$('mode').setAttribute('aria-pressed',String(!!save.hard));
  paint($('hero'),getHero(chosen));
};
let loaded=false;
$('start').disabled=true;
refreshHero();
Pics.ready.finally(()=>{loaded=true;refreshHero();$('start').disabled=false});
function cycle(d){choose(heros[(heros.indexOf(chosen)+heros.length+d)%heros.length])}
$on('prev',()=>cycle(-1));$on('next',()=>cycle(1));$on('hero',()=>choose(chosen));
$on('mode',()=>{save.hard=!save.hard;persist();refreshHero();toast(save.hard?'挑戰模式 · 敵人更快，預警更短':'一般模式 · 看清紅圈再衝刺')});
$on('journal',()=>Journal.open());$on('skin',()=>Pics.open());
$on('element',()=>Types.open());
function help(){
  dialog('森林指南','<div class="guide"><p><b>拖著走，夥伴會自己攻擊。</b><br>撿亮晶晶升級。紅圈出現就離開，快被包圍時按衝刺。</p><p>40、80 秒有菁英。55 秒左右，進綠圈站滿 3 秒可以救夥伴。120 秒首領現身，打贏才過關。</p><p>第 5 級選路線，第 9 級再進化。看到「不太有效」就試試右下角換招！</p></div>'+
    '<div class="actions"><button id="typeHelp">'+icon('bolt')+'換備用招</button><button id="items">'+icon('book')+'裝備物品</button></div>'+
    '<p class="muted">已救援 '+save.rescues+' 次 · '+(save.rescues>=3?'小夥伴已加入營地':'累計 3 次可選牠出發')+'</p>'+
    '<details><summary>操作、畫面與存檔</summary><p>方向鍵或 WASD 移動，空白鍵衝刺，Q 換招，Esc 暫停。單指拖到按鈕上也能出招，滑回繼續走。</p>'+
    ['顯示傷害數字','減少閃光','受傷時震動'].map((label,i)=>'<label class="toggle">'+label+'<input type="checkbox" id="option'+i+'" '+(save[preferences[i]]?'checked':'')+'></label>').join('')+
    '<p class="muted">'+(storageNotice()?'無法持久儲存，關閉網頁會失去進度。':'進度存在本機。私人瀏覽或清除網站資料後可能消失。')+' 備份不包含匯入圖片。</p><div class="actions"><button id="backup">備份進度</button><button id="restore">還原備份</button></div><input id="restoreFile" hidden type="file" accept=".json"></details>'+
    '<small class="muted">霧森靈獸 · 圖包試玩版</small>');
  $on('typeHelp',Types.open);$on('items',()=>Journal.open(1));
  preferences.forEach((k,i)=>$('option'+i).onchange=e=>{save[k]=e.target.checked;norm();persist()});
  $on('backup',()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,mistwood:save})],{type:'application/json'}));
    a.download='霧森靈獸_進度.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
  });
  $on('restore',()=>$('restoreFile').click());
  $('restoreFile').onchange=async e=>{
    try{
      const file=e.target.files[0];if(!file)return;if(file.size>150000)throw Error();
      const r=JSON.parse(await file.text()),s=r.mistwood;
      if(r.version!==1||!s||!Number.isSafeInteger(s.bank)||s.bank<0||!s.journal||!Array.isArray(s.moves))throw Error();
      const val=n=>Number.isSafeInteger(n)&&n>=0?Math.min(1e9,n):0;
      const clean={lastBoss:[0,1,2].includes(s.lastBoss)?s.lastBoss:-1};
      if(typeof s.lastElite==='string'&&/^E-[A-L]$/.test(s.lastElite))clean.lastElite=s.lastElite;for(const k of ['bank','rescues','chosen','killsRemainder'])clean[k]=val(s[k]);
      for(const k of ['hard','sound','vibrate','lowFx','numbers','firstGiftClaimed','practice'])clean[k]=!!s[k];
      for(const k of ['owned','moves','boosts','alt'])clean[k]=Array.isArray(s[k])?s[k].slice(0,16).map(val):[];
      clean.item=Number.isInteger(s.item)?s.item:-1;
      clean.journal={earned:{},stats:{},active:[],auto:[]};
      for(const a of Journal.badges){
        if(s.journal.earned?.[a.key])clean.journal.earned[a.key]=true;
        const v=s.journal.stats?.[a.metric];
        if(v!==undefined)clean.journal.stats[a.metric]=['gear','families','moves','paths','routes','winners','bosses'].includes(a.metric)?(Array.isArray(v)?[...new Set(v.map(val))]:[]):val(v);
      }
      for(const k of ['active','auto','seen','known','unlocked'])if(Array.isArray(s.journal[k]))clean.journal[k]=s.journal[k].filter(n=>Number.isInteger(n)&&n>=0&&n<6);
      dialog('要還原這份進度嗎？','<p>備份有 '+clean.bank+' 顆星砂。還原後會取代本機進度，圖片保留。</p><div class="actions"><button id="no">取消</button><button id="yes" class="gold">確認還原</button></div>');
      $on('no',help);$on('yes',()=>{window.save=clean;chosen=save.chosen;norm();persist();closePanel();refreshHero();document.querySelectorAll('.sound').forEach(b=>b.innerHTML=icon(save.sound?'sound':'muted'));toast('已還原進度')});
    }catch{toast('讀不到這份進度，請選霧森靈獸備份。')}
  };
}
$on('help',help);
function workshop(buy=-1){
  const names=['力量','活力','吸引力'],detail=['傷害提高 8%','生命上限加 12','拾取距離加 20'],price=[15,35,60];
  dialog('星砂工坊','<div class="center income">'+icon('gem')+' '+save.bank+' 顆星砂</div><p>強化會保留，所有夥伴都能用。</p>'+
    save.boosts.map((level,i)=>'<div class="line">'+icon(['swords','heart','magnet'][i])+'<div><b>'+names[i]+'　'+level+' / 3</b><small>'+detail[i]+'</small></div><button id="up'+i+'" '+(level===3||save.bank<price[level]?'disabled':'')+'>'+(level===3?'已滿級':(buy===i?'確認 ':'')+price[level]+' 顆')+'</button></div>').join('')+
    '<div class="actions"><button id="gear">解鎖物品</button><button id="talent">永久能力</button></div>');
  save.boosts.forEach((level,i)=>$on('up'+i,()=>{
    if(buy!==i)return workshop(i);
    if(level<3&&level===save.boosts[i]&&save.bank>=price[level]){
      save.bank-=price[level];save.boosts[i]++;persist();tone(730);workshop();toast(names[i]+'提升了！')
    }
  }));$on('gear',()=>Journal.open(1));$on('talent',()=>Journal.open(2));
}
$on('shop',()=>workshop());
function resetInput(){stick=null;keys.clear();actZone='';last=0;acc=0}
function cancelFrame(){cancelAnimationFrame(frame);frame=0}
function message(s,seconds=2.4){$('hint').textContent=s;$('hint').hidden=!s;messageUntil=g.time+seconds}
function updateType(){
  if(g.attackType===lastAttack)return;
  lastAttack=g.attackType;
  $('swap').innerHTML=withType(other(),'換');$('swap').style.color=colors[other()];
  $('swap').setAttribute('aria-label','換成'+Types.names[other()]+'系');
  $('currentType').innerHTML=withType(g.attackType)+'系';$('currentType').style.color=colors[g.attackType];
}
function swap(){
  if(!playing())return;g.attackType=other();updateType();tone(620);message('換成'+Types.names[g.attackType]+'系了！',1.05)
}
function dash(){if(playing()&&g.dash())tone(275)}
function playing(){return g&&g.state==='play'&&!paused}
function setupFoes(){
  const choices={};
  for(const key of ['M1','M2','M3','M4','E']){
    const available=Array.from(key==='E'?'ABCDEFGHIJKL':'ABCDEFGHIJKLMNO',v=>key+'-'+v).filter(k=>Pics.get(k));
    choices[key]=available.length?available:[key+'-A'];
  }
  const ids=[0,1,2].filter(i=>i!==save.lastBoss);
  g.variant=ids[Math.floor(Math.random()*ids.length)];
  const possible=['ABC','DEF','GHI'].map(a=>'B-'+a[g.variant]).filter(k=>Pics.get(k));
  const bossCode=possible.length?possible[Math.floor(Math.random()*possible.length)]:'B-'+'ABC'[g.variant];
  let elite=(choices.E.indexOf(save.lastElite)+1)%choices.E.length;
  g.onSpawn=e=>{
    if(e.kind===4)e.code=bossCode;
    else{
      const pool=choices[e.elite?'E':'M'+(e.kind+1)];
      e.code=pool[(e.elite?elite++:Math.floor(g.time/15))%pool.length];
    }
    e.types=Pics.types(e.code)||Types.defaults(e.code);
  };
  g.foes.forEach(g.onSpawn);
}
function event(kind,data){
  switch(kind){
    case 'evolve':g.p.types=defense();paint($('face'),heroSprite(g.p.tier,0));tone(785,.25);break;
    case 'hurt':if(save.vibrate&&navigator.vibrate)navigator.vibrate(26);break;
    case 'warning':message(data===120?'首領要來了！':'菁英快出現了！',2);break;
    case 'elite':{
      save.lastElite=data.code;persist();
      const name=Pics.name(data.code);
      message(name?'菁英出現了！ '+name:'戴皇冠的是菁英！',2);break;
    }
    case 'eliteDown':message('打倒菁英，收回所有晶石！',1.8);tone(820);break;
    case 'boss':{
      save.lastBoss=g.variant;persist();$('bossbar').hidden=false;
      $('bossbar').querySelector('b').textContent=Pics.name(g.boss.code)||bossNames[g.variant];
      const changing=g.multiplier(other(),g.boss)>g.multiplier(g.attackType,g.boss);
      message(changing?'換成'+Types.names[other()]+'，打得更痛！':'留意紅圈，躲開首領攻擊！',3.2);
      tone(128,.45,.055);break;
    }
    case 'blocked':message(data,2.7);break;
    case 'rescue':message('站進綠圈 3 秒救牠！',3.5);break;
    case 'rescued':message('救到了！牠會幫你打怪',2.4);tone(785,.25);break;
    case 'missedRescue':message('',0);break;
    case 'revive':message('還魂花讓你回來了！');break;
    case 'passive':if(!g.boss&&g.time>18&&g.time<110)message(data+'發動了！',1.2);break;
  }
}
function start(){
  if(!loaded)return;cancelFrame();resetInput();closePanel();tone(510,.14);
  home.hidden=true;arena.hidden=false;paused=false;
  g=newRun(initial(),save.boosts.slice(),Journal.move(),Journal.item(),Journal.passives());
  g.hard=!!save.hard;g.attackType=Types.main[initial()];g.p.types=defense();g.onEvent=event;
  setupFoes();lastAttack=-1;lastHud=-1;stageAt=0;turnStart=0;pickTime=0;teaching=save.journal.stats.runs?3:0;
  $('bossbar').hidden=true;$('stats').replaceChildren();$('toast').hidden=true;
  paint($('face'),heroSprite(0,0));message(teaching===0?'拖著走':('前進吧，'+heroName()+'！'),2.8);
  resize();hud();paintNow();frame=requestAnimationFrame(loop);
}
$on('start',start);
function resize(){
  if(!g)return;
  const r=arena.getBoundingClientRect();
  world.width=Math.max(1,Math.round(r.width));world.height=Math.max(1,Math.round(r.height));stick=null;
  paintNow()
}
function paintNow(){if(g)paintBattle(pen,g,world.width,world.height,stick)}
function hud(){
  const p=g.p,v=Math.floor(g.time*15);if(lastHud===v)return;lastHud=v;
  $('lv').textContent='Lv.'+p.lv;$('hptext').textContent=p.hp+'/'+p.maxhp;
  $('hp').style.width=(100*p.hp/p.maxhp)+'%';$('xp').style.width=Math.min(100,100*p.xp/p.need)+'%';
  $('clock').textContent=fmt(g.time);$('kos').textContent=g.kills;
  $('goal').textContent=g.boss?'打倒首領':g.time<40?'00:40 菁英':g.time<80?'01:20 菁英':'02:00 首領';
  if(g.boss)$('bossbar').querySelector('.bar>div').style.width=100*g.boss.hp/g.boss.maxhp+'%';
  if(g.time>=messageUntil)$('hint').hidden=true;
  if(teaching===0&&(p.moving||g.time>3)){teaching=1;message('撿亮晶晶',2.1)}
  if(teaching===1&&(p.xp||p.lv>=2)){teaching=2;if($('hint').textContent==='撿亮晶晶')$('hint').hidden=true}
  if(teaching===2&&g.zones.length){teaching=3;message('躲開紅圈！',2)}
  const b=$('dash');b.style.setProperty('--ready',(360*(1-p.dashCd/(g.item===4?2:3)))+'deg');
  b.classList.toggle('cd',p.dashCd>.001);b.querySelector('span').textContent=p.dashCd>0?p.dashCd.toFixed(1):'衝刺';
  updateType()
}
function loop(now){
  if(!playing())return;
  const dt=last?Math.min(.25,(now-last)/1000):0;last=now;acc+=dt;
  while(acc>=1/60&&playing()){
    let dx=+keys.has('right')-keys.has('left'),dy=+keys.has('down')-keys.has('up');
    if(stick&&Math.hypot(stick.dx,stick.dy)>5){dx=stick.dx;dy=stick.dy}
    g.step(1/60,dx,dy);acc-=1/60
  }
  hud();paintNow();
  if(g.state==='level'){resetInput();turnStart=performance.now();stageAt++;level();return}
  if(g.state==='dead'||g.state==='win'){finish();return}
  frame=requestAnimationFrame(loop)
}
function evolutions(){
  const t=g.p.tier;
  paint($('old'),heroSprite(t-1,0));paint($('new'),heroSprite(t,0));
  $('evoName').textContent=heroName(chosen,t)+' · 第'+(t===1?'二':'三')+'階';
}
function level(){
  const p=g.p,move=Journal.moves[g.move];
  if(p.lv===5&&g.path===-1){
    const evo='<div class="evolve"><canvas id="old" width="148" height="148"></canvas><b>進化</b><canvas id="new" width="190" height="190"></canvas></div><div class="center sun" id="evoName"></div>';
    dialog('選一條進化路線',evo+'<div class="grid">'+['連射','重擊'].map((v,i)=>'<button class="card" id="road'+i+'"><b>'+icon(i?'swords':'bow')+v+'</b><strong>'+move.branches[i][0]+'</strong><span>'+Journal.pathEffects(g.move,i)[0]+'</span><span>第 9 級 · '+[['追著首領打','地上留火'],['穿透更多敵人','冰震緩速'],['定期雙倍飛葉','彈向另一隻']][initial()][i]+'</span></button>').join('')+'</div>','level',false);
    evolutions();[0,1].forEach(i=>$on('road'+i,()=>{if(g.choosePath(i))level()}));return;
  }
  const t=p.tier;
  const evo=p.lv===9?'<div class="evolve"><canvas id="old" width="148" height="148"></canvas><b>進化</b><canvas id="new" width="190" height="190"></canvas></div><div class="center sun" id="evoName"></div><p class="center">'+move.branches[g.path][1]+' · '+Journal.pathEffects(g.move,g.path)[1]+'</p>':'';
  dialog('Lv.'+p.lv+'　選一個強化',evo+'<div class="grid">'+g.choices.map((a,i)=>'<button id="pick'+i+'" class="card"><b>'+icon(a.icon)+actionNames[a.id]+'<em>'+a.level+'級</em></b><span>'+a.desc+'</span></button>').join('')+'</div><div class="frozen">戰場暫停中，慢慢選</div>','level',false);
  if(evo)evolutions();
  g.choices.forEach((a,i)=>$on('pick'+i,()=>{
    if(!g.pick(a.id))return;
    pickTime+=(performance.now()-turnStart)/1000;
    closePanel();tone(640);resetInput();lastHud=-1;
    $('stats').innerHTML=g.taken.map(v=>'<span title="'+v.name+'">'+icon(v.icon)+v.level+'</span>').join('');
    frame=requestAnimationFrame(loop)
  }));
}
function camp(){
  cancelFrame();resetInput();g=null;paused=false;closePanel();arena.hidden=true;home.hidden=false;refreshHero()
}
function resume(){
  if(!paused||!g||g.state!=='play')return;
  resetInput();paused=false;closePanel();frame=requestAnimationFrame(loop)
}
function pause(){
  if(!g||g.state!=='play')return;
  paused=true;cancelFrame();resetInput();
  dialog('暫停冒險','<div class="center"><b>'+fmt(g.time)+'　·　Lv.'+g.p.lv+'　·　擊倒 '+g.kills+'</b><p>拖著走，滑到按鈕也可以出招。<br>空白鍵衝刺，Q 換招。</p></div><div class="actions"><button id="leave">回營地</button><button id="go" class="gold">繼續</button></div>','pause',false);
  $on('go',resume);
  $on('leave',()=>{
    dialog('要離開這一局嗎？','<p>離開不會結算這一局的星砂、成就與救援。</p><div class="actions"><button id="quit">確認離開</button><button id="go" class="gold">繼續冒險</button></div>','pause',false);
    $on('go',resume);$on('quit',camp);
  });
}
function finish(){
  cancelFrame();resetInput();
  const r=Journal.settle(g,chosen),win=g.state==='win',t=g.p.tier;
  const highlight=r.unlockedRescue?'新夥伴加入營地！':r.rescued?'救到了小夥伴！':win?'守住了森林！':t===2?'完成第三階進化！':g.elites?'擊退菁英！':'這次擊倒了 '+g.kills+' 隻！';
  const next=r.unlockedRescue?'回營地試試新夥伴吧！':r.remainder?'再打 '+(5-r.remainder)+' 隻就多 1 顆星砂':!t?'下次試著進化到第 5 級':!win?'等紅圈出現再衝刺':'換個夥伴再來一次';
  const sums=[['擊倒 '+g.kills+' 隻'+(r.previousRemainder?'，上局帶入 '+r.previousRemainder+' 隻':''),r.kill],['首次進化',r.evo],['擊退首領',r.boss],['淘星袋',r.bonus],['首局禮',r.gift],...r.medals.map(v=>[v.name,v.reward])];
  dialog(win?'冒險成功':'回營地休息一下','<div class="center"><canvas id="resultpic" width="180" height="180"></canvas><div id="highlight"></div><div class="muted">'+fmt(g.time)+'　·　Lv.'+g.p.lv+'　·　擊倒 '+g.kills+'</div><div class="income">'+icon('gem')+' +'+r.total+' 星砂</div>'+(r.medals.length?'<div>'+icon('trophy')+' '+r.medals[0].name+(r.medals.length>1?' 等 '+r.medals.length+' 個新成就':'')+'</div>':'')+'<p>'+next+'</p></div>'+
    '<div class="actions"><button id="homebtn">換夥伴</button><button class="gold" id="retry">再玩一次</button></div>'+
    '<details><summary>星砂明細與冒險紀錄</summary>'+sums.map(([label,n])=>'<div class="earn"><span>'+label+'</span><b>+'+n+'</b></div>').join('')+
    '<p>保留擊倒進度 '+r.remainder+' / 5　·　餘額 '+save.bank+' 顆</p><p>這局救援 '+Number(r.rescued)+' 次　·　累計 '+r.rescues+' 次</p><p>選卡 '+stageAt+' 次　·　停留 '+pickTime.toFixed(1)+' 秒<br>選卡暫停的時間不計入戰鬥。</p></details>','result',false);
  $('highlight').textContent=highlight;paint($('resultpic'),heroSprite(t,0));tone(win?860:330,.21);$on('homebtn',camp);$on('retry',start)
}
$on('pause',pause);
for(const [id,action] of [['swap',swap],['dash',dash]]){
  $(id).onpointerdown=e=>{e.preventDefault();action()};
  $(id).onclick=e=>{if(e.detail===0)action()}
}
const arrows={ArrowUp:'up',KeyW:'up',ArrowLeft:'left',KeyA:'left',ArrowDown:'down',KeyS:'down',ArrowRight:'right',KeyD:'right'};
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.code==='Escape'&&!e.repeat){
    if(paused)resume();else if(playing())pause();else $('close')?.click();return;
  }
  if(!playing())return;
  if(arrows[e.code]){keys.add(arrows[e.code]);e.preventDefault()}
  if(e.code==='KeyQ'||e.code==='Space'){e.preventDefault();if(!e.repeat)(e.code==='KeyQ'?swap:dash)()}
});
window.addEventListener('keyup',e=>keys.delete(arrows[e.code]));
world.addEventListener('pointerdown',e=>{
  if(!playing()||stick||e.button!==0)return;
  world.setPointerCapture(e.pointerId);stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};actZone='';
});
world.addEventListener('pointermove',e=>{
  if(!playing()||stick?.id!==e.pointerId)return;
  const x=e.clientX,y=e.clientY;
  const zone=['dash','swap'].find(id=>{const box=$(id).getBoundingClientRect();return Math.hypot(x-box.left-box.width/2,y-box.top-box.height/2)<box.width*.48});
  if(zone){
    if(zone!==actZone)(zone==='dash'?dash:swap)();
    actZone=zone;return
  }
  actZone='';stick.dx=x-stick.x;stick.dy=y-stick.y;
  const m=Math.hypot(stick.dx,stick.dy);
  if(m>62){stick.x=x-stick.dx*62/m;stick.y=y-stick.dy*62/m}
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])world.addEventListener(name,e=>{if(e.pointerId===stick?.id){stick=null;actZone=''}});
window.addEventListener('resize',resize);
function safePause(){if(playing())pause();else resetInput()}
window.addEventListener('blur',safePause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)safePause()});
})();
