import {
  ACCESS_COOKIE,
  checkSameOrigin,
  clearSessionCookies,
  extractClientNetworkInfo,
  generateSessionId,
  getRawSecurityState,
  getSessionContext,
  getSupabaseConfig,
  isValidEmail,
  normalizeEmail,
  parseAvatarKeyInput,
  parseCookies,
  readJsonBody,
  sanitizeProfile,
  sendJson,
  setSessionCookies,
  supabaseRequest,
} from './_supabase.mjs';

const ALLOWED_POST_ACTIONS = new Set(['login', 'register', 'logout', 'track-event', 'update-profile', 'save-workspace-prefs']);

function sanitizeWorkspacePrefsPayload(raw, existing = {}) {
  const base = existing && typeof existing === 'object' && !Array.isArray(existing) ? { ...existing } : {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  if (Array.isArray(raw.customNotes)) {
    base.customNotes = raw.customNotes
      .filter(it => it && typeof it.title === 'string' && typeof it.body === 'string')
      .slice(0, 150)
      .map(it => ({
        id: String(it.id || '').slice(0, 64),
        title: String(it.title).trim().slice(0, 100),
        category: ['Script', 'Note', 'Quick Snippet'].includes(it.category) ? it.category : 'Script',
        folderId: it.folderId ? String(it.folderId).slice(0, 64) : null,
        tag: String(it.tag || '').trim().slice(0, 32),
        pinned: Boolean(it.pinned),
        body: String(it.body).slice(0, 4000),
        updatedAt: String(it.updatedAt || '').slice(0, 40),
      }));
  }
  if (Array.isArray(raw.customFolders)) {
    base.customFolders = raw.customFolders
      .filter(f => f && typeof f.id === 'string' && typeof f.name === 'string')
      .slice(0, 80)
      .map(f => ({
        id: String(f.id).slice(0, 64),
        name: String(f.name).trim().slice(0, 40),
        parentId: f.parentId ? String(f.parentId).slice(0, 64) : null,
        expanded: f.expanded !== false,
      }));
  }
  if (raw.customPrefs && typeof raw.customPrefs === 'object' && !Array.isArray(raw.customPrefs)) {
    base.customPrefs = {
      layout: ['cards', 'compact', 'split', 'columns'].includes(raw.customPrefs.layout) ? raw.customPrefs.layout : 'cards',
      cardStyle: ['default', 'accent-left', 'tinted'].includes(raw.customPrefs.cardStyle) ? raw.customPrefs.cardStyle : 'default',
      textSize: ['sm', 'md', 'lg'].includes(raw.customPrefs.textSize) ? raw.customPrefs.textSize : 'md',
      sort: ['custom', 'pinned', 'recent', 'alpha'].includes(raw.customPrefs.sort) ? raw.customPrefs.sort : 'custom',
    };
  }
  if (Array.isArray(raw.pinnedNoteIds)) {
    base.pinnedNoteIds = raw.pinnedNoteIds
      .filter(id => typeof id === 'string' && /^note-[a-z0-9-]{2,64}$/.test(id))
      .slice(0, 64);
  }
  if (Array.isArray(raw.chatScriptOrder)) {
    const cleanOrder = [];
    for (const id of raw.chatScriptOrder) {
      if (typeof id === 'string' && /^[a-z0-9-]{2,32}$/.test(id) && !cleanOrder.includes(id)) {
        cleanOrder.push(id);
        if (cleanOrder.length >= 20) break;
      }
    }
    base.chatScriptOrder = cleanOrder;
  }
  return base;
}
const ALLOWED_EVENT_TYPES = new Set(['tool_use', 'note_use', 'desk_visit']);
const ALLOWED_DESKS = new Set(['chat', 'phone', 'bank', 'overview']);
const VALID_INVITE_RE = /^[A-Z0-9-]{4,32}$/;
const VALID_TOOL_KEY_RE = /^[a-z0-9-]{2,48}$/;
const VALID_NOTE_ID_RE = /^note-[a-z0-9-]{2,64}$/;
const VALID_EVENT_ID_RE = /^[a-zA-Z0-9_-]{8,80}$/;

async function rollbackClaimedInvite(config, inviteId, fetchImpl) {
  if (!inviteId) return;
  try {
    await supabaseRequest(config, `/rest/v1/invite_codes?id=eq.${encodeURIComponent(inviteId)}`, {
      method: 'PATCH',
      keyType: 'secret',
      body: {
        status: 'active',
        used_at: null,
        used_by: null,
        used_by_email: null,
      },
    }, fetchImpl);
  } catch {
    // Best-effort compensation
  }
}

async function deleteAuthUserBestEffort(config, userId, fetchImpl) {
  if (!userId) return;
  try {
    await supabaseRequest(config, `/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      keyType: 'secret',
    }, fetchImpl);
  } catch {
    // Best-effort cleanup
  }
}

async function logoutAuthTokenBestEffort(config, accessToken, fetchImpl) {
  if (!config?.configured || !accessToken) return;
  try {
    await supabaseRequest(config, '/auth/v1/logout', {
      method: 'POST',
      keyType: 'publishable',
      bearerJwt: accessToken,
    }, fetchImpl);
  } catch {
    // Best-effort sign-out
  }
}

export function createAuthHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }

    const config = getSupabaseConfig(env);

    if (req.method === 'GET') {
      if (!config.configured) {
        return sendJson(res, 200, {
          configured: false,
          authenticated: false,
          needsAdminBootstrap: false,
          user: null,
          reason: 'unconfigured',
        });
      }

      try {
        const session = await getSessionContext(req, res, { env, fetchImpl });
        let needsAdminBootstrap = false;
        let activeAnnouncement = null;

        if (!session.authenticated && config.bootstrapAdminEmail) {
          const adminRes = await supabaseRequest(
            config,
            '/rest/v1/profiles?role=eq.admin&select=id&limit=1',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          );
          if (adminRes.ok && Array.isArray(adminRes.data)) {
            needsAdminBootstrap = adminRes.data.length === 0;
          }
        } else if (session.authenticated) {
          try {
            const annRes = await supabaseRequest(
              config,
              '/rest/v1/site_updates?category=eq.announcement&is_pinned=eq.true&select=id,title,summary,version_tag,created_at&order=created_at.desc&limit=1',
              { method: 'GET', keyType: 'secret' },
              fetchImpl
            );
            const row = annRes.ok && Array.isArray(annRes.data) ? annRes.data[0] : null;
            if (row && row.id) {
              activeAnnouncement = {
                id: row.id,
                title: row.title || '',
                summary: row.summary || '',
                versionTag: row.version_tag || '',
                createdAt: row.created_at || null,
              };
            }
          } catch {
            activeAnnouncement = null;
          }
        }

        return sendJson(res, 200, {
          configured: true,
          authenticated: session.authenticated,
          needsAdminBootstrap,
          user: session.user,
          reason: session.reason,
          activeAnnouncement,
        });
      } catch {
        return sendJson(res, 503, {
          configured: true,
          authenticated: false,
          needsAdminBootstrap: false,
          user: null,
          error: 'Authentication check is temporarily unavailable.',
        });
      }
    }

    if (!checkSameOrigin(req)) {
      return sendJson(res, 403, { error: 'Origin not allowed.' });
    }

    let body;
    try {
      body = await readJsonBody(req, 8192);
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return sendJson(res, 400, { error: 'Invalid request payload.' });
    }

    const action = String(body.action || '');
    if (!ALLOWED_POST_ACTIONS.has(action)) {
      return sendJson(res, 400, { error: 'Unknown authentication action.' });
    }

    if (action === 'logout') {
      const cookies = parseCookies(req);
      await logoutAuthTokenBestEffort(config, cookies[ACCESS_COOKIE] || '', fetchImpl);
      clearSessionCookies(req, res, env);
      return sendJson(res, 200, { authenticated: false, user: null });
    }

    if (!config.configured) {
      return sendJson(res, 503, {
        configured: false,
        error: 'Authentication service is not configured yet.',
      });
    }

    try {
      if (action === 'login') {
        const email = normalizeEmail(body.email);
        const password = typeof body.password === 'string' ? body.password : '';

        if (!isValidEmail(email) || !password || password.length > 256) {
          return sendJson(res, 400, { error: 'Enter a valid email address and password.' });
        }

        const tokenRes = await supabaseRequest(config, '/auth/v1/token?grant_type=password', {
          method: 'POST',
          keyType: 'publishable',
          body: { email, password },
        }, fetchImpl);

        if (!tokenRes.ok || !tokenRes.data?.access_token || !tokenRes.data?.user?.id) {
          const msg = String(tokenRes.data?.msg || tokenRes.data?.error_description || '');
          if (/banned|suspended/i.test(msg)) {
            return sendJson(res, 403, { error: 'This account has been suspended. Contact the administrator.' });
          }
          return sendJson(res, 401, { error: 'Invalid email or password.' });
        }

        const userId = tokenRes.data.user.id;
        const profileRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        const profile = Array.isArray(profileRes.data) ? profileRes.data[0] : null;

        if (!profile || profile.status !== 'active') {
          await logoutAuthTokenBestEffort(config, tokenRes.data.access_token, fetchImpl);
          clearSessionCookies(req, res, env);
          return sendJson(res, 403, { error: 'This account has been suspended. Contact the administrator.' });
        }

        const nowIso = new Date().toISOString();
        const existingPrefs = profile.workspace_prefs && typeof profile.workspace_prefs === 'object' && !Array.isArray(profile.workspace_prefs)
          ? profile.workspace_prefs
          : {};
        const sec = getRawSecurityState(existingPrefs);
        const net = extractClientNetworkInfo(req, env);
        const isNonAdmin = profile.role !== 'admin';

        // Strict IP Lock enforcement on login for non-admin accounts
        if (isNonAdmin && sec.ipLockEnabled && net.ipHash && sec.trustedIpHash && sec.trustedIpHash !== net.ipHash) {
          const blockedSec = {
            ...sec,
            lastBlockedLocation: net.location || 'Unknown location',
            lastBlockedAt: nowIso,
          };
          await supabaseRequest(config, `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
            method: 'PATCH',
            keyType: 'secret',
            body: { workspace_prefs: { ...existingPrefs, security: blockedSec } },
          }, fetchImpl);
          await logoutAuthTokenBestEffort(config, tokenRes.data.access_token, fetchImpl);
          clearSessionCookies(req, res, env);
          return sendJson(res, 403, {
            error: 'Login blocked: unrecognized IP address or location. Ask your workspace admin to reset your trusted IP.',
            reason: 'ip_mismatch',
          });
        }

        const newSessionId = generateSessionId();
        const nextSec = {
          ...sec,
          activeSessionId: newSessionId,
          ...(isNonAdmin && net.ipHash && !sec.trustedIpHash
            ? {
                trustedIpHash: net.ipHash,
                trustedLocation: net.location || 'Trusted Network',
                boundAt: nowIso,
              }
            : {}),
        };
        const nextPrefs = { ...existingPrefs, security: nextSec };

        await supabaseRequest(config, `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`, {
          method: 'PATCH',
          keyType: 'secret',
          body: {
            last_sign_in_at: nowIso,
            workspace_prefs: nextPrefs,
          },
        }, fetchImpl);

        setSessionCookies(req, res, {
          accessToken: tokenRes.data.access_token,
          refreshToken: tokenRes.data.refresh_token,
          sessionId: newSessionId,
          expiresIn: tokenRes.data.expires_in || 3600,
        }, env);

        return sendJson(res, 200, {
          authenticated: true,
          user: sanitizeProfile({ ...profile, last_sign_in_at: nowIso, workspace_prefs: nextPrefs }),
        });
      }

      if (action === 'register') {
        const displayName = String(body.displayName || '').trim().replace(/\s+/g, ' ');
        const email = normalizeEmail(body.email);
        const password = typeof body.password === 'string' ? body.password : '';
        const inviteCode = String(body.inviteCode || '').trim().toUpperCase();

        if (displayName.length < 2 || displayName.length > 80) {
          return sendJson(res, 400, { error: 'Display name must be between 2 and 80 characters.' });
        }
        if (!isValidEmail(email)) {
          return sendJson(res, 400, { error: 'Enter a valid email address.' });
        }
        if (password.length < 8 || password.length > 128) {
          return sendJson(res, 400, { error: 'Password must be between 8 and 128 characters.' });
        }
        if (inviteCode && !VALID_INVITE_RE.test(inviteCode)) {
          return sendJson(res, 400, { error: 'Invitation code format is invalid.' });
        }

        const existingAdminsRes = await supabaseRequest(
          config,
          '/rest/v1/profiles?role=eq.admin&select=id&limit=1',
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        if (!existingAdminsRes.ok || !Array.isArray(existingAdminsRes.data)) {
          return sendJson(res, 503, { error: 'Registration service is temporarily unavailable.' });
        }

        const hasExistingAdmin = existingAdminsRes.data.length > 0;
        const isBootstrapAdmin =
          !hasExistingAdmin &&
          Boolean(config.bootstrapAdminEmail) &&
          email === config.bootstrapAdminEmail &&
          !inviteCode;

        if (!isBootstrapAdmin && !inviteCode) {
          return sendJson(res, 400, { error: 'A valid invitation code is required to register.' });
        }

        const existingEmailRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?email=eq.${encodeURIComponent(email)}&select=id&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        if (existingEmailRes.ok && Array.isArray(existingEmailRes.data) && existingEmailRes.data.length > 0) {
          return sendJson(res, 409, { error: 'An account with this email already exists.' });
        }

        const nowIso = new Date().toISOString();
        let claimedInvite = null;

        if (!isBootstrapAdmin) {
          const claimPath =
            `/rest/v1/invite_codes?code=eq.${encodeURIComponent(inviteCode)}` +
            `&status=eq.active&or=(expires_at.is.null,expires_at.gt.${nowIso})`;
          const claimRes = await supabaseRequest(config, claimPath, {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: {
              status: 'used',
              used_at: nowIso,
              used_by_email: email,
            },
          }, fetchImpl);

          if (!claimRes.ok) {
            return sendJson(res, 503, { error: 'Could not verify invitation code right now.' });
          }

          claimedInvite = Array.isArray(claimRes.data) ? claimRes.data[0] : null;
          if (!claimedInvite) {
            return sendJson(res, 400, { error: 'Invalid, expired, or already used invitation code.' });
          }
        }

        const targetRole = isBootstrapAdmin ? 'admin' : 'agent';
        const createUserRes = await supabaseRequest(config, '/auth/v1/admin/users', {
          method: 'POST',
          keyType: 'secret',
          body: {
            email,
            password,
            email_confirm: true,
            app_metadata: { role: targetRole },
            user_metadata: { display_name: displayName },
          },
        }, fetchImpl);

        if (!createUserRes.ok || !createUserRes.data?.id) {
          await rollbackClaimedInvite(config, claimedInvite?.id, fetchImpl);
          const msg = String(createUserRes.data?.msg || createUserRes.data?.message || '');
          if (createUserRes.status === 422 || createUserRes.status === 409 || /already|exists|registered/i.test(msg)) {
            return sendJson(res, 409, { error: 'An account with this email already exists.' });
          }
          return sendJson(res, 400, { error: msg || 'Unable to create account.' });
        }

        const createdUserId = createUserRes.data.id;
        const insertProfileRes = await supabaseRequest(config, '/rest/v1/profiles', {
          method: 'POST',
          keyType: 'secret',
          headers: { Prefer: 'return=representation' },
          body: {
            id: createdUserId,
            email,
            display_name: displayName,
            role: targetRole,
            status: 'active',
            invite_code_id: claimedInvite ? claimedInvite.id : null,
            last_sign_in_at: nowIso,
          },
        }, fetchImpl);

        const createdProfile = Array.isArray(insertProfileRes.data) ? insertProfileRes.data[0] : null;
        if (!insertProfileRes.ok || !createdProfile) {
          await deleteAuthUserBestEffort(config, createdUserId, fetchImpl);
          await rollbackClaimedInvite(config, claimedInvite?.id, fetchImpl);
          return sendJson(res, 409, { error: 'Account could not be finalized. Please try again.' });
        }

        if (claimedInvite?.id) {
          await supabaseRequest(config, `/rest/v1/invite_codes?id=eq.${encodeURIComponent(claimedInvite.id)}`, {
            method: 'PATCH',
            keyType: 'secret',
            body: { used_by: createdUserId },
          }, fetchImpl);
        }

        const signInRes = await supabaseRequest(config, '/auth/v1/token?grant_type=password', {
          method: 'POST',
          keyType: 'publishable',
          body: { email, password },
        }, fetchImpl);

        if (signInRes.ok && signInRes.data?.access_token) {
          const regNet = extractClientNetworkInfo(req, env);
          const regSessionId = generateSessionId();
          const regPrefs = {
            ...(createdProfile.workspace_prefs && typeof createdProfile.workspace_prefs === 'object' ? createdProfile.workspace_prefs : {}),
            security: {
              ipLockEnabled: true,
              trustedIpHash: !isBootstrapAdmin && regNet.ipHash ? regNet.ipHash : '',
              trustedLocation: !isBootstrapAdmin && regNet.ipHash ? (regNet.location || 'Trusted Network') : '',
              boundAt: !isBootstrapAdmin && regNet.ipHash ? nowIso : null,
              activeSessionId: regSessionId,
              lastBlockedLocation: '',
              lastBlockedAt: null,
            },
          };
          await supabaseRequest(config, `/rest/v1/profiles?id=eq.${encodeURIComponent(createdUserId)}`, {
            method: 'PATCH',
            keyType: 'secret',
            body: { workspace_prefs: regPrefs },
          }, fetchImpl);
          createdProfile.workspace_prefs = regPrefs;
          setSessionCookies(req, res, {
            accessToken: signInRes.data.access_token,
            refreshToken: signInRes.data.refresh_token,
            sessionId: regSessionId,
            expiresIn: signInRes.data.expires_in || 3600,
          }, env);
        }

        return sendJson(res, 201, {
          authenticated: Boolean(signInRes.ok && signInRes.data?.access_token),
          user: sanitizeProfile(createdProfile),
          bootstrappedAdmin: isBootstrapAdmin,
        });
      }

      if (action === 'track-event') {
        const session = await getSessionContext(req, res, { env, fetchImpl });
        if (!session.authenticated || !session.user?.id) {
          return sendJson(res, 401, { error: 'Authentication required.' });
        }

        const eventType = String(body.eventType || '');
        const desk = String(body.desk || '');
        const toolKey = String(body.toolKey || '');
        const noteId = body.noteId == null || body.noteId === '' ? null : String(body.noteId);
        const eventId = body.eventId == null || body.eventId === '' ? null : String(body.eventId);

        if (!ALLOWED_EVENT_TYPES.has(eventType) || !ALLOWED_DESKS.has(desk) || !VALID_TOOL_KEY_RE.test(toolKey)) {
          return sendJson(res, 400, { error: 'Invalid usage event.' });
        }
        if (noteId !== null && !VALID_NOTE_ID_RE.test(noteId)) {
          return sendJson(res, 400, { error: 'Invalid note reference.' });
        }
        if (eventId !== null && !VALID_EVENT_ID_RE.test(eventId)) {
          return sendJson(res, 400, { error: 'Invalid event reference.' });
        }

        const insertRes = await supabaseRequest(config, '/rest/v1/tool_usage_events', {
          method: 'POST',
          keyType: 'secret',
          headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: {
            user_id: session.user.id,
            event_type: eventType,
            desk,
            tool_key: toolKey,
            note_id: noteId,
            event_id: eventId,
          },
        }, fetchImpl);

        if (!insertRes.ok) {
          return sendJson(res, 503, { error: 'Unable to record usage event.' });
        }
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'update-profile') {
        const session = await getSessionContext(req, res, { env, fetchImpl });
        if (!session.authenticated || !session.user?.id) {
          return sendJson(res, 401, { error: 'Authentication required.' });
        }

        const patch = {};
        if (Object.hasOwn(body, 'avatarKey')) {
          const parsedAvatar = parseAvatarKeyInput(body.avatarKey);
          if (!parsedAvatar.valid) {
            return sendJson(res, 400, { error: 'Invalid avatar selection.' });
          }
          patch.avatar_key = parsedAvatar.value;
        }

        if (Object.hasOwn(body, 'displayName')) {
          const cleanName = String(body.displayName || '').trim();
          if (cleanName.length < 2 || cleanName.length > 80) {
            return sendJson(res, 400, { error: 'Display name must be between 2 and 80 characters.' });
          }
          patch.display_name = cleanName;
        }

        if (Object.keys(patch).length === 0) {
          return sendJson(res, 400, { error: 'No profile changes were submitted.' });
        }

        const patchRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at`,
          {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: patch,
          },
          fetchImpl
        );

        const updatedProfile = Array.isArray(patchRes.data) ? patchRes.data[0] : null;
        if (!patchRes.ok || !updatedProfile) {
          return sendJson(res, 503, { error: 'Unable to save your profile right now.' });
        }

        return sendJson(res, 200, {
          ok: true,
          user: sanitizeProfile(updatedProfile),
        });
      }

      if (action === 'save-workspace-prefs') {
        const session = await getSessionContext(req, res, { env, fetchImpl });
        if (!session.authenticated || !session.user?.id) {
          return sendJson(res, 401, { error: 'Authentication required.' });
        }
        const merged = sanitizeWorkspacePrefsPayload(body.workspacePrefs, session.user.workspacePrefs);
        if (Buffer.byteLength(JSON.stringify(merged), 'utf8') > 65536) {
          return sendJson(res, 400, { error: 'Workspace preferences exceed maximum size.' });
        }
        const patchRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at`,
          {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: { workspace_prefs: merged },
          },
          fetchImpl
        );
        const updatedProfile = Array.isArray(patchRes.data) ? patchRes.data[0] : null;
        if (!patchRes.ok || !updatedProfile) {
          return sendJson(res, 503, { error: 'Unable to sync workspace preferences right now.' });
        }
        return sendJson(res, 200, {
          ok: true,
          workspacePrefs: sanitizeProfile(updatedProfile).workspacePrefs,
        });
      }
    } catch {
      return sendJson(res, 503, { error: 'Authentication service is temporarily unavailable.' });
    }

    return sendJson(res, 400, { error: 'Unsupported request.' });
  };
}

export default createAuthHandler();
