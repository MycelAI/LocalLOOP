# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT
"""Official MaStR export -> yearly counts of battery storage units.

  python3 -I extract.py list  <export.zip>                 member names and sizes
  python3 -I extract.py fetch <new-dir>                    copy only the needed members (HTTP ranges)
  python3 -I extract.py build <export.zip> <fixture.json>  count and write the fixture

The export has 3.4 GB. "fetch" reads the directory of the remote zip and then one
member after the other, and writes them at their original position into a sparse
file, so "build" accepts that file and the complete export alike. "build" streams
the members, keeps counts only and never writes a record. No XML parser is used,
so nothing is expanded; a file with a DOCTYPE or ENTITY declaration is refused.
"""
import codecs
import collections
import hashlib
import json
import re
import sys
import time
import urllib.request
import zipfile
import zlib
from pathlib import Path

EXPORT = "Gesamtdatenexport_20261223_26.2.zip"
EXPORT_DATE = "2026-12-23"
RETRIEVED = "2026-12-24"
URL = "https://download.marktstammdatenregister.de/" + EXPORT
EXPORT_BYTES = 3375379418
CLIENT = {"User-Agent": "open-data-aggregator/1.0"}
CATALOGUE = "Katalogwerte.xml"
UNITS = re.compile(r"EinheitenStromSpeicher(?:_(\d+))?\.xml")
PAUSE_S = 2
CHUNK = 1 << 20
# Codes used below; "build" checks them against the catalogue inside the export.
CODES = {"524": "Batterie", "35": "In Betrieb", "38": "Endgültig stillgelegt"}
PLACES = {"munich": "09162000", "berlin": "11000000", "hamburg": "02000000", "cologne": "05315000", "leipzig": "14713000", "germany": None}
YEARS = range(2008, 2027)
EARLY = range(2008, 2014)  # one group: single early years would describe single units


def wanted(z):
    units = sorted((i for i in z.infolist() if UNITS.fullmatch(i.filename)), key=lambda i: int(UNITS.fullmatch(i.filename)[1] or 0))
    if not units:
        sys.exit("no EinheitenStromSpeicher members found")
    return [z.getinfo(CATALOGUE), *units]


def get(first, last):
    request = urllib.request.Request(URL, headers={**CLIENT, "Range": f"bytes={first}-{last}"})
    answer = urllib.request.urlopen(request, timeout=120)
    if answer.status != 206 or answer.headers["Content-Range"] != f"bytes {first}-{last}/{EXPORT_BYTES}":
        sys.exit(f"unexpected answer {answer.status} {answer.headers['Content-Range']}")
    return answer


def fetch(folder):
    folder = Path(folder)
    folder.mkdir(parents=True)  # must be new
    path = folder / EXPORT
    with open(path, "wb") as out:
        out.truncate(EXPORT_BYTES)

        def copy(first, last):
            out.seek(first)
            with get(first, last) as answer:
                while block := answer.read(CHUNK):
                    out.write(block)
            if out.tell() != last + 1:
                sys.exit("transfer ended early")
            out.flush()
            time.sleep(PAUSE_S)

        directory = 1 << 20
        copy(EXPORT_BYTES - directory, EXPORT_BYTES - 1)
        with zipfile.ZipFile(path) as z:
            starts = sorted([i.header_offset for i in z.infolist()] + [z.start_dir])
            members = wanted(z)
        total = sum(i.compress_size for i in members)
        print(len(members), "members,", round(total / 1e6), "MB compressed", flush=True)
        if total > 1.5e9:
            sys.exit("more than expected, stopped")
        for i in members:
            copy(i.header_offset, next(s for s in starts if s > i.header_offset) - 1)
            print(i.filename, i.compress_size, flush=True)
    print(path)


def blocks(z, info, record):
    """Decoded text of one member in blocks; fills the record with size, CRC-32 and sha256."""
    sha, crc, size, decoder = hashlib.sha256(), 0, 0, None
    with z.open(info) as member:  # zipfile also checks the CRC-32
        while raw := member.read(CHUNK * 4):
            sha.update(raw)
            crc = zlib.crc32(raw, crc)
            size += len(raw)
            if decoder is None:
                decoder = codecs.getincrementaldecoder("utf-16" if raw[:2] in (b"\xff\xfe", b"\xfe\xff") else "utf-8-sig")()
            yield decoder.decode(raw)
        yield decoder.decode(b"", True)
    record.append({"name": info.filename, "bytes": size, "compressed_bytes": info.compress_size, "crc32": f"{crc:08x}", "sha256": sha.hexdigest()})


def tag(name):
    return re.compile(f"<{name}>([^<]*)</{name}>")


def build(zip_path, out_path):
    members = []
    by_year = {k: collections.Counter() for k in PLACES}
    total = collections.Counter()
    decommissioned = records = 0
    status, technology, ags, start, ident = map(tag, ("EinheitBetriebsstatus", "Technologie", "Gemeindeschluessel", "Inbetriebnahmedatum", "EinheitMastrNummer"))
    first = lambda pattern, text: (pattern.search(text) or [None, ""])[1]
    of_ags = {v: k for k, v in PLACES.items() if v}
    seen = set()
    with zipfile.ZipFile(zip_path) as z:
        catalogue, *units = wanted(z)
        text = "".join(blocks(z, catalogue, members))
        names = dict(re.findall(r"<Id>(\d+)</Id>.*?<Wert>([^<]*)</Wert>", text, re.S))
        for code, name in CODES.items():
            if names.get(code) != name:
                sys.exit(f"catalogue: {code} is {names.get(code)!r}, not {name!r}")
        for info in units:
            rest = ""
            for text in blocks(z, info, members):
                rest += text
                *complete, rest = rest.split("</EinheitStromSpeicher>")
                for r in complete:
                    if "<!" in r:
                        sys.exit(f"{info.filename}: unexpected declaration")
                    records += 1
                    number = first(ident, r)
                    if not number or number in seen:
                        sys.exit(f"{info.filename}: missing or repeated unit number")
                    seen.add(number)
                    if first(technology, r) != "524":
                        continue
                    state = first(status, r)
                    decommissioned += state == "38"
                    if state != "35":
                        continue
                    year = first(start, r)[:4]
                    for place in ("germany", of_ags.get(first(ags, r))):
                        if place:
                            total[place] += 1
                            by_year[place][int(year) if year.isdigit() else None] += 1
            if "<EinheitStromSpeicher>" in rest:
                sys.exit(f"{info.filename}: incomplete record")
            print(info.filename, records, flush=True)

    places = {}
    for place, code in PLACES.items():
        inside = {f"{EARLY[0]}-{EARLY[-1]}": sum(by_year[place][y] for y in EARLY), **{str(y): by_year[place][y] for y in YEARS if y not in EARLY}}
        places[place] = {"ags": code, "units_in_operation": total[place], "units_by_commissioning_year": inside, "units_outside_2008_2026": total[place] - sum(inside.values())}
    listing = "".join(f"{m['sha256']}  {m['name']}\n" for m in members)
    fixture = {
        "source": {
            "name": "Battery storage units in operation, by municipality and commissioning year",
            "publisher": "Bundesnetzagentur",
            "table": f"Marktstammdatenregister, Gesamtdatenexport of {EXPORT_DATE}, files EinheitenStromSpeicher",
            "year": f"register state {EXPORT_DATE}",
            "url": "https://www.marktstammdatenregister.de/MaStR/Datendownload",
            "licence": "dl-de/by-2-0",
            "attribution": "Bundesnetzagentur, Marktstammdatenregister, Gesamtdatenexport 23.12.2026; dl-de/by-2-0 (www.govdata.de/dl-de/by-2-0); https://www.marktstammdatenregister.de/MaStR/Datendownload; Daten aggregiert",
            "retrieved": RETRIEVED,
            "source_sha256": hashlib.sha256(listing.encode()).hexdigest(),
            "source_sha256_note": "sha256 of the lines '<sha256>  <member name>' for the members listed under export.members, in that order, each line ending with a line feed. The hashes are those of the unpacked members.",
            "changes": "Aggregated to counts. Filter: Technologie = Batterie (524), EinheitBetriebsstatus = In Betrieb (35), by Gemeindeschluessel; year of Inbetriebnahmedatum. The years 2008-2013 are one group, because a single year could describe a single unit. Units with no year or a year outside 2008-2026, some of them implausible, are counted separately.",
        },
        "export": {"file": EXPORT, "date": EXPORT_DATE, "download": URL, "bytes": EXPORT_BYTES, "note": "Only the members below were read, not the whole file. The daily export is replaced; quarterly exports stay on the download page.", "storage_records_read": records, "members": members},
        "places": places,
        "context_not_used_in_model": {
            "units_permanently_decommissioned_germany": decommissioned,
            "note": "Battery units with status Endgültig stillgelegt. Includes replacements and register corrections; not a measure of service life and not used to set it.",
        },
    }
    with open(out_path, "w", encoding="utf-8") as fh:
        json.dump(fixture, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


if __name__ == "__main__":
    command, *args = sys.argv[1:]
    if command == "list":
        with zipfile.ZipFile(args[0]) as archive:
            for entry in wanted(archive):
                print(entry.filename, entry.file_size, entry.compress_size, f"{entry.CRC:08x}")
    else:
        {"fetch": fetch, "build": build}[command](*args)
