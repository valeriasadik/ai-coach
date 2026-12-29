"""Throwaway: measures the database from Vercel. Never merged."""

import json
import os
import time
import urllib.request
from typing import Any

import psycopg
from fastapi import APIRouter

router = APIRouter()
STARTED = time.perf_counter()
calls = 0


def _milliseconds(since: float) -> int:
    return round((time.perf_counter() - since) * 1000)


@router.get("/trial/database")
def measure_database() -> dict[str, Any]:
    global calls
    calls += 1
    start = time.perf_counter()
    with psycopg.connect(os.environ["DATABASE_URL"], prepare_threshold=None) as connection:
        connected = _milliseconds(start)
        start = time.perf_counter()
        row = connection.execute(
            "select current_setting('server_version'), now() - pg_postmaster_start_time()"
        ).fetchone()
        queried = _milliseconds(start)
    return {
        "call_in_this_process": calls,
        "process_age_ms": _milliseconds(STARTED),
        "connect_ms": connected,
        "query_ms": queried,
        "postgres": row[0] if row else None,
        "database_awake_for_seconds": round(row[1].total_seconds()) if row else None,
    }


@router.get("/trial/environment")
def list_names() -> dict[str, Any]:
    """Names only, never values."""
    words = ("DATABASE", "POSTGRES", "PG", "NEON", "AUTH")
    return {"names": sorted(name for name in os.environ if any(word in name for word in words))}


@router.get("/trial/keys")
def read_public_keys() -> dict[str, Any]:
    base = os.environ["NEON_AUTH_BASE_URL"].rstrip("/")
    with urllib.request.urlopen(f"{base}/.well-known/jwks.json", timeout=10) as answer:  # noqa: S310
        keys = json.load(answer)["keys"]
    return {"public_keys": [{"kty": key.get("kty"), "alg": key.get("alg")} for key in keys]}
