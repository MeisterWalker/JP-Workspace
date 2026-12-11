import { randomBytes } from 'node:crypto';
import { buildUserProfileStats } from './auth.mjs';
import {
  ALLOWED_UPDATE_CATEGORIES,
  checkSameOrigin,
  extractActiveAdminTimeout,
  extractSecurityMeta,
  formatSiteUpdateRow,
  generateSessionId,
  getRawSecurityState,
  getSessionContext,
  isAvatarConstraintError,
  normalizeAgentType,
  normalizeAvatarKey,
  normalizeNickname,
  parseAgentTypeInput,
  parseAvatarKeyInput,
  readJsonBody,
  resolveProfileAvatarKey,
  sanitizeProfile,
  sendJson,
  sortAndMapSiteUpdates,
  supabaseRequest,
} from './_supabase.mjs';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TIMEOUT_UNIT_MS = Object.freeze({
  hour: 3600 * 1000,
  day: 86400 * 1000,
  week: 7 * 86400 * 1000,
  month: 30 * 86400 * 1000,
  year: 365 * 86400 * 1000,
});
const ALLOWED_TIMEOUT_SCOPES = new Set(['chat', 'phone', 'both']);
const ALLOWED_ADMIN_ACTIONS = new Set([
  'create-invite',
  'revoke-invite',
  'update-user-status',
  'admin-edit-user',
  'admin-reset-password',
  'admin-set-timeout',
  'admin-reset-trusted-ip',
  'admin-toggle-ip-lock',
  'admin-force-logout',
  'admin-clear-banner',
  'delete-user',
  'create-update',
  'edit-update',
  'delete-update',
]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function revokeSupabaseUserSessions(config, userId, fetchImpl) {
  if (!config?.configured || !userId) return;
  try {
    await supabaseRequest(
      config,
      `/auth/v1/admin/users/${encodeURIComponent(userId)}/logout`,
      { method: 'POST', keyType: 'secret' },
      fetchImpl
    );
  } catch {
    // Best-effort Supabase Auth session revocation
  }
}

export function generateInviteCode(randomBytesFn = randomBytes) {
  const bytes = randomBytesFn(12);
  let chars = '';
  for (let i = 0; i < 12; i += 1) {
    chars += INVITE_ALPHABET[bytes[i] & 31];
  }
  return `JPW-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

async function readRedisToolTotals(env = process.env, fetchImpl = globalThis.fetch) {
  const url = env?.UPSTASH_REDIS_REST_URL || env?.KV_REST_API_URL;
  const token = env?.UPSTASH_REDIS_REST_TOKEN || env?.KV_REST_API_TOKEN;
  if (!url || !token) return null;

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' || !parsed.hostname.endsWith('.upstash.io')) {
      return null;
    }
    const prefix = env?.VERCEL_ENV === 'preview' ? 'jp:{workspace-preview}:usage:v1' : 'jp:{workspace}:usage:v1';
    const base = parsed.href.replace(/\/$/, '');
    const res = await fetchImpl(base, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['HGETALL', `${prefix}:counts`]),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const arr = Array.isArray(json?.result) ? json.result : [];
    const tools = {};
    let totalUses = 0;
    for (let i = 0; i < arr.length; i += 2) {
      const k = String(arr[i] || '');
      const v = Number(arr[i + 1] || 0);
      if (k && Number.isFinite(v) && v >= 0) {
        tools[k] = v;
        totalUses += v;
      }
    }
    return { totalUses, tools };
  } catch {
    return null;
  }
}

const ACTIVITY_PAGE_SIZE = 500;
const MAX_ACTIVITY_PAGES = 100;

async function readAdminActivityWindow(config, now, fetchImpl) {
  const cutoff = new Date(now.getTime() - 30 * 86400000).toISOString();
  const params = new URLSearchParams({
    select: 'id,user_id,event_type,desk,tool_key,note_id,created_at',
    order: 'created_at.desc,id.desc',
    limit: String(ACTIVITY_PAGE_SIZE),
  });
  params.append('created_at', `gte.${cutoff}`);
  params.append('created_at', `lte.${now.toISOString()}`);
  const events = [];
  let previousCursor;
  for (let page = 0; page < MAX_ACTIVITY_PAGES; page += 1) {
    const result = await supabaseRequest(config, `/rest/v1/tool_usage_events?${params}`, {}, fetchImpl);
    if (!result.ok || !Array.isArray(result.data)) return { ok: false };
    events.push(...result.data);
    if (result.data.length === 0 || (result.data.length < ACTIVITY_PAGE_SIZE && !result.headers?.get('content-range'))) {
      return { ok: true, data: events };
    }
    const last = result.data.at(-1);
    // Retain the database timestamp's full precision for the keyset cursor.
    if (!Number.isFinite(Date.parse(last.created_at)) || !/^\d+$/.test(String(last.id))) return { ok: false };
    const cursor = `(created_at.lt.${last.created_at},and(created_at.eq.${last.created_at},id.lt.${last.id}))`;
    if (cursor === previousCursor) return { ok: false };
    params.set('or', cursor);
    previousCursor = cursor;
  }
  return { ok: false };
}

export function buildAdminDashboardPayload({
  profiles = [],
  invites = [],
  events = [],
  updates = [],
  redisTotals = null,
  now = new Date(),
} = {}) {
  const nowMs = now.getTime();
  const cutoff30dMs = nowMs - 30 * 86400000;

  const inviteById = new Map();
  for (const inv of invites) {
    inviteById.set(inv.id, inv);
  }

  const profileById = new Map();
  for (const p of profiles) {
    profileById.set(p.id, p);
  }

  const recentFilteredEvents = events.filter(ev => {
    const ts = new Date(ev.created_at).getTime();
    return Number.isFinite(ts) && ts >= cutoff30dMs && ts <= nowMs;
  });

  const userEventStats = new Map();
  const toolGroups = new Map();
  const noteGroups = new Map();
  const deskBreakdown = { chat: 0, phone: 0, bank: 0, overview: 0 };

  const dayMap = new Map();
  for (let offset = 13; offset >= 0; offset -= 1) {
    const dayDate = new Date(nowMs - offset * 86400000).toISOString().slice(0, 10);
    dayMap.set(dayDate, 0);
  }

  let totalToolUses30d = 0;
  let totalNoteUses30d = 0;

  for (const ev of recentFilteredEvents) {
    const isToolOrNote = ev.event_type === 'tool_use' || ev.event_type === 'note_use';

    if (ev.user_id) {
      if (!userEventStats.has(ev.user_id)) {
        userEventStats.set(ev.user_id, { total: 0, toolUses: 0, noteUses: 0, lastEventAt: null });
      }
      const uStat = userEventStats.get(ev.user_id);
      if (isToolOrNote) {
        uStat.total += 1;
        if (ev.event_type === 'tool_use') uStat.toolUses += 1;
        if (ev.event_type === 'note_use') uStat.noteUses += 1;
      }
      if (!uStat.lastEventAt || ev.created_at > uStat.lastEventAt) {
        uStat.lastEventAt = ev.created_at;
      }
    }

    if (!isToolOrNote) continue;

    totalToolUses30d += 1;
    if (ev.event_type === 'note_use') {
      totalNoteUses30d += 1;
    }

    if (Object.hasOwn(deskBreakdown, ev.desk)) {
      deskBreakdown[ev.desk] += 1;
    }

    const dayKey = new Date(ev.created_at).toISOString().slice(0, 10);
    if (dayMap.has(dayKey)) {
      dayMap.set(dayKey, dayMap.get(dayKey) + 1);
    }

    const toolKey = String(ev.tool_key || 'unknown');
    if (!toolGroups.has(toolKey)) {
      toolGroups.set(toolKey, {
        toolKey,
        desk: ev.desk || 'chat',
        count: 0,
        users: new Set(),
      });
    }
    const tg = toolGroups.get(toolKey);
    tg.count += 1;
    if (ev.user_id) tg.users.add(ev.user_id);

    if (ev.event_type === 'note_use' && ev.note_id) {
      if (!noteGroups.has(ev.note_id)) {
        noteGroups.set(ev.note_id, {
          noteId: ev.note_id,
          count: 0,
          users: new Set(),
        });
      }
      const ng = noteGroups.get(ev.note_id);
      ng.count += 1;
      if (ev.user_id) ng.users.add(ev.user_id);
    }
  }

  const tools = Array.from(toolGroups.values())
    .map(g => ({
      toolKey: g.toolKey,
      desk: g.desk,
      count: g.count,
      uniqueUsers: g.users.size,
      sharePct: totalToolUses30d > 0 ? Math.round((g.count / totalToolUses30d) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.count - a.count || a.toolKey.localeCompare(b.toolKey));

  const topNotes = Array.from(noteGroups.values())
    .map(n => ({
      noteId: n.noteId,
      count: n.count,
      uniqueUsers: n.users.size,
    }))
    .sort((a, b) => b.count - a.count || a.noteId.localeCompare(b.noteId))
    .slice(0, 15);

  const dailyTrend = Array.from(dayMap.entries()).map(([date, count]) => ({ date, count }));

  const mappedInvites = [...invites]
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
    .map(inv => {
      const expiresMs = inv.expires_at ? new Date(inv.expires_at).getTime() : NaN;
      const isExpired = inv.status === 'active' && Number.isFinite(expiresMs) && expiresMs <= nowMs;
      return {
        id: inv.id,
        code: inv.code,
        label: inv.label || '',
        status: inv.status,
        effectiveStatus: isExpired ? 'expired' : inv.status,
        createdBy: inv.created_by || null,
        usedBy: inv.used_by || null,
        usedByEmail: inv.used_by_email || null,
        expiresAt: inv.expires_at || null,
        usedAt: inv.used_at || null,
        revokedAt: inv.revoked_at || null,
        createdAt: inv.created_at || null,
      };
    });

  const mappedUsers = [...profiles]
    .sort((a, b) => {
      if (a.role === 'admin' && b.role !== 'admin') return -1;
      if (b.role === 'admin' && a.role !== 'admin') return 1;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    })
    .map(p => {
      const inv = p.invite_code_id ? inviteById.get(p.invite_code_id) : null;
      const uStat = userEventStats.get(p.id) || { total: 0, toolUses: 0, noteUses: 0, lastEventAt: null };
      return {
        id: p.id,
        email: p.email,
        displayName: p.display_name,
        nickname: normalizeNickname(p.workspace_prefs?.nickname),
        agentType: normalizeAgentType(p.workspace_prefs?.agentType),
        role: p.role,
        status: p.status,
        avatarKey: resolveProfileAvatarKey(p),
        inviteCode: inv?.code || null,
        inviteLabel: inv?.label || '',
        events30d: uStat.total,
        toolUses30d: uStat.toolUses,
        noteUses30d: uStat.noteUses,
        timeout: extractActiveAdminTimeout(p.workspace_prefs, nowMs),
        security: extractSecurityMeta(p.workspace_prefs, p.role),
        lastActiveAt: uStat.lastEventAt || p.last_sign_in_at || null,
        lastSignInAt: p.last_sign_in_at || null,
        createdAt: p.created_at || null,
      };
    });

  const recentEvents = [...recentFilteredEvents]
    .sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')))
    .slice(0, 20)
    .map(ev => {
      const prof = ev.user_id ? profileById.get(ev.user_id) : null;
      return {
        id: ev.id,
        userId: ev.user_id || null,
        displayName: prof?.display_name || prof?.email || 'Agent',
        avatarKey: resolveProfileAvatarKey(prof),
        desk: ev.desk,
        toolKey: ev.tool_key,
        noteId: ev.note_id || null,
        eventType: ev.event_type,
        createdAt: ev.created_at,
      };
    });

  const mappedUpdates = sortAndMapSiteUpdates(updates, profileById);

  const summary = {
    totalUsers: mappedUsers.length,
    activeUsers: mappedUsers.filter(u => u.status === 'active').length,
    suspendedUsers: mappedUsers.filter(u => u.status === 'suspended').length,
    activeInvites: mappedInvites.filter(i => i.effectiveStatus === 'active').length,
    usedInvites: mappedInvites.filter(i => i.effectiveStatus === 'used').length,
    revokedInvites: mappedInvites.filter(i => i.effectiveStatus === 'revoked').length,
    expiredInvites: mappedInvites.filter(i => i.effectiveStatus === 'expired').length,
    totalUpdates: mappedUpdates.length,
    totalToolUses30d,
    totalNoteUses30d,
    topToolKey: tools[0]?.toolKey || null,
    topToolCount: tools[0]?.count || 0,
    topToolSharePct: tools[0]?.sharePct || 0,
  };

  return {
    summary,
    users: mappedUsers,
    invites: mappedInvites,
    updates: mappedUpdates,
    analytics: {
      tools,
      topNotes,
      deskBreakdown,
      dailyTrend,
      recentEvents,
    },
    redisTotals,
    generatedAt: now.toISOString(),
  };
}

const ALL_SITE_TOOL_LABELS = Object.freeze({
  'chat-formatter': 'Five9 Chat Formatter',
  'chat-ai-summary': 'Five9 AI Summary',
  'chat-transcript-to-note': 'Auto-Draft EPIC Note',
  'auto-epic-note-detect': 'Auto EPIC Note Detect',
  'pif-quote': 'PIF Quote Calculator',
  'pay-off': 'Pay Off Script & Notation',
  'pending-pif': 'Pending Payment + PIF',
  'payroll-deposits': 'Payroll Deposit Finder',
  'bank-lookup': 'Bank Routing # Lookup',
  'bank-directory': 'Bank CS Directory',
  'brand-directory': 'Brand Directory',
  'grammar-checker': 'Grammar & AI Studio',
  'reply-copilot': 'Reply Co-Pilot',
  'companion-note-sample': 'AI Note Polish',
  'scratchpad-epic-note': 'Scratchpad EPIC Note',
  'military-phonetics': 'Military Phonetics',
  'address-guide': 'US Address Guide',
  'us-address-guide': 'US Address Guide',
  'state-lookup': 'State & Area Code Lookup',
  'agent-drill': 'Agent Warmup Drill',
  'phone-scripts': 'Phone Desk Scripts',
  'custom-notes': 'Custom Scripts & Notes',
  'five9-worksheet': 'Five9 Worksheet',
  'epic-notes': 'EPIC Note Templates',
  'skip-payment': 'Skip Payment',
  'take-payment': 'Take a Payment',
  'reschedule-payment': 'Reschedule Payment',
  'ach-reinstatement': 'ACH Reinstatement',
  rescind: 'Rescind Script',
  'rescind-payment': 'Rescind Payment',
  'loan-transfer': 'Loan Transfer Script',
  'loan-transfers': 'Loan Transfer Script',
  'loan-origination': 'Loan Origination',
  'loan-originations': 'Loan Origination',
  'top-up': 'Top Up Script',
  'follow-up': 'Follow Up Script',
  'companion-script': 'Call Companion Script',
  'custom-scripts-drawer': 'Companion Custom Scripts',
});

const ALL_SITE_PAGE_LABELS = Object.freeze({
  home: 'Overview Showcase',
  about: 'About JP',
  bank: 'Bank Routing #',
  'bank-directory': 'Bank CS Directory',
  formatter: 'Five9 Chat Formatter',
  grammar: 'Grammar & AI Studio',
  phonetics: 'Military Phonetics',
  'address-guide': 'US Address Guide',
  'state-lookup': 'State & Local Time Lookup',
  drill: 'Agent Warmup Drill',
  testimonials: 'Team Testimonials',
  notes: 'Phone Desk EPIC Notes',
  faqs: 'Customer FAQs',
  scripts: 'Phone Desk Scripts',
  'custom-notes': 'Custom Scripts & Notes',
  payoff: 'Chat Desk Scripts',
  quote: 'PIF Quote Calculator',
  brands: 'Brand Directory',
  payroll: 'Payroll Deposit Finder',
  worksheet: 'Five9 Worksheet',
  updates: 'Workspace Updates',
  profile: 'My Profile',
  admin: 'Admin Control Center',
});

function formatCounterFallbackLabel(rawKey) {
  return String(rawKey || '')
    .split(/[-_]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ') || 'Unknown';
}

export function buildAllSiteUsageStats(counterRows = []) {
  const toolTotals = new Map();
  const toolGuests = new Map();
  const pageTotals = new Map();
  const pageGuests = new Map();

  for (const row of Array.isArray(counterRows) ? counterRows : []) {
    if (!row || row.kind !== 'tool') continue;
    const key = String(row.key || '').trim();
    const count = Math.max(0, Math.floor(Number(row.count) || 0));
    if (!key || count <= 0) continue;

    if (key.startsWith('guest-view:')) {
      const sec = key.slice('guest-view:'.length);
      if (sec) pageGuests.set(sec, (pageGuests.get(sec) || 0) + count);
    } else if (key.startsWith('view:')) {
      const sec = key.slice('view:'.length);
      if (sec) pageTotals.set(sec, (pageTotals.get(sec) || 0) + count);
    } else if (key.startsWith('guest:')) {
      const toolKey = key.slice('guest:'.length);
      if (toolKey) toolGuests.set(toolKey, (toolGuests.get(toolKey) || 0) + count);
    } else {
      toolTotals.set(key, (toolTotals.get(key) || 0) + count);
    }
  }

  const allToolKeys = new Set([...toolTotals.keys(), ...toolGuests.keys()]);
  const tools = Array.from(allToolKeys)
    .map(key => {
      const rawTotal = toolTotals.get(key) || 0;
      const rawGuest = toolGuests.get(key) || 0;
      const total = Math.max(rawTotal, rawGuest);
      const guest = Math.min(total, rawGuest);
      const signedIn = Math.max(0, total - guest);
      return {
        key,
        label: ALL_SITE_TOOL_LABELS[key] || formatCounterFallbackLabel(key),
        total,
        guest,
        signedIn,
      };
    })
    .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));

  const allPageKeys = new Set([...pageTotals.keys(), ...pageGuests.keys()]);
  const pages = Array.from(allPageKeys)
    .map(section => {
      const rawTotal = pageTotals.get(section) || 0;
      const rawGuest = pageGuests.get(section) || 0;
      const total = Math.max(rawTotal, rawGuest);
      const guest = Math.min(total, rawGuest);
      const signedIn = Math.max(0, total - guest);
      return {
        section,
        label: ALL_SITE_PAGE_LABELS[section] || formatCounterFallbackLabel(section),
        total,
        guest,
        signedIn,
      };
    })
    .sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));

  const totals = {
    allToolUses: tools.reduce((sum, item) => sum + item.total, 0),
    guestToolUses: tools.reduce((sum, item) => sum + item.guest, 0),
    signedInToolUses: tools.reduce((sum, item) => sum + item.signedIn, 0),
    allPageViews: pages.reduce((sum, item) => sum + item.total, 0),
    guestPageViews: pages.reduce((sum, item) => sum + item.guest, 0),
    signedInPageViews: pages.reduce((sum, item) => sum + item.signedIn, 0),
  };

  return { tools, pages, totals };
}

export function createAdminHandler({
  env = process.env,
  fetchImpl = globalThis.fetch,
  randomBytesFn = randomBytes,
} = {}) {
  return async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }

    if (req.method === 'POST' && !checkSameOrigin(req)) {
      return sendJson(res, 403, { error: 'Origin not allowed.' });
    }

    let session;
    try {
      session = await getSessionContext(req, res, { env, fetchImpl });
    } catch {
      return sendJson(res, 503, { error: 'Admin service is temporarily unavailable.' });
    }

    if (!session.configured) {
      return sendJson(res, 503, { configured: false, error: 'Supabase is not configured yet.' });
    }
    if (!session.authenticated || !session.user) {
      return sendJson(res, 401, { error: 'Authentication required.' });
    }
    if (session.user.role !== 'admin') {
      return sendJson(res, 403, { error: 'Administrator access required.' });
    }

    const { config } = session;

    try {
      if (req.method === 'GET') {
        let reqView = typeof req.query?.view === 'string' ? req.query.view : '';
        let targetUserId = typeof req.query?.userId === 'string' ? req.query.userId : '';
        if (!reqView || !targetUserId) {
          try {
            const url = new URL(req.url || '/api/admin', 'http://localhost');
            if (!reqView) reqView = url.searchParams.get('view') || '';
            if (!targetUserId) targetUserId = url.searchParams.get('userId') || '';
          } catch {
            // Keep query fallback values
          }
        }

        if (reqView === 'user-stats') {
          const cleanUserId = String(targetUserId || '').trim();
          if (!UUID_RE.test(cleanUserId)) {
            return sendJson(res, 400, { error: 'Valid userId is required.' });
          }

          const [profileRes, eventsRes] = await Promise.all([
            supabaseRequest(
              config,
              `/rest/v1/profiles?id=eq.${encodeURIComponent(cleanUserId)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at&limit=1`,
              { method: 'GET', keyType: 'secret' },
              fetchImpl
            ),
            supabaseRequest(
              config,
              `/rest/v1/tool_usage_events?user_id=eq.${encodeURIComponent(cleanUserId)}&select=event_type,desk,tool_key,note_id,created_at&order=created_at.desc&limit=5000`,
              { method: 'GET', keyType: 'secret' },
              fetchImpl
            ),
          ]);

          if (!profileRes.ok || !eventsRes.ok) {
            return sendJson(res, 503, { error: 'Unable to load user statistics right now.' });
          }
          const profileRow = Array.isArray(profileRes.data) ? profileRes.data[0] : null;
          if (!profileRow) {
            return sendJson(res, 404, { error: 'User not found.' });
          }

          return sendJson(
            res,
            200,
            buildUserProfileStats(sanitizeProfile(profileRow), Array.isArray(eventsRes.data) ? eventsRes.data : [])
          );
        }

        const now = new Date();

        const [profilesRes, invitesRes, eventsRes, updatesRes, visitorsRes, countersRes, redisTotals] = await Promise.all([
          supabaseRequest(
            config,
            '/rest/v1/profiles?select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at&order=created_at.desc&limit=500',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
          supabaseRequest(
            config,
            '/rest/v1/invite_codes?select=id,code,label,status,created_by,used_by,used_by_email,expires_at,used_at,revoked_at,created_at&order=created_at.desc&limit=200',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
          readAdminActivityWindow(config, now, fetchImpl),
          supabaseRequest(
            config,
            '/rest/v1/site_updates?select=id,title,summary,category,version_tag,is_pinned,published_by,created_at&order=is_pinned.desc,created_at.desc&limit=100',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ),
          supabaseRequest(
            config,
            '/rest/v1/workspace_unique_visitors?select=visitor_hash,first_seen_at,last_seen_at,last_visit_date,visit_days,last_location,is_registered&order=last_seen_at.desc&limit=5000',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ).catch(() => ({ ok: false, data: [] })),
          supabaseRequest(
            config,
            '/rest/v1/workspace_usage_counters?select=kind,key,count,updated_at&limit=500',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          ).catch(() => ({ ok: false, data: [] })),
          readRedisToolTotals(env, fetchImpl),
        ]);

        if (!profilesRes.ok || !invitesRes.ok || !eventsRes.ok) {
          return sendJson(res, 503, { error: 'Could not load admin dashboard metrics.' });
        }

        const visitorRows = visitorsRes?.ok && Array.isArray(visitorsRes.data) ? visitorsRes.data : [];
        const nowTs = now.getTime();
        const todayStr = new Date(nowTs).toISOString().slice(0, 10);
        const sevenDaysAgoTs = nowTs - 7 * 86400000;
        let todayCount = 0;
        let last7dCount = 0;
        let guestCount = 0;
        let registeredCount = 0;
        let returningCount = 0;
        for (const v of visitorRows) {
          if (String(v.last_visit_date || '').slice(0, 10) === todayStr) todayCount += 1;
          const seenTs = new Date(v.last_seen_at || 0).getTime();
          if (Number.isFinite(seenTs) && seenTs >= sevenDaysAgoTs) last7dCount += 1;
          if (v.is_registered) registeredCount += 1;
          else guestCount += 1;
          if (Number(v.visit_days || 0) > 1) returningCount += 1;
        }
        const visitorStats = {
          total: visitorRows.length,
          today: todayCount,
          last7d: last7dCount,
          guests: guestCount,
          registered: registeredCount,
          returning: returningCount,
        };

        const payload = buildAdminDashboardPayload({
          profiles: Array.isArray(profilesRes.data) ? profilesRes.data : [],
          invites: Array.isArray(invitesRes.data) ? invitesRes.data : [],
          events: Array.isArray(eventsRes.data) ? eventsRes.data : [],
          updates: updatesRes.ok && Array.isArray(updatesRes.data) ? updatesRes.data : [],
          redisTotals,
          now,
        });
        payload.visitorStats = visitorStats;
        payload.allSiteUsage = buildAllSiteUsageStats(
          countersRes?.ok && Array.isArray(countersRes.data) ? countersRes.data : []
        );

        return sendJson(res, 200, payload);
      }

      let body;
      try {
        body = await readJsonBody(req, 4096);
      } catch {
        return sendJson(res, 400, { error: 'Invalid request body.' });
      }

      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return sendJson(res, 400, { error: 'Invalid request payload.' });
      }

      const action = String(body.action || '');
      if (!ALLOWED_ADMIN_ACTIONS.has(action)) {
        return sendJson(res, 400, { error: 'Unknown admin action.' });
      }

      if (action === 'create-invite') {
        const label = String(body.label || '').trim().replace(/\s+/g, ' ').slice(0, 80);
        const rawDays = body.expiresInDays;
        let expiresInDays = null;
        if (rawDays !== null && rawDays !== undefined && rawDays !== '') {
          expiresInDays = Number(rawDays);
          if (!Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > 365) {
            return sendJson(res, 400, { error: 'Expiration must be blank or between 1 and 365 days.' });
          }
        }

        const expiresAt = expiresInDays
          ? new Date(Date.now() + expiresInDays * 86400000).toISOString()
          : null;

        let createdInvite = null;
        let lastErr = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const code = generateInviteCode(randomBytesFn);
          const insertRes = await supabaseRequest(config, '/rest/v1/invite_codes', {
            method: 'POST',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: {
              code,
              label,
              status: 'active',
              created_by: session.user.id,
              expires_at: expiresAt,
            },
          }, fetchImpl);

          if (insertRes.ok && Array.isArray(insertRes.data) && insertRes.data[0]) {
            createdInvite = insertRes.data[0];
            break;
          }
          lastErr = insertRes;
          if (insertRes.status !== 409) break;
        }

        if (!createdInvite) {
          return sendJson(res, 503, { error: 'Unable to generate invite code.' });
        }

        return sendJson(res, 201, {
          invite: {
            id: createdInvite.id,
            code: createdInvite.code,
            label: createdInvite.label || '',
            status: createdInvite.status,
            effectiveStatus: createdInvite.status,
            expiresAt: createdInvite.expires_at || null,
            createdAt: createdInvite.created_at || null,
          },
        });
      }

      if (action === 'revoke-invite') {
        const inviteId = Number(body.inviteId);
        if (!Number.isInteger(inviteId) || inviteId <= 0) {
          return sendJson(res, 400, { error: 'Valid invite ID is required.' });
        }

        const revokeRes = await supabaseRequest(
          config,
          `/rest/v1/invite_codes?id=eq.${encodeURIComponent(inviteId)}&status=eq.active`,
          {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: {
              status: 'revoked',
              revoked_at: new Date().toISOString(),
            },
          },
          fetchImpl
        );

        if (!revokeRes.ok) {
          return sendJson(res, 503, { error: 'Unable to revoke invite code.' });
        }

        const updated = Array.isArray(revokeRes.data) ? revokeRes.data[0] : null;
        if (!updated) {
          return sendJson(res, 404, { error: 'Active invite code not found.' });
        }

        return sendJson(res, 200, {
          invite: {
            id: updated.id,
            code: updated.code,
            status: updated.status,
            effectiveStatus: updated.status,
            revokedAt: updated.revoked_at || null,
          },
        });
      }

      if (action === 'update-user-status') {
        const userId = String(body.userId || '').trim();
        const status = String(body.status || '');

        if (!UUID_RE.test(userId) || (status !== 'active' && status !== 'suspended')) {
          return sendJson(res, 400, { error: 'Valid user ID and status are required.' });
        }
        if (userId === session.user.id) {
          return sendJson(res, 400, { error: 'Cannot modify status of the administrator account.' });
        }

        const targetRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,email,display_name,role,status,invite_code_id,last_sign_in_at,created_at&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        const target = Array.isArray(targetRes.data) ? targetRes.data[0] : null;
        if (!target) {
          return sendJson(res, 404, { error: 'User profile not found.' });
        }
        if (target.role === 'admin') {
          return sendJson(res, 400, { error: 'Cannot suspend or modify an administrator account.' });
        }

        const updateProfileRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
          {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: { status },
          },
          fetchImpl
        );

        const updatedProfile = Array.isArray(updateProfileRes.data) ? updateProfileRes.data[0] : null;
        if (!updateProfileRes.ok || !updatedProfile) {
          return sendJson(res, 503, { error: 'Unable to update user status.' });
        }

        await supabaseRequest(
          config,
          `/auth/v1/admin/users/${encodeURIComponent(userId)}`,
          {
            method: 'PUT',
            keyType: 'secret',
            body: {
              ban_duration: status === 'suspended' ? '876000h' : 'none',
            },
          },
          fetchImpl
        );
        if (status === 'suspended') {
          await revokeSupabaseUserSessions(config, userId, fetchImpl);
        }

        return sendJson(res, 200, {
          user: sanitizeProfile(updatedProfile),
        });
      }

      if (action === 'admin-edit-user') {
        const userId = String(body.userId || '').trim();
        if (!UUID_RE.test(userId)) {
          return sendJson(res, 400, { error: 'Valid user ID is required.' });
        }

        const displayName = String(body.displayName || '').trim().replace(/\s+/g, ' ');
        if (displayName.length < 2 || displayName.length > 60) {
          return sendJson(res, 400, { error: 'Display name must be between 2 and 60 characters.' });
        }

        const patchPayload = { display_name: displayName };
        if (Object.prototype.hasOwnProperty.call(body, 'avatarKey')) {
          const parsedAvatar = parseAvatarKeyInput(body.avatarKey);
          if (!parsedAvatar.valid) {
            return sendJson(res, 400, { error: 'Invalid avatar selection.' });
          }
          patchPayload.avatar_key = parsedAvatar.value;
        }
        if (Object.prototype.hasOwnProperty.call(body, 'role')) {
          const nextRole = String(body.role || '').trim().toLowerCase();
          if (nextRole !== 'agent' && nextRole !== 'admin') {
            return sendJson(res, 400, { error: 'Role must be agent or admin.' });
          }
          if (userId === session.user.id && nextRole !== 'admin') {
            return sendJson(res, 400, { error: 'You cannot demote your own administrator account.' });
          }
          patchPayload.role = nextRole;
        }
        if (Object.prototype.hasOwnProperty.call(body, 'agentType')) {
          const parsedType = parseAgentTypeInput(body.agentType);
          if (!parsedType.valid) {
            return sendJson(res, 400, { error: 'Agent category must be Chat Agent, Phone Agent, Both, or Unassigned.' });
          }
          const rawPrefRes = await supabaseRequest(
            config,
            `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=workspace_prefs&limit=1`,
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          );
          const rawRow = rawPrefRes.ok && Array.isArray(rawPrefRes.data) ? rawPrefRes.data[0] : null;
          const mergedPrefs = rawRow?.workspace_prefs && typeof rawRow.workspace_prefs === 'object' && !Array.isArray(rawRow.workspace_prefs)
            ? { ...rawRow.workspace_prefs }
            : {};
          if (parsedType.value) {
            mergedPrefs.agentType = parsedType.value;
          } else {
            delete mergedPrefs.agentType;
          }
          patchPayload.workspace_prefs = mergedPrefs;
        }

        let patchRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
          {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: patchPayload,
          },
          fetchImpl
        );
        if (!patchRes.ok && Object.prototype.hasOwnProperty.call(patchPayload, 'avatar_key') && isAvatarConstraintError(patchRes)) {
          const rawPrefRes = await supabaseRequest(
            config,
            `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=workspace_prefs&limit=1`,
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          );
          const rawRow = rawPrefRes.ok && Array.isArray(rawPrefRes.data) ? rawPrefRes.data[0] : null;
          const mergedPrefs = patchPayload.workspace_prefs
            ? { ...patchPayload.workspace_prefs }
            : (rawRow?.workspace_prefs && typeof rawRow.workspace_prefs === 'object' && !Array.isArray(rawRow.workspace_prefs)
              ? { ...rawRow.workspace_prefs }
              : {});
          mergedPrefs.avatarKey = patchPayload.avatar_key;
          const fallbackPayload = { ...patchPayload, workspace_prefs: mergedPrefs };
          delete fallbackPayload.avatar_key;

          patchRes = await supabaseRequest(
            config,
            `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
            {
              method: 'PATCH',
              keyType: 'secret',
              headers: { Prefer: 'return=representation' },
              body: fallbackPayload,
            },
            fetchImpl
          );
        }
        const updatedProfile = Array.isArray(patchRes.data) ? patchRes.data[0] : null;
        if (!patchRes.ok || !updatedProfile) {
          const errCode = String(patchRes.data?.code || '');
          const errMsg = String(patchRes.data?.message || patchRes.data?.details || '');
          if (!patchRes.ok && (patchRes.status === 409 || errCode === '23505' || /profiles_single_admin_idx/i.test(errMsg))) {
            return sendJson(res, 409, { error: 'Another administrator account already exists.' });
          }
          return sendJson(res, patchRes.ok ? 404 : 503, { error: patchRes.ok ? 'User not found.' : 'Unable to update user profile.' });
        }

        const authUserUpdate = { user_metadata: { display_name: displayName } };
        if (Object.prototype.hasOwnProperty.call(patchPayload, 'role')) {
          authUserUpdate.app_metadata = { role: patchPayload.role };
        }
        await supabaseRequest(
          config,
          `/auth/v1/admin/users/${encodeURIComponent(userId)}`,
          {
            method: 'PUT',
            keyType: 'secret',
            body: authUserUpdate,
          },
          fetchImpl
        ).catch(() => null);

        return sendJson(res, 200, {
          ok: true,
          user: sanitizeProfile(updatedProfile),
        });
      }

      if (action === 'admin-reset-password') {
        const userId = String(body.userId || '').trim();
        const newPassword = String(body.newPassword || '');
        if (!UUID_RE.test(userId)) {
          return sendJson(res, 400, { error: 'Valid user ID is required.' });
        }
        if (newPassword.length < 8 || newPassword.length > 128) {
          return sendJson(res, 400, { error: 'New password must be between 8 and 128 characters.' });
        }

        const authRes = await supabaseRequest(
          config,
          `/auth/v1/admin/users/${encodeURIComponent(userId)}`,
          {
            method: 'PUT',
            keyType: 'secret',
            body: { password: newPassword },
          },
          fetchImpl
        );
        if (!authRes.ok) {
          return sendJson(res, 503, { error: 'Unable to reset user password right now.' });
        }

        return sendJson(res, 200, { ok: true, userId });
      }

      if (action === 'admin-reset-trusted-ip' || action === 'admin-toggle-ip-lock' || action === 'admin-force-logout') {
        const userId = String(body.userId || '').trim();
        if (!UUID_RE.test(userId)) {
          return sendJson(res, 400, { error: 'Valid user ID is required.' });
        }
        if (action === 'admin-force-logout' && userId === session.user.id) {
          return sendJson(res, 400, { error: 'Use Sign Out to end your own session.' });
        }

        const lookupRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        const targetProfile = Array.isArray(lookupRes.data) ? lookupRes.data[0] : null;
        if (!targetProfile) {
          return sendJson(res, 404, { error: 'User not found.' });
        }

        const existingPrefs = targetProfile.workspace_prefs && typeof targetProfile.workspace_prefs === 'object' && !Array.isArray(targetProfile.workspace_prefs)
          ? { ...targetProfile.workspace_prefs }
          : {};
        const sec = getRawSecurityState(existingPrefs);

        if (action === 'admin-reset-trusted-ip') {
          existingPrefs.security = {
            ...sec,
            trustedIpHash: '',
            trustedLocation: '',
            boundAt: null,
            lastBlockedLocation: '',
            lastBlockedAt: null,
          };
        } else if (action === 'admin-toggle-ip-lock') {
          existingPrefs.security = {
            ...sec,
            ipLockEnabled: Boolean(body.enabled),
          };
        } else if (action === 'admin-force-logout') {
          existingPrefs.security = {
            ...sec,
            activeSessionId: generateSessionId(),
          };
        }

        const patchRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at`,
          {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: { workspace_prefs: existingPrefs },
          },
          fetchImpl
        );
        if (!patchRes.ok) {
          return sendJson(res, 503, { error: 'Unable to update user security settings right now.' });
        }
        if (action === 'admin-force-logout') {
          await revokeSupabaseUserSessions(config, userId, fetchImpl);
        }
        const updated = Array.isArray(patchRes.data) ? patchRes.data[0] : { ...targetProfile, workspace_prefs: existingPrefs };
        return sendJson(res, 200, {
          ok: true,
          user: sanitizeProfile(updated),
        });
      }

      if (action === 'admin-set-timeout') {
        const userId = String(body.userId || '').trim();
        if (!UUID_RE.test(userId)) {
          return sendJson(res, 400, { error: 'Valid user ID is required.' });
        }
        if (userId === session.user.id) {
          return sendJson(res, 400, { error: 'You cannot time out your own administrator account.' });
        }

        const lookupRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,role,workspace_prefs&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        const targetProfile = Array.isArray(lookupRes.data) ? lookupRes.data[0] : null;
        if (!targetProfile) {
          return sendJson(res, 404, { error: 'User not found.' });
        }
        if (targetProfile.role === 'admin') {
          return sendJson(res, 400, { error: 'Administrator accounts cannot be timed out.' });
        }

        const existingPrefs = targetProfile.workspace_prefs && typeof targetProfile.workspace_prefs === 'object' && !Array.isArray(targetProfile.workspace_prefs)
          ? { ...targetProfile.workspace_prefs }
          : {};

        if (body.clear === true) {
          delete existingPrefs.adminTimeout;
        } else {
          const scope = String(body.scope || '').trim().toLowerCase();
          const durationUnit = String(body.durationUnit || '').trim().toLowerCase();
          const durationValue = Math.floor(Number(body.durationValue));
          const reason = String(body.reason || '').trim().slice(0, 160);

          if (!ALLOWED_TIMEOUT_SCOPES.has(scope)) {
            return sendJson(res, 400, { error: 'Select Chat Desk, Phone Desk, or Both.' });
          }
          if (!Object.hasOwn(TIMEOUT_UNIT_MS, durationUnit)) {
            return sendJson(res, 400, { error: 'Select a valid duration unit (hour, day, week, month, or year).' });
          }
          if (!Number.isFinite(durationValue) || durationValue < 1 || durationValue > 365) {
            return sendJson(res, 400, { error: 'Duration must be between 1 and 365.' });
          }

          const nowMs = Date.now();
          const untilIso = new Date(nowMs + durationValue * TIMEOUT_UNIT_MS[durationUnit]).toISOString();
          existingPrefs.adminTimeout = {
            scope,
            until: untilIso,
            durationValue,
            durationUnit,
            reason,
            setAt: new Date(nowMs).toISOString(),
            setBy: session.user.displayName || session.user.email || 'Admin',
          };
        }

        const patchRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at`,
          {
            method: 'PATCH',
            keyType: 'secret',
            headers: { Prefer: 'return=representation' },
            body: { workspace_prefs: existingPrefs },
          },
          fetchImpl
        );
        const updatedProfile = Array.isArray(patchRes.data) ? patchRes.data[0] : null;
        if (!patchRes.ok || !updatedProfile) {
          return sendJson(res, 503, { error: 'Unable to update user timeout right now.' });
        }

        return sendJson(res, 200, {
          ok: true,
          user: sanitizeProfile(updatedProfile),
        });
      }

      if (action === 'delete-user') {
        const userId = String(body.userId || '').trim();
        if (!UUID_RE.test(userId)) {
          return sendJson(res, 400, { error: 'Valid user ID is required.' });
        }
        if (userId === session.user.id) {
          return sendJson(res, 400, { error: 'You cannot delete your own administrator account.' });
        }

        const lookupRes = await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=id,role&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        const target = Array.isArray(lookupRes.data) ? lookupRes.data[0] : null;
        if (!target) {
          return sendJson(res, 404, { error: 'User not found.' });
        }
        if (target.role === 'admin') {
          return sendJson(res, 400, { error: 'Demote administrator role before removing this account.' });
        }

        const delAuthRes = await supabaseRequest(
          config,
          `/auth/v1/admin/users/${encodeURIComponent(userId)}`,
          { method: 'DELETE', keyType: 'secret' },
          fetchImpl
        );
        if (!delAuthRes.ok) {
          return sendJson(res, 503, { error: 'Unable to remove user account.' });
        }

        await supabaseRequest(
          config,
          `/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
          { method: 'DELETE', keyType: 'secret' },
          fetchImpl
        ).catch(() => null);

        return sendJson(res, 200, { ok: true, deletedUserId: userId });
      }

      if (action === 'create-update' || action === 'edit-update') {
        const title = String(body.title || '').trim().replace(/\s+/g, ' ');
        const summary = String(body.summary || '').trim();
        const category = String(body.category || 'feature').trim().toLowerCase();
        const versionTag = String(body.versionTag || '').trim().slice(0, 24);
        const isPinned = Boolean(body.isPinned);

        if (title.length < 3 || title.length > 140) {
          return sendJson(res, 400, { error: 'Update title must be between 3 and 140 characters.' });
        }
        const minSummaryLen = category === 'announcement' ? 3 : 10;
        if (summary.length < minSummaryLen || summary.length > 2000) {
          return sendJson(res, 400, { error: `Update summary must be between ${minSummaryLen} and 2000 characters.` });
        }
        if (!ALLOWED_UPDATE_CATEGORIES.has(category)) {
          return sendJson(res, 400, { error: 'Invalid update category.' });
        }

        if (action === 'edit-update') {
          const updateId = Number(body.updateId);
          if (!Number.isInteger(updateId) || updateId <= 0) {
            return sendJson(res, 400, { error: 'Valid update ID is required.' });
          }
          const patchRes = await supabaseRequest(
            config,
            `/rest/v1/site_updates?id=eq.${encodeURIComponent(updateId)}`,
            {
              method: 'PATCH',
              keyType: 'secret',
              headers: { Prefer: 'return=representation' },
              body: {
                title,
                summary,
                category,
                version_tag: versionTag,
                is_pinned: isPinned,
              },
            },
            fetchImpl
          );
          const updated = Array.isArray(patchRes.data) ? patchRes.data[0] : null;
          if (!patchRes.ok || !updated) {
            return sendJson(res, patchRes.ok ? 404 : 503, { error: patchRes.ok ? 'Workspace update not found.' : 'Unable to save workspace update.' });
          }
          const authorMap = new Map([[session.user.id, session.user]]);
          return sendJson(res, 200, {
            ok: true,
            update: formatSiteUpdateRow(updated, authorMap),
          });
        }

        const insertRes = await supabaseRequest(config, '/rest/v1/site_updates', {
          method: 'POST',
          keyType: 'secret',
          headers: { Prefer: 'return=representation' },
          body: {
            title,
            summary,
            category,
            version_tag: versionTag,
            is_pinned: isPinned,
            published_by: session.user.id,
          },
        }, fetchImpl);

        const created = Array.isArray(insertRes.data) ? insertRes.data[0] : null;
        if (!insertRes.ok || !created) {
          return sendJson(res, 503, { error: 'Unable to publish workspace update.' });
        }

        const authorMap = new Map([[session.user.id, session.user]]);
        return sendJson(res, 201, {
          update: formatSiteUpdateRow(created, authorMap),
        });
      }

      if (action === 'admin-clear-banner') {
        const clearRes = await supabaseRequest(
          config,
          '/rest/v1/site_updates?category=eq.announcement&is_pinned=eq.true',
          {
            method: 'PATCH',
            keyType: 'secret',
            body: { is_pinned: false },
          },
          fetchImpl
        );
        if (!clearRes.ok) {
          return sendJson(res, 503, { error: 'Unable to clear live announcement banner.' });
        }
        return sendJson(res, 200, { ok: true });
      }

      if (action === 'delete-update') {
        const updateId = Number(body.updateId);
        if (!Number.isInteger(updateId) || updateId <= 0) {
          return sendJson(res, 400, { error: 'Valid update ID is required.' });
        }

        const deleteRes = await supabaseRequest(
          config,
          `/rest/v1/site_updates?id=eq.${encodeURIComponent(updateId)}`,
          { method: 'DELETE', keyType: 'secret' },
          fetchImpl
        );
        if (!deleteRes.ok) {
          return sendJson(res, 503, { error: 'Unable to delete workspace update.' });
        }

        return sendJson(res, 200, { ok: true, deletedId: updateId });
      }
    } catch {
      return sendJson(res, 503, { error: 'Admin operation failed.' });
    }

    return sendJson(res, 400, { error: 'Unsupported admin action.' });
  };
}

export default createAdminHandler();
