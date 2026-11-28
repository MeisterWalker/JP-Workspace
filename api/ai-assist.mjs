import {
  checkSameOrigin,
  getSessionContext,
  readJsonBody,
  sendJson,
} from './_supabase.mjs';

const DEFAULT_BASE_URL = 'https://7api.st/v1';
const DEFAULT_MODEL = 'claude-sonnet-5-5';
const DEFAULT_REASONING_EFFORT = 'none';
const ALLOWED_MODES = new Set(['grammar', 'professional', 'concise', 'empathetic']);
const ALLOWED_GRAMMAR_MODELS = new Set([
  'claude-sonnet-5-5',
  'claude-haiku-5-5',
  'claude-sonnet-5',
  'claude-opus-5-5',
  'gpt-5.6-terra',
  'gpt-5.6-sol',
  'gpt-6-sol',
  'gpt-6-luna',
  'gpt-6-astra',
  'gpt-6.1-sol',
  'gpt-5.5',
  'kimi-k3',
  'deepseek-v4.1-flash',
  'deepseek-v4.1-flash-1017-hq',
  'deepseek-v4.1-flash-1017-abliterated-fast',
  'glm-5.3',
  'glm-5.3-flash',
  'gemini-4-argon',
  'gemini-4-carbon',
]);

function supportsReasoningEffort(modelName) {
  return /(?:^|\/)(?:gpt-[56]|o[134])/i.test(String(modelName || '').trim());
}

export function redactSensitivePii(text) {
  let clean = String(text || '');
  // Mask SSN patterns (xxx-xx-xxxx)
  clean = clean.replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]');
  // Mask U.S. phone numbers before generic long-digit account numbers
  clean = clean.replace(/(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]\d{3}[-.\s]\d{4}\b/g, '[PHONE]');
  // Mask email addresses
  clean = clean.replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL]');
  // Mask long account / card / routing-like numbers (9 to 19 digits, no trailing space capture)
  clean = clean.replace(/\b\d(?:[ -]?\d){8,18}\b/g, '[ACCOUNT_NUM]');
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

function buildGrammarSystemPrompt(mode) {
  const modeGuidance = {
    grammar: 'Fix ONLY grammar, spelling, punctuation, and capitalization. Keep original wording and tone.',
    professional: 'Fix grammar and rewrite into clear, polite, professional customer-service phrasing.',
    concise: 'Fix grammar and make the message shorter, clearer, and direct while staying polite.',
    empathetic: 'Fix grammar and soften the tone to be warm, calm, and empathetic for customer support.',
  }[mode] || 'Fix grammar, spelling, and punctuation.';

  return [
    modeGuidance,
    'Never invent facts, amounts, dates, or policy promises. Keep placeholders like [PHONE] or [ACCOUNT_NUM] unchanged.',
    'Return ONLY the corrected message as plain text. No quotes, no explanations, no markdown.',
  ].join(' ');
}

function buildSummarySystemPrompt() {
  return [
    'You summarize Five9 customer-service chat transcripts for EpicLoan agent wrap-up notes in 2 to 4 concise factual lines covering: (1) customer request, (2) key details (amounts, dates, payment method if present), and (3) resolution/outcome.',
    'Never invent facts, names, amounts, or dates. Keep placeholders like [PHONE] or [ACCOUNT_NUM] as-is. Plain text only, no markdown.',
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

function extractCorrectedText(content, fallbackText) {
  const raw = String(content || '').trim();
  if (!raw) return { corrected: fallbackText, changes: ['No changes needed.'] };
  const parsed = parseJsonLoose(raw);
  if (parsed && typeof parsed === 'object' && typeof parsed.corrected === 'string') {
    const changes = Array.isArray(parsed.changes)
      ? parsed.changes.map(c => String(c || '').trim()).filter(Boolean).slice(0, 5)
      : ['Grammar and phrasing checked.'];
    return { corrected: parsed.corrected.trim() || fallbackText, changes };
  }
  const stripped = raw
    .replace(/^```(?:\w+)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return {
    corrected: stripped || fallbackText,
    changes: stripped && stripped !== fallbackText
      ? ['Grammar and phrasing updated.']
      : ['No changes needed.'],
  };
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
    const model = String(env.SEVENAPI_MODEL || env.RAUNAI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
    const reasoningEffort = String(env.SEVENAPI_REASONING_EFFORT || env.RAUNAI_REASONING_EFFORT || DEFAULT_REASONING_EFFORT).trim().toLowerCase() || DEFAULT_REASONING_EFFORT;

    if (action === 'grammar') {
      const mode = ALLOWED_MODES.has(String(body?.mode || '').toLowerCase())
        ? String(body.mode).toLowerCase()
        : 'grammar';
      const requestedModel = String(body?.model || '').trim();
      const grammarModel = ALLOWED_GRAMMAR_MODELS.has(requestedModel) ? requestedModel : model;
      const wantStream = body?.stream === true;
      if (rawText.length > 3000) {
        return sendJson(res, 400, { error: 'Message is too long (max 3,000 characters).' });
      }
      if (!apiKey) {
        return sendJson(res, 503, { error: 'AI API key (SEVENAPI_API_KEY or RAUNAI_API_KEY) is not configured on the server yet.' });
      }

      const safeText = redactSensitivePii(rawText);
      const maxTokens = Math.min(450, Math.max(80, Math.ceil(safeText.length / 2) + 40));
      const payload = {
        model: grammarModel,
        temperature: 0.1,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: buildGrammarSystemPrompt(mode) },
          { role: 'user', content: safeText },
        ],
      };
      if (supportsReasoningEffort(grammarModel)) {
        payload.reasoning_effort = reasoningEffort;
      }

      if (wantStream) {
        payload.stream = true;
        try {
          const aiRes = await callUpstreamChat(fetchImpl, { baseUrl, apiKey, payload });
          if (!aiRes.ok) {
            const errData = await aiRes.json().catch(() => ({}));
            const msg = errData?.error?.message || 'AI grammar service returned an error.';
            return sendJson(res, 502, { error: msg });
          }

          const contentType = String(aiRes.headers?.get?.('content-type') || '').toLowerCase();
          if (contentType.includes('text/event-stream') && aiRes.body && typeof aiRes.body.getReader === 'function') {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache, no-transform');
            res.setHeader('Connection', 'keep-alive');
            res.setHeader('X-Accel-Buffering', 'no');
            if (typeof res.flushHeaders === 'function') res.flushHeaders();

            const reader = aiRes.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';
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
                  const delta = chunk?.choices?.[0]?.delta?.content;
                  if (typeof delta === 'string' && delta.length > 0) {
                    res.write(`data: ${JSON.stringify({ delta })}\n\n`);
                  }
                } catch {
                  // ignore malformed keep-alive or partial chunk
                }
              }
            }
            res.write(`data: ${JSON.stringify({ done: true, model: grammarModel })}\n\n`);
            return res.end();
          }

          const data = await aiRes.json().catch(() => ({}));
          const content = data?.choices?.[0]?.message?.content || '';
          const { corrected, changes } = extractCorrectedText(content, rawText);
          return sendJson(res, 200, {
            corrected,
            changes,
            model: grammarModel,
            fallback: false,
          });
        } catch {
          return sendJson(res, 503, { error: 'Could not reach the AI grammar service right now.' });
        }
      }

      try {
        const aiRes = await callUpstreamChat(fetchImpl, { baseUrl, apiKey, payload });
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
          model: grammarModel,
          fallback: false,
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
      const summaryPayload = {
        model,
        temperature: 0.1,
        max_tokens: 240,
        messages: [
          { role: 'system', content: buildSummarySystemPrompt() },
          { role: 'user', content: safeTranscript },
        ],
      };
      if (supportsReasoningEffort(model)) {
        summaryPayload.reasoning_effort = reasoningEffort;
      }
      try {
        const aiRes = await callUpstreamChat(fetchImpl, {
          baseUrl,
          apiKey,
          payload: summaryPayload,
        });

        const data = await aiRes.json().catch(() => ({}));
        if (!aiRes.ok) {
          return sendJson(res, 200, {
            summary: buildLocalFallbackSummary(rawText),
            model: 'local-fallback',
            fallback: true,
          });
        }

        const summary = String(data?.choices?.[0]?.message?.content || '').trim();
        return sendJson(res, 200, {
          summary: summary || buildLocalFallbackSummary(rawText),
          model: summary ? model : 'local-fallback',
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

    return sendJson(res, 400, { error: 'Unsupported AI action.' });
  };
}

export default createAiAssistHandler();
