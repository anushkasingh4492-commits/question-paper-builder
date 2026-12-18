"use client";

import { FormEvent, useState } from "react";
import { Phone } from "lucide-react";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [instituteCode, setInstituteCode] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    instituteCode?: string;
    email?: string;
    password?: string;
  }>({});
  const handleLogin = async (event?: FormEvent) => {
    event?.preventDefault();
    const cleanEmail = email.trim();
    const cleanInstituteCode = instituteCode.trim();
    const cleanPassword = password.trim();

    setFieldErrors({});

    if (!cleanInstituteCode) {
      setFieldErrors((prev) => ({ ...prev, instituteCode: "Institute code is required." }));
      return;
    }

    if (!cleanEmail) {
      setFieldErrors((prev) => ({ ...prev, email: "Email address is required." }));
      return;
    }

    if (!cleanPassword) {
      setFieldErrors((prev) => ({ ...prev, password: "Password is required." }));
      return;
    }

    setLoading(true);

    try {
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
        setError(data.message || "Invalid login details.");
        return;
      }

      localStorage.setItem("username", data.user.name);
      localStorage.setItem("email", data.user.email || cleanEmail);
      localStorage.setItem("instituteCode", data.user.instituteCode);
      window.location.assign(data.user.role === "admin" ? "/admin" : "/dashboard");
    } catch (error) {
      console.error("LOGIN ERROR:", error);
      setError("Unable to login. Please try again.");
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
              className="mt-2 text-[14px] text-white"
              style={{ fontFamily: "Source Serif 4, Georgia, serif" }}
            >
              Use your institute details to access Test Generator.
            </p>

            <form className="mt-10" onSubmit={handleLogin} noValidate>
              <div>
              <label
                htmlFor="instituteCode"
                className="block text-[14px] font-semibold text-white mb-2"
              >
                Institute code
              </label>
              <input
                id="instituteCode"
                name="instituteCode"
                autoComplete="organization"
                type="text"
                value={instituteCode}
                onChange={(e) => setInstituteCode(e.target.value)}
                placeholder="Enter institute code"
                className="w-full h-[50px] rounded-[9px] border border-white/25 bg-white/10 px-4 text-[14px] text-white placeholder:text-white/55 outline-none focus:border-white/70"
              />
              </div>

            {fieldErrors.instituteCode && (
              <p className="mt-2 text-xs text-red-500">{fieldErrors.instituteCode}</p>
            )}

            <div className="mt-6">
              <label
                htmlFor="email"
                className="block text-[14px] font-semibold text-white mb-2"
              >
                Email address
              </label>
              <input
                id="email"
                name="email"
                autoComplete="username"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter email address"
                className="w-full h-[50px] rounded-[9px] border border-white/25 bg-white/10 px-4 text-[14px] text-white placeholder:text-white/55 outline-none focus:border-white/70"
                onInvalid={(e) => e.preventDefault()}
              />
              {fieldErrors.email && (
                <p className="mt-2 text-xs text-red-500">{fieldErrors.email}</p>
              )}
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
                name="password"
                autoComplete="current-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-[50px] rounded-[9px] border border-white/25 bg-white/10 px-4 text-[14px] text-white placeholder:text-white/55 outline-none focus:border-white/70"
              />
              {fieldErrors.password && (
                <p className="mt-2 text-xs text-red-500">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[50px] mt-7 rounded-[9px] bg-[#f8f3eb] text-[#7a233b] text-[14px] font-semibold hover:bg-white disabled:opacity-60 transition-colors"
            >
              {loading ? "Signing in..." : "Continue"}
            </button>
            {error && <p role="alert" className="mt-3 text-sm text-[#ffe0a3]">{error}</p>}
            </form>

            <p className="mt-7 text-[12px] leading-5 text-white/65">
              Your institute administrator provides your login credentials.
            </p>

            <a
              href="tel:+918869036903"
              className="mt-4 inline-flex items-center gap-2 text-[13px] text-white hover:text-white hover:underline"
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
