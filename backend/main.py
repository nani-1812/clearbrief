import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from extractor import (
    BUSY_USER_MESSAGE,
    ExtractionConfigError,
    ExtractionError,
    ServiceBusyError,
    compare_with_retry,
    extract_with_retry,
)
from schemas import CompareRequest, CompareResponse, ExtractRequest, ExtractResponse

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH)

DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


def parse_allowed_origins(raw_origins: str) -> list[str]:
    origins = [
        origin.strip().rstrip("/")
        for origin in raw_origins.split(",")
        if origin.strip()
    ]
    return origins or DEFAULT_ORIGINS


allowed_origins = parse_allowed_origins(os.getenv("FRONTEND_ORIGINS", ""))

app = FastAPI(title="ClearBrief Extract & Validate API", version="0.2.0")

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
    """Extract structured brief items with Gemini, then verify quotes and negations."""
    try:
        return extract_with_retry(request.message)
    except ServiceBusyError as exc:
        raise HTTPException(status_code=503, detail=BUSY_USER_MESSAGE) from exc
    except ExtractionConfigError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ExtractionError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/compare", response_model=CompareResponse)
def compare(request: CompareRequest) -> CompareResponse:
    try:
        return compare_with_retry(request.saved_items, request.new_message)
    except ServiceBusyError as exc:
        raise HTTPException(status_code=503, detail=BUSY_USER_MESSAGE) from exc
    except ExtractionConfigError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ExtractionError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
