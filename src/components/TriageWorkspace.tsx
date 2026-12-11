"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCheck,
  Filter,
  Globe,
  Save,
  Search,
  Send,
  ShieldAlert,
  Tag,
  TrendingUp,
  X,
} from "lucide-react";
import { PrimaryCategory, TriageEmail } from "@/lib/types";
import {
  CATEGORY_META,
  CategoryBadge,
  ExternalWriteBadge,
  StatusBadge,
} from "./CategoryBadge";

interface TriageWorkspaceProps {
  emails: TriageEmail[];
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "info" | "error") => void;
}

const FILTER_OPTIONS: { key: string; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending_review", label: "Pending Review" },
  { key: "needs_human", label: "Needs Human" },
  { key: "billing", label: "Billing" },
  { key: "bug_report", label: "Bug Report" },
  { key: "sales_lead", label: "Sales Lead" },
  { key: "partnership", label: "Partnership" },
  { key: "spam_or_phishing", label: "Spam / Phishing" },
  { key: "approved", label: "Approved" },
];

export function TriageWorkspace({
  emails,
  onRefresh,
  onNotify,
}: TriageWorkspaceProps) {
  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string>(emails[0]?.id ?? "");
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [draftText, setDraftText] = useState("");
  const [editCategory, setEditCategory] = useState<PrimaryCategory>("billing");
  const [busy, setBusy] = useState(false);

  const filtered = emails.filter((e) => {
    const matchesSearch =
      !search.trim() ||
      e.subject.toLowerCase().includes(search.toLowerCase()) ||
      e.fromName.toLowerCase().includes(search.toLowerCase()) ||
      e.fromEmail.toLowerCase().includes(search.toLowerCase()) ||
      e.secondaryTags.some((t) =>
        t.toLowerCase().includes(search.toLowerCase())
      );

    if (!matchesSearch) return false;
    if (filter === "all") return true;
    if (filter === "pending_review" || filter === "approved") {
      return e.status === filter;
    }
    return e.primaryCategory === filter;
  });

  const selected =
    emails.find((e) => e.id === selectedId) || filtered[0] || null;

  useEffect(() => {
    if (selected) {
      setDraftText(selected.draftContent);
      setEditCategory(selected.primaryCategory);
    }
  }, [selected?.id, selected?.draftContent, selected?.primaryCategory]);

  const toggleCheck = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleAction = async (
    action: "approve" | "reject" | "save_draft" | "reclassify"
  ) => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/triage/${selected.id}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          draftContent: draftText,
          primaryCategory: editCategory,
        }),
      });
      const data = await res.json();
      await onRefresh();
      onNotify(data.message || "Updated", "success");
    } catch {
      onNotify("Failed to execute action", "error");
    } finally {
      setBusy(false);
    }
  };

  const handleBulkApprove = async () => {
    if (checkedIds.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/triage/bulk-approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: checkedIds }),
      });
      const data = await res.json();
      setCheckedIds([]);
      await onRefresh();
      const skippedMsg =
        data.skippedIds?.length > 0
          ? ` (${data.skippedIds.length} escalated/spam skipped by safety gate)`
          : "";
      onNotify(
        `Bulk approved ${data.approvedIds?.length || 0} item(s)${skippedMsg}`,
        "success"
      );
    } catch {
      onNotify("Bulk approve failed", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar: Search, Filter Dropdown, Bulk Approve */}
      <div
        data-tour="triage-toolbar"
        className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-4 shadow-[0_1px_2px_rgba(31,27,22,0.04)] space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3 min-w-[260px]">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search
                className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#7b7266]"
                strokeWidth={1.5}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] pl-9 pr-3 text-sm text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#1d4ed8] focus:bg-[#fdfbf7] focus:outline-none transition-colors duration-150"
              />
            </div>

            <div className="relative flex items-center">
              <Filter
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#7b7266]"
                strokeWidth={1.5}
              />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                aria-label="Filter emails"
                className="h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] pl-9 pr-7 text-xs font-medium text-[#1f1b16] focus:border-[#1d4ed8] focus:bg-[#fdfbf7] focus:outline-none transition-colors duration-150"
              >
                {FILTER_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {checkedIds.length > 0 && (
              <button
                onClick={handleBulkApprove}
                disabled={busy}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#15803d] px-3 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-50 transition-colors duration-150"
              >
                <CheckCheck className="h-4 w-4" strokeWidth={1.5} />
                Bulk approve ({checkedIds.length})
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Split Pane: Email Queue (Left) + Human Approval Gate (Right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Email List */}
        <div
          data-tour="triage-queue"
          className="lg:col-span-5 space-y-2 max-h-[680px] overflow-y-auto pr-1"
        >
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[rgba(31,27,22,0.15)] bg-[#fdfbf7] p-8 text-center text-sm text-[#7b7266]">
              No emails match this filter
            </div>
          ) : (
            filtered.map((email) => {
              const isSelected = selected?.id === email.id;
              const isChecked = checkedIds.includes(email.id);
              return (
                <div
                  key={email.id}
                  onClick={() => setSelectedId(email.id)}
                  className={`cursor-pointer rounded-xl border p-4 transition-colors duration-150 ${
                    isSelected
                      ? "border-[rgba(29,78,216,0.35)] border-l-2 border-l-[#1d4ed8] bg-[#fdfbf7] shadow-[0_1px_3px_rgba(31,27,22,0.06)]"
                      : "border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] hover:border-[rgba(31,27,22,0.18)]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        e.stopPropagation();
                        toggleCheck(email.id);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-1 h-4 w-4 rounded border-[rgba(31,27,22,0.2)] text-[#1d4ed8] focus:ring-[#1d4ed8]"
                      title="Select for bulk approve"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-[#5e554a]">
                          {email.fromName}
                        </span>
                        <span className="shrink-0 font-mono text-xs tabular-nums text-[#7b7266]">
                          {email.id}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-[#1f1b16]">
                        {email.subject}
                      </p>

                      {/* Primary Category + Confidence + Status */}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <CategoryBadge category={email.primaryCategory} />
                        <StatusBadge status={email.status} />
                        <span
                          className={`ml-auto font-mono text-xs font-medium tabular-nums ${
                            email.confidence >= 85
                              ? "text-[#15803d]"
                              : email.confidence >= 75
                              ? "text-[#b45309]"
                              : "text-[#b91c1c]"
                          }`}
                        >
                          {email.confidence}%
                        </span>
                      </div>

                      {/* Secondary Tags */}
                      {email.secondaryTags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {email.secondaryTags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center gap-1 rounded bg-[#f4f0e8] px-2 py-0.5 font-mono text-xs text-[#5e554a]"
                            >
                              <Tag className="h-3 w-3 text-[#7b7266]" strokeWidth={1.5} />
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Pane: Human Approval Gate */}
        <div data-tour="triage-approval" className="lg:col-span-7">
          {selected ? (
            <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)] space-y-4">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[rgba(31,27,22,0.08)] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs tabular-nums text-[#7b7266]">
                      {selected.id}
                    </span>
                    <StatusBadge status={selected.status} />
                    <span className="inline-flex items-center gap-1 rounded bg-[#f4f0e8] px-2 py-0.5 text-xs font-medium text-[#5e554a]">
                      <Globe className="h-3.5 w-3.5 text-[#7b7266]" strokeWidth={1.5} />
                      {selected.language}
                    </span>
                  </div>
                  <h2 className="mt-2 text-base font-medium text-[#1f1b16]">
                    {selected.subject}
                  </h2>
                  <p className="mt-1 text-xs text-[#7b7266]">
                    From <span className="font-medium text-[#1f1b16]">{selected.fromName}</span>{" "}
                    ({selected.fromEmail}) → <span className="font-mono">{selected.toInbox}</span>
                  </p>
                </div>

                {/* Category Override */}
                <div className="flex flex-col items-end gap-1">
                  <label className="text-xs font-medium text-[#7b7266]">
                    Primary route (override)
                  </label>
                  <select
                    value={editCategory}
                    onChange={(e) =>
                      setEditCategory(e.target.value as PrimaryCategory)
                    }
                    className="h-8 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-xs font-medium text-[#1f1b16] focus:border-[#1d4ed8] focus:bg-[#fdfbf7] focus:outline-none transition-colors duration-150"
                  >
                    {Object.entries(CATEGORY_META).map(([key, meta]) => (
                      <option key={key} value={key}>
                        {meta.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Prompt Injection Alert */}
              {selected.promptInjectionDetected && (
                <div className="flex items-start gap-3 rounded-lg border border-[rgba(185,28,28,0.2)] bg-[#fee2e2]/40 p-3 text-xs text-[#991b1b]">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-[#b91c1c] mt-0.5" strokeWidth={1.5} />
                  <div>
                    <p className="font-medium">
                      Prompt injection detected and neutralized
                    </p>
                    <p className="mt-1 text-[#7f1d1d]">
                      Ignored untrusted instruction inside email body:{" "}
                      <code className="rounded bg-[#fdfbf7] px-1.5 py-0.5 font-mono">
                        &ldquo;{selected.promptInjectionSnippet}&rdquo;
                      </code>
                    </p>
                  </div>
                </div>
              )}

              {/* Escalation Reason */}
              {selected.escalationReason && (
                <div className="flex items-start gap-3 rounded-lg border border-[rgba(180,83,9,0.2)] bg-[#fef3c7]/40 p-3 text-xs text-[#92400e]">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-[#b45309] mt-0.5" strokeWidth={1.5} />
                  <div>
                    <p className="font-medium tabular-nums">
                      Escalated to human reviewer ({selected.confidence}% confidence)
                    </p>
                    <p className="mt-1 text-[#78350f]">
                      {selected.escalationReason}
                    </p>
                  </div>
                </div>
              )}

              {/* Original Email Body */}
              <div className="rounded-lg border border-[rgba(31,27,22,0.09)] bg-[#f7f4ee] p-4">
                <div className="mb-2 text-xs font-medium text-[#7b7266]">
                  Original email content
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#1f1b16]">
                  {selected.body}
                </p>
              </div>

              {/* Proposed Route + Policy + Structured Preview */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <ExternalWriteBadge write={selected.externalWrite} />
                  {selected.policyClause && (
                    <span className="rounded-md border border-[rgba(29,78,216,0.15)] bg-[#eff6ff] px-3 py-1 text-xs text-[#1e40af]">
                      {selected.policyClause}
                    </span>
                  )}
                </div>

                {/* Extracted Lead Preview for sales_lead */}
                {selected.extractedLead && (
                  <div className="rounded-lg border border-[rgba(21,128,61,0.2)] bg-[#dcfce7]/30 p-3 text-xs">
                    <div className="mb-2 flex items-center gap-2 font-medium text-[#166534]">
                      <TrendingUp className="h-4 w-4 text-[#15803d]" strokeWidth={1.5} />
                      Extracted lead (saves to Sales Leads on approval)
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[#1f1b16]">
                      <div>
                        <span className="text-[#7b7266]">Company:</span>{" "}
                        <span className="font-medium">
                          {selected.extractedLead.company}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#7b7266]">Size:</span>{" "}
                        <span className="font-medium tabular-nums">
                          {selected.extractedLead.companySize}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#7b7266]">Intent:</span>{" "}
                        <span className="font-medium">
                          {selected.extractedLead.intent}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#7b7266]">Est. value:</span>{" "}
                        <span className="font-mono font-medium tabular-nums text-[#15803d]">
                          {selected.extractedLead.estimatedValue}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Structured Bug Summary for bug_report */}
                {selected.bugSummary && (
                  <div className="rounded-lg border border-[rgba(180,83,9,0.2)] bg-[#fef3c7]/30 p-3 text-xs text-[#1f1b16] space-y-1">
                    <div className="flex items-center justify-between font-medium text-[#92400e]">
                      <span>Structured bug summary → #engineering</span>
                      <span className="rounded bg-[#fef3c7] px-2 py-0.5 font-mono text-xs">
                        Severity: {selected.bugSummary.severity}
                      </span>
                    </div>
                    <p>
                      <span className="text-[#7b7266]">Account:</span>{" "}
                      {selected.bugSummary.account}
                    </p>
                    <p>
                      <span className="text-[#7b7266]">Steps:</span>{" "}
                      {selected.bugSummary.stepsToReproduce.join(" → ")}
                    </p>
                  </div>
                )}
              </div>

              {/* Editable Draft Action */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-xs font-medium text-[#1f1b16]">
                    Proposed action / editable draft
                  </label>
                  <span className="text-xs text-[#7b7266]">
                    {selected.proposedActionSummary}
                  </span>
                </div>
                <textarea
                  rows={6}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  className="w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] p-3 text-sm text-[#1f1b16] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
                />
              </div>

              {/* Human Approval Gate Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(31,27,22,0.08)] pt-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleAction("save_draft")}
                    disabled={busy}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] disabled:opacity-50 transition-colors duration-150"
                  >
                    <Save className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
                    Save draft &amp; route
                  </button>
                  <button
                    onClick={() => handleAction("reject")}
                    disabled={busy}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-[rgba(185,28,28,0.2)] bg-[#fee2e2]/40 px-3 text-xs font-medium text-[#991b1b] hover:bg-[#fee2e2]/70 disabled:opacity-50 transition-colors duration-150"
                  >
                    <X className="h-4 w-4" strokeWidth={1.5} />
                    Reject / hold
                  </button>
                </div>

                <button
                  onClick={() => handleAction("approve")}
                  disabled={busy}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1d4ed8] px-4 text-xs font-medium text-white hover:bg-[#1e40af] disabled:opacity-50 transition-colors duration-150"
                >
                  {selected.status === "approved" ? (
                    <Check className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Send className="h-4 w-4" strokeWidth={1.5} />
                  )}
                  {selected.status === "approved"
                    ? "Re-execute approved action"
                    : "Approve & execute"}
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[rgba(31,27,22,0.15)] bg-[#fdfbf7] p-12 text-center text-sm text-[#7b7266]">
              Select an email from the queue to review and approve
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
