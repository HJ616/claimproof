// Exact schema compatibility with @iqidis/blackboard-mcp v1.3.1 (SCHEMA_VERSION = 3)
// Upstream reference: https://github.com/dl1683/irys-stateful-swarms/blob/master/packages/blackboard-mcp/src/types.ts

export const SCHEMA_VERSION = 3 as const;

export type RecordType =
  | 'claim'
  | 'decision'
  | 'challenge'
  | 'resolution'
  | 'observation'
  | 'question'
  | 'handoff';

export type RecordStanding = 'established' | 'derived' | 'hypothesis';
export type RecordStatus = 'active' | 'withdrawn' | 'disputed' | 'resolved' | 'reopened';
export type VerificationStatus = 'verified' | 'failed' | 'unknown';

/** Measured at read time and never persisted; verification_status is only the agent's own declaration. */
export type Grounding = 'verified' | 'declared' | 'failed' | 'unknown';
export type GroundingStatus = Grounding | 'supported';
export type FileStatus = 'matched' | 'changed' | 'missing' | 'unchecked';

export interface FileCheck {
  file_status: FileStatus;
  actual_sha256?: string;
}

export interface GroundingResult {
  grounding: Grounding;
  check_reason: string;
  canonical_source?: string;
  file_check?: FileCheck;
}

export interface GroundingSummary {
  grounding_status: GroundingStatus;
  supported_by_verified: string[];
  ungrounded_record_ids: string[];
}

export interface StaleRecord {
  record_id: string;
  source_id: string;
  locator?: string;
  expected_sha256: string;
  actual_sha256?: string;
  reason: 'source_changed' | 'source_missing';
}

export interface StalenessSummary {
  stale_records: StaleRecord[];
  historical_stale_records: StaleRecord[];
  stale_reopen_candidates: string[];
}

export interface BoardMeasurement {
  groundings: Record<string, GroundingResult>;
  summary: GroundingSummary;
  staleness: StalenessSummary;
}

export interface Provenance {
  source_id: string;
  quote: string;
  atlas_ptr: string;
  verification_status: VerificationStatus;
  file_sha256?: string;
  locator?: string;
}

export interface RecordLink {
  target_id: string;
  kind: string;
}

export interface BlackboardRecord {
  id: string;
  type: RecordType;
  content: string;
  status: RecordStatus;
  standing?: RecordStanding;
  target_ids: string[];
  anchors: string[];
  provenance: Provenance;
  closure_basis: string[];
  evidence_refs: string[];
  links: RecordLink[];
  constraint_ids: string[];
  created_event_id: string;
  updated_event_id: string;
  reopened_by_event_id?: string;
  /** Non-invasive UI metadata tag (omitted from strict MCP digest if absent) */
  agent_role?: string;
  session_stage?: number;
}

export interface AtlasMetadata {
  corpus_dir: string;
  gen_cursor: string;
}

export interface Blackboard {
  schema_version: typeof SCHEMA_VERSION;
  id: string;
  task: string;
  constraints: string[];
  tags?: string[];
  atlas: AtlasMetadata | null;
  revision: number;
  next_record_num: number;
  records: BlackboardRecord[];
  created_at: string;
  updated_at: string;
  last_event_id: string;
}

export type BlackboardEventAction =
  | 'open'
  | 'record'
  | 'challenge'
  | 'withdraw'
  | 'dispute'
  | 'resolve'
  | 'update_atlas'
  | 'legacy_migration';

export interface BlackboardEvent {
  event_id: string;
  revision: number;
  idempotency_key: string;
  action: BlackboardEventAction;
  request_hash: string;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface LifecycleCollisions {
  superseded_active_records: string[];
  competing_decisions: string[];
  prior_active_handoffs: string[];
}

export interface ConstraintCoverage {
  constraint_id: string;
  text: string;
  record_ids: string[];
  active_record_ids: string[];
}

export interface SharedAnchorPair {
  anchor: string;
  record_a: string;
  record_b: string;
}

export interface BoardLinksResult {
  blackboard_id: string;
  revision: number;
  unlinked_shared_anchors: SharedAnchorPair[];
  active_disputes: string[];
  reopened_decisions: string[];
  orphan_assertions: string[];
  unconsumed_assertions: string[];
  lifecycle_collisions: LifecycleCollisions;
  constraint_coverage: ConstraintCoverage[];
}

export interface PacketSnapshot {
  blackboard_id: string;
  revision: number;
  packet_digest: string;
  record_count: number;
  board: Blackboard;
}

export interface ExportArtifacts {
  filename: string;
  html: string;
  receipt_md: string;
  receipt_json: string;
  events_jsonl: string;
  state_json: string;
}

// --- ClaimProof Domain Types ---

export interface CaseDocument {
  id: string;
  title: string;
  category: 'policy' | 'denial' | 'hospital' | 'irdai' | 'addendum';
  date: string;
  stageAdded: 1 | 2;
  content: string;
}

export interface PlannedSwarmAction {
  stage: 1 | 2 | 3;
  agent: 'PolicyReader' | 'DenialAuditor' | 'IRDAIComplianceAgent' | 'ContradictionLinker' | 'DecisionGuard';
  summary: string;
  idempotency_key: string;
  action: 'create' | 'challenge' | 'withdraw' | 'dispute' | 'resolve';
  record_id?: string;
  type?: RecordType;
  standing?: RecordStanding;
  content?: string;
  target_ids?: string[];
  anchors?: string[];
  source_id?: string;
  quote?: string;
  locator?: string;
  closure_basis?: string[];
  links?: RecordLink[];
  constraint_ids?: string[];
}

export interface InsuranceCasePack {
  id: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  policyholder: string;
  city: string;
  insurer: string;
  tpa: string;
  policyNumber: string;
  claimId: string;
  claimedAmountINR: number;
  disallowedAmountINR: number;
  denialSummary: string;
  statutoryHooks: string[];
  constraints: string[];
  tags: string[];
  documents: CaseDocument[];
  hasStage2Escalation: boolean;
  stage2Headline?: string;
  stage2Description?: string;
  actions: PlannedSwarmAction[];
  ombudsmanJurisdiction: string;
}

export interface SwarmRunState {
  caseId: string;
  stageCompleted: 0 | 1 | 2 | 3;
  board: Blackboard;
  events: BlackboardEvent[];
  measurement: BoardMeasurement;
  links: BoardLinksResult;
  packet: PacketSnapshot;
  tokensUsedStateful: number;
  tokensWouldUseStateless: number;
  costStatefulUSD: number;
  costStatelessUSD: number;
}
