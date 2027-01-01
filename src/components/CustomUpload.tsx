import React, { useState } from 'react';
import { UploadCloud, Sparkles, ShieldCheck, KeyRound, Play, Download } from 'lucide-react';
import {
  runCustomZeroCostAudit,
  runOptionalByokSynthesis,
} from '../engine/swarm';
import { BlackboardEngine } from '../engine/blackboard';

const SAMPLE_POLICY = `Policy Number: HLT-2021-440219 | Continuous Coverage: 66 months (ported from Star Health 42 months + 24 months current).
Proposal Form Declaration: Occasional mild hypothyroidism declared at renewal, underwritten at standard terms.
Clause 4.1 (Legacy): 8-year moratorium applies.
Clause 7.2: Proportionate deductions do not apply to pharmacy medicines billed at MRP.`;

const SAMPLE_DENIAL = `CLAIM REPUDIATION NOTICE — Claim ID CLM-992104 (Rs. 2,90,000)
Issued by QuickClaim TPA Claims Desk Officer.
Your claim has been repudiated citing non-disclosure of pre-existing thyroid condition and because the policy has only completed 24 months with current insurer, short of the 8-year moratorium period. Additionally, Rs. 45,000 proportionate deduction applies on inpatient pharmacy bills.`;

export const CustomUpload: React.FC = () => {
  const [policyholderName, setPolicyholderName] = useState('A. Sharma');
  const [policyNumber, setPolicyNumber] = useState('HLT-2021-440219');
  const [claimedAmount, setClaimedAmount] = useState(290000);
  const [policyText, setPolicyText] = useState(SAMPLE_POLICY);
  const [denialText, setDenialText] = useState(SAMPLE_DENIAL);
  const [byokProvider, setByokProvider] = useState<'none' | 'gemini' | 'openai'>('none');
  const [byokApiKey, setByokApiKey] = useState('');
  const [byokOutput, setByokOutput] = useState<string | null>(null);
  const [byokLoading, setByokLoading] = useState(false);
  const [byokError, setByokError] = useState<string | null>(null);

  const [auditResult, setAuditResult] = useState<ReturnType<typeof runCustomZeroCostAudit> | null>(
    null
  );

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setter(String(reader.result ?? ''));
    reader.readAsText(file);
  };

  const handleRunAudit = async () => {
    setByokError(null);
    setByokOutput(null);
    const result = runCustomZeroCostAudit({
      policyholderName,
      policyNumber,
      claimedAmountINR: claimedAmount,
      policyText,
      denialText,
      byokProvider,
      byokApiKey,
    });
    setAuditResult(result);

    if (byokProvider !== 'none' && byokApiKey.trim()) {
      setByokLoading(true);
      try {
        const synthesis = await runOptionalByokSynthesis(
          byokProvider,
          byokApiKey.trim(),
          policyText,
          denialText
        );
        setByokOutput(synthesis);
      } catch (err) {
        setByokError(err instanceof Error ? err.message : 'BYOK request failed.');
      } finally {
        setByokLoading(false);
      }
    }
  };

  const handleDownloadJsonl = () => {
    if (!auditResult) return;
    const jsonl = BlackboardEngine.toEventsJsonl(auditResult.runState.events);
    const blob = new Blob([jsonl], { type: 'application/x-ndjson' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${auditResult.runState.board.id}-events.jsonl`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Input Form */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-4">
        <div>
          <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] font-mono-code text-[11px] font-semibold">
            100% Client-Side · Zero API Cost · Privacy-First
          </span>
          <h3 className="font-serif-display text-2xl text-[#1A1816] mt-2">
            Audit Your Own Health Insurance Denial
          </h3>
          <p className="text-xs text-[#6B645A] mt-0.5">
            Paste or upload your Policy Wording and Insurer/TPA Denial Letter (.txt/.md). ClaimProof
            runs a deterministic IRDAI 2024 Blackboard audit in your browser — nothing leaves your
            device unless you enable optional BYOK.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">
              Policyholder Name
            </label>
            <input
              value={policyholderName}
              onChange={(e) => setPolicyholderName(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0C2] text-xs bg-[#FAF8F4]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">
              Policy Number
            </label>
            <input
              value={policyNumber}
              onChange={(e) => setPolicyNumber(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0C2] text-xs bg-[#FAF8F4] font-mono-code"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-[#57534E] mb-1">
              Disputed Amount (₹)
            </label>
            <input
              type="number"
              value={claimedAmount}
              onChange={(e) => setClaimedAmount(Number(e.target.value) || 0)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0C2] text-xs bg-[#FAF8F4] font-mono-code"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-[#1A1816]">
              1. Policy Schedule / Continuity / Clauses
            </label>
            <label className="inline-flex items-center gap-1 text-[11px] text-[#57534E] hover:text-[#1A1816] cursor-pointer">
              <UploadCloud className="w-3.5 h-3.5" /> Upload .txt/.md
              <input
                type="file"
                accept=".txt,.md"
                onChange={(e) => handleFileUpload(e, setPolicyText)}
                className="hidden"
              />
            </label>
          </div>
          <textarea
            rows={4}
            value={policyText}
            onChange={(e) => setPolicyText(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] font-mono-code text-xs leading-relaxed"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-medium text-[#1A1816]">
              2. Insurer / TPA Denial or Disallowance Letter
            </label>
            <label className="inline-flex items-center gap-1 text-[11px] text-[#57534E] hover:text-[#1A1816] cursor-pointer">
              <UploadCloud className="w-3.5 h-3.5" /> Upload .txt/.md
              <input
                type="file"
                accept=".txt,.md"
                onChange={(e) => handleFileUpload(e, setDenialText)}
                className="hidden"
              />
            </label>
          </div>
          <textarea
            rows={4}
            value={denialText}
            onChange={(e) => setDenialText(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] font-mono-code text-xs leading-relaxed"
          />
        </div>

        {/* Optional BYOK section */}
        <div className="p-3.5 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1816] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#57534E]" />
              Optional BYOK LLM Enhancement (Not Required)
            </span>
            <select
              value={byokProvider}
              onChange={(e) => setByokProvider(e.target.value as 'none' | 'gemini' | 'openai')}
              className="px-2 py-1 rounded border border-[#D8D0C2] bg-white text-xs"
            >
              <option value="none">Zero-API-Cost Deterministic Only</option>
              <option value="gemini">BYOK — Google Gemini (Client-Side)</option>
              <option value="openai">BYOK — OpenAI (Client-Side)</option>
            </select>
          </div>
          {byokProvider !== 'none' && (
            <input
              type="password"
              placeholder={`Paste your ${byokProvider.toUpperCase()} API key (never stored or sent to any third-party server)`}
              value={byokApiKey}
              onChange={(e) => setByokApiKey(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-mono-code"
            />
          )}
        </div>

        <button
          onClick={handleRunAudit}
          className="w-full py-2.5 px-4 rounded-lg bg-[#1A1816] text-[#F8F6F1] font-semibold text-sm hover:bg-[#322E2A] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4" />
          Run Zero-Cost IRDAI Blackboard Audit
        </button>
      </div>

      {/* Output Pane */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-4">
        {!auditResult ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-14 space-y-3">
            <ShieldCheck className="w-10 h-10 text-[#A99F8D]" />
            <h4 className="font-serif-display text-2xl text-[#1A1816]">
              Ready to Audit Your Claim
            </h4>
            <p className="text-xs text-[#6B645A] max-w-sm">
              Click <strong>Run Zero-Cost IRDAI Blackboard Audit</strong> on the pre-filled sample
              or upload your own denial letter to generate a live{' '}
              <code className="font-mono-code">@iqidis/blackboard-mcp</code> v3 board with verified
              quote provenance.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECE7DD]">
              <div>
                <h4 className="font-semibold text-sm text-[#1A1816]">
                  Live Custom Blackboard: <code className="font-mono-code">{auditResult.runState.board.id}</code>
                </h4>
                <p className="text-xs text-[#6B645A]">
                  {auditResult.matchedRules.length} IRDAI 2024 statutory signals ·{' '}
                  {auditResult.runState.board.records.length} typed records ·{' '}
                  bb_check: {auditResult.runState.measurement.summary.grounding_status.toUpperCase()}
                </p>
              </div>
              <button
                onClick={handleDownloadJsonl}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] text-xs font-medium hover:bg-[#EFEAE0] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download events.jsonl
              </button>
            </div>

            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
              {auditResult.matchedRules.map((rule) => (
                <div
                  key={rule.ruleId}
                  className="p-3.5 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-xs text-[#1A1816]">{rule.title}</span>
                    <span className="font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">
                      VERIFIED QUOTE
                    </span>
                  </div>
                  <p className="text-[11px] font-mono-code text-[#57534E]">{rule.irdaiRule}</p>
                  <blockquote className="text-xs italic text-[#4A453E] pl-2.5 border-l-2 border-[#1A1816]">
                    &ldquo;{rule.denialQuote}&rdquo;
                  </blockquote>
                  <p className="text-xs text-[#1A1816] pt-1">
                    <strong>Actionable Rebuttal:</strong> {rule.rebuttalPoint}
                  </p>
                </div>
              ))}
            </div>

            {byokLoading && (
              <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] text-xs text-[#92400E] flex items-center gap-2">
                <Sparkles className="w-4 h-4 animate-pulse" /> Calling BYOK LLM directly from browser...
              </div>
            )}
            {byokError && (
              <div className="p-3 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]">
                {byokError}
              </div>
            )}
            {byokOutput && (
              <div className="p-3.5 rounded-lg bg-[#1A1816] text-[#F8F6F1] space-y-1.5">
                <div className="text-[11px] font-mono-code text-[#86EFAC] uppercase">
                  BYOK LLM Deep Synthesis ({byokProvider})
                </div>
                <pre className="whitespace-pre-wrap text-xs font-sans leading-relaxed max-h-48 overflow-y-auto">
                  {byokOutput}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
