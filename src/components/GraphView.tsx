import React, { useEffect, useMemo, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  Handle,
  Position,
  useNodesState,
  type Node,
  type Edge,
  type NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Quote, Link2, RotateCcw } from 'lucide-react';
import { Blackboard, BoardMeasurement, BlackboardRecord } from '../engine/types';

interface GraphViewProps {
  board: Blackboard;
  measurement: BoardMeasurement;
  selectedRecordId: string | null;
  onSelectRecord: (rec: BlackboardRecord) => void;
}

interface ProofNodeData extends Record<string, unknown> {
  rec: BlackboardRecord;
  badgeText: string;
  badgeColor: string;
  bgColor: string;
  borderColor: string;
  isSelected: boolean;
  dimmed: boolean;
  columnLabel: string;
}

type ProofFlowNode = Node<ProofNodeData, 'proof'>;

const ProofNode: React.FC<NodeProps<ProofFlowNode>> = ({ data }) => {
  const { rec, badgeText, badgeColor, bgColor, borderColor, isSelected, dimmed } = data;
  const snippet = rec.content.length > 82 ? `${rec.content.slice(0, 82)}…` : rec.content;

  return (
    <div
      style={{
        backgroundColor: bgColor,
        borderColor: isSelected ? '#1A1816' : borderColor,
        borderWidth: isSelected ? 2.5 : 1.5,
        opacity: dimmed ? 0.28 : 1,
        width: 280,
      }}
      className="rounded-xl border shadow-sm px-3 py-2.5 transition-opacity cursor-pointer"
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!w-2 !h-2 !bg-[#6B645A] !border-white"
      />
      <div className="flex items-center justify-between gap-2 mb-1">
        <span className="font-mono-code text-[10.5px] font-bold text-[#1A1816] truncate">
          {rec.id} · {rec.type.toUpperCase()}
        </span>
        <span
          style={{ color: badgeColor }}
          className="font-mono-code text-[9.5px] font-bold uppercase shrink-0"
        >
          {badgeText}
        </span>
      </div>
      <div className="text-[11.5px] leading-snug text-[#34302B] line-clamp-2">{snippet}</div>
      {rec.reopened_by_event_id && (
        <div className="mt-1 text-[9.5px] font-mono-code font-semibold text-[#B45309]">
          Reopened by DecisionGuard
        </div>
      )}
      <Handle
        type="source"
        position={Position.Right}
        className="!w-2 !h-2 !bg-[#6B645A] !border-white"
      />
    </div>
  );
};

const NODE_TYPES = { proof: ProofNode };

const COLUMN_ORDER: { title: string; types: string[]; x: number }[] = [
  { title: '1. Verified Facts', types: ['observation'], x: 40 },
  { title: '2. Contradictions & Disputes', types: ['claim', 'challenge', 'resolution'], x: 400 },
  { title: '3. Verdicts & Handoffs', types: ['decision', 'handoff', 'question'], x: 760 },
];

export const GraphView: React.FC<GraphViewProps> = ({
  board,
  measurement,
  selectedRecordId,
  onSelectRecord,
}) => {
  const [traceMode, setTraceMode] = useState<boolean>(true);

  const { computedNodes, computedEdges, connectedSet } = useMemo(() => {
    const rawEdges: { from: string; to: string; kind: string; isDispute: boolean }[] = [];
    const nodeIds = new Set(board.records.map((r) => r.id));

    for (const rec of board.records) {
      for (const basisId of rec.closure_basis) {
        if (nodeIds.has(basisId)) {
          rawEdges.push({
            from: basisId,
            to: rec.id,
            kind: 'closure_basis',
            isDispute: rec.status === 'reopened' || rec.type === 'challenge',
          });
        }
      }
      for (const link of rec.links) {
        if (nodeIds.has(link.target_id) && !rec.closure_basis.includes(link.target_id)) {
          rawEdges.push({
            from: link.target_id,
            to: rec.id,
            kind: link.kind,
            isDispute: link.kind === 'disputes' || link.kind === 'supersedes_reopened',
          });
        }
      }
    }

    const connected = new Set<string>();
    if (selectedRecordId && traceMode) {
      connected.add(selectedRecordId);
      const upQ = [selectedRecordId];
      while (upQ.length > 0) {
        const curr = upQ.shift()!;
        for (const e of rawEdges) {
          if (e.to === curr && !connected.has(e.from)) {
            connected.add(e.from);
            upQ.push(e.from);
          }
        }
      }
      const downQ = [selectedRecordId];
      while (downQ.length > 0) {
        const curr = downQ.shift()!;
        for (const e of rawEdges) {
          if (e.from === curr && !connected.has(e.to)) {
            connected.add(e.to);
            downQ.push(e.to);
          }
        }
      }
    }

    const builtNodes: ProofFlowNode[] = [];
    for (const col of COLUMN_ORDER) {
      const colRecs = board.records.filter((r) => col.types.includes(r.type));
      colRecs.forEach((rec, idx) => {
        const g = measurement.groundings[rec.id]?.grounding ?? 'unknown';
        const isSupported = measurement.summary.supported_by_verified.includes(rec.id);
        const isSelected = selectedRecordId === rec.id;
        const dimmed = Boolean(traceMode && selectedRecordId && !connected.has(rec.id));

        let bgColor = '#FFFFFF';
        let borderColor = '#D8D0C2';
        let badgeColor = '#57534E';
        if (rec.status === 'reopened') {
          bgColor = '#FFFBEB';
          borderColor = '#D97706';
          badgeColor = '#B45309';
        } else if (rec.status === 'disputed' || g === 'failed') {
          bgColor = '#FEF2F2';
          borderColor = '#DC2626';
          badgeColor = '#B91C1C';
        } else if (g === 'verified') {
          bgColor = '#F0FDF4';
          borderColor = '#16A34A';
          badgeColor = '#166534';
        } else if (isSupported) {
          bgColor = '#F0F9FF';
          borderColor = '#0284C7';
          badgeColor = '#0369A1';
        }

        const badgeText =
          rec.status === 'active'
            ? isSupported
              ? 'SUPPORTED'
              : g.toUpperCase()
            : rec.status.toUpperCase();

        builtNodes.push({
          id: rec.id,
          type: 'proof',
          position: { x: col.x, y: 24 + idx * 118 },
          data: {
            rec,
            badgeText,
            badgeColor,
            bgColor,
            borderColor,
            isSelected,
            dimmed,
            columnLabel: col.title,
          },
        });
      });
    }

    const builtEdges: Edge[] = rawEdges.map((edge, i) => {
      const inChain = Boolean(
        traceMode && selectedRecordId && connected.has(edge.from) && connected.has(edge.to)
      );
      const dimmed = Boolean(traceMode && selectedRecordId && !inChain);
      const stroke = edge.isDispute ? '#D97706' : inChain ? '#1A1816' : '#B8B0A2';
      return {
        id: `${edge.from}-${edge.to}-${edge.kind}-${i}`,
        source: edge.from,
        target: edge.to,
        animated: edge.isDispute || inChain,
        style: {
          stroke,
          strokeWidth: edge.isDispute || inChain ? 2.2 : 1.3,
          strokeDasharray: edge.kind === 'closure_basis' ? undefined : '5 4',
          opacity: dimmed ? 0.16 : 0.92,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: stroke,
          width: 16,
          height: 16,
        },
      };
    });

    return { computedNodes: builtNodes, computedEdges: builtEdges, connectedSet: connected };
  }, [board, measurement, selectedRecordId, traceMode]);

  const [nodes, setNodes, onNodesChange] = useNodesState<ProofFlowNode>(computedNodes);

  // Sync visual styling & graph structure while preserving user drag positions for matching board IDs
  useEffect(() => {
    setNodes((prev) => {
      const prevPos = new Map(prev.map((n) => [n.id, n.position]));
      const sameSize = prev.length === computedNodes.length && computedNodes.every((n) => prevPos.has(n.id));
      return computedNodes.map((n) => ({
        ...n,
        position: sameSize ? (prevPos.get(n.id) ?? n.position) : n.position,
      }));
    });
  }, [computedNodes, setNodes]);

  const activeNode = board.records.find((r) => r.id === selectedRecordId) ?? null;

  return (
    <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif-display text-2xl text-[#1A1816]">
            Interactive Proof Map (Pan, Zoom, Drag &amp; Trace Chains)
          </h3>
          <p className="text-xs text-[#6B645A]">
            Drag boxes to organize, scroll to zoom, or click any box to animate its full upstream
            and downstream proof chain.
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

      {/* Column legend pills */}
      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-code text-[#57534E]">
        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E5DFD3]">
          Col 1: Verified Document Facts
        </span>
        <span>→</span>
        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E5DFD3]">
          Col 2: Contradictions &amp; Disputes
        </span>
        <span>→</span>
        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F4] border border-[#E5DFD3]">
          Col 3: Verdicts &amp; Handoffs
        </span>
      </div>

      {/* Selected Node Live Inspector Strip */}
      {activeNode && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#1A1816]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-code">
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

      {/* Explicit-height React Flow canvas */}
      <div className="h-[560px] w-full border border-[#ECE7DD] rounded-xl overflow-hidden bg-[#FAF8F4]">
        <ReactFlow
          nodes={nodes}
          edges={computedEdges}
          nodeTypes={NODE_TYPES}
          onNodesChange={onNodesChange}
          onNodeClick={(_evt, node) => {
            if (node.data?.rec) onSelectRecord(node.data.rec);
          }}
          fitView
          fitViewOptions={{ padding: 0.14 }}
          minZoom={0.35}
          maxZoom={1.8}
        >
          <Background gap={22} size={1} color="#DDD5C7" />
          <Controls showInteractive={false} />
          <MiniMap
            nodeColor={(n) => {
              const d = n.data as ProofNodeData | undefined;
              return d?.borderColor ?? '#D8D0C2';
            }}
            maskColor="rgba(248, 246, 241, 0.72)"
            className="!border !border-[#E5DFD3] !rounded-lg"
          />
        </ReactFlow>
      </div>
    </div>
  );
};
