import logging
import sys
from pathlib import Path

import pytest
from google.genai import errors as genai_errors

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from extractor import (
    BUSY_RETRY_DELAYS,
    BUSY_USER_MESSAGE,
    REQUEST_TIMEOUT_MS,
    ExtractionError,
    ServiceBusyError,
    call_with_busy_handling,
)


def make_api_error(status_code: int, message: str = "secret-or-client-text"):
    return genai_errors.APIError(
        status_code,
        {"error": {"code": status_code, "message": message, "status": "ERROR"}},
    )


def test_timeout_is_30_seconds_and_retries_3_times():
    assert REQUEST_TIMEOUT_MS == 30000
    assert BUSY_RETRY_DELAYS == (1, 2, 4)


def test_busy_503_retries_three_times_with_backoff_then_succeeds():
    calls = []
    sleeps = []

    def fake_caller(model_name):
        calls.append(model_name)
        if len(calls) < 4:
            raise make_api_error(503)
        return '{"items": []}'

    result = call_with_busy_handling(
        model_caller=fake_caller,
        primary_model="gemini-3.5-flash-lite",
        fallback_model="gemini-3.1-flash-lite",
        sleep_fn=sleeps.append,
    )

    assert result == '{"items": []}'
    assert calls == [
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
    ]
    assert sleeps == [1, 2, 4]


def test_busy_429_falls_back_to_fallback_model_after_three_retries():
    calls = []
    sleeps = []

    def fake_caller(model_name):
        calls.append(model_name)
        if model_name == "gemini-3.5-flash-lite":
            raise make_api_error(429)
        return '{"items": []}'

    result = call_with_busy_handling(
        model_caller=fake_caller,
        primary_model="gemini-3.5-flash-lite",
        fallback_model="gemini-3.1-flash-lite",
        sleep_fn=sleeps.append,
    )

    assert result == '{"items": []}'
    assert calls == [
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.5-flash-lite",
        "gemini-3.1-flash-lite",
    ]
    assert sleeps == [1, 2, 4]


def test_busy_raises_user_message_when_primary_and_fallback_both_fail(caplog):
    calls = []
    sleeps = []

    def fake_caller(model_name):
        calls.append(model_name)
        raise make_api_error(
            503,
            message="API_KEY=SUPER_SECRET_KEY client said confidential bakery deal",
        )

    with caplog.at_level(logging.WARNING):
        with pytest.raises(ServiceBusyError) as exc_info:
            call_with_busy_handling(
                model_caller=fake_caller,
                primary_model="gemini-3.5-flash-lite",
                fallback_model="gemini-3.1-flash-lite",
                sleep_fn=sleeps.append,
            )

    assert str(exc_info.value) == BUSY_USER_MESSAGE
    assert BUSY_USER_MESSAGE == "The AI service is busy. Please try again in a minute."
    assert len(calls) == 5
    assert sleeps == [1, 2, 4]
    assert "SUPER_SECRET_KEY" not in caplog.text
    assert "confidential bakery deal" not in caplog.text


def test_non_busy_error_fails_without_retrying_or_leaking_message(caplog):
    calls = []
    sleeps = []

    def fake_caller(model_name):
        calls.append(model_name)
        raise make_api_error(400, message="private client text and AIzaSECRET")

    with caplog.at_level(logging.WARNING):
        with pytest.raises(ExtractionError) as exc_info:
            call_with_busy_handling(
                model_caller=fake_caller,
                primary_model="gemini-3.5-flash-lite",
                fallback_model="gemini-3.1-flash-lite",
                sleep_fn=sleeps.append,
            )

    assert calls == ["gemini-3.5-flash-lite"]
    assert sleeps == []
    assert "AIzaSECRET" not in str(exc_info.value)
    assert "AIzaSECRET" not in caplog.text
    assert "private client text" not in caplog.text


def test_extract_endpoint_returns_503_with_busy_message(monkeypatch):
    import main
    from fastapi import HTTPException
    from schemas import ExtractRequest

    def raise_busy(_message):
        raise ServiceBusyError(BUSY_USER_MESSAGE)

    monkeypatch.setattr(main, "extract_with_retry", raise_busy)

    with pytest.raises(HTTPException) as exc_info:
        main.extract(ExtractRequest(message="Need a website."))

    assert exc_info.value.status_code == 503
    assert exc_info.value.detail == "The AI service is busy. Please try again in a minute."
