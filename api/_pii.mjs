/* Internal Vercel helper (underscore-prefixed; not exposed as an HTTP endpoint).
 * Canonical server-side PII regex definitions, redaction, and Shared Notes guard.
 * All patterns in PII_PATTERNS are stateless (non-global); global matchers are
 * instantiated freshly per call via createGlobalRegex() to avoid lastIndex leaks.
 */

export const PII_PATTERNS = Object.freeze({
  fullSsn: /\b\d{3}-\d{2}-\d{4}\b/,
  maskedSsn: /(?:x{3}|\*{3})[- ]?(?:x{2}|\*{2})[- ]?\d{4}\b/i,
  labeledSsnLast4: /\b((?:last\s*(?:4|four)(?:\s*digits?)?\s*(?:of\s*(?:your\s*|the\s*)?)?(?:ssn|social(?:\s*security)?)|(?:ssn|social(?:\s*security)?)\s*(?:ending\s*in|last\s*(?:4|four)(?:\s*digits?)?|#|number)?)\s*[:#-]?\s*)\d{4}\b/i,
  usPhone: /(?:\+?1[-.\s]?)?(?:\((\d{3})\)|(\d{3}))[-.\s](\d{3})[-.\s](\d{4})\b/,
  email: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  longAccountNumber: /\b\d(?:[ -]?\d){8,18}\b/,
  labeledBankShort: /\b((?:routing|aba|account|acct|checking|savings|bank|debit(?:\s*card)?|credit(?:\s*card)?|card)\s*(?:number|num|no\.?|#|ending\s*in|last\s*(?:4|four)(?:\s*digits?)?)?\s*[:#-]?\s*)\d{4,8}\b/i,
  labeledBankAny: /\b(?:routing|aba|account|acct|checking|savings|bank|debit(?:\s*card)?|credit(?:\s*card)?|card)\s*(?:number|num|no\.?|#|ending\s*in|last\s*(?:4|four)(?:\s*digits?)?)?\s*[:#-]?\s*\d{4,19}\b/i,
  labeledCustomerName: /\b((?:Customer|Client|Caller|Full\s*Name|Name|customer|client|caller|full\s*name|name)\s*:\s*)([A-Z][a-z]{1,24}(?:\s+[A-Z][a-z]{1,24}){1,2})\b/,
  greetingFullName: /\b((?:Hi|Hello|Dear|Good\s+(?:morning|afternoon|evening)|hi|hello|dear|good\s+(?:morning|afternoon|evening))\s+(?:(?:Mr|Mrs|Ms|Miss|Dr|mr|mrs|ms|miss|dr)\.?\s+)?)([A-Z][a-z]{1,24}\s+[A-Z][a-z]{1,24})\b/,
  explicitDob: /\b(?:dob|date\s+of\s+birth|birthdate)\s*[:#-]?\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/i,
});

export const TOLL_FREE_OR_PLACEHOLDER_AREA_RE = /^(?:800|833|844|855|866|877|888|555|000)$/;
export const TOLL_FREE_10_DIGIT_RE = /^(?:800|833|844|855|866|877|888)/;
export const TOLL_FREE_11_DIGIT_RE = /^1(?:800|833|844|855|866|877|888)/;
export const PLACEHOLDER_EMAIL_DOMAIN_RE = /^(?:insertdba|example|sample|placeholder|yourdomain|company|domain)\./i;

function createGlobalRegex(pattern) {
  const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`;
  return new RegExp(pattern.source, flags);
}

export function redactSensitivePii(text) {
  let clean = String(text || '');
  // Mask full SSN patterns (xxx-xx-xxxx)
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.fullSsn), '[SSN]');
  // Mask partial/masked SSN patterns (xxx-xx-1234, ***-**-1234)
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.maskedSsn), '[SSN_LAST4]');
  // Mask spoken/written last 4 of SSN/Social
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.labeledSsnLast4), '$1[SSN_LAST4]');
  // Mask U.S. phone numbers before generic long-digit account numbers
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.usPhone), '[PHONE]');
  // Mask email addresses
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.email), '[EMAIL]');
  // Mask long account / card / routing-like numbers (9 to 19 digits)
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.longAccountNumber), '[ACCOUNT_NUM]');
  // Mask shorter banking / card ending-in or labeled account/routing numbers (4 to 8 digits)
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.labeledBankShort), '$1[BANK_INFO]');
  // Mask explicit customer/name labels (e.g. "Customer: Jane Doe", "Full Name: John Smith")
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.labeledCustomerName), '$1[NAME]');
  // Mask full names in direct greetings (e.g. "Hi John Smith,", "Dear Mrs. Jane Doe,")
  clean = clean.replace(createGlobalRegex(PII_PATTERNS.greetingFullName), '$1[NAME]');
  return clean;
}

export function detectSharedNotePii(text) {
  const src = String(text || '');
  if (!src.trim()) return [];
  const findings = [];
  const addFinding = label => {
    if (!findings.includes(label)) findings.push(label);
  };

  // Full SSN (xxx-xx-xxxx), masked SSN, or labeled SSN last 4
  if (
    PII_PATTERNS.fullSsn.test(src) ||
    PII_PATTERNS.maskedSsn.test(src) ||
    PII_PATTERNS.labeledSsnLast4.test(src)
  ) {
    addFinding('SSN');
  }

  // Personal email addresses (allow placeholder domains like insertdba.com / example.com)
  const emailMatches = src.match(createGlobalRegex(PII_PATTERNS.email)) || [];
  for (const em of emailMatches) {
    const domain = em.split('@')[1]?.toLowerCase() || '';
    if (!PLACEHOLDER_EMAIL_DOMAIN_RE.test(domain) && !domain.includes('insert')) {
      addFinding('email address');
      break;
    }
  }

  // Non-toll-free US phone numbers (allow 800/833/844/855/866/877/888 brand CS lines & 555/000 placeholders)
  const phoneRe = createGlobalRegex(PII_PATTERNS.usPhone);
  let pm;
  while ((pm = phoneRe.exec(src)) !== null) {
    const area = pm[1] || pm[2] || '';
    const exch = pm[3] || '';
    if (!TOLL_FREE_OR_PLACEHOLDER_AREA_RE.test(area) && exch !== '555' && exch !== '000') {
      addFinding('customer phone number');
      break;
    }
  }

  // Labeled bank / routing / account / card numbers or standalone 9-19 digit account/card numbers
  if (PII_PATTERNS.labeledBankAny.test(src)) {
    addFinding('bank/card number');
  } else {
    const longNums = src.match(createGlobalRegex(PII_PATTERNS.longAccountNumber)) || [];
    for (const num of longNums) {
      const digits = num.replace(/\D/g, '');
      if (digits.length === 10 && TOLL_FREE_10_DIGIT_RE.test(digits)) continue;
      if (digits.length === 11 && TOLL_FREE_11_DIGIT_RE.test(digits)) continue;
      addFinding('account/routing/card number');
      break;
    }
  }

  // Explicit Date of Birth
  if (PII_PATTERNS.explicitDob.test(src)) {
    addFinding('date of birth');
  }

  return findings;
}
