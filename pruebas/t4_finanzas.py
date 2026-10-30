import asyncio
from lib import *
async def main():
    t=T()
    async with async_playwright() as p:
        b,pg=await start(p,t)
        await login(pg); await go(pg,'ccta')
        # estado: Ortiz bloqueado
        st=await ev(pg,"ctaState(custById('cc4'))[1]"); t.check(st.startswith('Vencido'),'Ortiz figura vencido/bloqueado: '+st)
        d0=await ev(pg,"debtOf('cc1')"); rc0=await ev(pg,"S.corr.recibos.length"); mv0=await ev(pg,"S.movs.length")
        # cobro en efectivo
        await pg.click('[data-act="ctaCobrar"][data-id="cc1"]'); await pg.wait_for_timeout(150); await pg.fill('#co-a','100000'); await mok(pg)
        t.eq(await ev(pg,"debtOf('cc1')"),d0-10000000,'el cobro baja la deuda'); t.eq(await ev(pg,"S.corr.recibos.length"),rc0+1,'emite recibo'); t.eq(await ev(pg,"S.movs.length"),mv0+1,'el efectivo entra a la caja')
        r=await ev(pg,"S.corr.recibos[S.corr.recibos.length-1]"); t.check(r['num'].startswith('X-0001-') and sum(i['amt'] for i in r['imp'])==10000000,'recibo numerado e imputado a comprobantes: '+str(r['imp'])[:80])
        # cobro con cheque
        d1=await ev(pg,"debtOf('cc1')"); ch0=await ev(pg,"S.corr.cheques.length")
        await pg.click('[data-act="ctaCobrar"][data-id="cc1"]'); await pg.wait_for_timeout(150); await pg.fill('#co-a','50000'); await pg.select_option('#co-m','cheque'); await pg.fill('#co-bn','Banco Hipotecario'); await pg.fill('#co-nr','7788'); await pg.fill('#co-fc','2020-01-01'); await mok(pg)
        t.check('vencido' in await merr(pg),'un cheque vencido no se recibe'); await pg.fill('#co-nr','00007788'); await pg.fill('#co-fc','2026-12-30'); await mok(pg)
        t.eq(await ev(pg,"S.corr.cheques.length"),ch0+1,'el cheque entra en cartera'); t.eq(await ev(pg,"debtOf('cc1')"),d1-5000000,'y reduce la deuda')
        await pg.click('[data-act="ctaCobrar"][data-id="cc1"]'); await pg.wait_for_timeout(150); await pg.fill('#co-a','10000'); await pg.select_option('#co-m','cheque'); await pg.fill('#co-bn','Banco Hipotecario'); await pg.fill('#co-nr','00007788'); await pg.fill('#co-fc','2026-12-30'); await mok(pg); t.check('ya está cargado' in await merr(pg),'cheque duplicado rechazado'); await pg.evaluate("document.querySelectorAll('#modal-root .ov').forEach(o=>o.remove())")
        # cobro con retención
        d2=await ev(pg,"debtOf('cc1')"); await pg.click('[data-act="ctaCobrar"][data-id="cc1"]'); await pg.wait_for_timeout(150); await pg.fill('#co-a','40000'); await pg.select_option('#co-m','transferencia'); await pg.evaluate("document.querySelector('#modal-root details').open=true"); await pg.select_option('#co-rt','IIBB'); await pg.fill('#co-ra','1200'); await mok(pg)
        t.eq(await ev(pg,"debtOf('cc1')"),d2-4000000-120000,'la retención también reduce la deuda'); t.check(await ev(pg,"S.corr.retenc.some(r=>r.tipo==='IIBB'&&r.importe===120000&&r.dir==='sufrida')"),'queda registrada como retención sufrida')
        # cheque rechazado reabre la deuda
        cid=await ev(pg,"S.corr.cheques.find(c=>c.nro==='00007788').id"); d3=await ev(pg,"debtOf('cc1')")
        await go(pg,'cfin'); await pg.click(f'[data-act="chqRech"][data-id="{cid}"]'); await pg.wait_for_timeout(150); await mok(pg)
        t.eq(await ev(pg,"debtOf('cc1')"),d3+5000000,'cheque rechazado → la deuda se reabre'); t.eq(await ev(pg,f"S.corr.cheques.find(c=>c.id==='{cid}').estado"),'Rechazado','estado rechazado')
        # depositar: no antes de la fecha
        cid2=await ev(pg,"S.corr.cheques.find(c=>c.nro==='00771205').id"); await pg.click(f'[data-act="chqDep"][data-id="{cid2}"]'); await pg.wait_for_timeout(120); t.check('Todavía no llegó' in await toast(pg),'no se deposita antes de la fecha de cobro')
        cid3=await ev(pg,"S.corr.cheques.find(c=>c.nro==='00045122').id"); await ev(pg,f"S.corr.cheques.find(c=>c.id==='{cid3}').cobro=cToday()"); await go(pg,'cfin'); await pg.click(f'[data-act="chqDep"][data-id="{cid3}"]'); await pg.wait_for_timeout(150)
        t.eq(await ev(pg,f"S.corr.cheques.find(c=>c.id==='{cid3}').estado"),'Depositado','cheque en fecha → depositado')
        # conciliación
        await pg.click('[data-act="ctab"][data-k="cfin"][data-v="bco"]'); await pg.click('[data-act="bcoAuto"]'); await pg.wait_for_timeout(200)
        t.check(await ev(pg,"S.corr.banco.filter(b=>b.conc).length")>=2,'la conciliación por importe empareja el extracto con cheques/cobros: '+str(await ev(pg,"S.corr.banco.filter(b=>b.conc).length")))
        await pg.click('[data-act="bcoImport"]'); await pg.wait_for_timeout(150); await pg.fill('#bi-t','2026-10-29;Acreditación;1500000\n2026-10-30;Comisión;-25000'); await mok(pg); t.eq(await ev(pg,"S.corr.banco.length"),6,'importa extracto pegado')
        # retenciones
        await pg.click('[data-act="ctab"][data-k="cfin"][data-v="ret"]'); await pg.wait_for_timeout(100); t.check('IIBB' in await pg.inner_text('#view'),'lista de retenciones')
        # órdenes de pago
        await pg.click('[data-act="ctab"][data-k="cfin"][data-v="op"]'); sup=await ev(pg,"S.suppliers.filter(s=>s.saldo>0).map(s=>[s.id,s.saldo])"); sid,sal=sup[0]
        await pg.click('[data-act="opNueva"]'); await pg.wait_for_timeout(150); await pg.select_option('#op-p',sid); await pg.fill('#op-a','1000'); await pg.select_option('#op-m','transferencia'); await mok(pg); await pg.wait_for_timeout(300)
        t.eq(await mopen(pg),0,'orden de pago por transferencia: '+await merr(pg)); t.eq(await ev(pg,f"S.suppliers.find(s=>s.id==='{sid}').saldo"),sal-100000,'baja la deuda con el proveedor')
        await pg.click('[data-act="opNueva"]'); await pg.wait_for_timeout(150); await pg.select_option('#op-p',sid); await pg.fill('#op-a','1000'); await pg.select_option('#op-m','cheque'); await pg.fill('#op-b','Banco Macro'); await pg.fill('#op-n','90020'); await pg.fill('#op-f','2026-12-15'); await mok(pg); await pg.wait_for_timeout(300)
        t.check(await ev(pg,"S.corr.cheques.some(c=>c.nro==='90020'&&c.tipo==='propio'&&c.estado==='Emitido')"),'pago con cheque propio emite el cheque ('+await merr(pg)+')')
        await pg.click('[data-act="opNueva"]'); await pg.wait_for_timeout(150); await pg.select_option('#op-p',sid); await pg.select_option('#op-m','cheque'); await pg.select_option('#op-t',cid2); await mok(pg); await pg.wait_for_timeout(300)
        e=await merr(pg); ok=await ev(pg,f"S.corr.cheques.find(c=>c.id==='{cid2}').estado")
        t.check(ok=='Endosado' or 'supera la deuda' in e,'endoso de cheque de terceros a proveedor (estado '+ok+' / '+e[:60]+')')
        await pg.evaluate("document.querySelectorAll('#modal-root .ov').forEach(o=>o.remove())")
        # límite y suspensión
        await login(pg,'u2','1111'); await go(pg,'ccta'); await pg.click('[data-act="ctaSusp"][data-id="cc2"]'); await pg.wait_for_timeout(120)
        t.eq(await ev(pg,"custById('cc2').status"),'suspendido','el supervisor suspende el crédito'); await pg.click('[data-act="ctaSusp"][data-id="cc2"]')
        await pg.click('[data-act="ctaLimite"][data-id="cc3"]'); await pg.wait_for_timeout(120); await pg.fill('#cl-l','1750000'); await pg.fill('#cl-t','20'); await mok(pg)
        t.eq([await ev(pg,"custById('cc3').limit"),await ev(pg,"custById('cc3').term")],[175000000,20],'cambia límite y plazo'); t.check(await ev(pg,"S.audit.some(a=>a.action==='LIMITE_CREDITO')"),'queda en auditoría')
        await login(pg,'u3','0000'); await go(pg,'ccta'); t.check(await pg.is_visible('[data-act="ctaSusp"][data-id="cc2"]')==True,'(el cajero ve la pantalla)') 
        await pg.click('[data-act="ctaSusp"][data-id="cc2"]'); await pg.wait_for_timeout(120); t.check('supervisor' in (await toast(pg)).lower(),'el cajero no suspende crédito')
        # reportes
        await login(pg); await go(pg,'crep')
        rev=await ev(pg,"rpSales().reduce((a,s)=>a+s.total,0)"); G=await ev(pg,"rpGroup('rub').reduce((a,g)=>a+g.rev,0)"); t.eq(G,rev,'la rentabilidad por rubro suma todas las ventas')
        abc=await ev(pg,"rpAbc().map(g=>g.cls).join('')"); t.check(abc.startswith('A') and 'C' in abc and abc==''.join(sorted(abc)),'ABC ordenado A→B→C')
        t.check(await ev(pg,"rpAbc().filter(g=>g.cls==='A').reduce((a,g)=>a+g.share,0)")>=78,'la clase A concentra ~80 % de las ventas')
        for tab in ('abc','cli','aco','fis','rent'):
            await pg.click(f'[data-act="ctab"][data-k="crep"][data-v="{tab}"]'); await pg.wait_for_timeout(150); t.check(len(await pg.inner_text('#view'))>200,'tab '+tab)
        await pg.click('[data-act="ctab"][data-k="crep"][data-v="fis"]'); V=await ev(pg,"libroVentas(dkey(now()).slice(0,7),false)")
        t.check(len(V)>5,'libro IVA ventas con comprobantes: '+str(len(V))); t.check(all(abs(r['n21']+r['i21']+r['n10']+r['i10']-r['total'])<=1 for r in V),'neto + IVA = total en cada comprobante')
        async with pg.expect_download() as dl: await pg.click('[data-act="ivaCsv"]')
        d=await dl.value; t.check(d.suggested_filename.startswith('libro-iva-ventas'),'exporta el Libro IVA a CSV')
        await pg.click('[data-act="ctab"][data-k="crep"][data-v="aco"]'); t.check(await ev(pg,"acopioReport().A0.length")>=1 and 'Cobrado y pendiente' in await pg.inner_text('#view'),'estado de acopios')
        # persistencia
        n=await ev(pg,"S.corr.recibos.length"); await pg.wait_for_timeout(600); await pg.reload(); await pg.wait_for_timeout(2500)
        t.eq(await ev(pg,"S.corr.recibos.length"),n,'los datos del corralón sobreviven a recargar')
        await b.close()
    return t.report('finanzas y reportes')
import sys
sys.exit(1 if asyncio.run(main()) else 0)
