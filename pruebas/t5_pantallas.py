import asyncio,re
from lib import *
BAD=re.compile(r'kini|licor|vinos|cerveza|alcohol|tabaco|fernet|gaseosa',re.I)
async def main():
    t=T()
    async with async_playwright() as p:
        b,pg=await start(p,t,w=360,h=800)
        await login(pg)
        ids=await ev(pg,"Object.keys(SCREENS).filter(k=>!SCREENS[k].perm||can(SCREENS[k].perm)).filter(k=>!SCREENS[k].show||SCREENS[k].show())")
        print('pantallas:',len(ids))
        for k in ids:
            await go(pg,k); await pg.wait_for_timeout(120)
            w=await ev(pg,"[document.documentElement.scrollWidth,window.innerWidth]")
            txt=await pg.inner_text('#view')
            m=BAD.search(txt)
            t.check(w[0]<=w[1]+1,f'{k}: sin desborde horizontal a 360 px ({w})')
            t.check(not m or k in ('config','inicio','integ','impex','legal','menuadmin','dispositivos','roles'),f'{k}: texto ajeno al rubro «{m.group(0) if m else ""}»')
            if m and k in('config','inicio','integ','impex','legal','menuadmin','dispositivos','roles'): print('   (aviso)',k,'->',m.group(0),'…',txt[max(0,m.start()-40):m.end()+40].replace('\n',' '))
            over=await ev(pg,"[...document.querySelectorAll('#view button, #view .btn')].filter(e=>e.offsetParent&&!e.closest('.tw')).filter(e=>e.getBoundingClientRect().right>window.innerWidth+1).length")
            t.eq(over,0,f'{k}: ningún botón se sale de la pantalla')
        # menú público
        await pg.evaluate("location.hash='#menu'"); await pg.wait_for_timeout(1500)
        fr=[f for f in pg.frames if f!=pg.main_frame]
        txt=''
        for f in fr:
            try: txt+=await f.inner_text('body')
            except Exception: pass
        txt+=await pg.inner_text('body')
        t.check('Corralón Salta' in txt or 'CORRALÓN SALTA' in txt,'el menú público dice Corralón Salta')
        t.check('cemento' in txt.lower() or 'Cemento' in txt,'el menú público lista materiales: '+str(len(txt)))
        kk=re.search(r'kini',txt,re.I); t.check(not kk,'el menú público no menciona Kini')
        # créditos del desarrollador
        await login(pg); await go(pg,'inicio'); side=await pg.inner_text('#side'); t.check('VINCULAR BUSINESS' in side and '(387) 4484132' in side and 'vincularbusiness@gmail.com' in side and 'Tu idea, en buenas manos' in side,'créditos oficiales de Vincular Business en el menú lateral')
        await b.close()
    return t.report('pantallas a 360 px')
import sys
sys.exit(1 if asyncio.run(main()) else 0)
