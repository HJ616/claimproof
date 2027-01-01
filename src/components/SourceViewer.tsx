import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, ShieldCheck, ShieldAlert, Wrench, RotateCcw, BookOpen, Code2 } from 'lucide-react';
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

function findQuoteRange(content: string, quote?: string): { start: number; end: number } | null {
  if (!quote || !quote.trim()) return null;

  const exactIdx = content.indexOf(quote);
  if (exactIdx !== -1) {
    return { start: exactIdx, end: exactIdx + quote.length };
  }

  const escapedTokens = quote
    .trim()
    .split(/\s+/)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escapedTokens.length > 0) {
    const re = new RegExp(escapedTokens.join('\\s+'), 'm');
    const m = content.match(re);
    if (m && m.index !== undefined) {
      return { start: m.index, end: m.index + m[0].length };
    }
  }
  return null;
}

function renderPaperSegments(
  content: string,
  range: { start: number; end: number } | null,
  markRef: React.RefObject<HTMLElement | null>,
  pulseKey: string
): React.ReactNode {
  const lines = content.split('\n');
  let offset = 0;

  return (
    <div className="bg-[#FFFEFB] border border-[#E5DFD3] rounded-lg shadow-inner px-5 sm:px-7 py-6 space-y-2.5 text-[13.5px] leading-relaxed text-[#26231F]">
      {lines.map((line, idx) => {
        const lineStart = offset;
        const lineEnd = offset + line.length;
        offset = lineEnd + 1;

        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-2" />;
        }

        const overlapStart = range ? Math.max(range.start, lineStart) : -1;
        const overlapEnd = range ? Math.min(range.end, lineEnd) : -1;
        const hasOverlap = Boolean(range && overlapStart < overlapEnd);
        const isFirstOverlapLine = Boolean(
          range && lineStart <= range.start && range.start <= lineEnd
        );

        const renderInline = () => {
          if (!hasOverlap) return line;
          const relStart = overlapStart - lineStart;
          const relEnd = overlapEnd - lineStart;
          return (
            <>
              {line.slice(0, relStart)}
              <mark
                key={isFirstOverlapLine ? pulseKey : undefined}
                ref={isFirstOverlapLine ? markRef : undefined}
                className="bg-[#BBF7D0] text-[#14532D] px-1 py-0.5 rounded font-medium ring-1 ring-[#16A34A]/50 animate-quote-pulse"
              >
                {line.slice(relStart, relEnd)}
              </mark>
              {line.slice(relEnd)}
            </>
          );
        };

        // Divider section headers: --- SECTION A: ... ---
        if (/^-{2,}.*-{2,}$/.test(trimmed)) {
          return (
            <div
              key={idx}
              className="pt-4 pb-1 border-b border-[#E5DFD3] text-[11px] font-mono-code font-bold uppercase tracking-wider text-[#6B645A]"
            >
              {trimmed.replace(/^-+\s*|\s*-+$/g, '')}
            </div>
          );
        }

        // Document title / major ALL-CAPS headers
        if (
          idx < 3 &&
          trimmed.length >= 6 &&
          trimmed === trimmed.toUpperCase() &&
          /[A-Z]/.test(trimmed)
        ) {
          return (
            <h4
              key={idx}
              className={`${
                idx === 0
                  ? 'font-serif-display text-2xl text-[#1A1816] tracking-tight leading-snug'
                  : 'text-xs font-mono-code font-bold uppercase tracking-wider text-[#57534E]'
              }`}
            >
              {renderInline()}
            </h4>
          );
        }

        // Sub-heading ending with colon in uppercase
        if (
          trimmed.endsWith(':') &&
          trimmed.length <= 75 &&
          trimmed === trimmed.toUpperCase() &&
          /[A-Z]/.test(trimmed)
        ) {
          return (
            <h5
              key={idx}
              className="pt-3 text-[11.5px] font-mono-code font-bold uppercase tracking-wide text-[#1A1816]"
            >
              {renderInline()}
            </h5>
          );
        }

        // Bullet items
        if (/^[-•]\s+/.test(trimmed)) {
          return (
            <div key={idx} className="pl-4 relative text-[#2D2A26]">
              <span className="absolute left-1 top-2 w-1.5 h-1.5 rounded-full bg-[#A99F8D]" />
              {renderInline()}
            </div>
          );
        }

        // Numbered clauses
        if (/^\d+\.\s+/.test(trimmed)) {
          return (
            <p key={idx} className="pl-3 border-l-2 border-[#E5DFD3] text-[#26231F]">
              {renderInline()}
            </p>
          );
        }

        // Metadata key: value rows at top of policy/letter
        if (/^[A-Za-z][A-Za-z0-9 ()/-]{1,34}:\s+/.test(trimmed) && trimmed.length < 140) {
          const colonIdx = line.indexOf(':');
          if (!hasOverlap && colonIdx > 0) {
            return (
              <div key={idx} className="flex flex-wrap gap-x-2 text-[13px]">
                <span className="font-semibold text-[#57534E]">{line.slice(0, colonIdx + 1)}</span>
                <span className="text-[#1A1816]">{line.slice(colonIdx + 1).trim()}</span>
              </div>
            );
          }
        }

        return (
          <p key={idx} className="text-[#26231F]">
            {renderInline()}
          </p>
        );
      })}
    </div>
  );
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
  const [viewMode, setViewMode] = useState<'paper' | 'raw'>('paper');
  const markRef = useRef<HTMLElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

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

  const quoteRange = useMemo(
    () => findQuoteRange(liveText, highlightQuote),
    [liveText, highlightQuote]
  );

  const pulseKey = `${activeDoc?.id ?? 'none'}:${selectedRecord?.id ?? 'none'}:${viewMode}`;

  useEffect(() => {
    if (!quoteRange || !markRef.current) return;
    const timer = window.setTimeout(() => {
      const container = scrollContainerRef.current;
      const mark = markRef.current;
      if (!container || !mark) return;
      const cRect = container.getBoundingClientRect();
      const mRect = mark.getBoundingClientRect();
      const targetTop =
        container.scrollTop + (mRect.top - cRect.top) - container.clientHeight / 2 + mRect.height / 2;
      container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [pulseKey, quoteRange]);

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
              Auto-scrolls directly to the exact verified clause · SHA-256 tamper protection active.
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex rounded-md border border-[#D8D0C2] bg-white overflow-hidden text-[11px] font-medium">
              <button
                onClick={() => setViewMode('paper')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 cursor-pointer transition-colors ${
                  viewMode === 'paper'
                    ? 'bg-[#1A1816] text-[#F8F6F1]'
                    : 'text-[#57534E] hover:text-[#1A1816]'
                }`}
              >
                <BookOpen className="w-3 h-3" /> Paper
              </button>
              <button
                onClick={() => setViewMode('raw')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 cursor-pointer transition-colors ${
                  viewMode === 'raw'
                    ? 'bg-[#1A1816] text-[#F8F6F1]'
                    : 'text-[#57534E] hover:text-[#1A1816]'
                }`}
              >
                <Code2 className="w-3 h-3" /> Raw
              </button>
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
                title="Mutate this source document to watch SHA-256 staleness detection trigger live"
              >
                {isTampered ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" /> Restore
                  </>
                ) : (
                  <>
                    <Wrench className="w-3.5 h-3.5" /> Test Tamper
                  </>
                )}
              </button>
            )}
          </div>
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
                <span className="truncate max-w-[180px]">{doc.title}</span>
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
            sha256:{' '}
            <span className={isTampered ? 'text-[#B91C1C] font-semibold' : 'text-[#1A1816]'}>
              {currentSha.slice(0, 18)}…
            </span>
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
      <div
        ref={scrollContainerRef}
        className="p-4 sm:p-5 overflow-y-auto max-h-[620px] bg-[#F5F2EB]"
      >
        {!activeDoc ? (
          <p className="text-sm text-[#6B645A]">No document selected.</p>
        ) : viewMode === 'paper' ? (
          renderPaperSegments(liveText, quoteRange, markRef, pulseKey)
        ) : (
          <div className="bg-white border border-[#E5DFD3] rounded-lg p-4">
            {quoteRange ? (
              <pre className="whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-[#2D2A26]">
                {liveText.slice(0, quoteRange.start)}
                <mark
                  key={pulseKey}
                  ref={markRef}
                  className="bg-[#BBF7D0] text-[#14532D] px-1 py-0.5 rounded font-semibold ring-1 ring-[#16A34A]/50 animate-quote-pulse"
                >
                  {liveText.slice(quoteRange.start, quoteRange.end)}
                </mark>
                {liveText.slice(quoteRange.end)}
              </pre>
            ) : (
              <pre className="whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-[#2D2A26]">
                {liveText}
              </pre>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
