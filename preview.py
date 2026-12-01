#!/usr/bin/env python3
"""Run the isolated V9 preview on this computer only. Standard library, no install."""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser

ROOT = Path(__file__).resolve().parent

def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--no-browser", action="store_true")
    args = parser.parse_args()
    if not (1024 <= args.port <= 65535):
        parser.error("Choose a port between 1024 and 65535.")
    if not (ROOT / "index.html").is_file():
        parser.error("Extract the complete preview folder before starting.")
    handler = partial(SimpleHTTPRequestHandler, directory=str(ROOT))
    try:
        server = ThreadingHTTPServer(("127.0.0.1", args.port), handler)
    except OSError as exc:
        parser.error(f"Port {args.port} unavailable: {exc}. Close another preview or choose --port (a new port has separate browser storage).")
    url = f"http://127.0.0.1:{args.port}/"
    print(f"V9 expansion preview: {url}", flush=True)
    print("Local only. Keep this window open. Press Ctrl+C to stop.", flush=True)
    try:
        if not args.no_browser:
            webbrowser.open(url)
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()

if __name__ == "__main__":
    main()
