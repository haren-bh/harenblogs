# `<System / Project Name>` — Software Specification

> **Status:** `Draft | Review | Approved` · **Version:** `0.1` · **Owner:** `<Name>` · **Last Updated:** `YYYY-MM-DD`

---

## AI Coder Instructions (Remove Before Finalizing)

When using this template to generate a specification from a prompt, codebase, or discussion:

1. **Do not invent business rules.** If a requirement, edge case, or metric is unspecified, record it in **Section 6 (Open Questions & Assumptions)** instead of guessing.  
2. **Keep it concise (target ≤ 400 lines).** Long specs cause "lost-in-the-middle" errors during implementation. Prefer tables, bullets, and short sentences over prose paragraphs.  
3. **Eliminate ambiguity.** Never use vague words (`fast`, `scalable`, `user-friendly`, `robust`, `etc.`). Quantify every target or drop it.  
4. **Use EARS syntax** (`shall` \+ trigger/state/condition) for every detail requirement, with one atomic behavior per `REQ-ID`.  
5. **Enforce traceability.** Every `REQ-ID` in Section 3 must map to at least one test scenario in Section 4\.  
6. **Replace all `<placeholders>`** and remove example rows before saving the final spec.

---

## 1\. System Intro

### 1.1 Problem & Purpose

`<2–3 sentences explaining what problem this software solves, why it exists, and what success looks like.>`

### 1.2 Target Users & Actors

| Actor | Role / Goal | How They Interact |
| :---- | :---- | :---- |
| `<e.g., Student>` | `<Primary goal>` | `<Web UI / CLI / API>` |
| `<e.g., Admin>` | `<Primary goal>` | `<Admin dashboard / API>` |

### 1.3 Scope & Boundaries

* **In Scope:**  
  * `<Core capability or deliverable 1>`  
  * `<Core capability or deliverable 2>`  
* **Out of Scope (Non-Goals — AI Coder Must NOT Build):**  
  * `<Explicitly excluded feature 1>`  
  * `<Explicitly excluded feature 2>`

### 1.4 Glossary (Domain Terms Only)

| Term | Definition |
| :---- | :---- |
| `<Domain Term>` | `<Single unambiguous definition>` |

---

## 2\. Basic Requirements

### 2.1 High-Level Capabilities

`<3–6 bullet points summarizing what the system does end-to-end from a user's perspective.>`

* **Capability 1 (`<Name>`):** `<One-sentence summary>`  
* **Capability 2 (`<Name>`):** `<One-sentence summary>`

### 2.2 Non-Functional Requirements (Quality Targets)

*Include only attributes relevant to this project. Every row must have a measurable target.*

| ID | Category | Measurable Target | How Verified |
| :---- | :---- | :---- | :---- |
| `NFR-01` | Performance | `<e.g., API p95 latency <= 200ms at 100 req/s>` | `<Load test / Benchmark>` |
| `NFR-02` | Security | `<e.g., Passwords hashed with Argon2id; HTTPS only>` | `<Security test / Review>` |
| `NFR-03` | Reliability | `<e.g., Zero data loss on crash; graceful retry on 5xx>` | `<Integration test>` |
| `NFR-04` | Usability / A11y | `<e.g., Keyboard-navigable UI; clear inline error messages>` | `<Automated check / Demo>` |

### 2.3 Constraints & Guardrails

* **Tech Stack & Runtime:** `<Language, framework, database, target OS/browser>`  
* **External Dependencies:** `<Third-party APIs, auth providers, libraries>`  
* **Hard Rules ("Do Not"):**  
  * `<e.g., Do not add external dependencies without approval>`  
  * `<e.g., Do not store secrets or PII in logs or source control>`

---

## 3\. Detail Requirements

### 3.1 EARS Requirement Syntax Reference

*Write every requirement below using one of these 5 patterns and the mandatory verb **`shall`** (avoid `should`, `will`, `can`):*

| Pattern | Template | When to Use |
| :---- | :---- | :---- |
| **Ubiquitous** | `The <system> shall <response>.` | Always active |
| **Event-Driven** | `WHEN <trigger>, the <system> shall <response>.` | On a user or system event |
| **State-Driven** | `WHILE <state>, the <system> shall <response>.` | While in a specific state |
| **Optional** | `WHERE <feature/config>, the <system> shall <response>.` | Feature flag / variant |
| **Error / Edge** | `IF <fault/condition>, THEN the <system> shall <response>.` | Error handling & recovery |

### 3.2 Functional Requirements

#### Feature A: `<Feature Name>`

| ID | Priority | EARS Requirement Statement | Edge Case / Error Rule |
| :---- | :---- | :---- | :---- |
| `REQ-A01` | `Must` | `WHEN <trigger>, the <component> shall <observable behavior> within <bound>.` | `<What happens on invalid input / failure>` |
| `REQ-A02` | `Must` | `IF <error condition>, THEN the <component> shall <safe fallback & status>.` | `<Logging / user feedback>` |
| `REQ-A03` | `Should` | `WHILE <state>, the <component> shall <behavior>.` | `<Boundary condition>` |

#### Feature B: `<Feature Name>`

| ID | Priority | EARS Requirement Statement | Edge Case / Error Rule |
| :---- | :---- | :---- | :---- |
| `REQ-B01` | `Must` | `<EARS statement>` | `<Error / boundary rule>` |

### 3.3 Data Model & Interface Contracts

*Define exact names, types, and contracts so the AI coder does not guess schemas or API shapes.*

**Core Data Entities:**

| Entity | Key Fields & Types | Constraints / Validation |
| :---- | :---- | :---- |
| `<EntityName>` | `id: UUID`, `name: string`, `createdAt: ISO-8601` | `<e.g., name 1–100 chars, unique per user>` |

**Key Interfaces / APIs (if applicable):**

| Interface / Endpoint | Input | Success Output | Error Cases |
| :---- | :---- | :---- | :---- |
| `<e.g., POST /api/v1/items>` | `<JSON fields / args>` | `<e.g., 201 + Item JSON>` | `<400 invalid, 401 unauth, 409 conflict>` |

---

## 4\. Test Scenarios

### 4.1 Behavioral Scenarios (Given / When / Then)

*Cover happy paths, boundary conditions, and failure modes. Tag every scenario with its `REQ-ID` or `NFR-ID`.*

#### `TS-01`: `<Short scenario title>` (`REQ-A01`)

* **Given** `<initial state or preconditions>`  
* **When** `<action or input>`  
* **Then** `<exact observable outcome, status code, or state change>`

#### `TS-02`: `<Error / edge-case scenario title>` (`REQ-A02`)

* **Given** `<initial state>`  
* **When** `<invalid input or failure condition>`  
* **Then** `<expected error response and unchanged/safe state>`

### 4.2 Verification Harness & Definition of Done

*Exact checks the AI coder (or student) must run to prove the implementation satisfies this spec:*

- [ ] **Unit & Integration Tests:** `<e.g., pytest / npm test / blaze test ...>` — all `TS-*` scenarios pass.  
- [ ] **Static Checks / Linting:** `<e.g., ruff / eslint / typecheck>` — zero errors.  
- [ ] **Traceability Check:** Every `Must` requirement (`REQ-*`, `NFR-*`) maps to at least one passing test.

---

## 5\. System Architecture & Diagram

### 5.1 Architecture Diagram

*Use Mermaid so both humans and AI coders can read, edit, and version-control the diagram in plain text.*

```mermaid
flowchart LR
    user["User / Client"] --> api["API / Entry Layer"]
    api --> core["Core Domain Logic"]
    core --> db[("Persistent Store")]
    core --> ext["External Service (Optional)"]
```

*(Add a `sequenceDiagram` below if a key workflow has complex multi-step interactions.)*

### 5.2 Component Responsibilities

| Component | Responsibility | Inputs / Outputs | Tech / Module Path |
| :---- | :---- | :---- | :---- |
| `<Entry Layer>` | `<Routing, auth, input validation>` | `<HTTP / CLI -> DTOs>` | `<e.g., src/api/>` |
| `<Core Domain>` | `<Business rules & state transitions>` | `<DTOs -> Domain events>` | `<e.g., src/core/>` |
| `<Persistence>` | `<Data storage & queries>` | `<Models <-> DB>` | `<e.g., src/db/>` |

### 5.3 Architectural Rules (Prevent Structural Decay)

*Explicit rules the AI coder must obey even when optimizing to make tests pass:*

1. **Dependency Direction:** `<e.g., Entry Layer -> Core Domain -> Persistence; Core Domain must never import Entry Layer.>`  
2. **State & Side Effects:** `<e.g., Business logic functions stay pure/stateless; all I/O lives in adapters.>`  
3. **Security / Validation Boundary:** `<e.g., All untrusted input is validated at the Entry Layer before reaching Core Domain.>`

---

## 6\. Open Questions & Assumptions

*AI coders must surface unresolved decisions here for human review before writing implementation code.*

| ID | Type | Description | Status / Owner |
| :---- | :---- | :---- | :---- |
| `Q-01` | `Open Question` | `<Unresolved product or technical decision>` | `Pending (<Owner>)` |
| `A-01` | `Assumption` | `<Temporary assumption made if proceeding>` | `Needs confirmation` |

&nbsp;