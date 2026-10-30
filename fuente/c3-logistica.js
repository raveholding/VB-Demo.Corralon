/* ===== Corralón Salta · remitos, hoja de ruta, vehículos y envases retornables ===== */
const REM_EST=['Pendiente de carga','En viaje','Entregado','Cancelado'];
const REM_TAG={'Pendiente de carga':'warn','En viaje':'sim','Entregado':'ok','Cancelado':'bad'};
const remTag=r=>`<span class="tag ${REM_TAG[r.estado]||''}">${esc(r.estado)}</span>`;
function corrVehReq(lines){let v='';lines.forEach(l=>{const p=prod(l.pid);if(!p||!p.veh)return;if(p.veh==='pluma')v='pluma';else if(!v)v=p.veh;});return v;}
function corrRemitoNew(o){const lines=o.lines.map(l=>({pid:l.pid,name:l.name,um:l.um,qb:l.qb,dep:l.dep||''}));
 let kg=0,m3=0;lines.forEach(l=>{const p=prod(l.pid);if(p){kg+=l.qb*(p.kg||0);m3+=l.qb*(p.m3||0);}});
 const r={id:uid(),num:corrNext('remito'),ts:now(),tipo:o.tipo||'venta',cust:o.cust||'',custName:o.custName||'Consumidor final',lines,addr:o.addr||'',zona:o.zona||'',estado:'Pendiente de carga',acopio:o.acopio||'',saleId:o.saleId||'',desc:o.desc||'',
  palets:o.palets||0,kg:Math.round(kg),m3:Math.round(m3*100)/100,veh:corrVehReq(lines),ruta:'',hist:[{ts:now(),estado:'Pendiente de carga',user:user?user.name:'sistema'}]};
 CS().remitos.push(r);
 if(r.palets>0&&r.cust)CS().envMov.push({id:uid(),ts:now(),cust:r.cust,tipo:'e-pal',qty:r.palets,ref:r.num,user:user?user.name:'sistema'});
 audit('REMITO_EMITIDO',r.num+' · '+r.custName+' · '+r.kg+' kg · '+r.m3+' m³'+(r.zona?' · '+r.zona:''));save();return r;}
function remSet(r,est,extra){r.estado=est;r.hist.push(Object.assign({ts:now(),estado:est,user:user?user.name:'sistema'},extra||{}));}
const rtById=id=>CS().rutas.find(x=>x.id===id);
function remFmtLines(r){return r.lines.map(l=>cNum(l.qb)+' '+unitLbl(l.um)+' '+l.name).join(' · ');}

A.remVer=el=>{const r=CS().remitos.find(x=>x.id===el.dataset.id);if(!r)return;
 const t=[`${S.tenant.name.toUpperCase()} — REMITO ${r.num}`,`Fecha: ${cDT(r.ts)}`,`Cliente: ${r.custName}`,`Destino: ${r.addr||'(retira en mostrador)'}${r.zona?' · '+r.zona:''}`,`Estado: ${r.estado}`,'',...r.lines.map((l,i)=>`${i+1}) ${l.name} — ${cNum(l.qb)} ${unitLbl(l.um)}${l.dep?'  (sale de '+corrDepName(l.dep)+')':''}`),'',`Peso estimado: ${r.kg} kg · Volumen: ${r.m3} m³${r.veh?' · Vehículo: '+CORR_VEH[r.veh]:''}`,r.palets?`Palets retornables: ${r.palets}`:'',r.desc?r.desc:'','','Recibí conforme: ____________________   Aclaración / DNI: ____________________'].filter(x=>x!==null&&x!==undefined).join('\n');
 const hist=r.hist.map(h=>`${cDT(h.ts)} · ${h.estado} · ${h.user}${h.rec?' · recibió '+h.rec:''}`).join('\n');
 modal('Remito '+r.num,`<pre style="white-space:pre-wrap;font:13px/1.45 ui-monospace,Menlo,Consolas,monospace;margin:0">${esc(t)}</pre><h4>Seguimiento</h4><pre class="sm" style="white-space:pre-wrap;margin:0">${esc(hist)}</pre>`,{wide:true,okText:'Descargar .txt',cancelText:'Cerrar',onOk:()=>{download('remito-'+r.num+'.txt',t,'text/plain;charset=utf-8');return false;}});};
A.remViaje=el=>{const r=CS().remitos.find(x=>x.id===el.dataset.id);if(!r||r.estado!=='Pendiente de carga')return;remSet(r,'En viaje');audit('REMITO_EN_VIAJE',r.num);save();rerender();};
A.remEntregado=el=>{const r=CS().remitos.find(x=>x.id===el.dataset.id);if(!r||!['Pendiente de carga','En viaje'].includes(r.estado))return;
 modal('Entrega de '+r.num,`<p class="sm">${esc(r.custName)} · ${esc(remFmtLines(r))}</p>${cI('re-n','Quién recibió (nombre y DNI)','','')}`,{okText:'Confirmar entrega',onOk:w=>{if(val('re-n').trim().length<4)return w._err('Indicá quién recibió.'),false;
  remSet(r,'Entregado',{rec:val('re-n').trim()});audit('REMITO_ENTREGADO',r.num+' · recibió '+val('re-n').trim());save();toast('Entrega registrada');rerender();}});};
A.remCancel=el=>{const r=CS().remitos.find(x=>x.id===el.dataset.id);if(!r||!['Pendiente de carga','En viaje'].includes(r.estado))return;
 const back=r.tipo==='acopio';
 modal('Cancelar remito '+r.num,`<p>${back?'El material <b>vuelve al stock</b> (al depósito de origen) y el pendiente del acopio se restituye.':'El envío se cancela; la venta no se modifica.'}</p>${cI('rc-w','Motivo (obligatorio)','','')}`,
  {okText:'Cancelar remito',onOk:w=>{if(val('rc-w').trim().length<4)return w._err('Escribí el motivo.'),false;
   if(back){r.lines.forEach(l=>{const p=prod(l.pid);if(p)corrPut(p,l.qb,l.dep||corrMain(p));});const a=CS().acopios.find(x=>x.id===r.acopio);
    if(a){r.lines.forEach(l=>{const al=a.lines.find(x=>x.pid===l.pid);if(al)al.entregado=Math.max(0,r3((al.entregado||0)-l.qb));});if(a.status==='completado')a.status='abierto';}}
   if(r.palets>0&&r.cust)CS().envMov.push({id:uid(),ts:now(),cust:r.cust,tipo:'e-pal',qty:-r.palets,ref:r.num+' (cancelado)',user:user?user.name:'sistema'});
   if(r.ruta){const rt=rtById(r.ruta);if(rt)rt.remitos=rt.remitos.filter(x=>x!==r.id);r.ruta='';}
   remSet(r,'Cancelado',{why:val('rc-w').trim()});audit('REMITO_CANCELADO',r.num+' · '+val('rc-w').trim());save();rerender();}});};

/* ---------- vehículos y hoja de ruta ---------- */
const vehOf=id=>CS().conf.veh.find(v=>v.id===id);
function rtCheck(rems,v){const kg=rems.reduce((a,r)=>a+r.kg,0),m3=Math.round(rems.reduce((a,r)=>a+r.m3,0)*100)/100;const errs=[];
 rems.forEach(r=>{if(r.veh&&r.veh!==v.type&&!(r.veh==='volcador'&&false))errs.push('El remito '+r.num+' exige '+CORR_VEH[r.veh]+'.');});
 if(kg>v.capKg)errs.push('Excede la carga: '+kg+' kg sobre '+v.capKg+' kg.');if(m3>v.capM3)errs.push('Excede el volumen: '+m3+' m³ sobre '+v.capM3+' m³.');return{kg,m3,errs};}
function rtPick(){return $$('.rt-ck:checked').map(e=>e.dataset.id);}
A.rtArmar=()=>{const ids=rtPick();if(!ids.length)return toast('Tildá los remitos que van en el mismo viaje.',1);const rems=ids.map(id=>CS().remitos.find(r=>r.id===id));
 const tipos=[...new Set(rems.map(r=>r.veh).filter(Boolean))];const sug=CS().conf.veh.find(v=>v.active&&(tipos.length?tipos.includes(v.type):true))||CS().conf.veh[0];const kg=rems.reduce((a,r)=>a+r.kg,0);
 modal('Armar hoja de ruta',`<p class="sm">${rems.length} remito(s) · ${kg} kg · ${Math.round(rems.reduce((a,r)=>a+r.m3,0)*100)/100} m³${tipos.length?' · exige '+tipos.map(t=>CORR_VEH[t]).join(' + '):''}</p>
  ${cS('rt-v','Vehículo',CS().conf.veh.filter(v=>v.active).map(v=>[v.id,v.name+' · '+v.capKg+' kg / '+v.capM3+' m³']),sug.id,'data-cchg="rtveh"')}<div id="rt-chk" class="sm" style="margin:.4rem 0"></div>
  ${cI('rt-d','Fecha de salida',dkey(now()+86400000),'AAAA-MM-DD')}${cI('rt-ch','Chofer','Chofer camión volcador (ejemplo)','')}`,
  {okText:'Armar hoja de ruta',onOk:w=>{const v=vehOf(val('rt-v'));const c=rtCheck(rems,v);if(c.errs.length)return w._err(c.errs.join(' ')),false;if(!/^\d{4}-\d{2}-\d{2}$/.test(val('rt-d')))return w._err('La fecha va como AAAA-MM-DD.'),false;
   const rt={id:uid(),num:corrNext('ruta'),fecha:val('rt-d'),veh:v.id,vehName:v.name,chofer:val('rt-ch').trim(),remitos:ids.slice(),estado:'Armada',kg:c.kg,m3:c.m3,ts:now(),user:user?user.name:'sistema'};
   CS().rutas.push(rt);rems.forEach(r=>{r.ruta=rt.id;});audit('HOJA_DE_RUTA',rt.num+' · '+v.name+' · '+ids.length+' remitos · '+c.kg+' kg');save();toast('Hoja de ruta '+rt.num+' armada');rerender();}});
 const upd=()=>{const v=vehOf(val('rt-v'));const c=rtCheck(rems,v);const e=$('#rt-chk');if(e)e.innerHTML=c.errs.length?`<div class="errbox">${esc(c.errs.join(' '))}</div>`:`<div class="okbox">Carga ${c.kg} de ${v.capKg} kg · volumen ${c.m3} de ${v.capM3} m³: entra.</div>`;};
 CCHG.rtveh=upd;upd();};
A.rtSalir=el=>{const rt=rtById(el.dataset.id);if(!rt||rt.estado!=='Armada')return;rt.remitos.forEach(id=>{const r=CS().remitos.find(x=>x.id===id);if(r&&r.estado==='Pendiente de carga')remSet(r,'En viaje');});rt.estado='En viaje';audit('RUTA_EN_VIAJE',rt.num);save();rerender();};
A.rtCerrar=el=>{const rt=rtById(el.dataset.id);if(!rt||rt.estado!=='En viaje')return;
 modal('Cerrar '+rt.num,`<p class="sm">Marcá lo que se entregó. Lo no entregado vuelve a «Pendiente de carga» para otra ruta.</p>${rt.remitos.map(id=>{const r=CS().remitos.find(x=>x.id===id);return `<label class="chk"><input type="checkbox" class="rc-ck" data-id="${id}" checked> ${esc(r.num)} · ${esc(r.custName)} · ${r.kg} kg</label>`;}).join('')}${cI('rc-rec','Recibió / firma (nombre)','','')}`,
  {okText:'Cerrar hoja de ruta',onOk:w=>{const rec=val('rc-rec').trim();const ok=$$('.rc-ck').filter(e=>e.checked).map(e=>e.dataset.id);if(ok.length&&rec.length<3)return w._err('Indicá el nombre de quien recibió.'),false;
   rt.remitos.forEach(id=>{const r=CS().remitos.find(x=>x.id===id);if(!r)return;if(ok.includes(id))remSet(r,'Entregado',{rec});else{remSet(r,'Pendiente de carga',{why:'no entregado en '+rt.num});r.ruta='';}});
   rt.remitos=rt.remitos.filter(id=>ok.includes(id));rt.estado='Cerrada';audit('RUTA_CERRADA',rt.num+' · entregados '+ok.length);save();rerender();}});};
A.rtQuitar=el=>{const rt=rtById(el.dataset.rt);if(!rt||rt.estado!=='Armada')return;rt.remitos=rt.remitos.filter(x=>x!==el.dataset.id);const r=CS().remitos.find(x=>x.id===el.dataset.id);if(r)r.ruta='';if(!rt.remitos.length){rt.estado='Anulada';}save();rerender();};
A.vehSave=()=>{if(!isAdm())return toast('Sólo el administrador edita vehículos.',1);
 modal('Nuevo vehículo',`${cI('vh-n','Nombre','','Camión chasis 10 t')}${cS('vh-t','Tipo',Object.entries(CORR_VEH),'volcador')}${cN('vh-kg','Capacidad de carga (kg)','','9000')}${cN('vh-m','Capacidad de volumen (m³)','','6')}`,
  {okText:'Agregar',onOk:w=>{const kg=parseNum(val('vh-kg')),m=parseNum(val('vh-m'));if(val('vh-n').trim().length<3)return w._err('Poné un nombre.'),false;if(!(kg>0)||!(m>0))return w._err('Cargá capacidad de kg y de m³.'),false;
   CS().conf.veh.push({id:uid(),name:val('vh-n').trim(),type:val('vh-t'),capKg:Math.round(kg),capM3:m,active:true});audit('VEHICULO_ALTA',val('vh-n'));save();rerender();}});};
A.vehToggle=el=>{if(!isAdm())return;const v=vehOf(el.dataset.id);if(v){v.active=!v.active;save();rerender();}};

function logRender(){const R=CS().remitos.slice().reverse();const tab=cTab('cent','rem');const pend=R.filter(r=>r.estado==='Pendiente de carga'&&!r.ruta);const fe=cTab('centf','act');
 const cnt=e=>R.filter(r=>r.estado===e).length;
 let body='';
 if(tab==='rem'){const show=fe==='act'?R.filter(r=>['Pendiente de carga','En viaje'].includes(r.estado)):fe==='all'?R:R.filter(r=>r.estado===fe);
  body=cTabs('centf',[['act','Abiertos',cnt('Pendiente de carga')+cnt('En viaje')],['Entregado','Entregados',cnt('Entregado')],['Cancelado','Cancelados',cnt('Cancelado')],['all','Todos',R.length]],'act')+
   cTbl(['Remito','Fecha','Cliente / destino','Carga','Estado',''],show.map(r=>`<tr><td><b>${esc(r.num)}</b><br><span class="sm mut">${esc(r.tipo==='acopio'?'Entrega de acopio':'Venta con envío')}</span></td><td>${cDay(r.ts)}</td><td>${esc(r.custName)}<br><span class="sm mut">${esc(r.addr||'Retira en mostrador')}${r.zona?' · '+esc(r.zona):''}</span></td>
    <td class="sm">${r.kg} kg · ${r.m3} m³${r.veh?`<br>${esc(CORR_VEH[r.veh])}`:''}${r.ruta?`<br><span class="tag sim">${esc((rtById(r.ruta)||{}).num||'')}</span>`:''}</td><td>${remTag(r)}</td>
    <td><div class="row"><button class="btn sm" data-act="remVer" data-id="${r.id}">Ver</button>${r.estado==='Pendiente de carga'&&!r.ruta?`<button class="btn sm" data-act="remViaje" data-id="${r.id}">En viaje</button>`:''}${['Pendiente de carga','En viaje'].includes(r.estado)?`<button class="btn sm gold" data-act="remEntregado" data-id="${r.id}">Entregado</button><button class="btn sm red" data-act="remCancel" data-id="${r.id}">Cancelar</button>`:''}</div></td></tr>`),'No hay remitos en esta vista.');}
 else if(tab==='ruta'){const zonas={};pend.forEach(r=>{(zonas[r.zona||'Sin zona']=zonas[r.zona||'Sin zona']||[]).push(r);});
  const G=Object.entries(zonas).map(([z,L])=>`<div class="card" style="margin:.5rem 0"><div class="row"><b class="sp">${esc(z)}</b><span class="sm mut">${L.reduce((a,r)=>a+r.kg,0)} kg · ${Math.round(L.reduce((a,r)=>a+r.m3,0)*100)/100} m³</span></div>${L.map(r=>`<label class="chk" style="padding:.25rem 0"><input type="checkbox" class="rt-ck" data-id="${r.id}"> <span><b>${esc(r.num)}</b> · ${esc(r.custName)} · ${r.kg} kg${r.veh?' · exige '+esc(CORR_VEH[r.veh]):''}<br><span class="sm mut">${esc(remFmtLines(r))}</span></span></label>`).join('')}</div>`).join('');
  const RT=CS().rutas.slice().reverse().filter(r=>r.estado!=='Anulada');
  body=`<h3>Remitos sin asignar, agrupados por zona</h3>${G||'<p class="mut sm">No hay remitos pendientes sin ruta.</p>'}${pend.length?'<button class="btn gold" data-act="rtArmar">Armar hoja de ruta con los tildados</button>':''}
   <h3 style="margin-top:1.2rem">Hojas de ruta</h3>${RT.map(rt=>`<div class="card" style="margin:.5rem 0"><div class="row"><b class="sp">${esc(rt.num)} · ${esc(rt.vehName)} · ${esc(rt.fecha)}</b><span class="tag ${rt.estado==='Cerrada'?'ok':rt.estado==='En viaje'?'sim':'warn'}">${esc(rt.estado)}</span></div>
    <p class="sm mut">Chofer: ${esc(rt.chofer||'—')} · carga ${rt.kg} kg de ${vehOf(rt.veh)?vehOf(rt.veh).capKg:'?'} kg · ${rt.m3} m³</p>
    ${rt.remitos.map(id=>{const r=CS().remitos.find(x=>x.id===id);return r?`<div class="row sm" style="padding:.15rem 0"><span class="sp">${esc(r.num)} · ${esc(r.custName)} · ${esc(r.addr||'')} · ${remTag(r)}</span>${rt.estado==='Armada'?`<button class="btn sm" data-act="rtQuitar" data-rt="${rt.id}" data-id="${r.id}">Quitar</button>`:''}</div>`:'';}).join('')}
    <div class="row" style="margin-top:.4rem">${rt.estado==='Armada'?`<button class="btn sm gold" data-act="rtSalir" data-id="${rt.id}">Sale a reparto</button>`:''}${rt.estado==='En viaje'?`<button class="btn sm gold" data-act="rtCerrar" data-id="${rt.id}">Cerrar y registrar entregas</button>`:''}</div></div>`).join('')||'<p class="mut sm">Todavía no hay hojas de ruta.</p>'}`;}
 else{body=`<div class="row"><h3 class="sp">Vehículos y capacidad de carga</h3>${isAdm()?'<button class="btn sm" data-act="vehSave">Agregar vehículo</button>':''}</div>`+cTbl(['Vehículo','Tipo','>Carga máx.','>Volumen máx.','Estado',''],CS().conf.veh.map(v=>`<tr><td>${esc(v.name)}</td><td>${esc(CORR_VEH[v.type]||v.type)}</td><td class="r">${v.capKg} kg</td><td class="r">${v.capM3} m³</td><td><span class="tag ${v.active?'ok':''}">${v.active?'Activo':'Inactivo'}</span></td><td>${isAdm()?`<button class="btn sm" data-act="vehToggle" data-id="${v.id}">${v.active?'Desactivar':'Activar'}</button>`:''}</td></tr>`),'')+'<p class="sm mut">Al armar la hoja de ruta se controla el tipo de vehículo que exige cada material (áridos → volcador; hierros y chapas → pluma) y que el peso y el volumen entren en el vehículo.</p>';}
 return `<h1>Remitos y hoja de ruta</h1><p class="sm mut">Remitos de salida vinculados a la venta o al acopio, con seguimiento, y armado de las rutas de reparto por zona y tipo de vehículo.</p>
  <div class="grid g4">${cKpi(cnt('Pendiente de carga'),'Pendientes de carga')}${cKpi(cnt('En viaje'),'En viaje')}${cKpi(cnt('Entregado'),'Entregados')}${cKpi(CS().rutas.filter(r=>r.estado==='Armada').length,'Rutas armadas')}</div>
  ${cTabs('cent',[['rem','Remitos'],['ruta','Hoja de ruta'],['veh','Vehículos']],'rem')}${body}`;}
reg('cent','Remitos y hoja de ruta','truck',null,logRender,null,'Corralón');SCREENS.cent.show=()=>can('sell')||can('corr_depo');
