# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT
"""Rebuild fixtures/paper-annex-vii/de-paper-trade.json from the Eurostat bulk file.

Usage: python3 -I extract.py env_wastrdmp.csv.gz > de-paper-trade.json
"""
import csv
import gzip
import hashlib
import json
import sys

SHA256 = "a4a64f27771ad6cb5db3bd7c57c42f2719a132c2277529c2844e655a91517c77"
PARTNERS = {"INT_EU27_2020": "intra_eu", "EXT_EU27_2020": "extra_eu"}
FLOWS = {"IMP": "imports_t", "EXP": "exports_t"}

path = sys.argv[1]
with open(path, "rb") as handle:
    digest = hashlib.sha256(handle.read()).hexdigest()
if digest != SHA256:
    sys.exit(f"unexpected sha256 {digest}")

series = {name: {} for name in PARTNERS.values()}
with gzip.open(path, "rt", encoding="utf-8", newline="") as handle:
    for row in csv.DictReader(handle):
        if row["geo"] != "DE" or row["rawmat"] != "PAPER" or row["unit"] != "T" or row["freq"] != "A":
            continue
        if row["partner"] not in PARTNERS or int(row["TIME_PERIOD"]) < 2015:
            continue
        if row["OBS_FLAG"] or row["CONF_STATUS"] or not row["OBS_VALUE"]:
            sys.exit(f"flagged or empty cell, review before use: {row}")
        year = series[PARTNERS[row["partner"]]].setdefault(row["TIME_PERIOD"], {})
        key = FLOWS[row["stk_flow"]]
        if key in year:
            sys.exit(f"duplicate row: {row}")
        year[key] = int(row["OBS_VALUE"])

fixture = {
    "source": {
        "publisher": "Eurostat",
        "table": "ENV_WASTRDMP, Trade in waste by type of material and partner",
        "year": "2025 (series 2015-2025)",
        "url": "https://ec.europa.eu/eurostat/api/dissemination/sdmx/2.1/data/ENV_WASTRDMP/?format=SDMX-CSV&compressed=true&lang=en",
        "licence": "Eurostat free re-use, source must be acknowledged (https://ec.europa.eu/eurostat/web/main/help/copyright-notice)",
        "attribution": "Source: Eurostat, https://doi.org/10.2908/ENV_WASTRDMP, accessed 2026-12-23. Data filtered; Eurostat is not responsible for the modifications.",
        "retrieved": "2026-12-23",
        "source_sha256": digest,
        "changes": "Filtered to geo=DE, rawmat=PAPER, unit=T, partners INT_EU27_2020 and EXT_EU27_2020, years 2015-2025. No value changed.",
    },
    "unit": "t",
    "note": "National aggregates only. No partner country is available for German intra-EU flows in 2025.",
    "series": series,
}
json.dump(fixture, sys.stdout, ensure_ascii=False, indent=2, sort_keys=True)
sys.stdout.write("\n")
