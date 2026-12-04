# SpecEngine v2 — Living Specification & Change Log

> **Status:** `Complete` · **Version:** `1.0` · **Last Updated:** `2026-12-02`  
> **Source Guidelines:**
> - `SpecEngine v2_ Agent Design Guideline & System Architecture.md`
> - `ai_spec_template.md`

---

## 1. Session Perimeters & Deliverables

| Deliverable | File | Purpose | Update Cadence |
| :--- | :--- | :--- | :--- |
| Replication Blog / Guide | `blog.md` | Step-by-step narrative, commands, and decisions to replicate this session. | Continuous (updated at every step) |
| Living Spec & Change Log | `specs.md` | Documents architectural decisions, requirement refinements, and all changes made. | Continuous (updated on every change) |
| Agent Instructions | `AGENT.md` | Downloadable, reusable agent prompt/instruction file to replicate the build. | Generated at session end |
| Agent Skill File | `SKILL.md` (or skills package) | Downloadable, reusable Antigravity/agent skill capturing the workflow. | Generated at session end |

---

## 2. Change Log

| Version / Entry | Date | Area | Change Description | Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `CHG-001` | 2026-12-02 | Session Setup | Initialized `blog.md` and `specs.md` as living documentation perimeters; registered end-of-session deliverables (`AGENT.md` and agent skill file). | Ensure full reproducibility and change traceability from Step 0. |
| `CHG-002` | 2026-12-02 | Prerequisites & Tooling | Defined required GCP APIs (`aiplatform`, `storage`, `logging`, `cloudtrace`, `telemetry`, `run`, `cloudbuild`, `artifactregistry`), `google-agents-cli ~= 1.7.0`, and Cloud Shell Editor + `agy` orchestration workflow. | Establish reproducible environment bootstrap for users following the guide. |
| `CHG-003` | 2026-12-02 | Scaffolding | Scaffolded `specengine/` with `agents-cli scaffold create specengine --agent adk --prototype --deployment-target none --region us-central1 --agent-guidance-filename GEMINI.md --root-agent-name RootAgent --yes`. Added `pypdf`, `beautifulsoup4`, `markdown`, `fpdf2`. | Follow prototype-first ADK workflow; pure-Python PDF/HTML stack avoids missing Chromium/Pango system dependencies in Cloud Shell. |
| `CHG-004` | 2026-12-02 | Implementation | Built full 14-agent SpecEngine v2 hierarchy (`app/agent.py`, `app/sub_agents.py`, `app/schemas.py`, `app/blackboard.py`, `app/fetch_utils.py`, `app/linter.py`, `app/publisher.py`, `app/observability.py`) and bundled `app/templates/ai_spec_template.md`. | Satisfy all behavioral, cap, rubric, SSRF, and Blackboard requirements from the v2 design guideline. |
| `CHG-005` | 2026-12-02 | Lint & Tooling Fix | Updated `pyproject.toml` `[tool.ty.environment]` to `python-version = "3.11"` and migrated 3 renamed `ty 1.0.0` rule names (`import-not-found`, `missing-attribute`, `invalid-explicit-return`). | Ensure `agents-cli lint` (`ruff`, `codespell`, `ty`) exits 0. |
| `CHG-006` | 2026-12-02 | GCS Blackboard & Trajectory Eval | Configured `SPECENGINE_GCS_BUCKET=gs://haren-agent-storage/specs` in `specengine/.env`; authored 3-case trajectory dataset (`basic-dataset.json`), `eval_config.yaml` (`multi_turn_trajectory_quality`, `multi_turn_tool_use_quality`, `multi_turn_task_success`, `specengine_trajectory_compliance`), and deterministic `trajectory_check.py`. | Validate end-to-end multi-agent orchestration trajectory and GCS persistence via `agents-cli eval run`. |
| `CHG-007` | 2026-12-02 | Antigravity SDK Author & Nano Banana 2.1 Diagrams | Upgraded `SpecAuthor` to use `google-antigravity` Python SDK via isolated runner (`app/antigravity_author.py` invoked with `uv run --no-project --with google-antigravity`) to avoid protobuf 6 vs 7 conflicts with `google-adk`; upgraded `app/publisher.py` to render all Section 5 diagrams with `gemini-nano-banana-2.1`, embed them into the PDF, and upload PNGs to `runs/{run_id}/output/diagrams/`. | User requirement: author final specs via Antigravity SDK and render all diagrams with Nano Banana 2.1. |
| `CHG-008` | 2026-12-02 | Real-Time SSE Streaming | Converted `app/antigravity_author.py` to emit line-delimited JSON (`token`/`done`) events; updated `SpecAuthorAgent`, `ContextDataEnricherAgent`, and `SpecOutputGeneratorAgent` in `app/sub_agents.py` to yield intermediate `Event(partial=True, ...)` chunks and stage-progress events in real time over ADK `/run_sse` and `agents-cli playground`. | User requirement: stream intermediate progress and drafted content visibly to users. |
| `CHG-009` | 2026-12-02 | Model Upgrade (`gemini-4-argon`) | Updated `MODEL = "gemini-4-argon"` in `app/sub_agents.py` (shared with `app/agent.py`) and passed `ModelTarget(name="gemini-4-argon", endpoint=VertexEndpoint(...))` in `app/antigravity_author.py`. | Explicit user request to switch all ADK agents and Antigravity SDK author to `gemini-4-argon`. |
| `CHG-010` | 2026-12-02 | Guideline Back-Propagation | Synced all newly uncovered requirements (`gemini-4-argon` on Vertex `global`, isolated `google-antigravity` SDK `SpecAuthor`, `gemini-nano-banana-2.1` diagram rendering + `output/diagrams/`, pure-Python PDF compilation, real-time SSE streaming, and trajectory-focused `agents-cli eval`) back into `SpecEngine v2_ Agent Design Guideline & System Architecture.md` at matching behavioral/architectural granularity. | Keep the canonical design guideline fully authoritative for downstream replication. |
| `CHG-011` | 2026-12-02 | Final Lab Deliverables | Created downloadable `AGENT.md` and installable Antigravity skill `skills/specengine-v2-builder/SKILL.md` encoding all verified setup steps, guardrails, and Cloud Shell pitfall fixes; finalized `blog.md` and `specs.md`. | Enable zero-friction student replication in Google Cloud Shell Editor with `agy` and `agents-cli`. |
| `CHG-012` | 2026-12-02 | GitHub Skill Distribution | Updated `blog.md` Step 9 with GitHub-hosted installation via `npx skills add <OWNER>/<REPO> --skill specengine-v2-builder -g -y` (and sparse-checkout fallback). | Match instructor's plan to host the skill on GitHub for direct student installation. |
| `CHG-013` | 2026-12-02 | Architecture Diagram | Generated `images/architecture.png` using `gemini-nano-banana-2.1` depicting the full SpecEngine v2 ADK architecture (`RootAgent`, 3 bounded loops, Antigravity SDK `SpecAuthor`, Nano Banana 2.1 `SpecPublisher`, and Session-Scoped GCS Blackboard) and embedded it in `blog.md`. | Provide a crisp visual architecture overview for the replication blog and student lab. |
| `CHG-014` | 2026-12-02 | Upload Walkthrough GIF | Created animated `images/upload_files.gif` demonstrating how to right-click in Google Cloud Shell Editor Explorer, click `Upload...`, and select both provided `.md` files; embedded it in `blog.md`. | Give students a clear visual walkthrough for uploading lab starter files. |

---

## 3. Architectural & Implementation Decisions

*(To be populated as decisions are made during scaffolding, implementation, testing, and deployment.)*

| ID | Decision | Options Considered | Chosen Option & Reason |
| :--- | :--- | :--- | :--- |
| `DEC-01` | Deployment Scaffolding | Prototype-first (`--prototype`) vs. immediate `agent_runtime`/`cloud_run`/`gke` | **Prototype-first (`--prototype`)** — enables fast local iteration & eval before adding deployment via `agents-cli scaffold enhance`. |
| `DEC-02` | PDF & Mermaid Rendering | Headless Chromium / WeasyPrint vs. pure-Python `fpdf2` + optional `mmdc` | **`fpdf2` + isolated `mmdc` with styled code-block fallback** — zero native OS dependencies (works in Cloud Shell & slim containers), zero outbound network requests during PDF generation, parseable by `pypdf`. |
| `DEC-03` | Model Selection | Change model vs. preserve scaffold default `gemini-3.8-flash` | **Preserved `gemini-3.8-flash`** across all LLM agents with `GOOGLE_CLOUD_LOCATION=global`. |
| `DEC-04` | Loop Control & Caps | LLM-controlled exits vs. deterministic `BaseAgent` gates + `EventActions(escalate=True)` | **Deterministic `BaseAgent` gates** (`DataGroundingGate`, `SpecVerifierGate`, `SpecOutputVerifier`) enforce the 50-search cap, 3-loop caps, exact rubric summation, and highest-scoring draft tracking. |
| `DEC-05` | Antigravity SDK Integration | Direct install into main `.venv` vs. isolated `uv run --no-project --with google-antigravity` subprocess | **Isolated `uv run --no-project --with google-antigravity`** (`app/antigravity_author.py`) — `google-antigravity>=0.1.24` requires `protobuf>=7.35`, whereas `google-adk==2.8.0` currently requires `protobuf 6.x`; subprocess isolation keeps both runtimes 100% conflict-free while using native Vertex AI auth (`LocalAgentConfig(vertex=True, project=..., location='global')`). |
| `DEC-06` | Diagram Rendering | `mmdc` CLI vs. `gemini-nano-banana-2.1` via `google-genai` | **`gemini-nano-banana-2.1` primary renderer** (`response_modalities=["IMAGE"]`) — generates high-resolution PNG diagrams embedded directly into the styled PDF and persisted to GCS (`runs/{run_id}/output/diagrams/`), with `SPECENGINE_DISABLE_NANOBANANA=1` opt-out for offline unit tests. |
| `DEC-07` | Intermediate Content Streaming | Buffered single-event output vs. NDJSON subprocess pipe + ADK `Event(partial=True)` | **NDJSON streaming + ADK `partial=True` events** — streams live tokens from `google-antigravity` and real-time stage progress banners (`ContextDataEnricher`, `SpecAuthor`, `SpecOutputGenerator`) over ADK's built-in `/run_sse` and `agents-cli playground`. |

---

## 4. Deviations / Refinements from Source Guideline

*(Any adjustments made relative to `SpecEngine v2_ Agent Design Guideline & System Architecture.md` will be tracked here.)*

- None yet.

---

## 5. Open Questions & Assumptions

| ID | Type | Description | Status |
| :--- | :--- | :--- | :--- |
| `Q-01` | Open Question | Where should the final downloadable `AGENT.md` and agent skill file be placed (workspace root or a dedicated `dist/` / `skills/` folder)? | Pending (to confirm before final generation) |
