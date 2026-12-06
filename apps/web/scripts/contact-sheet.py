"""Build a labelled contact sheet from route-audit screenshots.

Usage: python -I scripts/contact-sheet.py <shots_dir> <viewport: desktop|mobile> <out.jpg> "<label>"
Each tile is one route's first viewport, captioned with the route and the label (commit, date).
"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

shots, viewport, out, label = Path(sys.argv[1]), sys.argv[2], Path(sys.argv[3]), sys.argv[4]
files = sorted(shots.glob(f"*__{viewport}.jpg"))
if not files:
    raise SystemExit(f"no {viewport} shots in {shots}")
tile_w = 480 if viewport == "desktop" else 220
cols = 5 if viewport == "desktop" else 8
tiles = []
for f in files:
    im = Image.open(f).convert("RGB")
    im = im.resize((tile_w, int(im.height * tile_w / im.width)))
    tiles.append((f.stem.split("__")[0], im))
tile_h = max(im.height for _, im in tiles)
cap = 26
rows = (len(tiles) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tile_w + (cols + 1) * 8, 40 + rows * (tile_h + cap + 8) + 8), (243, 240, 231))
draw = ImageDraw.Draw(sheet)
try:
    font = ImageFont.truetype("arial.ttf", 14)
    head = ImageFont.truetype("arialbd.ttf", 18)
except OSError:
    font = head = ImageFont.load_default()
draw.text((8, 10), f"{viewport} first viewport - {label}", fill=(17, 24, 39), font=head)
for i, (name, im) in enumerate(tiles):
    r, c = divmod(i, cols)
    x = 8 + c * (tile_w + 8)
    y = 40 + r * (tile_h + cap + 8)
    sheet.paste(im, (x, y))
    draw.rectangle([x, y, x + im.width - 1, y + im.height - 1], outline=(120, 120, 120))
    draw.text((x, y + im.height + 4), "/" + name.replace("_", "/") if name != "home" else "/", fill=(17, 24, 39), font=font)
out.parent.mkdir(parents=True, exist_ok=True)
sheet.save(out, quality=72)
print(f"wrote {out} ({len(tiles)} tiles)")
