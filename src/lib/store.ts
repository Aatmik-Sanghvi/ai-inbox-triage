import { createClient, SupabaseClient } from "@supabase/supabase-js";
import {
  PlatformConnections,
  PrimaryCategory,
  SalesLead,
  TriageEmail,
} from "./types";

export interface StoreSecrets {
  slackBotToken: string;
  n8nApiKey: string;
}

interface MemoryStore {
  emails: TriageEmail[];
  leads: SalesLead[];
  connections: PlatformConnections;
  secrets: StoreSecrets;
}

const globalForStore = globalThis as unknown as {
  __clearboxStore?: MemoryStore;
  __clearboxSupabase?: SupabaseClient;
};

const EMPTY_CONNECTIONS: PlatformConnections = {
  mode: "live_n8n",
  slack: {
    connected: false,
    workspaceName: "",
    channel: "#engineering",
    webhookUrl: "",
    botTokenSet: false,
  },
  n8n: {
    connected: false,
    baseUrl: "",
    ingestWebhookUrl: "",
    executeWebhookUrl: "",
    syncConnectionsWebhookUrl: "",
    apiKeySet: false,
  },
  founderEmail: "",
};

function createInitialMemoryStore(): MemoryStore {
  return {
    emails: [],
    leads: [],
    connections: structuredClone(EMPTY_CONNECTIONS),
    secrets: {
      slackBotToken: process.env.SLACK_BOT_TOKEN || "",
      n8nApiKey: process.env.N8N_API_KEY || "",
    },
  };
}

function getMemoryStore(): MemoryStore {
  if (!globalForStore.__clearboxStore) {
    globalForStore.__clearboxStore = createInitialMemoryStore();
  }
  return globalForStore.__clearboxStore;
}

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function redisGet<T>(key: string): Promise<T | null> {
  const cfg = getRedisConfig();
  if (!cfg) return null;
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(["GET", key]),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: string | null };
    if (typeof data.result !== "string") return null;
    return JSON.parse(data.result) as T;
  } catch {
    return null;
  }
}

async function redisSet<T>(key: string, value: T): Promise<void> {
  const cfg = getRedisConfig();
  if (!cfg) return;
  await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["SET", key, JSON.stringify(value)]),
    cache: "no-store",
  });
}

export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;

  if (!globalForStore.__clearboxSupabase) {
    globalForStore.__clearboxSupabase = createClient(url, key, {
      auth: { persistSession: false },
    });
  }
  return globalForStore.__clearboxSupabase;
}

export async function getEmails(): Promise<TriageEmail[]> {
  if (getRedisConfig()) {
    return (await redisGet<TriageEmail[]>("clearbox:emails")) ?? [];
  }

  const sb = getSupabase();
  if (!sb) return getMemoryStore().emails;

  const { data, error } = await sb
    .from("triage_emails")
    .select("data")
    .order("created_at", { ascending: false });

  if (error) return getMemoryStore().emails;
  if (!data || data.length === 0) return [];

  return data.map((row) => row.data as TriageEmail);
}

export async function getEmailById(id: string): Promise<TriageEmail | null> {
  if (getRedisConfig()) {
    const emails = await getEmails();
    return emails.find((e) => e.id === id) || null;
  }

  const sb = getSupabase();
  if (!sb) {
    return getMemoryStore().emails.find((e) => e.id === id) || null;
  }

  const { data, error } = await sb
    .from("triage_emails")
    .select("data")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;
  return data.data as TriageEmail;
}

export async function upsertEmail(email: TriageEmail): Promise<void> {
  if (getRedisConfig()) {
    const emails = await getEmails();
    const idx = emails.findIndex((e) => e.id === email.id);
    if (idx >= 0) emails[idx] = email;
    else emails.unshift(email);
    await redisSet("clearbox:emails", emails);
    return;
  }

  const sb = getSupabase();
  if (!sb) {
    const mem = getMemoryStore();
    const idx = mem.emails.findIndex((e) => e.id === email.id);
    if (idx >= 0) mem.emails[idx] = email;
    else mem.emails.unshift(email);
    return;
  }

  await sb.from("triage_emails").upsert({
    id: email.id,
    data: email,
    created_at: email.receivedAt || new Date().toISOString(),
  });
}

export async function replaceAllEmails(emails: TriageEmail[]): Promise<void> {
  if (getRedisConfig()) {
    await redisSet("clearbox:emails", emails);
    return;
  }

  const sb = getSupabase();
  if (!sb) {
    getMemoryStore().emails = emails;
    return;
  }

  await sb.from("triage_emails").delete().neq("id", "__none__");
  if (emails.length > 0) {
    await sb.from("triage_emails").upsert(
      emails.map((e) => ({
        id: e.id,
        data: e,
        created_at: e.receivedAt || new Date().toISOString(),
      }))
    );
  }
}

export async function getLeads(): Promise<SalesLead[]> {
  if (getRedisConfig()) {
    return (await redisGet<SalesLead[]>("clearbox:leads")) ?? [];
  }

  const sb = getSupabase();
  if (!sb) return getMemoryStore().leads;

  const { data, error } = await sb
    .from("sales_leads")
    .select("data")
    .order("created_at", { ascending: false });

  if (error) return getMemoryStore().leads;
  if (!data || data.length === 0) return [];

  return data.map((row) => row.data as SalesLead);
}

export async function upsertLead(lead: SalesLead): Promise<void> {
  if (getRedisConfig()) {
    const leads = await getLeads();
    const idx = leads.findIndex((l) => l.id === lead.id);
    if (idx >= 0) leads[idx] = lead;
    else leads.unshift(lead);
    await redisSet("clearbox:leads", leads);
    return;
  }

  const sb = getSupabase();
  if (!sb) {
    const mem = getMemoryStore();
    const idx = mem.leads.findIndex((l) => l.id === lead.id);
    if (idx >= 0) mem.leads[idx] = lead;
    else mem.leads.unshift(lead);
    return;
  }

  await sb.from("sales_leads").upsert({
    id: lead.id,
    data: lead,
    created_at: lead.capturedAt || new Date().toISOString(),
  });
}

export async function addLeadFromEmail(
  email: TriageEmail
): Promise<SalesLead | null> {
  if (email.primaryCategory !== "sales_lead") return null;

  const leads = await getLeads();
  const existing = leads.find((l) => l.sourceEmailId === email.id);
  if (existing) return existing;

  const extracted = email.extractedLead;
  const newLead: SalesLead = {
    id: `LD-${302 + leads.length}`,
    sourceEmailId: email.id,
    company:
      extracted?.company ||
      email.fromEmail.split("@")[1]?.split(".")[0]?.toUpperCase() ||
      "Unknown Co",
    contactName: extracted?.contactName || email.fromName,
    contactEmail: extracted?.contactEmail || email.fromEmail,
    companySize: extracted?.companySize || "Unspecified",
    intent: extracted?.intent || email.subject,
    estimatedValue: extracted?.estimatedValue || "TBD",
    stage: "New",
    capturedAt: new Date().toISOString(),
  };

  await upsertLead(newLead);
  return newLead;
}

export async function getConnectionsState(): Promise<{
  connections: PlatformConnections;
  secrets: StoreSecrets;
}> {
  if (getRedisConfig()) {
    const stored = await redisGet<{
      connections: PlatformConnections;
      secrets: StoreSecrets;
    }>("clearbox:connections");
    if (stored?.connections) {
      return {
        connections: stored.connections,
        secrets: stored.secrets || { slackBotToken: "", n8nApiKey: "" },
      };
    }
    const initial = createInitialMemoryStore();
    await redisSet("clearbox:connections", {
      connections: initial.connections,
      secrets: initial.secrets,
    });
    return { connections: initial.connections, secrets: initial.secrets };
  }

  const sb = getSupabase();
  if (!sb) {
    const mem = getMemoryStore();
    return { connections: mem.connections, secrets: mem.secrets };
  }

  const { data, error } = await sb
    .from("app_connections")
    .select("data, secrets")
    .eq("id", "default")
    .maybeSingle();

  if (error || !data) {
    const initial = createInitialMemoryStore();
    await sb.from("app_connections").upsert({
      id: "default",
      data: initial.connections,
      secrets: initial.secrets,
    });
    return { connections: initial.connections, secrets: initial.secrets };
  }

  return {
    connections: data.data as PlatformConnections,
    secrets: (data.secrets as StoreSecrets) || {
      slackBotToken: "",
      n8nApiKey: "",
    },
  };
}

export async function saveConnectionsState(
  connections: PlatformConnections,
  secrets: StoreSecrets
): Promise<void> {
  if (getRedisConfig()) {
    await redisSet("clearbox:connections", { connections, secrets });
    return;
  }

  const sb = getSupabase();
  if (!sb) {
    const mem = getMemoryStore();
    mem.connections = connections;
    mem.secrets = secrets;
    return;
  }

  await sb.from("app_connections").upsert({
    id: "default",
    data: connections,
    secrets,
    updated_at: new Date().toISOString(),
  });
}

export async function resetStore(): Promise<{
  emails: TriageEmail[];
  leads: SalesLead[];
}> {
  const initial = createInitialMemoryStore();

  if (getRedisConfig()) {
    await redisSet("clearbox:emails", initial.emails);
    await redisSet("clearbox:leads", initial.leads);
    await redisSet("clearbox:connections", {
      connections: initial.connections,
      secrets: initial.secrets,
    });
    return { emails: initial.emails, leads: initial.leads };
  }

  const sb = getSupabase();

  if (!sb) {
    globalForStore.__clearboxStore = initial;
    return { emails: initial.emails, leads: initial.leads };
  }

  await sb.from("triage_emails").delete().neq("id", "__none__");
  await sb.from("sales_leads").delete().neq("id", "__none__");

  await sb.from("app_connections").upsert({
    id: "default",
    data: initial.connections,
    secrets: initial.secrets,
    updated_at: new Date().toISOString(),
  });

  return { emails: initial.emails, leads: initial.leads };
}

export function getExternalWriteForCategory(category: PrimaryCategory) {
  switch (category) {
    case "billing":
      return "send_email" as const;
    case "bug_report":
      return "slack_alert" as const;
    case "sales_lead":
      return "send_email_and_save_lead" as const;
    case "partnership":
      return "forward_founder" as const;
    case "spam_or_phishing":
    case "needs_human":
    default:
      return "none" as const;
  }
}

export async function forwardToN8nExecute(
  email: TriageEmail,
  action: "approve" | "reject"
): Promise<{ forwarded: boolean; detail: string }> {
  const { connections, secrets } = await getConnectionsState();

  if (connections.mode !== "live_n8n" || !connections.n8n.executeWebhookUrl) {
    return {
      forwarded: false,
      detail:
        "Executed in Demo Mode (connect n8n in Connections to run live writes).",
    };
  }

  try {
    const res = await fetch(connections.n8n.executeWebhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(secrets.n8nApiKey ? { "X-N8N-Secret": secrets.n8nApiKey } : {}),
      },
      body: JSON.stringify({
        action,
        emailId: email.id,
        threadId: email.threadId,
        gmailMessageId: email.gmailMessageId,
        primaryCategory: email.primaryCategory,
        externalWrite: email.externalWrite,
        toEmail: email.fromEmail,
        subject: email.subject,
        draftContent: email.draftContent,
        slackChannel: connections.slack.channel,
        slackWebhookUrl: connections.slack.webhookUrl || undefined,
        slackBotToken: secrets.slackBotToken || undefined,
        founderEmail: connections.founderEmail,
        extractedLead: email.extractedLead,
      }),
    });

    if (!res.ok) {
      return {
        forwarded: false,
        detail: `n8n webhook returned HTTP ${res.status}`,
      };
    }

    return {
      forwarded: true,
      detail: `Dispatched to n8n (${connections.n8n.executeWebhookUrl})`,
    };
  } catch (err) {
    return {
      forwarded: false,
      detail: `n8n unreachable: ${err instanceof Error ? err.message : "Network error"}`,
    };
  }
}
