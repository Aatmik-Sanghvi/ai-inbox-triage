"use client";

import { Building2, Download, Mail, Users } from "lucide-react";
import { SalesLead } from "@/lib/types";

interface LeadsModuleProps {
  leads: SalesLead[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "info" | "error") => void;
}

const STAGES: SalesLead["stage"][] = [
  "New",
  "Contacted",
  "Qualified",
  "Closed Won",
];

export function LeadsModule({ leads, onRefresh, onNotify }: LeadsModuleProps) {
  const handleStageChange = async (id: string, stage: SalesLead["stage"]) => {
    try {
      const res = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, stage }),
      });
      if (res.ok) {
        await onRefresh();
        onNotify(`Updated lead ${id} to ${stage}`, "success");
      }
    } catch {
      onNotify("Failed to update lead stage", "error");
    }
  };

  const exportCsv = () => {
    const header = [
      "ID",
      "Company",
      "Contact",
      "Email",
      "Size",
      "Intent",
      "Est. Value",
      "Stage",
      "Source Email",
    ];
    const rows = leads.map((l) => [
      l.id,
      l.company,
      l.contactName,
      l.contactEmail,
      l.companySize,
      l.intent,
      l.estimatedValue,
      l.stage,
      l.sourceEmailId,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "clearbox-sales-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div
        data-tour="leads-header"
        className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]"
      >
        <div>
          <h2 className="text-base font-medium text-[#1f1b16]">
            Captured sales leads
          </h2>
          <p className="mt-1 text-xs text-[#7b7266]">
            Automatically populated when a <span className="font-medium text-[#1f1b16]">Sales Lead</span> email is approved in Inbox Triage
          </p>
        </div>

        <button
          onClick={exportCsv}
          className="inline-flex h-8 items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] transition-colors duration-150"
        >
          <Download className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
          Export CSV
        </button>
      </div>

      <div
        data-tour="leads-table"
        className="overflow-hidden rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] shadow-[0_1px_2px_rgba(31,27,22,0.04)]"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[rgba(31,27,22,0.09)] bg-[#f7f4ee] text-xs font-medium text-[#5e554a]">
              <tr>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Team size</th>
                <th className="px-4 py-3">Intent</th>
                <th className="px-4 py-3">Est. ARR</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[rgba(31,27,22,0.07)]">
              {leads.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-xs text-[#7b7266]"
                  >
                    No sales leads captured yet
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-[#f7f4ee]/70 transition-colors duration-150"
                  >
                    <td className="px-4 py-3 font-medium text-[#1f1b16]">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
                        {lead.company}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs font-medium text-[#1f1b16]">
                        {lead.contactName}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#7b7266]">
                        <Mail className="h-3.5 w-3.5 text-[#7b7266]" strokeWidth={1.5} />
                        {lead.contactEmail}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5e554a] tabular-nums">
                      <span className="inline-flex items-center gap-1.5 rounded bg-[#f4f0e8] px-2 py-0.5 font-medium">
                        <Users className="h-3.5 w-3.5 text-[#7b7266]" strokeWidth={1.5} />
                        {lead.companySize}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#5e554a] max-w-xs">
                      {lead.intent}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-medium tabular-nums text-[#15803d]">
                      {lead.estimatedValue}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#7b7266]">
                      {lead.sourceEmailId}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={lead.stage}
                        onChange={(e) =>
                          handleStageChange(
                            lead.id,
                            e.target.value as SalesLead["stage"]
                          )
                        }
                        className="h-8 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-2.5 text-xs font-medium text-[#1f1b16] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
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
