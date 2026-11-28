"""
buat_qr.py - Membuat QR code untuk membuka e-Lapak dari HP di Wi-Fi yang sama.

Pemakaian:
    python buat_qr.py                # deteksi IP LAN otomatis, port 3000
    python buat_qr.py 3000           # tentukan port
    python buat_qr.py 3000 192.168.1.26

Hasil: qr-lokal.png di folder ini (bisa langsung dipindai dari layar laptop).

Butuh paket `segno` (pure Python, tanpa dependensi lain):
    pip install segno
"""

import os
import socket
import sys

try:
    import segno
except ImportError:
    sys.exit(
        "Paket 'segno' belum terpasang.\n"
        "Jalankan: pip install segno\n"
        "atau:     pip install --target .shots/vendor segno"
    )

PORT = sys.argv[1] if len(sys.argv) > 1 else "3000"


def lan_ip() -> str:
    """Alamat IPv4 yang dipakai laptop untuk keluar ke jaringan lokal."""
    if len(sys.argv) > 2:
        return sys.argv[2]
    probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        probe.connect(("8.8.8.8", 80))
        return probe.getsockname()[0]
    except OSError:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if not ip.startswith(("127.", "169.254.")):
                return ip
        return "127.0.0.1"
    finally:
        probe.close()


def main() -> None:
    ip = lan_ip()
    url = f"http://{ip}:{PORT}/"
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "qr-lokal.png")

    qr = segno.make(url, error="m")
    qr.save(
        out,
        scale=20,
        border=4,
        dark="#1f5a42",
        light="#fffdf8",
        kind="png",
    )

    print("QR code dibuat:", out)
    print("URL untuk HP  :", url)
    print("Pastikan HP tersambung ke Wi-Fi yang sama dengan laptop.")


if __name__ == "__main__":
    main()
