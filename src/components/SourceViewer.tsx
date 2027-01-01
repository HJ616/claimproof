import React, { useMemo } from 'react';
import { FileText, ShieldCheck, ShieldAlert, Wrench, RotateCcw } from 'lucide-react';
import { BlackboardRecord, BoardMeasurement, CaseDocument } from '../engine/types';
import { sha256Hex } from '../engine/hash';

interface SourceViewerProps {
  documents: CaseDocument[];
  stage: 1 | 2;
  activeDocId: string;
  onSelectDoc: (docId: string) => void;
  selectedRecord: BlackboardRecord | null;
  measurement: BoardMeasurement;
  tamperedOverrides: Record<string, string>;
  onSimulateTamper: (docId: string) => void;
  onRestoreDoc: (docId: string) => void;
}

function renderHighlightedText(content: string, quote?: string): React.ReactNode {
  if (!quote || !quote.trim()) {
    return <pre className="whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-[#2D2A26]">{content}</pre>;
  }

  // Try direct index match first, then whitespace-flexible regex
  const exactIdx = content.indexOf(quote);
  if (exactIdx !== -1) {
    const before = content.slice(0, exactIdx);
    const match = content.slice(exactIdx, exactIdx + quote.length);
    const after = content.slice(exactIdx + quote.length);
    return (
      <pre className="whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-[#2D2A26]">
        {before}
        <mark className="bg-[#BBF7D0] text-[#14532D] px-1 py-0.5 rounded font-semibold ring-1 ring-[#16A34A]/40">
          {match}
        </mark>
        {after}
      </pre>
    );
  }

  // Whitespace-flexible highlight fallback
  const escapedTokens = quote
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escapedTokens.length > 0) {
    const re = new RegExp(escapedTokens.join('\\s+'), 'm');
    const m = content.match(re);
    if (m && m.index !== undefined) {
      const before = content.slice(0, m.index);
      const after = content.slice(m.index + m[0].length);
      return (
        <pre className="whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-[#2D2A26]">
          {before}
          <mark className="bg-[#BBF7D0] text-[#14532D] px-1 py-0.5 rounded font-semibold ring-1 ring-[#16A34A]/40">
            {m[0]}
          </mark>
          {after}
        </pre>
      );
    }
  }

  return <pre className="whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-[#2D2A26]">{content}</pre>;
}

export const SourceViewer: React.FC<SourceViewerProps> = ({
  documents,
  stage,
  activeDocId,
  onSelectDoc,
  selectedRecord,
  measurement,
  tamperedOverrides,
  onSimulateTamper,
  onRestoreDoc,
}) => {
  const visibleDocs = useMemo(
    () => documents.filter((d) => d.stageAdded <= stage),
    [documents, stage]
  );

  const activeDoc =
    visibleDocs.find((d) => d.id === activeDocId) ?? visibleDocs[0];

  const liveText = activeDoc
    ? tamperedOverrides[activeDoc.id] ?? activeDoc.content
    : '';
  const isTampered = Boolean(activeDoc && tamperedOverrides[activeDoc.id] !== undefined);
  const currentSha = useMemo(() => sha256Hex(liveText), [liveText]);

  const highlightQuote =
    selectedRecord && selectedRecord.provenance.source_id === activeDoc?.id
      ? selectedRecord.provenance.quote
      : undefined;

  const selectedGrounding = selectedRecord
    ? measurement.groundings[selectedRecord.id]
    : undefined;

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-xl flex flex-col shadow-xs overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-[#ECE7DD] bg-[#FAF8F4] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-semibold text-sm text-[#1A1816] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#57534E]" />
              Original Documents (Live Proof Highlight)
            </h3>
            <p className="text-xs text-[#6B645A]">
              Exact verified clause glows green · SHA-256 tamper protection active.
            </p>
          </div>

          {activeDoc && (
            <button
              onClick={() =>
                isTampered ? onRestoreDoc(activeDoc.id) : onSimulateTamper(activeDoc.id)
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                isTampered
                  ? 'bg-[#991B1B] text-white border-[#991B1B] hover:bg-[#7F1D1D]'
                  : 'bg-white text-[#92400E] border-[#FCD34D] hover:bg-[#FFFBEB]'
              }`}
              title="Mutate this source document to watch @iqidis/blackboard-mcp SHA-256 staleness detection trigger live"
            >
              {isTampered ? (
                <>
                  <RotateCcw className="w-3.5 h-3.5" /> Restore Original File
                </>
              ) : (
                <>
                  <Wrench className="w-3.5 h-3.5" /> Test Anti-Tamper (Edit File)
                </>
              )}
            </button>
          )}
        </div>

        {/* Document Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {visibleDocs.map((doc) => {
            const isSelected = doc.id === activeDoc?.id;
            const docTampered = tamperedOverrides[doc.id] !== undefined;
            const hasActiveQuote = selectedRecord?.provenance.source_id === doc.id;
            return (
              <button
                key={doc.id}
                onClick={() => onSelectDoc(doc.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-[#1A1816] text-[#F8F6F1] border-[#1A1816]'
                    : 'bg-white text-[#4A453E] border-[#E2DACB] hover:border-[#A89E8E]'
                }`}
              >
                <span className="truncate max-w-[190px]">{doc.title}</span>
                {doc.stageAdded === 2 && (
                  <span className="px-1 py-0.2 text-[9px] font-mono-code rounded bg-[#F59E0B] text-white">
                    S2
                  </span>
                )}
                {hasActiveQuote && (
                  <span className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0" />
                )}
                {docTampered && (
                  <span className="w-2 h-2 rounded-full bg-[#EF4444] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* File Integrity Strip */}
      {activeDoc && (
        <div className="px-4 py-2 bg-[#F3EFE6] border-b border-[#E5DFD3] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-code">
          <div className="flex items-center gap-2 text-[#4A453E]">
            {isTampered ? (
              <ShieldAlert className="w-3.5 h-3.5 text-[#B91C1C]" />
            ) : (
              <ShieldCheck className="w-3.5 h-3.5 text-[#166534]" />
            )}
            <span>{activeDoc.id}</span>
          </div>
          <div className="text-[#6B645A]">
            sha256: <span className={isTampered ? 'text-[#B91C1C] font-semibold' : 'text-[#1A1816]'}>{currentSha.slice(0, 18)}…</span>
          </div>
        </div>
      )}

      {/* Active Quote Verification Banner */}
      {selectedRecord && selectedRecord.provenance.source_id === activeDoc?.id && selectedGrounding && (
        <div
          className={`px-4 py-2.5 border-b text-xs flex items-center justify-between gap-2 ${
            selectedGrounding.grounding === 'verified'
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          <span>
            <strong className="font-mono-code">{selectedRecord.id}</strong> —{' '}
            {selectedGrounding.check_reason}
          </span>
          <span className="font-mono-code font-bold uppercase shrink-0">
            {selectedGrounding.grounding}
          </span>
        </div>
      )}

      {/* Source Document Content */}
      <div className="p-4 sm:p-5 overflow-y-auto max-h-[620px] bg-white">
        {activeDoc ? (
          renderHighlightedText(liveText, highlightQuote)
        ) : (
          <p className="text-sm text-[#6B645A]">No document selected.</p>
        )}
      </div>
    </div>
  );
};
