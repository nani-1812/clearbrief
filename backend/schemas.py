from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator

MAX_MESSAGE_LENGTH = 5000

Category = Literal[
    "deliverable",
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


class ExtractedItem(BaseModel):
    category: Category
    text: str
    status: Status
    quote: str
    warning: Optional[str] = None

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
