"""Turns the portraits from tools/heads.mjs into the sheet the creation page uses: 7 by 3: his faces, her faces, hair, beards.
python thumbs.py <folder with face0.png …> [out.avif]        met.avif: everybody in the journal, from tools/met.mjs; the order is the one in src/ui/icons.ts"""
import sys
from PIL import Image, ImageFilter
D = sys.argv[1]; out = sys.argv[2] if len(sys.argv) > 2 else '../../assets/ui/heads.avif'; S = 156; MET = 'harvester levy birdscarer binder sackman scarecrow beetle thresher beadle miller queen reeve hound boar stag beater poacher berner gaffer twelve thrale huntmaster crewe harm nell grete jost gerrit alys ansel berta rolf peck clem sib edda tam ada lene ilse bram bette joss hanne orrin hob maud perrin'.split()
names = MET if 'met.' in out else ['hob', 'maud', 'perrin'] if 'mates' in out else ['reeve', 'harvester', 'huntmaster', 'hound'] if 'foes' in out else [f'face{i}' for i in range(6)] + [f'hair{i}' for i in range(1, 11)] + [f'beard{i}' for i in range(1, 4)]
W = min(7, len(names)); sheet = Image.new('RGB', (S * W, S * ((len(names) + W - 1) // W)), '#1c4c78')
for i, n in enumerate(names): sheet.paste(Image.open(f'{D}/{n}.png').convert('RGB').resize((S, S), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1, 60, 1)), (i % W * S, i // W * S))
sheet.save(out, quality=72); print(out, sheet.size)
