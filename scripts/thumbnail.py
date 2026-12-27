"""Finishes a video's thumbnail: puts 2-4 bold words on a rendered still and shows it at phone size.

  python scripts/thumbnail.py <still.png> "TWO TO FOUR WORDS" <out.jpg> [--at top|bottom] [--accent WORD]

The still comes from the video's own <Name>Thumb composition (see step 13 of the cartoon-3d-short skill).
Writes <out.jpg> (1080x1920, under 2 MB, for YouTube and Instagram) and <out>_check.jpg: phone size, and the 3:4 cut of
Instagram's profile grid. The words stay inside that cut and away from the buttons of the Shorts player.
"""
import argparse
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
FONT = Path(__file__).resolve().parent.parent / "public/prometheus/caption.ttf"
GRID_TOP, GRID_BOTTOM = (H - W * 4 // 3) // 2, (H + W * 4 // 3) // 2  # what the 3:4 grid shows: 240 to 1680
SIDE = 70
MAX_BYTES = 2_000_000


def lines_for(words: list[str], draw: ImageDraw.ImageDraw):
    """The split into 1-3 lines that allows the biggest letters."""
    best = None
    for cuts in range(1 << (len(words) - 1)):
        rows, row = [], [words[0]]
        for i, w in enumerate(words[1:]):
            if cuts >> i & 1:
                rows.append(row)
                row = [w]
            else:
                row.append(w)
        rows.append(row)
        if len(rows) > 3:
            continue
        size = 300
        while size > 40:
            font = ImageFont.truetype(str(FONT), size)
            if max(draw.textlength(" ".join(r), font=font) for r in rows) <= W - 2 * SIDE and len(rows) * size * 1.02 <= 540:
                break
            size -= 4
        if best is None or size > best[0]:
            best = (size, rows)
    if best is None:
        sys.exit("ERROR these words do not fit in three lines")
    return best


def main():
    p = argparse.ArgumentParser()
    p.add_argument("still", type=Path)
    p.add_argument("text")
    p.add_argument("out", type=Path)
    p.add_argument("--at", choices=["top", "bottom"], default="top")
    p.add_argument("--accent", default="", help="the one word to colour yellow")
    a = p.parse_args()
    words = a.text.upper().split()
    if not 2 <= len(words) <= 4:
        sys.exit("ERROR use 2 to 4 words")
    if a.accent and a.accent.upper() not in words:
        sys.exit("ERROR --accent must be one of the words")
    picture = Image.open(a.still).convert("RGB")
    if abs(picture.width / picture.height - W / H) > 0.002:
        sys.exit(f"ERROR the still is {picture.width}x{picture.height}, not 9:16")
    picture = picture.resize((W, H), Image.Resampling.LANCZOS)
    draw = ImageDraw.Draw(picture)
    size, rows = lines_for(words, draw)
    font, step = ImageFont.truetype(str(FONT), size), round(size * 1.02)
    top = GRID_TOP + 45 if a.at == "top" else GRID_BOTTOM - 45 - step * len(rows)
    outline = max(10, size // 11)
    for i, row in enumerate(rows):
        x, y = (W - draw.textlength(" ".join(row), font=font)) / 2, top + (i + 0.5) * step
        spots = []
        for w in row:
            spots.append((x, w))
            x += draw.textlength(w + " ", font=font)
        for dx, w in spots:  # shadow and outline first, so no letter is cut by its neighbour's outline
            draw.text((dx + 6, y + 12), w, font=font, anchor="lm", fill="#0b0716", stroke_width=outline, stroke_fill="#0b0716")
        for dx, w in spots:
            draw.text((dx, y), w, font=font, anchor="lm", fill="#ffd52e" if w == a.accent.upper() else "#ffffff")
    a.out.parent.mkdir(parents=True, exist_ok=True)
    for quality in (92, 88, 84, 78, 70):
        picture.save(a.out, "JPEG", quality=quality, optimize=True, subsampling=0)
        if a.out.stat().st_size <= MAX_BYTES:
            break
    else:
        sys.exit("ERROR the picture stays over 2 MB")
    phone = picture.resize((180, 320), Image.Resampling.LANCZOS)
    grid = picture.crop((0, GRID_TOP, W, GRID_BOTTOM)).resize((240, 320), Image.Resampling.LANCZOS)
    sheet = Image.new("RGB", (180 + 240 + 60, 360), "#202020")
    sheet.paste(phone, (20, 20))
    sheet.paste(grid, (220, 20))
    check = a.out.with_name(a.out.stem + "_check.jpg")
    sheet.save(check, quality=92)
    print(f"THUMBNAIL {W}x{H}, {a.out.stat().st_size // 1000} KB, letters {size} px, {len(rows)} line(s)")
    print(f"Look at {check}: words readable, one clear figure, face not covered")


if __name__ == "__main__":
    main()
