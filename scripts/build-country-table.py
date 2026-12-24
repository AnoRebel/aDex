#!/usr/bin/env python3
"""Build internal/services/geoip/country/countries.bin.gz.

    scripts/build-country-table.py IPV4.csv IPV6.csv COUNTRIES.geojson

IPV4.csv, IPV6.csv: "start,end,code" files of the npm package
@ip-location-db/geo-whois-asn-country (CC0-1.0).
COUNTRIES.geojson: ne_50m_admin_0_countries from Natural Earth (public domain).
Run it again now and then: address ranges change hands.
"""
import csv
import gzip
import ipaddress
import json
import struct
import sys
from pathlib import Path

OUT = Path(__file__).parent.parent / "internal/services/geoip/country/countries.bin.gz"


def ranges(path, index, shift):
    """Sorted (start, place index), neighbours merged, gaps marked 0."""
    out, expected = [], 0
    with open(path, newline="") as f:
        rows = sorted(
            (int(ipaddress.ip_address(a)) >> shift, int(ipaddress.ip_address(b)) >> shift, index.get(c, 0))
            for a, b, c in csv.reader(f)
        )
    for start, end, place in rows:
        if start < expected:  # several ranges inside one /64: the first wins
            if end < expected:
                continue
            start = expected
        if start > expected and (not out or out[-1][1] != 0):
            out.append((expected, 0))
        if not out or out[-1][1] != place:
            out.append((start, place))
        expected = end + 1
    if expected < 1 << (32 if shift == 0 else 64):
        out.append((expected, 0))
    return out


def main(v4_csv, v6_csv, geojson):
    places = {}
    for feature in json.load(open(geojson))["features"]:
        p = feature["properties"]
        if len(p["ISO_A2_EH"]) == 2:
            places.setdefault(p["ISO_A2_EH"], (p["LABEL_Y"], p["LABEL_X"]))
    codes = sorted(places)
    if len(codes) > 255:
        sys.exit("more than 255 places: the index no longer fits in a byte")
    index = {code: i + 1 for i, code in enumerate(codes)}
    v4, v6 = ranges(v4_csv, index, 0), ranges(v6_csv, index, 64)
    data = struct.pack("<3I", len(codes), len(v4), len(v6))
    data += b"".join(struct.pack("<2sff", c.encode(), *places[c]) for c in codes)
    data += struct.pack(f"<{len(v4)}I", *(s for s, _ in v4)) + bytes(p for _, p in v4)
    data += struct.pack(f"<{len(v6)}Q", *(s for s, _ in v6)) + bytes(p for _, p in v6)
    OUT.write_bytes(gzip.compress(data, 9, mtime=0))
    print(f"{len(codes)} places, {len(v4)} IPv4 and {len(v6)} IPv6 ranges, {OUT.stat().st_size} bytes")


if __name__ == "__main__":
    main(*sys.argv[1:])
