'use strict';
/* =================================================================
   ほしぞらさんぽ — 画面の描画と操作
   読み込み順: astro.js（天文計算）→ data.js（星座・解説）→ catalog.js（実在の星）→ text.js（文言）→ この main.js
   英語版（en/index.html、<html lang="en">）も同じこのファイルで動く。文言は text.js の TEXT.en
   ================================================================= */
const clamp = (v,a,b)=>Math.min(b,Math.max(a,v));
const lerp  = (a,b,t)=>a+(b-a)*t;
const smooth= (a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
const $ = id=>document.getElementById(id);
const plateTitle = document.querySelector('#plate h1');
const EN = document.documentElement.lang==='en';
const ROOT = EN?'../':'./';            // 英語版は en/ に置くので、図鑑・sw.js はひとつ上
const LISTED = EN?LOCS_WORLD:LOCS;     // 選べる場所（古典の空の場所は、日本語版だけ別の見出しで出す）
const PLACES = [...LISTED,...LOCS_OLD]; // 保存と URL の loc= で読む場所
const KEY = EN?'hzs_en_':'hzs_';       // 保存のキー（日英で別にする）

/* ---------------- 保存（使えない環境でも動くように） ---------------- */
function lsGet(k){ try{return localStorage.getItem(k);}catch(e){return null;} }
function lsSet(k,v){ try{localStorage.setItem(k,v);}catch(e){} }

/* ---------------- 星をならべる ----------------
   座標は読み込み時に今日の春分点へ歳差をかける。1887 年までの空では、その年の春分点にかけ直す（toEpoch） */
const precNow = precessor(Date.now());
let prec = precNow, epoch = 'now';
const TT = ms=>ms+OldSky.deltaT(ms);    // 太陽・月・惑星の位置を引く時刻。1888 年からは ms のまま
const stars = []; // {raRad,sinD,cosD,mag,bv,name,ly,con,conName,flag,twk,sx,sy,vis,alt}
function addStar(raH, decD, mag, bv, name, ly, con, conName, flag){
  const [ra,dec]=prec(raH*15*DEG, decD*DEG);
  stars.push({j:[raH*15*DEG,decD*DEG], raRad:ra, sinD:Math.sin(dec), cosD:Math.cos(dec), mag, bv:(bv==null?0.3:bv),
    name:name||'', ly:ly||0, con:con||null, conName:conName||'', flag:flag||'',
    twk:Math.random()*TAU, sx:0, sy:0, vis:false, alt:0});
  return stars.length-1;
}
CONS.forEach(c=>{ c.idx=c.ss.map(s=>addStar(s[0],s[1],s[2],s[3],s[4],s[5],c,'',s[6])); });
LONE.forEach(s=>addStar(s[0],s[1],s[2],s[3],s[4],s[5],null,s[6]));
(function addCatalog(){
  // 星座の星と重なるカタログの星は入れない（星団・星雲の印は実在の星と重ねたままにする）
  const near=Math.cos(0.2*DEG), known=stars.filter(s=>!s.flag).map(s=>
    [s.cosD*Math.cos(s.raRad), s.cosD*Math.sin(s.raRad), s.sinD]);
  for(let i=0;i<CATALOG.length;i+=4){
    const raH=CATALOG[i]/1000, decD=CATALOG[i+1]/100, mag=CATALOG[i+2]/100, bv=CATALOG[i+3]/100;
    const cd=Math.cos(decD*DEG), v=[cd*Math.cos(raH*15*DEG), cd*Math.sin(raH*15*DEG), Math.sin(decD*DEG)];
    if(mag<4.2 && known.some(k=>k[0]*v[0]+k[1]*v[1]+k[2]*v[2]>near)) continue;
    addStar(raH, decD, mag, bv);
  }
})();
/* 1054 年の超新星（客星。かに星雲の所）。明るさは「大如歳星」（木星ほど）から、宋史の「没」の 1056-04-06 まで下げる。出すのは古典の空の「1054年の超新星」の初めの日から */
const guest=stars[addStar(5+34/60+31.94/3600, 22+52.2/3600, -2, 0.3, '客星（1054年の超新星）')];
guest.from=OldSky.read('1054-05-20T00:00Z',0); guest.to=OldSky.read('1056-04-06T00:00Z',0);
/** 星座の中心（星の方向の平均） */
const conCenters=()=>CONS.forEach(c=>{
  let x=0,y=0,z=0;
  for(const i of c.idx){ const s=stars[i]; x+=s.cosD*Math.cos(s.raRad); y+=s.cosD*Math.sin(s.raRad); z+=s.sinD; }
  const n=Math.hypot(x,y,z); c.center={raRad:Math.atan2(y,x), sinD:z/n, cosD:Math.hypot(x,y)/n};
});
conCenters();
const MW_PTS = MW.map(m=>{ const [ra,dec]=prec(m[0]*15*DEG,m[1]*DEG); return {j:[m[0]*15*DEG,m[1]*DEG],raRad:ra,sinD:Math.sin(dec),cosD:Math.cos(dec),w:m[2],k:m[3]}; });
const DSO_PTS = DSO.map(d=>{ const [ra,dec]=prec(d.ra*15*DEG,d.dec*DEG); return {...d,j:[d.ra*15*DEG,d.dec*DEG],raRad:ra,sinD:Math.sin(dec),cosD:Math.cos(dec)}; });
const ASTER_PTS = ASTER.map(a=>({...a, pts:a.pts.map(p=>{ const [ra,dec]=prec(p[0]*15*DEG,p[1]*DEG); return {j:[p[0]*15*DEG,p[1]*DEG],raRad:ra,sinD:Math.sin(dec),cosD:Math.cos(dec)}; })}));
/** 星・天の川・星団・放射点を、その時刻の春分点にそろえる。1887 年までは 10 年ごと、1888 年からは今日のまま */
function toEpoch(ms){
  const e=OldSky.old(ms)?Math.floor(ms/315569520000):'now'; if(e===epoch) return;
  epoch=e; prec=e==='now'?precNow:precessor((e+0.5)*315569520000);
  for(const o of [...stars,...MW_PTS,...DSO_PTS,...ASTER_PTS.flatMap(a=>a.pts),...(radiant?[radiant]:[])]){
    const [ra,dec]=prec(...o.j); o.raRad=ra; o.sinD=Math.sin(dec); o.cosD=Math.cos(dec);
  }
  conCenters();
}

/* ---------------- 状態 ---------------- */
let loc = EN?defaultPlace():LOCS.find(l=>l.id==='tokyo');   // 日本語版は東京
let offsetMs=0, scrubBase=0, playing=false, scrubbing=false;
const SPEEDS=[60,600,3600]; let speedIdx=1;
let az0=180*DEG, alt0=32*DEG, fov=80;
let showLines=true, showNames=true, showAster=false, kids=false, red=false;
let selected=null;                     // 強調する星座
let quiz=null, quizSeq=0;              // {id,list,i,score,lockUntil,reveal}
let flash=null;                        // {x,y,ok,until}
let anim=null;                         // 視点の移動アニメーション
let radiant=null;                      // 流星群の放射点（look=radiant: で開いたときだけ）
let bodies=[];                         // この瞬間の太陽・月・惑星（画面座標つき）
const meteors=[]; let nextMeteor=performance.now()+9000;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 文言（text.js）。ひらがなモードで kana に無いものは ja を使う */
function T(k,...a){
  const v=EN?TEXT.en[k]:(kids&&k in TEXT.kana)?TEXT.kana[k]:TEXT.ja[k];
  return typeof v==='function'?v(...a):v;
}
/** 英語版の最初の場所: 端末のタイムゾーンと同じ都市。なければロンドン */
function defaultPlace(){
  let tz=''; try{ tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''; }catch(e){}
  return LOCS_WORLD.find(l=>l.tz===tz)||LOCS_WORLD.find(l=>l.id==='london');
}
/* 名前（日本語・ひらがな・英語） */
const placeName=l=>EN?(l.en||l.name):kids?(l.kana||l.name):l.name;
const conLabel=c=>EN?c.en:kids?c.kana+'ざ':c.jp;
const starLabel=s=>{ const b=s.name.split('（')[0]; return EN?(STAR_EN[b]||b):kids?b:s.name; };
const bodyLabel=info=>EN?info.en:kids?info.kana:info.jp;

/* ---------------- 時刻（その土地の時刻で表示する） ---------------- */
const fmtCache={};
function localParts(ms,tz){
  if(OldSky.old(ms)) return OldSky.parts(ms,loc.lon);   // 1887 年までは、選んでいる場所の地方平均時
  const f=fmtCache[tz]||(fmtCache[tz]=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'2-digit',
    day:'2-digit',hour:'2-digit',minute:'2-digit',weekday:'short',hourCycle:'h23'}));
  const o={}; for(const p of f.formatToParts(new Date(ms))) o[p.type]=p.value;
  return o;
}
const WEEK=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], YOBI='日月火水木金土';
const fmtEn={};
function fmt(ms){
  if(EN){
    if(OldSky.old(ms)){ const p=localParts(ms,loc.tz); return `${p.weekday}, ${MONTHS_EN[+p.month-1]} ${+p.day}, ${p.year}, ${clock12(p)}`; }
    const f=fmtEn[loc.tz]||(fmtEn[loc.tz]=new Intl.DateTimeFormat('en-US',{timeZone:loc.tz,weekday:'short',year:'numeric',
      month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}));
    return f.format(new Date(ms));
  }
  const p=localParts(ms,loc.tz);
  return `${p.year}/${p.month}/${p.day}（${YOBI[WEEK.indexOf(p.weekday)]}）${p.hour}:${p.minute}`;
}
/** その土地の「YYYY-MM-DDTHH:MM」（現地時刻）→ UNIX ミリ秒。夏時間の切りかわりも2回で合う */
function fromLocal(str){
  const o=OldSky.read(str,loc.lon); if(o!=null) return o;
  const want=Date.parse(str+'Z'); if(!isFinite(want)) return NaN;
  let ms=want;
  for(let i=0;i<2;i++){ const p=localParts(ms,loc.tz);
    const got=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute); ms+=want-got; }
  return ms;
}
/** その土地で次に「hh 時」になる時刻（すでに過ぎていれば翌日。backMin 分前までは今日とみなす） */
function nextLocalHour(ms,hh,backMin=0){
  const p=localParts(ms,loc.tz);
  let d=hh*60-(+p.hour*60 + +p.minute);
  if(d< -backMin) d+=1440;
  return ms - ms%60000 + d*60000;
}
const simNow=()=>Date.now()+offsetMs;

/* ---------------- 画面 ---------------- */
const cv=$('sky'), ctx=cv.getContext('2d');
let W=0,H=0,DPR=1;
function resize(){
  DPR=Math.min(2,window.devicePixelRatio||1);
  W=innerWidth; H=innerHeight;
  cv.width=Math.round(W*DPR); cv.height=Math.round(H*DPR);
  cv.style.width=W+'px'; cv.style.height=H+'px';
  ctx.setTransform(DPR,0,0,DPR,0,0);
}
addEventListener('resize',resize); resize();

function bvColor(bv){
  if(bv<-0.05) return '#a8c0ff';
  if(bv<0.2)  return '#d8e2ff';
  if(bv<0.5)  return '#f6f4ff';
  if(bv<0.9)  return '#fff2da';
  if(bv<1.4)  return '#ffd9a4';
  return '#ff9d68';
}
/** 焦点距離（px）。縦長・横長どちらでも見える範囲が偏らないよう、画面の縦横の相乗平均で決める */
function focal(){ return Math.sqrt(W*H)/(4*Math.tan(fov*DEG/4)); }
/** 地平線が画面の下から約2割の高さに来る視点の高度 */
function defaultAlt(){ return 2*Math.atan(0.32*H/(2*focal())); }
function faceDefault(){ az0=(loc.lat>=0?180:0)*DEG; alt0=defaultAlt(); }

/* 高度・方位 → 画面座標（ステレオ投影）。返り値 [x,y,cosc] */
function project(alt,az,f,sinA0,cosA0){
  const dA=az-az0, cA=Math.cos(alt), sA=Math.sin(alt), cd=Math.cos(dA);
  const cosc=sinA0*sA + cosA0*cA*cd;
  if(cosc<-0.2) return null;
  const k=2*f/(1+cosc);
  return [W/2 + k*cA*Math.sin(dA), H/2 - k*(sA*cosA0 - cA*cd*sinA0), cosc];
}
function mixc(a,b,t){ return `${Math.round(lerp(a[0],b[0],t))},${Math.round(lerp(a[1],b[1],t))},${Math.round(lerp(a[2],b[2],t))}`; }
function hexA(hex,a){
  const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16);
  return `rgba(${r},${g},${b},${clamp(a,0,1)})`;
}
const FONT_M=EN?'Georgia,"Times New Roman",serif':'"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif';
const FONT_S=EN?'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif':'"Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP",sans-serif';

/* ---------------- 描画 ---------------- */
let lastFrame=performance.now();
function render(now){
  if(W!==innerWidth||H!==innerHeight||W===0) resize();
  if(W===0||H===0){ requestAnimationFrame(render); return; }
  const dt=Math.min(100,now-lastFrame); lastFrame=now;
  suggestTick(now);
  if(playing && !scrubbing){ offsetMs+=dt*SPEEDS[speedIdx]; scrubBase=offsetMs; }
  stepAnim(now);

  const simMs=simNow(); toEpoch(simMs);
  const lst=lstRad(simMs,loc.lon);
  const sinLat=Math.sin(loc.lat*DEG), cosLat=Math.cos(loc.lat*DEG);
  const f=focal(), sinA0=Math.sin(alt0), cosA0=Math.cos(alt0);
  const toHz=(o)=>altAz(o.sinD,o.cosD,o.raRad,lst,sinLat,cosLat);
  const scale=0.8+f/Math.sqrt(W*H)*0.4;

  // 太陽・月・惑星
  const S=sun(TT(simMs));
  const [sAlt,sAz]=altAz(Math.sin(S.dec),Math.cos(S.dec),S.ra,lst,sinLat,cosLat);
  const sAltD=sAlt/DEG;
  const M=moon(TT(simMs));
  const near=M.illum<0.003?Eclipse.solar(loc,simMs):null;       // 太陽と月が近い（日食の前後）
  const shade=M.illum>0.997?Eclipse.lunar(loc,simMs):null;      // 月が地球の影に近い（月食の前後）
  const total=near&&sAltD>-1?1-smooth(0,0.002,near.rest):0;      // 皆既の間だけ、空を暗くして星を出す
  const dayF=smooth(-9,5,sAltD)*(1-0.7*total);           // 0 夜 → 1 昼
  const starF=Math.max(1-smooth(-9,-1,sAltD),0.4*total);       // 星の見えやすさ
  let [mAlt,mAz]=altAz(Math.sin(M.dec),Math.cos(M.dec),M.ra,lst,sinLat,cosLat);
  mAlt-=M.parallax*Math.cos(mAlt);          // 地表から見る月は少し低い（視差）
  const lit=shade?1-0.97*Eclipse.area(shade.gap,shade.k):1;     // 月食で影に入っていない所
  const moonF=lit*M.illum*smooth(-2,10,mAlt/DEG)*(1-dayF);   // 月明かりの強さ
  bodies=[{id:'sun',alt:sAlt,az:sAz,mag:-26.7},{id:'moon',alt:mAlt,az:mAz,mag:-12*M.illum,M}];
  for(const id of PLANET_IDS){
    const p=planet(id,TT(simMs),prec);
    const [a,z]=altAz(Math.sin(p.dec),Math.cos(p.dec),p.ra,lst,sinLat,cosLat);
    bodies.push({id,alt:a,az:z,mag:p.mag,P:p});
  }

  // 空のグラデーション（高度に合わせる: 地平線付近が明るく、天頂が暗い）
  const yHor=H/2+2*f*Math.tan(alt0/2), yZen=H/2-2*f*Math.tan((Math.PI/2-alt0)/2);
  const zen=mixc([5+14*moonF,8+22*moonF,20+36*moonF],[96,160,215],dayF);
  const hor=mixc([13+18*moonF,23+26*moonF,49+34*moonF],[168,205,235],dayF);
  const g=ctx.createLinearGradient(0,yZen,0,Math.max(yHor,yZen+1));
  g.addColorStop(0,`rgb(${zen})`); g.addColorStop(1,`rgb(${hor})`);
  ctx.fillStyle=g; ctx.fillRect(0,0,W,H);

  // 朝焼け・夕焼け
  if(sAltD>-14 && sAltD<8){
    const p=project(Math.max(sAlt,0),sAz,f,sinA0,cosA0);
    if(p){
      const glow=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],Math.max(W,H)*0.6);
      const a=0.5*(1-Math.abs(sAltD)/14)*(1-dayF*0.4);
      glow.addColorStop(0,`rgba(255,150,80,${a})`); glow.addColorStop(1,'rgba(255,150,80,0)');
      ctx.fillStyle=glow; ctx.fillRect(0,0,W,H);
    }
  }

  // 天の川（月明かりで薄くなる）
  const mwF=starF*(1-0.7*moonF);
  if(mwF>0.05){
    ctx.save(); ctx.globalCompositeOperation='lighter';
    for(const m of MW_PTS){
      const [a,z]=toHz(m);
      if(a<-0.05) continue;
      const p=project(a,z,f,sinA0,cosA0); if(!p||p[2]<0.05) continue;
      const r=m.w*DEG*f*1.35;
      const mg=ctx.createRadialGradient(p[0],p[1],0,p[0],p[1],r);
      mg.addColorStop(0,`rgba(200,214,255,${0.055*m.k*mwF})`);
      mg.addColorStop(1,'rgba(200,214,255,0)');
      ctx.fillStyle=mg; ctx.beginPath(); ctx.arc(p[0],p[1],r,0,TAU); ctx.fill();
    }
    ctx.restore();
  }

  // 星の画面位置
  const guestOn=simMs>=guest.from&&simMs<guest.to;
  if(guestOn) guest.mag=lerp(-2,6,(simMs-guest.from)/(guest.to-guest.from));
  for(const s of stars){
    const [a,z]=toHz(s);
    s.alt=a;
    if(a<-0.01||(s===guest&&!guestOn)){ s.vis=false; continue; }
    const p=project(a,z,f,sinA0,cosA0);
    if(!p||p[0]<-60||p[0]>W+60||p[1]<-60||p[1]>H+60){ s.vis=false; continue; }
    s.vis=true; s.sx=p[0]; s.sy=p[1];
  }
  for(const b of bodies){
    const p=b.alt>-0.02?project(b.alt,b.az,f,sinA0,cosA0):null;
    b.vis=!!p; if(p){ b.sx=p[0]; b.sy=p[1]; }
  }

  // アンドロメダ銀河など
  if(starF>0.1){
    for(const d of DSO_PTS){
      const [a,z]=toHz(d);
      if(a<0) continue; const p=project(a,z,f,sinA0,cosA0); if(!p) continue;
      const r=d.r*DEG*f;
      ctx.save(); ctx.translate(p[0],p[1]); ctx.rotate(d.tilt); ctx.scale(1,0.45);
      const dg=ctx.createRadialGradient(0,0,0,0,0,r);
      dg.addColorStop(0,`rgba(224,225,255,${0.35*mwF})`); dg.addColorStop(1,'rgba(224,225,255,0)');
      ctx.fillStyle=dg; ctx.beginPath(); ctx.arc(0,0,r,0,TAU); ctx.fill(); ctx.restore();
      if(showNames && fov<70 && !quiz){
        ctx.fillStyle=`rgba(154,165,196,${0.8*starF})`; ctx.font='10px '+FONT_S;
        ctx.textAlign='left'; ctx.fillText(EN?d.en:kids?'アンドロメダぎんが':d.name, p[0]+r*0.5+4, p[1]-4);
      }
    }
  }

  // 星座線
  if(showLines && starF>0.05){
    for(const c of CONS){
      const hot=(selected===c)||(quiz&&quiz.reveal===c);
      ctx.strokeStyle=hot?`rgba(240,200,110,${0.9*starF})`:`rgba(127,212,232,${0.34*starF})`;
      ctx.lineWidth=hot?2:1;
      ctx.beginPath();
      for(const [a,b] of c.ln){
        const s1=stars[c.idx[a]], s2=stars[c.idx[b]];
        if(!s1.vis||!s2.vis) continue;
        ctx.moveTo(s1.sx,s1.sy); ctx.lineTo(s2.sx,s2.sy);
      }
      ctx.stroke();
    }
  }else if(quiz&&quiz.reveal){           // 星座線オフでもクイズの答えは見せる
    const c=quiz.reveal; ctx.strokeStyle=`rgba(240,200,110,${0.9*Math.max(starF,0.4)})`; ctx.lineWidth=2;
    ctx.beginPath();
    for(const [a,b] of c.ln){ const s1=stars[c.idx[a]], s2=stars[c.idx[b]];
      if(s1.vis&&s2.vis){ ctx.moveTo(s1.sx,s1.sy); ctx.lineTo(s2.sx,s2.sy); } }
    ctx.stroke();
  }

  // 大三角・大曲線
  if(showAster && starF>0.05){
    ctx.save(); ctx.setLineDash([6,6]);
    ctx.strokeStyle=`rgba(240,200,110,${0.65*starF})`; ctx.lineWidth=1.4;
    for(const a of ASTER_PTS){
      const ps=a.pts.map(pt=>{ const [al,z]=toHz(pt); return al>-0.05?project(al,z,f,sinA0,cosA0):null; });
      if(ps.some(p=>!p||p[2]<0.05)) continue;
      ctx.beginPath(); ctx.moveTo(ps[0][0],ps[0][1]);
      for(let i=1;i<ps.length;i++) ctx.lineTo(ps[i][0],ps[i][1]);
      if(a.close) ctx.closePath();
      ctx.stroke();
      const cx=ps.reduce((s,p)=>s+p[0],0)/ps.length, cy=ps.reduce((s,p)=>s+p[1],0)/ps.length;
      ctx.fillStyle=`rgba(240,200,110,${0.85*starF})`;
      ctx.font='12px '+FONT_M; ctx.textAlign='center';
      ctx.fillText(EN?a.en:kids?a.name.replace('夏の大三角','なつの だいさんかく').replace('冬の大三角','ふゆの だいさんかく').replace('春の大曲線','はるの だいきょくせん'):a.name,cx,cy);
    }
    ctx.restore();
  }

  // 星（月明かりがあると暗い星が見えにくくなる）
  const limitMag=Math.min(5.6, 5.1+(80-fov)*0.03) - 1.3*moonF;
  const t=now*0.001;
  for(const s of stars){
    if(!s.vis) continue;
    if(s.mag>limitMag && !s.flag) continue;
    let alpha=starF*clamp((limitMag+0.7-s.mag)/2.6,0.16,1);
    if(alpha<=0.01) continue;
    // 地平線近くは大気で暗くなる
    if(s.alt<12*DEG) alpha*=0.45+0.55*(s.alt/(12*DEG));
    const r=Math.max(0.7,(4.0-s.mag*0.66))*scale;
    if(!reduceMotion && s.mag<2.4) alpha*=0.82+0.18*Math.sin(t*(2.2+s.bv)+s.twk);
    const col=bvColor(s.bv);
    if(s.flag==='cl'){ drawGlow(s,0.9,'170,200,255',alpha*0.55*(1-0.6*moonF)); }
    else if(s.flag==='neb'){ drawGlow(s,0.6,'220,228,255',alpha*0.4*(1-0.6*moonF)); }
    else{
      if(s.mag<1.0){
        const gg=ctx.createRadialGradient(s.sx,s.sy,0,s.sx,s.sy,r*4.5);
        gg.addColorStop(0,hexA(col,alpha*0.5)); gg.addColorStop(1,hexA(col,0));
        ctx.fillStyle=gg; ctx.beginPath(); ctx.arc(s.sx,s.sy,r*4.5,0,TAU); ctx.fill();
      }
      ctx.fillStyle=hexA(col,alpha);
      ctx.beginPath(); ctx.arc(s.sx,s.sy,r,0,TAU); ctx.fill();
    }
  }

  // 惑星
  for(const b of bodies){
    if(!b.vis||!b.P) continue;
    const vis=b.mag<-3.5?Math.max(starF,1-dayF*0.6):starF;   // 金星は夕方の明るい空でも見える
    if(vis<0.05) continue;
    const info=BODY_INFO[b.id];
    const r=Math.max(2.2,(3.9-b.mag*0.55))*scale;
    const gg=ctx.createRadialGradient(b.sx,b.sy,0,b.sx,b.sy,r*4);
    gg.addColorStop(0,hexA(info.col,0.45*vis)); gg.addColorStop(1,hexA(info.col,0));
    ctx.fillStyle=gg; ctx.beginPath(); ctx.arc(b.sx,b.sy,r*4,0,TAU); ctx.fill();
    ctx.fillStyle=hexA(info.col,vis); ctx.beginPath(); ctx.arc(b.sx,b.sy,r,0,TAU); ctx.fill();
    if(b.id==='saturn'){
      ctx.strokeStyle=hexA(info.col,0.8*vis); ctx.lineWidth=1.2;
      ctx.beginPath(); ctx.ellipse(b.sx,b.sy,r*2.3,r*0.8,-0.35,0,TAU); ctx.stroke();
    }
  }

  // 太陽と月。日食の前後は 2 つを同じ倍率で描き、欠けの深さと向きを Eclipse.solar に合わせる
  const sb=bodies[0], mb=bodies[1];
  if(sb.vis) sb.r=Math.max(9,0.53*DEG*f*2);
  if(mb.vis) mb.r=Math.max(9,0.26*DEG*f*2.4);
  const joined=!!near&&sb.vis&&joinDiscs(sb,mb,near,f,sinA0,cosA0);
  if(sb.vis){
    const r=sb.r, a=joined?Math.sqrt(near.rest):1;
    const sg=ctx.createRadialGradient(sb.sx,sb.sy,0,sb.sx,sb.sy,r*5);
    sg.addColorStop(0,`rgba(255,244,214,${0.95*a})`); sg.addColorStop(0.25,`rgba(255,220,140,${0.5*a})`);
    sg.addColorStop(1,'rgba(255,220,140,0)');
    ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(sb.sx,sb.sy,r*5,0,TAU); ctx.fill();
    if(joined) drawMoon(mb,sAlt,sAz,f,sinA0,cosA0,dayF);
    ctx.fillStyle='#fff6dc'; ctx.beginPath(); ctx.arc(sb.sx,sb.sy,r,0,TAU); ctx.fill();
    if(joined&&near.mag>0) drawBite(sb,mb,total,dayF);
  }
  if(mb.vis&&!joined){ drawMoon(mb,sAlt,sAz,f,sinA0,cosA0,dayF,lit); if(shade) drawShadow(mb,shade,f,sinA0,cosA0); }

  if(!reduceMotion) drawMeteors(now,starF*(1-moonF*0.5));
  drawGround(f,dayF);

  // 名前
  if(radiant) radiant.boxes=[];
  const title=plateTitle.getBoundingClientRect();
  // 左上の題の字に掛かる名前は描かない。left は名前の左の端、y は字の下の線
  const onTitle=(label,left,y)=>left<title.right+4&&left+ctx.measureText(label).width>title.left-4&&y>title.top&&y-14<title.bottom;
  if(showNames && !quiz){
    if(starF>0.05){
      ctx.font=(kids?'15px ':'13px ')+FONT_M; ctx.textAlign='center';
      for(const c of CONS){
        let sx=0,sy=0,n=0;
        for(const i of c.idx){ const s=stars[i]; if(s.vis){sx+=s.sx;sy+=s.sy;n++;} }
        if(n<Math.max(2,c.idx.length*0.4)) continue;
        if(onTitle(conLabel(c), sx/n-ctx.measureText(conLabel(c)).width/2, sy/n-10)) continue;
        const hot=selected===c;
        ctx.fillStyle=hot?`rgba(240,200,110,${0.95*starF})`:`rgba(240,200,110,${0.62*starF})`;
        ctx.fillText(conLabel(c), sx/n, sy/n - 10);
        if(radiant) keepClear(conLabel(c), sx/n, sy/n - 10);
      }
      if(fov<62){
        ctx.font='10.5px '+FONT_S; ctx.textAlign='left';
        ctx.fillStyle=`rgba(232,236,247,${0.6*starF})`;
        for(const s of stars){
          if(!s.vis||!s.name||s.mag>2.3||s===guest) continue;
          const label=EN?starLabel(s).split(' (')[0]:s.name.split('（')[0];
          if(onTitle(label, s.sx+7, s.sy+3)) continue;
          ctx.fillText(label, s.sx+7, s.sy+3);
          if(radiant) keepClear(label, s.sx+7, s.sy+3);
        }
      }
    }
    ctx.font='12px '+FONT_S; ctx.textAlign='left';
    if(guest.vis&&starF>0.05){ ctx.fillStyle=`rgba(255,228,170,${0.9*starF})`; ctx.fillText(EN?STAR_EN['客星']:kids?'きゃくせい':guest.name, guest.sx+10, guest.sy+4); }
    for(const b of bodies){
      if(!b.vis||b.alt<0) continue;
      const lit=b.id==='sun'||b.id==='moon'||b.mag<-3.5;
      const a=lit?1:starF; if(a<0.05) continue;
      const info=BODY_INFO[b.id];
      ctx.fillStyle=dayF>0.5&&lit?'rgba(40,40,60,0.85)':`rgba(255,228,170,${0.9*a})`;
      const off=(b.r||6)+6;
      if(joined&&b===mb){ ctx.fillText(bodyLabel(info), sb.sx+sb.r+6, sb.sy+20); continue; }   // 日食の前後の「月」は「太陽」の下の行に
      ctx.fillText(bodyLabel(info), b.sx+off, b.sy+4);
      if(radiant) keepClear(bodyLabel(info), b.sx+off, b.sy+4);
    }
  }

  if(radiant) drawRadiant(f,sinA0,cosA0,dayF);
  drawDirections(f,sinA0,cosA0);
  drawFlash(now);
  updHud(simMs);
  requestAnimationFrame(render);
}

function drawGlow(s,sizeDeg,rgb,alpha){
  const r=sizeDeg*DEG*focal();
  const gg=ctx.createRadialGradient(s.sx,s.sy,0,s.sx,s.sy,r);
  gg.addColorStop(0,`rgba(${rgb},${alpha})`); gg.addColorStop(1,`rgba(${rgb},0)`);
  ctx.fillStyle=gg; ctx.beginPath(); ctx.arc(s.sx,s.sy,r,0,TAU); ctx.fill();
}

/* 高度・方位 → 地平座標の単位ベクトル（x=北, y=東, z=上） */
const hzVec=(alt,az)=>[Math.cos(alt)*Math.cos(az), Math.cos(alt)*Math.sin(az), Math.sin(alt)];
/** 太陽と月の丸が、絵の上で重なるほど近い時に、月を太陽と同じ倍率の大きさと離れ方に置き直す。遠ければ何もしない（false）
 *  離れている間は、太陽の丸の外に触れない所へ置く（丸は実際より大きいので、本当の間隔では欠けて見えてしまう） */
function joinDiscs(sb,mb,e,f,sinA0,cosA0){
  const s=project(...e.sun,f,sinA0,cosA0), m=project(...e.moon,f,sinA0,cosA0); if(!s||!m) return false;
  const dx=m[0]-s[0], dy=m[1]-s[1], d=Math.hypot(dx,dy)||1e-6, r0=Math.max(9,0.26*DEG*f*2.4), R=sb.r; if(d>=R+r0) return false;
  const touch=1+e.k, thin=e.k>1&&e.gap>e.k-1?touch-1.96:0, far=Math.max(d,(e.mag>0?Math.max(e.gap,thin):touch*1.05)*R);   // thin: 皆既にならない細い太陽を、消えない太さ（直径の 2%）で残す
  mb.r=lerp(R*e.k,r0,smooth(touch*d/e.gap,R+r0,d)); mb.sx=sb.sx+dx/d*far; mb.sy=sb.sy+dy/d*far; mb.vis=true;
  return true;
}
/** 日食で月に隠れた所を、空の色で抜く。皆既の間は、黒い月のまわりにコロナ */
function drawBite(sb,mb,total,dayF){
  if(total>0){
    const c=ctx.createRadialGradient(mb.sx,mb.sy,mb.r*0.9,mb.sx,mb.sy,mb.r*3.2);
    c.addColorStop(0,`rgba(240,244,255,${0.9*total})`); c.addColorStop(0.3,`rgba(220,230,255,${0.35*total})`); c.addColorStop(1,'rgba(220,230,255,0)');
    ctx.fillStyle=c; ctx.beginPath(); ctx.arc(mb.sx,mb.sy,mb.r*3.2,0,TAU); ctx.fill();
  }
  ctx.save(); ctx.beginPath(); ctx.arc(sb.sx,sb.sy,sb.r+0.5,0,TAU); ctx.clip();
  ctx.fillStyle=`rgb(${mixc([16,22,42],[64,104,150],dayF*(1-total))})`; ctx.beginPath(); ctx.arc(mb.sx,mb.sy,mb.r,0,TAU); ctx.fill(); ctx.restore();
  if(total>0){ ctx.fillStyle=`rgba(16,22,42,${total})`; ctx.beginPath(); ctx.arc(mb.sx,mb.sy,mb.r,0,TAU); ctx.fill(); }
}
/** 月食の地球の影。本影は、部分食の間は暗い灰色、皆既に近づくと赤銅色。まわりの半影は薄い */
function drawShadow(mb,e,f,sinA0,cosA0){
  if(e.gap>=1+e.half) return;
  const m=project(...e.moon,f,sinA0,cosA0), a=project(...e.axis,f,sinA0,cosA0); if(!m||!a) return;
  const r=mb.r, d=Math.hypot(a[0]-m[0],a[1]-m[1])||1e-6, x=mb.sx+(a[0]-m[0])/d*e.gap*r, y=mb.sy+(a[1]-m[1])/d*e.gap*r, red=smooth(0.75,1.02,e.mag);
  ctx.save(); ctx.beginPath(); ctx.arc(mb.sx,mb.sy,r+0.5,0,TAU); ctx.clip();
  const p=ctx.createRadialGradient(x,y,e.k*r,x,y,e.half*r); p.addColorStop(0,'rgba(40,36,44,0.45)'); p.addColorStop(1,'rgba(40,36,44,0)');
  ctx.fillStyle=p; ctx.beginPath(); ctx.arc(x,y,e.half*r,0,TAU); ctx.fill();
  const u=ctx.createRadialGradient(x,y,0,x,y,e.k*r); u.addColorStop(0,`rgb(${mixc([40,30,38],[120,44,28],red)})`); u.addColorStop(1,`rgb(${mixc([66,54,62],[196,98,62],red)})`);
  ctx.fillStyle=u; ctx.beginPath(); ctx.arc(x,y,e.k*r,0,TAU); ctx.fill(); ctx.restore();
}
/** 月: 太陽のある向きが光る。満ち欠けの形は光っている割合 illum で決まる */
function drawMoon(mb,sAlt,sAz,f,sinA0,cosA0,dayF,lit=1){
  const M=mb.M, r=mb.r, x=mb.sx, y=mb.sy;
  // 画面上で太陽のある向き: 月から太陽へ少しだけ進んだ点を投影して角度を求める
  const m=hzVec(mb.alt,mb.az), s=hzVec(sAlt,sAz), d=m[0]*s[0]+m[1]*s[1]+m[2]*s[2];
  let tv=[s[0]-d*m[0],s[1]-d*m[1],s[2]-d*m[2]]; const tl=Math.hypot(...tv)||1;
  const q=[m[0]+0.02*tv[0]/tl, m[1]+0.02*tv[1]/tl, m[2]+0.02*tv[2]/tl];
  const qp=project(Math.asin(q[2]/Math.hypot(...q)),Math.atan2(q[1],q[0]),f,sinA0,cosA0);
  const ang=qp?Math.atan2(qp[1]-y,qp[0]-x):0;
  const k=M.illum;
  // ぼんやりした光
  const gl=ctx.createRadialGradient(x,y,r*0.8,x,y,r*6);
  gl.addColorStop(0,`rgba(235,238,255,${0.28*k*lit*(1-dayF*0.7)})`); gl.addColorStop(1,'rgba(235,238,255,0)');
  ctx.fillStyle=gl; ctx.beginPath(); ctx.arc(x,y,r*6,0,TAU); ctx.fill();
  ctx.save(); ctx.translate(x,y); ctx.rotate(ang);
  // 影の部分（地球照でうっすら見える）
  ctx.fillStyle=`rgba(70,78,100,${0.55*(1-dayF*0.6)})`;
  ctx.beginPath(); ctx.arc(0,0,r,0,TAU); ctx.fill();
  // 光っている部分: 太陽側の半円 ± 明暗の境目の楕円
  ctx.fillStyle='#f4f1e4';
  ctx.beginPath(); ctx.moveTo(0,-r); ctx.arc(0,0,r,-Math.PI/2,Math.PI/2);
  const ex=Math.abs(1-2*k)*r;
  if(k<0.5) ctx.ellipse(0,0,ex,r,0,Math.PI/2,-Math.PI/2,true);
  else ctx.ellipse(0,0,ex,r,0,Math.PI/2,Math.PI*1.5,false);
  ctx.fill();
  ctx.restore();
}

/** 地面。地平線はステレオ投影では円になる: 中心 (W/2, H/2 − f(1−t²)/t)、半径 f(1+t²)/|t|、t = tan(視点の高度/2) */
function drawGround(f,dayF){
  const t=Math.tan(alt0/2);
  const ground=`rgb(${mixc([5,8,16],[46,58,54],dayF)})`;
  const edge=`rgba(127,212,232,${lerp(0.45,0.2,dayF)})`;
  ctx.save();
  ctx.fillStyle=ground; ctx.strokeStyle=edge; ctx.lineWidth=1.5;
  ctx.shadowColor='rgba(127,212,232,0.55)';
  const r=Math.abs(t)>1e-4?f*(1+t*t)/Math.abs(t):Infinity;
  if(r>2e5){                              // ほぼ真横を見ている: 地平線はほぼ直線
    const yh=H/2+2*f*t;
    ctx.fillRect(0,yh,W,H-yh);
    ctx.shadowBlur=10; ctx.beginPath(); ctx.moveTo(0,yh); ctx.lineTo(W,yh); ctx.stroke();
  }else{
    const cx=W/2, cy=H/2-f*(1-t*t)/t;
    ctx.beginPath();
    if(t>0){ ctx.rect(0,0,W,H); ctx.arc(cx,cy,r,0,TAU); ctx.fill('evenodd'); }   // 上を向いている: 円の外が地面
    else { ctx.arc(cx,cy,r,0,TAU); ctx.fill(); }                                 // 下を向いている: 円の中が地面
    ctx.shadowBlur=10; ctx.beginPath(); ctx.arc(cx,cy,r,0,TAU); ctx.stroke();
  }
  ctx.restore();
}
function drawDirections(f,sinA0,cosA0){
  const names=T('dirs');
  ctx.textAlign='center';
  for(let i=0;i<8;i++){
    const label=names[i], azd=i*45;
    if(!label) continue;
    const p=project(-3*DEG,azd*DEG,f,sinA0,cosA0);
    if(!p||p[2]<0.05) continue;
    const main=azd%90===0;
    ctx.font=(main?'600 15px ':'11px ')+FONT_M;
    ctx.fillStyle=main?'rgba(240,200,110,0.9)':'rgba(154,165,196,0.75)';
    ctx.fillText(label,p[0],p[1]+5);
  }
}

/* ---------------- 流星群の放射点（look=radiant: で開いたときだけ） ---------------- */
/** 放射点を持つ。赤経・赤緯（J2000、度）が data.js の流星群と同じなら、その名前を使う */
function setRadiant(ra,dec){
  const [r,d]=prec(ra*DEG,dec*DEG), near=(a,b)=>Math.abs(a-b)<0.01;
  const shower=Object.values(METEOR_SHOWERS).find(s=>near(s.radiant[0],ra)&&near(s.radiant[1],dec))||null;
  const el=document.createElement('div'); el.id='pRadiant';
  document.querySelector('#plate .sub').after(el);
  radiant={j:[ra*DEG,dec*DEG],raRad:r,sinD:Math.sin(d),cosD:Math.cos(d),shower,el,boxes:[],side:0};
}
const radiantLabel=()=>T('radiant',radiant.shower&&(EN?radiant.shower.en:kids?radiant.shower.kana:radiant.shower.name));
function radiantAltAz(ms){
  return altAz(radiant.sinD,radiant.cosD,radiant.raRad,lstRad(ms,loc.lon),Math.sin(loc.lat*DEG),Math.cos(loc.lat*DEG));
}
function faceRadiant(ms){ const [a,z]=radiantAltAz(ms); az0=z; alt0=clamp(a,defaultAlt()*0.8,70*DEG); }
/** 次に地平線（高度 0。大気の屈折は入れない）から昇る時刻。1 日のうちに昇り沈みする場所でだけ使う */
function radiantRise(ms){
  const H0=-Math.acos(-Math.tan(loc.lat*DEG)*radiant.sinD/radiant.cosD);
  return ms+norm(H0-(lstRad(ms,loc.lon)-radiant.raRad))/TAU*86400000/1.00273790935;   // 恒星時は 1 日に 1.0027… 回まわる
}
/** 昇る時刻の字と、日が替わるか。分は切り上げる（その時刻に合わせると、もう昇っている） */
function radiantRiseText(ms){
  const at=Math.ceil(radiantRise(ms)/60000)*60000, a=localParts(at,loc.tz);
  return [EN?`${+a.hour%12||12}:${a.minute} ${+a.hour<12?'AM':'PM'}`:`${+a.hour}:${a.minute}`,a.day!==localParts(ms,loc.tz).day];
}
/** 地平線の下にあるときの 1 行。地平線の上なら空 */
function radiantNote(ms){
  if(radiantAltAz(ms)[0]>=0) return '';
  if(Math.asin(radiant.sinD)/DEG*(loc.lat<0?-1:1)<=Math.abs(loc.lat)-90) return T('radiantNever',radiantLabel());
  // 時角がマイナス（いちばん低い所を過ぎた後）なら、これから昇る
  return T(Math.sin(lstRad(ms,loc.lon)-radiant.raRad)<0?'radiantYet':'radiantBelow',radiantLabel(),...radiantRiseText(ms));
}
/** 描いた名前の場所（いまの字の大きさ・そろえ方で測る）。放射点の名前をここに重ねない */
function keepClear(text,x,y){
  const w=ctx.measureText(text).width, x0=ctx.textAlign==='center'?x-w/2:x;
  radiant.boxes.push([x0-4,y-14,x0+w+4,y+5]);
}
function drawRadiant(f,sinA0,cosA0,dayF){
  const [a,z]=radiantAltAz(simNow()); if(a<0) return;
  const p=project(a,z,f,sinA0,cosA0); if(!p||p[2]<0.05) return;
  const [x,y]=p; if(x<-20||x>W+20||y<-20||y>H+20) return;
  const col=dayF>0.5?'rgba(90,30,30,0.85)':'rgba(255,166,148,0.85)';
  ctx.save(); ctx.strokeStyle=col; ctx.lineWidth=1.5; ctx.lineCap='round'; ctx.beginPath();
  for(let i=0;i<8;i++){ const c=Math.cos(i*TAU/8), s=Math.sin(i*TAU/8);
    ctx.moveTo(x+c*5,y+s*5); ctx.lineTo(x+c*12,y+s*12); }
  ctx.stroke();
  if(showNames && !quiz){
    ctx.font=(kids?'14px ':'13px ')+FONT_M; ctx.textAlign='left'; ctx.fillStyle=col;
    const label=radiantLabel(), w=ctx.measureText(label).width;
    const hor=project(0,z,f,sinA0,cosA0);
    if(hor) radiant.boxes.push([0,hor[1]-4,W,H]);   // 地平線の線と地面にも重ねない
    const cx=clamp(x-w/2,8,Math.max(8,W-w-8));
    const spots=[[cx,y+29],[cx,y-19],[x+18,y+5],[x-18-w,y+5],[cx,y+47],[cx,y-37]];
    const free=([l,b])=>l>=4&&l+w<=W-4&&!radiant.boxes.some(o=>l<o[2]&&l+w>o[0]&&b-13<o[3]&&b+4>o[1]);
    // 空いているうちは同じ側に置き続ける（動かしている間に字が行き来しないように）
    if(!free(spots[radiant.side])) radiant.side=Math.max(0,spots.findIndex(free));
    ctx.fillText(label,...spots[radiant.side]);
  }
  ctx.restore();
}
function drawMeteors(now,starF){
  if(starF>0.4 && now>nextMeteor){
    nextMeteor=now+9000+Math.random()*22000;
    const x=Math.random()*W, y=Math.random()*H*0.4, ang=(Math.random()*40+55)*DEG*(Math.random()<0.5?1:-1);
    meteors.push({x,y,dx:Math.cos(ang),dy:Math.abs(Math.sin(ang)),t0:now,dur:650});
  }
  for(let i=meteors.length-1;i>=0;i--){
    const m=meteors[i], t=(now-m.t0)/m.dur;
    if(t>1){meteors.splice(i,1);continue;}
    const len=90, px=m.x+m.dx*t*220, py=m.y+m.dy*t*220;
    const gr=ctx.createLinearGradient(px,py,px-m.dx*len,py-m.dy*len);
    const a=Math.sin(t*Math.PI)*0.9*starF;
    gr.addColorStop(0,`rgba(255,250,230,${a})`); gr.addColorStop(1,'rgba(255,250,230,0)');
    ctx.strokeStyle=gr; ctx.lineWidth=1.8; ctx.beginPath();
    ctx.moveTo(px,py); ctx.lineTo(px-m.dx*len,py-m.dy*len); ctx.stroke();
  }
}
function drawFlash(now){
  if(!flash) return;
  if(now>flash.until){flash=null;return;}
  ctx.font='600 30px '+FONT_S; ctx.textAlign='center';
  ctx.fillStyle=flash.ok?'rgba(140,230,170,0.95)':'rgba(255,120,120,0.95)';
  ctx.fillText(flash.ok?T('correct'):T('wrong'), flash.x, flash.y);
}

/* ---------------- 視点の移動 ---------------- */
function flyTo(alt,az,dur=900){
  alt=clamp(alt,-10*DEG,80*DEG);
  let dAz=((az-az0)%TAU+TAU)%TAU; if(dAz>Math.PI) dAz-=TAU;   // 近いほうへ回る
  if(reduceMotion){ alt0=alt; az0+=dAz; anim=null; return; }
  anim={a0:alt0,z0:az0,a1:alt,z1:az0+dAz,t0:performance.now(),dur};
}
function stepAnim(now){
  if(!anim) return;
  const u=clamp((now-anim.t0)/anim.dur,0,1), e=u<0.5?2*u*u:1-2*(1-u)*(1-u);
  alt0=lerp(anim.a0,anim.a1,e); az0=lerp(anim.z0,anim.z1,e);
  if(u>=1) anim=null;
}
/** 星座の中心の今の高度・方位 */
function conAltAz(c,ms=simNow()){
  return altAz(c.center.sinD,c.center.cosD,c.center.raRad,lstRad(ms,loc.lon),Math.sin(loc.lat*DEG),Math.cos(loc.lat*DEG));
}
function lookAtCon(c){ const [a,z]=conAltAz(c); flyTo(Math.max(a,defaultAlt()*0.6),z); }

/* ---------------- 上の表示 ---------------- */
let lastHud=0;
function updHud(simMs){
  const n=performance.now(); if(n-lastHud<250) return; lastHud=n;
  const traveling=Math.abs(offsetMs)>90000;
  const local=loc.tz!=='Asia/Tokyo'?T('localTime'):'';
  $('pTime').textContent=fmt(simMs)+(OldSky.old(simMs)?T('oldTime',localParts(simMs,loc.tz).julian):local+(traveling?T('traveling'):''));
  const d=Math.round((((az0/DEG)%360+360)%360)/45)%8;
  $('pWhere').textContent=T('where',placeName(loc),T('dirsLong')[d]);
  $('tpNow').textContent=fmt(simMs);
  if(radiant) radiant.el.textContent=radiantNote(simMs);
  if($('toast').classList.contains('show')) placeToast();   // 上の行の字が替わると高さも変わる
}

/* ---------------- タップ判定 ---------------- */
function segDist(px,py,ax,ay,bx,by){
  const dx=bx-ax, dy=by-ay, l=dx*dx+dy*dy;
  const u=l?clamp(((px-ax)*dx+(py-ay)*dy)/l,0,1):0;
  return Math.hypot(px-ax-u*dx, py-ay-u*dy);
}
/** 星座の線・星までの距離（px）。見えている部分だけで測る */
function conDist(c,x,y){
  let d=Infinity;
  for(const i of c.idx){ const s=stars[i]; if(s.vis) d=Math.min(d,Math.hypot(s.sx-x,s.sy-y)); }
  for(const [a,b] of c.ln){
    const s1=stars[c.idx[a]], s2=stars[c.idx[b]];
    if(s1.vis&&s2.vis) d=Math.min(d,segDist(x,y,s1.sx,s1.sy,s2.sx,s2.sy));
  }
  return d;
}
/** 見えている星の凸包（星座の「かたまり」）に点が入っているか。入っていれば面積を返す */
function hullArea(c,x,y){
  const p=c.idx.map(i=>stars[i]).filter(s=>s.vis).map(s=>[s.sx,s.sy]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  if(p.length<3) return 0;
  const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const lo=[],up=[];
  for(const q of p){ while(lo.length>=2&&cross(lo[lo.length-2],lo[lo.length-1],q)<=0) lo.pop(); lo.push(q); }
  for(let i=p.length-1;i>=0;i--){ const q=p[i]; while(up.length>=2&&cross(up[up.length-2],up[up.length-1],q)<=0) up.pop(); up.push(q); }
  const h=lo.slice(0,-1).concat(up.slice(0,-1));
  let area=0;
  for(let i=0;i<h.length;i++){
    const a=h[i], b=h[(i+1)%h.length];
    if(cross(a,b,[x,y])<0) return 0;
    area+=a[0]*b[1]-b[0]*a[1];
  }
  return Math.abs(area)/2;
}
function pickCon(x,y){
  let best=null, bd=40;
  for(const c of CONS){ const d=conDist(c,x,y); if(d<bd){bd=d;best=c;} }
  if(best) return best;
  let ba=Infinity;
  for(const c of CONS){ const a=hullArea(c,x,y); if(a>0&&a<ba){ba=a;best=c;} }
  return best;
}
function pickBody(x,y){
  let best=null, bd=Infinity;
  for(const b of bodies){
    if(!b.vis||b.alt<0) continue;
    const d=Math.hypot(b.sx-x,b.sy-y), lim=(b.r||4)+18;
    if(d<lim&&d<bd){ bd=d; best=b; }
  }
  return best;
}
function handleTap(x,y){
  if(quiz){ quizTap(x,y); return; }
  const b=pickBody(x,y);
  if(b){ openBody(b); return; }
  let bs=null,bd=22;
  for(const s of stars){
    if(!s.vis||!s.name||s===guest) continue;
    const d=Math.hypot(s.sx-x,s.sy-y);
    if(d<bd){bd=d;bs=s;}
  }
  if(bs){ openStar(bs); return; }
  const c=pickCon(x,y);
  if(c) openCon(c); else { closeSheet(); }
}

/* ---------------- 操作 ---------------- */
const ptrs=new Map(); let pinchD=0, downXY=null, downT=0, moved=false;
// キーボードで星を選ぶ的（Q-466。フル版の Q-438 と同じ）: 空の絵にキーボードのフォーカスがある間だけ出す。ポインタで触ったら消す
const aim=$('aim');
const showAim=on=>{ if(aim) aim.hidden=!on; };
cv.addEventListener('focus',()=>showAim(cv.matches(':focus-visible')));
cv.addEventListener('blur',()=>showAim(false));
cv.addEventListener('pointerdown',e=>{
  showAim(false);
  try{ cv.setPointerCapture(e.pointerId); }catch(err){}
  anim=null;
  ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===1){ downXY=[e.clientX,e.clientY]; downT=Date.now(); moved=false; cv.classList.add('drag'); }
  if(ptrs.size===2){ const a=[...ptrs.values()]; pinchD=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]); moved=true; }
});
cv.addEventListener('pointermove',e=>{
  if(!ptrs.has(e.pointerId)) return;
  const prev=ptrs.get(e.pointerId); ptrs.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptrs.size===1){
    const dx=e.clientX-prev[0], dy=e.clientY-prev[1];
    if(!downXY || Math.hypot(e.clientX-downXY[0],e.clientY-downXY[1])>8) moved=true;
    const fpx=focal();
    az0-=dx/fpx/Math.max(0.35,Math.cos(alt0));
    alt0=clamp(alt0+dy/fpx, -35*DEG, 89.6*DEG);
  }else if(ptrs.size===2){
    const a=[...ptrs.values()]; const d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);
    if(pinchD>0&&d>0) fov=clamp(fov*pinchD/d, 20, 120);
    pinchD=d;
  }
});
function endPtr(e){
  if(!ptrs.delete(e.pointerId)) return;
  pinchD=0;
  if(ptrs.size>0) return;               // ピンチのあとに1本だけ残った指は、そのまま見まわしに使う
  cv.classList.remove('drag');
  if(downXY && !moved && Date.now()-downT<500) handleTap(downXY[0],downXY[1]);
  downXY=null;
}
cv.addEventListener('pointerup',endPtr); cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('wheel',e=>{ e.preventDefault(); fov=clamp(fov*Math.exp(e.deltaY*0.0012),20,120); },{passive:false});
addEventListener('keydown',e=>{
  if(e.key==='Escape'){ closeSheet(); closePanels(); $('help').classList.remove('open'); return; }
  if(e.target!==cv && e.target!==document.body) return;
  if(e.target===cv) showAim(true);
  // Enter・Space: 画面のまん中を押したのと同じ（星を決める計算は handleTap の 1 つだけ。クイズの答えも同じ道）
  if(e.target===cv && (e.key==='Enter'||e.key===' ')){ e.preventDefault(); if(!e.repeat){ const b=cv.getBoundingClientRect(); handleTap(b.left+b.width/2,b.top+b.height/2); } return; }
  const st=4*DEG*fov/80;
  if(e.key==='ArrowLeft') az0-=st; else if(e.key==='ArrowRight') az0+=st;
  else if(e.key==='ArrowUp') alt0=clamp(alt0+st,-35*DEG,89.6*DEG);
  else if(e.key==='ArrowDown') alt0=clamp(alt0-st,-35*DEG,89.6*DEG);
  else if(e.key==='+'||e.key===';') fov=clamp(fov/1.15,20,120);
  else if(e.key==='-') fov=clamp(fov*1.15,20,120);
  else return;
  anim=null; e.preventDefault();
});

/* ---------------- 説明シート ---------------- */
const sheet=$('sheet'), sheetBody=$('sheetBody');
const esc=s=>String(s).replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
let sheetKind=null;                    // 今ひらいているもの（ひらがなモード切りかえで開きなおす）
function showSheet(html,kind){ sheetBody.innerHTML=html; sheetKind=kind; sheet.classList.add('open'); sheet.scrollTop=0; }
function closeSheet(){ sheet.classList.remove('open'); sheetKind=null; selected=null; }
$('sheetClose').addEventListener('click',closeSheet);

function openCon(c){
  selected=c;
  // 時間を動かした直後でも正しいよう、描画を待たずにその場で高度を計算する
  const ms=simNow(), lst=lstRad(ms,loc.lon), sl=Math.sin(loc.lat*DEG), cl=Math.cos(loc.lat*DEG);
  const up=c.idx.filter(i=>{ const s=stars[i]; return altAz(s.sinD,s.cosD,s.raRad,lst,sl,cl)[0]>0; }).length>=c.idx.length/2;
  const season=EN?SEASON_EN[c.season]:kids?(SEASON_KANA[c.season]||c.season):c.season;
  const chips=`<span class="chip season">${T('seasonChip',season)}</span>`+
    (up?`<span class="chip up">${T('upNow')}</span>`:`<span class="chip">${T('below')}</span>`);
  const named=c.ss.filter(s=>s[4]).slice(0,4).map(s=>{
    const b=s[4].split('（')[0];
    return `<div class="star-chip"><span class="dot" style="color:${bvColor(s[3]??0.3)};background:${bvColor(s[3]??0.3)}"></span>
     ${esc(EN?STAR_EN[b]||b:b)}<small>${T('starMag',s[2].toFixed(1),s[5])}</small></div>`; }).join('');
  // 英語版: 神話・まめちしきは日本語だけ（長い文章を機械翻訳しない）。そのことを書いて図鑑（日本語）へ
  const story=EN?`<div class="sh-story">${T('mythNote')}</div>`
    :`<div class="sh-story${kids?' kids':''}">${kids?c.kid:c.adl}</div>${kids?'':`<div class="sh-fun"><b>${T('funLabel')}</b>　${c.fun}</div>`}`;
  showSheet(`
    <div class="sh-kana">${EN?T('conKind'):kids?'せいざ':c.kana+'ざ'}</div>
    <div class="sh-name">${conLabel(c)}</div>
    <div class="sh-en"${EN?' lang="ja"':''}>${EN?c.jp:c.en}</div>
    <div class="sh-chips">${chips}</div>
    ${story}
    ${named?`<div class="sh-stars">${named}</div>`:''}
    <a class="sh-link" href="${ROOT}zukan/${c.id}.html"${EN?' hreflang="ja"':''}>${T('zukanLink',c)}</a>`,{type:'con',c});
}
function openStar(s){
  const pct=clamp((s.bv+0.4)/2.2,0.02,0.98)*100;
  const lyTxt=s.ly?(s.ly<1000?s.ly:Math.round(s.ly/100)*100):0;
  const story=T('starStory',s.ly?lyTxt:0);
  const conOf=s.con?conLabel(s.con):EN?(CON_EN_EXTRA[s.conName]||''):kids?(s.conName||'').replace('座','ざ'):(s.conName||'');
  showSheet(`
    <div class="sh-kana">${T('starKind')}</div>
    <div class="sh-name">${esc(starLabel(s))}</div>
    <div class="sh-en">${esc(conOf)}</div>
    <div class="sh-chips">
      <span class="chip">${T('magChip',s.mag.toFixed(1))}</span>
      ${s.ly?`<span class="chip">${T('lyChip',s.ly)}</span>`:''}
    </div>
    <div class="sh-story${kids?' kids':''}" style="font-size:${kids?'15px':'13px'}">${story}</div>
    <div class="tempbar">
      <div class="bar"><span class="mk" style="left:${pct}%"></span></div>
      <div class="lbl"><span>${T('tempHot')}</span><span>${T('tempCool')}</span></div>
    </div>
    ${s.con?`<a class="sh-link" href="${ROOT}zukan/${s.con.id}.html"${EN?' hreflang="ja"':''}>${T('zukanOfStar',s.con)}</a>`:''}`,{type:'star',s});
  selected=s.con||null;
}
function moonName(age){ const e=MOON_NAMES.find(m=>age<m[0])||MOON_NAMES[0]; return EN?e[3]:kids?e[2]:e[1]; }
/** 満ち欠けの小さな絵。北半球では満ちていく月の右が光る。南半球（緯度がマイナス）では左右が逆に見える */
function moonSvg(M,size=64){
  const r=size/2-2, c=size/2, k=M.illum, ex=Math.abs(1-2*k)*r, right=(M.waxing?1:-1)*(loc.lat<0?-1:1);
  const sweepOuter=right>0?1:0;
  const sweepInner=(k<0.5)===(right>0)?0:1;
  const d=`M${c} ${c-r} A${r} ${r} 0 0 ${sweepOuter} ${c} ${c+r} A${ex} ${r} 0 0 ${sweepInner} ${c} ${c-r}Z`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${c}" cy="${c}" r="${r}" fill="#3a4056"/><path d="${d}" fill="#f4f1e4"/></svg>`;
}
function openBody(b){
  selected=null;
  const info=BODY_INFO[b.id];
  let chips='', extra='';
  if(b.id==='sun'){
    chips=`<span class="chip warn">${T('sunWarn')}</span><span class="chip">${kids?'こうせい':T('starKind')}</span>`;
  }else if(b.id==='moon'){
    const M=b.M;
    chips=`<span class="chip season">${moonName(M.age)}</span>
      <span class="chip">${T('moonAge',M.age)}</span>
      <span class="chip">${T('moonDist',M.distKm)}</span>`;
    extra=`<div class="sh-moon">${moonSvg(M)}<div class="sh-story${kids?' kids':''}" style="margin:0">${
      T('moonLit',Math.round(M.illum*100),M.waxing)}</div></div>`;
  }else{
    const P=b.P;
    chips=`<span class="chip season">${T('planet')}</span>
      <span class="chip">${T('planetMag',P.mag.toFixed(1))}</span>
      <span class="chip">${T('planetDist',P.dist)}</span>`;
  }
  const up=b.alt>0;
  chips+=up?`<span class="chip up">${T('upNow')}</span>`:`<span class="chip">${T('below')}</span>`;
  showSheet(`
    <div class="sh-kana">${b.id==='moon'?T('satellite'):b.id==='sun'?(kids?'こうせい':T('starKind')):T('planet')}</div>
    <div class="sh-name">${bodyLabel(info)}</div>
    <div class="sh-en"${EN?' lang="ja"':''}>${EN?info.jp:info.en}</div>
    <div class="sh-chips">${chips}</div>
    ${extra}
    <div class="sh-story${kids?' kids':''}">${EN?info.adlEn:kids?info.kid:info.adl}</div>
    ${kids?'':`<div class="sh-fun"><b>${T('funLabel')}</b>　${EN?info.funEn:info.fun}</div>`}`,{type:'body',id:b.id});
}
function reopenSheet(){
  if(!sheetKind) return;
  if(sheetKind.type==='con') openCon(sheetKind.c);
  else if(sheetKind.type==='star') openStar(sheetKind.s);
  else if(sheetKind.type==='body'){ const b=bodies.find(x=>x.id===sheetKind.id); if(b) openBody(b); }
  else if(sheetKind.type==='quiz') showQuizResult(sheetKind.sc,sheetKind.n);
}

/* ---------------- クイズ ---------------- */
const quizBar=$('quizBar');
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function nightNow(){
  const ms=simNow(), S=sun(TT(ms));
  const [a]=altAz(Math.sin(S.dec),Math.cos(S.dec),S.ra,lstRad(ms,loc.lon),Math.sin(loc.lat*DEG),Math.cos(loc.lat*DEG));
  return a<-6*DEG;
}
function startQuiz(){
  if(!nightNow()){ toast(T('notNight')); return; }
  // 画面の中だけでなく、地平線の上に出ている星座から出題する（見まわしてさがすのも遊びのうち）
  const cands=CONS.filter(c=>{
    let n=0; for(const i of c.idx) if(stars[i].alt>8*DEG) n++;
    return n>=Math.max(2,Math.ceil(c.idx.length*0.6));
  });
  if(cands.length<3){ toast(T('fewCons')); return; }
  quiz={id:++quizSeq,list:shuffle(cands).slice(0,5),i:0,score:0,lockUntil:0,reveal:null};
  closeSheet(); closePanels();
  quizBar.classList.add('show'); document.body.classList.add('quizzing'); setPressed('bQuiz',true);
  nextQ();
}
function stopQuiz(){
  quiz=null; quizBar.classList.remove('show'); document.body.classList.remove('quizzing'); setPressed('bQuiz',false);
}
function nextQ(){
  const q=quiz;
  if(q.i>=q.list.length){ endQuiz(); return; }
  const c=q.list[q.i];
  $('qNum').textContent=`Q${q.i+1}/${q.list.length}`;
  $('qText').innerHTML=T('quizQ',c);
}
function quizTap(x,y){
  const q=quiz, now=performance.now();
  if(now<q.lockUntil) return;
  const target=q.list[q.i];
  const ok=conDist(target,x,y)<=44 || hullArea(target,x,y)>0;
  if(ok) q.score++;
  flash={x,y:Math.max(50,y-30),ok,until:now+1100};
  q.reveal=target; q.lockUntil=now+1500;
  if(!ok) lookAtCon(target);            // 正解の場所へ視点を動かして見せる
  const id=q.id;
  setTimeout(()=>{ if(!quiz||quiz.id!==id) return; quiz.reveal=null; quiz.i++; nextQ(); },1500);
}
$('qHint').addEventListener('click',()=>{ if(quiz&&quiz.i<quiz.list.length) lookAtCon(quiz.list[quiz.i]); });
function endQuiz(){
  const sc=quiz.score, n=quiz.list.length;
  stopQuiz();
  showQuizResult(sc,n);
}
function showQuizResult(sc,n){
  const msg=T(sc===n?'quizPerfect':sc>=n*0.6?'quizGood':'quizAgain');
  const cnt=T('quizCount',sc,n);
  showSheet(`
    <div class="sh-kana">${T('quizTitle')}</div>
    <div class="sh-name">${'★'.repeat(sc)}${'☆'.repeat(n-sc)}</div>
    <div class="sh-story${kids?' kids':''}">${cnt}${msg}</div>`,{type:'quiz',sc,n});
}

/* ---------------- ボタン ---------------- */
function setPressed(id,on){ $(id).setAttribute('aria-pressed',on?'true':'false'); }
function onClick(id,fn){ $(id).addEventListener('click',fn); }
function closePanels(){
  for(const [p,b] of [['timePanel','bTime'],['locPanel','bLoc']]){ $(p).classList.remove('open'); setPressed(b,false); }
}
function togglePanel(p,b){
  const open=!$(p).classList.contains('open');
  closePanels();
  if(open){ $(p).classList.add('open'); setPressed(b,true); }
}
onClick('bLines',()=>{ showLines=!showLines; setPressed('bLines',showLines); });
onClick('bNames',()=>{ showNames=!showNames; setPressed('bNames',showNames); });
onClick('bAst',()=>{ showAster=!showAster; setPressed('bAst',showAster);
  if(showAster) toast(T('asterToast')); });
onClick('bTime',()=>togglePanel('timePanel','bTime'));
onClick('bLoc',()=>togglePanel('locPanel','bLoc'));
onClick('bQuiz',()=>{ if(quiz) stopQuiz(); else startQuiz(); });
function setKids(on){
  kids=on; document.body.classList.toggle('kids',kids); setPressed('bKids',kids); lsSet(KEY+'kids',kids?'1':'0');
  updateLabels(); reopenSheet(); if(quiz) nextQ(); lastHud=0;
}
if($('bKids')) onClick('bKids',()=>{ setKids(!kids); toast(T('kidsToast')); });   // ひらがなモードは日本語版だけ
function setRed(on){ red=on; document.body.classList.toggle('red',red); setPressed('bRed',red); lsSet(KEY+'red',red?'1':'0'); }
onClick('bRed',()=>{ setRed(!red); if(red) toast(T('redToast')); });
/* 月の満ち欠け（英語版のボタン）: 地平線の下にあっても月の説明をひらく */
if($('bMoon')) onClick('bMoon',()=>{ closePanels(); const b=bodies.find(x=>x.id==='moon'); if(b) openBody(b); });

/* 日時を変更 */
const slider=$('tpSlider');
slider.addEventListener('pointerdown',()=>{ scrubbing=true; });
slider.addEventListener('input',()=>{ scrubbing=true; offsetMs=scrubBase+Number(slider.value)*60000; });
slider.addEventListener('change',()=>{ scrubBase=offsetMs; slider.value=0; scrubbing=false; });
function jumpTo(ms){ offsetMs=ms-Date.now(); scrubBase=offsetMs; slider.value=0; toEpoch(ms); }
document.querySelectorAll('.tbtn[data-d]').forEach(b=>b.addEventListener('click',()=>jumpTo(simNow()+Number(b.dataset.d)*86400000)));
document.querySelectorAll('.tbtn[data-month]').forEach(b=>b.addEventListener('click',()=>{
  const d=new Date(simNow()); d.setUTCMonth(d.getUTCMonth()+Number(b.dataset.month)); jumpTo(d.getTime());
}));
onClick('tpNowBtn',()=>{ jumpTo(Date.now()); setPlaying(false); });
function setPlaying(on){ playing=on; setPressed('tpPlay',on); updateLabels();
  if(on) toast(T('playToast',SPEEDS[speedIdx])); }
onClick('tpPlay',()=>setPlaying(!playing));
onClick('tpSpeed',()=>{ speedIdx=(speedIdx+1)%SPEEDS.length; updateLabels(); });

/* 場所 */
function updateLabels(){
  $('bLoc').textContent=T('placeBtn',placeName(loc));
  $('tpPlay').textContent=playing?T('pause'):T('play');
  $('tpSpeed').textContent=T('speed',SPEEDS[speedIdx]);
  const list=$('locList');
  list.innerHTML='';
  for(const l of EN?LISTED:PLACES){
    if(l===LOCS_OLD[0]){ const h=document.createElement('h3'); h.textContent=T('oldPlaces'); list.appendChild(h); }
    const b=document.createElement('button');
    b.className='tbtn'; b.textContent=placeName(l); b.setAttribute('aria-pressed',l.id===loc.id?'true':'false');
    b.addEventListener('click',()=>{ setLoc(l); closePanels();
      toast(l.lat<0&&(EN||l.id==='sydney')?T('southToast'):T('movedToast',placeName(l))); });
    list.appendChild(b);
  }
}
/** 自分で選んだ場所。次に開いた時のために保存する */
function setLoc(l){
  lsSet(KEY+'loc',JSON.stringify(l.id==='here'||l.id==='custom'?l:{id:l.id}));
  visit(l);
}
/** 今だけその場所の空にする（保存しない） */
function visit(l){
  loc=l; if(radiant) faceRadiant(simNow()); else faceDefault();
  anim=null; updateLabels(); lastHud=0;
}
/** 端末のタイムゾーン（「いまいる場所」「緯度・経度を入れる」の時刻の表示に使う） */
function deviceTz(){ try{ return Intl.DateTimeFormat().resolvedOptions().timeZone||'Asia/Tokyo'; }catch(e){ return 'Asia/Tokyo'; } }
onClick('locHere',()=>{
  if(!navigator.geolocation){ toast(T('noGeo')); return; }
  navigator.geolocation.getCurrentPosition(p=>{
    // 星空には0.1度（約10km）の精度で十分。保存するのも丸めた値だけ
    const lat=Math.round(p.coords.latitude*10)/10, lon=Math.round(p.coords.longitude*10)/10;
    setLoc({id:'here',name:TEXT.ja.here,kana:TEXT.kana.here,en:TEXT.en.here,lat,lon,tz:deviceTz()});
    closePanels(); toast(T('geoOk'));
  },()=>toast(T('geoFail')),
  {enableHighAccuracy:false,timeout:10000,maximumAge:600000});
});
/* 緯度・経度を入れる（英語版）。時刻は端末のタイムゾーンで表示する */
if($('locForm')) $('locForm').addEventListener('submit',e=>{
  e.preventDefault();
  const lat=Number($('locLat').value), lon=Number($('locLon').value);
  if(!($('locLat').value!==''&&$('locLon').value!==''&&Math.abs(lat)<=90&&Math.abs(lon)<=180)){ toast(T('badCoords')); return; }
  const r=v=>Math.round(v*10)/10;
  setLoc({id:'custom',en:`${T('custom')} (${r(lat)}°, ${r(lon)}°)`,name:'',lat:r(lat),lon:r(lon),tz:deviceTz()});
  closePanels(); toast(T('movedToast',placeName(loc)));
});

/* ドックの右端が見えているかで、フェードを消す */
const dock=$('dock');
function dockFade(){ dock.classList.toggle('end',dock.scrollLeft+dock.clientWidth>=dock.scrollWidth-4); }
dock.addEventListener('scroll',dockFade,{passive:true}); addEventListener('resize',dockFade);

/* toast */
let toastTimer=0;
/** 知らせを、左上の日時・場所と放射点の行に重ならない高さに置く。重ならない幅では style.css の位置のまま */
function placeToast(){
  const t=$('toast'); t.style.top='';
  const a=t.getBoundingClientRect(); let top=a.top;
  for(const el of document.querySelectorAll('#plate .sub,#pRadiant,#backLink')){
    const p=el.getBoundingClientRect();
    if(p.height&&p.right>a.left&&p.left<a.right&&p.top<top+a.height&&p.bottom+8>top) top=p.bottom+8;
  }
  if(top>a.top) t.style.top=`${t.offsetTop+top-a.top}px`;
}
function toast(msg){
  const t=$('toast'); t.textContent=msg; t.classList.add('show'); placeToast();
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>t.classList.remove('show'),4200);
}

/* help */
onClick('helpBtn',()=>$('help').classList.add('open'));
onClick('helpStart',()=>{ $('help').classList.remove('open'); cv.focus({preventScroll:true}); });

/* ---------------- フル版のおすすめ（suggest-full.js。オーナー決定 2026-10-03） ----------------
   最初の 3 秒の fps の中央値と WebGL で、フル版の段階判定と同じ基準を満たす端末にだけ、ドックの上に 1 行を出す。
   使い方カードが開いている間は待つ。閉じたら二度と出さない。reduced motion では現れ方を動かさない（style.css） */
const SF=window.SuggestFull;
let sfProbe=SF&&!SF.isDismissed(localStorageSafe())?SF.probe():null, sfReady=false;
function localStorageSafe(){ try{ return localStorage; }catch(e){ return null; } }
function suggestTick(now){
  if(sfProbe){
    const fps=sfProbe.tick(now); if(fps==null) return;
    sfProbe=null;
    let saveData=false; try{ saveData=!!(navigator.connection&&navigator.connection.saveData); }catch(e){}
    sfReady=SF.decide({ dismissed:SF.isDismissed(localStorageSafe()), fromFull:/\/hoshizora-night\//.test(document.referrer||''),
      saveData, fps, webgl:()=>SF.webglOk(document.createElement('canvas')) })==='show';
  }
  if(sfReady && noFull()) return;
  if(sfReady && !$('help').classList.contains('open')){
    sfReady=false;
    SF.mount($('app'),{document,storage:localStorageSafe(),location,en:EN});
  }
}
/** フル版は 1887 年までの暦と古典の空の場所を読めないので、その間はおすすめを出さず、時刻・場所も渡さない */
const noFull=()=>OldSky.old(simNow())||LOCS_OLD.includes(loc);
/* 使い方カードの「フル版を見る」も、開いた URL の時刻・場所をフル版に渡す */
document.querySelectorAll('#helpLinks a[href^="/hoshizora-night/"]').forEach(a=>{
  if(!SF) return;
  const set=()=>a.setAttribute('href',noFull()?SF.fullUrl(EN,'',''):SF.fullUrl(EN,location.search,location.hash));
  set(); a.addEventListener('click',set);
});

/* ---------------- 共有される結果（yorozu-plans K124・企画書 60） ----------------
   「この空を共有」: 場所と時刻を #<緯度>,<経度>,<UNIX 秒>（sky-share.js）にして、月ごとの着地ページ s/<月>.html（OG 画像だけが違う）の URL に。
   一覧に無い場所（いまいる場所）は 1 度単位に丸める。向き・星座線・ひらがなモードなどの設定は入れない */
const SHARE_SITE='https://yorozu-craft.com/hoshizora-sanpo/';
const SHARE_PLACES=[...LOCS,...LOCS_WORLD.filter(l=>!LOCS.includes(l)),...LOCS_OLD];
function skyPlaceLabel(d){
  if(d.place) return `${placeName(d.place)}の${kids?'そら':'空'}`;
  const ns=d.lat>=0?`北緯${d.lat}°`:`南緯${-d.lat}°`, ew=d.lon>=0?`東経${d.lon}°`:`西経${-d.lon}°`;
  return `${ns}・${ew}あたりの${kids?'そら':'空'}`;
}
function openShare(){
  closePanels();
  const ms=simNow(), hash=SkyShare.encode(loc,ms,SHARE_PLACES), d=SkyShare.decode(hash,SHARE_PLACES);
  const p=OldSky.old(ms)?localParts(ms,loc.tz):null, whenLabel=kids?'じかん':'空の日時';   // # は 2017 年からの時刻だけなので、古い年は ?lt=<地方時>&loc=<場所> で渡す
  showSheet('',{type:'share'});
  ShareCard.mount(sheetBody,{label:'ほしぞらさんぽ', result:skyPlaceLabel(d), whenLabel, when:p?NaN:ms, tz:loc.tz,
    sub:p?`${whenLabel} ${+p.year}年${+p.month}月${+p.day}日 ${p.hour}:${p.minute}`:'',
    url:p?`${SHARE_SITE}?lt=${OldSky.write(ms,loc.lon)}&loc=${PLACES.includes(loc)?loc.id:d.lat+','+d.lon}`:SHARE_SITE+'s/'+SkyShare.kind(ms,loc.tz)+'.html'+hash, title:'この空｜ほしぞらさんぽ', btnClass:'tbtn',
    note:'URL に入るのは場所（一覧の都市か、1 度単位に丸めた緯度・経度）と日時だけです。'});
}
if($('bShare')) onClick('bShare',openShare);   // 日本語版だけ（英語版は # で開くだけ）
/** 共有の URL で開いたとき: その場所・時刻の空にする（場所は保存しない）。日本語版は送った人の空をカードで出す */
function openShared(sh,home){
  loc=sh.place||{id:'custom',name:skyPlaceLabel(sh).replace(/の(空|そら)$/,''),kana:'',en:`${sh.lat}°, ${sh.lon}°`,lat:sh.lat,lon:sh.lon,
    tz:SkyShare.tzFor(sh.lat,sh.lon,deviceTz())};
  updateLabels(); jumpTo(sh.ms); faceDefault();
  toast(T('linkedToast',localParts(sh.ms,loc.tz),placeName(loc)));
  if(EN) return;
  showSheet('',{type:'share'});
  ShareCard.mount(sheetBody,{shared:true,label:'ほしぞらさんぽ',result:skyPlaceLabel(sh),whenLabel:'空の日時',when:sh.ms,tz:loc.tz,btnClass:'tbtn',
    again:{label:'いまの空にもどる',onClick:()=>{
      loc=home; updateLabels(); jumpTo(Date.now()); faceDefault(); closeSheet();
      try{ history.replaceState(null,'',location.pathname+location.search); }catch(e){}
    }}});
}

/* ---------------- はじまり ---------------- */
(function init(){
  const saved=lsGet(KEY+'loc');
  if(saved){ try{ const o=JSON.parse(saved); const l=o.id==='here'||o.id==='custom'?o:PLACES.find(x=>x.id===o.id); if(l&&isFinite(l.lat)&&isFinite(l.lon)) loc=l; }catch(e){} }
  if(!EN&&lsGet(KEY+'kids')==='1'){ kids=true; document.body.classList.add('kids'); setPressed('bKids',true); }
  if(lsGet(KEY+'red')==='1') setRed(true);
  faceDefault(); updateLabels(); dockFade();

  const shared=SkyShare.decode(location.hash,SHARE_PLACES);
  const params=new URLSearchParams(location.search);
  const target=shared?null:CONS.find(c=>c.id===params.get('c'));
  const linked=shared?(openShared(shared,loc),true):openAt(params);
  if(linked) backTo(params.get('from'));
  if(linked){ /* カレンダーから: 指定の日時・方角で開いた */ }
  else if(target){ focusCon(target); }
  else if(!nightNow()){
    // 昼間に開いたら、今夜21時の空へ
    jumpTo(nextLocalHour(Date.now(),21));
    setTimeout(()=>toast(T('dayJump')),600);
  }
  requestAnimationFrame(render);
})();

/** 古典の空の頁から開いた時の、元の頁へ戻るリンク。from は 頁の名前＋?d= など（anohi/sora-link.js）。BACK に無い名前では出さない */
function backTo(from){
  const q=/^([a-z]+)(\?[\w=&-]*)?$/.exec(from||''); if(!q||!Object.hasOwn(BACK,q[1])) return;
  const a=document.createElement('a'); a.id='backLink'; a.textContent=T('back',BACK[q[1]]);
  a.href=`${ROOT}anohi/${q[1]}/${q[2]||''}${['nihonshoki','shokunihongi','rikkokushi'].includes(q[1])?'#scene':''}`;   // 日食の記事の 3 頁は、場面の図が記事の一覧の下に在る
  document.querySelector('#plate .sub').after(a);
}
/** 天文カレンダーからのリンク: ?t=<日時>&loc=<場所ID>&look=<向き> で、その日時・方角の空を開く
 *  look: moon / 惑星ID（jupiter など）/ con:<星座ID> / radiant:<赤経°>,<赤緯°>（J2000）/ az:<方位°> / at:<方位°>,<高さ°>[;…]（全部が画面に入る広さにする）
 *    radiant: のときは、その位置に放射点の印と流星群の名前を出す
 *  1887 年までの日付は old-sky.js が読む: 1582-10-14 まではユリウス暦、t・lt に Z や +09:00 が無ければその場所の地方平均時
 *  一覧に無い loc は、いつもの場所で開いて、その名前を知らせる。loc=<緯度>,<経度>（1 度か 0.01 度単位）も読む
 *  英語版は場所を指定せず、見る人の場所の現地時刻で開く: ?lt=<YYYY-MM-DDTHH:MM>（その場所の時刻）
 *    または ?d=<YYYY-MM-DD>&tw=evening|morning（その日の夕方・明け方に空が暗くなるころ＝太陽高度 −6°）
 *  場所はそのときだけ使い、保存している「いつもの場所」は変えない */
function openAt(params){
  const id=params.get('loc')||'', at=/^(-?\d{1,2}(?:\.\d\d)?),(-?\d{1,3}(?:\.\d\d)?)$/.exec(id);   // 数字 2 つは、一覧に無い場所の共有（1 度単位）と、古典の空の頁の場所（0.01 度単位）
  let l=PLACES.find(x=>x.id===id);
  if(!l&&at&&Math.abs(at[1])<=90&&Math.abs(at[2])<=180){
    const d={lat:+at[1],lon:+at[2]};
    l={id:'custom',name:skyPlaceLabel(d).replace(/の(空|そら)$/,''),kana:'',en:`${d.lat}°, ${d.lon}°`,...d,tz:SkyShare.tzFor(d.lat,d.lon,deviceTz())};
  }
  if(l){ loc=l; updateLabels(); }
  const noPlace=()=>toast(T('noPlace',id.slice(0,20),placeName(loc)));
  const old=OldSky.read(params.get('t'),loc.lon);
  let ms=old==null?Date.parse(params.get('t')||''):old;
  if(!isFinite(ms)&&params.get('lt')) ms=fromLocal(params.get('lt'));
  if(!isFinite(ms)&&/^\d{4}-\d\d-\d\d$/.test(params.get('d')||'')) ms=twilightAt(params.get('d'),params.get('tw')!=='morning');
  if(!isFinite(ms)){ if(id&&!l) setTimeout(noPlace,700); return false; }   // 「今夜21時の空」の知らせの後に出す
  jumpTo(ms);
  const lst=lstRad(ms,loc.lon), sl=Math.sin(loc.lat*DEG), cl=Math.cos(loc.lat*DEG);
  const hz=(ra,dec)=>altAz(Math.sin(dec),Math.cos(dec),ra,lst,sl,cl);
  const look=params.get('look')||'';
  let dir=null, placed=false;
  if(look==='moon'){ const M=moon(TT(ms)); dir=hz(M.ra,M.dec); }
  else if(PLANET_IDS.includes(look)){ const p=planet(look,TT(ms),prec); dir=hz(p.ra,p.dec); }
  else if(look.startsWith('con:')){ const c=CONS.find(x=>x.id===look.slice(4)); if(c) dir=conAltAz(c,ms); }
  else if(look.startsWith('radiant:')){
    const [r,d]=look.slice(8).split(',').map(Number);
    if(isFinite(r)&&isFinite(d)){ setRadiant(r,d); dir=radiantAltAz(ms); }
  }else if(look.startsWith('az:')){ const a=Number(look.slice(3)); if(isFinite(a)) dir=[null,a*DEG]; }
  else if(look.startsWith('at:')){
    const see=look.slice(3).split(';').map(s=>s.split(',').map(Number)).filter(q=>q.length===2&&q.every(isFinite)).map(([z,a])=>[clamp(a,0,90)*DEG,z*DEG]);
    if(see.length){ faceAll(see); placed=true; }
  }
  if(placed){ /* 向きと広さは faceAll が決めた */ }
  else if(dir){ az0=dir[1]; alt0=dir[0]==null?defaultAlt():clamp(dir[0],defaultAlt()*0.8,70*DEG); }
  else faceDefault();
  const p=localParts(ms,loc.tz);
  if(id&&!l) noPlace(); else toast(T('linkedToast',p,placeName(loc)));
  return true;
}
/** 並べた [高度, 方位] が全部、左上の題と下のボタンに隠れない所へ入る向きと広さにする。1 つなら広さは変えない。いちばん広くしても入らなければ、後ろの物から外す */
function faceAll(see){
  const z0=see[0][1], dz=see.map(q=>{ const d=((q[1]-z0)%TAU+TAU)%TAU; return d>Math.PI?d-TAU:d; }), as=see.map(q=>q[0]);
  az0=z0+(Math.min(...dz)+Math.max(...dz))/2;
  for(fov=80;;fov+=4){
    alt0=clamp((Math.min(...as)+Math.max(...as))/2,defaultAlt()*0.8,70*DEG);
    const f=focal(), s=Math.sin(alt0), c=Math.cos(alt0);
    if(see.every(q=>{ const p=project(q[0],q[1],f,s,c); return p&&p[0]>20&&p[0]<W-20&&p[1]>150&&p[1]<H-80; })) return;
    if(fov>=120){ if(see.length>1) faceAll(see.slice(0,-1)); else fov=80; return; }
  }
}
/** その土地で、その日の夕方（または明け方）に太陽高度が −6° になる時刻。見つからなければ 21 時（明け方は 5 時） */
function twilightAt(date,evening){
  const sl=Math.sin(loc.lat*DEG), cl=Math.cos(loc.lat*DEG);
  const sunAlt=ms=>{ const S=sun(TT(ms)); return altAz(Math.sin(S.dec),Math.cos(S.dec),S.ra,lstRad(ms,loc.lon),sl,cl)[0]/DEG; };
  const [h0,h1]=evening?[12,24]:[0,12];
  let prev=fromLocal(`${date}T${String(h0).padStart(2,'0')}:00`);
  for(let m=h0*60+10;m<=h1*60;m+=10){
    const ms=prev+600000, a=sunAlt(prev)+6, b=sunAlt(ms)+6;
    if(evening?(a>0&&b<=0):(a<0&&b>=0)) return ms - ms%60000;
    prev=ms;
  }
  return fromLocal(`${date}T${evening?'21':'05'}:00`);
}

/** 図鑑からのリンク（?c=ori）: その星座がよく見える夜の21時へワープして、向きを合わせる */
function focusCon(c){
  const maxAlt=90-Math.abs(loc.lat-Math.asin(c.center.sinD)/DEG);
  if(maxAlt<12 && loc.lat>0) visit(PLACES.find(l=>l.id==='sydney'));   // 日本からほぼ見えない南の星座
  const best=90-Math.abs(loc.lat-Math.asin(c.center.sinD)/DEG);
  const goal=Math.min(best-6,50)*DEG;
  const base=nextLocalHour(Date.now(),21,180);
  let when=base;
  for(let n=0;n<370;n++){
    const ms=base+n*86400000;
    if(conAltAz(c,ms)[0]>=goal){ when=ms; break; }
  }
  when=nextLocalHour(when,21,180);        // 夏時間の切りかわりをまたいでも「その日の21時」に合わせる
  jumpTo(when);
  const [a,z]=conAltAz(c,when);
  // 説明シートに隠れないよう、星座が画面の上のほうに来る向きにする
  az0=z; alt0=clamp(a-0.22*H/focal(),defaultAlt()*0.8,70*DEG);
  openCon(c);
  const p=localParts(when,loc.tz);
  toast(T('focusToast',c,p,placeName(loc)));
}

/* オフライン対応（https か localhost で開いたときだけ） */
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){
  addEventListener('load',()=>navigator.serviceWorker.register(ROOT+'sw.js').catch(()=>{}));
}
