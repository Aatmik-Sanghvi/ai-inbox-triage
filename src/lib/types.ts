export type PrimaryCategory =
  | "billing"
  | "bug_report"
  | "sales_lead"
  | "partnership"
  | "spam_or_phishing"
  | "needs_human";

export type TriageStatus =
  | "pending_review"
  | "approved"
  | "rejected"
  | "logged_dropped";

export type ExternalWriteType =
  | "send_email"
  | "slack_alert"
  | "send_email_and_save_lead"
  | "forward_founder"
  | "none";

export interface BugSummary {
  title: string;
  severity: "Critical" | "High" | "Medium" | "Low";
  account: string;
  stepsToReproduce: string[];
  expectedBehavior: string;
  actualBehavior: string;
}

export interface ExtractedLead {
  company: string;
  contactName: string;
  contactEmail: string;
  companySize: string;
  intent: string;
  estimatedValue: string;
}

export interface TriageEmail {
  id: string;
  threadId?: string;
  gmailMessageId?: string;
  fromName: string;
  fromEmail: string;
  toInbox: "support@clearbox.io" | "hello@clearbox.io";
  subject: string;
  body: string;
  receivedAt: string;
  language: "English" | "Hinglish" | "Hindi";
  primaryCategory: PrimaryCategory;
  secondaryTags: string[];
  confidence: number; // 0 - 100
  status: TriageStatus;
  externalWrite: ExternalWriteType;
  escalationReason?: string;
  promptInjectionDetected?: boolean;
  promptInjectionSnippet?: string;
  policyClause?: string;
  proposedActionSummary: string;
  draftContent: string;
  bugSummary?: BugSummary;
  extractedLead?: ExtractedLead;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface SalesLead {
  id: string;
  sourceEmailId: string;
  company: string;
  contactName: string;
  contactEmail: string;
  companySize: string;
  intent: string;
  estimatedValue: string;
  stage: "New" | "Contacted" | "Qualified" | "Closed Won";
  capturedAt: string;
}

export interface PlatformConnections {
  mode: "demo" | "live_n8n";
  slack: {
    connected: boolean;
    workspaceName: string;
    channel: string;
    webhookUrl: string;
    botTokenSet: boolean;
    lastTestedAt?: string;
  };
  n8n: {
    connected: boolean;
    baseUrl: string;
    ingestWebhookUrl: string;
    executeWebhookUrl: string;
    syncConnectionsWebhookUrl: string;
    apiKeySet: boolean;
    lastTestedAt?: string;
  };
  founderEmail: string;
}

export interface EvalMetricRow {
  id: string;
  emailSubject: string;
  expectedCategory: PrimaryCategory;
  predictedCategory: PrimaryCategory;
  confidence: number;
  correct: boolean;
  falseEscalation: boolean;
  note: string;
}
