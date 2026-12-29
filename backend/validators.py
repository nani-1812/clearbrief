import re

from schemas import Category, ExtractedItem, LLMItem, RejectedItem

REQUIRED_CATEGORIES: tuple[Category, ...] = (
    "pages",
    "feature",
    "content",
    "date",
    "definition_of_done",
)

SENTENCE_SPLIT_PATTERN = re.compile(r"[.!?;]+|\r?\n+|\bbut\b", re.IGNORECASE)
NEGATION_PATTERN = re.compile(
    r"\b(?:no|not|without|never|cannot|nor|none|dont|doesnt|cant|wont|isnt|[a-z]+n't)\b",
    re.IGNORECASE,
)


def normalize_apostrophes(text: str) -> str:
    return text.replace("\u2019", "'")


def normalize_text(text: str) -> str:
    """Lowercase, normalize curly apostrophes, and collapse extra whitespace."""
    normalized = normalize_apostrophes(text)
    return re.sub(r"\s+", " ", normalized).strip().lower()


def split_sentences(message: str) -> list[str]:
    """Split a message into sentence/clause chunks at . ! ? ; newlines, and 'but'."""
    parts = SENTENCE_SPLIT_PATTERN.split(message)
    return [part.strip() for part in parts if part.strip()]


def find_negation_words(text: str) -> list[str]:
    """Return whole-word negation matches (handling straight ' and curly ’)."""
    normalized = normalize_apostrophes(text)
    return [match.group(0).lower() for match in NEGATION_PATTERN.finditer(normalized)]


def quote_exists_in_message(original_message: str, quote: str) -> bool:
    """Check whether quote exists in original_message ignoring case and extra spaces."""
    norm_quote = normalize_text(quote)
    if not norm_quote:
        return False
    norm_message = normalize_text(original_message)
    return norm_quote in norm_message


def find_sentence_for_quote(original_message: str, quote: str) -> str:
    """Return the sentence/clause containing the quote (or overlapping span if multi-clause)."""
    norm_quote = normalize_text(quote)
    if not norm_quote:
        return ""

    sentences = split_sentences(original_message)
    for sentence in sentences:
        if norm_quote in normalize_text(sentence):
            return sentence

    # If the quote itself spans a split boundary (e.g., contains '.' or 'but'),
    # locate its normalized span across the message and join overlapping chunks.
    norm_message = normalize_text(original_message)
    start = norm_message.find(norm_quote)
    if start == -1:
        return ""
    end = start + len(norm_quote)

    overlapping: list[str] = []
    cursor = 0
    for sentence in sentences:
        norm_sentence = normalize_text(sentence)
        if not norm_sentence:
            continue
        pos = norm_message.find(norm_sentence, cursor)
        if pos == -1:
            pos = norm_message.find(norm_sentence)
        if pos == -1:
            continue
        seg_start = pos
        seg_end = pos + len(norm_sentence)
        cursor = seg_end
        if seg_start < end and seg_end > start:
            overlapping.append(sentence)

    return " ".join(overlapping) if overlapping else quote


def build_negation_warning(
    sentence_negs: list[str], item_negs: list[str]
) -> str | None:
    """Return a warning message if sentence and item text disagree on negation."""
    if bool(sentence_negs) == bool(item_negs):
        return None
    if sentence_negs:
        words = ", ".join(f"'{w}'" for w in dict.fromkeys(sentence_negs))
        return (
            f"Negation mismatch: the source sentence uses {words}, "
            "but the extracted item text does not. Please verify."
        )
    words = ", ".join(f"'{w}'" for w in dict.fromkeys(item_negs))
    return (
        f"Negation mismatch: the extracted item text uses {words}, "
        "but the source sentence does not. Please verify."
    )


def verify_and_validate_items(
    original_message: str, llm_items: list[LLMItem]
) -> tuple[list[ExtractedItem], list[RejectedItem]]:
    """Run deterministic quote and negation checks on LLM-extracted items."""
    verified_items: list[ExtractedItem] = []
    rejected_items: list[RejectedItem] = []

    for item in llm_items:
        if item.status == "missing":
            verified_items.append(
                ExtractedItem(
                    category=item.category,
                    text="To be confirmed",
                    status="missing",
                    quote="",
                    warning=None,
                )
            )
            continue

        if not quote_exists_in_message(original_message, item.quote):
            rejected_items.append(
                RejectedItem(
                    text=item.text,
                    quote=item.quote,
                    reason="Quote does not exist in the original message.",
                )
            )
            continue

        sentence = find_sentence_for_quote(original_message, item.quote)
        sentence_negs = find_negation_words(sentence)
        item_negs = find_negation_words(item.text)
        warning = build_negation_warning(sentence_negs, item_negs)
        final_status = "unclear" if warning else item.status

        verified_items.append(
            ExtractedItem(
                category=item.category,
                text=item.text,
                status=final_status,
                quote=item.quote,
                warning=warning,
            )
        )

    present_categories = {item.category for item in verified_items}
    for category in REQUIRED_CATEGORIES:
        if category not in present_categories:
            verified_items.append(
                ExtractedItem(
                    category=category,
                    text="To be confirmed",
                    status="missing",
                    quote="",
                    warning=None,
                )
            )

    return verified_items, rejected_items
