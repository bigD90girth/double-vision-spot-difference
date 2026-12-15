#!/usr/bin/env python3
"""Build the twelve photo scenes for Double Vision.

Downloads each Creative Commons source photograph from Wikimedia Commons
(credits and licenses live in README.md and game/src/scene-catalog.js),
crops it to the 4:3 panel, then composites the twin print: eight fair
differences per scene via clone-stamped removals with tone matching,
feathered recolors, and added birds, moons, clouds and lit windows.
Writes game/photos/<scene>-a.webp (original) and -b.webp (altered) at
1600x1200, and prints the hotspot list plus per-stage ramp metrics the
catalog mirrors. Coordinates below are in panel space (600x450); the
shipped prints are 1600x1200 so the magnifier has real pixels to show.

Difficulty ramp: scenes are staged easiest first (STAGE_ORDER). Each
stage carries a strength K (early edits are bigger and bolder, late
edits smaller and tone-matched) and a hotspot radius scale that shrinks
stage by stage. The build measures the mean pixel change inside every
hotspot and prints it, so the ramp is checked against the actual
pictures, not just the intentions.

Usage: python3 tools/build-photo-scenes.py   (needs Pillow and numpy)
"""

import json
import os
import urllib.request

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps

# slug -> (source URL on Wikimedia Commons, crop box in source pixels)
SOURCES = {
    "sydney": ("https://upload.wikimedia.org/wikipedia/commons/5/53/Sydney_Opera_House_and_Harbour_Bridge_Dusk_%282%29_2019-06-21.jpg", (650, 200, 4250, 2900)),
    "eiffel": ("https://upload.wikimedia.org/wikipedia/commons/7/7e/Eiffel_Tower_%26_Seine%2C_Paris_May_2014.jpg", (350, 250, 4150, 3100)),
    "goldengate": ("https://upload.wikimedia.org/wikipedia/commons/0/0d/Golden_Gate_Bridge_Clear.JPG", (6, 0, 2587, 1936)),
    "bigben": ("https://upload.wikimedia.org/wikipedia/commons/9/97/Palace_of_Westminster%2C_London_-_Feb_2007.jpg", (920, 0, 2601, 1261)),
    "taj": ("https://upload.wikimedia.org/wikipedia/commons/1/1d/Taj_Mahal_%28Edited%29.jpeg", (237, 0, 3603, 2525)),
    "santorini": ("https://upload.wikimedia.org/wikipedia/commons/9/9c/Santorini_Oia_View.jpg", (0, 241, 3024, 2509)),
    "kyoto": ("https://upload.wikimedia.org/wikipedia/commons/9/90/Fushimi_Inari%2C_Kyoto_-_panoramio.jpg", (192, 0, 3264, 2304)),
    "venice": ("https://upload.wikimedia.org/wikipedia/commons/8/88/Venice_%28grand_canal%29_-_panoramio.jpg", (2, 0, 2847, 2134)),
    "borobudur": ("https://upload.wikimedia.org/wikipedia/commons/a/ae/Borobudur-Temple-Park_Indonesia_Stupas-of-Borobudur-04.jpg", (0, 0, 4530, 3398)),
    "machu": ("https://upload.wikimedia.org/wikipedia/commons/e/eb/Machu_Picchu%2C_Peru.jpg", (89, 0, 1511, 1067)),
    "burano": ("https://upload.wikimedia.org/wikipedia/commons/c/c4/Burano_Vendig_Aug_2021_4.jpg", (700, 650, 4500, 3500)),
    "shibuya": ("https://upload.wikimedia.org/wikipedia/commons/c/c5/Tokyo_Shibuya_Scramble_Crossing_2018-10-09.jpg", (500, 250, 5369, 3902)),
}

CACHE = os.path.join(os.path.dirname(__file__), ".cache")
CROPPED = os.path.join(CACHE, "cropped-hd")
OUT = os.path.join(os.path.dirname(__file__), "..", "game", "photos")


def fetch_cropped():
    os.makedirs(CROPPED, exist_ok=True)
    for slug, (url, box) in SOURCES.items():
        dest = os.path.join(CROPPED, slug + ".jpg")
        if os.path.exists(dest):
            continue
        src = os.path.join(CACHE, slug + "-src.jpg")
        if not os.path.exists(src):
            req = urllib.request.Request(url, headers={"User-Agent": "double-vision-build/1.0"})
            raw = urllib.request.urlopen(req, timeout=60).read()
            with open(src, "wb") as fh:
                fh.write(raw)
        img = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
        img.crop(box).resize((1600, 1200), Image.LANCZOS).save(dest, quality=92)
        print("cropped", slug)


# --- compositing primitives (panel coordinates, scaled by S) ---

S=1600/600
# Edit strength for the scene being built; set by build() from the stage.
K=1.0
def area_scale(): return 0.70+0.30*K
def shrink_box(box):
    cx,cy=(box[0]+box[2])/2,(box[1]+box[3])/2; a=area_scale()
    return (cx-(cx-box[0])*a,cy-(cy-box[1])*a,cx+(box[2]-cx)*a,cy+(box[3]-cy)*a)
def P(v): return int(round(v*S))
def mask_ellipse(size,box,feather=18):
    # Inset the ellipse well inside the box: a tangent ellipse leaves a
    # visible rectangular edge where it touches the box sides.
    inset_x, inset_y = size[0] * 0.10, size[1] * 0.10
    box = [box[0] + inset_x, box[1] + inset_y, box[2] - inset_x, box[3] - inset_y]
    m=Image.new("L",size,0); d=ImageDraw.Draw(m); d.ellipse(box,fill=255)
    return m.filter(ImageFilter.GaussianBlur(feather))
def paste_feather(base,patch,xy,feather=14,alpha=1.0,shape='rect'):
    feather=max(2,min(feather,patch.width//2-1,patch.height//2-1))
    m=Image.new("L",patch.size,0); d=ImageDraw.Draw(m)
    inset=max(1,feather//3)
    if shape=='ellipse':
        d.ellipse([feather//2,feather//2,patch.width-feather//2,patch.height-feather//2],fill=int(255*alpha))
    else:
        d.rounded_rectangle([inset,inset,patch.width-inset,patch.height-inset],radius=feather,fill=int(255*alpha))
    m=m.filter(ImageFilter.GaussianBlur(feather))
    base.paste(patch,xy,m)
def clone(im,src,dst,flip=False,scale=1.0,alpha=1.0,feather=12):
    box=tuple(P(v) for v in src); patch=im.crop(box)
    if flip: patch=patch.transpose(Image.FLIP_TOP_BOTTOM)
    if scale!=1.0: patch=patch.resize((int(patch.width*scale),int(patch.height*scale)),Image.LANCZOS)
    dest=im.crop((P(dst[0]),P(dst[1]),P(dst[0])+patch.width,P(dst[1])+patch.height))
    if dest.size==patch.size:
        import numpy as np
        pa=np.asarray(patch).astype(float); da=np.asarray(dest).astype(float)
        # match using border ring of destination vs whole patch mean, capped shift
        ring=np.concatenate([da[:6].reshape(-1,3),da[-6:].reshape(-1,3),da[:,:6].reshape(-1,3),da[:,-6:].reshape(-1,3)])
        shift=np.clip(ring.mean(axis=0)-pa.reshape(-1,3).mean(axis=0),-28,28)
        patch=Image.fromarray(np.clip(pa+shift,0,255).astype('uint8'))
    paste_feather(im,patch,(P(dst[0]),P(dst[1])),P(feather),alpha)
def erase(im,box,src_xy,feather=10):
    # fill box by cloning same-size patch from src_xy (panel coords)
    w,h=box[2]-box[0],box[3]-box[1]
    clone(im,(src_xy[0],src_xy[1],src_xy[0]+w,src_xy[1]+h),(box[0],box[1]),feather=feather)
def hue_shift(im,box,deg,feather=16,sat=1.0,val=1.0,blend=0.62):
    import numpy as np
    box=shrink_box(box); b=tuple(P(v) for v in box)
    region=im.crop(b).convert("HSV"); arr=np.asarray(region).astype(int)
    arr[...,0]=(arr[...,0]+int(deg*(K**0.8)/360*255))%255
    arr[...,1]=np.clip(arr[...,1]*(1+(sat-1)*K),0,255)
    arr[...,2]=np.clip(arr[...,2]*(1+(val-1)*K),0,255)
    region=Image.fromarray(arr.astype('uint8'),"HSV").convert("RGB")
    blend=min(1.0,blend*(0.55+0.45*K))
    if blend<1.0: region=Image.blend(im.crop(b),region,blend)
    m=mask_ellipse(region.size,[4,4,region.width-4,region.height-4],P(feather))
    im.paste(region,(b[0],b[1]),m)
def tint(im,box,color,alpha=0.45,feather=16):
    alpha=min(0.88,alpha*K); box=shrink_box(box); b=tuple(P(v) for v in box); region=Image.new("RGB",(b[2]-b[0],b[3]-b[1]),color)
    m=mask_ellipse(region.size,[4,4,region.width-4,region.height-4],P(feather)).point(lambda a:int(a*alpha))
    im.paste(region,(b[0],b[1]),m)
def brighten(im,box,factor=1.35,feather=16):
    factor=1+(factor-1)*K; box=shrink_box(box); b=tuple(P(v) for v in box); region=ImageEnhance.Brightness(im.crop(b)).enhance(factor)
    region=ImageEnhance.Color(region).enhance(1.15)
    m=mask_ellipse(region.size,[4,4,region.width-4,region.height-4],P(feather))
    im.paste(region,(b[0],b[1]),m)
def birds(im,cx,cy,n=7,scale=1.0,color=(30,35,45)):
    scale*=0.72+0.28*K
    layer=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
    offsets=[(0,0),(-38,14),(34,18),(-70,34),(66,40),(-18,42),(22,58),(-95,58),(95,66)]
    for i,(ox,oy) in enumerate(offsets[:n]):
        x,y=P(cx+ox*scale),P(cy+oy*scale); w=P((13-(i%3)*2)*scale)
        d.arc([x-w,y-w//2,x,y+w//2],200,340,fill=color+(235,),width=max(2,P(2.2*scale)))
        d.arc([x,y-w//2,x+w,y+w//2],200,340,fill=color+(235,),width=max(2,P(2.2*scale)))
    layer=layer.filter(ImageFilter.GaussianBlur(1.2))
    im.paste(Image.alpha_composite(im.convert("RGBA"),layer).convert("RGB"),(0,0))
def cloud(im,cx,cy,w=130,color=(255,255,255),alpha=170):
    w*=0.85+0.15*K; alpha=int(min(235,alpha*K))
    layer=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
    for ox,oy,rx,ry in [(-0.32,0.08,0.34,0.30),(0,-0.08,0.42,0.40),(0.34,0.06,0.32,0.28),(0.05,0.16,0.5,0.26)]:
        x,y=P(cx+ox*w),P(cy+oy*w*0.45); d.ellipse([x-P(rx*w),y-P(ry*w*0.45),x+P(rx*w),y+P(ry*w*0.45)],fill=color+(alpha,))
    layer=layer.filter(ImageFilter.GaussianBlur(P(7)))
    im.paste(Image.alpha_composite(im.convert("RGBA"),layer).convert("RGB"),(0,0))
def moon(im,cx,cy,r=17):
    r*=0.75+0.25*K
    layer=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
    for rr,a in [(r*2.6,36),(r*1.7,60)]:
        d.ellipse([P(cx-rr),P(cy-rr),P(cx+rr),P(cy+rr)],fill=(255,240,200,a))
    layer=layer.filter(ImageFilter.GaussianBlur(P(6)))
    base=Image.alpha_composite(im.convert("RGBA"),layer)
    d=ImageDraw.Draw(base); d.ellipse([P(cx-r),P(cy-r),P(cx+r),P(cy+r)],fill=(250,244,220,255))
    d.ellipse([P(cx-r*0.45),P(cy-r*0.3),P(cx-r*0.05),P(cy+r*0.1)],fill=(232,224,196,255))
    im.paste(base.convert("RGB"),(0,0))
def glow(im,cx,cy,r=14,color=(255,210,110)):
    r*=0.8+0.2*K
    layer=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
    d.ellipse([P(cx-r*2.2),P(cy-r*2.2),P(cx+r*2.2),P(cy+r*2.2)],fill=color+(110,))
    layer=layer.filter(ImageFilter.GaussianBlur(P(8)))
    base=Image.alpha_composite(im.convert("RGBA"),layer); d=ImageDraw.Draw(base)
    d.ellipse([P(cx-r*0.45),P(cy-r*0.45),P(cx+r*0.45),P(cy+r*0.45)],fill=color+(255,))
    im.paste(base.convert("RGB"),(0,0))
def lit_windows(im,x,y,cols=5,rows=2,dx=17,dy=20,color=(255,196,96)):
    layer=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(layer)
    for r in range(rows):
        for c in range(cols):
            if (r*7+c*3)%4==0: continue
            xx,yy=P(x+c*dx),P(y+r*dy)
            d.rectangle([xx,yy,xx+P(7),yy+P(11)],fill=color+(int(225*min(1.0,0.45+0.55*K)),))
    layer=layer.filter(ImageFilter.GaussianBlur(1.4))
    im.paste(Image.alpha_composite(im.convert("RGBA"),layer).convert("RGB"),(0,0))

def photo_cloud(im,cx,cy,w=150,alpha=0.9):
    w*=0.85+0.15*K; alpha=min(1.0,alpha*K)
    src=Image.open(os.path.join(CROPPED,"taj.jpg")).convert("RGB")
    patch=src.crop((P(28),P(18),P(28+190),P(18+95)))
    patch=patch.resize((P(w),P(w*0.5)),Image.LANCZOS)
    paste_feather(im,patch,(P(cx-w/2),P(cy-w*0.25)),P(30),alpha,shape='ellipse')
def clone_from(im,src_path,src,dst,scale=1.0,alpha=1.0,feather=10):
    other=Image.open(src_path).convert("RGB")
    box=tuple(P(v) for v in src); patch=other.crop(box)
    if scale!=1.0: patch=patch.resize((int(patch.width*scale),int(patch.height*scale)),Image.LANCZOS)
    dest=im.crop((P(dst[0]),P(dst[1]),P(dst[0])+patch.width,P(dst[1])+patch.height))
    if dest.size==patch.size:
        import numpy as np
        pa=np.asarray(patch).astype(float); da=np.asarray(dest).astype(float)
        # match using border ring of destination vs whole patch mean, capped shift
        ring=np.concatenate([da[:6].reshape(-1,3),da[-6:].reshape(-1,3),da[:,:6].reshape(-1,3),da[:,-6:].reshape(-1,3)])
        shift=np.clip(ring.mean(axis=0)-pa.reshape(-1,3).mean(axis=0),-28,28)
        patch=Image.fromarray(np.clip(pa+shift,0,255).astype('uint8'))
    paste_feather(im,patch,(P(dst[0]),P(dst[1])),P(feather),alpha)

fetch_cropped()

# Stage order, easiest first, with the edit strength and hotspot radius
# scale for each stage. K>1 makes early edits bolder and bigger; K<1
# makes late edits smaller and closer in tone to what was there.
STAGES = [
    ("machu",      1.45, 1.30),
    ("goldengate", 1.34, 1.22),
    ("eiffel",     1.24, 1.14),
    ("taj",        1.14, 1.06),
    ("sydney",     1.04, 0.99),
    ("bigben",     0.94, 0.92),
    ("borobudur",  0.84, 0.85),
    ("venice",     0.74, 0.78),
    ("santorini",  0.63, 0.70),
    ("kyoto",      0.52, 0.62),
    ("burano",     0.46, 0.56),
    ("shibuya",    0.40, 0.51),
]
STAGE_OF = {slug: (i + 1, k, rs) for i, (slug, k, rs) in enumerate(STAGES)}


def build(slug, edits):
    global K
    stage, K, radius_scale = STAGE_OF[slug]
    orig = Image.open(os.path.join(CROPPED, slug + ".jpg")).convert("RGB")
    alt = orig.copy()
    diffs = []
    for x, y, r, label, fn in edits:
        fn(alt)
        diffs.append({"x": x, "y": y, "r": max(18, min(54, round(r * radius_scale))), "label": label})
    os.makedirs(OUT, exist_ok=True)
    orig.save(os.path.join(OUT, slug + "-a.webp"), quality=78, method=6)
    alt.save(os.path.join(OUT, slug + "-b.webp"), quality=78, method=6)
    # Measured subtlety: mean absolute pixel change inside each hotspot
    # disc, averaged over the scene. Lower means harder to spot.
    import numpy as np
    delta = np.abs(np.asarray(orig).astype(int) - np.asarray(alt).astype(int)).mean(axis=2)
    yy, xx = np.mgrid[0:delta.shape[0], 0:delta.shape[1]]
    per_diff = []
    for d in diffs:
        disc = (xx - d["x"] * S) ** 2 + (yy - d["y"] * S) ** 2 <= (d["r"] * S) ** 2
        per_diff.append(round(float(delta[disc].mean()), 2))
    metrics = {
        "stage": stage, "strength": K, "radiusScale": radius_scale,
        "avgRadius": round(sum(d["r"] for d in diffs) / len(diffs), 2),
        "meanDelta": round(sum(per_diff) / len(per_diff), 2),
        "perDiffDelta": per_diff,
    }
    print("built", slug, "stage", stage, metrics)
    return {"diffs": diffs, "metrics": metrics}


SC={}
SC["sydney"]=build("sydney",[
 (412,176,26,"The bridge flag vanished",lambda im: erase(im,(376,148,422,192),(455,110),feather=7)),
 (522,68,30,"A moon rose over the harbour",lambda im: moon(im,522,68,16)),
 (92,82,42,"Birds crossed the evening sky",lambda im: birds(im,92,72,7,0.9,(25,30,55))),
 (338,288,34,"The small sail blushed pink",lambda im: tint(im,(305,250,372,330),(240,130,160),0.42)),
 (150,398,48,"The opera lights doubled in the water",lambda im: tint(im,(80,375,230,428),(245,180,90),0.18,feather=34)),
 (70,288,34,"The pylon windows lit up gold",lambda im: brighten(im,(42,248,100,330),1.45)),
 (522,332,40,"More city windows lit up",lambda im: lit_windows(im,492,318,cols=4,rows=2,dx=16,dy=16)),
 (178,252,42,"The dark sail caught the light",lambda im: tint(im,(145,220,215,295),(255,190,120),0.20,feather=26)),
])
SC["eiffel"]=build("eiffel",[
 (255,368,44,"The tour boat vanished",lambda im: erase(im,(205,348,310,390),(55,352),feather=12)),
 (545,360,36,"The speedboat and its wake vanished",lambda im: erase(im,(508,338,585,385),(455,392))),
 (425,92,44,"Birds crossed over the Seine",lambda im: birds(im,425,82,7,1.0)),
 (199,84,26,"A beacon lit on the tower tip",lambda im: glow(im,199,80,8,(255,90,70))),
 (62,302,46,"The trees turned autumn orange",lambda im: tint(im,(14,268,118,342),(235,130,45),0.28,feather=30)),
 (392,348,40,"The moored barges vanished",lambda im: erase(im,(348,330,440,368),(235,388),feather=12)),
 (112,392,42,"Another tour boat crossed the river",lambda im: clone(im,(205,345,312,392),(66,372),scale=0.82,alpha=0.97,feather=10)),
 (322,68,48,"A cloud drifted in",lambda im: photo_cloud(im,322,68,150,0.55)),
])
SC["goldengate"]=build("goldengate",[
 (468,122,52,"The big cloud vanished",lambda im: erase(im,(400,92,545,155),(255,18),feather=20)),
 (335,78,42,"Birds crossed the bay",lambda im: birds(im,335,70,6,0.9)),
 (118,330,42,"A tour boat crossed under the bridge",lambda im: clone_from(im,os.path.join(CROPPED,"eiffel.jpg"),(205,345,312,392),(62,312),scale=0.72,alpha=0.96,feather=10)),
 (148,288,34,"The tower opening went dark",lambda im: tint(im,(128,258,168,322),(20,25,35),0.55,feather=10)),
 (522,338,42,"A boat wake streaked the water",lambda im: tint(im,(478,320,568,352),(240,248,250),0.38,feather=18)),
 (455,228,30,"The far tower turned teal",lambda im: hue_shift(im,(432,195,480,262),85,sat=1.2)),
 (45,238,42,"The city across the bay went dark",lambda im: tint(im,(2,212,92,262),(35,45,70),0.5)),
 (88,418,40,"The foreground brush turned autumn",lambda im: tint(im,(30,388,150,450),(225,125,45),0.36,feather=20)),
])
SC["bigben"]=build("bigben",[
 (563,184,30,"The clock face turned rose",lambda im: tint(im,(540,160,588,210),(245,150,165),0.5,feather=8)),
 (92,68,30,"A moon rose over Westminster",lambda im: moon(im,92,68,15)),
 (305,92,44,"Birds crossed the dusk sky",lambda im: birds(im,305,84,7,0.9,(28,32,52))),
 (142,190,38,"The tall spire lit up gold",lambda im: brighten(im,(118,140,168,245),1.45)),
 (242,300,48,"A wing of windows went dark",lambda im: tint(im,(192,262,295,340),(30,28,55),0.52)),
 (452,402,48,"The river reflection caught fire",lambda im: tint(im,(398,368,508,438),(245,175,85),0.30,feather=24)),
 (563,148,26,"The tower light turned red",lambda im: glow(im,563,148,12,(255,70,55))),
 (428,292,44,"Windows lit up in the dark tower",lambda im: lit_windows(im,398,268,cols=4,rows=3)),
])
SC["taj"]=build("taj",[
 (82,172,32,"The minaret lost its cap",lambda im: erase(im,(64,142,102,202),(122,138),feather=7)),
 (472,82,52,"A cloud drifted in",lambda im: photo_cloud(im,472,82,160,0.72)),
 (185,72,42,"Birds crossed over the dome",lambda im: birds(im,185,64,6,0.9)),
 (512,398,36,"A cypress tree vanished",lambda im: erase(im,(494,355,532,442),(542,360),feather=9)),
 (300,412,46,"The pool reflection brightened",lambda im: brighten(im,(248,382,355,445),1.4)),
 (300,126,26,"The dome finial vanished",lambda im: erase(im,(284,100,318,152),(248,88),feather=7)),
 (368,218,36,"The side dome blushed pink",lambda im: tint(im,(338,188,400,252),(242,150,165),0.4)),
 (72,388,34,"The visitors vanished from the path",lambda im: erase(im,(48,368,100,410),(112,368),feather=9)),
])
SC["santorini"]=build("santorini",[
 (245,208,40,"The blue dome turned teal",lambda im: hue_shift(im,(200,172,292,248),55,sat=1.15)),
 (196,288,32,"The little dome turned pink",lambda im: hue_shift(im,(168,262,228,315),120,sat=1.2)),
 (428,238,44,"The peach house changed colour",lambda im: hue_shift(im,(382,198,478,282),70)),
 (332,112,32,"The bell tower vanished",lambda im: erase(im,(308,82,358,145),(258,82),feather=8)),
 (572,212,38,"The red house turned blue",lambda im: hue_shift(im,(538,168,600,260),150)),
 (362,238,36,"The crowd in the lane vanished",lambda im: erase(im,(338,205,390,275),(292,205),feather=9)),
 (520,388,44,"The white dome turned gold",lambda im: tint(im,(468,345,575,432),(245,190,90),0.42)),
 (48,302,44,"The orange house turned green",lambda im: hue_shift(im,(2,258,98,350),75)),
])
SC["kyoto"]=build("kyoto",[
 (302,88,44,"The lantern turned blue",lambda im: hue_shift(im,(248,38,360,140),140,sat=1.1)),
 (472,262,44,"The writing left the pillar",lambda im: clone(im,(518,150,562,380),(450,150),feather=10)),
 (82,302,52,"Light spilled into the tunnel",lambda im: brighten(im,(18,245,150,365),1.65)),
 (355,420,36,"The black pillar base turned red",lambda im: tint(im,(330,398,384,450),(215,60,25),0.5,feather=10)),
 (122,212,34,"A distant lantern lit up",lambda im: glow(im,122,212,11,(255,190,110))),
 (78,58,48,"The ceiling beams went dark",lambda im: tint(im,(15,18,150,105),(30,8,4),0.55)),
 (248,425,44,"Warm light pooled on the floor",lambda im: tint(im,(205,405,295,450),(255,150,60),0.20,feather=20)),
 (228,252,40,"The writing left another pillar",lambda im: clone(im,(262,150,298,360),(210,150),feather=9)),
])
SC["venice"]=build("venice",[
 (235,292,36,"The gondolier changed his shirt",lambda im: tint(im,(216,268,258,322),(215,45,40),0.45,feather=12)),
 (502,332,44,"The moored gondolas vanished",lambda im: erase(im,(452,308,555,355),(452,362),feather=10)),
 (385,152,40,"The shutters turned teal",lambda im: hue_shift(im,(345,112,428,195),70)),
 (285,132,32,"The chimney vanished",lambda im: erase(im,(266,107,306,158),(198,92),feather=7)),
 (408,385,48,"The canal reflection caught the sun",lambda im: tint(im,(352,358,468,420),(250,205,130),0.30,feather=26)),
 (150,222,46,"The palazzo changed colour",lambda im: hue_shift(im,(102,178,200,268),65)),
 (562,212,36,"The balcony flowers changed colour",lambda im: hue_shift(im,(528,182,598,245),130,sat=1.25)),
 (92,72,42,"Birds crossed over the canal",lambda im: birds(im,92,64,6,0.9)),
])
SC["borobudur"]=build("borobudur",[
 (165,248,36,"The stupa lost its spire",lambda im: erase(im,(147,218,186,282),(192,214),feather=8)),
 (300,348,48,"The Buddha turned to gold",lambda im: tint(im,(248,298,355,402),(235,175,70),0.42)),
 (445,96,28,"The antenna vanished",lambda im: erase(im,(434,64,458,130),(462,62),feather=6)),
 (562,302,44,"The great stupa caught the sun",lambda im: brighten(im,(512,248,600,360),1.4)),
 (92,82,52,"A cloud drifted in",lambda im: photo_cloud(im,92,82,150,0.85)),
 (62,388,44,"Moss crept over the stone wall",lambda im: tint(im,(12,358,115,422),(95,135,60),0.32,feather=18)),
 (215,272,32,"Another spire vanished",lambda im: erase(im,(200,244,233,302),(238,240),feather=8)),
 (38,292,36,"Mist swallowed the far mountain",lambda im: tint(im,(0,265,80,320),(228,236,244),0.42,feather=18)),
])
SC["machu"]=build("machu",[
 (118,78,44,"Birds crossed the Andes sky",lambda im: birds(im,118,70,7,0.95)),
 (322,302,46,"The terrace grass dried gold",lambda im: tint(im,(272,265,375,342),(220,170,70),0.34,feather=20)),
 (95,322,42,"The hut roof turned red",lambda im: tint(im,(52,292,142,358),(190,80,50),0.34,feather=18)),
 (368,98,40,"Snow settled on the peak",lambda im: tint(im,(342,66,398,120),(250,252,255),0.34,feather=32)),
 (502,392,46,"The ruin walls fell into shadow",lambda im: tint(im,(452,352,555,435),(25,30,45),0.45)),
 (452,332,42,"The plaza grass changed colour",lambda im: tint(im,(408,300,500,365),(215,175,75),0.32,feather=20)),
 (72,172,44,"Mist swallowed the ridge",lambda im: tint(im,(32,148,118,205),(225,235,245),0.20,feather=32)),
 (300,52,52,"A cloud drifted in",lambda im: photo_cloud(im,300,52,165,0.88)),
])


SC["burano"]=build("burano",[
 (390,72,40,"The church roof turned slate blue",lambda im: hue_shift(im,(352,50,428,98),150,sat=1.25,blend=1.0)),
 (232,255,42,"The blue house turned violet",lambda im: hue_shift(im,(205,232,262,282),160,sat=1.3,blend=1.0)),
 (395,335,40,"The green house turned orange",lambda im: hue_shift(im,(372,312,420,360),170,sat=1.3,blend=1.0)),
 (508,338,36,"The red boat turned blue",lambda im: tint(im,(496,324,522,354),(40,90,230),0.9,feather=8)),
 (78,340,38,"The cafe umbrellas turned violet",lambda im: hue_shift(im,(60,323,98,358),180,sat=1.35,blend=1.0)),
 (275,336,40,"The pink house turned teal",lambda im: hue_shift(im,(252,313,298,360),150,sat=1.3,blend=1.0)),
 (322,232,44,"Sunlight pooled on the piazza",lambda im: tint(im,(293,213,355,252),(225,175,90),0.85,feather=22)),
 (42,292,38,"The red awning turned teal",lambda im: hue_shift(im,(20,273,66,312),170,sat=1.3,blend=1.0)),
])
SC["shibuya"]=build("shibuya",[
 (105,155,42,"The round sign turned orange",lambda im: hue_shift(im,(80,130,132,184),185,sat=1.3,blend=1.0)),
 (215,172,42,"The green billboard turned violet",lambda im: hue_shift(im,(190,148,242,198),170,sat=1.3,blend=1.0)),
 (360,112,46,"The big screen turned magenta",lambda im: hue_shift(im,(320,86,404,140),155,sat=1.3,blend=1.0)),
 (262,205,38,"The pink sign turned green",lambda im: hue_shift(im,(238,186,290,224),190,sat=1.35,blend=1.0)),
 (355,275,42,"The coffee sign glowed gold",lambda im: tint(im,(316,260,397,292),(255,175,60),0.9,feather=14)),
 (492,205,36,"The blue banner turned orange",lambda im: hue_shift(im,(480,158,507,254),175,sat=1.3,blend=1.0)),
 (70,62,38,"A moon rose over Shibuya",lambda im: moon(im,70,62,13)),
 (272,365,42,"A commuter changed his shirt",lambda im: tint(im,(250,333,297,402),(220,50,40),0.85,feather=18)),
])

if __name__ == "__main__":
    fetch_cropped()
    ordered = {slug: SC[slug] for slug, _, _ in STAGES}
    print(json.dumps(ordered, indent=1))
