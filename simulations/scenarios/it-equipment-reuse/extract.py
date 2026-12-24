# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT
"""Cut the small-IT extract used by this scenario out of the Eurostat bulk file.

usage: python3 -I extract.py <env_waseleeos.csv.gz> <output.json>
"""
import csv
import gzip
import hashlib
import json
import sys

OPERATIONS = ["MKT", "COL", "COL_HH", "COL_OTH", "TRT", "RCV", "RCY", "PRP_REU", "RCY_PRP_REU"]
YEARS = ["2022", "2023", "2024"]
DE_YEARS = ["2019", "2020", "2021"] + YEARS

raw, out = sys.argv[1], sys.argv[2]
with open(raw, "rb") as fh:
    sha = hashlib.sha256(fh.read()).hexdigest()

rows = []
with gzip.open(raw, "rt", encoding="utf-8", newline="") as fh:
    for r in csv.DictReader(fh):
        if r["waste"] != "EE_SITTE" or r["unit"] != "T" or r["wst_oper"] not in OPERATIONS:
            continue
        if r["TIME_PERIOD"] not in (DE_YEARS if r["geo"] == "DE" else YEARS) or r["OBS_VALUE"] == "":
            continue
        row = {"geo": r["geo"], "year": int(r["TIME_PERIOD"]), "operation": r["wst_oper"], "tonnes": float(r["OBS_VALUE"])}
        if r["OBS_FLAG"]:
            row["flag"] = r["OBS_FLAG"]
        rows.append(row)
rows.sort(key=lambda r: (r["geo"], r["year"], OPERATIONS.index(r["operation"])))

doc = {
    "source": {
        "name": "WEEE by waste management operations, open scope, six product categories",
        "publisher": "Eurostat",
        "table": "ENV_WASELEEOS",
        "year": "2024 (comparison years 2022-2023, Germany 2019-2024)",
        "url": "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/ENV_WASELEEOS/?format=SDMX-CSV&compressed=true&lang=en",
        "licence": "Eurostat free re-use, source must be acknowledged (https://ec.europa.eu/eurostat/web/main/help/copyright-notice)",
        "attribution": "Source: Eurostat, https://doi.org/10.2908/ENV_WASELEEOS, accessed 2026-12-23. Data filtered and modified; Eurostat is not responsible for the modifications.",
        "retrieved": "2026-12-23",
        "source_sha256": sha,
        "changes": "Kept waste=EE_SITTE (small IT and telecommunication equipment), unit=T, nine operations, 2022-2024 for every reporting area and 2019-2024 for DE. Empty cells dropped, flags kept, no value altered.",
    },
    "operations": {
        "MKT": "placed on the market",
        "COL": "collected (COL_HH + COL_OTH, parent of both)",
        "COL_HH": "collected from households",
        "COL_OTH": "collected from other sources",
        "TRT": "treated",
        "RCV": "recovered",
        "RCY": "recycled",
        "PRP_REU": "prepared for re-use",
        "RCY_PRP_REU": "recycled plus prepared for re-use (parent of RCY and PRP_REU)",
    },
    "flags": {"b": "break in time series", "d": "definition differs", "e": "estimated", "i": "value imputed by Eurostat or other receiving agency", "be": "break in time series, estimated"},
    "columns": ["geo", "year", "operation", "tonnes", "flag"],
    "rows": [[r["geo"], r["year"], r["operation"], int(r["tonnes"]) if r["tonnes"].is_integer() else r["tonnes"], r.get("flag", "")] for r in rows],
}
with open(out, "w", encoding="utf-8") as fh:
    head = {k: v for k, v in doc.items() if k != "rows"}
    text = json.dumps(head, ensure_ascii=False, indent=2)[:-2]
    fh.write(text + ',\n  "rows": [\n' + ",\n".join("    " + json.dumps(r) for r in doc["rows"]) + "\n  ]\n}\n")
