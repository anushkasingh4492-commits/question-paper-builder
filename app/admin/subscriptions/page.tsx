"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { useToast } from "@/components/ui/toast";

type SubscriptionLimits = {
  boards: string[];
  classes: string[];
  subjects: string[];
};

export default function SubscriptionPage() {
  const boards = [
    "CBSE",
    "ICSE",
    "Maharashtra Board (MSBSHSE)",
    "MHTCET",
  ];

  const allClasses = [
    "Class 5",
    "Class 6",
    "Class 7",
    "Class 8",
    "Class 9",
    "Class 10",
    "Class 11",
    "Class 12",
  ];

  const allSubjects = [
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

  const [selectedBoards, setSelectedBoards] = useState<string[]>([]);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const { show: showToast } = useToast();

  useEffect(() => {
    const saved = JSON.parse(
      localStorage.getItem("teacherSubscriptions") || JSON.stringify({
        boards: [],
        classes: [],
        subjects: [],
      })
    );
    setSelectedBoards(saved.boards || []);
    setSelectedClasses(saved.classes || []);
    setSelectedSubjects(saved.subjects || []);
  }, []);

  const saveSubscriptions = () => {
    const data = {
      boards: selectedBoards,
      classes: selectedClasses,
      subjects: selectedSubjects,
    };
    localStorage.setItem("teacherSubscriptions", JSON.stringify(data));
    showToast("Subscriptions saved successfully.");
  };

  const toggleBoard = (board: string) => {
    if (selectedBoards.includes(board)) {
      setSelectedBoards(selectedBoards.filter((b) => b !== board));
    } else {
      setSelectedBoards([...selectedBoards, board]);
    }
  };

  const toggleClass = (cls: string) => {
    if (selectedClasses.includes(cls)) {
      setSelectedClasses(selectedClasses.filter((c) => c !== cls));
    } else {
      setSelectedClasses([...selectedClasses, cls]);
    }
  };

  const toggleSubject = (subject: string) => {
    if (selectedSubjects.includes(subject)) {
      setSelectedSubjects(selectedSubjects.filter((s) => s !== subject));
    } else {
      setSelectedSubjects([...selectedSubjects, subject]);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-xl p-8">

        <h1 className="text-3xl font-bold mb-2">
          Teacher Course Subscriptions
        </h1>

        <p className="text-gray-600 mb-8">
          Select which courses this teacher can access.
        </p>

        {/* Boards */}
        <div className="mb-6">

          <h2 className="text-2xl font-bold text-[#7a233b] mb-3">
            📚 School Boards
          </h2>

          <div className="space-y-2">
            {boards.map((board, index) => (
              <label
                key={`${board}-${index}`}
                className="flex items-center justify-between border rounded-xl p-3 hover:bg-[#7a233b]/10 cursor-pointer"
              >
                <span>{board}</span>

                <input
                  type="checkbox"
                  checked={selectedBoards.includes(board)}
                  onChange={() => toggleBoard(board)}
                  className="w-5 h-5"
                />
              </label>
            ))}
          </div>

        </div>

        {/* Classes */}
        <div className="mb-6">

          <h2 className="text-2xl font-bold text-[#7a233b] mb-3">
            📖 Classes
          </h2>

          <div className="space-y-2">
            {allClasses.map((cls, index) => (
              <label
                key={`${cls}-${index}`}
                className="flex items-center justify-between border rounded-xl p-3 hover:bg-[#7a233b]/10 cursor-pointer"
              >
                <span>{cls}</span>

                <input
                  type="checkbox"
                  checked={selectedClasses.includes(cls)}
                  onChange={() => toggleClass(cls)}
                  className="w-5 h-5"
                />
              </label>
            ))}
          </div>

        </div>

        {/* Subjects */}
        <div>

          <h2 className="text-2xl font-bold text-[#7a233b] mb-3">
            📖 Subjects
          </h2>

          <p className="text-gray-500 text-sm mb-3">
            Selecting subjects grants access to those subjects for the chosen boards/classes.
          </p>

          <div className="space-y-2">
            {allSubjects.map((subject, index) => (
              <label
                key={`${subject}-${index}`}
                className="flex items-center justify-between border rounded-xl p-3 hover:bg-[#7a233b]/10 cursor-pointer"
              >
                <span>{subject}</span>

                <input
                  type="checkbox"
                  checked={selectedSubjects.includes(subject)}
                  onChange={() => toggleSubject(subject)}
                  className="w-5 h-5"
                />
              </label>
            ))}
          </div>

        </div>

        <div className="mt-8">

          <button
            onClick={saveSubscriptions}
            className="mt-10 bg-[#7a233b]600 hover:bg-[#7a233b]700 text-white px-8 py-3 rounded-xl"
          >
            Save Subscriptions
          </button>

        </div>

      </div>
    </DashboardLayout>
  );
}