import {
  checkSameOrigin,
  getSessionContext,
  readJsonBody,
  sendJson,
} from './_supabase.mjs';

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
const ALLOWED_GRAMMAR_MODELS = new Set([
  'gpt-6-luna',
  'glm-5.3-flash',
  'gpt-6-sol',
  'gpt-5.6-sol',
  'gpt-5.6-terra',
]);

function supportsReasoningEffort(modelName) {
  return /(?:^|\/)(?:gpt-[56]|o[134])/i.test(String(modelName || '').trim());
}

export function redactSensitivePii(text) {
  let clean = String(text || '');
  // Mask full SSN patterns (xxx-xx-xxxx)
  clean = clean.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]');
  // Mask partial/masked SSN patterns (xxx-xx-1234, ***-**-1234)
  clean = clean.replace(/(?:x{3}|\*{3})[- ]?(?:x{2}|\*{2})[- ]?\d{4}\b/gi, '[SSN_LAST4]');
  // Mask spoken/written last 4 of SSN/Social
  clean = clean.replace(
    /\b((?:last\s*(?:4|four)(?:\s*digits?)?\s*(?:of\s*(?:your\s*|the\s*)?)?(?:ssn|social(?:\s*security)?)|(?:ssn|social(?:\s*security)?)\s*(?:ending\s*in|last\s*(?:4|four)(?:\s*digits?)?|#|number)?)\s*[:#-]?\s*)\d{4}\b/gi,
    '$1[SSN_LAST4]'
  );
  // Mask U.S. phone numbers before generic long-digit account numbers
  clean = clean.replace(/(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]\d{3}[-.\s]\d{4}\b/g, '[PHONE]');
  // Mask email addresses
  clean = clean.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL]');
  // Mask long account / card / routing-like numbers (9 to 19 digits)
  clean = clean.replace(/\b\d(?:[ -]?\d){8,18}\b/g, '[ACCOUNT_NUM]');
  // Mask shorter banking / card ending-in or labeled account/routing numbers (4 to 8 digits)
  clean = clean.replace(
    /\b((?:routing|aba|account|acct|checking|savings|bank|debit(?:\s*card)?|credit(?:\s*card)?|card)\s*(?:number|num|no\.?|#|ending\s*in|last\s*(?:4|four)(?:\s*digits?)?)?\s*[:#-]?\s*)\d{4,8}\b/gi,
    '$1[BANK_INFO]'
  );
  // Mask explicit customer/name labels (e.g. "Customer: Jane Doe", "Full Name: John Smith")
  clean = clean.replace(
    /\b((?:Customer|Client|Caller|Full\s*Name|Name|customer|client|caller|full\s*name|name)\s*:\s*)([A-Z][a-z]{1,24}(?:\s+[A-Z][a-z]{1,24}){1,2})\b/g,
    '$1[NAME]'
  );
  // Mask full names in direct greetings (e.g. "Hi John Smith,", "Dear Mrs. Jane Doe,")
  clean = clean.replace(
    /\b((?:Hi|Hello|Dear|Good\s+(?:morning|afternoon|evening)|hi|hello|dear|good\s+(?:morning|afternoon|evening))\s+(?:(?:Mr|Mrs|Ms|Miss|Dr|mr|mrs|ms|miss|dr)\.?\s+)?)([A-Z][a-z]{1,24}\s+[A-Z][a-z]{1,24})\b/g,
    '$1[NAME]'
  );
  return clean;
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

async function pipeUpstreamSseStream(res, aiRes, { activeModel, emptyFallbackText = '' } = {}) {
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

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nlIdx;
    while ((nlIdx = buffer.indexOf('\n')) !== -1) {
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
          res.write(`data: ${JSON.stringify({ delta })}\n\n`);
        }
      } catch {
        // ignore malformed keep-alive or partial chunk
      }
    }
  }

  if (!emittedText && emptyFallbackText) {
    finalModel = 'local-fallback';
    res.write(`data: ${JSON.stringify({ delta: emptyFallbackText })}\n\n`);
  }

  res.write(`data: ${JSON.stringify({ done: true, model: finalModel })}\n\n`);
  return res.end();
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

export function createAiAssistHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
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
    if (!session.authenticated || !session.user) {
      return sendJson(res, 401, { error: 'Please sign in to use AI tools.' });
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request payload.' });
    }

    const action = String(body?.action || '').trim().toLowerCase();
    const rawText = String(body?.text || '').trim();
    if (!rawText) {
      return sendJson(res, 400, { error: 'Please enter text first.' });
    }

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
        payload.stream = true;
        try {
          let activeModel = grammarModel;
          let aiRes;
          try {
            aiRes = await callUpstreamChat(fetchImpl, { baseUrl, apiKey, payload });
          } catch {
            aiRes = { ok: false };
          }
          if (!aiRes?.ok && fallbackModel !== activeModel) {
            activeModel = fallbackModel;
            const fbPayload = makePayload(activeModel);
            fbPayload.stream = true;
            aiRes = await callUpstreamChat(fetchImpl, { baseUrl, apiKey, payload: fbPayload });
          }
          if (!aiRes.ok) {
            const errData = await aiRes.json().catch(() => ({}));
            const msg = errData?.error?.message || 'AI grammar service returned an error.';
            return sendJson(res, 502, { error: msg });
          }

          const contentType = String(aiRes.headers?.get?.('content-type') || '').toLowerCase();
          if (contentType.includes('text/event-stream') && aiRes.body && typeof aiRes.body.getReader === 'function') {
            return pipeUpstreamSseStream(res, aiRes, { activeModel });
          }

          const data = await aiRes.json().catch(() => ({}));
          const content = data?.choices?.[0]?.message?.content || '';
          const { corrected, changes } = extractCorrectedText(content, rawText);
          return sendJson(res, 200, {
            corrected,
            changes,
            model: activeModel,
            fallback: activeModel !== grammarModel,
          });
        } catch {
          return sendJson(res, 503, { error: 'Could not reach the AI grammar service right now.' });
        }
      }

      try {
        let activeModel = grammarModel;
        let aiRes;
        try {
          aiRes = await callUpstreamChat(fetchImpl, { baseUrl, apiKey, payload });
        } catch {
          aiRes = { ok: false };
        }
        if (!aiRes?.ok && fallbackModel !== activeModel) {
          activeModel = fallbackModel;
          aiRes = await callUpstreamChat(fetchImpl, { baseUrl, apiKey, payload: makePayload(activeModel) });
        }
        const data = await aiRes.json().catch(() => ({}));
        if (!aiRes.ok) {
          const msg = data?.error?.message || 'AI grammar service returned an error.';
          return sendJson(res, 502, { error: msg });
        }

        const content = data?.choices?.[0]?.message?.content || '';
        const { corrected, changes } = extractCorrectedText(content, rawText);

        return sendJson(res, 200, {
          corrected,
          changes,
          model: activeModel,
          fallback: activeModel !== grammarModel,
        });
      } catch {
        return sendJson(res, 503, { error: 'Could not reach the AI grammar service right now.' });
      }
    }

    if (action === 'chat-summary') {
      if (rawText.length > 18000) {
        return sendJson(res, 400, { error: 'Transcript is too long (max 18,000 characters).' });
      }

      if (!apiKey) {
        return sendJson(res, 200, {
          summary: buildLocalFallbackSummary(rawText),
          model: 'local-fallback',
          fallback: true,
        });
      }

      const safeTranscript = redactSensitivePii(rawText);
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
        let activeSummaryModel = summaryPrimaryModel;
        let aiRes;
        try {
          aiRes = await callUpstreamChat(fetchImpl, {
            baseUrl,
            apiKey,
            payload: makeSummaryPayload(activeSummaryModel),
          });
        } catch {
          aiRes = { ok: false };
        }
        if (!aiRes?.ok && summaryFallbackModel !== activeSummaryModel) {
          activeSummaryModel = summaryFallbackModel;
          aiRes = await callUpstreamChat(fetchImpl, {
            baseUrl,
            apiKey,
            payload: makeSummaryPayload(activeSummaryModel),
          });
        }

        if (!aiRes?.ok) {
          return sendJson(res, 200, {
            summary: buildLocalFallbackSummary(rawText),
            model: 'local-fallback',
            fallback: true,
          });
        }

        const contentType = String(aiRes.headers?.get?.('content-type') || '').toLowerCase();
        if (wantStream && contentType.includes('text/event-stream') && aiRes.body && typeof aiRes.body.getReader === 'function') {
          return pipeUpstreamSseStream(res, aiRes, {
            activeModel: activeSummaryModel,
            emptyFallbackText: buildLocalFallbackSummary(rawText),
          });
        }

        const data = await aiRes.json().catch(() => ({}));
        const summary = stripAiDashes(String(data?.choices?.[0]?.message?.content || '').trim());
        return sendJson(res, 200, {
          summary: summary || buildLocalFallbackSummary(rawText),
          model: summary ? activeSummaryModel : 'local-fallback',
          fallback: !summary,
        });
      } catch {
        return sendJson(res, 200, {
          summary: buildLocalFallbackSummary(rawText),
          model: 'local-fallback',
          fallback: true,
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
        let activeNoteModel = notePrimaryModel;
        let aiRes;
        try {
          aiRes = await callUpstreamChat(fetchImpl, {
            baseUrl,
            apiKey,
            payload: makeNotePayload(activeNoteModel),
          });
        } catch {
          aiRes = { ok: false };
        }
        if (!aiRes?.ok && noteFallbackModel !== activeNoteModel) {
          activeNoteModel = noteFallbackModel;
          aiRes = await callUpstreamChat(fetchImpl, {
            baseUrl,
            apiKey,
            payload: makeNotePayload(activeNoteModel),
          });
        }

        const data = await aiRes.json().catch(() => ({}));
        if (!aiRes.ok) {
          return sendJson(res, 200, {
            note: buildLocalFallbackSummary(safeNotes),
            model: 'local-fallback',
            fallback: true,
          });
        }

        const note = stripAiDashes(String(data?.choices?.[0]?.message?.content || '').trim());
        return sendJson(res, 200, {
          note: note || buildLocalFallbackSummary(safeNotes),
          model: note ? activeNoteModel : 'local-fallback',
          fallback: !note,
        });
      } catch {
        return sendJson(res, 200, {
          note: buildLocalFallbackSummary(safeNotes),
          model: 'local-fallback',
          fallback: true,
        });
      }
    }

    return sendJson(res, 400, { error: 'Unsupported AI action.' });
  };
}

export default createAiAssistHandler();
