"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import jsPDF from "jspdf";
import { saveAs } from "file-saver";
import { defaultTemplate } from "@/lib/defaultTemplate";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
} from "docx";
import { DndContext, closestCenter } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import HeaderItem from "@/components/builder/HeaderItem";
import {
  Type,
  Palette,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Rows3,
  Columns2,
  SlidersHorizontal,
  RotateCcw,
} from "lucide-react";

interface Question {
  id: string;
  stem: string;
  marks?: number;
  options?: { id: string; text: string }[];
  assets?: {
    id?: string;
    path?: string;
    file?: string;
    url?: string;
    src?: string;
    role?: string;
    alt?: string;
    alt_text?: string;
  }[];
  figure_required?: boolean;
  figure_count?: number;
  orQuestions?: Question[];
  type?: string;
  question_type?: string;
  answer?:
    | {
        option_id?: string;
        text?: string;
        explanation?: string;
      }
    | string
    | null;
  correct_option?: string;
  correct_answer?: string;
  solution?: any;
}

interface PaperData {
  schoolName: string;
  examName: string;
  className: string;
  subjectName: string;
  examDate: string;
  title: string;
  time: string;
  duration?: string;
  targetMarks?: number;
  totalMarks: number;
  instructions: string;
  template: {
    footerFontFamily?: string;
    headerFontFamily?: string;
    footerFontSize?: number;
    schoolName: string;
    headerColor: string;
    headerTextColor?: string;
    headerBackgroundColor?: string;
    headerAlignment?: "left" | "center" | "right";
    questionColor?: string;
    fontFamily: string;
    questionFont: number;
    headingFont: number;
    spacing: string;
    margin: string;
    showMarks: boolean;
    showPageNumbers: boolean;
    footer: string;
    footerTextColor?: string;
    footerAlignment?: "left" | "center" | "right";
  };
  headerOrder?: string[];
  questions: Question[];
}

const DEFAULT_HEADER_ORDER = [
  "schoolName",
  "examName",
  "className",
  "subjectName",
  "examDate",
  "time",
  "totalMarks",
];

const PAPER_TREE_CONTACT = {
  name: "Paper Tree Educational Studio",
  email: "info@papertreestudio.in",
  phone: "+91 88690 36903",
};

function getQuestionImages(question: Question) {
  if (!Array.isArray(question.assets)) return [];

  return question.assets.filter((asset) => {
    const imagePath = asset.url || asset.src || asset.path || asset.file;
    if (!imagePath) return false;
    if (asset.role === "source_page" && !question.figure_required) {
      return false;
    }
    return true;
  });
}

function getQuestionTypeLabel(question: Question) {
  return String(
    (question as any)?.type ?? (question as any)?.question_type ?? ""
  ).trim();
}

function getAnswerDetails(question: Question) {
  const q = question as any;
  const raw =
    q.answer ??
    q.correct_option ??
    q.correct_answer ??
    q.solution?.correct_answer ??
    q.solution?.final_answer ??
    q.solution?.answer ??
    q.solution ??
    "";

  let optionId = "";
  let answerText = "";
  let explanation = "";

  if (raw && typeof raw === "object") {
    optionId = String(
      raw.option_id ??
        raw.optionId ??
        raw.correct_option ??
        raw.correctOption ??
        ""
    ).trim();

    answerText = String(
      raw.text ?? raw.answer ?? raw.correct_answer ?? raw.final_answer ?? ""
    ).trim();

    explanation = String(raw.explanation ?? raw.reason ?? "").trim();
  } else {
    answerText = String(raw ?? "").trim();
  }

  if (!optionId && answerText && Array.isArray(q.options)) {
    const normalized = answerText
      .replace(/^[\s(]+|[\s)]+$/g, "")
      .trim()
      .toUpperCase();

    const matched = q.options.find(
      (option: any) =>
        String(option?.id ?? "").trim().toUpperCase() === normalized
    );

    if (matched) {
      optionId = String(matched.id ?? "").trim();
      answerText = String(matched.text ?? "").trim();
    }
  }

  if (optionId && !answerText && Array.isArray(q.options)) {
    const matched = q.options.find(
      (option: any) =>
        String(option?.id ?? "").trim().toUpperCase() === optionId.toUpperCase()
    );
    answerText = String(matched?.text ?? "").trim();
  }

  return { optionId, answerText, explanation };
}

function fontForPdf(font: string) {
  const value = String(font || "").toLowerCase();
  if (value.includes("courier")) return "courier" as const;
  if (value.includes("helvetica") || value.includes("arial")) {
    return "helvetica" as const;
  }
  return "times" as const;
}

async function imageToDataURL(src: string): Promise<string | null> {
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();

    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export default function PreviewPage() {
  const [paper, setPaper] = useState<PaperData | null>(null);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [activePanel, setActivePanel] = useState<"preview" | "answers">(
    "preview"
  );
  const [showControls, setShowControls] = useState(true);
  const [zoom, setZoom] = useState(92);
  const [layoutDirection, setLayoutDirection] = useState<"horizontal" | "vertical">("horizontal");
  const [pageOrientation, setPageOrientation] = useState<"portrait" | "landscape">("portrait");
  const [editorSection, setEditorSection] = useState<"layout" | "type" | "color" | "header">("layout");
  const [headerOrder, setHeaderOrder] = useState<string[]>(
    DEFAULT_HEADER_ORDER
  );
  const previewSaveQueue = useRef<Promise<void>>(Promise.resolve());
  const previewSaveSequence = useRef(0);

  const template =
    paper?.template ?? (defaultTemplate as PaperData["template"]);

  useEffect(() => {
    const raw = localStorage.getItem("paperData");
    if (!raw) return;

    try {
      const data = JSON.parse(raw) as PaperData;
      setPaper(data);
      setHeaderOrder(data.headerOrder?.length ? data.headerOrder : DEFAULT_HEADER_ORDER);
      localStorage.setItem("builderReturnFromPreview", "true");
    } catch (error) {
      console.error("Unable to load paperData", error);
    }
  }, []);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("paperPresets") || "[]");
    if (Array.isArray(stored) && stored.length) {
      setTemplates(stored);
      return;
    }

    const fallback = [
      { id: 1, name: "Default Template", template: defaultTemplate },
      {
        id: 2,
        name: "Compact Template",
        template: { ...defaultTemplate, spacing: "compact" },
      },
    ];

    setTemplates(fallback);
  }, []);

  useEffect(() => {
    if (!paper) return;

    const paperSnapshot = { ...paper, headerOrder };
    const draftData = {
      schoolName: paper.schoolName || "",
      examName: paper.examName || "",
      className: paper.className || "",
      subjectName: paper.subjectName || "",
      examDate: paper.examDate || "",
      paperTitle: paper.title || "",
      duration: paper.duration || paper.time || "1 Hour",
      totalMarks: paper.targetMarks ?? paper.totalMarks ?? 0,
      instructions: paper.instructions || "",
      template: paper.template ?? defaultTemplate,
      paperQuestions: Array.isArray(paper.questions) ? paper.questions : [],
      headerOrder,
    };

    try {
      localStorage.setItem("paperData", JSON.stringify(paperSnapshot));
      const snapshot = JSON.stringify(draftData);
      localStorage.setItem("paperDraft", snapshot);
      localStorage.setItem("builderRecovery", snapshot);
    } catch (error) {
      console.error("PREVIEW LOCAL SAVE FAILED:", error);
    }

    const sequence = ++previewSaveSequence.current;
    const timer = window.setTimeout(() => {
      previewSaveQueue.current = previewSaveQueue.current
        .catch(() => undefined)
        .then(async () => {
          if (sequence !== previewSaveSequence.current) return;

          const response = await fetch("/api/drafts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: localStorage.getItem("paperDraftId") || undefined,
              title: paper.title || paper.examName || "Untitled draft",
              draftData,
            }),
          });
          const result = await response.json();
          if (!response.ok || !result.success || !result.id) {
            throw new Error(result.message || "Preview changes could not be saved.");
          }
          localStorage.setItem("paperDraftId", result.id);
        })
        .catch((error) => {
          console.error("PREVIEW AUTOSAVE FAILED:", error);
        });
    }, 500);

    return () => window.clearTimeout(timer);
  }, [paper, headerOrder]);

  useEffect(() => {
    const previous = document.title;
    if (paper?.title) document.title = `${paper.title} · Preview`;
    return () => {
      document.title = previous;
    };
  }, [paper?.title]);

  const answerCount = useMemo(() => {
    if (!paper) return 0;
    return paper.questions.filter((q) => {
      const a = getAnswerDetails(q);
      return Boolean(a.optionId || a.answerText || a.explanation);
    }).length;
  }, [paper]);

  function updateTemplate<K extends keyof PaperData["template"]>(key: K, value: PaperData["template"][K]) {
    setPaper((current) =>
      current
        ? { ...current, template: { ...current.template, [key]: value } }
        : current
    );
  }

  const bodyFonts = [
    "Georgia",
    "Arial",
    "Helvetica",
    "Times New Roman",
    "Courier New",
    "Verdana",
    "Trebuchet MS",
    "system-ui",
  ];

  function handleHeaderDragEnd(event: any) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setHeaderOrder((items) => {
      const oldIndex = items.indexOf(active.id);
      const newIndex = items.indexOf(over.id);
      return arrayMove(items, oldIndex, newIndex);
    });
  }

  function applyTemplate(id: string) {
    setSelectedTemplate(id);
    const selected = templates.find((item) => String(item.id) === id);
    if (!selected || !paper) return;

    const nextTemplate = selected.template ?? selected;
    setPaper({ ...paper, template: nextTemplate });
  }

  function savePreset() {
    if (!paper) return;

    const presetName = window.prompt("Name this layout");
    if (!presetName?.trim()) return;

    const presets = JSON.parse(localStorage.getItem("paperPresets") || "[]");
    presets.push({
      id: Date.now(),
      name: presetName.trim(),
      template: paper.template ?? defaultTemplate,
      headerOrder,
    });

    localStorage.setItem("paperPresets", JSON.stringify(presets));
    setTemplates(presets);
  }

  function resetTemplate() {
    if (!paper) return;
    setPaper({ ...paper, template: defaultTemplate as PaperData["template"] });
    setSelectedTemplate("");
  }

  const downloadPDF = async () => {
    if (!paper) return;

    const pdf = new jsPDF({ unit: "mm", format: "a4", orientation: pageOrientation === "landscape" ? "landscape" : "portrait" });
    const margin =
      template.margin === "small" || template.margin === "16"
        ? 16
        : template.margin === "large" || template.margin === "32"
        ? 28
        : 20;
    const pageWidth = pageOrientation === "landscape" ? 297 : 210;
    const pageHeight = pageOrientation === "landscape" ? 210 : 297;
    const contentWidth = pageWidth - margin * 2;
    const bodyFont = fontForPdf(template.fontFamily);
    const headerFont = fontForPdf(template.headerFontFamily || template.fontFamily);
    const footerFont = fontForPdf(template.footerFontFamily || template.fontFamily);
    const headingSize = Number(template.headingFont) || 20;
    const questionSize = Number(template.questionFont) || 12;
    let y = margin;

    const footer = () => {
      const footerY = pageHeight - 9;
      pdf.setFont(footerFont, "normal");
      pdf.setFontSize(Number(template.footerFontSize) || 8.5);
      pdf.setTextColor(template.footerTextColor || "#6f6257");
      pdf.text(template.footer || "", margin, footerY);
      if (template.showPageNumbers) {
        pdf.text(`Page ${pdf.getNumberOfPages()}`, pageWidth - margin, footerY, {
          align: "right",
        });
      }
    };

    const newPage = () => {
      footer();
      pdf.addPage();
      y = margin;
    };

    const ensure = (height: number) => {
      if (y + height > pageHeight - margin - 12) newPage();
    };

    pdf.setFillColor(template.headerBackgroundColor || "#f6f0e8");
    pdf.roundedRect(margin, y, contentWidth, 39, 3, 3, "F");
    y += 8;

    const headerItems: Record<string, string> = {
      schoolName: paper.schoolName || "",
      examName: paper.examName || paper.title || "",
      className: paper.className || "",
      subjectName: paper.subjectName || "",
      examDate: paper.examDate || "",
      time: paper.time || "",
      totalMarks: `${paper.totalMarks || 0} Marks`,
    };

    const headerLabels: Record<string, string> = {
      examDate: "Date",
      time: "Time",
      totalMarks: "Maximum Marks",
    };

    const align = template.headerAlignment || "center";
    const x = align === "left" ? margin + 5 : align === "right" ? pageWidth - margin - 5 : pageWidth / 2;
    pdf.setTextColor(template.headerTextColor || template.headerColor || "#2f261f");
    pdf.setFont(headerFont, "normal");

    const orderedHeaderItems = (headerOrder.length ? headerOrder : DEFAULT_HEADER_ORDER).filter(
      (item) => headerItems[item]
    );

    if (layoutDirection === "horizontal") {
      const usable = contentWidth - 10;
      const cellWidth = usable / Math.max(orderedHeaderItems.length, 1);
      orderedHeaderItems.forEach((item, index) => {
        const value = headerItems[item];
        pdf.setFont(headerFont, item === "schoolName" || item === "examName" ? "bold" : "normal");
        pdf.setFontSize(item === "schoolName" ? Math.min(headingSize, 18) : item === "examName" ? Math.max(headingSize - 5, 10) : 7.8);
        const cellX = margin + 5 + cellWidth * index + cellWidth / 2;
        const label = headerLabels[item] ? `${headerLabels[item]}: ` : "";
        const lines = pdf.splitTextToSize(`${label}${value}`, Math.max(cellWidth - 5, 20)) as string[];
        pdf.text(lines, cellX, y + 2, { align: "center" });
      });
      y += 16;
    } else {
      orderedHeaderItems.forEach((item) => {
        const value = headerItems[item];
        pdf.setFont(headerFont, item === "schoolName" || item === "examName" ? "bold" : "normal");
        pdf.setFontSize(
          item === "schoolName"
            ? headingSize
            : item === "examName"
            ? Math.max(headingSize - 3, 14)
            : 9.5
        );
        pdf.text(headerLabels[item] ? `${headerLabels[item]}: ${value}` : value, x, y, { align });
        y += item === "schoolName" ? 9 : item === "examName" ? 7 : 5;
      });
    }

    y += 8;
    pdf.setDrawColor(template.headerColor || "#7a233b");
    pdf.roundedRect(margin, y, contentWidth, 18, 2, 2);
    pdf.setFont(bodyFont, "normal");
    pdf.setFontSize(9.5);
    pdf.setTextColor("#3f3832");
    pdf.text("Name: __________________________________", margin + 5, y + 7);
    pdf.text("Roll No: __________________", pageWidth - margin - 5, y + 7, { align: "right" });
    pdf.text(`Maximum Marks: ${paper.totalMarks || 0}`, pageWidth - margin - 5, y + 14, { align: "right" });
    y += 27;

    if (paper.instructions?.trim()) {
      pdf.setFont(bodyFont, "bold");
      pdf.setFontSize(11);
      pdf.text("General Instructions", margin, y);
      y += 6;
      pdf.setFont(bodyFont, "normal");
      pdf.setFontSize(9.2);

      paper.instructions
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .forEach((instruction) => {
          const lines = pdf.splitTextToSize(`• ${instruction}`, contentWidth - 2) as string[];
          ensure(lines.length * 4.2 + 2);
          pdf.text(lines, margin, y);
          y += lines.length * 4.2 + 1.5;
        });
      y += 5;
    }

    pdf.setFillColor(template.headerColor || "#7a233b");
    pdf.roundedRect(margin, y, contentWidth, 9, 2, 2, "F");
    pdf.setTextColor("#ffffff");
    pdf.setFont(bodyFont, "bold");
    pdf.setFontSize(10);
    pdf.text("QUESTION PAPER", pageWidth / 2, y + 6, { align: "center" });
    y += 16;

    pdf.setTextColor(template.questionColor || "#2f261f");

    for (const [index, q] of paper.questions.entries()) {
      const questionText = `${index + 1}. ${q.stem || ""}`;
      const questionLines = pdf.splitTextToSize(questionText, contentWidth - 14) as string[];
      ensure(questionLines.length * 5 + 18);

      pdf.setFont(bodyFont, "bold");
      pdf.setFontSize(questionSize);
      pdf.text(questionLines, margin, y);
      y += questionLines.length * 5 + 2;

      if (q.options?.length) {
        pdf.setFont(bodyFont, "normal");
        pdf.setFontSize(Math.max(questionSize - 1, 9));
        for (const option of q.options) {
          const lines = pdf.splitTextToSize(`${option.id}. ${option.text}`, contentWidth - 14) as string[];
          ensure(lines.length * 4.5 + 3);
          pdf.text(lines, margin + 6, y);
          y += lines.length * 4.5 + 1.5;
        }
      }

      for (const asset of getQuestionImages(q)) {
        const imagePath = asset.url || asset.src || asset.path || asset.file || "";
        const data = await imageToDataURL(imagePath);
        if (!data) continue;
        ensure(60);
        pdf.addImage(data, "PNG", margin + 8, y, Math.min(contentWidth - 16, 145), 52, undefined, "FAST");
        y += 57;
      }

      if (q.orQuestions?.length) {
        for (const orQ of q.orQuestions) {
          ensure(14);
          pdf.setFont(bodyFont, "bold");
          pdf.setFontSize(9);
          pdf.text("OR", pageWidth / 2, y, { align: "center" });
          y += 5;

          const orLines = pdf.splitTextToSize(orQ.stem || "", contentWidth - 18) as string[];
          ensure(orLines.length * 4.5 + 12);
          pdf.setFont(bodyFont, "normal");
          pdf.setFontSize(questionSize - 0.5);
          pdf.text(orLines, margin + 6, y);
          y += orLines.length * 4.5 + 2;
        }
      }

      if (template.showMarks && q.marks !== undefined) {
        pdf.setFont(bodyFont, "normal");
        pdf.setFontSize(8.5);
        pdf.setTextColor("#746b64");
        pdf.text(`[${q.marks} Marks]`, pageWidth - margin, y, { align: "right" });
        pdf.setTextColor(template.questionColor || "#2f261f");
        y += 4;
      }

      pdf.setDrawColor(230, 224, 218);
      pdf.line(margin, y + 2, pageWidth - margin, y + 2);
      y += template.spacing === "compact" ? 7 : template.spacing === "loose" ? 13 : 10;
    }

    footer();
    pdf.save(`${paper.title || "Question-Paper"}.pdf`);
  };

  const downloadDOCX = async () => {
    if (!paper) return;
    const children: Paragraph[] = [];

    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        heading: HeadingLevel.TITLE,
        children: [new TextRun({ text: paper.schoolName, bold: true, size: 34 })],
      })
    );
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: paper.examName || paper.title, bold: true, size: 26 })],
      })
    );
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        text: `${paper.className}  •  ${paper.subjectName}`,
      })
    );
    children.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        text: `Date: ${paper.examDate || "—"}    |    Time: ${paper.time || "—"}    |    Maximum Marks: ${paper.totalMarks}`,
      })
    );
    children.push(new Paragraph(""));

    if (paper.instructions?.trim()) {
      children.push(new Paragraph({ children: [new TextRun({ text: "General Instructions", bold: true })] }));
      paper.instructions.split("\n").filter(Boolean).forEach((line) => {
        children.push(new Paragraph({ text: line }));
      });
      children.push(new Paragraph(""));
    }

    paper.questions.forEach((q, index) => {
      children.push(
        new Paragraph({
          children: [new TextRun({ text: `${index + 1}. ${q.stem}`, bold: true })],
        })
      );

      q.options?.forEach((option) => {
        children.push(new Paragraph({ text: `${option.id}. ${option.text}` }));
      });

      if (q.orQuestions?.length) {
        q.orQuestions.forEach((orQ) => {
          children.push(new Paragraph({ children: [new TextRun({ text: "OR", bold: true })] }));
          children.push(new Paragraph({ text: orQ.stem }));
          orQ.options?.forEach((option) => {
            children.push(new Paragraph({ text: `${option.id}. ${option.text}` }));
          });
        });
      }
      children.push(new Paragraph(""));
    });

    children.push(new Paragraph({ text: paper.template?.footer || "All the Best!" }));

    const doc = new Document({ sections: [{ children }] });
    saveAs(await Packer.toBlob(doc), `${paper.title || "Question-Paper"}.docx`);
  };

  const downloadAnswerKey = () => {
    if (!paper) return;

    const pdf = new jsPDF({ unit: "mm", format: "a4" });
    const margin = 18;
    const pageWidth = 210;
    const pageHeight = 297;
    const contentWidth = pageWidth - margin * 2;
    const bodyFont = fontForPdf(template.fontFamily);
    let y = margin;

    const addFooter = () => {
      pdf.setFont(bodyFont, "normal");
      pdf.setFontSize(8);
      pdf.setTextColor("#766e68");
      pdf.text(template.footer || "Answer Key", margin, pageHeight - 8);
      pdf.text(`Page ${pdf.getNumberOfPages()}`, pageWidth - margin, pageHeight - 8, { align: "right" });
    };

    const addHeader = () => {
      pdf.setFillColor(template.headerBackgroundColor || "#f6f0e8");
      pdf.roundedRect(margin, y, contentWidth, 25, 3, 3, "F");
      pdf.setTextColor(template.headerTextColor || template.headerColor || "#2f261f");
      pdf.setFont(bodyFont, "bold");
      pdf.setFontSize(15);
      pdf.text("ANSWER KEY", pageWidth / 2, y + 9, { align: "center" });
      pdf.setFont(bodyFont, "normal");
      pdf.setFontSize(8.5);
      pdf.text(
        [paper.schoolName, paper.subjectName, paper.className].filter(Boolean).join("  •  "),
        pageWidth / 2,
        y + 17,
        { align: "center" }
      );
      y += 34;
    };

    const ensure = (height: number) => {
      if (y + height > pageHeight - 15) {
        addFooter();
        pdf.addPage();
        y = margin;
        addHeader();
      }
    };

    addHeader();

    paper.questions.forEach((q, index) => {
      const details = getAnswerDetails(q);
      const type = getQuestionTypeLabel(q);
      const answer = details.optionId && details.answerText
        ? `${details.optionId}. ${details.answerText}`
        : details.optionId || details.answerText || "Answer not available in dataset";

      const questionLines = pdf.splitTextToSize(`${index + 1}. ${q.stem || ""}`, contentWidth - 30) as string[];
      ensure(questionLines.length * 4.8 + 23);

      pdf.setFillColor("#faf8f5");
      pdf.roundedRect(margin, y - 4, contentWidth, Math.max(18, questionLines.length * 4.8 + 14), 2, 2, "F");

      pdf.setTextColor("#27221f");
      pdf.setFont(bodyFont, "bold");
      pdf.setFontSize(10.5);
      pdf.text(questionLines, margin + 5, y);
      y += questionLines.length * 4.8 + 2;

      pdf.setFont(bodyFont, "bold");
      pdf.setFontSize(10);
      pdf.setTextColor(template.headerColor || "#7a233b");
      const answerLines = pdf.splitTextToSize(`Answer: ${answer}`, contentWidth - 12) as string[];
      pdf.text(answerLines, margin + 5, y);
      y += answerLines.length * 4.5 + 1;

      if (type) {
        pdf.setFont(bodyFont, "normal");
        pdf.setFontSize(8);
        pdf.setTextColor("#77706b");
        pdf.text(`Type: ${type}${q.marks !== undefined ? `  •  ${q.marks} Marks` : ""}`, margin + 5, y);
        y += 4;
      }

      if (details.explanation) {
        const explanationLines = pdf.splitTextToSize(`Explanation: ${details.explanation}`, contentWidth - 12) as string[];
        ensure(explanationLines.length * 4 + 4);
        pdf.setFont(bodyFont, "normal");
        pdf.setFontSize(8.5);
        pdf.setTextColor("#4d4743");
        pdf.text(explanationLines, margin + 5, y);
        y += explanationLines.length * 4 + 2;
      }

      y += 6;
    });

    addFooter();
    pdf.save(`${paper.title || "Question-Paper"}-Answer-Key.pdf`);
  };

  if (!paper) {
    return (
      <div className="min-h-screen bg-[#f4f1ed] flex items-center justify-center">
        <div className="rounded-2xl bg-white px-8 py-7 shadow-sm border border-[#e6dfd8] text-center">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-4 border-[#e9e1d9] border-t-[#7a233b]" />
          <p className="font-semibold text-[#302a26]">Preparing your preview…</p>
          <p className="mt-1 text-sm text-[#8a817a]">Loading the generated paper</p>
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f4ede6] text-[#252321] print:bg-white">
      <style jsx global>{`
        @media print {
          body { background: white !important; }
          .preview-no-print { display: none !important; }
          .paper-preview-shell { box-shadow: none !important; margin: 0 !important; }
          .paper-page { width: 100% !important; min-height: auto !important; box-shadow: none !important; }
        }
      `}</style>

      {/* Editor-style top header */}
      <header className="preview-no-print sticky top-0 z-40 border-b border-[#ded9d4] bg-white shadow-[0_2px_12px_rgba(40,34,29,0.06)]">
        <div className="mx-auto flex max-w-[1700px] items-center justify-between gap-4 px-5 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7a233b] text-lg font-black text-white shadow-sm">
              P
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8a8580]">Paper Tree</div>
              <h1 className="truncate text-lg font-bold text-[#292724]">
                {paper.title || paper.examName || "Question Paper"}
              </h1>
            </div>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <button
              onClick={() => setActivePanel("preview")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activePanel === "preview"
                  ? "bg-[#7a233b] text-white"
                  : "text-[#65605b] hover:bg-[#f2efec]"
              }`}
            >
              Preview
            </button>
            <button
              onClick={() => setActivePanel("answers")}
              className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                activePanel === "answers"
                  ? "bg-[#7a233b] text-white"
                  : "text-[#65605b] hover:bg-[#f2efec]"
              }`}
            >
              Answer Key <span className="ml-1 rounded-full bg-black/10 px-1.5 py-0.5 text-[10px]">{answerCount}</span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => setShowControls((v) => !v)}
              className="rounded-lg border border-[#d9d3ce] bg-white px-3 py-2 text-sm font-semibold text-[#514c47] hover:bg-[#faf8f6]"
            >
              {showControls ? "Hide Tools" : "Customize"}
            </button>
            <button
              onClick={() => window.print()}
              className="rounded-lg border border-[#d9d3ce] bg-white px-3 py-2 text-sm font-semibold text-[#514c47] hover:bg-[#faf8f6]"
            >
              Print
            </button>
          </div>
        </div>

        {/* Paper information row — deliberately close to the reference screenshot */}
        <div className="border-t border-[#eeeae6] bg-[#fbfaf9]">
          <div className="mx-auto grid max-w-[1700px] grid-cols-1 gap-0 md:grid-cols-3">
            <div className="border-b border-[#eeeae6] px-5 py-3 md:border-b-0 md:border-r">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#98918b]">Test / Exam Name</p>
              <p className="mt-0.5 text-sm font-bold text-[#35312e]">{paper.examName || paper.title || "Question Paper"}</p>
            </div>
            <div className="border-b border-[#eeeae6] px-5 py-3 md:border-b-0 md:border-r">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#98918b]">Standard</p>
              <p className="mt-0.5 text-sm font-bold text-[#35312e]">{paper.className || "—"}</p>
            </div>
            <div className="px-5 py-3">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#98918b]">Subject</p>
              <p className="mt-0.5 text-sm font-bold text-[#35312e]">{paper.subjectName || "—"}</p>
            </div>
          </div>
        </div>
      </header>

      {/* Full visual editor */}
      {showControls && (
        <section className="preview-no-print border-b border-[#e6d8cf] bg-[#fffaf5]">
          <div className="mx-auto max-w-[1700px] px-4 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 border-b border-[#eaded5] pb-3">
              {[
                ["layout", "Layout", SlidersHorizontal],
                ["type", "Typography", Type],
                ["color", "Colors", Palette],
                ["header", "Header order", Rows3],
              ].map(([key, label, Icon]: any) => (
                <button
                  key={key}
                  onClick={() => setEditorSection(key)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                    editorSection === key
                      ? "bg-[#7a233b] text-white shadow-sm"
                      : "text-[#6b5b53] hover:bg-[#f5eae3]"
                  }`}
                >
                  <Icon size={15} /> {label}
                </button>
              ))}
              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={() => setShowControls(false)}
                  className="rounded-lg border border-[#dfd1c8] bg-white px-3 py-2 text-xs font-bold text-[#695b53]"
                >
                  Hide editor
                </button>
                <button
                  onClick={savePreset}
                  className="rounded-lg bg-[#7a233b] px-3 py-2 text-xs font-bold text-white"
                >Save layout</button>
                <button
                  onClick={resetTemplate}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#dfd1c8] bg-white px-3 py-2 text-xs font-bold text-[#695b53]"
                >
                  <RotateCcw size={14} /> Reset
                </button>
              </div>
            </div>

            {editorSection === "layout" && (
              <div className="grid gap-3 pt-4 md:grid-cols-5">
                <div className="rounded-xl border border-[#e7d9d0] bg-white p-3">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">Paper flow</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setLayoutDirection("horizontal")} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold ${layoutDirection === "horizontal" ? "border-[#7a233b] bg-[#f6e9e8] text-[#7a233b]" : "border-[#e4d9d2] text-[#6c615b]"}`}><Columns2 size={15}/> Horizontal</button>
                    <button onClick={() => setLayoutDirection("vertical")} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-bold ${layoutDirection === "vertical" ? "border-[#7a233b] bg-[#f6e9e8] text-[#7a233b]" : "border-[#e4d9d2] text-[#6c615b]"}`}><Rows3 size={15}/> Vertical</button>
                  </div>
                </div>
                <div className="rounded-xl border border-[#e7d9d0] bg-white p-3">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">Page orientation</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setPageOrientation("portrait")} className={`rounded-lg border px-3 py-2 text-xs font-bold ${pageOrientation === "portrait" ? "border-[#7a233b] bg-[#f6e9e8] text-[#7a233b]" : "border-[#e4d9d2] text-[#6c615b]"}`}>Portrait</button>
                    <button onClick={() => setPageOrientation("landscape")} className={`rounded-lg border px-3 py-2 text-xs font-bold ${pageOrientation === "landscape" ? "border-[#7a233b] bg-[#f6e9e8] text-[#7a233b]" : "border-[#e4d9d2] text-[#6c615b]"}`}>Landscape</button>
                  </div>
                </div>
                <label className="rounded-xl border border-[#e7d9d0] bg-white p-3">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">Margins</p>
                  <select value={String(template.margin || "20")} onChange={e => updateTemplate("margin", e.target.value)} className="w-full rounded-lg border border-[#e1d5cd] bg-[#fffaf5] px-3 py-2 text-xs font-bold text-[#554b45] outline-none"><option value="16">Narrow</option><option value="20">Standard</option><option value="28">Wide</option></select>
                </label>
                <label className="rounded-xl border border-[#e7d9d0] bg-white p-3">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">Question spacing</p>
                  <select value={template.spacing || "normal"} onChange={e => updateTemplate("spacing", e.target.value)} className="w-full rounded-lg border border-[#e1d5cd] bg-[#fffaf5] px-3 py-2 text-xs font-bold text-[#554b45] outline-none"><option value="compact">Compact</option><option value="normal">Comfortable</option><option value="loose">Spacious</option></select>
                </label>
                <div className="rounded-xl border border-[#e7d9d0] bg-white p-3">
                  <p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">Display</p>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => updateTemplate("showMarks", !template.showMarks)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${template.showMarks ? "border-[#7a233b] bg-[#7a233b] text-white" : "border-[#e4d9d2] text-[#6c615b]"}`}>Marks</button>
                    <button onClick={() => updateTemplate("showPageNumbers", !template.showPageNumbers)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${template.showPageNumbers ? "border-[#7a233b] bg-[#7a233b] text-white" : "border-[#e4d9d2] text-[#6c615b]"}`}>Page no.</button>
                  </div>
                </div>
              </div>
            )}

            {editorSection === "type" && (
              <div className="grid gap-3 pt-4 md:grid-cols-4">
                <label className="rounded-xl border border-[#e7d9d0] bg-white p-3 md:col-span-2"><p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">Question font</p><select value={template.fontFamily || "Georgia"} onChange={e => updateTemplate("fontFamily", e.target.value)} className="w-full rounded-lg border border-[#e1d5cd] bg-[#fffaf5] px-3 py-2 text-sm font-bold text-[#554b45] outline-none">{bodyFonts.map(font => <option key={font}>{font}</option>)}</select></label>
                <label className="rounded-xl border border-[#e7d9d0] bg-white p-3 md:col-span-2"><p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">Header font</p><select value={template.headerFontFamily || template.fontFamily || "Georgia"} onChange={e => updateTemplate("headerFontFamily", e.target.value)} className="w-full rounded-lg border border-[#e1d5cd] bg-[#fffaf5] px-3 py-2 text-sm font-bold text-[#554b45] outline-none">{bodyFonts.map(font => <option key={font}>{font}</option>)}</select></label>
                <label className="rounded-xl border border-[#e7d9d0] bg-white p-3"><p className="mb-2 flex justify-between text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]"><span>Heading</span><span>{template.headingFont || 20}px</span></p><input type="range" min="16" max="32" value={Number(template.headingFont || 20)} onChange={e => updateTemplate("headingFont", Number(e.target.value))} className="w-full accent-[#7a233b]"/></label>
                <label className="rounded-xl border border-[#e7d9d0] bg-white p-3"><p className="mb-2 flex justify-between text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]"><span>Question</span><span>{template.questionFont || 12}px</span></p><input type="range" min="9" max="18" value={Number(template.questionFont || 12)} onChange={e => updateTemplate("questionFont", Number(e.target.value))} className="w-full accent-[#7a233b]"/></label>
                <label className="rounded-xl border border-[#e7d9d0] bg-white p-3"><p className="mb-2 flex justify-between text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]"><span>Footer</span><span>{template.footerFontSize || 8.5}px</span></p><input type="range" min="7" max="13" step="0.5" value={Number(template.footerFontSize || 8.5)} onChange={e => updateTemplate("footerFontSize", Number(e.target.value))} className="w-full accent-[#7a233b]"/></label>
                <div className="rounded-xl border border-[#e7d9d0] bg-white p-3"><p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">Header alignment</p><div className="flex gap-2">{[["left",AlignLeft],["center",AlignCenter],["right",AlignRight]].map(([v,Icon]:any)=><button key={v} onClick={()=>updateTemplate("headerAlignment",v)} className={`rounded-lg border p-2 ${template.headerAlignment===v?"border-[#7a233b] bg-[#f6e9e8] text-[#7a233b]":"border-[#e4d9d2] text-[#6c615b]"}`}><Icon size={16}/></button>)}</div></div>
              </div>
            )}

            {editorSection === "color" && (
              <div className="grid gap-3 pt-4 md:grid-cols-4">
                {[["Burgundy / accent","headerColor","#7a233b"],["Header background","headerBackgroundColor","#f8eee6"],["Header text","headerTextColor","#5c2633"],["Question text","questionColor","#2f2925"],["Footer text","footerTextColor","#756b64"]].map(([label,key,fallback]:any)=><label key={key} className="rounded-xl border border-[#e7d9d0] bg-white p-3"><p className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#927e73]">{label}</p><div className="flex items-center gap-2"><input type="color" value={String((template as any)[key] || fallback)} onChange={e=>updateTemplate(key as any,e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-[#ded2ca] bg-white p-1"/><input value={String((template as any)[key] || fallback)} onChange={e=>updateTemplate(key as any,e.target.value)} className="min-w-0 flex-1 rounded-lg border border-[#e1d5cd] bg-[#fffaf5] px-3 py-2 text-xs font-bold uppercase text-[#554b45] outline-none"/></div></label>)}
                <div className="rounded-xl border border-[#e7d9d0] bg-[#fffaf5] p-3 md:col-span-3"><p className="text-xs font-extrabold text-[#7a233b]">Paper Tree theme</p><p className="mt-1 text-xs leading-5 text-[#796b63]">Cream paper, warm beige surfaces and burgundy accents are the default. You can still customize every color above.</p></div>
              </div>
            )}

            {editorSection === "header" && (
              <div className="pt-4">
                <div className="rounded-xl border border-[#e7d9d0] bg-white p-4">
                  <div className="mb-3 flex items-center justify-between gap-3"><div><p className="text-sm font-extrabold text-[#4f4039]">Arrange every header field</p><p className="text-xs text-[#8c7b71]">Drag the pills into the exact order you want on the paper.</p></div><span className="rounded-full bg-[#f6e9e8] px-3 py-1 text-[10px] font-extrabold text-[#7a233b]">Live preview</span></div>
                  <DndContext collisionDetection={closestCenter} onDragEnd={handleHeaderDragEnd}><SortableContext items={headerOrder} strategy={verticalListSortingStrategy}><div className="flex flex-wrap gap-2">{headerOrder.map(item => <HeaderItem key={item} id={item}><span className="font-semibold">{({schoolName:"School name",examName:"Exam name",className:"Standard",subjectName:"Subject",examDate:"Date",time:"Time",totalMarks:"Maximum marks"} as any)[item] || item}</span></HeaderItem>)}</div></SortableContext></DndContext>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Main paper */}
      <section className="mx-auto max-w-[1700px] px-3 py-5 pb-28 sm:px-5">
        {activePanel === "answers" ? (
          <AnswerKeyPreview paper={paper} template={template} />
        ) : (
          <div className="overflow-auto rounded-xl border border-[#d8d2cc] bg-[#d6d2ce] p-3 shadow-inner sm:p-5">
            <article
              className="paper-page paper-preview-shell mx-auto bg-white shadow-[0_10px_35px_rgba(37,32,28,0.18)] transition-transform duration-200"
              style={{
                width: `${(pageOrientation === "landscape" ? 297 : 210) * (zoom / 100)}mm`,
                minHeight: `${(pageOrientation === "landscape" ? 210 : 297) * (zoom / 100)}mm`,
                fontFamily: template.fontFamily || "Georgia",
                color: template.questionColor || "#2f2925",
                backgroundColor: "#fffdf9",
              }}
            >
              {/* Actual printable header */}
              <div
                className="mx-auto"
                style={{ width: "calc(100% - 34px)", paddingTop: 26, paddingBottom: 12 }}
              >
                <div
                  className="border-b-2 px-6 pb-5 text-center"
                  style={{
                    borderColor: template.headerColor || "#252f63",
                    color: template.headerTextColor || template.headerColor || "#252f63",
                  }}
                >
                  <DndContext collisionDetection={closestCenter} onDragEnd={handleHeaderDragEnd}>
                    <SortableContext items={headerOrder} strategy={verticalListSortingStrategy}>
                      <div className={layoutDirection === "horizontal" ? "flex flex-wrap items-center justify-center gap-x-5 gap-y-2" : "space-y-1 text-center"}>
                        {headerOrder.map((item) => {
                          let value: ReactNode = null;
                          if (item === "schoolName") value = <div style={{ fontSize: template.headingFont, fontFamily: template.headerFontFamily || template.fontFamily }} className="font-extrabold tracking-tight">{paper.schoolName}</div>;
                          if (item === "examName") value = <div style={{ fontFamily: template.headerFontFamily || template.fontFamily }} className="mt-1 text-lg font-bold text-[#4a302f]">{paper.examName || paper.title}</div>;
                          if (item === "className") value = <span className="font-semibold text-[#4f4944]">Standard: {paper.className}</span>;
                          if (item === "subjectName") value = <span className="ml-4 font-semibold text-[#4f4944]">Subject: {paper.subjectName}</span>;
                          if (item === "examDate") value = <span className="ml-4 text-xs text-[#706963]">Date: {paper.examDate}</span>;
                          if (item === "time") value = <span className="ml-4 text-xs text-[#706963]">Time: {paper.time}</span>;
                          if (item === "totalMarks") value = <span className="ml-4 text-xs font-bold text-[#706963]">Maximum Marks: {paper.totalMarks}</span>;
                          return <HeaderItem key={item} id={item}>{value}</HeaderItem>;
                        })}
                      </div>
                    </SortableContext>
                  </DndContext>
                </div>

                <div className={layoutDirection === "horizontal" ? "mt-4 grid grid-cols-3 gap-4 text-xs text-[#403b37]" : "mt-4 space-y-2 text-xs text-[#403b37]"}>
                  <div><span className="font-bold">Student Name:</span> <span className="ml-1">_____________________</span></div>
                  <div className="text-center"><span className="font-bold">Section:</span> <span className="ml-1">__________</span></div>
                  <div className="text-right"><span className="font-bold">Roll No.:</span> <span className="ml-1">__________</span></div>
                </div>
              </div>

              <div className="mx-auto px-9 pb-12" style={{ fontSize: `${template.questionFont}px` }}>
                {paper.instructions?.trim() && (
                  <section className="mb-6 border-b border-[#ded8d2] pb-5">
                    <div className="mb-2 flex items-center justify-between">
                      <h2 className="text-sm font-extrabold uppercase tracking-[0.08em] text-[#7a233b]">Instructions</h2>
                      <span className="text-[10px] font-semibold text-[#8d8580]">Read carefully before starting</span>
                    </div>
                    <div className="space-y-1.5 text-sm leading-6 text-[#4a4541]">
                      {paper.instructions.split("\n").filter(Boolean).map((line, index) => (
                        <p key={index} className="flex gap-2">
                          <span className="font-bold text-[#7a233b]">{index + 1}.</span>
                          <span>{line.replace(/^\s*\d+[.)]\s*/, "")}</span>
                        </p>
                      ))}
                    </div>
                  </section>
                )}

                <div className="mb-5 flex items-center gap-3">
                  <span className="h-px flex-1 bg-[#d9d3ce]" />
                  <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#7a233b]">Questions</span>
                  <span className="h-px flex-1 bg-[#d9d3ce]" />
                </div>

                <div className="space-y-7">
                  {paper.questions.map((q, index) => (
                    <QuestionPreview key={q.id} question={q} index={index} template={template} />
                  ))}
                </div>

                <div className="mt-12 border-t border-[#d9d3ce] pt-4 text-xs text-[#817a74]">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <span>{template.footer || "All the Best!"}</span>
                    {template.showPageNumbers && <span>Page 1</span>}
                  </div>
                </div>
              </div>
            </article>
          </div>
        )}
      </section>

      {/* Bottom action bar like the reference, but branded for Paper Tree */}
      <div className="preview-no-print fixed bottom-0 left-0 right-0 z-40 border-t border-[#d8d2cc] bg-white/95 px-4 py-3 shadow-[0_-8px_25px_rgba(36,31,27,0.10)] backdrop-blur">
        <div className="mx-auto flex max-w-[1700px] flex-wrap items-center justify-center gap-2 sm:justify-end">
          <button onClick={() => { localStorage.setItem("builderReturnFromPreview", "true"); window.location.href = "/builders"; }} className="rounded-lg border border-[#d6d0ca] bg-white px-4 py-2.5 text-sm font-bold text-[#4e4945] hover:bg-[#f8f6f4]">Back to Builder</button>
          <button onClick={() => window.print()} className="rounded-lg border border-[#d6d0ca] bg-white px-4 py-2.5 text-sm font-bold text-[#4e4945] hover:bg-[#f8f6f4]">Print</button>
          <button onClick={downloadPDF} className="rounded-lg bg-[#7a233b] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#1d2550]">Open / Download PDF</button>
          <button onClick={downloadDOCX} className="rounded-lg border border-[#d6d0ca] bg-white px-4 py-2.5 text-sm font-bold text-[#4e4945] hover:bg-[#f8f6f4]">Download DOCX</button>
          <button onClick={downloadAnswerKey} className="rounded-lg border border-[#c9cde0] bg-[#f4f5fb] px-4 py-2.5 text-sm font-bold text-[#7a233b] hover:bg-[#e9ebf7]">Download Answer Key</button>
          <button onClick={() => setActivePanel(activePanel === "preview" ? "answers" : "preview")} className="rounded-lg bg-[#eeeae6] px-4 py-2.5 text-sm font-bold text-[#4e4945] hover:bg-[#e5e0dc]">
            {activePanel === "preview" ? "View Answers" : "View Paper"}
          </button>
        </div>
      </div>
    </main>
  );
}

function QuestionPreview({
  question,
  index,
  template,
}: {
  question: Question;
  index: number;
  template: PaperData["template"];
}) {
  const images = getQuestionImages(question);

  return (
    <article className="break-inside-avoid rounded-xl border-b border-[#ebe5df] pb-6 last:border-b-0">
      <div className="flex items-start gap-3">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#f0e5e7] text-xs font-extrabold text-[#7a233b]">
          {index + 1}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-5">
            <p
              className="font-semibold leading-7"
              style={{
                lineHeight: template.spacing === "compact" ? 1.4 : template.spacing === "loose" ? 1.85 : 1.6,
              }}
            >
              {question.stem}
            </p>
            {template.showMarks && question.marks !== undefined && (
              <span className="shrink-0 rounded-full border border-[#ded5ce] px-2.5 py-1 text-[11px] font-bold text-[#746b64]">
                {question.marks} {Number(question.marks) === 1 ? "mark" : "marks"}
              </span>
            )}
          </div>


          {question.options?.length ? (
            <div className="mt-4 grid gap-2 sm:grid-cols-2" style={{ fontSize: `${Math.max(Number(template.questionFont || 12) - 1, 10)}px` }}>
              {question.options.map((option) => (
                <div key={option.id} className="flex gap-2 rounded-lg border border-[#eee8e2] px-3 py-2 leading-6">
                  <span className="font-bold text-[#7a233b]">{option.id}.</span>
                  <span>{option.text}</span>
                </div>
              ))}
            </div>
          ) : null}

          {images.length > 0 && (
            <div className="mt-4 space-y-3 rounded-xl bg-[#faf8f6] p-3">
              {images.map((asset, imageIndex) => {
                const path = asset.url || asset.src || asset.path || asset.file || "";
                return (
                  <figure key={`${question.id}-image-${imageIndex}`} className="text-center">
                    <img
                      src={path}
                      alt={asset.alt || asset.alt_text || `Figure for question ${index + 1}`}
                      className="mx-auto max-h-[330px] max-w-full object-contain"
                      onError={(event) => {
                        event.currentTarget.style.display = "none";
                      }}
                    />
                    {(asset.alt || asset.alt_text) && (
                      <figcaption className="mt-2 text-xs text-[#8b8179]">{asset.alt || asset.alt_text}</figcaption>
                    )}
                  </figure>
                );
              })}
            </div>
          )}

          {question.orQuestions?.length ? (
            <div className="mt-5 space-y-4 rounded-xl border border-dashed border-[#cfc3bb] bg-[#fcfaf8] p-4">
              {question.orQuestions.map((orQ, orIndex) => (
                <div key={`${orQ.id}-${orIndex}`}>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="h-px flex-1 bg-[#e0d7d0]" />
                    <span className="text-[10px] font-extrabold tracking-[0.18em] text-[#7a233b]">OR</span>
                    <span className="h-px flex-1 bg-[#e0d7d0]" />
                  </div>
                  <p className="leading-7">{orQ.stem}</p>
                  {orQ.options?.length ? (
                    <div className="mt-3 space-y-2 pl-2 text-sm">
                      {orQ.options.map((option) => (
                        <div key={option.id} className="flex gap-2"><b>{option.id}.</b><span>{option.text}</span></div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function AnswerKeyPreview({
  paper,
  template,
}: {
  paper: PaperData;
  template: PaperData["template"];
}) {
  return (
    <div className="rounded-2xl border border-[#e3dbd4] bg-white p-5 shadow-[0_8px_30px_rgba(62,45,34,0.05)]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#eee7e1] pb-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#8a817a]">Teacher copy</p>
          <h2 className="mt-1 text-2xl font-extrabold text-[#292522]">Answer Key</h2>
          <p className="mt-1 text-sm text-[#817870]">Answers, question types and explanations in one clean view.</p>
        </div>
        <div className="rounded-xl bg-[#f7f1eb] px-4 py-3 text-right">
          <p className="text-2xl font-extrabold text-[#7a233b]">{paper.questions.length}</p>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8a817a]">Questions</p>
        </div>
      </div>

      <div className="space-y-3">
        {paper.questions.map((question, index) => {
          const details = getAnswerDetails(question);
          const type = getQuestionTypeLabel(question);
          const answer = details.optionId && details.answerText
            ? `${details.optionId}. ${details.answerText}`
            : details.optionId || details.answerText || "Answer not available in dataset";

          return (
            <article key={question.id} className="rounded-xl border border-[#e6dfd8] bg-[#fffdfb] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#f0e5e7] text-xs font-extrabold text-[#7a233b]">{index + 1}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="font-semibold leading-6 text-[#312c28]">{question.stem}</p>
                    {question.marks !== undefined && <span className="text-xs font-semibold text-[#8a817a]">{question.marks} marks</span>}
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-[#7a233b] px-2.5 py-1 text-xs font-bold text-white">Answer</span>
                    {type && <span className="rounded-lg bg-[#f4efea] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#7d736c]">{type}</span>}
                  </div>
                  <p className="mt-2 rounded-lg bg-[#faf6f2] px-3 py-2 text-sm font-semibold leading-6 text-[#403934]">{answer}</p>
                  {details.explanation && (
                    <p className="mt-2 text-xs leading-5 text-[#756c65]"><span className="font-bold">Explanation:</span> {details.explanation}</p>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-5 rounded-xl bg-[#f7f1eb] px-4 py-3 text-xs text-[#817870]">
        <div className="flex items-center justify-between gap-4">
          <span>{template.footer || "Teacher answer copy"}</span>
          <span>Use “Download Answer Key” above for PDF</span>
        </div>
      </div>
    </div>
  );
}
