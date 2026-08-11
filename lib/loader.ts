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

// --------------------------------------------------
// Extract questions from different dataset formats
// --------------------------------------------------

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
    if (!value || typeof value !== "object") {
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
      } else if (typeof child === "object") {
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

function normalizeOptions(options: any): any[] {
  if (!options) {
    return [];
  }

  if (Array.isArray(options)) {
    return options.map((option: any, index: number) => {
      if (typeof option === "string") {
        return {
          id: String.fromCharCode(65 + index),
          text: option,
        };
      }

      return {
        id:
          option?.id ??
          option?.key ??
          option?.label ??
          String.fromCharCode(65 + index),

        text:
          option?.text ??
          option?.value ??
          option?.label ??
          "",
      };
    });
  }

  if (typeof options === "object") {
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
  if (typeof q.stem === "string") {
    return q.stem;
  }

  if (typeof q.question_text === "string") {
    return q.question_text;
  }

  if (typeof q.questionText === "string") {
    return q.questionText;
  }

  if (typeof q.question === "string") {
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

function getChapter(q: any, fallback?: any) {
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

  const options = normalizeOptions(
    q.options ??
      q.choices ??
      q.answer_options
  );

  const assets =
    q.assets ??
    q.question?.assets ??
    q.embedded_assets ??
    q.images ??
    [];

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

    question_type: questionType,

    source_type: sourceType,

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
  const rawQuestions = extractQuestions(data);

  return rawQuestions.map((q) =>
    normalizeQuestion(q, defaults)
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

  return rawQuestions.map((q: any) =>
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

  const oldMcqs = normalizeDataset(
    mcqData,
    {
      board: "CBSE",
      class: 9,
    }
  );

  const assertions = normalizeDataset(
    assertionData,
    {
      board: "CBSE",
      class: 9,
    }
  );

  const oldMaths = normalizeDataset(
    oldMathsData,
    {
      board: "CBSE",
      class: 9,
      subject: "Mathematics",
    }
  );

  const oldScience = normalizeDataset(
    oldScienceData,
    {
      board: "CBSE",
      class: 9,
      subject: "Science",
    }
  );

  const socialScience = normalizeDataset(
    socialScienceData,
    {
      board: "CBSE",
      class: 9,
      subject: "Social Science",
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
        subject: "Mathematics",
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

  const maharashtraAlgebra = [
    algebraCh1,
    algebraCh2,
    algebraCh3,
    algebraCh4,
    algebraCh5,
    algebraCh6,
  ].flatMap((data: any) =>
    normalizeMaharashtraDataset(data)
  );

  // ------------------------------------------------
  // MAHARASHTRA GEOMETRY
  // ------------------------------------------------

  const maharashtraGeometry = [
    geometryCh1,
    geometryCh2,
    geometryCh3,
    geometryCh4,
    geometryCh5,
    geometryCh6,
    geometryCh7,
  ].flatMap((data: any) =>
    normalizeMaharashtraDataset(data)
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

  const uniqueQuestions = Array.from(
    new Map(
      allQuestions.map((q: any) => [
        q.id,
        q,
      ])
    ).values()
  );

  return uniqueQuestions;
}