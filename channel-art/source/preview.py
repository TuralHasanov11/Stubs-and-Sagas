import sys
from PIL import Image, ImageDraw
out=sys.argv[1]
b=Image.open(f'{out}/banner_2560x1440.png').convert('RGB')
lg=Image.open(f'{out}/logo_800.png').convert('RGB')
desk=b.crop((0,509,2560,932)); mob=b.crop((507,509,2053,932))
def roundlogo(sz: int, bg: tuple[int, int, int] = (255,255,255)):
    im=lg.resize((sz,sz),Image.Resampling.LANCZOS); m=Image.new('L',(sz*4,sz*4),0)
    ImageDraw.Draw(m).ellipse((0,0,sz*4-1,sz*4-1),fill=255); m=m.resize((sz,sz),Image.Resampling.LANCZOS)
    o=Image.new("RGB",(sz,sz),bg); o.paste(im,(0,0),m); return o
W=2560; sheet=Image.new('RGB',(W,423+40+423+40+260),(255,255,255))
sheet.paste(desk,(0,0)); sheet.paste(mob,((W-1546)//2,463))
x=40
for sz in (176,98,48,36,24):
    sheet.paste(roundlogo(sz),(x,926+(200-sz)//2)); x+=sz+60
# dark mode row
d=Image.new('RGB',(900,240),(15,15,15)); xx=30
for sz in (98,48,36,24):
    d.paste(roundlogo(sz,(15,15,15)),(xx,(240-sz)//2)); xx+=sz+60
sheet.paste(d,(800,926))
sheet.save(f'{out}/preview_youtube_sizes.png')
