from __future__ import annotations

from pathlib import Path

import pytest

from plain_check import check
from plain_check.page import page_of
from plain_check.settled import Settled, proved, settled_in
from plain_check.words import sentences, spoken

OLD = "The vat is fed with dates and lime for nine days."
SLUG = "a-craft"


def left(
    monkeypatch: pytest.MonkeyPatch, folder: Path, page: str, rows: list[list], settled: str = ""
) -> list[str]:
    monkeypatch.setattr(check, "OLD", folder)
    monkeypatch.setattr(check, "SETTLED", folder)
    check.write_old(SLUG, rows)
    (folder / f"{SLUG}.tsv").write_text(settled, encoding="utf-8")
    return check.unsettled(SLUG, page_of(page))


@pytest.mark.parametrize(
    ("page", "found"),
    [
        (f"<p>{OLD}</p>", 0),
        ('<p>The vat is <b>fed</b><sup class="cite">4</sup> with dates and lime for nine days.</p>', 0),
        ("<p>For nine days the vat is fed with lime and dates.</p>", 0),
        ("<p>The vat is fed with dates and lime for ten days.</p>", 1),
        ("<p>The cloth is washed in running water.</p>", 1),
        (f"<p>Nothing here.</p><script>say('{OLD}')</script>", 0),
    ],
)
def test_an_old_sentence_is_told_in_its_words_or_in_like_words_with_its_numbers(
    monkeypatch, tmp_path, page, found
):
    assert len(left(monkeypatch, tmp_path, page, [[OLD, "version 1"]])) == found


def test_a_row_kept_for_the_hand_is_not_excused_by_like_words(monkeypatch, tmp_path):
    page = "<p>For nine days the vat is fed with lime and dates.</p>"
    assert len(left(monkeypatch, tmp_path, page, [[OLD, "version 1", 1]])) == 1
    settled = f"here\t{OLD}\tFor nine days the vat is fed\n"
    assert left(monkeypatch, tmp_path, page, [[OLD, "version 1", 1]], settled) == []


def test_a_proof_must_stand_on_the_page_unless_the_sentence_is_out():
    page = page_of("<p>The vat is fed with sugar.</p>")
    assert proved(Settled("back", OLD, "the vat is fed with sugar"), page)
    assert not proved(Settled("here", OLD, "chapter 3 says so"), page)
    assert proved(Settled("out", OLD, "the source says ten days"), page)


def test_a_proof_of_several_parts_needs_each_part_and_no_lone_word_from_a_sentence():
    page = page_of("<p>The vat is fed with sugar.</p><td>Nine days</td><p>Lime is slaked first.</p>")
    assert proved(Settled("back", OLD, "the vat is fed / nine days"), page)
    assert not proved(Settled("back", OLD, "the vat is fed / slaked"), page)
    assert not proved(Settled("back", OLD, "the vat is fed / with dates and lime"), page)


def test_a_label_needs_each_of_its_words_somewhere_on_the_page(monkeypatch, tmp_path):
    page = "<p>The vat is fed.</p><p>Nine days pass.</p>"
    assert left(monkeypatch, tmp_path, page, [["Vat, nine days", "version 1", check.LABEL]]) == []
    assert len(left(monkeypatch, tmp_path, page, [["Vat, ten days", "version 1", check.LABEL]])) == 1


def test_a_line_without_a_known_verdict_or_a_proof_settles_nothing(tmp_path):
    path = tmp_path / "x.tsv"
    path.write_text("here\tone\t\nmaybe\ttwo\twords\nout\tthree\twrong\n", encoding="utf-8")
    assert list(settled_in(path)) == ["three"]


def test_collecting_adds_each_new_sentence_once(monkeypatch, tmp_path):
    monkeypatch.setattr(check, "OLD", tmp_path)
    page = f"<p>{OLD}</p><p>{OLD}</p><p>The cloth is washed in running water.</p>"
    assert check.collected(SLUG, page, "version 2") == 2
    assert check.collected(SLUG, page, "version 3") == 2
    assert {row[1] for row in check.old_sentences(SLUG)} == {"version 2"}


@pytest.mark.parametrize(
    ("text", "said"),
    [
        ("Held (p < 0.05) in every bath and (r > 0.9) in none.", "held p 0 05 in every bath and r 0 9 in none"),
        ("Below <5 mg it stays pale. Above >9 mg it darkens.", "below 5 mg it stays pale above 9 mg it darkens"),
        ("The vat is <b>fed</b> with<br/>dates.<!-- lime -->", "the vat is fed with dates"),
    ],
)
def test_a_smaller_than_sign_is_no_tag_and_takes_no_words_with_it(text, said):
    assert spoken(text) == said


def test_a_drawn_sentence_between_a_smaller_and_a_greater_sign_is_found(monkeypatch, tmp_path):
    page = f"<p>Nothing here.</p><script>if (a < 3) say('{OLD}'); if (b > 4) stop()</script>"
    assert left(monkeypatch, tmp_path, page, [[OLD, "version 1"]]) == []
    assert sentences(f"Dose < 3 g. {OLD} Dose > 9 g.") == [OLD]
