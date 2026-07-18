# HCP CRM Backend

A FastAPI backend for the HCP CRM system.

## Setup Instructions

### Environment Variables

```powershell
$env:GROQ_API_KEY="your-groq-api-key"
$env:DATABASE_URL="sqlite:///./crm_agent.db"
```

`GROQ_API_KEY` enables extraction with Groq `gemma2-9b-it`. Without it, the backend uses a deterministic local extractor for development. `DATABASE_URL` can point to SQLite, Postgres, or MySQL through SQLAlchemy.

### 1. Activate the Virtual Environment

On Windows (PowerShell):
```powershell
.\.venv\Scripts\Activate.ps1
```

On Windows (Command Prompt):
```cmd
.\.venv\Scripts\activate.bat
```

On macOS/Linux:
```bash
source .venv/bin/activate
```

### 2. Install Dependencies

```bash
pip install -r requirements.txt
```

### 3. Run the Development Server

```bash
uvicorn app.main:app --reload
```

The API will be available at:
- Home: [http://127.0.0.1:8000/](http://127.0.0.1:8000/)
- Swagger UI (Interactive Docs): [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- ReDoc: [http://127.0.0.1:8000/redoc](http://127.0.0.1:8000/redoc)

## CRM Agent Endpoints

- `POST /api/v1/crm/agent/log`: LangGraph log workflow. Extracts HCP, product, sentiment, follow-up date, runs compliance, saves the interaction, and creates a follow-up task when needed.
- `POST /api/v1/crm/agent/invoke`: Generic dispatcher for `log_interaction`, `edit_interaction`, `search_hcp_profile`, `schedule_follow_up`, and `compliance_check`.
- `PATCH /api/v1/crm/interactions/{interaction_id}`: Structural edits or appended notes on a saved interaction.
- `GET /api/v1/crm/hcps/{hcp_name}/profile`: HCP profile, history, preferences, and compliance status.
- `POST /api/v1/crm/follow-ups`: Calendar/task-style follow-up creation in the database.
- `POST /api/v1/crm/compliance/check`: Standalone compliance scan for off-label, unsafe safety, comparative, or inducement language.

## Directory Structure

```text
backend/
├── .venv/                 # Python virtual environment
├── app/
│   ├── api/
│   │   ├── v1/
│   │   │   ├── endpoints/
│   │   │   │   ├── __init__.py
│   │   │   │   └── health.py  # Health check endpoint
│   │   │   ├── __init__.py
│   │   │   └── api.py         # Main api router aggregating sub-routers
│   │   └── __init__.py
│   ├── __init__.py
│   └── main.py            # Application entrypoint and configuration
├── requirements.txt       # Frozen Python dependencies
└── README.md              # This documentation file
```
