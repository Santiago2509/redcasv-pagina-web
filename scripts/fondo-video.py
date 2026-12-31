"""Cambia el fondo liso (blanco o negro) de un video de producto al color contrario.
Uso: python3 fondo.py entrada.mp4 salida(sin ext) a-negro|a-blanco [--muestra]
El fondo se detecta por inundación desde los bordes (así no se tocan zonas blancas/negras
del propio celular) y los bordes suaves se 'desmezclan' para no dejar halos."""
import sys, subprocess, numpy as np, cv2
from scipy import ndimage

ent, sal, modo = sys.argv[1:4]
muestra = "--muestra" in sys.argv
cap = cv2.VideoCapture(ent)
fps = cap.get(cv2.CAP_PROP_FPS); w = int(cap.get(3)); h = int(cap.get(4))
esc = min(1.0, 1440 / w); W, H = int(w * esc) // 2 * 2, int(h * esc) // 2 * 2
a_negro = modo == "a-negro"
CONEX, SUAVE, BANDA = (246, 205, 5) if a_negro else (10, 46, 5)
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * BANDA + 1, 2 * BANDA + 1))

def procesar(f):
    f = cv2.resize(f, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
    v = f.min(axis=2) if a_negro else f.max(axis=2)        # qué tan "fondo" es
    cand = v >= CONEX if a_negro else v <= CONEX
    lab, n = ndimage.label(cand)
    borde = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    fondo = np.isin(lab, borde[borde > 0])
    banda = cv2.dilate(fondo.astype(np.uint8), k).astype(bool) & ~fondo
    alfa = np.ones_like(v)
    alfa[fondo] = 0
    if a_negro:
        av = np.clip((255 - v) / (255 - SUAVE), 0, 1)
    else:
        av = np.clip(v / SUAVE, 0, 1)
    alfa[banda] = av[banda]
    a3 = alfa[..., None]
    viejo = 255.0 if a_negro else 0.0
    nuevo = 0.0 if a_negro else 255.0
    fg = np.where(a3 > 0.02, (f - (1 - a3) * viejo) / np.maximum(a3, 0.02), 0)
    out = a3 * np.clip(fg, 0, 255) + (1 - a3) * nuevo
    return out.astype(np.uint8)

if muestra:
    n = int(cap.get(cv2.CAP_PROP_FRAME_COUNT)); fr = []
    for i in range(n):
        ok, f = cap.read()
        if not ok: break
        if i in (0, n // 2, n - 2): fr.append(procesar(f))
    cv2.imwrite(sal + ".jpg", np.hstack([cv2.resize(x, (480, int(480 * H / W))) for x in fr]))
    sys.exit()

ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(fps), "-i", "-",
                       "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart", sal + ".mp4"],
                      stdin=subprocess.PIPE)
ultimo = None
while True:
    ok, f = cap.read()
    if not ok: break
    ultimo = procesar(f); ff.stdin.write(ultimo.tobytes())
ff.stdin.close(); ff.wait()
cv2.imwrite(sal + ".webp", ultimo, [cv2.IMWRITE_WEBP_QUALITY, 82])
