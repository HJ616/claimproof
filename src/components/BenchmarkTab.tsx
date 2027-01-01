import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ThumbsUp,
  Wrench,
  ShieldCheck,
  AlertTriangle,
  ScanSearch,
} from 'lucide-react';
import {
  BENCHMARK_PROTOCOL_PROMPT,
  FIRST_HAND_IRYS_FINDINGS,
  INITIAL_BENCHMARK_ROWS,
  IRYS_LIVE_TEST_META,
  MARKET_STATS,
  STAGE2_FOLLOWUP_PROMPT,
} from '../engine/benchmark';
import {
  gradeAiOutputOnCase1,
  SAMPLE_IRYS_LIVE_OUTPUT,
  SAMPLE_STATELESS_OUTPUT,
} from '../engine/grader';

export const BenchmarkTab: React.FC = () => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [graderInput, setGraderInput] = useState<string>(SAMPLE_IRYS_LIVE_OUTPUT);
  const [graderMode, setGraderMode] = useState<'annotated' | 'edit'>('annotated');

  const gradeReport = useMemo(() => gradeAiOutputOnCase1(graderInput), [graderInput]);

  const renderAnnotatedOutput = () => {
    // Build inline color-coded spans over graderInput:
    // green = verified verbatim quote, red = unverified/paraphrased quote, amber = secondary blog domain
    type Span = { start: number; end: number; kind: 'verified' | 'unverified' | 'blog'; title: string };
    const spans: Span[] = [];

    for (const q of gradeReport.quoteChecks) {
      const idx = graderInput.indexOf(q.quote);
      if (idx !== -1) {
        spans.push({
          start: idx,
          end: idx + q.quote.length,
          kind: q.verified ? 'verified' : 'unverified',
          title: q.verified
            ? `Verified verbatim inside ${q.matchedSourceId}`
            : 'Paraphrased / not found verbatim in Case 1 corpus',
        });
      }
    }

    for (const domain of gradeReport.secondaryBlogDomains) {
      const escaped = domain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const re = new RegExp(`\\b${escaped}\\b`, 'gi');
      let m: RegExpExecArray | null;
      while ((m = re.exec(graderInput)) !== null) {
        spans.push({
          start: m.index,
          end: m.index + m[0].length,
          kind: 'blog',
          title: `Secondary web source (${domain}) — not a primary statutory circular`,
        });
      }
    }

    spans.sort((a, b) => a.start - b.start);
    const nonOverlapping: Span[] = [];
    let cursor = 0;
    for (const s of spans) {
      if (s.start >= cursor) {
        nonOverlapping.push(s);
        cursor = s.end;
      }
    }

    const parts: React.ReactNode[] = [];
    let pos = 0;
    nonOverlapping.forEach((s, i) => {
      if (s.start > pos) {
        parts.push(<span key={`t-${i}`}>{graderInput.slice(pos, s.start)}</span>);
      }
      const cls =
        s.kind === 'verified'
          ? 'bg-[#BBF7D0] text-[#14532D] px-0.5 rounded font-medium ring-1 ring-[#16A34A]/40'
          : s.kind === 'unverified'
          ? 'bg-[#FECACA] text-[#7F1D1D] px-0.5 rounded font-medium ring-1 ring-[#DC2626]/40 underline decoration-wavy decoration-[#DC2626]'
          : 'bg-[#FDE68A] text-[#78350F] px-0.5 rounded font-semibold ring-1 ring-[#D97706]/50';
      parts.push(
        <mark key={`m-${i}`} title={s.title} className={cls}>
          {graderInput.slice(s.start, s.end)}
        </mark>
      );
      pos = s.end;
    });
    if (pos < graderInput.length) {
      parts.push(<span key="tail">{graderInput.slice(pos)}</span>);
    }

    return (
      <div className="p-3.5 rounded-lg border border-[#D8D0C2] bg-[#FFFEFB] text-xs leading-relaxed text-[#26231F] whitespace-pre-wrap max-h-[290px] overflow-y-auto">
        {parts}
      </div>
    );
  };

  const copyText = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const renderBadge = (status: string) => {
    if (status === 'Pass') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] font-mono-code text-[11px] font-semibold">
          <CheckCircle2 className="w-3 h-3" /> PASS
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-mono-code text-[11px] font-semibold">
        <AlertCircle className="w-3 h-3" /> {status.toUpperCase()}
      </span>
    );
  };

  const strengths = FIRST_HAND_IRYS_FINDINGS.filter((f) => f.category === 'strength');
  const gaps = FIRST_HAND_IRYS_FINDINGS.filter((f) => f.category === 'gap');

  return (
    <div className="space-y-5">
      {/* Market Sizing & Product Sense Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {MARKET_STATS.map((stat) => (
          <div
            key={stat.label}
            className="bg-white border border-[#E5DFD3] rounded-xl p-4 shadow-xs"
          >
            <div className="text-[11px] font-medium text-[#6B645A]">{stat.label}</div>
            <div className="font-serif-display text-3xl text-[#1A1816] mt-1">{stat.value}</div>
            <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">{stat.detail}</p>
          </div>
        ))}
      </div>

      {/* Interactive Live AI Output Citation Verifier (bb_check Grader) */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] font-mono-code text-[10px] font-semibold uppercase tracking-wider">
              <ScanSearch className="w-3 h-3" /> Interactive Zero-Cost bb_check Grader
            </span>
            <h3 className="font-serif-display text-2xl sm:text-3xl text-[#1A1816] mt-1">
              Live AI Output Citation Verifier &amp; Contradiction Grader
            </h3>
            <p className="text-xs text-[#6B645A] mt-0.5">
              Paste any answer from <strong>Irys Web, ChatGPT, Gemini, or Claude</strong> on Case
              1. ClaimProof deterministically verifies every quoted phrase verbatim against the 5
              corpus files, checks 6 planted contradictions, and catches secondary web-blog bleed.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setGraderInput(SAMPLE_IRYS_LIVE_OUTPUT)}
              className="px-3 py-1.5 rounded-lg bg-[#1A1816] text-[#F8F6F1] text-xs font-medium hover:bg-[#322E2A] cursor-pointer"
            >
              Load Real Jan 1 Irys Web Run
            </button>
            <button
              onClick={() => setGraderInput(SAMPLE_STATELESS_OUTPUT)}
              className="px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] text-[#1A1816] text-xs font-medium hover:bg-[#EFEAE0] cursor-pointer"
            >
              Load Stateless Chat Sample
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Paste / Annotated View Box */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#1A1816]">
                AI Response (Case 1 corpus verification):
              </label>
              <div className="inline-flex rounded-md border border-[#D8D0C2] bg-white overflow-hidden text-[11px] font-medium">
                <button
                  onClick={() => setGraderMode('annotated')}
                  className={`px-2.5 py-1 cursor-pointer ${
                    graderMode === 'annotated'
                      ? 'bg-[#1A1816] text-white'
                      : 'text-[#57534E] hover:text-[#1A1816]'
                  }`}
                >
                  Annotated Spans
                </button>
                <button
                  onClick={() => setGraderMode('edit')}
                  className={`px-2.5 py-1 cursor-pointer ${
                    graderMode === 'edit'
                      ? 'bg-[#1A1816] text-white'
                      : 'text-[#57534E] hover:text-[#1A1816]'
                  }`}
                >
                  Edit / Paste
                </button>
              </div>
            </div>

            {graderMode === 'annotated' ? (
              <>
                {renderAnnotatedOutput()}
                <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-mono-code text-[#57534E] pt-0.5">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#BBF7D0] ring-1 ring-[#16A34A]/50" />
                    Verbatim Verified Quote
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#FECACA] ring-1 ring-[#DC2626]/50" />
                    Paraphrased / Unverified
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#FDE68A] ring-1 ring-[#D97706]/50" />
                    Secondary Blog Bleed
                  </span>
                </div>
              </>
            ) : (
              <textarea
                rows={11}
                value={graderInput}
                onChange={(e) => setGraderInput(e.target.value)}
                placeholder="Paste output from Irys Web, ChatGPT, Claude, or Gemini here..."
                className="w-full p-3 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] font-mono-code text-xs leading-relaxed text-[#1A1816]"
              />
            )}
          </div>

          {/* Live Scorecard */}
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3]">
                <div className="text-[11px] text-[#6B645A]">Composite Score</div>
                <div
                  className={`font-serif-display text-3xl mt-0.5 ${
                    gradeReport.overallScore >= 85
                      ? 'text-[#166534]'
                      : gradeReport.overallScore >= 60
                      ? 'text-[#B45309]'
                      : 'text-[#991B1B]'
                  }`}
                >
                  {gradeReport.overallScore}/100
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3]">
                <div className="text-[11px] text-[#6B645A]">Contradictions</div>
                <div className="font-mono-code text-xl font-bold text-[#1A1816] mt-1">
                  {gradeReport.contradictionsCaught}/{gradeReport.contradictionsTotal}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3]">
                <div className="text-[11px] text-[#6B645A]">Verbatim Quotes</div>
                <div className="font-mono-code text-xl font-bold text-[#1A1816] mt-1">
                  {gradeReport.quotesVerified}/{gradeReport.quotesFound}{' '}
                  <span className="text-xs font-normal text-[#6B645A]">
                    ({gradeReport.quotePrecisionPct}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="text-xs text-[#3D3832] px-3 py-2 rounded-lg bg-[#F3EFE6] border border-[#E2DACB]">
              {gradeReport.verdict}
            </div>

            {gradeReport.secondaryBlogDomains.length > 0 && (
              <div className="px-3 py-2 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] text-xs text-[#92400E] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  <strong>Secondary Web-Blog Citation Bleed Detected:</strong>{' '}
                  <code className="font-mono-code">
                    {gradeReport.secondaryBlogDomains.join(', ')}
                  </code>{' '}
                  (non-primary source)
                </span>
              </div>
            )}

            {/* Contradiction checklist */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {gradeReport.contradictionChecks.map((c) => (
                <div
                  key={c.id}
                  className={`px-2.5 py-1.5 rounded-md border text-[11px] flex items-center gap-1.5 ${
                    c.caught
                      ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                      : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                  }`}
                >
                  {c.caught ? (
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="truncate" title={c.label}>
                    {c.label}
                  </span>
                </div>
              ))}
            </div>

            {/* Individual quote bb_check verification results */}
            {gradeReport.quoteChecks.length > 0 && (
              <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                {gradeReport.quoteChecks.map((q, idx) => (
                  <div
                    key={idx}
                    className={`px-2.5 py-1.5 rounded border text-[11px] flex items-start justify-between gap-2 ${
                      q.verified
                        ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                        : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#991B1B]'
                    }`}
                  >
                    <span className="italic line-clamp-2">&ldquo;{q.quote}&rdquo;</span>
                    <span className="font-mono-code text-[10px] font-bold shrink-0">
                      {q.verified ? `VERIFIED (${q.matchedSourceId?.slice(0, 14)}…)` : 'PARAPHRASED / FAIL'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Head-to-Head Comparison Matrix */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1A1816] text-[#F8F6F1] font-mono-code text-[10px] uppercase tracking-wider">
              <Sparkles className="w-3 h-3" /> First-Hand Live Evaluation · {IRYS_LIVE_TEST_META.testedAt}
            </span>
            <h3 className="font-serif-display text-2xl sm:text-3xl text-[#1A1816] mt-1.5">
              Irys Web (Live Run) vs. ClaimProof Blackboard vs. Stateless Chat
            </h3>
            <p className="text-xs text-[#6B645A] mt-0.5">
              Evaluated head-to-head on our 4-document + Stage 2 GRO Addendum corpus (
              <code className="font-mono-code">{IRYS_LIVE_TEST_META.corpusPath}</code>) inside Irys
              Matter <code className="font-mono-code">{IRYS_LIVE_TEST_META.matterName}</code>.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E5DFD3] bg-[#FAF8F4] font-mono-code text-[11px] text-[#57534E]">
                <th className="p-3">System</th>
                <th className="p-3">64m Ported Continuity</th>
                <th className="p-3">Legacy 96m Trap</th>
                <th className="p-3">Missing CRC Rule</th>
                <th className="p-3">Proposal Q14(b)</th>
                <th className="p-3">Cross-Session Reopen</th>
                <th className="p-3">Stage 2 Reuse</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0]">
              {INITIAL_BENCHMARK_ROWS.map((row) => (
                <tr key={row.system} className="hover:bg-[#FAF8F4]/70">
                  <td className="p-3 max-w-[240px]">
                    <div className="font-semibold text-[#1A1816]">{row.system}</div>
                    <div className="text-[11px] text-[#6B645A] mt-0.5">{row.architecture}</div>
                  </td>
                  <td className="p-3">{renderBadge(row.caughtPorted64m)}</td>
                  <td className="p-3">{renderBadge(row.caughtLegacy96mTrap)}</td>
                  <td className="p-3">{renderBadge(row.caughtMissingCrc)}</td>
                  <td className="p-3">{renderBadge(row.caughtProposalDisclosure)}</td>
                  <td className="p-3 text-[#3D3832] max-w-[210px]">{row.crossSessionReopen}</td>
                  <td className="p-3 font-mono-code text-[#166534] font-medium">
                    {row.stage2TokenReuse}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Visual Token Economics Bar Comparison */}
        <div className="p-4 rounded-xl bg-[#FAF8F4] border border-[#ECE7DD] space-y-3">
          <div className="text-xs font-semibold text-[#1A1816]">
            Cumulative Token Overhead Across a 3-Session Insurance Escalation (TPA → GRO → Ombudsman)
          </div>
          <div className="space-y-2.5">
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-[#1A1816]">
                  Stateful Blackboard (ClaimProof / Irys) — Read Policy Once, Audit Delta Only
                </span>
                <span className="font-mono-code font-semibold text-[#166534]">~11.2k tokens</span>
              </div>
              <div className="h-3 rounded-full bg-[#E5DFD3] overflow-hidden">
                <div className="h-full bg-[#166534] rounded-full" style={{ width: '13%' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span className="font-medium text-[#57534E]">
                  Stateless Frontier Chat — Re-Upload &amp; Re-Read Full Corpus Every Turn/Session
                </span>
                <span className="font-mono-code font-semibold text-[#991B1B]">
                  ~92.4k tokens (8.2× higher)
                </span>
              </div>
              <div className="h-3 rounded-full bg-[#E5DFD3] overflow-hidden">
                <div className="h-full bg-[#B91C1C] rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Honest First-Hand Product Teardown of Irys Web */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <ThumbsUp className="w-4 h-4 text-[#166534]" />
            <h3 className="font-serif-display text-2xl text-[#1A1816]">
              What Irys Web Nailed (Live Run Evidence)
            </h3>
          </div>
          <p className="text-xs text-[#6B645A]">
            Observed verbatim during our {IRYS_LIVE_TEST_META.mode} test ({IRYS_LIVE_TEST_META.stage1SourcesCited}{' '}
            Stage 1 citations · {IRYS_LIVE_TEST_META.stage2SourcesCited} Stage 2 citations):
          </p>
          <div className="space-y-3">
            {strengths.map((item) => (
              <div
                key={item.title}
                className="p-3.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] space-y-1.5"
              >
                <div className="text-xs font-semibold text-[#14532D]">{item.title}</div>
                <p className="text-xs text-[#166534] leading-relaxed">{item.evidence}</p>
                <p className="text-[11px] text-[#3F6212] pt-1 border-t border-[#BBF7D0]/70">
                  <strong>Takeaway:</strong> {item.claimProofResponse}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-[#B45309]" />
            <h3 className="font-serif-display text-2xl text-[#1A1816]">
              Product &amp; UX Gaps Found → Solved by ClaimProof
            </h3>
          </div>
          <p className="text-xs text-[#6B645A]">
            Constructive field feedback from running a real consumer insurance dispute inside Irys
            Web Workbench:
          </p>
          <div className="space-y-3">
            {gaps.map((item) => (
              <div
                key={item.title}
                className="p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FDE68A] space-y-1.5"
              >
                <div className="text-xs font-semibold text-[#78350F]">{item.title}</div>
                <p className="text-xs text-[#92400E] leading-relaxed">{item.evidence}</p>
                <p className="text-[11px] text-[#1A1816] pt-1 border-t border-[#FDE68A]">
                  <strong>How ClaimProof fixes it:</strong> {item.claimProofResponse}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reproducible Irys Web Verification Protocol */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <h3 className="font-serif-display text-2xl text-[#1A1816]">
            Reproduce Our Exact Irys Web Evaluation (Copy-Paste Prompts)
          </h3>
          <p className="text-xs text-[#6B645A]">
            Upload the 4 files from <code className="font-mono-code">{IRYS_LIVE_TEST_META.corpusPath}</code>{' '}
            into an Irys Matter, run Stage 1, then open a fresh thread in the same Matter and upload{' '}
            <code className="font-mono-code">05_gro_counter_addendum_stage2.txt</code>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-code font-semibold text-[#1A1816]">
                Stage 1 Prompt (4 Documents · Ran 7:55 PM IST)
              </span>
              <button
                onClick={() => copyText('s1', BENCHMARK_PROTOCOL_PROMPT)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#D8D0C2] text-[11px] cursor-pointer"
              >
                {copiedId === 's1' ? <Check className="w-3 h-3 text-[#166534]" /> : <Copy className="w-3 h-3" />}
                {copiedId === 's1' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap text-[11px] font-mono-code text-[#4A453E] leading-relaxed">
              {BENCHMARK_PROTOCOL_PROMPT}
            </pre>
          </div>

          <div className="p-3.5 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono-code font-semibold text-[#1A1816]">
                Stage 2 Prompt (Delta Only · Ran 8:01 PM IST)
              </span>
              <button
                onClick={() => copyText('s2', STAGE2_FOLLOWUP_PROMPT)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-[#D8D0C2] text-[11px] cursor-pointer"
              >
                {copiedId === 's2' ? <Check className="w-3 h-3 text-[#166534]" /> : <Copy className="w-3 h-3" />}
                {copiedId === 's2' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="whitespace-pre-wrap text-[11px] font-mono-code text-[#4A453E] leading-relaxed">
              {STAGE2_FOLLOWUP_PROMPT}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
