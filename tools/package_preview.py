#!/usr/bin/env python3
"""Build an allowlisted local preview ZIP from the current checked-out tree."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import json

ROOT = Path(__file__).resolve().parents[1]
FILES = [
    "index.html", "garden-model.js", "garden-landscape.js", "garden-scenes.js",
    "garden.js", "garden-text.js", "styles/garden.css", "styles/scenery.css",
    "styles/greenhouse.css", "styles/finale.css", "styles/polish.css",
    "THIRD_PARTY_LICENSES.md", "vendor/BLOOM/LICENSE", "vendor/Garten/LICENSE",
    "vendor/OrganicFlow/LICENSE", "vendor/yZhanWeather/LICENSE",
    "preview.py", "Start-Preview.cmd", "PREVIEW.md",
]
def main():
    out = ROOT / "preview-output"
    out.mkdir(exist_ok=True)
    dest = out / "Garden-V9-Preview.zip"
    manifest = {}
    with ZipFile(dest, "w", ZIP_DEFLATED) as z:
        for path in FILES:
            data = (ROOT / path).read_bytes()
            manifest[path] = hashlib.sha256(data).hexdigest()
            z.writestr("Garden-V9-Preview/" + path, data)
        z.writestr("Garden-V9-Preview/SHA256-MANIFEST.json", json.dumps(manifest, indent=2)+"\n")
    with ZipFile(dest) as z:
        assert z.testzip() is None
        for path, digest in manifest.items():
            assert hashlib.sha256(z.read("Garden-V9-Preview/"+path)).hexdigest()==digest
    print(f"Preview package verified: {dest.name}, {len(manifest)} files, {dest.stat().st_size} bytes")
if __name__ == "__main__":
    main()
