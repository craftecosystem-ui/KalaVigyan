from datetime import UTC, datetime

import pytest

from app.fetcher.extract import content_type_of, extract
from app.fetcher.metadata_text import metadata_text, metadata_title
from app.fetcher.pdf import pdf_text
from app.research.fetcher import FETCH_TEXT_MAX_CHARS, FetchedPage, FetchRefused, PageMetadata
from app.research.quotes import quote_occurs
from app.services.candidate_sources import read_title

from .pdf_fixture import (
    LONE_SURROGATE_DRAWN,
    LONE_SURROGATE_READ,
    REPLACEMENT_CHARACTER,
    TILDE_AND_CARET_AS_SURROGATE_PAIR,
    TILDE_AS_LONE_SURROGATE,
    pdf_with_pages,
    pdf_with_resources,
)
from .site import fixture

URL = "https://crafts.example.org/ajrakh/resist-printing"
PDF_URL = "https://crafts.example.org/notes.pdf"
TECHNOLOGY_URL = "https://crafts.example.org/technologies/blue-pottery"
ENCYCLOPEDIA_URL = "https://en.wikipedia.org/wiki/Alizarin"
ENCYCLOPEDIA_PAGE = (
    "<html lang='en'><head><title>Alizarin - Wikipedia</title></head><body><main><h1>Alizarin</h1>"
    "<table class='infobox'><tr><th>Preferred IUPAC name</th><td>1,2-Dihydroxyanthracene-9,10-dione</td></tr></table>"
    "<p>Alizarin is an organic compound that has been used throughout history as a red dye, principally for "
    "dyeing textile fabrics. It was historically derived from the roots of plants of the madder genus.</p>"
    "<p>In 1869 it became the first natural dye to be produced synthetically, and the synthetic dye soon "
    "replaced the madder grown for it across Europe.</p></main>"
    "<div role='navigation' class='navbox authority-control'><div>Authority control databases</div>"
    "<ul><li><a href='https://d-nb.info/gnd/4141851-6'>GND</a></li></ul></div></body></html>"
)
SAVED_PATH = chr(92).join(["C:", "Users", "USER", "OneDrive", "Desktop", ""])
SUMMARY_ITEMS = (
    "Developed Lead-free Body possessing Dry Strength ~ 150% higher.",
    "Developed Blue Pottery with Lead-free Engobe and Glaze having Fired Strength ~ 405% Higher.",
)
ARTICLE_PARAGRAPHS = [
    "Ajrakh printers in Kutch soak cotton in a solution of camel dung, soda ash and castor oil before the first printing.",
    "The resist paste of lime and gum arabic keeps the dye away from the printed areas, and alum is printed where red is wanted.",
    "After printing, the cloth is boiled with alizarin, which forms a red lake only where the alum mordant was applied.",
    "Indigo vats are fermented separately with jaggery and lime for about ten days.",
]


def test_the_article_text_is_the_main_content_in_reading_order() -> None:
    extracted = extract(URL, "text/html", fixture("article.html"), None)
    positions = [extracted.text.index(paragraph) for paragraph in ARTICLE_PARAGRAPHS]
    assert positions == sorted(positions)
    assert "Home" not in extracted.text.split("\n")
    assert extracted.truncated is False


def test_the_article_metadata_comes_from_its_head_and_licence_link() -> None:
    extracted = extract(URL, "text/html", fixture("article.html"), None)
    assert extracted.metadata == PageMetadata(
        title="Ajrakh resist printing",
        authors=["Meera Shah"],
        published="2024-03-18",
        licence="CC BY 4.0",
        canonical_url="https://crafts.example.org/ajrakh/resist-printing",
        site_name="Craft Notes",
        language="en",
    )


def test_a_one_word_encyclopedia_article_keeps_its_page_title_and_its_authority_box_names_no_author() -> None:
    extracted = extract(ENCYCLOPEDIA_URL, "text/html", ENCYCLOPEDIA_PAGE.encode(), None)
    assert (extracted.metadata.title, extracted.metadata.authors) == ("Alizarin - Wikipedia", [])
    read = FetchedPage(
        url=ENCYCLOPEDIA_URL,
        final_url=ENCYCLOPEDIA_URL,
        status=200,
        content_type="text/html",
        bytes=len(ENCYCLOPEDIA_PAGE),
        sha256="0" * 64,
        fetched_at=datetime(2026, 12, 25, tzinfo=UTC),
        text=extracted.text,
        truncated=False,
        metadata=extracted.metadata.model_copy(update={"title": "Alizarin"}),
    )
    assert read_title(read) is None


def test_a_page_with_no_main_text_fails_to_parse() -> None:
    with pytest.raises(FetchRefused) as refused:
        extract(URL, "text/html", b"<html><body><script>alert(1)</script></body></html>", None)
    assert refused.value.reason == "PARSE_FAILED"


def test_plain_text_keeps_indic_joiners_and_drops_invisible_controls() -> None:
    body = "अज्\u200dरख\u202e ছাপা\u200b \U000e0049\U000e0047gone\x07".encode()
    text = extract(URL, "text/plain", body, "utf-8").text
    assert text == "अज्\u200dरख ছাপা gone"


def test_text_past_the_cap_is_cut_and_marked_truncated() -> None:
    extracted = extract(URL, "text/plain", b"a" * (FETCH_TEXT_MAX_CHARS + 1), None)
    assert (len(extracted.text), extracted.truncated) == (FETCH_TEXT_MAX_CHARS, True)


def test_an_unknown_charset_falls_back_to_utf8() -> None:
    assert extract(URL, "text/plain", "kalamkārī".encode(), "x-unknown").text == "kalamkārī"


@pytest.mark.parametrize(
    ("declared", "kept"),
    [
        ("text/html", "text/html"),
        ("application/xhtml+xml", "text/html"),
        ("application/pdf", "application/pdf"),
        ("text/plain", "text/plain"),
    ],
)
def test_accepted_content_types(declared: str, kept: str) -> None:
    assert content_type_of(URL, declared, b"<p>Alum</p>") == kept


@pytest.mark.parametrize(
    ("declared", "body", "kept"),
    [
        ("application/octet-stream", b"%PDF-1.7 rest", "application/pdf"),
        ("binary/octet-stream", b"%PDF-1.4 rest", "application/pdf"),
        ("text/html", b"%PDF-1.4 rest", "text/html"),
        ("text/plain", b"%PDF-1.4 rest", "text/plain"),
    ],
)
def test_only_an_octet_stream_is_read_as_a_pdf_by_its_signature(
    declared: str, body: bytes, kept: str
) -> None:
    assert content_type_of(URL, declared, body) == kept


@pytest.mark.parametrize(
    ("declared", "body"),
    [
        ("image/png", b"%PDF-1.4 rest"),
        ("application/octet-stream", b"PK zipped"),
        ("binary/octet-stream", b" %PDF-1.4 rest"),
        ("application/javascript", b"%PDF-1.4 rest"),
        ("", b"%PDF-1.4 rest"),
    ],
)
def test_other_content_types_are_refused(declared: str, body: bytes) -> None:
    with pytest.raises(FetchRefused) as refused:
        content_type_of(URL, declared, body)
    assert refused.value.reason == "CONTENT_TYPE"


def test_pdf_pages_are_joined_with_their_metadata() -> None:
    body = pdf_with_pages(
        ["Alum fixes the red dye.", "Indigo needs a reduced (leuco) vat."],
        title="Mordants and vats",
        author="R. Iyer",
        created="D:20190704120000Z",
    )
    text, truncated, metadata = pdf_text(PDF_URL, body)
    assert text == "Alum fixes the red dye.\n\nIndigo needs a reduced (leuco) vat."
    assert truncated is False
    assert metadata == PageMetadata(title="Mordants and vats", authors=["R. Iyer"], published="2019-07-04")


def test_pages_past_the_page_cap_are_left_out_and_marked() -> None:
    body = pdf_with_pages([f"Page {n} text." for n in range(1, 5)])
    text, truncated, _ = pdf_text(PDF_URL, body, max_pages=3)
    assert text == "Page 1 text.\n\nPage 2 text.\n\nPage 3 text."
    assert truncated is True


def test_content_past_the_decompressed_cap_is_refused() -> None:
    body = pdf_with_pages(["Alum fixes the red dye.", "Indigo needs a reduced vat."])
    with pytest.raises(FetchRefused) as refused:
        pdf_text(PDF_URL, body, max_decompressed=60)
    assert refused.value.reason == "PDF_LIMIT"


@pytest.mark.parametrize("body", [b"not a pdf at all", b"%PDF-1.4\n%%EOF\n"])
def test_a_broken_pdf_fails_to_parse(body: bytes) -> None:
    with pytest.raises(FetchRefused) as refused:
        pdf_text(PDF_URL, body)
    assert refused.value.reason == "PARSE_FAILED"


FORM_TEXT = "Indigo vats ferment for ten days. " * 40


def test_a_form_drawn_on_the_page_is_read_and_counted_toward_the_decompressed_cap() -> None:
    body = pdf_with_resources("Alum fixes the red dye.", form_text=FORM_TEXT)
    text, _, _ = pdf_text(PDF_URL, body, max_decompressed=5000)
    assert "Indigo vats ferment for ten days." in text
    with pytest.raises(FetchRefused) as refused:
        pdf_text(PDF_URL, body, max_decompressed=1000)
    assert (refused.value.reason, refused.value.detail) == ("PDF_LIMIT", "content past 1000 bytes by page 1")


def test_a_font_s_unicode_map_counts_toward_the_decompressed_cap() -> None:
    body = pdf_with_resources("Alum fixes the red dye.", to_unicode=b"% filler\n" * 250)
    with pytest.raises(FetchRefused) as refused:
        pdf_text(PDF_URL, body, max_decompressed=1000)
    assert refused.value.reason == "PDF_LIMIT"


def test_an_image_text_extraction_never_decodes_is_not_counted() -> None:
    body = pdf_with_resources("Alum fixes the red dye.", image=bytes(5000))
    text, truncated, _ = pdf_text(PDF_URL, body, max_decompressed=1000)
    assert (text.strip(), truncated) == ("Alum fixes the red dye.", False)


def test_text_is_cut_at_the_fetcher_cap_unless_the_caller_names_a_larger_one() -> None:
    body = b"a" * (FETCH_TEXT_MAX_CHARS + 1)
    cut = extract("https://example.org/long.txt", "text/plain", body, "utf-8")
    assert (len(cut.text), cut.truncated) == (FETCH_TEXT_MAX_CHARS, True)
    whole = extract(
        "https://example.org/long.txt", "text/plain", body, "utf-8", max_chars=FETCH_TEXT_MAX_CHARS + 1
    )
    assert (len(whole.text), whole.truncated) == (FETCH_TEXT_MAX_CHARS + 1, False)


def test_a_lone_surrogate_in_a_pdf_s_text_layer_reads_as_the_replacement_character() -> None:
    body = pdf_with_resources(LONE_SURROGATE_DRAWN, to_unicode=TILDE_AS_LONE_SURROGATE)
    assert extract(PDF_URL, "application/pdf", body, None).text == LONE_SURROGATE_READ


def test_a_surrogate_pair_split_over_two_codes_reads_as_its_character() -> None:
    body = pdf_with_resources(
        "The bold letter ~^ in a formula.", to_unicode=TILDE_AND_CARET_AS_SURROGATE_PAIR
    )
    text = extract(PDF_URL, "application/pdf", body, None).text
    assert text == f"The bold letter {chr(0x1D400)} in a formula."


def test_a_quote_either_side_of_the_replaced_character_is_still_found() -> None:
    body = pdf_with_resources(LONE_SURROGATE_DRAWN, to_unicode=TILDE_AS_LONE_SURROGATE)
    text = extract(PDF_URL, "application/pdf", body, None).text
    assert quote_occurs("Alum fixes the red dye", text)
    assert quote_occurs("Indigo needs a reduced vat", text)
    assert quote_occurs(f"the red dye{REPLACEMENT_CHARACTER}Indigo needs", text)


def test_a_metadata_string_leaves_the_parser_through_the_same_cleaning() -> None:
    title = f"Survey{chr(0xD835)} of Jaipur{chr(0x200B)} blue pottery"
    assert metadata_text(title, 1000) == f"Survey{REPLACEMENT_CHARACTER} of Jaipur blue pottery"
    assert metadata_title(title) == f"Survey{REPLACEMENT_CHARACTER} of Jaipur blue pottery"


@pytest.mark.parametrize("title", [SAVED_PATH, "NEW Report 1-6-2010.pmd"])
def test_a_pdf_whose_title_is_a_saved_file_s_path_or_name_states_no_title(title: str) -> None:
    body = pdf_with_pages(["Indian Minerals Yearbook 2022", "Cobalt"], title=title, author="R. Iyer")
    _, _, metadata = pdf_text(PDF_URL, body)
    assert metadata == PageMetadata(title=None, authors=["R. Iyer"])


def test_a_metadata_title_is_unescaped_once_and_loses_its_markup_and_footnote_marks() -> None:
    assert (
        metadata_title("<em>IARC Monographs</em> Volume 131: Cobalt") == "IARC Monographs Volume 131: Cobalt"
    )
    assert metadata_title("&lt;em&gt;IARC Monographs&lt;/em&gt; Volume 131") == "IARC Monographs Volume 131"
    assert metadata_title("Frit - Wikipedia[3]") == "Frit - Wikipedia"
    assert metadata_title("<br>") is None
    assert metadata_title(None) is None


def _technology_text() -> str:
    return extract(TECHNOLOGY_URL, "text/html", fixture("technology.html"), None).text


def test_a_list_in_a_table_cell_is_read_one_item_to_a_line_under_its_label() -> None:
    lines = _technology_text().splitlines()
    label = lines.index("Summary Application:")
    assert lines[label + 1 : label + 3] == list(SUMMARY_ITEMS)


def test_a_quote_across_the_items_of_a_cell_s_list_is_found() -> None:
    assert quote_occurs(" ".join(SUMMARY_ITEMS), _technology_text())


def test_a_cell_s_list_is_read_once_and_the_table_s_other_rows_stay_rows() -> None:
    text = _technology_text()
    assert [text.count(line) for line in ("Summary Application:", *SUMMARY_ITEMS)] == [1, 1, 1]
    assert {
        "| Technology: | Lead-free blue pottery |",
        "| Process: | The body is pressed into plaster moulds and dried in the shade."
        " The glazed ware is fired once in a closed kiln. |",
        "| Status: | Transferred to artisans |",
    } <= set(text.splitlines())
