import pytest

from app.core.errors import ExternalFailure
from app.services.testimony_withdrawal import NoAudioObjects


async def test_without_a_media_bucket_a_recording_is_never_silently_kept() -> None:
    with pytest.raises(ExternalFailure) as refused:
        await NoAudioObjects().delete("media/recordings/one.webm")
    assert refused.value.retryable is True
