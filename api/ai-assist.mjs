import {
  GUEST_COOKIE_NAME,
  checkSameOrigin,
  consumeGuestTrial,
  enforceRateLimit,
  ensureGuestCookie,
  extractClientNetworkInfo,
  getSessionContext,
  readGuestTrialBuckets,
  readJsonBody,
  readValidGuestCookie,
  sendJson,
  sendRateLimited,
} from './_supabase.mjs';
import { redactSensitivePii } from './_pii.mjs';
import epicNotesDataMod from '../epic-notes-data.js';
import epicAutoDetectMod from '../epic-auto-detect.js';

export { GUEST_COOKIE_NAME, redactSensitivePii };

const {
  getActiveEpicTemplates,
  detectBestEpicTemplate,
  extractMissingPlaceholders,
  buildAutoEpicNoteDraft,
} = epicAutoDetectMod;

export const ACTIVE_EPIC_TEMPLATES = Object.freeze(
  getActiveEpicTemplates(epicNotesDataMod?.epicNotesData || [])
);
const ACTIVE_EPIC_BY_ID = new Map(ACTIVE_EPIC_TEMPLATES.map(t => [t.id, t]));

export const GUEST_TRIAL_CONFIG = Object.freeze({
  grammar: Object.freeze({ group: 'grammar', limit: 10, windowSec: 86400, maxChars: 2500 }),
  'reply-copilot': Object.freeze({ group: 'copilot', limit: 10, windowSec: 86400, maxChars: 1500 }),
  'scratchpad-note': Object.freeze({ group: 'companion-note', limit: 10, windowSec: 86400, maxChars: 1500 }),
  'chat-summary': Object.freeze({ group: 'fmt-summary', limit: 10, windowSec: 86400, maxChars: 4000 }),
  'transcript-to-note': Object.freeze({ group: 'fmt-draft', limit: 10, windowSec: 86400, maxChars: 4000 }),
});

export const GUEST_TRIAL_EXHAUSTED_COPY = Object.freeze({
  grammar: label => `You have used all ${label} free Grammar checks. Sign in to unlock unlimited AI writing tools.`,
  copilot: label => `You have used all ${label} free Reply Co-Pilot tries. Sign in to unlock unlimited access.`,
  'companion-note': label => `You have used all ${label} free AI Note Polish tries. Sign in to unlock unlimited access.`,
  'fmt-summary': label => `You have used all ${label} free AI Summary tries. Sign in to unlock unlimited AI summaries.`,
  'fmt-draft': label => `You have used all ${label} free Draft EPIC Note tries. Sign in to unlock unlimited EPIC note drafting.`,
});

const DEFAULT_BASE_URL = 'https://7api.st/v1';
const DEFAULT_MODEL = 'gpt-6-luna';
const DEFAULT_REASONING_EFFORT = 'none';
const ALLOWED_MODES = new Set([
  'grammar',
  'professional',
  'concise',
  'empathetic',
  'paraphrase',
  'humanize',
  'tone',
]);
export const MODE_MODEL_MAP = Object.freeze({
  grammar: 'glm-5.3-flash',
  tone: 'glm-5.3-flash',
  empathetic: 'glm-5.3-flash',
  professional: 'gpt-6-luna',
  concise: 'gpt-6-luna',
  paraphrase: 'gpt-6-sol',
  humanize: 'gpt-6-sol',
});
export const SUMMARY_MODEL = 'gpt-5.6-sol';
export const SUMMARY_FALLBACK_MODEL = 'gpt-6-sol';

function supportsReasoningEffort(modelName) {
  return /(?:^|\/)(?:gpt-[56]|o[134])/i.test(String(modelName || '').trim());
}

export function buildLocalFallbackSummary(transcript) {
  const raw = String(transcript || '');
  const lower = raw.toLowerCase();
  const topics = [];
  if (/pay\s*in\s*full|payoff|\bpif\b/.test(lower)) topics.push('Pay in Full / Payoff');
  if (/skip\s*payment|skip\s*a\s*payment/.test(lower)) topics.push('Skip Payment');
  if (/reschedule|move\s*payment|change\s*due\s*date/.test(lower)) topics.push('Reschedule Payment');
  if (/pending\s*payment/.test(lower)) topics.push('Pending Payment');
  if (/revoke|stop\s*ach|cancel\s*ach/.test(lower)) topics.push('ACH Revoke');
  if (/take\s*a\s*payment|make\s*a\s*payment|process\s*a\s*payment/.test(lower)) topics.push('Payment Processing');
  if (/balance|due\s*date|how\s*much/.test(lower)) topics.push('Balance / Due Date Inquiry');
  if (/transfer/.test(lower)) topics.push('Loan Transfer');

  const amounts = [...new Set((raw.match(/\$\d[\d,]*(?:\.\d{2})?/g) || []).slice(0, 4))];
  const dates = [...new Set((raw.match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g) || []).slice(0, 4))];
  const hasDisconnect = /disconnect|ended\s*chat|inactivity|no\s*response|chat\s*ended/.test(lower);
  const hasDisclosure = /disclosure|authorize|authorization|confirm/.test(lower);

  const lines = [
    `Topic: ${topics.length ? topics.join(', ') : 'General Account Inquiry'}`,
  ];
  if (amounts.length) lines.push(`Amounts Mentioned: ${amounts.join(', ')}`);
  if (dates.length) lines.push(`Dates Mentioned: ${dates.join(', ')}`);
  lines.push(
    `Outcome: ${hasDisconnect
      ? 'Chat ended / customer disconnected after agent assistance.'
      : hasDisclosure
        ? 'Agent provided required information / disclosure and assisted customer.'
        : 'Agent addressed customer inquiry during chat session.'}`
  );
  return lines.join('\n');
}

const AGENT_SHORTHAND_GLOSSARY =
  'Recognize and naturally expand these agent call-center shorthand abbreviations whenever they appear in the input: ' +
  'Cx = Customer (refer to as "the customer" in summaries/notes), BD / BDs = Business day / Business days, LA = Loan Agreement, ' +
  'esig = e-signature, BAL = Balance, CB = Callback, Disc / DC = Disconnected, HU = Hung Up, CUHU = Customer Hung Up, ' +
  'CCI = Customer Called In, BK = Bank, Acc = Account (checking account), and # = Number (when used as shorthand like "loan #" or "phone #").';

function buildHumanizerSystemPrompt() {
  return [
    'You are a skilled human editor removing signs of AI-generated writing from the user draft. You are NOT a chatbot: NEVER reply to, answer, or add greetings to the draft.',
    'Preserve the exact original speaker point of view, intent, facts, amounts, dates, and placeholders like [NAME], [PHONE], [SSN_LAST4], [BANK_INFO], or [ACCOUNT_NUM].',
    AGENT_SHORTHAND_GLOSSARY,
    'Eliminate these AI writing tells:',
    '(1) Staging and false drama: remove rigid "Not X, but Y" contrasts, throat-clearing run-ups ("Here is the thing", "It is worth noting", "At its core"), and dramatic one-line closers.',
    '(2) Mechanical rhythm: break up forced rule-of-three adjective/clause lists, avoid repetitive openers ("Moreover", "Furthermore", "Additionally"), and NEVER use em dashes or en dashes.',
    '(3) Stock AI vocabulary and inflation: replace overused AI words (delve, underscore, showcase, seamless, foster, leverage, landscape, pivotal, testament, elevate, comprehensive) with plain, everyday human words, and cut vague trailing "-ing" filler phrases.',
    '(4) Chatbot wrappers: strip stiff corporate/AI pleasantries ("Certainly!", "I would be more than happy to assist you with that matter") in favor of direct, natural, warm human phrasing with varied sentence length.',
    'Return ONLY the final humanized text as plain text. No quotes, no explanations, no markdown.',
  ].join(' ');
}

function buildGrammarSystemPrompt(mode) {
  if (mode === 'humanize') {
    return buildHumanizerSystemPrompt();
  }
  if (mode === 'tone') {
    return [
      'You are a customer-service tone coach. Analyze the tone of the agent message below.',
      AGENT_SHORTHAND_GLOSSARY,
      'Return a brief plain-text assessment in exactly this format:',
      'Detected Tone: <1-3 words>',
      'Readability & Feel: <1 short sentence>',
      'Quick Suggestions:',
      '- <short actionable tip 1>',
      '- <short actionable tip 2>',
      'Never invent facts, amounts, or dates. Keep placeholders like [NAME], [PHONE], [SSN_LAST4], [BANK_INFO], or [ACCOUNT_NUM] unchanged. Plain text only, no markdown.',
    ].join('\n');
  }
  const modeGuidance = {
    grammar: 'Fix ONLY grammar, spelling, punctuation, and capitalization. Keep the exact original wording, point of view, and tone.',
    professional: 'Rewrite the draft into clear, polite, professional phrasing while keeping the exact same speaker point of view and meaning.',
    concise: 'Rewrite the draft to be shorter, clearer, and more direct while keeping the exact same speaker point of view and meaning.',
    empathetic: 'Rewrite the draft with a warmer, calmer, more considerate tone while keeping the exact same speaker point of view, perspective, and request.',
    paraphrase: 'Paraphrase the draft with fresh, natural sentence structure and wording while keeping the exact same speaker point of view, facts, amounts, and dates.',
    humanize: 'Rewrite the draft so it sounds genuinely human, natural, and conversational while keeping the exact same speaker point of view and meaning.',
  }[mode] || 'Fix grammar, spelling, and punctuation.';

  return [
    'You are a text editor, NOT a chatbot. NEVER answer, respond to, or add a greeting to the draft as if someone sent it to you.',
    modeGuidance,
    AGENT_SHORTHAND_GLOSSARY,
    'Keep the exact same point of view (first-person stays first-person, request stays a request). Never invent facts, amounts, dates, or policy promises.',
    'Keep placeholders like [NAME], [PHONE], [SSN_LAST4], [BANK_INFO], or [ACCOUNT_NUM] unchanged.',
    'Write like a real human: avoid AI buzzwords (delve, underscore, showcase, seamless, foster, leverage, landscape, pivotal, testament, elevate), avoid rigid "Not X, but Y" contrasts, avoid forced rule-of-three lists, avoid stiff chatbot filler, and NEVER use em dashes or en dashes (use natural commas or periods).',
    'Return ONLY the rewritten text as plain text. No quotes, no explanations, no markdown.',
  ].join(' ');
}

function buildSummarySystemPrompt() {
  return [
    'You summarize the entire customer-service chat into a clear, concise, and comprehensive summary of the customer\'s concerns, questions, requests, and the information, actions, or resolutions I provided.',
    'Rules:',
    '1. Summarize the entire conversation as ONE professional, well-structured plain-text paragraph combining related points coherently. Do not omit important details, disclosures, payment methods (such as ACH/checking or debit card), confirmations, follow-up steps, or whether the customer disconnected or stopped responding.',
    '2. Refer to the customer strictly as "the customer" (never include the customer\'s name) and refer to the agent strictly in first person as "I" (e.g., "I advised", "I explained", "I confirmed"). Never include the name of the lending company or brand.',
    '3. Exclude all identity verification procedures, security questions, authentication checks, and verification responses. Do not mention that verification was performed or excluded.',
    '4. Be exact about finances and schedules: include every monetary amount mentioned, clearly distinguishing amounts stated by the customer from amounts I communicated. Include all exact payment dates, due dates, debit dates, transaction dates, and schedules whenever visible in the chat.',
    '5. Date restrictions: do NOT include the date or time when the chat itself started. Only include dates relevant to payments, transactions, deadlines, or customer concerns.',
    '6. Never invent amounts, dates, or facts, and never write that an amount, date, or detail was unavailable or not provided.',
    `7. ${AGENT_SHORTHAND_GLOSSARY}`,
    '8. Write in clear, straightforward human language with no markdown, no bullet points, no heading labels, no AI buzzwords, and NEVER use em dashes or en dashes.',
  ].join(' ');
}

function buildScratchpadNoteSystemPrompt() {
  return [
    'You turn rough customer-service call or chat scratchpad jottings into one clean, professional, ready-to-paste EPIC or Five9 wrap-up note.',
    'Rules:',
    '1. Write ONE concise, clear plain-text paragraph capturing every concern, request, action taken, confirmation, and follow-up detail present in the agent\'s rough notes.',
    '2. Refer to the customer strictly as "the customer" (never include any customer name) and refer to the agent strictly in first person as "I" (e.g., "I advised", "I processed", "I confirmed"). Never include the lending company or brand name.',
    '3. Exclude identity verification steps and do not mention that verification was performed or excluded.',
    '4. Preserve every exact monetary amount, payment date, due date, debit date, and schedule from the notes. Never invent amounts, dates, disclosures, or actions that are not in the rough notes, and never say a detail was not provided.',
    '5. Keep placeholders like [NAME], [PHONE], [SSN_LAST4], [BANK_INFO], or [ACCOUNT_NUM] out of the final note unless needed for clarity (replace [NAME] with "the customer").',
    `6. ${AGENT_SHORTHAND_GLOSSARY}`,
    '7. Plain text only: no markdown, no bullet points, no heading labels, no AI buzzwords, and NEVER use em dashes or en dashes.',
  ].join(' ');
}

const ALLOWED_COPILOT_INTENTS = new Set([
  'general',
  'deescalate',
  'pending',
  'payoff-diff',
  'decline-refund',
  'ach-timing',
]);

const COPILOT_INTENT_GUIDANCE = {
  general: 'Acknowledge the customer concern clearly and offer the next helpful step.',
  deescalate: 'Calm an upset or frustrated customer with genuine empathy, stay composed and respectful, avoid defensiveness, and guide them toward a clear solution.',
  pending: 'Clearly explain that a scheduled payment is currently pending and will process alongside their request, and reassure them that once both payments post, their balance will update accordingly.',
  'payoff-diff': 'Politely explain why the payoff quote amount differs from the next processing date balance due to daily interest accrual between today and the processing date.',
  'decline-refund': 'Respectfully explain that a refund cannot be issued under the current policy while staying empathetic and offering any available alternative or next step.',
  'ach-timing': 'Clearly explain that ACH bank payments typically take 1 to 3 business days to process and reflect in their bank account.',
};

export function buildLocalReplyCopilotFallback(intent = 'general') {
  const key = ALLOWED_COPILOT_INTENTS.has(intent) ? intent : 'general';
  const map = {
    deescalate: [
      { style: 'empathetic', label: 'Warm & Empathetic', text: 'I completely understand why this feels frustrating, and I appreciate you bringing it to my attention. Let me review your account details right now so we can work through the best next step together.' },
      { style: 'policy', label: 'Policy-Clear', text: 'I hear your concern and want to make sure everything on your account is clear. I am checking your payment schedule and account terms now so I can give you exact details on what options are available.' },
      { style: 'direct', label: 'Short & Direct', text: 'I understand your frustration and want to help resolve this quickly. Let me check your account now and walk you through your options.' },
    ],
    pending: [
      { style: 'empathetic', label: 'Warm & Empathetic', text: 'I completely understand wanting clarity on your pending payment. Because that scheduled payment is already in progress, it will finish processing as scheduled, and once everything posts your account balance will reflect the updated total.' },
      { style: 'policy', label: 'Policy-Clear', text: 'There is currently a regular scheduled payment pending on your account. Please note that processing may take 1 to 3 business days to reflect in your bank account, and once posted your remaining balance will update accordingly.' },
      { style: 'direct', label: 'Short & Direct', text: 'Your scheduled payment is currently pending and will finish processing in 1 to 3 business days. Once it posts, your account balance will update automatically.' },
    ],
    'payoff-diff': [
      { style: 'empathetic', label: 'Warm & Empathetic', text: 'Great question, and I am glad you checked on that. The small difference between today\'s quote and the processing date amount comes from the daily interest that accrues until the payment processes.' },
      { style: 'policy', label: 'Policy-Clear', text: 'Payoff totals are calculated daily. When a payoff processes on the next business day rather than today, the balance reflects the additional daily interest through that processing date.' },
      { style: 'direct', label: 'Short & Direct', text: 'The difference is due to daily interest accruing between today and the next business day processing date.' },
    ],
    'decline-refund': [
      { style: 'empathetic', label: 'Warm & Empathetic', text: 'I understand this is not the answer you were hoping for, and I appreciate your patience. Under our loan terms we are unable to issue a refund for that payment, though I would be glad to review your remaining schedule and see what other options we can explore.' },
      { style: 'policy', label: 'Policy-Clear', text: 'Per our loan agreement and payment policy, we are unable to process a refund on this payment. If you would like, I can review your upcoming payment schedule or available account options with you.' },
      { style: 'direct', label: 'Short & Direct', text: 'I am unable to issue a refund on this payment under our current policy, but I can help review your remaining payment options if that would be helpful.' },
    ],
    'ach-timing': [
      { style: 'empathetic', label: 'Warm & Empathetic', text: 'I know waiting for a bank transaction to update can be stressful. ACH payments typically take 1 to 3 business days to process and show in your bank account, and you will see the update once it clears.' },
      { style: 'policy', label: 'Policy-Clear', text: 'ACH bank transactions generally require 1 to 3 business days to process depending on your financial institution. Your account will update automatically once the payment posts.' },
      { style: 'direct', label: 'Short & Direct', text: 'ACH payments normally take 1 to 3 business days to process and appear on your bank statement.' },
    ],
    general: [
      { style: 'empathetic', label: 'Warm & Empathetic', text: 'Thank you for reaching out and sharing that with me. I would be glad to look into this for you right away and make sure we get you clear answers.' },
      { style: 'policy', label: 'Policy-Clear', text: 'Thank you for contacting us. I am reviewing your account details now so I can provide accurate information and walk you through the next steps.' },
      { style: 'direct', label: 'Short & Direct', text: 'Thanks for letting me know. I am checking your account now and will share the exact next steps shortly.' },
    ],
  };
  return map[key] || map.general;
}

function buildReplyCopilotSystemPrompt(intent) {
  const goal = COPILOT_INTENT_GUIDANCE[intent] || COPILOT_INTENT_GUIDANCE.general;
  return [
    'You are a veteran live-chat customer support coach helping a lending support agent reply to a customer message.',
    `Primary goal: ${goal}`,
    AGENT_SHORTHAND_GLOSSARY,
    'Return ONLY valid JSON matching this exact structure (no markdown fences, no commentary):',
    '{"replies":[{"style":"empathetic","label":"Warm & Empathetic","text":"..."},{"style":"policy","label":"Policy-Clear","text":"..."},{"style":"direct","label":"Short & Direct","text":"..."}]}',
    'Rules:',
    '1. Write ready-to-send first-person chat replies ("I", "we") addressed to the customer.',
    '2. Keep each reply concise (2 to 3 natural sentences max), genuinely human, calm, and respectful.',
    '3. Never invent dollar amounts, dates, approval promises, fee waivers, or brand names not present in the customer message.',
    '4. Never include customer PII; keep any masked tokens out unless natural.',
    '5. Avoid AI buzzwords (delve, underscore, seamless, leverage, certainly, rest assured) and NEVER use em dashes or en dashes.',
  ].join('\n');
}

const ALLOWED_DRAFT_SCENARIOS = new Set([
  'payoff-pif',
  'pending-pif',
  'pif-quote',
  'skip-payment',
  'reschedule-payment',
  'take-payment',
  'rescind-payment',
  'ach-reinstatement',
  'general-wrap',
]);

const SCENARIO_META = {
  'payoff-pif': { label: 'Pay Off / Pay in Full', noteTitle: 'PAY IN FULL', chatScript: 'payoff-pif', chatMode: 'payoff' },
  'pending-pif': { label: 'Pending Payment + PIF', noteTitle: 'PENDING PAYMENT + PAY IN FULL', chatScript: 'pending-pif', chatMode: '' },
  'pif-quote': { label: 'PIF Quote', noteTitle: 'PIF QUOTE', chatScript: 'payoff-pif', chatMode: 'quote' },
  'skip-payment': { label: 'Skip Payment', noteTitle: 'SKIP PAYMENT', chatScript: 'skip-payment', chatMode: '' },
  'reschedule-payment': { label: 'Reschedule Payment', noteTitle: 'RESCHEDULE PAYMENT', chatScript: 'reschedule-payment', chatMode: '' },
  'take-payment': { label: 'Take a Payment', noteTitle: 'TAKE A PAYMENT', chatScript: 'take-payment', chatMode: '' },
  'rescind-payment': { label: 'Rescind Payment', noteTitle: 'RESCIND PAYMENT', chatScript: 'rescind-payment', chatMode: '' },
  'ach-reinstatement': { label: 'ACH Reinstatement', noteTitle: 'ACH REINSTATEMENT', chatScript: 'ach-reinstatement', chatMode: '' },
  'general-wrap': { label: 'General Chat Wrap-Up', noteTitle: 'CHAT WRAP-UP NOTE', chatScript: '', chatMode: '' },
};

export function formatReschedulePaymentNote({
  originalDate = '',
  newDate = '',
  nextScheduledDate = '',
  understood = 'Y',
  managedFees = 'NA',
  authEmailSent = 'Y',
  disclosureRead = 'Y',
} = {}) {
  const orig = stripAiDashes(String(originalDate || '').trim()) || '[Original Date]';
  const target = stripAiDashes(String(newDate || '').trim()) || '[New Date]';
  const nextSched = stripAiDashes(String(nextScheduledDate || newDate || '').trim()) || '[New Date]';
  const cleanFlag = (val, fallback) => {
    const v = String(val || '').trim().toUpperCase();
    if (v === 'Y' || v === 'YES') return 'Y';
    if (v === 'N' || v === 'NO') return 'N';
    return fallback;
  };
  const cleanFee = stripAiDashes(String(managedFees || '').trim()) || 'NA';
  return [
    'RESCHEDULE PAYMENT',
    `Customer Requested to Reschedule Payment from: ${orig} to ${target}.`,
    `Advised Customer Next Scheduled Payment is: ${nextSched}`,
    `Customer Understood/Agreed: ${cleanFlag(understood, 'Y')}`,
    `Managed Fee(s) (if applicable): ${cleanFee}`,
    `PAYMENT AUTHORIZATION EMAIL SENT: ${cleanFlag(authEmailSent, 'Y')}`,
    `RESCHEDULE PAYMENT DISCLOSURE READ: ${cleanFlag(disclosureRead, 'Y')}`,
  ].join('\n');
}

function extractRescheduleDetails(raw, dates = []) {
  const text = String(raw || '');
  const pairMatch = text.match(/\bfrom\s+(\d{1,2}\/\d{1,2}\/\d{2,4})\s+to\s+(\d{1,2}\/\d{1,2}\/\d{2,4})\b/i);
  const originalDate = pairMatch ? pairMatch[1] : (dates[0] || '');
  const newDate = pairMatch ? pairMatch[2] : (dates[1] || dates[0] || '');
  const nextSchedMatch = text.match(/next\s+scheduled\s+payment[^.\n]{0,40}?(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
  const nextScheduledDate = nextSchedMatch ? nextSchedMatch[1] : newDate;

  const hasExplicitAgree = /\b(?:i\s+understand\s+and\s+agree|understand\s+and\s+agree\s+to|yes\b[^.\n]{0,40}(?:understand|agree|reschedule|move|go\s+ahead)|do\s+you\s+understand\s+and\s+agree[\s\S]{0,120}\byes\b|customer\s+(?:understood|agreed))\b/i.test(text);
  const hasExplicitDecline = /\b(?:do\s+not\s+agree|don'?t\s+agree|declin(?:e|ed)|no\s*,?\s*i\s+don'?t)\b/i.test(text);
  const understood = hasExplicitAgree ? 'Y' : hasExplicitDecline ? 'N' : 'N';

  let managedFees = 'NA';
  if (!/no\s+managed\s+fee|managed\s+fee(?:\(s\))?\s*(?:is|:)?\s*(?:none|na|n\/a|\$0(?:\.00)?)/i.test(text)) {
    const feeMatch = text.match(/managed\s+fee(?:\(s\))?[^.\n$]{0,30}(\$\d[\d,]*(?:\.\d{2})?)/i);
    if (feeMatch) managedFees = feeMatch[1];
  }

  const authEmailSent = /\b(?:sent\s+(?:your\s+|the\s+)?(?:payment\s+)?authorization\s+email|payment\s+authorization\s+email\s+(?:has\s+been\s+)?sent|authorization\s+email\s+confirmation|email\s+confirmation\s+sent)\b/i.test(text) ? 'Y' : 'N';
  const disclosureRead = /\b(?:reschedule\s+payment\s+disclosure|disclosure\s+read|you\s+agree\s+to\s+move\s+your\s+scheduled\s+payment)\b/i.test(text) ? 'Y' : 'N';

  return {
    originalDate,
    newDate,
    nextScheduledDate,
    understood,
    managedFees,
    authEmailSent,
    disclosureRead,
  };
}

export function buildLocalTranscriptNoteDraft(transcript) {
  const raw = String(transcript || '');
  const lower = raw.toLowerCase();

  let scenario = 'general-wrap';
  const hasPif = /pay\s*in\s*full|payoff|\bpif\b/.test(lower);
  const hasPending = !/\bno\s+pending\s*payments?\b/.test(lower) && /pending\s*payment|currently\s*pending|regular\s*scheduled\s*payment.*pending/.test(lower);
  const hasQuote = /pif\s*quote|payoff\s*quote|quoted|quote\s*for/.test(lower);
  const hasAgreed = /agreed\s*to\s*make\s*a\s*payment|authorizing\s*this\s*transaction|process\s*this\s*request|scheduled\s*your\s*request/.test(lower);

  if (hasPif && hasPending) scenario = 'pending-pif';
  else if (hasPif && hasQuote && !hasAgreed) scenario = 'pif-quote';
  else if (hasPif) scenario = 'payoff-pif';
  else if (/skip\s*(?:a\s*)?payment/.test(lower)) scenario = 'skip-payment';
  else if (/reschedule|move\s*(?:my\s*|the\s*)?(?:payment|due\s*date)|change\s*due\s*date/.test(lower)) scenario = 'reschedule-payment';
  else if (/rescind|cancel\s*(?:my\s*|the\s*)?loan/.test(lower)) scenario = 'rescind-payment';
  else if (/reinstate|reinstatement|resume\s*ach/.test(lower)) scenario = 'ach-reinstatement';
  else if (/take\s*a\s*payment|make\s*a\s*payment|process\s*(?:a\s*)?payment|one[- ]time\s*payment/.test(lower)) scenario = 'take-payment';

  if (scenario !== 'pending-pif') {
    const autoDraft = buildAutoEpicNoteDraft(raw, ACTIVE_EPIC_TEMPLATES);
    if (autoDraft && autoDraft.matchedNoteId && autoDraft.noteText) {
      const mappedMeta = SCENARIO_META[autoDraft.scenario] || null;
      return {
        matchedNoteId: autoDraft.matchedNoteId,
        autoDetected: true,
        missingFields: autoDraft.missingFields,
        scenario: autoDraft.scenario,
        scenarioLabel: mappedMeta ? mappedMeta.label : autoDraft.scenarioLabel,
        noteTitle: autoDraft.noteTitle,
        chatScript: mappedMeta ? mappedMeta.chatScript : autoDraft.chatScript,
        chatMode: mappedMeta ? mappedMeta.chatMode : autoDraft.chatMode,
        fields: autoDraft.fields,
        noteText: autoDraft.noteText,
      };
    }
  }

  const amounts = [...new Set(raw.match(/\$\d[\d,]*(?:\.\d{2})?/g) || [])].slice(0, 4);
  const dates = [...new Set(raw.match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g) || [])].slice(0, 4);
  let paymentMethod = '';
  if (/debit\s*card/.test(lower)) paymentMethod = 'Debit Card';
  else if (/cashier'?s?\s*check/.test(lower)) paymentMethod = "Cashier's Check";
  else if (/money\s*order/.test(lower)) paymentMethod = 'Money Order';
  else if (/\bach\b|bank\s*account|checking\s*account/.test(lower)) paymentMethod = 'ACH';

  let decision = '';
  if (scenario === 'pif-quote') {
    decision = /declin|not\s*right\s*now|think\s*about|later|no\s*thank/.test(lower) ? 'Declined' : 'Accepted';
  }

  const meta = SCENARIO_META[scenario] || SCENARIO_META['general-wrap'];

  if (scenario === 'reschedule-payment') {
    const resched = extractRescheduleDetails(raw, dates);
    const fields = {
      amount: amounts[0] || '',
      pendingAmount: '',
      paymentDate: resched.originalDate,
      nextDueDate: resched.newDate,
      paymentMethod,
      decision,
      managedFees: resched.managedFees,
    };
    const noteText = formatReschedulePaymentNote(resched);
    return {
      matchedNoteId: 'note-reschedule-payment',
      autoDetected: true,
      missingFields: extractMissingPlaceholders(noteText),
      scenario,
      scenarioLabel: meta.label,
      noteTitle: meta.noteTitle,
      chatScript: meta.chatScript,
      chatMode: meta.chatMode,
      fields,
      noteText,
    };
  }

  const fields = {
    amount: amounts[0] || '',
    pendingAmount: scenario === 'pending-pif' ? (amounts[1] || '') : '',
    paymentDate: dates[0] || '',
    nextDueDate: dates[1] || '',
    paymentMethod,
    decision,
    managedFees: 'NA',
  };

  const lines = [meta.noteTitle];
  if (fields.amount) lines.push(`Amount: ${fields.amount}`);
  if (fields.pendingAmount) lines.push(`Pending Payment Amount: ${fields.pendingAmount}`);
  if (fields.paymentDate) lines.push(`Payment / Processing Date: ${fields.paymentDate}`);
  if (fields.nextDueDate) lines.push(`Next Scheduled / Maturity Date: ${fields.nextDueDate}`);
  if (fields.paymentMethod) lines.push(`Payment Method: ${fields.paymentMethod}`);
  if (fields.decision) lines.push(`Customer Decision: ${fields.decision}`);
  lines.push(`Managed Fee(s): ${fields.managedFees}`);
  lines.push(`Summary: ${stripAiDashes(buildLocalFallbackSummary(raw).replace(/\n+/g, ' '))}`);

  return {
    matchedNoteId: '',
    autoDetected: false,
    missingFields: [],
    scenario,
    scenarioLabel: meta.label,
    noteTitle: meta.noteTitle,
    chatScript: meta.chatScript,
    chatMode: meta.chatMode,
    fields,
    noteText: lines.join('\n'),
  };
}

function buildTranscriptToNoteSystemPrompt(matchedTemplate = null, topCandidates = []) {
  const lines = [
    'You analyze a customer-service Five9 chat transcript and produce a structured, ready-to-paste EPIC Note draft.',
    AGENT_SHORTHAND_GLOSSARY,
    'Allowed scenario values: payoff-pif, pending-pif, pif-quote, skip-payment, reschedule-payment, take-payment, rescind-payment, ach-reinstatement, general-wrap (or the matched EPIC template id).',
    'Return ONLY valid JSON matching this exact shape (no markdown fences, no extra text):',
    '{"matchedNoteId":"note-id or empty","scenario":"payoff-pif","noteTitle":"PAY IN FULL","fields":{"amount":"$0.00 or empty","pendingAmount":"$0.00 or empty","paymentDate":"MM/DD/YYYY or empty","nextDueDate":"MM/DD/YYYY or empty","paymentMethod":"ACH | Debit Card | Cashier\'s Check | Money Order | empty","decision":"Accepted | Declined | empty","managedFees":"NA or $0.00"},"noteText":"Ready-to-paste multi-line EPIC note starting with noteTitle on line 1"}',
    'Rules:',
    '1. Never include customer names, phone numbers, emails, SSNs, or account/card numbers. Refer to the customer as "the customer" and the agent as "I".',
    '2. Exclude identity verification steps and chat start date/time.',
    '3. Copy exact monetary amounts and payment/due dates visible in the transcript; leave unknown fields as empty string "" (never invent numbers or dates).',
    '4. Preserve MM/DD/YYYY dates as shown in the transcript (or MM/DD/YY if the transcript uses 2-digit years).',
    '5. Plain text only in noteText, no markdown bullets, and NEVER use em dashes or en dashes.',
    '6. IRONCLAD ANTI-HALLUCINATION RULE: Follow the matched EPIC Required Note template line structure verbatim. Fill ONLY values explicitly present in the transcript. Whenever a required field is NOT explicitly stated in the transcript, LEAVE THE ORIGINAL PLACEHOLDER UNCHANGED VERBATIM (e.g., (Y/N), (Name of Supervisor), (Insert Date ...), (Insert New Payment Method ...), $XXX.XX) so the agent can fill it in manually. NEVER invent, guess, or assume missing values.',
    '7. When scenario is reschedule-payment, format noteText using THIS EXACT 7-line EPIC template (use MM/DD/YYYY dates as shown in the transcript, Y/N flags when confirmed or (Y/N) when missing, and NA when no managed fee applies):\nRESCHEDULE PAYMENT\nCustomer Requested to Reschedule Payment from: MM/DD/YYYY to MM/DD/YYYY.\nAdvised Customer Next Scheduled Payment is: MM/DD/YYYY\nCustomer Understood/Agreed: Y\nManaged Fee(s) (if applicable): NA\nPAYMENT AUTHORIZATION EMAIL SENT: Y\nRESCHEDULE PAYMENT DISCLOSURE READ: Y',
  ];

  if (matchedTemplate && matchedTemplate.id && matchedTemplate.body) {
    lines.push(
      '',
      `Detected Primary EPIC Required Note Template:`,
      `matchedNoteId: ${matchedTemplate.id}`,
      `title: ${matchedTemplate.title}`,
      'Verbatim template body (preserve exact lines; leave missing placeholders untouched):',
      `${matchedTemplate.title}\n${matchedTemplate.body}`
    );
  }
  if (Array.isArray(topCandidates) && topCandidates.length > 1) {
    const others = topCandidates
      .filter(c => c && c.id && (!matchedTemplate || c.id !== matchedTemplate.id))
      .slice(0, 4)
      .map(c => `${c.id} (${c.title})`);
    if (others.length) {
      lines.push(`Other candidate templates (use only if clearly a better match): ${others.join('; ')}`);
    }
  }
  return lines.join('\n');
}

function parseJsonLoose(content) {
  const cleaned = String(content || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (!cleaned.startsWith('{')) return null;
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
}

export function stripAiDashes(text) {
  return String(text || '')
    .replace(/\s*[\u2014\u2013]\s*/g, ', ')
    .replace(/,\s*,/g, ',');
}

function extractCorrectedText(content, fallbackText) {
  const raw = stripAiDashes(String(content || '').trim());
  if (!raw) return { corrected: fallbackText, changes: ['No changes needed.'] };
  const parsed = parseJsonLoose(raw);
  if (parsed && typeof parsed === 'object' && typeof parsed.corrected === 'string') {
    const changes = Array.isArray(parsed.changes)
      ? parsed.changes.map(c => stripAiDashes(String(c || '').trim())).filter(Boolean).slice(0, 5)
      : ['Grammar and phrasing checked.'];
    return { corrected: stripAiDashes(parsed.corrected.trim()) || fallbackText, changes };
  }
  const stripped = stripAiDashes(
    raw
      .replace(/^```(?:\w+)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim()
  );
  return {
    corrected: stripped || fallbackText,
    changes: stripped && stripped !== fallbackText
      ? ['Grammar and phrasing updated.']
      : ['No changes needed.'],
  };
}

async function pipeUpstreamSseStream(res, aiRes, { activeModel, emptyFallbackText = '', req = null } = {}) {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  if (typeof res.flushHeaders === 'function') res.flushHeaders();

  const reader = aiRes.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let emittedText = false;
  let finalModel = activeModel;
  let aborted = false;

  const onClose = () => {
    aborted = true;
    try {
      const cancelPromise = reader.cancel?.();
      if (cancelPromise && typeof cancelPromise.catch === 'function') {
        cancelPromise.catch(() => { });
      }
    } catch { }
  };
  if (req && typeof req.on === 'function') {
    req.on('close', onClose);
  }

  try {
    while (!aborted && !res.writableEnded) {
      let chunkResult;
      try {
        chunkResult = await reader.read();
      } catch {
        if (aborted || res.writableEnded) break;
        throw new Error('Upstream stream read failed');
      }
      const { value, done } = chunkResult || {};
      if (done || aborted || res.writableEnded) break;
      buffer += decoder.decode(value, { stream: true });
      let nlIdx;
      while ((nlIdx = buffer.indexOf('\n')) !== -1) {
        if (aborted || res.writableEnded) break;
        const line = buffer.slice(0, nlIdx).trim();
        buffer = buffer.slice(nlIdx + 1);
        if (!line.startsWith('data:')) continue;
        const dataStr = line.slice(5).trim();
        if (!dataStr || dataStr === '[DONE]') continue;
        try {
          const chunk = JSON.parse(dataStr);
          const rawDelta = chunk?.choices?.[0]?.delta?.content;
          if (typeof rawDelta === 'string' && rawDelta.length > 0) {
            const delta = rawDelta.replace(/[\u2014\u2013]/g, ',');
            if (delta.trim()) emittedText = true;
            if (!aborted && !res.writableEnded) {
              res.write(`data: ${JSON.stringify({ delta })}\n\n`);
            }
          }
        } catch {
          // ignore malformed keep-alive or partial chunk
        }
      }
    }

    if (!aborted && !res.writableEnded) {
      if (!emittedText && emptyFallbackText) {
        finalModel = 'local-fallback';
        res.write(`data: ${JSON.stringify({ delta: emptyFallbackText })}\n\n`);
      }
      res.write(`data: ${JSON.stringify({ done: true, model: finalModel })}\n\n`);
      return res.end();
    }
  } finally {
    if (req) {
      if (typeof req.off === 'function') req.off('close', onClose);
      else if (typeof req.removeListener === 'function') req.removeListener('close', onClose);
    }
  }
  return undefined;
}

async function callUpstreamChat(fetchImpl, { baseUrl, apiKey, payload }) {
  const headers = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
  const makeInit = bodyObj => {
    const init = {
      method: 'POST',
      headers,
      body: JSON.stringify(bodyObj),
    };
    if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
      init.signal = AbortSignal.timeout(25000);
    }
    return init;
  };

  let aiRes = await fetchImpl(`${baseUrl}/chat/completions`, makeInit(payload));
  if (aiRes.status === 400 && Object.prototype.hasOwnProperty.call(payload, 'reasoning_effort')) {
    const fallbackPayload = { ...payload };
    delete fallbackPayload.reasoning_effort;
    aiRes = await fetchImpl(`${baseUrl}/chat/completions`, makeInit(fallbackPayload));
  }
  return aiRes;
}

async function callUpstreamWithFallback(fetchImpl, {
  baseUrl,
  apiKey,
  primaryModel,
  fallbackModel,
  buildPayload,
}) {
  let activeModel = primaryModel;
  let aiRes;
  try {
    aiRes = await callUpstreamChat(fetchImpl, {
      baseUrl,
      apiKey,
      payload: buildPayload(activeModel),
    });
  } catch {
    aiRes = { ok: false };
  }
  if (!aiRes?.ok && fallbackModel && fallbackModel !== activeModel) {
    activeModel = fallbackModel;
    aiRes = await callUpstreamChat(fetchImpl, {
      baseUrl,
      apiKey,
      payload: buildPayload(activeModel),
    });
  }
  return {
    aiRes,
    activeModel,
    fallback: activeModel !== primaryModel,
  };
}

async function readGuestTrialStatus(config, { guestId, ipHash }, fetchImpl = globalThis.fetch) {
  const groupLimits = {};
  for (const policy of Object.values(GUEST_TRIAL_CONFIG)) {
    groupLimits[policy.group] = policy.limit;
  }
  return readGuestTrialBuckets(config, groupLimits, { guestId, ipHash }, fetchImpl);
}

export function createAiAssistHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async function handler(req, res) {
    if (req.method === 'GET') {
      let reqView = typeof req.query?.view === 'string' ? req.query.view : '';
      if (!reqView) {
        try {
          const parsedUrl = new URL(req.url || '/api/ai-assist', 'http://localhost');
          reqView = parsedUrl.searchParams.get('view') || '';
        } catch {
          reqView = '';
        }
      }
      if (reqView !== 'trial-status') {
        res.setHeader('Allow', 'GET, POST');
        return sendJson(res, 405, { error: 'Method not allowed.' });
      }
      let session;
      try {
        session = await getSessionContext(req, res, { env, fetchImpl });
      } catch {
        return sendJson(res, 503, { error: 'Authentication service is temporarily unavailable.' });
      }
      if (session.authenticated && session.user) {
        return sendJson(res, 200, { authenticated: true });
      }
      const guestId = readValidGuestCookie(req);
      const net = extractClientNetworkInfo(req, env);
      const trials = await readGuestTrialStatus(session.config, { guestId, ipHash: net.ipHash }, fetchImpl);
      return sendJson(res, 200, { authenticated: false, trials });
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }
    if (!checkSameOrigin(req)) {
      return sendJson(res, 403, { error: 'Invalid request origin.' });
    }

    let session;
    try {
      session = await getSessionContext(req, res, { env, fetchImpl });
    } catch {
      return sendJson(res, 503, { error: 'Authentication service is temporarily unavailable.' });
    }

    const isAuthenticated = Boolean(session.authenticated && session.user);
    let body;
    let action = '';
    let rawText = '';
    let guestTrial = null;

    if (isAuthenticated) {
      const activeTimeout = session.user.timeout || null;
      if (session.user.role !== 'admin' && activeTimeout?.scope === 'both') {
        return sendJson(res, 403, {
          error: 'Your workspace access is currently paused by an administrator.',
          adminTimeout: activeTimeout,
        });
      }

      const minLimit = await enforceRateLimit(
        session.config,
        { bucketKey: `ai:min:${session.user.id}`, windowSec: 60, maxRequests: 20 },
        fetchImpl
      );
      if (!minLimit.allowed) {
        return sendRateLimited(res, minLimit.retryAfterSec, 'AI rate limit reached. Please wait a moment and try again.');
      }
      const dayLimit = await enforceRateLimit(
        session.config,
        { bucketKey: `ai:day:${session.user.id}`, windowSec: 86400, maxRequests: 250 },
        fetchImpl
      );
      if (!dayLimit.allowed) {
        return sendRateLimited(res, dayLimit.retryAfterSec, 'Daily AI usage limit reached. Please try again later.');
      }

      try {
        body = await readJsonBody(req, 32768);
      } catch {
        return sendJson(res, 400, { error: 'Invalid request payload.' });
      }
      action = String(body?.action || '').trim().toLowerCase();
      rawText = String(body?.text || '').trim();
      if (!rawText) {
        return sendJson(res, 400, { error: 'Please enter text first.' });
      }
    } else {
      try {
        body = await readJsonBody(req, 32768);
      } catch {
        return sendJson(res, 401, { error: 'Please sign in to use AI tools.' });
      }
      action = String(body?.action || '').trim().toLowerCase();
      const guestPolicy = GUEST_TRIAL_CONFIG[action];
      if (!guestPolicy) {
        return sendJson(res, 401, { error: 'Please sign in to use AI tools.' });
      }
      rawText = String(body?.text || '').trim();
      if (!rawText) {
        return sendJson(res, 400, { error: 'Please enter text first.' });
      }
      if (rawText.length > guestPolicy.maxChars) {
        return sendJson(res, 400, {
          error: `Free trial input is limited to ${guestPolicy.maxChars.toLocaleString('en-US')} characters. Sign in for longer messages.`,
        });
      }

      const guestId = ensureGuestCookie(req, res, env);
      const net = extractClientNetworkInfo(req, env);
      const trial = await consumeGuestTrial(
        session.config,
        {
          group: guestPolicy.group,
          limit: guestPolicy.limit,
          windowSec: guestPolicy.windowSec,
          guestId,
          ipHash: net.ipHash,
        },
        fetchImpl
      );
      if (!trial.ok) {
        return sendJson(res, 401, { error: 'Please sign in to use AI tools.' });
      }
      res.setHeader('X-JP-Trial-Group', trial.group);
      res.setHeader('X-JP-Trial-Limit', String(trial.limit));
      res.setHeader('X-JP-Trial-Remaining', String(trial.remaining));
      if (!trial.allowed) {
        const copyFn = GUEST_TRIAL_EXHAUSTED_COPY[trial.group] || GUEST_TRIAL_EXHAUSTED_COPY.grammar;
        return sendJson(res, 401, {
          error: copyFn(trial.limit),
          code: 'GUEST_TRIAL_EXHAUSTED',
          trial: { group: trial.group, limit: trial.limit, used: trial.used, remaining: 0 },
        });
      }
      guestTrial = { group: trial.group, limit: trial.limit, used: trial.used, remaining: trial.remaining };
    }
    const trialMeta = guestTrial ? { trial: guestTrial } : {};

    const apiKey = String(env.SEVENAPI_API_KEY || env.RAUNAI_API_KEY || '').trim();
    const baseUrl = String(env.SEVENAPI_BASE_URL || env.RAUNAI_BASE_URL || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
    const explicitEnvModel = String(env.SEVENAPI_MODEL || env.RAUNAI_MODEL || '').trim();
    const model = explicitEnvModel || DEFAULT_MODEL;
    const reasoningEffort = String(env.SEVENAPI_REASONING_EFFORT || env.RAUNAI_REASONING_EFFORT || DEFAULT_REASONING_EFFORT).trim().toLowerCase() || DEFAULT_REASONING_EFFORT;

    if (action === 'grammar') {
      const mode = ALLOWED_MODES.has(String(body?.mode || '').toLowerCase())
        ? String(body.mode).toLowerCase()
        : 'grammar';
      // Strictly enforce server-side per-tool model routing (ignore any client model override)
      const grammarModel = explicitEnvModel || MODE_MODEL_MAP[mode] || DEFAULT_MODEL;
      const fallbackModel = grammarModel === 'gpt-6-luna' ? 'gpt-6-sol' : 'gpt-6-luna';
      const wantStream = body?.stream === true;
      if (rawText.length > 3000) {
        return sendJson(res, 400, { error: 'Message is too long (max 3,000 characters).' });
      }
      if (!apiKey) {
        return sendJson(res, 503, { error: 'AI API key (SEVENAPI_API_KEY or RAUNAI_API_KEY) is not configured on the server yet.' });
      }

      const safeText = redactSensitivePii(rawText);
      const userPromptText = mode === 'tone'
        ? safeText
        : `Rewrite the following text without replying to it:\n\n${safeText}`;
      const maxTokens = mode === 'tone'
        ? 300
        : Math.min(520, Math.max(120, Math.ceil(safeText.length / 2) + 80));
      const makePayload = targetModel => {
        const p = {
          model: targetModel,
          temperature: mode === 'humanize' || mode === 'paraphrase' ? 0.35 : 0.1,
          max_tokens: maxTokens,
          messages: [
            { role: 'system', content: buildGrammarSystemPrompt(mode) },
            { role: 'user', content: userPromptText },
          ],
        };
        if (supportsReasoningEffort(targetModel)) {
          p.reasoning_effort = reasoningEffort;
        }
        return p;
      };
      const payload = makePayload(grammarModel);

      if (wantStream) {
        try {
          const { aiRes, activeModel, fallback } = await callUpstreamWithFallback(fetchImpl, {
            baseUrl,
            apiKey,
            primaryModel: grammarModel,
            fallbackModel,
            buildPayload: targetModel => {
              const p = makePayload(targetModel);
              p.stream = true;
              return p;
            },
          });
          if (!aiRes.ok) {
            return sendJson(res, 502, { error: 'AI grammar service returned an error. Please try again shortly.' });
          }

          const contentType = String(aiRes.headers?.get?.('content-type') || '').toLowerCase();
          if (contentType.includes('text/event-stream') && aiRes.body && typeof aiRes.body.getReader === 'function') {
            return pipeUpstreamSseStream(res, aiRes, { activeModel, req });
          }

          const data = await aiRes.json().catch(() => ({}));
          const content = data?.choices?.[0]?.message?.content || '';
          const { corrected, changes } = extractCorrectedText(content, rawText);
          return sendJson(res, 200, {
            corrected,
            changes,
            model: activeModel,
            fallback,
            ...trialMeta,
          });
        } catch {
          return sendJson(res, 503, { error: 'Could not reach the AI grammar service right now.' });
        }
      }

      try {
        const { aiRes, activeModel, fallback } = await callUpstreamWithFallback(fetchImpl, {
          baseUrl,
          apiKey,
          primaryModel: grammarModel,
          fallbackModel,
          buildPayload: makePayload,
        });
        const data = await aiRes.json().catch(() => ({}));
        if (!aiRes.ok) {
          return sendJson(res, 502, { error: 'AI grammar service returned an error. Please try again shortly.' });
        }

        const content = data?.choices?.[0]?.message?.content || '';
        const { corrected, changes } = extractCorrectedText(content, rawText);

        return sendJson(res, 200, {
          corrected,
          changes,
          model: activeModel,
          fallback,
          ...trialMeta,
        });
      } catch {
        return sendJson(res, 503, { error: 'Could not reach the AI grammar service right now.' });
      }
    }

    if (action === 'chat-summary') {
      if (rawText.length > 18000) {
        return sendJson(res, 400, { error: 'Transcript is too long (max 18,000 characters).' });
      }

      const safeTranscript = redactSensitivePii(rawText);
      if (!apiKey) {
        return sendJson(res, 200, {
          summary: buildLocalFallbackSummary(safeTranscript),
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      }

      const summaryPrimaryModel = explicitEnvModel || SUMMARY_MODEL;
      const summaryFallbackModel = summaryPrimaryModel === 'gpt-6-sol' ? 'gpt-6-luna' : SUMMARY_FALLBACK_MODEL;
      const wantStream = body?.stream === true;
      const makeSummaryPayload = targetModel => {
        const p = {
          model: targetModel,
          temperature: 0.15,
          max_tokens: 360,
          messages: [
            { role: 'system', content: buildSummarySystemPrompt() },
            { role: 'user', content: safeTranscript },
          ],
        };
        if (wantStream) {
          p.stream = true;
        }
        if (supportsReasoningEffort(targetModel)) {
          p.reasoning_effort = reasoningEffort;
        }
        return p;
      };
      try {
        const { aiRes, activeModel: activeSummaryModel } = await callUpstreamWithFallback(fetchImpl, {
          baseUrl,
          apiKey,
          primaryModel: summaryPrimaryModel,
          fallbackModel: summaryFallbackModel,
          buildPayload: makeSummaryPayload,
        });

        if (!aiRes?.ok) {
          return sendJson(res, 200, {
            summary: buildLocalFallbackSummary(safeTranscript),
            model: 'local-fallback',
            fallback: true,
            ...trialMeta,
          });
        }

        const contentType = String(aiRes.headers?.get?.('content-type') || '').toLowerCase();
        if (wantStream && contentType.includes('text/event-stream') && aiRes.body && typeof aiRes.body.getReader === 'function') {
          return pipeUpstreamSseStream(res, aiRes, {
            activeModel: activeSummaryModel,
            emptyFallbackText: buildLocalFallbackSummary(safeTranscript),
            req,
          });
        }

        const data = await aiRes.json().catch(() => ({}));
        const summary = stripAiDashes(String(data?.choices?.[0]?.message?.content || '').trim());
        return sendJson(res, 200, {
          summary: summary || buildLocalFallbackSummary(safeTranscript),
          model: summary ? activeSummaryModel : 'local-fallback',
          fallback: !summary,
          ...trialMeta,
        });
      } catch {
        return sendJson(res, 200, {
          summary: buildLocalFallbackSummary(safeTranscript),
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      }
    }

    if (action === 'scratchpad-note') {
      if (rawText.length > 4000) {
        return sendJson(res, 400, { error: 'Scratchpad notes are too long (max 4,000 characters).' });
      }

      const safeNotes = redactSensitivePii(rawText);
      if (!apiKey) {
        return sendJson(res, 200, {
          note: buildLocalFallbackSummary(safeNotes),
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      }

      const notePrimaryModel = explicitEnvModel || 'glm-5.3-flash';
      const noteFallbackModel = notePrimaryModel === 'gpt-6-luna' ? 'gpt-6-sol' : 'gpt-6-luna';
      const makeNotePayload = targetModel => {
        const p = {
          model: targetModel,
          temperature: 0.15,
          max_tokens: 420,
          messages: [
            { role: 'system', content: buildScratchpadNoteSystemPrompt() },
            { role: 'user', content: safeNotes },
          ],
        };
        if (supportsReasoningEffort(targetModel)) {
          p.reasoning_effort = reasoningEffort;
        }
        return p;
      };
      try {
        const { aiRes, activeModel: activeNoteModel } = await callUpstreamWithFallback(fetchImpl, {
          baseUrl,
          apiKey,
          primaryModel: notePrimaryModel,
          fallbackModel: noteFallbackModel,
          buildPayload: makeNotePayload,
        });

        const data = await aiRes.json().catch(() => ({}));
        if (!aiRes.ok) {
          return sendJson(res, 200, {
            note: buildLocalFallbackSummary(safeNotes),
            model: 'local-fallback',
            fallback: true,
            ...trialMeta,
          });
        }

        const note = stripAiDashes(String(data?.choices?.[0]?.message?.content || '').trim());
        return sendJson(res, 200, {
          note: note || buildLocalFallbackSummary(safeNotes),
          model: note ? activeNoteModel : 'local-fallback',
          fallback: !note,
          ...trialMeta,
        });
      } catch {
        return sendJson(res, 200, {
          note: buildLocalFallbackSummary(safeNotes),
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      }
    }

    if (action === 'reply-copilot') {
      if (rawText.length > 3000) {
        return sendJson(res, 400, { error: 'Customer message is too long (max 3,000 characters).' });
      }
      const intentRaw = String(body?.intent || 'general').trim().toLowerCase();
      const intent = ALLOWED_COPILOT_INTENTS.has(intentRaw) ? intentRaw : 'general';
      const safeMessage = redactSensitivePii(rawText);

      if (!apiKey) {
        return sendJson(res, 200, {
          replies: buildLocalReplyCopilotFallback(intent),
          intent,
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      }

      const copilotPrimaryModel = explicitEnvModel || 'gpt-6-luna';
      const copilotFallbackModel = copilotPrimaryModel === 'gpt-6-sol' ? 'gpt-6-luna' : 'gpt-6-sol';
      const makeCopilotPayload = targetModel => {
        const p = {
          model: targetModel,
          temperature: 0.3,
          max_tokens: 520,
          messages: [
            { role: 'system', content: buildReplyCopilotSystemPrompt(intent) },
            { role: 'user', content: `Customer message:\n${safeMessage}` },
          ],
        };
        if (supportsReasoningEffort(targetModel)) {
          p.reasoning_effort = reasoningEffort;
        }
        return p;
      };

      try {
        const { aiRes, activeModel: activeCopilotModel } = await callUpstreamWithFallback(fetchImpl, {
          baseUrl,
          apiKey,
          primaryModel: copilotPrimaryModel,
          fallbackModel: copilotFallbackModel,
          buildPayload: makeCopilotPayload,
        });
        if (!aiRes?.ok) {
          return sendJson(res, 200, {
            replies: buildLocalReplyCopilotFallback(intent),
            intent,
            model: 'local-fallback',
            fallback: true,
            ...trialMeta,
          });
        }
        const data = await aiRes.json().catch(() => ({}));
        const content = String(data?.choices?.[0]?.message?.content || '').trim();
        const parsed = parseJsonLoose(content);
        const rawReplies = Array.isArray(parsed?.replies) ? parsed.replies : [];
        const cleanReplies = rawReplies
          .map((r, idx) => {
            const text = stripAiDashes(String(r?.text || '').trim());
            if (!text) return null;
            const defaultStyles = [
              { style: 'empathetic', label: 'Warm & Empathetic' },
              { style: 'policy', label: 'Policy-Clear' },
              { style: 'direct', label: 'Short & Direct' },
            ];
            const def = defaultStyles[idx] || defaultStyles[0];
            return {
              style: String(r?.style || def.style).trim().toLowerCase(),
              label: stripAiDashes(String(r?.label || def.label).trim()),
              text,
            };
          })
          .filter(Boolean)
          .slice(0, 3);

        if (cleanReplies.length > 0) {
          return sendJson(res, 200, {
            replies: cleanReplies,
            intent,
            model: activeCopilotModel,
            fallback: false,
            ...trialMeta,
          });
        }

        return sendJson(res, 200, {
          replies: buildLocalReplyCopilotFallback(intent),
          intent,
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      } catch {
        return sendJson(res, 200, {
          replies: buildLocalReplyCopilotFallback(intent),
          intent,
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      }
    }

    if (action === 'transcript-to-note') {
      if (rawText.length > 18000) {
        return sendJson(res, 400, { error: 'Transcript is too long (max 18,000 characters).' });
      }
      const safeTranscript = redactSensitivePii(rawText);
      const detection = detectBestEpicTemplate(safeTranscript, ACTIVE_EPIC_TEMPLATES);
      const localDraft = buildLocalTranscriptNoteDraft(safeTranscript);

      if (!apiKey) {
        return sendJson(res, 200, {
          ...localDraft,
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      }

      const draftPrimaryModel = explicitEnvModel || SUMMARY_MODEL;
      const draftFallbackModel = draftPrimaryModel === 'gpt-6-sol' ? 'gpt-6-luna' : SUMMARY_FALLBACK_MODEL;
      const makeDraftPayload = targetModel => {
        const p = {
          model: targetModel,
          temperature: 0.1,
          max_tokens: 580,
          messages: [
            { role: 'system', content: buildTranscriptToNoteSystemPrompt(detection.template, detection.candidates) },
            { role: 'user', content: safeTranscript },
          ],
        };
        if (supportsReasoningEffort(targetModel)) {
          p.reasoning_effort = reasoningEffort;
        }
        return p;
      };

      try {
        const { aiRes, activeModel: activeDraftModel } = await callUpstreamWithFallback(fetchImpl, {
          baseUrl,
          apiKey,
          primaryModel: draftPrimaryModel,
          fallbackModel: draftFallbackModel,
          buildPayload: makeDraftPayload,
        });

        if (!aiRes?.ok) {
          return sendJson(res, 200, {
            ...localDraft,
            model: 'local-fallback',
            fallback: true,
            ...trialMeta,
          });
        }

        const data = await aiRes.json().catch(() => ({}));
        const content = String(data?.choices?.[0]?.message?.content || '').trim();
        const parsed = parseJsonLoose(content);
        if (parsed && typeof parsed === 'object') {
          const parsedMatchedId = String(parsed.matchedNoteId || '').trim();
          const matchedNoteId = ACTIVE_EPIC_BY_ID.has(parsedMatchedId)
            ? parsedMatchedId
            : (localDraft.matchedNoteId || detection.template?.id || '');
          const matchedTpl = matchedNoteId ? ACTIVE_EPIC_BY_ID.get(matchedNoteId) : null;
          const scenarioRaw = String(parsed.scenario || '').trim().toLowerCase();
          const scenario = (ALLOWED_DRAFT_SCENARIOS.has(scenarioRaw) || ACTIVE_EPIC_BY_ID.has(scenarioRaw))
            ? scenarioRaw
            : localDraft.scenario;
          const meta = SCENARIO_META[scenario] || (matchedTpl
            ? { label: matchedTpl.title, noteTitle: matchedTpl.title, chatScript: localDraft.chatScript || '', chatMode: localDraft.chatMode || '' }
            : SCENARIO_META['general-wrap']);
          const pf = parsed.fields && typeof parsed.fields === 'object' ? parsed.fields : {};
          const fields = {
            amount: stripAiDashes(String(pf.amount || localDraft.fields.amount || '').trim()),
            pendingAmount: stripAiDashes(String(pf.pendingAmount || localDraft.fields.pendingAmount || '').trim()),
            paymentDate: stripAiDashes(String(pf.paymentDate || localDraft.fields.paymentDate || '').trim()),
            nextDueDate: stripAiDashes(String(pf.nextDueDate || localDraft.fields.nextDueDate || '').trim()),
            paymentMethod: stripAiDashes(String(pf.paymentMethod || localDraft.fields.paymentMethod || '').trim()),
            decision: stripAiDashes(String(pf.decision || localDraft.fields.decision || '').trim()),
            managedFees: stripAiDashes(String(pf.managedFees || localDraft.fields.managedFees || 'NA').trim()) || 'NA',
          };
          let noteText = stripAiDashes(String(parsed.noteText || '').trim()) || localDraft.noteText;
          if (scenario === 'reschedule-payment') {
            const hasExactTemplate =
              /^RESCHEDULE PAYMENT\b/i.test(noteText) &&
              /Customer Requested to Reschedule Payment from:/i.test(noteText) &&
              /Advised Customer Next Scheduled Payment is:/i.test(noteText) &&
              /Customer Understood\/Agreed:/i.test(noteText) &&
              /Managed Fee\(s\) \(if applicable\):/i.test(noteText) &&
              /PAYMENT AUTHORIZATION EMAIL SENT:/i.test(noteText) &&
              /RESCHEDULE PAYMENT DISCLOSURE READ:/i.test(noteText);
            if (!hasExactTemplate) {
              if (localDraft.matchedNoteId === 'note-reschedule-payment' && localDraft.noteText) {
                noteText = localDraft.noteText;
              } else {
                const resched = extractRescheduleDetails(
                  safeTranscript,
                  [...new Set(safeTranscript.match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g) || [])].slice(0, 4)
                );
                noteText = formatReschedulePaymentNote({
                  ...resched,
                  originalDate: fields.paymentDate || resched.originalDate,
                  newDate: fields.nextDueDate || resched.newDate,
                  nextScheduledDate: resched.nextScheduledDate || fields.nextDueDate || resched.newDate,
                  managedFees: fields.managedFees || resched.managedFees,
                });
              }
            }
          }
          if (scenario === 'skip-payment') {
            const hasSkipTemplate =
              /^SKIP PAYMENT\b/i.test(noteText) &&
              /Customer Requested to Skip Payment Date of:/i.test(noteText) &&
              /Advised Payment Skipped is a one-time courtesy:/i.test(noteText) &&
              /Advised Skip Payment is being Added to the Final Payment on:/i.test(noteText) &&
              /Advised Customer of the Next Payment Due Date and Amount:/i.test(noteText) &&
              /SKIP PAYMENT EMAIL SENT:/i.test(noteText);
            if (!hasSkipTemplate && localDraft.matchedNoteId === 'note-skip-payment' && localDraft.noteText) {
              noteText = localDraft.noteText;
            }
          } else if (scenario === 'payoff-pif') {
            const hasPifTemplate =
              /^PAY IN FULL\b/i.test(noteText) &&
              /Customer requested to Pay in Full on:/i.test(noteText) &&
              /PIF Processing Date:/i.test(noteText) &&
              /PIF Amount:/i.test(noteText) &&
              /Payment Method:/i.test(noteText) &&
              /PAYMENT DISCLOSURE READ:/i.test(noteText) &&
              /PAYMENT AUTHORIZATION EMAIL SENT:/i.test(noteText);
            if (!hasPifTemplate && localDraft.matchedNoteId === 'note-pay-in-full' && localDraft.noteText) {
              noteText = localDraft.noteText;
            }
          }
          const noteTitle = stripAiDashes(String(parsed.noteTitle || meta.noteTitle).trim()) || meta.noteTitle;
          const missingFields = extractMissingPlaceholders(noteText);
          return sendJson(res, 200, {
            matchedNoteId,
            autoDetected: Boolean(matchedNoteId),
            missingFields,
            scenario,
            scenarioLabel: meta.label,
            noteTitle,
            chatScript: meta.chatScript,
            chatMode: meta.chatMode,
            fields,
            noteText,
            model: activeDraftModel,
            fallback: false,
            ...trialMeta,
          });
        }

        return sendJson(res, 200, {
          ...localDraft,
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      } catch {
        return sendJson(res, 200, {
          ...localDraft,
          model: 'local-fallback',
          fallback: true,
          ...trialMeta,
        });
      }
    }

    return sendJson(res, 400, { error: 'Unsupported AI action.' });
  };
}

export default createAiAssistHandler();
