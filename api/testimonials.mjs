import {
  checkSameOrigin,
  extractProjectedPrefs,
  fetchRawWorkspacePrefs,
  getSessionContext,
  getSupabaseConfig,
  normalizeAgentType,
  normalizeReviewNameMode,
  parseNicknameInput,
  readJsonBody,
  resolveProfileAvatarKey,
  resolveTestimonialAuthorName,
  sendJson,
  supabaseRequest,
} from './_supabase.mjs';
import { createTestimonialTranslator, getTestimonialTranslation } from './_testimonial-translations.mjs';

export const ALLOWED_TESTIMONIAL_FEATURES = new Set([
  'Phone Desk - EPIC Notes',
  'Five9 Chat Formatter',
  'Chat Desk - Pay Off & PIF',
  'Custom Scripts & Notes',
  'Phone Scripts & States',
  'Five9 Worksheet',
  'Bank Lookup & Directory',
  'Payroll Deposit Finder',
  'Brand Directory',
  'Overall Workspace',
]);

const recentTestimonialsPath = '/rest/v1/testimonials?select=*&order=created_at.desc,id.desc&limit=200';

function mapTestimonialRow(row, profileById, currentUserId, translationEnabled) {
  const profile = profileById.get(row.user_id) || null;
  const authorName = resolveTestimonialAuthorName(profile);
  const rawPrefs = extractProjectedPrefs(profile);
  return {
    id: row.id,
    authorId: row.user_id || null,
    rating: Number(row.rating || 5),
    bestFeature: String(row.best_feature || ''),
    feedback: String(row.feedback || ''),
    ...getTestimonialTranslation(row, translationEnabled),
    authorName,
    authorAvatarKey: resolveProfileAvatarKey(profile),
    authorAgentType: normalizeAgentType(rawPrefs.agentType || profile?.agentType),
    reviewNameMode: normalizeReviewNameMode(rawPrefs.reviewNameMode || profile?.reviewNameMode),
    isOwn: Boolean(currentUserId && row.user_id === currentUserId),
    createdAt: row.created_at || null,
  };
}

async function applyReviewIdentityUpdates(config, session, body, fetchImpl) {
  const hasMode = Object.prototype.hasOwnProperty.call(body || {}, 'reviewNameMode');
  const hasDisplayName = Object.prototype.hasOwnProperty.call(body || {}, 'displayName');
  const hasNickname = Object.prototype.hasOwnProperty.call(body || {}, 'nickname');

  const fallbackProfile = {
    display_name: session.user.displayName || session.user.email,
    nickname: session.user.nickname || null,
    agentType: session.user.agentType || null,
    reviewNameMode: session.user.reviewNameMode || 'nickname',
    avatar_key: session.user.avatarKey || null,
    workspace_prefs: session.user.workspacePrefs || {},
  };

  if (!hasMode && !hasDisplayName && !hasNickname) {
    return { ok: true, profile: fallbackProfile, updatedUser: null };
  }

  const patch = {};
  if (hasDisplayName) {
    const cleanName = String(body.displayName || '').replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      return { ok: false, status: 400, error: 'Full name must be between 2 and 80 characters.' };
    }
    patch.display_name = cleanName;
  }

  let parsedNick = null;
  if (hasNickname) {
    parsedNick = parseNicknameInput(body.nickname);
    if (!parsedNick.valid) {
      return { ok: false, status: 400, error: 'Nickname must be between 2 and 32 characters (or leave blank to clear).' };
    }
  }

  const nextMode = hasMode ? normalizeReviewNameMode(body.reviewNameMode) : null;
  if (hasMode || hasNickname) {
    const rawPrefRes = await fetchRawWorkspacePrefs(config, session.user.id, fetchImpl);
    if (!rawPrefRes.ok) {
      return { ok: false, status: 503, error: 'Unable to update your review identity right now.' };
    }
    const basePrefs = rawPrefRes.prefs;
    if (hasNickname) {
      if (parsedNick.value) {
        basePrefs.nickname = parsedNick.value;
      } else {
        delete basePrefs.nickname;
      }
    }
    if (hasMode) {
      basePrefs.reviewNameMode = nextMode;
    }
    patch.workspace_prefs = basePrefs;
  }

  const patchRes = await supabaseRequest(
    config,
    `/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}&select=id,display_name,avatar_key,workspace_prefs`,
    {
      method: 'PATCH',
      keyType: 'secret',
      headers: { Prefer: 'return=representation' },
      body: patch,
    },
    fetchImpl
  );
  if (!patchRes.ok) {
    return { ok: false, status: 503, error: 'Could not update your review display name right now.' };
  }
  const updatedRow = Array.isArray(patchRes.data) ? patchRes.data[0] : null;
  const mergedRow = updatedRow || {
    ...fallbackProfile,
    display_name: patch.display_name || fallbackProfile.display_name,
    workspace_prefs: patch.workspace_prefs || fallbackProfile.workspace_prefs,
  };
  const nextPrefs = mergedRow.workspace_prefs && typeof mergedRow.workspace_prefs === 'object' ? mergedRow.workspace_prefs : {};
  const nextNick = nextPrefs.nickname || null;
  return {
    ok: true,
    profile: mergedRow,
    updatedUser: {
      displayName: mergedRow.display_name || session.user.displayName,
      nickname: nextNick,
      publicName: nextNick || mergedRow.display_name || session.user.displayName,
      reviewNameMode: normalizeReviewNameMode(nextPrefs.reviewNameMode),
    },
  };
}

function computeStats(items) {
  const total = items.length;
  if (!total) {
    return { total: 0, averageRating: 0, topFeature: '' };
  }
  let sum = 0;
  const counts = new Map();
  for (const item of items) {
    sum += Number(item.rating || 0);
    if (item.bestFeature) {
      counts.set(item.bestFeature, (counts.get(item.bestFeature) || 0) + 1);
    }
  }
  let topFeature = '';
  let topCount = 0;
  for (const [feat, cnt] of counts.entries()) {
    if (cnt > topCount) {
      topCount = cnt;
      topFeature = feat;
    }
  }
  return {
    total,
    averageRating: Math.round((sum / total) * 10) / 10,
    topFeature,
  };
}

export function createTestimonialsHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  const translate = createTestimonialTranslator(env, fetchImpl);
  return async function handler(req, res) {
    const config = getSupabaseConfig(env);
    if (!config.configured) {
      return sendJson(res, 503, { configured: false, error: 'Testimonials service is not configured yet.' });
    }

    if (req.method === 'GET') {
      if (new URL(req.url || '/', 'http://localhost').searchParams.get('view') === 'translations') {
        try {
          let result = await supabaseRequest(config, recentTestimonialsPath, {}, fetchImpl);
          if (result.ok && Array.isArray(result.data) && translate && result.data.every(row => row.feedback_version != null)) {
            await translate(config);
            result = await supabaseRequest(config, recentTestimonialsPath, {}, fetchImpl);
          }
          if (result.ok && Array.isArray(result.data)) {
            return sendJson(res, 200, {
              translations: result.data.map(row => ({ id: row.id, ...getTestimonialTranslation(row, Boolean(translate)) })),
            });
          }
        } catch {
          // The initial page response already contains the original reviews.
        }
        return sendJson(res, 503, { error: 'Translations are temporarily unavailable.' });
      }
      let session = { authenticated: false, user: null, config };
      try {
        session = await getSessionContext(req, res, { env, fetchImpl });
      } catch {
        session = { authenticated: false, user: null, config };
      }

      try {
        const [testiRes, profilesRes] = await Promise.all([
          supabaseRequest(
            config,
            recentTestimonialsPath,
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
          supabaseRequest(
            config,
            '/rest/v1/profiles?select=id,display_name,avatar_key,pref_nickname:workspace_prefs->>nickname,pref_agent_type:workspace_prefs->>agentType,pref_avatar_key:workspace_prefs->>avatarKey,pref_review_name_mode:workspace_prefs->>reviewNameMode&limit=500',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
        ]);

        if (!testiRes.ok) {
          return sendJson(res, 503, { error: 'Could not load testimonials.' });
        }

        const profileById = new Map();
        if (profilesRes.ok && Array.isArray(profilesRes.data)) {
          for (const p of profilesRes.data) {
            profileById.set(p.id, p);
          }
        }

        const currentUserId = session.authenticated && session.user ? session.user.id : null;
        const rows = Array.isArray(testiRes.data) ? testiRes.data : [];
        const testimonials = rows.map(row => mapTestimonialRow(row, profileById, currentUserId, Boolean(translate)));
        const myTestimonial = currentUserId ? (testimonials.find(t => t.isOwn) || null) : null;

        return sendJson(res, 200, {
          testimonials,
          stats: computeStats(testimonials),
          hasSubmitted: Boolean(myTestimonial),
          myTestimonial,
        });
      } catch {
        return sendJson(res, 503, { error: 'Could not load testimonials.' });
      }
    }

    if (req.method === 'POST') {
      if (!checkSameOrigin(req)) {
        return sendJson(res, 403, { error: 'Invalid request origin.' });
      }

      let session;
      try {
        session = await getSessionContext(req, res, { env, fetchImpl });
      } catch {
        return sendJson(res, 503, { error: 'Testimonials service is temporarily unavailable.' });
      }

      if (!session.authenticated || !session.user) {
        return sendJson(res, 401, { error: 'Please sign in to submit your one-time review.' });
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid request payload.' });
      }

      const rating = Number(body?.rating);
      const bestFeature = String(body?.bestFeature || '').trim();
      const feedback = String(body?.feedback || '').trim();

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return sendJson(res, 400, { error: 'Please choose a star rating between 1 and 5.' });
      }
      if (!ALLOWED_TESTIMONIAL_FEATURES.has(bestFeature)) {
        return sendJson(res, 400, { error: 'Please select the feature that helped you most.' });
      }
      if (feedback.length < 10 || feedback.length > 800) {
        return sendJson(res, 400, { error: 'Feedback must be between 10 and 800 characters.' });
      }

      try {
        const existingRes = await supabaseRequest(
          config,
          `/rest/v1/testimonials?user_id=eq.${encodeURIComponent(session.user.id)}&select=id&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        if (existingRes.ok && Array.isArray(existingRes.data) && existingRes.data.length > 0) {
          return sendJson(res, 409, { error: 'You have already submitted your one-time review.' });
        }

        const identityResult = await applyReviewIdentityUpdates(config, session, body, fetchImpl);
        if (!identityResult.ok) {
          return sendJson(res, identityResult.status || 400, { error: identityResult.error });
        }

        const insertRes = await supabaseRequest(
          config,
          '/rest/v1/testimonials',
          {
            method: 'POST',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: {
              user_id: session.user.id,
              rating,
              best_feature: bestFeature,
              feedback,
            },
          },
          fetchImpl
        );

        if (!insertRes.ok) {
          if (insertRes.status === 409 || String(insertRes.data?.code || '') === '23505') {
            return sendJson(res, 409, { error: 'You have already submitted your one-time review.' });
          }
          return sendJson(res, 503, { error: 'Could not save your review right now.' });
        }

        const inserted = Array.isArray(insertRes.data) ? insertRes.data[0] : insertRes.data;
        const profileById = new Map([
          [session.user.id, identityResult.profile],
        ]);
        const [translated] = await translate?.(config, inserted.id) || [];
        const current = translated && translated.feedback_version === inserted.feedback_version ? translated : inserted;
        const testimonial = mapTestimonialRow(current, profileById, session.user.id, Boolean(translate));
        return sendJson(res, 201, {
          testimonial,
          hasSubmitted: true,
          ...(identityResult.updatedUser ? { user: identityResult.updatedUser } : {}),
        });
      } catch {
        return sendJson(res, 503, { error: 'Could not save your review right now.' });
      }
    }

    if (req.method === 'PATCH') {
      if (!checkSameOrigin(req)) {
        return sendJson(res, 403, { error: 'Invalid request origin.' });
      }

      let session;
      try {
        session = await getSessionContext(req, res, { env, fetchImpl });
      } catch {
        return sendJson(res, 503, { error: 'Testimonials service is temporarily unavailable.' });
      }

      if (!session.authenticated || !session.user) {
        return sendJson(res, 401, { error: 'Please sign in to edit your review.' });
      }

      let body;
      try {
        body = await readJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid request payload.' });
      }

      const rating = Number(body?.rating);
      const bestFeature = String(body?.bestFeature || '').trim();
      const feedback = String(body?.feedback || '').trim();

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return sendJson(res, 400, { error: 'Please choose a star rating between 1 and 5.' });
      }
      if (!ALLOWED_TESTIMONIAL_FEATURES.has(bestFeature)) {
        return sendJson(res, 400, { error: 'Please select the feature that helped you most.' });
      }
      if (feedback.length < 10 || feedback.length > 800) {
        return sendJson(res, 400, { error: 'Feedback must be between 10 and 800 characters.' });
      }

      try {
        const identityResult = await applyReviewIdentityUpdates(config, session, body, fetchImpl);
        if (!identityResult.ok) {
          return sendJson(res, identityResult.status || 400, { error: identityResult.error });
        }

        const patchRes = await supabaseRequest(
          config,
          `/rest/v1/testimonials?user_id=eq.${encodeURIComponent(session.user.id)}&select=*`,
          {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: {
              rating,
              best_feature: bestFeature,
              feedback,
            },
          },
          fetchImpl
        );

        if (!patchRes.ok) {
          return sendJson(res, 503, { error: 'Could not update your review right now.' });
        }

        const updated = Array.isArray(patchRes.data) ? patchRes.data[0] : patchRes.data;
        if (!updated) {
          return sendJson(res, 404, { error: 'No existing review found to edit.' });
        }

        const profileById = new Map([
          [session.user.id, identityResult.profile],
        ]);
        const [translated] = await translate?.(config, updated.id) || [];
        const current = translated && translated.feedback_version === updated.feedback_version ? translated : updated;
        const testimonial = mapTestimonialRow(current, profileById, session.user.id, Boolean(translate));
        return sendJson(res, 200, {
          testimonial,
          hasSubmitted: true,
          ...(identityResult.updatedUser ? { user: identityResult.updatedUser } : {}),
        });
      } catch {
        return sendJson(res, 503, { error: 'Could not update your review right now.' });
      }
    }

    res.setHeader('Allow', 'GET, POST, PATCH');
    return sendJson(res, 405, { error: 'Method not allowed.' });
  };
}

export default createTestimonialsHandler();
