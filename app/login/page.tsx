"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type RegisteredUser = {
  name: string;
  instituteCode: string;
};

export default function LoginPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [instituteCode, setInstituteCode] = useState("");

  const getRegisteredUsers = (): RegisteredUser[] => {
    try {
      return JSON.parse(
        localStorage.getItem("registeredUsers") || "[]"
      );
    } catch {
      return [];
    }
  };

  // -----------------------------
  // SIGN IN
  // -----------------------------
  const handleLogin = () => {
    const cleanName = name.trim();
    const cleanInstituteCode = instituteCode.trim();

    if (!cleanInstituteCode) {
      alert("Please enter your institute code.");
      return;
    }

    if (!cleanName) {
      alert("Please enter your name.");
      return;
    }

    const registeredUsers = getRegisteredUsers();

    const existingUser = registeredUsers.find(
      (user) =>
        user.name.toLowerCase() === cleanName.toLowerCase() &&
        user.instituteCode.toLowerCase() ===
          cleanInstituteCode.toLowerCase()
    );

    // --------------------------------
    // Backward compatibility:
    // If an older user already has
    // username + instituteCode saved,
    // allow them to continue.
    // --------------------------------
    const savedName = localStorage.getItem("username");
    const savedInstituteCode =
      localStorage.getItem("instituteCode");

    const isExistingSavedUser =
      savedName?.toLowerCase() === cleanName.toLowerCase() &&
      savedInstituteCode?.toLowerCase() ===
        cleanInstituteCode.toLowerCase();

    if (!existingUser && !isExistingSavedUser) {
      alert(
        "No account found with these details. Please use Register now to create your account."
      );
      return;
    }

    localStorage.setItem("username", cleanName);
    localStorage.setItem(
      "instituteCode",
      cleanInstituteCode
    );

    // Existing users go directly to dashboard.
    router.push("/dashboard");
  };

  // -----------------------------
  // REGISTER
  // -----------------------------
  const handleRegister = () => {
    const cleanName = name.trim();
    const cleanInstituteCode = instituteCode.trim();

    if (!cleanInstituteCode) {
      alert("Please enter your institute code.");
      return;
    }

    if (!cleanName) {
      alert("Please enter your name.");
      return;
    }

    const registeredUsers = getRegisteredUsers();

    const alreadyRegistered = registeredUsers.some(
      (user) =>
        user.instituteCode.toLowerCase() ===
        cleanInstituteCode.toLowerCase()
    );

    if (alreadyRegistered) {
      alert(
        "An account with this institute code already exists. Please sign in."
      );
      return;
    }

    const newUser: RegisteredUser = {
      name: cleanName,
      instituteCode: cleanInstituteCode,
    };

    localStorage.setItem(
      "registeredUsers",
      JSON.stringify([
        ...registeredUsers,
        newUser,
      ])
    );

    localStorage.setItem("username", cleanName);
    localStorage.setItem(
      "instituteCode",
      cleanInstituteCode
    );

    // New users must select their subscription.
    router.push("/subscription");
  };

  return (
    <main className="min-h-screen bg-[#f8f3eb] flex items-center justify-center p-6">
      <div className="w-full max-w-[1115px] min-h-[632px] grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-[14px] border border-[#d8cbb8] bg-white shadow-[0_10px_28px_rgba(47,38,31,0.08)]">

        {/* LEFT BRAND PANEL */}
        <section className="bg-[#7a233b] text-white px-14 py-14 flex flex-col justify-between">

          <div>
            {/* Logo */}
            <div className="w-[68px] h-[68px] rounded-[9px] bg-white flex items-center justify-center overflow-hidden mb-12">
              <img
                src="/assets/logo.png"
                alt="Paper Tree"
                className="w-full h-full object-contain p-2"
              />
            </div>

            {/* Heading */}
            <h1
              className="text-[42px] leading-tight font-semibold"
              style={{
                fontFamily:
                  "Source Serif 4, Georgia, serif",
              }}
            >
              Test Generator
            </h1>

            {/* Description */}
            <p
              className="mt-5 max-w-[470px] text-[19px] leading-[1.55] text-white"
              style={{
                fontFamily:
                  "Source Serif 4, Georgia, serif",
              }}
            >
              Build board-pattern papers from your
              institute&apos;s question bank. Select
              questions, set the marks spread, print the
              paper and the answer key.
            </p>
          </div>

          {/* Footer */}
          <p
            className="text-[14px] text-white/90"
            style={{
              fontFamily:
                "Source Serif 4, Georgia, serif",
            }}
          >
            Paper Tree Educational Studio
          </p>
        </section>

        {/* RIGHT SIGN-IN PANEL */}
        <section className="bg-[#fffdf9] px-14 py-14 flex items-center">
          <div className="w-full max-w-[430px] mx-auto">

            <h2
              className="text-[42px] leading-tight font-semibold text-[#2f261f]"
              style={{
                fontFamily:
                  "Source Serif 4, Georgia, serif",
              }}
            >
              Sign in
            </h2>

            <p
              className="mt-2 text-[14px] text-[#6f6257]"
              style={{
                fontFamily:
                  "Source Serif 4, Georgia, serif",
              }}
            >
              Use your institute details to access Test
              Generator.
            </p>

            {/* Institute code */}
            <div className="mt-10">
              <label
                htmlFor="instituteCode"
                className="block text-[14px] font-semibold text-[#2f261f] mb-2"
              >
                Institute code
              </label>

              <input
                id="instituteCode"
                type="text"
                value={instituteCode}
                onChange={(e) =>
                  setInstituteCode(e.target.value)
                }
                placeholder="Enter institute code"
                className="w-full h-[48px] rounded-[8px] border border-[#d8cbb8] bg-white px-4 text-[14px] text-[#2f261f] outline-none transition focus:border-[#7a233b] focus:ring-2 focus:ring-[#7a233b]/10"
              />
            </div>

            {/* Name */}
            <div className="mt-6">
              <label
                htmlFor="name"
                className="block text-[14px] font-semibold text-[#2f261f] mb-2"
              >
                Your name
              </label>

              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) =>
                  setName(e.target.value)
                }
                placeholder="Enter your name"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleLogin();
                  }
                }}
                className="w-full h-[48px] rounded-[8px] border border-[#d8cbb8] bg-white px-4 text-[14px] text-[#2f261f] outline-none transition focus:border-[#7a233b] focus:ring-2 focus:ring-[#7a233b]/10"
              />
            </div>

            {/* Sign in */}
            <button
              onClick={handleLogin}
              className="w-full h-[48px] mt-6 rounded-[8px] bg-[#7a233b] text-white text-[14px] font-semibold transition hover:bg-[#5d182d] active:bg-[#5d182d]"
            >
              Continue
            </button>

            {/* Register */}
            <div className="mt-5 text-center">
              <p className="text-[13px] text-[#6f6257]">
                New user?
              </p>

              <button
                onClick={handleRegister}
                className="mt-2 text-[14px] font-semibold text-[#7a233b] underline underline-offset-4 transition hover:text-[#5d182d]"
              >
                Register now
              </button>
            </div>

            <p
              className="mt-7 text-[12px] leading-5 text-[#6f6257]"
              style={{
                fontFamily:
                  "Source Serif 4, Georgia, serif",
              }}
            >
              Existing users will be taken directly to
              their dashboard. New users will select their
              subscription after registration.
            </p>

          </div>
        </section>

      </div>
    </main>
  );
}