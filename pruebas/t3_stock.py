import asyncio
from lib import *
async def main():
    t=T()
    async with async_playwright() as p:
        b,pg=await start(p,t)
        await login(pg); await go(pg,'cdep')
        # --- transferencia entre depósitos
        tot0=await ev(pg,"prod('cem-50').stock"); main0=await ev(pg,"corrStkIn(prod('cem-50'),'d-cub')"); abi0=await ev(pg,"corrStkIn(prod('cem-50'),'d-abi')")
        await pg.click('[data-act="dpMove"][data-id="cem-50"]'); await pg.wait_for_timeout(150)
        await pg.select_option('#mv-f','d-cub'); await pg.select_option('#mv-t','d-abi'); await pg.fill('#mv-q','20'); await mok(pg)
        t.eq([await ev(pg,"prod('cem-50').stock"),await ev(pg,"corrStkIn(prod('cem-50'),'d-cub')"),await ev(pg,"corrStkIn(prod('cem-50'),'d-abi')")],[tot0,main0-20,abi0+20],'transferir mueve entre depósitos y no cambia el total')
        await pg.click('[data-act="dpMove"][data-id="cem-50"]'); await pg.wait_for_timeout(150); await pg.select_option('#mv-f','d-ari'); await pg.select_option('#mv-t','d-abi'); await pg.fill('#mv-q','5'); await mok(pg)
        t.check('sólo hay' in await merr(pg),'no se puede sacar de un depósito sin stock'); await pg.evaluate("document.querySelectorAll('#modal-root .ov').forEach(o=>o.remove())")
        # --- rotura
        await pg.click('[data-act="ctab"][data-k="cdep"][data-v="merma"]'); n0=await ev(pg,"S.corr.mermas.length"); cost=await ev(pg,"prod('cem-50').cost")
        await pg.click('[data-act="dpMerma"]'); await pg.wait_for_timeout(150); await pg.select_option('#mm-p','cem-50'); await pg.select_option('#mm-d','d-cub'); await pg.fill('#mm-q','4'); await pg.select_option('#mm-m','rotura'); await mok(pg)
        t.eq(await ev(pg,"prod('cem-50').stock"),tot0-4,'la rotura descuenta stock'); m=await ev(pg,"S.corr.mermas[S.corr.mermas.length-1]"); t.eq(m['cost'],4*cost,'valoriza la pérdida al costo')
        await pg.click('[data-act="dpMerma"]'); await pg.wait_for_timeout(150); await pg.select_option('#mm-p','cem-50'); await pg.fill('#mm-q','2.5'); await mok(pg); t.check('enteras' in await merr(pg) or 'entera' in await merr(pg),'las bolsas se dan de baja enteras'); await pg.evaluate("document.querySelectorAll('#modal-root .ov').forEach(o=>o.remove())")
        # --- fraccionamiento
        await pg.click('[data-act="dpFrac"]'); await pg.wait_for_timeout(150); await pg.select_option('#fr-s','hie-12'); await pg.fill('#fr-sq','2'); await pg.select_option('#fr-t','hie-8'); await pg.fill('#fr-tq','3'); await pg.select_option('#fr-d','d-abi'); h12=await ev(pg,"prod('hie-12').stock"); h8=await ev(pg,"prod('hie-8').stock"); await mok(pg)
        t.eq([await ev(pg,"prod('hie-12').stock"),await ev(pg,"prod('hie-8').stock")],[h12-2,h8+3],'fraccionar descuenta el entero y suma lo obtenido')
        # --- devolución: buena reingresa, dañada va a merma
        await ev(pg,"location.hash='#panel/cpres'"); await pg.wait_for_timeout(200)
        await pg.click('[data-act="cpNew"]'); await pg.select_option('#cp-p','pal-anc'); await pg.fill('#cp-q','4'); await pg.click('[data-act="cpAdd"]'); await pg.wait_for_timeout(100); await pg.click('[data-act="cpSaveGo"][data-m="venta"]'); await pg.wait_for_timeout(250); await pg.select_option('#pm-1','efectivo'); await mok(pg)
        sale=await ev(pg,"S.sales[S.sales.length-1].id"); pal=await ev(pg,"prod('pal-anc').stock"); cj=await ev(pg,"S.movs.length"); pr=await ev(pg,"S.sales[S.sales.length-1].items[0].price")
        await go(pg,'cdep'); await pg.click('[data-act="ctab"][data-k="cdep"][data-v="dev"]'); await pg.click('[data-act="devNew"]'); await pg.wait_for_timeout(200)
        await pg.select_option('#dv-s',sale); await pg.wait_for_timeout(150); await pg.fill('#dv-q0','9'); await pg.fill('#dv-w','Sobrante'); await mok(pg); t.check('sólo se puede devolver' in await merr(pg),'no se devuelve más de lo vendido')
        await pg.fill('#dv-q0','1'); await pg.select_option('#dv-d','d-sal'); await mok(pg)
        t.eq(await ev(pg,"prod('pal-anc').stock"),pal+1,'devolución en buen estado reingresa al stock'); t.eq(await ev(pg,"S.movs.length"),cj+1,'venta sin cliente: el reintegro sale de la caja')
        t.eq(await ev(pg,"S.corr.devol[S.corr.devol.length-1].monto"),pr,'reintegra lo que se pagó')
        await pg.click('[data-act="devNew"]'); await pg.wait_for_timeout(200); await pg.select_option('#dv-s',sale); await pg.wait_for_timeout(150); await pg.fill('#dv-q0','1'); await pg.select_option('#dv-e','mal'); await pg.fill('#dv-w','Mango roto'); m0=await ev(pg,"S.corr.mermas.length"); await mok(pg)
        t.eq([await ev(pg,"prod('pal-anc').stock"),await ev(pg,"S.corr.mermas.length")],[pal+1,m0+1],'devolución dañada no reingresa y va a merma')
        # devolución con cliente → saldo a favor
        await go(pg,'cpres'); await pg.click('[data-act="cpNew"]'); await pg.select_option('#cp-cust','cc2'); await pg.select_option('#cp-p','dis-115'); await pg.fill('#cp-q','10'); await pg.click('[data-act="cpAdd"]'); await pg.wait_for_timeout(100); await pg.click('[data-act="cpSaveGo"][data-m="venta"]'); await pg.wait_for_timeout(250); await pg.select_option('#pm-1','transferencia'); await mok(pg)
        sale2=await ev(pg,"S.sales[S.sales.length-1].id"); f0=await ev(pg,"corrFavor('cc2')")
        await go(pg,'cdep'); await pg.click('[data-act="ctab"][data-k="cdep"][data-v="dev"]'); await pg.click('[data-act="devNew"]'); await pg.wait_for_timeout(200); await pg.select_option('#dv-s',sale2); await pg.wait_for_timeout(150); await pg.fill('#dv-q0','4'); await pg.fill('#dv-w','Compró de más'); await mok(pg)
        t.check(await ev(pg,"corrFavor('cc2')")>f0,'devolución de un cliente → saldo a favor')
        # --- envases
        s0=await ev(pg,"envSaldo('cc1','e-pal')"); await pg.click('[data-act="envDevol"]'); await pg.wait_for_timeout(150); await pg.select_option('#ev-c','cc1'); await pg.fill('#ev-q','2'); await mok(pg)
        t.eq(await ev(pg,"envSaldo('cc1','e-pal')"),s0-2,'devolver palets baja el saldo del cliente'); await pg.click('[data-act="envDevol"]'); await pg.wait_for_timeout(150); await pg.select_option('#ev-c','cc1'); await pg.fill('#ev-q','99'); await mok(pg); t.check('sólo debe' in await merr(pg),'no se devuelven más envases de los que debe'); await pg.evaluate("document.querySelectorAll('#modal-root .ov').forEach(o=>o.remove())")
        # --- reposición
        await go(pg,'crepo'); rows=await ev(pg,"rpRows().filter(r=>r.st!=='ok').map(r=>[r.p.id,r.st,r.sug])")
        d={r[0]:r for r in rows}
        t.eq(d['pin-esm'][1],'quiebre','sin stock → quiebre'); t.eq(d['mal-188'][1],'minimo','bajo el mínimo'); t.check(d['por-60'][1]=='reponer','punto de reorden'); t.check(all(r[2]>0 for r in rows),'todo producto con alerta trae una cantidad sugerida')
        comp=await ev(pg,"corrComprometido('cem-50')"); t.check(comp>0,'el sugerido descuenta lo vendido en acopio y no entregado (cem-50 comprometido '+str(comp)+')')
        oc0=await ev(pg,"(S.pOrders||[]).length"); await pg.click('[data-act="rpOC"]'); await pg.wait_for_timeout(300); await mok(pg); await pg.wait_for_timeout(500)
        t.check(await ev(pg,"(S.pOrders||[]).length")>oc0,'genera órdenes de compra por proveedor ('+(await merr(pg))+')')
        await pg.click('[data-act="rpEdit"][data-id="mal-188"]'); await pg.wait_for_timeout(150); await pg.fill('#rp-mn','900'); await mok(pg); t.check('mínimo ≤' in await merr(pg),'valida mínimo ≤ reorden ≤ máximo'); await pg.evaluate("document.querySelectorAll('#modal-root .ov').forEach(o=>o.remove())")
        # rol depósito: ve depósitos/remitos/reposición y no ve presupuestos de venta/reportes
        await login(pg,'u5','3333'); names=await ev(pg,"[...document.querySelectorAll('#side a span')].map(x=>x.textContent)")
        t.check('Depósitos y mermas' in names and 'Remitos y hoja de ruta' in names,'el responsable de depósito ve su parte'); t.check('Reportes del corralón' not in names and 'Cheques, bancos y pagos' not in names,'y no ve reportes ni cheques')
        await b.close()
    return t.report('stock y reposición')
import sys
sys.exit(1 if asyncio.run(main()) else 0)
