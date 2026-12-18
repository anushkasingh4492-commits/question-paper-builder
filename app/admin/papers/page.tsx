"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { replacePaperState } from "@/lib/paperState";

type Paper = {
  id: string;
  title: string;
  createdAt: string;
  createdBy: string;
  instituteCode: string;
  paperData?: any;
};

export default function AdminPapersPage() {
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadPapers() {
      try {
        const response = await fetch("/api/papers");

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Failed to load papers."
          );
        }

        setPapers(data.papers || []);
      } catch (error) {
        console.error(error);

        setError(
          "Unable to load papers from the database."
        );
      } finally {
        setLoading(false);
      }
    }

    loadPapers();
  }, []);

  function openPaper(paper: Paper) {
    if (!paper.paperData) {
      setError("Paper data is not available.");
      return;
    }

    replacePaperState({
      ...paper.paperData,
      id: paper.id,
      draftId: undefined,
      title: paper.title || (paper.paperData.title as string) || "Untitled paper",
    });

    window.location.href =
      "/builders/preview";
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">

        <div>
          <h1 className="text-4xl font-bold">
            All Papers
          </h1>

          <p className="text-gray-500 mt-2">
            View papers created by all users.
          </p>
        </div>

        {loading && (
          <div className="border rounded-xl p-6">
            Loading papers...
          </div>
        )}

        {error && (
          <div className="border border-red-200 bg-red-50 text-red-700 rounded-xl p-6">
            {error}
          </div>
        )}

        {!loading &&
          !error &&
          papers.length === 0 && (
            <div className="border rounded-xl p-8 text-center">
              <h2 className="text-xl font-semibold">
                No papers yet
              </h2>

              <p className="text-gray-500 mt-2">
                Papers created by users will appear here.
              </p>
            </div>
          )}

        {!loading &&
          !error &&
          papers.length > 0 && (
            <div className="space-y-4">
              {papers.map((paper) => (
                <div
                  key={paper.id}
                  className="border rounded-xl p-6 bg-white"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">

                    <div>
                      <h2 className="text-xl font-semibold">
                        {paper.title}
                      </h2>

                      <div className="mt-3 space-y-1 text-sm text-gray-500">
                        <p>
                          <strong>Created by:</strong>{" "}
                          {paper.createdBy}
                        </p>

                        <p>
                          <strong>Institute:</strong>{" "}
                          {paper.instituteCode}
                        </p>

                        <p>
                          <strong>Created:</strong>{" "}
                          {new Date(
                            paper.createdAt
                          ).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={() =>
                        openPaper(paper)
                      }
                      className="bg-[#7a233b] text-white px-5 py-2.5 rounded-lg"
                    >
                      Open Paper
                    </button>

                  </div>
                </div>
              ))}
            </div>
          )}

      </div>
    </DashboardLayout>
  );
}
