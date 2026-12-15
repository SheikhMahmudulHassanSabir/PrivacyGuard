#!/usr/bin/env python3
"""
PrivacyGuard Dataset Validator

Validates:
1. Unique case IDs across CSV and JSON
2. Required columns and schema enum values
3. Valid PII entity labels
4. Exact entity offsets: text[start:end] == entity['text'] and non-overlapping spans
5. Consistency between 'contains_pii', 'pii_types', 'risk_level', and ground-truth entities
6. Consistency between CSV and JSON records (1:1 alignment)
7. Non-destructive: Reports validation issues without modifying data.
"""

import csv
import json
import os
import sys
from collections import Counter


VALID_PII_LABELS = {
    "NAME_STUDENT",
    "EMAIL",
    "PHONE_NUM",
    "STREET_ADDRESS",
    "USERNAME",
    "URL_PERSONAL",
}

REQUIRED_CSV_COLUMNS = [
    "case_id",
    "text",
    "contains_pii",
    "pii_types",
    "risk_level",
    "domain",
    "language",
    "format_type",
    "annotation_status",
]

VALID_RISK_LEVELS = {"NONE", "LOW", "MEDIUM", "HIGH", "CRITICAL"}
VALID_STATUSES = {"verified", "needs_review"}
VALID_DOMAINS = {
    "healthcare",
    "legal",
    "technology",
    "finance",
    "education",
    "services",
    "creative_media",
    "corporate_business",
    "aviation_transport",
    "science",
    "general_professional",
}
VALID_FORMATS = {
    "first_person_narrative",
    "third_person_profile",
    "professional_narrative",
}


def expected_risk_tier(entities):
    if not entities:
        return "NONE"
    types = {str(e.get("label", "")).upper() for e in entities}
    has_name = "NAME_STUDENT" in types
    has_contact_or_addr = bool(types & {"EMAIL", "PHONE_NUM", "STREET_ADDRESS"})
    only_low = types.issubset({"USERNAME", "URL_PERSONAL"})
    if has_name and has_contact_or_addr:
        return "CRITICAL"
    if has_contact_or_addr:
        return "HIGH"
    if has_name:
        return "MEDIUM"
    if only_low:
        return "LOW"
    return "MEDIUM"


def validate_dataset(dataset_dir=None):
    if dataset_dir is None:
        dataset_dir = os.path.dirname(os.path.abspath(__file__))

    eval_csv_path = os.path.join(dataset_dir, "evaluation_cases.csv")
    annot_json_path = os.path.join(dataset_dir, "annotated_cases.json")
    schema_json_path = os.path.join(dataset_dir, "dataset_schema.json")

    errors = []
    warnings = []

    print("=" * 60)
    print("PRIVACYGUARD DATASET VALIDATION")
    print(f"Target Directory: {dataset_dir}")
    print("=" * 60)

    for path in [eval_csv_path, annot_json_path, schema_json_path]:
        if not os.path.exists(path):
            errors.append(f"Missing required file: {path}")

    if errors:
        for err in errors:
            print(f"[ERROR] {err}")
        return False, errors, warnings

    try:
        with open(schema_json_path, "r", encoding="utf-8") as f:
            json.load(f)
        print("[PASS] Schema file 'dataset_schema.json' is valid JSON.")
    except Exception as e:
        errors.append(f"Failed to parse 'dataset_schema.json': {e}")

    csv_records = []
    csv_ids = []
    with open(eval_csv_path, mode="r", encoding="utf-8", errors="replace") as f:
        reader = csv.DictReader(f)
        fieldnames = reader.fieldnames or []
        for col in REQUIRED_CSV_COLUMNS:
            if col not in fieldnames:
                errors.append(f"Missing required CSV column: {col}")

        for row_idx, row in enumerate(reader, start=1):
            csv_records.append(row)
            cid = (row.get("case_id") or "").strip()
            if not cid:
                errors.append(f"CSV Row {row_idx}: Empty case_id")
            csv_ids.append(cid)

            if not (row.get("text") or "").strip():
                errors.append(f"CSV Row {row_idx} ({cid}): Empty text field")

            risk = row.get("risk_level", "")
            if risk not in VALID_RISK_LEVELS:
                errors.append(f"CSV Row {row_idx} ({cid}): Invalid risk_level '{risk}'")

            domain = row.get("domain", "")
            if domain not in VALID_DOMAINS:
                errors.append(f"CSV Row {row_idx} ({cid}): Invalid domain '{domain}'")

            fmt = row.get("format_type", "")
            if fmt not in VALID_FORMATS:
                errors.append(f"CSV Row {row_idx} ({cid}): Invalid format_type '{fmt}'")

            status = row.get("annotation_status", "")
            if status not in VALID_STATUSES:
                errors.append(f"CSV Row {row_idx} ({cid}): Invalid annotation_status '{status}'")

    print(f"[PASS] Loaded {len(csv_records):,} records from 'evaluation_cases.csv'.")

    dup_csv_ids = [k for k, v in Counter(csv_ids).items() if v > 1]
    if dup_csv_ids:
        errors.append(f"Duplicate case_ids in CSV: {len(dup_csv_ids)} duplicates found: {dup_csv_ids[:5]}")
    else:
        print("[PASS] All case_ids in CSV are strictly unique.")

    try:
        with open(annot_json_path, "r", encoding="utf-8") as f:
            annot_records = json.load(f)
        print(f"[PASS] Loaded {len(annot_records):,} records from 'annotated_cases.json'.")
    except Exception as e:
        errors.append(f"Failed to parse 'annotated_cases.json': {e}")
        annot_records = []

    json_ids = []
    json_by_id = {}
    for idx, item in enumerate(annot_records, start=1):
        if not isinstance(item, dict):
            errors.append(f"JSON record {idx} is not a valid JSON object")
            continue

        raw_cid = item.get("case_id")
        cid = raw_cid.strip() if isinstance(raw_cid, str) else ""
        if not cid:
            errors.append(f"JSON record {idx}: Missing or empty case_id")
        json_ids.append(cid)
        json_by_id[cid] = item

        for key in ("text", "entities", "annotation_status"):
            if key not in item:
                errors.append(f"JSON record {idx} ({cid}): Missing '{key}' key")

    dup_json_ids = [k for k, v in Counter(json_ids).items() if v > 1]
    if dup_json_ids:
        errors.append(f"Duplicate case_ids in JSON: {len(dup_json_ids)} duplicates found")
    else:
        print("[PASS] All case_ids in JSON are strictly unique.")

    if len(csv_records) != len(annot_records):
        errors.append(f"Record count mismatch: CSV has {len(csv_records)} while JSON has {len(annot_records)}")

    missing_in_json = set(csv_ids) - set(json_ids)
    if missing_in_json:
        errors.append(f"{len(missing_in_json)} case_ids in CSV are missing from JSON")
    missing_in_csv = set(json_ids) - set(csv_ids)
    if missing_in_csv:
        errors.append(f"{len(missing_in_csv)} case_ids in JSON are missing from CSV")

    if not missing_in_json and not missing_in_csv:
        print("[PASS] Exactly 1:1 case_id match between CSV and JSON.")

    total_entities = 0
    offset_errors = 0
    label_errors = 0
    consistency_errors = 0

    for csv_row in csv_records:
        cid = (csv_row.get("case_id") or "").strip()
        csv_contains_pii = str(csv_row.get("contains_pii", "")).strip().lower() in ("true", "1")
        csv_status = csv_row.get("annotation_status", "")
        csv_text = csv_row.get("text", "")
        csv_risk = csv_row.get("risk_level", "")
        csv_pii_types = csv_row.get("pii_types", "")

        json_item = json_by_id.get(cid)
        if not json_item:
            continue

        json_text = json_item.get("text", "")
        if csv_text != json_text:
            errors.append(f"Text mismatch for case_id {cid} between CSV and JSON")

        entities = json_item.get("entities", [])
        if not isinstance(entities, list):
            errors.append(f"Case {cid}: 'entities' is not a list")
            continue
        num_entities = len(entities)

        if csv_contains_pii != (num_entities > 0):
            errors.append(f"Case {cid}: contains_pii={csv_contains_pii} vs entity count={num_entities}")
            consistency_errors += 1

        if csv_status != json_item.get("annotation_status"):
            errors.append(f"Case {cid}: Status mismatch: CSV='{csv_status}' vs JSON='{json_item.get('annotation_status')}'")
            consistency_errors += 1

        exp_risk = expected_risk_tier(entities)
        if csv_risk != exp_risk:
            errors.append(f"Case {cid}: risk_level='{csv_risk}' != expected '{exp_risk}'")
            consistency_errors += 1

        exp_types = ";".join(sorted({e.get("label", "") for e in entities})) if entities else "NONE"
        if csv_pii_types != exp_types:
            errors.append(f"Case {cid}: pii_types='{csv_pii_types}' != expected '{exp_types}'")
            consistency_errors += 1

        sorted_ents = sorted(entities, key=lambda x: (x.get("start", 0), x.get("end", 0)))
        prev_end = -1
        for ent_idx, ent in enumerate(sorted_ents):
            total_entities += 1
            if not isinstance(ent, dict):
                errors.append(f"Case {cid} Entity {ent_idx}: Entity is not a valid object")
                offset_errors += 1
                continue
            e_text = ent.get("text")
            e_label = ent.get("label")
            start = ent.get("start")
            end = ent.get("end")

            if e_label not in VALID_PII_LABELS:
                errors.append(f"Case {cid} Entity {ent_idx}: Invalid label '{e_label}'")
                label_errors += 1

            if not isinstance(start, int) or not isinstance(end, int) or start < 0 or end <= start or end > len(json_text):
                errors.append(f"Case {cid} Entity {ent_idx}: Invalid offsets [{start}:{end}] for text len {len(json_text)}")
                offset_errors += 1
                continue

            if start < prev_end:
                errors.append(f"Case {cid} Entity {ent_idx}: Overlapping span [{start}:{end}] with prev_end={prev_end}")
                offset_errors += 1
            prev_end = max(prev_end, end)

            slice_text = json_text[start:end]
            if slice_text != e_text:
                errors.append(f"Case {cid} Entity {ent_idx}: Slice mismatch! text[{start}:{end}]='{slice_text}' vs entity text='{e_text}'")
                offset_errors += 1

    print(f"[PASS] Validated {total_entities:,} entities across all cases.")
    if offset_errors == 0:
        print("[PASS] 100% of entity character offsets [start:end] strictly match text slices with zero overlaps.")
    if label_errors == 0:
        print("[PASS] All entity labels belong to schema-supported PII categories.")
    if consistency_errors == 0:
        print("[PASS] Complete consistency for contains_pii, pii_types, risk_level, and annotation_status.")

    print("-" * 60)
    print("Validation Summary:")
    print(f"  Total Errors:   {len(errors)}")
    print(f"  Total Warnings: {len(warnings)}")

    if errors:
        print(f"\n[FAILED] Dataset has {len(errors)} validation errors:")
        for e in errors[:10]:
            print(f"  - {e}")
        if len(errors) > 10:
            print(f"  ... and {len(errors) - 10} more errors.")
        return False, errors, warnings

    print("\n[SUCCESS] Dataset passed all validation checks with zero errors!")
    return True, errors, warnings


if __name__ == "__main__":
    success, _, _ = validate_dataset()
    sys.exit(0 if success else 1)
