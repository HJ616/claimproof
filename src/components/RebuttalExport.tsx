import React, { useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  Copy,
  Check,
  Download,
  FileCode,
  ShieldCheck,
  FileText,
  Code2,
  CalendarClock,
  Scale,
} from 'lucide-react';
import { BlackboardEngine } from '../engine/blackboard';
import { generateOmbudsmanRebuttal } from '../engine/rebuttal';
import { downloadRebuttalPdf } from '../engine/pdfExport';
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
  toast.success(`Downloaded ${filename}`);
}

function addDays(dateStr: string, days: number): Date {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + days);
  return d;
}

function formatDateDisplay(d: Date): string {
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export const RebuttalExport: React.FC<RebuttalExportProps> = ({
  casePack,
  runState,
  corpusMap,
}) => {
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'formatted' | 'raw'>('formatted');

  // IRDAI SLA & Rs. 5,000/day Ombudsman penalty calculator
  const [groFiledDate, setGroFiledDate] = useState('2026-12-18');
  const [awardDate, setAwardDate] = useState('2026-11-25');

  const rebuttalText = useMemo(
    () => generateOmbudsmanRebuttal(casePack, runState),
    [casePack, runState]
  );

  const exports = useMemo(
    () =>
      BlackboardEngine.bb_export(runState.board, runState.events, corpusMap, `${casePack.id}.html`),
    [runState.board, runState.events, corpusMap, casePack.id]
  );

  const activeDecisions = runState.board.records.filter(
    (r) => r.type === 'decision' && r.status === 'active'
  );
  const reopenedDecisions = runState.board.records.filter(
    (r) => r.type === 'decision' && r.status === 'reopened'
  );
  const claimsAndResolutions = runState.board.records.filter(
    (r) => (r.type === 'claim' || r.type === 'resolution') && r.status === 'active'
  );
  const verifiedObs = runState.board.records.filter(
    (r) =>
      r.type === 'observation' && runState.measurement.groundings[r.id]?.grounding === 'verified'
  );

  const slaCalc = useMemo(() => {
    const today = new Date('2027-01-01T00:00:00');
    const groDeadline = addDays(groFiledDate, 14);
    const groDiffDays = Math.round((groDeadline.getTime() - today.getTime()) / 86_400_000);
    const awardComplianceDeadline = addDays(awardDate, 30);
    const overdueDays = Math.max(
      0,
      Math.floor((today.getTime() - awardComplianceDeadline.getTime()) / 86_400_000)
    );
    return {
      groDeadline,
      groDiffDays,
      awardComplianceDeadline,
      overdueDays,
      accruedPenaltyINR: overdueDays * 5000,
    };
  }, [groFiledDate, awardDate]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(rebuttalText);
    setCopied(true);
    toast.success('Copied formal Ombudsman rebuttal to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePdfDownload = () => {
    downloadRebuttalPdf({
      filename: `${casePack.id}-ombudsman-appeal.pdf`,
      title: `Insurance Ombudsman Appeal — ${casePack.claimId}`,
      subtitle: `${casePack.policyholder} | Policy ${casePack.policyNumber} | Disputed: Rs. ${casePack.disallowedAmountINR.toLocaleString('en-IN')} | Digest: ${runState.packet.packet_digest.slice(0, 16)}...`,
      bodyText: rebuttalText,
    });
    toast.success('Downloaded formatted Ombudsman Appeal PDF');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Left 2 columns: Formatted Legal Dossier */}
      <div className="lg:col-span-2 bg-white border border-[#E5DFD3] rounded-xl shadow-xs overflow-hidden flex flex-col">
        <div className="p-4 border-b border-[#ECE7DD] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-3 no-print">
          <div>
            <h3 className="font-serif-display text-2xl text-[#1A1816]">
              Quote-Verified Grievance &amp; Ombudsman Appeal Dossier
            </h3>
            <p className="text-xs text-[#6B645A]">
              Formatted legal filing backed by SHA-256 verified verbatim quotes.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-md border border-[#D8D0C2] bg-white overflow-hidden text-[11px] font-medium">
              <button
                onClick={() => setViewMode('formatted')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 cursor-pointer ${
                  viewMode === 'formatted'
                    ? 'bg-[#1A1816] text-white'
                    : 'text-[#57534E] hover:text-[#1A1816]'
                }`}
              >
                <FileText className="w-3 h-3" /> Formatted
              </button>
              <button
                onClick={() => setViewMode('raw')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 cursor-pointer ${
                  viewMode === 'raw'
                    ? 'bg-[#1A1816] text-white'
                    : 'text-[#57534E] hover:text-[#1A1816]'
                }`}
              >
                <Code2 className="w-3 h-3" /> Raw .md
              </button>
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-medium text-[#1A1816] hover:bg-[#EFEAE0] cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#166534]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              onClick={() =>
                triggerDownload(`${casePack.id}-rebuttal.md`, rebuttalText, 'text/markdown')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-medium text-[#1A1816] hover:bg-[#EFEAE0] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> .md
            </button>
            <button
              onClick={handlePdfDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1A1816] text-[#F8F6F1] text-xs font-semibold hover:bg-[#322E2A] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Official PDF
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto max-h-[700px] bg-[#F5F2EB]">
          {viewMode === 'raw' ? (
            <pre className="whitespace-pre-wrap font-mono-code text-xs leading-relaxed text-[#1A1816] bg-white border border-[#E5DFD3] rounded-lg p-5">
              {rebuttalText}
            </pre>
          ) : (
            <article className="bg-[#FFFEFB] border border-[#DFD8C8] rounded-lg shadow-sm p-6 sm:p-8 space-y-6 text-[#1A1816]">
              {/* Letterhead */}
              <div className="border-b-2 border-[#1A1816] pb-4 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-1.5 text-[10.5px] font-mono-code font-bold uppercase tracking-widest text-[#6B645A]">
                    <Scale className="w-3.5 h-3.5" />
                    {runState.stageCompleted >= 2
                      ? 'Formal Complaint · Office of the Insurance Ombudsman'
                      : 'Stage 1 Grievance Notice · 14-Day IRDAI SLA'}
                  </div>
                  <h4 className="font-serif-display text-3xl text-[#1A1816] mt-1 leading-tight">
                    Challenge to Unlawful Claim{' '}
                    {casePack.disallowedAmountINR === casePack.claimedAmountINR
                      ? 'Repudiation'
                      : 'Disallowance'}
                  </h4>
                  <p className="text-xs text-[#57534E] mt-1">
                    Addressed to:{' '}
                    <strong>
                      {runState.stageCompleted >= 2
                        ? casePack.ombudsmanJurisdiction
                        : `Grievance Redressal Officer (GRO), ${casePack.insurer}`}
                    </strong>
                  </p>
                </div>
                <div className="text-right font-mono-code text-[11px] bg-[#FAF8F4] border border-[#E5DFD3] rounded-lg px-3 py-2">
                  <div className="text-[#6B645A]">DATE: 01 JAN 2027</div>
                  <div className="font-bold text-[#1A1816]">REV {runState.board.revision}</div>
                  <div className="text-[#166534] font-semibold">
                    {runState.measurement.summary.grounding_status.toUpperCase()}
                  </div>
                </div>
              </div>

              {/* Claim Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded bg-[#FAF8F4] border border-[#E5DFD3]">
                  <div className="text-[10px] font-mono-code uppercase text-[#6B645A]">
                    Policyholder
                  </div>
                  <div className="font-semibold mt-0.5">{casePack.policyholder}</div>
                </div>
                <div className="p-2.5 rounded bg-[#FAF8F4] border border-[#E5DFD3]">
                  <div className="text-[10px] font-mono-code uppercase text-[#6B645A]">
                    Policy / Claim
                  </div>
                  <div className="font-mono-code font-semibold mt-0.5">{casePack.claimId}</div>
                </div>
                <div className="p-2.5 rounded bg-[#FAF8F4] border border-[#E5DFD3]">
                  <div className="text-[10px] font-mono-code uppercase text-[#6B645A]">
                    Insurer / TPA
                  </div>
                  <div className="font-semibold mt-0.5 truncate">{casePack.insurer}</div>
                </div>
                <div className="p-2.5 rounded bg-[#FEF2F2] border border-[#FECACA]">
                  <div className="text-[10px] font-mono-code uppercase text-[#991B1B]">
                    Disputed Sum
                  </div>
                  <div className="font-mono-code font-bold text-[#991B1B] mt-0.5">
                    ₹{casePack.disallowedAmountINR.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Executive Determination */}
              <section className="space-y-2">
                <h5 className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#57534E] border-b border-[#ECE7DD] pb-1">
                  1. Executive Determination
                </h5>
                {activeDecisions.map((d) => (
                  <div
                    key={d.id}
                    className="p-3.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-[13px] leading-relaxed text-[#14532D]"
                  >
                    <div className="font-mono-code text-[10px] font-bold uppercase text-[#166534] mb-1">
                      [{d.id}] · BB_CHECK VERIFIED BASIS
                    </div>
                    {d.content}
                  </div>
                ))}
                {reopenedDecisions.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] text-xs text-[#92400E]">
                    <strong>Audit Trail Note:</strong> Earlier decision{' '}
                    <code className="font-mono-code">
                      {reopenedDecisions.map((r) => r.id).join(', ')}
                    </code>{' '}
                    was automatically reopened via DecisionGuard when the insurer shifted grounds in
                    Session 2 and superseded cleanly after documentary verification.
                  </div>
                )}
              </section>

              {/* Statutory Contradictions */}
              <section className="space-y-2">
                <h5 className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#57534E] border-b border-[#ECE7DD] pb-1">
                  2. Proven Policy &amp; IRDAI May 2024 Contradictions ({claimsAndResolutions.length})
                </h5>
                <div className="space-y-2.5">
                  {claimsAndResolutions.map((c, i) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-lg bg-white border border-[#E5DFD3] text-[12.5px] leading-relaxed"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <span className="font-mono-code text-[10.5px] font-bold text-[#1A1816]">
                          #{i + 1} · {c.id} ({c.type.toUpperCase()})
                        </span>
                        <span className="font-mono-code text-[10px] px-1.5 py-0.5 rounded bg-[#E0F2FE] text-[#075985]">
                          Basis: {c.closure_basis.join(', ')}
                        </span>
                      </div>
                      <p className="text-[#2D2A26]">{c.content}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Exhibit Table */}
              <section className="space-y-2">
                <h5 className="text-xs font-mono-code font-bold uppercase tracking-wider text-[#57534E] border-b border-[#ECE7DD] pb-1">
                  3. Verbatim Quote-Verified Exhibits (SHA-256 Locked)
                </h5>
                <div className="overflow-x-auto border border-[#E5DFD3] rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#FAF8F4] border-b border-[#E5DFD3] font-mono-code text-[10px] uppercase text-[#57534E]">
                        <th className="p-2.5">ID</th>
                        <th className="p-2.5">Source &amp; Section</th>
                        <th className="p-2.5">Verbatim Quote</th>
                        <th className="p-2.5">SHA-256</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFEAE0]">
                      {verifiedObs.map((obs) => (
                        <tr key={obs.id} className="align-top">
                          <td className="p-2.5 font-mono-code font-bold text-[#1A1816] whitespace-nowrap">
                            {obs.id}
                          </td>
                          <td className="p-2.5 text-[#4A453E] max-w-[160px]">
                            <div className="font-medium break-all">{obs.provenance.source_id}</div>
                            <div className="text-[10.5px] text-[#6B645A]">
                              {obs.provenance.locator}
                            </div>
                          </td>
                          <td className="p-2.5 italic text-[#14532D] bg-[#F0FDF4]/50">
                            &ldquo;{obs.provenance.quote}&rdquo;
                          </td>
                          <td className="p-2.5 font-mono-code text-[10px] text-[#166534] whitespace-nowrap">
                            {obs.provenance.file_sha256?.slice(0, 10)}…
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Relief Sought */}
              <section className="space-y-1.5 text-xs text-[#2D2A26] pt-2 border-t border-[#ECE7DD]">
                <h5 className="font-mono-code font-bold uppercase tracking-wider text-[#57534E]">
                  4. Relief Sought
                </h5>
                <p>
                  Direct <strong>{casePack.insurer}</strong> to immediately release{' '}
                  <strong>₹{casePack.disallowedAmountINR.toLocaleString('en-IN')}</strong> with
                  applicable penal interest. Failure to implement an Insurance Ombudsman Award
                  within 30 days triggers a mandatory statutory penalty of{' '}
                  <strong>₹5,000 per day</strong> payable to the policyholder.
                </p>
                <div className="pt-3 font-mono-code text-[10px] text-[#6B645A]">
                  PACKET DIGEST: {runState.packet.packet_digest}
                </div>
              </section>
            </article>
          )}
        </div>
      </div>

      {/* Right column: IRDAI SLA Calculator + MCP Artifacts */}
      <div className="space-y-4 no-print">
        {/* Interactive IRDAI Deadline & Rs. 5,000/day Penalty Calculator */}
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 sm:p-5 shadow-xs space-y-3.5">
          <div className="flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-[#B45309]" />
            <h3 className="font-semibold text-sm text-[#1A1816]">
              IRDAI Deadline &amp; ₹5,000/Day Penalty Calculator
            </h3>
          </div>
          <div className="grid grid-cols-1 gap-2.5 text-xs">
            <div>
              <label className="block text-[11px] text-[#57534E] mb-1">
                GRO Grievance Filed Date (14-Day Legal SLA)
              </label>
              <input
                type="date"
                value={groFiledDate}
                onChange={(e) => setGroFiledDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] font-mono-code text-xs"
              />
              <div className="mt-1.5 flex items-center justify-between px-2.5 py-1.5 rounded bg-[#FAF8F4] border border-[#ECE7DD]">
                <span className="text-[#57534E]">
                  Deadline: <strong>{formatDateDisplay(slaCalc.groDeadline)}</strong>
                </span>
                <span
                  className={`font-mono-code font-bold text-[11px] ${
                    slaCalc.groDiffDays < 0 ? 'text-[#B91C1C]' : 'text-[#166534]'
                  }`}
                >
                  {slaCalc.groDiffDays < 0
                    ? `${Math.abs(slaCalc.groDiffDays)}d overdue`
                    : `${slaCalc.groDiffDays}d left`}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#57534E] mb-1">
                Ombudsman Award Date (30-Day Compliance Window)
              </label>
              <input
                type="date"
                value={awardDate}
                onChange={(e) => setAwardDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] font-mono-code text-xs"
              />
              <div className="mt-1.5 p-2.5 rounded bg-[#FFFBEB] border border-[#FDE68A] flex items-center justify-between">
                <div>
                  <div className="text-[10.5px] text-[#92400E]">
                    Due: {formatDateDisplay(slaCalc.awardComplianceDeadline)} ({slaCalc.overdueDays}d late)
                  </div>
                  <div className="text-[10px] text-[#78350F]">Statutory ₹5,000/day penalty</div>
                </div>
                <div className="font-mono-code font-bold text-base text-[#B45309]">
                  ₹{slaCalc.accruedPenaltyINR.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Exact @iqidis/blackboard-mcp v3 Artifact Exports */}
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono-code text-[#166534] bg-[#DCFCE7] px-2 py-0.5 rounded">
              <ShieldCheck className="w-3.5 h-3.5" /> Wire-Compatible with @iqidis/blackboard-mcp v3
            </div>
            <h3 className="font-semibold text-sm text-[#1A1816] mt-2">
              Export Blackboard Artifacts
            </h3>
            <p className="text-xs text-[#6B645A] mt-0.5 leading-relaxed">
              Drop <code className="font-mono-code">events.jsonl</code> &amp;{' '}
              <code className="font-mono-code">state.json</code> into{' '}
              <code className="font-mono-code">.blackboard/{casePack.id}/</code> to resume in Claude
              Code or Codex via <code className="font-mono-code">.mcp.json</code>.
            </p>
          </div>

          <div className="space-y-1.5">
            {[
              {
                label: 'events.jsonl (Event Log)',
                file: 'events.jsonl',
                content: exports.events_jsonl,
                mime: 'application/x-ndjson',
              },
              {
                label: 'state.json (v3 Snapshot)',
                file: 'state.json',
                content: exports.state_json,
                mime: 'application/json',
              },
              {
                label: 'board.html (Standalone HTML)',
                file: exports.filename,
                content: exports.html,
                mime: 'text/html',
              },
              {
                label: 'receipt.md (Audit Receipt)',
                file: 'receipt.md',
                content: exports.receipt_md,
                mime: 'text/markdown',
              },
              {
                label: 'receipt.json (Digest JSON)',
                file: 'receipt.json',
                content: exports.receipt_json,
                mime: 'application/json',
              },
            ].map((item) => (
              <button
                key={item.file}
                onClick={() => triggerDownload(item.file, item.content, item.mime)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-[#E2DACB] bg-[#FAF8F4] hover:bg-[#EFEAE0] text-left transition-colors cursor-pointer"
              >
                <span className="text-xs font-medium text-[#1A1816] flex items-center gap-2">
                  <FileCode className="w-3.5 h-3.5 text-[#57534E]" />
                  {item.label}
                </span>
                <Download className="w-3.5 h-3.5 text-[#57534E]" />
              </button>
            ))}
          </div>

          <div className="p-3 rounded-lg bg-[#1A1816] text-[#E7E2D8] font-mono-code text-[10.5px] space-y-1">
            <div className="text-[#A8A095]"># Repo includes root .mcp.json:</div>
            <div>claude mcp add blackboard -- npx @iqidis/blackboard-mcp</div>
            <div className="text-[#86EFAC]">npm run cli -- --case {casePack.id} --stage 2</div>
          </div>
        </div>
      </div>
    </div>
  );
};
