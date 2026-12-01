import sys
from playwright.sync_api import sync_playwright
from PIL import Image
out=sys.argv[1]; t=float(sys.argv[2]) if len(sys.argv)>2 else 4.5
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':1280,'height':720})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto('file:///Volumes/WD2T/Projects/servo-lid-mount/video.html'); pg.wait_for_timeout(300)
    n=pg.evaluate('SCENES.length'); ims=[]
    for i in range(n):
        pg.evaluate(f'renderScene({i},{t})'); pg.screenshot(path='/tmp/_f.png'); ims.append(Image.open('/tmp/_f.png').convert('RGB').resize((640,360)))
    b.close(); print(errs)
cols=3; rows=(len(ims)+2)//3; g=Image.new('RGB',(cols*640,rows*360),'white')
for k,i in enumerate(ims): g.paste(i,((k%cols)*640,(k//cols)*360))
g.save(out)
