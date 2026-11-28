"""
serve.py - Server statis lokal untuk e-Lapak.

Dipakai oleh jalankan_lokal.bat. Berbeda dari `python -m http.server`, server
ini:
  * mengirim header anti-cache untuk semua berkas, sehingga perubahan JS/CSS
    langsung terpakai saat halaman di-refresh;
  * mendengarkan di semua antarmuka (0.0.0.0) agar bisa dibuka dari HP yang
    tersambung ke Wi-Fi yang sama;
  * mencetak alamat LAN yang bisa dibuka dari perangkat lain.

Pemakaian:
    python serve.py [port] [host]

Contoh:
    python serve.py 3000            # bisa diakses dari HP di Wi-Fi yang sama
    python serve.py 3000 127.0.0.1  # hanya laptop sendiri
"""

import http.server
import os
import socket
import socketserver
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 3000
HOST = sys.argv[2] if len(sys.argv) > 2 else os.environ.get("ELAPAK_HOST", "0.0.0.0")
ROOT = os.path.dirname(os.path.abspath(__file__))
os.chdir(ROOT)


def lan_addresses():
    """Kumpulan IPv4 non-loopback yang mungkin dipakai perangkat lain."""
    ips = set()
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if not ip.startswith("127."):
                ips.add(ip)
    except OSError:
        pass
    # Alamat utama interface yang dipakai untuk keluar jaringan.
    try:
        probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        probe.connect(("8.8.8.8", 80))
        ips.add(probe.getsockname()[0])
        probe.close()
    except OSError:
        pass
    return sorted(ip for ip in ips if not ip.startswith("169.254."))


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    """Handler statis dengan cache dimatikan dan MIME yang benar."""

    # Keep-alive + backlog besar supaya Chrome tidak kena "connection refused"
    # saat memuat puluhan modul JS sekaligus.
    protocol_version = "HTTP/1.1"

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".webmanifest": "application/manifest+json",
        ".woff2": "font/woff2",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):
        # Ringkas: hanya tampilkan error, bukan setiap permintaan.
        if args and str(args[1]).startswith(("4", "5")):
            super().log_message(fmt, *args)


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True
    request_queue_size = 128


if __name__ == "__main__":
    with Server((HOST, PORT), NoCacheHandler) as httpd:
        print("=" * 58)
        print(" e-Lapak siap dibuka")
        print("=" * 58)
        print(f"  Laptop : http://127.0.0.1:{PORT}/")
        if HOST == "0.0.0.0":
            for ip in lan_addresses():
                print(f"  HP/HP  : http://{ip}:{PORT}/")
            print("  (HP harus tersambung ke Wi-Fi yang sama dengan laptop)")
        else:
            print(f"  Hanya lokal ({HOST}); HP tidak bisa mengakses.")
        print("  Ctrl+C untuk berhenti.")
        print("=" * 58)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nServer dihentikan.")
