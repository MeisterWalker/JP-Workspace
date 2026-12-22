const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const brandsConfigJs = fs.readFileSync(path.resolve(__dirname, '../brands.config.js'), 'utf8');
const statesConfigJs = fs.readFileSync(path.resolve(__dirname, '../states.config.js'), 'utf8');
const usMapPathsJs = fs.readFileSync(path.resolve(__dirname, '../us-map-paths.js'), 'utf8');
const scriptsConfigJs = fs.readFileSync(path.resolve(__dirname, '../scripts.config.js'), 'utf8');
const epicNotesDataJs = fs.readFileSync(path.resolve(__dirname, '../epic-notes-data.js'), 'utf8');
const epicAutoDetectJs = fs.readFileSync(path.resolve(__dirname, '../epic-auto-detect.js'), 'utf8');
const situationFinderJs = fs.readFileSync(path.resolve(__dirname, '../situation-finder.js'), 'utf8');
const paymentUtilsJs = fs.readFileSync(path.resolve(__dirname, '../paymentUtils.js'), 'utf8');
const payrollEngineJs = fs.readFileSync(path.resolve(__dirname, '../payroll-engine.js'), 'utf8');
const apiClientJs = fs.readFileSync(path.resolve(__dirname, '../api-client.js'), 'utf8');

function preloadSharedModules(ctx) {
  if (!ctx.globalThis) ctx.globalThis = ctx;
  vm.runInContext(brandsConfigJs, ctx);
  vm.runInContext(statesConfigJs, ctx);
  vm.runInContext(usMapPathsJs, ctx);
  vm.runInContext(scriptsConfigJs, ctx);
  vm.runInContext(epicNotesDataJs, ctx);
  vm.runInContext(epicAutoDetectJs, ctx);
  vm.runInContext(situationFinderJs, ctx);
  vm.runInContext(paymentUtilsJs, ctx);
  vm.runInContext(payrollEngineJs, ctx);
  vm.runInContext(apiClientJs, ctx);
  if (ctx.module && typeof ctx.module === 'object') ctx.module.exports = {};
}

function makeMockRes() {
  const headers = new Map();
  return {
    statusCode: 200,
    bodyText: '',
    headers,
    setHeader(k, v) { headers.set(String(k).toLowerCase(), v); },
    getHeader(k) { return headers.get(String(k).toLowerCase()); },
    end(txt = '') { this.bodyText = String(txt); },
    json() { return JSON.parse(this.bodyText || '{}'); },
  };
}

function makeReq({ method = 'GET', url = '/', headers = {}, body = undefined } = {}) {
  return {
    method,
    url,
    headers: { host: 'jp-workspace.vercel.app', ...headers },
    body,
    socket: { encrypted: true },
  };
}

function makeResponse(status, payload) {
  const text = payload === undefined || payload === null ? '' : JSON.stringify(payload);
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Map(),
    async text() { return text; },
    async json() { return payload; },
  };
}

const BASE_ENV = {
  SUPABASE_URL: 'https://ncpbswmbayfmqisgkkgp.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test_key_123456',
  SUPABASE_SECRET_KEY: 'sb_secret_test_key_123456',
  BOOTSTRAP_ADMIN_EMAIL: 'admin@jpworkspace.test',
  VERCEL_ENV: 'production',
};

test('Chat Playbooks tester access is account-specific and only admins can change it', async () => {
  const { createChatPlaybookAccessHandler } = await import('../api/chat-playbook-access.mjs');
  const ids = {
    admin: 'a1111111-1111-4111-8111-111111111111',
    tester: 'b2222222-2222-4222-8222-222222222222',
    other: 'c3333333-3333-4333-8333-333333333333',
  };
  const profiles = Object.entries(ids).map(([name, id]) => ({
    id, display_name: name, email: `${name}@example.test`, role: name === 'admin' ? 'admin' : 'agent', status: 'active',
  }));
  const grants = new Map();
  let databaseFails = false;
  const handler = createChatPlaybookAccessHandler({ env: BASE_ENV, fetchImpl: async (url, init) => {
    const { pathname, searchParams: p } = new URL(url);
    if (pathname === '/auth/v1/user') {
      const id = ids[String(init.headers.Authorization).replace('Bearer ', '')];
      return makeResponse(id ? 200 : 401, id ? { id } : {});
    }
    if (pathname === '/rest/v1/profiles') {
      const names = ['id', 'role', 'email', 'status'];
      return makeResponse(200, profiles.filter(profile => names.every(key => !p.has(key) || `eq.${profile[key]}` === p.get(key))));
    }
    assert.equal(pathname, '/rest/v1/chat_playbook_testers');
    assert.equal(init.headers.apikey, BASE_ENV.SUPABASE_SECRET_KEY);
    if (databaseFails) return makeResponse(503, {});
    if (init.method === 'POST') {
      const grant = JSON.parse(init.body);
      if (!grants.has(grant.user_id)) grants.set(grant.user_id, grant);
      return makeResponse(201, null);
    }
    if (init.method === 'DELETE') {
      grants.delete(p.get('user_id').slice(3));
      return makeResponse(204, null);
    }
    const filter = p.get('user_id');
    const matching = [...grants.values()].filter(row => filter.startsWith('eq.')
      ? filter === 'eq.' + row.user_id : filter.slice(4, -1).split(',').includes(row.user_id));
    return makeResponse(200, matching);
  } });
  async function call(account, { query = '', body, origin = 'https://jp-workspace.vercel.app' } = {}) {
    const res = makeMockRes();
    await handler(makeReq({
      method: body ? 'POST' : 'GET', url: '/api/chat-playbook-access' + query,
      headers: { origin, cookie: account ? 'jpw_at=' + account : '' }, body,
    }), res);
    assert.equal(res.getHeader('Cache-Control'), 'no-store');
    return { status: res.statusCode, data: res.json() };
  }

  const grant = { action: 'grant', userId: ids.tester };
  assert.equal((await call()).status, 401);
  assert.equal((await call('tester')).status, 403);
  assert.equal((await call('tester', { query: '?view=accounts' })).status, 403);
  assert.equal((await call('other', { body: grant })).status, 403);
  assert.equal((await call('admin', { body: grant, origin: 'https://untrusted.example' })).status, 403);
  assert.equal(grants.size, 0);
  assert.deepEqual((await call('admin')).data, { allowed: true, canManage: true, name: 'admin' });
  assert.equal((await call('admin', { body: { ...grant, userId: ids.admin } })).status, 404);
  assert.equal((await call('admin', { body: grant })).data.granted, true);
  assert.equal((await call('admin', { body: grant })).data.granted, true);
  assert.deepEqual([...grants.values()], [{ user_id: ids.tester, granted_by: ids.admin }]);
  assert.deepEqual((await call('tester')).data, { allowed: true, canManage: false, name: 'tester' });
  assert.equal((await call('other', { query: '?userId=' + ids.tester })).status, 403);
  assert.equal((await call('tester', { query: '?view=accounts' })).status, 403);
  const found = await call('admin', { query: '?view=accounts&email=tester%40example.test' });
  assert.deepEqual(found.data.accounts, [{ id: ids.tester, name: 'tester', email: 'tester@example.test', active: true, granted: true }]);
  profiles.find(row => row.id === ids.tester).status = 'suspended';
  assert.equal((await call('tester')).status, 401);
  assert.equal((await call('admin', { body: grant })).status, 404);
  profiles.find(row => row.id === ids.tester).status = 'active';
  assert.equal((await call('admin', { body: { ...grant, action: 'revoke' } })).data.granted, false);
  assert.equal((await call('tester')).status, 403);
  databaseFails = true;
  assert.equal((await call('tester')).status, 503);
});

test('Supabase header helper respects opaque sb_ keys and Same-Origin / cookie rules', async () => {
  const mod = await import('../api/_supabase.mjs');

  const secretHeaders = mod.buildSupabaseHeaders('sb_secret_abc');
  assert.equal(secretHeaders.apikey, 'sb_secret_abc');
  assert.equal(secretHeaders.Authorization, undefined, 'Must not send Authorization Bearer sb_secret');

  const pubUserHeaders = mod.buildSupabaseHeaders('sb_publishable_abc', { bearerJwt: 'user.jwt.token' });
  assert.equal(pubUserHeaders.apikey, 'sb_publishable_abc');
  assert.equal(pubUserHeaders.Authorization, 'Bearer user.jwt.token');

  const legacyHeaders = mod.buildSupabaseHeaders('eyJhbGciOiJIUzI1NiJ9.legacy');
  assert.equal(legacyHeaders.Authorization, 'Bearer eyJhbGciOiJIUzI1NiJ9.legacy');

  assert.equal(mod.checkSameOrigin(makeReq({ headers: { origin: 'https://jp-workspace.vercel.app', host: 'jp-workspace.vercel.app' } })), true);
  assert.equal(mod.checkSameOrigin(makeReq({ headers: { origin: 'https://evil.example', host: 'jp-workspace.vercel.app' } })), false);

  const res = makeMockRes();
  mod.setSessionCookies(makeReq(), res, { accessToken: 'at-123', refreshToken: 'rt-456', expiresIn: 3600 }, BASE_ENV);
  const cookies = res.getHeader('set-cookie');
  assert.equal(cookies.length, 2);
  assert.match(cookies[0], /^jpw_at=at-123;.*HttpOnly; SameSite=Lax;.*Secure/);
  assert.match(cookies[1], /^jpw_rt=rt-456;.*HttpOnly; SameSite=Lax;.*Secure/);
  assert.equal(/Max-Age=/i.test(cookies[0]), false, 'Access cookie must be session-only (no Max-Age) so browser close logs out');
  assert.equal(/Max-Age=/i.test(cookies[1]), false, 'Refresh cookie must be session-only (no Max-Age) so browser close logs out');
});

test('GET /api/auth checks configuration, admin bootstrap availability, active session, and suspended revocation', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');

  // 1. Unconfigured returns configured: false safely
  const unconfRes = makeMockRes();
  await createAuthHandler({ env: {} })(makeReq(), unconfRes);
  assert.equal(unconfRes.statusCode, 200);
  assert.deepEqual(unconfRes.json(), {
    configured: false,
    authenticated: false,
    needsAdminBootstrap: false,
    user: null,
    reason: 'unconfigured',
  });

  // 2. Unauthenticated with 0 admins returns needsAdminBootstrap: true
  const resNoAdmin = makeMockRes();
  const hNoAdmin = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      assert.match(String(url), /\/rest\/v1\/profiles\?role=eq\.admin/);
      return makeResponse(200, []);
    },
  });
  await hNoAdmin(makeReq(), resNoAdmin);
  assert.equal(resNoAdmin.statusCode, 200);
  assert.equal(resNoAdmin.json().authenticated, false);
  assert.equal(resNoAdmin.json().needsAdminBootstrap, true);

  // 3. Suspended user session clears cookies and returns authenticated: false
  const resSuspended = makeMockRes();
  const hSuspended = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const u = String(url);
      if (u.endsWith('/auth/v1/user')) return makeResponse(200, { id: '11111111-1111-1111-1111-111111111111' });
      if (u.includes('/rest/v1/profiles?id=eq.')) {
        return makeResponse(200, [{
          id: '11111111-1111-1111-1111-111111111111',
          email: 'agent@test.com',
          display_name: 'Agent Suspended',
          role: 'agent',
          status: 'suspended',
        }]);
      }
      if (u.includes('role=eq.admin')) return makeResponse(200, [{ id: 'admin-id' }]);
      return makeResponse(404, {});
    },
  });
  await hSuspended(makeReq({ headers: { cookie: 'jpw_at=valid-token' } }), resSuspended);
  assert.equal(resSuspended.json().authenticated, false);
  assert.equal(resSuspended.json().reason, 'suspended');
  assert.ok(Array.isArray(resSuspended.getHeader('set-cookie')));
});

test('POST /api/auth register enforces invite codes, rolls back failed user creation, supports instant sign-in, and guards single admin bootstrap', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');

  // 1. Rejects missing invite code when admin already exists
  const resMissing = makeMockRes();
  await createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      if (String(url).includes('role=eq.admin')) return makeResponse(200, [{ id: 'admin-1' }]);
      return makeResponse(200, []);
    },
  })(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'register', displayName: 'Alex Morgan', email: 'alex@example.com', password: 'password123', inviteCode: '' },
  }), resMissing);
  assert.equal(resMissing.statusCode, 400);
  assert.match(resMissing.json().error, /invitation code is required/i);

  // 2. Rejects invalid or already-used invite code
  const resBadInvite = makeMockRes();
  await createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init) => {
      const u = String(url);
      if (u.includes('role=eq.admin')) return makeResponse(200, [{ id: 'admin-1' }]);
      if (u.includes('/rest/v1/profiles?email=eq.')) return makeResponse(200, []);
      if (u.includes('/rest/v1/invite_codes?code=eq.') && init.method === 'PATCH') return makeResponse(200, []);
      return makeResponse(404, {});
    },
  })(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'register', displayName: 'Alex Morgan', email: 'alex@example.com', password: 'password123', inviteCode: 'JPW-BAD0-CODE-9999' },
  }), resBadInvite);
  assert.equal(resBadInvite.statusCode, 400);
  assert.match(resBadInvite.json().error, /invalid, expired, or already used/i);

  // 3. Rolls back claimed invite code when auth/v1/admin/users fails
  const rollbackCalls = [];
  const resRollback = makeMockRes();
  await createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init) => {
      const u = String(url);
      if (u.includes('role=eq.admin')) return makeResponse(200, [{ id: 'admin-1' }]);
      if (u.includes('/rest/v1/profiles?email=eq.')) return makeResponse(200, []);
      if (u.includes('/rest/v1/invite_codes?code=eq.') && init.method === 'PATCH') {
        return makeResponse(200, [{ id: 77, code: 'JPW-GOOD-CODE-2345', status: 'used' }]);
      }
      if (u.endsWith('/auth/v1/admin/users') && init.method === 'POST') {
        return makeResponse(422, { msg: 'User already registered' });
      }
      if (u.includes('/rest/v1/invite_codes?id=eq.77') && init.method === 'PATCH') {
        rollbackCalls.push(JSON.parse(init.body));
        return makeResponse(200, [{ id: 77, status: 'active' }]);
      }
      return makeResponse(404, {});
    },
  })(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'register', displayName: 'Alex Morgan', email: 'alex@example.com', password: 'password123', inviteCode: 'jpw-good-code-2345' },
  }), resRollback);
  assert.equal(resRollback.statusCode, 409);
  assert.equal(rollbackCalls.length, 1);
  assert.equal(rollbackCalls[0].status, 'active');

  // 4. Successful invite redemption creates agent profile and signs in immediately with HttpOnly cookies
  let createdAppMeta = null;
  let createdProfileBody = null;
  const resAgent = makeMockRes();
  await createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init) => {
      const u = String(url);
      if (u.includes('role=eq.admin')) return makeResponse(200, [{ id: 'admin-1' }]);
      if (u.includes('/rest/v1/profiles?email=eq.')) return makeResponse(200, []);
      if (u.includes('/rest/v1/invite_codes?code=eq.') && init.method === 'PATCH') {
        return makeResponse(200, [{ id: 88, code: 'JPW-TEAM-ABCD-2345', status: 'used' }]);
      }
      if (u.endsWith('/auth/v1/admin/users') && init.method === 'POST') {
        const parsed = JSON.parse(init.body);
        createdAppMeta = parsed.app_metadata;
        return makeResponse(200, { id: '22222222-2222-2222-2222-222222222222', email: parsed.email });
      }
      if (u.endsWith('/rest/v1/profiles') && init.method === 'POST') {
        createdProfileBody = JSON.parse(init.body);
        return makeResponse(201, [{
          ...createdProfileBody,
          created_at: '2026-11-22T18:00:00.000Z',
        }]);
      }
      if (u.includes('/rest/v1/invite_codes?id=eq.88') && init.method === 'PATCH') {
        return makeResponse(200, [{ id: 88 }]);
      }
      if (u.includes('/auth/v1/token?grant_type=password')) {
        return makeResponse(200, { access_token: 'agent-at', refresh_token: 'agent-rt', expires_in: 3600 });
      }
      return makeResponse(404, {});
    },
  })(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'register', displayName: 'Jordan Reyes', email: 'jordan@example.com', password: 'password123', inviteCode: 'JPW-TEAM-ABCD-2345' },
  }), resAgent);
  assert.equal(resAgent.statusCode, 201);
  assert.equal(resAgent.json().authenticated, true);
  assert.equal(resAgent.json().user.role, 'agent');
  assert.equal(createdAppMeta.role, 'agent');
  assert.equal(createdProfileBody.invite_code_id, 88);
  assert.ok(resAgent.getHeader('set-cookie').some(c => c.startsWith('jpw_at=agent-at')));

  // 5. Bootstrap admin succeeds ONLY when 0 admins exist & email matches BOOTSTRAP_ADMIN_EMAIL
  const resAdmin = makeMockRes();
  await createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init) => {
      const u = String(url);
      if (u.includes('role=eq.admin')) return makeResponse(200, []);
      if (u.includes('/rest/v1/profiles?email=eq.')) return makeResponse(200, []);
      if (u.endsWith('/auth/v1/admin/users')) return makeResponse(200, { id: 'admin-uuid', email: 'admin@jpworkspace.test' });
      if (u.endsWith('/rest/v1/profiles') && init.method === 'POST') {
        const p = JSON.parse(init.body);
        assert.equal(p.role, 'admin');
        return makeResponse(201, [p]);
      }
      if (u.includes('/auth/v1/token?grant_type=password')) {
        return makeResponse(200, { access_token: 'admin-at', refresh_token: 'admin-rt', expires_in: 3600 });
      }
      return makeResponse(404, {});
    },
  })(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'register', displayName: 'John Paul', email: 'admin@jpworkspace.test', password: 'supersecurepassword', inviteCode: '' },
  }), resAdmin);
  assert.equal(resAdmin.statusCode, 201);
  assert.equal(resAdmin.json().bootstrappedAdmin, true);
  assert.equal(resAdmin.json().user.role, 'admin');
});

test('POST /api/auth track-event enforces auth and validates payload cleanly', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');

  const resUnauth = makeMockRes();
  await createAuthHandler({ env: BASE_ENV, fetchImpl: async () => makeResponse(401, {}) })(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'track-event', eventType: 'tool_use', desk: 'chat', toolKey: 'pay-off' },
  }), resUnauth);
  assert.equal(resUnauth.statusCode, 401);

  let insertedEvent = null;
  const resValid = makeMockRes();
  await createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init) => {
      const u = String(url);
      if (u.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent-1' });
      if (u.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{ id: 'agent-1', email: 'a@b.com', display_name: 'Agent A', role: 'agent', status: 'active' }]);
      }
      if (u.endsWith('/rest/v1/tool_usage_events') && init.method === 'POST') {
        insertedEvent = JSON.parse(init.body);
        return makeResponse(201, null);
      }
      return makeResponse(404, {});
    },
  })(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid' },
    body: { action: 'track-event', eventType: 'note_use', desk: 'phone', toolKey: 'epic-notes', noteId: 'note-pay-in-full', eventId: 'evt_12345678' },
  }), resValid);
  assert.equal(resValid.statusCode, 200);
  assert.equal(insertedEvent.user_id, 'agent-1');
  assert.equal(insertedEvent.note_id, 'note-pay-in-full');
});

test('GET and POST /api/admin enforce admin role, aggregate analytics, generate/revoke invites, and suspend users', async () => {
  const { createAdminHandler, generateInviteCode, buildAdminDashboardPayload } = await import('../api/admin.mjs');

  // Unambiguous invite format check
  const sampleCode = generateInviteCode();
  assert.match(sampleCode, /^JPW-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);

  // 1. Agent role rejected with 403
  const resForbidden = makeMockRes();
  await createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const u = String(url);
      if (u.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent-1' });
      if (u.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{ id: 'agent-1', email: 'agent@test.com', display_name: 'Agent', role: 'agent', status: 'active' }]);
      }
      return makeResponse(404, {});
    },
  })(makeReq({ headers: { cookie: 'jpw_at=valid' } }), resForbidden);
  assert.equal(resForbidden.statusCode, 403);

  // 2. Pure aggregator ranking & expiry calculation
  const now = new Date('2026-11-22T18:00:00.000Z');
  const dashboard = buildAdminDashboardPayload({
    now,
    profiles: [
      { id: 'admin-1', email: 'jp@test.com', display_name: 'John Paul', role: 'admin', status: 'active', created_at: '2026-11-01T00:00:00Z' },
      { id: 'agent-1', email: 'a@test.com', display_name: 'Agent One', role: 'agent', status: 'active', invite_code_id: 10, created_at: '2026-11-10T00:00:00Z' },
    ],
    invites: [
      { id: 10, code: 'JPW-USED-1111-2222', label: 'Batch 1', status: 'used', used_by_email: 'a@test.com', created_at: '2026-11-09T00:00:00Z' },
      { id: 11, code: 'JPW-EXPD-3333-4444', label: 'Old', status: 'active', expires_at: '2026-11-20T00:00:00Z', created_at: '2026-11-08T00:00:00Z' },
      { id: 12, code: 'JPW-LIVE-5555-6666', label: 'New', status: 'active', expires_at: '2026-11-28T00:00:00Z', created_at: '2026-11-21T00:00:00Z' },
    ],
    events: [
      { id: 1, user_id: 'agent-1', event_type: 'tool_use', desk: 'chat', tool_key: 'pay-off', created_at: '2026-11-22T15:00:00Z' },
      { id: 2, user_id: 'admin-1', event_type: 'tool_use', desk: 'chat', tool_key: 'pay-off', created_at: '2026-11-22T16:00:00Z' },
      { id: 3, user_id: 'agent-1', event_type: 'note_use', desk: 'phone', tool_key: 'epic-notes', note_id: 'note-pay-in-full', created_at: '2026-11-22T17:00:00Z' },
    ],
  });
  assert.equal(dashboard.summary.totalUsers, 2);
  assert.equal(dashboard.summary.activeInvites, 1);
  assert.equal(dashboard.summary.expiredInvites, 1);
  assert.equal(dashboard.summary.topToolKey, 'pay-off');
  assert.equal(dashboard.summary.topToolCount, 2);
  assert.equal(dashboard.analytics.topNotes[0].noteId, 'note-pay-in-full');
  assert.equal(dashboard.analytics.dailyTrend.length, 14);

  // 3. Create invite + ban protection on admin user
  const resCreate = makeMockRes();
  const hAdmin = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init) => {
      const u = String(url);
      if (u.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'admin-1' });
      if (u.includes('/rest/v1/profiles?id=eq.admin-1')) {
        return makeResponse(200, [{ id: 'admin-1', email: 'jp@test.com', display_name: 'John Paul', role: 'admin', status: 'active' }]);
      }
      if (u.endsWith('/rest/v1/invite_codes') && init.method === 'POST') {
        const b = JSON.parse(init.body);
        return makeResponse(201, [{ id: 99, ...b, created_at: '2026-11-22T18:00:00Z' }]);
      }
      if (u.includes('/rest/v1/profiles?id=eq.22222222-2222-2222-2222-222222222222') && init.method === 'GET') {
        return makeResponse(200, [{ id: '22222222-2222-2222-2222-222222222222', email: 'jp@test.com', display_name: 'John Paul', role: 'admin', status: 'active' }]);
      }
      return makeResponse(404, {});
    },
  });

  await hAdmin(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid' },
    body: { action: 'create-invite', label: 'New Agent', expiresInDays: 7 },
  }), resCreate);
  assert.equal(resCreate.statusCode, 201);
  assert.match(resCreate.json().invite.code, /^JPW-/);

  const resBanAdmin = makeMockRes();
  await hAdmin(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid' },
    body: { action: 'update-user-status', userId: '22222222-2222-2222-2222-222222222222', status: 'suspended' },
  }), resBanAdmin);
  assert.equal(resBanAdmin.statusCode, 400);
  assert.match(resBanAdmin.json().error, /administrator/i);
});

test('Frontend route guard keeps Overview/Bank Lookup/Directory public, gates Chat/Phone Desk to Login, prefills ?invite=, and unlocks Admin view for admin only', async () => {
  const authJs = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

  const els = {};
  const listeners = {};
  const makeEl = id => {
    const classes = new Set();
    const attrs = {};
    return {
      id,
      value: '',
      hidden: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      title: '',
      type: 'text',
      dataset: {},
      style: {},
      children: [],
      options: [],
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => (force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(type, fn) { (listeners[id] ||= {})[type] = fn; },
      querySelectorAll: () => [],
      querySelector: () => null,
      appendChild() {},
      replaceChildren() {},
      scrollTo() {},
      focus() {},
      add(o) { this.options.push(o); },
    };
  };

  const trackedIds = [
    'homeview', 'aboutview', 'bankview', 'view-bank-directory', 'authview', 'adminview',
    'auth-checking-shell', 'auth-split-shell', 'workspace-statusbar',
    'notesview', 'faqview', 'formatview', 'payoffview', 'brandsview', 'payrollview',
    'worksheetview', 'usage-panel', 'subnav-phone', 'subnav-chat', 'chat-session-bar',
    'desk-home-btn', 'desk-phone-btn', 'desk-chat-btn', 'desk-bank-btn', 'desk-bank-dir-btn',
    'desk-about-btn', 'desk-admin-btn', 'desk-mode-label', 'status-current-desk', 'status-current-tool',
    'tab-phone-notes', 'tab-phone-faqs', 'tab-phone-brands', 'tab-phone-payroll', 'tab-phone-worksheet',
    'tab-chat-formatter', 'tab-chat-payoff', 'cmd-item-admin', 'topbar-login-btn', 'topbar-account-wrap',
    'topbar-account-admin-btn', 'topbar-avatar', 'topbar-account-name', 'topbar-role-tag',
    'account-popover-name', 'account-popover-email', 'account-popover-role', 'auth-bootstrap-note',
    'auth-access-badge', 'auth-redirect-notice', 'auth-alert', 'auth-tab-login', 'auth-tab-register',
    'auth-login-form', 'auth-register-form', 'auth-reg-invite', 'admin-kpi-users-val', 'admin-kpi-users-sub',
    'admin-kpi-invites-val', 'admin-kpi-invites-sub', 'admin-kpi-events-val', 'admin-kpi-events-sub',
    'admin-kpi-top-tool-val', 'admin-kpi-top-tool-sub', 'admin-tab-invites-count', 'admin-tab-users-count',
    'admin-last-updated', 'admin-tools-chart', 'admin-notes-chart', 'admin-daily-chart',
    'admin-desk-breakdown', 'admin-recent-events', 'admin-invites-tbody', 'admin-users-tbody',
  ];
  trackedIds.forEach(id => { els[id] = makeEl(id); });

  const localStored = {};
  const sessionStored = {};
  const location = { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '#pay-off' };
  const context = {
    console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
    navigator: {},
    Option: function Option(text = '', value = text) { return { text, value }; },
    localStorage: { getItem: k => localStored[k] ?? null, setItem: (k, v) => { localStored[k] = String(v); }, removeItem: k => { delete localStored[k]; } },
    sessionStorage: { getItem: k => sessionStored[k] ?? null, setItem: (k, v) => { sessionStored[k] = String(v); }, removeItem: k => { delete sessionStored[k]; } },
    location,
    history: { replaceState() {}, pushState(_s, _t, h) { location.hash = h; } },
    window: { addEventListener() {}, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) },
    document: {
      documentElement: makeEl('html'),
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      querySelector: () => null,
      createElement: () => makeEl('dyn'),
      addEventListener() {},
      visibilityState: 'visible',
    },
    fetch: async url => {
      if (String(url).includes('/api/auth')) {
        return makeResponse(200, { configured: true, authenticated: false, needsAdminBootstrap: false, user: null });
      }
      return makeResponse(200, {});
    },
    setInterval: () => 0,
    clearInterval() {},
    setTimeout: () => 0,
    clearTimeout() {},
    module: { exports: {} },
  };
  context.window.location = location;
  context.globalThis = context;
  vm.createContext(context);

  preloadSharedModules(context);
  vm.runInContext(authJs, context);
  vm.runInContext(appJs, context);

  // Allow initial async initSession microtask to settle
  await new Promise(resolve => setImmediate(resolve));

  // Signed-out user attempting #pay-off gets gated to #authview & saved as pendingRoute
  assert.equal(els.authview.hidden, false);
  assert.equal(els['workspace-statusbar'].hidden, true);
  assert.equal(els.payoffview.hidden, true);
  assert.equal(els['desk-chat-btn'].dataset.locked, 'true');
  assert.equal(els['desk-phone-btn'].dataset.locked, 'true');
  assert.equal(els['desk-admin-btn'].hidden, true);
  assert.equal(context.JPAuth.getState().pendingRoute.section, 'payoff');

  // Public sections open cleanly even when signed out
  els['desk-bank-btn'].onclick();
  assert.equal(els.bankview.hidden, false);
  assert.equal(els.authview.hidden, true);
  assert.equal(els['workspace-statusbar'].hidden, false);
  els['desk-home-btn'].onclick();
  assert.equal(els.homeview.hidden, false);

  // Invite link #login?invite=JPW-TEAM-9999-2345 switches to Register tab & prefills code
  location.hash = '#login?invite=JPW-TEAM-9999-2345';
  context.restoreRoute();
  assert.equal(els.authview.hidden, false);
  assert.equal(els['auth-register-form'].hidden, false);
  assert.equal(els['auth-reg-invite'].value, 'JPW-TEAM-9999-2345');
  assert.equal(els['workspace-statusbar'].hidden, true);

  // Signed-in Agent unlocks desks, cannot access #admin
  context.JPAuth.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: 'agent-1', displayName: 'Alex Morgan', email: 'alex@example.com', role: 'agent', status: 'active' },
  });
  assert.equal(els['desk-chat-btn'].dataset.locked, 'false');
  assert.equal(els['desk-admin-btn'].hidden, true);
  assert.equal(els['cmd-item-admin'].hidden, true);

  els['desk-phone-btn'].onclick();
  assert.equal(els.notesview.hidden, false);

  context.JPWorkspaceRouter.routeTo('chat', 'admin', true);
  assert.equal(els.adminview.hidden, true, 'Agent must not open Admin Control Center');
  assert.equal(els.homeview.hidden, false);

  // Signed-in Admin unlocks Admin Control Center & renders note title resolution + analytics
  context.JPAuth.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: 'admin-1', displayName: 'John Paul', email: 'jp@example.com', role: 'admin', status: 'active' },
  });
  assert.equal(els['desk-admin-btn'].hidden, false);
  assert.equal(els['cmd-item-admin'].hidden, false);

  context.JPWorkspaceRouter.routeTo('chat', 'admin', true);
  assert.equal(els.adminview.hidden, false);

  context.JPAuth.renderAdminDashboard({
    summary: { activeUsers: 2, totalUsers: 2, suspendedUsers: 0, activeInvites: 1, usedInvites: 1, revokedInvites: 0, totalToolUses30d: 14, totalNoteUses30d: 5, topToolKey: 'pay-off', topToolCount: 8, topToolSharePct: 57.1 },
    invites: [{ id: 1, code: 'JPW-LIVE-1111-2222', label: 'Queue Onboarding', status: 'active', effectiveStatus: 'active', createdAt: '2026-11-22T12:00:00Z' }],
    users: [{ id: 'admin-1', displayName: 'John Paul', email: 'jp@example.com', role: 'admin', status: 'active', events30d: 14, lastActiveAt: '2026-11-22T12:00:00Z' }],
    analytics: {
      tools: [{ toolKey: 'pay-off', desk: 'chat', count: 8, uniqueUsers: 2, sharePct: 57.1 }],
      topNotes: [{ noteId: 'note-pay-in-full', count: 5, uniqueUsers: 1 }],
      deskBreakdown: { chat: 9, phone: 5, bank: 0, overview: 0 },
      dailyTrend: [{ date: '2026-11-22', count: 14 }],
      recentEvents: [{ id: 1, displayName: 'John Paul', desk: 'phone', toolKey: 'epic-notes', noteId: 'note-pay-in-full', eventType: 'note_use', createdAt: '2026-11-22T12:00:00Z' }],
    },
    generatedAt: '2026-11-22T12:00:00Z',
  });
  assert.equal(els['admin-kpi-users-val'].textContent, '2');
  assert.match(els['admin-tools-chart'].innerHTML, /Pay Off Script &amp; Notation/);
  assert.match(els['admin-notes-chart'].innerHTML, /PAY IN FULL/);
  assert.match(els['admin-invites-tbody'].innerHTML, /JPW-LIVE-1111-2222/);
  assert.match(els['admin-users-tbody'].innerHTML, /Protected/);
});

test('Refresh hydration suppresses logged-out flash via auth-hint and #auth-checking-shell until GET /api/auth resolves', async () => {
  const authJs = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  const appJs = fs.readFileSync(path.resolve(__dirname, '../app.js'), 'utf8');

  function makeHarness({ serverAuthResponse, withHint = true }) {
    const els = {};
    const makeEl = id => {
      const classes = new Set();
      const attrs = {};
      return {
        id, value: '', hidden: false, disabled: false, textContent: '', innerHTML: '',
        title: '', type: 'text', dataset: {}, style: {}, children: [], options: [],
        classList: {
          add: (...cs) => cs.forEach(c => classes.add(c)),
          remove: (...cs) => cs.forEach(c => classes.delete(c)),
          contains: c => classes.has(c),
          toggle: (c, force) => (force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false),
        },
        setAttribute(k, v) { attrs[k] = String(v); },
        getAttribute(k) { return attrs[k]; },
        addEventListener() {}, querySelectorAll: () => [], querySelector: () => null,
        appendChild() {}, replaceChildren() {}, scrollTo() {}, focus() {},
        add(o) { this.options.push(o); },
      };
    };

    const ids = [
      'homeview', 'aboutview', 'bankview', 'view-bank-directory', 'authview', 'adminview',
      'auth-checking-shell', 'auth-split-shell', 'notesview', 'faqview', 'formatview', 'payoffview',
      'brandsview', 'payrollview', 'worksheetview', 'usage-panel', 'subnav-phone', 'subnav-chat',
      'chat-session-bar', 'desk-home-btn', 'desk-phone-btn', 'desk-chat-btn', 'desk-bank-btn',
      'desk-bank-dir-btn', 'desk-about-btn', 'desk-admin-btn', 'desk-mode-label',
      'status-current-desk', 'status-current-tool', 'cmd-item-admin', 'topbar-login-btn',
      'topbar-account-wrap', 'topbar-account-admin-btn', 'topbar-avatar', 'topbar-account-name',
      'topbar-role-tag', 'account-popover-name', 'account-popover-email', 'account-popover-role',
      'auth-bootstrap-note', 'auth-access-badge', 'auth-redirect-notice', 'auth-alert',
      'auth-tab-login', 'auth-tab-register', 'auth-login-form', 'auth-register-form',
      'auth-reg-invite',
    ];
    ids.forEach(id => { els[id] = makeEl(id); });
    els['topbar-login-btn'].hidden = true;

    const localStored = {};
    if (withHint) {
      localStored['jp-workspace.auth-hint.v1'] = JSON.stringify({
        displayName: 'John Paul Lacaron',
        email: 'johnpaulwalkerlacaron@gmail.com',
        role: 'admin',
        ts: Date.now(),
      });
    }
    const sessionStored = {};
    let resolveAuthFetch;
    const authFetchPromise = new Promise(r => { resolveAuthFetch = r; });

    const location = { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '#admin' };
    const context = {
      console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
      navigator: {},
      Option: function Option(text = '', value = text) { return { text, value }; },
      localStorage: { getItem: k => localStored[k] ?? null, setItem: (k, v) => { localStored[k] = String(v); }, removeItem: k => { delete localStored[k]; } },
      sessionStorage: { getItem: k => sessionStored[k] ?? null, setItem: (k, v) => { sessionStored[k] = String(v); }, removeItem: k => { delete sessionStored[k]; } },
      location,
      history: { replaceState() {}, pushState(_s, _t, h) { location.hash = h; } },
      window: { addEventListener() {}, scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) },
      document: {
        documentElement: makeEl('html'),
        getElementById: id => els[id] || null,
        querySelectorAll: () => [],
        querySelector: () => null,
        createElement: () => makeEl('dyn'),
        addEventListener() {},
        visibilityState: 'visible',
      },
      fetch: async url => {
        if (String(url).includes('/api/auth')) {
          return authFetchPromise.then(() => makeResponse(200, serverAuthResponse));
        }
        return makeResponse(200, {});
      },
      setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
      module: { exports: {} },
    };
    context.window.location = location;
    context.globalThis = context;
    vm.createContext(context);
    preloadSharedModules(context);
    vm.runInContext(authJs, context);
    vm.runInContext(appJs, context);

    return { els, localStored, context, resolveAuthFetch };
  }

  // Case A: Saved admin hint + valid server session -> never flashes Sign In UI
  const valid = makeHarness({
    withHint: true,
    serverAuthResponse: {
      configured: true,
      authenticated: true,
      needsAdminBootstrap: false,
      user: { id: 'admin-1', displayName: 'John Paul Lacaron', email: 'johnpaulwalkerlacaron@gmail.com', role: 'admin', status: 'active' },
    },
  });
  assert.equal(valid.els['auth-checking-shell'].hidden, false, 'Spinner shell holds view before session fetch resolves');
  assert.equal(valid.els['auth-split-shell'].hidden, true, 'Sign In split shell must stay hidden during session restore');
  assert.equal(valid.els['topbar-login-btn'].hidden, true, 'Sign In topbar button must stay hidden for hinted session');
  assert.equal(valid.els['topbar-account-wrap'].hidden, false, 'Account pill renders optimistically');
  assert.equal(valid.els['desk-admin-btn'].hidden, false, 'Admin button renders optimistically from hint');
  assert.equal(valid.els['desk-chat-btn'].dataset.locked, 'false', 'Chat Desk stays visually unlocked during restore');
  assert.match(valid.els['status-current-tool'].textContent, /Restoring session/);

  valid.resolveAuthFetch();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(valid.els.adminview.hidden, false, 'Admin view opens once session resolves');
  assert.equal(valid.els.authview.hidden, true);
  assert.equal(valid.els['auth-checking-shell'].hidden, true);
  assert.equal(valid.els['topbar-login-btn'].hidden, true);

  // Case B: Stale hint + unauthenticated server response -> clears hint and reveals Sign In UI cleanly
  const stale = makeHarness({
    withHint: true,
    serverAuthResponse: { configured: true, authenticated: false, needsAdminBootstrap: false, user: null },
  });
  assert.equal(stale.els['auth-checking-shell'].hidden, false);
  assert.equal(stale.els['auth-split-shell'].hidden, true);

  stale.resolveAuthFetch();
  await new Promise(resolve => setImmediate(resolve));
  await new Promise(resolve => setImmediate(resolve));

  assert.equal(stale.localStored['jp-workspace.auth-hint.v1'], undefined, 'Stale auth hint must be removed');
  assert.equal(stale.els['auth-checking-shell'].hidden, true);
  assert.equal(stale.els['auth-split-shell'].hidden, false, 'Login form reveals when server rejects stale session');
  assert.equal(stale.els['topbar-login-btn'].hidden, false);
  assert.equal(stale.els['topbar-account-wrap'].hidden, true);
  assert.equal(stale.els['desk-admin-btn'].hidden, true);
  assert.equal(stale.els['desk-chat-btn'].dataset.locked, 'true');
});

test('Auth, Admin, API, and migration files contain zero em-dash characters', () => {
  const files = [
    'auth-admin.js',
    'auth-admin.css',
    'api/_supabase.mjs',
    'api/auth.mjs',
    'api/admin.mjs',
    'api/updates.mjs',
    'api/ai-assist.mjs',
    'api/routing-lookup.mjs',
    'supabase/migrations/20261122000001_auth_invites_admin_analytics.sql',
    'supabase/migrations/20261122000002_profile_avatars.sql',
    'supabase/migrations/20261122000003_site_updates.sql',
    'test/auth-admin.test.cjs',
  ];
  const emDashPattern = new RegExp(['\\u2014', '&' + 'mdash;', '&#' + '8212;', '&#x' + '2014;'].join('|'), 'i');
  for (const relPath of files) {
    const content = fs.readFileSync(path.resolve(__dirname, '..', relPath), 'utf8');
    assert.equal(emDashPattern.test(content), false, `${relPath} must not contain em-dash characters`);
  }
});

test('15 curated editorial PNG avatars exist at 192x192 and match frontend catalog', async () => {
  const repoRoot = path.resolve(__dirname, '..');
  const authMod = require('../auth-admin.js');
  const supaMod = await import('../api/_supabase.mjs');

  assert.equal(Array.isArray(authMod.AVATAR_CATALOG), true);
  assert.equal(authMod.AVATAR_CATALOG.length, 15);
  assert.equal(supaMod.ALLOWED_AVATAR_KEYS.size, 15);

  for (const item of authMod.AVATAR_CATALOG) {
    assert.equal(supaMod.ALLOWED_AVATAR_KEYS.has(item.key), true, `Missing ${item.key} in server allowlist`);
    const filePath = path.join(repoRoot, item.src);
    assert.equal(fs.existsSync(filePath), true, `Missing PNG asset ${item.src}`);
    const buf = fs.readFileSync(filePath);
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `${item.src} must be valid PNG`);
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    assert.equal(width, 192, `${item.src} width should be 192px`);
    assert.equal(height, 192, `${item.src} height should be 192px`);
  }
});

test('POST /api/auth update-profile validates, persists, and resets avatarKey', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  const patchPayloads = [];

  const handler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-42', email: 'agent@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-42') && (!init.method || init.method === 'GET')) {
        return makeResponse(200, [{
          id: 'agent-42',
          email: 'agent@example.com',
          display_name: 'Riley Agent',
          role: 'agent',
          status: 'active',
          avatar_key: 'fox',
          created_at: '2026-11-20T00:00:00.000Z',
        }]);
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-42') && init.method === 'PATCH') {
        const body = JSON.parse(init.body);
        patchPayloads.push(body);
        return makeResponse(200, [{
          id: 'agent-42',
          email: 'agent@example.com',
          display_name: body.display_name || 'Riley Agent',
          role: 'agent',
          status: 'active',
          avatar_key: Object.hasOwn(body, 'avatar_key') ? body.avatar_key : 'fox',
          created_at: '2026-11-20T00:00:00.000Z',
        }]);
      }
      return makeResponse(404, {});
    },
  });

  // Unauthenticated -> 401
  const unauthRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'update-profile', avatarKey: 'owl' },
  }), unauthRes);
  assert.equal(unauthRes.statusCode, 401);

  // Invalid avatarKey -> 400
  const invalidRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { action: 'update-profile', avatarKey: 'dragon' },
  }), invalidRes);
  assert.equal(invalidRes.statusCode, 400);

  // Empty update payload -> 400
  const emptyRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { action: 'update-profile' },
  }), emptyRes);
  assert.equal(emptyRes.statusCode, 400);

  // Valid avatarKey -> 200
  const okRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { action: 'update-profile', avatarKey: 'Astronaut' },
  }), okRes);
  assert.equal(okRes.statusCode, 200);
  const okBody = okRes.json();
  assert.equal(okBody.ok, true);
  assert.equal(okBody.user.avatarKey, 'astronaut');
  assert.equal(patchPayloads[0].avatar_key, 'astronaut');

  // Reset to initials -> 200 avatarKey: null
  const resetRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { action: 'update-profile', avatarKey: null },
  }), resetRes);
  assert.equal(resetRes.statusCode, 200);
  assert.equal(resetRes.json().user.avatarKey, null);
  assert.equal(patchPayloads[1].avatar_key, null);
});

test('Admin activity reads past 5,000 rows and groups offset timestamps into UTC days', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');
  const now = new Date();
  const utcDay = daysAgo => new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - daysAgo))
    .toISOString().slice(0, 10);
  const newestDay = utcDay(1);
  const boundaryDay = utcDay(12);
  const rows = Array.from({ length: 5300 }, (_, i) => ({
    id: 5303 - i, event_type: 'tool_use', desk: 'chat', tool_key: 'pay-off',
    created_at: `${newestDay}T04:00:00.123456+00:00`,
  }));
  rows.push(
    { id: 3, created_at: `${boundaryDay}T23:30:00-05:00`, event_type: 'note_use', desk: 'phone', tool_key: 'epic-notes', note_id: 'note-pay-in-full' },
    { id: 2, created_at: `${boundaryDay}T21:00:00+00:00`, event_type: 'desk_visit', desk: 'phone', tool_key: 'epic-notes' },
    { id: 1, created_at: `${utcDay(20)}T01:00:00+00:00`, event_type: 'tool_use', desk: 'bank', tool_key: 'bank-lookup' },
  );
  let pages = 0;
  let failSecondPage = false;
  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async rawUrl => {
      const { pathname, searchParams: params } = new URL(rawUrl);
      if (pathname.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'admin-1' });
      if (pathname.endsWith('/profiles')) {
        return makeResponse(200, [{ id: 'admin-1', role: 'admin', status: 'active' }]);
      }
      if (!pathname.endsWith('/tool_usage_events')) return makeResponse(200, []);
      pages += 1;
      const cursor = params.get('or');
      if (cursor && failSecondPage) return makeResponse(503, {});
      assert.equal(params.get('order'), 'created_at.desc,id.desc');
      assert.match(params.getAll('created_at')[0], /^gte\./);
      assert.match(params.getAll('created_at')[1], /^lte\./);
      const lastId = cursor ? Number(cursor.match(/id\.lt\.(\d+)\)\)$/)[1]) : Infinity;
      if (cursor) assert.ok(cursor.includes(rows.find(row => row.id === lastId).created_at));
      const page = rows.filter(row => row.id < lastId).slice(0, Math.min(400, Number(params.get('limit'))));
      const response = makeResponse(200, page);
      response.headers.set('content-range', page.length ? `0-${page.length - 1}/*` : '*/*');
      return response;
    },
  });
  const req = makeReq({ headers: { cookie: 'jpw_at=valid-admin' } });
  const res = makeMockRes();
  await handler(req, res);
  assert.equal(res.statusCode, 200);
  assert.ok(pages > 13);
  const { analytics, summary } = res.json();
  assert.equal(analytics.dailyTrend.length, 14);
  assert.equal(analytics.dailyTrend.find(day => day.date === newestDay).count, 5300);
  assert.equal(analytics.dailyTrend.find(day => day.date === boundaryDay).count, 0);
  assert.equal(analytics.dailyTrend.find(day => day.date === utcDay(11)).count, 1);
  assert.equal(analytics.dailyTrend.reduce((total, day) => total + day.count, 0), 5301);
  assert.deepEqual(analytics.deskBreakdown, { chat: 5300, phone: 1, bank: 1, overview: 0 });
  assert.equal(summary.totalToolUses30d, 5302);
  assert.equal(analytics.topNotes[0].count, 1);
  assert.equal(analytics.recentEvents.length, 20);
  assert.equal(analytics.recentEvents[0].id, 5303);
  failSecondPage = true;
  const failed = makeMockRes();
  await handler(req, failed);
  assert.equal(failed.statusCode, 503);
  assert.equal(failed.json().analytics, undefined);
});

test('GET /api/admin includes avatarKey in users list and recentEvents', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');
  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'admin-1', email: 'admin@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.admin-1')) {
        return makeResponse(200, [{
          id: 'admin-1',
          email: 'admin@example.com',
          display_name: 'JP Admin',
          role: 'admin',
          status: 'active',
          avatar_key: 'compass',
        }]);
      }
      if (target.includes('/rest/v1/profiles?select=')) {
        return makeResponse(200, [
          {
            id: 'admin-1',
            email: 'admin@example.com',
            display_name: 'JP Admin',
            role: 'admin',
            status: 'active',
            avatar_key: 'compass',
            created_at: '2026-11-20T00:00:00.000Z',
          },
          {
            id: 'agent-1',
            email: 'agent@example.com',
            display_name: 'Riley Agent',
            role: 'agent',
            status: 'active',
            avatar_key: 'cat',
            created_at: '2026-11-21T00:00:00.000Z',
          },
        ]);
      }
      if (target.includes('/rest/v1/invite_codes')) return makeResponse(200, []);
      if (target.includes('/rest/v1/tool_usage_events')) {
        return makeResponse(200, [{
          id: 1,
          user_id: 'agent-1',
          event_type: 'tool_use',
          desk: 'chat',
          tool_key: 'pay-off',
          note_id: null,
          created_at: new Date(Date.now() - 1000).toISOString(),
        }]);
      }
      return makeResponse(404, {});
    },
  });

  const res = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    headers: { cookie: 'jpw_at=valid-admin' },
  }), res);
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.users.find(u => u.id === 'admin-1').avatarKey, 'compass');
  assert.equal(body.users.find(u => u.id === 'agent-1').avatarKey, 'cat');
  assert.equal(body.analytics.recentEvents[0].avatarKey, 'cat');
});

test('Client avatar hint restore, picker save, and reset to initials update DOM and storage', async () => {
  const repoRoot = path.resolve(__dirname, '..');
  const authJs = fs.readFileSync(path.join(repoRoot, 'auth-admin.js'), 'utf8');

  const els = {};
  const makeEl = id => {
    const classes = new Set();
    const attrs = {};
    return {
      id,
      value: '',
      hidden: id === 'avatar-picker-modal' || id === 'topbar-account-popover',
      disabled: false,
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => (force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener() {},
      querySelectorAll: () => [],
      querySelector: () => null,
      focus() {},
      contains: () => false,
    };
  };

  [
    'topbar-login-btn', 'topbar-account-wrap', 'topbar-account-btn', 'topbar-account-popover',
    'topbar-account-admin-btn', 'topbar-avatar', 'account-popover-avatar', 'topbar-account-name',
    'topbar-role-tag', 'account-popover-name', 'account-popover-email', 'account-popover-role',
    'desk-admin-btn', 'cmd-item-admin', 'auth-checking-shell', 'auth-split-shell',
    'avatar-picker-modal', 'avatar-modal-preview', 'avatar-picker-grid', 'avatar-picker-alert',
    'avatar-reset-initials-btn', 'avatar-modal-save',
  ].forEach(id => { els[id] = makeEl(id); });

  const localStored = {
    'jp-workspace.auth-hint.v1': JSON.stringify({
      displayName: 'Riley Agent',
      email: 'riley@example.com',
      role: 'agent',
      avatarKey: 'coffee',
      ts: Date.now(),
    }),
  };

  let lastUpdatePayload = null;
  const context = {
    console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
    navigator: {},
    localStorage: {
      getItem: k => localStored[k] ?? null,
      setItem: (k, v) => { localStored[k] = String(v); },
      removeItem: k => { delete localStored[k]; },
    },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '' },
    document: {
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      addEventListener() {},
    },
    fetch: async (_url, init = {}) => {
      const parsed = JSON.parse(init.body || '{}');
      lastUpdatePayload = parsed;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ok: true,
          user: {
            id: 'agent-1',
            displayName: 'Riley Agent',
            email: 'riley@example.com',
            role: 'agent',
            status: 'active',
            avatarKey: parsed.avatarKey,
          },
        }),
      };
    },
    setTimeout: () => 0,
    clearTimeout() {},
    module: { exports: {} },
  };
  context.globalThis = context;
  vm.createContext(context);
  preloadSharedModules(context);
  vm.runInContext(authJs, context);

  // Optimistic hint paint displays saved coffee avatar immediately
  assert.equal(els['topbar-avatar'].classList.contains('has-avatar-img'), true);
  assert.match(els['topbar-avatar'].innerHTML, /assets\/avatars\/coffee\.png/);
  assert.match(els['account-popover-avatar'].innerHTML, /assets\/avatars\/coffee\.png/);

  // Simulate authenticated session and open modal -> save robot
  context.JPAuth.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: 'agent-1', displayName: 'Riley Agent', email: 'riley@example.com', role: 'agent', status: 'active', avatarKey: 'coffee' },
  });

  context.JPAuth.openAvatarPickerModal();
  assert.equal(els['avatar-picker-modal'].hidden, false);
  assert.match(els['avatar-picker-grid'].innerHTML, /data-avatar-key="robot"/);

  context.JPAuth.getState().stagedAvatarKey = 'robot';
  const savedUser = await context.JPAuth.saveAvatarSelection();
  assert.equal(lastUpdatePayload.action, 'update-profile');
  assert.equal(lastUpdatePayload.avatarKey, 'robot');
  assert.equal(savedUser.avatarKey, 'robot');
  assert.equal(els['avatar-picker-modal'].hidden, true);
  assert.match(els['topbar-avatar'].innerHTML, /assets\/avatars\/robot\.png/);
  assert.equal(JSON.parse(localStored['jp-workspace.auth-hint.v1']).avatarKey, 'robot');

  // Reset back to initials
  context.JPAuth.openAvatarPickerModal();
  context.JPAuth.getState().stagedAvatarKey = null;
  await context.JPAuth.saveAvatarSelection();
  assert.equal(els['topbar-avatar'].classList.contains('has-avatar-img'), false);
  assert.equal(els['topbar-avatar'].textContent, 'RA');
  assert.equal(JSON.parse(localStored['jp-workspace.auth-hint.v1']).avatarKey, null);
});

test('GET /api/updates requires signed-in session and returns pinned-first updates with author info', async () => {
  const { createUpdatesHandler } = await import('../api/updates.mjs');

  const handler = createUpdatesHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-1', email: 'agent@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{
          id: 'agent-1',
          email: 'agent@example.com',
          display_name: 'Riley Agent',
          role: 'agent',
          status: 'active',
          avatar_key: 'fox',
        }]);
      }
      if (target.includes('/rest/v1/site_updates')) {
        return makeResponse(200, [
          {
            id: 1,
            title: 'Older Regular Release',
            summary: 'Introduced sidebar navigation layout across workspace pages.',
            category: 'feature',
            version_tag: 'v2.2',
            is_pinned: false,
            published_by: 'admin-1',
            created_at: '2026-11-21T10:00:00.000Z',
          },
          {
            id: 2,
            title: 'Typeable Date Inputs Across All Notations',
            summary: 'Type dates directly without waiting for a forced calendar popup.',
            category: 'improvement',
            version_tag: 'v2.3',
            is_pinned: true,
            published_by: 'admin-1',
            created_at: '2026-11-20T10:00:00.000Z',
          },
        ]);
      }
      if (target.includes('/rest/v1/profiles?select=id,display_name,avatar_key')) {
        return makeResponse(200, [
          { id: 'admin-1', display_name: 'John Paul', avatar_key: 'compass' },
        ]);
      }
      return makeResponse(404, {});
    },
  });

  // Method check -> 405
  const postRes = makeMockRes();
  await handler(makeReq({ method: 'POST' }), postRes);
  assert.equal(postRes.statusCode, 405);

  // Anonymous -> 401
  const anonRes = makeMockRes();
  await handler(makeReq({ method: 'GET' }), anonRes);
  assert.equal(anonRes.statusCode, 401);

  // Signed-in agent -> 200 with pinned entry first and resolved author avatar
  const okRes = makeMockRes();
  await handler(makeReq({ method: 'GET', headers: { cookie: 'jpw_at=valid-token' } }), okRes);
  assert.equal(okRes.statusCode, 200);
  const body = okRes.json();
  assert.equal(body.updates.length, 2);
  assert.equal(body.updates[0].id, 2);
  assert.equal(body.updates[0].isPinned, true);
  assert.equal(body.updates[0].authorName, 'John Paul');
  assert.equal(body.updates[0].authorAvatarKey, 'compass');
  assert.equal(body.updates[1].id, 1);
});

test('GET and POST /api/admin manage site_updates creation, listing, and deletion', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');
  let deletedIdSeen = null;

  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'admin-1', email: 'admin@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.admin-1')) {
        return makeResponse(200, [{
          id: 'admin-1',
          email: 'admin@example.com',
          display_name: 'JP Admin',
          role: 'admin',
          status: 'active',
          avatar_key: 'robot',
        }]);
      }
      if (target.includes('/rest/v1/profiles?select=')) {
        return makeResponse(200, [{
          id: 'admin-1',
          email: 'admin@example.com',
          display_name: 'JP Admin',
          role: 'admin',
          status: 'active',
          avatar_key: 'robot',
          created_at: '2026-11-20T00:00:00.000Z',
        }]);
      }
      if (target.includes('/rest/v1/invite_codes')) return makeResponse(200, []);
      if (target.includes('/rest/v1/tool_usage_events')) return makeResponse(200, []);
      if (target.includes('/rest/v1/site_updates') && (!init.method || init.method === 'GET')) {
        return makeResponse(200, [{
          id: 9,
          title: 'Typeable Dates Release',
          summary: 'All static and template date fields are now typeable directly.',
          category: 'improvement',
          version_tag: 'v2.3',
          is_pinned: true,
          published_by: 'admin-1',
          created_at: '2026-11-22T00:00:00.000Z',
        }]);
      }
      if (target.endsWith('/rest/v1/site_updates') && init.method === 'POST') {
        const body = JSON.parse(init.body);
        return makeResponse(201, [{
          id: 10,
          ...body,
          created_at: '2026-11-22T12:00:00.000Z',
        }]);
      }
      if (target.includes('/rest/v1/site_updates?id=eq.') && init.method === 'DELETE') {
        deletedIdSeen = Number(target.split('id=eq.')[1]);
        return makeResponse(204, null);
      }
      return makeResponse(404, {});
    },
  });

  // GET /api/admin includes updates and summary.totalUpdates
  const getRes = makeMockRes();
  await handler(makeReq({ method: 'GET', headers: { cookie: 'jpw_at=valid-admin' } }), getRes);
  assert.equal(getRes.statusCode, 200);
  const getBody = getRes.json();
  assert.equal(getBody.summary.totalUpdates, 1);
  assert.equal(getBody.updates[0].title, 'Typeable Dates Release');
  assert.equal(getBody.updates[0].authorAvatarKey, 'robot');

  // Invalid create-update -> 400
  const badRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'create-update', title: 'Hi', summary: 'Short', category: 'feature' },
  }), badRes);
  assert.equal(badRes.statusCode, 400);

  // Valid create-update -> 201
  const createRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: {
      action: 'create-update',
      title: 'Sidebar & Updates Hub',
      summary: 'Navigation now sits in a collapsible left rail with an updates log.',
      category: 'feature',
      versionTag: 'v2.3',
      isPinned: true,
    },
  }), createRes);
  assert.equal(createRes.statusCode, 201);
  assert.equal(createRes.json().update.id, 10);
  assert.equal(createRes.json().update.isPinned, true);
  assert.equal(createRes.json().update.authorName, 'JP Admin');

  // Delete update -> 200
  const delRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'delete-update', updateId: 10 },
  }), delRes);
  assert.equal(delRes.statusCode, 200);
  assert.equal(deletedIdSeen, 10);
});

test('Updates tab stays hidden while signed out and loads feed + clears unread dot when signed in', async () => {
  const vm = require('node:vm');
  const repoRoot = path.resolve(__dirname, '..');
  const authJs = fs.readFileSync(path.join(repoRoot, 'auth-admin.js'), 'utf8');

  const els = {};
  const makeEl = id => {
    const classes = new Set();
    const attrs = {};
    return {
      id, value: '', hidden: false, disabled: false, textContent: '', innerHTML: '', dataset: {}, style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener() {},
      querySelectorAll: () => [],
      querySelector: () => null,
      focus() {},
      contains: () => false,
    };
  };

  [
    'sidebar-account-group', 'desk-updates-btn', 'desk-updates-dot', 'cmd-item-updates',
    'updates-open-admin-btn', 'updates-feed-list', 'desk-admin-btn', 'cmd-item-admin',
    'topbar-login-btn', 'topbar-account-wrap', 'topbar-account-admin-btn',
  ].forEach(id => { els[id] = makeEl(id); });

  const localStored = {};
  const context = {
    console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
    navigator: {},
    localStorage: {
      getItem: k => localStored[k] ?? null,
      setItem: (k, v) => { localStored[k] = String(v); },
      removeItem: k => { delete localStored[k]; },
    },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '' },
    document: { getElementById: id => els[id] || null, querySelectorAll: () => [], addEventListener() {} },
    fetch: async url => ({
      ok: true,
      status: 200,
      json: async () => (String(url).includes('/api/updates') ? {
        updates: [{
          id: 5,
          title: 'Typeable Dates Everywhere',
          summary: 'Direct keyboard entry enabled across all notation and template dates.',
          category: 'improvement',
          versionTag: 'v2.3',
          isPinned: true,
          authorName: 'JP Admin',
          authorAvatarKey: 'fox',
          createdAt: '2026-11-22T10:00:00.000Z',
        }],
      } : {}),
    }),
    setTimeout: () => 0, clearTimeout() {}, module: { exports: {} },
  };
  context.globalThis = context;
  vm.createContext(context);
  preloadSharedModules(context);
  vm.runInContext(authJs, context);

  // Anonymous: Updates route is blocked and sidebar links stay hidden
  assert.equal(context.JPAuth.isPrivateSection('updates'), true);
  assert.equal(context.JPAuth.canAccessSection('updates'), false);
  assert.equal(els['sidebar-account-group'].hidden, true);
  assert.equal(els['desk-updates-btn'].hidden, true);
  assert.equal(els['cmd-item-updates'].hidden, true);

  // Signed in as agent: Updates nav shows, loads feed with unread dot, markUpdatesSeen clears dot
  context.JPAuth.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: 'agent-1', displayName: 'Riley Agent', email: 'riley@example.com', role: 'agent', status: 'active' },
  });
  assert.equal(context.JPAuth.canAccessSection('updates'), true);
  assert.equal(els['sidebar-account-group'].hidden, false);
  assert.equal(els['desk-updates-btn'].hidden, false);
  assert.equal(els['cmd-item-updates'].hidden, false);
  assert.equal(els['updates-open-admin-btn'].hidden, true);

  await context.JPAuth.loadUpdates();
  assert.equal(els['desk-updates-dot'].hidden, false);
  assert.equal(els['desk-updates-dot'].textContent, '1', 'Unread updates badge must display the numeric count of unread updates');
  assert.match(els['updates-feed-list'].innerHTML, /Typeable Dates Everywhere/);
  assert.match(els['updates-feed-list'].innerHTML, /assets\/avatars\/fox\.png/);

  context.JPAuth.markUpdatesSeen();
  assert.equal(els['desk-updates-dot'].hidden, true);
  assert.equal(els['desk-updates-dot'].textContent, '');
  assert.equal(localStored['jp-workspace.updates-seen.v1'], '5');
});

test('Overview hides on login, Desk Chooser routes Chat/Phone, Phone Desk spotlight tour highlights 5 tools & persists Never Show Again, and browser close logs user out', async () => {
  const repoRoot = path.resolve(__dirname, '..');
  const authJs = fs.readFileSync(path.join(repoRoot, 'auth-admin.js'), 'utf8');

  const els = {};
  const makeEl = id => {
    const classes = new Set();
    const attrs = {};
    return {
      id,
      value: '',
      checked: false,
      hidden: false,
      disabled: false,
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener() {},
      querySelectorAll: () => [],
      querySelector: () => null,
      scrollIntoView() {},
      focus() {},
      contains: () => false,
    };
  };

  [
    'desk-home-btn', 'cmd-item-home', 'desk-phone-btn', 'desk-chat-btn',
    'sidebar-account-group', 'desk-updates-btn', 'desk-updates-dot', 'cmd-item-updates',
    'desk-admin-btn', 'cmd-item-admin', 'topbar-login-btn', 'topbar-account-wrap',
    'desk-chooser-modal', 'desk-choice-chat-btn', 'desk-choice-phone-btn',
    'phone-tour-overlay', 'phone-tour-card', 'phone-tour-step-badge', 'phone-tour-target-tag',
    'phone-tour-title', 'phone-tour-desc', 'phone-tour-dots', 'phone-tour-never-again',
    'phone-tour-prev-btn', 'phone-tour-next-btn', 'phone-tour-dismiss-forever-btn',
    'subnav-phone', 'subnav-container', 'notes-command-top-row', 'notes-browse-hero',
    'notes-paste-epicloan', 'sidebar-collapse-btn', 'customize-toggle', 'topbar-account-btn', 'workspace-sidebar', 'notesview',
  ].forEach(id => { els[id] = makeEl(id); });
  els['desk-chooser-modal'].hidden = true;
  els['phone-tour-overlay'].hidden = true;

  const localStored = {};
  const sessionStored = {};
  const routedCalls = [];
  let currentSection = 'home';
  let currentDesk = 'chat';
  const fetchCalls = [];

  const createHarnessContext = () => {
    const ctx = {
      console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
      navigator: {},
      localStorage: {
        getItem: k => localStored[k] ?? null,
        setItem: (k, v) => { localStored[k] = String(v); },
        removeItem: k => { delete localStored[k]; },
      },
      sessionStorage: {
        getItem: k => sessionStored[k] ?? null,
        setItem: (k, v) => { sessionStored[k] = String(v); },
        removeItem: k => { delete sessionStored[k]; },
      },
      location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '' },
      document: { getElementById: id => els[id] || null, querySelectorAll: () => [], addEventListener() {} },
      JPWorkspaceRouter: {
        getCurrentSection: () => currentSection,
        getCurrentDesk: () => currentDesk,
        routeTo: (desk, section) => {
          currentDesk = desk;
          currentSection = section;
          routedCalls.push({ desk, section });
          ctx.JPAuth?.onViewShown?.(section);
        },
      },
      fetch: async (url, init = {}) => {
        fetchCalls.push({ url: String(url), method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null });
        return {
          ok: true,
          status: 200,
          json: async () => ({ configured: true, authenticated: false, user: null, updates: [] }),
        };
      },
      setTimeout: () => 0, clearTimeout() {}, module: { exports: {} },
    };
    ctx.globalThis = ctx;
    vm.createContext(ctx);
    preloadSharedModules(ctx);
    vm.runInContext(authJs, ctx);
    return ctx;
  };

  const ctx = createHarnessContext();

  // 1. Logged out: Overview is visible
  assert.equal(els['desk-home-btn'].hidden, false);
  assert.equal(els['cmd-item-home'].hidden, false);

  // 2. Log in user: Overview disappears immediately
  const activeUser = { id: 'agent-77', displayName: 'Jordan Reyes', email: 'jordan@example.com', role: 'agent', status: 'active' };
  ctx.JPAuth.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: activeUser,
  });
  ctx.JPAuth.saveAuthHint(activeUser);
  assert.equal(els['desk-home-btn'].hidden, true, 'Overview button in sidebar must hide when user is logged in');
  assert.equal(els['cmd-item-home'].hidden, true, 'Overview item in Command Palette must hide when user is logged in');

  // 3. Post-login Desk Chooser opens and allows choosing Chat Desk or Phone Desk
  ctx.JPAuth.openDeskChooserModal();
  assert.equal(els['desk-chooser-modal'].hidden, false);

  ctx.JPAuth.chooseDesk('chat');
  assert.equal(els['desk-chooser-modal'].hidden, true);
  assert.equal(currentDesk, 'chat');
  assert.equal(currentSection, 'payoff');
  assert.equal(els['phone-tour-overlay'].hidden, true);

  // 4. Choosing Phone Desk routes to Phone Desk notes and auto-launches the 8-step Guided Spotlight Tutorial
  ctx.JPAuth.openDeskChooserModal();
  ctx.JPAuth.chooseDesk('phone');
  assert.equal(els['desk-chooser-modal'].hidden, true);
  assert.equal(currentDesk, 'phone');
  assert.equal(currentSection, 'notes');
  assert.equal(els['phone-tour-overlay'].hidden, false);
  assert.equal(els['phone-tour-step-badge'].textContent, 'Step 1 of 7');
  assert.equal(els['subnav-phone'].classList.contains('is-tour-highlighted'), true);

  // Step through all 7 tools and verify highlighter moves cleanly
  ctx.JPAuth.nextPhoneTourStep();
  assert.equal(els['phone-tour-step-badge'].textContent, 'Step 2 of 7');
  assert.equal(els['subnav-phone'].classList.contains('is-tour-highlighted'), false);
  assert.equal(els['notes-command-top-row'].classList.contains('is-tour-highlighted'), true);

  ctx.JPAuth.nextPhoneTourStep();
  assert.equal(els['phone-tour-step-badge'].textContent, 'Step 3 of 7');
  assert.equal(els['notes-browse-hero'].classList.contains('is-tour-highlighted'), true);

  ctx.JPAuth.nextPhoneTourStep();
  assert.equal(els['phone-tour-step-badge'].textContent, 'Step 4 of 7');
  assert.equal(els['sidebar-collapse-btn'].classList.contains('is-tour-highlighted'), true);

  ctx.JPAuth.nextPhoneTourStep();
  assert.equal(els['phone-tour-step-badge'].textContent, 'Step 5 of 7');
  assert.equal(els['customize-toggle'].classList.contains('is-tour-highlighted'), true);

  ctx.JPAuth.nextPhoneTourStep();
  assert.equal(els['phone-tour-step-badge'].textContent, 'Step 6 of 7');
  assert.equal(els['topbar-account-btn'].classList.contains('is-tour-highlighted'), true);

  ctx.JPAuth.nextPhoneTourStep();
  assert.equal(els['phone-tour-step-badge'].textContent, 'Step 7 of 7');
  assert.equal(els['desk-updates-btn'].classList.contains('is-tour-highlighted'), true);
  assert.equal(els['phone-tour-next-btn'].textContent, 'Finish Guide');

  // 5. Check "Never show this guide again" and finish tour -> persists dismissal for user
  els['phone-tour-never-again'].checked = true;
  ctx.JPAuth.nextPhoneTourStep();
  assert.equal(els['phone-tour-overlay'].hidden, true);
  assert.equal(els['desk-updates-btn'].classList.contains('is-tour-highlighted'), false);
  assert.equal(ctx.JPAuth.isPhoneTourDismissed(), true);
  assert.equal(ctx.JPAuth.startPhoneDeskTour({ force: false }), false, 'Dismissed tour must not auto-start');
  assert.equal(ctx.JPAuth.startPhoneDeskTour({ force: true }), true, 'Manual replay still works when forced');
  ctx.JPAuth.closePhoneDeskTour();

  // 6. Browser close simulation: sessionStorage is wiped while localStorage still has browserSessionBound hint
  assert.equal(sessionStored['jp-workspace.browser-session.v1'], 'active');
  assert.equal(Boolean(localStored['jp-workspace.auth-hint.v1']), true);
  delete sessionStored['jp-workspace.browser-session.v1'];
  delete sessionStored['jp-workspace.auth-hint.v1'];

  currentSection = 'notes';
  const reopenedCtx = createHarnessContext();
  assert.equal(reopenedCtx.JPAuth.getState().sessionHint, null, 'Closing browser must invalidate saved auth hint immediately');
  assert.equal(localStored['jp-workspace.auth-hint.v1'], undefined, 'Stale localStorage auth hint must be purged on browser reopen');

  await reopenedCtx.JPAuth.initSession();
  assert.equal(fetchCalls.some(c => c.url.includes('/api/auth') && c.method === 'POST' && c.body?.action === 'logout'), true, 'Browser reopen must call POST /api/auth logout to revoke any residual cookies');
  assert.equal(reopenedCtx.JPAuth.isAuthenticated(), false);
  assert.equal(els['desk-home-btn'].hidden, false, 'Overview reappears after automatic browser-close logout');
});

test('Presence name never leaks email: register nickname wins, synthetic email hidden, email-looking displayName masked', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  const usageMod = await import('../api/usage.mjs');
  const supa = await import('../api/_supabase.mjs');
  assert.equal(supa.getSafePublicName({ nickname: 'nick', displayName: 'a@b.com' }), 'nick');
  assert.equal(supa.getSafePublicName({ displayName: 'a@b.com' }), 'Workspace Agent');
  assert.equal(supa.getSafePublicName({ nickname: 'x@y.app', displayName: 'Real Name' }), 'Real Name');
  assert.equal(supa.getSafePublicName(null), 'Workspace Agent');

  const origFetch = globalThis.fetch;
  const saved = {};
  for (const k of ['UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_SECRET_KEY']) saved[k] = process.env[k];
  try {
    async function registerAndHeartbeat(body) {
      let profile = null;
      const metas = [];
      const sbFetch = async (url, init = {}) => {
        const u = String(url);
        const method = init.method || 'GET';
        if (u.includes('upstash.io')) {
          const cmd = JSON.parse(init.body);
          metas.push(cmd[16] ? JSON.parse(cmd[16]) : null);
          return makeResponse(200, { result: JSON.stringify({ configured: true, onlineNow: 1, onlineUsers: [], totalUses: 0, tools: {}, noteCounts: {}, windowSeconds: 90, updatedAt: Date.now() }) });
        }
        if (u.includes('role=eq.admin')) return makeResponse(200, [{ id: 'admin-1' }]);
        if (u.includes('/rest/v1/profiles?email=eq.')) return makeResponse(200, []);
        if (u.includes('workspace_prefs->>nickname=ilike')) return makeResponse(200, []);
        if (u.includes('/rest/v1/invite_codes?code=eq.') && method === 'PATCH') return makeResponse(200, [{ id: 5, status: 'used' }]);
        if (u.includes('/rest/v1/invite_codes?id=eq.')) return makeResponse(200, []);
        if (u.endsWith('/auth/v1/admin/users') && method === 'POST') return makeResponse(200, { id: '99999999-9999-4999-8999-999999999999' });
        if (u.endsWith('/rest/v1/profiles') && method === 'POST') {
          profile = { ...JSON.parse(init.body), avatar_key: null, created_at: new Date().toISOString() };
          return makeResponse(201, [profile]);
        }
        if (u.includes('/auth/v1/token?grant_type=password')) return makeResponse(200, { access_token: 'at-1', refresh_token: 'rt-1', expires_in: 3600 });
        if (u.includes('/rest/v1/profiles?id=eq.') && method === 'PATCH') {
          profile = { ...profile, ...JSON.parse(init.body) };
          return makeResponse(200, [profile]);
        }
        if (u.endsWith('/auth/v1/user')) return makeResponse(200, { id: '99999999-9999-4999-8999-999999999999' });
        if (u.includes('/rest/v1/profiles?id=eq.') && method === 'GET') return makeResponse(200, [profile]);
        return makeResponse(404, {});
      };
      const regRes = makeMockRes();
      await createAuthHandler({ env: BASE_ENV, fetchImpl: sbFetch })(makeReq({
        method: 'POST',
        headers: { origin: 'https://jp-workspace.vercel.app' },
        body: { action: 'register', password: 'password123', inviteCode: 'JPW-GOOD-CODE-2345', ...body },
      }), regRes);
      assert.equal(regRes.statusCode, 201, JSON.stringify(regRes.json()));
      globalThis.fetch = sbFetch;
      process.env.SUPABASE_URL = BASE_ENV.SUPABASE_URL;
      process.env.SUPABASE_PUBLISHABLE_KEY = BASE_ENV.SUPABASE_PUBLISHABLE_KEY;
      process.env.SUPABASE_SECRET_KEY = BASE_ENV.SUPABASE_SECRET_KEY;
      process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-upstash-token';
      const hbRes = makeMockRes();
      await usageMod.default(makeReq({
        method: 'POST',
        headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=at-1' },
        body: { action: 'heartbeat', clientId: 'cli_aaaaaaaaaaaaaaaaaaaa', tabId: 'tab_aaaaaaaa_1111_2222', tool: 'workspace', section: 'notes' },
      }), hbRes);
      assert.equal(hbRes.statusCode, 200);
      return { user: regRes.json().user, meta: metas.find(Boolean) };
    }

    const a = await registerAndHeartbeat({ displayName: 'Alex Morgan', nickname: 'AlexM', email: 'alex@example.com' });
    assert.equal(a.user.publicName, 'AlexM');
    assert.equal(a.user.nickname, 'AlexM');
    assert.equal(a.meta.name, 'AlexM');

    const b = await registerAndHeartbeat({ displayName: 'Brook Lane', nickname: 'BrookyB' });
    assert.match(b.user.email, /@users\.jpworkspace\.app$/);
    assert.equal(b.meta.name, 'BrookyB');
    assert.equal(b.meta.name.includes('@'), false);

    const c = await registerAndHeartbeat({ displayName: 'Casey Fox', email: 'casey@example.com' });
    assert.equal(c.meta.name, 'Casey Fox');

    const d = await registerAndHeartbeat({ displayName: 'dana@example.com', email: 'dana@example.com' });
    assert.equal(d.meta.name, 'Workspace Agent');

    const e = await registerAndHeartbeat({ displayName: 'erin@example.com', nickname: 'ErinE', email: 'erin@example.com' });
    assert.equal(e.user.displayName, 'ErinE');
    assert.equal(e.meta.name, 'ErinE');
  } finally {
    globalThis.fetch = origFetch;
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k]; else process.env[k] = v;
    }
  }
});

test('POST /api/usage accepts workspace heartbeats across all views and counts multiple logged-in users online', async () => {
  const usageMod = await import('../api/usage.mjs');
  const handler = usageMod.default;
  const origUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  const origFetch = globalThis.fetch;

  const liveSet = new Set();
  process.env.UPSTASH_REDIS_REST_URL = 'https://mock-redis.upstash.io';
  process.env.UPSTASH_REDIS_REST_TOKEN = 'mock-upstash-token';

  globalThis.fetch = async (_url, init = {}) => {
    const cmd = JSON.parse(init.body);
    assert.equal(cmd[0], 'EVAL');
    const action = cmd[10];
    const browser = cmd[11];
    const tab = cmd[12];
    const tool = cmd[13];
    const userMetaRaw = cmd[16];
    if (action === 'heartbeat') {
      for (const m of [...liveSet]) {
        if (m.startsWith(`${browser}|${tab}|`)) liveSet.delete(m);
      }
      liveSet.add(`${browser}|${tab}|${tool || 'workspace'}`);
    }
    const onlineUsersSet = new Set([...liveSet].map(m => m.split('|')[0]));
    const parsedMeta = userMetaRaw ? JSON.parse(userMetaRaw) : null;
    const onlineUsers = [...onlineUsersSet].map(id => ({
      clientId: id,
      name: id === browser && parsedMeta ? parsedMeta.name : 'Workspace User',
      role: id === browser && parsedMeta ? parsedMeta.role : 'agent',
      avatarKey: id === browser && parsedMeta ? parsedMeta.avatarKey : '',
      section: id === browser && parsedMeta ? parsedMeta.section : (tool || 'workspace'),
      tool: tool || 'workspace',
    }));
    return {
      ok: true,
      status: 200,
      json: async () => ({
        result: JSON.stringify({
          configured: true,
          onlineNow: onlineUsersSet.size,
          onlineUsers,
          totalUses: 15,
          tools: {
            'chat-formatter': { online: 0, uses: 3 },
            'pif-quote': { online: 0, uses: 4 },
            'pay-off': { online: 1, uses: 5 },
            'payroll-deposits': { online: 0, uses: 3 },
          },
          noteCounts: {},
          windowSeconds: 90,
          updatedAt: Date.now(),
        }),
      }),
    };
  };

  const origDeployId = process.env.VERCEL_DEPLOYMENT_ID;
  process.env.VERCEL_DEPLOYMENT_ID = 'dpl_test_v1';
  try {
    // User 1 on Phone Desk EPIC Notes (tool = 'workspace')
    const res1 = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app' },
      body: {
        action: 'heartbeat',
        clientId: 'usr_11111111_2222_3333_4444',
        tabId: 'tab_aaaaaaaa_1111_2222',
        tool: 'workspace',
        userName: 'Riley Agent',
        userRole: 'agent',
        userAvatar: 'fox',
        section: 'notes',
      },
    }), res1);
    assert.equal(res1.statusCode, 200);
    assert.equal(res1.json().onlineNow, 1);
    assert.equal(res1.json().onlineUsers[0].name, 'Riley Agent');
    assert.equal(res1.json().onlineUsers[0].avatarKey, 'fox');
    assert.equal(res1.json().onlineUsers[0].section, 'notes');
    assert.equal(res1.json().deployVersion, 'dpl_test_v1');

    // User 2 on Admin / Updates or Chat Desk (tool = 'pay-off')
    const res2 = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app' },
      body: {
        action: 'heartbeat',
        clientId: 'usr_55555555_6666_7777_8888',
        tabId: 'tab_bbbbbbbb_3333_4444',
        tool: 'pay-off',
      },
    }), res2);
    assert.equal(res2.statusCode, 200);
    assert.equal(res2.json().onlineNow, 2, 'Both logged-in users across different workspace sections must be counted online');
  } finally {
    globalThis.fetch = origFetch;
    if (origDeployId === undefined) delete process.env.VERCEL_DEPLOYMENT_ID;
    else process.env.VERCEL_DEPLOYMENT_ID = origDeployId;
    if (origUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
    else process.env.UPSTASH_REDIS_REST_URL = origUrl;
    if (origToken === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
    else process.env.UPSTASH_REDIS_REST_TOKEN = origToken;
  }
});

test('POST /api/auth save-workspace-prefs persists customNotes, customFolders, customPrefs, and pinnedNoteIds for signed-in users', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  let patchedPrefs = null;
  const handler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-99', email: 'agent99@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-99') && init.method === 'GET') {
        return makeResponse(200, [{
          id: 'agent-99',
          email: 'agent99@example.com',
          display_name: 'Agent 99',
          role: 'agent',
          status: 'active',
          avatar_key: 'fox',
          workspace_prefs: { pinnedNoteIds: ['note-pay-in-full'] },
        }]);
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-99') && init.method === 'PATCH') {
        const body = JSON.parse(init.body);
        patchedPrefs = body.workspace_prefs;
        return makeResponse(200, [{
          id: 'agent-99',
          email: 'agent99@example.com',
          display_name: 'Agent 99',
          role: 'agent',
          status: 'active',
          avatar_key: 'fox',
          workspace_prefs: patchedPrefs,
        }]);
      }
      return makeResponse(404, {});
    },
  });

  const res = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: {
      action: 'save-workspace-prefs',
      workspacePrefs: {
        customFolders: [{ id: 'f-1', name: 'Callbacks', parentId: null, expanded: true }],
        customNotes: [{ id: 'c-1', title: 'Quick Opener', category: 'Script', folderId: 'f-1', body: 'Hello!' }],
        customPrefs: { layout: 'split', cardStyle: 'accent-left', textSize: 'lg', sort: 'pinned' },
        pinnedNoteIds: ['note-pay-in-full', 'note-ghost-call'],
      },
    },
  }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.json().ok, true);
  assert.equal(patchedPrefs.customFolders[0].name, 'Callbacks');
  assert.equal(patchedPrefs.customNotes[0].title, 'Quick Opener');
  assert.equal(patchedPrefs.customPrefs.layout, 'split');
  assert.deepEqual(patchedPrefs.pinnedNoteIds, ['note-pay-in-full', 'note-ghost-call']);
});

test('Testimonial translation metadata distinguishes missing setup, missing provider, and retry cooldown', async () => {
  const { getTestimonialTranslation } = await import('../api/_testimonial-translations.mjs');
  const original = { feedback: 'A useful original review.' };
  const missing = getTestimonialTranslation(original, true);
  assert.equal(missing.feedbackVersion, null);
  assert.equal(missing.translationStatus, 'unavailable');
  assert.equal(missing.translationUnavailableReason, 'setup_required');
  assert.equal(missing.feedbackEnglish, null);
  const unconfigured = getTestimonialTranslation({ ...original, feedback_version: 1 }, false);
  assert.equal(unconfigured.translationUnavailableReason, 'provider_unconfigured');
  const retryAt = new Date(Date.now() + 300000).toISOString();
  const failed = getTestimonialTranslation({ ...original, feedback_version: 1, translation_failed: true, translation_retry_at: retryAt }, true);
  assert.equal(failed.translationStatus, 'failed');
  assert.equal(failed.translationRetryAt, retryAt);
  assert.equal(failed.translationUnavailableReason, null);
  const english = getTestimonialTranslation({ ...original, feedback_version: 1, translation_version: 1, source_language: 'en' }, false);
  assert.equal(english.translationStatus, 'ready');
  assert.equal(english.sourceLanguage, 'en');
  assert.equal(english.translationUnavailableReason, null);
});

test('Testimonial translation polling reports a missing migration without claiming reviews or calling AI', async () => {
  const { createTestimonialsHandler } = await import('../api/testimonials.mjs');
  const requests = [];
  const handler = createTestimonialsHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'fixture-key' },
    fetchImpl: async (url, init) => {
      requests.push({ url, method: init.method });
      const pathname = new URL(url).pathname;
      if (pathname.endsWith('/testimonials')) return makeResponse(200, [{ id: 1, feedback: '번역이 필요한 후기입니다.' }]);
      throw new Error('Missing setup must not claim work or call AI');
    },
  });
  const res = makeMockRes();
  await handler(makeReq({ url: '/api/testimonials?view=translations' }), res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().translations[0].translationUnavailableReason, 'setup_required');
  assert.equal(res.json().translations[0].translationStatus, 'unavailable');
  assert.equal(requests.length, 1);
});

test('Testimonial translations claim existing and new reviews once, preserve original feedback, and reject stale writes', async () => {
  const { createTestimonialsHandler } = await import('../api/testimonials.mjs');
  const korean = '이 도구 덕분에 일을 더 쉽게 할 수 있어요.';
  const english = 'This tool makes my work easier.';
  const rows = [
    { id: 1, user_id: 'legacy', feedback: korean, feedback_version: 1 },
    { id: 2, user_id: 'english', feedback: english, feedback_version: 1 },
    { id: 3, user_id: 'failed', feedback: '서비스를 이용하기 편합니다.', feedback_version: 1 },
  ];
  const requests = [];
  let providerAvailable = false;
  let releaseLegacy;
  let startedLegacy;
  const legacyStarted = new Promise(resolve => { startedLegacy = resolve; });
  const legacyGate = new Promise(resolve => { releaseLegacy = resolve; });
  const handler = createTestimonialsHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'fixture-key' },
    fetchImpl: async (url, init) => {
      const { pathname, searchParams: params } = new URL(url);
      const body = init.body ? JSON.parse(init.body) : null;
      if (pathname.endsWith('/chat/completions')) {
        const input = body.messages[1].content;
        requests.push(input);
        assert.doesNotMatch(JSON.stringify(body), /Agent Full Name|agent@example\.com|private@example\.com/);
        if (input === korean) {
          startedLegacy();
          await legacyGate;
        }
        if (input === rows[2].feedback && !providerAvailable) return makeResponse(503, {});
        return makeResponse(200, { choices: [{ message: { content: JSON.stringify({
          sourceLanguage: input === english ? 'en' : 'ko', english,
        }) } }] });
      }
      if (pathname.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent', email: 'agent@example.com' });
      if (pathname.endsWith('/profiles')) return makeResponse(200, [{
        id: 'agent', display_name: 'Agent Full Name', email: 'agent@example.com', role: 'agent', status: 'active',
      }]);
      if (pathname.endsWith('/claim_testimonial_translations')) {
        const candidates = rows.filter(row => (!body.review_id || body.review_id === row.id)
          && row.feedback_version !== row.translation_version
          && (!row.translation_retry_at || Date.parse(row.translation_retry_at) <= Date.now())).slice(0, 3);
        for (const row of candidates) {
          row.translation_claim = body.claim_token;
          row.translation_retry_at = new Date(Date.now() + 120000).toISOString();
        }
        return makeResponse(200, candidates);
      }
      if (pathname.endsWith('/testimonials')) {
        if (params.has('translation_claim')) {
          const row = rows.find(entry => params.get('id') === `eq.${entry.id}`
            && params.get('feedback_version') === `eq.${entry.feedback_version}`
            && params.get('translation_claim') === `eq.${entry.translation_claim}`);
          return makeResponse(200, row ? [Object.assign(row, body)] : []);
        }
        if (init.method === 'POST') {
          const row = { ...body, id: 4, feedback_version: 1 };
          rows.push(row);
          return makeResponse(201, [row]);
        }
        if (init.method === 'PATCH') {
          const row = rows.find(entry => params.get('user_id') === `eq.${entry.user_id}`);
          if (row.feedback !== body.feedback) {
            Object.assign(row, { feedback_version: row.feedback_version + 1, translation_version: null,
              translation_claim: null, translation_retry_at: null, translation_failed: false,
              feedback_en: null, source_language: null });
          }
          return makeResponse(200, [Object.assign(row, body)]);
        }
        return makeResponse(200, params.has('user_id') ? rows.filter(row => params.get('user_id') === `eq.${row.user_id}`) : rows);
      }
      return makeResponse(404, {});
    },
  });
  async function call(method = 'GET', url = '/', feedback) {
    const res = makeMockRes();
    await handler(makeReq({ method, url, ...(feedback ? {
      headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=test-session' },
      body: { feedback, rating: 5, bestFeature: 'Overall Workspace' },
    } : {}) }), res);
    assert.ok(res.statusCode < 300, res.bodyText);
    return res.json();
  }
  const initial = await call();
  assert.equal(initial.testimonials[0].translationStatus, 'pending');
  assert.equal(requests.length, 0);
  const worker = call('GET', '/api/testimonials?view=translations');
  await legacyStarted;
  const concurrent = await call('GET', '/api/testimonials?view=translations');
  assert.equal(concurrent.translations[0].translationStatus, 'pending');
  assert.equal(requests.filter(text => text === korean).length, 1);
  // Simulate a concurrent feedback edit while the old provider response is pending.
  Object.assign(rows[0], { feedback: korean + ' 감사합니다.', feedback_version: 2,
    translation_claim: null, translation_retry_at: null });
  releaseLegacy();
  await worker;
  const waiting = await call();
  assert.equal(waiting.testimonials[0].feedbackEnglish, null);
  assert.equal(waiting.testimonials[1].sourceLanguage, 'en');
  assert.equal(waiting.testimonials[1].feedbackEnglish, null);
  assert.equal(waiting.testimonials[2].translationStatus, 'failed');
  await call('GET', '/api/testimonials?view=translations');
  const prepared = await call();
  assert.equal(prepared.testimonials[0].feedbackEnglish, english);
  assert.equal(requests.filter(text => text === rows[2].feedback).length, 1);
  providerAvailable = true;
  rows[2].translation_retry_at = new Date(Date.now() - 1000).toISOString();
  assert.equal((await call()).testimonials[2].translationStatus, 'pending');
  const recovered = await call('GET', '/api/testimonials?view=translations');
  assert.equal(recovered.translations[2].feedbackEnglish, english);
  await call('GET', '/api/testimonials?view=translations');
  assert.equal(requests.filter(text => text === rows[2].feedback).length, 2);

  const original = korean + ' private@example.com';
  const created = await call('POST', '/', original);
  assert.equal(created.testimonial.feedback, original);
  assert.equal(created.testimonial.feedbackEnglish, english);
  assert.ok(requests.at(-1).includes('[EMAIL]'));
  const callsBeforeUnchangedEdit = requests.length;
  await call('PATCH', '/', original);
  assert.equal(requests.length, callsBeforeUnchangedEdit);
  const edited = await call('PATCH', '/', english);
  assert.equal(edited.testimonial.sourceLanguage, 'en');
  assert.equal(edited.testimonial.feedbackEnglish, null);
  assert.equal(edited.testimonial.feedback, english);
  const frontend = fs.readFileSync(path.join(__dirname, '..', 'auth-admin.js'), 'utf8');
  assert.match(frontend, /testimonial-feedback-input'\)\.value = mine\.feedback \|\| ''/);
});

test('GET and POST /api/testimonials return stats, enforce auth, and allow only one review per registered user', async () => {
  const { createTestimonialsHandler } = await import('../api/testimonials.mjs');
  const rows = [
    {
      id: 1,
      user_id: 'agent-1',
      rating: 5,
      best_feature: 'Phone Desk - EPIC Notes',
      feedback: 'EPIC Notes saves me so much time on every call.',
      created_at: '2026-11-23T12:00:00.000Z',
    },
  ];

  const handler = createTestimonialsHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        const auth = init.headers?.Authorization || init.headers?.authorization || '';
        if (auth.includes('valid-agent-2')) {
          return makeResponse(200, { id: 'agent-2', email: 'agent2@example.com' });
        }
        return makeResponse(401, { message: 'Unauthorized' });
      }
      if (target.includes('/rest/v1/profiles') && target.includes('id=eq.agent-2')) {
        return makeResponse(200, [{
          id: 'agent-2',
          email: 'agent2@example.com',
          display_name: 'Jordan Two',
          role: 'agent',
          status: 'active',
          avatar_key: 'owl',
        }]);
      }
      if (target.includes('/rest/v1/profiles?select=id,display_name,avatar_key')) {
        return makeResponse(200, [
          { id: 'agent-1', display_name: 'Riley Agent', avatar_key: 'cat' },
          { id: 'agent-2', display_name: 'Jordan Two', avatar_key: 'owl' },
        ]);
      }
      if (target.includes('/rest/v1/testimonials?user_id=eq.agent-2')) {
        return makeResponse(200, rows.filter(r => r.user_id === 'agent-2'));
      }
      if (target.includes('/rest/v1/testimonials?select=')) {
        return makeResponse(200, rows);
      }
      if (target.endsWith('/rest/v1/testimonials') && init.method === 'POST') {
        const body = JSON.parse(init.body);
        const created = { id: rows.length + 1, ...body, created_at: '2026-11-23T12:30:00.000Z' };
        rows.unshift(created);
        return makeResponse(201, [created]);
      }
      return makeResponse(404, {});
    },
  });

  // Public GET works even while signed out
  const getRes = makeMockRes();
  await handler(makeReq({ method: 'GET' }), getRes);
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.json().stats.total, 1);
  assert.equal(getRes.json().stats.averageRating, 5);
  assert.equal(getRes.json().stats.topFeature, 'Phone Desk - EPIC Notes');
  assert.equal(getRes.json().hasSubmitted, false);

  // Unauthenticated POST is rejected
  const unauthPost = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { rating: 5, bestFeature: 'Five9 Chat Formatter', feedback: 'Super clean formatter for chat logs!' },
  }), unauthPost);
  assert.equal(unauthPost.statusCode, 401);

  // Authenticated POST succeeds once
  const postRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent-2' },
    body: { rating: 4, bestFeature: 'Five9 Chat Formatter', feedback: 'Super clean formatter for chat logs!' },
  }), postRes);
  assert.equal(postRes.statusCode, 201);
  assert.equal(postRes.json().hasSubmitted, true);
  assert.equal(postRes.json().testimonial.authorName, 'Jordan Two');

  // Second POST from the same user is blocked (409)
  const dupRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent-2' },
    body: { rating: 5, bestFeature: 'Custom Scripts & Notes', feedback: 'Trying to submit a second time should fail.' },
  }), dupRes);
  assert.equal(dupRes.statusCode, 409);

  // Frontend exposes #testimonialsview and PUBLIC_SECTIONS includes testimonials
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="desk-testimonials-btn"/);
  assert.match(html, /id="testimonialsview"/);
  assert.match(html, /id="testimonial-star-picker"/);
  assert.match(html, /id="testimonial-feature-select"/);
  const authJs = fs.readFileSync(path.join(__dirname, '..', 'auth-admin.js'), 'utf8');
  assert.match(authJs, /PUBLIC_SECTIONS\s*=\s*new Set\([^)]*'testimonials'/);
});

test('FedACH importer parses fixed-width lines and /api/routing-lookup queries Supabase fedach_banks', async () => {
  const { parseFedAchLine, parseFedAchText, toFedAchCsv } = await import('../scripts/import-fedach.mjs');
  const { createRoutingLookupHandler, isValidAbaChecksum } = await import('../api/routing-lookup.mjs');

  assert.equal(isValidAbaChecksum('121000358'), true);
  assert.equal(isValidAbaChecksum('121000359'), false);

  const sampleLine =
    '121000358' + // 0..9 routing
    'O' +         // 9..10 office
    '121000374' + // 10..19 servicing FRB
    '0' +         // 19..20 record type
    '112326' +    // 20..26 change date
    '000000000' + // 26..35 new routing
    'BANK OF AMERICA, N.A.'.padEnd(36, ' ') + // 35..71 customer name
    'PO BOX 27025'.padEnd(36, ' ') +          // 71..107 address
    'RICHMOND'.padEnd(20, ' ') +              // 107..127 city
    'VA' +                                    // 127..129 state
    '23261' + '7025' +                        // 129..138 zip
    '8004321000' +                            // 138..148 phone
    '1' + '1';                                // 148..150 status/view

  const parsed = parseFedAchLine(sampleLine);
  assert.equal(parsed.routing_number, '121000358');
  assert.equal(parsed.customer_name, 'BANK OF AMERICA, N.A.');
  assert.equal(parsed.city, 'RICHMOND');
  assert.equal(parsed.state_code, 'VA');
  assert.equal(parsed.zip_code, '23261-7025');
  assert.equal(parsed.phone, '(800) 432-1000');

  const rows = parseFedAchText(sampleLine + '\n' + sampleLine);
  assert.equal(rows.length, 1);
  assert.match(toFedAchCsv(rows), /121000358,O,121000374/);

  const authedUserId = '77777777-7777-4777-8777-777777777777';
  const authHeaders = { cookie: 'jpw_at=valid-agent-token' };
  const handler = createRoutingLookupHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: authedUserId, email: 'agent@example.com' });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${authedUserId}`)) {
        return makeResponse(200, [{
          id: authedUserId, email: 'agent@example.com', display_name: 'Agent Bank', role: 'agent', status: 'active',
        }]);
      }
      if (target.includes('routing_number=eq.121000358')) {
        return makeResponse(200, [parsed]);
      }
      if (target.includes('routing_number=eq.021000021')) {
        return makeResponse(200, []);
      }
      if (target.includes('customer_name=ilike.')) {
        return makeResponse(200, [parsed]);
      }
      return makeResponse(404, {});
    },
  });

  // Unauthenticated lookup must be rejected (401)
  const unauthRes = makeMockRes();
  await handler(makeReq({ method: 'GET', url: '/api/routing-lookup?routing=121000358' }), unauthRes);
  assert.equal(unauthRes.statusCode, 401);

  const badRes = makeMockRes();
  await handler(makeReq({ method: 'GET', headers: authHeaders, url: '/api/routing-lookup?routing=121000359' }), badRes);
  assert.equal(badRes.statusCode, 400);

  const okRes = makeMockRes();
  await handler(makeReq({ method: 'GET', headers: authHeaders, url: '/api/routing-lookup?routing=121000358' }), okRes);
  assert.equal(okRes.statusCode, 200);
  assert.equal(okRes.json().found, true);
  assert.equal(okRes.json().bank.name, 'BANK OF AMERICA, N.A.');
  assert.equal(okRes.json().bank.phone, '(800) 432-1000');

  const missRes = makeMockRes();
  await handler(makeReq({ method: 'GET', headers: authHeaders, url: '/api/routing-lookup?routing=021000021' }), missRes);
  assert.equal(missRes.statusCode, 404);
  assert.equal(missRes.json().found, false);

  const searchRes = makeMockRes();
  await handler(makeReq({ method: 'GET', headers: authHeaders, url: '/api/routing-lookup?q=Bank' }), searchRes);
  assert.equal(searchRes.statusCode, 200);
  assert.equal(searchRes.json().results.length, 1);

  // Combo fallback: Supabase miss -> API Ninjas -> auto-cache to Supabase
  let ninjaCalls = 0;
  let cachedRow = null;
  const comboHandler = createRoutingLookupHandler({
    env: { ...BASE_ENV, API_NINJAS_KEY: 'ninja-secret-key' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: authedUserId, email: 'agent@example.com' });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${authedUserId}`)) {
        return makeResponse(200, [{
          id: authedUserId, email: 'agent@example.com', display_name: 'Agent Bank', role: 'agent', status: 'active',
        }]);
      }
      if (target.includes('routing_number=eq.121000358')) {
        return makeResponse(200, [parsed]);
      }
      if (target.includes('routing_number=eq.021000021')) {
        return makeResponse(200, cachedRow ? [cachedRow] : []);
      }
      if (target.startsWith('https://api.api-ninjas.com/v1/routingnumber')) {
        ninjaCalls++;
        assert.equal(init.headers['X-Api-Key'], 'ninja-secret-key');
        return makeResponse(200, [{
          routing_number: '021000021',
          bank_name: 'JPMORGAN CHASE BANK, NA',
          address: 'PO BOX 659754',
          city: 'SAN ANTONIO',
          state: 'TX',
          zip: '78265',
          phone: '(800) 935-9935',
        }]);
      }
      if (target.includes('/rest/v1/fedach_banks?on_conflict=routing_number') && init.method === 'POST') {
        cachedRow = JSON.parse(init.body);
        return makeResponse(201, []);
      }
      return makeResponse(404, {});
    },
  });

  // 1) Cache hit uses 0 API Ninjas calls
  const hitRes = makeMockRes();
  await comboHandler(makeReq({ method: 'GET', headers: authHeaders, url: '/api/routing-lookup?routing=121000358' }), hitRes);
  assert.equal(hitRes.statusCode, 200);
  assert.equal(hitRes.json().cached, true);
  assert.equal(ninjaCalls, 0);

  // 2) Cache miss calls API Ninjas once and auto-caches into fedach_banks
  const missToNinjaRes = makeMockRes();
  await comboHandler(makeReq({ method: 'GET', headers: authHeaders, url: '/api/routing-lookup?routing=021000021' }), missToNinjaRes);
  assert.equal(missToNinjaRes.statusCode, 200);
  assert.equal(missToNinjaRes.json().found, true);
  assert.equal(missToNinjaRes.json().cached, false);
  assert.equal(missToNinjaRes.json().bank.name, 'JPMORGAN CHASE BANK, NA');
  assert.equal(ninjaCalls, 1);
  assert.equal(cachedRow?.routing_number, '021000021');

  // 3) Second lookup for 021000021 hits Supabase cache -> still 1 API Ninjas call total
  const secondHitRes = makeMockRes();
  await comboHandler(makeReq({ method: 'GET', headers: authHeaders, url: '/api/routing-lookup?routing=021000021' }), secondHitRes);
  assert.equal(secondHitRes.statusCode, 200);
  assert.equal(secondHitRes.json().cached, true);
  assert.equal(ninjaCalls, 1);

  // Verify Brand Directory stays gated to PRIVATE_SECTIONS while Payroll Deposit Finder is unlocked in PUBLIC_SECTIONS
  const authSrc = fs.readFileSync(path.join(__dirname, '..', 'auth-admin.js'), 'utf8');
  assert.match(authSrc, /PRIVATE_SECTIONS\s*=\s*new Set\(\[[^\]]*'brands'[^\]]*\]\)/);
  assert.match(authSrc, /PUBLIC_SECTIONS\s*=\s*new Set\(\[[^\]]*'payroll'[^\]]*\]\)/);
});

test('Unread update popup opens on login even over Desk Chooser, locks skip for 5 seconds, blocks early close, and marks updates seen per user', async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="update-popup-modal"/);
  assert.match(html, /id="update-popup-close-btn"[^>]*disabled[^>]*>Skip \(5s\)/);
  assert.match(html, /id="update-popup-view-all-btn"[^>]*disabled/);
  assert.match(html, /id="update-popup-timer-pill"[^>]*>Please read \(5s\)/);
  assert.match(html, /id="update-popup-progress-bar"/);

  const authJs = fs.readFileSync(path.join(__dirname, '..', 'auth-admin.js'), 'utf8');
  assert.match(authJs, /function openUpdatePopup\(/);
  assert.match(authJs, /Skip \(\$\{updatePopupRemaining\}s\)/);
  assert.match(authJs, /countdownSeconds = 5/);
  assert.match(authJs, /maybeShowUnreadUpdatePopup\(\)/);
  assert.doesNotMatch(authJs, /getLastSeenUpdateId/, 'Must use getSeenUpdateId() rather than undefined getLastSeenUpdateId()');
  assert.match(authJs, /data-update-action="edit-update"/);

  // Runtime verification: login with Desk Chooser open + unread update shows centered modal locked for 5s
  const els = {};
  const listeners = {};
  const makeEl = id => {
    const classes = new Set();
    return {
      id,
      hidden: id === 'update-popup-modal' || id === 'desk-chooser-modal' || id === 'update-popup-version',
      disabled: id === 'update-popup-close-btn' || id === 'update-popup-view-all-btn',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute() {},
      getAttribute: () => null,
      addEventListener(ev, fn) { (listeners[id] ||= {})[ev] = fn; },
      querySelectorAll: () => [],
      querySelector: () => null,
      focus() {},
    };
  };
  [
    'update-popup-modal', 'update-popup-title', 'update-popup-summary', 'update-popup-category',
    'update-popup-version', 'update-popup-timer-pill', 'update-popup-progress-bar',
    'update-popup-close-btn', 'update-popup-view-all-btn', 'desk-chooser-modal',
    'desk-choice-phone-btn', 'desk-updates-dot', 'updates-feed-list',
    'topbar-login-btn', 'topbar-account-wrap', 'auth-checking-shell', 'auth-split-shell',
  ].forEach(id => { els[id] = makeEl(id); });

  const localStored = {};
  let intervalCb = null;
  let intervalCleared = false;
  const docListeners = {};

  const ctx = {
    console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
    localStorage: {
      getItem: k => (Object.hasOwn(localStored, k) ? localStored[k] : null),
      setItem: (k, v) => { localStored[k] = String(v); },
      removeItem: k => { delete localStored[k]; },
    },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '#pay-off' },
    document: {
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      addEventListener(ev, fn) { (docListeners[ev] ||= []).push(fn); },
    },
    JPWorkspaceRouter: { getCurrentSection: () => 'payoff', getCurrentDesk: () => 'chat', routeTo() {} },
    setInterval: fn => { intervalCb = fn; return 77; },
    clearInterval: () => { intervalCleared = true; intervalCb = null; },
    setTimeout: () => 0,
    clearTimeout() {},
    fetch: async url => {
      if (String(url).includes('/api/updates')) {
        return makeResponse(200, {
          updates: [{
            id: 8,
            title: 'Phone Scripts, State Lookup, Warmup Leaderboard & Desk Upgrades',
            summary: 'Here is what is new:\n\n- Users can now read the new 3 Way Bank Call script.\n- Users can now climb the public leaderboard.',
            category: 'feature',
            versionTag: 'v2.6',
            isPinned: true,
            authorName: 'JP',
            createdAt: '2026-12-01T11:00:00Z',
          }],
        });
      }
      return makeResponse(200, {});
    },
    module: { exports: {} },
  };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  preloadSharedModules(ctx);
  vm.runInContext(authJs, ctx);
  const authApi = ctx.module.exports;

  // Sign in user A while Desk Chooser is open (simulating fresh login)
  authApi.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: 'user-a', displayName: 'Agent A', email: 'a@example.com', role: 'agent', status: 'active' },
  });
  authApi.openDeskChooserModal();
  assert.equal(els['desk-chooser-modal'].hidden, false);

  await authApi.loadUpdates({ silent: true });

  // Popup must appear immediately over Desk Chooser and be locked for 5 seconds
  assert.equal(els['update-popup-modal'].hidden, false);
  assert.equal(els['update-popup-close-btn'].disabled, true);
  assert.equal(els['update-popup-view-all-btn'].disabled, true);
  assert.equal(els['update-popup-close-btn'].textContent, 'Skip (5s)');
  assert.equal(els['update-popup-timer-pill'].textContent, 'Please read (5s)');
  assert.match(els['update-popup-summary'].innerHTML, /<ul class="update-summary-list">/);
  assert.match(els['update-popup-summary'].innerHTML, /Users can now read the new 3 Way Bank Call script/);

  // Attempt to close early (both direct call and after 4 ticks) must stay locked
  assert.equal(authApi.closeUpdatePopup({ markSeen: true }), false);
  assert.equal(els['update-popup-modal'].hidden, false);
  for (let i = 0; i < 4; i++) intervalCb();
  assert.equal(els['update-popup-close-btn'].disabled, true);
  assert.equal(els['update-popup-close-btn'].textContent, 'Skip (1s)');
  assert.equal(authApi.closeUpdatePopup({ markSeen: true }), false);

  // 5th second unlocks skip button and marks Ready
  intervalCb();
  assert.equal(intervalCleared, true);
  assert.equal(els['update-popup-close-btn'].disabled, false);
  assert.equal(els['update-popup-view-all-btn'].disabled, false);
  assert.equal(els['update-popup-close-btn'].textContent, 'Got it');
  assert.equal(els['update-popup-timer-pill'].textContent, 'Ready');

  // Closing now succeeds and persists seen update ID for user A
  assert.equal(authApi.closeUpdatePopup({ markSeen: true }), true);
  assert.equal(els['update-popup-modal'].hidden, true);
  assert.equal(localStored['jp-workspace.updates-seen.v1'], '8');
  assert.equal(localStored['jp-workspace.updates-seen.v1:user-a'], '8');

  // Another user signing in on the same shared PC still gets the unread popup!
  await authApi.logout();
  authApi.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: 'user-b', displayName: 'Agent B', email: 'b@example.com', role: 'agent', status: 'active' },
  });
  await authApi.loadUpdates({ silent: true });
  assert.equal(els['update-popup-modal'].hidden, false, 'Second user on shared browser must still see unread update popup');
  assert.equal(els['update-popup-close-btn'].textContent, 'Skip (5s)');
});

test('POST /api/admin edit-update lets admin edit workspace updates directly', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');
  let patchedBody = null;
  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'admin-1', email: 'admin@example.com' });
      }
      if (target.includes('/rest/v1/profiles') && target.includes('id=eq.admin-1')) {
        return makeResponse(200, [{
          id: 'admin-1',
          email: 'admin@example.com',
          display_name: 'John Paul Lacaron',
          role: 'admin',
          status: 'active',
        }]);
      }
      if (target.includes('/rest/v1/site_updates?id=eq.5') && init.method === 'PATCH') {
        patchedBody = JSON.parse(init.body);
        return makeResponse(200, [{
          id: 5,
          ...patchedBody,
          published_by: 'admin-1',
          created_at: '2026-11-24T10:00:00.000Z',
        }]);
      }
      return makeResponse(404, {});
    },
  });

  const res = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: {
      action: 'edit-update',
      updateId: 5,
      title: 'Updated Bank Lookup v2.5 Headline',
      summary: 'Updated release notes edited directly by the workspace admin.',
      category: 'improvement',
      versionTag: 'v2.5.1',
      isPinned: true,
    },
  }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.json().ok, true);
  assert.equal(patchedBody.title, 'Updated Bank Lookup v2.5 Headline');
  assert.equal(patchedBody.version_tag, 'v2.5.1');
  assert.equal(res.json().update.title, 'Updated Bank Lookup v2.5 Headline');
});

test('CSP-safe prepaint.js restores theme, palette, font, density, and hides Overview before first paint', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
  assert.match(head, /<script src="prepaint\.js"><\/script>/);
  assert.doesNotMatch(head, /<script(?![^>]*src=)[^>]*>/i, 'Head must not contain inline scripts blocked by CSP');

  const prepaintSrc = fs.readFileSync(path.join(__dirname, '..', 'prepaint.js'), 'utf8');
  const addedClasses = new Set();
  const root = {
    dataset: {},
    style: {},
    classList: { add(c) { addedClasses.add(c); } },
  };
  const store = {
    'jp-workspace.theme.v1': 'light',
    'jp-workspace.palette.v1': 'pink',
    'jp-workspace.font.v1': 'georgia',
    'jp-workspace.density.v1': 'compact',
    'jp-workspace.auth-hint.v1': '{"displayName":"Agent"}',
  };
  const context = vm.createContext({
    document: { documentElement: root },
    window: { location: { search: '', hash: '#notes' } },
    localStorage: { getItem: k => store[k] ?? null },
    URLSearchParams,
  });
  vm.runInContext(prepaintSrc, context);

  assert.equal(root.dataset.theme, 'light');
  assert.equal(root.dataset.palette, 'pink');
  assert.equal(root.dataset.font, 'georgia');
  assert.equal(root.dataset.density, 'compact');
  assert.equal(addedClasses.has('jp-prepaint-hide-home'), true);
});

test('POST /api/admin supports admin-edit-user, admin-reset-password, and delete-user with safety guards', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');
  const adminId = '11111111-1111-4111-8111-111111111111';
  const agentId = '22222222-2222-4222-8222-222222222222';
  let patchedProfile = null;
  let resetPasswordBody = null;
  let deletedAuthUser = false;

  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: adminId, email: 'admin@example.com' });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${adminId}`)) {
        return makeResponse(200, [{
          id: adminId,
          email: 'admin@example.com',
          display_name: 'Admin User',
          role: 'admin',
          status: 'active',
        }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${agentId}`) && init.method === 'PATCH') {
        patchedProfile = JSON.parse(init.body);
        return makeResponse(200, [{
          id: agentId,
          email: 'agent@example.com',
          display_name: patchedProfile.display_name,
          role: patchedProfile.role || 'agent',
          status: 'active',
          avatar_key: patchedProfile.avatar_key ?? null,
        }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${agentId}`) && init.method === 'GET') {
        return makeResponse(200, [{ id: agentId, role: 'agent' }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${agentId}`) && init.method === 'DELETE') {
        return makeResponse(204, '');
      }
      if (target.endsWith(`/auth/v1/admin/users/${agentId}`) && init.method === 'PUT') {
        const body = JSON.parse(init.body);
        if (body.password) resetPasswordBody = body;
        return makeResponse(200, { id: agentId });
      }
      if (target.endsWith(`/auth/v1/admin/users/${agentId}`) && init.method === 'DELETE') {
        deletedAuthUser = true;
        return makeResponse(200, {});
      }
      return makeResponse(404, {});
    },
  });

  // 1) Edit user name, role, and avatar
  const editRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-edit-user', userId: agentId, displayName: 'Updated Agent Name', avatarKey: 'owl', role: 'agent' },
  }), editRes);
  assert.equal(editRes.statusCode, 200);
  assert.equal(editRes.json().user.displayName, 'Updated Agent Name');
  assert.equal(editRes.json().user.avatarKey, 'owl');
  assert.equal(patchedProfile.display_name, 'Updated Agent Name');

  // 2) Short password rejected (400)
  const shortPwRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-reset-password', userId: agentId, newPassword: 'short' },
  }), shortPwRes);
  assert.equal(shortPwRes.statusCode, 400);

  // 3) Valid password reset succeeds (200)
  const pwRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-reset-password', userId: agentId, newPassword: 'NewSecurePassword2026!' },
  }), pwRes);
  assert.equal(pwRes.statusCode, 200);
  assert.equal(resetPasswordBody.password, 'NewSecurePassword2026!');

  // 4) Self-delete blocked (400)
  const selfDelRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'delete-user', userId: adminId },
  }), selfDelRes);
  assert.equal(selfDelRes.statusCode, 400);

  // 5) Deleting agent succeeds (200)
  const delRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'delete-user', userId: agentId },
  }), delRes);
  assert.equal(delRes.statusCode, 200);
  assert.equal(deletedAuthUser, true);

  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="admin-manage-user-modal"/);
  assert.match(html, /id="admin-manage-new-password"/);
  assert.match(html, /id="admin-manage-delete-user-btn"/);
});

test('Admin analytics aggregates Brand Directory, Payroll Finder, Bank Directory, Bank Lookup and separates About JP in sidebar', async () => {
  const { buildAdminDashboardPayload } = await import('../api/admin.mjs');
  const now = new Date('2026-11-24T12:00:00.000Z');
  const payload = buildAdminDashboardPayload({
    profiles: [{ id: 'u1', email: 'a@example.com', display_name: 'Agent A', role: 'agent', status: 'active' }],
    invites: [],
    events: [
      { user_id: 'u1', event_type: 'tool_use', desk: 'bank', tool_key: 'brand-directory', created_at: '2026-11-24T11:00:00.000Z' },
      { user_id: 'u1', event_type: 'tool_use', desk: 'bank', tool_key: 'brand-directory', created_at: '2026-11-24T11:01:00.000Z' },
      { user_id: 'u1', event_type: 'tool_use', desk: 'phone', tool_key: 'payroll-deposits', created_at: '2026-11-24T11:02:00.000Z' },
      { user_id: 'u1', event_type: 'tool_use', desk: 'bank', tool_key: 'bank-directory', created_at: '2026-11-24T11:03:00.000Z' },
      { user_id: 'u1', event_type: 'tool_use', desk: 'bank', tool_key: 'bank-lookup', created_at: '2026-11-24T11:04:00.000Z' },
    ],
    now,
  });

  const byKey = Object.fromEntries(payload.analytics.tools.map(t => [t.toolKey, t.count]));
  assert.equal(byKey['brand-directory'], 2);
  assert.equal(byKey['payroll-deposits'], 1);
  assert.equal(byKey['bank-directory'], 1);
  assert.equal(byKey['bank-lookup'], 1);
  assert.equal(payload.analytics.deskBreakdown.bank, 4);
  assert.equal(payload.analytics.deskBreakdown.phone, 1);

  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="sidebar-creator-group"[\s\S]*?id="desk-about-btn"/);
  const appJs = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(appJs, /trackCopy\('brand-directory'/);
  assert.match(appJs, /trackCopy\('bank-directory'/);
  assert.match(appJs, /trackCopy\('bank-lookup'/);
  assert.match(appJs, /trackCopy\('payroll-deposits'/);
});

test('POST /api/admin admin-set-timeout sets/clears desk timeouts and user guard opens timeout popup', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');
  const adminId = '11111111-1111-4111-8111-111111111111';
  const agentId = '22222222-2222-4222-8222-222222222222';
  let savedPrefs = { pinnedNoteIds: ['note-pay-in-full'] };

  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: adminId, email: 'admin@example.com' });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${adminId}`)) {
        return makeResponse(200, [{
          id: adminId, email: 'admin@example.com', display_name: 'JP Admin', role: 'admin', status: 'active',
        }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${agentId}`) && init.method === 'GET') {
        return makeResponse(200, [{
          id: agentId, role: 'agent', workspace_prefs: savedPrefs,
        }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${agentId}`) && init.method === 'PATCH') {
        const body = JSON.parse(init.body);
        savedPrefs = body.workspace_prefs;
        return makeResponse(200, [{
          id: agentId, email: 'agent@example.com', display_name: 'Agent One', role: 'agent', status: 'active', workspace_prefs: savedPrefs,
        }]);
      }
      return makeResponse(404, {});
    },
  });

  // 1) Self timeout blocked
  const selfRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-set-timeout', userId: adminId, scope: 'chat', durationValue: 1, durationUnit: 'day' },
  }), selfRes);
  assert.equal(selfRes.statusCode, 400);

  // 2) Apply 2-day Chat Desk timeout (preserves existing workspace_prefs)
  const setRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-set-timeout', userId: agentId, scope: 'chat', durationValue: 2, durationUnit: 'day', reason: 'Coaching hold' },
  }), setRes);
  assert.equal(setRes.statusCode, 200);
  const setData = setRes.json();
  assert.equal(setData.user.timeout.scope, 'chat');
  assert.equal(setData.user.timeout.durationValue, 2);
  assert.equal(setData.user.timeout.durationUnit, 'day');
  assert.equal(setData.user.timeout.reason, 'Coaching hold');
  assert.deepEqual(savedPrefs.pinnedNoteIds, ['note-pay-in-full']);

  // 3) Frontend guard blocks Chat Desk, allows Phone Desk, and opens popup with readable message
  const els = {};
  const ids = [
    'desk-timeout-modal', 'desk-timeout-title', 'desk-timeout-headline',
    'desk-timeout-remaining', 'desk-timeout-until', 'desk-timeout-reason', 'desk-timeout-close-btn',
  ];
  for (const id of ids) {
    els[id] = { id, hidden: true, textContent: '', focus() {}, addEventListener() {}, classList: { toggle() {}, add() {}, remove() {} } };
  }
  const authCode = fs.readFileSync(path.join(__dirname, '..', 'auth-admin.js'), 'utf8');
  const ctx = vm.createContext({
    console,
    Date,
    Math,
    Number,
    String,
    Array,
    Object,
    Set,
    Map,
    JSON,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    document: {
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      addEventListener() {},
      documentElement: { classList: { toggle() {}, add() {}, remove() {} }, dataset: {} },
      body: { classList: { toggle() {}, add() {}, remove() {} } },
    },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', hash: '' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    module: { exports: {} },
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  preloadSharedModules(ctx);
  vm.runInContext(authCode, ctx);
  const authApi = ctx.JPAuth;
  authApi.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: agentId, email: 'agent@example.com', displayName: 'Agent One', role: 'agent', status: 'active', timeout: setData.user.timeout },
  });
  const blockedChat = authApi.getActiveDeskTimeout('chat', 'payoff');
  assert.ok(blockedChat);
  assert.equal(authApi.getActiveDeskTimeout('phone', 'notes'), null);

  authApi.openDeskTimeoutModal(blockedChat, 'chat');
  assert.equal(els['desk-timeout-modal'].hidden, false);
  assert.match(els['desk-timeout-headline'].textContent, /timed out from Chat Desk for 2 days/i);
  assert.match(els['desk-timeout-reason'].textContent, /Coaching hold/);

  // 4) Live mid-session eviction: user already inside Phone Desk gets kicked out immediately when Phone timeout is applied
  let evictedRoute = null;
  ctx.JPWorkspaceRouter = {
    getCurrentDesk: () => 'phone',
    getCurrentSection: () => 'notes',
    routeTo: (d, s) => { evictedRoute = { desk: d, section: s }; },
  };
  ctx.fetch = async () => makeResponse(200, {
    configured: true,
    authenticated: true,
    user: {
      id: agentId,
      email: 'agent@example.com',
      displayName: 'Agent One',
      role: 'agent',
      status: 'active',
      timeout: {
        scope: 'phone',
        until: new Date(Date.now() + 3600 * 1000).toISOString(),
        durationValue: 1,
        durationUnit: 'hour',
        reason: 'Live eviction test',
      },
    },
  });
  els['desk-timeout-modal'].hidden = true;
  const evicted = await authApi.syncLiveAccessState();
  assert.equal(evicted, true);
  assert.deepEqual(evictedRoute, { desk: 'chat', section: 'payoff' });
  assert.equal(els['desk-timeout-modal'].hidden, false);
  assert.match(els['desk-timeout-headline'].textContent, /timed out from Phone Desk for 1 hour/i);

  // 5) Clear timeout succeeds
  const clearRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-set-timeout', userId: agentId, clear: true },
  }), clearRes);
  assert.equal(clearRes.statusCode, 200);
  assert.equal(clearRes.json().user.timeout, null);
});

test('PATCH /api/testimonials lets signed-in users edit their own review and exposes edit UI', async () => {
  const { createTestimonialsHandler } = await import('../api/testimonials.mjs');
  const userId = '33333333-3333-4333-8333-333333333333';
  let patchedBody = null;

  const handler = createTestimonialsHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: userId, email: 'agent@example.com' });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`)) {
        return makeResponse(200, [{
          id: userId, email: 'agent@example.com', display_name: 'Agent Review', role: 'agent', status: 'active',
        }]);
      }
      if (target.includes(`/rest/v1/testimonials?user_id=eq.${userId}`) && init.method === 'PATCH') {
        patchedBody = JSON.parse(init.body);
        return makeResponse(200, [{
          id: 9,
          user_id: userId,
          rating: patchedBody.rating,
          best_feature: patchedBody.best_feature,
          feedback: patchedBody.feedback,
          created_at: '2026-11-24T10:00:00.000Z',
        }]);
      }
      return makeResponse(404, {});
    },
  });

  const patchRes = makeMockRes();
  await handler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: {
      rating: 5,
      bestFeature: 'Bank Lookup & Directory',
      feedback: 'Fixed my typo - the live Bank Lookup saves so much time on calls!',
    },
  }), patchRes);
  assert.equal(patchRes.statusCode, 200);
  assert.equal(patchedBody.rating, 5);
  assert.equal(patchedBody.best_feature, 'Bank Lookup & Directory');
  assert.equal(patchRes.json().testimonial.feedback, 'Fixed my typo - the live Bank Lookup saves so much time on calls!');
  assert.equal(patchRes.json().testimonial.isOwn, true);

  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="testimonials-edit-btn"/);
  assert.match(html, /id="testimonial-cancel-edit-btn"/);
});

test('GET/POST/PATCH/DELETE /api/shared-notes supports Team Library, Direct Share, and Admin Pin/Remove', async () => {
  const { createSharedNotesHandler } = await import('../api/shared-notes.mjs');
  const agentA = '44444444-4444-4444-8444-444444444444';
  const agentB = '55555555-5555-4555-8555-555555555555';
  const adminId = '11111111-1111-4111-8111-111111111111';
  let currentActor = { id: agentA, role: 'agent', display_name: 'Agent Alpha' };
  const store = [];
  let nextId = 1;

  const handler = createSharedNotesHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: currentActor.id, email: `${currentActor.role}@example.com` });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${currentActor.id}`)) {
        return makeResponse(200, [{
          id: currentActor.id, email: `${currentActor.role}@example.com`, display_name: currentActor.display_name, role: currentActor.role, status: 'active',
        }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${agentB}`)) {
        return makeResponse(200, [{ id: agentB, display_name: 'Agent Beta', avatar_key: 'fox' }]);
      }
      if (target.includes('/rest/v1/profiles?status=eq.active')) {
        return makeResponse(200, [
          { id: agentA, display_name: 'Agent Alpha', avatar_key: 'cat', role: 'agent' },
          { id: agentB, display_name: 'Agent Beta', avatar_key: 'fox', role: 'agent' },
          { id: adminId, display_name: 'JP Admin', avatar_key: 'astronaut', role: 'admin' },
        ]);
      }
      if (target.includes('/rest/v1/shared_custom_notes') && init.method === 'POST') {
        const body = JSON.parse(init.body);
        const row = { id: nextId++, ...body, created_at: '2026-11-24T12:00:00.000Z', updated_at: '2026-11-24T12:00:00.000Z' };
        store.push(row);
        return makeResponse(201, [row]);
      }
      if (target.includes('/rest/v1/shared_custom_notes?share_scope=eq.team') && init.method === 'GET') {
        return makeResponse(200, store.filter(r => r.share_scope === 'team'));
      }
      if (target.includes(`recipient_id=eq.${currentActor.id}`) && init.method === 'GET') {
        return makeResponse(200, store.filter(r => r.share_scope === 'direct' && r.recipient_id === currentActor.id));
      }
      if (target.includes(`author_id=eq.${currentActor.id}`) && init.method === 'GET') {
        return makeResponse(200, store.filter(r => r.share_scope === 'direct' && r.author_id === currentActor.id));
      }
      const idMatch = target.match(/shared_custom_notes\?id=eq\.(\d+)/);
      if (idMatch) {
        const rowId = Number(idMatch[1]);
        const idx = store.findIndex(r => r.id === rowId);
        if (init.method === 'GET') {
          return makeResponse(200, idx >= 0 ? [store[idx]] : []);
        }
        if (init.method === 'PATCH' && idx >= 0) {
          Object.assign(store[idx], JSON.parse(init.body));
          return makeResponse(200, [store[idx]]);
        }
        if (init.method === 'DELETE' && idx >= 0) {
          store.splice(idx, 1);
          return makeResponse(204, null);
        }
      }
      return makeResponse(404, {});
    },
  });

  // 1) Agent A shares to Team Library
  const teamPost = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { shareScope: 'team', title: 'Warm Transfer Script', category: 'Script', tag: 'Transfer', body: 'Hello, connecting you now.' },
  }), teamPost);
  assert.equal(teamPost.statusCode, 201);
  assert.equal(teamPost.json().note.shareScope, 'team');

  // 2) Agent A sends Direct Share to Agent B
  const directPost = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { shareScope: 'direct', recipientId: agentB, title: 'Quick Callback Tip', category: 'Note', body: 'Check callback window first.' },
  }), directPost);
  assert.equal(directPost.statusCode, 201);
  assert.equal(directPost.json().note.recipientName, 'Agent Beta');

  // 3) Agent B fetches GET /api/shared-notes and sees Team Library + Pending Direct Inbox
  currentActor = { id: agentB, role: 'agent', display_name: 'Agent Beta' };
  const getB = makeMockRes();
  await handler(makeReq({ method: 'GET', headers: { cookie: 'jpw_at=tok' } }), getB);
  assert.equal(getB.statusCode, 200);
  assert.equal(getB.json().teamNotes.length, 1);
  assert.equal(getB.json().directInbox.length, 1);
  assert.equal(getB.json().directInbox[0].title, 'Quick Callback Tip');
  assert.equal(getB.json().directInbox[0].directStatus, 'pending');

  // 3b) Agent B accepts the direct shared note -> status becomes 'accepted'
  const acceptRes = makeMockRes();
  await handler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { id: 2, directStatus: 'accepted' },
  }), acceptRes);
  assert.equal(acceptRes.statusCode, 200);
  assert.equal(acceptRes.json().note.directStatus, 'accepted');

  // 4) Non-admin cannot pin team note (403)
  const badPin = makeMockRes();
  await handler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { id: 1, isPinned: true },
  }), badPin);
  assert.equal(badPin.statusCode, 403);

  // 5) Admin can pin and delete team note
  currentActor = { id: adminId, role: 'admin', display_name: 'JP Admin' };
  const goodPin = makeMockRes();
  await handler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { id: 1, isPinned: true },
  }), goodPin);
  assert.equal(goodPin.statusCode, 200);
  assert.equal(goodPin.json().note.isPinned, true);

  const delRes = makeMockRes();
  await handler(makeReq({
    method: 'DELETE',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { id: 1 },
  }), delRes);
  assert.equal(delRes.statusCode, 200);

  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="custom-view-tab-team"/);
  assert.match(html, /id="custom-view-tab-inbox"/);
  assert.match(html, /id="share-note-modal"/);
});

test('Military Phonetics reference tool is registered as public Reference view with live converter and NATO grid', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="desk-phonetics-btn"/);
  assert.match(html, /id="phoneticsview"/);
  assert.match(html, /id="phonetics-input"/);
  assert.match(html, /id="phonetics-alpha-grid"/);
  assert.match(html, /id="phonetics-num-grid"/);

  const authJs = fs.readFileSync(path.join(__dirname, '..', 'auth-admin.js'), 'utf8');
  assert.match(authJs, /'phonetics'/);
  assert.match(authJs, /'military-phonetics'/);

  const appJs = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(appJs, /hash === '#military-phonetics'/);
  assert.match(appJs, /NATO_LETTERS/);
  assert.match(appJs, /'Zulu'/);
});

test('POST /api/ai-assist masks PII, calls RaunAI gpt-6-luna for grammar & chat-summary, and supports fallback', async () => {
  const { createAiAssistHandler, redactSensitivePii } = await import('../api/ai-assist.mjs');
  const masked = redactSensitivePii('Call 844-456-4686 or email jane@example.com for SSN 123-45-6789 acct 1234567890');
  assert.doesNotMatch(masked, /844-456-4686|jane@example\.com|123-45-6789|1234567890/);
  assert.match(masked, /\[PHONE\]/);
  assert.match(masked, /\[EMAIL\]/);
  assert.match(masked, /\[SSN\]/);
  assert.match(masked, /\[ACCOUNT_NUM\]/);

  const userId = '66666666-6666-4666-8666-666666666666';
  let capturedAiReq = null;
  const handler = createAiAssistHandler({
    env: { ...BASE_ENV, RAUNAI_API_KEY: 'test-raun-key', RAUNAI_BASE_URL: 'https://api.raunai.com/v1', RAUNAI_MODEL: 'gpt-6-luna' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: userId, email: 'agent@example.com' });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`)) {
        return makeResponse(200, [{
          id: userId, email: 'agent@example.com', display_name: 'Agent AI', role: 'agent', status: 'active',
        }]);
      }
      if (target === 'https://api.raunai.com/v1/chat/completions') {
        capturedAiReq = JSON.parse(init.body);
        if (capturedAiReq.messages[0].content.includes('summarize')) {
          return makeResponse(200, {
            choices: [{ message: { content: 'Customer requested a Pay in Full quote of $1,200.00. Agent provided payoff details and disclosure.' } }],
          });
        }
        return makeResponse(200, {
          choices: [{ message: { content: JSON.stringify({ corrected: 'Thank you for contacting us. Your payment is scheduled.', changes: ['Fixed verb tense and capitalization.'] }) } }],
        });
      }
      return makeResponse(404, {});
    },
  });

  // 1) Grammar check via RaunAI
  const gRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { action: 'grammar', mode: 'professional', text: 'thanks for contact us your payment schedule call 555-123-4567' },
  }), gRes);
  assert.equal(gRes.statusCode, 200);
  assert.equal(capturedAiReq.model, 'gpt-6-luna');
  assert.doesNotMatch(capturedAiReq.messages[1].content, /555-123-4567/);
  assert.equal(gRes.json().corrected, 'Thank you for contacting us. Your payment is scheduled.');
  assert.equal(gRes.json().changes.length, 1);

  // 2) Chat summary via RaunAI
  const sRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { action: 'chat-summary', text: 'Customer: I want to pay in full $1,200.00 on 11/25/2026.\nAgent: Sent payoff disclosure.' },
  }), sRes);
  assert.equal(sRes.statusCode, 200);
  assert.equal(sRes.json().fallback, false);
  assert.match(sRes.json().summary, /Pay in Full/i);

  // 3) Chat summary local fallback when RAUNAI_API_KEY is unset
  const fallbackHandler = createAiAssistHandler({
    env: { ...BASE_ENV, RAUNAI_API_KEY: '' },
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: userId, email: 'agent@example.com' });
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`)) {
        return makeResponse(200, [{ id: userId, email: 'agent@example.com', display_name: 'Agent AI', role: 'agent', status: 'active' }]);
      }
      return makeResponse(404, {});
    },
  });
  const fbRes = makeMockRes();
  await fallbackHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { action: 'chat-summary', text: 'Customer: Need to skip payment for $350.00 on 12/01/2026.' },
  }), fbRes);
  assert.equal(fbRes.statusCode, 200);
  assert.equal(fbRes.json().fallback, true);
  assert.match(fbRes.json().summary, /Skip Payment/);
  assert.match(fbRes.json().summary, /\$350\.00/);

  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="desk-grammar-btn"/);
  assert.match(html, /id="grammarview"/);
  assert.match(html, /id="fmt-summary-btn"/);
  assert.match(html, /id="fmt-summary-box"/);
});

test('POST /api/ai-assist sends reasoning_effort=none, retries on 400 fallback, and streams SSE deltas', async () => {
  const { createAiAssistHandler } = await import('../api/ai-assist.mjs');
  const userId = '66666666-6666-4666-8666-666666666666';
  const capturedPayloads = [];
  let streamAttempts = 0;

  const handler = createAiAssistHandler({
    env: { ...BASE_ENV, RAUNAI_API_KEY: 'test-raun-key', RAUNAI_BASE_URL: 'https://api.raunai.com/v1', RAUNAI_MODEL: 'gpt-6-luna' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: userId, email: 'agent@example.com' });
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`)) {
        return makeResponse(200, [{ id: userId, email: 'agent@example.com', display_name: 'Agent AI', role: 'agent', status: 'active' }]);
      }
      if (target === 'https://api.raunai.com/v1/chat/completions') {
        const body = JSON.parse(init.body);
        capturedPayloads.push(body);
        if (body.stream) {
          streamAttempts += 1;
          if (streamAttempts === 1 && body.reasoning_effort === 'none') {
            return makeResponse(400, { error: { message: 'reasoning_effort unsupported' } });
          }
          const encoder = new TextEncoder();
          const chunks = [
            encoder.encode('data: {"choices":[{"delta":{"content":"Your payment "}}]}\n\n'),
            encoder.encode('data: {"choices":[{"delta":{"content":"is confirmed."}}]}\n\n'),
            encoder.encode('data: [DONE]\n\n'),
          ];
          let idx = 0;
          return {
            ok: true,
            status: 200,
            headers: new Headers({ 'content-type': 'text/event-stream' }),
            body: {
              getReader() {
                return {
                  async read() {
                    if (idx < chunks.length) return { value: chunks[idx++], done: false };
                    return { value: undefined, done: true };
                  },
                };
              },
            },
          };
        }
        return makeResponse(200, {
          choices: [{ message: { content: 'Your payment is confirmed.' } }],
        });
      }
      return makeResponse(404, {});
    },
  });

  // 1) Plain-text non-stream check verifies reasoning_effort: 'none'
  const plainRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { action: 'grammar', mode: 'grammar', text: 'ur payment confirm' },
  }), plainRes);
  assert.equal(plainRes.statusCode, 200);
  assert.equal(capturedPayloads[0].reasoning_effort, 'none');
  assert.equal(plainRes.json().corrected, 'Your payment is confirmed.');

  // 2) Streaming check verifies 400 fallback without reasoning_effort and SSE delta chunks
  const written = [];
  const sseRes = makeMockRes();
  sseRes.write = chunk => { written.push(String(chunk)); };
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=tok' },
    body: { action: 'grammar', mode: 'grammar', text: 'ur payment confirm', stream: true },
  }), sseRes);
  assert.equal(sseRes.statusCode, 200);
  assert.equal(capturedPayloads[1].reasoning_effort, 'none');
  assert.equal(capturedPayloads[2].reasoning_effort, undefined);
  assert.match(written.join(''), /"delta":"Your payment "/);
  assert.match(written.join(''), /"delta":"is confirmed\."/);
  assert.match(written.join(''), /"done":true/);
});

test('POST /api/usage routes live presence through Supabase RPC workspace_usage_sync without needing Upstash', async () => {
  const usageMod = await import('../api/usage.mjs');
  const handler = usageMod.default;
  const origSbUrl = process.env.SUPABASE_URL;
  const origSbPub = process.env.SUPABASE_PUBLISHABLE_KEY;
  const origSbSec = process.env.SUPABASE_SECRET_KEY;
  const origUpUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origUpTok = process.env.UPSTASH_REDIS_REST_TOKEN;
  const origFetch = globalThis.fetch;

  let capturedRpc = null;
  process.env.SUPABASE_URL = 'https://example-project.supabase.co';
  process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target.includes('/auth/v1/user')) {
      return makeResponse(200, { id: '11111111-1111-4111-8111-111111111111', email: 'admin@example.com' });
    }
    if (target.includes('/rest/v1/profiles')) {
      return makeResponse(200, [{
        id: '11111111-1111-4111-8111-111111111111',
        email: 'admin@example.com',
        display_name: 'JP Admin',
        role: 'admin',
        status: 'active',
        avatar_key: 'fox',
        workspace_prefs: {},
      }]);
    }
    assert.match(target, /\/rest\/v1\/rpc\/workspace_usage_sync$/);
    capturedRpc = JSON.parse(init.body);
    return makeResponse(200, {
      configured: true,
      onlineNow: 2,
      onlineUsers: [
        { clientId: 'usr_1111111111111111', name: 'JP Admin', role: 'admin', avatarKey: 'fox', section: 'grammar', tool: 'workspace' },
        { clientId: 'usr_2222222222222222', name: 'Agent Two', role: 'agent', avatarKey: '', section: 'payoff', tool: 'pay-off' },
      ],
      totalUses: 42,
      tools: {
        'chat-formatter': { online: 0, uses: 10 },
        'pif-quote': { online: 0, uses: 12 },
        'pay-off': { online: 1, uses: 15 },
        'payroll-deposits': { online: 0, uses: 5 },
      },
      noteCounts: { 'note-pay-in-full': 7 },
      windowSeconds: 90,
      updatedAt: Date.now(),
    });
  };

  try {
    const res = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        host: 'jp-workspace.vercel.app',
        cookie: 'jpw_at=valid-admin-token',
      },
      body: {
        action: 'heartbeat',
        clientId: 'usr_spoofed_client_1111',
        tabId: 'tab_aaaaaaaaaaaaaaaa',
        tool: 'workspace',
        userName: 'Spoofed Name',
        userRole: 'agent',
        userAvatar: 'cat',
        section: 'grammar',
      },
    }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(capturedRpc.p_action, 'heartbeat');
    assert.equal(capturedRpc.p_user_name, 'JP Admin', 'Must derive userName from verified session');
    assert.equal(capturedRpc.p_user_role, 'admin', 'Must derive userRole from verified session');
    assert.equal(capturedRpc.p_avatar_key, 'fox', 'Must derive avatarKey from verified session');
    assert.equal(capturedRpc.p_section, 'grammar');
    assert.equal(res.json().onlineNow, 2);
    assert.equal(res.json().onlineUsers.length, 2);
    assert.equal(res.json().noteCounts['note-pay-in-full'], 7);
  } finally {
    if (origSbUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = origSbUrl;
    if (origSbPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY; else process.env.SUPABASE_PUBLISHABLE_KEY = origSbPub;
    if (origSbSec === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = origSbSec;
    if (origUpUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = origUpUrl;
    if (origUpTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = origUpTok;
    globalThis.fetch = origFetch;
  }
});

test('Strict IP Lock & Single Active Session enforce non-admin IP binding, evict replaced sessions, exempt admins, and support Admin reset/toggle/force-logout', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  const { createAdminHandler } = await import('../api/admin.mjs');

  const agentId = '77777777-7777-4777-8777-777777777777';
  const adminId = '88888888-8888-4888-8888-888888888888';
  const profiles = {
    [agentId]: {
      id: agentId,
      email: 'agent-lock@example.com',
      display_name: 'Locked Agent',
      role: 'agent',
      status: 'active',
      avatar_key: null,
      workspace_prefs: {},
    },
    [adminId]: {
      id: adminId,
      email: 'admin-lock@example.com',
      display_name: 'Admin User',
      role: 'admin',
      status: 'active',
      avatar_key: null,
      workspace_prefs: {},
    },
  };

  const mockFetch = async (url, init = {}) => {
    const target = String(url);
    const method = (init.method || 'GET').toUpperCase();
    if (target.endsWith('/auth/v1/token?grant_type=password')) {
      const body = JSON.parse(init.body);
      const id = body.email === 'admin-lock@example.com' ? adminId : agentId;
      return makeResponse(200, {
        access_token: `at_${id}`,
        refresh_token: `rt_${id}`,
        expires_in: 3600,
        user: { id, email: body.email },
      });
    }
    if (target.endsWith('/auth/v1/user')) {
      const authHeader = String(init.headers?.Authorization || init.headers?.authorization || '');
      const id = authHeader.includes(adminId) ? adminId : agentId;
      return makeResponse(200, { id, email: profiles[id].email });
    }
    if (target.endsWith('/auth/v1/logout')) {
      return makeResponse(204, '');
    }
    if (target.includes('/rest/v1/profiles')) {
      const idMatch = target.match(/id=eq\.([0-9a-f-]+)/i);
      const id = idMatch ? idMatch[1] : null;
      if (method === 'GET' && id && profiles[id]) {
        return makeResponse(200, [profiles[id]]);
      }
      if (method === 'PATCH' && id && profiles[id]) {
        const patch = JSON.parse(init.body);
        profiles[id] = { ...profiles[id], ...patch };
        return makeResponse(200, [profiles[id]]);
      }
    }
    return makeResponse(404, {});
  };

  const authHandler = createAuthHandler({ env: BASE_ENV, fetchImpl: mockFetch });
  const adminHandler = createAdminHandler({ env: BASE_ENV, fetchImpl: mockFetch });

  // 1) First agent login from Cebu (1.2.3.4) binds trusted IP + issues jpw_sid
  const login1 = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      host: 'jp-workspace.vercel.app',
      'x-forwarded-for': '1.2.3.4',
      'x-vercel-ip-city': 'Cebu',
      'x-vercel-ip-country': 'PH',
    },
    body: { action: 'login', email: 'agent-lock@example.com', password: 'Password123!' },
  }), login1);
  assert.equal(login1.statusCode, 200);
  assert.equal(login1.json().user.security.hasTrustedIp, true);
  assert.equal(login1.json().user.security.trustedLocation, 'Cebu, PH');
  const setCookies1 = login1.getHeader('Set-Cookie') || [];
  const sid1Cookie = setCookies1.find(c => c.startsWith('jpw_sid='));
  assert.ok(sid1Cookie, 'jpw_sid cookie set on login');
  const sid1 = sid1Cookie.split(';')[0];

  // 2) Agent login from a DIFFERENT IP (9.9.9.9, Manila) is BLOCKED with 403
  const loginDiffIp = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      host: 'jp-workspace.vercel.app',
      'x-forwarded-for': '9.9.9.9',
      'x-vercel-ip-city': 'Manila',
      'x-vercel-ip-country': 'PH',
    },
    body: { action: 'login', email: 'agent-lock@example.com', password: 'Password123!' },
  }), loginDiffIp);
  assert.equal(loginDiffIp.statusCode, 403);
  assert.equal(loginDiffIp.json().reason, 'ip_mismatch');
  assert.equal(profiles[agentId].workspace_prefs.security.lastBlockedLocation, 'Manila, PH');

  // 3) Second login from SAME IP (1.2.3.4) succeeds and invalidates first session's jpw_sid
  const login2 = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      host: 'jp-workspace.vercel.app',
      'x-forwarded-for': '1.2.3.4',
      'x-vercel-ip-city': 'Cebu',
      'x-vercel-ip-country': 'PH',
    },
    body: { action: 'login', email: 'agent-lock@example.com', password: 'Password123!' },
  }), login2);
  assert.equal(login2.statusCode, 200);

  // Old browser using sid1 is immediately evicted with session_replaced
  const oldSessionCheck = makeMockRes();
  await authHandler(makeReq({
    method: 'GET',
    headers: {
      'x-forwarded-for': '1.2.3.4',
      cookie: `jpw_at=at_${agentId}; ${sid1}`,
    },
  }), oldSessionCheck);
  assert.equal(oldSessionCheck.statusCode, 200);
  assert.equal(oldSessionCheck.json().authenticated, false);
  assert.equal(oldSessionCheck.json().reason, 'session_replaced');

  // 4) Admin resets trusted IP -> agent can now sign in from 9.9.9.9
  const resetRes = makeMockRes();
  await adminHandler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      host: 'jp-workspace.vercel.app',
      cookie: `jpw_at=at_${adminId}`,
    },
    body: { action: 'admin-reset-trusted-ip', userId: agentId },
  }), resetRes);
  assert.equal(resetRes.statusCode, 200);
  assert.equal(resetRes.json().user.security.hasTrustedIp, false);

  const loginAfterReset = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      host: 'jp-workspace.vercel.app',
      'x-forwarded-for': '9.9.9.9',
      'x-vercel-ip-city': 'Manila',
      'x-vercel-ip-country': 'PH',
    },
    body: { action: 'login', email: 'agent-lock@example.com', password: 'Password123!' },
  }), loginAfterReset);
  assert.equal(loginAfterReset.statusCode, 200);
  assert.equal(loginAfterReset.json().user.security.trustedLocation, 'Manila, PH');

  // 5) Admin UI controls exist in index.html
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="admin-manage-security-section"/);
  assert.match(html, /id="admin-manage-toggle-iplock-btn"/);
  assert.match(html, /id="admin-manage-reset-ip-btn"/);
  assert.match(html, /id="admin-manage-force-logout-btn"/);
});

test('POST /api/usage action=visit filters bots, hashes real human visitors, and GET /api/admin exposes visitorStats', async () => {
  const usageMod = await import('../api/usage.mjs');
  const usageHandler = usageMod.default;
  const origSbUrl = process.env.SUPABASE_URL;
  const origSbPub = process.env.SUPABASE_PUBLISHABLE_KEY;
  const origSbSec = process.env.SUPABASE_SECRET_KEY;
  const origFetch = globalThis.fetch;

  const recordedHashes = [];
  process.env.SUPABASE_URL = 'https://example-project.supabase.co';
  process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';

  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target.endsWith('/rest/v1/rpc/record_unique_visitor')) {
      recordedHashes.push(JSON.parse(init.body));
      return makeResponse(200, { ok: true });
    }
    return makeResponse(404, {});
  };

  try {
    // 1) Bot user-agent is ignored (counted: false)
    const botRes = makeMockRes();
    await usageHandler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        host: 'jp-workspace.vercel.app',
        'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
        'x-forwarded-for': '66.249.66.1',
      },
      body: { action: 'visit', clientId: 'cid_1111111111111111', tabId: 'tab_1111111111111111', engaged: true },
    }), botRes);
    assert.equal(botRes.statusCode, 200);
    assert.equal(botRes.json().counted, false);
    assert.equal(recordedHashes.length, 0);

    // 2) Legit Chrome browser is hashed and recorded with geo location
    const humanRes = makeMockRes();
    await usageHandler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        host: 'jp-workspace.vercel.app',
        'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36',
        'sec-fetch-site': 'same-origin',
        'x-forwarded-for': '203.0.113.55',
        'x-vercel-ip-city': 'Cebu',
        'x-vercel-ip-country': 'PH',
      },
      body: { action: 'visit', clientId: 'cid_2222222222222222', tabId: 'tab_2222222222222222', engaged: true, registered: false },
    }), humanRes);
    assert.equal(humanRes.statusCode, 200);
    assert.equal(humanRes.json().counted, true);
    assert.equal(recordedHashes.length, 1);
    assert.equal(recordedHashes[0].p_location, 'Cebu, PH');
    assert.equal(recordedHashes[0].p_is_registered, false);
    assert.doesNotMatch(recordedHashes[0].p_visitor_hash, /203\.0\.113\.55/);

    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.match(html, /id="admin-kpi-visitors-val"/);
    assert.match(html, /id="admin-kpi-visitors-sub"/);
  } finally {
    if (origSbUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = origSbUrl;
    if (origSbPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY; else process.env.SUPABASE_PUBLISHABLE_KEY = origSbPub;
    if (origSbSec === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = origSbSec;
    globalThis.fetch = origFetch;
  }
});

test('POST /api/usage encodes idleSec in heartbeat section and normalizeUsageStats decodes numeric idleSec', async () => {
  const usageMod = await import('../api/usage.mjs');
  const handler = usageMod.default;
  const origSbUrl = process.env.SUPABASE_URL;
  const origSbPub = process.env.SUPABASE_PUBLISHABLE_KEY;
  const origSbSec = process.env.SUPABASE_SECRET_KEY;
  const origUpUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origUpTok = process.env.UPSTASH_REDIS_REST_TOKEN;
  const origFetch = globalThis.fetch;

  let capturedRpc = null;
  process.env.SUPABASE_URL = 'https://example-project.supabase.co';
  process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;

  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target.includes('/auth/v1/user')) {
      return makeResponse(200, { id: '11111111-1111-4111-8111-111111111111', email: 'agent@example.com' });
    }
    if (target.includes('/rest/v1/profiles')) {
      return makeResponse(200, [{
        id: '11111111-1111-4111-8111-111111111111',
        email: 'agent@example.com',
        display_name: 'Agent Active',
        role: 'agent',
        status: 'active',
        avatar_key: '',
        workspace_prefs: { security: { ipLockEnabled: false } },
      }]);
    }
    capturedRpc = JSON.parse(init.body || '{}');
    return makeResponse(200, {
      configured: true,
      onlineNow: 2,
      onlineUsers: [
        { clientId: 'usr_1111111111111111', name: 'Agent Active', role: 'agent', section: 'payoff__idle_185', tool: 'pay-off' },
        { clientId: 'usr_2222222222222222', name: 'Admin Fresh', role: 'admin', section: 'notes', tool: 'workspace' },
      ],
      totalUses: 5,
      tools: {
        'chat-formatter': { online: 0, uses: 1 },
        'pif-quote': { online: 0, uses: 1 },
        'pay-off': { online: 1, uses: 2 },
        'payroll-deposits': { online: 0, uses: 1 },
      },
      windowSeconds: 90,
      updatedAt: Date.now(),
    });
  };

  try {
    const res = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        host: 'jp-workspace.vercel.app',
        cookie: 'jpw_at=valid-agent-token',
      },
      body: {
        action: 'heartbeat',
        clientId: 'usr_1111111111111111',
        tabId: 'tab_aaaaaaaaaaaaaaaa',
        tool: 'pay-off',
        userName: 'Agent Active',
        userRole: 'agent',
        section: 'payoff',
        idleSec: 185,
      },
    }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(capturedRpc.p_section, 'payoff__idle_185');
    const json = res.json();
    assert.equal(json.onlineUsers[0].section, 'payoff');
    assert.equal(json.onlineUsers[0].idleSec, 185);
    assert.equal(json.onlineUsers[1].section, 'notes');
    assert.equal(json.onlineUsers[1].idleSec, 0);
  } finally {
    if (origSbUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = origSbUrl;
    if (origSbPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY; else process.env.SUPABASE_PUBLISHABLE_KEY = origSbPub;
    if (origSbSec === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = origSbSec;
    if (origUpUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = origUpUrl;
    if (origUpTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = origUpTok;
    globalThis.fetch = origFetch;
  }
});

test('GET /api/auth returns activeAnnouncement and POST save-workspace-prefs sanitizes chatScriptOrder', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  let patchedPrefs = null;
  const handler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-10', email: 'agent10@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-10') && (!init.method || init.method === 'GET')) {
        return makeResponse(200, [{
          id: 'agent-10',
          email: 'agent10@example.com',
          display_name: 'Agent Ten',
          role: 'agent',
          status: 'active',
          workspace_prefs: { chatScriptOrder: ['take-payment', 'payoff-pif'] },
        }]);
      }
      if (target.includes('/rest/v1/site_updates')) {
        return makeResponse(200, [{
          id: 99,
          title: 'Cutoff Notice',
          summary: 'ACH cutoff moved to 3 PM today',
          category: 'announcement',
          is_pinned: true,
          created_at: '2026-11-27T12:00:00Z',
        }]);
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-10') && init.method === 'PATCH') {
        patchedPrefs = JSON.parse(init.body).workspace_prefs;
        return makeResponse(200, [{
          id: 'agent-10',
          email: 'agent10@example.com',
          display_name: 'Agent Ten',
          role: 'agent',
          status: 'active',
          workspace_prefs: patchedPrefs,
        }]);
      }
      return makeResponse(404, {});
    },
  });

  const getRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    headers: { cookie: 'jpw_at=valid-agent' },
  }), getRes);
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.json().authenticated, true);
  assert.equal(getRes.json().activeAnnouncement.id, 99);
  assert.equal(getRes.json().activeAnnouncement.summary, 'ACH cutoff moved to 3 PM today');

  const postRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: {
      action: 'save-workspace-prefs',
      workspacePrefs: {
        chatScriptOrder: ['take-payment', 'payoff-pif', 'bad$$id', 'take-payment'],
        chatScriptHotkeys: {
          'take-payment': 'Alt+P',
          rescind: 'F4',
          'follow-up': 'F4',
          'skip-payment': 'Alt+Q',
          'payoff-pif': 'Ctrl+K',
          'bad$$id': 'Alt+Z',
        },
        chatDockCompact: true,
      },
    },
  }), postRes);
  assert.equal(postRes.statusCode, 200);
  assert.deepEqual(patchedPrefs.chatScriptOrder, ['take-payment', 'payoff-pif']);
  assert.deepEqual(patchedPrefs.chatScriptHotkeys, {
    'take-payment': 'Alt+P',
    rescind: 'F4',
  });
  assert.equal(patchedPrefs.chatDockCompact, true);
});

test('POST /api/admin supports short announcement banner summaries and admin-clear-banner', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');
  let createdBody = null;
  let clearPatch = null;
  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'admin-1', email: 'admin@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.admin-1')) {
        return makeResponse(200, [{
          id: 'admin-1',
          email: 'admin@example.com',
          display_name: 'Admin',
          role: 'admin',
          status: 'active',
        }]);
      }
      if (target.endsWith('/rest/v1/site_updates') && init.method === 'POST') {
        createdBody = JSON.parse(init.body);
        return makeResponse(201, [{
          id: 501,
          ...createdBody,
          created_at: '2026-11-27T12:00:00Z',
        }]);
      }
      if (target.includes('/rest/v1/site_updates?category=eq.announcement&is_pinned=eq.true') && init.method === 'PATCH') {
        clearPatch = JSON.parse(init.body);
        return makeResponse(200, [{ id: 501, is_pinned: false }]);
      }
      return makeResponse(404, {});
    },
  });

  const createRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: {
      action: 'create-update',
      title: 'Cutoff',
      category: 'announcement',
      summary: '3 PM today',
      isPinned: true,
    },
  }), createRes);
  assert.equal(createRes.statusCode, 201);
  assert.equal(createdBody.category, 'announcement');
  assert.equal(createdBody.is_pinned, true);

  const clearRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-clear-banner' },
  }), clearRes);
  assert.equal(clearRes.statusCode, 200);
  assert.equal(clearPatch.is_pinned, false);
});

test('Frontend Live Announcement Banner, Admin Live Floor idle rendering, and Mobile Companion View', () => {
  const repoRoot = path.resolve(__dirname, '..');
  const authJs = fs.readFileSync(path.join(repoRoot, 'auth-admin.js'), 'utf8');

  const els = {};
  const makeEl = id => {
    const classes = new Set();
    const attrs = {};
    return {
      id,
      value: '',
      hidden: id === 'live-announcement-banner' || id === 'admin-mobile-companion-banner' || id === 'admin-banner-clear-btn',
      disabled: false,
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => (force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener() {},
      querySelectorAll: () => [],
      querySelector: () => null,
      focus() {},
      contains: () => false,
    };
  };

  [
    'live-announcement-banner', 'live-announcement-title', 'live-announcement-text', 'live-announcement-dismiss-btn',
    'admin-banner-clear-btn', 'admin-tab-live-count', 'admin-live-summary', 'admin-live-board',
    'adminview', 'admin-mobile-companion-btn', 'admin-mobile-companion-banner', 'admin-mobile-companion-exit',
    'topbar-login-btn', 'topbar-account-wrap', 'auth-checking-shell', 'auth-split-shell',
  ].forEach(id => { els[id] = makeEl(id); });

  const localStored = {};
  const sessionStored = {};
  const context = {
    console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
    localStorage: {
      getItem: k => localStored[k] ?? null,
      setItem: (k, v) => { localStored[k] = String(v); },
      removeItem: k => { delete localStored[k]; },
    },
    sessionStorage: {
      getItem: k => sessionStored[k] ?? null,
      setItem: (k, v) => { sessionStored[k] = String(v); },
      removeItem: k => { delete sessionStored[k]; },
    },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '' },
    document: {
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      addEventListener() {},
    },
    setInterval: () => 0,
    clearInterval() {},
    setTimeout: () => 0,
    clearTimeout() {},
    fetch: async () => makeResponse(200, {}),
    module: { exports: {} },
  };
  vm.createContext(context);
  preloadSharedModules(context);
  vm.runInContext(authJs, context);
  const authApi = context.module.exports;

  authApi.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: 'admin-1', displayName: 'JP Admin', email: 'admin@example.com', role: 'admin' },
  });

  // Live banner show, dismiss, re-render persistence, and new announcement reveal
  authApi.renderLiveAnnouncementBanner({ id: 77, title: 'ACH Cutoff', summary: 'Moved to 3 PM today' });
  assert.equal(els['live-announcement-banner'].hidden, false);
  assert.equal(els['live-announcement-title'].textContent, 'ACH Cutoff');
  assert.equal(els['live-announcement-text'].textContent, 'Moved to 3 PM today');
  assert.equal(els['admin-banner-clear-btn'].hidden, false);

  authApi.dismissLiveAnnouncement();
  assert.equal(els['live-announcement-banner'].hidden, true);
  assert.equal(localStored['jp-workspace.dismissed-banner-id.v1'], '77');

  authApi.renderLiveAnnouncementBanner({ id: 77, title: 'ACH Cutoff', summary: 'Moved to 3 PM today' });
  assert.equal(els['live-announcement-banner'].hidden, true);

  authApi.renderLiveAnnouncementBanner({ id: 78, title: 'System Notice', summary: 'New announcement active' });
  assert.equal(els['live-announcement-banner'].hidden, false);

  // Live Floor card rendering with inferred desk + idle pill
  authApi.renderAdminLiveFloor({
    onlineUsers: [
      { clientId: 'u1', name: 'Maya Lopez', role: 'agent', section: 'payoff', tool: 'pay-off', idleSec: 15 },
      { clientId: 'u2', name: 'Ken Reyes', role: 'agent', section: 'notes', tool: 'workspace', idleSec: 245 },
    ],
  });
  assert.equal(els['admin-tab-live-count'].textContent, '2');
  assert.match(els['admin-live-board'].innerHTML, /Maya Lopez/);
  assert.match(els['admin-live-board'].innerHTML, /Chat Desk - Chat Desk Scripts/);
  assert.match(els['admin-live-board'].innerHTML, /Active now/);
  assert.match(els['admin-live-board'].innerHTML, /Ken Reyes/);
  assert.match(els['admin-live-board'].innerHTML, /Phone Desk - EPIC Notes/);
  assert.match(els['admin-live-board'].innerHTML, /Idle 4m/);

  // Mobile Companion View toggle
  authApi.setAdminMobileCompanion(true);
  assert.equal(els.adminview.classList.contains('is-mobile-companion'), true);
  assert.equal(els['admin-mobile-companion-btn'].getAttribute('aria-pressed'), 'true');
  assert.equal(els['admin-mobile-companion-banner'].hidden, false);
  authApi.setAdminMobileCompanion(false);
  assert.equal(els.adminview.classList.contains('is-mobile-companion'), false);
  assert.equal(els['admin-mobile-companion-banner'].hidden, true);
});

test('GET /api/auth?view=profile-stats requires authentication and returns tools, notations, streaks, heatmap, playstyle, and badges', async () => {
  const { createAuthHandler, buildUserProfileStats } = await import('../api/auth.mjs');

  const unauthHandler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async () => makeResponse(401, {}),
  });
  const unauthRes = makeMockRes();
  await unauthHandler(makeReq({
    method: 'GET',
    url: '/api/auth?view=profile-stats',
    headers: {},
  }), unauthRes);
  assert.equal(unauthRes.statusCode, 401);

  const now = new Date();
  const daysAgoIso = d => new Date(now.getTime() - d * 86400000).toISOString();
  const mockEvents = [];
  for (let i = 0; i < 7; i += 1) {
    mockEvents.push({ event_type: 'tool_use', desk: 'chat', tool_key: 'pay-off', note_id: null, created_at: daysAgoIso(0) });
  }
  for (let i = 0; i < 6; i += 1) {
    mockEvents.push({ event_type: 'note_use', desk: 'phone', tool_key: 'epic-notes', note_id: 'note-pay-in-full', created_at: daysAgoIso(i) });
  }

  const handler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-stat-1', email: 'stats@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-stat-1')) {
        return makeResponse(200, [{
          id: 'agent-stat-1',
          email: 'stats@example.com',
          display_name: 'Sam Stats',
          role: 'agent',
          status: 'active',
          avatar_key: 'fox',
          created_at: '2026-09-01T10:00:00Z',
          last_sign_in_at: daysAgoIso(0),
          workspace_prefs: { pinnedNoteIds: ['note-pay-in-full'] },
        }]);
      }
      if (target.includes('/rest/v1/tool_usage_events?user_id=eq.agent-stat-1')) {
        return makeResponse(200, mockEvents);
      }
      return makeResponse(404, {});
    },
  });

  const statsRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/auth?view=profile-stats',
    headers: { cookie: 'jpw_at=valid-agent' },
  }), statsRes);

  assert.equal(statsRes.statusCode, 200);
  const body = statsRes.json();
  assert.equal(body.ok, true);
  assert.equal(body.profile.displayName, 'Sam Stats');
  assert.equal(body.summary.totalAllTimeUses, 13);
  assert.equal(body.summary.totalNoteCopies, 6);
  assert.equal(body.summary.activeDays, 6);
  assert.equal(body.summary.currentStreak, 6);
  assert.equal(body.summary.bestStreak, 6);
  assert.equal(body.windows.today.totalUses, 8);
  assert.equal(body.windows.all.topTools[0].toolKey, 'pay-off');
  assert.equal(body.windows.all.topNotations[0].noteId, 'note-pay-in-full');
  assert.equal(body.heatmap.length, 30);
  assert.equal(body.playstyle.title, 'PIF Strategist');

  const unlockedMap = new Map(body.badges.map(b => [b.id, b.unlocked]));
  assert.equal(unlockedMap.get('getting-started'), true);
  assert.equal(unlockedMap.get('dual-desk-ace'), true);
  assert.equal(unlockedMap.get('streak-5'), true);
  assert.equal(unlockedMap.get('customizer'), true);
  assert.equal(unlockedMap.get('power-agent'), false);

  const dualBuilt = buildUserProfileStats(
    { id: 'u2', displayName: 'Dual User' },
    [
      ...Array.from({ length: 10 }, () => ({ event_type: 'tool_use', desk: 'chat', tool_key: 'top-up', created_at: now.toISOString() })),
      ...Array.from({ length: 10 }, () => ({ event_type: 'tool_use', desk: 'phone', tool_key: 'payroll-deposits', created_at: now.toISOString() })),
    ],
    now
  );
  assert.equal(dualBuilt.playstyle.title, 'Dual-Desk Ace');
});

test('Frontend My Profile rendering, timeframe switching, daily goal ring, and Cute Welcome-Back Toast', async () => {
  const repoRoot = path.resolve(__dirname, '..');
  const authJs = fs.readFileSync(path.join(repoRoot, 'auth-admin.js'), 'utf8');

  const els = {};
  const makeEl = id => {
    const classes = new Set();
    const attrs = {};
    const listeners = {};
    return {
      id,
      value: id === 'profile-daily-goal-input' ? '25' : '',
      hidden: id === 'welcome-back-toast' || id === 'profileview',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, force) => (force === undefined ? !classes.has(c) : force) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener(type, fn) { listeners[type] = fn; },
      querySelectorAll: () => [],
      querySelector: () => null,
      focus() {},
      contains: () => false,
      _listeners: listeners,
    };
  };

  [
    'profileview', 'profile-hero-avatar', 'profile-hero-name', 'profile-hero-role',
    'profile-playstyle-title', 'profile-playstyle-sub', 'profile-member-since',
    'profile-active-days', 'profile-current-streak', 'profile-best-streak',
    'profile-timeframe-tabs', 'profile-goal-ring-fill', 'profile-goal-pct',
    'profile-today-actions', 'profile-session-timer', 'profile-daily-goal-input',
    'profile-heatmap-grid', 'profile-heatmap-summary', 'profile-desk-split',
    'profile-top-tools', 'profile-top-notations', 'profile-fav-notes', 'profile-fav-scripts',
    'profile-badges-count', 'profile-badges-grid',
    'welcome-back-toast', 'welcome-back-avatar', 'welcome-back-title', 'welcome-back-sub',
    'desk-profile-btn', 'cmd-item-profile', 'topbar-login-btn', 'topbar-account-wrap',
    'auth-checking-shell', 'auth-split-shell',
  ].forEach(id => { els[id] = makeEl(id); });

  const localStored = {
    'jp-workspace.notes-pins.v1': JSON.stringify(['note-pay-in-full']),
    'jp-workspace.chat-script-order.v1': JSON.stringify(['take-payment', 'payoff-pif']),
  };
  const sessionStored = {};
  const profilePayload = {
    ok: true,
    profile: {
      id: 'agent-ui-1',
      displayName: 'Alex Morgan',
      email: 'alex@example.com',
      role: 'agent',
      avatarKey: 'fox',
      createdAt: '2026-10-01T12:00:00Z',
    },
    summary: { activeDays: 8, currentStreak: 3, bestStreak: 5, totalAllTimeUses: 45, totalNoteCopies: 18, memberSince: '2026-10-01T12:00:00Z' },
    windows: {
      today: { totalUses: 10, noteCopies: 4, chatUses: 6, phoneUses: 4, referenceUses: 0, topTools: [{ toolKey: 'pay-off', count: 6 }], topNotations: [{ noteId: 'note-pay-in-full', count: 4 }] },
      '7d': { totalUses: 20, noteCopies: 8, chatUses: 12, phoneUses: 8, referenceUses: 0, topTools: [{ toolKey: 'pay-off', count: 12 }], topNotations: [{ noteId: 'note-pay-in-full', count: 8 }] },
      '30d': { totalUses: 45, noteCopies: 18, chatUses: 25, phoneUses: 20, referenceUses: 0, topTools: [{ toolKey: 'pay-off', count: 25 }], topNotations: [{ noteId: 'note-pay-in-full', count: 18 }] },
      all: { totalUses: 45, noteCopies: 18, chatUses: 25, phoneUses: 20, referenceUses: 0, topTools: [{ toolKey: 'pay-off', count: 25 }], topNotations: [{ noteId: 'note-pay-in-full', count: 18 }] },
    },
    heatmap: Array.from({ length: 30 }, (_, i) => ({ date: `2026-11-${String((i % 27) + 1).padStart(2, '0')}`, count: i === 29 ? 10 : 1, level: i === 29 ? 3 : 1 })),
    playstyle: { title: 'Dual-Desk Ace', subtitle: 'Equally sharp handling live Five9 chats and phone calls.' },
    badges: [
      { id: 'getting-started', title: 'Getting Started', description: 'Complete 10 actions', unlocked: true, progressText: '10 / 10' },
      { id: 'streak-5', title: 'Streak x5', description: 'Stay active 5 days', unlocked: true, progressText: '5 / 5 days' },
    ],
  };

  const context = {
    console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
    availableEpicNotes: [{ id: 'note-pay-in-full', title: 'PAY IN FULL' }],
    localStorage: {
      getItem: k => localStored[k] ?? null,
      setItem: (k, v) => { localStored[k] = String(v); },
      removeItem: k => { delete localStored[k]; },
    },
    sessionStorage: {
      getItem: k => sessionStored[k] ?? null,
      setItem: (k, v) => { sessionStored[k] = String(v); },
      removeItem: k => { delete sessionStored[k]; },
    },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '' },
    document: {
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      addEventListener() {},
    },
    setInterval: () => 0,
    clearInterval() {},
    setTimeout: () => 0,
    clearTimeout() {},
    fetch: async url => {
      if (String(url).includes('view=profile-stats')) {
        return makeResponse(200, profilePayload);
      }
      return makeResponse(200, {});
    },
    module: { exports: {} },
  };
  vm.createContext(context);
  preloadSharedModules(context);
  vm.runInContext(authJs, context);
  const authApi = context.module.exports;

  authApi.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: profilePayload.profile,
  });

  assert.equal(els['desk-profile-btn'].hidden, false);
  await authApi.loadProfileStats();

  assert.equal(els['profile-hero-name'].textContent, 'Alex Morgan');
  assert.equal(els['profile-playstyle-title'].textContent, 'Dual-Desk Ace');
  assert.equal(els['profile-today-actions'].textContent, '10');
  assert.equal(els['profile-goal-pct'].textContent, '40%');
  assert.equal(els['profile-badges-count'].textContent, '2 / 2 unlocked');
  assert.match(els['profile-top-tools'].innerHTML, /Pay Off Script &amp; Notation|Pay Off Script/);
  assert.match(els['profile-top-notations'].innerHTML, /PAY IN FULL/);
  assert.match(els['profile-fav-scripts'].innerHTML, /Take a Payment/);
  assert.match(els['profile-heatmap-grid'].innerHTML, /level-3/);

  // Timeframe switch updates rendered breakdown cleanly
  authApi.setProfileTimeframe('today');
  assert.match(els['profile-top-tools'].innerHTML, />6</);

  // Cute Welcome-Back Toast shows on fresh login, avoids duplicate without force, and dismisses cleanly
  authApi.showWelcomeBackToast(profilePayload.profile, { force: true });
  assert.equal(els['welcome-back-toast'].hidden, false);
  assert.match(els['welcome-back-title'].textContent, /Alex! Welcome back/);
  assert.equal(sessionStored['jp-workspace.welcome-shown.v1'], '1');

  authApi.hideWelcomeBackToast();
  assert.equal(els['welcome-back-toast'].hidden, true);

  // Non-forced call does not re-toast in same session
  authApi.showWelcomeBackToast(profilePayload.profile, { force: false });
  assert.equal(els['welcome-back-toast'].hidden, true);
});

test('POST /api/auth update-profile saves/clears nickname while preserving security state, and Testimonials + Online Now show nickname', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  const { createTestimonialsHandler } = await import('../api/testimonials.mjs');

  let storedPrefs = {
    security: { ipLockEnabled: true, activeSessionId: 'sess-123', trustedIpHash: 'hash-abc' },
    pinnedNoteIds: ['note-pay-in-full'],
  };

  const authHandler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-nick-1', email: 'nick@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-nick-1') && (!init.method || init.method === 'GET')) {
        return makeResponse(200, [{
          id: 'agent-nick-1',
          email: 'nick@example.com',
          display_name: 'Nicolas Realname',
          role: 'agent',
          status: 'active',
          avatar_key: 'owl',
          workspace_prefs: storedPrefs,
        }]);
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-nick-1') && init.method === 'PATCH') {
        const body = JSON.parse(init.body);
        storedPrefs = body.workspace_prefs;
        return makeResponse(200, [{
          id: 'agent-nick-1',
          email: 'nick@example.com',
          display_name: 'Nicolas Realname',
          role: 'agent',
          status: 'active',
          avatar_key: 'owl',
          workspace_prefs: storedPrefs,
        }]);
      }
      return makeResponse(404, {});
    },
  });

  // Invalid short nickname rejected
  const badRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'update-profile', nickname: 'X' },
  }), badRes);
  assert.equal(badRes.statusCode, 400);

  // Valid nickname saved while preserving hidden security prefs
  const saveRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'update-profile', nickname: '  Owl  Ace  ' },
  }), saveRes);
  assert.equal(saveRes.statusCode, 200);
  assert.equal(saveRes.json().user.displayName, 'Nicolas Realname');
  assert.equal(saveRes.json().user.nickname, 'Owl Ace');
  assert.equal(saveRes.json().user.publicName, 'Owl Ace');
  assert.equal(storedPrefs.security.trustedIpHash, 'hash-abc');
  assert.deepEqual(storedPrefs.pinnedNoteIds, ['note-pay-in-full']);

  // Testimonials prefers nickname publicly and falls back to display_name when cleared
  const testiHandler = createTestimonialsHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.includes('/rest/v1/testimonials')) {
        return makeResponse(200, [
          { id: 1, user_id: 'agent-nick-1', rating: 5, best_feature: 'Phone Desk - EPIC Notes', feedback: 'Super helpful workspace!', created_at: '2026-11-27T10:00:00Z' },
          { id: 2, user_id: 'agent-plain-2', rating: 5, best_feature: 'Five9 Chat Formatter', feedback: 'Fast formatting every shift.', created_at: '2026-11-27T09:00:00Z' },
        ]);
      }
      if (target.includes('/rest/v1/profiles')) {
        return makeResponse(200, [
          { id: 'agent-nick-1', display_name: 'Nicolas Realname', avatar_key: 'owl', workspace_prefs: storedPrefs },
          { id: 'agent-plain-2', display_name: 'Plain Agent', avatar_key: null, workspace_prefs: {} },
        ]);
      }
      return makeResponse(404, {});
    },
  });

  const testiRes = makeMockRes();
  await testiHandler(makeReq({ method: 'GET', headers: {} }), testiRes);
  assert.equal(testiRes.statusCode, 200);
  assert.equal(testiRes.json().testimonials[0].authorName, 'Owl Ace');
  assert.equal(testiRes.json().testimonials[1].authorName, 'Plain Agent');

  // Clearing nickname restores display_name fallback
  const clearRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'update-profile', nickname: '' },
  }), clearRes);
  assert.equal(clearRes.statusCode, 200);
  assert.equal(clearRes.json().user.nickname, null);
  assert.equal(clearRes.json().user.publicName, 'Nicolas Realname');
  assert.equal(storedPrefs.security.trustedIpHash, 'hash-abc');
});

test('GET /api/admin?view=user-stats enforces admin role, validates userId, and returns full user statistics + HTML hooks', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');

  const now = new Date().toISOString();
  const targetUserId = '22222222-2222-4222-8222-222222222222';
  const missingUserId = '99999999-9999-4999-8999-999999999999';
  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'admin-uid-1', email: 'admin@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.admin-uid-1')) {
        return makeResponse(200, [{
          id: 'admin-uid-1',
          email: 'admin@example.com',
          display_name: 'Admin Lead',
          role: 'admin',
          status: 'active',
        }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${missingUserId}`)) {
        return makeResponse(200, []);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${targetUserId}`)) {
        return makeResponse(200, [{
          id: targetUserId,
          email: 'target@example.com',
          display_name: 'Taylor Agent',
          role: 'agent',
          status: 'active',
          avatar_key: 'anime-kitsune',
          created_at: '2026-10-10T08:00:00Z',
          last_sign_in_at: now,
          workspace_prefs: { nickname: 'FoxAce', pinnedNoteIds: ['note-pay-in-full'] },
        }]);
      }
      if (target.includes(`/rest/v1/tool_usage_events?user_id=eq.${targetUserId}`)) {
        return makeResponse(200, [
          { event_type: 'tool_use', desk: 'chat', tool_key: 'pay-off', note_id: null, created_at: now },
          { event_type: 'note_use', desk: 'phone', tool_key: 'epic-notes', note_id: 'note-pay-in-full', created_at: now },
        ]);
      }
      if (target.includes(`/rest/v1/tool_usage_events?user_id=eq.${missingUserId}`)) {
        return makeResponse(200, []);
      }
      return makeResponse(404, {});
    },
  });

  // Non-admin rejected (403)
  const nonAdminHandler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent-1', email: 'a@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{ id: 'agent-1', email: 'a@example.com', display_name: 'Agent', role: 'agent', status: 'active' }]);
      }
      return makeResponse(404, {});
    },
  });
  const forbiddenRes = makeMockRes();
  await nonAdminHandler(makeReq({
    method: 'GET',
    url: `/api/admin?view=user-stats&userId=${targetUserId}`,
    headers: { cookie: 'jpw_at=valid-agent' },
  }), forbiddenRes);
  assert.equal(forbiddenRes.statusCode, 403);

  // Invalid userId returns 400
  const badRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/admin?view=user-stats&userId=bad',
    headers: { cookie: 'jpw_at=valid-admin' },
  }), badRes);
  assert.equal(badRes.statusCode, 400);

  // Unknown userId returns 404
  const missingRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: `/api/admin?view=user-stats&userId=${missingUserId}`,
    headers: { cookie: 'jpw_at=valid-admin' },
  }), missingRes);
  assert.equal(missingRes.statusCode, 404);

  // Valid admin request returns complete per-user breakdown
  const okRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: `/api/admin?view=user-stats&userId=${targetUserId}`,
    headers: { cookie: 'jpw_at=valid-admin' },
  }), okRes);
  assert.equal(okRes.statusCode, 200);
  const body = okRes.json();
  assert.equal(body.ok, true);
  assert.equal(body.profile.displayName, 'Taylor Agent');
  assert.equal(body.profile.nickname, 'FoxAce');
  assert.equal(body.summary.totalAllTimeUses, 2);
  assert.equal(body.summary.totalNoteCopies, 1);
  assert.equal(body.windows.all.chatUses, 1);
  assert.equal(body.windows.all.phoneUses, 1);
  assert.equal(body.windows.all.topNotations[0].noteId, 'note-pay-in-full');

  // Verify Admin Stats modal markup exists in index.html
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  for (const id of [
    'admin-user-stats-modal',
    'admin-ustats-avatar',
    'admin-ustats-name',
    'admin-ustats-kpis',
    'admin-ustats-heatmap',
    'admin-ustats-tools',
    'admin-ustats-notations',
    'admin-ustats-badges',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `Missing #${id} in index.html`);
  }
});

test('Frontend Admin User Stats modal opens, loads user stats, and switches timeframe windows', async () => {
  const repoRoot = path.resolve(__dirname, '..');
  const authJs = fs.readFileSync(path.join(repoRoot, 'auth-admin.js'), 'utf8');

  const els = {};
  const makeEl = id => {
    const classes = new Set();
    const attrs = {};
    return {
      id,
      value: '',
      hidden: id === 'admin-user-stats-modal' || id === 'admin-ustats-playstyle',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        contains: c => classes.has(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      addEventListener() {},
      querySelectorAll: () => [],
      querySelector: () => null,
      focus() {},
      contains: () => false,
    };
  };

  [
    'admin-user-stats-modal', 'admin-ustats-avatar', 'admin-ustats-name', 'admin-ustats-meta',
    'admin-ustats-playstyle', 'admin-ustats-status', 'admin-ustats-tabs', 'admin-ustats-kpis',
    'admin-ustats-heatmap', 'admin-ustats-desk-split', 'admin-ustats-tools',
    'admin-ustats-notations', 'admin-ustats-badges-count', 'admin-ustats-badges',
    'admin-ustats-close', 'topbar-login-btn', 'topbar-account-wrap', 'auth-checking-shell', 'auth-split-shell',
  ].forEach(id => { els[id] = makeEl(id); });

  const mockPayload = {
    ok: true,
    profile: {
      id: 'target-agent-1',
      displayName: 'Taylor Agent',
      nickname: 'FoxAce',
      email: 'target@example.com',
      avatarKey: 'anime-kitsune',
      createdAt: '2026-10-10T08:00:00Z',
    },
    summary: { activeDays: 4, currentStreak: 2, bestStreak: 4, totalAllTimeUses: 28, totalNoteCopies: 11, memberSince: '2026-10-10T08:00:00Z' },
    windows: {
      today: { totalUses: 3, noteCopies: 1, chatUses: 2, phoneUses: 1, referenceUses: 0, topTools: [{ toolKey: 'pif-quote', count: 2 }], topNotations: [{ noteId: 'note-pay-in-full', count: 1 }] },
      '7d': { totalUses: 10, noteCopies: 4, chatUses: 6, phoneUses: 4, referenceUses: 0, topTools: [{ toolKey: 'pay-off', count: 6 }], topNotations: [{ noteId: 'note-pay-in-full', count: 4 }] },
      '30d': { totalUses: 28, noteCopies: 11, chatUses: 17, phoneUses: 11, referenceUses: 0, topTools: [{ toolKey: 'pay-off', count: 17 }], topNotations: [{ noteId: 'note-pay-in-full', count: 11 }] },
      all: { totalUses: 28, noteCopies: 11, chatUses: 17, phoneUses: 11, referenceUses: 0, topTools: [{ toolKey: 'pay-off', count: 17 }], topNotations: [{ noteId: 'note-pay-in-full', count: 11 }] },
    },
    heatmap: Array.from({ length: 30 }, () => ({ date: '2026-11-27', count: 2, level: 1 })),
    playstyle: { title: 'Dual-Desk Ace', subtitle: 'Equally sharp on Chat Desk and Phone Desk.' },
    badges: [{ id: 'getting-started', title: 'Getting Started', description: '10 actions', unlocked: true, progressText: '10 / 10' }],
  };

  const context = {
    console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
    availableEpicNotes: [{ id: 'note-pay-in-full', title: 'PAY IN FULL' }],
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '' },
    document: {
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      addEventListener() {},
    },
    setInterval: () => 0,
    clearInterval() {},
    setTimeout: () => 0,
    clearTimeout() {},
    fetch: async url => {
      if (String(url).includes('/api/admin?view=user-stats&userId=target-agent-1')) {
        return makeResponse(200, mockPayload);
      }
      return makeResponse(200, {});
    },
    module: { exports: {} },
  };
  vm.createContext(context);
  preloadSharedModules(context);
  vm.runInContext(authJs, context);
  const authApi = context.module.exports;

  authApi.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: { id: 'admin-1', displayName: 'Admin', email: 'admin@example.com', role: 'admin' },
  });

  await authApi.openAdminUserStatsModal('target-agent-1');
  assert.equal(els['admin-user-stats-modal'].hidden, false);
  assert.equal(els['admin-ustats-name'].textContent, 'Taylor Agent Statistics');
  assert.match(els['admin-ustats-meta'].textContent, /Public: FoxAce/);
  assert.equal(els['admin-ustats-playstyle'].textContent, 'Dual-Desk Ace');
  assert.match(els['admin-ustats-tools'].innerHTML, />17</);
  assert.match(els['admin-ustats-notations'].innerHTML, /PAY IN FULL/);

  authApi.setAdminUserStatsWindow('today');
  assert.match(els['admin-ustats-tools'].innerHTML, /PIF Quote Calculator/);
  assert.match(els['admin-ustats-tools'].innerHTML, />2</);

  authApi.closeAdminUserStatsModal();
  assert.equal(els['admin-user-stats-modal'].hidden, true);
});

test('POST /api/auth update-profile falls back to workspace_prefs.avatarKey when Postgres check constraint rejects new avatars', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  const { resolveProfileAvatarKey } = await import('../api/_supabase.mjs');

  let currentRow = {
    id: 'agent-av-1',
    email: 'av@example.com',
    display_name: 'Riley Agent',
    role: 'agent',
    status: 'active',
    avatar_key: 'fox',
    workspace_prefs: {
      security: { ipLockEnabled: true, activeSessionId: 'sess-av-1', trustedIpHash: 'hash-av' },
    },
  };

  const handler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-av-1', email: 'av@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-av-1') && (!init.method || init.method === 'GET')) {
        return makeResponse(200, [currentRow]);
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-av-1') && init.method === 'PATCH') {
        const body = JSON.parse(init.body || '{}');
        if (Object.hasOwn(body, 'avatar_key') && body.avatar_key === 'anime-kitsune') {
          return makeResponse(400, {
            code: '23514',
            message: 'new row for relation "profiles" violates check constraint "profiles_avatar_key_check"',
          });
        }
        currentRow = {
          ...currentRow,
          ...(Object.hasOwn(body, 'avatar_key') ? { avatar_key: body.avatar_key } : {}),
          ...(Object.hasOwn(body, 'workspace_prefs') ? { workspace_prefs: body.workspace_prefs } : {}),
        };
        return makeResponse(200, [currentRow]);
      }
      return makeResponse(404, {});
    },
  });

  // Save new avatar hits 23514 constraint -> falls back to workspace_prefs.avatarKey while preserving security
  const saveRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'update-profile', avatarKey: 'anime-kitsune' },
  }), saveRes);

  assert.equal(saveRes.statusCode, 200);
  assert.equal(saveRes.json().user.avatarKey, 'anime-kitsune');
  assert.equal(currentRow.workspace_prefs.avatarKey, 'anime-kitsune');
  assert.equal(currentRow.workspace_prefs.security.trustedIpHash, 'hash-av');
  assert.equal(resolveProfileAvatarKey(currentRow), 'anime-kitsune');

  // Resetting to initials clears workspace_prefs.avatarKey as well as avatar_key
  const resetRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'update-profile', avatarKey: null },
  }), resetRes);

  assert.equal(resetRes.statusCode, 200);
  assert.equal(resetRes.json().user.avatarKey, null);
  assert.equal(currentRow.workspace_prefs.avatarKey, null);
  assert.equal(currentRow.workspace_prefs.security.trustedIpHash, 'hash-av');

  // Migration file exists and expands profiles_avatar_key_check
  const migPath = path.resolve(__dirname, '..', 'supabase', 'migrations', '20261127000001_expand_profile_avatars.sql');
  const migSql = fs.readFileSync(migPath, 'utf8');
  assert.match(migSql, /drop constraint if exists profiles_avatar_key_check/i);
  assert.match(migSql, /add constraint profiles_avatar_key_check/i);
});

test('Registration UI removes email box and uses public nickname field', () => {
  const htmlPath = path.resolve(__dirname, '..', 'index.html');
  const html = fs.readFileSync(htmlPath, 'utf8');

  assert.doesNotMatch(html, /id="auth-reg-email"/);
  assert.match(html, /id="auth-reg-nickname"/);
  assert.match(html, /Nickname\s*<span class="auth-label-note">\(This will be shown publicly\)<\/span>/);
  assert.match(html, /<label for="auth-login-email">Nickname or Email<\/label>/);
});

test('POST /api/auth supports nickname-only registration, duplicate check, and nickname sign-in', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  const { deriveSyntheticEmailFromNickname, SYNTHETIC_EMAIL_DOMAIN } = await import('../api/_supabase.mjs');

  const expectedEmail = deriveSyntheticEmailFromNickname('AlexM');
  assert.equal(expectedEmail, `alexm@${SYNTHETIC_EMAIL_DOMAIN}`);

  const profiles = [
    {
      id: 'admin-1',
      email: 'admin@example.com',
      display_name: 'JP Admin',
      role: 'admin',
      status: 'active',
      workspace_prefs: {},
    },
  ];
  let inviteRedeemed = false;
  let lastAuthTokenEmail = null;

  const handler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      const method = String(init.method || 'GET').toUpperCase();

      if (target.includes('/rest/v1/profiles?role=eq.admin')) {
        return makeResponse(200, [{ id: 'admin-1' }]);
      }
      if (target.includes('/rest/v1/profiles?email=eq.')) {
        const match = profiles.find(p => target.includes(`email=eq.${encodeURIComponent(p.email)}`));
        return makeResponse(200, match ? [{ id: match.id }] : []);
      }
      if (target.includes('/rest/v1/profiles?workspace_prefs->>nickname=ilike.')) {
        const match = profiles.find(p =>
          p.workspace_prefs?.nickname
          && target.toLowerCase().includes(encodeURIComponent(p.workspace_prefs.nickname).toLowerCase())
        );
        return makeResponse(200, match ? [{ id: match.id }] : []);
      }
      if (target.includes('/rest/v1/profiles?') && target.includes('or=')) {
        const match = profiles.find(p =>
          p.email === expectedEmail
          || String(p.workspace_prefs?.nickname || '').toLowerCase() === 'alexm'
        );
        return makeResponse(200, match ? [{ email: match.email }] : []);
      }
      if (target.includes('/rest/v1/invite_codes?code=eq.') && method === 'PATCH') {
        if (inviteRedeemed) return makeResponse(200, []);
        inviteRedeemed = true;
        return makeResponse(200, [{ id: 91, code: 'JPW-NICK-TEST-2345', status: 'used' }]);
      }
      if (target.includes('/rest/v1/invite_codes?id=eq.91') && method === 'PATCH') {
        return makeResponse(200, [{ id: 91, status: 'used' }]);
      }
      if (target.endsWith('/auth/v1/admin/users') && method === 'POST') {
        const body = JSON.parse(init.body || '{}');
        return makeResponse(200, { id: 'agent-nick-1', email: body.email });
      }
      if (target.endsWith('/rest/v1/profiles') && method === 'POST') {
        const body = JSON.parse(init.body || '{}');
        const created = {
          ...body,
          created_at: '2026-11-27T12:00:00.000Z',
        };
        profiles.push(created);
        return makeResponse(201, [created]);
      }
      if (target.includes('/rest/v1/invite_codes?id=eq.inv-1') && method === 'PATCH') {
        inviteRedeemed = true;
        return makeResponse(200, [{ id: 'inv-1', status: 'used' }]);
      }
      if (target.includes('/auth/v1/token?grant_type=password') && method === 'POST') {
        const body = JSON.parse(init.body || '{}');
        lastAuthTokenEmail = body.email;
        return makeResponse(200, {
          access_token: 'tok-nick-1',
          refresh_token: 'ref-nick-1',
          expires_in: 3600,
          user: { id: 'agent-nick-1', email: body.email },
        });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-nick-1') && method === 'GET') {
        const found = profiles.find(p => p.id === 'agent-nick-1');
        return makeResponse(200, found ? [found] : []);
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-nick-1') && method === 'PATCH') {
        const body = JSON.parse(init.body || '{}');
        const idx = profiles.findIndex(p => p.id === 'agent-nick-1');
        if (idx >= 0) {
          profiles[idx] = { ...profiles[idx], ...body };
          return makeResponse(200, [profiles[idx]]);
        }
        return makeResponse(200, []);
      }
      return makeResponse(404, {});
    },
  });

  // 1. Register with nickname and no email
  const regRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: {
      action: 'register',
      inviteCode: 'JPW-NICK-TEST-2345',
      displayName: 'Alex Morgan',
      nickname: 'AlexM',
      password: 'Password123!',
    },
  }), regRes);

  assert.equal(regRes.statusCode, 201);
  const regBody = regRes.json();
  assert.equal(regBody.authenticated, true);
  assert.equal(regBody.user.nickname, 'AlexM');
  assert.equal(regBody.user.publicName, 'AlexM');
  assert.equal(regBody.user.email, expectedEmail);
  assert.equal(lastAuthTokenEmail, expectedEmail);

  // 2. Duplicate nickname is rejected with 409
  const dupRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: {
      action: 'register',
      inviteCode: 'JPW-NICK-TEST-6789',
      displayName: 'Another Alex',
      nickname: 'AlexM',
      password: 'Password123!',
    },
  }), dupRes);
  assert.equal(dupRes.statusCode, 409);

  // 3. Sign in using nickname as identifier
  lastAuthTokenEmail = null;
  const loginRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: {
      action: 'login',
      identifier: 'AlexM',
      password: 'Password123!',
    },
  }), loginRes);

  assert.equal(loginRes.statusCode, 200);
  const loginBody = loginRes.json();
  assert.equal(loginBody.authenticated, true);
  assert.equal(loginBody.user.nickname, 'AlexM');
  assert.equal(loginBody.user.publicName, 'AlexM');
  assert.equal(lastAuthTokenEmail, expectedEmail);
});

test('Admin can categorize users as Chat Agent or Phone Agent and highlight it on profiles', async () => {
  const { createAdminHandler } = await import('../api/admin.mjs');
  const { sanitizeProfile } = await import('../api/_supabase.mjs');

  const agentId = '11111111-1111-4111-8111-111111111111';
  let agentRow = {
    id: agentId,
    email: 'agent@example.com',
    display_name: 'Jordan Agent',
    role: 'agent',
    status: 'active',
    avatar_key: 'fox',
    workspace_prefs: { nickname: 'Jordy' },
    created_at: '2026-11-20T00:00:00.000Z',
  };

  const handler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      const method = String(init.method || 'GET').toUpperCase();
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'admin-1', email: 'admin@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.admin-1')) {
        return makeResponse(200, [{
          id: 'admin-1',
          email: 'admin@example.com',
          display_name: 'JP Admin',
          role: 'admin',
          status: 'active',
          workspace_prefs: {},
        }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${agentId}`) && method === 'GET') {
        return makeResponse(200, [agentRow]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${agentId}`) && method === 'PATCH') {
        const body = JSON.parse(init.body || '{}');
        agentRow = {
          ...agentRow,
          ...(body.display_name ? { display_name: body.display_name } : {}),
          ...(body.role ? { role: body.role } : {}),
          ...(body.workspace_prefs ? { workspace_prefs: body.workspace_prefs } : {}),
        };
        return makeResponse(200, [agentRow]);
      }
      if (target.includes(`/auth/v1/admin/users/${agentId}`)) {
        return makeResponse(200, { id: agentId });
      }
      return makeResponse(404, {});
    },
  });

  // Categorize as Chat Agent
  const chatRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-edit-user', userId: agentId, displayName: 'Jordan Agent', role: 'agent', agentType: 'chat' },
  }), chatRes);

  assert.equal(chatRes.statusCode, 200);
  assert.equal(chatRes.json().user.agentType, 'chat');
  assert.equal(agentRow.workspace_prefs.agentType, 'chat');
  assert.equal(agentRow.workspace_prefs.nickname, 'Jordy');

  // Switch to Phone Agent
  const phoneRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-admin' },
    body: { action: 'admin-edit-user', userId: agentId, displayName: 'Jordan Agent', role: 'agent', agentType: 'phone' },
  }), phoneRes);

  assert.equal(phoneRes.statusCode, 200);
  assert.equal(phoneRes.json().user.agentType, 'phone');
  assert.equal(sanitizeProfile(agentRow).agentType, 'phone');

  // Verify HTML controls exist
  const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /id="admin-manage-agent-type"/);
  assert.match(html, /id="profile-hero-agent-type"/);
});

test('Testimonials allow toggling Nickname vs Full Name and inline Full Name/Nickname edits', async () => {
  const { createTestimonialsHandler } = await import('../api/testimonials.mjs');

  let userProfile = {
    id: 'agent-rev-1',
    email: 'rev@example.com',
    display_name: 'Sam Rivera',
    role: 'agent',
    status: 'active',
    avatar_key: 'owl',
    workspace_prefs: { agentType: 'chat' },
  };
  let savedRow = {
    id: 42,
    user_id: 'agent-rev-1',
    rating: 5,
    best_feature: 'Five9 Chat Formatter',
    feedback: 'Super clean workflow for daily Five9 chats.',
    created_at: '2026-11-27T10:00:00.000Z',
  };

  const handler = createTestimonialsHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      const method = String(init.method || 'GET').toUpperCase();
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-rev-1', email: 'rev@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-rev-1') && method === 'GET') {
        return makeResponse(200, [userProfile]);
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-rev-1') && method === 'PATCH') {
        const body = JSON.parse(init.body || '{}');
        userProfile = {
          ...userProfile,
          ...(body.display_name ? { display_name: body.display_name } : {}),
          ...(body.workspace_prefs ? { workspace_prefs: body.workspace_prefs } : {}),
        };
        return makeResponse(200, [userProfile]);
      }
      if (target.includes('/rest/v1/testimonials?user_id=eq.agent-rev-1') && method === 'PATCH') {
        const body = JSON.parse(init.body || '{}');
        savedRow = { ...savedRow, ...body };
        return makeResponse(200, [savedRow]);
      }
      return makeResponse(404, {});
    },
  });

  // 1. User sets a nickname for the first time & chooses nickname mode
  const nickRes = makeMockRes();
  await handler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: {
      rating: 5,
      bestFeature: 'Five9 Chat Formatter',
      feedback: 'Updated review with my new nickname!',
      reviewNameMode: 'nickname',
      nickname: 'SammyR',
    },
  }), nickRes);

  assert.equal(nickRes.statusCode, 200);
  assert.equal(nickRes.json().testimonial.authorName, 'SammyR');
  assert.equal(nickRes.json().testimonial.authorAgentType, 'chat');
  assert.equal(nickRes.json().user.nickname, 'SammyR');

  // 2. User edits their full name and switches to Show Full Name on review
  const fullRes = makeMockRes();
  await handler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: {
      rating: 5,
      bestFeature: 'Five9 Chat Formatter',
      feedback: 'Now showing my updated full name on my review.',
      reviewNameMode: 'full_name',
      displayName: 'Samuel Rivera',
    },
  }), fullRes);

  assert.equal(fullRes.statusCode, 200);
  assert.equal(fullRes.json().testimonial.authorName, 'Samuel Rivera');
  assert.equal(fullRes.json().testimonial.reviewNameMode, 'full_name');
  assert.equal(fullRes.json().user.displayName, 'Samuel Rivera');
});

test('Signed-in users can browse team directory and view another teammate profile with private identity restricted to Admins', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');

  const selfId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const teammateId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const adminId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
  const targetSelections = [];
  let targetHasIdentity = true;
  let targetHasNickname = true;

  const handler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        const isAdminToken = init.headers.Authorization === 'Bearer valid-admin';
        return makeResponse(200, { id: isAdminToken ? adminId : selfId, role: 'admin' });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${selfId}`)) {
        return makeResponse(200, [{
          id: selfId,
          email: 'self@example.com',
          display_name: 'Self Agent',
          role: 'agent',
          status: 'active',
          workspace_prefs: { nickname: 'Selfie', agentType: 'chat' },
          created_at: '2026-11-10T00:00:00.000Z',
        }]);
      }
      if (target.includes('/rest/v1/profiles?id=eq.' + adminId)) {
        return makeResponse(200, [{ id: adminId, role: 'admin', status: 'active' }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${teammateId}`)) {
        targetSelections.push(new URL(target).searchParams.get('select').split(','));
        return makeResponse(200, [{
          id: teammateId,
          email: targetHasIdentity ? 'private.teammate@example.com' : undefined,
          display_name: targetHasIdentity ? 'Taylor Phone' : undefined,
          role: 'agent',
          status: 'active',
          avatar_key: 'cat',
          workspace_prefs: {
            ...(targetHasNickname ? { nickname: 'TayP' } : {}),
            ...(targetHasIdentity ? { agentType: 'phone' } : {}),
          },
          created_at: '2026-11-05T00:00:00.000Z',
        }]);
      }
      if (target.includes('/rest/v1/profiles?status=eq.active')) {
        return makeResponse(200, [
          {
            id: selfId,
            display_name: 'Self Agent',
            role: 'agent',
            status: 'active',
            workspace_prefs: { nickname: 'Selfie', agentType: 'chat' },
            created_at: '2026-11-10T00:00:00.000Z',
          },
          {
            id: teammateId,
            display_name: 'Taylor Phone',
            role: 'agent',
            status: 'active',
            avatar_key: 'cat',
            workspace_prefs: { nickname: 'TayP', agentType: 'phone' },
            created_at: '2026-11-05T00:00:00.000Z',
          },
        ]);
      }
      if (target.includes(`/rest/v1/tool_usage_events?user_id=eq.${teammateId}`)) {
        return makeResponse(200, [
          { event_type: 'note_use', desk: 'phone', tool_key: 'epic-notes', note_id: 'pay-in-full', created_at: '2026-11-27T12:00:00.000Z' },
          { event_type: 'tool_use', desk: 'phone', tool_key: 'payroll-deposits', note_id: null, created_at: '2026-11-27T11:00:00.000Z' },
        ]);
      }
      if (target.includes('/rest/v1/tool_usage_events?user_id=eq.' + selfId)) return makeResponse(200, []);
      return makeResponse(404, {});
    },
  });

  // 1. Team directory returns active members without email
  const dirRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/auth?view=team-directory',
    headers: { cookie: 'jpw_at=valid-self' },
  }), dirRes);

  assert.equal(dirRes.statusCode, 200);
  const dirBody = dirRes.json();
  assert.equal(dirBody.members.length, 2);
  assert.equal(dirBody.members[1].publicName, 'TayP');
  assert.equal(dirBody.members[1].agentType, 'phone');
  assert.equal(dirBody.members[1].email, undefined);

  // 2. Teammate profile stats returns Phone Agent badge + stats, hides private email
  const statsRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: `/api/auth?view=profile-stats&userId=${teammateId}`,
    headers: { cookie: 'jpw_at=valid-self' },
  }), statsRes);

  assert.equal(statsRes.statusCode, 200);
  const statsBody = statsRes.json();
  assert.equal(statsBody.isOwnProfile, false);
  assert.equal(statsBody.profile.publicName, 'TayP');
  assert.equal(statsBody.profile.agentType, 'phone');
  assert.equal(Object.hasOwn(statsBody.profile, 'email'), false);
  assert.equal(Object.hasOwn(statsBody.profile, 'displayName'), false);
  assert.equal(Object.hasOwn(statsBody, 'adminIdentity'), false);
  assert.doesNotMatch(statsRes.bodyText, /Taylor Phone|private\.teammate@example\.com/);
  assert.equal(targetSelections[0].includes('email'), false);
  assert.equal(targetSelections[0].includes('display_name'), false);
  assert.equal(statsBody.summary.totalAllTimeUses, 2);
  assert.equal(statsBody.summary.totalNoteCopies, 1);

  const getProfile = async (userId, cookie) => {
    const res = makeMockRes();
    const url = '/api/auth?view=profile-stats&userId=' + userId + '&role=admin&includeIdentity=true';
    await handler(makeReq({ url, headers: cookie ? { cookie: 'jpw_at=' + cookie } : {} }), res);
    return res;
  };

  const anonymous = await getProfile(teammateId);
  assert.equal(anonymous.statusCode, 401);
  assert.doesNotMatch(anonymous.bodyText, /adminIdentity|Taylor Phone|private\.teammate@example\.com/);
  const regular = await getProfile(teammateId, 'valid-self');
  assert.equal(regular.statusCode, 200);
  assert.doesNotMatch(regular.bodyText, /adminIdentity|Taylor Phone|private\.teammate@example\.com/);

  const admin = await getProfile(teammateId, 'valid-admin');
  assert.equal(admin.statusCode, 200);
  assert.equal(admin.headers.get('cache-control'), 'no-store');
  assert.equal(admin.json().profile.publicName, 'TayP');
  assert.equal(admin.json().profile.displayName, undefined);
  assert.deepEqual(admin.json().adminIdentity, {
    displayName: 'Taylor Phone', email: 'private.teammate@example.com', role: 'agent', agentType: 'phone',
  });
  assert.ok(targetSelections.at(-1).includes('email'));

  const own = await getProfile(selfId, 'valid-self');
  assert.equal(own.statusCode, 200);
  assert.equal(own.json().isOwnProfile, true);
  assert.equal(own.json().profile.displayName, 'Self Agent');
  assert.equal(own.json().profile.email, 'self@example.com');
  assert.equal(own.json().adminIdentity, undefined);

  targetHasNickname = false;
  const noNickname = await getProfile(teammateId, 'valid-self');
  assert.equal(noNickname.json().profile.publicName, 'Workspace User');
  assert.doesNotMatch(noNickname.bodyText, /Taylor Phone|private\.teammate@example\.com/);

  targetHasIdentity = false;
  const missing = await getProfile(teammateId, 'valid-admin');
  assert.equal(missing.json().profile.publicName, 'Workspace User');
  assert.deepEqual(missing.json().adminIdentity, { role: 'agent' });

  // Dedicated teammate profile markup and unchanged public controls.
  const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
  assert.doesNotMatch(html, /id="profile-team-directory"/);
  assert.match(html, /id="memberprofileview"/);
  assert.match(html, /id="member-agent-identity"[^>]*\bhidden\b/);
  assert.match(html, /id="member-hero-agent-type"/);
  assert.match(html, /id="online-user-context-menu"/);
  assert.match(html, /id="online-context-view-profile"/);
});

test('POST /api/ai-assist routes each writing tool to its optimal 7api.st model and masks banking, last-4 SSN, names, and phones', async () => {
  const { createAiAssistHandler, redactSensitivePii, MODE_MODEL_MAP } = await import('../api/ai-assist.mjs');
  const seenModels = [];
  let lastSentUserMsg = '';

  const handler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-7api-key' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: 'agent-1', email: 'agent@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{
          id: 'agent-1',
          email: 'agent@example.com',
          display_name: 'Agent One',
          role: 'agent',
          status: 'active',
          workspace_prefs: {},
        }]);
      }
      if (target === 'https://7api.st/v1/chat/completions') {
        const parsed = JSON.parse(init.body || '{}');
        seenModels.push(parsed.model);
        lastSentUserMsg = parsed.messages?.[1]?.content || '';
        return makeResponse(200, {
          choices: [{ message: { content: 'Your payment has been scheduled.' } }],
        });
      }
      return makeResponse(404, {});
    },
  });

  // Verify per-tool routing (grammar -> glm-5.3-flash, professional -> gpt-6-luna, humanize -> gpt-6-sol)
  for (const mode of ['grammar', 'professional', 'paraphrase', 'humanize', 'tone']) {
    const res = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
      body: {
        action: 'grammar',
        mode,
        model: 'auto',
        text: 'Hi John Smith, your checking ending in 4321 and last 4 of social 6789 were verified on 555-234-5678.',
      },
    }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().model, MODE_MODEL_MAP[mode]);
  }

  assert.deepEqual(seenModels, ['glm-5.3-flash', 'gpt-6-luna', 'gpt-6-sol', 'gpt-6-sol', 'glm-5.3-flash']);
  assert.doesNotMatch(lastSentUserMsg, /John Smith/);
  assert.doesNotMatch(lastSentUserMsg, /4321/);
  assert.doesNotMatch(lastSentUserMsg, /6789/);
  assert.doesNotMatch(lastSentUserMsg, /555-234-5678/);

  // Direct PII redaction check
  const redacted = redactSensitivePii('Customer: Jane Doe, SSN ending in 9876, routing 021000021, account ending in 5544, call 800-555-0199.');
  assert.match(redacted, /\[NAME\]/);
  assert.match(redacted, /\[SSN_LAST4\]/);
  assert.match(redacted, /\[BANK_INFO\]/);
  assert.match(redacted, /\[PHONE\]/);
  assert.doesNotMatch(redacted, /Jane Doe|9876|021000021|5544|800-555-0199/);

  // Verify UI has new tools, Auto-Check toggle, and NO user-facing model selector
  const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
  assert.match(html, /data-grammar-mode="paraphrase"/);
  assert.match(html, /data-grammar-mode="humanize"/);
  assert.match(html, /data-grammar-mode="tone"/);
  assert.match(html, /id="grammar-autocheck-toggle"/);
  assert.doesNotMatch(html, /id="grammar-model-select"/);

  // Verify client model override is ignored AND fallback triggers when primary model fails
  const fallbackSeen = [];
  const fbHandler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-7api-key' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent-1', email: 'agent@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{ id: 'agent-1', email: 'agent@example.com', display_name: 'Agent One', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      if (target === 'https://7api.st/v1/chat/completions') {
        const parsed = JSON.parse(init.body || '{}');
        fallbackSeen.push(parsed.model);
        if (parsed.model === 'glm-5.3-flash') return makeResponse(502, { error: { message: 'upstream error' } });
        return makeResponse(200, { choices: [{ message: { content: 'Recovered via fallback.' } }] });
      }
      return makeResponse(404, {});
    },
  });
  const fbRes = makeMockRes();
  await fbHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'grammar', mode: 'grammar', model: 'gpt-5.6-sol', text: 'hello world test' },
  }), fbRes);
  assert.equal(fbRes.statusCode, 200);
  assert.deepEqual(fallbackSeen, ['glm-5.3-flash', 'gpt-6-luna']);
  assert.equal(fbRes.json().model, 'gpt-6-luna');
  assert.equal(fbRes.json().fallback, true);

  // Verify Five9 Chat Formatter preserves "Chat closed due to customer inactivity." and tracks chat-ai-summary for Admin stats
  const appSrc = fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8');
  assert.match(appSrc, /Chat \(\?:terminated\|closed\|ended\)/);
  assert.match(appSrc, /trackCopy\('chat-ai-summary'/);
  const authAdminSrc = fs.readFileSync(path.resolve(__dirname, '..', 'auth-admin.js'), 'utf8');
  assert.match(authAdminSrc, /'chat-ai-summary':\s*\{\s*label:\s*'Five9 AI Summary'/);

  // Verify AI outputs strip em-dashes/en-dashes cleanly and humanizer ruleset is integrated
  const { stripAiDashes } = await import('../api/ai-assist.mjs');
  assert.equal(stripAiDashes('Thank you \u2014 we appreciate it \u2013 truly.'), 'Thank you, we appreciate it, truly.');
  const aiAssistSrc = fs.readFileSync(path.resolve(__dirname, '..', 'api', 'ai-assist.mjs'), 'utf8');
  assert.match(aiAssistSrc, /function buildHumanizerSystemPrompt\(\)/);
  assert.match(aiAssistSrc, /removing signs of AI-generated writing/i);
  assert.match(aiAssistSrc, /ONE professional, well-structured plain-text paragraph/i);
  assert.match(aiAssistSrc, /refer to the agent strictly in first person as "I"/i);
  assert.match(aiAssistSrc, /Exclude all identity verification procedures/i);
});


test('POST /api/ai-assist scratchpad-note masks PII, routes to fast glm-5.3-flash, expands shorthand glossary, strips dashes, and supports local fallback', async () => {
  const { createAiAssistHandler } = await import('../api/ai-assist.mjs');
  let sentPayload = null;
  const handler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-7api-key' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent-1', email: 'agent@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{ id: 'agent-1', email: 'agent@example.com', display_name: 'Agent One', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      if (target === 'https://7api.st/v1/chat/completions') {
        sentPayload = JSON.parse(init.body || '{}');
        return makeResponse(200, {
          choices: [{ message: { content: 'The customer called in about the Friday payment of $145 \u2014 I confirmed the new skip date of 12/06.' } }],
        });
      }
      return makeResponse(404, {});
    },
  });

  const res = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: {
      action: 'scratchpad-note',
      text: 'Customer: Jane Doe, SSN ending in 4321, CCI abt BAL $145, wants skip 3 BD, esig LA, CUHU',
    },
  }), res);

  assert.equal(res.statusCode, 200);
  assert.equal(sentPayload.model, 'glm-5.3-flash');
  assert.match(sentPayload.messages[0].content, /Cx = Customer/);
  assert.match(sentPayload.messages[0].content, /CUHU = Customer Hung Up/);
  assert.match(sentPayload.messages[0].content, /CCI = Customer Called In/);
  assert.match(sentPayload.messages[0].content, /Acc = Account \(checking account\)/);
  assert.doesNotMatch(sentPayload.messages[1].content, /Jane Doe|4321/);
  assert.match(res.json().note, /\$145/);
  assert.match(res.json().note, /12\/06/);
  assert.doesNotMatch(res.json().note, /[\u2014\u2013]/);

  // Local fallback when API key is not configured
  const fbHandler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: '', RAUNAI_API_KEY: '' },
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent-1', email: 'agent@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{ id: 'agent-1', email: 'agent@example.com', display_name: 'Agent One', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      return makeResponse(404, {});
    },
  });
  const fbRes = makeMockRes();
  await fbHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'scratchpad-note', text: 'skip payment $145 on 12/06/2026' },
  }), fbRes);
  assert.equal(fbRes.statusCode, 200);
  assert.equal(fbRes.json().fallback, true);
  assert.match(fbRes.json().note, /Skip Payment/);
  assert.match(fbRes.json().note, /\$145/);
});

test('POST /api/ai-assist chat-summary defaults to fast gpt-5.6-sol, falls back to gpt-6-sol, and streams SSE deltas', async () => {
  const { createAiAssistHandler, SUMMARY_MODEL, SUMMARY_FALLBACK_MODEL } = await import('../api/ai-assist.mjs');
  assert.equal(SUMMARY_MODEL, 'gpt-5.6-sol');
  assert.equal(SUMMARY_FALLBACK_MODEL, 'gpt-6-sol');

  const seenModels = [];
  let failPrimary = false;
  const handler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-7api-key' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent-1', email: 'agent@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.agent-1')) {
        return makeResponse(200, [{ id: 'agent-1', email: 'agent@example.com', display_name: 'Agent One', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      if (target === 'https://7api.st/v1/chat/completions') {
        const parsed = JSON.parse(init.body || '{}');
        seenModels.push({ model: parsed.model, reasoningEffort: parsed.reasoning_effort, maxTokens: parsed.max_tokens, stream: Boolean(parsed.stream) });
        if (failPrimary && parsed.model === 'gpt-5.6-sol') {
          return makeResponse(502, { error: { message: 'primary unavailable' } });
        }
        if (parsed.stream) {
          const encoder = new TextEncoder();
          const chunks = [
            encoder.encode('data: {"choices":[{"delta":{"content":"The customer asked for a payoff "}}]}\n\n'),
            encoder.encode('data: {"choices":[{"delta":{"content":"\u2014 I confirmed $1,200.00."}}]}\n\n'),
            encoder.encode('data: [DONE]\n\n'),
          ];
          let idx = 0;
          return {
            ok: true,
            status: 200,
            headers: new Headers({ 'content-type': 'text/event-stream' }),
            body: {
              getReader() {
                return {
                  async read() {
                    if (idx < chunks.length) return { value: chunks[idx++], done: false };
                    return { value: undefined, done: true };
                  },
                };
              },
            },
          };
        }
        return makeResponse(200, {
          choices: [{ message: { content: 'The customer inquired about a payoff amount and I confirmed $1,200.00.' } }],
        });
      }
      return makeResponse(404, {});
    },
  });

  // 1) Default JSON call uses gpt-5.6-sol with reasoning_effort=none and tight 360 max_tokens
  const jsonRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'chat-summary', text: 'Customer: What is my payoff? Agent: $1,200.00.' },
  }), jsonRes);
  assert.equal(jsonRes.statusCode, 200);
  assert.equal(jsonRes.json().model, 'gpt-5.6-sol');
  assert.equal(jsonRes.json().fallback, false);
  assert.equal(seenModels[0].model, 'gpt-5.6-sol');
  assert.equal(seenModels[0].reasoningEffort, 'none');
  assert.equal(seenModels[0].maxTokens, 360);

  // 2) SSE streaming strips em dashes and emits done with model=gpt-5.6-sol
  const sseWritten = [];
  const sseRes = makeMockRes();
  sseRes.write = chunk => { sseWritten.push(String(chunk)); };
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'chat-summary', text: 'Customer: What is my payoff? Agent: $1,200.00.', stream: true },
  }), sseRes);
  assert.equal(sseRes.statusCode, 200);
  const sseCombined = sseWritten.join('');
  assert.match(sseCombined, /The customer asked for a payoff /);
  assert.match(sseCombined, /, I confirmed \$1,200\.00\./);
  assert.doesNotMatch(sseCombined, /\u2014/);
  assert.match(sseCombined, /"done":true,"model":"gpt-5\.6-sol"/);

  // 3) When gpt-5.6-sol fails, falls back to fast gpt-6-sol
  failPrimary = true;
  const fbRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-agent' },
    body: { action: 'chat-summary', text: 'Customer: What is my payoff? Agent: $1,200.00.' },
  }), fbRes);
  assert.equal(fbRes.statusCode, 200);
  assert.equal(fbRes.json().model, 'gpt-6-sol');
  assert.equal(fbRes.json().fallback, false);
});

test('Public GET /api/auth?view=drill-leaderboard, drillStats workspace_prefs sanitization, profile-stats drillStats, and profile flex badges', async () => {
  const { createAuthHandler, sanitizeDrillStats, VALID_DRILL_BADGE_IDS } = await import('../api/auth.mjs');
  assert.equal(VALID_DRILL_BADGE_IDS.size, 8);

  // 1. Monotonic sanitization & badge validation
  const merged = sanitizeDrillStats(
    {
      bestScore: 90,
      bestStreak: 3,
      bestAccuracy: 105,
      totalRuns: 2,
      totalCorrect: 12,
      badges: ['first-spark', 'hot-streak', 'fake-badge', 'flawless-run', 'century-club'],
      equippedBadges: ['century-club', 'fake-badge', 'flawless-run', 'hot-streak', 'first-spark'],
    },
    {
      bestScore: 130,
      bestStreak: 6,
      bestAccuracy: 92,
      totalRuns: 4,
      totalCorrect: 20,
      badges: ['sprint-ace'],
      equippedBadges: ['sprint-ace'],
    }
  );
  assert.equal(merged.bestScore, 130);
  assert.equal(merged.bestStreak, 6);
  assert.equal(merged.bestAccuracy, 100);
  assert.equal(merged.totalRuns, 4);
  assert.equal(merged.totalCorrect, 20);
  assert.ok(merged.badges.includes('sprint-ace'));
  assert.ok(merged.badges.includes('century-club'));
  assert.ok(!merged.badges.includes('fake-badge'));
  assert.deepEqual(merged.equippedBadges, ['century-club', 'flawless-run', 'hot-streak']);

  // 2. Public leaderboard (signed out & signed in) + save-workspace-prefs persistence + profile-stats drillStats
  let savedPrefs = {
    nickname: 'Minto Nova',
    agentType: 'both',
    security: { ipLockEnabled: true, activeSessionId: 'sess-lb', trustedIpHash: 'hash-lb' },
    drillStats: {
      bestScore: 145,
      bestStreak: 7,
      bestAccuracy: 94,
      totalRuns: 9,
      totalCorrect: 54,
      badges: ['first-spark', 'sprint-ace', 'hot-streak'],
      equippedBadges: ['sprint-ace', 'hot-streak', 'first-spark'],
    },
  };

  const activeProfiles = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'ace@private.local',
      display_name: 'Ace Private',
      role: 'agent',
      status: 'active',
      avatar_key: 'cyber-shiba',
      created_at: '2026-10-01T00:00:00Z',
      workspace_prefs: {
        nickname: 'Ace',
        agentType: 'phone',
        drillStats: {
          bestScore: 185,
          bestStreak: 9,
          bestAccuracy: 100,
          totalRuns: 14,
          totalCorrect: 88,
          badges: ['first-spark', 'sprint-ace', 'hot-streak', 'flawless-run', 'century-club'],
          equippedBadges: ['century-club', 'flawless-run', 'sprint-ace'],
        },
      },
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'nova@private.local',
      display_name: 'Nova Real',
      role: 'agent',
      status: 'active',
      avatar_key: 'clay-panda',
      created_at: '2026-10-02T00:00:00Z',
      workspace_prefs: savedPrefs,
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      email: 'zero@private.local',
      display_name: 'Zero Runs',
      role: 'agent',
      status: 'active',
      avatar_key: null,
      created_at: '2026-10-03T00:00:00Z',
      workspace_prefs: {},
    },
  ];

  const handler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      const method = String(init.method || 'GET').toUpperCase();
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: '22222222-2222-4222-8222-222222222222', email: 'nova@private.local' });
      }
      if (target.includes('/rest/v1/profiles?status=eq.active')) {
        return makeResponse(200, activeProfiles.map(p => ({ ...p, workspace_prefs: p.id === '22222222-2222-4222-8222-222222222222' ? savedPrefs : p.workspace_prefs })));
      }
      if (target.includes('/rest/v1/profiles?id=eq.22222222-2222-4222-8222-222222222222') && method === 'GET') {
        return makeResponse(200, [{ ...activeProfiles[1], workspace_prefs: savedPrefs }]);
      }
      if (target.includes('/rest/v1/profiles?id=eq.22222222-2222-4222-8222-222222222222') && method === 'PATCH') {
        const body = JSON.parse(init.body || '{}');
        savedPrefs = body.workspace_prefs;
        return makeResponse(200, [{ ...activeProfiles[1], workspace_prefs: savedPrefs }]);
      }
      if (target.includes('/rest/v1/tool_usage_events?user_id=eq.22222222-2222-4222-8222-222222222222')) {
        return makeResponse(200, []);
      }
      return makeResponse(404, {});
    },
  });

  // Unauthenticated public request succeeds with ranked scores & zero email leakage
  const pubRes = makeMockRes();
  await handler(makeReq({ method: 'GET', url: '/api/auth?view=drill-leaderboard', headers: {} }), pubRes);
  assert.equal(pubRes.statusCode, 200);
  const pubBody = pubRes.json();
  assert.equal(pubBody.ok, true);
  assert.equal(pubBody.totalPlayers, 2, 'Zero-run profile must be excluded');
  assert.equal(pubBody.selfRank, null);
  assert.equal(pubBody.leaderboard[0].rank, 1);
  assert.equal(pubBody.leaderboard[0].publicName, 'Ace');
  assert.equal(pubBody.leaderboard[0].bestScore, 185);
  assert.deepEqual(pubBody.leaderboard[0].equippedBadges, ['century-club', 'flawless-run', 'sprint-ace']);
  assert.equal(pubBody.leaderboard[1].rank, 2);
  assert.equal(pubBody.leaderboard[1].publicName, 'Minto Nova');
  assert.doesNotMatch(JSON.stringify(pubBody), /@private\.local|Ace Private|Nova Real/);

  // Signed-in request identifies selfRank + isSelf
  const authLbRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/auth?view=drill-leaderboard',
    headers: { cookie: 'jpw_at=valid-nova' },
  }), authLbRes);
  assert.equal(authLbRes.statusCode, 200);
  assert.equal(authLbRes.json().selfRank, 2);
  assert.equal(authLbRes.json().leaderboard[1].isSelf, true);

  // save-workspace-prefs merges drillStats monotonically and preserves security
  const saveRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-nova' },
    body: {
      action: 'save-workspace-prefs',
      workspacePrefs: {
        drillStats: {
          bestScore: 100,
          bestStreak: 8,
          bestAccuracy: 100,
          totalRuns: 10,
          totalCorrect: 62,
          badges: ['state-navigator'],
          equippedBadges: ['state-navigator', 'sprint-ace', 'century-club'],
        },
      },
    },
  }), saveRes);
  assert.equal(saveRes.statusCode, 200);
  assert.equal(savedPrefs.security.trustedIpHash, 'hash-lb');
  assert.equal(savedPrefs.drillStats.bestScore, 145, 'Existing higher bestScore is preserved');
  assert.equal(savedPrefs.drillStats.bestStreak, 8);
  assert.ok(savedPrefs.drillStats.badges.includes('state-navigator'));
  assert.deepEqual(savedPrefs.drillStats.equippedBadges, ['state-navigator', 'sprint-ace'], 'Locked century-club stripped from equippedBadges');

  // profile-stats returns drillStats
  const profRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/auth?view=profile-stats',
    headers: { cookie: 'jpw_at=valid-nova' },
  }), profRes);
  assert.equal(profRes.statusCode, 200);
  assert.equal(profRes.json().drillStats.bestScore, 145);
  assert.deepEqual(profRes.json().drillStats.equippedBadges, ['state-navigator', 'sprint-ace']);

  // 3. Frontend My Profile & Teammate Profile render flexed custom badge medallions in hero + badges grid
  const authJs = fs.readFileSync(path.resolve(__dirname, '..', 'auth-admin.js'), 'utf8');
  const els = {};
  const makeEl = id => {
    const classes = new Set();
    return {
      id,
      hidden: id.includes('drill-flex'),
      textContent: '',
      innerHTML: '',
      value: '',
      dataset: {},
      style: {},
      classList: {
        add: c => classes.add(c),
        remove: c => classes.delete(c),
        toggle: (c, f) => (f === undefined ? !classes.has(c) : f) ? (classes.add(c), true) : (classes.delete(c), false),
      },
      setAttribute() {},
      getAttribute: () => null,
      addEventListener() {},
      querySelectorAll: () => [],
      querySelector: () => null,
    };
  };
  [
    'profileview', 'profile-hero-avatar', 'profile-hero-name', 'profile-hero-role', 'profile-hero-agent-type',
    'profile-drill-flex', 'profile-badges-count', 'profile-badges-grid',
    'memberprofileview', 'member-hero-avatar', 'member-hero-name', 'member-hero-role', 'member-hero-agent-type',
    'member-drill-flex', 'member-badges-count', 'member-badges-grid',
    'topbar-login-btn', 'topbar-account-wrap', 'auth-checking-shell', 'auth-split-shell',
  ].forEach(id => { els[id] = makeEl(id); });

  const ctx = {
    console, Math, Date, Intl, URLSearchParams, URL, Object, Array, Set, Map, JSON, Promise, Number, String, Boolean, Error, RegExp,
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', pathname: '/', search: '', hash: '' },
    document: { getElementById: id => els[id] || null, querySelectorAll: () => [], addEventListener() {} },
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    fetch: async () => makeResponse(200, {}),
    module: { exports: {} },
  };
  vm.createContext(ctx);
  preloadSharedModules(ctx);
  vm.runInContext(authJs, ctx);
  const authApi = ctx.module.exports;

  const sampleStats = {
    ok: true,
    profile: { id: 'u1', displayName: 'Ace', publicName: 'Ace', role: 'agent', agentType: 'phone', avatarKey: 'cyber-shiba' },
    summary: { activeDays: 3, currentStreak: 2, bestStreak: 3 },
    windows: { all: { totalUses: 5, noteCopies: 1, chatUses: 1, phoneUses: 4, referenceUses: 0, topTools: [], topNotations: [] } },
    heatmap: [],
    badges: [{ id: 'getting-started', title: 'Getting Started', description: '10 actions', unlocked: true, progressText: '10 / 10' }],
    drillStats: {
      bestScore: 185,
      badges: ['first-spark', 'century-club', 'policy-pro'],
      equippedBadges: ['century-club', 'policy-pro'],
    },
  };

  authApi.setTestState({
    configured: true,
    authenticated: true,
    sessionResolved: true,
    user: sampleStats.profile,
    profileStats: sampleStats,
    memberProfileStats: sampleStats,
  });
  authApi.renderProfileView();
  authApi.renderMemberProfileView();

  assert.equal(els['profile-drill-flex'].hidden, false);
  assert.match(els['profile-drill-flex'].innerHTML, /assets\/badges\/century-club\.png/);
  assert.match(els['profile-drill-flex'].innerHTML, /assets\/badges\/policy-pro\.png/);
  assert.match(els['profile-badges-grid'].innerHTML, /Century Legend/);
  assert.equal(els['profile-badges-count'].textContent, '1 / 1 unlocked');

  assert.equal(els['member-drill-flex'].hidden, false);
  assert.match(els['member-drill-flex'].innerHTML, /assets\/badges\/century-club\.png/);
  assert.match(els['member-badges-grid'].innerHTML, /Policy Pro/);
});

test('Tier 4 F6 & F7: Shared Notes enforces PII guard and nickname privacy, and /api/usage blocks unauthenticated spoofing & onlineUsers leaks', async () => {
  const { createSharedNotesHandler } = await import('../api/shared-notes.mjs');
  const { createUpdatesHandler } = await import('../api/updates.mjs');
  const { createAuthHandler } = await import('../api/auth.mjs');
  const usageMod = await import('../api/usage.mjs');

  const agentId = 'aaaaaaaa-1111-4111-8111-111111111111';
  const teammateId = 'bbbbbbbb-2222-4222-8222-222222222222';
  const profilesList = [
    {
      id: agentId,
      email: 'a@example.com',
      display_name: 'Maria Legal Fullname',
      role: 'agent',
      status: 'active',
      avatar_key: 'fox',
      workspace_prefs: { nickname: 'Mars', security: { ipLockEnabled: false } },
    },
    {
      id: teammateId,
      email: 'b@example.com',
      display_name: 'Carlos Full Legal',
      role: 'admin',
      status: 'active',
      avatar_key: 'owl',
      workspace_prefs: { nickname: 'CJ', security: { ipLockEnabled: false } },
    },
  ];
  const sharedRows = [
    {
      id: 101,
      author_id: agentId,
      recipient_id: null,
      share_scope: 'team',
      title: 'Safe Brand Script',
      category: 'Script',
      tag: 'Phone',
      body: 'Please call 1-888-615-5276 or email support@insertdba.com.',
      is_pinned: false,
      direct_status: 'accepted',
      created_at: '2026-11-30T10:00:00.000Z',
      updated_at: '2026-11-30T10:00:00.000Z',
    },
  ];

  const mockFetch = async (url, init = {}) => {
    const target = String(url);
    if (target.includes('/auth/v1/user')) {
      return makeResponse(200, { id: agentId, email: 'a@example.com' });
    }
    if (target.includes('/rest/v1/profiles') && target.includes(`id=eq.${agentId}`)) {
      return makeResponse(200, [profilesList[0]]);
    }
    if (target.includes('/rest/v1/profiles')) {
      return makeResponse(200, profilesList);
    }
    if (target.includes('/rest/v1/shared_custom_notes') && init.method === 'POST') {
      const payload = JSON.parse(init.body || '{}');
      return makeResponse(201, [{ id: 102, ...payload, created_at: '2026-11-30T11:00:00.000Z', updated_at: '2026-11-30T11:00:00.000Z' }]);
    }
    if (target.includes('/rest/v1/shared_custom_notes')) {
      return makeResponse(200, target.includes('share_scope=eq.team') ? sharedRows : []);
    }
    if (target.includes('/rest/v1/site_updates')) {
      return makeResponse(200, [{
        id: 1, title: 'Policy Update', summary: 'Updated scripts', category: 'feature',
        version_tag: 'v2', is_pinned: true, published_by: teammateId, created_at: '2026-11-30T09:00:00.000Z',
      }]);
    }
    return makeResponse(200, []);
  };

  // 1) Shared Notes resolves public nickname (Mars, CJ) instead of legal full name
  const sharedHandler = createSharedNotesHandler({ env: BASE_ENV, fetchImpl: mockFetch });
  const getRes = makeMockRes();
  await sharedHandler(makeReq({ method: 'GET', headers: { cookie: 'jpw_at=tok' } }), getRes);
  assert.equal(getRes.statusCode, 200);
  assert.equal(getRes.json().teamNotes[0].authorName, 'Mars');
  assert.equal(getRes.json().teammates[0].displayName, 'CJ');

  // 2) Shared Notes blocks customer PII (SSN, customer phone, email, bank account) while allowing toll-free CS lines
  const piiRes = makeMockRes();
  await sharedHandler(makeReq({
    method: 'POST',
    headers: { cookie: 'jpw_at=tok', origin: 'https://jp-workspace.vercel.app', host: 'jp-workspace.vercel.app' },
    body: { shareScope: 'team', title: 'Bad Note', category: 'Note', body: 'Customer SSN 123-45-6789 phone 404-555-0199' },
  }), piiRes);
  assert.equal(piiRes.statusCode, 400);
  assert.match(piiRes.json().error, /Potential customer PII detected/i);

  const safeRes = makeMockRes();
  await sharedHandler(makeReq({
    method: 'POST',
    headers: { cookie: 'jpw_at=tok', origin: 'https://jp-workspace.vercel.app', host: 'jp-workspace.vercel.app' },
    body: { shareScope: 'team', title: 'Brand Support Line', category: 'Script', body: 'Call Customer Care at 1-888-615-5276 or email help@insertdba.com.' },
  }), safeRes);
  assert.equal(safeRes.statusCode, 201);
  assert.equal(safeRes.json().note.authorName, 'Mars');

  // 3) Updates feed uses author public nickname (CJ) instead of legal full name
  const updatesHandler = createUpdatesHandler({ env: BASE_ENV, fetchImpl: mockFetch });
  const updRes = makeMockRes();
  await updatesHandler(makeReq({ method: 'GET', headers: { cookie: 'jpw_at=tok' } }), updRes);
  assert.equal(updRes.statusCode, 200);
  assert.equal(updRes.json().updates[0].authorName, 'CJ');

  // 4) Auth save-workspace-prefs sanitizes shiftReminders for cloud sync (F3)
  let savedPrefs = null;
  const authHandler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.includes('/auth/v1/user')) return makeResponse(200, { id: agentId, email: 'a@example.com' });
      if (target.includes('/rest/v1/profiles') && init.method === 'PATCH') {
        savedPrefs = JSON.parse(init.body || '{}').workspace_prefs;
        return makeResponse(200, [{ ...profilesList[0], workspace_prefs: savedPrefs }]);
      }
      if (target.includes('/rest/v1/profiles')) return makeResponse(200, [profilesList[0]]);
      return makeResponse(200, []);
    },
  });
  const prefRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { cookie: 'jpw_at=tok', origin: 'https://jp-workspace.vercel.app', host: 'jp-workspace.vercel.app' },
    body: {
      action: 'save-workspace-prefs',
      workspacePrefs: {
        shiftReminders: { enabled: true, sound: true, tone: 'bell', daysOff: [0, 6, 99], start: '21:00', break1: '23:00', lunch: '01:00', break2: '03:30', clockout: '06:00' },
      },
    },
  }), prefRes);
  assert.equal(prefRes.statusCode, 200);
  assert.deepEqual(savedPrefs.shiftReminders.daysOff, [0, 6]);
  assert.equal(savedPrefs.shiftReminders.start, '21:00');
  assert.equal(savedPrefs.shiftReminders.clockout, '06:00');

  // 5) Unauthenticated GET & POST /api/usage hides onlineUsers and neutralizes spoofed usr_/admin presence
  const origSbUrl = process.env.SUPABASE_URL;
  const origSbPub = process.env.SUPABASE_PUBLISHABLE_KEY;
  const origSbSec = process.env.SUPABASE_SECRET_KEY;
  const origUpUrl = process.env.UPSTASH_REDIS_REST_URL;
  const origUpTok = process.env.UPSTASH_REDIS_REST_TOKEN;
  const origFetch = globalThis.fetch;
  let capturedRpc = null;
  process.env.SUPABASE_URL = 'https://example-project.supabase.co';
  process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';
  process.env.SUPABASE_SECRET_KEY = 'sb_secret_test';
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  globalThis.fetch = async (_u, init = {}) => {
    capturedRpc = JSON.parse(init.body || '{}');
    return makeResponse(200, {
      configured: true,
      onlineNow: 3,
      onlineUsers: [{ clientId: 'usr_real', name: 'Secret Agent', role: 'admin', section: 'admin' }],
      totalUses: 100,
      tools: { 'chat-formatter': { online: 1, uses: 50 }, 'pif-quote': { online: 0, uses: 10 }, 'pay-off': { online: 1, uses: 30 }, 'payroll-deposits': { online: 0, uses: 10 } },
    });
  };
  try {
    const anonGet = makeMockRes();
    await usageMod.default(makeReq({ method: 'GET', headers: { host: 'jp-workspace.vercel.app' } }), anonGet);
    assert.equal(anonGet.statusCode, 200);
    assert.equal(anonGet.json().onlineNow, 3);
    assert.deepEqual(anonGet.json().onlineUsers, [], 'Unauthenticated GET /api/usage must not leak onlineUsers');

    const spoofPost = makeMockRes();
    await usageMod.default(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app', host: 'jp-workspace.vercel.app' },
      body: { action: 'heartbeat', clientId: 'usr_fake_admin_1234', tabId: 'tab_aaaaaaaaaaaaaaaa', tool: 'workspace', userName: 'Fake Admin', userRole: 'admin', section: 'admin' },
    }), spoofPost);
    assert.equal(spoofPost.statusCode, 200);
    assert.equal(capturedRpc.p_user_name, '', 'Unauthenticated heartbeat must not accept spoofed userName');
    assert.equal(capturedRpc.p_user_role, 'guest', 'Unauthenticated heartbeat must force guest role');
    assert.equal(capturedRpc.p_client_id.startsWith('anon_'), true, 'Unauthenticated heartbeat must neutralize usr_ prefix');
    assert.deepEqual(spoofPost.json().onlineUsers, []);
  } finally {
    if (origSbUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = origSbUrl;
    if (origSbPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY; else process.env.SUPABASE_PUBLISHABLE_KEY = origSbPub;
    if (origSbSec === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = origSbSec;
    if (origUpUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL; else process.env.UPSTASH_REDIS_REST_URL = origUpUrl;
    if (origUpTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN; else process.env.UPSTASH_REDIS_REST_TOKEN = origUpTok;
    globalThis.fetch = origFetch;
  }
});

test('JPApiClient handles JSON responses, error payloads, and chunked SSE + JSON fallback', async () => {
  const client = require('../api-client.js');

  const okRes = await client.apiRequest('/api/test', {
    method: 'POST',
    body: { hello: 'world' },
    fetchImpl: async (_url, init) => {
      assert.equal(init.headers['Content-Type'], 'application/json');
      assert.equal(init.body, '{"hello":"world"}');
      return makeResponse(200, { ok: true, value: 42 });
    },
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.status, 200);
  assert.equal(okRes.data.value, 42);
  assert.equal(okRes.error, '');

  const errRes = await client.apiRequest('/api/test', {
    method: 'POST',
    body: { fail: true },
    fetchImpl: async () => makeResponse(400, { error: 'Bad request payload' }),
  });
  assert.equal(errRes.ok, false);
  assert.equal(errRes.status, 400);
  assert.equal(errRes.error, 'Bad request payload');

  const encoder = new TextEncoder();
  const sseChunks = [
    encoder.encode('data: {"delta":"Hello "}\n\ndata: {"del'),
    encoder.encode('ta":"world"}\n\ndata: [DONE]\n\n'),
  ];
  let idx = 0;
  const streamedDeltas = [];
  const sseResult = await client.apiStreamSse('/api/ai-assist', {
    body: { action: 'chat-summary' },
    onDelta: delta => streamedDeltas.push(delta),
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: { get: k => (String(k).toLowerCase() === 'content-type' ? 'text/event-stream' : null) },
      body: {
        getReader() {
          return {
            async read() {
              if (idx < sseChunks.length) {
                return { done: false, value: sseChunks[idx++] };
              }
              return { done: true, value: undefined };
            },
          };
        },
      },
    }),
  });
  assert.equal(sseResult.ok, true);
  assert.deepEqual(streamedDeltas, ['Hello ', 'world']);
  assert.equal(sseResult.text, 'Hello world');

  const jsonFallback = await client.apiStreamSse('/api/ai-assist', {
    body: { action: 'chat-summary' },
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: { get: k => (String(k).toLowerCase() === 'content-type' ? 'application/json' : null) },
      async json() { return { text: 'Fallback summary' }; },
    }),
  });
  assert.equal(jsonFallback.ok, true);
  assert.equal(jsonFallback.data.text, 'Fallback summary');
});

test('prepaint.js ignores browserSessionBound auth hint without active sessionStorage flag', () => {
  const prepaintSrc = fs.readFileSync(path.join(__dirname, '..', 'prepaint.js'), 'utf8');
  const runPrepaint = sessionStorageMock => {
    const addedClasses = new Set();
    const root = {
      dataset: {},
      style: {},
      classList: { add(c) { addedClasses.add(c); } },
    };
    const localStored = {
      'jp-workspace.auth-hint.v1': JSON.stringify({
        role: 'admin',
        browserSessionBound: true,
        ts: Date.now(),
      }),
    };
    const ctx = vm.createContext({
      document: { documentElement: root },
      window: { location: { search: '', hash: '#home' } },
      localStorage: { getItem: k => localStored[k] ?? null },
      sessionStorage: sessionStorageMock,
      URLSearchParams,
    });
    vm.runInContext(prepaintSrc, ctx);
    return addedClasses;
  };

  const withoutSession = runPrepaint({ getItem: () => null });
  assert.equal(withoutSession.has('jp-prepaint-hide-home'), false);

  const withSession = runPrepaint({
    getItem: k => (k === 'jp-workspace.browser-session.v1' ? 'active' : null),
  });
  assert.equal(withSession.has('jp-prepaint-hide-home'), true);
});


test('POST /api/ai-assist supports reply-copilot (3 calm replies) and transcript-to-note (structured EPIC Note draft) with PII masking and fallback', async () => {
  const aiMod = await import('../api/ai-assist.mjs');
  const upstreamPayloads = [];
  const emDash = String.fromCharCode(0x2014);
  const userId = '99999999-9999-4999-8999-999999999999';

  const mockFetch = async (url, init = {}) => {
    const u = String(url);
    if (u.endsWith('/auth/v1/user')) {
      return makeResponse(200, { id: userId, email: 'agent@users.jpworkspace.app' });
    }
    if (u.includes(`/rest/v1/profiles?id=eq.${userId}`)) {
      return makeResponse(200, [{ id: userId, email: 'agent@users.jpworkspace.app', display_name: 'Agent Test', role: 'agent', status: 'active' }]);
    }
    if (u.includes('/chat/completions')) {
      const payload = JSON.parse(init.body || '{}');
      upstreamPayloads.push(payload);
      const sys = String(payload.messages?.[0]?.content || '');
      if (sys.includes('live-chat customer support coach')) {
        return makeResponse(200, {
          choices: [{
            message: {
              content: JSON.stringify({
                replies: [
                  { style: 'empathetic', label: 'Warm & Empathetic', text: `I understand your frustration ${emDash} let me review your account right now.` },
                  { style: 'policy', label: 'Policy-Clear', text: 'Per our payment schedule, your pending payment processes in 1 to 3 business days.' },
                  { style: 'direct', label: 'Short & Direct', text: 'Let me check your balance now and confirm the exact next step.' },
                ],
              }),
            },
          }],
        });
      }
      return makeResponse(200, {
        choices: [{
          message: {
            content: JSON.stringify({
              scenario: 'pending-pif',
              noteTitle: 'PENDING PAYMENT + PAY IN FULL',
              fields: {
                amount: '$444.70',
                pendingAmount: '$216.04',
                paymentDate: '12/04/26',
                nextDueDate: '',
                paymentMethod: 'Debit Card',
                decision: '',
                managedFees: 'NA',
              },
              noteText: `PENDING PAYMENT + PAY IN FULL\nPIF Amount: $444.70\nPending Payment: $216.04\nPayment Method: Debit Card ${emDash} verified.`,
            }),
          },
        }],
      });
    }
    return makeResponse(404, {});
  };

  const handler = aiMod.createAiAssistHandler({
    env: {
      ...BASE_ENV,
      SEVENAPI_API_KEY: 'test-key',
      SEVENAPI_BASE_URL: 'https://7api.st/v1',
    },
    fetchImpl: mockFetch,
  });

  // 1) reply-copilot masks PII, returns 3 replies, strips em dashes
  const res1 = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: {
      host: 'jp-workspace.vercel.app',
      origin: 'https://jp-workspace.vercel.app',
      cookie: 'jpw_at=valid-token',
    },
    body: {
      action: 'reply-copilot',
      intent: 'deescalate',
      text: 'Customer: John Smith SSN 123-45-6789 why is my payment still pending?!',
    },
  }), res1);
  assert.equal(res1.statusCode, 200);
  const data1 = res1.json();
  assert.equal(data1.replies.length, 3);
  assert.equal(data1.replies[0].text.includes(emDash), false, 'em dash must be stripped');
  assert.equal(upstreamPayloads[0].messages[1].content.includes('123-45-6789'), false, 'SSN must be redacted before AI');

  // 2) transcript-to-note masks PII, returns scenario + fields + noteText without em dashes
  const res2 = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: {
      host: 'jp-workspace.vercel.app',
      origin: 'https://jp-workspace.vercel.app',
      cookie: 'jpw_at=valid-token',
    },
    body: {
      action: 'transcript-to-note',
      text: 'Customer: Jane Doe wants to pay in full $444.70 via debit card with pending payment $216.04 on 12/04/2026. Call 555-123-4567.',
    },
  }), res2);
  assert.equal(res2.statusCode, 200);
  const data2 = res2.json();
  assert.equal(data2.scenario, 'pending-pif');
  assert.equal(data2.chatScript, 'pending-pif');
  assert.equal(data2.fields.amount, '$444.70');
  assert.equal(data2.fields.pendingAmount, '$216.04');
  assert.equal(data2.fields.paymentMethod, 'Debit Card');
  assert.equal(data2.noteText.includes(emDash), false, 'em dash must be stripped');
  assert.equal(upstreamPayloads[1].messages[1].content.includes('555-123-4567'), false, 'phone must be redacted before AI');

  // 3) Local fallbacks work without API key
  const localReplies = aiMod.buildLocalReplyCopilotFallback('payoff-diff');
  assert.equal(localReplies.length, 3);
  const localDraft = aiMod.buildLocalTranscriptNoteDraft('Customer wants to skip a payment on 12/15/2026 for $180.00 via ACH.');
  assert.equal(localDraft.scenario, 'skip-payment');
  assert.equal(localDraft.fields.amount, '$180.00');
  assert.equal(localDraft.fields.paymentMethod, 'ACH');
});

test('JPPrepaint.hasValidAuthHint is exported on window and globalThis and guards stale browserSessionBound hints across prepaint.js and home-showcase.js', () => {
  const prepaintSrc = fs.readFileSync(path.join(__dirname, '..', 'prepaint.js'), 'utf8');
  const showcaseSrc = fs.readFileSync(path.join(__dirname, '..', 'home-showcase.js'), 'utf8');

  const addedClasses = new Set();
  const rootEl = {
    dataset: {},
    style: {},
    classList: { add(c) { addedClasses.add(c); }, remove(c) { addedClasses.delete(c); } },
  };
  const localMap = {
    'jp-workspace.auth-hint.v1': JSON.stringify({
      role: 'agent',
      browserSessionBound: true,
      ts: Date.now(),
    }),
  };
  let sessionActive = false;
  const localStore = { getItem: k => localMap[k] ?? null };
  const sessionStore = {
    getItem: k => (sessionActive && k === 'jp-workspace.browser-session.v1' ? 'active' : null),
  };
  const winObj = { location: { search: '', hash: '#home' } };
  const ctx = vm.createContext({
    document: { documentElement: rootEl },
    window: winObj,
    localStorage: localStore,
    sessionStorage: sessionStore,
    URLSearchParams,
  });
  vm.runInContext(prepaintSrc, ctx);

  assert.equal(typeof winObj.JPPrepaint?.hasValidAuthHint, 'function');
  assert.equal(typeof ctx.JPPrepaint?.hasValidAuthHint, 'function');
  assert.equal(ctx.JPPrepaint.hasValidAuthHint(localStore, sessionStore), false);
  assert.equal(ctx.JPPrepaint.hasValidAuthHint({ getItem: () => '{bad json' }, sessionStore), false);
  assert.equal(ctx.JPPrepaint.hasValidAuthHint(localStore, null), false);

  sessionActive = true;
  assert.equal(ctx.JPPrepaint.hasValidAuthHint(localStore, sessionStore), true);
  assert.equal(
    ctx.JPPrepaint.hasValidAuthHint({ getItem: () => JSON.stringify({ role: 'agent' }) }, null),
    true
  );

  // Verify home-showcase.js ignores stale browserSessionBound hint without active sessionStorage
  const runShowcaseWithHint = (activeFlag, providePrepaint) => {
    const bodyClasses = new Set();
    const pubHeader = { hidden: false, dataset: {}, querySelectorAll: () => [] };
    const sCtx = {
      document: {
        readyState: 'complete',
        documentElement: { classList: { remove() {} } },
        body: {
          classList: {
            toggle(c, force) { if (force) bodyClasses.add(c); else bodyClasses.delete(c); },
            contains: c => bodyClasses.has(c),
          },
        },
        getElementById: id => (id === 'public-showcase-header' ? pubHeader : null),
        addEventListener() {},
      },
      localStorage: localStore,
      sessionStorage: {
        getItem: k => (activeFlag && k === 'jp-workspace.browser-session.v1' ? 'active' : null),
      },
      JPPrepaint: providePrepaint ? ctx.JPPrepaint : undefined,
      JPWorkspaceRouter: { getCurrentSection: () => 'home', getCurrentDesk: () => 'phone' },
      addEventListener() {},
      matchMedia: () => ({ matches: false }),
      scrollY: 0,
      module: { exports: {} },
    };
    sCtx.globalThis = sCtx;
    vm.createContext(sCtx);
    vm.runInContext(showcaseSrc, sCtx);
    return { bodyClasses, pubHeader };
  };

  const staleWithPrepaint = runShowcaseWithHint(false, true);
  assert.equal(staleWithPrepaint.bodyClasses.has('jp-public-showcase-mode'), true);
  assert.equal(staleWithPrepaint.pubHeader.hidden, false);

  const staleFallback = runShowcaseWithHint(false, false);
  assert.equal(staleFallback.bodyClasses.has('jp-public-showcase-mode'), true);
  assert.equal(staleFallback.pubHeader.hidden, false);

  const activeWithPrepaint = runShowcaseWithHint(true, true);
  assert.equal(activeWithPrepaint.bodyClasses.has('jp-public-showcase-mode'), false);
  assert.equal(activeWithPrepaint.pubHeader.hidden, true);

  const activeFallback = runShowcaseWithHint(true, false);
  assert.equal(activeFallback.bodyClasses.has('jp-public-showcase-mode'), false);
  assert.equal(activeFallback.pubHeader.hidden, true);
});

test('Audit Batch 4B: api/_pii.mjs is the single stateless source of truth for redactSensitivePii and detectSharedNotePii', async () => {
  const piiMod = await import('../api/_pii.mjs');
  const aiMod = await import('../api/ai-assist.mjs');
  const sbMod = await import('../api/_supabase.mjs');

  assert.equal(typeof piiMod.redactSensitivePii, 'function');
  assert.equal(typeof piiMod.detectSharedNotePii, 'function');
  assert.ok(piiMod.PII_PATTERNS && typeof piiMod.PII_PATTERNS === 'object');

  // Exact re-export identity confirms zero duplicated implementations
  assert.strictEqual(aiMod.redactSensitivePii, piiMod.redactSensitivePii);
  assert.strictEqual(sbMod.detectSharedNotePii, piiMod.detectSharedNotePii);

  // Every canonical pattern in PII_PATTERNS must remain non-global (stateless)
  for (const [name, re] of Object.entries(piiMod.PII_PATTERNS)) {
    assert.ok(re instanceof RegExp, `${name} must be a RegExp`);
    assert.equal(re.global, false, `${name} must be non-global to prevent lastIndex state leaks`);
  }

  // Repeated consecutive calls must be 100% deterministic
  const aiSample = 'Hi Jane Doe, Customer: John Smith, SSN 123-45-6789, SSN ending in 4321, call 312-555-8899 or email real.person@gmail.com, routing 021000021, acct ending in 9876.';
  const expectedRedacted = piiMod.redactSensitivePii(aiSample);
  assert.match(expectedRedacted, /\[SSN\]/);
  assert.match(expectedRedacted, /\[SSN_LAST4\]/);
  assert.match(expectedRedacted, /\[PHONE\]/);
  assert.match(expectedRedacted, /\[EMAIL\]/);
  assert.match(expectedRedacted, /\[ACCOUNT_NUM\]/);
  assert.match(expectedRedacted, /\[BANK_INFO\]/);
  assert.match(expectedRedacted, /\[NAME\]/);
  for (let i = 0; i < 4; i++) {
    assert.equal(piiMod.redactSensitivePii(aiSample), expectedRedacted);
  }

  // Shared Notes guard: allow toll-free CS lines & placeholder emails, flag real PII deterministically
  const safeTemplate = 'Please call our Customer Care team at (844) 456-4686 or email agent@insertdba.com for assistance.';
  assert.deepEqual(piiMod.detectSharedNotePii(safeTemplate), []);
  assert.deepEqual(piiMod.detectSharedNotePii(safeTemplate), []);

  const riskyNote = 'SSN 123-45-6789, phone (312) 444-7788, email john.doe@gmail.com, acct ending in 4321, DOB 04/12/1991';
  const expectedHits = ['SSN', 'email address', 'customer phone number', 'bank/card number', 'date of birth'];
  for (let i = 0; i < 4; i++) {
    assert.deepEqual(piiMod.detectSharedNotePii(riskyNote), expectedHits);
  }
});

test('Security Batch 6A: C1 shared-notes empty-PATCH IDOR blocked, C2 fail-closed workspace_prefs preserves security & adminTimeout, and H2 large payload caps enforced', async () => {
  const { createSharedNotesHandler } = await import('../api/shared-notes.mjs');
  const { createAuthHandler } = await import('../api/auth.mjs');
  const { createTestimonialsHandler } = await import('../api/testimonials.mjs');
  const { createAiAssistHandler } = await import('../api/ai-assist.mjs');

  // --- C1: Private direct-shared note IDOR & empty PATCH rejection ---
  let sharedPatchCalls = 0;
  const directNoteRow = {
    id: 777,
    author_id: 'author-uuid-1111-1111-1111-111111111111',
    recipient_id: 'recip-uuid-2222-2222-2222-222222222222',
    share_scope: 'direct',
    title: 'Private Direct Note',
    category: 'Note',
    tag: 'private',
    body: 'Secret teammate handoff details',
    is_pinned: false,
    direct_status: 'pending',
    created_at: '2026-12-01T00:00:00.000Z',
    updated_at: '2026-12-01T00:00:00.000Z',
  };
  let activeSharedCaller = {
    id: 'other-uuid-3333-3333-3333-333333333333',
    email: 'other@example.com',
    display_name: 'Other Agent',
    role: 'agent',
    status: 'active',
    workspace_prefs: {},
  };
  const sharedHandler = createSharedNotesHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      const method = String(init.method || 'GET').toUpperCase();
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: activeSharedCaller.id, email: activeSharedCaller.email });
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${encodeURIComponent(activeSharedCaller.id)}`) && method === 'GET') {
        return makeResponse(200, [activeSharedCaller]);
      }
      if (target.includes('/rest/v1/shared_custom_notes?id=eq.777') && method === 'GET') {
        return makeResponse(200, [directNoteRow]);
      }
      if (target.includes('/rest/v1/shared_custom_notes') && method === 'PATCH') {
        sharedPatchCalls += 1;
        return makeResponse(200, [directNoteRow]);
      }
      return makeResponse(404, {});
    },
  });

  // Unrelated authenticated user sending empty PATCH -> 403, zero leakage, zero DB PATCH
  const idorRes = makeMockRes();
  await sharedHandler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { id: 777 },
  }), idorRes);
  assert.equal(idorRes.statusCode, 403);
  assert.equal(sharedPatchCalls, 0);
  assert.doesNotMatch(idorRes.bodyText, /Private Direct Note|Secret teammate handoff/);

  // Author sending empty PATCH -> 400 No valid changes were submitted, zero DB PATCH
  activeSharedCaller = {
    id: directNoteRow.author_id,
    email: 'author@example.com',
    display_name: 'Author Agent',
    role: 'agent',
    status: 'active',
    workspace_prefs: {},
  };
  const emptyAuthorPatchRes = makeMockRes();
  await sharedHandler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { id: 777 },
  }), emptyAuthorPatchRes);
  assert.equal(emptyAuthorPatchRes.statusCode, 400);
  assert.match(emptyAuthorPatchRes.json().error, /No valid changes/i);
  assert.equal(sharedPatchCalls, 0);

  // --- C2: Fail-closed raw workspace_prefs preserves security & adminTimeout ---
  let failRawPrefsGet = false;
  let profilePatchCalls = [];
  let profileRow = {
    id: 'agent-sec-1',
    email: 'sec@example.com',
    display_name: 'Sec Agent',
    role: 'agent',
    status: 'active',
    avatar_key: 'fox',
    workspace_prefs: {
      avatarKey: 'anime-kitsune',
      security: {
        ipLockEnabled: true,
        trustedIpHash: 'hash123',
        activeSessionId: 'sid-1',
        trustedLocation: 'Austin, US',
      },
      adminTimeout: {
        scope: 'chat',
        until: '2027-01-01T00:00:00.000Z',
        durationValue: 1,
        durationUnit: 'day',
        reason: 'QA review',
      },
    },
  };
  const makeSecFetch = () => async (url, init = {}) => {
    const target = String(url);
    const method = String(init.method || 'GET').toUpperCase();
    if (target.endsWith('/auth/v1/user')) {
      return makeResponse(200, { id: profileRow.id, email: profileRow.email });
    }
    if (target.includes('/rest/v1/profiles?id=eq.agent-sec-1&select=workspace_prefs&limit=1') && method === 'GET') {
      if (failRawPrefsGet) {
        return makeResponse(500, { message: 'transient db read error' });
      }
      return makeResponse(200, [{ workspace_prefs: profileRow.workspace_prefs }]);
    }
    if (target.includes('/rest/v1/profiles?id=eq.agent-sec-1') && method === 'GET') {
      return makeResponse(200, [profileRow]);
    }
    if (target.includes('/rest/v1/profiles?id=eq.agent-sec-1') && method === 'PATCH') {
      const body = JSON.parse(init.body || '{}');
      profilePatchCalls.push(body);
      profileRow = {
        ...profileRow,
        ...(Object.hasOwn(body, 'avatar_key') ? { avatar_key: body.avatar_key } : {}),
        ...(Object.hasOwn(body, 'display_name') ? { display_name: body.display_name } : {}),
        ...(Object.hasOwn(body, 'workspace_prefs') ? { workspace_prefs: body.workspace_prefs } : {}),
      };
      return makeResponse(200, [profileRow]);
    }
    if (target.includes('/rest/v1/testimonials') && method === 'PATCH') {
      return makeResponse(200, [{ id: 1, user_id: profileRow.id, rating: 5, best_feature: 'Five9 Chat Formatter', feedback: 'Great tool for daily shifts!' }]);
    }
    return makeResponse(404, {});
  };

  const authHandler = createAuthHandler({ env: BASE_ENV, fetchImpl: makeSecFetch() });
  const testiHandler = createTestimonialsHandler({ env: BASE_ENV, fetchImpl: makeSecFetch() });

  // 1) update-profile changing ONLY avatarKey when workspace_prefs.avatarKey exists MUST preserve security & adminTimeout
  const avOnlyRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token; jpw_sid=sid-1' },
    body: { action: 'update-profile', avatarKey: 'owl' },
  }), avOnlyRes);
  assert.equal(avOnlyRes.statusCode, 200);
  assert.equal(profilePatchCalls.length, 1);
  assert.equal(profilePatchCalls[0].workspace_prefs.avatarKey, 'owl');
  assert.equal(profilePatchCalls[0].workspace_prefs.security.trustedIpHash, 'hash123');
  assert.equal(profilePatchCalls[0].workspace_prefs.security.activeSessionId, 'sid-1');
  assert.equal(profilePatchCalls[0].workspace_prefs.adminTimeout.scope, 'chat');

  // 2) save-workspace-prefs preserves BOTH security and adminTimeout even if client tries to overwrite/omit them
  profilePatchCalls = [];
  const prefsRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token; jpw_sid=sid-1' },
    body: {
      action: 'save-workspace-prefs',
      workspacePrefs: {
        pinnedNoteIds: ['note-pay-in-full'],
        security: { ipLockEnabled: false, trustedIpHash: '' },
        adminTimeout: null,
      },
    },
  }), prefsRes);
  assert.equal(prefsRes.statusCode, 200);
  assert.equal(profilePatchCalls.length, 1);
  assert.equal(profilePatchCalls[0].workspace_prefs.security.trustedIpHash, 'hash123');
  assert.equal(profilePatchCalls[0].workspace_prefs.security.ipLockEnabled, true);
  assert.equal(profilePatchCalls[0].workspace_prefs.adminTimeout.scope, 'chat');

  // 3) Transient raw workspace_prefs GET failure -> fail closed with 503 & ZERO profile PATCHes across all 3 endpoints
  failRawPrefsGet = true;
  profilePatchCalls = [];

  const failUpdRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token; jpw_sid=sid-1' },
    body: { action: 'update-profile', avatarKey: 'cat' },
  }), failUpdRes);
  assert.equal(failUpdRes.statusCode, 503);

  const failPrefsRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token; jpw_sid=sid-1' },
    body: { action: 'save-workspace-prefs', workspacePrefs: { pinnedNoteIds: ['note-pay-in-full'] } },
  }), failPrefsRes);
  assert.equal(failPrefsRes.statusCode, 503);

  const failTestiRes = makeMockRes();
  await testiHandler(makeReq({
    method: 'PATCH',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token; jpw_sid=sid-1' },
    body: {
      rating: 5,
      bestFeature: 'Five9 Chat Formatter',
      feedback: 'Really helps speed up Five9 chats daily.',
      nickname: 'NewNick',
    },
  }), failTestiRes);
  assert.equal(failTestiRes.statusCode, 503);
  assert.equal(profilePatchCalls.length, 0, 'Fail-closed raw prefs read must never issue a profile PATCH');

  // --- H2: Large payload support for ai-assist (12k chars) & save-workspace-prefs (16 KB), strict 8 KB cap for login ---
  failRawPrefsGet = false;
  const bigNotes = Array.from({ length: 16 }, (_, idx) => ({
    id: `note-${idx}`,
    title: `Template ${idx}`,
    category: 'Script',
    body: 'A'.repeat(1000),
  }));
  const bigPrefsRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token; jpw_sid=sid-1' },
    body: { action: 'save-workspace-prefs', workspacePrefs: { customNotes: bigNotes } },
  }), bigPrefsRes);
  assert.equal(bigPrefsRes.statusCode, 200, '16 KB save-workspace-prefs payload must succeed under 72 KB cap');

  const bigLoginRes = makeMockRes();
  await authHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'login', identifier: 'agent', password: 'password123', padding: 'X'.repeat(9000) },
  }), bigLoginRes);
  assert.equal(bigLoginRes.statusCode, 400, 'Oversized (> 8 KB) login payload must be rejected with 400');

  const aiHandler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: '' },
    fetchImpl: makeSecFetch(),
  });
  const bigTranscript = 'Customer asked about payoff schedule. '.repeat(320); // ~12,160 chars (> 8 KB, < 18,000)
  assert.ok(bigTranscript.length > 10000 && bigTranscript.length < 18000);
  const bigAiRes = makeMockRes();
  await aiHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token; jpw_sid=sid-1' },
    body: { action: 'chat-summary', text: bigTranscript },
  }), bigAiRes);
  assert.equal(bigAiRes.statusCode, 200, '12,000-char chat-summary transcript must pass body-size check');
  assert.ok(bigAiRes.json().summary.length > 0);
});

test('Security Batch 6B: H3 edge IP priority & fail-closed, H4 CSRF/Content-Type, H5 timeout/logout/role sync, H6 ILIKE escape, M4 error sanitization & SSE abort', async () => {
  const sbMod = await import('../api/_supabase.mjs');
  const { createAiAssistHandler } = await import('../api/ai-assist.mjs');
  const { createSharedNotesHandler } = await import('../api/shared-notes.mjs');
  const { createAdminHandler } = await import('../api/admin.mjs');
  const { createAuthHandler } = await import('../api/auth.mjs');
  const { createRoutingLookupHandler } = await import('../api/routing-lookup.mjs');

  // --- H3: Edge IP priority & Vercel fail-closed IP lock ---
  const net = sbMod.extractClientNetworkInfo(
    makeReq({
      headers: {
        'x-forwarded-for': '198.51.100.99',
        'x-vercel-forwarded-for': '203.0.113.42, 10.0.0.1',
      },
    }),
    BASE_ENV
  );
  assert.equal(net.rawIp, '203.0.113.42', 'Must prefer x-vercel-forwarded-for over spoofed x-forwarded-for');

  const vercelNoIpRes = makeMockRes();
  const lockedSession = await sbMod.getSessionContext(
    makeReq({ headers: { cookie: 'jpw_at=valid-token; jpw_sid=sid-lock' } }),
    vercelNoIpRes,
    {
      env: { ...BASE_ENV, VERCEL: '1' },
      fetchImpl: async url => {
        const target = String(url);
        if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'agent-lock', email: 'lock@example.com' });
        if (target.includes('/rest/v1/profiles?id=eq.agent-lock')) {
          return makeResponse(200, [{
            id: 'agent-lock',
            email: 'lock@example.com',
            display_name: 'Locked Agent',
            role: 'agent',
            status: 'active',
            workspace_prefs: { security: { ipLockEnabled: true, trustedIpHash: 'trusted-hash-abc', activeSessionId: 'sid-lock' } },
          }]);
        }
        return makeResponse(404, {});
      },
    }
  );
  assert.equal(lockedSession.authenticated, false);
  assert.equal(lockedSession.reason, 'ip_mismatch', 'Missing client IP on Vercel with IP lock enabled must fail closed');

  // --- H4: checkSameOrigin (Sec-Fetch-Site & Referer) and readJsonBody Content-Type ---
  assert.equal(sbMod.checkSameOrigin(makeReq({ headers: { host: 'jp-workspace.vercel.app', 'sec-fetch-site': 'cross-site' } })), false);
  assert.equal(sbMod.checkSameOrigin(makeReq({ headers: { host: 'jp-workspace.vercel.app', 'sec-fetch-site': 'same-site' } })), false);
  assert.equal(sbMod.checkSameOrigin(makeReq({ headers: { host: 'jp-workspace.vercel.app', 'sec-fetch-site': 'same-origin' } })), true);
  assert.equal(sbMod.checkSameOrigin(makeReq({ headers: { host: 'jp-workspace.vercel.app', referer: 'https://evil.example/phish' } })), false);
  assert.equal(sbMod.checkSameOrigin(makeReq({ headers: { host: 'jp-workspace.vercel.app', referer: 'https://jp-workspace.vercel.app/#notes' } })), true);

  await assert.rejects(
    () => sbMod.readJsonBody(makeReq({ headers: { 'content-type': 'text/plain' }, body: '{"a":1}' })),
    /Unsupported content type/
  );
  await assert.rejects(
    () => sbMod.readJsonBody(makeReq({ headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: '{"a":1}' })),
    /Unsupported content type/
  );
  const parsedJson = await sbMod.readJsonBody(makeReq({ headers: { 'content-type': 'application/json; charset=utf-8' }, body: '{"a":1}' }));
  assert.deepEqual(parsedJson, { a: 1 });

  // --- H5: Server-side adminTimeout (scope: both), Supabase Admin logout, and single-admin 409 + role sync ---
  const timedOutProfile = {
    id: 'agent-to-1',
    email: 'to@example.com',
    display_name: 'Timed Out Agent',
    role: 'agent',
    status: 'active',
    workspace_prefs: {
      adminTimeout: {
        scope: 'both',
        until: new Date(Date.now() + 3600 * 1000).toISOString(),
        durationValue: 1,
        durationUnit: 'hour',
        reason: 'Policy review',
      },
    },
  };
  const timeoutFetch = async url => {
    const target = String(url);
    if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: timedOutProfile.id, email: timedOutProfile.email });
    if (target.includes(`/rest/v1/profiles?id=eq.${timedOutProfile.id}`)) return makeResponse(200, [timedOutProfile]);
    return makeResponse(404, {});
  };
  const aiTimeoutRes = makeMockRes();
  await createAiAssistHandler({ env: BASE_ENV, fetchImpl: timeoutFetch })(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { action: 'grammar', text: 'hello world' },
  }), aiTimeoutRes);
  assert.equal(aiTimeoutRes.statusCode, 403);
  assert.equal(aiTimeoutRes.json().adminTimeout.scope, 'both');

  const sharedTimeoutRes = makeMockRes();
  await createSharedNotesHandler({ env: BASE_ENV, fetchImpl: timeoutFetch })(makeReq({
    method: 'GET',
    headers: { cookie: 'jpw_at=valid-token' },
  }), sharedTimeoutRes);
  assert.equal(sharedTimeoutRes.statusCode, 403);
  assert.equal(sharedTimeoutRes.json().adminTimeout.scope, 'both');

  // Admin force-logout & suspend call Supabase Admin logout; admin-edit-user returns 409 on single-admin collision & syncs app_metadata.role
  const adminId = '11111111-1111-4111-8111-111111111111';
  const targetId = '22222222-2222-4222-8222-222222222222';
  const logoutCalls = [];
  let lastAdminUserPut = null;
  let simulateAdminConflict = false;
  const adminHandler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      const method = String(init.method || 'GET').toUpperCase();
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: adminId, email: 'admin@example.com' });
      if (target.includes(`/rest/v1/profiles?id=eq.${adminId}`) && method === 'GET') {
        return makeResponse(200, [{ id: adminId, email: 'admin@example.com', display_name: 'Admin User', role: 'admin', status: 'active', workspace_prefs: {} }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${targetId}`) && method === 'GET') {
        return makeResponse(200, [{ id: targetId, email: 'agent@example.com', display_name: 'Target Agent', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${targetId}`) && method === 'PATCH') {
        if (simulateAdminConflict) {
          return makeResponse(409, { code: '23505', message: 'duplicate key value violates unique constraint "profiles_single_admin_idx"' });
        }
        const b = JSON.parse(init.body || '{}');
        return makeResponse(200, [{ id: targetId, email: 'agent@example.com', display_name: b.display_name || 'Target Agent', role: b.role || 'agent', status: b.status || 'active', workspace_prefs: b.workspace_prefs || {} }]);
      }
      if (target.endsWith(`/auth/v1/admin/users/${targetId}/logout`) && method === 'POST') {
        logoutCalls.push(target);
        return makeResponse(204, {});
      }
      if (target.endsWith(`/auth/v1/admin/users/${targetId}`) && method === 'PUT') {
        lastAdminUserPut = JSON.parse(init.body || '{}');
        return makeResponse(200, { id: targetId });
      }
      return makeResponse(404, {});
    },
  });

  const forceRes = makeMockRes();
  await adminHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=admin-token' },
    body: { action: 'admin-force-logout', userId: targetId },
  }), forceRes);
  assert.equal(forceRes.statusCode, 200);
  assert.equal(logoutCalls.length, 1, 'admin-force-logout must call Supabase Admin user logout');

  const suspRes = makeMockRes();
  await adminHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=admin-token' },
    body: { action: 'update-user-status', userId: targetId, status: 'suspended' },
  }), suspRes);
  assert.equal(suspRes.statusCode, 200);
  assert.equal(logoutCalls.length, 2, 'Suspending a user must also revoke Supabase Admin user sessions');

  simulateAdminConflict = true;
  const conflictRes = makeMockRes();
  await adminHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=admin-token' },
    body: { action: 'admin-edit-user', userId: targetId, displayName: 'Second Admin', role: 'admin' },
  }), conflictRes);
  assert.equal(conflictRes.statusCode, 409);
  assert.match(conflictRes.json().error, /Another administrator account already exists/i);

  simulateAdminConflict = false;
  const roleSyncRes = makeMockRes();
  await adminHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=admin-token' },
    body: { action: 'admin-edit-user', userId: targetId, displayName: 'Updated Agent', role: 'agent' },
  }), roleSyncRes);
  assert.equal(roleSyncRes.statusCode, 200);
  assert.deepEqual(lastAdminUserPut?.app_metadata, { role: 'agent' });

  // --- H6: ILIKE wildcard escaping on login/register & routing-lookup q cap + escape ---
  let capturedLookupUrl = '';
  const wildcardAuthHandler = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.includes('/rest/v1/profiles') && target.includes('ilike')) {
        capturedLookupUrl = target;
        // Even if a naive backend returned 'Alex' for '____', exact JS check must reject it
        return makeResponse(200, [{ id: 'u-alex', email: 'alex@users.jpworkspace.app', workspace_prefs: { nickname: 'Alex' } }]);
      }
      return makeResponse(404, {});
    },
  });
  const wildLoginRes = makeMockRes();
  await wildcardAuthHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app' },
    body: { action: 'login', identifier: '____', password: 'password123' },
  }), wildLoginRes);
  assert.equal(wildLoginRes.statusCode, 401, 'Wildcard ____ must never match user Alex');
  assert.ok(capturedLookupUrl.includes(encodeURIComponent('\\_\\_\\_\\_')), 'Underscore wildcards must be escaped in PostgREST ilike query');

  let capturedRoutingUrl = '';
  const routingHandler = createRoutingLookupHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'u-r1', email: 'r1@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.u-r1')) {
        return makeResponse(200, [{ id: 'u-r1', email: 'r1@example.com', display_name: 'Routing Agent', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      if (target.includes('/rest/v1/fedach_banks?customer_name=ilike.')) {
        capturedRoutingUrl = target;
        return makeResponse(200, []);
      }
      return makeResponse(404, {});
    },
  });
  const longQuery = 'Chase_' + 'A'.repeat(100);
  const rRes = makeMockRes();
  await routingHandler(makeReq({
    method: 'GET',
    url: `/api/routing-lookup?q=${encodeURIComponent(longQuery)}`,
    headers: { cookie: 'jpw_at=valid-token' },
  }), rRes);
  assert.equal(rRes.statusCode, 200);
  assert.ok(capturedRoutingUrl.includes(encodeURIComponent('*Chase\\_')), 'fedach_banks ilike query must escape _');
  const decodedIlike = decodeURIComponent(capturedRoutingUrl.split('customer_name=ilike.')[1].split('&')[0]);
  assert.ok(decodedIlike.length <= 68, `Expected capped ilike pattern (<= 64 chars + escape + *), got ${decodedIlike.length}`);

  // --- M4: Sanitized upstream grammar errors & SSE reader cancel on client disconnect ---
  const errAiHandler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'sk-test-secret' },
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'u-ai', email: 'ai@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.u-ai')) {
        return makeResponse(200, [{ id: 'u-ai', email: 'ai@example.com', display_name: 'AI Agent', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      return makeResponse(502, { error: { message: 'INTERNAL_UPSTREAM_QUOTA_KEY_LEAK_XYZ' } });
    },
  });
  const gramErrRes = makeMockRes();
  await errAiHandler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { action: 'grammar', text: 'test sentence' },
  }), gramErrRes);
  assert.equal(gramErrRes.statusCode, 502);
  assert.doesNotMatch(gramErrRes.bodyText, /INTERNAL_UPSTREAM_QUOTA_KEY_LEAK_XYZ/, 'Raw upstream provider errors must never be echoed');

  // SSE disconnect cancels upstream reader cleanly
  let readerCancelled = false;
  let readCount = 0;
  let closeListeners = [];
  const sseReq = {
    ...makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
      body: { action: 'chat-summary', text: 'Customer asked about next payment date.', stream: true },
    }),
    on(evt, fn) { if (evt === 'close') closeListeners.push(fn); },
    off(evt, fn) { if (evt === 'close') closeListeners = closeListeners.filter(f => f !== fn); },
  };
  const sseRes = {
    ...makeMockRes(),
    writableEnded: false,
    chunks: [],
    write(chunk) { this.chunks.push(String(chunk)); },
    end() { this.writableEnded = true; },
  };
  const enc = new TextEncoder();
  const sseAiHandler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'sk-test-secret' },
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'u-ai', email: 'ai@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.u-ai')) {
        return makeResponse(200, [{ id: 'u-ai', email: 'ai@example.com', display_name: 'AI Agent', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      return {
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'text/event-stream' }),
        body: {
          getReader() {
            return {
              async read() {
                readCount += 1;
                if (readCount === 1) {
                  return { done: false, value: enc.encode('data: {"choices":[{"delta":{"content":"First chunk"}}]}\n\n') };
                }
                // Simulate client closing connection while waiting for chunk 2
                closeListeners.slice().forEach(fn => fn());
                return { done: true, value: undefined };
              },
              async cancel() {
                readerCancelled = true;
              },
            };
          },
        },
      };
    },
  });
  await sseAiHandler(sseReq, sseRes);
  assert.equal(readerCancelled, true, 'Upstream SSE reader must be cancelled when client closes connection');
  assert.equal(closeListeners.length, 0, 'Close listener must be cleaned up in finally');
});

test('Security Batch 6C: Postgres hardening migration (M1/M2/M3) and slim JSONB subkey projections across multi-user list endpoints', async () => {
  const { createAuthHandler } = await import('../api/auth.mjs');
  const { createTestimonialsHandler } = await import('../api/testimonials.mjs');
  const { createUpdatesHandler } = await import('../api/updates.mjs');
  const { createSharedNotesHandler } = await import('../api/shared-notes.mjs');

  // 1) Verify SQL migration contents
  const migPath = path.resolve(__dirname, '../supabase/migrations/20261206000001_security_rls_grants_indexes.sql');
  const sql = fs.readFileSync(migPath, 'utf8');
  assert.equal(new RegExp('\\u2014|&' + 'mdash;').test(sql), false, 'Migration must contain zero em dashes');
  assert.doesNotMatch(sql, /\bconcurrently\b/i, 'Migration must not use CREATE INDEX CONCURRENTLY inside transaction');

  assert.match(sql, /alter function public\.workspace_usage_sync\(text, text, text, text, text, text, text, text, text, text\)\s+set search_path = public, pg_temp;/i);
  assert.match(sql, /alter function public\.record_unique_visitor\(text, text, boolean\)\s+set search_path = public, pg_temp;/i);

  const serverTables = [
    'profiles',
    'invite_codes',
    'tool_usage_events',
    'site_updates',
    'testimonials',
    'fedach_banks',
    'shared_custom_notes',
    'workspace_live_presence',
    'workspace_usage_counters',
    'workspace_usage_dedupe',
    'workspace_unique_visitors',
  ];
  for (const tbl of serverTables) {
    assert.match(sql, new RegExp(`revoke all on table public\\.${tbl} from public, anon, authenticated;`, 'i'), `Must revoke direct grants on ${tbl}`);
    assert.match(sql, new RegExp(`grant all on table public\\.${tbl} to service_role;`, 'i'), `Must preserve service_role grant on ${tbl}`);
  }

  assert.match(sql, /add constraint site_updates_summary_length_check/i);
  assert.match(sql, /category = 'announcement' and char_length\(trim\(summary\)\) between 3 and 2000/i);
  assert.match(sql, /create extension if not exists pg_trgm;/i);
  assert.match(sql, /create index if not exists fedach_banks_customer_name_trgm_idx[\s\S]*using gin \(customer_name gin_trgm_ops\)/i);
  assert.match(sql, /create index if not exists tool_usage_events_user_created_idx[\s\S]*on public\.tool_usage_events \(user_id, created_at desc\)/i);

  // 2) Verify all 5 multi-user list queries use slim pref_* projections (never full workspace_prefs) and render flat projected rows accurately
  const capturedProfileUrls = [];
  const callerId = '33333333-3333-4333-8333-333333333333';
  const flatProjectedRow = {
    id: '44444444-4444-4444-8444-444444444444',
    display_name: 'Taylor Fullname',
    role: 'agent',
    status: 'active',
    avatar_key: 'fox',
    created_at: '2026-12-01T00:00:00.000Z',
    pref_nickname: 'TayAce',
    pref_agent_type: 'chat',
    pref_avatar_key: 'cyber-shiba',
    pref_review_name_mode: 'nickname',
    pref_drill_stats: { bestScore: 155, bestStreak: 8, bestAccuracy: 100, totalRuns: 4, totalCorrect: 24, badges: ['first-spark', 'sprint-ace'], equippedBadges: ['sprint-ace'] },
  };
  const sharedFetch = async url => {
    const target = String(url);
    if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: callerId, email: 'caller@example.com' });
    if (target.includes(`/rest/v1/profiles?id=eq.${callerId}`)) {
      return makeResponse(200, [{ id: callerId, email: 'caller@example.com', display_name: 'Caller', role: 'agent', status: 'active', workspace_prefs: {} }]);
    }
    if (target.includes('/rest/v1/profiles?')) {
      capturedProfileUrls.push(target);
      return makeResponse(200, [flatProjectedRow]);
    }
    if (target.includes('/rest/v1/testimonials?')) {
      return makeResponse(200, [{ id: 10, user_id: flatProjectedRow.id, rating: 5, best_feature: 'Five9 Chat Formatter', feedback: 'Fastest tool on the floor!', created_at: '2026-12-01T00:00:00.000Z' }]);
    }
    if (target.includes('/rest/v1/site_updates?')) {
      return makeResponse(200, [{ id: 20, title: 'Release 2.7', summary: 'Faster workspace everywhere.', category: 'feature', version_tag: 'v2.7', is_pinned: true, published_by: flatProjectedRow.id, created_at: '2026-12-01T00:00:00.000Z' }]);
    }
    if (target.includes('/rest/v1/shared_custom_notes?')) {
      return makeResponse(200, [{ id: 30, author_id: flatProjectedRow.id, recipient_id: null, share_scope: 'team', title: 'Greeting', category: 'Script', tag: 'chat', body: 'Hello!', is_pinned: false, direct_status: 'accepted', created_at: '2026-12-01T00:00:00.000Z' }]);
    }
    return makeResponse(404, {});
  };

  // a) drill-leaderboard
  const lbRes = makeMockRes();
  await createAuthHandler({ env: BASE_ENV, fetchImpl: sharedFetch })(makeReq({ method: 'GET', url: '/api/auth?view=drill-leaderboard' }), lbRes);
  assert.equal(lbRes.statusCode, 200);
  const lbEntry = lbRes.json().leaderboard[0];
  assert.equal(lbEntry.publicName, 'TayAce');
  assert.equal(lbEntry.avatarKey, 'cyber-shiba');
  assert.equal(lbEntry.agentType, 'chat');
  assert.equal(lbEntry.bestScore, 155);

  // b) team-directory
  const dirRes = makeMockRes();
  await createAuthHandler({ env: BASE_ENV, fetchImpl: sharedFetch })(makeReq({ method: 'GET', url: '/api/auth?view=team-directory', headers: { cookie: 'jpw_at=valid' } }), dirRes);
  assert.equal(dirRes.statusCode, 200);
  const member = dirRes.json().members[0];
  assert.equal(member.publicName, 'TayAce');
  assert.equal(member.avatarKey, 'cyber-shiba');
  assert.equal(member.agentType, 'chat');

  // c) testimonials
  const tRes = makeMockRes();
  await createTestimonialsHandler({ env: BASE_ENV, fetchImpl: sharedFetch })(makeReq({ method: 'GET' }), tRes);
  assert.equal(tRes.statusCode, 200);
  const tItem = tRes.json().testimonials[0];
  assert.equal(tItem.authorName, 'TayAce');
  assert.equal(tItem.authorAvatarKey, 'cyber-shiba');
  assert.equal(tItem.authorAgentType, 'chat');

  // d) updates
  const uRes = makeMockRes();
  await createUpdatesHandler({ env: BASE_ENV, fetchImpl: sharedFetch })(makeReq({ method: 'GET', headers: { cookie: 'jpw_at=valid' } }), uRes);
  assert.equal(uRes.statusCode, 200);
  const uItem = uRes.json().updates[0];
  assert.equal(uItem.authorName, 'TayAce');
  assert.equal(uItem.authorAvatarKey, 'cyber-shiba');

  // e) shared-notes
  const sRes = makeMockRes();
  await createSharedNotesHandler({ env: BASE_ENV, fetchImpl: sharedFetch })(makeReq({ method: 'GET', headers: { cookie: 'jpw_at=valid' } }), sRes);
  assert.equal(sRes.statusCode, 200);
  assert.equal(sRes.json().teamNotes[0].authorName, 'TayAce');
  assert.equal(sRes.json().teamNotes[0].authorAvatarKey, 'cyber-shiba');
  assert.equal(sRes.json().teammates[0].displayName, 'TayAce');

  // Confirm all 5 list queries used JSONB subkey projections and NONE selected raw workspace_prefs
  assert.equal(capturedProfileUrls.length, 5);
  for (const u of capturedProfileUrls) {
    assert.match(u, /workspace_prefs->>/, `Expected JSONB subkey projection in ${u}`);
    assert.doesNotMatch(u, /,workspace_prefs(?:,|&|$)/, `Must not select full workspace_prefs blob in ${u}`);
  }
});

test('Security Batch 6D: Supabase rate limiting (H1), HSTS header, redacted chat-summary fallback, UUID user-stats & logout session clear (L2)', async () => {
  const { createAiAssistHandler } = await import('../api/ai-assist.mjs');
  const { createAuthHandler } = await import('../api/auth.mjs');
  const { createRoutingLookupHandler } = await import('../api/routing-lookup.mjs');
  const { createAdminHandler } = await import('../api/admin.mjs');
  const usageMod = await import('../api/usage.mjs');

  // 1) Verify SQL migration 20261206000002_api_rate_limits.sql
  const migPath = path.resolve(__dirname, '../supabase/migrations/20261206000002_api_rate_limits.sql');
  const sql = fs.readFileSync(migPath, 'utf8');
  assert.equal(new RegExp('\\u2014|&' + 'mdash;').test(sql), false, 'Rate-limit migration must contain zero em dashes');
  assert.match(sql, /create table if not exists public\.api_rate_limits/i);
  assert.match(sql, /alter table public\.api_rate_limits enable row level security;/i);
  assert.match(sql, /revoke all on table public\.api_rate_limits from public, anon, authenticated;/i);
  assert.match(sql, /grant all on table public\.api_rate_limits to service_role;/i);
  assert.match(sql, /create or replace function public\.check_api_rate_limit\([\s\S]*security definer[\s\S]*set search_path = public, pg_temp/i);
  assert.match(sql, /on conflict \(bucket_key\) do update/i);
  assert.match(sql, /revoke all on function public\.check_api_rate_limit\(text, integer, integer\)\s+from public, anon, authenticated;/i);
  assert.match(sql, /grant execute on function public\.check_api_rate_limit\(text, integer, integer\)\s+to service_role;/i);

  const userId = '55555555-5555-4555-8555-555555555555';

  // 2) POST /api/ai-assist returns 429 + Retry-After when rate-limited, and fails open on 404 RPC
  const aiBlocked = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-ai-key' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: userId, email: 'agent@example.com' });
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`)) {
        return makeResponse(200, [{ id: userId, email: 'agent@example.com', display_name: 'Agent', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        const body = JSON.parse(init.body || '{}');
        assert.equal(body.p_bucket_key, `ai:min:${userId}`);
        return makeResponse(200, { allowed: false, count: 21, remaining: 0, retryAfterSec: 42 });
      }
      throw new Error(`Unexpected upstream call when rate-limited: ${target}`);
    },
  });
  const ai429Res = makeMockRes();
  await aiBlocked(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: { action: 'grammar', text: 'hello world' },
  }), ai429Res);
  assert.equal(ai429Res.statusCode, 429);
  assert.equal(ai429Res.getHeader('retry-after'), '42');

  // Fail open on 404 RPC + redacted chat-summary local fallback (no apiKey)
  const aiOpen = createAiAssistHandler({
    env: { ...BASE_ENV },
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: userId, email: 'agent@example.com' });
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`)) {
        return makeResponse(200, [{ id: userId, email: 'agent@example.com', display_name: 'Agent', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        return makeResponse(404, { message: 'function not found' });
      }
      return makeResponse(404, {});
    },
  });
  const aiSummaryRes = makeMockRes();
  await aiOpen(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-token' },
    body: {
      action: 'chat-summary',
      text: 'Customer: My SSN is 123-45-6789, email is jane.doe@example.com, phone 555-234-5678 and I want to pay off my loan today.\nAgent: Thank you, I can help with your payoff quote.',
    },
  }), aiSummaryRes);
  assert.equal(aiSummaryRes.statusCode, 200);
  const summaryText = String(aiSummaryRes.json().summary || '');
  assert.equal(aiSummaryRes.json().fallback, true);
  assert.ok(!summaryText.includes('123-45-6789'), 'Fallback summary must redact SSN');
  assert.ok(!summaryText.includes('jane.doe@example.com'), 'Fallback summary must redact email');
  assert.ok(!summaryText.includes('555-234-5678'), 'Fallback summary must redact phone');

  // 3) POST /api/auth login & register return 429 + Retry-After when rate-limited by IP hash
  const authRateLimited = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        const body = JSON.parse(init.body || '{}');
        assert.match(body.p_bucket_key, /^auth:(login|register):[a-f0-9]{32}$/);
        return makeResponse(200, { allowed: false, count: 11, remaining: 0, retryAfterSec: 55 });
      }
      throw new Error(`Auth should not query Supabase when rate-limited: ${target}`);
    },
  });
  for (const payload of [
    { action: 'login', email: 'a@example.com', password: 'password123' },
    { action: 'register', displayName: 'Test User', email: 'new@example.com', password: 'password123', inviteCode: 'ABCD-1234-EFGH' },
  ]) {
    const authRes = makeMockRes();
    await authRateLimited(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        'x-vercel-forwarded-for': '203.0.113.77',
      },
      body: payload,
    }), authRes);
    assert.equal(authRes.statusCode, 429, `Expected 429 for ${payload.action}`);
    assert.equal(authRes.getHeader('retry-after'), '55');
  }

  // 4) POST /api/auth logout clears workspace_prefs.security.activeSessionId server-side and clears cookies
  let logoutPatchedPrefs = null;
  const authLogout = createAuthHandler({
    env: BASE_ENV,
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      const method = String(init.method || 'GET').toUpperCase();
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: userId, email: 'agent@example.com' });
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`) && method === 'GET') {
        return makeResponse(200, [{
          id: userId,
          email: 'agent@example.com',
          display_name: 'Agent',
          role: 'agent',
          status: 'active',
          workspace_prefs: {
            nickname: 'AgentNick',
            security: {
              ipLockEnabled: true,
              trustedIpHash: 'trusted-hash-1',
              trustedLocation: 'Austin, US',
              boundAt: '2026-12-01T00:00:00.000Z',
              activeSessionId: 'active-sid-999',
              lastBlockedLocation: '',
              lastBlockedAt: null,
            },
          },
        }]);
      }
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`) && method === 'PATCH') {
        logoutPatchedPrefs = JSON.parse(init.body || '{}').workspace_prefs;
        return makeResponse(204, null);
      }
      if (target.endsWith('/auth/v1/logout')) return makeResponse(204, null);
      return makeResponse(404, {});
    },
  });
  const logoutRes = makeMockRes();
  await authLogout(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      cookie: 'jpw_at=valid-token; jpw_sid=active-sid-999',
    },
    body: { action: 'logout' },
  }), logoutRes);
  assert.equal(logoutRes.statusCode, 200);
  assert.equal(logoutRes.json().authenticated, false);
  assert.ok(logoutPatchedPrefs, 'Logout must PATCH workspace_prefs to clear activeSessionId');
  assert.equal(logoutPatchedPrefs.security.activeSessionId, '');
  assert.equal(logoutPatchedPrefs.security.trustedIpHash, 'trusted-hash-1');
  assert.equal(logoutPatchedPrefs.nickname, 'AgentNick');
  const setCookies = logoutRes.getHeader('set-cookie');
  assert.ok(Array.isArray(setCookies) && setCookies.length === 3 && setCookies.every(c => c.includes('Max-Age=0')));

  // 5) GET /api/routing-lookup skips external API Ninjas and returns 429 when rate-limited
  let externalNinjaCalled = false;
  const routingHandler = createRoutingLookupHandler({
    env: { ...BASE_ENV, API_NINJAS_KEY: 'ninja-test-key' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: userId, email: 'agent@example.com' });
      if (target.includes(`/rest/v1/profiles?id=eq.${userId}`)) {
        return makeResponse(200, [{ id: userId, email: 'agent@example.com', display_name: 'Agent', role: 'agent', status: 'active', workspace_prefs: {} }]);
      }
      if (target.includes('/rest/v1/fedach_banks?routing_number=eq.021000021')) {
        return makeResponse(200, []);
      }
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        const body = JSON.parse(init.body || '{}');
        assert.equal(body.p_bucket_key, `routing:ext:${userId}`);
        return makeResponse(200, { allowed: false, count: 16, remaining: 0, retryAfterSec: 30 });
      }
      if (target.startsWith('https://api.api-ninjas.com/')) {
        externalNinjaCalled = true;
        return makeResponse(200, []);
      }
      return makeResponse(404, {});
    },
  });
  const routingRes = makeMockRes();
  await routingHandler(makeReq({
    method: 'GET',
    url: '/api/routing-lookup?routing=021000021',
    headers: { cookie: 'jpw_at=valid-token' },
  }), routingRes);
  assert.equal(routingRes.statusCode, 429);
  assert.equal(routingRes.getHeader('retry-after'), '30');
  assert.equal(externalNinjaCalled, false, 'External API Ninjas must not be called when rate-limited');

  // 6) POST /api/usage returns 429 + Retry-After when rate-limited on Supabase path
  const origSbUrl = process.env.SUPABASE_URL;
  const origSbPub = process.env.SUPABASE_PUBLISHABLE_KEY;
  const origSbSec = process.env.SUPABASE_SECRET_KEY;
  const origFetch = globalThis.fetch;
  process.env.SUPABASE_URL = BASE_ENV.SUPABASE_URL;
  process.env.SUPABASE_PUBLISHABLE_KEY = BASE_ENV.SUPABASE_PUBLISHABLE_KEY;
  process.env.SUPABASE_SECRET_KEY = BASE_ENV.SUPABASE_SECRET_KEY;
  let usageSyncCalled = false;
  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
      const body = JSON.parse(init.body || '{}');
      assert.match(body.p_bucket_key, /^usage:post:[a-f0-9]{32}$/);
      return makeResponse(200, { allowed: false, count: 61, remaining: 0, retryAfterSec: 19 });
    }
    if (target.endsWith('/rest/v1/rpc/workspace_usage_sync')) {
      usageSyncCalled = true;
    }
    return makeResponse(404, {});
  };
  try {
    const usageRes = makeMockRes();
    await usageMod.default(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        'x-vercel-forwarded-for': '198.51.100.22',
      },
      body: {
        action: 'heartbeat',
        clientId: 'anon_client_1234567890',
        tabId: 'tab_1234567890abcdef',
        tool: 'workspace',
      },
    }), usageRes);
    assert.equal(usageRes.statusCode, 429);
    assert.equal(usageRes.getHeader('retry-after'), '19');
    assert.equal(usageSyncCalled, false, 'workspace_usage_sync must not run when rate-limited');
  } finally {
    if (origSbUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = origSbUrl;
    if (origSbPub === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY; else process.env.SUPABASE_PUBLISHABLE_KEY = origSbPub;
    if (origSbSec === undefined) delete process.env.SUPABASE_SECRET_KEY; else process.env.SUPABASE_SECRET_KEY = origSbSec;
    globalThis.fetch = origFetch;
  }

  // 7) vercel.json contains HSTS header & GET /api/admin?view=user-stats rejects non-UUID userId with 400
  const vercelJson = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../vercel.json'), 'utf8'));
  const rootHeaders = vercelJson.headers.find(h => h.source === '/(.*)')?.headers || [];
  const hsts = rootHeaders.find(h => h.key === 'Strict-Transport-Security');
  assert.ok(hsts, 'vercel.json must define Strict-Transport-Security');
  assert.equal(hsts.value, 'max-age=63072000; includeSubDomains');

  const adminHandler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) return makeResponse(200, { id: 'admin-uid-1', email: 'admin@example.com' });
      if (target.includes('/rest/v1/profiles?id=eq.admin-uid-1')) {
        return makeResponse(200, [{ id: 'admin-uid-1', email: 'admin@example.com', display_name: 'Admin', role: 'admin', status: 'active' }]);
      }
      return makeResponse(404, {});
    },
  });
  const nonUuidRes = makeMockRes();
  await adminHandler(makeReq({
    method: 'GET',
    url: '/api/admin?view=user-stats&userId=not-a-uuid',
    headers: { cookie: 'jpw_at=valid-admin' },
  }), nonUuidRes);
  assert.equal(nonUuidRes.statusCode, 400);
});

test('Public Freemium Batch 7B: Server-enforced Guest AI Trials (5 independent 10/24h per-button pools), fail-closed RPC check, char caps, and GET trial-status', async () => {
  const { createAiAssistHandler, GUEST_COOKIE_NAME, GUEST_TRIAL_CONFIG } = await import('../api/ai-assist.mjs');
  assert.equal(GUEST_COOKIE_NAME, 'jpw_guest_id');
  assert.equal(GUEST_TRIAL_CONFIG.grammar.group, 'grammar');
  assert.equal(GUEST_TRIAL_CONFIG.grammar.limit, 10);
  assert.equal(GUEST_TRIAL_CONFIG['reply-copilot'].group, 'copilot');
  assert.equal(GUEST_TRIAL_CONFIG['reply-copilot'].limit, 10);
  assert.equal(GUEST_TRIAL_CONFIG['scratchpad-note'].group, 'companion-note');
  assert.equal(GUEST_TRIAL_CONFIG['scratchpad-note'].limit, 10);
  assert.equal(GUEST_TRIAL_CONFIG['chat-summary'].group, 'fmt-summary');
  assert.equal(GUEST_TRIAL_CONFIG['chat-summary'].limit, 10);
  assert.equal(GUEST_TRIAL_CONFIG['transcript-to-note'].group, 'fmt-draft');
  assert.equal(GUEST_TRIAL_CONFIG['transcript-to-note'].limit, 10);

  const buckets = new Map();
  let upstreamCalls = 0;
  let lastUpstreamPrompt = '';

  const handler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-guest-ai-key', SEVENAPI_BASE_URL: 'https://7api.st/v1' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        const { p_bucket_key, p_max_requests, p_window_sec } = JSON.parse(init.body || '{}');
        const nextCount = (buckets.get(p_bucket_key) || 0) + 1;
        buckets.set(p_bucket_key, nextCount);
        const allowed = nextCount <= p_max_requests;
        return makeResponse(200, {
          allowed,
          count: nextCount,
          remaining: Math.max(0, p_max_requests - nextCount),
          retryAfterSec: allowed ? 0 : p_window_sec,
        });
      }
      if (target.includes('/rest/v1/api_rate_limits?')) {
        const futureIso = new Date(Date.now() + 3600000).toISOString();
        const rows = [];
        for (const [k, count] of buckets.entries()) {
          if (target.includes(encodeURIComponent(k)) || decodeURIComponent(target).includes(k)) {
            rows.push({ bucket_key: k, request_count: count, expires_at: futureIso });
          }
        }
        return makeResponse(200, rows);
      }
      if (target === 'https://7api.st/v1/chat/completions') {
        upstreamCalls++;
        const payload = JSON.parse(init.body || '{}');
        lastUpstreamPrompt = payload.messages?.[1]?.content || '';
        const sys = payload.messages?.[0]?.content || '';
        if (sys.includes('replies')) {
          return makeResponse(200, {
            choices: [{
              message: {
                content: JSON.stringify({
                  replies: [
                    { style: 'empathetic', label: 'Warm & Empathetic', text: 'I understand how frustrating that feels. Let me check this right away.' },
                  ],
                }),
              },
            }],
          });
        }
        if (sys.includes('EPIC') || sys.includes('account notes')) {
          return makeResponse(200, {
            choices: [{ message: { content: 'Customer requested a payoff quote via ACH.' } }],
          });
        }
        return makeResponse(200, {
          choices: [{ message: { content: JSON.stringify({ corrected: 'Your payment is confirmed.', changes: ['Fixed grammar.'] }) } }],
        });
      }
      return makeResponse(404, {});
    },
  });

  // 1) Guest Grammar checks 1..10 succeed, issue HttpOnly jpw_guest_id cookie, mask PII, and decrement X-JP-Trial-Remaining
  let guestCookiePair = '';
  for (let i = 1; i <= 10; i++) {
    const res = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        'x-vercel-forwarded-for': '203.0.113.88',
        ...(guestCookiePair ? { cookie: guestCookiePair } : {}),
      },
      body: { action: 'grammar', mode: 'grammar', text: `ur payment is confirm call 555-234-5678 try ${i}` },
    }), res);
    assert.equal(res.statusCode, 200, `Grammar guest try #${i} must succeed`);
    assert.equal(res.getHeader('x-jp-trial-group'), 'grammar');
    assert.equal(res.getHeader('x-jp-trial-limit'), '10');
    assert.equal(res.getHeader('x-jp-trial-remaining'), String(10 - i));
    assert.equal(res.json().trial.remaining, 10 - i);
    assert.doesNotMatch(lastUpstreamPrompt, /555-234-5678/, 'Guest grammar prompt must redact PII');
    if (i === 1) {
      const setCookies = res.getHeader('set-cookie');
      assert.ok(Array.isArray(setCookies) && setCookies.some(c => c.startsWith('jpw_guest_id=') && c.includes('HttpOnly')));
      guestCookiePair = setCookies.find(c => c.startsWith('jpw_guest_id=')).split(';')[0];
    }
  }
  assert.equal(upstreamCalls, 10);

  // Check #11 returns 401 GUEST_TRIAL_EXHAUSTED with zero upstream AI call
  const g11Res = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      'x-vercel-forwarded-for': '203.0.113.88',
      cookie: guestCookiePair,
    },
    body: { action: 'grammar', mode: 'grammar', text: 'one more check please' },
  }), g11Res);
  assert.equal(g11Res.statusCode, 401);
  assert.equal(g11Res.json().code, 'GUEST_TRIAL_EXHAUSTED');
  assert.match(g11Res.json().error, /all 10 free Grammar checks/i);
  assert.equal(g11Res.json().trial.limit, 10);
  assert.equal(g11Res.json().trial.remaining, 0);
  assert.equal(upstreamCalls, 10, 'Exhausted guest must not invoke upstream 7api.st');

  // 2) Reply Co-Pilot has its OWN independent 10-try pool ('copilot') even after Grammar is exhausted
  for (let idx = 1; idx <= 10; idx++) {
    const cRes = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        'x-vercel-forwarded-for': '203.0.113.88',
        cookie: guestCookiePair,
      },
      body: { action: 'reply-copilot', intent: 'deescalate', text: `Why was I charged twice? try ${idx}` },
    }), cRes);
    assert.equal(cRes.statusCode, 200, `Reply Co-Pilot try #${idx} must succeed`);
    assert.equal(cRes.getHeader('x-jp-trial-group'), 'copilot');
    assert.equal(cRes.getHeader('x-jp-trial-limit'), '10');
    assert.equal(cRes.getHeader('x-jp-trial-remaining'), String(10 - idx));
    assert.equal(cRes.json().trial.remaining, 10 - idx);
  }
  const copilot11Res = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      'x-vercel-forwarded-for': '203.0.113.88',
      cookie: guestCookiePair,
    },
    body: { action: 'reply-copilot', intent: 'general', text: '11th copilot try' },
  }), copilot11Res);
  assert.equal(copilot11Res.statusCode, 401);
  assert.equal(copilot11Res.json().code, 'GUEST_TRIAL_EXHAUSTED');
  assert.match(copilot11Res.json().error, /all 10 free Reply Co-Pilot tries/i);
  assert.equal(upstreamCalls, 20);

  // 2b) AI Note Polish ('scratchpad-note' -> 'companion-note') STILL has all 10 tries independently!
  for (let idx = 1; idx <= 10; idx++) {
    const nRes = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        'x-vercel-forwarded-for': '203.0.113.88',
        cookie: guestCookiePair,
      },
      body: { action: 'scratchpad-note', text: `cx called rqst pif ach tomorrow try ${idx}` },
    }), nRes);
    assert.equal(nRes.statusCode, 200, `AI Note Polish try #${idx} must succeed independently`);
    assert.equal(nRes.getHeader('x-jp-trial-group'), 'companion-note');
    assert.equal(nRes.getHeader('x-jp-trial-limit'), '10');
    assert.equal(nRes.getHeader('x-jp-trial-remaining'), String(10 - idx));
  }
  const note11Res = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      'x-vercel-forwarded-for': '203.0.113.88',
      cookie: guestCookiePair,
    },
    body: { action: 'scratchpad-note', text: 'another note attempt' },
  }), note11Res);
  assert.equal(note11Res.statusCode, 401);
  assert.equal(note11Res.json().code, 'GUEST_TRIAL_EXHAUSTED');
  assert.match(note11Res.json().error, /all 10 free AI Note Polish tries/i);
  assert.equal(upstreamCalls, 30);

  // 3) GET /api/ai-assist?view=trial-status returns read-only counts for all 5 independent buckets
  const statusRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/ai-assist?view=trial-status',
    headers: {
      'x-vercel-forwarded-for': '203.0.113.88',
      cookie: guestCookiePair,
    },
  }), statusRes);
  assert.equal(statusRes.statusCode, 200);
  const stTrials = statusRes.json().trials;
  assert.equal(statusRes.json().authenticated, false);
  assert.equal(stTrials.grammar.remaining, 0);
  assert.equal(stTrials.copilot.remaining, 0);
  assert.equal(stTrials['companion-note'].remaining, 0);
  assert.equal(stTrials['fmt-summary'].limit, 10);
  assert.equal(stTrials['fmt-summary'].remaining, 10);
  assert.equal(stTrials['fmt-draft'].limit, 10);
  assert.equal(stTrials['fmt-draft'].remaining, 10);

  // 4) AI Summary ('chat-summary' -> 'fmt-summary') and Draft EPIC Note ('transcript-to-note' -> 'fmt-draft') each get 10 independent tries
  for (let i = 0; i < 10; i++) {
    const sRes = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        'x-vercel-forwarded-for': '203.0.113.88',
        cookie: guestCookiePair,
      },
      body: { action: 'chat-summary', text: `Customer: My SSN is 123-45-6789 and I need a payoff quote (${i + 1}).\nAdvice: Sure, let me help.` },
    }), sRes);
    assert.equal(sRes.statusCode, 200, `AI Summary try #${i + 1} must succeed`);
    assert.equal(sRes.getHeader('x-jp-trial-group'), 'fmt-summary');
    assert.equal(sRes.getHeader('x-jp-trial-remaining'), String(9 - i));
    if (i === 0) {
      assert.ok(!lastUpstreamPrompt.includes('123-45-6789'), 'Guest chat-summary MUST redact SSN before upstream');
    }
  }
  const sum11Res = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      'x-vercel-forwarded-for': '203.0.113.88',
      cookie: guestCookiePair,
    },
    body: { action: 'chat-summary', text: 'Customer: hello\nAdvice: hi' },
  }), sum11Res);
  assert.equal(sum11Res.statusCode, 401);
  assert.equal(sum11Res.json().code, 'GUEST_TRIAL_EXHAUSTED');
  assert.match(sum11Res.json().error, /all 10 free AI Summary tries/i);
  assert.equal(upstreamCalls, 40);

  // Draft EPIC Note STILL has all 10 tries after AI Summary is exhausted!
  for (let i = 0; i < 10; i++) {
    const dRes = makeMockRes();
    await handler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        'x-vercel-forwarded-for': '203.0.113.88',
        cookie: guestCookiePair,
      },
      body: { action: 'transcript-to-note', text: `Customer: Call me at 555-234-5678 about ACH (${i + 1}).\nAdvice: Reviewed ACH details.` },
    }), dRes);
    assert.equal(dRes.statusCode, 200, `Draft EPIC Note try #${i + 1} must succeed independently`);
    assert.equal(dRes.getHeader('x-jp-trial-group'), 'fmt-draft');
    assert.equal(dRes.getHeader('x-jp-trial-remaining'), String(9 - i));
    if (i === 0) {
      assert.ok(!lastUpstreamPrompt.includes('555-234-5678'), 'Guest transcript-to-note MUST redact phone before upstream');
    }
  }
  const draft11Res = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      'x-vercel-forwarded-for': '203.0.113.88',
      cookie: guestCookiePair,
    },
    body: { action: 'transcript-to-note', text: 'Customer: hello\nAdvice: hi' },
  }), draft11Res);
  assert.equal(draft11Res.statusCode, 401);
  assert.equal(draft11Res.json().code, 'GUEST_TRIAL_EXHAUSTED');
  assert.match(draft11Res.json().error, /all 10 free Draft EPIC Note tries/i);
  assert.equal(upstreamCalls, 50);

  // Unknown actions still stay strictly auth-locked (401) immediately for guests
  const unknownGuestRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', 'x-vercel-forwarded-for': '198.51.100.12' },
    body: { action: 'unknown-action', text: 'test' },
  }), unknownGuestRes);
  assert.equal(unknownGuestRes.statusCode, 401);

  // 5) Strict guest char caps (> 2500 grammar, > 1500 companion, > 4000 formatter) return 400
  const longGramRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', 'x-vercel-forwarded-for': '198.51.100.15' },
    body: { action: 'grammar', text: 'a'.repeat(2501) },
  }), longGramRes);
  assert.equal(longGramRes.statusCode, 400);

  const longCompRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', 'x-vercel-forwarded-for': '198.51.100.15' },
    body: { action: 'reply-copilot', text: 'b'.repeat(1501) },
  }), longCompRes);
  assert.equal(longCompRes.statusCode, 400);

  const longFmtRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', 'x-vercel-forwarded-for': '198.51.100.15' },
    body: { action: 'chat-summary', text: 'c'.repeat(4001) },
  }), longFmtRes);
  assert.equal(longFmtRes.statusCode, 400);

  // 6) FAIL CLOSED: If check_api_rate_limit returns 500 or 404, guest MUST get 401 and 0 upstream calls
  for (const failStatus of [500, 404]) {
    let failUpstreamCalled = false;
    const failClosedHandler = createAiAssistHandler({
      env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-key' },
      fetchImpl: async url => {
        const target = String(url);
        if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
          return makeResponse(failStatus, { message: 'unavailable' });
        }
        if (target.includes('chat/completions')) {
          failUpstreamCalled = true;
        }
        return makeResponse(200, {});
      },
    });
    const fcRes = makeMockRes();
    await failClosedHandler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app', 'x-vercel-forwarded-for': '198.51.100.99' },
      body: { action: 'grammar', text: 'test fail closed' },
    }), fcRes);
    assert.equal(fcRes.statusCode, 401, `Guest trial must fail closed with 401 when RPC returns ${failStatus}`);
    assert.equal(failUpstreamCalled, false, 'Fail-closed guest check must NEVER hit upstream AI');
  }
});

test('Public Freemium Batch 7C: Fail-closed 10 free guest Bank Routing lookups, checksum-before-credit, no external API Ninjas, and auth-locked ?q= search', async () => {
  const { createRoutingLookupHandler, GUEST_ROUTING_TRIAL } = await import('../api/routing-lookup.mjs');
  assert.equal(GUEST_ROUTING_TRIAL.group, 'routing');
  assert.equal(GUEST_ROUTING_TRIAL.limit, 10);

  const buckets = new Map();
  let rpcCalls = 0;
  let ninjaCalls = 0;
  let fedachCalls = 0;
  const bofaRow = {
    routing_number: '121000358',
    office_code: 'O',
    servicing_frb: '121000374',
    record_type: '1',
    new_routing_number: '000000000',
    customer_name: 'BANK OF AMERICA, N.A.',
    address: '8001 VILLA PARK DR',
    city: 'HENRICO',
    state_code: 'VA',
    zip_code: '23228',
    phone: '(800) 432-1000',
  };

  const handler = createRoutingLookupHandler({
    env: { ...BASE_ENV, API_NINJAS_KEY: 'secret-ninja-key' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        rpcCalls++;
        const { p_bucket_key, p_max_requests, p_window_sec } = JSON.parse(init.body || '{}');
        const nextCount = (buckets.get(p_bucket_key) || 0) + 1;
        buckets.set(p_bucket_key, nextCount);
        const allowed = nextCount <= p_max_requests;
        return makeResponse(200, {
          allowed,
          count: nextCount,
          remaining: Math.max(0, p_max_requests - nextCount),
          retryAfterSec: allowed ? 0 : p_window_sec,
        });
      }
      if (target.includes('/rest/v1/api_rate_limits?')) {
        const futureIso = new Date(Date.now() + 3600000).toISOString();
        const rows = [];
        for (const [k, count] of buckets.entries()) {
          if (target.includes(encodeURIComponent(k)) || decodeURIComponent(target).includes(k)) {
            rows.push({ bucket_key: k, request_count: count, expires_at: futureIso });
          }
        }
        return makeResponse(200, rows);
      }
      if (target.includes('/rest/v1/fedach_banks?routing_number=eq.121000358')) {
        fedachCalls++;
        return makeResponse(200, [bofaRow]);
      }
      if (target.includes('/rest/v1/fedach_banks?routing_number=eq.021000021')) {
        fedachCalls++;
        return makeResponse(200, []);
      }
      if (target.startsWith('https://api.api-ninjas.com/')) {
        ninjaCalls++;
        return makeResponse(200, [{ bank_name: 'SHOULD NOT BE CALLED' }]);
      }
      return makeResponse(404, {});
    },
  });

  // 1) Invalid ABA checksum returns 400 WITHOUT consuming a trial credit
  const badRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/routing-lookup?routing=121000359',
    headers: { 'x-vercel-forwarded-for': '203.0.113.55' },
  }), badRes);
  assert.equal(badRes.statusCode, 400);
  assert.equal(rpcCalls, 0, 'Invalid checksum must NOT call check_api_rate_limit or burn a free lookup');

  // 2) Unauthenticated ?q= bank name search returns 401
  const qRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/routing-lookup?q=Bank',
    headers: { 'x-vercel-forwarded-for': '203.0.113.55' },
  }), qRes);
  assert.equal(qRes.statusCode, 401);

  // 3) Guest lookups 1..9 hit cached FedACH (200), lookup #10 misses FedACH (404) WITHOUT calling API Ninjas
  let guestCookiePair = '';
  for (let i = 1; i <= 10; i++) {
    const rn = i === 10 ? '021000021' : '121000358';
    const res = makeMockRes();
    await handler(makeReq({
      method: 'GET',
      url: `/api/routing-lookup?routing=${rn}`,
      headers: {
        'x-vercel-forwarded-for': '203.0.113.55',
        ...(guestCookiePair ? { cookie: guestCookiePair } : {}),
      },
    }), res);
    assert.equal(res.statusCode, i === 10 ? 404 : 200, `Guest routing lookup #${i} status mismatch`);
    assert.equal(res.getHeader('x-jp-trial-group'), 'routing');
    assert.equal(res.getHeader('x-jp-trial-limit'), '10');
    assert.equal(res.getHeader('x-jp-trial-remaining'), String(10 - i));
    assert.equal(res.json().trial.remaining, 10 - i);
    if (i === 1) {
      assert.equal(res.json().bank.name, 'BANK OF AMERICA, N.A.');
      const setCookies = res.getHeader('set-cookie');
      assert.ok(Array.isArray(setCookies) && setCookies.some(c => c.startsWith('jpw_guest_id=') && c.includes('HttpOnly')));
      guestCookiePair = setCookies.find(c => c.startsWith('jpw_guest_id=')).split(';')[0];
    }
  }
  assert.equal(ninjaCalls, 0, 'Guest routing lookup must NEVER call external API Ninjas');
  assert.equal(fedachCalls, 10);

  // 4) Lookup #11 returns 401 GUEST_TRIAL_EXHAUSTED without querying fedach_banks
  const r11 = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/routing-lookup?routing=121000358',
    headers: {
      'x-vercel-forwarded-for': '203.0.113.55',
      cookie: guestCookiePair,
    },
  }), r11);
  assert.equal(r11.statusCode, 401);
  assert.equal(r11.json().code, 'GUEST_TRIAL_EXHAUSTED');
  assert.equal(r11.json().trial.remaining, 0);
  assert.equal(fedachCalls, 10);

  // 5) Read-only GET ?view=trial-status returns remaining: 0 without incrementing
  const stRes = makeMockRes();
  await handler(makeReq({
    method: 'GET',
    url: '/api/routing-lookup?view=trial-status',
    headers: {
      'x-vercel-forwarded-for': '203.0.113.55',
      cookie: guestCookiePair,
    },
  }), stRes);
  assert.equal(stRes.statusCode, 200);
  assert.equal(stRes.json().authenticated, false);
  assert.equal(stRes.json().trial.remaining, 0);

  // 6) FAIL CLOSED: If check_api_rate_limit returns 500, guest gets 401 and fedach_banks is NOT queried
  let failFedachCalled = false;
  const failClosedHandler = createRoutingLookupHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        return makeResponse(500, { message: 'db error' });
      }
      if (target.includes('/rest/v1/fedach_banks')) {
        failFedachCalled = true;
      }
      return makeResponse(200, []);
    },
  });
  const fcRes = makeMockRes();
  await failClosedHandler(makeReq({
    method: 'GET',
    url: '/api/routing-lookup?routing=121000358',
    headers: { 'x-vercel-forwarded-for': '198.51.100.77' },
  }), fcRes);
  assert.equal(fcRes.statusCode, 401);
  assert.equal(failFedachCalled, false, 'Fail-closed guest check must NOT query fedach_banks');
});

test('Public Freemium & Analytics Batch 7D: POST /api/usage expanded tools + page-view guest attribution and GET /api/admin allSiteUsage aggregation', async () => {
  const usageMod = await import('../api/usage.mjs');
  const usageHandler = usageMod.default;
  const { TRACKABLE_TOOLS, TRACKABLE_SECTIONS } = usageMod;
  const { createAdminHandler, buildAllSiteUsageStats } = await import('../api/admin.mjs');

  assert.ok(TRACKABLE_TOOLS.has('bank-lookup'));
  assert.ok(TRACKABLE_TOOLS.has('grammar-checker'));
  assert.ok(TRACKABLE_TOOLS.has('chat-ai-summary'));
  assert.ok(TRACKABLE_SECTIONS.has('formatter'));
  assert.ok(TRACKABLE_SECTIONS.has('bank'));

  // 1) POST /api/usage records primary + server-attributed guest:<tool> / guest-view:<section> when unauthenticated,
  //    and ONLY primary when authenticated, while strictly rejecting unknown tools/sections with 400.
  const recordedRpcCalls = [];
  const origEnv = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    KV_REST_API_URL: process.env.KV_REST_API_URL,
    KV_REST_API_TOKEN: process.env.KV_REST_API_TOKEN,
  };
  const origFetch = globalThis.fetch;

  process.env.SUPABASE_URL = BASE_ENV.SUPABASE_URL;
  process.env.SUPABASE_PUBLISHABLE_KEY = BASE_ENV.SUPABASE_PUBLISHABLE_KEY;
  process.env.SUPABASE_SECRET_KEY = BASE_ENV.SUPABASE_SECRET_KEY;
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;

  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target.endsWith('/auth/v1/user')) {
      const auth = init.headers?.Authorization || init.headers?.authorization || '';
      if (auth === 'Bearer signed-in-tok') {
        return makeResponse(200, { id: '22222222-2222-4222-8222-222222222222', email: 'agent@example.com' });
      }
      return makeResponse(401, { msg: 'invalid' });
    }
    if (target.includes('/rest/v1/profiles?id=eq.22222222-2222-4222-8222-222222222222')) {
      return makeResponse(200, [{
        id: '22222222-2222-4222-8222-222222222222',
        email: 'agent@example.com',
        display_name: 'Agent One',
        role: 'user',
        status: 'active',
        workspace_prefs: {},
      }]);
    }
    if (target.endsWith('/rest/v1/rpc/workspace_usage_sync')) {
      const body = JSON.parse(init.body || '{}');
      recordedRpcCalls.push(body);
      return makeResponse(200, {
        configured: true,
        visits: 10,
        toolUses: 5,
        onlineNow: 1,
        onlineAgents: [],
        tools: { 'bank-lookup': 1 },
      });
    }
    if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
      return makeResponse(200, { allowed: true, count: 1, remaining: 59, retryAfterSec: 0 });
    }
    return makeResponse(200, {});
  };

  try {
    // Guest tool use -> records BOTH bank-lookup and guest:bank-lookup
    const guestUseRes = makeMockRes();
    await usageHandler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app', 'x-vercel-forwarded-for': '203.0.113.10' },
      body: {
        action: 'use',
        tool: 'bank-lookup',
        eventId: 'evt-guest-bank-0001',
        clientId: 'client-guest-00001',
        tabId: 'tab-guest-0000001',
      },
    }), guestUseRes);
    assert.equal(guestUseRes.statusCode, 200);
    assert.deepEqual(
      recordedRpcCalls.map(c => ({ tool: c.p_tool, eventId: c.p_event_id })),
      [
        { tool: 'bank-lookup', eventId: 'evt-guest-bank-0001' },
        { tool: 'guest:bank-lookup', eventId: 'evt-guest-bank-0001:g' },
      ]
    );

    // Guest page-view -> records BOTH view:formatter and guest-view:formatter
    recordedRpcCalls.length = 0;
    const guestViewRes = makeMockRes();
    await usageHandler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app', 'x-vercel-forwarded-for': '203.0.113.10' },
      body: {
        action: 'page-view',
        section: 'formatter',
        eventId: 'evt-guest-view-0001',
        clientId: 'client-guest-00001',
        tabId: 'tab-guest-0000001',
      },
    }), guestViewRes);
    assert.equal(guestViewRes.statusCode, 200);
    assert.deepEqual(
      recordedRpcCalls.map(c => ({ tool: c.p_tool, eventId: c.p_event_id })),
      [
        { tool: 'view:formatter', eventId: 'evt-guest-view-0001' },
        { tool: 'guest-view:formatter', eventId: 'evt-guest-view-0001:g' },
      ]
    );

    // Signed-in tool use -> records ONLY primary counter (NEVER guest:*)
    recordedRpcCalls.length = 0;
    const authedUseRes = makeMockRes();
    await usageHandler(makeReq({
      method: 'POST',
      headers: {
        origin: 'https://jp-workspace.vercel.app',
        cookie: 'jpw_at=signed-in-tok',
        'x-vercel-forwarded-for': '203.0.113.11',
      },
      body: {
        action: 'use',
        tool: 'grammar-checker',
        eventId: 'evt-auth-gram-0001',
        clientId: 'client-auth-000001',
        tabId: 'tab-auth-00000001',
      },
    }), authedUseRes);
    assert.equal(authedUseRes.statusCode, 200);
    assert.deepEqual(
      recordedRpcCalls.map(c => ({ tool: c.p_tool, eventId: c.p_event_id })),
      [{ tool: 'grammar-checker', eventId: 'evt-auth-gram-0001' }]
    );

    // Rejects spoofed client field (guest: true), unknown tool, and unknown page-view section with 400
    const spoofGuestRes = makeMockRes();
    await usageHandler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app' },
      body: {
        action: 'use',
        tool: 'grammar-checker',
        guest: true,
        eventId: 'evt-spoof-00000001',
        clientId: 'client-bad-0000001',
        tabId: 'tab-bad-000000001',
      },
    }), spoofGuestRes);
    assert.equal(spoofGuestRes.statusCode, 400);
    const badToolRes = makeMockRes();
    await usageHandler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app' },
      body: { action: 'use', tool: 'malicious-key', clientId: 'client-bad-0000001', tabId: 'tab-bad-000000001', eventId: 'evt-bad-tool-00001' },
    }), badToolRes);
    assert.equal(badToolRes.statusCode, 400);

    const badSecRes = makeMockRes();
    await usageHandler(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app' },
      body: { action: 'page-view', section: '../secret', clientId: 'client-bad-0000001', tabId: 'tab-bad-000000001', eventId: 'evt-bad-view-00001' },
    }), badSecRes);
    assert.equal(badSecRes.statusCode, 400);
  } finally {
    globalThis.fetch = origFetch;
    for (const [k, v] of Object.entries(origEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }

  // 2) Unit check + GET /api/admin integration for allSiteUsage
  const sampleCounters = [
    { kind: 'tool', key: 'bank-lookup', count: 45 },
    { kind: 'tool', key: 'guest:bank-lookup', count: 30 },
    { kind: 'tool', key: 'chat-formatter', count: 25 },
    { kind: 'tool', key: 'guest:chat-formatter', count: 10 },
    { kind: 'tool', key: 'view:bank', count: 80 },
    { kind: 'tool', key: 'guest-view:bank', count: 55 },
    { kind: 'tool', key: 'view:formatter', count: 40 },
    { kind: 'tool', key: 'guest-view:formatter', count: 12 },
    { kind: 'meta', key: 'visits', count: 999 },
  ];
  const agg = buildAllSiteUsageStats(sampleCounters);
  assert.equal(agg.totals.allToolUses, 70);
  assert.equal(agg.totals.guestToolUses, 40);
  assert.equal(agg.totals.signedInToolUses, 30);
  assert.equal(agg.totals.allPageViews, 120);
  assert.equal(agg.totals.guestPageViews, 67);
  assert.equal(agg.totals.signedInPageViews, 53);
  assert.equal(agg.tools[0].key, 'bank-lookup');
  assert.equal(agg.tools[0].signedIn, 15);
  assert.equal(agg.pages[0].section, 'bank');
  assert.equal(agg.pages[0].signedIn, 25);

  const adminHandler = createAdminHandler({
    env: BASE_ENV,
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: '11111111-1111-4111-8111-111111111111', email: 'admin@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.11111111-1111-4111-8111-111111111111')) {
        return makeResponse(200, [{
          id: '11111111-1111-4111-8111-111111111111',
          email: 'admin@example.com',
          display_name: 'Admin',
          role: 'admin',
          status: 'active',
          workspace_prefs: {},
        }]);
      }
      if (target.includes('/rest/v1/profiles?select=')) return makeResponse(200, []);
      if (target.includes('/rest/v1/invite_codes?')) return makeResponse(200, []);
      if (target.includes('/rest/v1/tool_usage_events?')) return makeResponse(200, []);
      if (target.includes('/rest/v1/site_updates?')) return makeResponse(200, []);
      if (target.includes('/rest/v1/workspace_unique_visitors?')) return makeResponse(200, []);
      if (target.includes('/rest/v1/workspace_usage_counters?')) return makeResponse(200, sampleCounters);
      return makeResponse(200, []);
    },
  });

  const adminRes = makeMockRes();
  await adminHandler(makeReq({
    method: 'GET',
    url: '/api/admin',
    headers: { cookie: 'jpw_at=admin-tok' },
  }), adminRes);
  assert.equal(adminRes.statusCode, 200);
  const adminBody = adminRes.json();
  assert.equal(adminBody.allSiteUsage.totals.allToolUses, 70);
  assert.equal(adminBody.allSiteUsage.totals.guestToolUses, 40);
  assert.equal(adminBody.allSiteUsage.totals.allPageViews, 120);
  assert.equal(adminBody.allSiteUsage.totals.guestPageViews, 67);
});

test('Demo Chat & Reschedule Payment Upgrade: buildLocalTranscriptNoteDraft and POST /api/ai-assist transcript-to-note output exact 7-line RESCHEDULE PAYMENT template', async () => {
  const aiMod = await import('../api/ai-assist.mjs');
  const { createAiAssistHandler, buildLocalTranscriptNoteDraft, formatReschedulePaymentNote } = aiMod;
  assert.equal(typeof formatReschedulePaymentNote, 'function');

  const demoTranscript = [
    'Customer: Reschedule payment',
    'Hi, can I reschedule my upcoming payment from 12/08/2026 to 12/14/2026? I get paid on 12/14/2026.',
    'Advice: Hi, thank you for contacting us. I can help you reschedule your scheduled payment from 12/08/2026 to 12/14/2026. There is no managed fee (NA) for this change, and your next scheduled payment will be on 12/14/2026. Reschedule Payment Disclosure: You agree to move your scheduled payment from 12/08/2026 to 12/14/2026 using your bank account on file. Do you understand and agree to this rescheduled payment?',
    'Customer: Yes, I understand and agree to move my payment to 12/14/2026. Thank you!',
    'Advice: You are all set. Your payment has been rescheduled to 12/14/2026 and I have sent your payment authorization email confirmation. Is there anything else I can assist you with today?',
    'Customer: No, that is all. Have a great day!',
    'System: Chat terminated by the agent',
  ].join('\n');

  const expectedNote = [
    'RESCHEDULE PAYMENT',
    'Customer Requested to Reschedule Payment from: 12/08/2026 to 12/14/2026.',
    'Advised Customer Next Scheduled Payment is: 12/14/2026',
    'Customer Understood/Agreed: Y',
    'Managed Fee(s) (if applicable): NA',
    'PAYMENT AUTHORIZATION EMAIL SENT: Y',
    'RESCHEDULE PAYMENT DISCLOSURE READ: Y',
  ].join('\n');

  // 1) Local draft produces exact 7-line RESCHEDULE PAYMENT EPIC Note
  const localDraft = buildLocalTranscriptNoteDraft(demoTranscript);
  assert.equal(localDraft.scenario, 'reschedule-payment');
  assert.equal(localDraft.noteTitle, 'RESCHEDULE PAYMENT');
  assert.equal(localDraft.fields.paymentDate, '12/08/2026');
  assert.equal(localDraft.fields.nextDueDate, '12/14/2026');
  assert.equal(localDraft.fields.managedFees, 'NA');
  assert.equal(localDraft.noteText, expectedNote);

  // 2) POST /api/ai-assist enforces exact 7-line template even when upstream returns freeform summary text
  let capturedSystemPrompt = '';
  const handler = createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-key', SEVENAPI_BASE_URL: 'https://7api.st/v1' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: '33333333-3333-4333-8333-333333333333', email: 'agent@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.33333333-3333-4333-8333-333333333333')) {
        return makeResponse(200, [{
          id: '33333333-3333-4333-8333-333333333333',
          email: 'agent@example.com',
          display_name: 'Agent Demo',
          role: 'user',
          status: 'active',
          workspace_prefs: {},
        }]);
      }
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        return makeResponse(200, { allowed: true, count: 1, remaining: 19, retryAfterSec: 0 });
      }
      if (target === 'https://7api.st/v1/chat/completions') {
        const body = JSON.parse(init.body || '{}');
        capturedSystemPrompt = body.messages?.[0]?.content || '';
        return makeResponse(200, {
          choices: [{
            message: {
              content: JSON.stringify({
                scenario: 'reschedule-payment',
                noteTitle: 'RESCHEDULE PAYMENT',
                fields: {
                  amount: '',
                  pendingAmount: '',
                  paymentDate: '12/08/2026',
                  nextDueDate: '12/14/2026',
                  paymentMethod: 'ACH',
                  decision: '',
                  managedFees: 'NA',
                },
                noteText: 'RESCHEDULE PAYMENT\nCustomer moved payment from 12/08/2026 to 12/14/2026.',
              }),
            },
          }],
        });
      }
      return makeResponse(200, {});
    },
  });

  const apiRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      cookie: 'jpw_at=valid-tok',
      'x-vercel-forwarded-for': '203.0.113.42',
    },
    body: {
      action: 'transcript-to-note',
      text: demoTranscript,
    },
  }), apiRes);

  assert.equal(apiRes.statusCode, 200);
  const apiData = apiRes.json();
  assert.equal(apiData.scenario, 'reschedule-payment');
  assert.equal(apiData.noteTitle, 'RESCHEDULE PAYMENT');
  assert.equal(apiData.noteText, expectedNote);
  assert.ok(capturedSystemPrompt.includes('Customer Requested to Reschedule Payment from: MM/DD/YYYY to MM/DD/YYYY.'));
  assert.ok(capturedSystemPrompt.includes('RESCHEDULE PAYMENT DISCLOSURE READ: Y'));
});

test('Auto EPIC Required Note Detection: /api/ai-assist 51-template prompt + missingFields, /api/usage auto-epic-note-detect guest attribution, and /api/admin label', async () => {
  const aiMod = await import('../api/ai-assist.mjs');
  const usageMod = await import('../api/usage.mjs');
  const adminMod = await import('../api/admin.mjs');

  assert.equal(aiMod.ACTIVE_EPIC_TEMPLATES.length, 51);
  assert.ok(usageMod.TRACKABLE_TOOLS.has('auto-epic-note-detect'));

  // 1) POST /api/ai-assist (local fallback without API key) preserves missing placeholders on partial ACH Revoke transcript
  const noKeyHandler = aiMod.createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: '', RAUNAI_API_KEY: '' },
    fetchImpl: async url => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: '33333333-3333-4333-8333-333333333333', email: 'agent@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.33333333-3333-4333-8333-333333333333')) {
        return makeResponse(200, [{
          id: '33333333-3333-4333-8333-333333333333',
          email: 'agent@example.com',
          display_name: 'Agent Auto',
          role: 'user',
          status: 'active',
          workspace_prefs: {},
        }]);
      }
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        return makeResponse(200, { allowed: true, count: 1, remaining: 19, retryAfterSec: 0 });
      }
      return makeResponse(200, {});
    },
  });

  const partialRes = makeMockRes();
  await noKeyHandler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      cookie: 'jpw_at=valid-tok',
      'x-vercel-forwarded-for': '203.0.113.44',
    },
    body: {
      action: 'transcript-to-note',
      text: 'Customer wants to revoke ACH for all future payments today 12/07/2026',
    },
  }), partialRes);
  assert.equal(partialRes.statusCode, 200);
  const partialData = partialRes.json();
  assert.equal(partialData.matchedNoteId, 'note-ach-revoke-all-payments');
  assert.equal(partialData.autoDetected, true);
  assert.ok(partialData.noteText.includes('ACH REVOKE - ALL FUTURE PAYMENTS'));
  assert.ok(partialData.noteText.includes('on 12/07/2026'));
  assert.ok(partialData.noteText.includes('New Payment Method: (Insert New Payment Method Debit, CC, or Money Order)'));
  assert.ok(partialData.missingFields.includes('(Y/N)'));
  assert.ok(partialData.missingFields.includes('(Insert New Payment Method Debit, CC, or Money Order)'));

  // 2) Upstream LLM prompt receives verbatim matched template + anti-hallucination rule
  let capturedPrompt = '';
  const llmHandler = aiMod.createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-key', SEVENAPI_BASE_URL: 'https://7api.st/v1' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: '33333333-3333-4333-8333-333333333333', email: 'agent@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.33333333-3333-4333-8333-333333333333')) {
        return makeResponse(200, [{
          id: '33333333-3333-4333-8333-333333333333',
          email: 'agent@example.com',
          display_name: 'Agent Auto',
          role: 'user',
          status: 'active',
          workspace_prefs: {},
        }]);
      }
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        return makeResponse(200, { allowed: true, count: 1, remaining: 19, retryAfterSec: 0 });
      }
      if (target === 'https://7api.st/v1/chat/completions') {
        const body = JSON.parse(init.body || '{}');
        capturedPrompt = body.messages?.[0]?.content || '';
        return makeResponse(200, {
          choices: [{
            message: {
              content: JSON.stringify({
                matchedNoteId: 'note-ach-reinstatement',
                scenario: 'ach-reinstatement',
                noteTitle: 'ACH REINSTATEMENT',
                fields: { paymentDate: '12/07/2026', managedFees: 'NA' },
                noteText: 'ACH REINSTATEMENT\nCustomer requested to reinstate ACH Authorization on 12/07/2026.\nSupervisor completed the reinstatement: (Name of Supervisor)\nACH REINSTATMENT DISCLOSURE READ: (Y/N)',
              }),
            },
          }],
        });
      }
      return makeResponse(200, {});
    },
  });

  const llmRes = makeMockRes();
  await llmHandler(makeReq({
    method: 'POST',
    headers: {
      origin: 'https://jp-workspace.vercel.app',
      cookie: 'jpw_at=valid-tok',
      'x-vercel-forwarded-for': '203.0.113.44',
    },
    body: {
      action: 'transcript-to-note',
      text: 'Customer requested to reinstate ACH authorization on 12/07/2026.',
    },
  }), llmRes);
  assert.equal(llmRes.statusCode, 200);
  const llmData = llmRes.json();
  assert.equal(llmData.matchedNoteId, 'note-ach-reinstatement');
  assert.deepEqual(llmData.missingFields, ['(Name of Supervisor)', '(Y/N)']);
  assert.ok(capturedPrompt.includes('matchedNoteId: note-ach-reinstatement'));
  assert.ok(capturedPrompt.includes('LEAVE THE ORIGINAL PLACEHOLDER UNCHANGED VERBATIM'));

  // 3) POST /api/usage tracks auto-epic-note-detect (guest + signed-in) and GET /api/admin labels it 'Auto EPIC Note Detect'
  const rpcCalls = [];
  const origEnv = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
    SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY,
  };
  const origFetch = globalThis.fetch;
  process.env.SUPABASE_URL = BASE_ENV.SUPABASE_URL;
  process.env.SUPABASE_PUBLISHABLE_KEY = BASE_ENV.SUPABASE_PUBLISHABLE_KEY;
  process.env.SUPABASE_SECRET_KEY = BASE_ENV.SUPABASE_SECRET_KEY;
  globalThis.fetch = async (url, init = {}) => {
    const target = String(url);
    if (target.endsWith('/rest/v1/rpc/workspace_usage_sync')) {
      rpcCalls.push(JSON.parse(init.body || '{}'));
      return makeResponse(200, { configured: true, visits: 1, toolUses: 1, onlineNow: 1, onlineAgents: [], tools: {} });
    }
    if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
      return makeResponse(200, { allowed: true, count: 1, remaining: 59, retryAfterSec: 0 });
    }
    return makeResponse(200, {});
  };
  try {
    const guestDetectRes = makeMockRes();
    await usageMod.default(makeReq({
      method: 'POST',
      headers: { origin: 'https://jp-workspace.vercel.app', 'x-vercel-forwarded-for': '203.0.113.90' },
      body: {
        action: 'use',
        tool: 'auto-epic-note-detect',
        eventId: 'evt-auto-detect-0001',
        clientId: 'client-guest-00009',
        tabId: 'tab-guest-0000009',
      },
    }), guestDetectRes);
    assert.equal(guestDetectRes.statusCode, 200);
    assert.deepEqual(
      rpcCalls.map(c => ({ tool: c.p_tool, eventId: c.p_event_id })),
      [
        { tool: 'auto-epic-note-detect', eventId: 'evt-auto-detect-0001' },
        { tool: 'guest:auto-epic-note-detect', eventId: 'evt-auto-detect-0001:g' },
      ]
    );
  } finally {
    globalThis.fetch = origFetch;
    for (const [k, v] of Object.entries(origEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }

  const agg = adminMod.buildAllSiteUsageStats([
    { kind: 'tool', key: 'auto-epic-note-detect', count: 19 },
    { kind: 'tool', key: 'guest:auto-epic-note-detect', count: 7 },
  ]);
  assert.equal(agg.tools[0].key, 'auto-epic-note-detect');
  assert.equal(agg.tools[0].label, 'Auto EPIC Note Detect');
  assert.equal(agg.tools[0].total, 19);
  assert.equal(agg.tools[0].guest, 7);
  assert.equal(agg.tools[0].signedIn, 12);
});

test('3 Live-Dated Five9 Demo Roleplays: POST /api/ai-assist transcript-to-note enforces exact verbatim SKIP PAYMENT and PAY IN FULL EPIC Notes', async () => {
  const aiMod = await import('../api/ai-assist.mjs');

  const skipTranscript = [
    'Customer Concern: Skip payment',
    'Customer: Hi, can I skip my upcoming payment on 12/09/2026? I have an unexpected car repair this week.',
    'Advice: Hi, thank you for contacting us. I can help you process a skip payment for 12/09/2026. Please note this skipped payment is a one-time courtesy and is being added to your final payment on 02/04/2027 for a total final payment amount of $625.00. Your next payment due date will be 12/21/2026 for $275.00. Do you understand and agree to this skip payment?',
    'Customer: Yes, I understand this is a one-time courtesy and agree to add it to my final payment on 02/04/2027.',
    'Advice: You are all set. Your 12/09/2026 payment has been skipped and I have sent your Skip Payment Email confirmation.',
  ].join('\n');

  const pifTranscript = [
    'Customer Concern: Pay in full',
    'Customer: Hi, I would like to pay my loan in full today 12/07/2026 using my ACH bank account on file.',
    'Advice: Hi, thank you for contacting us. Your Pay in Full amount is $842.50 with an ACH processing date of 12/08/2026. There are no managed fees (NA) and no pending payments on your account (NA). Payment Disclosure: You agree to authorize a one-time ACH Pay in Full payment of $842.50 on 12/08/2026 using your bank account on file. Do you understand and agree?',
    'Customer: Yes, I agree to the $842.50 ACH payoff on 12/08/2026.',
    'Advice: Thank you. Your Pay in Full request for $842.50 has been scheduled for 12/08/2026 via ACH, and I have sent your Payment Authorization Email.',
  ].join('\n');

  // Even when upstream LLM returns freeform prose, server normalizes to exact verbatim EPIC template
  const handler = aiMod.createAiAssistHandler({
    env: { ...BASE_ENV, SEVENAPI_API_KEY: 'test-key', SEVENAPI_BASE_URL: 'https://7api.st/v1' },
    fetchImpl: async (url, init = {}) => {
      const target = String(url);
      if (target.endsWith('/auth/v1/user')) {
        return makeResponse(200, { id: '33333333-3333-4333-8333-333333333333', email: 'agent@example.com' });
      }
      if (target.includes('/rest/v1/profiles?id=eq.33333333-3333-4333-8333-333333333333')) {
        return makeResponse(200, [{
          id: '33333333-3333-4333-8333-333333333333',
          email: 'agent@example.com',
          display_name: 'Agent Roleplay',
          role: 'user',
          status: 'active',
          workspace_prefs: {},
        }]);
      }
      if (target.endsWith('/rest/v1/rpc/check_api_rate_limit')) {
        return makeResponse(200, { allowed: true, count: 1, remaining: 19, retryAfterSec: 0 });
      }
      if (target === 'https://7api.st/v1/chat/completions') {
        const body = JSON.parse(init.body || '{}');
        const userText = body.messages?.[1]?.content || '';
        const isSkip = userText.toLowerCase().includes('skip');
        return makeResponse(200, {
          choices: [{
            message: {
              content: JSON.stringify({
                matchedNoteId: isSkip ? 'note-skip-payment' : 'note-pay-in-full',
                scenario: isSkip ? 'skip-payment' : 'payoff-pif',
                noteTitle: isSkip ? 'SKIP PAYMENT' : 'PAY IN FULL',
                fields: {},
                noteText: 'Freeform summary that ignored template lines.',
              }),
            },
          }],
        });
      }
      return makeResponse(200, {});
    },
  });

  const skipRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-tok', 'x-vercel-forwarded-for': '203.0.113.51' },
    body: { action: 'transcript-to-note', text: skipTranscript },
  }), skipRes);
  assert.equal(skipRes.statusCode, 200);
  const skipData = skipRes.json();
  assert.equal(skipData.matchedNoteId, 'note-skip-payment');
  assert.deepEqual(skipData.missingFields, []);
  assert.equal(skipData.noteText, [
    'SKIP PAYMENT',
    'Customer Requested to Skip Payment Date of: 12/09/2026.',
    'Advised Payment Skipped is a one-time courtesy: Y',
    'Advised Skip Payment is being Added to the Final Payment on: Y 02/04/2027 for the amount of $625.00',
    'Advised Customer of the Next Payment Due Date and Amount: Y',
    'SKIP PAYMENT EMAIL SENT: Y',
  ].join('\n'));

  const pifRes = makeMockRes();
  await handler(makeReq({
    method: 'POST',
    headers: { origin: 'https://jp-workspace.vercel.app', cookie: 'jpw_at=valid-tok', 'x-vercel-forwarded-for': '203.0.113.51' },
    body: { action: 'transcript-to-note', text: pifTranscript },
  }), pifRes);
  assert.equal(pifRes.statusCode, 200);
  const pifData = pifRes.json();
  assert.equal(pifData.matchedNoteId, 'note-pay-in-full');
  assert.deepEqual(pifData.missingFields, []);
  assert.equal(pifData.noteText, [
    'PAY IN FULL',
    'Customer requested to Pay in Full on: 12/07/2026',
    'PIF Processing Date: 12/08/2026',
    'PIF Amount: $842.50',
    'Payment Method: ACH',
    'If Payment Method is Debit Card:',
    '• Agent validated there is no DC Dispute Flag on the account: NA',
    '• Agent reviewed the Policy for utilizing bank account on file via ACH NA',
    'PAYMENT DISCLOSURE READ: Y',
    'Managed Fee(s) (if applicable): NA',
    'Notified Customer of Pending Payment (if applicable): NA',
    'PAYMENT AUTHORIZATION EMAIL SENT: Y',
  ].join('\n'));
});

test('Post-login brand showcase triggers on fresh Sign In and defers Desk Chooser until onComplete, while silent session restore skips showcase', async () => {
  const authJs = fs.readFileSync(path.resolve(__dirname, '../auth-admin.js'), 'utf8');
  const els = {};
  const listeners = {};
  const mkEl = (id, extra = {}) => {
    const classes = new Set();
    const el = {
      id,
      hidden: false,
      disabled: false,
      value: '',
      textContent: '',
      innerHTML: '',
      dataset: {},
      style: {},
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        toggle: (c, f) => ((f === undefined ? !classes.has(c) : Boolean(f)) ? (classes.add(c), true) : (classes.delete(c), false)),
        contains: c => classes.has(c),
      },
      setAttribute() {},
      getAttribute() { return null; },
      addEventListener(type, fn) { (listeners[`${id}:${type}`] ||= []).push(fn); },
      querySelectorAll: () => [],
      querySelector: () => null,
      focus() {},
      ...extra,
    };
    els[id] = el;
    return el;
  };

  mkEl('auth-login-form');
  mkEl('auth-login-email', { value: 'alex.morgan' });
  mkEl('auth-login-password', { value: 'Sup3rS3cret!' });
  mkEl('auth-login-submit');
  mkEl('auth-register-form');
  mkEl('auth-reg-invite', { value: 'FIXTURE-INVITE' });
  mkEl('auth-reg-name', { value: '山田 太郎' });
  mkEl('auth-reg-nickname', { value: 'fixture' });
  mkEl('auth-reg-password', { value: 'fixture-password' });
  mkEl('auth-reg-confirm', { value: 'fixture-password' });
  mkEl('desk-chooser-modal', { hidden: true });
  mkEl('desk-chooser-backdrop', { hidden: true });
  mkEl('welcome-back-toast', { hidden: true });

  const session = new Map();
  const showcaseCalls = [];
  let pendingShowcaseComplete = null;
  let routeCalls = 0;

  const sampleUser = {
    id: 'usr-agent-1',
    displayName: 'Alex Morgan',
    nickname: 'Alex',
    email: 'alex.morgan@example.com',
    role: 'agent',
    status: 'approved',
  };

  let fetchMode = 'restore';
  const context = {
    document: {
      readyState: 'complete',
      documentElement: { dataset: {}, classList: mkEl('root').classList, style: {} },
      body: { classList: mkEl('body').classList },
      getElementById: id => els[id] || null,
      querySelectorAll: () => [],
      querySelector: () => null,
      addEventListener() {},
      visibilityState: 'visible',
    },
    window: {
      addEventListener() {},
      location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', href: 'https://jp-workspace.vercel.app/#login', search: '', hash: '#login' },
    },
    location: { protocol: 'https:', origin: 'https://jp-workspace.vercel.app', href: 'https://jp-workspace.vercel.app/#login', search: '', hash: '#login' },
    history: { replaceState() {}, pushState() {} },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    sessionStorage: { getItem: key => session.get(key), setItem: (key, value) => session.set(key, value), removeItem: key => session.delete(key) },
    URLSearchParams, URL, Intl, Date,
    setInterval: () => 0, clearInterval() {}, setTimeout: () => 0, clearTimeout() {},
    JPWorkspaceRouter: {
      routeTo() { routeCalls += 1; },
      getCurrentSection: () => 'login',
      getCurrentDesk: () => 'chat',
    },
    JPWorkspaceBoot: {
      runPostLoginShowcase(opts = {}) {
        showcaseCalls.push(opts);
        pendingShowcaseComplete = typeof opts.onComplete === 'function' ? opts.onComplete : null;
        return true;
      },
    },
    fetch: async (url, init = {}) => {
      if (String(url).includes('/api/auth') && (!init.method || init.method === 'GET')) {
        if (fetchMode === 'restore') {
          return makeResponse(200, { configured: true, authenticated: true, user: sampleUser });
        }
        return makeResponse(200, { configured: true, authenticated: false, user: null });
      }
      if (String(url).includes('/api/auth') && init.method === 'POST') {
        return makeResponse(200, { configured: true, authenticated: true, user: sampleUser });
      }
      return makeResponse(200, { ok: true, updates: [] });
    },
    module: { exports: {} },
  };
  context.window.history = context.history;
  vm.createContext(context);
  preloadSharedModules(context);
  vm.runInContext(authJs, context);
  if (typeof context.JPAuth?.init === 'function') {
    await context.JPAuth.init();
  }

  // 1) Silent session restore on load must NEVER trigger the post-login showcase
  await new Promise(r => setTimeout(r, 20));
  assert.equal(showcaseCalls.length, 0, 'Silent session restore must not run post-login brand showcase');
  assert.equal(els['welcome-back-toast'].hidden, false);
  context.JPAuth.hideWelcomeBackToast();
  session.delete('jp-workspace.welcome-shown.v1');

  // 2) Explicit fresh Sign In triggers showcase and defers Desk Chooser until onComplete
  const submitHandlers = listeners['auth-login-form:submit'] || [];
  assert.ok(submitHandlers.length >= 1, 'auth-login-form submit listener must be registered');
  await submitHandlers[0]({ preventDefault() {} });

  assert.equal(showcaseCalls.length, 1, 'Fresh login must trigger JPWorkspaceBoot.runPostLoginShowcase');
  assert.ok(routeCalls >= 1, 'Underlying desk should route cleanly behind the showcase curtain');
  assert.equal(els['desk-chooser-modal'].hidden, true, 'Desk Chooser must stay deferred until showcase finishes');
  assert.equal(typeof pendingShowcaseComplete, 'function');

  assert.equal(showcaseCalls[0].greeting, 'Welcome, Alex');
  pendingShowcaseComplete({ greeted: true });
  assert.equal(els['desk-chooser-modal'].hidden, false, 'Desk Chooser must open cleanly once showcase completes');
  assert.equal(els['welcome-back-toast'].hidden, true);
  assert.equal(session.get('jp-workspace.welcome-shown.v1'), '1');

  for (const displayName of ['', sampleUser.email]) {
    sampleUser.displayName = displayName;
    els['auth-login-password'].value = 'fixture-password';
    await submitHandlers[0]({ preventDefault() {} });
    assert.equal(showcaseCalls.at(-1).greeting, 'Welcome');
    pendingShowcaseComplete({ greeted: false });
    assert.equal(els['welcome-back-toast'].hidden, false, 'Skipping before the greeting keeps the toast fallback');
  }

  context.JPAuth.closeDeskChooserModal();
  sampleUser.displayName = '山田 太郎';
  await listeners['auth-register-form:submit'][0]({ preventDefault() {} });
  assert.equal(showcaseCalls.at(-1).greeting, 'Welcome, 山田');
  assert.equal(els['desk-chooser-modal'].hidden, true);
  pendingShowcaseComplete({ greeted: true });
  assert.equal(els['desk-chooser-modal'].hidden, false);
  assert.equal(els['welcome-back-toast'].hidden, true);
});
