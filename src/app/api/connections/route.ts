import { NextResponse } from "next/server";
import { getConnectionsState, saveConnectionsState } from "@/lib/store";

export async function GET() {
  const { connections } = await getConnectionsState();
  return NextResponse.json({ connections });
}

export async function PUT(request: Request) {
  const body = await request.json();
  const { connections, secrets } = await getConnectionsState();

  if (body.mode === "demo" || body.mode === "live_n8n") {
    connections.mode = body.mode;
  }

  if (body.founderEmail) {
    connections.founderEmail = body.founderEmail;
  }

  if (body.slack) {
    const { botToken, ...slackFields } = body.slack;
    connections.slack = {
      ...connections.slack,
      ...slackFields,
    };
    if (typeof botToken === "string" && botToken.trim().length > 0) {
      secrets.slackBotToken = botToken.trim();
      connections.slack.botTokenSet = true;
    }
  }

  if (body.n8n) {
    const { apiKey, ...n8nFields } = body.n8n;
    connections.n8n = {
      ...connections.n8n,
      ...n8nFields,
    };
    if (typeof apiKey === "string" && apiKey.trim().length > 0) {
      secrets.n8nApiKey = apiKey.trim();
      connections.n8n.apiKeySet = true;
    }
  }

  await saveConnectionsState(connections, secrets);

  let syncedToN8n = false;
  if (
    connections.mode === "live_n8n" &&
    connections.n8n.syncConnectionsWebhookUrl
  ) {
    try {
      const res = await fetch(connections.n8n.syncConnectionsWebhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(secrets.n8nApiKey ? { "X-N8N-Secret": secrets.n8nApiKey } : {}),
        },
        body: JSON.stringify({
          slack: {
            ...connections.slack,
            botToken: secrets.slackBotToken || undefined,
          },
          founderEmail: connections.founderEmail,
        }),
      });
      syncedToN8n = res.ok;
    } catch {
      syncedToN8n = false;
    }
  }

  return NextResponse.json({
    connections,
    syncedToN8n,
  });
}
