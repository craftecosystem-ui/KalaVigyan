from __future__ import annotations

from dataclasses import dataclass

from .roles import MASTER_ADMIN

__all__ = ["RELEASE_CORRECTION", "SystemActor"]


@dataclass(frozen=True)
class SystemActor:
    name: str
    id: None = None
    role: str = MASTER_ADMIN


RELEASE_CORRECTION = SystemActor("release_correction")
