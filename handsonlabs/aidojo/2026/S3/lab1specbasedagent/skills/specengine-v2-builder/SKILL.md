---
name: specengine-v2-builder
description: >-
  Guides students and coding agents (Antigravity CLI / agy) step-by-step to build,
  verify, stream, and evaluate the 14-agent SpecEngine v2 ADK system from
  ai_spec_template.md and SpecEngine v2_ Agent Design Guideline & System Architecture.md
  on Google Cloud without hitting common Cloud Shell, Protobuf, model-location, or
  linter errors. Activate whenever building, debugging, or replicating the SpecEngine v2 lab.
metadata:
  author: SpecEngine Lab Team
  license: Apache-2.0
  version: 2.0.0
  requires:
    bins:
      - gcloud
      - uv
      - agents-cli
---

# SpecEngine v2 Lab Builder Skill

Use this skill to orchestrate the complete **SpecEngine v2** multi-agent ADK build in **Google Cloud Shell Editor** with **Antigravity CLI (`agy`)** and **`agents-cli`**. It encodes every verified architecture pattern and pitfall fix so students complete the lab cleanly on the first pass.

---

## 1. Pre-Flight Checklist (Run First — Zero Surprises)

Before scaffolding or writing code, verify the student's environment and enable all 8 required Google Cloud APIs:

```bash
# 1. Verify student inputs exist in workspace
ls -la "ai_spec_template.md" "SpecEngine v2_ Agent Design Guideline & System Architecture.md"

# 2. Set active project and force GLOBAL Vertex AI location
# CRITICAL: Cloud Shell pre-exports GOOGLE_CLOUD_LOCATION=us-central1 which causes
# 404 NOT_FOUND on gemini-4-argon and gemini-nano-banana-2.1. Always use global!
export GOOGLE_CLOUD_PROJECT="$(gcloud config get-value project)"
export GOOGLE_CLOUD_LOCATION="global"

# 3. Enable all required Google Cloud APIs
gcloud services enable \
  aiplatform.googleapis.com \
  storage.googleapis.com \
  logging.googleapis.com \
  cloudtrace.googleapis.com \
  telemetry.googleapis.com \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com

# 4. Install uv and google-agents-cli (if missing)
command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh
uv tool install "google-agents-cli~=1.7.0"
uvx google-agents-cli setup
agents-cli info
```

Ask the student for their **Google Cloud Storage bucket** (e.g., `gs://<bucket>/<prefix>`) if they haven't provided one yet, and verify read/write access before running evals.

---

## 2. Scaffold the ADK Prototype Project

**Rule:** Never `mkdir specengine` before running `agents-cli scaffold create`.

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

# Bundle the canonical 6-section template inside app/
mkdir -p app/templates
cp ../ai_spec_template.md app/templates/ai_spec_template.md
```

### Mandatory `pyproject.toml` Fix (`ty 1.0.0` Compatibility)
Immediately update `specengine/pyproject.toml` so `agents-cli lint` passes with zero errors:
- Set `[tool.ty.environment]` → `python-version = "3.11"` (matches `requires-python = ">=3.11"`).
- Under `[tool.ty.rules]`, rename the 3 deprecated rule keys:
  - `unresolved-import = "ignore"` → `import-not-found = "ignore"`
  - `unresolved-attribute = "ignore"` → `missing-attribute = "ignore"`
  - `invalid-return-type = "ignore"` → `invalid-explicit-return = "ignore"`

### Configure `specengine/.env`
```env
GOOGLE_GENAI_USE_VERTEXAI=true
GOOGLE_CLOUD_PROJECT=<STUDENT_PROJECT_ID>
GOOGLE_CLOUD_LOCATION=global
SPECENGINE_GCS_BUCKET=gs://<STUDENT_BUCKET>/<PREFIX>
```

---

## 3. Architecture & Pitfall Prevention Rules

When implementing `specengine/app/`, strictly enforce these verified patterns:

| Component | Implementation Rule | Pitfall Prevented |
| :--- | :--- | :--- |
| **Model** | Standardize on `MODEL = "gemini-4-argon"` on Vertex AI `location="global"`. | Avoids regional 404 errors in Cloud Shell (`us-central1`). |
| **`SpecAuthor`** | Implement `app/antigravity_author.py` using `google-antigravity` Python SDK (`LocalAgentConfig(vertex=True, project=..., location="global", models=[ModelTarget(name="gemini-4-argon", endpoint=VertexEndpoint(...))])`), invoked via `uv run --no-project --with google-antigravity python app/antigravity_author.py`. | Prevents fatal `protobuf 7.35+` vs `google-adk` `protobuf 6.x` `VersionError`. Requires **no** `GEMINI_API_KEY`. |
| **Streaming** | Emit NDJSON (`{"type":"token","text":"..."}` and `{"type":"done","draft":"..."}`) from `antigravity_author.py`; yield `Event(partial=True, ...)` chunks in `SpecAuthorAgent`, `ContextDataEnricherAgent`, and `SpecOutputGeneratorAgent`. | Users see live stage progress and drafted Markdown streaming in `agents-cli playground` / `/run_sse`. |
| **Diagram Rendering** | Render all Section 5 Mermaid diagrams via `gemini-nano-banana-2.1` (`genai.Client(vertexai=True, location="global")`, `response_modalities=["IMAGE"]`); embed PNGs into the PDF and upload to `runs/{run_id}/output/diagrams/`. Add `SPECENGINE_DISABLE_NANOBANANA=1` opt-out for unit tests. | Crisp publication diagrams without needing headless Chromium or `mmdc`. |
| **PDF Compilation** | Use pure-Python `fpdf2` (with Latin-1 punctuation sanitization) + `pypdf` verification in `SpecOutputVerifier`. | Zero native OS/Pango/Chromium install failures in Cloud Shell or Docker. |
| **Google Search** | Isolate `google_search` ONLY in `WebDataEnricher` (zero custom tools). Count queries against the 50-search cap in `after_agent_callback`. | Respects ADK restriction against mixing built-in Google Search with custom function tools. |
| **Verifiers & Loops** | Keep `DataVerifierAgent` and `SpecRubricVerifier` tool-free with Pydantic `output_schema`. Pair them with deterministic `BaseAgent` gates (`DataGroundingGate`, `SpecVerifierGate`, `SpecOutputVerifier`) using `EventActions(escalate=True)`. | Guarantees exact rubric arithmetic, best-draft tracking, and hard 3-loop / 50-search caps. |
| **Blackboard** | Support live GCS (`gs://...`) plus explicit local opt-in (`SPECENGINE_LOCAL_STORAGE_DIR` / `local://...`) with resumable `manifest.json`. | Enables offline deterministic unit tests and resumable production runs. |

---

## 4. Verification & Trajectory Evaluation Workflow

Run these exact checks in order before declaring the lab complete:

### 4.1 Deterministic Unit Tests & Linter
```bash
cd specengine
uv run ruff format .
uv run pytest tests/unit -v
agents-cli lint
```
**Expected:** All deterministic unit tests pass (with `SPECENGINE_DISABLE_NANOBANANA=1` on publisher tests) and `agents-cli lint` exits `0`.

### 4.2 Scope Gate & Live Smoke Test
```bash
GOOGLE_CLOUD_LOCATION=global agents-cli run "What is the weather in Tokyo?"
# Expected: Polite specs-only decline with 0 tool calls.
```

### 4.3 Trajectory-Focused Evaluation (`agents-cli eval run`)
Configure `tests/eval/datasets/basic-dataset.json` with 3 trajectory cases:
1. `scope_gate_off_topic` — verifies 0 tool calls and 0 pipeline transfers.
2. `well_scoped_student_project` — verifies full 4-stage trajectory + live GCS deliverables.
3. `vague_buzzword_prompt` — verifies buzzword removal + Section 6 Open Questions.

Configure `tests/eval/eval_config.yaml` with:
- `multi_turn_trajectory_quality`
- `multi_turn_tool_use_quality`
- `multi_turn_task_success`
- `specengine_trajectory_compliance` (deterministic Python check in `tests/eval/trajectory_check.py`)

Run evaluation:
```bash
GOOGLE_CLOUD_LOCATION=global agents-cli eval run
```
**Expected:** `multi_turn_trajectory_quality` and `specengine_trajectory_compliance` score `1.0000` (100% pass rate), and live artifacts appear under `gs://<STUDENT_BUCKET>/<PREFIX>/runs/<run_id>/`.

### 4.4 Launch Interactive Streaming Playground
```bash
GOOGLE_CLOUD_LOCATION=global agents-cli playground
```

---

## 5. Rapid Troubleshooting Table

| Error Symptom | Root Cause | Exact Fix |
| :--- | :--- | :--- |
| `404 NOT_FOUND` for `gemini-4-argon` or `gemini-nano-banana-2.1` | Cloud Shell exported `GOOGLE_CLOUD_LOCATION=us-central1` overriding `.env`. | Run `export GOOGLE_CLOUD_LOCATION=global` before `agents-cli`. |
| `VersionError: Detected incompatible Protobuf Gencode/Runtime versions` | `google-antigravity` was added directly to the main ADK `.venv`. | Run `uv remove google-antigravity` and invoke `app/antigravity_author.py` via `uv run --no-project --with google-antigravity`. |
| `JSONDecodeError: Extra data: line 2 column 1` in `SpecAuthor` | Running `agents-cli playground` still has old non-streaming `sub_agents.py` in memory. | Stop (`Ctrl+C`) and restart `agents-cli playground`. |
| `ty check` fails on `datetime.UTC` or renamed rules | Scaffolded `pyproject.toml` defaulted `ty` to Python 3.10 and pre-1.0 rule names. | Set `[tool.ty.environment] python-version = "3.11"` and update the 3 rule names in `[tool.ty.rules]`. |
