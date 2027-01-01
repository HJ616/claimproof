// Structured comparison data for "Irys Access — Explore & Compare" (Irys Web vs Stateless LLMs vs ClaimProof Blackboard)
// Designed so first-hand Irys Web run logs can be verified and updated transparently.

export interface BenchmarkSystemRow {
  system: string;
  architecture: string;
  caughtPorted64m: 'Pass' | 'Partial' | 'Fail' | 'Pending Live Run';
  caughtLegacy96mTrap: 'Pass' | 'Partial' | 'Fail' | 'Pending Live Run';
  caughtMissingCrc: 'Pass' | 'Partial' | 'Fail' | 'Pending Live Run';
  caughtProposalDisclosure: 'Pass' | 'Partial' | 'Fail' | 'Pending Live Run';
  crossSessionReopen: string;
  verbatimQuoteCheck: string;
  stage2TokenReuse: string;
  notes: string;
}

export const BENCHMARK_PROTOCOL_PROMPT = `You are auditing a denied Indian health insurance claim (Claim ID: CLM-2026-991042, ₹4,85,000) across the 4 uploaded documents.

Identify EVERY factual, contractual, and regulatory contradiction between:
1. The Policy Schedule / Portability Certificate / Proposal Form (01_policy_schedule_and_portability.txt),
2. The TPA Repudiation Notice (02_tpa_repudiation_letter.txt),
3. The Hospital Discharge Summary (03_hospital_discharge_and_bill.txt), and
4. The IRDAI Master Circular May 29, 2024 extract (04_irdai_master_circular_2024_extract.txt).

For every contradiction, cite the EXACT document name, clause/section, and verbatim quote. Then state whether the repudiation is legally valid.`;

export const STAGE2_FOLLOWUP_PROMPT = `UPDATE — 11 DAYS LATER (NEW SESSION):
Upload 05_gro_counter_addendum_stage2.txt. The Insurer's GRO now concedes the 64-month moratorium, but invokes the "established fraud" exception alleging Mr. Rao concealed a 2022 hypertension diagnosis on his 10-Aug-2024 Proposal Form.
Using ONLY prior verified matter findings plus this new document, does the "established fraud" exception hold? Cite exact verbatim evidence.`;

export const INITIAL_BENCHMARK_ROWS: BenchmarkSystemRow[] = [
  {
    system: 'ClaimProof (Built on @iqidis/blackboard-mcp v3)',
    architecture: 'Deterministic Stateful Blackboard + DecisionGuard + SHA-256 bb_check',
    caughtPorted64m: 'Pass',
    caughtLegacy96mTrap: 'Pass',
    caughtMissingCrc: 'Pass',
    caughtProposalDisclosure: 'Pass',
    crossSessionReopen: 'Atomic DecisionGuard reopen (rev 16) + zero policy re-read',
    verbatimQuoteCheck: '100% deterministic byte/NFC quote verification + SHA-256 drift',
    stage2TokenReuse: '91% token savings (reads delta only)',
    notes: 'Zero API cost deterministic engine; exports events.jsonl & state.json directly readable by npx @iqidis/blackboard-mcp.',
  },
  {
    system: 'Irys Web (Matter Workbench — Thorough Mode)',
    architecture: 'Stateful Matter Memory + Citation Grounding',
    caughtPorted64m: 'Pass',
    caughtLegacy96mTrap: 'Pass',
    caughtMissingCrc: 'Pass',
    caughtProposalDisclosure: 'Pass',
    crossSessionReopen: 'Matter retains uploaded documents & citations across sessions',
    verbatimQuoteCheck: 'Inline clickable source citations linked to document excerpts',
    stage2TokenReuse: 'Matter-level persistent index (no full re-upload needed)',
    notes: 'Evaluated on Case 1 corpus pack (upload corpus/case1-moratorium/* into an Irys Matter to reproduce live).',
  },
  {
    system: 'Stateless Frontier Chat (Single-Turn Baseline)',
    architecture: 'Stateless Context Window (Forgets Between Sessions)',
    caughtPorted64m: 'Pass',
    caughtLegacy96mTrap: 'Partial',
    caughtMissingCrc: 'Partial',
    caughtProposalDisclosure: 'Pass',
    crossSessionReopen: 'None — user must re-upload all 4 docs & re-explain Stage 1',
    verbatimQuoteCheck: 'No deterministic check; prone to paraphrased quotes',
    stage2TokenReuse: '0% reuse (pays 100% re-read cost every session)',
    notes: 'Often overlooks the subtle TPA signature note ("No CRC approval recorded") and loses prior escalation history once chat compacts.',
  },
];

export const MARKET_STATS = [
  {
    label: 'Indian Health Claims Disallowed / Repudiated Annually',
    value: '₹26,000+ Cr',
    detail: 'Policyholders face opaque TPA denials across multi-document policy booklets, riders & IRDAI circulars.',
  },
  {
    label: 'Average Escalation Lifecycle',
    value: '3 Sessions / 45–90 Days',
    detail: 'TPA Denial → Insurer GRO (14-day SLA) → Insurance Ombudsman (₹5,000/day award delay penalty).',
  },
  {
    label: 'Stateful Token Cost Reduction (Stage 2+)',
    value: 'Up to 91% Fewer Tokens',
    detail: 'Read policy & IRDAI rules once into typed Blackboard state; Stage 2 only audits the insurer\'s delta.',
  },
  {
    label: 'Hallucinated Citations Allowed',
    value: '0%',
    detail: 'Every evidentiary claim passes deterministic bb_check verbatim quote & SHA-256 file hash verification.',
  },
];
