# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT
"""Raw statistics CSV -> small fixture for the construction-loop scenario.

Usage: python3 -I extract.py <raw.csv> <fixture-dir>

The table is recognised from its header line and the file must match the pinned
sha256, so each fixture can be reproduced byte for byte from the published file.
The raw file is only parsed, never executed.
"""
import csv
import hashlib
import io
import json
import re
import sys
from pathlib import Path

DESTATIS = "Statistisches Bundesamt (Destatis)"
REGIO = "Statistische Ämter des Bundes und der Länder (Regionaldatenbank Deutschland)"
LICENCE = "dl-de/by-2-0 (https://www.govdata.de/dl-de/by-2-0)"
GENESIS = "https://genesis.destatis.de/genesisWS/downloads/00/tables/"
REGIO_URL = "https://www.regionalstatistik.de/genesisws/downloader/00/tables/"

TABLES = {
    "31141-0006": {
        "fixture": "removals-2025.json", "publisher": DESTATIS, "year": 2025,
        "url": GENESIS + "31141-0006_00.csv", "stand": "10.06.2026",
        "sha256": "ff9c96bf0476307f85f819c20ffb5ba00dd47afe7c53816cd270e143ee447284",
        "attribution": "© Statistisches Bundesamt (Destatis), 2026; dl-de/by-2-0 (www.govdata.de/dl-de/by-2-0); table 31141-0006; data changed",
        "changes": "Kept the four top-level owner groups only (the five sub-groups of 'Unternehmen' are dropped, they repeat their parent). '-' (nil) became 0; '.' (suppressed) became null. Column names translated.",
    },
    "31111-01-02-4": {
        "fixture": "permits-2025.json", "publisher": REGIO, "year": 2025,
        "url": REGIO_URL + "31111-01-02-4_00.csv", "stand": "17.12.2026",
        "sha256": "6268bbb5c28dd514b85f6701bd71ed1fb93f9d1065125167778edc1a47a57516",
        "attribution": "© Statistische Ämter des Bundes und der Länder, Deutschland, 2026; dl-de/by-2-0 (www.govdata.de/dl-de/by-2-0); table 31111-01-02-4; data changed",
        "changes": "Kept Germany and the 16 Länder; dropped all Kreis rows. Decimal commas converted, column names translated.",
    },
    "31121-01-02-4": {
        "fixture": "completions-2023.json", "publisher": REGIO, "year": 2023,
        "url": REGIO_URL + "31121-01-02-4_00.csv", "stand": "27.11.2024",
        "sha256": "71836c2ad9d9040828dd24d9e2c2ebd86d973931aeab677ea0effd2a647ad738",
        "attribution": "© Statistische Ämter des Bundes und der Länder, Deutschland, 2024; dl-de/by-2-0 (www.govdata.de/dl-de/by-2-0); table 31121-01-02-4; data changed",
        "changes": "Kept Germany and the 16 Länder; dropped all Kreis rows. Decimal commas converted, column names translated.",
    },
    "32141-0002": {
        "fixture": "mineral-processing-ewc-2024.json", "publisher": DESTATIS, "year": 2024,
        "url": GENESIS + "32141-0002_00.csv", "stand": "10.06.2026",
        "sha256": "223c70d6566c6e95dce55d8ddb919f1d26930f54d38d1260beaad57e6b731d5f",
        "attribution": "© Statistisches Bundesamt (Destatis), 2026; dl-de/by-2-0 (www.govdata.de/dl-de/by-2-0); table 32141-0002; data changed",
        "changes": "Kept rows with a reported input or output. Dropped EAV-99 (hazardous total, already contained in the chapters). Chapter rows and sub-codes are kept in separate lists. '-' became 0. Decimal commas converted.",
    },
    "32141-0004": {
        "fixture": "mineral-processing-laender-2024.json", "publisher": DESTATIS, "year": 2024,
        "url": GENESIS + "32141-0004_00.csv", "stand": "10.06.2026",
        "sha256": "ab303b2438ec2873e3d6b335b49529f7129cf135ff16281b482b6fd9dce7d465",
        "attribution": "© Statistisches Bundesamt (Destatis), 2026; dl-de/by-2-0 (www.govdata.de/dl-de/by-2-0); table 32141-0004; data changed",
        "changes": "Kept plants, input and output of the rubble-processing plants; dropped the capacity and asphalt-plant columns. Decimal commas converted.",
    },
}

OWNERS = {
    "Öffentliche Eigentümer": "public",
    "Unternehmen": "companies",
    "Private Haushalte": "private-households",
    "Organisationen ohne Erwerbszweck": "non-profit",
}


def num(cell):
    """'-' is nil, '.' is suppressed, '1,5' is 1.5."""
    cell = cell.strip()
    if cell == "-":
        return 0
    if cell == ".":
        return None
    value = float(cell.replace(",", "."))
    return int(value) if value == int(value) else value


def removals(rows):
    return {"rows": [
        {"land": r[1], "building": {"Wohngebäude": "residential", "Nichtwohngebäude": "non-residential"}[r[2]],
         "owner": OWNERS[r[3]], "buildings": num(r[4]), "usable_1000m2": num(r[5]), "living_1000m2": num(r[6]), "dwellings": num(r[7])}
        for r in rows if r[3] in OWNERS]}


def new_housing(rows):
    keep = [r for r in rows if r[1] == "DG" or re.fullmatch(r"\d{2}", r[1])]
    return {"rows": [
        {"ags": r[1], "land": r[2].strip(), "buildings": num(r[3]), "buildings_1_dwelling": num(r[4]), "buildings_2_dwellings": num(r[5]),
         "buildings_3plus_dwellings": num(r[6]), "dwellings": num(r[7]), "dwellings_in_3plus": num(r[10]), "living_1000m2": num(r[11])}
        for r in keep]}


def processing_ewc(rows):
    chapters, codes = [], []
    for r in rows:
        key = r[1].removeprefix("EAV-")
        if key.startswith("99"):
            continue
        item = {"label_de": r[2].strip(), "input_kt": num(r[4]), "output_kt": num(r[6])}
        if not item["input_kt"] and not item["output_kt"]:
            continue
        if len(key) == 2:
            chapters.append({"chapter": key, **item})
        else:
            code, hazard = key.split("-")
            codes.append({"code": code, "hazardous": hazard == "G", **item})
    return {"chapters": chapters, "codes": codes}


def processing_laender(rows):
    return {"rows": [{"land": "Deutschland" if r[1] == "Insgesamt" else r[1], "plants": num(r[2]), "input_kt": num(r[3]), "output_kt": num(r[6])} for r in rows]}


PARSERS = {"31141-0006": removals, "31111-01-02-4": new_housing, "31121-01-02-4": new_housing,
           "32141-0002": processing_ewc, "32141-0004": processing_laender}


def main(raw_path, out_dir):
    data = Path(raw_path).read_bytes()
    text = data.decode("cp1252")
    table = re.match(r"(?:GENESIS-)?Tabelle:\s*([0-9-]+)", text).group(1)
    meta = TABLES[table]
    digest = hashlib.sha256(data).hexdigest()
    if digest != meta["sha256"]:
        sys.exit(f"{raw_path}: sha256 {digest} is not the pinned {meta['sha256']}")
    rows = [r for r in csv.reader(io.StringIO(text), delimiter=";") if re.fullmatch(r"\d{4}", r[0] if r else "")]
    if {r[0] for r in rows} != {str(meta["year"])}:
        sys.exit(f"{raw_path}: unexpected years")
    source = {"publisher": meta["publisher"], "table": table, "year": meta["year"], "url": meta["url"], "licence": LICENCE,
              "attribution": meta["attribution"], "retrieved": "2026-12-23", "table_status": meta["stand"],
              "source_sha256": digest, "changes": meta["changes"]}
    body = PARSERS[table](rows)
    # One record per line keeps the diff readable and the file small.
    out = ["{", ' "source": ' + json.dumps(source, ensure_ascii=False, indent=2).replace("\n", "\n ") + ","]
    for i, (key, items) in enumerate(body.items()):
        out.append(f' "{key}": [')
        out.append(",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in items))
        out.append(" ]" + ("," if i < len(body) - 1 else ""))
    out.append("}")
    target = Path(out_dir) / meta["fixture"]
    target.write_text("\n".join(out) + "\n", encoding="utf-8")
    print(target, target.stat().st_size, "bytes")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
