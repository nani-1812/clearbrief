import json
import sys
from pathlib import Path

import pytest

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from extractor import ExtractionError, extract_with_retry
from schemas import LLMItem
from validators import (
    find_negation_words,
    quote_exists_in_message,
    split_sentences,
    verify_and_validate_items,
)


def test_no_login_needed_never_confirmed_as_login_required():
    message = "We need a 5-page bakery site. No login needed."
    items = [
        LLMItem(
            category="feature",
            text="Login required",
            status="confirmed",
            quote="No login needed",
        )
    ]

    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    assert len(verified) == 1
    assert verified[0].status == "unclear"
    assert verified[0].warning is not None
    assert "no" in verified[0].warning.lower()


def test_made_up_quote_is_rejected():
    message = "We need a 5-page website for our bakery before Diwali."
    items = [
        LLMItem(
            category="feature",
            text="Online payment checkout",
            status="confirmed",
            quote="Include Stripe payment checkout",
        )
    ]

    verified, rejected = verify_and_validate_items(message, items)

    assert verified == []
    assert len(rejected) == 1
    assert rejected[0].text == "Online payment checkout"
    assert rejected[0].quote == "Include Stripe payment checkout"
    assert "not exist" in rejected[0].reason.lower() or "not found" in rejected[0].reason.lower()


def test_notification_is_not_read_as_no_or_not():
    message = "Send email notification when a new order arrives."
    items = [
        LLMItem(
            category="feature",
            text="Email notification for new orders",
            status="confirmed",
            quote="Send email notification when a new order arrives",
        )
    ]

    assert find_negation_words(message) == []
    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    assert len(verified) == 1
    assert verified[0].status == "confirmed"
    assert verified[0].warning is None


def test_quote_check_ignores_case_and_extra_whitespace():
    message = "We need   a 5-page\n\nwebsite   for our Bakery."
    assert quote_exists_in_message(message, "5-page website for our bakery") is True


def test_negation_handles_straight_and_curly_apostrophes():
    assert find_negation_words("Please don't add a blog.") == ["don't"]
    assert find_negation_words("Please don\u2019t add a blog.") == ["don't"]
    assert find_negation_words("It doesn\u2019t need accounts.") == ["doesn't"]
    assert find_negation_words("We shouldn\u2019t ship early.") == ["shouldn't"]
    assert find_negation_words("Launch without payments, never store cards.") == [
        "without",
        "never",
    ]


def test_wont_need_a_blog_is_flagged_as_negation():
    message = "We won't need a blog."
    assert find_negation_words(message) == ["won't"]

    items = [
        LLMItem(
            category="feature",
            text="Blog required",
            status="confirmed",
            quote="We won't need a blog",
        )
    ]
    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    assert verified[0].status == "unclear"
    assert verified[0].warning is not None
    assert "won't" in verified[0].warning.lower()


def test_dont_want_payments_is_flagged_as_negation():
    message = "we dont want payments"
    assert find_negation_words(message) == ["dont"]

    items = [
        LLMItem(
            category="feature",
            text="Payments required",
            status="confirmed",
            quote="we dont want payments",
        )
    ]
    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    assert verified[0].status == "unclear"
    assert verified[0].warning is not None
    assert "dont" in verified[0].warning.lower()


def test_extra_negation_words_match_as_whole_words():
    assert find_negation_words(
        "We cannot support nor offer none; it doesnt, cant, wont, isnt ready."
    ) == ["cannot", "nor", "none", "doesnt", "cant", "wont", "isnt"]
    assert find_negation_words("A cantaloupe font for someone.") == []


def test_split_sentences_splits_on_punctuation_newlines_and_whole_word_but():
    message = "First! Second? Third; Fourth\nFifth, but no login. Keep the button."
    chunks = split_sentences(message)
    assert chunks == [
        "First",
        "Second",
        "Third",
        "Fourth",
        "Fifth,",
        "no login",
        "Keep the button",
    ]


def test_negation_check_respects_but_clause_boundary():
    message = "We want a contact form, but no user accounts."
    items = [
        LLMItem(
            category="feature",
            text="Contact form",
            status="confirmed",
            quote="We want a contact form",
        ),
        LLMItem(
            category="feature",
            text="User accounts",
            status="confirmed",
            quote="user accounts",
        ),
    ]

    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    assert verified[0].status == "confirmed"
    assert verified[0].warning is None
    assert verified[1].status == "unclear"
    assert verified[1].warning is not None


def test_missing_item_passes_through_without_rejection():
    message = "We need a simple site."
    items = [
        LLMItem(
            category="date",
            text="To be confirmed",
            status="missing",
            quote="",
        )
    ]

    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    assert verified[0].status == "missing"
    assert verified[0].text == "To be confirmed"
    assert verified[0].quote == ""
    assert verified[0].warning is None


def test_extract_with_retry_retries_once_on_invalid_output():
    calls = []

    def fake_llm(message, feedback):
        calls.append(feedback)
        if len(calls) == 1:
            return '{"items": [{"category": "feature", "text": "Bad", "status": "confirmed", "quote": ""}]}'
        return json.dumps(
            {
                "items": [
                    {
                        "category": "deliverable",
                        "text": "5-page bakery website",
                        "status": "confirmed",
                        "quote": "5-page website",
                    }
                ]
            }
        )

    result = extract_with_retry("We need a 5-page website.", llm_caller=fake_llm)

    assert len(calls) == 2
    assert calls[0] is None
    assert calls[1] is not None
    assert len(result.items) == 1
    assert result.items[0].status == "confirmed"


def test_extract_with_retry_raises_clear_error_after_second_invalid_output():
    calls = []

    def fake_llm(message, feedback):
        calls.append(feedback)
        return "not valid json"

    with pytest.raises(ExtractionError, match="after 1 retry"):
        extract_with_retry("We need a website.", llm_caller=fake_llm)

    assert len(calls) == 2


def test_cors_origin_parsing_defaults_and_env():
    from main import DEFAULT_ORIGINS, parse_allowed_origins

    assert parse_allowed_origins("") == DEFAULT_ORIGINS
    assert parse_allowed_origins("https://app.example.com/, https://preview.example.com ") == [
        "https://app.example.com",
        "https://preview.example.com",
    ]
