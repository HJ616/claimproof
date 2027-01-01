#!/usr/bin/env node
// ClaimProof CLI — runs stateful IRDAI insurance denial audits and writes wire-compatible
// .blackboard/<case-id>/events.jsonl, state.json, and exports/ directly readable by @iqidis/blackboard-mcp.

import fs from 'node:fs';
import path from 'node:path';
import { INSURANCE_CASES } from '../src/engine/cases.js';
import { buildCorpusMap, runCasePackSwarm } from '../src/engine/swarm.js';
import { BlackboardEngine } from '../src/engine/blackboard.js';
import { generateOmbudsmanRebuttal } from '../src/engine/rebuttal.js';

function parseArgs(argv: string[]) {
  const args = { caseId: INSURANCE_CASES[0].id, stage: 2 as 1 | 2, outDir: process.cwd(), list: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list' || a === '-l') args.list = true;
    else if (a === '--case' && argv[i + 1]) args.caseId = argv[++i];
    else if (a === '--stage' && argv[i + 1]) {
      const s = Number(argv[++i]);
      args.stage = s === 1 ? 1 : 2;
    } else if (a === '--out' && argv[i + 1]) args.outDir = path.resolve(argv[++i]);
  }
  return args;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.list) {
    console.log('Available ClaimProof Case Packs:');
    for (const c of INSURANCE_CASES) {
      console.log(`  - ${c.id} | ${c.title} (Disputed: ₹${c.disallowedAmountINR.toLocaleString('en-IN')})`);
    }
    return;
  }

  const casePack = INSURANCE_CASES.find((c) => c.id === opts.caseId);
  if (!casePack) {
    console.error(`Unknown case "${opts.caseId}". Run with --list to view available cases.`);
    process.exit(1);
  }

  const effectiveStage: 1 | 2 = casePack.hasStage2Escalation ? opts.stage : 1;
  const runState = runCasePackSwarm(casePack, effectiveStage);
  const corpusMap = buildCorpusMap(casePack.documents, effectiveStage >= 2);
  const artifacts = BlackboardEngine.bb_export(
    runState.board,
    runState.events,
    corpusMap,
    `${casePack.id}.html`
  );
  const rebuttal = generateOmbudsmanRebuttal(casePack, runState);

  const boardDir = path.join(opts.outDir, '.blackboard', casePack.id);
  const exportsDir = path.join(boardDir, 'exports');
  const corpusDir = path.join(opts.outDir, 'corpus', casePack.id);

  fs.mkdirSync(exportsDir, { recursive: true });
  fs.mkdirSync(corpusDir, { recursive: true });

  // Write mounted corpus documents so `npx @iqidis/blackboard-mcp` bb_check verifies SHA-256 & quotes
  for (const [docId, text] of Object.entries(corpusMap)) {
    fs.writeFileSync(path.join(corpusDir, docId), text, 'utf8');
  }

  // Write exact @iqidis/blackboard-mcp v3 files
  fs.writeFileSync(path.join(boardDir, 'events.jsonl'), artifacts.events_jsonl, 'utf8');
  fs.writeFileSync(path.join(boardDir, 'state.json'), artifacts.state_json, 'utf8');
  fs.writeFileSync(path.join(exportsDir, artifacts.filename), artifacts.html, 'utf8');
  fs.writeFileSync(path.join(exportsDir, 'receipt.md'), artifacts.receipt_md, 'utf8');
  fs.writeFileSync(path.join(exportsDir, 'receipt.json'), artifacts.receipt_json, 'utf8');
  fs.writeFileSync(path.join(exportsDir, 'ombudsman-rebuttal.md'), rebuttal, 'utf8');

  console.log(`\nClaimProof Stateful Audit Complete (${casePack.id}, Stage ${effectiveStage})`);
  console.log(`  Schema:             @iqidis/blackboard-mcp v3 (schema_version=3)`);
  console.log(`  Revision:           rev ${runState.board.revision}`);
  console.log(`  Records:            ${runState.board.records.length}`);
  console.log(`  Grounding Status:   ${runState.measurement.summary.grounding_status.toUpperCase()}`);
  console.log(`  Reopened Decisions: ${runState.links.reopened_decisions.join(', ') || 'None'}`);
  console.log(`  Packet Digest:      ${runState.packet.packet_digest}`);
  console.log(`  Blackboard Output:  ${boardDir}`);
  console.log(`  Exports Output:     ${exportsDir}\n`);
}

main();
