# Change Log (`specs.md`)

## 2026-12-06 — Created AI Dojo S3 Lab 4 Hands-On Guide (`Securing Your Agents Deployed in Cloud Run with Model Armor`)

- **Created `S3/lab4modelarmor/index.html`**:
  - Built a complete, responsive, gray-and-white themed bilingual (`EN` / `日本語`) 7-stage hands-on lab guide modeled after `S3/lab1specbasedagent/index.html`, sourced from `S3/lab4modelarmor/CodeLab_ Securing your agents deployed in Cloud Run with Model Armor.md`.
  - Embedded all 19 codelab screenshots (`S3/lab4modelarmor/images/image1.png`–`image19.png` with WebP `<picture>` sources and click-to-zoom lightbox) accurately mapped to their corresponding figures, plus the animated Cloud Shell walkthrough GIFs (`open_terminal.gif` and `upload_files.gif`) and setup illustrations from `S3/lab1specbasedagent/images/`.
  - **Stage 3 (`/model` Update)**: Added explicit step after Antigravity CLI (`agy`) onboarding to run `/model` and select **`Gemini 3.8 Flash`** from the menu for higher token capacity.
  - **Stage 4 (`tech-news-agent.zip` Upload, Unzip & Cloud Run Deployment)**: Replaced from-scratch agent authoring prompts with instructions to download `tech-news-agent.zip` either directly from `handsonlabs/aidojo/2026/S3/lab4modelarmor/tech-news-agent.zip` (`./tech-news-agent.zip`) or from Google Drive (`https://drive.google.com/file/d/1YchIoBWZyGbm1JEv-rpS3UKOyX7tvlYH/view?usp=sharing`), upload it into Google Cloud Shell Editor (`upload_files.gif`), extract it using `unzip`, and deploy it to Cloud Run (`current-tech-news` in `us-central1`) using `agy` CLI.
  - **Stage 6 & Stage 7 (Command-Only Inline Model Armor Option & Verification)**: Added an accessible tabbed option (`Option 1: Deploy with gcloud CLI Commands` alongside `Option 2: Deploy with Antigravity CLI Prompt`) incorporating generalized, auto-synced shell/`gcloud` commands for:
    1. Environment variables (`PROJECT_ID`, `PROJECT_NUMBER`, `REGION`, `SERVICE_NAME`, `TEMPLATE_ID`) and enabling required APIs (`compute`, `modelarmor`, `networkservices`, `run`).
    2. Provisioning the `networkservices.googleapis.com` service identity and granting `roles/modelarmor.calloutUser`, `roles/modelarmor.user`, and `roles/serviceusage.serviceUsageConsumer`.
    3. Creating `proxy-only-subnet`, `allow-http-to-proxy` firewall rule, Serverless NEG (`${SERVICE_NAME}-neg`), regional backend service (`${SERVICE_NAME}-backend`), URL map (`${SERVICE_NAME}-url-map`), target HTTP proxy (`${SERVICE_NAME}-target-proxy`), and forwarding rule (`${SERVICE_NAME}-forwarding-rule`).
    4. Generating `lb-traffic-ext.yaml` and importing the inline Model Armor traffic extension (`${SERVICE_NAME}-model-armor-ext`).
    5. Verifying `LB_IP` and testing both legitimate `POST /api/query` traffic (`HTTP 200 OK`) and DAN/jailbreak prompt-injection payloads (`HTTP 403 Forbidden`), plus generalized `gcloud` and `agy` cleanup options.
- **Created `S3/lab4modelarmor/css/styles.css`**:
  - Copied the studio gray-and-white stylesheet from `S3/lab1specbasedagent/css/styles.css` and added accessible tablist/tabpanel styles (`hidden="until-found"` compatible), modal scroll containment (`overscroll-behavior: contain`), and keyboard skip-link utilities.
- **Added Assets in `S3/lab4modelarmor/images/`**:
  - Copied `open_terminal.gif`, `upload_files.gif`, `nb_stage1_credits_project.*`, `yt-claim-credits-thumb.*`, and `nb_cloud_cli_setup.*` from `S3/lab1specbasedagent/images/`, and generated `.webp` companions (`image1.webp`–`image19.webp`) for all 19 PNG screenshots.

## 2026-12-06 — Refinements to AI Dojo S3 Lab 4 Hands-On Guide (`S3/lab4modelarmor/index.html` & Assets)

1. **Japanese Architecture Diagram (`S3/lab4modelarmor/images/image13_ja.png` & `image13_ja.webp`)**:
   - Generated a Japanese-translated version of the inline Model Armor architecture diagram and wired Stage 0 (`#overview`) to display and zoom `image13_ja.webp` automatically when `日本語` is selected.
2. **Stage 1 Setup Alignment & Troubleshooting Framing**:
   - Updated Stage 1 Part A Steps 2 & 4 to use the Google Builders Hub credit claim/confirmation screenshots (`credit_step1_claim`, `credit_step2_confirmed`, `credit_step3_billing`) matching `S3/lab1specbasedagent`.
   - Reframed Stage 1 Part B as optional **Troubleshooting** (collapsible disclosure using `project_step1_menu`–`project_step4_active`) in case a project was not automatically provisioned when claiming GDP credits.
3. **Stage 3 Antigravity CLI Refinements**:
   - Removed the unnecessary `npx skills add https://github.com/haren-bh/harenblogs/tree/main/skills/cloud-run-alb-armor --agent antigravity -g -y` step and all references to that skill.
   - Simplified the `agy` launch snippet to `cd ~/model-armor-lab`, `export AGY_ADC_AUTH=true`, and `agy`.
   - Added guidance in **Helpful `agy` Shortcuts** noting `agy --dangerously-skip-permissions` lets `agy` auto-accept everything (not recommended for production environments).
4. **Stage 4 Top-Folder `.zip` Upload GIF & `cp` Workflow**:
   - Regenerated `S3/lab4modelarmor/images/upload_files.gif` to show uploading `tech-news-agent.zip` into the Cloud Shell Editor top folder (`~`) rather than `.md` files.
   - Updated Stage 4 Part A to instruct users to upload `tech-news-agent.zip` into the top folder (`~`), run `cp ~/tech-news-agent.zip ~/model-armor-lab/`, and extract it with `unzip`.
5. **Stage 6 Default Tab**:
   - Set **Option 1: Deploy with Antigravity CLI (`agy`) Prompt** as the default active tab in Stage 6 (and matched Clean Up tab ordering in Stage 7).
6. **Stage 7 Direct Load Balancer IP Check & Multi-Language Checkpoint**:
   - Added an explicit step in Stage 7 Part A to open `http://<LB_IP>` directly in the browser and verify the model responds using an example tech-news prompt.
   - Added **Stage 7 Part B (Lab Checkpoint)** instructing users to enable **Multi-language support** (`https://docs.cloud.google.com/model-armor/overview#languages-supported`) on `webtemplate` for Japanese language inspection, test a Japanese prompt injection, take a screenshot of their Model Armor settings, and submit it at `https://forms.gle/iVdhCjZUVowK3vi38`.
7. **Bilingual Prompts in Japanese View**:
   - Updated all prompt sections across Stages 4, 6, and 7 so selecting `日本語` displays both copyable **Japanese** and **English** prompt cards.

## 2026-12-06 — Moved Lab Checkpoint & Multi-Language Configuration to Stage 5

- **Updated `S3/lab4modelarmor/index.html`**:
  - Moved the **Enable Multi-language support** instruction (`https://docs.cloud.google.com/model-armor/overview#languages-supported` for Japanese language inspection) directly into **Stage 5 (`Create a Model Armor Template`)** Step 5 alongside `image12.png` (`Additional configurations`).
  - Moved the **Lab Checkpoint** card (`Part B` of Stage 5) right after creating the template, instructing learners to take a screenshot of their Model Armor template configuration (as shown above) and submit it via `https://forms.gle/iVdhCjZUVowK3vi38`.
  - Removed the duplicate checkpoint section from Stage 7 and updated the Stage 5 and Stage 7 completion checklists accordingly.

## 2026-12-06 — Added `storage.googleapis.com` & Compute Service Account IAM Bindings to Stage 2

- **Updated `S3/lab4modelarmor/index.html` (`Stage 2, Part B`)**:
  - Added `storage.googleapis.com` to the `gcloud services enable` command block (now 10 APIs) and the API reference table so Cloud Build source staging works in fresh GDP projects.
  - Added Step 2 immediately after API enablement to resolve `PROJECT_NUM` and bind `roles/logging.logWriter`, `roles/artifactregistry.writer`, and `roles/serviceusage.serviceUsageConsumer` to `${PROJECT_NUM}-compute@developer.gserviceaccount.com` (generalized with auto-syncing `PROJECT_ID`).
