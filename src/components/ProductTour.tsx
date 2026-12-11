"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Filter,
  Inbox,
  Plug,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Table,
  Users,
  X,
} from "lucide-react";

export type TourTab = "triage" | "leads" | "connections" | "eval";

interface TourStep {
  target: string;
  pageLabel: string;
  title: string;
  subtitle: string;
  description: string;
  highlight: string;
  tab: TourTab;
  icon: typeof Inbox;
}

const TOUR_STEPS: TourStep[] = [
  {
    target: "triage-analytics",
    pageLabel: "Inbox Triage",
    title: "Live triage metrics & queue health",
    subtitle: "KPI strip & category breakdown",
    description:
      "Track incoming volume, emails awaiting human approval, escalated tickets, captured sales leads, and category distribution at a glance.",
    highlight:
      "High-confidence pending counts update live as you review and approve emails",
    tab: "triage",
    icon: BarChart3,
  },
  {
    target: "triage-toolbar",
    pageLabel: "Inbox Triage",
    title: "Search & filter queue",
    subtitle: "Queue controls",
    description:
      "Search by sender, subject, or #tag, use the filter icon dropdown to focus on a specific category or status, or bulk-approve safe tickets.",
    highlight:
      "Low-confidence or Needs Human emails are automatically excluded from Bulk Approve",
    tab: "triage",
    icon: Filter,
  },
  {
    target: "triage-queue",
    pageLabel: "Inbox Triage",
    title: "Classified inbox queue",
    subtitle: "Single primary route + tags",
    description:
      "Each email is assigned one Primary Category (Billing, Bug Report, Sales Lead, Partnership, Spam/Phishing, or Needs Human), a confidence score, and secondary tags like #hinglish.",
    highlight:
      "Click any email card here to inspect its message and proposed action on the right",
    tab: "triage",
    icon: Inbox,
  },
  {
    target: "triage-approval",
    pageLabel: "Inbox Triage",
    title: "The human approval gate",
    subtitle: "Review, edit & execute",
    description:
      "Inspect the original email, proposed draft or Slack alert, and confidence score. Edit the reply or override the category before clicking Approve & execute or Reject / hold.",
    highlight:
      "Nothing is ever sent to a customer or Slack without a human clicking Approve",
    tab: "triage",
    icon: ShieldCheck,
  },
  {
    target: "leads-header",
    pageLabel: "Sales Leads",
    title: "Automatic lead capture & CSV export",
    subtitle: "Built-in CRM handoff",
    description:
      "Approved Sales Lead emails automatically extract company, contact, team size, intent, and estimated deal value into this module and can be exported to CSV anytime.",
    highlight:
      "Approving a Sales Lead email in Inbox Triage saves it here automatically",
    tab: "leads",
    icon: Users,
  },
  {
    target: "leads-table",
    pageLabel: "Sales Leads",
    title: "Lead pipeline & stage tracking",
    subtitle: "Stage management",
    description:
      "Track every captured lead from New through Contacted, Qualified, and Closed Won directly inside the table without needing an external CRM.",
    highlight:
      "Stage updates persist immediately and stay linked to the source email ID",
    tab: "leads",
    icon: Table,
  },
  {
    target: "connections-mode",
    pageLabel: "Connections",
    title: "Demo mode vs. live n8n mode",
    subtitle: "Execution engine switch",
    description:
      "Run immediately in Demo mode with built-in sample data, or switch to Live n8n mode so your n8n workflow polls real inboxes and executes approved writes.",
    highlight:
      "Your team manages everything from this console without ever opening n8n",
    tab: "connections",
    icon: Plug,
  },
  {
    target: "connections-cards",
    pageLabel: "Connections",
    title: "Slack & n8n integrations",
    subtitle: "Credentials & connection tests",
    description:
      "Configure your Slack #engineering bot/webhook and the n8n API endpoint. Use Test connection on each card to verify health before going live.",
    highlight:
      "Saving syncs credentials securely to your backend and n8n engine",
    tab: "connections",
    icon: ShieldCheck,
  },
  {
    target: "eval-metrics",
    pageLabel: "Accuracy & Safety",
    title: "Safety & accuracy scorecard",
    subtitle: "Model performance",
    description:
      "Monitor test-set category accuracy, false escalation rate, and prompt-injection defense across your labelled evaluation benchmark.",
    highlight:
      "Tracks both classification precision and zero-unauthorized-write safety",
    tab: "eval",
    icon: BarChart3,
  },
  {
    target: "eval-thresholds",
    pageLabel: "Accuracy & Safety",
    title: "Escalation guardrails & thresholds",
    subtitle: "When emails route to Needs Human",
    description:
      "Review the exact policy rules that trigger human escalation: confidence below 75%, refunds over ₹10,000, legal/churn threats, and VIP partner accounts.",
    highlight:
      "Ensures high-risk or ambiguous tickets never get auto-replied",
    tab: "eval",
    icon: Sliders,
  },
  {
    target: "eval-table",
    pageLabel: "Accuracy & Safety",
    title: "Labelled evaluation dataset",
    subtitle: "Auditable test cases",
    description:
      "Inspect every benchmark email, its expected vs. predicted category, confidence score, and pass/escalation notes.",
    highlight:
      "Makes model behavior transparent and easy to audit before production rollout",
    tab: "eval",
    icon: ShieldAlert,
  },
];

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

interface ProductTourProps {
  open: boolean;
  activeTab: TourTab;
  onClose: () => void;
  onSwitchTab: (tab: TourTab) => void;
  onMarkTabSeen?: (tab: TourTab) => void;
  onSkipAll?: () => void;
}

export function ProductTour({
  open,
  activeTab,
  onClose,
  onSwitchTab,
  onMarkTabSeen,
  onSkipAll,
}: ProductTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [viewport, setViewport] = useState({ width: 1280, height: 800 });

  useEffect(() => {
    if (!open) return;
    const matchIndex = TOUR_STEPS.findIndex((s) => s.tab === activeTab);
    const nextIdx = matchIndex >= 0 ? matchIndex : 0;
    setStepIndex(nextIdx);
    onMarkTabSeen?.(TOUR_STEPS[nextIdx].tab);
  }, [open, activeTab, onMarkTabSeen]);

  const step = TOUR_STEPS[stepIndex];

  const measureTarget = useCallback(() => {
    if (typeof window === "undefined") return;
    setViewport({ width: window.innerWidth, height: window.innerHeight });
    const el = document.querySelector(`[data-tour="${step.target}"]`);
    if (!el) {
      setTargetRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setTargetRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
      right: r.right,
      bottom: r.bottom,
    });
  }, [step.target]);

  useEffect(() => {
    if (!open) return;

    const scrollAndMeasure = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      measureTarget();
    };

    const raf = requestAnimationFrame(scrollAndMeasure);
    const t1 = setTimeout(measureTarget, 150);
    const t2 = setTimeout(measureTarget, 400);

    window.addEventListener("scroll", measureTarget, true);
    window.addEventListener("resize", measureTarget);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("scroll", measureTarget, true);
      window.removeEventListener("resize", measureTarget);
    };
  }, [open, stepIndex, step.target, measureTarget]);

  const goTo = useCallback(
    (nextIndex: number) => {
      setStepIndex(nextIndex);
      const nextTab = TOUR_STEPS[nextIndex].tab;
      onMarkTabSeen?.(nextTab);
      onSwitchTab(nextTab);
    },
    [onMarkTabSeen, onSwitchTab]
  );

  const handleFinish = useCallback(() => {
    onMarkTabSeen?.(step.tab);
    onClose();
  }, [onClose, onMarkTabSeen, step.tab]);

  const handleSkip = useCallback(() => {
    onSkipAll?.();
    onClose();
  }, [onClose, onSkipAll]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleFinish();
      if (e.key === "ArrowRight" && stepIndex < TOUR_STEPS.length - 1) {
        goTo(stepIndex + 1);
      }
      if (e.key === "ArrowLeft" && stepIndex > 0) {
        goTo(stepIndex - 1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, stepIndex, goTo, handleFinish]);

  if (!open) return null;

  const Icon = step.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  // Compute anchored popover position next to the highlighted feature section
  const cardWidth = Math.min(410, viewport.width - 32);
  const estimatedCardHeight = 290;
  const pad = 14;

  const getPopoverStyle = (): React.CSSProperties => {
    if (!targetRect) {
      return {
        top: "50%",
        left: "50%",
        transform: "translate(-50%, -50%)",
        width: cardWidth,
      };
    }

    const spaceBelow = viewport.height - targetRect.bottom;
    const spaceAbove = targetRect.top;
    const spaceRight = viewport.width - targetRect.right;
    const spaceLeft = targetRect.left;

    let top = 24;
    let left = Math.max(
      16,
      Math.min(
        targetRect.left + targetRect.width / 2 - cardWidth / 2,
        viewport.width - cardWidth - 16
      )
    );

    if (spaceBelow >= estimatedCardHeight + pad) {
      top = targetRect.bottom + pad;
    } else if (spaceAbove >= estimatedCardHeight + pad) {
      top = Math.max(16, targetRect.top - estimatedCardHeight - pad);
    } else if (spaceRight >= cardWidth + pad + 16) {
      left = targetRect.right + pad;
      top = Math.max(
        16,
        Math.min(targetRect.top, viewport.height - estimatedCardHeight - 16)
      );
    } else if (spaceLeft >= cardWidth + pad + 16) {
      left = targetRect.left - cardWidth - pad;
      top = Math.max(
        16,
        Math.min(targetRect.top, viewport.height - estimatedCardHeight - 16)
      );
    } else {
      top = Math.max(16, viewport.height - estimatedCardHeight - 20);
      left = Math.max(16, viewport.width - cardWidth - 20);
    }

    return {
      top,
      left,
      width: cardWidth,
    };
  };

  return (
    <>
      {/* Click-shield backdrop */}
      <div
        className="fixed inset-0 z-40"
        onClick={handleFinish}
        aria-hidden="true"
      />

      {/* Spotlight Cutout around the active major feature section */}
      {targetRect ? (
        <div
          className="pointer-events-none fixed z-40 rounded-xl ring-2 ring-[#1d4ed8]"
          style={{
            top: Math.max(4, targetRect.top - 6),
            left: Math.max(4, targetRect.left - 6),
            width: targetRect.width + 12,
            height: targetRect.height + 12,
            boxShadow: "0 0 0 9999px rgba(31, 27, 22, 0.45)",
          }}
        />
      ) : (
        <div className="pointer-events-none fixed inset-0 z-40 bg-[#1f1b16]/45" />
      )}

      {/* Anchored Feature Tour Card */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={step.title}
        style={getPopoverStyle()}
        className="fixed z-50 rounded-xl border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] p-5 shadow-[0_8px_24px_rgba(31,27,22,0.12)] space-y-4 transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] p-2 text-[#5e554a]">
              <Icon className="h-4 w-4" strokeWidth={1.5} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[#efe9df] px-2 py-0.5 text-xs font-medium text-[#1f1b16]">
                  {step.pageLabel}
                </span>
                <p className="font-mono text-xs tabular-nums text-[#7b7266]">
                  {stepIndex + 1}/{TOUR_STEPS.length} · {step.subtitle}
                </p>
              </div>
              <h2 className="mt-1 text-base font-medium text-[#1f1b16]">
                {step.title}
              </h2>
            </div>
          </div>

          <button
            onClick={handleFinish}
            aria-label="Close product tour"
            className="rounded-lg p-1.5 text-[#7b7266] hover:bg-[#efe9df] hover:text-[#1f1b16] transition-colors duration-150"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <p className="text-xs leading-relaxed text-[#5e554a]">
          {step.description}
        </p>

        <div className="rounded-lg border border-[rgba(29,78,216,0.16)] bg-[#eff6ff] px-3 py-2 text-xs text-[#1e40af]">
          {step.highlight}
        </div>

        {/* Step Dots */}
        <div className="flex items-center justify-center gap-1.5 pt-0.5">
          {TOUR_STEPS.map((s, idx) => (
            <button
              key={s.target}
              onClick={() => goTo(idx)}
              title={`${s.pageLabel}: ${s.title}`}
              aria-label={`Go to step ${idx + 1}: ${s.title}`}
              className={`h-1.5 rounded-full transition-colors duration-150 ${
                idx === stepIndex
                  ? "w-6 bg-[#1d4ed8]"
                  : "w-1.5 bg-[#d6cfc4] hover:bg-[#9c9286]"
              }`}
            />
          ))}
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between border-t border-[rgba(31,27,22,0.08)] pt-3">
          <button
            onClick={handleSkip}
            className="text-xs font-medium text-[#7b7266] hover:text-[#1f1b16] transition-colors duration-150"
          >
            Skip tour
          </button>

          <div className="flex items-center gap-2">
            {!isFirst && (
              <button
                onClick={() => goTo(stepIndex - 1)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] transition-colors duration-150"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#7b7266]" strokeWidth={1.5} />
                Back
              </button>
            )}

            {isLast ? (
              <button
                onClick={handleFinish}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 text-xs font-medium text-white hover:bg-[#1e40af] transition-colors duration-150"
              >
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                Finish tour
              </button>
            ) : (
              <button
                onClick={() => goTo(stepIndex + 1)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1d4ed8] px-3 text-xs font-medium text-white hover:bg-[#1e40af] transition-colors duration-150"
              >
                Next
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
