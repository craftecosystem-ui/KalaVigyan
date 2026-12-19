from typing import Any

import pytest
from sqlalchemy import event, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import FieldImage, FieldPhotoReview
from app.services.field_photo_crops import sweep_withdrawn_reviews
from tests.db.field_photo_rows import (
    PhotoStore,
    decided,
    held_photo,
    person,
    same_session,
    screened,
    switched,
)
from tests.db.field_voices_rows import KeptStore, count, gone_page, ledger_for, rolled_back, synced
from tests.field_voices.fixtures import FR

pytestmark = pytest.mark.db

CROP = {"left": 400, "top": 200, "width": 1200, "height": 900}
SHA = "0" * 64


class OrderedStore(KeptStore):
    def __init__(self, log: list[str], *, failing: bool = False) -> None:
        super().__init__()
        self.log, self.failing = log, failing

    async def delete(self, key: str) -> None:
        if self.failing:
            raise OSError("the object store is down")
        self.log.append("delete")
        await super().delete(key)


class FailingPhotos(PhotoStore):
    def __init__(self, failing: str) -> None:
        super().__init__()
        self.failing = failing

    async def delete(self, key: str) -> None:
        if key == self.failing:
            raise OSError("the object store is down")
        await super().delete(key)


def logged_commits(session: AsyncSession, log: list[str]) -> None:
    event.listen(session.sync_session, "after_commit", lambda _session: log.append("commit"))


async def synced_with_copy(session: AsyncSession) -> None:
    await synced(session, KeptStore())


async def test_a_withdrawn_photograph_s_copy_is_deleted_before_its_page_commits() -> None:
    async with rolled_back() as session:
        await synced_with_copy(session)
        log: list[str] = []
        logged_commits(session, log)
        page = await gone_page(session, "images", "fr-img-1")
        await ledger_for(session, OrderedStore(log)).apply_page(page, {})
        assert log[:2] == ["delete", "commit"]


async def test_a_failed_copy_delete_commits_nothing_and_keeps_the_row_for_a_retry() -> None:
    async with rolled_back() as session:
        await synced_with_copy(session)
        log: list[str] = []
        logged_commits(session, log)
        page = await gone_page(session, "images", "fr-img-1")
        with pytest.raises(OSError):
            await ledger_for(session, OrderedStore(log, failing=True)).apply_page(page, {})
        assert log == []


async def test_a_failed_copy_delete_on_a_reread_withdrawal_commits_nothing() -> None:
    async with rolled_back() as session:
        await synced_with_copy(session)
        ledger = ledger_for(session, OrderedStore([]))
        await ledger.restart(FR, "images")
        log: list[str] = []
        logged_commits(session, log)
        with pytest.raises(OSError):
            await ledger_for(session, OrderedStore(log, failing=True)).finish_reread(FR, "images")
        assert log == []


async def test_a_reread_withdrawal_deletes_the_copy_before_it_commits() -> None:
    async with rolled_back() as session:
        await synced_with_copy(session)
        log: list[str] = []
        ledger = ledger_for(session, OrderedStore(log))
        await ledger.restart(FR, "images")
        logged_commits(session, log)
        assert await ledger.finish_reread(FR, "images") == 1
        assert log == ["delete", "commit"]


async def withdrawn_crop(session: AsyncSession, photos: PhotoStore) -> str:
    store = KeptStore()
    image = await held_photo(session, store)
    master = await person(session, "MASTER_ADMIN")
    await switched(session, "SHOWN")
    await screened(session, photos, image)
    made = await decided(session, image, master, photos, decision="CROP", crop=CROP)
    assert made.made_key is not None
    await ledger_for(session, store).apply_page(await gone_page(session, "images", "fr-img-1"), {})
    assert await count(session, FieldImage, FieldImage.id == image.id) == 0
    return made.made_key


def keyless_review(image_sha: str = SHA) -> FieldPhotoReview:
    return FieldPhotoReview(imageSha256=image_sha, decision="SHOW", deciderRole="ADMIN")


async def test_a_failed_crop_delete_keeps_that_review_and_still_sweeps_the_rows_with_no_crop() -> None:
    async with rolled_back() as session:
        crop_key = await withdrawn_crop(session, PhotoStore())
        photos = FailingPhotos(crop_key)
        session.add(keyless_review())
        await session.flush()
        with pytest.raises(OSError):
            await sweep_withdrawn_reviews(same_session(session), photos)
        kept: list[Any] = list(
            await session.scalars(
                select(FieldPhotoReview.cropKey)
                .where(FieldPhotoReview.imageId.is_(None))
                .execution_options(populate_existing=True)
            )
        )
        assert kept == [crop_key]


async def test_a_sweep_with_no_object_store_keeps_the_crop_rows_and_does_not_count_them() -> None:
    async with rolled_back() as session:
        crop_key = await withdrawn_crop(session, PhotoStore())
        session.add(keyless_review())
        await session.flush()
        assert await sweep_withdrawn_reviews(same_session(session), None) == 1
        assert await count(session, FieldPhotoReview, FieldPhotoReview.cropKey == crop_key) == 1
        assert await count(session, FieldPhotoReview, FieldPhotoReview.imageId.is_(None)) == 1
