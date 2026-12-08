import os, io
from PIL import Image, ImageOps
SRC = '../drive-download-20261207T100922Z-1-001'
# target path (no extension) : (source file, ratio w/h, vertical focus 0=top .5=centre 1=bottom[, horizontal focus, zoom])
# zoom < 1 crops tighter than the largest box; used to keep client-name signboards out of frame.
JOBS = {
 # destination category cards: frames from the three hero films (4K stills saved to ../_hero-frames/ by tools/hero_video.swift, never committed)
 'assets/img/cat-royal':          ('../_hero-frames/royal.jpg', 4/5, .5, .55),
 'assets/img/cat-coast':          ('../_hero-frames/coast.jpg', 4/5, .5, .3),
 'assets/img/cat-ghats':          ('../_hero-frames/ghats.jpg', 4/5, .5, .45),
 # about
 'assets/img/about-1': ('IMG_2151.JPG', 3/4, .5), 'assets/img/about-2': ('C0327T01.JPG', 3/4, .5),
 'assets/img/about-3': ('Melrish- 406-6956@4513005.jpg', 3/4, .5), 'assets/img/about-4': ('RRR_7832.jpeg', 3/4, .5),
 'assets/img/about-5': ('C0371T01.JPG', 3/4, .5), 'assets/img/about-6': ('IMG_2156.JPG', 3/4, .5),
 'assets/img/behind-scenes': ('DJI_0238.jpg', 4/3, .5),
 # our work (the 4/5 plates are cropped to their slot, not 4/3)
 'assets/img/work-1a': ('IMG_2138.JPG', 4/3, .5), 'assets/img/work-1b': ('IMG_2159.JPG', 4/5, .5),
 'assets/img/work-2a': ('C0341T01.JPG', 4/5, .4), 'assets/img/work-2b': ('C0359T01.JPG', 4/3, .5),
 'assets/img/work-3a': ('_MG_8197.JPG', 4/3, .5), 'assets/img/work-3b': ('_MG_8040.JPG', 4/5, .5),
 # gallery (tall 3/4, wide 4/3): the 14 strongest frames, picked 8 Dec for light and composition, no name signs, none repeated elsewhere on the site
 'assets/gallery/g01': ('C0363T01.JPG', 3/4, .5),  'assets/gallery/g02': ('RKB01938.jpg', 4/3, .5),
 'assets/gallery/g03': ('C0385T01.JPG', 3/4, .5),  'assets/gallery/g04': ('MVM04849.jpg', 4/3, .5, .6),
 'assets/gallery/g05': ('GNS01351.jpg', 3/4, .45), 'assets/gallery/g06': ('RKB02287.jpg', 4/3, .5),
 'assets/gallery/g07': ('_MG_9011.JPG', 4/3, .5),  'assets/gallery/g08': ('C0365T01.JPG', 3/4, .4),
 'assets/gallery/g09': ('IMG_2161.JPG', 4/3, .5),  'assets/gallery/g10': ('_MG_9209.JPG', 3/4, .5),
 'assets/gallery/g11': ('RKB04730.jpg', 4/3, .5),  'assets/gallery/g12': ('GNS02065.jpg', 4/3, .5),
 'assets/gallery/g13': ('IMG_8952.JPG', 4/3, .5),  'assets/gallery/g14': ('SAM02539.jpg', 4/3, .5),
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
