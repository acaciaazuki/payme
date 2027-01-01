"""由單檔版組出網頁／App 版：dist/web/（index.html、vent.js、vent-art.js）"""
import re, shutil
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SRC, LICENSES, DIST = ROOT / 'src', ROOT / 'licenses', ROOT / 'dist'
s = (DIST / '薪事曆.html').read_text(encoding='utf-8')
s, n = re.subn(r'<!--vent-->.*?<!--/vent-->', '<script src="vent.js"></script>', s, flags=re.S)
assert n == 1
def sub(a, b):
    global s
    assert s.count(a) == 1, (a[:60], s.count(a))
    s = s.replace(a, b)

# 頁面由 claude.ai 自己控管載入權限，拿掉檔案版的限制
s, n = re.subn(r'<meta http-equiv="Content-Security-Policy"[^>]*>\n', '', s)
assert n == 1
sub('<title>薪事曆</title>', '''<title>薪事曆</title>
<meta name="claude:search" content="薪事曆是一張莫蘭迪色的桌面小卡片，顯示本月累積薪水、下班與假期倒數、寶寶月齡，也可以抽諸葛神數和六十甲子籤，還有搞笑舒壓的打小人和草人插針，可選阿婆、法師或道長。資料由使用者自己填寫，存在自己的電腦。可以從 Claude 桌面版安裝成 App。">
<script type="application/json" id="claude-artifacts-manifest">{"permissions": ["overlay", "menu-bar"]}</script>''')
sub('<div class="widget" id="widget">', '<div id="platformRow" hidden><claude-comment></claude-comment><claude-share></claude-share><claude-people></claude-people></div>\n<button type="button" id="installBtn" hidden></button>\n<div class="widget" id="widget">')
sub('    <p class="hint">資料只存在這台電腦的瀏覽器裡，不會傳出去。</p>', '''    <label class="radio" id="trayRow" hidden><input type="checkbox" id="trayBox"><span id="trayLabel"></span></label>
    <p class="hint" id="trayNote" role="alert" hidden></p>
    <p class="hint">資料只存在這台電腦裡，不會傳出去。</p>''')
sub('</style>', '#platformRow { display: flex; gap: 8px; align-items: center; justify-content: center; }\n#installBtn { border: 0; border-radius: 10px; padding: 10px 20px; background: #2f3036; color: #f3f0ea; }\n</style>')
# 檔案版用瀏覽器的浮動視窗置頂；App 版改用桌面功能
a = s.index('/* ---------- 浮在最上層')
b = s.index('showHide();\napplyDisplaySettings();\nif (cfg.salary === null)', a)
s = s[:a] + s[b:]
sub('</body>', '<script>\n' + open(SRC / 'app.js', encoding='utf-8').read() + '</script>\n</body>')
(DIST / 'web').mkdir(exist_ok=True)
(DIST / 'web' / 'index.html').write_text(s, encoding='utf-8')
for name in ('vent.js', 'vent-art.js'):
    shutil.copy(SRC / name, DIST / 'web' / name)
