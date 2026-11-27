import {
  checkSameOrigin,
  getSessionContext,
  getSupabaseConfig,
  readJsonBody,
  resolveProfileAvatarKey,
  sendJson,
  supabaseRequest,
} from './_supabase.mjs';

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

function mapTestimonialRow(row, profileById, currentUserId = null) {
  const profile = profileById.get(row.user_id) || null;
  const nick = String(profile?.workspace_prefs?.nickname || profile?.nickname || '').trim();
  const authorName = nick || String(profile?.display_name || 'Workspace Member').trim() || 'Workspace Member';
  return {
    id: row.id,
    rating: Number(row.rating || 5),
    bestFeature: String(row.best_feature || ''),
    feedback: String(row.feedback || ''),
    authorName,
    authorAvatarKey: resolveProfileAvatarKey(profile),
    isOwn: Boolean(currentUserId && row.user_id === currentUserId),
    createdAt: row.created_at || null,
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
  return async function handler(req, res) {
    const config = getSupabaseConfig(env);
    if (!config.configured) {
      return sendJson(res, 503, { configured: false, error: 'Testimonials service is not configured yet.' });
    }

    if (req.method === 'GET') {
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
            '/rest/v1/testimonials?select=id,user_id,rating,best_feature,feedback,created_at&order=created_at.desc&limit=200',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
          supabaseRequest(
            config,
            '/rest/v1/profiles?select=id,display_name,avatar_key,workspace_prefs&limit=500',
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
        const testimonials = rows.map(row => mapTestimonialRow(row, profileById, currentUserId));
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
          [session.user.id, { display_name: session.user.displayName || session.user.email, nickname: session.user.nickname || null, avatar_key: session.user.avatarKey || null }],
        ]);
        const testimonial = mapTestimonialRow(inserted, profileById, session.user.id);
        return sendJson(res, 201, {
          testimonial,
          hasSubmitted: true,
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
        const patchRes = await supabaseRequest(
          config,
          `/rest/v1/testimonials?user_id=eq.${encodeURIComponent(session.user.id)}&select=id,user_id,rating,best_feature,feedback,created_at`,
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
          [session.user.id, { display_name: session.user.displayName || session.user.email, nickname: session.user.nickname || null, avatar_key: session.user.avatarKey || null }],
        ]);
        const testimonial = mapTestimonialRow(updated, profileById, session.user.id);
        return sendJson(res, 200, {
          testimonial,
          hasSubmitted: true,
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
