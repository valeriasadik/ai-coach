import logging

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

from server.api.errors import install_error_handling

SECRET_VALUE = 79.75


class Reading(BaseModel):
    weight: float = Field(le=50)


@pytest.fixture
def client() -> TestClient:
    app = FastAPI()
    install_error_handling(app)

    @app.get("/crash")
    def crash() -> None:
        raise ValueError(f"could not store {SECRET_VALUE}")

    @app.get("/teapot")
    def teapot() -> None:
        raise HTTPException(status_code=418, detail="Short and stout.")

    @app.post("/readings")
    def save(reading: Reading) -> Reading:
        return reading

    return TestClient(app)


def test_an_unknown_address_answers_with_the_common_shape(client: TestClient) -> None:
    response = client.get("/nowhere")

    assert response.status_code == 404
    assert response.json() == {"error": "Not Found"}


def test_an_expected_error_keeps_its_status_and_its_message(client: TestClient) -> None:
    response = client.get("/teapot")

    assert response.status_code == 418
    assert response.json() == {"error": "Short and stout."}


def test_a_wrong_method_says_which_ones_are_allowed(client: TestClient) -> None:
    response = client.post("/teapot")

    assert response.status_code == 405
    assert "GET" in response.headers["allow"]


def test_an_invalid_body_says_where_and_why_but_not_what_was_sent(client: TestClient) -> None:
    response = client.post("/readings", json={"weight": SECRET_VALUE})

    assert response.status_code == 422
    assert response.json() == {
        "error": "Some of the data is not valid.",
        "fields": [{"path": "body.weight", "problem": "less_than_equal"}],
    }
    assert str(SECRET_VALUE) not in response.text


def test_a_crash_answers_500_without_details(client: TestClient) -> None:
    response = client.get("/crash")

    assert response.status_code == 500
    assert response.json() == {"error": "Something went wrong on the server."}


def test_a_crash_is_logged_with_its_place_but_never_its_message(
    client: TestClient, caplog: pytest.LogCaptureFixture
) -> None:
    """The message of an error can carry a weight or a note, and logs are read by others."""
    with caplog.at_level(logging.ERROR):
        client.get("/crash")

    assert "ValueError" in caplog.text
    assert "in crash" in caplog.text
    assert str(SECRET_VALUE) not in caplog.text


@pytest.mark.parametrize("path", ["/teapot", "/nowhere", "/crash"])
def test_no_answer_is_kept_in_a_cache(client: TestClient, path: str) -> None:
    assert client.get(path).headers["cache-control"] == "no-store"
