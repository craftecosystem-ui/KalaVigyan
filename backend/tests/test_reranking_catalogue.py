from app.providers.catalogue import catalogue


def test_the_admin_catalogue_lists_voyage_with_its_rerank_model() -> None:
    entry = next(row for row in catalogue() if row["provider"] == "VOYAGE")
    assert (entry["managedKey"], entry["defaultModel"]) == ("VOYAGE_API_KEY", "rerank-3")
    assert [(m["id"], m["tasks"], m["pricePerMTok"]) for m in entry["models"]] == [
        ("rerank-3", ["RERANK"], [0.05, 0.0])
    ]
