#!/usr/bin/env python3
"""Generate original, seamlessly looping animated wallpapers in Catppuccin Mocha (purple/blue).

usage: make.py [name ...] [--preview]     (no names = all)
Output: ~/Pictures/Wallpapers/<name>.mp4  (1920x1080, 30 fps, loops seamlessly)
--preview renders one frame per wallpaper to the scratch dir instead.

Every moving part runs on a period that divides the loop length, so the last frame flows into the first.
Pixel-art scenes are drawn at 480x270 and scaled up 4x with sharp pixels.
"""
import math, os, random, subprocess, sys, tempfile

OUT = os.path.expanduser("~/Pictures/Wallpapers")
TMP = tempfile.mkdtemp(prefix="animwall-")
FPS = 30

# Catppuccin Mocha
C = dict(crust=(17, 17, 27), mantle=(24, 24, 37), base=(30, 30, 46), surface0=(49, 50, 68),
         surface1=(69, 71, 90), overlay0=(108, 112, 134), text=(205, 214, 244), lavender=(180, 190, 254),
         blue=(137, 180, 250), sapphire=(116, 199, 236), mauve=(203, 166, 247), yellow=(249, 226, 175),
         violet=(124, 92, 196), deep=(36, 30, 64), night=(22, 20, 42))


def ff(*args):
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", *args], check=True)


def encode_args(out):
    return ["-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", out]


# ── tiny raster helpers (pure Python, PPM files) ────────────────────────────
class Canvas:
    def __init__(self, w, h, color=(0, 0, 0)):
        self.w, self.h = w, h
        self.px = [list(color) for _ in range(w * h)]

    def set(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.px[y * self.w + x] = list(c)

    def get(self, x, y):
        return self.px[int(y) * self.w + int(x)]

    def rect(self, x0, y0, x1, y1, c):
        for y in range(max(0, int(y0)), min(self.h, int(y1))):
            for x in range(max(0, int(x0)), min(self.w, int(x1))):
                self.px[y * self.w + x] = list(c)

    def circle(self, cx, cy, r, c):
        for y in range(int(cy - r), int(cy + r) + 1):
            for x in range(int(cx - r), int(cx + r) + 1):
                if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                    self.set(x, y, c)

    def save(self, path):
        with open(path, "wb") as f:
            f.write(b"P6 %d %d 255\n" % (self.w, self.h))
            f.write(bytes(v for p in self.px for v in p))
        return path


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def sky(cv, top, bottom, bands=10, until=None):
    """Banded pixel-art gradient with a little dithering between bands."""
    until = until or cv.h
    for y in range(until):
        t = y / until
        band = min(bands - 1, int(t * bands))
        frac = t * bands - band
        for x in range(cv.w):
            b = band + (1 if frac > 0.75 and (x + y) % 2 == 0 else 0)
            cv.px[y * cv.w + x] = list(mix(top, bottom, min(1, b / (bands - 1))))


# ── 1. violet plasma (smooth) ───────────────────────────────────────────────
def plasma(out, dur):
    P = dur
    v = (f"(sin(X/37+2*PI*T/{P})+sin(Y/23-2*PI*T/{P}*2)+sin((X+Y)/53+2*PI*T/{P})"
         f"+sin(hypot(X-240+60*sin(2*PI*T/{P}),Y-135+40*cos(2*PI*T/{P}))/19))")
    # map v (-4..4) to a dark violet/blue palette
    r = f"17+60*pow(0.5+0.5*sin({v}*0.8),2)+20*pow(0.5+0.5*sin({v}*0.8+2.1),3)"
    g = f"17+18*pow(0.5+0.5*sin({v}*0.8+1.2),2)+30*pow(0.5+0.5*sin({v}*0.8+2.1),3)"
    b = f"27+110*pow(0.5+0.5*sin({v}*0.8),2)+85*pow(0.5+0.5*sin({v}*0.8+2.1),3)"
    ff("-f", "lavfi", "-i", f"color=black:s=480x270:r={FPS}:d={dur},format=gbrp,geq=r='{r}':g='{g}':b='{b}'",
       "-vf", "scale=1920:1080:flags=bicubic,gblur=sigma=5,noise=alls=2:allf=t", *encode_args(out))


# ── 2. neon grid (smooth, synthwave without the pink) ───────────────────────
def neon_grid(out, dur):
    P = dur / 4  # grid scrolls one cell every P seconds
    H0 = 0.56     # horizon
    # below the horizon: perspective grid. z = depth, lines where frac() is near 0
    z = f"(1/(Y/H-{H0}+0.001))"
    hline = f"pow(1-abs(2*mod({z}*0.55+T/{P},1)-1),max(6,{z}*2))"
    vline = f"pow(1-abs(2*mod((X/W-0.5)*{z}*7,1)-1),max(10,{z}*3))"
    grid = f"if(gt(Y/H,{H0}),max({hline},{vline})*min(1,(Y/H-{H0})*6),0)"
    # above: sun with stripes + glow
    sd = f"hypot((X/W-0.5)*16/9,(Y/H-0.40)*1)"
    stripes = f"lt(mod(Y/H*60,1),min(0.9,max(0,(Y/H-0.36)*12)))"
    sun = f"if(lt(Y/H,{H0})*lt({sd},0.17),1-{stripes},0)"
    glow = f"if(lt(Y/H,{H0}),exp(-{sd}*{sd}/0.03)*0.35,0)+if(gt(Y/H,{H0}),exp(-pow((Y/H-{H0})*30,2))*0.6,0)"
    sunt = f"((Y/H-0.23)/0.33)"  # 0 at top of sun, 1 at bottom -> mauve to blue
    r = f"min(255,17+{grid}*137+{sun}*(203+(137-203)*{sunt})+{glow}*150)"
    g = f"min(255,17+{grid}*180+{sun}*(166+(180-166)*{sunt})+{glow}*120)"
    b = f"min(255,30+{grid}*250+{sun}*(247+(250-247)*{sunt})+{glow}*250+(1-Y/H)*20)"
    ff("-f", "lavfi", "-i", f"color=black:s=960x540:r={FPS}:d={dur},format=gbrp,geq=r='{r}':g='{g}':b='{b}'",
       "-vf", "scale=1920:1080:flags=bicubic,gblur=sigma=0.8", *encode_args(out))


# ── 3. starfield drift (smooth) ─────────────────────────────────────────────
def starfield(out, dur):
    W, H = 1920, 1080
    rnd = random.Random(11)
    cv = Canvas(W, H, C["crust"])
    # faint nebula: a few big soft blobs, wrapped horizontally so the strip tiles
    blobs = [(rnd.uniform(0, W), rnd.uniform(200, 880), rnd.uniform(220, 420),
              rnd.choice([C["violet"], (60, 80, 160), C["deep"]])) for _ in range(7)]
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            acc = [17.0, 17.0, 27.0]
            for bx, by, br, bc in blobs:
                dx = min(abs(x - bx), W - abs(x - bx))
                d2 = (dx * dx + (y - by) ** 2) / (br * br)
                if d2 < 4:
                    k = math.exp(-d2 * 1.6) * 0.32
                    for i in range(3):
                        acc[i] += bc[i] * k
            c = [min(255, int(a)) for a in acc]
            for yy in (y, y + 1):
                for xx in (x, x + 1):
                    cv.px[yy * W + xx] = c
    neb = cv.save(f"{TMP}/neb.ppm")
    stars = Canvas(W, H, (0, 0, 0))
    for _ in range(1400):
        x, y = rnd.randrange(W), rnd.randrange(H)
        b = 0.35 + 0.65 * rnd.random() ** 1.6
        c = mix((60, 60, 90), rnd.choice([C["text"], C["lavender"], C["blue"]]), b)
        stars.set(x, y, c)
        if b > 0.8:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                stars.set(x + dx, y + dy, mix((0, 0, 0), c, 0.45))
    st = stars.save(f"{TMP}/stars.ppm")
    speed_n, speed_s = W / dur, W / (dur / 2)  # nebula: 1 lap per loop, stars: 2 laps
    ff("-loop", "1", "-r", str(FPS), "-i", neb, "-loop", "1", "-r", str(FPS), "-i", st, "-t", str(dur),
       "-filter_complex",
       f"[0:v]split[a][b];[a][b]hstack,crop={W}:{H}:x='mod(t*{speed_n},{W})':y=0[n];"
       f"[1:v]split[c][d];[c][d]hstack,crop={W}:{H}:x='mod(t*{speed_s},{W})':y=0,format=gbrp[s];"
       f"[n]format=gbrp,gblur=sigma=18[nb];[nb][s]blend=all_mode=screen,format=yuv420p[v]",
       "-map", "[v]", "-r", str(FPS), *encode_args(out))


# ── pixel-art pieces ────────────────────────────────────────────────────────
PW, PH = 480, 270


def pixel_stars(seed, n, ymax):
    rnd = random.Random(seed)
    cv = Canvas(PW, PH)
    for _ in range(n):
        x, y = rnd.randrange(PW), rnd.randrange(int(ymax))
        cv.set(x, y, rnd.choice([C["text"], C["lavender"], C["blue"], (120, 120, 170)]))
    return cv


def twinkle_expr(P):
    # each star blinks with its own phase (hash of its position)
    return (f"p(X,Y)*(0.45+0.55*pow(0.5+0.5*sin(2*PI*(T/{P}*2+mod(sin(X*12.9898+Y*78.233)*43758.5453,1))),2))")


def pixel_finish(out, dur, filter_complex, inputs):
    ff(*inputs, "-t", str(dur), "-filter_complex",
       filter_complex + ";[scene]scale=1920:1080:flags=neighbor,format=yuv420p[v]",
       "-map", "[v]", "-r", str(FPS), *encode_args(out))


# ── 4. castle at night (pixel) ──────────────────────────────────────────────
def castle_night(out, dur):
    cv = Canvas(PW, PH)
    sky(cv, C["night"], C["violet"], bands=9, until=200)
    cv.rect(0, 200, PW, PH, C["violet"])
    # moon with a soft halo
    for r, col in ((30, mix(C["night"], C["violet"], 0.55)), (24, mix(C["night"], C["lavender"], 0.35))):
        cv.circle(370, 62, r, col)
    cv.circle(370, 62, 15, C["text"])
    cv.circle(376, 57, 4, C["lavender"]); cv.circle(364, 68, 3, C["lavender"])
    # far hills
    for x in range(PW):
        h = 196 + 10 * math.sin(x / 47) + 6 * math.sin(x / 19 + 1)
        cv.rect(x, h, x + 1, PH, mix(C["night"], C["violet"], 0.35))
    # castle silhouette
    sil = C["crust"]
    cx = 150
    cv.rect(cx - 70, 150, cx + 70, 215, sil)                       # wall
    for x in range(cx - 70, cx + 70, 8): cv.rect(x, 145, x + 4, 150, sil)   # crenellations
    for tx, tw, th in ((cx - 78, 24, 95), (cx + 54, 24, 95), (cx - 14, 28, 125)):
        cv.rect(tx, 215 - th, tx + tw, 215, sil)
        for x in range(tx, tx + tw, 6): cv.rect(x, 215 - th - 5, x + 3, 215 - th, sil)
    for wx, wy in ((cx - 70, 140), (cx + 62, 140), (cx - 3, 112), (cx - 3, 132)):
        cv.rect(wx, wy, wx + 4, wy + 6, C["yellow"])                # lit windows
    cv.rect(cx - 9, 190, cx + 9, 215, mix(sil, C["yellow"], 0.05))  # gate
    # near ground
    for x in range(PW):
        h = 214 + 4 * math.sin(x / 31)
        cv.rect(x, h, x + 1, PH, C["crust"])
    scene = cv.save(f"{TMP}/castle.ppm")
    stars = pixel_stars(4, 110, 190)
    st = stars.save(f"{TMP}/castle-stars.ppm")
    # clouds: soft lavender streaks, drawn wrapping so the strip tiles horizontally
    cl = Canvas(PW, PH)
    rnd = random.Random(8)
    for _ in range(9):
        x0, y0, w = rnd.randrange(PW), rnd.randrange(20, 120), rnd.randrange(40, 110)
        for dy in range(0, rnd.randrange(3, 7)):
            for dx in range(int(w * (1 - abs(dy - 2) * 0.18))):
                cl.set((x0 + dx + dy * 2) % PW, y0 + dy, (38, 36, 66))
    clouds = cl.save(f"{TMP}/clouds.ppm")
    sp = PW / dur
    pixel_finish(out, dur,
        f"[1:v]format=gbrp,geq=r='{twinkle_expr(dur)}':g='{twinkle_expr(dur).replace('p(X,Y)', 'p(X,Y)')}':b='{twinkle_expr(dur)}'[st];"
        f"[0:v]format=gbrp[bg];[bg][st]blend=all_mode=lighten[sky];"
        f"[2:v]split[a][b];[a][b]hstack,crop={PW}:{PH}:x='mod(t*{sp},{PW})':y=0,format=gbrp[cl];"
        f"[sky][cl]blend=all_mode=addition[mix];[mix][0:v]blend=all_mode=normal:all_expr='if(lt(B,30)*gt(Y,140),B,A)'[scene]",
        ["-loop", "1", "-r", str(FPS), "-i", scene, "-loop", "1", "-r", str(FPS), "-i", st,
         "-loop", "1", "-r", str(FPS), "-i", clouds])


# ── 5. snowy peaks (pixel) ──────────────────────────────────────────────────
def snowy_peaks(out, dur):
    cv = Canvas(PW, PH)
    sky(cv, C["night"], (58, 74, 130), bands=8, until=PH)
    rnd = random.Random(5)
    def ridge(base, amp, col, cap=None, seed=0):
        r = random.Random(seed)
        peaks = [(r.uniform(0, PW), r.uniform(0.5, 1) * amp) for _ in range(5)]
        for x in range(PW):
            h = base - max(p[1] * max(0, 1 - abs(x - p[0]) / (p[1] * 1.3)) for p in peaks)
            cv.rect(x, h, x + 1, PH, col)
            if cap:
                top = max(p[1] * max(0, 1 - abs(x - p[0]) / (p[1] * 1.3)) for p in peaks)
                if top > amp * 0.55:
                    cv.rect(x, h, x + 1, h + (top - amp * 0.55) * 0.5, cap)
    ridge(200, 120, (52, 60, 104), cap=C["lavender"], seed=1)
    ridge(232, 90, (36, 40, 72), cap=(150, 160, 220), seed=2)
    # pine trees on the front hill
    for x in range(PW):
        cv.rect(x, 246 + 3 * math.sin(x / 23), x + 1, PH, (210, 220, 245))   # snowy ground
    for _ in range(26):
        tx, th = rnd.randrange(PW), rnd.randrange(16, 34)
        base = 248
        for i in range(th):
            w = int((i / th) * th * 0.32) + 1
            cv.rect(tx - w, base - th + i, tx + w + 1, base - th + i + 1, C["crust"] if i % 5 else (180, 190, 230))
    scene = cv.save(f"{TMP}/peaks.ppm")
    # two snow layers that tile vertically
    def flakes(seed, n, big):
        r = random.Random(seed); s = Canvas(PW, PH)
        for _ in range(n):
            x, y = r.randrange(PW), r.randrange(PH)
            s.set(x, y, C["text"])
            if big: s.set(x + 1, y, C["text"]); s.set(x, y + 1, (160, 170, 210)); s.set(x + 1, y + 1, (160, 170, 210))
        return s.save(f"{TMP}/flakes{seed}.ppm")
    f1, f2 = flakes(1, 260, False), flakes(2, 70, True)
    s1, s2 = PH / (dur / 2), PH / (dur / 4)   # far: 2 falls per loop, near: 4
    pixel_finish(out, dur,
        f"[1:v]split[a][b];[a][b]vstack,crop={PW}:{PH}:x=0:y='{PH}-mod(t*{s1},{PH})',format=gbrp[f1];"
        f"[2:v]split[c][d];[c][d]vstack,crop={PW}:{PH}:x=0:y='{PH}-mod(t*{s2},{PH})',format=gbrp[f2];"
        f"[0:v]format=gbrp[bg];[bg][f1]blend=all_mode=lighten[m];[m][f2]blend=all_mode=lighten[scene]",
        ["-loop", "1", "-r", str(FPS), "-i", scene, "-loop", "1", "-r", str(FPS), "-i", f1,
         "-loop", "1", "-r", str(FPS), "-i", f2])


# ── 6. firefly forest (pixel scene + soft glowing lights) ───────────────────
def firefly_forest(out, dur):
    cv = Canvas(PW, PH)
    sky(cv, C["night"], (78, 62, 140), bands=8, until=PH)
    cv.circle(90, 52, 13, (190, 196, 240)); cv.circle(95, 48, 13, mix(C["night"], (78, 62, 140), 0.2))  # crescent
    rnd = random.Random(21)
    for layer, col, (lo, hi), n in ((0, (58, 50, 104), (60, 110), 30), (1, (36, 32, 66), (90, 150), 24), (2, C["crust"], (120, 200), 16)):
        for _ in range(n):
            tx, th = rnd.randrange(-10, PW + 10), rnd.randrange(lo, hi)
            base = PH - 6 + layer * 2
            for i in range(th):
                w = int((i / th) * th * 0.22) + 1 + (2 if i % 9 > 6 else 0)
                cv.rect(tx - w, base - th + i, tx + w + 1, base - th + i + 1, col)
    cv.rect(0, PH - 8, PW, PH, C["crust"])
    scene = cv.save(f"{TMP}/forest.ppm")
    P = dur
    flies = []
    r = random.Random(3)
    for i in range(14):
        ax, ay = r.uniform(0.05, 0.95), r.uniform(0.35, 0.9)
        fx, fy = r.choice([1, 2]), r.choice([1, 2, 3])
        px, py, pb = r.uniform(0, 6.28), r.uniform(0, 6.28), r.uniform(0, 1)
        x = f"(W*({ax:.3f}+0.06*sin(2*PI*T/{P}*{fx}+{px:.2f})))"
        y = f"(H*({ay:.3f}+0.04*sin(2*PI*T/{P}*{fy}+{py:.2f})))"
        blink = f"pow(0.5+0.5*sin(2*PI*(T/{P}*{r.choice([3, 4, 5])}+{pb:.2f})),3)"
        flies.append(f"exp(-(pow(X-{x},2)+pow(Y-{y},2))/{r.uniform(40, 90):.0f})*{blink}")
    L = "+".join(flies)
    R, G, B = (f"min(255,({L})*{v})" for v in (249, 226, 175))
    ff("-loop", "1", "-r", str(FPS), "-i", scene,
       "-f", "lavfi", "-i", f"color=black:s=960x540:r={FPS}:d={dur},format=gbrp,geq=r='{R}':g='{G}':b='{B}'",
       "-t", str(dur), "-filter_complex",
       "[0:v]scale=1920:1080:flags=neighbor,format=gbrp[bg];"
       "[1:v]scale=1920:1080:flags=bicubic,split[f][g];[g]gblur=sigma=14[gl];[f][gl]blend=all_mode=screen,format=gbrp[ff];"
       "[bg][ff]blend=all_mode=screen,format=yuv420p[v]",
       "-map", "[v]", "-r", str(FPS), *encode_args(out))


WALLS = {  # name: (function, loop seconds)
    "violet-plasma": (plasma, 24),
    "neon-grid": (neon_grid, 8),
    "starfield-drift": (starfield, 40),
    "pixel-castle-night": (castle_night, 20),
    "pixel-snowy-peaks": (snowy_peaks, 12),
    "pixel-firefly-forest": (firefly_forest, 20),
}

if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    preview = "--preview" in sys.argv
    for name in args or WALLS:
        fn, dur = WALLS[name]
        if preview:
            out = os.path.join(os.environ.get("PREVIEW_DIR", TMP), f"{name}.mp4")
            fn(out, 2)
        else:
            out = os.path.join(OUT, f"{name}.mp4")
            fn(out, dur)
        print("made", out, flush=True)
