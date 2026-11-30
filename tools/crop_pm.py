"""사용자가 준 민소민 PM 그림에서 화면용 장면을 잘라 assets/pm/ 에 저장한다.
사용법: python3 tools/crop_pm.py <스티커판(흰 배경 5x4).jpg> <대표 그림.jpg>
- 상황별 장면: 스티커판에서 (로고 없는 동작만)
- 얼굴: 대표 그림에서 (스티커판의 얼굴은 너무 작음)
원본(노트북·휴대폰 로고 포함)은 저장소에 올리지 않는다.
"""
import os, sys
from PIL import Image

sheet = Image.open(sys.argv[1]).convert('RGB')
main = Image.open(sys.argv[2]).convert('RGB')
W, H = sheet.size
COLS, ROWS = 5, 4

def ink(px):  # 흰 배경이 아닌 픽셀
    return px < 235

def runs(flags, gap=4):
    out, start, blank = [], None, 0
    for i, f in enumerate(flags):
        if f:
            if start is None:
                start = i
            blank = 0
        elif start is not None:
            blank += 1
            if blank >= gap:
                out.append((start, i - blank + 1)); start = None; blank = 0
    if start is not None:
        out.append((start, len(flags)))
    return out

def sticker(r, c, pad=8):
    """r행 c열 칸의 캐릭터만 (이웃 칸의 머리·발이 섞이지 않게) 잘라 낸다."""
    x0, x1 = int(c * W / COLS), int((c + 1) * W / COLS)
    col = sheet.crop((x0, 0, x1, H)).convert('L')
    rows = [any(ink(col.getpixel((x, y))) for x in range(col.width)) for y in range(H)]
    cy = int((r + 0.5) * H / ROWS)
    y0, y1 = min(runs(rows), key=lambda run: 0 if run[0] <= cy < run[1] else min(abs(cy - run[0]), abs(cy - run[1])))
    box = col.crop((0, y0, col.width, y1)).point(lambda p: 255 if ink(p) else 0).getbbox()
    bx0, by0, bx1, by1 = box
    return sheet.crop((max(0, x0 + bx0 - pad), max(0, y0 + by0 - pad), min(W, x0 + bx1 + pad), min(H, y0 + by1 + pad)))

crops = {
    'brief': sticker(2, 2),    # 경례 + 보고서 폴더
    'weekly': sticker(3, 2),   # 트로피
    'waiting': sticker(3, 0),  # 명상하며 커피
    'alert': sticker(1, 4),    # 놀람 + 서류
    'ideas': sticker(3, 1),    # 돋보기 탐정
    'face': main.crop((1050, 130, 1480, 560)),
}
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'pm')
os.makedirs(out, exist_ok=True)
for name, im in crops.items():
    im = im.copy()
    if name != 'face' and im.height < 400:  # 작은 스티커는 휴대폰 2배 화면용으로 키움
        s = 400 / im.height
        im = im.resize((round(im.width * s), 400), Image.LANCZOS)
    im.thumbnail((480, 480))
    im.save(os.path.join(out, f'{name}.jpg'), 'JPEG', quality=86, optimize=True, progressive=True)
    print(name, im.size)
