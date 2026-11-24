import {
  checkSameOrigin,
  getSessionContext,
  readJsonBody,
  sendJson,
} from './_supabase.mjs';

const DEFAULT_BASE_URL = 'https://api.raunai.com/v1';
const DEFAULT_MODEL = 'gpt-6-luna';
const ALLOWED_MODES = new Set(['grammar', 'professional', 'concise', 'empathetic']);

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
    grammar: 'Fix ONLY grammar, spelling, punctuation, and capitalization errors. Preserve the original wording and tone as closely as possible.',
    professional: 'Fix grammar and polish the message into clear, polite, professional customer-service phrasing.',
    concise: 'Fix grammar and make the message shorter, clearer, and direct while staying polite.',
    empathetic: 'Fix grammar and soften the tone to be warm, calm, and empathetic for customer support.',
  }[mode] || 'Fix grammar, spelling, and punctuation errors.';

  return [
    'You are a fast, precise customer-service writing assistant.',
    modeGuidance,
    'Never invent facts, dollar amounts, dates, or policy promises.',
    'Return ONLY valid JSON with two keys: "corrected" (string, the ready-to-send message) and "changes" (array of 1 to 4 short bullet strings describing what was fixed, or ["No changes needed."] if already clean).',
    'Do not include markdown code fences.',
  ].join(' ');
}

function buildSummarySystemPrompt() {
  return [
    'You summarize customer-service Five9 chat transcripts for EpicLoan agent wrap-up notes.',
    'Write a concise, factual 2 to 4 line summary covering: (1) customer request/reason, (2) key details mentioned (amounts, dates, payment method if present), and (3) resolution or chat outcome.',
    'Never invent facts, names, amounts, or dates that are not in the transcript. Keep placeholders like [PHONE] or [ACCOUNT_NUM] as-is if present.',
    'Return plain text only (no markdown headings or bullet asterisks).',
  ].join(' ');
}

function parseJsonLoose(content) {
  const cleaned = String(content || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return null;
  }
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

    const apiKey = String(env.RAUNAI_API_KEY || '').trim();
    const baseUrl = String(env.RAUNAI_BASE_URL || DEFAULT_BASE_URL).trim().replace(/\/+$/, '');
    const model = String(env.RAUNAI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;

    if (action === 'grammar') {
      const mode = ALLOWED_MODES.has(String(body?.mode || '').toLowerCase())
        ? String(body.mode).toLowerCase()
        : 'grammar';
      if (rawText.length > 3000) {
        return sendJson(res, 400, { error: 'Message is too long (max 3,000 characters).' });
      }
      if (!apiKey) {
        return sendJson(res, 503, { error: 'RAUNAI_API_KEY is not configured on the server yet.' });
      }

      const safeText = redactSensitivePii(rawText);
      try {
        const aiRes = await fetchImpl(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            max_tokens: 500,
            messages: [
              { role: 'system', content: buildGrammarSystemPrompt(mode) },
              { role: 'user', content: safeText },
            ],
          }),
        });

        const data = await aiRes.json().catch(() => ({}));
        if (!aiRes.ok) {
          const msg = data?.error?.message || 'AI grammar service returned an error.';
          return sendJson(res, 502, { error: msg });
        }

        const content = data?.choices?.[0]?.message?.content || '';
        const parsed = parseJsonLoose(content);
        const corrected = String(parsed?.corrected || content || rawText).trim();
        const changes = Array.isArray(parsed?.changes)
          ? parsed.changes.map(c => String(c || '').trim()).filter(Boolean).slice(0, 5)
          : ['Grammar and phrasing checked.'];

        return sendJson(res, 200, {
          corrected,
          changes,
          model,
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
      try {
        const aiRes = await fetchImpl(`${baseUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            temperature: 0.2,
            max_tokens: 300,
            messages: [
              { role: 'system', content: buildSummarySystemPrompt() },
              { role: 'user', content: safeTranscript },
            ],
          }),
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
