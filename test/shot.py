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
        await pg.click('#solo'); await pg.click('#emps1 button >> nth=3'); await pg.click('#diffs button >> nth=2'); await pg.screenshot(path='/tmp/pick.png')
        await pg.click('#go')
        await pg.evaluate("""()=>{const G=__game(),S=Sim,s=S.ISLANDS[0];Object.assign(G.players[0],{wood:3000,stone:3000,gold:3000});
          S.add(G,'b','cuartel',0,s.x+6,s.y-1,true);S.add(G,'u','heroe',0,s.x+1,s.y+6);S.add(G,'u','espada',0,s.x+3,s.y+5);
          S.command(G,0,{a:'bridge',x:S.ISLANDS[1].x,y:S.ISLANDS[1].y});S.command(G,0,{a:'build',type:'muro',x:s.x-6,y:s.y+8,x2:s.x+2,y2:s.y+10});}""")
        await pg.wait_for_timeout(600)
        await pg.click('button[aria-label^="TROPAS"]'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/hero.png')
        await pg.click('button[aria-label^="TROPAS"]'); await pg.click('button[aria-label^="COMERCIAR"]'); await pg.wait_for_timeout(300); await pg.screenshot(path='/tmp/lock.png')
        await pg.click('button[aria-label^="TODAS"]'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/sel.png')
        await pg.click('button[aria-label^="Cancelar"]')
        await pg.click('button[aria-label^="ATAQUE"]')
        for i,(x,y) in enumerate([(844*0.5,390*0.5)]): pass
        box = await pg.locator('#mini').bounding_box()
        await pg.mouse.click(box['x']+box['width']*0.27, box['y']+box['height']*0.08)
        await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/sea.png')
        await pg.evaluate("()=>{const G=__game(); G.t=599.9}"); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/war.png')
        await pg.evaluate("()=>{const G=__game(); G.ents=G.ents.filter(e=>e.owner!==0)}"); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/lose.png')
        print('errores:', errs)
        await b.close()
asyncio.run(main())
