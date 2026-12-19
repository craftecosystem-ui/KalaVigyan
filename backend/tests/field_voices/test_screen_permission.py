from app.services.field_voices_screen import PortalScreen


def test_the_permission_text_of_an_image_is_scrubbed_in_place() -> None:
    item = {
        "permission": {
            "statement": "Consent given, phone 98290 12345",
            "rightsHolder": "Ramesh 2345 6789 0123",
        },
        "caption": "Printing",
    }
    screen = PortalScreen()
    shown = screen("images", item)
    assert shown["permission"] == {
        "statement": "Consent given, phone [number]",
        "rightsHolder": "Ramesh [number]",
    }
    assert screen.misses == 2


def test_a_clean_permission_is_left_alone() -> None:
    item = {"permission": {"statement": "Consent given on 14 March", "rightsHolder": "The workshop"}}
    screen = PortalScreen()
    assert screen("images", item)["permission"] == {
        "statement": "Consent given on 14 March",
        "rightsHolder": "The workshop",
    }
    assert screen.misses == 0
