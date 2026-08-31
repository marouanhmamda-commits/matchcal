#!/usr/bin/env python3
"""Generate classy PWA app icons (soccer ball mark on ink gradient)."""
import math
from PIL import Image, ImageDraw, ImageFilter

def lerp(a, b, t):
    return int(a + (b - a) * t)

def vgrad(size, top, bottom):
    img = Image.new("RGBA", (size, size))
    px = img.load()
    for y in range(size):
        t = y / (size - 1)
        r = lerp(top[0], bottom[0], t)
        g = lerp(top[1], bottom[1], t)
        b = lerp(top[2], bottom[2], t)
        for x in range(size):
            px[x, y] = (r, g, b, 255)
    return img

def round_mask(size, radius):
    m = Image.new("L", (size, size), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=255)
    return m

def soccer_ball(draw, cx, cy, R, line_w, col):
    # white sphere with soft shading
    for i in range(int(R), 0, -1):
        t = i / R
        shade = lerp(255, 214, 1 - t)  # brighter center
        draw.ellipse([cx - i, cy - i, cx + i, cy + i], fill=(shade, shade, shade, 255))
    # central pentagon (dark ink)
    pent = []
    for k in range(5):
        ang = -math.pi / 2 + k * 2 * math.pi / 5
        pent.append((cx + (R * 0.42) * math.cos(ang), cy + (R * 0.42) * math.sin(ang)))
    draw.polygon(pent, fill=(17, 24, 39, 255))
    # lines from pentagon vertices to outer ring points
    for (vx, vy) in pent:
        ang = math.atan2(vy - cy, vx - cx)
        ox = cx + (R * 0.94) * math.cos(ang)
        oy = cy + (R * 0.94) * math.sin(ang)
        draw.line([(vx, vy), (ox, oy)], fill=(17, 24, 39, 235), width=line_w)
    # thin emerald ring around sphere
    draw.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(52, 211, 153, 230), width=max(2, line_w))

def make(size, pad_frac, out):
    S = size * 4  # supersample
    base = vgrad(S, (16, 22, 38), (8, 11, 20))
    d = ImageDraw.Draw(base, "RGBA")
    # emerald radial glow
    glow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gc = lerp(16, 211, 153) if False else (16, 211, 153)
    gr = int(S * 0.55)
    for i in range(gr, 0, -1):
        a = int(70 * (i / gr) ** 2)
        gd.ellipse([S//2 - i, S//2 - i, S//2 + i, S//2 + i], fill=(gc[0], gc[1], gc[2], a))
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.10))
    base = Image.alpha_composite(base, glow)
    d = ImageDraw.Draw(base, "RGBA")
    pad = int(S * pad_frac)
    R = (S - 2 * pad) / 2
    cx = cy = S // 2
    soccer_ball(d, cx, cy, R, max(3, S // 90), (17, 24, 39, 255))
    # small gold accent dot (top-right) for a classy touch
    dotr = max(4, S // 40)
    d.ellipse([cx + R*0.78 - dotr, cy - R*0.78 - dotr, cx + R*0.78 + dotr, cy - R*0.78 + dotr],
              fill=(245, 196, 81, 255))
    final = base.resize((size, size), Image.LANCZOS)
    if pad_frac < 0.02:
        mask = round_mask(size, int(size * 0.22))
        final.putalpha(mask)
    else:
        mask = round_mask(size, int(size * 0.22))
        final = Image.alpha_composite(Image.new("RGBA", (size, size)), final) if False else final
        final.putalpha(mask)
    final.save(out, "PNG")
    print("wrote", out)

make(192, 0.0, "/home/user/matchcal/public/icons/icon-192.png")
make(512, 0.0, "/home/user/matchcal/public/icons/icon-512.png")
make(192, 0.16, "/home/user/matchcal/public/icons/maskable-192.png")
make(512, 0.16, "/home/user/matchcal/public/icons/maskable-512.png")
