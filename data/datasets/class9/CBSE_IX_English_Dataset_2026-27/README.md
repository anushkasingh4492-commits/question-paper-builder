# CBSE Class IX English developer dataset

Package: `CBSE_IX_English_Dataset_2026-27`  
Created: 2026-08-11  
Source bank: `CBSE-IX-ENG-FULL-CONSOLIDATED-2026-27`  
Schema version: `1.0.0`

## Use these files

- Import `CBSE_Class_IX_English_Full_Consolidated_Question_Bank_With_Solutions.json` as the single consolidated English question bank.
- Keep the `Assets` folder beside the JSON file.
- Resolve every figure `local_file` path relative to the folder containing the JSON.
- Each external PNG was extracted from the matching embedded `data:image/png;base64,...` value. The external file and embedded bytes are identical.

## Coverage

- Sections: 5
- Records: 1148
- Questions and subquestions: 1724
- Unique runtime figures: 130
- Embedded image references: 130
- Missing external image paths after packaging: 0

Complete for all applicable Class IX English components in the current Kaveri-based project.

The consolidated JSON is byte-identical to the validated source. `dataset_manifest.json` records every reconstructed asset and SHA-256. `checksums.sha256` covers every package file except itself.
