#!/bin/bash
# run_pipeline.sh — CodeProbe local pipeline runner
# Usage: ./run_pipeline.sh <gemini_api_key> [problems_file.json]

set -e

API_KEY="${1:-}"
PROBLEMS_FILE="${2:-problems.json}"
REPORT_DIR="reports"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
REPORT_FILE="${REPORT_DIR}/report_${TIMESTAMP}.json"

if [ -z "$API_KEY" ]; then
  echo "Usage: ./run_pipeline.sh <GEMINI_API_KEY> [problems_file.json]"
  exit 1
fi

mkdir -p "$REPORT_DIR"

echo "╔══════════════════════════════════════╗"
echo "║         CodeProbe Pipeline           ║"
echo "╚══════════════════════════════════════╝"
echo ""
echo "▶ Problems file : $PROBLEMS_FILE"
echo "▶ Report output : $REPORT_FILE"
echo ""

# Check backend is running
if ! curl -s http://localhost:8000/health > /dev/null; then
  echo "✗ Backend not running. Start it with: uvicorn main:app --reload"
  exit 1
fi

PROBLEMS=$(cat "$PROBLEMS_FILE")
TOTAL_PROBLEMS=$(echo "$PROBLEMS" | python3 -c "import sys,json; print(len(json.load(sys.stdin)))")
ALL_RESULTS="[]"
TOTAL_PASSED=0
TOTAL_TESTS=0

echo "Found $TOTAL_PROBLEMS problem(s) to evaluate."
echo "─────────────────────────────────────────"

for i in $(seq 0 $((TOTAL_PROBLEMS - 1))); do
  PROBLEM=$(echo "$PROBLEMS" | python3 -c "import sys,json; d=json.load(sys.stdin); print(json.dumps(d[$i]))")
  TITLE=$(echo "$PROBLEM" | python3 -c "import sys,json; print(json.load(sys.stdin)['problem_title'])")
  echo ""
  echo "[$((i+1))/$TOTAL_PROBLEMS] Running: $TITLE"

  PAYLOAD=$(echo "$PROBLEM" | python3 -c "
import sys, json
d = json.load(sys.stdin)
d['api_key'] = '${API_KEY}'
print(json.dumps(d))
")

  RESPONSE=$(curl -s -X POST http://localhost:8000/run \
    -H "Content-Type: application/json" \
    -d "$PAYLOAD")

  SCORE=$(echo "$RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('score', 0))")
  PASSED=$(echo "$RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('passed', 0))")
  TOTAL=$(echo "$RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('total', 0))")

  echo "   Score: $SCORE/100  ($PASSED/$TOTAL tests passed)"

  TOTAL_PASSED=$((TOTAL_PASSED + PASSED))
  TOTAL_TESTS=$((TOTAL_TESTS + TOTAL))

  # Append to results
  ALL_RESULTS=$(echo "$ALL_RESULTS $RESPONSE" | python3 -c "
import sys, json
parts = sys.stdin.read().split(' ', 1)
arr = json.loads(parts[0])
new = json.loads(parts[1])
arr.append(new)
print(json.dumps(arr))
")
done

OVERALL_SCORE=0
if [ $TOTAL_TESTS -gt 0 ]; then
  OVERALL_SCORE=$((TOTAL_PASSED * 100 / TOTAL_TESTS))
fi

# Write final report
python3 -c "
import json, sys
results = json.loads(sys.argv[1])
report = {
    'timestamp': '${TIMESTAMP}',
    'overall_score': ${OVERALL_SCORE},
    'total_passed': ${TOTAL_PASSED},
    'total_tests': ${TOTAL_TESTS},
    'problems': results
}
with open('${REPORT_FILE}', 'w') as f:
    json.dump(report, f, indent=2)
" "$ALL_RESULTS"

echo ""
echo "─────────────────────────────────────────"
echo "✓ Pipeline complete!"
echo "  Overall score : $OVERALL_SCORE/100"
echo "  Tests passed  : $TOTAL_PASSED/$TOTAL_TESTS"
echo "  Report saved  : $REPORT_FILE"
echo "─────────────────────────────────────────"
