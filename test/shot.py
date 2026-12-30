import asyncio, pathlib
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width':844,'height':390}, device_scale_factor=2, has_touch=True)
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
        pg.on('requestfailed', lambda r: errs.append('falta ' + r.url))
        await pg.goto(pathlib.Path('www/index.html').resolve().as_uri()); await pg.wait_for_timeout(800)
        await pg.screenshot(path='/tmp/menu.png')
        await pg.click('#solo'); await pg.click('#emps1 button >> nth=3'); await pg.click('#cols1 button >> nth=1'); await pg.screenshot(path='/tmp/pick.png')
        await pg.click('#go'); await pg.wait_for_timeout(1200); await pg.screenshot(path='/tmp/start.png')
        await pg.evaluate("""()=>{const G=__game(),S=Sim,s=S.ISLANDS[0];Object.assign(G.players[0],{wood:3000,stone:3000,gold:3000,food:3000});
          for(const [t,x,y] of [['cuartel',6,-1],['granja',-6,0],['herreria',0,-6],['templo',-5,-5],['casa',5,-5],['mercado',-7,5]]) S.add(G,'b',t,0,s.x+x,s.y+y,true);
          ['espada','arquero','piquero','caballero','heroe','esp3','sacerdote'].forEach((t,i)=>S.add(G,'u',t,0,s.x-4+i*1.4,s.y+6));
          S.command(G,0,{a:'build',type:'muro',x:s.x-6,y:s.y+8,x2:s.x+2,y2:s.y+8}); S.add(G,'b','puerta',0,s.x+3,s.y+8,true);}""")
        await pg.wait_for_timeout(1000); await pg.screenshot(path='/tmp/base.png')
        await pg.click('button[aria-label="CONSTRUIR"]'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/build.png')
        await pg.click('button[aria-label="TROPAS"]'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/troops.png')
        await pg.click('button[aria-label^="TODAS"]'); await pg.wait_for_timeout(500); await pg.screenshot(path='/tmp/sel.png')
        await pg.click('button[aria-label^="Cancelar"]')
        box = await pg.locator('#mini').bounding_box()
        await pg.mouse.click(box['x']+box['width']*0.5, box['y']+box['height']*0.5)
        await pg.wait_for_timeout(1500); await pg.screenshot(path='/tmp/centre.png')
        await pg.evaluate("()=>{const G=__game(); G.players.slice(1).forEach(q=>{q.alive=false});}"); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/win.png')
        await pg.evaluate("()=>location.reload()"); await pg.wait_for_timeout(1000)
        await pg.click('#solo'); await pg.click('#go'); await pg.wait_for_timeout(500)
        await pg.evaluate("()=>{const G=__game(); G.ents=G.ents.filter(e=>e.owner!==0)}"); await pg.wait_for_timeout(800); await pg.screenshot(path='/tmp/lose.png')
        print('errores:', errs)
        await b.close()
asyncio.run(main())
