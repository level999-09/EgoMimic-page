#!/usr/bin/env python3
"""Local preview server for the EgoMimic page.

Unlike `python3 -m http.server`, this supports HTTP Range requests, so the
large demo videos can start quickly and the seek bar works in every clip.

Usage:
    python3 serve.py            # http://localhost:8000/egoMimic.html
    python3 serve.py 8080       # pick another port
"""
import os
import re
import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))


class RangeHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    @staticmethod
    def _parse_range(header, size):
        """Return (start, end), None to ignore the header, or 'invalid' for a 416."""
        m = re.match(r"^\s*bytes=(\d*)-(\d*)\s*$", header)
        if not m:
            return None
        a, b = m.group(1), m.group(2)
        if a == "" and b == "":
            return "invalid"
        if a == "":
            n = int(b)
            if n <= 0:
                return "invalid"
            return max(0, size - n), size - 1
        start = int(a)
        end = int(b) if b != "" else size - 1
        if start >= size or start > end:
            return "invalid"
        return start, min(end, size - 1)

    def send_head(self):
        rng = self.headers.get("Range")
        if rng and self.command in ("GET", "HEAD"):
            path = self.translate_path(self.path)
            if os.path.isfile(path):
                size = os.path.getsize(path)
                parsed = self._parse_range(rng, size)
                if parsed == "invalid":
                    self.send_response(416)
                    self.send_header("Content-Range", "bytes */%d" % size)
                    self.end_headers()
                    return None
                if parsed:
                    start, end = parsed
                    try:
                        f = open(path, "rb")
                    except OSError:
                        self.send_error(404, "File not found")
                        return None
                    f.seek(start)
                    self._range_left = end - start + 1
                    self.send_response(206)
                    self.send_header("Content-Type", self.guess_type(path))
                    self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
                    self.send_header("Content-Length", str(end - start + 1))
                    self.send_header("Last-Modified", self.date_time_string(int(os.path.getmtime(path))))
                    self.end_headers()
                    return f
        return super().send_head()

    def copyfile(self, source, outputfile):
        left = getattr(self, "_range_left", None)
        if left is None:
            return super().copyfile(source, outputfile)
        self._range_left = None
        while left > 0:
            chunk = source.read(min(64 * 1024, left))
            if not chunk:
                break
            try:
                outputfile.write(chunk)
            except (BrokenPipeError, ConnectionResetError):
                break
            left -= len(chunk)


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    handler = partial(RangeHandler, directory=ROOT)
    ThreadingHTTPServer.allow_reuse_address = True
    with ThreadingHTTPServer(("127.0.0.1", port), handler) as httpd:
        print("Serving %s" % ROOT)
        print("Open http://localhost:%d/egoMimic.html  (Ctrl+C to stop)" % port)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
