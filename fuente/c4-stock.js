/* ===== Corralón Salta · depósitos, mermas, fraccionamiento, devoluciones, envases y reposición ===== */
const MERMA_MOT={rotura:'Rotura (ej. bolsa de cemento rota)',merma:'Merma / pérdida de peso',desperdicio:'Desperdicio / sobrante inutilizable',obra:'Dañado en descarga o traslado'};
const dpF={q:'',rub:''};
function dpProdOpts(sel){return cpProds().map(p=>[p.id,p.name+' ('+cNum(p.stock)+' '+unitLbl(p.unit)+')']);}
function dpStockRows(){const q=dpF.q.toLowerCase();return cpProds().filter(p=>(!q||(p.name+' '+(p.brand||'')).toLowerCase().includes(q))&&(!dpF.rub||p.rubro===dpF.rub));}
CCHG.dpq=el=>{dpF.q=el.value;rerender();setTimeout(()=>{const e=$('#dp-q');if(e){e.focus();e.setSelectionRange(e.value.length,e.value.length);}},0);};
CCHG.dprub=el=>{dpF.rub=el.value;rerender();};
A.dpMove=el=>{const p=prod(el.dataset.id);if(!p)return;const m=corrStkMap(p);
 modal('Transferir entre depósitos · '+p.name,`<p class="sm">Existencias: ${m.map(x=>esc(x.name)+' <b>'+cNum(x.q)+'</b>').join(' · ')||'sin stock'} (${esc(unitLbl(p.unit))}). El total no cambia.</p>
  ${cS('mv-f','Desde',corrDeps().map(d=>[d.id,d.name+' ('+cNum(corrStkIn(p,d.id))+')']),corrMain(p))}${cS('mv-t','Hacia',corrDeps().map(d=>[d.id,d.name]),corrDeps().find(d=>d.id!==corrMain(p)).id)}${cN('mv-q','Cantidad ('+unitLbl(p.unit)+')','','1')}`,
  {okText:'Transferir',onOk:w=>{const q=parseNum(val('mv-q'));const e=corrQtyErr(p,q,p.unit);if(e)return w._err(e),false;const r=corrMoveDep(p,q,val('mv-f'),val('mv-t'));if(r)return w._err(r),false;
   audit('TRANSFERENCIA_DEPOSITO',p.name+' · '+cNum(q)+' '+unitLbl(p.unit)+' · '+corrDepName(val('mv-f'))+' → '+corrDepName(val('mv-t')));save();toast('Transferido');rerender();}});};
/* ---- bajas por rotura / merma ---- */
function mermaCommit(p,qb,dep,motivo,obs,kind){const e=corrTake(p,qb,dep);if(e)return e;const m={id:uid(),num:corrNext('merma'),ts:now(),pid:p.id,name:p.name,um:p.unit,qb,dep,motivo,obs:obs||'',cost:Math.round(qb*p.cost),user:user?user.name:'sistema',kind:kind||'baja'};
 CS().mermas.push(m);audit('MERMA',m.num+' · '+p.name+' · '+cNum(qb)+' '+unitLbl(p.unit)+' · '+(MERMA_MOT[motivo]||motivo)+' · pérdida '+money(m.cost));save();return '';}
A.dpMerma=()=>{if(!can('corr_depo'))return toast('Sin permiso',1);const P=cpProds();
 modal('Registrar rotura / merma',`${cS('mm-p','Producto',dpProdOpts(),P[0].id)}${cS('mm-d','Depósito',corrDeps().map(d=>[d.id,d.name]),corrMain(P[0]))}${cN('mm-q','Cantidad (unidad base del producto)','','1')}${cS('mm-m','Motivo',Object.entries(MERMA_MOT),'rotura')}${cI('mm-o','Observación','','')}`,
  {okText:'Dar de baja',onOk:w=>{const p=prod(val('mm-p'));const q=parseNum(val('mm-q'));const e=corrQtyErr(p,q,p.unit);if(e)return w._err(e),false;const r=mermaCommit(p,q,val('mm-d'),val('mm-m'),val('mm-o').trim());if(r)return w._err(r),false;toast('Baja registrada');rerender();}});};
A.dpFrac=()=>{if(!can('corr_depo'))return toast('Sin permiso',1);const P=cpProds();
 modal('Fraccionar / cortar',`<p class="sm">Se descuenta el material entero y se suma el fraccionado (ej. 1 barra de 12 m → cortes). Lo que no se aprovecha queda como pérdida valorizada.</p>
  ${cS('fr-s','Material entero',dpProdOpts(),P[0].id)}${cN('fr-sq','Cantidad que se consume','','1')}${cS('fr-t','Producto resultante',dpProdOpts(),P[1].id)}${cN('fr-tq','Cantidad que se obtiene','','1')}${cS('fr-d','Depósito',corrDeps().map(d=>[d.id,d.name]),corrMain(P[0]))}`,
  {okText:'Registrar fraccionamiento',onOk:w=>{const s=prod(val('fr-s')),t=prod(val('fr-t'));if(s.id===t.id)return w._err('Elegí productos distintos.'),false;const sq=parseNum(val('fr-sq')),tq=parseNum(val('fr-tq'));
   let e=corrQtyErr(s,sq,s.unit)||corrQtyErr(t,tq,t.unit);if(e)return w._err(e),false;const dep=val('fr-d');const er=corrTake(s,sq,dep);if(er)return w._err(er),false;corrPut(t,tq,dep);
   const loss=Math.max(0,Math.round(sq*s.cost-tq*t.cost));const m={id:uid(),num:corrNext('merma'),ts:now(),pid:s.id,name:s.name+' → '+t.name,um:s.unit,qb:sq,dep,motivo:'fraccionamiento',obs:'Obtiene '+cNum(tq)+' '+unitLbl(t.unit)+' de '+t.name,cost:loss,user:user?user.name:'sistema',kind:'fraccionamiento'};
   CS().mermas.push(m);audit('FRACCIONAMIENTO',m.num+' · '+cNum(sq)+' '+s.name+' → '+cNum(tq)+' '+t.name+' · pérdida '+money(loss));save();toast('Fraccionamiento registrado');rerender();}});};
/* ---- envases retornables ---- */
const envSaldo=(cid,tipo)=>CS().envMov.filter(m=>m.cust===cid&&(!tipo||m.tipo===tipo)).reduce((a,m)=>a+m.qty,0);
A.envDevol=()=>{if(!can('corr_depo'))return toast('Sin permiso',1);const deb=cpCusts().filter(c=>envSaldo(c.id)>0);if(!deb.length)return toast('Ningún cliente tiene envases pendientes.',1);
 modal('Devolución de envases retornables',`${cS('ev-c','Cliente',deb.map(c=>[c.id,custFull(c)+' (debe '+envSaldo(c.id)+')']),deb[0].id)}${cS('ev-t','Envase',CS().conf.envTipos.map(t=>[t.id,t.name]),'e-pal')}${cN('ev-q','Cantidad devuelta','','1')}${cS('ev-e','Estado',[['ok','Buen estado (vuelve al stock de envases)'],['mal','Roto (se pierde)']],'ok')}`,
  {okText:'Registrar devolución',onOk:w=>{const cid=val('ev-c'),tp=val('ev-t'),q=Math.round(parseNum(val('ev-q'))||0);const s=envSaldo(cid,tp);if(!(q>0))return w._err('Indicá la cantidad.'),false;if(q>s)return w._err('El cliente sólo debe '+s+' de ese envase.'),false;
   CS().envMov.push({id:uid(),ts:now(),cust:cid,tipo:tp,qty:-q,ref:'Devolución '+(val('ev-e')==='ok'?'(buen estado)':'(roto)'),user:user?user.name:'sistema',estado:val('ev-e')});audit('ENVASE_DEVUELTO',custFull(custById(cid))+' · '+q+' '+tp+' · '+val('ev-e'));save();toast('Devolución registrada');rerender();}});};
/* ---- devolución de materiales ---- */
function devSaleOpts(){return S.sales.filter(s=>s.status==='ok'&&!s.acopio&&!s.demo).slice(-40).reverse().map(s=>[s.id,s.n+' · '+cDay(s.ts)+' · '+(s.custName||'Consumidor final')+' · '+money(s.total)]);}
function devReturned(saleId,pid){return CS().devol.filter(d=>d.sale===saleId).reduce((a,d)=>a+d.lines.filter(l=>l.pid===pid).reduce((b,l)=>b+l.qb,0),0);}
A.devNew=()=>{if(!can('void')&&!can('corr_depo'))return toast('Sin permiso',1);const o=devSaleOpts();if(!o.length)return toast('No hay ventas recientes para devolver.',1);
 modal('Devolución de materiales',`${cS('dv-s','Venta',o,o[0][0],'data-cchg="dvsale"')}<div id="dv-l"></div>${cS('dv-e','Estado del material',[['ok','Bueno: reingresa al stock vendible'],['mal','Dañado: no se puede vender (queda como merma)']],'ok')}${cS('dv-d','Reingresa a',corrDeps().map(d=>[d.id,d.name]),'d-sal')}${cI('dv-w','Motivo (obligatorio)','','')}`,
  {wide:true,okText:'Registrar devolución',onOk:w=>{const r=devCommit(val('dv-s'));if(r)return w._err(r),false;rerender();}});CCHG.dvsale({value:val('dv-s')});};
CCHG.dvsale=el=>{const s=S.sales.find(x=>x.id===el.value);const e=$('#dv-l');if(!e||!s)return;e.innerHTML=cTbl(['Material','>Vendido','>Ya devuelto','Devolver'],s.items.map((it,i)=>`<tr><td>${esc(it.name)}</td><td class="r">${cNum(it.qty)}</td><td class="r">${cNum(devReturned(s.id,it.pid))}</td><td><input id="dv-q${i}" inputmode="decimal" placeholder="0" aria-label="Devolver ${esc(it.name)}"></td></tr>`),'');};
function devCommit(saleId){const s=S.sales.find(x=>x.id===saleId);if(!s)return 'Elegí la venta.';const why=val('dv-w').trim();if(why.length<4)return 'Escribí el motivo.';const ok=val('dv-e')==='ok',dep=val('dv-d');const L=[];let monto=0;
 for(let i=0;i<s.items.length;i++){const raw=val('dv-q'+i).trim();if(raw==='')continue;const q=parseNum(raw);if(!(q>0))return 'Revisá la cantidad de '+s.items[i].name+'.';const it=s.items[i];const left=r3(it.qty-devReturned(s.id,it.pid));if(q>left+1e-9)return 'De '+it.name+' sólo se puede devolver '+cNum(left)+'.';
  const p=prod(it.pid);if(p&&corrIsInt(p.unit)&&!Number.isInteger(q))return it.name+' se devuelve en '+unitLbl(p.unit)+' enteras.';
  monto+=Math.round(q*it.price-(it.disc||0)*q/it.qty);L.push({pid:it.pid,name:it.name,qb:q,estado:ok?'bueno':'dañado',dep});}
 if(!L.length)return 'Indicá qué se devuelve.';if(!s.cust&&true){const e=addMov('egreso','gen','Reintegro por devolución '+s.n,monto);if(e)return 'Venta sin cliente: el reintegro sale de la caja y '+e;}
 L.forEach(l=>{const p=prod(l.pid);if(!p)return;if(ok)corrPut(p,l.qb,dep);else{CS().mermas.push({id:uid(),num:corrNext('merma'),ts:now(),pid:p.id,name:p.name,um:p.unit,qb:l.qb,dep,motivo:'obra',obs:'Devolución dañada de '+s.n,cost:Math.round(l.qb*p.cost),user:user?user.name:'sistema',kind:'devolucion'});}});
 const d={id:uid(),num:corrNext('devol'),ts:now(),sale:s.id,saleN:s.n,cust:s.cust||'',lines:L,monto,motivo:why,estado:ok?'bueno':'dañado',user:user?user.name:'sistema'};CS().devol.push(d);
 if(s.cust)corrFavorAdd(s.cust,monto,'Nota de crédito por devolución '+d.num+' de '+s.n,d.id);
 audit('DEVOLUCION',d.num+' · '+s.n+' · '+money(monto)+' · '+(ok?'reingresa al stock':'dañado')+' · '+why);toast('Devolución '+d.num+' por '+money(monto)+(s.cust?': saldo a favor del cliente':': reintegrado de la caja'));save();return '';}

function dpRender(){const tab=cTab('cdep','stock');const P=dpStockRows();const deps=corrDeps();
 let body='';
 if(tab==='stock'){const R=S.rubros.filter(r=>r.kind==='rubro');
  body=`<div class="grid g3" style="align-items:end"><div><label for="dp-q">Buscar</label><input id="dp-q" value="${esc(dpF.q)}" placeholder="Producto o marca" data-cchg="dpq"></div><div>${cS('dp-r','Rubro',[['','Todos']].concat(R.map(r=>[r.id,r.name])),dpF.rub,'data-cchg="dprub"')}</div><div></div></div>
  ${cTbl(['Producto','Unidad'].concat(deps.map(d=>'>'+d.name),['>Total','']),P.map(p=>`<tr><td><b>${esc(p.name)}</b><br><span class="sm mut">${esc(p.brand||'')}${(p.conv||[]).length?' · '+esc(corrConvTxt(p)):''}</span></td><td>${esc(unitLbl(p.unit))}</td>${deps.map(d=>{const q=corrStkIn(p,d.id);return `<td class="r">${q?cNum(q):'<span class="mut">·</span>'}</td>`;}).join('')}<td class="r"><b class="${p.stock<0?'neg':''}">${cNum(p.stock)}</b></td><td><button class="btn sm" data-act="dpMove" data-id="${p.id}">Transferir</button></td></tr>`),'Sin resultados.')}
  <p class="sm mut">Las ventas de mostrador descuentan del depósito principal de cada producto; las entregas de acopio salen del depósito que elijas en el remito.</p>`;}
 else if(tab==='merma'){const M=CS().mermas.slice().reverse();const tot=M.reduce((a,m)=>a+m.cost,0);const byM={};M.forEach(m=>{byM[m.motivo]=(byM[m.motivo]||0)+m.cost;});
  body=`<div class="row"><button class="btn gold" data-act="dpMerma">Registrar rotura / merma</button><button class="btn" data-act="dpFrac">Fraccionar / cortar</button></div>
   <div class="grid g4" style="margin-top:.6rem">${cKpi(money(tot),'Pérdida valorizada (todas)')}${Object.entries(byM).slice(0,3).map(([k,v])=>cKpi(money(v),MERMA_MOT[k]?MERMA_MOT[k].split(' (')[0]:k)).join('')}</div>
   ${cTbl(['N.º','Fecha','Producto','>Cantidad','Depósito','Motivo','>Pérdida','Usuario'],M.map(m=>`<tr><td>${esc(m.num)}</td><td>${cDay(m.ts)}</td><td>${esc(m.name)}${m.obs?`<br><span class="sm mut">${esc(m.obs)}</span>`:''}</td><td class="r">${cNum(m.qb)} ${esc(unitLbl(m.um))}</td><td>${esc(corrDepName(m.dep))}</td><td>${esc(MERMA_MOT[m.motivo]||m.motivo)}</td><td class="r">${money(m.cost)}</td><td>${esc(m.user)}</td></tr>`),'Todavía no hay bajas registradas.')}`;}
 else{const cs=cpCusts().filter(c=>envSaldo(c.id)!==0);const D=CS().devol.slice().reverse();
  body=`<div class="row"><h3 class="sp">Devoluciones de materiales</h3><button class="btn gold" data-act="devNew">Registrar devolución</button></div>
   ${cTbl(['N.º','Fecha','Venta','Cliente','Estado','>Importe','Motivo'],D.map(d=>`<tr><td>${esc(d.num)}</td><td>${cDay(d.ts)}</td><td>${esc(d.saleN)}</td><td>${esc(d.cust?custFull(custById(d.cust)):'Consumidor final')}</td><td><span class="tag ${d.estado==='bueno'?'ok':'bad'}">${d.estado==='bueno'?'Reingresó al stock':'Dañado'}</span></td><td class="r">${money(d.monto)}</td><td class="sm">${esc(d.motivo)}</td></tr>`),'Sin devoluciones.')}
   <div class="row" style="margin-top:1.2rem"><h3 class="sp">Envases retornables (palets, carretes)</h3><button class="btn" data-act="envDevol">Registrar devolución de envases</button></div>
   ${cTbl(['Cliente'].concat(CS().conf.envTipos.map(t=>'>'+t.name),['>Valor en garantía']),cs.map(c=>`<tr><td>${esc(custFull(c))}</td>${CS().conf.envTipos.map(t=>`<td class="r">${envSaldo(c.id,t.id)}</td>`).join('')}<td class="r">${money(CS().conf.envTipos.reduce((a,t)=>a+envSaldo(c.id,t.id)*t.dep,0))}</td></tr>`),'Ningún cliente tiene envases pendientes.')}`;}
 return `<h1>Depósitos, mermas y devoluciones</h1><p class="sm mut">Stock por depósito (salón, áridos, corralón abierto y secundario), bajas por rotura, fraccionamiento, devoluciones de material y envases retornables.</p>
  ${cTabs('cdep',[['stock','Stock por depósito'],['merma','Roturas y mermas',CS().mermas.length],['dev','Devoluciones y envases']],'stock')}${body}`;}
reg('cdep','Depósitos y mermas','box','corr_depo',dpRender,null,'Corralón');

/* ---------- reposición y compras ---------- */
const rpCover=p=>{const v=corrVentaDiaria(p.id);return v>0?Math.floor(p.stock/v):null;};
function rpRows(){return cpProds().map(p=>{const comp=corrComprometido(p.id),cam=corrEnCamino(p.id),vd=corrVentaDiaria(p.id);const libre=r3(p.stock-comp);
  const obj=Math.max(p.max||0,Math.ceil(vd*21));let sug=Math.ceil(obj+comp-p.stock-cam);if(sug<0)sug=0;
  const st=(p.stock<=0||libre<=0&&comp>0)?'quiebre':libre<=(p.min||0)?'minimo':libre<=(p.rop||0)?'reponer':'ok';
  return{p,comp,cam,vd,libre,sug:(st==='ok')?0:sug,st};});}
const RP_TAG={quiebre:['bad','Quiebre'],minimo:['bad','Bajo el mínimo'],reponer:['warn','Punto de reorden'],ok:['ok','Ok']};
A.rpEdit=el=>{const p=prod(el.dataset.id);if(!p||!can('edit_products'))return toast('Sin permiso para editar niveles de stock.',1);
 modal('Niveles de stock · '+p.name,`<div class="grid g3">${cN('rp-mn','Mínimo',p.min,'')}${cN('rp-rop','Punto de reorden',p.rop,'')}${cN('rp-mx','Máximo',p.max,'')}</div><p class="sm mut">Unidad: ${esc(unitLbl(p.unit))}. El punto de reorden dispara la sugerencia de compra.</p>`,
  {okText:'Guardar',onOk:w=>{const a=parseNum(val('rp-mn')),b=parseNum(val('rp-rop')),c=parseNum(val('rp-mx'));if([a,b,c].some(x=>isNaN(x)||x<0))return w._err('Revisá los números.'),false;if(!(a<=b&&b<=c))return w._err('Tiene que cumplirse mínimo ≤ punto de reorden ≤ máximo.'),false;
   audit('NIVELES_STOCK',p.name+' · mín '+p.min+'→'+a+' · reorden '+p.rop+'→'+b+' · máx '+p.max+'→'+c);p.min=a;p.rop=b;p.max=c;save();rerender();}});};
const rpSupFor=key=>(S.suppliers||[]).find(s=>s.ckey===key&&s.activo!==false);
A.rpOC=async()=>{if(!can('purchases'))return toast('Sin permiso',1);const R=rpRows().filter(r=>r.sug>0);if(!R.length)return toast('No hay nada para reponer.',1);const G={};R.forEach(r=>{const k=r.p.sup||'-';(G[k]=G[k]||[]).push(r);});
 const sups=(S.suppliers||[]).filter(s=>s.activo!==false);
 modal('Generar órdenes de compra',`<p class="sm">Una orden por proveedor, con las cantidades sugeridas (objetivo + comprometido − stock − lo que ya viene en camino). Quedan «Solicitadas» para recibirlas en Proveedores y compras.</p>${Object.entries(G).map(([k,L])=>{const sp=rpSupFor(k);
   return `<div class="card" style="margin:.5rem 0"><label for="oc-s-${k}">Proveedor</label><select id="oc-s-${k}">${sups.map(s=>`<option value="${s.id}"${sp&&sp.id===s.id?' selected':''}>${esc(s.razon)}</option>`).join('')}</select><ul class="sm">${L.map(r=>`<li>${cNum(r.sug)} ${esc(unitLbl(r.p.unit))} · ${esc(r.p.name)}</li>`).join('')}</ul></div>`;}).join('')}`,
  {wide:true,okText:'Crear órdenes',onOk:async w=>{if(!sups.length)return w._err('Primero cargá proveedores en Proveedores y compras.'),false;let n=0;
   try{for(const [k,L] of Object.entries(G)){const pid=val('oc-s-'+k);const r=await LOCAL.ocSave({idempotency_key:'corr-oc-'+k+'-'+now(),proveedor_id:pid,estado:'Solicitada',observaciones:'Generada por reposición automática',items:L.map(x=>({producto_id:x.p.id,cantidad:x.sug,precio_costo_pactado:Math.max(0.01,x.p.cost/100)}))});if(r&&r.numero)n++;}}
   catch(e){return w._err('No se pudo crear la orden: '+(e&&e.message||e)),false;}
   audit('OC_REPOSICION',n+' orden(es) generadas');toast(n+' orden(es) de compra creadas');rerender();}});};
function rpRender(){const R=rpRows();const al=R.filter(r=>r.st!=='ok');const f=cTab('crepo','al');const show=f==='al'?al:R;
 return `<div class="row"><h1 class="sp">Reposición y compras</h1><button class="btn gold" data-act="rpOC">Generar órdenes de compra sugeridas</button></div>
  <p class="sm mut">Alertas por stock mínimo, punto de reorden y máximo. El sugerido tiene en cuenta lo <b>vendido en acopio y todavía no entregado</b>, los pedidos reservados y lo que ya viene en camino (órdenes solicitadas).</p>
  <div class="grid g4">${cKpi(R.filter(r=>r.st==='quiebre').length,'En quiebre')}${cKpi(R.filter(r=>r.st==='minimo').length,'Bajo el mínimo')}${cKpi(R.filter(r=>r.st==='reponer').length,'En punto de reorden')}${cKpi(R.reduce((a,r)=>a+(r.sug>0?1:0),0),'Productos a pedir')}</div>
  ${cTabs('crepo',[['al','Con alerta',al.length],['all','Todos',R.length]],'al')}
  ${cTbl(['Producto','>Stock','>Comprometido','>En camino','>Venta diaria','>Cobertura','>Mín / Reorden / Máx','Estado','>Sugerido',''],show.map(r=>{const c=rpCover(r.p);return `<tr><td><b>${esc(r.p.name)}</b><br><span class="sm mut">${esc(r.p.brand||'')}</span></td><td class="r">${cNum(r.p.stock)} ${esc(unitLbl(r.p.unit))}</td><td class="r">${r.comp?cNum(r.comp):'·'}</td><td class="r">${r.cam?cNum(r.cam):'·'}</td><td class="r">${r.vd?cNum(Math.round(r.vd*100)/100):'·'}</td><td class="r">${c==null?'·':c+' d'}</td><td class="r">${cNum(r.p.min)} / ${cNum(r.p.rop)} / ${cNum(r.p.max)}</td><td><span class="tag ${RP_TAG[r.st][0]}">${RP_TAG[r.st][1]}</span></td><td class="r"><b>${r.sug?cNum(r.sug):'·'}</b></td><td><button class="btn sm" data-act="rpEdit" data-id="${r.p.id}">Niveles</button></td></tr>`;}),'No hay productos con alerta.')}`;}
reg('crepo','Reposición y compras','list','purchases',rpRender,null,'Corralón');
