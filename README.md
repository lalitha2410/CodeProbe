# CodeProbe — AI Code Evaluation Pipeline

An end-to-end pipeline that generates Python solutions using Gemini AI, executes them inside isolated Docker containers, and scores them against test cases. Outputs timestamped JSON evaluation reports.

## Architecture

```
User gives problem + test cases
        ↓
  Gemini AI generates Python solution
        ↓
  Docker sandbox executes code safely
  (--network none, memory/CPU limits, non-root user)
        ↓
  pytest-style validation against test cases
        ↓
  JSON evaluation report saved to /reports
```

## Tech Stack

- **Backend**: Python, FastAPI, Google Gemini API
- **Sandbox**: Docker (`python:3.11-alpine`, `--network none`, `--memory 128m`, `--cpus 0.5`)
- **Testing**: pytest-style test runner, automated validation
- **CI/CD**: GitHub Actions (`.github/workflows/ci.yml`)
- **Automation**: `run_pipeline.sh` Bash script
- **Frontend**: React, Axios

## Prerequisites

- Python 3.10+
- Node.js 18+
- Docker Desktop (running)
- [Gemini API key](https://aistudio.google.com/app/apikey) (free)

## Setup

### 1. Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
# Runs at http://localhost:8000
```

### 2. Frontend

```bash
cd frontend
npm install
npm start
# Opens at http://localhost:3000
```

### 3. Run via Bash script (CLI mode)

```bash
cd backend
chmod +x run_pipeline.sh
./run_pipeline.sh YOUR_GEMINI_API_KEY problems.json
# Report saved to reports/report_TIMESTAMP.json
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/run` | Run full pipeline for a problem |
| GET | `/health` | Health check + Docker status |

### POST /run

```json
{
  "problem_title": "Two Sum",
  "problem_description": "Given array and target...",
  "test_cases": [
    { "input": "2 7 11 15\n9", "expected_output": "0 1", "description": "Basic" }
  ],
  "api_key": "YOUR_GEMINI_API_KEY"
}
```

## Docker Sandbox Security

Each solution runs in a fresh container with:
- `--network none` — no internet access
- `--memory 128m` — memory capped
- `--cpus 0.5` — CPU limited
- `--read-only` — read-only filesystem
- `--tmpfs /tmp` — only /tmp writable
- Non-root user execution
- 15 second timeout

## Project Structure

```
codeprobe/
├── backend/
│   ├── main.py              # FastAPI app
│   ├── requirements.txt
│   ├── run_pipeline.sh      # Bash automation script
│   └── problems.json        # Sample problems
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Main React app
│   │   ├── App.css
│   │   └── problems.js      # Pre-loaded problem bank
│   └── package.json
└── README.md
```

## CI/CD (GitHub Actions)

Push to `main` triggers:
1. Python tests via pytest
2. Docker image build
3. Test artifact upload

See `.github/workflows/ci.yml`.
