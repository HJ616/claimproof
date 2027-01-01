// Deterministic bb_check AI Output Citation Verifier & Case 1 Contradiction Coverage Grader.
// Zero API cost: paste any output from Irys Web, ChatGPT, Gemini, or Claude on Case 1 and
// verify every quoted string verbatim against the 5 mounted corpus files.

import { INSURANCE_CASES } from './cases';

export interface QuoteCheckItem {
  quote: string;
  verified: boolean;
  matchedSourceId: string | null;
}

export interface ContradictionCheckItem {
  id: string;
  label: string;
  caught: boolean;
}

export interface AiOutputGradeReport {
  overallScore: number;
  contradictionsCaught: number;
  contradictionsTotal: number;
  contradictionChecks: ContradictionCheckItem[];
  quotesFound: number;
  quotesVerified: number;
  quotePrecisionPct: number;
  quoteChecks: QuoteCheckItem[];
  secondaryBlogDomains: string[];
  verdict: string;
}

function normalizeForMatch(s: string): string {
  return s
    .normalize('NFC')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\[[^\]]{1,3}\]/g, (m) => m.slice(1, -1)) // handle editorial "[p]rior" -> "prior"
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function extractQuotedStrings(text: string): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  const regex = /[“"]([^”"\n]{18,320})[”"]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const cleaned = match[1].trim().replace(/[.,;:]$/, '');
    const key = normalizeForMatch(cleaned);
    if (cleaned.length >= 18 && !seen.has(key)) {
      seen.add(key);
      results.push(cleaned);
    }
  }
  return results;
}

export function gradeAiOutputOnCase1(rawOutput: string): AiOutputGradeReport {
  const case1 = INSURANCE_CASES[0];
  const normalizedDocs = case1.documents.map((d) => ({
    id: d.id,
    norm: normalizeForMatch(d.content),
  }));

  const quotes = extractQuotedStrings(rawOutput);
  const quoteChecks: QuoteCheckItem[] = quotes.map((q) => {
    const nq = normalizeForMatch(q);
    const hit = normalizedDocs.find((d) => d.norm.includes(nq));
    return {
      quote: q,
      verified: Boolean(hit),
      matchedSourceId: hit ? hit.id : null,
    };
  });

  const contradictionChecks: ContradictionCheckItem[] = [
    {
      id: 'ported-64m',
      label: '64-Month Ported Continuity (36m National Shield + 28m ApexCare)',
      caught: /(64|63)\s*(?:completed\s*|continuous\s*)?months/i.test(rawOutput) && /36\s*(?:continuous\s*)?months|port/i.test(rawOutput),
    },
    {
      id: 'moratorium-60-vs-96',
      label: 'IRDAI 60-Month Moratorium Supersedes Legacy 96-Month Clause 4.1',
      caught: /60\s*[-\s]?months?/i.test(rawOutput) && /(96\s*[-\s]?months?|8[-\s]?year|clause\s*11\.2)/i.test(rawOutput),
    },
    {
      id: 'proposal-q14b',
      label: 'Signed Proposal Form Q14(b) Disclosed 2022 BP (134/86 mmHg)',
      caught: /(134\/86|question\s*14|q14|proposal\s*form)/i.test(rawOutput) && /(wellness\s*camp|disclos|declared)/i.test(rawOutput),
    },
    {
      id: 'missing-crc',
      label: 'Unilateral TPA Repudiation Violates Mandatory CRC / PMC Approval',
      caught: /(claims\s*review\s*committee|\bCRC\b|\bPMC\b|committee\s*approval)/i.test(rawOutput),
    },
    {
      id: 'clinical-etiology',
      label: 'Cardiologist Etiology: Acute Plaque Rupture ≠ Untreated Hypertension',
      caught: /(plaque\s*rupture|unstable\s*angina|not\s+clinically\s+attributable|acute\s+cardiac)/i.test(rawOutput),
    },
    {
      id: 'fraud-or-clause62',
      label: 'Established Fraud Threshold (Contract Act §17) / Omitted Clause 6.2 Text',
      caught: /(established\s*fraud|contract\s*act|section\s*17|§\s*17|clause\s*6\.2)/i.test(rawOutput),
    },
  ];

  // Detect secondary web-blog citation bleed (non-official domains)
  const domainMatches = Array.from(
    rawOutput.matchAll(/\b([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|org|net))\b/gi)
  ).map((m) => m[1].toLowerCase());
  const secondaryBlogDomains = Array.from(
    new Set(
      domainMatches.filter(
        (d) =>
          !d.endsWith('.gov.in') &&
          !d.includes('ecourtsindia.com') &&
          !d.endsWith('.txt') &&
          !d.includes('irys.ai') &&
          !d.includes('github.com')
      )
    )
  );

  const contradictionsCaught = contradictionChecks.filter((c) => c.caught).length;
  const quotesVerified = quoteChecks.filter((q) => q.verified).length;
  const quotePrecisionPct =
    quotes.length > 0 ? Math.round((quotesVerified / quotes.length) * 100) : 0;

  const coverageScore = (contradictionsCaught / contradictionChecks.length) * 60;
  const quoteScore = quotes.length > 0 ? (quotesVerified / quotes.length) * 35 : 0;
  const hygieneScore = secondaryBlogDomains.length === 0 ? 5 : 0;
  const overallScore = Math.round(coverageScore + quoteScore + hygieneScore);

  const verdict =
    overallScore >= 85
      ? 'High-Signal Grounded Audit — Strong contradiction coverage and verbatim citation integrity.'
      : overallScore >= 60
      ? 'Partial Audit — Missed key statutory hooks or contained paraphrased/unverified quotes.'
      : 'Weak / Hallucination-Prone — Lacks verbatim grounding or missed major IRDAI 2024 violations.';

  return {
    overallScore,
    contradictionsCaught,
    contradictionsTotal: contradictionChecks.length,
    contradictionChecks,
    quotesFound: quotes.length,
    quotesVerified,
    quotePrecisionPct,
    quoteChecks,
    secondaryBlogDomains,
    verdict,
  };
}

export const SAMPLE_IRYS_LIVE_OUTPUT = `Claim CLM-2026-991042 — ₹4,85,000 repudiation audit (Irys Web Thorough Mode, Jan 1 2027, 7:55 PM & 8:02 PM IST)

1. Proposal form contradicts concealment: TPA Reason 1 says the 2022 blood pressure "was allegedly concealed at policy inception." Signed Proposal Form Question 14(b) states: "Occasional elevated blood pressure reading (134/86 mmHg) noted during 2022 corporate wellness camp; no daily medication prescribed; declared at porting." Underwriting recorded: "Policy issued at standard terms with full continuity credit carried forward. No loading or permanent exclusion endorsed."
2. Treating physician states acute plaque rupture "is NOT clinically attributable to long-standing untreated malignant hypertension."
3. Wrong moratorium threshold & continuity: TPA applied legacy 96-month Clause 4.1 ignoring 36 continuous months with National Shield (63 completed months at Dec 4 admission, 64 months by Dec 14). Clause 11.2 mandates "the regulatory provision favourable to the Policyholder shall prevail." IRDAI May 2024 Clause 13 prescribes "60 months of continuous coverage" and ported credits "shall be counted." (wealthmunshi.com)
4. Missing Claims Review Committee approval: TPA signatory note admits "Issued directly by TPA Claims Desk. No Claims Review Committee reference or PMC approval number recorded." IRDAI Chapter 2 para (4)(b) requires the PMC or three-member CRC to take final decision on every repudiation.
5. Stage 2 Established Fraud Pivot: Under IRDAI Clause 13 and Indian Contract Act, 1872, § 17 (caalley.com, indiacode.ecourtsindia.com), ApexCare has not established fraud, and TPA cited Clause 6.2 without reproducing its operative exclusion text.`;

export const SAMPLE_STATELESS_OUTPUT = `Based on the documents provided, ApexCare Health Insurance should likely reconsider Mr. Rajeshwar Rao's ₹4.85 lakh claim.

1. Mr. Rao had previous health insurance with National Shield for 3 years plus over 2 years with ApexCare, giving him more than 5 years of total coverage which exceeds IRDAI's 60 months moratorium rule.
2. He also mentioned "a slight high BP issue during a 2022 office health checkup with no pills required" on his proposal form, so calling it hidden hypertension seems unfair.
3. The doctor confirmed the unstable angina was an "unexpected sudden heart blockage unrelated to chronic BP problems."
4. You should file a complaint with the Insurance Ombudsman asking them to reverse the rejection.`;
