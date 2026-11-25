"""Local-only procedural asset renderer. Requires existing Pillow and Three.js."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from io import BytesIO
import os, shutil, json
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
SCRATCH = Path(os.environ.get('TMPDIR', ROOT / '.cache')) / 'atman-render'
OUT = ROOT / 'public/images/renders'
NAMES = ('citrus', 'flower', 'wood', 'atman', 'senja', 'hening')
SCRATCH.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)
for filename in ('index.html', 'scene.js'):
    shutil.copy2(Path(__file__).parent / filename, SCRATCH / filename)
for source, filename in [('build/three.module.js','three.module.js'), ('build/three.core.js','three.core.js'), ('examples/jsm/environments/RoomEnvironment.js','RoomEnvironment.js'), ('examples/jsm/geometries/RoundedBoxGeometry.js','RoundedBoxGeometry.js')]:
    shutil.copy2(ROOT / 'node_modules/three' / source, SCRATCH / filename)
class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()
    def do_POST(self):
        name = self.path.removeprefix('/save/')
        size = int(self.headers.get('Content-Length', 0))
        if not self.path.startswith('/save/') or name not in NAMES or not 0 < size < 10000000:
            self.send_error(400); return
        image = Image.open(BytesIO(self.rfile.read(size))).convert('RGB')
        if image.size != (1200, 1000):
            self.send_error(400, 'Expected 1200x1000'); return
        target = OUT / (name + '.webp')
        quality = 95
        while True:
            image.save(target, 'WEBP', quality=quality, method=6)
            if target.stat().st_size < 250000 or quality <= 65: break
            quality -= 5
        result = json.dumps({'name': name, 'path': str(target), 'dimensions': list(image.size), 'bytes': target.stat().st_size, 'quality': quality}).encode()
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(result)
print('Open http://127.0.0.1:8766/?export=all to render and save all six concepts.', flush=True)
ThreadingHTTPServer(('127.0.0.1', 8766), partial(Handler, directory=str(SCRATCH))).serve_forever()
