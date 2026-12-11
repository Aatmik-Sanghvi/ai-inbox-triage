"use client";

import {
  AlertTriangle,
  Briefcase,
  Bug,
  CreditCard,
  Mail,
  MessageSquare,
  ShieldAlert,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import {
  ExternalWriteType,
  PrimaryCategory,
  TriageStatus,
} from "@/lib/types";

export const CATEGORY_META: Record<
  PrimaryCategory,
  {
    label: string;
    dot: string;
    bar: string;
    icon: typeof CreditCard;
  }
> = {
  billing: {
    label: "Billing",
    dot: "bg-[#1d4ed8]",
    bar: "bg-[#1d4ed8]",
    icon: CreditCard,
  },
  bug_report: {
    label: "Bug Report",
    dot: "bg-[#b45309]",
    bar: "bg-[#b45309]",
    icon: Bug,
  },
  sales_lead: {
    label: "Sales Lead",
    dot: "bg-[#15803d]",
    bar: "bg-[#15803d]",
    icon: TrendingUp,
  },
  partnership: {
    label: "Partnership",
    dot: "bg-[#4338ca]",
    bar: "bg-[#4338ca]",
    icon: Briefcase,
  },
  spam_or_phishing: {
    label: "Spam / Phishing",
    dot: "bg-[#7b7266]",
    bar: "bg-[#9c9286]",
    icon: ShieldAlert,
  },
  needs_human: {
    label: "Needs Human",
    dot: "bg-[#b91c1c]",
    bar: "bg-[#b91c1c]",
    icon: AlertTriangle,
  },
};

export function CategoryBadge({ category }: { category: PrimaryCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(31,27,22,0.1)] bg-[#f4f0e8] px-2 py-0.5 text-xs font-medium text-[#1f1b16]">
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function StatusBadge({ status }: { status: TriageStatus }) {
  switch (status) {
    case "pending_review":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(180,83,9,0.2)] bg-[#fef3c7]/50 px-2 py-0.5 text-xs font-medium text-[#92400e]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#b45309]" />
          Pending review
        </span>
      );
    case "approved":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(21,128,61,0.2)] bg-[#dcfce7]/50 px-2 py-0.5 text-xs font-medium text-[#166534]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#15803d]" />
          Approved
        </span>
      );
    case "rejected":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(185,28,28,0.2)] bg-[#fee2e2]/50 px-2 py-0.5 text-xs font-medium text-[#991b1b]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#b91c1c]" />
          Held / Rejected
        </span>
      );
    case "logged_dropped":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(31,27,22,0.1)] bg-[#efe9df] px-2 py-0.5 text-xs font-medium text-[#5e554a]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7b7266]" />
          Logged &amp; dropped
        </span>
      );
  }
}

export function ExternalWriteBadge({ write }: { write: ExternalWriteType }) {
  switch (write) {
    case "send_email":
      return (
        <span className="inline-flex items-center gap-2 rounded-md border border-[rgba(29,78,216,0.2)] bg-[#eff6ff] px-2.5 py-1 text-xs font-medium text-[#1e40af]">
          <Mail className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />
          External write: Send email
        </span>
      );
    case "slack_alert":
      return (
        <span className="inline-flex items-center gap-2 rounded-md border border-[rgba(180,83,9,0.2)] bg-[#fef3c7]/50 px-2.5 py-1 text-xs font-medium text-[#92400e]">
          <MessageSquare className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />
          External write: Slack #engineering
        </span>
      );
    case "send_email_and_save_lead":
      return (
        <span className="inline-flex items-center gap-2 rounded-md border border-[rgba(21,128,61,0.2)] bg-[#dcfce7]/50 px-2.5 py-1 text-xs font-medium text-[#166534]">
          <UserCheck className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />
          External write: Send email + Save lead
        </span>
      );
    case "forward_founder":
      return (
        <span className="inline-flex items-center gap-2 rounded-md border border-[rgba(31,27,22,0.12)] bg-[#efe9df] px-2.5 py-1 text-xs font-medium text-[#1f1b16]">
          <Mail className="h-4 w-4 text-[#5e554a]" strokeWidth={1.5} />
          External write: Forward to founder
        </span>
      );
    case "none":
      return (
        <span className="inline-flex items-center gap-2 rounded-md border border-[rgba(31,27,22,0.1)] bg-[#f4f0e8] px-2.5 py-1 text-xs font-medium text-[#5e554a]">
          <ShieldAlert className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
          Read-only (zero external write)
        </span>
      );
  }
}
