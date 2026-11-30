"""Schema-level validation tests (no DB required)."""
from datetime import date

import pytest
from pydantic import ValidationError

from app.schemas.entry import EntryCreate, EvidenceLinkSchema
from app.schemas.review import ReviewCreate


class TestEntrySchema:
    def test_valid_minimal(self):
        e = EntryCreate(title="Test", start_date=date(2026, 1, 1))
        assert e.title == "Test"

    def test_title_whitespace_trimmed(self):
        e = EntryCreate(title="  Hello  ", start_date=date(2026, 1, 1))
        assert e.title == "Hello"

    def test_blank_title_raises(self):
        with pytest.raises(ValidationError):
            EntryCreate(title="   ", start_date=date(2026, 1, 1))

    def test_end_before_start_raises(self):
        with pytest.raises(ValidationError):
            EntryCreate(
                title="T", start_date=date(2026, 6, 10), end_date=date(2026, 6, 1)
            )

    def test_skills_trimmed(self):
        e = EntryCreate(
            title="T",
            start_date=date(2026, 1, 1),
            skills=[" Python ", "FastAPI", ""],
        )
        assert e.skills == ["Python", "FastAPI"]

    def test_evidence_max_10(self):
        with pytest.raises(ValidationError):
            EntryCreate(
                title="T",
                start_date=date(2026, 1, 1),
                evidence_links=[
                    {"label": f"L{i}", "url": f"https://example.com/{i}"}
                    for i in range(11)
                ],
            )

    def test_project_trimmed(self):
        e = EntryCreate(
            title="T", start_date=date(2026, 1, 1), project="  Apollo  "
        )
        assert e.project == "Apollo"

    def test_project_blank_becomes_none(self):
        e = EntryCreate(title="T", start_date=date(2026, 1, 1), project="   ")
        assert e.project is None


class TestEvidenceLinkSchema:
    def test_valid_link(self):
        lnk = EvidenceLinkSchema(label="PR", url="https://github.com/pr/1")
        assert lnk.label == "PR"

    def test_http_rejected(self):
        with pytest.raises(ValidationError):
            EvidenceLinkSchema(label="PR", url="http://github.com/pr/1")

    def test_blank_label_rejected(self):
        with pytest.raises(ValidationError):
            EvidenceLinkSchema(label="  ", url="https://github.com/pr/1")


class TestReviewSchema:
    def test_valid_weekly(self):
        r = ReviewCreate(
            review_type="weekly",
            period_start=date(2026, 1, 6),
            period_end=date(2026, 1, 12),
        )
        assert r.review_type == "weekly"

    def test_invalid_type(self):
        with pytest.raises(ValidationError):
            ReviewCreate(
                review_type="daily",
                period_start=date(2026, 1, 6),
                period_end=date(2026, 1, 12),
            )

    def test_period_end_before_start_raises(self):
        with pytest.raises(ValidationError):
            ReviewCreate(
                review_type="weekly",
                period_start=date(2026, 1, 12),
                period_end=date(2026, 1, 6),
            )
