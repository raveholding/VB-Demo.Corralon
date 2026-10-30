import asyncio
from lib import *
async def add_line(pg,pid,q,u=None,d=''):
    await pg.select_option('#cp-p',pid); await pg.wait_for_timeout(80)
    if u: await pg.select_option('#cp-u',u)
    await pg.fill('#cp-q',str(q)); await pg.fill('#cp-d',str(d)); await pg.click('[data-act="cpAdd"]'); await pg.wait_for_timeout(120)
async def main():
    t=T()
    async with async_playwright() as p:
        b,pg=await start(p,t)
        await login(pg); await go(pg,'cpres')
        fav0=await ev(pg,"corrFavor('cc6')"); st_are=await ev(pg,"prod('ari-are').stock"); st_alb=await ev(pg,"prod('cem-alb').stock"); ac0=await ev(pg,"S.corr.acopios.length")
        t.eq(fav0,15000000,'seña de ejemplo de $ 150.000')
        # --- acopio con saldo a favor
        await pg.click('[data-act="cpNew"]'); await pg.select_option('#cp-cust','cc6'); await pg.wait_for_timeout(100)
        await add_line(pg,'ari-are',6); await add_line(pg,'cem-alb',40)
        total=await ev(pg,"corrTotal(CPD.lines)"); await pg.click('[data-act="cpSaveGo"][data-m="acopio"]'); await pg.wait_for_timeout(250)
        await pg.check('#pm-fav'); await pg.select_option('#pm-1','efectivo'); await mok(pg)
        t.eq(await mopen(pg),0,'acopio creado: '+await merr(pg))
        t.eq(await ev(pg,"S.corr.acopios.length"),ac0+1,'nuevo acopio')
        a=await ev(pg,"S.corr.acopios[S.corr.acopios.length-1]"); t.eq(a['status'],'abierto','acopio abierto'); t.eq(a['total'],total,'precio congelado = total del presupuesto')
        t.eq([await ev(pg,"prod('ari-are').stock"),await ev(pg,"prod('cem-alb').stock")],[st_are,st_alb],'el acopio NO descuenta stock al vender')
        t.eq(await ev(pg,"corrFavor('cc6')"),0,'se aplicó todo el saldo a favor')
        s=await ev(pg,"S.sales[S.sales.length-1]"); t.eq(sorted(x['m'] for x in s['pays']),['efectivo','favor'],'pagos: saldo a favor + efectivo'); t.eq(sum(x['a'] for x in s['pays']),total,'los pagos suman el total')
        t.check(s.get('acopio')==a['id'],'la venta queda marcada como acopio')
        # arqueo no se rompe con el medio «saldo a favor»
        await go(pg,'arqueo'); t.check(len(await pg.inner_text('#view'))>50,'el arqueo abre con una venta con saldo a favor')
        # --- entregas parciales
        await go(pg,'cacop'); aid=a['id']
        await pg.click(f'[data-act="acEntregar"][data-id="{aid}"]'); await pg.wait_for_timeout(200)
        await pg.fill('#ae-q0','99'); await pg.fill('#ae-q1','20'); await mok(pg)
        t.check('más de lo pendiente' in await merr(pg),'no se puede entregar más de lo pendiente'); 
        await pg.fill('#ae-q0','3'); await pg.fill('#ae-q1','20'); await pg.select_option('#ae-d0','d-ari'); await mok(pg)
        t.eq(await mopen(pg),0,'remito emitido: '+await merr(pg))
        t.eq([await ev(pg,"prod('ari-are').stock"),await ev(pg,"prod('cem-alb').stock")],[st_are-3,st_alb-20],'el stock baja sólo con lo entregado')
        a=await ev(pg,f"S.corr.acopios.find(x=>x.id==='{aid}')"); t.eq([l['entregado'] for l in a['lines']],[3,20],'queda registrado lo entregado')
        rem=await ev(pg,"S.corr.remitos[S.corr.remitos.length-1]"); t.eq(rem['estado'],'Pendiente de carga','remito pendiente de carga'); t.eq(rem['kg'],3*1500+20*40,'peso estimado del remito'); t.eq(rem['veh'],'volcador','exige camión volcador')
        # estado del remito
        await go(pg,'cent'); await pg.click(f'[data-act="remEntregado"][data-id="{rem["id"]}"]'); await pg.wait_for_timeout(150); await mok(pg)
        t.check('quién recibió' in (await merr(pg)).lower() or 'Indicá' in await merr(pg),'exige quién recibió'); await pg.fill('#re-n','Juan Pérez DNI 30.123.456'); await mok(pg)
        t.eq(await ev(pg,f"S.corr.remitos.find(r=>r.id==='{rem['id']}').estado"),'Entregado','remito entregado')
        # segundo remito y cancelación → vuelve al stock y al pendiente
        await go(pg,'cacop'); await pg.click(f'[data-act="acEntregar"][data-id="{aid}"]'); await pg.wait_for_timeout(200); await pg.fill('#ae-q0','3'); await pg.fill('#ae-q1','10'); await mok(pg)
        rem2=await ev(pg,"S.corr.remitos[S.corr.remitos.length-1]"); sa=await ev(pg,"prod('ari-are').stock")
        await go(pg,'cent'); await pg.click(f'[data-act="remCancel"][data-id="{rem2["id"]}"]'); await pg.wait_for_timeout(150); await pg.fill('#rc-w','Cliente pidió postergar'); await mok(pg)
        t.eq(await ev(pg,"prod('ari-are').stock"),sa+3,'cancelar un remito de acopio devuelve el material al stock')
        a=await ev(pg,f"S.corr.acopios.find(x=>x.id==='{aid}')"); t.eq([l['entregado'] for l in a['lines']],[3,20],'y restituye lo pendiente del acopio')
        # completar el acopio
        await go(pg,'cacop'); await pg.click(f'[data-act="acEntregar"][data-id="{aid}"]'); await pg.wait_for_timeout(200); await mok(pg)
        a=await ev(pg,f"S.corr.acopios.find(x=>x.id==='{aid}')"); t.eq(a['status'],'completado','entregado todo → acopio completado'); t.eq(await ev(pg,"prod('ari-are').stock"),st_are-6,'stock final de arena')
        # --- anular la venta de un acopio sin entregas → se cancela el acopio y no toca el stock
        await go(pg,'cpres'); await pg.click('[data-act="cpNew"]'); await pg.select_option('#cp-cust','cc2'); await add_line(pg,'hie-10',10); await pg.click('[data-act="cpSaveGo"][data-m="acopio"]'); await pg.wait_for_timeout(250); await pg.select_option('#pm-1','transferencia'); await mok(pg)
        h0=await ev(pg,"prod('hie-10').stock"); a2=await ev(pg,"S.corr.acopios[S.corr.acopios.length-1]"); sid=await ev(pg,"S.sales[S.sales.length-1].id")
        await ev(pg,f"A.voidsale({{dataset:{{id:'{sid}'}}}})"); await pg.wait_for_timeout(150); await pg.fill('#vm','prueba de anulación'); await mok(pg)
        t.eq(await ev(pg,"prod('hie-10').stock"),h0,'anular una venta en acopio no devuelve stock que nunca salió'); t.eq(await ev(pg,f"S.corr.acopios.find(x=>x.id==='{a2['id']}').status"),'cancelado','el acopio queda cancelado')
        # --- cancelar saldo → saldo a favor
        await go(pg,'cpres'); await pg.click('[data-act="cpNew"]'); await pg.select_option('#cp-cust','cc5'); await add_line(pg,'cer-45',10,'m2'); await pg.click('[data-act="cpSaveGo"][data-m="acopio"]'); await pg.wait_for_timeout(250); await pg.select_option('#pm-1','efectivo'); await mok(pg)
        a3=await ev(pg,"S.corr.acopios[S.corr.acopios.length-1]"); v=await ev(pg,f"acPendVal(S.corr.acopios.find(x=>x.id==='{a3['id']}'))")
        await go(pg,'cacop'); await pg.click(f'[data-act="acCancel"][data-id="{a3["id"]}"]'); await pg.wait_for_timeout(150); await pg.fill('#ac-why','El cliente cambió de obra'); await mok(pg)
        t.eq(await ev(pg,"corrFavor('cc5')"),v,'cancelar el saldo lo deja a favor del cliente')
        # --- seña en efectivo: entra a la caja y queda a favor
        movs0=await ev(pg,"S.movs.length"); await go(pg,'ccta'); await pg.click('[data-act="ctab"][data-k="ccta"][data-v="fav"]'); await pg.click('[data-act="cSena"]'); await pg.wait_for_timeout(150)
        await pg.select_option('#sn-c','cc3'); await pg.fill('#sn-a','50000'); await mok(pg)
        t.eq(await ev(pg,"corrFavor('cc3')"),5000000,'seña registrada como saldo a favor'); t.eq(await ev(pg,"S.movs.length"),movs0+1,'la seña en efectivo entra a la caja')
        # --- hoja de ruta
        await go(pg,'cent'); await pg.click('[data-act="ctab"][data-k="cent"][data-v="ruta"]'); await pg.wait_for_timeout(150)
        ids=await ev(pg,"S.corr.remitos.filter(r=>r.estado==='Pendiente de carga'&&!r.ruta&&r.zona==='Centro').map(r=>r.id)")
        t.check(len(ids)>=2,'hay remitos pendientes en la zona Centro: '+str(len(ids)))
        for i in ids: await pg.check(f'.rt-ck[data-id="{i}"]')
        await pg.click('[data-act="rtArmar"]'); await pg.wait_for_timeout(200)
        await pg.select_option('#rt-v','v3'); await pg.wait_for_timeout(100)
        await mok(pg); t.check('exige' in await merr(pg) or 'Excede' in await merr(pg),'furgón: no entra o no sirve ('+(await merr(pg))[:80]+')')
        await pg.select_option('#rt-v','v2'); await pg.wait_for_timeout(100); await mok(pg); t.eq(await mopen(pg),0,'ruta con camión con pluma: '+await merr(pg))
        t.eq(await ev(pg,"S.corr.rutas[S.corr.rutas.length-1].estado"),'Armada','hoja de ruta armada')
        # áridos en volcador chico: excede la carga
        idv=await ev(pg,"S.corr.remitos.find(r=>r.zona==='Ruta 9'&&!r.ruta).id"); await pg.check(f'.rt-ck[data-id="{idv}"]'); await pg.click('[data-act="rtArmar"]'); await pg.wait_for_timeout(200)
        await pg.select_option('#rt-v','v1'); await pg.wait_for_timeout(100); await mok(pg); t.check('Excede la carga' in await merr(pg),'volcador: 37.800 kg exceden 9.000 kg ('+(await merr(pg))[:80]+')'); await pg.evaluate("document.querySelectorAll('#modal-root .ov').forEach(o=>o.remove())")
        rid=await ev(pg,"S.corr.rutas[S.corr.rutas.length-1].id"); await pg.click(f'[data-act="rtSalir"][data-id="{rid}"]'); await pg.wait_for_timeout(150)
        t.check(await ev(pg,f"S.corr.rutas.find(r=>r.id==='{rid}').remitos.every(i=>S.corr.remitos.find(r=>r.id===i).estado==='En viaje')"),'al salir, los remitos pasan a En viaje')
        await pg.click(f'[data-act="rtCerrar"][data-id="{rid}"]'); await pg.wait_for_timeout(150); await pg.fill('#rc-rec','Encargada de obra'); await mok(pg)
        t.check(await ev(pg,f"S.corr.remitos.filter(r=>r.ruta==='{rid}').every(r=>r.estado==='Entregado')"),'al cerrar, quedan entregados')
        await b.close()
    return t.report('acopio y logística')
import sys
sys.exit(1 if asyncio.run(main()) else 0)
