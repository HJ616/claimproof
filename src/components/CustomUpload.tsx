import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  UploadCloud,
  Sparkles,
  ShieldCheck,
  KeyRound,
  Play,
  Download,
  FileText,
  Copy,
  Check,
  Scale,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  ByokProvider,
  runCustomZeroCostAudit,
  runOptionalByokSynthesis,
} from '../engine/swarm';
import { BlackboardEngine } from '../engine/blackboard';
import { extractDocumentText } from '../engine/pdfParser';
import { generateCustomOmbudsmanRebuttal } from '../engine/rebuttal';
import { downloadRebuttalPdf } from '../engine/pdfExport';

const STORAGE_KEY = 'claimproof_custom_draft_v1';

const SAMPLE_POLICY = `Policy Number: HLT-2021-440219 | Continuous Coverage: 66 months (ported from Star Health 42 months + 24 months current).
Proposal Form Declaration: Occasional mild hypothyroidism declared at porting, underwritten at standard terms.
Clause 4.1 (Legacy): 8-year moratorium applies.
Clause 7.2: Proportionate deductions do not apply to pharmacy medicines billed at MRP.
Endorsement R-04: Consumables Shield Rider active and paid.`;

const SAMPLE_DENIAL = `CLAIM REPUDIATION NOTICE — Claim ID CLM-992104 (Rs. 2,90,000)
Issued by QuickClaim TPA Claims Desk Officer.
Your claim has been repudiated citing alleged fraudulent non-disclosure of pre-existing thyroid condition and because the policy has only completed 24 months with current insurer, short of the 8-year moratorium period. Additionally, Rs. 45,000 proportionate deduction applies on inpatient pharmacy bills and Rs. 18,000 deducted for non-medical consumables.`;

function downloadText(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
  toast.success(`Downloaded ${filename}`);
}

interface StoredDraft {
  policyholderName: string;
  policyNumber: string;
  claimedAmount: number;
  policyText: string;
  denialText: string;
}

function loadDraft(): StoredDraft {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredDraft>;
      return {
        policyholderName: typeof parsed.policyholderName === 'string' ? parsed.policyholderName : 'A. Sharma',
        policyNumber: typeof parsed.policyNumber === 'string' ? parsed.policyNumber : 'HLT-2021-440219',
        claimedAmount: typeof parsed.claimedAmount === 'number' ? parsed.claimedAmount : 290000,
        policyText: typeof parsed.policyText === 'string' ? parsed.policyText : SAMPLE_POLICY,
        denialText: typeof parsed.denialText === 'string' ? parsed.denialText : SAMPLE_DENIAL,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    policyholderName: 'A. Sharma',
    policyNumber: 'HLT-2021-440219',
    claimedAmount: 290000,
    policyText: SAMPLE_POLICY,
    denialText: SAMPLE_DENIAL,
  };
}

export const CustomUpload: React.FC = () => {
  const initialDraft = useMemo(() => loadDraft(), []);
  const [policyholderName, setPolicyholderName] = useState(initialDraft.policyholderName);
  const [policyNumber, setPolicyNumber] = useState(initialDraft.policyNumber);
  const [claimedAmount, setClaimedAmount] = useState(initialDraft.claimedAmount);
  const [policyText, setPolicyText] = useState(initialDraft.policyText);
  const [denialText, setDenialText] = useState(initialDraft.denialText);
  const [policyMeta, setPolicyMeta] = useState<string | null>(null);
  const [denialMeta, setDenialMeta] = useState<string | null>(null);
  const [parsingSide, setParsingSide] = useState<'policy' | 'denial' | null>(null);
  const [parseProgress, setParseProgress] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);

  const [byokProvider, setByokProvider] = useState<ByokProvider>('none');
  const [byokApiKey, setByokApiKey] = useState('');
  const [byokEndpoint, setByokEndpoint] = useState('http://localhost:11434');
  const [byokModel, setByokModel] = useState('llama3.2');
  const [byokOutput, setByokOutput] = useState<string | null>(null);
  const [byokLoading, setByokLoading] = useState(false);
  const [byokError, setByokError] = useState<string | null>(null);

  const [resultTab, setResultTab] = useState<'rules' | 'rebuttal'>('rules');
  const [copiedRebuttal, setCopiedRebuttal] = useState(false);

  const [auditResult, setAuditResult] = useState<ReturnType<typeof runCustomZeroCostAudit> | null>(
    null
  );

  // Persist user draft locally (zero server storage)
  useEffect(() => {
    try {
      const payload: StoredDraft = {
        policyholderName,
        policyNumber,
        claimedAmount,
        policyText,
        denialText,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [policyholderName, policyNumber, claimedAmount, policyText, denialText]);

  const customRebuttal = useMemo(() => {
    if (!auditResult) return '';
    return generateCustomOmbudsmanRebuttal({
      policyholderName,
      policyNumber,
      claimedAmountINR: claimedAmount,
      runState: auditResult.runState,
    });
  }, [auditResult, policyholderName, policyNumber, claimedAmount]);

  const handleResetSample = () => {
    setPolicyholderName('A. Sharma');
    setPolicyNumber('HLT-2021-440219');
    setClaimedAmount(290000);
    setPolicyText(SAMPLE_POLICY);
    setDenialText(SAMPLE_DENIAL);
    setPolicyMeta(null);
    setDenialMeta(null);
    setParseError(null);
    setAuditResult(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    toast.info('Reset to sample claim draft');
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: 'policy' | 'denial'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setParseError(null);
    setParsingSide(side);
    setParseProgress(`Starting ${file.name}...`);
    try {
      const extracted = await extractDocumentText(file, (msg) => setParseProgress(msg));
      const badge = `${extracted.fileName} (${extracted.kind.toUpperCase()} · ${extracted.pageCount}p · ${extracted.text.length.toLocaleString()} chars)`;
      if (side === 'policy') {
        setPolicyText(extracted.text);
        setPolicyMeta(badge);
      } else {
        setDenialText(extracted.text);
        setDenialMeta(badge);
      }
      toast.success(
        extracted.kind.includes('ocr')
          ? `OCR extracted text from ${file.name} locally`
          : `Parsed ${file.name} locally`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? `Could not parse "${file.name}": ${err.message}`
          : 'Failed to read document.';
      setParseError(msg);
      toast.error(msg);
    } finally {
      setParsingSide(null);
      setParseProgress(null);
      e.target.value = '';
    }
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
      byokEndpoint,
      byokModel,
    });
    setAuditResult(result);
    toast.success(`Audit complete — ${result.matchedRules.length} IRDAI rule signal(s) verified`);

    const canCallLlm =
      byokProvider === 'ollama' ||
      ((byokProvider === 'gemini' || byokProvider === 'openai' || byokProvider === 'custom') &&
        byokApiKey.trim().length > 0);

    if (byokProvider !== 'none' && canCallLlm) {
      setByokLoading(true);
      try {
        const synthesis = await runOptionalByokSynthesis({
          provider: byokProvider,
          apiKey: byokApiKey.trim(),
          endpoint: byokEndpoint.trim(),
          model: byokModel.trim(),
          policyText,
          denialText,
        });
        setByokOutput(synthesis);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'BYOK request failed.';
        setByokError(msg);
        toast.error(msg);
      } finally {
        setByokLoading(false);
      }
    }
  };

  const handleCopyRebuttal = async () => {
    if (!customRebuttal) return;
    await navigator.clipboard.writeText(customRebuttal);
    setCopiedRebuttal(true);
    toast.success('Copied custom Ombudsman rebuttal');
    setTimeout(() => setCopiedRebuttal(false), 1800);
  };

  const handleDownloadPdf = () => {
    if (!auditResult || !customRebuttal) return;
    downloadRebuttalPdf({
      filename: `${auditResult.runState.board.id}-ombudsman-rebuttal.pdf`,
      title: `Insurance Ombudsman Appeal — ${policyNumber || 'Custom Claim'}`,
      subtitle: `${policyholderName || 'Policyholder'} | Disputed: Rs. ${claimedAmount.toLocaleString('en-IN')} | Digest: ${auditResult.runState.packet.packet_digest.slice(0, 16)}...`,
      bodyText: customRebuttal,
    });
    toast.success('Downloaded custom Ombudsman Appeal PDF');
  };

  const severityStyles = (sev: 'critical' | 'high' | 'medium') =>
    sev === 'critical'
      ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FCA5A5]'
      : sev === 'high'
      ? 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]'
      : 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Input Form */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534] font-mono-code text-[11px] font-semibold">
              100% On-Device PDF + Photo OCR · Zero API Cost
            </span>
            <h3 className="font-serif-display text-2xl text-[#1A1816] mt-2">
              Audit Your Own Denial (PDF, Phone Photo, Scan or Text)
            </h3>
            <p className="text-xs text-[#6B645A] mt-0.5">
              Drop real <code className="font-mono-code">.pdf</code>,{' '}
              <code className="font-mono-code">.jpg</code>/<code className="font-mono-code">.png</code>{' '}
              photos, or scanned letters. Text extraction &amp; lazy{' '}
              <code className="font-mono-code">tesseract.js</code> OCR run strictly in your browser;
              drafts auto-save locally.
            </p>
          </div>
          <button
            onClick={handleResetSample}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#D8D0C2] bg-[#FAF8F4] hover:bg-[#EFEAE0] text-[11px] font-medium text-[#57534E] hover:text-[#1A1816] cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" /> Reset Sample
          </button>
        </div>

        {parseProgress && (
          <div className="p-2.5 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] text-xs text-[#92400E] flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>{parseProgress}</span>
          </div>
        )}

        {parseError && (
          <div className="p-2.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B]">
            {parseError}
          </div>
        )}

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
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <label className="text-xs font-medium text-[#1A1816] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#57534E]" />
              1. Policy Schedule / Portability / Clauses
            </label>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#D8D0C2] bg-[#FAF8F4] hover:bg-[#EFEAE0] text-[11px] font-medium text-[#1A1816] cursor-pointer">
              {parsingSide === 'policy' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              Upload PDF / Photo / TXT
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                onChange={(e) => handleFileUpload(e, 'policy')}
                className="hidden"
              />
            </label>
          </div>
          {policyMeta && (
            <div className="text-[11px] font-mono-code text-[#166534] mb-1">
              Parsed locally: {policyMeta}
            </div>
          )}
          <textarea
            rows={4}
            value={policyText}
            onChange={(e) => setPolicyText(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] font-mono-code text-xs leading-relaxed"
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <label className="text-xs font-medium text-[#1A1816] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#57534E]" />
              2. Insurer / TPA Denial or Disallowance Letter
            </label>
            <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#D8D0C2] bg-[#FAF8F4] hover:bg-[#EFEAE0] text-[11px] font-medium text-[#1A1816] cursor-pointer">
              {parsingSide === 'denial' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5" />
              )}
              Upload PDF / Photo / TXT
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                onChange={(e) => handleFileUpload(e, 'denial')}
                className="hidden"
              />
            </label>
          </div>
          {denialMeta && (
            <div className="text-[11px] font-mono-code text-[#166534] mb-1">
              Parsed locally: {denialMeta}
            </div>
          )}
          <textarea
            rows={4}
            value={denialText}
            onChange={(e) => setDenialText(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] font-mono-code text-xs leading-relaxed"
          />
        </div>

        {/* Optional Local Ollama / BYOK section */}
        <div className="p-3.5 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1A1816] flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#57534E]" />
              Optional Local LLM / BYOK Enhancement
            </span>
            <select
              value={byokProvider}
              onChange={(e) => {
                const next = e.target.value as ByokProvider;
                setByokProvider(next);
                if (next === 'ollama') {
                  setByokEndpoint('http://localhost:11434');
                  setByokModel('llama3.2');
                } else if (next === 'gemini') {
                  setByokModel('gemini-2.0-flash');
                } else if (next === 'openai') {
                  setByokModel('gpt-4o-mini');
                }
              }}
              className="px-2 py-1 rounded border border-[#D8D0C2] bg-white text-xs"
            >
              <option value="none">Zero-API-Cost Deterministic Only ($0)</option>
              <option value="ollama">Local Ollama (100% Free, On-Device)</option>
              <option value="gemini">BYOK — Google Gemini (Client-Side)</option>
              <option value="openai">BYOK — OpenAI (Client-Side)</option>
              <option value="custom">BYOK — Custom OpenAI-Compatible / Irys API</option>
            </select>
          </div>

          {byokProvider === 'ollama' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                value={byokEndpoint}
                onChange={(e) => setByokEndpoint(e.target.value)}
                placeholder="http://localhost:11434"
                className="px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-mono-code"
              />
              <input
                value={byokModel}
                onChange={(e) => setByokModel(e.target.value)}
                placeholder="Model (e.g., llama3.2, qwen2.5)"
                className="px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-mono-code"
              />
            </div>
          )}

          {(byokProvider === 'gemini' || byokProvider === 'openai' || byokProvider === 'custom') && (
            <div className="space-y-2">
              {byokProvider === 'custom' && (
                <input
                  value={byokEndpoint}
                  onChange={(e) => setByokEndpoint(e.target.value)}
                  placeholder="Endpoint URL (e.g. https://api.groq.com/openai/v1/chat/completions)"
                  className="w-full px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-mono-code"
                />
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="password"
                  placeholder={`Paste ${byokProvider.toUpperCase()} API key (stays in browser)`}
                  value={byokApiKey}
                  onChange={(e) => setByokApiKey(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-mono-code"
                />
                <input
                  value={byokModel}
                  onChange={(e) => setByokModel(e.target.value)}
                  placeholder="Model ID"
                  className="px-3 py-1.5 rounded-lg border border-[#D8D0C2] bg-white text-xs font-mono-code"
                />
              </div>
            </div>
          )}
        </div>

        <button
          onClick={handleRunAudit}
          className="w-full py-2.5 px-4 rounded-lg bg-[#1A1816] text-[#F8F6F1] font-semibold text-sm hover:bg-[#322E2A] transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4" />
          Run Zero-Cost 8-Rule IRDAI Blackboard Audit
        </button>
      </div>

      {/* Output Pane */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-5 shadow-xs space-y-4">
        {!auditResult ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-14 space-y-3">
            <ShieldCheck className="w-10 h-10 text-[#A99F8D]" />
            <h4 className="font-serif-display text-2xl text-[#1A1816]">
              Ready to Audit Your Claim PDF, Photo or Text
            </h4>
            <p className="text-xs text-[#6B645A] max-w-sm">
              Click <strong>Run Zero-Cost 8-Rule IRDAI Blackboard Audit</strong> on the pre-filled
              sample or drop your own <code className="font-mono-code">.pdf</code> / phone photo to
              generate quote-verified findings, a downloadable vector PDF appeal, and{' '}
              <code className="font-mono-code">events.jsonl</code>.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECE7DD]">
              <div>
                <h4 className="font-semibold text-sm text-[#1A1816]">
                  Live Custom Blackboard:{' '}
                  <code className="font-mono-code">{auditResult.runState.board.id}</code>
                </h4>
                <p className="text-xs text-[#6B645A]">
                  {auditResult.matchedRules.length} IRDAI 2024 / Contract Act signals ·{' '}
                  {auditResult.runState.board.records.length} typed records · bb_check:{' '}
                  <strong className="text-[#166534]">
                    {auditResult.runState.measurement.summary.grounding_status.toUpperCase()}
                  </strong>
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() =>
                    downloadText(
                      `${auditResult.runState.board.id}-events.jsonl`,
                      BlackboardEngine.toEventsJsonl(auditResult.runState.events),
                      'application/x-ndjson'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] text-xs font-medium hover:bg-[#EFEAE0] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  events.jsonl
                </button>
                <button
                  onClick={() =>
                    downloadText(
                      `${auditResult.runState.board.id}-state.json`,
                      BlackboardEngine.toStrictMcpStateJson(auditResult.runState.board),
                      'application/json'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D0C2] bg-[#FAF8F4] text-xs font-medium hover:bg-[#EFEAE0] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  state.json
                </button>
              </div>
            </div>

            {/* Sub-tabs: Statutory Signals vs Generated Rebuttal Letter */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setResultTab('rules')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  resultTab === 'rules'
                    ? 'bg-[#1A1816] text-[#F8F6F1]'
                    : 'bg-[#FAF8F4] border border-[#E2DACB] text-[#57534E]'
                }`}
              >
                Verified Contradictions ({auditResult.matchedRules.length})
              </button>
              <button
                onClick={() => setResultTab('rebuttal')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  resultTab === 'rebuttal'
                    ? 'bg-[#1A1816] text-[#F8F6F1]'
                    : 'bg-[#FAF8F4] border border-[#E2DACB] text-[#57534E]'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                Generated Ombudsman Rebuttal
              </button>
            </div>

            {resultTab === 'rules' ? (
              <div className="space-y-3 max-h-[430px] overflow-y-auto pr-1">
                {auditResult.matchedRules.map((rule) => (
                  <div
                    key={rule.ruleId}
                    className="p-3.5 rounded-lg border border-[#E5DFD3] bg-[#FAF8F4] space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-xs text-[#1A1816]">{rule.title}</span>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-mono-code text-[10px] uppercase px-1.5 py-0.5 rounded border ${severityStyles(rule.severity)}`}
                        >
                          {rule.severity}
                        </span>
                        <span className="font-mono-code text-[10px] px-2 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">
                          VERIFIED QUOTE
                        </span>
                      </div>
                    </div>
                    <p className="text-[11px] font-mono-code text-[#57534E]">{rule.irdaiRule}</p>
                    <blockquote className="text-xs italic text-[#4A453E] pl-2.5 border-l-2 border-[#1A1816]">
                      &ldquo;{rule.denialQuote}&rdquo;
                    </blockquote>
                    {rule.policyQuote && (
                      <div className="text-[11px] text-[#166534] bg-[#F0FDF4] px-2.5 py-1.5 rounded border border-[#BBF7D0]">
                        <strong>Policy Corroboration:</strong> &ldquo;{rule.policyQuote}&rdquo;
                      </div>
                    )}
                    <p className="text-xs text-[#1A1816] pt-1">
                      <strong>Actionable Rebuttal:</strong> {rule.rebuttalPoint}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    onClick={handleCopyRebuttal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D8D0C2] bg-[#FAF8F4] text-xs cursor-pointer"
                  >
                    {copiedRebuttal ? (
                      <Check className="w-3.5 h-3.5 text-[#166534]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    {copiedRebuttal ? 'Copied' : 'Copy Letter'}
                  </button>
                  <button
                    onClick={() =>
                      downloadText(
                        `${auditResult.runState.board.id}-ombudsman-rebuttal.md`,
                        customRebuttal,
                        'text/markdown'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D8D0C2] bg-[#FAF8F4] text-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    .md
                  </button>
                  <button
                    onClick={handleDownloadPdf}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#1A1816] text-white text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-mono-code text-[11px] leading-relaxed p-3.5 rounded-lg bg-[#FAF8F4] border border-[#E5DFD3] max-h-[390px] overflow-y-auto text-[#1A1816]">
                  {customRebuttal}
                </pre>
              </div>
            )}

            {byokLoading && (
              <div className="p-3 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] text-xs text-[#92400E] flex items-center gap-2">
                <Sparkles className="w-4 h-4 animate-pulse" /> Calling {byokProvider} synthesis
                locally from browser...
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
                  LLM Deep Synthesis ({byokProvider})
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
