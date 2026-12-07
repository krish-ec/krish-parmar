#!/usr/bin/env python3
"""
Builds js/moon-textures.js (equirectangular colour + elevation maps of the Moon, embedded as data: URIs so the
site works from file:// like the Earth does).

Two modes
---------
  python3 tools/make_moon_textures.py generate
      Bakes a lunar map from real selenographic positions (maria, basins, named craters, ray systems).
      Used as the built-in fallback when no NASA mosaic is available.

  python3 tools/make_moon_textures.py pack --color LROC_color.jpg --height LDEM.jpg
      Packs NASA's real maps into the same file. Recommended sources (public domain):
        colour : NASA SVS "CGI Moon Kit" -> lroc_color_poles_4k.tif   (https://svs.gsfc.nasa.gov/4720/)
        height : NASA SVS "CGI Moon Kit" -> ldem_16_uint.tif / ldem_4.tif (LOLA elevation, 16-bit; convert to 8-bit)
      Both must be equirectangular, longitude 0 at the centre of the image (the near side), north up.
      Convert first if needed, e.g.  magick lroc_color_poles_4k.tif -resize 4096x2048 color.jpg
"""
import argparse, base64, io, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

W, H = 4096, 2048
RM = 1737.4  # lunar radius, km
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', 'js', 'moon-textures.js')


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(rng, sigma, shape=(H, W)):
    n = rng.standard_normal(shape).astype(np.float32)
    n = gaussian_filter(n, sigma, mode=('nearest', 'wrap'))
    return n / (n.std() + 1e-9)


# ----------------------------------------------------------------------------------------------------------------
# Real selenographic data: (lat, lon_east, angular radius in degrees, tint) -- tint: +1 cool/blue, -1 warm/rust
MARIA = [
    # Imbrium (rough circle ~ 1,100 km)            Serenitatis            Tranquillitatis (irregular)
    (32.8, -15.6, 18.0, -.6), (28.0, 17.5, 11.0, .1), (8.5, 31.4, 10.5, 1), (4.0, 24.0, 6.0, 1), (12.0, 38.0, 6.5, 1),
    (17.0, 59.0, 8.0, .8),                                                  # Crisium
    (-7.8, 51.3, 8.5, .2), (-4.0, 47.0, 6.0, .2), (-12.0, 54.0, 5.0, .2),   # Fecunditatis
    (-15.2, 34.8, 5.2, .4),                                                # Nectaris
    (-21.3, -16.6, 10.0, -.2), (-18.0, -21.0, 5.0, -.2),                   # Nubium
    (-24.4, -38.6, 6.6, -.4),                                              # Humorum
    (13.3, 3.6, 5.0, -.3), (12.0, -8.0, 4.4, -.5), (1.8, 1.0, 2.6, 0),      # Vaporum, Aestuum, Medii
    (38.0, 29.0, 4.2, 0), (7.5, -31.0, 4.8, -.4), (-10.0, -23.0, 3.2, -.2),  # Somniorum, Insularum, Cognitum
    # Oceanus Procellarum -- a vast irregular plain on the western limb
    (18.0, -55.0, 15.5, -.7), (29.0, -48.0, 10.0, -.7), (3.0, -57.0, 10.0, -.7), (-9.0, -57.0, 7.0, -.6), (36.0, -40.0, 7.0, -.6), (22.0, -30.0, 6.0, -.6),
    (23.0, -38.0, 6.0, -.5),
    # Frigoris -- a long thin strip along the north
    (57.0, -35.0, 4.5, 0), (58.0, -18.0, 4.5, 0), (58.0, -2.0, 4.5, 0), (57.0, 13.0, 4.5, 0), (55.0, 26.0, 3.5, 0),
    (1.1, 65.1, 2.6, 1), (1.3, 87.0, 3.4, 0), (13.0, 86.0, 3.0, 0), (6.8, 68.0, 2.4, 0), (22.6, 67.7, 2.4, 1),  # eastern limb seas
    (-19.4, -92.8, 5.0, -.3),                                              # Orientale
    (-38.0, 93.0, 5.5, .2), (27.0, 147.0, 3.2, 0), (-33.0, 163.0, 2.8, 0), (57.0, 84.0, 3.0, 0),  # far-side / limb seas
]
# basin rims: (lat, lon, mare-radius deg, [ring radius multiples], rim height km)
BASINS = [
    (32.8, -15.6, 18.0, [1.18], 2.2), (28.0, 17.5, 11.0, [1.2], 1.5), (17.0, 59.0, 8.0, [1.25], 2.0),
    (-15.2, 34.8, 5.2, [1.6, 2.4], 1.8), (-24.4, -38.6, 6.6, [1.4], 1.0),
    (-19.4, -92.8, 5.0, [1.9, 2.9, 4.0], 2.8), (-21.3, -16.6, 10.0, [1.1], .6),
]
# Named craters: (lat, lon, diameter km, brightness 0..1, floor darkness 0..1, rays 0..1)
CRATERS = [
    (-43.3, -11.4, 85, 1.0, 0, 1.0),   # Tycho
    (9.6, -20.1, 93, .85, 0, .8),      # Copernicus
    (8.1, -38.0, 31, .8, 0, .5),       # Kepler
    (23.7, -47.4, 40, 1.0, 0, .35),    # Aristarchus
    (51.6, -9.3, 101, .1, .55, 0),     # Plato (dark floor)
    (-5.2, -68.3, 172, .1, .55, 0),    # Grimaldi
    (-58.8, -14.4, 225, .1, 0, 0), (-9.3, -1.9, 153, .1, .1, 0), (-13.4, -3.2, 119, .1, .1, 0), (-18.2, -1.9, 97, .1, 0, 0),
    (-8.9, 60.9, 132, .15, 0, 0), (-25.1, 60.4, 177, .1, .15, 0), (-11.4, 26.4, 100, .25, 0, 0), (-13.2, 24.1, 98, .15, 0, 0),
    (-18.1, 23.4, 100, .1, 0, 0), (50.2, 17.4, 87, .15, 0, 0), (44.3, 16.3, 67, .1, 0, 0), (29.7, -4.0, 83, .15, .35, 0),
    (14.5, -11.3, 58, .3, 0, .2), (31.8, 29.9, 95, .1, .3, 0), (46.7, 44.4, 87, .1, 0, 0), (46.7, 39.1, 68, .1, .3, 0),
    (-32.5, 54.2, 75, .1, 0, 0), (-35.6, 60.6, 125, .1, 0, 0), (-44.3, -54.6, 227, .1, .15, 0), (-66.5, -69.1, 303, .1, 0, 0),
    (-5.5, 5.2, 150, .1, 0, 0), (-11.2, 4.1, 136, .1, 0, 0), (-50.5, -6.3, 194, .1, 0, 0), (-49.6, -21.8, 145, .1, 0, 0),
    (-17.5, -39.9, 110, .15, .25, 0), (-20.7, -22.2, 61, .35, 0, 0), (16.1, 46.9, 28, 1.0, 0, .7),   # Proclus
    (16.3, 16.0, 27, .9, 0, .25), (73.4, -10.1, 51, .6, 0, .2), (33.9, 1.2, 55, .5, 0, .2), (30.7, 1.5, 39, .4, 0, 0),
    (26.7, -13.1, 34, .5, 0, .15), (35.9, 102.8, 22, 1.0, 0, .8), (-20.4, 129.1, 180, .1, .5, 0),   # Giordano Bruno, Tsiolkovskiy
    (-10.4, -105.0, 60, .2, 0, 0), (2.0, 15.0, 6, .3, 0, 0), (21.0, 3.0, 12, .5, 0, 0),
]


def build():
    rng = np.random.default_rng(1969)
    lat = (90 - (np.arange(H) + .5) / H * 180).astype(np.float32)          # row -> latitude (deg)
    lon = (((np.arange(W) + .5) / W) - .5) * 360                            # col -> longitude (deg), 0 at centre
    lon = lon.astype(np.float32)
    sl, cl = np.sin(np.radians(lat))[:, None], np.cos(np.radians(lat))[:, None]
    LON = np.radians(lon)[None, :]

    def ang(la0, lo0):  # great-circle angular distance (deg) from a point to every pixel
        la0, lo0 = np.radians(la0), np.radians(lo0)
        c = sl * np.sin(la0) + cl * np.cos(la0) * np.cos(LON - lo0)
        return np.degrees(np.arccos(np.clip(c, -1, 1)))

    edge = noise(rng, 14) * .35 + noise(rng, 40) * .65
    big = noise(rng, 90)
    mid = noise(rng, 26)
    fine = noise(rng, 1.3)
    grain = noise(rng, .7)

    # ---- maria mask and warm/cool tint -----------------------------------------------------------------------
    mask = np.zeros((H, W), np.float32)
    tint = np.zeros((H, W), np.float32)
    for la, lo, r, t in MARIA:
        d = ang(la, lo) / r
        m = smooth(1.0 + .2 * edge, .66 + .2 * edge, d)
        tint = np.where(m > mask, t, tint)
        mask = np.maximum(mask, m)
    mask = np.clip(mask, 0, 1)
    mask_s = gaussian_filter(mask, 1.2, mode=('nearest', 'wrap'))

    # ---- base albedo -----------------------------------------------------------------------------------------
    high = .55 + .05 * big + .035 * mid + .02 * fine
    # south pole-Aitken basin on the far side: a broad, subtly darker region
    spa = smooth(26, 8, ang(-53, -169))
    high -= .06 * spa
    mare = .29 + .035 * mid + .012 * fine + .03 * big
    alb = high * (1 - mask_s) + mare * mask_s
    alb += .012 * grain

    # ---- elevation (km) --------------------------------------------------------------------------------------
    elev = 1.0 * big + .45 * mid + .10 * fine
    elev -= 2.6 * mask_s - 0.5 * spa * 0
    elev -= 2.2 * spa
    for la, lo, r, rings, hgt in BASINS:
        d = ang(la, lo) / r
        for k in rings:
            elev += hgt * np.exp(-((d - k) / (.13 * k + .05)) ** 2)
    # lunar wrinkle ridges: thin raised veins inside the maria
    ridge = np.abs(noise(rng, 5)) < .07
    elev += .25 * gaussian_filter(ridge.astype(np.float32), 1.0) * mask_s

    # ---- craters ---------------------------------------------------------------------------------------------
    lat_r = np.radians(lat)
    deg_row, deg_col = 180 / H, 360 / W

    def stamp(la0, lo0, D, bright, dark, with_ejecta=True):
        rho = np.degrees(D / 2 / RM)                  # crater radius in degrees of arc
        reach = rho * (4.5 if with_ejecta else 1.6)
        r0 = int(max(0, np.floor((90 - (la0 + reach)) / deg_row)))
        r1 = int(min(H - 1, np.ceil((90 - (la0 - reach)) / deg_row)))
        if r1 <= r0:
            return
        if abs(la0) + reach > 80:
            cols = np.arange(W)
        else:
            half = int(np.ceil(reach / max(np.cos(np.radians(la0)), .05) / deg_col))
            c0 = int(round(((lo0 / 360) + .5) * W)) - half
            cols = (np.arange(c0, c0 + 2 * half + 1)) % W
        rows = np.arange(r0, r1 + 1)
        c = (np.sin(lat_r[rows])[:, None] * np.sin(np.radians(la0)) +
             np.cos(lat_r[rows])[:, None] * np.cos(np.radians(la0)) * np.cos(LON[:, cols] - np.radians(lo0)))
        x = np.degrees(np.arccos(np.clip(c, -1, 1))) / rho
        complex_ = D > 20
        depth = (1.044 * D ** .301) if complex_ else .196 * D
        depth = min(depth, 5.5) * .75
        rim = .035 * D ** .95 * .6
        floor = np.clip((1 - x * x) / (.4 if complex_ else 1.0), 0, 1)
        cav = -depth * floor
        h = np.where(x < 1, cav + rim * np.exp(-((x - 1) / .16) ** 2), rim * np.maximum(x, 1) ** -3.0)
        if D > 45:
            h = h + .22 * depth * np.exp(-(x / .11) ** 2)            # central peak
        if D > 140:
            h = h + .12 * depth * np.exp(-((x - .5) / .07) ** 2)     # peak ring on the biggest craters
        elev[np.ix_(rows, cols)] += h.astype(np.float32)
        a = np.zeros_like(x)
        if bright > 0:
            a += bright * .26 * np.where(x < 1, .6, 1) * np.exp(-np.maximum(x - 1, 0) * 1.9) * (x < 6)
        if dark > 0:
            a -= dark * .3 * smooth(1.0, .55, x)
        alb[np.ix_(rows, cols)] += a.astype(np.float32)

    # fresh named craters (stamped last so they sit on top)
    # random population: power-law size distribution, fewer on the young maria
    N = 11000
    Dmin, Dmax = 8.0, 190.0
    u = rng.random(N)
    Ds = Dmin / np.sqrt(1 - u * (1 - (Dmin / Dmax) ** 2))   # N(>D) ~ D^-2
    lats = np.degrees(np.arcsin(rng.uniform(-1, 1, N)))
    lons = rng.uniform(-180, 180, N)
    # concentrate a bit more on the highlands: reject using the mare mask
    for la0, lo0, D in zip(lats, lons, Ds):
        mi = int((90 - la0) / 180 * H) % H
        mj = int((lo0 / 360 + .5) * W) % W
        if rng.random() < mask[mi, mj] * (.88 if D < 60 else .6):
            continue
        age = rng.random() ** 3
        stamp(la0, lo0, D, bright=age * (.45 if D < 40 else .25), dark=0, with_ejecta=D < 80)
    # (a tail of larger, ancient, degraded basins in the highlands)
    for _ in range(26):
        la0 = np.degrees(np.arcsin(rng.uniform(-.95, .95)))
        lo0 = rng.uniform(-180, 180)
        stamp(la0, lo0, rng.uniform(110, 250), 0, 0, with_ejecta=False)
    for la0, lo0, D, b, dk, ray in CRATERS:
        stamp(la0, lo0, D, b, dk)

    # ---- rays ------------------------------------------------------------------------------------------------
    for la0, lo0, D, b, dk, ray in CRATERS:
        if ray <= 0:
            continue
        la1, lo1 = np.radians(la0), np.radians(lo0)
        dl = LON - lo1
        y = np.sin(dl) * cl
        xx = np.cos(la1) * sl - np.sin(la1) * cl * np.cos(dl)
        brg = np.arctan2(y, xx)                          # bearing from the crater to each pixel
        d = ang(la0, lo0)
        rho = np.degrees(D / 2 / RM)
        n_rays = 44
        r_ = np.random.default_rng(int(abs(la0 * 100 + lo0)))
        pat = np.zeros_like(brg)
        for _ in range(n_rays):
            a0 = r_.uniform(-np.pi, np.pi)
            w = r_.uniform(.025, .09)
            L = r_.uniform(.35, 1.0)
            dd = np.angle(np.exp(1j * (brg - a0)))
            pat += L * np.exp(-(dd / w) ** 2) * np.exp(-np.maximum(d - rho * 1.2, 0) / (ray * 14 * L + 4))
        pat = np.clip(pat * .55, 0, 1.0) * (d > rho * 1.1)
        # rays are brighter on dark ground and fade with distance
        alb += pat * (.13 * ray) * smooth(60 * ray + 10, 0, d)

    # ---- colour ----------------------------------------------------------------------------------------------
    alb = np.clip(alb, .08, .95)
    t = tint * mask_s
    r = alb * (1 + .035 * (-t) + .018 * (1 - mask_s))
    g = alb * (1 + .002 * (-t))
    b_ = alb * (1 + .04 * t - .012 * (1 - mask_s))
    rgb = np.stack([r, g, b_], -1)
    rgb = np.clip(rgb, 0, 1) ** (1 / 1.0)
    color = Image.fromarray((rgb * 255 + .5).astype(np.uint8), 'RGB')

    # elevation -> 8-bit with the range kept tight so shading doesn't band (+/-3.4 km)
    e = np.clip((elev + 3.4) / 6.8, 0, 1)
    e = e + rng.uniform(-.0015, .0015, e.shape)         # dither
    height = Image.fromarray((np.clip(e, 0, 1) * 255 + .5).astype(np.uint8), 'L')
    return color, height


def b64(img, q):
    buf = io.BytesIO()
    kw = {'subsampling': 0} if img.mode == 'RGB' else {}
    img.save(buf, 'JPEG', quality=q, optimize=True, progressive=True, **kw)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode(), len(buf.getvalue())


def write(color, height, source, flag='baked'):
    color = color.convert('RGB').resize((W, H), Image.LANCZOS)
    height = height.convert('L').resize((W, H), Image.LANCZOS)
    c, nc = b64(color, 84)
    h, nh = b64(height, 90)
    with open(OUT, 'w') as f:
        f.write('/* Moon maps, embedded so the Moon works from file:// too.\n   %s\n   Equirectangular, longitude 0 at the centre (near side), north up. */\n' % source)
        f.write('window.MOON_SRC=%r; /* \'nasa\' adds the NASA credit line to the page */\n' % flag)
        f.write('window.MOON_TX={color:%r,height:%r};\n' % (c, h))
    print('wrote', os.path.normpath(OUT), '- colour %.0f KB, height %.0f KB' % (nc / 1024, nh / 1024))
    return color, height


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    sub.add_parser('generate')
    p = sub.add_parser('pack')
    p.add_argument('--color', required=True)
    p.add_argument('--height', required=True)
    p.add_argument('--preview', default=None, help='optional path to save a downsized colour preview PNG')
    a = ap.parse_args()
    if a.cmd == 'generate':
        col, hgt = build()
        write(col, hgt, 'Baked from real selenographic positions of the maria, basins, named craters and ray systems '
                        '(placeholder until NASA LROC/LOLA mosaics are packed with `pack`).')
        col.resize((2048, 1024)).save(os.path.join(HERE, 'preview_color.png'))
        hgt.resize((2048, 1024)).save(os.path.join(HERE, 'preview_height.png'))
    else:
        write(Image.open(a.color), Image.open(a.height),
              'NASA/GSFC/Arizona State University LROC colour mosaic + NASA LOLA elevation (via NASA SVS CGI Moon Kit).', 'nasa')
