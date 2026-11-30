"""민소민 PM 얼굴로 앱 아이콘(192, 512 PNG)을 만든다. 사용법: python3 tools/make_icons.py"""
import os
from PIL import Image

root = os.path.join(os.path.dirname(__file__), '..')
face = Image.open(os.path.join(root, 'assets', 'pm', 'face.jpg')).convert('RGB')
out = os.path.join(root, 'assets', 'icons')
os.makedirs(out, exist_ok=True)
for size in (192, 512):
    canvas = Image.new('RGB', (size, size), (245, 247, 250))
    inner = int(size * 0.84)  # 안드로이드 둥근 아이콘에 잘리지 않게 여백
    f = face.resize((inner, inner), Image.LANCZOS)
    canvas.paste(f, ((size - inner) // 2, (size - inner) // 2))
    canvas.save(os.path.join(out, f'icon-{size}.png'), optimize=True)
    print('icon', size)
