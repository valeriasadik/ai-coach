"""One shape for every error, the same one `api/explain.ts` uses: `{"error": "..."}`.

Weights, measurements and notes pass through this server, so an error never
repeats a value: not in the answer and not in the logs.
"""

import logging
import traceback
from collections.abc import Awaitable, Callable
from http import HTTPStatus

from fastapi import FastAPI, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

INVALID_DATA = "Some of the data is not valid."
UNEXPECTED = "Something went wrong on the server."

logger = logging.getLogger(__name__)


def install_error_handling(app: FastAPI) -> None:
    app.add_exception_handler(HTTPException, _answer_expected_error)
    app.add_exception_handler(RequestValidationError, _answer_invalid_data)
    app.middleware("http")(_guard_answers)


async def _guard_answers(
    request: Request, call_next: Callable[[Request], Awaitable[Response]]
) -> Response:
    """Turn a crash into a plain 500, and keep every answer out of any cache.

    It is a middleware and not a handler because Starlette logs the whole
    exception, with its message, after calling a handler for `Exception`.
    """
    try:
        response = await call_next(request)
    except Exception as error:
        _log_without_message(error)
        response = _error(HTTPStatus.INTERNAL_SERVER_ERROR, UNEXPECTED)
    response.headers["Cache-Control"] = "no-store"
    return response


async def _answer_expected_error(_: Request, error: HTTPException) -> JSONResponse:
    response = _error(error.status_code, error.detail)
    response.headers.update(error.headers or {})
    return response


async def _answer_invalid_data(_: Request, error: RequestValidationError) -> JSONResponse:
    fields = [
        {"path": ".".join(map(str, item["loc"])), "problem": item["type"]}
        for item in error.errors()
    ]
    return JSONResponse(
        {"error": INVALID_DATA, "fields": fields},
        status_code=HTTPStatus.UNPROCESSABLE_ENTITY,
    )


def _error(status: int, message: str) -> JSONResponse:
    return JSONResponse({"error": message}, status_code=status)


def _log_without_message(error: Exception) -> None:
    place = "".join(traceback.format_tb(error.__traceback__))
    logger.error("Unexpected %s\n%s", type(error).__name__, place)
