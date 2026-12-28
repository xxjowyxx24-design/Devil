import asyncio, pathlib
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width':844,'height':390}, device_scale_factor=2)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        await pg.goto(pathlib.Path('www/index.html').resolve().as_uri())
        await pg.screenshot(path='/tmp/menu.png')
        await pg.click('#solo')
        await pg.evaluate("""()=>{const G=__game(),S=Sim,s=S.ISLANDS[0];
          S.add(G,'b','cuartel',0,s.x+6,s.y-2,true);S.add(G,'b','casa',0,s.x-6,s.y,true);S.add(G,'b','flechas',0,s.x+4,s.y+5,true);
          ['arquero','espada','piquero','caballero','dios'].forEach((t,i)=>S.add(G,'u',t,0,s.x-4+i*2,s.y+7));
          for(let i=0;i<60*20;i++)S.tick(G,0.05);}""")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path='/tmp/game.png')
        await pg.click('text=CONSTRUIR')
        await pg.wait_for_timeout(400)
        await pg.screenshot(path='/tmp/build.png')
        print('errores:', errs)
        await b.close()
asyncio.run(main())
