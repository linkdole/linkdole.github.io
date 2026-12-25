"""Microsoft Fluent Emoji 3D(MIT)에서 쓸 것만 골라 public/emoji 에 넣는다.  python3 scripts/fetch_emoji.py 원본저장소 public/emoji"""
import io, json, subprocess, sys
from PIL import Image
repo, out = sys.argv[1:]
SETS = {
 '마음': 'Red heart|Pink heart|Orange heart|Yellow heart|Green heart|Blue heart|Purple heart|Two hearts|Sparkling heart|Growing heart|Beating heart|Heart with ribbon|Heart with arrow|Heart on fire|Broken heart|Heart hands|Kiss mark|Love letter|Bouquet|Rose|Tulip|Four leaf clover|Sparkles|Glowing star',
 '표정': 'Smiling face with heart-eyes|Smiling face with hearts|Face blowing a kiss|Star-struck|Smiling face with sunglasses|Partying face|Face with tears of joy|Rolling on the floor laughing|Smiling face with smiling eyes|Winking face|Zany face|Face savoring food|Hugging face|Face with hand over mouth|Saluting face|Thinking face|Shushing face|Smirking face|Face with rolling eyes|Grinning face with sweat|Melting face|Pleading face|Face holding back tears|Loudly crying face|Crying face|Sad but relieved face|Weary face|Sleepy face|Sleeping face|Yawning face|Hot face|Cold face|Face with thermometer|Sneezing face|Face screaming in fear|Exploding head|Flushed face|Enraged face|Face with steam from nose|Money-mouth face|Nerd face|Clown face|Ghost|Pile of poo|See-no-evil monkey',
 '손짓': 'Thumbs up|Clapping hands|Raising hands|Folded hands|Ok hand|Victory hand|Hand with index finger and thumb crossed|Waving hand|Flexed biceps|Handshake|Oncoming fist|Crossed fingers|Pinched fingers|Thumbs down|Hundred points|Party popper|Fire|Collision',
 '동물': 'Dog face|Cat face|Rabbit face|Hamster|Bear|Panda|Fox|Tiger face|Lion|Koala|Pig face|Frog|Penguin|Hatching chick|Front-facing baby chick|Duck|Owl|Unicorn|Horse face|Turtle|Octopus|Dolphin|Whale|Sloth|Hedgehog|Butterfly|Dinosaur',
 '음식': 'Tangerine|Watermelon|Strawberry|Peach|Cooked rice|Steaming bowl|Pizza|Hamburger|Fried shrimp|Sushi|Poultry leg|Cut of meat|Dumpling|Ice cream|Soft ice cream|Shortcake|Birthday cake|Doughnut|Cookie|Chocolate bar|Hot beverage|Bubble tea|Clinking beer mugs|Clinking glasses|Baby bottle',
 '일상': 'House with garden|Automobile|Bus|Taxi|Airplane|Ship|Bicycle|Person running|School|Hospital|Shopping bags|Wrapped gift|Money bag|Mobile phone|Alarm clock|Books|Laptop|Soccer ball|Basketball|Video game|Musical notes|Microphone|Camera|Umbrella with rain drops|Sun with face|Rainbow|Snowman|Christmas tree|Beach with umbrella|Trophy|Crown|Rocket',
}
git = lambda *a: subprocess.run(['git', '-C', repo, *a], check=True, capture_output=True).stdout
files = git('ls-tree', '-r', '--name-only', '-z', 'HEAD').decode().split('\0')
by = {}
for f in files:
    p = f.split('/')
    if '/3D/' in f and ('Default' in p or len(p) == 4): by.setdefault(p[1], f)
want = [(g, n) for g, l in SETS.items() for n in l.split('|')]
miss = [n for _, n in want if n not in by]
print('없음', miss)
sheet = {}
for g, n in want:
    if n in miss: continue
    u = json.loads(git('show', f'HEAD:assets/{n}/metadata.json'))
    ch = ''.join(chr(int(c, 16)) for c in u['unicode'].split() if c != 'fe0f')
    if len(ch) > 1: print('여러 글자', n); continue
    im = Image.open(io.BytesIO(git('show', f'HEAD:{by[n]}'))).convert('RGBA'); im = im.crop(im.getbbox()); im.thumbnail((144, 144), Image.LANCZOS)
    c = Image.new('RGBA', (144, 144)); c.alpha_composite(im, ((144 - im.width) // 2, (144 - im.height) // 2))
    c.save(f'{out}/{ord(ch):x}.webp', quality=82, method=6); sheet.setdefault(g, []).append(ch)
print(json.dumps(sheet, ensure_ascii=False)); print(sum(map(len, sheet.values())))
