from PIL import Image,ImageEnhance
A='dl/mhs/x/';W=Image.new('RGBA',(1024,1024),(0,0,0,0))
def put(f,x,y,s,h=None,tint=None,op=0):
    im=Image.open(A+f).convert('RGBA').resize((s,h or s),Image.LANCZOS)
    if op:im.putalpha(255)
    if tint:
        r,g,b,a=im.split();im=Image.merge('RGBA',[c.point(lambda v,t=t:min(255,int(v*t))) for c,t in zip((r,g,b),tint)]+[a])
    W.paste(im,(x,y))
import sys;H=sys.argv[1]
put('clothes/shoes05/shoes05_diffuse.png',0,0,512,op=1);put(f'hair/{H}/{H}_diffuse.png',512,0,512,tint=(.62,.55,.5));put('eyes/materials/brown_eye.png',0,512,256,op=1);put('eyebrows/eyebrow012/eyebrow012.png',256,512,256);put('eyelashes/eyelashes01/eyelashes01.png',512,512,256)
W.save('build/tex/parts.webp',quality=82,method=6,exact=True);W.save('parts.png')
