from urllib.request import urlopen
from urllib.error import HTTPError

base = "http://127.0.0.1:8000/"
for _ in range(2):
    with urlopen(base, timeout=3) as response:
        page = response.read().decode()
        assert "common.js" in page and "The Secret Christmas Society" in page
for path in ["SCHOOLBUS.md", "docs/vision.md", "AGENTS.md", "beheer-code.txt", "server.py"]:
    try:
        urlopen(base + path, timeout=3)
    except HTTPError as e:
        assert e.code == 404
    else:
        raise AssertionError(path)
print("Preview en afscherming gecontroleerd")
for name in ["visuele-identiteit", "mobiele-interface"]:
    with urlopen(base + "images/" + name + ".png", timeout=3) as response:
        assert response.headers.get_content_type() == "image/png"
        with open("design/referenties/" + name + ".png", "rb") as source:
            assert response.read() == source.read()
print("Beide ontwerpbladen laden correct")
from pathlib import Path
for name in ['common.js','bell.js','sw.js','player.js','admin.js','explore.js','panorama.js','northstar.js','film.js','gallery.js','elves.js','guestbook.js','post.js','mission-ideas.js','feast.js','council.js','contribution.js','winter-admin.js']:
    with urlopen(base+name) as r:
        assert 'javascript' in r.headers.get_content_type()
with urlopen(base+'huisstijl.html') as r:
    page = r.read().decode()
images = list(Path('app/images/collectie').glob('*.png'))
assert len(images)==38
for image in images:
    assert image.name in page
    with urlopen(base+'images/collectie/'+image.name) as r:
        assert r.read(8)==b'\x89PNG\r\n\x1a\n'
with urlopen(base+'images/brievenbus.png') as r:
    assert r.headers.get_content_type()=='image/png'
for room in ['hal','salon','bibliotheek','kaart','schat','beheer','team']:
    with urlopen(base+'images/kamers/'+room+'.png') as r:
        header = r.read(24)
        assert int.from_bytes(header[16:20],'big') == 2*int.from_bytes(header[20:24],'big')
print('38 afbeeldingen, 7 panorama’s en 18 scripts gecontroleerd')
from urllib.request import Request
for file in ['noordster.m4a','operatie-noordpool.mp4','verrekijker.mp4']:
    with urlopen(Request(base+'media/'+file,headers={'Range':'bytes=0-31'})) as r:
        assert r.status==206 and r.read()[4:8]==b'ftyp'
print('Audio en video ondersteunen deelverzoeken')
