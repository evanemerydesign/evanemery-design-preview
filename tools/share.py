"""Link-preview pictures, 1200x630: assets/share/<id>.jpg, one per project, from its cover.
usage: python3 tools/share.py <projects.json written by the build: {id: picture}>"""
import json, os, sys
from PIL import Image
W, H = 1200, 630
WHOLE = {"wrights-office-roof"}   # wide pictures shown uncropped
TOP = {"ceiling-dome": .12, "the-burrow": .4}            # photos that fill the card, and how far down to crop
os.makedirs("assets/share", exist_ok=True)
for id, pic in json.load(open(sys.argv[1])).items():
    im = Image.open(f"assets/img/{pic}.webp"); im.seek(0); im = im.convert("RGB"); w, h = im.size
    if (w / h >= 1.2 and id not in WHOLE) or id in TOP:                               # fills the card
        z = max(W / w, H / h); im = im.resize((round(w * z), round(h * z)), Image.LANCZOS)
        x, y = (im.width - W) // 2, round((im.height - H) * TOP.get(id, .5)); out = im.crop((x, y, x + W, y + H))
    else:                                               # tall: shown whole, on its own edge colour
        z = H / h; a = im.resize((round(w * z), H), Image.LANCZOS)
        edge = Image.new("RGB", (2, h)); edge.paste(im.crop((0, 0, 1, h)), (0, 0)); edge.paste(im.crop((w - 1, 0, w, h)), (1, 0))
        out = Image.new("RGB", (W, H), edge.resize((1, 1), Image.BOX).getpixel((0, 0))); out.paste(a, ((W - a.width) // 2, 0))
    out.save(f"assets/share/{id}.jpg", quality=82, optimize=True, progressive=True)
