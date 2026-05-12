import { useState, useRef } from "react";
import axios from "axios";
import {
  Code2, Zap, Key, Play, Plus, Trash2, Download,
  CheckCircle2, XCircle, Clock, Terminal, ChevronDown,
  ChevronRight, RotateCcw, Loader2, AlertCircle, Tag,
  BarChart2, FileJson
} from "lucide-react";
import { PROBLEMS } from "./problems";
import "./App.css";

const DIFFICULTY_COLOR = { Easy: "#22c55e", Medium: "#f59e0b", Hard: "#ef4444", Custom: "#a855f7" };

// ── Pipeline Step Component ───────────────────────────────────────
function PipelineStep({ num, label, status }) {
  // status: idle | running | done | error
  return (
    <div className={`pipeline-step pipeline-step--${status}`}>
      <div className="ps-circle">
        {status === "running" && <Loader2 size={13} className="spin" />}
        {status === "done" && <CheckCircle2 size={13} />}
        {status === "error" && <XCircle size={13} />}
        {status === "idle" && <span>{num}</span>}
      </div>
      <span className="ps-label">{label}</span>
    </div>
  );
}

// ── Test Case Editor ──────────────────────────────────────────────
function TestCaseEditor({ cases, onChange }) {
  const add = () => onChange([...cases, { input: "", expected_output: "", description: `Test ${cases.length + 1}` }]);
  const remove = (i) => onChange(cases.filter((_, idx) => idx !== i));
  const update = (i, field, val) => {
    const next = [...cases];
    next[i] = { ...next[i], [field]: val };
    onChange(next);
  };

  return (
    <div className="tc-editor">
      {cases.map((tc, i) => (
        <div key={i} className="tc-row">
          <div className="tc-row-header">
            <span className="tc-num">Test {i + 1}</span>
            <input
              className="tc-desc"
              placeholder="Description"
              value={tc.description}
              onChange={e => update(i, "description", e.target.value)}
            />
            {cases.length > 1 && (
              <button className="tc-del" onClick={() => remove(i)}><Trash2 size={12} /></button>
            )}
          </div>
          <div className="tc-inputs">
            <div className="tc-field">
              <label>Input</label>
              <textarea
                placeholder="stdin input"
                value={tc.input}
                onChange={e => update(i, "input", e.target.value)}
                rows={2}
              />
            </div>
            <div className="tc-field">
              <label>Expected Output</label>
              <textarea
                placeholder="expected stdout"
                value={tc.expected_output}
                onChange={e => update(i, "expected_output", e.target.value)}
                rows={2}
              />
            </div>
          </div>
        </div>
      ))}
      <button className="btn-add" onClick={add}><Plus size={13} /> Add Test Case</button>
    </div>
  );
}

// ── Results Panel ─────────────────────────────────────────────────
function ResultsPanel({ result, onReset }) {
  const [showCode, setShowCode] = useState(false);
  const [showJson, setShowJson] = useState(false);

  const scoreColor = result.score >= 80 ? "#22c55e" : result.score >= 50 ? "#f59e0b" : "#ef4444";

  const downloadReport = () => {
    const blob = new Blob([result.report_json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codeprobe_${result.problem_title.replace(/\s+/g, "_")}_${Date.now()}.json`;
    a.click();
  };

  return (
    <div className="results">
      {/* Score header */}
      <div className="result-hero">
        <div className="result-score-wrap">
          <div className="result-score-ring" style={{ "--score-color": scoreColor, "--score-pct": `${result.score}%` }}>
            <span className="result-score-num">{result.score}</span>
            <span className="result-score-label">/ 100</span>
          </div>
        </div>
        <div className="result-meta">
          <h2 className="result-title">{result.problem_title}</h2>
          <div className="result-stats">
            <span className="stat-chip stat-pass"><CheckCircle2 size={12} /> {result.passed}/{result.total} passed</span>
            <span className="stat-chip"><Clock size={12} /> {result.duration_ms}ms</span>
            <span className="stat-chip"><Terminal size={12} /> Docker sandbox</span>
          </div>
        </div>
        <div className="result-actions">
          <button className="btn-ghost-sm" onClick={downloadReport}><Download size={13} /> Report</button>
          <button className="btn-ghost-sm" onClick={onReset}><RotateCcw size={13} /> New Run</button>
        </div>
      </div>

      {/* Test results */}
      <div className="test-results">
        {result.test_results.map((tr) => (
          <div key={tr.test_id} className={`tr-row ${tr.passed ? "tr-pass" : "tr-fail"}`}>
            <div className="tr-header">
              {tr.passed
                ? <CheckCircle2 size={15} color="#22c55e" />
                : <XCircle size={15} color="#ef4444" />}
              <span className="tr-desc">{tr.description}</span>
              <span className={`tr-verdict ${tr.passed ? "pass" : "fail"}`}>
                {tr.passed ? "PASS" : "FAIL"}
              </span>
            </div>
            {!tr.passed && (
              <div className="tr-detail">
                <div className="tr-io">
                  <div><span>Input</span><code>{tr.input || "(empty)"}</code></div>
                  <div><span>Expected</span><code>{tr.expected}</code></div>
                  <div><span>Got</span><code className="got">{tr.actual || "(no output)"}</code></div>
                  {tr.error && <div><span>Error</span><code className="err">{tr.error}</code></div>}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Generated Code toggle */}
      <div className="collapsible">
        <button className="collapsible-header" onClick={() => setShowCode(v => !v)}>
          <Code2 size={14} color="#22d3ee" />
          <span>AI Generated Code</span>
          {showCode ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
        {showCode && (
          <pre className="code-block">{result.generated_code}</pre>
        )}
      </div>

      {/* JSON Report toggle */}
      <div className="collapsible">
        <button className="collapsible-header" onClick={() => setShowJson(v => !v)}>
          <FileJson size={14} color="#a855f7" />
          <span>JSON Report</span>
          {showJson ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        </button>
        {showJson && (
          <pre className="code-block json-block">{result.report_json}</pre>
        )}
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────
export default function App() {
  const [apiKey, setApiKey] = useState("");
  const [apiKeySet, setApiKeySet] = useState(false);
  const [selectedProblem, setSelectedProblem] = useState(PROBLEMS[0]);
  const [customDesc, setCustomDesc] = useState("");
  const [testCases, setTestCases] = useState(PROBLEMS[0].testCases);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [pipelineState, setPipelineState] = useState({ generate: "idle", docker: "idle", score: "idle" });
  const [problemOpen, setProblemOpen] = useState(false);

  const selectProblem = (p) => {
    setSelectedProblem(p);
    setTestCases(p.testCases.map(tc => ({ ...tc })));
    setResult(null);
    setError("");
    setProblemOpen(false);
  };

  const isCustom = selectedProblem.id === "custom";
  const description = isCustom ? customDesc : selectedProblem.description;

  const runPipeline = async () => {
    if (!description.trim()) { setError("Please enter a problem description."); return; }
    if (testCases.some(tc => !tc.expected_output.trim())) { setError("All test cases need expected output."); return; }
    setError("");
    setResult(null);
    setLoading(true);
    setPipelineState({ generate: "running", docker: "idle", score: "idle" });

    try {
      // Fake step progression for UX
      setTimeout(() => setPipelineState({ generate: "done", docker: "running", score: "idle" }), 1200);
      setTimeout(() => setPipelineState({ generate: "done", docker: "done", score: "running" }), 2800);

      const { data } = await axios.post("http://localhost:8000/run", {
        problem_title: selectedProblem.title,
        problem_description: description,
        test_cases: testCases,
        api_key: apiKey,
      });

      setPipelineState({ generate: "done", docker: "done", score: "done" });
      setResult(data);
    } catch (e) {
      setPipelineState({ generate: "error", docker: "idle", score: "idle" });
      setError(e.response?.data?.detail || "Something went wrong. Check your API key or try again.");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError("");
    setPipelineState({ generate: "idle", docker: "idle", score: "idle" });
  };

  // ── Splash ────────────────────────────────────────────────────
  if (!apiKeySet) {
    return (
      <div className="splash">
        <div className="splash-glow" />
        <div className="splash-card">
          <div className="splash-logo">
            <div className="splash-icon"><Code2 size={28} color="#22d3ee" /></div>
            <div>
              <h1 className="splash-title">CodeProbe</h1>
              <p className="splash-tagline">AI Code Evaluation Pipeline</p>
            </div>
          </div>
          <div className="splash-features">
            <div className="feature"><Zap size={14} color="#22d3ee" /><span>Gemini generates Python solutions</span></div>
            <div className="feature"><Terminal size={14} color="#a855f7" /><span>Docker sandbox execution</span></div>
            <div className="feature"><BarChart2 size={14} color="#22c55e" /><span>Scored against test cases</span></div>
            <div className="feature"><FileJson size={14} color="#f59e0b" /><span>JSON evaluation reports</span></div>
          </div>
          <p className="splash-desc">Enter your Gemini API key to get started. It stays in your browser only.</p>
          <div className="key-wrap">
            <Key size={15} color="#64748b" />
            <input
              className="key-input"
              type="password"
              placeholder="AIza..."
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              onKeyDown={e => e.key === "Enter" && apiKey.trim() && setApiKeySet(true)}
            />
          </div>
          <a className="key-link" href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">
            Get a free key → aistudio.google.com
          </a>
          <button className="btn-primary" disabled={!apiKey.trim()} onClick={() => setApiKeySet(true)}>
            <Zap size={15} /> Launch CodeProbe
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="header">
        <div className="header-brand">
          <Code2 size={20} color="#22d3ee" />
          <span className="brand-name">CodeProbe</span>
          <span className="brand-sub">AI Code Evaluation Pipeline</span>
        </div>
        <button className="btn-ghost-sm" onClick={() => { setApiKeySet(false); setApiKey(""); reset(); }}>
          <Key size={13} /> API Key
        </button>
      </header>

      <div className="layout">
        {/* ── LEFT: Problem Setup ── */}
        <aside className="sidebar">
          <div className="sidebar-section">
            <label className="section-label">Problem</label>

            {/* Problem selector */}
            <div className="problem-select-wrap">
              <button className="problem-select-btn" onClick={() => setProblemOpen(v => !v)}>
                <div className="psb-left">
                  <span className="psb-title">{selectedProblem.title}</span>
                  <span className="psb-diff" style={{ color: DIFFICULTY_COLOR[selectedProblem.difficulty] }}>
                    {selectedProblem.difficulty}
                  </span>
                </div>
                <ChevronDown size={14} />
              </button>
              {problemOpen && (
                <div className="problem-dropdown">
                  {PROBLEMS.map(p => (
                    <button
                      key={p.id}
                      className={`pd-item ${p.id === selectedProblem.id ? "active" : ""}`}
                      onClick={() => selectProblem(p)}
                    >
                      <span className="pd-title">{p.title}</span>
                      <span className="pd-diff" style={{ color: DIFFICULTY_COLOR[p.difficulty] }}>{p.difficulty}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tags */}
            {selectedProblem.tags[0] !== "Custom" && (
              <div className="tags-row">
                {selectedProblem.tags.map(t => (
                  <span key={t} className="tag"><Tag size={10} />{t}</span>
                ))}
              </div>
            )}

            {/* Description */}
            {isCustom ? (
              <textarea
                className="desc-input"
                placeholder="Describe your problem here. Include input format, output format, and constraints..."
                value={customDesc}
                onChange={e => setCustomDesc(e.target.value)}
                rows={8}
              />
            ) : (
              <pre className="desc-box">{description}</pre>
            )}
          </div>

          <div className="sidebar-section">
            <label className="section-label">Test Cases</label>
            <TestCaseEditor cases={testCases} onChange={setTestCases} />
          </div>

          {/* Pipeline visualizer */}
          <div className="sidebar-section">
            <label className="section-label">Pipeline</label>
            <div className="pipeline">
              <PipelineStep num={1} label="Gemini generates solution" status={pipelineState.generate} />
              <div className="pipeline-connector" />
              <PipelineStep num={2} label="Docker sandbox execution" status={pipelineState.docker} />
              <div className="pipeline-connector" />
              <PipelineStep num={3} label="Score against test cases" status={pipelineState.score} />
            </div>
          </div>

          {error && (
            <div className="error-bar"><AlertCircle size={13} /> {error}</div>
          )}

          <button className="btn-run" onClick={runPipeline} disabled={loading}>
            {loading
              ? <><Loader2 size={15} className="spin" /> Running Pipeline...</>
              : <><Play size={15} /> Run Pipeline</>}
          </button>
        </aside>

        {/* ── RIGHT: Results ── */}
        <main className="main-content">
          {!result && !loading && (
            <div className="empty-state">
              <div className="empty-icon"><Zap size={40} color="#1e293b" /></div>
              <h3>Ready to evaluate</h3>
              <p>Select a problem, configure test cases, and hit <strong>Run Pipeline</strong>.</p>
              <div className="how-it-works">
                <div className="how-step"><span>1</span>Gemini AI generates a Python solution</div>
                <div className="how-arrow">→</div>
                <div className="how-step"><span>2</span>Runs inside Docker sandbox safely</div>
                <div className="how-arrow">→</div>
                <div className="how-step"><span>3</span>Scored against your test cases</div>
              </div>
            </div>
          )}
          {loading && (
            <div className="empty-state">
              <Loader2 size={44} color="#22d3ee" className="spin" />
              <h3>Pipeline running...</h3>
              <p>Generating solution and executing in Docker sandbox</p>
            </div>
          )}
          {result && <ResultsPanel result={result} onReset={reset} />}
        </main>
      </div>
    </div>
  );
}
