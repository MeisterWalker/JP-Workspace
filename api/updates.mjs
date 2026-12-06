import {
  getSessionContext,
  sendJson,
  sortAndMapSiteUpdates,
  supabaseRequest,
} from './_supabase.mjs';

export function createUpdatesHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }

    let session;
    try {
      session = await getSessionContext(req, res, { env, fetchImpl });
    } catch {
      return sendJson(res, 503, { error: 'Updates service is temporarily unavailable.' });
    }

    if (!session.configured) {
      return sendJson(res, 503, { configured: false, error: 'Updates service is not configured yet.' });
    }

    if (!session.authenticated || !session.user) {
      return sendJson(res, 401, { error: 'Authentication required.' });
    }

    const { config } = session;

    try {
      const [updatesRes, profilesRes] = await Promise.all([
        supabaseRequest(
          config,
          '/rest/v1/site_updates?select=id,title,summary,category,version_tag,is_pinned,published_by,created_at&order=is_pinned.desc,created_at.desc&limit=50',
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        ),
        supabaseRequest(
          config,
          '/rest/v1/profiles?select=id,display_name,avatar_key,pref_nickname:workspace_prefs->>nickname,pref_avatar_key:workspace_prefs->>avatarKey&limit=500',
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        ),
      ]);

      if (!updatesRes.ok) {
        return sendJson(res, 503, { error: 'Could not load workspace updates.' });
      }

      const profileById = new Map();
      if (profilesRes.ok && Array.isArray(profilesRes.data)) {
        for (const p of profilesRes.data) {
          profileById.set(p.id, p);
        }
      }

      const rows = Array.isArray(updatesRes.data) ? updatesRes.data : [];
      return sendJson(res, 200, {
        updates: sortAndMapSiteUpdates(rows, profileById),
      });
    } catch {
      return sendJson(res, 503, { error: 'Could not load workspace updates.' });
    }
  };
}

export default createUpdatesHandler();
