import json
import re
import urllib.error
import urllib.request

from app.core.config import settings
from app.schemas.crm import InteractionExtraction


from datetime import datetime

def _get_extraction_prompt() -> str:
    current_date = datetime.now().strftime("%Y-%m-%d")
    return f"""Extract CRM fields from this pharma field-rep interaction.
Return strict JSON with keys:
hcp_name, interaction_type, date, time, attendees, product_mentioned, sentiment,
follow_up_date, topic_discussed, material_shared, outcomes, notes.

Use null when unknown. Sentiment must be one of: Positive, Neutral, Negative.
Important: The "date" and "follow_up_date" fields must be formatted as YYYY-MM-DD. Calculate these relative to the current date of {current_date} (for example, if the text says 'today', 'date' should be '{current_date}').
The "time" field must be formatted in 24-hour HH:MM format (e.g. 14:30).
The "interaction_type" field must be exactly one of: "In-Person", "Video Call", "Phone Call", "Email".
Interaction:
"""


def extract_interaction(text: str) -> InteractionExtraction:
    if settings.groq_api_key:
        try:
            print(f"[OK] Using Groq AI ({settings.groq_model}) for extraction...")
            return _extract_with_groq(text)
        except Exception as e:
            print(f"[ERROR] Groq extraction error: {e}")
    print("[WARNING] Using heuristics-based extraction (no Groq API key)")
    return _extract_with_heuristics(text)


def _extract_with_groq(text: str) -> InteractionExtraction:
    prompt = _get_extraction_prompt()
    body = {
        "model": settings.groq_model,
        "messages": [
            {"role": "system", "content": "You are a strict JSON extraction engine for HCP CRM logs. You must output JSON conforming to the requested keys and values."},
            {"role": "user", "content": f"{prompt}{text}"},
        ],
        "temperature": 0,
        "response_format": {"type": "json_object"},
    }
    request = urllib.request.Request(
        "https://api.groq.com/openai/v1/chat/completions",
        data=json.dumps(body).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {settings.groq_api_key}",
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=20) as response:
            payload = json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        print(f"[ERROR] Groq HTTP {e.code}: {error_body}")
        raise
    content = payload["choices"][0]["message"]["content"]
    result = InteractionExtraction.model_validate_json(content)
    print(f"[OK] Groq API response received - Extracted: {result.hcp_name}, Sentiment: {result.sentiment}, Date: {result.date}")
    return result


def _extract_with_heuristics(text: str) -> InteractionExtraction:
    lowered = text.lower()
    hcp_name = _extract_hcp_name(text)
    interaction_type = _extract_interaction_type(lowered)
    date = _extract_date(text, lowered)
    time = _extract_time(text)
    attendees = _extract_attendees(text)

    product = _first_match(
        text,
        r"\b(Drug\s+[A-Za-z0-9-]+|Product\s+[A-Za-z0-9-]+|Keytruda|Repatha|Jardiance|Ozempic|Humira|Eliquis|Trulicity)\b",
    )

    sentiment = "Neutral"
    if any(word in lowered for word in ("interested", "positive", "enthusiastic", "promising", "happy", "great", "excellent", "good", "pleased", "satisfied", "welcome", "supportive", "favorable", "keen", "eager", "receptive")):
        sentiment = "Positive"
    if any(word in lowered for word in ("concerned", "skeptical", "frustrated", "negative", "rejected", "unhappy", "bad", "poor", "unsatisfied", "disappointed", "resistant", "opposed", "unwilling", "worried", "hesitant")):
        sentiment = "Negative"

    follow_up = _first_match(text, r"\bfollow(?: |-)?up\s+((?:next\s+)?[^.;,]+)")
    if not follow_up:
        follow_up = _first_match(text, r"\b(next\s+(?:monday|tuesday|wednesday|thursday|friday|week)|tomorrow|in\s+\d+\s+weeks?)\b")

    topic = _clean_object(_first_match(text, r"\b(?:discussed|showed|reviewed|presented|talked about)\s+([^.;]+)"))
    material = _clean_object(_first_match(text, r"\b(?:shared|showed|provided|brought|sent)\s+([^.;]+)"))
    outcomes = _clean_object(_first_match(text, r"\b(?:agreed|requested|asked|ready|needs?)\s+([^.;]+)"))

    return InteractionExtraction(
        hcp_name=hcp_name,
        interaction_type=interaction_type,
        date=date,
        time=time,
        attendees=attendees,
        product_mentioned=product,
        sentiment=sentiment,
        follow_up_date=follow_up,
        topic_discussed=topic,
        material_shared=material,
        outcomes=outcomes,
        notes=text[:500],
    )


def _first_match(text: str, pattern: str) -> str | None:
    match = re.search(pattern, text, flags=re.IGNORECASE)
    if not match:
        return None
    return match.group(1).strip()


def _extract_hcp_name(text: str) -> str | None:
    match = re.search(r"\bDr\.?\s+([A-Z][a-zA-Z]+)(?:\s+([A-Z][a-zA-Z]+))?", text)
    if not match:
        return None

    parts = [match.group(1)]
    second = match.group(2)
    stop_words = {"today", "tomorrow", "yesterday", "asked", "seemed", "at", "on", "in"}
    if second and second.lower() not in stop_words:
        parts.append(second)
    return f"Dr. {' '.join(parts)}"


def _extract_interaction_type(lowered: str) -> str | None:
    if any(term in lowered for term in ("in-person", "in person", "clinic", "office", "visit")):
        return "In-Person"
    if any(term in lowered for term in ("video", "zoom", "teams", "telehealth")):
        return "Video Call"
    if any(term in lowered for term in ("phone", "call", "called", "tele-call")):
        return "Phone Call"
    if any(term in lowered for term in ("email", "emailed")):
        return "Email"
    return None


def _extract_date(text: str, lowered: str) -> str | None:
    iso_date = _first_match(text, r"\b(\d{4}-\d{2}-\d{2})\b")
    if iso_date:
        return iso_date
    month_day = _first_match(
        text,
        r"\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{1,2})\b",
    )
    if month_day:
        return month_day
    if "today" in lowered:
        return "today"
    if "yesterday" in lowered:
        return "yesterday"
    return None


def _extract_time(text: str) -> str | None:
    match = re.search(r"\b(\d{1,2})(?::(\d{2}))?\s*(AM|PM|am|pm)\b", text)
    if not match:
        return _first_match(text, r"\b(\d{1,2}:\d{2})\b")
    hours = int(match.group(1))
    minutes = match.group(2) or "00"
    ampm = match.group(3).lower()
    if ampm == "pm" and hours < 12:
        hours += 12
    if ampm == "am" and hours == 12:
        hours = 0
    return f"{hours:02d}:{minutes}"


def _extract_attendees(text: str) -> str | None:
    match = re.search(
        r"\b(?:attendees were|attendees:|attended by)\s+(.+?)(?:\.\s+(?:I|We|Rep:|Sentiment|Follow-up)|\n|$)",
        text,
        flags=re.IGNORECASE | re.DOTALL,
    )
    if not match:
        return None
    return _clean_object(match.group(1).strip())


def _clean_object(value: str | None) -> str | None:
    if not value:
        return value
    return re.sub(r"^(him|her|them|the hcp|doctor)\s+", "", value.strip(), flags=re.IGNORECASE)
