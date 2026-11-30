import { createHash, randomUUID } from 'node:crypto';

export const ACCESS_COOKIE = 'jpw_at';
export const REFRESH_COOKIE = 'jpw_rt';
export const SESSION_ID_COOKIE = 'jpw_sid';
export const ALLOWED_AVATAR_KEYS = new Set([
  'fox',
  'cat',
  'owl',
  'coffee',
  'headphones',
  'plant',
  'compass',
  'wave',
  'astronaut',
  'robot',
  'cyber-shiba',
  'clay-panda',
  'mecha',
  'anime-mage',
  'anime-kitsune',
]);

const VALID_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeAvatarKey(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value !== 'string') return null;
  const key = value.trim().toLowerCase();
  return ALLOWED_AVATAR_KEYS.has(key) ? key : null;
}

export const ALLOWED_UPDATE_CATEGORIES = new Set([
  'feature',
  'improvement',
  'fix',
  'announcement',
]);

export function parseAvatarKeyInput(value) {
  if (value === null || value === '') return { valid: true, value: null };
  if (typeof value !== 'string') return { valid: false, value: null };
  const key = value.trim().toLowerCase();
  if (!key) return { valid: true, value: null };
  if (!ALLOWED_AVATAR_KEYS.has(key)) return { valid: false, value: null };
  return { valid: true, value: key };
}

export function resolvePublicProfileName(profile, fallback = 'Workspace Member') {
  if (!profile || typeof profile !== 'object') return fallback;
  const rawPrefs = profile.workspace_prefs && typeof profile.workspace_prefs === 'object' && !Array.isArray(profile.workspace_prefs)
    ? profile.workspace_prefs
    : {};
  const nick = normalizeNickname(rawPrefs.nickname || profile.nickname);
  const display = String(profile.display_name || profile.displayName || '').trim();
  return nick || display || fallback;
}

export function detectSharedNotePii(text) {
  const src = String(text || '');
  if (!src.trim()) return [];
  const findings = [];
  const addFinding = label => {
    if (!findings.includes(label)) findings.push(label);
  };
  // Full SSN (xxx-xx-xxxx) or labeled SSN last 4
  if (/\b\d{3}-\d{2}-\d{4}\b/.test(src) ||
      /(?:x{3}|\*{3})[- ]?(?:x{2}|\*{2})[- ]?\d{4}\b/i.test(src) ||
      /\b(?:last\s*(?:4|four)(?:\s*digits?)?\s*(?:of\s*(?:your\s*|the\s*)?)?(?:ssn|social(?:\s*security)?)|(?:ssn|social(?:\s*security)?)\s*(?:ending\s*in|last\s*(?:4|four)(?:\s*digits?)?|#|number)?)\s*[:#-]?\s*\d{4}\b/i.test(src)) {
    addFinding('SSN');
  }
  // Personal email addresses (allow placeholder domains like insertdba.com / example.com)
  const emailMatches = src.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi) || [];
  for (const em of emailMatches) {
    const domain = em.split('@')[1]?.toLowerCase() || '';
    if (!/^(?:insertdba|example|sample|placeholder|yourdomain|company|domain)\./i.test(domain) &&
        !domain.includes('insert')) {
      addFinding('email address');
      break;
    }
  }
  // Non-toll-free US phone numbers (allow 800/833/844/855/866/877/888 brand CS lines & 555/000 placeholders)
  const phoneRe = /(?:\+?1[-.\s]?)?(?:\((\d{3})\)|(\d{3}))[-.\s](\d{3})[-.\s](\d{4})\b/g;
  let pm;
  while ((pm = phoneRe.exec(src)) !== null) {
    const area = pm[1] || pm[2] || '';
    const exch = pm[3] || '';
    if (!/^(?:800|833|844|855|866|877|888|555|000)$/.test(area) && exch !== '555' && exch !== '000') {
      addFinding('customer phone number');
      break;
    }
  }
  // Labeled bank / routing / account / card numbers or standalone 9-19 digit account/card numbers
  if (/\b(?:routing|aba|account|acct|checking|savings|bank|debit(?:\s*card)?|credit(?:\s*card)?|card)\s*(?:number|num|no\.?|#|ending\s*in|last\s*(?:4|four)(?:\s*digits?)?)?\s*[:#-]?\s*\d{4,19}\b/i.test(src)) {
    addFinding('bank/card number');
  } else {
    const longNums = src.match(/\b\d(?:[ -]?\d){8,18}\b/g) || [];
    for (const num of longNums) {
      const digits = num.replace(/\D/g, '');
      if (digits.length === 10 && /^(?:800|833|844|855|866|877|888)/.test(digits)) continue;
      if (digits.length === 11 && /^1(?:800|833|844|855|866|877|888)/.test(digits)) continue;
      addFinding('account/routing/card number');
      break;
    }
  }
  // Explicit Date of Birth
  if (/\b(?:dob|date\s+of\s+birth|birthdate)\s*[:#-]?\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/i.test(src)) {
    addFinding('date of birth');
  }
  return findings;
}

export function formatSiteUpdateRow(row, profileById = new Map()) {
  if (!row) return null;
  const author = row.published_by ? profileById.get(row.published_by) : null;
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    category: ALLOWED_UPDATE_CATEGORIES.has(row.category) ? row.category : 'feature',
    versionTag: row.version_tag || '',
    isPinned: Boolean(row.is_pinned),
    authorName: resolvePublicProfileName(author, 'Workspace Admin'),
    authorAvatarKey: resolveProfileAvatarKey(author),
    createdAt: row.created_at || null,
  };
}

export function sortAndMapSiteUpdates(rows = [], profileById = new Map()) {
  return [...rows]
    .sort((a, b) => {
      const pinDiff = Number(Boolean(b?.is_pinned)) - Number(Boolean(a?.is_pinned));
      if (pinDiff !== 0) return pinDiff;
      return String(b?.created_at || '').localeCompare(String(a?.created_at || ''));
    })
    .map(row => formatSiteUpdateRow(row, profileById))
    .filter(Boolean);
}

export function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(data));
}

export async function readJsonBody(req, maxBytes = 8192) {
  if (typeof req.body === 'object' && req.body !== null && !Buffer.isBuffer(req.body)) {
    if (Buffer.byteLength(JSON.stringify(req.body)) > maxBytes) throw new Error('Body too large');
    return req.body;
  }
  let text = typeof req.body === 'string'
    ? req.body
    : Buffer.isBuffer(req.body)
      ? req.body.toString('utf8')
      : '';
  if (req.body === undefined) {
    for await (const chunk of req) {
      text += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8');
      if (Buffer.byteLength(text) > maxBytes) throw new Error('Body too large');
    }
  }
  if (Buffer.byteLength(text) > maxBytes) throw new Error('Body too large');
  if (!text.trim()) throw new Error('Empty body');
  return JSON.parse(text);
}

export function checkSameOrigin(req) {
  const origin = req.headers?.origin;
  const host = req.headers?.host;
  if (!origin) return true;
  if (!host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 254 && VALID_EMAIL_RE.test(email);
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function getSupabaseConfig(env = process.env) {
  const rawUrl = String(env?.SUPABASE_URL || '').trim().replace(/\/$/, '');
  const publishableKey = String(env?.SUPABASE_PUBLISHABLE_KEY || env?.SUPABASE_ANON_KEY || '').trim();
  const secretKey = String(env?.SUPABASE_SECRET_KEY || env?.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const bootstrapAdminEmail = normalizeEmail(env?.BOOTSTRAP_ADMIN_EMAIL || '');

  let validUrl = '';
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.supabase.co')) {
        validUrl = parsed.origin;
      }
    } catch {
      validUrl = '';
    }
  }

  return {
    configured: Boolean(validUrl && publishableKey && secretKey),
    url: validUrl,
    publishableKey,
    secretKey,
    bootstrapAdminEmail,
  };
}

export function buildSupabaseHeaders(apiKey, { bearerJwt = null, extra = {} } = {}) {
  const headers = {
    apikey: apiKey,
    ...extra,
  };
  if (bearerJwt) {
    headers.Authorization = `Bearer ${bearerJwt}`;
  } else if (apiKey && !apiKey.startsWith('sb_')) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

export async function supabaseRequest(config, path, options = {}, fetchImpl = globalThis.fetch) {
  const {
    method = 'GET',
    keyType = 'secret',
    bearerJwt = null,
    body,
    headers = {},
  } = options;

  const apiKey = keyType === 'publishable' ? config.publishableKey : config.secretKey;
  const finalHeaders = buildSupabaseHeaders(apiKey, { bearerJwt, extra: headers });
  let finalBody;

  if (body !== undefined) {
    if (!finalHeaders['Content-Type'] && !finalHeaders['content-type']) {
      finalHeaders['Content-Type'] = 'application/json; charset=utf-8';
    }
    finalBody = typeof body === 'string' ? body : JSON.stringify(body);
  }

  const response = await fetchImpl(`${config.url}${path}`, {
    method,
    headers: finalHeaders,
    body: finalBody,
    signal: AbortSignal.timeout(10000),
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  return {
    ok: response.ok,
    status: response.status,
    data,
    headers: response.headers,
  };
}

export function parseCookies(req) {
  const header = String(req.headers?.cookie || '');
  const result = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

function appendSetCookies(res, newCookies) {
  const existing = typeof res.getHeader === 'function' ? res.getHeader('Set-Cookie') : undefined;
  const list = [];
  if (Array.isArray(existing)) list.push(...existing);
  else if (typeof existing === 'string' && existing) list.push(existing);
  list.push(...newCookies);
  res.setHeader('Set-Cookie', list);
}

export function isHttpsRequest(req, env = process.env) {
  if (env?.VERCEL || env?.VERCEL_ENV) return true;
  if (String(req.headers?.['x-forwarded-proto'] || '').toLowerCase() === 'https') return true;
  if (req.socket?.encrypted === true) return true;
  return false;
}

export function setSessionCookies(req, res, { accessToken, refreshToken, sessionId } = {}, env = process.env) {
  const secureAttr = isHttpsRequest(req, env) ? '; Secure' : '';
  const cookies = [];

  if (accessToken) {
    cookies.push(
      `${ACCESS_COOKIE}=${encodeURIComponent(accessToken)}; Path=/; HttpOnly; SameSite=Lax${secureAttr}`
    );
  }
  if (refreshToken) {
    cookies.push(
      `${REFRESH_COOKIE}=${encodeURIComponent(refreshToken)}; Path=/; HttpOnly; SameSite=Lax${secureAttr}`
    );
  }
  if (sessionId) {
    cookies.push(
      `${SESSION_ID_COOKIE}=${encodeURIComponent(sessionId)}; Path=/; HttpOnly; SameSite=Lax${secureAttr}`
    );
  }
  if (cookies.length) {
    appendSetCookies(res, cookies);
  }
}

export function clearSessionCookies(req, res, env = process.env) {
  const secureAttr = isHttpsRequest(req, env) ? '; Secure' : '';
  const expired = 'Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0';
  appendSetCookies(res, [
    `${ACCESS_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; ${expired}${secureAttr}`,
    `${REFRESH_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; ${expired}${secureAttr}`,
    `${SESSION_ID_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; ${expired}${secureAttr}`,
  ]);
}

function safeDecodeHeader(val) {
  const raw = String(val || '').trim();
  if (!raw) return '';
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw;
  }
}

export function generateSessionId() {
  return randomUUID();
}

export function extractClientNetworkInfo(req, env = process.env) {
  const headers = req?.headers || {};
  const forwarded = String(headers['x-forwarded-for'] || '').split(',')[0].trim();
  const realIp = String(headers['x-real-ip'] || '').trim();
  const socketIp = String(req?.socket?.remoteAddress || '').trim();
  const rawIp = (forwarded || realIp || socketIp).replace(/^::ffff:/i, '').trim();
  const salt = String(env?.SUPABASE_SECRET_KEY || env?.SUPABASE_SERVICE_ROLE_KEY || env?.SUPABASE_URL || 'jpw-ip-salt');
  const ipHash = rawIp
    ? createHash('sha256').update(`${salt}|${rawIp}`).digest('hex').slice(0, 32)
    : '';
  const city = safeDecodeHeader(headers['x-vercel-ip-city']);
  const region = safeDecodeHeader(headers['x-vercel-ip-country-region']);
  const country = safeDecodeHeader(headers['x-vercel-ip-country']).toUpperCase();
  const locParts = [];
  if (city) locParts.push(city);
  else if (region) locParts.push(region);
  if (country) locParts.push(country);
  const location = locParts.join(', ') || (rawIp ? 'Trusted Network' : '');
  return { rawIp, ipHash, location, city, region, country };
}

export function getRawSecurityState(workspacePrefs) {
  const raw = workspacePrefs && typeof workspacePrefs === 'object' && !Array.isArray(workspacePrefs)
    ? workspacePrefs.security
    : null;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ipLockEnabled: true,
      trustedIpHash: '',
      trustedLocation: '',
      boundAt: null,
      activeSessionId: '',
      lastBlockedLocation: '',
      lastBlockedAt: null,
    };
  }
  return {
    ipLockEnabled: raw.ipLockEnabled !== false,
    trustedIpHash: typeof raw.trustedIpHash === 'string' ? raw.trustedIpHash : '',
    trustedLocation: typeof raw.trustedLocation === 'string' ? raw.trustedLocation.slice(0, 80) : '',
    boundAt: typeof raw.boundAt === 'string' ? raw.boundAt : null,
    activeSessionId: typeof raw.activeSessionId === 'string' ? raw.activeSessionId : '',
    lastBlockedLocation: typeof raw.lastBlockedLocation === 'string' ? raw.lastBlockedLocation.slice(0, 80) : '',
    lastBlockedAt: typeof raw.lastBlockedAt === 'string' ? raw.lastBlockedAt : null,
  };
}

export function extractSecurityMeta(workspacePrefs, role = 'agent') {
  const sec = getRawSecurityState(workspacePrefs);
  return {
    isAdminExempt: role === 'admin',
    ipLockEnabled: sec.ipLockEnabled,
    hasTrustedIp: Boolean(sec.trustedIpHash),
    trustedLocation: sec.trustedLocation,
    boundAt: sec.boundAt,
    hasActiveSession: Boolean(sec.activeSessionId),
    lastBlockedLocation: sec.lastBlockedLocation,
    lastBlockedAt: sec.lastBlockedAt,
  };
}

const ALLOWED_TIMEOUT_SCOPES = new Set(['chat', 'phone', 'both']);
const ALLOWED_TIMEOUT_UNITS = new Set(['hour', 'day', 'week', 'month', 'year']);

export function extractActiveAdminTimeout(workspacePrefs, nowMs = Date.now()) {
  const raw = workspacePrefs && typeof workspacePrefs === 'object' && !Array.isArray(workspacePrefs)
    ? workspacePrefs.adminTimeout
    : null;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const scope = String(raw.scope || '').toLowerCase();
  if (!ALLOWED_TIMEOUT_SCOPES.has(scope)) return null;
  const untilIso = typeof raw.until === 'string' ? raw.until : '';
  const untilMs = new Date(untilIso).getTime();
  if (!Number.isFinite(untilMs) || untilMs <= nowMs) return null;
  const durationValue = Math.max(1, Math.min(365, Math.floor(Number(raw.durationValue) || 1)));
  const durationUnit = ALLOWED_TIMEOUT_UNITS.has(String(raw.durationUnit || '').toLowerCase())
    ? String(raw.durationUnit).toLowerCase()
    : 'hour';
  return {
    scope,
    until: new Date(untilMs).toISOString(),
    durationValue,
    durationUnit,
    reason: typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 160) : '',
    setAt: typeof raw.setAt === 'string' ? raw.setAt : null,
    setBy: typeof raw.setBy === 'string' ? raw.setBy.trim().slice(0, 60) : '',
  };
}

export function normalizeNickname(value) {
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
  if (cleaned.length < 2 || cleaned.length > 32) return null;
  return cleaned;
}

export function parseNicknameInput(value) {
  if (value === null || value === undefined || value === '') {
    return { valid: true, value: null };
  }
  if (typeof value !== 'string') {
    return { valid: false, value: null };
  }
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
  if (!cleaned) {
    return { valid: true, value: null };
  }
  if (cleaned.length < 2 || cleaned.length > 32) {
    return { valid: false, value: null };
  }
  return { valid: true, value: cleaned };
}

export const SYNTHETIC_EMAIL_DOMAIN = 'users.jpworkspace.app';

export function deriveSyntheticEmailFromNickname(nickname) {
  const clean = normalizeNickname(nickname);
  if (!clean) return '';
  const slug = clean
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 40);
  if (slug.length < 2) return '';
  return `${slug}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

export function isSyntheticWorkspaceEmail(email) {
  return String(email || '').trim().toLowerCase().endsWith(`@${SYNTHETIC_EMAIL_DOMAIN}`);
}

export const ALLOWED_AGENT_TYPES = new Set(['chat', 'phone', 'both']);

export function normalizeAgentType(value) {
  if (typeof value !== 'string') return null;
  const clean = value.trim().toLowerCase();
  return ALLOWED_AGENT_TYPES.has(clean) ? clean : null;
}

export function parseAgentTypeInput(value) {
  if (value === null || value === undefined || value === '') {
    return { valid: true, value: null };
  }
  if (typeof value !== 'string') {
    return { valid: false, value: null };
  }
  const clean = value.trim().toLowerCase();
  if (!clean || clean === 'none' || clean === 'unassigned') {
    return { valid: true, value: null };
  }
  if (!ALLOWED_AGENT_TYPES.has(clean)) {
    return { valid: false, value: null };
  }
  return { valid: true, value: clean };
}

export function normalizeReviewNameMode(value) {
  return String(value || '').trim().toLowerCase() === 'full_name' ? 'full_name' : 'nickname';
}

export function resolveTestimonialAuthorName(profile) {
  if (!profile || typeof profile !== 'object') return 'Workspace Member';
  const rawPrefs = profile.workspace_prefs && typeof profile.workspace_prefs === 'object' && !Array.isArray(profile.workspace_prefs)
    ? profile.workspace_prefs
    : {};
  const mode = normalizeReviewNameMode(rawPrefs.reviewNameMode || profile.reviewNameMode);
  const fullName = String(profile.display_name || profile.displayName || '').trim();
  const nick = normalizeNickname(rawPrefs.nickname || profile.nickname);
  if (mode === 'full_name') {
    return fullName || nick || 'Workspace Member';
  }
  return nick || fullName || 'Workspace Member';
}

export function resolveProfileAvatarKey(row) {
  if (!row || typeof row !== 'object') return null;
  const rawPrefs = row.workspace_prefs && typeof row.workspace_prefs === 'object' && !Array.isArray(row.workspace_prefs)
    ? row.workspace_prefs
    : {};
  if (Object.hasOwn(rawPrefs, 'avatarKey')) {
    return normalizeAvatarKey(rawPrefs.avatarKey);
  }
  return normalizeAvatarKey(row.avatar_key);
}

export function isAvatarConstraintError(res) {
  if (!res || res.ok) return false;
  const msg = String(res.data?.message || res.data?.details || res.data?.hint || '');
  return (
    String(res.data?.code || '') === '23514' ||
    /profiles_avatar_key_check/i.test(msg) ||
    (res.status === 400 && /avatar_key|check constraint/i.test(msg))
  );
}

export function sanitizeProfile(row) {
  if (!row) return null;
  const rawPrefs = row.workspace_prefs && typeof row.workspace_prefs === 'object' && !Array.isArray(row.workspace_prefs)
    ? row.workspace_prefs
    : {};
  const { security: _hiddenSec, ...publicPrefs } = rawPrefs;
  const nickname = normalizeNickname(rawPrefs.nickname);
  const agentType = normalizeAgentType(rawPrefs.agentType);
  const reviewNameMode = normalizeReviewNameMode(rawPrefs.reviewNameMode);
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    nickname,
    publicName: nickname || row.display_name,
    agentType,
    reviewNameMode,
    role: row.role,
    status: row.status,
    avatarKey: resolveProfileAvatarKey(row),
    workspacePrefs: publicPrefs,
    timeout: extractActiveAdminTimeout(rawPrefs),
    security: extractSecurityMeta(rawPrefs, row.role),
    inviteCodeId: row.invite_code_id ?? null,
    lastSignInAt: row.last_sign_in_at ?? null,
    createdAt: row.created_at ?? null,
  };
}

export async function getSessionContext(req, res, { env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const config = getSupabaseConfig(env);
  if (!config.configured) {
    return { configured: false, authenticated: false, user: null, reason: 'unconfigured', config };
  }

  const cookies = parseCookies(req);
  let accessToken = cookies[ACCESS_COOKIE] || '';
  const refreshToken = cookies[REFRESH_COOKIE] || '';

  if (!accessToken && !refreshToken) {
    return { configured: true, authenticated: false, user: null, reason: 'no_session', config };
  }

  let authUser = null;
  if (accessToken) {
    const userRes = await supabaseRequest(config, '/auth/v1/user', {
      method: 'GET',
      keyType: 'publishable',
      bearerJwt: accessToken,
    }, fetchImpl);
    if (userRes.ok && userRes.data?.id) {
      authUser = userRes.data;
    }
  }

  if (!authUser && refreshToken) {
    const refreshRes = await supabaseRequest(config, '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      keyType: 'publishable',
      body: { refresh_token: refreshToken },
    }, fetchImpl);

    if (refreshRes.ok && refreshRes.data?.access_token) {
      accessToken = refreshRes.data.access_token;
      setSessionCookies(req, res, {
        accessToken: refreshRes.data.access_token,
        refreshToken: refreshRes.data.refresh_token || refreshToken,
        expiresIn: refreshRes.data.expires_in || 3600,
      }, env);

      if (refreshRes.data.user?.id) {
        authUser = refreshRes.data.user;
      } else {
        const userRes2 = await supabaseRequest(config, '/auth/v1/user', {
          method: 'GET',
          keyType: 'publishable',
          bearerJwt: accessToken,
        }, fetchImpl);
        if (userRes2.ok && userRes2.data?.id) {
          authUser = userRes2.data;
        }
      }
    } else {
      clearSessionCookies(req, res, env);
      return { configured: true, authenticated: false, user: null, reason: 'session_expired', config };
    }
  }

  if (!authUser?.id) {
    clearSessionCookies(req, res, env);
    return { configured: true, authenticated: false, user: null, reason: 'session_expired', config };
  }

  const profileRes = await supabaseRequest(
    config,
    `/rest/v1/profiles?id=eq.${encodeURIComponent(authUser.id)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at&limit=1`,
    { method: 'GET', keyType: 'secret' },
    fetchImpl
  );

  const profile = Array.isArray(profileRes.data) ? profileRes.data[0] : null;
  if (!profile) {
    clearSessionCookies(req, res, env);
    return { configured: true, authenticated: false, user: null, reason: 'profile_missing', config };
  }

  if (profile.status !== 'active') {
    clearSessionCookies(req, res, env);
    return { configured: true, authenticated: false, user: null, reason: 'suspended', config };
  }

  // Enforce Strict IP Lock & Single Active Session for non-admin accounts
  const rawPrefs = profile.workspace_prefs && typeof profile.workspace_prefs === 'object' && !Array.isArray(profile.workspace_prefs)
    ? profile.workspace_prefs
    : {};
  const sec = getRawSecurityState(rawPrefs);
  const net = extractClientNetworkInfo(req, env);
  const cookieSid = cookies[SESSION_ID_COOKIE] || '';
  const isNonAdmin = profile.role !== 'admin';

  if (isNonAdmin) {
    // 1) Strict IP Lock check
    if (sec.ipLockEnabled && net.ipHash) {
      if (sec.trustedIpHash && sec.trustedIpHash !== net.ipHash) {
        const updatedSec = {
          ...sec,
          lastBlockedLocation: net.location || 'Unknown location',
          lastBlockedAt: new Date().toISOString(),
        };
        try {
          await supabaseRequest(config, `/rest/v1/profiles?id=eq.${encodeURIComponent(profile.id)}`, {
            method: 'PATCH',
            keyType: 'secret',
            body: { workspace_prefs: { ...rawPrefs, security: updatedSec } },
          }, fetchImpl);
        } catch { }
        clearSessionCookies(req, res, env);
        return { configured: true, authenticated: false, user: null, reason: 'ip_mismatch', config };
      }
      // Ongoing user seamlessly auto-binds to their current IP on first request
      if (!sec.trustedIpHash) {
        const newSid = sec.activeSessionId || cookieSid || generateSessionId();
        const updatedSec = {
          ...sec,
          trustedIpHash: net.ipHash,
          trustedLocation: net.location || 'Trusted Network',
          boundAt: new Date().toISOString(),
          activeSessionId: newSid,
        };
        profile.workspace_prefs = { ...rawPrefs, security: updatedSec };
        try {
          await supabaseRequest(config, `/rest/v1/profiles?id=eq.${encodeURIComponent(profile.id)}`, {
            method: 'PATCH',
            keyType: 'secret',
            body: { workspace_prefs: profile.workspace_prefs },
          }, fetchImpl);
        } catch { }
        if (!cookieSid) {
          setSessionCookies(req, res, { sessionId: newSid }, env);
        }
      }
    }

    // 2) Single Active Session check
    const latestSec = getRawSecurityState(profile.workspace_prefs);
    if (latestSec.activeSessionId) {
      const effectiveSid = cookieSid || (!sec.trustedIpHash && net.ipHash ? latestSec.activeSessionId : '');
      if (effectiveSid && effectiveSid !== latestSec.activeSessionId) {
        clearSessionCookies(req, res, env);
        return { configured: true, authenticated: false, user: null, reason: 'session_replaced', config };
      }
      if (!effectiveSid && net.ipHash) {
        clearSessionCookies(req, res, env);
        return { configured: true, authenticated: false, user: null, reason: 'session_replaced', config };
      }
    }
  }

  return {
    configured: true,
    authenticated: true,
    accessToken,
    user: sanitizeProfile(profile),
    reason: 'ok',
    config,
  };
}
