import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from schemas import ExtractRequest, ExtractResponse, ExtractedItem

load_dotenv()

DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

raw_origins = os.getenv("FRONTEND_ORIGINS", "")
allowed_origins = (
    [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
    if raw_origins.strip()
    else DEFAULT_ORIGINS
)

app = FastAPI(title="ClearBrief Extract & Validate API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/extract", response_model=ExtractResponse)
def extract(request: ExtractRequest) -> ExtractResponse:
    """Phase 1 stub returning fixed sample data matching the API contract."""
    sample_items = [
        ExtractedItem(
            category="deliverable",
            text="5-page bakery website (sample Phase 1 data)",
            status="confirmed",
            quote="we definitely want 5 pages (Home, Menu, Catering, Story, Contact)",
            warning=None,
        ),
        ExtractedItem(
            category="feature",
            text="Online catering inquiry forms (sample Phase 1 data)",
            status="confirmed",
            quote="online catering inquiry forms",
            warning=None,
        ),
        ExtractedItem(
            category="date",
            text="Launch before May 15 (sample Phase 1 data)",
            status="confirmed",
            quote="Launch needs to happen before May 15",
            warning=None,
        ),
        ExtractedItem(
            category="feature",
            text="Online ordering vs. PDF menu is undecided (sample Phase 1 data)",
            status="unclear",
            quote="Not sure yet if we need online ordering or just a PDF menu",
            warning=None,
        ),
        ExtractedItem(
            category="constraint",
            text="Exact budget amount is not specified (sample Phase 1 data)",
            status="unclear",
            quote="Budget should be around what we discussed last Tuesday.",
            warning=None,
        ),
        ExtractedItem(
            category="content",
            text="To be confirmed",
            status="missing",
            quote="",
            warning=None,
        ),
        ExtractedItem(
            category="definition_of_done",
            text="To be confirmed",
            status="missing",
            quote="",
            warning=None,
        ),
    ]

    return ExtractResponse(
        original_message=request.message,
        items=sample_items,
        rejected=[],
    )
