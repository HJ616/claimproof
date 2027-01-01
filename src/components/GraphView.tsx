import React, { useMemo, useState } from 'react';
import { Blackboard, BoardMeasurement, BlackboardRecord } from '../engine/types';
import { Quote, Link2, RotateCcw } from 'lucide-react';

interface GraphViewProps {
  board: Blackboard;
  measurement: BoardMeasurement;
  selectedRecordId: string | null;
  onSelectRecord: (rec: BlackboardRecord) => void;
}

const COLUMN_ORDER: { title: string; types: string[]; x: number }[] = [
  { title: '1. Verified Facts (Documents)', types: ['observation'], x: 35 },
  { title: '2. Contradictions & Disputes', types: ['claim', 'challenge', 'resolution'], x: 365 },
  { title: '3. Verdicts & Handoffs', types: ['decision', 'handoff', 'question'], x: 695 },
];

export const GraphView: React.FC<GraphViewProps> = ({
  board,
  measurement,
  selectedRecordId,
  onSelectRecord,
}) => {
  const [traceMode, setTraceMode] = useState<boolean>(true);

  const { nodes, edges, height, connectedSet } = useMemo(() => {
    const posMap = new Map<
      string,
      { x: number; y: number; w: number; h: number; rec: BlackboardRecord }
    >();
    const nodeW = 270;
    const nodeH = 72;
    const gapY = 16;

    let maxH = 380;

    for (const col of COLUMN_ORDER) {
      const colRecs = board.records.filter((r) => col.types.includes(r.type));
      colRecs.forEach((rec, idx) => {
        const y = 52 + idx * (nodeH + gapY);
        posMap.set(rec.id, { x: col.x, y, w: nodeW, h: nodeH, rec });
        maxH = Math.max(maxH, y + nodeH + 36);
      });
    }

    const edgeList: { from: string; to: string; kind: string; isDispute: boolean }[] = [];
    for (const rec of board.records) {
      for (const basisId of rec.closure_basis) {
        if (posMap.has(basisId) && posMap.has(rec.id)) {
          edgeList.push({
            from: basisId,
            to: rec.id,
            kind: 'closure_basis',
            isDispute: rec.status === 'reopened' || rec.type === 'challenge',
          });
        }
      }
      for (const link of rec.links) {
        if (
          posMap.has(link.target_id) &&
          posMap.has(rec.id) &&
          !rec.closure_basis.includes(link.target_id)
        ) {
          edgeList.push({
            from: link.target_id,
            to: rec.id,
            kind: link.kind,
            isDispute: link.kind === 'disputes' || link.kind === 'supersedes_reopened',
          });
        }
      }
    }

    // Transitive lineage tracing (click ANY node to light up its full upstream & downstream proof chain!)
    const connected = new Set<string>();
    if (selectedRecordId && traceMode) {
      connected.add(selectedRecordId);
      // Walk upstream
      const upQ = [selectedRecordId];
      while (upQ.length > 0) {
        const curr = upQ.shift()!;
        for (const e of edgeList) {
          if (e.to === curr && !connected.has(e.from)) {
            connected.add(e.from);
            upQ.push(e.from);
          }
        }
      }
      // Walk downstream
      const downQ = [selectedRecordId];
      while (downQ.length > 0) {
        const curr = downQ.shift()!;
        for (const e of edgeList) {
          if (e.from === curr && !connected.has(e.to)) {
            connected.add(e.to);
            downQ.push(e.to);
          }
        }
      }
    }

    return {
      nodes: Array.from(posMap.values()),
      edges: edgeList,
      height: maxH,
      connectedSet: connected,
    };
  }, [board, selectedRecordId, traceMode]);

  const posLookup = useMemo(() => new Map(nodes.map((n) => [n.rec.id, n])), [nodes]);
  const activeNode = board.records.find((r) => r.id === selectedRecordId) ?? null;

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-display text-2xl text-[#1A1816]">
            Interactive Proof Map (Click Any Box to Trace Its Chain)
          </h3>
          <p className="text-xs text-[#6B645A]">
            Click a Verdict on the right to highlight every document quote that supports it — or
            click a Disputed fact to see which decisions reopen.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-code">
          <button
            onClick={() => setTraceMode((v) => !v)}
            className={`px-2.5 py-1 rounded-md border cursor-pointer ${
              traceMode
                ? 'bg-[#1A1816] text-white border-[#1A1816]'
                : 'bg-white text-[#57534E] border-[#D8D0C2]'
            }`}
          >
            {traceMode ? 'Chain Highlight: ON' : 'Chain Highlight: OFF'}
          </button>
          <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">Verified Quote</span>
          <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E]">Auto-Reopened</span>
          <span className="px-2 py-0.5 rounded bg-[#FEE2E2] text-[#991B1B]">Disputed</span>
        </div>
      </div>

      {/* Selected Node Live Inspector Strip */}
      {activeNode && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#1A1816]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono-code">
              <span className="font-bold text-[#1A1816]">{activeNode.id}</span>
              <span className="px-1.5 py-0.5 rounded bg-[#1A1816] text-white text-[10px] uppercase">
                {activeNode.type}
              </span>
              <span className="text-[#6B645A]">status: {activeNode.status}</span>
              {activeNode.closure_basis.length > 0 && (
                <span className="inline-flex items-center gap-1 text-[#57534E]">
                  <Link2 className="w-3 h-3" /> relies on [{activeNode.closure_basis.join(', ')}]
                </span>
              )}
            </div>
            <p className="text-xs text-[#1A1816] font-medium">{activeNode.content}</p>
            {activeNode.provenance.quote && (
              <div className="flex items-start gap-1.5 text-[11px] text-[#166534] italic">
                <Quote className="w-3 h-3 shrink-0 mt-0.5" />
                <span>
                  &ldquo;{activeNode.provenance.quote}&rdquo; ({activeNode.provenance.source_id})
                </span>
              </div>
            )}
          </div>
          {traceMode && connectedSet.size > 1 && (
            <div className="shrink-0 flex items-center gap-1.5 text-[11px] font-mono-code bg-white px-2.5 py-1.5 rounded-lg border border-[#E2DACB]">
              <span>
                Tracing <strong>{connectedSet.size}</strong> linked nodes
              </span>
              <RotateCcw
                className="w-3 h-3 cursor-pointer text-[#6B645A] hover:text-[#1A1816]"
                onClick={() => setTraceMode(false)}
              />
            </div>
          )}
        </div>
      )}

      <div className="overflow-x-auto border border-[#ECE7DD] rounded-lg bg-[#FAF8F4]">
        <svg width="1000" height={height} className="block mx-auto">
          <defs>
            <marker
              id="arrow-neutral"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#9A9182" />
            </marker>
            <marker
              id="arrow-strong"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#1A1816" />
            </marker>
            <marker
              id="arrow-alert"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#D97706" />
            </marker>
          </defs>

          {COLUMN_ORDER.map((col) => (
            <text
              key={col.title}
              x={col.x}
              y={28}
              fill="#6B645A"
              fontSize="11"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              {col.title.toUpperCase()}
            </text>
          ))}

          {edges.map((edge, i) => {
            const a = posLookup.get(edge.from);
            const b = posLookup.get(edge.to);
            if (!a || !b) return null;
            const x1 = a.x + a.w;
            const y1 = a.y + a.h / 2;
            const x2 = b.x;
            const y2 = b.y + b.h / 2;
            const midX = (x1 + x2) / 2;
            const inChain =
              traceMode &&
              selectedRecordId &&
              connectedSet.has(edge.from) &&
              connectedSet.has(edge.to);
            const dimmed = traceMode && selectedRecordId && !inChain;

            const pathD =
              a.x === b.x
                ? `M ${a.x + a.w} ${y1} C ${a.x + a.w + 38} ${y1}, ${b.x + b.w + 38} ${y2}, ${b.x + b.w} ${y2}`
                : `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;

            return (
              <path
                key={`${edge.from}-${edge.to}-${i}`}
                d={pathD}
                fill="none"
                stroke={
                  edge.isDispute ? '#D97706' : inChain ? '#1A1816' : '#C5BDB0'
                }
                strokeWidth={inChain || edge.isDispute ? 2.2 : 1.2}
                strokeDasharray={edge.kind === 'closure_basis' ? undefined : '4 3'}
                markerEnd={
                  edge.isDispute
                    ? 'url(#arrow-alert)'
                    : inChain
                    ? 'url(#arrow-strong)'
                    : 'url(#arrow-neutral)'
                }
                opacity={dimmed ? 0.18 : 0.92}
              />
            );
          })}

          {nodes.map(({ x, y, w, h, rec }) => {
            const g = measurement.groundings[rec.id]?.grounding ?? 'unknown';
            const isSupported = measurement.summary.supported_by_verified.includes(rec.id);
            const isSelected = selectedRecordId === rec.id;
            const dimmed = traceMode && selectedRecordId && !connectedSet.has(rec.id);

            let fill = '#FFFFFF';
            let stroke = '#D8D0C2';
            if (rec.status === 'reopened') {
              fill = '#FFFBEB';
              stroke = '#D97706';
            } else if (rec.status === 'disputed' || g === 'failed') {
              fill = '#FEF2F2';
              stroke = '#DC2626';
            } else if (g === 'verified') {
              fill = '#F0FDF4';
              stroke = '#16A34A';
            } else if (isSupported) {
              fill = '#F0F9FF';
              stroke = '#0284C7';
            }
            if (isSelected) stroke = '#1A1816';

            const snippet =
              rec.content.length > 68 ? `${rec.content.slice(0, 68)}…` : rec.content;

            return (
              <g
                key={rec.id}
                transform={`translate(${x}, ${y})`}
                onClick={() => onSelectRecord(rec)}
                className="cursor-pointer transition-opacity"
                opacity={dimmed ? 0.28 : 1}
              >
                <rect
                  width={w}
                  height={h}
                  rx="8"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.6 : 1.3}
                />
                <text
                  x="10"
                  y="18"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#1A1816"
                >
                  {rec.id} · {rec.type.toUpperCase()}
                </text>
                <text
                  x={w - 10}
                  y="18"
                  textAnchor="end"
                  fontSize="9.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  fill={
                    rec.status === 'reopened'
                      ? '#B45309'
                      : rec.status === 'disputed' || g === 'failed'
                      ? '#B91C1C'
                      : '#166534'
                  }
                >
                  {rec.status === 'active'
                    ? isSupported
                      ? 'SUPPORTED'
                      : g.toUpperCase()
                    : rec.status.toUpperCase()}
                </text>
                <foreignObject x="10" y="24" width={w - 20} height={h - 28}>
                  <div className="text-[11px] leading-snug text-[#3D3832] overflow-hidden">
                    {snippet}
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
