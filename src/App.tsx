import React, { useEffect, useMemo, useState } from 'react';
import { Header, ActiveTab } from './components/Header';
import { SwarmRunner } from './components/SwarmRunner';
import { BlackboardInspector } from './components/BlackboardInspector';
import { SourceViewer } from './components/SourceViewer';
import { GraphView } from './components/GraphView';
import { RebuttalExport } from './components/RebuttalExport';
import { CustomUpload } from './components/CustomUpload';
import { BenchmarkTab } from './components/BenchmarkTab';
import { INSURANCE_CASES } from './engine/cases';
import { buildCorpusMap, runCasePackSwarm } from './engine/swarm';
import { BlackboardEngine } from './engine/blackboard';
import { BlackboardRecord } from './engine/types';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('audit');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(INSURANCE_CASES[0].id);
  const [stage, setStage] = useState<1 | 2>(1);
  const [tamperedByCase, setTamperedByCase] = useState<Record<string, Record<string, string>>>({});
  const [viewRevision, setViewRevision] = useState<number>(999);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [activeDocId, setActiveDocId] = useState<string>(INSURANCE_CASES[0].documents[0].id);

  const selectedCase = useMemo(
    () => INSURANCE_CASES.find((c) => c.id === selectedCaseId) ?? INSURANCE_CASES[0],
    [selectedCaseId]
  );

  const tamperedOverrides = tamperedByCase[selectedCase.id] ?? {};

  const fullRunState = useMemo(
    () => runCasePackSwarm(selectedCase, stage, tamperedOverrides),
    [selectedCase, stage, tamperedOverrides]
  );

  const maxRevision = fullRunState.board.revision;
  const clampedRevision = Math.min(viewRevision, maxRevision);

  const corpusMap = useMemo(
    () => buildCorpusMap(selectedCase.documents, stage >= 2, tamperedOverrides),
    [selectedCase.documents, stage, tamperedOverrides]
  );

  // Replayed board snapshot at clampedRevision (for time-travel scrubbing & replay animation!)
  const displayedRunState = useMemo(() => {
    if (clampedRevision >= maxRevision) return fullRunState;
    const replayed = BlackboardEngine.replayToRevision(fullRunState.events, clampedRevision);
    if (!replayed) return fullRunState;
    const measurement = BlackboardEngine.bb_check(replayed, corpusMap);
    const links = BlackboardEngine.bb_links(replayed);
    const packet = BlackboardEngine.bb_packet(replayed);
    return {
      ...fullRunState,
      board: replayed,
      measurement,
      links,
      packet,
    };
  }, [fullRunState, clampedRevision, maxRevision, corpusMap]);

  // Keep viewRevision snapped to latest when switching case or stage
  useEffect(() => {
    setViewRevision(fullRunState.board.revision);
    const firstObs = fullRunState.board.records.find((r) => r.provenance.source_id);
    if (firstObs) {
      setSelectedRecordId(firstObs.id);
      setActiveDocId(firstObs.provenance.source_id);
    } else {
      setSelectedRecordId(null);
      setActiveDocId(selectedCase.documents[0].id);
    }
  }, [selectedCase.id, stage, fullRunState.board.revision]);

  // Replay animation stepping revision 1 -> maxRevision
  useEffect(() => {
    if (!isAnimating) return;
    if (clampedRevision >= maxRevision) {
      setIsAnimating(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setViewRevision((prev) => Math.min(maxRevision, prev + 1));
    }, 240);
    return () => window.clearTimeout(timer);
  }, [isAnimating, clampedRevision, maxRevision]);

  const handleSelectCase = (caseId: string) => {
    setIsAnimating(false);
    setSelectedCaseId(caseId);
    setStage(1);
  };

  const handleSetStage = (nextStage: 1 | 2) => {
    setIsAnimating(false);
    setStage(nextStage);
  };

  const handleReplayAnimation = () => {
    setViewRevision(1);
    setIsAnimating(true);
  };

  const handleSelectRecord = (rec: BlackboardRecord) => {
    setSelectedRecordId(rec.id);
    if (rec.provenance.source_id) {
      setActiveDocId(rec.provenance.source_id);
    }
  };

  const handleSimulateTamper = (docId: string) => {
    const doc = selectedCase.documents.find((d) => d.id === docId);
    if (!doc) return;
    const mutated =
      doc.content +
      '\n\n[SIMULATED POST-AUDIT TAMPER: Insurer retroactively altered clause wording after initial Blackboard ingestion.]';
    setTamperedByCase((prev) => ({
      ...prev,
      [selectedCase.id]: {
        ...(prev[selectedCase.id] ?? {}),
        [docId]: mutated,
      },
    }));
  };

  const handleRestoreDoc = (docId: string) => {
    setTamperedByCase((prev) => {
      const nextCaseMap = { ...(prev[selectedCase.id] ?? {}) };
      delete nextCaseMap[docId];
      return { ...prev, [selectedCase.id]: nextCaseMap };
    });
  };

  const handleResetAllTamper = () => {
    setTamperedByCase((prev) => ({ ...prev, [selectedCase.id]: {} }));
  };

  const selectedRecord = useMemo(
    () => displayedRunState.board.records.find((r) => r.id === selectedRecordId) ?? null,
    [displayedRunState.board.records, selectedRecordId]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        groundingStatus={displayedRunState.measurement.summary.grounding_status}
        revision={displayedRunState.board.revision}
        reopenedCount={displayedRunState.links.reopened_decisions.length}
        staleCount={displayedRunState.measurement.staleness.stale_records.length}
      />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {(activeTab === 'audit' || activeTab === 'graph' || activeTab === 'rebuttal') && (
          <SwarmRunner
            cases={INSURANCE_CASES}
            selectedCase={selectedCase}
            onSelectCase={handleSelectCase}
            stage={stage}
            onSetStage={handleSetStage}
            runState={displayedRunState}
            isAnimating={isAnimating}
            onReplayAnimation={handleReplayAnimation}
            tamperCount={Object.keys(tamperedOverrides).length}
            onResetTamper={handleResetAllTamper}
          />
        )}

        {activeTab === 'audit' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
            <BlackboardInspector
              board={displayedRunState.board}
              events={fullRunState.events}
              measurement={displayedRunState.measurement}
              links={displayedRunState.links}
              maxRevision={maxRevision}
              viewRevision={clampedRevision}
              onChangeRevision={(rev) => {
                setIsAnimating(false);
                setViewRevision(rev);
              }}
              selectedRecordId={selectedRecordId}
              onSelectRecord={handleSelectRecord}
            />

            <SourceViewer
              documents={selectedCase.documents}
              stage={stage}
              activeDocId={activeDocId}
              onSelectDoc={setActiveDocId}
              selectedRecord={selectedRecord}
              measurement={displayedRunState.measurement}
              tamperedOverrides={tamperedOverrides}
              onSimulateTamper={handleSimulateTamper}
              onRestoreDoc={handleRestoreDoc}
            />
          </div>
        )}

        {activeTab === 'graph' && (
          <GraphView
            board={displayedRunState.board}
            measurement={displayedRunState.measurement}
            selectedRecordId={selectedRecordId}
            onSelectRecord={(rec) => {
              handleSelectRecord(rec);
            }}
          />
        )}

        {activeTab === 'rebuttal' && (
          <RebuttalExport
            casePack={selectedCase}
            runState={displayedRunState}
            corpusMap={corpusMap}
          />
        )}

        {activeTab === 'custom' && <CustomUpload />}

        {activeTab === 'benchmark' && <BenchmarkTab />}
      </main>

      <footer className="border-t border-[#E5DFD3] bg-[#F3EFE6]/70 py-4 px-4 sm:px-6 text-xs text-[#6B645A] no-print">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong>ClaimProof</strong> · Built for <strong>IRYS Presents Prove &amp; Build</strong>{' '}
            (Challenge 02: Built on Stateful Swarms) · MIT License
          </span>
          <span className="font-mono-code text-[11px]">
            Zero-API-Cost · @iqidis/blackboard-mcp v3 schema · IRDAI Master Circular (29 May 2024)
          </span>
        </div>
      </footer>
    </div>
  );
}
