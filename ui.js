/* Camp UI shared by the journal, picture library and arena. */
(()=>{
  'use strict';
  window.$=id=>document.getElementById(id);
  const drawing={
    gem:'<path fill="#67ecfa" stroke="#b7f8ff" d="M3 9l5-6h8l5 6-9 12z"/><path stroke="#2476a2" d="M3 9h18M12 21L8 9l4-6 4 6z"/>',
    book:'<path d="M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14"/>',
    picture:'<rect x="2" y="3" width="20" height="18" rx="3"/><circle cx="8" cy="9" r="2"/><path d="m3 17 4-4 4 3 5-6 6 7"/>',
    trophy:'<path fill="#ffc458" stroke="#fff1ae" d="M6 3h12v6a6 6 0 0 1-12 0V3Z"/><path d="M6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 3v5m-5 1h10"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',
    chev:'<path stroke="#001b39" stroke-width="5" d="M7 3l10 9-10 9"/><path stroke="#fff1b7" stroke-width="3" d="M7 3l10 9-10 9"/>',
    flame:'<path fill="#ff8334" stroke="#ffda8c" d="M11 2c7 4 9 10 8 14-2 8-15 8-15-2 0-3 2-5 3-6l2 4c3-3 3-6 2-10z"/><path fill="#fff77e" stroke="none" d="M12 12q7 8 0 9-6-1 0-9"/>',
    ice:'<path stroke="#91ecff" d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 10l4-1-1-4M21 14l-4 1 1 4M3 14l4 1-1 4M21 10l-4-1 1-4"/>',
    water:'<path fill="#41adff" stroke="#a1e4ff" d="M12 2Q4 11 5 16a7 7 0 0 0 14 0Q20 11 12 2Z"/>',
    leaf:'<path fill="#68ca48" stroke="#bbff8c" d="M5 18Q0 4 21 3q0 21-16 15Z"/><path d="M3 21 15 9"/>',
    rock:'<path stroke="#ffe2ad" fill="#b08757" d="M2 15 7 5l7-2 7 9-2 7-12 1zM7 5l5 6-5 9m5-9 9 1"/>',
    swords:'<path d="m3 21 6-6m6-6 6-6v5l-6 6M4 14l6 6M3 3l5 1 10 12-2 2L4 8zM14 20l6-6m-3 3 4 4"/>',
    skull:'<path d="M6 21v-4C-2 12 3 3 12 3s14 9 6 14v4H6Z"/><circle cx="8" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/><path d="M10 21v-3m4 3v-3"/>',
    heart:'<path fill="#fc6888" stroke="#ffa9ac" d="M12 21 3 12C-1 5 7 1 12 7 17 1 25 5 21 12Z"/>',
    bow:'<path d="M3 4q17-1 17 17L3 4Zm0 17L20 4m-6 0h6v6"/>',
    bolt:'<path fill="#ffdd58" stroke="#fff8ae" d="M13 2 4 14h7l-1 8 10-13h-8z"/>',
    shield:'<path fill="#54a1d1" stroke="#bfe6ff" d="M12 2 3 6q0 12 9 16 9-4 9-16Z"/><path d="M12 7v9"/>',
    magnet:'<path stroke="#ff8982" stroke-width="5" d="M5 5v8a7 7 0 0 0 14 0V5"/><path d="M3 8h4m10 0h4"/>',
    wind:'<path d="M2 8h11a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M3 16h8a3 3 0 1 1-3 3"/>',
    dash:'<path d="m5 5 7 7-7 7m8-14 7 7-7 7" stroke-width="3.4"/>',
    pause:'<path d="M8 5v14m8-14v14" stroke-width="5"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q7 7 0 14"/>',
    muted:'<path d="M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m-6 0 6-6"/>'
  };
  window.icon=key=>'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" fill="none">'+(drawing[key]||drawing.gem)+'</svg>';
  document.querySelectorAll('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
  window.paint=(canvas,src)=>{
    const c=canvas.getContext('2d');c.clearRect(0,0,canvas.width,canvas.height);c.imageSmoothingEnabled=src.width>88;
    if(c.imageSmoothingEnabled)c.imageSmoothingQuality='high';
    c.drawImage(src,0,0,canvas.width,canvas.height);
    canvas.style.imageRendering=src.width>88?'auto':'pixelated';
  };
  let notice,lastFocus;
  window.toast=(s,ttl=2300)=>{const n=$('toast');n.textContent=s;n.hidden=false;clearTimeout(notice);notice=setTimeout(()=>n.hidden=true,ttl)};
  window.closePanel=()=>{
    $('overlay').hidden=true;$('panel').replaceChildren();$('home').inert=false;$('arena').inert=false;
    if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;
  };
  window.dialog=(title,body,kind='',canClose=true)=>{
    const panel=$('panel');
    if($('overlay').hidden)lastFocus=document.activeElement;
    $('home').inert=true;$('arena').inert=true;
    panel.className=kind;panel.innerHTML='<h2 tabindex="-1" id="ptitle"></h2>'+(canClose?'<button id="close" aria-label="關閉">'+icon('close')+'</button>':'')+body;
    $('ptitle').textContent=title;
    if(canClose)$('close').onclick=closePanel;
    $('overlay').hidden=false;panel.scrollTop=0;$('ptitle').focus({preventScroll:true});
  };
  $('overlay').onclick=e=>{if(e.target===$('overlay'))$('close')?.click()};
  const key='mistwood-spirits-v1';let state={},lost=false;
  try{state=JSON.parse(localStorage.getItem(key)||'{}');if(!state||typeof state!=='object'||Array.isArray(state))state={}}catch{lost=true}
  const defaultPrefs={chosen:0,bank:0,sound:true,hard:false,lowFx:false,vibrate:false,numbers:true,boosts:[0,0,0],alt:[2,3,12],lastBoss:-1,practice:true};
  window.save=Object.assign(defaultPrefs,state);
  window.persist=()=>{
    $('bank').textContent=save.bank;
    try{const data=JSON.stringify(save);localStorage.setItem(key,data);if(localStorage.getItem(key)!==data)throw Error();return true}
    catch{if(!lost){lost=true;toast('儲存失敗，這次進度只保留到關閉網頁。',4300)}return false}
  };
  window.storageNotice=()=>lost;
  if(lost)setTimeout(()=>toast('無法讀取存檔，請用一般瀏覽視窗開啟。',4500),300);
  window.chosen=Number.isInteger(save.chosen)?save.chosen:0;
  let ctx;
  window.tone=(hz=480,len=.085,vol=.035)=>{
    if(!save.sound)return;
    try{
      ctx??=new (window.AudioContext||window.webkitAudioContext)();
      if(ctx.state==='suspended')ctx.resume().catch(()=>{});
      const o=ctx.createOscillator(),a=ctx.createGain(),t=ctx.currentTime;
      o.type='sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*1.36,t+len);
      a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0001,t+len);
      o.connect(a);a.connect(ctx.destination);o.start(t);o.stop(t+len);
    }catch{}
  };
  function soundUI(){document.querySelectorAll('.sound').forEach(b=>{b.innerHTML=icon(save.sound?'sound':'muted');b.setAttribute('aria-label',save.sound?'關閉音效':'開啟音效');b.setAttribute('aria-pressed',String(!!save.sound))})}
  document.querySelectorAll('.sound').forEach(b=>b.onclick=()=>{save.sound=!save.sound;soundUI();persist();tone()});soundUI();
  function logo(){
    const el=$('logo');el.width=1230;el.height=348;const c=el.getContext('2d');
    c.scale(3,3);c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
    c.font='1000 86px "Noto Serif TC","Songti TC","Noto Serif CJK TC",serif';
    const g=c.createLinearGradient(0,14,0,98);[[0,'#fffef1'],[.43,'#fff1ad'],[.47,'#ffdb6f'],[1,'#ff9c35']].forEach(([n,v])=>g.addColorStop(n,v));
    Array.from('霧森靈獸').forEach((s,i)=>{
      const x=66+i*93,y=56+(i===0||i===3?4:-3);
      c.save();c.translate(x,y);c.rotate((i-1.5)*.042);
      for(const [n,col,d] of [[13,'#071738',5],[10,'#071738',0],[6,'#8e4729',3],[2,'#fff4b4',0]]){
        c.lineWidth=n;c.strokeStyle=col;c.strokeText(s,0,d);
      }
      c.fillStyle=g;c.fillText(s,0,0);c.restore()
    });
  }
  logo();
  for(let i=0;i<44;i++){
    const el=document.createElement('i');
    el.style.cssText='left:'+((47*i+12)%100)+'%;top:'+((i*13+5)%78)+'%;width:'+(2+i%3)+'px;aspect-ratio:1;animation-delay:-'+(i%17)*.43+'s';
    $('motes').appendChild(el)
  }
})();
