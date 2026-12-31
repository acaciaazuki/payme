"""由單檔版打包兩個桌面捷徑壓縮檔：download/"""
import io, plistlib, zipfile
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
SRC, LICENSES, DIST = ROOT / 'src', ROOT / 'licenses', ROOT / 'dist'
from PIL import Image

html = (DIST / '薪事曆.html').read_bytes()
icon = Image.open(SRC / 'icon.png').convert('RGBA')
ico = io.BytesIO(); icon.save(ico, 'ICO', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
icns = io.BytesIO(); icon.save(icns, 'ICNS')

crlf = lambda s: s.replace('\n', '\r\n').encode('utf-8')
bom = lambda s: b'\xef\xbb\xbf' + crlf(s)

BAT = '''@echo off
chcp 65001 >nul
if not exist "%~dp0setup.ps1" (
  echo 請先對壓縮檔按右鍵選「解壓縮全部」，再打開解壓縮出來的資料夾執行這個檔案。
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup.ps1"
pause
'''

PS1 = '''# 在桌面建立「薪事曆」捷徑：用 Chrome 或 Edge 開成獨立視窗
$ErrorActionPreference = 'Stop'
$dir = Join-Path $env:LOCALAPPDATA 'DeskWidget'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Copy-Item -LiteralPath (Join-Path $PSScriptRoot '薪事曆.html') -Destination (Join-Path $dir 'widget.html') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'icon.ico') -Destination (Join-Path $dir 'icon.ico') -Force

$browser = @(
  "$env:ProgramFiles\\Google\\Chrome\\Application\\chrome.exe",
  "${env:ProgramFiles(x86)}\\Google\\Chrome\\Application\\chrome.exe",
  "$env:LOCALAPPDATA\\Google\\Chrome\\Application\\chrome.exe",
  "${env:ProgramFiles(x86)}\\Microsoft\\Edge\\Application\\msedge.exe",
  "$env:ProgramFiles\\Microsoft\\Edge\\Application\\msedge.exe"
) | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

if (-not $browser) {
  Write-Host '找不到 Chrome 或 Edge，請先安裝其中一個，再執行一次。'
  exit 1
}

$url = ([Uri](Join-Path $dir 'widget.html')).AbsoluteUri
$desktop = [Environment]::GetFolderPath('Desktop')
$temp = Join-Path $desktop 'DeskWidget.lnk'
$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($temp)
$shortcut.TargetPath = $browser
$shortcut.Arguments = "--app=`"$url`" --window-size=376,750"
$shortcut.IconLocation = (Join-Path $dir 'icon.ico')
$shortcut.Save()
$final = Join-Path $desktop '薪事曆.lnk'
if (Test-Path -LiteralPath $final) { Remove-Item -LiteralPath $final -Force }
Rename-Item -LiteralPath $temp -NewName '薪事曆.lnk'
Write-Host '完成！桌面上有「薪事曆」捷徑了。'
'''

WIN_README = '''薪事曆（Windows）

1. 對下載的壓縮檔按右鍵，選「解壓縮全部」。
2. 打開解壓縮出來的資料夾，點兩下「安裝桌面捷徑.bat」。
   如果出現「Windows 已保護您的電腦」，按「其他資訊」，再按「仍要執行」。
3. 桌面會多一個「薪事曆」，之後點它就好。

要更新版本：下載新的壓縮檔，重做一次上面的步驟，填過的資料通常會保留。
桌面上舊名稱的「小儀表板」捷徑可以刪掉。
'''

MAC_README = '''薪事曆（Mac）

1. 解壓縮後，把「薪事曆」拖到「應用程式」資料夾。
2. 點兩下打開。第一次 Mac 會擋下來：
   到「系統設定」→「隱私權與安全性」，往下找到薪事曆，按「強制打開」。
3. 之後可以把它拖到 Dock，點一下就開。

電腦需要有 Google Chrome 或 Microsoft Edge。
舊名稱的「小儀表板」可以刪掉。
'''

LAUNCHER = '''#!/bin/sh
# 把儀表板複製到固定位置，再用 Chrome 或 Edge 開成獨立視窗
here="$(cd "$(dirname "$0")/../Resources" && pwd)"
dest="$HOME/Library/Application Support/DeskWidget"
mkdir -p "$dest"
cp "$here/widget.html" "$dest/widget.html"
url="$(/usr/bin/osascript -l JavaScript -e 'ObjC.import("Foundation"); function run(a) { return $.NSURL.fileURLWithPath(a[0]).absoluteString.js }' "$dest/widget.html")"
for name in "Google Chrome" "Microsoft Edge"; do
  for base in "/Applications" "$HOME/Applications"; do
    if [ -d "$base/$name.app" ]; then
      exec /usr/bin/open -na "$base/$name.app" --args "--app=$url" --window-size=376,750
    fi
  done
done
/usr/bin/osascript -e 'display dialog "請先安裝 Google Chrome 或 Microsoft Edge，再打開一次薪事曆。" buttons {"好"} default button 1'
'''

PLIST = plistlib.dumps({
    'CFBundleName': '薪事曆', 'CFBundleDisplayName': '薪事曆', 'CFBundleIdentifier': 'local.deskwidget.app',
    'CFBundleVersion': '1', 'CFBundleShortVersionString': '1.0', 'CFBundlePackageType': 'APPL',
    'CFBundleExecutable': 'launcher', 'CFBundleIconFile': 'icon', 'LSUIElement': True,
    'LSArchitecturePriority': ['arm64', 'x86_64'],
})

def pack(out, files):
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for name, data, mode in files:
            info = zipfile.ZipInfo(name, (2026, 12, 24, 12, 0, 0))
            info.create_system = 3
            info.external_attr = (0o100000 | mode) << 16
            info.compress_type = zipfile.ZIP_DEFLATED
            z.writestr(info, data)

pack(ROOT / 'download' / '薪事曆-Windows.zip', [
    ('薪事曆-Windows/安裝桌面捷徑.bat', crlf(BAT), 0o644),
    ('薪事曆-Windows/setup.ps1', bom(PS1), 0o644),
    ('薪事曆-Windows/薪事曆.html', html, 0o644),
    ('薪事曆-Windows/icon.ico', ico.getvalue(), 0o644),
    ('薪事曆-Windows/使用說明.txt', bom(WIN_README), 0o644),
])
pack(ROOT / 'download' / '薪事曆-Mac.zip', [
    ('薪事曆.app/Contents/Info.plist', PLIST, 0o644),
    ('薪事曆.app/Contents/MacOS/launcher', LAUNCHER.encode(), 0o755),
    ('薪事曆.app/Contents/Resources/widget.html', html, 0o644),
    ('薪事曆.app/Contents/Resources/icon.icns', icns.getvalue(), 0o644),
    ('使用說明-Mac.txt', MAC_README.encode('utf-8'), 0o644),
])
