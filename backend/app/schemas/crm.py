from pydantic import BaseModel, Field


class InteractionExtraction(BaseModel):
    hcp_name: str | None = None
    interaction_type: str | None = None
    date: str | None = None
    time: str | None = None
    attendees: str | None = None
    product_mentioned: str | None = None
    sentiment: str | None = Field(default=None, description="Positive, Neutral, or Negative")
    follow_up_date: str | None = None
    topic_discussed: str | None = None
    material_shared: str | None = None
    outcomes: str | None = None
    notes: str | None = None


class ComplianceResult(BaseModel):
    status: str
    risk_level: str
    findings: list[str] = Field(default_factory=list)


class LogInteractionRequest(BaseModel):
    text: str = Field(min_length=1)
    rep_name: str | None = None
    occurred_at: str | None = None


class EditInteractionRequest(BaseModel):
    hcp_name: str | None = None
    product_mentioned: str | None = None
    sentiment: str | None = None
    follow_up_date: str | None = None
    topic_discussed: str | None = None
    material_shared: str | None = None
    notes: str | None = None
    append_notes: str | None = None
    interaction_type: str | None = None
    date: str | None = None
    time: str | None = None
    attendees: str | None = None
    outcomes: str | None = None


class ScheduleFollowUpRequest(BaseModel):
    hcp_name: str | None = None
    interaction_id: int | None = None
    due_date: str = Field(min_length=1)
    description: str = Field(min_length=1)


class AgentInvokeRequest(BaseModel):
    action: str = Field(pattern="^(log_interaction|edit_interaction|search_hcp_profile|schedule_follow_up|compliance_check)$")
    payload: dict
