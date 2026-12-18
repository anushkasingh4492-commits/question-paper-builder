export const BOARD_NAMES = [
  "CBSE",
  "MSBSHSE",
  "ICSE",
] as const;

export type BoardName = typeof BOARD_NAMES[number];

export const CLASS_LABELS = [
  "Class 8",
  "Class 9",
  "Class 10",
  "Class 11",
  "Class 12",
] as const;

export type ClassLabel = typeof CLASS_LABELS[number];

export const DIFFICULTY_LABELS = [
  "Easy",
  "Medium",
  "Hard",
] as const;

export type DifficultyLabel = typeof DIFFICULTY_LABELS[number];

export const QUESTION_TYPES = [
  "MCQ",
  "Very Short Answer",
  "Short Answer",
  "Long Answer",
  "Case Study",
  "Assertion-Reason",
] as const;

export type QuestionType = typeof QUESTION_TYPES[number];