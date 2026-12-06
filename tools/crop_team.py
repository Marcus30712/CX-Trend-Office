"""사용자가 준 캐릭터 카드 그림(4명, 가로 2576)에서 조사팀 얼굴을 잘라 assets/team/ 에 저장한다.
사용법: python3 tools/crop_team.py <캐릭터 카드 4명.jpg> [글로벌 담당 카드.jpg]
- 얼굴만 정사각형으로 잘라 192px JPEG 로 저장한다 (화면에서는 동그랗게 보인다).
- 원본 카드(영문 이름·직함 글자 포함)는 저장소에 올리지 않는다.
"""
import os, sys
from PIL import Image

card = Image.open(sys.argv[1]).convert('RGB')
scale = card.size[0] / 2576
# 봇 id: (얼굴 가운데 x, y, 반지름) — 가로 2576 기준
FACES = {
    'ai': (410, 350, 190),       # 이소라
    'ops': (1625, 345, 190),     # 김지윤
    'people': (390, 1015, 190),  # 박민지
    'korea': (1620, 1015, 190),  # 최은진
}
out = os.path.join(os.path.dirname(__file__), '..', 'assets', 'team')
os.makedirs(out, exist_ok=True)
for bot, (cx, cy, r) in FACES.items():
    box = tuple(round(v * scale) for v in (cx - r, cy - r, cx + r, cy + r))
    card.crop(box).resize((192, 192), Image.LANCZOS).save(os.path.join(out, f'{bot}.jpg'), quality=86, optimize=True)
    print(bot)

# 글로벌 BPO 담당(사라 젠슨): 한 사람만 크게 그린 카드, 가로 2576 기준
if len(sys.argv) > 2:
    one = Image.open(sys.argv[2]).convert('RGB')
    k = one.size[0] / 2576
    cx, cy, r = 730, 560, 390
    box = tuple(round(v * k) for v in (cx - r, cy - r, cx + r, cy + r))
    one.crop(box).resize((192, 192), Image.LANCZOS).save(os.path.join(out, 'global.jpg'), quality=86, optimize=True)
    print('global')
