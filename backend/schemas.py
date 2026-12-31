from typing import Literal, Optional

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

Status = Literal["confirmed", "unclear", "missing"]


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
    status: Status = Field(
        description="One of: confirmed, unclear, missing."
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
    quote: str
    warning: Optional[str] = None
    question: Optional[str] = None

    @model_validator(mode="after")
    def validate_status_rules(self) -> "ExtractedItem":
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


class RejectedItem(BaseModel):
    text: str
    quote: str
    reason: str


class ExtractResponse(BaseModel):
    original_message: str
    items: list[ExtractedItem]
    rejected: list[RejectedItem]


class CompareRequest(BaseModel):
    saved_items: list[ExtractedItem]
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
    new_item: LLMItem


class LLMCompareResult(BaseModel):
    added_items: list[LLMItem]
    conflicts: list[ConflictItem]


class CompareResponse(BaseModel):
    new_message: str
    added_items: list[ExtractedItem]
    conflicts: list[ConflictItem]
