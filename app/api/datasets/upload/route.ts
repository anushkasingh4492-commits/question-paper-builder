import { requireUser } from "@/lib/auth";
import { validateDataset } from "@/lib/validateDataset";
import { getDatasets, addDataset } from "@/lib/datasetStore";

function normalizeStem(text: string): string {
  if (text === undefined || text === null) return "";
  let result = String(text);
  result = result.toLowerCase();
  result = result.replace(/\s+/g, " ").trim();
  result = result.replace(/[^\w\s]/g, "").trim();
  return result;
}

function extractQuestionsFromDataset(data: any): any[] {
  if (!data) return [];

  // New datasets
  if (Array.isArray(data.questions)) {
    return data.questions;
  }

  // Old CBSE records
  if (Array.isArray(data.records)) {
    return data.records;
  }

  // Other datasets
  if (Array.isArray(data.items)) {
    return data.items;
  }

  const results: any[] = [];

  function walk(value: any) {
    if (!value || typeof value !== "object") return;

    if (Array.isArray(value)) {
      for (const item of value) {
        walk(item);
      }
      return;
    }

    const looksLikeQuestion =
      typeof value.id === "string" &&
      (
        typeof value.question === "object" ||
        typeof value.question === "string" ||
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

export async function POST(req: Request) {
  try {
    if (!(await requireUser("admin"))) return Response.json({ success: false, message: "Administrator access required." }, { status: 403 });
    const body = await req.json();

    const validationErrors = validateDataset(body);
    if (validationErrors.length > 0) {
      return Response.json({ success: false, message: validationErrors.join(", ") }, { status: 400 });
    }

    // Detect duplicates against existing questions
    const existingQuestions = extractExistingQuestions();
    const newQuestions = extractQuestionsFromDataset(body);
    let duplicateCount = 0;

    for (const q of newQuestions) {
      const normalized = normalizeStem(
        (q.stem ?? q.question ?? q.text) || ""
      );

      for (const eq of existingQuestions) {
        const existingStem = normalizeStem(
          (eq.stem ?? eq.question ?? eq.text) || ""
        );

        if (normalized === existingStem) {
          duplicateCount++;
          break;
        }
      }
    }

    addDataset(body);

    return Response.json({
      success: true,
      message: `Dataset uploaded successfully${duplicateCount > 0 ? ` (${duplicateCount} duplicate question${duplicateCount > 1 ? "s" : ""} skipped)` : ""}`,
    });

  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify({ success: false, message: "Failed to upload dataset." }), {
      status: 500,
      headers: {
        "content-type": "application/json",
      },
    });
  }
}

function extractExistingQuestions(): any[] {
  const all: any[] = [];
  const datasets = getDatasets();
  for (const ds of datasets) {
    const records = extractQuestionsFromDataset(ds);
    if (Array.isArray(records)) {
      all.push(...records);
    }
  }
  return all;
}