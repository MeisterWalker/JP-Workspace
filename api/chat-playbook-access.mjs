import {
  checkSameOrigin, getSessionContext, isValidEmail, normalizeEmail,
  readJsonBody, sendJson, supabaseRequest,
} from './_supabase.mjs';

const GRANTS = '/rest/v1/chat_playbook_testers';
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const PAGE_SIZE = 40;

export function createChatPlaybookAccessHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }
    if (req.method === 'POST' && !checkSameOrigin(req)) {
      return sendJson(res, 403, { error: 'Origin not allowed.' });
    }

    try {
      const session = await getSessionContext(req, res, { env, fetchImpl });
      if (!session.configured) return sendJson(res, 503, { error: 'Tester access is temporarily unavailable.' });
      if (!session.authenticated || !session.user) return sendJson(res, 401, { error: 'Sign in to JP Workspace.' });

      const { user, config } = session;
      const isAdmin = user.role === 'admin';
      const query = new URL(req.url || '/api/chat-playbook-access', 'http://localhost').searchParams;
      const view = query.get('view');
      const request = (path, options) => supabaseRequest(config, path, options, fetchImpl);

      if (req.method === 'GET' && !view) {
        if (!isAdmin) {
          const result = await request(`${GRANTS}?user_id=eq.${encodeURIComponent(user.id)}&select=user_id&limit=1`);
          if (!result.ok || !Array.isArray(result.data)) throw new Error('Unable to read tester access');
          if (!result.data.some(grant => grant.user_id === user.id)) {
            return sendJson(res, 403, { error: 'Your account does not have tester access.' });
          }
        }
        return sendJson(res, 200, { allowed: true, canManage: isAdmin, name: user.displayName || user.nickname || '' });
      }

      if (!isAdmin) return sendJson(res, 403, { error: 'Administrator access required.' });

      if (req.method === 'GET') {
        if (view !== 'accounts') return sendJson(res, 400, { error: 'Unknown view.' });
        const offset = Number(query.get('offset') || 0);
        const email = normalizeEmail(query.get('email'));
        if (!Number.isSafeInteger(offset) || offset < 0 || offset > 2147483647 - PAGE_SIZE || (email && !isValidEmail(email))) {
          return sendJson(res, 400, { error: 'Enter a valid account email or page.' });
        }
        const filters = new URLSearchParams({
          select: 'id,display_name,email,status', role: 'eq.agent', order: 'display_name.asc,id.asc',
          offset: String(offset), limit: String(PAGE_SIZE + 1),
        });
        if (email) filters.set('email', `eq.${email}`);
        const result = await request(`/rest/v1/profiles?${filters}`);
        if (!result.ok || !Array.isArray(result.data)) throw new Error('Unable to read accounts');
        const accounts = result.data.slice(0, PAGE_SIZE);
        let granted = new Set();
        if (accounts.length) {
          const ids = accounts.map(row => row.id);
          if (!ids.every(id => typeof id === 'string' && UUID.test(id))) throw new Error('Invalid account record');
          const grants = await request(`${GRANTS}?select=user_id&user_id=in.(${ids.join(',')})`);
          if (!grants.ok || !Array.isArray(grants.data)) throw new Error('Unable to read grants');
          granted = new Set(grants.data.map(row => row.user_id));
        }
        return sendJson(res, 200, {
          accounts: accounts.map(({ id, display_name, email, status }) => ({
            id, name: display_name, email, active: status === 'active', granted: granted.has(id),
          })),
          nextOffset: result.data.length > PAGE_SIZE ? offset + PAGE_SIZE : null,
        });
      }

      let body;
      try { body = await readJsonBody(req, 2048); } catch {
        return sendJson(res, 400, { error: 'Invalid request body.' });
      }
      const { action, userId } = body || {};
      if (typeof userId !== 'string' || !UUID.test(userId) || !['grant', 'revoke'].includes(action)) {
        return sendJson(res, 400, { error: 'Choose an account and a valid access action.' });
      }
      if (action === 'grant') {
        const target = await request(`/rest/v1/profiles?select=id&id=eq.${userId}&role=eq.agent&status=eq.active&limit=1`);
        if (!target.ok || !Array.isArray(target.data)) throw new Error('Unable to verify tester account');
        if (!target.data.length) return sendJson(res, 404, { error: 'An active agent account is required.' });
        const insert = await request(`${GRANTS}?on_conflict=user_id`, {
          method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
          body: { user_id: userId, granted_by: user.id },
        });
        if (!insert.ok) throw new Error('Unable to grant access');
      } else {
        const removal = await request(`${GRANTS}?user_id=eq.${userId}`, { method: 'DELETE' });
        if (!removal.ok) throw new Error('Unable to revoke access');
      }
      return sendJson(res, 200, { granted: action === 'grant' });
    } catch {
      return sendJson(res, 503, { error: 'Tester access is temporarily unavailable.' });
    }
  };
}

export default createChatPlaybookAccessHandler();
