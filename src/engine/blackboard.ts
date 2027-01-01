// Event-sourced Blackboard Engine implementing the exact 6-tool API & v3 schema of @iqidis/blackboard-mcp v1.3.1:
// bb_open, bb_record, bb_links, bb_check, bb_packet, bb_export + DecisionGuard atomic reopen + events.jsonl replay.

import { sha256Hex } from './hash';
import {
  AtlasMetadata,
  Blackboard,
  BlackboardEvent,
  BlackboardRecord,
  BoardLinksResult,
  BoardMeasurement,
  ConstraintCoverage,
  ExportArtifacts,
  FileCheck,
  Grounding,
  GroundingResult,
  GroundingStatus,
  PacketSnapshot,
  Provenance,
  RecordLink,
  RecordStanding,
  RecordType,
  SCHEMA_VERSION,
  SharedAnchorPair,
  StaleRecord,
} from './types';

export interface OpenBoardInput {
  id: string;
  task?: string;
  constraints?: string[];
  tags?: string[];
  atlas?: AtlasMetadata | null;
  update_atlas?: boolean;
  idempotency_key?: string;
}

export interface RecordInput {
  blackboard_id: string;
  idempotency_key: string;
  action?: 'create' | 'challenge' | 'withdraw' | 'dispute' | 'resolve';
  record_id?: string;
  type?: RecordType;
  standing?: RecordStanding;
  content?: string;
  target_ids?: string[];
  anchors?: string[];
  provenance?: Partial<Provenance>;
  closure_basis?: string[];
  evidence_refs?: string[];
  links?: RecordLink[];
  constraint_ids?: string[];
  agent_role?: string;
  session_stage?: number;
}

function normalizeText(value: string): string {
  return value.normalize('NFC').replace(/\s+/g, ' ').trim();
}

function normalizeTags(tags?: string[]): string[] | undefined {
  if (!tags || tags.length === 0) return undefined;
  const set = new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean));
  return set.size > 0 ? Array.from(set) : undefined;
}

function cloneBoard(board: Blackboard): Blackboard {
  return JSON.parse(JSON.stringify(board)) as Blackboard;
}

function makeEventId(revision: number, key: string): string {
  return `evt_${String(revision).padStart(4, '0')}_${sha256Hex(`${revision}:${key}`).slice(0, 8)}`;
}

function formatRecordId(num: number): string {
  return `rec_${String(num).padStart(3, '0')}`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildReverseClosureMap(records: BlackboardRecord[]): Map<string, Set<string>> {
  // Maps premiseId -> set of record IDs whose closure_basis directly contains premiseId
  const rev = new Map<string, Set<string>>();
  for (const r of records) {
    for (const basisId of r.closure_basis) {
      if (!rev.has(basisId)) rev.set(basisId, new Set());
      rev.get(basisId)!.add(r.id);
    }
  }
  return rev;
}

function findTransitiveDependents(startId: string, records: BlackboardRecord[]): Set<string> {
  const rev = buildReverseClosureMap(records);
  const visited = new Set<string>();
  const queue = [startId];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    const deps = rev.get(curr);
    if (!deps) continue;
    for (const dep of deps) {
      if (!visited.has(dep)) {
        visited.add(dep);
        queue.push(dep);
      }
    }
  }
  return visited;
}

export class BlackboardEngine {
  private board: Blackboard | null = null;
  private events: BlackboardEvent[] = [];
  private nowFn: () => string;

  constructor(nowFn: () => string = () => new Date().toISOString()) {
    this.nowFn = nowFn;
  }

  public getBoard(): Blackboard {
    if (!this.board) throw new Error('Blackboard not opened yet.');
    return cloneBoard(this.board);
  }

  public getEvents(): BlackboardEvent[] {
    return JSON.parse(JSON.stringify(this.events)) as BlackboardEvent[];
  }

  /** Tool 1: bb_open — Create or reopen a stable board, or update Atlas cursor */
  public bb_open(input: OpenBoardInput) {
    const now = this.nowFn();

    if (input.update_atlas) {
      if (!this.board || this.board.id !== input.id) {
        throw new Error(`Board "${input.id}" does not exist for update_atlas.`);
      }
      if (!input.idempotency_key) {
        throw new Error('idempotency_key is required with update_atlas.');
      }
      if (!input.atlas) {
        throw new Error('atlas metadata is required with update_atlas.');
      }
      if (this.board.atlas && this.board.atlas.corpus_dir !== input.atlas.corpus_dir) {
        throw new Error('atlas_corpus_mismatch: cannot change corpus_dir on an existing board.');
      }
      const existing = this.events.find((e) => e.idempotency_key === input.idempotency_key);
      if (existing) {
        return {
          ...this.openSummary(this.board),
          event_id: existing.event_id,
          deduped: true,
        };
      }
      const nextRev = this.board.revision + 1;
      const eventId = makeEventId(nextRev, input.idempotency_key);
      const evt: BlackboardEvent = {
        event_id: eventId,
        revision: nextRev,
        idempotency_key: input.idempotency_key,
        action: 'update_atlas',
        request_hash: sha256Hex(JSON.stringify(input)),
        payload: { atlas: input.atlas },
        created_at: now,
      };
      this.events.push(evt);
      this.board.atlas = { ...input.atlas };
      this.board.revision = nextRev;
      this.board.updated_at = now;
      this.board.last_event_id = eventId;
      return {
        ...this.openSummary(this.board),
        event_id: eventId,
        deduped: false,
      };
    }

    // Reopening existing board never mutates it
    if (this.board && this.board.id === input.id) {
      return this.openSummary(this.board);
    }

    const eventId = makeEventId(1, `open:${input.id}`);
    const tags = normalizeTags(input.tags);
    const board: Blackboard = {
      schema_version: SCHEMA_VERSION,
      id: input.id,
      task: input.task ?? '',
      constraints: [...(input.constraints ?? [])],
      ...(tags ? { tags } : {}),
      atlas: input.atlas ? { ...input.atlas } : null,
      revision: 1,
      next_record_num: 1,
      records: [],
      created_at: now,
      updated_at: now,
      last_event_id: eventId,
    };

    const evt: BlackboardEvent = {
      event_id: eventId,
      revision: 1,
      idempotency_key: input.idempotency_key ?? `open:${input.id}`,
      action: 'open',
      request_hash: sha256Hex(JSON.stringify({ id: input.id, task: board.task, constraints: board.constraints })),
      payload: {
        id: board.id,
        task: board.task,
        constraints: board.constraints,
        ...(tags ? { tags } : {}),
        atlas: board.atlas,
      },
      created_at: now,
    };

    this.board = board;
    this.events = [evt];
    return this.openSummary(board);
  }

  private openSummary(board: Blackboard) {
    return {
      board: cloneBoard(board),
      constraint_entries: board.constraints.map((text, idx) => ({
        id: `constraint_${idx + 1}`,
        text,
      })),
      open_questions: board.records.filter((r) => r.type === 'question' && r.status === 'active').map((r) => r.id),
      handoffs: board.records.filter((r) => r.type === 'handoff' && r.status === 'active').map((r) => r.id),
      unresolved_challenges: board.records
        .filter((r) => r.type === 'challenge' && r.status === 'active')
        .map((r) => r.id),
      reopened_decisions: board.records
        .filter((r) => r.type === 'decision' && r.status === 'reopened')
        .map((r) => r.id),
    };
  }

  /** Tool 2: bb_record — Append typed record or lifecycle transition with DecisionGuard atomic reopen */
  public bb_record(input: RecordInput): {
    board: Blackboard;
    event: BlackboardEvent;
    record_id: string;
    reopened_decisions: string[];
    deduped: boolean;
  } {
    if (!this.board || this.board.id !== input.blackboard_id) {
      throw new Error(`Board "${input.blackboard_id}" is not open.`);
    }
    if (!input.idempotency_key.trim()) {
      throw new Error('idempotency_key must be non-empty.');
    }

    const dup = this.events.find((e) => e.idempotency_key === input.idempotency_key);
    if (dup) {
      const recId = (dup.payload.record_id as string) ?? (dup.payload.created_record_id as string) ?? '';
      return {
        board: cloneBoard(this.board),
        event: dup,
        record_id: recId,
        reopened_decisions: (dup.payload.reopened_decisions as string[]) ?? [],
        deduped: true,
      };
    }

    const action = input.action ?? 'create';
    const now = this.nowFn();
    const nextRev = this.board.revision + 1;
    const eventId = makeEventId(nextRev, input.idempotency_key);
    const reopenedDecisions: string[] = [];

    const normalizeConstraintIds = (ids?: string[]): string[] => {
      if (!ids) return [];
      return ids.map((raw) => {
        if (/^constraint_\d+$/.test(raw)) return raw;
        const idx = this.board!.constraints.findIndex((c) => c === raw);
        return idx >= 0 ? `constraint_${idx + 1}` : raw;
      });
    };

    const buildProvenance = (p?: Partial<Provenance>): Provenance => {
      const prov: Provenance = {
        source_id: p?.source_id ?? '',
        quote: p?.quote ?? '',
        atlas_ptr: p?.atlas_ptr ?? '',
        verification_status: p?.verification_status ?? 'unknown',
      };
      if (p?.file_sha256) prov.file_sha256 = p.file_sha256;
      if (p?.locator) prov.locator = p.locator;
      return prov;
    };

    let resultRecordId = '';

    if (action === 'create') {
      const recId = formatRecordId(this.board.next_record_num++);
      const record: BlackboardRecord = {
        id: recId,
        type: input.type ?? 'observation',
        content: input.content ?? '',
        status: 'active',
        ...(input.standing ? { standing: input.standing } : {}),
        target_ids: [...(input.target_ids ?? [])],
        anchors: [...(input.anchors ?? [])],
        provenance: buildProvenance(input.provenance),
        closure_basis: [...(input.closure_basis ?? [])],
        evidence_refs: [...(input.evidence_refs ?? [])],
        links: [...(input.links ?? [])],
        constraint_ids: normalizeConstraintIds(input.constraint_ids),
        created_event_id: eventId,
        updated_event_id: eventId,
        ...(input.agent_role ? { agent_role: input.agent_role } : {}),
        ...(input.session_stage !== undefined ? { session_stage: input.session_stage } : {}),
      };
      this.board.records.push(record);
      resultRecordId = recId;

      const evt: BlackboardEvent = {
        event_id: eventId,
        revision: nextRev,
        idempotency_key: input.idempotency_key,
        action: 'record',
        request_hash: sha256Hex(JSON.stringify(input)),
        payload: { created_record_id: recId, record },
        created_at: now,
      };
      this.events.push(evt);
      this.board.revision = nextRev;
      this.board.updated_at = now;
      this.board.last_event_id = eventId;

      return {
        board: cloneBoard(this.board),
        event: evt,
        record_id: recId,
        reopened_decisions: [],
        deduped: false,
      };
    }

    // Lifecycle transitions require an existing record_id
    if (!input.record_id) {
      throw new Error(`record_id is required for action "${action}".`);
    }
    const target = this.board.records.find((r) => r.id === input.record_id);
    if (!target) {
      throw new Error(`Record "${input.record_id}" not found.`);
    }

    if (action === 'dispute' || action === 'withdraw') {
      target.status = action === 'dispute' ? 'disputed' : 'withdrawn';
      target.updated_event_id = eventId;

      // DecisionGuard: atomically reopen any active decision whose closure_basis depends transitively on target
      const dependents = findTransitiveDependents(target.id, this.board.records);
      if (target.type === 'decision' && action === 'dispute') {
        target.status = 'reopened';
        target.reopened_by_event_id = eventId;
        reopenedDecisions.push(target.id);
      }
      for (const rec of this.board.records) {
        if (rec.type === 'decision' && rec.status === 'active' && dependents.has(rec.id)) {
          rec.status = 'reopened';
          rec.updated_event_id = eventId;
          rec.reopened_by_event_id = eventId;
          reopenedDecisions.push(rec.id);
        }
      }

      // Optionally record an accompanying challenge entry if content was provided
      let challengeRec: BlackboardRecord | undefined;
      if (input.content && input.content.trim().length > 0) {
        const chId = formatRecordId(this.board.next_record_num++);
        challengeRec = {
          id: chId,
          type: 'challenge',
          content: input.content,
          status: 'active',
          standing: input.standing ?? 'established',
          target_ids: [target.id, ...(input.target_ids ?? [])],
          anchors: [...(input.anchors ?? [])],
          provenance: buildProvenance(input.provenance),
          closure_basis: [...(input.closure_basis ?? [])],
          evidence_refs: [...(input.evidence_refs ?? [])],
          links: [{ target_id: target.id, kind: action === 'dispute' ? 'disputes' : 'withdraws' }, ...(input.links ?? [])],
          constraint_ids: normalizeConstraintIds(input.constraint_ids),
          created_event_id: eventId,
          updated_event_id: eventId,
          ...(input.agent_role ? { agent_role: input.agent_role } : {}),
          ...(input.session_stage !== undefined ? { session_stage: input.session_stage } : {}),
        };
        this.board.records.push(challengeRec);
      }

      resultRecordId = challengeRec ? challengeRec.id : target.id;
      const evt: BlackboardEvent = {
        event_id: eventId,
        revision: nextRev,
        idempotency_key: input.idempotency_key,
        action,
        request_hash: sha256Hex(JSON.stringify(input)),
        payload: {
          record_id: target.id,
          ...(challengeRec ? { created_record_id: challengeRec.id, challenge_record: challengeRec } : {}),
          reopened_decisions: reopenedDecisions,
        },
        created_at: now,
      };
      this.events.push(evt);
      this.board.revision = nextRev;
      this.board.updated_at = now;
      this.board.last_event_id = eventId;

      return {
        board: cloneBoard(this.board),
        event: evt,
        record_id: resultRecordId,
        reopened_decisions: reopenedDecisions,
        deduped: false,
      };
    }

    if (action === 'challenge') {
      const chId = formatRecordId(this.board.next_record_num++);
      const challengeRec: BlackboardRecord = {
        id: chId,
        type: 'challenge',
        content: input.content ?? `Challenges ${target.id}`,
        status: 'active',
        standing: input.standing ?? 'established',
        target_ids: [target.id, ...(input.target_ids ?? [])],
        anchors: [...(input.anchors ?? [])],
        provenance: buildProvenance(input.provenance),
        closure_basis: [...(input.closure_basis ?? [])],
        evidence_refs: [...(input.evidence_refs ?? [])],
        links: [{ target_id: target.id, kind: 'challenges' }, ...(input.links ?? [])],
        constraint_ids: normalizeConstraintIds(input.constraint_ids),
        created_event_id: eventId,
        updated_event_id: eventId,
        ...(input.agent_role ? { agent_role: input.agent_role } : {}),
        ...(input.session_stage !== undefined ? { session_stage: input.session_stage } : {}),
      };
      this.board.records.push(challengeRec);
      resultRecordId = chId;

      const evt: BlackboardEvent = {
        event_id: eventId,
        revision: nextRev,
        idempotency_key: input.idempotency_key,
        action: 'challenge',
        request_hash: sha256Hex(JSON.stringify(input)),
        payload: { record_id: target.id, created_record_id: chId, challenge_record: challengeRec },
        created_at: now,
      };
      this.events.push(evt);
      this.board.revision = nextRev;
      this.board.updated_at = now;
      this.board.last_event_id = eventId;

      return {
        board: cloneBoard(this.board),
        event: evt,
        record_id: chId,
        reopened_decisions: [],
        deduped: false,
      };
    }

    // action === 'resolve'
    target.status = 'resolved';
    target.updated_event_id = eventId;
    let resolutionRec: BlackboardRecord | undefined;
    if (input.content && input.content.trim().length > 0) {
      const resId = formatRecordId(this.board.next_record_num++);
      resolutionRec = {
        id: resId,
        type: 'resolution',
        content: input.content,
        status: 'active',
        standing: input.standing ?? 'established',
        target_ids: [target.id, ...(input.target_ids ?? [])],
        anchors: [...(input.anchors ?? [])],
        provenance: buildProvenance(input.provenance),
        closure_basis: [...(input.closure_basis ?? [])],
        evidence_refs: [...(input.evidence_refs ?? [])],
        links: [{ target_id: target.id, kind: 'resolves' }, ...(input.links ?? [])],
        constraint_ids: normalizeConstraintIds(input.constraint_ids),
        created_event_id: eventId,
        updated_event_id: eventId,
        ...(input.agent_role ? { agent_role: input.agent_role } : {}),
        ...(input.session_stage !== undefined ? { session_stage: input.session_stage } : {}),
      };
      this.board.records.push(resolutionRec);
    }
    resultRecordId = resolutionRec ? resolutionRec.id : target.id;
    const evt: BlackboardEvent = {
      event_id: eventId,
      revision: nextRev,
      idempotency_key: input.idempotency_key,
      action: 'resolve',
      request_hash: sha256Hex(JSON.stringify(input)),
      payload: {
        record_id: target.id,
        ...(resolutionRec ? { created_record_id: resolutionRec.id, resolution_record: resolutionRec } : {}),
      },
      created_at: now,
    };
    this.events.push(evt);
    this.board.revision = nextRev;
    this.board.updated_at = now;
    this.board.last_event_id = eventId;

    return {
      board: cloneBoard(this.board),
      event: evt,
      record_id: resultRecordId,
      reopened_decisions: [],
      deduped: false,
    };
  }

  /** Tool 3: bb_links — Inspect anchor collisions, disputes, reopened decisions, orphan/unconsumed assertions */
  public static bb_links(board: Blackboard): BoardLinksResult {
    const active = board.records.filter((r) => r.status === 'active' || r.status === 'reopened');
    const isLinked = (a: BlackboardRecord, b: BlackboardRecord): boolean => {
      if (a.closure_basis.includes(b.id) || b.closure_basis.includes(a.id)) return true;
      if (a.links.some((l) => l.target_id === b.id) || b.links.some((l) => l.target_id === a.id)) return true;
      if (a.target_ids.includes(b.id) || b.target_ids.includes(a.id)) return true;
      return false;
    };

    const anchorMap = new Map<string, BlackboardRecord[]>();
    for (const rec of active) {
      for (const rawAnchor of rec.anchors) {
        const key = rawAnchor.trim().toLowerCase();
        if (!key) continue;
        if (!anchorMap.has(key)) anchorMap.set(key, []);
        anchorMap.get(key)!.push(rec);
      }
    }

    const unlinkedSharedAnchors: SharedAnchorPair[] = [];
    const seenPairs = new Set<string>();
    for (const [anchor, recs] of anchorMap.entries()) {
      for (let i = 0; i < recs.length; i++) {
        for (let j = i + 1; j < recs.length; j++) {
          const a = recs[i];
          const b = recs[j];
          const pairKey = [a.id, b.id].sort().join(':');
          if (!seenPairs.has(pairKey) && !isLinked(a, b)) {
            seenPairs.add(pairKey);
            unlinkedSharedAnchors.push({ anchor, record_a: a.id, record_b: b.id });
          }
        }
      }
    }

    // Backward reachability from active/reopened decisions, open questions, unresolved challenges
    const roots = board.records.filter(
      (r) =>
        (r.type === 'decision' && (r.status === 'active' || r.status === 'reopened')) ||
        (r.type === 'question' && r.status === 'active') ||
        (r.type === 'challenge' && r.status === 'active') ||
        (r.type === 'resolution' && r.status === 'active')
    );

    const byId = new Map(board.records.map((r) => [r.id, r]));
    const reachable = new Set<string>();
    const queue = roots.map((r) => r.id);
    while (queue.length > 0) {
      const id = queue.shift()!;
      if (reachable.has(id)) continue;
      reachable.add(id);
      const rec = byId.get(id);
      if (!rec) continue;
      for (const dep of [...rec.closure_basis, ...rec.target_ids, ...rec.links.map((l) => l.target_id)]) {
        if (!reachable.has(dep)) queue.push(dep);
      }
    }

    const assertions = board.records.filter(
      (r) => (r.type === 'observation' || r.type === 'claim') && r.status === 'active'
    );
    const unconsumedAssertions = assertions.filter((r) => !reachable.has(r.id)).map((r) => r.id);
    const orphanAssertions = assertions
      .filter(
        (r) =>
          r.closure_basis.length === 0 &&
          r.links.length === 0 &&
          !board.records.some((o) => o.closure_basis.includes(r.id) || o.links.some((l) => l.target_id === r.id))
      )
      .map((r) => r.id);

    const activeDecisions = board.records.filter((r) => r.type === 'decision' && r.status === 'active');
    const activeHandoffs = board.records.filter((r) => r.type === 'handoff' && r.status === 'active');

    const constraintCoverage: ConstraintCoverage[] = board.constraints.map((text, idx) => {
      const cid = `constraint_${idx + 1}`;
      const allRefs = board.records.filter((r) => r.constraint_ids.includes(cid)).map((r) => r.id);
      const activeRefs = board.records
        .filter(
          (r) =>
            r.constraint_ids.includes(cid) &&
            r.status === 'active' &&
            r.type !== 'question' &&
            r.type !== 'handoff' &&
            r.standing !== 'hypothesis'
        )
        .map((r) => r.id);
      return { constraint_id: cid, text, record_ids: allRefs, active_record_ids: activeRefs };
    });

    return {
      blackboard_id: board.id,
      revision: board.revision,
      unlinked_shared_anchors: unlinkedSharedAnchors,
      active_disputes: board.records
        .filter((r) => r.status === 'disputed' || (r.type === 'challenge' && r.status === 'active'))
        .map((r) => r.id),
      reopened_decisions: board.records
        .filter((r) => r.type === 'decision' && r.status === 'reopened')
        .map((r) => r.id),
      orphan_assertions: orphanAssertions,
      unconsumed_assertions: unconsumedAssertions,
      lifecycle_collisions: {
        superseded_active_records: [],
        competing_decisions: activeDecisions.length > 1 ? activeDecisions.map((d) => d.id) : [],
        prior_active_handoffs: activeHandoffs.length > 1 ? activeHandoffs.slice(0, -1).map((h) => h.id) : [],
      },
      constraint_coverage: constraintCoverage,
    };
  }

  /** Tool 4: bb_check — Read-only quote-grounding verification + SHA-256 source drift detection */
  public static bb_check(board: Blackboard, corpusMap: Record<string, string>): BoardMeasurement {
    const groundings: Record<string, GroundingResult> = {};
    const staleRecords: StaleRecord[] = [];
    const historicalStale: StaleRecord[] = [];
    const hashCache = new Map<string, string>();

    const getHash = (sourceId: string): string | undefined => {
      if (!(sourceId in corpusMap)) return undefined;
      if (!hashCache.has(sourceId)) {
        hashCache.set(sourceId, sha256Hex(corpusMap[sourceId]));
      }
      return hashCache.get(sourceId);
    };

    for (const rec of board.records) {
      const { source_id, quote, verification_status, file_sha256, locator } = rec.provenance;
      let fileCheck: FileCheck | undefined;
      let fileChanged = false;
      let fileMissing = false;

      if (file_sha256) {
        const actual = getHash(source_id);
        if (!actual) {
          fileMissing = true;
          fileCheck = { file_status: 'missing' };
        } else if (actual !== file_sha256) {
          fileChanged = true;
          fileCheck = { file_status: 'changed', actual_sha256: actual };
        } else {
          fileCheck = { file_status: 'matched', actual_sha256: actual };
        }

        if (fileChanged || fileMissing) {
          const entry: StaleRecord = {
            record_id: rec.id,
            source_id,
            ...(locator ? { locator } : {}),
            expected_sha256: file_sha256,
            ...(fileCheck.actual_sha256 ? { actual_sha256: fileCheck.actual_sha256 } : {}),
            reason: fileMissing ? 'source_missing' : 'source_changed',
          };
          if (rec.status === 'active' || rec.status === 'reopened') {
            staleRecords.push(entry);
          } else {
            historicalStale.push(entry);
          }
        }
      }

      if (verification_status === 'failed') {
        groundings[rec.id] = {
          grounding: 'failed',
          check_reason: 'Agent explicitly marked verification_status as failed.',
          canonical_source: source_id || undefined,
          ...(fileCheck ? { file_check: fileCheck } : {}),
        };
        continue;
      }

      if (fileMissing) {
        groundings[rec.id] = {
          grounding: 'failed',
          check_reason: `Source "${source_id}" is missing from corpus.`,
          canonical_source: source_id || undefined,
          file_check: fileCheck,
        };
        continue;
      }

      if (fileChanged) {
        groundings[rec.id] = {
          grounding: 'failed',
          check_reason: `Source "${source_id}" SHA-256 changed since recording (source drift detected).`,
          canonical_source: source_id || undefined,
          file_check: fileCheck,
        };
        continue;
      }

      if (!source_id || !quote.trim()) {
        if (verification_status === 'verified') {
          groundings[rec.id] = {
            grounding: 'declared',
            check_reason: 'Declared verified without a verifiable corpus quote.',
            canonical_source: source_id || undefined,
            ...(fileCheck ? { file_check: fileCheck } : {}),
          };
        } else {
          groundings[rec.id] = {
            grounding: 'unknown',
            check_reason: 'Derived / synthesis record without direct source quote (check closure_basis).',
            ...(fileCheck ? { file_check: fileCheck } : {}),
          };
        }
        continue;
      }

      const rawDoc = corpusMap[source_id];
      if (rawDoc === undefined) {
        groundings[rec.id] = {
          grounding: verification_status === 'verified' ? 'declared' : 'failed',
          check_reason: `Source "${source_id}" not present in mounted corpus.`,
          canonical_source: source_id,
          ...(fileCheck ? { file_check: fileCheck } : {}),
        };
        continue;
      }

      const normDoc = normalizeText(rawDoc);
      const normQuote = normalizeText(quote);
      if (normQuote.length > 0 && normDoc.includes(normQuote)) {
        groundings[rec.id] = {
          grounding: 'verified',
          check_reason: 'Exact quote matched in source corpus (whitespace & NFC normalized).',
          canonical_source: source_id,
          ...(fileCheck ? { file_check: fileCheck } : {}),
        };
      } else {
        groundings[rec.id] = {
          grounding: 'failed',
          check_reason: `Quote not found verbatim inside "${source_id}".`,
          canonical_source: source_id,
          ...(fileCheck ? { file_check: fileCheck } : {}),
        };
      }
    }

    // Transitive support evaluation over closure_basis for active assertions
    const byId = new Map(board.records.map((r) => [r.id, r]));
    const isSoundlySupported = (recId: string, seen = new Set<string>()): boolean => {
      if (seen.has(recId)) return false;
      seen.add(recId);
      const rec = byId.get(recId);
      if (!rec) return false;
      const g = groundings[recId]?.grounding;
      if (g === 'verified') return true;
      if (g === 'failed') return false;
      if (rec.closure_basis.length === 0) return false;
      return rec.closure_basis.every((premiseId) => isSoundlySupported(premiseId, new Set(seen)));
    };

    const assertions = board.records.filter(
      (r) =>
        (r.status === 'active' || r.status === 'reopened') &&
        r.type !== 'question' &&
        r.type !== 'handoff'
    );

    const supportedByVerified: string[] = [];
    const ungroundedIds: string[] = [];
    let anyFailed = false;
    let anyDeclared = false;

    for (const rec of assertions) {
      const g: Grounding = groundings[rec.id]?.grounding ?? 'unknown';
      if (g === 'failed') {
        anyFailed = true;
      } else if (g === 'declared') {
        anyDeclared = true;
      } else if (g === 'unknown') {
        if (isSoundlySupported(rec.id)) {
          supportedByVerified.push(rec.id);
        } else {
          ungroundedIds.push(rec.id);
        }
      }
    }

    let groundingStatus: GroundingStatus = 'verified';
    if (anyFailed) groundingStatus = 'failed';
    else if (assertions.length === 0 || ungroundedIds.length > 0) groundingStatus = 'unknown';
    else if (anyDeclared) groundingStatus = 'declared';
    else if (supportedByVerified.length > 0) groundingStatus = 'supported';

    // Identify active decisions transitively resting on stale records
    const staleReopenSet = new Set<string>();
    for (const stale of staleRecords) {
      const deps = findTransitiveDependents(stale.record_id, board.records);
      for (const depId of deps) {
        const dep = byId.get(depId);
        if (dep && dep.type === 'decision' && dep.status === 'active') {
          staleReopenSet.add(depId);
        }
      }
    }

    return {
      groundings,
      summary: {
        grounding_status: groundingStatus,
        supported_by_verified: supportedByVerified,
        ungrounded_record_ids: ungroundedIds,
      },
      staleness: {
        stale_records: staleRecords,
        historical_stale_records: historicalStale,
        stale_reopen_candidates: Array.from(staleReopenSet),
      },
    };
  }

  /** Tool 5: bb_packet — Immutable dependency-closed snapshot + SHA-256 packet digest */
  public static bb_packet(board: Blackboard, recordIds?: string[]): PacketSnapshot {
    let filteredBoard = cloneBoard(board);
    if (recordIds && recordIds.length > 0) {
      const byId = new Map(board.records.map((r) => [r.id, r]));
      const needed = new Set<string>();
      const queue = [...recordIds];
      while (queue.length > 0) {
        const id = queue.shift()!;
        if (needed.has(id)) continue;
        needed.add(id);
        const rec = byId.get(id);
        if (!rec) continue;
        for (const dep of [...rec.closure_basis, ...rec.target_ids, ...rec.links.map((l) => l.target_id)]) {
          if (!needed.has(dep)) queue.push(dep);
        }
      }
      filteredBoard.records = filteredBoard.records.filter((r) => needed.has(r.id));
    }

    const canonical = JSON.stringify({
      schema_version: filteredBoard.schema_version,
      id: filteredBoard.id,
      revision: filteredBoard.revision,
      task: filteredBoard.task,
      constraints: filteredBoard.constraints,
      records: filteredBoard.records.map(({ agent_role: _a, session_stage: _s, ...mcpFields }) => mcpFields),
    });

    return {
      blackboard_id: filteredBoard.id,
      revision: filteredBoard.revision,
      packet_digest: sha256Hex(canonical),
      record_count: filteredBoard.records.length,
      board: filteredBoard,
    };
  }

  /** Serialize pure @iqidis/blackboard-mcp v3 state.json and events.jsonl */
  public static toStrictMcpStateJson(board: Blackboard): string {
    const clean: Blackboard = {
      ...board,
      records: board.records.map(({ agent_role: _a, session_stage: _s, ...rest }) => rest),
    };
    return JSON.stringify(clean, null, 2);
  }

  public static toEventsJsonl(events: BlackboardEvent[]): string {
    return events.map((e) => JSON.stringify(e)).join('\n') + '\n';
  }

  /** Parse an @iqidis/blackboard-mcp events.jsonl string safely (discarding blank/malformed trailing lines) */
  public static parseEventsJsonl(raw: string): BlackboardEvent[] {
    const lines = raw.split(/\r?\n/);
    const parsed: BlackboardEvent[] = [];
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      try {
        const obj = JSON.parse(line) as BlackboardEvent;
        if (obj && typeof obj.event_id === 'string' && typeof obj.revision === 'number' && typeof obj.action === 'string') {
          parsed.push(obj);
        }
      } catch {
        // Mirror @iqidis/blackboard-mcp crash-recovery behavior: ignore a malformed trailing partial line
        if (i < lines.length - 1) {
          throw new Error(`Malformed JSONL at line ${i + 1}`);
        }
      }
    }
    if (parsed.length === 0) {
      throw new Error('No valid @iqidis/blackboard-mcp events found in file.');
    }
    return parsed.sort((a, b) => a.revision - b.revision);
  }

  /** Hydrate a mutable BlackboardEngine from existing event history (for live disputes/appends) */
  public static fromEvents(events: BlackboardEvent[], nowFn?: () => string): BlackboardEngine {
    if (events.length === 0) throw new Error('Cannot hydrate BlackboardEngine from empty event list.');
    const maxRev = Math.max(...events.map((e) => e.revision));
    const replayed = BlackboardEngine.replayToRevision(events, maxRev);
    if (!replayed) throw new Error('Failed to replay events into a valid Blackboard snapshot.');
    const engine = new BlackboardEngine(nowFn);
    engine.board = replayed;
    engine.events = JSON.parse(JSON.stringify(events)) as BlackboardEvent[];
    return engine;
  }

  /** Replay events.jsonl deterministically up to any target revision (Time-Travel Debugger!) */
  public static replayToRevision(events: BlackboardEvent[], targetRevision: number): Blackboard | null {
    const subset = events.filter((e) => e.revision <= targetRevision);
    if (subset.length === 0) return null;

    let board: Blackboard | null = null;
    for (const evt of subset) {
      if (evt.action === 'open') {
        const p = evt.payload;
        board = {
          schema_version: SCHEMA_VERSION,
          id: String(p.id),
          task: String(p.task ?? ''),
          constraints: Array.isArray(p.constraints) ? [...(p.constraints as string[])] : [],
          ...(Array.isArray(p.tags) ? { tags: [...(p.tags as string[])] } : {}),
          atlas: (p.atlas as AtlasMetadata | null) ?? null,
          revision: evt.revision,
          next_record_num: 1,
          records: [],
          created_at: evt.created_at,
          updated_at: evt.created_at,
          last_event_id: evt.event_id,
        };
      } else if (board && evt.action === 'update_atlas') {
        board.atlas = { ...(evt.payload.atlas as AtlasMetadata) };
        board.revision = evt.revision;
        board.updated_at = evt.created_at;
        board.last_event_id = evt.event_id;
      } else if (board && evt.action === 'record') {
        const rec = JSON.parse(JSON.stringify(evt.payload.record)) as BlackboardRecord;
        board.records.push(rec);
        board.next_record_num = Math.max(board.next_record_num, board.records.length + 1);
        board.revision = evt.revision;
        board.updated_at = evt.created_at;
        board.last_event_id = evt.event_id;
      } else if (board && (evt.action === 'dispute' || evt.action === 'withdraw')) {
        const targetId = String(evt.payload.record_id);
        const target = board.records.find((r) => r.id === targetId);
        if (target) {
          target.status = evt.action === 'dispute' ? 'disputed' : 'withdrawn';
          target.updated_event_id = evt.event_id;
        }
        const reopened = (evt.payload.reopened_decisions as string[]) ?? [];
        for (const decId of reopened) {
          const dec = board.records.find((r) => r.id === decId);
          if (dec) {
            dec.status = 'reopened';
            dec.updated_event_id = evt.event_id;
            dec.reopened_by_event_id = evt.event_id;
          }
        }
        if (evt.payload.challenge_record) {
          board.records.push(JSON.parse(JSON.stringify(evt.payload.challenge_record)) as BlackboardRecord);
          board.next_record_num = Math.max(board.next_record_num, board.records.length + 1);
        }
        board.revision = evt.revision;
        board.updated_at = evt.created_at;
        board.last_event_id = evt.event_id;
      } else if (board && evt.action === 'challenge') {
        if (evt.payload.challenge_record) {
          board.records.push(JSON.parse(JSON.stringify(evt.payload.challenge_record)) as BlackboardRecord);
          board.next_record_num = Math.max(board.next_record_num, board.records.length + 1);
        }
        board.revision = evt.revision;
        board.updated_at = evt.created_at;
        board.last_event_id = evt.event_id;
      } else if (board && evt.action === 'resolve') {
        const targetId = String(evt.payload.record_id);
        const target = board.records.find((r) => r.id === targetId);
        if (target) {
          target.status = 'resolved';
          target.updated_event_id = evt.event_id;
        }
        if (evt.payload.resolution_record) {
          board.records.push(JSON.parse(JSON.stringify(evt.payload.resolution_record)) as BlackboardRecord);
          board.next_record_num = Math.max(board.next_record_num, board.records.length + 1);
        }
        board.revision = evt.revision;
        board.updated_at = evt.created_at;
        board.last_event_id = evt.event_id;
      }
    }
    return board;
  }

  /** Tool 6: bb_export — Writes escaped interactive HTML, receipt.md, receipt.json + events.jsonl & state.json */
  public static bb_export(
    board: Blackboard,
    events: BlackboardEvent[],
    corpusMap: Record<string, string>,
    filename = 'board.html'
  ): ExportArtifacts {
    if (!/^[a-zA-Z0-9._-]+\.html$/.test(filename)) {
      throw new Error('Export filename must be a simple .html name without path traversal.');
    }
    const measurement = BlackboardEngine.bb_check(board, corpusMap);
    const links = BlackboardEngine.bb_links(board);
    const packet = BlackboardEngine.bb_packet(board);

    const receiptObj = {
      schema_version: SCHEMA_VERSION,
      exported_at: new Date().toISOString(),
      blackboard_id: board.id,
      revision: board.revision,
      packet_digest: packet.packet_digest,
      grounding_status: measurement.summary.grounding_status,
      record_count: board.records.length,
      verified_count: Object.values(measurement.groundings).filter((g) => g.grounding === 'verified').length,
      supported_by_verified: measurement.summary.supported_by_verified,
      stale_records: measurement.staleness.stale_records,
      reopened_decisions: links.reopened_decisions,
      active_disputes: links.active_disputes,
    };

    const receiptMdLines = [
      `# ClaimProof Audit Receipt — \`${board.id}\``,
      ``,
      `- **Schema:** \`@iqidis/blackboard-mcp\` v3 (\`schema_version: 3\`)`,
      `- **Revision:** \`${board.revision}\` | **Packet Digest:** \`${packet.packet_digest.slice(0, 16)}...\``,
      `- **Aggregate Grounding Status:** \`${measurement.summary.grounding_status.toUpperCase()}\``,
      `- **Records:** ${board.records.length} (${receiptObj.verified_count} quote-verified, ${measurement.summary.supported_by_verified.length} transitively supported)`,
      `- **Reopened Decisions:** ${links.reopened_decisions.length > 0 ? links.reopened_decisions.join(', ') : 'None'}`,
      `- **Stale Records (SHA-256 Drift):** ${measurement.staleness.stale_records.length}`,
      ``,
      `## Records & Verified Provenance`,
      ...board.records.map((r) => {
        const g = measurement.groundings[r.id];
        const basis = r.closure_basis.length > 0 ? ` | closure_basis: [${r.closure_basis.join(', ')}]` : '';
        const quoteLine = r.provenance.quote
          ? `\n  > "${r.provenance.quote}" — *${r.provenance.source_id}* (${r.provenance.locator ?? 'exact match'})`
          : '';
        return `- **[${r.id}] \`${r.type.toUpperCase()}\` (${r.status} | ${g?.grounding ?? 'unknown'})**: ${r.content}${basis}${quoteLine}`;
      }),
    ];

    const htmlRows = board.records
      .map((r) => {
        const g = measurement.groundings[r.id];
        return `<div class="card">
          <div class="meta"><strong>${escapeHtml(r.id)}</strong> · <span class="badge">${escapeHtml(r.type)}</span> · <span class="badge">${escapeHtml(r.status)}</span> · <span class="badge g-${escapeHtml(g?.grounding ?? 'unknown')}">${escapeHtml(g?.grounding ?? 'unknown')}</span></div>
          <p>${escapeHtml(r.content)}</p>
          ${r.provenance.quote ? `<blockquote>"${escapeHtml(r.provenance.quote)}"<footer>— ${escapeHtml(r.provenance.source_id)} ${r.provenance.locator ? `(${escapeHtml(r.provenance.locator)})` : ''}</footer></blockquote>` : ''}
          ${r.closure_basis.length ? `<div class="basis">closure_basis: ${escapeHtml(r.closure_basis.join(', '))}</div>` : ''}
        </div>`;
      })
      .join('\n');

    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>ClaimProof Blackboard Export — ${escapeHtml(board.id)}</title>
<style>
body{font-family:system-ui,-apple-system,sans-serif;background:#F8F6F1;color:#1A1816;max-width:960px;margin:2rem auto;padding:0 1.25rem;line-height:1.55}
h1{font-family:Georgia,serif;margin-bottom:.25rem}
.summary{background:#1A1816;color:#F8F6F1;padding:1rem 1.25rem;border-radius:10px;margin:1rem 0;font-family:monospace;font-size:.88rem}
.card{background:#fff;border:1px solid #E5E0D6;border-radius:10px;padding:1rem 1.25rem;margin:.75rem 0}
.meta{font-size:.82rem;color:#57534E;margin-bottom:.4rem}
.badge{display:inline-block;padding:2px 7px;border-radius:4px;background:#F1ECE3;font-family:monospace;font-size:.76rem;text-transform:uppercase}
.g-verified{background:#DCFCE7;color:#166534}.g-failed{background:#FEE2E2;color:#991B1B}.g-unknown{background:#FEF3C7;color:#92400E}
blockquote{margin:.5rem 0 0;padding:.5rem .85rem;border-left:3px solid #1A1816;background:#FAF8F4;font-size:.9rem}
blockquote footer{font-size:.78rem;color:#57534E;margin-top:.25rem}
.basis{font-family:monospace;font-size:.78rem;color:#57534E;margin-top:.4rem}
</style></head><body>
<h1>ClaimProof Blackboard Export: ${escapeHtml(board.id)}</h1>
<p>${escapeHtml(board.task)}</p>
<div class="summary">schema_version=3 | revision=${board.revision} | grounding=${escapeHtml(measurement.summary.grounding_status)} | packet_digest=${escapeHtml(packet.packet_digest)}</div>
${htmlRows}
</body></html>`;

    return {
      filename,
      html,
      receipt_md: receiptMdLines.join('\n'),
      receipt_json: JSON.stringify(receiptObj, null, 2),
      events_jsonl: BlackboardEngine.toEventsJsonl(events),
      state_json: BlackboardEngine.toStrictMcpStateJson(board),
    };
  }
}
