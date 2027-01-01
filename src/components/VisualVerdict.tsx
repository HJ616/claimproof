import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle2,
  XCircle,
  ArrowRight,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Scale,
  RotateCcw,
} from 'lucide-react';
import { InsuranceCasePack, SwarmRunState } from '../engine/types';

interface VisualComparisonItem {
  id: string;
  title: string;
  insurerSaid: string;
  verifiedProof: string;
  targetRecordId: string;
  stage: 1 | 2;
}

const CASE_VISUAL_CARDS: Record<string, VisualComparisonItem[]> = {
  'case1-cardiac-moratorium': [
    {
      id: 'v1',
      title: '60-Month Moratorium Rule',
      insurerSaid: '"Only 28 months — short of 8-yr (96m) limit"',
      verifiedProof: '64 continuous months (36m ported + 28m) beats IRDAI 60m cap',
      targetRecordId: 'rec_001',
      stage: 1,
    },
    {
      id: 'v2',
      title: 'Mandatory Committee Rule',
      insurerSaid: '"Closed unilaterally by TPA desk officer"',
      verifiedProof: 'IRDAI bans any rejection without Claims Review Committee',
      targetRecordId: 'rec_005',
      stage: 1,
    },
    {
      id: 'v3',
      title: 'Already Disclosed on Form',
      insurerSaid: '"Concealed 2022 hypertension at inception"',
      verifiedProof: '134/86 mmHg reading explicitly declared on Proposal Q14(b)',
      targetRecordId: 'rec_002',
      stage: 1,
    },
    {
      id: 'v4',
      title: 'Session 2: Fraud Pivot Refuted',
      insurerSaid: '"OK 64m passed... so we call it FRAUD!"',
      verifiedProof: 'DecisionGuard reopened rec_012 -> Q14(b) disproves fraud',
      targetRecordId: 'rec_014',
      stage: 2,
    },
  ],
  'case2-ped-proportionate': [
    {
      id: 'v2-1',
      title: '36-Month Waiting Cap',
      insurerSaid: '"48-month waiting period penalty (₹52K cut)"',
      verifiedProof: '39 months tenure clears IRDAI May 2024 36-month ceiling',
      targetRecordId: 'rec_003',
      stage: 1,
    },
    {
      id: 'v2-2',
      title: 'Exempt Pharmacy & Scans',
      insurerSaid: '"Flat 33.3% deduction across ENTIRE bill"',
      verifiedProof: 'Clause 3.2 exempts MRP pharmacy & diagnostics from cuts',
      targetRecordId: 'rec_001',
      stage: 1,
    },
    {
      id: 'v2-3',
      title: 'Session 2: Partial Top-Up',
      insurerSaid: '"Paid ₹52K back, keeping ₹96.5K pharmacy cut"',
      verifiedProof: 'DecisionGuard reopened ₹1.49L claim -> focused ₹96.5K appeal',
      targetRecordId: 'rec_008',
      stage: 2,
    },
  ],
  'case3-cashless-tat-consumables': [
    {
      id: 'v3-1',
      title: 'Paid Consumables Rider',
      insurerSaid: '"₹38.4K consumables excluded (Annexure-II)"',
      verifiedProof: 'Endorsement R-04 paid rider overrides Annexure-II exclusions',
      targetRecordId: 'rec_001',
      stage: 1,
    },
    {
      id: 'v3-2',
      title: '3-Hour Discharge TAT Law',
      insurerSaid: '"₹24K extra room day not medically needed"',
      verifiedProof: 'Insurer delayed approval 9h 15m (IRDAI max = 3h -> insurer pays)',
      targetRecordId: 'rec_003',
      stage: 1,
    },
  ],
};

interface VisualVerdictProps {
  casePack: InsuranceCasePack;
  runState: SwarmRunState;
  stage: 1 | 2;
  onSetStage: (stage: 1 | 2) => void;
  onJumpToRecord: (recordId: string) => void;
  onGoToAppeal: () => void;
}

export const VisualVerdict: React.FC<VisualVerdictProps> = ({
  casePack,
  runState,
  stage,
  onSetStage,
  onJumpToRecord,
  onGoToAppeal,
}) => {
  const cards = (CASE_VISUAL_CARDS[casePack.id] ?? []).filter((c) => c.stage <= stage);
  const obsRecords = runState.board.records.filter((r) => r.type === 'observation');
  const verifiedObs = obsRecords.filter(
    (r) => runState.measurement.groundings[r.id]?.grounding === 'verified'
  ).length;
  const verifyPct = obsRecords.length > 0 ? Math.round((verifiedObs / obsRecords.length) * 100) : 100;
  const isDrifted = runState.measurement.staleness.stale_records.length > 0;
  const reopenedCount = runState.links.reopened_decisions.length;

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - verifyPct / 100);

  return (
    <motion.section
      key={`${casePack.id}-verdict`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: 'easeOut' }}
      className="bg-white border border-[#E5DFD3] rounded-xl p-4 sm:p-5 shadow-xs space-y-4"
    >
      {/* Top Row: Plain-English Verdict + Visual SVG Gauge + 3-Step Interactive Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* Circular Verification Ring */}
          <div className="relative w-16 h-16 shrink-0">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke="#EFEAE0"
                strokeWidth="6"
              />
              <motion.circle
                cx="32"
                cy="32"
                r={radius}
                fill="none"
                stroke={isDrifted ? '#DC2626' : '#16A34A'}
                strokeWidth="6"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`font-mono-code text-xs font-bold ${
                  isDrifted ? 'text-[#B91C1C]' : 'text-[#166534]'
                }`}
              >
                {verifyPct}%
              </span>
              <span className="text-[8px] font-mono-code uppercase text-[#6B645A]">
                {isDrifted ? 'DRIFT' : 'QUOTES'}
              </span>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono-code font-semibold ${
                  isDrifted
                    ? 'bg-[#FEE2E2] text-[#991B1B]'
                    : 'bg-[#DCFCE7] text-[#166534]'
                }`}
              >
                {isDrifted ? (
                  <ShieldAlert className="w-3.5 h-3.5" />
                ) : (
                  <ShieldCheck className="w-3.5 h-3.5" />
                )}
                {isDrifted ? 'SOURCE FILE TAMPERED' : 'UNLAWFUL REJECTION PROVEN'}
              </span>
              <span className="text-xs font-mono-code text-[#6B645A]">
                ₹{(casePack.disallowedAmountINR / 100000).toFixed(2)} Lakh Recoverable
              </span>
              <AnimatePresence>
                {reopenedCount > 0 && (
                  <motion.span
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.85, opacity: 0 }}
                    className="px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#92400E] text-[11px] font-mono-code font-semibold"
                  >
                    {reopenedCount} Decision Auto-Reopened
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <h2 className="font-serif-display text-2xl sm:text-3xl text-[#1A1816] mt-0.5 leading-tight">
              {casePack.title}
            </h2>
          </div>
        </div>

        {/* Visual 3-Step Interactive Action Pills */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {casePack.hasStage2Escalation && (
            <motion.button
              whileTap={{ scale: 0.97 }}
              onClick={() => onSetStage(stage === 1 ? 2 : 1)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                stage === 1
                  ? 'bg-[#B45309] text-white hover:bg-[#92400E] shadow-xs'
                  : 'bg-[#EFEAE0] text-[#1A1816] hover:bg-[#E2DACB]'
              }`}
            >
              {stage === 1 ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Step 2: Watch Insurer Fight Back
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" /> Back to Stage 1
                </>
              )}
            </motion.button>
          )}

          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={onGoToAppeal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1816] text-[#F8F6F1] text-xs font-semibold hover:bg-[#322E2A] cursor-pointer"
          >
            <Scale className="w-3.5 h-3.5" />
            Step 3: Get Appeal Letter
          </motion.button>
        </div>
      </div>

      {/* Case-Specific Visual Meter (Animated Bars!) */}
      {casePack.id === 'case1-cardiac-moratorium' && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#ECE7DD] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1A1816]">
              Visual Coverage Meter: Why the Insurer&apos;s Moratorium Excuse Fails
            </span>
            <span className="font-mono-code text-[11px] text-[#166534] font-semibold">
              64 months &gt; 60m IRDAI Legal Limit (+4m clear!)
            </span>
          </div>
          <div className="relative pt-1 pb-5">
            <div className="h-6 rounded-lg bg-[#E5DFD3] overflow-hidden flex text-[10px] font-mono-code font-semibold text-white">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '37.5%' }}
                transition={{ duration: 0.5, ease: 'easeOut' }}
                className="bg-[#334155] flex items-center justify-center px-1 truncate"
                title="36 months ported from National Shield Assurance"
              >
                36m Ported (Old Insurer)
              </motion.div>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '29.2%' }}
                transition={{ duration: 0.5, delay: 0.15, ease: 'easeOut' }}
                className="bg-[#166534] flex items-center justify-center px-1 truncate"
                title="28 months with ApexCare"
              >
                28m ApexCare
              </motion.div>
              <div className="flex-1 flex items-center justify-end pr-2 text-[#6B645A]">
                Legacy 96m (Invalid)
              </div>
            </div>
            <div
              className="absolute top-0 bottom-0 flex flex-col items-center pointer-events-none"
              style={{ left: '62.5%' }}
            >
              <div className="w-0.5 h-8 bg-[#DC2626]" />
              <span className="text-[10px] font-mono-code font-bold text-[#B91C1C] bg-[#FEF2F2] px-1.5 rounded border border-[#FCA5A5] whitespace-nowrap -translate-x-1/2">
                60m IRDAI Cap
              </span>
            </div>
          </div>
        </div>
      )}

      {casePack.id === 'case2-ped-proportionate' && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#ECE7DD] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1A1816]">
              Visual ₹3.12L Bill Breakdown: Legal Payout vs. Illegal Cuts
            </span>
            <span className="font-mono-code text-[11px] text-[#166534] font-semibold">
              39m Tenure &gt; 36m IRDAI PED Cap
            </span>
          </div>
          <div className="h-6 rounded-lg bg-[#E5DFD3] overflow-hidden flex text-[10px] font-mono-code font-semibold text-white">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '52.4%' }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="bg-[#166534] flex items-center justify-center px-1 truncate"
            >
              ₹1.63L Paid
            </motion.div>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '16.7%' }}
              transition={{ duration: 0.45, delay: 0.12, ease: 'easeOut' }}
              className={`${stage === 2 ? 'bg-[#0284C7]' : 'bg-[#D97706]'} flex items-center justify-center px-1 truncate`}
            >
              {stage === 2 ? '₹52K Topped Up' : '₹52K PED Cut'}
            </motion.div>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '30.9%' }}
              transition={{ duration: 0.45, delay: 0.24, ease: 'easeOut' }}
              className="bg-[#B91C1C] flex items-center justify-center px-1 truncate"
            >
              ₹96.5K Exempt Pharmacy Cut
            </motion.div>
          </div>
        </div>
      )}

      {casePack.id === 'case3-cashless-tat-consumables' && (
        <div className="p-3.5 rounded-xl bg-[#FAF8F4] border border-[#ECE7DD] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#1A1816]">
              Visual Cashless Discharge Delay Clock: 3-Hour Legal Max vs. 9h 15m Actual
            </span>
            <span className="font-mono-code text-[11px] text-[#B91C1C] font-semibold">
              +6h 15m Over Legal Limit → Insurer Must Pay Extra Day
            </span>
          </div>
          <div className="h-6 rounded-lg bg-[#E5DFD3] overflow-hidden flex text-[10px] font-mono-code font-semibold text-white">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '32.4%' }}
              transition={{ duration: 0.45, ease: 'easeOut' }}
              className="bg-[#166534] flex items-center justify-center px-1 truncate"
            >
              0–3h Legal Window
            </motion.div>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '67.6%' }}
              transition={{ duration: 0.55, delay: 0.14, ease: 'easeOut' }}
              className="bg-[#B91C1C] flex items-center justify-center px-1 truncate"
            >
              +6h 15m Unlawful Insurer Delay (11:10 AM → 8:25 PM)
            </motion.div>
          </div>
        </div>
      )}

      {/* Visual VS Cards: Insurer Said ❌ vs Verified Proof ✅ */}
      <div
        className={`grid grid-cols-1 gap-3 ${
          cards.length >= 4
            ? 'md:grid-cols-2 xl:grid-cols-4'
            : cards.length === 2
            ? 'md:grid-cols-2'
            : 'md:grid-cols-3'
        }`}
      >
        <AnimatePresence mode="popLayout">
          {cards.map((card, idx) => (
            <motion.button
              key={card.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.25, delay: idx * 0.04 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.985 }}
              onClick={() => onJumpToRecord(card.targetRecordId)}
              className={`text-left p-3 rounded-xl border transition-colors cursor-pointer group ${
                card.stage === 2
                  ? 'bg-[#FFFBEB] border-[#F59E0B] hover:border-[#B45309]'
                  : 'bg-[#FAF8F4] border-[#E5DFD3] hover:border-[#1A1816]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-2">
                <span className="text-xs font-bold text-[#1A1816]">{card.title}</span>
                <span className="text-[10px] font-mono-code text-[#6B645A] group-hover:text-[#1A1816] flex items-center gap-0.5">
                  Proof <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex items-start gap-1.5 text-[#991B1B] bg-[#FEF2F2] px-2 py-1 rounded">
                  <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{card.insurerSaid}</span>
                </div>
                <div className="flex items-start gap-1.5 text-[#166534] bg-[#F0FDF4] px-2 py-1 rounded">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{card.verifiedProof}</span>
                </div>
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>
    </motion.section>
  );
};
