"use client";

import { useState } from "react";
import {
  Info,
  Lock,
  MessageSquare,
  Plug,
  RefreshCw,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { PlatformConnections } from "@/lib/types";

interface ConnectionsModuleProps {
  connections: PlatformConnections;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string, type?: "success" | "info" | "error") => void;
}

export function ConnectionsModule({
  connections,
  onRefresh,
  onNotify,
}: ConnectionsModuleProps) {
  const [form, setForm] = useState<PlatformConnections>(connections);
  const [slackSecret, setSlackSecret] = useState("");
  const [n8nSecret, setN8nSecret] = useState("");
  const [saving, setSaving] = useState(false);
  const [savingFounder, setSavingFounder] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);

  const saveFounderEmail = async () => {
    setSavingFounder(true);
    try {
      const res = await fetch("/api/connections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderEmail: form.founderEmail,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      await onRefresh();
      onNotify("Founder email saved", "success");
    } catch {
      onNotify("Failed to save founder email", "error");
    } finally {
      setSavingFounder(false);
    }
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/connections", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: form.mode,
          founderEmail: form.founderEmail,
          slack: {
            ...form.slack,
            botToken: slackSecret || undefined,
          },
          n8n: {
            ...form.n8n,
            apiKey: n8nSecret || undefined,
          },
        }),
      });
      const data = await res.json();
      await onRefresh();
      onNotify(
        data.syncedToN8n
          ? "Saved and synced credentials to n8n"
          : "Connections saved",
        "success"
      );
    } catch {
      onNotify("Failed to save connections", "error");
    } finally {
      setSaving(false);
    }
  };

  const testTarget = async (target: "slack" | "n8n") => {
    setTesting(target);
    try {
      const res = await fetch("/api/connections/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target }),
      });
      const data = await res.json();
      await onRefresh();
      onNotify(data.message, data.ok ? "success" : "error");
    } finally {
      setTesting(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Mode & Explanation Banner */}
      <div
        data-tour="connections-mode"
        className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-base font-medium text-[#1f1b16]">
              <Plug className="h-4 w-4 text-[#7b7266]" strokeWidth={1.5} />
              Platform connections
            </h2>
            <p className="mt-1 text-xs text-[#7b7266]">
              Connect Slack and your n8n Automation Engine directly from this console
            </p>
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-[rgba(31,27,22,0.09)] bg-[#efe9df]/60 p-1">
            <button
              onClick={() => setForm({ ...form, mode: "demo" })}
              className={`h-8 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                form.mode === "demo"
                  ? "bg-[#fdfbf7] text-[#1f1b16] shadow-[0_1px_2px_rgba(31,27,22,0.06)]"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              Demo mode
            </button>
            <button
              onClick={() => setForm({ ...form, mode: "live_n8n" })}
              className={`h-8 rounded-md px-3 text-xs font-medium transition-colors duration-150 ${
                form.mode === "live_n8n"
                  ? "bg-[#1d4ed8] text-white"
                  : "text-[#5e554a] hover:text-[#1f1b16]"
              }`}
            >
              Live n8n mode
            </button>
          </div>
        </div>

        {/* Clear Explanation of Why n8n Automation Engine is Needed */}
        <div className="flex items-start gap-3 rounded-lg border border-[rgba(29,78,216,0.16)] bg-[#eff6ff] p-4 text-xs text-[#1e3a8a]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1d4ed8]" strokeWidth={1.5} />
          <div className="space-y-1">
            <p className="font-medium text-[#1e40af]">
              Why connect the n8n Automation Engine
            </p>
            <p className="leading-relaxed text-[#1e3a8a]">
              This frontend is the <strong className="font-medium">Human Approval &amp; Operations Console</strong>. Your{" "}
              <strong className="font-medium">n8n workflow</strong> acts as the background automation engine: it polls incoming emails, runs classification and policy grounding, and executes approved writes (sending Gmail replies or posting Slack alerts to{" "}
              <code className="rounded bg-[#fdfbf7] px-1 py-0.5 font-mono text-xs">#engineering</code>).
            </p>
          </div>
        </div>
      </div>

      {/* 2 Connection Cards */}
      <div
        data-tour="connections-cards"
        className="grid grid-cols-1 gap-4 lg:grid-cols-2"
      >
        {/* Card 1: Slack (#engineering) */}
        <div className="flex flex-col justify-between space-y-4 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] p-2 text-[#5e554a]">
                  <MessageSquare className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-[#1f1b16]">
                    Slack alerts
                  </h3>
                  <p className="text-xs text-[#7b7266]">
                    Structured bug reports
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(31,27,22,0.1)] bg-[#f4f0e8] px-2 py-0.5 text-xs font-medium text-[#5e554a]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    connections.slack.connected ? "bg-[#15803d]" : "bg-[#9c9286]"
                  }`}
                />
                {connections.slack.connected ? "Connected" : "Not tested"}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-[#5e554a]">
                  Target channel
                </label>
                <input
                  type="text"
                  value={form.slack.channel}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      slack: { ...form.slack, channel: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-[#1f1b16] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[#5e554a]">
                  Incoming webhook URL
                </label>
                <input
                  type="url"
                  value={form.slack.webhookUrl}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      slack: { ...form.slack, webhookUrl: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 font-mono text-xs text-[#1f1b16] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[#5e554a]">
                  Slack bot token (optional)
                </label>
                <input
                  type="password"
                  value={slackSecret}
                  onChange={(e) => setSlackSecret(e.target.value)}
                  placeholder={
                    connections.slack.botTokenSet
                      ? "xoxb-•••••••• (saved)"
                      : "xoxb-..."
                  }
                  className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-[#1f1b16] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
                />
              </div>
            </div>
          </div>

          <button
            onClick={() => testTarget("slack")}
            disabled={testing === "slack"}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] transition-colors duration-150"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#7b7266] ${testing === "slack" ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            Send test Slack ping
          </button>
        </div>

        {/* Card 3: n8n Automation Engine */}
        <div className="flex flex-col justify-between space-y-4 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg border border-[rgba(31,27,22,0.08)] bg-[#f7f4ee] p-2 text-[#5e554a]">
                  <Workflow className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-[#1f1b16]">
                    n8n Automation Engine
                  </h3>
                  <p className="text-xs text-[#7b7266]">Webhook bridge</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[rgba(31,27,22,0.1)] bg-[#f4f0e8] px-2 py-0.5 text-xs font-medium text-[#5e554a]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    connections.n8n.connected ? "bg-[#15803d]" : "bg-[#b45309]"
                  }`}
                />
                {connections.n8n.connected ? "Live linked" : "Demo mode"}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="mb-1 block font-medium text-[#5e554a]">
                  Ingest webhook (GET triaged emails)
                </label>
                <input
                  type="url"
                  value={form.n8n.ingestWebhookUrl}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      n8n: { ...form.n8n, ingestWebhookUrl: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 font-mono text-xs text-[#1f1b16] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[#5e554a]">
                  Execute webhook (POST approved action)
                </label>
                <input
                  type="url"
                  value={form.n8n.executeWebhookUrl}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      n8n: { ...form.n8n, executeWebhookUrl: e.target.value },
                    })
                  }
                  className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 font-mono text-xs text-[#1f1b16] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-[#5e554a]">
                  Webhook secret (X-N8N-Secret)
                </label>
                <input
                  type="password"
                  value={n8nSecret}
                  onChange={(e) => setN8nSecret(e.target.value)}
                  placeholder={
                    connections.n8n.apiKeySet
                      ? "•••••••• (saved)"
                      : "Shared webhook secret"
                  }
                  className="h-9 w-full rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-[#1f1b16] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
                />
              </div>
            </div>
          </div>

          <button
            onClick={() => testTarget("n8n")}
            disabled={testing === "n8n"}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-3 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] transition-colors duration-150"
          >
            <RefreshCw
              className={`h-4 w-4 text-[#7b7266] ${testing === "n8n" ? "animate-spin" : ""}`}
              strokeWidth={1.5}
            />
            Test n8n webhook
          </button>
        </div>
      </div>

      {/* Separated Founder Forwarding Email Section */}
      <div className="rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-5 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex-1 min-w-[260px] space-y-2">
            <div>
              <h3 className="text-sm font-medium text-[#1f1b16]">
                Founder forwarding email
              </h3>
              <p className="mt-0.5 text-xs text-[#7b7266]">
                Destination address for approved partnership forwards and founder escalations
              </p>
            </div>
            <input
              type="email"
              value={form.founderEmail}
              onChange={(e) =>
                setForm({ ...form, founderEmail: e.target.value })
              }
              placeholder="founder@company.com"
              aria-label="Founder forwarding email"
              className="h-9 w-full max-w-md rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#fdfbf7] px-3 text-xs text-[#1f1b16] placeholder:text-[#7b7266] focus:border-[#1d4ed8] focus:outline-none transition-colors duration-150"
            />
          </div>

          <button
            onClick={saveFounderEmail}
            disabled={savingFounder}
            className="h-9 rounded-lg border border-[rgba(31,27,22,0.12)] bg-[#f7f4ee] px-4 text-xs font-medium text-[#1f1b16] hover:bg-[#efe9df] disabled:opacity-50 transition-colors duration-150"
          >
            {savingFounder ? "Saving..." : "Save founder email"}
          </button>
        </div>
      </div>

      {/* Save + Least Privilege Footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[rgba(31,27,22,0.09)] bg-[#fdfbf7] p-4 shadow-[0_1px_2px_rgba(31,27,22,0.04)]">
        <div className="flex items-center gap-3 text-xs text-[#5e554a]">
          <ShieldCheck className="h-4 w-4 shrink-0 text-[#15803d]" strokeWidth={1.5} />
          <span>
            <strong className="font-medium text-[#1f1b16]">Least-privilege guarantee:</strong>{" "}
            <Lock className="mr-1 inline h-3.5 w-3.5 text-[#7b7266]" strokeWidth={1.5} />
            The classifier and spam paths hold zero write tokens. Credentials are invoked only after a human clicks{" "}
            <strong className="font-medium text-[#1f1b16]">Approve &amp; execute</strong>.
          </span>
        </div>

        <button
          onClick={saveAll}
          disabled={saving}
          className="h-9 rounded-lg bg-[#1d4ed8] px-4 text-xs font-medium text-white hover:bg-[#1e40af] disabled:opacity-50 transition-colors duration-150"
        >
          {saving ? "Saving..." : "Save all connections"}
        </button>
      </div>
    </div>
  );
}
