from datetime import date

import pytest

from app.nda_chat import (
    MAX_FIELD_LENGTH,
    NdaDocument,
    PartyUpdate,
    apply_updates,
    build_system_prompt,
)
from tests.chat_helpers import document_json, no_updates, party_update


@pytest.fixture
def document() -> NdaDocument:
    return NdaDocument.model_validate(document_json())


def test_document_reads_and_writes_camel_case(document: NdaDocument) -> None:
    assert document.effective_date == "2026-12-12"
    assert document.model_dump(by_alias=True) == document_json()


def test_no_updates_leaves_the_document_unchanged(document: NdaDocument) -> None:
    assert apply_updates(document, no_updates()) == document


def test_text_fields_are_set_and_trimmed(document: NdaDocument) -> None:
    updated = apply_updates(
        document,
        no_updates(governing_law="  Delaware ", jurisdiction="New Castle, DE", purpose="A pilot"),
    )
    assert updated.governing_law == "Delaware"
    assert updated.jurisdiction == "New Castle, DE"
    assert updated.purpose == "A pilot"


def test_blank_text_does_not_clear_a_field(document: NdaDocument) -> None:
    filled = apply_updates(document, no_updates(governing_law="Delaware"))
    assert apply_updates(filled, no_updates(governing_law="   ")).governing_law == "Delaware"


def test_long_text_is_cut_to_the_field_limit(document: NdaDocument) -> None:
    updated = apply_updates(document, no_updates(modifications="x" * (MAX_FIELD_LENGTH + 50)))
    assert len(updated.modifications) == MAX_FIELD_LENGTH


def test_terms_and_years(document: NdaDocument) -> None:
    updated = apply_updates(
        document,
        no_updates(
            mnda_term_type="untilTerminated",
            confidentiality_term_type="years",
            confidentiality_years=5,
        ),
    )
    assert updated.mnda_term_type == "untilTerminated"
    assert updated.mnda_term_years == "1"
    assert updated.confidentiality_years == "5"


@pytest.mark.parametrize("years", [0, -1, 1000])
def test_out_of_range_years_are_ignored(document: NdaDocument, years: int) -> None:
    assert apply_updates(document, no_updates(mnda_term_years=years)).mnda_term_years == "1"


@pytest.mark.parametrize(
    ("value", "expected"),
    [("2027-01-15", "2027-01-15"), (" 2027-01-15 ", "2027-01-15"), ("2027-02-30", "2026-12-12"),
     ("January 15", "2026-12-12")],
)
def test_effective_date_must_be_an_iso_date(
    document: NdaDocument, value: str, expected: str
) -> None:
    assert apply_updates(document, no_updates(effective_date=value)).effective_date == expected


def test_party_updates_keep_the_details_not_mentioned(document: NdaDocument) -> None:
    first = apply_updates(
        document,
        no_updates(
            party1=PartyUpdate(name="Ada Lovelace", title="CEO", company="Acme Inc.",
                               notice_address="ada@acme.test"),
        ),
    )
    second = apply_updates(
        first,
        no_updates(party1=party_update(title="CTO")),
    )
    assert second.party1.model_dump() == {
        "name": "Ada Lovelace",
        "title": "CTO",
        "company": "Acme Inc.",
        "notice_address": "ada@acme.test",
    }
    assert second.party2 == document.party2


def test_system_prompt_includes_the_document_and_today(document: NdaDocument) -> None:
    filled = apply_updates(document, no_updates(governing_law="Delaware"))
    prompt = build_system_prompt(filled, date(2026, 12, 12))
    assert "today is 2026-12-12" in prompt
    assert '"governingLaw": "Delaware"' in prompt
    assert "Mutual" in prompt
