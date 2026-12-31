"""組出單一檔案版：dist/薪事曆.html"""
import base64
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SRC, LICENSES, DIST = ROOT / 'src', ROOT / 'licenses', ROOT / 'dist'
src=open(SRC / 'src.html',encoding='utf-8').read()
font=base64.b64encode(open(SRC / 'bodoni-digits.woff2','rb').read()).decode()
assert src.count('__FONT__')==1
art=open(SRC / 'art.js',encoding='utf-8').read()
assert src.count('__ART__')==1
qian=open(SRC / 'qian.js',encoding='utf-8').read()
assert src.count('__QIAN__')==1
bwa=open(SRC / 'bwa3d.js',encoding='utf-8').read()
assert src.count('__BWA3D__')==1
import os
def img(path):
    return 'data:image/jpeg;base64,'+base64.b64encode(open(path,'rb').read()).decode()
out=src.replace('__FONT__',font).replace('__ART__',art).replace('__QIAN__',qian).replace('__BWA3D__',bwa)
out=out.replace('__IMG_ZHUGE__',img(SRC / 'zhuge.jpg'))
import html
for key, path in (('__OFL__', LICENSES / 'bodoni-moda-OFL.txt'), ('__UNICODE__', LICENSES / 'unicode-license.txt')):
    assert out.count(key) == 1, key
    out = out.replace(key, html.escape(open(path, encoding='utf-8').read().strip()))
assert '__IMG_' not in out
# 單檔版把「出氣」的兩個檔案直接放進頁面；App 版組檔時再換回外部檔案
tag = '<script src="vent.js"></script>'
assert out.count(tag) == 1
parts = [open(SRC / name, encoding='utf-8').read() for name in ('vent-art.js', 'vent.js')]
assert not any('</script' in p for p in parts)
out = out.replace(tag, '<!--vent-->\n' + ''.join('<script>\n' + p + '</script>\n' for p in parts) + '<!--/vent-->')
DIST.mkdir(exist_ok=True)
(DIST / '薪事曆.html').write_text(out, encoding='utf-8')
