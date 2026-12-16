"""Build the game-only plugin uploaded on the cygnus2.jp network plugin screen."""
from hashlib import sha256
from pathlib import Path
import re
from zipfile import ZipFile, ZIP_DEFLATED
import sys

root = Path(__file__).resolve().parents[1]
public = root / 'dist'

def version_asset(match):
    digest = sha256((public / match[1]).read_bytes()).hexdigest()[:12]
    return f'"{match[1]}?v={digest}"'

with ZipFile(sys.argv[1], 'w', ZIP_DEFLATED) as output:
    output.write(root / 'scripts/wordpress-entry.php', 'verna-inlet/verna-inlet.php')
    for file in sorted(public.rglob('*')):
        if file.is_file() and not file.name.startswith('.'):
            destination = 'verna-inlet/public/' + file.relative_to(public).as_posix()
            if file == public / 'index.html':
                html = re.sub(r'"([\w.-]+\.(?:css|js))"', version_asset, file.read_text())
                output.writestr(destination, html)
            else:
                output.write(file, destination)

