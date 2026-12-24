# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT
"""Raw statistics files -> small fixtures for the recyclables-exchange-nrw scenario.

Usage: python3 -I extract.py RAW_FILE [RAW_FILE ...]

Each raw file is recognised by its SHA-256, so the order does not matter and a
changed file is refused. Raw files are only parsed, never executed.
"""
import csv
import gzip
import hashlib
import io
import json
import pathlib
import re
import sys
import zipfile
from xml.etree import ElementTree

OUT = pathlib.Path(__file__).resolve().parents[2] / "fixtures" / "recyclables-exchange-nrw"
RETRIEVED = "2026-12-23"
EUROSTAT = "Eurostat free re-use, source must be acknowledged"

# AGS (German district key) -> NUTS 3 code (2024). Both lists are published in the same order.
AGS_NUTS = dict(zip(
    "05111 05112 05113 05114 05116 05117 05119 05120 05122 05124 05154 05158 05162 05166 05170 "
    "05314 05315 05316 05334 05358 05362 05366 05370 05374 05378 05382 "
    "05512 05513 05515 05554 05558 05562 05566 05570 "
    "05711 05754 05758 05762 05766 05770 05774 "
    "05911 05913 05914 05915 05916 05954 05958 05962 05966 05970 05974 05978".split(),
    "DEA11 DEA12 DEA13 DEA14 DEA15 DEA16 DEA17 DEA18 DEA19 DEA1A DEA1B DEA1C DEA1D DEA1E DEA1F "
    "DEA22 DEA23 DEA24 DEA2D DEA26 DEA27 DEA28 DEA29 DEA2A DEA2B DEA2C "
    "DEA31 DEA32 DEA33 DEA34 DEA35 DEA36 DEA37 DEA38 "
    "DEA41 DEA42 DEA43 DEA44 DEA45 DEA46 DEA47 "
    "DEA51 DEA52 DEA53 DEA54 DEA55 DEA56 DEA57 DEA58 DEA59 DEA5A DEA5B DEA5C".split(), strict=True))
assert len(AGS_NUTS) == 53


def number(text):
    text = text.strip()
    return None if text in ("-", ".", "") else int(text)


def supply(raw):
    rows = list(csv.reader(io.StringIO(raw.decode("cp1252")), delimiter=";"))
    columns = {"glass": (15, "Glas"), "lvp": (18, "LVP, Verbunde"), "paper": (22, "PPK"), "metals": (25, "Metalle"),
               "wood": (28, "Holz"), "plastics": (31, "Kunststoffe"), "textiles": (34, "Textilien")}
    for col, label in columns.values():
        # Header rows 7 and 8 (index) carry stream name and sub-column name; only "Insgesamt" is a parent total.
        assert rows[7][col] == label and rows[8][col] == "Insgesamt" and rows[9][col] == "t", (col, rows[7][col], rows[8][col])
    data = {r[1]: r for r in rows if len(r) == 59 and r[0] == "2025"}
    pick = lambda r: {m: number(r[c]) for m, (c, _) in columns.items()}
    districts = [{"ags": a, "name": data[a][2].strip(), "tonnes": pick(data[a])} for a in AGS_NUTS]
    assert data["05313"][3] == data["05354"][3] == data["05378"][3] == "-"
    assert pick(data["05315"]) == {"glass": 18355, "lvp": 27551, "paper": 46327, "metals": 2106, "wood": 15142, "plastics": 9774, "textiles": None}
    return "supply-2025.json", {
        "source": {
            "publisher": "IT.NRW (Landesdatenbank NRW)", "table": "32121-02i", "year": "2025",
            "url": "https://www.landesdatenbank.nrw.de/ldbnrwws/downloader/00/tables/32121-02i_00.csv",
            "licence": "dl-de/by-2-0",
            "attribution": "© IT.NRW, Düsseldorf, 2026; dl-de/by-2-0 (www.govdata.de/dl-de/by-2-0); table 32121-02i, https://www.landesdatenbank.nrw.de/ldbnrwws/downloader/00/tables/32121-02i_00.csv; data changed (filtered)",
            "changes": "Year 2025 only; seven separately collected streams, 'Insgesamt' column of each (no child columns); 53 districts, the two old Aachen keys 05313 and 05354 dropped because 05334 contains them. '-' kept as null.",
        },
        "note": "05374 Oberbergischer Kreis contains 05378 Rheinisch-Bergischer Kreis (collected jointly). null means nothing reported, not a measured zero.",
        "nrw_total": pick(data["05"]), "districts": districts}


def nodes(raw):
    z = zipfile.ZipFile(io.BytesIO(raw))
    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    shared = ["".join(t.text or "" for t in si.iter(ns + "t")) for si in ElementTree.fromstring(z.read("xl/sharedStrings.xml"))]
    out = []
    for row in ElementTree.fromstring(z.read("xl/worksheets/sheet2.xml")).iter(ns + "row"):
        cell = {}
        for c in row.iter(ns + "c"):
            v = c.find(ns + "v")
            if v is not None:
                cell[re.sub(r"\d", "", c.get("r"))] = shared[int(v.text)] if c.get("t") == "s" else v.text
        if cell.get("A") == "60" and cell.get("C") == "05":
            ags = cell["C"] + cell["D"] + cell["E"] + cell["G"]
            assert len(ags) == 8 and ags[:5] in AGS_NUTS, ags
            out.append([ags, cell["H"], int(cell["J"]), float(cell["O"].replace(",", ".")), float(cell["P"].replace(",", "."))])
    assert len(out) == 396 and next(r for r in out if r[0] == "05315000")[2] == 1025523
    return "municipalities.json", {
        "source": {
            "publisher": "Statistisches Bundesamt (Destatis)", "table": "Gemeindeverzeichnis, 3. Quartal 2026 (AuszugGV3QAktuell.xlsx)",
            "year": "boundaries 2026-09-30, population 2025-12-31, coordinates 2024-12-31",
            "url": "https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/Administrativ/Archiv/GVAuszugQ/AuszugGV3QAktuell.html",
            "licence": "Reproduction and distribution allowed with source (notice in the file)",
            "attribution": "© Statistisches Bundesamt (Destatis), 2026; Gemeindeverzeichnis, Gebietsstand 30.09.2026 (3. Quartal); Vervielfältigung und Verbreitung, auch auszugsweise, mit Quellenangabe gestattet; https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/Administrativ/Archiv/GVAuszugQ/AuszugGV3QAktuell.html",
            "changes": "Extract: Satzart 60, Land 05 (396 municipalities), five columns, values unaltered. District centroids are computed in scenario.mjs, not stored here.",
        },
        "columns": ["ags", "name", "population", "lon", "lat"], "municipalities": out}


def eurostat(raw, keep):
    return [r for r in csv.DictReader(io.StringIO(gzip.decompress(raw).decode("utf-8"))) if keep(r)]


def eurostat_source(code, year, changes):
    return {"publisher": "Eurostat", "table": code, "year": year, "url": f"https://doi.org/10.2908/{code}", "licence": EUROSTAT,
            "attribution": f"Source: Eurostat, https://doi.org/10.2908/{code}, accessed 2026-12-23. Data filtered and modified; Eurostat is not responsible for the modifications.",
            "changes": changes}


def absorption(raw):
    rows = eurostat(raw, lambda r: r["nst07"] == "GT14" and r["unit"] == "THS_T" and r["geo"].startswith("DEA") and r["TIME_PERIOD"] in ("2024", "2025"))
    value = {(r["geo"], r["TIME_PERIOD"]): int(r["OBS_VALUE"]) for r in rows}
    districts = [{"ags": a, "nuts3": n, "2024": value[n, "2024"], "2025": value[n, "2025"]} for a, n in AGS_NUTS.items()]
    for y in ("2024", "2025"):
        assert abs(sum(d[y] for d in districts) - value["DEA", y]) <= 3
    return "gt14-unloaded.json", {
        "source": eurostat_source("ROAD_GO_NA_RU3G", "2024 and 2025", "GT14 only (secondary raw materials; municipal and other wastes), 5-character NRW codes, thousand tonnes unloaded; NUTS codes joined to AGS."),
        "unit": "thousand tonnes", "nrw_total": {y: value["DEA", y] for y in ("2024", "2025")}, "districts": districts}


def prices_cei(raw):
    rows = eurostat(raw, lambda r: r["freq"] == "A" and r["TIME_PERIOD"] == "2025" and r["unit"] == "EUR_T")
    table = {}
    for r in rows:
        table.setdefault(r["rawmat"], {})[r["stk_flow"]] = float(r["OBS_VALUE"])
    assert (table["PLAST"]["TOTAL"], table["PAPER"]["TOTAL"], table["GLAS"]["TOTAL"]) == (307.93, 154.18, 88.18)
    return "prices-cei-srm040.json", {
        "source": eurostat_source("CEI_SRM040", "2025", "Annual 2025, EUR per tonne, EU27; all four trade directions kept."),
        "unit": "EUR/t (trade unit value, not a quoted market price)", "eur_per_t": table}


def prices_trade(raw):
    rows = eurostat(raw, lambda r: r["TIME_PERIOD"] == "2025" and r["geo"] == "EU27_2020" and r["partner"] == "INT_EU27_2020" and r["rawmat"] in ("MT_FER", "TEXT", "WD"))
    table = {}
    for r in rows:
        table.setdefault(r["rawmat"], {}).setdefault(r["stk_flow"], {})[{"T": "tonnes", "THS_EUR": "thousand_eur"}[r["unit"]]] = float(r["OBS_VALUE"])
    assert round(table["MT_FER"]["EXP"]["thousand_eur"] * 1000 / table["MT_FER"]["EXP"]["tonnes"]) == 407
    return "prices-env-wastrdmp.json", {
        "source": eurostat_source("ENV_WASTRDMP", "2025", "EU27 reporting, intra-EU partner, ferrous metal, textile and wood waste, export and import side. EUR/t is derived in scenario.mjs."),
        "trade": table}


def distance(raw):
    rows = eurostat(raw, lambda r: r["nst07"] == "GT14" and r["geo"] == "DE" and r["TIME_PERIOD"] == "2025" and r["unit"] in ("THS_T", "MIO_TKM"))
    table = {}
    for r in rows:
        table.setdefault(r["distance"], {})[r["unit"].lower()] = int(r["OBS_VALUE"]) if r["OBS_VALUE"] else None
    assert table["TOTAL"] == {"ths_t": 233087, "mio_tkm": 16589}
    return "gt14-distance-de.json", {
        "source": eurostat_source("ROAD_GO_TA_DCTG", "2025", "GT14, Germany, 2025, thousand tonnes and million tonne-km per distance class."),
        "by_distance_class": table}


def emissions(_raw):
    # The PDF table is not parsed: four values are transcribed and tied to the file by its hash.
    return "uba-freight-2024.json", {
        "source": {
            "publisher": "Umweltbundesamt (UBA)", "table": "Vergleich der durchschnittlichen Emissionen einzelner Verkehrsmittel im Güterverkehr in Deutschland (TREMOD 6.71B)", "year": "2024",
            "url": "https://www.umweltbundesamt.de/themen/verkehr/emissionsdaten",
            "licence": "UBA terms for data under § 12a EGovG: re-use and modification allowed with attribution (numeric values only)",
            "attribution": "Quelle: Umweltbundesamt, TREMOD 6.71B (10/2025), Bezugsjahr 2024; https://www.umweltbundesamt.de/themen/verkehr/emissionsdaten; Werte übernommen/umgerechnet",
            "changes": "Three truck classes and rail transcribed by hand from the PDF table; the PDF itself is not redistributed.",
        },
        "unit": "g CO2e per tonne-km (AR5, including energy supply)",
        "g_co2e_per_tkm": {"articulated_truck": 101, "truck_over_12t": 250, "all_trucks": 118, "rail": 14}}


KNOWN = {
    "586d27ac5939470b8154e48d1d209966a223e3dc8334e4ac1bd128a5046b8678": supply,
    "45e979afe2e4354758e52f7b5b0c2a8167dd9db4a13585cec6acf17211f3b5f3": nodes,
    "e107d80f71ca7270a4c0f0cecd249f2548b68fe7a54cd6d2530ba49d9209d2d6": absorption,
    "47482ae40ccf1378e30ccbcca45dbbb56d40ff7f0e2fc5c37d84265bbdfc6aa3": prices_cei,
    "a4a64f27771ad6cb5db3bd7c57c42f2719a132c2277529c2844e655a91517c77": prices_trade,
    "2a54e8fd9a995d86e97eeda2ac790fcd47484acb4fe0d9fc4329eb648f21d519": distance,
    "a9e2276734489923092a7b0cabcecf0707c72846a0a428d68bc49e0b46b7b53f": emissions,
}

if len(sys.argv) < 2:
    sys.exit(__doc__)
OUT.mkdir(parents=True, exist_ok=True)
for arg in sys.argv[1:]:
    raw = pathlib.Path(arg).read_bytes()
    sha = hashlib.sha256(raw).hexdigest()
    if sha not in KNOWN:
        sys.exit(f"{arg}: unknown file (sha256 {sha})")
    name, fixture = KNOWN[sha](raw)
    fixture["source"].update(retrieved=RETRIEVED, source_sha256=sha)
    text = json.dumps(fixture, ensure_ascii=False, indent=None, separators=(",", ":"))
    text = text.replace('],["', '],\n["').replace('},{"ags"', '},\n{"ags"') + "\n"
    assert len(text.encode()) <= 60_000, name
    (OUT / name).write_text(text, encoding="utf-8")
    print(f"{name}: {len(text.encode())} bytes")
