"""Contact sheet of every Stage1 sprite on the sea background, at logical 1:1 size.

Run:  blender --background --python tools/blender/contact_sheet.py
      blender --background --python tools/blender/contact_sheet.py -- player boss
Reads assets/stage1/manifest.json and writes assets/stage1/contact_sheet.png.
Uses only bpy + numpy (no PIL / external dependencies).
"""
import bpy, os, json, sys, math
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "assets", "stage1")
MANIFEST_PATH = os.path.join(OUT, "manifest.json")
SHEET_PATH = os.path.join(OUT, "contact_sheet.png")


def srgb_to_lin(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def hex_lin(h):
    h = h.lstrip("#")
    return tuple(srgb_to_lin(int(h[i:i + 2], 16) / 255.0) for i in (0, 2, 4))


BG = hex_lin("#102532")      # sea navy
CELL = hex_lin("#163240")
GRID = hex_lin("#28495A")
LABEL = hex_lin("#E7F0ED")
MUTED = hex_lin("#7E97A6")

FONT = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
    "_": ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    ".": ["00000", "00000", "00000", "00000", "00000", "00110", "00110"],
    " ": ["00000"] * 7,
}


def draw_text(canvas, x, y, text, color, scale=2):
    """Draw text with top-left origin; skip glyphs outside canvas."""
    H, W = canvas.shape[:2]
    cx = int(x)
    for ch in text.upper():
        rows = FONT.get(ch, FONT[" "])
        for ry, row in enumerate(rows):
            for rx, bit in enumerate(row):
                if bit != "1":
                    continue
                px0 = cx + rx * scale
                py0 = int(y) + ry * scale
                if 0 <= px0 < W - scale and 0 <= py0 < H - scale:
                    canvas[py0:py0 + scale, px0:px0 + scale, :3] = color
        cx += 6 * scale


def load_sprite(path):
    img = bpy.data.images.load(path, check_existing=False)
    try:
        w, h = img.size
        buf = np.empty(w * h * 4, dtype=np.float32)
        img.pixels.foreach_get(buf)
    finally:
        bpy.data.images.remove(img)
    arr = buf.reshape(h, w, 4)[::-1].copy()  # top-down RGBA, linear scene floats
    return arr


def downsample(arr, out_w, out_h):
    sh, sw = arr.shape[:2]
    if sh == out_h and sw == out_w:
        return arr
    fy = sh // out_h
    fx = sw // out_w
    if sh % out_h == 0 and sw % out_w == 0 and fy >= 1 and fx >= 1:
        return arr.reshape(out_h, fy, out_w, fx, 4).mean(axis=(1, 3))
    # non-integer fallback: nearest neighbour
    ys = (np.arange(out_h) + 0.5) * sh / out_h
    xs = (np.arange(out_w) + 0.5) * sw / out_w
    return arr[np.clip(ys.astype(int), 0, sh - 1)][:, np.clip(xs.astype(int), 0, sw - 1)]


def composite(dst, src, x, y):
    """Alpha-composite linear RGBA src over RGB dst at top-left (x, y)."""
    H, W = dst.shape[:2]
    sh, sw = src.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(W, x + sw), min(H, y + sh)
    if x1 <= x0 or y1 <= y0:
        return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]
    a = s[:, :, 3:4]
    d = dst[y0:y1, x0:x1, :3]
    dst[y0:y1, x0:x1, :3] = s[:, :, :3] * a + d * (1 - a)


def write_image(name, canvas, path):
    out = bpy.data.images.new(name, width=canvas.shape[1], height=canvas.shape[0], alpha=False)
    out.colorspace_settings.name = "sRGB"
    out.pixels.foreach_set(canvas[::-1].ravel())
    out.filepath_raw = path
    out.file_format = "PNG"
    out.save()
    print("SHEET", path, canvas.shape[1], "x", canvas.shape[0])


def make_zoom(manifest):
    names = [n for n in ("player", "boss", "midboss", "interceptor") if n in manifest]
    if not names:
        return
    cols, cell_w, cell_h = 2, 640, 640
    rows = math.ceil(len(names) / cols)
    W, H = cols * cell_w + 48, rows * cell_h + 48 + 36
    canvas = np.empty((H, W, 4), dtype=np.float32); canvas[:, :, :3] = BG; canvas[:, :, 3] = 1.0
    draw_text(canvas, 24, 14, "TIDEBREAK STAGE1 ZOOM 3X", LABEL, 2)
    for idx, name in enumerate(names):
        e = manifest[name]; r, c = divmod(idx, cols)
        cx, cy = 24 + c * cell_w, 24 + 36 + r * cell_h
        src = load_sprite(os.path.join(OUT, e["file"]))
        # 3x logical: render at 3*display then downsample to 3*display (keeps native detail)
        small = downsample(src, int(e["display_w"]) * 3, int(e["display_h"]) * 3)
        sh, sw = small.shape[:2]
        scale = min(1.0, (cell_w - 16) / sw, (cell_h - 16) / sh)
        if scale < 1.0:
            small = downsample(small, max(1, int(sw * scale)), max(1, int(sh * scale)))
        composite(canvas, small, cx + (cell_w - small.shape[1]) // 2, cy + (cell_h - small.shape[0]) // 2)
        draw_text(canvas, cx + 12, cy + cell_h - 30, name + " 3X", LABEL, 2)
    write_image("contact_sheet_zoom", canvas, os.path.join(OUT, "contact_sheet_zoom.png"))


def make_gray(manifest):
    names = [n for n in manifest if not manifest[n].get("tile")]
    cols, cell_w, cell_h = 5, 320, 384
    rows = math.ceil(len(names) / cols)
    W, H = cols * cell_w + 48, rows * cell_h + 48 + 36
    canvas = np.empty((H, W, 4), dtype=np.float32); canvas[:, :, :3] = BG; canvas[:, :, 3] = 1.0
    draw_text(canvas, 24, 14, "TIDEBREAK STAGE1 GRAY (VALUE CHECK)", LABEL, 2)
    for idx, name in enumerate(names):
        e = manifest[name]; r, c = divmod(idx, cols)
        cx, cy = 24 + c * cell_w, 24 + 36 + r * cell_h
        src = load_sprite(os.path.join(OUT, e["file"]))
        gray = src.copy()
        lum = 0.2126 * src[:, :, 0] + 0.7152 * src[:, :, 1] + 0.0722 * src[:, :, 2]
        gray[:, :, :3] = lum[:, :, None]
        small = downsample(gray, int(e["display_w"]), int(e["display_h"]))
        sh, sw = small.shape[:2]
        scale = min(1.0, (cell_w - 28) / sw, (cell_h - 64) / sh)
        if scale < 1.0:
            small = downsample(small, max(1, int(sw * scale)), max(1, int(sh * scale)))
        composite(canvas, small, cx + (cell_w - small.shape[1]) // 2, cy + (cell_h - small.shape[0]) // 2)
        draw_text(canvas, cx + 14, cy + cell_h - 30, name, LABEL, 2)
    write_image("contact_sheet_gray", canvas, os.path.join(OUT, "contact_sheet_gray.png"))


def make_tiles(manifest):
    order = [n for n in ("sea", "quayL", "quayR", "quayMid", "bridge", "pipe", "pier", "shutter") if n in manifest]
    if not order:
        return
    W, H = 480, 480 * len(order) + 36
    canvas = np.empty((H, W, 4), dtype=np.float32); canvas[:, :, :3] = BG; canvas[:, :, 3] = 1.0
    draw_text(canvas, 12, 14, "TILES 1X3 STACK (SEAM CHECK)", LABEL, 2)
    for i, name in enumerate(order):
        e = manifest[name]
        src = load_sprite(os.path.join(OUT, e["file"]))
        small = downsample(src, 480, 480)
        composite(canvas, small, 0, 36 + i * 480)
        draw_text(canvas, 12, 36 + i * 480 + 8, name, LABEL, 2)
    write_image("tiles_preview", canvas, os.path.join(OUT, "tiles_preview.png"))


def main():
    targets = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    with open(MANIFEST_PATH, "r", encoding="utf-8") as fh:
        manifest = json.load(fh)
    names = [n for n in manifest if not targets or n in targets]
    if not names:
        print("NO_SPRITES", targets)
        return

    cols = 5
    cell_w, cell_h = 320, 384
    label_h = 40
    rows = math.ceil(len(names) / cols)
    pad = 24
    W = cols * cell_w + pad * 2
    H = rows * cell_h + pad * 2 + 36
    canvas = np.empty((H, W, 4), dtype=np.float32)
    canvas[:, :, :3] = BG
    canvas[:, :, 3] = 1.0

    # header
    draw_text(canvas, pad, 14, "TIDEBREAK STAGE1 SPRITES", LABEL, 2)
    draw_text(canvas, W - 430, 18, f"{len(names)} ENTRIES / LOGICAL 1:1", MUTED, 1)

    for idx, name in enumerate(names):
        e = manifest[name]
        r, c = divmod(idx, cols)
        cx = pad + c * cell_w
        cy = pad + 36 + r * cell_h
        # cell panel + border
        canvas[cy:cy + cell_h - 6, cx + 2:cx + cell_w - 8, :3] = CELL
        canvas[cy:cy + 2, cx + 2:cx + cell_w - 8, :3] = GRID
        canvas[cy + cell_h - 8:cy + cell_h - 6, cx + 2:cx + cell_w - 8, :3] = GRID
        canvas[cy:cy + cell_h - 6, cx + 2:cx + 4, :3] = GRID
        canvas[cy:cy + cell_h - 6, cx + cell_w - 10:cx + cell_w - 8, :3] = GRID

        dw = int(round(e["display_w"]))
        dh = int(round(e["display_h"]))
        path = os.path.join(OUT, e["file"])
        if not os.path.exists(path):
            print("MISSING", name, path)
            continue
        src = load_sprite(path)
        small = downsample(src, dw, dh)
        avail_w = cell_w - 28
        avail_h = cell_h - label_h - 24
        # keep logical 1:1 where it fits; shrink only if larger than the cell
        scale = min(1.0, avail_w / dw, avail_h / dh)
        if scale < 1.0:
            small = downsample(small, max(1, int(dw * scale)), max(1, int(dh * scale)))
        sh, sw = small.shape[:2]
        px = cx + (cell_w - 10 - sw) // 2
        py = cy + 8 + (avail_h - sh) // 2
        # composite the sprite, then a faint centre cross for anchor inspection
        composite(canvas, small, px, py)
        cross_color = np.array(GRID) * 0.7
        mx = px + sw // 2
        my = py + sh // 2
        canvas[my:my + 1, px:px + sw, :3] = canvas[my:my + 1, px:px + sw, :3] * 0.85 + cross_color * 0.15
        canvas[py:py + sh, mx:mx + 1, :3] = canvas[py:py + sh, mx:mx + 1, :3] * 0.85 + cross_color * 0.15

        # labels: name + display size + opaque size
        label = name
        draw_text(canvas, cx + 14, cy + cell_h - label_h - 6, label, LABEL, 2)
        ow = e.get("opaque_w", e["display_w"])
        oh = e.get("opaque_h", e["display_h"])
        info = f"{e['display_w']}PX SCALE{e['render_scale']} OPAQUE {ow:g}X{oh:g}"
        draw_text(canvas, cx + 14, cy + cell_h - label_h + 14, info, MUTED, 1)

    out = bpy.data.images.new("contact_sheet", width=W, height=H, alpha=False)
    out.colorspace_settings.name = "sRGB"
    out.pixels.foreach_set(canvas[::-1].ravel())
    out.filepath_raw = SHEET_PATH
    out.file_format = "PNG"
    out.save()
    print("SHEET", SHEET_PATH, W, "x", H, "entries", len(names))
    make_zoom(manifest)
    make_gray(manifest)
    make_tiles(manifest)


if __name__ == "__main__":
    main()
