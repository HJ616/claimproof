import { describe, expect, it } from 'vitest';
import { sha256Hex } from '../src/engine/hash';
import { BlackboardEngine } from '../src/engine/blackboard';
import { INSURANCE_CASES } from '../src/engine/cases';
import { buildCorpusMap, runCasePackSwarm, runCustomZeroCostAudit } from '../src/engine/swarm';
import {
  generateCustomOmbudsmanRebuttal,
  generateOmbudsmanRebuttal,
} from '../src/engine/rebuttal';
import {
  gradeAiOutputOnCase1,
  SAMPLE_IRYS_LIVE_OUTPUT,
  SAMPLE_STATELESS_OUTPUT,
} from '../src/engine/grader';

describe('SHA-256 FIPS 180-4 implementation', () => {
  it('matches canonical NIST SHA-256 test vectors', () => {
    expect(sha256Hex('')).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
    expect(sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  });
});

describe('BlackboardEngine (@iqidis/blackboard-mcp v3 compatibility)', () => {
  it('enforces idempotent bb_open, bb_record, and DecisionGuard atomic reopen on dispute', () => {
    const engine = new BlackboardEngine(() => '2027-01-01T14:00:00.000Z');
    const corpus = { 'doc1.txt': 'Policyholder holds 64 continuous months of coverage.' };
    const hash = sha256Hex(corpus['doc1.txt']);

    engine.bb_open({
      id: 'test-board',
      task: 'Verify moratorium',
      constraints: ['Must verify quote'],
      tags: ['IRDAI', 'irdai'],
      atlas: { corpus_dir: 'corpus', gen_cursor: 's1' },
    });

    // Reopening does not mutate board
    const reopened = engine.bb_open({ id: 'test-board', task: 'Should be ignored' });
    expect(reopened.board.task).toBe('Verify moratorium');
    expect(reopened.board.tags).toEqual(['irdai']);

    // Idempotent record creation
    const r1 = engine.bb_record({
      blackboard_id: 'test-board',
      idempotency_key: 'k-obs-1',
      type: 'observation',
      content: '64 continuous months verified.',
      provenance: {
        source_id: 'doc1.txt',
        quote: '64 continuous months of coverage.',
        verification_status: 'verified',
        file_sha256: hash,
      },
      constraint_ids: ['constraint_1'],
    });
    const r1Dup = engine.bb_record({
      blackboard_id: 'test-board',
      idempotency_key: 'k-obs-1',
      type: 'observation',
      content: '64 continuous months verified.',
    });
    expect(r1Dup.deduped).toBe(true);
    expect(r1Dup.record_id).toBe(r1.record_id);

    const claim = engine.bb_record({
      blackboard_id: 'test-board',
      idempotency_key: 'k-claim-1',
      type: 'claim',
      content: 'Moratorium bar applies.',
      closure_basis: [r1.record_id],
    });

    const dec = engine.bb_record({
      blackboard_id: 'test-board',
      idempotency_key: 'k-dec-1',
      type: 'decision',
      content: 'Demand immediate settlement.',
      closure_basis: [claim.record_id],
    });

    // Dispute upstream claim -> DecisionGuard MUST atomically reopen downstream decision!
    const dispute = engine.bb_record({
      blackboard_id: 'test-board',
      idempotency_key: 'k-dispute-1',
      action: 'dispute',
      record_id: claim.record_id,
      content: 'Insurer raised established fraud carve-out.',
    });

    expect(dispute.reopened_decisions).toContain(dec.record_id);
    const decAfter = dispute.board.records.find((r) => r.id === dec.record_id);
    expect(decAfter?.status).toBe('reopened');
    expect(decAfter?.reopened_by_event_id).toBe(dispute.event.event_id);

    // Deterministic event-log replay matches final snapshot
    const replayed = BlackboardEngine.replayToRevision(engine.getEvents(), dispute.board.revision);
    expect(replayed?.records.length).toBe(dispute.board.records.length);
    expect(replayed?.records.find((r) => r.id === dec.record_id)?.status).toBe('reopened');
  });

  it('rejects atlas_corpus_mismatch when updating atlas cursor', () => {
    const engine = new BlackboardEngine();
    engine.bb_open({
      id: 'atlas-test',
      atlas: { corpus_dir: 'corpus/a', gen_cursor: '1' },
    });
    expect(() =>
      engine.bb_open({
        id: 'atlas-test',
        update_atlas: true,
        idempotency_key: 'u1',
        atlas: { corpus_dir: 'corpus/b', gen_cursor: '2' },
      })
    ).toThrow(/atlas_corpus_mismatch/);
  });

  it('parses events.jsonl with crash-safe trailing line recovery and supports hydrated live disputes', () => {
    const case1 = INSURANCE_CASES[0];
    const s1 = runCasePackSwarm(case1, 1);
    const rawJsonl = BlackboardEngine.toEventsJsonl(s1.events) + '{"truncated_partial_line": true';

    const parsed = BlackboardEngine.parseEventsJsonl(rawJsonl);
    expect(parsed.length).toBe(s1.events.length);

    const hydrated = BlackboardEngine.fromEvents(parsed);
    const liveDispute = hydrated.bb_record({
      blackboard_id: case1.id,
      idempotency_key: 'interactive-dispute-test',
      action: 'dispute',
      record_id: 'rec_009',
      content: 'Interactive test challenging moratorium sufficiency.',
    });
    expect(liveDispute.reopened_decisions).toContain('rec_012');
    expect(liveDispute.board.revision).toBe(s1.board.revision + 1);
  });
});

describe('ClaimProof 3 Case Packs — 100% Quote Verification, Stage 2 Reopen & SHA-256 Drift', () => {
  for (const casePack of INSURANCE_CASES) {
    it(`achieves zero failed quotes on ${casePack.id} (Stage 1 & Stage 2)`, () => {
      const s1 = runCasePackSwarm(casePack, 1);
      expect(['verified', 'supported']).toContain(s1.measurement.summary.grounding_status);
      expect(s1.measurement.summary.ungrounded_record_ids).toEqual([]);
      expect(s1.measurement.staleness.stale_records).toEqual([]);

      if (casePack.hasStage2Escalation) {
        const s2 = runCasePackSwarm(casePack, 2);
        expect(['verified', 'supported']).toContain(s2.measurement.summary.grounding_status);
        expect(s2.links.reopened_decisions.length).toBeGreaterThanOrEqual(1);
        expect(s2.tokensUsedStateful).toBeLessThan(s2.tokensWouldUseStateless);

        const rebuttal = generateOmbudsmanRebuttal(casePack, s2);
        expect(rebuttal).toContain('INSURANCE OMBUDSMAN');
        expect(rebuttal).toContain('₹5,000 per day');
      }
    });
  }

  it('detects SHA-256 source tamper and flags stale_reopen_candidates via bb_check', () => {
    const case1 = INSURANCE_CASES[0];
    const docId = case1.documents[0].id;
    const tampered = { [docId]: case1.documents[0].content + '\n[ALTERED CLAUSE]' };
    const run = runCasePackSwarm(case1, 1, tampered);

    expect(run.measurement.summary.grounding_status).toBe('failed');
    expect(run.measurement.staleness.stale_records.length).toBeGreaterThan(0);
    expect(run.measurement.staleness.stale_reopen_candidates).toContain('rec_012');
  });

  it('exports valid HTML, receipt.md, receipt.json, events.jsonl, and state.json', () => {
    const case1 = INSURANCE_CASES[0];
    const run = runCasePackSwarm(case1, 2);
    const corpus = buildCorpusMap(case1.documents, true);
    const artifacts = BlackboardEngine.bb_export(run.board, run.events, corpus, 'case1.html');

    expect(artifacts.html).toContain('<!doctype html>');
    expect(artifacts.receipt_md).toContain('ClaimProof Audit Receipt');
    expect(JSON.parse(artifacts.receipt_json).schema_version).toBe(3);
    expect(JSON.parse(artifacts.state_json).schema_version).toBe(3);
    expect(artifacts.events_jsonl.trim().split('\n').length).toBe(run.events.length);
  });
});

describe('Custom Zero-Cost 8-Rule IRDAI Denial Auditor & Rebuttal Generator', () => {
  it('flags moratorium, PED, missing CRC, proportionate, consumables, fraud, cashless TAT, and missing clause citation', () => {
    const result = runCustomZeroCostAudit({
      policyholderName: 'Test Policyholder',
      policyNumber: 'POL-2021-100',
      claimedAmountINR: 250000,
      policyText:
        'Continuous coverage 66 months ported from prior insurer. Proposal declared reading. Proportionate deduction excluded on pharmacy. Consumables Shield Rider active.',
      denialText:
        'Claim repudiated by TPA desk officer citing fraudulent non-disclosure of pre-existing condition under 8-year moratorium, proportionate deduction applied to pharmacy, non-medical consumables rejected, and extra room day due to cashless discharge delay.',
    });

    expect(result.matchedRules.length).toBe(8);
    expect(['verified', 'supported']).toContain(result.runState.measurement.summary.grounding_status);

    const letter = generateCustomOmbudsmanRebuttal({
      policyholderName: 'Test Policyholder',
      policyNumber: 'POL-2021-100',
      claimedAmountINR: 250000,
      runState: result.runState,
    });
    expect(letter).toContain('INSURANCE OMBUDSMAN REBUTTAL');
    expect(letter).toContain('₹5,000 per day');
  });
});

describe('Live bb_check AI Output Citation Verifier & Contradiction Grader', () => {
  it('verifies all verbatim quotes & catches 6/6 contradictions plus blog bleed on live Irys Web run', () => {
    const report = gradeAiOutputOnCase1(SAMPLE_IRYS_LIVE_OUTPUT);
    expect(report.contradictionsCaught).toBe(6);
    expect(report.quotesFound).toBeGreaterThanOrEqual(5);
    expect(report.quotePrecisionPct).toBe(100);
    expect(report.secondaryBlogDomains).toEqual(expect.arrayContaining(['wealthmunshi.com', 'caalley.com']));
    expect(report.overallScore).toBeGreaterThanOrEqual(90);
  });

  it('penalizes paraphrased quotes and missed CRC approval on stateless chat sample', () => {
    const report = gradeAiOutputOnCase1(SAMPLE_STATELESS_OUTPUT);
    expect(report.contradictionsCaught).toBeLessThan(6);
    expect(report.quotesVerified).toBe(0);
    expect(report.overallScore).toBeLessThan(50);
  });
});
