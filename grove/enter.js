'use strict';
(async()=>{
  const note=document.getElementById('note'),button=document.getElementById('retry');
  const fail=message=>{note.textContent=message;button.hidden=false};
  button.onclick=()=>location.reload();
  addEventListener('hashchange',()=>location.reload());
  if(!/^#[A-Za-z0-9_-]{43}$/.test(location.hash)){
    note.textContent='請用完整的專屬連結開啟，包含 # 後方的全部字元。';return
  }
  if(!globalThis.crypto?.subtle||!window.DecompressionStream){
    fail('請用新版 Chrome、Edge、Safari 或 Firefox 開啟。');return
  }
  let payload;
  try{
    const res=await fetch('./garden.bin',{credentials:'omit',referrerPolicy:'no-referrer'});
    if(!res.ok)throw Error();
    payload=new Uint8Array(await res.arrayBuffer());
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',payload));
    if(Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('')!=='7431e6e85c9f6490db302fbab84bacf3388aaea5c1bdefd929cd530bfccac8ae')throw Error();
  }catch{fail('森林資料尚未載入，請稍後再試。');return}
  let body;
  try{
    const bytes=Uint8Array.from(atob(location.hash.slice(1).replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));
    const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt']);
    bytes.fill(0);
    body=await crypto.subtle.decrypt({name:'AES-GCM',iv:payload.slice(0,12),additionalData:new TextEncoder().encode('mistwood-v1')},key,payload.subarray(12));
  }catch{note.textContent='這個連結無法解鎖，請重新複製完整的專屬網址。';return}
  try{
    const stream=new Blob([body]).stream().pipeThrough(new DecompressionStream('gzip'));
    const page=await new Response(stream).text();
    const frame=document.createElement('iframe');
    frame.title='霧森靈獸';frame.referrerPolicy='no-referrer';
    frame.addEventListener('load',()=>{
      document.title=frame.contentDocument.title;
      frame.contentWindow.focus();
    },{once:true});
    frame.srcdoc=page;document.body.replaceChildren(frame);
  }catch{fail('啟動失敗，請重新載入。')}
})();
