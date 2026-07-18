import type { InteractionFormState } from '../store/interactionSlice';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api/v1';

export interface CrmExtraction {
  hcp_name?: string | null;
  interaction_type?: string | null;
  date?: string | null;
  time?: string | null;
  attendees?: string | null;
  product_mentioned?: string | null;
  sentiment?: string | null;
  follow_up_date?: string | null;
  topic_discussed?: string | null;
  material_shared?: string | null;
  outcomes?: string | null;
  notes?: string | null;
}

export interface ComplianceResult {
  status: string;
  risk_level: string;
  findings: string[];
}

export interface LogInteractionResponse {
  tool: 'log_interaction';
  interaction: {
    id: number;
    hcp_name?: string | null;
    product_mentioned?: string | null;
    sentiment?: string | null;
    follow_up_date?: string | null;
    topic_discussed?: string | null;
    material_shared?: string | null;
    notes?: string | null;
    occurred_at?: string | null;
    compliance_status: string;
    is_official: boolean;
  };
  extraction: CrmExtraction;
  compliance: ComplianceResult;
  follow_up?: {
    id: number;
    due_date: string;
    description: string;
    status: string;
  } | null;
}

export interface IngestionFeed {
  id: string;
  label: string;
  source_type: 'audio' | 'phone' | string;
}

export interface ScheduleFollowUpResponse {
  tool: 'schedule_follow_up';
  follow_up: {
    id: number;
    hcp_name?: string | null;
    due_date: string;
    description: string;
    status: string;
  };
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    if (body?.detail && typeof body.detail === 'string' && body.detail.startsWith('Warning:')) {
      throw new Error(body.detail);
    }
    const detail = body?.detail ? `: ${body.detail}` : '';
    throw new Error(`Backend request failed (${response.status})${detail}`);
  }

  return response.json() as Promise<T>;
}

function normalizeDate(value?: string | null): string {
  if (!value) return '';
  const lowered = value.toLowerCase();
  const date = new Date();
  if (lowered === 'yesterday') {
    date.setDate(date.getDate() - 1);
    return date.toISOString().split('T')[0];
  }
  if (lowered === 'today') {
    return date.toISOString().split('T')[0];
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
}

function normalizeSentiment(value?: string | null): InteractionFormState['sentiment'] {
  if (!value) return '';
  
  const lowered = value.toLowerCase().trim();
  
  if (lowered === 'positive' || lowered === '+' || lowered === 'pos' || lowered.includes('good') || lowered.includes('positive')) {
    return 'Positive';
  }
  if (lowered === 'negative' || lowered === '-' || lowered === 'neg' || lowered.includes('bad') || lowered.includes('negative')) {
    return 'Negative';
  }
  if (lowered === 'neutral' || lowered === '0' || lowered === 'neu' || lowered.includes('neutral')) {
    return 'Neutral';
  }
  
  return '';
}

export function extractionToFormUpdates(extraction: CrmExtraction): Partial<InteractionFormState> {
  const normalizedDate = normalizeDate(extraction.date);
  const now = new Date();
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  
  return {
    hcpName: extraction.hcp_name ?? undefined,
    interactionType: extraction.interaction_type ?? undefined,
    date: normalizedDate,
    time: extraction.time ?? (normalizedDate ? currentTime : undefined),
    attendees: extraction.attendees ?? undefined,
    topicDiscussed: extraction.topic_discussed ?? undefined,
    materialShared: extraction.material_shared ?? undefined,
    sentiment: normalizeSentiment(extraction.sentiment),
    outcomes: extraction.outcomes ?? undefined,
    followupActions: extraction.follow_up_date ? `Follow up ${extraction.follow_up_date}` : undefined,
  };
}

export function removeEmptyUpdates(
  updates: Partial<InteractionFormState>
): Partial<InteractionFormState> {
  return Object.fromEntries(
    Object.entries(updates).filter(([, value]) => value !== undefined && value !== '')
  ) as Partial<InteractionFormState>;
}

export const crmApi = {
  logInteraction(text: string): Promise<LogInteractionResponse> {
    return request('/crm/agent/log', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  listIngestionFeeds(): Promise<{ feeds: IngestionFeed[] }> {
    return request('/crm/ingestion-feeds');
  },

  logIngestionFeed(feedId: string): Promise<LogInteractionResponse> {
    return request(`/crm/ingestion-feeds/${encodeURIComponent(feedId)}/log`, {
      method: 'POST',
    });
  },

  scheduleFollowUp(payload: {
    hcp_name?: string;
    due_date: string;
    description: string;
  }): Promise<ScheduleFollowUpResponse> {
    return request('/crm/follow-ups', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  checkCompliance(text: string): Promise<{ tool: 'compliance_check'; compliance: ComplianceResult }> {
    return request('/crm/compliance/check', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },
};
