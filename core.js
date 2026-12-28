(function(g){
const C={};
C.csv=t=>{const rows=[];let r=[],f='',q=false;t=t.replace(/^\ufeff/,'');const sep=(t.split('\n')[0].match(/;/g)||[]).length>(t.split('\n')[0].match(/,/g)||[]).length?';':',';
for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}else if(c=='"')q=true;else if(c==sep){r.push(f);f=''}else if(c=='\n'){r.push(f);rows.push(r);r=[];f=''}else if(c!='\r')f+=c}
if(f||r.length){r.push(f);rows.push(r)}const h=rows.shift().map(x=>x.trim().toUpperCase());return rows.filter(x=>x.some(y=>y.trim())).map(x=>Object.fromEntries(h.map((k,i)=>[k,(x[i]||'').trim()])))};
C.jdate=v=>{const n=parseInt(v,10);if(!n)return'';const y=1900+Math.floor(n/1000),d=n%1000;return new Date(Date.UTC(y,0,d)).toISOString().slice(0,10)};
C.wdate=v=>/^\d{8}/.test(v)?`${v.slice(0,4)}-${v.slice(4,6)}-${v.slice(6,8)}`:(v||'').slice(0,10);
const cmp=s=>s.toUpperCase().replace(/[^A-Z0-9]/g,'');const conf=s=>s.replace(/[OQ]/g,'0').replace(/[IL]/g,'1').replace(/S/g,'5').replace(/B/g,'8').replace(/Z/g,'2').replace(/G/g,'6');
C.cmp=cmp;
C.read=text=>{const T=new Set(),F=new Set();for(const w of text.toUpperCase().split(/[^A-Z0-9\-\/.]+/)){if(!w)continue;for(const p of [w,...w.split('/')]){const c=cmp(p);if(c.length>1){T.add(c);if(/^\d{12,14}$/.test(c))T.add('G'+c.replace(/^0+/,''));const m=c.match(/^01(\d{14})$/);if(m)T.add('G'+m[1].replace(/^0+/,''))}}}
for(const m of text.matchAll(/\d{12,14}/g))T.add('G'+m[0].replace(/^0+/,''));
for(const c of T)if(c.length>=5&&/\d/.test(c))F.add(conf(c));
const all=/\ball\b[^.;:]{0,30}\b(lots?|serials?|batch(es)?|units?|products?|codes?|devices?)\b/i.test(text);
const range=/\d{3}\s*(through|thru|to|–)\s*[A-Z0-9]{0,8}\d{3}/i.test(text)||/\b(prior to|before|manufactured (between|from)|or lower|or earlier)\b/i.test(text);
const lots=/\b(lots?|batch|serials?|s\/?n)\b/i.test(text);return{T,F,all,range,lots}};
C.judge=(N,item,gtin,lot)=>{const i=N.T.has(cmp(item))||(gtin&&N.T.has('G'+cmp(gtin).replace(/^0+/,'')));const l=lot&&cmp(lot).length>3&&N.T.has(cmp(lot));
if(i&&l)return['BLOCK','Item and lot are both in the notice'];if(i&&N.all)return['BLOCK','The notice covers all lots of this item'];
if(i&&lot&&N.F.has(conf(cmp(lot))))return['CHECK','Lot looks almost the same as one in the notice (for example O and 0): read the label'];
if(i&&(N.range||!N.lots))return['CHECK','Item is in the notice, but the lots are given as a range or not at all'];
if(l)return['CHECK','Lot is in the notice, but under another item'];if(i)return['CLEAR','Item is in the notice, but this lot is not listed'];return['','']};
C.load=(jde,wms,ord,items)=>{const M={};const k=(a,b)=>a+'|'+cmp(b);const get=(i,l)=>M[k(i,l)]||(M[k(i,l)]={item:i,lot:l,jde:0,wms:0,wlocs:[],ship:[],open:[]});const I=Object.fromEntries(items.map(x=>[x.LITM,{gtin:x.GTIN,name:x.DESC}]));
for(const r of jde){const m=get(r.LITM,r.LILOTN);m.jde+=+r.LIPQOH;m.jexp=C.jdate(r.IOMMEJ);m.jsts=r.IOLOTS||''}
for(const r of wms){const m=get(r.PRTNUM,r.LOTNUM);m.wms+=+r.UNTQTY;m.wexp=C.wdate(r.EXPIRE_DTE);m.wsts=r.INVSTS;m.wlocs.push(r.STOLOC)}
for(const r of ord){const m=get(r.SDLITM,r.SDLOTN);const o={order:r.SDDOCO,qty:+r.SDSOQS,date:C.jdate(r.SDADDJ),cust:r.CUSTOMER,country:r.COUNTRY};(o.date?m.ship:m.open).push(o)}
return{rows:Object.values(M).map(m=>({...m,gtin:(I[m.item]||{}).gtin||'',name:(I[m.item]||{}).name||''})),I}};
C.diffs=rows=>{const out=[];const D=rows.filter(m=>m.jde!==m.wms).map(m=>({m,d:m.wms-m.jde,used:false}));
for(const a of D){if(a.used)continue;const b=D.find(x=>x!==a&&!x.used&&x.m.item===a.m.item&&x.d===-a.d);if(b){a.used=b.used=true;const[hi,lo]=a.d>0?[a,b]:[b,a];out.push({t:'Lot mix-up',item:a.m.item,lot:`${lo.m.lot} / ${hi.m.lot}`,jde:`${lo.m.jde} / ${hi.m.jde}`,wms:`${lo.m.wms} / ${hi.m.wms}`,d:hi.d,do:`Check the labels of both lots. If the warehouse is right, move ${hi.d} from lot ${lo.m.lot} to ${hi.m.lot} in JDE (Reclassification, P4116).`,pr:1})}}
for(const a of D){if(a.used)continue;const o=a.m.open.find(x=>x.qty===-a.d);if(o){a.used=true;out.push({t:'Shipped, not confirmed',item:a.m.item,lot:a.m.lot,jde:a.m.jde,wms:a.m.wms,d:a.d,do:`Order ${o.order} (${o.cust}) left the warehouse but is still open in JDE. Check the proof of delivery, then confirm the shipment (P4205).`,pr:2})}}
for(const a of D)if(!a.used)out.push({t:'Unexplained',item:a.m.item,lot:a.m.lot,jde:a.m.jde,wms:a.m.wms,d:a.d,do:`Blind count of ${[...new Set(a.m.wlocs)].join(', ')||'the last known location'} and look for open receipts or returns. Adjust in JDE (P4114) only after the cause is written down.`,pr:0});
for(const m of rows){if(m.jde&&m.wms&&m.jexp&&m.wexp&&m.jexp!==m.wexp)out.push({t:'Expiry date differs',item:m.item,lot:m.lot,jde:m.jexp,wms:m.wexp,d:'',do:'Read the date on the label, hold the lot until both systems show the same date, then correct the wrong one (JDE Lot Master, P4108).',pr:1});
if(m.wms&&m.wsts==='HOLD'&&!m.jsts)out.push({t:'Blocked in one system only',item:m.item,lot:m.lot,jde:'available',wms:'hold',d:'',do:'JDE can still promise this lot to a customer. Set the lot to hold in JDE today (Lot Master, P4108) and check that Item Availability (P41202) shows it.',pr:0})}
return out.sort((a,b)=>a.pr-b.pr)};
C.recall=(rows,text)=>{const N=C.read(text);const out=[];for(const m of rows){const[s,w]=C.judge(N,m.item,m.gtin,m.lot);if(s){const shipped=m.ship.reduce((a,o)=>a+o.qty,0),open=m.open.reduce((a,o)=>a+o.qty,0);out.push({...m,s,w,shipped,openq:open,gap:m.jde-m.wms})}}
const o={BLOCK:0,CHECK:1,CLEAR:2};return out.sort((a,b)=>o[a.s]-o[b.s]||a.item.localeCompare(b.item))};
C.expiry=(rows,today,warn)=>{const t=new Date(today);return rows.filter(m=>m.wms>0).map(m=>{const e=[m.jexp,m.wexp].filter(Boolean).sort()[0];const d=Math.round((new Date(e)-t)/864e5);return{...m,exp:e,days:d,act:d<0?'Discard':d<=warn?'Use first':''}}).filter(m=>m.act).sort((a,b)=>a.days-b.days)};
g.C=C;if(typeof module!=='undefined')module.exports=C;
})(typeof window!=='undefined'?window:globalThis);
