import React from 'react';
import {
  ShieldCheck,
  FileSearch,
  GitBranch,
  Scale,
  UploadCloud,
  BarChart3,
  ExternalLink,
} from 'lucide-react';

export type ActiveTab = 'audit' | 'graph' | 'rebuttal' | 'custom' | 'benchmark';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  groundingStatus: string;
  revision: number;
  reopenedCount: number;
  staleCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  groundingStatus,
  revision,
  reopenedCount,
  staleCount,
}) => {
  const tabs: { id: ActiveTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    { id: 'audit', label: '1. Case Audit', icon: <FileSearch className="w-4 h-4" /> },
    {
      id: 'graph',
      label: '2. Proof Map',
      icon: <GitBranch className="w-4 h-4" />,
      badge: reopenedCount > 0 ? `${reopenedCount} reopened` : undefined,
    },
    { id: 'rebuttal', label: '3. Appeal Letter & Export', icon: <Scale className="w-4 h-4" /> },
    { id: 'custom', label: 'Upload Your PDF', icon: <UploadCloud className="w-4 h-4" /> },
    { id: 'benchmark', label: 'Irys Benchmark & Grader', icon: <BarChart3 className="w-4 h-4" /> },
  ];

  const statusTone =
    staleCount > 0 || groundingStatus === 'failed'
      ? 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]'
      : groundingStatus === 'verified' || groundingStatus === 'supported'
      ? 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]'
      : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]';

  const statusLabel =
    staleCount > 0
      ? `Tamper Alert (${staleCount} stale)`
      : groundingStatus === 'verified' || groundingStatus === 'supported'
      ? 'All Quotes Verified'
      : `Grounding: ${groundingStatus}`;

  return (
    <header className="sticky top-0 z-30 border-b border-[#E5DFD3] bg-[#F8F6F1]/95 backdrop-blur no-print">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#1A1816] text-[#F8F6F1] flex items-center justify-center shadow-sm">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-serif-display text-2xl tracking-tight leading-none text-[#1A1816]">
                ClaimProof
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono-code uppercase tracking-wider rounded bg-[#EFEAE0] text-[#57534E] border border-[#E2DACB]">
                Irys Blackboard v3
              </span>
            </div>
            <p className="text-xs text-[#6B645A]">
              Prove unlawful health insurance denials with verified quotes · $0 Offline
            </p>
          </div>
        </div>

        {/* Clean Status Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className={`px-2.5 py-1 rounded-full text-xs font-mono-code font-medium border ${statusTone}`}
          >
            {statusLabel}
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-mono-code bg-[#EFEAE0] text-[#1A1816] border border-[#E2DACB]">
            rev {revision}
          </span>
          <a
            href="https://github.com/HJ616/claimproof"
            target="_blank"
            rel="noreferrer"
            className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-[#57534E] hover:text-[#1A1816] border border-[#E2DACB] bg-white transition-colors"
          >
            GitHub <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto border-t border-[#ECE7DD]">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex items-center gap-2 px-3.5 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'text-[#1A1816] border-b-2 border-[#1A1816]'
                  : 'text-[#6B645A] hover:text-[#1A1816] border-b-2 border-transparent'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="px-1.5 py-0.5 text-[10px] font-mono-code rounded bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </header>
  );
};
