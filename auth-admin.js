/* ==========================================================================
   JP Workspace - Authentication, Invite Registration & Admin Control Center
   Pure Vanilla JS (ES2022) - Zero External Dependencies
   ========================================================================== */
(() => {
  'use strict';

  const PUBLIC_SECTIONS = new Set(['home', 'about', 'bank', 'bank-directory', 'login']);
  const PRIVATE_SECTIONS = new Set([
    'notes', 'faqs', 'formatter', 'payoff', 'quote',
    'brands', 'payroll', 'worksheet', 'usage',
  ]);
  const ADMIN_SECTIONS = new Set(['admin']);
  const PENDING_ROUTE_STORAGE_KEY = 'jp_auth_pending_route';

  const TOOL_META = Object.freeze({
    'chat-formatter': { label: 'Five9 Chat Formatter', desk: 'chat' },
    'pay-off': { label: 'Pay Off Script & Notation', desk: 'chat' },
    'pif-quote': { label: 'PIF Quote Calculator', desk: 'chat' },
    'pending-pif': { label: 'Pending Payment + PIF', desk: 'chat' },
    'skip-payment': { label: 'Skip Payment', desk: 'chat' },
    'loan-transfer': { label: 'Loan Transfer Script', desk: 'chat' },
    'loan-origination': { label: 'Loan Origination / New Terms', desk: 'chat' },
    'rescind': { label: 'Rescind Script', desk: 'chat' },
    'top-up': { label: 'Top Up Script', desk: 'chat' },
    'follow-up': { label: 'Follow Up Script', desk: 'chat' },
    'payroll-deposits': { label: 'Payroll Deposit Finder', desk: 'phone' },
    'epic-notes': { label: 'EPIC Note Templates', desk: 'phone' },
    'five9-mini-note': { label: 'Five9 Worksheet Mini Pad', desk: 'phone' },
  });

  const el = id => (typeof document !== 'undefined' ? document.getElementById(id) : null);

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getToolLabel(toolKey) {
    return TOOL_META[toolKey]?.label || toolKey;
  }

  function getDeskLabel(desk) {
    if (desk === 'chat') return 'Chat Desk';
    if (desk === 'phone') return 'Phone Desk';
    if (desk === 'bank') return 'Bank Lookup';
    if (desk === 'overview') return 'Overview';
    return String(desk || 'Desk');
  }

  function getNoteTitle(noteId) {
    if (!noteId) return '';
    const notes = globalThis.availableEpicNotes;
    if (Array.isArray(notes)) {
      const found = notes.find(n => n.id === noteId);
      if (found?.title) return found.title;
    }
    return noteId;
  }

  function formatRelativeOrDate(iso) {
    if (!iso) return 'Never';
    const ts = new Date(iso).getTime();
    if (!Number.isFinite(ts)) return 'Unknown';
    const diffMs = Date.now() - ts;
    if (diffMs < 0) {
      const futureSec = Math.ceil(-diffMs / 1000);
      if (futureSec < 3600) return `In ${Math.max(1, Math.ceil(futureSec / 60))}m`;
      if (futureSec < 86400) return `In ${Math.ceil(futureSec / 3600)}h`;
      const days = Math.ceil(futureSec / 86400);
      const shortDate = new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `In ${days}d (${shortDate})`;
    }
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getInitials(name, email) {
    const clean = String(name || email || 'JP').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  async function copyTextToClipboard(text) {
    if (!text) return false;
    try {
      if (globalThis.navigator?.clipboard?.writeText) {
        await globalThis.navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      if (typeof document !== 'undefined') {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body?.appendChild(ta);
        ta.select();
        const ok = document.execCommand?.('copy');
        ta.remove();
        return Boolean(ok);
      }
    } catch {
      return false;
    }
    return false;
  }

  const state = {
    configured: false,
    authenticated: false,
    needsAdminBootstrap: false,
    sessionResolved: false,
    user: null,
    pendingRoute: null,
    redirectNotice: '',
    activeAuthTab: 'login',
    activeAdminTab: 'analytics',
    inviteFilter: 'all',
    userSearch: '',
    adminData: null,
    adminLoading: false,
    initialized: false,
    enforceOverride: null,
  };

  function isAuthEnforced() {
    if (state.enforceOverride !== null) return state.enforceOverride;
    const proto = globalThis.location?.protocol || '';
    return proto === 'http:' || proto === 'https:';
  }

  function isAuthenticated() {
    return Boolean(state.authenticated && state.user);
  }

  function isAdmin() {
    return Boolean(state.authenticated && state.user?.role === 'admin');
  }

  function isSessionResolved() {
    return state.sessionResolved;
  }

  function isPrivateSection(section) {
    return PRIVATE_SECTIONS.has(section);
  }

  function isAdminSection(section) {
    return ADMIN_SECTIONS.has(section);
  }

  function canAccessSection(section) {
    if (!isAuthEnforced()) return true;
    if (PUBLIC_SECTIONS.has(section)) return true;
    if (ADMIN_SECTIONS.has(section)) return isAdmin();
    return isAuthenticated();
  }

  function setPendingRoute(desk, section, noticeText = '') {
    if (!section || PUBLIC_SECTIONS.has(section)) return;
    const route = { desk: desk || 'chat', section };
    state.pendingRoute = route;
    try {
      globalThis.sessionStorage?.setItem(PENDING_ROUTE_STORAGE_KEY, JSON.stringify(route));
    } catch {
      // Ignore storage errors
    }
    if (noticeText) {
      state.redirectNotice = noticeText;
    } else if (section === 'admin') {
      state.redirectNotice = 'Sign in with your administrator account to open the Admin Control Center.';
    } else if (desk === 'phone' || ['notes', 'faqs', 'brands', 'payroll', 'worksheet'].includes(section)) {
      state.redirectNotice = 'Sign in to access Phone Desk tools and workflows.';
    } else {
      state.redirectNotice = 'Sign in to access Chat Desk tools and workflows.';
    }
    syncRedirectNotice();
  }

  function readStoredPendingRoute() {
    if (state.pendingRoute) return state.pendingRoute;
    try {
      const raw = globalThis.sessionStorage?.getItem(PENDING_ROUTE_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.section === 'string') {
        return { desk: parsed.desk || 'chat', section: parsed.section };
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  }

  function clearPendingRoute() {
    state.pendingRoute = null;
    state.redirectNotice = '';
    try {
      globalThis.sessionStorage?.removeItem(PENDING_ROUTE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    syncRedirectNotice();
  }

  function consumePendingRoute() {
    const route = readStoredPendingRoute();
    clearPendingRoute();
    return route;
  }

  function syncRedirectNotice() {
    const banner = el('auth-redirect-notice');
    if (!banner) return;
    if (state.redirectNotice) {
      banner.textContent = state.redirectNotice;
      banner.hidden = false;
    } else {
      banner.textContent = '';
      banner.hidden = true;
    }
  }

  function setAuthAlert(message, tone = 'error') {
    const alertEl = el('auth-alert');
    if (!alertEl) return;
    if (!message) {
      alertEl.textContent = '';
      alertEl.hidden = true;
      delete alertEl.dataset.tone;
      return;
    }
    alertEl.dataset.tone = tone;
    alertEl.textContent = message;
    alertEl.hidden = false;
  }

  function showAccessNotice(message) {
    setAuthAlert(message, 'error');
    const toast = el('pif-transfer-toast');
    if (toast && message) {
      toast.className = 'pif-transfer-toast show toast-warning';
      toast.textContent = message;
      setTimeout(() => toast.classList?.remove('show'), 4200);
    }
  }

  function parseInviteFromUrl() {
    try {
      const searchParams = new URLSearchParams(globalThis.location?.search || '');
      const fromSearch = searchParams.get('invite');
      if (fromSearch) return fromSearch.trim().toUpperCase();

      const rawHash = String(globalThis.location?.hash || '');
      const qIdx = rawHash.indexOf('?');
      if (qIdx >= 0) {
        const hashParams = new URLSearchParams(rawHash.slice(qIdx + 1));
        const fromHash = hashParams.get('invite');
        if (fromHash) return fromHash.trim().toUpperCase();
      }
    } catch {
      // Ignore invalid query strings
    }
    return '';
  }

  function setAuthTab(tab, options = {}) {
    const nextTab = tab === 'register' ? 'register' : 'login';
    state.activeAuthTab = nextTab;

    const loginTab = el('auth-tab-login');
    const regTab = el('auth-tab-register');
    const loginForm = el('auth-login-form');
    const regForm = el('auth-register-form');

    if (loginTab) {
      loginTab.classList.toggle('active', nextTab === 'login');
      loginTab.setAttribute('aria-selected', nextTab === 'login' ? 'true' : 'false');
    }
    if (regTab) {
      regTab.classList.toggle('active', nextTab === 'register');
      regTab.setAttribute('aria-selected', nextTab === 'register' ? 'true' : 'false');
    }
    if (loginForm) loginForm.hidden = nextTab !== 'login';
    if (regForm) regForm.hidden = nextTab !== 'register';

    if (!options.preserveAlert) {
      setAuthAlert('');
    }
  }

  function syncLockAndTopbarUI() {
    const enforced = isAuthEnforced();
    const authed = isAuthenticated();
    const admin = isAdmin();
    const locked = enforced && !authed;

    const phoneBtn = el('desk-phone-btn');
    if (phoneBtn) {
      phoneBtn.dataset.locked = locked ? 'true' : 'false';
      phoneBtn.title = locked ? 'Sign in required for Phone Desk' : 'Switch to Phone Desk';
    }

    const chatBtn = el('desk-chat-btn');
    if (chatBtn) {
      chatBtn.dataset.locked = locked ? 'true' : 'false';
      chatBtn.title = locked ? 'Sign in required for Chat Desk' : 'Switch to Chat Desk';
    }

    const adminNavBtn = el('desk-admin-btn');
    if (adminNavBtn) {
      adminNavBtn.hidden = !admin;
    }

    const cmdAdminItem = el('cmd-item-admin');
    if (cmdAdminItem) {
      cmdAdminItem.hidden = !admin;
    }

    const topLoginBtn = el('topbar-login-btn');
    if (topLoginBtn) {
      topLoginBtn.hidden = authed;
    }

    const accountWrap = el('topbar-account-wrap');
    if (accountWrap) {
      accountWrap.hidden = !authed;
    }

    const accountAdminBtn = el('topbar-account-admin-btn');
    if (accountAdminBtn) {
      accountAdminBtn.hidden = !admin;
    }

    if (authed && state.user) {
      if (el('topbar-avatar')) el('topbar-avatar').textContent = getInitials(state.user.displayName, state.user.email);
      if (el('topbar-account-name')) el('topbar-account-name').textContent = state.user.displayName || state.user.email;
      if (el('topbar-role-tag')) el('topbar-role-tag').textContent = admin ? 'Admin' : 'Agent';
      if (el('account-popover-name')) el('account-popover-name').textContent = state.user.displayName || 'Workspace User';
      if (el('account-popover-email')) el('account-popover-email').textContent = state.user.email || '';
      if (el('account-popover-role')) el('account-popover-role').textContent = admin ? 'Administrator' : 'Operations Agent';
    }

    const bootstrapNote = el('auth-bootstrap-note');
    if (bootstrapNote) {
      bootstrapNote.hidden = !state.needsAdminBootstrap;
    }

    const badge = el('auth-access-badge');
    if (badge) {
      if (state.needsAdminBootstrap) {
        badge.textContent = 'Admin Setup Ready';
      } else if (enforced && !state.configured && state.sessionResolved) {
        badge.textContent = 'Supabase Env Pending';
      } else {
        badge.textContent = 'Invite-Only Access';
      }
    }
  }

  function closeAccountPopover() {
    const pop = el('topbar-account-popover');
    const btn = el('topbar-account-btn');
    if (pop) pop.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function toggleAccountPopover() {
    const pop = el('topbar-account-popover');
    const btn = el('topbar-account-btn');
    if (!pop || !btn) return;
    const willOpen = Boolean(pop.hidden);
    pop.hidden = !willOpen;
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
  }

  function onViewShown(section) {
    syncLockAndTopbarUI();

    if (section === 'login') {
      const invite = parseInviteFromUrl();
      const baseHash = String(globalThis.location?.hash || '').split('?')[0];
      if (invite) {
        setAuthTab('register', { preserveAlert: true });
        const inviteInput = el('auth-reg-invite');
        if (inviteInput && !inviteInput.value) {
          inviteInput.value = invite;
        }
        state.redirectNotice = 'Invitation code detected from your link. Complete your profile below to activate access.';
      } else if (baseHash === '#register') {
        setAuthTab('register', { preserveAlert: true });
      } else {
        setAuthTab(state.activeAuthTab || 'login', { preserveAlert: true });
      }
      syncRedirectNotice();
    }

    if (section === 'admin') {
      loadAdminDashboard();
    }
  }

  async function initSession() {
    if (!isAuthEnforced() || typeof globalThis.fetch !== 'function') {
      state.sessionResolved = true;
      syncLockAndTopbarUI();
      return state;
    }

    try {
      const res = await globalThis.fetch('/api/auth', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const data = await res.json();
      state.configured = Boolean(data.configured);
      state.authenticated = Boolean(data.authenticated && data.user);
      state.needsAdminBootstrap = Boolean(data.needsAdminBootstrap);
      state.user = data.user || null;
      state.sessionResolved = true;
    } catch {
      state.sessionResolved = true;
    }

    syncLockAndTopbarUI();

    const router = globalThis.JPWorkspaceRouter;
    const currentSection = router?.getCurrentSection?.() || '';

    if (state.authenticated) {
      const pending = consumePendingRoute();
      if (pending) {
        if (canAccessSection(pending.section)) {
          router?.routeTo?.(pending.desk, pending.section, false);
        } else {
          router?.routeTo?.('chat', 'home', false);
        }
      } else if (currentSection === 'login') {
        router?.routeTo?.('chat', 'payoff', false);
      } else if (currentSection === 'admin' && isAdmin()) {
        loadAdminDashboard();
      } else if (currentSection === 'admin' && !isAdmin()) {
        router?.routeTo?.('chat', 'home', false);
      }
    } else if (isAuthEnforced()) {
      if (isPrivateSection(currentSection) || isAdminSection(currentSection)) {
        const currentDesk = router?.getCurrentDesk?.() || 'chat';
        setPendingRoute(currentDesk, currentSection);
        router?.routeTo?.(currentDesk, 'login', false);
      }
    }

    return state;
  }

  async function handleLoginSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    setAuthAlert('');

    const email = String(el('auth-login-email')?.value || '').trim().toLowerCase();
    const password = String(el('auth-login-password')?.value || '');
    const submitBtn = el('auth-login-submit');

    if (!email || !password) {
      setAuthAlert('Enter both your email address and password.');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';
    }

    try {
      const res = await globalThis.fetch('/api/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'login', email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.authenticated || !data.user) {
        setAuthAlert(data.error || 'Unable to sign in. Please check your credentials.');
        return;
      }

      state.configured = true;
      state.authenticated = true;
      state.needsAdminBootstrap = false;
      state.user = data.user;
      state.sessionResolved = true;
      if (el('auth-login-password')) el('auth-login-password').value = '';
      syncLockAndTopbarUI();

      const pending = consumePendingRoute();
      const target = pending && canAccessSection(pending.section)
        ? pending
        : { desk: 'chat', section: 'payoff' };
      globalThis.JPWorkspaceRouter?.routeTo?.(target.desk, target.section, true);
    } catch {
      setAuthAlert('Network error while signing in. Please try again.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In to Workspace';
      }
    }
  }

  async function handleRegisterSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    setAuthAlert('');

    const inviteCode = String(el('auth-reg-invite')?.value || '').trim().toUpperCase();
    const displayName = String(el('auth-reg-name')?.value || '').trim();
    const email = String(el('auth-reg-email')?.value || '').trim().toLowerCase();
    const password = String(el('auth-reg-password')?.value || '');
    const confirm = String(el('auth-reg-confirm')?.value || '');
    const submitBtn = el('auth-register-submit');

    if (!state.needsAdminBootstrap && !inviteCode) {
      setAuthAlert('Enter the unique invitation code provided by the administrator.');
      el('auth-reg-invite')?.focus();
      return;
    }
    if (displayName.length < 2) {
      setAuthAlert('Enter your full name (at least 2 characters).');
      el('auth-reg-name')?.focus();
      return;
    }
    if (!email || !email.includes('@')) {
      setAuthAlert('Enter a valid email address.');
      el('auth-reg-email')?.focus();
      return;
    }
    if (password.length < 8) {
      setAuthAlert('Choose a password with at least 8 characters.');
      el('auth-reg-password')?.focus();
      return;
    }
    if (password !== confirm) {
      setAuthAlert('Password confirmation does not match.');
      el('auth-reg-confirm')?.focus();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Validating Invite & Activating...';
    }

    try {
      const res = await globalThis.fetch('/api/auth', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'register',
          inviteCode,
          displayName,
          email,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setAuthAlert(data.error || 'Could not complete registration.');
        return;
      }

      state.configured = true;
      state.authenticated = Boolean(data.authenticated);
      state.needsAdminBootstrap = false;
      state.user = data.user;
      state.sessionResolved = true;
      if (el('auth-reg-password')) el('auth-reg-password').value = '';
      if (el('auth-reg-confirm')) el('auth-reg-confirm').value = '';
      syncLockAndTopbarUI();

      if (state.authenticated) {
        const pending = consumePendingRoute();
        const defaultTarget = data.bootstrappedAdmin
          ? { desk: 'chat', section: 'admin' }
          : { desk: 'chat', section: 'payoff' };
        const target = pending && canAccessSection(pending.section) ? pending : defaultTarget;
        globalThis.JPWorkspaceRouter?.routeTo?.(target.desk, target.section, true);
      } else {
        setAuthTab('login', { preserveAlert: true });
        setAuthAlert('Account created. Sign in with your email and password.', 'success');
      }
    } catch {
      setAuthAlert('Network error while creating account. Please try again.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Redeem Invite & Enter Workspace';
      }
    }
  }

  async function logout() {
    closeAccountPopover();
    try {
      if (isAuthEnforced() && typeof globalThis.fetch === 'function') {
        await globalThis.fetch('/api/auth', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'logout' }),
        });
      }
    } catch {
      // Clear local state regardless
    }

    state.authenticated = false;
    state.user = null;
    state.adminData = null;
    clearPendingRoute();
    syncLockAndTopbarUI();

    const router = globalThis.JPWorkspaceRouter;
    const currentSection = router?.getCurrentSection?.() || '';
    if (isPrivateSection(currentSection) || isAdminSection(currentSection)) {
      router?.routeTo?.('chat', 'home', true);
    }
  }

  function trackEvent({ eventType, desk, toolKey, noteId = null, eventId = null }) {
    if (!isAuthEnforced() || !isAuthenticated() || typeof globalThis.fetch !== 'function') return;
    const resolvedDesk = desk || TOOL_META[toolKey]?.desk || 'chat';
    globalThis.fetch('/api/auth', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'track-event',
        eventType,
        desk: resolvedDesk,
        toolKey,
        noteId,
        eventId,
      }),
    }).catch(() => {});
  }

  // --- ADMIN CONTROL CENTER ---
  function setAdminTab(tab) {
    const next = ['analytics', 'invites', 'users'].includes(tab) ? tab : 'analytics';
    state.activeAdminTab = next;

    const tabs = {
      analytics: { btn: 'admin-tab-analytics', panel: 'admin-panel-analytics' },
      invites: { btn: 'admin-tab-invites', panel: 'admin-panel-invites' },
      users: { btn: 'admin-tab-users', panel: 'admin-panel-users' },
    };

    for (const [key, cfg] of Object.entries(tabs)) {
      const btn = el(cfg.btn);
      const panel = el(cfg.panel);
      const active = key === next;
      if (btn) {
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      }
      if (panel) panel.hidden = !active;
    }
  }

  function renderToolBars(tools = []) {
    const container = el('admin-tools-chart');
    if (!container) return;
    if (!tools.length) {
      container.innerHTML = '<div class="admin-empty-state">No tool usage events recorded in the last 30 days yet.</div>';
      return;
    }
    const maxCount = Math.max(1, ...tools.map(t => t.count));
    container.innerHTML = tools.map(t => {
      const widthPct = Math.max(6, Math.round((t.count / maxCount) * 100));
      const label = escapeHtml(getToolLabel(t.toolKey));
      const deskLabel = escapeHtml(getDeskLabel(t.desk));
      const share = Number.isFinite(t.sharePct) ? `${t.sharePct}%` : '0%';
      return `
        <div class="admin-bar-row">
          <div class="admin-bar-meta">
            <div class="admin-bar-name">
              <span>${label}</span>
              <span class="admin-desk-tag">${deskLabel}</span>
            </div>
            <span class="admin-bar-count">${t.count.toLocaleString()} uses (${share}, ${t.uniqueUsers} ${t.uniqueUsers === 1 ? 'agent' : 'agents'})</span>
          </div>
          <div class="admin-bar-track">
            <div class="admin-bar-fill" data-pct="${widthPct}"></div>
          </div>
        </div>`;
    }).join('');
    container.querySelectorAll?.('.admin-bar-fill[data-pct]').forEach(bar => {
      bar.style.width = `${bar.dataset.pct}%`;
    });
  }

  function renderNoteBars(topNotes = []) {
    const container = el('admin-notes-chart');
    if (!container) return;
    if (!topNotes.length) {
      container.innerHTML = '<div class="admin-empty-state">No EPIC note copy events recorded in the last 30 days yet.</div>';
      return;
    }
    const maxCount = Math.max(1, ...topNotes.map(n => n.count));
    container.innerHTML = topNotes.map(n => {
      const widthPct = Math.max(6, Math.round((n.count / maxCount) * 100));
      const title = escapeHtml(getNoteTitle(n.noteId));
      return `
        <div class="admin-bar-row">
          <div class="admin-bar-meta">
            <div class="admin-bar-name">
              <span>${title}</span>
            </div>
            <span class="admin-bar-count">${n.count.toLocaleString()} (${n.uniqueUsers} ${n.uniqueUsers === 1 ? 'agent' : 'agents'})</span>
          </div>
          <div class="admin-bar-track">
            <div class="admin-bar-fill" data-pct="${widthPct}"></div>
          </div>
        </div>`;
    }).join('');
    container.querySelectorAll?.('.admin-bar-fill[data-pct]').forEach(bar => {
      bar.style.width = `${bar.dataset.pct}%`;
    });
  }

  function renderDailyTrendAndDesks(analytics = {}, redisTotals = null) {
    const chart = el('admin-daily-chart');
    const daily = Array.isArray(analytics.dailyTrend) ? analytics.dailyTrend : [];
    if (chart) {
      const maxDay = Math.max(1, ...daily.map(d => d.count));
      chart.innerHTML = daily.map(d => {
        const heightPct = d.count > 0 ? Math.max(10, Math.round((d.count / maxDay) * 100)) : 4;
        const shortDay = d.date.slice(5);
        return `
          <div class="admin-trend-col" title="${escapeHtml(d.date)}: ${d.count} actions">
            <div class="admin-trend-bar" data-pct="${heightPct}"></div>
            <span class="admin-trend-label">${escapeHtml(shortDay)}</span>
          </div>`;
      }).join('');
      chart.querySelectorAll?.('.admin-trend-bar[data-pct]').forEach(bar => {
        bar.style.height = `${bar.dataset.pct}%`;
      });
    }

    const split = el('admin-desk-breakdown');
    if (split) {
      const d = analytics.deskBreakdown || {};
      const items = [
        ['Chat Desk', d.chat || 0],
        ['Phone Desk', d.phone || 0],
        ['Bank Lookup', d.bank || 0],
        ['Redis All-Time', redisTotals?.totalUses ?? '-'],
      ];
      split.innerHTML = items.map(([label, val]) => `
        <div class="admin-split-tile">
          <span>${escapeHtml(label)}</span>
          <strong>${typeof val === 'number' ? val.toLocaleString() : escapeHtml(val)}</strong>
        </div>`).join('');
    }
  }

  function renderRecentFeed(recentEvents = []) {
    const feed = el('admin-recent-events');
    if (!feed) return;
    if (!recentEvents.length) {
      feed.innerHTML = '<div class="admin-empty-state">Recent team tool activity will appear here once agents start working inside the desks.</div>';
      return;
    }
    feed.innerHTML = recentEvents.map(ev => {
      const name = escapeHtml(ev.displayName || 'Agent');
      const actionDesc = ev.noteId
        ? `${escapeHtml(getToolLabel(ev.toolKey))}: ${escapeHtml(getNoteTitle(ev.noteId))}`
        : escapeHtml(getToolLabel(ev.toolKey));
      const timeText = escapeHtml(formatRelativeOrDate(ev.createdAt));
      return `
        <div class="admin-feed-item">
          <div class="admin-feed-main">
            <strong>${name}</strong>
            <span>${escapeHtml(getDeskLabel(ev.desk))} &middot; ${actionDesc}</span>
          </div>
          <span class="admin-feed-time">${timeText}</span>
        </div>`;
    }).join('');
  }

  function renderInvitesTable() {
    const tbody = el('admin-invites-tbody');
    if (!tbody) return;
    const invites = Array.isArray(state.adminData?.invites) ? state.adminData.invites : [];
    const filtered = state.inviteFilter === 'all'
      ? invites
      : invites.filter(inv => inv.effectiveStatus === state.inviteFilter);

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="admin-empty-state">No invite codes match this filter yet. Generate one above to onboard an agent.</div></td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(inv => {
      const eff = escapeHtml(inv.effectiveStatus);
      const canRevoke = inv.effectiveStatus === 'active';
      const inviteUrl = buildInviteShareUrl(inv.code);
      return `
        <tr>
          <td class="admin-code-cell">${escapeHtml(inv.code)}</td>
          <td>${escapeHtml(inv.label || 'Standard Agent Invite')}</td>
          <td><span class="admin-status-pill" data-status="${eff}">${eff}</span></td>
          <td>${escapeHtml(inv.usedByEmail || '-')}</td>
          <td>${inv.expiresAt ? escapeHtml(formatRelativeOrDate(inv.expiresAt)) : 'No expiry'}</td>
          <td>${escapeHtml(formatRelativeOrDate(inv.createdAt))}</td>
          <td>
            <div class="admin-row-actions">
              ${canRevoke ? `<button class="btn btn-sm btn-ghost" type="button" data-admin-action="copy-invite" data-invite-url="${escapeHtml(inviteUrl)}">Copy Link</button>` : ''}
              ${canRevoke ? `<button class="btn btn-sm btn-ghost" type="button" data-admin-action="revoke-invite" data-invite-id="${escapeHtml(inv.id)}">Revoke</button>` : '<span class="admin-muted-label">Closed</span>'}
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  function renderUsersTable() {
    const tbody = el('admin-users-tbody');
    if (!tbody) return;
    const users = Array.isArray(state.adminData?.users) ? state.adminData.users : [];
    const q = state.userSearch.trim().toLowerCase();
    const filtered = q
      ? users.filter(u =>
        String(u.displayName || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.inviteCode || '').toLowerCase().includes(q)
      )
      : users;

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="admin-empty-state">No team members match your filter yet.</div></td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map(u => {
      const isTargetAdmin = u.role === 'admin';
      const nextStatus = u.status === 'active' ? 'suspended' : 'active';
      const actionLabel = u.status === 'active' ? 'Suspend' : 'Reactivate';
      return `
        <tr>
          <td>
            <div class="admin-user-cell">
              <strong>${escapeHtml(u.displayName)}</strong>
              <span class="admin-user-email">${escapeHtml(u.email)}</span>
            </div>
          </td>
          <td><span class="admin-status-pill" data-status="${escapeHtml(u.role)}">${escapeHtml(u.role)}</span></td>
          <td><span class="admin-status-pill" data-status="${escapeHtml(u.status)}">${escapeHtml(u.status)}</span></td>
          <td class="admin-code-cell">${escapeHtml(u.inviteCode || (isTargetAdmin ? 'Admin Bootstrap' : '-'))}</td>
          <td>${Number(u.events30d || 0).toLocaleString()}</td>
          <td>${escapeHtml(formatRelativeOrDate(u.lastActiveAt))}</td>
          <td>
            ${isTargetAdmin
    ? '<span class="admin-muted-label">Protected</span>'
    : `<button class="btn btn-sm btn-ghost" type="button" data-admin-action="toggle-user-status" data-user-id="${escapeHtml(u.id)}" data-next-status="${nextStatus}">${actionLabel}</button>`}
          </td>
        </tr>`;
    }).join('');
  }

  function renderAdminDashboard(data) {
    if (!data) return;
    state.adminData = data;
    const s = data.summary || {};

    if (el('admin-kpi-users-val')) el('admin-kpi-users-val').textContent = String(s.activeUsers ?? 0);
    if (el('admin-kpi-users-sub')) el('admin-kpi-users-sub').textContent = `${s.totalUsers ?? 0} registered (${s.suspendedUsers ?? 0} suspended)`;
    if (el('admin-kpi-invites-val')) el('admin-kpi-invites-val').textContent = String(s.activeInvites ?? 0);
    if (el('admin-kpi-invites-sub')) el('admin-kpi-invites-sub').textContent = `${s.usedInvites ?? 0} redeemed, ${s.revokedInvites ?? 0} revoked`;
    if (el('admin-kpi-events-val')) el('admin-kpi-events-val').textContent = Number(s.totalToolUses30d || 0).toLocaleString();
    if (el('admin-kpi-events-sub')) el('admin-kpi-events-sub').textContent = `${Number(s.totalNoteUses30d || 0).toLocaleString()} EPIC note copies`;
    if (el('admin-kpi-top-tool-val')) el('admin-kpi-top-tool-val').textContent = s.topToolKey ? getToolLabel(s.topToolKey) : 'No data yet';
    if (el('admin-kpi-top-tool-sub')) {
      el('admin-kpi-top-tool-sub').textContent = s.topToolKey
        ? `${s.topToolCount} uses (${s.topToolSharePct}% share)`
        : 'Waiting for first events';
    }

    if (el('admin-tab-invites-count')) el('admin-tab-invites-count').textContent = String(data.invites?.length || 0);
    if (el('admin-tab-users-count')) el('admin-tab-users-count').textContent = String(data.users?.length || 0);
    if (el('admin-last-updated') && data.generatedAt) {
      el('admin-last-updated').textContent = 'Updated ' + formatRelativeOrDate(data.generatedAt);
    }

    renderToolBars(data.analytics?.tools || []);
    renderNoteBars(data.analytics?.topNotes || []);
    renderDailyTrendAndDesks(data.analytics || {}, data.redisTotals);
    renderRecentFeed(data.analytics?.recentEvents || []);
    renderInvitesTable();
    renderUsersTable();
  }

  function buildInviteShareUrl(code) {
    const origin = globalThis.location?.origin || '';
    const pathname = globalThis.location?.pathname || '/';
    return `${origin}${pathname}#login?invite=${encodeURIComponent(code)}`;
  }

  async function loadAdminDashboard() {
    if (!isAdmin() || typeof globalThis.fetch !== 'function') return null;
    const refreshBtn = el('admin-refresh-btn');
    if (refreshBtn) refreshBtn.disabled = true;
    state.adminLoading = true;

    try {
      const res = await globalThis.fetch('/api/admin', {
        method: 'GET',
        cache: 'no-store',
        credentials: 'same-origin',
      });
      const data = await res.json();
      if (!res.ok) {
        showAccessNotice(data.error || 'Could not load admin dashboard.');
        return null;
      }
      renderAdminDashboard(data);
      return data;
    } catch {
      showAccessNotice('Network error while loading admin dashboard.');
      return null;
    } finally {
      state.adminLoading = false;
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }

  async function handleCreateInviteSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const label = String(el('admin-invite-label')?.value || '').trim();
    const rawExp = String(el('admin-invite-expiry')?.value || '');
    const expiresInDays = rawExp ? Number(rawExp) : null;
    const submitBtn = el('admin-generate-invite-btn');

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Generating...';
    }

    try {
      const res = await globalThis.fetch('/api/admin', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create-invite', label, expiresInDays }),
      });
      const data = await res.json();
      if (!res.ok || !data.invite) {
        showAccessNotice(data.error || 'Unable to generate invite code.');
        return;
      }

      if (el('admin-invite-label')) el('admin-invite-label').value = '';
      const banner = el('admin-new-invite-banner');
      if (banner) {
        banner.hidden = false;
        banner.dataset.code = data.invite.code;
        if (el('admin-new-invite-code')) el('admin-new-invite-code').textContent = data.invite.code;
      }
      await loadAdminDashboard();
    } catch {
      showAccessNotice('Network error while generating invite code.');
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Generate Invite Code';
      }
    }
  }

  async function handleAdminActionClick(e) {
    const target = e.target?.closest?.('[data-admin-action]');
    if (!target) return;
    const action = target.dataset.adminAction;

    if (action === 'copy-invite') {
      const url = target.dataset.inviteUrl || '';
      const copied = await copyTextToClipboard(url);
      target.textContent = copied ? 'Copied Link!' : 'Copy Failed';
      setTimeout(() => { target.textContent = 'Copy Link'; }, 1600);
      return;
    }

    if (action === 'revoke-invite') {
      const inviteId = Number(target.dataset.inviteId);
      if (!inviteId) return;
      target.disabled = true;
      try {
        const res = await globalThis.fetch('/api/admin', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'revoke-invite', inviteId }),
        });
        if (!res.ok) {
          const data = await res.json();
          showAccessNotice(data.error || 'Could not revoke invite code.');
        }
        await loadAdminDashboard();
      } catch {
        showAccessNotice('Network error revoking invite code.');
      } finally {
        target.disabled = false;
      }
      return;
    }

    if (action === 'toggle-user-status') {
      const userId = target.dataset.userId || '';
      const status = target.dataset.nextStatus || '';
      if (!userId || !status) return;
      target.disabled = true;
      try {
        const res = await globalThis.fetch('/api/admin', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'update-user-status', userId, status }),
        });
        const data = await res.json();
        if (!res.ok) {
          showAccessNotice(data.error || 'Could not update user status.');
        }
        await loadAdminDashboard();
      } catch {
        showAccessNotice('Network error updating user status.');
      } finally {
        target.disabled = false;
      }
    }
  }

  function bindPasswordToggle(btnId, inputId) {
    const btn = el(btnId);
    const input = el(inputId);
    if (!btn || !input) return;
    btn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Show' : 'Hide';
      btn.setAttribute('aria-pressed', showing ? 'false' : 'true');
    });
  }

  function bindEvents() {
    if (state.initialized) return;
    state.initialized = true;

    el('auth-tab-login')?.addEventListener('click', () => setAuthTab('login'));
    el('auth-tab-register')?.addEventListener('click', () => setAuthTab('register'));

    el('auth-login-form')?.addEventListener('submit', handleLoginSubmit);
    el('auth-register-form')?.addEventListener('submit', handleRegisterSubmit);
    bindPasswordToggle('auth-login-pw-toggle', 'auth-login-password');
    bindPasswordToggle('auth-reg-pw-toggle', 'auth-reg-password');

    el('auth-public-home')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'home'));
    el('auth-public-bank')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'bank'));
    el('auth-public-bankdir')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'bank-directory'));

    el('topbar-login-btn')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'login'));
    el('desk-admin-btn')?.addEventListener('click', () => globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'admin'));
    el('topbar-account-btn')?.addEventListener('click', toggleAccountPopover);
    el('topbar-account-admin-btn')?.addEventListener('click', () => {
      closeAccountPopover();
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'admin');
    });
    el('topbar-logout-btn')?.addEventListener('click', logout);

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      document.addEventListener('click', e => {
        const wrap = el('topbar-account-wrap');
        const pop = el('topbar-account-popover');
        if (wrap && pop && !pop.hidden && !wrap.contains(e.target)) {
          closeAccountPopover();
        }
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape') closeAccountPopover();
      });
    }

    el('admin-tab-analytics')?.addEventListener('click', () => setAdminTab('analytics'));
    el('admin-tab-invites')?.addEventListener('click', () => setAdminTab('invites'));
    el('admin-tab-users')?.addEventListener('click', () => setAdminTab('users'));
    el('admin-refresh-btn')?.addEventListener('click', loadAdminDashboard);
    el('admin-create-invite-form')?.addEventListener('submit', handleCreateInviteSubmit);

    el('admin-copy-invite-code')?.addEventListener('click', async () => {
      const code = el('admin-new-invite-banner')?.dataset?.code || el('admin-new-invite-code')?.textContent || '';
      const ok = await copyTextToClipboard(code);
      const btn = el('admin-copy-invite-code');
      if (btn) {
        btn.textContent = ok ? 'Copied Code!' : 'Copy Code';
        setTimeout(() => { btn.textContent = 'Copy Code'; }, 1600);
      }
    });

    el('admin-copy-invite-link')?.addEventListener('click', async () => {
      const code = el('admin-new-invite-banner')?.dataset?.code || el('admin-new-invite-code')?.textContent || '';
      const ok = await copyTextToClipboard(buildInviteShareUrl(code));
      const btn = el('admin-copy-invite-link');
      if (btn) {
        btn.textContent = ok ? 'Copied Link!' : 'Copy Invite Link';
        setTimeout(() => { btn.textContent = 'Copy Invite Link'; }, 1600);
      }
    });

    el('admin-dismiss-invite-banner')?.addEventListener('click', () => {
      if (el('admin-new-invite-banner')) el('admin-new-invite-banner').hidden = true;
    });

    if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
      document.querySelectorAll('.admin-filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
          state.inviteFilter = pill.dataset.inviteFilter || 'all';
          document.querySelectorAll('.admin-filter-pill').forEach(p => p.classList.toggle('active', p === pill));
          renderInvitesTable();
        });
      });
    }

    el('admin-user-search')?.addEventListener('input', e => {
      state.userSearch = String(e.target?.value || '');
      renderUsersTable();
    });

    el('adminview')?.addEventListener('click', handleAdminActionClick);
  }

  function init() {
    bindEvents();
    syncLockAndTopbarUI();

    const invite = parseInviteFromUrl();
    if (invite) {
      onViewShown('login');
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'login', false);
    }

    initSession();
  }

  const api = {
    PUBLIC_SECTIONS,
    PRIVATE_SECTIONS,
    ADMIN_SECTIONS,
    TOOL_META,
    isAuthEnforced,
    isAuthenticated,
    isAdmin,
    isSessionResolved,
    isPrivateSection,
    isAdminSection,
    canAccessSection,
    setPendingRoute,
    consumePendingRoute,
    clearPendingRoute,
    showAccessNotice,
    parseInviteFromUrl,
    setAuthTab,
    setAdminTab,
    syncLockAndTopbarUI,
    onViewShown,
    initSession,
    loadAdminDashboard,
    renderAdminDashboard,
    trackEvent,
    logout,
    init,
    getState: () => state,
    setTestState: patch => {
      Object.assign(state, patch);
      syncLockAndTopbarUI();
    },
  };

  globalThis.JPAuth = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})();
