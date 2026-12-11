import { NextResponse } from "next/server";
import { getConnectionsState, saveConnectionsState } from "@/lib/store";

export async function POST(request: Request) {
  const { target } = (await request.json()) as {
    target: "slack" | "n8n";
  };
  const { connections, secrets } = await getConnectionsState();
  const now = new Date().toISOString();

  if (target === "slack") {
    const webhook = connections.slack.webhookUrl;
    if (
      webhook &&
      webhook.startsWith("https://hooks.slack.com/") &&
      !webhook.includes("T0000/B0000")
    ) {
      try {
        const res = await fetch(webhook, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            text: `✅ ClearBox Triage connected to ${connections.slack.channel}`,
          }),
        });
        connections.slack.connected = res.ok;
        connections.slack.lastTestedAt = now;
        await saveConnectionsState(connections, secrets);
        return NextResponse.json({
          ok: res.ok,
          message: res.ok
            ? `Test ping delivered to ${connections.slack.channel}`
            : `Slack webhook returned HTTP ${res.status}`,
          connections,
        });
      } catch (err) {
        return NextResponse.json({
          ok: false,
          message: `Slack ping failed: ${err instanceof Error ? err.message : "Network error"}`,
          connections,
        });
      }
    }

    connections.slack.connected = true;
    connections.slack.lastTestedAt = now;
    await saveConnectionsState(connections, secrets);
    return NextResponse.json({
      ok: true,
      message: `Simulated Slack ping to ${connections.slack.channel} (Demo Mode).`,
      connections,
    });
  }

  if (target === "n8n") {
    const ingestUrl = connections.n8n.ingestWebhookUrl?.trim();
    const executeUrl = connections.n8n.executeWebhookUrl?.trim();
    const useExecute = !ingestUrl && Boolean(executeUrl);
    const url = ingestUrl || executeUrl;

    if (!url || url.includes("your-domain.com")) {
      connections.n8n.connected = false;
      await saveConnectionsState(connections, secrets);
      return NextResponse.json({
        ok: false,
        message:
          "Enter your live n8n Execute or Ingest webhook URL to test.",
        connections,
      });
    }

    try {
      const res = await fetch(url, {
        method: useExecute ? "POST" : "GET",
        headers: {
          ...(useExecute ? { "Content-Type": "application/json" } : {}),
          ...(secrets.n8nApiKey ? { "X-N8N-Secret": secrets.n8nApiKey } : {}),
        },
        ...(useExecute
          ? { body: JSON.stringify({ action: "ping", test: true }) }
          : {}),
      });
      connections.n8n.connected = res.ok;
      connections.n8n.lastTestedAt = now;
      await saveConnectionsState(connections, secrets);
      return NextResponse.json({
        ok: res.ok,
        message: res.ok
          ? `Connected to n8n Automation Engine (${useExecute ? "Execute" : "Ingest"} webhook)!`
          : `n8n responded with HTTP ${res.status}`,
        connections,
      });
    } catch (err) {
      connections.n8n.connected = false;
      await saveConnectionsState(connections, secrets);
      return NextResponse.json({
        ok: false,
        message: `Could not reach n8n: ${err instanceof Error ? err.message : "Network error"}`,
        connections,
      });
    }
  }

  return NextResponse.json(
    { ok: false, message: "Unknown target" },
    { status: 400 }
  );
}
