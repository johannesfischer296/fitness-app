{
const TZ=(()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'Europe/Berlin'}catch(e){return 'Europe/Berlin'}})();
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>d.toLocaleDateString('sv-SE',{timeZone:TZ});
const T=iso(new Date());
const add=(d,n)=>{const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
const num=v=>typeof v==='number'&&isFinite(v);
const N=v=>{const x=Number(v);return isFinite(x)?x:0};
const f=(n,d=0)=>num(n)?n.toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d}):'–';
const r1=x=>Math.round(x*10)/10;
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const dl=d=>new Date(d+'T12:00:00Z').toLocaleDateString('de-DE',{weekday:'short',day:'numeric',month:'numeric',timeZone:'UTC'});
const hm=ms=>new Date(ms).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit',timeZone:TZ});
const uid=()=>Math.random().toString(36).slice(2,9);
const obj=p=>p&&typeof p==='object'?p:null;
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/ß/g,'ss');
const use=n=>{try{return window.claude&&window.claude.use?Promise.resolve(window.claude.use(n)).catch(()=>null):Promise.resolve(null)}catch(e){return Promise.resolve(null)}};
/* ---------- Zustand (nur auf diesem Gerät) ---------- */
const KEY='fitlite-v1';
const DEF={kcal:2200,protein:150,carbs:230,fat:70,goalWeight:'',goalDate:'',startWeight:'',startDate:'',bfGoal:'',gymWeek:4};
const UIDEF={accent:'#2e6bff',theme:'system',dayColors:{},style:'calm',pal:[],photo:'mountains'};
const PDEF={name:'',sex:'m',age:'',height:'',weight:'',activity:'1.55',goal:'lose'};
let st={set:{...DEF},ui:{...UIDEF},profile:{...PDEF},plan:{days:[]},logs:[],food:{},foods:[],recent:[],weights:[],lastBackup:null,body:null};
let fresh=true;
function loadState(s){if(!s||typeof s!=='object')return false;
  st={...st,...s,set:{...DEF,...(obj(s.set)||{})},ui:{...UIDEF,...(obj(s.ui)||{}),dayColors:obj(s.ui&&s.ui.dayColors)||{}},profile:{...PDEF,...(obj(s.profile)||{})},
    plan:{days:Array.isArray(s.plan&&s.plan.days)?s.plan.days:[]},logs:Array.isArray(s.logs)?s.logs:[],food:obj(s.food)||{},foods:Array.isArray(s.foods)?s.foods:[],
    recent:Array.isArray(s.recent)?s.recent:[],weights:Array.isArray(s.weights)?s.weights.filter(x=>x&&/^\d{4}-\d\d-\d\d$/.test(String(x.date))):[],body:null};return true;}
try{if(loadState(JSON.parse(localStorage.getItem(KEY)||'null')))fresh=false}catch(e){}
function persist(){const{body,...keep}=st;try{localStorage.setItem(KEY,JSON.stringify(keep));fresh=false;$('#store-note').innerHTML='';try{fsDirty()}catch(x){}}
  catch(e){$('#store-note').innerHTML='<div class="wrap"><div class="note">Speichern auf diesem Gerät hat nicht geklappt. Bitte unter Optionen ein Backup machen.</div></div>'}}
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
let BASE=[];
fetch('foods.json').then(r=>r.json()).then(a=>{BASE=Array.isArray(a)?a.map(x=>({...x,unit:'g',src:'base'})):[];runSearch()}).catch(()=>{});
const ORIGTHEME=document.documentElement.getAttribute('data-theme');
const ACCS=[['#ff6a33','Orange'],['#e5484d','Rot'],['#ff4d8d','Pink'],['#9b5cff','Violett'],['#3d8bfd','Blau'],['#14b8c4','Türkis'],['#22b573','Grün'],['#f2b705','Gelb']];
const DAYC=['#ff6a33','#3d8bfd','#22b573','#b45cff','#f2b705','#ff4d8d','#14b8c4'];
const HEX=/^#[0-9a-f]{6}$/i;
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const lum=h=>{const c=rgb(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*c[0]+.7152*c[1]+.0722*c[2]};
const onC=h=>{if(!HEX.test(h))return '#fff';const L=lum(h);return 1.05/(L+.05)>=(L+.05)/.0556?'#fff':'#111'};
const shade=(h,k)=>'#'+rgb(h).map(v=>Math.round(v*k).toString(16).padStart(2,'0')).join('');
function dayColor(id){const days=st.plan.days||[],i=Math.max(0,days.findIndex(d=>d.id===id));const c=st.ui.dayColors&&st.ui.dayColors[id];return HEX.test(c||'')?c:DAYC[i%DAYC.length];}
const dcStyle=id=>{const c=dayColor(id);return `--dc:${c};--ondc:${onC(c)}`};
function applyUI(){if(!st.ui.lookC){if(String(st.ui.accent||'').toLowerCase()==='#ff6a33')st.ui.accent='#2e6bff';st.ui.lookC=1}
  const r=document.documentElement,u=st.ui,a=HEX.test(u.accent||'')?u.accent:UIDEF.accent;
  r.style.setProperty('--sig',a);r.style.setProperty('--acc',lum(a)>.3?`light-dark(${shade(a,.72)},${a})`:a);r.style.setProperty('--onacc',lum(a)>.3?`light-dark(${onC(shade(a,.72))},${onC(a)})`:onC(a));
  if(u.theme==='light'||u.theme==='dark')r.setAttribute('data-theme',u.theme);else if(ORIGTHEME)r.setAttribute('data-theme',ORIGTHEME);else r.removeAttribute('data-theme');
  try{const m=document.querySelector('meta[name=theme-color]');if(m)setTimeout(()=>{try{m.content=getComputedStyle(document.body).backgroundColor}catch(x){}},0)}catch(e){}}
function series(){const b=st.body;if(!b)return null;const m={},fm={};
  for(const r of b.weight||[])if(r&&num(r.value)&&r.date)(m[r.date]||(m[r.date]=[])).push(r.value);
  for(const r of b.bodyFat||[])if(r&&num(r.value)&&r.date)(fm[r.date]||(fm[r.date]=[])).push(r.value*100);
  const w=Object.keys(m).sort().map(d=>({d,v:avg(m[d])}));
  for(const p of w){const lo=add(p.d,-6);p.a=avg(w.filter(q=>q.d>=lo&&q.d<=p.d).map(q=>q.v))}
  const bf=Object.keys(fm).sort().map(d=>({d,v:avg(fm[d])}));
  return{w,bf};}
function slope(pts){if(pts.length<5)return null;const x0=Date.parse(pts[0].d);
  const xs=pts.map(p=>(Date.parse(p.d)-x0)/864e5),ys=pts.map(p=>p.v),mx=avg(xs),my=avg(ys);let n=0,q=0;
  xs.forEach((x,i)=>{n+=(x-mx)*(ys[i]-my);q+=(x-mx)**2});return q?n/q*7:null;}
function latest(rows,key){return (rows||[]).filter(x=>x&&num(x[key])).sort((a,b)=>a.date<b.date?1:-1)[0]||null}
function drawChart(){const s=$('#chart');if(!s||!s.clientWidth)return;const W=s.clientWidth,H=s.clientHeight,se=series();
  if(!se||!se.w.length){s.innerHTML='';return}
  const pts=se.w,g=num(st.set.goalWeight)?st.set.goalWeight:null,vals=pts.map(p=>p.v).concat(g==null?[]:[g]);
  const lo=Math.floor(Math.min(...vals)-0.5),hi=Math.ceil(Math.max(...vals)+0.5);
  const pl=W<520?28:38,pr=8,pt=14,pb=24,t0=Date.parse(pts[0].d),t1=Math.max(Date.parse(T),t0+864e5);
  const X=d=>pl+(Date.parse(d)-t0)/(t1-t0)*(W-pl-pr),Y=v=>pt+(hi-v)/((hi-lo)||1)*(H-pt-pb);
  let o='';const step=hi-lo>8?2:1;
  for(let v=lo;v<=hi;v+=step)o+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="gl"/><text x="${pl-6}" y="${(Y(v)+4).toFixed(1)}" class="ax" text-anchor="end">${v}</text>`;
  if(g!=null)o+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(g).toFixed(1)}" y2="${Y(g).toFixed(1)}" class="goal"/>`;
  for(const m of [...new Set(pts.map(p=>p.d.slice(0,7)))]){const d=m+'-01';if(Date.parse(d)<t0)continue;
    o+=`<text x="${X(d).toFixed(1)}" y="${H-6}" class="ax" text-anchor="middle">${new Date(d+'T12:00:00Z').toLocaleDateString('de-DE',{month:'short',timeZone:'UTC'})}</text>`}
  o+=pts.map(p=>`<circle cx="${X(p.d).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="2.4" class="dot"><title>${dl(p.d)}: ${f(p.v,1)} kg (Ø 7 Tage ${f(p.a,1)} kg)</title></circle>`).join('');
  o+='<path class="avg" d="'+pts.map((p,i)=>(i?'L':'M')+X(p.d).toFixed(1)+' '+Y(p.a).toFixed(1)).join('')+'"/>';
  const L=pts[pts.length-1];o+=`<circle cx="${X(L.d).toFixed(1)}" cy="${Y(L.a).toFixed(1)}" r="5" fill="var(--sig)"/>`;
  s.innerHTML=o;}
const chartRO=new ResizeObserver(()=>drawChart());chartRO.observe($('#chart'));

function bars(t){const s=st.set,v=t||{};
  const B=(l,x,g,u)=>{const p=num(x)&&g?Math.min(100,x/g*100):0;
    return `<div class="bar${num(x)&&x>g?' over':''}"><span>${l}</span><div class="t"><i style="width:${p.toFixed(1)}%"></i></div><span class="v">${f(num(x)?x:0,0)} / ${f(g,0)} ${u}</span></div>`};
  return B('Kalorien',v.calories,s.kcal,'kcal')+B('Eiweiß',v.protein,s.protein,'g')+B('Kohlenh.',v.carbs,s.carbs,'g')+B('Fett',v.fat,s.fat,'g');}
function ringHtml(t){const s=st.set,v=t||{},e=N(v.calories),g=s.kcal||1,left=g-e,p=Math.min(1,e/g),C=2*Math.PI*52;
  const M=(l,x,goal,c)=>{x=N(x);const pc=goal?Math.min(100,x/goal*100):0,rest=goal-x;
    return `<div class="mc"><div class="mh"><span>${l}</span><span class="mv"><b>${f(x,0)}</b> / ${f(goal,0)} g</span></div><div class="mt"><i style="width:${pc.toFixed(1)}%;background:${c}"></i></div><div class="ml">${rest>0.5?'noch '+f(rest,0)+' g':rest<-0.5?f(-rest,0)+' g drüber':'Ziel erreicht'}</div></div>`};
  return `<div class="ring" role="img" aria-label="${f(e,0)} von ${f(g,0)} Kilokalorien gegessen"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rt"/><circle cx="60" cy="60" r="52" class="rp${left<0?' over':''}" stroke-dasharray="${(p*C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)"/></svg>
    <div class="rc"><div class="num">${f(Math.abs(left),0)}</div><div class="rl">kcal<br>${left<0?'zu viel':'übrig'}</div></div></div>
    <div>${M('Eiweiß',v.protein,s.protein,'var(--cp)')}${M('Kohlenhydrate',v.carbs,s.carbs,'var(--cc)')}${M('Fett',v.fat,s.fat,'var(--cf)')}</div>
    <p class="rfoot">${f(e,0)} von ${f(g,0)} kcal gegessen · Ballaststoffe ${f(N(v.fiber),0)} / 30 g</p>`;}
/* Mengen-Editor */
let cur=null;
function macrosFor(fd,qty,pi){const g=fd.unit==='portion'?null:(pi>=0&&fd.por&&fd.por[pi]?fd.por[pi].g*qty:qty);
  const k=fd.unit==='portion'?qty:g/100;
  return{grams:g,kcal:fd.kcal*k,p:fd.p*k,c:fd.c*k,f:fd.f*k,fib:N(fd.fib)*k};}
function openAmount(fd,basis){const pi=fd.unit!=='portion'&&fd.por&&fd.por.length?0:-1;cur={fd,qty:fd.unit==='portion'?1:(pi>=0?1:100),pi,basis:basis||'stated'};renderAmount();
  setTimeout(()=>{const el=$('#amount');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest',behavior:'smooth'})},30);}
function renderAmount(){const el=$('#amount');if(!cur){el.innerHTML='';return}const fd=cur.fd,m=macrosFor(fd,cur.qty,cur.pi);
  const opts=fd.unit==='portion'?'<option value="-1">Portion(en)</option>':(fd.por||[]).map((p,i)=>`<option value="${i}"${i===cur.pi?' selected':''}>${esc(p.l)} (${f(p.g,0)} g)</option>`).join('')+`<option value="-1"${cur.pi<0?' selected':''}>Gramm</option>`;
  el.innerHTML=`<div class="amount"><h3>${esc(fd.n)}</h3><div class="grid2"><label>Menge<input id="am-q" type="number" inputmode="decimal" min="0" step="any" value="${cur.qty}"></label><label>Einheit<select id="am-u">${opts}</select></label></div>
    <p class="mac small" id="am-m">${macroLine(m)}</p>
    <div class="row"><button type="button" class="acc" data-act="am-add">Hinzufügen</button><button type="button" class="ghost" data-act="am-x">Abbrechen</button></div></div>`;}
const macroLine=m=>`<b>${f(m.kcal,0)} kcal</b> · ${f(m.p,1)} g Eiweiß · ${f(m.c,1)} g KH · ${f(m.f,1)} g Fett${m.grams?` · ${f(m.grams,0)} g`:''}`;
$('#amount').addEventListener('input',e=>{if(!cur)return;
  if(e.target.id==='am-q')cur.qty=N(e.target.value);
  if(e.target.id==='am-u'){const ni=Number(e.target.value),fd=cur.fd;
    if(fd.unit!=='portion'){if(ni<0&&cur.pi>=0)cur.qty=r1(cur.qty*fd.por[cur.pi].g);else if(ni>=0&&cur.pi<0)cur.qty=1;cur.pi=ni;$('#am-q').value=cur.qty}}
  $('#am-m').innerHTML=macroLine(macrosFor(cur.fd,cur.qty,cur.pi));});
const TAG={eigen:'Meine',rezept:'Rezept',zuletzt:'Zuletzt',base:'',off:''};
function resList(list,act){return list.map((x,i)=>`<li><button type="button" data-act="${act}" data-i="${i}"><span>${esc(x.n)}${TAG[x.src]?`<span class="tag">${TAG[x.src]}</span>`:''}</span><span>${f(x.kcal,0)} kcal / ${x.unit==='portion'?'Portion':'100 g'}</span></button></li>`).join('')}
/* Bilder */
async function loadImg(file){if(window.createImageBitmap){try{return await createImageBitmap(file)}catch(e){}}
  return await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(file)});}
async function toCanvas(file,max){const img=await loadImg(file),w=img.width,h=img.height,s=Math.min(1,max/Math.max(w,h));
  const c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c;}
const toBlob=c=>new Promise(r=>c.toBlob(b=>r(b),'image/jpeg',0.85));
/* Barcode */
let ZX=null;
function loadZX(){if(window.ZXing)return Promise.resolve(window.ZXing);if(ZX)return ZX;
  ZX=new Promise((res,rej)=>{const s=document.createElement('script');s.src='zxing.min.js';s.onload=()=>res(window.ZXing);s.onerror=()=>{ZX=null;rej(new Error('zxing'))};document.head.appendChild(s)});return ZX;}
function decodeCanvas(Z,c){const ctx=c.getContext('2d'),d=ctx.getImageData(0,0,c.width,c.height).data,n=c.width*c.height,lum=new Uint8ClampedArray(n);
  for(let i=0;i<n;i++)lum[i]=(d[i*4]*299+d[i*4+1]*587+d[i*4+2]*114)/1000;
  const hints=new Map();hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);hints.set(Z.DecodeHintType.TRY_HARDER,true);
  const r=new Z.MultiFormatReader();r.setHints(hints);
  return r.decode(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(lum,c.width,c.height)))).getText();}
function rotate(c){const r=document.createElement('canvas');r.width=c.height;r.height=c.width;const x=r.getContext('2d');x.translate(r.width,0);x.rotate(Math.PI/2);x.drawImage(c,0,0);return r}
/* ---------- Training: Muskeln & Figur ---------- */
const MUS={brust:'Brust',sv:'Vordere Schulter',ss:'Seitliche Schulter',sh:'Hintere Schulter',bizeps:'Bizeps',trizeps:'Trizeps',unterarme:'Unterarme',bauch:'Bauch',seitbauch:'Seitliche Bauchmuskeln',trapez:'Nacken (Trapez)',oberer:'Oberer Rücken',lat:'Latissimus',unterer:'Unterer Rücken',po:'Po',quads:'Oberschenkel vorn',adduktoren:'Adduktoren',beinbeuger:'Beinbeuger',waden:'Waden'};
const MORDER=Object.keys(MUS);
/* [Muster im Übungsnamen, Hauptmuskeln, mittrainiert] */
const RULES=[
 [/schragbank|incline/,['brust','sv'],['trizeps']],
 [/bankdr|bench|brustpresse|chest ?press|liegestutz|push-?up/,['brust'],['trizeps','sv']],
 [/dips/,['trizeps','brust'],['sv']],
 [/fliegend|butterfly|cable ?cross|cross ?over|pec ?deck|kabelzug.*brust/,['brust'],['sv']],
 [/schulterdr|military|overhead ?press|\bohp\b|arnold|shoulder ?press/,['sv','ss'],['trizeps','trapez']],
 [/seitheb|seitliches heben|lateral/,['ss'],['trapez']],
 [/frontheb|front ?raise/,['sv'],[]],
 [/xrearx|face ?pull|rear ?delt|hintere schulter|vorgebeugt/,['sh'],['oberer','trapez']],
 [/xupx/,['ss','trapez'],['bizeps']],
 [/shrug|schulterheben/,['trapez'],[]],
 [/latzug|lat-?zug|klimmz|pull-?up|chin-?up|pulldown|lat ?pull/,['lat'],['bizeps','sh','oberer']],
 [/rudern|\brow|t-bar/,['lat','oberer'],['sh','bizeps','trapez']],
 [/pullover/,['lat'],['brust']],
 [/curl|bizeps|biceps/,['bizeps'],['unterarme']],
 [/hammer/,['bizeps','unterarme'],[]],
 [/unterarm|forearm|handgelenk|farmer|wrist/,['unterarme'],[]],
 [/trizeps|triceps|french|pushdown|push ?down|skull|kickback|uberkopf|overhead ?ext|enges bank|close ?grip/,['trizeps'],[]],
 [/kniebeug|squat|hack|beinpress|leg ?press/,['quads','po'],['adduktoren','unterer']],
 [/ausfallschr|lunge|bulgar|split ?squat|step-?up/,['quads','po'],['adduktoren','beinbeuger']],
 [/beinstreck|leg ?ext/,['quads'],[]],
 [/xrdlx|stiff|good ?morning/,['beinbeuger','po'],['unterer']],
 [/kreuzheb|deadlift/,['po','unterer','beinbeuger'],['quads','trapez','unterarme']],
 [/xhamx/,['beinbeuger'],[]],
 [/hip ?thrust|glute|gesass|\bpo\b|abdukt/,['po'],['beinbeuger']],
 [/addukt/,['adduktoren'],[]],
 [/wade|calf|calves/,['waden'],[]],
 [/crunch|bauch|plank|ab ?roll|ab-?wheel|beinheb|leg ?raise|sit-?up|\babs\b|knee ?raise/,['bauch'],['seitbauch']],
 [/russian|seitstutz|side ?plank|oblique|schrag(?!bank)|woodchop|holzhack/,['seitbauch'],['bauch']],
 [/hyperext|ruckenstreck|unterer rucken/,['unterer'],['po','beinbeuger']]];
const GRULES=[[/vorder.*schulter|front.*delt/,['sv']],[/seitl.*schulter|side.*delt/,['ss']],[/hinter.*schulter|rear.*delt/,['sh']],[/schulter|delt|shoulder/,['sv','ss']],
 [/brust|chest/,['brust']],[/bizeps|biceps/,['bizeps']],[/trizeps|triceps/,['trizeps']],[/unterarm/,['unterarme']],[/\barme?\b/,['bizeps','trizeps']],
 [/nacken|trapez/,['trapez']],[/unterer/,['unterer']],[/oberer/,['oberer']],[/(^|[^d])rucken|back|\blat/,['lat','oberer']],
 [/seitl.*bauch|oblique/,['seitbauch']],[/bauch|core|abs/,['bauch']],[/\bpo\b|gesass|glute/,['po']],[/beinbeuger|hamstring/,['beinbeuger']],
 [/addukt/,['adduktoren']],[/wade|calf/,['waden']],[/quad|oberschenkel|beinstreck/,['quads']],[/\bbeine?\b|\blegs?\b/,['quads','beinbeuger','po','waden']]];
const LBL=Object.fromEntries(Object.entries(MUS).map(([k,v])=>[norm(v),k]));
function musclesOf(e){
  let s=' '+norm(e.name||'')+' ';
  s=s.replace(/butterfly reverse|reverse ?butterfly|reverse ?flys?|reverse ?pec ?deck/g,' xrearx ').replace(/aufrechtes rudern|upright ?row/g,' xupx ')
     .replace(/rumanisch\w* kreuzheben|rumanisch\w*|\brdl\b/g,' xrdlx ').replace(/beinbeuger|bein ?curl|leg ?curl/g,' xhamx ');
  const p=new Set(),sc=new Set();
  for(const[re,a,b]of RULES)if(re.test(s)){a.forEach(m=>p.add(m));b.forEach(m=>sc.add(m))}
  const g=norm(e.group||'').trim();
  if(g){const gp=new Set();g.split(/[,/+&]|\bund\b/).map(x=>x.trim()).filter(Boolean).forEach(x=>{if(LBL[x])gp.add(LBL[x]);else for(const[re,a]of GRULES)if(re.test(x)){a.forEach(m=>gp.add(m));break}});
    if(gp.size){p.forEach(m=>{if(!gp.has(m))sc.add(m)});p.clear();gp.forEach(m=>p.add(m))}}
  p.forEach(m=>sc.delete(m));
  return{p:MORDER.filter(m=>p.has(m)),s:MORDER.filter(m=>sc.has(m))};}
function dayMuscles(d){const p=new Set(),sc=new Set();for(const e of d.ex||[]){const m=musclesOf(e);m.p.forEach(x=>p.add(x));m.s.forEach(x=>sc.add(x))}
  return{p:MORDER.filter(m=>p.has(m)),s:MORDER.filter(m=>sc.has(m)&&!p.has(m))};}
const musText=m=>m.p.length?m.p.map(k=>MUS[k]).join(', ')+(m.s.length?' · mit: '+m.s.map(k=>MUS[k]).join(', '):''):'';
/* Figur: linke Körperhälfte, wird gespiegelt. Proportionen ca. 8 Kopflängen */
const rr=(x,y,w,h,r)=>`M${x+r} ${y}h${w-2*r}q${r} 0 ${r} ${r}v${h-2*r}q0 ${r} -${r} ${r}h-${w-2*r}q-${r} 0 -${r} -${r}v-${h-2*r}q0 -${r} ${r} -${r}z`;
const HALF='M50.3 4C43.5 4 41 9.5 41 16.5C41 24 43.8 29.3 46.5 30.6L46.5 34C40.5 35.8 32.5 35.8 27.5 38.3C22.5 40.5 21 45 21 50.5L19.2 70C18.2 77.5 17.2 83.5 17 88L14 112C13.5 116.5 13 119.5 13.5 123.5C13 129.5 15 134 17.6 134C19.6 133.2 20.1 128.5 19.6 124L22 112C24 101 25 93 25.6 86.5L27.4 66C28.2 61.5 29.8 59.2 31 60.5C31.2 72 32.8 85.5 34 96C34.2 101 33.2 105 33 110C32.2 125 33 140 35 156C35.2 163 34.2 170 35 178C36 186 37 196 38 204L36 210C36 213 39 214.3 44 214.3L46.2 213L45.6 204C46 196 46.2 186 46.6 178C47 170 46.2 164 46.6 156C47.6 140 48.6 126 49.2 118L50.3 114Z';
const SS='M28 38.2C23.4 39.3 21 43.6 21 49.6C21.3 53 22 56 23 58.2C23.1 51 24.6 44.6 28.6 40.5Z';
const UA='M17.6 88.2C16 98 14.6 108 14.1 117L17 120.2C19.6 111 22.6 101 25 90.4C23 88.4 20.2 87.6 17.6 88.2Z';
const FRONT=[
 ['trapez',['M46.5 34C42 35.6 36.5 36.6 31.5 38.4C36.5 39.3 41.5 39.6 46.8 39.2Z']],
 ['ss',[SS]],
 ['sv',['M29.6 40C25.6 44 24 51 24.1 58.6C25.4 61 26.8 62.4 28 63C29 56 30.6 49 33.6 43.6C32.6 41.6 31.2 40.4 29.6 40Z']],
 ['brust',['M34.6 42C40 40.2 45.8 40.4 49.5 41.4L49.5 57.8C45 61 39.2 61.6 34.2 59.2C31.4 57.6 29.6 56.2 29 54.4C30.2 48.6 31.8 44.6 34.6 42Z']],
 ['bizeps',['M24.6 62.5C22.2 67 21.2 73 21.6 79.8C22.4 83.8 24 86 25.4 86.2C26.8 80 27.4 72 27.4 65.4C26.6 63.6 25.6 62.6 24.6 62.5Z']],
 ['unterarme',[UA]],
 ['seitbauch',['M32 62.5C36 63.8 40 64.4 42.3 64.8C41.8 76 42 88 42.8 99.2C40 99.6 37 99 34.2 97.2C33.5 85 32.6 72 32 62.5Z']],
 ['bauch',[rr(43.8,62.4,5.7,9.4,2),rr(43.8,73.4,5.7,9.4,2),rr(43.8,84.4,5.7,9.4,2),'M43.8 95.4h5.7v12.6c-2.6-.6-4.6-2.2-5.7-4.6z']],
 ['quads',['M34.8 113C33.5 126 34.5 141 37.5 153C38.3 146 38.6 137 38.8 128C38.5 121 37 116 34.8 113Z','M36.5 111.8C40 111.5 43.5 112.5 46 114.5C46 128 45 141 44.5 153C42.5 156 40.5 156 39 153.5C40.3 143 40.6 130 40.1 121C39.6 117 38.3 114 36.5 111.8Z','M44.8 140C46.6 143 47.4 148 46.6 153C45.6 155.5 44.3 155.5 43.8 154C44 149 44.2 144 44.8 140Z']],
 ['adduktoren',['M47 115.5C48 116.2 48.6 116.8 49 117.4C48.6 125 47.6 132 46 139C45.8 131 46.1 123 47 115.5Z']],
 ['waden',['M36.6 162C35.6 172 36.4 184 38.4 198L40.8 198C41 186 40.6 172 40.2 162Z','M45.6 162C46.2 172 45.8 184 44.8 196L42.6 196C42.6 184 42.6 172 43 162Z']]];
const BACK=[
 ['trapez',['M50.3 31L46.5 34C41 35.8 35.4 36.6 30.4 38.5C35.4 40 40.6 41 46 42C48 42.4 49.4 42.8 50.3 43.2Z']],
 ['oberer',['M50.3 44.2C47 43.8 41 43.2 35.4 42.4C39.4 45.4 43 49.4 45.4 55C47.4 60.6 49 66 50.3 70Z']],
 ['ss',[SS]],
 ['sh',['M29.4 40C25.4 42.6 23.8 48.2 23.8 55C24.8 57 26.2 58.2 27.4 58.6C28.4 52.4 30.4 46.6 34.2 43C32.8 41.6 31.2 40.4 29.4 40Z']],
 ['lat',['M33.2 46C37.6 49 42 53 44.4 58.6C46.4 66 47.6 74 48 82C44.4 86 41 89 38 91C35.6 82 33.2 72 31.8 62C31.6 55.4 32.2 50.4 33.2 46Z']],
 ['trizeps',['M21.6 58.6C20.6 66 20.6 74 21.2 82C22.6 85 24.4 86.2 25.8 85.8C26.8 78 27.4 70 27.2 63.4C25.6 61 23.6 59.4 21.6 58.6Z']],
 ['unterarme',[UA]],
 ['unterer',['M50.3 72L50.3 103C47 103 44.6 101.6 43.6 99C45 94 46.4 89 47.2 84C47.8 79 48.6 75 50.3 72Z']],
 ['po',['M34 104.5C38 101.4 45 101.2 50.3 104.6L50.3 118.4C46 122.4 39 122.4 35.6 118.6C34.2 113.6 33.6 108.6 34 104.5Z']],
 ['beinbeuger',['M35.6 121.6C35 133 36 144 38 154C41 156 44 156 46 153C47.4 142 48.4 131 48.8 122.4C45 124.8 40 124.8 35.6 121.6Z']],
 ['waden',['M36.6 161C34.6 168 35 178 37.6 187C39.6 189.2 41 188.4 41.6 185C41.6 176 41.2 168 40.6 161Z','M42.6 161C43 169 43.2 177 43 185C43.6 188.2 45 189 46 186C46.8 178 47 169 46.2 161Z']]];
function bodySvg(m,color,base,off,line,cls){const P=new Set(m.p),Q=new Set(m.s);
  const part=(k,d)=>{const on=P.has(k),sec=!on&&Q.has(k);return `<path d="${d}" fill="${on||sec?color:off}"${sec?' fill-opacity=".42"':''}/>`};
  const mir=h=>`<g>${h}</g><g transform="matrix(-1 0 0 1 100 0)">${h}</g>`;
  const fig=parts=>mir(`<path d="${HALF}" fill="${base}" stroke="none"/>`)+mir(parts.map(([k,ds])=>ds.map(d=>part(k,d)).join('')).join(''));
  return `<svg class="${cls||''}" viewBox="8 0 164 218" aria-hidden="true"><g stroke="${line}" stroke-width=".7" stroke-linejoin="round">${fig(FRONT)}<g transform="translate(80 0)">${fig(BACK)}</g></g></svg>`;}
const figHero=(m,c)=>bodySvg(m,c,'var(--fig)','var(--fig2)','var(--card)','bodyfig');
const figCard=(m,c,cls)=>bodySvg(m,c,'var(--fig)','var(--fig2)','var(--card)',cls);
const chips=(m,small)=>m.p.map(k=>`<span class="mchip${small?' s f':''}">${MUS[k]}</span>`).join('')+m.s.map(k=>`<span class="mchip o${small?' s':''}">${MUS[k]}</span>`).join('');
const planTxt=e=>`${parseInt(e.sets)||2} Sätze${e.reps?' · '+e.reps+' Wdh.':''}`;
(()=>{const dl_=document.createElement('datalist');dl_.id='mus-list';dl_.innerHTML=[...Object.values(MUS),'Schultern','Rücken','Arme','Beine'].map(v=>`<option value="${esc(v)}">`).join('');document.body.appendChild(dl_)})();

/* ---------- Training ---------- */
const TYP={TraditionalStrengthTraining:'Krafttraining',FunctionalStrengthTraining:'Krafttraining',Soccer:'Fußball',CardioDance:'Tanzen',Running:'Laufen',Walking:'Gehen',Cycling:'Radfahren',HighIntensityIntervalTraining:'HIIT',Flexibility:'Dehnen',CoreTraining:'Core'};
const typ=t=>TYP[t]||String(t||'Training');
const WD=[['So','Sonntag'],['Mo','Montag'],['Di','Dienstag'],['Mi','Mittwoch'],['Do','Donnerstag'],['Fr','Freitag'],['Sa','Samstag']];
let curDay=null,draft=null,pe=null,peDirty=false,delDay=null;
function lastFor(name){const n=norm(name).trim();for(const l of st.logs)for(const e of l.ex||[])if(norm(e.name).trim()===n&&(e.sets||[]).length)return{date:l.date,sets:e.sets};return null}
const lastDay=id=>st.logs.find(l=>l.dayId===id)||null;
const topReps=r=>{const m=String(r||'').match(/(\d+)\s*[-–]\s*(\d+)/);return m?Number(m[2]):(parseInt(r)||null)};
function progress(e,last){const top=topReps(e.reps);if(!last||!top)return null;const ok=last.sets.length&&last.sets.every(s=>N(s.reps)>=top);if(!ok)return null;
  const kg=Math.max(...last.sets.map(s=>N(s.kg)));if(!kg)return{txt:`Letztes Mal alle Sätze mit ${top}+ Wdh. – Zeit für mehr Gewicht.`,kg:null};
  const inc=kg<15?1:kg<60?2.5:5;return{txt:`Letztes Mal alle Sätze mit ${top}+ Wdh. – heute ${f(kg+inc,1)} kg probieren.`,kg:kg+inc};}
function suggest(){const days=st.plan.days||[];if(!days.length)return null;
  const w=WD[new Date(T+'T12:00:00Z').getUTCDay()],re=new RegExp('(^|[^a-zäöü])('+w[0]+'|'+w[1]+')([^a-zäöü]|$)','i');
  const today=st.logs.find(l=>l.date===T&&days.some(d=>d.id===l.dayId));
  const byWd=days.find(d=>re.test(d.name||''));
  const lastL=st.logs.find(l=>days.some(d=>d.id===l.dayId));
  const nextAfter=l=>{const i=days.findIndex(d=>d.id===l.dayId);return days[(i+1)%days.length]};
  if(today)return{day:nextAfter(today),done:today,why:`Als Nächstes – nach „${today.dayName||'Training'}“`};
  if(byWd)return{day:byWd,why:`Laut Plan für heute (${w[1]})`};
  if(!lastL)return{day:days[0],why:'Erster Tag in deinem Plan'};
  return{day:nextAfter(lastL),why:`Reihenfolge: zuletzt „${lastL.dayName||'Training'}“ am ${dl(lastL.date)}`};}
function renderTraining(){const days=st.plan.days||[],sg=suggest(),el=$('#tr-hero');
  $('#tr-sub').textContent=days.length?days.length+' Trainingstage im Plan':'';
  if(!sg){el.innerHTML='<h1 class="dname" style="--dc:var(--sig)">Kein Plan</h1><p class="tmeta">Unten den Beispielplan laden oder im Plan-Editor eigene Tage anlegen.</p>';}
  else{const d=sg.day,m=dayMuscles(d),c=dayColor(d.id),sets=(d.ex||[]).reduce((a,e)=>a+(parseInt(e.sets)||2),0),ld=lastDay(d.id),active=curDay===d.id;
    el.innerHTML=`<div class="th" style="${dcStyle(d.id)}"><div>
      <p class="kick">${sg.done?'Heute erledigt ✓ · ':''}${active?'Läuft gerade':sg.done?'Als Nächstes dran':'Heute dran'}</p>
      <h1 class="dname">${esc(d.name||'Training')}</h1>
      <p class="tmeta">${esc(sg.why)} · ${(d.ex||[]).length} Übungen · ${sets} Sätze${ld?' · zuletzt '+esc(dl(ld.date)):''}</p>
      ${m.p.length?`<div class="mchips">${chips(m)}</div><p class="small" style="color:var(--chalk2);margin:-4px 0 12px">Voll = Hauptmuskel · Rahmen = wird mittrainiert</p>`:''}
      <ol class="exlist">${(d.ex||[]).map(e=>`<li>${esc(e.name)} <span>${esc(planTxt(e))}</span></li>`).join('')}</ol>
      </div><div>${figHero(m,c)}<div class="figcap"><span>vorn</span><span>hinten</span></div>
      <button type="button" class="go" style="margin-top:12px" data-act="${active?'goto-log':'day'}" data-id="${esc(d.id)}">${active?'Zum Training':'Training starten'}</button></div></div>`;}
  $('#day-cards').innerHTML=days.length?days.map(d=>{const m=dayMuscles(d),ld=lastDay(d.id),rec=sg&&sg.day.id===d.id;
    return `<button type="button" class="dcard" style="${dcStyle(d.id)}" data-act="day" data-id="${esc(d.id)}" aria-pressed="${d.id===curDay}">${figCard(m,dayColor(d.id))}
      <span><h3>${esc(d.name||'Tag')}${rec?'<span class="rec">empfohlen</span>':''}</h3><p class="meta">${(d.ex||[]).length} Übungen · ${ld?'zuletzt '+esc(dl(ld.date)):'noch nie trainiert'}</p>
      <span class="mchips" style="margin:0">${m.p.slice(0,6).map(k=>`<span class="mchip s">${MUS[k]}</span>`).join('')}</span></span></button>`}).join('')
    :'<p class="muted">Noch kein Trainingsplan. Lade den Beispielplan oder leg im Editor eigene Tage an.</p>';
  if(curDay&&!days.some(d=>d.id===curDay)){curDay=null;draft=null;$('#log-form').innerHTML=''}}
function startDay(id){const d=(st.plan.days||[]).find(x=>x.id===id);if(!d)return;
  if(curDay===id&&draft){scrollLog();return}curDay=id;
  let saved=null;try{saved=JSON.parse(localStorage.getItem('fit-draft')||'null')}catch(e){}
  if(saved&&saved.dayId===id)draft=saved;
  else draft={dayId:id,date:T,changed:false,ex:(d.ex||[]).map(e=>{const last=lastFor(e.name||''),pr=progress(e,last),n=Math.max(1,Math.min(10,parseInt(e.sets)||2));
    const base=pr&&pr.kg?pr.kg:last?Math.max(...last.sets.map(s=>N(s.kg))):(num(e.kg)?e.kg:'');
    return{name:e.name||'',group:e.group||'',plan:planTxt(e),note:e.note||'',reps:e.reps||'',sets:Array.from({length:n},()=>({kg:base===0?'':base,reps:''}))}})};
  renderTraining();renderLog();scrollLog();}
function scrollLog(){setTimeout(()=>{const el=$('#log-form');if(el&&el.scrollIntoView)el.scrollIntoView({block:'start',behavior:'smooth'})},40)}
function keepDraft(){try{localStorage.setItem('fit-draft',JSON.stringify(draft))}catch(e){}}
function logProgress(){const all=draft.ex.reduce((a,e)=>a+e.sets.length,0),done=draft.ex.reduce((a,e)=>a+e.sets.filter(s=>num(s.reps)&&s.reps>0).length,0);return{all,done}}
function renderLog(){if(!draft){$('#log-form').innerHTML='';return}
  const d=(st.plan.days||[]).find(x=>x.id===draft.dayId),pg=logProgress(),c=dayColor(draft.dayId);
  $('#log-form').innerHTML=`<div style="${dcStyle(draft.dayId)}"><div class="loghead"><h2>${esc(d?d.name:'Training')}</h2><p id="lp-t">${pg.done} von ${pg.all} Sätzen erledigt</p><div class="lp"><i id="lp-b" style="width:${pg.all?(pg.done/pg.all*100).toFixed(0):0}%"></i></div></div>
    <label style="max-width:12em;margin-top:10px">Datum<input type="date" id="log-date" value="${esc(draft.date)}"></label>
    <button type="button" class="ins" data-act="lex-ins" data-e="-1">+ Übung am Anfang einfügen</button>${
    draft.ex.map((e,i)=>{const last=e.name?lastFor(e.name):null,pr=progress(e,last),m=musclesOf(e);return `<div class="ex"><div class="exh"><div>
      ${e.custom?`<input class="exname" placeholder="Name der Übung" aria-label="Name der Übung" data-e="${i}" data-k="name" value="${esc(e.name)}">
        <div class="grid2" style="margin-top:6px"><input placeholder="Wdh." aria-label="Geplante Wiederholungen" data-e="${i}" data-k="preps" value="${esc(e.reps)}"><input list="mus-list" placeholder="Muskel" aria-label="Muskel" data-e="${i}" data-k="group" value="${esc(e.group)}"></div>`
        :`<h3>${i+1}. ${esc(e.name)}</h3><div class="small muted">${esc(e.plan)}${e.note?' · '+esc(e.note):''}</div>`}
      <div class="mchips" id="lm-${i}" style="margin:6px 0 2px">${chips(m,true)}</div>
      ${last?`<div class="small muted">Zuletzt ${esc(dl(last.date))}: ${last.sets.map(s=>esc(f(N(s.kg),1))+' kg × '+esc(s.reps)).join(', ')}</div>`:''}${pr?`<div class="tip">${esc(pr.txt)}</div>`:''}
      </div><div class="exfig" id="lf-${i}">${figCard(m,c)}</div></div>
    ${e.sets.map((s,j)=>{const dn=num(s.reps)&&s.reps>0;return `<div class="set${dn?' done':''}"><span>${dn?'✓':j+1}</span><input type="number" inputmode="decimal" step="0.25" min="0" placeholder="kg" aria-label="${esc(e.name||'Übung')} Satz ${j+1} Gewicht" data-e="${i}" data-s="${j}" data-k="kg" value="${esc(s.kg)}"><input type="number" inputmode="numeric" min="0" placeholder="Wdh.${e.reps?' ('+esc(e.reps)+')':''}" aria-label="${esc(e.name||'Übung')} Satz ${j+1} Wiederholungen" data-e="${i}" data-s="${j}" data-k="reps" value="${esc(s.reps)}"></div>`}).join('')}
    <div class="row" style="margin-top:8px"><button type="button" class="ghost mini" data-act="set-add" data-e="${i}">+ Satz</button>${e.sets.length>1?`<button type="button" class="ghost mini" data-act="set-del" data-e="${i}">− Satz</button>`:''}<button type="button" class="ghost mini" data-act="lex-del" data-e="${i}" style="margin-left:auto">Heute weglassen</button></div></div>
    <button type="button" class="ins" data-act="lex-ins" data-e="${i}">+ Übung hier einfügen</button>`}).join('')}
    ${draft.changed?`<label class="chk"><input type="checkbox" id="log-plan"> Neue Übungen und Reihenfolge auch im Plan speichern</label>`:''}
    <div class="row" style="margin:12px 0 26px"><button type="button" class="go" style="width:auto;flex:1 1 12em" data-act="log-save">Training speichern</button><button type="button" class="ghost" data-act="log-cancel">Verwerfen</button><span id="log-msg" class="small muted"></span></div></div>`;}
$('#log-form').addEventListener('input',e=>{const t=e.target;if(!draft)return;
  if(t.id==='log-date'){draft.date=t.value;keepDraft();return}
  if(t.dataset.e==null)return;const i=+t.dataset.e,ex=draft.ex[i],k=t.dataset.k;
  if(k==='name'||k==='group'||k==='preps'){if(k==='preps')ex.reps=t.value;else ex[k]=t.value;draft.changed=true;keepDraft();
    if(k!=='preps'){const m=musclesOf(ex);$('#lm-'+i).innerHTML=chips(m,true);$('#lf-'+i).innerHTML=figCard(m,dayColor(draft.dayId))}
    if(!$('#log-plan'))renderLogKeepFocus(t);return}
  const s=ex.sets[+t.dataset.s];s[k]=t.value===''?'':Number(t.value);keepDraft();
  const row=t.closest('.set'),dn=num(s.reps)&&s.reps>0;if(row){row.classList.toggle('done',dn);row.firstElementChild.textContent=dn?'✓':(+t.dataset.s+1)}
  const pg=logProgress();$('#lp-t').textContent=`${pg.done} von ${pg.all} Sätzen erledigt`;$('#lp-b').style.width=(pg.all?pg.done/pg.all*100:0).toFixed(0)+'%';});
function renderLogKeepFocus(t){const sel=`[data-e="${t.dataset.e}"][data-k="${t.dataset.k}"]`,pos=t.selectionStart;renderLog();const n=$('#log-form '+sel);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}}
function logInsert(after){draft.ex.splice(after+1,0,{name:'',group:'',plan:'',note:'',reps:'',custom:true,sets:[{kg:'',reps:''},{kg:'',reps:''}]});draft.changed=true;keepDraft();renderLog();
  setTimeout(()=>{const n=$(`#log-form [data-e="${after+1}"][data-k="name"]`);if(n){n.focus();n.scrollIntoView({block:'center',behavior:'smooth'})}},30);}
async function saveLog(){const msg=$('#log-msg');if(!db){msg.textContent='Speichern geht nur in Claude.';return}
  const d=(st.plan.days||[]).find(x=>x.id===draft.dayId),toPlan=!!($('#log-plan')&&$('#log-plan').checked);
  const ex=draft.ex.map(e=>({name:String(e.name||'').trim()||'Übung',sets:e.sets.filter(s=>num(s.reps)&&s.reps>0).map(s=>({kg:num(s.kg)?s.kg:0,reps:s.reps}))})).filter(e=>e.sets.length);
  if(!ex.length){msg.textContent='Trag mindestens einen Satz mit Wiederholungen ein.';return}
  msg.textContent='Speichere …';
  try{await db.collection('logs').doc().set({date:draft.date||T,dayId:draft.dayId,dayName:d?d.name:'',ex,createdAt:Date.now()});
    if(toPlan&&d){const nx=draft.ex.filter(e=>String(e.name||'').trim()).map(e=>{const old=(d.ex||[]).find(x=>norm(x.name).trim()===norm(e.name).trim());
        return old?{...old}:{name:String(e.name).trim(),group:String(e.group||'').trim(),sets:e.sets.length||2,reps:String(e.reps||'').trim(),kg:null,note:''}});
      await db.doc('app/plan').set({days:st.plan.days.map(x=>x.id===d.id?{...x,ex:nx}:x),updatedAt:Date.now()})}
    try{localStorage.removeItem('fit-draft')}catch(e){}draft=null;curDay=null;renderTraining();$('#log-form').innerHTML=`<p class="note">Training gespeichert${toPlan?' und Plan angepasst':''}. Stark!</p>`}
  catch(err){msg.textContent='Nicht gespeichert ('+(err&&err.code||'Fehler')+'). Deine Eingaben bleiben erhalten.'}}
function renderHistory(){const L=st.logs.slice(0,10);
  $('#history').innerHTML=L.length?L.map(l=>{const sets=(l.ex||[]).reduce((a,e)=>a+(e.sets||[]).length,0),vol=(l.ex||[]).reduce((a,e)=>a+(e.sets||[]).reduce((b,s)=>b+N(s.kg)*N(s.reps),0),0);
    return `<details><summary><i class="cdot" style="background:${dayColor(l.dayId)}"></i>${esc(dl(l.date))} · ${esc(l.dayName||'Training')} <span class="muted small" style="margin-left:auto;font-weight:400">${sets} Sätze · ${f(vol,0)} kg</span></summary><ul class="list">${
      (l.ex||[]).map(e=>`<li><span>${esc(e.name)}</span><span>${(e.sets||[]).map(s=>esc(f(N(s.kg),1))+'×'+esc(s.reps)).join(', ')}</span></li>`).join('')}</ul></details>`}).join('')
    :'<p class="muted">Noch keine Trainings eingetragen.</p>';}
/* Plan-Editor */
const newEx=()=>({name:'',sets:2,reps:'',kg:'',group:''});
const pmTxt=e=>{const m=musclesOf(e);return m.p.length?'Figur: '+musText(m):(String(e.name||'').trim()?'Muskel nicht erkannt – bitte unten eintragen':'')};
function renderPlanEditor(){if(!pe)pe=JSON.parse(JSON.stringify(st.plan.days||[]));
  const ins=(i,j,t)=>`<button type="button" class="ins" data-act="pex-ins" data-pd="${i}" data-px="${j}">+ ${t||'Übung hier einfügen'}</button>`;
  $('#plan-editor').innerHTML=pe.length?pe.map((d,i)=>`<div class="pday" style="border-left:6px solid ${d.id?dayColor(d.id):'var(--line)'}">
    <div class="pdh"><input aria-label="Name des Trainingstags" data-pd="${i}" data-pf="name" value="${esc(d.name)}" placeholder="Name des Tages">
      <button type="button" class="ghost mini ic" data-act="pday-up" data-pd="${i}" aria-label="Tag nach oben"${i===0?' disabled':''}>↑</button><button type="button" class="ghost mini ic" data-act="pday-down" data-pd="${i}" aria-label="Tag nach unten"${i===pe.length-1?' disabled':''}>↓</button><button type="button" class="ghost mini ic" data-act="pday-del" data-pd="${i}" aria-label="Tag löschen">✕</button></div>
    ${ins(i,0,(d.ex||[]).length?'Übung am Anfang einfügen':'Erste Übung hinzufügen')}
    ${(d.ex||[]).map((e,j)=>`<div class="pexc">
      <div class="pex"><span class="pnum">${j+1}</span><input aria-label="Übung" placeholder="Name der Übung" data-pd="${i}" data-px="${j}" data-pf="name" value="${esc(e.name)}">
        <span class="pbt"><button type="button" class="ghost mini ic" data-act="pex-up" data-pd="${i}" data-px="${j}" aria-label="Übung nach oben"${j===0?' disabled':''}>↑</button><button type="button" class="ghost mini ic" data-act="pex-down" data-pd="${i}" data-px="${j}" aria-label="Übung nach unten"${j===d.ex.length-1?' disabled':''}>↓</button><button type="button" class="ghost mini ic" data-act="pex-del" data-pd="${i}" data-px="${j}" aria-label="Übung entfernen">✕</button></span></div>
      <div class="pex2"><label>Sätze<input type="number" inputmode="numeric" min="1" max="10" data-pd="${i}" data-px="${j}" data-pf="sets" value="${esc(e.sets)}"></label><label>Wdh.<input placeholder="z. B. 8-12" data-pd="${i}" data-px="${j}" data-pf="reps" value="${esc(e.reps)}"></label><label>Start-kg<input type="number" inputmode="decimal" step="0.25" data-pd="${i}" data-px="${j}" data-pf="kg" value="${esc(e.kg)}"></label></div>
      <label style="margin:0">Muskel (optional, sonst automatisch)<input list="mus-list" placeholder="z. B. Hintere Schulter" data-pd="${i}" data-px="${j}" data-pf="group" value="${esc(e.group)}"></label>
      <p class="pm" id="pm-${i}-${j}">${esc(pmTxt(e))}</p></div>${ins(i,j+1)}`).join('')}</div>`).join('')
    :'<p class="muted small">Noch keine Tage im Plan.</p>';
  $('#plan-dirty').textContent=peDirty?'Ungespeicherte Änderungen':'';}
function peFocus(i,j){setTimeout(()=>{const n=$(`#plan-editor [data-pd="${i}"][data-px="${j}"][data-pf="name"]`);if(n){n.focus();n.scrollIntoView({block:'center',behavior:'smooth'})}},30)}
const peMove=(arr,i,k)=>{const j=i+k;if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]]};
$('#plan-editor').addEventListener('input',e=>{const t=e.target;if(t.dataset.pd==null)return;peDirty=true;$('#plan-dirty').textContent='Ungespeicherte Änderungen';
  const i=+t.dataset.pd,d=pe[i];if(t.dataset.px==null){d.name=t.value;return}
  const j=+t.dataset.px,fl=t.dataset.pf,x=d.ex[j];x[fl]=fl==='sets'?(Number(t.value)||''):fl==='kg'?(t.value===''?'':Number(t.value)):t.value;
  if(fl==='name'||fl==='group'){const p=$(`#pm-${i}-${j}`);if(p)p.textContent=pmTxt(x)}});
async function savePlan(){const msg=$('#plan-msg');if(!db){msg.textContent='Speichern geht nur in Claude.';return}
  const days=pe.map(d=>({id:d.id||uid(),name:String(d.name||'Tag').trim()||'Tag',ex:(d.ex||[]).filter(e=>String(e.name||'').trim()).map(e=>({name:String(e.name).trim(),group:String(e.group||'').trim(),sets:Number(e.sets)||2,reps:String(e.reps||'').trim(),kg:num(e.kg)?e.kg:null,note:String(e.note||'').trim()}))}));
  msg.textContent='Speichere …';
  try{await db.doc('app/plan').set({days,updatedAt:Date.now()});peDirty=false;pe=null;msg.textContent='Plan gespeichert.';$('#plan-dirty').textContent=''}catch(err){msg.textContent='Nicht gespeichert ('+(err&&err.code||'Fehler')+').'}}
/* ---------- Speicher-Ersatz für den übernommenen Trainingsteil ---------- */
const db={doc(p){return{set:async v=>{if(p==='app/plan'){st.plan={days:Array.isArray(v.days)?v.days:[]};persist();setTimeout(onPlan,0)}},delete:async()=>{}}},
  collection(n){return{doc(){return{set:async v=>{if(n==='logs'){st.logs.push({...v,_id:uid()});st.logs.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:N(b.createdAt)-N(a.createdAt));persist();setTimeout(onLogs,0)}}}}}}};
function onPlan(){renderTraining();renderDayColors();if(draft)renderLog();if(!peDirty){pe=null;renderPlanEditor()}}
function onLogs(){renderHistory();renderTraining();renderKoerper()}
function saveUI(){applyUI();persist();renderAccent();renderDayColors();renderTraining();renderHistory();drawChart()}

/* ---------- Freunde (Supabase) ---------- */
/* Öffentliche Zugangsdaten des Freunde-Servers. Der Schlüssel ist der „publishable/anon key“ –
   er darf im Code stehen; geschützt wird alles durch die Funktionen in supabase/schema.sql. */
const FS_URL='https://gtfrxusbbrbuhtynvefo.supabase.co';
const FS_KEY='sb_publishable_j_DHtICy0yk9DGQi1XhrWw_jnfRRusS';
const FSKEY='formsache-friends';
const APPURL=(()=>{try{return new URL('./',location.href).href}catch(e){return location.href}})();
let fsst={session:null,me:null,share:{food:true,train:true,weight:false},pushed:{},ov:null,ovAt:0,lost:false};
try{const s=JSON.parse(localStorage.getItem(FSKEY)||'null');if(s&&typeof s==='object')fsst={...fsst,...s,share:{...fsst.share,...(obj(s.share)||{})},pushed:obj(s.pushed)||{}}}catch(e){}
let fsErr='',fsMsg='',fsBusy=false,fsWeek='cur',fsArm=null,fsTimer=null,fsAuthP=null;
const fsOn=()=>/^https?:\/\//.test(FS_URL)&&FS_KEY.length>10;
function fsSave(){try{localStorage.setItem(FSKEY,JSON.stringify(fsst))}catch(e){}}
const fsFmt=c=>String(c||'').replace(/^(...)(...)$/,'$1 $2');
const fsMon=d=>{const wd=new Date(d+'T12:00:00Z').getUTCDay();return add(d,-((wd+6)%7))};
function fsKW(d){const t=new Date(d+'T12:00:00Z');t.setUTCDate(t.getUTCDate()+3-((t.getUTCDay()+6)%7));const j=new Date(Date.UTC(t.getUTCFullYear(),0,4));
  return 1+Math.round(((t-j)/864e5-3+((j.getUTCDay()+6)%7))/7)}

/* Verbindung: anonyme Anmeldung + Funktionsaufrufe, ohne Zusatzbibliothek */
async function fsPost(path,body,token){const h={apikey:FS_KEY,'Content-Type':'application/json'};if(token)h.Authorization='Bearer '+token;
  const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),15000);
  let r;try{r=await fetch(FS_URL+path,{method:'POST',headers:h,body:JSON.stringify(body||{}),signal:ctl.signal})}
  catch(e){const er=new Error('Keine Verbindung zum Server.');er.status=0;throw er}finally{clearTimeout(tm)}
  const tx=await r.text();let j=null;try{j=tx?JSON.parse(tx):null}catch(e){}
  if(!r.ok){let m=String((j&&(j.message||j.msg||j.error_description||j.error))||('Serverfehler '+r.status));
    if(/anonymous sign-ins are disabled/i.test(m))m='Der Freunde-Server nimmt gerade keine Anmeldungen an (anonyme Anmeldung ist in Supabase ausgeschaltet).';
    else if(/rate limit|too many/i.test(m))m='Zu viele Versuche in kurzer Zeit. Bitte später nochmal probieren.';
    else if(/could not find the function|schema cache/i.test(m))m='Die Freunde-Datenbank ist noch nicht eingerichtet.';
    const er=new Error(m);er.status=r.status;throw er}
  return j}
function fsSess(j){if(!j||!j.access_token||!j.refresh_token)throw new Error('Anmeldung fehlgeschlagen.');
  fsst.session={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:N(j.expires_at)||Math.floor(Date.now()/1000)+(N(j.expires_in)||3600)};fsSave();return fsst.session}
function fsAuth(force){if(fsAuthP)return fsAuthP;
  fsAuthP=(async()=>{const s=fsst.session;
    if(s&&!force&&s.expires_at*1000>Date.now()+60000)return s;
    if(s&&s.refresh_token){try{return fsSess(await fsPost('/auth/v1/token?grant_type=refresh_token',{refresh_token:s.refresh_token}))}
      catch(e){if(e.status>=400&&e.status<500){fsst.session=null;fsst.me=null;fsst.ov=null;fsst.lost=true;fsSave();throw new Error('Deine Anmeldung ist abgelaufen. Bitte mach unten neu mit.')}throw e}}
    if(fsst.me)throw new Error('Anmeldung fehlt. Bitte mach unten neu mit.');
    return fsSess(await fsPost('/auth/v1/signup',{data:{}}))})().finally(()=>{fsAuthP=null});
  return fsAuthP}
async function fsRpc(fn,args){let s=await fsAuth();
  try{return await fsPost('/rest/v1/rpc/'+fn,args,s.access_token)}
  catch(e){if(e.status===401){s=await fsAuth(true);return await fsPost('/rest/v1/rpc/'+fn,args,s.access_token)}throw e}}

/* Wochenwerte aus den Daten auf diesem Gerät */
const fsE1=s=>N(s.kg)*(1+Math.min(N(s.reps),12)/30);   // geschätztes Maximalgewicht (Epley)
function fsBest(logs){const m={};
  for(const l of logs)for(const e of l.ex||[]){const k=norm(e.name).trim();if(!k)continue;let b=m[k]||null;
    for(const s of e.sets||[]){const kg=N(s.kg),r=N(s.reps);if(!(r>0))continue;
      if(kg>0){const v=fsE1(s);if(!b||b.bw||v>b.v)b={n:String(e.name).trim(),v,kg,reps:r,bw:false}}
      else if(!b||(b.bw&&r>b.v))b={n:String(e.name).trim(),v:r,kg:0,reps:r,bw:true}}
    if(b)m[k]=b}
  return m}
function fsStreak(){let d=dayList(T).length?T:add(T,-1),n=0;while(n<999&&dayList(d).length){n++;d=add(d,-1)}return n}
function fsStats(mon,all){const end=add(mon,6),sh=all?{food:true,train:true,weight:true}:fsst.share,kt=N(st.set.kcal),pt=N(st.set.protein),days=[];
  let inT=0,prot=0,tracked=0,ks=0;
  for(let i=0;i<7;i++){const d=add(mon,i);if(d>T)break;const t=dayTotals(d);if(!t)continue;tracked++;ks+=t.calories;
    const ok=kt>0&&Math.abs(t.calories-kt)<=kt*.1,pok=pt>0&&t.protein>=pt*.9;if(ok)inT++;if(pok)prot++;
    days.push({d,k:Math.round(t.calories),p:Math.round(t.protein),ok:ok?1:0})}
  const lw=st.logs.filter(l=>l.date>=mon&&l.date<=end),before=st.logs.filter(l=>l.date<mon),now=fsBest(lw),best=fsBest(before),ref=fsBest(before.filter(l=>l.date>=add(mon,-28)));
  let vol=0,sets=0;for(const l of lw)for(const e of l.ex||[])for(const s of e.sets||[]){if(!(N(s.reps)>0))continue;sets++;vol+=N(s.kg)*N(s.reps)}
  const prs=[],prog=[];
  for(const k in now){const a=now[k],b=best[k],c=ref[k];
    if(b&&b.bw===a.bw&&a.v>b.v+1e-9)prs.push({n:a.n.slice(0,40),kg:r1(a.kg),r:a.reps});
    if(c&&c.bw===a.bw&&c.v>0)prog.push({n:a.n.slice(0,40),pct:r1((a.v/c.v-1)*100)})}
  prog.sort((x,y)=>y.pct-x.pct);
  const pb={k:inT*10,p:prot*5,t:tracked*2,s:Math.min(lw.length,6)*10,r:Math.min(prs.length,5)*10};
  const data={v:1,pts:pb.k+pb.p+pb.t+pb.s+pb.r,pb};
  if(sh.food)data.n={days,kt:Math.round(kt),pt:Math.round(pt),inT,prot,tracked,avg:tracked?Math.round(ks/tracked):null,streak:mon===fsMon(T)?fsStreak():null};
  if(sh.train)data.t={s:lw.length,vol:Math.round(vol),sets,prs:prs.slice(0,5),prog:prog.slice(0,5),avg:prog.length?r1(avg(prog.map(x=>x.pct))):null};
  if(sh.weight){const ws=a=>{const v=st.weights.filter(w=>w.date>=a&&w.date<=add(a,6)&&N(w.kg)>0).map(w=>N(w.kg));return v.length?avg(v):null};
    const a=ws(mon),b=ws(add(mon,-7));if(a!=null&&b!=null)data.w={d:r1(a-b)}}
  return data}

/* Hochladen: nur wenn sich etwas geändert hat */
function fsDirty(){if(!fsOn()||!fsst.me)return;clearTimeout(fsTimer);fsTimer=setTimeout(()=>fsPush(),8000)}
async function fsPush(){if(!fsOn()||!fsst.me)return;const cur=fsMon(T),prev=add(cur,-7);
  for(const w of [cur,prev]){const data=fsStats(w),sig=JSON.stringify(data);if(fsst.pushed[w]===sig)continue;
    try{await fsRpc('fs_push',{p_week:w,p_data:data});fsst.pushed[w]=sig}catch(e){break}}
  for(const k of Object.keys(fsst.pushed))if(k<prev)delete fsst.pushed[k];fsSave()}
async function fsLoad(keep){if(!fsOn()||!fsst.me)return;fsBusy=true;renderFreunde();
  try{await fsPush();const o=await fsRpc('fs_overview',{});
    if(o&&o.me){fsst.me=o.me;fsst.ov=o;fsst.ovAt=Date.now();if(!keep)fsErr=''}else{fsst.me=null;fsst.ov=null;fsst.pushed={};fsErr='Dein Freunde-Profil gibt es nicht mehr. Du kannst unten neu mitmachen.'}
    fsSave()}
  catch(e){fsErr=e.message||'Laden hat nicht geklappt.'}
  finally{fsBusy=false;renderFreunde()}}
function fsOpen(){renderFreunde();if(fsst.me&&!fsBusy&&Date.now()-fsst.ovAt>20000)fsLoad()}

/* Aktionen */
async function fsDo(fn,ok){fsErr='';fsMsg='';fsBusy=true;renderFreunde();
  try{const r=await fn();if(ok)fsMsg=ok(r)||''}catch(e){fsErr=e.message||'Das hat nicht geklappt.'}
  finally{fsBusy=false}
  if(fsst.me)await fsLoad(true);else renderFreunde()}
function fsJoin(){const name=String(($('#fs-name')||{}).value||'').trim();
  if(!name){fsErr='Gib einen Namen ein, unter dem dich deine Freunde sehen.';renderFreunde();return}
  fsDo(async()=>{const me=await fsRpc('fs_me',{p_name:name});if(!me)throw new Error('Anmeldung fehlgeschlagen.');fsst.me=me;fsst.lost=false;fsst.pushed={};fsSave()},
    ()=>'Du bist dabei. Teil jetzt deinen Code mit Freunden.')}
function fsAdd(){const c=String(($('#fs-code')||{}).value||'').trim();
  if(c.replace(/[^a-z0-9]/gi,'').length!==6){fsErr='Ein Freundes-Code hat 6 Zeichen.';renderFreunde();return}
  fsDo(()=>fsRpc('fs_add',{p_code:c}),r=>r&&r.status==='accepted'?`Du und ${r.name} seid jetzt Freunde.`:`Anfrage an ${r?r.name:'?'} geschickt. Sobald sie angenommen ist, seht ihr euch.`)}
async function fsShare(){const c=fsFmt(fsst.me&&fsst.me.code),txt=`Miss dich mit mir in Formsache! Mein Freundes-Code: ${c}\nDie App: ${APPURL}`;
  try{if(navigator.share){await navigator.share({text:txt});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(txt);fsMsg='Text kopiert – jetzt zum Beispiel in WhatsApp einfügen.'}catch(e){fsMsg='Dein Code: '+c}
  fsErr='';renderFreunde()}

/* Anzeige */
const fsFriendStats=(f,w)=>f&&f.stats&&obj(f.stats[w])||null;
function fsDetail(d,isMe,fo){if(!d)return '<p class="small muted">Für diese Woche noch keine Werte.</p>';const pb=obj(d.pb)||{},n=obj(d.n),t=obj(d.t),out=[];
  out.push(`<p class="small muted" style="margin:2px 0 10px">Ernährung ${N(pb.k)+N(pb.p)+N(pb.t)} Punkte · Training ${N(pb.s)+N(pb.r)} Punkte</p>`);
  if(n){const ds=(Array.isArray(n.days)?n.days:[]).filter(x=>x&&/^\d{4}-\d\d-\d\d$/.test(x.d)),kt=N(n.kt),mx=Math.max(kt*1.3,...ds.map(x=>N(x.k)),1),mon=ds.length?fsMon(ds[0].d):null;
    const cols=[0,1,2,3,4,5,6].map(i=>{const d=mon?add(mon,i):null,x=ds.find(y=>y.d===d);return x?`<i class="${x.ok?'ok':''}" style="height:${Math.max(4,Math.round(N(x.k)/mx*100))}%" title="${esc(f(N(x.k)))} kcal"></i>`:'<i style="height:0"></i>'}).join('');
    out.push(`<h3 class="fsh">Ernährung</h3><div class="stats fsst">
      <div><p class="num">${N(n.inT)}<small>/7</small></p><p class="small muted">Tage im Kalorienziel</p></div>
      <div><p class="num">${n.avg!=null?f(N(n.avg)):'–'}</p><p class="small muted">Ø kcal pro Tag${kt?` (Ziel ${f(kt)})`:''}</p></div>
      <div><p class="num">${N(n.prot)}<small>/7</small></p><p class="small muted">Tage Eiweißziel${N(n.pt)?` (${f(N(n.pt))} g)`:''}</p></div>
      <div><p class="num">${n.streak!=null?N(n.streak):N(n.tracked)}</p><p class="small muted">${n.streak!=null?'Tage am Stück eingetragen':'Tage eingetragen'}</p></div></div>
      ${ds.length?`<div class="fsdays" style="--kt:${kt?Math.round(kt/mx*100):0}%">${cols}</div><div class="fsdl"><span>Mo</span><span>Di</span><span>Mi</span><span>Do</span><span>Fr</span><span>Sa</span><span>So</span></div>`:''}`)}
  else out.push('<p class="small muted">Ernährung wird nicht geteilt.</p>');
  if(t){const prs=Array.isArray(t.prs)?t.prs:[],pg=Array.isArray(t.prog)?t.prog.filter(x=>N(x.pct)!==0):[];
    out.push(`<h3 class="fsh">Training</h3><div class="stats fsst">
      <div><p class="num">${N(t.s)}</p><p class="small muted">Trainings</p></div>
      <div><p class="num">${N(t.vol)>=1000?f(N(t.vol)/1000,1)+'<small> t</small>':f(N(t.vol))+'<small> kg</small>'}</p><p class="small muted">bewegtes Gewicht</p></div>
      <div><p class="num">${N(t.sets)}</p><p class="small muted">Sätze</p></div>
      <div><p class="num">${t.avg!=null?(N(t.avg)>0?'+':'')+f(N(t.avg),1)+'<small> %</small>':'–'}</p><p class="small muted">Ø Steigerung (4 Wochen)</p></div></div>
      ${prs.length?`<p class="small" style="margin:12px 0 4px;font-weight:600">Neue Bestleistungen</p><ul class="list">${prs.map(p=>`<li><span>${esc(p.n)}</span><span>${N(p.kg)>0?esc(f(N(p.kg),N(p.kg)%1?1:0))+' kg × ':''}${N(p.r)} Wdh.</span></li>`).join('')}</ul>`:''}
      ${pg.length?`<p class="small" style="margin:12px 0 4px;font-weight:600">Stärkste Steigerung</p><ul class="list">${pg.slice(0,3).map(p=>`<li><span>${esc(p.n)}</span><span>${N(p.pct)>0?'+':''}${esc(f(N(p.pct),1))} %</span></li>`).join('')}</ul>`:''}`)}
  else out.push('<p class="small muted">Training wird nicht geteilt.</p>');
  if(d.w&&num(d.w.d))out.push(`<p class="small" style="margin-top:10px">Gewicht zur Vorwoche: <b>${d.w.d>0?'+':''}${esc(f(d.w.d,1))} kg</b></p>`);
  if(!isMe&&fo){if(fo.updated)out.push(`<p class="small muted" style="margin-top:10px">Zuletzt aktualisiert: ${esc(new Date(fo.updated).toLocaleString('de-DE',{timeZone:TZ,weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'}))}</p>`);
    out.push(`<div class="row" style="margin-top:8px"><button type="button" class="ghost mini" data-act="fs-rm" data-id="${esc(fo.id)}">${fsArm==='rm'+fo.id?'Wirklich entfernen?':'Als Freund entfernen'}</button></div>`)}
  return out.join('')}
function renderFreunde(){const hero=$('#fs-hero'),body=$('#fs-body'),sub=$('#fs-sub');if(!hero||!body)return;
  const open=new Set([...body.querySelectorAll('details[open][data-k]')].map(x=>x.dataset.k));
  renderFreunde2(hero,body,sub);body.querySelectorAll('details[data-k]').forEach(x=>{if(open.has(x.dataset.k))x.open=true})}
function renderFreunde2(hero,body,sub){
  const msg=(fsErr?`<div class="note fserr">${esc(fsErr)}</div>`:'')+(fsMsg?`<div class="note">${esc(fsMsg)}</div>`:'');
  const head=(t,m)=>`<h1 class="dname" style="--dc:var(--sig)">${t}</h1><p class="tmeta">${m}</p>`;
  if(!fsOn()){sub.textContent='';hero.innerHTML=head('Bald da','Die Freunde-Funktion wird gerade eingerichtet.');body.innerHTML='';return}
  if(!fsst.me){sub.textContent='';hero.innerHTML=head('Gemeinsam','Miss dich mit Freunden – Punkte für Ernährung und Training.');
    body.innerHTML=`${msg}<h2>Mitmachen</h2>
      <p>Du bekommst einen Freundes-Code. Den schickst du an Freunde, sie tippen ihn in ihrer Formsache ein – und ihr seht euch gegenseitig in der Wochen-Rangliste.</p>
      <form id="fs-join" class="card"><label>Dein Name für die Rangliste<input id="fs-name" maxlength="30" autocomplete="nickname" value="${esc(st.profile.name||'')}"></label>
        <div class="row" style="margin-top:12px"><button type="submit" class="acc"${fsBusy?' disabled':''}>${fsBusy?'Moment …':'Mitmachen'}</button></div></form>
      <p class="small muted">Dafür geht deine Wochenübersicht an den Freunde-Server (Supabase, Rechenzentrum in der EU): Punkte, Tageskalorien und Eiweiß sowie eine Trainings-Zusammenfassung. Einzelne Mahlzeiten, dein Profil und deine Körperwerte bleiben auf dem Handy. Was geteilt wird, kannst du danach einstellen, und du kannst jederzeit austreten – dann wird alles auf dem Server gelöscht.</p>
      ${fsPoints()}`;return}
  const ov=fsst.ov||{friends:[]},fr=Array.isArray(ov.friends)?ov.friends:[],acc=fr.filter(x=>x.status==='accepted'),inc=fr.filter(x=>x.status==='pending'&&x.incoming),out=fr.filter(x=>x.status==='pending'&&!x.incoming);
  const cur=fsMon(T),w=fsWeek==='prev'?add(cur,-7):cur,me=fsStats(w,true);
  const rows=[{me:true,name:'Du',d:me,pts:N(me.pts)},...acc.map(x=>{const d=fsFriendStats(x,w);return{f:x,name:x.name,d,pts:d?N(d.pts):0}})].sort((a,b)=>b.pts-a.pts||(a.me?-1:b.me?1:0));
  let rk=0,last=null;rows.forEach((r,i)=>{if(r.pts!==last){rk=i+1;last=r.pts}r.rk=rk});
  const mx=Math.max(1,...rows.map(r=>r.pts)),mine=rows.find(r=>r.me),left=fsWeek==='prev'?0:6-((new Date(T+'T12:00:00Z').getUTCDay()+6)%7);
  sub.textContent=`KW ${fsKW(w)}`+(fsBusy?' · lädt …':'');
  hero.innerHTML=acc.length?head(`Platz ${mine.rk}`,`von ${rows.length} · ${f(mine.pts)} Punkte · ${fsWeek==='prev'?'letzte Woche':left?`noch ${left} ${left===1?'Tag':'Tage'}`:'letzter Tag der Woche'}`)
    :head('Noch allein',`${f(mine.pts)} Punkte diese Woche · füg unten Freunde per Code hinzu.`);
  body.innerHTML=`${msg}
    <div class="seg fsseg" role="group" aria-label="Woche"><button type="button" data-act="fs-week" data-w="cur" aria-pressed="${fsWeek!=='prev'}">Diese Woche</button><button type="button" data-act="fs-week" data-w="prev" aria-pressed="${fsWeek==='prev'}">Letzte Woche</button></div>
    <h2>Rangliste</h2>
    <div class="fslist">${rows.map(r=>`<details class="fsr${r.me?' me':''}" data-k="r-${r.me?'me':esc(r.f.id)}"${r.me&&rows.length===1?' open':''}><summary><span class="fsrk">${r.rk}</span><span class="fsn">${esc(r.name)}</span><span class="fsb"><i style="width:${Math.round(r.pts/mx*100)}%"></i></span><span class="fsp">${f(r.pts)}</span></summary><div class="fsd">${fsDetail(r.d,r.me,r.f)}</div></details>`).join('')}</div>
    ${inc.length?`<h2 style="margin-top:28px">Anfragen</h2><ul class="list">${inc.map(x=>`<li><span><b>${esc(x.name)}</b> möchte mit dir befreundet sein</span><span class="row"><button type="button" class="acc mini" data-act="fs-yes" data-id="${esc(x.id)}">Annehmen</button><button type="button" class="ghost mini" data-act="fs-no" data-id="${esc(x.id)}">Ablehnen</button></span></li>`).join('')}</ul>`:''}
    <h2 style="margin-top:28px">Freunde hinzufügen</h2>
    <div class="card"><p class="small muted" style="margin:0">Dein Freundes-Code</p><p class="fscode">${esc(fsFmt(fsst.me.code))}</p>
      <div class="row"><button type="button" class="acc" data-act="fs-share">Code teilen</button></div>
      <form id="fs-addf" style="margin-top:16px"><label>Code eines Freundes<input id="fs-code" maxlength="9" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="z. B. K7Q 3MX"></label>
        <div class="row" style="margin-top:10px"><button type="submit"${fsBusy?' disabled':''}>Hinzufügen</button></div></form></div>
    ${out.length?`<p class="small muted" style="margin-top:6px">Wartet auf Bestätigung:</p><ul class="list">${out.map(x=>`<li><span>${esc(x.name)}</span><button type="button" class="ghost mini" data-act="fs-rm" data-id="${esc(x.id)}">${fsArm==='rm'+x.id?'Wirklich zurückziehen?':'Zurückziehen'}</button></li>`).join('')}</ul>`:''}
    <div class="row" style="margin-top:14px"><button type="button" class="ghost mini" data-act="fs-reload"${fsBusy?' disabled':''}>Aktualisieren</button><span class="small muted">${fsst.ovAt?'Stand '+esc(hm(fsst.ovAt)):''}</span></div>
    ${fsPoints()}
    <details style="margin-top:12px" data-k="share"><summary>Was deine Freunde sehen</summary>
      <p class="small muted">Name und Punkte sehen deine Freunde immer.</p>
      <label class="chk"><input type="checkbox" data-fs-share="food"${fsst.share.food?' checked':''}>Kalorien und Eiweiß (Tageswerte)</label>
      <label class="chk"><input type="checkbox" data-fs-share="train"${fsst.share.train?' checked':''}>Training (Einheiten, Volumen, Bestleistungen)</label>
      <label class="chk"><input type="checkbox" data-fs-share="weight"${fsst.share.weight?' checked':''}>Gewichtsveränderung zur Vorwoche</label>
      <form id="fs-ren" style="margin-top:16px"><label>Dein Name in der Rangliste<input id="fs-newname" maxlength="30" value="${esc(fsst.me.name)}"></label><div class="row" style="margin-top:10px"><button type="submit" class="ghost mini">Namen ändern</button></div></form>
      <div style="margin-top:18px"><button type="button" class="ghost mini" data-act="fs-leave">${fsArm==='leave'?'Wirklich austreten? Nochmal tippen':'Freunde-Funktion verlassen'}</button>
      <p class="small muted">Löscht dein Profil, deine Freundschaften und alle geteilten Werte vom Server. Deine Daten auf dem Handy bleiben.</p></div>
    </details>`}
function fsPoints(){return `<details style="margin-top:24px" data-k="pts"><summary>So gibt es Punkte</summary><ul class="list small">
  <li><span>Tag im Kalorienziel (± 10 %)</span><b>10</b></li>
  <li><span>Tag mit Eiweißziel (mind. 90 %)</span><b>5</b></li>
  <li><span>Tag mit eingetragenem Essen</span><b>2</b></li>
  <li><span>Training (bis 6 pro Woche)</span><b>10</b></li>
  <li><span>Neue Bestleistung (bis 5 pro Woche)</span><b>10</b></li></ul>
  <p class="small muted">Jeder zählt gegen seine eigenen Ziele aus den Optionen – wer weniger isst, bekommt also nicht mehr Punkte. Eine Bestleistung ist ein neues Höchstgewicht für eine Übung, geschätzt aus Gewicht und Wiederholungen. Die Woche startet montags neu.</p></details>`}

document.addEventListener('submit',e=>{const id=e.target.id;if(!['fs-join','fs-addf','fs-ren'].includes(id))return;e.preventDefault();
  if(id==='fs-join')fsJoin();else if(id==='fs-addf')fsAdd();
  else{const n=String($('#fs-newname').value||'').trim();if(!n)return;fsDo(async()=>{fsst.me=await fsRpc('fs_me',{p_name:n});fsSave()},()=>'Name geändert.')}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="fs-"]');if(!b)return;const a=b.dataset.act,id=b.dataset.id;
  if(a!=='fs-rm'&&a!=='fs-leave')fsArm=null;
  if(a==='fs-week'){fsWeek=b.dataset.w;renderFreunde()}
  else if(a==='fs-share')fsShare();
  else if(a==='fs-reload'){fsErr='';fsMsg='';fsLoad()}
  else if(a==='fs-yes')fsDo(()=>fsRpc('fs_answer',{p_other:id,p_accept:true}),()=>'Angenommen.');
  else if(a==='fs-no')fsDo(()=>fsRpc('fs_answer',{p_other:id,p_accept:false}));
  else if(a==='fs-rm'){if(fsArm!=='rm'+id){fsArm='rm'+id;renderFreunde();return}fsArm=null;fsDo(()=>fsRpc('fs_remove',{p_other:id}))}
  else if(a==='fs-leave'){if(fsArm!=='leave'){fsArm='leave';renderFreunde();return}fsArm=null;
    fsDo(async()=>{await fsRpc('fs_leave',{});fsst={...fsst,session:null,me:null,ov:null,ovAt:0,pushed:{}};fsSave()},()=>'Du bist ausgetreten. Auf dem Server ist nichts mehr von dir gespeichert.')}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.fsShare;if(!k)return;fsst.share[k]=!!e.target.checked;fsSave();fsDirty()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&location.hash==='#freunde')fsOpen()});
if(fsOn()&&fsst.me)setTimeout(()=>fsPush(),3000);

/* ---------- Routing ---------- */
const TABS=['essen','rezepte','training','koerper','ziele','freunde','optionen'];
function route(){const h=location.hash.slice(1),t=TABS.includes(h)?h:'essen';
  document.querySelectorAll('[data-view]').forEach(v=>v.hidden=v.dataset.view!==t);
  document.querySelectorAll('.tabs a').forEach(a=>a.setAttribute('aria-current',a.getAttribute('href')==='#'+(t==='rezepte'?'essen':t==='ziele'?'koerper':t)?'page':'false'));
  if(t==='koerper')drawChart();if(t==='ziele'){bodyFromWeights();g6All();f8Events()}if(t==='rezepte')f8All();if(t==='freunde')fsOpen();}
addEventListener('hashchange',()=>{route();try{scrollTo(0,0)}catch(e){}});

/* ---------- Essen ---------- */
let foodDay=T,delEntry=null,delFoodItem=null;
const MEAL={breakfast:'Frühstück',lunch:'Mittag',dinner:'Abend',snack:'Snacks'};
const dayList=d=>Array.isArray(st.food[d])?st.food[d]:[];
function dayTotals(d){const es=dayList(d);if(!es.length)return null;
  return es.reduce((a,e)=>({calories:a.calories+N(e.kcal),protein:a.protein+N(e.p),carbs:a.carbs+N(e.c),fat:a.fat+N(e.f),fiber:a.fiber+N(e.fib)}),{calories:0,protein:0,carbs:0,fat:0,fiber:0});}
function renderEssen(){
  const nm=String(st.profile.name||'').trim();$('#brand').textContent=nm?'Formsache · '+nm:'Formsache';
  $('#today-date').textContent=new Date(T+'T12:00:00Z').toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
  $('#day-title').textContent=foodDay===T?'Heute':dl(foodDay);
  $('#food-ring').innerHTML=ringHtml(dayTotals(foodDay));
  $('#welcome').innerHTML=fresh?`<div class="card" style="margin-top:0;border-color:var(--acc)"><h3>Willkommen${nm?', '+esc(nm):''}!</h3><p style="margin:4px 0 10px">Stell zuerst unter <b>Optionen</b> dein Profil ein – die App rechnet dir dann Kalorien und Makros aus.</p><a class="btn" href="#optionen" style="display:inline-flex;align-items:center;text-decoration:none">Zu den Optionen</a></div>`:'';
  const es=dayList(foodDay);
  $('#food-entries').innerHTML=Object.keys(MEAL).map(k=>{const xs=es.filter(e=>e.meal===k);if(!xs.length)return '';
    return `<h3 style="margin-top:18px">${MEAL[k]} <span class="small muted" style="font-family:Inter;font-weight:400">${f(xs.reduce((a,e)=>a+N(e.kcal),0),0)} kcal</span></h3><ul class="list">${
      xs.map(e=>`<li><span>${esc(e.name)}${num(e.grams)?` <span class="small muted">${f(e.grams,0)} g</span>`:''}</span><span>${f(N(e.kcal),0)} kcal · ${f(N(e.p),0)} g E <button type="button" class="ghost mini" data-act="edel" data-id="${esc(e.id)}">${delEntry===e.id?'Löschen?':'✕'}</button></span></li>`).join('')}</ul>`}).join('')||'<p class="muted">Noch nichts eingetragen.</p>';
  const days=[];for(let i=0;i<8;i++){const d=add(T,-i),t=dayTotals(d);if(t)days.push({date:d,...t})}
  if(!days.length){$('#food-week').innerHTML='<p class="muted">Noch keine Daten.</p>';return}
  const s=st.set,mx=Math.max(s.kcal*1.25,...days.map(d=>d.calories)),ok=days.filter(d=>d.date<T);
  $('#food-week').innerHTML=days.map(d=>`<div class="wk"><span class="wd">${esc(dl(d.date))}${d.date===T?'<br><span class="small muted">läuft</span>':''}</span><div class="wt"><i style="width:${(d.calories/mx*100).toFixed(1)}%"></i><b style="left:${(s.kcal/mx*100).toFixed(1)}%"></b></div><span class="wv">${f(d.calories,0)} kcal<br><small>${f(d.protein,0)} g Eiweiß</small></span></div>`).join('')+
    `<p class="small muted">Strich = Ziel ${f(s.kcal,0)} kcal${ok.length?` · Ø ${f(avg(ok.map(d=>d.calories)),0)} kcal und ${f(avg(ok.map(d=>d.protein)),0)} g Eiweiß (ohne heute)`:''}</p>`;}
$('#food-day').value=T;$('#food-day').max=T;
$('#food-day').addEventListener('change',e=>{if(e.target.value){foodDay=e.target.value;renderEssen()}});
(()=>{const h=new Date().getHours();$('#meal').value=h<10?'breakfast':h<14?'lunch':h<17?'snack':'dinner'})();

/* Suche: eigene, zuletzt, Grunddatenbank, online */
function search(q){const t=norm(q).split(/\s+/).filter(Boolean);
  if(!t.length)return st.recent.slice(0,12).map(x=>({...x,src:'zuletzt'}));
  const rank=x=>(x.src==='eigen'?0:1)+(norm(x.n).startsWith(t[0])?0:0.5);
  return[...st.foods.map(x=>({...x,src:'eigen'})),...BASE].filter(x=>t.every(w=>norm(x.n).includes(w))).sort((a,b)=>rank(a)-rank(b)).slice(0,25);}
let lastRes=[],offQ='',offRes=[],offBusy=false,offErr='';
function runSearch(){const q=$('#q').value,qt=q.trim();lastRes=search(q);const online=qt.length>=3&&norm(qt)===norm(offQ)?offRes:[];const all=lastRes.concat(online);lastRes=all;
  let h='';if(!qt)h=all.length?'<li class="small muted" style="padding:6px 2px">Zuletzt gegessen</li>':'<li class="small muted" style="padding:8px 2px">Tippe, um zu suchen – z. B. Skyr, Reis, Banane.</li>';
  h+=resList(all,'pick');
  if(qt.length>=3){h+=norm(qt)===norm(offQ)&&!offBusy?(offErr?`<li class="small muted" style="padding:8px 2px">${esc(offErr)}</li>`:online.length?'<li class="small muted" style="padding:6px 2px">Online: Open Food Facts (ODbL), Angaben ohne Gewähr</li>':'<li class="small muted" style="padding:8px 2px">Online nichts gefunden.</li>')
      :`<li><button type="button" class="ghost" data-act="off-search" style="justify-content:center;font-weight:600;border:1px dashed var(--line);border-radius:10px;margin-top:8px">${offBusy?'Suche online …':'Auch online suchen (Markenprodukte)'}</button></li>`}
  else if(qt&&!all.length)h+='<li class="small muted" style="padding:8px 2px">Nichts gefunden. Mindestens 3 Buchstaben für die Online-Suche.</li>';
  $('#results').innerHTML=h;}
let qT=null;$('#q').addEventListener('input',()=>{clearTimeout(qT);qT=setTimeout(runSearch,100)});
$('#sform').addEventListener('submit',e=>{e.preventDefault();if($('#q').value.trim().length>=3)offSearch();$('#q').blur()});
const OFF='https://world.openfoodfacts.org';
const OFFF='code,product_name,product_name_de,brands,nutriments,serving_quantity';
function offFood(p){const n=p&&p.nutriments||{},kc=Number(n['energy-kcal_100g']);if(!isFinite(kc))return null;
  const nm=String(p.product_name_de||p.product_name||'').trim()||'Produkt';const br=String(p.brands||'').split(',')[0].trim();
  return{n:(nm+(br&&!norm(nm).includes(norm(br))?' · '+br:'')).slice(0,80),unit:'g',kcal:kc,p:N(n.proteins_100g),c:N(n.carbohydrates_100g),f:N(n.fat_100g),fib:N(n.fiber_100g),
    por:N(p.serving_quantity)>0?[{l:'1 Portion',g:N(p.serving_quantity)}]:[],ean:String(p.code||''),src:'off'};}
async function getJson(u,ms){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms||12000);try{const r=await fetch(u,{signal:c.signal});if(!r.ok)throw new Error(r.status);return await r.json()}finally{clearTimeout(t)}}
async function offSearch(){const q=$('#q').value.trim();if(q.length<3||offBusy)return;offBusy=true;offQ=q;offErr='';runSearch();
  try{const j=await getJson(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&fields=${OFFF}&tagtype_0=countries&tag_contains_0=contains&tag_0=germany`,15000);
    offRes=(j.products||[]).map(offFood).filter(Boolean).slice(0,25)}
  catch(e){offRes=[];offErr=navigator.onLine===false?'Keine Internetverbindung.':'Online-Suche gerade nicht erreichbar, bitte gleich nochmal.'}
  offBusy=false;runSearch();}
function addCur(){if(!cur||!(cur.qty>0))return;const fd=cur.fd,m=macrosFor(fd,cur.qty,cur.pi);
  const q=f(cur.qty,cur.qty%1?2:0),amt=cur.pi>=0?(cur.qty===1?fd.por[cur.pi].l:`${q}× ${fd.por[cur.pi].l}`):'';
  addEntry({name:fd.n+(amt?` (${amt})`:''),grams:m.grams,kcal:m.kcal,p:m.p,c:m.c,f:m.f,fib:m.fib});remember(fd);
  cur=null;renderAmount();$('#q').value='';runSearch();}
function addEntry(x){const meal=$('#meal').value;(st.food[foodDay]=dayList(foodDay).slice()).push({id:uid(),meal,name:String(x.name).slice(0,90),grams:num(x.grams)?r1(x.grams):null,kcal:r1(N(x.kcal)),p:r1(N(x.p)),c:r1(N(x.c)),f:r1(N(x.f)),fib:r1(N(x.fib)),ts:Date.now()});
  prune();persist();renderEssen();renderKoerper();$('#add-msg').innerHTML=`<p class="note">${esc(x.name)} zu ${MEAL[meal]} eingetragen.</p>`;clearTimeout(addT);addT=setTimeout(()=>{$('#add-msg').innerHTML=''},4000);}
let addT=null;
function prune(){const keep=add(T,-400);for(const d of Object.keys(st.food))if(d<keep||!dayList(d).length)delete st.food[d];}
function remember(fd){if(!fd)return;const k=norm(fd.n);const x={n:fd.n,unit:'g',kcal:fd.kcal,p:fd.p,c:fd.c,f:fd.f,fib:N(fd.fib),por:fd.por||[],ean:fd.ean||''};
  st.recent=[x,...st.recent.filter(r=>norm(r.n)!==k)].slice(0,25);persist();}
$('#quick').addEventListener('submit',e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));addEntry({name:String(v.n).trim()||'Eintrag',kcal:N(v.kcal),p:N(v.p),c:N(v.c),f:N(v.f)});e.target.reset();});

/* Meine Lebensmittel */
let pendingEan='';
function renderMyFoods(){$('#myfoods').innerHTML=st.foods.length?`<ul class="list">${st.foods.slice().sort((a,b)=>a.n.localeCompare(b.n,'de')).map(x=>`<li><span>${esc(x.n)}${x.ean?' <span class="small muted">'+esc(x.ean)+'</span>':''}</span><span>${f(x.kcal,0)} kcal/100 g <button type="button" class="ghost mini" data-act="food-del" data-id="${esc(x._id)}">${delFoodItem===x._id?'Löschen?':'✕'}</button></span></li>`).join('')}</ul>`:'<p class="muted small">Noch keine eigenen Lebensmittel.</p>';}
$('#newfood').addEventListener('submit',e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
  const fd={_id:uid(),n:String(v.n||'').trim().slice(0,80),unit:'g',kcal:N(v.kcal),p:N(v.p),c:N(v.c),f:N(v.f),fib:N(v.fib),por:N(v.pg)>0?[{l:String(v.pl||'1 Portion').trim()||'1 Portion',g:N(v.pg)}]:[],ean:String(v.ean||'').replace(/\D/g,'')};
  if(!fd.n)return;st.foods.push(fd);persist();renderMyFoods();e.target.reset();$('#nf-msg').textContent='Gespeichert.';
  if(pendingEan&&fd.ean===pendingEan){pendingEan='';$('#myfoods-d').open=false;setMode('barcode');$('#bc-new').innerHTML='';$('#bc-msg').textContent='Gespeichert: '+fd.n;openAmount({...fd,src:'eigen'},'label');$('#add').scrollIntoView({block:'start',behavior:'smooth'})}});

/* Barcode */
function setMode(m){document.querySelectorAll('[data-act="mode"]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.m===m)));document.querySelectorAll('[data-mode]').forEach(x=>x.hidden=x.dataset.mode!==m);cur=null;renderAmount();}
async function findBarcode(code){const msg=$('#bc-msg');code=String(code).replace(/\D/g,'');if(!code){msg.textContent='Bitte eine Nummer eingeben.';return}
  setMode('barcode');$('#bc-new').innerHTML='';
  const own=st.foods.find(x=>x.ean&&(x.ean===code||x.ean==='0'+code||'0'+x.ean===code))||st.recent.find(x=>x.ean===code);
  if(own){msg.textContent='Gefunden: '+own.n;openAmount({...own,src:'eigen'},'label');return}
  msg.textContent='Suche Barcode '+code+' …';
  try{const j=await getJson(`${OFF}/api/v2/product/${code}.json?fields=${OFFF}`);const fd=j&&j.status===1?offFood(j.product):null;
    if(fd){msg.textContent='Gefunden: '+fd.n+' – Werte bitte kurz mit der Packung vergleichen.';openAmount(fd,'label');return}}
  catch(e){msg.textContent=navigator.onLine===false?'Keine Internetverbindung – Produkt bitte selbst anlegen.':'Datenbank gerade nicht erreichbar.'}
  if(!msg.textContent.startsWith('Keine')&&!msg.textContent.startsWith('Daten'))msg.textContent=`Barcode ${code} ist nicht in der Datenbank.`;
  pendingEan=code;$('#bc-new').innerHTML=`<button type="button" class="acc" data-act="bc-create">Produkt selbst anlegen (Nährwerttabelle abtippen)</button>`;}
let reader=null;
async function camStart(){const msg=$('#cam-msg');
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$('#bc-msg').textContent='Die Kamera ist hier nicht verfügbar. Nimm „Foto vom Barcode“.';return}
  $('#cam').hidden=false;msg.textContent='Kamera startet …';
  try{const Z=await loadZX();const hints=new Map();hints.set(Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]);
    reader=new Z.BrowserMultiFormatReader(hints,250);
    await reader.decodeFromConstraints({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}},$('#cam-v'),(res)=>{if(res&&reader){const t=res.getText();camStop();try{navigator.vibrate&&navigator.vibrate(60)}catch(e){}findBarcode(t)}});
    msg.textContent='Gerade und nah ran halten, bis er erkannt wird.';}
  catch(e){camStop();$('#bc-msg').textContent=e&&e.name==='NotAllowedError'?'Kamera-Zugriff wurde nicht erlaubt. In den iPhone-Einstellungen → Safari → Kamera erlauben, oder „Foto vom Barcode“ nehmen.':'Kamera ließ sich nicht starten. Nimm „Foto vom Barcode“.'}}
function camStop(){try{reader&&reader.reset()}catch(e){}reader=null;try{const v=$('#cam-v');if(v.srcObject){v.srcObject.getTracks().forEach(t=>t.stop());v.srcObject=null}}catch(e){}$('#cam').hidden=true;}
async function scanPhoto(file){const msg=$('#bc-msg');msg.textContent='Erkenne Barcode …';let code=null;
  try{const Z=await loadZX();for(const max of [1600,1000]){const c=await toCanvas(file,max);for(const cv of [c,rotate(c)]){try{code=decodeCanvas(Z,cv);break}catch(e){}}if(code)break}}catch(e){}
  if(!code){msg.textContent='Kein Barcode erkannt. Nochmal näher und schärfer fotografieren oder die Nummer eintippen.';return}
  findBarcode(code);}

/* ---------- Körper ---------- */
let delW=null;
function bodyFromWeights(){const w=st.weights.filter(x=>x&&x.date&&num(x.kg));st.body={weight:w.map(x=>({date:x.date,value:x.kg})),bodyFat:w.filter(x=>num(x.bf)).map(x=>({date:x.date,value:x.bf/100}))};}
function renderKoerper(){bodyFromWeights();const se=series(),s=st.set,hero=$('#hero');
  $('#w-count').textContent=st.weights.length?st.weights.length+' Messungen':'';
  const gw=num(s.goalWeight)?s.goalWeight:null,sw=num(s.startWeight)?s.startWeight:(se&&se.w.length?se.w[0].v:null);
  if(se&&se.w.length){const last=se.w[se.w.length-1],a7=last.a,sl=slope(se.w.filter(p=>p.d>=add(T,-13)));
    let goal='';if(gw!=null&&sw!=null){const pct=Math.max(0,Math.min(1,(sw-a7)/((sw-gw)||1))),rest=a7-gw;
      const weeks=s.goalDate?Math.max(0.1,(Date.parse(s.goalDate)-Date.parse(T))/(7*864e5)):null;
      goal=`noch <b style="color:var(--chalk)">${f(Math.abs(rest),1)} kg</b> bis ${f(gw,1)} kg${weeks?` · nötig: ${rest>0?'−':'+'}${f(Math.abs(rest)/weeks,2)} kg/Woche bis ${esc(dl(s.goalDate))}`:''}</p>
      <div class="track" role="img" aria-label="${f(pct*100,0)} Prozent des Weges geschafft"><i style="width:${(pct*100).toFixed(1)}%"></i></div>
      <p class="ends"><span>Start ${f(sw,1)} kg</span><span>${f(pct*100,0)} % geschafft</span><span>Ziel ${f(gw,1)} kg</span>`}
    hero.innerHTML=`<h1 class="big">${f(a7,1)}<small>kg im Ø 7 Tage</small></h1><p class="sub">Letzte Messung ${f(last.v,1)} kg (${esc(dl(last.d))}) · Trend 14 Tage: ${sl==null?'–':(sl>0?'+':'')+f(sl,2)} kg/Woche<br>${goal||'Zielgewicht unter Optionen eintragen.'}</p>`;}
  else hero.innerHTML='<h1 class="big">–</h1><p class="sub">Trag unten dein erstes Gewicht ein. Am besten morgens nach dem Aufstehen.</p>';
  drawChart();
  const bf=se&&se.bf.length?se.bf[se.bf.length-1]:null,wNow=se&&se.w.length?se.w[se.w.length-1].a:null;
  const ch=n=>{if(!se||se.w.length<2)return null;const L=se.w[se.w.length-1],o=se.w.filter(p=>p.d<=add(L.d,-n)).pop();return o?L.a-o.a:null};
  const c7=ch(7),c30=ch(30),fatKg=bf&&num(wNow)?wNow*bf.v/100:null;
  const cell=(l,v,u,x)=>`<div><div class="lab">${l}</div><div class="num">${v}<span class="small muted" style="font-family:Inter;font-weight:400"> ${u}</span></div><div class="small muted">${x}</div></div>`;
  const sg=v=>v==null?'–':(v>0?'+':v<0?'−':'')+f(Math.abs(v),1);
  $('#stats').innerHTML=cell('Ø 7 Tage',f(wNow,1),'kg','')+cell('Seit 7 Tagen',sg(c7),'kg','')+cell('Seit 30 Tagen',sg(c30),'kg','')+
    cell('Körperfett',f(bf&&bf.v,1),'%',bf?esc(dl(bf.d)):'optional eintragen')+cell('Fettmasse',f(fatKg,1),'kg','')+cell('Magermasse',f(num(fatKg)?wNow-fatKg:null,1),'kg','Muskeln, Knochen, Wasser');
  const ok=[];for(let i=1;i<=7;i++){const t=dayTotals(add(T,-i));if(t&&t.calories>0)ok.push(t)}const A=k=>avg(ok.map(d=>d[k]));
  $('#nut-avg').innerHTML=ok.length?bars({calories:A('calories'),protein:A('protein'),carbs:A('carbs'),fat:A('fat')})+`<p class="small muted">Durchschnitt aus ${ok.length} Tag${ok.length===1?'':'en'} mit Einträgen, ohne heute.</p>`:'<p class="muted">Noch keine vollständigen Tage.</p>';
  const wd=new Date(T+'T12:00:00Z').getUTCDay(),mon=add(T,-((wd+6)%7)),lg=st.logs.filter(l=>l.date>=mon);
  $('#week').innerHTML=`<ul class="list">${lg.map(l=>`<li><span><i class="cdot" style="background:${dayColor(l.dayId)}"></i>${esc(l.dayName||'Training')}</span><span>${esc(dl(l.date))}</span></li>`).join('')}<li><span>Trainings seit Montag</span><span>${lg.length}×</span></li></ul>`;
  const ws=st.weights.slice().sort((a,b)=>a.date<b.date?1:-1);
  $('#wlist').innerHTML=ws.length?`<ul class="list">${ws.map(w=>`<li><span>${esc(dl(w.date))}</span><span>${f(w.kg,1)} kg${num(w.bf)?' · '+f(w.bf,1)+' %':''} <button type="button" class="ghost mini" data-act="wdel" data-d="${esc(w.date)}">${delW===w.date?'Löschen?':'✕'}</button></span></li>`).join('')}</ul>`:'<p class="muted small">Noch keine Messungen.</p>';}
$('#wform').elements.date.value=T;$('#wform').elements.date.max=T;
$('#wform').addEventListener('submit',e=>{e.preventDefault();const fm=e.target,d=fm.elements.date.value||T,kg=Number(fm.elements.kg.value),bf=fm.elements.bf.value===''?null:Number(fm.elements.bf.value);
  if(!(kg>0))return;st.weights=st.weights.filter(w=>w.date!==d);st.weights.push({date:d,kg:r1(kg),bf:num(bf)?r1(bf):null});st.weights.sort((a,b)=>a.date<b.date?-1:1);
  if(!num(st.set.startWeight)){st.set.startWeight=r1(kg);st.set.startDate=d}
  st.profile.weight=r1(kg);persist();fm.elements.kg.value='';fm.elements.bf.value='';fm.elements.date.value=T;$('#w-msg').textContent='Gespeichert.';renderKoerper();fillOptions();});

/* ---------- Optionen ---------- */
function calc(){const p=st.profile,w=N(p.weight),h=N(p.height),a=N(p.age);if(!(w>30&&h>120&&a>=14))return null;
  const bmr=10*w+6.25*h-5*a+(p.sex==='w'?-161:5),tdee=bmr*(Number(p.activity)||1.55);
  const kcal=Math.round((p.goal==='lose'?Math.max(tdee-500,tdee*0.8):p.goal==='gain'?tdee+300:tdee)/10)*10;
  const protein=Math.round(w*(p.goal==='keep'?1.6:2)),fat=Math.round(Math.max(w*0.8,kcal*0.25/9)),carbs=Math.max(0,Math.round((kcal-protein*4-fat*9)/4));
  return{tdee:Math.round(tdee/10)*10,kcal,protein,fat,carbs};}
function renderCalc(){const r=calc();$('#calc-out').innerHTML=r?`<div class="card" style="margin:6px 0 0"><p style="margin:0 0 6px">Dein Verbrauch: ca. <b>${f(r.tdee,0)} kcal</b> am Tag. Vorschlag für dein Ziel:</p>
  <div class="mac"><div><div class="num">${f(r.kcal,0)}</div><div class="lab">kcal</div></div><div><div class="num">${r.protein}</div><div class="lab">g Eiweiß</div></div><div><div class="num">${r.carbs}</div><div class="lab">g KH</div></div><div><div class="num">${r.fat}</div><div class="lab">g Fett</div></div></div>
  <button type="button" class="acc" data-act="calc-use">Als Ziele übernehmen</button><p class="small muted" style="margin:8px 0 0">Schätzung nach Mifflin-St Jeor. Nach 2–3 Wochen am Gewichtstrend nachjustieren.</p></div>`
  :'<p class="small muted">Alter, Größe und Gewicht eintragen – dann erscheint hier dein Kalorienvorschlag.</p>';}
function fillOptions(){const pf=$('#pform'),sf=$('#settings'),a=document.activeElement;
  if(!pf.contains(a))for(const k of Object.keys(PDEF))if(pf.elements[k])pf.elements[k].value=st.profile[k]??'';
  if(!sf.contains(a))for(const k of Object.keys(DEF))if(sf.elements[k])sf.elements[k].value=st.set[k]??'';
  renderCalc();$('#bk-last').textContent=st.lastBackup?'Letztes Backup: '+dl(st.lastBackup):'Noch kein Backup gemacht.';}
$('#pform').addEventListener('input',e=>{const t=e.target;if(!t.name)return;st.profile[t.name]=t.type==='number'?(t.value===''?'':Number(t.value)):t.value;persist();renderCalc();if(t.name==='name')renderEssen()});
$('#pform').addEventListener('submit',e=>e.preventDefault());
$('#settings').addEventListener('submit',e=>{e.preventDefault();const fm=e.target;
  for(const k of Object.keys(DEF)){const x=fm.elements[k].value;st.set[k]=typeof DEF[k]==='number'?Number(x):(k.endsWith('Weight')?(x===''?'':Number(x)):x)}
  persist();$('#set-msg').textContent='Gespeichert.';renderEssen();renderKoerper();});
function renderAccent(){const u=st.ui;
  $('#acc-sw').innerHTML=ACCS.map(([c,n])=>`<button type="button" data-act="acc" data-c="${c}" style="--c:${c}" aria-pressed="${norm(u.accent)===c}" aria-label="${n}"><span>${n}</span></button>`).join('');
  $('#acc-custom').value=HEX.test(u.accent||'')?u.accent:UIDEF.accent;
  document.querySelectorAll('[data-act="theme"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.t===(u.theme||'system'))));}
function renderDayColors(){const days=st.plan.days||[];
  $('#dc-list').innerHTML=days.length?days.map(d=>`<div class="crow"><span>${esc(d.name||'Tag')}</span><input type="color" data-dcid="${esc(d.id)}" value="${dayColor(d.id)}" aria-label="Farbe für ${esc(d.name||'Tag')}"></div>`).join(''):'<p class="small muted">Noch kein Trainingsplan angelegt.</p>';}
$('#acc-custom').addEventListener('input',e=>{st.ui.accent=e.target.value;saveUI()});
$('#dc-list').addEventListener('input',e=>{const id=e.target.dataset.dcid;if(!id)return;st.ui.dayColors={...(st.ui.dayColors||{}),[id]:e.target.value};saveUI()});

/* Backup */
async function exportData(){const{body,...keep}=st,name=`formsache-backup-${T}.json`,txt=JSON.stringify({app:'fitness-lite',version:1,exported:new Date().toISOString(),data:keep,friends:fsst.me&&fsst.session?{session:fsst.session,me:fsst.me,share:fsst.share}:null});
  const file=new File([txt],name,{type:'application/json'}),msg=$('#bk-msg');
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});done();return}}catch(e){if(e&&e.name==='AbortError'){msg.textContent='Abgebrochen.';return}}
  try{const u=URL.createObjectURL(file),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);done()}
  catch(e){msg.textContent='Backup ließ sich nicht speichern.'}
  function done(){st.lastBackup=T;persist();msg.textContent='Backup erstellt: '+name;fillOptions()}}
let impData=null,impFs=null;
async function importFile(file){const msg=$('#bk-msg');try{const j=JSON.parse(await file.text()),d=j&&j.data;
    if(!d||typeof d!=='object'||!('plan' in d||'food' in d||'weights' in d))throw 0;impData=d;impFs=obj(j.friends);
    msg.innerHTML=`Backup vom ${esc(String(j.exported||'').slice(0,10)||'?')} gefunden. Es ersetzt alle Daten auf diesem Gerät. <button type="button" class="acc mini" data-act="imp-go">Jetzt laden</button>`}
  catch(e){impData=null;msg.textContent='Das ist keine gültige Backup-Datei.'}}

/* ---------- Beispielplan ---------- */
function template(){const ex=(n,g,s,r)=>({name:n,group:g||'',sets:s||2,reps:r||'',kg:null,note:''});
  return[{id:uid(),name:'Push',ex:[ex('Bankdrücken','',3,'6-10'),ex('Schrägbankdrücken Kurzhanteln','',2,'8-12'),ex('Schulterdrücken Kurzhanteln','',2,'8-12'),ex('Seitheben','',3,'12-15'),ex('Trizepsdrücken am Kabel','',2,'10-12'),ex('Beinpresse','',3,'8-12'),ex('Wadenheben','',3,'10-15')]},
    {id:uid(),name:'Pull',ex:[ex('Latzug','',3,'8-12'),ex('Rudern am Kabel','',2,'8-12'),ex('Face Pulls','',2,'12-15'),ex('Rumänisches Kreuzheben','',3,'8-10'),ex('Beinbeuger','',2,'10-12'),ex('Bizeps Curls','',2,'10-12'),ex('Crunches','',2,'12-15')]}];}
/* ---------- Klicks ---------- */
let wipeArm=false;
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act;
  if(a==='mode')setMode(b.dataset.m);
  else if(a==='pick')openAmount(lastRes[+b.dataset.i],'stated');
  else if(a==='am-add')addCur();
  else if(a==='am-x'){cur=null;renderAmount()}
  else if(a==='off-search')offSearch();
  else if(a==='edel'){const id=b.dataset.id;if(delEntry!==id){delEntry=id;renderEssen();return}delEntry=null;st.food[foodDay]=dayList(foodDay).filter(x=>x.id!==id);prune();persist();renderEssen();renderKoerper()}
  else if(a==='food-del'){const id=b.dataset.id;if(delFoodItem!==id){delFoodItem=id;renderMyFoods();return}delFoodItem=null;st.foods=st.foods.filter(x=>x._id!==id);persist();renderMyFoods()}
  else if(a==='cam')camStart();
  else if(a==='cam-x')camStop();
  else if(a==='bc-go')findBarcode($('#bc-manual').value);
  else if(a==='bc-create'){const d=$('#myfoods-d'),fm=$('#newfood');d.open=true;fm.elements.ean.value=pendingEan;setTimeout(()=>{d.scrollIntoView({block:'start',behavior:'smooth'});fm.elements.n.focus()},50)}
  else if(a==='wdel'){const d=b.dataset.d;if(delW!==d){delW=d;renderKoerper();return}delW=null;st.weights=st.weights.filter(w=>w.date!==d);persist();renderKoerper()}
  else if(a==='calc-use'){const r=calc();if(!r)return;Object.assign(st.set,{kcal:r.kcal,protein:r.protein,carbs:r.carbs,fat:r.fat});persist();fillOptions();renderEssen();renderKoerper();$('#set-msg').textContent='Ziele übernommen.';$('#settings').scrollIntoView({block:'start',behavior:'smooth'})}
  else if(a==='acc'){st.ui.accent=b.dataset.c;saveUI()}
  else if(a==='theme'){st.ui.theme=b.dataset.t;saveUI()}
  else if(a==='dc-reset'){st.ui.dayColors={};saveUI()}
  else if(a==='export')exportData();
  else if(a==='imp-go'){if(!impData)return;loadState(impData);impData=null;if(impFs&&!fsst.me&&obj(impFs.session)&&obj(impFs.me)){fsst={...fsst,session:impFs.session,me:impFs.me,share:{...fsst.share,...(obj(impFs.share)||{})},pushed:{},lost:false};fsSave()}impFs=null;persist();try{localStorage.removeItem('fit-draft')}catch(x){}draft=null;curDay=null;pe=null;peDirty=false;applyUI();renderAll();$('#bk-msg').textContent='Backup geladen.'}
  else if(a==='wipe'){if(!wipeArm){wipeArm=true;b.textContent='Wirklich alles löschen? Nochmal tippen';return}
    try{localStorage.removeItem(KEY);localStorage.removeItem('fit-draft')}catch(x){}location.reload()}
  else if(a==='tpl'){if((st.plan.days||[]).length)return;db.doc('app/plan').set({days:template()})}
  /* Training */
  else if(a==='day')startDay(b.dataset.id);
  else if(a==='goto-log')scrollLog();
  else if(a==='set-add'){const ex=draft.ex[+b.dataset.e],l=ex.sets[ex.sets.length-1]||{};ex.sets.push({kg:l.kg??'',reps:''});keepDraft();renderLog()}
  else if(a==='set-del'){draft.ex[+b.dataset.e].sets.pop();keepDraft();renderLog()}
  else if(a==='log-save')saveLog();
  else if(a==='log-cancel'){try{localStorage.removeItem('fit-draft')}catch(x){}draft=null;curDay=null;renderTraining();renderLog()}
  else if(a==='lex-ins')logInsert(+b.dataset.e);
  else if(a==='lex-del'){draft.ex.splice(+b.dataset.e,1);draft.changed=true;keepDraft();renderLog()}
  else if(a==='plan-open'){const d=$('#plan-details');d.open=true;setTimeout(()=>d.scrollIntoView({block:'start',behavior:'smooth'}),30)}
  else if(a==='pday-add'){if(!pe)pe=[];pe.push({id:uid(),name:'Neuer Tag',ex:[newEx()]});peDirty=true;renderPlanEditor();peFocus(pe.length-1,0)}
  else if(a==='pday-del'){const i=+b.dataset.pd;if(delDay!==i){delDay=i;b.textContent='Löschen?';b.style.width='auto';return}delDay=null;pe.splice(i,1);peDirty=true;renderPlanEditor()}
  else if(a==='pday-up'||a==='pday-down'){peMove(pe,+b.dataset.pd,a==='pday-up'?-1:1);peDirty=true;renderPlanEditor()}
  else if(a==='pex-ins'){const i=+b.dataset.pd,j=+b.dataset.px;pe[i].ex=pe[i].ex||[];pe[i].ex.splice(j,0,newEx());peDirty=true;renderPlanEditor();peFocus(i,j)}
  else if(a==='pex-up'||a==='pex-down'){peMove(pe[+b.dataset.pd].ex,+b.dataset.px,a==='pex-up'?-1:1);peDirty=true;renderPlanEditor()}
  else if(a==='pex-del'){pe[+b.dataset.pd].ex.splice(+b.dataset.px,1);peDirty=true;renderPlanEditor()}
  else if(a==='plan-save')savePlan();
});
document.addEventListener('change',async e=>{const t=e.target,file=t.files&&t.files[0];if(!file)return;
  if(t.id==='bc-file')await scanPhoto(file);else if(t.id==='imp-file')await importFile(file);t.value='';});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#cam').hidden)camStop()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!$('#cam').hidden)camStop()});

/* Anbindung an die neuen Bausteine (Formsache: alles nur auf dem Gerät, Schritte von Hand) */
const isSt=e=>!!e&&e.unit==='stufe';
const XA={totals:d=>dayTotals(d),steps:()=>null,hasSteps:false,hasActs:false,acts:()=>[],goals:()=>st.goals,saveGoals:g=>{st.goals=g;persist()}};
/* ---------- 2027: Tagesziele, Muskel-Heatmap, Kraftkurve, Jahresrückblick ----------
   Gemeinsamer Baustein für Fitness Tracker und Formsache. Jede App liefert vorher ein Objekt XA:
   XA.totals(d) Ernährungssumme eines Tages | XA.steps(d) Schritte oder null | XA.hasSteps
   XA.acts() Workouts der Uhr [{day,sport,min}] | XA.goals() / XA.saveGoals(g) Tagesziele speichern */
const XG_DEF=()=>({items:[{id:'train',type:'train',label:'Training'},{id:'protein',type:'protein',label:'Eiweißziel'},{id:'steps',type:'steps',label:'Schritte',target:8000},{id:'c1',type:'custom',label:'Licht aus um 23 Uhr'}],checks:{}});
const XG_TYPES={custom:'Eigenes Ziel',train:'Training',protein:'Eiweißziel',kcal:'Kalorien im Ziel (±10 %)',steps:'Schritte'};
let xgEdit=false,xLiftSel=null;
function xgGet(){const g=XA.goals();return g&&Array.isArray(g.items)?{items:g.items,checks:obj(g.checks)||{}}:XG_DEF()}
function xgSave(g){for(const k of Object.keys(g.checks))if(k<add(T,-400))delete g.checks[k];XA.saveGoals(g)}
function xActsOn(d){return XA.acts().filter(a=>a&&a.day===d)}
function xgStatus(it,d,g){const man=!!(g.checks[d]&&g.checks[d][it.id]);const t=XA.totals(d)||{};
  if(it.type==='train'){const lg=st.logs.filter(l=>l.date===d),ac=xActsOn(d);const ok=lg.length>0||ac.length>0;
    return{auto:ok,done:ok||man,detail:lg.length?String(lg[0].dayName||'Logbuch'):ac.length?ac.map(a=>a.sport).join(', '):''}}
  if(it.type==='protein'){const p=N(t.protein),goal=N(st.set.protein);const ok=goal>0&&p>=goal;return{auto:ok,done:ok||man,detail:`${f(p,0)} / ${f(goal,0)} g`}}
  if(it.type==='kcal'){const c=N(t.calories),goal=N(st.set.kcal);const ok=c>0&&goal>0&&Math.abs(c-goal)<=goal*.1;return{auto:ok,done:ok||man,detail:c?`${f(c,0)} kcal`:''}}
  if(it.type==='steps'){const s=XA.steps(d),tg=N(it.target)||8000;const ok=num(s)&&s>=tg;return{auto:ok,done:ok||man,detail:num(s)?`${f(s,0)} / ${f(tg,0)}`:`Ziel ${f(tg,0)}`}}
  return{auto:false,done:man,detail:''}}
function xgAllDone(d,g){return g.items.length>0&&g.items.every(it=>xgStatus(it,d,g).done)}
function xGoals(){const el=$('#x-goals');if(!el)return;const g=xgGet(),d=T,S=g.items.map(it=>({it,s:xgStatus(it,d,g)})),dn=S.filter(x=>x.s.done).length;
  let streak=0;for(let i=xgAllDone(d,g)?0:1;i<400;i++){if(xgAllDone(add(d,-i),g))streak++;else break}
  el.innerHTML=`<div class="xh"><h3>Tagesziele heute</h3><span class="xpill">${dn} von ${S.length}</span></div>
    ${S.map(({it,s})=>`<label class="xg${s.auto?' auto':''}">${s.auto?'<i class="xck" aria-hidden="true">✓</i>':`<input type="checkbox" data-xg="${esc(it.id)}"${s.done?' checked':''}>`}<span>${esc(it.type==='steps'?f(N(it.target)||8000,0)+' Schritte':it.label)}</span><small>${esc(s.detail)}</small></label>`).join('')||'<p class="muted small">Noch keine Ziele.</p>'}
    <p class="small muted" style="margin:8px 0 0">${streak>0?`Alle Ziele erreicht: <b style="color:var(--ink)">${streak} Tag${streak===1?'':'e'} in Folge</b>`:(XA.hasSteps?'Haken setzen sich bei Training, Eiweiß und Schritten von selbst.':'Haken setzen sich bei Training, Eiweiß und Wasser von selbst.')}</p>
    <details${xgEdit?' open':''} id="xg-ed" style="margin-top:8px"><summary>Ziele anpassen</summary>
      ${g.items.map((it,i)=>`<div class="xedit">${it.type==='steps'?`<label style="margin:0">Schritte am Tag<input type="number" inputmode="numeric" min="1000" max="40000" step="500" data-xgt="${i}" value="${N(it.target)||8000}"></label>`:it.type==='custom'?`<input aria-label="Ziel" data-xgl="${i}" value="${esc(it.label)}" maxlength="60">`:`<span>${esc(XG_TYPES[it.type]||it.label)}</span>`}<button type="button" class="ghost mini ic" data-xact="xg-del" data-i="${i}" aria-label="Ziel entfernen">✕</button></div>`).join('')}
      <div class="xedit" style="margin-top:12px"><select id="xg-type" aria-label="Art des Ziels">${Object.entries(XG_TYPES).filter(([k])=>k==='custom'||!g.items.some(x=>x.type===k)).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><button type="button" class="ghost mini" data-xact="xg-add">Hinzufügen</button></div>
      <input id="xg-new" placeholder="Eigenes Ziel, z. B. 10 Minuten Dehnen" maxlength="60" aria-label="Text für eigenes Ziel">
    </details>`;}
document.addEventListener('change',e=>{const t=e.target;if(!t||!t.closest||!t.closest('#x-goals'))return;const g=xgGet();
  if(t.dataset.xg){const id=t.dataset.xg;const c={...(g.checks[T]||{})};if(t.checked)c[id]=true;else delete c[id];g.checks={...g.checks,[T]:c};xgSave(g);xGoals()}
  else if(t.dataset.xgt!=null){const it=g.items[+t.dataset.xgt];if(it){it.target=Math.max(1000,Math.min(40000,Math.round(N(t.value)/100)*100||8000));xgEdit=true;xgSave(g);xGoals()}}
  else if(t.dataset.xgl!=null){const it=g.items[+t.dataset.xgl];if(it){it.label=String(t.value).trim().slice(0,60)||it.label;xgEdit=true;xgSave(g);xGoals()}}});
document.addEventListener('toggle',e=>{if(e.target&&e.target.id==='xg-ed')xgEdit=e.target.open},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-xact]');if(!b)return;const a=b.dataset.xact;
  if(a==='xg-del'){const g=xgGet();g.items.splice(+b.dataset.i,1);xgEdit=true;xgSave(g);xGoals()}
  else if(a==='xg-add'){const g=xgGet(),ty=$('#xg-type').value,txt=String($('#xg-new').value||'').trim();
    if(ty==='custom'&&!txt){$('#xg-new').focus();return}
    g.items.push(ty==='custom'?{id:uid(),type:'custom',label:txt.slice(0,60)}:ty==='steps'?{id:'steps',type:'steps',label:'Schritte',target:8000}:{id:ty,type:ty,label:XG_TYPES[ty]});
    xgEdit=true;xgSave(g);xGoals()}
});

/* Muskel-Heatmap: Sätze der letzten 28 Tage, Hauptmuskel 1 Satz, mittrainiert ½ Satz */
function xExInfo(name){const n=norm(name).trim();for(const d of st.plan.days||[])for(const e of d.ex||[])if(norm(e.name).trim()===n)return e;return{name}}
function xSets(days){const from=add(T,-(days-1)),m={};MORDER.forEach(k=>m[k]=0);
  for(const l of st.logs){if(!l||l.date<from||l.date>T)continue;for(const e of l.ex||[]){const n=(e.sets||[]).length;if(!n)continue;const mu=musclesOf({...xExInfo(e.name),name:e.name});
    mu.p.forEach(k=>m[k]+=n);mu.s.forEach(k=>m[k]+=n*.5)}}
  return m;}
const XLV=[0,8,20];
const xLevel=v=>v<=0?0:v<XLV[1]?1:v<XLV[2]?2:3;
const XHC=['var(--fig2)','var(--h1)','var(--h2)','var(--h3)'];
function xHeatSvg(m){const part=(k,d)=>`<path d="${d}" style="fill:${XHC[xLevel(m[k]||0)]}"/>`;
  const mir=h=>`<g>${h}</g><g transform="matrix(-1 0 0 1 100 0)">${h}</g>`;
  const fig=parts=>mir(`<path d="${HALF}" style="fill:var(--fig)" stroke="none"/>`)+mir(parts.map(([k,ds])=>ds.map(d=>part(k,d)).join('')).join(''));
  return `<svg class="xfig" viewBox="8 0 164 218" role="img" aria-label="Muskelkarte vorn und hinten, gefärbt nach Sätzen der letzten 28 Tage"><g style="stroke:var(--card)" stroke-width=".7" stroke-linejoin="round">${fig(FRONT)}<g transform="translate(80 0)">${fig(BACK)}</g></g></svg>`;}
function xHeat(){const el=$('#x-heat');if(!el)return;const m=xSets(28),tot=st.logs.filter(l=>l&&l.date>=add(T,-27)).length;
  if(!tot){el.innerHTML='<div class="xh"><h3>Muskeln · letzte 28 Tage</h3></div><p class="muted small" style="margin:0">Sobald du Trainings einträgst, färbt sich hier jeder Muskel nach der Zahl seiner Sätze.</p>';return}
  const ks=MORDER.slice().sort((a,b)=>m[a]-m[b]),low=ks.filter(k=>m[k]<XLV[1]),top=ks[ks.length-1],mx=Math.max(1,...MORDER.map(k=>m[k]));
  const fs=v=>f(v,v%1?1:0);
  el.innerHTML=`<div class="xh"><h3>Muskeln · letzte 28 Tage</h3><span class="xpill">${tot} Training${tot===1?'':'s'}</span></div>
    ${xHeatSvg(m)}<div style="display:flex;justify-content:space-around;max-width:260px;margin:2px auto 0;font-size:12px;color:var(--mute)"><span>vorn</span><span>hinten</span></div>
    <div class="xleg">${['0','1–7','8–19','20+'].map((t,i)=>`<span><b style="background:${XHC[i]}"></b>${t} Sätze</span>`).join('')}</div>
    <p style="margin:0;font-size:14px;line-height:1.45">${low.length?`Wenig trainiert: <b>${low.slice(0,4).map(k=>MUS[k]+' ('+fs(m[k])+')').join(', ')}</b>.`:'Alle Muskeln haben mindestens 8 Sätze bekommen.'} Am meisten: ${MUS[top]} (${fs(m[top])}).</p>
    <details style="margin-top:8px"><summary>Sätze pro Muskel</summary>${MORDER.slice().sort((a,b)=>m[b]-m[a]).map(k=>`<div class="xrow"><span>${MUS[k]}</span><div class="t"><i style="width:${(m[k]/mx*100).toFixed(1)}%"></i></div><b>${fs(m[k])}</b></div>`).join('')}
    <p class="small muted">Hauptmuskel zählt einen Satz, mittrainierte Muskeln einen halben. Richtwert für Muskelaufbau: etwa 10–20 Sätze pro Muskel und Woche.</p></details>
    <div class="xsrc"><i></i>Dein Trainingslog</div>`;}

/* Kraftkurve: geschätztes 1RM nach Epley (Gewicht × (1 + Wdh./30)), bester Satz je Tag */
function xE1(){const m={};for(const l of st.logs){if(!l||!l.date)continue;for(const e of l.ex||[]){if(isSt(e))continue;let best=0;
    for(const s of e.sets||[]){const kg=N(s.kg),r=N(s.reps);if(kg>0&&r>=1&&r<=15)best=Math.max(best,kg*(1+r/30))}
    if(best>0){const k=String(e.name||'').trim();if(!k)continue;const a=m[k]||(m[k]={});a[l.date]=Math.max(a[l.date]||0,best)}}}
  return Object.entries(m).map(([n,a])=>({n,pts:Object.keys(a).sort().map(d=>({d,v:a[d]}))})).filter(x=>x.pts.length>=2).sort((a,b)=>b.pts.length-a.pts.length||b.pts[b.pts.length-1].v-a.pts[a.pts.length-1].v);}
function xLift(){const el=$('#x-lift');if(!el)return;const L=xE1();
  if(!L.length){el.innerHTML='<div class="xh"><h3>Kraftkurve</h3><span class="xpill">geschätztes 1RM</span></div><p class="muted small" style="margin:0">Sobald eine Übung an mindestens zwei Tagen mit kg eingetragen ist, siehst du hier, wie stark du wirst.</p>';return}
  if(!xLiftSel)try{xLiftSel=localStorage.getItem('fit-lift')}catch(e){}
  if(!L.some(x=>x.n===xLiftSel)){const c=L.find(x=>/bankdr|bench|kniebeug|squat|kreuzheb|deadlift|schulterdr|rudern|klimmz/i.test(norm(x.n)));xLiftSel=(c||L[0]).n}const cur=L.find(x=>x.n===xLiftSel),p=cur.pts,last=p[p.length-1].v,first=p[0].v,ch=last-first;
  el.innerHTML=`<div class="xh"><h3>Kraftkurve</h3><span class="xpill">geschätztes 1RM</span></div>
    <label style="margin:0 0 6px">Übung<select id="x-lift-sel">${L.slice(0,25).map(x=>`<option${x.n===xLiftSel?' selected':''}>${esc(x.n)}</option>`).join('')}</select></label>
    <div class="xbig"><span class="num">${f(last,1)}<span class="small muted" style="font-family:inherit;font-weight:500;letter-spacing:0"> kg</span></span><em style="color:${ch>=0?'light-dark(#1e7a34,#3dbe5a)':'light-dark(#b42318,#ff6b5e)'}">${ch>=0?'+':'−'}${f(Math.abs(ch),1)} kg seit ${esc(dl(p[0].d))}</em></div>
    <div class="small muted">Aus Gewicht × Wiederholungen geschätzt, bester Satz je Training (${p.length} Trainings)</div>
    <div class="xchart"><svg id="x-lift-svg" data-m5x role="img" aria-label="Verlauf des geschätzten Maximalgewichts für ${esc(cur.n)}"></svg></div>
    <div class="xsrc"><i></i>Dein Trainingslog</div>`;
  xLiftDraw();}
function xLiftDraw(){const s=$('#x-lift-svg');if(!s||!s.clientWidth)return;const L=xE1(),cur=L.find(x=>x.n===xLiftSel);if(!cur)return;
  const W=s.clientWidth,H=s.clientHeight,p=cur.pts,vs=p.map(x=>x.v),lo=Math.floor(Math.min(...vs)*.95/5)*5,hi=Math.ceil(Math.max(...vs)*1.03/5)*5||lo+5;
  const pl=34,pr=10,pt=10,pb=22,t0=Date.parse(p[0].d),t1=Math.max(Date.parse(p[p.length-1].d),t0+864e5);
  const X=d=>pl+(Date.parse(d)-t0)/(t1-t0)*(W-pl-pr),Y=v=>pt+(hi-v)/((hi-lo)||1)*(H-pt-pb);
  let o='';const step=Math.max(5,Math.ceil((hi-lo)/4/5)*5);
  for(let v=lo;v<=hi;v+=step)o+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" style="stroke:var(--line)"/><text x="${pl-6}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end" style="fill:var(--mute);font-size:11px">${v}</text>`;
  const months=[...new Set(p.map(x=>x.d.slice(0,7)))];for(const mo of months){const d=mo+'-01';if(Date.parse(d)<t0)continue;o+=`<text x="${X(d).toFixed(1)}" y="${H-5}" text-anchor="middle" style="fill:var(--mute);font-size:11px">${new Date(d+'T12:00:00Z').toLocaleDateString('de-DE',{month:'short',timeZone:'UTC'})}</text>`}
  o+=`<path d="${p.map((x,i)=>(i?'L':'M')+X(x.d).toFixed(1)+' '+Y(x.v).toFixed(1)).join('')}" style="fill:none;stroke:var(--acc);stroke-width:var(--lw,2.5);stroke-linejoin:round;stroke-linecap:round"/>`;
  o+=p.map((x,i)=>`<circle cx="${X(x.d).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="${i===p.length-1?4.5:2.6}" style="fill:var(--acc)"><title>${esc(dl(x.d))}: ${f(x.v,1)} kg</title></circle>`).join('');
  s.innerHTML=o;}
document.addEventListener('change',e=>{if(e.target&&e.target.id==='x-lift-sel'){xLiftSel=e.target.value;try{localStorage.setItem('fit-lift',xLiftSel)}catch(x){}xLift()}});

/* Jahresrückblick */
function xYear(){const el=$('#x-year');if(!el)return;const Y=T.slice(0,4),start=Y+'-01-01',cnt={};
  const lg={},sa={},oa={};for(const l of st.logs)if(l&&l.date&&l.date.startsWith(Y))lg[l.date]=(lg[l.date]||0)+1;
  const acts=XA.acts().filter(a=>a&&a.day&&a.day.startsWith(Y));for(const a of acts){const o=a.str?sa:oa;o[a.day]=(o[a.day]||0)+1}
  for(const d of new Set([...Object.keys(lg),...Object.keys(sa),...Object.keys(oa)]))cnt[d]=Math.max(lg[d]||0,sa[d]||0)+(oa[d]||0);
  const days=Object.keys(cnt).sort(),gym=st.logs.filter(l=>l&&l.date&&l.date.startsWith(Y)).length;
  let best=0,run=0;for(let d=start;d<=T;d=add(d,1)){if(cnt[d]){run++;best=Math.max(best,run)}else run=0}
  const wk={};for(const d of days){const wd=new Date(d+'T12:00:00Z').getUTCDay(),mo=add(d,-((wd+6)%7));wk[mo]=(wk[mo]||0)+cnt[d]}
  const bw=Math.max(0,...Object.values(wk));
  const jan1=new Date(start+'T12:00:00Z').getUTCDay(),off=(jan1+6)%7,cs=7,g=1.2;let o='';
  const lvl=v=>v<=0?'var(--fig)':v===1?'color-mix(in srgb,var(--acc) 45%,var(--fig))':v===2?'color-mix(in srgb,var(--acc) 75%,var(--fig))':'var(--acc)';
  for(let i=0;;i++){const d=add(start,i);if(!d.startsWith(Y))break;const k=i+off,c=Math.floor(k/7),r=k%7,v=cnt[d]||0;
    o+=`<rect x="${c*cs}" y="${r*cs}" width="${cs-g}" height="${cs-g}" rx="1.2" style="fill:${d>T?'transparent':lvl(v)}"><title>${esc(dl(d))}${v?': '+v+' Training'+(v>1?'s':''):''}</title></rect>`}
  ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'].forEach((m,i)=>{const d=`${Y}-${String(i+1).padStart(2,'0')}-01`,k=Math.round((Date.parse(d)-Date.parse(start))/864e5)+off;if(i%2===0)o+=`<text x="${Math.floor(k/7)*cs}" y="${7*cs+9}" style="fill:var(--mute);font-size:8px">${m}</text>`});
  el.innerHTML=`<div class="xh"><h3>${Y} im Rückblick</h3><span class="xpill">${days.length} Tage</span></div>
    <svg viewBox="0 0 ${54*cs} ${7*cs+12}" style="width:100%;height:auto;display:block" role="img" aria-label="Trainingstage ${Y} als Kalender">${o}</svg>
    <div class="xst"><div><div class="num">${days.length}</div><div class="small muted">Trainingstage</div></div><div><div class="num">${best}</div><div class="small muted">Tage längste Serie</div></div><div><div class="num">${bw}</div><div class="small muted">Trainings in der stärksten Woche</div></div></div>
    <p class="small muted" style="margin:10px 0 0">${gym} Krafttraining${gym===1?'':'s'} im Logbuch${XA.hasActs?` · ${acts.length} Workouts der Apple Watch`:''}.${XA.hasActs&&acts.length?'':' Daten gibt es ab dem Tag, an dem du angefangen hast einzutragen.'}</p>
    <div class="xsrc"><i></i>${XA.hasActs?'Trainingslog + Apple Watch (über Tarin)':'Dein Trainingslog'}</div>`;}
const xRO=new ResizeObserver(()=>xLiftDraw());
setTimeout(()=>{const s=$('#x-lift');if(s)xRO.observe(s)},0);

const _xE=renderEssen;renderEssen=function(){_xE();try{xGoals()}catch(e){}};
const _xT=renderTraining;renderTraining=function(){_xT();try{xHeat();xLift();xGoals()}catch(e){}};
const _xK=renderKoerper;renderKoerper=function(){_xK();try{xYear()}catch(e){}};

const S27_KEY='fitlite-photo';
/* ===== Stil-Auswahl (Dez 2026) – braucht st.ui, saveUI(), applyUI(), norm(), esc(), $() und S27_KEY ===== */
const S27_STY=[['glass','Glas','Dein Foto hinter allem, Milchglas-Karten, weiße Schrift'],['color','Farbe','Wie Glas, jeder Wert mit eigener Farbe'],['calm','Ruhig','Creme, weiße Karten, weiche Schatten'],['editorial','Magazin','Papier, Serifen, Linien statt Karten, oben ein Foto'],['night','Nacht','Dunkle Seite, tiefgraue Karten'],['kinetic','Kinetik','Weiß, kräftige Linien, größte Zahlen']];
/* Paletten: Hauptfarbe auf heller Seite / auf dunkler Seite (Vorgabe aus dem Tarin-Guide) */
const S27_PAL=[['tarin','Tarin-Blau','#2e6bff','#6b93ff'],['ocean','Ozean','#0091a8','#22c3d6'],['alpine','Alpin','#1f4fb8','#5b8cff'],['forest','Wald','#22893a','#3dbe5a'],['sunrise','Sonnenaufgang','#e2462b','#ff6a45'],['berry','Beere','#b5267e','#f04da6'],['earth','Erde','#a8521f','#e07a3c'],['mono','Mono','#161616','#f2f2f2'],['bold','Kräftig','#e0201b','#ff3b30']];
/* Echte Fotos (Unsplash-Lizenz). Solange die Dateien fehlen, bleiben die gezeichneten Bilder. */
const S27_IMG={water:['Simon Schwyter','https://unsplash.com/photos/rocky-coastline-at-sunset-with-calm-ocean-waters-JetVH4Oyusg'],mountains:['Miltiadis Fragkidis','https://unsplash.com/photos/mountains-and-a-lake-on-a-bright-sunny-day-idneka5RWlE'],gym:['Eduardo Cano Photo Co.','https://unsplash.com/photos/a-gym-with-a-barbell-and-weight-plates-AzX5iNFYBMY'],city:['Nathan Nuyda','https://unsplash.com/photos/three-people-running-in-front-of-a-building-5R4NsC_1qTc']};
const S27_FILES=true;
const S27_PH=[['water','Am Wasser'],['mountains','Berge'],['gym','Gym'],['city','Stadt'],['own','Eigenes Foto']];
const S27_SVG={water:1,mountains:1,gym:1,city:1};
const S27_DARK=['glass','color','night'],S27_PHOTO=['glass','color','editorial'];
let s27Hint=false,s27Cache={};
function s27Own(){try{const v=localStorage.getItem(S27_KEY)||'';return /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(v)?v:''}catch(e){return ''}}
function s27Url(id){if(id==='own'){const o=s27Own();if(o)return o;id='mountains'}if(!S27_SVG[id])id='mountains';if(S27_FILES)return 'photos/'+id+'.jpg';return ''}
function s27Style(){const s=st.ui.style;return S27_STY.some(x=>x[0]===s)?s:'calm'}
function s27Pal(){return (Array.isArray(st.ui.pal)?st.ui.pal:[]).filter(id=>S27_PAL.some(p=>p[0]===id)).slice(0,2)}
function s27Apply(){const r=document.documentElement,u=st.ui,s=s27Style();r.setAttribute('data-style',s);
  if(S27_DARK.includes(s))r.setAttribute('data-theme','dark');
  const pal=s27Pal().map(id=>S27_PAL.find(p=>p[0]===id)),A=pal[0]||(norm(u.accent)==='#2e6bff'?S27_PAL[0]:null);
  if(A){const v=`light-dark(${A[2]},${A[3]})`;r.style.setProperty('--acc',v);r.style.setProperty('--sig',v);r.style.setProperty('--onacc',`light-dark(${onC(A[2])},${onC(A[3])})`)}
  if(pal[1]){const v=`light-dark(${pal[1][2]},${pal[1][3]})`;r.style.setProperty('--c2',v);r.style.setProperty('--acc2',v)}else{r.style.removeProperty('--c2');r.style.removeProperty('--acc2')}
  if(s==='glass'||s==='color')r.style.setProperty('--sig','#fff');
  const url=`url("${s27Url(u.photo||'mountains')}")`;for(const id of ['s27-bg','s27-hero']){const e=document.getElementById(id);if(e&&e.style.backgroundImage!==url)e.style.backgroundImage=url}
  setTimeout(()=>{try{const m=document.querySelector('meta[name=theme-color]');if(m)m.content=(s==='glass'||s==='color')?'#0b0d10':getComputedStyle(document.body).backgroundColor}catch(e){}},20)}
function s27Render(){const el=document.getElementById('s27');if(!el)return;const u=st.ui,s=s27Style(),pal=s27Pal(),ph=u.photo||'mountains',own=s27Own();
  const shown=pal.length?pal:(norm(u.accent)==='#2e6bff'?['tarin']:[]);
  const prev=id=>{const img=`url(&quot;${s27Url(ph)}&quot;)`;
    if(id==='glass'||id==='color')return ` style="background-image:linear-gradient(rgba(6,8,12,.45),rgba(6,8,12,.7)),${img}"`;return ''};
  el.innerHTML=`<h2>Stil</h2><p class="small muted s27sub">Glas, Farbe und Nacht sind immer dunkel. Hell oder Dunkel unter „Darstellung“ gilt für Ruhig, Magazin und Kinetik.</p>
  <div class="s27g" role="group" aria-label="Stil">${S27_STY.map(([id,n,d])=>`<button type="button" class="s27t" data-s27s="${id}" aria-pressed="${id===s}"><span class="s27p s27p-${id}"${prev(id)} aria-hidden="true">${id==='editorial'?`<span class="s27ph" style="background-image:url(&quot;${s27Url(ph)}&quot;)"></span>`:''}<b>72</b><i></i><i></i></span><strong>${n}</strong><small>${d}</small></button>`).join('')}</div>
  <h2>Farbpalette</h2><p class="small muted s27sub">Wähle eine oder zwei. Die erste ist deine Akzentfarbe, auf heller Seite etwas dunkler, auf dunkler Seite heller. Die zweite wird die zweite Farbe in Diagrammen.</p>
  <div class="s27cs" role="group" aria-label="Farbpalette">${S27_PAL.map(([id,n,a,b])=>{const i=shown.indexOf(id);return `<button type="button" class="s27c" data-s27p="${id}" aria-pressed="${i>=0}"><span class="s27d" aria-hidden="true"><i style="background:${a}"></i><i style="background:${b}"></i></span>${n}${i>=0&&shown.length>1?`<em>${i+1}</em>`:''}</button>`}).join('')}</div>
  <h2>Hintergrundfoto</h2><p class="small muted s27sub">${S27_PHOTO.includes(s)?(s==='editorial'?'Steht beim Stil Magazin oben auf jeder Seite.':'Liegt abgedunkelt hinter allem.'):'Wird bei Glas, Farbe und Magazin angezeigt.'}</p>
  <div class="s27g" role="group" aria-label="Hintergrundfoto">${S27_PH.map(([id,n])=>`<button type="button" class="s27f" data-s27ph="${id}" aria-pressed="${id===ph&&(id!=='own'||!!own)}"><span class="s27th"${id!=='own'||own?` style="background-image:url(&quot;${s27Url(id)}&quot;)"`:''} aria-hidden="true">${id==='own'&&!own?'+':''}</span><strong>${n}</strong>${S27_FILES&&S27_IMG[id]?`<small>Foto: ${esc(S27_IMG[id][0])}</small>`:''}</button>`).join('')}</div>
  ${S27_FILES?`<p class="small muted" style="margin:8px 0 0">Fotos von Unsplash: ${S27_PH.filter(x=>S27_IMG[x[0]]).map(([id,n])=>`<a href="${S27_IMG[id][1]}" target="_blank" rel="noopener">${n} (${esc(S27_IMG[id][0])})</a>`).join(', ')}.</p>`:''}
  ${s27Hint&&(ph==='water'||ph==='mountains')&&!S27_PHOTO.includes(s)?`<div class="note s27tip"><span>Zu ${ph==='water'?'Wasser':'Bergen'} passt der Stil Glas am besten.</span><button type="button" class="mini" data-s27s="glass">Glas nehmen</button></div>`:''}
  ${own?`<div class="row" style="margin-top:10px"><button type="button" class="ghost mini" data-s27own="new">Anderes eigenes Foto</button><button type="button" class="ghost mini" data-s27own="del">Eigenes Foto entfernen</button></div>`:''}
  <input type="file" accept="image/*" id="s27-file" hidden><p class="small muted" id="s27-msg" style="margin:8px 0 0">${own?'Dein eigenes Foto bleibt nur auf diesem Gerät gespeichert.':''}</p>`;}
function s27Pick(file){const msg=document.getElementById('s27-msg');if(!file)return;if(msg)msg.textContent='Foto wird vorbereitet …';
  const fr=new FileReader();fr.onerror=()=>{if(msg)msg.textContent='Das Foto konnte nicht gelesen werden.'};
  fr.onload=()=>{const img=new Image();img.onerror=()=>{if(msg)msg.textContent='Dieses Bildformat geht nicht. Bitte ein JPG oder PNG wählen.'};
    img.onload=()=>{let out='';for(const [mx,q] of [[1600,.82],[1200,.72],[900,.62]]){const k=Math.min(1,mx/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);
        try{localStorage.setItem(S27_KEY,out);delete s27Cache.own;st.ui.photo='own';s27Hint=false;saveUI();return}catch(e){}}
      if(msg)msg.textContent='Das Foto ist zu groß für den Speicher dieses Geräts.'};img.src=fr.result};fr.readAsDataURL(file)}
function s27Init(){if(!document.getElementById('s27-bg')){const bg=document.createElement('div');bg.id='s27-bg';bg.setAttribute('aria-hidden','true');document.body.appendChild(bg);
    const h=document.createElement('div');h.id='s27-hero';h.setAttribute('aria-hidden','true');document.body.insertBefore(h,document.body.firstChild)}
  const el=document.getElementById('s27');
  if(el){el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.s27s){st.ui.style=d.s27s;s27Hint=false;saveUI();return}
    if(d.s27p){let p=s27Pal();p=p.includes(d.s27p)?p.filter(x=>x!==d.s27p):(p.length>=2?[p[0],d.s27p]:[...p,d.s27p]);
      st.ui.pal=p;const f=S27_PAL.find(x=>x[0]===(p[0]||'tarin'));st.ui.accent=f[2];saveUI();return}
    if(d.s27ph){if(d.s27ph==='own'&&!s27Own()){document.getElementById('s27-file').click();return}st.ui.photo=d.s27ph;s27Hint=true;saveUI();return}
    if(d.s27own==='new'){document.getElementById('s27-file').click();return}
    if(d.s27own==='del'){try{localStorage.removeItem(S27_KEY)}catch(x){}delete s27Cache.own;if(st.ui.photo==='own')st.ui.photo='mountains';saveUI();return}});
   el.addEventListener('change',e=>{if(e.target.id==='s27-file'){s27Pick(e.target.files&&e.target.files[0]);e.target.value=''}})}
  const sw=document.getElementById('acc-sw');if(sw)sw.addEventListener('click',e=>{if(e.target.closest('[data-act="acc"]'))st.ui.pal=[]});
  const cu=document.getElementById('acc-custom');if(cu)cu.addEventListener('input',()=>{st.ui.pal=[]},true);
  const _a=applyUI;applyUI=function(){_a.apply(this,arguments);try{s27Apply();s27Render()}catch(e){}};
  let s27T=0;addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const now=Date.now();if(now-s27T<40)return;s27T=now;const b=document.getElementById('s27-bg');if(b)b.style.translate=`${((.5-e.clientX/innerWidth)*14).toFixed(1)}px ${((.5-e.clientY/innerHeight)*10).toFixed(1)}px`},{passive:true});
  applyUI()}
s27Init();

/* ---------- Tarin-Guide Schritt 5 (Dez 2026): Kopfzeilen, Karten, Bewegung, Tooltips ---------- */
/* ===== Karten aus dem Tarin-Guide (Dez 2026): Kopfzeilen, Bereitschaft, Belastung, Schlafphasen, HRV/Ruhepuls,
   Workouts, Sportarten, Wochenvolumen, Eiweiß 7 Tage, Kalender, Laufanalyse, Jahresrückblick, Geräte.
   Nur echte Daten: fehlt etwas, bleibt die Karte weg. Braucht st, $, esc, f, N, num, avg, add, dl, T, TZ, dayTotals, series. */
const T5_SRC={tarin:'Apple Watch über Tarin',calc:'Tarin, berechnet aus deinen Apple-Watch-Workouts',log:'Dein Trainingslog in dieser App',food:'Dein Ernährungstagebuch',both:'Apple Watch über Tarin und dein Trainingslog'};
const t5Foot=s=>`<div class="xsrc"><i></i>${esc(s)}</div>`;
const t5Head=(t,pill,cls)=>`<div class="xh"><h3>${esc(t)}</h3>${pill?`<span class="xpill${cls?' '+cls:''}">${esc(pill)}</span>`:''}</div>`;
const t5Show=(el,html)=>{if(!el)return;if(html){el.hidden=false;el.innerHTML=html}else{el.hidden=true;el.innerHTML=''}};
const t5Hm=m=>Math.floor(m/60)+':'+String(Math.round(m%60)).padStart(2,'0');
const t5Ms=m=>{const s=Math.round(m*60);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const t5Mon=d=>{const x=new Date(d+'T12:00:00Z'),w=(x.getUTCDay()+6)%7;return add(d,-w)};
const t5Kw=d=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+3-(x.getUTCDay()+6)%7);const y=new Date(Date.UTC(x.getUTCFullYear(),0,4));return 1+Math.round(((x-y)/864e5-3+(y.getUTCDay()+6)%7)/7)};
const t5Acts=()=>Array.isArray(st.acts)?st.acts:[];
function t5SC(sp){const s=String(sp||'').toLowerCase();return /kraft|strength|core|hiit/.test(s)?'var(--c-str)':/lauf|run|gehen|walk|wandern/.test(s)?'var(--c-run)':/tanz|dance/.test(s)?'var(--c-dance)':/fußball|soccer/.test(s)?'var(--c-soc)':'var(--c-oth)'}
const t5Short=sp=>({Krafttraining:'Kraft',Laufen:'Lauf',Tanzen:'Tanz',Treppensteigen:'Treppe','Fußball':'Fußball',Radfahren:'Rad',Gehen:'Gehen'}[sp]||String(sp||'').slice(0,8));
const t5RO=new ResizeObserver(es=>es.forEach(e=>{const fn=e.target._t5;if(fn)try{fn()}catch(x){}}));
function t5Draw(sv,fn){if(!sv)return;sv._t5=fn;t5RO.observe(sv);try{fn()}catch(x){}}
/* Liniendiagramm: series [{pts:[{d,v,tip}],col,name}], base [{v,col}], bars [{d,v}] */
function t5Line(sv,o){t5Draw(sv,()=>{const W=sv.clientWidth;if(!W)return;const H=o.h||150;sv.setAttribute('viewBox',`0 0 ${W} ${H}`);sv.setAttribute('height',H);
  const all=o.series.flatMap(s=>s.pts.map(p=>p.v)).concat((o.base||[]).map(b=>b.v)).filter(num);if(!all.length){sv.innerHTML='';return}
  let lo=Math.min(...all),hi=Math.max(...all);const pad=(hi-lo)*.12||2;lo=Math.floor(lo-pad);hi=Math.ceil(hi+pad);
  const ds=[...new Set(o.series.flatMap(s=>s.pts.map(p=>p.d)))].sort(),t0=Date.parse(ds[0]),t1=Math.max(Date.parse(ds[ds.length-1]),t0+864e5);
  const pl=30,pr=8,pt=10,pb=20,X=d=>pl+(Date.parse(d)-t0)/(t1-t0)*(W-pl-pr),Y=v=>pt+(hi-v)/((hi-lo)||1)*(H-pt-pb);let s='';
  for(let i=0;i<=2;i++){const v=lo+(hi-lo)*i/2;s+=`<line class="gl" x1="${pl}" x2="${W-pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text x="${pl-5}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${f(v,0)}</text>`}
  if(o.bars){const bm=Math.max(...o.bars.map(b=>b.v),1),bw=Math.max(3,(W-pl-pr)/ds.length*.5);for(const b of o.bars){const h=b.v/bm*(H-pt-pb)*.45;s+=`<rect class="m5r" x="${(X(b.d)-bw/2).toFixed(1)}" y="${(H-pb-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" style="fill:var(--fig2)"/>`}}
  for(const b of o.base||[])s+=`<line x1="${pl}" x2="${W-pr}" y1="${Y(b.v).toFixed(1)}" y2="${Y(b.v).toFixed(1)}" style="stroke:${b.col};stroke-width:1.2;stroke-dasharray:4 4"/>`;
  [0,Math.floor(ds.length/2),ds.length-1].filter((v,i,a)=>a.indexOf(v)===i).forEach((i,k)=>{s+=`<text x="${X(ds[i]).toFixed(1)}" y="${H-4}" text-anchor="${k===0?'start':i===ds.length-1?'end':'middle'}">${new Date(ds[i]+'T12:00:00Z').toLocaleDateString('de-DE',{day:'numeric',month:'numeric',timeZone:'UTC'})}</text>`});
  for(const se of o.series){const p=se.pts.filter(x=>num(x.v));if(!p.length)continue;s+=`<path d="${p.map((x,i)=>(i?'L':'M')+X(x.d).toFixed(1)+' '+Y(x.v).toFixed(1)).join('')}" style="fill:none;stroke:${se.col};stroke-width:var(--lw,2.5);stroke-linejoin:round;stroke-linecap:round"/>`}
  for(const se of o.series)for(const x of se.pts)if(num(x.v))s+=`<circle cx="${X(x.d).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="${x.last?3.5:0}" style="fill:${se.col}" data-tip="${esc(x.tip||'')}"/>`;
  sv.innerHTML=s})}
const t5Date=()=>new Date().toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long',timeZone:TZ});
function t5HL(id,h,em,facts){const el=$(id);if(!el)return;const fs=(facts||[]).filter(Boolean);
  el.innerHTML=`<p class="m5date">${esc(t5Date())}</p><h2 class="m5hl">${esc(h)}${em?` <em>${esc(em)}</em>`:''}</h2>${fs.length?`<p class="m5facts">${fs.join('<i>/</i>')}</p>`:''}`}
const t5Rows=()=>(st.daily&&st.daily.rows)||[];
const t5Last=k=>{const r=t5Rows().filter(x=>num(x[k]));return r.length?r[r.length-1]:null};
function t5WeekActs(){const m=t5Mon(T);return t5Acts().filter(a=>a.day>=m&&a.day<=T)}
function t5Heads(){
  {const t=dayTotals(T)||{},s=st.set||{},kc=N(t.calories),p=N(t.protein),left=N(s.kcal)-kc,g=$('#x-goals .xpill');
    t5HL('#t5h-essen',left>=0?`Noch ${f(left,0)} kcal frei.`:`${f(-left,0)} kcal über dem Ziel.`,s.protein?(p>=s.protein?'Eiweißziel erreicht.':`Noch ${f(s.protein-p,0)} g Eiweiß.`):'',
      [`<b>${f(kc,0)}</b> kcal gegessen`,`<b>${f(p,0)}</b> g Eiweiß`,g?esc(g.textContent)+' Zielen':''])}
  {const rd=st.t5&&st.t5.rd,wa=t5WeekActs(),wl=(st.logs||[]).filter(l=>l&&l.date>=t5Mon(T)&&l.date<=T),n=Math.max(new Set(wa.map(a=>a.day)).size,new Set(wl.map(l=>l.date)).size);
    if(rd&&num(rd.score)){const V={go_hard:'Du bist voll erholt.',normal:'Normale Erholung.',easy:'Heute eher locker.',rest:'Heute lieber Pause.'};const inp=k=>(rd.inputs||[]).find(i=>i.name===k&&i.status==='used');
      const hv=inp('hrv'),rh=inp('resting_hr');t5HL('#t5h-training',V[rd.verdict]||'Erholung.',`Bereitschaft ${f(rd.score,0)}.`,[hv?`HRV <b>${f(hv.value,0)}</b> ms`:'',rh?`Ruhepuls <b>${f(rh.value,0)}</b>`:'',`<b>${n}</b> Trainingstag${n===1?'':'e'} diese Woche`])}
    else{const dn=$('#tr-hero .dname'),dt=dn?dn.textContent.trim():'';t5HL('#t5h-training',`${n} Trainingstag${n===1?'':'e'} diese Woche.`,dt&&!/Kein Plan/.test(dt)?`Heute dran: ${dt}.`:'',[wa.length?`<b>${t5Hm(wa.reduce((a,x)=>a+N(x.min),0))}</b> h bewegt`:''])}}
  for(const id of ['#t5h-auswertung','#t5h-koerper']){if(!$(id))continue;const se=typeof series==='function'?series():null,w=se&&se.w&&se.w.length?se.w[se.w.length-1]:null,g=N(st.set&&st.set.goalWeight);
    const sl=t5Rows().filter(r=>r.date>add(T,-7)&&num(r.sleepDurationMin)).map(r=>r.sleepDurationMin),hv=t5Last('hrv'),rh=t5Last('restingHr');
    const facts=[sl.length?`Schlaf Ø <b>${t5Hm(avg(sl))}</b> h`:'',hv?`HRV <b>${f(hv.hrv,0)}</b> ms`:'',rh?`Ruhepuls <b>${f(rh.restingHr,0)}</b>`:''];
    if(w){const a=num(w.a)?w.a:w.v;t5HL(id,g&&a>g?`Noch ${f(a-g,1)} kg bis zum Ziel.`:g?'Gewichtsziel erreicht.':'Dein Körper im Blick.',`${f(a,1)} kg im Schnitt.`,facts)}
    else t5HL(id,'Dein Körper im Blick.','',facts)}
  if($('#t5h-workouts')){const a14=t5Acts().filter(a=>a.day>add(T,-14)),ts=st.t5&&st.t5.ts&&st.t5.ts.fitness,top={};a14.forEach(a=>top[a.sport]=(top[a.sport]||0)+N(a.min));const tp=Object.entries(top).sort((a,b)=>b[1]-a[1])[0];
    t5HL('#t5h-workouts',`${a14.length} Einheiten in 14 Tagen.`,ts&&num(ts.ctl_yesterday)?`Fitness ${f(ts.ctl_yesterday,0)}.`:'',[`<b>${t5Hm(a14.reduce((s,x)=>s+N(x.min),0))}</b> h`,ts&&num(ts.form_tsb)?`Form <b>${f(ts.form_tsb,0)}</b>`:'',tp?`meist <b>${esc(tp[0])}</b>`:''])}}
/* Bereitschaft */
function t5Ready(){const el=$('#t5-ready'),rd=st.t5&&st.t5.rd;if(!el)return;if(!rd||!num(rd.score)){t5Show(el,'');return}
  const P={go_hard:['Volle Kraft','m5ok'],normal:['Normal','m5ok'],easy:['Locker','m5warn'],rest:['Pause','m5bad']}[rd.verdict]||['',''],C=2*Math.PI*52,sc=Math.max(0,Math.min(100,rd.score));
  const nm={hrv:'HRV',resting_hr:'Ruhepuls',sleep:'Schlaf',form:'Form (TSB)'};
  const val=i=>i.name==='sleep'?t5Hm(i.value/60)+' h':i.name==='form'?f(i.value,0):f(i.value,0)+' '+(i.unit||'');
  const bas=i=>i.name==='sleep'&&num(i.baseline)?'typisch '+t5Hm(i.baseline/60)+' h':i.name==='form'?'normal −10 bis +5':num(i.baseline)?'typisch '+f(i.baseline,0)+' '+(i.unit||''):'';
  const good=i=>i.name==='resting_hr'?i.z>=0:i.z>=0;
  t5Show(el,`${t5Head('Bereitschaft heute',P[0],P[1])}
   <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><svg viewBox="0 0 120 120" width="120" height="120" role="img" aria-label="Bereitschaft ${f(sc,0)} von 100"><circle cx="60" cy="60" r="52" style="fill:none;stroke:var(--fig);stroke-width:10"/><circle class="m5ring" cx="60" cy="60" r="52" style="fill:none;stroke:var(--c-rd);stroke-width:10;stroke-linecap:round" stroke-dasharray="${(sc/100*C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 60 60)" data-tip="Bereitschaft ${f(sc,0)} von 100 (50 ist für dich normal)"/><text x="60" y="68" text-anchor="middle" style="fill:var(--ink);font-size:30px;font-weight:300;letter-spacing:-1px">${f(sc,0)}</text></svg>
   <ul class="m5drv" style="flex:1;min-width:200px;margin:0">${(rd.inputs||[]).filter(i=>i.status==='used').map(i=>`<li data-tip="${esc((rd.drivers||[]).find(d=>d.toLowerCase().startsWith(String(nm[i.name]||i.name).toLowerCase().split(' ')[0].toLowerCase()))||'')}"><span>${esc(nm[i.name]||i.name)} <b class="${good(i)?'m5ok':'m5warn'}">${esc(val(i))}</b></span><span>${esc(bas(i))}</span></li>`).join('')}</ul></div>
   <p class="m5note">Tarins eigene Einschätzung: HRV, Ruhepuls und Schlaf gegen deinen 60-Tage-Schnitt, dazu deine Trainingsform. 50 ist für dich normal. Keine medizinische Aussage.</p>${t5Foot('Tarin, aus deinen Apple-Watch-Werten')}`)}
/* Belastung und Fitness */
function t5Load(){const el=$('#t5-load'),ts=st.t5&&st.t5.ts;if(!el)return;if(!ts||ts.status!=='ok'||!ts.fitness||!Array.isArray(ts.daily_load_14d)||!ts.daily_load_14d.length){t5Show(el,'');return}
  const F=ts.fitness,tsb=F.form_tsb,P=tsb<-10?['Ermüdet','m5warn']:tsb>5?['Frisch','m5ok']:['Normaler Bereich','m5ok'],dl14=ts.daily_load_14d;
  const share=ts.load_mix_28d&&ts.load_mix_28d.by_method&&N(ts.load_mix_28d.by_method.strength_srpe);
  t5Show(el,`${t5Head('Belastung und Fitness',P[0],P[1])}<div class="xbig"><span class="num">${f(tsb,0)}</span><em style="color:var(--mute);font-weight:500">Form heute · Fitness ${f(F.ctl_yesterday,0)} · Ermüdung ${f(F.atl_yesterday,0)}</em></div>
   <svg class="m5svg" id="t5-load-sv" data-m5x role="img" aria-label="Fitness und Ermüdung der letzten 14 Tage"></svg>
   <div class="m5leg"><span><b style="background:var(--acc)"></b>Fitness (42 Tage)</span><span><b style="background:var(--c2)"></b>Ermüdung (7 Tage)</span><span><b style="background:var(--fig2);height:8px"></b>Tagesbelastung</span></div>
   ${share?`<p class="m5note">${f(share*100,0)} % der Belastung der letzten 28 Tage ist Krafttraining. Tarin schätzt sie nur aus Dauer und Anstrengung, die Werte sind deshalb grob.</p>`:''}${t5Foot(T5_SRC.calc)}`);
  const pts=k=>dl14.map((x,i)=>({d:x.day,v:x[k],tip:k==='ctl'?`${dl(x.day)}\nFitness ${f(x.ctl,1)}`:`Ermüdung ${f(x.atl,1)} · Belastung ${f(x.load,0)}`,last:i===dl14.length-1}));
  t5Line($('#t5-load-sv'),{series:[{pts:pts('ctl'),col:'var(--acc)'},{pts:pts('atl'),col:'var(--c2)'}],bars:dl14.map(x=>({d:x.day,v:N(x.load)})),h:150})}
/* Schlafphasen */
function t5Stages(){const el=$('#t5-stages'),sl=st.t5&&st.t5.sl;if(!el)return;const n=(sl||[]).filter(s=>s&&!s.nap&&num(s.asleep_s)).sort((a,b)=>a.local_day<b.local_day?-1:1).slice(-7);if(!n.length){t5Show(el,'');return}
  const mx=Math.max(...n.map(s=>N(s.asleep_s)+N(s.awake_s))),last=n[n.length-1],a7=avg(n.map(s=>N(s.asleep_s)))/60;
  const seg=[['deep_s','Tief','var(--c-sleep)'],['rem_s','REM','color-mix(in srgb,var(--c-sleep) 62%,var(--fig))'],['light_s','Leicht','color-mix(in srgb,var(--c-sleep) 32%,var(--fig))'],['awake_s','Wach','var(--fig2)']];
  t5Show(el,`${t5Head('Schlafphasen',`Ø ${t5Hm(a7)} h · 7 Nächte`)}<div class="xbig"><span class="num">${t5Hm(N(last.asleep_s)/60)}</span><em style="color:var(--mute);font-weight:500">h geschlafen in der Nacht auf ${esc(dl(last.local_day))}</em></div>
   <div class="m5stk" style="grid-template-columns:repeat(${n.length},minmax(0,1fr))" role="img" aria-label="Schlafphasen der letzten Nächte">${n.map(s=>{const tot=N(s.asleep_s)+N(s.awake_s);return `<div class="m5col" style="height:${(tot/mx*100).toFixed(1)}%">${seg.map(([k,l,c])=>N(s[k])>0?`<em style="flex:${N(s[k])};background:${c}" data-tip="${esc(dl(s.local_day))}: ${l} ${t5Hm(N(s[k])/60)} h"></em>`:'').join('')}</div>`}).join('')}</div>
   <div class="m5vl" style="grid-template-columns:repeat(${n.length},minmax(0,1fr))">${n.map(s=>`<span>${new Date(s.local_day+'T12:00:00Z').toLocaleDateString('de-DE',{weekday:'short',timeZone:'UTC'})}</span>`).join('')}</div>
   <div class="m5leg">${seg.map(([k,l,c])=>`<span><b style="background:${c};height:8px"></b>${l}</span>`).join('')}</div>
   <p class="m5note">Schlafphasen misst jedes Gerät anders. Vergleiche sie nur mit deinen eigenen Nächten.</p>${t5Foot(T5_SRC.tarin)}`)}
/* HRV und Ruhepuls gegen den Schnitt */
function t5Hrv(){const el=$('#t5-hrv');if(!el)return;const rows=t5Rows().filter(r=>r.date>add(T,-42));const hv=rows.filter(r=>num(r.hrv)),rh=rows.filter(r=>num(r.restingHr));if(hv.length<5&&rh.length<5){t5Show(el,'');return}
  const hb=hv.length?hv[hv.length-1].hrvBaseline60d:null,rb=rh.length?rh[rh.length-1].rhrBaseline60d:null;
  const pill=(v,b,inv)=>{if(!num(v)||!num(b))return['',''];const p=(v-b)/b*100;const ok=inv?p<=5:p>=-10;return[`${p>=0?'+':'−'}${f(Math.abs(p),0)} % zum Schnitt`,ok?'m5ok':'m5warn']};
  const lh=hv[hv.length-1],lr=rh[rh.length-1],ph=pill(lh&&lh.hrv,hb),pr=pill(lr&&lr.restingHr,rb,true);
  t5Show(el,`${t5Head('HRV und Ruhepuls','6 Wochen')}<div class="m5two">
   <div><div class="xbig"><span class="num">${lh?f(lh.hrv,0):'–'}</span><em style="color:var(--mute);font-weight:500">ms HRV</em>${ph[0]?`<span class="xpill ${ph[1]}">${ph[0]}</span>`:''}</div><svg class="m5svg" id="t5-hrv-sv" data-m5x role="img" aria-label="HRV-Verlauf"></svg></div>
   <div><div class="xbig"><span class="num">${lr?f(lr.restingHr,0):'–'}</span><em style="color:var(--mute);font-weight:500">bpm Ruhepuls</em>${pr[0]?`<span class="xpill ${pr[1]}">${pr[0]}</span>`:''}</div><svg class="m5svg" id="t5-rhr-sv" data-m5x role="img" aria-label="Ruhepuls-Verlauf"></svg></div></div>
   <div class="m5leg"><span><b style="background:var(--c-hrv)"></b>HRV</span><span><b style="background:var(--c-hr)"></b>Ruhepuls</span><span><b style="background:var(--mute)"></b>gestrichelt: dein 60-Tage-Schnitt</span></div>
   <p class="m5note">HRV ist der SDNN-Wert der Apple Watch, nur mit deinen eigenen Werten vergleichbar. Höher ist meist besser, beim Ruhepuls niedriger.</p>${t5Foot(T5_SRC.tarin)}`);
  t5Line($('#t5-hrv-sv'),{series:[{pts:hv.map((r,i)=>({d:r.date,v:r.hrv,tip:`${dl(r.date)}\nHRV ${f(r.hrv,0)} ms`,last:i===hv.length-1})),col:'var(--c-hrv)'}],base:num(hb)?[{v:hb,col:'var(--mute)'}]:[],h:130});
  t5Line($('#t5-rhr-sv'),{series:[{pts:rh.map((r,i)=>({d:r.date,v:r.restingHr,tip:`${dl(r.date)}\nRuhepuls ${f(r.restingHr,0)} bpm`,last:i===rh.length-1})),col:'var(--c-hr)'}],base:num(rb)?[{v:rb,col:'var(--mute)'}]:[],h:130})}
/* Workouts der letzten 2 Wochen */
function t5Two(){const el=$('#t5-2w');if(!el)return;const a=t5Acts().filter(x=>x.day>add(T,-14)).sort((x,y)=>x.day<y.day?1:-1);if(!a.length){t5Show(el,'');return}
  const tot=a.reduce((s,x)=>s+N(x.min),0);
  t5Show(el,`${t5Head('Letzte 2 Wochen',`${t5Hm(tot)} h`)}<div class="xbig"><span class="num">${a.length}</span><em style="color:var(--mute);font-weight:500">Einheiten</em></div>
   <div class="m5list">${a.map(x=>`<div class="m5row" data-tip="${esc(dl(x.day))}: ${esc(x.sport)}, ${x.min} min${N(x.hr)?`, Ø ${f(x.hr,0)} bpm`:''}${N(x.kcal)?`, ${f(x.kcal,0)} kcal`:''}"><span class="dt">${esc(dl(x.day))}</span><span><span class="m5dot" style="background:${t5SC(x.sport)}"></span>${esc(x.sport)}${N(x.dist)?` <small>${f(x.dist/1000,1)} km</small>`:''}</span><span>${x.min} min${N(x.hr)?` <small>Ø ${f(x.hr,0)} bpm</small>`:''}</span></div>`).join('')}</div>${t5Foot(T5_SRC.tarin)}`)}
/* Sportarten */
function t5Split(){const el=$('#t5-split');if(!el)return;const a=t5Acts().filter(x=>x.day>add(T,-28)),m={};a.forEach(x=>m[x.sport]=(m[x.sport]||0)+N(x.min));const e=Object.entries(m).filter(x=>x[1]>0).sort((x,y)=>y[1]-x[1]);if(!e.length){t5Show(el,'');return}
  const tot=e.reduce((s,x)=>s+x[1],0);let ang=-Math.PI/2;const R=62,r=40,cx=70,cy=70;
  const arc=(a0,a1)=>{const L=a1-a0>Math.PI?1:0,p=(a,rr)=>[cx+rr*Math.cos(a),cy+rr*Math.sin(a)].map(v=>v.toFixed(2)).join(' ');return `M${p(a0,R)} A${R} ${R} 0 ${L} 1 ${p(a1,R)} L${p(a1,r)} A${r} ${r} 0 ${L} 0 ${p(a0,r)} Z`};
  const paths=e.map(([s,v])=>{const a0=ang,a1=ang+v/tot*Math.PI*2-(e.length>1?.02:0);ang+=v/tot*Math.PI*2;return `<path class="m5arc" d="${e.length===1?`M${cx} ${cy-R} A${R} ${R} 0 1 1 ${cx-.01} ${cy-R} L${cx-.01} ${cy-r} A${r} ${r} 0 1 0 ${cx} ${cy-r} Z`:arc(a0,a1)}" style="fill:${t5SC(s)}" data-tip="${esc(s)}: ${t5Hm(v)} h (${f(v/tot*100,0)} %)"/>`}).join('');
  t5Show(el,`${t5Head('Sportarten','28 Tage')}<div class="m5donut"><svg viewBox="0 0 140 140" role="img" aria-label="Aufteilung der Trainingszeit nach Sportart">${paths}<text x="70" y="68" text-anchor="middle" style="fill:var(--ink);font-size:22px;font-weight:300">${t5Hm(tot)}</text><text x="70" y="86" text-anchor="middle" style="fill:var(--mute);font-size:11px">Stunden</text></svg>
   <div style="flex:1;min-width:150px">${e.map(([s,v])=>`<div class="m5row" style="grid-template-columns:minmax(0,1fr) auto"><span><span class="m5dot" style="background:${t5SC(s)}"></span>${esc(s)}</span><span>${f(v/tot*100,0)} %</span></div>`).join('')}</div></div>${t5Foot(T5_SRC.tarin)}`)}
/* Wochenvolumen (Trainingslog) */
function t5Vol(){const el=$('#t5-vol');if(!el)return;const W=[];for(let i=7;i>=0;i--)W.push(add(t5Mon(T),-7*i));const m={};W.forEach(w=>m[w]={kg:0,sets:0});
  for(const l of st.logs||[]){if(!l||!l.date)continue;const w=t5Mon(l.date);if(!m[w])continue;for(const e of l.ex||[]){if(typeof isSt==='function'&&isSt(e))continue;for(const s of e.sets||[]){const kg=N(s.kg),r=N(s.reps);if(r>0){m[w].sets++;if(kg>0)m[w].kg+=kg*r}}}}
  const v=W.map(w=>m[w]);if(!v.some(x=>x.sets)){t5Show(el,'');return}const mx=Math.max(...v.map(x=>x.kg),1),cur=v[v.length-1],past=v.slice(0,-1).filter(x=>x.kg>0),pa=past.length?avg(past.map(x=>x.kg)):0;
  const pill=pa?`Ø ${f(pa/1000,1)} t pro Woche`:'';
  t5Show(el,`${t5Head('Wochenvolumen',pill)}<div class="xbig"><span class="num">${f(cur.kg/1000,1)}</span><em style="color:var(--mute);font-weight:500">Tonnen diese Woche · ${cur.sets} Sätze</em></div>
   <div class="m5vb" style="grid-template-columns:repeat(8,minmax(0,1fr))">${v.map((x,i)=>`<i class="${i===v.length-1?'':'lo'}" style="height:${(x.kg/mx*100).toFixed(1)}%" data-tip="KW ${t5Kw(W[i])}: ${f(x.kg/1000,2)} t, ${x.sets} Sätze"></i>`).join('')}</div>
   <div class="m5vl" style="grid-template-columns:repeat(8,minmax(0,1fr))">${W.map(w=>`<span>KW ${t5Kw(w)}</span>`).join('')}</div>
   <p class="m5note">Volumen = Gewicht × Wiederholungen aller eingetragenen Sätze. Übungen mit Stufen statt kg zählen nur bei den Sätzen.</p>${t5Foot(T5_SRC.log)}`)}
/* Eiweiß 7 Tage */
function t5Prot(){const el=$('#t5-prot');if(!el)return;const ds=[];for(let i=6;i>=0;i--)ds.push(add(T,-i));const v=ds.map(d=>{const t=dayTotals(d);return t?N(t.protein):null});
  if(v.filter(num).length<2){t5Show(el,'');return}const g=N(st.set&&st.set.protein),mx=Math.max(g*1.15,...v.filter(num),1),done=v.filter(x=>num(x)&&g&&x>=g).length,full=v.slice(0,-1).filter(num);
  t5Show(el,`${t5Head('Eiweiß, letzte 7 Tage',g?`Ziel ${f(g,0)} g`:'')}<div class="xbig"><span class="num">${f(full.length?avg(full):v[v.length-1],0)}</span><em style="color:var(--mute);font-weight:500">g im Schnitt${g?` · Ziel an ${done} von 7 Tagen`:''}</em></div>
   <div class="m5vb" style="grid-template-columns:repeat(7,minmax(0,1fr))">${g?`<span class="m5goal" style="bottom:${(g/mx*100).toFixed(1)}%"></span>`:''}${v.map((x,i)=>`<i class="${num(x)&&g&&x>=g?'':'lo'}" style="height:${num(x)?(x/mx*100).toFixed(1):0}%;background:${num(x)&&g&&x>=g?'var(--cp)':''}" data-tip="${esc(dl(ds[i]))}: ${num(x)?f(x,0)+' g Eiweiß':'nichts eingetragen'}${ds[i]===T?' (heute, läuft noch)':''}"></i>`).join('')}</div>
   <div class="m5vl" style="grid-template-columns:repeat(7,minmax(0,1fr))">${ds.map(d=>`<span>${new Date(d+'T12:00:00Z').toLocaleDateString('de-DE',{weekday:'short',timeZone:'UTC'})}</span>`).join('')}</div>
   <p class="m5note">Gestrichelt: dein Eiweißziel. Heute läuft noch.</p>${t5Foot(T5_SRC.food)}`)}
/* Kalender des Monats */
function t5Cal(){const el=$('#t5-cal');if(!el)return;const y=T.slice(0,4),mo=T.slice(5,7),first=`${y}-${mo}-01`,days=new Date(Date.UTC(+y,+mo,0)).getUTCDate(),off=(new Date(first+'T12:00:00Z').getUTCDay()+6)%7;
  const by={};for(const a of t5Acts())if(a.day.slice(0,7)===T.slice(0,7))(by[a.day]||(by[a.day]=[])).push(a);
  const lg={};for(const l of st.logs||[])if(l&&l.date&&l.date.slice(0,7)===T.slice(0,7))(lg[l.date]||(lg[l.date]=[])).push(l);
  const act=new Set([...Object.keys(by),...Object.keys(lg)]);if(!act.size){t5Show(el,'');return}
  let c=['Mo','Di','Mi','Do','Fr','Sa','So'].map(d=>`<span class="h">${d}</span>`).join('');for(let i=0;i<off;i++)c+='<span class="d x"></span>';
  for(let i=1;i<=days;i++){const d=`${y}-${mo}-${String(i).padStart(2,'0')}`,a=by[d]||[],l=lg[d]||[],min=a.reduce((s,x)=>s+N(x.min),0);
    const tags=[...l.map(x=>`<span class="m5tag" style="${typeof dayColor==='function'&&x.dayId?esc('background:'+dayColor(x.dayId)+';color:'+onC(dayColor(x.dayId))):'background:color-mix(in srgb,var(--c-str) 24%,transparent);color:var(--ink)'}">${esc(String(x.dayName||'Training').replace(/\s*\(.*?\)\s*/g,' ').trim())}</span>`),...a.filter(x=>!(l.length&&/kraft/i.test(x.sport))).map(x=>`<span class="m5tag" style="background:color-mix(in srgb,${t5SC(x.sport)} 24%,transparent);color:var(--ink);box-shadow:inset 2px 0 0 ${t5SC(x.sport)}">${esc(t5Short(x.sport))}</span>`)];
    const pl=(typeof e6Planned==='function')?e6Planned(d).filter(()=>d>=T):[];tags.unshift(...pl.map(p=>`<span class="m5tag pl">${esc(p.n)}</span>`));
    const tip=[dl(d),...pl.map(p=>'Geplant: '+p.tip),...l.map(x=>'Log: '+(x.dayName||'Training')),...a.map(x=>`${x.sport} ${x.min} min`)].join('\n');
    c+=`<span class="d${d===T?' t':''}" ${tags.length?`data-tip="${esc(tip)}"`:''}><b>${i}</b>${tags.slice(0,2).join('')}${min?`<u>${min} min</u>`:''}</span>`}
  const n=[...act].filter(d=>d<=T).length;
  t5Show(el,`${t5Head(new Date(first+'T12:00:00Z').toLocaleDateString('de-DE',{month:'long',year:'numeric',timeZone:'UTC'}),`${n} Trainingstage`)}<div class="m5cal">${c}</div>
   ${typeof e6Strip==='function'?e6Strip():''}<p class="m5note">Farbige Schilder: deine Trainingstage aus dem Log und die Workouts der Uhr, darunter die Minuten. Gestrichelt: geplant. Heute ist umrandet.</p>${t5Foot(Object.keys(by).length?T5_SRC.both:T5_SRC.log)}`)}
/* Geräte */
function t5Dev(){const el=$('#t5-dev'),S=st.t5;if(!el)return;const src=S&&S.src&&Array.isArray(S.src.sources)?S.src.sources:[];if(!src.length){t5Show(el,'');return}
  const K=S.cov&&S.cov.kinds||{},nm={activities:'Workouts',sleep:'Schlaf',hrv:'HRV',resting_hr:'Ruhepuls',weight:'Gewicht',steps:'Schritte'},days=S.cov&&S.cov.days||90;
  const ago=t=>{const m=Math.round((Date.now()-Date.parse(t))/6e4);return !num(m)?'':m<2?'gerade eben':m<60?`vor ${m} min`:m<1440?`vor ${Math.round(m/60)} h`:`vor ${Math.round(m/1440)} Tagen`};
  const NM={apple:'Apple Watch · Apple Health',garmin:'Garmin',whoop:'WHOOP',oura:'Oura',health_connect:'Health Connect',hevy:'Hevy',intervals:'intervals.icu'};
  t5Show(el,`${t5Head('Geräte',src.every(s=>s.status==='active')?'Verbunden':'Bitte prüfen',src.every(s=>s.status==='active')?'m5ok':'m5warn')}
   ${src.map(s=>`<div style="display:flex;gap:12px;align-items:center;margin:4px 0 8px"><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true" style="fill:none;stroke:var(--ink);stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round"><rect x="6" y="6" width="12" height="12" rx="3.5"/><path d="M9 6l.6-3h4.8l.6 3M9 18l.6 3h4.8l.6-3"/></svg><div><b style="font-weight:600">${esc(NM[s.provider]||s.provider)}</b><br><span class="small muted">${s.last_sync_at?'Letzte Übertragung '+esc(ago(s.last_sync_at)):''}${s.last_error?' · Fehler: '+esc(s.last_error):''}</span></div></div>`).join('')}
   ${Object.keys(nm).filter(k=>K[k]).map(k=>`<div class="m5bar" style="grid-template-columns:5.6em minmax(0,1fr) 4.4em" data-tip="${nm[k]}: Daten an ${K[k].days_present} von ${days} Tagen"><span>${nm[k]}</span><div class="t"><i style="width:${f(K[k].coverage_pct,0).replace(',','.')}%"></i></div><b>${K[k].days_present}/${days}</b></div>`).join('')}
   <p class="m5note">Tage mit Daten in den letzten ${days} Tagen. Weniger Schlaftage heißt meist: Uhr nachts nicht getragen.</p>${t5Foot('Tarin')}`)}
/* Jahresrückblick nach Minuten */
function t5Year(){const el=$('#x-year');if(!el)return;const Y=T.slice(0,4),start=`${Y}-01-01`,mins={},logs={};
  for(const a of t5Acts())if(a.day>=start&&a.day<=T)mins[a.day]=(mins[a.day]||0)+N(a.min);
  for(const l of st.logs||[])if(l&&l.date>=start&&l.date<=T)logs[l.date]=1;
  const dayset=new Set([...Object.keys(mins),...Object.keys(logs)]);if(!dayset.size){t5Show(el,'');return}el.hidden=false;
  const lvl=d=>{const m=mins[d]||0;return m>=90?4:m>=60?3:m>=30?2:(m>0||logs[d])?1:0},col=['var(--fig)','color-mix(in srgb,var(--acc) 30%,var(--fig))','color-mix(in srgb,var(--acc) 55%,var(--fig))','color-mix(in srgb,var(--acc) 80%,var(--fig))','var(--acc)'];
  const off=(new Date(start+'T12:00:00Z').getUTCDay()+6)%7,cs=11,g=2;let o='';const end=`${Y}-12-31`,nd=Math.round((Date.parse(end)-Date.parse(start))/864e5)+1;
  for(let i=0;i<nd;i++){const d=add(start,i),k=i+off,c=Math.floor(k/7),r=k%7;if(d>T)continue;const m=mins[d]||0;
    o+=`<rect x="${c*cs}" y="${r*cs}" width="${cs-g}" height="${cs-g}" rx="1.5" style="fill:${col[lvl(d)]}"${m||logs[d]?` data-tip="${esc(dl(d))}: ${m?m+' min (Uhr)':''}${logs[d]?(m?' · ':'')+'Training im Log':''}"`:''}/>`}
  ['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'].forEach((mn,i)=>{const d=`${Y}-${String(i+1).padStart(2,'0')}-01`,k=Math.round((Date.parse(d)-Date.parse(start))/864e5)+off;o+=`<text x="${Math.floor(k/7)*cs}" y="${7*cs+9}" style="fill:var(--mute);font-size:8px">${mn}</text>`});
  const tot=Object.values(mins).reduce((a,b)=>a+b,0),sorted=[...dayset].sort();let best=0,run=0,prev=null;for(const d of sorted){run=prev&&add(prev,1)===d?run+1:1;best=Math.max(best,run);prev=d}
  const wk={};for(const [d,m] of Object.entries(mins)){const w=t5Mon(d);wk[w]=(wk[w]||0)+m}const bw=Object.entries(wk).sort((a,b)=>b[1]-a[1])[0];
  const mo=Array.from({length:12},(_,i)=>Object.entries(mins).filter(([d])=>+d.slice(5,7)===i+1).reduce((a,[,m])=>a+m,0)),mm=Math.max(...mo,1);
  const sp={};for(const a of t5Acts())if(a.day>=start&&a.day<=T)sp[a.sport]=(sp[a.sport]||0)+N(a.min);const se=Object.entries(sp).sort((a,b)=>b[1]-a[1]),sm=se.length?se[0][1]:1;
  const firstA=t5Acts().map(a=>a.day).filter(d=>d>=start).sort()[0],thin=firstA&&firstA>add(start,14);
  el.innerHTML=`${t5Head('Jahresrückblick '+Y,`${dayset.size} Trainingstage`)}
   <div style="overflow-x:auto"><svg viewBox="0 0 ${Math.ceil((nd+off)/7)*cs} ${7*cs+12}" style="width:100%;min-width:560px;display:block" role="img" aria-label="Kalender ${Y}, eingefärbt nach Trainingsminuten">${o}</svg></div>
   <div class="m5leg"><span><b style="background:${col[1]};height:9px;width:9px"></b>unter 30 min</span><span><b style="background:${col[2]};height:9px;width:9px"></b>30–59</span><span><b style="background:${col[3]};height:9px;width:9px"></b>60–89</span><span><b style="background:${col[4]};height:9px;width:9px"></b>90+ min</span></div>
   <div class="xst"><div><div class="num">${f(tot/60,0)}</div><span class="small muted">Stunden mit Uhr</span></div><div><div class="num">${best}</div><span class="small muted">Tage längste Serie</span></div><div><div class="num">${bw?f(bw[1]/60,1):'–'}</div><span class="small muted">h stärkste Woche${bw?` (KW ${t5Kw(bw[0])})`:''}</span></div></div>
   <h3 style="font-size:14px;font-weight:500;margin:16px 0 4px">Stunden pro Monat</h3><div class="m5vb" style="grid-template-columns:repeat(12,minmax(0,1fr));height:90px">${mo.map((m,i)=>`<i class="${m?'':'lo'}" style="height:${(m/mm*100).toFixed(1)}%" data-tip="${['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'][i]}: ${f(m/60,1)} h"></i>`).join('')}</div>
   <div class="m5vl" style="grid-template-columns:repeat(12,minmax(0,1fr))">${'JFMAMJJASOND'.split('').map(c=>`<span>${c}</span>`).join('')}</div>
   ${se.length?`<h3 style="font-size:14px;font-weight:500;margin:16px 0 4px">Stunden nach Sportart</h3>${se.map(([s,m])=>`<div class="m5bar" style="grid-template-columns:7.5em minmax(0,1fr) 4.6em" data-tip="${esc(s)}: ${f(m/60,1)} h"><span>${esc(s)}</span><div class="t"><i style="width:${(m/sm*100).toFixed(1)}%;background:${t5SC(s)}"></i></div><b>${f(m/60,1)} h</b></div>`).join('')}`:''}
   ${thin?`<p class="m5note">Wenig Daten: Workouts der Uhr gibt es erst ab ${esc(dl(firstA))}. Davor zählen nur Tage aus deinem Trainingslog.</p>`:''}
   ${t5Foot(Object.keys(mins).length?T5_SRC.both:T5_SRC.log)}`}
/* Laufanalyse */
function t5RunAct(){return t5Acts().filter(a=>a.gps&&a.id&&/lauf|run/i.test(a.sport)&&N(a.min)>=10).sort((a,b)=>a.day<b.day?1:-1)[0]}
function t5Run(){const el=$('#t5-run');if(!el)return;const a=t5RunAct(),R=st.t5&&st.t5.run;if(!a||!R||R.id!==a.id||!R.t||R.t.length<20){t5Show(el,'');return}
  const n=R.t.length,dist=R.dist,hr=R.hr,sp=R.sp,alt=R.alt,km=N(dist[n-1])/1000;
  const ts=st.t5&&st.t5.ts&&st.t5.ts.heart_rate_basis,rest=num(ts&&ts.resting_hr_bpm)?ts.resting_hr_bpm:53,mx=num(ts&&ts.max_hr_bpm)?ts.max_hr_bpm:Math.max(...hr.filter(num)),hrr=mx-rest,cap=Math.round(rest+.7*hrr);
  const sm=sp.map((v,i)=>{const w=sp.slice(Math.max(0,i-5),i+6).filter(x=>num(x)&&x>.8);return w.length?avg(w):null}),pace=sm.map(v=>num(v)?1000/v/60:null);
  const mov=R.t[n-1]-R.t[0],avgP=mov/60/km;
  /* Splits je km */
  const spl=[];let k=1,i0=0;for(let i=1;i<n;i++){if(N(dist[i])>=k*1000||i===n-1){const dd=(N(dist[i])-N(dist[i0]))/1000;if(dd>.2){const tt=R.t[i]-R.t[i0],h=hr.slice(i0,i+1).filter(num);spl.push({k:i===n-1&&N(dist[i])<k*1000?f(km,1):String(k),p:tt/60/dd,h:h.length?avg(h):null,dd})}i0=i;k++}}
  const pmin=Math.min(...spl.map(s=>s.p)),pmax=Math.max(...spl.map(s=>s.p));
  /* Zonen nach Herzfrequenzreserve */
  const Z=[.5,.6,.7,.8,.9].map(p=>rest+p*hrr),zs=[0,0,0,0,0,0];for(let i=1;i<n;i++){const h=hr[i];if(!num(h))continue;const dt=R.t[i]-R.t[i-1];const z=h<Z[0]?0:h<Z[1]?1:h<Z[2]?2:h<Z[3]?3:h<Z[4]?4:5;zs[z]+=dt}
  const zt=zs.reduce((a,b)=>a+b,0)||1,zn=['unter Zone 1','Zone 1','Zone 2','Zone 3','Zone 4','Zone 5'];
  /* Drift: Tempo pro Herzschlag, erste gegen zweite Hälfte */
  const half=R.t[0]+mov/2,ef=(a,b)=>{const ix=[];for(let i=0;i<n;i++)if(R.t[i]>=a&&R.t[i]<b&&num(sm[i])&&num(hr[i]))ix.push(i);return ix.length?avg(ix.map(i=>sm[i]))/avg(ix.map(i=>hr[i])):null};
  const e1=ef(R.t[0]+300,half),e2=ef(half,R.t[n-1]+1),drift=num(e1)&&num(e2)?(e1-e2)/e1*100:null;
  const dtxt=!num(drift)?'':Math.abs(drift)<5?`Drift ${f(drift,1)} %: Puls und Tempo blieben gut zusammen. Unter 5 % gilt als stabil.`:`Drift ${f(drift,1)} %: In der zweiten Hälfte brauchtest du mehr Puls für dasselbe Tempo. Das passiert bei hoher Intensität, Wärme oder wenig Grundlagenausdauer.`;
  t5Show(el,`${t5Head('Laufanalyse · '+dl(a.day),'Nur zur Einordnung')}<div class="xbig"><span class="num">${f(km,2)}</span><em style="color:var(--mute);font-weight:500">km in ${t5Hm(mov/60)} · Ø ${t5Ms(avgP)} /km · Ø ${f(a.hr,0)} bpm</em></div>
   <svg class="m5svg" id="t5-run-sv" data-m5x role="img" aria-label="Herzfrequenz, Tempo und Höhe über die Strecke"></svg>
   <div class="m5leg"><span><b style="background:var(--c-hr)"></b>Herzfrequenz</span><span><b style="background:var(--c-run)"></b>Tempo (min/km, oben schneller)</span><span><b style="background:var(--fig2);height:8px"></b>Höhe</span><span><b style="background:var(--mute)"></b>gestrichelt: aerobe Grenze ${cap} bpm</span></div>
   <div class="m5two" style="margin-top:14px"><div><h3 style="font-size:14px;font-weight:500;margin:0 0 6px">Kilometer</h3>${spl.map(s=>`<div class="m5split" data-tip="km ${s.k}: ${t5Ms(s.p)} /km${num(s.h)?', Ø '+f(s.h,0)+' bpm':''}"><span>km ${esc(s.k)}</span><div class="t"><i style="width:${pmax>pmin?(30+70*(pmax-s.p)/(pmax-pmin)).toFixed(0):100}%"></i></div><b>${t5Ms(s.p)}</b><span class="small muted">${num(s.h)?f(s.h,0):''}</span></div>`).join('')}</div>
   <div><h3 style="font-size:14px;font-weight:500;margin:0 0 6px">Zeit in Zonen</h3>${zs.map((v,i)=>v>0?`<div class="m5bar" style="grid-template-columns:6.6em minmax(0,1fr) 3.4em" data-tip="${zn[i]}${i?` (${Math.round(Z[i-1])}–${i<5?Math.round(Z[i]):Math.round(mx)} bpm)`:''}: ${t5Hm(v/60)} min"><span>${zn[i]}</span><div class="t"><i style="width:${(v/zt*100).toFixed(1)}%;background:${i>=4?'var(--c-hr)':'var(--c-run)'}"></i></div><b>${f(v/zt*100,0)} %</b></div>`:'').join('')}
     <p class="m5note">Zonen nach Herzfrequenzreserve: Ruhepuls ${rest}, Maximalpuls ${Math.round(mx)} laut Tarin. Aerobe Grenze = Ende Zone 2.</p>
     ${dtxt?`<p class="m5note" style="font-size:13px;color:var(--ink)">${esc(dtxt)}</p>`:''}</div></div>
   ${R.lat&&R.lat.length?`<h3 style="font-size:14px;font-weight:500;margin:14px 0 4px">Strecke</h3><svg class="m5svg" id="t5-route" style="max-width:420px" role="img" aria-label="Laufstrecke ohne die ersten und letzten 500 Meter"></svg><p class="m5note">Start und Ziel sind je 500 m gekürzt, damit dein Zuhause nicht zu sehen ist. Ohne Kartenhintergrund.</p>`:''}
   <p class="m5note">Nur zur Einordnung, keine medizinische Aussage.</p>${t5Foot('Apple Watch über Tarin (Herzfrequenz, GPS)')}`);
  const sv=$('#t5-run-sv');t5Draw(sv,()=>{const W=sv.clientWidth;if(!W)return;const H=190,pl=30,pr=34,pt=10,pb=20;sv.setAttribute('viewBox',`0 0 ${W} ${H}`);sv.setAttribute('height',H);
    const X=d=>pl+N(d)/1000/km*(W-pl-pr),hv=hr.filter(num),hlo=Math.min(...hv,cap)-5,hhi=Math.max(...hv,cap)+5,Yh=v=>pt+(hhi-v)/(hhi-hlo)*(H-pt-pb);
    const pv=pace.filter(num).sort((a,b)=>a-b),plo=pv[Math.floor(pv.length*.03)]||3,phi=pv[Math.floor(pv.length*.97)]||8,Yp=v=>pt+(Math.min(Math.max(v,plo),phi)-plo)/((phi-plo)||1)*(H-pt-pb);
    const av=alt.filter(num),alo=Math.min(...av),ahi=Math.max(...av),Ya=v=>H-pb-(v-alo)/((ahi-alo)||1)*(H-pt-pb)*.35;let s='';
    if(av.length){const p=[];for(let i=0;i<n;i++)if(num(alt[i])&&num(dist[i]))p.push([X(dist[i]),Ya(alt[i])]);s+=`<path d="M${p[0][0].toFixed(1)} ${H-pb} ${p.map(q=>'L'+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' ')} L${p[p.length-1][0].toFixed(1)} ${H-pb}Z" style="fill:var(--fig);stroke:none"/>`}
    for(let k2=1;k2<km;k2++)s+=`<line x1="${X(k2*1000).toFixed(1)}" x2="${X(k2*1000).toFixed(1)}" y1="${pt}" y2="${H-pb}" style="stroke:var(--line)"/><text x="${X(k2*1000).toFixed(1)}" y="${H-5}" text-anchor="middle">${k2}</text>`;
    s+=`<text x="${pl-5}" y="${(Yh(hhi-5)+4).toFixed(1)}" text-anchor="end">${Math.round(hhi-5)}</text><text x="${pl-5}" y="${(Yh(hlo+5)+4).toFixed(1)}" text-anchor="end">${Math.round(hlo+5)}</text>`;
    s+=`<text x="${W-pr+4}" y="${(Yp(plo)+4).toFixed(1)}">${t5Ms(plo)}</text><text x="${W-pr+4}" y="${(Yp(phi)+4).toFixed(1)}">${t5Ms(phi)}</text>`;
    s+=`<line x1="${pl}" x2="${W-pr}" y1="${Yh(cap).toFixed(1)}" y2="${Yh(cap).toFixed(1)}" style="stroke:var(--mute);stroke-width:1.2;stroke-dasharray:4 4"/>`;
    const line=(arr,Yf,col)=>{let d='',pen=false;for(let i=0;i<n;i++){if(!num(arr[i])||!num(dist[i])){pen=false;continue}d+=(pen?'L':'M')+X(dist[i]).toFixed(1)+' '+Yf(arr[i]).toFixed(1);pen=true}return `<path d="${d}" style="fill:none;stroke:${col};stroke-width:var(--lw,2.5);stroke-linejoin:round"/>`};
    s+=line(pace,Yp,'var(--c-run)')+line(hr,Yh,'var(--c-hr)');
    const step=Math.max(1,Math.round(n/80));for(let i=0;i<n;i+=step){if(!num(dist[i]))continue;const tip=`km ${f(N(dist[i])/1000,2)}${num(hr[i])?'\nHF '+Math.round(hr[i])+' bpm':''}${num(pace[i])?'\n'+t5Ms(pace[i])+' /km':''}${num(alt[i])?'\n'+Math.round(alt[i])+' m Höhe':''}`;
      if(num(hr[i]))s+=`<circle cx="${X(dist[i]).toFixed(1)}" cy="${Yh(hr[i]).toFixed(1)}" r="0" style="fill:var(--c-hr)" data-tip="${esc(tip)}"/>`;if(num(pace[i]))s+=`<circle cx="${X(dist[i]).toFixed(1)}" cy="${Yp(pace[i]).toFixed(1)}" r="0" style="fill:var(--c-run)" data-tip="${esc(tip)}"/>`}
    sv.innerHTML=s});
  const rs=$('#t5-route');if(rs)t5Draw(rs,()=>{const W=rs.clientWidth;if(!W)return;const ix=[];for(let i=0;i<R.lat.length;i++)if(num(R.lat[i])&&num(R.lon[i])&&num(R.dist[i])&&R.dist[i]>=500&&R.dist[i]<=N(dist[n-1])-500)ix.push(i);if(ix.length<5){rs.innerHTML='';return}
    const la=ix.map(i=>R.lat[i]),lo=ix.map(i=>R.lon[i]),c=Math.cos(avg(la)*Math.PI/180),x0=Math.min(...lo),x1=Math.max(...lo),y0=Math.min(...la),y1=Math.max(...la),sx=(x1-x0)*c||1e-6,sy=(y1-y0)||1e-6;
    const H=Math.max(120,Math.min(320,W*sy/sx)),k2=Math.min((W-16)/sx,(H-16)/sy),ox=(W-sx*k2)/2,oy=(H-sy*k2)/2;rs.setAttribute('viewBox',`0 0 ${W} ${H.toFixed(0)}`);rs.setAttribute('height',H.toFixed(0));
    rs.innerHTML=`<path class="m5line" d="${ix.map((i,j)=>(j?'L':'M')+(ox+(R.lon[i]-x0)*c*k2).toFixed(1)+' '+(oy+(y1-R.lat[i])*k2).toFixed(1)).join('')}" style="fill:none;stroke:var(--c-run);stroke-width:var(--lw,2.5);stroke-linejoin:round;stroke-linecap:round"/>`})}
async function t5RunLoad(){const a=t5RunAct();if(!a||typeof mcp==='undefined'||!mcp)return;let c=null;try{c=JSON.parse(localStorage.getItem('fit-run')||'null')}catch(e){}
  if(c&&c.id===a.id){st.t5.run=c;return}
  const ch=['heart_rate_bpm','distance_m','gps_speed_mps','enhanced_altitude_m','position_lat_deg','position_long_deg'];
  const res=await Promise.all(ch.map(k=>mcp.callTool(TARIN,'get_activity_stream',{source:a.src||'apple',external_id:a.id,channel:k},{cache:false}).then(tPayload).catch(()=>null)));
  const base=res.find(r=>r&&Array.isArray(r.t_s));if(!base)return;const g=i=>res[i]&&Array.isArray(res[i].values)&&res[i].values.length===base.t_s.length?res[i].values.map(v=>num(v)?v:null):[];
  const R={id:a.id,t:base.t_s,hr:g(0),dist:g(1),sp:g(2),alt:g(3),lat:g(4),lon:g(5)};if(!R.dist.length)return;
  /* Distanz vorwärts auffüllen */let last=0;R.dist=R.dist.map(v=>num(v)?(last=v):last);st.t5.run=R;try{localStorage.setItem('fit-run',JSON.stringify(R))}catch(e){}}
/* Laden aus Tarin */
let t5P=null;
async function t5Fetch(){if(typeof mcp==='undefined'||!mcp)return;st.t5=st.t5||{};const call=(t,a)=>mcp.callTool(TARIN,t,a||{},{cache:false}).then(tPayload).catch(()=>null);
  const [rd,ts,sl,src,cov]=await Promise.all([call('get_readiness'),call('get_training_state'),call('get_sleep',{days:14}),call('get_sources'),call('get_data_coverage',{days:90})]);
  if(rd)st.t5.rd=rd;if(ts)st.t5.ts=ts;if(sl&&Array.isArray(sl.sleep))st.t5.sl=sl.sleep;if(src)st.t5.src=src;if(cov)st.t5.cov=cov;
  try{const{run,...keep}=st.t5;localStorage.setItem('fit-t5',JSON.stringify({...keep,at:Date.now()}))}catch(e){}
  t5All();try{await t5RunLoad()}catch(e){}t5All()}
function t5Load2(){if(!t5P)t5P=t5Fetch().finally(()=>{t5P=null});return t5P}
try{const c=JSON.parse(localStorage.getItem('fit-t5')||'null');if(c&&typeof c==='object')st.t5=c;const r=JSON.parse(localStorage.getItem('fit-run')||'null');if(r&&r.id){st.t5=st.t5||{};st.t5.run=r}}catch(e){}
function t5All(){try{t5Heads()}catch(e){}for(const fn of [t5Prot,t5Ready,t5Vol,t5Cal,t5Stages,t5Hrv,t5Dev,t5Two,t5Load,t5Split,t5Run])try{fn()}catch(e){console.error(e)}
  if(t5Acts().length)try{t5Year()}catch(e){console.error(e)}}

/* ===== Bewegung, Hover, Tooltips, Fadenkreuz (Dez 2026) – braucht route() ===== */
const M5_RM=matchMedia('(prefers-reduced-motion: reduce)'),M5_FINE=matchMedia('(hover:hover) and (pointer:fine)');
const M5_CARDS='.xcard,.today,.th,.sheet,.card,.stats';
let m5Tip=null,m5Card=null,m5Sv=null;
function m5TipEl(){if(!m5Tip){m5Tip=document.createElement('div');m5Tip.className='m5tip';m5Tip.setAttribute('aria-hidden','true');document.body.appendChild(m5Tip)}return m5Tip}
function m5Show(txt,x,y){const t=m5TipEl();t.textContent=txt;t.style.display='block';const r=t.getBoundingClientRect();let L=x+14,Tp=y-r.height-12;if(L+r.width>innerWidth-8)L=x-r.width-14;if(L<8)L=8;if(Tp<8)Tp=y+18;t.style.left=L+'px';t.style.top=Tp+'px'}
function m5Hide(){if(m5Tip)m5Tip.style.display='none'}
/* title-Attribute und SVG-<title> werden zu eigenen Tooltips (kein Browser-Tooltip doppelt) */
function m5Titles(root){root.querySelectorAll('[title]').forEach(e=>{if(e.closest('.m5tip'))return;const t=e.getAttribute('title');if(t){e.dataset.tip=t;if(!e.getAttribute('aria-label')&&!e.textContent.trim())e.setAttribute('aria-label',t)}e.removeAttribute('title')});
  root.querySelectorAll('svg title').forEach(t=>{const p=t.parentNode;if(p&&p.tagName.toLowerCase()!=='svg'){p.dataset.tip=t.textContent;t.remove()}})}
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1)m5Titles(n.parentNode||n)}).observe(document.body,{childList:true,subtree:true});
m5Titles(document.body);
function m5Cross(sv,e){const pts=[...sv.querySelectorAll('circle[data-tip]')];if(!pts.length)return false;const r=sv.getBoundingClientRect(),vb=sv.viewBox&&sv.viewBox.baseVal,k=vb&&vb.width?vb.width/r.width:1,x=(e.clientX-r.left)*k;
  let best=null,bd=1e9;for(const c of pts){const d=Math.abs(N(c.getAttribute('cx'))-x);if(d<bd){bd=d;best=c}}if(!best)return false;const cx=N(best.getAttribute('cx'));
  const same=pts.filter(c=>Math.abs(N(c.getAttribute('cx'))-cx)<.6);
  sv.querySelectorAll('circle.m5on').forEach(c=>c.classList.remove('m5on'));same.forEach(c=>c.classList.add('m5on'));
  let ln=sv.querySelector('line.m5ch');if(!ln){ln=document.createElementNS('http://www.w3.org/2000/svg','line');ln.setAttribute('class','m5ch');sv.appendChild(ln)}
  const h=vb&&vb.height?vb.height:r.height;ln.setAttribute('x1',cx);ln.setAttribute('x2',cx);ln.setAttribute('y1',0);ln.setAttribute('y2',h);ln.style.display='';
  m5Show([...new Set(same.map(c=>c.dataset.tip))].join('\n'),e.clientX,e.clientY);m5Sv=sv;return true}
function m5Uncross(){if(!m5Sv)return;const l=m5Sv.querySelector('line.m5ch');if(l)l.style.display='none';m5Sv.querySelectorAll('circle.m5on').forEach(c=>c.classList.remove('m5on'));m5Sv=null}
function m5Point(e){const t=e.target;if(!t||!t.closest)return;const sv=t.closest('svg[data-m5x]');
  if(sv){if(m5Sv&&m5Sv!==sv)m5Uncross();if(m5Cross(sv,e))return}else m5Uncross();
  const el=t.closest('[data-tip]');if(el&&!el.closest('.tabs')||el&&M5_FINE.matches)m5Show(el.dataset.tip,e.clientX,e.clientY);else m5Hide()}
document.addEventListener('pointermove',e=>{m5Point(e);
  if(!M5_FINE.matches||M5_RM.matches||e.pointerType!=='mouse')return;const c=e.target.closest&&e.target.closest(M5_CARDS);
  if(c!==m5Card){if(m5Card){m5Card.style.transform='';m5Card.classList.remove('m5hov')}m5Card=c}
  if(!c||c.closest('.s27'))return;const r=c.getBoundingClientRect(),px=(e.clientX-r.left)/r.width,py=(e.clientY-r.top)/r.height;
  c.style.transform=`perspective(1000px) translateY(-4px) rotateX(${((.5-py)*3).toFixed(2)}deg) rotateY(${((px-.5)*3).toFixed(2)}deg)`;
  c.style.setProperty('--mx',(px*100).toFixed(1)+'%');c.style.setProperty('--my',(py*100).toFixed(1)+'%');c.classList.add('m5hov')},{passive:true});
document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')m5Point(e)},{passive:true});
document.addEventListener('pointerleave',()=>{m5Hide();m5Uncross()});
addEventListener('scroll',()=>{m5Hide()},{passive:true});
/* Einblenden beim Seitenwechsel: Karten nacheinander, Zahlen zählen hoch, Ringe laufen, Linien zeichnen, Balken wachsen */
const m5Fmt=(v,dec)=>v.toLocaleString('de-DE',{minimumFractionDigits:dec,maximumFractionDigits:dec});
const M5_CT=new WeakMap();   /* laufende Zähl-Animationen je Textknoten */
function m5Count(el){const tn=[...el.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(!tn)return;
  const pr=M5_CT.get(tn);if(pr){cancelAnimationFrame(pr.raf);if(tn.textContent===pr.last)tn.textContent=pr.orig;M5_CT.delete(tn)}   /* zweiter Start: erst den echten Wert zurückholen */
  const m=tn.textContent.match(/^(\s*)([−-]?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?(.*)$/s);if(!m)return;
  const dec=m[4]?m[4].length:0,v=Number(m[3].replace(/\./g,'')+(dec?'.'+m[4]:'')),orig=tn.textContent;if(!(v>0))return;const t0=performance.now(),D=700;
  const rec={orig,last:orig,raf:0};M5_CT.set(tn,rec);
  const step=now=>{const k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,3);if(k<1){rec.last=m[1]+m[2]+m5Fmt(v*e,dec)+m[5];tn.textContent=rec.last;rec.raf=requestAnimationFrame(step)}else{tn.textContent=orig;M5_CT.delete(tn)}};rec.raf=requestAnimationFrame(step)}
function m5Grow(root){if(M5_RM.matches||!root)return;const ease='cubic-bezier(.2,.7,.2,1)';
  root.querySelectorAll('.big,.num,.m5n,.ring b,.ring strong').forEach(m5Count);
  root.querySelectorAll('circle.rp,circle.m5ring').forEach(c=>{const d=c.getAttribute('stroke-dasharray');if(!d)return;const [a,b]=d.split(/[ ,]+/).map(Number);if(!(b>0))return;c.animate([{strokeDasharray:`0 ${b}`},{strokeDasharray:`${a} ${b}`}],{duration:900,easing:ease})});
  root.querySelectorAll('svg[data-m5x] path,path.m5line').forEach(p=>{const cs=getComputedStyle(p);if(cs.fill!=='none'||!p.getTotalLength)return;let L=0;try{L=p.getTotalLength()}catch(e){}if(!(L>0))return;
    p.animate([{strokeDasharray:`${L} ${L}`,strokeDashoffset:L},{strokeDasharray:`${L} ${L}`,strokeDashoffset:0}],{duration:900,easing:ease})});
  root.querySelectorAll('.xsl i,.m5vb i,.m5col,rect.m5r').forEach((b,i)=>{b.style.transformOrigin='bottom';b.style.transformBox='fill-box';b.animate([{transform:'scaleY(0)'},{transform:'scaleY(1)'}],{duration:600,delay:Math.min(i,20)*18,easing:ease})});
  root.querySelectorAll('.bar .t i,.xrow .t i,.wt i,.m5bar .t i,.m5split .t i').forEach((b,i)=>{b.style.transformOrigin='left';b.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:650,delay:Math.min(i,20)*18,easing:ease})});
  root.querySelectorAll('path.m5arc').forEach((p,i)=>p.animate([{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:500,delay:i*60,easing:ease}))}
function m5Enter(){if(M5_RM.matches)return;const v=[...document.querySelectorAll('[data-view]')].find(x=>!x.hidden);if(!v)return;
  const cs=[...v.querySelectorAll(M5_CARDS)].filter(c=>!c.parentElement.closest(M5_CARDS)&&c.offsetParent!==null);
  cs.forEach((c,i)=>c.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:450,delay:Math.min(i,14)*50,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'}));
  const hd=v.querySelector('.m5hd');if(hd)hd.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:400,easing:'ease-out'});
  m5Grow(v)}
function m5Init(ini){const tb=document.querySelector('.tabs');if(tb){if(ini)tb.dataset.ini=ini;tb.querySelectorAll('a').forEach(a=>{const t=a.textContent.trim();if(t)a.dataset.tip=t})}
  const _r=route;route=function(){_r.apply(this,arguments);requestAnimationFrame(()=>requestAnimationFrame(m5Enter))};
  setTimeout(m5Enter,350)}

const _t5E=renderEssen;renderEssen=function(){_t5E();try{t5All()}catch(e){}};
const _t5T=renderTraining;renderTraining=function(){_t5T();try{t5All()}catch(e){}};
const _t5K=renderKoerper;renderKoerper=function(){_t5K();try{t5All()}catch(e){}};
/* ===== Ergebnisse aus dem Interview (22.12.2026): Wasser, Checkliste, Termine, Wochenziele, Kraftübersicht, Plan B, Ziele-Seite =====
   Gemeinsam für Fitness Tracker (FT) und Formsache; FT-Teile laufen nur, wenn ihre Elemente da sind. Braucht t5-Helfer und x27-Tagesziele. */
const X6_FT=!!document.querySelector('[data-view="workouts"]');
/* ---------- Wasser ---------- */
st.water=st.water&&typeof st.water==='object'?st.water:{};
try{const c=JSON.parse(localStorage.getItem('fit-water')||'null');if(c&&typeof c==='object')for(const [d,v] of Object.entries(c))if(!(d in st.water))st.water[d]=v}catch(e){}
let w6T=null;
function w6Get(d){return N(st.water[d])}
function w6Save(){for(const k of Object.keys(st.water))if(k<add(T,-400))delete st.water[k];try{localStorage.setItem('fit-water',JSON.stringify(st.water))}catch(e){}
  if(X6_FT){clearTimeout(w6T);w6T=setTimeout(()=>{try{if(db)db.doc('app/water').set({days:st.water})}catch(e){}},500)}else if(typeof persist==='function')persist()}
function w6Add(ml){st.water[T]=Math.max(0,w6Get(T)+ml);w6Save();w6Card();try{xGoals()}catch(e){}}
function w6Target(){const g=xgGet(),it=g.items.find(x=>x.type==='water');return it?N(it.target)||2500:2500}
function w6Card(){const el=$('#w6-water');if(!el)return;const tg=w6Target(),v=w6Get(T),ds=[];for(let i=6;i>=0;i--)ds.push(add(T,-i));const mx=Math.max(tg,...ds.map(w6Get),1);
  el.hidden=false;el.innerHTML=`${t5Head('Wasser',`Ziel ${f(tg/1000,1)} l`)}<div class="xbig"><span class="num">${f(v/1000,2)}</span><em style="color:var(--mute);font-weight:500">von ${f(tg/1000,1)} l · ${f(Math.min(100,v/tg*100),0)} %</em></div>
   <div class="m5bar" style="grid-template-columns:minmax(0,1fr)"><div class="t" style="height:14px;border-radius:7px"><i style="width:${Math.min(100,v/tg*100).toFixed(1)}%;background:var(--c-run)"></i></div></div>
   <div class="row" style="margin-top:12px;gap:8px"><button type="button" data-w6="250">+250 ml</button><button type="button" data-w6="500">+500 ml</button><button type="button" class="ghost" data-w6="-250" aria-label="250 ml abziehen">−250 ml</button></div>
   <div class="m5vb" style="grid-template-columns:repeat(7,minmax(0,1fr));height:70px"><span class="m5goal" style="bottom:${(tg/mx*100).toFixed(1)}%"></span>${ds.map(d=>`<i class="${w6Get(d)>=tg?'':'lo'}" style="height:${(w6Get(d)/mx*100).toFixed(1)}%;background:${w6Get(d)>=tg?'var(--c-run)':''}" data-tip="${esc(dl(d))}: ${f(w6Get(d)/1000,2)} l"></i>`).join('')}</div>
   <div class="m5vl" style="grid-template-columns:repeat(7,minmax(0,1fr))">${ds.map(d=>`<span>${new Date(d+'T12:00:00Z').toLocaleDateString('de-DE',{weekday:'short',timeZone:'UTC'})}</span>`).join('')}</div>${t5Foot('Von dir eingetragen')}`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-w6]');if(b)w6Add(Number(b.dataset.w6))});
/* ---------- Tagesziele: neue Arten Wasser und Schlaf, neue Standardliste ---------- */
XG_TYPES.water='Wasser (2,5 l)';if(X6_FT)XG_TYPES.sleep='Schlaf (7,5 h)';
const X6_DEF=()=>({items:[{id:'train',type:'train',label:'Training'},{id:'protein',type:'protein',label:'Eiweißziel'},{id:'steps',type:'steps',label:'Schritte',target:8000},{id:'water',type:'water',label:'2,5 l Wasser',target:2500},...(X6_FT?[{id:'kreatin',type:'custom',label:'Kreatin'},{id:'sleep',type:'sleep',label:'7,5 h Schlaf',target:7.5}]:[])],checks:{}});
{const _xg=xgGet;xgGet=function(){const g=XA.goals();if(!g||!Array.isArray(g.items))return X6_DEF();
  if(X6_FT&&g.items.length===4&&g.items[3]&&g.items[3].label==='Licht aus um 23 Uhr'&&!g.items.some(x=>x.type==='water'))return{items:X6_DEF().items,checks:obj(g.checks)||{}};return _xg()}}
{const _xs=xgStatus;xgStatus=function(it,d,g){const man=!!(g.checks[d]&&g.checks[d][it.id]);
  if(it.type==='water'){const v=w6Get(d),tg=N(it.target)||2500,ok=v>=tg;return{auto:ok,done:ok||man,detail:`${f(v/1000,2)} / ${f(tg/1000,1)} l`}}
  if(it.type==='sleep'){const r=t5Rows().find(x=>x.date===d),m=r&&num(r.sleepDurationMin)?r.sleepDurationMin:null,tg=N(it.target)||7.5,ok=num(m)&&m>=tg*60;return{auto:ok,done:ok||man,detail:num(m)?`${t5Hm(m)} / ${f(tg,1)} h`:`Ziel ${f(tg,1)} h`}}
  return _xs(it,d,g)}}
/* ---------- Termine (aus dem Interview; TSV-Spielplan fussball.de, vorläufig, Stand 22.12.2026) ---------- */
const E6=[['2027-01-24','1. Gala','Auftritt'],['2027-01-30','2. Gala','Auftritt'],['2027-02-05','Weiberfasching','Auftritt'],['2027-02-06','3. Gala','Auftritt'],['2027-02-13','Kreisfasching','Auftritt'],
 ['2027-02-28','SV RW 50 Wundersleben – TSV','Spiel','14:00'],['2027-03-14','TSV – FSV Udestedt 1991','Spiel','14:00'],['2027-03-21','TSV – SV 48 Ostramondra','Spiel','14:00'],['2027-04-11','SV GW Straußfurt – TSV','Spiel','15:00'],['2027-04-18','TSV – SG FSV 06 Kölleda III','Spiel','15:00'],
 ['2027-05-02','SG FSV Sömmerda III – TSV','Spiel','14:00'],['2027-05-22','SV Vogelsberg II – TSV','Spiel','15:00'],['2027-05-30','TSV – SV Witterda II','Spiel','15:00'],['2027-06-05','SV 48 Ostramondra – TSV','Spiel','15:00'],['2027-06-12','TSV – SV RW 50 Wundersleben','Spiel','14:00']].map(([d,n,k,t])=>({d,n,k,t}));
const E6_BALLETT_END='2027-02-13';
const e6Src=()=>X6_FT?E6:(Array.isArray(st.events)?st.events:[]).filter(e=>e&&/^\d{4}-\d\d-\d\d$/.test(String(e.d))).map(e=>({d:e.d,n:String(e.n||'Termin'),k:'Termin'})).sort((a,b)=>a.d<b.d?-1:1);
const E6_SRC=()=>X6_FT?'Deine Angaben · Spielplan fussball.de, vorläufig (Stand 22.12.2026)':'Von dir eingetragen';
const e6Days=d=>Math.round((Date.parse(d)-Date.parse(T))/864e5);
const e6Wd=d=>new Date(d+'T12:00:00Z').toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit',timeZone:'UTC'});
function e6Planned(d){const out=e6Src().filter(e=>e.d===d).map(e=>({n:e.k==='Spiel'?'Spiel':e.k==='Auftritt'?'Auftritt':String(e.n).slice(0,10),tip:`${e.k}: ${e.n}${e.t?' '+e.t:''}`}));const wd=new Date(d+'T12:00:00Z').getUTCDay();
  if(X6_FT&&d<=E6_BALLETT_END&&(wd===3||wd===0)&&!out.some(x=>x.n==='Auftritt'))out.push({n:'Ballett',tip:'Männerballett (fest Mi und So)'});return out}
function e6Next(){const el=$('#e6-next');if(!el)return;const up=e6Src().filter(e=>e.d>=T);if(!up.length){t5Show(el,'');return}const n=up[0],dd=e6Days(n.d);
  t5Show(el,`${t5Head('Nächster Termin',n.k)}<div class="xbig"><span class="num">${dd}</span><em style="color:var(--mute);font-weight:500">${dd===1?'Tag':'Tage'} bis ${esc(n.n)} · ${esc(e6Wd(n.d))}${n.t?' '+esc(n.t):''}</em></div>
   <div class="m5list">${up.slice(1,5).map(e=>`<div class="m5row" style="grid-template-columns:5.4em minmax(0,1fr) auto" data-tip="${esc(e.k)}: ${esc(e.n)}"><span class="dt">${esc(e6Wd(e.d))}</span><span>${esc(e.n)}</span><span class="small muted">in ${e6Days(e.d)} T.</span></div>`).join('')}</div>
   ${t5Foot(E6_SRC())}`)}
function e6List(){const el=$('#e6-list');if(!el)return;const up=e6Src().filter(e=>e.d>=T);if(!up.length){t5Show(el,'');return}
  t5Show(el,`${t5Head('Termine 2027',`${up.length} offen`)}<div class="m5list">${up.map(e=>`<div class="m5row" style="grid-template-columns:5.4em minmax(0,1fr) auto"><span class="dt">${esc(e6Wd(e.d))}</span><span><span class="m5dot" style="background:${e.k==='Spiel'?'var(--c-soc)':'var(--c-dance)'}"></span>${esc(e.n)}${e.t?` <small>${esc(e.t)}</small>`:''}</span><span class="small muted">${e6Days(e.d)} T.</span></div>`).join('')}</div>${t5Foot('Deine Angaben · Spielplan fussball.de, vorläufig (Stand 22.12.2026)')}`)}
/* ---------- Wochenziele ---------- */
const E6_WEEK={gym:4,run:1};
function e6Week(){const el=$('#e6-week');if(!el)return;const m=t5Mon(T),end=add(m,6),inW=d=>d>=m&&d<=end;
  const gymDays=new Set([...(st.logs||[]).filter(l=>l&&inW(l.date)).map(l=>l.date),...t5Acts().filter(a=>inW(a.day)&&/kraft/i.test(a.sport)).map(a=>a.day)]);
  const runs=t5Acts().filter(a=>inW(a.day)&&/lauf/i.test(a.sport)).length,dance=new Set(t5Acts().filter(a=>inW(a.day)&&/tanz/i.test(a.sport)).map(a=>a.day)).size;
  const ballett=X6_FT?[3,0].map(w=>add(m,w===0?6:2)).filter(d=>d<=E6_BALLETT_END).length:0,games=e6Src().filter(e=>e.k==='Spiel'&&inW(e.d)).length,gymT=X6_FT?E6_WEEK.gym:(N(st.set&&st.set.gymWeek)||4);
  const rows=[['Gym',gymDays.size,gymT,'var(--c-str)'],...(X6_FT?[['Laufen',runs,E6_WEEK.run,'var(--c-run)']]:[]),...(ballett?[['Männerballett',dance,ballett,'var(--c-dance)']]:[]),...(games?[['Fußballspiel',0,games,'var(--c-soc)']]:[])];
  const done=rows.reduce((a,r)=>a+Math.min(r[1],r[2]),0),all=rows.reduce((a,r)=>a+r[2],0);
  t5Show(el,`${t5Head('Diese Woche',`KW ${t5Kw(T)}`)}<div class="xbig"><span class="num">${done}</span><em style="color:var(--mute);font-weight:500">von ${all} Einheiten</em></div>
   ${rows.map(([n,v,g,c])=>`<div class="m5bar" style="grid-template-columns:7.6em minmax(0,1fr) 3.2em" data-tip="${n}: ${v} von ${g}"><span>${n}</span><div class="t"><i style="width:${Math.min(100,v/g*100).toFixed(0)}%;background:${c}"></i></div><b>${v}/${g}</b></div>`).join('')}
   ${t5Foot(t5Acts().length?T5_SRC.both:T5_SRC.log)}`)}
/* ---------- Kraftübersicht aller Übungen ---------- */
function k6All(){const el=$('#k6-all');if(!el)return;const m={};
  for(const l of st.logs||[]){if(!l||!l.date)continue;for(const e of l.ex||[]){const k=String(e.name||'').trim();if(!k)continue;let best=0;const stf=typeof isSt==='function'&&isSt(e);
    for(const s of e.sets||[]){const v=N(s.kg),r=N(s.reps);if(v>0&&r>=1&&r<=20)best=Math.max(best,v*(1+r/30))}if(best>0){const a=m[k]||(m[k]={st:stf,p:{}});a.p[l.date]=Math.max(a.p[l.date]||0,best)}}}
  const L=Object.entries(m).map(([n,a])=>{const pts=Object.keys(a.p).sort().map(d=>({d,v:a.p[d]}));const last=pts[pts.length-1],ref=pts.filter(x=>x.d<=add(T,-56)).pop()||pts[0];return{n,st:a.st,pts,last,ref,ch:ref&&last&&ref!==last?(last.v-ref.v)/ref.v*100:null}}).filter(x=>x.pts.length>=2);
  if(!L.length){t5Show(el,'');return}L.sort((a,b)=>N(b.ch)-N(a.ch));const up=L.filter(x=>N(x.ch)>0).length;
  const spark=x=>{const p=x.pts.slice(-12),lo=Math.min(...p.map(q=>q.v)),hi=Math.max(...p.map(q=>q.v)),W=90,H=24;return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true" style="display:block"><path class="m5line" d="${p.map((q,i)=>(i?'L':'M')+(i/(p.length-1||1)*(W-4)+2).toFixed(1)+' '+(H-2-(q.v-lo)/((hi-lo)||1)*(H-4)).toFixed(1)).join('')}" style="fill:none;stroke:${N(x.ch)>0?'var(--acc)':'var(--mute)'};stroke-width:2;stroke-linejoin:round"/></svg>`};
  t5Show(el,`${t5Head('Kraft aller Übungen','8 Wochen')}<div class="xbig"><span class="num">${up}</span><em style="color:var(--mute);font-weight:500">von ${L.length} Übungen stärker als vor 8 Wochen</em></div>
   <div class="m5list">${L.map(x=>`<div class="m5row k6r" style="grid-template-columns:minmax(0,1fr) 92px 4.2em" data-tip="${esc(x.n)}: ${x.st?'Stufe':'geschätztes 1RM'} ${f(x.ref.v,1)} → ${f(x.last.v,1)}${x.st?'':' kg'} (${esc(dl(x.ref.d))} bis ${esc(dl(x.last.d))})"${x.st?'':` data-k6="${esc(x.n)}" role="button" tabindex="0"`}><span>${esc(x.n)}${x.st?' <small>Stufe</small>':''}</span>${spark(x)}<b class="${N(x.ch)>0?'m5ok':N(x.ch)<0?'m5warn':''}" style="text-align:right">${num(x.ch)?(x.ch>=0?'+':'−')+f(Math.abs(x.ch),0)+' %':'–'}</b></div>`).join('')}</div>
   <p class="m5note">Je Übung der beste Satz eines Trainings als geschätztes Maximalgewicht (Gewicht × (1 + Wdh/30)), bei Geräten mit Stufen nach der Stufe. Verglichen mit dem Stand vor 8 Wochen.</p>${t5Foot(T5_SRC.log)}`)}
document.addEventListener('click',e=>{const r=e.target.closest&&e.target.closest('[data-k6]');if(!r)return;xLiftSel=r.dataset.k6;try{localStorage.setItem('fit-lift',xLiftSel)}catch(x){}xLift();const lt=$('#x-lift');if(lt)lt.scrollIntoView({behavior:'smooth',block:'start'})});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.dataset&&e.target.dataset.k6){e.preventDefault();e.target.click()}});
/* ---------- Plan B: Richtwerte pro Portion ---------- */
const P6=[['Meal Prep (pro Portion)',[['Hähnchen, Reis, Brokkoli','150 g Hähnchenbrust, 75 g Reis roh, 200 g Brokkoli, 1 TL Öl',595,47,66,13],['Chili con Carne mit Reis','150 g Rinderhack 5 %, Bohnen, Mais, Tomaten, 60 g Reis roh',615,44,80,10],['Putengeschnetzeltes mit Nudeln','150 g Pute, 80 g Nudeln roh, 100 ml Kochsahne 7 %',600,49,64,13]]],
 ['10 Minuten',[['Thunfisch-Wrap','2 Wraps, 1 Dose Thunfisch im eigenen Saft, 50 g Frischkäse light, Salat',580,47,64,13],['Rührei mit Toast und Hüttenkäse','3 Eier, 2 Scheiben Vollkorntoast, 100 g Hüttenkäse',490,38,31,22],['Skyr-Schüssel','300 g Skyr, 40 g Haferflocken, 100 g Beeren',380,39,44,4]]],
 ['Supermarkt, fertig',[['Magerquark mit Banane','500 g Magerquark, 1 Banane',440,61,47,1],['Hähnchenaufschnitt mit Brötchen','100 g Hähnchenbrust-Aufschnitt, 2 Vollkornbrötchen',430,32,61,5],['Hähnchen-Salat aus dem Kühlregal','eine Schale mit Hähnchen, Dressing extra',350,25,15,20]]],
 ['Fast Food',[['Döner im Brot, wenig Soße','Hähnchen- oder Kalbfleisch, viel Salat',700,40,70,28],['Sandwich 15 cm Hähnchen','ohne Soße, viel Gemüse',330,25,40,6],['Hähnchenburger und Salat','statt Pommes einen Salat dazu',480,26,45,20]]]];
function p6Card(){const el=$('#p6-planb');if(!el)return;el.hidden=false;
  el.innerHTML=`${t5Head('Plan B',`${P6.reduce((a,x)=>a+x[1].length,0)} Ideen`)}${P6.map(([cat,items],ci)=>`<h3 style="font-size:14px;font-weight:500;margin:14px 0 4px">${esc(cat)}</h3><div class="m5list">${items.map(([n,z,k,p,c,fa],ii)=>`<div class="m5row" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(n)}<br><small>${esc(z)}</small><br><small><b style="font-weight:600;color:var(--ink)">${f(k,0)} kcal</b> · ${p} g Eiweiß · ${c} g KH · ${fa} g Fett</small></span><button type="button" class="ghost mini" data-p6="${ci}.${ii}">Eintragen</button></div>`).join('')}</div>`).join('')}
   <p class="m5note">Richtwerte pro Portion, je nach Produkt und Anbieter anders. Beim Eintragen kannst du die Werte noch anpassen.</p>${t5Foot('Richtwerte aus üblichen Nährwerten')}`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-p6]');if(!b)return;const [ci,ii]=b.dataset.p6.split('.').map(Number),it=P6[ci]&&P6[ci][1][ii];if(!it)return;
  const go=()=>{const mb=document.querySelector('[data-act="mode"][data-m="schnell"]');if(mb)mb.click();const fm=$('#quick');if(!fm)return;fm.elements.n.value=it[0];fm.elements.kcal.value=it[2];fm.elements.p.value=it[3];fm.elements.c.value=it[4];fm.elements.f.value=it[5];
    fm.scrollIntoView({behavior:'smooth',block:'center'});const sb=fm.querySelector('[type=submit]');if(sb)setTimeout(()=>sb.focus({preventScroll:true}),400)};
  if(location.hash==='#rezepte'){location.hash='#essen';setTimeout(go,250)}else go()});
/* ---------- Ziele-Seite (nur Fitness Tracker) ---------- */
function g6Range(){return X6_FT?[12,15]:(N(st.set&&st.set.bfGoal)>0?[N(st.set.bfGoal),N(st.set.bfGoal)]:null)}
function g6Bf(){const el=$('#g6-bf');if(!el)return;const b=st.body,bf=b&&b.bodyFat||[],w=b&&b.weight||[],RG=g6Range();if(!bf.length||!RG){t5Show(el,'');return}
  const s=bf.slice().sort((x,y)=>x.date<y.date?-1:1),last=s[s.length-1],cur=last.value*100,from=s.filter(x=>x.date>=add(T,-120)),start=(from[0]||s[0]).value*100;
  const lw=w.slice().sort((x,y)=>x.date<y.date?-1:1).pop(),lean=lw?lw.value*(1-last.value):null;const lo=RG[0],hi=RG[1],pos=v=>Math.max(0,Math.min(100,(start-v)/((start-lo)||1)*100));
  t5Show(el,`${t5Head('Körperfett-Ziel',X6_FT?'12–15 % bis Ende 2027':`Ziel ${f(hi,0)} %`)}<div class="xbig"><span class="num">${f(cur,1)}</span><em style="color:var(--mute);font-weight:500">% am ${esc(dl(last.date))} · noch ${f(Math.max(0,cur-hi),1)} Punkte bis ${f(hi,0)} %</em></div>
   <div style="position:relative;height:14px;background:var(--fig);border-radius:7px;margin:12px 0 4px" data-tip="Start ${f(start,1)} % → heute ${f(cur,1)} % → Ziel ${lo===hi?f(hi,0):f(hi,0)+' bis '+f(lo,0)} %"><i style="position:absolute;left:0;top:0;bottom:0;width:${pos(cur).toFixed(1)}%;background:var(--acc);border-radius:7px"></i><b style="position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--ink);left:${pos(hi).toFixed(1)}%"></b></div>
   <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--mute)"><span>${f(start,1)} %</span><span>${f(hi,0)} %</span>${lo!==hi?`<span>${f(lo,0)} %</span>`:''}</div>
   ${lean?`<div class="xst"><div><div class="num">${f(lean,1)}</div><span class="small muted">kg Magermasse</span></div><div><div class="num">${f(lean/(1-hi/100),1)}</div><span class="small muted">kg bei ${f(hi,0)} %</span></div>${lo!==hi?`<div><div class="num">${f(lean/(1-lo/100),1)}</div><span class="small muted">kg bei ${f(lo,0)} %</span></div>`:''}</div>`:''}
   <svg class="m5svg" id="g6-bf-sv" data-m5x role="img" aria-label="Körperfett der letzten 120 Tage" style="margin-top:10px"></svg>
   <p class="m5note">Zielgewicht bei gleicher Magermasse. Waagen messen Körperfett ungenau, der Verlauf zählt.</p>${t5Foot(X6_FT?'Apple Health über Tarin':'Von dir eingetragen')}`);
  const pts=s.filter(x=>x.date>=add(T,-120));t5Line($('#g6-bf-sv'),{series:[{pts:pts.map((x,i)=>({d:x.date,v:x.value*100,tip:`${dl(x.date)}\nKörperfett ${f(x.value*100,1)} %`,last:i===pts.length-1})),col:'var(--acc)'}],base:[{v:hi,col:'var(--mute)'}],h:120})}
function g6Run(){const el=$('#g6-run');if(!el)return;const r=t5Acts().filter(a=>/lauf/i.test(a.sport)&&N(a.dist)>=1000&&N(a.min)>0).map(a=>({...a,p:N(a.min)/(N(a.dist)/1000)})).sort((a,b)=>a.day<b.day?-1:1);if(!r.length){t5Show(el,'');return}
  const ten=r.filter(a=>N(a.dist)>=9500),best=(ten.length?ten:r).reduce((a,b)=>b.p<a.p?b:a),gap=(best.p-5)*60;
  t5Show(el,`${t5Head('10 km unter 5:00 /km',ten.length?'bester 10-km-Lauf':'noch kein 10-km-Lauf')}<div class="xbig"><span class="num">${t5Ms(best.p)}</span><em style="color:var(--mute);font-weight:500">/km am ${esc(dl(best.day))} · ${f(N(best.dist)/1000,2)} km${gap>0?` · noch ${f(gap,0)} s/km`:' · Ziel erreicht'}</em></div>
   <svg class="m5svg" id="g6-run-sv" data-m5x role="img" aria-label="Tempo deiner Läufe"></svg>
   <div class="m5list">${r.slice(-5).reverse().map(a=>`<div class="m5row"><span class="dt">${esc(dl(a.day))}</span><span>${f(N(a.dist)/1000,2)} km in ${a.min} min</span><span>${t5Ms(a.p)} /km</span></div>`).join('')}</div>
   <p class="m5note">Tempo aus Strecke und Gesamtdauer der Uhr, Pausen eingerechnet. Gestrichelt: 5:00 /km.</p>${t5Foot(T5_SRC.tarin)}`);
  t5Line($('#g6-run-sv'),{series:[{pts:r.map((a,i)=>({d:a.day,v:a.p,tip:`${dl(a.day)}\n${f(N(a.dist)/1000,2)} km · ${t5Ms(a.p)} /km`,last:i===r.length-1})),col:'var(--c-run)'}],base:[{v:5,col:'var(--mute)'}],h:120})}
/* Gedächtnis-Wolke: Ziele und Notizen aus Tarin, Pläne und Workouts als drehende Punktwolke */
let g6Mem=null,g6Anim=null;
try{const c=JSON.parse(localStorage.getItem('fit-mem')||'null');if(c&&c.nodes)g6Mem=c}catch(e){}
async function g6MemLoad(){if(typeof mcp==='undefined'||!mcp)return;const call=(t,a)=>mcp.callTool(TARIN,t,a||{},{cache:false}).then(tPayload).catch(()=>null);
  const [cx,pr]=await Promise.all([call('get_athlete_context'),call('get_athlete_profile')]);if(!cx&&!pr)return;const nodes=[];
  const TN={goals:'Ziel',background:'Hintergrund',constraints:'Rahmen',preferences:'Vorliebe',injuries:'Verletzung',other:'Notiz'};
  for(const m of (cx&&cx.memory)||[])if(m&&m.content)String(m.content).split(/(?<=\.)\s+/).map(x=>x.trim()).filter(x=>x.length>3).forEach(x=>nodes.push({k:'note',l:`${TN[m.topic]||'Notiz'}: ${x}`}));
  for(const n of (cx&&cx.notes)||[])if(n&&n.content)nodes.push({k:'note',l:String(n.content).slice(0,140)});
  const p=pr&&pr.profile||{};for(const r of p.races||[])nodes.push({k:'plan',l:`${r.name}${r.date?' · '+dl(r.date):''}`});for(const w of p.week_rules||[])nodes.push({k:'plan',l:String(w)});
  g6Mem={nodes,at:Date.now()};try{localStorage.setItem('fit-mem',JSON.stringify(g6Mem))}catch(e){}g6Cloud()}
function g6Cloud(){const el=$('#g6-mem');if(!el)return;const base=(g6Mem&&g6Mem.nodes)||[];
  const wk=t5Acts().filter(a=>a.day>add(T,-14)).map(a=>({k:'work',l:`${dl(a.day)}: ${a.sport}, ${a.min} min`}));const nodes=[...base,...wk];
  if(!base.length){t5Show(el,'');return}
  t5Show(el,`${t5Head('Was Tarin über dich weiß',`${base.length} Einträge`)}<div style="position:relative"><canvas id="g6-cv" role="img" aria-label="Drehende Punktwolke mit ${nodes.length} Einträgen: Ziele und Notizen, Pläne und Workouts der letzten 14 Tage" style="width:100%;height:340px;display:block"></canvas></div>
   <div class="m5leg"><span><b style="background:var(--k1);height:8px;width:8px;border-radius:50%"></b>Ziele und Notizen</span><span><b style="background:var(--k2);height:8px;width:8px;border-radius:50%"></b>Pläne und Termine</span><span><b style="background:var(--k3);height:8px;width:8px;border-radius:50%"></b>Workouts (14 Tage)</span></div>
   <details style="margin-top:8px"><summary>Alle Einträge als Liste</summary><ul style="margin:8px 0 0;padding-left:18px;font-size:14px">${nodes.map(n=>`<li>${esc(n.l)}</li>`).join('')}</ul></details>${t5Foot('Tarin (deine gespeicherten Ziele und Pläne) und Apple Watch')}`);
  const cv=$('#g6-cv'),ctx=cv.getContext('2d'),N0=nodes.length,P=[];const ga=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<N0;i++){const y=1-(i/(N0-1||1))*2,r=Math.sqrt(1-y*y),t=ga*i;P.push([Math.cos(t)*r,y,Math.sin(t)*r])}
  const links=[];const kw=[/kraft|gym|übung|gewicht/i,/lauf|10 km|pace/i,/fasching|ballett|tanz|gala|auftritt/i,/fußball|tsv|spiel/i,/wasser|schlaf|eiweiß|kreatin|schritte/i,/fett|kfa|körper|kg/i];
  for(let i=0;i<N0;i++){for(let j=i+1;j<N0;j++){const a=nodes[i],b=nodes[j];if(kw.some(r=>r.test(a.l)&&r.test(b.l)))links.push([i,j])}const j=nodes.findIndex((n,x)=>x>i&&n.k===nodes[i].k);if(j>0)links.push([i,j])}
  const col=v=>{const s=document.createElement('span');s.style.color=`var(${v})`;el.appendChild(s);const c=getComputedStyle(s).color;s.remove();return c};const C={note:col('--k1'),plan:col('--k2'),work:col('--k3')},inkC=col('--ink'),lineC=col('--mute');
  let ang=.6,tilt=-.35,hov=-1,last=performance.now(),proj=[];const rm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const draw=now=>{const dt=Math.min(.05,(now-last)/1000);last=now;if(!rm)ang+=dt*(hov>=0?.04:.22);const W=cv.clientWidth,H=cv.clientHeight;if(!W){g6Anim=requestAnimationFrame(draw);return}const dpr=devicePixelRatio||1;
    if(cv.width!==Math.round(W*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);const R=Math.min(W,H)*.4,ca=Math.cos(ang),sa=Math.sin(ang),ct=Math.cos(tilt),stt=Math.sin(tilt);
    proj=P.map(([x,y,z])=>{const x1=x*ca+z*sa,z1=-x*sa+z*ca,y1=y*ct-z1*stt,z2=y*stt+z1*ct,s=2.4/(2.4+z2);return[W/2+x1*R*s,H/2+y1*R*s,s,z2]});
    for(const [a,b] of links){const on=hov===a||hov===b;ctx.strokeStyle=on?inkC:lineC;ctx.globalAlpha=on?.9:.18*Math.min(proj[a][2],proj[b][2]);ctx.lineWidth=on?1.4:.8;ctx.beginPath();ctx.moveTo(proj[a][0],proj[a][1]);ctx.lineTo(proj[b][0],proj[b][1]);ctx.stroke()}
    const ord=proj.map((p,i)=>i).sort((a,b)=>proj[b][3]-proj[a][3]);for(const i of ord){const p=proj[i],on=i===hov;ctx.globalAlpha=on?1:.35+.6*(p[2]-.7)/.7;ctx.fillStyle=C[nodes[i].k];ctx.beginPath();ctx.arc(p[0],p[1],(on?7:4.5)*p[2],0,Math.PI*2);ctx.fill()}
    ctx.globalAlpha=1;if(document.contains(cv))g6Anim=requestAnimationFrame(draw)};
  cancelAnimationFrame(g6Anim);g6Anim=requestAnimationFrame(draw);
  const pick=e=>{const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;let bi=-1,bd=196;proj.forEach((p,i)=>{const d=(p[0]-x)**2+(p[1]-y)**2;if(d<bd){bd=d;bi=i}});hov=bi;if(bi>=0)m5Show(nodes[bi].l,e.clientX,e.clientY);else m5Hide()};
  cv.addEventListener('pointermove',pick);cv.addEventListener('pointerdown',pick);cv.addEventListener('pointerleave',()=>{hov=-1;m5Hide()})}
function g6Heads(){if(!$('#t5h-ziele'))return;const b=st.body,bf=b&&b.bodyFat&&b.bodyFat.length?b.bodyFat.slice().sort((x,y)=>x.date<y.date?-1:1).pop():null,up=e6Src().find(e=>e.d>=T);
  const r=t5Acts().filter(a=>/lauf/i.test(a.sport)&&N(a.dist)>=9500).map(a=>N(a.min)/(N(a.dist)/1000)),bp=r.length?Math.min(...r):null,cur=bf?bf.value*100:null,RG=g6Range(),hi=RG?RG[1]:null;
  t5HL('#t5h-ziele',num(cur)&&hi?(cur>hi?`Noch ${f(cur-hi,1)} Punkte bis ${f(hi,0)}\u00a0%.`:'Im Zielbereich.'):X6_FT?'Deine Ziele 2027.':'Deine Ziele.',num(cur)?`${f(cur,1)} % Körperfett.`:'',[bp?`10 km bestes Tempo <b>${t5Ms(bp)}</b> /km`:'',up?`<b>${e6Days(up.d)}</b> Tage bis ${esc(up.n)}`:'',e6Src().length?`<b>${e6Src().filter(e=>e.d>=T).length}</b> Termine`:''])}
let g6Loaded=false;
function g6All(){for(const fn of [g6Heads,g6Bf,g6Run,e6List,g6Cloud])try{fn()}catch(e){console.error(e)}if(!g6Loaded&&typeof mcp!=='undefined'&&mcp){g6Loaded=true;g6MemLoad()}}
function x6All(){for(const fn of [w6Card,e6Next,e6Week,k6All,p6Card])try{fn()}catch(e){console.error(e)}if(location.hash==='#ziele')g6All()}
function e6Strip(){const n=e6Src().find(e=>e.d>=T);if(!n)return '';const w0=t5Mon(T),w1=t5Mon(n.d),W=[];for(let w=w0;w<=w1&&W.length<30;w=add(w,7))W.push(w);
  return `<h3 style="font-size:14px;font-weight:500;margin:14px 0 6px">${W.length} Wochen bis ${esc(n.n)}</h3><div style="display:grid;grid-template-columns:repeat(${W.length},minmax(0,1fr));gap:4px">${W.map(w=>{const ev=e6Src().filter(e=>e.d>=w&&e.d<=add(w,6)),cur=w===w0;
    return `<span data-tip="KW ${t5Kw(w)}${ev.length?esc(': '+ev.map(e=>e.n).join(', ')):''}" style="height:30px;border-radius:6px;background:${ev.length?'var(--acc)':'var(--fig)'};${cur?'outline:2px solid var(--ink);outline-offset:-2px;':''}display:flex;align-items:center;justify-content:center;font-size:10px;color:${ev.length?'var(--onacc)':'var(--mute)'}">${t5Kw(w)}</span>`}).join('')}</div>`}

{const _a=t5All;t5All=function(){_a();x6All()}}
m5Init(((st.profile&&st.profile.name)||'F').trim().slice(0,2).toUpperCase());
/* ===== Formsache: Rezepte, eigene Termine, Ziele-Seite (aus Formwerk übertragen, 22.12.2026) ===== */
st.recipes=Array.isArray(st.recipes)?st.recipes:[];st.events=Array.isArray(st.events)?st.events:[];
const recipeFood=r=>{const p=r.pro_portion||{};return{n:r.titel,unit:'portion',kcal:N(p.kcal),p:N(p.eiweiss),c:N(p.kh),f:N(p.fett),fib:N(p.ballaststoffe),src:'rezept'}};
/* Suche findet auch eigene Rezepte */
{const _s=search;search=function(q){const r=_s(q),t=norm(q).split(/\s+/).filter(Boolean);if(!t.length)return r;
  const rec=st.recipes.map(recipeFood).filter(x=>t.every(w=>norm(x.n).includes(w)));return rec.concat(r).slice(0,25)}}
/* Rezept-Modus im Tagebuch */
function f8Pick(){const el=$('#rec-pick');if(!el)return;el.innerHTML=st.recipes.length?`<ul class="res">${resList(st.recipes.map(recipeFood),'rpick')}</ul>`:'<p class="muted small">Noch keine Rezepte. Lege unter Essen → Rezepte eins an.</p>'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-act="rpick"]');if(!b)return;const r=st.recipes[+b.dataset.i];if(r)openAmount(recipeFood(r),'stated')});
/* Rezept-Baukasten */
let f8Rc=[],f8Res=[],f8Del=null;
function f8Tot(){return f8Rc.reduce((a,x)=>{const m=macrosFor(x.fd,x.amt,-1);a.kcal+=N(m.kcal);a.p+=N(m.p);a.c+=N(m.c);a.f+=N(m.f);a.fib+=N(m.fib);return a},{kcal:0,p:0,c:0,f:0,fib:0})}
function f8Search(){const q=$('#rc-q').value;f8Res=q.trim()?search(q).filter(x=>x.src!=='rezept'):[];$('#rc-results').innerHTML=resList(f8Res,'f8-pick')}
function f8Builder(){const el=$('#rc-items');if(!el)return;const t=f8Tot(),n=Math.max(1,N($('#rc-port').value)||1);
  el.innerHTML=f8Rc.length?`<ul class="list">${f8Rc.map((x,i)=>`<li><span>${esc(x.fd.n)}</span><span style="display:flex;align-items:center;gap:6px"><input type="number" inputmode="decimal" min="0" step="any" data-f8a="${i}" value="${x.amt}" style="width:5.5em" aria-label="Menge ${esc(x.fd.n)}"><span class="small muted">${x.fd.unit==='portion'?'Port.':'g'}</span><button type="button" class="ghost mini ic" data-f8x="${i}" aria-label="${esc(x.fd.n)} entfernen">✕</button></span></li>`).join('')}</ul>`:'<p class="muted small">Noch keine Zutaten.</p>';
  $('#rc-sum').innerHTML=f8Rc.length?`Pro Portion: <b>${f(t.kcal/n,0)} kcal</b> · ${f(t.p/n,0)} g Eiweiß · ${f(t.c/n,0)} g KH · ${f(t.f/n,0)} g Fett`:''}
function f8Save(){const msg=$('#rc-msg'),name=$('#rc-name').value.trim(),n=Math.max(1,N($('#rc-port').value)||1);
  if(!name){msg.textContent='Bitte einen Namen eingeben.';return}if(!f8Rc.length){msg.textContent='Bitte mindestens eine Zutat hinzufügen.';return}const t=f8Tot();
  st.recipes.unshift({titel:name.slice(0,80),portionen:n,pro_portion:{kcal:r1(t.kcal/n),eiweiss:r1(t.p/n),kh:r1(t.c/n),fett:r1(t.f/n),ballaststoffe:r1(t.fib/n)},
    zutaten:f8Rc.map(x=>({menge:x.fd.unit==='portion'?f(x.amt,1)+' Portion':f(x.amt,0)+' g',name:x.fd.n})),schritte:$('#rc-steps').value.split('\n').map(s=>s.trim()).filter(Boolean),createdAt:Date.now()});
  persist();f8Rc=[];$('#rc-name').value='';$('#rc-steps').value='';f8Builder();f8List();f8Pick();msg.textContent='Gespeichert.'}
function f8List(){const el=$('#recipes');if(!el)return;el.innerHTML=st.recipes.length?st.recipes.map((r,i)=>{const p=r.pro_portion||{};
  return `<div class="card" style="padding:16px;margin:0 0 12px"><div class="xh"><h3>${esc(r.titel)}</h3><span class="xpill">${N(r.portionen)||1} Portion${N(r.portionen)===1?'':'en'}</span></div>
   <p class="small" style="margin:0 0 8px"><b>${f(N(p.kcal),0)} kcal</b> · ${f(N(p.eiweiss),0)} g Eiweiß · ${f(N(p.kh),0)} g KH · ${f(N(p.fett),0)} g Fett <span class="muted">pro Portion</span></p>
   ${(r.zutaten||[]).length?`<details><summary>Zutaten</summary><ul style="margin:6px 0 0;padding-left:18px;font-size:14px">${r.zutaten.map(z=>`<li>${esc(z.menge)} ${esc(z.name)}</li>`).join('')}</ul></details>`:''}
   ${(r.schritte||[]).length?`<details><summary>Zubereitung</summary><ol style="margin:6px 0 0;padding-left:18px;font-size:14px">${r.schritte.map(z=>`<li>${esc(z)}</li>`).join('')}</ol></details>`:''}
   <div class="row" style="margin-top:10px"><button type="button" data-f8e="${i}">Eintragen</button><button type="button" class="ghost" data-f8d="${i}">${f8Del===i?'Wirklich löschen?':'Löschen'}</button></div></div>`}).join(''):'<p class="muted">Noch keine Rezepte gespeichert.</p>'}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.act==='f8-pick'){const fd=f8Res[+d.i];if(!fd)return;f8Rc.push({fd,amt:fd.unit==='portion'?1:(fd.por&&fd.por[0]?fd.por[0].g:100)});$('#rc-q').value='';f8Search();f8Builder();return}
  if(d.f8x!=null){f8Rc.splice(+d.f8x,1);f8Builder();return}
  if(d.act==='f8-save'){f8Save();return}if(d.act==='f8-clear'){f8Rc=[];f8Builder();$('#rc-msg').textContent='';return}
  if(d.f8e!=null){const r=st.recipes[+d.f8e];if(!r)return;location.hash='#essen';setTimeout(()=>{const mb=document.querySelector('[data-act="mode"][data-m="rezept"]');if(mb)mb.click();openAmount(recipeFood(r),'stated')},250);return}
  if(d.f8d!=null){const i=+d.f8d;if(f8Del!==i){f8Del=i;f8List();return}f8Del=null;st.recipes.splice(i,1);persist();f8List();f8Pick()}});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='rc-q')f8Search();else if(t.id==='rc-port')f8Builder();else if(t.dataset&&t.dataset.f8a!=null){f8Rc[+t.dataset.f8a].amt=N(t.value);const tt=f8Tot(),n=Math.max(1,N($('#rc-port').value)||1);$('#rc-sum').innerHTML=`Pro Portion: <b>${f(tt.kcal/n,0)} kcal</b> · ${f(tt.p/n,0)} g Eiweiß · ${f(tt.c/n,0)} g KH · ${f(tt.f/n,0)} g Fett`}});
/* Eigene Termine */
function f8Events(){const el=$('#f8-ev');if(!el)return;const ev=e6Src(),up=ev.filter(e=>e.d>=T);el.hidden=false;
  el.innerHTML=`${t5Head('Termine',up.length?`${up.length} offen`:'')}${ev.length?`<div class="m5list">${ev.map(e=>{const i=st.events.findIndex(x=>x.d===e.d&&String(x.n||'Termin')===e.n);const dd=e6Days(e.d);
    return `<div class="m5row" style="grid-template-columns:5.4em minmax(0,1fr) auto auto"><span class="dt">${esc(e6Wd(e.d))}</span><span>${esc(e.n)}</span><span class="small muted">${dd>=0?`in ${dd} T.`:'vorbei'}</span><button type="button" class="ghost mini ic" data-f8v="${i}" aria-label="${esc(e.n)} löschen">✕</button></div>`}).join('')}</div>`:'<p class="muted small" style="margin:0">Trag Wettkämpfe, Spiele oder andere Termine ein. Der nächste erscheint im Training als Countdown.</p>'}
   <div class="grid2" style="margin-top:12px"><label>Termin<input id="f8-n" maxlength="60" placeholder="z. B. Stadtlauf 10 km"></label><label>Datum<input id="f8-d" type="date"></label></div>
   <div class="row"><button type="button" data-act="f8-add">Hinzufügen</button><span id="f8-msg" class="small muted"></span></div>${t5Foot('Von dir eingetragen')}`;{const h=$('#f8-bfhint');if(h){const b=$('#g6-bf');h.hidden=!!(b&&!b.hidden);h.textContent=g6Range()?'Trag beim Gewicht auch dein Körperfett ein, dann siehst du hier deinen Weg zum Ziel.':'Stell unter Optionen → Ziele ein Körperfett-Ziel ein. Körperfett trägst du beim Gewicht mit ein.'}}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b)return;
  if(b.dataset.act==='f8-add'){const n=$('#f8-n').value.trim(),d=$('#f8-d').value;if(!n||!/^\d{4}-\d\d-\d\d$/.test(d)){$('#f8-msg').textContent='Bitte Name und Datum eingeben.';return}
    st.events.push({n:n.slice(0,60),d});persist();f8Events();try{e6Next();t5Cal();g6Heads()}catch(x){}return}
  if(b.dataset.f8v!=null){const i=+b.dataset.f8v;if(i>=0){st.events.splice(i,1);persist();f8Events();try{e6Next();t5Cal();g6Heads()}catch(x){}}}});
function f8All(){for(const fn of [f8Pick,f8List,f8Builder,f8Events])try{fn()}catch(e){console.error(e)}}

{const _b=t5All;t5All=function(){_b();f8All()}}
f8All();
/* ===== Unterreiter ein- und ausschalten (Einstellungen, 22.12.2026) ===== */
const Y7=[['Essen','essen','Tagebuch',[['rezepte','Rezepte']]],['Körper','koerper','Körper',[['ziele','Ziele']]]];
const Y7_PARENT={rezepte:'essen',ziele:'koerper'};
const y7On=k=>!(st.ui.sub&&st.ui.sub[k]===false);
function y7Apply(){document.querySelectorAll('.subnav').forEach(nav=>{let n=0;nav.querySelectorAll('a').forEach(a=>{const k=a.getAttribute('href').slice(1),on=!Y7_PARENT[k]||y7On(k);a.hidden=!on;if(on)n++});
  nav.hidden=n<2;nav.style.gridTemplateColumns=`repeat(${Math.max(n,1)},minmax(0,1fr))`;nav.style.maxWidth=n>2?'420px':''})}
function y7Render(){const el=$('#y7');if(!el)return;
  el.innerHTML=`<h2>Unterreiter</h2><p class="small muted" style="margin:-6px 0 12px">Ausgeschaltete Unterreiter verschwinden aus der Leiste oben. Deine Daten bleiben erhalten.</p>
  ${Y7.map(([tab,,main,subs])=>`<div class="xcard" style="margin:0 0 12px"><div class="xh"><h3>${esc(tab)}</h3></div>
    <label class="chk" style="margin:0;opacity:.6"><input type="checkbox" checked disabled>${esc(main)} <span class="small muted">(immer an)</span></label>
    ${subs.map(([k,n])=>`<label class="chk"><input type="checkbox" data-y7="${k}"${y7On(k)?' checked':''}>${esc(n)}</label>`).join('')}</div>`).join('')}`}
document.addEventListener('change',e=>{const t=e.target;if(!t.dataset||!t.dataset.y7)return;st.ui.sub={...(st.ui.sub||{}),[t.dataset.y7]:t.checked};saveUI()});
{const _a=applyUI;applyUI=function(){_a.apply(this,arguments);try{y7Apply();y7Render()}catch(e){}}}
{const _r=route;route=function(){const h=location.hash.slice(1);if(Y7_PARENT[h]&&!y7On(h)){try{history.replaceState(null,'','#'+Y7_PARENT[h])}catch(e){location.hash='#'+Y7_PARENT[h];return}}return _r.apply(this,arguments)}}
y7Apply();y7Render();

/* ---------- KI-Foto (eigene KI: Claude, OpenRouter oder eigene KI-App) ----------
   Schlüssel und Einstellungen liegen nur in localStorage 'formsache-ai' – nicht im Backup,
   nicht beim Freunde-Server. Fotos gehen direkt vom Handy an den gewählten Anbieter. */
const AIKEY='formsache-ai';
const AIPROV={
  claude:{l:'Claude (Anthropic)',keyUrl:'https://platform.claude.com/settings/keys',keyPh:'sk-ant-…',
    models:[['claude-haiku-5-5','Haiku 5.5 – schnell, günstig'],['claude-sonnet-5-6','Sonnet 5.6 – genauer']]},
  openrouter:{l:'OpenRouter (viele Modelle, z. B. GPT)',keyUrl:'https://openrouter.ai/settings/keys',keyPh:'sk-or-…',models:[]},
  app:{l:'Ohne Schlüssel – über meine KI-App'}};
let ai={prov:'',key:'',model:''};
try{const s=JSON.parse(localStorage.getItem(AIKEY)||'null');if(s&&typeof s==='object')ai={prov:AIPROV[s.prov]?s.prov:'',key:String(s.key||''),model:String(s.model||'')}}catch(e){}
let aiSetup=!ai.prov,aiBusy=false,aiErr='',aiMsg='',aiRes=null,aiPrev='',aiOrModels=null,aiDraft=null;
function aiSave(){try{localStorage.setItem(AIKEY,JSON.stringify(ai))}catch(e){}}
const aiReady=()=>ai.prov==='app'||(!!AIPROV[ai.prov]&&ai.key.length>10&&!!ai.model);

const AI_FMT='{"items":[{"name":"Hähnchenbrust, gebraten","grams":150,"kcal":250,"protein":46,"carbs":0,"fat":6,"fiber":0}],"note":"kurzer Hinweis, was unsicher ist"}';
function aiPrompt(hint,forApp){
  return 'Du bist ein Ernährungsassistent. Auf dem Foto ist eine Mahlzeit. Schätze jedes erkennbare Lebensmittel einzeln: '+
    'kurzer deutscher Name, Menge in Gramm sowie Kalorien, Eiweiß, Kohlenhydrate, Fett und Ballaststoffe in Gramm – jeweils für die geschätzte Menge, nicht pro 100 g. '+
    'Denk an typische Zubereitung wie Öl, Butter oder Soße. Wenn kein Essen zu sehen ist, gib eine leere Liste zurück.'+
    (hint?' Hinweis der Person: '+String(hint).slice(0,200)+'.':'')+
    (forApp?' Antworte ausschließlich mit einem Codeblock, der nur dieses JSON enthält:\n':' Antworte ausschließlich mit JSON in genau dieser Form, ohne weiteren Text:\n')+AI_FMT}

/* Antwort der KI lesen – egal ob mit Codeblock, Text drumherum oder Komma-Zahlen */
function aiParse(txt){const s=String(txt||'');const a=s.indexOf('{'),b=s.lastIndexOf('}');if(a<0||b<=a)throw new Error('In der Antwort steht keine lesbare Liste.');
  let j;try{j=JSON.parse(s.slice(a,b+1))}catch(e){throw new Error('Die Antwort ließ sich nicht lesen. Versuch es nochmal.')}
  const arr=Array.isArray(j)?j:Array.isArray(j.items)?j.items:null;if(!arr)throw new Error('In der Antwort steht keine Liste mit Lebensmitteln.');
  const nm=v=>{const n=typeof v==='string'?parseFloat(v.replace(',','.')):Number(v);return isFinite(n)&&n>0?n:0};
  const cl=(v,mx)=>Math.min(mx,nm(v));
  const items=arr.slice(0,20).filter(x=>x&&typeof x==='object').map(x=>{const g=cl(x.grams??x.g??x.menge,3000);
    return{name:String(x.name??x.n??'Lebensmittel').trim().slice(0,90)||'Lebensmittel',g0:g,grams:g,kcal:cl(x.kcal??x.calories,5000),p:cl(x.protein??x.p,500),c:cl(x.carbs??x.c,800),f:cl(x.fat??x.f,400),fib:cl(x.fiber??x.fib,150),on:true}}).filter(x=>x.kcal>0||x.grams>0);
  return{items,note:String(j.note||'').slice(0,200)}}

/* Foto verkleinern (max. 1024 px) und als JPEG kodieren */
async function aiImage(file){const c=await toCanvas(file,1024);return c.toDataURL('image/jpeg',.8)}

async function aiFetch(url,opt){const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),60000);
  try{const r=await fetch(url,{...opt,signal:ctl.signal});const tx=await r.text();let j=null;try{j=tx?JSON.parse(tx):null}catch(e){}
    if(!r.ok){const m=(j&&j.error&&(j.error.message||j.error))||('Fehler '+r.status);
      throw new Error(r.status===401||r.status===403?'Der Schlüssel wurde abgelehnt. Prüf ihn unter „KI-Einstellungen“.':r.status===402?'Beim Anbieter ist kein Guthaben mehr vorhanden.':r.status===429?'Zu viele Anfragen – kurz warten und nochmal probieren.':'Anbieter meldet: '+String(m).slice(0,160))}
    return j}
  catch(e){if(e&&e.name==='AbortError')throw new Error('Die KI hat zu lange gebraucht. Bitte nochmal probieren.');if(e instanceof TypeError)throw new Error('Keine Verbindung zum Anbieter.');throw e}
  finally{clearTimeout(tm)}}

async function aiAsk(dataUrl,text){
  if(ai.prov==='claude'){const msg={role:'user',content:[]};
    if(dataUrl)msg.content.push({type:'image',source:{type:'base64',media_type:'image/jpeg',data:dataUrl.slice(dataUrl.indexOf(',')+1)}});
    msg.content.push({type:'text',text});
    const j=await aiFetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'x-api-key':ai.key,'anthropic-version':'2023-06-01','content-type':'application/json','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:ai.model,max_tokens:dataUrl?1500:20,messages:[msg]})});
    return(j&&Array.isArray(j.content)?j.content:[]).filter(c=>c&&c.type==='text').map(c=>c.text).join('\n')}
  if(ai.prov==='openrouter'){const content=[{type:'text',text}];if(dataUrl)content.push({type:'image_url',image_url:{url:dataUrl}});
    const j=await aiFetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+ai.key,'Content-Type':'application/json'},
      body:JSON.stringify({model:ai.model,max_tokens:dataUrl?1500:20,messages:[{role:'user',content}]})});
    const m=j&&j.choices&&j.choices[0]&&j.choices[0].message;const c=m&&m.content;
    return Array.isArray(c)?c.map(x=>x&&x.text||'').join('\n'):String(c||'')}
  throw new Error('Keine KI eingerichtet.')}

async function aiAnalyze(file){if(!file||aiBusy)return;aiErr='';aiMsg='';aiRes=null;aiBusy=true;renderAI();
  try{aiPrev=await aiImage(file);renderAI();const hint=String(($('#ai-hint')||{}).value||'').trim();
    const r=aiParse(await aiAsk(aiPrev,aiPrompt(hint,false)));
    if(!r.items.length)throw new Error('Auf dem Foto wurde kein Essen erkannt.');aiRes=r}
  catch(e){aiErr=e&&e.message||'Das hat nicht geklappt.'}
  finally{aiBusy=false;renderAI()}}

async function aiTest(){aiErr='';aiMsg='';aiBusy=true;renderAI();
  try{await aiAsk('','Antworte nur mit dem Wort OK.');aiMsg='Verbindung klappt.'}catch(e){aiErr=e.message}finally{aiBusy=false;renderAI()}}

async function aiLoadModels(){aiErr='';aiBusy=true;renderAI();
  try{const j=await aiFetch('https://openrouter.ai/api/v1/models',{method:'GET'});
    aiOrModels=(j&&Array.isArray(j.data)?j.data:[]).filter(m=>m&&m.id&&m.architecture&&Array.isArray(m.architecture.input_modalities)&&m.architecture.input_modalities.includes('image'))
      .map(m=>[String(m.id),String(m.name||m.id)]).sort((a,b)=>a[1].localeCompare(b[1],'de')).slice(0,400);
    if(!aiOrModels.length)aiErr='Keine Modelle mit Bilderkennung gefunden.'}
  catch(e){aiErr=e.message}finally{aiBusy=false;renderAI()}}

function aiEnter(){if(!aiRes)return;const sel=aiRes.items.filter(x=>x.on&&(x.kcal>0||x.grams>0));if(!sel.length){aiErr='Wähl mindestens ein Lebensmittel aus.';renderAI();return}
  const meal=$('#meal').value,list=dayList(foodDay).slice();
  for(const x of sel){const k=x.g0>0&&x.grams>0?x.grams/x.g0:1;
    list.push({id:uid(),meal,name:(x.name+' (KI-Schätzung)').slice(0,90),grams:x.grams>0?r1(x.grams):null,kcal:r1(x.kcal*k),p:r1(x.p*k),c:r1(x.c*k),f:r1(x.f*k),fib:r1(x.fib*k),ts:Date.now()})}
  st.food[foodDay]=list;prune();persist();renderEssen();renderKoerper();
  aiRes=null;aiPrev='';aiMsg=`${sel.length} ${sel.length===1?'Lebensmittel':'Lebensmittel'} zu ${MEAL[meal]} eingetragen.`;renderAI()}

function renderAI(){const el=$('#ai-box');if(!el)return;const P=AIPROV[ai.prov];
  const msg=(aiErr?`<div class="note fserr">${esc(aiErr)}</div>`:'')+(aiMsg?`<div class="note">${esc(aiMsg)}</div>`:'');
  if(aiSetup||!aiReady()){const d=aiDraft||{...ai},DP=AIPROV[d.prov];
    const mOpts=d.prov==='claude'?DP.models:d.prov==='openrouter'?(aiOrModels||[]):[];
    el.innerHTML=`${msg}<div class="aibox">
      <p class="small" style="margin:0 0 10px">Die KI schätzt aus einem Foto, was auf dem Teller liegt – mit Menge, Kalorien und Makros. Du nutzt dafür <b>deine eigene KI</b>.</p>
      <label>Welche KI?<select id="ai-prov"><option value="">Bitte wählen</option>${Object.entries(AIPROV).map(([k,v])=>`<option value="${k}"${d.prov===k?' selected':''}>${esc(v.l)}</option>`).join('')}</select></label>
      ${d.prov&&d.prov!=='app'?`
        <label>Dein API-Schlüssel<input id="ai-key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(DP.keyPh)}" value="${esc(d.key||'')}"></label>
        <p class="small muted" style="margin:4px 0 10px">Einen Schlüssel bekommst du bei <a href="${esc(DP.keyUrl)}" target="_blank" rel="noopener noreferrer">${d.prov==='claude'?'platform.claude.com':'openrouter.ai'}</a>. Ein normales KI-Abo reicht dafür nicht: Die Schnittstelle wird dort pro Nutzung abgerechnet (pro Foto meist deutlich unter einem Cent). Setz dir dort am besten ein Ausgabenlimit.</p>
        <label>Modell${d.prov==='openrouter'?' (mit Bilderkennung)':''}<input id="ai-model" list="ai-models" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(d.model||'')}" placeholder="${d.prov==='claude'?'claude-haiku-5-5':'erst Modelle laden'}"></label>
        <datalist id="ai-models">${mOpts.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('')}</datalist>
        ${d.prov==='claude'?`<p class="small muted" style="margin:4px 0 0">${DP.models.map(([v,l])=>`<code>${esc(v)}</code> ${esc(l)}`).join(' · ')}</p>`
          :`<div class="row" style="margin-top:8px"><button type="button" class="ghost mini" data-act="ai-models"${aiBusy?' disabled':''}>Modelle laden</button>${aiOrModels?`<span class="small muted">${aiOrModels.length} Modelle mit Bilderkennung</span>`:''}</div>`}`
      :d.prov==='app'?`<p class="small muted" style="margin:8px 0 0">Du brauchst keinen Schlüssel. Formsache gibt dir eine fertige Anweisung, die du zusammen mit dem Foto in deiner KI-App abschickst (ChatGPT, Claude, Gemini …). Die Antwort fügst du hier wieder ein.</p>`:''}
      <p class="small muted" style="margin:12px 0 0">Dein Schlüssel bleibt nur auf diesem Gerät. Er kommt nicht ins Backup und nicht zum Freunde-Server. Fotos gehen direkt vom Handy an den gewählten Anbieter.</p>
      <div class="row" style="margin-top:12px"><button type="button" class="acc" data-act="ai-save"${aiBusy?' disabled':''}>Speichern</button>${ai.prov&&aiReady()?'<button type="button" class="ghost" data-act="ai-cancel">Abbrechen</button>':''}${ai.key?'<button type="button" class="ghost mini" data-act="ai-forget">Schlüssel löschen</button>':''}</div>
    </div>`;return}
  const res=aiRes?(()=>{const rows=aiRes.items.map((x,i)=>{const k=x.g0>0&&x.grams>0?x.grams/x.g0:1;
      return `<li class="airow${x.on?'':' off'}"><label class="aichk"><input type="checkbox" data-ai-on="${i}"${x.on?' checked':''} aria-label="${esc(x.name)} eintragen"></label>
        <div class="aimain"><input class="ainame" data-ai-name="${i}" value="${esc(x.name)}" aria-label="Name"><span class="small muted">${f(x.kcal*k,0)} kcal · ${f(x.p*k,1)} g E · ${f(x.c*k,1)} g KH · ${f(x.f*k,1)} g F</span></div>
        <label class="aig"><input type="number" inputmode="decimal" min="0" step="1" data-ai-g="${i}" value="${x.grams>0?Math.round(x.grams):''}" aria-label="Gramm"><span>g</span></label></li>`}).join('');
    const tot=aiRes.items.filter(x=>x.on).reduce((a,x)=>{const k=x.g0>0&&x.grams>0?x.grams/x.g0:1;return{k:a.k+x.kcal*k,p:a.p+x.p*k}},{k:0,p:0});
    return `<div class="aires">${aiPrev?`<img class="aiimg" src="${esc(aiPrev)}" alt="Dein Foto">`:''}
      ${aiRes.note?`<p class="small muted" style="margin:6px 0">${esc(aiRes.note)}</p>`:''}
      <ul class="ailist">${rows}</ul>
      <p class="small" style="margin:8px 0 12px">Zusammen <b>${f(tot.k,0)} kcal</b> und ${f(tot.p,0)} g Eiweiß. Grammzahlen kannst du anpassen, die Werte rechnen mit.</p>
      <div class="row"><button type="button" class="acc" data-act="ai-enter">Zu ${esc(MEAL[$('#meal').value]||'Mahlzeit')} eintragen</button><button type="button" class="ghost" data-act="ai-drop">Verwerfen</button></div></div>`})():'';
  el.innerHTML=`${msg}${ai.prov==='app'?`<div class="aibox">
      <ol class="aisteps"><li><button type="button" class="acc" data-act="ai-copy" style="width:100%">Anweisung kopieren</button></li>
        <li>Öffne deine KI-App, füge die Anweisung ein, häng dein Foto an und schick es ab.</li>
        <li>Kopier die Antwort und füge sie hier ein:<textarea id="ai-paste" rows="4" placeholder="Antwort der KI hier einfügen" style="margin-top:6px"></textarea>
          <button type="button" data-act="ai-read" style="margin-top:8px">Übernehmen</button></li></ol></div>`
    :`<div class="aibox"><label class="btn acc aishot${aiBusy?' busy':''}">${aiBusy?'KI schaut sich das Foto an …':'Foto aufnehmen oder auswählen'}<input type="file" accept="image/*" id="ai-file"${aiBusy?' disabled':''}></label>
      <label style="margin-top:10px">Hinweis für die KI (optional)<input id="ai-hint" maxlength="200" placeholder="z. B. mit Olivenöl gebraten, halbe Portion"></label>
      ${aiBusy&&aiPrev?`<img class="aiimg" src="${esc(aiPrev)}" alt="Dein Foto">`:''}</div>`}
    ${res}
    <p class="small muted" style="margin-top:12px">Die Werte sind Schätzungen – Portionen auf Fotos sind schwer zu erkennen. ${esc(P?P.l:'')}${ai.prov!=='app'&&ai.model?' · '+esc(ai.model):''} · <button type="button" class="linkbtn" data-act="ai-setup">KI-Einstellungen</button></p>`}

document.addEventListener('click',e=>{const b=e.target.closest('[data-act^="ai-"]');if(!b)return;const a=b.dataset.act;aiErr='';if(a!=='ai-copy')aiMsg='';
  const draft=()=>{aiDraft={prov:($('#ai-prov')||{}).value||'',key:String(($('#ai-key')||{}).value||'').trim(),model:String(($('#ai-model')||{}).value||'').trim()}};
  if(a==='ai-setup'){aiSetup=true;aiDraft={...ai};renderAI()}
  else if(a==='ai-cancel'){aiSetup=false;aiDraft=null;renderAI()}
  else if(a==='ai-models'){draft();aiLoadModels()}
  else if(a==='ai-save'){draft();const d=aiDraft;
    if(!AIPROV[d.prov]){aiErr='Wähl eine KI aus.';renderAI();return}
    if(d.prov!=='app'){if(d.key.length<10){aiErr='Bitte deinen API-Schlüssel eintragen.';renderAI();return}
      if(!d.model){if(d.prov==='claude')d.model=AIPROV.claude.models[0][0];else{aiErr='Bitte ein Modell auswählen („Modelle laden“).';renderAI();return}}}
    ai={prov:d.prov,key:d.prov==='app'?'':d.key,model:d.prov==='app'?'':d.model};aiSave();aiSetup=false;aiDraft=null;
    if(ai.prov==='app'){aiMsg='Eingerichtet.';renderAI()}else aiTest()}
  else if(a==='ai-forget'){ai={prov:'',key:'',model:''};aiSave();aiDraft=null;aiSetup=true;aiMsg='Schlüssel gelöscht.';renderAI()}
  else if(a==='ai-drop'){aiRes=null;aiPrev='';renderAI()}
  else if(a==='ai-enter')aiEnter();
  else if(a==='ai-copy'){const hint='';const t=aiPrompt(hint,true);
    (navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{aiMsg='Anweisung kopiert. Jetzt in deiner KI-App einfügen und das Foto anhängen.';renderAI()},()=>{aiErr='Kopieren hat nicht geklappt.';renderAI()})}
  else if(a==='ai-read'){try{const r=aiParse(($('#ai-paste')||{}).value);if(!r.items.length)throw new Error('In der Antwort stehen keine Lebensmittel.');aiRes=r;aiPrev=''}catch(x){aiErr=x.message}renderAI()}});
/* Foto im Capture-Schritt lesen: ein älterer Change-Handler leert danach alle Datei-Felder */
document.addEventListener('change',e=>{const t=e.target;if(t&&t.id==='ai-file'){const file=t.files&&t.files[0];if(file)aiAnalyze(file)}},true);
document.addEventListener('change',e=>{const t=e.target;if(!t||t.id==='ai-file')return;
  if(t.id==='ai-prov'){aiDraft={prov:t.value,key:String(($('#ai-key')||{}).value||'').trim(),model:''};aiErr='';aiMsg='';renderAI();return}
  if(!aiRes)return;
  if(t.dataset.aiOn!=null){const x=aiRes.items[+t.dataset.aiOn];if(x){x.on=t.checked;renderAI()}}
  else if(t.dataset.aiG!=null){const x=aiRes.items[+t.dataset.aiG];if(x){x.grams=Math.max(0,Math.min(3000,N(String(t.value).replace(',','.'))));renderAI()}}
  else if(t.dataset.aiName!=null){const x=aiRes.items[+t.dataset.aiName];if(x)x.name=String(t.value).trim().slice(0,90)||x.name}});
document.addEventListener('change',e=>{if(e.target&&e.target.id==='meal'&&aiRes)renderAI()});
renderAI();

/* ---------- Start ---------- */
function renderAll(){renderEssen();renderMyFoods();renderTraining();renderHistory();renderPlanEditor();renderKoerper();renderAccent();renderDayColors();fillOptions();runSearch();
  $('#tpl-btn').hidden=(st.plan.days||[]).length>0;}
const _rt=renderTraining;renderTraining=function(){_rt();const tb=$('#tpl-btn');if(tb)tb.hidden=(st.plan.days||[]).length>0};
applyUI();route();renderAll();
if('serviceWorker' in navigator&&location.protocol==='https:'){addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}
}
