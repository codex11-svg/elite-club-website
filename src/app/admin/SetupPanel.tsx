"use client";

import { useEffect, useState } from "react";

type Report = { environment: string; origin: string; checks: [string, boolean, string][] };

export default function SetupPanel() {
  const [report, setReport] = useState<Report | null>(null);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/setup", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        setReport(await response.json());
      })
      .catch(() => { if (!controller.signal.aborted) setError(true); });
    return () => controller.abort();
  }, [revision]);

  return <details className="rounded-3xl border-2 border-[#091529] bg-white p-5 shadow-[5px_5px_0_0_#091529]">
    <summary className="cursor-pointer font-bold">Deployment checks
      <span className="ml-2 text-sm font-medium text-[#43526B]">{report ? report.checks.filter(check => !check[1]).length + " to review" : error ? "Unavailable" : "Checking…"}</span>
    </summary>
    <div className="mt-3">
      <button className="rounded-full border-2 border-[#091529] px-3 py-1 text-sm font-bold hover:bg-[#F2A900]"
        onClick={() => { setError(false); setReport(null); setRevision(n => n + 1); }}>Recheck</button>
    </div>
    <div role="status" className="text-sm text-[#43526B]">
      {report ? <><p className="mt-1 break-all"><strong className="uppercase">{report.environment}</strong> · Canonical site {report.origin}</p>
        <ul className="mt-3 divide-y divide-slate-200">
          {report.checks.map(([label, ok, hint]) => <li key={label} className="flex items-start gap-3 py-2">
            <span className={'shrink-0 rounded-md px-2 text-xs font-bold leading-6 text-[#091529] ' + (ok ? 'bg-[#CCF4E2]' : 'bg-[#FFE0A0]')}>{ok ? 'Pass' : 'Review'}</span>
            <div><strong>{label}</strong>{!ok && <p>{hint}</p>}</div>
          </li>)}
        </ul></> : error ? "Checks unavailable. Verify owner sign-in and retry." : "Checking this environment…"}
    </div>
  </details>;
}
