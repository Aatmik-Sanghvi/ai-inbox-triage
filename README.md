# ClearBox — Inbox Triage & Human Approval Console

A clean, light-themed Next.js (TypeScript + Tailwind CSS) frontend & API bridge for the **Inbox Triage Automation** workflow.

## Features
- **Inbox Triage & Human Approval Gate**: Lists incoming emails (`support@` / `hello@`), displays primary category (`billing`, `bug_report`, `sales_lead`, `partnership`, `spam_or_phishing`, `needs_human`), secondary tags, confidence score, and prompt-injection shields. Supports editing drafts, overriding routes, rejecting/holding, and safe bulk approval.
- **Minimal Visual Analytics**: KPI summary cards + two visual charts (Emails by Primary Category & Human Gate Readiness).
- **Sales Leads Module**: Approving any `sales_lead` email automatically saves the extracted lead into the built-in **Sales Leads** tab with stage management and CSV export.
- **Built-in Platform Connections**: Configure **Slack (`#engineering`)** and **n8n Automation Engine** webhooks directly inside the dashboard without opening n8n.
- **Accuracy & Safety**: Labelled test-set metrics, escalation thresholds, and least-privilege guarantees.

## Quick Start
```bash
npm install
npm run dev
```
Open `http://localhost:3000`. It runs immediately in **Demo Mode** with realistic ClearBox sample emails.

## Connecting to Your n8n Workflow
1. Open the **Connections** tab in the dashboard.
2. Switch from **Demo Mode** to **Live n8n Mode**.
3. Enter your n8n webhook URLs:
   - **Ingest Webhook (`GET`)**: Returns `{ "emails": [...] }` matching the `TriageEmail` schema.
   - **Execute Webhook (`POST`)**: Receives `{ action, emailId, primaryCategory, externalWrite, toEmail, subject, draftContent, slackChannel, founderEmail, extractedLead }` with header `X-N8N-Secret` when a human clicks **Approve & Execute** or **Reject**.
4. You can also push new triaged emails directly from n8n into the dashboard via `POST /api/triage`.
