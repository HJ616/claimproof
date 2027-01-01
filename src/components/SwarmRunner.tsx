import React from 'react';
import {
  Play,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Coins,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { InsuranceCasePack, SwarmRunState } from '../engine/types';

interface SwarmRunnerProps {
  cases: InsuranceCasePack[];
  selectedCase: InsuranceCasePack;
  onSelectCase: (caseId: string) => void;
  stage: 1 | 2;
  onSetStage: (stage: 1 | 2) => void;
  runState: SwarmRunState;
  isAnimating: boolean;
  onReplayAnimation: () => void;
  tamperCount: number;
  onResetTamper: () => void;
}

export const SwarmRunner: React.FC<SwarmRunnerProps> = ({
  cases,
  selectedCase,
  onSelectCase,
  stage,
  onSetStage,
  runState,
  isAnimating,
  onReplayAnimation,
  tamperCount,
  onResetTamper,
}) => {
  const tokenSavingsPct = Math.round(
    ((runState.tokensWouldUseStateless - runState.tokensUsedStateful) /
      Math.max(1, runState.tokensWouldUseStateless)) *
      100
  );

  const verifiedCount = Object.values(runState.measurement.groundings).filter(
    (g) => g.grounding === 'verified'
  ).length;
  const supportedCount = runState.measurement.summary.supported_by_verified.length;
  const reopenedCount = runState.links.reopened_decisions.length;

  return (
    <section className="space-y-4">
      {/* Case selector pills */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {cases.map((c) => {
          const active = c.id === selectedCase.id;
          return (
            <button
              key={c.id}
              onClick={() => onSelectCase(c.id)}
              className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'bg-[#1A1816] text-[#F8F6F1] border-[#1A1816] shadow-md'
                  : 'bg-white text-[#1A1816] border-[#E5DFD3] hover:border-[#B7AEA0]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-mono-code uppercase tracking-wider px-2 py-0.5 rounded ${
                    active ? 'bg-white/15 text-[#F8F6F1]' : 'bg-[#F3EFE6] text-[#57534E]'
                  }`}
                >
                  ₹{(c.disallowedAmountINR / 100000).toFixed(2)}L Disputed
                </span>
                {c.hasStage2Escalation && (
                  <span
                    className={`text-[10px] font-mono-code px-1.5 py-0.5 rounded ${
                      active
                        ? 'bg-[#F59E0B]/25 text-[#FDE68A]'
                        : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    2-Session Reopen
                  </span>
                )}
              </div>
              <h3 className="font-semibold text-sm mt-2 leading-snug">{c.title}</h3>
              <p
                className={`text-xs mt-1 line-clamp-2 ${
                  active ? 'text-[#D6CFC2]' : 'text-[#6B645A]'
                }`}
              >
                {c.subtitle}
              </p>
            </button>
          );
        })}
      </div>

      {/* Case Command Center & Cross-Session Escalation Bar */}
      <div className="bg-white border border-[#E5DFD3] rounded-xl p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono-code text-[#6B645A]">
              <span>Claim {selectedCase.claimId}</span>
              <span>·</span>
              <span>Policy {selectedCase.policyNumber}</span>
              <span>·</span>
              <span>{selectedCase.insurer}</span>
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl text-[#1A1816] leading-tight">
              {selectedCase.title}
            </h2>
            <p className="text-sm text-[#4A453E] leading-relaxed">{selectedCase.denialSummary}</p>
          </div>

          {/* Interactive Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={onReplayAnimation}
              disabled={isAnimating}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#D8D0C2] bg-[#FAF8F4] text-[#1A1816] hover:bg-[#EFEAE0] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5" />
              {isAnimating ? 'Swarm Running...' : 'Replay Swarm'}
            </button>

            {selectedCase.hasStage2Escalation && (
              <button
                onClick={() => onSetStage(stage === 1 ? 2 : 1)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs ${
                  stage === 1
                    ? 'bg-[#B45309] text-white hover:bg-[#92400E]'
                    : 'bg-[#1A1816] text-[#F8F6F1] hover:bg-[#322E2A]'
                }`}
              >
                {stage === 1 ? (
                  <>
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Simulate Session 2: GRO Counter-Reply (DecisionGuard Reopen)
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset to Session 1 (TPA Denial Only)
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Stage 2 Alert Banner when active */}
        {selectedCase.hasStage2Escalation && stage === 2 && (
          <div className="mt-4 p-3.5 rounded-lg bg-[#FFFBEB] border border-[#FCD34D] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#92400E] uppercase tracking-wide font-mono-code">
                  Cross-Session Continuity Active — DecisionGuard Atomic Reopen Fired
                </p>
                <p className="text-xs text-[#78350F] mt-0.5 leading-relaxed">
                  {selectedCase.stage2Description}
                </p>
              </div>
            </div>
            <span className="shrink-0 px-2.5 py-1 rounded bg-[#FEF3C7] border border-[#F59E0B]/40 font-mono-code text-[11px] font-semibold text-[#92400E]">
              {reopenedCount} Decision Reopened → Superseded
            </span>
          </div>
        )}

        {/* Source Tamper Alert if user triggered SHA-256 drift */}
        {tamperCount > 0 && (
          <div className="mt-3 p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FCA5A5] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-[#991B1B] font-mono-code uppercase">
                  SHA-256 Source Drift Detected ({runState.measurement.staleness.stale_records.length}{' '}
                  stale record(s) · {runState.measurement.staleness.stale_reopen_candidates.length}{' '}
                  stale decision reopen candidate(s))
                </p>
                <p className="text-xs text-[#7F1D1D] mt-0.5">
                  A source corpus document was mutated after Blackboard ingestion. `bb_check`
                  immediately invalidated affected quotes instead of silently trusting stale state.
                </p>
              </div>
            </div>
            <button
              onClick={onResetTamper}
              className="px-3 py-1.5 rounded-md bg-[#991B1B] text-white text-xs font-medium hover:bg-[#7F1D1D] cursor-pointer"
            >
              Restore Original Corpus
            </button>
          </div>
        )}

        {/* Compact KPI Strip */}
        <div className="mt-4 pt-4 border-t border-[#EFEAE0] grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#ECE7DD]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#6B645A] font-medium">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#166534]" />
              Quote Provenance (`bb_check`)
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-lg font-bold font-mono-code text-[#1A1816]">
                {verifiedCount} verified
              </span>
              <span className="text-xs text-[#57534E]">+ {supportedCount} supported</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#ECE7DD]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#6B645A] font-medium">
              <Layers className="w-3.5 h-3.5 text-[#1A1816]" />
              Blackboard State (`events.jsonl`)
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-lg font-bold font-mono-code text-[#1A1816]">
                {runState.board.records.length} records
              </span>
              <span className="text-xs text-[#57534E]">rev {runState.board.revision}</span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#ECE7DD]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#6B645A] font-medium">
              <Cpu className="w-3.5 h-3.5 text-[#1A1816]" />
              Stateful Token Efficiency
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-lg font-bold font-mono-code text-[#166534]">
                -{tokenSavingsPct}%
              </span>
              <span className="text-xs text-[#57534E]">
                {(runState.tokensUsedStateful / 1000).toFixed(1)}k vs{' '}
                {(runState.tokensWouldUseStateless / 1000).toFixed(1)}k
              </span>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[#FAF8F4] border border-[#ECE7DD]">
            <div className="flex items-center gap-1.5 text-[11px] text-[#6B645A] font-medium">
              <Coins className="w-3.5 h-3.5 text-[#1A1816]" />
              Runtime API Cost
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-lg font-bold font-mono-code text-[#1A1816]">$0.00</span>
              <span className="text-xs text-[#57534E]">deterministic (optional BYOK)</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
