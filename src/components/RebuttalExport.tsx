import React, { useMemo, useState } from 'react';
import { Copy, Check, Download, Printer, FileCode, ShieldCheck } from 'lucide-react';
import { BlackboardEngine } from '../engine/blackboard';
import { generateOmbudsmanRebuttal } from '../engine/rebuttal';
import { InsuranceCasePack, SwarmRunState } from '../engine/types';

interface RebuttalExportProps {
  casePack: InsuranceCasePack;
  runState: SwarmRunState;
  corpusMap: Record<string, string>;
}

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const RebuttalExport: React.FC<RebuttalExportProps> = ({
  casePack,
  runState,
  corpusMap,
}) => {
  const [copied, setCopied] = useState(false);

  const rebuttalText = useMemo(
    () => generateOmbudsmanRebuttal(casePack, runState),
    [casePack, runState]
  );

  const exports = useMemo(
    () => BlackboardEngine.bb_export(runState.board, runState.events, corpusMap, `${casePack.id}.html`),
    [runState.board, runState.events, corpusMap, casePack.id]
  );

  const handleCopy = async () => {
    await navigator.clipboard.writeText(rebuttalText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Left 2 columns: Formal Rebuttal Letter */}
      <div className="lg:col-span-2 bg-white border border-[#E5DFD3] rounded-xl shadow-xs overflow-hidden flex flex-col">
        <div className="p-4 border-b border-[#ECE7DD] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h3 className="font-serif-display text-2xl text-[#1A1816]">
              Quote-Verified Grievance &amp; Ombudsman Appeal Dossier
            </h3>
            <p className="text-xs text-[#6B645A]">
              Every citation below is deterministically locked to its corpus quote and SHA-256 file hash.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-medium text-[#1A1816] hover:bg-[#EFEAE0] cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#166534]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Letter'}
            </button>
            <button
              onClick={() => triggerDownload(`${casePack.id}-rebuttal.md`, rebuttalText, 'text/markdown')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-medium text-[#1A1816] hover:bg-[#EFEAE0] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download .md
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1816] text-[#F8F6F1] text-xs font-medium hover:bg-[#322E2A] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto max-h-[680px]">
          <pre className="whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-[#1A1816]">
            {rebuttalText}
          </pre>
        </div>
      </div>

      {/* Right column: Exact @iqidis/blackboard-mcp v3 Artifact Exports */}
      <div className="space-y-4 no-print">
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-mono-code text-[#166534] bg-[#DCFCE7] px-2 py-0.5 rounded">
              <ShieldCheck className="w-3.5 h-3.5" /> Wire-Compatible with @iqidis/blackboard-mcp v1.3.1
            </div>
            <h3 className="font-semibold text-base text-[#1A1816] mt-2">
              Export Authentic Blackboard Artifacts (`bb_export`)
            </h3>
            <p className="text-xs text-[#6B645A] mt-1 leading-relaxed">
              Drop the exported <code className="font-mono-code">events.jsonl</code> and{' '}
              <code className="font-mono-code">state.json</code> into{' '}
              <code className="font-mono-code">.blackboard/{casePack.id}/</code> and continue this
              exact case inside Claude Code or Codex using Irys&apos;s official MCP server.
            </p>
          </div>

          <div className="space-y-2">
            {[
              {
                label: 'events.jsonl (Append-Only Event Log)',
                file: 'events.jsonl',
                content: exports.events_jsonl,
                mime: 'application/x-ndjson',
              },
              {
                label: 'state.json (v3 Blackboard Snapshot)',
                file: 'state.json',
                content: exports.state_json,
                mime: 'application/json',
              },
              {
                label: 'board.html (Standalone Escaped HTML)',
                file: exports.filename,
                content: exports.html,
                mime: 'text/html',
              },
              {
                label: 'receipt.md (Audit Receipt Markdown)',
                file: 'receipt.md',
                content: exports.receipt_md,
                mime: 'text/markdown',
              },
              {
                label: 'receipt.json (Machine-Readable Digest)',
                file: 'receipt.json',
                content: exports.receipt_json,
                mime: 'application/json',
              },
            ].map((item) => (
              <button
                key={item.file}
                onClick={() => triggerDownload(item.file, item.content, item.mime)}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-[#E2DACB] bg-[#FAF8F4] hover:bg-[#EFEAE0] text-left transition-colors cursor-pointer"
              >
                <span className="text-xs font-medium text-[#1A1816] flex items-center gap-2">
                  <FileCode className="w-4 h-4 text-[#57534E]" />
                  {item.label}
                </span>
                <Download className="w-3.5 h-3.5 text-[#57534E]" />
              </button>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-[#1A1816] text-[#E7E2D8] font-mono-code text-[11px] space-y-1.5">
            <div className="text-[#A8A095]"># Open this exact case in Claude Code / Codex:</div>
            <div>claude mcp add blackboard -- npx @iqidis/blackboard-mcp</div>
            <div className="text-[#86EFAC]"># Or run ClaimProof CLI to write .blackboard/ directly:</div>
            <div>npm run cli -- --case {casePack.id} --stage 2</div>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#ECE7DD] text-[11px] font-mono-code text-[#57534E] space-y-1">
            <div>
              <strong>packet_digest:</strong> {runState.packet.packet_digest.slice(0, 28)}…
            </div>
            <div>
              <strong>revision:</strong> {runState.board.revision} ·{' '}
              <strong>records:</strong> {runState.board.records.length}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
