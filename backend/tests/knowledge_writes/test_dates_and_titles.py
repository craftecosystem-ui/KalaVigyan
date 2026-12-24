import pytest

from app.research.candidate_gates import CitedSource, publication_figures, quote_gate, source_gate
from app.research.source_titles import first_heading, junk_title, misread_title, title_text, usable_title

STUDY_URL = "https://www.jeb.co.in/journal_issues/200701_jan07/paper_14.pdf"
METALS = (
    "A 2014 study says heavy metals from Sanganer's dyeing and printing wastewater decreased downstream through "
    "accumulation in soil and crops."
)
METALS_QUOTE = "the concentration of heavy metals decreased downstream due to accumulation in soil and crops"
STUDY_TEXT = f"Results show that {METALS_QUOTE} irrigated by the wastewater."
PAPER_TITLE = "Genotoxicity of textile dyes used in Sanganer"
BACKSLASH = chr(92)
SAVED_PATH = BACKSLASH.join(["C:", "Users", "USER", "OneDrive", "Desktop", ""])
DRIVE_PATHS = (
    SAVED_PATH,
    BACKSLASH.join(["E:", "minor mineral", "10. Fuller's E"]),
    BACKSLASH.join(["D:", "IMYB unit", "Final Review in pa"]),
)
LAYOUT_FILE = "NEW Report 1-6-2010.pmd"
IARC_TITLE = "IARC Monographs Volume 131: Cobalt, antimony compounds, and weapons-grade tungsten alloy"
CROOKES_TITLE = "A practical handbook of dyeing and calico-printing"
ARCHIVE_PAGE_TITLE = f'Full text of "{CROOKES_TITLE}"'
FRIT_SENTENCE = (
    "Archaeologists have found evidence of frit in Egypt, Mesopotamia, Europe, and the Mediterranean.[3] "
    "The definition of frit as a sintered material can be applied to these contexts.[4][5][6]"
)


def study(published: str | None, quotes: tuple[str, ...] = (METALS_QUOTE,)) -> CitedSource:
    return CitedSource(url=STUDY_URL, quotes=list(quotes), text=STUDY_TEXT, grade="A", published=published)


def test_a_year_that_is_the_cited_study_s_own_publication_year_passes_the_quotes_gate() -> None:
    outcome = quote_gate(METALS, [study("2014")])
    assert outcome.passed, outcome.reasons
    refused = quote_gate(METALS, [study(None)])
    assert (refused.passed, refused.reasons) == (
        False,
        ["2014 in the statement appears in none of its quotes"],
    )
    other_year = quote_gate(METALS.replace("2014", "2015"), [study("2014")])
    assert (other_year.passed, other_year.reasons) == (
        False,
        ["2015 in the statement appears in none of its quotes"],
    )


def test_a_full_publication_date_passes_as_the_statement_writes_it_and_no_other_number_does() -> None:
    assert publication_figures("2014-02-03") == {"2014", "03.02.2014", "3.02.2014", "03.2.2014", "3.2.2014"}
    assert publication_figures("2014-02") == {"2014"}
    assert publication_figures(None) == set()
    dated = "A study published online on 03.02.2014 found eleven polluted samples among 20 wells."
    outcome = quote_gate(dated, [study("2014-02-03")])
    assert (outcome.passed, outcome.reasons) == (False, ["20 in the statement appears in none of its quotes"])


@pytest.mark.parametrize(
    "title", ["aa.MDI", "paper_14.pdf", "Ajrakh", "Textile dyes", "  ", None, "J. Environ. Biol."]
)
def test_a_file_name_or_a_title_under_three_words_of_letters_is_no_title(title: str | None) -> None:
    assert junk_title(title)


def test_a_work_s_own_title_is_kept_and_a_junk_one_gives_way_in_order() -> None:
    assert not junk_title(PAPER_TITLE)
    assert not junk_title("Alizarin - Wikipedia")
    assert usable_title("aa.MDI", PAPER_TITLE, "Another heading of the paper") == PAPER_TITLE
    assert usable_title("aa.MDI", "Dyes", "Genotoxicity of Sanganer dyes") == "Genotoxicity of Sanganer dyes"
    assert usable_title("aa.MDI", None, None) is None
    text = "J. Environ. Biol. 28(1)\n\n Genotoxicity of textile dyes used in Sanganer \nAbstract"
    assert first_heading(text) == PAPER_TITLE


def test_a_source_that_names_no_title_of_its_own_is_refused_by_the_source_gate() -> None:
    untitled = CitedSource(url=STUDY_URL, quotes=[], grade="A", untitled="aa.MDI")
    outcome = source_gate(METALS, "GEOLOGY", [untitled])
    assert not outcome.passed
    assert outcome.reasons == [
        f"{STUDY_URL} names no title of its own (its file says 'aa.MDI'); give the work's title as the source's title"
    ]


@pytest.mark.parametrize(
    "title",
    [
        *DRIVE_PATHS,
        LAYOUT_FILE,
        "Survey of Jaipur potters.docx",
        "Blue pottery brochure FINAL.indd",
        f"<em>{IARC_TITLE[:16]}</em>{IARC_TITLE[16:]}",
        f"&lt;em&gt;{IARC_TITLE[:16]}&lt;/em&gt;{IARC_TITLE[16:]}",
        FRIT_SENTENCE,
        "Adi Shankaracharya writes in Soundarya Lahari:[23][unreliable source?]",
        ARCHIVE_PAGE_TITLE,
        "| Preferred IUPAC name 1,2-Dihydroxyanthracene-9,10-dione | |",
    ],
)
def test_a_path_a_layout_file_markup_or_a_footnote_mark_is_no_title(title: str) -> None:
    assert misread_title(title)
    assert junk_title(title)
    assert usable_title(title, PAPER_TITLE) == PAPER_TITLE


@pytest.mark.parametrize(
    "title",
    [
        PAPER_TITLE,
        "Short Title",
        "Synthesis of [60]fullerene glazes",
        "https://ibm.gov.in/files/Cobalt_2022.pdf",
    ],
)
def test_a_short_title_a_bracketed_word_or_an_address_is_not_misread(title: str) -> None:
    assert not misread_title(title)


def test_a_made_title_is_unescaped_once_and_loses_its_markup_and_footnote_marks() -> None:
    assert title_text(f"<em>{IARC_TITLE[:16]}</em>{IARC_TITLE[16:]}") == IARC_TITLE
    assert title_text(f"&lt;em&gt;{IARC_TITLE[:16]}&lt;/em&gt;{IARC_TITLE[16:]}") == IARC_TITLE
    assert title_text("Dyes &amp;amp; mordants") == "Dyes &amp; mordants"
    assert title_text(FRIT_SENTENCE) == (
        "Archaeologists have found evidence of frit in Egypt, Mesopotamia, Europe, and the Mediterranean. "
        "The definition of frit as a sintered material can be applied to these contexts."
    )
    assert title_text("Adi Shankaracharya writes in Soundarya Lahari:[23][unreliable source?]") == (
        "Adi Shankaracharya writes in Soundarya Lahari:"
    )
    assert title_text(" <br/> ") is None


def test_an_internet_archive_full_text_page_s_title_is_the_work_s_title_within_it() -> None:
    assert title_text(ARCHIVE_PAGE_TITLE) == CROOKES_TITLE
    assert title_text(f"Full text of &quot;{CROOKES_TITLE}&quot;") == CROOKES_TITLE
    assert title_text(f"Full text of “{CROOKES_TITLE}”") == CROOKES_TITLE
    assert title_text(f"Full Text Of {CROOKES_TITLE}") == CROOKES_TITLE
    assert usable_title(title_text(ARCHIVE_PAGE_TITLE), None) == CROOKES_TITLE
    assert not misread_title(f"On the full text of {CROOKES_TITLE}")


def test_the_first_heading_skips_a_path_and_a_layout_file_and_drops_footnote_marks() -> None:
    text = "\n".join([SAVED_PATH, LAYOUT_FILE, "Indian Minerals Yearbook 2022[1]", "Cobalt"])
    assert first_heading(text) == "Indian Minerals Yearbook 2022"
