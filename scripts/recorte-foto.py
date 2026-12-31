"""Uso: python3 scripts/recorte-foto.py entrada.png salida.png
Saca el producto de una imagen de la tienda de Apple que viene sobre un recuadro gris (#f5f5f7):
toma el recuadro más grande, vuelve transparente su fondo gris (desde los bordes) y recorta."""
import sys, numpy as np
from PIL import Image
from scipy import ndimage
ent, sal = sys.argv[1:3]
im = np.asarray(Image.open(ent).convert("RGBA")).astype(np.float32)
rgb, a = im[..., :3], im[..., 3]
gris = np.array([245, 245, 247], np.float32)
dif = np.abs(rgb - gris).max(axis=2)
fondo_c = (a > 0) & (dif <= 3)
lab, n = ndimage.label(fondo_c)
tam = ndimage.sum(fondo_c, lab, range(1, n + 1))
k = int(np.argmax(tam)) + 1
ys, xs = np.where(lab == k)
y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
rgb, a, dif = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1], dif[y0:y1, x0:x1]
# fondo = todo lo parecido al gris conectado al borde del recuadro (incluye sombras suaves)
cand = dif <= 14
lab2, _ = ndimage.label(cand)
borde = np.unique(np.concatenate([lab2[0], lab2[-1], lab2[:, 0], lab2[:, -1]]))
fondo = np.isin(lab2, borde[borde > 0])
alfa = np.where(fondo, np.clip((dif - 3) / 11, 0, 1), 1.0)
alfa = np.where(fondo & (dif <= 3), 0, alfa)
a3 = alfa[..., None]
fg = np.where(a3 > 0.02, (rgb - (1 - a3) * gris) / np.maximum(a3, 0.02), 0)
out = np.dstack([np.clip(fg, 0, 255), alfa * 255]).astype(np.uint8)
# quita restos sueltos (esquinas redondeadas del recuadro)
lab3, n3 = ndimage.label(alfa > 0.03)
if n3 > 1:
    t3 = ndimage.sum(np.ones_like(alfa), lab3, range(1, n3 + 1))
    quedan = [i + 1 for i, t in enumerate(t3) if t >= 0.01 * t3.max()]
    out[..., 3] = np.where(np.isin(lab3, quedan), out[..., 3], 0)
img = Image.fromarray(out, "RGBA")
img = img.crop(img.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
img.save(sal)
print(sal, img.size)
