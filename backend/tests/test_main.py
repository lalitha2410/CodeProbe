import pytest
from unittest.mock import patch, MagicMock
from fastapi.testclient import TestClient
import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))
from main import app, get_grade, run_locally
from main import TestCase as TC

client = TestClient(app)

# ── Unit tests ────────────────────────────────────────────────────

def test_get_grade_a_plus():
    assert get_grade(95) == "A+"

def test_get_grade_a():
    assert get_grade(85) == "A"

def test_get_grade_b():
    assert get_grade(75) == "B"

def test_get_grade_c():
    assert get_grade(65) == "C"

def test_get_grade_d():
    assert get_grade(55) == "D"

def test_get_grade_f():
    assert get_grade(40) == "F"

def test_health_endpoint():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"

def test_run_missing_api_key():
    resp = client.post("/run", json={
        "problem_title": "Test",
        "problem_description": "Test problem",
        "test_cases": [{"input": "1", "expected_output": "1", "description": "t1"}],
        "api_key": ""
    })
    assert resp.status_code == 401

def test_run_empty_description():
    resp = client.post("/run", json={
        "problem_title": "Test",
        "problem_description": "   ",
        "test_cases": [{"input": "1", "expected_output": "1", "description": "t1"}],
        "api_key": "fake_key"
    })
    assert resp.status_code == 400

def test_run_no_test_cases():
    resp = client.post("/run", json={
        "problem_title": "Test",
        "problem_description": "Some problem",
        "test_cases": [],
        "api_key": "fake_key"
    })
    assert resp.status_code == 400

# ── Integration test with mocked Gemini ──────────────────────────

@patch("main.generate_solution")
@patch("main.docker_available", return_value=False)
def test_full_pipeline_local(mock_docker, mock_gemini):
    mock_gemini.return_value = "print(input())"
    resp = client.post("/run", json={
        "problem_title": "Echo",
        "problem_description": "Read a line and print it back",
        "test_cases": [
            {"input": "hello", "expected_output": "hello", "description": "Basic echo"},
            {"input": "world", "expected_output": "world", "description": "Another echo"},
        ],
        "api_key": "fake_key_mocked"
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["passed"] == 2
    assert data["total"] == 2
    assert data["score"] == 100
    assert "print(input())" in data["generated_code"]
    assert len(data["test_results"]) == 2

@patch("main.generate_solution")
@patch("main.docker_available", return_value=False)
def test_pipeline_partial_pass(mock_docker, mock_gemini):
    # Code that only handles one case
    mock_gemini.return_value = "print('hello')"
    resp = client.post("/run", json={
        "problem_title": "Test",
        "problem_description": "Test",
        "test_cases": [
            {"input": "", "expected_output": "hello", "description": "Pass"},
            {"input": "", "expected_output": "world", "description": "Fail"},
        ],
        "api_key": "fake_key_mocked"
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["passed"] == 1
    assert data["total"] == 2
    assert data["score"] == 50
