import os, json, re, tempfile, subprocess, shutil, time, traceback
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List
from google import genai

app = FastAPI(title="CodeProbe API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

class TestCase(BaseModel):
    input: str
    expected_output: str
    description: str = ""

class RunRequest(BaseModel):
    problem_title: str
    problem_description: str
    test_cases: List[TestCase]
    api_key: str

class TestResult(BaseModel):
    test_id: int
    description: str
    input: str
    expected: str
    actual: str
    passed: bool
    error: str = ""

class RunResponse(BaseModel):
    problem_title: str
    generated_code: str
    test_results: List[TestResult]
    total: int
    passed: int
    score: int
    duration_ms: int
    report_json: str

def generate_solution(api_key: str, problem: str, description: str) -> str:
    client = genai.Client(api_key=api_key)
    prompt = f"""You are an expert Python programmer. Solve the following problem.
Return ONLY raw Python code - no markdown fences, no explanation.
Read input from stdin, print output to stdout.

Problem: {problem}
Description: {description}

Python code only:"""
    resp = client.models.generate_content(model="gemini-2.0-flash", contents=prompt)
    code = resp.text.strip()
    code = re.sub(r'```python\s*', '', code)
    code = re.sub(r'```\s*', '', code)
    return code.strip()

def run_locally(code: str, test_cases: List[TestCase]) -> List[TestResult]:
    tmpdir = tempfile.mkdtemp()
    results = []
    try:
        sol_path = os.path.join(tmpdir, "solution.py")
        with open(sol_path, "w") as f:
            f.write(code)
        for i, tc in enumerate(test_cases):
            try:
                proc = subprocess.run(
                    ["python", sol_path],
                    input=tc.input, capture_output=True, text=True, timeout=10
                )
                actual = proc.stdout.strip()
                err = proc.stderr.strip()
                passed = actual == tc.expected_output.strip()
                results.append(TestResult(
                    test_id=i+1,
                    description=tc.description or f"Test {i+1}",
                    input=tc.input,
                    expected=tc.expected_output.strip(),
                    actual=actual,
                    passed=passed,
                    error=err[:300] if not passed else ""
                ))
            except subprocess.TimeoutExpired:
                results.append(TestResult(
                    test_id=i+1, description=tc.description or f"Test {i+1}",
                    input=tc.input, expected=tc.expected_output.strip(),
                    actual="", passed=False, error="Timed out"
                ))
            except Exception as e:
                results.append(TestResult(
                    test_id=i+1, description=tc.description or f"Test {i+1}",
                    input=tc.input, expected=tc.expected_output.strip(),
                    actual="", passed=False, error=str(e)
                ))
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    return results

def docker_available() -> bool:
    try:
        r = subprocess.run(["docker", "info"], capture_output=True, timeout=5)
        return r.returncode == 0
    except Exception:
        return False

@app.post("/run", response_model=RunResponse)
async def run_pipeline(req: RunRequest):
    print(f"[REQUEST] problem={req.problem_title}, tests={len(req.test_cases)}")
    if not req.api_key.strip():
        raise HTTPException(status_code=401, detail="Gemini API key required")
    if not req.problem_description.strip():
        raise HTTPException(status_code=400, detail="Problem description required")
    if not req.test_cases:
        raise HTTPException(status_code=400, detail="At least one test case required")
    try:
        print("[STEP 1] Generating solution...")
        code = generate_solution(req.api_key, req.problem_title, req.problem_description)
        print(f"[STEP 1] Done. Code length: {len(code)}")
    except Exception as e:
        print(f"[ERROR] Gemini: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Gemini error: {str(e)}")
    try:
        print("[STEP 2] Running test cases...")
        start = time.time()
        results = run_locally(code, req.test_cases)
        duration = int((time.time() - start) * 1000)
        print(f"[STEP 2] Done. Results: {[(r.test_id, r.passed) for r in results]}")
    except Exception as e:
        print(f"[ERROR] Execution: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Execution error: {str(e)}")
    try:
        print("[STEP 3] Building response...")
        passed = sum(1 for r in results if r.passed)
        total = len(results)
        score = int((passed / total) * 100) if total else 0
        report = {
            "problem": req.problem_title,
            "score": score,
            "passed": passed,
            "total": total,
            "duration_ms": duration,
            "generated_code": code,
            "test_results": [r.model_dump() for r in results]
        }
        print(f"[STEP 3] Score: {score}")
        return RunResponse(
            problem_title=req.problem_title,
            generated_code=code,
            test_results=results,
            total=total,
            passed=passed,
            score=score,
            duration_ms=duration,
            report_json=json.dumps(report, indent=2)
        )
    except Exception as e:
        print(f"[ERROR] Response: {traceback.format_exc()}")
        raise HTTPException(status_code=500, detail=f"Response error: {str(e)}")

@app.get("/health")
def health():
    return {"status": "ok", "docker": docker_available()}
