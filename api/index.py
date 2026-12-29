"""Vercel's entry point. It only exposes the app; the code is in `server/`."""

from server.app import app

__all__ = ["app"]
