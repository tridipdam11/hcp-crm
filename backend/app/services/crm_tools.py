import json

from sqlalchemy import desc, or_, select
from sqlalchemy.orm import Session

from app.models.crm import ComplianceReview, FollowUpTask, HCPProfile, Interaction
from app.schemas.crm import EditInteractionRequest, LogInteractionRequest, ScheduleFollowUpRequest
from app.services.compliance import run_compliance_check
from app.services.extraction import extract_interaction


def log_interaction(db: Session, request: LogInteractionRequest) -> dict:
    print(f"\n[LOG] Logging interaction: {request.text[:80]}...")
    compliance = run_compliance_check(request.text)
    if compliance.status == "flagged":
        warning_msg = "Warning: Compliance violation detected."
        if compliance.findings:
            has_off_label = any("off-label" in f.lower() or "unapproved" in f.lower() for f in compliance.findings)
            if has_off_label:
                warning_msg = "Warning: Off-label promotion detected."
            else:
                warning_msg = f"Warning: {compliance.findings[0]}"
        raise ValueError(warning_msg)

    extraction = extract_interaction(request.text)
    hcp = _get_or_create_hcp(db, extraction.hcp_name)

    interaction = Interaction(
        raw_text=request.text,
        hcp_id=hcp.id if hcp else None,
        hcp_name=extraction.hcp_name,
        product_mentioned=extraction.product_mentioned,
        sentiment=extraction.sentiment,
        follow_up_date=extraction.follow_up_date,
        topic_discussed=extraction.topic_discussed,
        material_shared=extraction.material_shared,
        notes=extraction.notes,
        rep_name=request.rep_name,
        occurred_at=request.occurred_at,
        compliance_status=compliance.status,
        is_official=compliance.status == "approved",
        interaction_type=extraction.interaction_type,
        date=extraction.date,
        time=extraction.time,
        attendees=extraction.attendees,
        outcomes=extraction.outcomes,
    )
    db.add(interaction)
    db.flush()

    db.add(
        ComplianceReview(
            interaction_id=interaction.id,
            status=compliance.status,
            risk_level=compliance.risk_level,
            findings=json.dumps(compliance.findings),
        )
    )

    follow_up = None
    if extraction.follow_up_date:
        follow_up = FollowUpTask(
            interaction_id=interaction.id,
            hcp_name=extraction.hcp_name,
            due_date=extraction.follow_up_date,
            description=f"Follow up with {extraction.hcp_name or 'HCP'} about {extraction.product_mentioned or 'recent discussion'}",
        )
        db.add(follow_up)

    db.commit()
    db.refresh(interaction)
    if follow_up:
        db.refresh(follow_up)

    print(f"[OK] Interaction #{interaction.id} saved to database - Compliance: {compliance.status}")
    return {
        "tool": "log_interaction",
        "interaction": _interaction_to_dict(interaction),
        "extraction": extraction.model_dump(),
        "compliance": compliance.model_dump(),
        "follow_up": _follow_up_to_dict(follow_up) if follow_up else None,
    }


def edit_interaction(db: Session, interaction_id: int | None, timestamp: str | None, request: EditInteractionRequest) -> dict:
    interaction = _find_interaction(db, interaction_id, timestamp)
    updates = request.model_dump(exclude_unset=True, exclude={"append_notes"})
    for key, value in updates.items():
        setattr(interaction, key, value)
    if request.append_notes:
        interaction.notes = f"{interaction.notes or ''}\n{request.append_notes}".strip()

    if request.hcp_name:
        hcp = _get_or_create_hcp(db, request.hcp_name)
        interaction.hcp_id = hcp.id if hcp else None

    db.commit()
    db.refresh(interaction)
    return {"tool": "edit_interaction", "interaction": _interaction_to_dict(interaction)}


def search_hcp_profile(db: Session, hcp_name: str) -> dict:
    profile = db.scalar(select(HCPProfile).where(HCPProfile.name.ilike(hcp_name)))
    interactions = db.scalars(
        select(Interaction)
        .where(or_(Interaction.hcp_name.ilike(hcp_name), Interaction.hcp_id == (profile.id if profile else -1)))
        .order_by(desc(Interaction.created_at))
        .limit(20)
    ).all()
    return {
        "tool": "search_hcp_profile",
        "profile": {
            "name": profile.name if profile else hcp_name,
            "preferences": profile.preferences if profile else None,
            "compliance_status": profile.compliance_status if profile else "unknown",
        },
        "interactions": [_interaction_to_dict(item) for item in interactions],
    }


def schedule_follow_up(db: Session, request: ScheduleFollowUpRequest) -> dict:
    task = FollowUpTask(
        interaction_id=request.interaction_id,
        hcp_name=request.hcp_name,
        due_date=request.due_date,
        description=request.description,
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return {"tool": "schedule_follow_up", "follow_up": _follow_up_to_dict(task)}


def compliance_check(text: str) -> dict:
    result = run_compliance_check(text)
    return {"tool": "compliance_check", "compliance": result.model_dump()}


def _get_or_create_hcp(db: Session, hcp_name: str | None) -> HCPProfile | None:
    if not hcp_name:
        return None
    profile = db.scalar(select(HCPProfile).where(HCPProfile.name == hcp_name))
    if profile:
        return profile
    profile = HCPProfile(name=hcp_name)
    db.add(profile)
    db.flush()
    return profile


def _find_interaction(db: Session, interaction_id: int | None, timestamp: str | None) -> Interaction:
    query = select(Interaction)
    if interaction_id is not None:
        query = query.where(Interaction.id == interaction_id)
    elif timestamp:
        query = query.where(Interaction.occurred_at == timestamp)
    else:
        raise ValueError("interaction_id or timestamp is required")

    interaction = db.scalar(query)
    if not interaction:
        raise LookupError("interaction not found")
    return interaction


def _interaction_to_dict(interaction: Interaction) -> dict:
    return {
        "id": interaction.id,
        "hcp_name": interaction.hcp_name,
        "product_mentioned": interaction.product_mentioned,
        "sentiment": interaction.sentiment,
        "follow_up_date": interaction.follow_up_date,
        "topic_discussed": interaction.topic_discussed,
        "material_shared": interaction.material_shared,
        "notes": interaction.notes,
        "rep_name": interaction.rep_name,
        "occurred_at": interaction.occurred_at,
        "compliance_status": interaction.compliance_status,
        "is_official": interaction.is_official,
        "created_at": interaction.created_at.isoformat() if interaction.created_at else None,
        "interaction_type": interaction.interaction_type,
        "date": interaction.date,
        "time": interaction.time,
        "attendees": interaction.attendees,
        "outcomes": interaction.outcomes,
    }


def _follow_up_to_dict(task: FollowUpTask | None) -> dict | None:
    if task is None:
        return None
    return {
        "id": task.id,
        "interaction_id": task.interaction_id,
        "hcp_name": task.hcp_name,
        "due_date": task.due_date,
        "description": task.description,
        "status": task.status,
    }
