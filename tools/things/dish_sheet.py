# The pictures of dish.py as the two files of the app: plates.webp (on top of the pile, and in it: seven each) and plate.webp (turning, twelve in rows of four).
import os, sys
from PIL import Image
out = sys.argv[1]; to = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/things')
one = Image.new('RGBA', (3220, 300)); two = Image.new('RGBA', (2240, 1680))
for i in range(7): one.paste(Image.open(f'{out}/top{i}.png'), (i * 460, 0)); one.paste(Image.open(f'{out}/mid{i}.png'), (i * 460, 150))
for i in range(12): two.paste(Image.open(f'{out}/turn{i}.png'), (i % 4 * 560, i // 4 * 560))
one.save(to + '/plates.webp', quality=86, alpha_quality=92, method=6); two.save(to + '/plate.webp', quality=80, alpha_quality=90, method=6)
print([os.path.getsize(f'{to}/{n}.webp') for n in ('plates', 'plate')])
