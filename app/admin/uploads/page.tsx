"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { useMemo, useState } from "react";
import { BOARD_NAMES, CLASS_LABELS, DIFFICULTY_LABELS, QUESTION_TYPES } from "@/lib/constants/curriculum";
import { getDatasets, addDataset } from "@/lib/datasetStore";
import { validateDataset } from "@/lib/validateDataset";

type DatasetRecord = {
  chapter?: string;
  chapter_name?: string;
  chapterName?: string;
  subject?: string;
  [key: string]: any;
};

type Dataset = {
  schema_version?: string;
  course?: string;
  class?: string | number;
  subject?: string;
  record_count?: number;
  records?: DatasetRecord[];
  collection?: {
    curriculum?: string;
    class?: string | number;
    subject?: string;
    [key: string]: any;
  };
  [key: string]: any;
};

const sampleJson = JSON.stringify({
  schema_version: "1.0",
  course: "CBSE",
  class: "9",
  subject: "Mathematics",
  records: [
    {
      chapter: "Number Systems",
      chapter_name: "Number Systems",
      chapterName: "Number Systems",
      subject: "Mathematics",
      options: [
        { id: "A", text: "Option A" },
        { id: "B", text: "Option B" }
      ],
      answer: "A",
      marks: 1
    }
  ]
});

const defaultSubjects = [
  "Mathematics",
  "Science",
  "Physics",
  "Chemistry",
  "Biology",
  "English",
  "History",
  "Geography",
  "Computer Science",
  "Commerce",
  "Accountancy",
  "Business Studies",
  "Economics",
  "Social Science",
  "Languages",
  "Hindi",
  "Sanskrit",
  "Environmental Studies",
];

export default function UploadPage() {
  const [dataset, setDataset] = useState<Dataset | null>(null);

  const [course, setCourse] = useState<string>("");
  const [cls, setCls] = useState<string>("");
  const [subject, setSubject] = useState<string>("");

  const [questionType, setQuestionType] = useState<string>("");
  const [difficulty, setDifficulty] = useState<string>("");
  const [marks, setMarks] = useState<number | string>("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [uploading, setUploading] = useState(false);

  const [fileName, setFileName] = useState("");

  const availableBoards = useMemo(() => BOARD_NAMES, []);

  const availableClasses = useMemo(() => CLASS_LABELS, []);

  // Extract subjects from datasets matching the selected board and class
const subjectsFromDatasets = useMemo(() => {
    const datasetSubjects = new Set<string>();
    const datasets = getDatasets();
    for (const ds of datasets) {
      const dsBoard = (ds.course || ds.collection?.curriculum || "").toString();
      const dsClass = ds.class || ds.collection?.class;
      const boardMatch = availableBoards.some((b) => String(b) === dsBoard);
      if (boardMatch) {
        const dsClassNum = typeof dsClass === "number" ? dsClass : Number(dsClass);
        const classMatch = !isNaN(dsClassNum) && availableClasses.some((c) => String(c) === `Class ${dsClassNum}`);
        if (classMatch) {
          if (ds.subject) datasetSubjects.add(ds.subject);
          if (ds.collection?.subject) datasetSubjects.add(ds.collection.subject);
        }
      }
    }
    return Array.from(datasetSubjects);
  }, [availableBoards, availableClasses]);

  const availableSubjects = useMemo(() => {
    if (!course || !cls) return defaultSubjects;
    const boardMap = subjectsFromDatasets.reduce((acc: Record<string, string[]>, s) => {
      acc[s] = [s];
      return acc;
    }, {});
    // Fall back to default subjects if none found from datasets
    return defaultSubjects;
  }, [course, cls]);

  // Extract chapters from datasets matching board, class, and subject
  const chaptersFromDatasets = useMemo(() => {
    if (!course || !subject || !cls) return [];
    const chapterSet = new Set<string>();
    const datasets = getDatasets();
    const clsNum = Number(cls.replace("Class ", ""));
    for (const ds of datasets) {
      const bMatch = (ds.course || ds.collection?.curriculum || "").toString() === course;
      const cMatch = Number(ds.class || ds.collection?.class || 0) === clsNum;
      const sMatch = ds.subject === subject;
      if (bMatch && cMatch && sMatch) {
        const records = Array.isArray(ds.records) ? ds.records : [];
        for (const record of records) {
          const chapter =
            record.chapter ??
            record.chapter_name ??
            record.chapterName;
          if (typeof chapter === "string" && chapter.trim()) {
            chapterSet.add(chapter.trim());
          }
        }
      }
    }
    return Array.from(chapterSet).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
    );
  }, [course, cls, subject]);

  const questionCount = useMemo(() => {
    if (!dataset) return 0;
    return (
      dataset.record_count ??
      dataset.records?.length ??
      0
    );
  }, [dataset]);

  const detectedCourse =
    dataset?.course ??
    dataset?.collection?.curriculum ??
    course;

  const detectedClass =
    dataset?.class ??
    dataset?.collection?.class ??
    cls;

  const detectedSubject =
    dataset?.subject ??
    dataset?.collection?.subject ??
    subject;

  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setSuccess("");
    setDataset(null);
    setFileName(file.name);

    const reader = new FileReader();

    reader.onload = (loadEvent) => {
      try {
        const result = loadEvent.target?.result;

        if (typeof result !== "string") {
          setError("Unable to read the JSON file.");
          return;
        }

        const json = JSON.parse(result);

        const errors = validateDataset(json);

        if (errors.length > 0) {
          setError(errors.join(", "));
          setDataset(null);
          return;
        }

        setDataset(json);

        const jsonCourse =
          json.course ??
          json.collection?.curriculum ??
          "";

        const jsonClass =
          json.class ??
          json.collection?.class?.toString() ??
          ""

        const jsonSubject =
          json.subject ??
          json.collection?.subject ??
          ""

        if (jsonCourse) {
          setCourse(String(jsonCourse));
        }

        if (jsonClass) {
          setCls(String(jsonClass));
        }

        if (jsonSubject) {
          setSubject(String(jsonSubject));
        }
      } catch {
        setDataset(null);
        setError("Invalid JSON file.");
      }
    };

    reader.readAsText(file);
  };

  const handleUpload = async () => {
    if (!dataset) {
      setError("Please select a valid JSON dataset first.");
      return;
    }

    if (!course) {
      setError("Please select a board.");
      return;
    }

    if (!cls) {
      setError("Please select a class.");
      return;
    }

    if (!subject.trim()) {
      setError("Please select a subject.");
      return;
    }

    if (!questionType) {
      setError("Please select a question type.");
      return;
    }

    if (!difficulty) {
      setError("Please select a difficulty.");
      return;
    }

    if (!marks || Number(marks) < 1) {
      setError("Please enter a valid marks value (positive integer >= 1).");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      const finalDataset = {
        ...dataset,
        course,
        class: cls,
        subject: subject.trim(),
        question_type: questionType,
        difficulty,
        marks: Number(marks),
      };

      const response = await fetch(
        "/api/datasets/upload",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(finalDataset),
        }
      );

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      addDataset(finalDataset);

      setSuccess("Dataset uploaded successfully!");
    } catch (err) {
      console.error(err);
      setError("Upload failed. Please check the dataset and try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-8">

        <div>
          <h1 className="text-3xl font-bold text-[#2f261f]">
            Upload Dataset
          </h1>

          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            Upload JSON question banks for any course,
            class and subject.
          </p>
        </div>

        <div className="border border-[var(--color-border)] rounded-xl bg-white p-6 space-y-6">

          <div>
            <label
              htmlFor="course"
              className="block font-medium text-[#2f261f] mb-2"
            >
              Board
            </label>

            <select
              id="course"
              value={course}
              onChange={(e) => {
                setSubject("");
                setCls("");
              }}
              className="border border-[#d8cbb8] rounded-lg w-full p-3 bg-white text-[#2f261f] outline-none"
            >
              <option value="">
                Select board
              </option>

              {availableBoards.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="class"
              className="block font-medium text-[#2f261f] mb-2"
            >
              Class
            </label>

            <select
              id="class"
              value={cls}
              onChange={(e) => {
                setSubject("");
              }}
              className="border border-[#d8cbb8] rounded-lg w-full p-3 bg-white text-[#2f261f] outline-none"
            >
              <option value="">
                Select class
              </option>

              {availableClasses.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="subject"
              className="block font-medium text-[#2f261f] mb-2"
            >
              Subject
            </label>

            <select
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="border border-[#d8cbb8] rounded-lg w-full p-3 bg-white text-[#2f261f] outline-none"
            >
              <option value="">
                Select subject
              </option>

              {availableSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="questionType"
              className="block font-medium text-[#2f261f] mb-2"
            >
              Question Type
            </label>

            <select
              id="questionType"
              value={questionType}
              onChange={(e) => setQuestionType(e.target.value)}
              className="border border-[#d8cbb8] rounded-lg w-full p-3 bg-white text-[#2f261f] outline-none"
            >
              <option value="">
                Select question type
              </option>

              {QUESTION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="difficulty"
              className="block font-medium text-[#2f261f] mb-2"
            >
              Difficulty
            </label>

            <select
              id="difficulty"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="border border-[#d8cbb8] rounded-lg w-full p-3 bg-white text-[#2f261f] outline-none"
            >
              <option value="">
                Select difficulty
              </option>

              {DIFFICULTY_LABELS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="marks"
              className="block font-medium text-[#2f261f] mb-2"
            >
              Marks
            </label>

            <input
              id="marks"
              type="number"
              value={String(marks || "")}
              onChange={(e) => setMarks(Number(e.target.value) || "")}
              min="1"
              className="border border-[#d8cbb8] rounded-lg w-full p-3 bg-white text-[#2f261f] outline-none"
            />
          </div>

          <div>
            {/* JSON upload */}
            <div>
              <label
                htmlFor="dataset"
                className="block font-medium text-[#2f261f] mb-2"
              >
                Upload JSON Dataset
              </label>

              <input
                id="dataset"
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="block w-full text-sm text-[#4b4b4b]"
              />
            </div>

            {fileName && (
              <p className="mt-2 text-sm text-gray-500">
                Selected file:{" "}
                <span className="font-medium">
                  {fileName}
                </span>
              </p>
            )}
          </div>

          {/* Error */}
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          {/* Dataset preview */}
          {dataset && (
            <div className="border border-green-200 rounded-xl p-5 bg-green-50 space-y-4">

              <div>
                <h2 className="font-bold text-lg text-green-900">
                  Dataset Loaded Successfully
                </h2>

                <p className="text-sm text-green-700 mt-1">
                  Review the detected information before
                  uploading.
                </p>
              </div>

              <div className="grid md:grid-cols-2 gap-4">

                <div className="bg-white rounded-lg p-4 border">
                  <p className="text-xs text-gray-500">
                    Schema
                  </p>

                  <p className="font-medium mt-1">
                    {dataset.schema_version || "Not specified"}
                  </p>
                </div>

                <div className="bg-white rounded-lg p-4 border">
                  <p className="text-xs text-gray-500">
                    Board
                  </p>

                  <p className="font-medium mt-1">
                    {detectedCourse || course || "Not specified"}
                  </p>
                </div>

                <div className="bg-white rounded-lg p-4 border">
                  <p className="text-xs text-gray-500">
                    Class
                  </p>

                  <p className="font-medium mt-1">
                    {detectedClass || cls || "Not specified"}
                  </p>
                </div>

                <div className="bg-white rounded-lg p-4 border">
                  <p className="text-xs text-gray-500">
                    Subject
                  </p>

                  <p className="font-medium mt-1">
                    {detectedSubject ||
                      subject ||
                      "Not specified"}
                  </p>
                </div>

                <div className="bg-white rounded-lg p-4 border">
                  <p className="text-xs text-gray-500">
                    Questions
                  </p>

                  <p className="font-medium mt-1">
                    {questionCount}
                  </p>
                </div>

                <div className="bg-white rounded-lg p-4 border">
                  <p className="text-xs text-gray-500">
                    Chapters Detected
                  </p>

                  <p className="font-medium mt-1">
                    {chaptersFromDatasets.length}
                  </p>
                </div>

              </div>

              {/* Chapters */}
              {chaptersFromDatasets.length > 0 && (
                <div className="bg-white rounded-lg border p-4">

                  <h3 className="font-semibold text-[#2f261f]">
                    Chapters Detected
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {chaptersFromDatasets.map((chapter) => (
                      <span
                        key={chapter}
                        className="px-3 py-1.5 rounded-full bg-[#f5eee4] border border-[#d8cbb8] text-sm text-[#4b4b4b]"
                      >
                        {chapter}
                      </span>
                    ))}
                  </div>

                </div>
              )}

              {chaptersFromDatasets.length === 0 && (
                <div className="bg-white rounded-lg border p-4 text-sm text-gray-500">
                  No chapter information was detected
                  in this dataset.
                </div>
              )}


              {/* Sample JSON format guide */}
              <div className='mt-4 rounded-sm bg-[#f5eee4] p-3 text-xs overflow-x-auto whitespace-pre break-all'>
                <strong>Sample JSON format:</strong>
                <pre id='sample-json'>{sampleJson}</pre>
                <button className='mt-2 text-[var(--color-brand)] text-xs underline cursor-pointer' onClick={() => navigator.clipboard.writeText(sampleJson)} title='Copy sample JSON to clipboard'>Copy</button>
              </div>
            </div>
          )}

          {/* Upload button */}
          <div className="pt-2">

            <button
              type="button"
              disabled={
                !dataset ||
                !course ||
                !cls ||
                !subject.trim() ||
                !questionType ||
                !difficulty ||
                !marks || Number(marks) < 1 ||
                uploading
              }
              onClick={handleUpload}
              className="bg-[#7a233b] hover:bg-[#681d34] disabled:bg-gray-300 disabled:cursor-not-allowed text-white px-6 py-3 rounded-lg font-medium transition"
            >
              {uploading
                ? "Uploading..."
                : "Upload Dataset"}
            </button>

          </div>

        </div>
      </div>
    </DashboardLayout>
  );
}