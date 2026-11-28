export interface LinkAuditFixtureItem {
  record_id: string;
  kind?: string;
  url: string;
  http_status?: number | null;
  error?: string | null;
}

export interface LinkAuditResultEntry {
  record_id: string;
  kind: string;
  url: string;
  http_status: number | null;
  classification: string;
  note: string | null;
}

export interface LinkAuditReviewItem {
  record_id: string;
  kind: string;
  url: string;
  recommended_action: string;
  classification: string;
  http_status: number | null;
}

export interface LinkAuditSummary {
  generated_at: string;
  policy: string;
  mode: string;
  counts: {
    total_checked: number;
    ok: number;
    redirected: number;
    broken_404_410: number;
    rate_limited_or_blocked: number;
    timeout_or_network_error: number;
  };
  review_queue: LinkAuditReviewItem[];
  results: LinkAuditResultEntry[];
}

export function classifyHttpStatus(status: number): string;
export function buildLinkHealthSummary(
  entries: LinkAuditResultEntry[],
  meta?: { mode?: string }
): LinkAuditSummary;
export function runLinkAudit(options?: {
  root?: string;
  delayMs?: number;
  timeoutMs?: number;
  limit?: number;
  fixturesPath?: string;
  writeReport?: boolean;
}): Promise<LinkAuditSummary>;
