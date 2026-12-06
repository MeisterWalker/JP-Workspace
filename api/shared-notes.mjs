import {
  checkSameOrigin,
  detectSharedNotePii,
  getSessionContext,
  getSupabaseConfig,
  normalizeAvatarKey,
  readJsonBody,
  resolveProfileAvatarKey,
  resolvePublicProfileName,
  sendJson,
  supabaseRequest,
} from './_supabase.mjs';

const VALID_CATEGORIES = new Set(['Script', 'Note', 'Quick Snippet']);
const VALID_SCOPES = new Set(['team', 'direct']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapSharedNoteRow(row, profileById, currentUser) {
  const author = profileById.get(row.author_id) || null;
  const recipient = row.recipient_id ? (profileById.get(row.recipient_id) || null) : null;
  const isOwn = Boolean(currentUser?.id && row.author_id === currentUser.id);
  const isRecipient = Boolean(currentUser?.id && row.recipient_id === currentUser.id);
  const isAdmin = currentUser?.role === 'admin';

  return {
    id: row.id,
    shareScope: row.share_scope === 'direct' ? 'direct' : 'team',
    title: String(row.title || ''),
    category: VALID_CATEGORIES.has(row.category) ? row.category : 'Script',
    tag: String(row.tag || ''),
    body: String(row.body || ''),
    isPinned: Boolean(row.is_pinned),
    directStatus: row.direct_status === 'accepted' ? 'accepted' : 'pending',
    authorId: row.author_id,
    authorName: resolvePublicProfileName(author, 'Workspace Member'),
    authorAvatarKey: resolveProfileAvatarKey(author),
    recipientId: row.recipient_id || null,
    recipientName: recipient ? resolvePublicProfileName(recipient, 'Teammate') : null,
    isOwn,
    isRecipient,
    canDelete: isOwn || isRecipient || isAdmin,
    canPin: isAdmin && row.share_scope === 'team',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || row.created_at || null,
  };
}

export function createSharedNotesHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async function handler(req, res) {
    const config = getSupabaseConfig(env);
    if (!config.configured) {
      return sendJson(res, 503, { configured: false, error: 'Shared notes service is not configured yet.' });
    }

    if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(req.method)) {
      res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }

    if (req.method !== 'GET' && !checkSameOrigin(req)) {
      return sendJson(res, 403, { error: 'Invalid request origin.' });
    }

    let session;
    try {
      session = await getSessionContext(req, res, { env, fetchImpl });
    } catch {
      return sendJson(res, 503, { error: 'Shared notes service is temporarily unavailable.' });
    }

    if (!session.authenticated || !session.user) {
      return sendJson(res, 401, { error: 'Please sign in to access shared notes.' });
    }
    const activeTimeout = session.user.timeout || null;
    if (session.user.role !== 'admin' && activeTimeout?.scope === 'both') {
      return sendJson(res, 403, {
        error: 'Your workspace access is currently paused by an administrator.',
        adminTimeout: activeTimeout,
      });
    }

    const user = session.user;
    const isAdmin = user.role === 'admin';

    if (req.method === 'GET') {
      try {
        const [teamRes, inboxRes, sentRes, profilesRes] = await Promise.all([
          supabaseRequest(
            config,
            '/rest/v1/shared_custom_notes?share_scope=eq.team&select=id,author_id,recipient_id,share_scope,title,category,tag,body,is_pinned,direct_status,created_at,updated_at&order=is_pinned.desc,created_at.desc&limit=200',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
          supabaseRequest(
            config,
            `/rest/v1/shared_custom_notes?share_scope=eq.direct&recipient_id=eq.${encodeURIComponent(user.id)}&select=id,author_id,recipient_id,share_scope,title,category,tag,body,is_pinned,direct_status,created_at,updated_at&order=created_at.desc&limit=100`,
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
          supabaseRequest(
            config,
            `/rest/v1/shared_custom_notes?share_scope=eq.direct&author_id=eq.${encodeURIComponent(user.id)}&select=id,author_id,recipient_id,share_scope,title,category,tag,body,is_pinned,direct_status,created_at,updated_at&order=created_at.desc&limit=100`,
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
          supabaseRequest(
            config,
            '/rest/v1/profiles?status=eq.active&select=id,display_name,avatar_key,role,pref_nickname:workspace_prefs->>nickname,pref_avatar_key:workspace_prefs->>avatarKey&order=display_name.asc&limit=500',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
        ]);

        if (!teamRes.ok || !inboxRes.ok || !sentRes.ok) {
          return sendJson(res, 503, { error: 'Could not load shared notes right now.' });
        }

        const profileById = new Map();
        const teammates = [];
        if (profilesRes.ok && Array.isArray(profilesRes.data)) {
          for (const p of profilesRes.data) {
            profileById.set(p.id, p);
            if (p.id !== user.id) {
              teammates.push({
                id: p.id,
                displayName: resolvePublicProfileName(p, 'Teammate'),
                avatarKey: resolveProfileAvatarKey(p),
                role: p.role === 'admin' ? 'admin' : 'agent',
              });
            }
          }
        }

        const teamNotes = (Array.isArray(teamRes.data) ? teamRes.data : []).map(r => mapSharedNoteRow(r, profileById, user));
        const directInbox = (Array.isArray(inboxRes.data) ? inboxRes.data : []).map(r => mapSharedNoteRow(r, profileById, user));
        const directSent = (Array.isArray(sentRes.data) ? sentRes.data : []).map(r => mapSharedNoteRow(r, profileById, user));

        return sendJson(res, 200, {
          teamNotes,
          directInbox,
          directSent,
          teammates,
        });
      } catch {
        return sendJson(res, 503, { error: 'Could not load shared notes right now.' });
      }
    }

    if (req.method === 'POST') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid request payload.' });
      }

      const shareScope = String(body?.shareScope || 'team').trim().toLowerCase();
      const title = String(body?.title || '').trim().slice(0, 100);
      const category = VALID_CATEGORIES.has(body?.category) ? body.category : 'Script';
      const tag = String(body?.tag || '').trim().slice(0, 32);
      const content = String(body?.body || '').trim().slice(0, 4000);
      const recipientIdRaw = body?.recipientId ? String(body.recipientId).trim() : null;

      if (!VALID_SCOPES.has(shareScope)) {
        return sendJson(res, 400, { error: 'Share scope must be team or direct.' });
      }
      if (!title || !content) {
        return sendJson(res, 400, { error: 'Title and note content are required.' });
      }
      const piiHits = detectSharedNotePii(`${title}\n${tag}\n${content}`);
      if (piiHits.length) {
        return sendJson(res, 400, {
          error: `Potential customer PII detected (${piiHits.join(', ')}). Replace sensitive values with placeholders before sharing.`,
          piiFields: piiHits,
        });
      }

      let recipientId = null;
      let recipientProfile = null;
      if (shareScope === 'direct') {
        if (!recipientIdRaw || !UUID_RE.test(recipientIdRaw)) {
          return sendJson(res, 400, { error: 'Please select a valid teammate to share with.' });
        }
        if (recipientIdRaw === user.id) {
          return sendJson(res, 400, { error: 'You cannot directly share a note to yourself.' });
        }
        const recRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(recipientIdRaw)}&status=eq.active&select=id,display_name,avatar_key,pref_nickname:workspace_prefs->>nickname,pref_avatar_key:workspace_prefs->>avatarKey&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        recipientProfile = Array.isArray(recRes.data) ? recRes.data[0] : null;
        if (!recipientProfile) {
          return sendJson(res, 404, { error: 'Selected teammate was not found or is inactive.' });
        }
        recipientId = recipientProfile.id;
      }

      try {
        const insertRes = await supabaseRequest(
          config,
          '/rest/v1/shared_custom_notes',
          {
            method: 'POST',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: {
              author_id: user.id,
              recipient_id: recipientId,
              share_scope: shareScope,
              title,
              category,
              tag,
              body: content,
              is_pinned: isAdmin && shareScope === 'team' ? Boolean(body?.isPinned) : false,
              direct_status: shareScope === 'team' ? 'accepted' : 'pending',
            },
          },
          fetchImpl
        );

        if (!insertRes.ok) {
          return sendJson(res, 503, { error: 'Could not share note right now.' });
        }

        const inserted = Array.isArray(insertRes.data) ? insertRes.data[0] : insertRes.data;
        const profileById = new Map([
          [user.id, { display_name: user.displayName || user.email, nickname: user.nickname || null, avatar_key: user.avatarKey || null, workspace_prefs: user.workspacePrefs || {} }],
        ]);
        if (recipientProfile) profileById.set(recipientProfile.id, recipientProfile);

        return sendJson(res, 201, {
          note: mapSharedNoteRow(inserted, profileById, user),
        });
      } catch {
        return sendJson(res, 503, { error: 'Could not share note right now.' });
      }
    }

    if (req.method === 'PATCH') {
      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid request payload.' });
      }

      const id = Number(body?.id);
      if (!Number.isInteger(id) || id <= 0) {
        return sendJson(res, 400, { error: 'Valid shared note ID is required.' });
      }

      const lookupRes = await supabaseRequest(
        config,
        `/rest/v1/shared_custom_notes?id=eq.${encodeURIComponent(id)}&select=id,author_id,recipient_id,share_scope,is_pinned&limit=1`,
        { method: 'GET', keyType: 'secret' },
        fetchImpl
      );
      const existing = Array.isArray(lookupRes.data) ? lookupRes.data[0] : null;
      if (!existing) {
        return sendJson(res, 404, { error: 'Shared note not found.' });
      }

      const canTouchNote = isAdmin
        || existing.author_id === user.id
        || (existing.share_scope === 'direct' && existing.recipient_id === user.id);
      if (!canTouchNote) {
        return sendJson(res, 403, { error: 'You do not have permission to modify this shared note.' });
      }

      const patch = { updated_at: new Date().toISOString() };
      if (Object.hasOwn(body, 'directStatus')) {
        const nextStatus = String(body.directStatus || '').trim().toLowerCase();
        if (nextStatus !== 'accepted') {
          return sendJson(res, 400, { error: 'Invalid direct share status.' });
        }
        if (existing.share_scope !== 'direct' || existing.recipient_id !== user.id) {
          return sendJson(res, 403, { error: 'Only the recipient can accept a direct shared note.' });
        }
        patch.direct_status = 'accepted';
      }
      if (Object.hasOwn(body, 'isPinned')) {
        if (!isAdmin || existing.share_scope !== 'team') {
          return sendJson(res, 403, { error: 'Only administrators can pin team shared notes.' });
        }
        patch.is_pinned = Boolean(body.isPinned);
      }
      if (Object.hasOwn(body, 'title') || Object.hasOwn(body, 'body')) {
        if (existing.author_id !== user.id && !isAdmin) {
          return sendJson(res, 403, { error: 'Only the author or an administrator can edit this shared note.' });
        }
        if (Object.hasOwn(body, 'title')) {
          const title = String(body.title || '').trim().slice(0, 100);
          if (!title) return sendJson(res, 400, { error: 'Title cannot be empty.' });
          patch.title = title;
        }
        if (Object.hasOwn(body, 'body')) {
          const content = String(body.body || '').trim().slice(0, 4000);
          if (!content) return sendJson(res, 400, { error: 'Note content cannot be empty.' });
          patch.body = content;
        }
        if (Object.hasOwn(body, 'category') && VALID_CATEGORIES.has(body.category)) {
          patch.category = body.category;
        }
        if (Object.hasOwn(body, 'tag')) {
          patch.tag = String(body.tag || '').trim().slice(0, 32);
        }
        const editPiiHits = detectSharedNotePii(`${patch.title || ''}\n${patch.tag || ''}\n${patch.body || ''}`);
        if (editPiiHits.length) {
          return sendJson(res, 400, {
            error: `Potential customer PII detected (${editPiiHits.join(', ')}). Replace sensitive values with placeholders before saving.`,
            piiFields: editPiiHits,
          });
        }
      }

      if (Object.keys(patch).length <= 1) {
        return sendJson(res, 400, { error: 'No valid changes were submitted.' });
      }

      const patchRes = await supabaseRequest(
        config,
        `/rest/v1/shared_custom_notes?id=eq.${encodeURIComponent(id)}&select=id,author_id,recipient_id,share_scope,title,category,tag,body,is_pinned,direct_status,created_at,updated_at`,
        {
          method: 'PATCH',
          keyType: 'secret',
          headers: { Prefer: 'return=representation' },
          body: patch,
        },
        fetchImpl
      );
      const updated = Array.isArray(patchRes.data) ? patchRes.data[0] : null;
      if (!patchRes.ok || !updated) {
        return sendJson(res, 503, { error: 'Could not update shared note.' });
      }
      const profileById = new Map([
        [user.id, { display_name: user.displayName || user.email, nickname: user.nickname || null, avatar_key: user.avatarKey || null, workspace_prefs: user.workspacePrefs || {} }],
      ]);
      return sendJson(res, 200, { note: mapSharedNoteRow(updated, profileById, user) });
    }

    if (req.method === 'DELETE') {
      let id = null;
      try {
        const url = new URL(req.url || '/', 'https://jp-workspace.local');
        const qId = Number(url.searchParams.get('id'));
        if (Number.isInteger(qId) && qId > 0) id = qId;
      } catch {
        // Ignore URL parse issues
      }
      if (!id) {
        try {
          const body = await readJsonBody(req);
          const bId = Number(body?.id);
          if (Number.isInteger(bId) && bId > 0) id = bId;
        } catch {
          // Ignore body parse issues
        }
      }
      if (!id) {
        return sendJson(res, 400, { error: 'Valid shared note ID is required.' });
      }

      const lookupRes = await supabaseRequest(
        config,
        `/rest/v1/shared_custom_notes?id=eq.${encodeURIComponent(id)}&select=id,author_id,recipient_id&limit=1`,
        { method: 'GET', keyType: 'secret' },
        fetchImpl
      );
      const existing = Array.isArray(lookupRes.data) ? lookupRes.data[0] : null;
      if (!existing) {
        return sendJson(res, 404, { error: 'Shared note not found.' });
      }
      if (existing.author_id !== user.id && existing.recipient_id !== user.id && !isAdmin) {
        return sendJson(res, 403, { error: 'You do not have permission to remove this shared note.' });
      }

      const delRes = await supabaseRequest(
        config,
        `/rest/v1/shared_custom_notes?id=eq.${encodeURIComponent(id)}`,
        { method: 'DELETE', keyType: 'secret' },
        fetchImpl
      );
      if (!delRes.ok) {
        return sendJson(res, 503, { error: 'Could not remove shared note.' });
      }
      return sendJson(res, 200, { ok: true, id });
    }
  };
}

export default createSharedNotesHandler();
