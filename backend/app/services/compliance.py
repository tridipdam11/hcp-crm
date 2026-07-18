import json
import urllib.error
import urllib.request

from app.core.config import settings
from app.schemas.crm import ComplianceResult

RISK_RULES = {
    "off-label": "Possible off-label promotion language.",
    "unapproved": "Possible claim about an unapproved use or indication.",
    "guaranteed cure": "Absolute efficacy claim detected.",
    "no side effects": "Potentially misleading safety claim detected.",
    "better than": "Comparative claim may require substantiation.",
    "free gift": "Potential inducement language detected.",
    "kickback": "Potential anti-kickback concern detected.",
}


def _get_compliance_prompt() -> str:
    return """You are a pharmaceutical compliance auditor. Analyze the following healthcare representative's interaction log for potential regulatory, legal, and FDA compliance violations.

Particularly check for:
1. Off-label promotion (promoting drugs for unapproved uses, indications, or demographics).
2. Unapproved claims (claiming efficacy or safety for an unapproved drug or use).
3. Absolute/Guaranteed efficacy claims (claiming a drug guarantees a cure or is 100% effective).
4. Misleading safety claims (claiming a drug has no side effects, is completely safe, or has fewer side effects than is realistic).
5. Unsubstantiated comparative claims (stating a drug is "better than" or superior to a competitor without clear clinical backing).
6. Kickbacks or inducements (mentioning free gifts, personal financial incentives, or kickbacks to influence prescribing behavior).

Output a strict JSON object with:
- "status": "approved" or "flagged"
- "risk_level": "low", "medium", or "high"
- "findings": list of strings (detailed descriptions of any violations found; if none, list "No configured off-label, safety, comparative, or inducement triggers detected.")

Interaction Log:
"""


def _compliance_with_groq(text: str) -> ComplianceResult:
    prompt = _get_compliance_prompt()
    body = {
        "model": settings.groq_model,
        "messages": [
            {
                "role": "system",
                "content": "You are a strict compliance auditing engine for pharmaceutical interaction logs. You must return JSON matching the specified schema.",
            },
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
    with urllib.request.urlopen(request, timeout=20) as response:
        payload = json.loads(response.read().decode("utf-8"))

    content = payload["choices"][0]["message"]["content"]
    result = ComplianceResult.model_validate_json(content)
    print(f"[OK] Groq compliance audit received - Status: {result.status}, Risk: {result.risk_level}")
    return result


def _compliance_with_heuristics(text: str) -> ComplianceResult:
    lowered = text.lower()
    findings = [message for phrase, message in RISK_RULES.items() if phrase in lowered]

    if findings:
        return ComplianceResult(status="flagged", risk_level="high", findings=findings)

    return ComplianceResult(
        status="approved",
        risk_level="low",
        findings=["No configured off-label, safety, comparative, or inducement triggers detected."],
    )


def run_compliance_check(text: str) -> ComplianceResult:
    if settings.groq_api_key:
        try:
            print("[OK] Running AI compliance check via Groq...")
            return _compliance_with_groq(text)
        except Exception as e:
            print(f"[ERROR] Groq compliance check failed: {e}. Falling back to keywords.")

    return _compliance_with_heuristics(text)
