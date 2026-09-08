"use client";


import { useEffect, useState } from "react";
import jsPDF from "jspdf";
import { saveAs } from "file-saver";
import { defaultTemplate } from "@/lib/defaultTemplate";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
} from "docx";
import {
  DndContext,
  closestCenter,
} from "@dnd-kit/core";

import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";

import HeaderItem from "@/components/builder/HeaderItem";
interface Question {
  id: string;
  stem: string;
  marks?: number;

  options: {
    id: string;
    text: string;
  }[];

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

  answer?: {
    option_id: string;
    text: string;
    explanation?: string;
  };
}
interface PaperData {
  schoolName: string;
  examName: string;
  className: string;
  subjectName: string;
  examDate: string;

  title: string;
  time: string;
  totalMarks: number;
  instructions: string;

 template: {
  footerFontFamily?: string;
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

export default function PreviewPage() {
  const [paper, setPaper] = useState<PaperData | null>(null);
  const template: PaperData["template"] =
    paper?.template ?? (defaultTemplate as PaperData["template"]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [headerOrder, setHeaderOrder] = useState<string[]>([
    "schoolName",
    "examName",
    "className",
    "subjectName",
    "examDate",
    "time",
    "totalMarks",
  ]);

  useEffect(() => {
    if (paper?.headerOrder) {
      setHeaderOrder(paper.headerOrder);
    }
  }, [paper]);

  useEffect(() => {
    const savedTemplates = JSON.parse(
      localStorage.getItem("paperPresets") || "[]"
    );

    if (savedTemplates.length > 0) {
      setTemplates(savedTemplates);
      return;
    }

    const defaultTemplates = [
      {
        id: 1,
        name: "Default Template",
        ...defaultTemplate,
      },
      {
        id: 2,
        name: "Compact Template",
        ...defaultTemplate,
        spacing: "compact",
      },
    ];

    setTemplates(defaultTemplates);
    localStorage.setItem("paperTemplates", JSON.stringify(defaultTemplates));
  }, []);

  function handleHeaderDragEnd(event: any) {
  const { active, over } = event;

  if (!over || active.id === over.id) return;

  setHeaderOrder((items) => {
    const oldIndex = items.indexOf(active.id);
    const newIndex = items.indexOf(over.id);

    return arrayMove(items, oldIndex, newIndex);
  });
}
  useEffect(() => {
    const data = localStorage.getItem("paperData");

    if (data) {
      setPaper(JSON.parse(data));
    }
  }, []);
function getQuestionImages(question: Question) {
  if (!question.assets || !Array.isArray(question.assets)) {
    return [];
  }

  return question.assets.filter((asset) => {
    const imagePath =
      asset.url ||
      asset.src ||
      asset.path ||
      asset.file;

    if (!imagePath) {
      return false;
    }

    /*
     * Do NOT put source-page screenshots into the generated paper
     * unless the dataset explicitly says the figure is required.
     *
     * Real question figures are kept.
     */
    if (
      asset.role === "source_page" &&
      !question.figure_required
    ) {
      return false;
    }

    return true;
  });
}
async function imageToDataURL(
  src: string
): Promise<string | null> {
  try {
    const response = await fetch(src);

    if (!response.ok) {
      throw new Error(
        `Image request failed: ${response.status}`
      );
    }

    const blob = await response.blob();

    return await new Promise((resolve) => {
      const reader = new FileReader();

      reader.onloadend = () => {
        resolve(
          typeof reader.result === "string"
            ? reader.result
            : null
        );
      };

      reader.onerror = () => resolve(null);

      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error(
      "PDF IMAGE LOAD FAILED:",
      src,
      error
    );

    return null;
  }
};
const downloadPDF = async () => {
  if (!paper) return;

  const pdf = new jsPDF({
    unit: "mm",
    format: "a4",
  });

  // -----------------------------------------
  // TEMPLATE → PDF SETTINGS
  // -----------------------------------------

  const getMargin = () => {
    const value = template.margin;

    if (typeof value === "number") {
      return value;
    }

    if (value === "small" || value === "16") return 16;
    if (value === "medium" || value === "24") return 24;
    if (value === "large" || value === "32") return 32;

    return 20;
  };

  const margin = getMargin();

  const pageWidth = 210;
  const pageHeight = 297;
  const contentWidth = pageWidth - margin * 2;

  const getFont = (font: string) => {
    const value = String(font || "").toLowerCase();

    if (value.includes("courier")) return "courier";
    if (value.includes("helvetica") || value.includes("arial")) {
      return "helvetica";
    }

    return "times";
  };

  const bodyFont = getFont(template.fontFamily);
  const footerFont = getFont(
    template.footerFontFamily || ""
  );

  const headingSize =
    Number(template.headingFont) || 20;

  const questionSize =
    Number(template.questionFont) || 12;

  const footerSize =
    Number(template.footerFontSize) || 10;

  const questionSpacing =
    template.spacing === "compact"
      ? 7
      : template.spacing === "loose"
      ? 14
      : 10;
// -----------------------------------------
// HEADER — FOLLOW TEACHER'S HEADER ORDER
// -----------------------------------------

let y = margin;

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

const headerAlignment =
  template.headerAlignment || "center";

const headerX =
  headerAlignment === "left"
    ? margin
    : headerAlignment === "right"
    ? pageWidth - margin
    : pageWidth / 2;

const headerColor =
  template.headerTextColor ||
  template.headerColor ||
  "#2f261f";

pdf.setTextColor(headerColor);

// Optional header background
if (
  template.headerBackgroundColor &&
  template.headerBackgroundColor !== "#ffffff"
) {
  pdf.setFillColor(
    template.headerBackgroundColor
  );

  pdf.rect(
    margin,
    y - 6,
    contentWidth,
    38,
    "F"
  );
}

// Render header according to drag order
(headerOrder || [
  "schoolName",
  "examName",
  "className",
  "subjectName",
  "examDate",
  "time",
  "totalMarks",
]).forEach((item) => {
  const value = headerItems[item];

  if (!value) return;

  pdf.setFont(bodyFont, "normal");

  if (item === "schoolName") {
    pdf.setFont(bodyFont, "bold");
    pdf.setFontSize(headingSize);
  } else if (item === "examName") {
    pdf.setFont(bodyFont, "bold");
    pdf.setFontSize(
      Math.max(headingSize - 3, 14)
    );
  } else {
    pdf.setFont(bodyFont, "normal");
    pdf.setFontSize(11);
  }

  const displayValue =
    headerLabels[item]
      ? `${headerLabels[item]}: ${value}`
      : value;

  pdf.text(
    displayValue,
    headerX,
    y,
    {
      align: headerAlignment,
    }
  );

  y +=
    item === "schoolName"
      ? 10
      : item === "examName"
      ? 8
      : 6;
});

// -----------------------------------------
// DETAILS BOX
// -----------------------------------------

y += 5;

pdf.setDrawColor(
  template.headerColor || "#7a233b"
);

pdf.setLineWidth(0.45);

pdf.rect(
  margin,
  y,
  contentWidth,
  17
);

pdf.setFont(bodyFont, "normal");
pdf.setFontSize(10);

pdf.setTextColor(
  template.questionColor || "#2f261f"
);

pdf.text(
  `Name: ________________________________`,
  margin + 5,
  y + 7
);

pdf.text(
  `Roll No: __________________`,
  pageWidth - margin - 5,
  y + 7,
  { align: "right" }
);

pdf.text(
  `Date: ${paper.examDate || "____________"}`,
  margin + 5,
  y + 13
);

pdf.text(
  `Maximum Marks: ${paper.totalMarks || 0}`,
  pageWidth - margin - 5,
  y + 13,
  { align: "right" }
);

y += 26;

// -----------------------------------------
// HORIZONTAL DIVIDER
// -----------------------------------------

pdf.setDrawColor(
  template.headerColor || "#7a233b"
);

pdf.setLineWidth(0.5);

pdf.line(
  margin,
  y,
  pageWidth - margin,
  y
);

y += 9;

// -----------------------------------------
// GENERAL INSTRUCTIONS
// -----------------------------------------

if (paper.instructions?.trim()) {
  pdf.setFont(bodyFont, "bold");
  pdf.setFontSize(11);

  pdf.text(
    "General Instructions",
    margin,
    y
  );

  y += 6;

  pdf.setFont(bodyFont, "normal");
  pdf.setFontSize(9.5);

  const instructions =
    paper.instructions
      .split("\n")
      .filter(Boolean);

  for (const instruction of instructions) {
    const lines =
      pdf.splitTextToSize(
        instruction,
        contentWidth - 5
      );

    pdf.text(
      lines,
      margin + 3,
      y
    );

    y +=
      lines.length * 4.2 +
      1.5;
  }

  y += 5;

  pdf.setDrawColor(180, 180, 180);
  pdf.setLineWidth(0.25);

  pdf.line(
    margin,
    y,
    pageWidth - margin,
    y
  );

  y += 9;
}

  // -----------------------------------------
  // QUESTIONS
  // -----------------------------------------

  for (
    const [index, q] of paper.questions.entries()
  ) {
    pdf.setFont(bodyFont, "normal");

    pdf.setFontSize(questionSize);

    pdf.setTextColor(
      template.questionColor || "#2f261f"
    );

    const questionText =
      `${index + 1}. ${q.stem}`;

    const questionLines =
      pdf.splitTextToSize(
        questionText,
        contentWidth
      );

    const questionHeight =
      questionLines.length *
      (questionSize * 0.45);

    // Page break before question
    if (
      y + questionHeight + 25 >
      pageHeight - margin
    ) {
      addFooter();
      pdf.addPage();
      y = margin;
    }

    pdf.text(
      questionLines,
      margin,
      y
    );

    y += questionHeight + 3;

    // -----------------------------------------
    // OPTIONS
    // -----------------------------------------

    if (q.options?.length) {
      pdf.setFontSize(
        Math.max(questionSize - 1, 9)
      );

      for (const option of q.options) {
        const optionText =
          `${option.id}. ${option.text}`;

        const optionLines =
          pdf.splitTextToSize(
            optionText,
            contentWidth - 8
          );

        if (
          y +
            optionLines.length * 4.5 +
            10 >
          pageHeight - margin
        ) {
          addFooter();
          pdf.addPage();
          y = margin;
        }

        pdf.text(
          optionLines,
          margin + 6,
          y
        );

        y +=
          optionLines.length * 4.5 +
          2;
      }
    }

    // -----------------------------------------
    // QUESTION IMAGE
    // -----------------------------------------

    const images =
      getQuestionImages(q);

    for (const asset of images) {
      const imagePath =
        asset.url ||
        asset.src ||
        asset.path ||
        asset.file ||
        "";

      const imageData =
        await imageToDataURL(imagePath);

      if (!imageData) continue;

      if (
        y + 60 >
        pageHeight - margin
      ) {
        addFooter();
        pdf.addPage();
        y = margin;
      }

      pdf.addImage(
        imageData,
        "PNG",
        margin,
        y,
        Math.min(
          contentWidth,
          150
        ),
        60,
        undefined,
        "FAST"
      );

      y += 65;
    }

    // -----------------------------------------
    // MARKS
    // -----------------------------------------

    if (
      template.showMarks &&
      q.marks !== undefined
    ) {
      pdf.setFontSize(9);

      pdf.text(
        `(${q.marks} Marks)`,
        pageWidth - margin,
        y,
        { align: "right" }
      );

      y += 3;
    }

    // -----------------------------------------
    // QUESTION SPACING
    // -----------------------------------------

    y += questionSpacing;

    if (
      y >
      pageHeight - margin - 20
    ) {
      addFooter();
      pdf.addPage();
      y = margin;
    }
  }

  // -----------------------------------------
  // FOOTER
  // -----------------------------------------

  addFooter();

  function addFooter() {
    const footerY =
      pageHeight - 10;

    pdf.setFont(
      footerFont,
      "normal"
    );

    pdf.setFontSize(
      footerSize
    );

    pdf.setTextColor(
      template.footerTextColor ||
        "#6f6257"
    );

    const alignment =
      template.footerAlignment ||
      "center";

    const x =
      alignment === "left"
        ? margin
        : alignment === "right"
        ? pageWidth - margin
        : pageWidth / 2;

    pdf.text(
      template.footer || "",
      x,
      footerY,
      {
        align: alignment,
      }
    );

    if (template.showPageNumbers) {
      const pageNumber =
        pdf.getNumberOfPages();

      pdf.text(
        `Page ${pageNumber}`,
        pageWidth - margin,
        footerY,
        {
          align: "right",
        }
      );
    }
  }

  pdf.save(
    `${paper.title || "Question-Paper"}.pdf`
  );
};
const downloadDOCX = async () => {
  if (!paper) return;

  const children: Paragraph[] = [];

  // Header
  children.push(
    new Paragraph({
      heading: HeadingLevel.TITLE,
      children: [
        new TextRun({
          text: paper.schoolName,
          bold: true,
          size: 36,
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: paper.examName,
          bold: true,
          size: 28,
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      text: `${paper.className} | ${paper.subjectName}`,
    })
  );

  children.push(
    new Paragraph({
      text: `Date: ${paper.examDate}`,
    })
  );

  children.push(
    new Paragraph({
      text: `Time: ${paper.time}     Maximum Marks: ${paper.totalMarks}`,
    })
  );

  children.push(new Paragraph(""));

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: "General Instructions",
          bold: true,
        }),
      ],
    })
  );

  paper.instructions.split("\n").forEach((line) => {
    children.push(
      new Paragraph({
        text: line,
      })
    );
  });

  children.push(new Paragraph(""));

  // Questions
  paper.questions.forEach((q, index) => {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `${index + 1}. ${q.stem}`,
            bold: true,
          }),
        ],
      })
    );

    q.options.forEach((option) => {
      children.push(
        new Paragraph({
          text: `${option.id}. ${option.text}`,
        })
      );
    });

    if (q.orQuestions?.length) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: "OR",
              bold: true,
            }),
          ],
        })
      );

      q.orQuestions.forEach((orQ) => {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: orQ.stem,
                bold: true,
              }),
            ],
          })
        );

        orQ.options.forEach((option) => {
          children.push(
            new Paragraph({
              text: `${option.id}. ${option.text}`,
            })
          );
        });
      });
    }

    children.push(new Paragraph(""));
  });

  children.push(
    new Paragraph({
      text: paper.template?.footer || "All the Best!",
    })
  );

  const doc = new Document({
    sections: [
      {
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);

  saveAs(blob, `${paper.title}.docx`);
};

  const downloadAnswerKey = () => {
    if (!paper) return;

    const pdf = new jsPDF();

    pdf.setFontSize(18);
    pdf.text(`${paper.title} - Answer Key`, 20, 20);

    let y = 35;

    paper.questions.forEach((q, index) => {
      const answerText = q.answer
        ? `${q.answer.option_id}. ${q.answer.text}`
        : "Answer not available";

      pdf.setFont("times", "normal");
      pdf.setFontSize(template.questionFont);
      pdf.text(`${index + 1}. ${q.stem}`, 20, y);
      y += 8;

      pdf.setFontSize(12);
      pdf.text(`Answer: ${answerText}`, 30, y);
      y += 10;

      if (template.showMarks) {
        pdf.setFontSize(10);
        pdf.text(`(${q.marks} Marks)`, 170, y - 10);
      }

      y += 8;

      if (y > 280) {
        pdf.addPage();
        y = 20;
      }
    });

    pdf.setFontSize(10);
    pdf.line(20, 280, 190, 280);
    pdf.text(template.footer, 20, 287);

    if (template.showPageNumbers) {
      pdf.text("Page 1", 170, 287);
    }

    pdf.save(`${paper.title}-Answer-Key.pdf`);
  };

  const savePreset = () => {
    if (!paper) return;

    const presetName = prompt("Preset Name");
    if (!presetName) return;

    const presets = JSON.parse(
      localStorage.getItem("paperPresets") || "[]"
    );

    presets.push({
      id: Date.now(),
      name: presetName,
      template: paper.template ?? defaultTemplate,
      headerOrder,
    });

    localStorage.setItem("paperPresets", JSON.stringify(presets));
    alert("Preset Saved!");
  };

  if (!paper) {
    return (
      <div className="p-10 text-center text-lg">
        Loading paper...
      </div>
    );
  }

 return (
  <div className="max-w-4xl mx-auto">
    <div className="mb-6">
      <label className="block font-semibold mb-2">
        Choose Template
      </label>

      <select
        className="border rounded-lg p-2 w-full"
        defaultValue=""
        onChange={(e) => {
          const temp = templates.find(
            (t: any) => t.id === Number(e.target.value)
          );

          if (!temp || !paper) return;

          setPaper({
            ...paper,
            template: temp.template,
          });
        }}
      >
        <option value="">Select Template</option>

        {templates.map((t: any) => (
          <option key={t.id} value={t.id}>
            {t.name}
          </option>
        ))}
      </select>
    </div>

    <div
      className="max-w-4xl mx-auto bg-white shadow-lg rounded-xl"
     
     style={{
  padding:
    template.margin === "small" ||
    template.margin === "16"
      ? "45px"
      : template.margin === "large" ||
        template.margin === "32"
      ? "80px"
      : "60px",

  fontFamily: template.fontFamily,
  color: template.questionColor || "#2f261f",
}}
    >
      {/* Header */}
      <div
        className="pb-5 text-center"
        style={{
          color:
            template.headerTextColor ||
            template.headerColor ||
            "#2f261f",
          fontFamily: template.fontFamily,
        }}
      >
        <DndContext
          collisionDetection={closestCenter}
          onDragEnd={handleHeaderDragEnd}
        >
          <SortableContext
            items={headerOrder}
            strategy={verticalListSortingStrategy}
          >
            {headerOrder.map((item) => {
              let value: React.ReactNode = null;

              switch (item) {
                case "schoolName":
                  value = (
                    <h1
                      style={{ fontSize: template.headingFont }}
                      className="font-bold"
                    >
                      {paper?.schoolName}
                    </h1>
                  );
                  break;

                case "examName":
                  value = (
                    <p className="mt-2 font-medium">
                      {paper?.examName}
                    </p>
                  );
                  break;

                case "className":
                  value = (
                    <p className="mt-2 font-medium">
                      {paper?.className}
                    </p>
                  );
                  break;

                case "subjectName":
                  value = (
                    <p className="font-medium">
                      {paper?.subjectName}
                    </p>
                  );
                  break;

                case "examDate":
                  value = (
                    <p>📅 {paper?.examDate}</p>
                  );
                  break;

                case "time":
                  value = (
                    <p>⏱ {paper?.time}</p>
                  );
                  break;

                case "totalMarks":
                  value = (
                    <p>📝 {paper?.totalMarks} Marks</p>
                  );
                  break;
              }

              return (
                <HeaderItem key={item} id={item}>
                  {value}
                </HeaderItem>
              );
            })}
          </SortableContext>
        </DndContext>

      <hr
  className="my-5"
  style={{
    border: "none",
    borderTop: `1.5px solid ${
      template.headerColor || "#7a233b"
    }`,
  }}
/>
      </div>

      {/* Candidate Details */}
      <div
        className="mt-7 mb-7 border-y py-4"
        style={{
          borderColor:
            template.headerColor || "#7a233b",
        }}
      >
        <div className="flex justify-between gap-8 text-sm">
          <div className="flex-1">
            Name:
            <span className="ml-2">
              __________________________________
            </span>
          </div>

          <div>
            Roll No:
            <span className="ml-2">
              __________________
            </span>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <div className="mb-8">
        <h3
          className="font-bold mb-2"
          style={{
            fontSize: `${Math.max(
              Number(template.questionFont || 12),
              12
            )}px`,
          }}
        >
          General Instructions
        </h3>

        <div
          className="space-y-1"
          style={{
            fontSize: `${Math.max(
              Number(template.questionFont || 12) - 1,
              10
            )}px`,
            lineHeight: 1.5,
          }}
        >
          {(paper.instructions ?? "")
            .split("\n")
            .filter(Boolean)
            .map((line, index) => (
              <p key={index}>{line}</p>
            ))}
        </div>
      </div>

      {/* Section */}
      <div
        className="text-center font-bold mb-8"
        style={{
          fontSize: `${Math.max(
            Number(template.headingFont || 18) - 2,
            14
          )}px`,
        }}
      >
        SECTION A
      </div>
{/* Questions */}
<div
  style={{
    fontFamily: template.fontFamily,
    color: template.questionColor || "#2f261f",
  }}
>
  {paper.questions.map((q, index) => (
    <div
      key={q.id}
      className="mb-7"
      style={{
        breakInside: "avoid",
      }}
    >
      {/* Question */}
      <div
        className="flex justify-between items-start gap-6"
        style={{
          fontSize: `${template.questionFont}px`,
          lineHeight:
            template.spacing === "compact"
              ? 1.35
              : template.spacing === "normal"
              ? 1.55
              : 1.8,
        }}
      >
        <div className="flex-1">
          <span className="font-semibold">
            {index + 1}.
          </span>{" "}
          <span>{q.stem}</span>
        </div>

        {template.showMarks && q.marks !== undefined && (
          <span
            className="whitespace-nowrap"
            style={{
              fontSize: `${Math.max(
                Number(template.questionFont || 12) - 2,
                9
              )}px`,
            }}
          >
            [{q.marks}]
          </span>
        )}
      </div>

      {/* Options */}
      {q.options?.length > 0 && (
        <div
          className="ml-7 mt-3"
          style={{
            fontSize: `${Math.max(
              Number(template.questionFont || 12) - 1,
              10
            )}px`,
            lineHeight:
              template.spacing === "compact"
                ? 1.35
                : template.spacing === "normal"
                ? 1.5
                : 1.7,
          }}
        >
          {q.options.map((option) => (
            <div
              key={option.id}
              className="mb-1.5"
            >
              <span className="inline-block w-7">
                {option.id}.
              </span>
              <span>{option.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* Question Figure */}
      {getQuestionImages(q).length > 0 && (
        <div className="mt-4 space-y-4">
          {getQuestionImages(q).map(
            (asset, imageIndex) => {
              const imagePath =
                asset.url ||
                asset.src ||
                asset.path ||
                asset.file ||
                "";

              return (
                <figure
                  key={`${q.id}-figure-${imageIndex}`}
                  className="flex flex-col items-center"
                >
                  <img
                    src={imagePath}
                    alt={
                      asset.alt ||
                      asset.alt_text ||
                      `Figure for question ${index + 1}`
                    }
                    className="max-w-full max-h-[360px] object-contain"
                    onError={(e) => {
                      console.error(
                        "PREVIEW IMAGE FAILED:",
                        imagePath
                      );

                      e.currentTarget.style.display =
                        "none";
                    }}
                  />

                  {(asset.alt ||
                    asset.alt_text) && (
                    <figcaption className="mt-2 text-xs text-gray-500 text-center">
                      {asset.alt ||
                        asset.alt_text}
                    </figcaption>
                  )}
                </figure>
              );
            }
          )}
        </div>
      )}

      {/* OR Question */}
      {q.orQuestions?.length ? (
        <div className="mt-5 ml-7">
          {q.orQuestions.map((orQ, i) => (
            <div
              key={`${orQ.id}-${i}`}
              className="mt-4"
              style={{
                breakInside: "avoid",
              }}
            >
              <div className="text-center font-semibold my-3">
                OR
              </div>

              <div
                style={{
                  fontSize: `${template.questionFont}px`,
                  lineHeight:
                    template.spacing === "compact"
                      ? 1.35
                      : template.spacing === "normal"
                      ? 1.55
                      : 1.8,
                }}
              >
                {orQ.stem}
              </div>

              {orQ.options?.length > 0 && (
                <div
                  className="ml-6 mt-3"
                  style={{
                    fontSize: `${Math.max(
                      Number(
                        template.questionFont || 12
                      ) - 1,
                      10
                    )}px`,
                  }}
                >
                  {orQ.options.map((option) => (
                    <div
                      key={option.id}
                      className="mb-1.5"
                    >
                      <span className="inline-block w-7">
                        {option.id}.
                      </span>
                      {option.text}
                    </div>
                  ))}
                </div>
              )}

              {getQuestionImages(orQ).length >
                0 && (
                <div className="mt-4 space-y-3">
                  {getQuestionImages(orQ).map(
                    (asset, imageIndex) => {
                      const imagePath =
                        asset.url ||
                        asset.src ||
                        asset.path ||
                        asset.file ||
                        "";

                      return (
                        <img
                          key={`${orQ.id}-figure-${imageIndex}`}
                          src={imagePath}
                          alt={
                            asset.alt ||
                            asset.alt_text ||
                            "OR question figure"
                          }
                          className="max-w-full max-h-[350px] object-contain mx-auto"
                        />
                      );
                    }
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  ))}
</div>

      <hr className="mt-10 mb-4" />

      <div className="flex justify-between var(--color-text-muted)500">
        <span>{template.footer}</span>

        {template.showPageNumbers && <span>Page 1</span>}
      </div>

      {/* Buttons */}
      <div className="flex gap-4 mt-8">
        <button
          onClick={() => window.print()}
          className="bg-[#7a233b]600 text-white px-5 py-2 rounded"
        >
          Print Paper
        </button>

        <button
          onClick={downloadPDF}
          className="bg-green-600 text-white px-5 py-2 rounded"
        >
          Download PDF
        </button>

        <button
          onClick={downloadAnswerKey}
          className="bg-purple-600 text-white px-5 py-2 rounded"
        >
          Download Answer Key
        </button>

        <button
          onClick={downloadDOCX}
          className="bg-[#7a233b]800 text-white px-5 py-2 rounded"
        >
          Download DOCX
        </button>

        <button
          onClick={savePreset}
          className="bg-green-600 text-white px-4 py-2 rounded-lg"
        >
          💾 Save Layout as Preset
        </button>

        <button
          onClick={() => {
            setPaper((prev) =>
              prev ? { ...prev, template: defaultTemplate } : prev
            );
            localStorage.setItem(
              "paperTemplate",
              JSON.stringify(defaultTemplate)
            );
          }}
          className="bg-gray-500 text-white px-6 py-3 rounded-lg"
        >
          Reset to Default
        </button>
      </div>
    </div>
  </div>
 );
}
