from pydantic import BaseModel

from schemas import ExtractedItem

CATEGORY_LABELS = {
    "deliverable": "What you're making",
    "pages": "Number of pages",
    "feature": "Extra feature",
    "constraint": "Limits and style",
    "date": "Deadline",
    "responsibility": "Who does what",
    "content": "Text and images",
    "definition_of_done": "How we'll know it's finished",
}

CATEGORY_PRIORITY = {
    "deliverable": 0,
    "pages": 1,
    "feature": 2,
    "date": 3,
    "content": 4,
    "responsibility": 5,
    "constraint": 6,
    "definition_of_done": 7,
}

STATUS_PRIORITY = {
    "missing": 0,
    "unclear": 1,
    "confirmed": 2,
}

MISSING_QUESTIONS = {
    "deliverable": "What exact thing do you want us to build?",
    "pages": "Which pages do you want on the site?",
    "feature": "What extra features do you need?",
    "date": "When do you want this finished?",
    "content": "What text or photos will you send us, and when?",
    "responsibility": "Who is doing what on your side and ours?",
    "constraint": "Do you have a style, budget, or other limit we should know?",
    "definition_of_done": "How will we know when the project is finished?",
}

TIMELINE_WORDS = ("quickly", "asap", "soon", "urgent", "immediately", "fast", "later")

COMMON_STYLE_WORDS = {
    "modern",
    "simple",
    "clean",
    "minimal",
    "minimalist",
    "bold",
    "warm",
    "dark",
    "light",
    "classic",
    "professional",
    "friendly",
    "fresh",
    "sleek",
    "elegant",
    "colorful",
    "bright",
    "calm",
    "playful",
    "sharp",
    "premium",
}


class BriefRequest(BaseModel):
    project_name: str = ""
    items: list[ExtractedItem]


class ChecklistItem(BaseModel):
    id: str
    text: str
    done: bool = False


class BriefResponse(BaseModel):
    brief_text: str
    checklist: list[ChecklistItem]
    questions: list[str]


def is_fact(item: ExtractedItem) -> bool:
    has_warning = bool(item.warning and item.warning.strip())
    return item.status == "confirmed" and not has_warning


def is_answered(item: ExtractedItem) -> bool:
    return item.status == "answered"


def format_category(category: str) -> str:
    if category in CATEGORY_LABELS:
        return CATEGORY_LABELS[category]
    text = category.replace("_", " ")
    return text.capitalize()


def format_item_text(item: ExtractedItem) -> str:
    raw = (item.answer if item.status == "answered" and item.answer else item.text) or ""
    text = raw.strip()
    lower = text.lower()
    if lower.endswith(" timeline constraint"):
        word = text[: -len(" timeline constraint")].strip().lower()
        if word:
            return f"Deadline: {word}"
    return text


def make_question(item: ExtractedItem) -> str:
    if item.question and item.question.strip():
        return item.question.strip()

    if item.status == "missing":
        return MISSING_QUESTIONS.get(
            item.category,
            f"Can you tell us more about {format_category(item.category).lower()}?",
        )

    display_text = format_item_text(item)
    quote = item.quote.strip()
    quote_lower = quote.lower()
    text_lower = display_text.lower()
    warning = item.warning.strip() if item.warning else ""

    if warning:
        if quote:
            return f"You wrote '{quote}'. Should we include this: {display_text}?"
        return f"Should we include this: {display_text}?"

    for word in TIMELINE_WORDS:
        if word in quote_lower.split() or f"deadline: {word}" == text_lower:
            return f"When you say '{word}', what date do you need it by?"

    quote_words = quote.split()
    if len(quote_words) == 1:
        single_word = quote_words[0].strip(".,!?;:\"'")
        lower_word = single_word.lower()
        if lower_word in COMMON_STYLE_WORDS:
            return f"When you say '{single_word}', what style do you picture?"
        if single_word and (item.category == "constraint" or text_lower.endswith(" style")):
            return f"You wrote '{single_word}'. What did you mean?"

    if quote:
        return f"You wrote '{quote}'. Can you tell us a bit more?"

    return f"Can you tell us what you mean by '{display_text}'?"


def build_brief(items: list[ExtractedItem], project_name: str = "") -> BriefResponse:
    clean_name = project_name.strip() or "Your project"
    facts = [item for item in items if is_fact(item)]
    answered = [item for item in items if is_answered(item)]
    pending = [item for item in items if not is_fact(item) and not is_answered(item)]

    pending_sorted = sorted(
        pending,
        key=lambda item: (
            CATEGORY_PRIORITY.get(item.category, 99),
            STATUS_PRIORITY.get(item.status, 99),
        ),
    )

    lines = [f"Project: {clean_name}", "", "Confirmed:"]
    if facts:
        for item in facts:
            lines.append(f"- {format_category(item.category)}: {format_item_text(item)}")
    else:
        lines.append("- Not decided yet")

    if answered:
        lines.extend(["", "Answered by you:"])
        for item in answered:
            lines.append(f"- {format_category(item.category)}: {format_item_text(item)}")

    if pending_sorted or not items:
        lines.extend(["", "Not decided yet:"])
        if pending_sorted:
            for item in pending_sorted:
                label = format_category(item.category)
                if item.status == "missing":
                    lines.append(f"- {label}: Your client didn't mention this")
                else:
                    lines.append(f"- {label}: {format_item_text(item)}")
        else:
            lines.append("- Not decided yet")

    checklist: list[ChecklistItem] = []
    index = 1
    for item in facts:
        label = format_category(item.category)
        checklist.append(
            ChecklistItem(id=f"c{index}", text=f"{label}: {format_item_text(item)}", done=False)
        )
        index += 1

    for item in answered:
        label = format_category(item.category)
        checklist.append(
            ChecklistItem(id=f"c{index}", text=f"{label}: {format_item_text(item)}", done=False)
        )
        index += 1

    for item in pending_sorted:
        label = format_category(item.category)
        if item.status == "missing":
            text = f"Ask about {label.lower()}"
        else:
            text = f"Check {label.lower()}: {format_item_text(item)}"
        checklist.append(ChecklistItem(id=f"c{index}", text=text, done=False))
        index += 1

    questions: list[str] = []
    for item in pending_sorted:
        question = make_question(item)
        if question not in questions:
            questions.append(question)

    return BriefResponse(
        brief_text="\n".join(lines),
        checklist=checklist,
        questions=questions,
    )
