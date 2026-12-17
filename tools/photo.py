"""One picture or clip in, web files out. Location and camera data are not carried over.
usage: python3 tools/photo.py <file> <picture id>   prints {"dims":[w,h,animated]} or {"error":...}"""
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageOps, ImageSequence
src, id = sys.argv[1:3]; ext = os.path.splitext(src)[1].lower(); tmp = tempfile.mkdtemp()
out = lambda o: (print(json.dumps(o)), sys.exit(0))
def small(w, h): return round(min(750, w, 1400 * w / h))                  # same sum as img() in build.mjs
def still(im, whole=True):
    im = ImageOps.exif_transpose(im)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA"); bg = Image.new("RGBA", im.size, "white"); im = Image.alpha_composite(bg, im)
    im = im.convert("RGB")
    if whole: im.thumbnail((1800, 1800), Image.LANCZOS)
    w, h = im.size; s = small(w, h)
    if whole: im.save(f"assets/img/{id}.webp", quality=88, method=5)
    im.resize((s, max(1, round(h * s / w))), Image.LANCZOS).save(f"assets/img/{id}-sm.webp", quality=84, method=5)
    return w, h
try:
    clip = f"assets/video/{id}.mp4"
    if id == "--card" and ext in (".mp4", ".mov", ".m4v"): out({"error": "A link preview has to be a picture, not a video."})
    if ext in (".mp4", ".mov", ".m4v"):
        exe = "tools/.bin/video"
        if not os.path.exists(exe) or os.path.getmtime(exe) < os.path.getmtime("tools/video.swift"):
            os.makedirs("tools/.bin", exist_ok=True); subprocess.run(["swiftc", "-O", "tools/video.swift", "-o", exe], check=True, capture_output=True)
        r = subprocess.run([exe, src, f"{tmp}/c.mp4", f"{tmp}/p.png"], capture_output=True, text=True)
        if r.returncode: out({"error": r.stdout.strip() or "That video could not be converted."})
        if os.path.getsize(f"{tmp}/c.mp4") > 45e6: out({"error": "That clip is too long. Keep it under about two minutes."})
        still(Image.open(f"{tmp}/p.png")); subprocess.run(["mv", f"{tmp}/c.mp4", clip], check=True)
        w, h = Image.open(f"assets/img/{id}.webp").size; out({"dims": [w, h, 0]})
    if id == "--card":                                                       # link preview: fills 1200x630
        if ext in (".heic", ".heif"): subprocess.run(["sips", "-s", "format", "jpeg", src, "--out", f"{tmp}/h.jpg"], check=True, capture_output=True); src = f"{tmp}/h.jpg"
        im = ImageOps.exif_transpose(Image.open(src)).convert("RGBA"); im = Image.alpha_composite(Image.new("RGBA", im.size, "white"), im).convert("RGB")
        ImageOps.fit(im, (1200, 630), Image.LANCZOS).save(f"assets/share/{sys.argv[3]}.jpg", quality=86, optimize=True, progressive=True); out({"dims": [1200, 630, 0]})
    if ext in (".heic", ".heif"):
        subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "95", src, "--out", f"{tmp}/h.jpg"], check=True, capture_output=True); src = f"{tmp}/h.jpg"
    im = Image.open(src); moving = getattr(im, "n_frames", 1) > 1 and im.format in ("GIF", "WEBP")
    if moving:
        fr, du = [], []
        for f in ImageSequence.Iterator(im):
            du.append(f.info.get("duration", 80) or 80); q = f.convert("RGBA"); q = Image.alpha_composite(Image.new("RGBA", q.size, "white"), q).convert("RGB"); q.thumbnail((1100, 1100), Image.LANCZOS); fr.append(q)
        w, h = still(fr[0], False); fr[0].save(f"assets/img/{id}.webp", save_all=True, append_images=fr[1:], duration=du, loop=0, quality=72, method=3)
    else: w, h = still(im)
    if os.path.exists(clip): os.remove(clip)
    out({"dims": [w, h, int(moving)]})
except SystemExit: raise
except Exception as e: out({"error": "That file could not be read as a picture or video."})
