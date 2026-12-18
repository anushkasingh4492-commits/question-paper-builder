"use client";

import DashboardLayout from "@/components/DashboardLayout";
import { useMemo, useState } from "react";
import { validateDataset } from "@/lib/validateDataset";
import { addDataset } from "@/lib/datasetStore";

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

const courses = [
  "CBSE",
  "ICSE",
  "Maharashtra",
  "JEE",
  "NEET",
  "MHTCET",
];

const classes = [
  "8",
  "9",
  "10",
  "11",
  "12",
];

const subjects = [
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
}, null, 2);

export default function UploadPage() {
  const [dataset, setDataset] = useState<Dataset | null>(null);

  const [course, setCourse] = useState("");
  const [cls, setCls] = useState("");
  const [subject, setSubject] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [uploading, setUploading] = useState(false);

  const [fileName, setFileName] = useState("");

  /*
   * Extract chapters from the uploaded dataset.
   *
   * Different datasets can store chapter information
   * slightly differently, so we check the common formats.
   */
  const chapters = useMemo(() => {
    if (!dataset) return [];

    const records = Array.isArray(dataset.records)
      ? dataset.records
      : [];

    const chapterSet = new Set<string>();

    records.forEach((record) => {
      const chapter =
        record.chapter ??
        record.chapter_name ??
        record.chapterName;

      if (typeof chapter === "string" && chapter.trim()) {
        chapterSet.add(chapter.trim());
      }

      /*
       * Some datasets may store chapter as an object:
       *
       * chapter: {
       *   name: "Number Systems"
       * }
       */
      if (
        record.chapter &&
        typeof record.chapter === "object"
      ) {
        const chapterObject = record.chapter as any;

        const chapterName =
          chapterObject.name ??
          chapterObject.title ??
          chapterObject.chapter_name;

        if (
          typeof chapterName === "string" &&
          chapterName.trim()
        ) {
          chapterSet.add(chapterName.trim());
        }
      }
    });

    return Array.from(chapterSet).sort((a, b) =>
      a.localeCompare(b, undefined, {
        numeric: true,
        sensitivity: "base",
      })
    );
  }, [dataset]);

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
    "";

  const detectedClass =
    dataset?.class ??
    dataset?.collection?.class ??
    "";

  const detectedSubject =
    dataset?.subject ??
    dataset?.collection?.subject ??
    "";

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

        /*
         * Automatically fill metadata from the dataset
         * when it exists.
         */
        const jsonCourse =
          json.course ??
          json.collection?.curriculum ??
          "";

        const jsonClass =
          json.class ??
          json.collection?.class?.toString() ??
          "";

        const jsonSubject =
          json.subject ??
          json.collection?.subject ??
          "";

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
      setError("Please select a course.");
      return;
    }

    if (!cls) {
      setError("Please select a class.");
      return;
    }

    if (!subject.trim()) {
      setError("Please enter a subject.");
      return;
    }

    setUploading(true);
    setError("");
    setSuccess("");

    try {
      /*
       * Keep the original dataset structure but attach
       * the selected admin metadata as well.
       */
      const finalDataset = {
        ...dataset,
        course,
        class: cls,
        subject: subject.trim(),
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

      /*
       * Save to the local dataset store only after
       * the API upload succeeds.
       */
      addDataset(finalDataset);

      setSuccess("Dataset uploaded successfully!");

    } catch (err) {
      console.error(err);
      setError(
        "Upload failed. Please check the dataset and try again."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-5xl mx-auto space-y-8">

        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-[#2f261f]">
            Upload Dataset
          </h1>

          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            Upload JSON question banks for any course,
            class and subject.
          </p>
        </div>

        {/* Main upload card */}
        <div className="border border-[var(--color-border)] rounded-xl bg-white p-6 space-y-6">

          {/* Course */}
          <div>
            <label
              htmlFor="course"
              className="block font-medium text-[#2f261f] mb-2"
            >
              Course
            </label>

            <select
              id="course"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="border border-[#d8cbb8] rounded-lg w-full p-3 bg-white text-[#2f261f] outline-none"
            >
              <option value="">
                Select course
              </option>

              {courses.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {/* Class */}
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
              onChange={(e) => setCls(e.target.value)}
              className="border border-[#d8cbb8] rounded-lg w-full p-3 bg-white text-[#2f261f] outline-none"
            >
              <option value="">
                Select class
              </option>

              {classes.map((item) => (
                <option key={item} value={item}>
                  Class {item}
                </option>
              ))}
            </select>
          </div>

          {/* Subject */}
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
              {subjects.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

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
                    Course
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
                    {chapters.length}
                  </p>
                </div>

              </div>

              {/* Chapters */}
              {chapters.length > 0 && (
                <div className="bg-white rounded-lg border p-4">

                  <h3 className="font-semibold text-[#2f261f]">
                    Chapters Detected
                  </h3>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {chapters.map((chapter) => (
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

              {chapters.length === 0 && (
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