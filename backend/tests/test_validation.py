import json
import sys
from pathlib import Path

import pytest
from pydantic import ValidationError

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from extractor import (
    MISSING_KEY_MESSAGE,
    SYSTEM_INSTRUCTION,
    ExtractionConfigError,
    ExtractionError,
    extract_with_retry,
    require_gemini_api_key,
)
from schemas import ExtractRequest, LLMItem, NegationCheckResult
from validators import (
    REQUIRED_CATEGORIES,
    find_negation_words,
    quote_exists_in_message,
    split_sentences,
    verify_and_validate_items,
)


def test_no_login_needed_turned_into_login_required_is_downgraded():
    message = "We need a 5-page bakery site. No login needed."
    items = [
        LLMItem(
            category="feature",
            text="Login required",
            status="confirmed",
            quote="No login needed",
        )
    ]

    def fake_support_check(sentence, statement):
        assert "No login needed" in sentence
        assert statement == "Login required"
        return NegationCheckResult(
            supported=False,
            reason="The client said no login is needed, not that login is required.",
        )

    verified, rejected = verify_and_validate_items(
        message, items, support_checker=fake_support_check
    )

    assert rejected == []
    login_items = [item for item in verified if item.quote == "No login needed"]
    assert len(login_items) == 1
    assert login_items[0].status == "unclear"
    assert login_items[0].warning is not None
    assert "no login" in login_items[0].warning.lower()


def test_not_much_technical_knowledge_stays_confirmed_when_supported():
    message = "I have not much technical knowledge, so keep editing simple."
    items = [
        LLMItem(
            category="constraint",
            text="Not much technical knowledge",
            status="confirmed",
            quote="not much technical knowledge",
        )
    ]

    calls = []

    def fake_support_check(sentence, statement):
        calls.append((sentence, statement))
        return NegationCheckResult(
            supported=True,
            reason="Matches the client's exact statement.",
        )

    verified, rejected = verify_and_validate_items(
        message, items, support_checker=fake_support_check
    )

    assert rejected == []
    assert len(calls) == 1
    matched = [item for item in verified if item.quote == "not much technical knowledge"]
    assert len(matched) == 1
    assert matched[0].status == "confirmed"
    assert matched[0].text == "Not much technical knowledge"
    assert matched[0].warning is None


def test_failed_support_check_downgrades_confirmed_to_unclear_with_warning():
    message = "We do not want pop-ups on the site."
    items = [
        LLMItem(
            category="constraint",
            text="No pop-ups on the site",
            status="confirmed",
            quote="do not want pop-ups",
        )
    ]

    def failing_checker(_sentence, _statement):
        raise RuntimeError("timeout")

    verified, rejected = verify_and_validate_items(
        message, items, support_checker=failing_checker
    )

    assert rejected == []
    flagged = [item for item in verified if item.quote == "do not want pop-ups"]
    assert len(flagged) == 1
    assert flagged[0].status == "unclear"
    assert flagged[0].warning is not None


def test_negation_check_skips_unclear_and_missing_items():
    message = "Not sure if we need online ordering."
    items = [
        LLMItem(
            category="feature",
            text="Online ordering maybe",
            status="unclear",
            quote="Not sure if we need online ordering",
        ),
        LLMItem(
            category="date",
            text="To be confirmed",
            status="missing",
            quote="",
        ),
    ]

    calls = []

    def fake_support_check(sentence, statement):
        calls.append((sentence, statement))
        return NegationCheckResult(supported=False, reason="Should not be called.")

    verified, rejected = verify_and_validate_items(
        message, items, support_checker=fake_support_check
    )

    assert rejected == []
    assert calls == []
    unclear = [item for item in verified if item.quote]
    assert unclear[0].status == "unclear"
    assert unclear[0].warning is None


def test_undecided_payment_and_shipping_choices_stay_separate_unclear_items():
    shared_quote = "Undecided on payment provider and shipping charges."
    message = f"We need a shop. {shared_quote}"
    items = [
        LLMItem(
            category="feature",
            text="Payment provider undecided",
            status="unclear",
            quote=shared_quote,
            question="Which payment provider do you want?",
        ),
        LLMItem(
            category="constraint",
            text="Shipping charges undecided",
            status="unclear",
            quote=shared_quote,
            question="How should shipping charges work?",
        ),
    ]

    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    unclear = [item for item in verified if item.status == "unclear"]
    assert len(unclear) == 2
    assert {item.text for item in unclear} == {
        "Payment provider undecided",
        "Shipping charges undecided",
    }


def test_multiple_facts_in_one_sentence_become_separate_items():
    message = "We have existing photos, photos still to be taken, and help writing descriptions."
    items = [
        LLMItem(
            category="content",
            text="Existing photos ready",
            status="confirmed",
            quote="existing photos",
        ),
        LLMItem(
            category="content",
            text="Photos still to be taken",
            status="confirmed",
            quote="photos still to be taken",
        ),
        LLMItem(
            category="content",
            text="Help writing descriptions",
            status="confirmed",
            quote="help writing descriptions",
        ),
    ]

    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    content_items = [item for item in verified if item.category == "content"]
    assert len(content_items) == 3


def test_made_up_quote_is_downgraded_to_unclear_with_warning():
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

    assert len(rejected) == 1
    assert rejected[0].text == "Online payment checkout"
    feature_items = [item for item in verified if item.category == "feature"]
    assert len(feature_items) == 1
    assert feature_items[0].status == "unclear"
    assert feature_items[0].quote == ""
    assert feature_items[0].warning == "Source quote not found, please check."
    assert {item.category for item in verified} == set(REQUIRED_CATEGORIES)


def test_quote_check_preserves_case_and_punctuation_but_normalizes_whitespace_and_quotes():
    message = "We need   a 5-page\n\nwebsite   for our \u201cBakery\u201d — don\u2019t skip mobile."
    assert quote_exists_in_message(message, '5-page website for our "Bakery"') is True
    assert quote_exists_in_message(message, "don't skip mobile.") is True
    assert quote_exists_in_message(message, '5-page website for our "bakery"') is False
    assert quote_exists_in_message(message, "don't skip mobile") is True
    assert quote_exists_in_message(message, "don't skip mobile!") is False


def test_duplicate_items_are_removed():
    message = "We need a contact form."
    items = [
        LLMItem(
            category="feature",
            text="Contact form",
            status="confirmed",
            quote="a contact form",
        ),
        LLMItem(
            category="feature",
            text="contact form",
            status="confirmed",
            quote="a contact form",
        ),
    ]

    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    feature_items = [item for item in verified if item.category == "feature"]
    assert len(feature_items) == 1


def test_input_over_5000_characters_is_rejected():
    with pytest.raises(ValidationError, match="5000"):
        ExtractRequest(message="a" * 5001)

    req = ExtractRequest(message="a" * 5000)
    assert len(req.message) == 5000


def test_missing_api_key_fails_at_startup_check(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    with pytest.raises(ExtractionConfigError, match="GEMINI_API_KEY"):
        require_gemini_api_key()
    assert "backend/.env" in MISSING_KEY_MESSAGE


def test_notification_is_not_read_as_no_or_not():
    message = "Send email notification when a new order arrives."
    assert find_negation_words(message) == []


def test_split_sentences_splits_on_punctuation_newlines_and_whole_word_but():
    message = "First! Second? Third; Fourth\nFifth, but no login. Keep the button."
    assert split_sentences(message) == [
        "First",
        "Second",
        "Third",
        "Fourth",
        "Fifth,",
        "no login",
        "Keep the button",
    ]


def test_extract_with_retry_retries_once_on_invalid_output():
    calls = []

    def fake_llm(_message, feedback):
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

    result = extract_with_retry(
        "We need a 5-page website.",
        llm_caller=fake_llm,
        support_checker=lambda _s, _t: NegationCheckResult(supported=True, reason="ok"),
    )

    assert len(calls) == 2
    assert calls[0] is None
    assert calls[1] is not None
    quoted_items = [item for item in result.items if item.quote]
    assert len(quoted_items) == 1
    assert quoted_items[0].status == "confirmed"


def test_extract_with_retry_raises_clear_error_after_second_invalid_output():
    calls = []

    def fake_llm(_message, feedback):
        calls.append(feedback)
        return "not valid json"

    with pytest.raises(ExtractionError, match="after 1 retry"):
        extract_with_retry("We need a website.", llm_caller=fake_llm)

    assert len(calls) == 2


def test_prompt_contains_few_shot_examples_and_rules():
    assert "Few-shot examples" in SYSTEM_INSTRUCTION
    assert "Example 1 (Confirmed)" in SYSTEM_INSTRUCTION
    assert "Example 2 (Unclear)" in SYSTEM_INSTRUCTION
    assert "One fact per item" in SYSTEM_INSTRUCTION
    assert "Undecided choices" in SYSTEM_INSTRUCTION


def test_cors_origin_parsing_defaults_and_env():
    from main import DEFAULT_ORIGINS, parse_allowed_origins

    assert parse_allowed_origins("") == DEFAULT_ORIGINS
    assert parse_allowed_origins("https://app.example.com/, https://preview.example.com ") == [
        "https://app.example.com",
        "https://preview.example.com",
    ]


def test_fixtures_directory_has_at_least_10_messages_within_limit():
    fixtures_dir = Path(__file__).resolve().parent / "fixtures"
    files = sorted(fixtures_dir.glob("*.txt"))
    assert len(files) >= 10
    for path in files:
        content = path.read_text(encoding="utf-8")
        assert content.strip()
        assert len(content) <= 5000


def test_amount_without_currency_is_downgraded_to_unclear():
    message = "Budget is 10000 for the whole site."
    items = [
        LLMItem(
            category="constraint",
            text="Budget is 10000",
            status="confirmed",
            quote="Budget is 10000",
        )
    ]

    verified, rejected = verify_and_validate_items(message, items)

    assert rejected == []
    budget_items = [item for item in verified if item.quote == "Budget is 10000"]
    assert len(budget_items) == 1
    assert budget_items[0].status == "unclear"
    assert budget_items[0].question is not None
    assert "currency" in budget_items[0].question.lower()


def test_amount_with_currency_stays_confirmed():
    message = "Budget is $10,000 for the site."
    items = [
        LLMItem(
            category="constraint",
            text="Budget is $10,000",
            status="confirmed",
            quote="Budget is $10,000",
        )
    ]

    verified, _ = verify_and_validate_items(message, items)

    budget_items = [item for item in verified if item.quote == "Budget is $10,000"]
    assert len(budget_items) == 1
    assert budget_items[0].status == "confirmed"


def test_deadline_without_concrete_date_is_downgraded_to_unclear():
    message = "Needed before shop 1st anniversary."
    items = [
        LLMItem(
            category="date",
            text="Needed before shop 1st anniversary",
            status="confirmed",
            quote="Needed before shop 1st anniversary",
        )
    ]

    verified, _ = verify_and_validate_items(message, items)

    date_items = [item for item in verified if item.category == "date"]
    assert len(date_items) == 1
    assert date_items[0].status == "unclear"
    assert date_items[0].question is not None
    assert "date" in date_items[0].question.lower()


def test_conditional_approval_statement_is_downgraded_to_unclear():
    message = "Client will provide the content if you agree with me."
    items = [
        LLMItem(
            category="content",
            text="Client will provide the content",
            status="confirmed",
            quote="Client will provide the content if you agree with me",
        )
    ]

    verified, _ = verify_and_validate_items(message, items)

    content_items = [item for item in verified if item.category == "content"]
    assert len(content_items) == 1
    assert content_items[0].status == "unclear"
    assert content_items[0].question is not None


def test_near_duplicate_items_are_merged():
    message = "We need a contact form on the website."
    items = [
        LLMItem(
            category="feature",
            text="Add contact form",
            status="confirmed",
            quote="contact form on the website",
        ),
        LLMItem(
            category="feature",
            text="Add a contact form",
            status="confirmed",
            quote="contact form on the website",
        ),
    ]

    verified, _ = verify_and_validate_items(message, items)

    feature_items = [item for item in verified if item.category == "feature"]
    assert len(feature_items) == 1


def test_prompt_covers_currency_date_approval_and_duplicates():
    lower = SYSTEM_INSTRUCTION.lower()
    assert "currency" in lower
    assert "anniversary" in lower
    assert "agree" in lower
    assert "duplicate" in lower


def test_compare_verifies_conflict_quotes_and_omits_missing_backstop():
    from extractor import compare_with_retry
    from schemas import ExtractedItem

    saved = [
        ExtractedItem(
            category="date",
            text="Launch May 15",
            status="confirmed",
            quote="May 15",
        )
    ]

    def fake_compare(_saved, _msg, _feedback):
        return json.dumps(
            {
                "added_items": [
                    {
                        "category": "feature",
                        "text": "Dark mode toggle",
                        "status": "confirmed",
                        "quote": "dark mode toggle",
                    }
                ],
                "conflicts": [
                    {
                        "old_item": saved[0].model_dump(),
                        "new_item": {
                            "category": "date",
                            "text": "Launch May 30",
                            "status": "confirmed",
                            "quote": "made up quote",
                        },
                    },
                    {
                        "old_item": saved[0].model_dump(),
                        "new_item": {
                            "category": "date",
                            "text": "Launch before June 1",
                            "status": "confirmed",
                            "quote": "before June 1",
                        },
                    },
                ],
            }
        )

    result = compare_with_retry(
        saved,
        "Please add a dark mode toggle and launch before June 1.",
        llm_caller=fake_compare,
        support_checker=lambda _s, _t: NegationCheckResult(supported=True, reason="ok"),
    )

    assert len(result.added_items) == 1
    assert all(item.status != "missing" for item in result.added_items)
    assert len(result.conflicts) == 2
    downgraded = [c.new_item for c in result.conflicts if c.new_item.text == "Launch May 30"]
    assert len(downgraded) == 1
    assert downgraded[0].status == "unclear"
    assert downgraded[0].quote == ""
    assert downgraded[0].warning == "Source quote not found, please check."
    valid = [c.new_item for c in result.conflicts if c.new_item.quote == "before June 1"]
    assert len(valid) == 1
    assert valid[0].status == "confirmed"


def test_answered_item_accepted_in_compare_request():
    from extractor import compare_with_retry
    from schemas import CompareRequest

    req = CompareRequest(
        saved_items=[
            {
                "category": "pages",
                "text": "Home, Menu, Contact",
                "status": "answered",
                "answer": "Home, Menu, Contact",
                "quote": "",
            },
            {
                "category": "date",
                "text": "Launch May 15",
                "status": "confirmed",
                "quote": "May 15",
            },
        ],
        new_message="Add a catering form please.",
    )

    def fake_compare(saved_items, _msg, _feedback):
        assert any(i.status == "answered" and i.quote == "" for i in saved_items)
        return json.dumps(
            {
                "added_items": [
                    {
                        "category": "feature",
                        "text": "Catering form",
                        "status": "confirmed",
                        "quote": "catering form",
                    }
                ],
                "conflicts": [],
            }
        )

    result = compare_with_retry(
        req.saved_items,
        req.new_message,
        llm_caller=fake_compare,
        support_checker=lambda _s, _t: NegationCheckResult(supported=True, reason="ok"),
    )

    assert len(result.added_items) == 1
    assert result.added_items[0].status == "confirmed"
    assert result.added_items[0].quote == "catering form"


def test_compare_downgrades_confirmed_without_quote_and_keeps_other_items():
    from extractor import compare_with_retry

    def fake_compare(_saved, _msg, _feedback):
        return json.dumps(
            {
                "added_items": [
                    {
                        "category": "feature",
                        "text": "Blog section",
                        "status": "confirmed",
                        "quote": "",
                    },
                    {
                        "category": "feature",
                        "text": "Contact form",
                        "status": "confirmed",
                        "quote": "contact form",
                    },
                ],
                "conflicts": [],
            }
        )

    result = compare_with_retry(
        [],
        "Please add a contact form.",
        llm_caller=fake_compare,
        support_checker=lambda _s, _t: NegationCheckResult(supported=True, reason="ok"),
    )

    assert len(result.added_items) == 2
    blog = next(i for i in result.added_items if i.text == "Blog section")
    contact = next(i for i in result.added_items if i.text == "Contact form")
    assert blog.status == "unclear"
    assert blog.quote == ""
    assert blog.warning == "Source quote not found, please check."
    assert contact.status == "confirmed"
    assert contact.quote == "contact form"


def test_compare_invalid_json_twice_returns_friendly_error():
    from extractor import compare_with_retry

    calls = []

    def bad_llm(_saved, _msg, feedback):
        calls.append(feedback)
        return "not json"

    with pytest.raises(ExtractionError) as exc_info:
        compare_with_retry([], "Add a gallery page.", llm_caller=bad_llm)

    assert len(calls) == 2
    msg = str(exc_info.value)
    assert "We could not fully check the update." in msg
    assert "Value error" not in msg


def test_migrate_legacy_confirmed_without_quote_turns_into_answered():
    from validators import migrate_legacy_confirmed_without_quote

    rows = [
        {"category": "pages", "text": "Home, About", "status": "confirmed", "quote": ""},
        {"category": "date", "text": "May 15", "status": "confirmed", "quote": "May 15"},
        {"category": "content", "text": "Client photos", "status": "confirmed", "quote": "   "},
    ]

    migrated, changed = migrate_legacy_confirmed_without_quote(rows)

    assert changed == 2
    assert migrated[0]["status"] == "answered"
    assert migrated[0]["answer"] == "Home, About"
    assert migrated[0]["quote"] == ""
    assert migrated[1]["status"] == "confirmed"
    assert migrated[1]["quote"] == "May 15"
    assert migrated[2]["status"] == "answered"
    assert migrated[2]["answer"] == "Client photos"


def test_compare_request_message_length_5000_limit():
    from schemas import CompareRequest

    ok_req = CompareRequest(saved_items=[], new_message="a" * 5000)
    assert len(ok_req.new_message) == 5000

    with pytest.raises(ValidationError, match="5000"):
        CompareRequest(saved_items=[], new_message="a" * 5001)


def test_compare_unmatched_quote_after_normalization_downgraded_to_unclear():
    from extractor import compare_with_retry

    def fake_compare(_saved, _msg, _feedback):
        return json.dumps(
            {
                "added_items": [
                    {
                        "category": "feature",
                        "text": "Online booking",
                        "status": "confirmed",
                        "quote": "don\u2019t skip BOOKING",
                    }
                ],
                "conflicts": [],
            }
        )

    result = compare_with_retry(
        [],
        "We don't skip booking on weekends.",
        llm_caller=fake_compare,
    )

    assert len(result.added_items) == 1
    assert result.added_items[0].status == "unclear"
    assert result.added_items[0].quote == ""
    assert result.added_items[0].warning == "Source quote not found, please check."
