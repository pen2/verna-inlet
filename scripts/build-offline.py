"""Package the buildless WebGL game, including image assets, for local browsers."""
import base64
import json
import mimetypes
import re
from pathlib import Path

project = Path(__file__).resolve().parents[1]
root = project / 'dist'
assets = {}
for image in sorted((root / 'assets').rglob('*')):
    if image.is_file() and not image.name.startswith('.') and image.name not in {'verna-harbor.webp', 'lake-horizon.webp'}:
        mime = mimetypes.guess_type(image.name)[0] or 'application/octet-stream'
        encoded = base64.b64encode(image.read_bytes()).decode('ascii')
        assets[image.relative_to(root).as_posix()] = f'data:{mime};base64,{encoded}'

html = (root / 'index.html').read_text()
css = (root / 'style.css').read_text().replace('url("assets/cove-title.webp")', 'var(--harbor-image)')
bootstrap = (
    'window.VernaAssets=' + json.dumps(assets, separators=(',', ':')) + ';'
    'document.documentElement.style.setProperty("--harbor-image",'
    '"url("+VernaAssets["assets/cove-title.webp"]+")");'
)
html = html.replace('<link rel="stylesheet" href="style.css">',
                    '<script>' + bootstrap + '</script>\n<style>' + css + '</style>')
html = re.sub(r'<script src="([\w.-]+)"></script>',
              lambda match: '<script>\n' + (root / match[1]).read_text() + '\n</script>', html)
out = project / 'Verna-Inlet.html'
out.write_text(html)
print(f'{out.name}: {out.stat().st_size:,} bytes')
