/* ===== Corralón Salta · datos de ejemplo (historial, acopios, remitos, cheques, mermas…) — todo rotulado «ejemplo» ===== */
function corrExtras(){if(!isCorralonBuild())return;
 S.customers=corrCustomers();S.loyalty.ledger=[];S.members=[];S.plans=[];S.coupons=[];
 S.sales=S.sales.filter(s=>!(s.demo&&/^hs/.test(s.id)));
 const C=S.corr;['presup','acopios','remitos','rutas','mermas','devol','envMov','favor','cheques','retenc','banco','recibos','ops'].forEach(k=>{C[k]=[];});C.seq={presup:0,acopio:0,remito:0,ruta:0,recibo:0,merma:0,devol:0};
 let seed=29;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff;};
 const hs=S.sessions.find(s=>s.id==='hist-demo');if(!hs)S.sessions.push({id:'hist-demo',caja:S.tenant.caja,openedBy:'ADMIN',openedAt:Date.now()-30*86400000,opening:0,closedAt:Date.now()-86400000,demo:true});
 const pq=(p)=>{const r=p.rubro;const R=(a,b)=>a+Math.floor(rnd()*(b-a+1));
  if(r==='c-cem')return p.id==='cal-25'||p.id==='peg-25'?R(5,40):R(10,96);if(r==='c-ari')return R(4,12);if(r==='c-hie')return p.unit==='kg'?R(3,15):R(12,90);if(r==='c-lad')return R(300,2400);if(r==='c-rev')return R(8,70);if(p.unit==='kg')return R(2,10);if(p.unit==='ml')return R(50,300);return R(1,5);};
 const pool=S.products.filter(p=>p.active&&p.price>0);const cs=S.customers;const obra=cs.filter(c=>c.plist!=='efectivo'||c.limit>0);const dbt={};
 const mk=(id,d,k,cu,items,m,doc)=>{const total=items.reduce((a,i)=>a+Math.round(i.qty*i.price),0);S.seq[S.tenant.caja]=(S.seq[S.tenant.caja]||0)+1;const ts=Date.now()-d*86400000-Math.floor(rnd()*8*3600000)-3*3600000;
  let fi=0;if(m==='fiado')fi=total;
  const s={id,n:S.tenant.caja+'-'+S.seq[S.tenant.caja],ts,user:cu?'Vendedor':'Mostrador',caja:S.tenant.caja,sessId:'hist-demo',items,total,method:m,doc:doc||'ticket_interno',status:'ok',fee:0,channel:'local',cust:cu?cu.id:'',custName:cu?custFull(cu):'',coupon:'',benefit:null,recv:0,fiado:fi>0,pays:[{m,a:total,fee:0}],fiadoAmt:fi,paid:total-fi,balance:fi,vuelto:0,pstate:fi?'pendiente':'pagada',demo:true,plist:cu?cu.plist:'efectivo'};
  if(fi&&cu&&cu.term>0){s.term=cu.term;s.due=ts+cu.term*86400000;}S.sales.push(s);return s;};
 const line=(p,cu,listId)=>{const q=pq(p);const l=corrMkLine(p,q,p.unit,listId,0);return{pid:p.id,name:p.name,rubro:p.rubro,qty:l.qb,price:l.price,cost:p.cost,list:p.price,disc:0};};
 for(let d=28;d>=1;d--){const n=3+Math.floor(rnd()*4);for(let k=0;k<n;k++){const isObra=rnd()<0.5;const cu=isObra?obra[Math.floor(rnd()*obra.length)]:null;if(cu&&cu.id==='cc4')continue;
   const nl=1+Math.floor(rnd()*(isObra?4:2));const items=[];const listId=cu?cu.plist:'efectivo';
   for(let j=0;j<nl;j++){const p=pool[Math.floor(rnd()*pool.length)];if(items.some(i=>i.pid===p.id))continue;items.push(line(p,cu,listId));}
   if(!items.length)continue;const total=items.reduce((a,i)=>a+Math.round(i.qty*i.price),0);let m;
   if(cu){const r=rnd();m=cu.limit>0&&r<0.45?'fiado':r<0.8?'transferencia':'efectivo';
    if(m==='fiado'&&(d<2||(cu.term>0&&d>=cu.term-1)||((dbt[cu.id]||0)+total)>cu.limit*0.5))m='transferencia';if(m==='fiado')dbt[cu.id]=(dbt[cu.id]||0)+total;}
   else m=['efectivo','efectivo','debito','credito','transferencia'][Math.floor(rnd()*5)];
   mk('hs'+d+'_'+k,d,k,cu,items,m,cu&&cu.taxid&&rnd()<0.7?'factura_pendiente_cae':'ticket_interno');}}
 /* Hnos. Ortiz: una venta a cuenta corriente de hace 40 días (plazo 15) → comprobante vencido → ventas bloqueadas */
 {const cu=cs.find(c=>c.id==='cc4');const items=['cem-50','hie-8','lad-hue'].map((id,i)=>{const p=prod(id);const q=[12,20,400][i];const l=corrMkLine(p,q,p.unit,'gremio',0);return{pid:p.id,name:p.name,rubro:p.rubro,qty:l.qb,price:l.price,cost:p.cost,list:p.price,disc:0};});mk('hs-ortiz',40,0,cu,items,'fiado','ticket_interno');}
 /* presupuestos */
 const pl=(id,q,u,list)=>corrMkLine(prod(id),q,u||prod(id).unit,list,0);const mkP=(cu,list,lines,o)=>{const c=cs.find(x=>x.id===cu);const pr=Object.assign({id:uid(),num:corrNext('presup'),ts:now(),status:'vigente',user:'Vendedor',cust:cu||'',custName:c?custFull(c):'',listId:list,days:5,notes:'',lines,total:corrTotal(lines)},o||{});pr.vence=(pr.ts)+pr.days*86400000;if(o&&o.back){pr.ts-=o.back*86400000;pr.vence=pr.ts+pr.days*86400000;}C.presup.push(pr);return pr;};
 mkP('cc2','gremio',[pl('cer-45',3,'caja','gremio'),pl('peg-25',8,'bolsa','gremio'),pl('pas-1',6,'u','gremio'),pl('por-60',5,'caja','gremio')],{notes:'Casa Lavalle: baños y cocina (ejemplo)'});
 mkP('cc5','efectivo',[pl('cer-45',12,'caja','efectivo'),pl('peg-25',5,'bolsa','efectivo')],{back:12,notes:'Presupuesto viejo: venció (ejemplo)'});
 mkP('cc1','mayor',[pl('cem-50',4,'palet','mayor'),pl('hie-12',100,'barra','mayor'),pl('hie-8',120,'barra','mayor')],{status:'pedido',notes:'Reservado para la losa del 3.º piso (ejemplo)'});
 /* acopios: venta con precio congelado + entregas parciales */
 const mkA=(cu,list,lines,paidM,entr)=>{const c=cs.find(x=>x.id===cu);const total=corrTotal(lines);const items=lines.map(l=>({pid:l.pid,name:l.name,rubro:l.rubro,qty:l.qb,price:l.price,cost:l.cost,list:l.list,disc:0}));
  const sale=mk('hs-aco-'+cu,16,0,c,items,paidM,'ticket_interno');const a={id:uid(),num:corrNext('acopio'),cust:cu,custName:custFull(c),ts:sale.ts,saleId:sale.id,saleN:sale.n,presup:'',listId:list,total,paid:sale.paid,status:'abierto',user:'Vendedor',
   lines:lines.map(l=>({pid:l.pid,name:l.name,um:l.um,uSel:l.uSel,qty:l.qty,qb:l.qb,price:l.price,cost:l.cost,entregado:0})),remitos:[]};sale.acopio=a.id;C.acopios.push(a);
  entr.forEach(([dAgo,items2,est,addr,zona,pal])=>{items2.forEach(([pid,q])=>{const l=a.lines.find(x=>x.pid===pid);l.entregado=r3((l.entregado||0)+q);});
   const rem=corrRemitoNew({tipo:'acopio',cust:cu,custName:a.custName,lines:items2.map(([pid,q])=>({pid,name:prod(pid).name,um:prod(pid).unit,qb:q,dep:corrMain(prod(pid))})),addr,zona,acopio:a.id,saleId:sale.id,desc:'Entrega de acopio '+a.num,palets:pal||0});
   rem.ts=Date.now()-dAgo*86400000;rem.hist[0].ts=rem.ts;a.remitos.push(rem.id);if(est!=='Pendiente de carga')remSet(rem,est,est==='Entregado'?{rec:'Encargado de obra (ejemplo) · DNI 30.111.222'}:{});a.lastTs=rem.ts;});
  if(!corrAcopioPend(a).length)a.status='completado';return a;};
 mkA('cc1','mayor',[pl('cem-50',480,'bolsa','mayor'),pl('hie-10',200,'barra','mayor'),pl('hie-8',150,'barra','mayor')],'transferencia',
  [[12,[['cem-50',192],['hie-10',80]],'Entregado','Av. Bolivia 4100 (obra Torres del Sur)','Zona sur',4],[3,[['cem-50',96],['hie-8',60]],'En viaje','Av. Bolivia 4100 (obra Torres del Sur)','Zona sur',2]]);
 mkA('cc6','efectivo',[pl('ari-are',18,'m3','efectivo'),pl('ari-rip',12,'m3','efectivo'),pl('cem-alb',80,'bolsa','efectivo')],'efectivo',
  [[7,[['ari-are',6]],'Entregado','Calle 4 lote 12, Tres Cerritos','Tres Cerritos',0]]);
 /* envíos de ventas sueltas, pendientes de armar la ruta */
 corrRemitoNew({tipo:'venta',cust:'cc7',custName:custFull(cs.find(c=>c.id==='cc7')),lines:[{pid:'ari-gru',name:prod('ari-gru').name,um:'m3',qb:18},{pid:'ari-are',name:prod('ari-are').name,um:'m3',qb:6}],addr:'Obrador Ruta 9 km 1580',zona:'Ruta 9',desc:'Envío de venta (ejemplo)'});
 corrRemitoNew({tipo:'venta',cust:'cc2',custName:custFull(cs.find(c=>c.id==='cc2')),lines:[{pid:'hie-8',name:prod('hie-8').name,um:'barra',qb:36},{pid:'cem-50',name:prod('cem-50').name,um:'bolsa',qb:24}],addr:'Mitre 520 (casa Lavalle)',zona:'Centro',desc:'Envío de venta (ejemplo)'});
 corrRemitoNew({tipo:'venta',cust:'cc3',custName:custFull(cs.find(c=>c.id==='cc3')),lines:[{pid:'lad-hue',name:prod('lad-hue').name,um:'u',qb:900},{pid:'cem-alb',name:prod('cem-alb').name,um:'bolsa',qb:30}],addr:'Los Álamos 88 (obra Castañares)',zona:'Zona norte',desc:'Envío de venta (ejemplo)'});
 corrRemitoNew({tipo:'venta',cust:'cc5',custName:custFull(cs.find(c=>c.id==='cc5')),lines:[{pid:'cer-45',name:prod('cer-45').name,um:'m2',qb:24.36},{pid:'peg-25',name:prod('peg-25').name,um:'bolsa',qb:5}],addr:'Pasaje Güemes 340',zona:'Centro',desc:'Envío de venta (ejemplo)'});
 /* la entrega en viaje del acopio de Constructora Del Valle va en una hoja de ruta ya salida */
 {const rem=C.remitos.find(r=>r.estado==='En viaje');if(rem){const rt={id:uid(),num:corrNext('ruta'),fecha:cToday(),veh:'v2',vehName:'Camión con pluma',chofer:'Chofer camión (ejemplo)',remitos:[rem.id],estado:'En viaje',kg:rem.kg,m3:rem.m3,ts:now(),user:'Depósito'};C.rutas.push(rt);rem.ruta=rt.id;}}
 /* mermas, envases y saldo a favor */
 [['cem-50',6,'d-cub','rotura','Bolsas rotas en la descarga del camión',24],['ari-are',1.5,'d-ari','merma','Pérdida por lluvia y arrastre',20],['cer-45',4.06,'d-sal','rotura','2 cajas dañadas en el salón',18],['hie-8',3,'d-abi','desperdicio','Puntas de corte inutilizables',10],['cal-25',4,'d-cub','rotura','Bolsas húmedas',8]].forEach(([pid,q,dep,mot,obs,dAgo])=>{const p=prod(pid);C.mermas.push({id:uid(),num:corrNext('merma'),ts:Date.now()-dAgo*86400000,pid,name:p.name,um:p.unit,qb:q,dep,motivo:mot,obs,cost:Math.round(q*p.cost),user:'Depósito',kind:'baja'});});
 C.envMov.push({id:uid(),ts:Date.now()-12*86400000,cust:'cc1',tipo:'e-pal',qty:4,ref:'R-0001-00000001',user:'Depósito'},{id:uid(),ts:Date.now()-3*86400000,cust:'cc1',tipo:'e-pal',qty:2,ref:'R-0001-00000002',user:'Depósito'},{id:uid(),ts:Date.now()-5*86400000,cust:'cc7',tipo:'e-pal',qty:8,ref:'(ejemplo)',user:'Depósito'},{id:uid(),ts:Date.now()-2*86400000,cust:'cc7',tipo:'e-pal',qty:-3,ref:'Devolución (buen estado)',user:'Depósito',estado:'ok'},{id:uid(),ts:Date.now()-4*86400000,cust:'cc2',tipo:'e-car',qty:2,ref:'(ejemplo)',user:'Depósito'});
 C.favor.push({id:uid(),cust:'cc6',ts:Date.now()-20*86400000,amount:15000000,concept:'Seña de materiales (ejemplo)',ref:'',user:'Mostrador'});
 /* cheques, banco y retenciones */
 const D=n=>addDays(cToday(),n);const ch=(tp,b,nr,imp,parte,cust,cobro,est)=>C.cheques.push({id:uid(),tipo:tp,banco:b,nro:nr,importe:imp*100,parte,cust:cust||'',emision:D(-20),cobro,estado:est,ref:'',hist:[{ts:now()-20*86400000,e:est,user:'Mostrador'}]});
 ch('tercero','Banco Macro','00045122',1850000,'Arq. Mariana Torres','cc2',D(3),'En cartera');ch('tercero','Banco Nación','00771205',620000,'Constructora Del Valle S.R.L.','cc1',D(25),'En cartera');ch('tercero','Banco Santander','00033210',980000,'Constructora Del Valle S.R.L.','cc1',D(-1),'Depositado');
 ch('tercero','Banco Credicoop','00088120',450000,'Albañilería Hnos. Ortiz','cc4',D(-15),'Rechazado');ch('tercero','Banco Galicia','00120033',730000,'Maestro mayor Ríos','cc3',D(-9),'Cobrado');ch('propio','Banco Macro','90017',2400000,'Cementera del Norte S.A. (ejemplo)','',D(12),'Emitido');
 C.banco.push({id:uid(),fecha:D(-9),concepto:'Depósito cheque 00120033',importe:73000000,conc:''},{id:uid(),fecha:D(-4),concepto:'Transferencia recibida',importe:198500000,conc:''},{id:uid(),fecha:D(-2),concepto:'Débito impuesto ley 25.413',importe:-1850000,conc:''},{id:uid(),fecha:D(-1),concepto:'Depósito cheque 00033210',importe:98000000,conc:''});
 C.retenc.push({id:uid(),ts:now()-10*86400000,tipo:'IIBB',dir:'sufrida',parte:'Constructora Del Valle S.R.L.',cust:'cc1',comp:'CERT-0004512',importe:2850000,periodo:cToday().slice(0,7)},{id:uid(),ts:now()-6*86400000,tipo:'IVA',dir:'sufrida',parte:'Vialsa Obras Viales S.A.',cust:'cc7',comp:'CERT-0000931',importe:4120000,periodo:cToday().slice(0,7)});}
/* proveedores y compras de ejemplo: se cargan con el mismo motor que usa la pantalla (validaciones reales) */
async function corrSeedAsync(){if(!isCorralonBuild()||!S.cfg||S.cfg.corrSeeded)return;S.cfg.corrSeeded=1;
 const prev=user;user=user||{id:'u1',name:'ADMIN',role:'admin'};
 try{
  const P=[['cem','Cementera del Norte S.A. (ejemplo)','30712345671','Responsable Inscripto','ventas@ejemplo.com','(0387) 400-0001','Parque industrial, lote 4 (ejemplo)'],
   ['ace','Aceros del Valle S.R.L. (ejemplo)','30698765433','Responsable Inscripto','pedidos@ejemplo.com','(0387) 400-0002','Ruta 9 km 1570 (ejemplo)'],
   ['ari','Áridos y Transportes Los Cardones (ejemplo)','20301234563','Monotributista','','(0387) 400-0003','Cafayate (ejemplo)'],
   ['lad','Cerámica del Norte S.A. (ejemplo)','30711100039','Responsable Inscripto','ventas@ejemplo.com','(0387) 400-0004','Parque industrial (ejemplo)'],
   ['rev','Revestimientos Andino S.R.L. (ejemplo)','30711100047','Responsable Inscripto','','(0387) 400-0005','Mendoza (ejemplo)']];
  const ids={};
  for(const [k,rs,cuit,iva,mail,tel,dir] of P){if(!arcaCuitOk(cuit))continue;const r=await LOCAL.supSave({razon_social:rs,cuit,condicion_iva:iva,email:mail||undefined,telefono:tel,direccion:dir});ids[k]=r.id;const sp=(S.suppliers||[]).find(x=>x.id===r.id);if(sp)sp.ckey=k;}
  const cst=id=>Math.max(1,Math.round((prod(id).cost||1000)/100));
  const rec=async(k,key,tipo,nro,items,obs)=>{if(ids[k])await LOCAL.recibir({idempotency_key:key,proveedor_id:ids[k],tipo_comprobante:tipo,nro_comprobante:nro,condicion_pago:'credito',observaciones:obs||'Compra de ejemplo a cuenta corriente',items:items.map(([id,q])=>({producto_id:id,cantidad:q,precio_costo:cst(id)}))});};
  await rec('cem','corr-ej-1','Factura','0001-00004455',[['cem-50',240],['cem-alb',120],['cal-25',60]]);
  await rec('ace','corr-ej-2','Factura','0003-00001290',[['hie-8',150],['hie-10',100],['cha-c25',60]]);
  await rec('ari','corr-ej-3','Remito','R-0000771',[['ari-are',20],['ari-gru',15]],'Remito de ejemplo');
  await rec('lad','corr-ej-4','Factura','0002-00009001',[['lad-hue',2000],['lad-com',3000]]);
  if(ids.cem)await LOCAL.ocSave({idempotency_key:'corr-ej-oc-1',proveedor_id:ids.cem,estado:'Solicitada',observaciones:'Orden de ejemplo pendiente de recibir',items:[['peg-25',120],['cal-25',100]].map(([id,q])=>({producto_id:id,cantidad:q,precio_costo_pactado:cst(id)}))});
 }catch(e){console.warn('corrSeed',e&&e.message);}
 user=prev;audit('DEMO_EJEMPLOS','Corralón: proveedores, compras y orden de ejemplo');save();}
