import sys
from playwright.sync_api import sync_playwright
from PIL import Image
out=sys.argv[1]; ts=[float(x) for x in sys.argv[2].split(',')]
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS); pg=b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://localhost:8765/video.html'); pg.wait_for_function('window.ready',timeout=20000)
    n=pg.evaluate('STEPS_SAY.length'); ims=[]
    for i in range(n):
        t=ts[i] if i<len(ts) else ts[-1]
        pg.evaluate(f'renderStep({i},{t})'); pg.locator('#stage').screenshot(path='/tmp/_f.png'); ims.append(Image.open('/tmp/_f.png').convert('RGB').resize((640,360)))
    b.close(); print(errs[:5])
g=Image.new('RGB',(1280,360*((len(ims)+1)//2)),'white')
for k,i in enumerate(ims): g.paste(i,((k%2)*640,(k//2)*360))
g.save(out)
