import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from brief_builder import BriefRequest, build_brief, is_fact
from main import create_brief
from schemas import ExtractedItem


def test_only_confirmed_without_warning_counts_as_fact():
    confirmed = ExtractedItem(
        category="pages",
        text="5 pages",
        status="confirmed",
        quote="5 pages",
        warning=None,
    )
    warned = ExtractedItem(
        category="feature",
        text="Login required",
        status="confirmed",
        quote="No login needed",
        warning="Possible negation mismatch",
    )
    unclear = ExtractedItem(
        category="date",
        text="Before Diwali",
        status="unclear",
        quote="before Diwali",
    )
    missing = ExtractedItem(
        category="content",
        text="To be confirmed",
        status="missing",
        quote="",
    )

    assert is_fact(confirmed) is True
    assert is_fact(warned) is False
    assert is_fact(unclear) is False
    assert is_fact(missing) is False

    result = build_brief([confirmed, warned, unclear, missing], "Bakery Site")

    assert "Confirmed:\n- Number of pages: 5 pages" in result.brief_text
    assert "Not decided yet:" in result.brief_text
    assert "Extra feature: Login required" in result.brief_text
    assert "Deadline: Before Diwali" in result.brief_text
    assert "Text and images: Your client didn't mention this" in result.brief_text
    assert len(result.checklist) == 4
    assert all(item.done is False for item in result.checklist)
    assert len(result.questions) == 3


def test_whitespace_warning_counts_as_fact():
    item = ExtractedItem(
        category="deliverable",
        text="Bakery website",
        status="confirmed",
        quote="website for our bakery",
        warning="   ",
    )
    assert is_fact(item) is True
    result = build_brief([item], "Bakery")
    assert "Confirmed:\n- What you're making: Bakery website" in result.brief_text
    assert result.questions == []
    assert "Not decided yet:" not in result.brief_text


def test_plain_language_questions_and_timeline_wording():
    items = [
        ExtractedItem(
            category="constraint",
            text="Intrestion style",
            status="unclear",
            quote="intrestion",
        ),
        ExtractedItem(
            category="constraint",
            text="Quickly timeline constraint",
            status="unclear",
            quote="quickly",
        ),
        ExtractedItem(
            category="pages",
            text="To be confirmed",
            status="missing",
            quote="",
        ),
    ]

    result = build_brief(items, "hii")

    assert "Limits and style: Deadline: quickly" in result.brief_text
    assert "Ask about number of pages" in [item.text for item in result.checklist]
    assert "Check limits and style: Deadline: quickly" in [item.text for item in result.checklist]
    assert items[0].quote == "intrestion"
    assert items[1].quote == "quickly"
    assert result.questions == [
        "Which pages do you want on the site?",
        "You wrote 'intrestion'. What did you mean?",
        "When you say 'quickly', what date do you need it by?",
    ]


def test_questions_are_ordered_most_blocking_first():
    items = [
        ExtractedItem(
            category="definition_of_done",
            text="To be confirmed",
            status="missing",
            quote="",
        ),
        ExtractedItem(
            category="constraint",
            text="Modern look",
            status="unclear",
            quote="modern look",
        ),
        ExtractedItem(
            category="date",
            text="To be confirmed",
            status="missing",
            quote="",
        ),
        ExtractedItem(
            category="deliverable",
            text="To be confirmed",
            status="missing",
            quote="",
        ),
        ExtractedItem(
            category="feature",
            text="Online ordering",
            status="unclear",
            quote="maybe online ordering",
        ),
        ExtractedItem(
            category="feature",
            text="To be confirmed",
            status="missing",
            quote="",
        ),
        ExtractedItem(
            category="pages",
            text="To be confirmed",
            status="missing",
            quote="",
        ),
    ]

    result = build_brief(items, "Bakery")

    assert result.questions == [
        "What exact thing do you want us to build?",
        "Which pages do you want on the site?",
        "What extra features do you need?",
        "You wrote 'maybe online ordering'. Can you tell us a bit more?",
        "When do you want this finished?",
        "You wrote 'modern look'. Can you tell us a bit more?",
        "How will we know when the project is finished?",
    ]


def test_empty_items_returns_not_decided_yet():
    result = build_brief([], "")

    assert "Project: Your project" in result.brief_text
    assert "Confirmed:\n- Not decided yet" in result.brief_text
    assert "Not decided yet:\n- Not decided yet" in result.brief_text
    assert result.checklist == []
    assert result.questions == []


def test_duplicate_missing_categories_deduplicate_questions():
    items = [
        ExtractedItem(category="pages", text="To be confirmed", status="missing", quote=""),
        ExtractedItem(category="pages", text="To be confirmed", status="missing", quote=""),
    ]

    result = build_brief(items, "Site")

    assert len(result.questions) == 1


def test_create_brief_endpoint_handler():
    request = BriefRequest(
        project_name="Northside Bakery",
        items=[
            ExtractedItem(
                category="deliverable",
                text="5-page bakery site",
                status="confirmed",
                quote="5-page bakery site",
            ),
            ExtractedItem(
                category="date",
                text="To be confirmed",
                status="missing",
                quote="",
            ),
        ],
    )

    response = create_brief(request)

    assert "Project: Northside Bakery" in response.brief_text
    assert len(response.checklist) == 2
    assert response.checklist[0].id == "c1"
    assert response.checklist[1].id == "c2"
    assert response.checklist[1].text == "Ask about deadline"
    assert response.questions == ["When do you want this finished?"]


def test_brief_route_registered_in_fastapi_app():
    from main import app

    routes = [
        (route.path, route.methods)
        for route in app.routes
        if hasattr(route, "methods")
    ]
    assert any(path == "/brief" and "POST" in methods for path, methods in routes)
