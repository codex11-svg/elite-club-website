"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin panel error:", error);
  }, [error]);

  const clearAndReload = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    try {
      sessionStorage.removeItem("elite_admin_key");
      sessionStorage.removeItem("elite_draft_event");
      sessionStorage.removeItem("elite_draft_member");
      sessionStorage.removeItem("elite_admin_scratchpad");
    } catch {
      // ignore
    }
    window.location.reload();
  };

  return (
    <section className="min-h-[100dvh] bg-[#F4F7FC] pt-32 pb-20 px-4">
      <div className="max-w-md mx-auto bg-white border-2 border-[#091529] rounded-3xl shadow-[6px_6px_0px_0px_#091529] p-8 space-y-5">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#1246B5]">
            Admin Recovery
          </p>
          <h1 className="font-display text-3xl uppercase text-[#091529] leading-tight mt-1">
            Something went wrong
          </h1>
          <p className="text-xs text-[#43526B] mt-2 leading-relaxed">
            The admin panel hit an unexpected error instead of crashing silently. You can retry or clear local session cache below.
          </p>
        </div>

        <div className="rounded-2xl bg-red-50 border-2 border-red-300 px-3.5 py-2.5 text-xs font-mono text-red-800 break-words">
          {error?.message || "Unknown client error"}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => reset()}
            className="flex-1 py-2.5 px-4 rounded-full bg-[#1246B5] text-white text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529] cursor-pointer hover:bg-[#0B2F80]"
          >
            Try again
          </button>
          <button
            onClick={clearAndReload}
            className="flex-1 py-2.5 px-4 rounded-full bg-[#F2A900] text-[#091529] text-xs font-extrabold uppercase tracking-wider border-2 border-[#091529] cursor-pointer"
          >
            Reset &amp; Sign in
          </button>
        </div>

        <div className="pt-2 border-t border-[#091529]/10 text-center">
          <Link href="/" className="text-xs font-bold text-[#1246B5] hover:underline">
            ← Back to website
          </Link>
        </div>
      </div>
    </section>
  );
}
