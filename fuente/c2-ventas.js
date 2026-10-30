/* ===== Corralón Salta · presupuestos, mostrador, señas y acopios ===== */
let CPD=null;   /* borrador del presupuesto en pantalla */
const cpCusts=()=>S.customers.filter(c=>!c.elim);
const cpProds=()=>S.products.filter(p=>p.active&&!p.archived&&p.price>0).slice().sort((a,b)=>rubName(a.rubro).localeCompare(rubName(b.rubro))||a.name.localeCompare(b.name));
function cpState(pr){if(['vendido','acopio','anulado','pedido'].includes(pr.status))return pr.status;return now()>pr.vence?'vencido':'vigente';}
const CP_TAG={vigente:['ok','Vigente'],vencido:['bad','Vencido'],pedido:['warn','Pedido reservado'],vendido:['ok','Vendido'],acopio:['sim','En acopio'],anulado:['bad','Anulado']};
const cpTag=pr=>{const s=cpState(pr),t=CP_TAG[s];return `<span class="tag ${t[0]}">${t[1]}</span>`;};
const cpCust=pr=>pr.cust?custById(pr.cust):null;
function cCredit(cid){const c=custById(cid);if(!c)return '';const deuda=debtOf(cid),lim=c.limit||0,od=typeof wsOverdue==='function'?wsOverdue(cid):[];const fav=corrFavor(cid);
 return `<div class="${od.length||(lim>0&&deuda>lim)?'errbox':'okbox'} sm"><b>${esc(custFull(c))}</b> · lista <b>${esc(corrListName(c.plist||'efectivo'))}</b> · límite ${lim?money(lim):'<b>sin crédito</b>'} · debe ${money(deuda)}${lim?' · disponible '+money(Math.max(0,lim-deuda)):''}${od.length?` · <b>${od.length} comprobante(s) vencido(s)</b>: no puede comprar a cuenta corriente`:''}${fav>0?` · saldo a favor <b>${money(fav)}</b>`:''}</div>`;}

/* ---------- editor ---------- */
function cpNew(){CPD={id:'',cust:'',listId:'efectivo',days:CS().conf.validDays,notes:'',lines:[]};}
function cpReprice(){CPD.lines=CPD.lines.map(l=>{const p=prod(l.pid);return p?corrMkLine(p,l.qty,l.uSel,CPD.listId,l.pctMan):l;});}
function cpUnitOpts(pid){const p=prod(pid);if(!p)return '';return corrUnits(p).map(u=>`<option value="${esc(u)}">${esc(unitLbl(u))}${u!==p.unit?' (= '+cNum(corrToBase(p,1,u))+' '+unitLbl(p.unit)+')':''}</option>`).join('');}
function cpEditorHtml(){const d=CPD;if(!d)return '';const P=cpProds();let grp='',opts='';
 P.forEach(p=>{if(p.rubro!==grp){if(grp)opts+='</optgroup>';grp=p.rubro;opts+=`<optgroup label="${esc(rubName(p.rubro))}">`;}opts+=`<option value="${esc(p.id)}">${esc(p.name)} — ${money(corrUnitPrice(p,d.listId,1))} / ${esc(unitLbl(p.unit))}</option>`;});if(grp)opts+='</optgroup>';
 const first=P[0];
 const rows=d.lines.map((l,i)=>{const hint=[l.vol?'volumen −'+l.vol+' %':'',l.promo?'promo −'+l.promo+' %':'',l.pctMan?'desc. −'+cNum(l.pctMan)+' %':''].filter(Boolean).join(' · ');
  return `<tr><td><b>${esc(l.name)}</b>${hint?`<br><span class="sm mut">${esc(hint)}</span>`:''}</td><td class="r">${esc(corrLineTxt(l))}</td><td class="r">${money(l.price)} / ${esc(unitLbl(l.um))}</td><td class="r"><b>${money(corrLineAmt(l))}</b></td><td><button class="btn sm red" data-act="cpDel" data-i="${i}" aria-label="Quitar ${esc(l.name)}">Quitar</button></td></tr>`;}).join('');
 return `<div class="card" id="cp-ed" style="margin:1rem 0"><h3>${d.id?'Editar presupuesto':'Nuevo presupuesto / venta'}</h3>
 <div class="grid g3">
  <div>${cS('cp-cust','Cliente',[['','Consumidor final / sin cliente']].concat(cpCusts().map(c=>[c.id,custFull(c)+(c.plist&&c.plist!=='efectivo'?' · '+corrListName(c.plist):'')])),d.cust,'data-cchg="cpcust"')}</div>
  <div>${cS('cp-list','Lista de precios',corrLists().map(l=>[l.id,l.name+(l.pct?' ('+(l.pct>0?'+':'')+l.pct+' %)':'')]),d.listId,'data-cchg="cplist"')}</div>
  <div>${cI('cp-days','Validez (días)',d.days,'5','inputmode="numeric" data-cchg="cpdays"')}</div></div>
 ${d.cust?cCredit(d.cust):''}
 <div class="card" style="background:#faf8f3;margin:.6rem 0"><div class="grid g4" style="align-items:end">
  <div style="grid-column:span 2">${cS('cp-p','Producto',P.map(p=>[p.id,p.name]),first?first.id:'','data-cchg="cpprod"').replace(/<option[\s\S]*<\/select>/,opts+'</select>')}</div>
  <div>${cN('cp-q','Cantidad','','1')}</div>
  <div><label for="cp-u">Unidad</label><select id="cp-u">${first?cpUnitOpts(first.id):''}</select></div>
  <div>${cN('cp-d','Desc. manual %','','0')}</div>
  <div><button class="btn dark" data-act="cpAdd" style="width:100%">Agregar renglón</button></div></div>
  <p class="sm mut" id="cp-conv">${first?esc(corrConvTxt(first)):''}</p></div>
 ${d.lines.length?cTbl(['Producto','>Cantidad','>Precio','>Importe',''],[rows],''):'<p class="mut sm">Todavía no hay renglones.</p>'}
 <div class="row" style="margin-top:.6rem"><b class="sp" style="font-size:1.2rem">Total ${money(corrTotal(d.lines))}</b>
  <span class="sm mut">Descuento manual hasta ${CS().conf.maxDisc} %; arriba de eso lo autoriza un supervisor.</span></div>
 <label for="cp-notes">Observaciones</label><input id="cp-notes" value="${esc(d.notes)}" maxlength="160" data-cchg="cpnotes">
 <div class="row" style="margin-top:.8rem"><button class="btn gold" data-act="cpSave">Guardar presupuesto</button><button class="btn dark" data-act="cpSaveGo" data-m="venta">Guardar y cobrar ahora</button><button class="btn" data-act="cpSaveGo" data-m="acopio">Guardar y pasar a acopio</button><button class="btn ghost" data-act="cpCancel">Cancelar</button></div></div>`;}
function cpPaintEd(){const e=$('#cp-ed');if(e){const keep=['cp-q','cp-d'].map(id=>val(id));e.outerHTML=cpEditorHtml();}else rerender();}
CCHG.cpcust=el=>{CPD.cust=el.value;const c=custById(el.value);if(c)CPD.listId=c.plist||'efectivo';cpReprice();cpPaintEd();};
CCHG.cplist=el=>{CPD.listId=el.value;cpReprice();cpPaintEd();};
CCHG.cpdays=el=>{CPD.days=Math.max(1,Math.min(60,Math.round(parseNum(el.value))||CS().conf.validDays));};
CCHG.cpnotes=el=>{CPD.notes=el.value.slice(0,160);};
CCHG.cpprod=el=>{const u=$('#cp-u');if(u)u.innerHTML=cpUnitOpts(el.value);const p=prod(el.value);const c=$('#cp-conv');if(c&&p)c.textContent=corrConvTxt(p)||('Se vende por '+unitLbl(p.unit)+'.');};
A.cpNew=()=>{if(!can('sell'))return toast('Sin permiso',1);cpNew();rerender();};
A.cpCancel=()=>{CPD=null;rerender();};
A.cpAdd=()=>{if(!CPD)return;const p=prod(val('cp-p'));if(!p)return toast('Elegí un producto.',1);const q=parseNum(val('cp-q')),u=val('cp-u')||p.unit;
 const e=corrQtyErr(p,q,u);if(e)return toast(e,1);const pm=val('cp-d').trim()===''?0:parseNum(val('cp-d'));if(isNaN(pm)||pm<0||pm>60)return toast('El descuento va de 0 a 60 %.',1);
 const ln=corrMkLine(p,q,u,CPD.listId,pm);const ex=CPD.lines.findIndex(x=>x.pid===p.id&&x.uSel===u&&x.pctMan===pm);
 if(ex>=0){const t=CPD.lines[ex];CPD.lines[ex]=corrMkLine(p,r3(t.qty+q),u,CPD.listId,pm);}else CPD.lines.push(ln);
 CPD.lines=CPD.lines.map(l=>corrMkLine(prod(l.pid),l.qty,l.uSel,CPD.listId,l.pctMan));   /* el descuento por volumen depende de la cantidad total */
 cpPaintEd();};
A.cpDel=el=>{CPD.lines.splice(+el.dataset.i,1);cpPaintEd();};
function cpValidate(){if(!CPD||!CPD.lines.length)return 'Agregá al menos un renglón.';const de=corrDiscErr(CPD.lines);if(de)return de;
 const c=custById(CPD.cust);if(c&&c.status==='suspendido')return 'El cliente está suspendido.';return '';}
function cpSaveCore(){const e=cpValidate();if(e){toast(e,1);return null;}
 const c=custById(CPD.cust);const ts=now();let pr=CPD.id?CS().presup.find(x=>x.id===CPD.id):null;
 const data={cust:CPD.cust,custName:c?custFull(c):'',listId:CPD.listId,days:CPD.days,vence:ts+CPD.days*86400000,notes:CPD.notes,lines:JSON.parse(JSON.stringify(CPD.lines)),total:corrTotal(CPD.lines)};
 if(pr){Object.assign(pr,data,{ts});audit('PRESUPUESTO_EDITADO',pr.num+' · '+money(pr.total));}
 else{pr=Object.assign({id:uid(),num:corrNext('presup'),ts,status:'vigente',user:user?user.name:'sistema'},data);CS().presup.push(pr);audit('PRESUPUESTO_CREADO',pr.num+' · '+(pr.custName||'consumidor final')+' · '+money(pr.total)+' · lista '+corrListName(pr.listId));}
 corrDiscAudit(pr.lines,pr.num);save();return pr;}
A.cpSave=()=>{const pr=cpSaveCore();if(!pr)return;CPD=null;toast('Presupuesto '+pr.num+' guardado');rerender();};
A.cpSaveGo=el=>{const pr=cpSaveCore();if(!pr)return;CPD=null;rerender();cpConvModal(pr.id,el.dataset.m);};
A.cpEdit=el=>{const pr=CS().presup.find(x=>x.id===el.dataset.id);if(!pr)return;if(cpState(pr)==='vendido'||cpState(pr)==='acopio'||pr.status==='anulado')return toast('Ya no se puede editar.',1);
 CPD={id:pr.id,cust:pr.cust,listId:pr.listId,days:pr.days,notes:pr.notes||'',lines:JSON.parse(JSON.stringify(pr.lines))};rerender();};
A.cpVoid=el=>{const pr=CS().presup.find(x=>x.id===el.dataset.id);if(!pr||!['vigente','vencido','pedido'].includes(pr.status))return;
 confirmBox('Anular presupuesto '+pr.num,'El presupuesto deja de estar disponible. Queda en auditoría.',()=>{pr.status='anulado';audit('PRESUPUESTO_ANULADO',pr.num);save();rerender();},'Anular');};
function cpText(pr){const c=cpCust(pr);const L=pr.lines.map((l,i)=>`${i+1}) ${l.name} — ${corrLineTxt(l)} × ${money(l.price)}/${unitLbl(l.um)} = ${money(corrLineAmt(l))}`);
 return [`${S.tenant.name.toUpperCase()} — PRESUPUESTO ${pr.num}`,`Fecha: ${cDay(pr.ts)} · Válido hasta: ${cDay(pr.vence)}`,`Cliente: ${pr.custName||'Consumidor final'}`,`Lista de precios: ${corrListName(pr.listId)}`,'',...L,'',`TOTAL: ${money(pr.total)}`,pr.notes?('Obs.: '+pr.notes):'',
  'Precios de ejemplo, IVA incluido. Por la variación de precios, el presupuesto vale sólo hasta la fecha indicada.'].filter(x=>x!==null).join('\n');}
A.cpView=el=>{const pr=CS().presup.find(x=>x.id===el.dataset.id);if(!pr)return;const t=cpText(pr);
 modal('Presupuesto '+pr.num,`<pre style="white-space:pre-wrap;font:13px/1.45 ui-monospace,Menlo,Consolas,monospace;margin:0">${esc(t)}</pre>`,{wide:true,okText:'Descargar .txt',cancelText:'Cerrar',onOk:()=>{download('presupuesto-'+pr.num+'.txt',t,'text/plain;charset=utf-8');return false;}});};
A.cpWa=el=>{const pr=CS().presup.find(x=>x.id===el.dataset.id);if(!pr)return;const c=cpCust(pr);openExternal('https://wa.me/'+(c&&c.wa?String(c.wa).replace(/\D/g,''):'')+'?text='+encodeURIComponent(cpText(pr)));};
A.cpRenew=el=>{const pr=CS().presup.find(x=>x.id===el.dataset.id);if(!pr)return;const old=pr.total;
 pr.lines=pr.lines.map(l=>{const p=prod(l.pid);return p?corrMkLine(p,l.qty,l.uSel,pr.listId,l.pctMan):l;});pr.total=corrTotal(pr.lines);pr.ts=now();pr.vence=now()+pr.days*86400000;pr.status='vigente';
 audit('PRESUPUESTO_RENOVADO',pr.num+' · '+money(old)+' → '+money(pr.total));save();toast('Renovado con precios de hoy: '+money(old)+' → '+money(pr.total));rerender();};
A.cpPedido=el=>{const pr=CS().presup.find(x=>x.id===el.dataset.id);if(!pr||cpState(pr)!=='vigente')return toast('Sólo se reserva un presupuesto vigente.',1);pr.status='pedido';audit('PEDIDO_RESERVADO',pr.num+' · '+money(pr.total));save();$$('#modal-root .ov').forEach(o=>o.remove());toast('Pedido reservado: el material queda comprometido.');rerender();};

/* ---------- conversión: cobrar / acopio / pedido ---------- */
const CP_METHODS=[['efectivo','Efectivo'],['transferencia','Transferencia'],['debito','Débito'],['credito','Crédito'],['fiado','Cuenta corriente']];
function cpConvModal(id,mode){const pr=CS().presup.find(x=>x.id===id);if(!pr)return;const st=cpState(pr);
 if(st==='vencido')return modal('Presupuesto vencido · '+pr.num,`<p>Venció el <b>${cDay(pr.vence)}</b>. Por la variación de precios no se cobra a los valores viejos: se <b>renueva con los precios de hoy</b> y recién ahí se convierte.</p>`,{okText:'Renovar con precios de hoy',onOk:()=>{A.cpRenew({dataset:{id}});}});
 if(!['vigente','pedido'].includes(pr.status))return toast('Este presupuesto ya no se puede convertir.',1);
 const c=cpCust(pr);const fav=c?corrFavor(c.id):0;const acop=mode==='acopio';
 if(acop&&!c)return toast('El acopio necesita un cliente identificado.',1);
 modal((acop?'Pasar a acopio · ':'Cobrar · ')+pr.num,`<p class="sm">Total <b>${money(pr.total)}</b> · lista ${esc(corrListName(pr.listId))}${acop?'. <b>Se congela el precio</b>; el stock se descuenta recién al emitir cada remito de entrega.':''}</p>${c?cCredit(c.id):''}
  <div class="grid g2"><div>${cS('pm-1','Medio de pago',CP_METHODS,'efectivo')}</div><div>${cN('pm-1a','Importe ($) — vacío = todo',pr.total?'':'')}</div>
  <div>${cS('pm-2','Segundo medio (opcional)',[['','— ninguno —']].concat(CP_METHODS),'')}</div><div class="sm mut" style="align-self:end">El segundo medio cubre el resto.</div></div>
  ${fav>0?`<label class="chk"><input type="checkbox" id="pm-fav"> Usar saldo a favor (hasta ${money(fav)})</label>`:''}
  <label class="chk"><input type="checkbox" id="pm-arca"> Emitir factura electrónica (ARCA, simulada)</label>
  ${acop?'':`${cS('pm-ent','Entrega',[['mostrador','Retira en mostrador'],['envio','Envío a domicilio (genera remito)']],'mostrador','data-cchg="pment"')}<div id="pm-env" hidden>${cI('pm-addr','Dirección de entrega',c?c.addr:'','Calle y número')}${cI('pm-zona','Zona',c?c.zone:'','Zona norte')}</div>`}`,
  {okText:acop?'Congelar precio y pasar a acopio':'Cobrar',onOk:w=>{const r=cpCommit(pr,acop?'acopio':'venta');if(r){w._err(r);return false;}}});}
CCHG.pment=el=>{const e=$('#pm-env');if(e)e.hidden=el.value!=='envio';};
A.cpConv=el=>cpConvModal(el.dataset.id,el.dataset.m||'venta');
function cpCommit(pr,mode){const c=cpCust(pr);const total=pr.total;const m1=val('pm-1'),m2=val('pm-2');let a1=val('pm-1a').trim()===''?null:cents(val('pm-1a'));
 if(a1!==null&&(isNaN(a1)||a1<=0))return 'El importe del primer medio debe ser mayor a cero.';
 const favChk=$('#pm-fav')&&$('#pm-fav').checked;let favAmt=0;if(favChk){favAmt=Math.min(corrFavor(c.id),total);}
 const rest=total-favAmt;const pays=[];if(favAmt>0)pays.push({m:'favor',a:favAmt});
 if(rest>0){if(m2){if(m2===m1)return 'Los dos medios deben ser distintos.';if(a1===null)return 'Con dos medios indicá el importe del primero.';if(a1>=rest)return 'El importe del primer medio debe ser menor al total para que haya un segundo.';pays.push({m:m1,a:a1},{m:m2,a:rest-a1});}
  else{if(a1!==null&&a1!==rest)return 'Con un solo medio el importe debe ser '+money(rest)+' (o dejalo vacío).';pays.push({m:m1,a:rest});}}
 if(pays.some(p=>p.m==='fiado')&&!c)return 'La cuenta corriente exige identificar al cliente.';
 if(mode==='acopio'&&!c)return 'El acopio necesita un cliente identificado.';
 const dc=corrDiscErr(pr.lines);if(dc)return dc;
 const envio=!!($('#pm-ent')&&$('#pm-ent').value==='envio');const addr=val('pm-addr').trim(),zona=val('pm-zona').trim();if(envio&&addr.length<4)return 'Indicá la dirección de entrega.';
 const lines=pr.lines.map(l=>({pid:l.pid,name:l.name+(l.uSel!==l.um?' ['+corrLineTxt(l)+']':''),rubro:l.rubro,qty:l.qb,price:l.price,cost:l.cost,unit:l.um,list:l.list}));
 const arca=!!($('#pm-arca')&&$('#pm-arca').checked);
 const r=commitSale(pays.length>1?'mixto':pays[0].m,arca,'local',lines,{custId:c?c.id:'',pays});
 if(r.err){if(r.credit&&can('credit_ov'))setTimeout(()=>wsCommitErr(r),50);return r.err;}
 const sale=r.sale;sale.cpres=pr.id;sale.plist=pr.listId;
 pays.filter(p=>p.m==='favor').forEach(p=>corrFavorAdd(c.id,-p.a,'Aplicado a la venta '+sale.n,sale.id));
 pr.saleId=sale.id;pr.saleN=sale.n;
 if(mode==='acopio'){   /* el acopio vende y cobra pero NO entrega: se devuelve el descuento de stock que hizo la venta */
  pr.lines.forEach(l=>{const p=prod(l.pid);if(p)p.stock=r3(p.stock+l.qb);});
  const a={id:uid(),num:corrNext('acopio'),cust:c.id,custName:custFull(c),ts:now(),saleId:sale.id,saleN:sale.n,presup:pr.id,listId:pr.listId,total,paid:sale.paid,status:'abierto',user:user?user.name:'sistema',
   lines:pr.lines.map(l=>({pid:l.pid,name:l.name,um:l.um,uSel:l.uSel,qty:l.qty,qb:l.qb,price:l.price,cost:l.cost,entregado:0})),remitos:[]};
  CS().acopios.push(a);sale.acopio=a.id;pr.status='acopio';pr.acopio=a.id;audit('ACOPIO_CREADO',a.num+' · '+a.custName+' · precio congelado · '+money(total)+' · venta '+sale.n);toast('Acopio '+a.num+' creado. Precio congelado.');}
 else{pr.status='vendido';if(envio){const rm=corrRemitoNew({tipo:'venta',cust:c?c.id:'',custName:c?custFull(c):'Consumidor final',lines:pr.lines.map(l=>({pid:l.pid,name:l.name,um:l.um,qb:l.qb})),addr,zona,saleId:sale.id,desc:'Envío de la venta '+sale.n});toast('Venta '+sale.n+' cobrada · remito '+rm.num+' pendiente de carga');}
  else toast('Venta '+sale.n+' cobrada ('+money(total)+')');}
 if(typeof printSale==='function'&&mode!=='acopio'&&false)printSale(sale.id);
 save();rerender();return '';}

/* ---------- señas y saldos a favor ---------- */
A.cSena=el=>{if(!can('cash_mov')&&!can('sell'))return toast('Sin permiso',1);const pre=el&&el.dataset?el.dataset.cust:'';
 if(!openSess())return toast('Abrí la caja para recibir una seña.',1);
 modal('Registrar seña / anticipo',`<p class="sm">La seña queda como <b>saldo a favor</b> del cliente y se puede aplicar a una venta o a un acopio. El efectivo entra a la caja hoy.</p>
  ${cS('sn-c','Cliente',cpCusts().map(c=>[c.id,custFull(c)]),pre||'')}${cN('sn-a','Importe ($)','','0')}${cS('sn-m','Medio',[['efectivo','Efectivo'],['transferencia','Transferencia']],'efectivo')}${cI('sn-n','Concepto','Seña de materiales','')}`,
  {okText:'Registrar seña',onOk:w=>{const c=custById(val('sn-c'));const a=cents(val('sn-a'));if(!c)return w._err('Elegí el cliente.'),false;if(!(a>0))return w._err('Indicá el importe.'),false;
   const m=val('sn-m');if(m==='efectivo'){const e=addMov('ingreso','cobr','Seña · '+custFull(c),a);if(e)return w._err(e),false;}
   corrFavorAdd(c.id,a,(val('sn-n').trim()||'Seña')+' ('+MET[m]+')','');audit('SENA_REGISTRADA',custFull(c)+' · '+money(a)+' · '+MET[m]);save();toast('Seña registrada: saldo a favor '+money(corrFavor(c.id)));rerender();}});};

/* ---------- pantalla: Presupuestos ---------- */
function cpRender(){const L=CS().presup.slice().reverse();const f=cTab('cpres','act');
 const by=s=>L.filter(p=>cpState(p)===s);const vig=by('vigente'),ven=by('vencido'),ped=by('pedido');
 const show=f==='act'?L.filter(p=>['vigente','pedido'].includes(cpState(p))):f==='ven'?ven:f==='cerr'?L.filter(p=>['vendido','acopio','anulado'].includes(cpState(p))):L;
 const rows=show.map(p=>{const st=cpState(p);const open=st==='vigente'||st==='pedido'||st==='vencido';
  return `<tr><td><b>${esc(p.num)}</b></td><td>${cDay(p.ts)}</td><td>${esc(p.custName||'Consumidor final')}</td><td>${esc(corrListName(p.listId))}</td><td class="r"><b>${money(p.total)}</b></td><td>${cDay(p.vence)}</td><td>${cpTag(p)}${p.saleN?` <span class="sm mut">${esc(p.saleN)}</span>`:''}</td>
  <td><div class="row"><button class="btn sm" data-act="cpView" data-id="${p.id}">Ver</button><button class="btn sm" data-act="cpWa" data-id="${p.id}">WhatsApp</button>${open?`<button class="btn sm" data-act="cpEdit" data-id="${p.id}">Editar</button><button class="btn sm gold" data-act="cpConv" data-id="${p.id}" data-m="venta">${st==='vencido'?'Renovar':'Cobrar'}</button><button class="btn sm" data-act="cpConv" data-id="${p.id}" data-m="acopio">Acopio</button>${st==='vigente'?`<button class="btn sm" data-act="cpPedido" data-id="${p.id}">Reservar pedido</button>`:''}<button class="btn sm red" data-act="cpVoid" data-id="${p.id}">Anular</button>`:''}</div></td></tr>`;});
 return `<div class="row"><h1 class="sp">Presupuestos y mostrador</h1>${can('sell')?'<button class="btn gold" data-act="cpNew">Nuevo presupuesto / venta</button><button class="btn" data-act="cSena">Registrar seña</button>':''}</div>
  <p class="sm mut">Presupuestos con validez (por la variación de precios). Un presupuesto vigente se convierte <b>sin volver a cargar nada</b> en venta con remito, factura electrónica, acopio o pedido reservado.</p>
  <div class="grid g4">${cKpi(vig.length,'Presupuestos vigentes')}${cKpi(money(vig.reduce((a,p)=>a+p.total,0)),'Valor vigente')}${cKpi(ped.length,'Pedidos reservados')}${cKpi(ven.length,'Vencidos (a renovar)')}</div>
  ${cpEditorHtml()}${cTabs('cpres',[['act','Vigentes y pedidos',vig.length+ped.length],['ven','Vencidos',ven.length],['cerr','Cerrados'],['all','Todos',L.length]],'act')}
  ${cTbl(['N.º','Fecha','Cliente','Lista','>Total','Vence','Estado',''],rows,'No hay presupuestos en esta vista.')}`;}

A.cgo=el=>go(el.dataset.id);
/* ---------- acopios ---------- */
const acPendVal=a=>a.lines.reduce((s,l)=>s+Math.round((l.qb-(l.entregado||0))*l.price),0);
const acAvance=a=>{const t=a.lines.reduce((s,l)=>s+l.qb*l.price,0);return t?Math.round(100*(1-acPendVal(a)/t)):100;};
function acRender(){const L=CS().acopios.slice().reverse();const f=cTab('cacop','ab');const ab=L.filter(a=>a.status==='abierto');
 const show=f==='ab'?ab:f==='ok'?L.filter(a=>a.status==='completado'):f==='x'?L.filter(a=>a.status==='cancelado'):L;
 const old=ab.filter(a=>now()-(a.lastTs||a.ts)>45*86400000).length;
 const rows=show.map(a=>{const pend=corrAcopioPend(a);return `<tr><td><b>${esc(a.num)}</b><br><span class="sm mut">${esc(a.saleN||'')}</span></td><td>${cDay(a.ts)}</td><td>${esc(a.custName)}</td><td class="r">${money(a.total)}</td>
  <td style="min-width:150px"><div class="bar"><i style="width:${acAvance(a)}%"></i></div><span class="sm mut">${acAvance(a)} % entregado</span></td><td class="r"><b>${money(acPendVal(a))}</b></td>
  <td><span class="tag ${a.status==='abierto'?'warn':a.status==='completado'?'ok':'bad'}">${a.status==='abierto'?'Abierto':a.status==='completado'?'Completado':'Cancelado'}</span></td>
  <td><div class="row"><button class="btn sm" data-act="acVer" data-id="${a.id}">Detalle</button>${a.status==='abierto'?`<button class="btn sm gold" data-act="acEntregar" data-id="${a.id}">Entregar</button><button class="btn sm red" data-act="acCancel" data-id="${a.id}">Cancelar saldo</button>`:''}</div></td></tr>`;});
 return `<div class="row"><h1 class="sp">Acopios (venta a futuro)</h1><button class="btn" data-act="cgo" data-id="cpres">Nuevo desde un presupuesto</button></div>
  <p class="sm mut">El material se <b>vende y se cobra con el precio congelado</b>, pero se entrega por tandas: el stock baja recién cuando se emite cada remito. Cada tanda queda registrada con lo entregado y lo que falta.</p>
  <div class="grid g4">${cKpi(ab.length,'Acopios abiertos')}${cKpi(money(ab.reduce((s,a)=>s+acPendVal(a),0)),'Valor pendiente de entrega')}${cKpi(new Set(ab.map(a=>a.cust)).size,'Clientes con material a entregar')}${cKpi(old,'Sin entregas hace 45+ días')}</div>
  ${cTabs('cacop',[['ab','Abiertos',ab.length],['ok','Completados'],['x','Cancelados'],['all','Todos']],'ab')}
  ${cTbl(['N.º','Fecha','Cliente','>Total','Avance','>Pendiente','Estado',''],rows,'No hay acopios en esta vista.')}`;}
A.acVer=el=>{const a=CS().acopios.find(x=>x.id===el.dataset.id);if(!a)return;const R=CS().remitos.filter(r=>r.acopio===a.id);
 modal('Acopio '+a.num+' · '+a.custName,`<p class="sm">Venta ${esc(a.saleN)} · precio congelado el ${cDay(a.ts)} · total ${money(a.total)}</p>
  ${cTbl(['Material','>Comprado','>Entregado','>Pendiente','>Precio'],a.lines.map(l=>`<tr><td>${esc(l.name)}</td><td class="r">${cNum(l.qb)} ${esc(unitLbl(l.um))}</td><td class="r">${cNum(l.entregado||0)}</td><td class="r"><b>${cNum(r3(l.qb-(l.entregado||0)))}</b></td><td class="r">${money(l.price)}</td></tr>`),'')}
  <h4>Entregas</h4>${cTbl(['Remito','Fecha','Estado','Detalle'],R.map(r=>`<tr><td>${esc(r.num)}</td><td>${cDay(r.ts)}</td><td>${remTag(r)}</td><td class="sm">${esc(r.lines.map(l=>cNum(l.qb)+' '+unitLbl(l.um)+' '+l.name).join(' · '))}</td></tr>`),'Todavía no se entregó nada.')}`,{wide:true,ok:false,cancelText:'Cerrar'});};
A.acEntregar=el=>{const a=CS().acopios.find(x=>x.id===el.dataset.id);if(!a||a.status!=='abierto')return;const pend=corrAcopioPend(a);const c=custById(a.cust);
 modal('Entregar acopio '+a.num,`<p class="sm">Cantidad a cargar en este remito (entrega parcial). Queda registrado lo entregado y lo que resta.</p>
  <div class="tw"><table><thead><tr><th>Material</th><th class="r">Pendiente</th><th>Cantidad a entregar</th><th>Sale de</th></tr></thead><tbody>${pend.map((x,i)=>{const p=prod(x.pid);const have=p?corrStkMap(p):[];
   return `<tr><td>${esc(x.name)}</td><td class="r">${cNum(x.pend)} ${esc(unitLbl(x.um))}</td><td><input id="ae-q${i}" inputmode="decimal" value="${cNum(x.pend).replace(/\./g,'')}" aria-label="Cantidad de ${esc(x.name)}"></td>
   <td><select id="ae-d${i}">${corrDeps().map(d=>`<option value="${d.id}"${d.id===corrMain(p)?' selected':''}>${esc(d.name)} (${cNum(corrStkIn(p,d.id))})</option>`).join('')}</select></td></tr>`;}).join('')}</tbody></table></div>
  ${cI('ae-addr','Dirección de entrega',c?c.addr:'','')}${cI('ae-zona','Zona',c?c.zone:'','')}
  <label class="chk"><input type="checkbox" id="ae-pal"> Va sobre palets retornables</label><div id="ae-palq" hidden>${cN('ae-palq-n','Cantidad de palets','', '1')}</div>`,
  {wide:true,okText:'Emitir remito',onOk:w=>{const items=[];for(let i=0;i<pend.length;i++){const q=parseNum(val('ae-q'+i));if(val('ae-q'+i).trim()===''||q===0)continue;if(!(q>0))return w._err('Revisá la cantidad de '+pend[i].name+'.'),false;
     if(q>pend[i].pend+1e-9)return w._err('No podés entregar más de lo pendiente de '+pend[i].name+' ('+cNum(pend[i].pend)+').'),false;
     const p=prod(pend[i].pid);if(corrIsInt(p.unit)&&!Number.isInteger(q))return w._err(p.name+' se entrega en '+unitLbl(p.unit)+' enteras.'),false;items.push({pid:pend[i].pid,qb:q,dep:val('ae-d'+i)});}
    if(!items.length)return w._err('Indicá qué se entrega.'),false;const addr=val('ae-addr').trim();if(addr.length<4)return w._err('Indicá la dirección de entrega.'),false;
    const pal=$('#ae-pal').checked?Math.round(parseNum(val('ae-palq-n'))||0):0;if($('#ae-pal').checked&&!(pal>0))return w._err('Indicá cuántos palets.'),false;
    const r=acEmitir(a,items,{addr,zona:val('ae-zona').trim(),palets:pal});if(r.err)return w._err(r.err),false;toast('Remito '+r.rem.num+' emitido ('+(a.status==='completado'?'acopio completado':'quedan '+money(acPendVal(a))+' por entregar')+')');rerender();}});
 const ck=$('#ae-pal');if(ck)ck.addEventListener('change',()=>{$('#ae-palq').hidden=!ck.checked;});};
/* emite el remito de una entrega de acopio: todo o nada (verifica stock de todos los renglones antes de tocar nada) */
function acEmitir(a,items,o){const need={};
 for(const it of items){const p=prod(it.pid);const l=a.lines.find(x=>x.pid===it.pid);if(!p||!l)return{err:'Material inexistente.'};if(it.qb>r3(l.qb-(l.entregado||0))+1e-9)return{err:'Excede lo pendiente de '+l.name+'.'};
  const k=it.pid+'|'+it.dep;need[k]=(need[k]||0)+it.qb;}
 for(const k in need){const [pid,dep]=k.split('|');const p=prod(pid);const have=corrStkIn(p,dep);if(need[k]>have+1e-9&&(!canOver(p)||dep!==corrMain(p)))return{err:'Sin stock suficiente de '+p.name+' en '+corrDepName(dep)+' (hay '+cNum(have)+' '+unitLbl(p.unit)+').'};}
 items.forEach(it=>{const p=prod(it.pid);const l=a.lines.find(x=>x.pid===it.pid);p.stock=r3(p.stock-it.qb);corrExpl(p,it.dep,-it.qb);l.entregado=r3((l.entregado||0)+it.qb);});
 a.lastTs=now();const rem=corrRemitoNew({tipo:'acopio',cust:a.cust,custName:a.custName,lines:items.map(it=>{const p=prod(it.pid);return{pid:p.id,name:p.name,um:p.unit,qb:it.qb,dep:it.dep};}),addr:o.addr,zona:o.zona,acopio:a.id,saleId:a.saleId,desc:'Entrega de acopio '+a.num,palets:o.palets||0});
 a.remitos.push(rem.id);if(corrAcopioPend(a).length===0){a.status='completado';a.doneTs=now();}
 audit('ACOPIO_ENTREGA',a.num+' · remito '+rem.num+' · '+items.map(i=>cNum(i.qb)+' '+prod(i.pid).name).join(', ').slice(0,200));save();return{rem};}
A.acCancel=el=>{const a=CS().acopios.find(x=>x.id===el.dataset.id);if(!a||a.status!=='abierto')return;const v=acPendVal(a);if(a.lines.every(l=>!(l.entregado>0))&&false)return;
 modal('Cancelar saldo de '+a.num,`<p>Lo que falta entregar vale <b>${money(v)}</b>. Al cancelar, ese importe queda como <b>saldo a favor</b> de ${esc(a.custName)} (se aplica a una venta o a otro acopio). Lo ya entregado no se toca.</p>${cI('ac-why','Motivo (obligatorio)','','')}`,
  {okText:'Cancelar saldo',onOk:w=>{if(val('ac-why').trim().length<4)return w._err('Escribí el motivo.'),false;
   if(v>0)corrFavorAdd(a.cust,v,'Saldo del acopio '+a.num+' cancelado',a.id);a.status='cancelado';a.cancelTs=now();a.cancelWhy=val('ac-why').trim();audit('ACOPIO_SALDO_CANCELADO',a.num+' · '+money(v)+' a saldo a favor · '+a.cancelWhy);save();toast('Saldo a favor de '+money(v)+' para '+a.custName);rerender();}});};

reg('cpres','Presupuestos y mostrador','file','sell',cpRender,null,'Corralón');
reg('cacop','Acopios','box','sell',acRender,null,'Corralón');
