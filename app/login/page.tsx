"use client";

import { useState } from "react";
import { Phone } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [instituteCode, setInstituteCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    const cleanInstituteCode = instituteCode.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanInstituteCode || !cleanPassword) {
      alert("Please enter your institute code, email address and password.");
      return;
    }

    setLoading(true);

    try {
      /*
       * Keep the existing master-admin login working while the
       * normal user login moves to email-based credentials.
       * The visible field is now labelled Email address.
       */
      if (
        (cleanEmail.toLowerCase() === "paper tree admin" ||
          cleanEmail.toLowerCase() === "admin@papertree.com") &&
        cleanInstituteCode.toLowerCase() === "papertree-master-2026" &&
        cleanPassword === "papertree-admin-2026"
      ) {
        localStorage.setItem("username", "Paper Tree Admin");
        localStorage.setItem("email", "admin@papertree.com");
        localStorage.setItem(
          "instituteCode",
          "PAPERTREE-MASTER-2026"
        );
        localStorage.setItem("isAdmin", "true");
        localStorage.setItem("userRole", "admin");

        window.location.assign("/admin");
        return;
      }

      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: cleanEmail,
          instituteCode: cleanInstituteCode,
          password: cleanPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        alert(data.message || "Invalid login details.");
        return;
      }

      localStorage.setItem("username", data.user.name);
      localStorage.setItem("email", data.user.email || cleanEmail);
      localStorage.setItem("instituteCode", data.user.instituteCode);
      localStorage.setItem("userId", data.user.id);
      localStorage.setItem("userRole", data.user.role);
      localStorage.setItem("isAdmin", "false");

      window.location.assign("/subscription");
    } catch (error) {
      console.error("LOGIN ERROR:", error);
      alert("Unable to login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f8f3eb] flex items-center justify-center p-6">
      <div className="w-full max-w-[1115px] min-h-[680px] grid grid-cols-1 md:grid-cols-2 overflow-hidden rounded-[18px] border border-[#d8cbb8] bg-white shadow-[0_18px_48px_rgba(47,38,31,0.12)]">
        {/* LEFT — LIGHT */}
        <section className="bg-[#f8f3eb] text-[#2f261f] px-10 py-12 md:px-14 md:py-14 flex flex-col justify-between">
          <div>
            <div className="w-[170px] h-[170px] rounded-[20px] bg-white border border-[#d8cbb8] flex items-center justify-center overflow-hidden mb-10 shadow-sm">
              <img
                src="/assets/logo.png"
                alt="Paper Tree"
                className="w-full h-full object-contain p-4"
              />
            </div>

            <h1
              className="text-[42px] leading-tight font-semibold"
              style={{ fontFamily: "Source Serif 4, Georgia, serif" }}
            >
              Test Generator
            </h1>

            <p
              className="mt-5 max-w-[470px] text-[18px] leading-[1.6] text-[#6f6257]"
              style={{ fontFamily: "Source Serif 4, Georgia, serif" }}
            >
              Build board-pattern papers from your institute&apos;s question bank.
              Select questions, set the marks spread, print the paper and the
              answer key.
            </p>
          </div>

          <div
            className="text-[13px] leading-6 text-[#6f6257]"
            style={{ fontFamily: "Source Serif 4, Georgia, serif" }}
          >
            <p>© 2026</p>
            <p>Paper Tree Educational Studio</p>
          </div>
        </section>

        {/* RIGHT — DARK */}
        <section className="bg-[#7a233b] text-white px-10 py-12 md:px-14 md:py-14 flex items-center">
          <div className="w-full max-w-[430px] mx-auto">
            <h2
              className="text-[42px] leading-tight font-semibold text-white"
              style={{ fontFamily: "Source Serif 4, Georgia, serif" }}
            >
              Sign in
            </h2>

            <p
              className="mt-2 text-[14px] text-white/75"
              style={{ fontFamily: "Source Serif 4, Georgia, serif" }}
            >
              Use your institute details to access Test Generator.
            </p>

            <div className="mt-10">
              <label
                htmlFor="instituteCode"
                className="block text-[14px] font-semibold text-white mb-2"
              >
                Institute code
              </label>
              <input
                id="instituteCode"
                type="text"
                value={instituteCode}
                onChange={(e) => setInstituteCode(e.target.value)}
                placeholder="Enter institute code"
                className="w-full h-[50px] rounded-[9px] border border-white/25 bg-white/10 px-4 text-[14px] text-white placeholder:text-white/55 outline-none focus:border-white/70"
              />
            </div>

            <div className="mt-6">
              <label
                htmlFor="email"
                className="block text-[14px] font-semibold text-white mb-2"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                className="w-full h-[50px] rounded-[9px] border border-white/25 bg-white/10 px-4 text-[14px] text-white placeholder:text-white/55 outline-none focus:border-white/70"
              />
            </div>

            <div className="mt-6">
              <label
                htmlFor="password"
                className="block text-[14px] font-semibold text-white mb-2"
              >
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleLogin();
                }}
                className="w-full h-[50px] rounded-[9px] border border-white/25 bg-white/10 px-4 text-[14px] text-white placeholder:text-white/55 outline-none focus:border-white/70"
              />
            </div>

            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="w-full h-[50px] mt-7 rounded-[9px] bg-[#f8f3eb] text-[#7a233b] text-[14px] font-semibold hover:bg-white disabled:opacity-60 transition-colors"
            >
              {loading ? "Signing in..." : "Continue"}
            </button>

            <p className="mt-7 text-[12px] leading-5 text-white/65">
              Your institute administrator provides your login credentials.
            </p>

            <a
              href="tel:+918869036903"
              className="mt-4 inline-flex items-center gap-2 text-[13px] text-white/80 hover:text-white hover:underline"
            >
              <Phone size={15} />
              Need help? Call +91 88690 36903
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
