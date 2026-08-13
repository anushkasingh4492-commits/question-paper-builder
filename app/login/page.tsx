"use client";

import { useState } from "react";

export default function LoginPage() {
  const [name, setName] = useState("");
  const [instituteCode, setInstituteCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const cleanName = name.trim();
    const cleanInstituteCode = instituteCode.trim();
    const cleanPassword = password.trim();

    if (!cleanName || !cleanInstituteCode || !cleanPassword) {
      alert("Please enter your name, institute code and password.");
      return;
    }

    setLoading(true);

    try {
      /*
       * MASTER ADMIN LOGIN
       */
      if (
        cleanName.toLowerCase() === "paper tree admin" &&
        cleanInstituteCode.toLowerCase() ===
          "papertree-master-2026" &&
        cleanPassword === "papertree-admin-2026"
      ) {
        localStorage.setItem(
          "username",
          "Paper Tree Admin"
        );

        localStorage.setItem(
          "instituteCode",
          "PAPERTREE-MASTER-2026"
        );

        localStorage.setItem(
          "isAdmin",
          "true"
        );

        localStorage.setItem(
          "userRole",
          "admin"
        );

        window.location.assign("/admin");
        return;
      }

      /*
       * NORMAL USER LOGIN
       */
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: cleanName,
          instituteCode: cleanInstituteCode,
          password: cleanPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(
          data.message ||
            "Invalid login details."
        );

        return;
      }

      /*
       * Save logged-in user
       */
      localStorage.setItem(
        "username",
        data.user.name
      );

      localStorage.setItem(
        "instituteCode",
        data.user.instituteCode
      );

      localStorage.setItem(
        "userId",
        data.user.id
      );

      localStorage.setItem(
        "userRole",
        data.user.role
      );

      localStorage.setItem(
        "isAdmin",
        "false"
      );

      /*
       * Existing subscription flow
       */
      window.location.assign("/subscription");
    } catch (error) {
      console.error(
        "LOGIN ERROR:",
        error
      );

      alert(
        "Unable to login. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8f3eb] flex items-center justify-center p-6">

      <div className="w-full max-w-[1115px] min-h-[632px] grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-[14px] border border-[#d8cbb8] bg-white shadow-[0_10px_28px_rgba(47,38,31,0.08)]">

        {/* LEFT SIDE */}

        <section className="bg-[#7a233b] text-white px-14 py-14 flex flex-col justify-between">

          <div>

            <div className="w-[68px] h-[68px] rounded-[9px] bg-white flex items-center justify-center overflow-hidden mb-12">

              <img
                src="/assets/logo.png"
                alt="Paper Tree"
                className="w-full h-full object-contain p-2"
              />

            </div>

            <h1
              className="text-[42px] leading-tight font-semibold"
              style={{
                fontFamily:
                  "Source Serif 4, Georgia, serif",
              }}
            >
              Test Generator
            </h1>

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

        {/* RIGHT SIDE */}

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
              Use your institute details to access
              Test Generator.
            </p>

            {/* INSTITUTE CODE */}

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
                  setInstituteCode(
                    e.target.value
                  )
                }
                placeholder="Enter institute code"
                className="w-full h-[48px] rounded-[8px] border border-[#d8cbb8] bg-white px-4 text-[14px] text-[#2f261f] outline-none"
              />

            </div>

            {/* NAME */}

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
                className="w-full h-[48px] rounded-[8px] border border-[#d8cbb8] bg-white px-4 text-[14px] text-[#2f261f] outline-none"
              />

            </div>

            {/* PASSWORD */}

            <div className="mt-6">

              <label
                htmlFor="password"
                className="block text-[14px] font-semibold text-[#2f261f] mb-2"
              >
                Password
              </label>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) =>
                  setPassword(e.target.value)
                }
                placeholder="Enter your password"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleLogin();
                  }
                }}
                className="w-full h-[48px] rounded-[8px] border border-[#d8cbb8] bg-white px-4 text-[14px] text-[#2f261f] outline-none"
              />

            </div>

            {/* BUTTON */}

            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="w-full h-[48px] mt-6 rounded-[8px] bg-[#7a233b] text-white text-[14px] font-semibold disabled:opacity-60"
            >
              {loading
                ? "Signing in..."
                : "Continue"}
            </button>

            <p className="mt-7 text-[12px] leading-5 text-[#6f6257]">
              Your institute administrator provides
              your login credentials.
            </p>

          </div>

        </section>

      </div>

    </main>
  );
}