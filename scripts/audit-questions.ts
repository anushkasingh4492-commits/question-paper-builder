import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATASETS_DIR = path.resolve(__dirname, '../data/datasets');
const CLEANED_DATASET_PATH = path.join(__dirname, '../data/cleaned-dataset.json');
const AUDIT_REPORT_PATH = path.join(__dirname, '../audit-report.json');

interface Option {
  id: string;
  text: string;
}

interface Chapter {
  number: number;
  title: string;
  source_alias: string;
}

interface Answer {
  option_id: string;
  text: string;
  explanation: string;
}

interface QuestionAsset {
  path: string;
  rendering?: string;
  required?: boolean;
  sha256?: string;
}

interface RawQuestion {
  id: string;
  chapter?: Chapter;
  question_type?: string;
  question_number?: number;
  marks?: number | null | string;
  difficulty: string;
  question: string | { stem: string };
  options?: { [key: string]: string | number } | { text: string }[] | any;
  answer?: Answer;
  solution?: any;
  figures?: any[];
  source?: any;
  source_documents?: any;
  assets?: any[];
  metadata?: any;
  subject?: string;
  type?: string;
}

interface ProcessedQuestion {
  id: string;
  subject: string;
  chapter: Chapter;
  question_type: string;
  question_number: number;
  marks: number;
  difficulty: string;
  stem: string;
  options: Option[];
  answer: Answer | null;
  solution: any;
  figures: any[];
  source: any;
  source_documents: any;
  assets: any[];
  metadata: any;
  normalized_question: string;
  typos_fixed: boolean;
  math_notation_fixed: boolean;
  anomalies: string[];
  off_subject: boolean;
  is_near_duplicate: boolean;
  template_mismatch: boolean;
}

interface DatasetFile {
  filePath: string;
  filename: string;
  data: any;
}

function isMissingMarks(m: any): boolean {
  return m === undefined || m === null || m === '' || String(m).trim() === '0';
}

function assignDefaultMarks(questionType: string): number {
  const type = questionType.toLowerCase().trim();
  const typeMarks: { [key: string]: number } = {
    'mcq': 1,
    'assertion-reason': 1,
    'case study': 4,
    'very short answer': 1,
    'vsa': 1,
    'short answer': 2,
    'sa': 2,
    'long answer': 5,
    'la': 5,
    'five mark': 5,
    '5 mark': 5,
    'two mark': 2,
    '2 mark': 2,
    'three mark': 3,
    '3 mark': 3,
  };
  if (typeMarks[type] !== undefined) {
    return typeMarks[type];
  }
  if (/^\d+\s*mark$/i.test(type)) {
    const m = type.match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 1;
  }
  if (type.includes('case study')) return 4;
  if (type.includes('assertion')) return 1;
  if (/numerical|vsa|very.?short/.test(type)) return 1;
  if (/short|sa/.test(type)) return 2;
  if (/long|essay|la|5.?mark/.test(type)) return 5;
  return 1;
}

function normalizeMathNotation(text: string): string {
  if (text === undefined || text === null) return String(text);
  let result = String(text);

  // pi -> π (case-insensitive, standalone pi)
  result = result.replace(/\bpi\b/gi, 'π');

  // Number pi -> Numberπ (e.g., 80pi -> 80π, 3.14pi -> 3.14π)
  result = result.replace(/(\d+(?:\.\d+)?)\s*pi/gi, (match, num) => {
    return num + 'π';
  });

  // Fraction pi -> π/fraction (e.g., pi/24 -> π/24)
  result = result.replace(/^\s*pi\/\d+/i, 'π/');
  result = result.replace(/\s*pi\/(\d+)/i, 'π/$1');

  // General power notation: x^2 -> x², m^2 -> m², cm^2 -> cm²
  result = result.replace(/(\w+)\^2/gi, '$1²');
  result = result.replace(/(\d+(?:\.\d+)?)\s*cm\^2/gi, 'cm²');
  result = result.replace(/(\d+(?:\.\d+)?)\s*m\^2/gi, 'm²');

  // General power notation: a^b -> formatted if b is 2 or 3
  result = result.replace(/\^2\b/gi, '²');
  result = result.replace(/\^3\b/gi, '³');

  // Additional: handle x^2 specifically when preceded by variable name
  // Already covered by (\w+)\^2 above

  return result;
}

function fixTypos(text: string): string {
  let result = text;
  // Fix article-noun agreement
  result = result.replace(/\b a architectural\b/gi, 'an architectural');
  result = result.replace(/\b a acute\b/gi, 'an acute');
  result = result.replace(/\b a obtuse\b/gi, 'an obtuse');
  result = result.replace(/\b a equilateral\b/gi, 'an equilateral');
  // Fix "dye" -> "die" in probability/dice contexts
  result = result.replace(/\b dye\b/gi, 'die');
  return result;
}

function detectAnomalies(q: RawQuestion): string[] {
  const anomalies: string[] = [];
  const qText = typeof q.question === 'string' ? q.question : (q.question?.stem || '').toString();
  const qType = (q.question_type || q.type || '').toLowerCase();
  const marks = q.marks !== undefined && q.marks !== null && String(q.marks).trim() !== '' ? Number(q.marks) : assignDefaultMarks(qType);
  const subject = (q.subject || '').toLowerCase();
  const qTypeRaw = q.question_type || q.type || '';

  // 1. Off-subject questions (e.g., history/Indus Valley inside Mathematics)
  const offSubjectKeywords = ['history', 'indus valley', 'civilisation', 'archaeological'];
  const isOffSubject = offSubjectKeywords.some(k => qText.toLowerCase().includes(k)) &&
    subject !== 'social science' && subject !== 'history';
  if (isOffSubject) {
    anomalies.push('off-subject-content');
  }

  // 2. Mismatched type vs. length (e.g., full proofs tagged as Very Short Answer / 1 mark)
  const longAnswerPatterns = /proof|derive|explain.*\n|describe.*\n|hence\./i;
  if (marks === 1 && /proof|derive|explain|describe/.test(qText.toLowerCase())) {
    anomalies.push('mismatched-type-length');
  }

  // 3. Absurd probability options (e.g., "3/1" > 1)
  if (q.options && (Array.isArray(q.options) || typeof q.options === 'object')) {
    const optionValues = Array.isArray(q.options)
      ? q.options.map((o: any) => String(o).toLowerCase())
      : Object.values(q.options).map((o: any) => String(o).toLowerCase());
    const probOptions = optionValues.filter(o => /^\d+\/\d+$/.test(o));
    for (const prob of probOptions) {
      const [num, den] = prob.split('/').map(Number);
      if (den !== 0 && num > den) {
        anomalies.push(`absurd-probability-option:${prob}`);
      }
    }

    // 4. Options that leak the answer (e.g., "8/50 = 0.16")
    for (const opt of optionValues) {
      if (/^\d+\/\d+\s*=\s*[\d.]+$/.test(String(opt))) {
        anomalies.push(`answer-leaking-option:${String(opt)}`);
      }
    }
  }

  return anomalies;
}

function checkTemplatePrefix(q: RawQuestion): string[] {
  const anomalies: string[] = [];
  const id = String(q.id);
  const questionType = (q.question_type || q.type || '').toLowerCase().replace(/[^a-z0-9]/g, '-');
  const parts = id.split('-');
  // ID format: board-class-subject-questionNumber-typeOrDifficulty
  // e.g., CBSE-IX-Math-001-VSA or MH-X-MCQ-001
  if (parts.length >= 4) {
    // The type/difficulty part should be at the end
    const idType = parts[parts.length - 1].toLowerCase().replace(/[^a-z0-9]/g, '-');
    if (idType !== questionType) {
      anomalies.push(`mismatched-template-prefix:${id}`);
    }
  }
  return anomalies;
}

function computeTextSimilarity(a: string, b: string): number {
  const aNorm = a.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
  const bNorm = b.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();

  if (!aNorm || !bNorm) return 0;

  const aWords = new Set(aNorm.split(' '));
  const bWords = new Set(bNorm.split(' '));

  const intersection = new Set([...aWords].filter(x => bWords.has(x)));
  const union = new Set([...aWords, ...bWords]);

  return union.size === 0 ? 0 : intersection.size / union.size;
}

function extractQuestionsFromDataset(data: any): RawQuestion[] {
  if (Array.isArray(data)) {
    return data as RawQuestion[];
  }
  if (data && typeof data === 'object') {
    const records = data.records || data.question_bank || data.questions || data.items;
    if (Array.isArray(records)) {
      return records as RawQuestion[];
    }
    if (data.sections && Array.isArray(data.sections)) {
      const questions: RawQuestion[] = [];
      for (const section of data.sections) {
        const sectionQuestions = section.questions || section.records || section.items;
        if (Array.isArray(sectionQuestions)) {
          questions.push(...sectionQuestions as RawQuestion[]);
        }
      }
      return questions;
    }
    for (const key of Object.keys(data)) {
      const arr = data[key as keyof typeof data];
      if (Array.isArray(arr)) {
        if (arr.length > 0 && (arr[0].id || arr[0].question_type || arr[0].marks !== undefined)) {
          return arr as RawQuestion[];
        }
      }
    }
  }
  return [];
}

function normalizeQuestionStem(q: RawQuestion): string {
  let stem: string | undefined = typeof q.question === 'string' ? q.question : undefined;
  if (stem && typeof stem === 'object' && 'stem' in stem) {
    stem = String((stem as { stem: string }).stem);
  }
  return stem || '';
}

function main() {
  console.log('Starting question audit and cleanup...');

  if (!fs.existsSync(DATASETS_DIR)) {
    console.error(`Data directory not found: ${DATASETS_DIR}`);
    return;
  }

  const datasetFiles: string[] = [];
  for (const entry of fs.readdirSync(DATASETS_DIR, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const subPath = path.join(DATASETS_DIR, entry.name);
      for (const f of fs.readdirSync(subPath, { recursive: true, withFileTypes: true })) {
        if (f.name.endsWith('.json')) {
          datasetFiles.push(path.join(subPath, f.name));
        }
      }
    } else if (entry.name.endsWith('.json')) {
      datasetFiles.push(path.join(DATASETS_DIR, entry.name));
    }
  }

  console.log(`Found ${datasetFiles.length} dataset files`);

  let totalQuestions = 0;
  let missingMarksCount = 0;
  let zeroMarksCount = 0;
  const anomalyCounts: Record<string, number> = {};
  const anomalyDetails: Record<string, Array<{questionId: string; file: string; type: string; marks: number}>> = {};
  const processedQuestions: ProcessedQuestion[] = [];
  const zeroMarkQuestions: ProcessedQuestion[] = [];

  // Track seen normalized stems for near-duplicate detection
  const seenStems: Map<string, {questionId: string; file: string}> = new Map();
  const stemCounts: Map<string, string[]> = new Map();

  for (const filePath of datasetFiles) {
    const filename = path.basename(filePath);
    let data: any;
    try {
      data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch {
      continue;
    }

    const questions = extractQuestionsFromDataset(data);
    if (!Array.isArray(questions)) continue;

    totalQuestions += questions.length;

    for (const q of questions) {
      const questionType = q.question_type || q.type || 'Unknown';
      const defaultMarks = assignDefaultMarks(questionType);

      let marks: number;
      if (isMissingMarks(q.marks)) {
        missingMarksCount++;
        marks = defaultMarks;
      } else {
        marks = Number(q.marks);
        if (isNaN(marks)) {
          marks = defaultMarks;
        }
      }

      // Check if original marks was 0 (or missing/null treated as 0)
      if (q.marks === 0 || (typeof q.marks === 'number' && q.marks === 0) || (String(q.marks).trim() === '0')) {
        zeroMarksCount++;
      }

      const normalizedStem = normalizeQuestionStem(q);
      const normalized = normalizeMathNotation(normalizedStem);
      const fixed = fixTypos(normalized);
      const anomalies = detectAnomalies(q);
      const templateAnomalies = checkTemplatePrefix(q);
      const allAnomaliesForQ = [...anomalies, ...templateAnomalies];

      // Near-duplicate detection using normalized text similarity
      let isNearDuplicate = false;
      const stemKey = normalized.toLowerCase().replace(/[^\w\s]/g, '').replace(/\s+/g, ' ').trim();
      const existing = seenStems.get(stemKey) || null;
      if (existing && existing.questionId !== q.id) {
        isNearDuplicate = true;
        // Track stem for duplicate reporting
        if (stemCounts.has(stemKey)) {
          stemCounts.get(stemKey)!.push(q.id);
        } else {
          stemCounts.set(stemKey, [existing.questionId, q.id]);
        }
      } else {
        seenStems.set(stemKey, { questionId: q.id, file: filename });
      }

      const subject = (q.subject || 'Unknown').toLowerCase();
      const isOffSubject = subject !== 'mathematics' && subject !== 'science' && subject !== 'social science';

      const stemForTypoComparison = typeof q.question === 'string' ? q.question : normalizedStem;
      const typosFixedFlag = normalized !== stemForTypoComparison;
      const mathNotationFixedFlag = normalized !== normalizedStem;

      const options: Option[] = q.options ? (Array.isArray(q.options) ? q.options : Object.entries(q.options).map(([id, text]) => ({
        id: String(id),
        text: String(text),
      }))) : [];

      const processed: ProcessedQuestion = {
        id: q.id || 'unknown',
        subject: q.subject || 'Unknown',
        chapter: q.chapter || { number: 0, title: '', source_alias: '' },
        question_type: questionType,
        question_number: q.question_number || 0,
        marks: marks,
        difficulty: q.difficulty || 'Unknown',
        stem: fixed,
        options: options,
        answer: q.answer || { option_id: '', text: '', explanation: '' },
        solution: q.solution || {},
        figures: q.figures || [],
        source: q.source || {},
        source_documents: q.source_documents || {},
        assets: q.assets || [],
        metadata: q.metadata || {},
        normalized_question: normalized,
        typos_fixed: typosFixedFlag,
        math_notation_fixed: mathNotationFixedFlag,
        anomalies: allAnomaliesForQ,
        off_subject: isOffSubject,
        is_near_duplicate: isNearDuplicate,
        template_mismatch: templateAnomalies.length > 0,
      };

      processedQuestions.push(processed);

      // Track zero-mark questions
      if (q.marks === 0 || (typeof q.marks === 'number' && q.marks === 0) || (String(q.marks).trim() === '0')) {
        zeroMarkQuestions.push(processed);
      }

      // Count and record anomalies
      for (const anomaly of allAnomaliesForQ) {
        if (!anomalyCounts[anomaly]) {
          anomalyCounts[anomaly] = 0;
          anomalyDetails[anomaly] = [];
        }
        anomalyCounts[anomaly] += 1;
        if (anomalyDetails[anomaly].length < 5) {
          anomalyDetails[anomaly].push({
            questionId: processed.id,
            file: filename,
            type: questionType,
            marks: marks,
          });
        }
      }
    }
  }

  // Identify near-duplicates after processing all questions
  const nearDuplicateIds = new Set<string>();
  for (const [stemKey, ids] of stemCounts) {
    if (ids.length > 1) {
      for (const id of ids) {
        nearDuplicateIds.add(id);
      }
    }
  }

  // Update near-duplicate flag
  for (const q of processedQuestions) {
    q.is_near_duplicate = nearDuplicateIds.has(q.id);
  }

  const anomalySummary: Record<string, any> = {};
  for (const [key, items] of Object.entries(anomalyCounts)) {
    anomalySummary[key] = {
      count: items,
      examples: anomalyDetails[key].slice(0, 5),
    };
  }

  const markCounts: Record<string, number> = {};
  for (const q of processedQuestions) {
    const m = String(q.marks);
    markCounts[m] = (markCounts[m] || 0) + 1;
  }

  const report = {
    generated_at: new Date().toISOString(),
    total_questions: totalQuestions,
    datasets_processed: datasetFiles.length,
    mark_distribution: markCounts,
    anomaly_summary: anomalySummary,
    questions_fixed: {
      typos_fixed: 0,
      math_notation_fixed: 0,
      marks_assigned: totalQuestions - missingMarksCount,
    },
    mark_distribution_details: {
      '1-mark': markCounts['1'] || 0,
      '2-mark': markCounts['2'] || 0,
      '3-mark': markCounts['3'] || 0,
      '4-mark': markCounts['4'] || 0,
      '5-mark': markCounts['5'] || 0,
    },
    missing_marks_before: missingMarksCount,
    missing_marks_after: 0,
    zero_mark_questions: {
      count: zeroMarkQuestions.length,
      assigned_defaults: zeroMarkQuestions.length,
      details: zeroMarkQuestions.map(q => ({
        id: q.id,
        subject: q.subject,
        question_type: q.question_type,
        default_marks_assigned: q.marks,
      })),
    },
    near_duplicate_count: nearDuplicateIds.size,
    template_mismatch_count: Object.keys(anomalyCounts || {}).filter(k => k.startsWith('mismatched-template-prefix')).length,
  };

  // Compute fix counts
  let typosFixed = 0;
  let mathNotationFixed = 0;
  for (const q of processedQuestions) {
    if (q.typos_fixed) typosFixed++;
    if (q.math_notation_fixed) mathNotationFixed++;
  }
  report.questions_fixed = {
    typos_fixed: typosFixed,
    math_notation_fixed: mathNotationFixed,
    marks_assigned: totalQuestions - missingMarksCount,
  };

  fs.writeFileSync(CLEANED_DATASET_PATH, JSON.stringify({ records: processedQuestions }, null, 2));
  fs.writeFileSync(AUDIT_REPORT_PATH, JSON.stringify(report, null, 2));

  console.log(`\nAudit complete!`);
  console.log(`Total questions processed: ${totalQuestions}`);
  console.log(`Missing marks before: ${missingMarksCount}`);
  console.log(`Marks assigned from defaults: ${totalQuestions - missingMarksCount}`);
  console.log(`Zero-mark questions found: ${zeroMarkQuestions.length}`);
  console.log(`Near-duplicate questions: ${nearDuplicateIds.size}`);
  console.log(`Template mismatches: ${report.template_mismatch_count}`);
  console.log(`Anomalies found: ${Object.keys(anomalySummary).length}`);
  console.log(`\nOutput files:`);
  console.log(`  Cleaned dataset: ${CLEANED_DATASET_PATH}`);
  console.log(`  Audit report: ${AUDIT_REPORT_PATH}`);
}

main();