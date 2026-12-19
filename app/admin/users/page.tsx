"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { useToast } from "@/components/ui/toast";

type User = {
  id: string;
  name: string;
  email?: string | null;
  instituteCode: string;
  role: string;
  subscriptions: {
    boards: string[];
    classes: string[];
    subjects: string[];
  };
  createdAt: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [instituteCode, setInstituteCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState("");
  const [editingEmail, setEditingEmail] = useState("");
  const [error, setError] = useState("");
  const { show: showToast, remove: removeToast } = useToast();

  async function loadUsers() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/users");
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load users.");
      }

      setUsers(data.users || []);
    } catch (error) {
      console.error(error);
      setError("Unable to load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function createUser() {
    setError("");

    if (
      !name.trim() ||
      !email.trim() ||
      !instituteCode.trim() ||
      !password.trim()
    ) {
      setError(
        "Please enter name, email address, institute code and password."
      );
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          instituteCode: instituteCode.trim(),
          password: password.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to create user.");
      }

      setName("");
      setEmail("");
      setInstituteCode("");
      setPassword("");

      await loadUsers();
    } catch (error: any) {
      console.error(error);
      setError(error.message || "Unable to create user.");
    } finally {
      setSaving(false);
    }
  }

  async function saveEmail(id: string) {
    if (!editingEmail.trim()) {
      setError("Please enter an email address.");
      return;
    }

    try {
      const response = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, email: editingEmail.trim() }),
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update email.");
      }

      setEditingId("");
      setEditingEmail("");
      await loadUsers();
    } catch (error: any) {
      setError(error.message || "Unable to update email.");
    }
  }

  async function deleteUser(id: string) {
    const toastId = showToast("Are you sure you want to delete this user?", {
      persistent: true,
      action: {
        label: "Delete",
        onClick: async () => {
          removeToast(toastId);
          try {
            const response = await fetch(
              `/api/users?id=${encodeURIComponent(id)}`,
              { method: "DELETE" }
            );
            const data = await response.json();
            if (!response.ok || !data.success) {
              throw new Error(data.message || "Failed to delete user.");
            }
            await loadUsers();
            showToast("User deleted successfully.", {
              action: { label: "Undo", onClick: () => {
                showToast("Restore user (not implemented yet).");
              }}
            });
          } catch (error: any) {
            showToast("Unable to delete user: " + error.message, {
              action: { label: "OK", onClick: () => removeToast(toastId) }
            });
          }
        }
      }
    });
  }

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

  useEffect(() => {
    const saved = JSON.parse(
      localStorage.getItem("allowedCourses") || "[]"
    );
    setSelectedCourses(saved);
  }, []);

  const toggleCourse = (course: string) => {
    if (selectedCourses.includes(course)) {
      setSelectedCourses(
        selectedCourses.filter((c) => c !== course)
      );
    } else {
      setSelectedCourses([...selectedCourses, course]);
    }
  };

  const [selectedCourses, setSelectedCourses] = useState<string[]>([]);

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-bold">Users</h1>
          <p className="text-gray-500 mt-2">
            Create and manage user login credentials.
          </p>
        </div>

        <div className="border rounded-xl p-6 bg-white space-y-5">
          <h2 className="text-xl font-semibold">Create User</h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                User name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter user name"
                className="w-full border rounded-lg p-3 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full border rounded-lg p-3 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Institute code
              </label>
              <input
                value={instituteCode}
                onChange={(e) => setInstituteCode(e.target.value)}
                placeholder="Enter institute code"
                className="w-full border rounded-lg p-3 outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Set password"
                className="w-full border rounded-lg p-3 outline-none"
              />
            </div>
          </div>

          <div className="mt-4 grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Boards
              </label>
              <div className="space-y-2">
                {boards.map((board, index) => (
                  <label key={`${board}-${index}`} className="flex items-center justify-between">
                    <span className="text-sm text-[var(--color-text)]">{board}</span>
                    <input
                      type="checkbox"
                      checked={selectedCourses.includes(board)}
                      onChange={() => toggleCourse(board)}
                      className="w-4 h-4 peer rounded border-gray-300 bg-gray-50 peer-checked:border-brand peer-checked:bg-brand dark:peer-checked:border-dark-700 dark:peer-checked:bg-dark-900"
                    />
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Classes
              </label>
              <div className="space-y-2">
                {allClasses.map((cls, index) => (
                  <label key={`${cls}-${index}`} className="flex items-center justify-between">
                    <span className="text-sm text-[var(--color-text)]">{cls}</span>
                    <input
                      type="checkbox"
                      checked={selectedCourses.includes(cls)}
                      onChange={() => toggleCourse(cls)}
                      className="w-4 h-4 peer rounded border-gray-300 bg-gray-50 peer-checked:border-brand peer-checked:bg-brand dark:peer-checked:border-dark-700 dark:peer-checked:bg-dark-900"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Subjects (All Subjects granted for selected boards/classes)
              </label>
              <div className="space-y-2">
                {allSubjects.map((subject, index) => (
                  <label key={`${subject}-${index}`} className="flex items-center justify-between">
                    <span className="text-sm text-[var(--color-text)]">{subject}</span>
                    <input
                      type="checkbox"
                      checked={selectedCourses.includes(subject)}
                      onChange={() => toggleCourse(subject)}
                      className="w-4 h-4 peer rounded border-gray-300 bg-gray-50 peer-checked:border-brand peer-checked:bg-brand dark:peer-checked:border-dark-700 dark:peer-checked:bg-dark-900"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {error && (
            <div className="border border-red-200 bg-red-50 text-red-700 rounded-lg p-3">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={createUser}
            disabled={saving}
            className="bg-[#7a233b] text-white px-6 py-3 rounded-lg disabled:opacity-50 w-full"
          >
            {saving ? "Creating..." : "Create User"}
          </button>
        </div>

        <div className="border rounded-xl bg-white overflow-hidden">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold">Existing Users</h2>
          </div>

          {loading ? (
            <div className="p-6">Loading users...</div>
          ) : users.length === 0 ? (
            <div className="p-6 text-gray-500">No users created yet.</div>
          ) : (
            <div className="divide-y">
              {users.map((user) => (
                <div
                  key={user.id}
                  className="p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                >
                  <div>
                    <h3 className="font-semibold text-lg">{user.name}</h3>
                    {editingId === user.id ? (
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="email"
                          value={editingEmail}
                          onChange={(e) => setEditingEmail(e.target.value)}
                          placeholder="Enter email address"
                          className="rounded-lg border p-2 text-sm"
                        />
                        <button
                          type="button"
                          onClick={() => saveEmail(user.id)}
                          className="rounded-lg bg-[var(--color-brand)] px-3 py-2 text-sm font-semibold text-white"
                        >
                          Save email
                        </button>
                        <button
                          type="button"
                          onClick={() => { setEditingId(""); setEditingEmail(""); }}
                          className="rounded-lg border px-3 py-2 text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(user.id);
                          setEditingEmail(user.email || "");
                          setError("");
                        }}
                        className="mt-1 text-left text-sm text-gray-500 hover:text-[var(--color-brand)] hover:underline"
                      >
                        Email: {user.email || "Not set — click to add"}
                      </button>
                    )}
                    <p className="text-sm text-gray-500">
                      Institute: {user.instituteCode}
                    </p>
                    <p className="text-sm text-gray-500">Role: {user.role}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      Created: {new Date(user.createdAt).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      Boards: {user.subscriptions?.boards?.join(", ") || "—"}
                    </p>
                    <p className="text-xs text-gray-500">
                      Classes: {user.subscriptions?.classes?.join(", ") || "—"}
                    </p>
                    <p className="text-xs text-gray-500">
                      Subjects: {user.subscriptions?.subjects?.length > 0 ? user.subscriptions.subjects.join(", ") : "—"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteUser(user.id)}
                    className="bg-red-600 text-white px-4 py-2 rounded-lg"
                    aria-label={`Delete user ${user.name}`}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}