import asyncio, pathlib
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width':844,'height':390}, device_scale_factor=2, has_touch=True)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        await pg.goto(pathlib.Path('www/index.html').resolve().as_uri())
        await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/menu.png')
        await pg.click('#solo')
        await pg.evaluate("""()=>{const G=__game(),S=Sim,s=S.ISLANDS[0];
          S.add(G,'b','cuartel',0,s.x+6,s.y-1,true);S.add(G,'b','casa',0,s.x-5,s.y-1,true);S.add(G,'b','flechas',0,s.x+4,s.y+6,true);
          ['arquero','espada','piquero','caballero','dios'].forEach((t,i)=>S.add(G,'u',t,0,s.x-3+i*2,s.y+6-i*0.6));
          ['sombra','golem','cultista'].forEach((t,i)=>{const e=S.add(G,'u',t,-1,s.x-8+i,s.y+9);e.home=0});}""")
        await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/game.png')
        await pg.click('button[aria-label^="CONSTRUIR"]'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/build.png')
        await pg.click('button[aria-label^="TODAS"]'); await pg.wait_for_timeout(400)
        await pg.click('#bchat'); await pg.fill('#chatin','hola'); await pg.press('#chatin','Enter'); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/sel.png')
        await pg.click('#bchat'); await pg.click('#bmenu'); await pg.screenshot(path='/tmp/pause.png'); await pg.click('#resume')
        await pg.evaluate("()=>{const G=__game(); G.t=599.9; G.players[0].ai=false}"); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/win.png')
        print('errores:', errs)
        await b.close()
asyncio.run(main())
