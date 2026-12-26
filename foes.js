// Hand-drawn half-sprites. The light rim and the outside contour stay one pixel thick.
(() => {
  'use strict';
  const cache = [];
  const ink = '#150f29';
  function make(kind, frame) {
    const n = kind === 4 ? 56 : 24, half = n / 2;
    const rows = Array.from({length:n},()=>Array(n).fill(null));
    let palette;
    const colors = p => palette={x:ink,w:'#fff9e8',...p};
    function stamp(x, y, pixels, mirror=true) {
      pixels.forEach((row, j) => {
        for (let i=0; i<row.length; i++) {
          const c=palette[row[i]];
          if (!c) continue;
          rows[y+j][x+i]=c;
          if (mirror) rows[y+j][n-1-x-i]=c;
        }
      });
    }
    if (kind===0) {
      colors({p:'#f6d7ff',h:'#dba7ff',l:'#b17afb',m:'#8647db',d:'#532aa3',s:'#361964',g:'#ffce56',r:'#ff7076'});
      // Horns, crown and cheeks.
      stamp(0,1+frame,[
        '....p',
        '....hh',
        '....hml',
        '....hmd.lhpp',
        '....hmhlhlll',
        '...phllmlmmm',
        '...hlmlmmmmm',
        '..plmmmmmmmm',
        '..hmmdsddmmm',
        '..lmdxxxsddd',
        '..lmsrwwxxss',
        '..lds.gwgxxx',
        '...dsxxrgxxs',
        '...mdsxssxxx',
        '...lmdssxxpp',
        '....lmdsxxsm',
        '....hlmddddd',
        '....phllmmmm'
      ]);
      stamp(0,18,frame?[
        '....hlmmmlmd',
        '...phlllhlmm',
        '....dlhdddml',
        '..........dh'
      ]:[
        '....hllmmhlm',
        '...phlddhlmh',
        '...hl...dhhd',
        '...d.....dd'
      ]);
      stamp(1,12+frame,[
        '..p',
        '.phl',
        'pllm',
        'hmd',
        'ld'
      ]);
    } else if(kind===1) {
      colors({u:'#ffe29a',y:'#ffbe4d',o:'#ff8039',r:'#ed4738',d:'#ba2242',s:'#781638',p:'#471831',b:'#fc98a1'});
      // Hinged, scalloped wings.
      stamp(0,frame?9:1,frame?[
        '.....uo',
        '...uoor',
        '..orrrd',
        '.orrdsd',
        '.orsyod',
        '.rsyors',
        '.soords',
        '.rrssrs',
        '.rs..ds',
        '.s....s',
        '.s'
      ]:[
        '.uy',
        '.yoou',
        '.yrroo',
        '.ordrro',
        '.ordyoro',
        '.rdyorro',
        '.dyorrss',
        '.sorrdss',
        '.srrdsdd',
        '.srdssds',
        '.sd..ss',
        '.s'
      ]);
      stamp(0,3+frame,[
        '......u',
        '......oo',
        '......orr..y',
        '......rproyr',
        '......dbrorr',
        '......ssoorr',
        '.....yordrrr',
        '.....orxssdr',
        '.....rdxwuxs',
        '.....dsxwwwx',
        '......sxyyux',
        '......rdxxxx',
        '.......drwxx',
        '.......sryxx',
        '........sroo',
        '........dssd',
        '........y..s'
      ]);
    } else if (kind===2) {
      colors({u:'#ffdeed',h:'#ff98c2',p:'#ff5e91',r:'#df326e',d:'#9f235d',s:'#571f50',g:'#ffb54e',y:'#ffeb8e',t:'#58fce7',a:'#268393',l:'#9250cd',v:'#64339f',b:'#402568'});
      stamp(0,1+frame,[
        '.........uhh',
        '.......uhhpp',
        '......uhpppp',
        '.....uhppyww',
        '....uhpppwwy',
        '....hppppryg',
        '...uhwyppprr',
        '..uhgwwppppr',
        '..hppgprrrrd',
        '.uhprrrddddd',
        '.prddddsssss',
        '..dsxxssssxx',
        '.....sxywwxx',
        '.....bxtttxx',
        '.....vlxxxxs',
        '......lgyygt',
        '.....lbvllvy'
      ]);
      stamp(0,18+frame,[
        '....lvbvlvvb',
        '....vbvvbbvv'
      ]);
      stamp(6,20-frame,['bvb','yyy','ggg'],false);
      stamp(15,19+frame,['bvb','yyy','ggg'],false);
      // Crescent wand.
      stamp(17,9+frame,[
        '...t',
        '..twt',
        '.gtwtg',
        '.gaatg',
        '..ygy',
        '...g',
        '.vgy',
        '.lyy',
        '..g',
        '..g',
        '..s'
      ],false);
    } else if(kind===3) {
      colors({p:'#dbf7ff',h:'#9fd8f8',m:'#6892bf',d:'#415d92',s:'#2c3863',y:'#ffe59a',g:'#efa53f',o:'#bd6527',r:'#ff5f63',a:'#ffa594',b:'#9a3955',t:'#835da7'});
      stamp(0,1+frame,[
        '.........phh',
        '...p....phmm',
        '..phm..phmds',
        '..habmpmmdsy',
        '..mbsmmmdsyg',
        '...shmmdsygo',
        '..phmhmdsygo',
        '..hygmhmdsgo',
        '..mgodshmdss',
        '..dsxxsxshmd',
        '..sxrwwrxsmh',
        '..sxxrrxxsds',
        '...dssxxbaaa',
        '...mdssbarrr',
        '....dsxbrrxr',
        '....sxsbrrxr',
        '....dssxbrrr',
        '.....dssxbbb'
      ]);
      stamp(0,11+frame,[
        '.w',
        '.ww',
        '.yw',
        '.yww',
        '.gyww',
        '..gywww',
        '...ggyyg'
      ]);
      stamp(5,19-frame,['ddsm','dssm','ssmm','ssds'],false);
      stamp(15,18+frame,['msdd','mssd','mmss','sdss'],false);
    } else {
      colors({v:'#ae6df3',l:'#8449d3',m:'#5a2b9b',d:'#381b6c',s:'#251643',p:'#ff4c98',r:'#ac255e',h:'#ffb1c8',u:'#fff9c7',y:'#ffdf74',g:'#f8a43c',o:'#c8622f',b:'#832e44',t:'#e695ff'});
      // Antlers grow into a crown.
      stamp(0,1+frame,[
        '..............u',
        '.............uy',
        '.............ug',
        '.....u.......yg',
        '.....y.......yg',
        '.....y......uyg.....y',
        '.....yg.....yg......yg',
        '.....yg....uyg.....uyg',
        '.....uyg...yg......yg',
        '......uyg..yg.....yg',
        '.......uygoyg....yg',
        '........uyyygo..yg',
        '.........oggoyyyygo',
        '...........boyyggo',
        '.............oyygo',
        '..............oyygo',
        '...............oyygo',
        '................ogggo'
      ]);
      stamp(0,13+frame,[
        '....t.........v......v.....p',
        '....v..........v....vl....ph',
        '....vl.........vl...lv...phw',
        '....vl.........vml.lvld..rph',
        '.....vl......vvllmlvmdll..rp',
        '.....vlm......vlmmlmddlvv..r',
        '.....vllm.....vlldmdddlvlll',
        '......vlllm....vlddymdlmlllm',
        '.......vlllllm..mlsygmdmmmm',
        '.........lmllmlmmldoogldmdmm',
        '..........dlllmmmlmmdmmmdllm',
        '...........dmmmlmmdlmddllmlm',
        '............dmlmmmmdlllmlllm',
        '............mmlmmllmlmmmlmmd',
        '...........mlmdddmlmmddlmmds',
        '..........lmllddmmmlmddmmmds',
        '.........vllmmsddmmmddldsdds',
        '........vmmmdsdssdsdssslmmds',
        '.......vmdddssddsssdmmlmlmds',
        '......vlmmds..sdsssdmdllmmds',
        '......vmds.....sdddssdsmlmds',
        '.....vmms.....mlmddsssdsdds',
        '....vmm......mldmmdsssdddds'
      ]);
      // Tattered mantle.
      stamp(0,36,[
        '.............vlmmmmdsssddsmv',
        '............vlmmlmmdssddsmpw',
        '...........vlmmlmmdssdsdsmph',
        '...........vmmddmdssdssdsmrp',
        '..........vlmdddssdmssdsmmsr',
        '..........vlmd..sdldssdsdmls',
        '.........vlmd..slldssmmdsdlm',
        '.........vmd..slmdsdlmmmdsmv',
        '.........vd...mmdsdlmdmmlsdv',
        '.........d...mmdsdlmdsdmmlsm',
        '............vmdsdvmdsssdmmls',
        '............vds.vmds...ddmlm',
        '...........vds..mds....sdmlm',
        '...........d...vms.....sdmdm',
        '...............vd.....smdsdl',
        '...............d......mds.dl',
        '.....................md...dv',
        '.....................d....v'
      ]);
      // Gilded mask, diamond crest and eyes.
      stamp(0,13+frame,[
        '...........................u',
        '..........................uy',
        '.........................uyg',
        '.............u..........uygo',
        '.............yu........uygop',
        '.............uyyu.....uygoph',
        '..............uyguy..uygophw',
        '..............gyygyyuuygorph',
        '...............oyygyyyygobrp',
        '...............guyyggyyygobr',
        '................ogygggyyygoo',
        '...............ybugggogyyygb',
        '..............yggbxxxsoygyyg',
        '..............ygbbxppxxsgyyg',
        '.............ugobxxphwpxxgyy',
        '.............ygooxxrpwhpxxyy',
        '............uyooyobxxrppxsyg',
        '............go.oyygobxxxxoyg',
        '...........go..oygyygobbbgyg',
        '...........g...ogboggygooyyg',
        '...............og..ogygggygo',
        '...............o....oybogygb',
        '....................og..ogyb',
        '....................o...ogyb',
        '.........................ogb',
        '..........................og',
        '...........................o'
      ]);
      // Detached claws with embedded pink gems.
      stamp(0,30-frame*3,[
        '.....t',
        '.....vl..v',
        '....vlml.vm',
        '...vlllmlvl',
        '..vlmlmllllm',
        '..vlmddmlmmd',
        '.vlmdspdsmds',
        '.vmdsphpsdsd',
        '.lmmdrpdsdsm',
        '.mlmddsdmmml',
        '.dmmllmmlldm',
        '.sgbmmllmgds',
        '.uyb.sgmmgyb',
        '.yg..ygb.uyg',
        '.yg..uyg..uy',
        '..y...yg...y',
        '.......y'
      ]);
    }

    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=n;
    const ctx=canvas.getContext('2d');
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      const line=rows[y];
      if(line[x]) ctx.fillStyle=line[x];
      else if(line[x-1]||line[x+1]||rows[y-1]?.[x]||rows[y+1]?.[x]) ctx.fillStyle=ink;
      else continue;
      ctx.fillRect(x,y,1,1);
    }
    return canvas;
  }
  window.foeSprite=(kind, frame=0)=>{
    const f=frame&1, i=kind*2+f;
    return cache[i] || (cache[i]=make(kind,f));
  };
})();
