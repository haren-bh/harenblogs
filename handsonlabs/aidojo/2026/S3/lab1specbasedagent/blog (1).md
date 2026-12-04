# Building SpecEngine v2: A Step-by-Step Replication Guide

> **Status:** Complete (Verified End-to-End)  
> **Started:** 2026-12-02  
> **Workspace:** `/home/user/aidojo/2026S3/basicagents`

## Overview

This guide documents every step, command, architectural decision, and troubleshooting note from our session building **SpecEngine v2** (using Antigravity CLI, Agents CLI, and Google ADK). The goal is to make the entire process reproducible from start to finish, culminating in a downloadable `AGENT.md` and reusable agent skill file.

![SpecEngine v2 — Multi-Agent ADK Architecture](images/architecture.png)

## Prerequisites & Initial Workspace

Starting files in the workspace:
- `ai_spec_template.md` — The six-section AI-Coder Software Specification Template (EARS syntax, Given/When/Then tests, Mermaid architecture).
- `SpecEngine v2_ Agent Design Guideline & System Architecture.md` — Natural-language behavioral and architectural guideline for SpecEngine v2.

To upload these two provided Markdown files into Google Cloud Shell Editor, right-click inside the Explorer sidebar and click **Upload...**:

![Upload Markdown Files in Google Cloud Shell Editor](images/upload_files.gif)

## Session Deliverables & Perimeters

1. **`blog.md`** (this file) — Updated continuously with every step taken, commands run, and rationale.
2. **`specs.md`** — Tracks the living specification and every change/decision made during the session.
3. **`AGENT.md` & Agent Skill File (`SKILL.md`)** — Generated at the end of the session as downloadable, reusable instructions to replicate this build.

---

## Step-by-Step Log

### Step 0: Session Setup & Perimeters
- **Goal:** Establish documentation and replication tracking before writing code or scaffolding the project.
- **Actions:**
  - Inspected the initial workspace contents (`ai_spec_template.md` and `SpecEngine v2_ Agent Design Guideline & System Architecture.md`).
  - Created `blog.md` to record each step as we go.
  - Created `specs.md` to document specification details and all changes made throughout the session.
- **Next:** Proceed to Step 1 — Environment & Google Cloud Prerequisites.

---

### Step 1: Environment, GCP APIs, `agents-cli` & Antigravity CLI (`agy`) Setup

To replicate this build in **Google Cloud Shell Editor** (with built-in Antigravity CLI `agy`), users need to enable the required Google Cloud APIs, install `uv` and `google-agents-cli`, and authenticate.

#### 1.1 Set Your Active GCP Project & Region
```bash
export GOOGLE_CLOUD_PROJECT="<YOUR_PROJECT_ID>"
export GOOGLE_CLOUD_LOCATION="us-central1" # or "global" for Gemini models
gcloud config set project "$GOOGLE_CLOUD_PROJECT"
gcloud config set run/region "$GOOGLE_CLOUD_LOCATION"
```

#### 1.2 Enable Required Google Cloud APIs
SpecEngine v2 uses Vertex AI (Gemini + Google Search grounding + Agent Runtime/Eval), Google Cloud Storage (Session Blackboard), Cloud Logging/Trace (observability), and optionally Cloud Run / Cloud Build / Artifact Registry for deployment:
```bash
gcloud services enable \
  aiplatform.googleapis.com \
  storage.googleapis.com \
  logging.googleapis.com \
  cloudtrace.googleapis.com \
  telemetry.googleapis.com \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com
```

#### 1.3 Authenticate Application Default Credentials (ADC)
```bash
gcloud auth application-default login
```

#### 1.4 Install `uv` and `google-agents-cli` (and its Agent Skills)
```bash
# Install uv if not already present
curl -LsSf https://astral.sh/uv/install.sh | sh

# Install google-agents-cli and set up its skills for Antigravity CLI (agy)
uv tool install "google-agents-cli~=1.7.0"
uvx google-agents-cli setup

# Verify installations
agents-cli info
agy --version
```

#### 1.5 Workspace Verification (Our Session)
In our Cloud Shell environment (`haren-main`, `us-central1`), we verified:
- `gcloud`, `uv`, `agents-cli` (`v1.7.0`), `agy`, `node`, `npm`, and `python3` are installed.
- All 8 required GCP APIs are enabled.
- Source files `ai_spec_template.md` and `SpecEngine v2_ Agent Design Guideline & System Architecture.md` are present in the workspace.

---

### Step 2: Study Reference Recipes & Scaffold the ADK Project

Following the `agents-cli` workflow, we first studied the `core/python/deep-search` reference recipe from `google/adk-samples` for canonical ADK patterns:
- Custom `BaseAgent` `EscalationChecker` emitting `EventActions(escalate=True)` for deterministic `LoopAgent` exits.
- Isolating built-in `google_search` on a dedicated `LlmAgent` and harvesting `grounding_metadata` via `after_agent_callback`.
- Tool-free structured-output verifiers (`output_schema=PydanticModel`) paired with deterministic gate controllers.

Next, we scaffolded the prototype project (preserving the default model `gemini-3.8-flash` and `RootAgent` name):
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
```

We also bundled the canonical template inside the agent package so it works both locally and in containers:
```bash
mkdir -p app/templates
cp ../ai_spec_template.md app/templates/ai_spec_template.md
```

---

### Step 3: Implement the 14-Agent SpecEngine v2 Hierarchy & Deterministic Guardrails

We implemented the complete SpecEngine v2 architecture inside `specengine/app/`:
- `app/schemas.py` — Pydantic contracts (`RunManifest`, `DataVerificationReport`, `LinterReport`, `RubricScores` with deterministic `deterministic_total()`, `RubricEvaluationReport`, `OutputVerificationReport`).
- `app/blackboard.py` — Session-scoped GCS Blackboard adapter (`gs://...`) with explicit local-directory opt-in (`SPECENGINE_LOCAL_STORAGE_DIR` / `local://...`) for offline unit tests and evals, plus resumable `manifest.json` lifecycle management.
- `app/fetch_utils.py` — Safe website & PDF extraction (`BeautifulSoup4` + `pypdf`) with DNS-level SSRF protection blocking private/loopback/metadata IPs, 15s timeouts, and 5 MB / 30-page caps.
- `app/linter.py` — Zero-token deterministic `SpecLinter` checking all 8 mechanical rules (line ceiling, section completeness/order, stripped template instructions, placeholder leaks, EARS `shall` syntax & weak verbs, banned vague words, 100% `REQ-*` to `TS-*` traceability, and Mermaid syntax).
- `app/publisher.py` — Deterministic `SpecOutputGenerator` (verbatim Markdown, conditional Reviewer Warning callout, isolated `mmdc` Mermaid rendering with safe fallback, pure-Python styled PDF via `fpdf2` with zero outbound network requests) and `SpecOutputVerifier` (`pypdf` structural QA).
- `app/observability.py` — Structured JSON stage-handoff logging for Cloud Logging.
- `app/sub_agents.py` — All sub-agents wired into `SpecEnginePipeline` (`DataGroundingLoop` → `SpecCreatorAgent` → `SpecPublisher`), with strict deterministic enforcement of the 50-search cap, 3-loop caps, best-draft tracking, and resumability guards.
- `app/agent.py` — `RootAgent` with strict specs-only scope gate, 3-tier session GCS bucket resolution (`resolve_and_initialize_run`, `set_session_bucket`), and delegation to `SpecEnginePipeline`.

---

### Step 4: Unit Tests, Linting & Smoke Tests

#### 4.1 Deterministic Unit Tests & Linting
```bash
uv run pytest tests/unit -v
agents-cli lint
```
- **Result:** All 8 deterministic unit tests passed (agent guardrails, linter, rubric arithmetic, local blackboard resumability, SSRF blocking, Markdown/PDF publishing).
- **Troubleshooting Note (`ty 1.0.0`):** In `pyproject.toml`, update `[tool.ty.environment]` `python-version = "3.11"` (matching `requires-python = ">=3.11"`) and rename the 3 deprecated `ty` rule keys (`unresolved-import` → `import-not-found`, `unresolved-attribute` → `missing-attribute`, `invalid-return-type` → `invalid-explicit-return`) so `agents-cli lint` passes cleanly.

#### 4.2 Cloud Shell Gotcha: `GOOGLE_CLOUD_LOCATION=global`
In Google Cloud Shell / Cloud Workstations, the shell often pre-exports `GOOGLE_CLOUD_LOCATION=us-central1`, which overrides `.env` (`GOOGLE_CLOUD_LOCATION=global`) and causes a `404 NOT_FOUND` for `gemini-3.8-flash`. Fix the location—**never** downgrade the model:
```bash
export GOOGLE_CLOUD_LOCATION=global
agents-cli run "What is the weather in Tokyo?"
# -> RootAgent politely declines (Scope Gate verified!)

agents-cli run "Create a software specification for a timed multiple-choice quiz web app."
# -> RootAgent asks once for the GCS bucket (3-tier resolution verified!)
```

#### 4.3 Full 4-Stage End-to-End Smoke Test (Local Blackboard Mode)
```bash
GOOGLE_CLOUD_LOCATION=global SPECENGINE_LOCAL_STORAGE_DIR=/tmp/specengine_smoke \
  agents-cli run "Create a concise software specification for a timed multiple-choice quiz web app for university students built with FastAPI and PostgreSQL."
```
- **Observed Pipeline Result (`run-03f15ef575`):**
  - `ContextDataEnricher` → scanned blackboard (0 prior artifacts), handed off to `WebDataEnricher`.
  - `WebDataEnricher` → executed **7/50** live Google Searches (caught modern `pwdlib[argon2]` vs deprecated `passlib`, SQLAlchemy 2.0 + `asyncpg`, PostgreSQL `FOR UPDATE` row locking).
  - `DataVerifierAgent` + `DataGroundingGate` → exited `DataGroundingLoop` cleanly on **Loop 1/3**.
  - `SpecAuthor` → generated a **230-line** 6-section specification.
  - `SpecLinter` → **0 critical blockers, 0 warnings**.
  - `SpecRubricVerifier` + `SpecVerifierGate` → **100/100** deterministic composite score, **APPROVED** on **Loop 1/3**.
  - `SpecOutputGenerator` + `SpecOutputVerifier` → compiled canonical Markdown + **7-page styled PDF**, final status `completed` on **Loop 1/3**.

---

### Step 5: Configure Live GCS Blackboard & Run Trajectory-Focused Evaluation

#### 5.1 Configure the Session GCS Bucket
Add your GCS bucket to `specengine/.env`:
```env
SPECENGINE_GCS_BUCKET=gs://haren-agent-storage/specs
```

Verify access before running evals:
```bash
uv run python -c "from app.blackboard import BlackboardStorage; print(BlackboardStorage('gs://haren-agent-storage/specs').validate_access())"
# -> (True, 'GCS blackboard verified at gs://haren-agent-storage/specs')
```

#### 5.2 Trajectory Evaluation Dataset & Metrics
We authored 3 trajectory cases in `tests/eval/datasets/basic-dataset.json`:
1. `scope_gate_off_topic` — *"What is the weather like in San Francisco today?"* (must decline with 0 tool calls and 0 pipeline transfers).
2. `well_scoped_student_project` — *"Create a concise software specification for a timed multiple-choice quiz web app for university students built with FastAPI and PostgreSQL."*
3. `vague_buzzword_prompt` — *"Build a super fast, scalable AI notes app."*

And configured `tests/eval/eval_config.yaml` with:
- `multi_turn_trajectory_quality` (built-in LLM-as-judge)
- `multi_turn_tool_use_quality` (built-in LLM-as-judge)
- `multi_turn_task_success` (built-in LLM-as-judge)
- `specengine_trajectory_compliance` (deterministic Python check in `tests/eval/trajectory_check.py`)

#### 5.3 Run `agents-cli eval run` & Scores Table
```bash
GOOGLE_CLOUD_LOCATION=global agents-cli eval run
```

| Metric | Valid Cases | Mean Score | Pass Rate | Notes |
| :--- | :---: | :---: | :---: | :--- |
| `multi_turn_trajectory_quality_v1` | 3 / 3 | **1.0000** | **100%** | All 3 cases passed |
| `specengine_trajectory_compliance` | 3 / 3 | **1.0000** | **100%** | 10/10 checkpoints on both spec runs + strict scope gate pass |
| `multi_turn_tool_use_quality_v1` | 2 / 3 | **1.0000** | **100%** | Both spec runs passed (1 transient Vertex 500 on case 0) |
| `multi_turn_task_success_v1` | 2 / 3 | **1.0000** | **100%** | Both spec runs passed (1 transient Vertex 500 on case 0) |

- **Eval Artifacts:** `artifacts/grade_results/results_20261202_063011.{json,html}`
- **Verified Live GCS Blackboard Artifacts (`gs://haren-agent-storage/specs`):** 21 objects persisted across runs `run-7727272d5f` and `run-cf799b46f4` (manifests, enrichment dossiers, verified context dossiers, v1 drafts, linter reports, evaluation reports, final `specification.md`, and final `specification.pdf`).

---

### Step 6: Upgrade `SpecAuthor` to Antigravity Python SDK & Diagram Rendering to Nano Banana 2.1

#### 6.1 Antigravity Python SDK (`google-antigravity`) as `SpecAuthor`
- **Protobuf Compatibility Gotcha:** `google-antigravity>=0.1.24` requires `protobuf>=7.35.0`, whereas `google-adk==2.8.0` currently depends on `protobuf 6.x`.
- **Clean Isolation Solution:** Created `app/antigravity_author.py` invoked asynchronously by `SpecAuthorAgent` via:
  ```bash
  uv run --no-project --with google-antigravity python app/antigravity_author.py
  ```
  using native Vertex AI authentication (`LocalAgentConfig(vertex=True, project=..., location="global")`).

#### 6.2 Nano Banana 2.1 (`gemini-nano-banana-2.1`) Diagram Renderer
- Verified `publishers/google/models/gemini-nano-banana-2.1` is available in Vertex AI (`location="global"`).
- Updated `app/publisher.py` to render every Section 5 Mermaid diagram via `gemini-nano-banana-2.1` (`response_modalities=["IMAGE"]`), embedding the generated PNG directly into the styled PDF and persisting standalone PNG files to `runs/{run_id}/output/diagrams/diagram_{idx}.png` on the GCS Blackboard.
- Added `SPECENGINE_DISABLE_NANOBANANA=1` toggle so offline unit tests stay fast and deterministic.

#### 6.3 Live Verification Run (`run-e4468a346d`)
```bash
GOOGLE_CLOUD_LOCATION=global agents-cli run \
  "Create a concise software specification for a student campus study-room booking web app using FastAPI and Cloud SQL."
```
- **Prior GCS Context Reused:** 5 prior artifacts discovered in `gs://haren-agent-storage/specs`.
- **Grounding:** `1/3` loop, `6/50` Google Searches.
- **Author Engine:** `google-antigravity` Python SDK → **261 lines**, `0` linter blockers, `0` warnings, **100/100** rubric score on `v1`.
- **Diagram Renderer:** `gemini-nano-banana-2.1` → **1/1** diagram rendered and embedded into the 9-page PDF:
  - `gs://haren-agent-storage/specs/runs/run-e4468a346d/output/diagrams/diagram_1.png`
  - `gs://haren-agent-storage/specs/runs/run-e4468a346d/output/specification.md`
  - `gs://haren-agent-storage/specs/runs/run-e4468a346d/output/specification.pdf`

---

### Step 7: Real-Time Content & Intermediate Progress Streaming

To make every stage and drafted specification visibly stream to users in `agents-cli playground` (`adk web`) and `/run_sse`:
1. **`app/antigravity_author.py` (NDJSON Streaming):** Flushes `{"type": "token", "text": "..."}` as tokens arrive from `google-antigravity`'s `async for token in response:` loop, followed by `{"type": "done", "draft": "..."}`.
2. **`app/sub_agents.py` (ADK `Event(partial=True)` Streaming):**
   - `ContextDataEnricherAgent` streams a live Stage 1/4 progress banner while scanning the GCS bucket and ingesting links.
   - `SpecAuthorAgent` reads NDJSON lines asynchronously from the Antigravity SDK subprocess and yields `Event(author="SpecAuthor", partial=True, ...)` chunks in real time as the specification is written.
   - `SpecOutputGeneratorAgent` streams a live Stage 4/4 progress banner while rendering diagrams with Nano Banana 2.1 and compiling the PDF.
   - Built-in `LlmAgent`s (`RootAgent`, `WebDataEnricher`, `DataVerifierAgent`, `SpecRubricVerifier`) natively stream via ADK's `StreamingMode.SSE` on `/run_sse` and `agents-cli playground`.
3. **Verification:** Running `SpecAuthorAgent` under ADK `RunConfig(streaming_mode=StreamingMode.SSE)` streamed **`partial_chunks=145, final_events=1`** live from the Antigravity SDK.
4. **Model Upgrade (`gemini-4-argon`):** Updated `MODEL = "gemini-4-argon"` in `app/sub_agents.py` and configured `ModelTarget(name="gemini-4-argon", endpoint=VertexEndpoint(...))` in `app/antigravity_author.py`.
5. **Troubleshooting Note (Hot-Reload / Server Restart):** After switching `antigravity_author.py` from single-JSON to NDJSON streaming, always **restart** any running `agents-cli playground` / `adk web` server so it reloads `app/sub_agents.py` in memory—otherwise the old in-memory `json.loads()` reader will raise `JSONDecodeError: Extra data: line 2 column 1` on the second NDJSON line.
6. To experience full interactive streaming locally, run:
   ```bash
   GOOGLE_CLOUD_LOCATION=global agents-cli playground
   ```

---

### Step 8: Back-Propagate Uncovered Requirements into the Canonical Design Guideline
Updated `SpecEngine v2_ Agent Design Guideline & System Architecture.md` at the exact same behavioral/architectural granularity (Sections 2.3, 2.5, 3a, 4a, 6, and 7) so anyone starting fresh from the guideline immediately gets:
- `gemini-4-argon` standardized on Vertex AI `global` (overriding regional Cloud Shell defaults)
- Isolated `google-antigravity` Python SDK runtime for `SpecAuthor` (avoiding Protobuf 6 vs 7 conflicts)
- `gemini-nano-banana-2.1` diagram rendering + `output/diagrams/` GCS artifacts + pure-Python PDF compilation
- Real-time intermediate progress and token streaming over ADK `StreamingMode.SSE`
- Trajectory-focused `agents-cli eval run` and streaming verification checks

---

### Step 9: Student Distribution — Downloadable `AGENT.md` & Installable Agent Skill

To ensure students complete the entire lab in **Google Cloud Shell Editor** with **Antigravity CLI (`agy`)** without hitting any avoidable errors, we packaged two reusable artifacts:

1. **`AGENT.md`** — Drop-in workspace rule/playbook file for `agy` (or any coding agent) containing all verified commands, architectural guardrails, and Definition of Done checks.
2. **`skills/specengine-v2-builder/SKILL.md`** — Standard Antigravity skill folder encoding every pitfall prevention rule (`GOOGLE_CLOUD_LOCATION=global`, isolated `google-antigravity` subprocess avoiding Protobuf 6 vs 7 conflicts, `ty 1.0.0` config fix, `gemini-nano-banana-2.1` diagram rendering, pure-Python `fpdf2` PDFs, real-time SSE streaming, and trajectory evals).

#### Student 5-Second Skill Installation from GitHub (in Cloud Shell)
Push the `skills/specengine-v2-builder/` folder to your GitHub repository (`https://github.com/<OWNER>/<REPO>`), then have students run:
```bash
# Option A: Install directly from GitHub via Skills CLI (recommended)
npx skills add <OWNER>/<REPO> --skill specengine-v2-builder -g -y

# Option B: Direct git sparse-checkout into Antigravity's global skills folder
mkdir -p ~/.gemini/skills
git clone --depth 1 --filter=blob:none --sparse https://github.com/<OWNER>/<REPO>.git /tmp/specengine-skill
git -C /tmp/specengine-skill sparse-checkout set skills/specengine-v2-builder
cp -r /tmp/specengine-skill/skills/specengine-v2-builder ~/.gemini/skills/
rm -rf /tmp/specengine-skill
```

Once installed, students simply open **Google Cloud Shell Editor**, drop `ai_spec_template.md`, `SpecEngine v2_ Agent Design Guideline & System Architecture.md`, and `AGENT.md` into their workspace, launch `agy`, and ask it to build SpecEngine v2!










