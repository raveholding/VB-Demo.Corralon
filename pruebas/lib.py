import asyncio, sys, json
from playwright.async_api import async_playwright
import pathlib
URL=(pathlib.Path(__file__).resolve().parent.parent/'index.html').as_uri()
class T:
    def __init__(s): s.ok=0; s.bad=[]; s.errs=[]
    def check(s,cond,msg):
        if cond: s.ok+=1
        else: s.bad.append(msg); print('  FALLA:',msg)
    def eq(s,a,b,msg): s.check(a==b,f'{msg}: esperado {b!r}, hay {a!r}')
    def report(s,name):
        print(f'[{name}] {s.ok} ok · {len(s.bad)} fallas · {len(s.errs)} errores de página')
        for e in s.errs[:10]: print('   ',e)
        return len(s.bad)+len(s.errs)
async def start(p,t,w=1280,h=900,hash='#acceso'):
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':w,'height':h})
    pg=await ctx.new_page()
    pg.on('pageerror',lambda e:t.errs.append('PAGEERR '+str(e)))
    pg.on('console',lambda m:t.errs.append('CONSOLE '+m.text) if m.type=='error' and 'favicon' not in m.text else None)
    await pg.goto(URL+hash); await pg.wait_for_timeout(2500)
    return b,pg
async def login(pg,uid='u1',pin='1234'):
    await pg.evaluate("location.hash='#acceso'"); await pg.wait_for_timeout(200)
    await pg.select_option('#lu',uid); await pg.fill('#lp',pin); await pg.click('[data-act="login"]'); await pg.wait_for_timeout(400)
async def go(pg,scr):
    await pg.evaluate(f"location.hash='#panel/{scr}'"); await pg.wait_for_timeout(250)
async def toast(pg):
    return await pg.evaluate("[...document.querySelectorAll('#toast div')].map(x=>x.textContent).join(' | ')")
async def merr(pg):
    return await pg.evaluate("(document.querySelector('#modal-root .merr')||{}).textContent||''")
async def mok(pg):
    await pg.click('#modal-root .mf [data-m="ok"]'); await pg.wait_for_timeout(300)
async def mopen(pg):
    return await pg.evaluate("document.querySelectorAll('#modal-root .ov').length")
async def ev(pg,js): return await pg.evaluate(js)
