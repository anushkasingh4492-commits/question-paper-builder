import fs from 'fs';
import path from 'path';

const __dirname = path.dirname(new URL(import.meta.url).pathname);

const DATASETS_DIR = path.resolve(__dirname, '../data/datasets');
const CLEANED_DATASET_PATH = path.join(__dirname, '../data/cleaned-dataset.json');

function normalizeStem(text: string): string {
  if (text === undefined || text === null) return '';
  let result = String(text);
  result = result.toLowerCase();
  result = result.replace(/\s+/g, ' ').trim();
  result = result.replace(/[^\w\s]/g, '').trim();
  return result;
}

function assignDefaultMarks(questionType: string): number {
  const type = questionType.toLowerCase().trim();
  const typeMarks: Record<string, number> = {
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

function extractQuestionsFromDataset(data: any): any[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && typeof data === 'object') {
    const records = data.records || data.question_bank || data.questions || data.items;
    if (Array.isArray(records)) {
      return records;
    }
    if (data.sections && Array.isArray(data.sections)) {
      const questions: any[] = [];
      for (const section of data.sections) {
        const sectionQuestions = section.questions || section.records || section.items;
        if (Array.isArray(sectionQuestions)) {
          questions.push(...sectionQuestions);
        }
      }
      return questions;
    }
    for (const key of Object.keys(data)) {
      const arr = data[key as keyof typeof data];
      if (Array.isArray(arr)) {
        if (arr.length > 0 && (arr[0].id || arr[0].question_type || arr[0].marks !== undefined)) {
          return arr;
        }
      }
    }
  }
  return [];
}

function main() {
  console.log('Starting question bank deduplication...');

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
  const boardClassSubjectChapterGroups: Map<string, any[]> = new Map();

  for (const filePath of datasetFiles) {
    let data: any;
    try {
      data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
    } catch {
      continue;
    }

    const rawQuestions = extractQuestionsFromDataset(data);
    if (!Array.isArray(rawQuestions)) continue;

    for (const q of rawQuestions) {
      totalQuestions++;

      const board = q.board || (q.curriculum ? String(q.curriculum) : undefined) || 'Unknown';
      const cls = q.class !== undefined ? String(q.class) : undefined;
      const subject = q.subject || 'Unknown';
      const chapterNumber = q.chapter?.number ?? q.chapter_no ?? undefined;
      const chapterTitle = q.chapter?.title ?? q.chapter_title ?? undefined;

      const groupKey = [
        board,
        cls,
        subject,
        chapterNumber !== undefined ? `${chapterNumber}:${chapterTitle || ''}` : 'no-chapter',
      ].join(' | ');

      if (!boardClassSubjectChapterGroups.has(groupKey)) {
        boardClassSubjectChapterGroups.set(groupKey, []);
      }
      boardClassSubjectChapterGroups.get(groupKey)!.push(q);
    }
  }

  console.log(`Total questions loaded: ${totalQuestions}`);

  // For each group, detect duplicates by normalized stem
  const cleanedQuestions: any[] = [];
  let duplicateCount = 0;
  const duplicateInfo: Array<{groupKey: string; originalId: string; keptId: string; reason: string}> = [];

  for (const [groupKey, questions] of boardClassSubjectChapterGroups) {
    // Group by normalized stem
    const stemGroups: Map<string, any[]> = new Map();

    for (const q of questions) {
      const normalizedStem = normalizeStem(
        typeof q.question === 'string' ? q.question : (q.question?.stem || '')
      );

      if (!stemGroups.has(normalizedStem)) {
        stemGroups.set(normalizedStem, []);
      }
      stemGroups.get(normalizedStem)!.push(q);
    }

    // For each stem group, keep the "best" version
    for (const [normalizedStem, groupQuestions] of stemGroups) {
      if (groupQuestions.length === 1) {
        // No duplicate, keep as-is
        cleanedQuestions.push(groupQuestions[0]);
      } else {
        // Duplicate detection - keep the "cleanest" version
        let bestQuestion: any = null;
        let bestScore = -1;

        for (const q of groupQuestions) {
          let score = 0;

          // Valid options
          const hasOptions = Array.isArray(q.options) && q.options.length > 0;
          score += hasOptions ? 30 : 0;

          // Valid answer
          const hasAnswer = !!(q.answer && q.answer.text);
          score += hasAnswer ? 25 : 0;

          // Non-zero marks
          const marks = Number(q.marks) || Number(q.mark) || assignDefaultMarks(q.question_type || q.type || 'Unknown');
          score += marks > 0 ? 20 : 0;

          // Chapter info completeness
          const hasChapterNumber = q.chapter?.number !== undefined;
          const hasChapterTitle = !!q.chapter?.title;
          score += (hasChapterNumber && hasChapterTitle ? 15 : hasChapterNumber ? 10 : 0);

          // Difficulty specified
          if (q.difficulty && q.difficulty !== 'Unknown') {
            score += 10;
          }

          if (score > bestScore) {
            bestScore = score;
            bestQuestion = q;
          }
        }

        if (bestQuestion) {
          cleanedQuestions.push(bestQuestion);
          // Track duplicates removed
          for (const q of groupQuestions) {
            if (q !== bestQuestion) {
              duplicateCount++;
              duplicateInfo.push({
                groupKey,
                originalId: q.id,
                keptId: bestQuestion.id,
                reason: 'duplicate of ' + bestQuestion.id + ' (normalized stem match)',
              });
            }
          }
        }
      }
    }
  }

  console.log(`Duplicates removed: ${duplicateCount}`);
  console.log(`Total questions after dedup: ${cleanedQuestions.length}`);

  // Write cleaned dataset
  const cleanedData = {
    schema_version: "1.0",
    generated_at: new Date().toISOString(),
    total_questions_original: totalQuestions,
    total_questions_cleaned: cleanedQuestions.length,
    total_duplicates_removed: duplicateCount,
    questions: cleanedQuestions,
  };

  const cleanedDir = path.join(__dirname, '../data');
  if (!fs.existsSync(cleanedDir)) {
    fs.mkdirSync(cleanedDir, { recursive: true });
  }

  fs.writeFileSync(CLEANED_DATASET_PATH, JSON.stringify(cleanedData, null, 2));
  console.log(`Cleaned dataset written to: ${CLEANED_DATASET_PATH}`);

  // Print summary
  console.log('\n=== Deduplication Summary ===');
  console.log(`Total questions loaded: ${totalQuestions}`);
  console.log(`Duplicates removed: ${duplicateCount}`);
  console.log(`Questions remaining: ${cleanedQuestions.length}`);

  // Group duplicates by board/class/subject/chapter
  const groupCounts: Record<string, number> = {};
  for (const info of duplicateInfo) {
    if (!groupCounts[info.groupKey]) {
      groupCounts[info.groupKey] = 0;
    }
    groupCounts[info.groupKey]++;
  }

  console.log('\nDuplicates by group:');
  for (const [groupKey, count] of Object.entries(groupCounts).sort((a: [string, number], b: [string, number]) => b[1] - a[1])) {
    console.log(`  ${groupKey}: ${count} duplicates`);
  }

  // Show some examples
  console.log('\nSample duplicates removed:');
  const shown = new Set<string>();
  for (const info of duplicateInfo) {
    if (shown.has(info.originalId)) continue;
    shown.add(info.originalId);
    console.log(`  ${info.originalId} -> kept: ${info.keptId} (${info.reason})`);
    if (shown.size >= 5) break;
  }
}

main();