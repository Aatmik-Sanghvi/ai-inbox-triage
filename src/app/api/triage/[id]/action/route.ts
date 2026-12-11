import { NextResponse } from "next/server";
import {
  addLeadFromEmail,
  forwardToN8nExecute,
  getEmailById,
  getExternalWriteForCategory,
  upsertEmail,
} from "@/lib/store";
import { PrimaryCategory } from "@/lib/types";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const body = await request.json();

  const email = await getEmailById(id);
  if (!email) {
    return NextResponse.json({ error: "Email not found" }, { status: 404 });
  }

  const { action, draftContent, primaryCategory, secondaryTags } = body as {
    action: "approve" | "reject" | "save_draft" | "reclassify";
    draftContent?: string;
    primaryCategory?: PrimaryCategory;
    secondaryTags?: string[];
  };

  if (typeof draftContent === "string") {
    email.draftContent = draftContent;
  }

  if (primaryCategory) {
    email.primaryCategory = primaryCategory;
    email.externalWrite = getExternalWriteForCategory(primaryCategory);
  }

  if (Array.isArray(secondaryTags)) {
    email.secondaryTags = secondaryTags;
  }

  if (action === "save_draft" || action === "reclassify") {
    await upsertEmail(email);
    return NextResponse.json({ email, message: "Updated draft & tags" });
  }

  if (action === "reject") {
    email.status = "rejected";
    email.reviewedBy = "Ops Lead";
    email.reviewedAt = new Date().toISOString();
    await upsertEmail(email);
    const n8nResult = await forwardToN8nExecute(email, "reject");
    return NextResponse.json({
      email,
      n8nResult,
      message: "Rejected and held from external write.",
    });
  }

  if (action === "approve") {
    email.status =
      email.primaryCategory === "spam_or_phishing"
        ? "logged_dropped"
        : "approved";
    email.reviewedBy = "Ops Lead";
    email.reviewedAt = new Date().toISOString();
    await upsertEmail(email);

    let createdLead = null;
    if (email.primaryCategory === "sales_lead") {
      createdLead = await addLeadFromEmail(email);
    }

    const n8nResult = await forwardToN8nExecute(email, "approve");
    return NextResponse.json({
      email,
      createdLead,
      n8nResult,
      message: createdLead
        ? "Approved! Reply queued & lead saved to Sales Leads."
        : "Approved & queued for execution.",
    });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
