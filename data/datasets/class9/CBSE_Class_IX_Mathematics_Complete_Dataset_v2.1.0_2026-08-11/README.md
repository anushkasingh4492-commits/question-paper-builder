# Mathematics developer dataset

Package: `CBSE_Class_IX_Mathematics_Complete_Dataset_v2.1.0_2026-08-11`  
Created: 2026-08-11  
Canonical release: `CBSE-IX-CANONICAL-2026-08-05-v2.1.0`  
Schema version: `2.1.0`

## Use these files

- Import `CBSE_Class_IX_Mathematics_Canonical_Complete_Bank_v2.1.0.json` as the question bank.
- Keep the `Assets` folder beside the JSON file.
- Resolve every `figures[].file` or `assets[].file` path relative to the folder containing the JSON.
- The JSON also contains `data:image/...;base64,...` values for the same figures. These are a fallback, not a reason to discard the external image files.
- Use `CBSE_Class_IX_Question_Bank_Canonical.schema.json` if your importer performs schema checks.

## Package contents

- Question records: 1626
- Unique runtime image files: 18
- External image paths missing at package build time: 0
- Source JSON changed during packaging: no

Question type counts:

- 2 Mark: 200
- 3 Mark: 136
- 5 Mark: 72
- Assertion-Reason: 226
- Case Study: 32
- MCQ: 960

## Scope

Part 1 complete for the available source; Part 2 is awaited and is not represented

This is the complete developer runtime package for the available canonical Mathematics bank. Provenance paths under fields such as `source` and `source_documents` identify authoring sources and are not runtime image dependencies. The original DOCX and textbook PDF source corpus is intentionally not duplicated in this developer package.

## Integrity

`dataset_manifest.json` lists each referenced image, its records, byte length, and SHA-256. `checksums.sha256` covers every file in this folder except itself. Keep the folder structure unchanged after extraction.
