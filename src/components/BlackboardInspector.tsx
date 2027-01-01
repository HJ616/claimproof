import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  AlertOctagon,
  AlertTriangle,
  Clock,
  Link2,
  Quote,
  Terminal,
  Upload,
  Flame,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  Blackboard,
  BlackboardEvent,
  BlackboardRecord,
  BoardLinksResult,
  BoardMeasurement,
} from '../engine/types';

interface BlackboardInspectorProps {
  board: Blackboard;
  events: BlackboardEvent[];
  measurement: BoardMeasurement;
  links: BoardLinksResult;
  maxRevision: number;
  viewRevision: number;
  onChangeRevision: (rev: number) => void;
  selectedRecordId: string | null;
  onSelectRecord: (rec: BlackboardRecord) => void;
  onLiveDispute: (recordId: string, reason: string) => void;
  liveDisputeCount: number;
  onResetLiveDisputes: () => void;
  onImportJsonl: (rawText: string, filename: string) => void;
  importedBoardName: string | null;
  onClearImport: () => void;
  importError: string | null;
}

type FilterMode = 'all' | 'observation' | 'claim' | 'decision' | 'alerts';

export const BlackboardInspector: React.FC<BlackboardInspectorProps> = ({
  board,
  events,
  measurement,
  links,
  maxRevision,
  viewRevision,
  onChangeRevision,
  selectedRecordId,
  onSelectRecord,
  onLiveDispute,
  liveDisputeCount,
  onResetLiveDisputes,
  onImportJsonl,
  importedBoardName,
  onClearImport,
  importError,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [showJsonl, setShowJsonl] = useState(false);
  const [compactMode, setCompactMode] = useState(true);
  const [disputingRecordId, setDisputingRecordId] = useState<string | null>(null);
  const [disputeReason, setDisputeReason] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredRecords = board.records.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'observation') return r.type === 'observation';
    if (filter === 'claim') return r.type === 'claim' || r.type === 'resolution';
    if (filter === 'decision') return r.type === 'decision' || r.type === 'handoff';
    if (filter === 'alerts')
      return (
        r.status === 'reopened' ||
        r.status === 'disputed' ||
        r.type === 'challenge' ||
        measurement.groundings[r.id]?.grounding === 'failed'
      );
    return true;
  });

  const activeEvent = events.find((e) => e.revision === viewRevision);

  const handleJsonlFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onImportJsonl(String(reader.result ?? ''), file.name);
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const submitDispute = (recordId: string) => {
    const trimmed = disputeReason.trim();
    if (!trimmed) return;
    onLiveDispute(recordId, trimmed);
    setDisputingRecordId(null);
    setDisputeReason('');
  };

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-xl flex flex-col shadow-xs overflow-hidden">
      {/* Header + Time-Travel Scrubber */}
      <div className="p-4 border-b border-[#ECE7DD] bg-[#FAF8F4] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-sm text-[#1A1816] flex items-center gap-2 flex-wrap">
              Step-by-Step Proof Trail (Irys Blackboard)
              <span className="font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#EFEAE0] text-[#57534E]">
                v3
              </span>
              {importedBoardName && (
                <span className="inline-flex items-center gap-1 font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#E0F2FE] text-[#075985] border border-[#BAE6FD]">
                  Imported: {importedBoardName}
                  <button
                    onClick={onClearImport}
                    className="hover:text-[#0C4A6E] cursor-pointer"
                    title="Return to active case"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </h3>
            <p className="text-xs text-[#6B645A]">
              Click any card to highlight its proof on the right, or click <strong>Dispute</strong>{' '}
              to watch DecisionGuard auto-reopen verdicts.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setCompactMode((v) => !v)}
              className={`px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer ${
                compactMode
                  ? 'border-[#D8D0C2] bg-white text-[#57534E] hover:text-[#1A1816]'
                  : 'border-[#1A1816] bg-[#1A1816] text-white'
              }`}
            >
              {compactMode ? 'Show Tech Details' : 'Simple View'}
            </button>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#D8D0C2] bg-white text-xs font-mono-code text-[#1A1816] hover:bg-[#F3EFE6] cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              Import events.jsonl
              <input
                ref={fileInputRef}
                type="file"
                accept=".jsonl,.ndjson,.txt"
                onChange={handleJsonlFile}
                className="hidden"
              />
            </label>
            <button
              onClick={() => setShowJsonl((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[#D8D0C2] bg-white text-xs font-mono-code text-[#1A1816] hover:bg-[#F3EFE6] cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" />
              {showJsonl ? 'Hide log' : 'events.jsonl'}
            </button>
          </div>
        </div>

        {importError && (
          <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]">
            Import failed: {importError}
          </div>
        )}

        {liveDisputeCount > 0 && (
          <div className="p-2.5 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] flex items-center justify-between gap-2 text-xs text-[#92400E]">
            <span>
              <strong>{liveDisputeCount} interactive dispute(s)</strong> appended live to{' '}
              <code className="font-mono-code">events.jsonl</code> (DecisionGuard active).
            </span>
            <button
              onClick={onResetLiveDisputes}
              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#92400E] text-white text-[11px] font-medium hover:bg-[#78350F] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Disputes
            </button>
          </div>
        )}

        {/* Time-Travel Slider */}
        <div className="p-3 rounded-lg bg-white border border-[#E5DFD3] space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#1A1816] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#6B645A]" />
              Event-Sourced Time-Travel Replay
            </span>
            <span className="font-mono-code text-[11px] text-[#57534E]">
              Revision <strong className="text-[#1A1816]">{viewRevision}</strong> / {maxRevision}
              {activeEvent ? ` · action: ${activeEvent.action}` : ''}
            </span>
          </div>
          <input
            type="range"
            min={1}
            max={Math.max(1, maxRevision)}
            value={viewRevision}
            onChange={(e) => onChangeRevision(Number(e.target.value))}
            className="w-full accent-[#1A1816] cursor-pointer"
          />
          {activeEvent && (
            <div className="text-[11px] font-mono-code text-[#6B645A] truncate">
              {activeEvent.event_id} · key={activeEvent.idempotency_key}
            </div>
          )}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `All (${board.records.length})` },
              {
                id: 'observation',
                label: `Evidence (${board.records.filter((r) => r.type === 'observation').length})`,
              },
              {
                id: 'claim',
                label: `Contradictions (${board.records.filter((r) => r.type === 'claim' || r.type === 'resolution').length})`,
              },
              {
                id: 'decision',
                label: `Decisions (${board.records.filter((r) => r.type === 'decision' || r.type === 'handoff').length})`,
              },
              {
                id: 'alerts',
                label: `Disputes / Reopens (${links.reopened_decisions.length + links.active_disputes.length})`,
              },
            ] as { id: FilterMode; label: string }[]
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                filter === f.id
                  ? 'bg-[#1A1816] text-[#F8F6F1]'
                  : 'bg-white border border-[#E2DACB] text-[#57534E] hover:text-[#1A1816]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Optional raw events.jsonl inspector */}
      {showJsonl && (
        <div className="p-3 bg-[#1A1816] text-[#E7E2D8] font-mono-code text-[11px] max-h-56 overflow-y-auto border-b border-[#332F2A]">
          <div className="text-[#A8A095] mb-1.5">
            # .blackboard/{board.id}/events.jsonl ({events.filter((e) => e.revision <= viewRevision).length} events)
          </div>
          {events
            .filter((e) => e.revision <= viewRevision)
            .map((e) => (
              <div key={e.event_id} className="py-0.5 border-b border-white/5 break-all">
                <span className="text-[#FDE68A]">rev {e.revision}</span>{' '}
                <span className="text-[#86EFAC]">{e.action}</span>{' '}
                <span className="text-[#D6CFC2]">{e.event_id}</span>{' '}
                <span className="text-[#94A3B8]">key={e.idempotency_key}</span>
              </div>
            ))}
        </div>
      )}

      {/* Record Cards */}
      <div className="p-4 space-y-3 max-h-[680px] overflow-y-auto">
        {filteredRecords.length === 0 ? (
          <p className="text-sm text-[#6B645A] py-6 text-center">
            No records in this filter at revision {viewRevision}. Scrub the slider forward to see
            agents write to the Blackboard.
          </p>
        ) : (
          filteredRecords.map((rec) => {
            const g = measurement.groundings[rec.id];
            const isSupported = measurement.summary.supported_by_verified.includes(rec.id);
            const isSelected = selectedRecordId === rec.id;
            const canDispute =
              viewRevision === maxRevision &&
              rec.status === 'active' &&
              (rec.type === 'observation' || rec.type === 'claim' || rec.type === 'decision');

            const statusBadge =
              rec.status === 'reopened'
                ? 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B]/40'
                : rec.status === 'disputed'
                ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
                : rec.status === 'resolved'
                ? 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]'
                : rec.status === 'withdrawn'
                ? 'bg-[#F3F4F6] text-[#4B5563] border-[#D1D5DB]'
                : 'bg-[#F3EFE6] text-[#1A1816] border-[#E2DACB]';

            const groundingBadge =
              g?.grounding === 'verified'
                ? {
                    cls: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
                    label: 'VERIFIED QUOTE',
                    icon: <CheckCircle2 className="w-3 h-3" />,
                  }
                : g?.grounding === 'failed'
                ? {
                    cls: 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]',
                    label: 'GROUNDING FAILED',
                    icon: <AlertOctagon className="w-3 h-3" />,
                  }
                : isSupported
                ? {
                    cls: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
                    label: 'SUPPORTED BASIS',
                    icon: <CheckCircle2 className="w-3 h-3" />,
                  }
                : {
                    cls: 'bg-[#F3EFE6] text-[#57534E] border-[#E2DACB]',
                    label: rec.type.toUpperCase(),
                    icon: null,
                  };

            return (
              <div
                key={rec.id}
                onClick={() => onSelectRecord(rec)}
                className={`p-3.5 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[#1A1816] bg-[#FAF8F4] ring-1 ring-[#1A1816]'
                    : rec.status === 'reopened'
                    ? 'border-[#F59E0B] bg-[#FFFBEB]/60 hover:border-[#B45309]'
                    : g?.grounding === 'failed'
                    ? 'border-[#FCA5A5] bg-[#FEF2F2]/70'
                    : 'border-[#E5DFD3] bg-white hover:border-[#B7AEA0]'
                }`}
              >
                {/* Top metadata line */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-code text-xs font-bold text-[#1A1816]">
                      {rec.id}
                    </span>
                    <span className="font-mono-code text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#1A1816] text-[#F8F6F1]">
                      {rec.type}
                    </span>
                    <span
                      className={`font-mono-code text-[10px] uppercase px-1.5 py-0.5 rounded border ${statusBadge}`}
                    >
                      {rec.status}
                    </span>
                    {rec.agent_role && (
                      <span className="text-[11px] text-[#6B645A] font-medium">
                        by {rec.agent_role}
                      </span>
                    )}
                    {rec.session_stage === 2 && (
                      <span className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E]">
                        Session 2
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canDispute && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDisputingRecordId(disputingRecordId === rec.id ? null : rec.id);
                          setDisputeReason(
                            `Insurer counter-argument challenging ${rec.id} — testing DecisionGuard atomic reopen.`
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#FCD34D] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7] font-mono-code text-[10px] font-semibold cursor-pointer"
                        title="Trigger bb_record(action: dispute) to watch DecisionGuard atomically reopen dependent decisions"
                      >
                        <Flame className="w-3 h-3" /> Dispute
                      </button>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 font-mono-code text-[10px] font-semibold px-2 py-0.5 rounded-full border ${groundingBadge.cls}`}
                    >
                      {groundingBadge.icon}
                      {groundingBadge.label}
                    </span>
                  </div>
                </div>

                {/* Inline Live Dispute Form */}
                {disputingRecordId === rec.id && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mb-2.5 p-2.5 rounded-lg bg-[#FFFBEB] border border-[#F59E0B] space-y-2"
                  >
                    <div className="text-[11px] font-mono-code font-semibold text-[#92400E]">
                      Trigger Live bb_record(action=&quot;dispute&quot;, record_id=&quot;{rec.id}&quot;)
                    </div>
                    <input
                      value={disputeReason}
                      onChange={(e) => setDisputeReason(e.target.value)}
                      placeholder="Enter counter-evidence or insurer objection..."
                      className="w-full px-2.5 py-1.5 rounded border border-[#FCD34D] bg-white text-xs text-[#1A1816]"
                    />
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => setDisputingRecordId(null)}
                        className="px-2.5 py-1 rounded text-xs text-[#57534E] hover:text-[#1A1816] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => submitDispute(rec.id)}
                        className="px-3 py-1 rounded bg-[#B45309] text-white text-xs font-semibold hover:bg-[#92400E] cursor-pointer"
                      >
                        Fire DecisionGuard Dispute
                      </button>
                    </div>
                  </div>
                )}

                {/* Main Content */}
                <p
                  className={`text-[13px] text-[#1A1816] leading-snug ${
                    compactMode && !isSelected ? 'line-clamp-2' : ''
                  }`}
                >
                  {rec.content}
                </p>

                {/* Reopened event banner */}
                {rec.reopened_by_event_id && (
                  <div className="mt-2 px-2.5 py-1.5 rounded bg-[#FEF3C7] border border-[#F59E0B]/40 text-[11px] font-mono-code text-[#92400E] flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Auto-reopened by DecisionGuard ({rec.reopened_by_event_id})
                  </div>
                )}

                {/* Quote provenance (shown when expanded or selected) */}
                {rec.provenance.quote && (!compactMode || isSelected) && (
                  <div className="mt-2.5 p-2.5 rounded-lg bg-[#FAF8F4] border-l-2 border-[#1A1816] text-xs text-[#4A453E]">
                    <div className="flex items-start gap-1.5">
                      <Quote className="w-3.5 h-3.5 text-[#8A8175] shrink-0 mt-0.5" />
                      <span className="italic">&ldquo;{rec.provenance.quote}&rdquo;</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-mono-code text-[#6B645A]">
                      <span>
                        {rec.provenance.source_id}
                        {rec.provenance.locator ? ` · ${rec.provenance.locator}` : ''}
                      </span>
                      {g?.file_check && (
                        <span
                          className={
                            g.file_check.file_status === 'matched'
                              ? 'text-[#166534]'
                              : 'text-[#B91C1C] font-semibold'
                          }
                        >
                          sha256: {g.file_check.file_status}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Closure basis links (shown in Tech Details or when selected) */}
                {rec.closure_basis.length > 0 && (!compactMode || isSelected) && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] font-mono-code text-[#57534E]">
                    <Link2 className="w-3 h-3 text-[#8A8175]" />
                    <span>depends on:</span>
                    {rec.closure_basis.map((cid) => (
                      <span
                        key={cid}
                        className="px-1.5 py-0.5 rounded bg-[#EFEAE0] text-[#1A1816]"
                      >
                        {cid}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
