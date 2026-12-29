"""Composition root: the only module that knows which pieces the server is made of."""

from fastapi import FastAPI

from server.api import health, trial, trial_auth
from server.api.errors import install_error_handling

API_PREFIX = "/api"


def create_app() -> FastAPI:
    app = FastAPI(
        title="AI Coach API",
        docs_url=f"{API_PREFIX}/docs",
        openapi_url=f"{API_PREFIX}/openapi.json",
        redoc_url=None,
    )
    install_error_handling(app)
    app.include_router(health.router, prefix=API_PREFIX)
    app.include_router(trial.router, prefix=API_PREFIX)
    app.include_router(trial_auth.router, prefix=API_PREFIX)
    return app


app = create_app()
