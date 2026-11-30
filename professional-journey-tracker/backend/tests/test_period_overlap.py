"""
Tests for period-overlap logic used in appraisal / review logic.

An entry overlaps a period if:
  entry.start_date <= period_end AND coalesce(entry.end_date, entry.start_date) >= period_start
"""
from datetime import date

import pytest


def overlaps(
    entry_start: date,
    entry_end: date | None,
    period_start: date,
    period_end: date,
) -> bool:
    """Pure-Python mirror of the SQL overlap condition for unit testing."""
    effective_end = entry_end if entry_end is not None else entry_start
    return entry_start <= period_end and effective_end >= period_start


class TestOverlapLogic:
    def test_single_day_inside_period(self):
        assert overlaps(date(2026, 3, 15), None, date(2026, 3, 1), date(2026, 3, 31))

    def test_single_day_on_period_start(self):
        assert overlaps(date(2026, 3, 1), None, date(2026, 3, 1), date(2026, 3, 31))

    def test_single_day_on_period_end(self):
        assert overlaps(date(2026, 3, 31), None, date(2026, 3, 1), date(2026, 3, 31))

    def test_single_day_before_period(self):
        assert not overlaps(date(2026, 2, 28), None, date(2026, 3, 1), date(2026, 3, 31))

    def test_single_day_after_period(self):
        assert not overlaps(date(2026, 4, 1), None, date(2026, 3, 1), date(2026, 3, 31))

    def test_range_fully_inside_period(self):
        assert overlaps(
            date(2026, 3, 5), date(2026, 3, 20), date(2026, 3, 1), date(2026, 3, 31)
        )

    def test_range_spanning_entire_period(self):
        assert overlaps(
            date(2026, 2, 1), date(2026, 4, 30), date(2026, 3, 1), date(2026, 3, 31)
        )

    def test_range_starting_before_period(self):
        assert overlaps(
            date(2026, 2, 15), date(2026, 3, 10), date(2026, 3, 1), date(2026, 3, 31)
        )

    def test_range_ending_after_period(self):
        assert overlaps(
            date(2026, 3, 20), date(2026, 4, 10), date(2026, 3, 1), date(2026, 3, 31)
        )

    def test_range_completely_before_period(self):
        assert not overlaps(
            date(2026, 1, 1), date(2026, 2, 28), date(2026, 3, 1), date(2026, 3, 31)
        )

    def test_range_completely_after_period(self):
        assert not overlaps(
            date(2026, 4, 1), date(2026, 5, 31), date(2026, 3, 1), date(2026, 3, 31)
        )

    def test_range_touching_period_end(self):
        """Entry ending exactly on period end — should overlap."""
        assert overlaps(
            date(2026, 3, 31), date(2026, 4, 5), date(2026, 3, 1), date(2026, 3, 31)
        )

    def test_range_touching_period_start(self):
        """Entry starting exactly on period start — should overlap."""
        assert overlaps(
            date(2026, 2, 15), date(2026, 3, 1), date(2026, 3, 1), date(2026, 3, 31)
        )

    # ── Half-yearly / annual period tests ─────────────────────────────────────

    def test_half_yearly_jan_jun(self):
        """An entry in May should fall in Jan-Jun half-yearly period."""
        assert overlaps(
            date(2026, 5, 10), date(2026, 5, 20),
            date(2026, 1, 1), date(2026, 6, 30),
        )

    def test_half_yearly_jul_dec(self):
        assert overlaps(
            date(2026, 10, 1), None,
            date(2026, 7, 1), date(2026, 12, 31),
        )

    def test_annual_period(self):
        assert overlaps(
            date(2026, 12, 31), None,
            date(2026, 1, 1), date(2026, 12, 31),
        )
