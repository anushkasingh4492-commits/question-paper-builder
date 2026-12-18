export interface Option {
  id: string;
  text: string;
}

export interface Chapter {
  number: number;
  title: string;
  source_alias: string;
}

export interface Answer {
  option_id: string;
  text: string;
  explanation: string;
}

export interface QuestionAsset {
  path: string;
  rendering?: string;
  required?: boolean;
  sha256?: string;
}

export interface Question {
  id: string;
  subject: string;

  chapter: {
    number: number;
    title: string;
    source_alias: string;
  };

  stem: string;
  difficulty: string | null;

  options: {
    id: string;
    text: string;
  }[];

  assets?: QuestionAsset[];

  orQuestions?: Question[];
  isAlternative?: boolean;

  question_number?: number;
  type?: string;
  marks?: number;
  mark?: number;
  section?: string;
  source?: any;
  source_type?: string;
  question_type?: string;
  pyq_year?: string | number | null;
  pyq_exam?: string;
  answer?: Answer;
  metadata?: any;
}