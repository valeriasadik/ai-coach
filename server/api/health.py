from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

router = APIRouter()


class Health(BaseModel):
    status: Literal["ok"] = "ok"


@router.get("/health")
def read_health() -> Health:
    """Whether the server is up. It says nothing about anyone's data."""
    return Health()
