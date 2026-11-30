"""민소민 PM 얼굴로 앱 아이콘(192, 512 PNG)을 만든다. 사용법: python3 tools/make_icons.py"""
import os
from PIL import Image

root = os.path.join(os.path.dirname(__file__), '..')
face = Image.open(os.path.join(root, 'assets', 'pm', 'face.jpg')).convert('RGB')
out = os.path.join(root, 'assets', 'icons')
os.makedirs(out, exist_ok=True)
# any: 얼굴을 크게 / maskable: 안드로이드가 둥글게 잘라도 얼굴이 안전 영역(가운데 80%) 안에 들어가게 작게
for kind, ratio in (('icon', 0.84), ('maskable', 0.64)):
    for size in (192, 512):
        canvas = Image.new('RGB', (size, size), (245, 247, 250))
        inner = int(size * ratio)
        f = face.resize((inner, inner), Image.LANCZOS)
        canvas.paste(f, ((size - inner) // 2, (size - inner) // 2))
        canvas.save(os.path.join(out, f'{kind}-{size}.png'), optimize=True)
        print(kind, size)
