import "server-only";
import { getDatasets } from "@/lib/datasetStore";
import mcqData from "@/data/datasets/class9/CBSE_Class_IX_NCERT_MCQs.json";
import assertionData from "@/data/datasets/class9/CBSE_Class_IX_NCERT_Assertion_Reasoning.json";

import oldMathsData from "@/data/datasets/class9/FINAL_CBSE_Class_IX_Maths_Non_Objective_Question_Bank_With_Embedded_Images.json";

import oldScienceData from "@/data/datasets/class9/FINAL_CBSE_Class_IX_Science_Complete_Question_Bank_All_Types_With_Solutions_And_Embedded_Images.json";

import socialScienceData from "@/data/datasets/class9/FINAL_CBSE_Class_IX_Social_Science_Complete_Question_Bank_All_Types_With_Solutions_And_Embedded_Images.json";

// ==================================================
// CBSE CLASS 9 — NEW DATASETS
// ==================================================

import canonicalMathsData from "@/data/datasets/class9/CBSE_Class_IX_Mathematics_Complete_Dataset_v2.1.0_2026-08-11/CBSE_Class_IX_Mathematics_Canonical_Complete_Bank_v2.1.0.json";

import canonicalScienceData from "@/data/datasets/class9/CBSE_Class_IX_Science_Complete_Dataset_v2.1.0_2026-08-11/CBSE_Class_IX_Science_Canonical_Complete_Bank_v2.1.0.json";

import englishData from "@/data/datasets/class9/CBSE_IX_English_Dataset_2026-27/CBSE_Class_IX_English_Full_Consolidated_Question_Bank_With_Solutions.json";

import hindiData from "@/data/datasets/class9/CBSE_Class_IX_Hindi_Full_Consolidated_Question_Bank_With_Solutions.json";

// ==================================================
// MAHARASHTRA CLASS 10 — NEW COMPLETE DATASETS
// ==================================================

import maharashtraMathsData from "@/data/datasets/maharashtra/class 10/MH_SSC_X_Mathematics_Complete_Dataset_With_Verified_PYQs_v2.1.0_2026-08-12/MH_SSC_X_Mathematics_Complete_Bank_With_Verified_PYQs_v2.1.0.json";

import maharashtraGeographyData from "@/data/datasets/maharashtra/class 10/geography/MH_SSC_X_Geography_Reputable_Question_Bank_v2.0.0_2026-08-12/Expanded Reputable Release 2026-08-12/MH_SSC_X_Geography_Complete_Reputable_Bank_v2.0.0.json";
import maharashtraGeographyPYQData from "@/data/datasets/maharashtra/class 10/geography/MH_SSC_X_Geography_Reputable_Question_Bank_v2.0.0_2026-08-12/Expanded Reputable Release 2026-08-12/MH_SSC_X_Geography_Verified_PYQ_Bank_2019-2025_v2.0.0.json";
import maharashtraHistoryPoliticalScienceData from "@/data/datasets/maharashtra/class 10/history political science/MH_SSC_X_History_and_Political_Science_Reputable_Question_Bank_v2.0.0_2026-08-12/Expanded Reputable Release 2026-08-12/MH_SSC_X_History_and_Political_Science_Complete_Reputable_Bank_v2.0.0.json";


import maharashtraEnglishBoardAlignedData from "@/data/datasets/maharashtra/class 10/english/MH_SSC_X_English_Kumarbharati_Reputable_Question_Bank_v2.0.0_2026-08-12/Expanded Reputable Release 2026-08-12/MH_SSC_X_English_Kumarbharati_Board_Aligned_With_Model_Answers_v2.0.0.json";

import maharashtraEnglishCompleteData from "@/data/datasets/maharashtra/class 10/english/MH_SSC_X_English_Kumarbharati_Reputable_Question_Bank_v2.0.0_2026-08-12/Expanded Reputable Release 2026-08-12/MH_SSC_X_English_Kumarbharati_Complete_Reputable_Bank_v2.0.0.json";

import maharashtraEnglishPracticeData from "@/data/datasets/maharashtra/class 10/english/MH_SSC_X_English_Kumarbharati_Reputable_Question_Bank_v2.0.0_2026-08-12/Expanded Reputable Release 2026-08-12/MH_SSC_X_English_Kumarbharati_Official_Practice_Bank_v2.0.0.json";

import maharashtraEnglishPYQData from "@/data/datasets/maharashtra/class 10/english/MH_SSC_X_English_Kumarbharati_Reputable_Question_Bank_v2.0.0_2026-08-12/Expanded Reputable Release 2026-08-12/MH_SSC_X_English_Kumarbharati_Verified_PYQ_Bank_2020-2024_v2.0.0.json";
// ==================================================
// HELPERS
// ==================================================

function normalizeClass(
  value: any
): number | string | undefined {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return undefined;
  }

  if (typeof value === "number") {
    return value;
  }

  const text = String(value).trim();

  const romanMap: Record<string, number> = {
    I: 1,
    II: 2,
    III: 3,
    IV: 4,
    V: 5,
    VI: 6,
    VII: 7,
    VIII: 8,
    IX: 9,
    X: 10,
    XI: 11,
    XII: 12,
  };

  const romanValue =
    romanMap[text.toUpperCase()];

  if (romanValue !== undefined) {
    return romanValue;
  }

  const numeric = Number(text);

  if (!Number.isNaN(numeric)) {
    return numeric;
  }

  return text;
}

// ==================================================
// ASSET TYPES
// ==================================================

type NormalizedAsset = {
  id?: string;
  asset_id?: string;
  role?: string;
  alt?: string;
  alt_text?: string;
  path?: string;
  file?: string;
  url?: string;
  src?: string;
  data?: string;
  dataUrl?: string;
  type?: string;

  [key: string]: any;
};

// ==================================================
// ASSET PATH HELPERS
// ==================================================

function cleanAssetPath(
  value: any
): string {
  return String(value ?? "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^public\//i, "")
    .replace(/^assets\//i, "");
}

function encodeAssetPath(
  path: string
): string {
  return path
    .split("/")
    .filter(Boolean)
    .map((part) =>
      encodeURIComponent(part)
    )
    .join("/");
}

// ==================================================
// MAHARASHTRA NEW DATASET FIGURE RESOLUTION
// ==================================================

/*
  New Maharashtra datasets contain figure references such as:

  Figures/Official/MSCERT_2023_page_02.png

  The actual files should be placed somewhere under:

  public/assets/maharashtra/class-10/

  This resolver tries the most likely paths.

  IMPORTANT:
  The returned path is a browser URL, NOT a filesystem path.
*/

function resolveMaharashtraFigurePath(
  value: any,
  question?: any
): string {
  const cleaned =
    cleanAssetPath(value);

  if (!cleaned) {
    return "";
  }

  // Already a data URL
  if (
    cleaned.startsWith("data:image/")
  ) {
    return cleaned;
  }

  // Already an external URL
  if (
    cleaned.startsWith("http://") ||
    cleaned.startsWith("https://")
  ) {
    return cleaned;
  }

  // Already a browser-root URL
  if (cleaned.startsWith("/")) {
    return cleaned;
  }

  /*
    New datasets can contain:

      Figures/Official/MSCERT_2023_page_02.png
      Figures/PYQ/....
      Images/PNG/....
  */

  const lower =
    cleaned.toLowerCase();

  // -----------------------------------------------
  // Old Maharashtra Images/PNG structure
  // -----------------------------------------------

  if (
    lower.startsWith("images/png/")
  ) {
    const fileName =
      cleaned.substring(
        "Images/PNG/".length
      );

    const subject =
      String(
        question?.subject ?? ""
      ).toLowerCase();

    if (
      subject.includes("geometry")
    ) {
      return `/assets/maharashtra/class-10/geometry/${encodeURIComponent(
        fileName
      )}`;
    }

    if (
      subject.includes("mathematics")
    ) {
      return `/assets/maharashtra/class-10/${encodeURIComponent(
        fileName
      )}`;
    }

    return `/assets/maharashtra/class-10/${encodeAssetPath(
      cleaned
    )}`;
  }

  // -----------------------------------------------
  // New Figures structure
  // -----------------------------------------------
if (lower.startsWith("figures/")) {
  const subject = String(
    question?.subject ?? ""
  ).toLowerCase();

  if (subject.includes("geography")) {
    return `/assets/maharashtra/class-10/geography/${encodeAssetPath(
      cleaned
    )}`;
  }

  if (subject.includes("english")) {
  return `/assets/maharashtra/class-10/english/${encodeAssetPath(
    cleaned
  )}`;
}
  if (
    subject.includes("history") ||
    subject.includes("political science")
  ) {
    return `/assets/maharashtra/class-10/history-political-science/${encodeAssetPath(
      cleaned
    )}`;
  }

  return `/assets/maharashtra/class-10/${encodeAssetPath(
    cleaned
  )}`;
}

  // -----------------------------------------------
  // Generic local asset
  // -----------------------------------------------

  return `/assets/${encodeAssetPath(
    cleaned
  )}`;
}

// ==================================================
// ASSET RESOLUTION
// ==================================================

function resolveAsset(
  asset: any,
  question?: any
): NormalizedAsset | null {
  if (!asset) {
    return null;
  }

  // =================================================
  // STRING ASSET
  // =================================================

  if (typeof asset === "string") {
    const value =
      asset.trim();

    if (!value) {
      return null;
    }

    // Embedded image
    if (
      value.startsWith(
        "data:image/"
      )
    ) {
      return {
        id: `${question?.id ?? "question"}-image`,
        url: value,
        src: value,
        data: value,
        type: "embedded",
      };
    }

    // External URL
    if (
      value.startsWith(
        "http://"
      ) ||
      value.startsWith(
        "https://"
      )
    ) {
      return {
        id: `${question?.id ?? "question"}-image`,
        url: value,
        src: value,
        path: value,
      };
    }

    // Root browser URL
    if (
      value.startsWith("/")
    ) {
      return {
        id: `${question?.id ?? "question"}-image`,
        url: value,
        src: value,
        path: value,
      };
    }

    const imagePath =
      resolveMaharashtraFigurePath(
        value,
        question
      );

    return {
      id: `${question?.id ?? "question"}-image`,
      path: imagePath,
      url: imagePath,
      src: imagePath,
    };
  }

  // =================================================
  // OBJECT ASSET
  // =================================================

  if (
    typeof asset === "object"
  ) {
    const assetId =
      asset.asset_id ??
      asset.assetId ??
      asset.id;

    // -----------------------------------------------
    // Embedded image
    // -----------------------------------------------

    const embeddedData =
      asset.dataUrl ??
      asset.data_uri ??
      asset.dataURI ??
      asset.image_data ??
      asset.imageData ??
      asset.base64;

    if (
      typeof embeddedData ===
        "string" &&
      embeddedData.startsWith(
        "data:image/"
      )
    ) {
      return {
        ...asset,
        id:
          asset.id ??
          asset.asset_id ??
          assetId,
        asset_id:
          asset.asset_id ??
          assetId,
        url: embeddedData,
        src: embeddedData,
        data: embeddedData,
      };
    }

    // -----------------------------------------------
    // Direct URL
    // -----------------------------------------------

    const directUrl =
      asset.url ??
      asset.image_url ??
      asset.imageUrl ??
      asset.src;

    if (
      typeof directUrl ===
        "string" &&
      directUrl.length > 0
    ) {
      if (
        directUrl.startsWith(
          "data:image/"
        )
      ) {
        return {
          ...asset,
          url: directUrl,
          src: directUrl,
        };
      }

      if (
        directUrl.startsWith(
          "http://"
        ) ||
        directUrl.startsWith(
          "https://"
        ) ||
        directUrl.startsWith("/")
      ) {
        return {
          ...asset,
          url: directUrl,
          src: directUrl,
        };
      }
    }

    // -----------------------------------------------
    // Local file
    // -----------------------------------------------

    const file =
      asset.file ??
      asset.path ??
      asset.file_path ??
      asset.filePath ??
      asset.filename ??
      asset.file_name;

    if (
      typeof file ===
        "string" &&
      file.length > 0
    ) {
      const imagePath =
        resolveMaharashtraFigurePath(
          file,
          question
        );

      return {
        ...asset,

        id:
          asset.id ??
          asset.asset_id ??
          assetId,

        asset_id:
          asset.asset_id ??
          assetId,

        path: imagePath,
        file: imagePath,
        url: imagePath,
        src: imagePath,

        alt:
          asset.alt ??
          asset.alt_text ??
          `Question figure ${
            assetId ?? ""
          }`,
      };
    }

    return {
      ...asset,

      id:
        asset.id ??
        asset.asset_id ??
        assetId,
    };
  }

  return null;
}

// ==================================================
// EXTRACT ASSETS
// ==================================================

function extractAssets(
  q: any
): NormalizedAsset[] {
  if (!q) {
    return [];
  }

  const candidates: any[] =
    [];

  // -----------------------------------------------
  // Common asset fields
  // -----------------------------------------------

  const fields = [
    q.assets,
    q.question?.assets,

    q.embedded_assets,
    q.embeddedAssets,

    q.images,
    q.image,

    q.question?.images,
    q.question?.image,

    q.figures,
    q.figure,

    q.diagrams,
    q.diagram,

    q.media,
    q.attachments,
  ];

  for (
    const value of fields
  ) {
    if (
      Array.isArray(value)
    ) {
      candidates.push(
        ...value
      );
    } else if (value) {
      candidates.push(
        value
      );
    }
  }

  // -----------------------------------------------
  // Direct image fields
  // -----------------------------------------------

  const possibleImageStrings = [
    q.image_data,
    q.imageData,

    q.image_url,
    q.imageUrl,

    q.question?.image_data,
    q.question?.imageData,

    q.question?.image_url,
    q.question?.imageUrl,
  ];

  for (
    const value of possibleImageStrings
  ) {
    if (value) {
      candidates.push(
        value
      );
    }
  }

  // -----------------------------------------------
  // Resolve
  // -----------------------------------------------

  const resolved =
    candidates
      .map((asset) =>
        resolveAsset(
          asset,
          q
        )
      )
      .filter(
        Boolean
      ) as NormalizedAsset[];

  // -----------------------------------------------
  // Deduplicate
  // -----------------------------------------------

  const seen =
    new Set<string>();

  return resolved.filter(
    (asset) => {
      const key =
        asset.url ??
        asset.src ??
        asset.asset_id ??
        asset.id ??
        asset.path ??
        asset.file ??
        "";

      if (!key) {
        return true;
      }

      if (
        seen.has(key)
      ) {
        return false;
      }

      seen.add(key);

      return true;
    }
  );
}

// ==================================================
// EXTRACT QUESTIONS
// ==================================================

function extractQuestions(
  data: any
): any[] {
  if (!data) {
    return [];
  }

  // New datasets
  if (
    Array.isArray(
      data.questions
    )
  ) {
    return data.questions;
  }

  // Old CBSE records
  if (
    Array.isArray(
      data.records
    )
  ) {
    return data.records;
  }

  // Other datasets
  if (
    Array.isArray(
      data.items
    )
  ) {
    return data.items;
  }

  const results: any[] =
    [];

  function walk(
    value: any
  ) {
    if (
      !value ||
      typeof value !==
        "object"
    ) {
      return;
    }

    if (
      Array.isArray(value)
    ) {
      for (
        const item of value
      ) {
        walk(item);
      }

      return;
    }

    const looksLikeQuestion =
      typeof value.id ===
        "string" &&
      (
        typeof value.question ===
          "object" ||
        typeof value.question ===
          "string" ||
        typeof value.stem ===
          "string" ||
        typeof value.question_text ===
          "string" ||
        typeof value.questionText ===
          "string"
      );

    if (
      looksLikeQuestion
    ) {
      results.push(
        value
      );

      return;
    }

    for (
      const key of Object.keys(
        value
      )
    ) {
      const child =
        value[key];

      if (
        key ===
          "questions" ||
        key ===
          "records" ||
        key ===
          "items" ||
        key ===
          "question_bank" ||
        key ===
          "questionBank" ||
        key ===
          "question_sets" ||
        key ===
          "questionSets" ||
        key ===
          "sections"
      ) {
        walk(child);
      } else if (
        typeof child ===
        "object"
      ) {
        walk(child);
      }
    }
  }

  walk(data);

  return results;
}

// ==================================================
// OPTIONS
// ==================================================

function normalizeOptions(
  options: any
): any[] {
  if (!options) {
    return [];
  }

  if (
    Array.isArray(options)
  ) {
    return options.map(
      (
        option: any,
        index: number
      ) => {
        if (
          typeof option ===
          "string"
        ) {
          return {
            id: String.fromCharCode(
              65 + index
            ),
            text: option,
          };
        }

        return {
          id:
            option?.id ??
            option?.key ??
            option?.label ??
            String.fromCharCode(
              65 + index
            ),

          text:
            option?.text ??
            option?.value ??
            option?.label ??
            "",
        };
      }
    );
  }

  if (
    typeof options ===
    "object"
  ) {
    return Object.entries(
      options
    ).map(
      (
        [id, value]: [
          string,
          any
        ]
      ) => ({
        id,

        text:
          typeof value ===
          "string"
            ? value
            : value?.text ??
              value?.value ??
              value?.label ??
              "",
      })
    );
  }

  return [];
}

// ==================================================
// QUESTION TEXT
// ==================================================

function getStem(
  q: any
): string {
  if (
    typeof q.stem ===
    "string"
  ) {
    return q.stem;
  }

  if (
    typeof q.question_text ===
    "string"
  ) {
    return q.question_text;
  }

  if (
    typeof q.questionText ===
    "string"
  ) {
    return q.questionText;
  }

  if (
    typeof q.question ===
    "string"
  ) {
    return q.question;
  }

  if (
    q.question &&
    typeof q.question ===
      "object"
  ) {
    return (
      q.question.stem ??
      q.question.text ??
      q.question.question ??
      ""
    );
  }

  return "";
}

// ==================================================
// CHAPTER
// ==================================================

function getChapter(
  q: any,
  fallback?: any
) {
  const chapterNumber =
    q.chapter?.number ??
    q.chapter_no ??
    q.chapterNumber ??
    fallback?.chapter_no ??
    fallback?.chapter?.number ??
    "";

  const chapterTitle =
    q.chapter?.title ??
    q.chapter_title ??
    q.chapterTitle ??
    fallback?.chapter_title ??
    fallback?.chapter?.title ??
    "Unknown";

  return {
    number:
      chapterNumber,

    title:
      chapterTitle,

    source_alias:
      "",
  };
}

// ==================================================
// NORMALIZE QUESTION
// ==================================================

function normalizeQuestion(
  q: any,
  defaults: {
    board?: string;
    class?: number | string;
    subject?: string;
    medium?: string;
    chapter?: any;
  } = {}
) {
  const board =
    q.board ??
    q.curriculum ??
    defaults.board;

  const studentClass =
    normalizeClass(
      q.class ??
        q.standard ??
        q.grade ??
        defaults.class
    );

  const subject =
    q.subject ??
    defaults.subject ??
    "Unknown";

  const stem =
    getStem(q);

  const chapter =
    getChapter(
      q,
      defaults.chapter
    );

  const questionType =
    q.question_type ??
    q.questionType ??
    q.type ??
    q.paper_slot ??
    "Unknown";

  const sourceType =
    q.source_type ??
    q.sourceType ??
    q.source ??
    undefined;

  const difficulty =
    q.difficulty ??
    q.level ??
    q.metadata?.difficulty ??
    "Medium";

  const marks =
    Number(q.marks) ||
    Number(q.mark) ||
    1;

  const options =
    normalizeOptions(
      q.options ??
        q.choices ??
        q.answer_options
    );

  const assets =
    extractAssets(q);

  const answer =
    q.answer ??
    q.correct_option ??
    q.solution?.correct_answer ??
    q.solution?.final_answer ??
    q.solution?.answer ??
    "";

  return {
    ...q,

    id:
      q.id ??
      q.question_id ??
      q.questionId ??
      `Q-${Math.random()
        .toString(36)
        .slice(2)}`,

    board,

    curriculum:
      board,

    class:
      studentClass,

    subject,

    medium:
      q.medium ??
      q.language ??
      defaults.medium,

    chapter,

    stem,

    difficulty,

    type:
      questionType,

    question_type:
      questionType,

    source_type:
      sourceType,

    marks,

    options,

    assets,

    answer,

    orQuestions:
      q.orQuestions ??
      [],

    isAlternative:
      q.isAlternative ??
      false,

    // Keep original fields useful to
    // builder / preview / export
    is_pyq:
      q.is_pyq ??
      false,

    pyq_year:
      q.pyq_year ??
      null,

    pyq_exam:
      q.pyq_exam ??
      null,

    figure_required:
      q.figure_required ??
      false,

    figure_count:
      q.figure_count ??
      assets.length,
  };
}

// ==================================================
// NORMALIZE DATASET
// ==================================================

function normalizeDataset(
  data: any,
  defaults: {
    board?: string;
    class?: number | string;
    subject?: string;
    medium?: string;
  }
) {
  const rawQuestions =
    extractQuestions(data);

  return rawQuestions.map(
    (q) =>
      normalizeQuestion(
        q,
        defaults
      )
  );
}

// ==================================================
// MAHARASHTRA DATASET NORMALIZER
// ==================================================

function normalizeMaharashtraDataset(
  data: any
) {
  const rawQuestions =
    Array.isArray(
      data?.questions
    )
      ? data.questions
      : [];

  return rawQuestions.map(
    (q: any) =>
      normalizeQuestion(
        q,
        {
          board:
            data.board ??
            "MSBSHSE",

          class:
            10,

          subject:
            q.subject ??
            data.subject ??
            "Unknown",

          medium:
            q.medium ??
            data.medium ??
            "English",
        }
      )
  );
}

// ==================================================
// GET ALL QUESTIONS
// ==================================================

export function getQuestions() {
  // =================================================
  // OLD CBSE
  // =================================================

  const oldMcqs =
    normalizeDataset(
      mcqData,
      {
        board:
          "CBSE",

        class:
          9,
      }
    );

  const assertions =
    normalizeDataset(
      assertionData,
      {
        board:
          "CBSE",

        class:
          9,
      }
    );

  const oldMaths =
    normalizeDataset(
      oldMathsData,
      {
        board:
          "CBSE",

        class:
          9,

        subject:
          "Mathematics",
      }
    );

  const oldScience =
    normalizeDataset(
      oldScienceData,
      {
        board:
          "CBSE",

        class:
          9,

        subject:
          "Science",
      }
    );

  const socialScience =
    normalizeDataset(
      socialScienceData,
      {
        board:
          "CBSE",

        class:
          9,

        subject:
          "Social Science",
      }
    );

  // =================================================
  // NEW CBSE
  // =================================================

  const canonicalMaths =
    normalizeDataset(
      canonicalMathsData,
      {
        board:
          "CBSE",

        class:
          9,

        subject:
          "Mathematics",

        medium:
          "English",
      }
    );

  const canonicalScience =
    normalizeDataset(
      canonicalScienceData,
      {
        board:
          "CBSE",

        class:
          9,

        subject:
          "Science",

        medium:
          "English",
      }
    );

  const english =
    normalizeDataset(
      englishData,
      {
        board:
          "CBSE",

        class:
          9,

        subject:
          "English",

        medium:
          "English",
      }
    );

  const hindi =
    normalizeDataset(
      hindiData,
      {
        board:
          "CBSE",

        class:
          9,

        subject:
          "Hindi",

        medium:
          "Hindi",
      }
    );

  // =================================================
  // NEW MAHARASHTRA CLASS 10
  // =================================================

  const maharashtraMaths =
    normalizeMaharashtraDataset(
      maharashtraMathsData
    );

 const maharashtraGeography =
  normalizeMaharashtraDataset(
    maharashtraGeographyData
  );

const maharashtraGeographyPYQ =
  normalizeMaharashtraDataset(
    maharashtraGeographyPYQData
  );

  const maharashtraHistoryPoliticalScience =
    normalizeMaharashtraDataset(
      maharashtraHistoryPoliticalScienceData
    );
  // =================================================
  // MAHARASHTRA CLASS 10 ENGLISH
  // =================================================

  const maharashtraEnglishBoardAligned =
    normalizeMaharashtraDataset(
      maharashtraEnglishBoardAlignedData
    );

  const maharashtraEnglishComplete =
    normalizeMaharashtraDataset(
      maharashtraEnglishCompleteData
    );

  const maharashtraEnglishPractice =
    normalizeMaharashtraDataset(
      maharashtraEnglishPracticeData
    );

  const maharashtraEnglishPYQ =
    normalizeMaharashtraDataset(
      maharashtraEnglishPYQData
    );
function getDatasetStoreQuestions(): any[] {
  const datasets = getDatasets();
  const all: any[] = [];
  for (const ds of datasets) {
    const records = extractQuestions(ds);
    if (Array.isArray(records)) {
      all.push(...records);
    }
  }
  return all;
}

// =================================================
// COMBINE
// =================================================
const allQuestions = [
  ...oldMcqs,
  ...assertions,

  ...oldMaths,
  ...oldScience,
  ...socialScience,

  ...canonicalMaths,
  ...canonicalScience,

  ...english,
  ...hindi,

  ...maharashtraMaths,
  ...maharashtraGeography,
  ...maharashtraGeographyPYQ,
  ...maharashtraHistoryPoliticalScience,

   ...maharashtraEnglishBoardAligned,
  ...maharashtraEnglishComplete,
  ...maharashtraEnglishPractice,
  ...maharashtraEnglishPYQ,
];

// =================================================
// INCLUDE DATASET STORE QUESTIONS & REMOVE DUPLICATES
// =================================================

  const datasetStoreQuestions = getDatasetStoreQuestions();

  // Combine static loader questions with dataset store questions
  const combinedQuestions = [
    ...allQuestions,
    ...datasetStoreQuestions,
  ];

  // Remove duplicates by normalized question stem within same Board/Class/Subject/Chapter
  const normalizeStem = (text: string): string => {
    if (text === undefined || text === null) return '';
    let result = String(text);
    result = result.toLowerCase();
    result = result.replace(/\s+/g, ' ').trim();
    result = result.replace(/[^\w\s]/g, '').trim();
    return result;
  };

  // Group by board | class | subject | chapter, then by normalized stem
  const stemGroups: Map<string, any[]> = new Map();

  for (const q of combinedQuestions) {
    const board = q.board || q.curriculum || 'Unknown';
    const cls = q.class !== undefined ? String(q.class) : undefined;
    const subject = q.subject || 'Unknown';
    const chapterNumber = q.chapter?.number ?? q.chapter_no ?? undefined;
    const chapterTitle = q.chapter?.title ?? q.chapter_title ?? undefined;
    const chapterKey = chapterNumber !== undefined ? `${chapterNumber}:${chapterTitle || ''}` : 'no-chapter';
    const groupKey = [board, cls, subject, chapterKey]
      .filter(Boolean)
      .join(' | ');
    const normalized = normalizeStem(
      (q.stem ?? q.question ?? q.text) || ''
    );
    const combinedKey = `${groupKey}|${normalized}`;

    if (!stemGroups.has(combinedKey)) {
      stemGroups.set(combinedKey, []);
    }
    stemGroups.get(combinedKey)!.push(q);
  }

  // For each group, keep the "best" version (most options, valid answer, non-zero marks)
  const keepBest = (group: any[]): any => {
    let best: any = null;
    let bestScore = -1;

    for (const q of group) {
      let score = 0;

      // Valid options
      const hasOptions = Array.isArray(q.options) && q.options.length > 0;
      score += hasOptions ? 30 : 0;

      // Valid answer
      const hasAnswer = !!(q.answer && q.answer.text);
      score += hasAnswer ? 25 : 0;

      // Non-zero marks
      const marks = Number(q.marks) || Number(q.mark) || 1;
      score += marks > 0 ? 20 : 0;

      if (score > bestScore) {
        bestScore = score;
        best = q;
      }
    }

    return best;
  };

  const uniqueQuestions: any[] = [];
  const seenKeys = new Set<string>();

  for (const [combinedKey, group] of stemGroups) {
    if (group.length === 1) {
      uniqueQuestions.push(group[0]);
    } else {
      const best = keepBest(group);
      if (best) {
        uniqueQuestions.push(best);
        // Mark others as duplicates - we track this but don't remove from combined list
        for (const q of group) {
          if (q !== best) {
            // Just skip adding duplicates
          }
        }
      }
    }
  }

  return uniqueQuestions;
}