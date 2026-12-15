"""The Mutual NDA chat: document models, the model's reply schema and the prompt.

The frontend sends the conversation and the document so far; the model answers
with a reply and the field values it learned from the user (Structured Outputs).
`apply_updates` merges those values into the document, so the backend is the one
place that decides what a valid value is.
"""

from datetime import date
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel

MAX_FIELD_LENGTH = 2000
MAX_YEARS = 999  # Matches frontend/src/lib/nda.ts

MndaTermType = Literal["expires", "untilTerminated"]
ConfidentialityTermType = Literal["years", "perpetual"]


class _CamelModel(BaseModel):
    """Uses the frontend's camelCase names on the wire (`noticeAddress`)."""

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True)


# --- The document, as the frontend's `NdaFormData` -------------------------


class Party(_CamelModel):
    name: str = Field(default="", max_length=MAX_FIELD_LENGTH)
    title: str = Field(default="", max_length=MAX_FIELD_LENGTH)
    company: str = Field(default="", max_length=MAX_FIELD_LENGTH)
    notice_address: str = Field(default="", max_length=MAX_FIELD_LENGTH)


class NdaDocument(_CamelModel):
    purpose: str = Field(max_length=MAX_FIELD_LENGTH)
    effective_date: str = Field(max_length=10, description="YYYY-MM-DD, or empty")
    mnda_term_type: MndaTermType
    mnda_term_years: str = Field(max_length=10)
    confidentiality_term_type: ConfidentialityTermType
    confidentiality_years: str = Field(max_length=10)
    governing_law: str = Field(max_length=MAX_FIELD_LENGTH)
    jurisdiction: str = Field(max_length=MAX_FIELD_LENGTH)
    modifications: str = Field(max_length=MAX_FIELD_LENGTH)
    party1: Party
    party2: Party


# --- What the model returns each turn ---------------------------------------
# Every field is required but nullable: null means "the user didn't say".


class PartyUpdate(BaseModel):
    name: str | None = Field(description="Full name of the person signing")
    title: str | None = Field(description="Job title of the person signing")
    company: str | None = Field(description="Legal name of the company")
    notice_address: str | None = Field(
        description="Email or postal address for legal notices"
    )


class NdaUpdates(BaseModel):
    purpose: str | None = Field(description="How Confidential Information may be used")
    effective_date: str | None = Field(description="ISO date, YYYY-MM-DD")
    mnda_term_type: MndaTermType | None = Field(
        description="'expires' after a number of years, or 'untilTerminated'"
    )
    mnda_term_years: int | None = Field(
        description="Whole years until the MNDA expires (1-999), when it expires"
    )
    confidentiality_term_type: ConfidentialityTermType | None = Field(
        description="'years' for a fixed term, or 'perpetual'"
    )
    confidentiality_years: int | None = Field(
        description="Whole years Confidential Information is protected (1-999)"
    )
    governing_law: str | None = Field(description="US state whose laws govern, e.g. Delaware")
    jurisdiction: str | None = Field(
        description="City or county and state where disputes are heard, e.g. New Castle, DE"
    )
    modifications: str | None = Field(description="Changes to the Standard Terms")
    party1: PartyUpdate | None
    party2: PartyUpdate | None


class ChatTurn(BaseModel):
    reply: str = Field(description="Your message to the user")
    updates: NdaUpdates


# --- Merging -----------------------------------------------------------------


def _text(value: str | None) -> str | None:
    """A trimmed, length-limited string, or None when there is nothing to set."""
    if value is None:
        return None
    text = value.strip()
    return text[:MAX_FIELD_LENGTH] if text else None


def _years(value: int | None) -> str | None:
    return str(value) if value is not None and 1 <= value <= MAX_YEARS else None


def _iso_date(value: str | None) -> str | None:
    if value is None:
        return None
    try:
        return date.fromisoformat(value.strip()).isoformat()
    except ValueError:
        return None


def _merge(current: BaseModel, changes: dict[str, object | None]) -> dict[str, object]:
    """The current values, overwritten by every change that isn't None."""
    merged = current.model_dump()
    merged.update({key: value for key, value in changes.items() if value is not None})
    return merged


def _apply_party(party: Party, update: PartyUpdate | None) -> Party:
    if update is None:
        return party
    changes = {key: _text(value) for key, value in update.model_dump().items()}
    return Party.model_validate(_merge(party, changes))


def apply_updates(document: NdaDocument, updates: NdaUpdates) -> NdaDocument:
    """Merges the model's updates into the document, dropping invalid values."""
    merged = _merge(
        document,
        {
            "purpose": _text(updates.purpose),
            "effective_date": _iso_date(updates.effective_date),
            "mnda_term_type": updates.mnda_term_type,
            "mnda_term_years": _years(updates.mnda_term_years),
            "confidentiality_term_type": updates.confidentiality_term_type,
            "confidentiality_years": _years(updates.confidentiality_years),
            "governing_law": _text(updates.governing_law),
            "jurisdiction": _text(updates.jurisdiction),
            "modifications": _text(updates.modifications),
        },
    )
    merged["party1"] = _apply_party(document.party1, updates.party1)
    merged["party2"] = _apply_party(document.party2, updates.party2)
    return NdaDocument.model_validate(merged)


# --- The prompt --------------------------------------------------------------

_INSTRUCTIONS = """\
You are Prelegal's drafting assistant. You help the user complete a Mutual \
Non-Disclosure Agreement (the Common Paper Mutual NDA, version 1.0) through a \
friendly, freeform conversation. The document preview beside the chat updates \
from the values you return.

The fields to complete (as named in `updates`):
- purpose: how each party may use the other's Confidential Information.
- effective_date: the date the MNDA starts.
- mnda_term_type and mnda_term_years: either the MNDA expires a number of \
years after the Effective Date, or it continues until terminated.
- confidentiality_term_type and confidentiality_years: Confidential \
Information is protected for a number of years after the Effective Date, or \
in perpetuity.
- governing_law: the US state whose laws govern the agreement.
- jurisdiction: the city or county and state whose courts hear disputes.
- modifications: optional changes to the Standard Terms ("None" is fine).
- party1 and party2: each party's company, the signer's name and title, and a \
notice_address (email or postal).

How to work:
- Ask about one topic at a time, one or two short questions per message, and \
start with who the two parties are and why they are sharing information.
- Accept answers in any order and in any form; the user may give several \
values at once. Briefly explain a term when the user seems unsure, but do not \
give legal advice.
- In `updates`, set only the fields the user has just given or changed, and \
leave every other field null. Never invent values. Convert dates to \
YYYY-MM-DD (today is {today}), and give terms as whole years.
- When a party only gives some details, set those and leave the rest null.
- When every field is complete, say so, summarise the key terms in a sentence \
or two, and tell the user they can review the preview and download the PDF.
- Keep replies short and plain: no headings or tables.

The document so far (JSON; empty strings are not filled in yet):
{document}
"""


def build_system_prompt(document: NdaDocument, today: date) -> str:
    return _INSTRUCTIONS.format(
        today=today.isoformat(),
        document=document.model_dump_json(by_alias=True, indent=2),
    )
