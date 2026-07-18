from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.crm import (
    AgentInvokeRequest,
    EditInteractionRequest,
    LogInteractionRequest,
    ScheduleFollowUpRequest,
)
from app.services.agent import run_log_interaction_agent
from app.services.crm_tools import (
    compliance_check,
    edit_interaction,
    schedule_follow_up,
    search_hcp_profile,
)

router = APIRouter()

INGESTION_FEEDS = [
    {
        "id": "oncology-audio",
        "label": "Ingest Oncology Audio",
        "source_type": "audio",
        "text": (
            "[Feed Ingested: Oncology In-Person Transcript]\n"
            "Rep: Hi Dr. Carter, great to see you at the oncology clinic today at 10:15 AM. "
            "I wanted to follow up on the Keytruda clinical trials. I brought the safety reports "
            "we talked about last time. Attendees were you, myself, and the clinical research manager "
            "Dr. Lisa Vance.\n"
            "Dr. Carter: Yes, the efficacy in squamous cell carcinoma looks promising. I am ready to "
            "review the safety data. Can you schedule a staff lunch-and-learn for next Tuesday?\n"
            "Rep: Absolutely, I'll set up that meeting and register the safety sheets. Dr. Carter "
            "seemed analytical but very leaning positive about the trial data."
        ),
    },
    {
        "id": "cardiology-call",
        "label": "Ingest Cardiology Call",
        "source_type": "phone",
        "text": (
            "[Feed Ingested: Cardiology Tele-Call Transcript]\n"
            "Rep: Hi Dr. Sarah Jenkins, thank you for taking my call today at 3:45 PM. I wanted to "
            "check if you received the Repatha pricing guide.\n"
            "Dr. Sarah Jenkins: I did, but my patients are having insurance approval delays. I need "
            "the clinical efficacy sheet for prior authorizations to share with our billing staff. "
            "Attendees were you and me.\n"
            "Rep: Got it, I will mail you the authorization packet. She was somewhat frustrated about "
            "insurance but neutral about the drug itself. We agreed to reconnect in 2 weeks."
        ),
    },
]


@router.get("/ingestion-feeds")
def list_ingestion_feeds():
    return {
        "feeds": [
            {key: feed[key] for key in ("id", "label", "source_type")}
            for feed in INGESTION_FEEDS
        ]
    }


@router.post("/ingestion-feeds/{feed_id}/log")
def log_ingestion_feed(feed_id: str, db: Session = Depends(get_db)):
    feed = next((item for item in INGESTION_FEEDS if item["id"] == feed_id), None)
    if not feed:
        raise HTTPException(status_code=404, detail="ingestion feed not found")
    try:
        return run_log_interaction_agent(db, LogInteractionRequest(text=feed["text"]))
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/agent/log")
def log_interaction_endpoint(request: LogInteractionRequest, db: Session = Depends(get_db)):
    try:
        return run_log_interaction_agent(db, request)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@router.post("/agent/invoke")
def invoke_agent_tool(request: AgentInvokeRequest, db: Session = Depends(get_db)):
    try:
        if request.action == "log_interaction":
            return run_log_interaction_agent(db, LogInteractionRequest.model_validate(request.payload))
        if request.action == "edit_interaction":
            return edit_interaction(
                db,
                request.payload.get("interaction_id"),
                request.payload.get("timestamp"),
                EditInteractionRequest.model_validate(request.payload),
            )
        if request.action == "search_hcp_profile":
            return search_hcp_profile(db, request.payload["hcp_name"])
        if request.action == "schedule_follow_up":
            return schedule_follow_up(db, ScheduleFollowUpRequest.model_validate(request.payload))
        if request.action == "compliance_check":
            return compliance_check(request.payload["text"])
    except (KeyError, LookupError, ValueError) as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    raise HTTPException(status_code=400, detail="Unsupported action")


@router.patch("/interactions/{interaction_id}")
def edit_interaction_endpoint(
    interaction_id: int,
    request: EditInteractionRequest,
    db: Session = Depends(get_db),
):
    try:
        return edit_interaction(db, interaction_id, None, request)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.patch("/interactions")
def edit_interaction_by_timestamp_endpoint(
    request: EditInteractionRequest,
    timestamp: str = Query(...),
    db: Session = Depends(get_db),
):
    try:
        return edit_interaction(db, None, timestamp, request)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/hcps/{hcp_name}/profile")
def search_hcp_profile_endpoint(hcp_name: str, db: Session = Depends(get_db)):
    return search_hcp_profile(db, hcp_name)


@router.post("/follow-ups")
def schedule_follow_up_endpoint(request: ScheduleFollowUpRequest, db: Session = Depends(get_db)):
    return schedule_follow_up(db, request)


@router.post("/compliance/check")
def compliance_check_endpoint(request: LogInteractionRequest):
    return compliance_check(request.text)
