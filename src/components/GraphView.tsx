import React, { useMemo } from 'react';
import { Blackboard, BoardMeasurement, BlackboardRecord } from '../engine/types';

interface GraphViewProps {
  board: Blackboard;
  measurement: BoardMeasurement;
  selectedRecordId: string | null;
  onSelectRecord: (rec: BlackboardRecord) => void;
}

const COLUMN_ORDER: { title: string; types: string[]; x: number }[] = [
  { title: '1. Verified Observations', types: ['observation'], x: 40 },
  { title: '2. Contradictions & Challenges', types: ['claim', 'challenge', 'resolution'], x: 370 },
  { title: '3. Decisions & Handoffs', types: ['decision', 'handoff', 'question'], x: 700 },
];

export const GraphView: React.FC<GraphViewProps> = ({
  board,
  measurement,
  selectedRecordId,
  onSelectRecord,
}) => {
  const { nodes, edges, height } = useMemo(() => {
    const posMap = new Map<
      string,
      { x: number; y: number; w: number; h: number; rec: BlackboardRecord }
    >();
    const nodeW = 265;
    const nodeH = 74;
    const gapY = 18;

    let maxH = 380;

    for (const col of COLUMN_ORDER) {
      const colRecs = board.records.filter((r) => col.types.includes(r.type));
      colRecs.forEach((rec, idx) => {
        const y = 56 + idx * (nodeH + gapY);
        posMap.set(rec.id, { x: col.x, y, w: nodeW, h: nodeH, rec });
        maxH = Math.max(maxH, y + nodeH + 40);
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

    return { nodes: Array.from(posMap.values()), edges: edgeList, height: maxH };
  }, [board]);

  const posLookup = useMemo(() => new Map(nodes.map((n) => [n.rec.id, n])), [nodes]);

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-display text-2xl text-[#1A1816]">
            Blackboard Provenance & Closure Basis DAG
          </h3>
          <p className="text-xs text-[#6B645A]">
            Every arrow represents a tracked <code className="font-mono-code">closure_basis</code> or
            lifecycle dependency. Disputing any upstream premise atomically reopens downstream
            decisions via DecisionGuard.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-code">
          <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">Verified Quote</span>
          <span className="px-2 py-0.5 rounded bg-[#E0F2FE] text-[#075985]">Derived / Supported</span>
          <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E]">Reopened Decision</span>
          <span className="px-2 py-0.5 rounded bg-[#FEE2E2] text-[#991B1B]">Disputed / Failed</span>
        </div>
      </div>

      <div className="overflow-x-auto border border-[#ECE7DD] rounded-lg bg-[#FAF8F4]">
        <svg width="1010" height={height} className="block mx-auto">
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

          {/* Column headers */}
          {COLUMN_ORDER.map((col) => (
            <text
              key={col.title}
              x={col.x}
              y={30}
              fill="#6B645A"
              fontSize="11"
              fontWeight="600"
              fontFamily="JetBrains Mono, monospace"
            >
              {col.title.toUpperCase()}
            </text>
          ))}

          {/* Edges */}
          {edges.map((edge, i) => {
            const a = posLookup.get(edge.from);
            const b = posLookup.get(edge.to);
            if (!a || !b) return null;
            const x1 = a.x + a.w;
            const y1 = a.y + a.h / 2;
            const x2 = b.x;
            const y2 = b.y + b.h / 2;
            const midX = (x1 + x2) / 2;
            const isHighlighted =
              selectedRecordId === edge.from || selectedRecordId === edge.to;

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
                  edge.isDispute
                    ? '#D97706'
                    : isHighlighted
                    ? '#1A1816'
                    : '#C5BDB0'
                }
                strokeWidth={isHighlighted || edge.isDispute ? 2 : 1.3}
                strokeDasharray={edge.kind === 'closure_basis' ? undefined : '4 3'}
                markerEnd={edge.isDispute ? 'url(#arrow-alert)' : 'url(#arrow-neutral)'}
                opacity={selectedRecordId && !isHighlighted ? 0.35 : 0.9}
              />
            );
          })}

          {/* Nodes */}
          {nodes.map(({ x, y, w, h, rec }) => {
            const g = measurement.groundings[rec.id]?.grounding ?? 'unknown';
            const isSupported = measurement.summary.supported_by_verified.includes(rec.id);
            const isSelected = selectedRecordId === rec.id;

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

            if (isSelected) {
              stroke = '#1A1816';
            }

            const snippet =
              rec.content.length > 74 ? `${rec.content.slice(0, 74)}…` : rec.content;

            return (
              <g
                key={rec.id}
                transform={`translate(${x}, ${y})`}
                onClick={() => onSelectRecord(rec)}
                className="cursor-pointer"
              >
                <rect
                  width={w}
                  height={h}
                  rx="8"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.4 : 1.3}
                />
                <text
                  x="10"
                  y="19"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                  fill="#1A1816"
                >
                  {rec.id} · {rec.type.toUpperCase()}
                </text>
                <text
                  x={w - 10}
                  y="19"
                  textAnchor="end"
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                  fill={
                    rec.status === 'reopened'
                      ? '#B45309'
                      : rec.status === 'disputed' || g === 'failed'
                      ? '#B91C1C'
                      : '#166534'
                  }
                >
                  {rec.status === 'active' ? (isSupported ? 'SUPPORTED' : g.toUpperCase()) : rec.status.toUpperCase()}
                </text>
                <foreignObject x="10" y="25" width={w - 20} height={h - 30}>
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
