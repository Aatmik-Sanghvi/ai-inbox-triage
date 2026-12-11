import { NextResponse } from "next/server";
import {
  addLeadFromEmail,
  forwardToN8nExecute,
  getEmails,
  getLeads,
  upsertEmail,
} from "@/lib/store";

export async function POST(request: Request) {
  const { ids } = (await request.json()) as { ids: string[] };
  if (!Array.isArray(ids) || ids.length === 0) {
    return NextResponse.json(
      { error: "No email IDs provided" },
      { status: 400 }
    );
  }

  const emails = await getEmails();
  const approvedIds: string[] = [];
  const skippedIds: string[] = [];
  let leadsCreated = 0;

  for (const id of ids) {
    const email = emails.find((e) => e.id === id);
    if (!email) continue;

    // Safety guardrail: never bulk-approve needs_human or spam_or_phishing
    if (
      email.primaryCategory === "needs_human" ||
      email.primaryCategory === "spam_or_phishing" ||
      email.confidence < 75
    ) {
      skippedIds.push(id);
      continue;
    }

    email.status = "approved";
    email.reviewedBy = "Ops Lead (Bulk)";
    email.reviewedAt = new Date().toISOString();
    await upsertEmail(email);
    approvedIds.push(id);

    if (email.primaryCategory === "sales_lead") {
      const lead = await addLeadFromEmail(email);
      if (lead) leadsCreated++;
    }

    await forwardToN8nExecute(email, "approve");
  }

  return NextResponse.json({
    approvedIds,
    skippedIds,
    leadsCreated,
    emails: await getEmails(),
    leads: await getLeads(),
  });
}
