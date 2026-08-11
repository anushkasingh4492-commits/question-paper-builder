import mcqData from "@/data/datasets/class9/CBSE_Class_IX_NCERT_MCQs.json";
import assertionData from "@/data/datasets/class9/CBSE_Class_IX_NCERT_Assertion_Reasoning.json";

import oldMathsData from "@/data/datasets/class9/FINAL_CBSE_Class_IX_Maths_Non_Objective_Question_Bank_With_Embedded_Images.json";

import oldScienceData from "@/data/datasets/class9/FINAL_CBSE_Class_IX_Science_Complete_Question_Bank_All_Types_With_Solutions_And_Embedded_Images.json";

import socialScienceData from "@/data/datasets/class9/FINAL_CBSE_Class_IX_Social_Science_Complete_Question_Bank_All_Types_With_Solutions_And_Embedded_Images.json";

// --------------------------------------------------
// NEW CBSE CLASS 9 DATASETS
// --------------------------------------------------

import canonicalMathsData from "@/data/datasets/class9/CBSE_Class_IX_Mathematics_Complete_Dataset_v2.1.0_2026-08-11/CBSE_Class_IX_Mathematics_Canonical_Complete_Bank_v2.1.0.json";

import canonicalScienceData from "@/data/datasets/class9/CBSE_Class_IX_Science_Complete_Dataset_v2.1.0_2026-08-11/CBSE_Class_IX_Science_Canonical_Complete_Bank_v2.1.0.json";

import englishData from "@/data/datasets/class9/CBSE_IX_English_Dataset_2026-27/CBSE_Class_IX_English_Full_Consolidated_Question_Bank_With_Solutions.json";

import hindiData from "@/data/datasets/class9/CBSE_Class_IX_Hindi_Full_Consolidated_Question_Bank_With_Solutions.json";

// --------------------------------------------------
// MAHARASHTRA CLASS 10
// --------------------------------------------------

import algebraCh1 from "@/data/datasets/maharashtra/class 10/algebra/M1_CH01_Complete_Question_Bank_With_Images.json";
import algebraCh2 from "@/data/datasets/maharashtra/class 10/algebra/M1_CH02_Complete_Question_Bank_With_Images.json";
import algebraCh3 from "@/data/datasets/maharashtra/class 10/algebra/M1_CH03_Complete_Question_Bank_With_Images.json";
import algebraCh4 from "@/data/datasets/maharashtra/class 10/algebra/M1_CH04_Complete_Question_Bank_With_Images.json";
import algebraCh5 from "@/data/datasets/maharashtra/class 10/algebra/M1_CH05_Complete_Question_Bank_With_Images.json";
import algebraCh6 from "@/data/datasets/maharashtra/class 10/algebra/M1_CH06_Complete_Question_Bank_With_Images.json";

import geometryCh1 from "@/data/datasets/maharashtra/class 10/geometry/M2_CH01_Complete_Question_Bank_With_Images.json";
import geometryCh2 from "@/data/datasets/maharashtra/class 10/geometry/M2_CH02_Complete_Question_Bank_With_Images.json";
import geometryCh3 from "@/data/datasets/maharashtra/class 10/geometry/M2_CH03_Complete_Question_Bank_With_Images.json";
import geometryCh4 from "@/data/datasets/maharashtra/class 10/geometry/M2_CH04_Complete_Question_Bank_With_Images.json";
import geometryCh5 from "@/data/datasets/maharashtra/class 10/geometry/M2_CH05_Complete_Question_Bank_With_Images.json";
import geometryCh6 from "@/data/datasets/maharashtra/class 10/geometry/M2_CH06_Complete_Question_Bank_With_Images.json";
import geometryCh7 from "@/data/datasets/maharashtra/class 10/geometry/M2_CH07_Complete_Question_Bank_With_Images.json";

// --------------------------------------------------
// MAHARASHTRA ASSET MANIFESTS
// --------------------------------------------------

import algebraAssetManifest from "@/data/datasets/maharashtra/class 10/algebra/asset_manifest (1).json";

import geometryAssetManifest from "@/data/datasets/maharashtra/class 10/geometry/asset_manifest.json";

// ==================================================
// HELPERS
// ==================================================

function normalizeClass(value: any): number | string | undefined {
  if (value === undefined || value === null || value === "") {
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

  if (romanMap[text.toUpperCase()]) {
    return romanMap[text.toUpperCase()];
  }

  const numeric = Number(text);

  if (!Number.isNaN(numeric)) {
    return numeric;
  }

  return text;
}

// ==================================================
// ASSET HELPERS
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

function cleanAssetPath(value: any): string {
  return String(value ?? "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^public\//i, "")
    .replace(/^assets\//i, "");
}

function encodeAssetPath(path: string): string {
  return path
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
}

// --------------------------------------------------
// MAHARASHTRA PUBLIC ASSET PATH FIX
// --------------------------------------------------
// Maharashtra manifests store image files like:
//   Images/PNG/MH-SSC-X-M1-CH06-FIG-....png
//
// The actual files used by Next.js live under:
//   public/assets/maharashtra/class-10/algebra/...
//   public/assets/maharashtra/class-10/geometry/...
//
// Keep every other asset path untouched. Only convert
// Maharashtra manifest-style Images/PNG paths.
function resolveMaharashtraPublicAssetPath(
  value: any,
  manifestAsset?: any
): string {
  const cleaned = cleanAssetPath(value);

  if (!cleaned) {
    return cleaned;
  }

  if (!/^Images\/PNG\//i.test(cleaned)) {
    return cleaned;
  }

  const fileName = cleaned.replace(/^Images\/PNG\//i, "");

  const paperCode = String(
    manifestAsset?.paper_code ??
    manifestAsset?.paperCode ??
    ""
  ).toUpperCase();

  if (paperCode === "M1") {
    return `maharashtra/class-10/algebra/${fileName}`;
  }

  if (paperCode === "M2") {
    return `maharashtra/class-10/geometry/${fileName}`;
  }

  return cleaned;
}

function getManifestAssets(manifest: any): any[] {
  return Array.isArray(manifest?.assets)
    ? manifest.assets
    : [];
}

const algebraAssets = getManifestAssets(
  algebraAssetManifest
);

const geometryAssets = getManifestAssets(
  geometryAssetManifest
);

const assetManifestMap = new Map<string, any>();

for (const asset of [
  ...algebraAssets,
  ...geometryAssets,
]) {
  if (asset?.asset_id) {
    assetManifestMap.set(
      String(asset.asset_id),
      asset
    );
  }
}

function getAssetFromManifest(
  assetId: any
): any | null {
  if (!assetId) {
    return null;
  }

  return (
    assetManifestMap.get(String(assetId)) ??
    null
  );
}

/**
 * Converts a dataset asset into something the UI can render.
 *
 * Supports:
 * - data:image/... base64
 * - direct URL
 * - src
 * - path
 * - file
 * - asset_id resolved through Maharashtra manifests
 */
function resolveAsset(
  asset: any,
  question?: any
): NormalizedAsset | null {
  if (!asset) {
    return null;
  }

  // -----------------------------------------------
  // String asset
  // -----------------------------------------------

  if (typeof asset === "string") {
    const value = asset.trim();

    if (!value) {
      return null;
    }

    // Embedded image
    if (
      value.startsWith("data:image/")
    ) {
      return {
        id: `${question?.id ?? "question"}-image`,
        url: value,
        src: value,
        data: value,
        type: "embedded",
      };
    }

    // Already a web URL
    if (
      value.startsWith("http://") ||
      value.startsWith("https://") ||
      value.startsWith("/")
    ) {
      return {
        id: `${question?.id ?? "question"}-image`,
        url: value,
        src: value,
        path: value,
      };
    }

    // Normal local asset path
    return {
      id: `${question?.id ?? "question"}-image`,
      path: value,
      url: `/assets/${encodeAssetPath(
        cleanAssetPath(value)
      )}`,
      src: `/assets/${encodeAssetPath(
        cleanAssetPath(value)
      )}`,
    };
  }

  // -----------------------------------------------
  // Object asset
  // -----------------------------------------------

  if (typeof asset === "object") {
    const assetId =
      asset.asset_id ??
      asset.id ??
      asset.assetId;

    // ---------------------------------------------
    // If only asset_id exists, resolve manifest
    // ---------------------------------------------

    const manifestAsset =
      assetId
        ? getAssetFromManifest(assetId)
        : null;

    const merged = {
      ...(manifestAsset ?? {}),
      ...asset,
    };

    // ---------------------------------------------
    // Embedded image data
    // ---------------------------------------------

    const embeddedData =
      merged.dataUrl ??
      merged.data_uri ??
      merged.dataURI ??
      merged.image_data ??
      merged.imageData ??
      merged.base64 ??
      merged.src;

    if (
      typeof embeddedData === "string" &&
      embeddedData.startsWith("data:image/")
    ) {
      return {
        ...merged,
        id:
          merged.id ??
          merged.asset_id,
        asset_id:
          merged.asset_id ??
          merged.id,
        url: embeddedData,
        src: embeddedData,
        data: embeddedData,
      };
    }

    // ---------------------------------------------
    // Direct URL
    // ---------------------------------------------

    const directUrl =
      merged.url ??
      merged.image_url ??
      merged.imageUrl;

    if (
      typeof directUrl === "string" &&
      directUrl.length > 0
    ) {
      if (
        directUrl.startsWith("data:image/")
      ) {
        return {
          ...merged,
          url: directUrl,
          src: directUrl,
        };
      }

      if (
        directUrl.startsWith("http://") ||
        directUrl.startsWith("https://") ||
        directUrl.startsWith("/")
      ) {
        return {
          ...merged,
          url: directUrl,
          src: directUrl,
        };
      }
    }

    // ---------------------------------------------
    // Local file/path
    // ---------------------------------------------

    const file =
      merged.file ??
      merged.path ??
      merged.file_path ??
      merged.filePath ??
      merged.filename ??
      merged.file_name;

    if (
      typeof file === "string" &&
      file.length > 0
    ) {
      const cleaned = resolveMaharashtraPublicAssetPath(
        file,
        manifestAsset
      );

      return {
        ...merged,
        id:
          merged.id ??
          merged.asset_id,
        asset_id:
          merged.asset_id ??
          merged.id,
        path: cleaned,
        file: cleaned,
        url: `/assets/${encodeAssetPath(
          cleaned
        )}`,
        src: `/assets/${encodeAssetPath(
          cleaned
        )}`,
      };
    }

    // ---------------------------------------------
    // Asset ID from Maharashtra manifest
    // ---------------------------------------------

    if (assetId && manifestAsset) {
      const manifestFile =
        manifestAsset.file ??
        manifestAsset.path;

      if (
        typeof manifestFile === "string" &&
        manifestFile.length > 0
      ) {
        const cleaned =
          resolveMaharashtraPublicAssetPath(
            manifestFile,
            manifestAsset
          );

        return {
          ...merged,
          id:
            merged.id ??
            assetId,
          asset_id: assetId,
          path: cleaned,
          file: cleaned,
          url: `/assets/${encodeAssetPath(
            cleaned
          )}`,
          src: `/assets/${encodeAssetPath(
            cleaned
          )}`,
          alt:
            merged.alt ??
            manifestAsset.alt_text ??
            `Question figure ${assetId}`,
          alt_text:
            merged.alt_text ??
            manifestAsset.alt_text,
        };
      }
    }

    return merged;
  }

  return null;
}

function extractAssets(q: any): NormalizedAsset[] {
  if (!q) {
    return [];
  }

  const candidates: any[] = [];

  // Main asset fields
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

  for (const value of fields) {
    if (Array.isArray(value)) {
      candidates.push(...value);
    } else if (value) {
      candidates.push(value);
    }
  }

  // -----------------------------------------------
  // Direct image strings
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

  for (const value of possibleImageStrings) {
    if (value) {
      candidates.push(value);
    }
  }

  // -----------------------------------------------
  // Resolve all assets
  // -----------------------------------------------

  const resolved = candidates
    .map((asset) =>
      resolveAsset(asset, q)
    )
    .filter(Boolean) as NormalizedAsset[];

  // -----------------------------------------------
  // Maharashtra asset index fallback
  //
  // Some Maharashtra questions don't put the
  // asset object inside the question. They only
  // have question_id -> asset_id in the index.
  // The manifest is therefore also checked by
  // question ID.
  // -----------------------------------------------

  const questionId =
    q.id ??
    q.question_id ??
    q.questionId;

  if (
    questionId &&
    typeof questionId === "string"
  ) {
    for (const manifestAsset of [
      ...algebraAssets,
      ...geometryAssets,
    ]) {
      const questionIds =
        Array.isArray(
          manifestAsset?.question_ids
        )
          ? manifestAsset.question_ids
          : [];

      if (
        questionIds.includes(questionId)
      ) {
        const resolvedManifest =
          resolveAsset(
            manifestAsset,
            q
          );

        if (resolvedManifest) {
          resolved.push(
            resolvedManifest
          );
        }
      }
    }
  }

  // -----------------------------------------------
  // Remove duplicate assets
  // -----------------------------------------------

  const seen = new Set<string>();

  return resolved.filter((asset) => {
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

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);

    return true;
  });
}

// ==================================================
// EXTRACT QUESTIONS FROM DIFFERENT DATASET FORMATS
// ==================================================

function extractQuestions(data: any): any[] {
  if (!data) {
    return [];
  }

  // Most common format
  if (Array.isArray(data.questions)) {
    return data.questions;
  }

  // Old CBSE format
  if (Array.isArray(data.records)) {
    return data.records;
  }

  // Some datasets use items
  if (Array.isArray(data.items)) {
    return data.items;
  }

  const results: any[] = [];

  function walk(value: any) {
    if (
      !value ||
      typeof value !== "object"
    ) {
      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        walk(item);
      }

      return;
    }

    // If this object itself looks like a question,
    // collect it and don't recursively treat its
    // solution/options as separate questions.
    const looksLikeQuestion =
      typeof value.id === "string" &&
      (
        typeof value.question === "object" ||
        typeof value.stem === "string" ||
        typeof value.question_text === "string" ||
        typeof value.questionText === "string"
      );

    if (looksLikeQuestion) {
      results.push(value);
      return;
    }

    for (const key of Object.keys(value)) {
      const child = value[key];

      if (
        key === "questions" ||
        key === "records" ||
        key === "items" ||
        key === "question_bank" ||
        key === "questionBank" ||
        key === "question_sets" ||
        key === "questionSets" ||
        key === "sections"
      ) {
        walk(child);
      } else if (
        typeof child === "object"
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

  if (Array.isArray(options)) {
    return options.map(
      (option: any, index: number) => {
        if (typeof option === "string") {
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
    typeof options === "object"
  ) {
    return Object.entries(options).map(
      ([id, value]: [string, any]) => ({
        id,

        text:
          typeof value === "string"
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

function getStem(q: any): string {
  if (
    typeof q.stem === "string"
  ) {
    return q.stem;
  }

  if (
    typeof q.question_text === "string"
  ) {
    return q.question_text;
  }

  if (
    typeof q.questionText === "string"
  ) {
    return q.questionText;
  }

  if (
    typeof q.question === "string"
  ) {
    return q.question;
  }

  if (
    q.question &&
    typeof q.question === "object"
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
    number: chapterNumber,
    title: chapterTitle,
    source_alias: "",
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

  const stem = getStem(q);

  const chapter = getChapter(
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

  // NEW IMAGE RESOLUTION
  const assets =
    extractAssets(q);

  const answer =
    q.answer ??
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

    class: studentClass,

    subject,

    medium:
      q.medium ??
      q.language ??
      defaults.medium,

    chapter,

    stem,

    difficulty,

    type: questionType,

    question_type:
      questionType,

    source_type:
      sourceType,

    marks,

    options,

    assets,

    answer,

    orQuestions:
      q.orQuestions ?? [],

    isAlternative:
      q.isAlternative ?? false,
  };
}

// ==================================================
// DATASET NORMALIZER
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

  return rawQuestions.map((q) =>
    normalizeQuestion(
      q,
      defaults
    )
  );
}

// ==================================================
// MAHARASHTRA NORMALIZER
// ==================================================

function normalizeMaharashtraDataset(
  data: any
) {
  const rawQuestions =
    Array.isArray(data?.questions)
      ? data.questions
      : [];

  return rawQuestions.map(
    (q: any) =>
      normalizeQuestion(q, {
        board: "Maharashtra",
        class: 10,

        subject:
          data.subject ??
          "Mathematics",

        medium:
          data.medium ??
          "English",
      })
  );
}

// ==================================================
// GET ALL QUESTIONS
// ==================================================

export function getQuestions() {
  // ------------------------------------------------
  // OLD CBSE
  // ------------------------------------------------

  const oldMcqs =
    normalizeDataset(
      mcqData,
      {
        board: "CBSE",
        class: 9,
      }
    );

  const assertions =
    normalizeDataset(
      assertionData,
      {
        board: "CBSE",
        class: 9,
      }
    );

  const oldMaths =
    normalizeDataset(
      oldMathsData,
      {
        board: "CBSE",
        class: 9,
        subject: "Mathematics",
      }
    );

  const oldScience =
    normalizeDataset(
      oldScienceData,
      {
        board: "CBSE",
        class: 9,
        subject: "Science",
      }
    );

  const socialScience =
    normalizeDataset(
      socialScienceData,
      {
        board: "CBSE",
        class: 9,
        subject:
          "Social Science",
      }
    );

  // ------------------------------------------------
  // NEW CBSE CANONICAL DATASETS
  // ------------------------------------------------

  const canonicalMaths =
    normalizeDataset(
      canonicalMathsData,
      {
        board: "CBSE",
        class: 9,
        subject:
          "Mathematics",
        medium: "English",
      }
    );

  const canonicalScience =
    normalizeDataset(
      canonicalScienceData,
      {
        board: "CBSE",
        class: 9,
        subject: "Science",
        medium: "English",
      }
    );

  const english =
    normalizeDataset(
      englishData,
      {
        board: "CBSE",
        class: 9,
        subject: "English",
        medium: "English",
      }
    );

  const hindi =
    normalizeDataset(
      hindiData,
      {
        board: "CBSE",
        class: 9,
        subject: "Hindi",
        medium: "Hindi",
      }
    );

  // ------------------------------------------------
  // MAHARASHTRA ALGEBRA
  // ------------------------------------------------

  const maharashtraAlgebra =
    [
      algebraCh1,
      algebraCh2,
      algebraCh3,
      algebraCh4,
      algebraCh5,
      algebraCh6,
    ].flatMap(
      (data: any) =>
        normalizeMaharashtraDataset(
          data
        )
    );

  // ------------------------------------------------
  // MAHARASHTRA GEOMETRY
  // ------------------------------------------------

  const maharashtraGeometry =
    [
      geometryCh1,
      geometryCh2,
      geometryCh3,
      geometryCh4,
      geometryCh5,
      geometryCh6,
      geometryCh7,
    ].flatMap(
      (data: any) =>
        normalizeMaharashtraDataset(
          data
        )
    );

  // ------------------------------------------------
  // COMBINE EVERYTHING
  // ------------------------------------------------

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

    ...maharashtraAlgebra,
    ...maharashtraGeometry,
  ];

  // ------------------------------------------------
  // REMOVE DUPLICATES
  // ------------------------------------------------

  const uniqueQuestions =
    Array.from(
      new Map(
        allQuestions.map(
          (q: any) => [
            q.id,
            q,
          ]
        )
      ).values()
    );

  return uniqueQuestions;
}