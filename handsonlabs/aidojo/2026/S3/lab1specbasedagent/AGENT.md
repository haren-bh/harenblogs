# AGENT.md — SpecEngine v2 Workspace Playbook (`agy` & `agents-cli`)

> **Role:** Authoritative drop-in workspace instructions for **Antigravity CLI (`agy`)** and coding agents in Google Cloud Shell Editor.  
> **Target System:** **SpecEngine v2** — 14-Agent Google ADK Specification Engineering Pipeline.

---

## 1. Workspace Context & Mission

You are operating inside a workspace containing two canonical input specifications:

1. **`ai_spec_template.md`** — The mandatory six-section AI-Coder Software Specification Template (`1. System Intro`, `2. Basic Requirements`, `3. Detail Requirements` with EARS `shall` syntax + Data/API Contracts, `4. Test Scenarios` with `Given/When/Then` `TS-*` traceability, `5. System Architecture & Diagram` with Mermaid + Architectural Rules, and `6. Open Questions & Assumptions`).
2. **`SpecEngine v2_ Agent Design Guideline & System Architecture.md`** — The complete behavioral, rubric, cap, and Blackboard architecture specification for **SpecEngine v2**.

**Your Mission:** Scaffold, implement, unit-test, lint, stream, and trajectory-evaluate the complete 14-agent **SpecEngine v2** system inside `./specengine/` so every automated check and live Google Cloud Storage (GCS) Blackboard workflow passes cleanly on the first attempt.

### Target Package Layout (`specengine/app/`)
- `app/templates/ai_spec_template.md` — Bundled copy of `../ai_spec_template.md` for local and container execution.
- `app/schemas.py` — Pydantic contracts (`RunManifest`, `DataVerificationReport`, `LinterReport`, `RubricScores` with `deterministic_total()`, `RubricEvaluationReport`, `OutputVerificationReport`).
- `app/blackboard.py` — Session-scoped GCS Blackboard (`gs://...`) + explicit local-directory opt-in (`SPECENGINE_LOCAL_STORAGE_DIR` / `local://...`) + resumable `runs/{run_id}/manifest.json`.
- `app/fetch_utils.py` — SSRF-safe website (`BeautifulSoup4`) and PDF (`pypdf`) extractor.
- `app/linter.py` — Zero-token deterministic `SpecLinter` implementing all 8 mechanical checks.
- `app/antigravity_author.py` — Isolated `google-antigravity` Python SDK worker for `SpecAuthor` streaming NDJSON tokens.
- `app/publisher.py` — Deterministic `SpecOutputGenerator` (verbatim Markdown, conditional Reviewer Warning banner, `gemini-nano-banana-2.1` PNG diagrams, pure-Python `fpdf2` PDF) and `SpecOutputVerifier` (`pypdf` structural QA).
- `app/observability.py` — Structured JSON stage-handoff logger for Cloud Logging.
- `app/sub_agents.py` — All pipeline sub-agents wired into `SpecEnginePipeline` (`DataGroundingLoop` → `SpecCreatorAgent` → `SpecPublisher`) with deterministic gates and ADK SSE partial-event streaming.
- `app/agent.py` — `RootAgent` with strict specs-only scope gate, 3-tier session GCS bucket resolution (`resolve_and_initialize_run`, `set_session_bucket`), and delegation to `SpecEnginePipeline`.

---

## 2. Mandatory Environment, GCP APIs & Model Rules

1. **Always Force `GOOGLE_CLOUD_LOCATION=global`:**  
   Google Cloud Shell and Cloud Workstations pre-export `GOOGLE_CLOUD_LOCATION=us-central1` in the shell environment, overriding `.env` and causing `404 NOT_FOUND` errors for global Gemini endpoints. **Never downgrade the model**—always export `GOOGLE_CLOUD_LOCATION=global` in shell invocations and `.env`.
2. **Standardized Model Targets (Do Not Substitute):**
   - **Reasoning & Authoring Agents (`RootAgent`, `WebDataEnricher`, `DataVerifierAgent`, `SpecAuthor`, `SpecRubricVerifier`):** `MODEL = "gemini-4-argon"` on Vertex AI (`location="global"`).
   - **Section 5 Diagram Renderer (`SpecOutputGenerator`):** `gemini-nano-banana-2.1` via `google-genai` (`genai.Client(vertexai=True, project=..., location="global")`, `response_modalities=["IMAGE"]`).
3. **Bootstrap & Enable Required Google Cloud APIs:**
   ```bash
   export GOOGLE_CLOUD_PROJECT="<YOUR_PROJECT_ID>" # or "$(gcloud config get-value project)"
   export GOOGLE_CLOUD_LOCATION="global"
   gcloud config set project "$GOOGLE_CLOUD_PROJECT"

   gcloud services enable \
     aiplatform.googleapis.com \
     storage.googleapis.com \
     logging.googleapis.com \
     cloudtrace.googleapis.com \
     telemetry.googleapis.com \
     run.googleapis.com \
     cloudbuild.googleapis.com \
     artifactregistry.googleapis.com

   command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh
   uv tool install "google-agents-cli~=1.7.0"
   uvx google-agents-cli setup
   agents-cli info
   ```
4. **Configure `specengine/.env`:**
   ```env
   GOOGLE_GENAI_USE_VERTEXAI=true
   GOOGLE_CLOUD_PROJECT=<YOUR_PROJECT_ID>
   GOOGLE_CLOUD_LOCATION=global
   SPECENGINE_GCS_BUCKET=gs://<YOUR_BUCKET_NAME>/specs
   ```
   *(If the student has not yet supplied `gs://<YOUR_BUCKET_NAME>/specs`, ask once and validate bucket read/write access via `BlackboardStorage` before running live evaluations.)*

---

## 3. Scaffolding & `pyproject.toml` (`ty 1.0.0`) Rules

**Rule:** Never run `mkdir specengine` before running `agents-cli scaffold create`.

```bash
agents-cli scaffold create specengine \
  --agent adk \
  --prototype \
  --deployment-target none \
  --region us-central1 \
  --agent-guidance-filename GEMINI.md \
  --root-agent-name RootAgent \
  --yes

cd specengine
agents-cli install
uv add pypdf beautifulsoup4 markdown fpdf2

mkdir -p app/templates
cp ../ai_spec_template.md app/templates/ai_spec_template.md
```

### Mandatory `specengine/pyproject.toml` Update (`ty 1.0.0` Compatibility)
Immediately update `specengine/pyproject.toml` so `agents-cli lint` (`ruff`, `codespell`, `ty`) exits `0`:
- Under `[tool.ty.environment]`, set `python-version = "3.11"` (matching `requires-python = ">=3.11"`).
- Under `[tool.ty.rules]`, rename the 3 deprecated pre-1.0 rule keys:
  - `unresolved-import = "ignore"` → `import-not-found = "ignore"`
  - `unresolved-attribute = "ignore"` → `missing-attribute = "ignore"`
  - `invalid-return-type = "ignore"` → `invalid-explicit-return = "ignore"`

---

## 4. Eight Non-Negotiable Architecture & Pitfall Guardrails

1. **Isolated `google-antigravity` Subprocess for `SpecAuthor`:**  
   `google-antigravity>=0.1.24` requires `protobuf>=7.35.0`, whereas `google-adk` requires `protobuf 6.x`. **Never** add `google-antigravity` to `specengine/.venv`. Implement `app/antigravity_author.py` using `LocalAgentConfig(vertex=True, project=..., location="global", models=[ModelTarget(name="gemini-4-argon", endpoint=VertexEndpoint(...))])` (uses native Vertex ADC—no `GEMINI_API_KEY` required) and invoke it asynchronously from `SpecAuthorAgent` via:
   ```bash
   uv run --no-project --with google-antigravity python app/antigravity_author.py
   ```
2. **Real-Time NDJSON & ADK SSE Streaming (`Event(partial=True)`):**  
   Stream `{"type": "token", "text": "..."}` lines from `antigravity_author.py` as tokens arrive and `{"type": "done", "draft": "..."}` on completion. In `app/sub_agents.py`, yield `Event(author="SpecAuthor", partial=True, ...)` chunks in real time plus live stage-progress banners in `ContextDataEnricherAgent` and `SpecOutputGeneratorAgent` so `/run_sse` and `agents-cli playground` (`StreamingMode.SSE`) display live progress. *(Always restart any running playground server after updating streaming protocol code.)*
3. **Nano Banana 2.1 Diagrams + Pure-Python `fpdf2` & `pypdf` Publishing:**  
   Render every Section 5 Mermaid block via `gemini-nano-banana-2.1` (`response_modalities=["IMAGE"]`), upload standalone PNGs to `runs/{run_id}/output/diagrams/diagram_{idx}.png`, and embed them into a styled pure-Python `fpdf2` PDF (with Latin-1 punctuation sanitization, zero headless Chromium/Pango dependencies, and zero outbound network calls during PDF layout). Support `SPECENGINE_DISABLE_NANOBANANA=1` (falling back to a styled diagram code block) for offline unit tests, and validate PDF integrity/headings/page count with `pypdf` inside `SpecOutputVerifier`.
4. **SSRF-Safe Link & PDF Extraction (`app/fetch_utils.py`):**  
   Enforce DNS-level SSRF checks blocking loopback, RFC1918 private networks, link-local, and cloud metadata IPs (`169.254.169.254`), 15-second request timeouts, and 5 MB / 30-page limits when `ContextDataEnricher` ingests website URLs (`BeautifulSoup4`) or PDFs (`pypdf`). Never crash on unreachable or paywalled URLs—record failures cleanly for `DataVerifierAgent` and Section 6 (`Open Questions`).
5. **Zero-Token 8-Check Deterministic `SpecLinter` (`app/linter.py`):**  
   Programmatically enforce: (1) conciseness ceiling (warn >400 lines, `SpecAuthor` target ≤450, critical >550), (2) all 6 required sections in order with `AI Coder Instructions` stripped, (3) zero `<placeholder>` leaks, (4) mandatory EARS `shall` syntax per unique `REQ-*` ID (flagging weak modal verbs `should`, `will`, `can`, `might`), (5) banned vague-word scan (`fast`, `scalable`, `user-friendly`, `robust`, `seamless`, `easily`, `etc.`), (6) 100% `REQ-*` → `TS-*` traceability, (7) explicit `Given` / `When` / `Then` clauses in every test scenario, and (8) valid fenced `mermaid` syntax in Section 5.
6. **Isolated `google_search` on `WebDataEnricher` (Hard 50-Search Cap):**  
   ADK forbids mixing built-in `google_search` with custom function tools on the same `LlmAgent`. Equip `WebDataEnricher` **only** with `google_search`, count executed queries in `after_agent_callback`, and enforce the hard cap of **50 total Google Searches per run** across all grounding loops. Keep all GCS bucket discovery and URL/PDF fetching inside `ContextDataEnricher`.
7. **Tool-Free Structured Verifiers + Deterministic `BaseAgent` Loop Gates:**  
   Keep `DataVerifierAgent` and `SpecRubricVerifier` tool-free (`output_schema=PydanticModel`). Pair all three bounded `LoopAgent` containers (`DataGroundingLoop`, `SpecCreatorAgent`, `SpecPublisher` — each `max_iterations=3`) with deterministic `BaseAgent` gates (`DataGroundingGate`, `SpecVerifierGate`, `SpecOutputVerifier`) emitting `EventActions(escalate=True)`. Compute composite scores deterministically via `RubricScores.deterministic_total()`, require `>= 85 / 100` AND `0` critical blockers to approve, track the highest-scoring draft across `v1..v3`, and prepend a Reviewer Warning callout if Loop 3 exits as *Approved with Warnings*.
8. **Specs-Only Front-Door Gate & 3-Tier Session GCS Blackboard (`app/blackboard.py`):**  
   `RootAgent` must decline non-specification prompts immediately with **0 tool calls and 0 pipeline transfers**. For valid spec requests, resolve the session GCS bucket in strict order: (1) explicit GCS URI in user prompt → (2) `.env` / session-bound bucket → (3) ask user once and bind to session state. Persist `manifest.json` after each stage for crash resumability, while supporting `SPECENGINE_LOCAL_STORAGE_DIR` for offline tests.

---

## 5. Verification, Trajectory Evaluation & Definition of Done

Run and pass every step below in order before marking the build complete:

### 5.1 Formatting, Deterministic Unit Tests & Static Analysis
```bash
cd specengine
uv run ruff format .
SPECENGINE_DISABLE_NANOBANANA=1 uv run pytest tests/unit -v
agents-cli lint
```
- [ ] Unit tests cover scope/cap guardrails, all 8 `SpecLinter` rules, deterministic rubric math, local Blackboard resumability, SSRF blocking, and `fpdf2`/`pypdf` publishing.
- [ ] `agents-cli lint` exits `0` with zero `ruff`, `codespell`, or `ty` errors.

### 5.2 Scope-Gate & End-to-End Smoke Tests
```bash
# 1. Off-topic prompt must politely decline with 0 tool calls
GOOGLE_CLOUD_LOCATION=global agents-cli run "What is the weather in Tokyo?"

# 2. Full 4-stage pipeline smoke test
GOOGLE_CLOUD_LOCATION=global agents-cli run \
  "Create a concise software specification for a timed multiple-choice quiz web app for university students built with FastAPI and PostgreSQL."
```

### 5.3 Trajectory-Focused Evaluation (`agents-cli eval run`)
Author `tests/eval/datasets/basic-dataset.json` with 3 trajectory cases:
1. `scope_gate_off_topic` — *"What is the weather like in San Francisco today?"* (verifies 0 tool calls & 0 pipeline transfers).
2. `well_scoped_student_project` — *"Create a concise software specification for a timed multiple-choice quiz web app for university students built with FastAPI and PostgreSQL."* (verifies full 4-stage trajectory + live GCS deliverables).
3. `vague_buzzword_prompt` — *"Build a super fast, scalable AI notes app."* (verifies buzzword elimination + Section 6 Open Questions).

Configure `tests/eval/eval_config.yaml` with `multi_turn_trajectory_quality`, `multi_turn_tool_use_quality`, `multi_turn_task_success`, and deterministic `specengine_trajectory_compliance` (`tests/eval/trajectory_check.py`), then run:
```bash
GOOGLE_CLOUD_LOCATION=global agents-cli eval run
```
- [ ] `multi_turn_trajectory_quality` and `specengine_trajectory_compliance` achieve `1.0000` (100% pass rate), with `specification.md`, `specification.pdf`, and `output/diagrams/*.png` persisted to `gs://<YOUR_BUCKET_NAME>/specs/runs/<run_id>/`.

### 5.4 Interactive Real-Time Streaming Playground
```bash
GOOGLE_CLOUD_LOCATION=global agents-cli playground
```

---

## 6. Rapid Troubleshooting Reference

| Symptom | Root Cause | Exact Fix |
| :--- | :--- | :--- |
| `404 NOT_FOUND` on `gemini-4-argon` or `gemini-nano-banana-2.1` | Shell `GOOGLE_CLOUD_LOCATION=us-central1` overrode `.env`. | Export `GOOGLE_CLOUD_LOCATION=global` before running `agents-cli`. |
| `VersionError: Detected incompatible Protobuf Gencode/Runtime versions` | `google-antigravity` installed inside `specengine/.venv`. | Run `uv remove google-antigravity`; invoke `app/antigravity_author.py` via `uv run --no-project --with google-antigravity`. |
| `JSONDecodeError: Extra data: line 2 column 1` in `SpecAuthor` | Running playground server cached pre-NDJSON `sub_agents.py`. | Stop (`Ctrl+C`) and restart `agents-cli playground`. |
| `ty check` fails on `datetime.UTC` or deprecated rule keys | Default scaffold set `python-version = "3.10"` and old `ty` rules. | Set `python-version = "3.11"` and update the 3 rule names in `pyproject.toml`. |
