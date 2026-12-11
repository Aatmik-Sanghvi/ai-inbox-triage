"use client";

import { useCallback, useEffect, useState } from "react";
import {
  BarChart3,
  HelpCircle,
  Inbox,
  Plug,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { AnalyticsStrip } from "@/components/AnalyticsStrip";
import { ConnectionsModule } from "@/components/ConnectionsModule";
import { EvalModule } from "@/components/EvalModule";
import { LeadsModule } from "@/components/LeadsModule";
import { ProductTour } from "@/components/ProductTour";
import { TriageWorkspace } from "@/components/TriageWorkspace";
import { PlatformConnections, SalesLead, TriageEmail } from "@/lib/types";

type ActiveTab = "triage" | "leads" | "connections" | "eval";

export default function HomePage() {
  const [tab, setTab] = useState<ActiveTab>("triage");
  const [emails, setEmails] = useState<TriageEmail[]>([]);
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [connections, setConnections] = useState<PlatformConnections | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [toast, setToast] = useState<{
    msg: string;
    type: "success" | "info" | "error";
  } | null>(null);

  const notify = useCallback(
    (msg: string, type: "success" | "info" | "error" = "info") => {
      setToast({ msg, type });
      setTimeout(() => setToast(null), 3500);
    },
    []
  );

  const fetchAll = useCallback(async (syncN8n = false) => {
    try {
      const [triageRes, leadsRes, connRes] = await Promise.all([
        fetch(`/api/triage${syncN8n ? "?sync=true" : ""}`, {
          cache: "no-store",
        }),
        fetch("/api/leads", { cache: "no-store" }),
        fetch("/api/connections", { cache: "no-store" }),
      ]);
      const triageData = await triageRes.json();
      const leadsData = await leadsRes.json();
      const connData = await connRes.json();

      setEmails(triageData.emails || []);
      setLeads(leadsData.leads || []);
      setConnections(connData.connections || null);
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (localStorage.getItem("clearbox_tour_skipped") === "true") return;
    try {
      const raw = localStorage.getItem("clearbox_tour_seen_pages");
      const seen: ActiveTab[] = raw ? JSON.parse(raw) : [];
      if (!seen.includes(tab)) {
        setTourOpen(true);
      }
    } catch {
      setTourOpen(true);
    }
  }, [tab]);

  const markTabSeen = useCallback((seenTab: ActiveTab) => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem("clearbox_tour_seen_pages");
      const seen: ActiveTab[] = raw ? JSON.parse(raw) : [];
      if (!seen.includes(seenTab)) {
        localStorage.setItem(
          "clearbox_tour_seen_pages",
          JSON.stringify([...seen, seenTab])
        );
      }
    } catch {
      localStorage.setItem(
        "clearbox_tour_seen_pages",
        JSON.stringify([seenTab])
      );
    }
  }, []);

  const skipAllTours = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("clearbox_tour_skipped", "true");
    }
  }, []);

  const handleCloseTour = () => {
    setTourOpen(false);
  };

  const handleResetDemo = async () => {
    setSyncing(true);
    await fetch("/api/triage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset_demo" }),
    });
    await fetchAll(false);
    notify("Workspace cleared", "info");
  };

  const pendingCount = emails.filter(
    (e) => e.status === "pending_review"
  ).length;

  return (
    <div className="min-h-screen bg-[#f7f4ee] text-[#1f1b16]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-[rgba(31,27,22,0.09)] bg-[#fdfbf7]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#1f1b16] text-[#fdfbf7]"
              aria-hidden="true"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <rect
                  x="2"
                  y="3"
                  width="14"
                  height="12"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M2.5 6.5L9 10.5L15.5 6.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
                <circle cx="14.5" cy="4.5" r="2" fill="#3b82f6" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-medium text-[#1f1b16]">
                  ClearBox Triage
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(31,27,22,0.1)] bg-[#f4f0e8] px-2 py-0.5 font-mono text-xs text-[#5e554a]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      connections?.mode === "live_n8n"
                        ? "bg-[#15803d]"
                        : "bg-[#1d4ed8]"
                    }`}
                  />
                  {connections?.mode === "live_n8n"
                    ? "Live n8n"
                    : "Demo mode"}
                </span>
              </div>
              <p className="text-xs text-[#7b7266]">
                Human-in-the-loop inbox routing &amp; approval console
              </p>
            </div>
          </div>

          {/* Primary Navigation Tabs */}
          <nav className="flex items-center gap-1 rounded-lg border border-[rgba(31,27,22,0.09)] bg-[#efe9df]/60 p-1">
            <button
              onClick={() => setTab("triage")}
              className={`inline-flex h-8 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                tab === "triage"
                  ? "bg-[#fdfbf7] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              <Inbox className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
              <span>Inbox Triage</span>
              {pendingCount > 0 && (
                <span className="font-mono text-xs tabular-nums text-[#1d4ed8]">
                  {pendingCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setTab("leads")}
              className={`inline-flex h-8 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                tab === "leads"
                  ? "bg-[#fdfbf7] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              <Users className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
              <span>Sales Leads</span>
              <span className="font-mono text-xs tabular-nums text-[#7b7266]">
                {leads.length}
              </span>
            </button>

            <button
              onClick={() => setTab("connections")}
              className={`inline-flex h-8 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                tab === "connections"
                  ? "bg-[#fdfbf7] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              <Plug className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
              <span>Connections</span>
            </button>

            <button
              onClick={() => setTab("eval")}
              className={`inline-flex h-8 items-center gap-2 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                tab === "eval"
                  ? "bg-[#fdfbf7] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              <BarChart3 className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
              <span>Accuracy &amp; Safety</span>
            </button>
          </nav>

          {/* Right Utility Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setTourOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] transition-colors duration-150"
              title="Open product tour"
            >
              <HelpCircle className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
              Tour
            </button>
            <button
              onClick={() => {
                setSyncing(true);
                fetchAll(true);
              }}
              disabled={syncing}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-xs font-medium text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16] transition-colors duration-150"
              title="Sync with n8n ingest webhook"
            >
              <RefreshCw
                className={`h-4 w-4 text-[#7b7266] ${syncing ? "animate-spin" : ""}`}
                strokeWidth={1.5}
              />
              Sync
            </button>
            <button
              onClick={handleResetDemo}
              disabled={syncing}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-xs font-medium text-[#5e554a] hover:bg-[#efe9df] hover:text-[#1f1b16] transition-colors duration-150"
              title="Reset demo dataset"
            >
              <RotateCcw className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-4 py-3 text-xs font-medium text-[#1f1b16] shadow-[0_8px_24px_rgba(31,27,22,0.08)]">
          <ShieldCheck
            className={`h-4 w-4 ${
              toast.type === "error"
                ? "text-[#b91c1c]"
                : toast.type === "success"
                ? "text-[#15803d]"
                : "text-[#1d4ed8]"
            }`}
            strokeWidth={1.5}
          />
          {toast.msg}
        </div>
      )}

      {/* Product Tour Modal */}
      <ProductTour
        open={tourOpen}
        activeTab={tab}
        onClose={handleCloseTour}
        onSwitchTab={setTab}
        onMarkTabSeen={markTabSeen}
        onSkipAll={skipAllTours}
      />

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 py-6 space-y-6">
        {loading ? (
          <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-12 text-center text-sm text-[#7b7266]">
            Loading ClearBox Triage Console
          </div>
        ) : (
          <>
            {tab === "triage" && (
              <>
                <AnalyticsStrip emails={emails} leadsCount={leads.length} />
                <TriageWorkspace
                  emails={emails}
                  onRefresh={() => fetchAll(false)}
                  onNotify={notify}
                />
              </>
            )}

            {tab === "leads" && (
              <LeadsModule
                leads={leads}
                onRefresh={() => fetchAll(false)}
                onNotify={notify}
              />
            )}

            {tab === "connections" && connections && (
              <ConnectionsModule
                connections={connections}
                onRefresh={() => fetchAll(false)}
                onNotify={notify}
              />
            )}

            {tab === "eval" && <EvalModule />}
          </>
        )}
      </main>
    </div>
  );
}
