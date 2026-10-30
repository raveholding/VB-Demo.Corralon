/* ===== Demo «Corralón Salta» (compilación `corralon`) =====
   Sólo existe en la demo publicada en CorralonSaltaDemo. Todo está rotulado «ejemplo» (precios, stock, clientes y proveedores son INVENTADOS).
   OJO: este bloque lo llama DEF() antes de que el resto del módulo se ejecute: sólo puede usar `function` (hoisting), nunca const/let del módulo. */
function isCorralonBuild(){return!!(typeof window!=='undefined'&&window.RAVE_BUILD&&window.RAVE_BUILD.profile==='corralon');}
function corrCats(){return[
 {id:'c-cem',name:'Cementos, cales y adhesivos',color:'#7b7f86',mNom:'Cementos',mTitle:'Cementos, cales y adhesivos',layout:'rows',alcohol:false},
 {id:'c-ari',name:'Áridos',color:'#b08a4e',mNom:'Áridos',mTitle:'Áridos (arena, piedra, ripio)',layout:'rows',alcohol:false},
 {id:'c-hie',name:'Hierros y mallas',color:'#3d4a5c',mNom:'Hierros',mTitle:'Hierros y mallas',layout:'rows',alcohol:false},
 {id:'c-lad',name:'Ladrillos y bloques',color:'#b4562f',mNom:'Ladrillos',mTitle:'Ladrillos y bloques',layout:'rows',alcohol:false},
 {id:'c-rev',name:'Pisos y revestimientos',color:'#2f6f8f',mNom:'Pisos',mTitle:'Pisos y revestimientos',layout:'rows',alcohol:false},
 {id:'c-san',name:'Sanitarios y grifería',color:'#5a6e8c',mNom:'Sanitarios',mTitle:'Sanitarios y grifería',layout:'rows',alcohol:false},
 {id:'c-pin',name:'Pinturas e impermeabilizantes',color:'#c9963e',mNom:'Pinturas',mTitle:'Pinturas e impermeabilizantes',layout:'rows',alcohol:false},
 {id:'c-ele',name:'Electricidad y plomería',color:'#8a6bb0',mNom:'Electricidad',mTitle:'Electricidad y plomería',layout:'rows',alcohol:false},
 {id:'c-tec',name:'Techos y maderas',color:'#6b8e4e',mNom:'Techos',mTitle:'Techos y maderas',layout:'rows',alcohol:false},
 {id:'c-her',name:'Herramientas y ferretería',color:'#5b7d3a',mNom:'Herramientas',mTitle:'Herramientas y ferretería',layout:'rows',alcohol:false}];}
/* [id, nombre, marca, rubro, unidad base, precio de lista contado ($ por unidad base), costo (% del precio), stock, mínimo, máximo, depósito principal, extras]
   extras: kg y m3 por unidad base (para la hoja de ruta), conv = equivalencias [[unidad, cuántas unidades base]], veh = vehículo que exige, iva, vol = descuentos por volumen [[desde, %]], sup = proveedor */
function corrProds(){return[
 ['cem-50','Cemento portland 50 kg','Cemento Norteño','c-cem','bolsa',14500,.84,480,150,900,'d-cub',{kg:50,m3:.04,conv:[['palet',48]],sup:'cem',vol:[[48,2],[96,4]]}],
 ['cem-alb','Cemento de albañilería 40 kg','Cemento Norteño','c-cem','bolsa',11200,.84,260,100,500,'d-cub',{kg:40,m3:.032,conv:[['palet',56]],sup:'cem',vol:[[56,2]]}],
 ['cal-25','Cal hidratada 25 kg','Calera del Valle','c-cem','bolsa',6900,.8,70,80,400,'d-cub',{kg:25,m3:.02,conv:[['palet',60]],sup:'cem'}],
 ['peg-25','Pegamento cerámico 25 kg','Adhesivos Sur','c-cem','bolsa',7800,.75,150,40,300,'d-cub',{kg:25,m3:.02,conv:[['palet',56]],sup:'cem'}],
 ['ari-are','Arena fina','Cantera Los Cardones','c-ari','m3',38000,.7,62,20,90,'d-ari',{kg:1500,m3:1,veh:'volcador',sup:'ari',vol:[[12,3]]}],
 ['ari-gru','Piedra partida 6-20','Cantera Los Cardones','c-ari','m3',56000,.72,48,20,80,'d-ari',{kg:1600,m3:1,veh:'volcador',sup:'ari',vol:[[12,3]]}],
 ['ari-rip','Ripio de río','Cantera Los Cardones','c-ari','m3',47000,.72,35,15,70,'d-ari',{kg:1700,m3:1,veh:'volcador',sup:'ari'}],
 ['ari-tie','Tierra negra tamizada','Cantera Los Cardones','c-ari','m3',31000,.7,28,10,50,'d-ari',{kg:1100,m3:1,veh:'volcador',sup:'ari'}],
 ['hie-6','Hierro liso 6 mm x 12 m','Aceros del Valle','c-hie','barra',6400,.88,220,80,500,'d-abi',{kg:2.66,m3:.0009,veh:'pluma',conv:[['atado',12]],sup:'ace'}],
 ['hie-8','Hierro nervado 8 mm x 12 m','Aceros del Valle','c-hie','barra',9800,.88,340,120,700,'d-abi',{kg:4.74,m3:.001,veh:'pluma',conv:[['atado',12]],sup:'ace',vol:[[60,3]]}],
 ['hie-10','Hierro nervado 10 mm x 12 m','Aceros del Valle','c-hie','barra',15600,.88,260,100,600,'d-abi',{kg:7.4,m3:.0012,veh:'pluma',conv:[['atado',12]],sup:'ace',vol:[[60,3]]}],
 ['hie-12','Hierro nervado 12 mm x 12 m','Aceros del Valle','c-hie','barra',22400,.88,180,80,450,'d-abi',{kg:10.65,m3:.0014,veh:'pluma',conv:[['atado',12]],sup:'ace',vol:[[60,3]]}],
 ['mal-188','Malla sima Q188 (2,40 x 6 m)','Aceros del Valle','c-hie','u',61000,.86,10,12,80,'d-abi',{kg:36,m3:.05,veh:'pluma',sup:'ace'}],
 ['ala-16','Alambre de atar nº 16','Aceros del Valle','c-hie','kg',4800,.8,140,40,300,'d-sal',{kg:1,m3:.0002,sup:'ace'}],
 ['lad-hue','Ladrillo hueco 12x18x33','Cerámica del Norte','c-lad','u',820,.76,6200,2000,12000,'d-abi',{kg:3.6,m3:.0071,conv:[['palet',224]],sup:'lad',vol:[[1000,3]]}],
 ['lad-8','Ladrillo hueco 8x18x33','Cerámica del Norte','c-lad','u',690,.76,1700,1500,9000,'d-abi',{kg:2.6,m3:.0048,conv:[['palet',300]],sup:'lad'}],
 ['lad-com','Ladrillo común','Cerámica del Norte','c-lad','u',420,.74,9000,3000,16000,'d-abi',{kg:2.4,m3:.0021,conv:[['palet',500]],sup:'lad'}],
 ['blo-cem','Bloque de cemento 19x19x39','Prefabricados NOA','c-lad','u',1750,.78,1400,400,3000,'d-abi',{kg:15,m3:.0141,conv:[['palet',90]],sup:'lad'}],
 ['cer-45','Cerámico piso 45x45 1ª','Revestimientos Andino','c-rev','m2',11900,.72,420,100,900,'d-sal',{kg:18,m3:.02,conv:[['caja',2.03]],sup:'rev',vol:[[60,3]]}],
 ['por-60','Porcelanato 60x60 pulido','Revestimientos Andino','c-rev','m2',26500,.72,85,80,600,'d-sal',{kg:22,m3:.02,conv:[['caja',1.44]],sup:'rev'}],
 ['rev-par','Revestimiento de pared 30x60','Revestimientos Andino','c-rev','m2',14900,.72,180,60,500,'d-sal',{kg:16,m3:.018,conv:[['caja',1.8]],sup:'rev'}],
 ['pas-1','Pastina 1 kg','Adhesivos Sur','c-rev','u',1900,.6,220,60,400,'d-sal',{kg:1,m3:.001,sup:'cem'}],
 ['inod','Inodoro corto blanco','Sanitarios Aconcagua','c-san','u',98500,.78,22,6,40,'d-sal',{kg:18,m3:.12}],
 ['lav','Lavatorio con pie','Sanitarios Aconcagua','c-san','u',74500,.78,14,4,30,'d-sal',{kg:20,m3:.1}],
 ['gri-lav','Grifería monocomando lavatorio','Grifería Cuyo','c-san','u',58900,.7,30,8,60,'d-sal',{kg:1.5,m3:.004}],
 ['tan-1000','Tanque de agua 1000 L tricapa','Plásticos NOA','c-san','u',238000,.8,4,3,15,'d-sec',{kg:38,m3:1.3,veh:'pluma'}],
 ['pin-lat','Látex interior 20 L','Pinturas del Sol','c-pin','u',112000,.7,48,15,90,'d-sal',{kg:28,m3:.025}],
 ['pin-esm','Esmalte sintético 4 L','Pinturas del Sol','c-pin','u',61000,.7,0,12,70,'d-sal',{kg:5,m3:.005}],
 ['imp-hid','Hidrófugo para mezcla 10 L','Química Andina','c-pin','u',33800,.7,40,10,80,'d-cub',{kg:11,m3:.011}],
 ['cab-25','Cable unipolar 2,5 mm','Cables del Plata','c-ele','ml',1350,.74,2400,600,6000,'d-sal',{kg:.03,m3:.00005,conv:[['rollo',100]]}],
 ['ter-20','Térmica bipolar 20 A','Cables del Plata','c-ele','u',21900,.72,45,12,90,'d-sal',{kg:.2,m3:.0005}],
 ['pvc-110','Caño PVC 110 mm x 4 m','Plásticos NOA','c-ele','barra',19500,.76,90,30,200,'d-abi',{kg:7,m3:.04}],
 ['cha-c25','Chapa acanalada galvanizada C25 x 3,05 m','Aceros del Valle','c-tec','chapa',41500,.85,160,50,300,'d-abi',{kg:14,m3:.02,veh:'pluma',sup:'ace'}],
 ['tir-33','Tirante de pino 3x3 x 3,05 m','Maderera del Norte','c-tec','u',18500,.8,120,40,250,'d-abi',{kg:7,m3:.0028}],
 ['fen-18','Fenólico 18 mm (1,22 x 2,44 m)','Maderera del Norte','c-tec','u',96000,.8,35,10,70,'d-abi',{kg:40,m3:.053,veh:'pluma'}],
 ['pal-anc','Pala ancha','Herramientas Cuyo','c-her','u',23500,.68,40,10,80,'d-sal',{kg:2.4,m3:.01}],
 ['car-ref','Carretilla reforzada 100 L','Herramientas Cuyo','c-her','u',104000,.7,12,4,24,'d-sal',{kg:14,m3:.2}],
 ['dis-115','Disco de corte 115 mm','Herramientas Cuyo','c-her','u',3900,.6,180,60,400,'d-sal',{kg:.05,m3:.0002}],
 ['gua-des','Guantes de descarne','Herramientas Cuyo','c-her','u',4200,.6,90,30,200,'d-sal',{kg:.2,m3:.001}],
 ['cla-2','Clavos 2"','Herramientas Cuyo','c-her','kg',5200,.72,120,40,250,'d-sal',{kg:1,m3:.0002}]];}
function corrDepsInit(){return[
 {id:'d-sal',name:'Salón de venta',kind:'salon'},
 {id:'d-cub',name:'Depósito cubierto',kind:'cubierto'},
 {id:'d-ari',name:'Depósito de áridos',kind:'aridos'},
 {id:'d-abi',name:'Corralón abierto',kind:'abierto'},
 {id:'d-sec',name:'Corralón secundario (Ruta 51)',kind:'secundario'}];}
function corrCatalog(){return corrProds().map(([id,name,brand,cat,um,price,cf,stock,min,max,dep,x],i)=>{const o=x||{};
 return{id,name,sub:'',grupo:'',rubro:cat,price:Math.round(price*100),cost:Math.round(price*cf)*100,stock,unit:um,barcode:'',plu:'',menu:true,active:true,desc:'',featured:i%7===0,demo:true,
  brand,min,max,rop:Math.round(min*1.25),dep,kg:o.kg||0,m3:o.m3||0,veh:o.veh||'',iva:o.iva||21,sup:o.sup||'',
  conv:(o.conv||[]).map(([u,f])=>({u,f})),vol:(o.vol||[]).map(([m,p])=>({min:m,pct:p}))};});}
function corrCustomers(){const t0=now()-45*86400000;
 const mk=(id,num,name,last,o)=>Object.assign({id,num,name,last,birth:'',wa:'+54938700'+String(10000+num*131).slice(-5),dni:'',cards:[],cardSecrets:{},origin:'ejemplo',
  consent:{club:false,comm:false,analytics:false,version:'v1-2026-demo',ts:t0},ts:t0,status:'activo',limit:0,secret:'corr-ej-'+id+'-0000000000',notes:'',channel:'minorista',taxid:'',term:0,zone:'',seller:'',plist:'efectivo',addr:'',example:true},o);
 return[mk('cc1',1,'Constructora Del Valle S.R.L.','',{channel:'mayorista',plist:'mayor',taxid:'30711000018',limit:1200000000,term:30,zone:'Zona sur',addr:'Av. Bolivia 4100 (obra Torres del Sur)',seller:'Vendedor 1 (ejemplo)',notes:'Obra grande: acopio mensual de cemento y hierro'}),
  mk('cc2',2,'Arq. Mariana Torres','',{channel:'mayorista',plist:'gremio',taxid:'27290000012',limit:250000000,term:15,zone:'Centro',addr:'Mitre 520 (casa Lavalle)',seller:'Vendedor 1 (ejemplo)'}),
  mk('cc3',3,'Maestro mayor Ríos','',{channel:'mayorista',plist:'gremio',taxid:'20250000015',limit:150000000,term:15,zone:'Zona norte',addr:'Los Álamos 88 (obra barrio Castañares)',seller:'Vendedor 2 (ejemplo)'}),
  mk('cc4',4,'Albañilería Hnos. Ortiz','',{channel:'mayorista',plist:'gremio',taxid:'30711000026',limit:100000000,term:15,zone:'Zona sur',addr:'Ruta 51 km 4',seller:'Vendedor 2 (ejemplo)',notes:'Tiene comprobantes vencidos (ejemplo para probar el bloqueo de cuenta corriente)'}),
  mk('cc5',5,'Familia Gómez','',{plist:'efectivo',zone:'Centro',addr:'Pasaje Güemes 340',notes:'Cliente de mostrador'}),
  mk('cc6',6,'Carlos Ibáñez','(obra Tres Cerritos)',{plist:'efectivo',zone:'Tres Cerritos',addr:'Calle 4 lote 12, Tres Cerritos',notes:'Compra en acopio y retira por tandas'}),
  mk('cc7',7,'Vialsa Obras Viales S.A.','',{channel:'mayorista',plist:'mayor',taxid:'30711000034',limit:2000000000,term:45,zone:'Ruta 9',addr:'Obrador Ruta 9 km 1580',seller:'Vendedor 1 (ejemplo)',notes:'Pide áridos en camión volcador'})];}
function corrPeople(d){
 d.users=[{id:'u1',name:'ADMIN',role:'admin',pin:'1234'},{id:'u2',name:'Supervisor',role:'supervisor',pin:'1111'},{id:'u3',name:'Mostrador',role:'mostrador',pin:'0000'},
  {id:'u4',name:'Vendedor',role:'vendedor',pin:'2222'},{id:'u5',name:'Depósito',role:'deposito',pin:'3333'}];
 d.employees=[{id:'e1',name:'Responsable de depósito (ejemplo)',puestoId:'pu_dep',rate:260000,pin:'3333',active:true},{id:'e2',name:'Vendedor de mostrador (ejemplo)',puestoId:'pu_most',rate:250000,pin:'2222',active:true},{id:'e3',name:'Chofer camión volcador (ejemplo)',puestoId:'pu_dep',rate:270000,pin:'5555',active:true}];
 d.puestos=[{id:'pu_soc',name:'Dueño',parent:'',holders:''},{id:'pu_most',name:'Mostrador y ventas',parent:'pu_soc',holders:''},{id:'pu_dep',name:'Depósito y entregas',parent:'pu_soc',holders:''}];
 d.tasks=[{id:'t1',title:'Armar la hoja de ruta del día siguiente',puestoId:'pu_dep',freq:'daily',active:true},
  {id:'t2',title:'Controlar remitos firmados y devolver los palets',puestoId:'pu_dep',freq:'daily',active:true},
  {id:'t3',title:'Revisar alertas de reposición y pedir a proveedores',puestoId:'pu_most',freq:'weekly',dow:1,active:true},
  {id:'t4',title:'Revisar cheques a depositar de la semana',puestoId:'pu_soc',freq:'weekly',dow:2,active:true},
  {id:'t5',title:'Cobranza a clientes con cuenta corriente vencida',puestoId:'pu_most',freq:'weekly',dow:3,active:true}];}
function corrConf(){return{
 v:1,validDays:5,maxDisc:8,iibb:3.6,
 lists:[{id:'efectivo',name:'Efectivo / contado',pct:0},{id:'transf',name:'Transferencia',pct:4},{id:'tarjeta',name:'Tarjeta (débito/crédito)',pct:12},{id:'gremio',name:'Gremio / arquitectos',pct:-8},{id:'mayor',name:'Mayorista / obra grande',pct:-14}],
 promos:[{id:'pr1',name:'Semana del hierro: 5 % en hierros',rubro:'c-hie',brand:'',pct:5,from:'',to:'',active:true},{id:'pr2',name:'Pegamentos Adhesivos Sur: 6 %',rubro:'',brand:'Adhesivos Sur',pct:6,from:'',to:'',active:true}],
 veh:[{id:'v1',name:'Camión volcador 6 m³',type:'volcador',capKg:9000,capM3:6,active:true},{id:'v2',name:'Camión con pluma',type:'pluma',capKg:7000,capM3:12,active:true},{id:'v3',name:'Furgón',type:'furgon',capKg:1200,capM3:6,active:true}],
 envTipos:[{id:'e-pal',name:'Palet de madera retornable',dep:1800000},{id:'e-car',name:'Carrete de cable retornable',dep:900000}]};}
/* estado propio del corralón (S.corr) */
function corrState(){return{
 deps:corrDepsInit(),stk:{},presup:[],acopios:[],remitos:[],rutas:[],mermas:[],devol:[],envMov:[],favor:[],cheques:[],retenc:[],banco:[],recibos:[],
 seq:{presup:0,acopio:0,remito:0,ruta:0,recibo:0,merma:0,devol:0},ops:[],conf:corrConf()};}
function corrBase(d){
 d.tenant=Object.assign({},d.tenant,{name:'Corralón Salta',legal:'Corralón Salta (demo de ejemplo)',slogan:'Materiales para la construcción · demo',address:'(dirección de ejemplo)',phone:'',wa:'',ig:'',fb:'',caja:1,regId:'r1'});
 d.cfg.biz='owner';d.cfg.bizLocked=1;d.cfg.cashProfile='main';d.cfg.corrV=1;d.cfg.xfer=Object.assign({},d.cfg.xfer||{},{strict:false,selfAuth:true,ownerV:1});
 d.menu=Object.assign({},d.menu,{title:'CORRALÓN SALTA',sub:{es:'Materiales para la construcción · demo',en:'Building materials · demo'},
  pitch:{es:'Pedí tu presupuesto de materiales desde el celular: elegí los productos y **te confirmamos precio, stock y entrega por WhatsApp**.',en:'Ask for your building-materials quote from your phone: pick the products and **we confirm price, stock and delivery by WhatsApp**.'},
  promo:{on:true,es:'Precios por **lista** (contado, transferencia, gremio y obra grande) y **descuentos por volumen** (ejemplo).',en:'**Price lists** (cash, transfer, trade and large jobs) and **volume discounts** (example).'},
  footer:{es:'Corralón Salta · demo de evaluación',en:'Corralón Salta · evaluation demo'},
  mapQuery:'',mapUrl:'',reviewUrl:'',wifi:{on:false,ssid:'',pass:'',example:false},social:[],clubOn:false});
 d.cfg.tax={};d.cfg.ticket=Object.assign({},d.cfg.ticket,{msg:'¡Gracias por su compra!'});
 const keep=d.rubros.filter(r=>r.kind==='cobr'||r.kind==='shared');
 d.rubros=corrCats().map(c=>Object.assign({owner:'',reparte:false,kind:'rubro',mHint:''},c)).concat(keep);
 if(!d.rubros.some(r=>r.id==='sys-gen'))d.rubros.push({id:'sys-gen',name:'Caja del negocio',kind:'sysgen',color:'#6b7280',sys:true,reparte:false,owner:'',active:true});
 d.rubros.forEach(r=>{r.owner='';r.reparte=false;});
 d.products=corrCatalog();
 d.cfg.wholesale={on:true,example:false,allowClub:false,grace:0,only:false,seeded:1,levels:[{id:'d',name:'Display'},{id:'f',name:'Fardo'},{id:'p',name:'Pallet'}]};
 d.cfg.comboSeeded=1;
 d.customers=corrCustomers();
 d.agreements=[];
 d.loyalty=Object.assign({},d.loyalty,{reward:'',ledger:[],usedOtp:{}});
 d.coupons=[];d.plans=[];d.members=[];
 corrPeople(d);
 d.registers=[{id:'r1',code:'1',name:'Caja 1 (mostrador)',type:'operational',branchId:'',parentId:'rp',active:true},
  {id:'r2',code:'2',name:'Caja 2 (corralón)',type:'operational',branchId:'',parentId:'rp',active:true},
  {id:'rp',code:'P',name:'Caja principal',type:'main',branchId:'',parentId:'',active:true}];
 const t=Math.max(Date.now()-2*3600000,new Date().setHours(0,5,0,0));
 d.sessions=[{id:'c-s1',caja:1,regId:'r1',regName:'Caja 1 (mostrador)',branchId:'',openedBy:'ADMIN',openedAt:t,opening:20000000,closedAt:0},
  {id:'c-s2',caja:2,regId:'r2',regName:'Caja 2 (corralón)',branchId:'',openedBy:'Mostrador (ejemplo)',openedAt:t,opening:10000000,closedAt:0},
  {id:'c-sp',caja:3,regId:'rp',regName:'Caja principal',branchId:'',openedBy:'ADMIN',openedAt:t,opening:150000000,closedAt:0}];
 d.corr=corrState();
 /* depósitos secundarios: parte del stock vive fuera del depósito principal del producto */
 [['cem-50','d-sec',60],['hie-8','d-sec',40],['lad-hue','d-sec',800],['cer-45','d-cub',60],['pin-lat','d-cub',12],['ari-are','d-sec',10]].forEach(([pid,dep,q])=>{(d.corr.stk[pid]=d.corr.stk[pid]||{})[dep]=q;});
 return d;}
