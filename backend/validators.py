import re
from collections.abc import Callable

from schemas import (
    Category,
    ConflictItem,
    ExtractedItem,
    LLMItem,
    NegationCheckResult,
    RejectedItem,
)

REQUIRED_CATEGORIES: tuple[Category, ...] = (
    "pages",
    "feature",
    "content",
    "date",
    "definition_of_done",
)

SENTENCE_SPLIT_PATTERN = re.compile(r"[.!?;]+|\r?\n+|\bbut\b", re.IGNORECASE)
NEGATION_KEYWORD_PATTERN = re.compile(
    r"\b(?:no|not|never|without|don't|dont|doesn't|doesnt)\b",
    re.IGNORECASE,
)
CONDITIONAL_APPROVAL_PATTERN = re.compile(
    r"\b(?:if\s+you\s+agree|if\s+you\s+approve|if\s+you(?:'re|\s+are)\s+ok(?:ay)?|if\s+agreed|pending\s+approval|subject\s+to\s+approval|depending\s+on\s+your\s+(?:agreement|approval|budget|quote))\b",
    re.IGNORECASE,
)
AMOUNT_LABEL_PATTERN = re.compile(
    r"\b(?:budget|cost|price|fee|pay|payment|rate|amount|spend|total|estimate|quote)\b",
    re.IGNORECASE,
)
CURRENCY_PATTERN = re.compile(
    r"(?:[$€£¥₹]|\b(?:usd|inr|eur|gbp|aud|cad|sgd|jpy|rs\.?|rupees?|dollars?|euros?|pounds?|yen|cents?)\b)",
    re.IGNORECASE,
)
NUMBER_PATTERN = re.compile(r"\b\d[\d,]*(?:\.\d+)?\b")
CONCRETE_DATE_PATTERN = re.compile(
    r"(?:\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b|\b\d{4}-\d{1,2}-\d{1,2}\b|\b\d{1,2}/\d{1,2}(?:/\d{2,4})?\b|\b\d{4}\b)",
    re.IGNORECASE,
)
STOPWORDS = frozenset({"the", "a", "an", "to", "of", "for", "on", "in", "is", "are", "be", "and", "or", "with", "we", "our", "you", "your", "it", "this", "that"})


def normalize_quotes(text: str) -> str:
    return (
        text.replace("\u2019", "'")
        .replace("\u2018", "'")
        .replace("\u201c", '"')
        .replace("\u201d", '"')
    )


def normalize_quote_whitespace(text: str) -> str:
    normalized = normalize_quotes(text)
    return re.sub(r"\s+", " ", normalized).strip()


def normalize_key_text(text: str) -> str:
    return normalize_quote_whitespace(text).lower()


def split_sentences(message: str) -> list[str]:
    parts = SENTENCE_SPLIT_PATTERN.split(message)
    return [part.strip() for part in parts if part.strip()]


def find_negation_words(text: str) -> list[str]:
    normalized = normalize_quotes(text)
    return [match.group(0).lower() for match in NEGATION_KEYWORD_PATTERN.finditer(normalized)]


def quote_exists_in_message(original_message: str, quote: str) -> bool:
    norm_quote = normalize_quote_whitespace(quote)
    if not norm_quote:
        return False
    norm_message = normalize_quote_whitespace(original_message)
    return norm_quote in norm_message


def find_sentence_for_quote(original_message: str, quote: str) -> str:
    norm_quote = normalize_quote_whitespace(quote)
    if not norm_quote:
        return ""

    sentences = split_sentences(original_message)
    for sentence in sentences:
        if norm_quote in normalize_quote_whitespace(sentence):
            return sentence

    norm_message = normalize_quote_whitespace(original_message)
    start = norm_message.find(norm_quote)
    if start == -1:
        return ""
    end = start + len(norm_quote)

    overlapping: list[str] = []
    cursor = 0
    for sentence in sentences:
        norm_sentence = normalize_quote_whitespace(sentence)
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


def _dedupe_key(category: str, status: str, text: str, quote: str) -> tuple[str, ...]:
    if status == "missing":
        return ("missing", category)
    return (status, category, normalize_key_text(text), normalize_key_text(quote))


def _content_tokens(text: str) -> set[str]:
    words = re.findall(r"[a-z0-9]+", normalize_key_text(text))
    return {w for w in words if w not in STOPWORDS}


def _is_near_duplicate(existing: ExtractedItem, candidate_status: str, candidate_category: str, candidate_text: str, candidate_quote: str) -> bool:
    if existing.status != candidate_status or existing.category != candidate_category:
        return False
    if candidate_status == "missing":
        return True

    norm_existing_text = normalize_key_text(existing.text)
    norm_candidate_text = normalize_key_text(candidate_text)
    if norm_existing_text == norm_candidate_text:
        return True

    existing_tokens = _content_tokens(existing.text)
    candidate_tokens = _content_tokens(candidate_text)
    if not existing_tokens or not candidate_tokens:
        return False

    union = existing_tokens | candidate_tokens
    overlap = len(existing_tokens & candidate_tokens) / len(union)
    same_quote = normalize_key_text(existing.quote) == normalize_key_text(candidate_quote)
    if same_quote and overlap >= 0.75:
        return True
    if overlap >= 0.85:
        return True
    return False


def _has_amount_without_currency(text: str, quote: str) -> bool:
    combined = f"{text} {quote}"
    if not AMOUNT_LABEL_PATTERN.search(combined):
        return False
    if not NUMBER_PATTERN.search(combined):
        return False
    return not CURRENCY_PATTERN.search(combined)


def _is_date_without_concrete_date(category: str, text: str, quote: str) -> bool:
    if category != "date":
        return False
    combined = f"{text} {quote}"
    return not CONCRETE_DATE_PATTERN.search(combined)


def _is_conditional_on_agreement(text: str, quote: str) -> bool:
    return bool(CONDITIONAL_APPROVAL_PATTERN.search(f"{text} {quote}"))


def _default_negation_fallback(sentence_negs: list[str]) -> str:
    words = ", ".join(f"'{w}'" for w in dict.fromkeys(sentence_negs))
    return (
        f"Source sentence contains {words}. Could not confirm this statement automatically. "
        "Please check."
    )


def _evaluate_confirmed_item(
    original_message: str,
    item: LLMItem,
    support_checker: Callable[[str, str], NegationCheckResult] | None = None,
) -> tuple[str, str | None, str | None]:
    final_status = item.status
    warning: str | None = None
    question: str | None = item.question

    if item.status != "confirmed":
        return final_status, warning, question

    sentence = find_sentence_for_quote(original_message, item.quote)
    sentence_negs = find_negation_words(sentence)
    if sentence_negs:
        if support_checker is None:
            item_negs = find_negation_words(item.text)
            if not item_negs:
                final_status = "unclear"
                warning = _default_negation_fallback(sentence_negs)
        else:
            try:
                check = support_checker(sentence, item.text)
                if not check.supported:
                    final_status = "unclear"
                    reason = check.reason.strip() if check.reason else ""
                    warning = reason or _default_negation_fallback(sentence_negs)
            except Exception:
                final_status = "unclear"
                warning = _default_negation_fallback(sentence_negs)

    if final_status == "confirmed" and _is_conditional_on_agreement(item.text, sentence or item.quote):
        final_status = "unclear"
        question = question or f"This depends on your agreement. Should we confirm: {item.text}?"
    elif final_status == "confirmed" and _has_amount_without_currency(item.text, item.quote):
        final_status = "unclear"
        question = question or "Which currency is this amount in?"
    elif final_status == "confirmed" and _is_date_without_concrete_date(item.category, item.text, item.quote):
        final_status = "unclear"
        question = question or "What exact date do you need this by?"

    return final_status, warning, question


def verify_and_validate_items(
    original_message: str,
    llm_items: list[LLMItem],
    support_checker: Callable[[str, str], NegationCheckResult] | None = None,
    include_missing_backstop: bool = True,
) -> tuple[list[ExtractedItem], list[RejectedItem]]:
    verified_items: list[ExtractedItem] = []
    rejected_items: list[RejectedItem] = []
    seen_keys: set[tuple[str, ...]] = set()

    for item in llm_items:
        if item.status == "missing":
            key = _dedupe_key(item.category, "missing", "To be confirmed", "")
            if key in seen_keys:
                continue
            seen_keys.add(key)
            verified_items.append(
                ExtractedItem(
                    category=item.category,
                    text="To be confirmed",
                    status="missing",
                    quote="",
                    warning=None,
                    question=item.question,
                )
            )
            continue

        if not quote_exists_in_message(original_message, item.quote):
            rejected_items.append(
                RejectedItem(
                    text=item.text,
                    quote=item.quote,
                    reason="Quote does not exist verbatim in the original message.",
                )
            )
            continue

        final_status, warning, question = _evaluate_confirmed_item(
            original_message,
            item,
            support_checker=support_checker,
        )

        key = _dedupe_key(item.category, final_status, item.text, item.quote)
        if key in seen_keys:
            continue

        duplicate_index = next(
            (
                idx
                for idx, existing in enumerate(verified_items)
                if _is_near_duplicate(existing, final_status, item.category, item.text, item.quote)
            ),
            None,
        )
        if duplicate_index is not None:
            existing = verified_items[duplicate_index]
            if not existing.question and question:
                verified_items[duplicate_index] = existing.model_copy(update={"question": question})
            continue

        seen_keys.add(key)

        verified_items.append(
            ExtractedItem(
                category=item.category,
                text=item.text,
                status=final_status,
                quote=item.quote,
                warning=warning,
                question=question,
            )
        )

    if include_missing_backstop:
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


def validate_conflict_items(
    new_message: str,
    conflicts: list[ConflictItem],
    support_checker: Callable[[str, str], NegationCheckResult] | None = None,
) -> list[ConflictItem]:
    validated: list[ConflictItem] = []
    for conflict in conflicts:
        new_item = conflict.new_item
        if new_item.status == "missing":
            validated.append(conflict)
            continue
        if not quote_exists_in_message(new_message, new_item.quote):
            continue
        final_status, _warning, question = _evaluate_confirmed_item(
            new_message,
            new_item,
            support_checker=support_checker,
        )
        updated_new = new_item.model_copy(
            update={"status": final_status, "question": question}
        )
        validated.append(ConflictItem(old_item=conflict.old_item, new_item=updated_new))
    return validated
