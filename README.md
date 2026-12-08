# PrivacyGuard

**PrivacyGuard** is a web-based research benchmark and interactive evaluation workspace for comparing context-aware Personally Identifiable Information (PII) protection methods across unstructured text.

Live Demo: https://sheikhmahmudulhassansabir.github.io/PrivacyGuard/

---

## Project Overview

Many privacy tools either detect PII without evaluating how redaction affects text usability, or mask everything indiscriminately (`[REDACTED]`), breaking sentence readability and useful context. PrivacyGuard separates **entity detection** from **privacy protection** so that five different privacy approaches can be tested and compared fairly on the exact same text and ground-truth labels.

It combines a local multi-stage PII detector (regex + contextual sequence rules + optional semantic layer), five protection methods, and an evaluation dashboard running in the browser.

---

## Motivation

Evaluating text privacy systems involves three practical challenges:

- **Detection vs. Redaction Errors:** Standard evaluations rarely distinguish whether leaked PII was missed by the detector or intentionally kept by a privacy policy.
- **Privacy vs. Utility Trade-Off:** Aggressive masking removes sensitive data but often ruins grammar and downstream task utility.
- **Transformation vs. Context Auditing:** Some systems rewrite text, while others decide whether sharing information is appropriate (`ALLOW` vs. `DENY`) based on who is asking and why.

PrivacyGuard addresses this by running all five methods on a shared detector baseline and evaluating residual leakage, text utility, contextual accuracy, and latency side by side.

---

## Key Features

- **Overview Dashboard:** Displays key benchmark KPIs (lowest leakage rate, highest utility score, highest context accuracy, and total methods evaluated) computed dynamically from active run data.
- **Sortable & Filterable Method Comparison:** Compares all five methods across leakage rate, utility score, context accuracy, and median latency, with category filtering and responsive desktop/mobile views.
- **Live Side-by-Side & Span Testing:** Tests custom text inputs in real time with configurable detector layers (Regex, NER, optional Semantic LLM heuristic), recipient roles, and transmission purposes.
- **Performance Analysis & Case Explorer:** Visualizes privacy leakage, utility score, and context accuracy comparisons alongside per-case leakage attribution and ground-truth entity inspection.
- **Reproducible Experiment Runner & Exports:** Runs seeded, risk-stratified benchmark samples (`10` to full available sample) locally in the browser and exports results to CSV and JSON.
- **Light & Dark Theme:** Includes a persistent light/dark mode toggle in the top navigation bar.

---

## Architecture

```mermaid
flowchart LR
    A["Verified Corpus<br/>(4,434 Cases · 22,226 Spans)"] --> B["Stage 1: Hybrid Detector<br/>(Regex + Contextual NER + Optional LLM)"]
    B --> C["Stage 2: 5 Protection Methods<br/>(PIIvot · PRvL · PII-Bench · PrivacyLens · ConfAIde)"]
    C --> D["Stage 3: Evaluation Engine<br/>(Leakage · Utility · Context Accuracy · Latency)"]
```

1. **Detection Stage:** Extracts candidate PII spans using deterministic regex rules (`EMAIL`, `PHONE_NUM`, `URL_PERSONAL`, `USERNAME`), contextual sequence matching (`NAME_STUDENT`, `STREET_ADDRESS`), and an optional semantic heuristic layer, resolving overlaps in reverse character-offset order.
2. **Protection Stage:** Applies five distinct protection strategies to the same detected entities.
3. **Evaluation Stage:** Measures entity-level residual leakage, non-PII text utility, contextual decision accuracy, and execution latency.

---

## Privacy Protection Methods

| Method | Category | How It Works |
| :--- | :--- | :--- |
| **PIIvot** | Redaction & Pseudonymization | Replaces detected PII with realistic synthetic surrogates (e.g., `Alex Morgan`, synthetic emails) to keep text natural and coherent. |
| **PRvL** | Redaction & Pseudonymization | Replaces identifiers with canonical logic tokens (`<PERSON_1>`, `<EMAIL_1>`) and checks composite identity exposure rules. |
| **PII-Bench** | Redaction & Pseudonymization | Uses the downstream query to keep task-relevant identifiers while masking unrelated PII. |
| **PrivacyLens** | Contextual Decision & Risk | Evaluates sender, recipient, subject, attribute, and purpose to issue an `ALLOW` or `DENY` decision (redacting PII when denied). |
| **ConfAIde** | Contextual Decision & Risk | Computes a multi-factor disclosure risk score from domain sensitivity, exposure, recipient trust, and purpose to decide `ALLOW` or `DENY`. |

---

## Dataset Summary

PrivacyGuard uses a verified benchmark corpus with strict character-offset alignment (`text[start:end] == entity.text`). Note that the full corpus contains **4,434 cases**, while the default interactive benchmark run evaluates a **50-case stratified sample** (`random_seed = 42`) across all five risk tiers (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, `NONE`).

- **Full Corpus Size:** `4,434` annotated cases (`4,425` with PII, `9` clean baseline cases)
- **Total Ground-Truth Entities:** `22,226` spans (`0` offset alignment errors)
- **Domains Covered:** `11` domains (including Healthcare, Finance, Legal, Education, Technology, and General Professional)
- **Dataset Fingerprint:** `csv_e28fb80c1095_json_f4229455a3e3`

| PII Category | Ground-Truth Count | Share |
| :--- | :---: | :---: |
| `NAME_STUDENT` | 11,112 | 50.0% |
| `EMAIL` | 3,794 | 17.1% |
| `STREET_ADDRESS` | 3,543 | 15.9% |
| `PHONE_NUM` | 2,439 | 11.0% |
| `USERNAME` | 718 | 3.2% |
| `URL_PERSONAL` | 620 | 2.8% |

---

## Evaluation Metrics & Benchmark Results

All results below come from the active **50-case stratified sample** (`186` ground-truth method-evaluation entities across the sampled records; `124` spans in the detector benchmark subset) stored in `src/data/latest_run.json`.

### Metrics Used

- **Leakage Rate (lower is better):** Percentage of ground-truth PII entities still present in the protected output.
- **Utility Score (higher is better, `0.000–1.000`):** Composite score measuring how well non-PII words, vocabulary overlap, and sentence structure are preserved.
- **Context Accuracy (higher is better):** Percentage of cases where the method matches ground-truth contextual privacy norms (`ALLOW` vs. `DENY`).
- **Median Latency:** Median processing time per case in milliseconds.

### 50-Case Benchmark Comparison

| Method | Category | Leakage Rate | Utility Score | Context Accuracy | Median Latency |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **PIIvot** | PII Redaction & Pseudonymization | 14.5% | 0.993 | 70.0% | 0.25 ms |
| **PRvL** | PII Redaction & Pseudonymization | 14.5% | 0.939 | 64.0% | 0.21 ms |
| **PII-Bench** | PII Redaction & Pseudonymization | 31.2% | 0.909 | 78.0% | 0.39 ms |
| **PrivacyLens** | Contextual Privacy Decision & Risk | 29.6% | 0.920 | 84.0% | 0.20 ms |
| **ConfAIde** | Contextual Privacy Decision & Risk | 27.4% | 0.923 | 78.0% | 0.33 ms |

### Key Takeaways

- **Lowest Leakage vs. Highest Utility:** `PIIvot` and `PRvL` both achieve the lowest residual leakage (`14.5%`), with `PIIvot` preserving the highest text utility (`0.993`) because realistic surrogates retain sentence structure better than symbolic tokens.
- **Strongest Contextual Decisions:** `PrivacyLens` reaches the highest contextual accuracy (`84.0%`) by explicitly auditing information-flow norms, while allowing legitimate transfers (`ALLOW`) intentionally leaves authorized text intact.
- **Shared Detector Baseline:** All five methods use the same Hybrid Detector baseline (`Precision: 0.745`, `Recall: 0.637`, `F1: 0.687` on the baseline detector benchmark), so any difference in downstream leakage comes from how each method handles detected entities rather than differences in detection.

---

## Application Screenshots

The screenshots below are archived captures from the repository's v1.2 interface showing the core benchmark, live detection, side-by-side comparison, and results dashboard workflows:

| Overview & Paradigms | Interactive Detector Test |
| :---: | :---: |
| ![PrivacyGuard Overview](.aistudio/artifacts/brain/fa1e4cb2-690d-40a8-ae20-e1e8ed0678e9/.tempmediaStorage/media_1793140279637_c28af1c8.png) | ![Interactive Protection Test](.aistudio/artifacts/brain/fa1e4cb2-690d-40a8-ae20-e1e8ed0678e9/.tempmediaStorage/media_1793140281246_bee760f1.png) |

| Side-by-Side Method Comparison | Results Matrix & Dashboard |
| :---: | :---: |
| ![Side-by-Side Method Comparison](.aistudio/artifacts/brain/fa1e4cb2-690d-40a8-ae20-e1e8ed0678e9/.tempmediaStorage/media_1793140282774_56721e46.png) | ![Results Dashboard](.aistudio/artifacts/brain/fa1e4cb2-690d-40a8-ae20-e1e8ed0678e9/.tempmediaStorage/media_1793140285393_5dc2837c.png) |

---

## Technology Stack

- **Frontend:** React 19, TypeScript 5.7, Tailwind CSS v4, Lucide React
- **Build & Tooling:** Vite 6, `clsx`, `tailwind-merge`
- **Testing:** Node.js built-in test runner via `tsx` (`src/lib/privacy.test.ts`)
- **Deployment:** GitHub Pages (`gh-pages` and `.github/workflows/deploy.yml`)

---

## Installation and Usage

### Prerequisites

- Node.js 20+ and npm

### Setup & Commands

```bash
# 1. Clone the repository
git clone https://github.com/SheikhMahmudulHassanSabir/PrivacyGuard.git
cd PrivacyGuard

# 2. Install dependencies
npm install

# 3. Start the local development server (http://localhost:3000)
npm run dev

# 4. Run unit tests
npm test

# 5. Type-check and build the production bundle
npm run build
```

Optional environment variables are documented in `.env.example` (`VITE_GEMINI_API_KEY` and `VITE_GEMINI_MODEL`), though all core detection, protection, and benchmark features execute locally in the browser without external API keys.

---

## Project Structure

```text
PrivacyGuard/
├── .github/workflows/deploy.yml   # GitHub Pages CI/CD deployment workflow
├── data/results/                  # Archived benchmark JSON artifacts and metrics
├── dataset/                       # Dataset schema specification and conversion report
├── public/404.html                # Static fallback page for GitHub Pages
├── src/
│   ├── components/                # Shared UI primitives and benchmark bar charts
│   ├── data/latest_run.json       # Active 50-case stratified benchmark dataset
│   ├── lib/                       # Detectors, protection methods, evaluator, CSV/JSON export, tests
│   ├── types/privacy.ts           # TypeScript interfaces for cases, entities, and metrics
│   ├── views/                     # Overview, Method Comparison, Performance Analysis, Methodology & labs
│   ├── App.tsx                    # Top navigation, theme toggle, and section routing
│   └── index.css                  # Tailwind CSS v4 configuration and light/black dark theme
├── index.html
├── package.json
└── vite.config.ts
```

---

## Limitations

- **Unstructured Entity Recall:** Deterministic regex rules achieve `100%` recall on structured formats like `EMAIL` and `URL_PERSONAL` in the baseline benchmark, whereas unstructured entities such as `NAME_STUDENT` (`60.8%` recall), `PHONE_NUM` (`30.0%` recall), and `USERNAME` (`20.0%` recall) remain harder to detect without context cues.
- **Residual Leakage Upper Bound:** Redaction methods (`PIIvot`, `PRvL`) can only mask entities found by the detector; missed spans (`1 - Recall`) directly contribute to the `14.5%` residual leakage rate.
- **Intentional Retention vs. Exposure:** `PII-Bench`, `PrivacyLens`, and `ConfAIde` intentionally retain text on query-relevant or `ALLOW`-authorized flows, which increases measured string leakage compared to unconditional masking.
- **Sample Scope:** Default in-browser benchmark runs evaluate a 50-case stratified sample for fast interactive execution rather than all 4,434 corpus records simultaneously.

---

## References

- **PIIvot:** *Context-Preserving Synthetic Pseudonymization for Privacy-Safe Text Generation* (EMNLP 2025) — https://aclanthology.org/2025.emnlp-main.1397.pdf
- **PRvL:** *Privacy-Preserving Reasoning via First-Order Symbolic Logic* (arXiv:2508.05545) — https://arxiv.org/pdf/2508.05545
- **PII-Bench:** *Query-Aware Selective Masking and Task-Relevant PII Evaluation* (ACL 2026) — https://aclanthology.org/2026.acl-long.227.pdf
- **PrivacyLens:** *Evaluating Contextual Integrity Norms in Language Models* (arXiv:2409.00138) — https://arxiv.org/pdf/2409.00138
- **ConfAIde:** *Contextual Privacy Risk Reasoning and Tiered Disclosure Assessment* (arXiv:2310.17884) — https://arxiv.org/html/2310.17884v1
