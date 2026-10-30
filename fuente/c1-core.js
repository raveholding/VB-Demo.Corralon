/* ===== Corralón Salta · núcleo del módulo (unidades, listas de precio, depósitos, numeración, saldo a favor) ===== */
Object.assign(UNITS,{m2:'m²',m3:'m³',ml:'m lineal',bolsa:'bolsa',barra:'barra',palet:'palet',rollo:'rollo',chapa:'chapa',caja:'caja',atado:'atado'});
MET.favor='Saldo a favor (seña)';
if(typeof PAY_MIX!=='undefined'&&!PAY_MIX.includes('favor'))PAY_MIX.push('favor');
const CORR_INT=['u','bolsa','barra','palet','rollo','chapa','caja','atado'];
const CORR_VEH={volcador:'Camión volcador',pluma:'Camión con pluma',furgon:'Furgón'};
const CORR_ON=()=>isCorralonBuild();
const CS=()=>S.corr||(S.corr=corrState());
const cNum=x=>numAR(x,3);
const CT={};   /* pestaña activa por pantalla */
const cDay=ts=>dmy(dkey(ts));
const cMoney=money;

/* ---------- ayudas de pantalla ---------- */
const cI=(id,label,v,ph,extra)=>`<label for="${id}">${label}</label><input id="${id}" value="${esc(v==null?'':v)}" placeholder="${esc(ph||'')}" autocomplete="off" ${extra||''}>`;
const cN=(id,label,v,ph)=>`<label for="${id}">${label}</label><input id="${id}" inputmode="decimal" value="${esc(v==null?'':v)}" placeholder="${esc(ph||'0')}" autocomplete="off">`;
const cM=(id,label,c)=>`<label for="${id}">${label}</label>${numIn(id,c||0,'0')}`;
const cS=(id,label,opts,sel,extra)=>`<label for="${id}">${label}</label><select id="${id}" ${extra||''}>${opts.map(([v,t])=>`<option value="${esc(v)}"${String(v)===String(sel)?' selected':''}>${esc(t)}</option>`).join('')}</select>`;
function cTabs(key,tabs,def){const cur=CT[key]||def;return `<div class="rtabs" role="tablist" style="display:flex;gap:.4rem;flex-wrap:wrap;margin:.6rem 0">${tabs.map(([v,t,n])=>`<button type="button" role="tab" class="btn sm ${cur===v?'on':''}" data-act="ctab" data-k="${key}" data-v="${v}" aria-selected="${cur===v}">${esc(t)}${n!=null?` <b>${n}</b>`:''}</button>`).join('')}</div>`;}
A.ctab=el=>{CT[el.dataset.k]=el.dataset.v;rerender();};
const cTab=(key,def)=>CT[key]||def;
const cTbl=(heads,rows,empty)=>rows.length?`<div class="tw"><table><thead><tr>${heads.map(h=>`<th${/^>/.test(h)?' class="r"':''}>${esc(String(h).replace(/^>/,''))}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:`<p class="mut sm">${esc(empty||'Sin datos.')}</p>`;
const cKpi=(v,l)=>`<div class="card kpi"><b>${v}</b><span>${esc(l)}</span></div>`;
function cDownload(name,heads,rows){download(name,toCSV(heads,rows),'text/csv;charset=utf-8');}
/* delegado de «change» para los editores en pantalla */
const CCHG={};
document.addEventListener('change',e=>{const el=e.target.closest&&e.target.closest('[data-cchg]');if(el&&CCHG[el.dataset.cchg])CCHG[el.dataset.cchg](el,e);});
const cDT=ts=>fmtDT(ts);

/* ---------- unidades de medida y conversiones ---------- */
const corrUnits=p=>[p.unit].concat((p.conv||[]).map(c=>c.u));
const corrIsInt=u=>CORR_INT.includes(u);
function corrToBase(p,q,u){if(!u||u===p.unit)return r3(q);const c=(p.conv||[]).find(x=>x.u===u);return c?r3(q*c.f):NaN;}
function corrQtyErr(p,q,u){if(!(q>0))return 'La cantidad de «'+p.name+'» debe ser mayor a cero.';
 u=u||p.unit;if(!corrUnits(p).includes(u))return 'La unidad «'+unitLbl(u)+'» no existe para '+p.name+'.';
 if(corrIsInt(u)&&!Number.isInteger(q))return '«'+p.name+'» se vende en '+unitLbl(u)+' enteras.';
 if(Math.abs(q*1000-Math.round(q*1000))>1e-6)return 'Usá como mucho 3 decimales en la cantidad.';
 const qb=corrToBase(p,q,u);if(isNaN(qb))return 'No hay conversión de unidad para '+p.name+'.';
 if(corrIsInt(p.unit)&&Math.abs(qb-Math.round(qb))>1e-9)return '«'+p.name+'» se vende en '+unitLbl(p.unit)+' enteras ('+cNum(q)+' '+unitLbl(u)+' = '+cNum(qb)+').';
 return '';}
const corrConvTxt=p=>(p.conv||[]).map(c=>'1 '+unitLbl(c.u)+' = '+cNum(c.f)+' '+unitLbl(p.unit)).join(' · ');

/* ---------- listas de precio, promos y descuentos por volumen ---------- */
const corrLists=()=>CS().conf.lists;
const corrListName=id=>(corrLists().find(l=>l.id===id)||{name:id}).name;
const corrListPct=id=>{const l=corrLists().find(x=>x.id===id);return l?l.pct:0;};
function corrPromo(p){const t=dkey(now());let best=null;(CS().conf.promos||[]).forEach(pr=>{if(!pr.active)return;if(pr.from&&t<pr.from)return;if(pr.to&&t>pr.to)return;
  if(pr.rubro&&pr.rubro!==p.rubro)return;if(pr.brand&&pr.brand!==p.brand)return;if(!pr.rubro&&!pr.brand)return;if(!best||pr.pct>best.pct)best=pr;});return best;}
const corrVolPct=(p,qb)=>{let b=0;(p.vol||[]).forEach(v=>{if(qb>=v.min&&v.pct>b)b=v.pct;});return b;};
function corrUnitPrice(p,listId,qb){const pr=corrPromo(p);const f=(1+corrListPct(listId)/100)*(1-(pr?pr.pct:0)/100)*(1-corrVolPct(p,qb)/100);return Math.max(1,Math.round(p.price*f));}
function corrMkLine(p,q,u,listId,pctMan){u=u||p.unit;const qb=corrToBase(p,q,u);const price0=corrUnitPrice(p,listId,qb);const pm=+pctMan||0;const price=Math.max(1,Math.round(price0*(1-pm/100)));const pr=corrPromo(p);
 return{pid:p.id,name:p.name,um:p.unit,rubro:p.rubro,brand:p.brand||'',qty:q,uSel:u,qb,price,list:p.price,cost:p.cost,pctMan:pm,vol:corrVolPct(p,qb),promo:pr?pr.pct:0,listId};}
const corrLineAmt=l=>Math.round(l.qb*l.price);
const corrTotal=L=>L.reduce((a,l)=>a+corrLineAmt(l),0);
const corrLineTxt=l=>cNum(l.qty)+' '+unitLbl(l.uSel)+(l.uSel!==l.um?' ('+cNum(l.qb)+' '+unitLbl(l.um)+')':'');
/* descuento manual: arriba del tope sólo con permiso de supervisor */
function corrDiscErr(lines){const mx=CS().conf.maxDisc;const bad=lines.find(l=>l.pctMan>mx);
 if(bad&&!can('discount_auth'))return 'El descuento de '+cNum(bad.pctMan)+' % en «'+bad.name+'» supera el tope de '+mx+' %: lo autoriza un supervisor.';
 return '';}
function corrDiscAudit(lines,ref){lines.filter(l=>l.pctMan>0).forEach(l=>audit('DESCUENTO_MANUAL',ref+' · '+l.name+' · '+cNum(l.pctMan)+' %'+(l.pctMan>CS().conf.maxDisc?' (autorizado por '+(user?user.name:'?')+')':'')));}

/* ---------- depósitos: el principal del producto es el «resto»; los demás guardan cantidades explícitas ---------- */
const corrDeps=()=>CS().deps;
const corrDepName=id=>(CS().deps.find(d=>d.id===id)||{name:'(depósito)'}).name;
const corrMain=p=>p.dep||'d-sal';
function corrStkIn(p,dep){const m=CS().stk[p.id]||{};if(dep!==corrMain(p))return m[dep]||0;return r3(p.stock-Object.values(m).reduce((a,b)=>a+b,0));}
function corrStkMap(p){return corrDeps().map(d=>({dep:d.id,name:d.name,q:corrStkIn(p,d.id)})).filter(x=>x.q!==0);}
function corrExpl(p,dep,delta){if(dep===corrMain(p))return;const m=CS().stk[p.id]||(CS().stk[p.id]={});m[dep]=r3((m[dep]||0)+delta);if(Math.abs(m[dep])<1e-9)delete m[dep];}
/* saca stock de un depósito (venta, remito, merma): devuelve un texto de error o '' */
function corrTake(p,qb,dep){dep=dep||corrMain(p);if(!(qb>0))return 'Cantidad inválida.';
 const have=corrStkIn(p,dep);if(!canOver(p)&&qb>have+1e-9)return 'Sin stock suficiente de '+p.name+' en '+corrDepName(dep)+' (hay '+cNum(have)+' '+unitLbl(p.unit)+').';
 if(dep!==corrMain(p)&&qb>have+1e-9)return 'Sin stock suficiente de '+p.name+' en '+corrDepName(dep)+' (hay '+cNum(have)+').';
 p.stock=r3(p.stock-qb);corrExpl(p,dep,-qb);return '';}
function corrPut(p,qb,dep){dep=dep||corrMain(p);p.stock=r3(p.stock+qb);corrExpl(p,dep,qb);}
function corrMoveDep(p,qb,from,to){if(from===to)return 'Elegí depósitos distintos.';if(!(qb>0))return 'Cantidad inválida.';const have=corrStkIn(p,from);if(qb>have+1e-9)return 'En '+corrDepName(from)+' sólo hay '+cNum(have)+' '+unitLbl(p.unit)+'.';
 corrExpl(p,from,-qb);corrExpl(p,to,qb);return '';}

/* ---------- numeración ---------- */
function corrNext(kind){const q=CS().seq;q[kind]=(q[kind]||0)+1;const n=q[kind];const p4=String(n).padStart(4,'0'),p8=String(n).padStart(8,'0');
 return{presup:'P-'+p4,acopio:'A-'+p4,remito:'R-0001-'+p8,ruta:'HR-'+p4,recibo:'X-0001-'+p8,merma:'M-'+p4,devol:'D-'+p4}[kind]||String(n);}

/* ---------- saldo a favor / señas ---------- */
const corrFavor=cid=>CS().favor.filter(f=>f.cust===cid).reduce((a,f)=>a+f.amount,0);
function corrFavorAdd(cid,amount,concept,ref){CS().favor.push({id:uid(),cust:cid,ts:now(),amount,concept,ref:ref||'',user:user?user.name:'sistema'});}

/* ---------- compromisos de entrega y reposición ---------- */
function corrAcopioPend(a){return a.lines.map(l=>({pid:l.pid,name:l.name,um:l.um,pend:r3(l.qb-(l.entregado||0)),price:l.price})).filter(x=>x.pend>1e-9);}
function corrComprometido(pid){let q=0;CS().acopios.filter(a=>a.status==='abierto').forEach(a=>a.lines.forEach(l=>{if(l.pid===pid)q+=l.qb-(l.entregado||0);}));
 CS().presup.filter(x=>x.status==='pedido').forEach(x=>x.lines.forEach(l=>{if(l.pid===pid)q+=l.qb;}));return r3(q);}
function corrEnCamino(pid){let q=0;(S.pOrders||[]).filter(o=>o.estado==='Solicitada').forEach(o=>(o.items||[]).forEach(i=>{if(i.pid===pid)q+=i.qty;}));return r3(q);}
function corrVentaDiaria(pid,dias){dias=dias||28;const since=now()-dias*86400000;let q=0;S.sales.forEach(s=>{if(s.status!=='ok'||s.ts<since)return;s.items.forEach(i=>{if(i.pid===pid)q+=i.qty;});});return q/dias;}

/* ---------- ganchos sobre el núcleo (se instalan al final, después de los reemplazos del sistema base) ---------- */
function corrHooks(){
 /* una venta en acopio nunca descontó stock: anularla no debe devolverlo */
 const _rs=restock;restock=function(s){if(s&&s.acopio)return;return _rs(s);};
 const _vc=voidCore;voidCore=function(s,reason){const was=(s.status==='ok'||s.status==='pendiente');_vc(s,reason);
  if(was&&s.status==='anulada'){salePays(s).forEach(pp=>{if(pp.m==='favor'&&s.cust)corrFavorAdd(s.cust,pp.a,'Devuelto por anulación de '+s.n,s.id);});
   if(s.acopio){const a=CS().acopios.find(x=>x.id===s.acopio);if(a&&a.status==='abierto'){a.status='cancelado';a.cancelTs=now();audit('ACOPIO_CANCELADO',a.num+' · por anulación de la venta '+s.n);save();}}}};
 const _av=A.voidsale;A.voidsale=function(el,e){const s=S.sales.find(x=>x.id===el.dataset.id);
  if(s&&s.acopio){const a=CS().acopios.find(x=>x.id===s.acopio);if(a&&a.lines.some(l=>(l.entregado||0)>0))return toast('Esta venta es un acopio con entregas hechas: se resuelve con devolución o con «Cancelar saldo» en Acopios.',1);}
  return _av(el,e);};}
