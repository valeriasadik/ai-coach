"""Throwaway: does sign-in work when FastAPI passes it on? Never merged."""

import os
import re

import httpx
from fastapi import APIRouter, HTTPException, Request, Response

router = APIRouter()

ALLOWED = {
    ("GET", "get-session"),
    ("POST", "email-otp/send-verification-otp"),
    ("POST", "sign-in/email-otp"),
    ("POST", "sign-out"),
}
SENT = ("content-type", "cookie", "origin", "user-agent")
RETURNED = ("content-type", "set-auth-jwt")


@router.api_route("/auth/{path:path}", methods=["GET", "POST"])
async def pass_on(path: str, request: Request) -> Response:
    if (request.method, path) not in ALLOWED:
        raise HTTPException(404)
    base = os.environ["NEON_AUTH_BASE_URL"].rstrip("/")
    async with httpx.AsyncClient(timeout=15) as client:
        answer = await client.request(
            request.method,
            f"{base}/{path}",
            headers={name: request.headers[name] for name in SENT if name in request.headers},
            content=await request.body(),
        )
    response = Response(answer.content, answer.status_code)
    for name in RETURNED:
        if name in answer.headers:
            response.headers[name] = answer.headers[name]
    for cookie in answer.headers.get_list("set-cookie"):
        own = re.sub(r"(?i);\s*(domain=[^;]*|partitioned)", "", cookie)
        response.headers.append("set-cookie", re.sub(r"(?i)samesite=none", "SameSite=Lax", own))
    return response
