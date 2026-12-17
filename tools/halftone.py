"""Halftone screens: python3 tools/halftone.py
Each picture becomes a dot screen saved as a transparent mask in assets/print/.
The page fills the dots with the palette's pop colour over white (see .ht in site.css).
PRINTS: id -> (dots across, black point, white point, gamma). Lower the white
point to keep a pale background clean; add an id here and to PRINTS in build.mjs."""
import os
import numpy as np
from PIL import Image, ImageFilter
PRINTS = {
  "fuzzy-robots-02": (104, .06, .74, 1.15), "incongruous-figures-01": (60, .03, .93, 1.0), "moca-pavilion-cover": (70, .05, .9, 1.0),
  **{f"workshop-02-{n}": (46, .05, .86, 1.0) for n in ("00", "01", "02", "03", "05", "07")},
}
def screen(src, dst, dots, lo, hi, gamma, angle=45, ss=3):
    im = Image.open(src).convert("L"); w = min(1500, dots * 15); h = round(im.height * w / im.width); pitch = w / dots
    im = im.resize((w, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(pitch * .28)).resize((w * ss, h * ss), Image.BICUBIC)
    ink = 1 - np.clip((np.asarray(im, float) / 255 - lo) / (hi - lo), 0, 1) ** gamma
    y, x = np.mgrid[0:h * ss, 0:w * ss] / (pitch * ss) * 2 * np.pi; a = np.radians(angle)
    spot = (np.cos(x * np.cos(a) + y * np.sin(a)) + np.cos(y * np.cos(a) - x * np.sin(a))) / 4 + .5
    rank = np.searchsorted(np.sort(spot.ravel()[::97]), spot) / (spot.size // 97 + 1)      # even tone steps
    on = (rank > 1 - ink) & (ink > .035)
    m = Image.fromarray((on * 255).astype("uint8")).resize((w, h), Image.BOX).point(lambda v: round(v / 17) * 17)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0)); out.putalpha(m); out.save(dst, "WEBP", lossless=True, quality=100, method=6)
    print(dst, (w, h), os.path.getsize(dst) // 1024, "KB")
if __name__ == "__main__":
    os.makedirs("assets/print", exist_ok=True)
    for k, v in PRINTS.items():
        screen(f"assets/img/{k}.webp", f"assets/print/{k}.webp", *v)
