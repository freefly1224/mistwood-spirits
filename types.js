window.Types=(()=>{
const names=["一般","火","水","電","草","冰","格鬥","毒","地面","飛行","超能力","蟲","岩石","幽靈","龍","惡","鋼","妖精"];
const tbl=[[1,1,1,1,1,1,1,1,1,1,1,1,0.5,0,1,1,0.5,1],[1,0.5,0.5,1,2,2,1,1,1,1,1,2,0.5,1,0.5,1,2,1],[1,2,0.5,1,0.5,1,1,1,2,1,1,1,2,1,0.5,1,1,1],[1,1,2,0.5,0.5,1,1,1,0,2,1,1,1,1,0.5,1,1,1],[1,0.5,2,1,0.5,1,1,0.5,2,0.5,1,0.5,2,1,0.5,1,0.5,1],[1,0.5,0.5,1,2,0.5,1,1,2,2,1,1,1,1,2,1,0.5,1],[2,1,1,1,1,2,1,0.5,1,0.5,0.5,0.5,2,0,1,2,2,0.5],[1,1,1,1,2,1,1,0.5,0.5,1,1,1,0.5,0.5,1,1,0,2],[1,2,1,2,0.5,1,1,2,1,0,1,0.5,2,1,1,1,2,1],[1,1,1,0.5,2,1,2,1,1,1,1,2,0.5,1,1,1,0.5,1],[1,1,1,1,1,1,2,2,1,1,0.5,1,1,1,1,0,0.5,1],[1,0.5,1,1,2,1,0.5,0.5,1,0.5,2,1,1,0.5,1,2,0.5,0.5],[1,2,1,1,1,2,0.5,1,0.5,2,1,2,1,1,1,1,0.5,1],[0,1,1,1,1,1,1,1,1,1,2,1,1,2,1,0.5,1,1],[1,1,1,1,1,1,1,1,1,1,1,1,1,1,2,1,0.5,0],[1,1,1,1,1,1,0.5,1,1,1,2,1,1,2,1,0.5,1,0.5],[1,0.5,0.5,0.5,1,2,1,1,1,1,1,1,2,1,1,1,0.5,2],[1,0.5,1,1,1,1,2,0.5,1,1,1,1,1,1,2,2,0.5,1]];
const base={"H1-1":[1],"H1-2":[1],"H1-3":[1,9],"H2-1":[2],"H2-2":[2],"H2-3":[2],"H3-1":[4,7],"H3-2":[4,7],"H3-3":[4,7],"H4-1":[1],"H4-2":[1],"H4-3":[1],"H5-1":[2],"H5-2":[2],"H5-3":[2],"H6-1":[4],"H6-2":[4],"H6-3":[4],"H7-1":[1],"H7-2":[1,6],"H7-3":[1,6],"H8-1":[2],"H8-2":[2,8],"H8-3":[2,8],"H9-1":[4],"H9-2":[4],"H9-3":[4],"M1-A":[0],"M1-B":[0],"M1-C":[0],"M1-D":[15],"M1-E":[0],"M1-F":[6],"M1-G":[8],"M1-H":[7],"M1-I":[7],"M1-J":[1],"M1-K":[1],"M1-L":[0],"M1-M":[3],"M1-N":[15,1],"M1-O":[0],"M2-A":[7,9],"M2-B":[0,9],"M2-C":[0,9],"M2-D":[0,9],"M2-E":[11,9],"M2-F":[11,7],"M2-G":[11,9],"M2-H":[0,9],"M2-I":[11,9],"M2-J":[11,9],"M2-K":[15,9],"M2-L":[2,9],"M2-M":[0,9],"M2-N":[11,9],"M2-O":[11,7],"M3-A":[4,7],"M3-B":[11,4],"M3-C":[4],"M3-D":[4,7],"M3-E":[4,10],"M3-F":[4],"M3-G":[4,9],"M3-H":[4],"M3-I":[4],"M3-J":[2,4],"M3-K":[4],"M3-L":[4,7],"M3-M":[4,7],"M3-N":[4,7],"M3-O":[4,6],"M4-A":[12,8],"M4-B":[8,12],"M4-C":[16,12],"M4-D":[12,8],"M4-E":[8,12],"M4-F":[12,2],"M4-G":[12,2],"M4-H":[11,12],"M4-I":[11],"M4-J":[12,8],"M4-K":[12,8],"M4-L":[8],"M4-M":[12],"M4-N":[12,10],"M4-O":[12,10],"E-A":[12,8],"E-B":[13,7],"E-C":[0],"E-D":[0],"E-E":[2,9],"E-F":[14,9],"E-G":[11,16],"E-H":[11,6],"E-I":[12,15],"E-J":[10,17],"E-K":[14,9],"E-L":[16,10],"B-A":[1,9],"B-B":[5,9],"B-C":[3,9],"B-D":[1],"B-E":[2],"B-F":[3],"B-G":[8],"B-H":[2],"B-I":[14,9]};
// Only the three starting and three reserve attack rows participate.
// Defending types remain independent and may be dual-type.
const main=Object.freeze([1,5,4]), backup=Object.freeze([2,3,12]);
const attacks=Object.freeze([...main,...backup]);
function mult(a,list=[],boss=false){
  if(!attacks.includes(a)||!Array.isArray(list))return 1;
  let n=1;
  for(const t of list)n*=tbl[a][t]??1;
  if(!boss)return n;
  return n===0?.25:Math.max(.5,Math.min(3,n));
}
function label(n,boss=false){
  if(boss&&n===.25)return '被擋住了，換個屬性！';
  return n===0?'無效':n<1?'不太有效':n>1?'有效！':'';
}
function open(){
  const options=ids=>ids.map(i=>'<option value="'+i+'">'+names[i]+'</option>').join('');
  const def=options(names.map((_,i)=>i));
  dialog('屬性研究所',
    '<div class="line"><div><b>備用屬性</b><small>點戰鬥右下角的屬性鍵，或按 Q 切換。</small></div><select aria-label="備用屬性" id="reserve">'+options(backup)+'</select></div>'+
    '<div class="match"><label>我的招式<select id="atk">'+options(attacks)+'</select></label><label>對手屬性<select id="def1">'+def+'</select></label><label>另一屬性<select id="def2"><option value="-1">無</option>'+def+'</select></label></div>'+
    '<div id="res" class="center" aria-live="polite"></div><p>遇到打不動的對手，試試換招！首領有護甲，就算被擋住還是能打掉一點血。</p>');
  const a=$('atk'),d=$('def1'),f=$('def2'),s=$('reserve');
  const family=(window.chosen||0)%3;
  a.value=main[family];d.value=[4,1,2][family];f.value=[7,9,-1][family];
  s.value=backup.includes(window.save.alt[family])?window.save.alt[family]:backup[family];
  s.onchange=()=>{window.save.alt[family]=+s.value;persist();toast('備用屬性已改為'+names[+s.value]+'系')};
  function calc(){
    if(d.value===f.value)f.value='-1';
    const list=[+d.value,...(+f.value<0?[]:[+f.value])];
    const n=mult(+a.value,list),good=attacks.filter(i=>mult(i,list)>1);
    $('res').innerHTML='<div class="income">'+names[a.value]+' 打 '+list.map(i=>names[i]).join('／')+'　'+(label(n)||'一般命中')+'</div>'+
      (good.length?'<div class="chips">'+good.map(i=>'<span>'+names[i]+'系有效！</span>').join('')+'</div>':'');
  }
  a.onchange=d.onchange=f.onchange=calc;calc();
}
return {names,main,backup,attacks,mult,label,show:label,open,defaults:code=>base[code]?.slice()||[0]};
})();
