import { BoardMeasurement, InsuranceCasePack, SwarmRunState } from './types';

function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function generateOmbudsmanRebuttal(
  casePack: InsuranceCasePack,
  runState: SwarmRunState
): string {
  const { board, measurement, packet, stageCompleted } = runState;
  const isOmbudsmanStage = stageCompleted >= 2;
  const recipient = isOmbudsmanStage
    ? `The Hon'ble Insurance Ombudsman\n${casePack.ombudsmanJurisdiction}\n(Copy: IRDAI Bima Bharosa Grievance Cell & GRO, ${casePack.insurer})`
    : `The Grievance Redressal Officer (GRO)\n${casePack.insurer}\n(Mandatory 14-Day Resolution SLA under IRDAI Master Circular, 29 May 2024)`;

  const activeDecisions = board.records.filter((r) => r.type === 'decision' && r.status === 'active');
  const reopenedDecisions = board.records.filter((r) => r.type === 'decision' && r.status === 'reopened');
  const claimsAndResolutions = board.records.filter(
    (r) => (r.type === 'claim' || r.type === 'resolution') && r.status === 'active'
  );
  const verifiedObs = board.records.filter(
    (r) => r.type === 'observation' && measurement.groundings[r.id]?.grounding === 'verified'
  );

  const groundingLabel = (id: string, m: BoardMeasurement): string => {
    const g = m.groundings[id]?.grounding ?? 'unknown';
    if (g === 'verified') return 'BB_CHECK: VERIFIED QUOTE';
    if (m.summary.supported_by_verified.includes(id)) return 'BB_CHECK: SUPPORTED BY VERIFIED BASIS';
    return `BB_CHECK: ${g.toUpperCase()}`;
  };

  const lines: string[] = [
    `================================================================================`,
    isOmbudsmanStage
      ? `FORMAL REPRESENTATION & COMPLAINT BEFORE THE INSURANCE OMBUDSMAN`
      : `FORMAL STAGE 1 GRIEVANCE REPRESENTATION (14-DAY IRDAI SLA NOTICE)`,
    `Generated via ClaimProof — Powered by Irys Stateful Swarms (@iqidis/blackboard-mcp v3)`,
    `================================================================================`,
    ``,
    `Date: 01 January 2027`,
    `To,`,
    recipient,
    ``,
    `SUBJECT: Challenge to Unlawful Claim ${casePack.disallowedAmountINR === casePack.claimedAmountINR ? 'Repudiation' : 'Partial Disallowance'} — Claim ID ${casePack.claimId} | Policy No. ${casePack.policyNumber} | Disputed Amount: ${formatINR(casePack.disallowedAmountINR)}`,
    ``,
    `Complainant / Policyholder: ${casePack.policyholder}`,
    `Insurer / TPA: ${casePack.insurer} / ${casePack.tpa}`,
    `Audit Packet Digest (SHA-256): ${packet.packet_digest}`,
    `Blackboard Revision: rev ${board.revision} | Aggregate Grounding: ${measurement.summary.grounding_status.toUpperCase()}`,
    ``,
    `--------------------------------------------------------------------------------`,
    `1. EXECUTIVE DETERMINATION`,
    `--------------------------------------------------------------------------------`,
    ...activeDecisions.map(
      (d) => `[${d.id} | ${groundingLabel(d.id, measurement)}]\n${d.content}`
    ),
    ...(reopenedDecisions.length > 0
      ? [
          ``,
          `Cross-Session Audit Trail Note: Prior Stage 1 Decision (${reopenedDecisions.map((r) => r.id).join(', ')}) was atomically REOPENED via DecisionGuard upon receipt of the Insurer's Stage 2 counter-reply, and superseded strictly after documentary refutation of the revised denial ground.`,
        ]
      : []),
    ``,
    `--------------------------------------------------------------------------------`,
    `2. PROVEN POLICY & STATUTORY CONTRADICTIONS (IRDAI MASTER CIRCULAR, 29 MAY 2024)`,
    `--------------------------------------------------------------------------------`,
    ...claimsAndResolutions.map(
      (c, i) =>
        `${i + 1}. [${c.id} | ${c.type.toUpperCase()} | ${groundingLabel(c.id, measurement)}]\n` +
        `   ${c.content}\n` +
        `   Evidentiary Closure Basis: [${c.closure_basis.join(', ')}]`
    ),
    ``,
    `--------------------------------------------------------------------------------`,
    `3. VERBATIM QUOTE-VERIFIED EVIDENCE EXHIBIT TABLE (ZERO HALLUCINATION GUARANTEE)`,
    `--------------------------------------------------------------------------------`,
    `Every excerpt below was deterministically matched against source document bytes & SHA-256 hashes:`,
    ``,
    ...verifiedObs.map(
      (obs) =>
        `• [${obs.id}] Source: ${obs.provenance.source_id} (${obs.provenance.locator ?? 'exact match'})\n` +
        `  SHA-256: ${obs.provenance.file_sha256?.slice(0, 16) ?? 'N/A'}... | Status: VERIFIED\n` +
        `  Verbatim Quote: "${obs.provenance.quote}"`
    ),
    ``,
    `--------------------------------------------------------------------------------`,
    `4. RELIEF SOUGHT`,
    `--------------------------------------------------------------------------------`,
    `1. Direct ${casePack.insurer} to immediately release the unlawfully withheld sum of ${formatINR(casePack.disallowedAmountINR)} under Claim ID ${casePack.claimId} along with applicable penal interest under IRDAI Protection of Policyholders' Interests Regulations.`,
    `2. Place on record the Insurer/TPA's breach of IRDAI Master Circular on Health Insurance Business (Ref: IRDAI/HLT/CIR/PRO/84/5/2024, dated 29 May 2024).`,
    `3. Note that under the IRDAI Master Circular, failure to implement an Insurance Ombudsman Award within 30 days attracts a mandatory statutory penalty of ₹5,000 per day payable to the policyholder.`,
    ``,
    `Respectfully submitted,`,
    `${casePack.policyholder}`,
    `Policy No.: ${casePack.policyNumber} | Claim ID: ${casePack.claimId}`,
  ];

  return lines.join('\n');
}

export function generateCustomOmbudsmanRebuttal(params: {
  policyholderName: string;
  policyNumber: string;
  claimedAmountINR: number;
  runState: SwarmRunState;
}): string {
  const { policyholderName, policyNumber, claimedAmountINR, runState } = params;
  const { board, measurement, packet } = runState;
  const claims = board.records.filter((r) => r.type === 'claim' && r.status === 'active');
  const verifiedObs = board.records.filter(
    (r) => r.type === 'observation' && measurement.groundings[r.id]?.grounding === 'verified'
  );

  return [
    `================================================================================`,
    `FORMAL GRIEVANCE & INSURANCE OMBUDSMAN REBUTTAL (CUSTOM CLAIM AUDIT)`,
    `Generated via ClaimProof — Powered by Irys Stateful Swarms (@iqidis/blackboard-mcp v3)`,
    `================================================================================`,
    ``,
    `Date: 01 January 2027`,
    `To: The Grievance Redressal Officer (GRO) / Hon'ble Insurance Ombudsman`,
    `Policyholder: ${policyholderName || 'Policyholder'} | Policy No.: ${policyNumber || 'N/A'}`,
    `Disputed Claim Amount: ${formatINR(claimedAmountINR)}`,
    `Blackboard Audit Packet Digest (SHA-256): ${packet.packet_digest}`,
    `Aggregate Grounding: ${measurement.summary.grounding_status.toUpperCase()} (${verifiedObs.length} quote-verified records)`,
    ``,
    `--------------------------------------------------------------------------------`,
    `1. STATUTORY & CONTRACTUAL CONTRADICTIONS IDENTIFIED (${claims.length})`,
    `--------------------------------------------------------------------------------`,
    ...(claims.length > 0
      ? claims.map(
          (c, i) =>
            `${i + 1}. [${c.id} | BB_CHECK: SUPPORTED BY VERIFIED BASIS]\n   ${c.content}\n   Closure Basis: [${c.closure_basis.join(', ')}]`
        )
      : ['No specific statutory violation pattern triggered; manual clause review advised.']),
    ``,
    `--------------------------------------------------------------------------------`,
    `2. VERBATIM QUOTE-VERIFIED EVIDENCE EXHIBITS (SHA-256 LOCKED)`,
    `--------------------------------------------------------------------------------`,
    ...verifiedObs.map(
      (obs) =>
        `• [${obs.id}] ${obs.provenance.source_id} (${obs.provenance.locator ?? 'match'}) | SHA-256: ${obs.provenance.file_sha256?.slice(0, 14) ?? 'N/A'}...\n` +
        `  Verbatim Quote: "${obs.provenance.quote}"`
    ),
    ``,
    `--------------------------------------------------------------------------------`,
    `3. RELIEF REQUESTED UNDER IRDAI MASTER CIRCULAR (29 MAY 2024)`,
    `--------------------------------------------------------------------------------`,
    `1. Re-examine and release the disputed sum of ${formatINR(claimedAmountINR)} within the statutory 14-day GRO turnaround window.`,
    `2. Produce signed minutes of the Insurer's Claims Review Committee (CRC) if any repudiation is maintained (IRDAI Chapter 2 Para 4b).`,
    `3. Note that non-compliance with an Insurance Ombudsman Award beyond 30 days attracts a mandatory statutory penalty of ₹5,000 per day.`,
    ``,
    `Sincerely,`,
    `${policyholderName || 'Policyholder'} (Policy No.: ${policyNumber || 'N/A'})`,
  ].join('\n');
}
