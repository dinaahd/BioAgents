import csv
import json
import os
from collections import defaultdict, Counter

# ============================================================
# CONFIGURATION
# ============================================================

FAERS_DIR = r"C:\Users\DELL\Downloads\faers_ascii_2026q2\ASCII"

DRUG_FILE = os.path.join(FAERS_DIR, "DRUG26Q2.txt")
REAC_FILE = os.path.join(FAERS_DIR, "REAC26Q2.txt")

OUTPUT_DIR = os.path.join(os.path.dirname(__file__), "data")
OUTPUT_FILE = os.path.join(OUTPUT_DIR, "faers_safety_index.json")

os.makedirs(OUTPUT_DIR, exist_ok=True)


# ============================================================
# STEP 1 — READ DRUG FILE
# ============================================================

print("=" * 60)
print("FAERS SAFETY INDEX BUILDER")
print("=" * 60)

print("\n[1/3] Reading drug records...")

# primaryid -> set of normalized drug names
report_drugs = defaultdict(set)

drug_rows = 0

with open(
    DRUG_FILE,
    "r",
    encoding="utf-8",
    errors="replace",
    newline=""
) as f:

    reader = csv.DictReader(
        f,
        delimiter="$"
    )

    for row in reader:

        drug_rows += 1

        primaryid = (
            row.get("primaryid") or ""
        ).strip()

        drugname = (
            row.get("drugname") or ""
        ).strip()

        if not primaryid or not drugname:
            continue

        # Normalize drug name
        drugname = " ".join(
            drugname.upper().split()
        )

        report_drugs[primaryid].add(
            drugname
        )

        if drug_rows % 500000 == 0:
            print(
                f"  Processed {drug_rows:,} drug rows..."
            )

print(
    f"Drug rows processed: {drug_rows:,}"
)

print(
    f"Unique reports containing drug records: "
    f"{len(report_drugs):,}"
)


# ============================================================
# STEP 2 — READ REACTION FILE
# ============================================================

print("\n[2/3] Reading adverse reactions...")

# drug name -> reaction -> set(primaryid)
#
# We keep primary IDs temporarily so that the same reaction
# reported multiple times within one case isn't incorrectly
# counted multiple times.

drug_reaction_reports = defaultdict(
    lambda: defaultdict(set)
)

reaction_rows = 0

with open(
    REAC_FILE,
    "r",
    encoding="utf-8",
    errors="replace",
    newline=""
) as f:

    reader = csv.DictReader(
        f,
        delimiter="$"
    )

    for row in reader:

        reaction_rows += 1

        primaryid = (
            row.get("primaryid") or ""
        ).strip()

        reaction = (
            row.get("pt") or ""
        ).strip()

        if not primaryid or not reaction:
            continue

        reaction = " ".join(
            reaction.upper().split()
        )

        drugs = report_drugs.get(
            primaryid,
            []
        )

        for drug in drugs:

            drug_reaction_reports[
                drug
            ][reaction].add(
                primaryid
            )

        if reaction_rows % 500000 == 0:
            print(
                f"  Processed {reaction_rows:,} "
                f"reaction rows..."
            )

print(
    f"Reaction rows processed: "
    f"{reaction_rows:,}"
)

print(
    f"Drugs with reaction information: "
    f"{len(drug_reaction_reports):,}"
)


# ============================================================
# STEP 3 — BUILD COMPACT INDEX
# ============================================================

print("\n[3/3] Building compact safety index...")

safety_index = {}

for drug, reactions in drug_reaction_reports.items():

    # Calculate number of unique FAERS reports associated
    # with this drug.
    all_reports = set()

    reaction_counts = []

    for reaction, report_ids in reactions.items():

        all_reports.update(
            report_ids
        )

        reaction_counts.append(
            {
                "term": reaction,
                "count": len(report_ids)
            }
        )

    # Sort reactions by number of reports
    reaction_counts.sort(
        key=lambda x: x["count"],
        reverse=True
    )

    report_count = len(
        all_reports
    )

    # --------------------------------------------------------
    # Prototype signal classification
    #
    # IMPORTANT:
    # This is NOT a pharmacovigilance disproportionality
    # analysis. It is only a demonstration ranking based
    # on the number of unique reports.
    # --------------------------------------------------------

    if report_count >= 10000:
        signal = "High"

    elif report_count >= 1000:
        signal = "Moderate"

    elif report_count > 0:
        signal = "Low"

    else:
        signal = "Unknown"

    safety_index[drug] = {
        "drug": drug,
        "reportCount": report_count,
        "reactions": reaction_counts[:20],
        "signal": signal,
        "source": "FAERS",
        "period": "2026 Q2",
        "interpretation": (
            "This represents reported adverse-event "
            "data in FAERS. It does not establish "
            "causality, incidence, or clinical risk."
        )
    }


# ============================================================
# SAVE
# ============================================================

print("\nSaving index...")

with open(
    OUTPUT_FILE,
    "w",
    encoding="utf-8"
) as f:

    json.dump(
        safety_index,
        f,
        indent=2
    )

print("\n" + "=" * 60)
print("DONE")
print("=" * 60)

print(
    f"\nDrugs indexed: "
    f"{len(safety_index):,}"
)

print(
    f"Output:\n{OUTPUT_FILE}"
)

print(
    "\nThe raw FAERS files were NOT modified."
)