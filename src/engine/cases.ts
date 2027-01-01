import { InsuranceCasePack } from './types';

export const INSURANCE_CASES: InsuranceCasePack[] = [
  {
    id: 'case1-cardiac-moratorium',
    shortTitle: 'Cardiac Moratorium + Fraud Reopen',
    title: 'Rajeshwar Rao — ₹4.85L Cardiac Stenting Repudiation',
    subtitle: '64-month ported continuity vs. legacy 96-month boilerplate, missing CRC approval & Stage 2 GRO fraud pretext',
    policyholder: 'Mr. Rajeshwar Rao (61, Pune)',
    city: 'Pune, Maharashtra',
    insurer: 'ApexCare Health Insurance Ltd.',
    tpa: 'MedBridge TPA Services Pvt. Ltd.',
    policyNumber: 'SH-PUN-2024-884192',
    claimId: 'CLM-2026-991042',
    claimedAmountINR: 485000,
    disallowedAmountINR: 485000,
    denialSummary:
      'Repudiated in full by TPA citing "non-disclosure of 2022 hypertension" and an outdated 8-year (96-month) moratorium while ignoring 36 months of ported coverage and signed Proposal Form disclosure.',
    statutoryHooks: [
      'IRDAI Master Circular (29 May 2024) Clause 13 — 60-Month Moratorium & Ported Credits',
      'IRDAI Chapter 2 Para 4(b) — Mandatory Claims Review Committee (CRC) Approval',
      'Policy Clause 11.2 — Regulatory Provisions Prevail Over Legacy Booklet',
      'IRDAI Ombudsman Award Penalty — ₹5,000/day Delay Compensation',
    ],
    constraints: [
      'Every factual or statutory finding must be backed by a verbatim corpus quote verified via bb_check',
      'Compute total continuous coverage strictly including IIB-verified ported policy credits',
      'Verify whether repudiation complied with IRDAI mandatory Claims Review Committee (CRC) governance',
      'Audit any cross-session insurer counter-arguments via DecisionGuard atomic reopen without discarding verified state',
    ],
    tags: ['irdai-2024', 'moratorium-60m', 'portability', 'crc-governance', 'stage2-reopen'],
    hasStage2Escalation: true,
    stage2Headline: 'Session 2 Event: Insurer GRO Concedes Moratorium, Shifts to "Established Fraud"',
    stage2Description:
      '11 days later, ApexCare\'s Grievance Redressal Officer admits 64-month continuity under IRDAI\'s 60-month Moratorium, but invokes the "established fraud" exception. Watch DecisionGuard atomically reopen Decision rec_012 and refute fraud directly from persistent verified state.',
    ombudsmanJurisdiction: 'Office of the Insurance Ombudsman, Pune (Maharashtra & Goa)',
    documents: [
      {
        id: '01_policy_schedule_and_portability.txt',
        title: 'Policy Schedule, Portability Certificate & Proposal Form',
        category: 'policy',
        date: '14-Aug-2026',
        stageAdded: 1,
        content: `APEXCARE HEALTH INSURANCE LTD.
POLICY SCHEDULE, PORTABILITY ENDORSEMENT & WORDING EXTRACT

Policy Number: SH-PUN-2024-884192
Policyholder: Mr. Rajeshwar Rao (Age: 61, Pune, Maharashtra)
Product Name: ApexCare Platinum Shield (Individual)
Base Sum Insured: Rs. 10,00,000
Accrued Cumulative Bonus (NCB): Rs. 2,00,000 (Total Coverage: Rs. 12,00,000)
Room Category Entitlement: Single Private A/C Room (No sub-limit on ICU)

--- SECTION A: PORTABILITY & CONTINUITY CREDIT CERTIFICATE ---
Current Policy Period: 14-Aug-2026 to 13-Aug-2027 (Continuous Renewal with ApexCare since 14-Aug-2024; 28 months elapsed as of Dec 2026)
Prior Ported Policy Insurer: National Shield Assurance Co. Ltd. (Policy No. NSA-2021-44109)
Prior Continuous Coverage Dates: 14-Aug-2021 to 13-Aug-2024 (36 continuous months, zero break)
Total Accrued Continuity Credit (Verified via IIB Portability Portal): 64 continuous months of uninterrupted health insurance coverage up to December 2026.

--- SECTION B: PROPOSAL FORM MEDICAL DECLARATION (SIGNED 10-AUG-2024) ---
Question 14(b) — Blood Pressure / Cardiovascular History:
Applicant Declaration: "Occasional elevated blood pressure reading (134/86 mmHg) noted during 2022 corporate wellness camp; no daily medication prescribed; declared at porting."
Underwriting Decision (12-Aug-2024): "Policy issued at standard terms with full continuity credit carried forward. No loading or permanent exclusion endorsed."

--- SECTION C: POLICY WORDING CLAUSES (LEGACY PRINTED BOOKLET VER. 2022) ---
Clause 4.1 (Moratorium Period - Legacy Print): "After completion of eight continuous years (96 months) under the policy no look back to be applied. This period of eight years is called as moratorium period."
Clause 8.3 (Claim Repudiation Governance): "Any repudiation or disallowance of a claim shall strictly comply with applicable IRDAI regulations in force on the date of claim and shall require approval of the Insurer's Claims Review Committee."
Clause 11.2 (Governing Law): "Where any clause in this Policy Booklet is inconsistent with subsequent mandatory IRDAI Regulations or Master Circulars, the regulatory provision favourable to the Policyholder shall prevail."`,
      },
      {
        id: '02_tpa_repudiation_letter.txt',
        title: 'MedBridge TPA Claim Repudiation Notice',
        category: 'denial',
        date: '18-Dec-2026',
        stageAdded: 1,
        content: `MEDBRIDGE TPA SERVICES PVT. LTD.
(Third Party Administrator for ApexCare Health Insurance Ltd.)

CLAIM REPUDIATION NOTICE
Date: 18-Dec-2026
Claim Reference ID: CLM-2026-991042
Policy Number: SH-PUN-2024-884192
Insured Patient: Mr. Rajeshwar Rao
Hospital: Sahyadri Specialty Hospital, Pune
Dates of Hospitalization: 04-Dec-2026 to 09-Dec-2026
Claimed Amount: Rs. 4,85,000

Dear Mr. Rajeshwar Rao,

We regret to inform you that your reimbursement claim for Rs. 4,85,000 towards Coronary Angiography and Single-Vessel PTCA Stenting has been REPUDIATED under Policy Clause 4.1 and Policy Clause 6.2 (Non-Disclosure of Material Facts).

STATED REASONS FOR REPUDIATION:
1. Non-Disclosure of Pre-Existing Hypertension: Indoor case papers note a history of elevated blood pressure in 2022 prior to inception of the ApexCare policy on 14-Aug-2024. This was allegedly concealed at policy inception.
2. Moratorium Period Not Completed: The policy has only completed 28 months with ApexCare Health Insurance (14-Aug-2024 to Dec 2026), which is well short of the 8-year (96-month) Moratorium Period stated in Clause 4.1 of the Policy Booklet. Prior years with another insurer are not counted towards ApexCare's moratorium calculation.
3. Unilateral TPA Determination: Based on our internal desk review, the claim stands closed as Repudiated.

Authorized Signatory:
Claims Processing Desk Officer
MedBridge TPA Services Pvt. Ltd.
(Note: Issued directly by TPA Claims Desk. No Claims Review Committee reference or PMC approval number recorded.)`,
      },
      {
        id: '03_hospital_discharge_and_bill.txt',
        title: 'Sahyadri Hospital Discharge Summary & Final Bill',
        category: 'hospital',
        date: '09-Dec-2026',
        stageAdded: 1,
        content: `SAHYADRI SPECIALTY HOSPITAL, PUNE
DISCHARGE SUMMARY & ITEMIZED FINAL BILL

Patient Name: Mr. Rajeshwar Rao (61Y / Male) | IPD No: SSH-2026-77218
Date of Admission: 04-Dec-2026 (09:15 AM, Emergency)
Date of Discharge: 09-Dec-2026 (02:30 PM)
Attending Consultant: Dr. Arvind Deshmukh, MD, DM (Interventional Cardiology)

FINAL DIAGNOSIS:
Acute Coronary Syndrome — Unstable Angina with Critical Single-Vessel LAD Stenosis.

PROCEDURE PERFORMED:
Coronary Angiography followed by Primary PTCA with Drug-Eluting Stent to Mid-LAD on 05-Dec-2026. Uneventful recovery.

CLINICAL HISTORY & TREATING PHYSICIAN CLARIFICATION:
"Patient presented with acute onset retrosternal chest pain on 04-Dec-2026. No history of prior coronary artery disease, diabetes, or chronic antihypertensive therapy. Patient recalled one borderline blood pressure reading (134/86 mmHg) during an employer wellness camp in 2022 with no regular medication prescribed. Acute plaque rupture causing unstable angina is an acute cardiac event and is NOT clinically attributable to long-standing untreated malignant hypertension."

ITEMIZED FINAL BILL SUMMARY (ALL MEDICALLY NECESSARY):
- Single Private A/C Room & Nursing (5 Days): Rs. 42,000
- Cath Lab, Procedure & Drug-Eluting Stent Package: Rs. 3,68,000
- Cardiac ICU Monitoring & Specialist Consultations: Rs. 13,500
- Diagnostics, Troponin-I, ECG, Echo & Inpatient Pharmacy: Rs. 61,500
TOTAL CLAIMED AMOUNT: Rs. 4,85,000 (Paid by patient via NEFT after cashless denial)`,
      },
      {
        id: '04_irdai_master_circular_2024_extract.txt',
        title: 'IRDAI Master Circular on Health Insurance Business (29 May 2024)',
        category: 'irdai',
        date: '29-May-2024',
        stageAdded: 1,
        content: `INSURANCE REGULATORY AND DEVELOPMENT AUTHORITY OF INDIA (IRDAI)
OFFICIAL STATUTORY EXTRACTS — MASTER CIRCULAR ON HEALTH INSURANCE BUSINESS
Ref: IRDAI/HLT/CIR/PRO/84/5/2024 (Dated 29 May 2024) & Master Circular on Protection of Policyholders' Interests (2024-25)

1. CLAUSE 13 — MORATORIUM PERIOD (REDUCED TO 60 MONTHS; PORTABILITY CREDITS MANDATORY):
"No policy and claim of health insurance shall be contestable on any grounds of non-disclosure and/or misrepresentation except for established fraud, after the completion of the Moratorium Period, i.e. 60 months of continuous coverage. Note: The accrued credits gained under the ported and migrated policies shall be counted for the purpose of calculating the Moratorium period."

2. CHAPTER 2, PARA (4)(b) — MANDATORY CLAIMS REVIEW COMMITTEE (CRC) APPROVAL:
"Constitute a Claims Review Committee (CRC): Either the PMC or three-member sub-group of PMC may act as CRC which shall independently take final decision on repudiation of every claim."
Official IRDAI Press Release (29 May 2024) & Lok Sabha Unstarred Question No. 131 (21 Dec 2026): "No claim can be repudiated without the approval of the Claims Review Committee which is required to take decision on repudiation of every claim."

3. EXPLICIT EXCLUSION & CITATION MANDATE:
"All applicable exclusions must be explicitly stated in the policy document; no deductions on account of exclusions not stated therein. Repudiation, rejection or partial disallowance must be communicated with full details, citing the specific policy terms and conditions."

4. GRIEVANCE REDRESSAL & INSURANCE OMBUDSMAN PENALTY:
"A customer may complain to the insurer's Grievance Redressal Officer, who must acknowledge and provide resolution within 14 days of receipt. Insurer is liable to pay Rs. 5,000/- per day to the policyholder in case Ombudsman awards are not implemented within 30 days."`,
      },
      {
        id: '05_gro_counter_addendum_stage2.txt',
        title: 'Stage 2: ApexCare GRO Counter-Reply ("Established Fraud" Pivot)',
        category: 'addendum',
        date: '29-Dec-2026',
        stageAdded: 2,
        content: `APEXCARE HEALTH INSURANCE LTD. — GRIEVANCE REDRESSAL OFFICER (GRO)
STAGE 2 COUNTER-REPLY (CROSS-SESSION ESCALATION ADDENDUM)

Date: 29-Dec-2026
Grievance Ticket: GRO-2026-41190 | Claim ID: CLM-2026-991042
To: Mr. Rajeshwar Rao

Dear Sir,

We have reviewed your Stage 1 grievance representation challenging our TPA's repudiation of 18-Dec-2026.

1. Acknowledgement of 64-Month Continuity: Upon verification with the IIB Portability Portal, we acknowledge that your combined continuous coverage (36 months with National Shield Assurance + 28 months with ApexCare) equals 64 months, exceeding the 60-month Moratorium Period under IRDAI Master Circular dated 29 May 2024.
2. Revised Ground — Allegation of "Established Fraud": Notwithstanding completion of the 60-month moratorium, ApexCare hereby upholds repudiation under the "established fraud" exception of IRDAI Clause 13. Our internal review alleges that you deliberately suppressed a 2022 hypertension diagnosis when filling out the ApexCare Proposal Form on 10-Aug-2024.
3. Claims Review Committee Note: The matter has now been escalated to internal review; however, the repudiation remains maintained pending Ombudsman proceedings.

Signed,
Grievance Redressal Officer
ApexCare Health Insurance Ltd.`,
      },
    ],
    actions: [
      {
        stage: 1,
        agent: 'PolicyReader',
        summary: 'Extract IIB-verified 64-month continuous coverage (36m ported + 28m current)',
        idempotency_key: 'c1-s1-obs-continuity',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Policyholder holds 64 continuous months of uninterrupted health insurance coverage as of Dec 2026 (36 months ported from National Shield Assurance + 28 months with ApexCare, verified via IIB Portability Portal).',
        anchors: ['moratorium_period', 'continuity_credit'],
        source_id: '01_policy_schedule_and_portability.txt',
        quote:
          'Total Accrued Continuity Credit (Verified via IIB Portability Portal): 64 continuous months of uninterrupted health insurance coverage up to December 2026.',
        locator: 'Section A — Portability & Continuity Credit Certificate',
        constraint_ids: ['constraint_1', 'constraint_2'],
      },
      {
        stage: 1,
        agent: 'PolicyReader',
        summary: 'Verify signed Proposal Form Question 14(b) explicitly declared 2022 BP reading',
        idempotency_key: 'c1-s1-obs-proposal',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'On the signed Proposal Form (10-Aug-2024), Mr. Rao explicitly disclosed the 2022 corporate wellness camp BP reading (134/86 mmHg, no daily medication), and ApexCare issued the policy at standard terms with zero exclusions.',
        anchors: ['proposal_disclosure', 'hypertension_2022'],
        source_id: '01_policy_schedule_and_portability.txt',
        quote:
          'Occasional elevated blood pressure reading (134/86 mmHg) noted during 2022 corporate wellness camp; no daily medication prescribed; declared at porting.',
        locator: 'Section B — Proposal Form Medical Declaration Q14(b)',
        constraint_ids: ['constraint_1'],
      },
      {
        stage: 1,
        agent: 'PolicyReader',
        summary: 'Extract Governing Law Clause 11.2 superseding legacy 96-month booklet wording',
        idempotency_key: 'c1-s1-obs-governing-law',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Policy Clause 11.2 expressly mandates that whenever the legacy printed booklet conflicts with subsequent IRDAI Master Circulars, the regulatory provision favourable to the policyholder prevails.',
        anchors: ['moratorium_period', 'governing_law'],
        source_id: '01_policy_schedule_and_portability.txt',
        quote:
          'Where any clause in this Policy Booklet is inconsistent with subsequent mandatory IRDAI Regulations or Master Circulars, the regulatory provision favourable to the Policyholder shall prevail.',
        locator: 'Section C — Policy Wording Clause 11.2',
        constraint_ids: ['constraint_1'],
      },
      {
        stage: 1,
        agent: 'DenialAuditor',
        summary: 'Capture TPA denial reasoning (28m only, legacy 96m clause, alleged concealment)',
        idempotency_key: 'c1-s1-obs-tpa-moratorium',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'MedBridge TPA repudiated Claim CLM-2026-991042 (₹4,85,000) asserting only 28 months with ApexCare, invoking an outdated 96-month moratorium clause, and refusing to count prior ported years.',
        anchors: ['moratorium_period', 'continuity_credit', 'hypertension_2022'],
        source_id: '02_tpa_repudiation_letter.txt',
        quote:
          'The policy has only completed 28 months with ApexCare Health Insurance (14-Aug-2024 to Dec 2026), which is well short of the 8-year (96-month) Moratorium Period stated in Clause 4.1 of the Policy Booklet. Prior years with another insurer are not counted towards ApexCare\'s moratorium calculation.',
        locator: 'Stated Reason #2 — Repudiation Notice (18-Dec-2026)',
        constraint_ids: ['constraint_1', 'constraint_2'],
      },
      {
        stage: 1,
        agent: 'DenialAuditor',
        summary: 'Detect unilateral TPA repudiation without Claims Review Committee approval',
        idempotency_key: 'c1-s1-obs-tpa-crc',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Repudiation Notice was issued unilaterally by MedBridge TPA Claims Processing Desk Officer with zero Claims Review Committee (CRC) or Product Management Committee (PMC) approval reference.',
        anchors: ['crc_approval'],
        source_id: '02_tpa_repudiation_letter.txt',
        quote:
          'Issued directly by TPA Claims Desk. No Claims Review Committee reference or PMC approval number recorded.',
        locator: 'Authorized Signatory Note — Repudiation Notice',
        constraint_ids: ['constraint_1', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'DenialAuditor',
        summary: 'Verify cardiologist etiology clarification & ₹4,85,000 itemized bill validity',
        idempotency_key: 'c1-s1-obs-clinical',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Treating interventional cardiologist Dr. Arvind Deshmukh certifies that acute unstable angina from plaque rupture is NOT attributable to chronic untreated hypertension; total valid bill is ₹4,85,000 within Single Private Room entitlement.',
        anchors: ['hypertension_2022', 'clinical_causation'],
        source_id: '03_hospital_discharge_and_bill.txt',
        quote:
          'Acute plaque rupture causing unstable angina is an acute cardiac event and is NOT clinically attributable to long-standing untreated malignant hypertension.',
        locator: 'Discharge Summary — Treating Physician Clarification',
        constraint_ids: ['constraint_1'],
      },
      {
        stage: 1,
        agent: 'IRDAIComplianceAgent',
        summary: 'Bind IRDAI May 2024 Clause 13: 60-month Moratorium + mandatory portability credits',
        idempotency_key: 'c1-s1-obs-irdai-moratorium',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'IRDAI Master Circular (29 May 2024) Clause 13 reduces the Moratorium Period to 60 continuous months and mandates that accrued credits under ported policies MUST be counted; no claim is contestable on non-disclosure thereafter except established fraud.',
        anchors: ['moratorium_period', 'continuity_credit'],
        source_id: '04_irdai_master_circular_2024_extract.txt',
        quote:
          'No policy and claim of health insurance shall be contestable on any grounds of non-disclosure and/or misrepresentation except for established fraud, after the completion of the Moratorium Period, i.e. 60 months of continuous coverage. Note: The accrued credits gained under the ported and migrated policies shall be counted for the purpose of calculating the Moratorium period.',
        locator: 'IRDAI/HLT/CIR/PRO/84/5/2024 — Clause 13',
        constraint_ids: ['constraint_1', 'constraint_2'],
      },
      {
        stage: 1,
        agent: 'IRDAIComplianceAgent',
        summary: 'Bind IRDAI Chapter 2 Para 4(b): Claims Review Committee mandatory for every repudiation',
        idempotency_key: 'c1-s1-obs-irdai-crc',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'IRDAI Master Circular Chapter 2 Para 4(b) strictly prohibits repudiating any health insurance claim without independent final approval from the Insurer\'s Claims Review Committee (CRC).',
        anchors: ['crc_approval'],
        source_id: '04_irdai_master_circular_2024_extract.txt',
        quote:
          'No claim can be repudiated without the approval of the Claims Review Committee which is required to take decision on repudiation of every claim.',
        locator: 'IRDAI/HLT/CIR/PRO/84/5/2024 — Chapter 2, Para 4(b)',
        constraint_ids: ['constraint_1', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'ContradictionLinker',
        summary: 'Synthesize Contradiction #1: Statutory Moratorium Breach (64m > 60m)',
        idempotency_key: 'c1-s1-claim-moratorium',
        action: 'create',
        type: 'claim',
        standing: 'derived',
        content:
          'CONTRADICTION #1 (STATUTORY MORATORIUM VIOLATION): TPA excluded 36 ported months and relied on an obsolete 96-month clause. True continuous coverage is 64 months (>60-month IRDAI May 2024 threshold), rendering the claim legally non-contestable for non-disclosure under IRDAI Clause 13 and Policy Clause 11.2.',
        anchors: ['moratorium_period', 'continuity_credit'],
        closure_basis: ['rec_001', 'rec_003', 'rec_004', 'rec_007'],
        links: [
          { target_id: 'rec_004', kind: 'refutes' },
          { target_id: 'rec_007', kind: 'enforces' },
        ],
        constraint_ids: ['constraint_2'],
      },
      {
        stage: 1,
        agent: 'ContradictionLinker',
        summary: 'Synthesize Contradiction #2: Ultra Vires Unilateral TPA Repudiation',
        idempotency_key: 'c1-s1-claim-crc',
        action: 'create',
        type: 'claim',
        standing: 'derived',
        content:
          'CONTRADICTION #2 (PROCEDURAL INVALIDITY): MedBridge TPA unilaterally repudiated the claim without Claims Review Committee (CRC) approval, directly violating IRDAI Chapter 2 Para 4(b) and Policy Clause 8.3.',
        anchors: ['crc_approval'],
        closure_basis: ['rec_005', 'rec_008'],
        links: [
          { target_id: 'rec_005', kind: 'refutes' },
          { target_id: 'rec_008', kind: 'enforces' },
        ],
        constraint_ids: ['constraint_3'],
      },
      {
        stage: 1,
        agent: 'ContradictionLinker',
        summary: 'Synthesize Contradiction #3: False Non-Disclosure & Clinical Etiology Refutation',
        idempotency_key: 'c1-s1-claim-disclosure',
        action: 'create',
        type: 'claim',
        standing: 'derived',
        content:
          'CONTRADICTION #3 (FACTUAL DISCLOSURE PROOF): The 2022 borderline BP reading (134/86 mmHg) was explicitly declared on Proposal Form Q14(b) at porting and underwritten at standard terms. Treating cardiologist also confirms acute plaque rupture has no causal nexus to chronic hypertension.',
        anchors: ['proposal_disclosure', 'hypertension_2022', 'clinical_causation'],
        closure_basis: ['rec_002', 'rec_004', 'rec_006'],
        links: [
          { target_id: 'rec_004', kind: 'refutes' },
          { target_id: 'rec_002', kind: 'grounded_in' },
        ],
        constraint_ids: ['constraint_1'],
      },
      {
        stage: 1,
        agent: 'DecisionGuard',
        summary: 'Commit Stage 1 Decision: Demand Full ₹4,85,000 Settlement via Insurer GRO',
        idempotency_key: 'c1-s1-decision-gro',
        action: 'create',
        type: 'decision',
        standing: 'established',
        content:
          'STAGE 1 DETERMINATION: Repudiation CLM-2026-991042 (₹4,85,000) is invalid on 3 independent verified grounds (64-month Moratorium bar, missing CRC approval, and explicit Proposal Form disclosure). Issue formal Stage 1 Grievance Redressal Officer (GRO) demand requiring full settlement within 14 days.',
        anchors: ['final_rebuttal', 'moratorium_period'],
        closure_basis: ['rec_009', 'rec_010', 'rec_011'],
        links: [
          { target_id: 'rec_009', kind: 'depends_on' },
          { target_id: 'rec_010', kind: 'depends_on' },
          { target_id: 'rec_011', kind: 'depends_on' },
        ],
        constraint_ids: ['constraint_1', 'constraint_2', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'DecisionGuard',
        summary: 'Write Cross-Session Handoff preserving verified provenance for Stage 2/3 escalation',
        idempotency_key: 'c1-s1-handoff',
        action: 'create',
        type: 'handoff',
        standing: 'established',
        content:
          'SESSION 1 → SESSION 2 HANDOFF: Persistent state locks verified 64-month continuity (rec_001), Proposal Form Q14(b) disclosure (rec_002), cardiologist etiology (rec_006), and IRDAI 2024 mandates (rec_007, rec_008). If Insurer GRO replies or shifts grounds, reopen board via bb_open and audit ONLY the delta.',
        anchors: ['session_handoff'],
        closure_basis: ['rec_012'],
        links: [
          { target_id: 'rec_012', kind: 'hands_off' },
          { target_id: 'rec_002', kind: 'preserves' },
          { target_id: 'rec_009', kind: 'preserves' },
        ],
        constraint_ids: ['constraint_4'],
      },
      // --- STAGE 2: CROSS-SESSION ESCALATION & DECISIONGUARD ATOMIC REOPEN ---
      {
        stage: 2,
        agent: 'DenialAuditor',
        summary: 'Session 2 Delta Ingest: GRO concedes 64-month Moratorium, pivots to "Established Fraud"',
        idempotency_key: 'c1-s2-obs-gro-reply',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'In Stage 2 reply (29-Dec-2026), ApexCare GRO formally concedes 64 months of continuous ported coverage exceeding the 60-month IRDAI Moratorium, but pivots to alleging "established fraud" over the 2022 hypertension reading.',
        anchors: ['moratorium_period', 'fraud_exception', 'proposal_disclosure'],
        source_id: '05_gro_counter_addendum_stage2.txt',
        quote:
          'Notwithstanding completion of the 60-month moratorium, ApexCare hereby upholds repudiation under the "established fraud" exception of IRDAI Clause 13. Our internal review alleges that you deliberately suppressed a 2022 hypertension diagnosis when filling out the ApexCare Proposal Form on 10-Aug-2024.',
        locator: 'GRO Counter-Reply (29-Dec-2026) — Para 2',
        constraint_ids: ['constraint_1', 'constraint_4'],
      },
      {
        stage: 2,
        agent: 'DecisionGuard',
        summary: 'Dispute rec_009 (Moratorium sufficiency) → DecisionGuard ATOMICALLY REOPENS rec_012!',
        idempotency_key: 'c1-s2-dispute-moratorium',
        action: 'dispute',
        record_id: 'rec_009',
        standing: 'established',
        content:
          'DECISIONGUARD CHALLENGE: Insurer GRO conceded 64-month moratorium but invoked the statutory "established fraud" carve-out in IRDAI Clause 13. Moratorium bar alone (rec_009) is now contested — Stage 1 Decision rec_012 atomically REOPENED pending documentary verification of the fraud allegation.',
        anchors: ['fraud_exception', 'moratorium_period'],
        source_id: '05_gro_counter_addendum_stage2.txt',
        quote:
          'ApexCare hereby upholds repudiation under the "established fraud" exception of IRDAI Clause 13.',
        locator: 'GRO Counter-Reply (29-Dec-2026) — Para 2',
        closure_basis: ['rec_014'],
        constraint_ids: ['constraint_4'],
      },
      {
        stage: 2,
        agent: 'ContradictionLinker',
        summary: 'Resolve Fraud Challenge from Persistent Memory (Zero Policy Re-Read!)',
        idempotency_key: 'c1-s2-resolve-fraud',
        action: 'resolve',
        record_id: 'rec_015',
        standing: 'established',
        content:
          'FRAUD EXCEPTION REFUTED FROM PERSISTENT STATE: Without re-reading the policy corpus, Blackboard links GRO\'s fraud accusation (rec_014) directly against already-verified Proposal Form Q14(b) (rec_002). Because Mr. Rao explicitly disclosed the 2022 BP reading (134/86 mmHg) and ApexCare underwrote it at standard terms, the statutory threshold of "deliberate concealment / established fraud" fails as a matter of documentary record.',
        anchors: ['fraud_exception', 'proposal_disclosure'],
        closure_basis: ['rec_002', 'rec_006', 'rec_014'],
        links: [
          { target_id: 'rec_002', kind: 'reused_verified_memory' },
          { target_id: 'rec_014', kind: 'refutes' },
        ],
        constraint_ids: ['constraint_1', 'constraint_4'],
      },
      {
        stage: 2,
        agent: 'DecisionGuard',
        summary: 'Issue Superseding Stage 3 Decision: Insurance Ombudsman Appeal + ₹5,000/day Penalty Notice',
        idempotency_key: 'c1-s2-decision-ombudsman',
        action: 'create',
        type: 'decision',
        standing: 'established',
        content:
          'STAGE 3 OMBUDSMAN DETERMINATION (SUPERSEDES REOPENED rec_012): Escalate immediately to Insurance Ombudsman (Pune) & IRDAI Bima Bharosa demanding full ₹4,85,000 + interest. Evidence pack establishes: (1) Written GRO admission of 64-month continuity, (2) Documentary collapse of post-hoc "established fraud" claim via signed Proposal Form Q14(b), (3) Continued absence of pre-repudiation CRC approval, and (4) Notice of ₹5,000/day statutory penalty for non-implementation beyond 30 days.',
        anchors: ['final_rebuttal', 'ombudsman_escalation', 'fraud_exception'],
        closure_basis: ['rec_010', 'rec_011', 'rec_016'],
        links: [
          { target_id: 'rec_012', kind: 'supersedes_reopened' },
          { target_id: 'rec_016', kind: 'depends_on' },
          { target_id: 'rec_010', kind: 'depends_on' },
        ],
        constraint_ids: ['constraint_1', 'constraint_2', 'constraint_3', 'constraint_4'],
      },
    ],
  },

  {
    id: 'case2-ped-proportionate',
    shortTitle: 'PED 36m Cap + Proportionate Deduction',
    title: 'Meera Subramanian — ₹1.48L Partial Disallowance Audit',
    subtitle: 'Superseded 48-month PED waiting period at Month 39 + unlawful proportionate deduction on fixed pharmacy & package bills',
    policyholder: 'Ms. Meera Subramanian (47, Bengaluru)',
    city: 'Bengaluru, Karnataka',
    insurer: 'Vanguard Care General Insurance Ltd.',
    tpa: 'Helios Health TPA Pvt. Ltd.',
    policyNumber: 'VG-BLR-2023-552108',
    claimId: 'CLM-2026-804115',
    claimedAmountINR: 312000,
    disallowedAmountINR: 148500,
    denialSummary:
      'Insurer arbitrarily slashed ₹1,48,500 off a ₹3,12,000 laparoscopic cholecystectomy claim by invoking a superseded 48-month PED period at Month 39 and applying room-rent proportionate deductions to exempt pharmacy & diagnostics.',
    statutoryHooks: [
      'IRDAI Master Circular (29 May 2024) — Maximum 36-Month PED & Specific Waiting Period',
      'IRDAI Explicit Exclusion Rule — No Deductions on Unstated Exclusions / Exempt Heads',
      'IRDAI Chapter 2 Para 4(b) — Claims Review Committee Mandate',
    ],
    constraints: [
      'Verify every policy & IRDAI statutory quotation via bb_check',
      'Validate whether 39 months continuous tenure clears the statutory 36-month waiting period ceiling',
      'Audit proportionate deduction arithmetic against explicit policy carve-outs for pharmacy and diagnostics',
    ],
    tags: ['irdai-2024', 'ped-36m', 'proportionate-deduction', 'partial-disallowance'],
    hasStage2Escalation: true,
    stage2Headline: 'Session 2 Event: Insurer Offers ₹52,000 Partial Top-Up, Refuses Pharmacy Refund',
    stage2Description:
      'Insurer concedes the 36-month PED cap and releases ₹52,000, but maintains ₹96,500 proportionate deduction across pharmacy & diagnostic bills. DecisionGuard reopens the balance decision and isolates the remaining ₹96,500 dispute.',
    ombudsmanJurisdiction: 'Office of the Insurance Ombudsman, Bengaluru (Karnataka)',
    documents: [
      {
        id: '01_vanguard_policy_wording.txt',
        title: 'Vanguard Care Policy Schedule & Proportionate Deduction Clause',
        category: 'policy',
        date: '10-Sep-2026',
        stageAdded: 1,
        content: `VANGUARD CARE GENERAL INSURANCE LTD.
POLICY SCHEDULE & WORDING EXTRACT

Policy Number: VG-BLR-2023-552108
Insured: Ms. Meera Subramanian (Age: 47, Bengaluru, Karnataka)
First Inception Date: 10-Sep-2023 (Continuously renewed without break; 39 months completed as of Dec 2026)
Sum Insured: Rs. 8,00,000
Room Rent Limit: Rs. 8,000 per day (1% of Sum Insured)

CLAUSE 3.2 (PROPORTIONATE DEDUCTION CARVE-OUT):
"Where the Insured opts for a room category higher than the eligible limit, proportionate deduction of Associated Medical Expenses shall NOT apply to pharmacy/medicines, diagnostic investigations, medical implants, and fixed-rate surgical consumables billed at MRP."

CLAUSE 5.1 (LEGACY WAITING PERIOD PRINT - 2023 EDITION):
"Pre-Existing Diseases and specified conditions including calculus diseases of gallbladder shall be subject to a 48-month waiting period from inception, subject to prevailing IRDAI ceilings."`,
      },
      {
        id: '02_helios_settlement_deduction_sheet.txt',
        title: 'Helios TPA Partial Disallowance & Deduction Worksheet',
        category: 'denial',
        date: '19-Dec-2026',
        stageAdded: 1,
        content: `HELIOS HEALTH TPA PVT. LTD.
CLAIM SETTLEMENT & PARTIAL DISALLOWANCE WORKSHEET

Claim ID: CLM-2026-804115 | Policy: VG-BLR-2023-552108
Claimed Amount: Rs. 3,12,000 | Approved: Rs. 1,63,500 | DISALLOWED: Rs. 1,48,500

DEDUCTION BREAKDOWN:
1. Rs. 52,000 — Gallbladder Stone Specific Waiting Period Penalty: Policy completed 39 months against legacy 48-month waiting period under Clause 5.1; applied 25% co-pay penalty.
2. Rs. 96,500 — Blanket 33.3% Proportionate Deduction: Patient occupied Rs. 12,000/day room vs Rs. 8,000/day entitlement. Applied flat 33.3% proportionate deduction across the ENTIRE hospital bill including Rs. 74,000 inpatient pharmacy & MRP consumables and Rs. 48,000 diagnostic scans.`,
      },
      {
        id: '03_manipal_itemized_bill.txt',
        title: 'Hospital Discharge & Itemized Billing Summary',
        category: 'hospital',
        date: '12-Dec-2026',
        stageAdded: 1,
        content: `MANIPAL SPECIALTY HOSPITAL, BENGALURU
FINAL ITEMIZED BILL — LAPAROSCOPIC CHOLECYSTECTOMY

Admission: 08-Dec-2026 | Discharge: 12-Dec-2026 (4 Days)
- Room Rent (Rs. 12,000 x 4 days): Rs. 48,000 (Eligible Rs. 32,000; room excess = Rs. 16,000)
- Surgeon & OT Fees: Rs. 1,42,000
- Inpatient Pharmacy & MRP Medicines (Zero Room-Linked Tariff): Rs. 74,000
- Pre-Op & Post-Op Diagnostics (MRCP, USG, Pathology — Standard Flat Rate): Rs. 48,000
TOTAL CLAIMED: Rs. 3,12,000`,
      },
      {
        id: '04_irdai_ped_and_deduction_rules.txt',
        title: 'IRDAI 2024 Master Circular — 36-Month Cap & Exclusion Rules',
        category: 'irdai',
        date: '29-May-2024',
        stageAdded: 1,
        content: `IRDAI MASTER CIRCULAR ON HEALTH INSURANCE BUSINESS (29 MAY 2024)
STATUTORY CEILINGS ON WAITING PERIODS & DEDUCTIONS

1. MAXIMUM WAITING PERIOD (PED & SPECIFIC DISEASES):
"Waiting period (Including PED waiting period): Up to 36 months from the commencement of the policy. Specific waiting period: Up to 36 months from the commencement of the policy."

2. MANDATE ON EXPLICIT EXCLUSIONS & DEDUCTIONS:
"All applicable exclusions must be explicitly stated in the policy document; no deductions on account of exclusions not stated therein. Repudiation, rejection or partial disallowance must be communicated with full details, citing the specific policy terms and conditions."`,
      },
      {
        id: '05_gro_partial_topup_stage2.txt',
        title: 'Stage 2: Insurer GRO Partial Top-Up Offer (₹52,000 Released, ₹96,500 Held)',
        category: 'addendum',
        date: '28-Dec-2026',
        stageAdded: 2,
        content: `VANGUARD CARE GENERAL INSURANCE — GRIEVANCE RESPONSE
Date: 28-Dec-2026 | Claim ID: CLM-2026-804115

1. Waiting Period Reversal: We acknowledge IRDAI's revised 36-month waiting period ceiling and have approved an additional payout of Rs. 52,000.
2. Proportionate Deduction Maintained: We maintain the deduction of Rs. 96,500 across the entire final bill as standard TPA proportionate practice where room rent exceeds policy limits.`,
      },
    ],
    actions: [
      {
        stage: 1,
        agent: 'PolicyReader',
        summary: 'Confirm 39 continuous months tenure & explicit Clause 3.2 pharmacy/diagnostics carve-out',
        idempotency_key: 'c2-s1-obs-policy',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Policy VG-BLR-2023-552108 has completed 39 continuous months as of Dec 2026, and Clause 3.2 explicitly prohibits applying proportionate deductions to pharmacy/medicines, diagnostic investigations, and MRP consumables.',
        anchors: ['proportionate_deduction', 'ped_waiting_period'],
        source_id: '01_vanguard_policy_wording.txt',
        quote:
          'proportionate deduction of Associated Medical Expenses shall NOT apply to pharmacy/medicines, diagnostic investigations, medical implants, and fixed-rate surgical consumables billed at MRP.',
        locator: 'Clause 3.2 — Proportionate Deduction Carve-Out',
        constraint_ids: ['constraint_1', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'DenialAuditor',
        summary: 'Capture TPA ₹1,48,500 disallowance (₹52K waiting penalty + ₹96.5K blanket deduction)',
        idempotency_key: 'c2-s1-obs-tpa',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Helios TPA deducted ₹52,000 citing a legacy 48-month waiting period at Month 39 and ₹96,500 via blanket 33.3% proportionate deduction over ₹74,000 pharmacy and ₹48,000 diagnostics.',
        anchors: ['proportionate_deduction', 'ped_waiting_period'],
        source_id: '02_helios_settlement_deduction_sheet.txt',
        quote:
          'Applied flat 33.3% proportionate deduction across the ENTIRE hospital bill including Rs. 74,000 inpatient pharmacy & MRP consumables and Rs. 48,000 diagnostic scans.',
        locator: 'Deduction Breakdown #2 — Helios Worksheet',
        constraint_ids: ['constraint_1', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'IRDAIComplianceAgent',
        summary: 'Bind IRDAI 2024 statutory 36-month waiting period cap',
        idempotency_key: 'c2-s1-obs-irdai-ped',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'IRDAI Master Circular (29 May 2024) caps both PED and Specific Waiting Periods at a maximum of 36 months, superseding legacy 48-month wordings.',
        anchors: ['ped_waiting_period'],
        source_id: '04_irdai_ped_and_deduction_rules.txt',
        quote:
          'Waiting period (Including PED waiting period): Up to 36 months from the commencement of the policy. Specific waiting period: Up to 36 months from the commencement of the policy.',
        locator: 'IRDAI 2024 Master Circular — Statutory Waiting Period Cap',
        constraint_ids: ['constraint_1', 'constraint_2'],
      },
      {
        stage: 1,
        agent: 'IRDAIComplianceAgent',
        summary: 'Bind IRDAI prohibition on deductions outside explicit policy exclusions',
        idempotency_key: 'c2-s1-obs-irdai-deduction',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'IRDAI prohibits any partial disallowance or deduction not expressly supported by stated policy exclusions.',
        anchors: ['proportionate_deduction'],
        source_id: '04_irdai_ped_and_deduction_rules.txt',
        quote:
          'All applicable exclusions must be explicitly stated in the policy document; no deductions on account of exclusions not stated therein.',
        locator: 'IRDAI 2024 Master Circular — Explicit Exclusion Rule',
        constraint_ids: ['constraint_1', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'ContradictionLinker',
        summary: 'Flag Contradiction #1: Illegal 48-Month Waiting Period Penalty (39m > 36m IRDAI cap)',
        idempotency_key: 'c2-s1-claim-ped',
        action: 'create',
        type: 'claim',
        standing: 'derived',
        content:
          'CONTRADICTION #1 (WAITING PERIOD BREACH): At 39 continuous months, policyholder exceeded IRDAI\'s mandatory 36-month ceiling. The ₹52,000 co-pay penalty is unlawful.',
        anchors: ['ped_waiting_period'],
        closure_basis: ['rec_001', 'rec_002', 'rec_003'],
        links: [{ target_id: 'rec_002', kind: 'refutes' }],
        constraint_ids: ['constraint_2'],
      },
      {
        stage: 1,
        agent: 'ContradictionLinker',
        summary: 'Flag Contradiction #2: Proportionate Deduction Applied to Expressly Exempt Pharmacy & Diagnostics',
        idempotency_key: 'c2-s1-claim-prop',
        action: 'create',
        type: 'claim',
        standing: 'derived',
        content:
          'CONTRADICTION #2 (EXEMPT HEAD DEDUCTION): Applying 33.3% proportionate deduction to ₹74,000 MRP pharmacy and ₹48,000 flat-rate diagnostics directly violates Policy Clause 3.2 and IRDAI\'s explicit-exclusion rule.',
        anchors: ['proportionate_deduction'],
        closure_basis: ['rec_001', 'rec_002', 'rec_004'],
        links: [{ target_id: 'rec_002', kind: 'refutes' }],
        constraint_ids: ['constraint_3'],
      },
      {
        stage: 1,
        agent: 'DecisionGuard',
        summary: 'Commit Stage 1 Demand: Refund ₹1,48,500 Disallowed Balance',
        idempotency_key: 'c2-s1-decision',
        action: 'create',
        type: 'decision',
        standing: 'established',
        content:
          'STAGE 1 DETERMINATION: Demand ₹1,48,500 balance refund (₹52,000 waiting-period penalty + ₹96,500 unlawful proportionate deduction on exempt pharmacy & diagnostics) from Vanguard GRO within 14 days.',
        anchors: ['final_rebuttal'],
        closure_basis: ['rec_005', 'rec_006'],
        constraint_ids: ['constraint_1', 'constraint_2', 'constraint_3'],
      },
      {
        stage: 2,
        agent: 'DenialAuditor',
        summary: 'Session 2 Delta: Insurer releases ₹52,000 PED refund but refuses ₹96,500 proportionate balance',
        idempotency_key: 'c2-s2-obs-gro',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Vanguard GRO conceded the 36-month IRDAI waiting period and paid ₹52,000, but continues to withhold ₹96,500 as "standard TPA proportionate practice".',
        anchors: ['proportionate_deduction', 'ped_waiting_period'],
        source_id: '05_gro_partial_topup_stage2.txt',
        quote:
          'We maintain the deduction of Rs. 96,500 across the entire final bill as standard TPA proportionate practice where room rent exceeds policy limits.',
        locator: 'GRO Response (28-Dec-2026) — Para 2',
        constraint_ids: ['constraint_3'],
      },
      {
        stage: 2,
        agent: 'DecisionGuard',
        summary: 'Resolve PED claim as paid → Reopen ₹1,48,500 aggregate decision for remaining ₹96,500',
        idempotency_key: 'c2-s2-withdraw-paid',
        action: 'withdraw',
        record_id: 'rec_005',
        standing: 'established',
        content:
          'DECISIONGUARD UPDATE: ₹52,000 waiting-period claim (rec_005) has been satisfied by insurer top-up. Atomically reopening aggregate Stage 1 Decision (rec_007) to scope Ombudsman escalation exclusively to the unlawfully withheld ₹96,500.',
        anchors: ['proportionate_deduction'],
        closure_basis: ['rec_008'],
        constraint_ids: ['constraint_3'],
      },
      {
        stage: 2,
        agent: 'DecisionGuard',
        summary: 'Issue Focused Ombudsman Appeal for ₹96,500 Unlawful Pharmacy & Diagnostics Deduction',
        idempotency_key: 'c2-s2-decision-ombudsman',
        action: 'create',
        type: 'decision',
        standing: 'established',
        content:
          'STAGE 3 OMBUDSMAN DETERMINATION: File focused complaint before Insurance Ombudsman (Bengaluru) for the remaining ₹96,500. "Standard TPA practice" cannot override express Policy Clause 3.2 carve-out (rec_001) or IRDAI explicit exclusion rules (rec_004).',
        anchors: ['final_rebuttal', 'ombudsman_escalation'],
        closure_basis: ['rec_006', 'rec_008'],
        links: [{ target_id: 'rec_007', kind: 'supersedes_reopened' }],
        constraint_ids: ['constraint_1', 'constraint_3'],
      },
    ],
  },

  {
    id: 'case3-cashless-tat-consumables',
    shortTitle: '3-Hr Cashless TAT + Consumables Rider',
    title: 'Arjun Malhotra — ₹62.4K Consumables & Discharge Delay Audit',
    subtitle: 'Consumables Shield Rider ignored + extra hospital room day caused by insurer\'s 9h 15m discharge authorization breach',
    policyholder: 'Mr. Arjun Malhotra (34, Delhi NCR)',
    city: 'Gurugram / Delhi NCR',
    insurer: 'Zenith Shield Health Insurance Ltd.',
    tpa: 'Direct In-House Claims Desk',
    policyNumber: 'ZS-NCR-2025-119044',
    claimId: 'CLM-2026-662910',
    claimedAmountINR: 224000,
    disallowedAmountINR: 62400,
    denialSummary:
      'Insurer deducted ₹38,400 for consumables despite an active paid Consumables Shield Rider, plus ₹24,000 for an extra hospital day triggered solely by its own 9-hour cashless discharge authorization delay.',
    statutoryHooks: [
      'IRDAI Master Circular (29 May 2024) Clause 15 — 3-Hour Final Cashless Discharge TAT',
      'Policy Add-On Endorsement R-04 — Consumables Shield Paid Rider (List I–IV Covered)',
      'IRDAI Explicit Exclusion Rule — Rider Endorsement Overrides Base Schedule Exclusions',
    ],
    constraints: [
      'Verify every rider endorsement and hospital discharge timestamp via bb_check',
      'Audit whether final cashless discharge exceeded IRDAI\'s mandatory 3-hour TAT',
      'Check whether paid Add-On Rider R-04 overrides base non-medical consumables exclusions',
    ],
    tags: ['irdai-2024', 'cashless-3h-tat', 'consumables-rider', 'delhi-ncr'],
    hasStage2Escalation: false,
    ombudsmanJurisdiction: 'Office of the Insurance Ombudsman, Delhi',
    documents: [
      {
        id: '01_zenith_policy_and_rider.txt',
        title: 'Zenith Shield Policy Schedule & Consumables Shield Add-On Rider',
        category: 'policy',
        date: '02-Feb-2026',
        stageAdded: 1,
        content: `ZENITH SHIELD HEALTH INSURANCE LTD.
POLICY SCHEDULE & PAID ADD-ON ENDORSEMENT

Policy Number: ZS-NCR-2025-119044 | Insured: Mr. Arjun Malhotra (34, Gurugram)
Sum Insured: Rs. 15,00,000 | Active Add-On Rider: CONSUMABLES SHIELD (Endorsement R-04, Premium Paid: Rs. 2,850)

ENDORSEMENT R-04 — CONSUMABLES SHIELD:
"Notwithstanding base policy Annexure-II exclusions, the Insurer agrees to cover all medically necessary non-payable consumables listed under IRDAI Lists I, II, III, and IV (including gloves, IV sets, syringes, nebulizer kits, and PPE) up to the Base Sum Insured."`,
      },
      {
        id: '02_zenith_deduction_memo.txt',
        title: 'Zenith Final Cashless Settlement & Deduction Memo',
        category: 'denial',
        date: '22-Dec-2026',
        stageAdded: 1,
        content: `ZENITH SHIELD HEALTH INSURANCE LTD. — CASHLESS SETTLEMENT MEMO
Claim ID: CLM-2026-662910 | Total Hospital Bill: Rs. 2,24,000 | Paid: Rs. 1,61,600 | DEDUCTED: Rs. 62,400

DEDUCTION REASONS:
1. Rs. 38,400 — Non-Medical Consumables: Disallowed under Base Policy Annexure-II (syringes, IV cannulas, infusion kits, PPE).
2. Rs. 24,000 — Extra Room Day (22-Dec-2026): Patient was clinically fit for discharge on 21-Dec-2026; additional 24-hour room charge billed by hospital on 22-Dec-2026 is disallowed as non-medically necessary stay.`,
      },
      {
        id: '03_hospital_tat_log_and_bill.txt',
        title: 'Medanta Hospital Cashless Discharge Timestamp Log',
        category: 'hospital',
        date: '22-Dec-2026',
        stageAdded: 1,
        content: `MEDANTA HOSPITAL, GURUGRAM — CASHLESS DESK TIMESTAMP AUDIT LOG
Patient: Mr. Arjun Malhotra | Diagnosis: Severe Dengue Fever with Thrombocytopenia

DISCHARGE AUTHORIZATION TIMELINE:
- 21-Dec-2026, 11:10 AM: Clinical discharge summary & final itemized bill (Rs. 2,00,000) uploaded to Zenith Cashless Portal (Ref #ZC-8812).
- 21-Dec-2026, 02:10 PM: 3-hour IRDAI statutory TAT deadline elapsed with ZERO response from insurer.
- 21-Dec-2026, 08:25 PM: Insurer finally transmitted cashless approval (Elapsed turnaround: 9 hours 15 minutes). Hospital billing cutoff (06:00 PM) had passed, forcing overnight stay and automatic Rs. 24,000 additional day charge on 22-Dec-2026.`,
      },
      {
        id: '04_irdai_cashless_3h_circular.txt',
        title: 'IRDAI 2024 Master Circular — 3-Hour Final Discharge Authorization Mandate',
        category: 'irdai',
        date: '29-May-2024',
        stageAdded: 1,
        content: `IRDAI MASTER CIRCULAR ON HEALTH INSURANCE BUSINESS (29 MAY 2024)
CASHLESS TURNAROUND TIME MANDATES

1. FINAL DISCHARGE AUTHORIZATION TAT:
"TAT for cashless final bill authorization: Insurer shall grant final authorization within three hours of the receipt of discharge authorization request from the hospital."
"In no case, the policyholder shall be made to wait to be discharged from the Hospital. If there is any delay beyond three hours, the additional amount if any charged by the hospital shall be borne by the insurer from shareholder's fund."`,
      },
    ],
    actions: [
      {
        stage: 1,
        agent: 'PolicyReader',
        summary: 'Verify paid Consumables Shield Rider (Endorsement R-04) overriding base exclusions',
        idempotency_key: 'c3-s1-obs-rider',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Policyholder paid ₹2,850 for active Endorsement R-04 (Consumables Shield), which explicitly overrides base Annexure-II exclusions and covers IRDAI Lists I–IV consumables.',
        anchors: ['consumables_rider'],
        source_id: '01_zenith_policy_and_rider.txt',
        quote:
          'Notwithstanding base policy Annexure-II exclusions, the Insurer agrees to cover all medically necessary non-payable consumables listed under IRDAI Lists I, II, III, and IV',
        locator: 'Endorsement R-04 — Consumables Shield',
        constraint_ids: ['constraint_1', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'DenialAuditor',
        summary: 'Log ₹62,400 deduction (₹38.4K consumables + ₹24K extra day stay)',
        idempotency_key: 'c3-s1-obs-deduction',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Zenith deducted ₹38,400 citing Base Annexure-II (ignoring Rider R-04) and ₹24,000 for the 22-Dec extra room day.',
        anchors: ['consumables_rider', 'cashless_tat'],
        source_id: '02_zenith_deduction_memo.txt',
        quote:
          '1. Rs. 38,400 — Non-Medical Consumables: Disallowed under Base Policy Annexure-II (syringes, IV cannulas, infusion kits, PPE).',
        locator: 'Deduction Reason #1 — Settlement Memo',
        constraint_ids: ['constraint_1', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'DenialAuditor',
        summary: 'Verify hospital portal timestamps proving 9h 15m insurer delay triggered extra room day',
        idempotency_key: 'c3-s1-obs-tat-log',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'Hospital cashless portal log confirms final bill uploaded at 11:10 AM on 21-Dec-2026, while Zenith approved only at 08:25 PM (9 hours 15 minutes elapsed), triggering the ₹24,000 overnight room charge.',
        anchors: ['cashless_tat'],
        source_id: '03_hospital_tat_log_and_bill.txt',
        quote:
          'Insurer finally transmitted cashless approval (Elapsed turnaround: 9 hours 15 minutes). Hospital billing cutoff (06:00 PM) had passed, forcing overnight stay and automatic Rs. 24,000 additional day charge on 22-Dec-2026.',
        locator: 'Medanta Cashless Desk Audit Log',
        constraint_ids: ['constraint_1', 'constraint_2'],
      },
      {
        stage: 1,
        agent: 'IRDAIComplianceAgent',
        summary: 'Bind IRDAI 3-hour final discharge TAT mandate (insurer bears extra hospital charges)',
        idempotency_key: 'c3-s1-obs-irdai-tat',
        action: 'create',
        type: 'observation',
        standing: 'established',
        content:
          'IRDAI May 2024 Master Circular mandates final discharge authorization within 3 hours and obligates insurers to absorb any additional hospital charges caused by delay from shareholder funds.',
        anchors: ['cashless_tat'],
        source_id: '04_irdai_cashless_3h_circular.txt',
        quote:
          'If there is any delay beyond three hours, the additional amount if any charged by the hospital shall be borne by the insurer from shareholder\'s fund.',
        locator: 'IRDAI 2024 Master Circular — Cashless TAT Mandate',
        constraint_ids: ['constraint_1', 'constraint_2'],
      },
      {
        stage: 1,
        agent: 'ContradictionLinker',
        summary: 'Synthesize Contradictions: Ignored Paid Rider R-04 & 9h 15m Cashless TAT Breach',
        idempotency_key: 'c3-s1-claim-both',
        action: 'create',
        type: 'claim',
        standing: 'derived',
        content:
          'DUAL CONTRADICTION: (1) Deducting ₹38,400 under Base Annexure-II directly contradicts active paid Add-On Rider R-04; (2) Deducting ₹24,000 for the extra room day violates IRDAI\'s 3-hour discharge TAT rule because Zenith\'s own 9h 15m delay caused the stay.',
        anchors: ['consumables_rider', 'cashless_tat'],
        closure_basis: ['rec_001', 'rec_002', 'rec_003', 'rec_004'],
        links: [{ target_id: 'rec_002', kind: 'refutes' }],
        constraint_ids: ['constraint_2', 'constraint_3'],
      },
      {
        stage: 1,
        agent: 'DecisionGuard',
        summary: 'Commit Determination: Refund Full ₹62,400 Within 14 Days',
        idempotency_key: 'c3-s1-decision',
        action: 'create',
        type: 'decision',
        standing: 'established',
        content:
          'DETERMINATION: Demand full refund of ₹62,400 (₹38,400 under Endorsement R-04 + ₹24,000 from insurer shareholder fund under IRDAI 3-hour TAT mandate) via Zenith GRO within 14 days, failing which escalate to Insurance Ombudsman (Delhi).',
        anchors: ['final_rebuttal', 'cashless_tat'],
        closure_basis: ['rec_005'],
        constraint_ids: ['constraint_1', 'constraint_2', 'constraint_3'],
      },
    ],
  },
];
