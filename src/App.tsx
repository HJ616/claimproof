import React, { useEffect, useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { Header, ActiveTab } from './components/Header';
import { SwarmRunner } from './components/SwarmRunner';
import { VisualVerdict } from './components/VisualVerdict';
import { BlackboardInspector } from './components/BlackboardInspector';
import { SourceViewer } from './components/SourceViewer';
import { GraphView } from './components/GraphView';
import { RebuttalExport } from './components/RebuttalExport';
import { CustomUpload } from './components/CustomUpload';
import { BenchmarkTab } from './components/BenchmarkTab';
import { INSURANCE_CASES } from './engine/cases';
import { buildCorpusMap, runCasePackSwarm } from './engine/swarm';
import { BlackboardEngine } from './engine/blackboard';
import { BlackboardEvent, BlackboardRecord, SwarmRunState } from './engine/types';

interface LiveDisputeOp {
  recordId: string;
  reason: string;
  key: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('audit');
  const [selectedCaseId, setSelectedCaseId] = useState<string>(INSURANCE_CASES[0].id);
  const [stage, setStage] = useState<1 | 2>(1);
  const [tamperedByCase, setTamperedByCase] = useState<Record<string, Record<string, string>>>({});
  const [liveDisputesByKey, setLiveDisputesByKey] = useState<Record<string, LiveDisputeOp[]>>({});
  const [importedEvents, setImportedEvents] = useState<BlackboardEvent[] | null>(null);
  const [importedBoardName, setImportedBoardName] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const [viewRevision, setViewRevision] = useState<number>(999);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [activeDocId, setActiveDocId] = useState<string>(INSURANCE_CASES[0].documents[0].id);

  const selectedCase = useMemo(
    () => INSURANCE_CASES.find((c) => c.id === selectedCaseId) ?? INSURANCE_CASES[0],
    [selectedCaseId]
  );

  const tamperedOverrides = tamperedByCase[selectedCase.id] ?? {};
  const disputeBucketKey = importedBoardName ? `import:${importedBoardName}` : `${selectedCase.id}:s${stage}`;
  const activeDisputes = liveDisputesByKey[disputeBucketKey] ?? [];

  const corpusMap = useMemo(
    () => buildCorpusMap(selectedCase.documents, stage >= 2, tamperedOverrides),
    [selectedCase.documents, stage, tamperedOverrides]
  );

  const fullRunState = useMemo<SwarmRunState>(() => {
    const baseState = runCasePackSwarm(selectedCase, stage, tamperedOverrides);
    const seedEvents = importedEvents ?? baseState.events;

    if (!importedEvents && activeDisputes.length === 0) {
      return baseState;
    }

    const engine = BlackboardEngine.fromEvents(seedEvents);
    const boardId = engine.getBoard().id;
    for (const op of activeDisputes) {
      try {
        engine.bb_record({
          blackboard_id: boardId,
          idempotency_key: op.key,
          action: 'dispute',
          record_id: op.recordId,
          content: op.reason,
          closure_basis: [op.recordId],
          agent_role: 'InteractiveUser (DecisionGuard)',
          session_stage: stage,
        });
      } catch {
        // Ignore stale dispute if record not present after switch
      }
    }

    const board = engine.getBoard();
    const events = engine.getEvents();
    const measurement = BlackboardEngine.bb_check(board, corpusMap);
    const links = BlackboardEngine.bb_links(board);
    const packet = BlackboardEngine.bb_packet(board);

    return {
      ...baseState,
      caseId: board.id,
      board,
      events,
      measurement,
      links,
      packet,
    };
  }, [selectedCase, stage, tamperedOverrides, importedEvents, activeDisputes, corpusMap]);

  const maxRevision = fullRunState.board.revision;
  const clampedRevision = Math.min(viewRevision, maxRevision);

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

  useEffect(() => {
    setViewRevision(fullRunState.board.revision);
    const firstObs = fullRunState.board.records.find((r) => r.provenance.source_id);
    if (firstObs) {
      setSelectedRecordId(firstObs.id);
      if (corpusMap[firstObs.provenance.source_id] !== undefined) {
        setActiveDocId(firstObs.provenance.source_id);
      }
    } else {
      setSelectedRecordId(null);
      setActiveDocId(selectedCase.documents[0].id);
    }
  }, [selectedCase.id, stage, importedBoardName, fullRunState.board.revision]);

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
    setImportedEvents(null);
    setImportedBoardName(null);
    setImportError(null);
    setSelectedCaseId(caseId);
    setStage(1);
  };

  const handleSetStage = (nextStage: 1 | 2) => {
    setIsAnimating(false);
    setImportedEvents(null);
    setImportedBoardName(null);
    setStage(nextStage);
    if (nextStage === 2) {
      toast.warning('Session 2 loaded — DecisionGuard auto-reopened prior verdict');
    } else {
      toast.info('Reset to Session 1 (initial TPA denial)');
    }
  };

  const handleReplayAnimation = () => {
    setViewRevision(1);
    setIsAnimating(true);
  };

  const handleSelectRecord = (rec: BlackboardRecord) => {
    setSelectedRecordId(rec.id);
    if (rec.provenance.source_id && corpusMap[rec.provenance.source_id] !== undefined) {
      setActiveDocId(rec.provenance.source_id);
    }
  };

  const handleLiveDispute = (recordId: string, reason: string) => {
    const key = `live-dispute-${recordId}-${Date.now()}`;
    setLiveDisputesByKey((prev) => ({
      ...prev,
      [disputeBucketKey]: [...(prev[disputeBucketKey] ?? []), { recordId, reason, key }],
    }));
    toast.warning(`Disputed ${recordId} — DecisionGuard checked downstream verdicts`);
  };

  const handleResetLiveDisputes = () => {
    setLiveDisputesByKey((prev) => ({
      ...prev,
      [disputeBucketKey]: [],
    }));
    toast.info('Cleared interactive disputes');
  };

  const handleImportJsonl = (rawText: string, filename: string) => {
    try {
      const parsed = BlackboardEngine.parseEventsJsonl(rawText);
      setImportError(null);
      setImportedEvents(parsed);
      setImportedBoardName(filename);
      setIsAnimating(false);
      toast.success(`Imported ${parsed.length} events from ${filename}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to parse events.jsonl file.';
      setImportError(msg);
      toast.error(`Import failed: ${msg}`);
    }
  };

  const handleClearImport = () => {
    setImportedEvents(null);
    setImportedBoardName(null);
    setImportError(null);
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
    toast.error(`Source mutated (${docId}) — SHA-256 drift detected!`);
  };

  const handleRestoreDoc = (docId: string) => {
    setTamperedByCase((prev) => {
      const nextCaseMap = { ...(prev[selectedCase.id] ?? {}) };
      delete nextCaseMap[docId];
      return { ...prev, [selectedCase.id]: nextCaseMap };
    });
    toast.success(`Restored original ${docId} — SHA-256 hash verified`);
  };

  const handleResetAllTamper = () => {
    setTamperedByCase((prev) => ({ ...prev, [selectedCase.id]: {} }));
    toast.success('All source files restored to original SHA-256 hashes');
  };

  const selectedRecord = useMemo(
    () => displayedRunState.board.records.find((r) => r.id === selectedRecordId) ?? null,
    [displayedRunState.board.records, selectedRecordId]
  );

  return (
    <div className="min-h-screen flex flex-col">
      <Toaster position="bottom-right" richColors />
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
          <>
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
            <VisualVerdict
              casePack={selectedCase}
              runState={displayedRunState}
              stage={stage}
              onSetStage={handleSetStage}
              onJumpToRecord={(recId) => {
                const found = displayedRunState.board.records.find((r) => r.id === recId);
                if (found) {
                  handleSelectRecord(found);
                  setActiveTab('audit');
                  toast.success(`Jumped to verified quote for ${recId}`);
                }
              }}
              onGoToAppeal={() => setActiveTab('rebuttal')}
            />
          </>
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
              onLiveDispute={handleLiveDispute}
              liveDisputeCount={activeDisputes.length}
              onResetLiveDisputes={handleResetLiveDisputes}
              onImportJsonl={handleImportJsonl}
              importedBoardName={importedBoardName}
              onClearImport={handleClearImport}
              importError={importError}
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
