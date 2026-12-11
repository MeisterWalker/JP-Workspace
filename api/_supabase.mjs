import { createHash, randomUUID } from 'node:crypto';
import { detectSharedNotePii } from './_pii.mjs';

export { detectSharedNotePii };

export const ACCESS_COOKIE = 'jpw_at';
export const REFRESH_COOKIE = 'jpw_rt';
export const SESSION_ID_COOKIE = 'jpw_sid';
export const GUEST_COOKIE_NAME = 'jpw_guest_id';
const GUEST_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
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

export function extractProjectedPrefs(row) {
  if (!row || typeof row !== 'object') return {};
  const nested = row.workspace_prefs && typeof row.workspace_prefs === 'object' && !Array.isArray(row.workspace_prefs)
    ? row.workspace_prefs
    : {};
  const out = { ...nested };
  if (Object.hasOwn(row, 'pref_nickname') && row.pref_nickname !== undefined && row.pref_nickname !== null) {
    out.nickname = row.pref_nickname;
  }
  if (Object.hasOwn(row, 'pref_agent_type') && row.pref_agent_type !== undefined && row.pref_agent_type !== null) {
    out.agentType = row.pref_agent_type;
  }
  if (Object.hasOwn(row, 'pref_avatar_key') && row.pref_avatar_key !== undefined && row.pref_avatar_key !== null) {
    out.avatarKey = row.pref_avatar_key;
  }
  if (Object.hasOwn(row, 'pref_review_name_mode') && row.pref_review_name_mode !== undefined && row.pref_review_name_mode !== null) {
    out.reviewNameMode = row.pref_review_name_mode;
  }
  if (Object.hasOwn(row, 'pref_drill_stats') && row.pref_drill_stats && typeof row.pref_drill_stats === 'object' && !Array.isArray(row.pref_drill_stats)) {
    out.drillStats = row.pref_drill_stats;
  }
  return out;
}

export function resolvePublicProfileName(profile, fallback = 'Workspace Member') {
  if (!profile || typeof profile !== 'object') return fallback;
  const rawPrefs = extractProjectedPrefs(profile);
  const nick = normalizeNickname(rawPrefs.nickname || profile.nickname);
  const display = String(profile.display_name || profile.displayName || '').trim();
  return nick || display || fallback;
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

export async function enforceRateLimit(
  config,
  { bucketKey, windowSec = 60, maxRequests = 60 } = {},
  fetchImpl = globalThis.fetch
) {
  const safeMax = Math.max(1, Math.min(10000, Math.floor(Number(maxRequests) || 60)));
  const safeWindow = Math.max(1, Math.min(86400, Math.floor(Number(windowSec) || 60)));
  const cleanKey = String(bucketKey || '').trim().slice(0, 160);
  if (!config?.configured || !cleanKey) {
    return { allowed: true, remaining: safeMax, retryAfterSec: 0, skipped: true };
  }
  try {
    const res = await supabaseRequest(
      config,
      '/rest/v1/rpc/check_api_rate_limit',
      {
        method: 'POST',
        keyType: 'secret',
        body: {
          p_bucket_key: cleanKey,
          p_window_sec: safeWindow,
          p_max_requests: safeMax,
        },
      },
      fetchImpl
    );
    if (res.ok && res.data && typeof res.data.allowed === 'boolean') {
      return {
        allowed: res.data.allowed,
        remaining: Math.max(0, Number(res.data.remaining || 0)),
        retryAfterSec: res.data.allowed ? 0 : Math.max(1, Number(res.data.retryAfterSec || safeWindow)),
      };
    }
  } catch {
    // Fail open gracefully if rate-limit RPC is unavailable or not yet deployed
  }
  return { allowed: true, remaining: safeMax, retryAfterSec: 0, skipped: true };
}

export function sendRateLimited(res, retryAfterSec = 60, message = 'Too many requests. Please wait a moment and try again.') {
  const safeRetry = Math.max(1, Math.ceil(Number(retryAfterSec) || 60));
  res.setHeader('Retry-After', String(safeRetry));
  return sendJson(res, 429, { error: message, retryAfterSec: safeRetry });
}

export function readValidGuestCookie(req) {
  const cookies = parseCookies(req);
  const raw = String(cookies[GUEST_COOKIE_NAME] || '').trim();
  return GUEST_UUID_RE.test(raw) ? raw : '';
}

export function ensureGuestCookie(req, res, env = process.env) {
  const existing = readValidGuestCookie(req);
  if (existing) return existing;
  const guestId = randomUUID();
  const secureAttr = isHttpsRequest(req, env) ? '; Secure' : '';
  appendSetCookies(res, [
    `${GUEST_COOKIE_NAME}=${encodeURIComponent(guestId)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secureAttr}`,
  ]);
  return guestId;
}

export async function consumeGuestTrial(
  config,
  { group, limit, windowSec = 86400, guestId, ipHash } = {},
  fetchImpl = globalThis.fetch
) {
  if (!config?.configured || !guestId || !group) {
    return { ok: false, reason: 'unavailable' };
  }
  const safeLimit = Math.max(1, Math.min(1000, Math.floor(Number(limit) || 1)));
  const safeWindow = Math.max(1, Math.min(86400, Math.floor(Number(windowSec) || 86400)));
  const checkBucket = async bucketKey => {
    try {
      const res = await supabaseRequest(
        config,
        '/rest/v1/rpc/check_api_rate_limit',
        {
          method: 'POST',
          keyType: 'secret',
          body: {
            p_bucket_key: bucketKey,
            p_window_sec: safeWindow,
            p_max_requests: safeLimit,
          },
        },
        fetchImpl
      );
      if (!res.ok || !res.data || typeof res.data.allowed !== 'boolean') {
        return { ok: false };
      }
      return { ok: true, data: res.data };
    } catch {
      return { ok: false };
    }
  };

  const cidRes = await checkBucket(`guest:${group}:cid:${guestId}`);
  if (!cidRes.ok) return { ok: false, reason: 'unavailable' };

  let ipRes = null;
  if (ipHash) {
    ipRes = await checkBucket(`guest:${group}:ip:${ipHash}`);
    if (!ipRes.ok) return { ok: false, reason: 'unavailable' };
  }

  const cidCount = Math.max(0, Number(cidRes.data.count || 0));
  const ipCount = ipRes ? Math.max(0, Number(ipRes.data.count || 0)) : 0;
  const cidRemaining = Math.max(0, Number(cidRes.data.remaining ?? Math.max(0, safeLimit - cidCount)));
  const ipRemaining = ipRes ? Math.max(0, Number(ipRes.data.remaining ?? Math.max(0, safeLimit - ipCount))) : safeLimit;
  const allowed = Boolean(cidRes.data.allowed && (!ipRes || ipRes.data.allowed));
  const used = Math.max(cidCount, ipCount);
  const remaining = allowed ? Math.min(cidRemaining, ipRemaining) : 0;
  const retryAfterSec = allowed
    ? 0
    : Math.max(1, Number(cidRes.data.retryAfterSec || 0), Number(ipRes?.data?.retryAfterSec || 0), safeWindow);

  return { ok: true, allowed, group, limit: safeLimit, used, remaining, retryAfterSec };
}

export async function readGuestTrialBuckets(
  config,
  groupsConfig = {},
  { guestId = '', ipHash = '' } = {},
  fetchImpl = globalThis.fetch
) {
  const groups = Object.entries(groupsConfig);
  const defaults = {};
  for (const [group, limit] of groups) {
    const safeLimit = Math.max(1, Math.floor(Number(limit) || 1));
    defaults[group] = { limit: safeLimit, used: 0, remaining: safeLimit };
  }
  const keys = [];
  for (const [group] of groups) {
    if (guestId) keys.push(`guest:${group}:cid:${guestId}`);
    if (ipHash) keys.push(`guest:${group}:ip:${ipHash}`);
  }
  if (!config?.configured || !keys.length) return defaults;

  try {
    const inExpr = `(${keys.map(k => `"${k.replace(/"/g, '')}"`).join(',')})`;
    const res = await supabaseRequest(
      config,
      `/rest/v1/api_rate_limits?select=bucket_key,request_count,expires_at&bucket_key=in.${encodeURIComponent(inExpr)}`,
      { method: 'GET', keyType: 'secret' },
      fetchImpl
    );
    if (!res.ok || !Array.isArray(res.data)) return defaults;

    const nowMs = Date.now();
    const usedByGroup = {};
    for (const [group] of groups) usedByGroup[group] = 0;

    for (const row of res.data) {
      const expMs = new Date(row?.expires_at || 0).getTime();
      if (!Number.isFinite(expMs) || expMs <= nowMs) continue;
      const key = String(row?.bucket_key || '');
      const count = Math.max(0, Number(row?.request_count || 0));
      for (const [group] of groups) {
        if (key.startsWith(`guest:${group}:`)) {
          usedByGroup[group] = Math.max(usedByGroup[group], count);
        }
      }
    }

    const result = {};
    for (const [group, limit] of groups) {
      const safeLimit = Math.max(1, Math.floor(Number(limit) || 1));
      const used = usedByGroup[group] || 0;
      result[group] = { limit: safeLimit, used, remaining: Math.max(0, safeLimit - used) };
    }
    return result;
  } catch {
    return defaults;
  }
}

export async function readJsonBody(req, maxBytes = 8192) {
  const ct = String(req?.headers?.['content-type'] || '').trim();
  if (ct && !/^application\/json(?:\s*;|$)/i.test(ct)) {
    throw new Error('Unsupported content type');
  }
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
  const secFetchSite = String(req.headers?.['sec-fetch-site'] || '').trim().toLowerCase();
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }
  const origin = req.headers?.origin;
  const referer = req.headers?.referer;
  const host = req.headers?.host;
  if (origin) {
    if (!host) return false;
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  if (referer) {
    if (!host) return false;
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }
  return true;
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
  const vercelForwarded = String(headers['x-vercel-forwarded-for'] || '').split(',')[0].trim();
  const realIp = String(headers['x-real-ip'] || '').trim();
  const forwarded = String(headers['x-forwarded-for'] || '').split(',')[0].trim();
  const socketIp = String(req?.socket?.remoteAddress || '').trim();
  const rawIp = (vercelForwarded || realIp || forwarded || socketIp).replace(/^::ffff:/i, '').trim();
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
  const rawPrefs = extractProjectedPrefs(profile);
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
  const rawPrefs = extractProjectedPrefs(row);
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

export async function fetchRawWorkspacePrefs(config, userId, fetchImpl = globalThis.fetch) {
  if (!config?.configured || !userId) {
    return { ok: false, prefs: null };
  }
  const res = await supabaseRequest(
    config,
    `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=workspace_prefs&limit=1`,
    { method: 'GET', keyType: 'secret' },
    fetchImpl
  );
  if (!res.ok || !Array.isArray(res.data) || !res.data[0]) {
    return { ok: false, prefs: null };
  }
  const raw = res.data[0].workspace_prefs;
  if (raw === null || raw === undefined) {
    return { ok: true, prefs: {} };
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return { ok: true, prefs: { ...raw } };
  }
  return { ok: false, prefs: null };
}

const EMAIL_LIKE_RE = /[^\s@]+@[^\s@]+/;

export function looksLikeEmail(value) {
  return EMAIL_LIKE_RE.test(String(value || ''));
}

/**
 * Safe label for any presence or public surface.
 * Priority: nickname > displayName > 'Workspace Agent'. Anything email-like is masked.
 */
export function getSafePublicName(user, fallback = 'Workspace Agent') {
  if (!user || typeof user !== 'object') return fallback;
  const candidates = [
    user.nickname,
    user.publicName,
    user.displayName,
    user.display_name,
  ];
  for (const raw of candidates) {
    const clean = String(raw || '').trim().replace(/\s+/g, ' ');
    if (clean && !looksLikeEmail(clean)) return clean;
  }
  return fallback;
}

export function sanitizeProfile(row) {
  if (!row) return null;
  const rawPrefs = extractProjectedPrefs(row);
  const { security: _hiddenSec, ...publicPrefs } = rawPrefs;
  const nickname = normalizeNickname(rawPrefs.nickname);
  const agentType = normalizeAgentType(rawPrefs.agentType);
  const reviewNameMode = normalizeReviewNameMode(rawPrefs.reviewNameMode);
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    nickname,
    publicName: getSafePublicName({ nickname, displayName: row.display_name }),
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
    // 1) Strict IP Lock check (fail closed on Vercel when client IP cannot be determined)
    if (sec.ipLockEnabled && sec.trustedIpHash && !net.ipHash && Boolean(env?.VERCEL)) {
      clearSessionCookies(req, res, env);
      return { configured: true, authenticated: false, user: null, reason: 'ip_mismatch', config };
    }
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
