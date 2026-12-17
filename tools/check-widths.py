"""Checks that no page is wider than the screen, at phone, tablet and laptop widths.
Run from the site folder after `node tools/build.mjs`:
    python3 -m http.server 8971 &     (leave it running)
    python3 tools/check-widths.py
Needs Google Chrome. Prints "N checked; problems: []" when every page fits."""
import glob, os, re, subprocess, tempfile, urllib.parse as U
from concurrent.futures import ThreadPoolExecutor
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
PORT = os.environ.get("PORT", "8971")
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
def url(u, w): return f"http://127.0.0.1:{PORT}/tools/check-frame.html?w={w}&u=" + U.quote(u, safe="")
jobs = [(w, u) for w in (320, 360, 700, 1024) for u in ("index.html", "about/index.html", "work/index.html")]
jobs += [(360, u) for u in sorted(glob.glob("work/*/index.html"))]
def check(job):
    w, u = job
    with tempfile.TemporaryDirectory() as d:
        out = subprocess.run([CHROME, "--headless=new", "--hide-scrollbars", "--virtual-time-budget=12000",
                              f"--user-data-dir={d}", "--dump-dom", "--window-size=1500,1000", url(u, w)],
                             capture_output=True, text=True).stdout
    m = re.search(r"<title>(\d+)x", out)
    return None if m and int(m[1]) <= w else (w, u, m and m[1])
with ThreadPoolExecutor(5) as p: problems = [r for r in p.map(check, jobs) if r]
print(len(jobs), "checked; problems:", problems)
