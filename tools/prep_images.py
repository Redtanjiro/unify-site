import os, io
from PIL import Image, ImageOps
SRC = '../drive-download-20261207T100922Z-1-001'
# target path (no extension) : (source file, ratio w/h, vertical focus 0=top .5=centre 1=bottom[, horizontal focus, zoom])
# zoom < 1 crops tighter than the largest box; used to keep client-name signboards out of frame.
JOBS = {
 # home + destinations
 'assets/img/standard-home':      ('IMG_2157.JPG', 4/5, .5),
 'assets/img/cat-royal':          ('C0330T01.JPG', 4/5, .5),
 'assets/img/cat-coast':          ('_MG_8328.JPG', 4/5, .35, 1.0, .6),
 'assets/img/cat-ghats':          ('4.jpg', 4/5, .5),
 # about
 'assets/img/about-1': ('IMG_2151.JPG', 3/4, .5), 'assets/img/about-2': ('C0327T01.JPG', 3/4, .5),
 'assets/img/about-3': ('Melrish- 406-6956@4513005.jpg', 3/4, .5), 'assets/img/about-4': ('RRR_7832.jpeg', 3/4, .5),
 'assets/img/about-5': ('C0371T01.JPG', 3/4, .5), 'assets/img/about-6': ('IMG_2156.JPG', 3/4, .5),
 'assets/img/behind-scenes': ('DJI_0238.jpg', 4/3, .5),
 # services (Standard plates and the 4/5 work plates are cropped to their slot, not 4/3)
 'assets/img/standard-services': ('IMG_2152.JPG', 4/5, .5),
 # category page heads
 'assets/img/royal-1': ('Picture153.jpg', 4/3, .5), 'assets/img/royal-2': ('IMG_0081.JPG', 4/3, .5), 'assets/img/royal-3': ('0B1A1506.jpeg', 4/3, .5),
 'assets/img/coast-1': ('_MG_8279.JPG', 4/3, .5), 'assets/img/coast-2': ('RKB01938.jpg', 4/3, .5), 'assets/img/coast-3': ('MOHI1832.jpeg', 4/3, .5),
 'assets/img/ghats-1': ('4.jpg', 4/3, .5), 'assets/img/ghats-2': ('DSC_4906.jpg', 4/3, .5), 'assets/img/ghats-3': ('_MG_9255.JPG', 4/3, .5),
 # meaning: Neel confirmed Ponkhvu only (Toran and Chooda held back)
 'assets/img/rite-ponkhvu': ('_MG_8295.JPG', 4/3, .5),
 # our work
 'assets/img/work-1a': ('IMG_2138.JPG', 4/3, .5), 'assets/img/work-1b': ('IMG_2159.JPG', 4/5, .5),
 'assets/img/work-2a': ('C0341T01.JPG', 4/5, .4), 'assets/img/work-2b': ('C0359T01.JPG', 4/3, .5),
 'assets/img/work-3a': ('_MG_8197.JPG', 4/3, .5), 'assets/img/work-3b': ('_MG_8040.JPG', 4/5, .5),
 # gallery (tall 3/4, wide 4/3)
 'assets/gallery/g01': ('C0385T01.JPG', 3/4, .5), 'assets/gallery/g02': ('0RP01693.jpg', 4/3, .5),
 'assets/gallery/g03': ('IMG_2161.JPG', 4/3, .5), 'assets/gallery/g04': ('C0322T01.JPG', 3/4, .5),
 'assets/gallery/g05': ('0B1A1443.jpeg', 4/3, .5), 'assets/gallery/g06': ('GNS01615.jpg', 3/4, .4),
 'assets/gallery/g07': ('_MG_8462.JPG', 4/3, .5), 'assets/gallery/g08': ('C0372T01.JPG', 3/4, .5),
 'assets/gallery/g09': ('RKB02287.jpg', 4/3, .5), 'assets/gallery/g13': ('_MG_9209.JPG', 3/4, .5),
 'assets/gallery/g14': ('IMG_8146.JPG', 4/3, .45, .66, .5), 'assets/gallery/g15': ('_MG_8184.JPG', 3/4, .4),
 'assets/gallery/g16': ('IMG_2132.JPG', 4/3, .5), 'assets/gallery/g17': ('IMG_2155.JPG', 3/4, .5),
 'assets/gallery/g18': ('_MG_9112.JPG', 4/3, .5), 'assets/gallery/g19': ('SAM02342.jpg', 4/3, .5),
 'assets/gallery/g20': ('DSC_2598.jpeg', 4/3, .5), 'assets/gallery/g21': ('_MG_8978.JPG', 4/3, .5),
 'assets/gallery/g22': ('DSC_0442.JPG', 4/3, .5), 'assets/gallery/g23': ('_MG_8339.JPG', 4/3, .5),
 'assets/gallery/g24': ('IMG_2144.JPG', 3/4, .5),
}
def crop(im, r, fy, fx=.5, zoom=1):
    w, h = im.size
    nw, nh = (round(h * r), h) if w / h > r else (w, round(w / r))
    nw, nh = round(nw * zoom), round(nh * zoom)
    x, y = round((w - nw) * fx), round((h - nh) * fy)
    return im.crop((x, y, x + nw, y + nh))
def save(im, path, long, budget):
    im = im.copy(); im.thumbnail((long, long), Image.LANCZOS)
    for q in range(80, 40, -4):
        b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True, progressive=True)
        if b.tell() <= budget: break
    open(path, 'wb').write(b.getvalue()); return im.size, b.tell()
for out, (f, r, *focus) in JOBS.items():
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, f))).convert('RGB')
    im = crop(im, r, *focus)
    s1 = save(im, out + '.jpg', 1600, 300_000); s2 = save(im, out + '-m.jpg', 800, 120_000)
    flag = '  (small source, not upscaled)' if max(im.size) < 1600 else ''
    print(f'{out}: {s1[0]} {s1[1]//1000}KB / {s2[0]} {s2[1]//1000}KB{flag}')
