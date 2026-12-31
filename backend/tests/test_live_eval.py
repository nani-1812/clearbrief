import os
import sys
from pathlib import Path

import pytest
from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

load_dotenv(dotenv_path=BACKEND_DIR / ".env")

from extractor import extract_with_retry
from validators import find_negation_words

FIXTURES_DIR = Path(__file__).resolve().parent / "fixtures"


@pytest.mark.skipif(
    os.getenv("CLEARBRIEF_RUN_LIVE") != "1" or not os.getenv("GEMINI_API_KEY", "").strip(),
    reason="Live Gemini eval runs only when CLEARBRIEF_RUN_LIVE=1 and GEMINI_API_KEY is set.",
)
def test_live_fixtures_evaluation():
    fixture_files = sorted(FIXTURES_DIR.glob("*.txt"))
    assert len(fixture_files) >= 10

    valid_json_count = 0
    total_quoted = 0
    total_rejected = 0
    negation_errors = 0

    for path in fixture_files:
        message = path.read_text(encoding="utf-8")
        response = extract_with_retry(message)
        valid_json_count += 1
        quoted = [item for item in response.items if item.status != "missing"]
        total_quoted += len(quoted)
        total_rejected += len(response.rejected)
        for item in response.items:
            if item.status == "confirmed" and item.warning:
                negation_errors += 1
            if (
                item.status == "confirmed"
                and "no login" in item.quote.lower()
                and not find_negation_words(item.text)
            ):
                negation_errors += 1

    json_validity_rate = valid_json_count / len(fixture_files)
    total_checked = total_quoted + total_rejected
    quote_pass_rate = (total_quoted / total_checked) if total_checked else 1.0

    print(
        f"\nLive eval: fixtures={len(fixture_files)} "
        f"json_validity_rate={json_validity_rate:.2%} "
        f"quote_pass_rate={quote_pass_rate:.2%} "
        f"negation_errors={negation_errors}"
    )

    assert json_validity_rate == 1.0
