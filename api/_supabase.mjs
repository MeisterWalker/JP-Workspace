export const ACCESS_COOKIE = 'jpw_at';
export const REFRESH_COOKIE = 'jpw_rt';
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
    authorName: author?.display_name || author?.displayName || 'Workspace Admin',
    authorAvatarKey: normalizeAvatarKey(author?.avatar_key ?? author?.avatarKey),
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

export function setSessionCookies(req, res, { accessToken, refreshToken, expiresIn = 3600 }, env = process.env) {
  const secureAttr = isHttpsRequest(req, env) ? '; Secure' : '';
  const accessMaxAge = Math.max(60, Math.min(86400, Number(expiresIn) || 3600));
  const refreshMaxAge = 2592000;
  const cookies = [];

  if (accessToken) {
    cookies.push(
      `${ACCESS_COOKIE}=${encodeURIComponent(accessToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${accessMaxAge}${secureAttr}`
    );
  }
  if (refreshToken) {
    cookies.push(
      `${REFRESH_COOKIE}=${encodeURIComponent(refreshToken)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${refreshMaxAge}${secureAttr}`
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
  ]);
}

export function sanitizeProfile(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    role: row.role,
    status: row.status,
    avatarKey: normalizeAvatarKey(row.avatar_key),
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
    `/rest/v1/profiles?id=eq.${encodeURIComponent(authUser.id)}&select=id,email,display_name,role,status,avatar_key,invite_code_id,last_sign_in_at,created_at&limit=1`,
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

  return {
    configured: true,
    authenticated: true,
    accessToken,
    user: sanitizeProfile(profile),
    reason: 'ok',
    config,
  };
}
