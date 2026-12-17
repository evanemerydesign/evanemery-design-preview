"""One halftone silhouette per project: assets/shape/<id>.webp (alpha only, coloured by CSS).

usage: python3 tools/shapes.py <masks folder> [project ids]
Masks are white-on-black cut-outs named <picture>-sm.png. SHAPES says which picture
carries each project's key shape; "@x0,y0,x1,y1" uses only that part of it."""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter
SHAPES = json.load(open("content/shapes.json"))
N, PITCH, SS = 640, 12.5, 3

def shape(id, pic, masks):
    pic, _, part = pic.partition("@")
    src = Image.open(f"assets/img/{pic}-sm.webp").convert("L")
    m = Image.open(f"{masks}/{pic}-sm.png").convert("L").resize(src.size)
    a = np.asarray(m) > 110
    if part:
        x0, y0, x1, y1 = [float(q) for q in part.split(",")]; keep = np.zeros_like(a); hh, ww = a.shape
        keep[int(y0*hh):int(y1*hh), int(x0*ww):int(x1*ww)] = True; a &= keep
    # drop specks: keep what survives an opening, grown back
    k = Image.fromarray((a * 255).astype("uint8")).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(5))
    a &= np.asarray(k) > 0
    ys, xs = np.where(a); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    w, h = box[2] - box[0], box[3] - box[1]; z = N * .94 / max(w, h); W, H = max(1, round(w * z)), max(1, round(h * z))
    g = np.asarray(src, float); v = np.sort(g[a]); rank = np.searchsorted(v, g) / len(v)      # even tones, whatever the photo
    local = g - np.asarray(src.filter(ImageFilter.GaussianBlur(max(w, h) / 9)), float)
    dark = np.clip(1 - rank - local / 160, 0, 1)
    tone = Image.fromarray((dark * 255).astype("uint8")).crop(box).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(2))
    sil = Image.fromarray((a * 255).astype("uint8")).crop(box).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.5))
    T, M = np.zeros((N, N)), np.zeros((N, N)); ox, oy = (N - W) // 2, (N - H) // 2
    T[oy:oy+H, ox:ox+W] = np.asarray(tone) / 255; M[oy:oy+H, ox:ox+W] = np.asarray(sil) / 255
    n = N * SS; Y, X = np.mgrid[0:n, 0:n] / SS; c = 2 ** -.5
    u, t = (X + Y) * c / PITCH, (Y - X) * c / PITCH; cu, ct = np.floor(u) + .5, np.floor(t) + .5
    px = np.clip(((cu - ct) * c * PITCH).astype(int), 0, N - 1); py = np.clip(((cu + ct) * c * PITCH).astype(int), 0, N - 1)
    r = .24 + .5 * T[py, px] ** .9                                                         # never empty, so the outline always reads
    dots = (np.hypot(u - cu, t - ct) < r) & (M[np.minimum(Y.astype(int), N-1), np.minimum(X.astype(int), N-1)] > .5)
    al = Image.fromarray((dots * 255).astype("uint8")).resize((N, N), Image.BOX).point(lambda q: round(q / 17) * 17)
    out = Image.new("RGBA", (N, N)); out.putalpha(al); out.save(f"assets/shape/{id}.webp", lossless=True, method=6, exact=False)

if __name__ == "__main__":
    os.makedirs("assets/shape", exist_ok=True)
    for id in sys.argv[2:] or SHAPES: shape(id, SHAPES[id], sys.argv[1])
