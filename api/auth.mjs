import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  checkSameOrigin,
  clearSessionCookies,
  deriveSyntheticEmailFromNickname,
  enforceRateLimit,
  extractClientNetworkInfo,
  fetchRawWorkspacePrefs,
  generateSessionId,
  getRawSecurityState,
  getSafePublicName,
  getSessionContext,
  getSupabaseConfig,
  isAvatarConstraintError,
  isValidEmail,
  normalizeAgentType,
  normalizeEmail,
  normalizeReviewNameMode,
  parseAvatarKeyInput,
  parseCookies,
  parseNicknameInput,
  readJsonBody,
  sanitizeProfile,
  sendJson,
  sendRateLimited,
  setSessionCookies,
  supabaseRequest,
} from './_supabase.mjs';

const ALLOWED_POST_ACTIONS = new Set(['login', 'register', 'logout', 'track-event', 'update-profile', 'save-workspace-prefs']);
export const VALID_DRILL_BADGE_IDS = new Set([
  'first-spark',
  'sprint-ace',
  'hot-streak',
  'flawless-run',
  'policy-pro',
  'state-navigator',
  'address-whisperer',
  'century-club',
]);

export function sanitizeDrillStats(raw, existing = null) {
  const prev = existing && typeof existing === 'object' && !Array.isArray(existing) ? existing : {};
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const clampInt = (v, max) => {
    const n = Math.floor(Number(v) || 0);
    return Number.isFinite(n) ? Math.max(0, Math.min(max, n)) : 0;
  };
  const prevBadges = Array.isArray(prev.badges) ? prev.badges.filter(b => VALID_DRILL_BADGE_IDS.has(b)) : [];
  const nextBadgesRaw = Array.isArray(src.badges) ? src.badges.filter(b => VALID_DRILL_BADGE_IDS.has(b)) : [];
  const mergedBadges = Array.from(new Set([...prevBadges, ...nextBadgesRaw]));
  const unlockedSet = new Set(mergedBadges);

  let equipped = [];
  if (Array.isArray(src.equippedBadges)) {
    for (const b of src.equippedBadges) {
      if (unlockedSet.has(b) && !equipped.includes(b)) {
        equipped.push(b);
        if (equipped.length >= 3) break;
      }
    }
  } else if (Array.isArray(prev.equippedBadges)) {
    for (const b of prev.equippedBadges) {
      if (unlockedSet.has(b) && !equipped.includes(b)) {
        equipped.push(b);
        if (equipped.length >= 3) break;
      }
    }
    if (!equipped.length && mergedBadges.length) {
      equipped = mergedBadges.slice(0, 3);
    }
  } else {
    equipped = mergedBadges.slice(0, 3);
  }

  return {
    bestScore: Math.max(clampInt(prev.bestScore, 5000), clampInt(src.bestScore, 5000)),
    bestStreak: Math.max(clampInt(prev.bestStreak, 200), clampInt(src.bestStreak, 200)),
    bestAccuracy: Math.max(clampInt(prev.bestAccuracy, 100), clampInt(src.bestAccuracy, 100)),
    totalRuns: Math.max(clampInt(prev.totalRuns, 100000), clampInt(src.totalRuns, 100000)),
    totalCorrect: Math.max(clampInt(prev.totalCorrect, 500000), clampInt(src.totalCorrect, 500000)),
    badges: mergedBadges,
    equippedBadges: equipped,
    updatedAt: typeof src.updatedAt === 'string' && src.updatedAt.trim()
      ? src.updatedAt.trim().slice(0, 40)
      : (typeof prev.updatedAt === 'string' ? prev.updatedAt.slice(0, 40) : null),
  };
}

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
  if (raw.chatScriptHotkeys && typeof raw.chatScriptHotkeys === 'object' && !Array.isArray(raw.chatScriptHotkeys)) {
    const VALID_HOTKEY_RE = /^(?:(?:Ctrl\+Alt|Ctrl\+Shift|Alt\+Shift|Alt)\+[A-Z0-9]|F(?:2|4|6|7|8|9|10))$/;
    const cleanHotkeys = {};
    const usedCombos = new Set();
    for (const [rawId, rawCombo] of Object.entries(raw.chatScriptHotkeys).slice(0, 20)) {
      const scriptId = String(rawId || '').trim();
      const combo = typeof rawCombo === 'string' ? rawCombo.trim() : '';
      if (!/^[a-z0-9-]{2,32}$/.test(scriptId)) continue;
      if (!VALID_HOTKEY_RE.test(combo) || combo === 'Alt+Q') continue;
      if (usedCombos.has(combo)) continue;
      usedCombos.add(combo);
      cleanHotkeys[scriptId] = combo;
    }
    base.chatScriptHotkeys = cleanHotkeys;
  }
  if (raw.globalHotkeys && typeof raw.globalHotkeys === 'object' && !Array.isArray(raw.globalHotkeys)) {
    const VALID_GLOBAL_HOTKEY_RE = /^(?:(?:Ctrl\+Alt|Ctrl\+Shift|Alt\+Shift|Alt)\+[A-Z0-9]|F(?:2|4|6|7|8|9|10))$/;
    const cleanGlobal = {};
    const usedCombos = new Set();
    for (const [rawId, rawCombo] of Object.entries(raw.globalHotkeys).slice(0, 24)) {
      const actionId = String(rawId || '').trim();
      const combo = typeof rawCombo === 'string' ? rawCombo.trim() : '';
      if (!/^[a-z0-9-]{2,36}$/.test(actionId)) continue;
      if (!VALID_GLOBAL_HOTKEY_RE.test(combo)) continue;
      if (usedCombos.has(combo)) continue;
      usedCombos.add(combo);
      cleanGlobal[actionId] = combo;
    }
    base.globalHotkeys = cleanGlobal;
  }
  if (typeof raw.chatDockCompact === 'boolean') {
    base.chatDockCompact = raw.chatDockCompact;
  }
  if (raw.shiftReminders && typeof raw.shiftReminders === 'object' && !Array.isArray(raw.shiftReminders)) {
    const ALLOWED_TONES = new Set(['alarm', 'bell', 'chime']);
    const hhmm = v => (/^\d{2}:\d{2}$/.test(String(v || '')) ? String(v) : '');
    const daysOff = Array.isArray(raw.shiftReminders.daysOff)
      ? [...new Set(raw.shiftReminders.daysOff.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].sort((a, b) => a - b)
      : [0, 6];
    base.shiftReminders = {
      enabled: Boolean(raw.shiftReminders.enabled),
      sound: raw.shiftReminders.sound === undefined ? true : Boolean(raw.shiftReminders.sound),
      tone: ALLOWED_TONES.has(String(raw.shiftReminders.tone || '')) ? String(raw.shiftReminders.tone) : 'alarm',
      daysOff,
      start: hhmm(raw.shiftReminders.start),
      break1: hhmm(raw.shiftReminders.break1),
      lunch: hhmm(raw.shiftReminders.lunch),
      break2: hhmm(raw.shiftReminders.break2),
      clockout: hhmm(raw.shiftReminders.clockout),
    };
  }
  if (raw.drillStats && typeof raw.drillStats === 'object' && !Array.isArray(raw.drillStats)) {
    base.drillStats = sanitizeDrillStats(raw.drillStats, base.drillStats);
  }
  return base;
}
const ALLOWED_EVENT_TYPES = new Set(['tool_use', 'note_use', 'desk_visit']);
const ALLOWED_DESKS = new Set(['chat', 'phone', 'bank', 'overview']);
const VALID_INVITE_RE = /^[A-Z0-9-]{4,32}$/;
const VALID_TOOL_KEY_RE = /^[a-z0-9-]{2,48}$/;
const VALID_NOTE_ID_RE = /^note-[a-z0-9-]{2,64}$/;
const VALID_EVENT_ID_RE = /^[a-zA-Z0-9_-]{8,80}$/;

function escapePostgrestIlike(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/_/g, '\\_');
}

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

export function buildUserProfileStats(user = {}, events = [], nowDate = new Date(), options = {}) {
  const nowMs = nowDate instanceof Date && Number.isFinite(nowDate.getTime()) ? nowDate.getTime() : Date.now();
  const refDate = new Date(nowMs);
  const utcYear = refDate.getUTCFullYear();
  const utcMonth = refDate.getUTCMonth();
  const utcDay = refDate.getUTCDate();
  const todayMs = Date.UTC(utcYear, utcMonth, utcDay);
  const todayStr = new Date(todayMs).toISOString().slice(0, 10);
  const cutoff7dMs = Date.UTC(utcYear, utcMonth, utcDay - 6);
  const cutoff30dMs = Date.UTC(utcYear, utcMonth, utcDay - 29);

  const makeEmptyBucket = () => ({
    totalUses: 0,
    noteCopies: 0,
    chatUses: 0,
    phoneUses: 0,
    referenceUses: 0,
    toolCounts: Object.create(null),
    noteCounts: Object.create(null),
  });

  const buckets = {
    today: makeEmptyBucket(),
    '7d': makeEmptyBucket(),
    '30d': makeEmptyBucket(),
    all: makeEmptyBucket(),
  };

  const dateCounts = Object.create(null);

  for (const ev of Array.isArray(events) ? events : []) {
    if (!ev || typeof ev !== 'object') continue;
    const eventType = String(ev.event_type || ev.eventType || '').trim();
    if (eventType !== 'tool_use' && eventType !== 'note_use') continue;

    const rawTs = ev.created_at || ev.createdAt;
    const evMs = rawTs ? Date.parse(rawTs) : NaN;
    const evDateStr = Number.isFinite(evMs) ? new Date(evMs).toISOString().slice(0, 10) : '';
    const evDayMs = evDateStr ? Date.parse(`${evDateStr}T00:00:00Z`) : NaN;

    if (evDateStr) {
      dateCounts[evDateStr] = (dateCounts[evDateStr] || 0) + 1;
    }

    const targets = ['all'];
    if (Number.isFinite(evDayMs)) {
      if (evDateStr === todayStr) targets.push('today');
      if (evDayMs >= cutoff7dMs) targets.push('7d');
      if (evDayMs >= cutoff30dMs) targets.push('30d');
    }

    const desk = String(ev.desk || '').trim().toLowerCase();
    const toolKey = String(ev.tool_key || ev.toolKey || '').trim();
    const noteId = String(ev.note_id || ev.noteId || '').trim();

    for (const key of targets) {
      const b = buckets[key];
      b.totalUses += 1;
      if (desk === 'chat') b.chatUses += 1;
      else if (desk === 'phone') b.phoneUses += 1;
      else if (desk) b.referenceUses += 1;

      if (toolKey) {
        b.toolCounts[toolKey] = (b.toolCounts[toolKey] || 0) + 1;
      }
      if (eventType === 'note_use' && noteId) {
        b.noteCopies += 1;
        b.noteCounts[noteId] = (b.noteCounts[noteId] || 0) + 1;
      }
    }
  }

  const finalizeBucket = b => ({
    totalUses: b.totalUses,
    noteCopies: b.noteCopies,
    chatUses: b.chatUses,
    phoneUses: b.phoneUses,
    referenceUses: b.referenceUses,
    topTools: Object.entries(b.toolCounts)
      .sort((a, z) => z[1] - a[1] || a[0].localeCompare(z[0]))
      .slice(0, 8)
      .map(([toolKey, count]) => ({ toolKey, count })),
    topNotations: Object.entries(b.noteCounts)
      .sort((a, z) => z[1] - a[1] || a[0].localeCompare(z[0]))
      .slice(0, 8)
      .map(([noteId, count]) => ({ noteId, count })),
  });

  const windows = {
    today: finalizeBucket(buckets.today),
    '7d': finalizeBucket(buckets['7d']),
    '30d': finalizeBucket(buckets['30d']),
    all: finalizeBucket(buckets.all),
  };

  const heatmap = [];
  for (let offset = 29; offset >= 0; offset -= 1) {
    const dStr = new Date(Date.UTC(utcYear, utcMonth, utcDay - offset)).toISOString().slice(0, 10);
    const count = dateCounts[dStr] || 0;
    const level = count <= 0 ? 0 : count <= 2 ? 1 : count <= 6 ? 2 : count <= 14 ? 3 : 4;
    heatmap.push({ date: dStr, count, level });
  }

  const dayNumbers = Object.keys(dateCounts)
    .map(d => Math.floor(Date.parse(`${d}T00:00:00Z`) / 86400000))
    .filter(n => Number.isFinite(n))
    .sort((a, b) => a - b);

  const daySet = new Set(dayNumbers);
  const activeDays = dayNumbers.length;

  let bestStreak = 0;
  let running = 0;
  let prevDay = null;
  for (const dayNum of dayNumbers) {
    if (prevDay !== null && dayNum === prevDay + 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevDay = dayNum;
  }

  const todayDayNum = Math.floor(todayMs / 86400000);
  let currentStreak = 0;
  let probeDay = daySet.has(todayDayNum)
    ? todayDayNum
    : (daySet.has(todayDayNum - 1) ? todayDayNum - 1 : null);
  while (probeDay !== null && daySet.has(probeDay)) {
    currentStreak += 1;
    probeDay -= 1;
  }

  const allStats = windows.all;
  const topToolKey = allStats.topTools[0]?.toolKey || '';
  let playstyle;
  if (allStats.totalUses === 0) {
    playstyle = {
      title: 'Fresh Starter',
      subtitle: 'Copy your first script or EPIC notation to unlock live desk insights.',
    };
  } else if (allStats.noteCopies >= 25 && allStats.phoneUses >= allStats.chatUses * 1.5) {
    playstyle = {
      title: 'EPIC Notation Master',
      subtitle: 'Phone Desk documentation pro keeping loan records spotless.',
    };
  } else if (
    allStats.chatUses >= 10 &&
    allStats.phoneUses >= 10 &&
    Math.min(allStats.chatUses, allStats.phoneUses) / Math.max(allStats.chatUses, allStats.phoneUses) >= 0.35
  ) {
    playstyle = {
      title: 'Dual-Desk Ace',
      subtitle: 'Equally sharp handling live Five9 chats and phone calls.',
    };
  } else if (topToolKey === 'pif-quote' || topToolKey === 'pending-pif' || topToolKey === 'pay-off') {
    playstyle = {
      title: 'PIF Strategist',
      subtitle: 'Fast and accurate with payoff quotes and payment disclosures.',
    };
  } else if (topToolKey === 'chat-formatter') {
    playstyle = {
      title: 'Speed Formatter',
      subtitle: 'Turning raw Five9 transcripts into clean summaries in seconds.',
    };
  } else if (allStats.chatUses >= allStats.phoneUses) {
    playstyle = {
      title: 'Chat Desk Specialist',
      subtitle: 'Streamlining live chat scripts, disclosures, and follow-ups.',
    };
  } else {
    playstyle = {
      title: 'Phone Desk Specialist',
      subtitle: 'Consistent accuracy across calls, worksheets, and EPIC notations.',
    };
  }

  const prefs = user?.workspacePrefs && typeof user.workspacePrefs === 'object' ? user.workspacePrefs : {};
  const hasCustomized = Boolean(
    user?.avatarKey ||
    (Array.isArray(prefs.pinnedNoteIds) && prefs.pinnedNoteIds.length > 0) ||
    (Array.isArray(prefs.chatScriptOrder) && prefs.chatScriptOrder.length > 0)
  );

  const badges = [
    {
      id: 'getting-started',
      title: 'Getting Started',
      description: 'Complete 10 tool or notation actions',
      unlocked: allStats.totalUses >= 10,
      progressText: `${Math.min(allStats.totalUses, 10)} / 10`,
    },
    {
      id: 'century-club',
      title: 'Century Club',
      description: 'Reach 100 total workspace actions',
      unlocked: allStats.totalUses >= 100,
      progressText: `${Math.min(allStats.totalUses, 100)} / 100`,
    },
    {
      id: 'power-agent',
      title: 'Power Agent',
      description: 'Reach 500 total workspace actions',
      unlocked: allStats.totalUses >= 500,
      progressText: `${Math.min(allStats.totalUses, 500)} / 500`,
    },
    {
      id: 'notation-pro',
      title: 'Notation Pro',
      description: 'Copy 50 EPIC note templates',
      unlocked: allStats.noteCopies >= 50,
      progressText: `${Math.min(allStats.noteCopies, 50)} / 50`,
    },
    {
      id: 'dual-desk-ace',
      title: 'Dual-Desk Ace',
      description: 'Use tools on both Chat Desk and Phone Desk',
      unlocked: allStats.chatUses > 0 && allStats.phoneUses > 0,
      progressText: `${(allStats.chatUses > 0 ? 1 : 0) + (allStats.phoneUses > 0 ? 1 : 0)} / 2 desks`,
    },
    {
      id: 'streak-5',
      title: 'Streak x5',
      description: 'Stay active for 5 consecutive workdays',
      unlocked: bestStreak >= 5,
      progressText: `${Math.min(bestStreak, 5)} / 5 days`,
    },
    {
      id: 'customizer',
      title: 'Customizer',
      description: 'Pick an avatar, pin notes, or reorder Chat scripts',
      unlocked: hasCustomized,
      progressText: hasCustomized ? 'Configured' : 'Customize avatar or favorites',
    },
  ];

  const isPublicView = Boolean(options && options.isPublicView);
  const resolvedAgentType = user?.agentType || normalizeAgentType(prefs.agentType) || null;
  const resolvedReviewNameMode = user?.reviewNameMode || normalizeReviewNameMode(prefs.reviewNameMode);
  return {
    ok: true,
    isOwnProfile: !isPublicView,
    profile: {
      id: user?.id || null,
      publicName: getSafePublicName(isPublicView ? { nickname: user?.nickname } : user, 'Workspace User'),
      agentType: resolvedAgentType,
      role: user?.role || 'agent',
      avatarKey: user?.avatarKey || null,
      createdAt: user?.createdAt || null,
      ...(!isPublicView && {
        displayName: user?.displayName || 'Workspace User',
        nickname: user?.nickname || null,
        reviewNameMode: resolvedReviewNameMode,
        email: user?.email || '',
        lastSignInAt: user?.lastSignInAt || null,
      }),
    },
    summary: {
      activeDays,
      currentStreak,
      bestStreak,
      totalAllTimeUses: allStats.totalUses,
      totalNoteCopies: allStats.noteCopies,
      memberSince: user?.createdAt || null,
    },
    windows,
    heatmap,
    playstyle,
    badges,
    drillStats: sanitizeDrillStats(prefs.drillStats || null),
  };
}

export function createAuthHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }

    const config = getSupabaseConfig(env);

    if (req.method === 'GET') {
      let reqView = typeof req.query?.view === 'string' ? req.query.view : '';
      if (!reqView) {
        try {
          reqView = new URL(req.url || '/api/auth', 'http://localhost').searchParams.get('view') || '';
        } catch {
          reqView = '';
        }
      }

      if (!config.configured) {
        if (reqView === 'drill-leaderboard') {
          return sendJson(res, 200, {
            ok: true,
            configured: false,
            leaderboard: [],
            totalPlayers: 0,
            topScore: 0,
            selfRank: null,
          });
        }
        if (reqView === 'profile-stats' || reqView === 'team-directory') {
          return sendJson(res, 401, { error: 'Sign in required.' });
        }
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

        if (reqView === 'drill-leaderboard') {
          const lbRes = await supabaseRequest(
            config,
            '/rest/v1/profiles?status=eq.active&select=id,display_name,role,status,avatar_key,created_at,pref_nickname:workspace_prefs->>nickname,pref_agent_type:workspace_prefs->>agentType,pref_avatar_key:workspace_prefs->>avatarKey,pref_drill_stats:workspace_prefs->drillStats&order=created_at.asc&limit=300',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          );
          if (!lbRes.ok || !Array.isArray(lbRes.data)) {
            return sendJson(res, 503, { error: 'Unable to load public leaderboard right now.' });
          }
          const entries = lbRes.data
            .map(row => {
              const clean = sanitizeProfile(row);
              const ds = sanitizeDrillStats(clean.workspacePrefs?.drillStats || null);
              return {
                id: clean.id,
                publicName: clean.publicName,
                avatarKey: clean.avatarKey,
                role: clean.role,
                agentType: clean.agentType,
                bestScore: ds.bestScore,
                bestStreak: ds.bestStreak,
                bestAccuracy: ds.bestAccuracy,
                totalRuns: ds.totalRuns,
                totalCorrect: ds.totalCorrect,
                badges: ds.badges,
                equippedBadges: ds.equippedBadges,
                updatedAt: ds.updatedAt,
                isSelf: Boolean(session.authenticated && session.user?.id === clean.id),
              };
            })
            .filter(e => e.totalRuns > 0 || e.bestScore > 0 || e.badges.length > 0)
            .sort((a, b) =>
              (b.bestScore - a.bestScore) ||
              (b.bestStreak - a.bestStreak) ||
              (b.bestAccuracy - a.bestAccuracy) ||
              (b.totalCorrect - a.totalCorrect) ||
              a.publicName.localeCompare(b.publicName)
            );

          const ranked = entries.map((e, idx) => ({ rank: idx + 1, ...e }));
          const selfEntry = ranked.find(e => e.isSelf) || null;
          return sendJson(res, 200, {
            ok: true,
            configured: true,
            leaderboard: ranked.slice(0, 50),
            totalPlayers: ranked.length,
            topScore: ranked[0]?.bestScore || 0,
            selfRank: selfEntry ? selfEntry.rank : null,
          });
        }

        if (reqView === 'team-directory') {
          if (!session.authenticated || !session.user?.id) {
            return sendJson(res, 401, { error: 'Sign in required.' });
          }
          const dirRes = await supabaseRequest(
            config,
            '/rest/v1/profiles?status=eq.active&select=id,display_name,role,status,avatar_key,created_at,pref_nickname:workspace_prefs->>nickname,pref_agent_type:workspace_prefs->>agentType,pref_avatar_key:workspace_prefs->>avatarKey&order=created_at.asc&limit=200',
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          );
          if (!dirRes.ok || !Array.isArray(dirRes.data)) {
            return sendJson(res, 503, { error: 'Unable to load team directory right now.' });
          }
          const members = dirRes.data.map(row => {
            const clean = sanitizeProfile(row);
            return {
              id: clean.id,
              publicName: clean.publicName,
              nickname: clean.nickname,
              avatarKey: clean.avatarKey,
              role: clean.role,
              agentType: clean.agentType,
              createdAt: clean.createdAt,
              isSelf: clean.id === session.user.id,
            };
          });
          return sendJson(res, 200, { ok: true, members });
        }

        if (reqView === 'profile-stats') {
          if (!session.authenticated || !session.user?.id) {
            return sendJson(res, 401, { error: 'Sign in required.' });
          }
          const reqUrlObj = new URL(req.url || '/', 'https://jp-workspace.local');
          const requestedUserId = String(reqUrlObj.searchParams.get('userId') || '').trim();
          const isViewingOther = Boolean(requestedUserId && requestedUserId !== session.user.id);
          const canViewIdentity = isViewingOther && session.user.role === 'admin';

          let targetUser = session.user;
          if (isViewingOther) {
            if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedUserId)) {
              return sendJson(res, 400, { error: 'Valid user ID is required.' });
            }
            const identityColumns = canViewIdentity ? ',display_name,email' : '';
            const targetRes = await supabaseRequest(
              config,
              `/rest/v1/profiles?id=eq.${encodeURIComponent(requestedUserId)}&status=eq.active&select=id,role,status,avatar_key,workspace_prefs,created_at${identityColumns}&limit=1`,
              { method: 'GET', keyType: 'secret' },
              fetchImpl
            );
            const targetRow = targetRes.ok && Array.isArray(targetRes.data) ? targetRes.data[0] : null;
            if (!targetRow) {
              return sendJson(res, 404, { error: 'User profile not found.' });
            }
            targetUser = sanitizeProfile(targetRow);
          }

          const eventsRes = await supabaseRequest(
            config,
            `/rest/v1/tool_usage_events?user_id=eq.${encodeURIComponent(targetUser.id)}&select=event_type,desk,tool_key,note_id,created_at&order=created_at.desc&limit=5000`,
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          );
          if (!eventsRes.ok) {
            return sendJson(res, 503, { error: 'Unable to load profile statistics right now.' });
          }
          const stats = buildUserProfileStats(targetUser, Array.isArray(eventsRes.data) ? eventsRes.data : [], new Date(), {
            isPublicView: isViewingOther,
          });
          if (canViewIdentity) {
            stats.adminIdentity = Object.fromEntries(Object.entries({
              displayName: targetUser.displayName,
              email: targetUser.email,
              role: targetUser.role,
              agentType: targetUser.agentType,
            }).filter(([, value]) => value));
          }
          return sendJson(res, 200, stats);
        }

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
      body = await readJsonBody(req, 73728);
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
    if (action !== 'save-workspace-prefs' && Buffer.byteLength(JSON.stringify(body), 'utf8') > 8192) {
      return sendJson(res, 400, { error: 'Invalid request body.' });
    }

    if (action === 'logout') {
      const cookies = parseCookies(req);
      if (config.configured && (cookies[ACCESS_COOKIE] || cookies[REFRESH_COOKIE])) {
        try {
          const noopRes = { setHeader() {}, getHeader() { return undefined; } };
          const logoutSession = await getSessionContext(req, noopRes, { env, fetchImpl });
          if (logoutSession?.authenticated && logoutSession.user?.id) {
            const rawPrefsRes = await fetchRawWorkspacePrefs(config, logoutSession.user.id, fetchImpl);
            if (rawPrefsRes.ok && rawPrefsRes.prefs) {
              const existingSec = getRawSecurityState(rawPrefsRes.prefs);
              if (existingSec.activeSessionId) {
                await supabaseRequest(
                  config,
                  `/rest/v1/profiles?id=eq.${encodeURIComponent(logoutSession.user.id)}`,
                  {
                    method: 'PATCH',
                    keyType: 'secret',
                    body: {
                      workspace_prefs: {
                        ...rawPrefsRes.prefs,
                        security: { ...existingSec, activeSessionId: '' },
                      },
                    },
                  },
                  fetchImpl
                );
              }
            }
          }
        } catch {
          // Best-effort server-side session ID invalidation; always clear cookies below
        }
      }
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
        const net = extractClientNetworkInfo(req, env);
        if (net.ipHash) {
          const loginLimit = await enforceRateLimit(
            config,
            { bucketKey: `auth:login:${net.ipHash}`, windowSec: 60, maxRequests: 10 },
            fetchImpl
          );
          if (!loginLimit.allowed) {
            return sendRateLimited(res, loginLimit.retryAfterSec, 'Too many sign-in attempts. Please wait a minute and try again.');
          }
        }
        const rawIdentifier = String(body.identifier || body.email || body.nickname || '').trim();
        const password = typeof body.password === 'string' ? body.password : '';

        if (!rawIdentifier || rawIdentifier.length > 254 || !password || password.length > 256) {
          return sendJson(res, 400, { error: 'Enter your nickname or email and password.' });
        }

        let email = '';
        if (rawIdentifier.includes('@')) {
          email = normalizeEmail(rawIdentifier);
          if (!isValidEmail(email)) {
            return sendJson(res, 400, { error: 'Enter a valid email address and password.' });
          }
        } else {
          if (rawIdentifier.length < 2 || /[%*,()"']/.test(rawIdentifier)) {
            return sendJson(res, 401, { error: 'Invalid nickname/email or password.' });
          }
          const derivedEmail = deriveSyntheticEmailFromNickname(rawIdentifier);
          const escapedIdentifier = escapePostgrestIlike(rawIdentifier);
          const lookupQuery = derivedEmail
            ? `/rest/v1/profiles?select=id,email,workspace_prefs&or=(email.eq.${encodeURIComponent(derivedEmail)},workspace_prefs->>nickname.ilike.${encodeURIComponent(escapedIdentifier)})&limit=5`
            : `/rest/v1/profiles?select=id,email,workspace_prefs&workspace_prefs->>nickname=ilike.${encodeURIComponent(escapedIdentifier)}&limit=5`;
          const lookupRes = await supabaseRequest(
            config,
            lookupQuery,
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          );
          const normalizedIdLower = rawIdentifier.toLowerCase();
          const matchedRow = (lookupRes.ok && Array.isArray(lookupRes.data) ? lookupRes.data : []).find(row => {
            const rowEmail = normalizeEmail(row?.email || '');
            const rowNick = String(row?.workspace_prefs?.nickname || '').trim().toLowerCase();
            if (derivedEmail && rowEmail === derivedEmail) return true;
            return Boolean(rowNick && rowNick === normalizedIdLower);
          }) || null;
          email = matchedRow?.email ? normalizeEmail(matchedRow.email) : '';
          if (!isValidEmail(email)) {
            return sendJson(res, 401, { error: 'Invalid nickname/email or password.' });
          }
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
          return sendJson(res, 401, { error: 'Invalid nickname/email or password.' });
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
        const rateNet = extractClientNetworkInfo(req, env);
        if (rateNet.ipHash) {
          const regLimit = await enforceRateLimit(
            config,
            { bucketKey: `auth:register:${rateNet.ipHash}`, windowSec: 60, maxRequests: 10 },
            fetchImpl
          );
          if (!regLimit.allowed) {
            return sendRateLimited(res, regLimit.retryAfterSec, 'Too many registration attempts. Please wait a minute and try again.');
          }
        }
        let displayName = String(body.displayName || '').trim().replace(/\s+/g, ' ');
        const rawEmail = String(body.email || '').trim();
        const parsedNickname = parseNicknameInput(body.nickname);
        const nickname = parsedNickname.valid ? parsedNickname.value : null;
        if (nickname && (!displayName || /[^\s@]+@[^\s@]+/.test(displayName))) {
          displayName = nickname;
        }
        const password = typeof body.password === 'string' ? body.password : '';
        const inviteCode = String(body.inviteCode || '').trim().toUpperCase();

        if (displayName.length < 2 || displayName.length > 80) {
          return sendJson(res, 400, { error: 'Display name must be between 2 and 80 characters.' });
        }
        if (body.nickname !== undefined && body.nickname !== null && String(body.nickname).trim() !== '' && !parsedNickname.valid) {
          return sendJson(res, 400, { error: 'Nickname must be between 2 and 32 characters.' });
        }

        let email = '';
        if (rawEmail) {
          email = normalizeEmail(rawEmail);
          if (!isValidEmail(email)) {
            return sendJson(res, 400, { error: 'Enter a valid email address.' });
          }
        } else {
          if (!nickname) {
            return sendJson(res, 400, { error: 'Enter a nickname (2 to 32 characters).' });
          }
          email = deriveSyntheticEmailFromNickname(nickname);
          if (!isValidEmail(email)) {
            return sendJson(res, 400, { error: 'Nickname must include at least 2 letters or numbers.' });
          }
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
          return sendJson(res, 409, {
            error: rawEmail
              ? 'An account with this email already exists.'
              : 'This nickname is already taken. Please choose another one.',
          });
        }

        if (nickname && !/[%*,()"']/.test(nickname)) {
          const escapedNick = escapePostgrestIlike(nickname);
          const existingNickRes = await supabaseRequest(
            config,
            `/rest/v1/profiles?workspace_prefs->>nickname=ilike.${encodeURIComponent(escapedNick)}&select=id,workspace_prefs&limit=5`,
            { method: 'GET', keyType: 'secret' },
            fetchImpl
          );
          const targetNickLower = nickname.toLowerCase();
          const hasExactNick = (existingNickRes.ok && Array.isArray(existingNickRes.data) ? existingNickRes.data : []).some(row => {
            const rowNick = row?.workspace_prefs && typeof row.workspace_prefs === 'object'
              ? String(row.workspace_prefs.nickname || '').trim().toLowerCase()
              : '';
            return rowNick ? rowNick === targetNickLower : !/[_\\]/.test(nickname);
          });
          if (hasExactNick) {
            return sendJson(res, 409, { error: 'This nickname is already taken. Please choose another one.' });
          }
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
            user_metadata: { display_name: displayName, ...(nickname ? { nickname } : {}) },
          },
        }, fetchImpl);

        if (!createUserRes.ok || !createUserRes.data?.id) {
          await rollbackClaimedInvite(config, claimedInvite?.id, fetchImpl);
          const msg = String(createUserRes.data?.msg || createUserRes.data?.message || '');
          if (createUserRes.status === 422 || createUserRes.status === 409 || /already|exists|registered/i.test(msg)) {
            return sendJson(res, 409, {
              error: rawEmail
                ? 'An account with this email already exists.'
                : 'This nickname is already taken. Please choose another one.',
            });
          }
          return sendJson(res, 400, { error: 'Unable to create account. Please verify your details and try again.' });
        }

        const createdUserId = createUserRes.data.id;
        const initialPrefs = nickname ? { nickname } : {};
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
            workspace_prefs: initialPrefs,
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

        let rawPrefsLoaded = false;
        if (Object.hasOwn(body, 'nickname') || Object.hasOwn(body, 'reviewNameMode')) {
          let parsedNick = null;
          if (Object.hasOwn(body, 'nickname')) {
            parsedNick = parseNicknameInput(body.nickname);
            if (!parsedNick.valid) {
              return sendJson(res, 400, { error: 'Nickname must be between 2 and 32 characters (or leave blank to clear).' });
            }
          }
          const rawPrefRes = await fetchRawWorkspacePrefs(config, session.user.id, fetchImpl);
          if (!rawPrefRes.ok) {
            return sendJson(res, 503, { error: 'Unable to load your profile preferences right now.' });
          }
          const basePrefs = rawPrefRes.prefs;
          rawPrefsLoaded = true;
          if (parsedNick) {
            if (parsedNick.value) {
              basePrefs.nickname = parsedNick.value;
            } else {
              delete basePrefs.nickname;
            }
          }
          if (Object.hasOwn(body, 'reviewNameMode')) {
            basePrefs.reviewNameMode = normalizeReviewNameMode(body.reviewNameMode);
          }
          patch.workspace_prefs = basePrefs;
        }

        if (Object.keys(patch).length === 0) {
          return sendJson(res, 400, { error: 'No profile changes were submitted.' });
        }

        // If user previously used the workspace_prefs avatarKey fallback, keep it synced using raw DB prefs (preserving security & adminTimeout)
        if (Object.hasOwn(patch, 'avatar_key') && session.user?.workspacePrefs && Object.hasOwn(session.user.workspacePrefs, 'avatarKey')) {
          let basePrefs = patch.workspace_prefs ? { ...patch.workspace_prefs } : null;
          if (!basePrefs) {
            const rawPrefRes = await fetchRawWorkspacePrefs(config, session.user.id, fetchImpl);
            if (!rawPrefRes.ok) {
              return sendJson(res, 503, { error: 'Unable to load your profile preferences right now.' });
            }
            basePrefs = rawPrefRes.prefs;
            rawPrefsLoaded = true;
          }
          basePrefs.avatarKey = patch.avatar_key;
          patch.workspace_prefs = basePrefs;
        }

        let patchRes = await supabaseRequest(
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

        // Fallback cleanly to workspace_prefs.avatarKey if Postgres CHECK constraint rejects newer avatar keys
        if (!patchRes.ok && Object.hasOwn(patch, 'avatar_key') && isAvatarConstraintError(patchRes)) {
          const desiredAvatar = patch.avatar_key;
          let mergedPrefs;
          if (rawPrefsLoaded && patch.workspace_prefs) {
            mergedPrefs = { ...patch.workspace_prefs };
          } else {
            const rawPrefRes = await fetchRawWorkspacePrefs(config, session.user.id, fetchImpl);
            if (!rawPrefRes.ok) {
              return sendJson(res, 503, { error: 'Unable to save your profile right now.' });
            }
            mergedPrefs = rawPrefRes.prefs;
          }
          mergedPrefs.avatarKey = desiredAvatar;
          const fallbackPatch = { ...patch, workspace_prefs: mergedPrefs };
          delete fallbackPatch.avatar_key;

          patchRes = await supabaseRequest(
            config,
            `/rest/v1/profiles?id=eq.${encodeURIComponent(session.user.id)}&select=id,email,display_name,role,status,avatar_key,workspace_prefs,invite_code_id,last_sign_in_at,created_at`,
            {
              method: 'PATCH',
              keyType: 'secret',
              headers: { Prefer: 'return=representation' },
              body: fallbackPatch,
            },
            fetchImpl
          );
        }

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
        const rawPrefRes = await fetchRawWorkspacePrefs(config, session.user.id, fetchImpl);
        if (!rawPrefRes.ok) {
          return sendJson(res, 503, { error: 'Unable to load your workspace preferences right now.' });
        }
        const rawExistingPrefs = rawPrefRes.prefs;
        const merged = sanitizeWorkspacePrefsPayload(body.workspacePrefs, rawExistingPrefs);
        if (rawExistingPrefs.security && typeof rawExistingPrefs.security === 'object' && !Array.isArray(rawExistingPrefs.security)) {
          merged.security = rawExistingPrefs.security;
        }
        if (rawExistingPrefs.adminTimeout && typeof rawExistingPrefs.adminTimeout === 'object' && !Array.isArray(rawExistingPrefs.adminTimeout)) {
          merged.adminTimeout = rawExistingPrefs.adminTimeout;
        }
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
