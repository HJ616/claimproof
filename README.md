# ClaimProof — Stateful Health Insurance Denial Auditor

> **Don't re-explain your denied medical claim across 3 escalation portals. Audit it once into verifiable Blackboard state, catch unlawful IRDAI 2024 violations with zero hallucinations, and reopen only what changes.**

Built for **IRYS Presents Prove & Build (Challenge 02: Built on Stateful Swarms)** · **MIT License** · **100% Zero-API-Cost (Optional BYOK)**

---

## 1. The Problem (Product Sense)

Every year in India, **₹26,000+ Crore** in health insurance claims are repudiated or partially disallowed by insurers and TPAs. Policyholders routinely lose legitimate payouts not because they lack coverage, but because challenging a denial requires cross-referencing **4–6 dense documents** across **3 separate escalation sessions over 45–90 days**:

1. **Session 1 (TPA Repudiation):** Policy Booklet (often outdated pre-2024 print) + Portability Certificate + Signed Proposal Form + Hospital Discharge Summary & Itemized Bill + **IRDAI Master Circular on Health Insurance Business (Ref: `IRDAI/HLT/CIR/PRO/84/5/2024`, dated 29 May 2024)**.
2. **Session 2 (Insurer Grievance Redressal Officer — 14-day SLA):** Insurers frequently concede one point (e.g., 60-month moratorium) and pivot to a brand-new counter-argument (e.g., *"established fraud"* or a partial top-up offer).
3. **Session 3 (IRDAI Bima Bharosa & Insurance Ombudsman):** Policyholders must file an airtight, verbatim-cited legal dossier (where non-implementation of an Ombudsman award beyond 30 days triggers a **₹5,000/day statutory penalty**).

**Why Stateless AI Fails Here:**
Standard chat interfaces forget prior evidence between sessions, re-read the entire 40-page policy corpus every turn (8× higher token waste), paraphrase quotes instead of verifying them verbatim, and cannot track which earlier conclusions become invalid when an insurer introduces a new counter-document.

---

## 2. The Solution — Built on Irys Stateful Swarms (`@iqidis/blackboard-mcp` v3)

**ClaimProof** implements the exact **schema v3 event-sourced Blackboard architecture** of [`dl1683/irys-stateful-swarms`](https://github.com/dl1683/irys-stateful-swarms) (`packages/blackboard-mcp` v1.3.1):

```mermaid
flowchart LR
  subgraph Corpus["Mounted Claim Corpus (SHA-256 Hashed)"]
    D1["Policy Schedule & Portability"]
    D2["TPA Repudiation Notice"]
    D3["Hospital Discharge & Bill"]
    D4["IRDAI May 2024 Circular"]
    D5["Stage 2 GRO Addendum"]
  end

  subgraph Swarm["5-Agent Stateful Swarm (Zero-API-Cost Deterministic + Optional BYOK)"]
    A1["PolicyReader"]
    A2["DenialAuditor"]
    A3["IRDAIComplianceAgent"]
    A4["ContradictionLinker"]
    A5["DecisionGuard"]
  end

  subgraph BB["Irys Blackboard v3 (events.jsonl + state.json)"]
    OBS["Typed Observations (quote + file_sha256)"]
    CLM["Contradiction Claims (closure_basis)"]
    DEC["Decisions & Handoffs (atomic reopen)"]
  end

  subgraph Out["Verified Outputs (bb_check + bb_export)"]
    O1["Quote-Verified Ombudsman Rebuttal PDF/MD"]
    O2["@iqidis/blackboard-mcp events.jsonl & state.json"]
    O3["Interactive Provenance DAG & Time-Travel Replay"]
  end

  Corpus --> Swarm --> BB --> Out
```

### Exact `@iqidis/blackboard-mcp` v1.3.1 Capabilities Implemented
| Official MCP Tool | ClaimProof Implementation |
|---|---|
| `bb_open` | Creates/reopens boards without mutating prior state; tracks `atlas.gen_cursor` across Session 1 → Session 2 with `atlas_corpus_mismatch` guard. |
| `bb_record` | Append-only event sourcing (`events.jsonl`) with `idempotency_key` deduplication, typed records (`observation`, `claim`, `challenge`, `resolution`, `decision`, `handoff`), and **DecisionGuard atomic reopen** whenever an upstream `closure_basis` premise is disputed or withdrawn. |
| `bb_links` | Detects unlinked shared anchors, active disputes, reopened decisions, orphan/unconsumed assertions, and constraint coverage. |
| `bb_check` | Read-only deterministic **verbatim quote verification** (Unicode NFC + whitespace normalized) + **FIPS 180-4 SHA-256 source drift detection** (`matched`, `changed`, `missing`) and `stale_reopen_candidates`. |
| `bb_packet` | Dependency-closed immutable snapshot with cryptographic SHA-256 `packet_digest`. |
| `bb_export` | Generates standalone escaped `board.html`, `receipt.md`, `receipt.json`, `events.jsonl`, and `state.json` directly openable by `npx @iqidis/blackboard-mcp`. |

---

## 3. What You Can Try Live in 60 Seconds (Zero Setup, Zero API Keys)

1. **3 Grounded Indian Health Insurance Denial Cases (Real IRDAI May 29, 2024 Provisions):**
   * **Case 1 (Flagship — ₹4.85L Cardiac Stenting):** TPA rejects using an obsolete 8-year (96-month) moratorium while ignoring 36 ported months (true continuity = **64 months > 60-month IRDAI limit**), omits mandatory **Claims Review Committee (CRC)** approval, and ignores signed Proposal Form Q14(b). Click **"Simulate Session 2: GRO Counter-Reply"** to watch **DecisionGuard atomically reopen `rec_012`** and refute the insurer's post-hoc *"established fraud"* pretext using persistent memory!
   * **Case 2 (₹1.48L Partial Disallowance):** Legacy 48-month PED penalty at Month 39 (breaching IRDAI's **36-month cap**) + blanket proportionate deduction illegally applied to expressly exempt MRP pharmacy & diagnostics.
   * **Case 3 (₹62.4K Cashless Delay & Rider):** Paid **Consumables Shield Rider** ignored + extra hospital day billed solely because insurer took **9h 15m** to approve discharge (breaching IRDAI's **3-hour cashless TAT mandate**).
2. **Interactive React Flow Proof Map & Time-Travel Scrubber:** Pan, zoom, drag, and click any node in the **`2. Proof Map`** (`@xyflow/react`) to animate its full upstream & downstream proof chain, scrub `events.jsonl` revision-by-revision (`rev 1` → `rev 19`), or click **`Dispute`** on *any* active record to watch **DecisionGuard atomically reopen dependent decisions** live.
3. **Paper Document Reader with Auto-Scroll Quote Pulse & Anti-Tamper:** Clicking any proof card smoothly scrolls the formatted policy/denial paper sheet straight to the verified verbatim quote with a highlight pulse. Click **`Test Tamper`** to mutate a source file and watch `bb_check` flag SHA-256 drift instantly.
4. **Formatted Legal Dossier, Vector PDF & IRDAI SLA Calculator:** View a clean Ombudsman filing layout, download a real **vector `.pdf`** (`jsPDF`), compute the **14-day GRO SLA deadline & ₹5,000/day Ombudsman penalty**, and export authentic `events.jsonl` / `state.json` directly openable with `@iqidis/blackboard-mcp` (repo includes root **`.mcp.json`**).
5. **Audit Your Own Claim — PDF, Photos & Scanned-PDF OCR (`tesseract.js`):** Drag-and-drop real `.pdf`, `.jpg`/`.png` phone photos, `.txt`, or `.md` Policy & Denial Letters parsed 100% locally in-browser (lazy-loaded `tesseract.js` OCR auto-engages on images and scanned PDFs with zero server uploads and zero API cost; drafts persist in `localStorage`). Optional **Local Ollama (`localhost:11434`)**, Gemini, OpenAI, or custom endpoint BYOK *(note: the Irys Long-Context API is currently waitlist-only at `irys.ai/irys-api`)*.
6. **Live AI Output Citation Verifier (`bb_check` Grader) with Inline Highlights:** In **`Irys Benchmark & Grader`**, inspect inline color-coded spans (green = verbatim verified, red = paraphrased/unverified, amber = secondary web-blog bleed) over our live Jan 1 Irys Web run or any pasted ChatGPT/Gemini/Claude output.

---

## 4. First-Hand Irys Web Evaluation (`Explore & Compare` — 01 Jan 2027)

We ran our exact 5-document Case 1 corpus (`corpus/case1-cardiac-moratorium/`) live inside **Irys Web Workbench (Thorough Mode)** on `01 Jan 2027` (`7:55 PM IST` Stage 1 + `8:01–8:02 PM IST` Stage 2 in a fresh chat inside the same Matter) and compared it directly against ClaimProof's deterministic Blackboard and stateless chat baselines:

| Dimension | ClaimProof (`@iqidis/blackboard-mcp` v3) | Irys Web — Live Run (01 Jan 2027) | Stateless Chat Baseline |
|---|---|---|---|
| **64-Month Ported Continuity** | Pass (quote-verified) | **Pass** (caught 63m at admission → 64m by Dec 14) | Pass |
| **Legacy 96m vs IRDAI 60m Trap** | Pass (Clause 11.2 + IRDAI Clause 13) | **Pass** (also flagged omitted Clause 6.2 text) | Partial |
| **Missing CRC Approval Catch** | Pass (Chapter 2 Para 4b) | **Pass** (24 numbered Stage 1 citations) | Frequently missed |
| **Stage 2 Fraud Pivot Recall** | Pass (reused from Stage 1 state) | **Pass** (~60s, fresh chat recalled Q14(b) + cited *Indian Contract Act, 1872 § 17*) | Requires full re-upload |
| **Cross-Session Decision Reopen** | **Atomic DecisionGuard Reopen** | Persistent Matter recall, no formal reopen graph | None (forgets session) |
| **Stage 2 Token Overhead** | **-91% tokens (delta only)** | Uploaded delta file only (`05_gro_counter_addendum_stage2.txt`) | 100% full re-read |

### Constructive Product & UX Findings from Our Live Irys Web Test
* **What Irys Web got right:** Deep cross-document analytical discipline (reconciled exact ₹4,85,000 arithmetic, refused to invent a cashless TAT breach absent timestamps, recalled prior Matter documents in a fresh session without re-uploading, and introduced *Indian Contract Act § 17* to evaluate "established fraud").
* **Gaps ClaimProof bridges for policyholders:**
  1. **Consumer UX Friction:** Irys Web Workbench exposes dense multi-sidebar enterprise tooling (Matters, Tasks, Drafting Assistant, Matter Settings, horizontal-scroll attachments, trial checklists) that overwhelms everyday patients fighting a denied hospital claim. ClaimProof delivers a clean, single-purpose audit workflow.
  2. **Secondary Blog Citation Bleed:** Alongside 24 local document references, Irys Web appended secondary third-party blog URLs (`wealthmunshi.com`, `caalley.com`) instead of grounding statutory claims solely in primary circulars. ClaimProof enforces strict byte/NFC `bb_check` + SHA-256 verification strictly over mounted primary exhibits.
  3. **Auditable State Export:** ClaimProof makes the underlying `@iqidis/blackboard-mcp` v3 event log (`events.jsonl`), `closure_basis` DAG, and DecisionGuard reopen state transparent, time-travelable, and portable offline.

---

## 5. Run Locally & Integrate with `@iqidis/blackboard-mcp`

```bash
# 1. Clone & install
git clone https://github.com/HJ616/claimproof.git
cd claimproof
npm install

# 2. Run automated test suite (Vitest)
npm test

# 3. Start local web app
npm run dev

# 4. Run CLI to emit wire-compatible .blackboard/ files for Claude Code / Codex
npm run cli -- --case case1-cardiac-moratorium --stage 2

# 5. Inspect the generated board directly with Irys's official MCP server (root .mcp.json included!)
claude mcp add blackboard -- npx @iqidis/blackboard-mcp
```

---

## 6. Legal & Regulatory Disclaimer

ClaimProof is an open-source analytical and evidence-structuring tool built to help policyholders verify insurer communications against published IRDAI Master Circulars (`IRDAI/HLT/CIR/PRO/84/5/2024`, 29 May 2024). It does not constitute formal legal representation; policyholders should review generated dossiers before filing with their Insurer GRO, IRDAI Bima Bharosa, or the Office of the Insurance Ombudsman.

## License

MIT License — see [LICENSE](LICENSE).
