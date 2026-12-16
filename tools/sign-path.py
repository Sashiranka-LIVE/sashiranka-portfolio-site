"""Traces the pen strokes of the SD signature (public/brand/sd-sign.svg) and writes src/scene/signPath.js.

Needs: pip install cairosvg scikit-image scipy pillow. Run again only if the signature changes.
"""
import io
import cairosvg
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter1d
from skimage.graph import route_through_array
from skimage.morphology import skeletonize

W, H, STEP = 1437, 739, 18
png = cairosvg.svg2png(url='public/brand/sd-sign.svg', output_width=W, output_height=H)
ink = np.array(Image.open(io.BytesIO(png)))[:, :, 3] > 110
half = distance_transform_edt(ink)
cost = np.where(skeletonize(ink), 1.0, np.where(ink, 60.0, 1e6))
# points the pen passes, in writing order: the S with its tail, the D's stem, the D's bowl and flourish
STROKES = [
    [(798, 140), (876, 82), (842, 30), (662, 160), (864, 300), (860, 345), (655, 430), (590, 375), (850, 316), (1010, 328), (1081, 346), (1250, 390), (1408, 506)],
    [(985, 112), (938, 318), (926, 405)],
    [(889, 127), (878, 90), (980, 55), (1150, 205), (1098, 345), (1081, 346), (900, 490), (500, 655), (170, 710), (30, 660), (250, 520), (480, 495), (686, 531)],
]
sk = np.argwhere(cost == 1.0)
snap = lambda p: tuple(sk[((sk - (p[1], p[0])) ** 2).sum(1).argmin()])
out = []
for stroke in STROKES:
    line = []
    for a, b in zip(stroke, stroke[1:]):
        path, _ = route_through_array(cost, snap(a), snap(b), fully_connected=True, geometric=True)
        line += path[(1 if line else 0):]
    line = np.array(line, float)
    r = half[line[:, 0].astype(int), line[:, 1].astype(int)]
    y, x, r = (gaussian_filter1d(v, s, mode='nearest') for v, s in ((line[:, 0], 7), (line[:, 1], 7), (r, 12)))
    pick = np.linspace(0, len(x) - 1, max(4, round(len(x) / STEP))).round().astype(int)
    out.append([v for i in pick for v in (round(x[i]), round(y[i]), round(r[i] * 10))])
with open('src/scene/signPath.js', 'w') as f:
    f.write('// Made by tools/sign-path.py: the pen strokes of the SD signature, in writing order.\n'
            '// Each stroke is x, y (the SVG\'s own units) and half the pen width in tenths, over and over.\n'
            f'export default {str(out).replace(" ", "")};\n')
print([len(s) // 3 for s in out])
