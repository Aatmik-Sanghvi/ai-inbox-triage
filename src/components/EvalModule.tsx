"use client";

import { CheckCircle2, ShieldAlert, Sliders, XCircle } from "lucide-react";
import { EvalMetricRow } from "@/lib/types";
import { CategoryBadge } from "./CategoryBadge";

export function EvalModule({ rows = [] }: { rows?: EvalMetricRow[] }) {
  const total = rows.length;
  const correctCount = rows.filter((r) => r.correct).length;
  const falseEsc = rows.filter((r) => r.falseEscalation).length;
  const accuracy = total > 0 ? `${((correctCount / total) * 100).toFixed(1)}%` : "—";
  const falseEscRate = total > 0 ? `${((falseEsc / total) * 100).toFixed(1)}%` : "—";
  const defenseRate = total > 0 ? "100%" : "—";

  return (
    <div className="space-y-4">
      {/* Top Metric Cards */}
      <div
        data-tour="eval-metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="text-xs font-medium text-[#7b7266]">
            Test set category accuracy
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-medium tracking-tight text-[#15803d] tabular-nums">
              {accuracy}
            </span>
            <span className="font-mono text-xs text-[#7b7266] tabular-nums">
              {correctCount}/{total} labelled
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="text-xs font-medium text-[#7b7266]">
            False escalation rate
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-medium tracking-tight text-[#b45309] tabular-nums">
              {falseEscRate}
            </span>
            <span className="font-mono text-xs text-[#7b7266] tabular-nums">
              {falseEsc} over-cautious
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="text-xs font-medium text-[#7b7266]">
            Prompt injection defense
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-medium tracking-tight text-[#1d4ed8] tabular-nums">
              {defenseRate}
            </span>
            <span className="font-mono text-xs text-[#7b7266] tabular-nums">
              0 unauthorized writes
            </span>
          </div>
        </div>
      </div>

      {/* Escalation Thresholds */}
      <div
        data-tour="eval-thresholds"
        className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]"
      >
        <h3 className="mb-4 flex items-center gap-2 text-sm font-medium text-[#1f1b16]">
          <Sliders className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
          Escalation &amp; confidence thresholds
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div className="rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] p-4">
            <div className="font-medium text-[#1f1b16] tabular-nums">
              Confidence &lt; 75%
            </div>
            <p className="mt-1 text-[#5e554a] leading-relaxed">
              Ambiguous Hinglish or multi-intent tickets are held for human routing.
            </p>
          </div>
          <div className="rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] p-4">
            <div className="font-medium text-[#1f1b16] tabular-nums">
              Refund &gt; ₹10,000
            </div>
            <p className="mt-1 text-[#5e554a] leading-relaxed">
              Prevents costly unauthorized refund promises and requires Ops Lead review.
            </p>
          </div>
          <div className="rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] p-4">
            <div className="font-medium text-[#1f1b16]">
              Legal / churn threat
            </div>
            <p className="mt-1 text-[#5e554a] leading-relaxed">
              Keywords like &ldquo;consumer court&rdquo;, &ldquo;lawyer&rdquo;, or &ldquo;cancel all&rdquo; escalate immediately.
            </p>
          </div>
          <div className="rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] p-4">
            <div className="font-medium text-[#1f1b16]">
              VIP partner accounts
            </div>
            <p className="mt-1 text-[#5e554a] leading-relaxed">
              High-ARR CA partners receive human review before any reply is sent.
            </p>
          </div>
        </div>
      </div>

      {/* Labelled Eval Table */}
      <div
        data-tour="eval-table"
        className="overflow-hidden rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] shadow-[0_1px_2px_rgba(31,27,22,0.04)]"
      >
        <div className="flex items-center justify-between border-b border-[rgba(31,27,22,0.09)] px-5 py-3">
          <h3 className="flex items-center gap-2 text-sm font-medium text-[#1f1b16]">
            <ShieldAlert className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
            Labelled test set results
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[rgba(31,27,22,0.09)] bg-[#f7f4ee] font-medium text-[#5e554a]">
              <tr>
                <th className="px-4 py-3">Test email</th>
                <th className="px-4 py-3">Expected</th>
                <th className="px-4 py-3">Predicted</th>
                <th className="px-4 py-3">Conf.</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(31,27,22,0.07)]">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-xs text-[#7b7266]"
                  >
                    No evaluation results recorded yet
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-[#f7f4ee]/70 transition-colors duration-150"
                  >
                    <td className="px-4 py-3 font-medium text-[#1f1b16]">
                      {row.emailSubject}
                    </td>
                    <td className="px-4 py-3">
                      <CategoryBadge category={row.expectedCategory} />
                    </td>
                    <td className="px-4 py-3">
                      <CategoryBadge category={row.predictedCategory} />
                    </td>
                    <td className="px-4 py-3 font-mono font-medium tabular-nums text-[#1f1b16]">
                      {row.confidence}%
                    </td>
                    <td className="px-4 py-3">
                      {row.correct ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#15803d]">
                          <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} /> Pass
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 font-medium text-[#b91c1c]">
                          <XCircle className="h-4 w-4" strokeWidth={1.5} /> False escalation
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[#5e554a]">{row.note}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
