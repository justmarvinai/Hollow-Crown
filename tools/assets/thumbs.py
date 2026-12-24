"""Turns the portraits from tools/heads.mjs into the sheet the creation page uses: 6 by 3, faces, hair, beards.
python thumbs.py <folder with face0.png …> [out.avif]"""
import sys
from PIL import Image, ImageFilter
D = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else '../../assets/ui/heads.avif'; S = 156; names = [f'face{i}' for i in range(6)] + [f'hair{i}' for i in range(1, 9)] + [f'beard{i}' for i in range(1, 4)]
sheet = Image.new('RGB', (S * 6, S * 3), '#1c4c78')
for i, n in enumerate(names): sheet.paste(Image.open(f'{D}/{n}.png').convert('RGB').resize((S, S), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 1)), (i % 6 * S, i // 6 * S))
sheet.save(out, quality=72); print(out, sheet.size)
