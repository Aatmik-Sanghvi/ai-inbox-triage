import { NextResponse } from "next/server";
import {
  getConnectionsState,
  getEmails,
  getExternalWriteForCategory,
  replaceAllEmails,
  resetStore,
  upsertEmail,
} from "@/lib/store";
import { TriageEmail } from "@/lib/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const syncN8n = searchParams.get("sync") === "true";
  const { connections, secrets } = await getConnectionsState();

  if (
    syncN8n &&
    connections.mode === "live_n8n" &&
    connections.n8n.ingestWebhookUrl
  ) {
    try {
      const res = await fetch(connections.n8n.ingestWebhookUrl, {
        method: "GET",
        headers: {
          ...(secrets.n8nApiKey ? { "X-N8N-Secret": secrets.n8nApiKey } : {}),
        },
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data?.emails)) {
          await replaceAllEmails(data.emails);
        }
      }
    } catch {
      // Keep existing store if n8n sync fails
    }
  }

  const emails = await getEmails();
  return NextResponse.json({
    emails,
    mode: connections.mode,
  });
}

function tryParseJsonString(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  const unwrapped = trimmed
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  if (!unwrapped.startsWith("{")) return null;
  try {
    const parsed = JSON.parse(unwrapped);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function parseFromHeader(fromHeader: string | undefined): {
  name?: string;
  email?: string;
} {
  if (!fromHeader) return {};
  const match = fromHeader.match(/^\s*"?([^"<]+?)"?\s*<([^>]+)>\s*$/);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { email: fromHeader.trim() };
}

function getDefaultProposedActionSummary(
  category: TriageEmail["primaryCategory"]
): string {
  switch (category) {
    case "billing":
      return "Send billing reply via Gmail";
    case "sales_lead":
      return "Send sales reply via Gmail & save lead";
    case "bug_report":
      return "Send bug alert to Slack";
    case "partnership":
      return "Forward partnership email to founder";
    case "spam_or_phishing":
      return "Log & drop (no external write)";
    case "needs_human":
    default:
      return "Escalate for human review";
  }
}

function extractDraftFromPlainSummary(text: string): string | null {
  if (!text) return null;
  const headerMatch = text.match(
    /(?:^|\n)\s*(?:Draft Email Response|Draft Reply|Draft Response|Email Draft|Draft Email|Slack Alert|Slack Message|Bug Alert|Founder Summary|Forward Message)\s*:\s*\n?/i
  );
  if (!headerMatch || headerMatch.index === undefined) return null;

  const afterHeader = text.slice(headerMatch.index + headerMatch[0].length);
  const nextSectionMatch = afterHeader.match(
    /\n\s*(?:Suggested Action|CRM Lead Record|Bug Report|Spam Indicators|Reviewer Note|Escalation Reason|Approval Required)\s*:/i
  );
  const extracted = (
    nextSectionMatch && nextSectionMatch.index !== undefined
      ? afterHeader.slice(0, nextSectionMatch.index)
      : afterHeader
  ).trim();

  return extracted.length > 0 ? extracted : null;
}

function cleanFieldValue(val: string | undefined): string {
  if (!val) return "";
  const trimmed = val.trim();
  if (/^(null|none|n\/a|unspecified)$/i.test(trimmed)) return "";
  return trimmed;
}

function extractLeadFromPlainSummary(
  text: string,
  fromName: string,
  fromEmail: string
) {
  if (!/CRM Lead Record\s*:/i.test(text)) return undefined;
  const getField = (label: string) => {
    const match = text.match(new RegExp(`-\\s*${label}\\s*:\\s*(.+)`, "i"));
    return cleanFieldValue(match?.[1]);
  };

  const productInterest = getField("Product Interest");
  const purchaseIntent = getField("Purchase Intent");
  const intent = [
    productInterest,
    purchaseIntent ? `Intent: ${purchaseIntent}` : "",
  ]
    .filter(Boolean)
    .join(" — ");

  return {
    company: getField("Company") || "Unknown",
    contactName: getField("Contact Name") || fromName || "Unknown",
    contactEmail: getField("Email") || fromEmail || "",
    companySize: getField("Company Size") || "Unspecified",
    intent,
    estimatedValue: getField("Opportunity Value") || "TBD",
  };
}

export async function POST(request: Request) {
  const body = await request.json();

  if (body?.action === "reset_demo") {
    const fresh = await resetStore();
    return NextResponse.json({ emails: fresh.emails, leads: fresh.leads });
  }

  const existing = await getEmails();
  const rawOutput = (body.output ?? body) as Record<string, unknown>;
  const parsedSummary =
    tryParseJsonString(rawOutput.summary) ||
    tryParseJsonString(body.draftContent) ||
    tryParseJsonString(body.output);

  const merged = {
    ...(parsedSummary ?? {}),
    ...rawOutput,
  } as Record<string, unknown>;

  const category = (merged.primaryCategory ||
    merged.primary_category ||
    merged.category ||
    "needs_human") as TriageEmail["primaryCategory"];
  const rawConf =
    typeof merged.confidence === "number" ? merged.confidence : 0.85;
  const normalizedConfidence =
    rawConf <= 1 ? Math.round(rawConf * 100) : Math.round(rawConf);

  const plainSummary =
    typeof rawOutput.summary === "string" && !tryParseJsonString(rawOutput.summary)
      ? rawOutput.summary
      : typeof merged.reviewer_note === "string"
      ? merged.reviewer_note
      : typeof merged.reasoning === "string"
      ? merged.reasoning
      : "";

  const extractedPlainDraft = extractDraftFromPlainSummary(plainSummary);

  const explicitReplyBody =
    (typeof body.reply_body === "string" && body.reply_body.trim()) ||
    (typeof merged.reply_body === "string" && merged.reply_body.trim()) ||
    undefined;

  const rawDraftContent =
    typeof body.draftContent === "string" && !tryParseJsonString(body.draftContent)
      ? body.draftContent
      : undefined;

  const isSummaryFallbackDraft =
    Boolean(rawDraftContent) &&
    typeof rawOutput.summary === "string" &&
    rawDraftContent!.startsWith(rawOutput.summary) &&
    rawDraftContent!.includes("Suggested Action:");

  const explicitDraft = isSummaryFallbackDraft ? undefined : rawDraftContent;

  const resolvedDraft =
    explicitReplyBody ||
    explicitDraft ||
    (typeof merged.draft_email === "string" && merged.draft_email) ||
    (typeof merged.draftContent === "string" && merged.draftContent) ||
    (typeof merged.founder_summary === "string" && merged.founder_summary) ||
    extractedPlainDraft ||
    plainSummary;

  const crmLead =
    merged.crm_lead && typeof merged.crm_lead === "object"
      ? (merged.crm_lead as Record<string, unknown>)
      : null;
  const extractedInfo =
    merged.extracted_information && typeof merged.extracted_information === "object"
      ? (merged.extracted_information as Record<string, unknown>)
      : null;

  const resolvedLead =
    body.extractedLead ||
    (crmLead
      ? {
          company: String(
            crmLead.company || extractedInfo?.company || "Unknown"
          ),
          contactName: String(
            crmLead.contact_name ||
              body.fromName ||
              merged.sender ||
              "Unknown"
          ),
          contactEmail: String(
            crmLead.email_address ||
              body.fromEmail ||
              merged.sender_email ||
              ""
          ),
          companySize: String(
            crmLead.company_size ||
              extractedInfo?.company_size ||
              "Unspecified"
          ),
          intent:
            [
              crmLead.product_interest,
              crmLead.purchase_intent
                ? `Intent: ${crmLead.purchase_intent}`
                : "",
            ]
              .filter(Boolean)
              .join(" — ") ||
            String(extractedInfo?.issue_description || ""),
          estimatedValue: String(
            crmLead.estimated_opportunity_value || "TBD"
          ),
        }
      : extractLeadFromPlainSummary(
          plainSummary,
          String(body.fromName || merged.sender || ""),
          String(body.fromEmail || merged.sender_email || "")
        ));

  const parsedFrom = parseFromHeader(
    typeof body.fromEmail === "string" ? body.fromEmail : undefined
  );

  const newEmail: TriageEmail = {
    id: body.id || `EM-${1049 + existing.length}`,
    threadId: body.threadId || body.thread_id || (merged.email_id as string | undefined),
    gmailMessageId:
      body.gmailMessageId || body.messageId || body.message_id || undefined,
    fromName:
      body.fromName ||
      parsedFrom.name ||
      (merged.sender as string | undefined) ||
      "Incoming Sender",
    fromEmail:
      parsedFrom.email ||
      body.fromEmail ||
      (merged.sender_email as string | undefined) ||
      "user@example.com",
    toInbox: body.toInbox || "support@clearbox.io",
    subject: decodeHtmlEntities(
      body.subject || (merged.subject as string | undefined) || "New incoming message"
    ),
    body: decodeHtmlEntities(
      body.body ||
        (extractedInfo?.issue_description as string | undefined) ||
        plainSummary ||
        ""
    ),
    receivedAt: body.receivedAt || new Date().toISOString(),
    language: body.language || "English",
    primaryCategory: category,
    secondaryTags: Array.isArray(merged.secondaryTags)
      ? (merged.secondaryTags as string[])
      : Array.isArray(merged.secondary_tags)
      ? (merged.secondary_tags as string[])
      : [],
    confidence: normalizedConfidence,
    status:
      category === "spam_or_phishing" ? "logged_dropped" : "pending_review",
    externalWrite: getExternalWriteForCategory(category),
    escalationReason:
      body.escalationReason ||
      (merged.escalation_reason as string | undefined) ||
      (merged.needs_human ? (merged.suggested_action as string | undefined) : undefined),
    promptInjectionDetected: Boolean(body.promptInjectionDetected),
    promptInjectionSnippet: body.promptInjectionSnippet,
    policyClause: body.policyClause,
    proposedActionSummary:
      body.proposedActionSummary || getDefaultProposedActionSummary(category),
    draftContent: resolvedDraft,
    bugSummary: body.bugSummary,
    extractedLead: resolvedLead,
  };

  await upsertEmail(newEmail);
  return NextResponse.json({ email: newEmail }, { status: 201 });
}
