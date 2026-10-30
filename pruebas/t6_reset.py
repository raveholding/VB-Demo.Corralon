import asyncio
from lib import *
SCR=['cpres','cacop','cent','cdep','crepo','ccta','cfin','crep','inicio','vender','inventario','clientes','proveedores','caja','arqueo']
async def main():
    t=T()
    async with async_playwright() as p:
        b,pg=await start(p,t)
        await login(pg)
        # «Borrar todo y empezar vacío»: las pantallas del corralón no se rompen sin datos
        await go(pg,'config'); await pg.click('[data-act="emptyDemo"]'); await pg.wait_for_timeout(200); await mok(pg); await pg.wait_for_timeout(500)
        t.eq(await ev(pg,"[S.products.length,S.customers.length,S.corr.presup.length,S.corr.acopios.length]"),[0,0,0,0],'queda todo vacío')
        for k in SCR:
            await go(pg,k); t.check(len(await pg.inner_text('#view'))>20,'vacío: abre '+k)
        # «Volver a los datos de ejemplo» restituye todo
        await go(pg,'config'); await pg.click('[data-act="resetDemo"]'); await pg.wait_for_timeout(200); await mok(pg); await pg.wait_for_timeout(3500)
        t.eq(await ev(pg,"[S.products.length,S.customers.length,S.corr.presup.length,S.corr.acopios.length,(S.suppliers||[]).length>=5]"),[40,7,3,2,True],'se restituyen los datos de ejemplo (incluidos proveedores)')
        for k in SCR:
            await go(pg,k); t.check(len(await pg.inner_text('#view'))>20,'ejemplo: abre '+k)
        await b.close()
    return t.report('empezar vacío y volver al ejemplo')
import sys
sys.exit(1 if asyncio.run(main()) else 0)
