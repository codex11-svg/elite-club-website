"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FaUserShield, FaEye, FaEyeSlash, FaArrowRight, FaLock } from "react-icons/fa";

export default function MemberLoginPage() {
  const router = useRouter();
  const [memberName, setMemberName] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [rememberName, setRememberName] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem("elite_saved_member_name");
        if (saved) setMemberName(saved);
      } catch {
        // ignore
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = memberName.trim();
    const cleanPwd = password.trim();
    if (!cleanName || !cleanPwd) {
      setError("Enter both your Member Name (or Email) and assigned Password.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-key": cleanPwd,
          "x-admin-user": cleanName,
        },
        body: JSON.stringify({ action: "authCheck" }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || "Invalid member name or password.");
        setLoading(false);
        return;
      }

      try {
        sessionStorage.setItem("elite_admin_key", cleanPwd);
        sessionStorage.setItem("elite_admin_user", cleanName);
        if (rememberName) {
          localStorage.setItem("elite_saved_member_name", cleanName);
        } else {
          localStorage.removeItem("elite_saved_member_name");
        }
      } catch {
        // ignore storage errors
      }

      router.replace("/admin");
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[100dvh] w-full bg-[#F4F7FC] crav-grain flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border-2 border-[#091529] rounded-3xl shadow-[8px_8px_0px_0px_#091529] p-7 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#1246B5] text-[#F2A900] border-2 border-[#091529] shadow-[3px_3px_0px_0px_#091529] flex items-center justify-center shrink-0">
            <FaUserShield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-3xl uppercase text-[#091529] leading-none tracking-wide">
              Member <span className="text-[#1246B5]">Login</span>
            </h1>
            <p className="text-xs text-[#43526B] font-medium mt-0.5">
              Sign in with the Name &amp; Password assigned by the Admin.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
              Member Name or Email
            </label>
            <input
              type="text"
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="e.g. Rahul Patil or rahul@aiktc.ac.in"
              autoComplete="username"
              className="w-full px-4 py-2.5 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-medium text-[#091529] placeholder-[#43526B] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold uppercase tracking-wider text-[#091529] mb-1.5">
              Assigned Password
            </label>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Paste your assigned password"
                autoComplete="current-password"
                className="w-full px-4 py-2.5 pr-11 rounded-xl bg-[#F4F7FC] border-2 border-[#091529] text-sm font-medium text-[#091529] placeholder-[#43526B] focus:outline-none focus:ring-2 focus:ring-[#1246B5]"
                required
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label={showPwd ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#43526B] hover:text-[#091529] cursor-pointer"
              >
                {showPwd ? <FaEyeSlash className="w-4 h-4" /> : <FaEye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#43526B] cursor-pointer">
            <input
              type="checkbox"
              checked={rememberName}
              onChange={(e) => setRememberName(e.target.checked)}
              className="accent-[#1246B5]"
            />
            Remember my name on this device
          </label>

          <button
            type="submit"
            disabled={loading}
            className="crav-sticker-sm w-full py-3 rounded-full bg-[#1246B5] text-[#F4F7FC] text-xs font-extrabold uppercase tracking-wider hover:bg-[#0B2F80] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? "Verifying..." : "Sign In to Workspace"}
            {!loading && <FaArrowRight className="w-3 h-3" />}
          </button>
        </form>

        {error && (
          <p className="mt-4 text-xs text-red-800 bg-red-50 border-2 border-red-600 rounded-xl px-3.5 py-2.5 font-semibold">
            {error}
          </p>
        )}

        <div className="mt-6 pt-4 border-t border-[#091529]/10 flex items-center justify-between text-xs font-bold">
          <Link href="/" className="text-[#43526B] hover:text-[#1246B5]">
            ← Back to Website
          </Link>
          <Link href="/admin" className="inline-flex items-center gap-1.5 text-[#1246B5] hover:underline">
            <FaLock className="w-3 h-3" /> Owner Login
          </Link>
        </div>
      </div>
    </main>
  );
}
