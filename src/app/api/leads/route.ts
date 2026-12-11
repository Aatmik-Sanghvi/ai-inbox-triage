import { NextResponse } from "next/server";
import { getLeads, upsertLead } from "@/lib/store";
import { SalesLead } from "@/lib/types";

export async function GET() {
  const leads = await getLeads();
  return NextResponse.json({ leads });
}

export async function PATCH(request: Request) {
  const { id, stage } = (await request.json()) as {
    id: string;
    stage: SalesLead["stage"];
  };
  const leads = await getLeads();
  const lead = leads.find((l) => l.id === id);
  if (!lead) {
    return NextResponse.json({ error: "Lead not found" }, { status: 404 });
  }
  lead.stage = stage;
  await upsertLead(lead);
  return NextResponse.json({ lead });
}
