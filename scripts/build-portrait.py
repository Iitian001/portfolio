#!/usr/bin/env python3
"""Turn the pencil portrait into matchbox-label print plates.

    python3 scripts/build-portrait.py      (needs Pillow and numpy)

Reads public/sketch-avatar.webp and writes public/portrait.webp: transparent
background, flat colour plates under a single dark line plate, the way a cheap
offset label is printed. The plates are hand-traced polygons in the source
image's pixel space, and they sit slightly off-register on purpose.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'public' / 'sketch-avatar.webp'
OUT = ROOT / 'public' / 'portrait.webp'
CROP_BOTTOM = 900           # the label's name banner covers everything below

INK = (23, 18, 43)
SKIN, SHIRT = (255, 214, 160), (17, 140, 136)
HAIR, WHITE, TROUSERS = (44, 33, 74), (255, 255, 255), (52, 62, 140)
REGISTER = (3, 2)           # how far the colour plates slip from the line plate

PLATES = [
    (TROUSERS, [[(48, 960), (50, 830), (62, 770), (100, 737), (170, 730), (235, 742), (300, 712), (400, 700),
                 (470, 740), (620, 770), (700, 745), (775, 735), (787, 800), (770, 860), (640, 940), (645, 990),
                 (488, 990), (488, 900), (420, 860), (300, 880), (190, 900), (186, 960)]]),
    (SHIRT, [[(262, 555), (275, 460), (330, 400), (345, 440), (385, 465), (430, 570), (452, 450), (520, 430),
              (536, 316), (600, 325), (680, 360), (712, 420), (738, 578), (722, 590), (775, 720), (772, 745),
              (700, 760), (600, 730), (480, 748), (430, 722), (400, 650), (328, 570), (312, 592)]]),
    (SKIN, [[(290, 235), (350, 215), (440, 190), (466, 240), (474, 208), (492, 206), (496, 240), (487, 275),
             (471, 284), (488, 330), (482, 365), (450, 372), (430, 395), (425, 440), (446, 455), (430, 565),
             (405, 520), (385, 465), (365, 385), (340, 360), (300, 310), (288, 270)],
            [(280, 243), (293, 262), (297, 315), (325, 318), (345, 350), (342, 395), (318, 388), (300, 430),
             (275, 460), (262, 555), (310, 592), (262, 700), (232, 742), (190, 742), (160, 714), (157, 665),
             (195, 560), (228, 455), (245, 380), (249, 340), (262, 330), (268, 285)],
            [(608, 586), (720, 566), (718, 640), (692, 745), (620, 778), (415, 842), (400, 782), (480, 750),
             (600, 700), (615, 682)],
            [(368, 803), (392, 850), (386, 880), (340, 920), (326, 988), (250, 988), (243, 935), (265, 890),
             (320, 835)]]),
    (HAIR, [[(243, 205), (250, 150), (275, 105), (320, 80), (380, 70), (430, 80), (470, 107), (492, 150),
             (494, 190), (480, 212), (467, 238), (440, 200), (400, 214), (350, 224), (300, 238), (283, 250),
             (260, 235)]]),
    (WHITE, [[(340, 385), (362, 374), (395, 395), (413, 430), (408, 458), (382, 464), (350, 448), (335, 415)],
             [(430, 395), (450, 368), (485, 358), (512, 374), (519, 405), (508, 438), (478, 453), (443, 448),
              (427, 425)],
             [(478, 282), (510, 292), (533, 325), (538, 352), (527, 388), (510, 374), (516, 335), (500, 304),
              (478, 298)]]),
]


def mask(size, polygons, blur=1.4):
    layer = Image.new('L', size, 0)
    draw = ImageDraw.Draw(layer)
    for polygon in polygons:
        draw.polygon(polygon, fill=255)
    # Blur then re-threshold softly: rounds the polygon corners into a cut edge.
    layer = layer.filter(ImageFilter.GaussianBlur(5)).point(lambda v: max(0, min(255, (v - 118) * 18)))
    return layer.filter(ImageFilter.GaussianBlur(blur))


def main():
    src = Image.open(SRC).convert('L')
    size = src.size
    lum = np.asarray(src, dtype=float)
    out = Image.new('RGBA', size, (0, 0, 0, 0))
    figure = Image.new('L', size, 0)
    dark = Image.new('L', size, 0)

    for colour, polygons in PLATES:
        plate = mask(size, polygons)
        shifted = Image.new('L', size, 0)
        shifted.paste(plate, REGISTER)
        out.paste(Image.new('RGBA', size, (*colour, 255)), (0, 0), shifted)
        figure.paste(255, (0, 0), plate)
        if colour in (SHIRT, TROUSERS):
            dark.paste(255, (0, 0), plate)
        else:
            dark.paste(0, (0, 0), plate)

    # Line plate. Cloth is drawn almost solid black in pencil, so it gets a much
    # harder curve: only the deepest strokes print, and the colour shows through.
    light = np.clip((205 - lum) / 120, 0, 1)
    cloth = np.clip((78 - np.asarray(src.filter(ImageFilter.GaussianBlur(0.7)), dtype=float)) / 48, 0, 1) ** 1.3
    w = np.asarray(dark, dtype=float) / 255
    alpha = light * (1 - w) + cloth * w
    # Keep strokes just outside the plates (outline, stray hair), drop the hatching.
    keep = figure.filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(2))
    alpha *= np.asarray(keep, dtype=float) / 255
    line = Image.new('RGBA', size, (*INK, 0))
    line.putalpha(Image.fromarray((alpha * 255).astype('uint8')))
    out = Image.alpha_composite(out, line).crop((0, 40, size[0], CROP_BOTTOM))
    out.save(OUT, quality=86, method=6)
    print(out.size, OUT.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
