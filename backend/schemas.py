from typing import Any, Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator

MAX_MESSAGE_LENGTH = 5000

Category = Literal[
    "deliverable",
    "pages",
    "feature",
    "constraint",
    "date",
    "responsibility",
    "content",
    "definition_of_done",
]

LLMStatus = Literal["confirmed", "unclear", "missing"]
Status = Literal["confirmed", "unclear", "missing", "answered"]

QUOTE_NOT_FOUND_WARNING = "Source quote not found, please check."


class ExtractRequest(BaseModel):
    message: str = Field(..., description="Raw client project request text.")

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Message cannot be empty.")
        if len(value) > MAX_MESSAGE_LENGTH:
            raise ValueError(
                f"Message is too long ({len(value)} characters). Maximum allowed is {MAX_MESSAGE_LENGTH}."
            )
        return value


class LLMItem(BaseModel):
    category: Category = Field(
        description=(
            "One of: deliverable, pages, feature, constraint, date, "
            "responsibility, content, definition_of_done. "
            "Stated page counts or page names go in 'pages'. "
            "Style words like 'simple' or 'modern' go in 'constraint', not 'feature'."
        )
    )
    text: str = Field(
        description=(
            "One single concise fact or decision stated by the client. "
            "Must be exactly 'To be confirmed' when status is 'missing'."
        )
    )
    status: LLMStatus = Field(
        description="One of: confirmed, unclear, missing. Never return 'answered'."
    )
    quote: str = Field(
        description=(
            "Exact quote copied word for word from the client message for confirmed "
            "and unclear items. Must be '' (empty string) when status is 'missing'."
        )
    )
    question: Optional[str] = Field(
        default=None,
        description=(
            "For 'unclear' or 'missing' items, one short plain-language question for the client, "
            "ordered most blocking first. Null or empty for 'confirmed' items."
        ),
    )

    @model_validator(mode="after")
    def validate_status_rules(self) -> "LLMItem":
        if self.status in ("confirmed", "unclear") and not self.quote.strip():
            raise ValueError(
                f"Items with status '{self.status}' must include an exact quote."
            )
        if self.status == "missing":
            if self.quote != "":
                raise ValueError("Missing items must have an empty quote.")
            if self.text != "To be confirmed":
                raise ValueError("Missing items must have text 'To be confirmed'.")
        return self


class RawLLMItem(BaseModel):
    category: str = ""
    text: str = ""
    status: str = ""
    quote: str = ""
    warning: Optional[str] = None
    question: Optional[str] = None


class LLMExtractResult(BaseModel):
    items: list[LLMItem] = Field(
        description="List of extracted requirement items grounded in the client message."
    )


class NegationCheckResult(BaseModel):
    supported: bool = Field(
        description="True if the quoted sentence genuinely supports the extracted statement without flipping its meaning."
    )
    reason: str = Field(
        description="Short plain-language reason explaining whether the quote supports the statement."
    )


class ExtractedItem(BaseModel):
    category: Category
    text: str
    status: Status
    quote: str = ""
    answer: Optional[str] = None
    warning: Optional[str] = None
    question: Optional[str] = None

    @model_validator(mode="after")
    def validate_status_rules(self) -> "ExtractedItem":
        if self.status == "confirmed" and not self.quote.strip():
            raise ValueError(
                "Items with status 'confirmed' must include an exact quote."
            )
        if self.status == "unclear" and not self.quote.strip() and not (self.warning and self.warning.strip()):
            raise ValueError(
                "Items with status 'unclear' must include an exact quote or warning."
            )
        if self.status == "missing":
            if self.quote != "":
                raise ValueError("Missing items must have an empty quote.")
            if self.text != "To be confirmed":
                raise ValueError("Missing items must have text 'To be confirmed'.")
        if self.status == "answered":
            clean_answer = (self.answer or self.text or "").strip()
            if not clean_answer:
                raise ValueError("Answered items must include a non-empty answer.")
            self.answer = clean_answer
            self.text = clean_answer
            self.quote = ""
        return self


class RejectedItem(BaseModel):
    text: str
    quote: str
    reason: str


class ExtractResponse(BaseModel):
    original_message: str
    items: list[ExtractedItem]
    rejected: list[RejectedItem]


class CompareRequest(BaseModel):
    saved_items: list[dict[str, Any]]
    new_message: str

    @field_validator("new_message")
    @classmethod
    def validate_new_message(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("New message cannot be empty.")
        if len(value) > MAX_MESSAGE_LENGTH:
            raise ValueError(
                f"Message is too long ({len(value)} characters). Maximum allowed is {MAX_MESSAGE_LENGTH}."
            )
        return value


class ConflictItem(BaseModel):
    old_item: ExtractedItem
    new_item: ExtractedItem


class LLMConflictSchema(BaseModel):
    old_item: LLMItem
    new_item: LLMItem


class LLMCompareResult(BaseModel):
    added_items: list[LLMItem]
    conflicts: list[LLMConflictSchema]


class CompareResponse(BaseModel):
    new_message: str
    added_items: list[ExtractedItem]
    conflicts: list[ConflictItem]
