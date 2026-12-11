"use client";

import { PrimaryCategory, TriageEmail } from "@/lib/types";
import { CATEGORY_META } from "./CategoryBadge";

export function AnalyticsStrip({
  emails,
  leadsCount,
}: {
  emails: TriageEmail[];
  leadsCount: number;
}) {
  const total = emails.length;
  const pending = emails.filter((e) => e.status === "pending_review").length;
  const approved = emails.filter((e) => e.status === "approved").length;
  const dropped = emails.filter((e) => e.status === "logged_dropped").length;
  const needsHuman = emails.filter(
    (e) => e.primaryCategory === "needs_human" && e.status === "pending_review"
  ).length;

  const categories: PrimaryCategory[] = [
    "billing",
    "bug_report",
    "sales_lead",
    "partnership",
    "needs_human",
    "spam_or_phishing",
  ];

  const categoryCounts = categories.map((cat) => ({
    cat,
    count: emails.filter((e) => e.primaryCategory === cat).length,
  }));

  const maxCount = Math.max(...categoryCounts.map((c) => c.count), 1);

  const highConfPending = emails.filter(
    (e) =>
      e.status === "pending_review" &&
      e.confidence >= 75 &&
      e.primaryCategory !== "needs_human"
  ).length;

  return (
    <div data-tour="triage-analytics" className="space-y-4">
      {/* 4 Compact KPI Cards — numbers, labels, and context only */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="text-xs font-medium text-[#7b7266]">
            Incoming emails
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-medium tracking-tight text-[#1f1b16] tabular-nums">
              {total}
            </span>
            <span className="text-xs text-[#7b7266]">across 2 inboxes</span>
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="text-xs font-medium text-[#7b7266]">
            Awaiting approval
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-medium tracking-tight text-[#1f1b16] tabular-nums">
              {pending}
            </span>
            <span className="text-xs font-medium text-[#b91c1c] tabular-nums">
              {needsHuman} escalated
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="text-xs font-medium text-[#7b7266]">
            Approved &amp; leads saved
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-medium tracking-tight text-[#1f1b16] tabular-nums">
              {approved}
            </span>
            <span className="text-xs font-medium text-[#15803d] tabular-nums">
              {leadsCount} total leads
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="text-xs font-medium text-[#7b7266]">
            Safety &amp; accuracy
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-medium tracking-tight text-[#1f1b16] tabular-nums">
              {total > 0
                ? `${Math.round(((total - needsHuman) / total) * 100)}%`
                : "—"}
            </span>
            <span className="text-xs text-[#7b7266] tabular-nums">
              {dropped} spam blocked
            </span>
          </div>
        </div>
      </div>

      {/* Category Breakdown + Queue Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Ranked List with Thin Bars */}
        <div className="lg:col-span-5 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-medium text-[#1f1b16]">
              Emails by primary category
            </h3>
            <span className="font-mono text-xs text-[#7b7266]">
              1 route / email
            </span>
          </div>
          <div className="space-y-3">
            {categoryCounts.map(({ cat, count }) => {
              const meta = CATEGORY_META[cat];
              const pct = Math.round((count / maxCount) * 100);
              return (
                <div key={cat} className="flex items-center gap-3 text-xs">
                  <span className="w-28 shrink-0 font-medium text-[#5e554a]">
                    {meta.label}
                  </span>
                  <div className="h-2 flex-1 overflow-hidden rounded bg-[#efe9df]">
                    <div
                      className={`h-full rounded transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${meta.bar}`}
                      style={{ width: `${Math.max(pct, count > 0 ? 8 : 0)}%` }}
                    />
                  </div>
                  <span className="w-6 text-right font-mono font-medium text-[#1f1b16] tabular-nums">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Queue Distribution Moment */}
        <div className="lg:col-span-7 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)] flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-medium text-[#1f1b16]">
                Human gate readiness
              </h3>
              <span className="font-mono text-xs text-[#7b7266]">
                0 external writes without approval
              </span>
            </div>

            {/* Segmented Distribution Bar */}
            <div className="mt-2 flex h-3 w-full overflow-hidden rounded bg-[#efe9df]">
              {total > 0 && (
                <>
                  <div
                    className="bg-[#15803d] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ width: `${(approved / total) * 100}%` }}
                    title={`Approved: ${approved}`}
                  />
                  <div
                    className="bg-[#1d4ed8] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ width: `${(highConfPending / total) * 100}%` }}
                    title={`Ready for bulk approve: ${highConfPending}`}
                  />
                  <div
                    className="bg-[#b91c1c] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ width: `${(needsHuman / total) * 100}%` }}
                    title={`Escalated / Needs human: ${needsHuman}`}
                  />
                  <div
                    className="bg-[#9c9286] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ width: `${(dropped / total) * 100}%` }}
                    title={`Logged & dropped: ${dropped}`}
                  />
                </>
              )}
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-[#15803d]" />
              <span className="text-[#5e554a]">Approved &amp; sent</span>
              <span className="ml-auto font-mono font-medium text-[#1f1b16] tabular-nums">
                {approved}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-[#1d4ed8]" />
              <span className="text-[#5e554a]">Ready (≥75% conf)</span>
              <span className="ml-auto font-mono font-medium text-[#1f1b16] tabular-nums">
                {highConfPending}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-[#b91c1c]" />
              <span className="text-[#5e554a]">Needs human</span>
              <span className="ml-auto font-mono font-medium text-[#1f1b16] tabular-nums">
                {needsHuman}
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] px-3 py-2">
              <span className="h-2 w-2 rounded-full bg-[#9c9286]" />
              <span className="text-[#5e554a]">Spam dropped</span>
              <span className="ml-auto font-mono font-medium text-[#1f1b16] tabular-nums">
                {dropped}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
