"""Decode every QR in public/qr with OpenCV (not the library that made them) and check the PromptPay fields and CRC.

Run:  python3 tests/verify_qr.py      Needs: pip install opencv-python
"""
import json, os, sys
import cv2
QR_DIR = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'qr')
EXPECTED_PHONE = "0066" + "0614033216"[1:]
payloads = json.load(open(f"{QR_DIR}/payloads.json"))

def crc16(data):
    crc = 0xFFFF
    for b in data.encode('ascii'):
        crc ^= b << 8
        for _ in range(8):
            crc = ((crc << 1) ^ 0x1021) if crc & 0x8000 else (crc << 1)
            crc &= 0xFFFF
    return f"{crc:04X}"

def tlv(s):
    out, i = {}, 0
    while i < len(s):
        tag, n = s[i:i+2], int(s[i+2:i+4]); out[tag] = s[i+4:i+4+n]; i += 4 + n
    return out

det = cv2.QRCodeDetector(); ok = True
for amount, expected in payloads.items():
    decoded, _, _ = det.detectAndDecode(cv2.imread(f"{QR_DIR}/{amount}.png"))
    t = tlv(decoded); m = tlv(t.get("29", ""))
    checks = {
        "payload": decoded == expected,
        "app id": m.get("00") == "A000000677010111",
        "phone": m.get("01") == EXPECTED_PHONE,
        "THB": t.get("53") == "764",
        "TH": t.get("58") == "TH",
        "amount": (t.get("54") is None) if amount == "0" else float(t.get("54", "nan")) == float(amount),
        "flag": t.get("01") == ("11" if amount == "0" else "12"),
        "crc": t.get("63") == crc16(decoded[:-4]),
    }
    good = all(checks.values()); ok &= good
    print(("PASS" if good else "FAIL"), f"amount={amount:>6}", "" if good else [k for k, v in checks.items() if not v])
sys.exit(0 if ok else 1)
