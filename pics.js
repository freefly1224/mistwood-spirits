// Local static picture slots. Only normalized PNG thumbnails enter IndexedDB.
(() => {
  'use strict';
  const picker=document.getElementById('picker');
  const multi=document.createElement('input');
  multi.type='file';multi.accept=picker.accept;multi.multiple=true;multi.hidden=true;
  picker.after(multi);
  const groups=[
    [['H1','燈尾狸','爆裂火球'],['H2','潮羽鴞','貫穿冰流'],['H3','芽角鹿','散射飛葉']],
    [['M1','追擊型','成群包圍'],['M2','突襲型','高速接近'],['M3','遠攻型','遠距投射'],['M4','耐久型','封鎖退路']],
    [['E','菁英','體型與血量提升'],['B','首領','依彈幕區分']]
  ];
  for(let i=3;i<9;i++)groups[0].push(['H'+(i+1),['火系','水系','草系'][i%3]+' '+(1+Math.floor(i/3)),groups[0][i%3][2]]);
  const names=['夥伴','野怪','菁英與首領'];
  const pages=[['H1–3','H4–6','H7–9'],['A–C','D–F','G–I','J–L','M–O'],['A–C','D–F','G–I','J–L']];
  const page=[0,0,0];
  const slots=new Map(), pics=new Map(), pending=new Set();
  groups.forEach((group,tab)=>group.forEach(([prefix,title],i)=>{
    const suffix=tab===0?'123':tab===1?'ABCDEFGHIJKLMNO':prefix==='E'?'ABCDEFGHIJKL':'ABCDEFGHI';
    Array.from(suffix).forEach((letter,j)=>{
      const label=tab===0?['初始','Lv.5','Lv.9'][j]:prefix==='B'?['旋轉','冰圈','扇形'][j%3]:'外觀 '+letter;
      const code=prefix+'-'+letter;
      slots.set(code,{tab,i,j,title,label});
    });
  }));
  let db,loaded=false,active=0,target='',sessionOnly=false,progress='';
  // Trial artwork is an in-memory fallback. An import always overrides it.
  const supplied=new Map();
  const current=code=>pics.get(code)||(window.save?.practice!==false?supplied.get(code):undefined);
  const get=code=>current(code)?.canvas||null;
  const name=code=>current(code)?.name||'';
  function pair(value){
    if(!Array.isArray(value)||!value.length||value.length>2||new Set(value).size!==value.length)return null;
    return value.every(t=>Number.isInteger(t)&&t>=0&&t<18)?value.slice():null;
  }
  const defaults=code=>pair(window.Types?.defaults?.(code));
  const types=code=>current(code)?(current(code).types||defaults(code)):null;
  const typeLabel=ids=>ids.map(t=>window.Types.names[t]).join('／');
  function clean(raw){
    return Array.from(String(raw).normalize('NFC')
      .replace(/[^\p{L}\p{N}\p{M} _·・-]/gu,'').trim()).slice(0,16).join('');
  }
  const prefixed=/^(H[1-9]-[123]|M[1-4]-[A-O]|E-[A-L]|B-[A-I])(?:[_ -]+|$)/i;
  const stem=raw=>raw.replace(/\.[^.]*$/,'');
  const filename=raw=>clean(stem(raw).replace(prefixed,'').replace(/_v\d+$/i,''));
  function decode(blob,code) {
    return new Promise((resolve,reject)=>{
      const img=new Image(),url=URL.createObjectURL(blob);
      img.onload=()=>{
        try {
          const w=img.naturalWidth,h=img.naturalHeight;
          if(!w||!h||w*h>25000000)throw new Error('請選擇 2,500 萬像素以內的圖片');
          const side=Math.min(code[0]==='H'?384:code[0]==='B'?256:128,Math.max(w,h)),s=side/Math.max(w,h);
          const c=document.createElement('canvas');
          c.width=c.height=side;
          const ctx=c.getContext('2d');
          ctx.imageSmoothingQuality='high';
          ctx.drawImage(img,(side-w*s)/2,(side-h*s)/2,w*s,h*s);
          const pixels=ctx.getImageData(0,0,side,side).data;
          let visible=false;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]>24){visible=true;break}
          if(!visible)throw new Error('圖片是透明的，請選擇另一張');
          resolve(c);
        }catch(e){reject(e)}
        finally{URL.revokeObjectURL(url)}
      };
      img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('讀不到圖片，請換一張再試'))};
      img.src=url;
    });
  }
  async function readFile(file,code){
    if(file.size>16*1024*1024)throw new Error('請選擇 16 MB 以內的圖片');
    const a=new Uint8Array(await file.slice(0,12).arrayBuffer());
    const s=String.fromCharCode(...a);
    const mime=s.startsWith('\x89PNG\r\n\x1a\n')?'image/png':
      s.startsWith('\xff\xd8\xff')?'image/jpeg':
      s.startsWith('RIFF')&&s.slice(8)==='WEBP'?'image/webp':'';
    if(!mime)throw new Error('請選擇 PNG、JPG 或 WebP 圖片');
    return decode(file.slice(0,file.size,mime),code);
  }
  // A blocked database or private browsing must never prevent play.
  function connect(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('mistwood-pictures',1);
      let stopped=false;
      const stop=()=>{stopped=true;clearTimeout(timer);reject()};
      const timer=setTimeout(stop,4000);
      req.onupgradeneeded=()=>req.result.createObjectStore('pictures',{keyPath:'code'});
      req.onblocked=req.onerror=stop;
      req.onsuccess=()=>{
        clearTimeout(timer);
        if(stopped){req.result.close();return}
        db=req.result;
        db.onversionchange=()=>{db.close();db=null;sessionOnly=true;status()};
        resolve();
      };
    });
  }
  function transact(mode,operation){
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('pictures',mode);
      const req=operation(tx.objectStore('pictures'));
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=tx.onerror=reject;
    });
  }
  async function load(){
    if(window.MistwoodArt){
      await Promise.all(Object.entries(window.MistwoodArt).map(async ([code,[name,source]])=>{
        try{
          const binary=atob(source), bytes=Uint8Array.from(binary,ch=>ch.charCodeAt(0));
          const canvas=await decode(new Blob([bytes],{type:'image/png'}),code);
          supplied.set(code,{canvas,name,types:defaults(code)});
        }catch{sessionOnly=true}
      }));
      delete window.MistwoodArt;
    }
    try{
      await connect();
      const rows=await transact('readonly',s=>s.getAll());
      for(let start=0;start<rows.length;start+=6){
        await Promise.all(rows.slice(start,start+6).filter(r=>slots.has(r.code)&&r.blob?.type==='image/png').map(async r=>{
          try{pics.set(r.code,{canvas:await decode(r.blob,r.code),name:clean(r.name||''),types:pair(r.types)||defaults(r.code)})}
          catch{sessionOnly=true}
        }));
      }
    }catch{sessionOnly=true}
    loaded=true;
    if(document.getElementById('piclist'))render();
    if(pics.size)window.refreshHero?.();
  }
  async function persist(code,entry){
    if(!db)return false;
    try{
      if(entry){
        const blob=await new Promise((resolve,reject)=>entry.canvas.toBlob(b=>b?resolve(b):reject(),'image/png'));
        await transact('readwrite',s=>s.put({code,blob,name:entry.name,types:entry.types}));
      }else await transact('readwrite',s=>s.delete(code));
      return true;
    }catch{sessionOnly=true;return false}
  }
  async function change(code,file,bulk=false){
    if(!slots.has(code)||pending.has(code)||!loaded||(!bulk&&progress))return false;
    const edit=document.getElementById('picedit');
    if(edit?.dataset.code===code)edit.remove();
    pending.add(code);update(code);status();
    try{
      const entry=file?{canvas:await readFile(file,code),name:filename(file.name),types:defaults(code)}:null;
      const saved=await persist(code,entry);
      if(entry)pics.set(code,entry);else pics.delete(code);
      if(!bulk){
        window.refreshHero?.();
        window.toast(code+(file?' 已換圖':' 已還原')+(saved?'':'，僅本次有效'));
      }
      return true;
    }catch(e){
      if(!bulk)window.toast(/^(請|讀不到|圖片是)/.test(e.message)?e.message:'圖片讀取失敗，請換一張再試');
      return false;
    }finally{
      pending.delete(code);update(code);status();
      if(code.startsWith('H')){
        for(let j=+code[3]+1;j<=3;j++)update(code.slice(0,3)+j);
      }
    }
  }
  // Only the local, flat 27-slot PNG pack is supported. No filesystem extraction.
  const packInput=document.createElement('input');
  packInput.type='file';packInput.hidden=true;packInput.accept='.zip,application/zip,application/x-zip-compressed';
  packInput.setAttribute('aria-label','選擇 ZIP 圖包');multi.after(packInput);
  const launch=/^(?:H[1-3]-[123]|M[1-4]-[ABC]|[EB]-[ABC])$/;
  const crcTable=Uint32Array.from({length:256},(_,i)=>{
    for(let b=0;b<8;b++)i=(i>>>1)^((i&1)?0xedb88320:0);
    return i>>>0;
  });
  function crc(bytes){
    let x=-1;
    for(const byte of bytes)x=(x>>>8)^crcTable[(x^byte)&255];
    return (~x)>>>0;
  }
  async function unpack(file){
    const check=ok=>{if(!ok)throw Error('pack')};
    check(file.size>=22&&file.size<=24*1024*1024);
    const buffer=await file.arrayBuffer(),v=new DataView(buffer),bytes=new Uint8Array(buffer);
    const word=p=>v.getUint16(p,true),long=p=>v.getUint32(p,true);
    const end=bytes.length-22,start=long(end+16);
    check(long(end)===0x06054b50&&!long(end+4)&&word(end+8)===27&&word(end+10)===27&&
      start+long(end+12)===end&&!word(end+20));
    const map=new Map(),decoder=new TextDecoder('utf-8',{fatal:true});
    let local=0,central=start;
    for(let n=0;n<27;n++){
      check(central+46<=end&&local+30<=start&&long(central)===0x02014b50&&
        long(local)===0x04034b50&&long(central+42)===local);
      const size=long(central+24),len=word(central+28),begin=local+30+len,stop=begin+size;
      check(size>=45&&size<=2097152&&stop<=start&&len>=7&&len<=128&&central+46+len<=end);
      check(word(central+8)===0x800&&word(local+6)===0x800&&!word(central+10)&&!word(local+8)&&
        !long(central+30)&&!word(central+34)&&!word(local+28)&&word(local+26)===len&&
        long(central+20)===size&&long(local+18)===size&&long(local+22)===size);
      const path=decoder.decode(bytes.subarray(central+46,central+46+len));
      check(path===decoder.decode(bytes.subarray(local+30,begin)));
      const parts=/^([A-Z][0-9]?-[A-Z0-9])_([\p{L}\p{N}\p{M} ·・_-]{1,32})\.png$/u.exec(path);
      check(parts&&launch.test(parts[1])&&slots.has(parts[1])&&!map.has(parts[1])&&filename(path));
      check(long(local+14)===long(central+16)&&crc(bytes.subarray(begin,stop))===long(local+14));
      check(v.getUint32(begin)===0x89504e47&&v.getUint32(begin+4)===0x0d0a1a0a&&
        v.getUint32(begin+8)===13&&v.getUint32(begin+12)===0x49484452&&
        v.getUint32(begin+16)===512&&v.getUint32(begin+20)===512&&word(begin+24)===0x0608);
      map.set(parts[1],{name:filename(path),blob:file.slice(begin,stop,'image/png')});
      local=stop;central+=46+len;
    }
    check(central===end&&local===start&&map.size===27);
    return map;
  }
  async function installPack(file){
    if(!loaded||pending.size||progress||!document.getElementById('picbox'))return;
    const close=document.getElementById('close');
    const note=document.getElementById('packnote');
    close.disabled=true;progress='檢查圖包中…';render();
    let installed=false;
    try{
      const map=await unpack(file);
      const overlap=[...map.keys()].filter(code=>pics.has(code)).length;
      if(overlap&&!window.confirm('將替換 '+overlap+' 張現有自訂圖片。其他圖片、屬性設定和遊戲進度都會保留。要繼續嗎？'))return;
      const staging=new Map(),rows=[];
      for(const [code,{name,blob}] of map){
        progress='載入圖包　'+(staging.size+1)+' / 27';status();
        const canvas=await decode(blob,code),types=pics.get(code)?.types||defaults(code);
        staging.set(code,{canvas,name,types});
        if(db){
          const thumb=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
          if(!thumb)throw Error('decode');
          rows.push({code,name,types,blob:thumb});
        }
      }
      // Enqueue all writes in one transaction. Failed reads never change any slot.
      if(db){
        try{
          await transact('readwrite',store=>{
            try{let req;for(const row of rows)req=store.put(row);return req}
            catch(err){store.transaction.abort();throw err}
          });
        }catch{throw Error('storage')}
      }else sessionOnly=true;
      for(const [code,entry] of staging)pics.set(code,entry);
      installed=true;
    }catch(e){
      note.textContent=e.message==='storage'?'儲存空間不足或無法寫入。原圖已保留。':'圖包無法讀取。請用原始 27 張 ZIP，或解壓後批次匯入。';
      note.setAttribute('role','alert');
    }finally{
      close.disabled=false;progress='';
      if(installed){
        window.refreshHero();window.closePanel();
        window.toast('已匯入 27 張圖'+(sessionOnly?'，僅本次有效':'，選夥伴開始冒險吧！'),4500);
      }else render();
    }
  }
  packInput.addEventListener('change',()=>{
    const file=packInput.files?.[0];packInput.value='';
    if(file)installPack(file);
  });
  async function batch(files){
    if(!files.length||progress||pending.size||!loaded)return;
    const queue=new Map();
    for(const file of files){
      const key=stem(file.name).match(prefixed)?.[1]?.toUpperCase();
      if(key&&!queue.has(key))queue.set(key,file);
    }
    if(!queue.size){window.toast('請在檔名前加上欄位代碼，例如 H1-1_燈尾狸.png');return}
    let done=0,num=0;
    progress='準備匯入…';render();
    try{
      for(const [key,file] of queue){
        progress='匯入中 '+(++num)+' / '+queue.size;status();
        if(await change(key,file,true))done++;
      }
    }finally{
      progress='';render();window.refreshHero?.();
      window.toast('已匯入 '+done+' 張'+(files.length>done?'，略過 '+(files.length-done)+' 張':'')+(sessionOnly?'，請留意儲存狀態':''));
    }
  }
  multi.addEventListener('change',()=>{
    const files=Array.from(multi.files||[]);multi.value='';batch(files);
  });
  function status(){
    const el=document.getElementById('picstatus');
    if(!el)return;
    document.getElementById('picpack').disabled=document.getElementById('picbulk').disabled=!loaded||!!progress||pending.size>0;
    el.textContent=!loaded?'讀取圖片中…':progress||((supplied.size&&window.save.practice!==false?'試裝 '+supplied.size+' 張 · ':'')+pics.size+' 張自訂　'+
      (sessionOnly?'部分變更僅本次有效':'圖片只存於此瀏覽器'));
  }
  async function saveTypes(code,ids){
    const entry=pics.get(code),next=pair(ids);
    if(!entry||!next||pending.has(code)||progress)return;
    pending.add(code);update(code);status();
    entry.types=next;
    const saved=await persist(code,entry);
    pending.delete(code);update(code);status();
    window.refreshHero?.();
    window.toast(code+' 已改為'+typeLabel(next)+(saved?'':'，僅本次有效'));
  }
  function editTypes(code,button){
    const current=types(code);
    if(!current||progress||pending.has(code))return;
    const previous=document.getElementById('picedit');
    previous?.remove();
    if(previous?.dataset.code===code)return;
    const box=document.createElement('div');
    box.id='picedit';box.dataset.code=code;
    box.innerHTML='<div class="editcaption"><strong></strong><span></span></div>'+
      '<label>第一屬性<select></select></label><label>第二屬性<select></select></label>'+
      '<div class="editactions"><button type="button">套用預設</button><button type="button">取消</button><button type="button">儲存</button></div>';
    button.closest('.picrow').append(box);
    const original=defaults(code);
    box.querySelector('strong').textContent=code+' '+name(code);
    box.querySelector('span').textContent='預設 '+typeLabel(original);
    const [first,second]=box.querySelectorAll('select');
    second.add(new Option('無',''));
    window.Types.names.forEach((label,id)=>{
      first.add(new Option(label,String(id)));
      second.add(new Option(label,String(id)));
    });
    function sync(){
      if(first.value===second.value)second.value='';
      for(const o of second.options)o.disabled=(o.value===first.value);
    }
    first.onchange=second.onchange=sync;
    function fill(ids){
      first.value=String(ids[0]);second.value=String(ids[1]??'');sync();
    }
    fill(current);
    const [reset,cancel,save]=box.querySelectorAll('button');
    reset.onclick=()=>fill(original);
    cancel.onclick=()=>{box.remove();button.focus({preventScroll:true})};
    save.onclick=()=>{
      const ids=second.value===''?[+first.value]:[+first.value,+second.value];
      box.remove();saveTypes(code,ids);
    };
    box.scrollIntoView({block:'nearest'});
  }
  function update(code){
    const wrapper=document.getElementById('pic-'+code);
    if(!wrapper)return;
    const {tab,i,j,title,label}=slots.get(code),waiting=pending.has(code);
    const custom=get(code);
    const btn=wrapper.querySelector('.pictile');
    btn.disabled=waiting||!!progress;
    btn.classList.toggle('haspic',!!custom);
    const reset=wrapper.querySelector('.picreset');
    reset.hidden=!pics.has(code);reset.disabled=waiting||!!progress;
    const edit=wrapper.querySelector('.pictypes'),ids=types(code);
    edit.hidden=!ids||!pics.has(code);edit.disabled=waiting||!!progress;
    if(ids){
      edit.firstElementChild.textContent=typeLabel(ids);
      edit.setAttribute('aria-label',code+' '+typeLabel(ids)+'，改屬性');
    }
    let source=custom,caption=custom?(name(code)||'已匯入'):label;
    if(!source&&!tab){
      for(let k=j;k>=1;k--){
        source=get('H'+(i+1)+'-'+k);
        if(source){caption='沿用前階';break}
      }
    }
    if(!source)source=!tab?window.spiritSprite(i%3,j,0):window.foeSprite(tab===1?i:3+i,0);
    const text=waiting?'處理中…':caption;
    btn.lastElementChild.textContent=text;
    btn.title=title+' '+label+' · '+code+(custom?' · '+caption:'');
    btn.setAttribute('aria-label','換圖 '+btn.title);
    window.paint(btn.querySelector('canvas'),source);
  }
  function render(){
    const list=document.getElementById('piclist');
    if(!list)return;
    document.querySelectorAll('#pictabs button').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===active?'true':'false'));
    status();
    if(!loaded)return;
    list.innerHTML='';
    const hint=document.getElementById('pichint');
    hint.textContent=['缺少進化圖時沿用前階。','首發先用每類 A～C。','首發先用 A～C，缺圖由原創靈獸補位。'][active];
    const nav=document.getElementById('picpages');
    nav.innerHTML=pages[active].map((title,n)=>'<button type="button" aria-pressed="'+(page[active]===n)+'">'+title+'</button>').join('');
    nav.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
      page[active]=i;render();document.getElementById('panel').scrollTop=0;
      nav.querySelectorAll('button')[i].focus({preventScroll:true});
    });
    groups[active].forEach(([prefix,title,subtitle],row)=>{
      if((active===0&&Math.floor(row/3)!==page[0])||(prefix==='B'&&page[2]===3))return;
      const block=document.createElement('div');
      block.className='picrow';
      block.innerHTML='<div class="picline"><strong>'+title+'</strong><span>'+subtitle+'</span></div>';
      list.append(block);
      slots.forEach(({tab,i,j},code)=>{
        if(tab!==active||i!==row||(active&&Math.floor(j/3)!==page[active]))return;
        const wrapper=document.createElement('div');
        wrapper.id='pic-'+code;wrapper.className='piccell';
        wrapper.innerHTML='<button type="button" class="pictile"><canvas width="112" height="112"></canvas><b>'+code+'</b><span></span></button>'+
          '<button type="button" class="pictypes" hidden><b></b><span>改屬性</span></button>'+
          '<button type="button" class="picreset" aria-label="還原 '+code+'" hidden>還原</button>';
        block.append(wrapper);
        const btn=wrapper.firstElementChild;
        btn.onclick=()=>{target=code;picker.value='';picker.click()};
        const edit=wrapper.querySelector('.pictypes');
        edit.onclick=()=>editTypes(code,edit);
        wrapper.lastElementChild.onclick=()=>change(code,null);
        update(code);
      });
    });
  }
  function open(){
    window.dialog('匯入圖片',
      '<div id="picbox"><button type="button" id="picpack">匯入 ZIP 圖包</button>'+
      '<div id="packnote" role="status">選擇 27 張圖包，免解壓。圖片只留在這台裝置。</div>'+
      '<div id="pictabs" role="group" aria-label="角色類別">'+
      names.map(label=>'<button type="button">'+label+'</button>').join('')+
      '</div><div id="picpages" role="group" aria-label="欄位分頁"></div>'+
      '<div class="pictools"><div><div id="pichint"></div><div id="picstatus" role="status"></div></div>'+
      '<button id="picbulk" type="button">批次匯入</button></div>'+
      '<div id="piclist"></div><div class="picinfo">批次匯入會依檔名換圖，例如 H1-1_燈尾狸.png。<br>支援 PNG、JPG、WebP，建議用透明 PNG。</div></div>','picpanel');
    if(supplied.size){
      const sw=document.createElement('button');sw.id='artSwitch';
      const label=()=>sw.textContent=window.save.practice===false?'用試裝圖（11 張）':'切回原創夥伴';
      label();sw.onclick=()=>{window.save.practice=window.save.practice===false;window.persist();label();render();window.refreshHero?.()};
      document.getElementById('picbox').prepend(sw);
    }
    document.getElementById('picpack').onclick=()=>{packInput.value='';packInput.click()};
    document.getElementById('picbulk').onclick=()=>{multi.value='';multi.click()};
    document.querySelectorAll('#pictabs button').forEach((btn,i)=>btn.onclick=()=>{
      active=i;render();document.getElementById('panel').scrollTop=0;
    });
    render();
  }
  picker.addEventListener('change',()=>{
    const file=picker.files?.[0];
    if(file)change(target,file);
    picker.value='';
  });
  window.Pics={open,get,name,types,ready:load()};
  if(location.hash==='#pack')window.Pics.ready.then(()=>{
    if([...pics.keys()].filter(k=>launch.test(k)).length<27&&document.getElementById('overlay').hidden&&
       !document.getElementById('home').hidden)open();
  });
})();
