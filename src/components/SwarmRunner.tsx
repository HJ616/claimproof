import React from 'react';
import { Play, AlertTriangle, RotateCcw } from 'lucide-react';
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
  return (
    <section className="space-y-3">
      {/* Compact Visual Case Switcher */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {cases.map((c, idx) => {
          const active = c.id === selectedCase.id;
          return (
            <button
              key={c.id}
              onClick={() => onSelectCase(c.id)}
              className={`text-left px-4 py-3 rounded-xl border transition-all cursor-pointer ${
                active
                  ? 'bg-[#1A1816] text-[#F8F6F1] border-[#1A1816] shadow-sm'
                  : 'bg-white text-[#1A1816] border-[#E5DFD3] hover:border-[#A89E8E]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-mono-code font-semibold px-2 py-0.5 rounded ${
                    active ? 'bg-white/15 text-[#F8F6F1]' : 'bg-[#F3EFE6] text-[#57534E]'
                  }`}
                >
                  Case {idx + 1} · ₹{(c.disallowedAmountINR / 100000).toFixed(2)}L
                </span>
                {c.hasStage2Escalation && (
                  <span
                    className={`text-[10px] font-mono-code px-1.5 py-0.5 rounded ${
                      active
                        ? 'bg-[#F59E0B]/25 text-[#FDE68A]'
                        : 'bg-[#FEF3C7] text-[#92400E]'
                    }`}
                  >
                    2-Round Battle
                  </span>
                )}
              </div>
              <div className="font-semibold text-sm mt-1.5 leading-snug">{c.shortTitle}</div>
              <div
                className={`text-[11px] mt-0.5 ${active ? 'text-[#CFC8BC]' : 'text-[#6B645A]'}`}
              >
                {c.policyholder} · {c.insurer.split(' ')[0]}
              </div>
            </button>
          );
        })}
      </div>

      {/* Compact Status Alerts (Only shown when Stage 2 or Tamper is active!) */}
      {selectedCase.hasStage2Escalation && stage === 2 && (
        <div className="px-4 py-3 rounded-xl bg-[#FFFBEB] border border-[#F59E0B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#92400E]">
            <AlertTriangle className="w-4 h-4 shrink-0 text-[#B45309]" />
            <span>
              <strong>Session 2 Active:</strong> Insurer conceded the waiting period &amp; shifted
              grounds → <strong>DecisionGuard</strong> auto-reopened the old decision (
              <code className="font-mono-code">{runState.links.reopened_decisions.join(', ')}</code>
              ) without discarding verified facts.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onReplayAnimation}
              disabled={isAnimating}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-[#FCD34D] text-[11px] font-semibold text-[#92400E] hover:bg-[#FEF3C7] cursor-pointer"
            >
              <Play className="w-3 h-3" /> {isAnimating ? 'Replaying...' : 'Watch Replay'}
            </button>
            <button
              onClick={() => onSetStage(1)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#92400E] text-white text-[11px] font-semibold hover:bg-[#78350F] cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Stage 1
            </button>
          </div>
        </div>
      )}

      {tamperCount > 0 && (
        <div className="px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#EF4444] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-[#991B1B]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              <strong>Anti-Tamper Triggered:</strong> SHA-256 hash changed!{' '}
              <strong>{runState.measurement.staleness.stale_records.length}</strong> quote(s)
              invalidated &amp;{' '}
              <strong>{runState.measurement.staleness.stale_reopen_candidates.length}</strong>{' '}
              decision flagged stale.
            </span>
          </div>
          <button
            onClick={onResetTamper}
            className="px-3 py-1 rounded-md bg-[#991B1B] text-white text-xs font-semibold hover:bg-[#7F1D1D] cursor-pointer"
          >
            Restore File
          </button>
        </div>
      )}
    </section>
  );
};
