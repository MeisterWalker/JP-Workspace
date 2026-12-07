/**
 * JP Workspace - Raycast-Inspired Workstation Controller
 * Workspaces: Phone Desk & Chat Desk
 * Pure Vanilla JavaScript & Zero Dependencies
 */

// --- 1. THEME CONTROLLER & PERSISTENCE ---
const THEME_STORAGE_KEY = 'jp-workspace.theme.v1';
let themeTransitionTimer = null;

function syncCreatorShowcaseTheme(theme) {
  const isDark = theme === 'dark';
  const sceneMode = isDark ? 'night' : 'day';
  const showcase = document.getElementById('creator-showcase');
  if (showcase && showcase.dataset) {
    showcase.dataset.scene = sceneMode;
  }
  const skySwitch = document.getElementById('creator-theme-switch');
  if (skySwitch) {
    if (typeof skySwitch.setAttribute === 'function') {
      skySwitch.setAttribute('aria-checked', String(isDark));
      skySwitch.setAttribute('aria-label', isDark ? 'Switch to Day Mode' : 'Switch to Night Mode');
    }
  }
  const dayBtn = document.getElementById('creator-day-btn');
  if (dayBtn) {
    dayBtn.classList?.toggle('is-active', !isDark);
    if (typeof dayBtn.setAttribute === 'function') {
      dayBtn.setAttribute('aria-pressed', String(!isDark));
    }
  }
  const nightBtn = document.getElementById('creator-night-btn');
  if (nightBtn) {
    nightBtn.classList?.toggle('is-active', isDark);
    if (typeof nightBtn.setAttribute === 'function') {
      nightBtn.setAttribute('aria-pressed', String(isDark));
    }
  }
}

function applyWorkspaceTheme(theme) {
  const normalized = theme === 'light' ? 'light' : 'dark';
  const root = document.documentElement;
  const button = document.getElementById('theme-toggle');
  const label = document.getElementById('theme-label');
  if (root) {
    if (root.dataset) root.dataset.theme = normalized;
    if (root.style) root.style.colorScheme = normalized;
  }
  const dark = normalized === 'dark';
  if (button) {
    if (typeof button.setAttribute === 'function') {
      button.setAttribute('aria-pressed', String(dark));
      button.setAttribute('aria-label', dark ? 'Switch to Day Mode' : 'Switch to Night Mode');
    }
    button.title = dark ? 'Switch to Day Mode' : 'Switch to Night Mode';
  }
  if (label) label.textContent = dark ? 'Day Mode' : 'Night Mode';
  syncCreatorShowcaseTheme(normalized);
  return normalized;
}

function getWorkspaceTheme() {
  const root = document.documentElement;
  return root && root.dataset && root.dataset.theme === 'light' ? 'light' : 'dark';
}

function setWorkspaceTheme(theme, { persist = true } = {}) {
  const root = document.documentElement;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (!reducedMotion && root && root.classList && typeof root.classList.add === 'function') {
    root.classList.add('theme-transitioning');
    clearTimeout(themeTransitionTimer);
    themeTransitionTimer = setTimeout(() => {
      root.classList?.remove('theme-transitioning');
    }, 240);
  }
  const applied = applyWorkspaceTheme(theme);
  if (persist) {
    try { localStorage.setItem(THEME_STORAGE_KEY, applied); } catch { }
  }
  return applied;
}

(() => {
  const button = document.getElementById('theme-toggle');
  let preference = '';
  try {
    const urlTheme = new URLSearchParams(window.location?.search || '').get('theme');
    if (urlTheme === 'light' || urlTheme === 'dark') {
      preference = urlTheme;
    } else {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark' || saved === 'light') preference = saved;
    }
  } catch { }
  applyWorkspaceTheme(preference || 'dark');
  if (button && typeof button.addEventListener === 'function') {
    button.addEventListener('click', () => {
      preference = getWorkspaceTheme() === 'dark' ? 'light' : 'dark';
      setWorkspaceTheme(preference);
    });
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', event => {
      if (event && event.key === THEME_STORAGE_KEY && (event.newValue === 'dark' || event.newValue === 'light')) {
        preference = event.newValue;
        applyWorkspaceTheme(event.newValue);
      }
    });
  }
})();

// --- 1B. FONT CONTROLLER & PERSISTENCE ---
const FONT_STORAGE_KEY = 'jp-workspace.font.v1';
const WORKSPACE_FONTS = ['default', 'arial', 'calibri', 'segoe', 'verdana', 'tahoma', 'trebuchet', 'times', 'georgia', 'mono'];
const WORKSPACE_FONT_LABELS = {
  default: 'Default Sans',
  arial: 'Arial',
  calibri: 'Calibri',
  segoe: 'Segoe UI',
  verdana: 'Verdana',
  tahoma: 'Tahoma',
  trebuchet: 'Trebuchet MS',
  times: 'Times New Roman',
  georgia: 'Georgia',
  mono: 'Consolas Mono'
};
const WORKSPACE_FONT_STACKS = {
  default: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, -apple-system, sans-serif',
  arial: 'Arial, "Helvetica Neue", Helvetica, sans-serif',
  calibri: 'Calibri, "Carlito", "Gill Sans", "Trebuchet MS", sans-serif',
  segoe: '"Segoe UI", "Helvetica Neue", Arial, sans-serif',
  verdana: 'Verdana, Geneva, Tahoma, sans-serif',
  tahoma: 'Tahoma, Geneva, Verdana, sans-serif',
  trebuchet: '"Trebuchet MS", "Lucida Grande", "Lucida Sans Unicode", sans-serif',
  times: '"Times New Roman", Times, Georgia, serif',
  georgia: 'Georgia, "Times New Roman", Cambria, serif',
  mono: 'Consolas, "Cascadia Mono", ui-monospace, "SF Mono", "Courier New", monospace'
};

function normalizeWorkspaceFont(fontId) {
  const normalized = String(fontId || '').trim().toLowerCase();
  if (normalized === 'serif') return 'times';
  return WORKSPACE_FONTS.includes(normalized) ? normalized : 'default';
}

function applyWorkspaceFont(fontId) {
  const normalized = normalizeWorkspaceFont(fontId);
  const label = WORKSPACE_FONT_LABELS[normalized] || WORKSPACE_FONT_LABELS.default;
  const stack = WORKSPACE_FONT_STACKS[normalized] || WORKSPACE_FONT_STACKS.default;
  const root = document.documentElement;
  if (root && root.dataset) {
    root.dataset.font = normalized;
  }
  if (root && root.style && typeof root.style.setProperty === 'function') {
    root.style.setProperty('--font-sans', stack);
  }
  const select = document.getElementById('font-select');
  if (select) {
    select.value = normalized;
    select.title = `Workspace font: ${label}`;
    if (typeof select.setAttribute === 'function') {
      select.setAttribute('aria-label', `Select workspace font (current: ${label})`);
    }
  }
  const previewBadge = document.getElementById('font-preview-badge');
  if (previewBadge) previewBadge.textContent = label;
  const previewSample = document.getElementById('font-preview-sample');
  if (previewSample && previewSample.style) previewSample.style.fontFamily = stack;
  return normalized;
}

function setWorkspaceFont(fontId) {
  const applied = applyWorkspaceFont(fontId);
  try {
    localStorage.setItem(FONT_STORAGE_KEY, applied);
  } catch { }
  return applied;
}

function getWorkspaceFont() {
  const root = document.documentElement;
  return normalizeWorkspaceFont(root && root.dataset ? root.dataset.font : 'default');
}

(() => {
  let savedFont = 'default';
  try {
    const stored = localStorage.getItem(FONT_STORAGE_KEY);
    if (stored) savedFont = normalizeWorkspaceFont(stored);
  } catch { }
  applyWorkspaceFont(savedFont);

  const select = document.getElementById('font-select');
  if (select && typeof select.addEventListener === 'function') {
    const handleFontChange = event => {
      const targetValue = event && event.target ? event.target.value : select.value;
      setWorkspaceFont(targetValue);
    };
    select.addEventListener('change', handleFontChange);
    select.addEventListener('input', handleFontChange);
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', event => {
      if (event && event.key === FONT_STORAGE_KEY) {
        applyWorkspaceFont(event.newValue || 'default');
      }
    });
  }
})();

// --- 1C. COLOR PALETTE CONTROLLER & PERSISTENCE ---
const PALETTE_STORAGE_KEY = 'jp-workspace.palette.v1';
const WORKSPACE_PALETTES = ['default', 'pink', 'ocean', 'emerald', 'violet', 'amber', 'crimson', 'teal', 'indigo', 'mono'];
const WORKSPACE_PALETTE_LABELS = {
  default: 'Coral & Slate',
  pink: 'Rose Quartz (Pink)',
  ocean: 'Ocean Sapphire',
  emerald: 'Emerald Sage',
  violet: 'Royal Amethyst',
  amber: 'Sunset Amber (Gold)',
  crimson: 'Crimson Ruby (Red)',
  teal: 'Nordic Teal (Cyan)',
  indigo: 'Midnight Indigo',
  mono: 'Graphite Mono (Slate)'
};

function normalizeWorkspacePalette(paletteId) {
  const normalized = String(paletteId || '').trim().toLowerCase();
  return WORKSPACE_PALETTES.includes(normalized) ? normalized : 'default';
}

function applyWorkspacePalette(paletteId) {
  const normalized = normalizeWorkspacePalette(paletteId);
  const root = document.documentElement;
  if (root && root.dataset) {
    root.dataset.palette = normalized;
  }
  const select = document.getElementById('palette-select');
  if (select) {
    select.value = normalized;
    const label = WORKSPACE_PALETTE_LABELS[normalized] || WORKSPACE_PALETTE_LABELS.default;
    select.title = `Workspace color theme: ${label}`;
    if (typeof select.setAttribute === 'function') {
      select.setAttribute('aria-label', `Select workspace color theme (current: ${label})`);
    }
  }
  return normalized;
}

function setWorkspacePalette(paletteId) {
  const applied = applyWorkspacePalette(paletteId);
  try {
    localStorage.setItem(PALETTE_STORAGE_KEY, applied);
  } catch { }
  return applied;
}

function getWorkspacePalette() {
  const root = document.documentElement;
  return normalizeWorkspacePalette(root && root.dataset ? root.dataset.palette : 'default');
}

(() => {
  let savedPalette = 'default';
  try {
    const urlPalette = new URLSearchParams(window.location?.search || '').get('palette');
    if (urlPalette) {
      savedPalette = normalizeWorkspacePalette(urlPalette);
    } else {
      const stored = localStorage.getItem(PALETTE_STORAGE_KEY);
      if (stored) savedPalette = normalizeWorkspacePalette(stored);
    }
  } catch { }
  applyWorkspacePalette(savedPalette);

  const select = document.getElementById('palette-select');
  if (select && typeof select.addEventListener === 'function') {
    select.addEventListener('change', event => {
      const targetValue = event && event.target ? event.target.value : select.value;
      setWorkspacePalette(targetValue);
    });
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', event => {
      if (event && event.key === PALETTE_STORAGE_KEY) {
        applyWorkspacePalette(event.newValue || 'default');
      }
    });
  }

  const customizeMenu = document.getElementById('customize-menu');
  const customizeToggle = document.getElementById('customize-toggle');
  const customizePopover = document.getElementById('customize-popover');
  function setCustomizeOpen(open) {
    if (!customizeToggle || !customizePopover) return;
    customizePopover.hidden = !open;
    customizeToggle.setAttribute?.('aria-expanded', String(Boolean(open)));
  }
  if (customizeToggle && customizePopover && typeof customizeToggle.addEventListener === 'function') {
    customizeToggle.addEventListener('click', event => {
      event?.stopPropagation?.();
      setCustomizeOpen(customizePopover.hidden);
    });
    document.addEventListener?.('click', event => {
      if (!customizePopover.hidden && customizeMenu && (!event?.target || !customizeMenu.contains?.(event.target))) {
        setCustomizeOpen(false);
      }
    });
    document.addEventListener?.('keydown', event => {
      if (event?.key === 'Escape' && !customizePopover.hidden) {
        setCustomizeOpen(false);
        customizeToggle.focus?.();
      }
    });
  }
})();

// --- 1D. LAYOUT DENSITY CONTROLLER (COMFORTABLE | COMPACT) ---
const DENSITY_STORAGE_KEY = 'jp-workspace.density.v1';
const WORKSPACE_DENSITIES = ['comfortable', 'compact'];

function normalizeWorkspaceDensity(densityId) {
  return String(densityId || '').trim().toLowerCase() === 'compact' ? 'compact' : 'comfortable';
}

function applyWorkspaceDensity(densityId) {
  const normalized = normalizeWorkspaceDensity(densityId);
  const root = document.documentElement;
  if (root && root.dataset) {
    root.dataset.density = normalized;
  }
  const comfortableBtn = document.getElementById('density-comfortable-btn');
  const compactBtn = document.getElementById('density-compact-btn');
  if (comfortableBtn) {
    const isComfort = normalized === 'comfortable';
    comfortableBtn.classList?.toggle('active', isComfort);
    comfortableBtn.setAttribute?.('aria-pressed', String(isComfort));
  }
  if (compactBtn) {
    const isCompact = normalized === 'compact';
    compactBtn.classList?.toggle('active', isCompact);
    compactBtn.setAttribute?.('aria-pressed', String(isCompact));
  }
  return normalized;
}

function setWorkspaceDensity(densityId) {
  const applied = applyWorkspaceDensity(densityId);
  try {
    localStorage.setItem(DENSITY_STORAGE_KEY, applied);
  } catch { }
  return applied;
}

function getWorkspaceDensity() {
  const root = document.documentElement;
  return normalizeWorkspaceDensity(root && root.dataset ? root.dataset.density : 'comfortable');
}

(() => {
  let savedDensity = 'comfortable';
  try {
    const urlDensity = new URLSearchParams(window.location?.search || '').get('density');
    if (urlDensity) {
      savedDensity = normalizeWorkspaceDensity(urlDensity);
    } else {
      const stored = localStorage.getItem(DENSITY_STORAGE_KEY);
      if (stored) savedDensity = normalizeWorkspaceDensity(stored);
    }
  } catch { }
  applyWorkspaceDensity(savedDensity);

  const comfortableBtn = document.getElementById('density-comfortable-btn');
  const compactBtn = document.getElementById('density-compact-btn');
  if (comfortableBtn && typeof comfortableBtn.addEventListener === 'function') {
    comfortableBtn.addEventListener('click', () => setWorkspaceDensity('comfortable'));
  }
  if (compactBtn && typeof compactBtn.addEventListener === 'function') {
    compactBtn.addEventListener('click', () => setWorkspaceDensity('compact'));
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('storage', event => {
      if (event && event.key === DENSITY_STORAGE_KEY) {
        applyWorkspaceDensity(event.newValue || 'comfortable');
      }
    });
  }
})();

// --- 2. FIVE9 CHAT TRANSCRIPT PARSER & FORMATTER ---
function parseTranscript(raw) {
  const entries = [], names = [];
  let current = null, ignored = 0, hasCampaignHeader = false, subject = '', leadingCount = 0;
  const lines = raw.replace(/\r\n?/g, '\n').split('\n').map(s => s.trim()).filter(Boolean);
  const timePattern = /^\d{1,2}:\d{2}(?::\d{2})?\s*[ap]m$/i;
  const headerName = s => s.trim().replace(/^\*\*(.*?)\*\*$/, '$1').replace(/^__(.*?)__$/, '$1').trim();
  const isSystem = name => /^(system message|system|.*\bcampaign)$/i.test(name);
  const isName = name => isSystem(name) || names.includes(name) || /^[\p{Lu}\p{Lt}][\p{L}'’.-]*(?:\s+[\p{Lu}\p{Lt}][\p{L}'’.-]*){0,5}$/u.test(name);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (i === 0 && /\bcampaign(?:\s*\d{1,2}:\d{2}\s*[ap]m)?$/i.test(headerName(lines[1] || ''))) {
      subject = line;
      continue;
    }
    const combined = line.match(/^(.+?)\s*(\d{1,2}:\d{2}(?::\d{2})?\s*[ap]m)\s*$/i);
    let name = '', time = '';
    if (combined && isName(headerName(combined[1]))) {
      name = headerName(combined[1]);
      time = combined[2];
    } else if (timePattern.test(lines[i + 1] || '') && isName(headerName(line))) {
      name = headerName(line);
      time = lines[++i];
    }
    if (name) {
      const system = isSystem(name);
      if (/\bcampaign$/i.test(name) && !names.length) hasCampaignHeader = true;
      current = { name, time, system };
      if (!system && !names.includes(name)) names.push(name);
      continue;
    }
    const notice = line.match(/^(.*?)The customer may have been disconnected(.*)$/i);
    if (notice) {
      const name = notice[1].trim();
      if (names.includes(name)) current = { name, time: '', system: false };
      entries.push({ name: 'System', time: '', system: true, text: 'The customer may have been disconnected' + notice[2] });
      continue;
    }
    if (/^Chat (?:terminated|closed|ended) (?:by (?:the )?(?:agent|customer|system)|due to [^.]+)\.?$/i.test(line)) {
      entries.push({ name: 'System', time: current?.time || '', system: true, text: line });
      continue;
    }
    if (!current) {
      entries.push({ name: '', time: '', system: false, unattributed: true, text: line });
      leadingCount++;
      continue;
    }
    entries.push({ ...current, text: line });
  }
  return { entries, names, ignored, hasCampaignHeader, subject, leadingCount };
}

function detectTranscriptRoles(parsed) {
  const names = parsed.names, normalize = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const lead = parsed.entries.filter(e => e.unattributed).map(e => e.text).join(' '), normalizedLead = normalize(lead);
  const selfMatch = normalizedLead.match(/\bmy name is (.+)/);
  const selves = selfMatch ? names.filter(n => selfMatch[1] === normalize(n) || selfMatch[1].startsWith(normalize(n) + ' ')) : [];
  const addressed = lead.match(/^(?:hi|hello|hey)\s+([^,.!\n]+)[,.!]/i);
  const recipients = addressed ? names.filter(n => normalize(n) === normalize(addressed[1]) || normalize(n).split(' ')[0] === normalize(addressed[1])) : [];
  if (names.length === 2 && selves.length === 1 && recipients.length === 1 && selves[0] !== recipients[0]) {
    return { customer: selves[0], agent: recipients[0], extraAgents: [], openingSpeaker: selves[0], reason: 'opening greeting' };
  }
  const greetingAgents = [...new Set(parsed.entries.filter(e => !e.system && !e.unattributed && /\bthank you for contacting\b|\bbefore i can access your account\b|\bi(?:'m| am) (?:taking over|here to help|happy to assist)\b|\btransfer(?:red|ring) (?:you|your chat)\b/i.test(e.text)).map(e => e.name))];
  if (names.length === 2 && greetingAgents.length === 1) {
    const agent = greetingAgents[0];
    return { agent, customer: names.find(n => n !== agent), extraAgents: [], openingSpeaker: selves.length === 1 ? selves[0] : '', reason: 'agent introduction' };
  }
  if (parsed.hasCampaignHeader && names.length === 2) {
    return { customer: names[0], agent: names[1], extraAgents: [], openingSpeaker: '', reason: 'full chat header' };
  }
  // Multi-agent / transferred chat support (3+ speakers)
  if (names.length > 2) {
    if (greetingAgents.length >= 1) {
      const nonAgents = names.filter(n => !greetingAgents.includes(n));
      const customer = (selves.length === 1 && !greetingAgents.includes(selves[0]))
        ? selves[0]
        : (parsed.hasCampaignHeader && !greetingAgents.includes(names[0]) ? names[0] : (nonAgents.length === 1 ? nonAgents[0] : ''));
      if (customer) {
        const agent = greetingAgents[0];
        const extraAgents = names.filter(n => n !== customer && n !== agent);
        return {
          customer,
          agent,
          extraAgents,
          openingSpeaker: selves.length === 1 ? selves[0] : '',
          reason: 'transferred chat detection',
        };
      }
    }
    if (parsed.hasCampaignHeader) {
      return {
        customer: names[0],
        agent: names[1],
        extraAgents: names.slice(2),
        openingSpeaker: selves.length === 1 ? selves[0] : '',
        reason: 'transferred chat header',
      };
    }
  }
  return { customer: '', agent: '', extraAgents: [], openingSpeaker: selves.length === 1 ? selves[0] : '', reason: '' };
}

function formatTranscript(parsed, options) {
  const opening = parsed.hasCampaignHeader ? parsed.entries.find(e => !e.system) : null;
  const concern = opening?.name === options.customer && (!parsed.subject || opening.text.toLowerCase() === parsed.subject.toLowerCase()) ? opening : null;
  const CHAT_TERM_RE = /^(?:Chat (?:terminated|closed|ended) (?:by (?:the )?(?:agent|customer|system)|due to [^.]+)\.?|The customer may have been disconnected.*)$/i;
  const extraAgentSet = new Set(Array.isArray(options.extraAgents) ? options.extraAgents.filter(n => n && n !== options.customer) : []);
  const lines = parsed.entries.filter(e => !e.system || (options.system && CHAT_TERM_RE.test(e.text))).map(e => {
    const speaker = e.unattributed ? (options.openingSpeaker || '') : e.name;
    const isAgent = Boolean(speaker && (speaker === options.agent || extraAgentSet.has(speaker)));
    const role = e.system ? 'System' : e === concern ? 'Customer Concern' : speaker && speaker === options.customer ? 'Customer' : isAgent ? (options.label || 'Advice') : speaker || 'Unassigned';
    return `${options.timestamps && e.time ? '[' + e.time + '] ' : ''}${role}: ${e.text}`;
  });
  if (parsed.hasCampaignHeader && parsed.subject && !concern) lines.unshift('Customer Concern: ' + parsed.subject);
  return lines.join('\n');
}

// --- 3. BRAND CONFIGURATION & PAYOFF CALCULATIONS ---
const JPBrands = globalThis.JPBrands;
const JPPaymentUtils = globalThis.JPPaymentUtils;
const JPApiClient = globalThis.JPApiClient;

const defaultBrandPhones = JPBrands.DEFAULT_BRAND_PHONES;
const payoffBrands = JPBrands.BRAND_NAMES;

function resolveBrandPhone(brand, explicitPhone = '') {
  const clean = String(explicitPhone || '').trim();
  if (clean) return clean;
  return JPBrands.getBrandPhone(brand, typeof brandPhones !== 'undefined' ? brandPhones : null);
}

function localDateValue(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function escapeHtml(str) {
  return JPPaymentUtils.escapeHtml(str);
}
function buildValidIsoDate(year, month, day) {
  return JPPaymentUtils.buildValidIsoDate(year, month, day);
}

function normalizeFlexibleDateToIso(value) {
  return JPPaymentUtils.normalizeFlexibleDateToIso(value);
}

function responseDate(value) {
  return JPPaymentUtils.formatUsDate(value, { shortYear: true });
}

function setDateInputValue(inputEl, rawVal, { preserveRaw = false } = {}) {
  if (!inputEl) return;
  const iso = normalizeFlexibleDateToIso(rawVal);
  inputEl.value = preserveRaw
    ? String(rawVal ?? '')
    : (iso ? `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}` : String(rawVal || ''));
  inputEl.classList?.remove?.('is-date-invalid');
  inputEl.setAttribute?.('aria-invalid', 'false');
  if (inputEl._datePickerEl) {
    inputEl._datePickerEl.value = iso;
  }
}

function dispatchInputChange(el) {
  if (!el || typeof el.dispatchEvent !== 'function' || typeof Event !== 'function') return;
  try {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  } catch { }
}

function formatSlashDateWhileTyping(rawValue, prevValue = '') {
  const raw = String(rawValue ?? '');
  const prev = String(prevValue ?? '');
  if (!raw || raw.includes('-')) return raw;

  const isDeleting = raw.length < prev.length;
  const cleaned = raw.replace(/[^\d/]/g, '');

  // Preserve single-digit month/day when user explicitly typed '/' (e.g. 1/5/2026)
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    const m = parts[0].slice(0, 2);
    const d = (parts[1] || '').slice(0, 2);
    const y = parts.slice(2).join('').replace(/\//g, '').slice(0, 4);
    if (parts.length === 2) {
      if (d.length === 2 && !isDeleting) return `${m}/${d}/`;
      return `${m}/${d}`;
    }
    return y ? `${m}/${d}/${y}` : `${m}/${d}${parts.length > 2 && !isDeleting ? '/' : ''}`;
  }

  const digits = cleaned.slice(0, 8);
  if (!digits) return '';
  if (digits.length < 2) return digits;
  if (digits.length === 2) return isDeleting ? digits : `${digits}/`;
  if (digits.length < 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  if (digits.length === 4) return isDeleting ? `${digits.slice(0, 2)}/${digits.slice(2)}` : `${digits.slice(0, 2)}/${digits.slice(2)}/`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
}

function enhanceDateInput(input) {
  if (!input || input.dataset?.dateEnhanced === 'true') return input;
  if (!input.parentNode || typeof input.parentNode.insertBefore !== 'function' || typeof document?.createElement !== 'function') {
    return input;
  }
  if (input.dataset) input.dataset.dateEnhanced = 'true';
  input.type = 'text';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.spellcheck = false;
  if (!input.placeholder) input.placeholder = 'MM/DD/YYYY';

  const existingIso = normalizeFlexibleDateToIso(input.value);
  if (existingIso) {
    input.value = `${existingIso.slice(5, 7)}/${existingIso.slice(8, 10)}/${existingIso.slice(0, 4)}`;
  }

  const wrap = document.createElement('div');
  wrap.className = 'date-combo-wrap';
  input.parentNode.insertBefore(wrap, input);
  wrap.appendChild(input);

  const picker = document.createElement('input');
  picker.type = 'date';
  picker.className = 'date-combo-native-picker';
  picker.tabIndex = -1;
  picker.setAttribute('aria-hidden', 'true');
  if (existingIso) picker.value = existingIso;
  input._datePickerEl = picker;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'date-combo-picker-btn';
  btn.setAttribute('aria-label', 'Open calendar picker');
  btn.title = 'Open calendar picker';
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';

  wrap.appendChild(picker);
  wrap.appendChild(btn);

  btn.addEventListener('click', e => {
    e.preventDefault();
    e.stopPropagation();
    const iso = normalizeFlexibleDateToIso(input.value);
    picker.value = iso || '';
    if (typeof picker.showPicker === 'function') {
      try {
        picker.showPicker();
        return;
      } catch { }
    }
    picker.focus?.();
    picker.click?.();
  });

  picker.addEventListener('change', () => {
    if (!picker.value) return;
    setDateInputValue(input, picker.value);
    dispatchInputChange(input);
    input.focus?.();
  });

  let prevInputValue = String(input.value || '');
  let isAutoFormattingDate = false;

  input.addEventListener('input', () => {
    if (isAutoFormattingDate) return;
    const rawCurrent = String(input.value || '');
    const formatted = formatSlashDateWhileTyping(rawCurrent, prevInputValue);
    if (formatted !== rawCurrent) {
      const selAtEnd = typeof input.selectionStart === 'number' && input.selectionStart >= rawCurrent.length;
      isAutoFormattingDate = true;
      input.value = formatted;
      prevInputValue = formatted;
      if (selAtEnd && typeof input.setSelectionRange === 'function') {
        try { input.setSelectionRange(formatted.length, formatted.length); } catch { }
      }
      dispatchInputChange(input);
      isAutoFormattingDate = false;
      return;
    }
    prevInputValue = rawCurrent;
    const raw = rawCurrent.trim();
    const iso = normalizeFlexibleDateToIso(raw);
    if (!raw || iso) {
      input.classList?.remove?.('is-date-invalid');
      input.setAttribute?.('aria-invalid', 'false');
    }
    if (picker.value !== iso) picker.value = iso;
  });

  input.addEventListener('blur', () => {
    const raw = String(input.value || '').trim();
    if (!raw) {
      input.classList?.remove?.('is-date-invalid');
      input.setAttribute?.('aria-invalid', 'false');
      picker.value = '';
      return;
    }
    const iso = normalizeFlexibleDateToIso(raw);
    if (iso) {
      const formatted = `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;
      const changed = input.value !== formatted;
      setDateInputValue(input, iso);
      if (changed) dispatchInputChange(input);
    } else {
      input.classList?.add?.('is-date-invalid');
      input.setAttribute?.('aria-invalid', 'true');
    }
  });

  return input;
}
function normalizeCurrencyInput(value) {
  const cleaned = String(value ?? '').replace(/\$/g, '').trimStart();
  return '$' + cleaned;
}

function hasCurrencyDigits(value) {
  return JPPaymentUtils.hasCurrencyDigits(value);
}

function formatCurrencyOnBlur(value) {
  const normalized = normalizeCurrencyInput(value);
  if (!hasCurrencyDigits(normalized)) return '$';
  const cents = parseCents(normalized);
  if (cents > 0) return formatCurrency(cents);
  return normalized;
}

function normalizeManagedFeeInput(value) {
  const stripped = String(value ?? '').trim().replace(/^\$\s*/, '');
  if (/^n\/?a$/i.test(stripped)) return 'NA';
  return normalizeCurrencyInput(value);
}

function isValidManagedFeeValue(value) {
  const normalized = normalizeManagedFeeInput(value);
  return normalized === 'NA' || hasCurrencyDigits(normalized);
}

function attachCurrencyInput(input) {
  if (!input || input.dataset?.currencyAttached === 'true') return;
  if (input.dataset) input.dataset.currencyAttached = 'true';
  input.value = normalizeCurrencyInput(input.value);
  input.addEventListener('focus', () => {
    if (!input.value) input.value = '$';
    if (input.value === '$' && typeof input.setSelectionRange === 'function') {
      try { input.setSelectionRange(1, 1); } catch { }
    }
  });
  input.addEventListener('input', () => {
    const next = normalizeCurrencyInput(input.value);
    if (input.value !== next) {
      input.value = next;
      if (typeof input.setSelectionRange === 'function') {
        try { input.setSelectionRange(next.length, next.length); } catch { }
      }
    }
  });
  input.addEventListener('blur', () => {
    const formatted = formatCurrencyOnBlur(input.value);
    if (input.value !== formatted) {
      input.value = formatted;
    }
  });
}

let activeScrollFrameId = null;

function smoothCenterElement(el, { shouldFocus = false, duration = 380 } = {}) {
  if (!el) return;
  const detailsParent = typeof el.closest === 'function' ? el.closest('details') : null;
  if (detailsParent) detailsParent.open = true;

  if (activeScrollFrameId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(activeScrollFrameId);
    activeScrollFrameId = null;
  }

  const focusTarget = () => {
    if (!shouldFocus || typeof el.focus !== 'function') return;
    try {
      el.focus({ preventScroll: true });
    } catch {
      el.focus();
    }
  };

  const prefersReducedMotion = Boolean(
    typeof globalThis.window?.matchMedia === 'function' &&
    globalThis.window.matchMedia('(prefers-reduced-motion: reduce)')?.matches
  );

  if (typeof el.getBoundingClientRect !== 'function') {
    el.scrollIntoView?.({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
    focusTarget();
    return;
  }

  const docObj = typeof document !== 'undefined' ? document : null;
  const rootScrollingEl = docObj ? (docObj.scrollingElement || docObj.documentElement || docObj.body) : null;

  let container = rootScrollingEl;
  let node = el.parentElement;
  while (node && node !== docObj?.body && node !== docObj?.documentElement) {
    if (typeof globalThis.getComputedStyle === 'function') {
      const style = globalThis.getComputedStyle(node);
      const overflowY = style?.overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') && node.scrollHeight > node.clientHeight + 1) {
        container = node;
        break;
      }
    }
    node = node.parentElement;
  }

  const isRootScroll = !container || container === rootScrollingEl || container === docObj?.body || container === docObj?.documentElement;
  const elRect = el.getBoundingClientRect();

  let startScrollTop = 0;
  let targetScrollTop = 0;

  if (isRootScroll) {
    const win = globalThis.window;
    const viewportHeight = win?.innerHeight || container?.clientHeight || 0;
    startScrollTop = win?.scrollY ?? win?.pageYOffset ?? container?.scrollTop ?? 0;

    let topInset = 0;
    let bottomInset = 0;
    if (docObj && typeof docObj.querySelectorAll === 'function' && typeof globalThis.getComputedStyle === 'function') {
      docObj.querySelectorAll('.topbar, .subnav, .mobile-bottom-nav').forEach(bar => {
        const pos = globalThis.getComputedStyle(bar)?.position;
        if (pos !== 'sticky' && pos !== 'fixed') return;
        const rect = bar.getBoundingClientRect?.();
        if (!rect || rect.height <= 0) return;
        if (rect.top <= 4 && rect.bottom < viewportHeight / 2) {
          topInset = Math.max(topInset, rect.bottom);
        } else if (rect.bottom >= viewportHeight - 4 && rect.top > viewportHeight / 2) {
          bottomInset = Math.max(bottomInset, viewportHeight - rect.top);
        }
      });
    }

    const usableCenter = topInset + Math.max(0, viewportHeight - topInset - bottomInset) / 2;
    const elCenter = elRect.top + elRect.height / 2;
    const maxScrollTop = Math.max(0, (container?.scrollHeight || 0) - viewportHeight);
    targetScrollTop = Math.min(maxScrollTop, Math.max(0, startScrollTop + (elCenter - usableCenter)));
  } else {
    startScrollTop = container.scrollTop;
    const containerRect = container.getBoundingClientRect();
    const elCenterOffset = (elRect.top - containerRect.top) + elRect.height / 2;
    const maxScrollTop = Math.max(0, container.scrollHeight - container.clientHeight);
    targetScrollTop = Math.min(maxScrollTop, Math.max(0, startScrollTop + elCenterOffset - container.clientHeight / 2));
  }

  const applyScrollTop = (val) => {
    if (isRootScroll && typeof globalThis.window?.scrollTo === 'function') {
      globalThis.window.scrollTo(globalThis.window.scrollX || 0, val);
    } else if (container) {
      container.scrollTop = val;
    }
  };

  if (prefersReducedMotion || typeof requestAnimationFrame !== 'function' || duration <= 0) {
    applyScrollTop(targetScrollTop);
    focusTarget();
    return;
  }

  const delta = targetScrollTop - startScrollTop;
  if (Math.abs(delta) < 1) {
    focusTarget();
    return;
  }

  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const startTime = typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now();

  const step = (now) => {
    const currentNow = typeof now === 'number' ? now : (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());
    const progress = Math.min(1, Math.max(0, (currentNow - startTime) / duration));
    const eased = easeInOutCubic(progress);
    applyScrollTop(startScrollTop + delta * eased);
    if (progress < 1) {
      activeScrollFrameId = requestAnimationFrame(step);
    } else {
      activeScrollFrameId = null;
      focusTarget();
    }
  };

  activeScrollFrameId = requestAnimationFrame(step);
}

const requiredFieldContainerState = new WeakMap();
const fieldToContainer = new WeakMap();
const incompleteRequiredFields = new WeakSet();

function isInteractiveControl(node) {
  if (!node || typeof node !== 'object') return false;
  const tag = String(node.tagName || '').toUpperCase();
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') return true;
  const tabIndex = typeof node.getAttribute === 'function' ? node.getAttribute('tabindex') : node.tabIndex;
  return tabIndex !== null && tabIndex !== undefined && tabIndex !== '' && Number(tabIndex) >= 0;
}

function handleRequiredFieldCompletion(el, { trigger = 'change', relatedTarget = null } = {}) {
  if (!el || typeof el !== 'object') return false;
  const containerEl = fieldToContainer.get(el);
  if (!containerEl) return false;
  const state = requiredFieldContainerState.get(containerEl);
  if (!state) return false;

  const isNowValid = state.validByEl.get(el) === true;
  const wasIncomplete = incompleteRequiredFields.has(el);
  if (!isNowValid || !wasIncomplete) return false;

  incompleteRequiredFields.delete(el);

  const nextField = state.guidedEl;
  if (!nextField || nextField === el || nextField === state.lastAutoScrolledEl) {
    return false;
  }

  let shouldFocus = false;
  if (trigger === 'select-change' || trigger === 'enter') {
    shouldFocus = true;
  } else if (trigger === 'blur') {
    shouldFocus = !isInteractiveControl(relatedTarget);
  } else if (trigger === 'change') {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    shouldFocus = !isInteractiveControl(relatedTarget || (activeEl && activeEl !== el ? activeEl : null));
  }

  state.lastAutoScrolledEl = nextField;
  smoothCenterElement(nextField, { shouldFocus });
  return true;
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('change', (e) => {
    const target = e?.target;
    if (!target || !fieldToContainer.has(target)) return;
    const tag = String(target.tagName || '').toUpperCase();
    if (tag === 'SELECT') {
      handleRequiredFieldCompletion(target, { trigger: 'select-change' });
    } else if (tag === 'INPUT' || tag === 'TEXTAREA') {
      handleRequiredFieldCompletion(target, { trigger: 'change' });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e?.key !== 'Enter' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const target = e?.target;
    if (!target || String(target.tagName || '').toUpperCase() !== 'INPUT') return;
    if (!fieldToContainer.has(target)) return;
    if (handleRequiredFieldCompletion(target, { trigger: 'enter' }) && typeof e.preventDefault === 'function') {
      e.preventDefault();
    }
  });

  document.addEventListener('focusout', (e) => {
    const target = e?.target;
    if (!target || !fieldToContainer.has(target)) return;
    const tag = String(target.tagName || '').toUpperCase();
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') return;
    handleRequiredFieldCompletion(target, { trigger: 'blur', relatedTarget: e.relatedTarget || null });
  });
}

function syncRequiredFieldHighlights(containerEl, requiredFields) {
  if (containerEl && typeof containerEl.querySelectorAll === 'function') {
    containerEl.querySelectorAll('input, select, textarea').forEach(el => {
      el.classList?.remove('is-field-missing', 'is-field-guided');
    });
  }
  const missing = [];
  for (const item of (requiredFields || [])) {
    const el = item?.el;
    if (el?.classList) el.classList.remove('is-field-missing', 'is-field-guided');
    const valid = typeof item?.valid === 'function'
      ? item.valid(el)
      : item?.valid !== undefined
        ? Boolean(item.valid)
        : (el?.inputMode === 'decimal' ? hasCurrencyDigits(el.value) : Boolean(String(el?.value ?? '').trim()));
    if (!valid) {
      if (el?.classList) {
        el.classList.add('is-field-missing');
        if (missing.length === 0) el.classList.add('is-field-guided');
      }
      missing.push({ el, label: item?.label || 'Required field' });
    }
  }
  const nextGuided = missing[0]?.el || null;
  if (containerEl && typeof containerEl === 'object') {
    const prevState = requiredFieldContainerState.get(containerEl) || { guidedEl: null, lastAutoScrolledEl: null, validByEl: new WeakMap() };
    const validByEl = new WeakMap();
    for (const item of (requiredFields || [])) {
      const el = item?.el;
      if (!el || typeof el !== 'object') continue;
      fieldToContainer.set(el, containerEl);
      const isMissing = missing.some(m => m.el === el);
      validByEl.set(el, !isMissing);
      if (isMissing) {
        incompleteRequiredFields.add(el);
      }
    }
    if (prevState.lastAutoScrolledEl && prevState.lastAutoScrolledEl !== nextGuided) {
      prevState.lastAutoScrolledEl = null;
    }
    requiredFieldContainerState.set(containerEl, {
      guidedEl: nextGuided,
      lastAutoScrolledEl: prevState.lastAutoScrolledEl,
      validByEl
    });
  }
  return missing;
}

function renderBlockerBanner(bannerEl, missing) {
  if (!bannerEl) return;
  if (!missing || missing.length === 0) {
    bannerEl.hidden = true;
    if (typeof bannerEl.replaceChildren === 'function') bannerEl.replaceChildren();
    return;
  }
  bannerEl.hidden = false;
  if (typeof bannerEl.replaceChildren === 'function' && typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const buildChips = expanded => {
      bannerEl.replaceChildren();
      const title = document.createElement('div');
      title.className = 'blocker-banner-title';
      title.textContent = `Still needed (${missing.length}):`;
      const chips = document.createElement('div');
      chips.className = 'blocker-chips';
      const maxVisible = 3;
      const shown = expanded || missing.length <= maxVisible ? missing : missing.slice(0, maxVisible);
      for (const item of shown) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'blocker-chip';
        btn.textContent = item.label;
        btn.addEventListener('click', () => {
          if (!item.el) return;
          smoothCenterElement(item.el, { shouldFocus: true });
        });
        chips.appendChild(btn);
      }
      if (!expanded && missing.length > maxVisible) {
        const moreBtn = document.createElement('button');
        moreBtn.type = 'button';
        moreBtn.className = 'blocker-chip blocker-chip-more';
        moreBtn.textContent = `+${missing.length - maxVisible} more`;
        moreBtn.addEventListener('click', () => buildChips(true));
        chips.appendChild(moreBtn);
      }
      bannerEl.appendChild(title);
      bannerEl.appendChild(chips);
    };
    buildChips(false);
  }
}

function responseAmount(value) {
  return JPPaymentUtils.responseAmount(value);
}
function responsePhone(value) {
  return JPPaymentUtils.responsePhone(value);
}
function makeQuote({ amount, date, today = localDateValue() }) {
  const money = responseAmount(amount), formattedDate = responseDate(date);
  if (!money || !formattedDate) return '';
  const sameDay = normalizeFlexibleDateToIso(date) === normalizeFlexibleDateToIso(today);
  return `Your payoff amount as of ${formattedDate} is ${money}. The payoff amount quoted is only good for ${sameDay ? 'today' : formattedDate} since the interest accumulates daily. Would you like to have your payoff scheduled ${sameDay ? 'today' : 'for ' + formattedDate}?`;
}
function makeQuoteWithPending({ amount, date, pendingAmount, pendingDate }) {
  const money = responseAmount(amount);
  const formattedDate = formatTakePaymentDate(date);
  const pendMoney = responseAmount(pendingAmount);
  const formattedPendDate = formatTakePaymentDate(pendingDate);
  if (!money || !formattedDate || !pendMoney || !formattedPendDate) return '';
  return `Your amount for payoff as of ${formattedDate} is ${money}, and please be advised that there is a regular payment that is currently pending in the amount of ${pendMoney} on ${formattedPendDate}. The payoff amount that I have provided is only good for the specific date that you requested, as interest accumulates daily. Would you like me to schedule that payment for you today?`;
}
function resolvePaymentInstrumentClause(paymentMethod = '', lastFour = '', { strictLast4 = false } = {}) {
  const isDebitCard = String(paymentMethod || '').toLowerCase().includes('debit');
  const rawLast4 = String(lastFour ?? '');
  const digits = strictLast4 ? rawLast4 : rawLast4.replace(/\D/g, '').slice(-4);
  const hasValidLast4 = /^\d{4}$/.test(digits);
  const viaClause = isDebitCard
    ? (hasValidLast4 ? `debit card ending in ${digits}` : 'debit card')
    : `bank account ending in ${digits}`;
  return { isDebitCard, digits, hasValidLast4, viaClause };
}

// Stage 1 question. Uses the same strict 4-digit rule as Stage 2; until the Account Last 4
// is a valid 4-digit value the preview shows a visible placeholder (never fake digits) unless Debit Card is selected.
function payoffQuestion(lastFour, paymentMethod = '') {
  const { isDebitCard, digits, hasValidLast4 } = resolvePaymentInstrumentClause(paymentMethod, lastFour, { strictLast4: true });
  if (isDebitCard) {
    return hasValidLast4
      ? `Alright, will you be using your debit card ending in ${digits} to make the payment?`
      : 'Alright, will you be using your debit card to make the payment?';
  }
  const displayDigits = hasValidLast4 ? digits : '[Account Last 4]';
  return `Alright, will you be using your checking account information on file ending in ${displayDigits} to make the payment?`;
}
function makePayoff({ brand, name, amount, paymentDate, authorizationDate, lastFour, phone, paymentMethod = '', today = localDateValue() }) {
  const money = responseAmount(amount), payment = responseDate(paymentDate), authorization = responseDate(authorizationDate), customer = String(name).trim().replace(/\s+/g, ' ');
  const { isDebitCard, hasValidLast4, viaClause } = resolvePaymentInstrumentClause(paymentMethod, lastFour, { strictLast4: true });
  if (!payoffBrands.includes(brand) || !customer || !money || !payment || !authorization || (!isDebitCard && !hasValidLast4) || !responsePhone(phone)) return null;
  const question = payoffQuestion(lastFour, paymentMethod);
  const consent = `${customer}, your request to pay this loan in full will be processed today in the amount of ${money}. Please be advised that processing may take 1-2 business days to be reflected in your bank account. Once this payment has been posted successfully, this account will be paid in full, and you will receive an email notification.`;
  const followup = `You, ${customer}, have agreed to make a payment to ${brand} in the amount of ${money} on ${payment} via your ${viaClause}. You are authorizing this transaction on ${authorization}. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at ${String(phone).trim()}.`;
  const payTypeLabel = (!paymentMethod || paymentMethod === 'ACH') ? 'Bank Account' : paymentMethod;
  const { v2Disclosure, v2Stage2, v2Followup, v2Full } = JPPaymentUtils.buildPifV2Scripts({
    customer,
    dba: brand,
    amount,
    paymentDate,
    authorizationDate,
    paymentTypeLabel: payTypeLabel,
    phone,
  });
  return { question, consent, followup, full: [question, consent, followup].join('\n\n'), v2Disclosure, v2Stage2, v2Followup, v2Full };
}

// --- 4. DECISIONLOGIC PAYROLL DEPOSIT PARSER & MATCHER (delegated to JPPayrollEngine) ---
function getPayrollEngine() {
  if (globalThis.JPPayrollEngine) return globalThis.JPPayrollEngine;
  if (typeof require === 'function') {
    try { return require('./payroll-engine.js'); } catch { }
  }
  throw new Error('JPPayrollEngine (payroll-engine.js) must be loaded before app.js.');
}
function payrollDate(value) { return getPayrollEngine().payrollDate(value); }
function payrollMoney(value) { return getPayrollEngine().payrollMoney(value); }
function parsePayrollStatement(raw) { return getPayrollEngine().parsePayrollStatement(raw); }
function findPayrollDeposits(parsed, keyword, options) { return getPayrollEngine().findPayrollDeposits(parsed, keyword, options); }
function formatPayrollDeposits(rows) { return getPayrollEngine().formatPayrollDeposits(rows); }
function payrollAverage(rows) { return getPayrollEngine().payrollAverage(rows); }
function formatPayrollSummary(rows, includeAverage = true) { return getPayrollEngine().formatPayrollSummary(rows, includeAverage); }

// --- 5. WORKSPACE DOM BINDINGS & CONTROLLERS ---
const $ = id => document.getElementById(id);
for (const currencyId of ['note-pifamount', 'note-epicamount', 'note-originterest', 'quote-amount', 'quote-pending-amount', 'pay-amount', 'pay-epicamount', 'pay-originterest']) {
  if ($(currencyId)) attachCurrencyInput($(currencyId));
}
let parsed = { entries: [], names: [], ignored: 0 }, timer, manualRoles = false, manualOpening = false, detectedRoles = {};
function addUsBusinessDays(isoDate, count = 1) {
  let cursor = normalizeFlexibleDateToIso(isoDate) || getUsBusinessToday();
  const steps = Math.max(0, Math.floor(Number(count) || 0));
  for (let i = 0; i < steps; i++) {
    cursor = getNextBusinessDay(cursor);
  }
  return cursor;
}
function buildDemoChatTranscript(baseToday = getUsBusinessToday()) {
  let baseIso = '';
  if (baseToday instanceof Date && !Number.isNaN(baseToday.getTime())) {
    baseIso = formatDateStr(baseToday.getFullYear(), baseToday.getMonth() + 1, baseToday.getDate());
  } else {
    baseIso = normalizeFlexibleDateToIso(baseToday) || getUsBusinessToday();
  }
  const [by, bm, bd] = baseIso.split('-').map(Number);
  const candidateOrig = addUsBusinessDays(baseIso, 1);
  const candidateNew = addUsBusinessDays(baseIso, 5);
  const [newY, newM] = candidateNew.split('-').map(Number);
  const staysInMonth = newY === by && newM === bm;
  const origIso = staysInMonth
    ? candidateOrig
    : (isBusinessDay(by, bm, bd) ? baseIso : getNextBusinessDay(baseIso));
  const newIso = staysInMonth
    ? candidateNew
    : addUsBusinessDays(origIso, 5);
  const origDate = formatDateMMDDYYYY(origIso);
  const newDate = formatDateMMDDYYYY(newIso);
  return [
    'DCL Chat Campaign8:16 am',
    'System Message8:16 am',
    'Your expected wait time to be serviced by an agent is 4 minutes',
    'Sample Customer8:22 am',
    'Reschedule payment',
    `Hi, can I reschedule my upcoming payment from ${origDate} to ${newDate}? I get paid on ${newDate}.`,
    'Sample Agent8:23 am',
    `Hi, thank you for contacting us. I can help you reschedule your scheduled payment from ${origDate} to ${newDate}. There is no managed fee (NA) for this change, and your next scheduled payment will be on ${newDate}. Reschedule Payment Disclosure: You agree to move your scheduled payment from ${origDate} to ${newDate} using your bank account on file. Do you understand and agree to this rescheduled payment?`,
    'Sample Customer8:25 am',
    `Yes, I understand and agree to move my payment to ${newDate}. Thank you!`,
    'Sample Agent8:26 am',
    `You are all set. Your payment has been rescheduled to ${newDate} and I have sent your payment authorization email confirmation. Is there anything else I can assist you with today?`,
    'Sample Customer8:27 am',
    'No, that is all. Have a great day!',
    'Sample Agent8:28 am',
    'Chat terminated by the agent',
  ].join('\n');
}
const demo = buildDemoChatTranscript();

function message(text) {
  const el = $('warning');
  if (el) {
    el.hidden = !text;
    el.textContent = text;
  }
}

function update(source = false) {
  if (source && $('raw')) {
    parsed = parseTranscript($('raw').value);
    detectedRoles = detectTranscriptRoles(parsed);
    const oldCustomer = $('customer').value, oldAgent = $('agent').value, oldOpening = $('opening-speaker').value;
    if (!parsed.names.includes(oldCustomer) || !parsed.names.includes(oldAgent)) manualRoles = false;
    for (const key of ['customer', 'agent', 'opening-speaker']) {
      const old = key === 'customer' ? oldCustomer : key === 'agent' ? oldAgent : oldOpening;
      $(key).replaceChildren();
      $(key).add(new Option(parsed.names.length ? 'Choose speaker' : 'Detected after paste', ''));
      parsed.names.forEach(name => $(key).add(new Option(name, name)));
      $(key).value = key === 'opening-speaker' ? (manualOpening && parsed.names.includes(old) ? old : detectedRoles.openingSpeaker || '') : (manualRoles ? old : detectedRoles[key] || '');
    }
    if ($('opening-field')) $('opening-field').hidden = !parsed.leadingCount;
    if ($('speaker-checks')) $('speaker-checks').hidden = !parsed.names.length && !parsed.leadingCount;
  }
  const conflict = !!$('customer')?.value && $('customer').value === $('agent')?.value;
  const missingRoles = parsed.names.length > 1 ? (!$('customer')?.value || !$('agent')?.value) : (!$('customer')?.value && !$('agent')?.value);
  const missingOpening = parsed.leadingCount && !$('opening-speaker')?.value;
  const output = formatTranscript(parsed, {
    customer: $('customer')?.value,
    agent: $('agent')?.value,
    extraAgents: Array.isArray(detectedRoles.extraAgents)
      ? detectedRoles.extraAgents.filter(n => n !== $('customer')?.value)
      : [],
    openingSpeaker: $('opening-speaker')?.value,
    label: $('label')?.value,
    system: $('system')?.checked,
    timestamps: $('timestamps')?.checked
  });
  if ($('output')) {
    $('output').value = output;
    $('output').hidden = !output;
  }
  if ($('empty')) {
    $('empty').hidden = !!output;
    $('empty').style.display = output ? 'none' : 'flex';
  }
  if ($('hint')) $('hint').hidden = !!$('raw')?.value;
  if ($('rawcount')) $('rawcount').textContent = ($('raw')?.value.length || 0).toLocaleString() + ' characters';
  if ($('outcount')) $('outcount').textContent = (output ? output.split('\n').length : 0) + ' lines / ' + output.length.toLocaleString() + ' characters';
  if ($('copy')) $('copy').disabled = !output || conflict || missingRoles || !!missingOpening;
  if ($('clear')) $('clear').disabled = !$('raw')?.value;
  if ($('ready')) {
    $('ready').textContent = !output ? 'Awaiting Input' : conflict || missingRoles || missingOpening ? 'Confirm Speakers' : 'Ready to Copy';
    $('ready').classList.toggle('ready', !!output && !conflict && !missingRoles && !missingOpening);
  }
  if ($('copylabel')) $('copylabel').textContent = 'Copy Transcript';
  if ($('role-status')) {
    $('role-status').textContent = !parsed.names.length ? '' : manualRoles ? 'Using your speaker selections.' : detectedRoles.reason ? 'Speakers detected from the ' + detectedRoles.reason + '. Check selections before copying.' : 'Select the customer or agent.';
  }
  message(conflict ? 'Choose a different person for each role.' : $('raw')?.value && !parsed.names.length ? 'Opening text is preserved, but no speaker headers were found.' : $('raw')?.value && missingRoles ? 'The roles are unclear in this partial chat. Select customer or agent.' : missingOpening ? 'Opening messages have no speaker header. Choose who sent them.' : '');

  const fmtFields = [{ el: $('raw'), label: 'Original Chat Transcript', valid: Boolean(output) }];
  if (parsed.names.length > 0 && ($('customer') || $('agent'))) {
    fmtFields.push({ el: $('customer'), label: 'Customer Role', valid: Boolean($('customer')?.value) && !conflict });
    fmtFields.push({ el: $('agent'), label: 'Agent Role', valid: Boolean($('agent')?.value) && !conflict });
  }
  if (parsed.leadingCount && $('opening-speaker')) {
    fmtFields.push({ el: $('opening-speaker'), label: 'Opening Speaker', valid: Boolean($('opening-speaker')?.value) });
  }
  const fmtMissing = syncRequiredFieldHighlights($('formatview'), fmtFields);
  renderBlockerBanner($('format-blocker-banner'), fmtMissing);
  if ($('formatview')?.classList) {
    $('formatview').classList.toggle('has-speakers', parsed.names.length > 0);
    $('formatview').classList.toggle('has-raw', Boolean($('raw')?.value?.trim()));
  }
  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

if ($('raw')) $('raw').addEventListener('input', () => update(true));
for (const key of ['label', 'timestamps', 'system']) {
  if ($(key)) $(key).addEventListener('change', () => update());
}
for (const key of ['customer', 'agent']) {
  if ($(key)) $(key).addEventListener('change', () => {
    manualRoles = true;
    const other = key === 'customer' ? 'agent' : 'customer';
    if (parsed.names.length === 2) $(other).value = parsed.names.find(n => n !== $(key).value) || '';
    else if ($(key).value === $(other).value) $(other).value = '';
    update();
  });
}
if ($('opening-speaker')) $('opening-speaker').addEventListener('change', () => { manualOpening = true; update(); });
if ($('example')) $('example').onclick = () => { manualRoles = false; manualOpening = false; if ($('raw')) $('raw').value = buildDemoChatTranscript(); update(true); };
if ($('clear')) $('clear').onclick = () => { manualRoles = false; manualOpening = false; if ($('raw')) $('raw').value = ''; update(true); if ($('raw')) $('raw').focus(); };
if ($('paste')) $('paste').onclick = async () => {
  try {
    manualRoles = false;
    manualOpening = false;
    $('raw').value = await navigator.clipboard.readText();
    update(true);
  } catch {
    message('Click the original conversation box and paste using Ctrl+V.');
    $('raw').focus();
  }
};
if ($('copy')) $('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('output').value);
  } catch {
    $('output').focus();
    $('output').select();
    if (!document.execCommand('copy')) {
      message('The output is selected. Press Ctrl+C to copy.');
      return;
    }
  }
  globalThis.JPUsage?.trackCopy('chat-formatter', $('output').value);
  $('copylabel').textContent = 'Copied to clipboard!';
  clearTimeout(timer);
  timer = setTimeout(() => { if ($('copylabel')) $('copylabel').textContent = 'Copy Transcript'; }, 2200);
};

// --- 6. PAYOFF & PIF QUOTE VIEW CONTROLLER ---
const phoneStoreKey = 'jp-workspace.brand-phones.v2';
const brandPhones = { ...defaultBrandPhones };
let phoneStorageAvailable = true, generatedPayoff = null;
try {
  const stored = JSON.parse(localStorage.getItem(phoneStoreKey) || '{}');
  for (const brand of payoffBrands) {
    if (typeof stored?.[brand] === 'string' && responsePhone(stored[brand])) brandPhones[brand] = stored[brand];
  }
} catch {
  phoneStorageAvailable = false;
}

if ($('pay-brand')) {
  payoffBrands.forEach(brand => $('pay-brand').add(new Option(brand, brand)));
}
let manualPayDateSelected = false;
function initPayoffDates() {
  const usToday = getUsBusinessToday();
  const nextBiz = getNextBusinessDay(usToday);
  if ($('quote-date') && !$('quote-date').value) setDateInputValue($('quote-date'), usToday);
  if ($('pay-authdate') && !$('pay-authdate').value) setDateInputValue($('pay-authdate'), usToday);
  if ($('pay-date') && !manualPayDateSelected && !$('pay-date').value) setDateInputValue($('pay-date'), nextBiz);
  updatePayDateWarning();
}
initPayoffDates();
if ($('pay-phone') && $('pay-brand')) {
  $('pay-phone').value = brandPhones[$('pay-brand').value] || '';
}

function updatePayDateWarning() {
  const payDate = $('pay-date')?.value;
  const warningEl = $('pay-date-warning');
  const hintEl = $('pay-date-hint');
  const payIso = normalizeFlexibleDateToIso(payDate);
  if (!payIso) return;

  const status = getDateStatus(payIso);
  if (warningEl) {
    if (status.isHoliday) {
      warningEl.textContent = `⚠️ Federal holiday: ${status.holidayName}. Banking is closed; ACH processing will occur on the next business day.`;
      warningEl.hidden = false;
    } else if (status.isWeekend) {
      warningEl.textContent = `⚠️ Weekend date (${status.dowName}). ACH processing will occur on the next business day.`;
      warningEl.hidden = false;
    } else {
      warningEl.hidden = true;
    }
  }

  if (hintEl) {
    const nextBiz = getNextBusinessDay(getUsBusinessToday());
    if (payIso === nextBiz) {
      hintEl.textContent = 'Suggested next U.S. business day';
    } else {
      hintEl.textContent = `Scheduled: ${status.dowName}`;
    }
  }
}

function phoneNote() {
  const known = !!brandPhones[$('pay-brand')?.value];
  if ($('phone-note')) {
    $('phone-note').textContent = !phoneStorageAvailable ? 'Changes used for this session; storage unavailable.' : known ? 'Customer service number prefilled for this brand.' : 'Enter valid number for this brand.';
  }
}

let activePayoffSubMode = 'pay';

function updateResponses() {
  const amount = $('quote-amount')?.value, date = $('quote-date')?.value;
  const isQuotePending = activePayoffSubMode === 'quote-pending';
  const pendingAmount = $('quote-pending-amount')?.value || '';
  const pendingDate = $('quote-pending-date')?.value || '';
  const quote = isQuotePending
    ? makeQuoteWithPending({ amount, date, pendingAmount, pendingDate })
    : makeQuote({ amount, date });
  if ($('quote-output')) $('quote-output').value = quote;
  if ($('copy-quote')) {
    $('copy-quote').disabled = !quote;
    $('copy-quote').textContent = 'Copy Quote';
  }
  if ($('quote-status')) {
    $('quote-status').textContent = quote
      ? 'Quote ready to copy.'
      : isQuotePending
        ? 'Enter payoff amount, quote date, pending payment amount, and pending payment date.'
        : amount && !responseAmount(amount)
          ? 'Enter a positive amount with up to 2 decimal places.'
          : 'Enter the amount and select a valid quote date.';
  }
  const hasQuote = !!responseAmount(amount);
  const hasPendingAmt = !!responseAmount(pendingAmount);
  const decisionVal = $('quote-decision')?.value || '';
  const canProceedPayoff = hasQuote && decisionVal === 'Accepted';
  const canProceedPendingPif = isQuotePending && hasQuote && hasPendingAmt && decisionVal === 'Accepted';

  if ($('use-quote')) $('use-quote').disabled = !hasQuote;
  if ($('btn-proceed-payoff')) {
    $('btn-proceed-payoff').hidden = isQuotePending;
    $('btn-proceed-payoff').disabled = !canProceedPayoff;
  }
  if ($('btn-proceed-pending-pif')) {
    $('btn-proceed-pending-pif').hidden = !isQuotePending;
    $('btn-proceed-pending-pif').disabled = !canProceedPendingPif;
  }
  if ($('quote-to-notes')) $('quote-to-notes').disabled = !hasQuote;
  if ($('note-use-quote')) $('note-use-quote').disabled = !hasQuote;

  const decisionHint = $('quote-decision-hint');
  if (decisionHint) {
    if (decisionVal === 'Declined') {
      decisionHint.textContent = isQuotePending
        ? 'Quote declined by customer. Pending + PIF handoff disabled.'
        : 'Quote declined by customer. Pay Off handoff disabled.';
    } else if (decisionVal === 'Accepted') {
      if (isQuotePending) {
        decisionHint.textContent = (hasQuote && hasPendingAmt)
          ? 'Quote accepted. Ready to proceed to Pending + PIF.'
          : 'Enter valid payoff and pending amounts to proceed to Pending + PIF.';
      } else {
        decisionHint.textContent = hasQuote ? 'Quote accepted. Ready to proceed to Pay Off Script.' : 'Enter a valid payoff amount to proceed.';
      }
    } else {
      decisionHint.textContent = isQuotePending
        ? 'Select Accepted to enable Pending + PIF handoff'
        : 'Select Accepted to enable Pay Off Script handoff';
    }
  }

  const rawQuoteNotation = generatePifQuoteNote({
    amount,
    date,
    decision: decisionVal,
    pendingNotify: $('quote-pending')?.value
  });
  const quoteNotation = formatNotationWithTitle('PIF QUOTE (PENDING AND EXISTING LOANS)', rawQuoteNotation);
  if ($('quote-notation-output')) $('quote-notation-output').value = quoteNotation;
  if ($('copy-quote-notation')) $('copy-quote-notation').disabled = !quoteNotation;
  if ($('quote-notation-status')) {
    const notationMissing = [];
    if (!hasQuote) notationMissing.push('valid payoff amount');
    if (!responseDate(date)) notationMissing.push('valid quote date');
    if (!decisionVal) notationMissing.push('customer decision (Accepted or Declined)');
    $('quote-notation-status').textContent = quoteNotation
      ? `Notation ready (${quoteNotation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Notation not generated. Still needed: ' + notationMissing.join(', ') + '.';
  }

  const quoteRequired = [
    { el: $('quote-amount'), label: 'Payoff Amount ($)', valid: hasQuote },
    { el: $('quote-date'), label: 'Quote Effective Date', valid: Boolean(responseDate(date)) },
    ...(isQuotePending ? [
      { el: $('quote-pending-amount'), label: 'Pending Payment Amount ($)', valid: Boolean(responseAmount(pendingAmount)) },
      { el: $('quote-pending-date'), label: 'Pending Payment Date', valid: Boolean(responseDate(pendingDate)) }
    ] : []),
    { el: $('quote-decision'), label: 'Customer Decision', valid: Boolean(decisionVal) }
  ];
  const quoteMissing = syncRequiredFieldHighlights($('quote-view'), quoteRequired);
  renderBlockerBanner($('quote-blocker-banner'), quoteMissing.filter(m => m.el !== $('quote-decision')));
  renderBlockerBanner($('quote-notation-blocker-banner'), quoteMissing);
  renderChatStructuredNotation('quote', quoteNotation, quoteMissing);
  setChatViewProgress('quote-view', {
    detailsMissing: quoteMissing.length,
    scriptReady: Boolean(quote),
    noteReady: Boolean(quoteNotation),
    stageBtnIds: ['copy-quote']
  });

  generatedPayoff = makePayoff({
    brand: $('pay-brand')?.value,
    name: $('pay-name')?.value,
    amount: $('pay-amount')?.value,
    paymentDate: $('pay-date')?.value,
    authorizationDate: $('pay-authdate')?.value,
    lastFour: $('pay-lastfour')?.value,
    phone: $('pay-phone')?.value,
    paymentMethod: $('pay-method')?.value || ''
  });

  const payMethodValue = $('pay-method')?.value || '';
  const isPayDebit = String(payMethodValue).toLowerCase().includes('debit');
  if ($('pay-lastfour')) $('pay-lastfour').placeholder = isPayDebit ? 'Not required for Debit Card' : '0000';
  if ($('question-prompt-text')) $('question-prompt-text').textContent = generatedPayoff?.question || payoffQuestion($('pay-lastfour')?.value, payMethodValue);
  if ($('consent-prompt-text')) $('consent-prompt-text').textContent = generatedPayoff?.consent || 'Complete details on the left to generate the authorization consent script.';
  if ($('followup-prompt-text')) $('followup-prompt-text').textContent = generatedPayoff?.followup || 'Complete details on the left to generate the follow-up & contact script.';
  if ($('pay-v2-disclosure-text')) $('pay-v2-disclosure-text').textContent = generatedPayoff?.v2Disclosure || 'Complete details on the left to generate Version 2 Stage 1.';
  if ($('pay-v2-stage2-text')) $('pay-v2-stage2-text').textContent = generatedPayoff?.v2Stage2 || 'Complete details on the left to generate Version 2 Stage 2.';
  if ($('pay-v2-followup-text')) $('pay-v2-followup-text').textContent = generatedPayoff?.v2Followup || 'Complete details on the left to generate the Customer Care contact line.';

  for (const [id, text] of [
    ['copy-question', 'Copy Question'],
    ['copy-consent', 'Copy Consent'],
    ['copy-followup', 'Copy Follow-up'],
    ['copy-pay-v2-disclosure', 'Copy Stage 1'],
    ['copy-pay-v2-stage2', 'Copy Stage 2'],
    ['copy-pay-v2-followup', 'Copy Stage 3'],
    ['copy-pay-v2-full', 'Copy Full Script']
  ]) {
    if ($(id)) {
      $(id).disabled = !generatedPayoff;
      $(id).textContent = text;
    }
  }

  const missing = [];
  if (!$('pay-name')?.value.trim()) missing.push('customer name');
  if (!responseAmount($('pay-amount')?.value)) missing.push('valid amount');
  if (!isPayDebit && !/^\d{4}$/.test($('pay-lastfour')?.value)) missing.push('4 bank digits');
  if (!responseDate($('pay-date')?.value)) missing.push('payment date');
  if (!responseDate($('pay-authdate')?.value)) missing.push('auth date');
  if (!responsePhone($('pay-phone')?.value)) missing.push('10-digit phone');

  if ($('pay-status')) {
    $('pay-status').textContent = generatedPayoff ? 'Script ready. Check details before reciting/sending.' : 'Missing: ' + missing.join(', ') + '.';
  }

  updatePayoffNotation();
}

function responseMode(mode) {
  // Accepts 'quote' | 'quote-pending' | 'pay', plus legacy booleans (false = quote, true = pay).
  const active = (mode === 'pay' || mode === 'quote' || mode === 'quote-pending')
    ? mode
    : (mode ? 'pay' : 'quote');
  activePayoffSubMode = active;
  const isQuoteView = active === 'quote' || active === 'quote-pending';
  if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
  if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
  if ($('rescind-view')) $('rescind-view').hidden = true;
  if ($('top-up-view')) $('top-up-view').hidden = true;
  if ($('follow-up-view')) $('follow-up-view').hidden = true;
  if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
  if ($('take-payment-view')) $('take-payment-view').hidden = true;
  if ($('reschedule-payment-view')) $('reschedule-payment-view').hidden = true;
  if ($('ach-reinstatement-view')) $('ach-reinstatement-view').hidden = true;
  if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
  if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = false;
  if ($('quote-view')) $('quote-view').hidden = !isQuoteView;
  if ($('quote-pending-fields')) $('quote-pending-fields').hidden = active !== 'quote-pending';
  if ($('pay-view')) $('pay-view').hidden = active !== 'pay';
  if (active === 'quote-pending') {
    if ($('quote-pending') && $('quote-pending').value === 'NA') {
      $('quote-pending').value = 'Y';
    }
    if ($('quote-pending-date') && !$('quote-pending-date').value && $('quote-date')?.value) {
      setDateInputValue($('quote-pending-date'), $('quote-date').value);
    }
  }
  for (const [id, name] of [['quote-tab', 'quote'], ['quote-pending-tab', 'quote-pending'], ['pay-tab', 'pay']]) {
    if ($(id)) {
      $(id).classList.toggle('active', active === name);
      $(id).setAttribute('aria-pressed', String(active === name));
    }
  }
  if ($('chat-canned-select')) {
    const hasOpt = Array.from($('chat-canned-select').options || []).some(o => o.value === 'payoff-pif');
    if (hasOpt) $('chat-canned-select').value = 'payoff-pif';
  }
  activeChatScriptId = 'payoff-pif';
  globalThis.JPUsage?.setTool(isQuoteView ? 'pif-quote' : 'pay-off');
  if (typeof updateResponses === 'function') updateResponses();
  if (typeof syncChatOutputTabsDom === 'function') syncChatOutputTabsDom();
  if (typeof updateChatWorkflowStrip === 'function') updateChatWorkflowStrip();
}

if ($('quote-tab')) $('quote-tab').onclick = () => responseMode('quote');
if ($('quote-pending-tab')) $('quote-pending-tab').onclick = () => responseMode('quote-pending');
if ($('pay-tab')) $('pay-tab').onclick = () => responseMode('pay');

const CHAT_CANNED_SCRIPTS = [
  { id: 'payoff-pif', label: 'Payoff Script / PIF Quote + Pending', shortLabel: 'Payoff / PIF Quote', group: 'payments', outputType: 'Script + Note', icon: 'receipt', category: 'payoff-pif', keywords: 'pif quote pending payoff pay off script paid in full ach debit consent authorization bank checking daily interest' },
  { id: 'pending-pif', label: 'Pending Payment + Pay in Full Payment Disclosure', shortLabel: 'Pending + PIF', flowGroup: 'PIF + Pending', group: 'payments', outputType: 'Disclosure + Note', icon: 'layers', category: 'payoff-pif', keywords: 'pending payment pay in full pif disclosure ach debit bank account debit card scheduled payment' },
  { id: 'loan-transfers', label: 'Loan Transfers - Terms & Conditions & Notation', shortLabel: 'Loan Transfers', group: 'loans', outputType: 'T&C + Note', icon: 'transfer', category: 'loan-transfers', keywords: 'loan transfer transfers store terms conditions apr financed installment follow up' },
  { id: 'loan-originations', label: 'Loan Originations - Terms & Conditions & Notation', shortLabel: 'Loan Originations', group: 'loans', outputType: 'T&C + Note', icon: 'origination', category: 'loan-originations', keywords: 'loan origination originations qualification accepted amount terms conditions apr financed installment follow up' },
  { id: 'rescind', label: 'Rescind Payment Disclosure - Script & Notation', shortLabel: 'Rescind Payment', group: 'wrapup', outputType: 'Disclosure + Note', icon: 'rescind', category: 'rescind', keywords: 'rescind cancel cancellation principal ach debit disclosure funding received' },
  { id: 'top-up', label: "Top Up's - Terms & Conditions & Notation", shortLabel: "Top Up's", group: 'loans', outputType: 'T&C + Note', icon: 'topup', category: 'top-up', keywords: 'top up top-up topup additional funds principal transfer terms conditions apr financed installment follow up' },
  { id: 'follow-up', label: 'Follow Up Times / Numbers - EpicLoan Notation', shortLabel: 'Follow Up Times', group: 'wrapup', outputType: 'Note Only', icon: 'followup', category: 'follow-up', keywords: 'follow up followup times numbers callback time complete loan 4 6 8 9 details' },
  { id: 'skip-payment', label: 'Skip Payment - Courtesy Script & Notation', shortLabel: 'Skip Payment', group: 'payments', outputType: 'Courtesy + Note', icon: 'skip', category: 'skip-payment', keywords: 'skip payment courtesy deferment schedule final payment next scheduled payment skip payment email sent' },
  { id: 'take-payment', label: 'Take a Payment - Authorization Script & Notation', shortLabel: 'Take a Payment', group: 'payments', outputType: 'Auth + Note', icon: 'card', category: 'take-payment', keywords: 'take a payment authorization ach debit card bank account ending in managed fee payment disclosure' },
  { id: 'reschedule-payment', label: 'Reschedule Payment - Script & Notation', shortLabel: 'Reschedule Payment', group: 'payments', outputType: 'Script + Note', icon: 'calendar', category: 'reschedule-payment', keywords: 'reschedule payment move due date change payment date authorization bank account debit card next regularly scheduled payment managed fee' },
  { id: 'ach-reinstatement', label: 'ACH Reinstatement Disclosure - Script & Notation', shortLabel: 'ACH Reinstatement', group: 'payments', outputType: 'Disclosure + Note', icon: 'reinstate', category: 'ach-reinstatement', keywords: 'ach reinstatement reinstate automatic payments authorization supervisor disclosure resume ach' }
];
let activeChatCannedCat = 'all';
let activeChatScriptGroup = 'all';
let activeChatScriptId = 'payoff-pif';

const CHAT_DOCK_COMPACT_STORAGE_KEY = 'jp-workspace.chat-dock-compact.v1';
let chatDockCompact = false;
try {
  chatDockCompact = globalThis.localStorage?.getItem(CHAT_DOCK_COMPACT_STORAGE_KEY) === '1';
} catch {
  chatDockCompact = false;
}

const CHAT_SCRIPT_ICON_PATHS = {
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 7h8"/><path d="M8 11h8"/><path d="M8 15h5"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  transfer: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  origination: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/>',
  rescind: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="m10 10 4 4"/><path d="m14 10-4 4"/>',
  topup: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  followup: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
  card: '<rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  reinstate: '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="m9 12 2 2 4-4"/>'
};

function getChatScriptIconSvg(iconKey) {
  const inner = CHAT_SCRIPT_ICON_PATHS[iconKey] || CHAT_SCRIPT_ICON_PATHS.receipt;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

const CHAT_SCRIPT_ORDER_STORAGE_KEY = 'jp-workspace.chat-script-order.v1';

function readStoredChatScriptOrder() {
  try {
    const raw = globalThis.localStorage?.getItem(CHAT_SCRIPT_ORDER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function normalizeChatScriptOrder(orderIds) {
  const validIds = new Set(CHAT_CANNED_SCRIPTS.map(s => s.id));
  const seen = new Set();
  const normalized = [];
  if (Array.isArray(orderIds)) {
    for (const rawId of orderIds) {
      const id = String(rawId || '').trim();
      if (validIds.has(id) && !seen.has(id)) {
        seen.add(id);
        normalized.push(id);
      }
    }
  }
  for (const item of CHAT_CANNED_SCRIPTS) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      normalized.push(item.id);
    }
  }
  return normalized;
}

let chatScriptOrder = normalizeChatScriptOrder(readStoredChatScriptOrder());

function getOrderedChatScripts() {
  const byId = new Map(CHAT_CANNED_SCRIPTS.map(item => [item.id, item]));
  return chatScriptOrder.map(id => byId.get(id)).filter(Boolean);
}

function saveChatScriptOrder(nextOrder, { syncCloud = true } = {}) {
  chatScriptOrder = normalizeChatScriptOrder(nextOrder);
  try {
    globalThis.localStorage?.setItem(CHAT_SCRIPT_ORDER_STORAGE_KEY, JSON.stringify(chatScriptOrder));
  } catch {
    // Ignore storage errors
  }
  if (typeof filterChatCannedScripts === 'function') {
    filterChatCannedScripts({ preserveActive: true });
  }
  if (typeof renderChatScriptOrderList === 'function') {
    renderChatScriptOrderList();
  }
  if (syncCloud) {
    globalThis.JPAuth?.saveWorkspacePrefs?.({ chatScriptOrder: [...chatScriptOrder] });
  }
  return [...chatScriptOrder];
}

const CHAT_SCRIPT_HOTKEYS_STORAGE_KEY = 'jp-workspace.chat-script-hotkeys.v1';
const VALID_CUSTOM_HOTKEY_RE = /^(?:(?:Ctrl\+Alt|Ctrl\+Shift|Alt\+Shift|Alt)\+[A-Z0-9]|F(?:2|4|6|7|8|9|10))$/;
const RESERVED_CHAT_HOTKEYS = new Set(['Alt+Q', 'Ctrl+K']);

function readStoredChatScriptHotkeys() {
  try {
    const raw = globalThis.localStorage?.getItem(CHAT_SCRIPT_HOTKEYS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function normalizeChatScriptHotkeys(rawMap) {
  const validIds = new Set(CHAT_CANNED_SCRIPTS.map(s => s.id));
  const normalized = {};
  const usedCombos = new Set();
  if (rawMap && typeof rawMap === 'object' && !Array.isArray(rawMap)) {
    for (const [rawId, rawCombo] of Object.entries(rawMap)) {
      const id = String(rawId || '').trim();
      const combo = typeof rawCombo === 'string' ? rawCombo.trim() : '';
      if (!validIds.has(id) || !VALID_CUSTOM_HOTKEY_RE.test(combo) || RESERVED_CHAT_HOTKEYS.has(combo)) continue;
      if (usedCombos.has(combo)) continue;
      usedCombos.add(combo);
      normalized[id] = combo;
    }
  }
  return normalized;
}

let chatScriptHotkeys = normalizeChatScriptHotkeys(readStoredChatScriptHotkeys());

function saveChatScriptHotkeys(nextMap, { syncCloud = true } = {}) {
  chatScriptHotkeys = normalizeChatScriptHotkeys(nextMap);
  try {
    globalThis.localStorage?.setItem(CHAT_SCRIPT_HOTKEYS_STORAGE_KEY, JSON.stringify(chatScriptHotkeys));
  } catch {
    // Ignore storage errors
  }
  if (typeof filterChatCannedScripts === 'function') {
    filterChatCannedScripts({ preserveActive: true });
  }
  if (typeof renderChatScriptOrderList === 'function') {
    renderChatScriptOrderList();
  }
  if (syncCloud) {
    globalThis.JPAuth?.saveWorkspacePrefs?.({ chatScriptHotkeys: { ...chatScriptHotkeys } });
  }
  return { ...chatScriptHotkeys };
}

function formatHotkeyFromEvent(e) {
  if (!e || e.metaKey) return '';
  const rawKey = String(e.key || '');
  if (['Alt', 'AltGraph', 'Control', 'Shift', 'Meta', 'OS', 'Dead', 'Unidentified'].includes(rawKey)) {
    return '';
  }
  let keyToken = '';
  const code = String(e.code || '');
  const codeAlpha = /^Key([A-Z])$/.exec(code);
  const codeDigit = /^Digit([0-9])$/.exec(code);
  const codeFn = /^F(2|4|6|7|8|9|10)$/.exec(code);
  if (codeAlpha) {
    keyToken = codeAlpha[1];
  } else if (codeDigit) {
    keyToken = codeDigit[1];
  } else if (codeFn) {
    keyToken = `F${codeFn[1]}`;
  } else if (/^[a-zA-Z0-9]$/.test(rawKey)) {
    keyToken = rawKey.toUpperCase();
  } else if (/^F(?:2|4|6|7|8|9|10)$/i.test(rawKey)) {
    keyToken = rawKey.toUpperCase();
  }
  if (!keyToken) return '';

  const ctrl = Boolean(e.ctrlKey);
  const alt = Boolean(e.altKey);
  const shift = Boolean(e.shiftKey);

  let combo = '';
  if (/^F(?:2|4|6|7|8|9|10)$/.test(keyToken)) {
    if (ctrl || alt || shift) return '';
    combo = keyToken;
  } else {
    let prefix = '';
    if (ctrl && alt && !shift) prefix = 'Ctrl+Alt';
    else if (ctrl && shift && !alt) prefix = 'Ctrl+Shift';
    else if (alt && shift && !ctrl) prefix = 'Alt+Shift';
    else if (alt && !ctrl && !shift) prefix = 'Alt';
    else return '';
    combo = `${prefix}+${keyToken}`;
  }

  if (!VALID_CUSTOM_HOTKEY_RE.test(combo) || RESERVED_CHAT_HOTKEYS.has(combo)) {
    return '';
  }
  return combo;
}

function setChatScriptCustomHotkey(scriptId, rawCombo) {
  const validIds = new Set(CHAT_CANNED_SCRIPTS.map(s => s.id));
  const combo = String(rawCombo || '').trim();
  if (!validIds.has(scriptId) || !VALID_CUSTOM_HOTKEY_RE.test(combo) || RESERVED_CHAT_HOTKEYS.has(combo)) {
    return '';
  }
  const next = { ...chatScriptHotkeys };
  for (const [id, existing] of Object.entries(next)) {
    if (existing === combo && id !== scriptId) {
      delete next[id];
    }
  }
  next[scriptId] = combo;
  saveChatScriptHotkeys(next);
  return combo;
}

function clearChatScriptCustomHotkey(scriptId) {
  if (!Object.prototype.hasOwnProperty.call(chatScriptHotkeys, scriptId)) return false;
  const next = { ...chatScriptHotkeys };
  delete next[scriptId];
  saveChatScriptHotkeys(next);
  return true;
}

const CHAT_DUAL_PANES = [
  'quote-view',
  'pay-view',
  'pending-pif-view',
  'loan-transfer-view',
  'loan-origination-view',
  'rescind-view',
  'top-up-view',
  'skip-payment-view',
  'take-payment-view',
  'reschedule-payment-view',
  'ach-reinstatement-view'
];
let chatOutputTabs = {};
let chatCopiedStages = {};
let chatNotationPreviewMode = 'formatted';
const chatViewProgress = {};
let prevPayMethodForDrawer = '';
let prevPpMethodForDrawer = '';

function getActiveChatPaneId() {
  if (activeChatScriptId === 'pending-pif') return 'pending-pif-view';
  if (activeChatScriptId === 'loan-transfers') return 'loan-transfer-view';
  if (activeChatScriptId === 'loan-originations') return 'loan-origination-view';
  if (activeChatScriptId === 'rescind') return 'rescind-view';
  if (activeChatScriptId === 'ach-reinstatement') return 'ach-reinstatement-view';
  if (activeChatScriptId === 'top-up') return 'top-up-view';
  if (activeChatScriptId === 'follow-up') return 'follow-up-view';
  if (activeChatScriptId === 'skip-payment') return 'skip-payment-view';
  if (activeChatScriptId === 'take-payment') return 'take-payment-view';
  if (activeChatScriptId === 'reschedule-payment') return 'reschedule-payment-view';
  if ($('quote-tab')?.classList?.contains('active') || $('quote-pending-tab')?.classList?.contains('active')) return 'quote-view';
  if ($('quote-view') && !$('quote-view').hidden) return 'quote-view';
  return 'pay-view';
}

function getChatOutputTab(viewId) {
  if (viewId === 'follow-up-view') return 'note';
  const stored = chatOutputTabs[viewId];
  return (stored === 'note' || stored === 'both' || stored === 'script') ? stored : 'script';
}

function syncChatOutputTabsDom() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
  for (const viewId of [...CHAT_DUAL_PANES, 'follow-up-view']) {
    const mode = getChatOutputTab(viewId);
    document.querySelectorAll(`[data-chat-pane="${viewId}"]`).forEach(pane => {
      if (pane.dataset) pane.dataset.outputTab = mode;
    });
    document.querySelectorAll(`.chat-output-tab[data-pane-target="${viewId}"]`).forEach(btn => {
      const active = btn.dataset?.tabMode === mode;
      btn.classList?.toggle('active', active);
      btn.setAttribute?.('aria-selected', active ? 'true' : 'false');
    });
  }
}

function setChatViewProgress(viewId, { detailsMissing = 0, scriptReady = false, noteReady = false, stageBtnIds = [] } = {}) {
  chatViewProgress[viewId] = {
    detailsMissing: Number(detailsMissing) || 0,
    scriptReady: Boolean(scriptReady),
    noteReady: Boolean(noteReady),
    stageBtnIds: Array.isArray(stageBtnIds) ? stageBtnIds : []
  };
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    const total = stageBtnIds.length;
    const copiedCount = stageBtnIds.filter(id => Boolean(chatCopiedStages[id])).length;
    document.querySelectorAll(`[data-badge-for="${viewId}-script"]`).forEach(badge => {
      badge.textContent = !scriptReady ? '' : (copiedCount > 0 && total > 1 ? `${copiedCount}/${total}` : 'Ready');
      badge.classList?.toggle('is-ready', Boolean(scriptReady));
    });
    document.querySelectorAll(`[data-badge-for="${viewId}-note"]`).forEach(badge => {
      badge.textContent = noteReady ? 'Ready' : '';
      badge.classList?.toggle('is-ready', Boolean(noteReady));
    });
  }
  updateChatWorkflowStrip();
}

function updateChatWorkflowStrip() {
  const viewId = getActiveChatPaneId();
  const isNoteOnly = viewId === 'follow-up-view';
  const prog = chatViewProgress[viewId] || { detailsMissing: 0, scriptReady: false, noteReady: false, stageBtnIds: [] };
  const tabMode = getChatOutputTab(viewId);
  const stageTotal = prog.stageBtnIds.length;
  const stageCopiedCount = prog.stageBtnIds.filter(id => Boolean(chatCopiedStages[id])).length;

  const step1 = $('chat-wf-step-1');
  const step2 = $('chat-wf-step-2');
  const step3 = $('chat-wf-step-3');
  const m1 = $('chat-wf-step-1-meta');
  const m2 = $('chat-wf-step-2-meta');
  const m3 = $('chat-wf-step-3-meta');

  if (m1) {
    m1.textContent = prog.detailsMissing === 0 ? 'Complete' : `${prog.detailsMissing} field${prog.detailsMissing === 1 ? '' : 's'} left`;
  }
  if (m2) {
    m2.textContent = !prog.scriptReady
      ? 'Waiting for details'
      : (stageCopiedCount > 0 && stageTotal > 1 ? `${stageCopiedCount}/${stageTotal} copied` : (stageCopiedCount > 0 ? 'Copied' : 'Ready to copy'));
  }
  if (m3) {
    m3.textContent = prog.noteReady ? 'Ready to copy' : 'Complete wrap-up';
  }

  if (step2) step2.hidden = isNoteOnly;
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('.chat-wf-arrow-after-script').forEach(arr => {
      arr.hidden = isNoteOnly;
    });
  }

  const detailsDone = prog.detailsMissing === 0;
  const scriptDone = stageTotal > 0 && stageCopiedCount >= stageTotal;
  if (step1) {
    step1.classList?.toggle('is-done', detailsDone);
    step1.classList?.toggle('is-active', !detailsDone);
  }
  if (step2) {
    step2.classList?.toggle('is-done', scriptDone);
    step2.classList?.toggle('is-active', detailsDone && !isNoteOnly && tabMode !== 'note');
  }
  if (step3) {
    step3.classList?.toggle('is-done', Boolean(prog.noteReady));
    step3.classList?.toggle('is-active', Boolean(isNoteOnly || tabMode === 'note' || scriptDone));
  }
}

function setChatOutputTab(viewId, mode = 'script') {
  const normalized = (viewId === 'follow-up-view')
    ? 'note'
    : (mode === 'note' || mode === 'both' ? mode : 'script');
  chatOutputTabs[viewId] = normalized;
  syncChatOutputTabsDom();
  updateChatWorkflowStrip();
  if (!isRestoringChatSlot && typeof syncActiveChatSlotSummary === 'function') {
    syncActiveChatSlotSummary();
  }
  return normalized;
}

function setChatNotationPreviewMode(mode = 'formatted') {
  chatNotationPreviewMode = mode === 'plain' ? 'plain' : 'formatted';
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('.chat-structured-preview').forEach(el => {
      el.hidden = chatNotationPreviewMode === 'plain';
    });
    document.querySelectorAll('.chat-notation-plain-wrap').forEach(el => {
      el.hidden = chatNotationPreviewMode !== 'plain';
    });
    document.querySelectorAll('.chat-notation-mode-toggle .note-mode-btn').forEach(btn => {
      const active = btn.dataset?.notationMode === chatNotationPreviewMode;
      btn.classList?.toggle('active', active);
      btn.setAttribute?.('aria-pressed', active ? 'true' : 'false');
    });
  }
  return chatNotationPreviewMode;
}

function renderChatStructuredNotation(prefix, notationText, missingFields = []) {
  const container = $(`${prefix}-structured-preview`);
  if (!container || typeof container.replaceChildren !== 'function' || typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return;
  }
  container.replaceChildren();

  const text = String(notationText || '').trim();
  if (text) {
    const lines = text.split(/\r?\n/);
    const bodyLines = /^SUBJECT TITLE:/i.test(lines[0] || '') ? lines.slice(1) : lines;
    for (const rawLine of bodyLines) {
      const trimmed = rawLine.trim();
      if (!trimmed) continue;

      const isBullet = /^[*\u2022\-]\s+/.test(trimmed);
      const cleanLine = isBullet ? trimmed.replace(/^[*\u2022\-]\s+/, '') : trimmed;

      const headingMatch = !isBullet && cleanLine.match(/^([^:]{1,80}):\s*$/);
      if (headingMatch) {
        const hEl = document.createElement('div');
        hEl.className = 'note-preview-heading';
        hEl.textContent = `${headingMatch[1]}:`;
        container.appendChild(hEl);
        continue;
      }

      const kvMatch = cleanLine.match(/^([^:]{1,90}):\s*(.*)$/);
      if (kvMatch) {
        const rowEl = document.createElement('div');
        rowEl.className = 'note-preview-row';

        const labelEl = document.createElement('span');
        labelEl.className = 'note-preview-label';
        labelEl.textContent = (isBullet ? '\u2022 ' : '') + kvMatch[1].trim();
        rowEl.appendChild(labelEl);

        const valText = kvMatch[2].trim();
        const valEl = document.createElement('span');
        valEl.className = 'note-preview-val';
        if (/^(Y|N|NA|Yes|No|Accepted|Declined|AGENT|CUSTOMER|SMS|CHAT|EMAIL)$/i.test(valText)) {
          valEl.classList.add('is-yn');
        } else if (/^\$[\d,]/.test(valText)) {
          valEl.classList.add('is-money');
        }
        valEl.textContent = valText || '-';
        rowEl.appendChild(valEl);

        container.appendChild(rowEl);
        continue;
      }

      const pEl = document.createElement('div');
      pEl.className = 'note-preview-prose';
      pEl.textContent = trimmed;
      container.appendChild(pEl);
    }
    return;
  }

  const pendingList = Array.isArray(missingFields) ? missingFields : [];
  if (pendingList.length === 0) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'note-preview-empty';
    emptyEl.textContent = 'Complete required details on the left to build this EpicLoan notation.';
    container.appendChild(emptyEl);
    return;
  }

  for (const item of pendingList) {
    const rowEl = document.createElement('div');
    rowEl.className = 'note-preview-row is-pending';

    const labelEl = document.createElement('span');
    labelEl.className = 'note-preview-label';
    labelEl.textContent = item.label || 'Required field';
    rowEl.appendChild(labelEl);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'note-preview-pending-btn';
    btn.textContent = 'Pending';
    btn.title = item.el ? `Jump to ${item.label || 'field'}` : 'Required field pending';
    btn.addEventListener('click', () => {
      if (item.el) smoothCenterElement(item.el, { shouldFocus: true });
    });
    rowEl.appendChild(btn);

    container.appendChild(rowEl);
  }
}

function syncChatStageCards() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
  const cards = document.querySelectorAll('.stage-card[data-stage-key]');
  const seenNextPerGroup = new WeakSet();
  cards.forEach(card => {
    const key = card.dataset?.stageKey || '';
    const isCopied = Boolean(key && chatCopiedStages[key]);
    card.classList?.toggle('is-stage-copied', isCopied);

    let badge = null;
    if (typeof card.querySelector === 'function') {
      badge = card.querySelector('.stage-copied-badge');
    }
    if (badge) badge.hidden = !isCopied;

    const groupParent = card.parentElement;
    let isNext = false;
    if (!isCopied && groupParent && !groupParent.hidden) {
      if (!seenNextPerGroup.has(groupParent)) {
        seenNextPerGroup.add(groupParent);
        isNext = true;
      }
    }
    card.classList?.toggle('is-stage-next', isNext);
  });
}

function markChatStageCopied(btnId) {
  if (!btnId) return;
  chatCopiedStages[btnId] = true;
  if (btnId === 'copy-pay-v2-full') {
    chatCopiedStages['copy-pay-v2-disclosure'] = true;
    chatCopiedStages['copy-pay-v2-stage2'] = true;
    chatCopiedStages['copy-pay-v2-followup'] = true;
  } else if (btnId === 'copy-pp-full') {
    chatCopiedStages['copy-pp-stage1'] = true;
    chatCopiedStages['copy-pp-stage2'] = true;
    chatCopiedStages['copy-pp-stage3'] = true;
  } else if (btnId === 'copy-pp-v2-full') {
    chatCopiedStages['copy-pp-v2-stage1'] = true;
    chatCopiedStages['copy-pp-v2-stage2'] = true;
    chatCopiedStages['copy-pp-v2-stage3'] = true;
  }
  syncChatStageCards();
  updateChatWorkflowStrip();
  if (!isRestoringChatSlot && typeof syncActiveChatSlotSummary === 'function') {
    syncActiveChatSlotSummary();
  }
}

function syncChatFormDrawers() {
  // Pay Off drawers
  const payEpic = $('pay-epicamount')?.value;
  const payPif = $('pay-amount')?.value;
  const hasPayEpic = hasCurrencyDigits(payEpic);
  const payDiffCents = (parseCents(payEpic) || 0) - (parseCents(payPif) || 0);
  const payDiffPill = $('pay-diff-drawer-pill');
  if (payDiffPill) {
    if (hasPayEpic && payDiffCents !== 0) {
      payDiffPill.textContent = `Diff: ${payDiffCents > 0 ? '+' : ''}${formatCurrency(payDiffCents)}`;
      payDiffPill.classList?.toggle('has-diff', true);
    } else {
      payDiffPill.textContent = '$0.00 (Match)';
      payDiffPill.classList?.toggle('has-diff', false);
    }
  }
  if ($('pay-diff-drawer') && !isRestoringChatSlot && hasPayEpic && payDiffCents !== 0) {
    $('pay-diff-drawer').open = true;
  }

  const payMethod = $('pay-method')?.value || '';
  const payDis = $('pay-disclosure')?.value || '';
  const payPend = $('pay-pending')?.value || 'NA';
  const payEmail = $('pay-authemail')?.value || '';
  const payDc = $('pay-dc-dispute')?.value || 'NA';
  const payAch = $('pay-ach-policy')?.value || 'NA';
  const payWrapIncomplete = !['Y', 'N'].includes(payDis) || !['Y', 'N'].includes(payEmail) || !['Y', 'N', 'NA'].includes(payDc) || !['Y', 'N', 'NA'].includes(payAch);
  const payWrapPill = $('pay-wrapup-summary-pill');
  if (payWrapPill) {
    payWrapPill.textContent = `Disclosure: ${payDis || '?'} | Pending: ${payPend || 'NA'} | Email: ${payEmail || '?'}${payMethod === 'Debit Card' ? ' | Debit checks' : ''}`;
    payWrapPill.classList?.toggle('needs-attention', payWrapIncomplete || payMethod === 'Debit Card');
  }
  if ($('pay-wrapup-drawer') && !isRestoringChatSlot) {
    if ((payMethod === 'Debit Card' && prevPayMethodForDrawer !== 'Debit Card') || payWrapIncomplete) {
      $('pay-wrapup-drawer').open = true;
    }
  }
  prevPayMethodForDrawer = payMethod;

  // Pending PIF drawers
  const ppEpic = $('pp-epicamount')?.value;
  const ppPif = $('pp-pif-amount')?.value;
  const hasPpEpic = hasCurrencyDigits(ppEpic);
  const ppPifCents = parseCents(ppPif);
  const ppEpicCents = parseCents(ppEpic);
  const ppDiffCents = (ppPifCents !== null && ppEpicCents !== null && hasPpEpic) ? (ppEpicCents - ppPifCents) : 0;
  const ppDiffPill = $('pp-diff-drawer-pill');
  if (ppDiffPill) {
    if (hasPpEpic && ppDiffCents !== 0) {
      ppDiffPill.textContent = `Diff: ${ppDiffCents > 0 ? '+' : ''}${formatCurrency(ppDiffCents)}`;
      ppDiffPill.classList?.toggle('has-diff', true);
    } else {
      ppDiffPill.textContent = '$0.00 (Match)';
      ppDiffPill.classList?.toggle('has-diff', false);
    }
  }
  if ($('pp-diff-drawer') && !isRestoringChatSlot && hasPpEpic && ppDiffCents !== 0) {
    $('pp-diff-drawer').open = true;
  }

  const ppMethod = $('pp-method')?.value || '';
  const ppDis = $('pp-disclosure')?.value || '';
  const ppPend = $('pp-pending-notify')?.value || 'Y';
  const ppEmail = $('pp-authemail')?.value || '';
  const ppDc = $('pp-dc-dispute')?.value || 'NA';
  const ppAch = $('pp-ach-policy')?.value || 'NA';
  const ppWrapIncomplete = !ppDis || !ppEmail || !ppDc || !ppAch;
  const ppWrapPill = $('pp-wrapup-summary-pill');
  if (ppWrapPill) {
    ppWrapPill.textContent = `Disclosure: ${ppDis || '?'} | Pending: ${ppPend || 'NA'} | Email: ${ppEmail || '?'}${ppMethod === 'Debit Card' ? ' | Debit checks' : ''}`;
    ppWrapPill.classList?.toggle('needs-attention', ppWrapIncomplete || ppMethod === 'Debit Card');
  }
  if ($('pp-wrapup-drawer') && !isRestoringChatSlot) {
    if ((ppMethod === 'Debit Card' && prevPpMethodForDrawer !== 'Debit Card') || ppWrapIncomplete) {
      $('pp-wrapup-drawer').open = true;
    }
  }
  prevPpMethodForDrawer = ppMethod;
}

if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('click', (e) => {
    const target = e?.target;
    if (!target || typeof target.closest !== 'function') return;

    const tabBtn = target.closest('.chat-output-tab, .chat-next-to-note-btn');
    if (tabBtn && tabBtn.dataset?.paneTarget && tabBtn.dataset?.tabMode) {
      setChatOutputTab(tabBtn.dataset.paneTarget, tabBtn.dataset.tabMode);
      return;
    }

    const modeBtn = target.closest('.chat-notation-mode-toggle .note-mode-btn');
    if (modeBtn && modeBtn.dataset?.notationMode) {
      setChatNotationPreviewMode(modeBtn.dataset.notationMode);
    }
  });
}

if ($('chat-wf-step-1')) {
  $('chat-wf-step-1').onclick = () => {
    const viewEl = $(getActiveChatPaneId());
    if (!viewEl || typeof viewEl.querySelector !== 'function') return;
    const target = viewEl.querySelector('.is-field-guided') || viewEl.querySelector('.is-field-missing') || viewEl.querySelector('input, select, textarea');
    if (target) smoothCenterElement(target, { shouldFocus: true });
  };
}
if ($('chat-wf-step-2')) {
  $('chat-wf-step-2').onclick = () => {
    const viewId = getActiveChatPaneId();
    if (viewId === 'follow-up-view') return;
    setChatOutputTab(viewId, 'script');
    const pane = typeof document?.querySelector === 'function' ? document.querySelector(`[data-chat-pane="${viewId}"]`) : null;
    if (pane) smoothCenterElement(pane, { shouldFocus: false });
  };
}
if ($('chat-wf-step-3')) {
  $('chat-wf-step-3').onclick = () => {
    const viewId = getActiveChatPaneId();
    setChatOutputTab(viewId, 'note');
    const pane = typeof document?.querySelector === 'function' ? document.querySelector(`[data-chat-pane="${viewId}"]`) : null;
    if (pane) smoothCenterElement(pane, { shouldFocus: false });
  };
}

function setChatActiveScript(scriptId) {
  const target = (scriptId === 'pending-pif' || scriptId === 'loan-transfers' || scriptId === 'loan-originations' || scriptId === 'rescind' || scriptId === 'ach-reinstatement' || scriptId === 'top-up' || scriptId === 'follow-up' || scriptId === 'skip-payment' || scriptId === 'take-payment' || scriptId === 'reschedule-payment') ? scriptId : 'payoff-pif';
  activeChatScriptId = target;
  if ($('chat-canned-select')) {
    const hasOpt = Array.from($('chat-canned-select').options || []).some(o => o.value === target);
    if (hasOpt) $('chat-canned-select').value = target;
  }
  const hideTakePayment = () => {
    if ($('take-payment-view')) $('take-payment-view').hidden = true;
    if ($('reschedule-payment-view')) $('reschedule-payment-view').hidden = true;
    if ($('ach-reinstatement-view')) $('ach-reinstatement-view').hidden = true;
  };
  if (target === 'pending-pif') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    hideTakePayment();
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = false;
    if (typeof updatePendingPif === 'function') updatePendingPif();
    globalThis.JPUsage?.setTool('pending-pif');
  } else if (target === 'loan-transfers') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    hideTakePayment();
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = false;
    if (typeof updateLoanTransfer === 'function') updateLoanTransfer();
    globalThis.JPUsage?.setTool('loan-transfer');
  } else if (target === 'loan-originations') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    hideTakePayment();
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = false;
    if (typeof updateLoanOrigination === 'function') updateLoanOrigination();
    globalThis.JPUsage?.setTool('loan-origination');
  } else if (target === 'rescind') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    hideTakePayment();
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = false;
    if (typeof updateRescind === 'function') updateRescind();
    globalThis.JPUsage?.setTool('rescind');
  } else if (target === 'top-up') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    hideTakePayment();
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = false;
    if (typeof updateTopUp === 'function') updateTopUp();
    globalThis.JPUsage?.setTool('top-up');
  } else if (target === 'follow-up') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    hideTakePayment();
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = false;
    if (typeof updateFollowUp === 'function') updateFollowUp();
    globalThis.JPUsage?.setTool('follow-up');
  } else if (target === 'skip-payment') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    hideTakePayment();
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = false;
    if (typeof updateSkipPayment === 'function') updateSkipPayment();
    if (typeof updateTakePayment === 'function') updateTakePayment();
    globalThis.JPUsage?.setTool('skip-payment');
  } else if (target === 'take-payment') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    if ($('reschedule-payment-view')) $('reschedule-payment-view').hidden = true;
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('take-payment-view')) $('take-payment-view').hidden = false;
    if (typeof updateTakePayment === 'function') updateTakePayment();
    globalThis.JPUsage?.setTool('take-payment');
  } else if (target === 'reschedule-payment') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    if ($('take-payment-view')) $('take-payment-view').hidden = true;
    if ($('ach-reinstatement-view')) $('ach-reinstatement-view').hidden = true;
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('reschedule-payment-view')) $('reschedule-payment-view').hidden = false;
    if (typeof updateReschedulePayment === 'function') updateReschedulePayment();
    globalThis.JPUsage?.setTool('reschedule-payment');
  } else if (target === 'ach-reinstatement') {
    if ($('quote-view')) $('quote-view').hidden = true;
    if ($('pay-view')) $('pay-view').hidden = true;
    if ($('pending-pif-view')) $('pending-pif-view').hidden = true;
    if ($('loan-transfer-view')) $('loan-transfer-view').hidden = true;
    if ($('loan-origination-view')) $('loan-origination-view').hidden = true;
    if ($('rescind-view')) $('rescind-view').hidden = true;
    if ($('top-up-view')) $('top-up-view').hidden = true;
    if ($('follow-up-view')) $('follow-up-view').hidden = true;
    if ($('skip-payment-view')) $('skip-payment-view').hidden = true;
    if ($('take-payment-view')) $('take-payment-view').hidden = true;
    if ($('reschedule-payment-view')) $('reschedule-payment-view').hidden = true;
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = true;
    if ($('ach-reinstatement-view')) $('ach-reinstatement-view').hidden = false;
    if (typeof updateAchReinstatement === 'function') updateAchReinstatement();
    globalThis.JPUsage?.setTool('ach-reinstatement');
  } else {
    const activeMode = $('quote-pending-tab')?.classList?.contains('active')
      ? 'quote-pending'
      : $('quote-tab')?.classList?.contains('active')
        ? 'quote'
        : 'pay';
    responseMode(activeMode);
  }
  syncChatOutputTabsDom();
  syncChatStageCards();
  updateChatWorkflowStrip();
  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
  if (typeof syncChatScriptDockActive === 'function') syncChatScriptDockActive();
}

function getDefaultChatScriptSlotHotkey(orderIdx) {
  if (orderIdx >= 0 && orderIdx < 9) return `Alt+${orderIdx + 1}`;
  if (orderIdx === 9) return 'Alt+0';
  if (orderIdx >= 10 && orderIdx < 19) return `Alt+Shift+${orderIdx - 9}`;
  return '';
}

function getChatScriptHotkeyLabel(scriptId) {
  if (chatScriptHotkeys[scriptId]) return chatScriptHotkeys[scriptId];
  const orderIdx = chatScriptOrder.indexOf(scriptId);
  const defaultCombo = getDefaultChatScriptSlotHotkey(orderIdx);
  if (!defaultCombo) return '';
  const claimed = new Set(Object.values(chatScriptHotkeys));
  return claimed.has(defaultCombo) ? '' : defaultCombo;
}

function syncChatScriptDockActive() {
  const dock = $('chat-script-dock');
  if (dock && typeof dock.querySelectorAll === 'function') {
    dock.querySelectorAll('[data-chat-script-id]').forEach(tile => {
      const id = tile.dataset?.chatScriptId || tile.getAttribute?.('data-chat-script-id') || '';
      const isMatch = id === activeChatScriptId;
      tile.classList?.toggle?.('active', isMatch);
      tile.setAttribute?.('aria-pressed', isMatch ? 'true' : 'false');
    });
  }
  const activeItem = CHAT_CANNED_SCRIPTS.find(item => item.id === activeChatScriptId) || CHAT_CANNED_SCRIPTS[0];
  if (!activeItem) return;
  const hotkeyLabel = getChatScriptHotkeyLabel(activeItem.id);
  const compactIcon = $('chat-script-compact-icon');
  if (compactIcon) compactIcon.innerHTML = getChatScriptIconSvg(activeItem.icon);
  const compactName = $('chat-script-compact-name');
  if (compactName) compactName.textContent = activeItem.shortLabel || activeItem.label;
  const compactType = $('chat-script-compact-type');
  if (compactType) compactType.textContent = activeItem.outputType || '';
  const compactHotkey = $('chat-script-compact-hotkey');
  if (compactHotkey) {
    compactHotkey.textContent = hotkeyLabel;
    compactHotkey.hidden = !hotkeyLabel;
    compactHotkey.classList?.toggle?.('is-custom', Boolean(chatScriptHotkeys[activeItem.id]));
  }
  const compactFull = $('chat-script-compact-full');
  if (compactFull) compactFull.textContent = activeItem.label;
}

function setChatDockCompact(compact, { persist = true, syncCloud = true } = {}) {
  chatDockCompact = Boolean(compact);
  const shell = $('chat-script-dock-shell');
  shell?.classList?.toggle?.('is-compact', chatDockCompact);
  const toggleBtn = $('chat-script-dock-toggle');
  if (toggleBtn) {
    toggleBtn.setAttribute?.('aria-expanded', chatDockCompact ? 'false' : 'true');
    toggleBtn.classList?.toggle?.('is-collapsed', chatDockCompact);
  }
  const toggleLabel = $('chat-script-dock-toggle-label');
  if (toggleLabel) {
    toggleLabel.textContent = chatDockCompact
      ? `Scripts (${CHAT_CANNED_SCRIPTS.length})`
      : 'Hide';
  }
  syncChatScriptDockActive();
  if (persist) {
    try {
      globalThis.localStorage?.setItem(CHAT_DOCK_COMPACT_STORAGE_KEY, chatDockCompact ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    if (syncCloud) {
      globalThis.JPAuth?.saveWorkspacePrefs?.({ chatDockCompact });
    }
  }
}

let lastDockRenderedScripts = null;

function renderChatScriptDock(scripts = getOrderedChatScripts()) {
  const list = Array.isArray(scripts) ? scripts : getOrderedChatScripts();
  lastDockRenderedScripts = list;
  const dock = $('chat-script-dock');
  if (!dock || typeof dock.replaceChildren !== 'function' || typeof document === 'undefined' || typeof document.createElement !== 'function') {
    syncChatScriptDockActive();
    return;
  }

  dock.replaceChildren();
  list.forEach(item => {
    const hotkeyLabel = getChatScriptHotkeyLabel(item.id);
    const isCustomHotkey = Boolean(chatScriptHotkeys[item.id]);
    const isMatch = item.id === activeChatScriptId;

    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = isMatch ? 'chat-script-tile active' : 'chat-script-tile';
    if (tile.dataset) tile.dataset.chatScriptId = item.id;
    tile.setAttribute?.('data-chat-script-id', item.id);
    tile.setAttribute?.('draggable', 'true');
    tile.setAttribute?.('aria-pressed', isMatch ? 'true' : 'false');
    tile.title = `${item.label} • ${item.outputType}${hotkeyLabel ? ` (${hotkeyLabel})` : ''}`;

    const iconWrap = document.createElement('span');
    iconWrap.className = 'chat-script-tile-icon';
    iconWrap.setAttribute?.('aria-hidden', 'true');
    iconWrap.innerHTML = getChatScriptIconSvg(item.icon);

    const titleEl = document.createElement('span');
    titleEl.className = 'chat-script-tile-title';
    titleEl.textContent = item.shortLabel || item.label;

    const hotkeyEl = document.createElement('span');
    hotkeyEl.className = isCustomHotkey ? 'chat-script-tile-hotkey is-custom' : 'chat-script-tile-hotkey';
    hotkeyEl.textContent = hotkeyLabel;
    if (!hotkeyLabel) hotkeyEl.hidden = true;

    tile.appendChild?.(iconWrap);
    tile.appendChild?.(titleEl);
    tile.appendChild?.(hotkeyEl);

    tile.addEventListener?.('click', () => {
      setChatActiveScript(item.id);
      if (typeof focusFirstChatScriptInput === 'function') {
        focusFirstChatScriptInput();
      }
    });

    tile.addEventListener?.('dragstart', e => {
      draggedChatScriptId = item.id;
      tile.classList?.add?.('is-dragging');
      if (e?.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData?.('text/plain', item.id);
      }
    });
    tile.addEventListener?.('dragend', () => {
      draggedChatScriptId = '';
      tile.classList?.remove?.('is-dragging');
      dock.querySelectorAll?.('.chat-script-tile.is-drag-over')?.forEach(el => el.classList?.remove?.('is-drag-over'));
    });
    tile.addEventListener?.('dragover', e => {
      e?.preventDefault?.();
      if (draggedChatScriptId && draggedChatScriptId !== item.id) {
        tile.classList?.add?.('is-drag-over');
      }
    });
    tile.addEventListener?.('dragleave', () => {
      tile.classList?.remove?.('is-drag-over');
    });
    tile.addEventListener?.('drop', e => {
      e?.preventDefault?.();
      tile.classList?.remove?.('is-drag-over');
      const sourceId = draggedChatScriptId || e?.dataTransfer?.getData?.('text/plain') || '';
      const fromIdx = chatScriptOrder.indexOf(sourceId);
      const toIdx = chatScriptOrder.indexOf(item.id);
      if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
        moveChatScriptOrder(fromIdx, toIdx);
      }
    });

    dock.appendChild(tile);
  });

  syncChatScriptDockActive();
}

const CHAT_SCRIPT_GROUP_LABELS = {
  all: 'All',
  payments: 'Payments',
  loans: 'Loans',
  wrapup: 'Wrap-Up',
};

function filterChatCannedScripts(options = {}) {
  const preserveActive = Boolean(options && options.preserveActive);
  const q = ($('chat-canned-search')?.value || '').toLowerCase().trim();
  if ($('chat-canned-search-clear')) $('chat-canned-search-clear').hidden = !q;

  if (q && chatDockCompact) {
    setChatDockCompact(false, { persist: false });
  }

  const filtered = getOrderedChatScripts().filter(item => {
    const groupOk = Boolean(q) || activeChatScriptGroup === 'all' || item.group === activeChatScriptGroup;
    const catOk = Boolean(q) || activeChatCannedCat === 'all' || item.category === activeChatCannedCat;
    if (!groupOk || !catOk) return false;
    if (!q) return true;
    return item.label.toLowerCase().includes(q)
      || (item.shortLabel || '').toLowerCase().includes(q)
      || (item.outputType || '').toLowerCase().includes(q)
      || item.keywords.includes(q);
  });

  const keepCurrent = preserveActive && filtered.some(item => item.id === activeChatScriptId);
  const selectedId = keepCurrent ? activeChatScriptId : (filtered[0]?.id || '');

  const select = $('chat-canned-select');
  if (select && typeof select.replaceChildren === 'function' && typeof select.appendChild === 'function') {
    select.replaceChildren();
    filtered.forEach(item => {
      const opt = (typeof document !== 'undefined' && typeof document.createElement === 'function')
        ? document.createElement('option')
        : (typeof Option === 'function' ? new Option(item.label, item.id) : null);
      if (opt) {
        opt.value = item.id;
        opt.textContent = item.label;
        select.appendChild(opt);
      }
    });
    if (selectedId) select.value = selectedId;
  }

  renderChatScriptDock(filtered);

  const metaEl = $('chat-script-dock-meta');
  const statusEl = $('chat-script-match-status');
  const isFiltered = Boolean(q) || activeChatScriptGroup !== 'all';
  if (metaEl) metaEl.hidden = !isFiltered;
  if (statusEl) {
    if (q) {
      statusEl.textContent = `Showing ${filtered.length} of ${CHAT_CANNED_SCRIPTS.length} scripts`;
    } else if (activeChatScriptGroup !== 'all') {
      const groupName = CHAT_SCRIPT_GROUP_LABELS[activeChatScriptGroup] || activeChatScriptGroup;
      statusEl.textContent = `${filtered.length} scripts in ${groupName}`;
    } else {
      statusEl.textContent = `${filtered.length} scripts`;
    }
  }

  if ($('chat-canned-empty')) $('chat-canned-empty').hidden = filtered.length > 0;
  if (filtered.length > 0 && !keepCurrent) {
    if (q) {
      if (filtered[0].id === 'pending-pif' || /\bpending[\s+]*payment\b|\bpending\s*pif\b/i.test(q)) {
        setChatActiveScript('pending-pif');
      } else if (filtered[0].id === 'skip-payment' || /\bskip[\s-]*payment\b|\bskip\b|\bcourtesy\b/i.test(q)) {
        setChatActiveScript('skip-payment');
      } else if (filtered[0].id === 'take-payment' || /\btake\s*a?\s*payment\b|\bauthorization\b/i.test(q)) {
        setChatActiveScript('take-payment');
      } else if (filtered[0].id === 'reschedule-payment' || /\breschedule\b|\bmove\s*payment\b|\bchange\s*due\s*date\b/i.test(q)) {
        setChatActiveScript('reschedule-payment');
      } else if (filtered[0].id === 'ach-reinstatement' || /\bach\s*reinstat|\breinstat/i.test(q)) {
        setChatActiveScript('ach-reinstatement');
      } else if (filtered[0].id === 'follow-up' || /\bfollow[\s-]*up\b|\bfollowup\b|\bcallback\b/i.test(q)) {
        setChatActiveScript('follow-up');
      } else if (filtered[0].id === 'top-up' || /\btop[\s-]*up\b|\btopup\b|\badditional\s*funds\b/i.test(q)) {
        setChatActiveScript('top-up');
      } else if (filtered[0].id === 'rescind' || /\brescind|\bcancel|\bcancellation/i.test(q)) {
        setChatActiveScript('rescind');
      } else if (filtered[0].id === 'loan-originations' || /\bloan\s*origination|\borigination\b|\bqualification\b|\baccepted\b/i.test(q)) {
        setChatActiveScript('loan-originations');
      } else if (filtered[0].id === 'loan-transfers' || /\bloan\s*transfer|\btransfer\b|\bstore\b|\bterms\b/i.test(q)) {
        setChatActiveScript('loan-transfers');
      } else if (/\bquote\b/i.test(q) || /\bpif\b/i.test(q)) {
        responseMode(/\bpayoff\b|\bpay\s*off\b/i.test(q) ? 'pay' : 'quote');
      } else if (/\bpayoff\b|\bpay\s*off\b/i.test(q)) {
        responseMode('pay');
      }
    } else if (activeChatCannedCat === 'skip-payment') {
      setChatActiveScript('skip-payment');
    } else if (activeChatCannedCat === 'take-payment') {
      setChatActiveScript('take-payment');
    } else if (activeChatCannedCat === 'reschedule-payment') {
      setChatActiveScript('reschedule-payment');
    } else if (activeChatCannedCat === 'ach-reinstatement') {
      setChatActiveScript('ach-reinstatement');
    } else if (activeChatCannedCat === 'follow-up') {
      setChatActiveScript('follow-up');
    } else if (activeChatCannedCat === 'top-up') {
      setChatActiveScript('top-up');
    } else if (activeChatCannedCat === 'rescind') {
      setChatActiveScript('rescind');
    } else if (activeChatCannedCat === 'loan-originations') {
      setChatActiveScript('loan-originations');
    } else if (activeChatCannedCat === 'loan-transfers') {
      setChatActiveScript('loan-transfers');
    } else if (activeChatCannedCat === 'payoff-pif') {
      setChatActiveScript('payoff-pif');
    }
  }
}

function resetChatCannedSearch() {
  if ($('chat-canned-search')) $('chat-canned-search').value = '';
  activeChatCannedCat = 'all';
  activeChatScriptGroup = 'all';
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('#chat-canned-cats .notes-cat-chip').forEach(c => {
      c.classList.toggle('active', c.dataset.chatCat === 'all');
    });
    document.querySelectorAll('#chat-script-group-tabs [data-script-group]').forEach(tab => {
      const isAll = (tab.dataset?.scriptGroup || tab.getAttribute?.('data-script-group')) === 'all';
      tab.classList?.toggle?.('active', isAll);
      tab.setAttribute?.('aria-selected', isAll ? 'true' : 'false');
    });
  }
  filterChatCannedScripts({ preserveActive: true });
}

if ($('chat-canned-search')) {
  $('chat-canned-search').addEventListener('input', () => filterChatCannedScripts());
  $('chat-canned-search').addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      resetChatCannedSearch();
    } else if (e.key === 'Enter') {
      const firstTile = lastDockRenderedScripts?.[0];
      if (firstTile) {
        e.preventDefault();
        setChatActiveScript(firstTile.id);
        if (typeof focusFirstChatScriptInput === 'function') focusFirstChatScriptInput();
      }
    }
  });
}
if ($('chat-canned-search-clear')) $('chat-canned-search-clear').onclick = resetChatCannedSearch;
if ($('chat-canned-reset-btn')) $('chat-canned-reset-btn').onclick = resetChatCannedSearch;
function wireCategoryFilterToggle(toggleId, drawerId) {
  const toggleBtn = $(toggleId);
  if (!toggleBtn) return;
  toggleBtn.onclick = () => {
    const catsEl = $(drawerId);
    if (!catsEl) return;
    const isOpen = catsEl.classList.toggle('is-open');
    toggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    toggleBtn.classList.toggle('active', isOpen);
  };
}

wireCategoryFilterToggle('chat-canned-cats-toggle', 'chat-canned-cats');
if ($('chat-canned-select')) {
  $('chat-canned-select').addEventListener('change', e => {
    setChatActiveScript(e.target.value);
  });
}
if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
  document.querySelectorAll('#chat-script-group-tabs [data-script-group]').forEach(tab => {
    tab.addEventListener('click', () => {
      const nextGroup = tab.dataset?.scriptGroup || tab.getAttribute?.('data-script-group') || 'all';
      activeChatScriptGroup = nextGroup;
      activeChatCannedCat = 'all';
      document.querySelectorAll('#chat-script-group-tabs [data-script-group]').forEach(t => {
        const isSelf = t === tab;
        t.classList?.toggle?.('active', isSelf);
        t.setAttribute?.('aria-selected', isSelf ? 'true' : 'false');
      });
      if (chatDockCompact) {
        setChatDockCompact(false, { persist: false });
      }
      filterChatCannedScripts({ preserveActive: true });
    });
  });

  document.querySelectorAll('#chat-canned-cats .notes-cat-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#chat-canned-cats .notes-cat-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeChatCannedCat = chip.dataset.chatCat || 'all';
      filterChatCannedScripts();
    });
  });
}

if ($('chat-script-dock-toggle')) {
  $('chat-script-dock-toggle').addEventListener('click', () => {
    setChatDockCompact(!chatDockCompact);
  });
}
if ($('chat-script-compact-expand')) {
  $('chat-script-compact-expand').addEventListener('click', () => {
    setChatDockCompact(false);
  });
}

// --- PERSONAL SCRIPT ORDER MODAL, CUSTOM HOTKEYS & KEYBOARD-FIRST FOCUS ---
let draggedChatScriptId = '';
let recordingHotkeyScriptId = '';

function setChatHotkeyStatus(message = '', { isError = false } = {}) {
  const statusEl = $('chat-script-hotkey-status');
  if (!statusEl) return;
  const text = String(message || '').trim();
  statusEl.textContent = text;
  statusEl.hidden = !text;
  statusEl.classList?.toggle?.('is-error', Boolean(isError && text));
}

function moveChatScriptOrder(fromIndex, toIndex) {
  if (fromIndex < 0 || toIndex < 0 || fromIndex >= chatScriptOrder.length || toIndex >= chatScriptOrder.length || fromIndex === toIndex) {
    return;
  }
  const next = [...chatScriptOrder];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  saveChatScriptOrder(next);
}

function renderChatScriptOrderList() {
  const listEl = $('chat-script-order-list');
  if (!listEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  const ordered = getOrderedChatScripts();
  listEl.replaceChildren();

  ordered.forEach((item, idx) => {
    const hotkeyLabel = getChatScriptHotkeyLabel(item.id);
    const isCustom = Boolean(chatScriptHotkeys[item.id]);
    const isRecording = recordingHotkeyScriptId === item.id;

    const row = document.createElement('div');
    row.className = 'chat-script-order-row';
    row.setAttribute('role', 'listitem');
    row.setAttribute('draggable', 'true');
    row.dataset.scriptId = item.id;

    const handle = document.createElement('span');
    handle.className = 'chat-script-order-handle';
    handle.setAttribute('aria-hidden', 'true');
    handle.textContent = '::';

    const label = document.createElement('span');
    label.className = 'chat-script-order-label';
    label.textContent = item.label;

    const hotkeyControls = document.createElement('span');
    hotkeyControls.className = 'chat-hotkey-controls';

    const keyBtn = document.createElement('button');
    keyBtn.type = 'button';
    keyBtn.className = `chat-hotkey-record-btn${isCustom ? ' is-custom' : ''}${isRecording ? ' is-recording' : ''}`;
    keyBtn.textContent = isRecording ? 'Press keys...' : (hotkeyLabel || 'Set key');
    keyBtn.title = isRecording
      ? 'Press Alt+Key, Alt+Shift+Key, Ctrl+Shift+Key, or F2/F4/F6-F10 (Esc to cancel)'
      : `Click to assign a custom hotkey for ${item.shortLabel || item.label}`;
    keyBtn.setAttribute('aria-label', `Assign hotkey for ${item.label}`);
    keyBtn.setAttribute('aria-pressed', isRecording ? 'true' : 'false');
    keyBtn.addEventListener('click', () => {
      if (recordingHotkeyScriptId === item.id) {
        recordingHotkeyScriptId = '';
        setChatHotkeyStatus('');
      } else {
        recordingHotkeyScriptId = item.id;
        setChatHotkeyStatus('Press Alt+Key, Alt+Shift+Key, Ctrl+Shift+Key, or F2/F4/F6-F10 (Esc to cancel, Backspace to reset)');
      }
      renderChatScriptOrderList();
    });
    hotkeyControls.appendChild(keyBtn);

    if (isCustom) {
      const clearKeyBtn = document.createElement('button');
      clearKeyBtn.type = 'button';
      clearKeyBtn.className = 'chat-hotkey-clear-btn';
      clearKeyBtn.textContent = '\u00d7';
      clearKeyBtn.title = 'Reset to default slot hotkey';
      clearKeyBtn.setAttribute('aria-label', `Reset custom hotkey for ${item.label}`);
      clearKeyBtn.addEventListener('click', () => {
        if (recordingHotkeyScriptId === item.id) recordingHotkeyScriptId = '';
        clearChatScriptCustomHotkey(item.id);
        setChatHotkeyStatus(`Reset hotkey for ${item.shortLabel || item.label} to default slot.`);
      });
      hotkeyControls.appendChild(clearKeyBtn);
    }

    const moves = document.createElement('span');
    moves.className = 'chat-script-order-moves';

    const upBtn = document.createElement('button');
    upBtn.type = 'button';
    upBtn.className = 'chat-order-move-btn';
    upBtn.textContent = 'Up';
    upBtn.setAttribute('aria-label', `Move ${item.label} up`);
    upBtn.disabled = idx === 0;
    upBtn.addEventListener('click', () => moveChatScriptOrder(idx, idx - 1));

    const downBtn = document.createElement('button');
    downBtn.type = 'button';
    downBtn.className = 'chat-order-move-btn';
    downBtn.textContent = 'Dn';
    downBtn.setAttribute('aria-label', `Move ${item.label} down`);
    downBtn.disabled = idx === ordered.length - 1;
    downBtn.addEventListener('click', () => moveChatScriptOrder(idx, idx + 1));

    moves.appendChild(upBtn);
    moves.appendChild(downBtn);

    row.appendChild(handle);
    row.appendChild(hotkeyControls);
    row.appendChild(label);
    row.appendChild(moves);

    row.addEventListener('dragstart', e => {
      draggedChatScriptId = item.id;
      row.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', item.id);
      }
    });
    row.addEventListener('dragend', () => {
      draggedChatScriptId = '';
      row.classList.remove('is-dragging');
      listEl.querySelectorAll('.chat-script-order-row.is-drag-over').forEach(el => el.classList.remove('is-drag-over'));
    });
    row.addEventListener('dragover', e => {
      e.preventDefault();
      if (draggedChatScriptId && draggedChatScriptId !== item.id) {
        row.classList.add('is-drag-over');
      }
    });
    row.addEventListener('dragleave', () => {
      row.classList.remove('is-drag-over');
    });
    row.addEventListener('drop', e => {
      e.preventDefault();
      row.classList.remove('is-drag-over');
      const sourceId = draggedChatScriptId || e.dataTransfer?.getData?.('text/plain') || '';
      const fromIdx = chatScriptOrder.indexOf(sourceId);
      const toIdx = chatScriptOrder.indexOf(item.id);
      if (fromIdx !== -1 && toIdx !== -1 && fromIdx !== toIdx) {
        moveChatScriptOrder(fromIdx, toIdx);
      }
    });

    listEl.appendChild(row);
  });
}

function openChatScriptOrderModal() {
  const modal = $('chat-script-order-modal');
  if (!modal) return;
  recordingHotkeyScriptId = '';
  setChatHotkeyStatus('');
  renderChatScriptOrderList();
  modal.hidden = false;
  $('chat-script-order-close')?.focus?.();
}

function closeChatScriptOrderModal() {
  const modal = $('chat-script-order-modal');
  recordingHotkeyScriptId = '';
  setChatHotkeyStatus('');
  if (modal) modal.hidden = true;
}

if ($('chat-canned-reorder-btn')) {
  $('chat-canned-reorder-btn').addEventListener('click', openChatScriptOrderModal);
}
if ($('chat-script-order-close')) {
  $('chat-script-order-close').addEventListener('click', closeChatScriptOrderModal);
}
if ($('chat-script-order-done')) {
  $('chat-script-order-done').addEventListener('click', closeChatScriptOrderModal);
}
if ($('chat-script-order-backdrop')) {
  $('chat-script-order-backdrop').addEventListener('click', closeChatScriptOrderModal);
}
if ($('chat-script-order-reset')) {
  $('chat-script-order-reset').addEventListener('click', () => {
    recordingHotkeyScriptId = '';
    saveChatScriptOrder(CHAT_CANNED_SCRIPTS.map(s => s.id));
    saveChatScriptHotkeys({});
    setChatHotkeyStatus('Restored default script order and Alt+1 to Alt+0 hotkeys.');
  });
}

function focusFirstChatScriptInput() {
  if (typeof document === 'undefined') return false;
  const pane = $(getActiveChatPaneId());
  if (!pane) return false;
  const firstField = pane.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
  if (firstField && typeof firstField.focus === 'function') {
    firstField.focus();
    return true;
  }
  return false;
}

// --- CHAT DESK QUICK-FILL (CHAT DESK SCRIPTS ONLY + 1-CLICK CLEAR) ---
const CHAT_QF_NAME_IDS = ['pay-name', 'pp-name', 'tp-customer-name', 'rp-customer-name', 'rescind-name', 'ar-name'];
const CHAT_QF_LAST4_IDS = ['pay-lastfour', 'pp-lastfour', 'tp-last4', 'rp-last4'];
const CHAT_QF_AMOUNT_IDS = ['pay-amount', 'quote-amount', 'pp-pif-amount', 'tp-amount', 'rp-amount', 'rescind-amount'];
const CHAT_QF_PENDING_AMOUNT_IDS = ['pp-pending-amount', 'quote-pending-amount'];
const CHAT_QF_PAY_DATE_IDS = ['pay-date', 'pp-debit-date', 'tp-payment-date', 'rp-new-date', 'rescind-debit-date', 'quote-date'];
const CHAT_QF_AUTH_DATE_IDS = ['pay-authdate', 'pp-auth-date', 'tp-auth-date', 'rp-auth-date', 'rescind-auth-date', 'ar-date'];

const CHAT_QF_FIELD_GROUPS = [
  { key: 'name', qfId: 'qf-name', ids: CHAT_QF_NAME_IDS, isDate: false, isCurrency: false },
  { key: 'last4', qfId: 'qf-last4', ids: CHAT_QF_LAST4_IDS, isDate: false, isCurrency: false },
  { key: 'amount', qfId: 'qf-amount', ids: CHAT_QF_AMOUNT_IDS, isDate: false, isCurrency: true },
  { key: 'pendingAmount', qfId: 'qf-pending-amount', ids: CHAT_QF_PENDING_AMOUNT_IDS, isDate: false, isCurrency: true },
  { key: 'payDate', qfId: 'qf-pay-date', ids: CHAT_QF_PAY_DATE_IDS, isDate: true, isCurrency: false },
  { key: 'authDate', qfId: 'qf-auth-date', ids: CHAT_QF_AUTH_DATE_IDS, isDate: true, isCurrency: false },
];

let activeChatQuickFillState = null;
let isSyncingChatSlotField = false;

function setChatQuickFillFieldValue(id, value, { isDate = false, dispatch = true } = {}) {
  const node = $(id);
  if (!node) return;
  if (isDate && typeof setDateInputValue === 'function') {
    setDateInputValue(node, value, { preserveRaw: true });
  } else {
    node.value = value;
  }
  if (!dispatch) return;
  try {
    if (typeof Event === 'function' && typeof node.dispatchEvent === 'function') {
      node.dispatchEvent(new Event('input', { bubbles: true }));
    }
  } catch {
    // Ignore mock DOM dispatch limitations
  }
}

function syncChatSlotCustomerField(fieldKey, rawValue, sourceId = '') {
  if (isRestoringChatSlot || isSyncingChatSlotField) return;
  const group = CHAT_QF_FIELD_GROUPS.find(g => g.key === fieldKey);
  if (!group) return;
  isSyncingChatSlotField = true;
  try {
    const prev = activeChatQuickFillState || { name: '', last4: '', amount: '', pendingAmount: '', payDate: '', authDate: '' };
    let normalized = String(rawValue ?? '');
    if (fieldKey === 'name') {
      normalized = normalized.trim();
    } else if (fieldKey === 'last4') {
      normalized = normalized.replace(/\D/g, '').slice(0, 4);
    } else if (group.isCurrency) {
      normalized = normalizeQuickFillCurrency(normalized);
    } else {
      normalized = normalized.trim();
    }
    const nextState = { ...prev, [fieldKey]: normalized };
    const hasAny = Boolean(
      nextState.name || nextState.last4 || nextState.amount ||
      nextState.pendingAmount || nextState.payDate || nextState.authDate
    );
    activeChatQuickFillState = hasAny ? nextState : null;

    const qfNode = $(group.qfId);
    if (qfNode && group.qfId !== sourceId) {
      qfNode.value = group.isCurrency ? (normalized || '$') : normalized;
    }

    const domVal = group.isCurrency ? (normalized || '$') : normalized;
    for (const id of group.ids) {
      if (id === sourceId) continue;
      setChatQuickFillFieldValue(id, domVal, { isDate: group.isDate, dispatch: false });
    }
    if (fieldKey === 'pendingAmount' && normalized && $('quote-pending')) {
      $('quote-pending').value = 'Y';
    }
    if (fieldKey === 'payDate' && normalized) {
      manualPayDateSelected = true;
    }
    syncChatQuickFillUi();
    runChatQuickFillUpdaters();
  } finally {
    isSyncingChatSlotField = false;
  }
}

function normalizeQuickFillCurrency(raw) {
  const cleaned = String(raw ?? '').replace(/[^0-9.]/g, '').trim();
  return cleaned ? `$${cleaned}` : '';
}

function syncChatQuickFillUi() {
  const hasAny = Boolean(
    activeChatQuickFillState && (
      activeChatQuickFillState.name ||
      activeChatQuickFillState.last4 ||
      activeChatQuickFillState.amount ||
      activeChatQuickFillState.pendingAmount ||
      activeChatQuickFillState.payDate ||
      activeChatQuickFillState.authDate
    )
  );
  const triggerBtn = $('chat-quickfill-btn');
  if (triggerBtn) triggerBtn.classList?.toggle?.('is-populated', hasAny);
  const clearInline = $('chat-quickfill-clear-inline');
  if (clearInline) clearInline.hidden = !hasAny;
}

function runChatQuickFillUpdaters() {
  if (typeof updateResponses === 'function') updateResponses();
  if (typeof updatePendingPif === 'function') updatePendingPif();
  if (typeof updateTakePayment === 'function') updateTakePayment();
  if (typeof updateReschedulePayment === 'function') updateReschedulePayment();
  if (typeof updateRescind === 'function') updateRescind();
  if (typeof updateAchReinstatement === 'function') updateAchReinstatement();
  if (typeof saveActiveChatSlot === 'function') saveActiveChatSlot();
}

function openChatQuickFillModal() {
  const modal = $('chat-quickfill-modal');
  if (!modal) return;
  const st = activeChatQuickFillState || {};
  if ($('qf-name')) $('qf-name').value = st.name || '';
  if ($('qf-last4')) $('qf-last4').value = st.last4 || '';
  if ($('qf-amount')) $('qf-amount').value = st.amount || '$';
  if ($('qf-pending-amount')) $('qf-pending-amount').value = st.pendingAmount || '$';
  if ($('qf-pay-date')) $('qf-pay-date').value = st.payDate || '';
  if ($('qf-auth-date')) $('qf-auth-date').value = st.authDate || '';
  modal.hidden = false;
  $('qf-name')?.focus?.();
}

function closeChatQuickFillModal() {
  const modal = $('chat-quickfill-modal');
  if (modal) modal.hidden = true;
}

function applyChatQuickFill(explicitValues = null) {
  const src = explicitValues && typeof explicitValues === 'object' ? explicitValues : {
    name: $('qf-name')?.value || '',
    last4: $('qf-last4')?.value || '',
    amount: $('qf-amount')?.value || '',
    pendingAmount: $('qf-pending-amount')?.value || '',
    payDate: $('qf-pay-date')?.value || '',
    authDate: $('qf-auth-date')?.value || '',
  };

  const name = String(src.name || '').trim();
  const last4 = String(src.last4 || '').replace(/\D/g, '').slice(0, 4);
  const amount = normalizeQuickFillCurrency(src.amount);
  const pendingAmount = normalizeQuickFillCurrency(src.pendingAmount);
  const payDate = String(src.payDate || '').trim();
  const authDate = String(src.authDate || '').trim();

  if (explicitValues) {
    if ($('qf-name')) $('qf-name').value = name;
    if ($('qf-last4')) $('qf-last4').value = last4;
    if ($('qf-amount')) $('qf-amount').value = amount || '$';
    if ($('qf-pending-amount')) $('qf-pending-amount').value = pendingAmount || '$';
    if ($('qf-pay-date')) $('qf-pay-date').value = payDate;
    if ($('qf-auth-date')) $('qf-auth-date').value = authDate;
  }

  isSyncingChatSlotField = true;
  try {
    if (name) {
      for (const id of CHAT_QF_NAME_IDS) setChatQuickFillFieldValue(id, name);
    }
    if (last4) {
      for (const id of CHAT_QF_LAST4_IDS) setChatQuickFillFieldValue(id, last4);
    }
    if (amount) {
      for (const id of CHAT_QF_AMOUNT_IDS) setChatQuickFillFieldValue(id, amount);
    }
    if (pendingAmount) {
      for (const id of CHAT_QF_PENDING_AMOUNT_IDS) setChatQuickFillFieldValue(id, pendingAmount);
      if ($('quote-pending')) $('quote-pending').value = 'Y';
    }
    if (payDate) {
      manualPayDateSelected = true;
      for (const id of CHAT_QF_PAY_DATE_IDS) setChatQuickFillFieldValue(id, payDate, { isDate: true });
    }
    if (authDate) {
      for (const id of CHAT_QF_AUTH_DATE_IDS) setChatQuickFillFieldValue(id, authDate, { isDate: true });
    }
  } finally {
    isSyncingChatSlotField = false;
  }

  activeChatQuickFillState = { name, last4, amount, pendingAmount, payDate, authDate };
  syncChatQuickFillUi();
  runChatQuickFillUpdaters();
  closeChatQuickFillModal();
  return activeChatQuickFillState;
}

function clearChatQuickFill() {
  if ($('qf-name')) $('qf-name').value = '';
  if ($('qf-last4')) $('qf-last4').value = '';
  if ($('qf-amount')) $('qf-amount').value = '$';
  if ($('qf-pending-amount')) $('qf-pending-amount').value = '$';
  if ($('qf-pay-date')) $('qf-pay-date').value = '';
  if ($('qf-auth-date')) $('qf-auth-date').value = '';

  isSyncingChatSlotField = true;
  try {
    for (const id of CHAT_QF_NAME_IDS) setChatQuickFillFieldValue(id, '');
    for (const id of CHAT_QF_LAST4_IDS) setChatQuickFillFieldValue(id, '');
    for (const id of CHAT_QF_AMOUNT_IDS) setChatQuickFillFieldValue(id, '$');
    for (const id of CHAT_QF_PENDING_AMOUNT_IDS) setChatQuickFillFieldValue(id, '$');
    for (const id of CHAT_QF_PAY_DATE_IDS) setChatQuickFillFieldValue(id, '', { isDate: true });
    for (const id of CHAT_QF_AUTH_DATE_IDS) setChatQuickFillFieldValue(id, '', { isDate: true });
    if ($('quote-pending')) $('quote-pending').value = 'NA';
  } finally {
    isSyncingChatSlotField = false;
  }
  manualPayDateSelected = false;

  activeChatQuickFillState = null;
  syncChatQuickFillUi();
  runChatQuickFillUpdaters();
}

for (const group of CHAT_QF_FIELD_GROUPS) {
  for (const id of group.ids) {
    const node = $(id);
    if (!node || typeof node.addEventListener !== 'function') continue;
    const onFieldSync = () => syncChatSlotCustomerField(group.key, node.value, id);
    node.addEventListener('input', onFieldSync);
    node.addEventListener('change', onFieldSync);
  }
}

if ($('chat-quickfill-btn')) {
  $('chat-quickfill-btn').addEventListener('click', openChatQuickFillModal);
}
if ($('chat-quickfill-clear-inline')) {
  $('chat-quickfill-clear-inline').addEventListener('click', clearChatQuickFill);
}
if ($('chat-quickfill-close')) {
  $('chat-quickfill-close').addEventListener('click', closeChatQuickFillModal);
}
if ($('qf-cancel-btn')) {
  $('qf-cancel-btn').addEventListener('click', closeChatQuickFillModal);
}
if ($('chat-quickfill-backdrop')) {
  $('chat-quickfill-backdrop').addEventListener('click', closeChatQuickFillModal);
}
if ($('qf-clear-btn')) {
  $('qf-clear-btn').addEventListener('click', () => {
    clearChatQuickFill();
    $('qf-name')?.focus?.();
  });
}
if ($('chat-quickfill-form')) {
  $('chat-quickfill-form').addEventListener('submit', e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    applyChatQuickFill();
  });
}

filterChatCannedScripts({ preserveActive: true });

for (const id of ['quote-amount', 'quote-date', 'quote-pending-amount', 'quote-pending-date', 'quote-decision', 'quote-pending', 'pay-name', 'pay-amount', 'pay-date', 'pay-authdate', 'pay-lastfour']) {
  if ($(id)) {
    $(id).addEventListener('input', updateResponses);
    if (id === 'quote-pending') $(id).addEventListener('change', updateResponses);
  }
}

const payFeeCalc = JPPaymentUtils.createPifFeeCalculatorController({
  getEl: $,
  ids: {
    pifInput: 'pay-amount',
    epicInput: 'pay-epicamount',
    origInterestInput: 'pay-originterest',
    diffBadge: 'pay-diff-badge',
    diffFormula: 'pay-diff-calc-formula',
    diffNote: 'pay-diff-calc-note',
    calcFeeJump: 'pay-calc-fee-jump',
    adjBox: 'pay-interest-adj-box',
    procDiff: 'pay-adj-proc-diff',
    adjInterestVal: 'pay-adj-interest-val',
    adjInterestBadge: 'pay-adj-interest-badge',
    redGuidanceBox: 'pay-adj-red-guidance-box',
    guidanceAmountVal: 'pay-adj-guidance-amount-val',
    redFee: 'pay-adj-red-fee',
    redDiff: 'pay-adj-red-diff',
    notationCode: 'pay-adj-notation-code',
    notationStatus: 'pay-adj-notation-status',
    applyBtn: 'pay-adj-apply-btn',
    applyLabel: 'pay-adj-apply-label',
    copyFeeBtn: 'pay-copy-fee-notation',
    copyFeeLabel: 'pay-copy-fee-label',
    copyAdjFeeBtn: 'pay-copy-adj-fee-btn',
    copyAdjFeeLabel: 'pay-copy-adj-fee-label',
    copyAdjFeeDirectBtn: 'pay-copy-adj-fee-direct-btn',
    copyAdjDirectLabel: 'pay-copy-adj-direct-label',
    clearBtn: 'pay-adj-clear-btn',
  },
  diffBadgeSign: 'plus-prefix',
  formatAdjBadge: (_adjResult, diffCents, diffNonZero) =>
    (diffNonZero ? `Action Needed • ${formatCurrency(Math.abs(diffCents))}` : 'Optional • $0.00'),
  invalidNotationDisplay: 'dash',
  appliedLabel: 'Confirmed (Applied)',
  appliedBtnClass: 'adj-applied',
  hideClearWhenEmpty: false,
  autoOpenCondition: 'nonzero',
  isRestoring: () => isRestoringChatSlot,
  onStateChange: () => updatePayoffNotation(),
});

function updatePayoffFeeCalculator() {
  const res = payFeeCalc.update();
  if (typeof syncChatFormDrawers === 'function') syncChatFormDrawers();
  return res;
}

async function copyPayAdjustedFeeAmount() {
  return payFeeCalc.copyAdjustedFee();
}

// --- Pay in Full EpicLoan notation, generated live from the Pay Off Script inputs ---
// Reuses the Pay Off Script amount, authorization date, and ACH debit date; only the
// notation fields that have no Pay Off Script equivalent are collected separately.
function updatePayoffNotation() {
  updatePayoffFeeCalculator();

  const reqDate = $('pay-authdate')?.value;
  const procDate = $('pay-date')?.value;
  const reqIso = normalizeFlexibleDateToIso(reqDate);
  const procIso = normalizeFlexibleDateToIso(procDate);
  const amount = $('pay-amount')?.value;
  const method = $('pay-method')?.value || '';
  const dcDispute = $('pay-dc-dispute')?.value || 'NA';
  const achPolicy = $('pay-ach-policy')?.value || 'NA';
  if ($('pay-debit-checks-wrap')) $('pay-debit-checks-wrap').hidden = false;
  const disclosure = $('pay-disclosure')?.value || '';
  const authEmail = $('pay-authemail')?.value || '';

  const reqValid = Boolean(reqIso);
  const procValid = Boolean(procIso);

  const missing = [];
  if (!reqValid) missing.push('authorization date');
  if (!procValid) missing.push('ACH debit date');
  if (!responseAmount(amount)) missing.push('valid amount');
  if (!method) missing.push('payment method');
  if (!['Y', 'N', 'NA'].includes(dcDispute)) missing.push('DC Dispute Flag validation (Y, N, or NA)');
  if (!['Y', 'N', 'NA'].includes(achPolicy)) missing.push('ACH Policy review (Y, N, or NA)');
  if (disclosure !== 'Y' && disclosure !== 'N') missing.push('payment disclosure read (Yes or No)');
  if (authEmail !== 'Y' && authEmail !== 'N') missing.push('payment authorization email sent (Yes or No)');
  if (reqValid && procValid && reqIso > procIso) missing.push('ACH debit date on or after the authorization date');

  const rawNotation = missing.length ? '' : generatePifNote({
    requestDate: reqDate,
    processDate: procDate,
    pifAmount: amount,
    paymentMethod: method,
    dcDisputeValidated: dcDispute,
    achPolicyReviewed: achPolicy,
    disclosureRead: disclosure,
    managedFees: payFeeCalc.getState().appliedNotation,
    pendingNotify: ($('pay-pending')?.value || '').trim() || 'NA',
    authEmailSent: authEmail
  });
  const notation = formatNotationWithTitle('PAY IN FULL', rawNotation);

  if ($('payoff-notation-output')) $('payoff-notation-output').value = notation;
  if ($('copy-payoff-notation')) $('copy-payoff-notation').disabled = !notation;
  if ($('payoff-notation-status')) {
    $('payoff-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Notation not generated. Still needed: ' + missing.join(', ') + '.';
  }

  const payNotationMissing = [
    ...(!reqValid ? [{ el: $('pay-authdate'), label: 'Authorization Date' }] : []),
    ...(!procValid || (reqValid && procValid && reqIso > procIso) ? [{ el: $('pay-date'), label: 'ACH Debit Date' }] : []),
    ...(!responseAmount(amount) ? [{ el: $('pay-amount'), label: "Today's PIF Amount ($)" }] : []),
    ...(!method ? [{ el: $('pay-method'), label: 'Payment Method' }] : []),
    ...(!['Y', 'N', 'NA'].includes(dcDispute) ? [{ el: $('pay-dc-dispute'), label: 'Agent validated there is no DC Dispute Flag on the account' }] : []),
    ...(!['Y', 'N', 'NA'].includes(achPolicy) ? [{ el: $('pay-ach-policy'), label: 'Agent reviewed the Policy for utilizing bank account on file via ACH' }] : []),
    ...(disclosure !== 'Y' && disclosure !== 'N' ? [{ el: $('pay-disclosure'), label: 'Payment Disclosure Read' }] : []),
    ...(authEmail !== 'Y' && authEmail !== 'N' ? [{ el: $('pay-authemail'), label: 'Payment Authorization Email Sent' }] : [])
  ];
  renderBlockerBanner($('payoff-notation-blocker-banner'), payNotationMissing);
  renderChatStructuredNotation('payoff', notation, payNotationMissing);

  const payMissing = syncRequiredFieldHighlights($('pay-view'), [
    { el: $('pay-name'), label: 'Customer Full Name', valid: Boolean($('pay-name')?.value.trim()) },
    { el: $('pay-amount'), label: "Today's PIF Amount ($)", valid: Boolean(responseAmount($('pay-amount')?.value)) },
    { el: $('pay-authdate'), label: 'Authorization Date', valid: reqValid },
    { el: $('pay-date'), label: 'ACH Debit Date', valid: procValid && !(reqValid && reqIso > procIso) },
    { el: $('pay-lastfour'), label: 'Account Last 4', valid: String(method || '').toLowerCase().includes('debit') || /^\d{4}$/.test($('pay-lastfour')?.value || '') },
    { el: $('pay-phone'), label: 'Customer Care Phone', valid: Boolean(responsePhone($('pay-phone')?.value || '')) },
    { el: $('pay-method'), label: 'Payment Method', valid: Boolean(method) },
    { el: $('pay-dc-dispute'), label: 'Agent validated there is no DC Dispute Flag on the account', valid: ['Y', 'N', 'NA'].includes(dcDispute) },
    { el: $('pay-ach-policy'), label: 'Agent reviewed the Policy for utilizing bank account on file via ACH', valid: ['Y', 'N', 'NA'].includes(achPolicy) },
    { el: $('pay-disclosure'), label: 'Payment Disclosure Read', valid: disclosure === 'Y' || disclosure === 'N' },
    { el: $('pay-authemail'), label: 'Payment Authorization Email Sent', valid: authEmail === 'Y' || authEmail === 'N' }
  ]);
  syncChatFormDrawers();
  setChatViewProgress('pay-view', {
    detailsMissing: payMissing.length,
    scriptReady: Boolean(generatedPayoff),
    noteReady: Boolean(notation),
    stageBtnIds: payScriptVersion === 'v2'
      ? ['copy-pay-v2-disclosure', 'copy-pay-v2-stage2', 'copy-pay-v2-followup']
      : ['copy-question', 'copy-consent', 'copy-followup']
  });
  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

let notationCopyTimers = {};
async function copyNotationOutput(outputId, buttonId, label, tool) {
  const output = $(outputId), button = $(buttonId);
  const text = output?.value;
  if (!button || !text) return;
  let ok = true;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    output.focus();
    output.select();
    ok = !!document.execCommand('copy');
    if (!ok) alert('Selected. Press Ctrl+C to copy notation.');
  }
  globalThis.JPUsage?.trackCopy(tool, text);
  globalThis.JPWorkspaceCopyHistory?.record?.(String(tool || 'Chat Notation').toUpperCase(), text);
  button.textContent = ok ? 'Copied!' : 'Copy failed';
  clearTimeout(notationCopyTimers[buttonId]);
  notationCopyTimers[buttonId] = setTimeout(() => { if ($(buttonId)) $(buttonId).textContent = label; }, 1800);
}

if ($('copy-quote-notation')) {
  $('copy-quote-notation').onclick = () => copyNotationOutput('quote-notation-output', 'copy-quote-notation', 'Copy Notation', 'pif-quote');
}
if ($('copy-payoff-notation')) {
  $('copy-payoff-notation').onclick = () => copyNotationOutput('payoff-notation-output', 'copy-payoff-notation', 'Copy Notation', 'pay-off');
}

// ─── Loan Transfers Script & EpicLoan Notation Controller ───────────────────
function formatStage1AprPreviewHtml(plainText) {
  if (!plainText) return '';
  return escapeHtml(plainText).replace(/(Your APR is [^%]+%)/, '<span class="script-apr-highlight">$1</span>');
}

function formatLoanTransferApr(val) {
  const cleaned = String(val ?? '').trim().replace(/%+$/, '').trim();
  if (!/^\d+(?:\.\d+)?$/.test(cleaned)) return '';
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? cleaned : '';
}

function makeLoanTransferPart1({
  updateReason,
  remainingPayments,
  amountFinanced,
  regularPayment,
  firstPayDate,
  pifFirstDate,
  apr,
  termMonths
}) {
  const reason = String(updateReason || '').trim();
  const rem = String(remainingPayments || '').trim();
  const financed = responseAmount(amountFinanced);
  const reg = responseAmount(regularPayment);
  const firstDate = responseDate(firstPayDate) ? formatDateMMDDYYYY(firstPayDate) : '';
  const pif = responseAmount(pifFirstDate);
  const aprVal = formatLoanTransferApr(apr);
  const term = String(termMonths || '').trim();

  if (!reason || !/^\d+$/.test(rem) || Number(rem) <= 0 || !financed || !reg || !firstDate || !pif || !aprVal || !/^\d+$/.test(term) || Number(term) <= 0) {
    return '';
  }

  return `I am required to verbally review the terms of your loan and it is important that I have your full attention. Today we updated your ${reason} per your request. We are now issuing you a new loan for the current outstanding principal and the remaining number of payments of ${rem} installments. The amount financed is ${financed}. Your regular payment is ONLY ${reg}, and you will make your payments on your pay dates. The total payment if you were to pay this loan in full by your first payment date of ${firstDate} is ${pif}. Your APR is ${aprVal}%, and the term of the loan is ${term} months. Because this is an expensive form of credit, we encourage our customers to make additional payments towards the principal and/or pay off the loan as soon as possible to save money. To make additional payments or pay your loan in full, you must give 3 business days advance notice, or your regular payment will be drafted as scheduled. It is very important that you sign your new Loan Agreement today by 7 pm CST or the Loan Agreement will be null and void, and you will be responsible for the terms and conditions on the original Loan Agreement. Do you agree to these terms, and promise to make all of your payments on time?`;
}

function makeLoanTransferNotation({
  vbt = 'NA',
  milBkDebt,
  notMilitary,
  notBankruptcy,
  notDebtConsol,
  origStore,
  transferStore,
  transferReason,
  correctPayDates = 'NA',
  verifiedBanking = 'NA',
  termsRead,
  eSigned,
  followUpTime
}) {
  const oStore = String(origStore || '').trim();
  const tStore = String(transferStore || '').trim();
  const reason = String(transferReason || '').trim();
  const unifiedMilBkDebt = String(milBkDebt || notMilitary || notBankruptcy || notDebtConsol || '').trim();
  const mil = String(notMilitary || unifiedMilBkDebt).trim();
  const bk = String(notBankruptcy || unifiedMilBkDebt).trim();
  const dc = String(notDebtConsol || unifiedMilBkDebt).trim();
  const terms = String(termsRead || '').trim();
  const signed = String(eSigned || '').trim();
  const fup = String(followUpTime || '').trim();

  if (!oStore || !tStore || !reason || !mil || !bk || !dc || !terms || !signed || !fup) {
    return '';
  }

  const body = [
    `VBT (if applicable): ${vbt || 'NA'}`,
    `Verified not Military (if applicable): ${mil}`,
    `Verified not in Bankruptcy (if applicable): ${bk}`,
    `Verified not in Debt Consolidation (if applicable): ${dc}`,
    `Original Store #: ${oStore}`,
    `Transfer Store #: ${tStore}`,
    `Reason for Loan Transfer: ${reason}`,
    `Verified Correct Pay Dates (if applicable): ${correctPayDates || 'NA'}`,
    `Verified Banking ABA / Account Numbers (if applicable): ${verifiedBanking || 'NA'}`,
    `Terms & Conditions Read: ${terms}`,
    `E-Signed by Customer: ${signed}`,
    `Follow up Time Set To: ${fup}`
  ].join('\n');

  return formatNotationWithTitle('LOAN TRANSFER', body);
}

function populateLoanTransferStores() {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  for (const id of ['lt-orig-store', 'lt-transfer-store']) {
    const sel = $(id);
    if (!sel || typeof sel.appendChild !== 'function') continue;
    if (sel.options && sel.options.length > 1) continue;
    for (let i = 1; i <= 74; i += 1) {
      const opt = document.createElement('option');
      opt.value = String(i);
      opt.textContent = String(i);
      sel.appendChild(opt);
    }
  }
}
populateLoanTransferStores();

for (const id of ['lt-amount-financed', 'lt-regular-payment', 'lt-pif-first-date']) {
  attachCurrencyInput($(id));
}

function updateLoanTransfer() {
  const part1 = makeLoanTransferPart1({
    updateReason: $('lt-update-reason')?.value,
    remainingPayments: $('lt-remaining-payments')?.value,
    amountFinanced: $('lt-amount-financed')?.value,
    regularPayment: $('lt-regular-payment')?.value,
    firstPayDate: $('lt-first-pay-date')?.value,
    pifFirstDate: $('lt-pif-first-date')?.value,
    apr: $('lt-apr')?.value,
    termMonths: $('lt-term-months')?.value
  });

  const notation = makeLoanTransferNotation({
    vbt: $('lt-vbt')?.value || 'NA',
    milBkDebt: $('lt-mil-bk-debt')?.value,
    origStore: $('lt-orig-store')?.value,
    transferStore: $('lt-transfer-store')?.value,
    transferReason: $('lt-transfer-reason')?.value,
    correctPayDates: $('lt-correct-paydates')?.value || 'NA',
    verifiedBanking: $('lt-verified-banking')?.value || 'NA',
    termsRead: $('lt-terms-read')?.value,
    eSigned: $('lt-esigned')?.value,
    followUpTime: $('lt-followup-time')?.value
  });

  if ($('lt-part1-text')) {
    if (part1) {
      $('lt-part1-text').innerHTML = formatStage1AprPreviewHtml(part1);
      if ($('lt-part1-text').dataset) $('lt-part1-text').dataset.plainText = part1;
    } else {
      $('lt-part1-text').textContent = 'Complete Group A details on the left to generate the Terms & Conditions Part 1 script.';
      if ($('lt-part1-text').dataset) delete $('lt-part1-text').dataset.plainText;
    }
  }
  if ($('copy-lt-part1')) $('copy-lt-part1').disabled = !part1;

  if ($('lt-notation-output')) $('lt-notation-output').value = notation;
  if ($('copy-lt-notation')) $('copy-lt-notation').disabled = !notation;
  if ($('lt-notation-status')) {
    $('lt-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Complete Group B required fields on the left to generate the notation.';
  }

  const groupAFields = [
    { el: $('lt-update-reason'), label: 'Update Reason', valid: Boolean($('lt-update-reason')?.value) },
    { el: $('lt-remaining-payments'), label: '# of Remaining Payments', valid: /^\d+$/.test($('lt-remaining-payments')?.value?.trim() || '') && Number($('lt-remaining-payments')?.value) > 0 },
    { el: $('lt-amount-financed'), label: 'Amount Financed ($)', valid: Boolean(responseAmount($('lt-amount-financed')?.value)) },
    { el: $('lt-regular-payment'), label: 'Regular Payment Amount ($)', valid: Boolean(responseAmount($('lt-regular-payment')?.value)) },
    { el: $('lt-first-pay-date'), label: 'First Payment Date', valid: Boolean(responseDate($('lt-first-pay-date')?.value)) },
    { el: $('lt-pif-first-date'), label: 'PIF on First Payment Date ($)', valid: Boolean(responseAmount($('lt-pif-first-date')?.value)) },
    { el: $('lt-apr'), label: 'APR (%)', valid: Boolean(formatLoanTransferApr($('lt-apr')?.value)) },
    { el: $('lt-term-months'), label: 'Term of Loan (Months)', valid: /^\d+$/.test($('lt-term-months')?.value?.trim() || '') && Number($('lt-term-months')?.value) > 0 }
  ];
  const groupBFields = [
    { el: $('lt-orig-store'), label: 'Original Store #', valid: Boolean($('lt-orig-store')?.value) },
    { el: $('lt-transfer-store'), label: 'Transfer Store #', valid: Boolean($('lt-transfer-store')?.value) },
    { el: $('lt-transfer-reason'), label: 'Reason for Loan Transfer', valid: Boolean($('lt-transfer-reason')?.value?.trim()) },
    { el: $('lt-mil-bk-debt'), label: 'Verified Not Military / Bankruptcy / Debt Consolidation', valid: Boolean($('lt-mil-bk-debt')?.value) },
    { el: $('lt-terms-read'), label: 'Terms & Conditions Read', valid: Boolean($('lt-terms-read')?.value) },
    { el: $('lt-esigned'), label: 'E-Signed by Customer', valid: Boolean($('lt-esigned')?.value) },
    { el: $('lt-followup-time'), label: 'Follow up Time Set To', valid: Boolean($('lt-followup-time')?.value) }
  ];

  const allMissing = syncRequiredFieldHighlights($('loan-transfer-view'), [...groupAFields, ...groupBFields]);
  const groupAElSet = new Set(groupAFields.map(f => f.el));
  const ltNoteMissing = allMissing.filter(m => !groupAElSet.has(m.el));
  renderBlockerBanner($('lt-part1-blocker-banner'), allMissing.filter(m => groupAElSet.has(m.el)));
  renderBlockerBanner($('lt-notation-blocker-banner'), ltNoteMissing);
  renderChatStructuredNotation('lt', notation, ltNoteMissing);
  setChatViewProgress('loan-transfer-view', {
    detailsMissing: allMissing.length,
    scriptReady: Boolean(part1),
    noteReady: Boolean(notation),
    stageBtnIds: ['copy-lt-part1', 'copy-lt-part2']
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

for (const id of [
  'lt-update-reason', 'lt-remaining-payments', 'lt-amount-financed', 'lt-regular-payment',
  'lt-first-pay-date', 'lt-pif-first-date', 'lt-apr', 'lt-term-months',
  'lt-orig-store', 'lt-transfer-store', 'lt-transfer-reason', 'lt-vbt',
  'lt-mil-bk-debt', 'lt-correct-paydates', 'lt-verified-banking',
  'lt-terms-read', 'lt-esigned', 'lt-followup-time'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateLoanTransfer);
    $(id).addEventListener('change', updateLoanTransfer);
  }
}

for (const [btnId, textId, defaultLabel] of [
  ['copy-lt-part1', 'lt-part1-text', 'Copy Part 1'],
  ['copy-lt-part2', 'lt-part2-text', 'Copy Part 2']
]) {
  if ($(btnId)) {
    $(btnId).onclick = async () => {
      const el = $(textId);
      const text = el?.dataset?.plainText || el?.textContent?.trim();
      if (!text) return;
      try { await navigator.clipboard.writeText(text); } catch { }
      markChatStageCopied(btnId);
      $(btnId).textContent = 'Copied!';
      setTimeout(() => { if ($(btnId)) $(btnId).textContent = defaultLabel; }, 1600);
    };
  }
}
if ($('copy-lt-notation')) {
  $('copy-lt-notation').onclick = () => copyNotationOutput('lt-notation-output', 'copy-lt-notation', 'Copy Notation', 'loan-transfer');
}

// ─── Loan Originations Script & EpicLoan Notation Controller ────────────────
function makeLoanOriginationPart1({
  amountFinanced,
  regularPayment,
  firstPayDate,
  pifFirstDate,
  apr,
  termMonths
}) {
  const financed = responseAmount(amountFinanced);
  const reg = responseAmount(regularPayment);
  const firstDate = responseDate(firstPayDate) ? formatDateMMDDYYYY(firstPayDate) : '';
  const pif = responseAmount(pifFirstDate);
  const aprVal = formatLoanTransferApr(apr);
  const term = String(termMonths || '').trim();

  if (!financed || !reg || !firstDate || !pif || !aprVal || !/^\d+$/.test(term) || Number(term) <= 0) {
    return '';
  }

  return `I am required to verbally review the terms of your loan and it is important that I have your full attention. The amount financed is ${financed}. Your regular payment is ONLY ${reg}, and you will make your payments on your pay dates. The total payment if you were to pay this loan in full by your first payment date of ${firstDate} is ${pif}. Your APR is ${aprVal}%, and the term of the loan is ${term} months. Because this is an expensive form of credit, we encourage our customers to make additional payments towards the principal and/or pay off the loan as soon as possible to save money. To make additional payments or pay your loan in full, you must give 3 business days advance notice, or your regular payment will be drafted as scheduled. Do you agree to these terms, and promise to make all of your payments on time?`;
}

function makeLoanOriginationNotation({
  qualAmount,
  acceptedAmount,
  termsRead,
  eSigned,
  followUpTime
}) {
  const qual = responseAmount(qualAmount);
  const accepted = responseAmount(acceptedAmount);
  const terms = String(termsRead || '').trim();
  const signed = String(eSigned || '').trim();
  const fup = String(followUpTime || '').trim();

  if (!qual || !accepted || !terms || !signed || !fup) {
    return '';
  }

  const body = [
    `Qualification Amount: ${qual}`,
    `Accepted Amount: ${accepted}`,
    `Terms & Conditions Read: ${terms}`,
    `E-Signed by Customer: ${signed}`,
    `Follow up Time Set to: ${fup}`
  ].join('\n');

  return formatNotationWithTitle('LOAN ORIGINATION', body);
}

for (const id of ['lo-amount-financed', 'lo-regular-payment', 'lo-pif-first-date', 'lo-qual-amount', 'lo-accepted-amount']) {
  attachCurrencyInput($(id));
}

function updateLoanOrigination() {
  const part1 = makeLoanOriginationPart1({
    amountFinanced: $('lo-amount-financed')?.value,
    regularPayment: $('lo-regular-payment')?.value,
    firstPayDate: $('lo-first-pay-date')?.value,
    pifFirstDate: $('lo-pif-first-date')?.value,
    apr: $('lo-apr')?.value,
    termMonths: $('lo-term-months')?.value
  });

  const notation = makeLoanOriginationNotation({
    qualAmount: $('lo-qual-amount')?.value,
    acceptedAmount: $('lo-accepted-amount')?.value,
    termsRead: $('lo-terms-read')?.value,
    eSigned: $('lo-esigned')?.value,
    followUpTime: $('lo-followup-time')?.value
  });

  if ($('lo-part1-text')) {
    if (part1) {
      $('lo-part1-text').innerHTML = formatStage1AprPreviewHtml(part1);
      if ($('lo-part1-text').dataset) $('lo-part1-text').dataset.plainText = part1;
    } else {
      $('lo-part1-text').textContent = 'Complete Group A details on the left to generate the Terms & Conditions Part 1 script.';
      if ($('lo-part1-text').dataset) delete $('lo-part1-text').dataset.plainText;
    }
  }
  if ($('copy-lo-part1')) $('copy-lo-part1').disabled = !part1;

  if ($('lo-notation-output')) $('lo-notation-output').value = notation;
  if ($('copy-lo-notation')) $('copy-lo-notation').disabled = !notation;
  if ($('lo-notation-status')) {
    $('lo-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Complete Group B required fields on the left to generate the notation.';
  }

  const groupAFields = [
    { el: $('lo-amount-financed'), label: 'Amount Financed ($)', valid: Boolean(responseAmount($('lo-amount-financed')?.value)) },
    { el: $('lo-regular-payment'), label: 'Regular Payment Amount ($)', valid: Boolean(responseAmount($('lo-regular-payment')?.value)) },
    { el: $('lo-first-pay-date'), label: 'First Payment Date', valid: Boolean(responseDate($('lo-first-pay-date')?.value)) },
    { el: $('lo-pif-first-date'), label: 'PIF on First Payment Date ($)', valid: Boolean(responseAmount($('lo-pif-first-date')?.value)) },
    { el: $('lo-apr'), label: 'APR (%)', valid: Boolean(formatLoanTransferApr($('lo-apr')?.value)) },
    { el: $('lo-term-months'), label: 'Term of Loan (Months)', valid: /^\d+$/.test($('lo-term-months')?.value?.trim() || '') && Number($('lo-term-months')?.value) > 0 }
  ];
  const groupBFields = [
    { el: $('lo-qual-amount'), label: 'Qualification Amount ($)', valid: Boolean(responseAmount($('lo-qual-amount')?.value)) },
    { el: $('lo-accepted-amount'), label: 'Accepted Amount ($)', valid: Boolean(responseAmount($('lo-accepted-amount')?.value)) },
    { el: $('lo-terms-read'), label: 'Terms & Conditions Read', valid: Boolean($('lo-terms-read')?.value) },
    { el: $('lo-esigned'), label: 'E-Signed by Customer', valid: Boolean($('lo-esigned')?.value) },
    { el: $('lo-followup-time'), label: 'Follow up Time Set to', valid: Boolean($('lo-followup-time')?.value) }
  ];

  const allMissing = syncRequiredFieldHighlights($('loan-origination-view'), [...groupAFields, ...groupBFields]);
  const groupAElSet = new Set(groupAFields.map(f => f.el));
  const loNoteMissing = allMissing.filter(m => !groupAElSet.has(m.el));
  renderBlockerBanner($('lo-part1-blocker-banner'), allMissing.filter(m => groupAElSet.has(m.el)));
  renderBlockerBanner($('lo-notation-blocker-banner'), loNoteMissing);
  renderChatStructuredNotation('lo', notation, loNoteMissing);
  setChatViewProgress('loan-origination-view', {
    detailsMissing: allMissing.length,
    scriptReady: Boolean(part1),
    noteReady: Boolean(notation),
    stageBtnIds: ['copy-lo-part1', 'copy-lo-part2']
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

for (const id of [
  'lo-amount-financed', 'lo-regular-payment', 'lo-first-pay-date', 'lo-pif-first-date',
  'lo-apr', 'lo-term-months', 'lo-qual-amount', 'lo-accepted-amount',
  'lo-terms-read', 'lo-esigned', 'lo-followup-time'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateLoanOrigination);
    $(id).addEventListener('change', updateLoanOrigination);
  }
}

for (const [btnId, textId, defaultLabel] of [
  ['copy-lo-part1', 'lo-part1-text', 'Copy Part 1'],
  ['copy-lo-part2', 'lo-part2-text', 'Copy Part 2']
]) {
  if ($(btnId)) {
    $(btnId).onclick = async () => {
      const el = $(textId);
      const text = el?.dataset?.plainText || el?.textContent?.trim();
      if (!text) return;
      try { await navigator.clipboard.writeText(text); } catch { }
      markChatStageCopied(btnId);
      $(btnId).textContent = 'Copied!';
      setTimeout(() => { if ($(btnId)) $(btnId).textContent = defaultLabel; }, 1600);
    };
  }
}
if ($('copy-lo-notation')) {
  $('copy-lo-notation').onclick = () => copyNotationOutput('lo-notation-output', 'copy-lo-notation', 'Copy Notation', 'loan-origination');
}

// ─── Rescind Payment Disclosure Script & EpicLoan Notation Controller ────────
function formatRescindCustomerName(salutation, name) {
  const cleanName = String(name || '').trim().replace(/\s+/g, ' ');
  if (!cleanName) return '';
  const cleanSal = String(salutation || '').trim();
  return cleanSal ? `${cleanSal} ${cleanName}` : cleanName;
}

function makeRescindScript({
  salutation = '',
  customerName,
  amount,
  debitDate,
  authDate,
  dbaName,
  dbaPhone
}) {
  const fullCustomer = formatRescindCustomerName(salutation, customerName);
  const money = responseAmount(amount);
  const debitFormatted = responseDate(debitDate) ? formatDateMMDDYYYY(debitDate) : '';
  const authFormatted = responseDate(authDate) ? formatDateMMDDYYYY(authDate) : '';
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  const phone = resolveBrandPhone(dba, dbaPhone);

  if (!fullCustomer || !money || !debitFormatted || !authFormatted) return '';

  return [
    `${fullCustomer}, you are within the cancellation period of your loan, no interest will be applied. We will request to have the principal loan amount withdrawn within the next 3-business days. Please leave the funds available in your account. Upon receiving the retrieved funds, this account will be closed.`,
    `ACH Payment Disclosure: You ${fullCustomer} have agreed to make a payment to ${dba} in the amount of ${money} on ${debitFormatted} via ACH using the bank account on file. You are authorizing this transaction on ${authFormatted}. Do you agree to this payment? (say yes) If you have any additional questions, please contact our customer care team at ${phone}.`
  ].join('\n\n');
}

function makeRescindNotation({
  reason,
  fundingReceived = 'Y',
  disclosureRead = 'Y',
  authEmailSent = 'Y'
}) {
  const cleanReason = String(reason || '').trim();
  const funding = String(fundingReceived || '').trim();
  const disc = String(disclosureRead || '').trim();
  const email = String(authEmailSent || '').trim();
  if (!cleanReason || !funding || !disc || !email) return '';

  const body = [
    'Customer Requested to Cancel Loan',
    `Reason for Rescind (if able to obtain): ${cleanReason}`,
    `Confirmed Funding was Received: ${funding}`,
    `RESCIND DISCLOSURE READ: ${disc}`,
    `PAYMENT AUTHORIZATION EMAIL SENT: ${email}`
  ].join('\n');

  return formatNotationWithTitle('RESCIND PROCESSED', body);
}

function initRescindDefaults() {
  const usToday = getUsBusinessToday();
  const nextBiz = getNextBusinessDay(usToday);
  const activeBrand = $('pay-brand')?.value || payoffBrands[0];
  const activePhone = resolveBrandPhone(activeBrand);
  if ($('rescind-auth-date') && !$('rescind-auth-date').value) setDateInputValue($('rescind-auth-date'), usToday);
  if ($('rescind-debit-date') && !$('rescind-debit-date').value) setDateInputValue($('rescind-debit-date'), nextBiz);
  if ($('rescind-dba') && !$('rescind-dba').value) $('rescind-dba').value = activeBrand;
  if ($('rescind-phone') && !$('rescind-phone').value) $('rescind-phone').value = activePhone;
  if ($('rescind-funding-received') && !$('rescind-funding-received').value) $('rescind-funding-received').value = 'Y';
  if ($('rescind-disclosure-read') && !$('rescind-disclosure-read').value) $('rescind-disclosure-read').value = 'Y';
  if ($('rescind-auth-email') && !$('rescind-auth-email').value) $('rescind-auth-email').value = 'Y';
}
initRescindDefaults();

attachCurrencyInput($('rescind-amount'));

function updateRescind() {
  const script = makeRescindScript({
    salutation: $('rescind-salutation')?.value,
    customerName: $('rescind-name')?.value,
    amount: $('rescind-amount')?.value,
    debitDate: $('rescind-debit-date')?.value,
    authDate: $('rescind-auth-date')?.value,
    dbaName: $('rescind-dba')?.value,
    dbaPhone: $('rescind-phone')?.value
  });

  const notation = makeRescindNotation({
    reason: $('rescind-reason')?.value,
    fundingReceived: $('rescind-funding-received')?.value || 'Y',
    disclosureRead: $('rescind-disclosure-read')?.value || 'Y',
    authEmailSent: $('rescind-auth-email')?.value || 'Y'
  });

  if ($('rescind-script-text')) {
    $('rescind-script-text').textContent = script || 'Complete Customer Name, Principal Payment Amount, ACH Debit Date, and Authorization Date on the left to generate the Rescind Payment Disclosure.';
  }
  if ($('copy-rescind-script')) $('copy-rescind-script').disabled = !script;

  if ($('rescind-notation-output')) $('rescind-notation-output').value = notation;
  if ($('copy-rescind-notation')) $('copy-rescind-notation').disabled = !notation;
  if ($('rescind-notation-status')) {
    $('rescind-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Enter Reason for Rescind on the left to unlock the notation.';
  }

  const scriptFields = [
    { el: $('rescind-name'), label: 'Customer Name', valid: Boolean($('rescind-name')?.value?.trim()) },
    { el: $('rescind-amount'), label: 'Principal Payment Amount ($)', valid: Boolean(responseAmount($('rescind-amount')?.value)) },
    { el: $('rescind-debit-date'), label: 'ACH Debit Date', valid: Boolean(responseDate($('rescind-debit-date')?.value)) },
    { el: $('rescind-auth-date'), label: "Authorization Date (Today's Date)", valid: Boolean(responseDate($('rescind-auth-date')?.value)) }
  ];
  const notationFields = [
    { el: $('rescind-reason'), label: 'Reason for Rescind (if able to obtain)', valid: Boolean($('rescind-reason')?.value?.trim()) },
    { el: $('rescind-funding-received'), label: 'Confirmed Funding was Received', valid: Boolean($('rescind-funding-received')?.value) },
    { el: $('rescind-disclosure-read'), label: 'RESCIND DISCLOSURE READ', valid: Boolean($('rescind-disclosure-read')?.value) },
    { el: $('rescind-auth-email'), label: 'PAYMENT AUTHORIZATION EMAIL SENT', valid: Boolean($('rescind-auth-email')?.value) }
  ];

  const allMissing = syncRequiredFieldHighlights($('rescind-view'), [...scriptFields, ...notationFields]);
  const scriptElSet = new Set(scriptFields.map(f => f.el));
  const rescindNoteMissing = allMissing.filter(m => !scriptElSet.has(m.el));
  renderBlockerBanner($('rescind-script-blocker-banner'), allMissing.filter(m => scriptElSet.has(m.el)));
  renderBlockerBanner($('rescind-notation-blocker-banner'), rescindNoteMissing);
  renderChatStructuredNotation('rescind', notation, rescindNoteMissing);
  setChatViewProgress('rescind-view', {
    detailsMissing: allMissing.length,
    scriptReady: Boolean(script),
    noteReady: Boolean(notation),
    stageBtnIds: ['copy-rescind-script']
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

for (const id of [
  'rescind-salutation', 'rescind-name', 'rescind-amount', 'rescind-debit-date',
  'rescind-auth-date', 'rescind-dba', 'rescind-phone', 'rescind-reason',
  'rescind-funding-received', 'rescind-disclosure-read', 'rescind-auth-email'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateRescind);
    $(id).addEventListener('change', updateRescind);
  }
}

if ($('copy-rescind-script')) {
  $('copy-rescind-script').onclick = async () => {
    const text = $('rescind-script-text')?.textContent?.trim();
    if (!text) return;
    try { await navigator.clipboard.writeText(text); } catch { }
    markChatStageCopied('copy-rescind-script');
    $('copy-rescind-script').textContent = 'Copied!';
    setTimeout(() => { if ($('copy-rescind-script')) $('copy-rescind-script').textContent = 'Copy Disclosure'; }, 1600);
  };
}
if ($('copy-rescind-notation')) {
  $('copy-rescind-notation').onclick = () => copyNotationOutput('rescind-notation-output', 'copy-rescind-notation', 'Copy Notation', 'rescind');
}

// ─── ACH Reinstatement Disclosure Script & EpicLoan Notation Controller ─────
function makeAchReinstatementScript({
  salutation = '',
  customerName,
  requestDate,
  dbaName
}) {
  const fullCustomer = formatRescindCustomerName(salutation, customerName);
  const dateFormatted = responseDate(requestDate) ? formatDateMMDDYYYY(requestDate) : '';
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  if (!fullCustomer || !dateFormatted || !dba) return '';

  return `You ${fullCustomer} are authorizing ${dba} to reinstate the ACH payment method for automatic payments effective as of ${dateFormatted}. Please note, your full repayment schedule, including your payment dates and amounts will be available in your consumer loan schedule. Please confirm you are agreeing to Reinstate the ACH payment method for the duration of the loan. (wait for yes.)`;
}

function makeAchReinstatementNotation({
  requestDate,
  supervisorName,
  disclosureRead = 'Y'
}) {
  const dateFormatted = responseDate(requestDate) ? formatDateMMDDYYYY(requestDate) : '';
  const cleanSupervisor = String(supervisorName || '').trim();
  const disc = String(disclosureRead || '').trim();
  if (!dateFormatted || !cleanSupervisor || !disc) return '';

  const body = [
    `Customer requested to reinstate ACH Authorization on ${dateFormatted}`,
    `Supervisor completed the reinstatement: ${cleanSupervisor}`,
    `ACH REINSTATMENT DISCLOSURE READ: ${disc}`
  ].join('\n');

  return formatNotationWithTitle('ACH REINSTATEMENT', body);
}

function initAchReinstatementDefaults() {
  const usToday = getUsBusinessToday();
  const activeBrand = $('pay-brand')?.value || payoffBrands[0];
  if ($('ar-date') && !$('ar-date').value) setDateInputValue($('ar-date'), usToday);
  if ($('ar-dba') && !$('ar-dba').value) $('ar-dba').value = activeBrand;
  if ($('ar-disclosure-read') && !$('ar-disclosure-read').value) $('ar-disclosure-read').value = 'Y';
}
initAchReinstatementDefaults();

function updateAchReinstatement() {
  const script = makeAchReinstatementScript({
    salutation: $('ar-salutation')?.value,
    customerName: $('ar-name')?.value,
    requestDate: $('ar-date')?.value,
    dbaName: $('ar-dba')?.value
  });

  const notation = makeAchReinstatementNotation({
    requestDate: $('ar-date')?.value,
    supervisorName: $('ar-supervisor')?.value,
    disclosureRead: $('ar-disclosure-read')?.value || 'Y'
  });

  if ($('ar-script-text')) {
    $('ar-script-text').textContent = script || 'Complete Customer Name, Effective / Request Date, and DBA Name on the left to generate the ACH Reinstatement Disclosure.';
  }
  if ($('copy-ar-script')) $('copy-ar-script').disabled = !script;

  if ($('ar-notation-output')) $('ar-notation-output').value = notation;
  if ($('copy-ar-notation')) $('copy-ar-notation').disabled = !notation;
  if ($('ar-notation-status')) {
    $('ar-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Enter Supervisor Name on the left to unlock the notation.';
  }

  const scriptFields = [
    { el: $('ar-name'), label: 'Customer Name', valid: Boolean($('ar-name')?.value?.trim()) },
    { el: $('ar-date'), label: "Effective / Request Date (Today's Date)", valid: Boolean(responseDate($('ar-date')?.value)) },
    { el: $('ar-dba'), label: 'DBA Name', valid: Boolean($('ar-dba')?.value?.trim()) }
  ];
  const notationFields = [
    { el: $('ar-date'), label: "Effective / Request Date (Today's Date)", valid: Boolean(responseDate($('ar-date')?.value)) },
    { el: $('ar-supervisor'), label: 'Supervisor completed the reinstatement', valid: Boolean($('ar-supervisor')?.value?.trim()) },
    { el: $('ar-disclosure-read'), label: 'ACH REINSTATMENT DISCLOSURE READ', valid: Boolean($('ar-disclosure-read')?.value) }
  ];

  const allMissing = syncRequiredFieldHighlights($('ach-reinstatement-view'), [...scriptFields, ...notationFields]);
  const scriptElSet = new Set(scriptFields.map(f => f.el));
  const arNoteMissing = allMissing.filter(m => m.el === $('ar-supervisor') || m.el === $('ar-disclosure-read') || m.el === $('ar-date'));
  renderBlockerBanner($('ar-script-blocker-banner'), allMissing.filter(m => scriptElSet.has(m.el)));
  renderBlockerBanner($('ar-notation-blocker-banner'), arNoteMissing);
  renderChatStructuredNotation('ar', notation, arNoteMissing);
  setChatViewProgress('ach-reinstatement-view', {
    detailsMissing: allMissing.length,
    scriptReady: Boolean(script),
    noteReady: Boolean(notation),
    stageBtnIds: ['copy-ar-script']
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

for (const id of [
  'ar-salutation', 'ar-name', 'ar-date', 'ar-dba',
  'ar-supervisor', 'ar-disclosure-read'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateAchReinstatement);
    $(id).addEventListener('change', updateAchReinstatement);
  }
}

if ($('copy-ar-script')) {
  $('copy-ar-script').onclick = async () => {
    const text = $('ar-script-text')?.textContent?.trim();
    if (!text) return;
    try { await navigator.clipboard.writeText(text); } catch { }
    markChatStageCopied('copy-ar-script');
    globalThis.JPUsage?.trackCopy('ach-reinstatement');
    $('copy-ar-script').textContent = 'Copied!';
    setTimeout(() => { if ($('copy-ar-script')) $('copy-ar-script').textContent = 'Copy Disclosure'; }, 1600);
  };
}
if ($('copy-ar-notation')) {
  $('copy-ar-notation').onclick = () => copyNotationOutput('ar-notation-output', 'copy-ar-notation', 'Copy Notation', 'ach-reinstatement');
}

// ─── Top Up's Script & EpicLoan Notation Controller ──────────────────────────
let tuTotalOverridden = false;

function makeTopUpPart1({
  origPrincipal,
  topUpAmount,
  totalNewLoan,
  regularPayment,
  firstPayDate,
  pifFirstDate,
  apr,
  termMonths
}) {
  const orig = responseAmount(origPrincipal);
  const topUp = responseAmount(topUpAmount);
  const total = responseAmount(totalNewLoan);
  const reg = responseAmount(regularPayment);
  const firstDate = responseDate(firstPayDate) ? formatDateMMDDYYYY(firstPayDate) : '';
  const pif = responseAmount(pifFirstDate);
  const aprVal = formatLoanTransferApr(apr);
  const term = String(termMonths || '').trim();

  if (!orig || !topUp || !total || !reg || !firstDate || !pif || !aprVal || !/^\d+$/.test(term) || Number(term) <= 0) {
    return '';
  }

  return `I am required to verbally review the terms of your loan, and it is important that I have your full attention. Today we transferred the remaining principal balance of your previous loan in the amount of ${orig}, and you were approved for additional funds in the amount of ${topUp}. The total amount financed is ${total}. Your regular payment is ONLY ${reg}, and you will make your payments on your pay dates. The total payment if you were to pay this loan in full by your first payment date of ${firstDate} is ${pif}. Your APR is ${aprVal}%, and the term of the loan is ${term} months. Because this is an expensive form of credit, we encourage our customers to make additional payments towards the principal and/or pay off the loan as soon as possible to save money. To make additional payments or pay your loan in full, you must give 3 business days advance notice, or your regular payment will be drafted as scheduled. It is very important that you sign your new Loan Agreement today by 7 pm CST or the Loan Agreement will be null and void, and you will be responsible for the terms and conditions on the original Loan Agreement. Do you agree to these terms, and promise to make all of your payments on time?`;
}

function makeTopUpNotation({
  termsRead,
  eSigned,
  followUpTime
}) {
  const terms = String(termsRead || '').trim();
  const signed = String(eSigned || '').trim();
  const fup = String(followUpTime || '').trim();

  if (!terms || !signed || !fup) {
    return '';
  }

  const body = [
    'Customer Requested Additional Funds',
    `Terms & Conditions Read: ${terms}`,
    `E-Signed by Customer: ${signed}`,
    `Follow up Time set to: ${fup}`
  ].join('\n');

  return formatNotationWithTitle('TOP UP - Agent Portal', body);
}

for (const id of ['tu-orig-principal', 'tu-topup-amount', 'tu-total-new-loan', 'tu-regular-payment', 'tu-pif-first-date']) {
  attachCurrencyInput($(id));
}

function syncTopUpTotalNewLoan() {
  if (tuTotalOverridden) return;
  const totalEl = $('tu-total-new-loan');
  if (!totalEl) return;
  const origVal = $('tu-orig-principal')?.value;
  const topUpVal = $('tu-topup-amount')?.value;
  const origCents = hasCurrencyDigits(origVal) ? parseCents(origVal) : 0;
  const topUpCents = hasCurrencyDigits(topUpVal) ? parseCents(topUpVal) : 0;
  const sum = origCents + topUpCents;
  totalEl.value = sum > 0 ? formatCurrency(sum) : '$';
}

function updateTopUp() {
  syncTopUpTotalNewLoan();

  const part1 = makeTopUpPart1({
    origPrincipal: $('tu-orig-principal')?.value,
    topUpAmount: $('tu-topup-amount')?.value,
    totalNewLoan: $('tu-total-new-loan')?.value,
    regularPayment: $('tu-regular-payment')?.value,
    firstPayDate: $('tu-first-pay-date')?.value,
    pifFirstDate: $('tu-pif-first-date')?.value,
    apr: $('tu-apr')?.value,
    termMonths: $('tu-term-months')?.value
  });

  const notation = makeTopUpNotation({
    termsRead: $('tu-terms-read')?.value,
    eSigned: $('tu-esigned')?.value,
    followUpTime: $('tu-followup-time')?.value
  });

  if ($('tu-part1-text')) {
    if (part1) {
      $('tu-part1-text').innerHTML = formatStage1AprPreviewHtml(part1);
      if ($('tu-part1-text').dataset) $('tu-part1-text').dataset.plainText = part1;
    } else {
      $('tu-part1-text').textContent = 'Complete Group A details on the left to generate the Terms & Conditions Part 1 script.';
      if ($('tu-part1-text').dataset) delete $('tu-part1-text').dataset.plainText;
    }
  }
  if ($('copy-tu-part1')) $('copy-tu-part1').disabled = !part1;

  if ($('tu-notation-output')) $('tu-notation-output').value = notation;
  if ($('copy-tu-notation')) $('copy-tu-notation').disabled = !notation;
  if ($('tu-notation-status')) {
    $('tu-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Complete Group B required fields on the left to generate the notation.';
  }

  const groupAFields = [
    { el: $('tu-orig-principal'), label: 'Original Loan Principal Balance ($)', valid: Boolean(responseAmount($('tu-orig-principal')?.value)) },
    { el: $('tu-topup-amount'), label: 'Additional Funds / Top-Up Amount ($)', valid: Boolean(responseAmount($('tu-topup-amount')?.value)) },
    { el: $('tu-total-new-loan'), label: 'Total Amount of New Loan ($)', valid: Boolean(responseAmount($('tu-total-new-loan')?.value)) },
    { el: $('tu-regular-payment'), label: 'Regular Payment Amount ($)', valid: Boolean(responseAmount($('tu-regular-payment')?.value)) },
    { el: $('tu-first-pay-date'), label: 'First Payment Date', valid: Boolean(responseDate($('tu-first-pay-date')?.value)) },
    { el: $('tu-pif-first-date'), label: 'PIF on First Payment Date ($)', valid: Boolean(responseAmount($('tu-pif-first-date')?.value)) },
    { el: $('tu-apr'), label: 'APR (%)', valid: Boolean(formatLoanTransferApr($('tu-apr')?.value)) },
    { el: $('tu-term-months'), label: 'Term of Loan (Months)', valid: /^\d+$/.test($('tu-term-months')?.value?.trim() || '') && Number($('tu-term-months')?.value) > 0 }
  ];
  const groupBFields = [
    { el: $('tu-terms-read'), label: 'Terms & Conditions Read', valid: Boolean($('tu-terms-read')?.value) },
    { el: $('tu-esigned'), label: 'E-Signed by Customer', valid: Boolean($('tu-esigned')?.value) },
    { el: $('tu-followup-time'), label: 'Follow up Time set to', valid: Boolean($('tu-followup-time')?.value) }
  ];

  const allMissing = syncRequiredFieldHighlights($('top-up-view'), [...groupAFields, ...groupBFields]);
  const groupAElSet = new Set(groupAFields.map(f => f.el));
  const tuNoteMissing = allMissing.filter(m => !groupAElSet.has(m.el));
  renderBlockerBanner($('tu-part1-blocker-banner'), allMissing.filter(m => groupAElSet.has(m.el)));
  renderBlockerBanner($('tu-notation-blocker-banner'), tuNoteMissing);
  renderChatStructuredNotation('tu', notation, tuNoteMissing);
  setChatViewProgress('top-up-view', {
    detailsMissing: allMissing.length,
    scriptReady: Boolean(part1),
    noteReady: Boolean(notation),
    stageBtnIds: ['copy-tu-part1', 'copy-tu-part2']
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

if ($('tu-total-new-loan')) {
  $('tu-total-new-loan').addEventListener('input', () => {
    tuTotalOverridden = hasCurrencyDigits($('tu-total-new-loan')?.value);
    updateTopUp();
  });
  $('tu-total-new-loan').addEventListener('change', updateTopUp);
}

for (const id of [
  'tu-orig-principal', 'tu-topup-amount', 'tu-regular-payment',
  'tu-first-pay-date', 'tu-pif-first-date', 'tu-apr', 'tu-term-months',
  'tu-terms-read', 'tu-esigned', 'tu-followup-time'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateTopUp);
    $(id).addEventListener('change', updateTopUp);
  }
}

for (const [btnId, textId, defaultLabel] of [
  ['copy-tu-part1', 'tu-part1-text', 'Copy Part 1'],
  ['copy-tu-part2', 'tu-part2-text', 'Copy Part 2']
]) {
  if ($(btnId)) {
    $(btnId).onclick = async () => {
      const el = $(textId);
      const text = el?.dataset?.plainText || el?.textContent?.trim();
      if (!text) return;
      try { await navigator.clipboard.writeText(text); } catch { }
      markChatStageCopied(btnId);
      $(btnId).textContent = 'Copied!';
      setTimeout(() => { if ($(btnId)) $(btnId).textContent = defaultLabel; }, 1600);
    };
  }
}
if ($('copy-tu-notation')) {
  $('copy-tu-notation').onclick = () => copyNotationOutput('tu-notation-output', 'copy-tu-notation', 'Copy Notation', 'top-up');
}

function makeFollowUpNotation({ followUpTime, followUpNumbers, details } = {}) {
  const time = String(followUpTime || '').trim();
  const numbers = String(followUpNumbers || '').trim();
  const extra = String(details || '').trim();
  if (!time || !numbers) return '';
  const lines = [
    `Follow Up Time Set to: ${time}`,
    `Follow Up Numbers needed to Complete Loan: ${numbers}`
  ];
  if (extra) lines.push(extra);
  return formatNotationWithTitle('FOLLOW UP TIMES / NUMBERS', lines.join('\n'));
}

function updateFollowUp() {
  const followUpTime = $('fu-time')?.value || '';
  const followUpNumbers = $('fu-numbers')?.value || '';
  const details = $('fu-details')?.value || '';
  const notation = makeFollowUpNotation({ followUpTime, followUpNumbers, details });

  if ($('fu-notation-output')) $('fu-notation-output').value = notation;
  if ($('copy-fu-notation')) $('copy-fu-notation').disabled = !notation;
  if ($('fu-notation-status')) {
    $('fu-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Complete the required fields on the left to generate the notation.';
  }

  const requiredFields = [
    { el: $('fu-time'), label: 'Follow Up Time Set to', valid: Boolean(String(followUpTime).trim()) },
    { el: $('fu-numbers'), label: 'Follow Up Numbers needed to Complete Loan', valid: Boolean(String(followUpNumbers).trim()) }
  ];
  const missing = syncRequiredFieldHighlights($('follow-up-view'), requiredFields);
  renderBlockerBanner($('fu-notation-blocker-banner'), missing);
  renderChatStructuredNotation('fu', notation, missing);
  setChatViewProgress('follow-up-view', {
    detailsMissing: missing.length,
    scriptReady: true,
    noteReady: Boolean(notation),
    stageBtnIds: []
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

for (const id of ['fu-time', 'fu-numbers', 'fu-details']) {
  if ($(id)) {
    $(id).addEventListener('input', updateFollowUp);
    $(id).addEventListener('change', updateFollowUp);
  }
}
if ($('copy-fu-notation')) {
  $('copy-fu-notation').onclick = () => copyNotationOutput('fu-notation-output', 'copy-fu-notation', 'Copy Notation', 'follow-up');
}

// ─── Skip Payment - Courtesy Script & EpicLoan Notation Controller ───────────
function formatSkipPaymentDate(dateStr) {
  return JPPaymentUtils.formatUsDate(dateStr, { shortYear: true });
}

function makeSkipPaymentScript({
  origDate,
  finalDate,
  finalAmount,
  nextDate,
  nextAmount,
  phone
} = {}) {
  const origFormatted = formatSkipPaymentDate(origDate);
  const finalFormatted = formatSkipPaymentDate(finalDate);
  const finalMoney = responseAmount(finalAmount);
  const nextFormatted = formatSkipPaymentDate(nextDate);
  const nextMoney = responseAmount(nextAmount);
  const activeBrand = $('pay-brand')?.value || payoffBrands[0];
  const resolvedPhone = resolveBrandPhone(activeBrand, phone);

  if (!origFormatted || !finalFormatted || !finalMoney || !nextFormatted || !nextMoney || !resolvedPhone) {
    return '';
  }

  return `As a one-time customer courtesy, I can offer to Skip this payment for you. By skipping the original payment date of ${origFormatted}, this payment will be added to the last payment on your payment schedule for ${finalFormatted}. Making the final payment ${finalMoney}. Your confirmation is required in order to process this request. Please note that your next scheduled payment is ${nextFormatted} for ${nextMoney}. If you need further assistance, please contact us at ${resolvedPhone}`;
}

function makeSkipPaymentNotation({
  origDate,
  courtesy = 'Y',
  addedFinal = 'Y',
  finalDate,
  finalAmount,
  advisedNext = 'Y',
  emailSent = 'Y'
} = {}) {
  const origFormatted = formatSkipPaymentDate(origDate);
  const finalFormatted = formatSkipPaymentDate(finalDate);
  const finalMoney = responseAmount(finalAmount);
  const courtesyVal = String(courtesy || '').trim();
  const addedFinalVal = String(addedFinal || '').trim();
  const advisedNextVal = String(advisedNext || '').trim();
  const emailSentVal = String(emailSent || '').trim();

  if (!origFormatted || !finalFormatted || !finalMoney || !courtesyVal || !addedFinalVal || !advisedNextVal || !emailSentVal) {
    return '';
  }

  const lines = [
    `Customer Requested to Skip Payment Date of: ${origFormatted}.`,
    `Advised Payment Skipped is a one-time courtesy: ${courtesyVal}`,
    `Advised Skip Payment is being Added to the Final Payment on: ${addedFinalVal} ${finalFormatted} for the amount of ${finalMoney}`,
    `Advised Customer of the Next Payment Due Date and Amount: ${advisedNextVal}`,
    `SKIP PAYMENT EMAIL SENT: ${emailSentVal}`
  ];

  return formatNotationWithTitle('SKIP PAYMENT', lines.join('\n'));
}

let spFinalOverridden = false;
let spFinalAutoPopulated = false;

function calculateSkipFinalPayment(lastRegInput, nextPaymentInput) {
  const hasLast = hasCurrencyDigits(lastRegInput);
  const hasNext = hasCurrencyDigits(nextPaymentInput);
  const lastCents = hasLast ? parseCents(lastRegInput) : 0;
  const nextCents = hasNext ? parseCents(nextPaymentInput) : 0;
  const totalCents = lastCents + nextCents;
  return {
    hasLast,
    hasNext,
    hasAny: hasLast || hasNext,
    lastCents,
    nextCents,
    totalCents,
    formattedTotal: totalCents > 0 ? formatCurrency(totalCents) : '$'
  };
}

function syncSkipPaymentFinalAmount() {
  const finalEl = $('sp-final-amount');
  const hintEl = $('sp-final-calc-hint');
  const lastRegVal = $('sp-last-reg-amount')?.value;
  const nextVal = $('sp-next-amount')?.value;
  const calc = calculateSkipFinalPayment(lastRegVal, nextVal);

  if (hintEl) {
    hintEl.textContent = calc.hasLast
      ? `Auto-sum: Last Reg (${formatCurrency(calc.lastCents)}) + Next Payment (${formatCurrency(calc.nextCents)}) = ${formatCurrency(calc.totalCents)}`
      : 'Enter Last Regular Payment ($) to auto-add Next Scheduled Payment ($), or type Final Payment directly.';
  }

  if (!finalEl || spFinalOverridden) return;
  if (calc.hasLast) {
    finalEl.value = calc.formattedTotal;
    spFinalAutoPopulated = true;
  } else if (spFinalAutoPopulated) {
    finalEl.value = '$';
    spFinalAutoPopulated = false;
  }
}

attachCurrencyInput($('sp-last-reg-amount'));
attachCurrencyInput($('sp-final-amount'));
attachCurrencyInput($('sp-next-amount'));

function updateSkipPayment() {
  syncSkipPaymentFinalAmount();

  const origDate = $('sp-orig-date')?.value || '';
  const finalDate = $('sp-final-date')?.value || '';
  const finalAmount = $('sp-final-amount')?.value || '';
  const nextDate = $('sp-next-date')?.value || '';
  const nextAmount = $('sp-next-amount')?.value || '';
  const phone = $('sp-phone')?.value || '';
  const courtesy = $('sp-courtesy')?.value || 'Y';
  const addedFinal = $('sp-added-final')?.value || 'Y';
  const advisedNext = $('sp-advised-next')?.value || 'Y';
  const emailSent = $('sp-email-sent')?.value || 'Y';

  const script = makeSkipPaymentScript({
    origDate,
    finalDate,
    finalAmount,
    nextDate,
    nextAmount,
    phone
  });
  const notation = makeSkipPaymentNotation({
    origDate,
    courtesy,
    addedFinal,
    finalDate,
    finalAmount,
    advisedNext,
    emailSent
  });

  if ($('sp-script-text')) {
    $('sp-script-text').textContent = script || 'Complete the payment schedule fields on the left to generate the Skip Payment courtesy script.';
  }
  if ($('copy-sp-script')) $('copy-sp-script').disabled = !script;

  if ($('sp-notation-output')) $('sp-notation-output').value = notation;
  if ($('copy-sp-notation')) $('copy-sp-notation').disabled = !notation;
  if ($('sp-notation-status')) {
    $('sp-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Complete the Skip Payment fields on the left to generate the notation.';
  }

  const requiredFields = [
    { el: $('sp-orig-date'), label: 'Original / Requested Skip Payment Date', valid: Boolean(formatSkipPaymentDate(origDate)) },
    { el: $('sp-final-date'), label: 'Last / Final Payment Date on Schedule', valid: Boolean(formatSkipPaymentDate(finalDate)) },
    { el: $('sp-final-amount'), label: 'Final Payment Amount ($)', valid: Boolean(responseAmount(finalAmount)) },
    { el: $('sp-next-date'), label: 'Next Scheduled Payment Date', valid: Boolean(formatSkipPaymentDate(nextDate)) },
    { el: $('sp-next-amount'), label: 'Next Scheduled Payment Amount ($)', valid: Boolean(responseAmount(nextAmount)) },
    { el: $('sp-phone'), label: 'Customer Service Phone', valid: Boolean(String(phone || '').trim()) },
    { el: $('sp-courtesy'), label: 'Advised Payment Skipped is a one-time courtesy', valid: Boolean(courtesy) },
    { el: $('sp-added-final'), label: 'Advised Skip Payment is being Added to the Final Payment', valid: Boolean(addedFinal) },
    { el: $('sp-advised-next'), label: 'Advised Customer of the Next Payment Due Date and Amount', valid: Boolean(advisedNext) },
    { el: $('sp-email-sent'), label: 'SKIP PAYMENT EMAIL SENT', valid: Boolean(emailSent) }
  ];
  const missing = syncRequiredFieldHighlights($('skip-payment-view'), requiredFields);
  const scriptElSet = new Set([
    $('sp-orig-date'), $('sp-final-date'), $('sp-final-amount'),
    $('sp-next-date'), $('sp-next-amount'), $('sp-phone')
  ]);
  const notationElSet = new Set([
    $('sp-orig-date'), $('sp-final-date'), $('sp-final-amount'),
    $('sp-courtesy'), $('sp-added-final'), $('sp-advised-next'), $('sp-email-sent')
  ]);
  const spNoteMissing = missing.filter(m => notationElSet.has(m.el));
  renderBlockerBanner($('sp-script-blocker-banner'), missing.filter(m => scriptElSet.has(m.el)));
  renderBlockerBanner($('sp-notation-blocker-banner'), spNoteMissing);
  renderChatStructuredNotation('sp', notation, spNoteMissing);
  setChatViewProgress('skip-payment-view', {
    detailsMissing: missing.length,
    scriptReady: Boolean(script),
    noteReady: Boolean(notation),
    stageBtnIds: ['copy-sp-script']
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

if ($('sp-last-reg-amount')) {
  const handleSpLastRegChange = () => {
    spFinalOverridden = false;
    updateSkipPayment();
  };
  $('sp-last-reg-amount').addEventListener('input', handleSpLastRegChange);
  $('sp-last-reg-amount').addEventListener('change', handleSpLastRegChange);
}

if ($('sp-next-amount')) {
  const handleSpNextAmountChange = () => {
    if (hasCurrencyDigits($('sp-last-reg-amount')?.value)) {
      spFinalOverridden = false;
    }
    updateSkipPayment();
  };
  $('sp-next-amount').addEventListener('input', handleSpNextAmountChange);
  $('sp-next-amount').addEventListener('change', handleSpNextAmountChange);
}

if ($('sp-final-amount')) {
  $('sp-final-amount').addEventListener('input', () => {
    spFinalOverridden = hasCurrencyDigits($('sp-final-amount')?.value);
    spFinalAutoPopulated = false;
    updateSkipPayment();
  });
  $('sp-final-amount').addEventListener('change', updateSkipPayment);
}

for (const id of [
  'sp-orig-date', 'sp-final-date', 'sp-next-date',
  'sp-phone', 'sp-courtesy', 'sp-added-final', 'sp-advised-next', 'sp-email-sent'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateSkipPayment);
    $(id).addEventListener('change', updateSkipPayment);
  }
}

if ($('copy-sp-script')) {
  $('copy-sp-script').onclick = async () => {
    const text = $('sp-script-text')?.textContent?.trim();
    if (!text || $('copy-sp-script').disabled) return;
    try { await navigator.clipboard.writeText(text); } catch { }
    globalThis.JPUsage?.trackCopy('skip-payment');
    markChatStageCopied('copy-sp-script');
    $('copy-sp-script').textContent = 'Copied!';
    setTimeout(() => { if ($('copy-sp-script')) $('copy-sp-script').textContent = 'Copy Script'; }, 1600);
  };
}
if ($('copy-sp-notation')) {
  $('copy-sp-notation').onclick = () => copyNotationOutput('sp-notation-output', 'copy-sp-notation', 'Copy Notation', 'skip-payment');
}

// ─── Take a Payment - Authorization Script & EpicLoan Notation Controller ───
function formatTakePaymentDate(value) {
  return JPPaymentUtils.formatUsDate(value, { shortYear: false });
}

function makeTakePaymentScript({
  customerName,
  brand,
  amount,
  paymentDate,
  method = 'ACH',
  lastFour,
  authDate,
  phone
} = {}) {
  const cleanName = String(customerName || '').trim();
  const activeBrand = String(brand || '').trim() || $('pay-brand')?.value || payoffBrands[0];
  const money = responseAmount(amount);
  const payDateFormatted = formatTakePaymentDate(paymentDate);
  const authDateFormatted = formatTakePaymentDate(authDate);
  const { isDebitCard, digits: cleanLast4, viaClause } = resolvePaymentInstrumentClause(method, lastFour);
  const resolvedPhone = resolveBrandPhone(activeBrand, phone);

  if (!cleanName || !money || !payDateFormatted || (!isDebitCard && !cleanLast4) || !authDateFormatted || !resolvedPhone) {
    return '';
  }

  return `You, ${cleanName}, have agreed to make a payment to ${activeBrand} in the amount of ${money} on ${payDateFormatted} via your ${viaClause}. You are authorizing this transaction on ${authDateFormatted}. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at ${resolvedPhone}.`;
}

function makeTakePaymentNotation({
  amount,
  method = 'ACH',
  paymentDate,
  managedFees = 'NA',
  emailSent = 'Y',
  disclosureRead = 'Y'
} = {}) {
  const money = responseAmount(amount);
  const payDateFormatted = formatTakePaymentDate(paymentDate);
  const methodVal = String(method || 'ACH').trim() || 'ACH';
  const feesVal = String(managedFees || '').trim() || 'NA';
  const emailVal = String(emailSent || '').trim();
  const disclosureVal = String(disclosureRead || '').trim();

  if (!money || !payDateFormatted || !emailVal || !disclosureVal) {
    return '';
  }

  const lines = [
    `Customer Requested to Make a Payment in the Amount of: ${money} via ${methodVal} for ${payDateFormatted}.`,
    `Managed Fee(s) (if applicable): ${feesVal}`,
    `PAYMENT AUTHORIZATION EMAIL SENT: ${emailVal}`,
    `PAYMENT DISCLOSURE READ: ${disclosureVal}`
  ];

  return formatNotationWithTitle('TAKE A PAYMENT', lines.join('\n'));
}

attachCurrencyInput($('tp-amount'));

function updateTakePayment() {
  const customerName = $('tp-customer-name')?.value || '';
  const amount = $('tp-amount')?.value || '';
  const paymentDate = $('tp-payment-date')?.value || '';
  const authDate = $('tp-auth-date')?.value || '';
  const method = $('tp-method')?.value || 'ACH';
  const lastFour = $('tp-last4')?.value || '';
  const phone = $('tp-phone')?.value || '';
  const managedFees = $('tp-managed-fees')?.value || 'NA';
  const emailSent = $('tp-email-sent')?.value || 'Y';
  const disclosureRead = $('tp-disclosure-read')?.value || 'Y';
  const activeBrand = $('pay-brand')?.value || payoffBrands[0];

  const script = makeTakePaymentScript({
    customerName,
    brand: activeBrand,
    amount,
    paymentDate,
    method,
    lastFour,
    authDate,
    phone
  });
  const notation = makeTakePaymentNotation({
    amount,
    method,
    paymentDate,
    managedFees,
    emailSent,
    disclosureRead
  });

  if ($('tp-script-text')) {
    $('tp-script-text').textContent = script || 'Complete the payment fields on the left to generate the authorization script.';
  }
  if ($('copy-tp-script')) $('copy-tp-script').disabled = !script;

  if ($('tp-notation-output')) $('tp-notation-output').value = notation;
  if ($('copy-tp-notation')) $('copy-tp-notation').disabled = !notation;
  if ($('tp-notation-status')) {
    $('tp-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Complete the Take a Payment fields on the left to generate the notation.';
  }

  const isTpDebit = String(method || '').toLowerCase().includes('debit');
  if ($('tp-last4')) $('tp-last4').placeholder = isTpDebit ? 'Not required for Debit Card' : 'e.g., 5160';
  const cleanLast4 = String(lastFour || '').replace(/\D/g, '');
  const requiredFields = [
    { el: $('tp-customer-name'), label: 'Customer Full Name', valid: Boolean(String(customerName || '').trim()) },
    { el: $('tp-amount'), label: 'Payment Amount ($)', valid: Boolean(responseAmount(amount)) },
    { el: $('tp-payment-date'), label: 'Payment Date', valid: Boolean(responseDate(paymentDate)) },
    { el: $('tp-auth-date'), label: 'Authorization Date', valid: Boolean(responseDate(authDate)) },
    { el: $('tp-last4'), label: 'Account / Card Ending In (Last 4)', valid: isTpDebit || cleanLast4.length === 4 },
    { el: $('tp-phone'), label: 'Customer Care Phone', valid: Boolean(String(phone || '').trim()) },
    { el: $('tp-email-sent'), label: 'PAYMENT AUTHORIZATION EMAIL SENT', valid: Boolean(emailSent) },
    { el: $('tp-disclosure-read'), label: 'PAYMENT DISCLOSURE READ', valid: Boolean(disclosureRead) }
  ];
  const missing = syncRequiredFieldHighlights($('take-payment-view'), requiredFields);
  const scriptElSet = new Set([
    $('tp-customer-name'), $('tp-amount'), $('tp-payment-date'),
    $('tp-auth-date'), $('tp-last4'), $('tp-phone')
  ]);
  const notationElSet = new Set([
    $('tp-amount'), $('tp-payment-date'), $('tp-email-sent'), $('tp-disclosure-read')
  ]);
  const tpNoteMissing = missing.filter(m => notationElSet.has(m.el));
  renderBlockerBanner($('tp-script-blocker-banner'), missing.filter(m => scriptElSet.has(m.el)));
  renderBlockerBanner($('tp-notation-blocker-banner'), tpNoteMissing);
  renderChatStructuredNotation('tp', notation, tpNoteMissing);
  setChatViewProgress('take-payment-view', {
    detailsMissing: missing.length,
    scriptReady: Boolean(script),
    noteReady: Boolean(notation),
    stageBtnIds: ['copy-tp-script']
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

for (const id of [
  'tp-customer-name', 'tp-amount', 'tp-payment-date', 'tp-auth-date',
  'tp-method', 'tp-last4', 'tp-phone', 'tp-managed-fees', 'tp-email-sent', 'tp-disclosure-read'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateTakePayment);
    $(id).addEventListener('change', updateTakePayment);
  }
}

if ($('copy-tp-script')) {
  $('copy-tp-script').onclick = async () => {
    const text = $('tp-script-text')?.textContent?.trim();
    if (!text || $('copy-tp-script').disabled) return;
    try { await navigator.clipboard.writeText(text); } catch { }
    globalThis.JPUsage?.trackCopy('take-payment');
    globalThis.JPWorkspaceCopyHistory?.record?.('Take a Payment Script', text);
    markChatStageCopied('copy-tp-script');
    $('copy-tp-script').textContent = 'Copied!';
    setTimeout(() => { if ($('copy-tp-script')) $('copy-tp-script').textContent = 'Copy Script'; }, 1600);
  };
}
if ($('copy-tp-notation')) {
  $('copy-tp-notation').onclick = () => copyNotationOutput('tp-notation-output', 'copy-tp-notation', 'Copy Notation', 'take-payment');
}

// --- Reschedule Payment - Script & EpicLoan Notation Controller ---
function makeReschedulePaymentScript({
  customerName,
  origDate,
  newDate,
  brand,
  amount,
  method = 'bank account',
  lastFour,
  authDate,
  nextDate,
  nextAmount,
  phone
} = {}) {
  const cleanName = String(customerName || '').trim();
  const origDateFormatted = formatTakePaymentDate(origDate);
  const newDateFormatted = formatTakePaymentDate(newDate);
  const activeBrand = String(brand || '').trim() || $('pay-brand')?.value || payoffBrands[0];
  const money = responseAmount(amount);
  const { isDebitCard, hasValidLast4, viaClause } = resolvePaymentInstrumentClause(method, lastFour);
  const authDateFormatted = formatTakePaymentDate(authDate);
  const nextDateFormatted = formatTakePaymentDate(nextDate);
  const nextMoney = responseAmount(nextAmount);
  const resolvedPhone = resolveBrandPhone(activeBrand, phone);

  if (
    !cleanName || !origDateFormatted || !newDateFormatted || !money ||
    (!isDebitCard && !hasValidLast4) || !authDateFormatted || !nextDateFormatted ||
    !nextMoney || !resolvedPhone
  ) {
    return '';
  }

  return `You, ${cleanName}, have rescheduled your original payment due on ${origDateFormatted} to ${newDateFormatted}. You agree to make a payment to ${activeBrand} in the amount of ${money} on ${newDateFormatted} via your ${viaClause}. You are authorizing this transaction on ${authDateFormatted}. Do you agree to this payment? Please be advised the next regularly scheduled payment due date is on ${nextDateFormatted} in the amount of ${nextMoney}. If you have any additional questions, please contact our customer care team at ${resolvedPhone}.`;
}

function makeReschedulePaymentNotation({
  origDate,
  newDate,
  nextDate,
  understood = 'Y',
  managedFees = 'NA',
  emailSent = 'Y',
  disclosureRead = 'Y'
} = {}) {
  const origDateFormatted = formatTakePaymentDate(origDate);
  const newDateFormatted = formatTakePaymentDate(newDate);
  const nextDateFormatted = formatTakePaymentDate(nextDate);
  const understoodVal = String(understood || '').trim();
  const feesVal = String(managedFees || '').trim() || 'NA';
  const emailVal = String(emailSent || '').trim();
  const disclosureVal = String(disclosureRead || '').trim();

  if (!origDateFormatted || !newDateFormatted || !nextDateFormatted || !understoodVal || !emailVal || !disclosureVal) {
    return '';
  }

  const lines = [
    `Customer Requested to Reschedule Payment from: ${origDateFormatted} to ${newDateFormatted}.`,
    `Advised Customer Next Scheduled Payment is: ${nextDateFormatted}`,
    `Customer Understood/Agreed: ${understoodVal}`,
    `Managed Fee(s) (if applicable): ${feesVal}`,
    `PAYMENT AUTHORIZATION EMAIL SENT: ${emailVal}`,
    `RESCHEDULE PAYMENT DISCLOSURE READ: ${disclosureVal}`
  ];

  return formatNotationWithTitle('RESCHEDULE PAYMENT', lines.join('\n'));
}

attachCurrencyInput($('rp-amount'));
attachCurrencyInput($('rp-next-amount'));

let rpNextAmountOverridden = false;

function syncRpNextAmountHint() {
  if ($('rp-next-amount-hint')) {
    $('rp-next-amount-hint').textContent = rpNextAmountOverridden
      ? 'Custom override active (differs from Rescheduled Payment Amount)'
      : 'Auto-synced from Rescheduled Payment Amount (edit anytime to override)';
  }
  if ($('rp-next-amount-resync')) {
    $('rp-next-amount-resync').hidden = !rpNextAmountOverridden;
  }
}

if ($('rp-amount')) {
  const mirrorToNext = () => {
    if (rpNextAmountOverridden || !$('rp-next-amount')) return;
    $('rp-next-amount').value = $('rp-amount').value || '$';
    syncRpNextAmountHint();
  };
  $('rp-amount').addEventListener('input', mirrorToNext);
  $('rp-amount').addEventListener('change', mirrorToNext);
  $('rp-amount').addEventListener('blur', mirrorToNext);
}

if ($('rp-next-amount')) {
  const onNextManualEdit = () => {
    const nextVal = String($('rp-next-amount').value || '').trim();
    const baseVal = String($('rp-amount')?.value || '').trim();
    if (!hasCurrencyDigits(nextVal)) {
      rpNextAmountOverridden = false;
    } else {
      rpNextAmountOverridden = nextVal !== baseVal;
    }
    syncRpNextAmountHint();
  };
  $('rp-next-amount').addEventListener('input', onNextManualEdit);
  $('rp-next-amount').addEventListener('change', onNextManualEdit);
}

if ($('rp-next-amount-resync')) {
  $('rp-next-amount-resync').addEventListener('click', () => {
    rpNextAmountOverridden = false;
    if ($('rp-next-amount') && $('rp-amount')) {
      $('rp-next-amount').value = $('rp-amount').value || '$';
    }
    syncRpNextAmountHint();
    updateReschedulePayment();
  });
}

function updateReschedulePayment() {
  const customerName = $('rp-customer-name')?.value || '';
  const origDate = $('rp-orig-date')?.value || '';
  const newDate = $('rp-new-date')?.value || '';
  const amount = $('rp-amount')?.value || '';
  const method = $('rp-method')?.value || 'bank account';
  const lastFour = $('rp-last4')?.value || '';
  const authDate = $('rp-auth-date')?.value || '';
  const nextDate = $('rp-next-date')?.value || '';
  const nextAmount = $('rp-next-amount')?.value || '';
  const phone = $('rp-phone')?.value || '';
  const understood = $('rp-understood')?.value || 'Y';
  const managedFees = $('rp-managed-fees')?.value || 'NA';
  const emailSent = $('rp-email-sent')?.value || 'Y';
  const disclosureRead = $('rp-disclosure-read')?.value || 'Y';
  const activeBrand = $('pay-brand')?.value || payoffBrands[0];

  const script = makeReschedulePaymentScript({
    customerName,
    origDate,
    newDate,
    brand: activeBrand,
    amount,
    method,
    lastFour,
    authDate,
    nextDate,
    nextAmount,
    phone
  });
  const notation = makeReschedulePaymentNotation({
    origDate,
    newDate,
    nextDate,
    understood,
    managedFees,
    emailSent,
    disclosureRead
  });

  if ($('rp-script-text')) {
    $('rp-script-text').textContent = script || 'Complete the reschedule payment fields on the left to generate the disclosure script.';
  }
  if ($('copy-rp-script')) $('copy-rp-script').disabled = !script;

  if ($('rp-notation-output')) $('rp-notation-output').value = notation;
  if ($('copy-rp-notation')) $('copy-rp-notation').disabled = !notation;
  if ($('rp-notation-status')) {
    $('rp-notation-status').textContent = notation
      ? `Notation ready (${notation.split('\n').length} lines). Verify every value before pasting into EpicLoan.`
      : 'Complete the Reschedule Payment fields on the left to generate the notation.';
  }

  const isRpDebit = String(method || '').toLowerCase().includes('debit');
  if ($('rp-last4')) $('rp-last4').placeholder = isRpDebit ? 'Not required for Debit Card' : 'e.g., 3792';
  const cleanLast4 = String(lastFour || '').replace(/\D/g, '');
  const requiredFields = [
    { el: $('rp-customer-name'), label: 'Customer Full Name', valid: Boolean(String(customerName || '').trim()) },
    { el: $('rp-orig-date'), label: 'Original Payment Due Date', valid: Boolean(responseDate(origDate)) },
    { el: $('rp-new-date'), label: 'Rescheduled Payment Date', valid: Boolean(responseDate(newDate)) },
    { el: $('rp-amount'), label: 'Rescheduled Payment Amount ($)', valid: Boolean(responseAmount(amount)) },
    { el: $('rp-last4'), label: 'Account / Card Ending In (Last 4)', valid: isRpDebit || cleanLast4.length === 4 },
    { el: $('rp-auth-date'), label: 'Authorization Date', valid: Boolean(responseDate(authDate)) },
    { el: $('rp-next-date'), label: 'Next Regularly Scheduled Payment Due Date', valid: Boolean(responseDate(nextDate)) },
    { el: $('rp-next-amount'), label: 'Next Regularly Scheduled Payment Amount ($)', valid: Boolean(responseAmount(nextAmount)) },
    { el: $('rp-phone'), label: 'Customer Care Phone', valid: Boolean(String(phone || '').trim()) },
    { el: $('rp-understood'), label: 'Customer Understood/Agreed', valid: Boolean(understood) },
    { el: $('rp-email-sent'), label: 'PAYMENT AUTHORIZATION EMAIL SENT', valid: Boolean(emailSent) },
    { el: $('rp-disclosure-read'), label: 'RESCHEDULE PAYMENT DISCLOSURE READ', valid: Boolean(disclosureRead) }
  ];
  const missing = syncRequiredFieldHighlights($('reschedule-payment-view'), requiredFields);
  const scriptElSet = new Set([
    $('rp-customer-name'), $('rp-orig-date'), $('rp-new-date'), $('rp-amount'),
    $('rp-last4'), $('rp-auth-date'), $('rp-next-date'), $('rp-next-amount'), $('rp-phone')
  ]);
  const notationElSet = new Set([
    $('rp-orig-date'), $('rp-new-date'), $('rp-next-date'),
    $('rp-understood'), $('rp-email-sent'), $('rp-disclosure-read')
  ]);
  const rpNoteMissing = missing.filter(m => notationElSet.has(m.el));
  renderBlockerBanner($('rp-script-blocker-banner'), missing.filter(m => scriptElSet.has(m.el)));
  renderBlockerBanner($('rp-notation-blocker-banner'), rpNoteMissing);
  renderChatStructuredNotation('rp', notation, rpNoteMissing);
  setChatViewProgress('reschedule-payment-view', {
    detailsMissing: missing.length,
    scriptReady: Boolean(script),
    noteReady: Boolean(notation),
    stageBtnIds: ['copy-rp-script']
  });

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

for (const id of [
  'rp-customer-name', 'rp-orig-date', 'rp-new-date', 'rp-amount', 'rp-method',
  'rp-last4', 'rp-auth-date', 'rp-next-date', 'rp-next-amount', 'rp-phone',
  'rp-understood', 'rp-managed-fees', 'rp-email-sent', 'rp-disclosure-read'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updateReschedulePayment);
    $(id).addEventListener('change', updateReschedulePayment);
  }
}

if ($('copy-rp-script')) {
  $('copy-rp-script').onclick = async () => {
    const text = $('rp-script-text')?.textContent?.trim();
    if (!text || $('copy-rp-script').disabled) return;
    try { await navigator.clipboard.writeText(text); } catch { }
    globalThis.JPUsage?.trackCopy('reschedule-payment');
    globalThis.JPWorkspaceCopyHistory?.record?.('Reschedule Payment Script', text);
    markChatStageCopied('copy-rp-script');
    $('copy-rp-script').textContent = 'Copied!';
    setTimeout(() => { if ($('copy-rp-script')) $('copy-rp-script').textContent = 'Copy Script'; }, 1600);
  };
}
if ($('copy-rp-notation')) {
  $('copy-rp-notation').onclick = () => copyNotationOutput('rp-notation-output', 'copy-rp-notation', 'Copy Notation', 'reschedule-payment');
}

// ─── Pending Payment + Pay in Full Payment Disclosure Controller ────────────
function makePendingPifStage1({
  salutation = '',
  name,
  pifAmount,
  pendingAmount
} = {}) {
  const fullCustomer = formatRescindCustomerName(salutation, name);
  const pifMoney = responseAmount(pifAmount);
  const pendingMoney = responseAmount(pendingAmount);
  if (!fullCustomer || !pifMoney || !pendingMoney) return '';
  return `${fullCustomer}, your request to pay this loan in full will be processed today in the amount of ${pifMoney}. Please be advised there is a regular scheduled payment that is currently pending in the amount of ${pendingMoney}. Processing may take 1-2 business days to be reflected in your bank account. Once both of these payments are posted successfully, this account will be paid in full and you will receive an email notification.`;
}

function mapPpMethodToPayType(method = '') {
  const m = String(method || '').trim().toLowerCase();
  if (m === 'debit card' || m.includes('debit')) return 'debit card';
  if (m === "cashier's check" || m === 'cashiers check') return "cashier's check";
  if (m === 'money order') return 'money order';
  return 'bank account';
}

function mapLegacyPpPayTypeToMethod(payType = '') {
  const p = String(payType || '').trim().toLowerCase();
  if (p === 'debit card') return 'Debit Card';
  if (p === "cashier's check") return "Cashier's Check";
  if (p === 'money order') return 'Money Order';
  if (p === 'bank account') return 'ACH';
  return '';
}

function makePendingPifStage2({
  name,
  dbaName,
  paymentAmount,
  debitDate,
  payType = 'bank account',
  lastFour,
  authDate,
  phone
} = {}) {
  const customer = String(name || '').trim().replace(/\s+/g, ' ');
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  const payMoney = responseAmount(paymentAmount);
  const debitFormatted = formatSkipPaymentDate(debitDate);
  const authFormatted = formatSkipPaymentDate(authDate);
  const { isDebitCard, hasValidLast4, viaClause } = resolvePaymentInstrumentClause(payType, lastFour);
  const resolvedPhone = resolveBrandPhone(dba, phone);

  if (!customer || !dba || !payMoney || !debitFormatted || (!isDebitCard && !hasValidLast4) || !authFormatted) {
    return '';
  }

  return `You ${customer} have agreed to make a payment to ${dba} in the amount of ${payMoney} on ${debitFormatted} via your ${viaClause}. You are authorizing this transaction on ${authFormatted}. Do you agree to this payment?(say yes)`;
}

function makePendingPifStage3({ dbaName, phone } = {}) {
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  const resolvedPhone = resolveBrandPhone(dba, phone);
  if (!resolvedPhone) return '';
  return `If you have any additional questions, please contact our customer care team at ${resolvedPhone}`;
}

function makePendingPifV2Stage1({
  name,
  dbaName,
  paymentAmount,
  debitDate,
  payType = 'bank account',
  authDate
} = {}) {
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  const payTypeMap = {
    'bank account': 'Bank Account',
    'debit card': 'Debit Card',
    "cashier's check": "Cashier's Check",
    'money order': 'Money Order'
  };
  const methodLabel = payTypeMap[String(payType || '').toLowerCase()] || 'Bank Account';
  return JPPaymentUtils.buildPifV2Scripts({
    customer: name,
    dba,
    amount: paymentAmount,
    paymentDate: debitDate,
    authorizationDate: authDate,
    paymentTypeLabel: methodLabel,
  }).v2Disclosure;
}

function makePendingPifV2Stage2() {
  return JPPaymentUtils.buildPifV2Scripts().v2Stage2;
}

function makePendingPifV2Stage3({ dbaName, phone } = {}) {
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  const resolvedPhone = resolveBrandPhone(dba, phone);
  return JPPaymentUtils.buildPifV2Scripts({ phone: resolvedPhone }).v2Followup;
}

function makePendingPifFull(params = {}) {
  const stage1 = makePendingPifStage1(params);
  const stage2 = makePendingPifStage2(params);
  const stage3 = makePendingPifStage3(params);
  if (!stage1 || !stage2 || !stage3) return '';
  return [
    stage1,
    '',
    stage2,
    '',
    stage3
  ].join('\n');
}

for (const id of ['pp-pif-amount', 'pp-pending-amount', 'pp-epicamount', 'pp-originterest']) {
  attachCurrencyInput($(id));
}
if ($('pp-auth-date') && !$('pp-auth-date').value) {
  setDateInputValue($('pp-auth-date'), getUsBusinessToday());
}

let ppScriptVersion = 'v1';
let ppFullDisclosureText = '';

function setPendingPifScriptVersion(version = 'v1') {
  ppScriptVersion = version === 'v2' ? 'v2' : 'v1';
  const isV2 = ppScriptVersion === 'v2';
  if ($('pp-script-v1-btn')) {
    $('pp-script-v1-btn').classList.toggle('active', !isV2);
    $('pp-script-v1-btn').setAttribute('aria-pressed', String(!isV2));
  }
  if ($('pp-script-v2-btn')) {
    $('pp-script-v2-btn').classList.toggle('active', isV2);
    $('pp-script-v2-btn').setAttribute('aria-pressed', String(isV2));
  }
  if ($('pp-v1-stages')) $('pp-v1-stages').hidden = isV2;
  if ($('pp-v2-stages')) $('pp-v2-stages').hidden = !isV2;
  if (typeof syncChatStageCards === 'function') syncChatStageCards();
  if (!isRestoringChatSlot && typeof updatePendingPif === 'function') updatePendingPif();
  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

let ppScriptMissingCount = 0;
let ppScriptReadyFlag = false;
let ppNoteMissingCount = 0;

function updatePendingPif() {
  const salutation = $('pp-salutation')?.value || '';
  const name = $('pp-name')?.value || '';
  const pifAmount = $('pp-pif-amount')?.value || '';
  const pendingAmount = $('pp-pending-amount')?.value || '';
  const paymentAmount = pifAmount;
  const debitDate = $('pp-debit-date')?.value || '';
  const payType = mapPpMethodToPayType($('pp-method')?.value || '');
  const lastFour = $('pp-lastfour')?.value || '';
  const authDate = $('pp-auth-date')?.value || '';
  const dbaName = $('pp-dba')?.value || ($('pay-brand')?.value || payoffBrands[0]);
  const phone = resolveBrandPhone(dbaName, $('pp-phone')?.value);

  const stage1 = makePendingPifStage1({ salutation, name, pifAmount, pendingAmount });
  const stage2 = makePendingPifStage2({ name, dbaName, paymentAmount, debitDate, payType, lastFour, authDate, phone });
  const stage3 = makePendingPifStage3({ dbaName, phone });
  const v2Stage1 = makePendingPifV2Stage1({ name, dbaName, paymentAmount, debitDate, payType, authDate });
  const v2Stage2 = makePendingPifV2Stage2();
  const v2Stage3 = makePendingPifV2Stage3({ dbaName, phone });
  const full = ppScriptVersion === 'v2'
    ? (v2Stage1 && v2Stage3 ? [v2Stage1, '', v2Stage2, '', v2Stage3].join('\n') : '')
    : (stage1 && stage2 && stage3 ? [stage1, '', stage2, '', stage3].join('\n') : '');

  if ($('pp-stage1-text')) {
    $('pp-stage1-text').textContent = stage1 || 'Complete the customer and payoff details on the left to generate Stage 1.';
  }
  if ($('copy-pp-stage1')) $('copy-pp-stage1').disabled = !stage1;

  if ($('pp-stage2-text')) {
    $('pp-stage2-text').textContent = stage2 || 'Complete the ACH/Debit disclosure details on the left to generate Stage 2.';
  }
  if ($('copy-pp-stage2')) $('copy-pp-stage2').disabled = !stage2;

  if ($('pp-stage3-text')) {
    $('pp-stage3-text').textContent = stage3 || 'Select a brand or enter Customer Service Phone # on the left to generate Stage 3.';
  }
  if ($('copy-pp-stage3')) $('copy-pp-stage3').disabled = !stage3;

  if ($('pp-v2-stage1-text')) {
    $('pp-v2-stage1-text').textContent = v2Stage1 || 'Complete the disclosure details on the left to generate Version 2 Stage 1.';
  }
  if ($('copy-pp-v2-stage1')) $('copy-pp-v2-stage1').disabled = !v2Stage1;

  if ($('pp-v2-stage2-text')) {
    $('pp-v2-stage2-text').textContent = v2Stage2;
  }
  if ($('copy-pp-v2-stage2')) $('copy-pp-v2-stage2').disabled = false;

  if ($('pp-v2-stage3-text')) {
    $('pp-v2-stage3-text').textContent = v2Stage3 || 'Select a brand or enter Customer Service Phone # on the left to generate Version 2 Stage 3.';
  }
  if ($('copy-pp-v2-stage3')) $('copy-pp-v2-stage3').disabled = !v2Stage3;

  ppFullDisclosureText = full;
  if ($('pp-full-output')) $('pp-full-output').value = full;
  if ($('copy-pp-full')) $('copy-pp-full').disabled = !full;
  if ($('copy-pp-v2-full')) $('copy-pp-v2-full').disabled = !full;
  if (typeof updatePendingPifFeeCalculator === 'function') updatePendingPifFeeCalculator();
  if (typeof updatePendingPifNotation === 'function') updatePendingPifNotation();
  if ($('pp-status')) {
    $('pp-status').textContent = full
      ? `Disclosure ready (${full.split('\n').length} lines). Verify every value before sending.`
      : 'Complete the required fields on the left to generate the disclosure.';
  }

  const isPpDebit = String(payType || '').toLowerCase().includes('debit');
  if ($('pp-lastfour')) $('pp-lastfour').placeholder = isPpDebit ? 'Not required for Debit Card' : '0000';
  const requiredFields = [
    { el: $('pp-name'), label: 'Customer Name', valid: Boolean(String(name).trim()) },
    { el: $('pp-pif-amount'), label: 'PIF Amount ($)', valid: Boolean(responseAmount(pifAmount)) },
    { el: $('pp-pending-amount'), label: 'Pending Payment Amount ($)', valid: Boolean(responseAmount(pendingAmount)) },
    { el: $('pp-debit-date'), label: 'Date Account Will Be Debited', valid: Boolean(formatSkipPaymentDate(debitDate)) },
    { el: $('pp-lastfour'), label: 'Account / Card Last 4 Digits', valid: isPpDebit || /^\d{4}$/.test(String(lastFour).replace(/\D/g, '')) },
    { el: $('pp-auth-date'), label: "Today's Date (Authorization Date)", valid: Boolean(formatSkipPaymentDate(authDate)) },
    { el: $('pp-dba'), label: 'DBA Name', valid: Boolean(String(dbaName).trim()) },
    { el: $('pp-phone'), label: 'DBA Customer Service Phone #', valid: Boolean(String(phone).trim()) }
  ];
  const missing = syncRequiredFieldHighlights($('pending-pif-view'), requiredFields);
  ppScriptMissingCount = missing.length;
  ppScriptReadyFlag = Boolean(full);
  renderBlockerBanner($('pp-blocker-banner'), missing);
  updatePendingPifProgress(missing.length, Boolean(full), Boolean($('pp-pif-notation-output')?.value));

  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

function updatePendingPifProgress(scriptMissing = ppScriptMissingCount, scriptReady = ppScriptReadyFlag, noteReady = Boolean($('pp-pif-notation-output')?.value), noteMissingCount = ppNoteMissingCount) {
  setChatViewProgress('pending-pif-view', {
    detailsMissing: scriptMissing + noteMissingCount,
    scriptReady,
    noteReady,
    stageBtnIds: ppScriptVersion === 'v2'
      ? ['copy-pp-v2-stage1', 'copy-pp-v2-stage2', 'copy-pp-v2-stage3']
      : ['copy-pp-stage1', 'copy-pp-stage2', 'copy-pp-stage3']
  });
}

for (const id of [
  'pp-salutation', 'pp-name', 'pp-pif-amount', 'pp-pending-amount',
  'pp-debit-date', 'pp-lastfour',
  'pp-auth-date', 'pp-dba', 'pp-phone'
]) {
  if ($(id)) {
    $(id).addEventListener('input', updatePendingPif);
    $(id).addEventListener('change', updatePendingPif);
  }
}

if ($('pp-script-v1-btn')) {
  $('pp-script-v1-btn').onclick = () => setPendingPifScriptVersion('v1');
}
if ($('pp-script-v2-btn')) {
  $('pp-script-v2-btn').onclick = () => setPendingPifScriptVersion('v2');
}

for (const [btnId, textId, defaultLabel] of [
  ['copy-pp-stage1', 'pp-stage1-text', 'Copy Stage 1'],
  ['copy-pp-stage2', 'pp-stage2-text', 'Copy Stage 2'],
  ['copy-pp-stage3', 'pp-stage3-text', 'Copy Stage 3'],
  ['copy-pp-v2-stage1', 'pp-v2-stage1-text', 'Copy Stage 1'],
  ['copy-pp-v2-stage2', 'pp-v2-stage2-text', 'Copy Stage 2'],
  ['copy-pp-v2-stage3', 'pp-v2-stage3-text', 'Copy Stage 3']
]) {
  if ($(btnId)) {
    $(btnId).onclick = async () => {
      const text = $(textId)?.textContent?.trim();
      if (!text || $(btnId).disabled) return;
      try { await navigator.clipboard.writeText(text); } catch { }
      globalThis.JPUsage?.trackCopy('pending-pif');
      globalThis.JPWorkspaceCopyHistory?.record?.('Pending + PIF Script', text);
      markChatStageCopied(btnId);
      $(btnId).textContent = 'Copied!';
      setTimeout(() => { if ($(btnId)) $(btnId).textContent = defaultLabel; }, 1600);
    };
  }
}
for (const fullBtnId of ['copy-pp-full', 'copy-pp-v2-full']) {
  if ($(fullBtnId)) {
    $(fullBtnId).onclick = async () => {
      if (!ppFullDisclosureText || $(fullBtnId).disabled) return;
      try { await navigator.clipboard.writeText(ppFullDisclosureText); } catch { }
      globalThis.JPUsage?.trackCopy('pending-pif');
      globalThis.JPWorkspaceCopyHistory?.record?.('Pending + PIF Full Script', ppFullDisclosureText);
      markChatStageCopied(fullBtnId);
      $(fullBtnId).textContent = 'Copied!';
      setTimeout(() => { if ($(fullBtnId)) $(fullBtnId).textContent = 'Copy Full Script'; }, 1600);
    };
  }
}

const ppFeeCalc = JPPaymentUtils.createPifFeeCalculatorController({
  getEl: $,
  ids: {
    pifInput: 'pp-pif-amount',
    epicInput: 'pp-epicamount',
    origInterestInput: 'pp-originterest',
    diffBadge: 'pp-diff-badge',
    diffFormula: 'pp-diff-calc-formula',
    diffNote: 'pp-diff-calc-note',
    calcFeeJump: 'pp-calc-fee-jump',
    adjBox: 'pp-interest-adj-box',
    procDiff: 'pp-adj-proc-diff',
    adjInterestVal: 'pp-adj-interest-val',
    adjInterestBadge: 'pp-adj-interest-badge',
    redIndicator: 'pp-adj-red-indicator',
    redGuidanceBox: 'pp-adj-red-guidance-box',
    guidanceAmountVal: 'pp-adj-guidance-amount-val',
    redFee: 'pp-adj-red-fee',
    redDiff: 'pp-adj-red-diff',
    notationCode: 'pp-adj-notation-code',
    notationStatus: 'pp-adj-notation-status',
    applyBtn: 'pp-adj-apply-btn',
    applyLabel: 'pp-adj-apply-label',
    copyFeeBtn: 'pp-copy-fee-notation',
    copyFeeLabel: 'pp-copy-fee-label',
    copyAdjFeeBtn: 'pp-copy-adj-fee-btn',
    copyAdjFeeLabel: 'pp-copy-adj-fee-label',
    copyAdjFeeDirectBtn: 'pp-copy-adj-fee-direct-btn',
    copyAdjDirectLabel: 'pp-copy-adj-direct-label',
    clearBtn: 'pp-adj-clear-btn',
  },
  diffBadgeSign: 'plain',
  diffZeroNote: 'Amounts match',
  diffHigherNote: () => 'EpicLoan is higher (Adjustment needed)',
  diffLowerNote: () => 'EpicLoan is lower',
  diffOnlyPifNote: 'Awaiting EpicLoan amount',
  diffOnlyEpicNote: 'Enter amounts above',
  diffOnlyPifFormula: pifCents => `Today's PIF (${formatCurrency(pifCents)}) - Enter EpicLoan amount to compare`,
  formatAdjBadge: adjResult => (adjResult.valid ? formatCurrency(adjResult.adjCents) : '$0.00'),
  invalidNotationDisplay: 'message',
  appliedLabel: 'Applied to Notation \u2713',
  appliedBtnClass: 'applied',
  hideClearWhenEmpty: true,
  autoOpenCondition: 'positive',
  isRestoring: () => isRestoringChatSlot,
  onStateChange: () => updatePendingPifNotation(),
});

function updatePendingPifFeeCalculator() {
  const res = ppFeeCalc.update();
  if (typeof syncChatFormDrawers === 'function') syncChatFormDrawers();
  return res;
}

function updatePendingPifNotation() {
  updatePendingPifFeeCalculator();

  const requestDate = $('pp-auth-date')?.value || '';
  const processDate = $('pp-debit-date')?.value || '';
  const pifAmount = $('pp-pif-amount')?.value || '';
  const method = $('pp-method')?.value || '';
  const dcDispute = $('pp-dc-dispute')?.value || 'NA';
  const achPolicy = $('pp-ach-policy')?.value || 'NA';
  const disclosure = $('pp-disclosure')?.value || '';
  const pendingNotify = $('pp-pending-notify')?.value || 'NA';
  const authEmail = $('pp-authemail')?.value || '';

  const outputEl = $('pp-pif-notation-output');
  const copyBtn = $('copy-pp-pif-notation');
  const bannerEl = $('pp-pif-notation-blocker-banner');
  const statusEl = $('pp-pif-notation-status');

  const rawNotation = generatePifNote({
    requestDate,
    processDate,
    pifAmount,
    paymentMethod: method,
    dcDisputeValidated: dcDispute,
    achPolicyReviewed: achPolicy,
    disclosureRead: disclosure,
    managedFees: ppFeeCalc.getState().appliedNotation,
    pendingNotify,
    authEmailSent: authEmail
  });
  const notationText = formatNotationWithTitle('PAY IN FULL', rawNotation);

  const requiredChecks = [
    { el: $('pp-auth-date'), label: 'Authorization Date', valid: Boolean(responseDate(requestDate)) },
    { el: $('pp-debit-date'), label: 'Debit Date', valid: Boolean(responseDate(processDate)) },
    { el: $('pp-pif-amount'), label: 'PIF Amount ($)', valid: Boolean(responseAmount(pifAmount)) },
    { el: $('pp-method'), label: 'Payment Method', valid: Boolean(method) },
    { el: $('pp-dc-dispute'), label: 'DC Dispute Flag Validated', valid: Boolean(dcDispute) },
    { el: $('pp-ach-policy'), label: 'ACH Bank Account Policy Reviewed', valid: Boolean(achPolicy) },
    { el: $('pp-disclosure'), label: 'Payment Disclosure Read', valid: Boolean(disclosure) },
    { el: $('pp-authemail'), label: 'Payment Authorization Email Sent', valid: Boolean(authEmail) }
  ];

  const missingLabels = requiredChecks.filter(c => !c.valid).map(c => c.label);
  const isComplete = missingLabels.length === 0;

  if (outputEl) {
    outputEl.value = isComplete ? notationText : '';
  }
  if (copyBtn) copyBtn.disabled = !isComplete;
  if (bannerEl) {
    if (isComplete) {
      bannerEl.hidden = true;
      bannerEl.textContent = '';
    } else {
      bannerEl.hidden = false;
      bannerEl.textContent = `Missing required fields for PAY IN FULL notation: ${missingLabels.join(', ')}`;
    }
  }
  if (statusEl) {
    statusEl.textContent = isComplete
      ? 'Ready to copy PAY IN FULL EpicLoan notation.'
      : 'Complete the Pay in Full notation fields on the left to generate the notation.';
  }
  const missingChecks = requiredChecks.filter(c => !c.valid);
  ppNoteMissingCount = missingChecks.length;
  renderChatStructuredNotation('pp-pif', isComplete ? notationText : '', missingChecks);
  if (typeof syncChatFormDrawers === 'function') syncChatFormDrawers();
  updatePendingPifProgress(ppScriptMissingCount, ppScriptReadyFlag, isComplete, ppNoteMissingCount);
}

if ($('pp-method')) {
  $('pp-method').addEventListener('change', () => {
    if (!isRestoringChatSlot && typeof updatePendingPif === 'function') updatePendingPif();
  });
}
for (const id of ['pp-epicamount', 'pp-originterest', 'pp-method', 'pp-dc-dispute', 'pp-ach-policy', 'pp-disclosure', 'pp-pending-notify', 'pp-authemail']) {
  if ($(id)) {
    $(id).addEventListener('input', updatePendingPifNotation);
    $(id).addEventListener('change', updatePendingPifNotation);
  }
}

async function copyPendingPifAdjustedFeeAmount() {
  return ppFeeCalc.copyAdjustedFee();
}

ppFeeCalc.bindEvents();
if ($('copy-pp-pif-notation')) {
  $('copy-pp-pif-notation').onclick = () => copyNotationOutput('pp-pif-notation-output', 'copy-pp-pif-notation', 'Copy Notation', 'pending-pif');
}
for (const id of ['pay-epicamount', 'pay-originterest', 'pay-method', 'pay-dc-dispute', 'pay-ach-policy', 'pay-disclosure', 'pay-pending', 'pay-authemail']) {
  if ($(id)) {
    $(id).addEventListener('input', updatePayoffNotation);
    $(id).addEventListener('change', updatePayoffNotation);
  }
}
payFeeCalc.bindEvents();

if ($('pay-date')) {
  $('pay-date').addEventListener('input', () => {
    manualPayDateSelected = true;
    updatePayDateWarning();
  });
  $('pay-date').addEventListener('change', () => {
    manualPayDateSelected = true;
    updatePayDateWarning();
  });
}
if ($('pay-brand')) $('pay-brand').addEventListener('change', () => {
  if ($('pay-phone')) $('pay-phone').value = resolveBrandPhone($('pay-brand').value);
  if (!isRestoringChatSlot && chatSlotsInitialized && chatSessionSlots[activeChatSlotIndex]) {
    chatSessionSlots[activeChatSlotIndex].brandTouched = true;
  }
  phoneNote();
  updateResponses();
  syncBrandQuickRefStrips($('pay-brand').value);
  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
});
if ($('pay-phone')) $('pay-phone').addEventListener('input', () => {
  const phone = $('pay-phone').value.trim();
  if (responsePhone(phone)) {
    brandPhones[$('pay-brand').value] = phone;
    try { localStorage.setItem(phoneStoreKey, JSON.stringify(brandPhones)); } catch { phoneStorageAvailable = false; }
    renderBrandCards();
    syncBrandQuickRefStrips($('pay-brand').value);
  }
  phoneNote();
  updateResponses();
});

// --- Unified Active Brand State (Phone Desk shared + Chat Desk per-slot override hints) ---
const PHONE_ACTIVE_BRAND_STORAGE_KEY = 'jp-workspace.active-phone-brand.v1';
const phoneBrandState = JPBrands.createBrandState({
  storageKey: PHONE_ACTIVE_BRAND_STORAGE_KEY,
  legacyKeys: ['jp-workspace.phone-scripts-brand.v1'],
  phoneResolver: resolveBrandPhone,
  defaultBrand: payoffBrands[0] || 'Minto Money',
});
globalThis.JPBrandState = phoneBrandState;

const CHAT_BRAND_OVERRIDE_FIELDS = [
  { id: 'pay-phone', kind: 'phone', onReset: () => { if (typeof phoneNote === 'function') phoneNote(); if (typeof updateResponses === 'function') updateResponses(); } },
  { id: 'pp-dba', kind: 'dba', onReset: () => { if (typeof updatePendingPif === 'function') updatePendingPif(); } },
  { id: 'pp-phone', kind: 'phone', onReset: () => { if (typeof updatePendingPif === 'function') updatePendingPif(); } },
  { id: 'sp-phone', kind: 'phone', onReset: () => { if (typeof updateSkipPayment === 'function') updateSkipPayment(); } },
  { id: 'tp-phone', kind: 'phone', onReset: () => { if (typeof updateTakePayment === 'function') updateTakePayment(); } },
  { id: 'rp-phone', kind: 'phone', onReset: () => { if (typeof updateReschedulePayment === 'function') updateReschedulePayment(); } },
];

function getActiveChatBrandDefaults() {
  const brand = payoffBrands.includes($('pay-brand')?.value) ? $('pay-brand').value : payoffBrands[0];
  return { name: brand, dba: brand, phone: JPBrands.getBrandPhone(brand) || resolveBrandPhone(brand) };
}

function syncBrandFieldOverrideHint(fieldSpec) {
  const input = $(fieldSpec.id);
  if (!input) return;
  const defaults = getActiveChatBrandDefaults();
  const expected = fieldSpec.kind === 'dba' ? defaults.dba : defaults.phone;
  const current = String(input.value || '').trim();
  const isCustom = Boolean(current && expected && current !== expected);
  if (input.dataset) input.dataset.brandCustom = isCustom ? 'true' : 'false';

  const parent = input.parentNode;
  if (!parent || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  let hint = parent.querySelector?.(`.brand-override-hint[data-override-for="${fieldSpec.id}"]`) || null;
  if (!hint && isCustom && typeof parent.appendChild === 'function') {
    hint = document.createElement('span');
    hint.className = 'brand-override-hint';
    hint.dataset.overrideFor = fieldSpec.id;
    hint.appendChild(document.createTextNode('Custom - '));
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'brand-override-reset-btn';
    resetBtn.textContent = 'Reset to brand';
    resetBtn.addEventListener('click', () => {
      const fresh = getActiveChatBrandDefaults();
      if (fieldSpec.id === 'pay-phone' && fresh.name && fresh.phone) {
        brandPhones[fresh.name] = fresh.phone;
        try { localStorage.setItem(phoneStoreKey, JSON.stringify(brandPhones)); } catch { }
      }
      input.value = fieldSpec.kind === 'dba' ? fresh.dba : fresh.phone;
      syncBrandFieldOverrideHint(fieldSpec);
      fieldSpec.onReset?.();
      if (typeof saveActiveChatSlot === 'function') saveActiveChatSlot();
    });
    hint.appendChild(resetBtn);
    parent.appendChild(hint);
  }
  if (hint) {
    hint.hidden = !isCustom;
  }
}

function syncAllChatBrandOverrideHints() {
  CHAT_BRAND_OVERRIDE_FIELDS.forEach(syncBrandFieldOverrideHint);
}

CHAT_BRAND_OVERRIDE_FIELDS.forEach(spec => {
  const input = $(spec.id);
  if (!input || typeof input.addEventListener !== 'function') return;
  const onEdit = () => {
    if (!isRestoringChatSlot) syncBrandFieldOverrideHint(spec);
  };
  input.addEventListener('input', onEdit);
  input.addEventListener('change', onEdit);
});

const brandQuickRefData = JPBrands.BRAND_QUICK_REF_DATA;

function getBrandQuickRef(brand) {
  const activeBrand = payoffBrands.includes(brand) ? brand : payoffBrands[0];
  const meta = brandQuickRefData[activeBrand] || brandQuickRefData[payoffBrands[0]];
  const phone = resolveBrandPhone(activeBrand);
  return {
    brand: activeBrand,
    phone,
    customerCarePhone: phone,
    fraudPhone: meta.fraudPhone || '',
    collectionsPhone: meta.collectionsPhone || '',
    supportEmail: meta.supportEmail || '',
    memberLoginUrl: meta.memberLoginUrl || '',
    mailingAddress: meta.mailingAddress || '',
    primaryColor: meta.primaryColor,
    secondaryColor: meta.secondaryColor,
    textOnPrimary: meta.textOnPrimary,
    logoPath: meta.logoPath,
    logoSvg: meta.logoSvg,
    cutoff: meta.cutoff,
    hours: meta.hours,
    note: meta.note
  };
}

function applyBrandThemeVars(el, info) {
  if (!el || !info || !el.style || typeof el.style.setProperty !== 'function') return;
  el.style.setProperty('--brand-primary', info.primaryColor);
  el.style.setProperty('--brand-secondary', info.secondaryColor);
  el.style.setProperty('--brand-text', info.textOnPrimary);
}

function createBrandLogoNode(info, size = 16) {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
  const wrap = document.createElement('span');
  wrap.className = 'brand-logo-wrap';
  wrap.style.width = `${size}px`;
  wrap.style.height = `${size}px`;
  wrap.setAttribute('aria-hidden', 'true');
  wrap.innerHTML = info?.logoSvg || '';
  return wrap;
}

function syncBrandQuickRefStrips(brand, opts = {}) {
  const silent = Boolean(opts && opts.silent);
  const activeBrand = payoffBrands.includes(brand) ? brand : ($('pay-brand')?.value || payoffBrands[0]);
  const info = getBrandQuickRef(activeBrand);
  const activeBrandPhone = resolveBrandPhone(activeBrand);
  if ($('pay-brand') && $('pay-brand').value !== activeBrand) {
    $('pay-brand').value = activeBrand;
    if ($('pay-phone')) $('pay-phone').value = activeBrandPhone;
    if (!silent) {
      if (typeof phoneNote === 'function') phoneNote();
      if (typeof updateResponses === 'function') updateResponses();
    }
  }
  if ($('rescind-dba')) $('rescind-dba').value = activeBrand;
  if ($('rescind-phone')) $('rescind-phone').value = activeBrandPhone;
  if ($('ar-dba')) $('ar-dba').value = activeBrand;
  if ($('sp-phone')) $('sp-phone').value = activeBrandPhone;
  if ($('tp-phone')) $('tp-phone').value = activeBrandPhone;
  if ($('rp-phone')) $('rp-phone').value = activeBrandPhone;
  if ($('pp-dba')) $('pp-dba').value = activeBrand;
  if ($('pp-phone')) $('pp-phone').value = activeBrandPhone;
  syncAllChatBrandOverrideHints();
  if (!silent) {
    if (typeof updateRescind === 'function' && $('rescind-view') && !$('rescind-view').hidden) updateRescind();
    if (typeof updateAchReinstatement === 'function' && $('ach-reinstatement-view') && !$('ach-reinstatement-view').hidden) updateAchReinstatement();
    if (typeof updateSkipPayment === 'function' && $('skip-payment-view') && !$('skip-payment-view').hidden) updateSkipPayment();
    if (typeof updateTakePayment === 'function' && $('take-payment-view') && !$('take-payment-view').hidden) updateTakePayment();
    if (typeof updateReschedulePayment === 'function' && $('reschedule-payment-view') && !$('reschedule-payment-view').hidden) updateReschedulePayment();
    if (typeof updatePendingPif === 'function' && $('pending-pif-view') && !$('pending-pif-view').hidden) updatePendingPif();
  }
  applyBrandThemeVars($('payoff-brand-toolbar'), info);
  applyBrandThemeVars($('chat-session-brand-row'), info);
  if ($('chat-brand-logo-badge')) {
    if ($('chat-brand-logo-badge').dataset) $('chat-brand-logo-badge').dataset.brand = info.brand;
    if (typeof $('chat-brand-logo-badge').innerHTML !== 'undefined') {
      $('chat-brand-logo-badge').innerHTML = info.logoSvg || '';
    }
  }
}


// --- 4-Slot Multi-Customer Chat Desk Session Tabs ---
const LEGACY_CHAT_SLOTS_STORAGE_KEY = 'jp_workspace_chat_slots_v1';
const CHAT_SLOTS_META_STORAGE_KEY = 'jp-workspace.chat-slots-meta.v1';
const CHAT_SLOT_COUNT = 4;
var activeChatSlotIndex = 0;
var isRestoringChatSlot = false;
var chatSlotsInitialized = false;

syncBrandQuickRefStrips($('pay-brand')?.value || payoffBrands[0], { silent: true });

function createEmptyChatSlot(today = getUsBusinessToday()) {
  const defaultBrand = payoffBrands[0];
  return {
    section: 'payoff',
    activeScript: 'payoff-pif',
    payoffMode: true,
    brand: defaultBrand,
    brandTouched: false,
    payName: '',
    payAmount: '$',
    payEpicAmount: '$',
    payAuthDate: today,
    payDate: getNextBusinessDay(today),
    manualPayDateSelected: false,
    payLastFour: '',
    payPhone: resolveBrandPhone(defaultBrand),
    payMethod: '',
    payScriptVersion: 'v1',
    payDcDispute: 'NA',
    payAchPolicy: 'NA',
    payDisclosure: 'Y',
    payPending: 'NA',
    payAuthEmail: 'Y',
    payOrigInterest: '$',
    payAdjustmentConfirmed: false,
    payCurrentAdjustmentNotation: '',
    payAppliedManagedFee: '',
    payAdjManualState: null,
    prevPayDiffNonZero: false,
    quoteAmount: '$',
    quoteDate: today,
    quoteDecision: '',
    quotePending: 'NA',
    raw: '',
    fmtSummary: '',
    fmtSummaryOpen: false,
    quickFill: null,
    label: 'short',
    timestamps: false,
    system: true,
    customer: '',
    agent: '',
    openingSpeaker: '',
    ltUpdateReason: '',
    ltRemainingPayments: '',
    ltAmountFinanced: '$',
    ltRegularPayment: '$',
    ltFirstPayDate: '',
    ltPifFirstDate: '$',
    ltApr: '',
    ltTermMonths: '',
    ltOrigStore: '',
    ltTransferStore: '',
    ltTransferReason: '',
    ltVbt: 'NA',
    ltMilBkDebt: '',
    ltCorrectPayDates: 'NA',
    ltVerifiedBanking: 'NA',
    ltTermsRead: '',
    ltESigned: '',
    ltFollowUpTime: '',
    loAmountFinanced: '$',
    loRegularPayment: '$',
    loFirstPayDate: '',
    loPifFirstDate: '$',
    loApr: '',
    loTermMonths: '',
    loQualAmount: '$',
    loAcceptedAmount: '$',
    loTermsRead: '',
    loESigned: '',
    loFollowUpTime: '',
    rescindSalutation: '',
    rescindName: '',
    rescindAmount: '$',
    rescindDebitDate: getNextBusinessDay(today),
    rescindAuthDate: today,
    rescindDba: defaultBrand,
    rescindPhone: resolveBrandPhone(defaultBrand),
    rescindReason: '',
    rescindFundingReceived: 'Y',
    rescindDisclosureRead: 'Y',
    rescindAuthEmail: 'Y',
    tuOrigPrincipal: '$',
    tuTopUpAmount: '$',
    tuTotalNewLoan: '$',
    tuTotalOverridden: false,
    tuRegularPayment: '$',
    tuFirstPayDate: '',
    tuPifFirstDate: '$',
    tuApr: '',
    tuTermMonths: '',
    tuTermsRead: '',
    tuESigned: '',
    tuFollowUpTime: '',
    fuTime: '',
    fuNumbers: '',
    fuDetails: '',
    spOrigDate: '',
    spFinalDate: '',
    spLastRegAmount: '$',
    spFinalAmount: '$',
    spFinalOverridden: false,
    spFinalAutoPopulated: false,
    spNextDate: '',
    spNextAmount: '$',
    spPhone: resolveBrandPhone(defaultBrand),
    spCourtesy: 'Y',
    spAddedFinal: 'Y',
    spAdvisedNext: 'Y',
    spEmailSent: 'Y',
    ppSalutation: '',
    ppName: '',
    ppPifAmount: '$',
    ppPendingAmount: '$',
    ppPayAmount: '$',
    ppDebitDate: '',
    ppLastFour: '',
    ppAuthDate: today,
    ppDba: defaultBrand,
    ppPhone: resolveBrandPhone(defaultBrand),
    ppEpicAmount: '$',
    ppOrigInterest: '$',
    ppMethod: '',
    ppDcDispute: 'NA',
    ppAchPolicy: 'NA',
    ppDisclosure: 'Y',
    ppPendingNotify: 'Y',
    ppAuthEmail: 'Y',
    ppScriptVersion: 'v1',
    ppAdjustmentConfirmed: false,
    ppCurrentAdjustmentNotation: '',
    ppAppliedManagedFee: '',
    ppAdjManualState: null,
    prevPpDiffNonZero: false,
    arSalutation: '',
    arName: '',
    arDate: today,
    arDba: defaultBrand,
    arSupervisor: '',
    arDisclosureRead: 'Y',
    chatOutputTabs: {},
    copiedStages: {}
  };
}

let chatSessionSlots = Array.from({ length: CHAT_SLOT_COUNT }, () => createEmptyChatSlot());

function isChatSlotPopulated(slot) {
  if (!slot) return false;
  return Boolean(
    slot.brandTouched ||
    String(slot.payName || '').trim() ||
    hasCurrencyDigits(slot.payAmount) ||
    hasCurrencyDigits(slot.payEpicAmount) ||
    hasCurrencyDigits(slot.payOrigInterest) ||
    hasCurrencyDigits(slot.quoteAmount) ||
    String(slot.payLastFour || '').trim() ||
    String(slot.payMethod || '').trim() ||
    (String(slot.payDisclosure || 'Y').trim() && String(slot.payDisclosure).trim() !== 'Y') ||
    (String(slot.payAuthEmail || 'Y').trim() && String(slot.payAuthEmail).trim() !== 'Y') ||
    String(slot.quoteDecision || '').trim() ||
    (String(slot.payPending || 'NA').trim() && String(slot.payPending).trim() !== 'NA') ||
    (String(slot.quotePending || 'NA').trim() && String(slot.quotePending).trim() !== 'NA') ||
    Boolean(slot.payAdjustmentConfirmed) ||
    hasCurrencyDigits(slot.ppEpicAmount) ||
    hasCurrencyDigits(slot.ppOrigInterest) ||
    String(slot.ppMethod || '').trim() ||
    Boolean(slot.ppAdjustmentConfirmed) ||
    String(slot.raw || '').trim() ||
    slot.activeScript === 'loan-transfers' ||
    String(slot.ltUpdateReason || '').trim() ||
    String(slot.ltRemainingPayments || '').trim() ||
    hasCurrencyDigits(slot.ltAmountFinanced) ||
    hasCurrencyDigits(slot.ltRegularPayment) ||
    String(slot.ltFirstPayDate || '').trim() ||
    hasCurrencyDigits(slot.ltPifFirstDate) ||
    String(slot.ltApr || '').trim() ||
    String(slot.ltTermMonths || '').trim() ||
    String(slot.ltOrigStore || '').trim() ||
    String(slot.ltTransferStore || '').trim() ||
    String(slot.ltTransferReason || '').trim() ||
    String(slot.ltMilBkDebt || '').trim() ||
    slot.activeScript === 'loan-originations' ||
    hasCurrencyDigits(slot.loAmountFinanced) ||
    hasCurrencyDigits(slot.loRegularPayment) ||
    String(slot.loFirstPayDate || '').trim() ||
    hasCurrencyDigits(slot.loPifFirstDate) ||
    String(slot.loApr || '').trim() ||
    String(slot.loTermMonths || '').trim() ||
    hasCurrencyDigits(slot.loQualAmount) ||
    hasCurrencyDigits(slot.loAcceptedAmount) ||
    slot.activeScript === 'rescind' ||
    String(slot.rescindName || '').trim() ||
    hasCurrencyDigits(slot.rescindAmount) ||
    String(slot.rescindReason || '').trim() ||
    slot.activeScript === 'ach-reinstatement' ||
    String(slot.arName || '').trim() ||
    String(slot.arSupervisor || '').trim() ||
    slot.activeScript === 'top-up' ||
    hasCurrencyDigits(slot.tuOrigPrincipal) ||
    hasCurrencyDigits(slot.tuTopUpAmount) ||
    hasCurrencyDigits(slot.tuTotalNewLoan) ||
    hasCurrencyDigits(slot.tuRegularPayment) ||
    String(slot.tuFirstPayDate || '').trim() ||
    hasCurrencyDigits(slot.tuPifFirstDate) ||
    String(slot.tuApr || '').trim() ||
    String(slot.tuTermMonths || '').trim() ||
    slot.activeScript === 'follow-up' ||
    String(slot.fuTime || '').trim() ||
    String(slot.fuNumbers || '').trim() ||
    String(slot.fuDetails || '').trim() ||
    slot.activeScript === 'skip-payment' ||
    String(slot.spOrigDate || '').trim() ||
    String(slot.spFinalDate || '').trim() ||
    hasCurrencyDigits(slot.spLastRegAmount) ||
    hasCurrencyDigits(slot.spFinalAmount) ||
    String(slot.spNextDate || '').trim() ||
    hasCurrencyDigits(slot.spNextAmount) ||
    slot.activeScript === 'pending-pif' ||
    String(slot.ppName || '').trim() ||
    hasCurrencyDigits(slot.ppPifAmount) ||
    hasCurrencyDigits(slot.ppPendingAmount) ||
    hasCurrencyDigits(slot.ppPayAmount) ||
    String(slot.ppDebitDate || '').trim() ||
    String(slot.ppLastFour || '').trim()
  );
}

function getBrandInitials(brand) {
  return String(brand || payoffBrands[0])
    .trim()
    .split(/\s+/)
    .map(w => w[0]?.toUpperCase() || '')
    .join('') || 'MM';
}

function formatChatSlotSummary(slot) {
  if (!slot || !isChatSlotPopulated(slot)) return 'Empty';
  const initials = getBrandInitials(slot.brand);
  const hasDetails = Boolean(
    String(slot.payName || '').trim() ||
    hasCurrencyDigits(slot.payAmount) ||
    hasCurrencyDigits(slot.payEpicAmount) ||
    hasCurrencyDigits(slot.payOrigInterest) ||
    hasCurrencyDigits(slot.quoteAmount) ||
    String(slot.payLastFour || '').trim() ||
    String(slot.payMethod || '').trim() ||
    (String(slot.payDisclosure || 'Y').trim() && String(slot.payDisclosure).trim() !== 'Y') ||
    (String(slot.payAuthEmail || 'Y').trim() && String(slot.payAuthEmail).trim() !== 'Y') ||
    String(slot.quoteDecision || '').trim() ||
    (String(slot.payPending || 'NA').trim() && String(slot.payPending).trim() !== 'NA') ||
    (String(slot.quotePending || 'NA').trim() && String(slot.quotePending).trim() !== 'NA') ||
    Boolean(slot.payAdjustmentConfirmed) ||
    hasCurrencyDigits(slot.ppEpicAmount) ||
    hasCurrencyDigits(slot.ppOrigInterest) ||
    String(slot.ppMethod || '').trim() ||
    Boolean(slot.ppAdjustmentConfirmed) ||
    String(slot.raw || '').trim() ||
    String(slot.spOrigDate || '').trim() ||
    String(slot.spFinalDate || '').trim() ||
    hasCurrencyDigits(slot.spLastRegAmount) ||
    hasCurrencyDigits(slot.spFinalAmount) ||
    String(slot.spNextDate || '').trim() ||
    hasCurrencyDigits(slot.spNextAmount) ||
    slot.activeScript === 'pending-pif' ||
    String(slot.ppName || '').trim() ||
    hasCurrencyDigits(slot.ppPifAmount) ||
    hasCurrencyDigits(slot.ppPendingAmount) ||
    hasCurrencyDigits(slot.ppPayAmount) ||
    String(slot.ppDebitDate || '').trim() ||
    String(slot.ppLastFour || '').trim() ||
    slot.activeScript === 'ach-reinstatement' ||
    String(slot.arName || '').trim() ||
    String(slot.arSupervisor || '').trim()
  );
  if (!hasDetails && slot.brandTouched) {
    return slot.brand || payoffBrands[0];
  }
  const modeLabel = slot.activeScript === 'pending-pif'
    ? 'Pending + PIF'
    : slot.activeScript === 'ach-reinstatement'
      ? 'ACH Reinstatement'
    : slot.activeScript === 'reschedule-payment'
      ? 'Reschedule'
      : slot.activeScript === 'take-payment'
        ? 'Take a Payment'
        : slot.activeScript === 'skip-payment'
          ? 'Skip Payment'
    : slot.activeScript === 'follow-up'
      ? 'Follow Up'
      : slot.activeScript === 'top-up'
        ? "Top Up's"
        : slot.activeScript === 'rescind'
          ? 'Rescind'
          : slot.activeScript === 'loan-originations'
            ? 'Loan Origination'
            : slot.activeScript === 'loan-transfers'
              ? 'Loan Transfer'
              : (slot.section === 'formatter' && String(slot.raw || '').trim() && !String(slot.payName || '').trim() && !hasCurrencyDigits(slot.payAmount) && !hasCurrencyDigits(slot.quoteAmount))
                ? 'Formatter'
                : (slot.payoffMode ? 'Payoff' : 'PIF Quote');
  const name = String(
    slot.payName ||
    slot.ppName ||
    slot.tpCustomerName ||
    slot.rpCustomerName ||
    slot.rescindName ||
    slot.arName ||
    ''
  ).trim();
  return name ? `${name} \u2022 ${initials} \u2022 ${modeLabel}` : `${initials} \u2022 ${modeLabel}`;
}

function serializeChatSlotMeta(slot) {
  const rawSection = String(slot?.section || '').trim();
  const section = (rawSection === 'payoff' || rawSection === 'quote' || rawSection === 'formatter')
    ? rawSection
    : 'payoff';
  const rawBrand = String(slot?.brand || '').trim();
  const brand = payoffBrands.includes(rawBrand) ? rawBrand : payoffBrands[0];
  const payScriptVersion = slot?.payScriptVersion === 'v2' ? 'v2' : 'v1';
  const activeScript = (typeof slot?.activeScript === 'string' && slot.activeScript.trim())
    ? slot.activeScript.trim()
    : 'payoff-pif';
  return {
    section,
    activeScript,
    payoffMode: Boolean(slot?.payoffMode),
    brand,
    brandTouched: Boolean(slot?.brandTouched),
    payScriptVersion,
  };
}

function persistChatSlots() {
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (typeof sessionStorage.setItem === 'function') {
        sessionStorage.setItem(CHAT_SLOTS_META_STORAGE_KEY, JSON.stringify({
          activeIndex: activeChatSlotIndex,
          slots: chatSessionSlots.map(serializeChatSlotMeta),
        }));
      }
      if (typeof sessionStorage.removeItem === 'function') {
        sessionStorage.removeItem(LEGACY_CHAT_SLOTS_STORAGE_KEY);
      }
    }
  } catch { }
}

function snapshotActiveChatSlot() {
  const prev = chatSessionSlots[activeChatSlotIndex] || createEmptyChatSlot();
  const inChatTool = currentSection === 'formatter' || currentSection === 'payoff' || currentSection === 'quote';
  const nextPayoffMode = $('pay-tab') ? $('pay-tab').classList?.contains('active') : (currentSection === 'quote' ? false : prev.payoffMode);
  const brand = $('pay-brand')?.value || prev.brand || payoffBrands[0];
  chatSessionSlots[activeChatSlotIndex] = {
    section: inChatTool ? currentSection : (prev.section || 'payoff'),
    activeScript: activeChatScriptId || prev.activeScript || 'payoff-pif',
    payoffMode: Boolean(nextPayoffMode),
    brand,
    brandTouched: Boolean(prev.brandTouched || (brand !== prev.brand && chatSlotsInitialized)),
    payName: $('pay-name') ? $('pay-name').value : prev.payName,
    payAmount: $('pay-amount') ? $('pay-amount').value : prev.payAmount,
    payEpicAmount: $('pay-epicamount') ? $('pay-epicamount').value : prev.payEpicAmount,
    payAuthDate: $('pay-authdate') ? $('pay-authdate').value : prev.payAuthDate,
    payDate: $('pay-date') ? $('pay-date').value : prev.payDate,
    manualPayDateSelected: Boolean(manualPayDateSelected),
    payLastFour: $('pay-lastfour') ? $('pay-lastfour').value : prev.payLastFour,
    payPhone: $('pay-phone') ? $('pay-phone').value : prev.payPhone,
    payMethod: $('pay-method') ? $('pay-method').value : prev.payMethod,
    payScriptVersion: payScriptVersion || 'v1',
    payDcDispute: $('pay-dc-dispute') ? $('pay-dc-dispute').value : prev.payDcDispute,
    payAchPolicy: $('pay-ach-policy') ? $('pay-ach-policy').value : prev.payAchPolicy,
    payDisclosure: $('pay-disclosure') ? $('pay-disclosure').value : prev.payDisclosure,
    payPending: $('pay-pending') ? $('pay-pending').value : prev.payPending,
    payAuthEmail: $('pay-authemail') ? $('pay-authemail').value : prev.payAuthEmail,
    payOrigInterest: $('pay-originterest') ? $('pay-originterest').value : prev.payOrigInterest,
    payAdjustmentConfirmed: Boolean(payFeeCalc.getState().confirmed),
    payCurrentAdjustmentNotation: payFeeCalc.getState().currentNotation || '',
    payAppliedManagedFee: payFeeCalc.getState().appliedNotation || '',
    payAdjManualState: payFeeCalc.getState().manualState ?? null,
    prevPayDiffNonZero: Boolean(payFeeCalc.getState().prevDiffTrigger),
    quoteAmount: $('quote-amount') ? $('quote-amount').value : prev.quoteAmount,
    quoteDate: $('quote-date') ? $('quote-date').value : prev.quoteDate,
    quotePendingMode: activePayoffSubMode === 'quote-pending',
    quotePendingAmount: $('quote-pending-amount') ? $('quote-pending-amount').value : prev.quotePendingAmount,
    quotePendingDate: $('quote-pending-date') ? $('quote-pending-date').value : prev.quotePendingDate,
    quoteDecision: $('quote-decision') ? $('quote-decision').value : prev.quoteDecision,
    quotePending: $('quote-pending') ? $('quote-pending').value : prev.quotePending,
    raw: $('raw') ? $('raw').value : prev.raw,
    fmtSummary: $('fmt-summary-output') ? $('fmt-summary-output').value : (prev.fmtSummary || ''),
    fmtSummaryOpen: $('fmt-summary-box') ? !$('fmt-summary-box').hidden : Boolean(prev.fmtSummaryOpen),
    quickFill: activeChatQuickFillState ? { ...activeChatQuickFillState } : null,
    label: $('label') ? $('label').value : prev.label,
    timestamps: $('timestamps') ? Boolean($('timestamps').checked) : Boolean(prev.timestamps),
    system: $('system') ? Boolean($('system').checked) : Boolean(prev.system),
    customer: $('customer') ? $('customer').value : prev.customer,
    agent: $('agent') ? $('agent').value : prev.agent,
    openingSpeaker: $('opening-speaker') ? $('opening-speaker').value : prev.openingSpeaker,
    ltUpdateReason: $('lt-update-reason') ? $('lt-update-reason').value : prev.ltUpdateReason,
    ltRemainingPayments: $('lt-remaining-payments') ? $('lt-remaining-payments').value : prev.ltRemainingPayments,
    ltAmountFinanced: $('lt-amount-financed') ? $('lt-amount-financed').value : prev.ltAmountFinanced,
    ltRegularPayment: $('lt-regular-payment') ? $('lt-regular-payment').value : prev.ltRegularPayment,
    ltFirstPayDate: $('lt-first-pay-date') ? $('lt-first-pay-date').value : prev.ltFirstPayDate,
    ltPifFirstDate: $('lt-pif-first-date') ? $('lt-pif-first-date').value : prev.ltPifFirstDate,
    ltApr: $('lt-apr') ? $('lt-apr').value : prev.ltApr,
    ltTermMonths: $('lt-term-months') ? $('lt-term-months').value : prev.ltTermMonths,
    ltOrigStore: $('lt-orig-store') ? $('lt-orig-store').value : prev.ltOrigStore,
    ltTransferStore: $('lt-transfer-store') ? $('lt-transfer-store').value : prev.ltTransferStore,
    ltTransferReason: $('lt-transfer-reason') ? $('lt-transfer-reason').value : prev.ltTransferReason,
    ltVbt: $('lt-vbt') ? $('lt-vbt').value : (prev.ltVbt || 'NA'),
    ltMilBkDebt: $('lt-mil-bk-debt') ? $('lt-mil-bk-debt').value : (prev.ltMilBkDebt || prev.ltNotMilitary || prev.ltNotBankruptcy || prev.ltNotDebtConsol || ''),
    ltCorrectPayDates: $('lt-correct-paydates') ? $('lt-correct-paydates').value : (prev.ltCorrectPayDates || 'NA'),
    ltVerifiedBanking: $('lt-verified-banking') ? $('lt-verified-banking').value : (prev.ltVerifiedBanking || 'NA'),
    ltTermsRead: $('lt-terms-read') ? $('lt-terms-read').value : prev.ltTermsRead,
    ltESigned: $('lt-esigned') ? $('lt-esigned').value : prev.ltESigned,
    ltFollowUpTime: $('lt-followup-time') ? $('lt-followup-time').value : prev.ltFollowUpTime,
    loAmountFinanced: $('lo-amount-financed') ? $('lo-amount-financed').value : prev.loAmountFinanced,
    loRegularPayment: $('lo-regular-payment') ? $('lo-regular-payment').value : prev.loRegularPayment,
    loFirstPayDate: $('lo-first-pay-date') ? $('lo-first-pay-date').value : prev.loFirstPayDate,
    loPifFirstDate: $('lo-pif-first-date') ? $('lo-pif-first-date').value : prev.loPifFirstDate,
    loApr: $('lo-apr') ? $('lo-apr').value : prev.loApr,
    loTermMonths: $('lo-term-months') ? $('lo-term-months').value : prev.loTermMonths,
    loQualAmount: $('lo-qual-amount') ? $('lo-qual-amount').value : prev.loQualAmount,
    loAcceptedAmount: $('lo-accepted-amount') ? $('lo-accepted-amount').value : prev.loAcceptedAmount,
    loTermsRead: $('lo-terms-read') ? $('lo-terms-read').value : prev.loTermsRead,
    loESigned: $('lo-esigned') ? $('lo-esigned').value : prev.loESigned,
    loFollowUpTime: $('lo-followup-time') ? $('lo-followup-time').value : prev.loFollowUpTime,
    rescindSalutation: $('rescind-salutation') ? $('rescind-salutation').value : prev.rescindSalutation,
    rescindName: $('rescind-name') ? $('rescind-name').value : prev.rescindName,
    rescindAmount: $('rescind-amount') ? $('rescind-amount').value : prev.rescindAmount,
    rescindDebitDate: $('rescind-debit-date') ? $('rescind-debit-date').value : prev.rescindDebitDate,
    rescindAuthDate: $('rescind-auth-date') ? $('rescind-auth-date').value : prev.rescindAuthDate,
    rescindDba: $('rescind-dba') ? $('rescind-dba').value : prev.rescindDba,
    rescindPhone: $('rescind-phone') ? $('rescind-phone').value : prev.rescindPhone,
    rescindReason: $('rescind-reason') ? $('rescind-reason').value : prev.rescindReason,
    rescindFundingReceived: $('rescind-funding-received') ? $('rescind-funding-received').value : (prev.rescindFundingReceived || 'Y'),
    rescindDisclosureRead: $('rescind-disclosure-read') ? $('rescind-disclosure-read').value : (prev.rescindDisclosureRead || 'Y'),
    rescindAuthEmail: $('rescind-auth-email') ? $('rescind-auth-email').value : (prev.rescindAuthEmail || 'Y'),
    arSalutation: $('ar-salutation') ? $('ar-salutation').value : prev.arSalutation,
    arName: $('ar-name') ? $('ar-name').value : prev.arName,
    arDate: $('ar-date') ? $('ar-date').value : prev.arDate,
    arDba: $('ar-dba') ? $('ar-dba').value : prev.arDba,
    arSupervisor: $('ar-supervisor') ? $('ar-supervisor').value : prev.arSupervisor,
    arDisclosureRead: $('ar-disclosure-read') ? $('ar-disclosure-read').value : (prev.arDisclosureRead || 'Y'),
    tuOrigPrincipal: $('tu-orig-principal') ? $('tu-orig-principal').value : prev.tuOrigPrincipal,
    tuTopUpAmount: $('tu-topup-amount') ? $('tu-topup-amount').value : prev.tuTopUpAmount,
    tuTotalNewLoan: $('tu-total-new-loan') ? $('tu-total-new-loan').value : prev.tuTotalNewLoan,
    tuTotalOverridden: Boolean(tuTotalOverridden),
    tuRegularPayment: $('tu-regular-payment') ? $('tu-regular-payment').value : prev.tuRegularPayment,
    tuFirstPayDate: $('tu-first-pay-date') ? $('tu-first-pay-date').value : prev.tuFirstPayDate,
    tuPifFirstDate: $('tu-pif-first-date') ? $('tu-pif-first-date').value : prev.tuPifFirstDate,
    tuApr: $('tu-apr') ? $('tu-apr').value : prev.tuApr,
    tuTermMonths: $('tu-term-months') ? $('tu-term-months').value : prev.tuTermMonths,
    tuTermsRead: $('tu-terms-read') ? $('tu-terms-read').value : prev.tuTermsRead,
    tuESigned: $('tu-esigned') ? $('tu-esigned').value : prev.tuESigned,
    tuFollowUpTime: $('tu-followup-time') ? $('tu-followup-time').value : prev.tuFollowUpTime,
    fuTime: $('fu-time') ? $('fu-time').value : prev.fuTime,
    fuNumbers: $('fu-numbers') ? $('fu-numbers').value : prev.fuNumbers,
    fuDetails: $('fu-details') ? $('fu-details').value : prev.fuDetails,
    spOrigDate: $('sp-orig-date') ? $('sp-orig-date').value : prev.spOrigDate,
    spFinalDate: $('sp-final-date') ? $('sp-final-date').value : prev.spFinalDate,
    spLastRegAmount: $('sp-last-reg-amount') ? $('sp-last-reg-amount').value : prev.spLastRegAmount,
    spFinalAmount: $('sp-final-amount') ? $('sp-final-amount').value : prev.spFinalAmount,
    spFinalOverridden: Boolean(spFinalOverridden),
    spFinalAutoPopulated: Boolean(spFinalAutoPopulated),
    spNextDate: $('sp-next-date') ? $('sp-next-date').value : prev.spNextDate,
    spNextAmount: $('sp-next-amount') ? $('sp-next-amount').value : prev.spNextAmount,
    spPhone: $('sp-phone') ? $('sp-phone').value : prev.spPhone,
    spCourtesy: $('sp-courtesy') ? $('sp-courtesy').value : (prev.spCourtesy || 'Y'),
    spAddedFinal: $('sp-added-final') ? $('sp-added-final').value : (prev.spAddedFinal || 'Y'),
    spAdvisedNext: $('sp-advised-next') ? $('sp-advised-next').value : (prev.spAdvisedNext || 'Y'),
    spEmailSent: $('sp-email-sent') ? $('sp-email-sent').value : (prev.spEmailSent || 'Y'),
    tpCustomerName: $('tp-customer-name') ? $('tp-customer-name').value : prev.tpCustomerName,
    tpAmount: $('tp-amount') ? $('tp-amount').value : prev.tpAmount,
    tpPaymentDate: $('tp-payment-date') ? $('tp-payment-date').value : prev.tpPaymentDate,
    tpAuthDate: $('tp-auth-date') ? $('tp-auth-date').value : prev.tpAuthDate,
    tpMethod: $('tp-method') ? $('tp-method').value : (prev.tpMethod || 'ACH'),
    tpLast4: $('tp-last4') ? $('tp-last4').value : prev.tpLast4,
    tpPhone: $('tp-phone') ? $('tp-phone').value : prev.tpPhone,
    tpManagedFees: $('tp-managed-fees') ? $('tp-managed-fees').value : (prev.tpManagedFees || 'NA'),
    tpEmailSent: $('tp-email-sent') ? $('tp-email-sent').value : (prev.tpEmailSent || 'Y'),
    tpDisclosureRead: $('tp-disclosure-read') ? $('tp-disclosure-read').value : (prev.tpDisclosureRead || 'Y'),
    rpCustomerName: $('rp-customer-name') ? $('rp-customer-name').value : prev.rpCustomerName,
    rpOrigDate: $('rp-orig-date') ? $('rp-orig-date').value : prev.rpOrigDate,
    rpNewDate: $('rp-new-date') ? $('rp-new-date').value : prev.rpNewDate,
    rpAmount: $('rp-amount') ? $('rp-amount').value : prev.rpAmount,
    rpMethod: $('rp-method') ? $('rp-method').value : (prev.rpMethod || 'bank account'),
    rpLast4: $('rp-last4') ? $('rp-last4').value : prev.rpLast4,
    rpAuthDate: $('rp-auth-date') ? $('rp-auth-date').value : prev.rpAuthDate,
    rpNextDate: $('rp-next-date') ? $('rp-next-date').value : prev.rpNextDate,
    rpNextAmount: $('rp-next-amount') ? $('rp-next-amount').value : prev.rpNextAmount,
    rpNextAmountOverridden: Boolean(rpNextAmountOverridden),
    rpPhone: $('rp-phone') ? $('rp-phone').value : prev.rpPhone,
    rpUnderstood: $('rp-understood') ? $('rp-understood').value : (prev.rpUnderstood || 'Y'),
    rpManagedFees: $('rp-managed-fees') ? $('rp-managed-fees').value : (prev.rpManagedFees || 'NA'),
    rpEmailSent: $('rp-email-sent') ? $('rp-email-sent').value : (prev.rpEmailSent || 'Y'),
    rpDisclosureRead: $('rp-disclosure-read') ? $('rp-disclosure-read').value : (prev.rpDisclosureRead || 'Y'),
    ppSalutation: $('pp-salutation') ? $('pp-salutation').value : prev.ppSalutation,
    ppName: $('pp-name') ? $('pp-name').value : prev.ppName,
    ppPifAmount: $('pp-pif-amount') ? $('pp-pif-amount').value : prev.ppPifAmount,
    ppPendingAmount: $('pp-pending-amount') ? $('pp-pending-amount').value : prev.ppPendingAmount,
    ppPayAmount: $('pp-pay-amount') ? $('pp-pay-amount').value : prev.ppPayAmount,
    ppDebitDate: $('pp-debit-date') ? $('pp-debit-date').value : prev.ppDebitDate,
    ppLastFour: $('pp-lastfour') ? $('pp-lastfour').value : prev.ppLastFour,
    ppAuthDate: $('pp-auth-date') ? $('pp-auth-date').value : prev.ppAuthDate,
    ppDba: $('pp-dba') ? $('pp-dba').value : prev.ppDba,
    ppPhone: $('pp-phone') ? $('pp-phone').value : prev.ppPhone,
    ppEpicAmount: $('pp-epicamount') ? $('pp-epicamount').value : prev.ppEpicAmount,
    ppOrigInterest: $('pp-originterest') ? $('pp-originterest').value : prev.ppOrigInterest,
    ppMethod: $('pp-method') ? $('pp-method').value : prev.ppMethod,
    ppDcDispute: $('pp-dc-dispute') ? $('pp-dc-dispute').value : (prev.ppDcDispute || 'NA'),
    ppAchPolicy: $('pp-ach-policy') ? $('pp-ach-policy').value : (prev.ppAchPolicy || 'NA'),
    ppDisclosure: $('pp-disclosure') ? $('pp-disclosure').value : (prev.ppDisclosure || 'Y'),
    ppPendingNotify: $('pp-pending-notify') ? $('pp-pending-notify').value : (prev.ppPendingNotify || 'Y'),
    ppAuthEmail: $('pp-authemail') ? $('pp-authemail').value : (prev.ppAuthEmail || 'Y'),
    ppScriptVersion: ppScriptVersion || 'v1',
    ppAdjustmentConfirmed: Boolean(ppFeeCalc.getState().confirmed),
    ppCurrentAdjustmentNotation: ppFeeCalc.getState().currentNotation || '',
    ppAppliedManagedFee: ppFeeCalc.getState().appliedNotation || '',
    ppAdjManualState: ppFeeCalc.getState().manualState ?? null,
    prevPpDiffNonZero: Boolean(ppFeeCalc.getState().prevDiffTrigger),
    chatOutputTabs: { ...chatOutputTabs },
    copiedStages: { ...chatCopiedStages }
  };
  persistChatSlots();
}

function loadChatSlotIntoDom(slot, { switchSection = true } = {}) {
  if (!slot) return;
  isRestoringChatSlot = true;
  try {
    const activeBrand = payoffBrands.includes(slot.brand) ? slot.brand : payoffBrands[0];
    if ($('pay-brand')) $('pay-brand').value = activeBrand;
    if ($('pay-phone')) {
      $('pay-phone').value = slot.payPhone || resolveBrandPhone(activeBrand);
    }
    if ($('pay-name')) $('pay-name').value = slot.payName ?? '';
    if ($('pay-amount')) $('pay-amount').value = slot.payAmount || '$';
    if ($('pay-epicamount')) $('pay-epicamount').value = slot.payEpicAmount || '$';
    if ($('pay-authdate')) setDateInputValue($('pay-authdate'), slot.payAuthDate || getUsBusinessToday());
    if ($('pay-date')) setDateInputValue($('pay-date'), slot.payDate || getNextBusinessDay(getUsBusinessToday()));
    manualPayDateSelected = Boolean(slot.manualPayDateSelected);
    if ($('pay-lastfour')) $('pay-lastfour').value = slot.payLastFour ?? '';
    if ($('pay-method')) $('pay-method').value = slot.payMethod ?? '';
    if (typeof setPayScriptVersion === 'function') setPayScriptVersion(slot.payScriptVersion || 'v1');
    if ($('pay-dc-dispute')) $('pay-dc-dispute').value = slot.payDcDispute || 'NA';
    if ($('pay-ach-policy')) $('pay-ach-policy').value = slot.payAchPolicy || 'NA';
    if ($('pay-disclosure')) $('pay-disclosure').value = slot.payDisclosure || 'Y';
    if ($('pay-pending')) $('pay-pending').value = slot.payPending || 'NA';
    if ($('pay-authemail')) $('pay-authemail').value = slot.payAuthEmail || 'Y';
    if ($('pay-originterest')) $('pay-originterest').value = slot.payOrigInterest || '$';

    payFeeCalc.setState({
      confirmed: Boolean(slot.payAdjustmentConfirmed),
      currentNotation: slot.payCurrentAdjustmentNotation || '',
      appliedNotation: slot.payAppliedManagedFee || '',
      manualState: slot.payAdjManualState ?? null,
      prevDiffTrigger: Boolean(slot.prevPayDiffNonZero),
    });

    if ($('quote-amount')) $('quote-amount').value = slot.quoteAmount || '$';
    if ($('quote-date')) setDateInputValue($('quote-date'), slot.quoteDate || getUsBusinessToday());
    if ($('quote-pending-amount')) $('quote-pending-amount').value = slot.quotePendingAmount || '$';
    if ($('quote-pending-date')) setDateInputValue($('quote-pending-date'), slot.quotePendingDate ?? '', { preserveRaw: true });
    if ($('quote-decision')) $('quote-decision').value = slot.quoteDecision ?? '';
    if ($('quote-pending')) $('quote-pending').value = slot.quotePending || 'NA';

    if ($('raw')) $('raw').value = slot.raw ?? '';
    if ($('fmt-summary-output')) $('fmt-summary-output').value = slot.fmtSummary ?? '';
    if ($('fmt-summary-box')) $('fmt-summary-box').hidden = !(slot.fmtSummaryOpen && String(slot.fmtSummary || '').trim());
    activeChatQuickFillState = (slot.quickFill && typeof slot.quickFill === 'object') ? { ...slot.quickFill } : null;
    if ($('qf-name')) $('qf-name').value = activeChatQuickFillState?.name || '';
    if ($('qf-last4')) $('qf-last4').value = activeChatQuickFillState?.last4 || '';
    if ($('qf-amount')) $('qf-amount').value = activeChatQuickFillState?.amount || '$';
    if ($('qf-pending-amount')) $('qf-pending-amount').value = activeChatQuickFillState?.pendingAmount || '$';
    if ($('qf-pay-date')) $('qf-pay-date').value = activeChatQuickFillState?.payDate || '';
    if ($('qf-auth-date')) $('qf-auth-date').value = activeChatQuickFillState?.authDate || '';
    if (typeof syncChatQuickFillUi === 'function') syncChatQuickFillUi();
    if ($('label') && slot.label) $('label').value = slot.label;
    if ($('timestamps')) $('timestamps').checked = Boolean(slot.timestamps);
    if ($('system')) $('system').checked = slot.system !== undefined ? Boolean(slot.system) : true;
    if ($('customer')) $('customer').value = slot.customer ?? '';
    if ($('agent')) $('agent').value = slot.agent ?? '';
    if ($('opening-speaker')) $('opening-speaker').value = slot.openingSpeaker ?? '';

    if ($('lt-update-reason')) $('lt-update-reason').value = slot.ltUpdateReason ?? '';
    if ($('lt-remaining-payments')) $('lt-remaining-payments').value = slot.ltRemainingPayments ?? '';
    if ($('lt-amount-financed')) $('lt-amount-financed').value = slot.ltAmountFinanced || '$';
    if ($('lt-regular-payment')) $('lt-regular-payment').value = slot.ltRegularPayment || '$';
    if ($('lt-first-pay-date')) setDateInputValue($('lt-first-pay-date'), slot.ltFirstPayDate ?? '');
    if ($('lt-pif-first-date')) $('lt-pif-first-date').value = slot.ltPifFirstDate || '$';
    if ($('lt-apr')) $('lt-apr').value = slot.ltApr ?? '';
    if ($('lt-term-months')) $('lt-term-months').value = slot.ltTermMonths ?? '';
    if ($('lt-orig-store')) $('lt-orig-store').value = slot.ltOrigStore ?? '';
    if ($('lt-transfer-store')) $('lt-transfer-store').value = slot.ltTransferStore ?? '';
    if ($('lt-transfer-reason')) $('lt-transfer-reason').value = slot.ltTransferReason ?? '';
    if ($('lt-vbt')) $('lt-vbt').value = slot.ltVbt || 'NA';
    if ($('lt-mil-bk-debt')) $('lt-mil-bk-debt').value = slot.ltMilBkDebt || slot.ltNotMilitary || slot.ltNotBankruptcy || slot.ltNotDebtConsol || '';
    if ($('lt-correct-paydates')) $('lt-correct-paydates').value = slot.ltCorrectPayDates || 'NA';
    if ($('lt-verified-banking')) $('lt-verified-banking').value = slot.ltVerifiedBanking || 'NA';
    if ($('lt-terms-read')) $('lt-terms-read').value = slot.ltTermsRead ?? '';
    if ($('lt-esigned')) $('lt-esigned').value = slot.ltESigned ?? '';
    if ($('lt-followup-time')) $('lt-followup-time').value = slot.ltFollowUpTime ?? '';

    if ($('lo-amount-financed')) $('lo-amount-financed').value = slot.loAmountFinanced || '$';
    if ($('lo-regular-payment')) $('lo-regular-payment').value = slot.loRegularPayment || '$';
    if ($('lo-first-pay-date')) setDateInputValue($('lo-first-pay-date'), slot.loFirstPayDate ?? '');
    if ($('lo-pif-first-date')) $('lo-pif-first-date').value = slot.loPifFirstDate || '$';
    if ($('lo-apr')) $('lo-apr').value = slot.loApr ?? '';
    if ($('lo-term-months')) $('lo-term-months').value = slot.loTermMonths ?? '';
    if ($('lo-qual-amount')) $('lo-qual-amount').value = slot.loQualAmount || '$';
    if ($('lo-accepted-amount')) $('lo-accepted-amount').value = slot.loAcceptedAmount || '$';
    if ($('lo-terms-read')) $('lo-terms-read').value = slot.loTermsRead ?? '';
    if ($('lo-esigned')) $('lo-esigned').value = slot.loESigned ?? '';
    if ($('lo-followup-time')) $('lo-followup-time').value = slot.loFollowUpTime ?? '';

    if ($('rescind-salutation')) $('rescind-salutation').value = slot.rescindSalutation ?? '';
    if ($('rescind-name')) $('rescind-name').value = slot.rescindName ?? '';
    if ($('rescind-amount')) $('rescind-amount').value = slot.rescindAmount || '$';
    if ($('rescind-debit-date')) setDateInputValue($('rescind-debit-date'), slot.rescindDebitDate || getNextBusinessDay(getUsBusinessToday()));
    if ($('rescind-auth-date')) setDateInputValue($('rescind-auth-date'), slot.rescindAuthDate || getUsBusinessToday());
    if ($('rescind-dba')) $('rescind-dba').value = slot.rescindDba || activeBrand;
    if ($('rescind-phone')) $('rescind-phone').value = slot.rescindPhone || resolveBrandPhone(activeBrand);
    if ($('rescind-reason')) $('rescind-reason').value = slot.rescindReason ?? '';
    if ($('rescind-funding-received')) $('rescind-funding-received').value = slot.rescindFundingReceived || 'Y';
    if ($('rescind-disclosure-read')) $('rescind-disclosure-read').value = slot.rescindDisclosureRead || 'Y';
    if ($('rescind-auth-email')) $('rescind-auth-email').value = slot.rescindAuthEmail || 'Y';

    if ($('ar-salutation')) $('ar-salutation').value = slot.arSalutation ?? '';
    if ($('ar-name')) $('ar-name').value = slot.arName ?? '';
    if ($('ar-date')) setDateInputValue($('ar-date'), slot.arDate || getUsBusinessToday());
    if ($('ar-dba')) $('ar-dba').value = slot.arDba || activeBrand;
    if ($('ar-supervisor')) $('ar-supervisor').value = slot.arSupervisor ?? '';
    if ($('ar-disclosure-read')) $('ar-disclosure-read').value = slot.arDisclosureRead || 'Y';

    tuTotalOverridden = Boolean(slot.tuTotalOverridden);
    if ($('tu-orig-principal')) $('tu-orig-principal').value = slot.tuOrigPrincipal || '$';
    if ($('tu-topup-amount')) $('tu-topup-amount').value = slot.tuTopUpAmount || '$';
    if ($('tu-total-new-loan')) $('tu-total-new-loan').value = slot.tuTotalNewLoan || '$';
    if ($('tu-regular-payment')) $('tu-regular-payment').value = slot.tuRegularPayment || '$';
    if ($('tu-first-pay-date')) setDateInputValue($('tu-first-pay-date'), slot.tuFirstPayDate ?? '');
    if ($('tu-pif-first-date')) $('tu-pif-first-date').value = slot.tuPifFirstDate || '$';
    if ($('tu-apr')) $('tu-apr').value = slot.tuApr ?? '';
    if ($('tu-term-months')) $('tu-term-months').value = slot.tuTermMonths ?? '';
    if ($('tu-terms-read')) $('tu-terms-read').value = slot.tuTermsRead ?? '';
    if ($('tu-esigned')) $('tu-esigned').value = slot.tuESigned ?? '';
    if ($('tu-followup-time')) $('tu-followup-time').value = slot.tuFollowUpTime ?? '';

    if ($('fu-time')) $('fu-time').value = slot.fuTime ?? '';
    if ($('fu-numbers')) $('fu-numbers').value = slot.fuNumbers ?? '';
    if ($('fu-details')) $('fu-details').value = slot.fuDetails ?? '';

    spFinalOverridden = Boolean(slot.spFinalOverridden);
    spFinalAutoPopulated = Boolean(slot.spFinalAutoPopulated);
    if ($('sp-orig-date')) setDateInputValue($('sp-orig-date'), slot.spOrigDate ?? '', { preserveRaw: true });
    if ($('sp-final-date')) setDateInputValue($('sp-final-date'), slot.spFinalDate ?? '', { preserveRaw: true });
    if ($('sp-last-reg-amount')) $('sp-last-reg-amount').value = slot.spLastRegAmount || '$';
    if ($('sp-final-amount')) $('sp-final-amount').value = slot.spFinalAmount || '$';
    if ($('sp-next-date')) setDateInputValue($('sp-next-date'), slot.spNextDate ?? '', { preserveRaw: true });
    if ($('sp-next-amount')) $('sp-next-amount').value = slot.spNextAmount || '$';
    if ($('sp-phone')) $('sp-phone').value = slot.spPhone || resolveBrandPhone(activeBrand);
    if ($('sp-courtesy')) $('sp-courtesy').value = slot.spCourtesy || 'Y';
    if ($('sp-added-final')) $('sp-added-final').value = slot.spAddedFinal || 'Y';
    if ($('sp-advised-next')) $('sp-advised-next').value = slot.spAdvisedNext || 'Y';
    if ($('sp-email-sent')) $('sp-email-sent').value = slot.spEmailSent || 'Y';

    if ($('tp-customer-name')) $('tp-customer-name').value = slot.tpCustomerName ?? '';
    if ($('tp-amount')) $('tp-amount').value = slot.tpAmount || '$';
    if ($('tp-payment-date')) setDateInputValue($('tp-payment-date'), slot.tpPaymentDate ?? '', { preserveRaw: true });
    if ($('tp-auth-date')) setDateInputValue($('tp-auth-date'), slot.tpAuthDate || getUsBusinessToday());
    if ($('tp-method')) $('tp-method').value = slot.tpMethod || 'ACH';
    if ($('tp-last4')) $('tp-last4').value = slot.tpLast4 ?? '';
    if ($('tp-phone')) $('tp-phone').value = slot.tpPhone || resolveBrandPhone(activeBrand);
    if ($('tp-managed-fees')) $('tp-managed-fees').value = slot.tpManagedFees || 'NA';
    if ($('tp-email-sent')) $('tp-email-sent').value = slot.tpEmailSent || 'Y';
    if ($('tp-disclosure-read')) $('tp-disclosure-read').value = slot.tpDisclosureRead || 'Y';

    if ($('rp-customer-name')) $('rp-customer-name').value = slot.rpCustomerName ?? '';
    if ($('rp-orig-date')) setDateInputValue($('rp-orig-date'), slot.rpOrigDate ?? '', { preserveRaw: true });
    if ($('rp-new-date')) setDateInputValue($('rp-new-date'), slot.rpNewDate ?? '', { preserveRaw: true });
    if ($('rp-amount')) $('rp-amount').value = slot.rpAmount || '$';
    if ($('rp-method')) $('rp-method').value = slot.rpMethod || 'bank account';
    if ($('rp-last4')) $('rp-last4').value = slot.rpLast4 ?? '';
    if ($('rp-auth-date')) setDateInputValue($('rp-auth-date'), slot.rpAuthDate || getUsBusinessToday());
    rpNextAmountOverridden = Boolean(slot.rpNextAmountOverridden);
    if ($('rp-next-date')) setDateInputValue($('rp-next-date'), slot.rpNextDate ?? '', { preserveRaw: true });
    if ($('rp-next-amount')) $('rp-next-amount').value = slot.rpNextAmount || '$';
    if (typeof syncRpNextAmountHint === 'function') syncRpNextAmountHint();
    if ($('rp-phone')) $('rp-phone').value = slot.rpPhone || resolveBrandPhone(activeBrand);
    if ($('rp-understood')) $('rp-understood').value = slot.rpUnderstood || 'Y';
    if ($('rp-managed-fees')) $('rp-managed-fees').value = slot.rpManagedFees || 'NA';
    if ($('rp-email-sent')) $('rp-email-sent').value = slot.rpEmailSent || 'Y';
    if ($('rp-disclosure-read')) $('rp-disclosure-read').value = slot.rpDisclosureRead || 'Y';

    if ($('pp-salutation')) $('pp-salutation').value = slot.ppSalutation ?? '';
    if ($('pp-name')) $('pp-name').value = slot.ppName ?? '';
    if ($('pp-pif-amount')) $('pp-pif-amount').value = slot.ppPifAmount || '$';
    if ($('pp-pending-amount')) $('pp-pending-amount').value = slot.ppPendingAmount || '$';
    if ($('pp-pay-amount')) $('pp-pay-amount').value = slot.ppPayAmount || '$';
    if ($('pp-debit-date')) setDateInputValue($('pp-debit-date'), slot.ppDebitDate ?? '');
    if ($('pp-lastfour')) $('pp-lastfour').value = slot.ppLastFour ?? '';
    if ($('pp-auth-date')) setDateInputValue($('pp-auth-date'), slot.ppAuthDate || getUsBusinessToday());
    if ($('pp-dba')) $('pp-dba').value = slot.ppDba || activeBrand;
    if ($('pp-phone')) $('pp-phone').value = slot.ppPhone || resolveBrandPhone(activeBrand);
    if ($('pp-epicamount')) $('pp-epicamount').value = slot.ppEpicAmount || '$';
    if ($('pp-originterest')) $('pp-originterest').value = slot.ppOrigInterest || '$';
    if ($('pp-method')) $('pp-method').value = slot.ppMethod || mapLegacyPpPayTypeToMethod(slot.ppPayType);
    if ($('pp-dc-dispute')) $('pp-dc-dispute').value = slot.ppDcDispute || 'NA';
    if ($('pp-ach-policy')) $('pp-ach-policy').value = slot.ppAchPolicy || 'NA';
    if ($('pp-disclosure')) $('pp-disclosure').value = slot.ppDisclosure || 'Y';
    if ($('pp-pending-notify')) $('pp-pending-notify').value = slot.ppPendingNotify || 'Y';
    if ($('pp-authemail')) $('pp-authemail').value = slot.ppAuthEmail || 'Y';
    if (typeof setPendingPifScriptVersion === 'function') setPendingPifScriptVersion(slot.ppScriptVersion || 'v1');

    ppFeeCalc.setState({
      confirmed: Boolean(slot.ppAdjustmentConfirmed),
      currentNotation: slot.ppCurrentAdjustmentNotation || '',
      appliedNotation: slot.ppAppliedManagedFee || '',
      manualState: slot.ppAdjManualState ?? null,
      prevDiffTrigger: Boolean(slot.prevPpDiffNonZero),
    });

    if (switchSection && currentDesk === 'chat' && typeof showSection === 'function') {
      const targetSection = (slot.section === 'formatter' || slot.section === 'quote' || slot.section === 'payoff') ? slot.section : 'payoff';
      showSection(targetSection);
    }
    if ((slot.activeScript === 'pending-pif' || slot.activeScript === 'loan-transfers' || slot.activeScript === 'loan-originations' || slot.activeScript === 'rescind' || slot.activeScript === 'ach-reinstatement' || slot.activeScript === 'top-up' || slot.activeScript === 'follow-up' || slot.activeScript === 'skip-payment' || slot.activeScript === 'take-payment' || slot.activeScript === 'reschedule-payment') && typeof setChatActiveScript === 'function') {
      setChatActiveScript(slot.activeScript);
    } else if (typeof responseMode === 'function') {
      responseMode(slot.quotePendingMode ? 'quote-pending' : (slot.payoffMode ? 'pay' : 'quote'));
    }

    syncBrandQuickRefStrips(activeBrand);
    if (typeof update === 'function') update(false);
    if (typeof updatePayoffFeeCalculator === 'function') updatePayoffFeeCalculator();
    if (typeof updatePayDateWarning === 'function') updatePayDateWarning();
    if (typeof updateResponses === 'function') updateResponses();
    if (typeof updateLoanTransfer === 'function') updateLoanTransfer();
    if (typeof updateLoanOrigination === 'function') updateLoanOrigination();
    if (typeof updateRescind === 'function') updateRescind();
    if (typeof updateAchReinstatement === 'function') updateAchReinstatement();
    if (typeof updateTopUp === 'function') updateTopUp();
    if (typeof updateFollowUp === 'function') updateFollowUp();
    if (typeof updateSkipPayment === 'function') updateSkipPayment();
    if (typeof updateTakePayment === 'function') updateTakePayment();
    if (typeof updateReschedulePayment === 'function') updateReschedulePayment();
    if (typeof updatePendingPif === 'function') updatePendingPif();

    chatOutputTabs = (slot.chatOutputTabs && typeof slot.chatOutputTabs === 'object') ? { ...slot.chatOutputTabs } : {};
    chatCopiedStages = (slot.copiedStages && typeof slot.copiedStages === 'object') ? { ...slot.copiedStages } : {};
    prevPayMethodForDrawer = $('pay-method')?.value || '';
    prevPpMethodForDrawer = $('pp-method')?.value || '';
    if ($('pay-diff-drawer')) {
      $('pay-diff-drawer').open = Boolean(hasCurrencyDigits(slot.payEpicAmount) && ((parseCents(slot.payEpicAmount) || 0) !== (parseCents(slot.payAmount) || 0)));
    }
    if ($('pay-wrapup-drawer')) {
      $('pay-wrapup-drawer').open = (slot.payMethod === 'Debit Card');
    }
    if ($('pp-diff-drawer')) {
      $('pp-diff-drawer').open = Boolean(hasCurrencyDigits(slot.ppEpicAmount) && ((parseCents(slot.ppEpicAmount) || 0) !== (parseCents(slot.ppPifAmount) || 0)));
    }
    if ($('pp-wrapup-drawer')) {
      $('pp-wrapup-drawer').open = (slot.ppMethod === 'Debit Card');
    }
    if (typeof syncChatOutputTabsDom === 'function') syncChatOutputTabsDom();
    if (typeof syncChatStageCards === 'function') syncChatStageCards();
    if (typeof syncChatFormDrawers === 'function') syncChatFormDrawers();
    if (typeof updateChatWorkflowStrip === 'function') updateChatWorkflowStrip();
  } finally {
    isRestoringChatSlot = false;
  }
}

function renderChatSessionTabs() {
  const container = $('chat-session-tabs');
  if (!container || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  container.replaceChildren();

  chatSessionSlots.forEach((slot, idx) => {
    const isActive = idx === activeChatSlotIndex;
    const populated = isChatSlotPopulated(slot);
    const hasBrandStamp = Boolean(slot.brandTouched || populated || isActive);
    const brandInfo = getBrandQuickRef(slot.brand);
    const item = document.createElement('div');
    item.className = `chat-slot-item${isActive ? ' active' : ''}${populated ? ' populated' : ''}${slot.brandTouched ? ' brand-assigned' : ''}`;
    if (hasBrandStamp) {
      applyBrandThemeVars(item, brandInfo);
      item.dataset.brand = brandInfo.brand;
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chat-slot-btn';
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
    btn.dataset.slotIndex = String(idx);

    if (hasBrandStamp) {
      const logoNode = createBrandLogoNode(brandInfo, 16);
      if (logoNode) btn.appendChild(logoNode);
    } else {
      const dot = document.createElement('span');
      dot.className = `chat-slot-dot slot-${idx + 1}`;
      dot.setAttribute('aria-hidden', 'true');
      btn.appendChild(dot);
    }

    const title = document.createElement('span');
    title.className = 'chat-slot-title';
    title.textContent = `Chat ${idx + 1}`;

    const summary = document.createElement('span');
    summary.className = 'chat-slot-summary';
    summary.textContent = formatChatSlotSummary(slot);

    btn.appendChild(title);
    if (hasBrandStamp) {
      const brandPill = document.createElement('span');
      brandPill.className = 'chat-slot-brand-pill';
      brandPill.textContent = getBrandInitials(brandInfo.brand);
      btn.appendChild(brandPill);
    }
    btn.appendChild(summary);
    btn.addEventListener('click', () => switchChatSlot(idx));
    item.appendChild(btn);

    if (populated || isActive) {
      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'chat-slot-reset';
      resetBtn.title = `Clear Chat ${idx + 1}`;
      resetBtn.setAttribute('aria-label', `Clear Chat ${idx + 1}`);
      resetBtn.textContent = '\u00d7';
      resetBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetChatSlot(idx);
      });
      item.appendChild(resetBtn);
    }

    container.appendChild(item);
  });
}

function syncActiveChatSlotSummary() {
  if (!chatSlotsInitialized || isRestoringChatSlot) return;
  snapshotActiveChatSlot();
  renderChatSessionTabs();
}

function switchChatSlot(index) {
  if (index < 0 || index >= CHAT_SLOT_COUNT || index === activeChatSlotIndex) return;
  snapshotActiveChatSlot();
  activeChatSlotIndex = index;
  loadChatSlotIntoDom(chatSessionSlots[activeChatSlotIndex], { switchSection: true });
  persistChatSlots();
  renderChatSessionTabs();
}

function resetChatSlot(index, { keepCurrentView = false } = {}) {
  if (index < 0 || index >= CHAT_SLOT_COUNT) return;
  const fresh = createEmptyChatSlot();
  if (keepCurrentView && index === activeChatSlotIndex) {
    fresh.section = (currentSection === 'formatter' || currentSection === 'quote' || currentSection === 'payoff') ? currentSection : 'payoff';
    fresh.payoffMode = $('pay-tab') ? $('pay-tab').classList?.contains('active') : (currentSection !== 'quote');
  }
  chatSessionSlots[index] = fresh;
  if (index === activeChatSlotIndex) {
    loadChatSlotIntoDom(fresh, { switchSection: !keepCurrentView });
  }
  persistChatSlots();
  renderChatSessionTabs();
}

function restoreChatSlots() {
  let hasSavedSlots = false;
  try {
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.removeItem === 'function') {
      sessionStorage.removeItem(LEGACY_CHAT_SLOTS_STORAGE_KEY);
    }
  } catch { }
  try {
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.getItem === 'function') {
      const raw = sessionStorage.getItem(CHAT_SLOTS_META_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.slots) && parsed.slots.length === CHAT_SLOT_COUNT) {
          chatSessionSlots = parsed.slots.map(s => {
            const meta = serializeChatSlotMeta(s || {});
            const brandPhone = resolveBrandPhone(meta.brand);
            return {
              ...createEmptyChatSlot(),
              ...meta,
              payPhone: brandPhone,
              rescindDba: meta.brand,
              rescindPhone: brandPhone,
              spPhone: brandPhone,
              ppDba: meta.brand,
              ppPhone: brandPhone,
              arDba: meta.brand,
            };
          });
          const idx = Number(parsed.activeIndex);
          activeChatSlotIndex = Number.isInteger(idx) && idx >= 0 && idx < CHAT_SLOT_COUNT ? idx : 0;
          hasSavedSlots = true;
        }
      }
    }
  } catch { }
  chatSlotsInitialized = true;
  if (hasSavedSlots) {
    loadChatSlotIntoDom(chatSessionSlots[activeChatSlotIndex], { switchSection: false });
  } else {
    snapshotActiveChatSlot();
  }
  renderChatSessionTabs();
}

// ─── PIF Quote to Pay Off Script Handoff Controller (Task 4) ─────────────────
function proceedQuoteToPayoff() {
  const quoteAmt = $('quote-amount')?.value;
  if (!responseAmount(quoteAmt)) return;

  const decision = $('quote-decision')?.value;
  if (decision !== 'Accepted') return;

  const currentPayAmt = $('pay-amount')?.value?.trim();
  if (currentPayAmt && currentPayAmt !== quoteAmt) {
    const ok = confirm(`Pay Off Script already has an amount of ${currentPayAmt}. Overwrite with quoted amount ${quoteAmt}?`);
    if (!ok) return;
  }

  if ($('pay-amount')) {
    $('pay-amount').value = quoteAmt;
  }
  if (!manualPayDateSelected && $('pay-date')) {
    setDateInputValue($('pay-date'), getNextBusinessDay(getUsBusinessToday()));
    updatePayDateWarning();
  }

  updateResponses();
  routeTo('chat', 'payoff');
  responseMode(true);
  $('pay-name')?.focus();
}

if ($('use-quote')) $('use-quote').onclick = () => {
  if (responseAmount($('quote-amount')?.value)) {
    $('pay-amount').value = $('quote-amount').value;
    updateResponses();
  }
};
if ($('quote-to-notes')) $('quote-to-notes').onclick = () => {
  const amt = $('quote-amount')?.value;
  if (responseAmount(amt)) {
    if ($('note-pifamount')) $('note-pifamount').value = amt;
    updateNotes();
    routeTo('phone', 'notes');
    $('note-epicamount')?.focus();
  }
};
function proceedQuotePendingToPendingPif() {
  const quoteAmt = $('quote-amount')?.value;
  const pendingAmt = $('quote-pending-amount')?.value;
  if (!responseAmount(quoteAmt) || !responseAmount(pendingAmt)) return false;

  const decision = $('quote-decision')?.value;
  if (decision !== 'Accepted') return false;

  if ($('pp-pif-amount')) $('pp-pif-amount').value = quoteAmt;
  if ($('pp-pending-amount')) $('pp-pending-amount').value = pendingAmt;
  if ($('quote-date')?.value && $('pp-debit-date') && !$('pp-debit-date').value) {
    setDateInputValue($('pp-debit-date'), $('quote-date').value, { preserveRaw: true });
  }
  syncChatSlotCustomerField('amount', quoteAmt, 'quote-amount');
  syncChatSlotCustomerField('pendingAmount', pendingAmt, 'quote-pending-amount');

  routeTo('chat', 'payoff');
  setChatActiveScript('pending-pif');
  if (typeof updatePendingPif === 'function') updatePendingPif();
  $('pp-name')?.focus?.();
  return true;
}

if ($('btn-proceed-payoff')) $('btn-proceed-payoff').onclick = proceedQuoteToPayoff;
if ($('btn-proceed-pending-pif')) $('btn-proceed-pending-pif').onclick = proceedQuotePendingToPendingPif;
if ($('quote-decision')) $('quote-decision').addEventListener('change', updateResponses);
if ($('response-clear')) $('response-clear').onclick = () => {
  resetChatSlot(activeChatSlotIndex, { keepCurrentView: true });
};

async function copyResponse(id, section) {
  const output = id === 'copy-quote' ? $('quote-output') : null;
  const text = id === 'copy-quote' ? output?.value : generatedPayoff?.[section];
  if (!text) return;
  const usageText = id === 'copy-quote' ? text : generatedPayoff.full;
  globalThis.JPWorkspaceCopyHistory?.record?.(id === 'copy-quote' ? 'PIF QUOTE' : `PAY OFF (${String(section || 'SCRIPT').toUpperCase()})`, text);
  const label = $(id).textContent;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    if (output) {
      const prior = output.value;
      output.value = text;
      output.focus();
      output.select();
      const copied = document.execCommand('copy');
      output.value = prior;
      if (!copied) {
        alert('Selected. Press Ctrl+C to copy.');
        return;
      }
    } else {
      const tempInput = document.createElement('textarea');
      tempInput.value = text;
      document.body.appendChild(tempInput);
      tempInput.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(tempInput);
      if (!copied) {
        alert('Selected. Press Ctrl+C to copy.');
        return;
      }
    }
  }
  globalThis.JPUsage?.trackCopy(id === 'copy-quote' ? 'pif-quote' : 'pay-off', usageText);
  if (typeof markChatStageCopied === 'function') markChatStageCopied(id);
  $(id).textContent = 'Copied!';
  setTimeout(() => { if ($(id)) $(id).textContent = label; }, 1800);
}
for (const [id, section] of [
  ['copy-quote', 'full'],
  ['copy-question', 'question'],
  ['copy-consent', 'consent'],
  ['copy-followup', 'followup'],
  ['copy-pay-v2-disclosure', 'v2Disclosure'],
  ['copy-pay-v2-stage2', 'v2Stage2'],
  ['copy-pay-v2-followup', 'v2Followup'],
  ['copy-pay-v2-full', 'v2Full']
]) {
  if ($(id)) $(id).onclick = () => copyResponse(id, section);
}

let payScriptVersion = 'v1';

function setPayScriptVersion(version = 'v1') {
  payScriptVersion = version === 'v2' ? 'v2' : 'v1';
  const isV2 = payScriptVersion === 'v2';
  if ($('pay-script-v1-btn')) {
    $('pay-script-v1-btn').classList.toggle('active', !isV2);
    $('pay-script-v1-btn').setAttribute('aria-pressed', String(!isV2));
  }
  if ($('pay-script-v2-btn')) {
    $('pay-script-v2-btn').classList.toggle('active', isV2);
    $('pay-script-v2-btn').setAttribute('aria-pressed', String(isV2));
  }
  if ($('pay-v1-stages')) $('pay-v1-stages').hidden = isV2;
  if ($('pay-v2-stage-card')) $('pay-v2-stage-card').hidden = !isV2;
  if (typeof syncChatStageCards === 'function') syncChatStageCards();
  if (!isRestoringChatSlot && typeof updatePayoffNotation === 'function') updatePayoffNotation();
  if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
}

if ($('pay-script-v1-btn')) {
  $('pay-script-v1-btn').onclick = () => setPayScriptVersion('v1');
}
if ($('pay-script-v2-btn')) {
  $('pay-script-v2-btn').onclick = () => setPayScriptVersion('v2');
}
setPayScriptVersion('v1');
setPendingPifScriptVersion('v1');
if ($('pay-method')) {
  $('pay-method').addEventListener('change', updateResponses);
}
phoneNote();
updateResponses();
syncChatOutputTabsDom();
setChatNotationPreviewMode(chatNotationPreviewMode);
syncChatStageCards();
syncChatFormDrawers();
updateChatWorkflowStrip();

// --- 6B. EPIC REQUIRED NOTES & NOTATION GENERATOR ---
const __epicNotesCatalog = globalThis.JPEpicNotesData || {};
const customerFaqsData = Array.isArray(__epicNotesCatalog.customerFaqsData) ? __epicNotesCatalog.customerFaqsData : [];
const epicNotesData = Array.isArray(__epicNotesCatalog.epicNotesData) ? __epicNotesCatalog.epicNotesData : [];

// ─── Collections Department Exclusion Filter ─────────────────────────────────
// These templates are designated for the Collections Department and must not
// appear in the agent-facing Phone Desk. The source data is preserved below.
// ─── Department & Workflow Exclusion Filter ──────────────────────────────────
// Exclude department-specific and unneeded notations from agent-facing Phone Desk.
// The source data in epicNotesData is preserved intact as the historical source of truth.
const EXCLUDED_NOTE_IDS = new Set([
  'note-customer-verification-collections', // CUSTOMER VERIFICATION (COLLECTIONS)
  'note-collections-settlement-pif',         // COLLECTIONS SETTLEMENT PIF
  'note-voicemail-collections',              // VOICEMAIL COLLECTIONS
  'note-ach-correction-codes',               // ACH CORRECTION CODES (workflow enhancement)
  'note-interest-free-loan',                 // INTEREST-FREE LOAN (Payments & Banking)
  'note-make-up-payment',                    // MAKE-UP PAYMENT (Payments & Banking)
  'note-banking-verification-manual-3way',   // BANKING VERIFICATION - MANUAL VERIFICATION: 3-WAY CALL (Verification)
  'note-banking-verification-payment-3way',  // BANKING VERIFICATION - PAYMENT VERIFICATION: 3-WAY CALL (Verification)
  'note-customer-verification-gaia',         // CUSTOMER VERIFICATION PROCESS (GAIA) (Verification)
  'note-top-up-call',                        // TOP UP CALL (Call Dispositions)
  'note-inactive-call',                      // INACTIVE CALL (Call Dispositions)
  'note-voicemail-cs',                       // VOICEMAIL CUSTOMER SERVICE (Call Dispositions)
  'note-esign-consent-opt-out',              // E-SIGN CONSENT OPT-OUT (Account Servicing & Legal)
]);
const COLLECTIONS_EXCLUDED_IDS = EXCLUDED_NOTE_IDS; // backward compatibility

// availableEpicNotes is the filtered working set used throughout the UI.
// epicNotesData is kept intact as the source of truth.
const availableEpicNotes = epicNotesData.filter(n => !COLLECTIONS_EXCLUDED_IDS.has(n.id));

// --- Hybrid Pinned Favorites, Recent & Team Most Used EPIC Notes ---
const NOTES_PREFS_STORAGE_KEY = 'jp-workspace.notes-prefs.v1';
const VALID_NOTE_ID_RE = /^note-[a-z0-9-]{2,64}$/;
const DEFAULT_POPULAR_NOTE_IDS = [
  'note-pay-in-full',
  'note-reschedule-payment',
  'note-skip-payment',
  'note-ghost-call',
  'note-additional-notes',
  'note-pif-quote-pending-existing'
];
const WS_STATIC_CHIP_IDS = new Set([
  'note-pay-in-full',
  'note-reschedule-payment',
  'note-skip-payment',
  'note-ghost-call',
  'note-additional-notes'
]);
const availableNoteById = new Map(availableEpicNotes.map(n => [n.id, n]));

let pinnedNoteIds = [];
let recentNoteIds = [];
let localNoteCounts = {};
let teamNoteCounts = {};
let hasLiveTeamNoteCounts = false;
let activeEpicPinNoteId = '';

function sanitizeNoteIdList(list, maxLen) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const rawId of list) {
    const id = String(rawId || '').trim();
    if (!VALID_NOTE_ID_RE.test(id) || !availableNoteById.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= maxLen) break;
  }
  return out;
}

function sanitizeNoteCountsMap(rawMap) {
  const clean = {};
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return clean;
  for (const [k, v] of Object.entries(rawMap)) {
    const id = String(k || '').trim();
    const num = Number(v);
    if (VALID_NOTE_ID_RE.test(id) && availableNoteById.has(id) && Number.isFinite(num) && num > 0) {
      clean[id] = Math.floor(num);
    }
  }
  return clean;
}

function saveNotesPrefs() {
  try {
    localStorage.setItem(NOTES_PREFS_STORAGE_KEY, JSON.stringify({
      pinned: pinnedNoteIds,
      recent: recentNoteIds,
      counts: localNoteCounts
    }));
  } catch { }
}

function loadNotesPrefs(rawJson = null) {
  let raw = rawJson;
  if (raw === null) {
    try { raw = localStorage.getItem(NOTES_PREFS_STORAGE_KEY); } catch { raw = null; }
  }
  if (!raw) {
    pinnedNoteIds = [];
    recentNoteIds = [];
    localNoteCounts = {};
    return;
  }
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    pinnedNoteIds = sanitizeNoteIdList(parsed?.pinned, 12);
    recentNoteIds = sanitizeNoteIdList(parsed?.recent, 6);
    localNoteCounts = sanitizeNoteCountsMap(parsed?.counts);
  } catch {
    pinnedNoteIds = [];
    recentNoteIds = [];
    localNoteCounts = {};
  }
}

function getPinnedNoteIds() {
  return pinnedNoteIds.slice();
}

function isNotePinned(noteId) {
  return pinnedNoteIds.includes(noteId);
}

function syncPinButtonEl(btnEl, labelEl, noteId) {
  if (!btnEl) return;
  const valid = Boolean(noteId && availableNoteById.has(noteId));
  btnEl.hidden = !valid;
  if (!valid) return;
  const pinned = isNotePinned(noteId);
  btnEl.classList?.toggle('is-pinned', pinned);
  btnEl.setAttribute?.('aria-pressed', pinned ? 'true' : 'false');
  btnEl.setAttribute?.('title', pinned ? 'Unpin template from Favorites' : 'Pin template to Favorites');
  if (labelEl) labelEl.textContent = pinned ? 'Pinned' : 'Pin';
}

function syncActiveNotePinButtons() {
  syncPinButtonEl($('note-pin-active-btn'), $('note-pin-active-label'), activeEpicPinNoteId);
}

function getTopPopularNoteIds(limit = 6) {
  const maxItems = Math.max(1, Number(limit) || 6);
  const candidates = Array.from(availableNoteById.keys());
  const ranked = [];

  if (hasLiveTeamNoteCounts) {
    const withTeamCounts = candidates
      .filter(id => (teamNoteCounts[id] || 0) > 0)
      .sort((a, b) => (
        (teamNoteCounts[b] || 0) - (teamNoteCounts[a] || 0) ||
        (localNoteCounts[b] || 0) - (localNoteCounts[a] || 0)
      ));
    ranked.push(...withTeamCounts);
  } else {
    const withLocalCounts = candidates
      .filter(id => (localNoteCounts[id] || 0) > 0)
      .sort((a, b) => (localNoteCounts[b] || 0) - (localNoteCounts[a] || 0));
    ranked.push(...withLocalCounts);
  }

  for (const fallbackId of DEFAULT_POPULAR_NOTE_IDS) {
    if (availableNoteById.has(fallbackId) && !ranked.includes(fallbackId)) {
      ranked.push(fallbackId);
    }
  }
  return ranked.slice(0, maxItems);
}

function renderNotesSmartStrips() {
  const pinnedList = $('notes-pinned-list');
  const recentList = $('notes-recent-list');
  const recentRow = $('notes-recent-row');
  const trendingList = $('notes-trending-list');
  const trendingLabel = $('notes-trending-label');

  const canCreateDom = typeof document !== 'undefined' && typeof document.createElement === 'function';

  if (pinnedList && typeof pinnedList.replaceChildren === 'function' && canCreateDom) {
    pinnedList.replaceChildren();
    if (pinnedNoteIds.length === 0) {
      const hint = document.createElement('span');
      hint.className = 'notes-smart-empty';
      hint.textContent = 'Star any template below to pin your daily favorites';
      pinnedList.appendChild(hint);
    } else {
      pinnedNoteIds.forEach(noteId => {
        const note = availableNoteById.get(noteId);
        if (!note) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'notes-smart-pill is-pinned';
        if (btn.dataset) btn.dataset.noteKey = noteId;
        btn.textContent = `\u2605 ${note.title}`;
        btn.title = `Open pinned template: ${note.title}`;
        btn.addEventListener('click', () => selectEpicNote(noteId));
        pinnedList.appendChild(btn);
      });
    }
  }

  if (recentRow) recentRow.hidden = recentNoteIds.length === 0;
  if (recentList && typeof recentList.replaceChildren === 'function' && canCreateDom) {
    recentList.replaceChildren();
    recentNoteIds.forEach(noteId => {
      const note = availableNoteById.get(noteId);
      if (!note) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'notes-smart-pill';
      if (btn.dataset) btn.dataset.noteKey = noteId;
      btn.textContent = note.title;
      btn.title = `Open recent template: ${note.title}`;
      btn.addEventListener('click', () => selectEpicNote(noteId));
      recentList.appendChild(btn);
    });
  }

  if (trendingLabel) {
    trendingLabel.textContent = hasLiveTeamNoteCounts ? 'Team Most Used:' : 'Popular Starter:';
  }
  if (trendingList && typeof trendingList.replaceChildren === 'function' && canCreateDom) {
    trendingList.replaceChildren();
    getTopPopularNoteIds(6).forEach(noteId => {
      const note = availableNoteById.get(noteId);
      if (!note) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'notes-smart-pill is-trending';
      if (btn.dataset) btn.dataset.noteKey = noteId;
      const teamCount = hasLiveTeamNoteCounts ? (teamNoteCounts[noteId] || 0) : (localNoteCounts[noteId] || 0);
      const titleSpan = document.createElement('span');
      titleSpan.textContent = note.title;
      btn.appendChild(titleSpan);
      if (teamCount > 0) {
        const countSpan = document.createElement('span');
        countSpan.className = 'notes-smart-count';
        countSpan.textContent = String(teamCount);
        btn.appendChild(countSpan);
      }
      btn.addEventListener('click', () => selectEpicNote(noteId));
      trendingList.appendChild(btn);
    });
  }

  syncNotesShelfTabs();
}

// --- EPIC Notes shelf switcher: one discovery shelf visible at a time ---
// `var` (not let) so early renderNotesSmartStrips() calls never hit the TDZ.
var NOTES_SHELF_KEY = 'jp-workspace.notes-shelf.v1';
var NOTES_SHELVES = ['quick', 'pinned', 'recent', 'trending'];
var activeNotesShelf = (() => {
  try {
    const saved = globalThis.localStorage?.getItem(NOTES_SHELF_KEY);
    return NOTES_SHELVES.includes(saved) ? saved : '';
  } catch {
    return '';
  }
})();

function resolveNotesShelf(preferred) {
  const pinnedCount = Array.isArray(pinnedNoteIds) ? pinnedNoteIds.length : 0;
  const recentCount = Array.isArray(recentNoteIds) ? recentNoteIds.length : 0;
  let shelf = NOTES_SHELVES.includes(preferred) ? preferred : (pinnedCount ? 'pinned' : 'quick');
  if (shelf === 'recent' && !recentCount) shelf = pinnedCount ? 'pinned' : 'quick';
  return shelf;
}

function syncNotesShelfTabs() {
  const shelf = resolveNotesShelf(activeNotesShelf);
  const hero = $('notes-browse-hero');
  if (hero) {
    if (hero.dataset) hero.dataset.shelf = shelf;
    hero.setAttribute?.('data-shelf', shelf);
  }
  const pinnedCount = Array.isArray(pinnedNoteIds) ? pinnedNoteIds.length : 0;
  const recentCount = Array.isArray(recentNoteIds) ? recentNoteIds.length : 0;
  if ($('notes-shelf-pinned-count')) $('notes-shelf-pinned-count').textContent = String(pinnedCount);
  if ($('notes-shelf-recent-count')) $('notes-shelf-recent-count').textContent = String(recentCount);
  if ($('notes-shelf-tab-recent')) $('notes-shelf-tab-recent').hidden = recentCount === 0;
  if ($('notes-shelf-trending-text')) {
    $('notes-shelf-trending-text').textContent = hasLiveTeamNoteCounts ? 'Team Most Used' : 'Popular Starter';
  }
  NOTES_SHELVES.forEach(key => {
    const tab = $(`notes-shelf-tab-${key}`);
    if (!tab) return;
    const on = key === shelf;
    tab.classList?.toggle('active', on);
    tab.setAttribute?.('aria-selected', on ? 'true' : 'false');
    tab.tabIndex = on ? 0 : -1;
  });
  return shelf;
}

function setNotesShelf(shelf, { persist = true, focus = false } = {}) {
  if (!NOTES_SHELVES.includes(shelf)) return syncNotesShelfTabs();
  activeNotesShelf = shelf;
  if (persist) {
    try { globalThis.localStorage?.setItem(NOTES_SHELF_KEY, shelf); } catch { }
  }
  const resolved = syncNotesShelfTabs();
  if (focus) $(`notes-shelf-tab-${resolved}`)?.focus?.();
  return resolved;
}

function getActiveNotesShelf() {
  return resolveNotesShelf(activeNotesShelf);
}

function wireNotesShelfTabs() {
  const bar = $('notes-shelf-tabs');
  if (!bar || typeof bar.addEventListener !== 'function') return;
  bar.addEventListener('click', e => {
    const tab = e.target?.closest?.('[data-shelf]');
    if (tab?.dataset?.shelf) setNotesShelf(tab.dataset.shelf);
  });
  bar.addEventListener('keydown', e => {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    const visible = NOTES_SHELVES.filter(key => $(`notes-shelf-tab-${key}`) && !$(`notes-shelf-tab-${key}`).hidden);
    if (!visible.length) return;
    e.preventDefault?.();
    const idx = Math.max(0, visible.indexOf(getActiveNotesShelf()));
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % visible.length;
    if (e.key === 'ArrowLeft') next = (idx - 1 + visible.length) % visible.length;
    if (e.key === 'Home') next = 0;
    if (e.key === 'End') next = visible.length - 1;
    setNotesShelf(visible[next], { focus: true });
  });
}

function syncBrowseCardPinStars() {
  const grid = $('notes-browse-grid');
  if (!grid || typeof grid.querySelectorAll !== 'function') return;
  grid.querySelectorAll('.notes-card-pin-btn[data-pin-key]').forEach(btn => {
    const id = btn.dataset?.pinKey;
    if (!id) return;
    const pinned = isNotePinned(id);
    btn.classList?.toggle('is-pinned', pinned);
    btn.setAttribute?.('aria-pressed', pinned ? 'true' : 'false');
    const note = availableNoteById.get(id);
    if (note) {
      btn.setAttribute?.('aria-label', `${pinned ? 'Unpin' : 'Pin'} ${note.title}`);
      btn.setAttribute?.('title', pinned ? 'Unpin from Favorites' : 'Pin to Favorites');
    }
  });
}

function togglePinEpicNote(noteId) {
  const id = String(noteId || '').trim();
  if (!VALID_NOTE_ID_RE.test(id) || !availableNoteById.has(id)) return false;
  const idx = pinnedNoteIds.indexOf(id);
  let nowPinned;
  if (idx !== -1) {
    pinnedNoteIds.splice(idx, 1);
    nowPinned = false;
  } else {
    pinnedNoteIds = [id, ...pinnedNoteIds].slice(0, 12);
    nowPinned = true;
  }
  saveNotesPrefs();
  syncActiveNotePinButtons();
  syncBrowseCardPinStars();
  if ($('notes-browse-grid')) {
    renderNotesBrowseGrid(lastRenderedBrowseNotes || availableEpicNotes);
  }
  renderNotesSmartStrips();
  globalThis.JPAuth?.saveWorkspacePrefs?.({ pinnedNoteIds: [...pinnedNoteIds] });
  return nowPinned;
}

function recordEpicNoteUsage(noteId, { copied = false } = {}) {
  const id = String(noteId || '').trim();
  if (!VALID_NOTE_ID_RE.test(id) || !availableNoteById.has(id)) return false;
  recentNoteIds = [id, ...recentNoteIds.filter(x => x !== id)].slice(0, 6);
  if (copied) {
    localNoteCounts[id] = (localNoteCounts[id] || 0) + 1;
  }
  saveNotesPrefs();
  renderNotesSmartStrips();
  return true;
}

function applyTeamNoteCounts(counts) {
  teamNoteCounts = sanitizeNoteCountsMap(counts);
  hasLiveTeamNoteCounts = Object.keys(teamNoteCounts).length > 0;
  renderNotesSmartStrips();
  return { ...teamNoteCounts };
}

loadNotesPrefs();
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('storage', event => {
    if (event && event.key === NOTES_PREFS_STORAGE_KEY) {
      loadNotesPrefs(event.newValue || '');
      syncActiveNotePinButtons();
      syncBrowseCardPinStars();
      renderNotesSmartStrips();
    }
  });
}
// ─────────────────────────────────────────────────────────────────────────────

// Financial & Note Helper Functions
function formatNoteDate(dateStr) {
  return JPPaymentUtils.formatUsDate(dateStr, { shortYear: true, fallbackToday: true });
}


// ─── U.S. Federal Holidays & Business Day Engine ─────────────────────────────
function getDayOfWeek(year, month, day) {
  return new Date(year, month - 1, day, 12, 0, 0).getDay();
}

function formatDateStr(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getObservedFederalHolidays(year) {
  const holidays = {};

  function addHoliday(m, d, name) {
    const dow = getDayOfWeek(year, m, d);
    let obsM = m;
    let obsD = d;
    let obsY = year;

    if (dow === 6) {
      // Saturday -> observe on preceding Friday
      const dt = new Date(year, m - 1, d - 1, 12, 0, 0);
      obsY = dt.getFullYear();
      obsM = dt.getMonth() + 1;
      obsD = dt.getDate();
    } else if (dow === 0) {
      // Sunday -> observe on following Monday
      const dt = new Date(year, m - 1, d + 1, 12, 0, 0);
      obsY = dt.getFullYear();
      obsM = dt.getMonth() + 1;
      obsD = dt.getDate();
    }

    const key = formatDateStr(obsY, obsM, obsD);
    holidays[key] = name;
  }

  // 1. New Year's Day (Jan 1)
  addHoliday(1, 1, "New Year's Day");

  // Check if Jan 1 of NEXT year falls on Saturday -> observed Dec 31 of this year
  if (getDayOfWeek(year + 1, 1, 1) === 6) {
    holidays[formatDateStr(year, 12, 31)] = "New Year's Day (Observed)";
  }

  // 2. Martin Luther King Jr. Day (3rd Monday in Jan)
  const mlkFirstMon = 1 + (1 - getDayOfWeek(year, 1, 1) + 7) % 7;
  const mlkDay = mlkFirstMon + 14;
  holidays[formatDateStr(year, 1, mlkDay)] = "Martin Luther King Jr. Day";

  // 3. Washington's Birthday (3rd Monday in Feb)
  const washFirstMon = 1 + (1 - getDayOfWeek(year, 2, 1) + 7) % 7;
  const washDay = washFirstMon + 14;
  holidays[formatDateStr(year, 2, washDay)] = "Washington's Birthday";

  // 4. Memorial Day (last Monday in May)
  const memDay = 31 - (getDayOfWeek(year, 5, 31) - 1 + 7) % 7;
  holidays[formatDateStr(year, 5, memDay)] = "Memorial Day";

  // 5. Juneteenth National Independence Day (June 19)
  addHoliday(6, 19, "Juneteenth National Independence Day");

  // 6. Independence Day (July 4)
  addHoliday(7, 4, "Independence Day");

  // 7. Labor Day (1st Monday in Sep)
  const laborDay = 1 + (1 - getDayOfWeek(year, 9, 1) + 7) % 7;
  holidays[formatDateStr(year, 9, laborDay)] = "Labor Day";

  // 8. Columbus Day (2nd Monday in Oct)
  const colFirstMon = 1 + (1 - getDayOfWeek(year, 10, 1) + 7) % 7;
  const colDay = colFirstMon + 7;
  holidays[formatDateStr(year, 10, colDay)] = "Columbus Day";

  // 9. Veterans Day (Nov 11)
  addHoliday(11, 11, "Veterans Day");

  // 10. Thanksgiving Day (4th Thursday in Nov)
  const thxFirstThu = 1 + (4 - getDayOfWeek(year, 11, 1) + 7) % 7;
  const thxDay = thxFirstThu + 21;
  holidays[formatDateStr(year, 11, thxDay)] = "Thanksgiving Day";

  // 11. Christmas Day (Dec 25)
  addHoliday(12, 25, "Christmas Day");

  return holidays;
}

function isFederalHoliday(year, month, day) {
  const holidays = getObservedFederalHolidays(year);
  const key = formatDateStr(year, month, day);
  return holidays[key] || null;
}

function isBusinessDay(year, month, day) {
  const dow = getDayOfWeek(year, month, day);
  if (dow === 0 || dow === 6) return false;
  if (isFederalHoliday(year, month, day)) return false;
  return true;
}

function getNextBusinessDay(dateStr) {
  let iso = normalizeFlexibleDateToIso(dateStr);
  if (!iso) {
    iso = getUsBusinessToday();
  }
  const [y, m, d] = iso.split('-').map(Number);
  let dt = new Date(y, m - 1, d, 12, 0, 0);

  while (true) {
    dt.setDate(dt.getDate() + 1);
    const cy = dt.getFullYear();
    const cm = dt.getMonth() + 1;
    const cd = dt.getDate();
    if (isBusinessDay(cy, cm, cd)) {
      return formatDateStr(cy, cm, cd);
    }
  }
}

function getUsBusinessToday(timeZone = 'America/Chicago') {
  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(new Date());
    const year = parts.find(p => p.type === 'year').value;
    const month = parts.find(p => p.type === 'month').value;
    const day = parts.find(p => p.type === 'day').value;
    return `${year}-${month}-${day}`;
  } catch {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
}

function getDateStatus(dateStr) {
  const iso = normalizeFlexibleDateToIso(dateStr);
  if (!iso) {
    return { isBusinessDay: false, isWeekend: false, isHoliday: false, holidayName: '', dowName: '' };
  }
  const [y, m, d] = iso.split('-').map(Number);
  const dow = getDayOfWeek(y, m, d);
  const dowNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const dowName = dowNames[dow];
  const isWk = (dow === 0 || dow === 6);
  const holiday = isFederalHoliday(y, m, d);
  return {
    isBusinessDay: !isWk && !holiday,
    isWeekend: isWk,
    isHoliday: Boolean(holiday),
    holidayName: holiday || '',
    dowName,
  };
}

function getSuggestedProcessingDate(method, baseDate) {
  const today = baseDate || getUsBusinessToday();
  if (method === 'Debit Card') {
    return today;
  }
  return getNextBusinessDay(today);
}

function formatDateMMDDYYYY(dateStr) {
  return JPPaymentUtils.formatUsDate(dateStr, { shortYear: false });
}

let manualProcDateSelected = false;

function initPifDates(force = false) {
  const usToday = getUsBusinessToday();
  if ($('note-reqdate') && (force || !$('note-reqdate').value)) {
    setDateInputValue($('note-reqdate'), usToday);
  }
  const method = $('note-paymethod')?.value || 'ACH';
  const suggested = getSuggestedProcessingDate(method, usToday);
  if ($('note-procdate') && (force || !manualProcDateSelected)) {
    setDateInputValue($('note-procdate'), suggested);
    manualProcDateSelected = false;
  }
  updateProcDateWarning();
}

function updateProcDateWarning() {
  const procDate = $('note-procdate')?.value;
  const warningEl = $('note-procdate-warning');
  const hintEl = $('note-procdate-hint');
  const method = $('note-paymethod')?.value || 'ACH';
  const procIso = normalizeFlexibleDateToIso(procDate);
  if (!procIso) return;

  const status = getDateStatus(procIso);
  const usToday = getUsBusinessToday();
  const nextBiz = getNextBusinessDay(usToday);

  if (method === 'Debit Card') {
    if (status.isWeekend || status.isHoliday) {
      if (warningEl) {
        warningEl.textContent = `⚠️ Non-business day (${status.dowName}${status.isHoliday ? ' - ' + status.holidayName : ''}). Debit card may not settle today; confirm permitted processing date.`;
        warningEl.hidden = false;
      }
    } else {
      if (warningEl) warningEl.hidden = true;
    }
    if (hintEl) {
      hintEl.textContent = procIso === usToday ? 'Suggested: Same-day debit processing' : `Scheduled: ${status.dowName}`;
    }
  } else if (method === 'ACH') {
    if (warningEl) {
      if (status.isHoliday) {
        warningEl.textContent = `⚠️ Federal holiday: ${status.holidayName}. Banking is closed; processing will occur on the next business day.`;
        warningEl.hidden = false;
      } else if (status.isWeekend) {
        warningEl.textContent = `⚠️ Weekend date (${status.dowName}). ACH processing will occur on the next business day.`;
        warningEl.hidden = false;
      } else {
        warningEl.hidden = true;
      }
    }
    if (hintEl) {
      if (procIso === nextBiz) {
        hintEl.textContent = 'Next U.S. business day';
      } else {
        hintEl.textContent = `Scheduled: ${status.dowName}`;
      }
    }
  } else {
    if (warningEl) warningEl.hidden = true;
    if (hintEl) hintEl.textContent = `Manual date selection (${status.dowName})`;
  }
}

function handlePifPayMethodChange() {
  const method = $('note-paymethod')?.value;
  const currentProcDate = $('note-procdate')?.value;
  const currentProcIso = normalizeFlexibleDateToIso(currentProcDate);
  const usToday = getUsBusinessToday();
  const nextBiz = getNextBusinessDay(usToday);
  const pifAmount = $('note-pifamount')?.value;

  if (method === 'ACH') {
    if (manualProcDateSelected && currentProcIso && currentProcIso !== nextBiz) {
      const ok = confirm(`Payment method changed to ACH. Replace manual processing date (${formatDateMMDDYYYY(currentProcIso) || currentProcDate}) with suggested next business day (${formatDateMMDDYYYY(nextBiz)})?`);
      if (ok) {
        setDateInputValue($('note-procdate'), nextBiz);
        manualProcDateSelected = false;
      }
    } else if (!manualProcDateSelected) {
      setDateInputValue($('note-procdate'), nextBiz);
    }
  } else if (method === 'Debit Card') {
    if (manualProcDateSelected && currentProcIso && currentProcIso !== usToday) {
      const ok = confirm(`Payment method changed to Debit Card. Replace manual processing date (${formatDateMMDDYYYY(currentProcIso) || currentProcDate}) with suggested same-day date (${formatDateMMDDYYYY(usToday)})?`);
      if (ok) {
        setDateInputValue($('note-procdate'), usToday);
        manualProcDateSelected = false;
      }
    } else if (!manualProcDateSelected) {
      setDateInputValue($('note-procdate'), usToday);
    }
  }

  updateProcDateWarning();
  updateNotes();

  const noticeEl = $('note-interest-date-notice');
  if (noticeEl) {
    if (pifAmount && pifAmount !== '0.00' && pifAmount !== '0') {
      noticeEl.textContent = 'Notice: Payment method / processing date updated. Verify quoted PIF amount and accrued interest in EpicLoan.';
      noticeEl.hidden = false;
    } else {
      noticeEl.hidden = true;
    }
  }
}


// ─── Live U.S. Clocks Manager (EST, CST, PST) ────────────────────────────────
let clockIntervalId = null;

const US_TIME_ZONES = [
  { id: 'et', name: 'Eastern Time', timeZone: 'America/New_York', code: 'ET' },
  { id: 'ct', name: 'Central Time', timeZone: 'America/Chicago', code: 'CT' },
  { id: 'pt', name: 'Pacific Time', timeZone: 'America/Los_Angeles', code: 'PT' },
];

function formatCebuClock(date = new Date(), timeZone = 'Asia/Manila') {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23'
    }).format(date);
  } catch {
    return '--:--';
  }
}

function updateCebuClock(now = new Date()) {
  const el = $('creator-cebu-time');
  if (!el) return;
  const formatted = `${formatCebuClock(now)} PHT`;
  if (el.textContent !== formatted) el.textContent = formatted;
}

function updateLiveClocks() {
  const now = new Date();

  US_TIME_ZONES.forEach(tz => {
    try {
      const timeFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: tz.timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      });

      const tzFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: tz.timeZone,
        timeZoneName: 'short',
      });

      const dateFormatter = new Intl.DateTimeFormat('en-US', {
        timeZone: tz.timeZone,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      const timeStr = timeFormatter.format(now);
      const parts = tzFormatter.formatToParts(now);
      const tzAbbr = parts.find(p => p.type === 'timeZoneName')?.value || tz.code;
      const dateStr = dateFormatter.format(now);

      const timeEl = $(`clock-${tz.id}-time`);
      const abbrEl = $(`clock-${tz.id}-abbr`);
      const dateEl = $(`clock-${tz.id}-date`);

      if (timeEl && timeEl.textContent !== timeStr) timeEl.textContent = timeStr;
      if (abbrEl && abbrEl.textContent !== tzAbbr) abbrEl.textContent = tzAbbr;
      if (dateEl && dateEl.textContent !== dateStr) dateEl.textContent = dateStr;
    } catch (err) {
      // Graceful fallback
    }
  });

  updateCebuClock(now);
}

function startLiveClocks() {
  updateLiveClocks();
  if (!clockIntervalId && typeof setInterval !== 'undefined') {
    clockIntervalId = setInterval(updateLiveClocks, 1000);
    if (clockIntervalId && typeof clockIntervalId.unref === 'function') {
      clockIntervalId.unref();
    }
  }
}

function stopLiveClocks() {
  if (clockIntervalId) {
    clearInterval(clockIntervalId);
    clockIntervalId = null;
  }
}

async function copyAdjustedFeeAmount() {
  return noteFeeCalc.copyAdjustedFee();
}

function parseCents(value) {
  return JPPaymentUtils.parseCents(value);
}

function formatCurrency(cents) {
  return JPPaymentUtils.formatCurrency(cents);
}

/**
 * PIF QUOTE EpicLoan notation generator (Chat Desk -> Canned Payoff Responses).
 * Returns '' when any required value is invalid so no misleading notation is produced.
 * Mirrors the approved EPIC Notes template "PIF QUOTE (PENDING AND EXISTING LOANS)".
 */
function formatNotationWithTitle(subjectTitle, bodyText) {
  const title = String(subjectTitle ?? '').trim();
  const body = String(bodyText ?? '').trim();
  if (!title || !body) return body;
  const firstLine = body.split(/\r?\n/)[0].trim();
  if (firstLine.toLowerCase() === title.toLowerCase()) return body;
  return `${title}\n${body}`;
}

function generatePifQuoteNote(params) {
  return JPPaymentUtils.generatePifQuoteNote(params);
}

function generatePifNote(params) {
  return JPPaymentUtils.generatePifNote(params);
}

/**
 * PIF Interest Fee Adjustment Calculation
 * Step 1: Processing Difference = EpicLoan Processing Amount - Today's PIF Quote
 * Step 2: Adjusted Interest Fee = Original EpicLoan Interest Fee - Processing Difference
 * Notation format: $104.91 - $96.17= Y $8.74
 */
function calculateInterestAdjustment(pifInput, epicInput, origInterestInput) {
  return JPPaymentUtils.calculateInterestAdjustment(pifInput, epicInput, origInterestInput);
}

// State for Notes & PIF
let currentEpicNoteId = null;
let activeNotesCategory = 'all';
let notesSearchTerm = '';
const dynamicFormState = {};

// ─── Predefined Notation Dropdowns & Template State Stores ────────────────────
const DENIAL_REASONS = [
  'Active Bankruptcy',
  'Active Military',
  'Approved Loan Value (ALV) Not Met',
  'Bad ABA',
  'Competitor Loans',
  'Competitor NSFs',
  'Customer Has Duplicate Application',
  'Debt Consolidation / Management',
  'DNDB',
  'Do Not Lend Bank',
  'Duplicate Bank Acct.',
  'Inconsistent Income',
  'Negative Bank Account Balance',
  'Negative on Pay Date',
  'No Bank Account',
  'No Income Found',
  'Non-ACH Bank Account',
  'Pre-Paid Bank Account',
  'Refuses to Verify income',
  'Required Decision Logic Not Completed',
  'Savings Account',
  'Self Employed & Unable to Verify Income',
  'Too Many Pay Date Withdrawals',
  'Unable to Verify Bank Account Belongs to Customer',
  'Unable to Verify Identity',
  'Unable to verify via 3WC or Decision Logic',
];

const NOTE_CUSTOM_DROPDOWNS = {
  'note-ndr-ndu': {
    '(ACH Endpoint Update Required Y/N/NA)': {
      placeholder: 'Select NA, Y, or N',
      label: 'Did the ACH Endpoint require an update due to State change?',
      options: ['NA', 'Y', 'N'],
      defaultValue: 'NA',
    },
    '(PDS OR VIKING)': {
      placeholder: 'Select NA, PDS, or VIKING',
      label: 'Updated ACH Endpoint to (if applicable)',
      options: ['NA', 'PDS', 'VIKING'],
      defaultValue: 'NA',
    },
  },
  'note-ghost-call': {
    '(AGENT OR CUSTOMER)': {
      placeholder: 'Select Agent or Customer',
      label: 'Call was disconnected by',
      options: ['AGENT', 'CUSTOMER'],
    },
  },
  'note-rescind-pending': {
    '(Insert Communications Method Email or SMS)': {
      placeholder: 'Select communications method',
      label: 'Communications Method',
      options: ['SMS', 'CHAT', 'EMAIL', 'PHONE'],
    },
  },
  'note-customer-requested-settlement': {
    '(YES/NO)': {
      placeholder: 'Select Yes or No',
      label: 'Request submitted to supervisor for review',
      options: ['Yes', 'No'],
    },
  },
  'note-ach-revoke-all-payments': {
    '(Insert New Payment Method Debit, CC, or Money Order)': {
      placeholder: 'Select payment method',
      label: 'Payment Method',
      options: ['Debit Card', 'Cashier Check', 'Money Order'],
    },
  },
  'note-take-a-payment': {
    '(Insert Payment Method ACH/Debit)': {
      placeholder: 'Select payment method',
      label: 'Payment Method',
      options: ['ACH', 'DEBIT', 'MONEY ORDER', 'Cashier Check'],
    },
  },
  'note-denial': {
    '(Insert Reason for Denial)': {
      placeholder: 'Select denial reason',
      label: 'Reason for Denial',
      searchable: true,
      options: DENIAL_REASONS,
    },
  },
  'note-follow-up-times-numbers': {
    '(Insert Follow Up Time)': {
      placeholder: 'Select follow-up time',
      label: 'Follow Up Time',
      options: ['8:00 PM', '9:00 PM', '10:00 PM', '11:00 PM'],
    },
    '(Insert all Follow Up Numbers applicable 4, 6, 8, 9)': {
      placeholder: 'Select follow-up numbers',
      label: 'Follow Up Numbers',
      options: ['4, 6, 8', '6 & 8'],
    },
  },
  'note-top-up-manual': {
    '(Insert Follow Up Time)': {
      placeholder: 'Select follow-up time',
      label: 'Follow Up Time',
      options: ['8:00 PM', '10:00 PM', '11:00 PM'],
    },
  },
  'note-top-up-agent-portal': {
    '(Insert Follow Up Time)': {
      placeholder: 'Select follow-up time',
      label: 'Follow Up Time',
      options: ['8:00 PM', '10:00 PM', '11:00 PM'],
    },
  },
  'note-loan-origination': {
    '(Insert Follow-Up Time)': {
      placeholder: 'Select follow-up time',
      label: 'Follow Up Time',
      options: ['8:00 PM', '10:00 PM', '11:00 PM'],
    },
  },
  'note-loan-transfer': {
    '(Insert Follow-Up Time)': {
      placeholder: 'Select follow-up time',
      label: 'Follow Up Time',
      options: ['8:00 PM', '10:00 PM', '11:00 PM'],
    },
  },
  'note-verification-questions-rc-vip-af': {
    '(Insert Follow-Up Time)': {
      placeholder: 'Select follow-up time',
      label: 'Follow Up Time',
      options: ['8:00 PM', '10:00 PM', '11:00 PM'],
    },
  },
  'note-verification-questions-complete': {
    '(Insert Pay Frequency Weekly, Bi-Weekly, Semi-Monthly, Monthly)': {
      placeholder: 'Select pay frequency',
      label: 'Pay Frequency',
      options: ['Weekly', 'Bi-Weekly', 'Semi-Monthly', 'Monthly'],
    },
  },
};

// Isolated form stores per template
const templateFormStores = {};

function getTemplateValue(noteId, key) {
  if (templateFormStores[noteId]) {
    if (templateFormStores[noteId][key] !== undefined) {
      return templateFormStores[noteId][key];
    }
    if (noteId === 'note-pif-quote-pending-existing' && key !== '(Y/N)' && dynamicFormState[key] !== undefined) {
      return dynamicFormState[key];
    }
    const defaultVal = NOTE_CUSTOM_DROPDOWNS[noteId]?.[key]?.defaultValue;
    return defaultVal !== undefined ? defaultVal : '';
  }
  if (noteId === 'note-pif-quote-pending-existing' && key !== '(Y/N)') {
    return dynamicFormState[key] || '';
  }
  const defaultVal = NOTE_CUSTOM_DROPDOWNS[noteId]?.[key]?.defaultValue;
  return defaultVal !== undefined ? defaultVal : '';
}

function setTemplateValue(noteId, key, val) {
  if (!templateFormStores[noteId]) templateFormStores[noteId] = {};
  templateFormStores[noteId][key] = val;
  dynamicFormState[key] = val; // keep synced for backward compatibility (e.g. PIF quote transfer)
}

function clearTemplateValues(noteId) {
  if (templateFormStores[noteId]) {
    delete templateFormStores[noteId];
  }
}

// Searchable Combobox Component Factory
function createSearchableCombobox({ fieldId, label, placeholder, options, currentValue, onSelect }) {
  const wrapper = document.createElement('div');
  wrapper.className = 'combobox-container';
  wrapper.id = `${fieldId}-combobox`;

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'combobox-trigger' + (currentValue ? ' has-value' : '');
  trigger.id = `${fieldId}-trigger`;
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-label', label);

  const selectedSpan = document.createElement('span');
  selectedSpan.className = currentValue ? 'combobox-selected-text' : 'combobox-placeholder';
  selectedSpan.textContent = currentValue || placeholder;
  trigger.appendChild(selectedSpan);

  const chevron = document.createElement('span');
  chevron.className = 'combobox-chevron-icon';
  chevron.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
  trigger.appendChild(chevron);
  wrapper.appendChild(trigger);

  const dropdown = document.createElement('div');
  dropdown.className = 'combobox-dropdown';
  dropdown.id = `${fieldId}-dropdown`;
  dropdown.hidden = true;

  const searchWrap = document.createElement('div');
  searchWrap.className = 'combobox-search-wrap';
  searchWrap.innerHTML = '<svg class="combobox-search-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>';

  const searchInput = document.createElement('input');
  searchInput.id = `${fieldId}-search`;
  searchInput.type = 'text';
  searchInput.className = 'combobox-search-input';
  searchInput.placeholder = `Search ${options.length} denial reasons...`;
  searchInput.autocomplete = 'off';
  searchInput.spellcheck = false;
  searchWrap.appendChild(searchInput);
  dropdown.appendChild(searchWrap);

  const list = document.createElement('div');
  list.className = 'combobox-options-list';
  list.setAttribute('role', 'listbox');
  list.tabIndex = -1;
  dropdown.appendChild(list);
  wrapper.appendChild(dropdown);

  let highlightedIndex = -1;
  let currentFiltered = options.slice();

  function renderList(query = '') {
    list.replaceChildren();
    const q = query.trim().toLowerCase();
    currentFiltered = q
      ? options.filter(opt => opt.toLowerCase().includes(q))
      : options.slice();

    if (currentFiltered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'combobox-empty';
      empty.textContent = 'No matching denial reasons';
      list.appendChild(empty);
      highlightedIndex = -1;
      return;
    }

    currentFiltered.forEach((opt, idx) => {
      const item = document.createElement('div');
      item.className = 'combobox-option' + (opt === currentValue ? ' selected' : '') + (idx === highlightedIndex ? ' highlighted' : '');
      item.setAttribute('role', 'option');
      item.setAttribute('aria-selected', String(opt === currentValue));
      item.textContent = opt;

      item.addEventListener('mouseenter', () => {
        highlightedIndex = idx;
        updateHighlight();
      });

      item.addEventListener('click', (e) => {
        e.stopPropagation();
        selectOption(opt);
      });

      list.appendChild(item);
    });
  }

  function updateHighlight() {
    const items = list.querySelectorAll('.combobox-option');
    items.forEach((item, idx) => {
      item.classList.toggle('highlighted', idx === highlightedIndex);
      if (idx === highlightedIndex) {
        item.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  function selectOption(opt) {
    currentValue = opt;
    selectedSpan.textContent = opt;
    selectedSpan.className = 'combobox-selected-text';
    trigger.classList.add('has-value');
    closeDropdown();
    onSelect(opt);
  }

  function openDropdown() {
    dropdown.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    searchInput.value = '';
    highlightedIndex = -1;
    renderList('');
    setTimeout(() => searchInput.focus(), 50);
  }

  function closeDropdown() {
    dropdown.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }

  trigger.addEventListener('click', (e) => {
    e.stopPropagation();
    if (dropdown.hidden) {
      openDropdown();
    } else {
      closeDropdown();
    }
  });

  searchInput.addEventListener('input', (e) => {
    highlightedIndex = 0;
    renderList(e.target.value);
  });

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (currentFiltered.length > 0) {
        highlightedIndex = (highlightedIndex + 1) % currentFiltered.length;
        updateHighlight();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (currentFiltered.length > 0) {
        highlightedIndex = (highlightedIndex - 1 + currentFiltered.length) % currentFiltered.length;
        updateHighlight();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (currentFiltered.length > 0 && highlightedIndex >= 0 && highlightedIndex < currentFiltered.length) {
        selectOption(currentFiltered[highlightedIndex]);
      } else if (currentFiltered.length === 1) {
        selectOption(currentFiltered[0]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeDropdown();
      trigger.focus();
    } else if (e.key === 'Tab') {
      closeDropdown();
    }
  });

  document.addEventListener('click', (e) => {
    if (!wrapper.contains(e.target) && !dropdown.hidden) {
      closeDropdown();
    }
  });

  return wrapper;
}


// Placeholder parser (per-occurrence indexing for repeated generic tokens while preserving unified Mil/BK/CCCS Y/N/NA)
const GENERIC_REPEATABLE_PLACEHOLDER_RE = /^(?:y\/n|y\/na|y\/n\/na|mm\/dd\/yy)$/i;
const MIL_BK_DEBT_LINE_RE = /military|bankruptcy|deb(?:t|it)\s+consolidation/i;

function getPlaceholderTemplateValue(noteId, placeholder) {
  if (!placeholder) return '';
  const store = templateFormStores[noteId];
  const key = placeholder.key || placeholder.raw;
  if (store && Object.prototype.hasOwnProperty.call(store, key)) {
    return store[key];
  }
  if (key !== placeholder.raw && store && Object.prototype.hasOwnProperty.call(store, placeholder.raw)) {
    return store[placeholder.raw];
  }
  return getTemplateValue(noteId, key);
}

function applyTemplatePlaceholderReplacements(body, placeholders, resolveFn) {
  const source = String(body || '');
  if (!source || !Array.isArray(placeholders) || !placeholders.length) return source;
  const edits = [];
  placeholders.forEach((p, idx) => {
    const resolved = resolveFn(p, idx);
    if (resolved === null || resolved === undefined) return;
    const occs = Array.isArray(p.occurrences) && p.occurrences.length ? p.occurrences : null;
    if (occs) {
      for (const occ of occs) {
        if (Number.isInteger(occ.start) && Number.isInteger(occ.end) && occ.end >= occ.start) {
          edits.push({ start: occ.start, end: occ.end, replacement: String(resolved) });
        }
      }
    }
  });
  if (!edits.length) return source;
  edits.sort((a, b) => b.start - a.start);
  let out = source;
  for (const ed of edits) {
    out = out.slice(0, ed.start) + ed.replacement + out.slice(ed.end);
  }
  return out;
}

function parseTemplatePlaceholders(body) {
  if (!body) return [];
  const source = String(body);
  const regex = /\((?:Insert\s+[^)]+|Y\/N\/NA|Y\/NA|Y\/N|MM\/DD\/YY|Customer's[^)]+|Agent's[^)]+|Reason[^)]+|Caller's[^)]+|Details[^)]+|Payment[^)]+|Amount[^)]+|Date[^)]+|Name[^)]+|Number[^)]+|Employer[^)]+|Bank[^)]+|Reference[^)]+|Notes[^)]+|N\/A|Other[^)]+|[A-Z0-9\s/,'\-&]+)\)/gi;

  // First pass: collect every non-excluded token with exact character offsets and line context
  const rawHits = [];
  const rawCounts = new Map();
  let offset = 0;
  let currentSection = '';
  const lines = source.split('\n');
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    const trimmed = line.trim();
    const secMatch = /^Type:\s*([^(\n]+)/i.exec(trimmed);
    if (secMatch) {
      currentSection = secMatch[1].trim();
    }
    regex.lastIndex = 0;
    let m;
    while ((m = regex.exec(line)) !== null) {
      const raw = m[0];
      const inner = raw.slice(1, -1).trim();
      if (/^if\s+applicable$/i.test(inner)) continue;
      if (/^(?:s|es)$/i.test(inner)) continue;

      let type = 'text';
      if (/(?:^|\s)y\/n\/na$/i.test(inner)) {
        type = 'ynna';
      } else if (/(?:^|\s)y\/na$/i.test(inner)) {
        type = 'yna';
      } else if (/(?:^|\s)y\/n$/i.test(inner)) {
        type = 'yn';
      } else if (/accepted\/declined/i.test(inner)) {
        type = 'decision';
      } else if (/mm\/dd\/yy/i.test(inner) || /\bdate\b/i.test(inner)) {
        type = 'date';
      } else if (/\$xxx\.xx/i.test(inner) && !/\bvs\.?\b/i.test(inner)) {
        type = 'currency';
      } else if (/^(?:insert\s+)?(?:pif\s+amount|current\s+balance\s+owing\b)/i.test(inner)) {
        type = 'currency';
      }

      const start = offset + m.index;
      const end = start + raw.length;
      const beforeMatch = line.slice(0, m.index);
      const linePrefix = beforeMatch
        .replace(/^[•\-\*\u2022\s]+/, '')
        .replace(/\s*\(if\s+applicable\)\s*$/i, '')
        .replace(/[:?\s]+$/, '')
        .trim();
      const isMilBkDebt = type === 'ynna' && MIL_BK_DEBT_LINE_RE.test(beforeMatch);

      rawCounts.set(raw, (rawCounts.get(raw) || 0) + 1);
      rawHits.push({
        raw,
        inner,
        type,
        start,
        end,
        lineIndex: li,
        linePrefix,
        section: currentSection,
        isMilBkDebt,
      });
    }
    offset += line.length + 1; // +1 for '\n'
  }

  // Second pass: group unified Mil/BK/CCCS Y/N/NA and repeated named tokens,
  // while splitting repeated generic tokens ((Y/N), (Y/NA), (MM/DD/YY), non-Mil Y/N/NA) per occurrence.
  const matches = [];
  const groupedByKey = new Map();
  const occCounterByRaw = new Map();
  const labelCounts = new Map();

  for (const hit of rawHits) {
    const isGenericRepeatable = GENERIC_REPEATABLE_PLACEHOLDER_RE.test(hit.inner) && !hit.isMilBkDebt;
    const totalForRaw = rawCounts.get(hit.raw) || 1;

    if (hit.isMilBkDebt) {
      const groupKey = hit.raw;
      if (groupedByKey.has(groupKey)) {
        groupedByKey.get(groupKey).occurrences.push({ start: hit.start, end: hit.end, lineIndex: hit.lineIndex });
      } else {
        const entry = {
          raw: hit.raw,
          key: hit.raw,
          label: hit.inner,
          type: hit.type,
          occurrences: [{ start: hit.start, end: hit.end, lineIndex: hit.lineIndex }],
        };
        groupedByKey.set(groupKey, entry);
        matches.push(entry);
      }
      continue;
    }

    if (isGenericRepeatable && totalForRaw > 1) {
      const occIdx = occCounterByRaw.get(hit.raw) || 0;
      occCounterByRaw.set(hit.raw, occIdx + 1);
      const key = `${hit.raw}__occ${occIdx}`;
      let baseLabel = hit.linePrefix || hit.inner;
      const normBase = baseLabel.toLowerCase();
      const prevCount = labelCounts.get(normBase) || 0;
      labelCounts.set(normBase, prevCount + 1);
      if (prevCount > 0) {
        if (hit.section) {
          baseLabel = `${hit.section} - ${baseLabel}`;
        } else {
          baseLabel = `${baseLabel} (${prevCount + 1})`;
        }
      }
      const entry = {
        raw: hit.raw,
        key,
        label: baseLabel,
        type: hit.type,
        hasContextLabel: Boolean(hit.linePrefix),
        occurrences: [{ start: hit.start, end: hit.end, lineIndex: hit.lineIndex }],
      };
      matches.push(entry);
      continue;
    }

    const groupKey = hit.raw;
    if (groupedByKey.has(groupKey)) {
      groupedByKey.get(groupKey).occurrences.push({ start: hit.start, end: hit.end, lineIndex: hit.lineIndex });
    } else {
      const entry = {
        raw: hit.raw,
        key: hit.raw,
        label: isGenericRepeatable && hit.linePrefix && !/^y\/n\/na$/i.test(hit.inner) ? hit.linePrefix : hit.inner,
        type: hit.type,
        hasContextLabel: Boolean(isGenericRepeatable && hit.linePrefix && !/^y\/n\/na$/i.test(hit.inner)),
        occurrences: [{ start: hit.start, end: hit.end, lineIndex: hit.lineIndex }],
      };
      groupedByKey.set(groupKey, entry);
      matches.push(entry);
    }
  }

  return matches;
}

// Direct 1-click pairing between Phone Desk EPIC Notes and Verbatim Call Scripts
const EPIC_NOTE_TO_SCRIPT_MAP = {
  'note-loan-origination': { scriptKey: 'terms-conditions', label: 'Terms & Conditions' },
  'note-top-up-agent-portal': { scriptKey: 'top-up', label: 'Top Up Script' },
  'note-top-up-manual': { scriptKey: 'top-up', label: 'Top Up Script' },
  'note-banking-verification-manual-3way': { scriptKey: 'three-way-bank-call', label: '3 Way Bank Call' },
  'note-banking-verification-payment-3way': { scriptKey: 'three-way-bank-call', label: '3 Way Bank Call' },
  'note-pay-in-full': { scriptKey: 'pay-in-full-disclosure', label: 'Pay in Full Disclosure' },
  'note-rescind-pending': { scriptKey: 'rescind-loan', label: 'Rescind a Loan' },
  'note-rescind-processed': { scriptKey: 'rescind-loan', label: 'Rescind a Loan' },
  'note-reschedule-payment': { scriptKey: 'reschedule-payment', label: 'Reschedule Payment' },
  'note-skip-payment': { scriptKey: 'skip-payment', label: 'Skip a Payment' },
  'note-ach-revoke-all-payments': { scriptKey: 'ach-revoke', label: 'ACH Revoke' },
  'note-ach-revoke-single-payment': { scriptKey: 'ach-revoke', label: 'ACH Revoke' },
  'note-denial': { scriptKey: 'denial', label: 'Denial Script' },
  'note-credit-freeze-denial': { scriptKey: 'credit-freeze-denial', label: 'Credit Freeze Denial' },
  'note-top-up-denial-customer': { scriptKey: 'top-up-denial', label: 'Top Up Denial Script' },
  'note-top-up-denial-company': { scriptKey: 'top-up-denial', label: 'Top Up Denial Script' },
  'note-ghost-call': { scriptKey: 'ghost', label: 'Ghost Script' },
};

// Optional non-blocking 3-item QA micro-checklists on strict-QA Phone Desk templates
const NOTE_QA_CHECKLIST_KEY = 'jp-workspace.qa-checklist.v1';
const NOTE_QA_CHECKLISTS = {
  'note-pay-in-full': ['Verified Identity', 'Read Payment Disclosure', 'Sent Auth Email'],
  'note-rescind-pending': ['Confirmed Funding Status', 'Read Rescind Disclosure', 'Sent Auth Email'],
  'note-rescind-processed': ['Confirmed Funding Received', 'Read Rescind Disclosure', 'Sent Auth Email'],
  'note-loan-origination': ['Verified Not Military/BK/CCCS', 'Read Terms & APR Digits', 'Confirmed E-Sign Cutoff'],
  'note-top-up-agent-portal': ['Read Top Up Terms & APR', 'Advised 7 PM CST Cutoff', 'Confirmed E-Sign'],
  'note-top-up-manual': ['Read Top Up Terms & APR', 'Advised 7 PM CST Cutoff', 'Confirmed E-Sign'],
  'note-ach-revoke-all-payments': ['Advised Payments Still Due', 'Confirmed Alt Method', 'Read ACH Revoke Script'],
  'note-ach-revoke-single-payment': ['Advised Payment Still Due', 'Confirmed Alt Method', 'Read Revoke Disclosure'],
  'note-reschedule-payment': ['Confirmed New & Next Due Date', 'Read Reschedule Script', 'Sent Auth Email'],
};

let noteQaHidden = false;
try {
  noteQaHidden = localStorage.getItem(NOTE_QA_CHECKLIST_KEY) === 'hidden';
} catch { }
const noteQaCheckedState = new Map();

function getPairedScriptForNote(noteId) {
  return EPIC_NOTE_TO_SCRIPT_MAP[noteId] || null;
}

function getQaChecklistForNote(noteId) {
  return NOTE_QA_CHECKLISTS[noteId] ? [...NOTE_QA_CHECKLISTS[noteId]] : [];
}

let currentNoteKbHref = '';

function syncNoteReferenceStrip(kbHref, pair) {
  const refStrip = $('note-ref-strip');
  const kbRow = $('note-kb-row');
  const kbLink = $('note-kb-link');
  const kbNa = $('note-kb-na');
  const divider = $('note-ref-divider');
  const scriptGroup = $('note-script-ref-group');
  const hasKb = Boolean(kbHref);
  const hasScript = Boolean(pair);

  if (kbLink && kbNa) {
    if (hasKb) {
      kbLink.href = kbHref;
      kbLink.hidden = false;
      kbNa.hidden = true;
    } else {
      kbLink.hidden = true;
      kbNa.hidden = true;
    }
  }
  if (kbRow) kbRow.hidden = !hasKb;
  if (scriptGroup) scriptGroup.hidden = !hasScript;
  if (divider) divider.hidden = !(hasKb && hasScript);
  if (refStrip) refStrip.hidden = !(hasKb || hasScript);
}

function syncNoteScriptPairing(noteId) {
  const btn = $('note-open-script-btn');
  const labelEl = $('note-open-script-label');
  const pair = getPairedScriptForNote(noteId);
  const activeNote = noteId ? availableEpicNotes.find(n => n.id === noteId) : null;
  if (noteId === null || noteId === undefined || noteId === '') {
    currentNoteKbHref = '';
  } else if (activeNote) {
    currentNoteKbHref = (activeNote.kbUrl || activeNote.kbLink || '').trim();
  }

  if (btn) {
    if (!pair) {
      btn.hidden = true;
      delete btn.dataset.targetScript;
    } else {
      btn.hidden = false;
      btn.dataset.targetScript = pair.scriptKey;
      btn.title = `Open ${pair.label} verbatim script side-by-side in Call Companion`;
      if (labelEl) labelEl.textContent = `Open ${pair.label}`;
    }
  }

  syncNoteReferenceStrip(currentNoteKbHref, pair);
  const activeNoteTitle = activeNote?.title || (noteId ? ($('note-active-title-label')?.textContent || '') : '');
  globalThis.JPShiftScratchpad?.setPairedNoteScript?.(pair, {
    noteId: noteId || '',
    noteTitle: activeNoteTitle,
  });
}

function renderNoteQaStrip(noteId, resetChecked = false) {
  const strip = $('note-qa-strip');
  const itemsWrap = $('note-qa-items');
  const countEl = $('note-qa-count');
  const toggleBtn = $('note-qa-toggle-btn');
  if (!strip) return;

  const items = getQaChecklistForNote(noteId);
  if (!items.length) {
    strip.hidden = true;
    return;
  }

  strip.hidden = false;
  if (resetChecked || !noteQaCheckedState.has(noteId)) {
    noteQaCheckedState.set(noteId, new Set());
  }
  const checkedSet = noteQaCheckedState.get(noteId);

  strip.classList?.toggle('is-collapsed', noteQaHidden);
  if (toggleBtn) {
    toggleBtn.textContent = noteQaHidden ? 'Show QA Check' : 'Hide';
    toggleBtn.setAttribute('aria-pressed', noteQaHidden ? 'true' : 'false');
    toggleBtn.title = noteQaHidden ? 'Show optional QA reminder checklist' : 'Hide optional QA reminder checklist';
  }
  if (countEl) {
    countEl.textContent = `${checkedSet.size}/${items.length}`;
    countEl.classList?.toggle('is-all-done', checkedSet.size === items.length);
  }
  if (!itemsWrap || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  itemsWrap.hidden = noteQaHidden;
  itemsWrap.replaceChildren?.();
  items.forEach((text, idx) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    const isChecked = checkedSet.has(idx);
    pill.className = 'note-qa-pill' + (isChecked ? ' is-checked' : '');
    pill.setAttribute('aria-pressed', isChecked ? 'true' : 'false');
    pill.dataset.qaIdx = String(idx);
    pill.innerHTML = `<span class="note-qa-dot" aria-hidden="true">${isChecked ? '&#10003;' : ''}</span><span>${escapeHtml(text)}</span>`;
    pill.addEventListener('click', () => {
      if (checkedSet.has(idx)) checkedSet.delete(idx);
      else checkedSet.add(idx);
      renderNoteQaStrip(noteId, false);
    });
    itemsWrap.appendChild(pill);
  });
}

if ($('note-open-script-btn')) {
  $('note-open-script-btn').addEventListener('click', () => {
    const scriptKey = $('note-open-script-btn')?.dataset?.targetScript;
    if (!scriptKey) return;
    if (typeof globalThis.JPShiftScratchpad?.openScript === 'function') {
      globalThis.JPShiftScratchpad.openScript(scriptKey, {
        noteId: currentEpicNoteId || '',
        noteTitle: $('note-active-title-label')?.textContent || '',
      });
      return;
    }
    routeTo('phone', 'scripts');
    if (globalThis.JPPhoneScripts) {
      globalThis.JPPhoneScripts.setCategory?.('all');
      globalThis.JPPhoneScripts.setSearch?.('');
      globalThis.JPPhoneScripts.selectScript?.(scriptKey);
    }
  });
}

if ($('note-qa-toggle-btn')) {
  $('note-qa-toggle-btn').addEventListener('click', () => {
    noteQaHidden = !noteQaHidden;
    try { localStorage.setItem(NOTE_QA_CHECKLIST_KEY, noteQaHidden ? 'hidden' : 'shown'); } catch { }
    if (currentEpicNoteId) renderNoteQaStrip(currentEpicNoteId, false);
  });
}

function selectEpicNote(noteId, preserveSearch = false) {
  if (!noteId) {
    returnToNotesBrowse();
    return;
  }
  const note = availableEpicNotes.find(n => n.id === noteId);
  if (!note) {
    returnToNotesBrowse();
    return;
  }
  currentEpicNoteId = note.id;
  activeEpicPinNoteId = note.id;
  syncActiveNotePinButtons();
  recordEpicNoteUsage(note.id, { copied: false });

  // Hide browse view and show form + output panes
  if ($('notes-browse-view')) $('notes-browse-view').hidden = true;
  if ($('notes-input-pane')) $('notes-input-pane').hidden = false;
  if ($('notes-output-pane')) $('notes-output-pane').hidden = false;
  if ($('btn-notes-back-browse')) $('btn-notes-back-browse').hidden = false;
  if ($('note-copy-title-top')) $('note-copy-title-top').hidden = false;
  if ($('note-reset')) $('note-reset').hidden = false;

  // Reset internal form panel scroll to top
  $('notes-pif-form')?.scrollTo(0, 0);
  $('notes-dynamic-form')?.scrollTo(0, 0);
  $('notes-input-pane')?.scrollTo(0, 0);
  $('notes-output-pane')?.scrollTo(0, 0);

  // Sync select dropdown
  const selectEl = $('notes-template-select');
  if (selectEl && selectEl.value !== note.id) {
    selectEl.value = note.id;
  }

  // Update header titles & badges
  if ($('note-active-title-label')) $('note-active-title-label').textContent = note.title;
  if ($('note-active-cat-label')) $('note-active-cat-label').textContent = note.category;
  if ($('note-output-subject')) $('note-output-subject').textContent = note.title;
  currentNoteKbHref = (note.kbUrl || note.kbLink || '').trim();
  syncNoteScriptPairing(note.id);
  renderNoteQaStrip(note.id, true);

  // Instructions card
  const instrCard = $('note-instruction-card');
  const instrText = $('note-instruction-text');
  if (instrCard && instrText) {
    if (note.instructions && note.instructions.trim()) {
      instrText.textContent = note.instructions;
      instrCard.hidden = false;
    } else {
      instrCard.hidden = true;
    }
  }

  // Toggle form: PIF vs Dynamic
  const isPif = note.id === 'note-pay-in-full';
  if ($('notes-pif-form')) $('notes-pif-form').hidden = !isPif;
  if ($('notes-dynamic-form')) $('notes-dynamic-form').hidden = isPif;
  if ($('note-example')) $('note-example').hidden = !isPif;
  if ($('notes-right-adj-wrap')) $('notes-right-adj-wrap').hidden = !isPif;
  if ($('notes-output-pane')) $('notes-output-pane').classList.toggle('pif-mode', isPif);

  if (isPif) {
    if (!manualProcDateSelected) {
      initPifDates(false);
    }
    updateNotes();
  } else {
    renderDynamicForm(note);
  }
  syncProceedButtonState(note);
}

let pifToastTimer = null;
function showPifTransferFeedback(message, type = 'success') {
  const toast = $('pif-transfer-toast');
  if (!toast) return;

  toast.className = 'pif-transfer-toast show' + (type === 'warning' ? ' toast-warning' : '');
  const iconSvg = type === 'warning'
    ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';

  toast.innerHTML = `${iconSvg}<span>${escapeHtml(message)}</span>`;

  clearTimeout(pifToastTimer);
  pifToastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 4500);
}

function syncProceedButtonState(note) {
  const isPifQuote = note && note.id === 'note-pif-quote-pending-existing';
  const paneBtn = $('btn-proceed-pif');
  const formBtn = $('btn-proceed-pif-form');
  const statusEl = $('pif-handoff-status');

  if (paneBtn) {
    paneBtn.hidden = !isPifQuote;
  }

  if (!isPifQuote) return;

  const decision = dynamicFormState['(Insert Accepted/Declined)'];
  const rawAmt = dynamicFormState['(Insert PIF Amount Quoted $XXX.XX)'];
  const cents = parseCents(rawAmt);

  const canProceed = decision === 'Accepted' && cents > 0;

  if (paneBtn) {
    paneBtn.disabled = !canProceed;
  }
  if (formBtn) {
    formBtn.disabled = !canProceed;
  }

  if (statusEl) {
    if (decision === 'Accepted') {
      if (cents > 0) {
        statusEl.textContent = `Customer accepted quote. Ready to transfer ${(cents / 100).toFixed(2)} to PAY IN FULL.`;
      } else {
        statusEl.textContent = 'Customer accepted. Enter a valid quoted PIF amount above to proceed.';
      }
    } else if (decision === 'Declined') {
      statusEl.textContent = 'Customer declined quote. Transfer to PAY IN FULL is not available.';
    } else {
      statusEl.textContent = 'Select customer decision (Accepted) to enable PAY IN FULL transfer.';
    }
  }
}

function proceedToPayInFull() {
  const decisionKey = '(Insert Accepted/Declined)';
  const decisionVal = dynamicFormState[decisionKey];

  if (decisionVal === 'Declined') {
    showPifTransferFeedback('Customer declined quote. Transfer to PAY IN FULL is only available for accepted quotes.', 'warning');
    return;
  }
  if (decisionVal !== 'Accepted') {
    showPifTransferFeedback('Please select customer decision as "Accepted" before proceeding.', 'warning');
    return;
  }

  const amountKey = '(Insert PIF Amount Quoted $XXX.XX)';
  const rawAmount = dynamicFormState[amountKey];
  const parsedCents = parseCents(rawAmount);

  if (!rawAmount || parsedCents <= 0) {
    showPifTransferFeedback('Please enter a valid quoted PIF amount greater than $0.00.', 'warning');
    return;
  }

  const formattedAmount = '$' + (parsedCents / 100).toFixed(2);

  // Check if PAY IN FULL already has a different amount
  const existingPifAmount = $('note-pifamount')?.value;
  if (existingPifAmount && parseCents(existingPifAmount) > 0 && parseCents(existingPifAmount) !== parsedCents) {
    const existingFormatted = (parseCents(existingPifAmount) / 100).toFixed(2);
    const confirmOverwrite = window.confirm(
      `PAY IN FULL already contains a PIF amount of ${existingFormatted}.\n\nDo you want to overwrite it with the quoted amount of ${formattedAmount}?`
    );
    if (!confirmOverwrite) return;
  }

  // Transfer the quoted amount and pending payment selection
  if ($('note-pifamount')) {
    $('note-pifamount').value = formattedAmount;
  }
  const quotePendingVal = getTemplateValue('note-pif-quote-pending-existing', '(Y/N)') || 'NA';
  if ($('note-pendingnotify') && ['Y', 'N', 'NA'].includes(quotePendingVal)) {
    $('note-pendingnotify').value = quotePendingVal;
  }

  // Date comparison notice: if quote date differs from intended processing date
  const quoteDateKey = '(Insert the Pay Off Date for the PIF Quote MM/DD/YY)';
  const quoteDate = dynamicFormState[quoteDateKey];
  const procDate = $('note-procdate')?.value;
  let dateNotice = '';
  if (quoteDate && procDate) {
    const formattedQuoteDate = formatNoteDate(quoteDate);
    const formattedProcDate = formatNoteDate(procDate);
    if (formattedQuoteDate !== formattedProcDate) {
      dateNotice = ` (Note: Quote date ${formattedQuoteDate} differs from processing date ${formattedProcDate}; payoff may need recalculation)`;
    }
  }

  // Switch to PAY IN FULL template
  selectEpicNote('note-pay-in-full');

  // Trigger calculations and output preview
  updateNotes();

  // Show subtle confirmation toast
  showPifTransferFeedback(`PIF amount (${formattedAmount}) transferred successfully.${dateNotice}`, 'success');

  // Focus next logical input
  setTimeout(() => {
    $('note-epicamount')?.focus();
  }, 100);
}

function formatPlaceholderLabel(rawLabel, noteId) {
  if (/accepted\/declined/i.test(rawLabel)) {
    return 'Customer Decision (Accepted / Declined) <span class="req-star">*</span>';
  }
  if (/pif amount quoted/i.test(rawLabel)) {
    return 'PIF Amount Quoted ($) <span class="req-star">*</span>';
  }
  if (/pay off date for the pif quote/i.test(rawLabel)) {
    return 'Quote Pay Off Date <span class="req-star">*</span>';
  }
  if (/payment method/i.test(rawLabel)) {
    return 'Payment Method <span class="req-star">*</span>';
  }
  if (/reason for denial/i.test(rawLabel)) {
    return 'Reason for Denial <span class="req-star">*</span>';
  }
  if (/follow-?up time/i.test(rawLabel)) {
    return 'Follow Up Time <span class="req-star">*</span>';
  }
  if (/follow up numbers/i.test(rawLabel)) {
    return 'Follow Up Numbers <span class="req-star">*</span>';
  }
  if (/pay frequency/i.test(rawLabel)) {
    return 'Pay Frequency <span class="req-star">*</span>';
  }
  if (/^y\/n\/na$/i.test(rawLabel) || /^\(y\/n\/na\)$/i.test(rawLabel)) {
    return 'Verified Not Military / Bankruptcy / Debt Consolidation (if applicable) <span class="req-star">*</span>';
  }
  if (/^terms\s*&\s*conditions\s+y\/na$/i.test(rawLabel)) {
    return 'Terms &amp; Conditions';
  }
  if (/^e-signed\s+y\/na$/i.test(rawLabel)) {
    return 'E-Signed by Customer';
  }
  if (/^y\/na$/i.test(rawLabel)) {
    return 'Y/NA';
  }
  if (/^y\/n$/i.test(rawLabel) && noteId === 'note-pif-quote-pending-existing') {
    return 'Notified Customer of Pending Payment (if applicable)';
  }
  let label = rawLabel;
  if (/^Insert\s+/i.test(label)) {
    label = label.replace(/^Insert\s+/i, '');
  }
  if (noteId === 'note-ndr-ndu') {
    if (/ach endpoint update required/i.test(label)) return 'Did the ACH Endpoint require an update due to State change?';
    if (/^pds or viking$/i.test(label)) return 'Updated ACH Endpoint to (if applicable)';
    label = label.replace(/\s+Y\/N$/i, '');
  }
  return escapeHtml(label);
}

function renderDynamicForm(note) {
  const container = $('notes-dynamic-form');
  if (!container) return;
  container.replaceChildren();

  if (Array.isArray(note.checklistItems) && note.checklistItems.length > 0) {
    if ($('note-field-count')) {
      $('note-field-count').textContent = `${note.checklistItems.length} options ready`;
    }

    const listEl = document.createElement('div');
    listEl.id = 'additional-notes-checklist';
    listEl.className = 'additional-notes-checklist';

    note.checklistItems.forEach((item, idx) => {
      const checkKey = `check:${item.key}`;
      const inputKey = `input:${item.key}`;
      const isChecked = Boolean(getTemplateValue(note.id, checkKey));

      const itemEl = document.createElement('div');
      itemEl.className = 'additional-note-item' + (isChecked ? ' is-checked' : '');

      const rowLabel = document.createElement('label');
      rowLabel.className = 'additional-note-check-row';
      rowLabel.htmlFor = `addnote-check-${idx}`;

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.id = `addnote-check-${idx}`;
      checkbox.className = 'additional-note-checkbox';
      checkbox.checked = isChecked;

      const textSpan = document.createElement('span');
      textSpan.className = 'additional-note-check-text';
      textSpan.textContent = item.hasInput ? item.prefix : item.text;

      rowLabel.appendChild(checkbox);
      rowLabel.appendChild(textSpan);
      itemEl.appendChild(rowLabel);

      let textInput = null;
      if (item.hasInput) {
        textInput = document.createElement('input');
        textInput.type = 'text';
        textInput.id = `addnote-input-${idx}`;
        textInput.className = 'additional-note-text-input';
        textInput.autocomplete = 'off';
        textInput.placeholder = item.placeholder || '';
        textInput.value = String(getTemplateValue(note.id, inputKey) || '');

        textInput.addEventListener('input', e => {
          const val = e.target.value;
          setTemplateValue(note.id, inputKey, val);
          if (val.trim() && !checkbox.checked) {
            checkbox.checked = true;
            setTemplateValue(note.id, checkKey, true);
            itemEl.classList?.toggle('is-checked', true);
          }
          updateDynamicNote(note);
        });

        itemEl.appendChild(textInput);
      }

      checkbox.addEventListener('change', e => {
        const checked = Boolean(e.target.checked);
        setTemplateValue(note.id, checkKey, checked);
        itemEl.classList?.toggle('is-checked', checked);
        if (checked && textInput && !textInput.value.trim() && typeof textInput.focus === 'function') {
          textInput.focus();
        }
        updateDynamicNote(note);
      });

      listEl.appendChild(itemEl);
    });

    container.appendChild(listEl);
    updateDynamicNote(note);
    syncProceedButtonState(note);
    return;
  }

  const isPifQuote = note.id === 'note-pif-quote-pending-existing';

  // Default Quote Payoff Date to US Business Today and Pending Payment to NA if not already set
  if (isPifQuote) {
    const qDateKey = '(Insert the Pay Off Date for the PIF Quote MM/DD/YY)';
    if (!getTemplateValue(note.id, qDateKey)) {
      const todayIso = getUsBusinessToday();
      setTemplateValue(note.id, qDateKey, formatDateMMDDYYYY(todayIso) || todayIso);
    }
    const qPendingKey = '(Y/N)';
    if (!getTemplateValue(note.id, qPendingKey)) {
      setTemplateValue(note.id, qPendingKey, 'NA');
    }
  }

  const placeholders = parseTemplatePlaceholders(note.body);
  // Default Managed Fee(s) fields ("Amount of Fees Managed $XXX.XX") to NA for agent convenience
  placeholders.forEach(p => {
    const pKey = p.key || p.raw;
    if (p.type === 'currency' && /fees\s+managed/i.test(p.label)) {
      if (!getPlaceholderTemplateValue(note.id, p)) {
        setTemplateValue(note.id, pKey, 'NA');
      }
    }
  });
  if ($('note-field-count')) {
    $('note-field-count').textContent = `${placeholders.length} field${placeholders.length === 1 ? '' : 's'} ready`;
  }

  if (placeholders.length === 0) {
    const info = document.createElement('div');
    info.className = 'form-group';
    info.innerHTML = '<span class="field-hint-text">This template has no dynamic placeholders. Notation is ready to paste.</span>';
    container.appendChild(info);
    updateDynamicNote(note);
    syncProceedButtonState(note);
    return;
  }

  placeholders.forEach((p, idx) => {
    const pKey = p.key || p.raw;
    const group = document.createElement('div');
    group.className = 'form-group dynamic-placeholder-group';
    const fieldId = `dyn-field-${idx}`;

    const label = document.createElement('label');
    label.htmlFor = fieldId;
    label.innerHTML = `<span>${formatPlaceholderLabel(p.label, note.id)}</span>`;
    group.appendChild(label);

    const val = getPlaceholderTemplateValue(note.id, p);
    const customDropdown = NOTE_CUSTOM_DROPDOWNS[note.id] && (NOTE_CUSTOM_DROPDOWNS[note.id][pKey] || NOTE_CUSTOM_DROPDOWNS[note.id][p.raw]);

    if (customDropdown) {
      if (customDropdown.searchable) {
        // Searchable Combobox for Reason for Denial
        const combobox = createSearchableCombobox({
          fieldId,
          label: customDropdown.label || p.label,
          placeholder: customDropdown.placeholder,
          options: customDropdown.options,
          currentValue: val,
          onSelect: selectedVal => {
            setTemplateValue(note.id, pKey, selectedVal);
            updateDynamicNote(note);
          },
        });
        group.appendChild(combobox);

        const hint = document.createElement('span');
        hint.className = 'field-hint-text';
        hint.id = `${fieldId}-hint`;
        hint.textContent = val ? `Selected: ${val}` : `${customDropdown.options.length} approved reasons available`;
        group.appendChild(hint);
      } else {
        // Standard Predefined Dropdown (TAKE A PAYMENT, FOLLOW-UP, TOP UP, ORIGINATION, VERIFICATIONS)
        const select = document.createElement('select');
        select.id = fieldId;
        select.className = 'config-select dynamic-select';
        select.setAttribute('aria-label', customDropdown.label || p.label);

        const optDefault = document.createElement('option');
        optDefault.value = '';
        optDefault.textContent = customDropdown.placeholder;
        select.appendChild(optDefault);

        customDropdown.options.forEach(opt => {
          const optEl = document.createElement('option');
          optEl.value = opt;
          optEl.textContent = opt;
          select.appendChild(optEl);
        });

        select.value = val || '';
        const hint = document.createElement('span');
        hint.className = 'field-hint-text';
        hint.textContent = val ? `Selected: ${val}` : customDropdown.placeholder;
        select.addEventListener('change', e => {
          setTemplateValue(note.id, pKey, e.target.value);
          hint.textContent = e.target.value ? `Selected: ${e.target.value}` : customDropdown.placeholder;
          updateDynamicNote(note);
        });
        group.appendChild(select);
        group.appendChild(hint);
      }
    } else if (p.type === 'yn' || p.type === 'yna') {
      const isYnaOnly = p.type === 'yna';
      const isPifQuotePending = isPifQuote && p.raw === '(Y/N)';
      const fallbackVal = isPifQuotePending ? 'NA' : '';
      const effectiveVal = val || fallbackVal;
      const secondCode = isYnaOnly ? 'NA' : 'N';
      const secondLabel = isYnaOnly ? 'NA (Not Applicable)' : 'N (No)';
      // Accessible Y/N (or Y/NA or Y/N/NA for PIF Quote Pending Payment) toggle group
      const btnGroup = document.createElement('div');
      btnGroup.className = 'dynamic-yn-group';
      btnGroup.role = 'radiogroup';
      btnGroup.setAttribute('aria-label', p.label);

      const btnY = document.createElement('button');
      btnY.type = 'button';
      btnY.className = 'btn btn-sm btn-ghost dynamic-yn-btn' + (effectiveVal === 'Y' ? ' active' : '');
      btnY.textContent = 'Y (Yes)';
      btnY.onclick = () => {
        const newVal = (getPlaceholderTemplateValue(note.id, p) === 'Y' ? fallbackVal : 'Y');
        setTemplateValue(note.id, pKey, newVal);
        renderDynamicForm(note);
      };

      const btnSecond = document.createElement('button');
      btnSecond.type = 'button';
      btnSecond.className = 'btn btn-sm btn-ghost dynamic-yn-btn' + (effectiveVal === secondCode ? ' active' : '');
      btnSecond.textContent = secondLabel;
      btnSecond.onclick = () => {
        const newVal = (getPlaceholderTemplateValue(note.id, p) === secondCode ? fallbackVal : secondCode);
        setTemplateValue(note.id, pKey, newVal);
        renderDynamicForm(note);
      };

      btnGroup.appendChild(btnY);
      btnGroup.appendChild(btnSecond);

      if (isPifQuotePending) {
        const btnNA = document.createElement('button');
        btnNA.type = 'button';
        btnNA.className = 'btn btn-sm btn-ghost dynamic-yn-btn' + (effectiveVal === 'NA' ? ' active' : '');
        btnNA.textContent = 'NA (Not Applicable)';
        btnNA.onclick = () => {
          setTemplateValue(note.id, pKey, 'NA');
          renderDynamicForm(note);
        };
        btnGroup.appendChild(btnNA);
      }

      group.appendChild(btnGroup);

      const hint = document.createElement('span');
      hint.className = 'field-hint-text';
      hint.textContent = effectiveVal ? `Selected: ${effectiveVal}` : 'Unselected (Click Y or N to record disclosure)';
      group.appendChild(hint);
    } else if (p.type === 'ynna') {
      const select = document.createElement('select');
      select.id = fieldId;
      select.className = 'config-select dynamic-select';
      const ynnaAria = /^y\/n\/na$/i.test(p.label)
        ? 'Verified Not Military / Bankruptcy / Debt Consolidation (if applicable)'
        : p.label;
      select.setAttribute('aria-label', ynnaAria);

      const optPlaceholder = document.createElement('option');
      optPlaceholder.value = '';
      optPlaceholder.textContent = 'Select Y / N / NA';
      select.appendChild(optPlaceholder);

      for (const choice of ['Y', 'N', 'NA']) {
        const option = document.createElement('option');
        option.value = choice;
        option.textContent = choice;
        if (val === choice) option.selected = true;
        select.appendChild(option);
      }

      select.addEventListener('change', (e) => {
        setTemplateValue(note.id, pKey, e.target.value);
        updateDynamicNote(note);
      });

      group.appendChild(select);
    } else if (p.type === 'decision') {
      // Accessible Customer Decision dropdown
      const select = document.createElement('select');
      select.id = fieldId;
      select.className = 'config-select dynamic-select';
      select.setAttribute('aria-label', p.label);

      const optPlaceholder = document.createElement('option');
      optPlaceholder.value = '';
      optPlaceholder.textContent = 'Select customer decision';
      select.appendChild(optPlaceholder);

      const optAccepted = document.createElement('option');
      optAccepted.value = 'Accepted';
      optAccepted.textContent = 'Accepted';
      select.appendChild(optAccepted);

      const optDeclined = document.createElement('option');
      optDeclined.value = 'Declined';
      optDeclined.textContent = 'Declined';
      select.appendChild(optDeclined);

      select.value = val || '';
      select.addEventListener('change', e => {
        setTemplateValue(note.id, pKey, e.target.value);
        updateDynamicNote(note);
        syncProceedButtonState(note);
      });
      group.appendChild(select);

      const hint = document.createElement('span');
      hint.className = 'field-hint-text';
      hint.textContent = val ? `Selected: ${val}` : 'Customer decision (Accepted enables PAY IN FULL transfer)';
      group.appendChild(hint);
    } else {
      const isManagedFee = p.type === 'currency' && /fees\s+managed/i.test(p.label);
      const isDateField = p.type === 'date';
      const input = document.createElement('input');
      input.id = fieldId;
      input.type = 'text';
      input.autocomplete = 'off';
      if (isDateField) {
        if (input.dataset) input.dataset.dateInput = 'true';
        input.inputMode = 'numeric';
        input.spellcheck = false;
      }

      if (isManagedFee) {
        input.inputMode = 'text';
        input.value = val ? normalizeManagedFeeInput(val) : '$';
        input.placeholder = '$0.00 or NA';
        group.appendChild(input);

        const quickRow = document.createElement('div');
        quickRow.className = 'managed-fee-quick-row';
        quickRow.setAttribute('role', 'group');
        quickRow.setAttribute('aria-label', `${p.label} quick options`);

        const naBtn = document.createElement('button');
        naBtn.type = 'button';
        naBtn.id = `${fieldId}-na-btn`;
        naBtn.className = 'btn btn-sm btn-ghost managed-fee-quick-btn';
        naBtn.textContent = 'NA';

        const syncNaBtn = () => {
          const isNa = normalizeManagedFeeInput(input.value) === 'NA';
          naBtn.classList.toggle('active', isNa);
          naBtn.setAttribute('aria-pressed', String(isNa));
        };
        syncNaBtn();

        naBtn.onclick = () => {
          const nextVal = normalizeManagedFeeInput(input.value) === 'NA' ? '$' : 'NA';
          input.value = nextVal;
          setTemplateValue(note.id, pKey, nextVal);
          syncNaBtn();
          updateDynamicNote(note);
        };

        input.addEventListener('focus', () => {
          if (!input.value) input.value = '$';
        });
        input.addEventListener('input', e => {
          const nextVal = normalizeManagedFeeInput(e.target.value);
          if (e.target.value !== nextVal) e.target.value = nextVal;
          setTemplateValue(note.id, pKey, nextVal);
          syncNaBtn();
          updateDynamicNote(note);
        });
        input.addEventListener('blur', () => {
          const nextVal = normalizeManagedFeeInput(input.value) === 'NA'
            ? 'NA'
            : formatCurrencyOnBlur(input.value);
          if (input.value !== nextVal) input.value = nextVal;
          setTemplateValue(note.id, pKey, nextVal);
          syncNaBtn();
          updateDynamicNote(note);
        });

        quickRow.appendChild(naBtn);
        group.appendChild(quickRow);
      } else {
        const isSkipFinalTotal = note.id === 'note-skip-payment' && p.raw === '(Insert Total of Final Payment $XXX.XX)';
        if (isSkipFinalTotal) {
          const calcBox = document.createElement('div');
          calcBox.id = 'skip-note-calc-box';
          calcBox.className = 'skip-calc-box';

          const calcInstruction = document.createElement('div');
          calcInstruction.id = 'skip-note-calc-instruction';
          calcInstruction.className = 'skip-calc-instruction';
          calcInstruction.setAttribute('role', 'note');
          calcInstruction.textContent = 'How to get Final Payment: Enter Last Regular Payment ($) and Next Scheduled Payment Amount ($) below to auto-fill Total of Final Payment ($).';
          calcBox.appendChild(calcInstruction);

          const calcRow = document.createElement('div');
          calcRow.className = 'form-row';

          const lastRegGroup = document.createElement('div');
          lastRegGroup.className = 'form-group';
          const lastRegLabel = document.createElement('label');
          lastRegLabel.htmlFor = 'skip-note-last-reg';
          lastRegLabel.textContent = 'Last Regular Payment Amount ($)';
          const lastRegInput = document.createElement('input');
          lastRegInput.id = 'skip-note-last-reg';
          lastRegInput.type = 'text';
          lastRegInput.inputMode = 'decimal';
          lastRegInput.autocomplete = 'off';
          lastRegInput.placeholder = '$0.00';
          const storedLastReg = getTemplateValue(note.id, '__lastRegPayment');
          lastRegInput.value = storedLastReg ? normalizeCurrencyInput(storedLastReg) : '$';
          attachCurrencyInput(lastRegInput);
          lastRegGroup.appendChild(lastRegLabel);
          lastRegGroup.appendChild(lastRegInput);

          const nextAmtGroup = document.createElement('div');
          nextAmtGroup.className = 'form-group';
          const nextAmtLabel = document.createElement('label');
          nextAmtLabel.htmlFor = 'skip-note-next-amt';
          nextAmtLabel.textContent = 'Next Scheduled Payment Amount ($)';
          const nextAmtInput = document.createElement('input');
          nextAmtInput.id = 'skip-note-next-amt';
          nextAmtInput.type = 'text';
          nextAmtInput.inputMode = 'decimal';
          nextAmtInput.autocomplete = 'off';
          nextAmtInput.placeholder = '$0.00';
          const storedNextAmt = getTemplateValue(note.id, '__nextSchedPayment');
          nextAmtInput.value = storedNextAmt ? normalizeCurrencyInput(storedNextAmt) : '$';
          attachCurrencyInput(nextAmtInput);
          nextAmtGroup.appendChild(nextAmtLabel);
          nextAmtGroup.appendChild(nextAmtInput);

          calcRow.appendChild(lastRegGroup);
          calcRow.appendChild(nextAmtGroup);
          calcBox.appendChild(calcRow);

          const summaryEl = document.createElement('span');
          summaryEl.id = 'skip-note-calc-summary';
          summaryEl.className = 'field-hint-text skip-calc-summary';
          calcBox.appendChild(summaryEl);

          const syncPhoneSkipNoteCalc = (applyToTarget = false) => {
            setTemplateValue(note.id, '__lastRegPayment', lastRegInput.value);
            setTemplateValue(note.id, '__nextSchedPayment', nextAmtInput.value);
            const calc = calculateSkipFinalPayment(lastRegInput.value, nextAmtInput.value);
            summaryEl.textContent = `Auto-sum: Last Reg (${formatCurrency(calc.lastCents)}) + Next Scheduled (${formatCurrency(calc.nextCents)}) = ${formatCurrency(calc.totalCents)}`;
            if (applyToTarget) {
              input.value = calc.formattedTotal;
              setTemplateValue(note.id, pKey, calc.formattedTotal);
              updateDynamicNote(note);
            }
          };

          syncPhoneSkipNoteCalc(false);
          lastRegInput.addEventListener('input', () => syncPhoneSkipNoteCalc(true));
          nextAmtInput.addEventListener('input', () => syncPhoneSkipNoteCalc(true));
          group.appendChild(calcBox);
        }

        if (p.type === 'currency') {
          input.inputMode = 'decimal';
          input.value = val ? normalizeCurrencyInput(val) : '$';
          input.placeholder = '$0.00';
          attachCurrencyInput(input);
        } else if (isDateField) {
          input.value = val ? (formatDateMMDDYYYY(val) || val) : '';
          input.placeholder = 'MM/DD/YYYY';
        } else {
          input.value = val;
          input.placeholder = `Enter ${p.label.toLowerCase()}`;
        }
        input.addEventListener('input', e => {
          setTemplateValue(note.id, pKey, e.target.value);
          updateDynamicNote(note);
          if (isPifQuote) syncProceedButtonState(note);
        });
        group.appendChild(input);
        if (isDateField) enhanceDateInput(input);
      }
    }

    container.appendChild(group);
  });

  // For PIF QUOTE template, render bottom Proceed banner
  if (isPifQuote) {
    const banner = document.createElement('div');
    banner.className = 'pif-handoff-banner';
    banner.id = 'pif-handoff-banner';
    banner.innerHTML = `
      <div class="pif-handoff-info">
        <strong>Handoff to PAY IN FULL</strong>
        <span id="pif-handoff-status">Select customer decision (Accepted) to proceed.</span>
      </div>
      <button type="button" class="btn btn-sm btn-proceed" id="btn-proceed-pif-form" disabled>
        <span>Proceed to PAY IN FULL</span>
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    `;
    container.appendChild(banner);

    const formProceedBtn = banner.querySelector('#btn-proceed-pif-form');
    if (formProceedBtn) {
      formProceedBtn.onclick = proceedToPayInFull;
    }
  }

  updateDynamicNote(note);
  syncProceedButtonState(note);
}

let notePreviewMode = 'formatted';

function setNotePreviewMode(mode = 'formatted') {
  notePreviewMode = mode === 'plain' ? 'plain' : 'formatted';
  const isPlain = notePreviewMode === 'plain';
  if ($('note-preview-formatted-btn')) {
    $('note-preview-formatted-btn').classList?.toggle('active', !isPlain);
    $('note-preview-formatted-btn').setAttribute?.('aria-pressed', String(!isPlain));
  }
  if ($('note-preview-plain-btn')) {
    $('note-preview-plain-btn').classList?.toggle('active', isPlain);
    $('note-preview-plain-btn').setAttribute?.('aria-pressed', String(isPlain));
  }
  if ($('note-structured-preview')) $('note-structured-preview').hidden = isPlain;
  if ($('note-plain-wrap')) $('note-plain-wrap').hidden = !isPlain;
  return notePreviewMode;
}

if ($('note-preview-formatted-btn')) {
  $('note-preview-formatted-btn').onclick = () => setNotePreviewMode('formatted');
}
if ($('note-preview-plain-btn')) {
  $('note-preview-plain-btn').onclick = () => setNotePreviewMode('plain');
}

function renderNoteStructuredPreview({ rows = [], totalCount = 0, filledCount = 0, blocked = false, emptyHint = '' } = {}) {
  const pill = $('note-progress-pill');
  if (pill) {
    if (totalCount > 0) {
      pill.textContent = `${filledCount} / ${totalCount} complete`;
    } else {
      pill.textContent = emptyHint || (blocked ? 'Select 1+ items' : `${filledCount} selected`);
    }
    pill.classList?.toggle('is-complete', !blocked);
  }

  const container = $('note-structured-preview');
  if (!container || typeof container.replaceChildren !== 'function' || typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return;
  }
  container.replaceChildren();

  if (!rows.length && emptyHint) {
    const emptyEl = document.createElement('div');
    emptyEl.className = 'note-preview-empty';
    emptyEl.textContent = emptyHint;
    container.appendChild(emptyEl);
    return;
  }

  for (const row of rows) {
    if (row.type === 'heading') {
      const hEl = document.createElement('div');
      hEl.className = 'note-preview-heading';
      hEl.textContent = row.text;
      container.appendChild(hEl);
      continue;
    }
    if (row.type === 'prose') {
      const pEl = document.createElement('div');
      pEl.className = 'note-preview-prose' + (row.pending ? ' is-pending' : '');
      pEl.textContent = row.text;
      container.appendChild(pEl);
      continue;
    }

    const rowEl = document.createElement('div');
    rowEl.className = 'note-preview-row' + (row.pending ? ' is-pending' : '') + (!row.label ? ' is-plain-line' : '');

    if (row.label) {
      const labelEl = document.createElement('span');
      labelEl.className = 'note-preview-label';
      labelEl.textContent = row.label;
      rowEl.appendChild(labelEl);
    }

    if (row.pending) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'note-preview-pending-btn';
      btn.textContent = 'Pending';
      btn.title = row.el ? `Jump to ${row.label || 'field'}` : 'Required field pending';
      btn.addEventListener('click', () => {
        if (row.el) smoothCenterElement(row.el, { shouldFocus: true });
      });
      rowEl.appendChild(btn);
    } else {
      const valText = String(row.value ?? '').trim();
      const valEl = document.createElement('span');
      valEl.className = 'note-preview-val';
      if (/^(Y|N|NA|Yes|No|AGENT|CUSTOMER|SMS|CHAT|EMAIL|PHONE)$/i.test(valText)) {
        valEl.classList.add('is-yn');
      } else if (/^\$[\d,]/.test(valText)) {
        valEl.classList.add('is-money');
      }
      valEl.textContent = valText || '-';
      rowEl.appendChild(valEl);
    }

    container.appendChild(rowEl);
  }
}

function updateDynamicNote(note) {
  if (Array.isArray(note.checklistItems) && note.checklistItems.length > 0) {
    const selectedLines = [];
    const validationFields = [];

    note.checklistItems.forEach((item, idx) => {
      const isChecked = Boolean(getTemplateValue(note.id, `check:${item.key}`));
      if (!isChecked) return;
      if (item.hasInput) {
        const rawVal = String(getTemplateValue(note.id, `input:${item.key}`) || '').trim();
        validationFields.push({
          el: $(`addnote-input-${idx}`),
          label: `${item.prefix} (${item.placeholder})`,
          valid: Boolean(rawVal)
        });
        if (rawVal) {
          selectedLines.push(`${item.prefix} ${rawVal}`);
        }
      } else {
        selectedLines.push(item.text);
      }
    });

    const missing = validationFields.length > 0
      ? syncRequiredFieldHighlights($('notes-dynamic-form'), validationFields)
      : (selectedLines.length === 0
        ? [{ el: $('additional-notes-checklist'), label: 'Select at least one note item' }]
        : syncRequiredFieldHighlights($('notes-dynamic-form'), []));

    const blocked = missing.length > 0 || selectedLines.length === 0;
    renderBlockerBanner($('note-blocker-banner'), missing);

    const formattedText = blocked ? '' : formatNotationWithTitle(note.title, selectedLines.join('\n'));
    if ($('note-output')) $('note-output').value = formattedText;
    if ($('copy-note')) $('copy-note').disabled = blocked;
  if ($('copy-note-body')) $('copy-note-body').disabled = blocked;
    if ($('copy-note-body')) $('copy-note-body').disabled = blocked;
    if ($('note-ready-status')) {
      $('note-ready-status').textContent = blocked ? 'Incomplete Required Fields' : 'Ready to Paste';
      $('note-ready-status').classList?.toggle('ready', !blocked);
    }
    if ($('note-output-subject')) $('note-output-subject').textContent = note.title;
    if ($('note-line-count')) {
      const lines = formattedText ? formattedText.split('\n').length : 0;
      $('note-line-count').textContent = `${lines} lines`;
    }
    const checklistRows = selectedLines.map(line => {
      const cIdx = line.indexOf(':');
      return cIdx > 0
        ? { label: line.slice(0, cIdx).trim(), value: line.slice(cIdx + 1).trim(), pending: false }
        : { type: 'prose', text: line, pending: false };
    });
    renderNoteStructuredPreview({
      rows: checklistRows,
      totalCount: 0,
      filledCount: selectedLines.length,
      blocked,
      emptyHint: blocked && selectedLines.length === 0 ? 'Check one or more items on the left to build your note.' : ''
    });
    return;
  }

  const placeholders = parseTemplatePlaceholders(note.body);
  const fields = [];
  const placeholderInfo = new Map();
  const lineEntriesByLineIdx = new Map();
  placeholders.forEach((p, idx) => {
    const pKey = p.key || p.raw;
    const val = getPlaceholderTemplateValue(note.id, p);
    const strVal = String(val ?? '').trim();
    const isManagedFee = p.type === 'currency' && /fees\s+managed/i.test(p.label);
    const isDateField = p.type === 'date';
    const formattedDateVal = isDateField ? formatSkipPaymentDate(strVal) : '';
    const isValid = isManagedFee
      ? isValidManagedFeeValue(strVal)
      : (p.type === 'currency'
        ? hasCurrencyDigits(strVal)
        : (isDateField ? Boolean(formattedDateVal) : Boolean(strVal)));
    let resolvedVal = '';
    if (isValid) {
      resolvedVal = val;
      if (isManagedFee && normalizeManagedFeeInput(strVal) === 'NA') {
        resolvedVal = 'NA';
      } else if (isDateField) {
        resolvedVal = formattedDateVal;
      }
    }
    const cleanLabel = formatPlaceholderLabel(p.label || p.raw, note.id).replace(/<[^>]*>/g, '').trim() || p.label;
    const fieldEl = $(`dyn-field-${idx}`);
    fields.push({
      el: fieldEl,
      label: cleanLabel,
      valid: isValid
    });
    const info = { valid: isValid, resolvedVal, el: fieldEl, placeholder: p };
    placeholderInfo.set(pKey, info);
    if (Array.isArray(p.occurrences)) {
      for (const occ of p.occurrences) {
        if (Number.isInteger(occ.lineIndex)) {
          if (!lineEntriesByLineIdx.has(occ.lineIndex)) lineEntriesByLineIdx.set(occ.lineIndex, []);
          lineEntriesByLineIdx.get(occ.lineIndex).push({ occ, p, info });
        }
      }
    }
  });

  const text = applyTemplatePlaceholderReplacements(note.body, placeholders, p => {
    const info = placeholderInfo.get(p.key || p.raw);
    return info?.valid ? info.resolvedVal : null;
  });

  const missing = syncRequiredFieldHighlights($('notes-dynamic-form'), fields);
  const blocked = missing.length > 0;
  renderBlockerBanner($('note-blocker-banner'), missing);

  const formattedText = blocked ? '' : formatNotationWithTitle(note.title, text);
  if ($('note-output')) $('note-output').value = formattedText;
  if ($('copy-note')) $('copy-note').disabled = blocked;
  if ($('copy-note-body')) $('copy-note-body').disabled = blocked;
  if ($('note-ready-status')) {
    $('note-ready-status').textContent = blocked ? 'Incomplete Required Fields' : 'Ready to Paste';
    $('note-ready-status').classList?.toggle('ready', !blocked);
  }
  if ($('note-output-subject')) $('note-output-subject').textContent = note.title;
  if ($('note-line-count')) {
    const lines = formattedText ? formattedText.split('\n').length : 0;
    $('note-line-count').textContent = `${lines} lines`;
  }

  const dynRows = [];
  const rawLines = String(note.body || '').split('\n');
  let lineOffset = 0;
  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    const rawLine = rawLines[lineIdx];
    const lineStartOffset = lineOffset;
    lineOffset += rawLine.length + 1;
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const leadingSpaces = rawLine.length - rawLine.trimStart().length;
    const lineItems = (lineEntriesByLineIdx.get(lineIdx) || []).sort((a, b) => a.occ.start - b.occ.start);
    const firstPIdx = lineItems.length ? (lineItems[0].occ.start - lineStartOffset - leadingSpaces) : -1;
    const colonIdx = trimmed.indexOf(':');
    const firstMissingItem = lineItems.find(item => item.info && !item.info.valid);
    const missingEl = firstMissingItem ? firstMissingItem.info.el : null;

    const resolveSlice = (sliceStartRel, sliceText) => {
      const edits = [];
      for (const item of lineItems) {
        if (!item.info?.valid) continue;
        const relStart = item.occ.start - lineStartOffset - leadingSpaces - sliceStartRel;
        const relEnd = item.occ.end - lineStartOffset - leadingSpaces - sliceStartRel;
        if (relStart >= 0 && relEnd <= sliceText.length) {
          edits.push({ start: relStart, end: relEnd, replacement: String(item.info.resolvedVal) });
        }
      }
      edits.sort((a, b) => b.start - a.start);
      let out = sliceText;
      for (const ed of edits) {
        out = out.slice(0, ed.start) + ed.replacement + out.slice(ed.end);
      }
      return out;
    };

    if (colonIdx > 0 && (firstPIdx === -1 || colonIdx < firstPIdx)) {
      const label = trimmed.slice(0, colonIdx).trim();
      const rawRight = trimmed.slice(colonIdx + 1);
      const rightTrimOffset = colonIdx + 1 + (rawRight.length - rawRight.trimStart().length);
      const right = rawRight.trim();
      if (!right) {
        dynRows.push({ type: 'heading', text: trimmed });
        continue;
      }
      if (firstMissingItem) {
        dynRows.push({ label, pending: true, el: missingEl });
      } else {
        dynRows.push({ label, value: resolveSlice(rightTrimOffset, right), pending: false });
      }
    } else {
      dynRows.push({ type: 'prose', text: resolveSlice(0, trimmed), pending: Boolean(firstMissingItem) });
    }
  }
  renderNoteStructuredPreview({
    rows: dynRows,
    totalCount: fields.length,
    filledCount: fields.length - missing.length,
    blocked
  });
  globalThis.JPShiftScratchpad?.syncActiveNoteFields?.();
}

function scoreNoteSearch(note, query) {
  if (!query) return 0;
  const q = query.toLowerCase().trim();
  const title = (note.title || '').toLowerCase();
  const cat = (note.category || '').toLowerCase();
  const body = (note.body || '').toLowerCase();
  const instructions = (note.instructions || '').toLowerCase();
  const keywords = (note.keywords || []).map(k => k.toLowerCase());

  // 1. Exact title matches
  if (title === q) return 1000;
  // 2. Title prefix matches
  if (title.startsWith(q)) return 800;
  // 3. Partial title matches
  if (title.includes(q)) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isWord = new RegExp('\\b' + escaped, 'i').test(title);
    return isWord ? 650 : 600;
  }
  // 4. Keyword matches
  if (keywords.some(k => k.includes(q))) return 400;
  // 5. Template body / instructions matches
  if (body.includes(q) || instructions.includes(q)) {
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const isWord = new RegExp('\\b' + escaped, 'i').test(body);
    return isWord ? 250 : 200;
  }
  // 6. Category matches
  if (cat.includes(q)) return 100;

  // Multi-token matches
  const tokens = q.split(/\s+/).filter(t => t.length > 1);
  if (tokens.length > 1) {
    let score = 0;
    for (const t of tokens) {
      if (title.includes(t)) score += 50;
      else if (body.includes(t)) score += 10;
    }
    return score;
  }
  return 0;
}

let lastRenderedBrowseNotes = null;

function renderNotesBrowseGrid(notes) {
  lastRenderedBrowseNotes = Array.isArray(notes) ? notes : availableEpicNotes;
  const grid = $('notes-browse-grid');
  const emptyEl = $('notes-browse-empty');
  if ($('notes-browse-count')) {
    $('notes-browse-count').textContent = `${lastRenderedBrowseNotes.length} ${lastRenderedBrowseNotes.length === 1 ? 'template' : 'templates'}`;
  }
  if (!grid || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  grid.replaceChildren();

  if (lastRenderedBrowseNotes.length === 0) {
    grid.hidden = true;
    if (emptyEl) emptyEl.hidden = false;
    return;
  }

  grid.hidden = false;
  if (emptyEl) emptyEl.hidden = true;

  // Float pinned/favorited notes to the first row when browsing normally (not ranking search scores)
  const orderedNotes = (!notesSearchTerm || !notesSearchTerm.trim()) && pinnedNoteIds.length
    ? [...lastRenderedBrowseNotes].sort((a, b) => {
        const aIdx = pinnedNoteIds.indexOf(a.id);
        const bIdx = pinnedNoteIds.indexOf(b.id);
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      })
    : lastRenderedBrowseNotes;

  orderedNotes.forEach(note => {
    const pinned = isNotePinned(note.id);
    const card = document.createElement('div');
    card.className = pinned ? 'notes-browse-card is-pinned-card' : 'notes-browse-card';
    card.setAttribute('data-id', note.id);
    if (!card.dataset) card.dataset = {};
    card.dataset.id = note.id;
    card.tabIndex = 0;
    card.setAttribute('role', 'button');
    card.setAttribute('aria-label', `Select template: ${note.title}`);

    if (card.dataset) card.dataset.cat = note.category || '';

    // Compact title-only card: title + star, then category tag and quiet arrow cue.
    card.innerHTML = `
      <div class="notes-browse-card-head">
        <span class="notes-browse-card-title">${escapeHtml(note.title)}</span>
        <button class="notes-card-pin-btn${pinned ? ' is-pinned' : ''}" type="button" data-pin-key="${escapeHtml(note.id)}" aria-pressed="${pinned ? 'true' : 'false'}" aria-label="${pinned ? 'Unpin' : 'Pin'} ${escapeHtml(note.title)}" title="${pinned ? 'Unpin from Favorites' : 'Pin to Favorites'}">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        </button>
      </div>
      <div class="notes-browse-card-footer">
        <span class="notes-browse-card-cat">${escapeHtml(note.category)}</span>
        ${note.id === 'note-pay-in-full' ? '<span class="notes-browse-card-extra">PIF calculator</span>' : ''}
        <svg class="notes-browse-card-arrow" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false"><path d="M3 8h9M8.5 4.5L12 8l-3.5 3.5"/></svg>
      </div>
    `;

    const pinBtn = typeof card.querySelector === 'function' ? card.querySelector('.notes-card-pin-btn') : null;
    if (pinBtn) {
      pinBtn.addEventListener('click', (e) => {
        e?.stopPropagation?.();
        togglePinEpicNote(note.id);
      });
    }

    card.addEventListener('click', () => {
      selectEpicNote(note.id);
    });

    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectEpicNote(note.id);
      }
    });

    grid.appendChild(card);
  });
}

function showNotesBrowseView(notes) {
  activeEpicPinNoteId = '';
  syncActiveNotePinButtons();
  if ($('notes-browse-view')) $('notes-browse-view').hidden = false;
  if ($('notes-input-pane')) $('notes-input-pane').hidden = true;
  if ($('notes-output-pane')) $('notes-output-pane').hidden = true;
  if ($('btn-notes-back-browse')) $('btn-notes-back-browse').hidden = true;
  if ($('note-example')) $('note-example').hidden = true;
  if ($('note-copy-title-top')) $('note-copy-title-top').hidden = true;
  if ($('note-reset')) $('note-reset').hidden = true;
  if ($('notes-template-select')) $('notes-template-select').value = '';
  renderNotesSmartStrips();
  renderNotesBrowseGrid(notes || availableEpicNotes);
}

function returnToNotesBrowse() {
  currentEpicNoteId = null;
  currentNoteKbHref = '';
  syncNoteScriptPairing(null);
  activeEpicPinNoteId = '';
  syncActiveNotePinButtons();
  notesSearchTerm = '';
  if ($('notes-search-input')) $('notes-search-input').value = '';
  if ($('notes-search-clear')) $('notes-search-clear').hidden = true;
  activeNotesCategory = 'all';
  $('notes-cats-toggle')?.classList?.remove?.('has-active-filter');
  document.querySelectorAll('#notesview .notes-cat-chip').forEach(c => {
    c.classList.toggle('active', (c.dataset.cat || 'all') === 'all');
  });
  filterEpicNotes();
  showNotesBrowseView(availableEpicNotes);
}

function clearNotesSearch() {
  notesSearchTerm = '';
  if ($('notes-search-input')) $('notes-search-input').value = '';
  if ($('notes-search-clear')) $('notes-search-clear').hidden = true;
  activeNotesCategory = 'all';
  $('notes-cats-toggle')?.classList?.remove?.('has-active-filter');
  document.querySelectorAll('#notesview .notes-cat-chip').forEach(c => {
    c.classList.toggle('active', (c.dataset.cat || 'all') === 'all');
  });
  filterEpicNotes();

  if (currentEpicNoteId) {
    const note = availableEpicNotes.find(n => n.id === currentEpicNoteId);
    if (note) {
      if ($('notes-browse-view')) $('notes-browse-view').hidden = true;
      if ($('notes-input-pane')) $('notes-input-pane').hidden = false;
      if ($('notes-output-pane')) $('notes-output-pane').hidden = false;
      if ($('btn-notes-back-browse')) $('btn-notes-back-browse').hidden = false;
      if ($('note-example')) $('note-example').hidden = note.id !== 'note-pay-in-full';
      if ($('note-copy-title-top')) $('note-copy-title-top').hidden = false;
      if ($('note-reset')) $('note-reset').hidden = false;
      if ($('notes-template-select')) $('notes-template-select').value = note.id;
    } else {
      showNotesBrowseView(availableEpicNotes);
    }
  } else {
    showNotesBrowseView(availableEpicNotes);
  }
  $('notes-search-input')?.focus();
}

function populateNotesTemplateSelect(filteredNotes = availableEpicNotes) {
  const select = $('notes-template-select');
  if (!select || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  select.replaceChildren();

  const placeholderOpt = document.createElement('option');
  placeholderOpt.value = '';
  placeholderOpt.textContent = 'Select a notation template...';
  select.appendChild(placeholderOpt);

  const categories = ['Payments & Banking', 'Verification & Underwriting', 'Account Servicing & Legal', 'Settlements', 'Call Dispositions', 'Others'];
  categories.forEach(cat => {
    const inCat = filteredNotes.filter(n => n.category === cat);
    if (inCat.length > 0) {
      const optgroup = document.createElement('optgroup');
      optgroup.label = `${cat} (${inCat.length})`;
      inCat.forEach(n => {
        const opt = document.createElement('option');
        opt.value = n.id;
        opt.textContent = n.title;
        optgroup.appendChild(opt);
      });
      select.appendChild(optgroup);
    }
  });

  const hasCurrent = filteredNotes.some(n => n.id === currentEpicNoteId);
  if (hasCurrent && currentEpicNoteId) {
    select.value = currentEpicNoteId;
  } else {
    select.value = '';
  }
}

function filterEpicNotes() {
  const q = notesSearchTerm.toLowerCase().trim();
  let filtered = availableEpicNotes;

  if (activeNotesCategory !== 'all') {
    filtered = filtered.filter(n => n.category === activeNotesCategory);
  }

  if (q) {
    const scored = filtered
      .map(n => ({ note: n, score: scoreNoteSearch(n, q) }))
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score || a.note.title.localeCompare(b.note.title));
    filtered = scored.map(item => item.note);
  }

  populateNotesTemplateSelect(filtered);
  renderNotesBrowseGrid(filtered);

  if ($('notes-search-clear')) {
    $('notes-search-clear').hidden = !q;
  }

  // When searching, if current active template does not match search or if in browse view, show browse results explicitly
  if (q) {
    if (!currentEpicNoteId || !filtered.some(n => n.id === currentEpicNoteId)) {
      showNotesBrowseView(filtered);
    }
  }
}

// Attach Notes Header Listeners
if ($('notes-search-input')) {
  $('notes-search-input').addEventListener('input', e => {
    notesSearchTerm = e.target.value;
    filterEpicNotes();
  });
}

if ($('notes-search-clear')) {
  $('notes-search-clear').onclick = clearNotesSearch;
}
if ($('btn-notes-back-browse')) {
  $('btn-notes-back-browse').onclick = returnToNotesBrowse;
}
if ($('notes-browse-clear-btn')) {
  $('notes-browse-clear-btn').onclick = clearNotesSearch;
}

wireCategoryFilterToggle('notes-cats-toggle', 'notes-cat-chips');

if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
  document.querySelectorAll('#notesview .notes-cat-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#notesview .notes-cat-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeNotesCategory = chip.dataset.cat || 'all';
      // Quick Filters button shows a quiet dot while a category filter is active
      $('notes-cats-toggle')?.classList?.toggle('has-active-filter', activeNotesCategory !== 'all');
      filterEpicNotes();
    });
  });
}

if ($('notes-template-select')) {
  $('notes-template-select').addEventListener('change', e => {
    selectEpicNote(e.target.value);
  });
}

// Copy Title Handlers
async function copyNoteTitle() {
  const currentNote = availableEpicNotes.find(n => n.id === currentEpicNoteId) || availableEpicNotes[0];
  const title = currentNote ? currentNote.title : 'PAY IN FULL';
  try {
    await navigator.clipboard.writeText(title);
  } catch {
    const tempInput = document.createElement('input');
    tempInput.value = title;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
  }

  for (const labelId of ['copy-title-label', 'copy-title-label-top']) {
    const el = $(labelId);
    if (el) {
      el.textContent = 'Copied Title!';
      setTimeout(() => { if ($(labelId)) $(labelId).textContent = 'Copy Title'; }, 1800);
    }
  }
}

if ($('copy-note-title')) $('copy-note-title').onclick = copyNoteTitle;
if ($('note-copy-title-top')) $('note-copy-title-top').onclick = copyNoteTitle;

function extractNoteBodyWithoutTitle(fullNotation, noteTitle) {
  const raw = String(fullNotation || '');
  if (!raw.trim()) return '';
  const lines = raw.split(/\r?\n/);
  const cleanTitle = String(noteTitle || '').trim().toUpperCase();
  if (lines.length > 1 && cleanTitle && lines[0].trim().toUpperCase() === cleanTitle) {
    return lines.slice(1).join('\n').trim();
  }
  return raw.trim();
}

async function copyNoteBodyOnly() {
  const out = $('note-output');
  if (!out || $('copy-note-body')?.disabled) return;
  const currentNote = availableEpicNotes.find(n => n.id === currentEpicNoteId) || availableEpicNotes[0];
  const bodyOnly = extractNoteBodyWithoutTitle(out.value, currentNote?.title);
  if (!bodyOnly) return;
  try {
    await navigator.clipboard.writeText(bodyOnly);
  } catch {
    const tempTa = document.createElement('textarea');
    tempTa.value = bodyOnly;
    document.body.appendChild(tempTa);
    tempTa.select();
    document.execCommand('copy');
    document.body.removeChild(tempTa);
  }
  if (currentEpicNoteId) {
    recordEpicNoteUsage(currentEpicNoteId, { copied: true });
    globalThis.JPUsage?.trackNoteCopy?.(currentEpicNoteId, bodyOnly);
    recordPhoneCopyHistory(currentNote?.title || 'Note Body', bodyOnly);
  }
  const lbl = $('copy-note-body-label');
  if (lbl) {
    lbl.textContent = 'Copied Notes!';
    setTimeout(() => { if ($('copy-note-body-label')) $('copy-note-body-label').textContent = 'Copy Notes'; }, 1800);
  }
  if ($('note-ready-status')) $('note-ready-status').textContent = 'Notes Copied (No Title)!';
}

if ($('copy-note-body')) $('copy-note-body').onclick = copyNoteBodyOnly;


// Enhance all static type-first date combo inputs (typing without interrupting calendar popup)
if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
  document.querySelectorAll('input[data-date-input="true"]').forEach(enhanceDateInput);
}

// Initialize PIF Inputs defaults with next U.S. business day
initPifDates();
if ($('btn-proceed-pif')) {
  $('btn-proceed-pif').onclick = proceedToPayInFull;
}
if ($('note-paymethod')) {
  $('note-paymethod').addEventListener('change', handlePifPayMethodChange);
}

const noteFeeCalc = JPPaymentUtils.createPifFeeCalculatorController({
  getEl: $,
  ids: {
    pifInput: 'note-pifamount',
    epicInput: 'note-epicamount',
    origInterestInput: 'note-originterest',
    diffBadge: 'diff-badge',
    diffFormula: 'diff-calc-formula',
    diffNote: 'diff-calc-note',
    adjBox: 'interest-adj-box',
    procDiff: 'adj-proc-diff',
    adjInterestVal: 'adj-interest-val',
    adjInterestBadge: 'adj-interest-badge',
    redGuidanceBox: 'adj-red-guidance-box',
    guidanceAmountVal: 'adj-guidance-amount-val',
    redFee: 'adj-red-fee',
    redDiff: 'adj-red-diff',
    notationCode: 'adj-notation-code',
    notationStatus: 'adj-notation-status',
    applyBtn: 'adj-apply-btn',
    applyLabel: 'adj-apply-label',
    copyFeeBtn: 'copy-fee-notation',
    copyFeeLabel: 'copy-fee-label',
    copyAdjFeeBtn: 'copy-adj-fee-btn',
    copyAdjFeeLabel: 'copy-adj-fee-label',
    copyAdjFeeDirectBtn: 'copy-adj-fee-direct-btn',
    copyAdjDirectLabel: 'copy-adj-direct-label',
    clearBtn: 'adj-clear-btn',
    managedFeesInput: 'note-managedfees',
  },
  diffBadgeSign: 'plus-prefix',
  formatAdjBadge: adjResult => (adjResult.valid ? formatCurrency(adjResult.adjCents) : '$0.00'),
  invalidNotationDisplay: 'dash',
  appliedLabel: 'Confirmed (Applied)',
  appliedBtnClass: 'adj-applied',
  hideClearWhenEmpty: false,
  autoOpenCondition: 'nonzero',
  syncManagedFeesInput: true,
  onStateChange: () => updateNotes(),
});

function updateNotes() {
  if (currentEpicNoteId !== 'note-pay-in-full') {
    const note = availableEpicNotes.find(n => n.id === currentEpicNoteId);
    if (note) updateDynamicNote(note);
    return;
  }

  updateProcDateWarning();

  const reqDate = $('note-reqdate')?.value;
  const procDate = $('note-procdate')?.value;
  const pifAmount = $('note-pifamount')?.value;
  const epicAmount = $('note-epicamount')?.value;
  const payMethod = $('note-paymethod')?.value || 'ACH';
  const dcDispute = $('note-dc-dispute')?.value || 'NA';
  const achPolicy = $('note-ach-policy')?.value || 'NA';
  if ($('note-debit-checks-wrap')) $('note-debit-checks-wrap').hidden = false;
  const disclosure = $('note-disclosure')?.value || 'Y';
  const pendingNotify = $('note-pendingnotify')?.value || 'NA';
  const authEmail = $('note-authemail')?.value || 'Y';

  noteFeeCalc.update();

  const pifMissing = syncRequiredFieldHighlights($('notes-pif-form'), [
    { el: $('note-reqdate'), label: 'Customer Request Date', valid: Boolean(responseDate(reqDate)) },
    { el: $('note-procdate'), label: 'PIF Processing Date', valid: Boolean(responseDate(procDate)) },
    { el: $('note-pifamount'), label: "Today's PIF Amount ($)", valid: Boolean(responseAmount(pifAmount)) },
    { el: $('note-epicamount'), label: 'EpicLoan Processing Amount ($)', valid: Boolean(responseAmount(epicAmount)) },
    { el: $('note-dc-dispute'), label: 'Agent validated there is no DC Dispute Flag on the account', valid: ['Y', 'N', 'NA'].includes(dcDispute) },
    { el: $('note-ach-policy'), label: 'Agent reviewed the Policy for utilizing bank account on file via ACH', valid: ['Y', 'N', 'NA'].includes(achPolicy) }
  ]);
  const pifBlocked = pifMissing.length > 0;
  renderBlockerBanner($('note-blocker-banner'), pifMissing);

  const managedFees = $('note-managedfees')?.value || '';
  const noAmendmentsBtn = $('note-managedfees-no-amendments');
  if (noAmendmentsBtn) {
    const isNoAmendments = managedFees.trim() === 'No amendments were necessary';
    noAmendmentsBtn.classList?.toggle('active', isNoAmendments);
    noAmendmentsBtn.setAttribute?.('aria-pressed', String(isNoAmendments));
  }
  const notation = pifBlocked ? '' : formatNotationWithTitle('PAY IN FULL', generatePifNote({
    requestDate: reqDate,
    processDate: procDate,
    pifAmount,
    paymentMethod: payMethod,
    dcDisputeValidated: dcDispute,
    achPolicyReviewed: achPolicy,
    disclosureRead: disclosure,
    managedFees,
    pendingNotify,
    authEmailSent: authEmail
  }));

  if ($('note-output')) $('note-output').value = notation;
  if ($('copy-note')) $('copy-note').disabled = pifBlocked || !notation;
  if ($('copy-note-body')) $('copy-note-body').disabled = pifBlocked || !notation;
  if ($('note-ready-status')) {
    $('note-ready-status').textContent = pifBlocked ? 'Incomplete Required Fields' : 'Ready to Paste';
    $('note-ready-status').classList?.toggle('ready', !pifBlocked);
  }
  if ($('note-output-subject')) $('note-output-subject').textContent = 'PAY IN FULL';
  if ($('note-line-count')) {
    const lines = notation ? notation.split('\n').length : 0;
    $('note-line-count').textContent = `${lines} lines`;
  }

  const pifReqTotal = 6;
  const pifRows = [
    { label: 'Customer requested to Pay in Full on', value: responseDate(reqDate), pending: !responseDate(reqDate), el: $('note-reqdate') },
    { label: 'PIF Processing Date', value: responseDate(procDate), pending: !responseDate(procDate), el: $('note-procdate') },
    { label: 'PIF Amount', value: responseAmount(pifAmount), pending: !responseAmount(pifAmount), el: $('note-pifamount') },
    { label: 'Payment Method', value: payMethod, pending: !payMethod, el: $('note-paymethod') },
    { type: 'heading', text: 'If Payment Method is Debit Card:' },
    { label: 'No DC Dispute Flag Validated', value: dcDispute, pending: !['Y', 'N', 'NA'].includes(dcDispute), el: $('note-dc-dispute') },
    { label: 'ACH Bank Account Policy Reviewed', value: achPolicy, pending: !['Y', 'N', 'NA'].includes(achPolicy), el: $('note-ach-policy') },
    { label: 'PAYMENT DISCLOSURE READ', value: disclosure, pending: false, el: $('note-disclosure') },
    { label: 'Managed Fee(s) (if applicable)', value: managedFees.trim() || 'None', pending: false, el: $('note-managedfees') },
    { label: 'Notified Customer of Pending Payment', value: pendingNotify, pending: false, el: $('note-pendingnotify') },
    { label: 'PAYMENT AUTHORIZATION EMAIL SENT', value: authEmail, pending: false, el: $('note-authemail') }
  ];
  renderNoteStructuredPreview({
    rows: pifRows,
    totalCount: pifReqTotal,
    filledCount: pifReqTotal - pifMissing.length,
    blocked: pifBlocked
  });
  globalThis.JPShiftScratchpad?.syncActiveNoteFields?.();
}

// Event Listeners for PIF inputs
for (const id of [
  'note-reqdate', 'note-procdate',
  'note-pifamount', 'note-epicamount', 'note-originterest',
  'note-paymethod', 'note-dc-dispute', 'note-ach-policy', 'note-disclosure',
  'note-managedfees', 'note-pendingnotify',
  'note-authemail'
]) {
  if ($(id)) {
    $(id).addEventListener('input', e => {
      if (id === 'note-procdate') {
        manualProcDateSelected = true;
      }
      updateNotes();
    });
    $(id).addEventListener('change', e => {
      if (id === 'note-procdate') {
        manualProcDateSelected = true;
      }
      updateNotes();
    });
  }
}

if ($('note-managedfees-no-amendments')) {
  $('note-managedfees-no-amendments').onclick = () => {
    const input = $('note-managedfees');
    if (!input) return;
    const targetText = 'No amendments were necessary';
    input.value = input.value.trim() === targetText ? '' : targetText;
    noteFeeCalc.setState({ confirmed: false });
    if (input.dataset) delete input.dataset.autoPopulated;
    updateNotes();
  };
}

noteFeeCalc.bindEvents();

if ($('note-use-quote')) {
  $('note-use-quote').onclick = () => {
    const amt = $('quote-amount')?.value;
    if (responseAmount(amt)) {
      if ($('note-pifamount')) $('note-pifamount').value = amt;
      updateNotes();
      $('note-epicamount')?.focus();
    }
  };
}

if ($('note-example')) {
  $('note-example').onclick = () => {
    if ($('note-reqdate')) $('note-reqdate').value = localDateValue();
    if ($('note-procdate')) $('note-procdate').value = localDateValue();
    if ($('note-pifamount')) $('note-pifamount').value = '$752.30';
    if ($('note-epicamount')) $('note-epicamount').value = '$761.04';
    if ($('note-originterest')) $('note-originterest').value = '$104.91';
    noteFeeCalc.setState({ confirmed: true, appliedNotation: '$104.91 - $96.17= Y $8.74' });
    if ($('note-managedfees')) {
      $('note-managedfees').value = '$104.91 - $96.17= Y $8.74';
      $('note-managedfees').dataset.autoPopulated = 'true';
    }
    if ($('note-paymethod')) $('note-paymethod').value = 'ACH';
    if ($('note-disclosure')) $('note-disclosure').value = 'Y';
    if ($('note-pendingnotify')) $('note-pendingnotify').value = 'NA';
    if ($('note-authemail')) $('note-authemail').value = 'Y';
    updateNotes();
    $('note-epicamount')?.focus();
  };
}

  // Strictly in-memory session copy history (never written to Web Storage)
  const COPY_HISTORY_KEY = 'jp-workspace.copy-history.v1';
  const COPY_HISTORY_MAX = 10;
  let copyHistoryItems = [];
  try { globalThis.sessionStorage?.removeItem?.(COPY_HISTORY_KEY); } catch { }

  function saveCopyHistory() { }

  function renderCopyHistory() {
    const countEl = $('companion-recent-count');
    if (countEl) countEl.textContent = String(copyHistoryItems.length);
    const listEl = $('companion-recent-list');
    if (!listEl) return;
    if (copyHistoryItems.length === 0) {
      listEl.innerHTML = '<div class="note-history-empty">No items copied yet in this session.</div>';
      return;
    }
    listEl.innerHTML = copyHistoryItems.map((entry, idx) => `<div class="note-history-item">
      <div class="note-history-item-meta">
        <strong>${escapeHtml(entry.title || 'Notation')}</strong>
        <span>${escapeHtml(entry.timeLabel || '')}</span>
      </div>
      <pre class="note-history-preview">${escapeHtml(entry.text || '')}</pre>
      <button class="btn btn-sm btn-ghost" type="button" data-history-copy-idx="${idx}">Copy Again</button>
    </div>`).join('');
  }

  function recordPhoneCopyHistory(title, text) {
    const cleanText = String(text || '').trim();
    if (!cleanText) return;
    if (copyHistoryItems[0]?.text === cleanText) return;
    const nowLabel = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    copyHistoryItems.unshift({
      id: Date.now().toString(36),
      title: String(title || 'Notation').trim(),
      text: cleanText,
      timeLabel: nowLabel,
    });
    if (copyHistoryItems.length > COPY_HISTORY_MAX) copyHistoryItems.length = COPY_HISTORY_MAX;
    saveCopyHistory();
    renderCopyHistory();
  }

  renderCopyHistory();

  if ($('companion-recent-clear-btn')) {
    $('companion-recent-clear-btn').onclick = () => {
      copyHistoryItems = [];
      saveCopyHistory();
      renderCopyHistory();
    };
  }
  if ($('companion-recent-list')) {
    $('companion-recent-list').addEventListener('click', async e => {
      const btn = e.target?.closest?.('[data-history-copy-idx]');
      if (!btn) return;
      const item = copyHistoryItems[Number(btn.dataset.historyCopyIdx)];
      if (!item?.text) return;
      try {
        if (navigator?.clipboard?.writeText) await navigator.clipboard.writeText(item.text);
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch { }
    });
  }

  globalThis.JPWorkspaceCopyHistory = {
    record: recordPhoneCopyHistory,
    getItems: () => copyHistoryItems.map(x => ({ ...x })),
    clear: () => {
      copyHistoryItems = [];
      saveCopyHistory();
      renderCopyHistory();
    },
  };

  function resetCurrentPhoneNoteForm() {
    if (currentEpicNoteId === 'note-pay-in-full') {
      if ($('note-pifamount')) $('note-pifamount').value = '$';
      if ($('note-epicamount')) $('note-epicamount').value = '$';
      if ($('note-originterest')) $('note-originterest').value = '$';
      noteFeeCalc.setState({
        confirmed: false,
        currentNotation: '',
        appliedNotation: '',
        manualState: null,
        prevDiffTrigger: false,
      });
      if ($('note-paymethod')) $('note-paymethod').value = 'ACH';
      if ($('note-dc-dispute')) $('note-dc-dispute').value = 'NA';
      if ($('note-ach-policy')) $('note-ach-policy').value = 'NA';
      if ($('note-disclosure')) $('note-disclosure').value = 'Y';
      if ($('note-managedfees')) {
        $('note-managedfees').value = '';
        delete $('note-managedfees').dataset.autoPopulated;
      }
      if ($('note-pendingnotify')) $('note-pendingnotify').value = 'NA';
      if ($('note-authemail')) $('note-authemail').value = 'Y';
      manualProcDateSelected = false;
      initPifDates(true);
      updateNotes();
      $('note-pifamount')?.focus();
    } else if (currentEpicNoteId) {
      clearTemplateValues(currentEpicNoteId);
      for (const k in dynamicFormState) delete dynamicFormState[k];
      const note = availableEpicNotes.find(n => n.id === currentEpicNoteId);
      if (note) renderDynamicForm(note);
    }
    if (currentEpicNoteId) renderNoteQaStrip(currentEpicNoteId, true);
    if ($('note-ready-status')) $('note-ready-status').textContent = 'Cleared for Next Call';
  }

  if ($('note-reset')) $('note-reset').onclick = resetCurrentPhoneNoteForm;
  if ($('note-reset-form-btn')) $('note-reset-form-btn').onclick = resetCurrentPhoneNoteForm;
  if ($('clear-note')) $('clear-note').onclick = resetCurrentPhoneNoteForm;

  let noteTimer;
  if ($('note-pin-active-btn')) {
    $('note-pin-active-btn').onclick = () => {
      if (currentEpicNoteId) togglePinEpicNote(currentEpicNoteId);
    };
  }

  if ($('copy-note')) {
    $('copy-note').onclick = async () => {
      const text = $('note-output')?.value;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        $('note-output').focus();
        $('note-output').select();
        if (!document.execCommand('copy')) {
          alert('Selected. Press Ctrl+C to copy notation.');
          return;
        }
      }
      if (currentEpicNoteId) {
        const noteObj = availableEpicNotes.find(n => n.id === currentEpicNoteId);
        recordEpicNoteUsage(currentEpicNoteId, { copied: true });
        globalThis.JPUsage?.trackNoteCopy?.(currentEpicNoteId, text);
        recordPhoneCopyHistory(noteObj?.title || 'Complete Note', text);
      }
      const label = $('copy-note-label');
    if (label) {
      label.textContent = 'Copied!';
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        if ($('copy-note-label')) $('copy-note-label').textContent = 'Copy Complete Note';
      }, 1800);
    }
  };
}

// Initial populate of template picker and start in clean default Browse / Home state
if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
  document.querySelectorAll('#notes-quick-picks .notes-quick-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const noteId = btn.dataset?.noteId || btn.getAttribute?.('data-note-id');
      if (noteId) selectEpicNote(noteId);
    });
  });
}
wireNotesShelfTabs();
currentEpicNoteId = null;
showNotesBrowseView(availableEpicNotes);
populateNotesTemplateSelect(availableEpicNotes);

// --- 6C. CUSTOMER FAQS MASTER-DETAIL CONTROLLER ---
let activeFaqCategory = 'all';
let faqSearchQuery = '';
let selectedFaqId = customerFaqsData[0]?.id || 'faq-1';

function highlightMatches(text, query) {
  if (!query || !text) return escapeHtml(text);
  const escaped = escapeHtml(text);
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(t => t.length > 1);
  if (tokens.length === 0) return escaped;

  const pattern = new RegExp(`(${tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return escaped.replace(pattern, '<mark class="search-highlight">$1</mark>');
}

function searchFaqs(query, category = 'all') {
  const q = (query || '').toLowerCase().trim();
  const tokens = q.split(/\s+/).filter(t => t.length > 0);

  let results = customerFaqsData.slice();

  if (category && category !== 'all') {
    results = results.filter(f => f.category === category);
  }

  if (tokens.length === 0) {
    return results;
  }

  const scored = [];
  results.forEach(faq => {
    const qLower = faq.question.toLowerCase();
    const aLower = faq.answer.toLowerCase();
    const aliasStr = (faq.aliases || []).join(' ').toLowerCase();

    let score = 0;

    if (qLower.includes(q)) score += 150;
    if (aliasStr.includes(q)) score += 100;
    if (aLower.includes(q)) score += 50;

    tokens.forEach(tok => {
      if (qLower.includes(tok)) score += 100;
      if (aliasStr.includes(tok)) score += 60;
      if (aLower.includes(tok)) score += 20;
    });

    if (score > 0) {
      scored.push({ faq, score });
    }
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map(s => s.faq);
}

function renderFaqList() {
  const listEl = $('faq-list');
  const emptyEl = $('faq-empty-state');
  if (!listEl) return;

  const results = searchFaqs(faqSearchQuery, activeFaqCategory);
  listEl.replaceChildren();

  const total = customerFaqsData.length;
  if ($('faq-count-badge')) {
    $('faq-count-badge').textContent = faqSearchQuery || activeFaqCategory !== 'all'
      ? `${results.length} of ${total} FAQs`
      : `${total} FAQs`;
  }
  if ($('faq-footer-count')) {
    $('faq-footer-count').textContent = `${results.length} approved response${results.length === 1 ? '' : 's'}`;
  }

  if (results.length === 0) {
    listEl.hidden = true;
    if (emptyEl) emptyEl.hidden = false;
    renderFaqDetail(null);
    return;
  }

  listEl.hidden = false;
  if (emptyEl) emptyEl.hidden = true;

  if (!results.some(f => f.id === selectedFaqId)) {
    selectedFaqId = results[0].id;
  }

  results.forEach((faq, index) => {
    const item = document.createElement('div');
    item.className = 'faq-item' + (faq.id === selectedFaqId ? ' selected' : '');
    item.dataset.id = faq.id;
    item.setAttribute('role', 'option');
    item.setAttribute('aria-selected', faq.id === selectedFaqId ? 'true' : 'false');
    item.tabIndex = 0;

    const highlightedQuestion = highlightMatches(faq.question, faqSearchQuery);
    const highlightedSnippet = highlightMatches(faq.answer.slice(0, 110) + '...', faqSearchQuery);

    item.innerHTML = `
      <div class="faq-item-top">
        <span class="faq-item-cat">${escapeHtml(faq.category)}</span>
        <span class="faq-item-id">#${index + 1}</span>
      </div>
      <h4 class="faq-item-question">${highlightedQuestion}</h4>
      <p class="faq-item-snippet">${highlightedSnippet}</p>
    `;

    item.addEventListener('click', () => {
      selectFaqItem(faq.id);
    });

    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectFaqItem(faq.id);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const next = item.nextElementSibling;
        if (next && next.classList.contains('faq-item')) {
          next.focus();
          selectFaqItem(next.dataset.id);
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const prev = item.previousElementSibling;
        if (prev && prev.classList.contains('faq-item')) {
          prev.focus();
          selectFaqItem(prev.dataset.id);
        }
      }
    });

    listEl.appendChild(item);
  });

  const activeFaq = results.find(f => f.id === selectedFaqId) || results[0];
  renderFaqDetail(activeFaq);
}

function selectFaqItem(faqId) {
  selectedFaqId = faqId;
  const listEl = $('faq-list');
  if (listEl) {
    listEl.querySelectorAll('.faq-item').forEach(el => {
      const isSelected = el.dataset.id === faqId;
      el.classList.toggle('selected', isSelected);
      el.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
  }
  const faq = customerFaqsData.find(f => f.id === faqId);
  renderFaqDetail(faq);

  // Reset detail response panel scroll to top without scrolling the webpage or question list
  const detailContent = $('faq-detail-content');
  if (detailContent) detailContent.scrollTop = 0;

  // On mobile viewports, open response panel
  const faqCard = document.querySelector('.faq-workbench-card');
  if (faqCard) faqCard.classList.add('mobile-detail-open');
}

function renderFaqDetail(faq) {
  const content = $('faq-detail-content');
  const qEl = $('faq-detail-question');
  const catEl = $('faq-detail-cat');
  const kwList = $('faq-detail-keywords');
  const kwWrap = $('faq-keywords-wrap');
  const textEl = $('faq-detail-text');
  const copyBtn = $('faq-copy-response');
  const copyQaBtn = $('faq-copy-qa');

  if (!faq) {
    if (qEl) qEl.textContent = 'No FAQ selected';
    if (catEl) catEl.textContent = 'None';
    if (kwWrap) kwWrap.hidden = true;
    if (textEl) textEl.textContent = 'Select an FAQ on the left to inspect approved response text.';
    if (copyBtn) copyBtn.disabled = true;
    if (copyQaBtn) copyQaBtn.disabled = true;
    return;
  }

  if (copyBtn) copyBtn.disabled = false;
  if (copyQaBtn) copyQaBtn.disabled = false;

  if (qEl) qEl.innerHTML = highlightMatches(faq.question, faqSearchQuery);
  if (catEl) catEl.textContent = faq.category;

  if (kwList && kwWrap) {
    kwList.replaceChildren();
    if (faq.aliases && faq.aliases.length > 0) {
      kwWrap.hidden = false;
      faq.aliases.forEach(kw => {
        const pill = document.createElement('span');
        pill.className = 'faq-keyword-pill';
        pill.textContent = kw;
        pill.onclick = () => {
          faqSearchQuery = kw;
          if ($('faq-search-input')) $('faq-search-input').value = kw;
          renderFaqList();
        };
        kwList.appendChild(pill);
      });
    } else {
      kwWrap.hidden = true;
    }
  }

  if (textEl) {
    textEl.innerHTML = highlightMatches(faq.answer, faqSearchQuery);
  }
}

// Copy Handlers for FAQs
let faqCopyTimer;
if ($('faq-copy-response')) {
  $('faq-copy-response').onclick = async () => {
    const faq = customerFaqsData.find(f => f.id === selectedFaqId);
    if (!faq) return;
    try {
      await navigator.clipboard.writeText(faq.answer);
    } catch {
      const tempInput = document.createElement('textarea');
      tempInput.value = faq.answer;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }
    const label = $('faq-copy-label');
    if (label) {
      label.textContent = 'Copied Response!';
      clearTimeout(faqCopyTimer);
      faqCopyTimer = setTimeout(() => {
        if ($('faq-copy-label')) $('faq-copy-label').textContent = 'Copy Response';
      }, 1800);
    }
  };
}

let faqQaTimer;
if ($('faq-copy-qa')) {
  $('faq-copy-qa').onclick = async () => {
    const faq = customerFaqsData.find(f => f.id === selectedFaqId);
    if (!faq) return;
    const combined = `Q: ${faq.question}\n\nA: ${faq.answer}`;
    try {
      await navigator.clipboard.writeText(combined);
    } catch {
      const tempInput = document.createElement('textarea');
      tempInput.value = combined;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }
    const btn = $('faq-copy-qa');
    if (btn) {
      const originalText = btn.textContent;
      btn.textContent = 'Copied Q&A!';
      clearTimeout(faqQaTimer);
      faqQaTimer = setTimeout(() => {
        if ($('faq-copy-qa')) $('faq-copy-qa').textContent = originalText;
      }, 1800);
    }
  };
}

// Search & Filter event bindings for FAQs
if ($('faq-search-input')) {
  $('faq-search-input').addEventListener('input', e => {
    faqSearchQuery = e.target.value;
    if ($('faq-search-clear')) $('faq-search-clear').hidden = !faqSearchQuery;
    renderFaqList();
  });
  $('faq-search-input').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      const firstItem = $('faq-list')?.querySelector('.faq-item');
      if (firstItem) firstItem.focus();
    }
  });
}

if ($('faq-search-clear')) {
  $('faq-search-clear').onclick = () => {
    faqSearchQuery = '';
    if ($('faq-search-input')) $('faq-search-input').value = '';
    $('faq-search-clear').hidden = true;
    renderFaqList();
    $('faq-search-input')?.focus();
  };
}

wireCategoryFilterToggle('faq-cats-toggle', 'faq-filter-chips');

document.querySelectorAll('.faq-filter-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    document.querySelectorAll('.faq-filter-chip').forEach(c => c.classList.remove('active'));
    chip.classList.add('active');
    activeFaqCategory = chip.dataset.cat || 'all';
    renderFaqList();
  });
});

document.querySelectorAll('.suggestion-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const term = btn.dataset.search || '';
    faqSearchQuery = term;
    if ($('faq-search-input')) $('faq-search-input').value = term;
    if ($('faq-search-clear')) $('faq-search-clear').hidden = false;
    renderFaqList();
  });
});

if ($('faq-mobile-back')) {
  $('faq-mobile-back').onclick = () => {
    const faqCard = document.querySelector('.faq-workbench-card');
    if (faqCard) faqCard.classList.remove('mobile-detail-open');
  };
}

if ($('faq-mobile-back')) {
  $('faq-mobile-back').onclick = () => {
    const faqCard = document.querySelector('.faq-workbench-card');
    if (faqCard) faqCard.classList.remove('mobile-detail-open');
  };
}

if ($('faq-reset-search-btn')) {
  $('faq-reset-search-btn').onclick = () => {
    faqSearchQuery = '';
    activeFaqCategory = 'all';
    if ($('faq-search-input')) $('faq-search-input').value = '';
    if ($('faq-search-clear')) $('faq-search-clear').hidden = true;
    document.querySelectorAll('.faq-filter-chip').forEach(c => {
      c.classList.toggle('active', (c.dataset.cat || 'all') === 'all');
    });
    renderFaqList();
  };
}

// Initial render of FAQ list
renderFaqList();
// --- 7. BRAND DIRECTORY RENDERING & 1-CLICK COPY ---
function getCurrentWorkspaceActiveBrand() {
  let desk = 'phone';
  try { desk = currentDesk; } catch { desk = 'phone'; }
  if (desk === 'chat') {
    return (typeof resolveChatBrand === 'function' ? resolveChatBrand() : '') || payoffBrands[0];
  }
  return phoneBrandState.get() || payoffBrands[0];
}

function renderBrandCards() {
  const container = $('brand-cards-container');
  if (!container || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  container.replaceChildren();
  const activeBrand = getCurrentWorkspaceActiveBrand();

  payoffBrands.forEach(brand => {
    const phone = resolveBrandPhone(brand);
    const info = getBrandQuickRef(brand);
    const isActive = brand === activeBrand;
    const card = document.createElement('div');
    card.className = isActive ? 'brand-card is-active-brand' : 'brand-card';
    if (card.dataset) {
      card.dataset.brand = brand;
      card.dataset.activeBrand = isActive ? 'true' : 'false';
    }
    applyBrandThemeVars(card, info);

    const routingRows = [
      { dept: 'Customer Service', number: phone },
      ...(info.fraudPhone ? [{ dept: 'Fraud Dept', number: info.fraudPhone }] : []),
      ...(info.collectionsPhone ? [{ dept: 'Collections', number: info.collectionsPhone }] : [])
    ];

    const rowsHtml = routingRows.map(r => `
      <div class="brand-routing-row">
        <div class="brand-routing-meta">
          <span class="brand-routing-label">${r.dept}</span>
          <span class="brand-card-phone">${r.number}</span>
        </div>
        <button class="btn btn-sm btn-ghost copy-brand-btn" data-brand="${brand}" data-dept="${r.dept}" data-phone="${r.number}" type="button" title="Copy ${brand} ${r.dept} number">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 12px; height: 12px;"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
          <span>Copy</span>
        </button>
      </div>
    `).join('');

    const emailHtml = info.supportEmail ? `
      <div class="brand-routing-row brand-contact-row">
        <div class="brand-routing-meta">
          <span class="brand-routing-label">Support Email</span>
          <span class="brand-contact-value">${escapeHtml(info.supportEmail)}</span>
        </div>
        <button class="btn btn-sm btn-ghost copy-brand-email-btn" data-brand="${brand}" data-email="${escapeHtml(info.supportEmail)}" type="button" title="Copy ${brand} support email">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 12px; height: 12px;"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
          <span>Copy</span>
        </button>
      </div>
    ` : '';

    const portalHtml = info.memberLoginUrl ? `
      <div class="brand-routing-row brand-contact-row">
        <div class="brand-routing-meta">
          <span class="brand-routing-label">Member Login</span>
          <a class="brand-portal-link" href="${escapeHtml(info.memberLoginUrl)}" target="_blank" rel="noopener noreferrer" title="Open ${brand} Member Login">${escapeHtml(info.memberLoginUrl.replace(/^https?:\/\//i, ''))}</a>
        </div>
        <div class="brand-row-actions">
          <a class="btn btn-sm btn-ghost brand-open-link-btn" href="${escapeHtml(info.memberLoginUrl)}" target="_blank" rel="noopener noreferrer" title="Open ${brand} Member Login">Open</a>
          <button class="btn btn-sm btn-ghost copy-brand-url-btn" data-brand="${brand}" data-url="${escapeHtml(info.memberLoginUrl)}" type="button" title="Copy ${brand} Member Login URL">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 12px; height: 12px;"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
            <span>Copy</span>
          </button>
        </div>
      </div>
    ` : '';

    const addressHtml = info.mailingAddress ? `
      <div class="brand-card-address">
        <div class="brand-address-head">
          <span class="brand-routing-label">MAILING ADDRESS</span>
          <button class="btn btn-sm btn-ghost copy-brand-address-btn" data-brand="${brand}" type="button" title="Copy ${brand} mailing address">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 12px; height: 12px;"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>
            <span>Copy</span>
          </button>
        </div>
        <div class="brand-address-text">${escapeHtml(info.mailingAddress)}</div>
      </div>
    ` : '';

    card.innerHTML = `
      <div class="brand-card-header">
        <span class="brand-logo" aria-hidden="true">${info.logoSvg}</span>
        <div class="brand-card-heading">
          <h3>${brand}</h3>
          <span class="brand-card-badge">${getBrandInitials(brand)}</span>
          ${isActive ? '<span class="brand-active-pill">Active Brand</span>' : ''}
        </div>
      </div>
      <div class="brand-routing-rows">${rowsHtml}${emailHtml}${portalHtml}</div>
      ${addressHtml}
    `;
    container.appendChild(card);
  });

  container.querySelectorAll('.copy-brand-email-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const brand = btn.dataset.brand;
      const email = btn.dataset.email || getBrandQuickRef(brand).supportEmail;
      if (!email) return;
      try {
        await navigator.clipboard.writeText(email);
      } catch {
        prompt('Copy support email:', email);
      }
      const span = btn.querySelector('span');
      if (span) {
        const orig = span.textContent;
        span.textContent = 'Copied!';
        setTimeout(() => { span.textContent = orig; }, 1800);
      }
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(`Copied ${brand} Support Email: ${email}`);
      }
      globalThis.JPUsage?.trackCopy('brand-directory', `${brand}:email:${email}`);
    });
  });

  container.querySelectorAll('.copy-brand-url-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const brand = btn.dataset.brand;
      const url = btn.dataset.url || getBrandQuickRef(brand).memberLoginUrl;
      if (!url) return;
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        prompt('Copy member login URL:', url);
      }
      const span = btn.querySelector('span');
      if (span) {
        const orig = span.textContent;
        span.textContent = 'Copied!';
        setTimeout(() => { span.textContent = orig; }, 1800);
      }
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(`Copied ${brand} Member Login URL`);
      }
      globalThis.JPUsage?.trackCopy('brand-directory', `${brand}:portal:${url}`);
    });
  });

  container.querySelectorAll('.copy-brand-address-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const brand = btn.dataset.brand;
      const addr = getBrandQuickRef(brand).mailingAddress;
      if (!addr) return;
      try {
        await navigator.clipboard.writeText(addr);
      } catch {
        prompt('Copy mailing address:', addr);
      }
      const span = btn.querySelector('span');
      if (span) {
        const orig = span.textContent;
        span.textContent = 'Copied!';
        setTimeout(() => { span.textContent = orig; }, 1800);
      }
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(`Copied ${brand} Mailing Address`);
      }
      globalThis.JPUsage?.trackCopy('brand-directory', `${brand}:address:${addr}`);
    });
  });

  container.querySelectorAll('.copy-brand-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const phone = btn.dataset.phone;
      const brand = btn.dataset.brand;
      const dept = btn.dataset.dept || 'Customer Service';
      try {
        await navigator.clipboard.writeText(phone);
      } catch {
        prompt('Copy phone number:', phone);
      }
      const span = btn.querySelector('span');
      if (span) {
        const orig = span.textContent;
        span.textContent = 'Copied!';
        setTimeout(() => { span.textContent = orig; }, 1800);
      }
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(`Copied ${brand} ${dept}: ${phone}`);
      }
      globalThis.JPUsage?.trackCopy('brand-directory', `${brand}:${dept}:${phone}`);
    });
  });
}
renderBrandCards();
phoneBrandState.subscribe(() => renderBrandCards());

// --- 7B. U.S. BANK & CREDIT UNION CUSTOMER SERVICE DIRECTORY ---
const US_BANK_CS_DIRECTORY = [
  // Major National & Mega Banks (8)
  ['Bank of America', '1-800-432-1000', 'major', 'Major National & Mega', ''],
  ['Capital One', '1-877-383-4802', 'major', 'Major National & Mega', ''],
  ['Chase', '1-800-935-9935', 'major', 'Major National & Mega', ''],
  ['Citibank', '1-800-374-9700', 'major', 'Major National & Mega', ''],
  ['PNC Bank', '1-888-762-2265', 'major', 'Major National & Mega', ''],
  ['Truist', '1-844-487-8478', 'major', 'Major National & Mega', ''],
  ['U.S. Bank', '1-800-872-2657', 'major', 'Major National & Mega', ''],
  ['Wells Fargo', '1-800-869-3557', 'major', 'Major National & Mega', ''],
  // Online, Fintech & Specialty Banks (18)
  ['Ally Bank', '1-877-247-2559', 'online', 'Online & Fintech', ''],
  ['American Express National Bank', '1-800-528-4800', 'online', 'Online & Fintech', ''],
  ['Axos Bank', '1-888-502-2967', 'online', 'Online & Fintech', ''],
  ['Barclays US', '1-866-928-8598', 'online', 'Online & Fintech', ''],
  ['Betterment', '1-718-400-6898', 'online', 'Online & Fintech', ''],
  ['Chime', '1-844-244-6363', 'online', 'Online & Fintech', ''],
  ['Current', '1-888-851-1172', 'online', 'Online & Fintech', ''],
  ['Discover Bank', '1-800-347-2683', 'online', 'Online & Fintech', ''],
  ['LendingClub Bank', '1-800-242-0272', 'online', 'Online & Fintech', ''],
  ['Marcus by Goldman Sachs', '1-855-730-7283', 'online', 'Online & Fintech', ''],
  ['Monzo US', '1-844-922-2656', 'online', 'Online & Fintech', ''],
  ['Revolut US', '1-844-744-3512', 'online', 'Online & Fintech', ''],
  ['SoFi', '1-855-456-7634', 'online', 'Online & Fintech', ''],
  ['Synchrony Bank', '1-844-344-5696', 'online', 'Online & Fintech', ''],
  ['Upgrade', '1-844-319-3909', 'online', 'Online & Fintech', ''],
  ['USAA', '1-800-531-8722', 'online', 'Online & Fintech', ''],
  ['Varo Bank', '1-877-377-8276', 'online', 'Online & Fintech', ''],
  ['Wealthfront', '1-844-995-8437', 'online', 'Online & Fintech', ''],
  // Regional & Mid-Size Banks (59)
  ['Arvest Bank', '1-866-952-9523', 'regional', 'Regional & Mid-Size', ''],
  ['Associated Bank', '1-800-236-8866', 'regional', 'Regional & Mid-Size', ''],
  ['BancFirst', '1-877-226-2351', 'regional', 'Regional & Mid-Size', ''],
  ['Bank of Hawaii', '1-888-643-3888', 'regional', 'Regional & Mid-Size', ''],
  ['Bank of the West (BMO)', '1-888-340-2265', 'regional', 'Regional & Mid-Size', ''],
  ['Banner Bank', '1-800-272-9933', 'regional', 'Regional & Mid-Size', ''],
  ['BOK Financial', '1-844-517-3308', 'regional', 'Regional & Mid-Size', ''],
  ['Busey Bank', '1-800-672-8739', 'regional', 'Regional & Mid-Size', ''],
  ['Cadence Bank', '1-800-525-9623', 'regional', 'Regional & Mid-Size', ''],
  ['Cathay Bank', '1-800-922-8429', 'regional', 'Regional & Mid-Size', ''],
  ['Citizens Bank', '1-800-922-9999', 'regional', 'Regional & Mid-Size', ''],
  ['City National Bank', '1-800-773-7100', 'regional', 'Regional & Mid-Size', ''],
  ['Comerica Bank', '1-800-266-3742', 'regional', 'Regional & Mid-Size', ''],
  ['Commerce Bank', '1-800-453-2265', 'regional', 'Regional & Mid-Size', ''],
  ['Cullen/Frost Bankers (Frost)', '1-800-513-7678', 'regional', 'Regional & Mid-Size', ''],
  ['East West Bank', '1-888-895-5650', 'regional', 'Regional & Mid-Size', ''],
  ["F.N.B. Corporation (First Nat'l)", '1-800-555-5455', 'regional', 'Regional & Mid-Size', ''],
  ['Fifth Third Bank', '1-800-972-3030', 'regional', 'Regional & Mid-Size', ''],
  ['First Citizens Bank', '1-888-323-4732', 'regional', 'Regional & Mid-Size', ''],
  ['First Financial Bank', '1-877-322-9530', 'regional', 'Regional & Mid-Size', ''],
  ['First Hawaiian Bank', '1-888-844-4444', 'regional', 'Regional & Mid-Size', ''],
  ['First Horizon Bank', '1-800-382-5465', 'regional', 'Regional & Mid-Size', ''],
  ['First Interstate Bank', '1-855-342-3400', 'regional', 'Regional & Mid-Size', ''],
  ['Flagstar Bank', '1-888-248-6423', 'regional', 'Regional & Mid-Size', ''],
  ['Fulton Bank', '1-800-385-8664', 'regional', 'Regional & Mid-Size', ''],
  ['Glacier Bank', '1-800-735-4371', 'regional', 'Regional & Mid-Size', ''],
  ['Hancock Whitney', '1-800-448-8812', 'regional', 'Regional & Mid-Size', ''],
  ['Hope Credit Union / Bank', '1-866-321-4673', 'regional', 'Regional & Mid-Size', ''],
  ['Huntington National Bank', '1-800-480-2265', 'regional', 'Regional & Mid-Size', ''],
  ['Independent Bank', '1-800-355-0641', 'regional', 'Regional & Mid-Size', ''],
  ['KeyBank', '1-800-539-2968', 'regional', 'Regional & Mid-Size', ''],
  ['M&T Bank', '1-800-724-2440', 'regional', 'Regional & Mid-Size', ''],
  ['MidFirst Bank', '1-888-643-3477', 'regional', 'Regional & Mid-Size', ''],
  ['Old National Bank', '1-800-731-2265', 'regional', 'Regional & Mid-Size', ''],
  ['Pacific Premier Bank', '1-855-343-4070', 'regional', 'Regional & Mid-Size', ''],
  ['Pinnacle Financial Partners', '1-800-264-3613', 'regional', 'Regional & Mid-Size', ''],
  ['Popular Bank', '1-800-377-0800', 'regional', 'Regional & Mid-Size', ''],
  ['Prosperity Bank', '1-800-531-1401', 'regional', 'Regional & Mid-Size', ''],
  ['Raymond James Bank', '1-800-718-2265', 'regional', 'Regional & Mid-Size', ''],
  ['Regions Bank', '1-800-734-4667', 'regional', 'Regional & Mid-Size', ''],
  ['Renasant Bank', '1-877-367-5371', 'regional', 'Regional & Mid-Size', ''],
  ['Santander Bank', '1-877-768-2265', 'regional', 'Regional & Mid-Size', ''],
  ['Simmons Bank', '1-866-246-2400', 'regional', 'Regional & Mid-Size', ''],
  ['SouthState Bank', '1-800-277-2175', 'regional', 'Regional & Mid-Size', ''],
  ['Stifel Bank', '1-866-303-8003', 'regional', 'Regional & Mid-Size', ''],
  ['Synovus', '1-888-796-6887', 'regional', 'Regional & Mid-Size', ''],
  ['TD Bank', '1-888-751-9000', 'regional', 'Regional & Mid-Size', ''],
  ['Texas Capital Bank', '1-800-839-2801', 'regional', 'Regional & Mid-Size', ''],
  ['TowneBank', '1-844-638-6714', 'regional', 'Regional & Mid-Size', ''],
  ['Trustmark', '1-800-243-2524', 'regional', 'Regional & Mid-Size', ''],
  ['Umpqua Bank', '1-866-486-7782', 'regional', 'Regional & Mid-Size', ''],
  ['United Bank', '1-800-327-9862', 'regional', 'Regional & Mid-Size', ''],
  ['United Community Bank', '1-800-822-2651', 'regional', 'Regional & Mid-Size', ''],
  ['Valley National Bank', '1-800-522-4100', 'regional', 'Regional & Mid-Size', ''],
  ['WaFd Bank (Washington Federal)', '1-800-324-9375', 'regional', 'Regional & Mid-Size', ''],
  ['Webster Bank', '1-800-325-2424', 'regional', 'Regional & Mid-Size', ''],
  ['Western Alliance Bank', '1-888-271-0610', 'regional', 'Regional & Mid-Size', ''],
  ['Wintrust Financial', '1-844-937-2265', 'regional', 'Regional & Mid-Size', ''],
  ['Zions Bank', '1-800-974-8800', 'regional', 'Regional & Mid-Size', ''],
  // Credit Unions - National / Mega
  ['Alliant Credit Union', '1-800-328-1935', 'credit-unions', 'Credit Union', 'National / Mega'],
  ['BECU (Boeing Employees)', '1-800-233-2328', 'credit-unions', 'Credit Union', 'National / Mega'],
  ['Digital Federal Credit Union', '1-800-328-8797', 'credit-unions', 'Credit Union', 'National / Mega'],
  ['First Tech Federal Credit Union', '1-855-855-8805', 'credit-unions', 'Credit Union', 'National / Mega'],
  ['Global Credit Union', '1-800-525-9094', 'credit-unions', 'Credit Union', 'National / Mega'],
  ['Navy Federal Credit Union', '1-888-842-6328', 'credit-unions', 'Credit Union', 'National / Mega'],
  ['PenFed (Pentagon Federal)', '1-877-856-9690', 'credit-unions', 'Credit Union', 'National / Mega'],
  ['Service Credit Union', '1-800-936-7730', 'credit-unions', 'Credit Union', 'National / Mega'],
  // Credit Unions - West Coast & Pacific
  ['America First Credit Union (UT)', '1-800-999-3961', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Columbia Credit Union (WA)', '1-800-699-4009', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Fidelity AMC (CA)', '1-800-343-3548', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Golden 1 Credit Union (CA)', '1-877-465-3361', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Idaho Central Credit Union (ID)', '1-800-456-5067', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Kinecta Federal CU (CA)', '1-800-854-9846', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Logix Federal Credit Union (CA)', '1-800-328-5328', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Mountain America CU (UT)', '1-800-748-4302', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Numerica Credit Union (WA)', '1-800-422-5852', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['OnPoint Community CU (OR)', '1-800-527-3932', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Patelco Credit Union (CA)', '1-800-358-8228', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Redwood Credit Union (CA)', '1-800-479-7928', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Rogue Credit Union (OR)', '1-800-856-7328', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['San Diego County CU (CA)', '1-877-732-2848', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['SchoolsFirst Federal CU (CA)', '1-800-462-8328', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Sound Credit Union (WA)', '1-800-562-8130', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Star One Credit Union (CA)', '1-866-543-5202', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['Travis Credit Union (CA)', '1-800-877-8328', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  ['WSECU (WA)', '1-800-562-0800', 'credit-unions', 'Credit Union', 'West Coast & Pacific'],
  // Credit Unions - Southwest & Rockies
  ['Arizona Financial CU (AZ)', '1-602-683-1000', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['Bellco Credit Union (CO)', '1-800-235-5261', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['Canvas Credit Union (CO)', '1-800-444-4816', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['Desert Financial CU (AZ)', '1-800-456-9171', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['Elevations Credit Union (CO)', '1-800-429-7626', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['Ent Credit Union (CO)', '1-800-525-9623', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['Nusenda Credit Union (NM)', '1-800-347-2838', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['One Nevada Credit Union (NV)', '1-800-388-3000', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['Sandia Laboratory FCU (NM)', '1-800-288-1159', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  ['Vantage West Credit Union (AZ)', '1-800-888-7882', 'credit-unions', 'Credit Union', 'Southwest & Rockies'],
  // Credit Unions - Texas & South Central
  ['A+ Federal Credit Union (TX)', '1-800-252-8148', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['BancVue (Kasasa) (TX)', '1-800-527-2723', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['CommunityAmerica CU (KS/MO)', '1-800-892-7957', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['Credit Union of Texas (TX)', '1-800-314-3828', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['First Community CU (TX)', '1-800-762-7419', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['Randolph-Brooks (RBFCU) (TX)', '1-800-580-3300', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['Security Service Federal CU (TX)', '1-800-527-7328', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['Texas Trust Credit Union (TX)', '1-800-527-3600', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['Tinker Federal Credit Union (OK)', '1-800-325-8228', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['TTCU Federal Credit Union (OK)', '1-800-234-8828', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  ['University Federal CU (TX)', '1-800-252-8311', 'credit-unions', 'Credit Union', 'Texas & South Central'],
  // Credit Unions - Midwest
  ['Affinity Plus Federal CU (MN)', '1-800-322-7228', 'credit-unions', 'Credit Union', 'Midwest'],
  ['BCU (Baxter Credit Union) (IL)', '1-800-388-7000', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Centra Credit Union (IN)', '1-800-232-3642', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Community First CU (WI)', '1-800-564-1588', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Connexus Credit Union (WI)', '1-800-845-5025', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Corporate Central CU (WI)', '1-800-242-4747', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Credit Union 1 (IL)', '1-800-252-6950', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Everwise Credit Union (IN)', '1-800-552-4745', 'credit-unions', 'Credit Union', 'Midwest'],
  ['FORUM Credit Union (IN)', '1-800-382-5414', 'credit-unions', 'Credit Union', 'Midwest'],
  ['GreenState Credit Union (IA)', '1-800-397-3790', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Honor Credit Union (MI)', '1-800-442-2800', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Lake Michigan CU (MI)', '1-800-242-9790', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Landmark Credit Union (WI)', '1-800-871-2110', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Macomb Schools & Govt CU (MI)', '1-866-674-2848', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Michigan State Univ. FCU (MI)', '1-800-678-4968', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Royal Credit Union (WI)', '1-800-341-9911', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Summit Credit Union (WI)', '1-800-236-5560', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Veridian Credit Union (IA)', '1-800-235-3228', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Wings Financial Credit Union (MN)', '1-800-692-2274', 'credit-unions', 'Credit Union', 'Midwest'],
  ['Wright-Patt Credit Union (OH)', '1-800-762-0047', 'credit-unions', 'Credit Union', 'Midwest'],
  // Credit Unions - Southeast
  ['Achieva Credit Union (FL)', '1-800-593-2274', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Atlanta Postal Credit Union (GA)', '1-800-849-8431', 'credit-unions', 'Credit Union', 'Southeast'],
  ['AvMed (FL)', '1-800-882-8633', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Delta Community CU (GA)', '1-800-544-3328', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Founders Federal CU (SC)', '1-800-845-1614', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Grow Financial Federal CU (FL)', '1-800-839-6328', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Knoxville TVA Employees CU (TN)', '1-800-467-5427', 'credit-unions', 'Credit Union', 'Southeast'],
  ['MidFlorida Credit Union (FL)', '1-866-913-3733', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Redstone Federal CU (AL)', '1-800-234-1234', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Robins Financial CU (GA)', '1-800-241-2405', 'credit-unions', 'Credit Union', 'Southeast'],
  ["SECU (State Employees' of NC)", '1-888-732-8562', 'credit-unions', 'Credit Union', 'Southeast'],
  ['South Carolina Federal CU (SC)', '1-800-845-0432', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Space Coast Credit Union (FL)', '1-800-447-7228', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Suncoast Credit Union (FL)', '1-800-999-5887', 'credit-unions', 'Credit Union', 'Southeast'],
  ['Truliant Federal CU (NC)', '1-800-822-0382', 'credit-unions', 'Credit Union', 'Southeast'],
  ['VyStar Credit Union (FL)', '1-800-445-6289', 'credit-unions', 'Credit Union', 'Southeast'],
  // Credit Unions - Northeast & Mid-Atlantic
  ['Affinity Federal CU (NJ)', '1-800-325-0808', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Bethpage Federal Credit Union (NY)', '1-800-628-7070', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Broadview Federal CU (NY)', '1-800-727-3328', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Chartway Federal CU (VA)', '1-800-678-8765', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Citadel Credit Union (PA)', '1-800-666-0191', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['ESL Federal Credit Union (NY)', '1-800-848-2265', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['First Commonwealth FCU (PA)', '1-888-822-3228', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Freedom First Credit Union (VA)', '1-866-389-0244', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Hudson Valley Credit Union (NY)', '1-800-468-3076', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Members 1st Federal CU (PA)', '1-800-283-2328', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['PSECU (PA)', '1-800-237-7328', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Teachers Federal CU (NY)', '1-800-341-4333', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Tower Federal Credit Union (MD)', '1-866-568-6937', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic'],
  ['Visions Federal Credit Union (NY)', '1-800-242-2120', 'credit-unions', 'Credit Union', 'Northeast & Mid-Atlantic']
].map(([name, phone, category, categoryLabel, region]) => ({ name, phone, category, categoryLabel, region }));

let activeBankDirCategory = 'all';
let activeBankDirRegion = 'all';

const BANK_DIR_CATEGORY_MAP = {
  all: 'all',
  major: 'major',
  'Major National & Mega Banks': 'major',
  online: 'online',
  'Online, Fintech & Specialty Banks': 'online',
  regional: 'regional',
  'Regional & Mid-Size Banks': 'regional',
  'credit-unions': 'credit-unions',
  'Credit Unions': 'credit-unions'
};

const BANK_DIR_PILL_LABELS = {
  all: 'All',
  'Major National & Mega Banks': 'Major National & Mega',
  'Online, Fintech & Specialty Banks': 'Online & Fintech',
  'Regional & Mid-Size Banks': 'Regional & Mid-Size',
  'Credit Unions': 'Credit Unions'
};

function normalizeBankDirCategory(category) {
  return BANK_DIR_CATEGORY_MAP[category] || 'all';
}

function updateBankDirectoryPillCounts() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
  const pills = document.querySelectorAll('#view-bank-directory #bank-dir-cats .dir-pill');
  if (!pills || pills.length === 0) return;
  pills.forEach(pill => {
    const rawCat = pill.dataset?.category || 'all';
    const normCat = normalizeBankDirCategory(rawCat);
    const count = normCat === 'all'
      ? US_BANK_CS_DIRECTORY.length
      : US_BANK_CS_DIRECTORY.filter(item => item.category === normCat).length;
    const baseLabel = BANK_DIR_PILL_LABELS[rawCat] || rawCat;
    pill.textContent = `${baseLabel} (${count})`;
  });
}

function filterBankCsDirectory({ query = '', category = activeBankDirCategory, region = activeBankDirRegion } = {}) {
  const normCategory = normalizeBankDirCategory(category);
  const q = String(query || '').toLowerCase().trim();
  const qDigits = q.replace(/\D/g, '');
  return US_BANK_CS_DIRECTORY.filter(item => {
    if (normCategory !== 'all' && item.category !== normCategory) return false;
    if (normCategory === 'credit-unions' && region !== 'all' && item.region !== region) return false;
    if (!q) return true;
    const haystack = `${item.name} ${item.categoryLabel} ${item.region} ${item.phone}`.toLowerCase();
    if (haystack.includes(q)) return true;
    return Boolean(qDigits && item.phone.replace(/\D/g, '').includes(qDigits));
  });
}

function renderBankCsDirectory() {
  const grid = $('bank-dir-grid');
  const countEl = $('bank-dir-count');
  const emptyEl = $('bank-dir-empty');
  const subregionsEl = $('bank-dir-cu-regions');
  const searchEl = $('bank-dir-search');
  const clearBtn = $('bank-dir-search-clear');

  const normCategory = normalizeBankDirCategory(activeBankDirCategory);
  const query = searchEl?.value || '';
  if (clearBtn) clearBtn.hidden = !query.trim();
  if (subregionsEl) subregionsEl.hidden = normCategory !== 'credit-unions';

  updateBankDirectoryPillCounts();
  const matches = filterBankCsDirectory({ query, category: normCategory, region: activeBankDirRegion });
  if (countEl) countEl.textContent = `Showing ${matches.length} of ${US_BANK_CS_DIRECTORY.length} institutions`;
  if (emptyEl) emptyEl.hidden = matches.length > 0;
  if (!grid || typeof document === 'undefined' || typeof document.createElement !== 'function') return;

  grid.replaceChildren();
  for (const item of matches) {
    const card = document.createElement('div');
    card.className = 'bank-cs-card';

    const top = document.createElement('div');
    top.className = 'bank-cs-card-top';
    const title = document.createElement('h3');
    title.className = 'bank-cs-card-name';
    title.textContent = item.name;
    const badge = document.createElement('span');
    badge.className = 'bank-cs-badge';
    badge.textContent = item.region ? `${item.categoryLabel} \u2022 ${item.region}` : item.categoryLabel;
    top.appendChild(title);
    top.appendChild(badge);

    const bottom = document.createElement('div');
    bottom.className = 'bank-cs-card-bottom';
    const phoneEl = document.createElement('span');
    phoneEl.className = 'bank-cs-phone';
    phoneEl.textContent = item.phone;
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-sm btn-ghost bank-cs-copy-btn';
    copyBtn.textContent = 'Copy';
    copyBtn.title = `Copy ${item.name} customer service number`;
    copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(item.phone); } catch { }
      copyBtn.textContent = 'Copied!';
      if (typeof showEpicLoanToast === 'function') showEpicLoanToast(`Copied ${item.name}: ${item.phone}`);
      globalThis.JPUsage?.trackCopy('bank-directory', `${item.name}:${item.phone}`);
      setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
    });
    bottom.appendChild(phoneEl);
    bottom.appendChild(copyBtn);

    card.appendChild(top);
    card.appendChild(bottom);
    grid.appendChild(card);
  }
}

if ($('bank-dir-search')) $('bank-dir-search').addEventListener('input', renderBankCsDirectory);
if ($('bank-dir-search-clear')) {
  $('bank-dir-search-clear').onclick = () => {
    if ($('bank-dir-search')) $('bank-dir-search').value = '';
    renderBankCsDirectory();
  };
}
if ($('bank-dir-reset-btn')) {
  $('bank-dir-reset-btn').onclick = () => {
    if ($('bank-dir-search')) $('bank-dir-search').value = '';
    activeBankDirCategory = 'all';
    activeBankDirRegion = 'all';
    document.querySelectorAll?.('#view-bank-directory #bank-dir-cats .dir-pill').forEach(c => c.classList.toggle('active', c.dataset.category === 'all'));
    document.querySelectorAll?.('#view-bank-directory #bank-dir-cu-regions .dir-pill').forEach(c => c.classList.toggle('active', c.dataset.cuRegion === 'all'));
    renderBankCsDirectory();
  };
}
if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
  document.querySelectorAll('#view-bank-directory #bank-dir-cats .dir-pill').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#view-bank-directory #bank-dir-cats .dir-pill').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeBankDirCategory = chip.dataset.category || 'all';
      if (normalizeBankDirCategory(activeBankDirCategory) !== 'credit-unions') activeBankDirRegion = 'all';
      renderBankCsDirectory();
    });
  });
  document.querySelectorAll('#view-bank-directory #bank-dir-cu-regions .dir-pill').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('#view-bank-directory #bank-dir-cu-regions .dir-pill').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeBankDirRegion = chip.dataset.cuRegion || 'all';
      renderBankCsDirectory();
    });
  });
}
renderBankCsDirectory();

// --- 8. PAYROLL DEPOSIT FINDER VIEW CONTROLLER ---
let payrollParsed = { records: [], unreadable: [], withdrawals: 0, totalRows: 0 };
let payrollOverrides = {};
const payrollExample = `Date\tType Code\tDescription\tAmount\tRunning Total
10/11/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,140.25\t$1,500.00
11/08/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,250.50\t$1,600.00
11/08/26\tpy,dp\tSAMPLE LOGISTICS - BONUS\t$300.00\t$1,900.00
11/09/26\tka,ld\tSAMPLE LOGISTICS - REPAYMENT\t($100.00)\t$1,800.00
09/13/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,100.00\t$1,400.00
10/25/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,180.75\t$1,540.00
09/27/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,120.00\t$1,460.00
11/09/26\tlc,dp\tUNRELATED TRANSFER\t$200.00\t$2,000.00`;

function formatPayrollUsd(cents) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

function getPayrollBadgeMeta(row) {
  if (row.status === 'included') return { label: 'Included', cls: 'is-included' };
  if (row.reasonCode === 'bonus') return { label: 'Bonus', cls: 'is-bonus' };
  if (row.reasonCode === 'same-date') return { label: 'Same-Date', cls: 'is-same-date' };
  if (row.reasonCode === 'manual-exclude') return { label: 'Manual Out', cls: 'is-manual' };
  return { label: 'Older', cls: 'is-older' };
}

function applyPayrollOverride(row, action, reviewRows, onePerDate) {
  if (!row || !row.rowKey) return;
  if (action === 'exclude') {
    payrollOverrides[row.rowKey] = 'exclude';
  } else if (action === 'include') {
    if (onePerDate && Array.isArray(reviewRows)) {
      for (const sibling of reviewRows) {
        if (sibling.date === row.date && sibling.rowKey !== row.rowKey && payrollOverrides[sibling.rowKey] === 'include') {
          delete payrollOverrides[sibling.rowKey];
        }
      }
    }
    payrollOverrides[row.rowKey] = 'include';
  }
  updatePayroll(false);
}

function updatePayroll(reparse = false) {
  if (reparse) {
    payrollOverrides = {};
    if ($('payroll-raw')) payrollParsed = parsePayrollStatement($('payroll-raw').value);
    else payrollParsed = { records: [], unreadable: [], withdrawals: 0, totalRows: 0 };
  }
  const keyword = $('payroll-keyword')?.value.trim() || '';
  const onePerDate = $('payroll-one-per-date') ? Boolean($('payroll-one-per-date').checked) : true;
  const excludeBonuses = $('payroll-exclude-bonuses') ? Boolean($('payroll-exclude-bonuses').checked) : true;
  const found = findPayrollDeposits(payrollParsed, keyword, {
    onePerDate,
    excludeBonuses,
    overrides: payrollOverrides,
  });
  const rows = found.rows;
  const reviewRows = Array.isArray(found.reviewRows) ? found.reviewRows : [];
  const output = formatPayrollSummary(rows);
  if ($('payroll-output')) $('payroll-output').value = output;
  if ($('payroll-copy')) {
    $('payroll-copy').disabled = !output;
    $('payroll-copy').textContent = 'Copy Results';
  }
  if ($('payroll-clear')) $('payroll-clear').disabled = !$('payroll-raw')?.value && !keyword;
  if ($('payroll-source-count')) $('payroll-source-count').textContent = payrollParsed.totalRows + ' rows / ' + payrollParsed.records.length + ' positive deposits';
  if ($('payroll-match-count')) $('payroll-match-count').textContent = rows.length + ' shown / ' + found.matched + ' matching';
  if ($('payroll-status')) {
    const filteredTotal = (found.excludedBonusCount || 0) + (found.excludedSameDateCount || 0);
    $('payroll-status').textContent = !$('payroll-raw')?.value
      ? 'Paste transaction table to start.'
      : !keyword
        ? 'Enter payroll keyword.'
        : !payrollParsed.totalRows
          ? 'No transactions recognized.'
          : !found.matched
            ? 'No deposits match this keyword.'
            : !rows.length
              ? 'All matching deposits were filtered out. Use Matched Deposit Review below to include one.'
              : filteredTotal > 0
                ? 'Showing ' + rows.length + ' qualifying paycheck(s) (' + filteredTotal + ' disregarded by policy).'
                : 'Showing ' + rows.length + ' most recent deposits.';
  }
  const payrollMissing = syncRequiredFieldHighlights($('payrollview'), [
    { el: $('payroll-raw'), label: 'Transaction Table', valid: Boolean(payrollParsed.totalRows > 0) },
    { el: $('payroll-keyword'), label: 'Payroll Keyword', valid: Boolean(keyword) }
  ]);
  renderBlockerBanner($('payroll-blocker-banner'), payrollMissing);

  // Smart Payroll Insights Strip
  if ($('payroll-insights')) {
    const hasRows = rows.length > 0;
    $('payroll-insights').hidden = !hasRows;
    if (hasRows) {
      const freq = found.frequency || { code: 'insufficient', label: 'Need 2+ pay dates', medianGapDays: null, estimatedMonthlyCents: null };
      const avgCents = payrollAverage(rows);
      if ($('payroll-freq-pill')) {
        $('payroll-freq-pill').textContent = freq.medianGapDays !== null
          ? `Schedule: ${freq.label} (~${freq.medianGapDays}d)`
          : `Schedule: ${freq.label}`;
      }
      if ($('payroll-avg-pill')) {
        $('payroll-avg-pill').textContent = avgCents !== null
          ? `Avg / Paycheck: ${formatPayrollUsd(avgCents)}`
          : '';
      }
      if ($('payroll-monthly-pill')) {
        const showMonthly = freq.estimatedMonthlyCents !== null;
        $('payroll-monthly-pill').hidden = !showMonthly;
        $('payroll-monthly-pill').textContent = showMonthly
          ? `Est. Monthly Net: ${formatPayrollUsd(freq.estimatedMonthlyCents)}`
          : '';
      }
      if ($('payroll-filtered-pill')) {
        const parts = [];
        if (found.excludedBonusCount > 0) parts.push(`${found.excludedBonusCount} bonus`);
        if (found.excludedSameDateCount > 0) parts.push(`${found.excludedSameDateCount} same-date`);
        const totalFiltered = (found.excludedBonusCount || 0) + (found.excludedSameDateCount || 0);
        $('payroll-filtered-pill').hidden = totalFiltered === 0;
        $('payroll-filtered-pill').textContent = totalFiltered > 0
          ? `${totalFiltered} disregarded: ${parts.join(', ')}`
          : '';
      }
    }
  }

  // Outlier / Variance Alert Banner
  if ($('payroll-outlier-banner')) {
    const outliers = Array.isArray(found.outliers) ? found.outliers : [];
    $('payroll-outlier-banner').hidden = !outliers.length;
    if (outliers.length) {
      const details = outliers
        .map(o => `${o.date} (${formatPayrollUsd(o.cents)}, ${o.direction === 'above' ? '+' : '-'}${o.deviationPct}% vs median)`)
        .join(', ');
      $('payroll-outlier-banner').textContent = `Variance Alert: ${details}. Verify no unlabeled bonus or holiday lump sum is included.`;
    } else {
      $('payroll-outlier-banner').textContent = '';
    }
  }

  if ($('payroll-reset-overrides')) {
    $('payroll-reset-overrides').hidden = Object.keys(payrollOverrides).length === 0;
  }

  if ($('payroll-warning')) {
    $('payroll-warning').hidden = !payrollParsed.unreadable.length;
    $('payroll-warning').textContent = payrollParsed.unreadable.length ? payrollParsed.unreadable.length + ' transaction row(s) could not be read.' : '';
  }
  if ($('payroll-skipped')) {
    $('payroll-skipped').hidden = !found.skippedRows.length;
    if ($('payroll-skipped-body')) {
      $('payroll-skipped-body').replaceChildren();
      for (const row of found.skippedRows) {
        const item = document.createElement('div'), title = document.createElement('strong'), text = document.createElement('p');
        title.textContent = row.date + ' / ' + row.reason;
        text.textContent = row.text;
        item.appendChild(title);
        item.appendChild(text);
        $('payroll-skipped-body').appendChild(item);
      }
    }
  }
  if ($('payroll-review')) {
    $('payroll-review').hidden = !reviewRows.length;
    if ($('payroll-review-body')) {
      $('payroll-review-body').replaceChildren();
      for (const row of reviewRows) {
        const tr = document.createElement('tr');
        if (row.status === 'excluded') tr.className = 'payroll-row-excluded';

        // 1) Status badge
        const tdStatus = document.createElement('td');
        const badge = document.createElement('span');
        const meta = getPayrollBadgeMeta(row);
        badge.className = `payroll-status-badge ${meta.cls}`;
        badge.textContent = meta.label;
        tdStatus.appendChild(badge);
        tr.appendChild(tdStatus);

        // 2) Date
        const tdDate = document.createElement('td');
        tdDate.textContent = row.date;
        tr.appendChild(tdDate);

        // 3) Amount + optional outlier tag
        const tdAmount = document.createElement('td');
        tdAmount.className = 'payroll-amount-cell';
        const amtSpan = document.createElement('span');
        amtSpan.className = 'payroll-amount-val';
        amtSpan.textContent = formatPayrollUsd(row.cents);
        tdAmount.appendChild(amtSpan);
        if (row.isOutlier) {
          const tag = document.createElement('span');
          tag.className = 'payroll-outlier-tag';
          tag.textContent = `${row.outlierDirection === 'above' ? '+' : '-'}${row.deviationPct}%`;
          tdAmount.appendChild(tag);
        }
        tr.appendChild(tdAmount);

        // 4) Description + exclusion reason hint
        const tdDesc = document.createElement('td');
        tdDesc.textContent = row.description;
        if (row.status !== 'included' && row.reasonLabel && row.reasonLabel !== meta.label) {
          const reasonSub = document.createElement('span');
          reasonSub.className = 'payroll-reason-sub';
          reasonSub.textContent = row.reasonLabel;
          tdDesc.appendChild(reasonSub);
        }
        tr.appendChild(tdDesc);

        // 5) 1-click Override Action
        const tdAction = document.createElement('td');
        if (row.status === 'included') {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'payroll-override-btn';
          btn.textContent = 'Exclude';
          btn.onclick = () => applyPayrollOverride(row, 'exclude', reviewRows, onePerDate);
          tdAction.appendChild(btn);
        } else if (row.status === 'excluded') {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'payroll-override-btn';
          btn.textContent = row.reasonCode === 'same-date' ? 'Use Instead' : 'Include';
          btn.onclick = () => applyPayrollOverride(row, 'include', reviewRows, onePerDate);
          tdAction.appendChild(btn);
        } else {
          tdAction.textContent = '-';
        }
        tr.appendChild(tdAction);

        $('payroll-review-body').appendChild(tr);
      }
    }
  }
}

if ($('payroll-raw')) $('payroll-raw').addEventListener('input', () => updatePayroll(true));
if ($('payroll-keyword')) $('payroll-keyword').addEventListener('input', () => updatePayroll(false));
if ($('payroll-one-per-date')) $('payroll-one-per-date').addEventListener('change', () => updatePayroll(false));
if ($('payroll-exclude-bonuses')) $('payroll-exclude-bonuses').addEventListener('change', () => updatePayroll(false));
if ($('payroll-reset-overrides')) $('payroll-reset-overrides').onclick = () => {
  payrollOverrides = {};
  updatePayroll(false);
};
if ($('payroll-clear')) $('payroll-clear').onclick = () => {
  payrollOverrides = {};
  if ($('payroll-raw')) $('payroll-raw').value = '';
  if ($('payroll-keyword')) $('payroll-keyword').value = '';
  updatePayroll(true);
  $('payroll-raw')?.focus();
};
if ($('payroll-example')) $('payroll-example').onclick = () => {
  if ($('payroll-raw')) $('payroll-raw').value = payrollExample;
  if ($('payroll-keyword')) $('payroll-keyword').value = 'logistics';
  updatePayroll(true);
};
if ($('payroll-paste')) $('payroll-paste').onclick = async () => {
  try {
    $('payroll-raw').value = await navigator.clipboard.readText();
    updatePayroll(true);
  } catch {
    alert('Click statement box and paste with Ctrl+V.');
    $('payroll-raw')?.focus();
  }
};
if ($('payroll-copy')) $('payroll-copy').onclick = async () => {
  const value = $('payroll-output')?.value;
  if ($('payroll-copy').disabled || !value) return;
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    $('payroll-output').focus();
    $('payroll-output').select();
    if (!document.execCommand('copy')) {
      alert('Selected. Press Ctrl+C to copy.');
      return;
    }
  }
  globalThis.JPUsage?.trackCopy('payroll-deposits', value);
  $('payroll-copy').textContent = 'Copied!';
  setTimeout(() => { if ($('payroll-copy')) $('payroll-copy').textContent = 'Copy Results'; }, 1800);
};
updatePayroll(true);

// --- 9. LIVE WORKSPACE ANALYTICS & PRESENCE ---
(() => {
  const tools = ['chat-formatter', 'pif-quote', 'pay-off', 'payroll-deposits'];
  let currentTool = null, busy = false, snapshot = null, queue = [], stopped = false, again = false;
  let initialDeployVersion = null, reloadScheduled = false;
  let lastUserActivityAt = Date.now();
  function recordUserActivity() {
    const now = Date.now();
    if (now - lastUserActivityAt > 1000) lastUserActivityAt = now;
  }
  function formatPresenceIdleLabel(idleSec) {
    const sec = Math.max(0, Math.round(Number(idleSec) || 0));
    if (sec < 90) return 'Active';
    if (sec < 3600) return `Idle ${Math.floor(sec / 60)}m`;
    return `Idle ${Math.floor(sec / 3600)}h`;
  }
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    for (const evt of ['pointerdown', 'keydown', 'input', 'click', 'scroll']) {
      window.addEventListener(evt, recordUserActivity, { passive: true });
    }
  }
  const seen = new Map();
  const uuid = () => globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + '_' + Math.random().toString(36).slice(2);
  let clientId; const tabId = uuid();
  try {
    clientId = localStorage.getItem('jp-workspace.presence-id.v1');
    if (!/^[a-zA-Z0-9_-]{16,80}$/.test(clientId || '')) {
      clientId = uuid();
      localStorage.setItem('jp-workspace.presence-id.v1', clientId);
    }
  } catch {
    clientId = uuid();
  }
  const available = globalThis.location && ['http:', 'https:'].includes(location.protocol);
  function number(value) { return Number.isSafeInteger(value) && value >= 0 ? value.toLocaleString() : '-'; }
  function status(text) { if ($('usage-status')) $('usage-status').textContent = text; }

  const PRESENCE_AVATAR_MAP = {
    fox: 'assets/avatars/fox.png',
    cat: 'assets/avatars/cat.png',
    owl: 'assets/avatars/owl.png',
    coffee: 'assets/avatars/coffee.png',
    headphones: 'assets/avatars/headphones.png',
    plant: 'assets/avatars/plant.png',
    compass: 'assets/avatars/compass.png',
    wave: 'assets/avatars/wave.png',
    astronaut: 'assets/avatars/astronaut.png',
    robot: 'assets/avatars/robot.png',
    'cyber-shiba': 'assets/avatars/cyber-shiba.png',
    'clay-panda': 'assets/avatars/clay-panda.png',
    mecha: 'assets/avatars/mecha.png',
    'anime-mage': 'assets/avatars/anime-mage.png',
    'anime-kitsune': 'assets/avatars/anime-kitsune.png',
  };
  const PRESENCE_SECTION_LABELS = {
    'chat-formatter': 'Chat Formatter',
    'pif-quote': 'PIF Quote',
    'pay-off': 'Chat Desk Scripts',
    'payroll-deposits': 'Payroll Finder',
    notes: 'Phone Desk Notes',
    faqs: 'Customer FAQs',
    worksheet: 'Five9 Worksheet',
    brands: 'Brand Directory',
    payroll: 'Payroll Finder',
    bank: 'Bank Lookup',
    'bank-directory': 'Bank Directory',
    phonetics: 'Military Phonetics',
    grammar: 'Grammar Checker',
    profile: 'My Profile',
    updates: 'Workspace Updates',
    admin: 'Admin Center',
    about: 'About JP',
    home: 'Overview',
    workspace: 'Active Workspace',
  };

  function getInitialsForPresence(name) {
    const clean = String(name || 'JP').trim();
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return clean.slice(0, 2).toUpperCase() || 'JP';
  }

  function renderOnlineUsersInto(container, usersList) {
    if (!container) return;
    const myId = getPresenceClientId();
    const authUser = globalThis.JPAuth?.getState?.()?.user;
    let items = Array.isArray(usersList)
      ? usersList.filter(u => u && u.name && u.name !== 'Workspace User')
      : [];
    if (items.length === 0 && authUser) {
      items = [{
        clientId: myId,
        name: authUser.nickname || authUser.displayName || authUser.email || 'You',
        role: authUser.role || 'agent',
        avatarKey: authUser.avatarKey || '',
        section: typeof currentSection === 'string' ? currentSection : (currentTool || 'workspace'),
        tool: currentTool || 'workspace',
      }];
    }
    items.sort((a, b) => {
      const aMe = a.clientId === myId ? -1 : 0;
      const bMe = b.clientId === myId ? -1 : 0;
      if (aMe !== bMe) return aMe - bMe;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });

    if (items.length === 0) {
      container.innerHTML = '<div class="online-users-empty">No signed-in users detected right now.</div>';
      return;
    }

    const canOpenProfiles = Boolean(authUser);
    const UUID_PRESENCE_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    container.innerHTML = items.map(u => {
      const isMe = u.clientId === myId;
      const rawCid = String(u.clientId || '');
      const extractedUuid = rawCid.startsWith('usr_') ? rawCid.slice(4) : '';
      const targetUserId = isMe
        ? String(authUser?.id || extractedUuid || '')
        : (UUID_PRESENCE_RE.test(extractedUuid) ? extractedUuid : '');
      const isProfileLinkable = Boolean(canOpenProfiles && targetUserId);
      const displayName = escapeHtml(u.name || 'Workspace User');
      const roleLabel = u.role === 'admin' ? 'Admin' : u.role === 'guest' ? 'Guest' : 'Agent';
      const roleClass = u.role === 'admin' ? 'is-admin' : '';
      const rawAvatar = String(u.avatarKey || (isMe && authUser?.avatarKey) || '').toLowerCase();
      const avatarSrc = PRESENCE_AVATAR_MAP[rawAvatar] || '';
      const initials = escapeHtml(getInitialsForPresence(u.name));
      const avatarHtml = avatarSrc
        ? `<span class="online-user-avatar has-avatar-img" aria-hidden="true"><img class="avatar-img" src="${escapeHtml(avatarSrc)}" alt="" loading="lazy" decoding="async"></span>`
        : `<span class="online-user-avatar" aria-hidden="true">${initials}</span>`;
      const secKey = String(u.section || u.tool || 'workspace');
      const activityLabel = escapeHtml(PRESENCE_SECTION_LABELS[secKey] || PRESENCE_SECTION_LABELS[u.tool] || 'Active Workspace');
      const meBadge = isMe ? '<span class="online-user-you-tag">You</span>' : '';
      const idleSec = isMe ? Math.max(0, Math.floor((Date.now() - lastUserActivityAt) / 1000)) : Math.max(0, Number(u.idleSec || 0));
      const idleClass = idleSec >= 90 ? 'is-idle' : '';
      const idleBadge = `<span class="online-user-idle-tag ${idleClass}">${escapeHtml(formatPresenceIdleLabel(idleSec))}</span>`;
      const chevronHtml = isProfileLinkable
        ? '<span class="online-user-chevron" aria-hidden="true">&#8250;</span>'
        : '';
      return `<div class="online-user-row${isProfileLinkable ? ' is-clickable' : ''}" role="listitem"${isProfileLinkable ? ` data-online-user-id="${escapeHtml(targetUserId)}" data-online-is-me="${isMe ? '1' : '0'}" data-online-user-name="${displayName}" title="Click or right-click to view profile"` : ''}>
        ${avatarHtml}
        <div class="online-user-info">
          <div class="online-user-name-line">
            <span class="online-user-name">${displayName}</span>
            ${meBadge}
            <span class="online-user-role ${roleClass}">${roleLabel}</span>
            ${idleBadge}
          </div>
          <span class="online-user-location"><span class="online-user-live-dot" aria-hidden="true"></span>${activityLabel}</span>
        </div>
        ${chevronHtml}
      </div>`;
    }).join('');
  }

  let onlineCtxTarget = null;

  function closeOnlineUserContextMenu() {
    const menu = $('online-user-context-menu');
    if (menu) menu.hidden = true;
    onlineCtxTarget = null;
  }

  function closeOnlinePopoverIfOpen() {
    const pop = $('online-popover');
    if (pop && !pop.hidden) pop.hidden = true;
    const btn = $('top-online-badge');
    if (btn) btn.setAttribute?.('aria-expanded', 'false');
  }

  function openOnlineProfileTarget(userId, isMe) {
    closeOnlineUserContextMenu();
    closeOnlinePopoverIfOpen();
    if (!userId) return;
    if (isMe) {
      globalThis.JPWorkspaceRouter?.routeTo?.('chat', 'profile');
    } else {
      globalThis.JPAuth?.openTeammateProfile?.(userId);
    }
  }

  function bindOnlineUserProfileInteractions(listEl) {
    if (!listEl || listEl.dataset?.profileWired === '1') return;
    if (listEl.dataset) listEl.dataset.profileWired = '1';

    listEl.addEventListener('click', e => {
      const btn = e.target?.closest?.('[data-online-view-profile]');
      if (btn) {
        e.stopPropagation?.();
        const uid = btn.dataset?.onlineViewProfile || btn.getAttribute?.('data-online-view-profile') || '';
        const isMe = (btn.dataset?.onlineIsMe || btn.getAttribute?.('data-online-is-me')) === '1';
        openOnlineProfileTarget(uid, isMe);
        return;
      }
      const row = e.target?.closest?.('.online-user-row[data-online-user-id]');
      if (row) {
        const uid = row.dataset?.onlineUserId || row.getAttribute?.('data-online-user-id') || '';
        const isMe = (row.dataset?.onlineIsMe || row.getAttribute?.('data-online-is-me')) === '1';
        openOnlineProfileTarget(uid, isMe);
      }
    });

    listEl.addEventListener('contextmenu', e => {
      const row = e.target?.closest?.('.online-user-row[data-online-user-id]');
      if (!row) return;
      e.preventDefault();
      const uid = row.dataset?.onlineUserId || row.getAttribute?.('data-online-user-id') || '';
      const isMe = (row.dataset?.onlineIsMe || row.getAttribute?.('data-online-is-me')) === '1';
      const name = row.dataset?.onlineUserName || row.getAttribute?.('data-online-user-name') || 'Teammate';
      if (!uid) return;
      const menu = $('online-user-context-menu');
      if (!menu) return;
      onlineCtxTarget = { uid, isMe };
      if ($('online-context-menu-header')) $('online-context-menu-header').textContent = name;
      if ($('online-context-view-profile')) {
        $('online-context-view-profile').textContent = isMe ? 'Open My Profile & Stats' : 'View Profile & Stats';
      }
      menu.hidden = false;
      const vw = globalThis.innerWidth || 1280;
      const vh = globalThis.innerHeight || 720;
      const x = Math.min(Math.max(8, Number(e.clientX || 0)), Math.max(8, vw - 220));
      const y = Math.min(Math.max(8, Number(e.clientY || 0)), Math.max(8, vh - 100));
      menu.style.left = `${x}px`;
      menu.style.top = `${y}px`;
    });
  }

  if (typeof document !== 'undefined') {
    $('online-context-view-profile')?.addEventListener('click', () => {
      if (onlineCtxTarget) openOnlineProfileTarget(onlineCtxTarget.uid, onlineCtxTarget.isMe);
    });
    document.addEventListener('click', e => {
      const menu = $('online-user-context-menu');
      if (menu && !menu.hidden && !menu.contains(e.target)) {
        closeOnlineUserContextMenu();
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeOnlineUserContextMenu();
    });
  }

  function handleDeployVersion(data) {
    const ver = typeof data?.deployVersion === 'string' ? data.deployVersion.trim() : '';
    if (!ver) return;
    if (!initialDeployVersion) {
      initialDeployVersion = ver;
      return;
    }
    if (ver !== initialDeployVersion && !reloadScheduled) {
      reloadScheduled = true;
      stopped = true;
      const toast = $('pif-transfer-toast');
      if (toast) {
        toast.textContent = 'New workspace update is live. Auto-refreshing...';
        toast.classList?.add?.('is-visible');
      }
      setTimeout(() => {
        try {
          globalThis.location?.reload?.();
        } catch { }
      }, 2500);
    }
  }

  function paint(data) {
    snapshot = data;
    handleDeployVersion(data);
    if ($('usage-online')) $('usage-online').textContent = number(data.onlineNow);
    if ($('top-online-count')) $('top-online-count').textContent = number(data.onlineNow) + ' Online';
    if ($('online-popover-badge')) {
      const countNum = Number.isSafeInteger(data.onlineNow) && data.onlineNow >= 0 ? data.onlineNow : (Array.isArray(data.onlineUsers) ? data.onlineUsers.length : 0);
      $('online-popover-badge').textContent = `${countNum} active`;
    }
    if ($('usage-total')) $('usage-total').textContent = number(data.totalUses);
    for (const tool of tools) {
      if ($('online-' + tool)) $('online-' + tool).textContent = number(data.tools?.[tool]?.online);
      if ($('uses-' + tool)) $('uses-' + tool).textContent = number(data.tools?.[tool]?.uses);
    }
    if ($('tool-online')) $('tool-online').textContent = currentTool ? number(data.tools?.[currentTool]?.online) : '-';
    if ($('tool-uses')) $('tool-uses').textContent = currentTool ? number(data.tools?.[currentTool]?.uses) : '-';
    renderOnlineUsersInto($('online-users-list'), data.onlineUsers);
    renderOnlineUsersInto($('usage-online-users-list'), data.onlineUsers);
    bindOnlineUserProfileInteractions($('online-users-list'));
    bindOnlineUserProfileInteractions($('usage-online-users-list'));
    globalThis.JPAuth?.onPresenceSnapshot?.(data);
    if (data && data.noteCounts && typeof applyTeamNoteCounts === 'function') {
      applyTeamNoteCounts(data.noteCounts);
    }
  }

  async function request(body) {
    const { ok, data } = await JPApiClient.apiRequest('/api/usage', {
      method: body ? 'POST' : 'GET',
      body,
      cache: 'no-store',
      timeoutMs: 10000,
    });
    if (!ok) {
      if (data.configured === false) status('Usage counter is not connected.');
      else status('Live counts unavailable.');
      return null;
    }
    if (!data.configured || !data.tools) throw Error('stats');
    paint(data);
    return data;
  }
  let lastPresenceClientId = clientId;
  function getPresenceClientId() {
    const uid = globalThis.JPAuth?.getState?.()?.user?.id;
    let nextId = clientId;
    if (uid) {
      const cleaned = 'usr_' + String(uid).replace(/[^a-zA-Z0-9_-]/g, '');
      if (cleaned.length >= 16 && cleaned.length <= 80) nextId = cleaned;
      else {
        const padded = (cleaned + '_' + clientId).slice(0, 64);
        if (padded.length >= 16) nextId = padded;
      }
    }
    if (nextId !== lastPresenceClientId && available && !stopped) {
      const staleId = lastPresenceClientId;
      lastPresenceClientId = nextId;
      JPApiClient.apiRequest('/api/usage', {
        method: 'POST',
        body: { action: 'leave', tool: 'workspace', clientId: staleId, tabId },
        keepalive: true,
      }).catch(() => { });
    } else {
      lastPresenceClientId = nextId;
    }
    return nextId;
  }

  function payload(action, tool) {
    const base = { action, tool: tool || 'workspace', clientId: getPresenceClientId(), tabId };
    if (action === 'heartbeat') {
      const authUser = globalThis.JPAuth?.getState?.()?.user || globalThis.JPAuth?.getState?.()?.sessionHint;
      if (authUser && (authUser.nickname || authUser.displayName || authUser.email)) {
        base.userName = String(authUser.nickname || authUser.displayName || authUser.email).trim().slice(0, 48);
        base.userRole = authUser.role === 'admin' ? 'admin' : 'agent';
        if (authUser.avatarKey && /^[a-z0-9_-]{2,24}$/i.test(authUser.avatarKey)) {
          base.userAvatar = String(authUser.avatarKey).toLowerCase();
        }
      }
      const activeSec = typeof currentSection === 'string' && /^[a-z0-9_-]{2,32}$/.test(currentSection)
        ? currentSection
        : (tool || 'workspace');
      base.section = activeSec;
      base.idleSec = Math.max(0, Math.floor((Date.now() - lastUserActivityAt) / 1000));
    }
    return base;
  }

  async function tick() {
    if (!available || stopped) return;
    if (busy) { again = true; return; }
    busy = true;
    try {
      if (queue.length) {
        const result = await request(queue[0]);
        if (result) {
          queue.shift();
          if (queue.length) again = true;
        }
      }
      const auth = globalThis.JPAuth;
      const authEnforced = Boolean(auth && typeof auth.isAuthEnforced === 'function' && auth.isAuthEnforced());
      if (!authEnforced || auth?.isAuthenticated?.()) {
        await request(payload('heartbeat', currentTool || 'workspace'));
      } else {
        await request(null);
      }
    } catch {
      status('Live counts unavailable. Tools functional.');
    } finally {
      busy = false;
      if (again) { again = false; tick(); }
    }
  }

  function leave() {
    if (!available) return;
    const payloadObj = payload('leave', currentTool || 'workspace');
    const body = JSON.stringify(payloadObj);
    try {
      if (navigator.sendBeacon) navigator.sendBeacon('/api/usage', new Blob([body], { type: 'application/json' }));
      else JPApiClient.apiRequest('/api/usage', { method: 'POST', body: payloadObj, keepalive: true }).catch(() => { });
    } catch { }
  }

  async function fingerprint(text) {
    if (globalThis.crypto?.subtle && globalThis.TextEncoder) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
      return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
    }
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return String(hash >>> 0) + ':' + text.length;
  }

  const authSeen = new Map();
  const PHONE_TRACK_TOOLS = new Set(['payroll-deposits', 'epic-notes', 'five9-mini-note']);
  const BANK_TRACK_TOOLS = new Set(['bank-lookup', 'bank-directory', 'brand-directory', 'military-phonetics', 'us-address-guide', 'state-lookup', 'agent-drill', 'grammar-checker']);

  async function forwardAuthUsageEvent(eventType, toolKey, text = '', noteId = null, fixedEventId = null) {
    if (!available || !globalThis.JPAuth?.trackEvent) return;
    if (!/^[a-z0-9-]{2,48}$/.test(String(toolKey || ''))) return;
    const now = Date.now();
    let dedupeKey = `${eventType}:${toolKey}:${noteId || ''}`;
    if (text) {
      try {
        dedupeKey += ':' + await fingerprint(text);
      } catch {
        dedupeKey += ':raw';
      }
    }
    if (authSeen.has(dedupeKey) && now - authSeen.get(dedupeKey) < 15000) return;
    authSeen.set(dedupeKey, now);
    if (authSeen.size > 200) authSeen.delete(authSeen.keys().next().value);

    const desk = PHONE_TRACK_TOOLS.has(toolKey)
      ? 'phone'
      : BANK_TRACK_TOOLS.has(toolKey)
        ? 'bank'
        : 'chat';
    globalThis.JPAuth.trackEvent({
      eventType,
      desk,
      toolKey,
      noteId,
      eventId: fixedEventId || uuid(),
    });
  }

  const CHAT_PAYOFF_PRESENCE_TOOLS = new Set([
    'pay-off', 'pending-pif', 'loan-transfer', 'loan-origination', 'rescind', 'ach-reinstatement', 'top-up', 'follow-up', 'skip-payment', 'take-payment', 'reschedule-payment',
  ]);
  const TRACKABLE_TOOLS = new Set([
    'chat-formatter', 'chat-ai-summary', 'chat-transcript-to-note', 'pif-quote', 'pay-off', 'pending-pif',
    'payroll-deposits', 'bank-lookup', 'bank-directory', 'brand-directory', 'grammar-checker',
    'reply-copilot', 'companion-note-sample', 'scratchpad-epic-note', 'military-phonetics',
    'address-guide', 'us-address-guide', 'state-lookup', 'agent-drill', 'phone-scripts', 'custom-notes',
    'five9-worksheet', 'epic-notes', 'skip-payment', 'take-payment', 'reschedule-payment',
    'ach-reinstatement', 'rescind', 'rescind-payment', 'loan-transfer', 'loan-transfers',
    'loan-origination', 'loan-originations', 'top-up', 'follow-up', 'companion-script',
    'custom-scripts-drawer',
  ]);
  const TRACKABLE_SECTIONS = new Set([
    'home', 'about', 'bank', 'bank-directory', 'formatter', 'grammar', 'phonetics', 'address-guide',
    'state-lookup', 'drill', 'testimonials', 'notes', 'faqs', 'scripts', 'custom-notes', 'payoff',
    'quote', 'brands', 'payroll', 'worksheet', 'updates', 'profile', 'admin',
  ]);
  const viewedSectionsThisTab = new Set();

  globalThis.JPUsage = {
    setTool(tool) {
      const normalized = CHAT_PAYOFF_PRESENCE_TOOLS.has(tool) ? 'pay-off' : tool;
      const next = tools.includes(normalized) ? normalized : null;
      currentTool = next;
      if ($('tool-activity')) $('tool-activity').hidden = !currentTool;
      if (snapshot) paint(snapshot);
      if (available) tick();
    },
    refresh() {
      if (available) tick();
    },
    getSnapshot() {
      return snapshot;
    },
    recordHumanVisit() {
      if (!available || typeof globalThis.fetch !== 'function') return;
      try {
        if (sessionStorage.getItem('jp-workspace.visit-sent.v1') === '1') return;
        sessionStorage.setItem('jp-workspace.visit-sent.v1', '1');
      } catch { }
      JPApiClient.apiRequest('/api/usage', {
        method: 'POST',
        body: {
          action: 'visit',
          clientId: getPresenceClientId(),
          tabId,
          engaged: true,
          registered: Boolean(globalThis.JPAuth?.isAuthenticated?.()),
        },
      }).catch(() => { });
    },
    trackPageView(section) {
      const cleanSec = String(section || '').trim().toLowerCase();
      if (!TRACKABLE_SECTIONS.has(cleanSec) || viewedSectionsThisTab.has(cleanSec)) return;
      viewedSectionsThisTab.add(cleanSec);
      if (!available) return;
      const event = {
        action: 'page-view',
        section: cleanSec,
        clientId: getPresenceClientId(),
        tabId,
        eventId: uuid(),
      };
      queue.push(event);
      if (queue.length > 20) queue.shift();
      tick();
    },
    async trackCopy(tool, text) {
      const dedupeText = String(text || tool || '').trim();
      forwardAuthUsageEvent('tool_use', tool, dedupeText);
      globalThis.JPShiftScratchpad?.recordToolAction?.(tool);
      if (!available || !TRACKABLE_TOOLS.has(tool) || !dedupeText) return;
      let signature;
      try { signature = await fingerprint(dedupeText); } catch { return; }
      const key = tool + ':' + signature, now = Date.now();
      if (seen.has(key) && now - seen.get(key) < 300000) return;
      seen.set(key, now);
      if (seen.size > 200) seen.delete(seen.keys().next().value);
      const event = { ...payload('use', tool), eventId: uuid() };
      queue.push(event);
      if (queue.length > 20) queue.shift();
      tick();
    },
    async trackNoteCopy(noteId, text) {
      if (!VALID_NOTE_ID_RE.test(String(noteId || '')) || !text) return;
      forwardAuthUsageEvent('note_use', 'epic-notes', text, noteId);
      globalThis.JPShiftScratchpad?.recordNoteAction?.(noteId);
      if (!available) return;
      let signature;
      try { signature = await fingerprint(text); } catch { return; }
      const key = 'note:' + noteId + ':' + signature, now = Date.now();
      if (seen.has(key) && now - seen.get(key) < 300000) return;
      seen.set(key, now);
      if (seen.size > 200) seen.delete(seen.keys().next().value);
      const event = { action: 'note-use', noteId, clientId, tabId, eventId: uuid() };
      queue.push(event);
      if (queue.length > 20) queue.shift();
      tick();
    }
  };

  if (!available) {
    status('Live counters active on hosted deployment.');
    return;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      tick();
      if (globalThis.JPAuth?.isAuthenticated?.()) {
        globalThis.JPAuth?.loadUpdates?.();
      }
    }
  });
  window.addEventListener('pagehide', () => { leave(); stopped = true; });
  window.addEventListener('pageshow', () => { stopped = false; tick(); });
  setInterval(tick, 30000);
  tick();

  // Record 1 verified human visit per session (requires visible tab + interaction or 2.5s dwell)
  (function scheduleHumanVisitBeacon() {
    let sent = false;
    try {
      if (sessionStorage.getItem('jp-workspace.visit-sent.v1') === '1') return;
    } catch { }
    let dwellTimer = null;
    function fire() {
      if (sent) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      sent = true;
      if (dwellTimer) clearTimeout(dwellTimer);
      for (const evt of ['pointerdown', 'keydown', 'scroll', 'click']) {
        window.removeEventListener(evt, fire);
      }
      globalThis.JPUsage?.recordHumanVisit?.();
    }
    for (const evt of ['pointerdown', 'keydown', 'scroll', 'click']) {
      window.addEventListener(evt, fire, { passive: true, once: true });
    }
    dwellTimer = setTimeout(fire, 2500);
    if (typeof dwellTimer?.unref === 'function') dwellTimer.unref();
  })();
})();

// --- 9B. FIVE9 WORKSHEET (PHONE DESK) ---
// Mirrors the Five9 "Customer Greeting" worksheet step. PII policy: only the
// agent name is persisted; customer first name and verification state live in
// the DOM only and are cleared by Finish. SSN/email/phone values are never typed.
const FIVE9_WORKSHEET_STEP = Object.freeze({ index: 1, total: 107, title: 'Customer Greeting' });
const FIVE9_WORKSHEET_ACTIONS = Object.freeze([
  { id: 'next', label: 'Next' },
  { id: 'no-ssn', label: 'I dont want to give my SSN' },
  { id: 'customer-faqs', label: "Customer FAQ's" },
  { id: 'fast-forward', label: 'Fast Forward' },
  { id: 'supervisor-request', label: 'Supervisor Request' },
  { id: 'tc-loan-origination', label: 'Terms & Conditions - Loan Origination / New Terms' },
  { id: 'tc-loan-transfers', label: 'Terms & Conditions - Loan Transfers' },
  { id: 'tc-top-ups', label: "Terms & Conditions - Top Up's" },
  { id: 'tc-auto-fund', label: 'Terms & Conditions - Auto Fund' },
  { id: 'voicemail', label: 'Voicemail' },
  { id: 'wire-transfer', label: 'Wire Transfer' }
].map(Object.freeze));
const FIVE9_WORKSHEET_STEPS = Object.freeze([
  {
    step: 1,
    counter: '(1/107)',
    title: 'Customer Greeting',
    radioName: 'ws-action',
    radioIdPrefix: 'ws-action-',
    actions: FIVE9_WORKSHEET_ACTIONS
  },
  {
    step: 2,
    counter: '(2/108)',
    title: 'Verification by Text',
    radioName: 'ws-step2-action',
    radioIdPrefix: 'ws-step2-action-',
    actions: Object.freeze([
      { id: 'next', label: 'Continue to Initial Loan Verification Questions' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' }
    ].map(Object.freeze))
  },
  {
    step: 3,
    counter: '(3/108)',
    title: 'Initial Loan Verification Questions',
    radioName: 'ws-step3-action',
    radioIdPrefix: 'ws-step3-action-',
    actions: Object.freeze([
      { id: 'yes-q1-military', label: 'If "YES" to Question 1 (military status)' },
      { id: 'yes-q2-q3', label: 'If "YES" to Questions 2 or 3' },
      { id: 'no-to-all', label: 'If "NO" to ALL' },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'customer-faqs', label: 'Customer FAQs' }
    ].map(Object.freeze))
  },
  {
    step: 4,
    counter: '(4/108)',
    title: 'Bank Account Verification',
    radioName: 'ws-step4-action',
    radioIdPrefix: 'ws-step4-action-',
    actions: Object.freeze([
      { id: 'account-correct', label: 'Account is Correct - Continue' },
      { id: 'account-incorrect', label: 'Account is Incorrect' },
      { id: 'no-account', label: 'No Account' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 5,
    counter: '(5/108)',
    title: 'Direct Deposits',
    radioName: 'ws-step5-action',
    radioIdPrefix: 'ws-step5-action-',
    actions: Object.freeze([
      { id: 'dd-yes', label: 'Yes' },
      { id: 'dd-no', label: 'No' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'store-40-lv', label: 'Store 40 - Light Verify Process' },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 6,
    counter: '(6/108)',
    title: 'Online Banking',
    radioName: 'ws-step6-action',
    radioIdPrefix: 'ws-step6-action-',
    actions: Object.freeze([
      { id: 'yes-continue', label: 'Yes - Continue Verification Process' },
      { id: 'no-3way', label: 'No - 3 Way Call with Bank' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 7,
    counter: '(7/108)',
    title: 'Verify Employment',
    radioName: 'ws-step7-action',
    radioIdPrefix: 'ws-step7-action-',
    actions: Object.freeze([
      { id: 'matches-epic', label: 'Employer Info. matches EPIC' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 8,
    counter: '(8/108)',
    title: 'Internet Access',
    radioName: 'ws-step8-action',
    radioIdPrefix: 'ws-step8-action-',
    actions: Object.freeze([
      { id: 'yes-dl', label: 'Yes - Proceed to Decision Logic' },
      { id: 'no', label: 'No' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 9,
    counter: '(9/108)',
    title: 'DecisionLogic',
    radioName: 'ws-step9-action',
    radioIdPrefix: 'ws-step9-action-',
    actions: Object.freeze([
      { id: 'confirmed', label: 'Confirmed access to bank statement' },
      { id: 'unable', label: 'Unable to access Statement' },
      { id: 'email-issue', label: 'Issue with email' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 10,
    counter: '(10/108)',
    title: 'Banking Wrap-Up',
    radioName: 'ws-step10-action',
    radioIdPrefix: 'ws-step10-action-',
    actions: Object.freeze([
      { id: 'approved', label: 'Approved' },
      { id: 'denied', label: 'Denied' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 11,
    counter: '(11/108)',
    title: 'Approval',
    radioName: 'ws-step11-action',
    radioIdPrefix: 'ws-step11-action-',
    actions: Object.freeze([
      { id: 'approve-loan', label: 'Approve Loan' },
      { id: 'more-money', label: 'I Need More Money' },
      { id: 'reject-loan', label: 'Reject Loan' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'fast-forward', label: 'Fast Forward' },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 12,
    counter: '(12/108)',
    title: 'Terms & Conditions - Loan Origination / New Terms',
    radioName: 'ws-step12-action',
    radioIdPrefix: 'ws-step12-action-',
    actions: Object.freeze([
      { id: 'no-questions', label: 'No Questions - Continue' },
      { id: 'apr-high', label: 'APR is too High' },
      { id: 'decline-loan', label: 'Decline Loan' },
      { id: 'loan-rebuttal', label: 'Loan Rebuttal' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 16,
    counter: '(16/108)',
    title: 'Esignature',
    radioName: 'ws-step16-action',
    radioIdPrefix: 'ws-step16-action-',
    actions: Object.freeze([
      { id: 'signed', label: 'Loan Documents Signed' },
      { id: 'how-to-login', label: 'How to log in to sign docs' },
      { id: 'customer-faqs', label: "Customer FAQ's" },
      { id: 'close', label: 'Close' }
    ].map(Object.freeze))
  },
  {
    step: 17,
    counter: '(17/108)',
    title: 'Verify Signature',
    radioName: 'ws-step17-action',
    radioIdPrefix: 'ws-step17-action-',
    actions: Object.freeze([
      { id: 'ach-opted-in', label: 'Loan is ACH and opted in' },
      { id: 'sign-later', label: 'Customer will sign later' },
      { id: 'personal-check', label: 'Personal Check Payment' },
      { id: 'opted-out', label: 'Opted out' },
      { id: 'customer-faqs', label: "Customer FAQ's" }
    ].map(Object.freeze))
  },
  {
    step: 18,
    counter: '(18/108)',
    title: 'Closing',
    radioName: 'ws-step18-action',
    radioIdPrefix: 'ws-step18-action-',
    actions: Object.freeze([
      { id: 'customer-faqs', label: "Customer FAQ's" }
    ].map(Object.freeze))
  }
].map(Object.freeze));
const FIVE9_WS_AGENT_KEY = 'jp_workspace_five9_ws_agent_v1';
const FIVE9_WS_DISCLOSURE = 'please be advised that this call may be monitored or recorded for training purposes.';
const FIVE9_WS_VERIFY_IDS = ['ws-verify-name', 'ws-verify-email', 'ws-verify-phone', 'ws-verify-ssn'];
let worksheetMode = 'inbound';
let worksheetStep = 1;

function getWorksheetMode() {
  return worksheetMode;
}

function setWorksheetMode(mode) {
  worksheetMode = mode === 'outbound' ? 'outbound' : 'inbound';
  updateFive9Worksheet();
  return worksheetMode;
}

function getWorksheetStepConfig(stepNumber = worksheetStep) {
  return FIVE9_WORKSHEET_STEPS.find(s => s.step === stepNumber) || FIVE9_WORKSHEET_STEPS[0];
}

function getWorksheetStep() {
  return worksheetStep;
}

function setWorksheetStep(stepNumber) {
  const num = Number(stepNumber);
  worksheetStep = FIVE9_WORKSHEET_STEPS.some(s => s.step === num) ? num : 1;
  updateFive9Worksheet();
  return worksheetStep;
}

function stepBackWorksheet() {
  if (worksheetStep <= 1) {
    updateFive9Worksheet();
    return worksheetStep;
  }
  const idx = FIVE9_WORKSHEET_STEPS.findIndex(s => s.step === worksheetStep);
  const nextStep = idx > 0 ? FIVE9_WORKSHEET_STEPS[idx - 1].step : 1;
  setWorksheetStep(nextStep);
  const cfg = getWorksheetStepConfig(nextStep);
  setWorksheetStatus(`Returned to ${cfg.counter} ${cfg.title}.`);
  return nextStep;
}

function worksheetValue(value, placeholder) {
  const v = String(value ?? '').trim();
  return v ? { text: v, missing: false } : { text: placeholder, missing: true };
}

function makeWorksheetVbtConfirmHtml({ firstName } = {}) {
  const r = worksheetValue(firstName, '(Mr/Mrs Customers Name)');
  return `\u201CThank you for confirming the pin number <strong class="ws-var${r.missing ? ' ws-var--missing' : ''}">${escapeHtml(r.text)}</strong>\u201D`;
}

function makeWorksheetBankVerifyHtml({ bankName } = {}) {
  const r = worksheetValue(bankName, '(Bank Name)');
  return `\u201CI show that your account is with <strong class="ws-var${r.missing ? ' ws-var--missing' : ''}">${escapeHtml(r.text)}</strong>, is this correct?\u201D`;
}

function makeWorksheetGreeting({ mode = worksheetMode, agentName, company, firstName } = {}) {
  if (mode === 'outbound') {
    const a = worksheetValue(agentName, '(Agent Name)').text;
    const c = worksheetValue(company, '(Company Name)').text;
    const f = worksheetValue(firstName, '(First Name)').text;
    return `Hi, this is ${a} with ${c}, ${FIVE9_WS_DISCLOSURE} May I speak with ${f}?`;
  }
  const c = worksheetValue(company, '(brand name)').text;
  const a = worksheetValue(agentName, "(Agent's Phone Name)").text;
  return `Thank you for calling ${c}, ${FIVE9_WS_DISCLOSURE} This is ${a}. How are you doing today?`;
}

function makeWorksheetGreetingHtml({ mode = worksheetMode, agentName, company, firstName } = {}) {
  const v = (value, placeholder) => {
    const r = worksheetValue(value, placeholder);
    return `<strong class="ws-var${r.missing ? ' ws-var--missing' : ''}">${escapeHtml(r.text)}</strong>`;
  };
  const disclosureHtml = `<strong class="ws-compliance"><span class="sr-only">Required disclosure: </span>${FIVE9_WS_DISCLOSURE}</strong>`;
  if (mode === 'outbound') {
    return `\u201CHi, this is ${v(agentName, '(Agent Name)')} with ${v(company, '(Company Name)')}, ` +
      `${disclosureHtml} May I speak with ${v(firstName, '(First Name)')}?\u201D`;
  }
  return `\u201CThank you for calling ${v(company, '(brand name)')}, ${disclosureHtml} ` +
    `This is ${v(agentName, "(Agent's Phone Name)")}. How are you doing today?\u201D`;
}

function getWorksheetValues() {
  return {
    mode: worksheetMode,
    agentName: $('ws-agent-name')?.value || '',
    company: $('ws-brand')?.value || '',
    firstName: $('ws-first-name')?.value || '',
    bankName: $('ws-bank-name')?.value || ''
  };
}

function getCheckedWorksheetAction(stepNumber = worksheetStep) {
  const cfg = getWorksheetStepConfig(stepNumber);
  const checked = document.querySelector?.(`input[name="${cfg.radioName}"]:checked`);
  if (checked && cfg.actions.some(a => a.id === checked.value)) return checked.value;
  const matched = cfg.actions.find(a => $(`${cfg.radioIdPrefix}${a.id}`)?.checked);
  return matched ? matched.id : '';
}

function setWorksheetStatus(message) {
  if ($('ws-status')) $('ws-status').textContent = message;
  return message;
}

function updateFive9Worksheet() {
  const isInbound = worksheetMode !== 'outbound';
  const cfg = getWorksheetStepConfig(worksheetStep);
  if ($('ws-mode-inbound')) {
    $('ws-mode-inbound').classList.toggle('active', isInbound);
    $('ws-mode-inbound').setAttribute('aria-pressed', isInbound ? 'true' : 'false');
  }
  if ($('ws-mode-outbound')) {
    $('ws-mode-outbound').classList.toggle('active', !isInbound);
    $('ws-mode-outbound').setAttribute('aria-pressed', !isInbound ? 'true' : 'false');
  }
  if ($('ws-first-name-field')) $('ws-first-name-field').hidden = !((worksheetStep === 1 && !isInbound) || worksheetStep === 2);
  if ($('ws-bank-name-field')) $('ws-bank-name-field').hidden = worksheetStep !== 4;
  if ($('ws-step-counter')) $('ws-step-counter').textContent = cfg.counter;
  if ($('ws-step-title')) $('ws-step-title').textContent = cfg.title;

  FIVE9_WORKSHEET_STEPS.forEach(s => {
    const active = s.step === worksheetStep;
    const panel = $(`ws-step-${s.step}-panel`);
    if (panel) panel.hidden = !active;
    const tab = $(`ws-step-tab-${s.step}`);
    if (tab) {
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    }
  });

  if ($('ws-cue')) $('ws-cue').textContent = isInbound ? '(wait for customer concerns)' : 'Once customer is on the line:';
  if ($('ws-outbound-rapport')) $('ws-outbound-rapport').hidden = isInbound;
  if ($('ws-verify-legend')) {
    $('ws-verify-legend').textContent = isInbound
      ? 'Alright, \u201CFor security reasons I need to verify your identity first.\u201D'
      : '\u201CFor security reasons I need to verify your identity.\u201D';
  }

  const values = getWorksheetValues();
  if ($('ws-campaign-label')) {
    $('ws-campaign-label').textContent = `Worksheet : ${values.brand || payoffBrands[0]} (${isInbound ? 'Inbound' : 'Outbound'})`;
  }
  if ($('ws-greeting-line')) $('ws-greeting-line').innerHTML = makeWorksheetGreetingHtml(values);
  if ($('ws-vbt-confirm-line')) $('ws-vbt-confirm-line').innerHTML = makeWorksheetVbtConfirmHtml(values);
  if ($('ws-bank-verify-line')) $('ws-bank-verify-line').innerHTML = makeWorksheetBankVerifyHtml(values);
  const verified = FIVE9_WS_VERIFY_IDS.filter(id => $(id)?.checked).length;
  if ($('ws-verify-progress')) {
    $('ws-verify-progress').textContent = `${verified}/${FIVE9_WS_VERIFY_IDS.length} verified`;
  }
  if ($('ws-back')) $('ws-back').disabled = worksheetStep <= 1;
  const stepIdx = FIVE9_WORKSHEET_STEPS.findIndex(s => s.step === worksheetStep);
  const hasNextStep = stepIdx >= 0 && stepIdx < FIVE9_WORKSHEET_STEPS.length - 1;
  const hasAction = Boolean(getCheckedWorksheetAction(worksheetStep));
  if ($('ws-next')) $('ws-next').disabled = !(hasAction || hasNextStep);
  if ($('ws-agent-name')) {
    try { localStorage.setItem(FIVE9_WS_AGENT_KEY, values.agentName.trim()); } catch { }
  }
  return { ...values, verified, step: worksheetStep };
}

function handleWorksheetAction(id) {
  const cfg = getWorksheetStepConfig(worksheetStep);
  const action = cfg.actions.find(a => a.id === id);
  if (!action) return setWorksheetStatus('Choose a next action first.');
  if (id === 'customer-faqs') {
    setWorksheetStatus('Opened Customer FAQs.');
    routeTo('phone', 'faqs');
    return 'Opened Customer FAQs.';
  }
  if (id === 'close') {
    resetFive9Worksheet();
    return setWorksheetStatus('Worksheet closed and reset.');
  }
  if (worksheetStep === 1 && id === 'next') {
    if (!getCheckedWorksheetAction(2) && $('ws-step2-action-next')) {
      $('ws-step2-action-next').checked = true;
    }
    setWorksheetStep(2);
    return setWorksheetStatus('Advanced to (2/108) Verification by Text.');
  }
  if (worksheetStep === 2 && id === 'next') {
    setWorksheetStep(3);
    return setWorksheetStatus('Advanced to (3/108) Initial Loan Verification Questions.');
  }
  if (worksheetStep === 3 && id === 'no-to-all') {
    setWorksheetStep(4);
    return setWorksheetStatus('Advanced to (4/108) Bank Account Verification.');
  }
  if (worksheetStep === 4 && id === 'account-correct') {
    setWorksheetStep(5);
    return setWorksheetStatus('Advanced to (5/108) Direct Deposits.');
  }
  if (worksheetStep === 5 && id === 'dd-yes') {
    setWorksheetStep(6);
    return setWorksheetStatus('Advanced to (6/108) Online Banking.');
  }
  if (worksheetStep === 6 && id === 'yes-continue') {
    setWorksheetStep(7);
    return setWorksheetStatus('Advanced to (7/108) Verify Employment.');
  }
  if (worksheetStep === 7 && id === 'matches-epic') {
    setWorksheetStep(8);
    return setWorksheetStatus('Advanced to (8/108) Internet Access.');
  }
  if (worksheetStep === 8 && id === 'yes-dl') {
    setWorksheetStep(9);
    return setWorksheetStatus('Advanced to (9/108) DecisionLogic.');
  }
  if (worksheetStep === 9 && id === 'confirmed') {
    setWorksheetStep(10);
    return setWorksheetStatus('Advanced to (10/108) Banking Wrap-Up.');
  }
  if (worksheetStep === 10 && id === 'approved') {
    setWorksheetStep(11);
    return setWorksheetStatus('Advanced to (11/108) Approval.');
  }
  if (worksheetStep === 11 && id === 'approve-loan') {
    setWorksheetStep(12);
    return setWorksheetStatus('Advanced to (12/108) Terms & Conditions - Loan Origination / New Terms.');
  }
  if (worksheetStep === 12 && id === 'no-questions') {
    setWorksheetStep(16);
    return setWorksheetStatus('Advanced to (16/108) Esignature.');
  }
  if (worksheetStep === 16 && id === 'signed') {
    setWorksheetStep(17);
    return setWorksheetStatus('Advanced to (17/108) Verify Signature.');
  }
  if (worksheetStep === 17 && id === 'ach-opted-in') {
    setWorksheetStep(18);
    return setWorksheetStatus('Advanced to (18/108) Closing.');
  }
  return setWorksheetStatus(`"${action.label}" step script not captured yet.`);
}

function resetFive9Worksheet() {
  worksheetStep = 1;
  if ($('ws-first-name')) $('ws-first-name').value = '';
  if ($('ws-bank-name')) $('ws-bank-name').value = '';
  FIVE9_WS_VERIFY_IDS.forEach(id => { if ($(id)) $(id).checked = false; });
  FIVE9_WORKSHEET_STEPS.forEach(s => {
    s.actions.forEach(a => {
      const radio = $(`${s.radioIdPrefix}${a.id}`);
      if (radio) radio.checked = false;
    });
  });
  updateFive9Worksheet();
  return setWorksheetStatus('Worksheet reset.');
}

function initFive9Worksheet() {
  const brandSelect = $('ws-brand');
  if (brandSelect && !brandSelect.options?.length) {
    JPBrands.populateBrandSelect(brandSelect, phoneBrandState.get());
  } else if (brandSelect) {
    brandSelect.value = phoneBrandState.get();
  }
  const agentInput = $('ws-agent-name');
  if (agentInput) {
    try { agentInput.value = localStorage.getItem(FIVE9_WS_AGENT_KEY) || ''; } catch { }
  }

  ['ws-agent-name', 'ws-first-name', 'ws-bank-name'].forEach(id => $(id)?.addEventListener?.('input', updateFive9Worksheet));
  if (brandSelect) {
    brandSelect.addEventListener?.('change', () => {
      if (brandSelect.value && brandSelect.value !== phoneBrandState.get()) {
        phoneBrandState.set(brandSelect.value);
      }
      updateFive9Worksheet();
    });
  }
  phoneBrandState.subscribe(resolved => {
    if (brandSelect && brandSelect.value !== resolved.name) {
      brandSelect.value = resolved.name;
      updateFive9Worksheet();
    }
  });
  FIVE9_WS_VERIFY_IDS.forEach(id => $(id)?.addEventListener?.('change', updateFive9Worksheet));
  FIVE9_WORKSHEET_STEPS.forEach(s => {
    if ($(`ws-step-tab-${s.step}`)) {
      $(`ws-step-tab-${s.step}`).onclick = () => {
        setWorksheetStep(s.step);
        setWorksheetStatus('');
      };
    }
    s.actions.forEach(a => {
      $(`${s.radioIdPrefix}${a.id}`)?.addEventListener?.('change', () => {
        setWorksheetStatus('');
        updateFive9Worksheet();
      });
    });
  });

  if ($('ws-mode-inbound')) $('ws-mode-inbound').onclick = () => setWorksheetMode('inbound');
  if ($('ws-mode-outbound')) $('ws-mode-outbound').onclick = () => setWorksheetMode('outbound');
  if ($('ws-back')) $('ws-back').onclick = () => stepBackWorksheet();
  if ($('ws-next')) {
    $('ws-next').onclick = () => {
      const checked = getCheckedWorksheetAction();
      if (checked) return handleWorksheetAction(checked);
      const idx = FIVE9_WORKSHEET_STEPS.findIndex(s => s.step === worksheetStep);
      if (idx >= 0 && idx < FIVE9_WORKSHEET_STEPS.length - 1) {
        const nextCfg = FIVE9_WORKSHEET_STEPS[idx + 1];
        setWorksheetStep(nextCfg.step);
        return setWorksheetStatus(`Advanced to ${nextCfg.counter} ${nextCfg.title}.`);
      }
      return setWorksheetStatus('Choose a next action first.');
    };
  }
  if ($('ws-finish')) $('ws-finish').onclick = () => resetFive9Worksheet();
  if ($('ws-copy-greeting')) {
    $('ws-copy-greeting').onclick = async () => {
      const text = makeWorksheetGreeting(getWorksheetValues());
      try {
        await navigator.clipboard.writeText(text);
        setWorksheetStatus('Greeting copied.');
      } catch {
        setWorksheetStatus('Copy failed. Select the greeting and press Ctrl+C.');
      }
    };
  }
  updateFive9Worksheet();
}

initFive9Worksheet();

// --- 10. PRIMARY WORKSPACE & DESK NAVIGATION ---
let currentDesk = 'phone';
let currentSection = 'notes';

try {
  const savedDesk = localStorage.getItem('jp_active_desk');
  if (savedDesk === 'phone' || savedDesk === 'chat') {
    currentDesk = savedDesk;
  }
} catch {
  // Graceful degradation when localStorage is unavailable
}

function setDesk(desk) {
  if (desk !== 'phone' && desk !== 'chat') return;
  currentDesk = desk;
  try {
    localStorage.setItem('jp_active_desk', desk);
  } catch { }

  const isPhone = desk === 'phone';
  if ($('desk-phone-btn')) {
    $('desk-phone-btn').classList.toggle('active', isPhone);
    $('desk-phone-btn').setAttribute('aria-pressed', isPhone ? 'true' : 'false');
  }
  if ($('desk-chat-btn')) {
    $('desk-chat-btn').classList.toggle('active', !isPhone);
    $('desk-chat-btn').setAttribute('aria-pressed', !isPhone ? 'true' : 'false');
  }

  if ($('status-current-desk')) {
    $('status-current-desk').textContent = isPhone ? 'Phone Desk' : 'Chat Desk';
  }

  const indicator = $('status-desk-indicator');
  if (indicator) {
    indicator.className = 'statusbar-item ' + (isPhone ? 'desk-phone-active' : 'desk-chat-active');
  }

  if ($('desk-mode-label')) {
    $('desk-mode-label').textContent = isPhone
      ? 'Phone Desk \u2022 Active Call Hub'
      : 'Chat Desk \u2022 Five9 Queue Hub';
  }

  if ($('subnav-phone')) $('subnav-phone').hidden = !isPhone;
  if ($('subnav-chat')) $('subnav-chat').hidden = isPhone;
}

function hasValidStoredAuthHint() {
  try {
    const prepaint = globalThis.JPPrepaint || (typeof window !== 'undefined' ? window.JPPrepaint : null);
    if (prepaint && typeof prepaint.hasValidAuthHint === 'function') {
      return Boolean(prepaint.hasValidAuthHint(
        typeof localStorage !== 'undefined' ? localStorage : null,
        typeof sessionStorage !== 'undefined' ? sessionStorage : null
      ));
    }
    if (typeof localStorage === 'undefined' || typeof localStorage.getItem !== 'function') return false;
    const rawHint = localStorage.getItem('jp-workspace.auth-hint.v1');
    if (!rawHint) return false;
    const parsedHint = JSON.parse(rawHint);
    if (!parsedHint) return false;
    if (parsedHint.browserSessionBound === true) {
      if (typeof sessionStorage === 'undefined' || typeof sessionStorage.getItem !== 'function') return false;
      return sessionStorage.getItem('jp-workspace.browser-session.v1') === 'active';
    }
    return Boolean(parsedHint);
  } catch {
    return false;
  }
}

function ensureAgentDrillLoaded() {
  if (globalThis.JPAgentDrill) {
    return Promise.resolve(globalThis.JPAgentDrill);
  }
  const loader = globalThis.JPLazyLoader;
  if (!loader || typeof loader.loadScript !== 'function') {
    return Promise.resolve(null);
  }
  return loader.loadScript('agent-drill.js')
    .then(() => {
      const pending = globalThis.__jpPendingDrillHydration;
      if (pending && typeof pending === 'object' && typeof globalThis.JPAgentDrill?.hydrateStats === 'function') {
        globalThis.__jpPendingDrillHydration = null;
        try {
          globalThis.JPAgentDrill.hydrateStats(pending.stats ?? null, pending.userId || '');
        } catch { }
      }
      return globalThis.JPAgentDrill || null;
    })
    .catch(() => null);
}

function showSection(section) {
  currentSection = section;
  const isHome = section === 'home';
  const isAbout = section === 'about';
  const isBank = section === 'bank';
  const isBankDir = section === 'bank-directory';
  const isLogin = section === 'login';
  const isProfile = section === 'profile';
  const isMemberProfile = section === 'member-profile';
  const isUpdates = section === 'updates';
  const isTestimonials = section === 'testimonials';
  const isAdmin = section === 'admin';
  const isNotes = section === 'notes';
  const isFaqs = section === 'faqs';
  const isScripts = section === 'scripts';
  const isCustomNotes = section === 'custom-notes';
  const isFormatter = section === 'formatter';
  const isPayoff = section === 'payoff' || section === 'quote';
  const isBrands = section === 'brands';
  const isPayroll = section === 'payroll';
  const isPhonetics = section === 'phonetics';
  const isAddressGuide = section === 'address-guide';
  const isStateLookup = section === 'state-lookup';
  const isDrill = section === 'drill';
  const isGrammar = section === 'grammar';
  const isWorksheet = section === 'worksheet';
  const isUsage = section === 'usage';

  // Toggle Section Views
  const hasStoredAuthHint = hasValidStoredAuthHint();
  const authApi = globalThis.JPAuth;
  const isSignedIn = Boolean(
    authApi?.isAuthenticated?.() ||
    (authApi?.isSessionPending?.() && (authApi?.getState?.()?.sessionHint || hasStoredAuthHint)) ||
    (!authApi && hasStoredAuthHint)
  );
  const suppressHomeForAuth = isHome && (
    Boolean(authApi?.isSessionPending?.() && (authApi?.getState?.()?.sessionHint || hasStoredAuthHint)) ||
    (!authApi && hasStoredAuthHint)
  );
  if ($('homeview')) $('homeview').hidden = !isHome || suppressHomeForAuth;
  globalThis.JPHomeShowcase?.syncShellMode?.({ section });
  if ($('aboutview')) $('aboutview').hidden = !isAbout;
  if ($('banks-tabs-bar')) $('banks-tabs-bar').hidden = !(isBank || isBankDir);
  if ($('banks-tab-routing')) {
    $('banks-tab-routing').classList?.toggle?.('active', isBank);
    $('banks-tab-routing').setAttribute?.('aria-selected', isBank ? 'true' : 'false');
  }
  if ($('banks-tab-directory')) {
    $('banks-tab-directory').classList?.toggle?.('active', isBankDir);
    $('banks-tab-directory').setAttribute?.('aria-selected', isBankDir ? 'true' : 'false');
  }
  if ($('bankview')) $('bankview').hidden = !isBank;
  if ($('view-bank-directory')) $('view-bank-directory').hidden = !isBankDir;
  if ($('authview')) $('authview').hidden = !isLogin;
  if ($('profileview')) $('profileview').hidden = !isProfile;
  if ($('memberprofileview')) $('memberprofileview').hidden = !isMemberProfile;
  if ($('updatesview')) $('updatesview').hidden = !isUpdates;
  if ($('testimonialsview')) $('testimonialsview').hidden = !isTestimonials;
  if ($('adminview')) $('adminview').hidden = !isAdmin;
  if ($('notesview')) $('notesview').hidden = !isNotes;
  if ($('faqview')) $('faqview').hidden = !isFaqs;
  if ($('scriptsview')) $('scriptsview').hidden = !isScripts;
  if ($('customnotesview')) $('customnotesview').hidden = !isCustomNotes;
  if ($('formatview')) $('formatview').hidden = !isFormatter;
  if ($('fmt-public-banner')) $('fmt-public-banner').hidden = !(isFormatter && !isSignedIn);
  if ($('payoffview')) $('payoffview').hidden = !isPayoff;
  if ($('brandsview')) {
    $('brandsview').hidden = !isBrands;
    if (isBrands && typeof renderBrandCards === 'function') renderBrandCards();
  }
  if ($('payrollview')) $('payrollview').hidden = !isPayroll;
  if ($('phoneticsview')) $('phoneticsview').hidden = !isPhonetics;
  if ($('addressguideview')) $('addressguideview').hidden = !isAddressGuide;
  if ($('statelookupview')) $('statelookupview').hidden = !isStateLookup;
  if ($('drillview')) $('drillview').hidden = !isDrill;
  if ($('grammarview')) $('grammarview').hidden = !isGrammar;
  if ($('worksheetview')) $('worksheetview').hidden = !isWorksheet;
  if ($('usage-panel')) $('usage-panel').hidden = !isUsage;

  // Toggle Sub-Navigation based on active desk and view
  if (isHome || isAbout || isBank || isBankDir || isBrands || isPayroll || isPhonetics || isAddressGuide || isStateLookup || isDrill || isGrammar || isLogin || isProfile || isMemberProfile || isUpdates || isTestimonials || isAdmin) {
    if ($('subnav-phone')) $('subnav-phone').hidden = true;
    if ($('subnav-chat')) $('subnav-chat').hidden = true;
    if ($('chat-session-bar')) $('chat-session-bar').hidden = true;
  } else {
    if ($('subnav-phone')) $('subnav-phone').hidden = currentDesk !== 'phone';
    if ($('subnav-chat')) $('subnav-chat').hidden = currentDesk !== 'chat';
    if ($('chat-session-bar')) $('chat-session-bar').hidden = currentDesk !== 'chat' || (isFormatter && !isSignedIn);
  }

  if (section === 'quote') {
    responseMode(false);
    if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = false;
  }
  if (section === 'payoff') {
    if (typeof activeChatScriptId !== 'undefined' && activeChatScriptId && activeChatScriptId !== 'payoff-pif' && typeof setChatActiveScript === 'function') {
      setChatActiveScript(activeChatScriptId);
    } else {
      responseMode(true);
      if ($('payoff-mode-switcher')) $('payoff-mode-switcher').hidden = false;
    }
  }

  // Sync Subnav Tab highlights
  if (isCustomNotes) {
    globalThis.JPWorkspaceCustomNotes?.maybeStartTour?.();
  }
  if (isGrammar) {
    globalThis.JPGrammarStudio?.syncAuthLock?.();
  }
  if (isFormatter) {
    globalThis.JPGrammarStudio?.syncFormatterTrial?.();
  }
  if (isBank) {
    globalThis.JPBankLookupSession?.syncGuestTrialBar?.();
  }
  globalThis.JPUsage?.trackPageView?.(section);
  const tabMap = {
    'tab-phone-notes': currentDesk === 'phone' && isNotes,
    'tab-phone-faqs': currentDesk === 'phone' && isFaqs,
    'tab-phone-scripts': currentDesk === 'phone' && isScripts,
    'tab-phone-custom': currentDesk === 'phone' && isCustomNotes,
    'tab-phone-brands': isBrands,
    'tab-phone-payroll': isPayroll,
    'tab-phone-worksheet': currentDesk === 'phone' && isWorksheet,
    'tab-chat-formatter': currentDesk === 'chat' && isFormatter,
    'tab-chat-payoff': currentDesk === 'chat' && (section === 'payoff' || section === 'quote'),
    'tab-chat-custom': currentDesk === 'chat' && isCustomNotes
  };
  for (const [id, active] of Object.entries(tabMap)) {
    if ($(id)) $(id).classList.toggle('active', active);
  }

  // Update Status Bar
  const toolTitles = {
    home: 'Overview',
    about: 'About JP',
    bank: 'Bank Lookup',
    'bank-directory': 'Bank Customer Service Directory',
    login: 'Sign In & Invite Registration',
    profile: 'My Profile & Stats',
    'member-profile': 'Teammate Profile & Stats',
    updates: 'Workspace Updates',
    testimonials: 'Team Testimonials',
    admin: 'Admin Control Center',
    notes: 'EPIC Notes',
    faqs: 'Customer FAQs',
    scripts: 'Phone Scripts',
    'custom-notes': 'Custom Scripts & Notes',
    formatter: 'Five9 Chat Formatter',
    payoff: 'Script/Canned Response & Epic Notes',
    quote: 'PIF Quote',
    brands: 'Brand Directory',
    payroll: 'Payroll Deposit Finder',
    phonetics: 'Military Phonetics',
    grammar: 'Grammar Checker',
    worksheet: 'Five9 Worksheet',
    usage: 'Workspace Activity'
  };
  if ($('status-current-tool')) {
    $('status-current-tool').textContent = toolTitles[section] || 'Tool';
  }
  const topbarTitles = {
    home: 'Overview',
    about: 'About JP',
    bank: 'Bank Lookup',
    'bank-directory': 'Bank Directory',
    login: 'Sign In',
    profile: 'My Profile',
    'member-profile': 'Teammate Profile',
    updates: 'Updates',
    testimonials: 'Testimonials',
    admin: 'Admin Control Center',
    notes: 'Phone Desk',
    faqs: 'Phone Desk',
    scripts: 'Phone Desk',
    'custom-notes': currentDesk === 'chat' ? 'Chat Desk' : 'Phone Desk',
    brands: 'Brand Directory',
    payroll: 'Payroll Deposit Finder',
    phonetics: 'Military Phonetics',
    grammar: 'Grammar Checker',
    worksheet: 'Phone Desk',
    formatter: 'Chat Desk',
    payoff: 'Chat Desk',
    quote: 'Chat Desk',
    usage: 'Workspace Activity',
  };
  const isPendingAuthRestore = isLogin && Boolean(
    authApi?.isSessionPending?.() && (authApi?.getState?.()?.sessionHint || hasStoredAuthHint)
  );
  if ($('topbar-section-title')) {
    $('topbar-section-title').textContent = isPendingAuthRestore
      ? 'Restoring Session'
      : (topbarTitles[section] || 'JP Workspace');
  }
  if (typeof document !== 'undefined') {
    if (!suppressHomeForAuth) {
      document.documentElement?.classList?.remove?.('jp-prepaint-hide-home');
    }
    if ((!isLogin && !suppressHomeForAuth) || !authApi?.isSessionPending?.()) {
      document.documentElement?.classList?.remove?.('jp-prepaint-auth-restoring');
    }
  }

  // Sync Presence
  const presenceKey = isFormatter ? 'chat-formatter' : isPayroll ? 'payroll-deposits' : isPayoff ? ($('pay-view')?.hidden ? 'pif-quote' : 'pay-off') : null;
  globalThis.JPUsage?.setTool(presenceKey);
}

const SIDEBAR_STORAGE_KEY = 'jp-workspace.sidebar.v1';

function setSidebarCollapsed(collapsed, { persist = true } = {}) {
  const isCollapsed = Boolean(collapsed);
  if (typeof document !== 'undefined' && document.documentElement?.dataset) {
    document.documentElement.dataset.sidebar = isCollapsed ? 'collapsed' : 'expanded';
  }
  const labelText = isCollapsed ? 'Expand sidebar' : 'Collapse sidebar';
  const btn = $('sidebar-collapse-btn');
  if (btn) {
    btn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
    btn.setAttribute('aria-label', labelText);
    btn.title = labelText;
  }
  if (persist) {
    try {
      globalThis.localStorage?.setItem(SIDEBAR_STORAGE_KEY, isCollapsed ? 'collapsed' : 'expanded');
    } catch { }
  }
}

function closeMobileSidebar() {
  const sidebar = $('workspace-sidebar');
  const backdrop = $('sidebar-backdrop');
  const openBtn = $('sidebar-mobile-open-btn');
  sidebar?.classList?.remove('is-mobile-open');
  if (backdrop) backdrop.hidden = true;
  openBtn?.setAttribute?.('aria-expanded', 'false');
}

function openMobileSidebar() {
  const sidebar = $('workspace-sidebar');
  const backdrop = $('sidebar-backdrop');
  const openBtn = $('sidebar-mobile-open-btn');
  sidebar?.classList?.add('is-mobile-open');
  if (backdrop) backdrop.hidden = false;
  openBtn?.setAttribute?.('aria-expanded', 'true');
}

try {
  const savedSidebarPref = globalThis.localStorage?.getItem(SIDEBAR_STORAGE_KEY);
  setSidebarCollapsed(savedSidebarPref === 'collapsed', { persist: false });
} catch {
  setSidebarCollapsed(false, { persist: false });
}

if ($('sidebar-collapse-btn')) {
  $('sidebar-collapse-btn').onclick = () => {
    const isCurrentlyCollapsed = typeof document !== 'undefined' && document.documentElement?.dataset?.sidebar === 'collapsed';
    setSidebarCollapsed(!isCurrentlyCollapsed);
  };
}
if ($('sidebar-mobile-open-btn')) {
  $('sidebar-mobile-open-btn').onclick = () => openMobileSidebar();
}
if ($('sidebar-mobile-close-btn')) {
  $('sidebar-mobile-close-btn').onclick = () => closeMobileSidebar();
}
if ($('sidebar-backdrop')) {
  $('sidebar-backdrop').onclick = () => closeMobileSidebar();
}

const SIDEBAR_GROUPS_STORAGE_KEY = 'jp-workspace.sidebar-groups.v1';

/**
 * Initialize collapsible sidebar accordion groups and subtle pointer-following glass sheen.
 */
function initSidebarGlassAndAccordions() {
  if (typeof document === 'undefined') return;
  let savedGroups = [];
  try {
    const raw = globalThis.localStorage?.getItem(SIDEBAR_GROUPS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      savedGroups = parsed.filter(item => typeof item === 'string' && item.trim());
    }
  } catch {
    savedGroups = [];
  }

  const collapsedSet = new Set(savedGroups);
  const toggles = Array.from(document.querySelectorAll?.('[data-sidebar-group-toggle]') || []);

  const syncGroupButton = btn => {
    const key = btn?.getAttribute?.('data-sidebar-group-toggle') || btn?.dataset?.sidebarGroupToggle || '';
    if (!key) return;
    const isCollapsed = collapsedSet.has(key);
    const group = btn.closest?.('.sidebar-group')
      || document.querySelector?.(`.sidebar-group[data-sidebar-group="${key}"]`)
      || null;
    group?.classList?.toggle?.('is-collapsed', isCollapsed);
    btn.setAttribute?.('aria-expanded', isCollapsed ? 'false' : 'true');
  };

  for (const btn of toggles) {
    syncGroupButton(btn);
    if (btn.dataset?.accordionBound === '1') continue;
    if (btn.dataset) btn.dataset.accordionBound = '1';
    btn.addEventListener?.('click', () => {
      const key = btn.getAttribute?.('data-sidebar-group-toggle') || btn.dataset?.sidebarGroupToggle || '';
      if (!key) return;
      if (collapsedSet.has(key)) {
        collapsedSet.delete(key);
      } else {
        collapsedSet.add(key);
      }
      syncGroupButton(btn);
      try {
        globalThis.localStorage?.setItem(
          SIDEBAR_GROUPS_STORAGE_KEY,
          JSON.stringify(Array.from(collapsedSet))
        );
      } catch { }
    });
  }

  const sidebar = $('workspace-sidebar');
  const reduceMotion = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  const coarsePointer = Boolean(globalThis.matchMedia?.('(pointer: coarse)')?.matches);
  if (
    sidebar
    && !reduceMotion
    && !coarsePointer
    && sidebar.dataset?.glassBound !== '1'
    && typeof sidebar.addEventListener === 'function'
  ) {
    if (sidebar.dataset) sidebar.dataset.glassBound = '1';
    let rafId = 0;
    let lastX = 0;
    let lastY = 0;
    const flushSheen = () => {
      rafId = 0;
      sidebar.style?.setProperty?.('--glass-x', `${lastX}px`);
      sidebar.style?.setProperty?.('--glass-y', `${lastY}px`);
      sidebar.style?.setProperty?.('--glass-active', '1');
    };
    sidebar.addEventListener('pointermove', ev => {
      const rect = sidebar.getBoundingClientRect?.();
      if (!rect) return;
      lastX = Math.round(ev.clientX - rect.left);
      lastY = Math.round(ev.clientY - rect.top);
      if (typeof globalThis.requestAnimationFrame === 'function') {
        if (!rafId) rafId = globalThis.requestAnimationFrame(flushSheen);
      } else {
        flushSheen();
      }
    });
    sidebar.addEventListener('pointerleave', () => {
      if (rafId && typeof globalThis.cancelAnimationFrame === 'function') {
        globalThis.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      sidebar.style?.setProperty?.('--glass-active', '0');
    });
  }
}

initSidebarGlassAndAccordions();

function routeTo(desk, section, pushHash = true) {
  closeMobileSidebar();
  const auth = globalThis.JPAuth;
  const authEnforced = Boolean(auth && typeof auth.isAuthEnforced === 'function' && auth.isAuthEnforced());
  if (authEnforced && !auth.canAccessSection(section)) {
    if (!auth.isAuthenticated()) {
      auth.setPendingRoute(desk, section);
      const deferHashPush = !pushHash && !auth.isSessionResolved?.();
      return routeTo(currentDesk, 'login', deferHashPush ? false : pushHash);
    }
    auth.showAccessNotice?.('Admin Control Center is restricted to the workspace administrator.');
    return routeTo(currentDesk, 'home', pushHash);
  }

  const activeDeskTimeout = auth?.getActiveDeskTimeout?.(desk, section);
  if (activeDeskTimeout) {
    auth.openDeskTimeoutModal?.(activeDeskTimeout, activeDeskTimeout.targetDesk || desk);
    if (!pushHash) {
      if (activeDeskTimeout.scope === 'chat') return routeTo('phone', 'notes', false);
      if (activeDeskTimeout.scope === 'phone') return routeTo('chat', 'payoff', false);
      return routeTo('chat', 'brands', false);
    }
    return;
  }

  if ($('desk-brands-btn')) {
    $('desk-brands-btn').classList.toggle('active', section === 'brands');
    $('desk-brands-btn').setAttribute('aria-pressed', section === 'brands' ? 'true' : 'false');
  }
  if ($('desk-payroll-btn')) {
    $('desk-payroll-btn').classList.toggle('active', section === 'payroll');
    $('desk-payroll-btn').setAttribute('aria-pressed', section === 'payroll' ? 'true' : 'false');
  }
  if ($('desk-bank-btn')) {
    const isBanksAny = section === 'bank' || section === 'bank-directory';
    $('desk-bank-btn').classList.toggle('active', isBanksAny);
    $('desk-bank-btn').setAttribute('aria-pressed', isBanksAny ? 'true' : 'false');
  }
  if ($('desk-bank-dir-btn')) {
    $('desk-bank-dir-btn').classList.toggle('active', section === 'bank-directory');
    $('desk-bank-dir-btn').setAttribute('aria-pressed', section === 'bank-directory' ? 'true' : 'false');
  }
  if ($('desk-phonetics-btn')) {
    $('desk-phonetics-btn').classList.toggle('active', section === 'phonetics');
    $('desk-phonetics-btn').setAttribute('aria-pressed', section === 'phonetics' ? 'true' : 'false');
  }
  if ($('desk-address-guide-btn')) {
    $('desk-address-guide-btn').classList.toggle('active', section === 'address-guide');
    $('desk-address-guide-btn').setAttribute('aria-pressed', section === 'address-guide' ? 'true' : 'false');
  }
  if ($('desk-state-lookup-btn')) {
    $('desk-state-lookup-btn').classList.toggle('active', section === 'state-lookup');
    $('desk-state-lookup-btn').setAttribute('aria-pressed', section === 'state-lookup' ? 'true' : 'false');
  }
  if ($('desk-drill-btn')) {
    $('desk-drill-btn').classList.toggle('active', section === 'drill');
    $('desk-drill-btn').setAttribute('aria-pressed', section === 'drill' ? 'true' : 'false');
  }
  if ($('desk-grammar-btn')) {
    $('desk-grammar-btn').classList.toggle('active', section === 'grammar');
    $('desk-grammar-btn').setAttribute('aria-pressed', section === 'grammar' ? 'true' : 'false');
  }
  if ($('desk-about-btn')) {
    $('desk-about-btn').classList.toggle('active', section === 'about');
    $('desk-about-btn').setAttribute('aria-pressed', section === 'about' ? 'true' : 'false');
  }
  if ($('desk-profile-btn')) {
    $('desk-profile-btn').classList.toggle('active', section === 'profile');
    $('desk-profile-btn').setAttribute('aria-pressed', section === 'profile' ? 'true' : 'false');
  }
  if ($('desk-updates-btn')) {
    $('desk-updates-btn').classList.toggle('active', section === 'updates');
    $('desk-updates-btn').setAttribute('aria-pressed', section === 'updates' ? 'true' : 'false');
  }
  if ($('desk-testimonials-btn')) {
    $('desk-testimonials-btn').classList.toggle('active', section === 'testimonials');
    $('desk-testimonials-btn').setAttribute('aria-pressed', section === 'testimonials' ? 'true' : 'false');
  }
  if ($('desk-admin-btn')) {
    $('desk-admin-btn').classList.toggle('active', section === 'admin');
    $('desk-admin-btn').setAttribute('aria-pressed', section === 'admin' ? 'true' : 'false');
  }
  if (section === 'home' || section === 'about' || section === 'bank' || section === 'bank-directory' || section === 'brands' || section === 'payroll' || section === 'phonetics' || section === 'address-guide' || section === 'state-lookup' || section === 'drill' || section === 'grammar' || section === 'login' || section === 'profile' || section === 'member-profile' || section === 'updates' || section === 'testimonials' || section === 'admin') {
    const isHome = section === 'home';
    const isAbout = section === 'about';
    const isBankDir = section === 'bank-directory';
    const isBrands = section === 'brands';
    const isPayroll = section === 'payroll';
    const isPhonetics = section === 'phonetics';
    const isAddressGuide = section === 'address-guide';
    const isStateLookup = section === 'state-lookup';
    const isDrill = section === 'drill';
    const isGrammar = section === 'grammar';
    const isLogin = section === 'login';
    const isProfile = section === 'profile';
    const isMemberProfile = section === 'member-profile';
    const isUpdates = section === 'updates';
    const isTestimonials = section === 'testimonials';
    const isAdmin = section === 'admin';
    currentSection = section;
    showSection(section);

    if ($('desk-home-btn')) {
      $('desk-home-btn').classList.toggle('active', isHome);
      $('desk-home-btn').setAttribute('aria-pressed', isHome ? 'true' : 'false');
    }
    if ($('desk-phone-btn')) {
      $('desk-phone-btn').classList.remove('active');
      $('desk-phone-btn').setAttribute('aria-pressed', 'false');
    }
    if ($('desk-chat-btn')) {
      $('desk-chat-btn').classList.remove('active');
      $('desk-chat-btn').setAttribute('aria-pressed', 'false');
    }
    if ($('desk-mode-label')) {
      const pendingRestore = isLogin && globalThis.JPAuth?.isSessionPending?.() && globalThis.JPAuth?.getState?.()?.pendingRoute;
      $('desk-mode-label').textContent = isHome
        ? 'Overview \u2022 Workstation Home'
        : isAbout
          ? 'About JP \u2022 John Paul Lacaron & Story'
          : isBankDir
            ? 'Bank Directory \u2022 Bank Customer Service Directory'
            : isBrands
              ? 'Brand Directory \u2022 8 Brand Routing Profiles'
              : isPayroll
                ? 'Payroll Deposit Finder \u2022 DecisionLogic Statement Parser'
                : isPhonetics
                  ? 'Military Phonetics \u2022 NATO Phonetic Alphabet'
                : isAddressGuide
                  ? 'US Address Guide \u2022 USPS Street & Unit Abbreviations'
                : isStateLookup
                  ? 'State & Area Code Lookup \u2022 Lending Eligibility & Local Time'
                : isDrill
                  ? 'Agent Warmup \u2022 Zero-PII Shift Scenario Drill'
                : isGrammar
                  ? 'Grammar Checker \u2022 AI Grammar & Tone Polish'
                : pendingRestore
                  ? 'Workspace \u2022 Restoring session...'
                : isLogin
                  ? 'Access Gate \u2022 Sign In or Redeem Invite'
                  : isProfile
                    ? 'My Profile \u2022 Stats, Streaks & Badges'
                  : isMemberProfile
                    ? 'Teammate Profile \u2022 Public Stats & Badges'
                  : isUpdates
                    ? 'Updates \u2022 Feature Releases & Improvements'
                  : isTestimonials
                    ? 'Team Testimonials \u2022 Agent Ratings & Top Features'
                  : isAdmin
                    ? 'Admin \u2022 Invites, Users & Tool Analytics'
                    : 'Bank Lookup \u2022 FedACH Directory';
    }
    if ($('status-current-desk')) {
      $('status-current-desk').textContent = isHome
        ? 'Home'
        : isAbout
          ? 'About JP'
          : isBankDir
            ? 'Bank Directory'
            : isBrands
              ? 'Reference'
              : isPayroll || isDrill
                ? 'Tools'
                : isPhonetics || isAddressGuide || isStateLookup || isGrammar
                  ? 'Reference'
                : isLogin
                  ? 'Account Access'
                  : isProfile
                    ? 'Profile'
                  : isMemberProfile
                    ? 'Teammate Profile'
                  : isUpdates
                    ? 'Updates'
                  : isTestimonials
                    ? 'Testimonials'
                  : isAdmin
                    ? 'Admin'
                    : 'Bank Lookup';
    }
    if ($('status-current-tool')) {
      const pendingRestoreTool = isLogin && globalThis.JPAuth?.isSessionPending?.() && globalThis.JPAuth?.getState?.()?.pendingRoute;
      $('status-current-tool').textContent = isHome
        ? 'Overview'
        : isAbout
          ? 'John Paul Lacaron'
          : isBankDir
            ? 'Bank Customer Service Directory'
            : isBrands
              ? 'Brand Directory'
              : isPayroll
                ? 'Payroll Deposit Finder'
                : isPhonetics
                  ? 'Military Phonetics'
                : isAddressGuide
                  ? 'US Address Guide'
                : isStateLookup
                  ? 'State & Area Code Lookup'
                : isDrill
                  ? 'Agent Warmup Drill'
                : isGrammar
                  ? 'Grammar Checker'
                : pendingRestoreTool
                  ? 'Restoring session...'
                : isLogin
                  ? 'Sign In & Invite Registration'
                  : isProfile
                    ? 'My Profile & Stats'
                  : isMemberProfile
                    ? 'Teammate Profile & Stats'
                  : isUpdates
                    ? 'Workspace Changelog'
                  : isTestimonials
                    ? 'Team Testimonials'
                  : isAdmin
                    ? 'Admin Control Center'
                    : 'FedACH Routing Directory';
    }

    if (isAbout) {
      syncCreatorShowcaseTheme(getWorkspaceTheme());
      updateCebuClock();
      if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
        document.querySelectorAll('#aboutview .home-reveal').forEach(el => el.classList?.add('is-visible'));
      }
    }
    if (isStateLookup) {
      globalThis.JPStateLookup?.refreshClocks?.();
    }
    if (isDrill) {
      if (globalThis.JPAgentDrill) {
        globalThis.JPAgentDrill.loadLeaderboard?.({ silent: true });
      } else {
        ensureAgentDrillLoaded().then(drill => drill?.loadLeaderboard?.({ silent: true }));
      }
    }

    const hash = isHome
      ? '#home'
      : isAbout
        ? '#about-jp'
        : isBankDir
          ? '#bank-directory'
          : isBrands
            ? '#brand-directory'
            : isPayroll
              ? '#payroll-deposits'
              : isPhonetics
                ? '#military-phonetics'
              : isAddressGuide
                ? '#us-addresses'
              : isStateLookup
                ? '#state-lookup'
              : isDrill
                ? '#agent-drill'
              : isGrammar
                ? '#grammar-checker'
              : isLogin
                ? '#login'
                : isProfile
                  ? '#profile'
                : isMemberProfile
                  ? (globalThis.JPAuth?.getState?.()?.memberProfileUserId
                    ? `#member/${encodeURIComponent(globalThis.JPAuth.getState().memberProfileUserId)}`
                    : '#profile')
                : isUpdates
                  ? '#updates'
                : isTestimonials
                  ? '#testimonials'
                : isAdmin
                  ? '#admin'
                  : '#bank-lookup';
    if (pushHash && globalThis.location && location.hash !== hash) {
      history.pushState(null, '', hash);
    }
    globalThis.JPAuth?.onViewShown?.(section);
    if (globalThis.window?.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  setDesk(desk);
  if ($('desk-home-btn')) {
    $('desk-home-btn').classList.remove('active');
    $('desk-home-btn').setAttribute('aria-pressed', 'false');
  }
  showSection(section);

  const hash = section === 'notes' ? '#notes'
    : section === 'faqs' ? '#customer-faqs'
      : section === 'scripts' ? '#phone-scripts'
        : section === 'custom-notes' ? '#custom-notes'
          : section === 'formatter' ? '#chat-formatter'
        : section === 'quote' ? '#pif-quote'
          : section === 'payoff' ? '#pay-off'
            : section === 'brands' ? '#brand-directory'
              : section === 'payroll' ? '#payroll-deposits'
                : section === 'worksheet' ? '#five9-worksheet'
                : section === 'usage' ? '#usage'
                  : desk === 'phone' ? '#phone-desk'
                    : '#chat-desk';

  if (pushHash && globalThis.location && location.hash !== hash) {
    history.pushState(null, '', hash);
  }
  globalThis.JPAuth?.onViewShown?.(section);
  if (globalThis.window?.scrollTo) window.scrollTo({ top: 0, behavior: 'smooth' });
}

function restoreRoute() {
  const rawHash = globalThis.location?.hash || '';
  const hash = rawHash.split('?')[0];
  if (hash === '#bank-lookup') {
    routeTo(currentDesk, 'bank', false);
  } else if (hash === '#bank-directory') {
    routeTo(currentDesk, 'bank-directory', false);
  } else if (hash === '#military-phonetics' || hash === '#phonetics') {
    routeTo(currentDesk, 'phonetics', false);
  } else if (hash === '#us-addresses' || hash === '#address-guide') {
    routeTo(currentDesk, 'address-guide', false);
  } else if (hash === '#state-lookup' || hash === '#area-codes' || hash === '#states') {
    routeTo(currentDesk, 'state-lookup', false);
  } else if (hash === '#agent-drill' || hash === '#warmup' || hash === '#drill') {
    routeTo(currentDesk, 'drill', false);
  } else if (hash === '#grammar-checker' || hash === '#grammar') {
    routeTo(currentDesk, 'grammar', false);
  } else if (hash === '#login' || hash === '#register' || hash === '#signin') {
    routeTo(currentDesk, 'login', false);
  } else if (hash === '#profile' || hash === '#my-profile') {
    routeTo(currentDesk, 'profile', false);
  } else if (hash.startsWith('#member/')) {
    const targetMemberId = decodeURIComponent(hash.slice('#member/'.length)).trim();
    if (targetMemberId) {
      globalThis.JPAuth?.setMemberProfileUserId?.(targetMemberId);
      routeTo(currentDesk, 'member-profile', false);
    } else {
      routeTo(currentDesk, 'profile', false);
    }
  } else if (hash === '#updates' || hash === '#whats-new' || hash === '#changelog') {
    routeTo(currentDesk, 'updates', false);
  } else if (hash === '#testimonials' || hash === '#reviews') {
    routeTo(currentDesk, 'testimonials', false);
  } else if (hash === '#admin') {
    routeTo(currentDesk, 'admin', false);
  } else if (hash === '#about-jp' || hash === '#about-me' || hash === '#about' || hash === '#why-built' || hash === '#story-details' || hash === '#creator') {
    routeTo(currentDesk, 'about', false);
    if (hash === '#why-built' || hash === '#story-details') {
      setTimeout(() => $('story-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  } else if (
    hash === '#home' || hash === '#overview' || hash === '#home-hero-section' ||
    hash === '#home-problem' || hash === '#workspace-destinations' ||
    hash === '#home-preview-section' || hash === '#home-philosophy' || hash === '#home-final-cta'
  ) {
    routeTo(currentDesk, 'home', false);
    const targetAnchorId = hash.slice(1);
    if (
      targetAnchorId === 'home-problem' || targetAnchorId === 'workspace-destinations' ||
      targetAnchorId === 'home-preview-section' || targetAnchorId === 'home-philosophy' ||
      targetAnchorId === 'home-final-cta'
    ) {
      setTimeout(() => $(targetAnchorId)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    }
  } else if (hash === '#notes' || hash === '#phone-notes' || hash === '#epic-notes' || hash === '#phone-desk') {
    routeTo('phone', 'notes', false);
  } else if (hash === '#customer-faqs' || hash === '#faqs' || hash === '#faq') {
    routeTo('phone', 'faqs', false);
  } else if (hash === '#phone-scripts' || hash === '#scripts') {
    routeTo('phone', 'scripts', false);
  } else if (hash === '#chat-custom-notes') {
    routeTo('chat', 'custom-notes', false);
  } else if (hash === '#custom-notes' || hash === '#my-scripts') {
    routeTo(currentDesk, 'custom-notes', false);
  } else if (hash === '#chat-formatter') {
    routeTo('chat', 'formatter', false);
  } else if (hash === '#phone-quote' || hash === '#pif-quote') {
    routeTo('chat', 'quote', false);
  } else if (hash === '#pay-off' || hash === '#payoff-responses' || hash === '#chat-desk') {
    routeTo('chat', 'payoff', false);
  } else if (hash === '#payroll-deposits') {
    routeTo('phone', 'payroll', false);
  } else if (hash === '#brand-directory') {
    routeTo('phone', 'brands', false);
  } else if (hash === '#five9-worksheet' || hash === '#phone-worksheet') {
    routeTo('phone', 'worksheet', false);
  } else if (hash === '#usage') {
    routeTo(currentDesk, 'usage', false);
  } else if (!hash) {
    routeTo(currentDesk, 'home', false);
  } else {
    routeTo(currentDesk, currentDesk === 'phone' ? 'notes' : 'payoff', false);
  }
}

// History navigation restores the view without adding history entries.
window.addEventListener('popstate', restoreRoute);
window.addEventListener('hashchange', restoreRoute);

// Desk Switcher Clicks
if ($('desk-brands-btn')) $('desk-brands-btn').onclick = () => routeTo(currentDesk, 'brands');
if ($('desk-payroll-btn')) $('desk-payroll-btn').onclick = () => routeTo(currentDesk, 'payroll');
if ($('desk-bank-btn')) $('desk-bank-btn').onclick = () => routeTo(currentDesk, 'bank');
if ($('desk-bank-dir-btn')) $('desk-bank-dir-btn').onclick = () => routeTo(currentDesk, 'bank-directory');
if ($('banks-tab-routing')) $('banks-tab-routing').onclick = () => routeTo(currentDesk, 'bank');
if ($('banks-tab-directory')) $('banks-tab-directory').onclick = () => routeTo(currentDesk, 'bank-directory');
if ($('desk-phonetics-btn')) $('desk-phonetics-btn').onclick = () => routeTo(currentDesk, 'phonetics');
if ($('desk-address-guide-btn')) $('desk-address-guide-btn').onclick = () => routeTo(currentDesk, 'address-guide');
if ($('desk-state-lookup-btn')) $('desk-state-lookup-btn').onclick = () => routeTo(currentDesk, 'state-lookup');
if ($('desk-drill-btn')) $('desk-drill-btn').onclick = () => routeTo(currentDesk, 'drill');
if ($('desk-grammar-btn')) $('desk-grammar-btn').onclick = () => routeTo(currentDesk, 'grammar');
if ($('desk-about-btn')) $('desk-about-btn').onclick = () => routeTo(currentDesk, 'about');
if ($('desk-testimonials-btn')) $('desk-testimonials-btn').onclick = () => routeTo(currentDesk, 'testimonials');
if ($('desk-profile-btn')) $('desk-profile-btn').onclick = () => routeTo(currentDesk, 'profile');
if ($('desk-updates-btn')) $('desk-updates-btn').onclick = () => routeTo(currentDesk, 'updates');
if ($('desk-home-btn')) $('desk-home-btn').onclick = () => routeTo(currentDesk, 'home');
if ($('desk-phone-btn')) $('desk-phone-btn').onclick = () => routeTo('phone', 'notes');
if ($('desk-chat-btn')) $('desk-chat-btn').onclick = () => routeTo('chat', 'payoff');
if ($('brand')) {
  $('brand').onclick = e => {
    e.preventDefault();
    if (globalThis.JPAuth?.isAuthenticated?.()) {
      routeTo(currentDesk, currentDesk === 'phone' ? 'notes' : 'payoff');
    } else {
      routeTo(currentDesk, 'home');
    }
  };
}

// Homepage Buttons & Direct Links
if ($('home-open-phone')) $('home-open-phone').onclick = () => routeTo('phone', 'notes');
if ($('home-open-phone-payroll')) $('home-open-phone-payroll').onclick = () => routeTo('phone', 'payroll');
if ($('home-open-chat')) $('home-open-chat').onclick = () => routeTo('chat', 'payoff');
if ($('home-open-chat-formatter')) $('home-open-chat-formatter').onclick = () => routeTo('chat', 'formatter');
if ($('home-open-bank')) $('home-open-bank').onclick = () => routeTo(currentDesk, 'bank');
if ($('home-open-bank-dir')) $('home-open-bank-dir').onclick = () => routeTo(currentDesk, 'bank-directory');
if ($('home-about-link')) {
  $('home-about-link').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    routeTo(currentDesk, 'about');
  };
}
if ($('home-hero-explore-btn')) {
  $('home-hero-explore-btn').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    $('home-preview-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}
if ($('home-hero-discover-btn')) {
  $('home-hero-discover-btn').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    $('workspace-destinations')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}
if ($('home-hero-cmd-btn')) $('home-hero-cmd-btn').onclick = () => openCommandPalette();
if ($('home-final-enter-btn')) $('home-final-enter-btn').onclick = () => routeTo('chat', 'payoff');
if ($('home-final-phone-btn')) $('home-final-phone-btn').onclick = () => routeTo('phone', 'notes');
if ($('home-final-bank-btn')) $('home-final-bank-btn').onclick = () => routeTo(currentDesk, 'bank');
if ($('home-final-about-btn')) $('home-final-about-btn').onclick = () => routeTo(currentDesk, 'about');
if ($('footer-nav-home')) {
  $('footer-nav-home').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    routeTo(currentDesk, 'home');
  };
}
if ($('footer-nav-chat')) {
  $('footer-nav-chat').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    routeTo('chat', 'payoff');
  };
}
if ($('footer-nav-phone')) {
  $('footer-nav-phone').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    routeTo('phone', 'notes');
  };
}
if ($('footer-nav-bank')) {
  $('footer-nav-bank').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    routeTo(currentDesk, 'bank');
  };
}
if ($('footer-nav-about')) {
  $('footer-nav-about').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    routeTo(currentDesk, 'about');
  };
}
if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
  document.querySelectorAll('.home-jump-nav a[data-home-jump]').forEach(link => {
    link.addEventListener('click', e => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      const targetId = link.dataset?.homeJump;
      if (targetId && $(targetId)) {
        $(targetId).scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}
if ($('home-shortcut-notes')) $('home-shortcut-notes').onclick = () => routeTo('phone', 'notes');
if ($('home-shortcut-faqs')) $('home-shortcut-faqs').onclick = () => routeTo('phone', 'faqs');
if ($('home-shortcut-formatter')) $('home-shortcut-formatter').onclick = () => routeTo('chat', 'formatter');
if ($('home-shortcut-quote')) $('home-shortcut-quote').onclick = () => routeTo('phone', 'quote');
if ($('home-shortcut-brands')) $('home-shortcut-brands').onclick = () => routeTo('phone', 'brands');
if ($('home-shortcut-payroll')) $('home-shortcut-payroll').onclick = () => routeTo('phone', 'payroll');
if ($('home-shortcut-grammar')) $('home-shortcut-grammar').onclick = () => routeTo(currentDesk, 'grammar');
if ($('home-shortcut-phonetics')) $('home-shortcut-phonetics').onclick = () => routeTo(currentDesk, 'phonetics');
if ($('home-shortcut-bank')) $('home-shortcut-bank').onclick = () => routeTo(currentDesk, 'bank');
if ($('home-shortcut-bank-dir')) $('home-shortcut-bank-dir').onclick = () => routeTo(currentDesk, 'bank-directory');
if ($('home-shortcut-custom')) $('home-shortcut-custom').onclick = () => routeTo('chat', 'custom-notes');
if ($('home-shortcut-testimonials')) $('home-shortcut-testimonials').onclick = () => routeTo(currentDesk, 'testimonials');

// Subnav Tab Clicks
if ($('tab-phone-notes')) $('tab-phone-notes').onclick = () => routeTo('phone', 'notes');
if ($('tab-phone-faqs')) $('tab-phone-faqs').onclick = () => routeTo('phone', 'faqs');
if ($('tab-phone-scripts')) $('tab-phone-scripts').onclick = () => routeTo('phone', 'scripts');
if ($('tab-phone-custom')) $('tab-phone-custom').onclick = () => routeTo('phone', 'custom-notes');
if ($('tab-phone-brands')) $('tab-phone-brands').onclick = () => routeTo('phone', 'brands');
if ($('tab-phone-payroll')) $('tab-phone-payroll').onclick = () => routeTo('phone', 'payroll');
if ($('tab-phone-worksheet')) $('tab-phone-worksheet').onclick = () => routeTo('phone', 'worksheet');

// Phone Desk Quick-Read Scripts Split Reader, Search, Category Filter, Pinning & Accessibility wiring
if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
  const PHONE_SCRIPTS_SIZE_KEY = 'jp-workspace.phone-scripts-size.v1';
  const PHONE_SCRIPTS_PINS_KEY = 'jp-workspace.phone-scripts-pins.v1';
  const scriptsSection = $('scriptsview');
  const scriptsShell = $('phone-scripts-shell');
  const scriptsLive = $('phone-scripts-live-status');
  const countBadge = $('phone-scripts-count-badge');
  const searchInput = $('phone-scripts-search');
  const searchClearBtn = $('phone-scripts-search-clear');
  const searchBox = searchInput?.closest?.('.phone-scripts-search-box') || null;
  const viewAllBtn = $('phone-scripts-view-all-btn');
  const catChips = Array.from(document.querySelectorAll('#phone-scripts-cat-bar [data-script-cat-filter]'));
  const pinnedChipCount = $('phone-scripts-pinned-count');
  const pinnedGroup = $('phone-scripts-pinned-group');
  const pinnedList = $('phone-scripts-pinned-list');
  const pinnedGroupCount = $('phone-scripts-pinned-group-count');
  const scriptGroups = Array.from(document.querySelectorAll('#phone-scripts-filter-bar [data-script-group]'));
  const navRows = Array.from(document.querySelectorAll('#phone-scripts-filter-bar [data-script-row]'));
  const navTabs = Array.from(document.querySelectorAll('#phone-scripts-filter-bar [data-script-filter]'));
  const scriptsGridEl = $('phone-scripts-grid');
  if (scriptsGridEl && globalThis.JPPhoneScriptsData && !document.querySelectorAll('#phone-scripts-grid [data-script-card]').length) {
    scriptsGridEl.innerHTML = globalThis.JPPhoneScriptsData.renderAllCardsHtml();
  }
  const scriptCards = Array.from(document.querySelectorAll('#phone-scripts-grid [data-script-card]'));
  const sizeBtns = Array.from(document.querySelectorAll('#phone-scripts-size-group [data-script-size]'));
  const emptyBox = $('phone-scripts-empty');
  const emptyTitle = $('phone-scripts-empty-title');
  const emptyDesc = $('phone-scripts-empty-desc');
  const emptyResetBtn = $('phone-scripts-empty-reset');
  const stepperWrap = $('phone-scripts-stepper');
  const prevBtn = $('phone-scripts-prev-btn');
  const nextBtn = $('phone-scripts-next-btn');
  const posLabel = $('phone-scripts-pos-label');

  const totalScriptsCount = scriptCards.length;
  const cardByKey = new Map();
  const rowByKey = new Map();
  const tabByKey = new Map();
  const searchIndex = new Map();

  scriptCards.forEach(card => {
    const key = card.dataset?.scriptCard || '';
    if (!key) return;
    cardByKey.set(key, card);
  });

  navRows.forEach(row => {
    const key = row.dataset?.scriptRow || '';
    if (!key) return;
    rowByKey.set(key, row);
    const tab = row.querySelector?.('[data-script-filter]');
    if (tab) tabByKey.set(key, tab);
    const card = cardByKey.get(key);
    const haystack = [
      row.textContent || '',
      card?.getAttribute?.('aria-label') || '',
      card?.textContent || '',
    ].join(' ').toLowerCase().replace(/\s+/g, ' ').trim();
    searchIndex.set(key, haystack);
  });

  let pinnedScripts = [];
  try {
    const rawPins = localStorage.getItem(PHONE_SCRIPTS_PINS_KEY);
    if (rawPins) {
      const parsed = JSON.parse(rawPins);
      if (Array.isArray(parsed)) {
        pinnedScripts = parsed.filter(k => typeof k === 'string' && cardByKey.has(k));
      }
    }
  } catch { }

  let activeScriptCat = 'all';
  let searchQuery = '';
  let showAllMode = false;
  let activeScriptKey = navTabs[0]?.dataset?.scriptFilter || 'terms-conditions';

  function savePinnedScripts() {
    try { localStorage.setItem(PHONE_SCRIPTS_PINS_KEY, JSON.stringify(pinnedScripts)); } catch { }
  }

  function announceScriptStatus(msg) {
    if (scriptsLive) scriptsLive.textContent = msg;
  }

  function getOrderedVisibleTabs() {
    return Array.from(document.querySelectorAll('#phone-scripts-filter-bar [data-script-filter]')).filter(tab => {
      const row = tab.closest?.('[data-script-row]');
      return row ? !row.hidden : true;
    });
  }

  function syncPinnedOrder() {
    const pinSet = new Set(pinnedScripts);

    // Move pinned rows into #phone-scripts-pinned-list in exact pin order; return unpinned rows to home group
    if (pinnedList) {
      pinnedScripts.forEach(key => {
        const row = rowByKey.get(key);
        if (row) {
          pinnedList.appendChild(row);
        }
      });
    }

    const homeGroups = new Map();
    document.querySelectorAll('#phone-scripts-filter-bar [data-script-group-list]').forEach(list => {
      const cat = list.dataset?.scriptGroupList;
      if (cat) homeGroups.set(cat, list);
    });

    navRows
      .filter(row => !pinSet.has(row.dataset?.scriptRow || ''))
      .sort((a, b) => Number(a.dataset?.scriptOrder || 0) - Number(b.dataset?.scriptOrder || 0))
      .forEach(row => {
        const homeCat = row.dataset?.scriptCat || '';
        const targetList = homeGroups.get(homeCat);
        if (targetList) targetList.appendChild(row);
      });

    // Update all pin buttons (rail + reading card header)
    document.querySelectorAll('#scriptsview [data-pin-script]').forEach(btn => {
      const key = btn.dataset?.pinScript || '';
      const isPinned = pinSet.has(key);
      btn.classList.toggle('is-pinned', isPinned);
      btn.setAttribute('aria-pressed', isPinned ? 'true' : 'false');
      const cardLabel = cardByKey.get(key)?.getAttribute?.('aria-label') || key;
      if (btn.classList.contains('phone-script-card-pin-btn')) {
        btn.textContent = isPinned ? 'Pinned' : 'Pin';
        btn.title = isPinned ? `Unpin ${cardLabel}` : `Pin ${cardLabel} to top`;
      } else {
        btn.setAttribute('aria-label', isPinned ? `Unpin ${cardLabel}` : `Pin ${cardLabel}`);
        btn.title = isPinned ? 'Unpin script' : 'Pin script to top';
      }
    });

    if (pinnedChipCount) pinnedChipCount.textContent = String(pinnedScripts.length);
  }

  // Sync static category chip totals dynamically from DOM so adding future scripts stays accurate
  document.querySelectorAll('#phone-scripts-cat-bar [data-cat-count]').forEach(badge => {
    const cat = badge.dataset?.catCount || '';
    if (cat === 'all') badge.textContent = String(totalScriptsCount);
    else if (cat && cat !== 'pinned') {
      badge.textContent = String(scriptCards.filter(c => c.dataset?.scriptCat === cat).length);
    }
  });

  function renderPhoneScriptsState(announce) {
    const pinSet = new Set(pinnedScripts);
    const tokens = searchQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const matchingKeys = new Set();

    navRows.forEach(row => {
      const key = row.dataset?.scriptRow || '';
      const cat = row.dataset?.scriptCat || '';
      const passesCat = activeScriptCat === 'all'
        ? true
        : activeScriptCat === 'pinned'
          ? pinSet.has(key)
          : cat === activeScriptCat;
      const hay = searchIndex.get(key) || '';
      const passesQuery = !tokens.length || tokens.every(tok => hay.includes(tok));
      const visible = passesCat && passesQuery;
      row.hidden = !visible;
      if (visible) matchingKeys.add(key);
    });

    // Update group visibility and visible counts
    scriptGroups.forEach(group => {
      const groupKey = group.dataset?.scriptGroup || '';
      const rowsInGroup = Array.from(group.querySelectorAll('[data-script-row]'));
      const visibleInGroup = rowsInGroup.filter(r => !r.hidden).length;
      if (groupKey === 'pinned') {
        group.hidden = visibleInGroup === 0;
        if (pinnedGroupCount) pinnedGroupCount.textContent = String(visibleInGroup);
      } else {
        group.hidden = visibleInGroup === 0;
        const countEl = group.querySelector('.phone-scripts-group-count');
        if (countEl) countEl.textContent = String(visibleInGroup);
      }
    });

    const visibleTabs = getOrderedVisibleTabs();
    const visibleKeys = visibleTabs.map(t => t.dataset?.scriptFilter || '').filter(Boolean);

    if (visibleKeys.length && !matchingKeys.has(activeScriptKey)) {
      activeScriptKey = visibleKeys[0];
    }

    // Update category chips
    catChips.forEach(chip => {
      const cat = chip.dataset?.scriptCatFilter || 'all';
      const isSelected = cat === activeScriptCat;
      chip.classList.toggle('active', isSelected);
      chip.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
    });

    // Update search UI chrome
    if (searchBox) searchBox.classList.toggle('has-query', Boolean(searchQuery.trim()));
    if (searchClearBtn) searchClearBtn.hidden = !searchQuery.trim();

    // Update top count badge
    if (countBadge) {
      countBadge.textContent = visibleKeys.length === totalScriptsCount
        ? `${totalScriptsCount} scripts`
        : `${visibleKeys.length} of ${totalScriptsCount} scripts`;
    }

    // Empty state
    if (emptyBox) {
      const isEmpty = visibleKeys.length === 0;
      emptyBox.hidden = !isEmpty;
      if (isEmpty) {
        if (activeScriptCat === 'pinned' && !tokens.length) {
          if (emptyTitle) emptyTitle.textContent = 'No pinned scripts yet';
          if (emptyDesc) emptyDesc.textContent = 'Click the star next to any script to keep it pinned at the top.';
          if (emptyResetBtn) emptyResetBtn.textContent = 'Show all scripts';
        } else {
          if (emptyTitle) emptyTitle.textContent = 'No matching scripts';
          if (emptyDesc) emptyDesc.textContent = `No call scripts matched "${searchQuery.trim()}".`;
          if (emptyResetBtn) emptyResetBtn.textContent = 'Reset filters';
        }
      }
    }

    // Update tabs & active row states
    navRows.forEach(row => {
      const key = row.dataset?.scriptRow || '';
      const tab = tabByKey.get(key);
      const isSelected = !showAllMode && visibleKeys.length > 0 && key === activeScriptKey;
      row.classList.toggle('is-active', isSelected);
      if (tab) {
        tab.classList.toggle('active', isSelected);
        tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      }
    });

    visibleTabs.forEach((tab, idx) => {
      const key = tab.dataset?.scriptFilter || '';
      const isFocusTarget = showAllMode ? idx === 0 : key === activeScriptKey;
      tab.tabIndex = isFocusTarget ? 0 : -1;
    });

    // Update Show All button
    if (viewAllBtn) {
      viewAllBtn.classList.toggle('active', showAllMode);
      viewAllBtn.setAttribute('aria-pressed', showAllMode ? 'true' : 'false');
      viewAllBtn.textContent = showAllMode ? 'Focused View' : `Show All (${visibleKeys.length})`;
      viewAllBtn.disabled = visibleKeys.length === 0;
    }

    // Update Reading Stage cards
    let matchedTitle = '';
    scriptCards.forEach(card => {
      const key = card.dataset?.scriptCard || '';
      const isMatching = matchingKeys.has(key);
      const showCard = isMatching && (showAllMode || key === activeScriptKey);
      card.hidden = !showCard;
      if (showCard && !showAllMode) {
        matchedTitle = card.getAttribute?.('aria-label') || key;
      }
    });

    // Update bottom stepper
    if (stepperWrap) {
      const hideStepper = showAllMode || visibleKeys.length === 0;
      stepperWrap.hidden = hideStepper;
      if (!hideStepper) {
        const curIdx = Math.max(0, visibleKeys.indexOf(activeScriptKey));
        if (posLabel) posLabel.textContent = `${curIdx + 1} of ${visibleKeys.length}`;
        if (prevBtn) prevBtn.disabled = visibleKeys.length <= 1;
        if (nextBtn) nextBtn.disabled = visibleKeys.length <= 1;
      }
    }

    if (announce) {
      if (visibleKeys.length === 0) {
        announceScriptStatus('No call scripts match the current filter.');
      } else if (showAllMode) {
        announceScriptStatus(`Showing all ${visibleKeys.length} call scripts.`);
      } else {
        announceScriptStatus(`Showing ${matchedTitle || activeScriptKey}.`);
      }
    }
  }

  function applyPhoneScriptFilter(filter) {
    if (filter === 'all') {
      showAllMode = true;
    } else if (filter && cardByKey.has(filter)) {
      showAllMode = false;
      activeScriptKey = filter;
    }
    renderPhoneScriptsState(true);
  }

  function stepPhoneScript(delta) {
    const visibleTabs = getOrderedVisibleTabs();
    if (visibleTabs.length <= 1) return;
    const curIdx = Math.max(0, visibleTabs.findIndex(t => t.dataset?.scriptFilter === activeScriptKey));
    const nextIdx = (curIdx + delta + visibleTabs.length) % visibleTabs.length;
    const nextKey = visibleTabs[nextIdx]?.dataset?.scriptFilter;
    if (nextKey) {
      showAllMode = false;
      activeScriptKey = nextKey;
      renderPhoneScriptsState(true);
    }
  }

  function togglePinPhoneScript(key) {
    if (!key || !cardByKey.has(key)) return;
    const idx = pinnedScripts.indexOf(key);
    const cardLabel = cardByKey.get(key)?.getAttribute?.('aria-label') || key;
    if (idx >= 0) {
      pinnedScripts.splice(idx, 1);
      announceScriptStatus(`Unpinned ${cardLabel}.`);
    } else {
      pinnedScripts.unshift(key);
      announceScriptStatus(`Pinned ${cardLabel} to top.`);
    }
    savePinnedScripts();
    syncPinnedOrder();
    renderPhoneScriptsState(false);
  }

  navTabs.forEach(btn => {
    btn.addEventListener('click', () => {
      applyPhoneScriptFilter(btn.dataset?.scriptFilter || 'terms-conditions');
    });
    btn.addEventListener('keydown', e => {
      const visibleTabs = getOrderedVisibleTabs();
      if (!visibleTabs.length) return;
      const curIdx = visibleTabs.indexOf(btn);
      let targetIdx = -1;
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') targetIdx = (curIdx + 1) % visibleTabs.length;
      else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') targetIdx = (curIdx - 1 + visibleTabs.length) % visibleTabs.length;
      else if (e.key === 'Home') targetIdx = 0;
      else if (e.key === 'End') targetIdx = visibleTabs.length - 1;
      if (targetIdx >= 0) {
        e.preventDefault();
        const target = visibleTabs[targetIdx];
        applyPhoneScriptFilter(target.dataset?.scriptFilter || 'terms-conditions');
        target.focus?.();
      }
    });
  });

  document.querySelectorAll('#scriptsview [data-pin-script]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      togglePinPhoneScript(btn.dataset?.pinScript || '');
    });
  });

  catChips.forEach(chip => {
    chip.addEventListener('click', () => {
      activeScriptCat = chip.dataset?.scriptCatFilter || 'all';
      renderPhoneScriptsState(true);
    });
  });

  searchInput?.addEventListener('input', () => {
    searchQuery = searchInput.value || '';
    renderPhoneScriptsState(false);
  });

  searchInput?.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (searchQuery) {
        e.preventDefault();
        searchQuery = '';
        searchInput.value = '';
        renderPhoneScriptsState(true);
      } else {
        searchInput.blur?.();
      }
    } else if (e.key === 'Enter') {
      const visibleTabs = getOrderedVisibleTabs();
      if (visibleTabs.length) {
        e.preventDefault();
        showAllMode = false;
        activeScriptKey = visibleTabs[0].dataset?.scriptFilter || activeScriptKey;
        renderPhoneScriptsState(true);
        visibleTabs[0].focus?.();
      }
    }
  });

  searchClearBtn?.addEventListener('click', () => {
    searchQuery = '';
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus?.();
    }
    renderPhoneScriptsState(true);
  });

  emptyResetBtn?.addEventListener('click', () => {
    activeScriptCat = 'all';
    searchQuery = '';
    if (searchInput) searchInput.value = '';
    renderPhoneScriptsState(true);
  });

  // Press "/" to focus script search when viewing Phone Desk Scripts
  document.addEventListener('keydown', e => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!scriptsSection || scriptsSection.hidden || !searchInput) return;
    const tag = (e.target?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;
    e.preventDefault();
    searchInput.focus?.();
    searchInput.select?.();
  });

  prevBtn?.addEventListener('click', () => stepPhoneScript(-1));
  nextBtn?.addEventListener('click', () => stepPhoneScript(1));

  viewAllBtn?.addEventListener('click', () => {
    showAllMode = !showAllMode;
    renderPhoneScriptsState(true);
  });

  function applyPhoneScriptSize(size) {
    const clean = ['compact', 'standard', 'large'].includes(size) ? size : 'standard';
    if (scriptsShell?.dataset) scriptsShell.dataset.scriptSize = clean;
    sizeBtns.forEach(b => {
      const on = b.dataset?.scriptSize === clean;
      b.classList.toggle('active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    try { localStorage.setItem(PHONE_SCRIPTS_SIZE_KEY, clean); } catch { }
  }

  sizeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      applyPhoneScriptSize(btn.dataset?.scriptSize || 'standard');
    });
  });

  try {
    const savedSize = localStorage.getItem(PHONE_SCRIPTS_SIZE_KEY);
    if (savedSize) applyPhoneScriptSize(savedSize);
  } catch { }

  // Click any paragraph to highlight your current reading line (teleprompter aid)
  document.querySelectorAll('#scriptsview .phone-script-body p').forEach(p => {
    p.addEventListener('click', () => {
      const wasActive = p.classList.contains('is-reading-line');
      const card = p.closest?.('.phone-script-card');
      card?.querySelectorAll?.('.phone-script-body p.is-reading-line')?.forEach(el => {
        el.classList.remove('is-reading-line');
      });
      if (!wasActive) p.classList.add('is-reading-line');
    });
  });

  document.querySelectorAll('#scriptsview [data-copy-script]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const key = btn.dataset?.copyScript;
      let text = globalThis.JPPhoneScriptsData?.extractScriptPlainText?.(key) || '';
      if (!text) {
        const bodyEl = $(`phone-script-text-${key}`);
        if (!bodyEl) return;
        const paragraphs = Array.from(bodyEl.querySelectorAll('p')).map(p => p.textContent.trim()).filter(Boolean);
        text = paragraphs.join('\n\n');
      }
      try {
        if (navigator?.clipboard?.writeText) await navigator.clipboard.writeText(text);
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        announceScriptStatus('Script copied to clipboard.');
        setTimeout(() => { btn.textContent = orig; }, 1600);
      } catch { }
    });
  });

  // 1-click Script -> Script jump buttons inside script cards (e.g. 3 Way Bank Call -> Decision Logic)
  document.querySelectorAll('#scriptsview [data-jump-script]').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetKey = btn.dataset?.jumpScript;
      if (!targetKey) return;
      activeScriptCat = 'all';
      searchQuery = '';
      if (searchInput) searchInput.value = '';
      applyPhoneScriptFilter(targetKey);
    });
  });

  // 1-click Script -> EPIC Note pairing buttons inside script cards
  document.querySelectorAll('#scriptsview [data-open-epic-note]').forEach(btn => {
    btn.addEventListener('click', () => {
      const noteId = btn.dataset?.openEpicNote;
      if (!noteId) return;
      routeTo('phone', 'notes');
      selectEpicNote(noteId);
    });
  });

  // Read-Only Active Brand Glance Bar on Phone Desk Scripts (driven by phoneBrandState)
  const brandChipsWrap = $('phone-scripts-brand-chips');
  const brandDotEl = $('phone-scripts-brand-dot');
  const brandDbaEl = $('phone-scripts-brand-dba');
  const brandPhoneEl = $('phone-scripts-brand-phone');
  const brandCopyBtn = $('phone-scripts-brand-copy');
  let activeScriptsBrand = phoneBrandState.get();

  function renderPhoneScriptsBrandBar(brandName, { fromSubscription = false } = {}) {
    const chosen = defaultBrandPhones[brandName] ? brandName : phoneBrandState.get();
    activeScriptsBrand = chosen;
    if (!fromSubscription && phoneBrandState.get() !== chosen) {
      phoneBrandState.set(chosen);
      return;
    }
    const phone = resolveBrandPhone(chosen);
    const info = typeof getBrandQuickRef === 'function' ? getBrandQuickRef(chosen) : null;
    if (brandDbaEl) brandDbaEl.textContent = chosen;
    if (brandPhoneEl) brandPhoneEl.textContent = phone;
    if (brandDotEl && brandDotEl.style) {
      brandDotEl.style.background = info?.primaryColor || info?.color || 'var(--accent)';
    }
    if (brandChipsWrap && typeof document.createElement === 'function') {
      brandChipsWrap.replaceChildren?.();
      payoffBrands.forEach(b => {
        const chip = document.createElement('button');
        chip.type = 'button';
        const isOn = b === chosen;
        chip.className = 'phone-scripts-brand-chip' + (isOn ? ' active' : '');
        chip.dataset.scriptBrand = b;
        chip.setAttribute('aria-pressed', isOn ? 'true' : 'false');
        const bInfo = typeof getBrandQuickRef === 'function' ? getBrandQuickRef(b) : null;
        const shortName = b.replace(/\s+Lending$/i, '');
        const dotEl = document.createElement('span');
        dotEl.className = 'phone-scripts-chip-dot';
        dotEl.setAttribute('aria-hidden', 'true');
        if (dotEl.style) {
          dotEl.style.background = bInfo?.primaryColor || bInfo?.color || 'var(--accent)';
        }
        const labelEl = document.createElement('span');
        labelEl.textContent = shortName;
        chip.appendChild?.(dotEl);
        chip.appendChild?.(labelEl);
        chip.title = `${b} (${resolveBrandPhone(b)})`;
        chip.addEventListener('click', () => phoneBrandState.set(b));
        brandChipsWrap.appendChild(chip);
      });
    }
  }

  phoneBrandState.subscribe(resolved => {
    renderPhoneScriptsBrandBar(resolved.name, { fromSubscription: true });
  });

  brandCopyBtn?.addEventListener('click', async () => {
    const phone = resolveBrandPhone(activeScriptsBrand);
    if (!phone) return;
    try {
      if (navigator?.clipboard?.writeText) await navigator.clipboard.writeText(phone);
      const orig = brandCopyBtn.textContent;
      brandCopyBtn.textContent = 'Copied!';
      announceScriptStatus(`Copied ${activeScriptsBrand} phone number.`);
      setTimeout(() => { brandCopyBtn.textContent = orig; }, 1400);
    } catch { }
  });

  renderPhoneScriptsBrandBar(activeScriptsBrand);

  syncPinnedOrder();
  renderPhoneScriptsState(false);

  const phoneScriptsApi = {
    selectScript: applyPhoneScriptFilter,
    setCategory(cat) {
      activeScriptCat = cat || 'all';
      renderPhoneScriptsState(true);
    },
    setSearch(q) {
      searchQuery = String(q || '');
      if (searchInput) searchInput.value = searchQuery;
      renderPhoneScriptsState(false);
    },
    togglePin: togglePinPhoneScript,
    toggleShowAll() {
      showAllMode = !showAllMode;
      renderPhoneScriptsState(true);
    },
    step: stepPhoneScript,
    setActiveBrand: renderPhoneScriptsBrandBar,
    getActiveBrand() {
      return {
        brand: activeScriptsBrand,
        phone: resolveBrandPhone(activeScriptsBrand),
      };
    },
    getState() {
      return {
        activeScriptCat,
        searchQuery,
        showAllMode,
        activeScriptKey,
        activeScriptsBrand,
        pinnedScripts: [...pinnedScripts],
        visibleCount: getOrderedVisibleTabs().length,
      };
    },
  };
  globalThis.JPPhoneScripts = phoneScriptsApi;
  if (typeof window !== 'undefined') {
    window.JPPhoneScripts = phoneScriptsApi;
  }
}

// --- 10B. USER CUSTOM SCRIPTS & NOTES (PHONE DESK) ---
(() => {
  const ITEMS_STORAGE_KEY = 'jp-workspace.custom-notes.v1';
  const FOLDERS_STORAGE_KEY = 'jp-workspace.custom-folders.v1';
  const PREFS_STORAGE_KEY = 'jp-workspace.custom-notes-prefs.v1';
  const VALID_CATEGORIES = ['Script', 'Note', 'Quick Snippet'];
  const VALID_LAYOUTS = ['cards', 'compact', 'split', 'columns'];
  const VALID_STYLES = ['default', 'accent-left', 'tinted'];
  const VALID_SIZES = ['sm', 'md', 'lg'];
  const VALID_SORTS = ['custom', 'pinned', 'recent', 'alpha'];

  const DEFAULT_PREFS = { layout: 'cards', cardStyle: 'default', textSize: 'md', sort: 'custom' };
  const STARTER_FOLDERS = [
    { id: 'folder-calls', name: 'Call Openings', parentId: null, expanded: true },
    { id: 'folder-checklists', name: 'Personal Checklists', parentId: null, expanded: true },
  ];
  const STARTER_ITEMS = [
    {
      id: 'custom-starter-greeting',
      title: 'Personal Warm Callback Opener',
      category: 'Script',
      folderId: 'folder-calls',
      tag: 'Greeting',
      pinned: true,
      body: 'Hi [Customer Name], this is [Agent Name] calling back from [Brand Name] as promised. How are you doing today?',
      updatedAt: '2026-11-23T10:00:00.000Z',
    },
    {
      id: 'custom-starter-note',
      title: 'Quick Verification Reminder',
      category: 'Note',
      folderId: 'folder-checklists',
      tag: 'Checklist',
      pinned: false,
      body: 'Verified caller identity (Name, Email, Cell, Last 4 SSN) -> Confirmed bank account ending in (XXXX) -> Reviewed next scheduled payment.',
      updatedAt: '2026-11-23T09:55:00.000Z',
    },
  ];

  let items = [];
  let folders = [];
  let prefs = { ...DEFAULT_PREFS };
  let activeFilter = 'all';
  let activeFolderFilter = 'all'; // 'all' | 'unfiled' | <folderId>
  let searchQuery = '';
  let editingId = null;
  let selectedSplitId = null;
  let folderFormParentId = null;
  let folderFormRenameId = null;
  let draggedItemId = null;

  function loadCustomData() {
    try {
      const rawFolders = globalThis.localStorage?.getItem(FOLDERS_STORAGE_KEY);
      if (rawFolders !== null && rawFolders !== undefined) {
        const parsedF = JSON.parse(rawFolders);
        if (Array.isArray(parsedF)) {
          folders = parsedF.filter(f => f && typeof f.id === 'string' && typeof f.name === 'string');
        }
      } else {
        folders = STARTER_FOLDERS.map(x => ({ ...x }));
      }
    } catch {
      folders = STARTER_FOLDERS.map(x => ({ ...x }));
    }
    try {
      const rawItems = globalThis.localStorage?.getItem(ITEMS_STORAGE_KEY);
      if (rawItems !== null && rawItems !== undefined) {
        const parsed = JSON.parse(rawItems);
        if (Array.isArray(parsed)) {
          items = parsed.filter(it => it && typeof it.title === 'string' && typeof it.body === 'string');
        }
      } else {
        items = STARTER_ITEMS.map(x => ({ ...x }));
      }
    } catch {
      items = STARTER_ITEMS.map(x => ({ ...x }));
    }
    try {
      const rawPrefs = globalThis.localStorage?.getItem(PREFS_STORAGE_KEY);
      if (rawPrefs) {
        const p = JSON.parse(rawPrefs);
        prefs = {
          layout: VALID_LAYOUTS.includes(p.layout) ? p.layout : DEFAULT_PREFS.layout,
          cardStyle: VALID_STYLES.includes(p.cardStyle) ? p.cardStyle : DEFAULT_PREFS.cardStyle,
          textSize: VALID_SIZES.includes(p.textSize) ? p.textSize : DEFAULT_PREFS.textSize,
          sort: VALID_SORTS.includes(p.sort) ? p.sort : DEFAULT_PREFS.sort,
        };
      }
    } catch { }
  }

  function saveItems({ syncCloud = true } = {}) {
    try { globalThis.localStorage?.setItem(ITEMS_STORAGE_KEY, JSON.stringify(items)); } catch { }
    if (syncCloud) globalThis.JPAuth?.saveWorkspacePrefs?.({ customNotes: items });
  }

  function saveFolders({ syncCloud = true } = {}) {
    try { globalThis.localStorage?.setItem(FOLDERS_STORAGE_KEY, JSON.stringify(folders)); } catch { }
    if (syncCloud) globalThis.JPAuth?.saveWorkspacePrefs?.({ customFolders: folders });
  }

  function savePrefs({ syncCloud = true } = {}) {
    try { globalThis.localStorage?.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs)); } catch { }
    if (syncCloud) globalThis.JPAuth?.saveWorkspacePrefs?.({ customPrefs: prefs });
  }

  function getDescendantFolderIds(rootId) {
    const result = new Set([rootId]);
    let added = true;
    while (added) {
      added = false;
      for (const f of folders) {
        if (f.parentId && result.has(f.parentId) && !result.has(f.id)) {
          result.add(f.id);
          added = true;
        }
      }
    }
    return result;
  }

  function getFolderPathLabel(folderId) {
    if (!folderId) return '';
    const parts = [];
    let cur = folders.find(f => f.id === folderId);
    let guard = 0;
    while (cur && guard < 8) {
      parts.unshift(cur.name);
      cur = cur.parentId ? folders.find(f => f.id === cur.parentId) : null;
      guard++;
    }
    return parts.join(' / ');
  }

  function syncFolderSelectOptions(selectedVal = '') {
    const sel = $('custom-note-folder-select');
    if (!sel) return;
    const opts = ['<option value="">Unfiled (Root)</option>'];
    function appendLevel(parentId, depth) {
      const prefix = depth > 0 ? '\u00a0\u00a0'.repeat(depth) + '\u2514 ' : '';
      folders.filter(f => (f.parentId || null) === parentId).forEach(f => {
        opts.push(`<option value="${escHtml(f.id)}">${prefix}${escHtml(f.name)}</option>`);
        appendLevel(f.id, depth + 1);
      });
    }
    appendLevel(null, 0);
    sel.innerHTML = opts.join('');
    sel.value = selectedVal || '';
  }

  function renderFolderTree() {
    const treeEl = $('custom-folders-tree');
    if (!treeEl) return;
    const allCount = items.length;

    const rows = [
      `<div class="custom-folder-row${activeFolderFilter === 'all' ? ' is-active' : ''}" data-folder-select="all" data-folder-drop="" role="treeitem" aria-selected="${activeFolderFilter === 'all'}">
        <span class="custom-folder-chevron-spacer" aria-hidden="true"></span>
        <span class="custom-folder-icon" aria-hidden="true">&#128193;</span>
        <span class="custom-folder-name">All Items</span>
        <span class="custom-folder-count">${allCount}</span>
      </div>`,
    ];

    function renderBranch(parentId, depth) {
      const children = folders.filter(f => (f.parentId || null) === parentId);
      children.forEach(f => {
        const hasKids = folders.some(k => k.parentId === f.id);
        const branchIds = getDescendantFolderIds(f.id);
        const count = items.filter(it => it.folderId && branchIds.has(it.folderId)).length;
        const isActive = activeFolderFilter === f.id;
        const isExpanded = f.expanded !== false;
        const indentClass = depth > 0 ? ` is-depth-${Math.min(depth, 4)}` : '';
        rows.push(`<div class="custom-folder-row${isActive ? ' is-active' : ''}${indentClass}" data-folder-select="${escHtml(f.id)}" data-folder-drop="${escHtml(f.id)}" role="treeitem" aria-expanded="${isExpanded}" aria-selected="${isActive}">
          ${hasKids
            ? `<button class="custom-folder-toggle" type="button" data-folder-toggle="${escHtml(f.id)}" aria-label="${isExpanded ? 'Collapse' : 'Expand'} ${escHtml(f.name)}">${isExpanded ? '&#9662;' : '&#9656;'}</button>`
            : '<span class="custom-folder-chevron-spacer" aria-hidden="true"></span>'}
          <span class="custom-folder-icon" aria-hidden="true">&#128194;</span>
          <span class="custom-folder-name">${escHtml(f.name)}</span>
          <span class="custom-folder-count">${count}</span>
          <div class="custom-folder-row-actions">
            <button class="custom-folder-mini-btn" type="button" data-folder-add-sub="${escHtml(f.id)}" title="New subfolder inside ${escHtml(f.name)}" aria-label="New subfolder inside ${escHtml(f.name)}">+</button>
            <button class="custom-folder-mini-btn" type="button" data-folder-rename="${escHtml(f.id)}" title="Rename folder" aria-label="Rename ${escHtml(f.name)}">&#9998;</button>
            <button class="custom-folder-mini-btn is-danger" type="button" data-folder-delete="${escHtml(f.id)}" title="Delete folder" aria-label="Delete ${escHtml(f.name)}">&times;</button>
          </div>
        </div>`);
        if (hasKids && isExpanded) {
          renderBranch(f.id, depth + 1);
        }
      });
    }

    renderBranch(null, 0);
    treeEl.innerHTML = rows.join('');
    syncFolderSelectOptions($('custom-note-folder-select')?.value || '');
  }

  function escHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function highlightPlaceholders(rawText) {
    const escaped = escHtml(rawText || '');
    return escaped
      .replace(/(\[[^\]\n]{1,60}\]|\([^)\n]{1,60}\))/g, '<strong class="phone-script-var">$1</strong>')
      .replace(/\n/g, '<br>');
  }

  function getFilteredAndSorted() {
    const q = searchQuery.trim().toLowerCase();
    const folderIdsInBranch = (activeFolderFilter !== 'all' && activeFolderFilter !== 'unfiled')
      ? getDescendantFolderIds(activeFolderFilter)
      : null;
    const filtered = items.filter(it => {
      if (activeFolderFilter === 'unfiled') {
        if (it.folderId && folders.some(f => f.id === it.folderId)) return false;
      } else if (folderIdsInBranch) {
        if (!it.folderId || !folderIdsInBranch.has(it.folderId)) return false;
      }
      if (activeFilter === 'pinned' && !it.pinned) return false;
      if (activeFilter !== 'all' && activeFilter !== 'pinned' && it.category !== activeFilter) return false;
      if (!q) return true;
      return it.title.toLowerCase().includes(q)
        || it.body.toLowerCase().includes(q)
        || (it.tag && it.tag.toLowerCase().includes(q))
        || it.category.toLowerCase().includes(q);
    });
    const list = [...filtered];
    if (prefs.sort === 'pinned') {
      list.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    } else if (prefs.sort === 'recent') {
      list.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    } else if (prefs.sort === 'alpha') {
      list.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    }
    return list;
  }

  function syncPrefControls() {
    const stage = $('custom-notes-stage');
    if (stage?.dataset) {
      stage.dataset.layout = prefs.layout;
      stage.dataset.cardStyle = prefs.cardStyle;
      stage.dataset.textSize = prefs.textSize;
    }
    if ($('custom-pref-layout')) $('custom-pref-layout').value = prefs.layout;
    if ($('custom-pref-style')) $('custom-pref-style').value = prefs.cardStyle;
    if ($('custom-pref-size')) $('custom-pref-size').value = prefs.textSize;
    if ($('custom-pref-sort')) $('custom-pref-sort').value = prefs.sort;
  }

  function buildCardMarkup(it, idx, total) {
    const canReorder = prefs.sort === 'custom' && activeFilter === 'all' && activeFolderFilter === 'all' && !searchQuery.trim();
    const tagHtml = it.tag ? `<span class="custom-note-tag">${escHtml(it.tag)}</span>` : '';
    const folderPath = getFolderPathLabel(it.folderId);
    const folderBadge = folderPath ? `<span class="custom-note-folder-pill" title="Folder: ${escHtml(folderPath)}">&#128194; ${escHtml(folderPath)}</span>` : '';
    const isSelectedSplit = prefs.layout === 'split' && it.id === selectedSplitId;
    return `<article class="card custom-note-card${it.pinned ? ' is-pinned' : ''}${isSelectedSplit ? ' is-selected' : ''}" data-custom-id="${escHtml(it.id)}" draggable="true">
      <div class="custom-note-card-head">
        <div class="custom-note-meta">
          <span class="custom-drag-handle" aria-hidden="true" title="Drag onto a folder to categorize">&#8942;&#8942;</span>
          <span class="phone-script-badge">${escHtml(it.category)}</span>
          ${folderBadge}
          ${tagHtml}
        </div>
        <div class="custom-note-card-actions">
          <button class="btn btn-sm btn-ghost custom-icon-btn${it.pinned ? ' is-active' : ''}" type="button" data-custom-action="pin" data-id="${escHtml(it.id)}" aria-label="${it.pinned ? 'Unpin' : 'Pin'} ${escHtml(it.title)}" title="${it.pinned ? 'Unpin' : 'Pin to top'}">${it.pinned ? '&#9733;' : '&#9734;'}</button>
          ${canReorder ? `<button class="btn btn-sm btn-ghost custom-icon-btn" type="button" data-custom-action="up" data-id="${escHtml(it.id)}" ${idx === 0 ? 'disabled' : ''} aria-label="Move up" title="Move up">&uarr;</button>
          <button class="btn btn-sm btn-ghost custom-icon-btn" type="button" data-custom-action="down" data-id="${escHtml(it.id)}" ${idx === total - 1 ? 'disabled' : ''} aria-label="Move down" title="Move down">&darr;</button>` : ''}
          <button class="btn btn-sm btn-ghost" type="button" data-custom-action="edit" data-id="${escHtml(it.id)}">Edit</button>
          <button class="btn btn-sm btn-ghost" type="button" data-custom-action="share" data-id="${escHtml(it.id)}" title="Share to Team Library or directly to a teammate">Share</button>
          <button class="btn btn-sm btn-ghost" type="button" data-custom-action="clone" data-id="${escHtml(it.id)}">Clone</button>
          <button class="btn btn-sm btn-ghost custom-delete-btn" type="button" data-custom-action="delete" data-id="${escHtml(it.id)}" aria-label="Delete ${escHtml(it.title)}">Delete</button>
          <button class="btn btn-sm btn-primary" type="button" data-custom-action="copy" data-id="${escHtml(it.id)}">Copy</button>
        </div>
      </div>
      <h3 class="custom-note-title" data-custom-action="select" data-id="${escHtml(it.id)}">${escHtml(it.title)}</h3>
      <div class="custom-note-body">${highlightPlaceholders(it.body)}</div>
    </article>`;
  }

  function renderSplitReader(visibleItems) {
    const reader = $('custom-note-split-reader');
    if (!reader) return;
    if (prefs.layout !== 'split') {
      reader.hidden = true;
      return;
    }
    reader.hidden = false;
    const active = visibleItems.find(x => x.id === selectedSplitId) || visibleItems[0] || null;
    if (!active) {
      reader.innerHTML = '<div class="custom-notes-empty">Select or create a custom script or note to preview it here.</div>';
      return;
    }
    selectedSplitId = active.id;
    reader.innerHTML = `<div class="custom-split-reader-head">
      <div>
        <span class="phone-script-badge">${escHtml(active.category)}</span>
        <h3 class="custom-split-reader-title">${escHtml(active.title)}</h3>
      </div>
      <div class="custom-note-card-actions">
        <button class="btn btn-sm btn-ghost" type="button" data-custom-action="edit" data-id="${escHtml(active.id)}">Edit</button>
        <button class="btn btn-sm btn-ghost" type="button" data-custom-action="share" data-id="${escHtml(active.id)}">Share</button>
        <button class="btn btn-sm btn-primary" type="button" data-custom-action="copy" data-id="${escHtml(active.id)}">Copy Script</button>
      </div>
    </div>
    <div class="custom-split-reader-body">${highlightPlaceholders(active.body)}</div>`;
  }

  function renderCustomNotes() {
    syncPrefControls();
    renderFolderTree();
    globalThis.JPShiftScratchpad?.refreshCustomScripts?.();
    const listEl = $('custom-notes-list');
    const countEl = $('custom-notes-count');
    if (countEl) countEl.textContent = `${items.length} ${items.length === 1 ? 'item' : 'items'}`;
    if (!listEl) return;

    const visible = getFilteredAndSorted();
    if (visible.length === 0) {
      listEl.innerHTML = `<div class="custom-notes-empty">
        <p>${items.length === 0 ? 'No custom scripts or notes yet. Click "+ New Custom Item" to create your first one.' : 'No custom items match your current filter.'}</p>
      </div>`;
      renderSplitReader([]);
      return;
    }

    if (prefs.layout === 'columns') {
      const colsHtml = VALID_CATEGORIES.map(cat => {
        const colItems = visible.filter(x => x.category === cat);
        const inner = colItems.length
          ? colItems.map((it, i) => buildCardMarkup(it, i, colItems.length)).join('')
          : '<div class="custom-col-empty">No items in this column</div>';
        return `<div class="custom-notes-column">
          <div class="custom-notes-col-head"><span>${escHtml(cat)}</span><span>${colItems.length}</span></div>
          <div class="custom-notes-col-cards">${inner}</div>
        </div>`;
      }).join('');
      listEl.innerHTML = colsHtml;
      renderSplitReader([]);
      return;
    }

    if (prefs.layout === 'split' && !visible.some(x => x.id === selectedSplitId)) {
      selectedSplitId = visible[0].id;
    }
    listEl.innerHTML = visible.map((it, idx) => buildCardMarkup(it, idx, visible.length)).join('');
    renderSplitReader(visible);
  }

  function openEditor(itemId = null) {
    const editor = $('custom-note-editor');
    if (!editor) return;
    editingId = itemId;
    const existing = itemId ? items.find(x => x.id === itemId) : null;
    if ($('custom-editor-heading')) {
      $('custom-editor-heading').textContent = existing ? 'Edit Custom Script / Note' : 'New Custom Script / Note';
    }
    if ($('custom-note-title-input')) $('custom-note-title-input').value = existing?.title || '';
    if ($('custom-note-category-select')) $('custom-note-category-select').value = existing?.category || 'Script';
    syncFolderSelectOptions(existing ? (existing.folderId || '') : (activeFolderFilter !== 'all' && activeFolderFilter !== 'unfiled' ? activeFolderFilter : ''));
    if ($('custom-note-tag-input')) $('custom-note-tag-input').value = existing?.tag || '';
    if ($('custom-note-body-input')) $('custom-note-body-input').value = existing?.body || '';
    if ($('custom-note-delete-btn')) $('custom-note-delete-btn').hidden = !existing;
    if ($('custom-editor-error')) {
      $('custom-editor-error').hidden = true;
      $('custom-editor-error').textContent = '';
    }
    editor.hidden = false;
    $('custom-note-title-input')?.focus?.();
  }

  function closeEditor() {
    const editor = $('custom-note-editor');
    if (editor) editor.hidden = true;
    editingId = null;
  }

  function saveFromEditor() {
    const title = String($('custom-note-title-input')?.value || '').trim();
    const categoryRaw = String($('custom-note-category-select')?.value || 'Script');
    const category = VALID_CATEGORIES.includes(categoryRaw) ? categoryRaw : 'Script';
    const folderIdRaw = String($('custom-note-folder-select')?.value || '').trim();
    const folderId = folderIdRaw && folders.some(f => f.id === folderIdRaw) ? folderIdRaw : null;
    const tag = String($('custom-note-tag-input')?.value || '').trim().slice(0, 32);
    const body = String($('custom-note-body-input')?.value || '').trim();
    const errEl = $('custom-editor-error');
    if (!title || !body) {
      if (errEl) {
        errEl.textContent = 'Please enter both a title and script/note content.';
        errEl.hidden = false;
      }
      return false;
    }
    const nowIso = new Date().toISOString();
    if (editingId) {
      const idx = items.findIndex(x => x.id === editingId);
      if (idx !== -1) {
        items[idx] = { ...items[idx], title, category, folderId, tag, body, updatedAt: nowIso };
      }
    } else {
      const newId = 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
      items.unshift({ id: newId, title, category, folderId, tag, body, pinned: false, updatedAt: nowIso });
      selectedSplitId = newId;
    }
    saveItems();
    closeEditor();
    renderCustomNotes();
    return true;
  }

  function moveItem(id, delta) {
    const idx = items.findIndex(x => x.id === id);
    if (idx === -1) return;
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    const [moved] = items.splice(idx, 1);
    items.splice(target, 0, moved);
    saveItems();
    renderCustomNotes();
  }

  function deleteCustomItem(itemId) {
    const idx = items.findIndex(x => x.id === itemId);
    if (idx === -1) return false;
    items.splice(idx, 1);
    if (editingId === itemId) closeEditor();
    if (selectedSplitId === itemId) selectedSplitId = items[0]?.id || null;
    saveItems();
    renderCustomNotes();
    return true;
  }

  async function handleStageClick(event) {
    const btn = event.target?.closest?.('[data-custom-action]');
    if (!btn) return;
    const action = btn.dataset?.customAction;
    const id = btn.dataset?.id;
    const item = items.find(x => x.id === id);
    if (!item) return;

    if (action === 'select') {
      selectedSplitId = id;
      renderCustomNotes();
    } else if (action === 'pin') {
      item.pinned = !item.pinned;
      saveItems();
      renderCustomNotes();
    } else if (action === 'up') {
      moveItem(id, -1);
    } else if (action === 'down') {
      moveItem(id, 1);
    } else if (action === 'edit') {
      openEditor(id);
    } else if (action === 'share') {
      openShareNoteModal(item);
    } else if (action === 'delete') {
      deleteCustomItem(id);
    } else if (action === 'clone') {
      const cloned = {
        ...item,
        id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
        title: `${item.title} (Copy)`.slice(0, 100),
        pinned: false,
        updatedAt: new Date().toISOString(),
      };
      items.unshift(cloned);
      saveItems();
      renderCustomNotes();
    } else if (action === 'copy') {
      try {
        if (navigator?.clipboard?.writeText) await navigator.clipboard.writeText(item.body);
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = orig; }, 1500);
      } catch { }
    }
  }

  loadCustomData();
  renderCustomNotes();

  if ($('custom-note-new-btn')) $('custom-note-new-btn').onclick = () => openEditor(null);
  if ($('custom-note-cancel-btn')) $('custom-note-cancel-btn').onclick = closeEditor;
  if ($('custom-note-delete-btn')) {
    $('custom-note-delete-btn').onclick = () => {
      if (!editingId) return;
      items = items.filter(x => x.id !== editingId);
      saveItems();
      closeEditor();
      renderCustomNotes();
    };
  }
  if ($('custom-note-editor')) {
    $('custom-note-editor').addEventListener('submit', e => {
      e.preventDefault();
      saveFromEditor();
    });
  }
  if ($('custom-notes-search')) {
    $('custom-notes-search').addEventListener('input', e => {
      searchQuery = e.target.value || '';
      renderCustomNotes();
    });
  }
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('#custom-notes-filter-chips [data-custom-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeFilter = btn.dataset?.customFilter || 'all';
        document.querySelectorAll('#custom-notes-filter-chips [data-custom-filter]').forEach(b => {
          const on = (b.dataset?.customFilter || 'all') === activeFilter;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        renderCustomNotes();
      });
    });
  }
  if ($('custom-pref-layout')) {
    $('custom-pref-layout').addEventListener('change', e => {
      prefs.layout = VALID_LAYOUTS.includes(e.target.value) ? e.target.value : 'cards';
      savePrefs();
      renderCustomNotes();
    });
  }
  if ($('custom-pref-style')) {
    $('custom-pref-style').addEventListener('change', e => {
      prefs.cardStyle = VALID_STYLES.includes(e.target.value) ? e.target.value : 'default';
      savePrefs();
      renderCustomNotes();
    });
  }
  if ($('custom-pref-size')) {
    $('custom-pref-size').addEventListener('change', e => {
      prefs.textSize = VALID_SIZES.includes(e.target.value) ? e.target.value : 'md';
      savePrefs();
      renderCustomNotes();
    });
  }
  if ($('custom-pref-sort')) {
    $('custom-pref-sort').addEventListener('change', e => {
      prefs.sort = VALID_SORTS.includes(e.target.value) ? e.target.value : 'custom';
      savePrefs();
      renderCustomNotes();
    });
  }
  if ($('custom-notes-stage')) {
    $('custom-notes-stage').addEventListener('click', handleStageClick);
  }
  if ($('custom-note-export-btn')) {
    $('custom-note-export-btn').onclick = () => {
      try {
        const blob = new Blob([JSON.stringify({ version: 2, items, folders, prefs }, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'jp-workspace-custom-scripts.json';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } catch { }
    };
  }
  function decodeHtmlEntities(str) {
    return String(str || '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'");
  }

  function htmlToStructuredLines(htmlStr) {
    const cleaned = String(htmlStr || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<h1[^>]*>([\s\S]*?)<\/h1>/gi, (_, t) => `\n# ${decodeHtmlEntities(t.replace(/<[^>]+>/g, '')).trim()}\n`)
      .replace(/<h[2-6][^>]*>([\s\S]*?)<\/h[2-6]>/gi, (_, t) => `\n## ${decodeHtmlEntities(t.replace(/<[^>]+>/g, '')).trim()}\n`)
      .replace(/<(?:p|div|li|tr|br)\b[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, '');
    return decodeHtmlEntities(cleaned);
  }

  function decodeQuotedPrintable(str) {
    const unfolded = String(str || '').replace(/=\r?\n/g, '');
    const pctEncoded = unfolded.replace(/%/g, '%25').replace(/=([0-9A-Fa-f]{2})/g, '%$1');
    try {
      return decodeURIComponent(pctEncoded);
    } catch {
      return unfolded.replace(/=([0-9A-Fa-f]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    }
  }

  function extractMhtHtml(rawText) {
    const text = String(rawText || '');
    const boundaryMatch = text.match(/boundary="?([^"\r\n;]+)"?/i);
    const parts = boundaryMatch ? text.split('--' + boundaryMatch[1]) : [text];
    for (const part of parts) {
      if (!/Content-Type:\s*text\/html/i.test(part)) continue;
      const splitIdx = part.search(/\r?\n\r?\n/);
      if (splitIdx === -1) continue;
      const headers = part.slice(0, splitIdx);
      let body = part.slice(splitIdx).replace(/^\r?\n\r?\n/, '');
      if (/Content-Transfer-Encoding:\s*quoted-printable/i.test(headers)) {
        body = decodeQuotedPrintable(body);
      } else if (/Content-Transfer-Encoding:\s*base64/i.test(headers)) {
        try {
          const bin = atob(body.replace(/\s+/g, ''));
          const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
          body = new TextDecoder('utf-8').decode(bytes);
        } catch { }
      }
      if (body.trim()) return body;
    }
    return decodeQuotedPrintable(text);
  }

  function importStructuredText(rawText, filename = '', { mode = 'merge' } = {}) {
    const textInput = String(rawText || '').trim();
    if (!textInput) return { importedCount: 0, folderCount: 0 };

    const lowerName = String(filename || '').toLowerCase();
    if (lowerName.endsWith('.url') || /^\[InternetShortcut\]/im.test(textInput)) {
      return { importedCount: 0, folderCount: 0, error: 'internet_shortcut' };
    }

    if (lowerName.endsWith('.json') || textInput.startsWith('{') || textInput.startsWith('[')) {
      try {
        const parsed = JSON.parse(textInput);
        const importedFolders = Array.isArray(parsed?.folders) ? parsed.folders : [];
        if (importedFolders.length) {
          importedFolders.forEach(f => {
            if (f?.id && f?.name && !folders.some(ex => ex.id === f.id)) {
              folders.push({ id: String(f.id), name: String(f.name).slice(0, 40), parentId: f.parentId || null, expanded: f.expanded !== false });
            }
          });
          saveFolders();
        }
        const imported = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : [];
        if (imported.length) {
          const valid = imported
            .filter(it => it && typeof it.title === 'string' && typeof it.body === 'string')
            .map(it => ({
              id: String(it.id || ('custom-' + Math.random().toString(36).slice(2, 8))),
              title: it.title.trim().slice(0, 100),
              category: VALID_CATEGORIES.includes(it.category) ? it.category : 'Script',
              folderId: it.folderId || null,
              tag: String(it.tag || '').trim().slice(0, 32),
              body: it.body.trim(),
              pinned: Boolean(it.pinned),
              updatedAt: it.updatedAt || new Date().toISOString(),
            }));
          if (valid.length) {
            if (mode === 'replace' || items.length === 0) {
              items = valid;
            } else {
              // Non-destructive merge: preserve existing items, update matching IDs, append new items
              const byId = new Map(items.map((it, i) => [it.id, i]));
              for (const entry of valid) {
                if (byId.has(entry.id)) {
                  items[byId.get(entry.id)] = entry;
                } else {
                  items.push(entry);
                  byId.set(entry.id, items.length - 1);
                }
              }
            }
            prefs.sort = 'custom';
            saveItems();
            savePrefs();
            renderCustomNotes();
            return { importedCount: valid.length, folderCount: importedFolders.length, merged: mode !== 'replace' };
          }
        }
      } catch { }
    }

    const isMht = lowerName.endsWith('.mht') || lowerName.endsWith('.mhtml') || (/^MIME-Version:/im.test(textInput) && /Content-Type:\s*text\/html/i.test(textInput));
    const htmlSource = isMht ? extractMhtHtml(textInput) : textInput;
    const normalizedText = (isMht || lowerName.endsWith('.html') || lowerName.endsWith('.htm') || /<(?:html|body|h1|h2|p|div)\b/i.test(htmlSource))
      ? htmlToStructuredLines(htmlSource)
      : textInput;

    const lines = normalizedText.replace(/\r\n?/g, '\n').split('\n');
    const hasMarkdownHeadings = lines.some(l => /^#{1,3}\s+\S/.test(l.trim()));
    const newItems = [];
    let currentFolderId = null;
    let foldersCreated = 0;

    const ensureFolderByName = name => {
      const clean = String(name || '').trim().slice(0, 40);
      if (!clean) return null;
      const existing = folders.find(f => f.name.toLowerCase() === clean.toLowerCase() && !f.parentId);
      if (existing) return existing.id;
      const created = {
        id: 'folder-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
        name: clean,
        parentId: null,
        expanded: true,
      };
      folders.push(created);
      foldersCreated++;
      return created.id;
    };

    if (hasMarkdownHeadings) {
      let curTitle = '';
      let curBody = [];
      const flushHeadingItem = () => {
        const bodyText = curBody.join('\n').trim();
        if (curTitle && bodyText) {
          newItems.push({
            id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
            title: curTitle.slice(0, 100),
            category: 'Script',
            folderId: currentFolderId,
            tag: 'Imported',
            body: bodyText,
            pinned: false,
            updatedAt: new Date().toISOString(),
          });
        }
        curTitle = '';
        curBody = [];
      };
      for (const rawLine of lines) {
        const trimmed = rawLine.trim();
        if (/^#\s+/.test(trimmed)) {
          flushHeadingItem();
          currentFolderId = ensureFolderByName(trimmed.replace(/^#\s+/, ''));
        } else if (/^#{2,3}\s+/.test(trimmed)) {
          flushHeadingItem();
          curTitle = trimmed.replace(/^#{2,3}\s+/, '').trim();
        } else if (/^(?:---+|===+|\*\*\*+)$/.test(trimmed)) {
          flushHeadingItem();
        } else {
          if (!curTitle && trimmed) curTitle = trimmed.slice(0, 100);
          else if (curTitle) curBody.push(rawLine);
        }
      }
      flushHeadingItem();
    } else {
      const baseFolderName = filename ? filename.replace(/\.[^.]+$/, '').trim() : '';
      if (baseFolderName) currentFolderId = ensureFolderByName(baseFolderName);
      const chunks = normalizedText
        .replace(/\r\n?/g, '\n')
        .split(/\n\s*(?:---+|\*\*\*+|===+)\s*\n|\n{2,}/)
        .map(c => c.trim())
        .filter(Boolean);
      chunks.forEach((chunk, idx) => {
        const chunkLines = chunk.split('\n').map(l => l.trimEnd());
        const firstLine = chunkLines[0].trim();
        let title = '';
        let body = '';
        if (chunkLines.length > 1 && firstLine.length <= 80) {
          title = firstLine.replace(/:$/, '').trim();
          body = chunkLines.slice(1).join('\n').trim();
        } else {
          title = `${baseFolderName || 'Imported Note'} ${idx + 1}`.slice(0, 100);
          body = chunk;
        }
        if (title && body) {
          newItems.push({
            id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
            title: title.slice(0, 100),
            category: 'Note',
            folderId: currentFolderId,
            tag: 'Imported',
            body,
            pinned: false,
            updatedAt: new Date().toISOString(),
          });
        }
      });
    }

    if (newItems.length > 0) {
      // Preserve exact OneNote/Notepad top-to-bottom order
      items = [...newItems, ...items];
      prefs.sort = 'custom';
      saveFolders();
      saveItems();
      savePrefs();
      renderCustomNotes();
    }
    return { importedCount: newItems.length, folderCount: foldersCreated };
  }

  const showImportFeedback = msg => {
    const el = $('custom-import-feedback');
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
  };

  if ($('custom-note-paste-import-btn') && $('custom-note-paste-importer')) {
    $('custom-note-paste-import-btn').onclick = () => {
      const box = $('custom-note-paste-importer');
      box.hidden = !box.hidden;
      showImportFeedback('');
      if (!box.hidden) $('custom-paste-import-input')?.focus?.();
    };
  }
  if ($('custom-paste-import-close') && $('custom-note-paste-importer')) {
    $('custom-paste-import-close').onclick = () => {
      showImportFeedback('');
      $('custom-note-paste-importer').hidden = true;
    };
  }
  if ($('custom-paste-import-input')) {
    $('custom-paste-import-input').addEventListener('paste', e => {
      const html = e.clipboardData?.getData?.('text/html') || '';
      if (!html || !/<h[1-6]\b/i.test(html)) return;
      const converted = htmlToStructuredLines(html).replace(/\n{3,}/g, '\n\n').trim();
      if (!converted) return;
      e.preventDefault();
      const inputEl = $('custom-paste-import-input');
      const start = inputEl.selectionStart ?? inputEl.value.length;
      const end = inputEl.selectionEnd ?? inputEl.value.length;
      inputEl.value = inputEl.value.slice(0, start) + converted + inputEl.value.slice(end);
      showImportFeedback('');
    });
  }
  if ($('custom-paste-import-apply')) {
    $('custom-paste-import-apply').onclick = () => {
      const raw = $('custom-paste-import-input')?.value || '';
      const res = importStructuredText(raw, '');
      if (res.error === 'internet_shortcut') {
        showImportFeedback('That is a OneDrive/SharePoint shortcut (.url), not note content. Open the page in OneNote, press Ctrl+A then Ctrl+C, and paste it here (or File > Export > Web Page .html/.mht).');
        return;
      }
      if (res.importedCount > 0 && $('custom-note-paste-importer')) {
        showImportFeedback('');
        $('custom-paste-import-input').value = '';
        $('custom-note-paste-importer').hidden = true;
      } else if (!raw.trim()) {
        showImportFeedback('Paste your OneNote or Notepad text above first.');
      }
    };
  }

  if ($('custom-note-import-btn') && $('custom-note-import-file')) {
    $('custom-note-import-btn').onclick = () => $('custom-note-import-file').click();
    $('custom-note-import-file').addEventListener('change', async e => {
      const file = e.target?.files?.[0];
      if (!file) return;
      try {
        const res = importStructuredText(await file.text(), file.name || '');
        if (res.error === 'internet_shortcut' && $('custom-note-paste-importer')) {
          $('custom-note-paste-importer').hidden = false;
          showImportFeedback('That file is a OneDrive/SharePoint shortcut (.url), not your actual notes. Open it in OneNote, press Ctrl+A then Ctrl+C, and paste it below (or export from OneNote as .html or .mht).');
          $('custom-paste-import-input')?.focus?.();
        } else if (res.importedCount > 0) {
          showImportFeedback('');
        }
      } catch { }
      e.target.value = '';
    });
  }

  function createFolder(name, parentId = null) {
    const clean = String(name || '').trim().slice(0, 40);
    if (!clean) return null;
    const validParent = parentId && folders.some(f => f.id === parentId) ? parentId : null;
    if (validParent) {
      const parent = folders.find(f => f.id === validParent);
      if (parent) parent.expanded = true;
    }
    const created = {
      id: 'folder-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      name: clean,
      parentId: validParent,
      expanded: true,
    };
    folders.push(created);
    saveFolders();
    renderCustomNotes();
    return created;
  }

  function deleteFolder(folderId) {
    const target = folders.find(f => f.id === folderId);
    if (!target) return false;
    const fallbackParent = target.parentId || null;
    folders.forEach(f => {
      if (f.parentId === folderId) f.parentId = fallbackParent;
    });
    items.forEach(it => {
      if (it.folderId === folderId) it.folderId = fallbackParent;
    });
    folders = folders.filter(f => f.id !== folderId);
    if (activeFolderFilter === folderId) activeFolderFilter = 'all';
    saveFolders();
    saveItems();
    renderCustomNotes();
    return true;
  }

  function assignItemFolder(itemId, folderId) {
    const item = items.find(it => it.id === itemId);
    if (!item) return false;
    const nextFolderId = folderId && folders.some(f => f.id === folderId) ? folderId : null;
    item.folderId = nextFolderId;
    item.updatedAt = new Date().toISOString();
    saveItems();
    renderCustomNotes();
    if ($('custom-notes-status')) {
      const destLabel = nextFolderId ? getFolderPathLabel(nextFolderId) : 'Unfiled';
      $('custom-notes-status').textContent = `Moved "${item.title}" to ${destLabel}.`;
    }
    return true;
  }

  function openInlineFolderForm({ parentId = null, renameId = null } = {}) {
    const form = $('custom-folder-inline-form');
    const inp = $('custom-folder-name-input');
    const lbl = $('custom-folder-form-label');
    const saveBtn = $('custom-folder-save-btn');
    if (!form || !inp) return;
    folderFormParentId = parentId;
    folderFormRenameId = renameId;
    if (renameId) {
      const existing = folders.find(f => f.id === renameId);
      if (lbl) lbl.textContent = 'Rename Folder';
      if (saveBtn) saveBtn.textContent = 'Save';
      inp.value = existing?.name || '';
    } else if (parentId) {
      const parent = folders.find(f => f.id === parentId);
      if (lbl) lbl.textContent = `Subfolder in ${parent?.name || 'Folder'}`;
      if (saveBtn) saveBtn.textContent = 'Add';
      inp.value = '';
    } else {
      if (lbl) lbl.textContent = 'New Folder';
      if (saveBtn) saveBtn.textContent = 'Add';
      inp.value = '';
    }
    form.hidden = false;
    inp.focus?.();
  }

  function closeInlineFolderForm() {
    const form = $('custom-folder-inline-form');
    if (form) form.hidden = true;
    folderFormParentId = null;
    folderFormRenameId = null;
  }

  if ($('custom-folder-new-btn')) {
    $('custom-folder-new-btn').onclick = () => openInlineFolderForm({ parentId: null, renameId: null });
  }
  if ($('custom-folder-cancel-btn')) {
    $('custom-folder-cancel-btn').onclick = closeInlineFolderForm;
  }
  if ($('custom-folder-inline-form')) {
    $('custom-folder-inline-form').addEventListener('submit', e => {
      e.preventDefault();
      const val = String($('custom-folder-name-input')?.value || '').trim();
      if (!val) return;
      if (folderFormRenameId) {
        const target = folders.find(f => f.id === folderFormRenameId);
        if (target) {
          target.name = val.slice(0, 40);
          saveFolders();
          renderCustomNotes();
        }
      } else {
        createFolder(val, folderFormParentId);
      }
      closeInlineFolderForm();
    });
  }
  if ($('custom-folders-tree')) {
    $('custom-folders-tree').addEventListener('click', e => {
      const toggleBtn = e.target?.closest?.('[data-folder-toggle]');
      if (toggleBtn) {
        e.stopPropagation();
        const f = folders.find(x => x.id === toggleBtn.dataset.folderToggle);
        if (f) {
          f.expanded = f.expanded === false;
          saveFolders();
          renderFolderTree();
        }
        return;
      }
      const addSubBtn = e.target?.closest?.('[data-folder-add-sub]');
      if (addSubBtn) {
        e.stopPropagation();
        openInlineFolderForm({ parentId: addSubBtn.dataset.folderAddSub, renameId: null });
        return;
      }
      const renameBtn = e.target?.closest?.('[data-folder-rename]');
      if (renameBtn) {
        e.stopPropagation();
        openInlineFolderForm({ parentId: null, renameId: renameBtn.dataset.folderRename });
        return;
      }
      const delBtn = e.target?.closest?.('[data-folder-delete]');
      if (delBtn) {
        e.stopPropagation();
        deleteFolder(delBtn.dataset.folderDelete);
        return;
      }
      const row = e.target?.closest?.('[data-folder-select]');
      if (row) {
        activeFolderFilter = row.dataset.folderSelect || 'all';
        renderCustomNotes();
      }
    });
    $('custom-folders-tree').addEventListener('dragover', e => {
      const dropRow = e.target?.closest?.('[data-folder-drop]');
      if (!dropRow) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      dropRow.classList.add('is-drop-target');
    });
    $('custom-folders-tree').addEventListener('dragleave', e => {
      const dropRow = e.target?.closest?.('[data-folder-drop]');
      if (dropRow) dropRow.classList.remove('is-drop-target');
    });
    $('custom-folders-tree').addEventListener('drop', e => {
      const dropRow = e.target?.closest?.('[data-folder-drop]');
      if (!dropRow) return;
      e.preventDefault();
      dropRow.classList.remove('is-drop-target');
      const itemId = e.dataTransfer?.getData?.('text/plain') || draggedItemId;
      if (itemId) assignItemFolder(itemId, dropRow.dataset.folderDrop || null);
      draggedItemId = null;
    });
    $('custom-folders-tree').addEventListener('contextmenu', e => {
      const row = e.target?.closest?.('[data-folder-select]');
      const folderId = row?.dataset?.folderSelect;
      if (!folderId || folderId === 'all') return;
      e.preventDefault();
      openFolderContextMenu(folderId, e.clientX, e.clientY);
    });
  }

  let contextMenuFolderId = null;
  function closeFolderContextMenu() {
    const menu = $('custom-folder-context-menu');
    if (menu) menu.hidden = true;
    contextMenuFolderId = null;
  }

  function openFolderContextMenu(folderId, x, y) {
    const menu = $('custom-folder-context-menu');
    if (!menu) return;
    contextMenuFolderId = folderId;
    menu.hidden = false;
    const vw = globalThis.window?.innerWidth || 1280;
    const vh = globalThis.window?.innerHeight || 800;
    const left = Math.max(8, Math.min(Number(x) || 0, vw - 190));
    const top = Math.max(8, Math.min(Number(y) || 0, vh - 150));
    if (menu.style) {
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
    }
  }

  if ($('custom-ctx-new-sub')) {
    $('custom-ctx-new-sub').onclick = () => {
      const targetId = contextMenuFolderId;
      closeFolderContextMenu();
      if (targetId) openInlineFolderForm({ parentId: targetId, renameId: null });
    };
  }
  if ($('custom-ctx-rename')) {
    $('custom-ctx-rename').onclick = () => {
      const targetId = contextMenuFolderId;
      closeFolderContextMenu();
      if (targetId) openInlineFolderForm({ parentId: null, renameId: targetId });
    };
  }
  if ($('custom-ctx-delete')) {
    $('custom-ctx-delete').onclick = () => {
      const targetId = contextMenuFolderId;
      closeFolderContextMenu();
      if (targetId) deleteFolder(targetId);
    };
  }
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('click', e => {
      const menu = $('custom-folder-context-menu');
      if (menu && !menu.hidden && (!e.target || !menu.contains?.(e.target))) {
        closeFolderContextMenu();
      }
      const noteMenu = $('custom-note-context-menu');
      if (noteMenu && !noteMenu.hidden && (!e.target || !noteMenu.contains?.(e.target))) {
        closeNoteContextMenu();
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closeFolderContextMenu();
        closeNoteContextMenu();
      }
    });
  }
  if ($('custom-notes-stage')) {
    $('custom-notes-stage').addEventListener('dragstart', e => {
      const card = e.target?.closest?.('[data-custom-id]');
      if (!card) return;
      draggedItemId = card.dataset.customId;
      card.classList.add('is-dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedItemId);
      }
    });
    $('custom-notes-stage').addEventListener('dragend', e => {
      draggedItemId = null;
      const card = e.target?.closest?.('[data-custom-id]');
      if (card) card.classList.remove('is-dragging');
      document.querySelectorAll?.('#custom-folders-tree .is-drop-target').forEach(el => el.classList.remove('is-drop-target'));
    });
    $('custom-notes-stage').addEventListener('contextmenu', e => {
      const card = e.target?.closest?.('[data-custom-id]');
      const itemId = card?.dataset?.customId;
      if (!itemId) return;
      e.preventDefault();
      openNoteContextMenu(itemId, e.clientX, e.clientY);
    });
  }

  let contextMenuNoteId = null;
  function closeNoteContextMenu() {
    const menu = $('custom-note-context-menu');
    if (menu) menu.hidden = true;
    contextMenuNoteId = null;
  }

  function openNoteContextMenu(itemId, x, y) {
    closeFolderContextMenu();
    const menu = $('custom-note-context-menu');
    if (!menu) return;
    contextMenuNoteId = itemId;
    const folderListEl = $('custom-note-ctx-folders');
    if (folderListEl) {
      const item = items.find(it => it.id === itemId);
      const currentFolderId = item?.folderId || '';
      const opts = [
        `<button class="custom-ctx-item${currentFolderId === '' ? ' is-current' : ''}" type="button" role="menuitem" data-note-move-folder="">None (All Items)</button>`,
      ];
      function appendCtxFolders(parentId, depth) {
        const pad = depth > 0 ? '\u00a0\u00a0'.repeat(depth) + '\u2514 ' : '';
        folders.filter(f => (f.parentId || null) === parentId).forEach(f => {
          opts.push(`<button class="custom-ctx-item${currentFolderId === f.id ? ' is-current' : ''}" type="button" role="menuitem" data-note-move-folder="${escHtml(f.id)}">${pad}${escHtml(f.name)}</button>`);
          appendCtxFolders(f.id, depth + 1);
        });
      }
      appendCtxFolders(null, 0);
      folderListEl.innerHTML = opts.join('');
    }
    menu.hidden = false;
    const vw = globalThis.window?.innerWidth || 1280;
    const vh = globalThis.window?.innerHeight || 800;
    const left = Math.max(8, Math.min(Number(x) || 0, vw - 220));
    const top = Math.max(8, Math.min(Number(y) || 0, vh - 260));
    if (menu.style) {
      menu.style.left = `${left}px`;
      menu.style.top = `${top}px`;
    }
  }

  if ($('custom-note-ctx-rename')) {
    $('custom-note-ctx-rename').onclick = () => {
      const id = contextMenuNoteId;
      closeNoteContextMenu();
      if (id) openEditor(id);
    };
  }
  if ($('custom-note-ctx-clone')) {
    $('custom-note-ctx-clone').onclick = () => {
      const id = contextMenuNoteId;
      closeNoteContextMenu();
      const item = items.find(x => x.id === id);
      if (item) {
        items.unshift({
          ...item,
          id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
          title: `${item.title} (Copy)`.slice(0, 100),
          pinned: false,
          updatedAt: new Date().toISOString(),
        });
        saveItems();
        renderCustomNotes();
      }
    };
  }
  if ($('custom-note-ctx-delete')) {
    $('custom-note-ctx-delete').onclick = () => {
      const id = contextMenuNoteId;
      closeNoteContextMenu();
      if (id) deleteCustomItem(id);
    };
  }
  if ($('custom-note-ctx-folders')) {
    $('custom-note-ctx-folders').addEventListener('click', e => {
      const btn = e.target?.closest?.('[data-note-move-folder]');
      if (!btn) return;
      const id = contextMenuNoteId;
      const folderId = btn.dataset.noteMoveFolder || null;
      closeNoteContextMenu();
      if (id) assignItemFolder(id, folderId);
    });
  }

  // --- Custom Scripts & Notes First-Visit Spotlight Tour ---
  const CUSTOM_TOUR_DISMISS_KEY = 'jp-workspace.custom-tour-dismissed.v1';
  const CUSTOM_TOUR_STEPS = [
    {
      step: 1,
      targetId: 'custom-note-new-btn',
      tag: 'Create',
      title: 'Create Custom Scripts & Notes',
      description: 'Click + New Custom Item to write your own call script, personal note, or quick snippet. Wrap placeholders like [Customer Name] or (XXXX) to highlight them while reading.',
    },
    {
      step: 2,
      targetId: 'custom-folders-panel',
      tag: 'Folder Tree & Drag-Drop',
      title: 'Organize with Nested Folders',
      description: 'Create folders and subfolders (+ inside any folder) in the tree panel, or drag and drop any card directly onto a folder to categorize it cleanly.',
    },
    {
      step: 3,
      targetId: 'custom-notes-filter-chips',
      tag: 'Tabs & Filter',
      title: 'Filter Tabs & Pinned Favorites',
      description: 'Switch between All, Pinned, Scripts, Notes, and Snippets tabs, or type in the search box to find any saved item instantly.',
    },
    {
      step: 4,
      targetId: 'custom-pref-layout',
      tag: 'Layout Variations',
      title: 'Choose Your Preferred Layout',
      description: 'Switch between Cards Grid (2-column), Compact List, Split Studio (list + large live-call reader), or Category Columns to match how you work.',
    },
    {
      step: 5,
      targetId: 'custom-pref-style',
      tag: 'Card Style & Size',
      title: 'Personalize Card Style & Text Size',
      description: 'Pick Clean Surface, Accent Strip, or Soft Tinted cards and adjust Text Size (Small, Medium, Large) for effortless reading during live calls.',
    },
    {
      step: 6,
      targetId: 'custom-pref-sort',
      tag: 'Arrangement',
      title: 'Arrange & Reorder Items',
      description: 'Use Custom Order with the Up/Down arrows on each card to place your top scripts first, or sort by Pinned First, Recently Updated, or A to Z.',
    },
    {
      step: 7,
      targetId: 'custom-note-export-btn',
      tag: 'Backup',
      title: 'Export & Import Anytime',
      description: 'Back up all your custom scripts, notes, folders, and layout preferences to a JSON file, or import them onto another browser in one click.',
    },
  ];
  let customTourOpen = false;
  let customTourStepIdx = 0;

  function isCustomTourDismissed() {
    try {
      return globalThis.localStorage?.getItem(CUSTOM_TOUR_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  }

  function setCustomTourDismissed(flag) {
    try {
      if (flag) globalThis.localStorage?.setItem(CUSTOM_TOUR_DISMISS_KEY, '1');
      else globalThis.localStorage?.removeItem(CUSTOM_TOUR_DISMISS_KEY);
    } catch { }
  }

  function clearCustomTourHighlights() {
    CUSTOM_TOUR_STEPS.forEach(s => $(s.targetId)?.classList?.remove?.('is-tour-highlighted'));
  }

  function renderCustomTourStep() {
    const total = CUSTOM_TOUR_STEPS.length;
    customTourStepIdx = Math.max(0, Math.min(total - 1, customTourStepIdx));
    const stepObj = CUSTOM_TOUR_STEPS[customTourStepIdx];
    clearCustomTourHighlights();
    const target = $(stepObj.targetId);
    if (target) {
      target.classList?.add?.('is-tour-highlighted');
      target.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    }
    const card = $('custom-tour-card');
    if (card?.dataset) card.dataset.customTourStep = String(stepObj.step);
    if ($('custom-tour-step-badge')) $('custom-tour-step-badge').textContent = `Step ${stepObj.step} of ${total}`;
    if ($('custom-tour-target-tag')) $('custom-tour-target-tag').textContent = stepObj.tag;
    if ($('custom-tour-title')) $('custom-tour-title').textContent = stepObj.title;
    if ($('custom-tour-desc')) $('custom-tour-desc').textContent = stepObj.description;
    if ($('custom-tour-prev-btn')) $('custom-tour-prev-btn').disabled = customTourStepIdx === 0;
    if ($('custom-tour-next-btn')) $('custom-tour-next-btn').textContent = customTourStepIdx === total - 1 ? 'Finish Guide' : 'Next';
    if ($('custom-tour-never-again')) $('custom-tour-never-again').checked = isCustomTourDismissed();
    const dotsEl = $('custom-tour-dots');
    if (dotsEl) {
      dotsEl.innerHTML = CUSTOM_TOUR_STEPS.map((s, idx) => {
        const cls = idx === customTourStepIdx ? 'phone-tour-dot is-active' : idx < customTourStepIdx ? 'phone-tour-dot is-done' : 'phone-tour-dot';
        return `<button class="${cls}" type="button" data-custom-tour-dot="${idx}" aria-label="Go to step ${s.step}"></button>`;
      }).join('');
    }
  }

  function startCustomTour({ force = false } = {}) {
    if (!force && isCustomTourDismissed()) return false;
    const overlay = $('custom-tour-overlay');
    if (!overlay) return false;
    customTourOpen = true;
    customTourStepIdx = 0;
    overlay.hidden = false;
    renderCustomTourStep();
    return true;
  }

  function closeCustomTour({ persistDismiss = false } = {}) {
    if (persistDismiss || $('custom-tour-never-again')?.checked) {
      setCustomTourDismissed(true);
    }
    customTourOpen = false;
    clearCustomTourHighlights();
    if ($('custom-tour-overlay')) $('custom-tour-overlay').hidden = true;
  }

  if ($('custom-tour-replay-btn')) $('custom-tour-replay-btn').onclick = () => startCustomTour({ force: true });
  if ($('custom-tour-close-btn')) $('custom-tour-close-btn').onclick = () => closeCustomTour();
  if ($('custom-tour-backdrop')) $('custom-tour-backdrop').onclick = () => closeCustomTour();
  if ($('custom-tour-dismiss-forever-btn')) $('custom-tour-dismiss-forever-btn').onclick = () => closeCustomTour({ persistDismiss: true });
  if ($('custom-tour-prev-btn')) {
    $('custom-tour-prev-btn').onclick = () => {
      if (customTourStepIdx > 0) {
        customTourStepIdx -= 1;
        renderCustomTourStep();
      }
    };
  }
  if ($('custom-tour-next-btn')) {
    $('custom-tour-next-btn').onclick = () => {
      if (customTourStepIdx >= CUSTOM_TOUR_STEPS.length - 1) {
        closeCustomTour({ persistDismiss: true });
      } else {
        customTourStepIdx += 1;
        renderCustomTourStep();
      }
    };
  }
  if ($('custom-tour-dots')) {
    $('custom-tour-dots').addEventListener('click', e => {
      const btn = e.target?.closest?.('[data-custom-tour-dot]');
      if (!btn) return;
      customTourStepIdx = Number(btn.dataset.customTourDot) || 0;
      renderCustomTourStep();
    });
  }

  globalThis.JPWorkspaceCustomNotes = {
    getItems: () => items.map(x => ({ ...x })),
    getFolders: () => folders.map(x => ({ ...x })),
    createFolder,
    deleteFolder,
    deleteCustomItem,
    assignItemFolder,
    importStructuredText,
    getPrefs: () => ({ ...prefs }),
    setPrefs: next => {
      prefs = {
        layout: VALID_LAYOUTS.includes(next?.layout) ? next.layout : prefs.layout,
        cardStyle: VALID_STYLES.includes(next?.cardStyle) ? next.cardStyle : prefs.cardStyle,
        textSize: VALID_SIZES.includes(next?.textSize) ? next.textSize : prefs.textSize,
        sort: VALID_SORTS.includes(next?.sort) ? next.sort : prefs.sort,
      };
      savePrefs();
      renderCustomNotes();
      return { ...prefs };
    },
    addItem: entry => {
      const title = String(entry?.title || '').trim();
      const body = String(entry?.body || '').trim();
      if (!title || !body) return null;
      const rawFolderId = String(entry?.folderId || '').trim();
      const folderId = rawFolderId && folders.some(f => f.id === rawFolderId) ? rawFolderId : null;
      const created = {
        id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
        title,
        category: VALID_CATEGORIES.includes(entry?.category) ? entry.category : 'Script',
        folderId,
        tag: String(entry?.tag || '').trim().slice(0, 32),
        body,
        pinned: Boolean(entry?.pinned),
        updatedAt: new Date().toISOString(),
      };
      items.unshift(created);
      saveItems();
      renderCustomNotes();
      return created;
    },
    moveItem,
    renderCustomNotes,
    maybeStartTour: () => startCustomTour({ force: false }),
    startTour: () => startCustomTour({ force: true }),
    closeTour: closeCustomTour,
    nextTourStep: () => $('custom-tour-next-btn')?.onclick?.(),
    isTourOpen: () => customTourOpen,
    isTourDismissed: isCustomTourDismissed,
    hydrateFromCloud: cloud => {
      if (!cloud || typeof cloud !== 'object') return;
      let changed = false;
      if (Array.isArray(cloud.customFolders)) {
        folders = cloud.customFolders.filter(f => f && typeof f.id === 'string' && typeof f.name === 'string');
        saveFolders({ syncCloud: false });
        changed = true;
      }
      if (Array.isArray(cloud.customNotes)) {
        items = cloud.customNotes.filter(it => it && typeof it.title === 'string' && typeof it.body === 'string');
        saveItems({ syncCloud: false });
        changed = true;
      }
      if (cloud.customPrefs && typeof cloud.customPrefs === 'object') {
        prefs = {
          layout: VALID_LAYOUTS.includes(cloud.customPrefs.layout) ? cloud.customPrefs.layout : prefs.layout,
          cardStyle: VALID_STYLES.includes(cloud.customPrefs.cardStyle) ? cloud.customPrefs.cardStyle : prefs.cardStyle,
          textSize: VALID_SIZES.includes(cloud.customPrefs.textSize) ? cloud.customPrefs.textSize : prefs.textSize,
          sort: VALID_SORTS.includes(cloud.customPrefs.sort) ? cloud.customPrefs.sort : prefs.sort,
        };
        savePrefs({ syncCloud: false });
        changed = true;
      }
      if (changed) renderCustomNotes();
    },
  };

  // --- CENTRALIZED TEAM SHARED NOTES & DIRECT SHARE CONTROLLER ---
  let activeScopeTab = 'mine'; // 'mine' | 'team' | 'inbox'
  let activeInboxSub = 'received'; // 'received' | 'sent'
  let sharedSearchQuery = '';
  let sharedState = { loaded: false, loading: false, teamNotes: [], directInbox: [], directSent: [], teammates: [] };
  let shareDraftItem = null;

  function setShareAlert(msg = '', tone = '') {
    const alertEl = $('share-note-alert');
    if (!alertEl) return;
    alertEl.textContent = msg;
    alertEl.hidden = !msg;
    alertEl.classList?.remove?.('is-error', 'is-success');
    if (tone === 'error') alertEl.classList?.add?.('is-error');
    if (tone === 'success') alertEl.classList?.add?.('is-success');
  }

  function populateShareRecipients() {
    const sel = $('share-note-recipient');
    if (!sel) return;
    const prev = sel.value;
    const opts = ['<option value="">Choose a teammate...</option>'];
    for (const tm of sharedState.teammates) {
      opts.push(`<option value="${escHtml(tm.id)}">${escHtml(tm.displayName)}${tm.role === 'admin' ? ' (Admin)' : ''}</option>`);
    }
    sel.innerHTML = opts.join('');
    if (prev && sharedState.teammates.some(t => t.id === prev)) sel.value = prev;
  }

  async function loadSharedNotes({ silent = false } = {}) {
    if (typeof globalThis.fetch !== 'function') return;
    const authed = globalThis.JPAuth?.isAuthenticated?.();
    if (!authed) return;
    sharedState.loading = true;
    if (!silent && !sharedState.loaded) renderSharedNotesList();
    try {
      const { ok, data } = await JPApiClient.apiRequest('/api/shared-notes', { method: 'GET', cache: 'no-store' });
      if (ok && data) {
        sharedState.teamNotes = Array.isArray(data.teamNotes) ? data.teamNotes : [];
        sharedState.directInbox = Array.isArray(data.directInbox) ? data.directInbox : [];
        sharedState.directSent = Array.isArray(data.directSent) ? data.directSent : [];
        sharedState.teammates = Array.isArray(data.teammates) ? data.teammates : [];
        sharedState.loaded = true;
        populateShareRecipients();
      }
    } catch {
      // Non-fatal
    } finally {
      sharedState.loading = false;
      const pendingInboxCount = sharedState.directInbox.filter(n => n.directStatus !== 'accepted').length;
      if ($('custom-team-count-badge')) $('custom-team-count-badge').textContent = String(sharedState.teamNotes.length);
      if ($('custom-inbox-count-badge')) {
        $('custom-inbox-count-badge').textContent = pendingInboxCount > 0
          ? `${pendingInboxCount} new`
          : String(sharedState.directInbox.length);
        $('custom-inbox-count-badge').classList?.toggle?.('is-pending', pendingInboxCount > 0);
      }
      renderSharedNotesList();
    }
  }

  function renderSharedNotesList() {
    const listEl = $('custom-shared-list');
    if (!listEl || activeScopeTab === 'mine') return;

    if (sharedState.loading && !sharedState.loaded) {
      listEl.innerHTML = '<div class="custom-notes-empty"><p>Loading shared notes...</p></div>';
      return;
    }

    const source = activeScopeTab === 'team'
      ? sharedState.teamNotes
      : (activeInboxSub === 'sent' ? sharedState.directSent : sharedState.directInbox);

    const q = sharedSearchQuery.trim().toLowerCase();
    const visible = q
      ? source.filter(n =>
        String(n.title || '').toLowerCase().includes(q)
        || String(n.body || '').toLowerCase().includes(q)
        || String(n.tag || '').toLowerCase().includes(q)
        || String(n.authorName || '').toLowerCase().includes(q)
        || String(n.recipientName || '').toLowerCase().includes(q))
      : source;

    if (!visible.length) {
      const emptyMsg = activeScopeTab === 'team'
        ? (q ? 'No team shared notes match your search.' : 'No notes shared to the Team Library yet. Open "My Notes" and click Share on any note!')
        : activeInboxSub === 'sent'
          ? (q ? 'No sent notes match your search.' : 'You have not directly shared any notes with teammates yet.')
          : (q ? 'No received notes match your search.' : 'No teammates have directly shared a note with you yet.');
      listEl.innerHTML = `<div class="custom-notes-empty"><p>${escHtml(emptyMsg)}</p></div>`;
      return;
    }

    listEl.innerHTML = visible.map(n => {
      const pinBadge = n.isPinned ? '<span class="custom-shared-pin-pill">Pinned</span>' : '';
      const isDirectReceivedPending = activeScopeTab === 'inbox' && activeInboxSub === 'received' && n.directStatus !== 'accepted';
      const statusBadge = activeScopeTab === 'inbox'
        ? (n.directStatus === 'accepted'
          ? '<span class="custom-shared-status-pill is-accepted">Accepted</span>'
          : '<span class="custom-shared-status-pill is-pending">Pending</span>')
        : '';
      const tagHtml = n.tag ? `<span class="custom-note-tag">${escHtml(n.tag)}</span>` : '';
      const metaFoot = activeScopeTab === 'team'
        ? `Shared by <strong>${escHtml(n.authorName)}</strong>`
        : activeInboxSub === 'sent'
          ? `Sent to <strong>${escHtml(n.recipientName || 'Teammate')}</strong>`
          : `From <strong>${escHtml(n.authorName)}</strong>`;
      const pinBtn = n.canPin
        ? `<button class="btn btn-sm btn-ghost" type="button" data-shared-action="pin" data-shared-id="${n.id}" data-pinned="${n.isPinned ? 'true' : 'false'}">${n.isPinned ? 'Unpin' : 'Pin'}</button>`
        : '';
      const delLabel = n.isOwn ? 'Unshare' : 'Remove';
      const delBtn = n.canDelete
        ? `<button class="btn btn-sm btn-ghost custom-delete-btn" type="button" data-shared-action="delete" data-shared-id="${n.id}">${delLabel}</button>`
        : '';
      const actionsHtml = isDirectReceivedPending
        ? `<button class="btn btn-sm btn-primary" type="button" data-shared-action="accept" data-shared-id="${n.id}" title="Accept and save this note into your personal My Notes">Accept &amp; Save</button>
           <button class="btn btn-sm btn-ghost custom-delete-btn" type="button" data-shared-action="decline" data-shared-id="${n.id}" title="Decline and dismiss this shared note">Decline</button>
           <button class="btn btn-sm btn-ghost" type="button" data-shared-action="copy" data-shared-id="${n.id}">Copy</button>`
        : `${pinBtn}
           <button class="btn btn-sm btn-ghost" type="button" data-shared-action="save-mine" data-shared-id="${n.id}" title="Save a copy into your personal My Notes">Save to Mine</button>
           ${delBtn}
           <button class="btn btn-sm btn-primary" type="button" data-shared-action="copy" data-shared-id="${n.id}">Copy</button>`;
      return `<article class="card custom-note-card${n.isPinned ? ' is-pinned' : ''}${isDirectReceivedPending ? ' is-pending-share' : ''}" data-shared-note-id="${n.id}">
        <div class="custom-note-card-head">
          <div class="custom-note-meta">
            ${pinBadge}
            ${statusBadge}
            <span class="phone-script-badge">${escHtml(n.category)}</span>
            ${tagHtml}
          </div>
          <div class="custom-note-card-actions">
            ${actionsHtml}
          </div>
        </div>
        <h3 class="custom-note-title">${escHtml(n.title)}</h3>
        <div class="custom-note-body">${highlightPlaceholders(n.body)}</div>
        <div class="custom-shared-card-foot">
          <span>${metaFoot}</span>
          <span>${n.createdAt ? escHtml(new Date(n.createdAt).toLocaleDateString()) : ''}</span>
        </div>
      </article>`;
    }).join('');
  }

  function setCustomScopeTab(tab) {
    activeScopeTab = tab === 'team' || tab === 'inbox' ? tab : 'mine';
    const isMine = activeScopeTab === 'mine';
    const toolbar = document.querySelector?.('#customnotesview .custom-notes-toolbar');
    const bodyShell = document.querySelector?.('#customnotesview .custom-notes-body-shell');
    const sharedPanel = $('custom-shared-panel');
    const refreshBtn = $('custom-shared-refresh-btn');
    const inboxSubtabs = $('custom-inbox-subtabs');

    if (toolbar) toolbar.hidden = !isMine;
    if (bodyShell) bodyShell.hidden = !isMine;
    if (sharedPanel) sharedPanel.hidden = isMine;
    if (refreshBtn) refreshBtn.hidden = isMine;
    if (inboxSubtabs) inboxSubtabs.hidden = activeScopeTab !== 'inbox';

    ['mine', 'team', 'inbox'].forEach(key => {
      const btn = $(`custom-view-tab-${key}`);
      if (btn) {
        btn.classList?.toggle?.('active', activeScopeTab === key);
        btn.setAttribute?.('aria-selected', activeScopeTab === key ? 'true' : 'false');
      }
    });

    if (!isMine) {
      if (!sharedState.loaded) loadSharedNotes();
      else renderSharedNotesList();
    }
  }

  function openShareNoteModal(item) {
    if (!item) return;
    if (!globalThis.JPAuth?.isAuthenticated?.()) {
      if (typeof showEpicLoanToast === 'function') showEpicLoanToast('Sign in to share notes with your team.');
      return;
    }
    shareDraftItem = item;
    setShareAlert('');
    if ($('share-note-preview-title')) {
      $('share-note-preview-title').textContent = `${item.category}: ${item.title}`;
    }
    if ($('share-scope-team')) $('share-scope-team').checked = true;
    if ($('share-scope-direct')) $('share-scope-direct').checked = false;
    if ($('share-note-recipient-wrap')) $('share-note-recipient-wrap').hidden = true;
    if (!sharedState.loaded) loadSharedNotes({ silent: true });
    else populateShareRecipients();
    if ($('share-note-modal')) $('share-note-modal').hidden = false;
  }

  function closeShareNoteModal() {
    shareDraftItem = null;
    setShareAlert('');
    if ($('share-note-modal')) $('share-note-modal').hidden = true;
  }

  $('custom-shared-tabs')?.addEventListener('click', e => {
    const tabBtn = e.target?.closest?.('[data-custom-scope-tab]');
    if (tabBtn) setCustomScopeTab(tabBtn.dataset.customScopeTab);
  });
  $('custom-shared-refresh-btn')?.addEventListener('click', () => loadSharedNotes());
  $('custom-shared-search')?.addEventListener('input', e => {
    sharedSearchQuery = String(e.target?.value || '');
    renderSharedNotesList();
  });
  $('custom-inbox-subtabs')?.addEventListener('click', e => {
    const subBtn = e.target?.closest?.('[data-inbox-sub]');
    if (!subBtn) return;
    activeInboxSub = subBtn.dataset.inboxSub === 'sent' ? 'sent' : 'received';
    if ($('custom-inbox-sub-received')) $('custom-inbox-sub-received').classList?.toggle?.('active', activeInboxSub === 'received');
    if ($('custom-inbox-sub-sent')) $('custom-inbox-sub-sent').classList?.toggle?.('active', activeInboxSub === 'sent');
    renderSharedNotesList();
  });

  $('share-scope-team')?.addEventListener('change', () => {
    if ($('share-note-recipient-wrap')) $('share-note-recipient-wrap').hidden = true;
  });
  $('share-scope-direct')?.addEventListener('change', () => {
    if ($('share-note-recipient-wrap')) $('share-note-recipient-wrap').hidden = false;
    if (!sharedState.loaded) loadSharedNotes({ silent: true });
  });
  $('share-note-close-btn')?.addEventListener('click', closeShareNoteModal);
  $('share-note-cancel-btn')?.addEventListener('click', closeShareNoteModal);
  $('share-note-backdrop')?.addEventListener('click', closeShareNoteModal);

  function detectShareDraftPii(text) {
    const src = String(text || '');
    const hits = [];
    const add = lbl => { if (!hits.includes(lbl)) hits.push(lbl); };
    if (/\b\d{3}-\d{2}-\d{4}\b/.test(src) ||
        /(?:x{3}|\*{3})[- ]?(?:x{2}|\*{2})[- ]?\d{4}\b/i.test(src) ||
        /\b(?:last\s*(?:4|four)(?:\s*digits?)?\s*(?:of\s*(?:your\s*|the\s*)?)?(?:ssn|social(?:\s*security)?)|(?:ssn|social(?:\s*security)?)\s*(?:ending\s*in|last\s*(?:4|four)(?:\s*digits?)?|#|number)?)\s*[:#-]?\s*\d{4}\b/i.test(src)) {
      add('SSN');
    }
    const emails = src.match(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi) || [];
    for (const em of emails) {
      const dom = em.split('@')[1]?.toLowerCase() || '';
      if (!/^(?:insertdba|example|sample|placeholder|yourdomain|company|domain)\./i.test(dom) && !dom.includes('insert')) {
        add('email address');
        break;
      }
    }
    const phoneRe = /(?:\+?1[-.\s]?)?(?:\((\d{3})\)|(\d{3}))[-.\s](\d{3})[-.\s](\d{4})\b/g;
    let pm;
    while ((pm = phoneRe.exec(src)) !== null) {
      const area = pm[1] || pm[2] || '';
      const exch = pm[3] || '';
      if (!/^(?:800|833|844|855|866|877|888|555|000)$/.test(area) && exch !== '555' && exch !== '000') {
        add('customer phone number');
        break;
      }
    }
    if (/\b(?:routing|aba|account|acct|checking|savings|bank|debit(?:\s*card)?|credit(?:\s*card)?|card)\s*(?:number|num|no\.?|#|ending\s*in|last\s*(?:4|four)(?:\s*digits?)?)?\s*[:#-]?\s*\d{4,19}\b/i.test(src)) {
      add('bank/card number');
    } else {
      const longNums = src.match(/\b\d(?:[ -]?\d){8,18}\b/g) || [];
      for (const num of longNums) {
        const digits = num.replace(/\D/g, '');
        if (digits.length === 10 && /^(?:800|833|844|855|866|877|888)/.test(digits)) continue;
        if (digits.length === 11 && /^1(?:800|833|844|855|866|877|888)/.test(digits)) continue;
        add('account/routing/card number');
        break;
      }
    }
    if (/\b(?:dob|date\s+of\s+birth|birthdate)\s*[:#-]?\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b/i.test(src)) {
      add('date of birth');
    }
    return hits;
  }

  $('share-note-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!shareDraftItem) return;
    const isDirect = Boolean($('share-scope-direct')?.checked);
    const shareScope = isDirect ? 'direct' : 'team';
    const recipientId = isDirect ? String($('share-note-recipient')?.value || '').trim() : null;
    if (isDirect && !recipientId) {
      setShareAlert('Please choose a teammate to send this note to.', 'error');
      return;
    }
    const piiHits = detectShareDraftPii(`${shareDraftItem.title || ''}\n${shareDraftItem.tag || ''}\n${shareDraftItem.body || ''}`);
    if (piiHits.length) {
      setShareAlert(`Potential customer PII detected (${piiHits.join(', ')}). Replace sensitive values with placeholders before sharing.`, 'error');
      return;
    }
    const submitBtn = $('share-note-submit-btn');
    setShareAlert('');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sharing...'; }
    try {
      const { ok, data } = await JPApiClient.apiRequest('/api/shared-notes', {
        method: 'POST',
        body: {
          shareScope,
          recipientId,
          title: shareDraftItem.title,
          category: shareDraftItem.category,
          tag: shareDraftItem.tag || '',
          body: shareDraftItem.body,
        },
      });
      if (!ok) {
        setShareAlert(data.error || 'Could not share note.', 'error');
        return;
      }
      closeShareNoteModal();
      await loadSharedNotes({ silent: true });
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(isDirect ? 'Note shared directly with teammate!' : 'Note published to Team Library!');
      }
    } catch {
      setShareAlert('Network error while sharing note.', 'error');
    } finally {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Share Now'; }
    }
  });

  $('custom-shared-list')?.addEventListener('click', async e => {
    const btn = e.target?.closest?.('[data-shared-action]');
    if (!btn) return;
    const action = btn.dataset.sharedAction;
    const sharedId = Number(btn.dataset.sharedId);
    const allShared = [...sharedState.teamNotes, ...sharedState.directInbox, ...sharedState.directSent];
    const note = allShared.find(n => Number(n.id) === sharedId);
    if (!note) return;

    if (action === 'copy') {
      try {
        if (navigator?.clipboard?.writeText) await navigator.clipboard.writeText(note.body);
        const orig = btn.textContent;
        btn.textContent = 'Copied!';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch { }
      return;
    }

    if (action === 'accept') {
      btn.disabled = true;
      btn.textContent = 'Accepting...';
      try {
        const res = await JPApiClient.apiRequest('/api/shared-notes', {
          method: 'PATCH',
          body: { id: sharedId, directStatus: 'accepted' },
        });
        if (res.ok) {
          const imported = {
            id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
            title: String(note.title || 'Shared Note').slice(0, 100),
            category: VALID_CATEGORIES.includes(note.category) ? note.category : 'Script',
            folderId: null,
            tag: String(note.tag || '').slice(0, 32),
            pinned: false,
            body: String(note.body || '').slice(0, 4000),
            updatedAt: new Date().toISOString(),
          };
          items.unshift(imported);
          saveItems();
          renderCustomNotes();
          if (typeof showEpicLoanToast === 'function') {
            showEpicLoanToast(`Accepted & saved "${imported.title}" to My Notes!`);
          }
          await loadSharedNotes({ silent: true });
        }
      } catch { } finally {
        btn.disabled = false;
      }
      return;
    }

    if (action === 'decline') {
      btn.disabled = true;
      try {
        const res = await JPApiClient.apiRequest('/api/shared-notes', {
          method: 'DELETE',
          body: { id: sharedId },
        });
        if (res.ok) {
          if (typeof showEpicLoanToast === 'function') showEpicLoanToast('Declined shared note.');
          await loadSharedNotes({ silent: true });
        }
      } catch { } finally {
        btn.disabled = false;
      }
      return;
    }

    if (action === 'save-mine') {
      const imported = {
        id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
        title: String(note.title || 'Shared Note').slice(0, 100),
        category: VALID_CATEGORIES.includes(note.category) ? note.category : 'Script',
        folderId: null,
        tag: String(note.tag || '').slice(0, 32),
        pinned: false,
        body: String(note.body || '').slice(0, 4000),
        updatedAt: new Date().toISOString(),
      };
      items.unshift(imported);
      saveItems();
      renderCustomNotes();
      btn.textContent = 'Saved!';
      btn.disabled = true;
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(`Saved "${imported.title}" to My Notes`);
      }
      setTimeout(() => { btn.textContent = 'Save to Mine'; btn.disabled = false; }, 1800);
      return;
    }

    if (action === 'pin') {
      const nextPinned = btn.dataset.pinned !== 'true';
      btn.disabled = true;
      try {
        const res = await JPApiClient.apiRequest('/api/shared-notes', {
          method: 'PATCH',
          body: { id: sharedId, isPinned: nextPinned },
        });
        if (res.ok) await loadSharedNotes({ silent: true });
      } catch { } finally {
        btn.disabled = false;
      }
      return;
    }

    if (action === 'delete') {
      btn.disabled = true;
      try {
        const res = await JPApiClient.apiRequest('/api/shared-notes', {
          method: 'DELETE',
          body: { id: sharedId },
        });
        if (res.ok) await loadSharedNotes({ silent: true });
      } catch { } finally {
        btn.disabled = false;
      }
    }
  });

  globalThis.JPWorkspaceCloudSync = {
    hydrate: (cloudPrefs, userId = '') => {
      const effectiveUid = String(userId || globalThis.JPAuth?.getState?.()?.user?.id || '').trim();
      if (!cloudPrefs || typeof cloudPrefs !== 'object') {
        if (effectiveUid) {
          if (typeof globalThis.JPAgentDrill?.hydrateStats === 'function') {
            globalThis.JPAgentDrill.hydrateStats(null, effectiveUid);
          } else {
            globalThis.__jpPendingDrillHydration = { stats: null, userId: effectiveUid };
          }
        }
        return;
      }
      if (Array.isArray(cloudPrefs.pinnedNoteIds)) {
        pinnedNoteIds = cloudPrefs.pinnedNoteIds.filter(id => VALID_NOTE_ID_RE.test(id) && availableNoteById.has(id)).slice(0, 12);
        saveNotesPrefs();
        syncActiveNotePinButtons();
        syncBrowseCardPinStars();
        if ($('notes-browse-grid')) {
          renderNotesBrowseGrid(lastRenderedBrowseNotes || availableEpicNotes);
        }
        renderNotesSmartStrips();
      }
      if (Array.isArray(cloudPrefs.chatScriptOrder) && cloudPrefs.chatScriptOrder.length && typeof saveChatScriptOrder === 'function') {
        saveChatScriptOrder(cloudPrefs.chatScriptOrder, { syncCloud: false });
      }
      if (cloudPrefs.chatScriptHotkeys && typeof cloudPrefs.chatScriptHotkeys === 'object' && typeof saveChatScriptHotkeys === 'function') {
        saveChatScriptHotkeys(cloudPrefs.chatScriptHotkeys, { syncCloud: false });
      }
      if (cloudPrefs.globalHotkeys && typeof cloudPrefs.globalHotkeys === 'object') {
        globalThis.JPHotkeyDirectory?.hydrateFromCloud?.(cloudPrefs.globalHotkeys);
      }
      if (cloudPrefs.shiftReminders && typeof cloudPrefs.shiftReminders === 'object') {
        globalThis.JPShiftScratchpad?.hydrateReminders?.(cloudPrefs.shiftReminders);
      }
      if ((cloudPrefs.drillStats && typeof cloudPrefs.drillStats === 'object') || effectiveUid) {
        if (typeof globalThis.JPAgentDrill?.hydrateStats === 'function') {
          globalThis.JPAgentDrill.hydrateStats(cloudPrefs.drillStats || null, effectiveUid);
        } else {
          globalThis.__jpPendingDrillHydration = { stats: cloudPrefs.drillStats || null, userId: effectiveUid };
        }
      }
      if (typeof cloudPrefs.chatDockCompact === 'boolean' && typeof setChatDockCompact === 'function') {
        setChatDockCompact(cloudPrefs.chatDockCompact, { persist: true, syncCloud: false });
      }
      globalThis.JPWorkspaceCustomNotes?.hydrateFromCloud?.(cloudPrefs);
      loadSharedNotes({ silent: true });
    },
  };

  // Centralized Shared-Workstation Zero-PII Wipe Hook (called on logout, force-logout, and session eviction)
  function wipeWorkspaceSessionPii({ resetDrillLocal = true } = {}) {
    // 1) Wipe 4-slot Chat Desk sessions, Quick-Fill, Formatter & AI Summary
    try {
      if (Array.isArray(chatSessionSlots) && typeof createEmptyChatSlot === 'function') {
        for (let i = 0; i < chatSessionSlots.length; i++) {
          chatSessionSlots[i] = createEmptyChatSlot();
        }
        activeChatSlotIndex = 0;
        activeChatQuickFillState = null;
        if (typeof syncChatQuickFillUi === 'function') syncChatQuickFillUi();
        if ($('qf-name')) $('qf-name').value = '';
        if ($('qf-last4')) $('qf-last4').value = '';
        if ($('qf-amount')) $('qf-amount').value = '$';
        if ($('qf-pending-amount')) $('qf-pending-amount').value = '$';
        if ($('qf-pay-date')) $('qf-pay-date').value = '';
        if ($('qf-auth-date')) $('qf-auth-date').value = '';
        if ($('fmt-summary-box')) $('fmt-summary-box').hidden = true;
        if ($('fmt-summary-output')) $('fmt-summary-output').value = '';
        if ($('raw')) $('raw').value = '';
        if ($('output')) $('output').value = '';
        if (typeof loadChatSlotIntoDom === 'function') {
          try { loadChatSlotIntoDom(chatSessionSlots[0], { switchSection: false }); } catch { }
        }
        if (typeof renderChatSessionTabs === 'function') {
          try { renderChatSessionTabs(); } catch { }
        }
      }
      try { globalThis.sessionStorage?.removeItem?.(CHAT_SLOTS_META_STORAGE_KEY); } catch { }
      try { globalThis.sessionStorage?.removeItem?.(LEGACY_CHAT_SLOTS_STORAGE_KEY); } catch { }
    } catch { }

    // 2) Wipe Phone Desk Copy History
    try {
      globalThis.JPWorkspaceCopyHistory?.clear?.();
      try { globalThis.sessionStorage?.removeItem?.('jp-workspace.copy-history.v1'); } catch { }
    } catch { }

    // 3) Wipe Phone Desk EPIC Notes stores, PIF form, and Five9 Worksheet inputs
    try {
      for (const k of Object.keys(templateFormStores)) delete templateFormStores[k];
      for (const k of Object.keys(dynamicFormState)) delete dynamicFormState[k];
      noteQaCheckedState?.clear?.();
      for (const id of ['note-pifamount', 'note-epicamount', 'note-originterest']) {
        if ($(id)) $(id).value = '$';
      }
      for (const id of ['note-managedfees', 'note-output', 'ws-first-name', 'ws-bank-name']) {
        if ($(id)) $(id).value = '';
      }
      if (currentEpicNoteId && typeof returnToNotesBrowse === 'function') {
        try { returnToNotesBrowse(); } catch { }
      }
    } catch { }

    // 4) Wipe Payroll Finder, Grammar Studio, Bank Lookup recent lookups, and Shift Scratchpad
    try {
      payrollOverrides = {};
      payrollParsed = { records: [], unreadable: [], withdrawals: 0, totalRows: 0 };
      for (const id of ['payroll-raw', 'payroll-keyword', 'payroll-output']) {
        if ($(id)) $(id).value = '';
      }
      if ($('payroll-results')) $('payroll-results').innerHTML = '';
      for (const id of ['payroll-insights', 'payroll-outlier-banner', 'payroll-review', 'payroll-reset-overrides', 'payroll-warning', 'payroll-skipped']) {
        if ($(id)) $(id).hidden = true;
      }
      if ($('payroll-review-body')?.replaceChildren) $('payroll-review-body').replaceChildren();
      try { updatePayroll(true); } catch { }
      globalThis.JPGrammarStudio?.clear?.();
      globalThis.JPBankLookupSession?.clear?.();
      globalThis.JPShiftScratchpad?.clearAll?.();
    } catch { }

    // 5) Reset per-user Warmup Drill state to prevent cross-agent localStorage bleed on shared PCs
    try {
      globalThis.__jpPendingDrillHydration = null;
      if (resetDrillLocal) {
        if (typeof globalThis.JPAgentDrill?.resetForUserSwitch === 'function') {
          globalThis.JPAgentDrill.resetForUserSwitch();
        } else {
          try { globalThis.localStorage?.removeItem?.('jp-workspace.drill-best.v1'); } catch { }
          try { globalThis.localStorage?.removeItem?.('jp-workspace.drill-stats.v1'); } catch { }
        }
      }
    } catch { }

    return true;
  }

  globalThis.JPWorkspaceWipeSession = wipeWorkspaceSessionPii;
  if (typeof window !== 'undefined') {
    window.JPWorkspaceWipeSession = wipeWorkspaceSessionPii;
  }
})();

if ($('tab-chat-formatter')) $('tab-chat-formatter').onclick = () => routeTo('chat', 'formatter');
if ($('tab-chat-payoff')) $('tab-chat-payoff').onclick = () => routeTo('chat', 'payoff');
if ($('tab-chat-custom')) $('tab-chat-custom').onclick = () => routeTo('chat', 'custom-notes');

function setOnlinePopoverOpen(open) {
  const pill = $('activity-pill-btn');
  const popover = $('online-users-popover');
  if (!pill || !popover) return false;
  popover.hidden = !open;
  pill.setAttribute?.('aria-expanded', String(Boolean(open)));
  return true;
}

if ($('activity-pill-btn')) {
  $('activity-pill-btn').onclick = event => {
    event?.stopPropagation?.();
    const popover = $('online-users-popover');
    if (popover) {
      const nextOpen = Boolean(popover.hidden);
      setOnlinePopoverOpen(nextOpen);
      if (nextOpen) globalThis.JPUsage?.refresh?.();
      return;
    }
    const isUsageVisible = !$('usage-panel')?.hidden;
    if (isUsageVisible) routeTo(currentDesk, currentDesk === 'phone' ? 'notes' : 'payoff');
    else routeTo(currentDesk, 'usage');
  };
}
if ($('online-open-usage-btn')) {
  $('online-open-usage-btn').onclick = () => {
    setOnlinePopoverOpen(false);
    const isUsageVisible = !$('usage-panel')?.hidden;
    if (isUsageVisible) routeTo(currentDesk, currentDesk === 'phone' ? 'notes' : 'payoff');
    else routeTo(currentDesk, 'usage');
  };
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('click', event => {
    const popover = $('online-users-popover');
    const menu = $('online-presence-menu');
    if (popover && !popover.hidden && menu && (!event?.target || !menu.contains?.(event.target))) {
      setOnlinePopoverOpen(false);
    }
  });
}
// --- 11. RAYCAST COMMAND PALETTE (Ctrl+K) ---
const commandModal = $('command-modal');
const commandInput = $('command-input');
const commandTrigger = $('command-trigger-btn');
const commandList = $('command-list');

function openCommandPalette() {
  if (!commandModal) return;
  commandModal.hidden = false;
  if (commandInput) {
    commandInput.value = '';
    filterCommands('');
    commandInput.focus();
  }
}

function closeCommandPalette() {
  if (!commandModal) return;
  commandModal.hidden = true;
}

function filterCommands(query) {
  if (!commandList) return;
  const q = (query || '').toLowerCase().trim();

  // Search static workspace and tool items
  const staticItems = commandList.querySelectorAll('.command-item:not([data-dynamic="true"])');
  const headers = commandList.querySelectorAll('.command-group-title:not([data-dynamic="true"])');

  staticItems.forEach(item => {
    const text = item.textContent.toLowerCase();
    const match = !q || text.includes(q);
    item.hidden = !match;
  });

  headers.forEach(h => {
    let next = h.nextElementSibling;
    let anyVisible = false;
    while (next && next.classList.contains('command-item') && !next.dataset.dynamic) {
      if (!next.hidden) anyVisible = true;
      next = next.nextElementSibling;
    }
    h.hidden = !anyVisible;
  });

  // Remove existing dynamic items
  commandList.querySelectorAll('[data-dynamic="true"]').forEach(el => el.remove());

  // If query entered, search Situation Finder bundles, FAQs, and EPIC Notes
  if (q.length > 1) {
    // 0. Plain-English Situation Finder (Intent -> Paired Bundle)
    const matchingSituations = globalThis.JPSituationFinder?.searchSituations?.(q, { limit: 3 }) || [];
    if (matchingSituations.length > 0) {
      const sitHeader = document.createElement('div');
      sitHeader.className = 'command-group-title';
      sitHeader.dataset.dynamic = 'true';
      sitHeader.textContent = 'Situation Matches (Launch Pair)';
      commandList.appendChild(sitHeader);

      matchingSituations.forEach(sit => {
        const itemsToRender = Array.isArray(sit.branches) && sit.branches.length
          ? sit.branches.map(br => ({
              action: `launch-situation:${sit.id}:${br.id}`,
              label: `${sit.title} - ${br.label}`,
              meta: br.scriptId && br.noteId ? 'Note + Script' : (br.chatScript ? 'Chat Script' : 'Launch'),
            }))
          : [{
              action: `launch-situation:${sit.id}`,
              label: sit.title,
              meta: sit.scriptId && sit.noteId ? 'Note + Script' : (sit.chatScript ? 'Chat Script' : 'Launch'),
            }];

        itemsToRender.forEach(entry => {
          const btn = document.createElement('button');
          btn.className = 'command-item command-item-situation';
          btn.dataset.dynamic = 'true';
          btn.dataset.action = entry.action;
          btn.setAttribute('role', 'option');
          btn.innerHTML = `
            <div class="command-item-left">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
              <span>${escapeHtml(entry.label)}</span>
            </div>
            <span class="command-situation-badge">${escapeHtml(entry.meta)}</span>
          `;
          btn.onclick = () => {
            executeCommand(btn.dataset.action);
            closeCommandPalette();
          };
          commandList.appendChild(btn);
        });
      });
    }

    // 1. Search FAQs
    const matchingFaqs = customerFaqsData.filter(f => {
      return f.question.toLowerCase().includes(q) ||
        (f.aliases && f.aliases.some(a => a.toLowerCase().includes(q))) ||
        f.answer.toLowerCase().includes(q);
    }).slice(0, 4);

    if (matchingFaqs.length > 0) {
      const faqHeader = document.createElement('div');
      faqHeader.className = 'command-group-title';
      faqHeader.dataset.dynamic = 'true';
      faqHeader.textContent = 'Customer FAQs';
      commandList.appendChild(faqHeader);

      matchingFaqs.forEach(faq => {
        const btn = document.createElement('button');
        btn.className = 'command-item';
        btn.dataset.dynamic = 'true';
        btn.dataset.action = `select-faq:${faq.id}`;
        btn.setAttribute('role', 'option');
        btn.innerHTML = `
          <div class="command-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <span>${escapeHtml(faq.question)}</span>
          </div>
          <span style="font-size: 10px; color: var(--accent);">${escapeHtml(faq.category)}</span>
        `;
        btn.onclick = () => {
          executeCommand(btn.dataset.action);
          closeCommandPalette();
        };
        commandList.appendChild(btn);
      });
    }

    // 2. Search EPIC Notes
    const matchingNotes = availableEpicNotes.filter(n => {
      return n.title.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q);
    }).slice(0, 5);

    if (matchingNotes.length > 0) {
      const notesHeader = document.createElement('div');
      notesHeader.className = 'command-group-title';
      notesHeader.dataset.dynamic = 'true';
      notesHeader.textContent = 'EPIC Note Templates';
      commandList.appendChild(notesHeader);

      matchingNotes.forEach(note => {
        const btn = document.createElement('button');
        btn.className = 'command-item';
        btn.dataset.dynamic = 'true';
        btn.dataset.action = `select-note:${note.id}`;
        btn.setAttribute('role', 'option');
        btn.innerHTML = `
          <div class="command-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/><line x1="9" y1="7" x2="15" y2="7"/><line x1="9" y1="11" x2="15" y2="11"/></svg>
            <span>${escapeHtml(note.title)}</span>
          </div>
          <span style="font-size: 10px; color: var(--text-muted);">${escapeHtml(note.category)}</span>
        `;
        btn.onclick = () => {
          executeCommand(btn.dataset.action);
          closeCommandPalette();
        };
        commandList.appendChild(btn);
      });
    }
  }

  const allVisibleItems = Array.from(commandList.querySelectorAll('.command-item:not([hidden])'));
  commandList.querySelectorAll('.command-item').forEach(i => i.classList.remove('selected'));
  if (allVisibleItems.length > 0) {
    allVisibleItems[0].classList.add('selected');
  }
}

if (commandTrigger) commandTrigger.onclick = openCommandPalette;
if (commandModal) {
  commandModal.addEventListener('click', e => {
    if (e.target === commandModal) closeCommandPalette();
  });
}

if (commandInput) {
  commandInput.addEventListener('input', e => filterCommands(e.target.value));
  commandInput.addEventListener('keydown', e => {
    const items = Array.from(commandList.querySelectorAll('.command-item:not([hidden])'));
    const index = items.findIndex(i => i.classList.contains('selected'));

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length) {
        items.forEach(i => i.classList.remove('selected'));
        const next = (index + 1) % items.length;
        items[next].classList.add('selected');
        items[next].scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length) {
        items.forEach(i => i.classList.remove('selected'));
        const prev = (index - 1 + items.length) % items.length;
        items[prev].classList.add('selected');
        items[prev].scrollIntoView({ block: 'nearest' });
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[index]) {
        executeCommand(items[index].dataset.action);
        closeCommandPalette();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeCommandPalette();
    }
  });
}

function launchSituationBundle(situationId, branchId = '', opts = {}) {
  const bundle = globalThis.JPSituationFinder?.resolveBundle?.(situationId, branchId);
  if (!bundle) return false;

  const preferDesk = opts.desk || (typeof currentDesk === 'string' ? currentDesk : 'phone');

  if (bundle.toolSection && !bundle.noteId && !bundle.scriptId) {
    routeTo(preferDesk, bundle.toolSection);
    return true;
  }

  if (preferDesk === 'chat' && bundle.chatScript && !opts.forcePhone) {
    routeTo('chat', 'payoff');
    if (typeof selectChatScript === 'function') selectChatScript(bundle.chatScript);
    if (bundle.chatMode && typeof responseMode === 'function') responseMode(bundle.chatMode);
    if (typeof showEpicLoanToast === 'function') {
      showEpicLoanToast(`Opened Chat Desk: ${bundle.branchLabel || bundle.title}`);
    }
    return true;
  }

  if (bundle.noteId) {
    routeTo('phone', 'notes');
    if (typeof selectEpicNote === 'function') {
      selectEpicNote(bundle.noteId);
    }
    const sel = $('notes-template-select');
    if (sel) sel.value = bundle.noteId;
    if (bundle.scriptId) {
      globalThis.JPShiftScratchpad?.openScript?.(bundle.scriptId, {
        pairedNoteId: bundle.noteId,
        pairedNoteTitle: bundle.title,
      });
    }
    if (typeof showEpicLoanToast === 'function') {
      const pairNote = bundle.scriptId ? ' + paired Call Script' : '';
      showEpicLoanToast(`Launched ${bundle.branchLabel || bundle.title}${pairNote}`);
    }
    return true;
  }

  if (bundle.scriptId) {
    routeTo('phone', 'scripts');
    globalThis.JPPhoneScripts?.selectScript?.(bundle.scriptId);
    globalThis.JPShiftScratchpad?.openScript?.(bundle.scriptId);
    return true;
  }

  return false;
}
globalThis.JPLaunchSituation = launchSituationBundle;
(() => {
  const sitInput = $('notes-situation-input');
  const sitClear = $('notes-situation-clear');
  const sitResults = $('notes-situation-results');
  if (!sitInput || !sitResults) return;

  function renderSituationMatches(query) {
    const q = String(query || '').trim();
    if (sitClear) sitClear.hidden = !q;
    if (q.length < 2) {
      sitResults.hidden = true;
      sitResults.innerHTML = '';
      return;
    }
    const matches = globalThis.JPSituationFinder?.searchSituations?.(q, { limit: 3 }) || [];
    if (!matches.length) {
      sitResults.hidden = false;
      sitResults.innerHTML = '<div class="situation-empty">No paired situation found. Try keywords like "cancel payment", "frozen credit", "move due date", or "skip".</div>';
      return;
    }

    sitResults.hidden = false;
    sitResults.innerHTML = matches.map(sit => {
      const hasBranches = Array.isArray(sit.branches) && sit.branches.length > 0;
      const decisionHtml = sit.decisionPrompt
        ? `<div class="situation-decision-prompt">${escapeHtml(sit.decisionPrompt)}</div>`
        : '';
      const actionsHtml = hasBranches
        ? `<div class="situation-branch-actions">${sit.branches.map(br =>
            `<button type="button" class="btn btn-sm btn-secondary situation-launch-btn" data-sit-id="${escapeHtml(sit.id)}" data-branch-id="${escapeHtml(br.id)}">${escapeHtml(br.label)}</button>`
          ).join('')}</div>`
        : `<div class="situation-branch-actions"><button type="button" class="btn btn-sm btn-primary situation-launch-btn" data-sit-id="${escapeHtml(sit.id)}" data-branch-id="">Launch Note${sit.scriptId ? ' + Script' : ''}</button></div>`;
      return `
        <article class="situation-match-card">
          <div class="situation-match-head">
            <strong class="situation-match-title">${escapeHtml(sit.title)}</strong>
            <span class="situation-match-cat">${escapeHtml(sit.category)}</span>
          </div>
          <p class="situation-match-summary">${escapeHtml(sit.summary)}</p>
          ${decisionHtml}
          ${actionsHtml}
        </article>
      `;
    }).join('');
  }

  sitInput.addEventListener('input', e => renderSituationMatches(e.target?.value || ''));
  sitClear?.addEventListener('click', () => {
    sitInput.value = '';
    renderSituationMatches('');
    sitInput.focus?.();
  });
  sitResults.addEventListener('click', e => {
    const btn = e.target?.closest?.('.situation-launch-btn');
    if (!btn) return;
    const sitId = btn.dataset?.sitId || '';
    const brId = btn.dataset?.branchId || '';
    if (sitId) {
      launchSituationBundle(sitId, brId, { forcePhone: true });
      sitInput.value = '';
      renderSituationMatches('');
    }
  });
})();

function executeCommand(action) {
  if (!action) return;

  if (action.startsWith('launch-situation:')) {
    const parts = action.split(':');
    launchSituationBundle(parts[1] || '', parts[2] || '');
    return;
  }

  if (action.startsWith('select-faq:')) {
    const faqId = action.replace('select-faq:', '');
    routeTo('phone', 'faqs');
    setTimeout(() => {
      selectFaqItem(faqId);
      const el = $('faq-list')?.querySelector(`[data-id="${faqId}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
    return;
  }

  if (action.startsWith('select-note:')) {
    const noteId = action.replace('select-note:', '');
    routeTo('phone', 'notes');
    setTimeout(() => {
      selectEpicNote(noteId);
      const sel = $('notes-template-select');
      if (sel) sel.value = noteId;
    }, 50);
    return;
  }

  switch (action) {
    case 'open-bank': routeTo(currentDesk, 'bank'); $('bank-routing-number')?.focus(); break;
    case 'open-bank-directory': routeTo(currentDesk, 'bank-directory'); $('bank-dir-search')?.focus(); break;
    case 'open-reply-copilot': routeTo(currentDesk, 'grammar'); globalThis.JPActivateGrammarMode?.('reply-copilot'); $('grammar-input')?.focus?.(); break;
    case 'open-login': routeTo(currentDesk, 'login'); break;
    case 'open-profile': routeTo(currentDesk, 'profile'); break;
    case 'open-updates': routeTo(currentDesk, 'updates'); break;
    case 'open-admin': routeTo(currentDesk, 'admin'); break;
    case 'open-home': routeTo(currentDesk, 'home'); break;
    case 'open-about': routeTo(currentDesk, 'about'); break;
    case 'open-testimonials': routeTo(currentDesk, 'testimonials'); break;
    case 'switch-phone': routeTo('phone', 'notes'); break;
    case 'switch-chat': routeTo('chat', 'payoff'); break;
    case 'open-hotkeys': globalThis.JPHotkeyDirectory?.open?.(); break;
    case 'open-notes': routeTo('phone', 'notes'); break;
    case 'open-faqs': routeTo('phone', 'faqs'); break;
    case 'open-scripts': routeTo('phone', 'scripts'); break;
    case 'open-custom-notes': routeTo('phone', 'custom-notes'); break;
    case 'open-formatter': routeTo('chat', 'formatter'); break;
    case 'open-payoff': routeTo('chat', 'payoff'); break;
    case 'open-quote': routeTo('chat', 'quote'); break;
    case 'open-chat-quickfill': routeTo('chat', 'payoff'); openChatQuickFillModal(); break;
    case 'open-brands': routeTo('phone', 'brands'); break;
    case 'open-payroll': routeTo('phone', 'payroll'); break;
    case 'open-address-guide': routeTo(currentDesk, 'address-guide'); $('address-guide-input')?.focus?.(); break;
    case 'open-state-lookup': routeTo(currentDesk, 'state-lookup'); $('state-lookup-input')?.focus?.(); break;
    case 'open-drill': routeTo(currentDesk, 'drill'); break;
    case 'toggle-theme': $('theme-toggle')?.click(); break;
    case 'toggle-activity': $('activity-pill-btn')?.click(); break;
  }
}

if (commandList) {
  commandList.querySelectorAll('.command-item:not([data-dynamic="true"])').forEach(item => {
    item.addEventListener('click', () => {
      executeCommand(item.dataset.action);
      closeCommandPalette();
    });
  });
}

// Global Keyboard Shortcuts
window.addEventListener('keydown', e => {
  // Recording custom Chat Desk script hotkey inside Arrange & Hotkeys modal
  if (recordingHotkeyScriptId && $('chat-script-order-modal') && !$('chat-script-order-modal').hidden) {
    e.preventDefault();
    e.stopPropagation?.();
    const rawKey = String(e.key || '');
    if (['Alt', 'AltGraph', 'Control', 'Shift', 'Meta', 'OS'].includes(rawKey)) {
      return;
    }
    if (rawKey === 'Escape') {
      recordingHotkeyScriptId = '';
      setChatHotkeyStatus('');
      renderChatScriptOrderList();
      return;
    }
    if ((rawKey === 'Backspace' || rawKey === 'Delete') && !e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey) {
      const targetId = recordingHotkeyScriptId;
      recordingHotkeyScriptId = '';
      const targetItem = CHAT_CANNED_SCRIPTS.find(s => s.id === targetId);
      clearChatScriptCustomHotkey(targetId);
      setChatHotkeyStatus(`Reset hotkey for ${targetItem?.shortLabel || targetId} to default slot.`);
      return;
    }
    const combo = formatHotkeyFromEvent(e);
    if (combo) {
      const targetId = recordingHotkeyScriptId;
      recordingHotkeyScriptId = '';
      const targetItem = CHAT_CANNED_SCRIPTS.find(s => s.id === targetId);
      setChatScriptCustomHotkey(targetId, combo);
      setChatHotkeyStatus(`Assigned ${combo} to ${targetItem?.shortLabel || targetId}`);
      return;
    }
    setChatHotkeyStatus('Use Alt+Key, Alt+Shift+Key, Ctrl+Shift+Key, Ctrl+Alt+Key, or F2/F4/F6-F10 (Alt+Q and Ctrl+K reserved).', { isError: true });
    return;
  }

  // Ctrl+/ or Cmd+/ opens the unified Hotkey Directory Modal
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === '/' || e.code === 'Slash')) {
    e.preventDefault();
    globalThis.JPHotkeyDirectory?.toggle?.();
    return;
  }

  // Let Hotkey Directory capture recording keys or dispatch customizable global hotkeys
  if (globalThis.JPHotkeyDirectory?.handleKeydown?.(e)) {
    return;
  }

  // Ctrl+K / Cmd+K opens Command Palette
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (commandModal?.hidden) openCommandPalette();
    else closeCommandPalette();
    return;
  }
  const inChatScripts = currentSection === 'payoff' || currentSection === 'quote';
  // Default Alt+Q fallback (if global directory didn't already intercept custom Quick-Fill key)
  if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && inChatScripts && String(e.key || '').toLowerCase() === 'q' && !globalThis.JPHotkeyDirectory?.hasCustomKey?.('chat-quickfill')) {
    e.preventDefault();
    if ($('chat-quickfill-modal') && !$('chat-quickfill-modal').hidden) closeChatQuickFillModal();
    else openChatQuickFillModal();
    return;
  }
  // Custom per-user Chat Desk hotkeys + default Alt+1..Alt+0 jumps
  if (inChatScripts) {
    const activateFromShortcut = targetId => {
      e.preventDefault();
      activeChatCannedCat = 'all';
      activeChatScriptGroup = 'all';
      if ($('chat-canned-search')) $('chat-canned-search').value = '';
      if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
        document.querySelectorAll('#chat-canned-cats .notes-cat-chip').forEach(c => {
          c.classList.toggle('active', c.dataset.chatCat === 'all');
        });
        document.querySelectorAll('#chat-script-group-tabs [data-script-group]').forEach(tab => {
          const isAll = (tab.dataset?.scriptGroup || tab.getAttribute?.('data-script-group')) === 'all';
          tab.classList?.toggle?.('active', isAll);
          tab.setAttribute?.('aria-selected', isAll ? 'true' : 'false');
        });
      }
      filterChatCannedScripts({ preserveActive: true });
      setChatActiveScript(targetId);
      focusFirstChatScriptInput();
    };

    const pressedCombo = formatHotkeyFromEvent(e);
    if (pressedCombo) {
      const customOwner = Object.keys(chatScriptHotkeys).find(id => chatScriptHotkeys[id] === pressedCombo);
      if (customOwner) {
        activateFromShortcut(customOwner);
        return;
      }
    }

    if (e.altKey && !e.ctrlKey && !e.metaKey) {
      const keyLower = String(e.key || '').toLowerCase();
      const codeMatch = /^Digit([0-9])$/.exec(String(e.code || ''));
      const digit = codeMatch ? codeMatch[1] : (/^[0-9]$/.test(keyLower) ? keyLower : '');
      if (digit !== '') {
        let idx = -1;
        if (!e.shiftKey) {
          idx = digit === '0' ? 9 : Number(digit) - 1;
        } else if (digit !== '0') {
          idx = 9 + Number(digit); // Alt+Shift+1 -> index 10 (11th script), etc.
        }
        const ordered = getOrderedChatScripts();
        const targetScript = idx >= 0 ? ordered[idx] : null;
        if (targetScript && !chatScriptHotkeys[targetScript.id]) {
          activateFromShortcut(targetScript.id);
          return;
        }
      }
    }
  }
  // Escape closes overlays only (does NOT wipe user data)
  if (e.key === 'Escape') {
    if ($('chat-quickfill-modal') && !$('chat-quickfill-modal').hidden) {
      e.preventDefault();
      closeChatQuickFillModal();
      return;
    }
    if ($('chat-script-order-modal') && !$('chat-script-order-modal').hidden) {
      e.preventDefault();
      closeChatScriptOrderModal();
      return;
    }
    if ($('workspace-sidebar')?.classList?.contains('is-mobile-open')) {
      e.preventDefault();
      closeMobileSidebar();
      return;
    }
    if ($('workspace-boot-screen') && !$('workspace-boot-screen').hidden) {
      e.preventDefault();
      dismissWorkspaceBootScreen();
      return;
    }
    if (commandModal && !commandModal.hidden) {
      e.preventDefault();
      closeCommandPalette();
      return;
    }
    if ($('usage-panel') && !$('usage-panel').hidden) {
      routeTo(currentDesk, currentDesk === 'phone' ? 'notes' : 'payoff');
    }
    return;
  }
  // Ctrl+Enter / Cmd+Enter copies current active output (blocked if required fields are incomplete)
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    if (currentSection === 'notes' && $('copy-note')) {
      e.preventDefault();
      if (!$('copy-note').disabled) {
        $('copy-note').click();
      } else if ($('note-ready-status')) {
        $('note-ready-status').textContent = 'Complete required fields before copying';
      }
    } else if (currentSection === 'faqs' && $('faq-copy-response')) {
      e.preventDefault();
      $('faq-copy-response').click();
    } else if (currentSection === 'formatter') {
      e.preventDefault();
      if (!$('copy')?.disabled) $('copy')?.click();
      else message('Complete required fields before copying.');
    } else if (currentSection === 'payoff') {
      e.preventDefault();
      const inSkipPayment = $('skip-payment-view') && !$('skip-payment-view').hidden;
      const inFollowUp = $('follow-up-view') && !$('follow-up-view').hidden;
      const inTopUp = $('top-up-view') && !$('top-up-view').hidden;
      const inRescind = $('rescind-view') && !$('rescind-view').hidden;
      const inAchReinstatement = $('ach-reinstatement-view') && !$('ach-reinstatement-view').hidden;
      const inLoanOrigination = $('loan-origination-view') && !$('loan-origination-view').hidden;
      const inLoanTransfer = $('loan-transfer-view') && !$('loan-transfer-view').hidden;
      const inQuote = $('quote-view') && !$('quote-view').hidden;
      if (inSkipPayment) {
        if (!$('copy-sp-notation')?.disabled) $('copy-sp-notation')?.click();
        else if ($('sp-notation-status')) $('sp-notation-status').textContent = 'Complete Skip Payment fields before copying notation.';
      } else if (inFollowUp) {
        if (!$('copy-fu-notation')?.disabled) $('copy-fu-notation')?.click();
        else if ($('fu-notation-status')) $('fu-notation-status').textContent = 'Complete required fields before copying notation.';
      } else if (inTopUp) {
        if (!$('copy-tu-notation')?.disabled) $('copy-tu-notation')?.click();
        else if ($('tu-notation-status')) $('tu-notation-status').textContent = 'Complete required fields before copying notation.';
      } else if (inRescind) {
        if (!$('copy-rescind-notation')?.disabled) $('copy-rescind-notation')?.click();
        else if ($('rescind-notation-status')) $('rescind-notation-status').textContent = 'Complete required fields before copying notation.';
      } else if (inAchReinstatement) {
        if (!$('copy-ar-notation')?.disabled) $('copy-ar-notation')?.click();
        else if ($('ar-notation-status')) $('ar-notation-status').textContent = 'Complete required fields before copying notation.';
      } else if (inLoanOrigination) {
        if (!$('copy-lo-notation')?.disabled) $('copy-lo-notation')?.click();
        else if ($('lo-notation-status')) $('lo-notation-status').textContent = 'Complete required fields before copying notation.';
      } else if (inLoanTransfer) {
        if (!$('copy-lt-notation')?.disabled) $('copy-lt-notation')?.click();
        else if ($('lt-notation-status')) $('lt-notation-status').textContent = 'Complete required fields before copying notation.';
      } else if (inQuote) {
        if (!$('copy-quote')?.disabled) $('copy-quote')?.click();
        else if ($('quote-status')) $('quote-status').textContent = 'Complete required fields before copying quote.';
      } else {
        if (!$('copy-payoff-notation')?.disabled) $('copy-payoff-notation')?.click();
        else if ($('payoff-notation-status')) $('payoff-notation-status').textContent = 'Complete required fields before copying notation.';
      }
    } else if (currentSection === 'quote') {
      e.preventDefault();
      if (!$('copy-quote')?.disabled) $('copy-quote')?.click();
      else if ($('quote-status')) $('quote-status').textContent = 'Complete required fields before copying quote.';
    } else if (currentSection === 'payroll') {
      e.preventDefault();
      if (!$('payroll-copy')?.disabled) $('payroll-copy')?.click();
      else if ($('payroll-status')) $('payroll-status').textContent = 'Complete required fields before copying results.';
    }
  }
});

// Wire Adjusted Interest Fee Copy Buttons
if ($('copy-adj-fee-btn')) $('copy-adj-fee-btn').onclick = copyAdjustedFeeAmount;
if ($('copy-adj-fee-direct-btn')) $('copy-adj-fee-direct-btn').onclick = copyAdjustedFeeAmount;

// Type-first date inputs preserve typing without forced popup interruption.

// Start Live U.S. Clocks (EST, CST, PST)
startLiveClocks();

// Clean up timer on window unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', stopLiveClocks);
}

// Update Category Chip Counts dynamically
function updateCategoryChipCounts() {
  if (typeof document === 'undefined' || !document.querySelectorAll) return;
  const chips = document.querySelectorAll('#notesview .notes-cat-chip');
  if (!chips || chips.length === 0) return;

  const total = availableEpicNotes.length;
  chips.forEach(chip => {
    const cat = chip.dataset.cat;
    if (!cat || cat === 'all') {
      chip.textContent = `All (${total})`;
    } else {
      const count = availableEpicNotes.filter(n => n.category === cat).length;
      let label = cat;
      if (cat === 'Verification & Underwriting') label = 'Verification';
      else if (cat === 'Account Servicing & Legal') label = 'Servicing & Legal';
      else if (cat === 'Call Dispositions') label = 'Dispositions';
      chip.textContent = `${label} (${count})`;
    }
  });

  const searchInput = $('notes-search-input');
  if (searchInput) {
    searchInput.placeholder = `Search ${total} EPIC note templates (e.g. ACH revoke, 3-way, bankruptcy, settlement, lite verify)...`;
  }
}
updateCategoryChipCounts();

// --- 13. INTERACTIVE HOMEPAGE, CREATOR STORY & FRESH-VISIT BOOT SCREEN ---
const WORKSPACE_BOOT_KEY = 'jp_workspace_booted_v1';
const BOOT_STEPS_CONFIG = [
  { width: '25%', status: 'Loading 51 EPIC required note templates & 23 Customer FAQs...' },
  { width: '55%', status: 'Mounting 8 brand routing profiles & 183 U.S. bank directories...' },
  { width: '85%', status: 'Initializing 4-slot Five9 Chat Desk & DecisionLogic Payroll Finder...' },
  { width: '100%', status: 'Workstation ready. Client-side privacy active.' }
];

const HOME_DEMO_MODES = {
  formatter: {
    tag: 'FIVE9 / EPICLOAN',
    desk: 'chat',
    section: 'formatter',
    launchLabel: 'Open Chat Formatter',
    default: {
      optionLabel: 'Timestamps: OFF',
      caption: 'A clean record, ready to paste.',
      status: 'Original message order preserved',
      lines: [
        ['Customer:', 'Can you check my payment?'],
        ['Advice:', 'I can help with that.'],
        ['System:', 'Chat terminated by the agent']
      ]
    },
    alt: {
      optionLabel: 'Timestamps: ON',
      caption: 'Timestamps included when your team needs audit timing.',
      status: 'Formatted in 1 click without retyping',
      lines: [
        ['Customer (8:22 AM):', 'Can you check my payment?'],
        ['Advice (8:23 AM):', 'I can help with that.'],
        ['System (8:24 AM):', 'Chat terminated by the agent']
      ]
    }
  },
  pif: {
    tag: 'PAYOFF / FEE CALC',
    desk: 'chat',
    section: 'payoff',
    launchLabel: 'Open Payoff & Quote',
    default: {
      optionLabel: 'Scenario: Exact Match',
      caption: 'Automatic cent math & disclosure checks before you paste.',
      status: 'Difference: $0.00 | Required gate: Ready',
      lines: [
        ['Quote PIF:', '$1,265.18 on next U.S. business day'],
        ['Stage 2:', 'Processing takes 1-2 business days to reflect'],
        ['Notation:', 'PAY IN FULL | Pending Payment: NA | Disclosure: Y']
      ]
    },
    alt: {
      optionLabel: 'Scenario: Managed Fee',
      caption: 'Instantly computes EpicLoan processing difference & fee adjustment.',
      status: 'Difference: +$8.74 calculated automatically',
      lines: [
        ['EpicLoan vs PIF:', '$761.04 - $752.30 = +$8.74 difference'],
        ['Adjusted Fee:', 'Fee adjustment calculated to the exact cent'],
        ['Notation:', 'Subject title prepended + 1-click copy unlocked']
      ]
    }
  },
  notes: {
    tag: '62 TEMPLATES / 23 FAQS',
    desk: 'phone',
    section: 'notes',
    altSection: 'faqs',
    launchLabel: 'Open EPIC Notes',
    altLaunchLabel: 'Open Customer FAQs',
    default: {
      optionLabel: 'View: EPIC Notes',
      caption: 'Guided placeholders & instant live output.',
      status: '62 templates ready offline in your browser',
      lines: [
        ['FOLLOW UP:', 'Time: 09:00PM | Numbers needed: 4, 6, 8,'],
        ['PAY IN FULL:', 'Request Date + Process Date + 9-line format'],
        ['HelpDoc:', 'Direct knowledge link attached per template']
      ]
    },
    alt: {
      optionLabel: 'View: Customer FAQs',
      caption: '23 approved verbatim responses searchable in milliseconds.',
      status: 'Verbatim policy copy with keyword highlights',
      lines: [
        ['Verification:', 'Employment, Income, and Pay-dates required'],
        ['Pre-Approved:', 'Contract is not binding until loan is finalized'],
        ['Early Payoff:', 'No prepayment penalties; save on interest']
      ]
    }
  },
  bank: {
    tag: 'BANK LOOKUP',
    desk: 'chat',
    section: 'bank',
    launchLabel: 'Open Bank Lookup',
    default: {
      optionLabel: 'Sample: 121000358',
      caption: 'Local ABA checksum check + historical Nov 2018 fixture (mock reference).',
      status: 'Mock / historical reference only | Not a live banking API',
      lines: [
        ['Validation:', '121000358 passes weighted mod-10 ABA checksum'],
        ['Sample Bank:', 'BANK OF AMERICA, N.A. (Henrico, VA)'],
        ['Notice:', 'Nov 2018 fixture | Current status: Unknown / not verified']
      ]
    },
    alt: {
      optionLabel: 'Sample: 121000359',
      caption: 'Invalid digits fail local mod-10 ABA validation immediately.',
      status: 'Checksum failed locally (zero external requests)',
      lines: [
        ['Input Check:', '121000359 fails ABA weighted checksum'],
        ['Guidance:', 'Re-check all nine digits of the routing number'],
        ['Boundary:', 'Offline validation only; never queries live banking APIs']
      ]
    }
  }
};

const STORY_CHAPTERS = {
  bottleneck: {
    title: 'Juggling high-volume chats, calls, and portals at once',
    metric: '4+ concurrent queues',
    detail: 'During peak shifts, handling multiple Five9 chats or back-to-back phone calls meant bouncing between EpicLoan, DecisionLogic statements, Notepad scratchpads, and stale docs on limited shift hardware.'
  },
  spark: {
    title: 'A single-file browser utility built between live queues',
    metric: 'Zero server uploads',
    detail: 'To cut dead air without risking customer privacy, John Paul wrote pure HTML and JavaScript tools that run entirely inside one browser tab: formatting Five9 transcripts cleanly without leaving the queue.'
  },
  system: {
    title: 'Scaling to dual desks, 8 brands, and guarded calculations',
    metric: '8 brands & 62 notes',
    detail: 'Each recurring pain point became a guarded workflow: exact integer-cent PIF fee calculators, U.S. business-day date checks skipping federal holidays, 4 isolated Chat Desk tabs, 23 verbatim Customer FAQs, and 183 U.S. bank lines.'
  },
  impact: {
    title: 'Shared with the floor so every agent works with confidence',
    metric: '1-click accuracy',
    detail: 'Required-field blockers stop incomplete notes before copying, Ctrl+K jumps across desks in milliseconds, and every shift runs lighter so representatives focus on the customer instead of fighting tabs.'
  }
};

const STORY_COMPARE_MODES = {
  before: [
    '6+ separate browser tabs and local scratchpads slowing down shift PCs',
    'Manual timestamp cleanup, fragile PIF math, and scattered fee rules',
    'Digging through spreadsheets for brand phone lines and bank CS numbers'
  ],
  after: [
    '1 browser tab holds Phone Desk, 4-slot Chat Desk, Bank Lookup, and 8\u00a0Brands',
    'Exact cent-math calculators & hard gates catch missing fields before copy',
    'Zero external servers: customer info stays inside your active tab only'
  ]
};

let activeHomeDemoMode = 'formatter';
let activeHomeDemoAlt = false;
let activeStoryChapterId = 'bottleneck';
let activeStoryCompareMode = 'after';
let bootStepTimers = [];

function getBootSessionStorage() {
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage) return sessionStorage;
  } catch { }
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) return window.sessionStorage;
  } catch { }
  return null;
}

function setHomeDemoMode(mode = 'formatter', alt = false) {
  const safeMode = HOME_DEMO_MODES[mode] ? mode : 'formatter';
  activeHomeDemoMode = safeMode;
  activeHomeDemoAlt = Boolean(alt);
  const spec = HOME_DEMO_MODES[safeMode];
  const variant = activeHomeDemoAlt ? spec.alt : spec.default;

  if ($('home-demo-tag')) $('home-demo-tag').textContent = spec.tag;
  if ($('home-demo-option-btn')) {
    $('home-demo-option-btn').textContent = variant.optionLabel;
    $('home-demo-option-btn').classList.toggle('active', activeHomeDemoAlt);
    $('home-demo-option-btn').setAttribute('aria-pressed', activeHomeDemoAlt ? 'true' : 'false');
  }
  if ($('home-demo-caption')) $('home-demo-caption').textContent = variant.caption;
  if ($('home-demo-status')) $('home-demo-status').textContent = variant.status;
  if ($('home-demo-launch-btn')) {
    $('home-demo-launch-btn').textContent = (activeHomeDemoAlt && spec.altLaunchLabel) ? spec.altLaunchLabel : spec.launchLabel;
  }

  const convoEl = $('home-demo-convo');
  if (convoEl && typeof document !== 'undefined' && typeof document.createElement === 'function') {
    convoEl.replaceChildren();
    variant.lines.forEach(([speaker, text]) => {
      const p = document.createElement('p');
      const b = document.createElement('b');
      b.textContent = speaker + ' ';
      p.appendChild(b);
      p.appendChild(document.createTextNode(text));
      convoEl.appendChild(p);
    });
  }

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('#home-demo-tabs [data-home-demo]').forEach(tab => {
      const isSelected = tab.dataset.homeDemo === safeMode;
      tab.classList.toggle('active', isSelected);
      tab.setAttribute('aria-selected', isSelected ? 'true' : 'false');
    });
  }
  return { mode: safeMode, alt: activeHomeDemoAlt };
}

function toggleHomeDemoOption() {
  return setHomeDemoMode(activeHomeDemoMode, !activeHomeDemoAlt);
}

const STORY_CHAPTER_ORDER = ['bottleneck', 'spark', 'system', 'impact'];

function setStoryChapter(chapterId = 'bottleneck') {
  const safeId = STORY_CHAPTERS[chapterId] ? chapterId : 'bottleneck';
  activeStoryChapterId = safeId;
  const ch = STORY_CHAPTERS[safeId];
  const idx = Math.max(0, STORY_CHAPTER_ORDER.indexOf(safeId));

  if ($('story-chapter-title')) $('story-chapter-title').textContent = ch.title;
  if ($('story-chapter-metric')) $('story-chapter-metric').textContent = ch.metric;
  if ($('story-chapter-detail')) $('story-chapter-detail').textContent = ch.detail;

  const viewport = $('story-carousel-viewport');
  if (viewport) {
    if (viewport.style && typeof viewport.style.setProperty === 'function') {
      viewport.style.setProperty('--slide-index', String(idx));
      viewport.style.setProperty('--drag-x', '0px');
    }
    if (viewport.dataset) viewport.dataset.activeIndex = String(idx);
  }
  if ($('story-carousel-counter')) {
    $('story-carousel-counter').textContent = `0${idx + 1} / 0${STORY_CHAPTER_ORDER.length}`;
  }

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('#story-chapters [data-story-chapter]').forEach(btn => {
      const isSelected = btn.dataset.storyChapter === safeId;
      btn.classList?.toggle('active', isSelected);
      btn.setAttribute?.('aria-selected', isSelected ? 'true' : 'false');
    });
    document.querySelectorAll('#story-carousel-track [data-story-slide]').forEach(slide => {
      const isSelected = slide.dataset.storySlide === safeId;
      slide.classList?.toggle('is-active', isSelected);
      slide.setAttribute?.('aria-current', isSelected ? 'true' : 'false');
    });
    document.querySelectorAll('#story-carousel-dots [data-story-dot]').forEach(dot => {
      const isSelected = dot.dataset.storyDot === safeId;
      dot.classList?.toggle('is-active', isSelected);
      dot.setAttribute?.('aria-pressed', isSelected ? 'true' : 'false');
    });
  }
  return safeId;
}

function stepStoryChapter(delta = 1) {
  const len = STORY_CHAPTER_ORDER.length;
  const currentIdx = Math.max(0, STORY_CHAPTER_ORDER.indexOf(activeStoryChapterId));
  const step = Number(delta) || 0;
  const nextIdx = ((currentIdx + step) % len + len) % len;
  return setStoryChapter(STORY_CHAPTER_ORDER[nextIdx]);
}

function setStoryCompareMode(mode = 'after') {
  const safeMode = mode === 'before' ? 'before' : 'after';
  activeStoryCompareMode = safeMode;

  if ($('story-compare-before')) {
    $('story-compare-before').classList.toggle('active', safeMode === 'before');
    $('story-compare-before').setAttribute('aria-pressed', safeMode === 'before' ? 'true' : 'false');
  }
  if ($('story-compare-after')) {
    $('story-compare-after').classList.toggle('active', safeMode === 'after');
    $('story-compare-after').setAttribute('aria-pressed', safeMode === 'after' ? 'true' : 'false');
  }

  const listEl = $('story-compare-list');
  if (listEl && typeof document !== 'undefined' && typeof document.createElement === 'function') {
    listEl.replaceChildren();
    STORY_COMPARE_MODES[safeMode].forEach(itemText => {
      const li = document.createElement('li');
      li.textContent = itemText;
      listEl.appendChild(li);
    });
  }
  return safeMode;
}

function clearBootTimers() {
  bootStepTimers.forEach(t => clearTimeout(t));
  bootStepTimers = [];
}

function applyBootStage(stepIndex) {
  const idx = Math.max(0, Math.min(BOOT_STEPS_CONFIG.length - 1, stepIndex));
  const stage = BOOT_STEPS_CONFIG[idx];
  const fillEl = $('boot-progress-fill');
  if (fillEl) {
    if (fillEl.dataset) fillEl.dataset.stage = String(idx);
    fillEl.style.width = stage.width;
  }
  if ($('boot-status-text')) $('boot-status-text').textContent = stage.status;

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('#boot-steps-list [data-boot-step]').forEach(stepEl => {
      const n = Number(stepEl.dataset.bootStep);
      stepEl.classList.toggle('done', n < idx);
      stepEl.classList.toggle('active', n === idx);
    });
  }
}

function dismissWorkspaceBootScreen() {
  clearBootTimers();
  const screen = $('workspace-boot-screen');
  if (screen) {
    screen.classList?.remove('is-exiting');
    screen.hidden = true;
  }
  const bootStorage = getBootSessionStorage();
  if (bootStorage) {
    try { bootStorage.setItem(WORKSPACE_BOOT_KEY, '1'); } catch { }
  }
  return true;
}

function runWorkspaceBootSequence({ force = false } = {}) {
  const screen = $('workspace-boot-screen');
  if (!screen) return false;
  if (!force) {
    clearBootTimers();
    screen.classList?.remove('is-exiting');
    screen.hidden = true;
    return false;
  }

  clearBootTimers();
  screen.classList?.remove('is-exiting');
  screen.hidden = false;
  applyBootStage(0);

  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (reducedMotion) {
    applyBootStage(3);
    bootStepTimers.push(setTimeout(() => dismissWorkspaceBootScreen(), 600));
    return true;
  }

  bootStepTimers.push(setTimeout(() => applyBootStage(1), 650));
  bootStepTimers.push(setTimeout(() => applyBootStage(2), 1350));
  bootStepTimers.push(setTimeout(() => applyBootStage(3), 2050));
  bootStepTimers.push(setTimeout(() => {
    screen.classList?.add('is-exiting');
    bootStepTimers.push(setTimeout(() => dismissWorkspaceBootScreen(), 380));
  }, 2750));
  return true;
}

const CREATOR_CONTACT_EMAIL = 'johnpaulwalkerlacaron@gmail.com';
const CREATOR_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
let creatorCopyEmailTimer = null;

function validateCreatorContactForm(values = {}) {
  const errors = {};
  const trimmedName = String(values.name || '').trim();
  const trimmedEmail = String(values.email || '').trim();
  const trimmedMessage = String(values.message || '').trim();

  if (trimmedName.length < 2) {
    errors.name = 'Please enter your name.';
  }
  if (!trimmedEmail) {
    errors.email = 'Please enter your email address.';
  } else if (!CREATOR_EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (trimmedMessage.length < 10) {
    errors.message = 'Please share a brief note (at least 10 characters).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

function renderCreatorContactErrors(errors = {}) {
  const fields = [
    ['name', 'creator-contact-name', 'creator-contact-name-error'],
    ['email', 'creator-contact-email', 'creator-contact-email-error'],
    ['message', 'creator-contact-message', 'creator-contact-message-error'],
  ];
  fields.forEach(([key, inputId, errorId]) => {
    const inputEl = $(inputId);
    const errEl = $(errorId);
    const msg = errors[key] || '';
    if (inputEl && typeof inputEl.setAttribute === 'function') {
      inputEl.setAttribute('aria-invalid', msg ? 'true' : 'false');
    }
    if (errEl) {
      errEl.textContent = msg;
      errEl.hidden = !msg;
    }
  });
}

function resetCreatorContactModalState() {
  const form = $('creator-contact-form');
  const success = $('creator-contact-success');
  if (form) form.hidden = false;
  if (success) success.hidden = true;
  if ($('creator-contact-name')) $('creator-contact-name').value = '';
  if ($('creator-contact-email')) $('creator-contact-email').value = '';
  if ($('creator-contact-message')) $('creator-contact-message').value = '';
  renderCreatorContactErrors({});
}

function openCreatorContactModal() {
  const modal = $('creator-contact-modal');
  if (!modal) return false;
  modal.hidden = false;
  renderCreatorContactErrors({});
  const nameInput = $('creator-contact-name');
  if (nameInput && typeof nameInput.focus === 'function') {
    nameInput.focus();
  }
  return true;
}

function closeCreatorContactModal({ restoreFocus = true } = {}) {
  const modal = $('creator-contact-modal');
  if (!modal) return false;
  const wasOpen = !modal.hidden;
  modal.hidden = true;
  if (wasOpen && restoreFocus) {
    const trigger = $('creator-contact-btn');
    if (trigger && typeof trigger.focus === 'function') {
      trigger.focus();
    }
  }
  return true;
}

function initCreatorContactModal() {
  const modal = $('creator-contact-modal');
  const openBtn = $('creator-contact-btn');
  const closeBtn = $('creator-contact-close');
  const cancelBtn = $('creator-contact-cancel');
  const copyBtn = $('creator-copy-email-btn');
  const form = $('creator-contact-form');
  const resetBtn = $('creator-contact-reset');

  if (openBtn) openBtn.onclick = () => openCreatorContactModal();
  if (closeBtn) closeBtn.onclick = () => closeCreatorContactModal();
  if (cancelBtn) cancelBtn.onclick = () => closeCreatorContactModal();

  if (modal && typeof modal.addEventListener === 'function') {
    modal.addEventListener('click', event => {
      if (event && event.target === modal) {
        closeCreatorContactModal();
      }
    });
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('keydown', event => {
      if (event && event.key === 'Escape' && $('creator-contact-modal') && !$('creator-contact-modal').hidden) {
        closeCreatorContactModal();
      }
    });
  }

  if (copyBtn) {
    copyBtn.onclick = async () => {
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(CREATOR_CONTACT_EMAIL);
        }
        copyBtn.textContent = 'Email Copied';
        clearTimeout(creatorCopyEmailTimer);
        creatorCopyEmailTimer = setTimeout(() => {
          copyBtn.textContent = 'Copy Email';
        }, 2200);
      } catch {
        copyBtn.textContent = CREATOR_CONTACT_EMAIL;
      }
    };
  }

  ['name', 'email', 'message'].forEach(key => {
    const input = $(`creator-contact-${key}`);
    if (input && typeof input.addEventListener === 'function') {
      input.addEventListener('input', () => {
        const errEl = $(`creator-contact-${key}-error`);
        if (errEl && !errEl.hidden) {
          errEl.textContent = '';
          errEl.hidden = true;
          if (typeof input.setAttribute === 'function') input.setAttribute('aria-invalid', 'false');
        }
      });
    }
  });

  if (form && typeof form.addEventListener === 'function') {
    form.addEventListener('submit', event => {
      if (event && typeof event.preventDefault === 'function') event.preventDefault();
      const values = {
        name: $('creator-contact-name')?.value || '',
        email: $('creator-contact-email')?.value || '',
        message: $('creator-contact-message')?.value || '',
      };
      const result = validateCreatorContactForm(values);
      if (!result.isValid) {
        renderCreatorContactErrors(result.errors);
        return;
      }
      renderCreatorContactErrors({});
      const cleanName = values.name.trim();
      const cleanMessage = values.message.trim();
      if ($('creator-contact-thanks')) {
        $('creator-contact-thanks').textContent = `Thank you, ${cleanName}.`;
      }
      if ($('creator-contact-mailto')) {
        $('creator-contact-mailto').href =
          `mailto:${CREATOR_CONTACT_EMAIL}?subject=${encodeURIComponent(`Workspace & Portfolio inquiry from ${cleanName}`)}&body=${encodeURIComponent(cleanMessage)}`;
      }
      form.hidden = true;
      if ($('creator-contact-success')) $('creator-contact-success').hidden = false;
    });
  }

  if (resetBtn) {
    resetBtn.onclick = () => {
      resetCreatorContactModalState();
      const nameInput = $('creator-contact-name');
      if (nameInput && typeof nameInput.focus === 'function') nameInput.focus();
    };
  }
}

function initCreatorParallax() {
  const showcase = $('creator-showcase');
  if (!showcase || typeof showcase.addEventListener !== 'function' || typeof window === 'undefined') return;
  if (typeof requestAnimationFrame !== 'function') return;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const finePointer = window.matchMedia?.('(pointer: fine)')?.matches ?? true;
  if (reducedMotion || !finePointer) return;

  let currentX = 0;
  let currentY = 0;
  let targetX = 0;
  let targetY = 0;
  let rafId = 0;

  const tick = () => {
    const dx = targetX - currentX;
    const dy = targetY - currentY;
    currentX += dx * 0.14;
    currentY += dy * 0.14;
    if (showcase.style && typeof showcase.style.setProperty === 'function') {
      showcase.style.setProperty('--px', `${currentX.toFixed(2)}px`);
      showcase.style.setProperty('--py', `${currentY.toFixed(2)}px`);
    }
    if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  };

  const kick = () => {
    if (!rafId) rafId = requestAnimationFrame(tick);
  };

  showcase.addEventListener('pointermove', event => {
    if (!event || typeof showcase.getBoundingClientRect !== 'function') return;
    const rect = showcase.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    targetX = Math.max(-1, Math.min(1, nx * 2)) * 10;
    targetY = Math.max(-1, Math.min(1, ny * 2)) * 6;
    kick();
  });

  showcase.addEventListener('pointerleave', () => {
    targetX = 0;
    targetY = 0;
    kick();
  });
}

function initHomeReveals() {
  if (typeof document === 'undefined' || typeof document.querySelectorAll !== 'function') return;
  const nodes = Array.from(document.querySelectorAll('.home-reveal'));
  if (!nodes.length) return;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (reducedMotion || typeof IntersectionObserver !== 'function') {
    nodes.forEach(node => node.classList?.add('is-visible'));
    return;
  }
  document.documentElement?.classList?.add('js-reveal-ready');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList?.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
  nodes.forEach(node => observer.observe(node));
}

function initStoryCarousel() {
  if ($('story-carousel-prev')) $('story-carousel-prev').onclick = () => stepStoryChapter(-1);
  if ($('story-carousel-next')) $('story-carousel-next').onclick = () => stepStoryChapter(1);

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('#story-carousel-track [data-story-slide]').forEach(slide => {
      slide.addEventListener('click', () => {
        if (slide.dataset?.storySlide) setStoryChapter(slide.dataset.storySlide);
      });
      slide.addEventListener('keydown', event => {
        if (!event) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          if (slide.dataset?.storySlide) setStoryChapter(slide.dataset.storySlide);
        }
      });
    });

    document.querySelectorAll('#story-carousel-track [data-story-next]').forEach(btn => {
      btn.addEventListener('click', event => {
        if (event && typeof event.stopPropagation === 'function') event.stopPropagation();
        if (btn.dataset?.storyNext) setStoryChapter(btn.dataset.storyNext);
      });
    });

    document.querySelectorAll('#story-carousel-dots [data-story-dot]').forEach(dot => {
      dot.addEventListener('click', () => {
        if (dot.dataset?.storyDot) setStoryChapter(dot.dataset.storyDot);
      });
    });
  }

  const stage = $('story-chapter-spotlight');
  if (stage && typeof stage.addEventListener === 'function') {
    stage.addEventListener('keydown', event => {
      if (!event) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepStoryChapter(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepStoryChapter(-1);
      }
    });
  }
}

const HOME_SANDBOX_CHAT_SCENARIOS = {
  payment: {
    concern: 'Customer inquired about upcoming scheduled payment confirmation and debit date.',
    lines: [
      { time: '09:14 AM', speaker: 'Customer (Alex Morgan)', text: 'Hi, my name is Alex Morgan. Can you confirm if my upcoming payment is scheduled?' },
      { time: '09:15 AM', speaker: 'Agent', text: 'Hello Alex. I would be happy to check your payment schedule for you.' },
      { time: '09:16 AM', speaker: 'Customer (Alex Morgan)', text: 'Thank you, I just wanted to double-check the debit date.' }
    ]
  },
  payoff: {
    concern: 'Customer requested a same-day Pay in Full quote and payment authorization steps.',
    lines: [
      { time: '10:02 AM', speaker: 'Customer (Jordan Taylor)', text: 'Hi, this is Jordan Taylor. What would my payoff amount be if I pay today?' },
      { time: '10:03 AM', speaker: 'Agent', text: 'Hello Jordan. Let me calculate your Pay in Full quote for today\'s date.' },
      { time: '10:04 AM', speaker: 'Customer (Jordan Taylor)', text: 'Sounds good, please share the next steps.' }
    ]
  },
  verify: {
    concern: 'Customer requested verification to update primary callback contact information.',
    lines: [
      { time: '11:20 AM', speaker: 'Customer (Sam Patel)', text: 'Hello, this is Sam Patel. I need to update my callback phone number.' },
      { time: '11:21 AM', speaker: 'Agent', text: 'Certainly Sam. After verifying your profile, I can walk you through updating that contact detail.' },
      { time: '11:22 AM', speaker: 'Customer (Sam Patel)', text: 'Appreciate the quick help.' }
    ]
  }
};

const HOME_SANDBOX_PAYOFF_PRESETS = {
  pending: {
    label: 'PIF + Pending ACH',
    customer: 'Alex Morgan',
    quote: '1245.50',
    pending: '320.00',
    acct: '4821',
    method: 'ACH Debit'
  },
  sameDay: {
    label: 'Same-Day Full PIF',
    customer: 'Jordan Taylor',
    quote: '845.00',
    pending: '0.00',
    acct: '4210',
    method: 'Debit Card'
  },
  split: {
    label: 'Split Payoff',
    customer: 'Sam Patel',
    quote: '1580.75',
    pending: '415.25',
    acct: '7719',
    method: 'ACH Debit'
  }
};

const HOME_SANDBOX_COMPANION_PRESETS = {
  'payoff-pending': {
    label: 'Payoff + Pending',
    customer: 'Jordan Taylor (Sample)',
    rawText: 'cx jordan taylor called, wants to pay off loan today, quote 845.00, has 210.00 pending ach on 11/15, wants remaining 635.00 drafted from acct 4210, asked abt confirmation email',
    polishedNote: 'EPIC CALL NOTE | PAYOFF WITH PENDING PAYMENT\nCustomer Jordan Taylor called requesting a full loan payoff today. Verified PIF quote of $845.00 with a $210.00 scheduled ACH payment currently pending (11/15). Customer authorized the remaining payoff balance of $635.00 from account ending ****4210 to debit on the next U.S. business day. Confirmed payoff confirmation email will be issued once both payments clear.',
    scriptTitle: 'Payoff + Pending Authorization Disclosure',
    scriptText: '"Thank you, Jordan. Your full payoff quote today is $845.00. Because your $210.00 payment is already pending, do you authorize us to draft the remaining payoff balance of $635.00 from your account ending in 4210 on the next U.S. business day? Please note that if the pending payment does not clear, the remaining balance would still be due."'
  },
  'due-date': {
    label: 'Due Date Move',
    customer: 'Sam Patel (Sample)',
    rawText: 'cx sam patel payday moved from fri to mon, wants to push 11/20 pmt to 11/24, verified last 4 ssn + dob, confirmed no extra late fee',
    polishedNote: 'EPIC CALL NOTE | PAYMENT DUE DATE ADJUSTMENT\nCustomer Sam Patel called to request moving their upcoming 11/20 payment to 11/24 due to an employer payroll shift from Friday to Monday. Identity verified via last 4 of SSN and date of birth. Updated scheduled debit date to 11/24 and confirmed no late fee applies to this approved adjustment.',
    scriptTitle: 'Due Date Adjustment Confirmation Script',
    scriptText: '"Thank you for verifying your details, Sam. I have updated your scheduled payment date from November 20 to November 24 to align with your new Monday pay schedule. There is no late fee for this adjustment, and your confirmation summary will arrive shortly by email."'
  },
  'ach-auth': {
    label: 'ACH Authorization',
    customer: 'Alex Morgan (Sample)',
    rawText: 'cx alex morgan updating bank to chase acct ending 7719, authorized one-time 340.00 ach debit for next biz day, read ach opt-in',
    polishedNote: 'EPIC CALL NOTE | ONE-TIME ACH AUTHORIZATION\nCustomer Alex Morgan updated banking details to account ending ****7719 and provided verbal authorization for a one-time ACH debit of $340.00 scheduled for the next U.S. business day. Read mandatory ACH authorization disclosure verbatim and confirmed customer acceptance.',
    scriptTitle: 'One-Time ACH Debit Verbatim Script',
    scriptText: '"Alex, to finalize your request, do you authorize a one-time electronic ACH debit of $340.00 from your checking account ending in 7719 on the next U.S. business day? You may revoke this authorization by contacting us at least three business days prior to the scheduled debit date."'
  }
};

const HOME_SANDBOX_PHONE_SCENARIOS = {
  'payoff-calc': {
    leftTitle: 'LIVE PAYOFF INPUTS',
    rightTitle: 'AUTO-CALCULATED PAYOFF & NOTE',
    rightBadge: 'Exact Cents',
    employer: 'Alex Morgan (Sample)',
    meta: 'Live integer-cent payoff subtraction + instant EPIC note'
  },
  'companion-script': {
    leftTitle: 'CALL COMPANION JOTTINGS',
    rightTitle: 'POLISHED NOTE & VERBATIM SCRIPT',
    rightBadge: 'Paired Output',
    employer: 'Jordan Taylor (Sample)',
    meta: 'Turns messy live-call shorthand into audit-ready EPIC notes + compliance scripts'
  },
  payroll: {
    leftTitle: 'SYNTHETIC TRANSACTION ROWS',
    rightTitle: '4-DEPOSIT PAYROLL SUMMARY',
    rightBadge: 'Exact Cents',
    employer: 'Northwind Logistics',
    meta: 'Exact integer-cent 4-deposit average across biweekly & semi-monthly schedules',
    schedules: {
      biweekly: {
        label: 'Biweekly',
        employer: 'Northwind Logistics',
        meta: 'Biweekly payroll schedule | Exact integer-cent 4-deposit average',
        rows: [
          { label: '11/15/2026 Payroll Deposit', cents: 142500 },
          { label: '11/01/2026 Payroll Deposit', cents: 138000 },
          { label: '10/18/2026 Payroll Deposit', cents: 144500 },
          { label: '10/04/2026 Payroll Deposit', cents: 140500 }
        ]
      },
      semimonthly: {
        label: 'Semi-Monthly',
        employer: 'Brightleaf Services',
        meta: 'Semi-monthly schedule (1st & 15th) | Exact integer-cent 4-deposit average',
        rows: [
          { label: '11/15/2026 Payroll Deposit', cents: 164000 },
          { label: '11/01/2026 Payroll Deposit', cents: 161000 },
          { label: '10/15/2026 Payroll Deposit', cents: 163500 },
          { label: '10/01/2026 Payroll Deposit', cents: 161500 }
        ]
      }
    }
  }
};

let activeHomeProblemView = 'both';
let activeHomeSandboxDesk = 'chat';
let activeHomeSandboxChatScenario = 'payment';
let activeHomeSandboxChatOpts = { timestamps: false, concern: true, termination: true };
let activeHomeSandboxPhoneScenario = 'payoff-calc';
let homeSandboxPayoffState = { ...HOME_SANDBOX_PAYOFF_PRESETS.pending, preset: 'pending' };
let homeSandboxCompanionState = {
  preset: 'payoff-pending',
  rawText: HOME_SANDBOX_COMPANION_PRESETS['payoff-pending'].rawText
};
let activeHomeSandboxPayrollSchedule = 'biweekly';
let sandboxCopyTimer = null;

function setHomeProblemView(focus = 'both') {
  const safeFocus = (focus === 'before' || focus === 'after') ? focus : 'both';
  activeHomeProblemView = safeFocus;
  const grid = $('home-problem-grid');
  if (grid && grid.dataset) {
    grid.dataset.compareFocus = safeFocus;
  }
  const map = [
    ['home-problem-toggle-both', 'both'],
    ['home-problem-toggle-fragmented', 'before'],
    ['home-problem-toggle-unified', 'after']
  ];
  map.forEach(([id, key]) => {
    const btn = $(id);
    if (!btn) return;
    const isActive = safeFocus === key;
    btn.classList?.toggle('active', isActive);
    btn.setAttribute?.('aria-pressed', isActive ? 'true' : 'false');
  });
  return safeFocus;
}

function renderHomeSandboxChat() {
  const rawEl = $('sandbox-chat-raw');
  const outEl = $('sandbox-chat-formatted');
  const concernEl = $('sandbox-chat-concern-box');
  const spec = HOME_SANDBOX_CHAT_SCENARIOS[activeHomeSandboxChatScenario] || HOME_SANDBOX_CHAT_SCENARIOS.payment;

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('[data-sandbox-chat-scenario]').forEach(btn => {
      const match = btn.dataset?.sandboxChatScenario === activeHomeSandboxChatScenario;
      btn.classList?.toggle('active', match);
      btn.setAttribute?.('aria-pressed', match ? 'true' : 'false');
    });
  }

  const tsBtn = $('sandbox-chat-ts');
  if (tsBtn) {
    tsBtn.classList?.toggle('active', activeHomeSandboxChatOpts.timestamps);
    tsBtn.setAttribute?.('aria-pressed', activeHomeSandboxChatOpts.timestamps ? 'true' : 'false');
    tsBtn.textContent = activeHomeSandboxChatOpts.timestamps ? 'Timestamps: ON' : 'Timestamps: OFF';
  }
  const concernBtn = $('sandbox-chat-concern');
  if (concernBtn) {
    concernBtn.classList?.toggle('active', activeHomeSandboxChatOpts.concern);
    concernBtn.setAttribute?.('aria-pressed', activeHomeSandboxChatOpts.concern ? 'true' : 'false');
    concernBtn.textContent = activeHomeSandboxChatOpts.concern ? 'Extract Concern: ON' : 'Extract Concern: OFF';
  }
  const termBtn = $('sandbox-chat-term');
  if (termBtn) {
    termBtn.classList?.toggle('active', activeHomeSandboxChatOpts.termination);
    termBtn.setAttribute?.('aria-pressed', activeHomeSandboxChatOpts.termination ? 'true' : 'false');
    termBtn.textContent = activeHomeSandboxChatOpts.termination ? 'Termination Tag: ON' : 'Termination Tag: OFF';
  }

  if (rawEl) {
    rawEl.textContent = spec.lines.map(item => `[${item.time}] ${item.speaker}: ${item.text}`).join('\n');
  }
  if (outEl) {
    const formatted = spec.lines.map(item => {
      const prefix = activeHomeSandboxChatOpts.timestamps ? `${item.speaker} (${item.time})` : item.speaker;
      return `${prefix}: ${item.text}`;
    });
    if (activeHomeSandboxChatOpts.termination) {
      formatted.push('System: Chat terminated by the agent');
    }
    outEl.textContent = formatted.join('\n');
  }
  if (concernEl) {
    concernEl.hidden = !activeHomeSandboxChatOpts.concern;
    if (activeHomeSandboxChatOpts.concern) {
      concernEl.textContent = `Extracted Concern: ${spec.concern}`;
    }
  }
}

function parseHomeSandboxCents(raw) {
  const cleaned = String(raw ?? '').replace(/[^0-9.]/g, '');
  if (!cleaned) return 0;
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num * 100);
}

function computeHomeSandboxPayoff(state = homeSandboxPayoffState) {
  const quoteCents = parseHomeSandboxCents(state?.quote);
  const pendingCents = parseHomeSandboxCents(state?.pending);
  const rawDiff = quoteCents - pendingCents;
  const exceedsQuote = pendingCents > quoteCents && quoteCents > 0;
  const remainingCents = Math.max(0, rawDiff);
  const hasPending = pendingCents > 0;
  const acctDigits = String(state?.acct || '4821').replace(/\D/g, '').slice(-4) || '4821';
  const method = state?.method === 'Debit Card' ? 'Debit Card' : 'ACH Debit';
  const customer = String(state?.customer || 'Alex Morgan').trim() || 'Alex Morgan';

  const quoteFormatted = formatCurrency(quoteCents);
  const pendingFormatted = hasPending ? formatCurrency(pendingCents) : '$0.00 (NA)';
  const remainingFormatted = formatCurrency(remainingCents);

  const noteText = exceedsQuote
    ? `HOLD | Pending payment (${formatCurrency(pendingCents)}) exceeds PIF quote (${quoteFormatted}). Verify ledger before authorizing additional debit.`
    : hasPending
      ? `Cx ${customer} authorized remaining payoff balance of ${remainingFormatted} via ${method} from account ending ****${acctDigits} after ${formatCurrency(pendingCents)} pending payment clears (PIF quote: ${quoteFormatted}). Debit date: Next U.S. Business Day. Verbatim payoff disclosure read & accepted.`
      : `Cx ${customer} authorized full PIF payoff of ${remainingFormatted} via ${method} from account ending ****${acctDigits} (No pending payment). Debit date: Next U.S. Business Day. Verbatim payoff disclosure read & accepted.`;

  const article = /^[aeiou]/i.test(method) ? 'an' : 'a';
  const scriptText = exceedsQuote
    ? '"Before we process anything today, let me double-check your pending payment against your current payoff balance so you are never overcharged."'
    : hasPending
      ? `"Your full payoff quote today is ${quoteFormatted}. After subtracting your pending ${formatCurrency(pendingCents)} payment, do you authorize ${article} ${method} of ${remainingFormatted} from account ending in ${acctDigits} for the next U.S. business day?"`
      : `"Your full payoff quote today is ${remainingFormatted}. Do you authorize a one-time ${method} of ${remainingFormatted} from account ending in ${acctDigits} on the next U.S. business day?"`;

  return {
    quoteCents,
    pendingCents,
    remainingCents,
    hasPending,
    exceedsQuote,
    acctDigits,
    method,
    customer,
    quoteFormatted,
    pendingFormatted,
    remainingFormatted,
    noteText,
    scriptText
  };
}

function polishHomeSandboxCompanionNote(rawText = '', presetKey = 'payoff-pending') {
  const preset = HOME_SANDBOX_COMPANION_PRESETS[presetKey] || HOME_SANDBOX_COMPANION_PRESETS['payoff-pending'];
  const trimmed = String(rawText || '').trim();
  if (!trimmed || trimmed === preset.rawText.trim()) {
    return {
      polishedNote: preset.polishedNote,
      scriptTitle: preset.scriptTitle,
      scriptText: preset.scriptText,
      isCustom: false
    };
  }

  let polished = trimmed
    .replace(/\bcx\b/gi, 'Customer')
    .replace(/\bpmt\b/gi, 'payment')
    .replace(/\bpif\b/gi, 'paid-in-full payoff')
    .replace(/\babt\b/gi, 'about')
    .replace(/\bacct\b/gi, 'account')
    .replace(/\bbiz\b/gi, 'business')
    .replace(/\bach\b/gi, 'ACH')
    .replace(/\bssn\b/gi, 'SSN')
    .replace(/\bdob\b/gi, 'DOB')
    .replace(/\bw\//gi, 'with ')
    .replace(/\s+/g, ' ')
    .trim();

  polished = polished.charAt(0).toUpperCase() + polished.slice(1);
  if (!/[.!?]$/.test(polished)) polished += '.';

  const lower = trimmed.toLowerCase();
  let matchedPreset = preset;
  let tag = 'GENERAL CALL SUMMARY';
  if (/pay\s*off|pif|quote|pending/.test(lower)) {
    matchedPreset = HOME_SANDBOX_COMPANION_PRESETS['payoff-pending'];
    tag = 'PAYOFF & PENDING FOLLOW-UP';
  } else if (/due\s*date|payday|push|move|resched|extension/.test(lower)) {
    matchedPreset = HOME_SANDBOX_COMPANION_PRESETS['due-date'];
    tag = 'PAYMENT DUE DATE ADJUSTMENT';
  } else if (/ach|bank|debit|routing|chase|checking/.test(lower)) {
    matchedPreset = HOME_SANDBOX_COMPANION_PRESETS['ach-auth'];
    tag = 'ACH AUTHORIZATION';
  }

  return {
    polishedNote: `EPIC CALL NOTE | ${tag}\n${polished}\nVerification & required disclosures completed in session.`,
    scriptTitle: matchedPreset.scriptTitle,
    scriptText: matchedPreset.scriptText,
    isCustom: true
  };
}

function copyHomeSandboxText(text, btn, defaultLabel) {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text);
    }
  } catch { /* fallback no-op in sandboxed tests */ }
  if (btn) {
    btn.textContent = 'Copied!';
    clearTimeout(sandboxCopyTimer);
    sandboxCopyTimer = setTimeout(() => {
      btn.textContent = defaultLabel;
    }, 1500);
  }
}

function renderHomeSandboxPayoffOutput(outputEl) {
  if (!outputEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  outputEl.replaceChildren();
  const calc = computeHomeSandboxPayoff(homeSandboxPayoffState);

  const summaryRows = [
    ['PIF Quote Total', calc.quoteFormatted, false],
    ['Less Pending Payment', calc.hasPending ? `-${formatCurrency(calc.pendingCents)}` : '$0.00 (NA)', false],
    ['Remaining Payoff Balance', calc.exceedsQuote ? 'Check Pending > Quote' : calc.remainingFormatted, true],
    ['Scheduled Debit Date', 'Next U.S. Business Day (Holiday-safe)', false]
  ];
  summaryRows.forEach(([k, v, isTotal]) => {
    const row = document.createElement('div');
    row.className = isTotal ? 'home-mini-ledger-total' : 'home-mini-ledger-row';
    const s = document.createElement('span');
    s.textContent = k;
    const st = document.createElement('strong');
    st.textContent = v;
    row.appendChild(s);
    row.appendChild(st);
    outputEl.appendChild(row);
  });

  const noteCard = document.createElement('div');
  noteCard.className = 'home-sandbox-output-card';
  const noteHead = document.createElement('div');
  noteHead.className = 'home-sandbox-output-head';
  const noteLabel = document.createElement('span');
  noteLabel.textContent = 'AUTO-GENERATED EPIC PAYOFF NOTE';
  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'home-mini-action';
  copyBtn.textContent = 'Copy Note';
  copyBtn.addEventListener('click', () => copyHomeSandboxText(calc.noteText, copyBtn, 'Copy Note'));
  noteHead.appendChild(noteLabel);
  noteHead.appendChild(copyBtn);
  const noteBody = document.createElement('pre');
  noteBody.className = 'home-sandbox-output-body';
  noteBody.textContent = calc.noteText;
  noteCard.appendChild(noteHead);
  noteCard.appendChild(noteBody);
  outputEl.appendChild(noteCard);

  const scriptCard = document.createElement('div');
  scriptCard.className = 'home-sandbox-output-card is-script';
  const scriptHead = document.createElement('div');
  scriptHead.className = 'home-sandbox-output-head';
  const scriptBadge = document.createElement('span');
  scriptBadge.className = 'home-sandbox-script-badge';
  scriptBadge.textContent = 'PAIRED VERBATIM DISCLOSURE';
  scriptHead.appendChild(scriptBadge);
  const scriptBody = document.createElement('p');
  scriptBody.className = 'home-sandbox-script-text';
  scriptBody.textContent = calc.scriptText;
  scriptCard.appendChild(scriptHead);
  scriptCard.appendChild(scriptBody);
  outputEl.appendChild(scriptCard);
}

function renderHomeSandboxCompanionOutput(outputEl) {
  if (!outputEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  outputEl.replaceChildren();
  const result = polishHomeSandboxCompanionNote(homeSandboxCompanionState.rawText, homeSandboxCompanionState.preset);

  const noteCard = document.createElement('div');
  noteCard.className = 'home-sandbox-output-card';
  const noteHead = document.createElement('div');
  noteHead.className = 'home-sandbox-output-head';
  const noteLabel = document.createElement('span');
  noteLabel.textContent = result.isCustom ? 'POLISHED EPIC NOTE (LIVE)' : 'POLISHED EPIC CALL NOTE';
  const copyNoteBtn = document.createElement('button');
  copyNoteBtn.type = 'button';
  copyNoteBtn.className = 'home-mini-action';
  copyNoteBtn.textContent = 'Copy Note';
  copyNoteBtn.addEventListener('click', () => copyHomeSandboxText(result.polishedNote, copyNoteBtn, 'Copy Note'));
  noteHead.appendChild(noteLabel);
  noteHead.appendChild(copyNoteBtn);
  const noteBody = document.createElement('pre');
  noteBody.className = 'home-sandbox-output-body';
  noteBody.textContent = result.polishedNote;
  noteCard.appendChild(noteHead);
  noteCard.appendChild(noteBody);
  outputEl.appendChild(noteCard);

  const scriptCard = document.createElement('div');
  scriptCard.className = 'home-sandbox-output-card is-script';
  const scriptHead = document.createElement('div');
  scriptHead.className = 'home-sandbox-output-head';
  const scriptBadge = document.createElement('span');
  scriptBadge.className = 'home-sandbox-script-badge';
  scriptBadge.textContent = `VERBATIM SCRIPT: ${result.scriptTitle}`;
  const copyScriptBtn = document.createElement('button');
  copyScriptBtn.type = 'button';
  copyScriptBtn.className = 'home-mini-action';
  copyScriptBtn.textContent = 'Copy Script';
  copyScriptBtn.addEventListener('click', () => copyHomeSandboxText(result.scriptText, copyScriptBtn, 'Copy Script'));
  scriptHead.appendChild(scriptBadge);
  scriptHead.appendChild(copyScriptBtn);
  const scriptBody = document.createElement('p');
  scriptBody.className = 'home-sandbox-script-text';
  scriptBody.textContent = result.scriptText;
  scriptCard.appendChild(scriptHead);
  scriptCard.appendChild(scriptBody);
  outputEl.appendChild(scriptCard);
}

function setHomeSandboxPhoneScenario(scenario = 'payoff-calc') {
  const safe = HOME_SANDBOX_PHONE_SCENARIOS[scenario] ? scenario : 'payoff-calc';
  activeHomeSandboxPhoneScenario = safe;
  renderHomeSandboxPhone();
  return safe;
}

function renderHomeSandboxPhone() {
  const spec = HOME_SANDBOX_PHONE_SCENARIOS[activeHomeSandboxPhoneScenario] || HOME_SANDBOX_PHONE_SCENARIOS['payoff-calc'];
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('[data-sandbox-phone-scenario]').forEach(btn => {
      const match = btn.dataset?.sandboxPhoneScenario === activeHomeSandboxPhoneScenario;
      btn.classList?.toggle('active', match);
      btn.setAttribute?.('aria-pressed', match ? 'true' : 'false');
    });
  }
  if ($('sandbox-phone-left-title')) $('sandbox-phone-left-title').textContent = spec.leftTitle;
  if ($('sandbox-phone-right-title')) $('sandbox-phone-right-title').textContent = spec.rightTitle;
  if ($('sandbox-phone-right-badge')) $('sandbox-phone-right-badge').textContent = spec.rightBadge || 'Exact Cents';

  const inputEl = $('sandbox-phone-input');
  const outputEl = $('sandbox-phone-output');
  if (!inputEl || !outputEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;

  inputEl.replaceChildren();
  outputEl.replaceChildren();

  if (activeHomeSandboxPhoneScenario === 'payoff-calc') {
    if ($('sandbox-phone-employer')) $('sandbox-phone-employer').textContent = `${homeSandboxPayoffState.customer} (Sample)`;
    if ($('sandbox-phone-meta')) $('sandbox-phone-meta').textContent = spec.meta;

    const presetBar = document.createElement('div');
    presetBar.className = 'home-sandbox-preset-bar';
    Object.entries(HOME_SANDBOX_PAYOFF_PRESETS).forEach(([key, preset]) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `home-sandbox-subchip${homeSandboxPayoffState.preset === key ? ' active' : ''}`;
      chip.textContent = preset.label;
      chip.addEventListener('click', () => {
        homeSandboxPayoffState = { ...preset, preset: key };
        renderHomeSandboxPhone();
      });
      presetBar.appendChild(chip);
    });
    inputEl.appendChild(presetBar);

    const makeField = (labelText, value, key, placeholder) => {
      const row = document.createElement('div');
      row.className = 'home-mini-ledger-row home-sandbox-field-row';
      const lbl = document.createElement('span');
      lbl.textContent = labelText;
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'home-sandbox-num-input';
      inp.value = value;
      inp.placeholder = placeholder;
      inp.setAttribute('aria-label', labelText);
      inp.addEventListener('input', () => {
        homeSandboxPayoffState[key] = inp.value;
        homeSandboxPayoffState.preset = 'custom';
        renderHomeSandboxPayoffOutput(outputEl);
      });
      row.appendChild(lbl);
      row.appendChild(inp);
      return row;
    };

    inputEl.appendChild(makeField('PIF Quote Amount ($)', homeSandboxPayoffState.quote, 'quote', '1245.50'));
    inputEl.appendChild(makeField('Pending Payment ($)', homeSandboxPayoffState.pending, 'pending', '0.00'));
    inputEl.appendChild(makeField('Account Ending (4 digits)', homeSandboxPayoffState.acct, 'acct', '4821'));

    const methodRow = document.createElement('div');
    methodRow.className = 'home-mini-ledger-row home-sandbox-field-row';
    const mLbl = document.createElement('span');
    mLbl.textContent = 'Payment Method';
    const mGroup = document.createElement('div');
    mGroup.className = 'home-sandbox-method-group';
    ['ACH Debit', 'Debit Card'].forEach(method => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `home-sandbox-subchip${homeSandboxPayoffState.method === method ? ' active' : ''}`;
      btn.textContent = method;
      btn.addEventListener('click', () => {
        homeSandboxPayoffState.method = method;
        renderHomeSandboxPhone();
      });
      mGroup.appendChild(btn);
    });
    methodRow.appendChild(mLbl);
    methodRow.appendChild(mGroup);
    inputEl.appendChild(methodRow);

    renderHomeSandboxPayoffOutput(outputEl);
    return;
  }

  if (activeHomeSandboxPhoneScenario === 'companion-script') {
    const activePreset = HOME_SANDBOX_COMPANION_PRESETS[homeSandboxCompanionState.preset] || HOME_SANDBOX_COMPANION_PRESETS['payoff-pending'];
    if ($('sandbox-phone-employer')) $('sandbox-phone-employer').textContent = activePreset.customer;
    if ($('sandbox-phone-meta')) $('sandbox-phone-meta').textContent = spec.meta;

    const presetBar = document.createElement('div');
    presetBar.className = 'home-sandbox-preset-bar';
    Object.entries(HOME_SANDBOX_COMPANION_PRESETS).forEach(([key, preset]) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `home-sandbox-subchip${homeSandboxCompanionState.preset === key ? ' active' : ''}`;
      chip.textContent = preset.label;
      chip.addEventListener('click', () => {
        homeSandboxCompanionState = { preset: key, rawText: preset.rawText };
        renderHomeSandboxPhone();
      });
      presetBar.appendChild(chip);
    });
    inputEl.appendChild(presetBar);

    const textarea = document.createElement('textarea');
    textarea.className = 'home-sandbox-textarea';
    textarea.rows = 5;
    textarea.value = homeSandboxCompanionState.rawText;
    textarea.placeholder = 'Type messy call shorthand (e.g., cx called abt pif quote 900, 200 pending ach)...';
    textarea.setAttribute('aria-label', 'Raw Call Companion shorthand notes');
    textarea.addEventListener('input', () => {
      homeSandboxCompanionState.rawText = textarea.value;
      renderHomeSandboxCompanionOutput(outputEl);
    });
    inputEl.appendChild(textarea);

    const actionRow = document.createElement('div');
    actionRow.className = 'home-sandbox-companion-actions';
    const hint = document.createElement('span');
    hint.className = 'home-sandbox-hint';
    hint.textContent = 'Edit shorthand above to see live EPIC note polishing + script pairing.';
    const polishBtn = document.createElement('button');
    polishBtn.type = 'button';
    polishBtn.className = 'home-sandbox-polish-btn';
    polishBtn.textContent = 'Polish + Pair Script';
    polishBtn.addEventListener('click', () => renderHomeSandboxCompanionOutput(outputEl));
    actionRow.appendChild(hint);
    actionRow.appendChild(polishBtn);
    inputEl.appendChild(actionRow);

    renderHomeSandboxCompanionOutput(outputEl);
    return;
  }

  // Payroll Averager (consolidated with Biweekly / Semi-Monthly switcher)
  const sched = spec.schedules[activeHomeSandboxPayrollSchedule] || spec.schedules.biweekly;
  if ($('sandbox-phone-employer')) $('sandbox-phone-employer').textContent = sched.employer;
  if ($('sandbox-phone-meta')) $('sandbox-phone-meta').textContent = sched.meta;

  const schedBar = document.createElement('div');
  schedBar.className = 'home-sandbox-preset-bar';
  Object.entries(spec.schedules).forEach(([key, entry]) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `home-sandbox-subchip${activeHomeSandboxPayrollSchedule === key ? ' active' : ''}`;
    chip.textContent = entry.label;
    chip.addEventListener('click', () => {
      activeHomeSandboxPayrollSchedule = key;
      renderHomeSandboxPhone();
    });
    schedBar.appendChild(chip);
  });
  inputEl.appendChild(schedBar);

  const totalCents = sched.rows.reduce((sum, r) => sum + r.cents, 0);
  const avgCents = Math.round(totalCents / sched.rows.length);
  sched.rows.forEach(item => {
    const row = document.createElement('div');
    row.className = 'home-mini-ledger-row';
    const s = document.createElement('span');
    s.textContent = item.label;
    const st = document.createElement('strong');
    st.textContent = formatCurrency(item.cents);
    row.appendChild(s);
    row.appendChild(st);
    inputEl.appendChild(row);
  });
  const outSummary = [
    ['Total across 4 deposits', formatCurrency(totalCents), false],
    ['Average net deposit', formatCurrency(avgCents), true],
    ['Calculation precision', 'Exact integer cents (zero float drift)', false]
  ];
  outSummary.forEach(([k, v, isTotal]) => {
    const row = document.createElement('div');
    row.className = isTotal ? 'home-mini-ledger-total' : 'home-mini-ledger-row';
    const s = document.createElement('span');
    s.textContent = k;
    const st = document.createElement('strong');
    st.textContent = v;
    row.appendChild(s);
    row.appendChild(st);
    outputEl.appendChild(row);
  });
}

function validateHomeSandboxRouting(rawValue = '') {
  const routing = String(rawValue || '').trim();
  const externalValidator = globalThis.JPBankLookup?.validateRoutingNumber;
  let validation;
  if (typeof externalValidator === 'function') {
    validation = externalValidator(routing);
  } else if (!routing) {
    validation = { valid: false, message: 'Enter a nine-digit routing number.' };
  } else if (!/^[0-9]{9}$/.test(routing)) {
    validation = { valid: false, message: 'Use exactly nine digits (0-9), without spaces or punctuation.' };
  } else {
    const prefix = Number(routing.slice(0, 2));
    const allowedPrefix = prefix <= 12 || (prefix >= 21 && prefix <= 32) || (prefix >= 61 && prefix <= 72) || prefix === 80;
    const weights = [3, 7, 1, 3, 7, 1, 3, 7, 1];
    const sum = [...routing].reduce((acc, d, idx) => acc + Number(d) * weights[idx], 0);
    if (routing === '000000000' || !allowedPrefix || sum % 10 !== 0) {
      validation = { valid: false, message: 'This routing number fails ABA validation. Check all nine digits.' };
    } else {
      validation = { valid: true, routingNumber: routing, message: '' };
    }
  }

  let weightedSum = null;
  let mod10 = null;
  if (/^[0-9]{9}$/.test(routing)) {
    const weights = [3, 7, 1, 3, 7, 1, 3, 7, 1];
    weightedSum = [...routing].reduce((acc, d, idx) => acc + Number(d) * weights[idx], 0);
    mod10 = weightedSum % 10;
  }

  const isHistoricalFixture = Boolean(validation.valid && routing === '121000358');
  return {
    valid: Boolean(validation.valid),
    routingNumber: routing,
    message: validation.message || (validation.valid ? 'Passed mod-10 weighted checksum & Federal Reserve prefix check.' : 'Validation failed.'),
    weightedSum,
    mod10,
    isHistoricalFixture,
    fixtureRecord: isHistoricalFixture
      ? {
          bankName: 'BANK OF AMERICA, N.A.',
          location: 'HENRICO, VA',
          directoryDate: 'November 2018',
          liveStatus: 'Unknown (mock fixture; not verified)'
        }
      : null,
    disclosure: 'Mock / historical reference only. Not a live banking API.'
  };
}

function renderHomeSandboxBank(rawValue) {
  const input = $('sandbox-bank-input');
  const routing = rawValue !== undefined ? String(rawValue) : (input ? input.value : '121000358');
  if (input && rawValue !== undefined) input.value = routing;

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('[data-sandbox-routing]').forEach(btn => {
      const match = btn.dataset?.sandboxRouting === routing.trim();
      btn.classList?.toggle('active', match);
    });
  }

  const out = $('sandbox-bank-output');
  if (!out || typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return validateHomeSandboxRouting(routing);
  }
  const result = validateHomeSandboxRouting(routing);
  out.replaceChildren();

  const stats = [
    {
      label: 'ABA CHECKSUM RESULT',
      value: result.valid ? 'VALID ABA CHECKSUM' : 'INVALID ROUTING INPUT',
      cls: result.valid ? 'is-valid' : 'is-invalid'
    },
    {
      label: 'MOD-10 WEIGHTED CHECK',
      value: result.weightedSum !== null ? `Sum ${result.weightedSum} (mod 10 = ${result.mod10})` : result.message,
      cls: ''
    },
    {
      label: 'HISTORICAL FIXTURE LOOKUP (NOV 2018)',
      value: result.fixtureRecord
        ? `${result.fixtureRecord.bankName} (${result.fixtureRecord.location})`
        : result.valid
          ? 'No record in local sample fixture (valid checksum only)'
          : result.message,
      cls: ''
    },
    {
      label: 'VERIFICATION BOUNDARY',
      value: result.fixtureRecord ? result.fixtureRecord.liveStatus : result.disclosure,
      cls: ''
    }
  ];

  stats.forEach(item => {
    const card = document.createElement('div');
    card.className = item.cls ? `home-bank-stat ${item.cls}` : 'home-bank-stat';
    const labelEl = document.createElement('span');
    labelEl.textContent = item.label;
    const valEl = document.createElement('strong');
    valEl.textContent = item.value;
    card.appendChild(labelEl);
    card.appendChild(valEl);
    out.appendChild(card);
  });
  return result;
}

function setHomeSandboxDesk(desk = 'chat') {
  const safeDesk = (desk === 'phone' || desk === 'bank') ? desk : 'chat';
  activeHomeSandboxDesk = safeDesk;

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('#home-sandbox-tabs [data-sandbox-desk]').forEach(tab => {
      const isSelected = tab.dataset?.sandboxDesk === safeDesk;
      tab.classList?.toggle('active', isSelected);
      tab.setAttribute?.('aria-selected', isSelected ? 'true' : 'false');
    });
  }

  if ($('home-sandbox-chat')) $('home-sandbox-chat').hidden = safeDesk !== 'chat';
  if ($('home-sandbox-phone')) $('home-sandbox-phone').hidden = safeDesk !== 'phone';
  if ($('home-sandbox-bank')) $('home-sandbox-bank').hidden = safeDesk !== 'bank';

  if (safeDesk === 'chat') renderHomeSandboxChat();
  if (safeDesk === 'phone') renderHomeSandboxPhone();
  if (safeDesk === 'bank') renderHomeSandboxBank();
  return safeDesk;
}

function initHomeExperience() {
  if ($('home-demo-option-btn')) $('home-demo-option-btn').onclick = toggleHomeDemoOption;
  if ($('home-demo-launch-btn')) {
    $('home-demo-launch-btn').onclick = () => {
      const spec = HOME_DEMO_MODES[activeHomeDemoMode] || HOME_DEMO_MODES.formatter;
      const targetSection = (activeHomeDemoAlt && spec.altSection) ? spec.altSection : spec.section;
      routeTo(spec.desk, targetSection);
    };
  }
  if ($('boot-skip-btn')) $('boot-skip-btn').onclick = dismissWorkspaceBootScreen;
  if ($('home-replay-boot-btn')) $('home-replay-boot-btn').onclick = () => runWorkspaceBootSequence({ force: true });
  if ($('home-problem-toggle-both')) $('home-problem-toggle-both').onclick = () => setHomeProblemView('both');
  if ($('home-problem-toggle-fragmented')) $('home-problem-toggle-fragmented').onclick = () => setHomeProblemView('before');
  if ($('home-problem-toggle-unified')) $('home-problem-toggle-unified').onclick = () => setHomeProblemView('after');

  if ($('sandbox-chat-ts')) {
    $('sandbox-chat-ts').onclick = () => {
      activeHomeSandboxChatOpts.timestamps = !activeHomeSandboxChatOpts.timestamps;
      renderHomeSandboxChat();
    };
  }
  if ($('sandbox-chat-concern')) {
    $('sandbox-chat-concern').onclick = () => {
      activeHomeSandboxChatOpts.concern = !activeHomeSandboxChatOpts.concern;
      renderHomeSandboxChat();
    };
  }
  if ($('sandbox-chat-term')) {
    $('sandbox-chat-term').onclick = () => {
      activeHomeSandboxChatOpts.termination = !activeHomeSandboxChatOpts.termination;
      renderHomeSandboxChat();
    };
  }
  if ($('sandbox-chat-copy')) {
    $('sandbox-chat-copy').onclick = async () => {
      const text = $('sandbox-chat-formatted')?.textContent || '';
      const btn = $('sandbox-chat-copy');
      try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
        }
        if (btn) {
          btn.textContent = 'Copied Demo';
          clearTimeout(sandboxCopyTimer);
          sandboxCopyTimer = setTimeout(() => {
            btn.textContent = 'Copy Output';
          }, 1800);
        }
      } catch {
        if (btn) btn.textContent = 'Ready to Copy';
      }
    };
  }
  if ($('sandbox-open-chat')) $('sandbox-open-chat').onclick = () => routeTo('chat', 'formatter');
  if ($('sandbox-open-phone')) {
    $('sandbox-open-phone').onclick = () => {
      if (activeHomeSandboxPhoneScenario === 'companion-script') return routeTo('phone', 'scripts');
      if (activeHomeSandboxPhoneScenario === 'payroll') return routeTo('phone', 'payroll');
      return routeTo('phone', 'notes');
    };
  }
  if ($('sandbox-open-bank')) $('sandbox-open-bank').onclick = () => routeTo(currentDesk, 'bank');

  if ($('sandbox-bank-validate')) {
    $('sandbox-bank-validate').onclick = () => renderHomeSandboxBank();
  }
  if ($('sandbox-bank-input') && typeof $('sandbox-bank-input').addEventListener === 'function') {
    $('sandbox-bank-input').addEventListener('input', () => renderHomeSandboxBank());
    $('sandbox-bank-input').addEventListener('keydown', e => {
      if (e && e.key === 'Enter') {
        e.preventDefault?.();
        renderHomeSandboxBank();
      }
    });
  }

  if ($('story-compare-before')) $('story-compare-before').onclick = () => setStoryCompareMode('before');
  if ($('story-compare-after')) $('story-compare-after').onclick = () => setStoryCompareMode('after');
  if ($('creator-theme-switch')) {
    $('creator-theme-switch').onclick = () => setWorkspaceTheme(getWorkspaceTheme() === 'dark' ? 'light' : 'dark');
  }
  if ($('creator-day-btn')) $('creator-day-btn').onclick = () => setWorkspaceTheme('light');
  if ($('creator-night-btn')) $('creator-night-btn').onclick = () => setWorkspaceTheme('dark');
  if ($('about-back-home-btn')) $('about-back-home-btn').onclick = () => routeTo(currentDesk, 'home');
  if ($('about-open-phone-btn')) $('about-open-phone-btn').onclick = () => routeTo('phone', 'notes');
  if ($('about-open-chat-btn')) $('about-open-chat-btn').onclick = () => routeTo('chat', 'payoff');
  if ($('creator-read-story-link')) {
    $('creator-read-story-link').onclick = e => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      if ($('aboutview')?.hidden) routeTo(currentDesk, 'about', true);
      $('story-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  }

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('#home-demo-tabs [data-home-demo]').forEach(tab => {
      tab.addEventListener('click', () => setHomeDemoMode(tab.dataset.homeDemo, false));
    });
    document.querySelectorAll('#home-sandbox-tabs [data-sandbox-desk]').forEach(tab => {
      tab.addEventListener('click', () => setHomeSandboxDesk(tab.dataset.sandboxDesk));
    });
    document.querySelectorAll('[data-sandbox-chat-scenario]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeHomeSandboxChatScenario = btn.dataset.sandboxChatScenario;
        renderHomeSandboxChat();
      });
    });
    document.querySelectorAll('[data-sandbox-phone-scenario]').forEach(btn => {
      btn.addEventListener('click', () => {
        setHomeSandboxPhoneScenario(btn.dataset.sandboxPhoneScenario);
      });
    });
    document.querySelectorAll('[data-sandbox-routing]').forEach(btn => {
      btn.addEventListener('click', () => renderHomeSandboxBank(btn.dataset.sandboxRouting));
    });
    document.querySelectorAll('#story-chapters [data-story-chapter]').forEach(btn => {
      btn.addEventListener('click', () => setStoryChapter(btn.dataset.storyChapter));
    });
  }

  setHomeDemoMode('formatter', false);
  setHomeProblemView('both');
  setHomeSandboxDesk('chat');
  setStoryChapter('bottleneck');
  setStoryCompareMode('after');
  syncCreatorShowcaseTheme(getWorkspaceTheme());
  updateCebuClock();
  initStoryCarousel();
  initCreatorContactModal();
  initCreatorParallax();
  initHomeReveals();
}

// Expose shared references & initialize Auth Controller
globalThis.availableEpicNotes = availableEpicNotes;
globalThis.JPWorkspaceRouter = {
  routeTo,
  restoreRoute,
  getCurrentDesk: () => currentDesk,
  getCurrentSection: () => currentSection,
};

// Restore Route on Init
restoreRoute();
restoreChatSlots();
initHomeExperience();
filterChatCannedScripts({ preserveActive: true });
setChatDockCompact(chatDockCompact, { persist: false });
globalThis.JPAuth?.init?.();
runWorkspaceBootSequence({ force: false });

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    customerFaqsData,
    epicNotesData,
    availableEpicNotes,
    EXCLUDED_NOTE_IDS,
    COLLECTIONS_EXCLUDED_IDS,
    searchFaqs,
    filterEpicNotes,
    selectEpicNote,
    parseTemplatePlaceholders,
    generatePifNote,
    generatePifQuoteNote,
    normalizeManagedFeeInput,
    isValidManagedFeeValue,
    responseMode,
    setPayScriptVersion,
    setPendingPifScriptVersion,
    updateResponses,
    updatePayoffNotation,
    updatePendingPif,
    updatePendingPifFeeCalculator,
    updatePendingPifNotation,
    payoffQuestion,
    makePayoff,
    calculateInterestAdjustment,
    formatCurrency,
    parseCents,
    parsePayrollStatement,
    findPayrollDeposits,
    formatPayrollDeposits,
    payrollAverage,
    formatPayrollSummary,
    getDayOfWeek,
    formatDateStr,
    normalizeFlexibleDateToIso,
    formatSlashDateWhileTyping,
    setDateInputValue,
    enhanceDateInput,
    getObservedFederalHolidays,
    isFederalHoliday,
    isBusinessDay,
    getNextBusinessDay,
    getUsBusinessToday,
    getDateStatus,
    buildDemoChatTranscript,
    proceedToPayInFull,
    US_TIME_ZONES,
    updateLiveClocks,
    startLiveClocks,
    stopLiveClocks,
    formatCebuClock,
    copyAdjustedFeeAmount,
    DENIAL_REASONS,
    NOTE_CUSTOM_DROPDOWNS,
    getTemplateValue,
    setTemplateValue,
    updateCategoryChipCounts,
    proceedQuoteToPayoff,
    proceedQuotePendingToPendingPif,
    scoreNoteSearch,
    showNotesBrowseView,
    returnToNotesBrowse,
    clearNotesSearch,
    getSuggestedProcessingDate,
    formatDateMMDDYYYY,
    handlePifPayMethodChange,
    updatePayDateWarning,
    updatePayoffFeeCalculator,
    copyPayAdjustedFeeAmount,
    normalizeCurrencyInput,
    formatCurrencyOnBlur,
    hasCurrencyDigits,
    syncRequiredFieldHighlights,
    renderBlockerBanner,
    setNotePreviewMode,
    renderNoteStructuredPreview,
    smoothCenterElement,
    handleRequiredFieldCompletion,
    getBrandQuickRef,
    syncBrandQuickRefStrips,
    brandQuickRefData,
    getPairedScriptForNote,
    getQaChecklistForNote,
    switchChatSlot,
    resetChatSlot,
    formatChatSlotSummary,
    formatNotationWithTitle,
    extractNoteBodyWithoutTitle,
    CHAT_CANNED_SCRIPTS,
    setChatActiveScript,
    setChatDockCompact,
    renderChatScriptDock,
    filterChatCannedScripts,
    saveChatScriptHotkeys,
    setChatScriptCustomHotkey,
    clearChatScriptCustomHotkey,
    formatHotkeyFromEvent,
    getChatScriptHotkeyLabel,
    setChatOutputTab,
    getChatOutputTab,
    setChatNotationPreviewMode,
    renderChatStructuredNotation,
    initSidebarGlassAndAccordions,
    markChatStageCopied,
    updateChatWorkflowStrip,
    syncChatFormDrawers,
    formatLoanTransferApr,
    makeLoanTransferPart1,
    makeLoanTransferNotation,
    populateLoanTransferStores,
    updateLoanTransfer,
    makeLoanOriginationPart1,
    makeLoanOriginationNotation,
    updateLoanOrigination,
    formatStage1AprPreviewHtml,
    makeRescindScript,
    makeRescindNotation,
    updateRescind,
    makeTopUpPart1,
    makeTopUpNotation,
    updateTopUp,
    makeFollowUpNotation,
    updateFollowUp,
    formatSkipPaymentDate,
    calculateSkipFinalPayment,
    syncSkipPaymentFinalAmount,
    makeSkipPaymentScript,
    makeSkipPaymentNotation,
    updateSkipPayment,
    makeTakePaymentScript,
    makeTakePaymentNotation,
    makeReschedulePaymentScript,
    makeReschedulePaymentNotation,
    makeRescindScript,
    makeRescindNotation,
    makeAchReinstatementScript,
    makeAchReinstatementNotation,
    updateAchReinstatement,
    makeQuoteWithPending,
    updateTakePayment,
    makePendingPifStage1,
    makePendingPifStage2,
    makePendingPifFull,
    updatePendingPif,
    US_BANK_CS_DIRECTORY,
    filterBankCsDirectory,
    renderBankCsDirectory,
    updateBankDirectoryPillCounts,
    renderBrandCards,
    launchSituationBundle,
    routeTo,
    restoreRoute,
    showSection,
    FIVE9_WORKSHEET_STEP,
    FIVE9_WORKSHEET_ACTIONS,
    FIVE9_WORKSHEET_STEPS,
    getWorksheetMode,
    setWorksheetMode,
    getWorksheetStep,
    setWorksheetStep,
    stepBackWorksheet,
    makeWorksheetGreeting,
    makeWorksheetGreetingHtml,
    makeWorksheetVbtConfirmHtml,
    makeWorksheetBankVerifyHtml,
    updateFive9Worksheet,
    handleWorksheetAction,
    resetFive9Worksheet,
    initFive9Worksheet,
    setHomeDemoMode,
    toggleHomeDemoOption,
    setHomeProblemView,
    setHomeSandboxDesk,
    setHomeSandboxPhoneScenario,
    computeHomeSandboxPayoff,
    polishHomeSandboxCompanionNote,
    validateHomeSandboxRouting,
    STORY_CHAPTER_ORDER,
    setStoryChapter,
    stepStoryChapter,
    setStoryCompareMode,
    runWorkspaceBootSequence,
    dismissWorkspaceBootScreen,
    setWorkspaceTheme,
    getWorkspaceTheme,
    validateCreatorContactForm,
    openCreatorContactModal,
    closeCreatorContactModal,
    WORKSPACE_FONTS,
    setWorkspaceFont,
    getWorkspaceFont,
    WORKSPACE_PALETTES,
    setWorkspacePalette,
    getWorkspacePalette,
    WORKSPACE_DENSITIES,
    setWorkspaceDensity,
    getWorkspaceDensity,
    togglePinEpicNote,
    getPinnedNoteIds,
    isNotePinned,
    recordEpicNoteUsage,
    applyTeamNoteCounts,
    getTopPopularNoteIds,
    renderNotesSmartStrips,
    setNotesShelf,
    getActiveNotesShelf,
    syncNotesShelfTabs,
    getOrderedChatScripts,
    saveChatScriptOrder,
    applyChatQuickFill,
    clearChatQuickFill,
    openChatQuickFillModal,
    closeChatQuickFillModal,
    CHAT_SLOTS_META_STORAGE_KEY,
    LEGACY_CHAT_SLOTS_STORAGE_KEY,
    serializeChatSlotMeta,
    persistChatSlots,
    restoreChatSlots,
    hasValidStoredAuthHint,
    getChatSessionState: () => ({ activeIndex: activeChatSlotIndex, slots: chatSessionSlots }),
    manualPayDateSelected: () => manualPayDateSelected,
  };
}


// --- 14. LIVE FEDACH DIRECTORY HOOK FOR BANK LOOKUP ---
(() => {
  const form = $('bank-lookup-form');
  const scenario = $('bank-scenario');
  const input = $('bank-routing-number');
  const submit = $('bank-search');
  const status = $('bank-status');
  const errorEl = $('bank-input-error');
  const resultEl = $('bank-result');
  if (!form || !scenario || !input || typeof globalThis.fetch !== 'function') return;

  const BRAND_PALETTES = [
    [/bank\s*of\s*america/i, '#E31837', 'BA'],
    [/jpmorgan|chase/i, '#117ACA', 'CH'],
    [/wells\s*fargo/i, '#D71E28', 'WF'],
    [/citi/i, '#003B70', 'CB'],
    [/capital\s*one/i, '#004977', 'C1'],
    [/u\.?s\.?\s*bank/i, '#0C2074', 'US'],
    [/pnc/i, '#F58025', 'PN'],
    [/truist/i, '#2E1A47', 'TR'],
    [/navy\s*federal/i, '#003366', 'NF'],
    [/usaa/i, '#123F6D', 'UA'],
    [/discover/i, '#FF6000', 'DC'],
    [/ally/i, '#650360', 'AL'],
    [/chime/i, '#1EC677', 'CM'],
    [/td\s*bank/i, '#008A00', 'TD'],
  ];

  function buildBankLogoSvg(bankName) {
    const clean = String(bankName || 'Bank').trim();
    let bg = '';
    let abbr = '';
    for (const [re, color, code] of BRAND_PALETTES) {
      if (re.test(clean)) {
        bg = color;
        abbr = code;
        break;
      }
    }
    if (!bg) {
      const palette = ['#2563eb', '#0f766e', '#7c3aed', '#b45309', '#be123c', '#1d4ed8', '#047857'];
      let hash = 0;
      for (let i = 0; i < clean.length; i++) hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
      bg = palette[hash % palette.length];
      const words = clean.replace(/[^A-Za-z0-9\s]/g, '').split(/\s+/).filter(Boolean);
      abbr = words.length >= 2
        ? (words[0][0] + words[1][0]).toUpperCase()
        : clean.slice(0, 2).toUpperCase();
    }
    const safeAbbr = abbr.replace(/[^A-Z0-9]/g, '').slice(0, 2) || 'BK';
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" role="img" aria-hidden="true"><rect width="40" height="40" rx="10" fill="${bg}"/><text x="20" y="25" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" letter-spacing="0.5">${safeAbbr}</text></svg>`;
  }

  function findCustomerServicePhone(bankName, fallbackPhone = '') {
    const clean = String(bankName || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (clean && typeof US_BANK_CS_DIRECTORY !== 'undefined' && Array.isArray(US_BANK_CS_DIRECTORY)) {
      const match = US_BANK_CS_DIRECTORY.find(row => {
        const dirName = String(row[0] || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
        return dirName && (clean.includes(dirName) || dirName.includes(clean));
      });
      if (match && match[1]) return match[1];
    }
    return fallbackPhone || 'Not listed';
  }

  const recentLookups = [];

  function updateLiveAbaPill() {
    const pill = $('bank-aba-live-pill');
    if (!pill) return;
    const digits = String(input.value || '').replace(/\D/g, '');
    pill.classList?.remove?.('is-valid', 'is-invalid');
    if (!digits.length) {
      pill.textContent = '0 / 9 digits';
      return;
    }
    if (digits.length < 9) {
      pill.textContent = `${digits.length} / 9 digits`;
      return;
    }
    const v = globalThis.JPBankLookup?.validateRoutingNumber?.(digits);
    if (v?.valid) {
      pill.textContent = 'Valid ABA Checksum';
      pill.classList?.add?.('is-valid');
    } else {
      pill.textContent = 'Invalid Checksum';
      pill.classList?.add?.('is-invalid');
    }
  }

  function renderRecentBankChips() {
    const wrap = $('bank-recent-wrap');
    const list = $('bank-recent-list');
    if (!wrap || !list) return;
    if (!recentLookups.length) {
      wrap.hidden = true;
      list.innerHTML = '';
      return;
    }
    wrap.hidden = false;
    list.innerHTML = recentLookups
      .map(r => `<button class="bank-quick-chip" type="button" data-rn="${escapeHtml(r.rn)}">${escapeHtml(r.name)} · ${escapeHtml(r.rn)}</button>`)
      .join('');
    list.querySelectorAll('[data-rn]').forEach(btn => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.rn || '';
        scenario.value = 'fedach';
        updateLiveAbaPill();
        form.requestSubmit?.();
      });
    });
  }

  function pushRecentLookup(rn, name) {
    const cleanRn = String(rn || '').trim();
    const cleanName = String(name || 'Bank').trim().slice(0, 22);
    if (!cleanRn) return;
    const idx = recentLookups.findIndex(x => x.rn === cleanRn);
    if (idx !== -1) recentLookups.splice(idx, 1);
    recentLookups.unshift({ rn: cleanRn, name: cleanName });
    if (recentLookups.length > 5) recentLookups.length = 5;
    renderRecentBankChips();
  }

  input.addEventListener('input', () => {
    const digitsOnly = String(input.value || '').replace(/\D/g, '').slice(0, 9);
    if (digitsOnly !== input.value) input.value = digitsOnly;
    updateLiveAbaPill();
    if (digitsOnly.length === 9 && scenario.value === 'fedach') {
      const v = globalThis.JPBankLookup?.validateRoutingNumber?.(digitsOnly);
      if (v?.valid) setTimeout(() => form.requestSubmit?.(), 0);
    }
  });

  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('.bank-quick-rn').forEach(btn => {
      btn.addEventListener('click', () => {
        input.value = btn.dataset.rn || '';
        scenario.value = 'fedach';
        updateLiveAbaPill();
        form.requestSubmit?.();
      });
    });
  }

  $('bank-use-sample')?.addEventListener('click', e => {
    e.preventDefault();
    e.stopImmediatePropagation();
    input.value = '121000358';
    scenario.value = 'fedach';
    updateLiveAbaPill();
    form.requestSubmit?.();
  }, true);

  $('bank-reset')?.addEventListener('click', () => {
    if ($('bank-result-logo')) $('bank-result-logo').hidden = true;
    if ($('bank-result-badge')) $('bank-result-badge').hidden = true;
    if ($('bank-copy-rn-btn')) $('bank-copy-rn-btn').hidden = true;
    if ($('bank-copy-cs-btn')) $('bank-copy-cs-btn').hidden = true;
    setTimeout(updateLiveAbaPill, 0);
  });

  $('bank-copy-rn-btn')?.addEventListener('click', async () => {
    const val = $('bank-result-routingNumber')?.textContent?.trim();
    if (!val) return;
    try { await navigator.clipboard.writeText(val); } catch { }
    globalThis.JPUsage?.trackCopy('bank-lookup', `copy-rn:${val}`);
    $('bank-copy-rn-btn').textContent = 'Copied!';
    setTimeout(() => { if ($('bank-copy-rn-btn')) $('bank-copy-rn-btn').textContent = 'Copy Routing #'; }, 1400);
  });

  $('bank-copy-cs-btn')?.addEventListener('click', async () => {
    const val = $('bank-result-customerService')?.textContent?.trim();
    if (!val || val === 'Not listed') return;
    try { await navigator.clipboard.writeText(val); } catch { }
    globalThis.JPUsage?.trackCopy('bank-lookup', `copy-cs:${val}`);
    $('bank-copy-cs-btn').textContent = 'Copied!';
    setTimeout(() => { if ($('bank-copy-cs-btn')) $('bank-copy-cs-btn').textContent = 'Copy CS #'; }, 1400);
  });

  let bankGuestTrial = { loaded: false, limit: 10, remaining: 10 };
  let bankTrialFetchInFlight = false;

  function isBankAuthSignedIn() {
    const auth = globalThis.JPAuth;
    if (!auth) return true;
    const enforced = typeof auth.isAuthEnforced === 'function' ? auth.isAuthEnforced() : true;
    if (!enforced) return true;
    if (auth.isAuthenticated?.()) return true;
    const st = auth.getState?.();
    if (st && !st.sessionResolved && st.sessionHint) return true;
    return false;
  }

  function renderBankGuestTrialBar() {
    const bar = $('bank-guest-trial-bar');
    const pill = $('bank-guest-trial-pill');
    const signedIn = isBankAuthSignedIn();
    if (bar) bar.hidden = signedIn;
    if (signedIn || !pill) return;
    const rem = Math.max(0, Number(bankGuestTrial.remaining ?? 10));
    const lim = Math.max(1, Number(bankGuestTrial.limit ?? 10));
    pill.textContent = `Free Lookups: ${rem} / ${lim} left`;
    pill.classList?.toggle?.('is-exhausted', rem === 0);
    pill.classList?.toggle?.('is-low', rem > 0 && rem <= 2);
  }

  function applyBankTrialFromResponse(trialObj, responseHeaders) {
    if (isBankAuthSignedIn()) return;
    let remaining = null;
    let limit = 10;
    if (trialObj && typeof trialObj === 'object' && trialObj.remaining !== undefined && trialObj.remaining !== null) {
      remaining = Math.max(0, Number(trialObj.remaining));
      if (Number(trialObj.limit) > 0) limit = Number(trialObj.limit);
    } else if (responseHeaders && typeof responseHeaders.get === 'function') {
      const rawRem = responseHeaders.get('x-jp-trial-remaining');
      const rawLim = Number(responseHeaders.get('x-jp-trial-limit') || 10);
      if (rawRem !== null && rawRem !== '') {
        remaining = Math.max(0, Number(rawRem));
        if (rawLim > 0) limit = rawLim;
      }
    }
    if (remaining !== null && Number.isFinite(remaining)) {
      bankGuestTrial = { loaded: true, limit, remaining };
      renderBankGuestTrialBar();
    }
  }

  async function fetchBankGuestTrialStatusIfNeeded() {
    if (isBankAuthSignedIn() || bankGuestTrial.loaded || bankTrialFetchInFlight) return;
    if (typeof JPApiClient?.apiRequest !== 'function' || typeof globalThis.fetch !== 'function') return;
    bankTrialFetchInFlight = true;
    try {
      const res = await JPApiClient.apiRequest('/api/routing-lookup?view=trial-status', { method: 'GET' });
      if (res.ok && res.data && res.data.authenticated === false && res.data.trial) {
        bankGuestTrial = {
          loaded: true,
          limit: Number(res.data.trial.limit || 10),
          remaining: Math.max(0, Number(res.data.trial.remaining ?? 10)),
        };
        renderBankGuestTrialBar();
      }
    } catch {
      // Display counter is advisory; server GET enforces fail-closed limits
    } finally {
      bankTrialFetchInFlight = false;
    }
  }

  function syncBankGuestTrialBar() {
    renderBankGuestTrialBar();
    if (!isBankAuthSignedIn() && !$('bankview')?.hidden) {
      fetchBankGuestTrialStatusIfNeeded();
    }
  }

  const triggerBankSignIn = () => {
    globalThis.JPAuth?.setPendingRoute?.('phone', 'bank', 'Sign in to unlock unlimited FedACH Bank Routing lookups.');
    routeTo(currentDesk, 'login');
  };
  $('bank-guest-signin-btn')?.addEventListener('click', triggerBankSignIn);
  $('bank-result-signin-btn')?.addEventListener('click', triggerBankSignIn);
  renderBankGuestTrialBar();

  form.addEventListener('submit', async event => {
    if (scenario.value !== 'fedach') {
      if ($('bank-result-logo')) $('bank-result-logo').hidden = true;
      if ($('bank-result-badge')) $('bank-result-badge').hidden = true;
      if ($('bank-copy-rn-btn')) $('bank-copy-rn-btn').hidden = true;
      if ($('bank-copy-cs-btn')) $('bank-copy-cs-btn').hidden = true;
      if ($('bank-result-warning')) $('bank-result-warning').hidden = false;
      if ($('bank-result-customerService')) $('bank-result-customerService').textContent = 'Not available in offline sample';
      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
    if (resultEl) resultEl.hidden = true;
    if ($('bank-result-signin-cta')) $('bank-result-signin-cta').hidden = true;
    if (errorEl) errorEl.textContent = '';
    input.removeAttribute('aria-invalid');

    const validation = globalThis.JPBankLookup?.validateRoutingNumber?.(input.value);
    if (!validation || !validation.valid) {
      const msg = validation?.message || 'Enter an exact 9-digit ABA routing number.';
      input.setAttribute('aria-invalid', 'true');
      if (errorEl) errorEl.textContent = msg;
      if ($('bank-state-title')) $('bank-state-title').textContent = 'Check the routing number';
      if (status) status.textContent = msg;
      input.focus?.();
      return;
    }

    if (submit) {
      submit.disabled = true;
      submit.textContent = 'Searching...';
    }
    if ($('bank-state-title')) $('bank-state-title').textContent = 'Searching Routing Directory';
    if (status) status.textContent = 'Looking up routing number...';

    try {
      const res = await JPApiClient.apiRequest(`/api/routing-lookup?routing=${encodeURIComponent(validation.routingNumber)}`);
      const { ok, status: httpStatus, data, response } = res;
      applyBankTrialFromResponse(data?.trial, response?.headers);
      if (ok && data.found && data.bank) {
        const b = data.bank;
        const bankName = b.name || 'Unknown Bank';
        const csPhone = findCustomerServicePhone(bankName, b.phone);
        if ($('bank-result-logo')) {
          $('bank-result-logo').innerHTML = buildBankLogoSvg(bankName);
          $('bank-result-logo').hidden = false;
        }
        if ($('bank-result-badge')) $('bank-result-badge').hidden = false;
        if ($('bank-copy-rn-btn')) $('bank-copy-rn-btn').hidden = false;
        if ($('bank-copy-cs-btn')) $('bank-copy-cs-btn').hidden = !csPhone || csPhone === 'Not listed';
        if ($('bank-result-warning')) $('bank-result-warning').hidden = true;
        if ($('bank-result-bankName')) $('bank-result-bankName').textContent = bankName;
        if ($('bank-result-routingNumber')) $('bank-result-routingNumber').textContent = b.routingNumber || validation.routingNumber;
        if ($('bank-result-customerService')) $('bank-result-customerService').textContent = csPhone;
        if ($('bank-result-city')) $('bank-result-city').textContent = b.city || 'Not listed';
        if ($('bank-result-state')) $('bank-result-state').textContent = b.state || 'Not listed';
        if ($('bank-result-directoryDate')) $('bank-result-directoryDate').textContent = 'Current Directory';
        if ($('bank-result-directoryStatus')) $('bank-result-directoryStatus').textContent = b.recordType || 'Active';
        if ($('bank-result-currentStatus')) $('bank-result-currentStatus').textContent = 'Active ACH Participant';
        if ($('bank-result-achStatus')) $('bank-result-achStatus').textContent = 'Eligible (ACH)';
        if ($('bank-result-wireStatus')) $('bank-result-wireStatus').textContent = 'Verify Fedwire separately';
        if ($('bank-result-source')) $('bank-result-source').textContent = 'Federal Reserve Routing Directory';
        if ($('bank-state-title')) $('bank-state-title').textContent = 'Bank Found';
        if (status) status.textContent = `${bankName} (${b.routingNumber}) · Customer Service: ${csPhone}`;
        if (resultEl) resultEl.hidden = false;
        pushRecentLookup(b.routingNumber || validation.routingNumber, bankName);
        globalThis.JPUsage?.trackCopy('bank-lookup', `lookup:${b.routingNumber || validation.routingNumber}:${bankName}`);
      } else if (httpStatus === 401) {
        if (data?.code === 'GUEST_TRIAL_EXHAUSTED') {
          bankGuestTrial = { loaded: true, limit: 10, remaining: 0 };
          renderBankGuestTrialBar();
        }
        const msg = data?.error || 'Please sign in with a registered account to look up the routing directory.';
        if ($('bank-state-title')) $('bank-state-title').textContent = data?.code === 'GUEST_TRIAL_EXHAUSTED' ? 'Free Lookups Limit Reached' : 'Sign In Required';
        if (status) status.textContent = msg;
        if ($('bank-result-signin-cta')) $('bank-result-signin-cta').hidden = false;
      } else {
        if ($('bank-state-title')) $('bank-state-title').textContent = httpStatus === 404 ? 'No Matching Bank Found' : 'Lookup Unavailable';
        if (status) status.textContent = data?.error || 'Routing number not found in directory.';
      }
    } catch {
      if ($('bank-state-title')) $('bank-state-title').textContent = 'Lookup Unavailable';
      if (status) status.textContent = 'Could not reach the routing directory.';
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = 'Look up bank';
      }
    }
  }, true);

  globalThis.JPBankLookupSession = {
    syncGuestTrialBar: syncBankGuestTrialBar,
    clear() {
      recentLookups.length = 0;
      if (input) input.value = '';
      if (resultEl) resultEl.hidden = true;
      if ($('bank-result-signin-cta')) $('bank-result-signin-cta').hidden = true;
      updateLiveAbaPill();
      renderRecentBankChips();
    },
  };
})();

// --- MILITARY PHONETICS (NATO PHONETIC ALPHABET) REFERENCE TOOL ---
(() => {
  const NATO_LETTERS = [
    ['A', 'Alfa', 'AL-fah'], ['B', 'Bravo', 'BRAH-voh'], ['C', 'Charlie', 'CHAR-lee'],
    ['D', 'Delta', 'DELL-tah'], ['E', 'Echo', 'ECK-oh'], ['F', 'Foxtrot', 'FOKS-trot'],
    ['G', 'Golf', 'GOLF'], ['H', 'Hotel', 'hoh-TELL'], ['I', 'India', 'IN-dee-ah'],
    ['J', 'Juliett', 'JEW-lee-ETT'], ['K', 'Kilo', 'KEY-loh'], ['L', 'Lima', 'LEE-mah'],
    ['M', 'Mike', 'MIKE'], ['N', 'November', 'no-VEM-ber'], ['O', 'Oscar', 'OSS-cah'],
    ['P', 'Papa', 'pah-PAH'], ['Q', 'Quebec', 'keh-BECK'], ['R', 'Romeo', 'ROW-me-oh'],
    ['S', 'Sierra', 'see-AIR-rah'], ['T', 'Tango', 'TANG-go'], ['U', 'Uniform', 'YOU-nee-form'],
    ['V', 'Victor', 'VIK-tah'], ['W', 'Whiskey', 'WISS-key'], ['X', 'X-ray', 'ECKS-ray'],
    ['Y', 'Yankee', 'YANG-key'], ['Z', 'Zulu', 'ZOO-loo'],
  ];
  const NATO_NUMBERS_SYMBOLS = [
    ['0', 'Zero', 'ZEE-roh'], ['1', 'One', 'WUN'], ['2', 'Two', 'TOO'],
    ['3', 'Three', 'TREE'], ['4', 'Four', 'FOW-er'], ['5', 'Five', 'FIFE'],
    ['6', 'Six', 'SIX'], ['7', 'Seven', 'SEV-en'], ['8', 'Eight', 'AIT'],
    ['9', 'Niner', 'NIN-er'], ['@', 'At Sign', 'AT'], ['.', 'Dot', 'DOT / Period'],
    ['-', 'Dash', 'Hyphen'], ['_', 'Underscore', 'UN-der-score'], ['/', 'Slash', 'Forward Slash'],
  ];

  const LOOKUP = new Map([...NATO_LETTERS, ...NATO_NUMBERS_SYMBOLS].map(([ch, word, pron]) => [ch, { ch, word, pron }]));

  function spellOutTokens(raw) {
    const tokens = [];
    for (const ch of String(raw || '')) {
      if (ch === ' ') {
        tokens.push({ space: true });
        continue;
      }
      const upper = ch.toUpperCase();
      const found = LOOKUP.get(upper);
      if (found) {
        tokens.push({ ch, word: found.word });
      } else {
        tokens.push({ ch, word: ch });
      }
    }
    return tokens;
  }

  function renderGrid(containerId, entries) {
    const grid = $(containerId);
    if (!grid) return;
    grid.innerHTML = entries.map(([ch, word, pron]) => `
      <button type="button" class="phonetics-card" data-phonetic-char="${escapeHtml(ch)}" data-phonetic-word="${escapeHtml(word)}" title="Click to copy ${escapeHtml(ch)} as in ${escapeHtml(word)}">
        <span class="phonetics-card-letter">${escapeHtml(ch)}</span>
        <span class="phonetics-card-meta">
          <span class="phonetics-card-word">${escapeHtml(word)}</span>
          <span class="phonetics-card-pron">${escapeHtml(pron)}</span>
        </span>
      </button>
    `).join('');
  }

  renderGrid('phonetics-alpha-grid', NATO_LETTERS);
  renderGrid('phonetics-num-grid', NATO_NUMBERS_SYMBOLS);

  const input = $('phonetics-input');
  const chipsEl = $('phonetics-output-chips');
  const copyBtn = $('phonetics-copy-btn');
  const clearBtn = $('phonetics-clear-btn');

  function updateConverter() {
    if (!input || !chipsEl) return;
    const raw = input.value || '';
    const trimmed = raw.trim();
    if (copyBtn) copyBtn.disabled = !trimmed;
    if (clearBtn) clearBtn.disabled = !raw;
    if (!trimmed) {
      chipsEl.innerHTML = '<span class="phonetics-placeholder">Start typing above to see the instant NATO phonetic spell-out.</span>';
      return;
    }
    const tokens = spellOutTokens(raw);
    chipsEl.innerHTML = tokens.map(t => (
      t.space
        ? '<span class="phonetics-chip-space" aria-hidden="true"></span>'
        : `<span class="phonetics-chip"><span class="phonetics-chip-char">${escapeHtml(t.ch)}</span><span class="phonetics-chip-word">${escapeHtml(t.word)}</span></span>`
    )).join('');
  }

  input?.addEventListener('input', updateConverter);
  clearBtn?.addEventListener('click', () => {
    if (input) input.value = '';
    updateConverter();
    input?.focus?.();
  });
  copyBtn?.addEventListener('click', async () => {
    const raw = String(input?.value || '').trim();
    if (!raw) return;
    const text = spellOutTokens(raw)
      .map(t => (t.space ? ' / ' : `${t.ch} (${t.word})`))
      .join(' - ')
      .replace(/\s*-\s*\/\s*-\s*/g, '  |  ');
    try { await navigator.clipboard.writeText(text); } catch { }
    globalThis.JPUsage?.trackCopy('military-phonetics', text);
    if (copyBtn) {
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { if (copyBtn) copyBtn.textContent = 'Copy Readout'; }, 1400);
    }
  });

  ['phonetics-alpha-grid', 'phonetics-num-grid'].forEach(gridId => {
    $(gridId)?.addEventListener('click', async e => {
      const card = e.target?.closest?.('.phonetics-card');
      if (!card) return;
      const ch = card.dataset.phoneticChar || '';
      const word = card.dataset.phoneticWord || '';
      const phrase = `${ch} as in ${word}`;
      try { await navigator.clipboard.writeText(phrase); } catch { }
      globalThis.JPUsage?.trackCopy('military-phonetics', phrase);
      if (typeof showEpicLoanToast === 'function') showEpicLoanToast(`Copied: ${phrase}`);
    });
  });
})();

// --- AI GRAMMAR CHECKER & FIVE9 CHAT AUTO-SUMMARY (7API AI GATEWAY) ---
(() => {
  function redactPiiClientSide(text, customerName = '') {
    let clean = String(text || '');
    let maskedCount = 0;
    const bump = (re, token) => {
      clean = clean.replace(re, () => { maskedCount += 1; return token; });
    };
    const bumpGroup = (re, token) => {
      clean = clean.replace(re, (_m, prefix) => { maskedCount += 1; return `${prefix}${token}`; });
    };
    bump(/\b\d{3}-\d{2}-\d{4}\b/g, '[SSN]');
    bump(/(?:x{3}|\*{3})[- ]?(?:x{2}|\*{2})[- ]?\d{4}\b/gi, '[SSN_LAST4]');
    bumpGroup(
      /\b((?:last\s*(?:4|four)(?:\s*digits?)?\s*(?:of\s*(?:your\s*|the\s*)?)?(?:ssn|social(?:\s*security)?)|(?:ssn|social(?:\s*security)?)\s*(?:ending\s*in|last\s*(?:4|four)(?:\s*digits?)?|#|number)?)\s*[:#-]?\s*)\d{4}\b/gi,
      '[SSN_LAST4]'
    );
    bump(/(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]\d{3}[-.\s]\d{4}\b/g, '[PHONE]');
    bump(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[EMAIL]');
    bump(/\b\d(?:[ -]?\d){8,18}\b/g, '[ACCOUNT_NUM]');
    bumpGroup(
      /\b((?:routing|aba|account|acct|checking|savings|bank|debit(?:\s*card)?|credit(?:\s*card)?|card)\s*(?:number|num|no\.?|#|ending\s*in|last\s*(?:4|four)(?:\s*digits?)?)?\s*[:#-]?\s*)\d{4,8}\b/gi,
      '[BANK_INFO]'
    );
    bumpGroup(
      /\b((?:Customer|Client|Caller|Full\s*Name|Name|customer|client|caller|full\s*name|name)\s*:\s*)([A-Z][a-z]{1,24}(?:\s+[A-Z][a-z]{1,24}){1,2})\b/g,
      '[NAME]'
    );
    bumpGroup(
      /\b((?:Hi|Hello|Dear|Good\s+(?:morning|afternoon|evening)|hi|hello|dear|good\s+(?:morning|afternoon|evening))\s+(?:(?:Mr|Mrs|Ms|Miss|Dr|mr|mrs|ms|miss|dr)\.?\s+)?)([A-Z][a-z]{1,24}\s+[A-Z][a-z]{1,24})\b/g,
      '[NAME]'
    );
    const trimmedName = String(customerName || '').trim();
    if (trimmedName.length >= 3 && !/^customer$/i.test(trimmedName)) {
      const escaped = trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      clean = clean.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), () => { maskedCount += 1; return '[NAME]'; });
    }
    return { clean, maskedCount };
  }
  globalThis.JPRedactPii = redactPiiClientSide;

  function countWords(text) {
    const t = String(text || '').trim();
    return t ? t.split(/\s+/).length : 0;
  }

  function buildWordDiffHtml(beforeText, afterText) {
    const a = String(beforeText || '').trim().split(/\s+/).filter(Boolean);
    const b = String(afterText || '').trim().split(/\s+/).filter(Boolean);
    if (!a.length || !b.length || a.length * b.length > 40000) {
      return escapeHtml(afterText || '');
    }
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const parts = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        parts.push(escapeHtml(b[j]));
        i++; j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        parts.push(`<del class="grammar-diff-del">${escapeHtml(a[i])}</del>`);
        i++;
      } else {
        parts.push(`<ins class="grammar-diff-ins">${escapeHtml(b[j])}</ins>`);
        j++;
      }
    }
    while (i < m) parts.push(`<del class="grammar-diff-del">${escapeHtml(a[i++])}</del>`);
    while (j < n) parts.push(`<ins class="grammar-diff-ins">${escapeHtml(b[j++])}</ins>`);
    return parts.join(' ');
  }

  // 1) Grammar Checker & Reply Co-Pilot Controller
  let activeGrammarMode = 'grammar';
  let activeCopilotIntent = 'deescalate';
  let lastCopilotReplies = [];
  let showGrammarDiff = true;
  let lastCheckedSource = '';
  const gInput = $('grammar-input');
  const gOutput = $('grammar-output');
  const gDiffView = $('grammar-diff-view');
  const gCopilotIntentsBar = $('grammar-copilot-intents');
  const gCopilotResults = $('grammar-copilot-results');
  const gInputTitleText = $('grammar-input-title-text');
  const gOutputTitleText = $('grammar-output-title-text');
  const gDiffToggle = $('grammar-diff-toggle');
  const gCheckBtn = $('grammar-check-btn');
  const gClearBtn = $('grammar-clear-btn');
  const gPasteBtn = $('grammar-paste-btn');
  const gCopyBtn = $('grammar-copy-btn');
  const gReplaceBtn = $('grammar-use-draft-btn');
  const gCharCount = $('grammar-char-count');
  const gOutCount = $('grammar-out-count');
  const gPiiPill = $('grammar-pii-pill');
  const gAlert = $('grammar-alert');
  const gChangesBox = $('grammar-changes-box');
  const gChangesList = $('grammar-changes-list');
  const gGuestLock = $('grammar-guest-lock');
  const gGuestSigninBtn = $('grammar-guest-signin-btn');
  const gOutputStage = $('grammar-output-stage');

  const SHOWCASE_SLIDES = [
    {
      pill: 'Fix Grammar',
      before: 'ur payment was process yesterday',
      after: 'Your payment was processed yesterday.',
    },
    {
      pill: 'Polite & Professional',
      before: 'we need u to send the doc asap so we can check',
      after: 'Please send the document at your earliest convenience so we can review your account.',
    },
    {
      pill: 'Shorter & Clearer',
      before: 'I am writing this message to let you know that your payoff quote is ready today',
      after: 'Your payoff quote is ready today.',
    },
    {
      pill: 'Warm & Empathetic',
      before: 'we cant skip ur payment right now sorry',
      after: 'I understand how stressful that can be. Let us review the best available options for your account.',
    },
  ];
  let showcaseIdx = 0;
  let showcaseTimer = null;

  function renderShowcaseSlide(idx) {
    const stage = $('grammar-showcase-stage');
    const pillEl = $('grammar-showcase-pill');
    const beforeEl = $('grammar-showcase-before');
    const afterEl = $('grammar-showcase-after');
    if (!stage || !pillEl || !beforeEl || !afterEl) return;
    const slide = SHOWCASE_SLIDES[idx % SHOWCASE_SLIDES.length];
    stage.classList?.add?.('is-transitioning');
    setTimeout(() => {
      pillEl.textContent = slide.pill;
      beforeEl.textContent = slide.before;
      afterEl.textContent = slide.after;
      document.querySelectorAll?.('#grammar-showcase-dots .grammar-showcase-dot')?.forEach((dot, i) => {
        dot.classList?.toggle?.('active', i === (idx % SHOWCASE_SLIDES.length));
      });
      stage.classList?.remove?.('is-transitioning');
    }, 260);
  }

  if (typeof setInterval === 'function' && $('grammar-showcase-stage')) {
    showcaseTimer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if ($('grammarview')?.hidden) return;
      showcaseIdx = (showcaseIdx + 1) % SHOWCASE_SLIDES.length;
      renderShowcaseSlide(showcaseIdx);
    }, 4200);
    if (typeof showcaseTimer?.unref === 'function') showcaseTimer.unref();
  }

  const gTrialStrip = $('grammar-trial-strip');
  const gTrialGrammarPill = $('grammar-trial-grammar-pill');
  const gTrialCompanionPill = $('grammar-trial-companion-pill');
  const gTrialSigninBtn = $('grammar-trial-signin-btn');
  const gGuestLockTitle = $('grammar-guest-lock-title');
  const gGuestLockDesc = $('grammar-guest-lock-desc');

  const DEFAULT_GUEST_TRIAL_LIMIT = 10;
  let guestTrialState = {
    loaded: false,
    grammar: { limit: DEFAULT_GUEST_TRIAL_LIMIT, remaining: DEFAULT_GUEST_TRIAL_LIMIT },
    companion: { limit: DEFAULT_GUEST_TRIAL_LIMIT, remaining: DEFAULT_GUEST_TRIAL_LIMIT },
    formatter: { limit: DEFAULT_GUEST_TRIAL_LIMIT, remaining: DEFAULT_GUEST_TRIAL_LIMIT },
  };
  let guestTrialFetchInFlight = false;

  function getGrammarTrialGroup(mode) {
    return (mode === 'reply-copilot' || mode === 'companion-note') ? 'companion' : 'grammar';
  }

  function isGrammarAuthSignedIn() {
    const auth = globalThis.JPAuth;
    if (!auth) return true;
    const enforced = typeof auth.isAuthEnforced === 'function' ? auth.isAuthEnforced() : true;
    if (!enforced) return true;
    if (auth.isAuthenticated?.()) return true;
    const st = auth.getState?.();
    if (st && !st.sessionResolved && st.sessionHint) return true;
    return false;
  }

  function isGrammarUnlocked() {
    if (isGrammarAuthSignedIn()) return true;
    const group = getGrammarTrialGroup(activeGrammarMode);
    return Number(guestTrialState[group]?.remaining ?? 0) > 0;
  }

  function renderGuestTrialPills() {
    const signedIn = isGrammarAuthSignedIn();
    if (gTrialStrip) gTrialStrip.hidden = signedIn;
    if (signedIn) return;

    const applyPill = (el, label, bucket) => {
      if (!el || !bucket) return;
      const rem = Math.max(0, Number(bucket.remaining ?? 0));
      const lim = Math.max(1, Number(bucket.limit ?? 1));
      el.textContent = `${label}: ${rem} / ${lim} left`;
      el.classList?.toggle?.('is-exhausted', rem === 0);
      el.classList?.toggle?.('is-low', rem === 1);
    };
    applyPill(gTrialGrammarPill, 'Free Grammar Checks', guestTrialState.grammar);
    applyPill(gTrialCompanionPill, 'AI Companion Sample', guestTrialState.companion);
    renderFormatterTrialPill();
  }

  function renderFormatterTrialPill() {
    const pill = $('fmt-public-trial-pill');
    if (!pill) return;
    const rem = Math.max(0, Number(guestTrialState.formatter?.remaining ?? DEFAULT_GUEST_TRIAL_LIMIT));
    const lim = Math.max(1, Number(guestTrialState.formatter?.limit ?? DEFAULT_GUEST_TRIAL_LIMIT));
    pill.textContent = `Free AI Tries: ${rem} / ${lim} left`;
    pill.classList?.toggle?.('is-exhausted', rem === 0);
    pill.classList?.toggle?.('is-low', rem === 1);
  }

  function applyServerTrialUpdate(trialObj, responseHeaders) {
    if (isGrammarAuthSignedIn()) return;
    let group = '';
    let limit = 0;
    let remaining = null;
    if (trialObj && typeof trialObj === 'object') {
      group = String(trialObj.group || '');
      limit = Number(trialObj.limit || 0);
      if (trialObj.remaining !== undefined && trialObj.remaining !== null) {
        remaining = Math.max(0, Number(trialObj.remaining));
      }
    }
    if ((!group || remaining === null) && responseHeaders && typeof responseHeaders.get === 'function') {
      const hGroup = String(responseHeaders.get('x-jp-trial-group') || '').trim();
      const hLimit = Number(responseHeaders.get('x-jp-trial-limit') || 0);
      const hRemRaw = responseHeaders.get('x-jp-trial-remaining');
      if (hGroup && hRemRaw !== null && hRemRaw !== '') {
        group = hGroup;
        if (hLimit > 0) limit = hLimit;
        remaining = Math.max(0, Number(hRemRaw));
      }
    }
    if ((group === 'grammar' || group === 'companion' || group === 'formatter') && remaining !== null && Number.isFinite(remaining)) {
      guestTrialState[group] = {
        limit: limit > 0 ? limit : DEFAULT_GUEST_TRIAL_LIMIT,
        remaining,
      };
      guestTrialState.loaded = true;
      syncGrammarAuthLock();
      renderFormatterTrialPill();
    }
  }

  async function fetchGuestTrialStatusIfNeeded() {
    if (isGrammarAuthSignedIn() || guestTrialState.loaded || guestTrialFetchInFlight) return;
    if (typeof JPApiClient?.apiRequest !== 'function' || typeof globalThis.fetch !== 'function') return;
    guestTrialFetchInFlight = true;
    try {
      const res = await JPApiClient.apiRequest('/api/ai-assist?view=trial-status', { method: 'GET' });
      if (res.ok && res.data && res.data.authenticated === false && res.data.trials) {
        const g = res.data.trials.grammar;
        const c = res.data.trials.companion;
        const f = res.data.trials.formatter;
        if (g) guestTrialState.grammar = { limit: Number(g.limit || DEFAULT_GUEST_TRIAL_LIMIT), remaining: Math.max(0, Number(g.remaining ?? DEFAULT_GUEST_TRIAL_LIMIT)) };
        if (c) guestTrialState.companion = { limit: Number(c.limit || DEFAULT_GUEST_TRIAL_LIMIT), remaining: Math.max(0, Number(c.remaining ?? DEFAULT_GUEST_TRIAL_LIMIT)) };
        if (f) guestTrialState.formatter = { limit: Number(f.limit || DEFAULT_GUEST_TRIAL_LIMIT), remaining: Math.max(0, Number(f.remaining ?? DEFAULT_GUEST_TRIAL_LIMIT)) };
        guestTrialState.loaded = true;
        syncGrammarAuthLock();
        renderFormatterTrialPill();
      }
    } catch {
      // Display status is advisory; server POST enforces fail-closed limits
    } finally {
      guestTrialFetchInFlight = false;
    }
  }

  function syncGrammarAuthLock() {
    const signedIn = isGrammarAuthSignedIn();
    const unlocked = isGrammarUnlocked();
    const activeGroup = getGrammarTrialGroup(activeGrammarMode);
    renderGuestTrialPills();
    if (!signedIn && !$('grammarview')?.hidden) {
      fetchGuestTrialStatusIfNeeded();
    }
    if (gGuestLock) gGuestLock.hidden = unlocked;
    if (!unlocked) {
      const otherGroup = activeGroup === 'grammar' ? 'companion' : 'grammar';
      const otherRem = Number(guestTrialState[otherGroup]?.remaining ?? 0);
      const activeLimit = Math.max(1, Number(guestTrialState[activeGroup]?.limit || DEFAULT_GUEST_TRIAL_LIMIT));
      if (gGuestLockTitle) {
        gGuestLockTitle.textContent = activeGroup === 'grammar'
          ? `You have used all ${activeLimit} free Grammar checks.`
          : `You have used all ${activeLimit} free AI Companion sample tries.`;
      }
      if (gGuestLockDesc) {
        gGuestLockDesc.textContent = otherRem > 0
          ? (activeGroup === 'grammar'
            ? `Switch to Reply Co-Pilot or AI Note Polish to use your ${otherRem} remaining AI Companion sample(s), or sign in for unlimited access.`
            : `Switch to a Grammar mode to use your ${otherRem} remaining free Grammar check(s), or sign in for unlimited access.`)
          : 'Sign in with your registered account to unlock unlimited Grammar Studio and AI Companion access.';
      }
    }
    if (gInput) {
      const maxChars = signedIn ? 3000 : (activeGroup === 'companion' ? 1500 : 2500);
      gInput.maxLength = maxChars;
      gInput.disabled = !unlocked;
      gInput.readOnly = !unlocked;
      if (!unlocked) {
        gInput.placeholder = 'Free trial limit reached for this mode. Sign in for unlimited AI access...';
      } else {
        gInput.placeholder = activeGrammarMode === 'reply-copilot'
          ? 'Paste the customer message here (sensitive PII is masked automatically), pick a goal above, then press Draft 3 Replies...'
          : activeGrammarMode === 'companion-note'
            ? 'Type rough call notes or shorthands (e.g. cx called rqst pif $850 ach 12/15), then press Polish into EPIC Note...'
            : 'Type or paste your customer reply here, then press Check & Polish (or Ctrl+Enter)...';
      }
    }
    if (gOutput) {
      gOutput.disabled = !unlocked;
      gOutput.readOnly = !unlocked;
    }
    if (gPasteBtn) gPasteBtn.disabled = !unlocked;
    if ($('grammar-autocheck-toggle')) {
      $('grammar-autocheck-toggle').hidden = !signedIn;
    }
    syncGrammarButtons();
  }

  const triggerGrammarSignIn = () => {
    globalThis.JPAuth?.setPendingRoute?.('chat', 'grammar', 'Sign in to unlock unlimited Grammar & AI Studio access.');
    routeTo(currentDesk, 'login');
  };
  gGuestSigninBtn?.addEventListener('click', triggerGrammarSignIn);
  gTrialSigninBtn?.addEventListener('click', triggerGrammarSignIn);

  globalThis.JPGrammarStudio = {
    syncAuthLock: syncGrammarAuthLock,
    syncFormatterTrial() {
      renderFormatterTrialPill();
      if (!isGrammarAuthSignedIn() && !$('formatview')?.hidden) {
        fetchGuestTrialStatusIfNeeded();
      }
    },
    getGuestTrialState: () => ({
      loaded: guestTrialState.loaded,
      grammar: { ...guestTrialState.grammar },
      companion: { ...guestTrialState.companion },
      formatter: { ...guestTrialState.formatter },
    }),
    setGuestTrialStateForTests(next = {}) {
      if (next.grammar) guestTrialState.grammar = { ...guestTrialState.grammar, ...next.grammar };
      if (next.companion) guestTrialState.companion = { ...guestTrialState.companion, ...next.companion };
      if (next.formatter) guestTrialState.formatter = { ...guestTrialState.formatter, ...next.formatter };
      if (typeof next.loaded === 'boolean') guestTrialState.loaded = next.loaded;
      syncGrammarAuthLock();
      renderFormatterTrialPill();
    },
    clear() {
      if (gInput) gInput.value = '';
      if (gOutput) gOutput.value = '';
      if (gDiffView) gDiffView.innerHTML = '';
      if (gChangesBox) gChangesBox.hidden = true;
      if (gChangesList) gChangesList.innerHTML = '';
      lastCheckedSource = '';
      setGrammarAlert('');
      syncGrammarCounts?.();
      syncGrammarButtons?.();
    },
  };

  function setGrammarAlert(msg = '', tone = '') {
    if (!gAlert) return;
    gAlert.textContent = msg;
    gAlert.hidden = !msg;
    gAlert.classList?.remove?.('is-error', 'is-success');
    if (tone === 'error') gAlert.classList?.add?.('is-error');
    if (tone === 'success') gAlert.classList?.add?.('is-success');
  }

  function syncDiffDisplay() {
    const isCopilotMode = activeGrammarMode === 'reply-copilot';
    const isCompanionNoteMode = activeGrammarMode === 'companion-note';
    const outVal = String(gOutput?.value || '').trim();
    const isToneMode = activeGrammarMode === 'tone';
    const hasCopilotCards = isCopilotMode && lastCopilotReplies.length > 0;
    const canDiff = Boolean(!isCopilotMode && !isCompanionNoteMode && showGrammarDiff && !isToneMode && outVal && lastCheckedSource);
    if (gCopilotResults) gCopilotResults.hidden = !hasCopilotCards;
    if (gDiffView) {
      gDiffView.hidden = !canDiff;
      if (canDiff) gDiffView.innerHTML = buildWordDiffHtml(lastCheckedSource, outVal);
    }
    if (gOutput) gOutput.hidden = canDiff || hasCopilotCards;
    if (gDiffToggle) {
      gDiffToggle.hidden = isCopilotMode || isCompanionNoteMode;
      gDiffToggle.classList?.toggle?.('active', showGrammarDiff);
      gDiffToggle.setAttribute?.('aria-pressed', showGrammarDiff ? 'true' : 'false');
    }
    if (gCopilotIntentsBar) gCopilotIntentsBar.hidden = !isCopilotMode;
    if (gInputTitleText) {
      gInputTitleText.textContent = isCopilotMode
        ? 'Customer message'
        : isCompanionNoteMode
          ? 'Rough call notes'
          : 'Your draft';
    }
    if (gOutputTitleText) {
      gOutputTitleText.textContent = isCopilotMode
        ? '3 ready-to-send replies'
        : isCompanionNoteMode
          ? 'Polished EPIC note'
          : 'Polished version';
    }
    if (gInput && isGrammarUnlocked()) {
      gInput.placeholder = isCopilotMode
        ? 'Paste the customer message here (sensitive PII is masked automatically), pick a goal above, then press Draft 3 Replies...'
        : isCompanionNoteMode
          ? 'Type rough call notes or shorthands (e.g. cx called rqst pif $850 ach 12/15), then press Polish into EPIC Note...'
          : 'Type or paste your customer reply here, then press Check & Polish (or Ctrl+Enter)...';
    }
    if (gOutput) {
      gOutput.placeholder = isCopilotMode
        ? 'Your 3 calm, ready-to-send reply options (Warm & Empathetic, Policy-Clear, Short & Direct) will appear here...'
        : isCompanionNoteMode
          ? 'Your clean, copy-ready EPIC account note will appear here...'
          : 'Your polished message and highlighted fixes will appear here...';
    }
  }

  function syncGrammarButtons() {
    const signedIn = isGrammarAuthSignedIn();
    const unlocked = isGrammarUnlocked();
    const rawIn = String(gInput?.value || '');
    const rawOut = String(gOutput?.value || '');
    const maxChars = signedIn ? 3000 : (getGrammarTrialGroup(activeGrammarMode) === 'companion' ? 1500 : 2500);
    const hasInput = unlocked && Boolean(rawIn.trim());
    const hasOutput = unlocked && Boolean(rawOut.trim());
    if (gCheckBtn) gCheckBtn.disabled = !hasInput;
    if (gClearBtn) gClearBtn.disabled = !unlocked || (!rawIn && !rawOut);
    if (gPasteBtn) gPasteBtn.disabled = !unlocked;
    if (gCopyBtn) gCopyBtn.disabled = !hasOutput;
    if (gReplaceBtn) gReplaceBtn.disabled = !hasOutput;
    if (gCharCount) gCharCount.textContent = `${countWords(rawIn)} words \u00b7 ${rawIn.length} / ${maxChars} chars`;
    if (gOutCount) gOutCount.textContent = `${countWords(rawOut)} words`;
    if (gPiiPill) {
      const check = redactPiiClientSide(rawIn);
      gPiiPill.hidden = !unlocked || check.maskedCount === 0;
    }
  }

  function positionModeIndicator() {
    const bar = $('grammar-modes-bar');
    const ind = bar?.querySelector?.('.grammar-mode-indicator');
    const active = bar?.querySelector?.('.grammar-mode-tab.active');
    if (!bar || !ind || !active || !active.offsetWidth) return;
    bar.style?.setProperty?.('--ind-x', `${active.offsetLeft}px`);
    bar.style?.setProperty?.('--ind-w', `${active.offsetWidth}px`);
    bar.classList?.add?.('has-indicator');
  }

  const GRAMMAR_AUTOCHECK_KEY = 'jp-workspace.grammar-autocheck.v1';
  const gAutoCheckToggle = $('grammar-autocheck-toggle');
  let autoCheckEnabled = false;
  try {
    autoCheckEnabled = globalThis.localStorage?.getItem(GRAMMAR_AUTOCHECK_KEY) === '1';
  } catch { }
  let grammarAutoCheckTimer = null;
  let grammarTypeTimer = null;
  let pendingTypedTarget = null;

  function getGrammarActionLabel(mode) {
    if (mode === 'paraphrase') return 'Paraphrase';
    if (mode === 'humanize') return 'Humanize';
    if (mode === 'tone') return 'Analyze Tone';
    if (mode === 'reply-copilot') return 'Draft 3 Replies';
    if (mode === 'companion-note') return 'Polish into EPIC Note';
    return 'Check & Polish';
  }

  function renderCopilotReplies(replies) {
    lastCopilotReplies = Array.isArray(replies) ? replies.filter(r => r && r.text) : [];
    if (!gCopilotResults) return;
    if (!lastCopilotReplies.length) {
      gCopilotResults.innerHTML = '';
      gCopilotResults.hidden = true;
      syncDiffDisplay();
      return;
    }
    gCopilotResults.innerHTML = lastCopilotReplies.map((r, idx) => `
      <article class="copilot-reply-card" data-copilot-idx="${idx}">
        <div class="copilot-reply-head">
          <span class="copilot-reply-badge copilot-style-${escapeHtml(r.style || 'empathetic')}">${escapeHtml(r.label || 'Suggested Reply')}</span>
          <div class="copilot-reply-actions">
            <button type="button" class="btn btn-sm btn-ghost copilot-refine-btn" data-copilot-idx="${idx}" title="Move this reply to draft for quick edits">Refine</button>
            <button type="button" class="btn btn-sm btn-primary copilot-copy-btn" data-copilot-idx="${idx}">Copy Reply</button>
          </div>
        </div>
        <p class="copilot-reply-text">${escapeHtml(r.text)}</p>
      </article>
    `).join('');
    if (gOutput) gOutput.value = lastCopilotReplies[0].text;
    syncDiffDisplay();
    syncGrammarButtons();
  }

  function activateGrammarMode(mode) {
    const bar = $('grammar-modes-bar');
    const targetBtn = bar?.querySelector?.(`[data-grammar-mode="${mode}"]`);
    activeGrammarMode = mode || 'grammar';
    document.querySelectorAll?.('#grammar-modes-bar [data-grammar-mode]')?.forEach(b => {
      const on = b === targetBtn || b.dataset?.grammarMode === activeGrammarMode;
      b.classList?.toggle?.('active', on);
      b.setAttribute?.('aria-pressed', on ? 'true' : 'false');
    });
    if (gCheckBtn && !gCheckBtn.disabled) {
      gCheckBtn.textContent = getGrammarActionLabel(activeGrammarMode);
    } else if (gCheckBtn) {
      gCheckBtn.textContent = getGrammarActionLabel(activeGrammarMode);
    }
    positionModeIndicator();
    syncDiffDisplay();
    syncGrammarAuthLock();
  }
  globalThis.JPActivateGrammarMode = activateGrammarMode;

  gCopilotIntentsBar?.addEventListener('click', e => {
    const chip = e.target?.closest?.('[data-copilot-intent]');
    if (!chip) return;
    activeCopilotIntent = chip.dataset.copilotIntent || 'general';
    gCopilotIntentsBar.querySelectorAll?.('[data-copilot-intent]')?.forEach(c => {
      const on = c === chip;
      c.classList?.toggle?.('active', on);
      c.setAttribute?.('aria-pressed', on ? 'true' : 'false');
    });
  });

  gCopilotResults?.addEventListener('click', async e => {
    const copyBtn = e.target?.closest?.('.copilot-copy-btn');
    if (copyBtn) {
      const idx = Number(copyBtn.dataset.copilotIdx);
      const item = lastCopilotReplies[idx];
      if (!item?.text) return;
      try { await navigator.clipboard.writeText(item.text); } catch { }
      globalThis.JPWorkspaceCopyHistory?.record?.(`Reply Co-Pilot: ${item.label}`, item.text);
      globalThis.JPUsage?.trackCopy('reply-copilot', item.text);
      copyBtn.textContent = 'Copied!';
      setTimeout(() => { copyBtn.textContent = 'Copy Reply'; }, 1400);
      return;
    }
    const refineBtn = e.target?.closest?.('.copilot-refine-btn');
    if (refineBtn) {
      const idx = Number(refineBtn.dataset.copilotIdx);
      const item = lastCopilotReplies[idx];
      if (!item?.text || !gInput) return;
      gInput.value = item.text;
      if (gOutput) gOutput.value = '';
      lastCopilotReplies = [];
      activateGrammarMode('grammar');
      syncGrammarButtons();
      gInput.focus?.();
      if (typeof showEpicLoanToast === 'function') showEpicLoanToast('Loaded reply into Fix Grammar for quick editing.');
    }
  });

  function syncAutoCheckToggleUI() {
    if (!gAutoCheckToggle) return;
    gAutoCheckToggle.classList?.toggle?.('active', autoCheckEnabled);
    gAutoCheckToggle.setAttribute?.('aria-pressed', autoCheckEnabled ? 'true' : 'false');
  }

  function stopGrammarTypewriter({ flush = false } = {}) {
    if (grammarTypeTimer) {
      clearTimeout(grammarTypeTimer);
      grammarTypeTimer = null;
    }
    gOutputStage?.classList?.remove?.('is-typing-output');
    if (flush && pendingTypedTarget) {
      const { safeText, corrected, changesList } = pendingTypedTarget;
      pendingTypedTarget = null;
      finalizeGrammarResult(safeText, corrected, changesList);
      return;
    }
    pendingTypedTarget = null;
  }

  function scheduleGrammarAutoCheck() {
    if (grammarAutoCheckTimer) {
      clearTimeout(grammarAutoCheckTimer);
      grammarAutoCheckTimer = null;
    }
    if (!isGrammarAuthSignedIn() || !autoCheckEnabled || !isGrammarUnlocked() || activeGrammarMode === 'reply-copilot' || activeGrammarMode === 'companion-note') return;
    const val = String(gInput?.value || '').trim();
    if (val.length < 20 || countWords(val) < 4) return;
    const endedSentence = /[.!?]$/.test(val);
    const delayMs = endedSentence ? 650 : 1100;
    grammarAutoCheckTimer = setTimeout(() => {
      grammarAutoCheckTimer = null;
      if (!autoCheckEnabled || !isGrammarUnlocked()) return;
      if (String(gInput?.value || '').trim() === val && !gCheckBtn?.disabled) {
        gCheckBtn?.click?.();
      }
    }, delayMs);
    if (typeof grammarAutoCheckTimer?.unref === 'function') grammarAutoCheckTimer.unref();
  }

  gAutoCheckToggle?.addEventListener('click', () => {
    autoCheckEnabled = !autoCheckEnabled;
    try {
      globalThis.localStorage?.setItem(GRAMMAR_AUTOCHECK_KEY, autoCheckEnabled ? '1' : '0');
    } catch { }
    syncAutoCheckToggleUI();
    if (autoCheckEnabled) {
      scheduleGrammarAutoCheck();
    } else if (grammarAutoCheckTimer) {
      clearTimeout(grammarAutoCheckTimer);
      grammarAutoCheckTimer = null;
    }
  });
  syncAutoCheckToggleUI();

  $('grammar-modes-bar')?.addEventListener('click', e => {
    const btn = e.target?.closest?.('[data-grammar-mode]');
    if (!btn) return;
    activeGrammarMode = btn.dataset.grammarMode || 'grammar';
    document.querySelectorAll?.('#grammar-modes-bar [data-grammar-mode]')?.forEach(b => {
      const on = b === btn;
      b.classList?.toggle?.('active', on);
      b.setAttribute?.('aria-pressed', on ? 'true' : 'false');
    });
    if (gCheckBtn && !gCheckBtn.disabled) {
      gCheckBtn.textContent = getGrammarActionLabel(activeGrammarMode);
    }
    positionModeIndicator();
    syncDiffDisplay();
    if (autoCheckEnabled && String(gInput?.value || '').trim().length >= 20) {
      scheduleGrammarAutoCheck();
    }
  });

  if (typeof globalThis.ResizeObserver === 'function' && $('grammar-modes-bar')) {
    new globalThis.ResizeObserver(() => positionModeIndicator()).observe($('grammar-modes-bar'));
  }
  positionModeIndicator();
  globalThis.document?.fonts?.ready?.then?.(positionModeIndicator);

  gDiffToggle?.addEventListener('click', () => {
    showGrammarDiff = !showGrammarDiff;
    syncDiffDisplay();
  });

  gDiffView?.addEventListener('click', () => {
    showGrammarDiff = false;
    syncDiffDisplay();
    gOutput?.focus?.();
  });

  gPasteBtn?.addEventListener('click', async () => {
    if (!isGrammarUnlocked()) return;
    try {
      const clip = await navigator.clipboard.readText();
      if (clip && gInput) {
        gInput.value = clip.slice(0, 3000);
        syncGrammarButtons();
        gInput.focus?.();
      }
    } catch {
      gInput?.focus?.();
    }
  });

  gInput?.addEventListener('input', () => {
    if (!isGrammarUnlocked() && gInput) {
      gInput.value = '';
      return;
    }
    syncGrammarButtons();
    scheduleGrammarAutoCheck();
  });
  gInput?.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !gCheckBtn?.disabled) {
      e.preventDefault();
      gCheckBtn?.click?.();
    }
  });
  gOutput?.addEventListener('input', syncGrammarButtons);

  const grammarResultCache = new Map();
  let grammarAbortCtrl = null;
  const gLatencyPill = $('grammar-latency-pill');
  const gModelSelect = $('grammar-model-select');
  let grammarTimerId = null;
  let grammarStartedAt = 0;

  function nowMs() {
    return typeof performance !== 'undefined' && typeof performance.now === 'function'
      ? performance.now()
      : Date.now();
  }

  function startGrammarTimer() {
    if (grammarTimerId) {
      clearInterval(grammarTimerId);
      grammarTimerId = null;
    }
    grammarStartedAt = nowMs();
    if (!gLatencyPill) return;
    gLatencyPill.hidden = false;
    gLatencyPill.classList?.add?.('is-running');
    gLatencyPill.textContent = '0.0s';
    grammarTimerId = setInterval(() => {
      const sec = ((nowMs() - grammarStartedAt) / 1000).toFixed(1);
      if (gLatencyPill) gLatencyPill.textContent = `${sec}s`;
    }, 100);
    if (typeof grammarTimerId?.unref === 'function') grammarTimerId.unref();
  }

  function stopGrammarTimer({ hide = false, label = '' } = {}) {
    if (grammarTimerId) {
      clearInterval(grammarTimerId);
      grammarTimerId = null;
    }
    if (!gLatencyPill) return;
    gLatencyPill.classList?.remove?.('is-running');
    if (hide) {
      gLatencyPill.hidden = true;
      gLatencyPill.textContent = '';
      return;
    }
    gLatencyPill.hidden = false;
    if (label) {
      gLatencyPill.textContent = label;
    } else if (grammarStartedAt) {
      const sec = Math.max(0.1, (nowMs() - grammarStartedAt) / 1000).toFixed(1);
      gLatencyPill.textContent = `${sec}s`;
    }
  }

  function buildLocalGrammarChanges(beforeText, afterText, mode) {
    const a = String(beforeText || '').trim();
    const b = String(afterText || '').trim();
    if (!b || a === b) return ['No changes needed.'];
    const aWords = a.split(/\s+/).filter(Boolean);
    const bWords = b.split(/\s+/).filter(Boolean);
    const diffCount = Math.abs(bWords.length - aWords.length);
    const modeLabel = {
      grammar: 'grammar, spelling, and punctuation',
      professional: 'professional customer-service tone',
      concise: 'concise, direct phrasing',
      empathetic: 'warm, empathetic tone',
      paraphrase: 'fresh paraphrased wording',
      humanize: 'natural, human conversational flow',
      tone: 'tone and communication coaching',
    }[mode] || 'grammar and phrasing';
    if (mode === 'tone') return ['Tone analysis completed.'];
    const bullets = [`Refined for ${modeLabel}.`];
    if (diffCount > 0) {
      bullets.push(bWords.length < aWords.length
        ? `Tightened by ${diffCount} word${diffCount === 1 ? '' : 's'}.`
        : `Expanded by ${diffCount} word${diffCount === 1 ? '' : 's'} for clarity.`);
    }
    return bullets;
  }

  function finalizeGrammarResult(safeText, corrected, changesList) {
    lastCheckedSource = safeText;
    if (gOutput) gOutput.value = corrected || safeText;
    syncDiffDisplay();
    if (gDiffView) {
      gDiffView.classList?.remove?.('is-reveal');
      void gDiffView.offsetWidth;
      gDiffView.classList?.add?.('is-reveal');
    }
    if (gChangesBox && gChangesList) {
      const list = Array.isArray(changesList) && changesList.length
        ? changesList
        : buildLocalGrammarChanges(safeText, corrected || safeText, activeGrammarMode);
      gChangesList.innerHTML = list.map(c => `<li>${escapeHtml(c)}</li>`).join('');
      gChangesBox.hidden = list.length === 0;
    }
    syncGrammarButtons();
    globalThis.JPUsage?.trackCopy('grammar-checker', corrected || safeText);
  }

  function applyGrammarResult(safeText, corrected, changesList, { animate = true } = {}) {
    stopGrammarTypewriter({ flush: false });
    const finalOut = corrected || safeText;
    const prefersReduced = Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    if (!animate || prefersReduced || !gOutput || typeof setTimeout !== 'function') {
      finalizeGrammarResult(safeText, finalOut, changesList);
      return;
    }

    pendingTypedTarget = { safeText, corrected: finalOut, changesList };
    if (gDiffView) gDiffView.hidden = false;
    gOutput.hidden = true;
    gOutput.value = finalOut;
    gOutputStage?.classList?.add?.('is-typing-output');

    const totalLen = finalOut.length;
    const stepSize = Math.max(2, Math.min(8, Math.ceil(totalLen / 38)));
    let cursor = 0;

    const tickType = () => {
      cursor = Math.min(totalLen, cursor + stepSize);
      const slice = finalOut.slice(0, cursor);
      if (gDiffView) {
        gDiffView.innerHTML = `${escapeHtml(slice).replace(/\n/g, '<br>')}<span class="grammar-typing-caret" aria-hidden="true"></span>`;
      }
      if (cursor < totalLen) {
        grammarTypeTimer = setTimeout(tickType, 16);
      } else {
        grammarTypeTimer = null;
        pendingTypedTarget = null;
        gOutputStage?.classList?.remove?.('is-typing-output');
        finalizeGrammarResult(safeText, finalOut, changesList);
      }
    };
    tickType();
  }

  gClearBtn?.addEventListener('click', () => {
    stopGrammarTypewriter({ flush: false });
    if (grammarAutoCheckTimer) {
      clearTimeout(grammarAutoCheckTimer);
      grammarAutoCheckTimer = null;
    }
    if (grammarAbortCtrl) {
      try { grammarAbortCtrl.abort(); } catch { }
      grammarAbortCtrl = null;
    }
    stopGrammarTimer({ hide: true });
    lastCheckedSource = '';
    lastCopilotReplies = [];
    if (gCopilotResults) {
      gCopilotResults.innerHTML = '';
      gCopilotResults.hidden = true;
    }
    if (gInput) gInput.value = '';
    if (gOutput) gOutput.value = '';
    if (gChangesBox) gChangesBox.hidden = true;
    setGrammarAlert('');
    syncDiffDisplay();
    syncGrammarButtons();
    gInput?.focus?.();
  });

  gReplaceBtn?.addEventListener('click', () => {
    stopGrammarTypewriter({ flush: true });
    if (!gInput || !gOutput || !gOutput.value.trim()) return;
    gInput.value = gOutput.value;
    lastCheckedSource = '';
    syncDiffDisplay();
    syncGrammarButtons();
    if (typeof showEpicLoanToast === 'function') showEpicLoanToast('Applied polished text to draft.');
  });

  gCopyBtn?.addEventListener('click', async () => {
    stopGrammarTypewriter({ flush: true });
    const text = String(gOutput?.value || '').trim();
    if (!text) return;
    try { await navigator.clipboard.writeText(text); } catch { }
    globalThis.JPUsage?.trackCopy('grammar-checker', text);
    gCopyBtn.textContent = 'Copied!';
    setTimeout(() => { if (gCopyBtn) gCopyBtn.textContent = 'Copy Result'; }, 1400);
  });

  gCheckBtn?.addEventListener('click', async () => {
    if (!isGrammarUnlocked()) {
      setGrammarAlert('Please sign in with a registered account to use the Grammar Checker.', 'error');
      return;
    }
    const text = String(gInput?.value || '').trim();
    if (!text) return;
    const { clean: safeText, maskedCount } = redactPiiClientSide(text);

    if (activeGrammarMode === 'reply-copilot') {
      const cacheKey = `copilot::${activeCopilotIntent}::${safeText}`;
      setGrammarAlert(maskedCount > 0 ? `${maskedCount} sensitive item(s) masked in your browser before drafting.` : '');
      if (grammarResultCache.has(cacheKey)) {
        renderCopilotReplies(grammarResultCache.get(cacheKey).replies);
        stopGrammarTimer({ label: 'Cached \u00b7 0.0s' });
        syncGrammarButtons();
        return;
      }
      if (grammarAbortCtrl) {
        try { grammarAbortCtrl.abort(); } catch { }
      }
      grammarAbortCtrl = typeof AbortController === 'function' ? new AbortController() : null;
      const myCtrl = grammarAbortCtrl;
      gCheckBtn.disabled = true;
      gCheckBtn.textContent = 'Drafting 3 Replies...';
      gOutputStage?.classList?.add?.('is-checking');
      startGrammarTimer();
      let succeeded = false;
      try {
        const res = await JPApiClient.apiRequest('/api/ai-assist', {
          method: 'POST',
          signal: myCtrl?.signal,
          body: {
            action: 'reply-copilot',
            intent: activeCopilotIntent,
            text: safeText,
          },
        });
        applyServerTrialUpdate(res.data?.trial, res.response?.headers);
        if (res.status === 401 && res.data?.code === 'GUEST_TRIAL_EXHAUSTED') {
          const lim = Number(res.data?.trial?.limit || guestTrialState.companion?.limit || DEFAULT_GUEST_TRIAL_LIMIT);
          guestTrialState.companion = { limit: lim, remaining: 0 };
          syncGrammarAuthLock();
          setGrammarAlert(res.error || `You have used all ${lim} free AI Companion sample tries. Sign in for unlimited access.`, 'error');
          return;
        }
        if (!res.ok || !Array.isArray(res.data?.replies) || !res.data.replies.length) {
          setGrammarAlert(res.error || 'Could not draft replies right now.', 'error');
          return;
        }
        if (grammarResultCache.size >= 40) {
          const oldestKey = grammarResultCache.keys().next().value;
          if (oldestKey !== undefined) grammarResultCache.delete(oldestKey);
        }
        grammarResultCache.set(cacheKey, { replies: res.data.replies });
        renderCopilotReplies(res.data.replies);
        if (gChangesBox) gChangesBox.hidden = true;
        globalThis.JPUsage?.trackCopy('reply-copilot', activeCopilotIntent);
        succeeded = true;
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setGrammarAlert('Network error while drafting replies.', 'error');
        }
      } finally {
        if (grammarAbortCtrl === myCtrl) grammarAbortCtrl = null;
        stopGrammarTimer({ hide: !succeeded });
        gOutputStage?.classList?.remove?.('is-checking');
        gCheckBtn.textContent = getGrammarActionLabel(activeGrammarMode);
        syncGrammarButtons();
      }
      return;
    }

    if (activeGrammarMode === 'companion-note') {
      const cacheKey = `companion-note::${safeText}`;
      setGrammarAlert(maskedCount > 0 ? `${maskedCount} sensitive item(s) masked in your browser before polishing.` : '');
      if (grammarResultCache.has(cacheKey)) {
        const cachedNote = grammarResultCache.get(cacheKey).note;
        if (gOutput) gOutput.value = cachedNote;
        if (gChangesBox) gChangesBox.hidden = true;
        syncDiffDisplay();
        stopGrammarTimer({ label: 'Cached \u00b7 0.0s' });
        syncGrammarButtons();
        return;
      }
      if (grammarAbortCtrl) {
        try { grammarAbortCtrl.abort(); } catch { }
      }
      grammarAbortCtrl = typeof AbortController === 'function' ? new AbortController() : null;
      const myCtrl = grammarAbortCtrl;
      gCheckBtn.disabled = true;
      gCheckBtn.textContent = 'Polishing Note...';
      gOutputStage?.classList?.add?.('is-checking');
      startGrammarTimer();
      let succeeded = false;
      try {
        const res = await JPApiClient.apiRequest('/api/ai-assist', {
          method: 'POST',
          signal: myCtrl?.signal,
          body: {
            action: 'scratchpad-note',
            text: safeText,
          },
        });
        applyServerTrialUpdate(res.data?.trial, res.response?.headers);
        if (res.status === 401 && res.data?.code === 'GUEST_TRIAL_EXHAUSTED') {
          const lim = Number(res.data?.trial?.limit || guestTrialState.companion?.limit || DEFAULT_GUEST_TRIAL_LIMIT);
          guestTrialState.companion = { limit: lim, remaining: 0 };
          syncGrammarAuthLock();
          setGrammarAlert(res.error || `You have used all ${lim} free AI Companion sample tries. Sign in for unlimited access.`, 'error');
          return;
        }
        const polishedNote = String(res.data?.note || '').trim();
        if (!res.ok || !polishedNote) {
          setGrammarAlert(res.error || 'Could not polish note right now.', 'error');
          return;
        }
        if (grammarResultCache.size >= 40) {
          const oldestKey = grammarResultCache.keys().next().value;
          if (oldestKey !== undefined) grammarResultCache.delete(oldestKey);
        }
        grammarResultCache.set(cacheKey, { note: polishedNote });
        if (gOutput) gOutput.value = polishedNote;
        if (gChangesBox) gChangesBox.hidden = true;
        syncDiffDisplay();
        globalThis.JPUsage?.trackCopy('companion-note-sample', polishedNote);
        succeeded = true;
      } catch (err) {
        if (err?.name !== 'AbortError') {
          setGrammarAlert('Network error while polishing note.', 'error');
        }
      } finally {
        if (grammarAbortCtrl === myCtrl) grammarAbortCtrl = null;
        stopGrammarTimer({ hide: !succeeded });
        gOutputStage?.classList?.remove?.('is-checking');
        gCheckBtn.textContent = getGrammarActionLabel(activeGrammarMode);
        syncGrammarButtons();
      }
      return;
    }

    const cacheKey = `auto::${activeGrammarMode}::${safeText}`;
    setGrammarAlert(maskedCount > 0 ? `${maskedCount} sensitive item(s) masked in your browser before checking.` : '');

    if (grammarResultCache.has(cacheKey)) {
      const cached = grammarResultCache.get(cacheKey);
      applyGrammarResult(safeText, cached.corrected, cached.changes);
      stopGrammarTimer({ label: 'Cached \u00b7 0.0s' });
      syncGrammarButtons();
      return;
    }

    if (grammarAbortCtrl) {
      try { grammarAbortCtrl.abort(); } catch { }
    }
    grammarAbortCtrl = typeof AbortController === 'function' ? new AbortController() : null;
    const myCtrl = grammarAbortCtrl;

    gCheckBtn.disabled = true;
    gCheckBtn.textContent = 'Checking...';
    gOutputStage?.classList?.add?.('is-checking');
    startGrammarTimer();
    let succeeded = false;
    try {
      let gotFirstChunk = false;
      const result = await JPApiClient.apiStreamSse('/api/ai-assist', {
        signal: myCtrl?.signal,
        body: {
          action: 'grammar',
          mode: activeGrammarMode,
          text: safeText,
          stream: true,
        },
        onDelta: (_delta, accumulated) => {
          if (!gotFirstChunk) {
            gotFirstChunk = true;
            if (gDiffView) gDiffView.hidden = true;
            if (gOutput) {
              gOutput.hidden = false;
              gOutput.value = '';
            }
            gOutputStage?.classList?.remove?.('is-checking');
          }
          if (gOutput) gOutput.value = accumulated;
        },
      });

      applyServerTrialUpdate(result.data?.trial, result.response?.headers);
      if (result.status === 401 && result.data?.code === 'GUEST_TRIAL_EXHAUSTED') {
        const lim = Number(result.data?.trial?.limit || guestTrialState.grammar?.limit || DEFAULT_GUEST_TRIAL_LIMIT);
        guestTrialState.grammar = { limit: lim, remaining: 0 };
        syncGrammarAuthLock();
        setGrammarAlert(result.error || `You have used all ${lim} free Grammar checks. Sign in for unlimited access.`, 'error');
        return;
      }
      if (!result.ok) {
        setGrammarAlert(result.error || 'Could not check grammar right now.', 'error');
        return;
      }

      let corrected = '';
      let changes = null;

      if (result.streamed) {
        corrected = result.text.trim() || safeText;
        changes = buildLocalGrammarChanges(safeText, corrected, activeGrammarMode);
      } else {
        const data = result.data || {};
        corrected = String(data.corrected || safeText).trim() || safeText;
        changes = Array.isArray(data.changes) && data.changes.length
          ? data.changes
          : buildLocalGrammarChanges(safeText, corrected, activeGrammarMode);
      }

      if (grammarResultCache.size >= 40) {
        const oldestKey = grammarResultCache.keys().next().value;
        if (oldestKey !== undefined) grammarResultCache.delete(oldestKey);
      }
      grammarResultCache.set(cacheKey, { corrected, changes });
      applyGrammarResult(safeText, corrected, changes, { animate: true });
      succeeded = true;
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setGrammarAlert('Network error while checking grammar.', 'error');
      }
    } finally {
      if (grammarAbortCtrl === myCtrl) grammarAbortCtrl = null;
      stopGrammarTimer({ hide: !succeeded });
      gOutputStage?.classList?.remove?.('is-checking');
      gCheckBtn.textContent = getGrammarActionLabel(activeGrammarMode);
      syncGrammarButtons();
    }
  });

  syncDiffDisplay();
  syncGrammarAuthLock();

  // 2) Five9 Chat Formatter AI Auto-Summary Controller
  const fmtSummaryBtn = $('fmt-summary-btn');
  const fmtSummaryBox = $('fmt-summary-box');
  const fmtSummaryOutput = $('fmt-summary-output');
  const fmtSummaryCopyBtn = $('fmt-summary-copy-btn');
  const fmtSummaryCloseBtn = $('fmt-summary-close-btn');

  function syncFmtSummaryBtn() {
    if (!fmtSummaryBtn) return;
    const hasTranscript = Boolean(String($('output')?.value || $('raw')?.value || '').trim());
    fmtSummaryBtn.disabled = !hasTranscript;
  }

  $('raw')?.addEventListener('input', () => setTimeout(syncFmtSummaryBtn, 0));
  $('clear')?.addEventListener('click', () => {
    if (fmtSummaryBox) fmtSummaryBox.hidden = true;
    if (fmtSummaryOutput) fmtSummaryOutput.value = '';
    if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
    setTimeout(syncFmtSummaryBtn, 0);
  });
  $('sample')?.addEventListener('click', () => setTimeout(syncFmtSummaryBtn, 20));
  // The demo button's real id is #example; keep AI Summary in sync after Load Demo Chat
  $('example')?.addEventListener('click', () => setTimeout(syncFmtSummaryBtn, 20));
  syncFmtSummaryBtn();

  // Grow the summary box to fit its text (CSS clamps it between 118px and 220px)
  function autosizeFmtSummary() {
    if (!fmtSummaryOutput?.style || typeof fmtSummaryOutput.scrollHeight !== 'number') return;
    fmtSummaryOutput.style.height = 'auto';
    fmtSummaryOutput.style.height = `${fmtSummaryOutput.scrollHeight + 2}px`;
  }
  fmtSummaryOutput?.addEventListener('input', autosizeFmtSummary);

  fmtSummaryCloseBtn?.addEventListener('click', () => {
    if (fmtSummaryBox) fmtSummaryBox.hidden = true;
    if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
  });

  fmtSummaryCopyBtn?.addEventListener('click', async () => {
    const val = String(fmtSummaryOutput?.value || '').trim();
    if (!val) return;
    try { await navigator.clipboard.writeText(val); } catch { }
    globalThis.JPUsage?.trackCopy('chat-ai-summary', val);
    fmtSummaryCopyBtn.textContent = 'Copied!';
    setTimeout(() => { if (fmtSummaryCopyBtn) fmtSummaryCopyBtn.textContent = 'Copy Summary'; }, 1400);
  });

  function applySummaryResultToSlot(slotIdx, summaryText) {
    const clean = String(summaryText || '').trim();
    if (!clean) return;
    const stillOnSlot = typeof activeChatSlotIndex !== 'number' || activeChatSlotIndex === slotIdx;
    if (stillOnSlot) {
      if (fmtSummaryOutput) fmtSummaryOutput.value = clean;
      if (fmtSummaryBox) fmtSummaryBox.hidden = false;
      autosizeFmtSummary();
      if (typeof syncActiveChatSlotSummary === 'function') syncActiveChatSlotSummary();
    } else if (typeof chatSessionSlots !== 'undefined' && Array.isArray(chatSessionSlots) && chatSessionSlots[slotIdx]) {
      chatSessionSlots[slotIdx].fmtSummary = clean;
      chatSessionSlots[slotIdx].fmtSummaryOpen = true;
    }
    globalThis.JPUsage?.trackCopy('chat-ai-summary', clean);
  }

  const fmtPublicSigninBtn = $('fmt-public-signin-btn');
  fmtPublicSigninBtn?.addEventListener('click', () => {
    globalThis.JPAuth?.setPendingRoute?.(
      'chat',
      'formatter',
      'Sign in to unlock 4-slot Chat Desk, AI Summary, and Auto-Draft EPIC Notes.'
    );
    routeTo('chat', 'login');
  });

  fmtSummaryBtn?.addEventListener('click', async () => {
    const isGuest = !isGrammarAuthSignedIn();
    if (isGuest && Number(guestTrialState.formatter?.remaining ?? 0) <= 0) {
      const lim = Number(guestTrialState.formatter?.limit || DEFAULT_GUEST_TRIAL_LIMIT);
      globalThis.JPAuth?.setPendingRoute?.(
        'chat',
        'formatter',
        `You have used all ${lim} free Five9 Formatter AI tries. Sign in to unlock unlimited AI Summaries and EPIC Note drafts.`
      );
      routeTo('chat', 'login');
      return;
    }
    const transcript = String($('output')?.value || $('raw')?.value || '').trim();
    if (!transcript) return;
    const customerName = String($('customer')?.value || '').trim();
    const { clean: safeTranscript } = redactPiiClientSide(transcript, customerName);
    const startSlotIdx = typeof activeChatSlotIndex === 'number' ? activeChatSlotIndex : -1;
    fmtSummaryBtn.disabled = true;
    fmtSummaryBtn.innerHTML = '<svg class="fmt-ai-sparkle" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.5l1.4 3.6 3.6 1.4-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4z"/><path d="M12.6 10.4l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"/></svg><span>Summarizing...</span>';
    fmtSummaryBtn.classList?.add?.('is-loading');
    fmtSummaryBtn.setAttribute?.('aria-busy', 'true');
    try {
      let startedSummaryStream = false;
      const result = await JPApiClient.apiStreamSse('/api/ai-assist', {
        body: { action: 'chat-summary', text: safeTranscript, stream: true },
        onDelta: (_delta, streamedSummary) => {
          if (typeof activeChatSlotIndex !== 'number' || activeChatSlotIndex === startSlotIdx) {
            if (!startedSummaryStream) {
              startedSummaryStream = true;
              if (fmtSummaryOutput) fmtSummaryOutput.value = '';
              if (fmtSummaryBox) fmtSummaryBox.hidden = false;
            }
            if (fmtSummaryOutput) fmtSummaryOutput.value = streamedSummary;
            if (fmtSummaryBox) fmtSummaryBox.hidden = false;
            autosizeFmtSummary();
          }
        },
      });

      applyServerTrialUpdate(result.data?.trial, result.response?.headers);
      if (result.status === 401 && isGuest) {
        if (result.data?.code === 'GUEST_TRIAL_EXHAUSTED') {
          const lim = Number(result.data?.trial?.limit || guestTrialState.formatter?.limit || DEFAULT_GUEST_TRIAL_LIMIT);
          guestTrialState.formatter = { limit: lim, remaining: 0 };
          renderFormatterTrialPill();
        }
        globalThis.JPAuth?.setPendingRoute?.(
          'chat',
          'formatter',
          result.error || 'Sign in to unlock unlimited Five9 Formatter AI summaries.'
        );
        routeTo('chat', 'login');
        return;
      }

      if (result.streamed) {
        if (result.text.trim()) {
          applySummaryResultToSlot(startSlotIdx, result.text);
        } else if (typeof showEpicLoanToast === 'function') {
          showEpicLoanToast('Could not generate summary right now.');
        }
        return;
      }

      const data = result.data || {};
      if (result.ok && data.summary) {
        applySummaryResultToSlot(startSlotIdx, data.summary);
      } else if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(data.error || 'Could not generate summary right now.');
      }
    } catch {
      if (typeof showEpicLoanToast === 'function') showEpicLoanToast('Network error while generating summary.');
    } finally {
      fmtSummaryBtn.innerHTML = '<svg class="fmt-ai-sparkle" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.5l1.4 3.6 3.6 1.4-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4z"/><path d="M12.6 10.4l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"/></svg><span>AI Summary</span>';
      fmtSummaryBtn.classList?.remove?.('is-loading');
      fmtSummaryBtn.removeAttribute?.('aria-busy');
      syncFmtSummaryBtn();
    }
  });

  // 3) Five9 Transcript -> Auto-Draft EPIC Note Controller
  const fmtDraftBtn = $('fmt-draft-note-btn');
  const fmtDraftBox = $('fmt-draft-note-box');
  const fmtDraftBadge = $('fmt-draft-scenario-badge');
  const fmtDraftTitle = $('fmt-draft-note-title');
  const fmtDraftFieldsRow = $('fmt-draft-fields-row');
  const fmtDraftOutput = $('fmt-draft-note-output');
  const fmtDraftCopyBtn = $('fmt-draft-copy-btn');
  const fmtDraftOpenScriptBtn = $('fmt-draft-open-script-btn');
  const fmtDraftCloseBtn = $('fmt-draft-close-btn');
  let activeTranscriptDraft = null;

  function syncFmtDraftBtn() {
    if (!fmtDraftBtn) return;
    const hasTranscript = Boolean(String($('output')?.value || $('raw')?.value || '').trim());
    fmtDraftBtn.disabled = !hasTranscript;
  }

  $('raw')?.addEventListener('input', () => setTimeout(syncFmtDraftBtn, 0));
  $('clear')?.addEventListener('click', () => {
    activeTranscriptDraft = null;
    if (fmtDraftBox) fmtDraftBox.hidden = true;
    if (fmtDraftOutput) fmtDraftOutput.value = '';
    if (fmtDraftFieldsRow) {
      fmtDraftFieldsRow.innerHTML = '';
      fmtDraftFieldsRow.hidden = true;
    }
    setTimeout(syncFmtDraftBtn, 0);
  });
  $('sample')?.addEventListener('click', () => setTimeout(syncFmtDraftBtn, 20));
  $('example')?.addEventListener('click', () => setTimeout(syncFmtDraftBtn, 20));
  syncFmtDraftBtn();

  fmtDraftCloseBtn?.addEventListener('click', () => {
    if (fmtDraftBox) fmtDraftBox.hidden = true;
  });

  fmtDraftCopyBtn?.addEventListener('click', async () => {
    const val = String(fmtDraftOutput?.value || '').trim();
    if (!val) return;
    try { await navigator.clipboard.writeText(val); } catch { }
    const label = activeTranscriptDraft?.noteTitle || 'Auto-Draft EPIC Note';
    globalThis.JPWorkspaceCopyHistory?.record?.(`Chat Draft: ${label}`, val);
    globalThis.JPUsage?.trackCopy('chat-transcript-to-note', val);
    fmtDraftCopyBtn.textContent = 'Copied!';
    setTimeout(() => { if (fmtDraftCopyBtn) fmtDraftCopyBtn.textContent = 'Copy EPIC Note'; }, 1400);
  });

  function applyDraftToChatScript(draft) {
    if (!draft || !draft.chatScript) return false;
    routeTo('chat', 'payoff');
    if (typeof selectChatScript === 'function') selectChatScript(draft.chatScript);
    if (draft.chatMode && typeof responseMode === 'function') responseMode(draft.chatMode);
    const f = draft.fields || {};
    const setField = (id, val) => {
      const el = $(id);
      if (!el || !val) return;
      el.value = val;
    };
    if (draft.chatScript === 'payoff-pif') {
      if (draft.chatMode === 'quote') {
        setField('quote-amount', f.amount);
        setField('quote-date', f.paymentDate);
        if (f.decision === 'Accepted' || f.decision === 'Declined') setField('quote-decision', f.decision);
      } else {
        setField('pay-amount', f.amount);
        setField('pay-debit', f.paymentDate);
        if (f.paymentMethod) setField('pay-method', f.paymentMethod);
      }
      if (typeof updateResponses === 'function') updateResponses();
    } else if (draft.chatScript === 'pending-pif') {
      setField('pp-pif-amount', f.amount);
      setField('pp-pending-amount', f.pendingAmount);
      setField('pp-debit-date', f.paymentDate);
      if (f.paymentMethod) setField('pp-method', f.paymentMethod);
      if (typeof updatePendingPif === 'function') updatePendingPif();
    } else if (draft.chatScript === 'skip-payment') {
      setField('sp-skipped-date', f.paymentDate);
      setField('sp-next-date', f.nextDueDate);
      setField('sp-next-amount', f.amount);
      if (typeof updateSkipPayment === 'function') updateSkipPayment();
    } else if (draft.chatScript === 'reschedule-payment') {
      setField('rp-new-date', f.paymentDate);
      setField('rp-next-date', f.nextDueDate);
      setField('rp-amount', f.amount);
      if (typeof updateReschedulePayment === 'function') updateReschedulePayment();
    } else if (draft.chatScript === 'take-payment') {
      setField('tp-amount', f.amount);
      setField('tp-date', f.paymentDate);
      if (f.paymentMethod) setField('tp-method', f.paymentMethod);
      if (typeof updateTakePayment === 'function') updateTakePayment();
    }
    if (typeof showEpicLoanToast === 'function') {
      showEpicLoanToast(`Loaded ${draft.scenarioLabel || draft.noteTitle} with extracted fields.`);
    }
    return true;
  }

  fmtDraftOpenScriptBtn?.addEventListener('click', () => {
    if (activeTranscriptDraft) applyDraftToChatScript(activeTranscriptDraft);
  });

  function renderTranscriptDraftResult(draft) {
    activeTranscriptDraft = draft;
    if (fmtDraftBadge) fmtDraftBadge.textContent = `Detected: ${draft.scenarioLabel || 'Wrap-Up'}`;
    if (fmtDraftTitle) fmtDraftTitle.textContent = draft.noteTitle || 'EPIC Note Draft';
    if (fmtDraftOutput) fmtDraftOutput.value = draft.noteText || '';
    if (fmtDraftOpenScriptBtn) fmtDraftOpenScriptBtn.hidden = !draft.chatScript;
    if (fmtDraftFieldsRow) {
      const f = draft.fields || {};
      const pills = [
        f.amount ? `Amount: ${f.amount}` : '',
        f.pendingAmount ? `Pending: ${f.pendingAmount}` : '',
        f.paymentMethod ? `Method: ${f.paymentMethod}` : '',
        f.paymentDate ? `Date: ${f.paymentDate}` : '',
        f.nextDueDate ? `Next Date: ${f.nextDueDate}` : '',
        f.decision ? `Decision: ${f.decision}` : '',
      ].filter(Boolean);
      fmtDraftFieldsRow.innerHTML = pills.map(p => `<span class="fmt-draft-field-pill">${escapeHtml(p)}</span>`).join('');
      fmtDraftFieldsRow.hidden = pills.length === 0;
    }
    if (fmtDraftBox) fmtDraftBox.hidden = false;
  }

  fmtDraftBtn?.addEventListener('click', async () => {
    const isGuest = !isGrammarAuthSignedIn();
    if (isGuest && Number(guestTrialState.formatter?.remaining ?? 0) <= 0) {
      const lim = Number(guestTrialState.formatter?.limit || DEFAULT_GUEST_TRIAL_LIMIT);
      globalThis.JPAuth?.setPendingRoute?.(
        'chat',
        'formatter',
        `You have used all ${lim} free Five9 Formatter AI tries. Sign in to unlock unlimited AI Summaries and EPIC Note drafts.`
      );
      routeTo('chat', 'login');
      return;
    }
    const transcript = String($('output')?.value || $('raw')?.value || '').trim();
    if (!transcript) return;
    const customerName = String($('customer')?.value || '').trim();
    const { clean: safeTranscript } = redactPiiClientSide(transcript, customerName);
    fmtDraftBtn.disabled = true;
    fmtDraftBtn.textContent = 'Drafting Note...';
    fmtDraftBtn.setAttribute?.('aria-busy', 'true');
    try {
      const res = await JPApiClient.apiRequest('/api/ai-assist', {
        method: 'POST',
        body: { action: 'transcript-to-note', text: safeTranscript },
      });
      applyServerTrialUpdate(res.data?.trial, res.response?.headers);
      if (res.status === 401 && isGuest) {
        if (res.data?.code === 'GUEST_TRIAL_EXHAUSTED') {
          const lim = Number(res.data?.trial?.limit || guestTrialState.formatter?.limit || DEFAULT_GUEST_TRIAL_LIMIT);
          guestTrialState.formatter = { limit: lim, remaining: 0 };
          renderFormatterTrialPill();
        }
        globalThis.JPAuth?.setPendingRoute?.(
          'chat',
          'formatter',
          res.error || 'Sign in to unlock unlimited Auto-Draft EPIC Notes.'
        );
        routeTo('chat', 'login');
        return;
      }
      if (res.ok && res.data && res.data.noteText) {
        renderTranscriptDraftResult(res.data);
        globalThis.JPUsage?.trackCopy('chat-transcript-to-note', res.data.scenario || 'draft');
      } else if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(res.error || 'Could not draft EPIC Note right now.');
      }
    } catch {
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast('Network error while drafting EPIC Note.');
      }
    } finally {
      fmtDraftBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg><span>Draft EPIC Note</span>';
      fmtDraftBtn.removeAttribute?.('aria-busy');
      syncFmtDraftBtn();
    }
  });
})();


// --- SESSION-ONLY SHIFT SCRATCHPAD & PERSONAL TALLY (CHAT DESK + PHONE DESK) ---
(() => {
  const TALLY_BUCKETS = [
    { key: 'payoff', label: 'Payoffs / PIF' },
    { key: 'pif-quote', label: 'PIF Quotes' },
    { key: 'skip', label: 'Skips' },
    { key: 'reschedule', label: 'Reschedules' },
    { key: 'transfer', label: 'Transfers / Top-Ups' },
    { key: 'rescind', label: 'Rescinds / ACH' },
    { key: 'other', label: 'Other Calls & Chats', wide: true },
  ];

  // Strictly in-memory: never written to localStorage, sessionStorage, cookies, or any API
  const counts = Object.create(null);
  for (const b of TALLY_BUCKETS) counts[b.key] = 0;
  const recentAutoStamp = new Map();
  let padText = '';
  let drawerOpen = false;

  const triggerBtn = $('topbar-scratchpad-btn');
  const topbarScriptDot = $('companion-script-ready-dot');
  const topbarBadge = $('scratchpad-topbar-count');
  const drawerEl = $('shift-scratchpad-drawer');
  const closeBtn = $('shift-scratchpad-close-btn');
  const totalPill = $('shift-tally-total');
  const tallyGrid = $('shift-tally-grid');
  const copyRecapBtn = $('shift-tally-copy-btn');
  const resetTallyBtn = $('shift-tally-reset-btn');
  const padInput = $('shift-scratchpad-input');
  const padMeta = $('shift-scratchpad-meta');
  const padPolishBtn = $('shift-scratchpad-polish-btn');
  const padCopyBtn = $('shift-scratchpad-copy-btn');
  const padWipeBtn = $('shift-scratchpad-wipe-btn');
  const polishedBox = $('shift-polished-note-box');
  const polishedOutput = $('shift-polished-note-output');
  const polishedCopyBtn = $('shift-polished-copy-btn');
  const polishedCloseBtn = $('shift-polished-close-btn');
  const tabPadBtn = $('shift-pad-tab-pad');
  const tabScriptsBtn = $('shift-pad-tab-scripts');
  const scriptsMatchDot = $('shift-scripts-matched-dot');
  const tabCustomBtn = $('shift-pad-tab-custom');
  const customCountPill = $('shift-custom-count-pill');
  const panelPad = $('shift-pad-panel-pad');
  const panelScripts = $('shift-pad-panel-scripts');
  const panelCustom = $('shift-pad-panel-custom');
  const scriptContextBox = $('companion-script-context');
  const scriptContextText = $('companion-script-context-text');
  const scriptReturnPairedBtn = $('companion-script-return-paired-btn');
  const scriptBrandDot = $('companion-script-brand-dot');
  const scriptBrandSelect = $('companion-script-brand-select');
  const scriptBrandPhone = $('companion-script-brand-phone');
  const scriptBrandCopyBtn = $('companion-script-brand-copy');
  const scriptSelect = $('companion-script-select');
  const scriptOpenFullBtn = $('companion-script-open-full-btn');
  const scriptBadgeEl = $('companion-script-badge');
  const scriptTitleEl = $('companion-script-title');
  const scriptJumpBtn = $('companion-script-jump-btn');
  const scriptCopyBtn = $('companion-script-copy-btn');
  const scriptBodyEl = $('companion-script-body');
  const scriptAutofillToggle = $('companion-script-autofill-toggle');
  const scriptAutofillStatus = $('companion-script-autofill-status');
  const customSearchInput = $('shift-custom-search');
  const customOpenFullBtn = $('shift-custom-open-full-btn');
  const customCatChips = $('shift-custom-cat-chips');
  const customListEl = $('shift-custom-list');
  const polishedSaveBtn = $('shift-polished-save-custom-btn');
  const polishedSavePanel = $('shift-polished-save-panel');
  const polishedSaveTitle = $('shift-polished-save-title');
  const polishedSaveCategory = $('shift-polished-save-category');
  const polishedSaveFolder = $('shift-polished-save-folder');
  const polishedSaveHint = $('shift-polished-save-hint');
  const polishedSaveCancelBtn = $('shift-polished-save-cancel-btn');
  const polishedSaveConfirmBtn = $('shift-polished-save-confirm-btn');

  const COMPANION_AUTOFILL_KEY = 'jp-workspace.companion-autofill-brand.v1';
  let activeTab = 'pad';
  let activeCompanionScriptKey = 'reschedule-payment';
  let activeCompanionBrand = (typeof payoffBrands !== 'undefined' && payoffBrands[0]) || 'Minto Money';
  let autoFillBrandInScript = true;
  try {
    const savedAutofill = globalThis.localStorage?.getItem?.(COMPANION_AUTOFILL_KEY);
    if (savedAutofill === 'false' || savedAutofill === '0') autoFillBrandInScript = false;
  } catch { }
  let pairedNoteScript = null;
  let customQuery = '';
  let customCatFilter = 'all';

  const FALLBACK_COMPANION_SCRIPTS = [
    { key: 'terms-conditions', title: 'Terms & Conditions', badge: 'Loan Terms' },
    { key: 'top-up', title: 'Top Up Script', badge: 'Terms & Conditions' },
    { key: 'decision-logic', title: 'Decision Logic', badge: 'Bank Verification' },
    { key: 'three-way-bank-call', title: '3 Way Bank Call', badge: 'Bank Verification' },
    { key: 'pay-in-full-disclosure', title: 'ACH/Debit Pay in Full Payment Disclosure', badge: 'Pay in Full' },
    { key: 'pay-in-full-pending-disclosure', title: 'ACH/Debit Pay in Full + Pending Payment Disclosure', badge: 'Pay in Full + Pending' },
    { key: 'rescind-loan', title: 'Rescind a Loan', badge: 'Cancellation & ACH' },
    { key: 'reschedule-payment', title: 'Reschedule Payment', badge: 'Due Date Change' },
    { key: 'skip-payment', title: 'Skip a Payment', badge: 'One-Time Courtesy' },
    { key: 'ach-revoke', title: 'ACH Revoke', badge: 'Payments & Banking' },
    { key: 'denial', title: 'Denial Script', badge: 'Loan Denial' },
    { key: 'top-up-denial', title: 'Top Up Denial Script', badge: 'Top Up Denial' },
    { key: 'credit-freeze-denial', title: 'Credit Freeze Denial', badge: 'Credit Freeze' },
    { key: 'states', title: 'States We Do Not Lend', badge: 'Eligibility' },
    { key: 'latency', title: 'Latency Script', badge: 'System Update' },
    { key: 'ghost', title: 'Ghost Script', badge: 'Audio / Dead Air' },
    { key: 'complaint', title: 'Customer Complaint Script', badge: 'Escalation' },
  ];

  // Local-only Personal Shift & Break Reminders (stores ONLY break times, zero customer data)
  const REMINDER_STORAGE_KEY = 'jp_workspace_shift_reminders_v1';
  const REMINDER_SLOTS = [
    { key: 'break1', label: 'Break 1', inputId: 'shift-rem-break1' },
    { key: 'lunch', label: 'Lunch', inputId: 'shift-rem-lunch' },
    { key: 'break2', label: 'Break 2', inputId: 'shift-rem-break2' },
    { key: 'clockout', label: 'Clock-Out', inputId: 'shift-rem-clockout' },
  ];
  const remMenuEl = $('shift-reminders-menu');
  const remTriggerBtn = $('topbar-reminders-btn');
  const remPopoverEl = $('shift-reminders-popover');
  const remCloseBtn = $('shift-reminders-close-btn');
  const remCustomizeBtn = $('shift-rem-customize-btn');
  const remCustomizePanel = $('shift-rem-customize-panel');
  const remOrbEl = $('shift-widget-orb');
  const remKickerEl = $('shift-widget-kicker');
  const remStatusText = $('shift-rem-status-text');
  const remWeekStrip = $('shift-week-strip');
  const remProgressCard = $('shift-rem-progress-card');
  const remMetricKicker = $('shift-rem-metric-kicker');
  const remLeftLabel = $('shift-rem-left-label');
  const remTotalSub = $('shift-rem-total-sub');
  const remPctLabel = $('shift-rem-pct-label');
  const remProgressFill = $('shift-rem-progress-fill');
  const remChipsEl = $('shift-rem-chips');
  const remEnabledEl = $('shift-rem-enabled');
  const remSoundEl = $('shift-rem-sound');
  const remToneSelect = $('shift-rem-tone');
  const remStartInput = $('shift-rem-start');
  const remNextPill = $('shift-rem-next-pill');
  const remTestBtn = $('shift-rem-test-btn');
  const remClearBtn = $('shift-rem-clear-btn');
  const remToastEl = $('shift-reminder-toast');
  const remToastTitle = $('shift-reminder-toast-title');
  const remToastSub = $('shift-reminder-toast-sub');
  const remSnoozeBtn = $('shift-reminder-snooze-btn');
  const remDismissBtn = $('shift-reminder-dismiss-btn');
  const remInputs = Object.create(null);
  for (const s of REMINDER_SLOTS) remInputs[s.key] = $(s.inputId);

  const WEEKDAYS_MON_FIRST = [
    { dow: 1, label: 'Mon' },
    { dow: 2, label: 'Tue' },
    { dow: 3, label: 'Wed' },
    { dow: 4, label: 'Thu' },
    { dow: 5, label: 'Fri' },
    { dow: 6, label: 'Sat' },
    { dow: 0, label: 'Sun' },
  ];

  function sanitizeDaysOff(raw) {
    if (!Array.isArray(raw)) return [0, 6];
    const clean = [...new Set(raw.map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))];
    return clean.sort((a, b) => a - b);
  }

  let polishBusy = false;
  let remindersPopoverOpen = false;
  let remindersCustomizeOpen = false;
  const ALLOWED_REM_TONES = new Set(['alarm', 'bell', 'chime']);
  let reminderSchedule = { enabled: false, sound: true, tone: 'alarm', daysOff: [0, 6], start: '', break1: '', lunch: '', break2: '', clockout: '' };
  const firedReminderKeys = new Set();
  let activeReminderToast = null;
  let snoozedReminder = null;

  function loadReminderSchedule() {
    try {
      const raw = globalThis.localStorage?.getItem?.(REMINDER_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return;
      reminderSchedule = {
        enabled: Boolean(parsed.enabled),
        sound: parsed.sound === undefined ? true : Boolean(parsed.sound),
        tone: ALLOWED_REM_TONES.has(String(parsed.tone || '')) ? String(parsed.tone) : 'alarm',
        daysOff: sanitizeDaysOff(parsed.daysOff),
        start: /^\d{2}:\d{2}$/.test(String(parsed.start || '')) ? String(parsed.start) : '',
        break1: /^\d{2}:\d{2}$/.test(String(parsed.break1 || '')) ? String(parsed.break1) : '',
        lunch: /^\d{2}:\d{2}$/.test(String(parsed.lunch || '')) ? String(parsed.lunch) : '',
        break2: /^\d{2}:\d{2}$/.test(String(parsed.break2 || '')) ? String(parsed.break2) : '',
        clockout: /^\d{2}:\d{2}$/.test(String(parsed.clockout || '')) ? String(parsed.clockout) : '',
      };
    } catch { }
  }

  function getShiftScheduleContext(sched = reminderSchedule, now = new Date()) {
    const startMin = parseMinutesOfDay(sched?.start);
    const endMin = parseMinutesOfDay(sched?.clockout);
    const rawSlots = REMINDER_SLOTS
      .map(s => ({ ...s, time: sched?.[s.key] || '', mins: parseMinutesOfDay(sched?.[s.key]) }))
      .filter(s => s.mins !== null);

    const isOvernight = Boolean(
      startMin !== null && (
        (endMin !== null && endMin <= startMin) ||
        rawSlots.some(s => s.mins < startMin)
      )
    );

    const nowMin = now.getHours() * 60 + now.getMinutes();
    let shiftAnchorDate = now;
    let nowOffsetMin = nowMin;

    if (isOvernight && startMin !== null) {
      const postMidnightMins = rawSlots.filter(s => s.mins < startMin).map(s => s.mins);
      if (endMin !== null && endMin <= startMin) postMidnightMins.push(endMin);
      const maxPostMidnightMin = postMidnightMins.length ? Math.max(...postMidnightMins) : 0;
      // Treat early-morning hours through 60 min past final post-midnight slot as the tail of yesterday's shift
      if (nowMin < startMin && nowMin <= maxPostMidnightMin + 60) {
        shiftAnchorDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12, 0, 0);
        nowOffsetMin = nowMin + 1440;
      }
    }

    const slots = rawSlots
      .map(s => ({
        ...s,
        shiftMins: (isOvernight && startMin !== null && s.mins < startMin) ? s.mins + 1440 : s.mins,
      }))
      .sort((a, b) => a.shiftMins - b.shiftMins);

    return {
      isOvernight,
      startMin,
      endMin,
      nowMin,
      nowOffsetMin,
      shiftAnchorDate,
      shiftDayKey: localDateStamp(shiftAnchorDate),
      slots,
    };
  }

  function isDayOff(now = new Date(), sched = reminderSchedule) {
    const offList = Array.isArray(sched?.daysOff) ? sched.daysOff : [];
    const ctx = getShiftScheduleContext(sched, now);
    return offList.includes(ctx.shiftAnchorDate.getDay());
  }

  function toggleDayOff(dow) {
    const n = Number(dow);
    if (!Number.isInteger(n) || n < 0 || n > 6) return;
    const set = new Set(sanitizeDaysOff(reminderSchedule.daysOff));
    if (set.has(n)) set.delete(n); else set.add(n);
    reminderSchedule.daysOff = [...set].sort((a, b) => a - b);
    saveReminderSchedule();
    syncReminderUI();
  }

  function setRemindersCustomizeOpen(open) {
    remindersCustomizeOpen = Boolean(open);
    if (remCustomizePanel) remCustomizePanel.hidden = !remindersCustomizeOpen;
    if (remCustomizeBtn) {
      remCustomizeBtn.setAttribute?.('aria-expanded', remindersCustomizeOpen ? 'true' : 'false');
    }
  }

  function playReminderChime(toneOverride = '') {
    if (!reminderSchedule.sound) return false;
    try {
      const AudioCtx = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (typeof AudioCtx !== 'function') return false;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        ctx.resume().catch(() => { });
      }
      const now = ctx.currentTime + 0.02;
      const tone = ALLOWED_REM_TONES.has(toneOverride) ? toneOverride : (reminderSchedule.tone || 'alarm');
      const playTone = (freq, startOffset, duration, { type = 'triangle', peak = 0.34 } = {}) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.0001, now + startOffset);
        gain.gain.linearRampToValueAtTime(peak, now + startOffset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.03);
      };

      if (tone === 'bell') {
        // Resonant bright desk bell (2 clear rings with upper harmonic)
        [0, 0.52].forEach(offset => {
          playTone(1046.5, offset, 0.48, { type: 'sine', peak: 0.34 });
          playTone(2093.0, offset, 0.34, { type: 'triangle', peak: 0.16 });
        });
        setTimeout(() => { try { ctx.close?.(); } catch { } }, 1400);
      } else if (tone === 'chime') {
        // Clear 3-note rising chime
        playTone(783.99, 0, 0.24, { type: 'sine', peak: 0.24 });
        playTone(987.77, 0.18, 0.26, { type: 'sine', peak: 0.26 });
        playTone(1318.51, 0.36, 0.42, { type: 'sine', peak: 0.28 });
        setTimeout(() => { try { ctx.close?.(); } catch { } }, 1200);
      } else {
        // Crisp noticeable 3-pulse alarm pattern (default)
        [0, 0.46, 0.92].forEach(pulse => {
          playTone(880, pulse, 0.14, { type: 'triangle', peak: 0.36 });
          playTone(1318.51, pulse + 0.15, 0.20, { type: 'triangle', peak: 0.38 });
          playTone(1760, pulse + 0.15, 0.16, { type: 'sine', peak: 0.16 });
        });
        setTimeout(() => { try { ctx.close?.(); } catch { } }, 1700);
      }
      return true;
    } catch {
      return false;
    }
  }

  function formatDurationCompact(totalMin) {
    const m = Math.max(0, Math.round(Number(totalMin) || 0));
    const hrs = Math.floor(m / 60);
    const mins = m % 60;
    if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
    if (hrs > 0) return `${hrs}h`;
    return `${mins}m`;
  }

  function getShiftCountdown(sched = reminderSchedule, now = new Date()) {
    const endMin = parseMinutesOfDay(sched?.clockout);
    if (endMin === null) return { configured: false, text: '', pct: null };
    const startMin = parseMinutesOfDay(sched?.start);
    const nowMin = now.getHours() * 60 + now.getMinutes();

    if (startMin !== null) {
      let totalSpan = endMin - startMin;
      if (totalSpan <= 0) totalSpan += 24 * 60; // overnight shift support
      let elapsed = nowMin - startMin;
      if (endMin <= startMin && nowMin < endMin) elapsed += 24 * 60;
      if (elapsed < 0) {
        const untilStart = -elapsed;
        return {
          configured: true,
          state: 'before',
          remainingMin: totalSpan,
          pct: 0,
          text: `Starts in ${formatDurationCompact(untilStart)}`,
        };
      }
      if (elapsed >= totalSpan) {
        return {
          configured: true,
          state: 'done',
          remainingMin: 0,
          pct: 100,
          text: 'Shift complete!',
        };
      }
      const remainingMin = totalSpan - elapsed;
      const pct = Math.min(100, Math.max(0, Math.round((elapsed / totalSpan) * 100)));
      return {
        configured: true,
        state: 'active',
        remainingMin,
        totalSpan,
        pct,
        bigText: formatDurationCompact(remainingMin),
        totalSub: `/ ${formatDurationCompact(totalSpan)}`,
        text: `${formatDurationCompact(remainingMin)} left in shift`,
      };
    }

    // Clock-out only (no Shift Start set)
    if (nowMin >= endMin) {
      return { configured: true, state: 'done', remainingMin: 0, pct: 100, bigText: 'Done', totalSub: '', text: 'Shift complete!' };
    }
    const remainingMin = endMin - nowMin;
    return {
      configured: true,
      state: 'active',
      remainingMin,
      pct: null,
      bigText: formatDurationCompact(remainingMin),
      totalSub: 'left',
      text: `${formatDurationCompact(remainingMin)} until Clock-Out`,
    };
  }

  function saveReminderSchedule({ syncCloud = true } = {}) {
    try {
      globalThis.localStorage?.setItem?.(REMINDER_STORAGE_KEY, JSON.stringify(reminderSchedule));
    } catch { }
    if (syncCloud) {
      globalThis.JPAuth?.saveWorkspacePrefs?.({
        shiftReminders: {
          ...reminderSchedule,
          daysOff: sanitizeDaysOff(reminderSchedule.daysOff),
        },
      });
    }
  }

  function hydrateReminderSchedule(cloudSched) {
    if (!cloudSched || typeof cloudSched !== 'object' || Array.isArray(cloudSched)) return;
    reminderSchedule = {
      enabled: Boolean(cloudSched.enabled),
      sound: cloudSched.sound === undefined ? true : Boolean(cloudSched.sound),
      tone: ALLOWED_REM_TONES.has(String(cloudSched.tone || '')) ? String(cloudSched.tone) : 'alarm',
      daysOff: sanitizeDaysOff(cloudSched.daysOff),
      start: /^\d{2}:\d{2}$/.test(String(cloudSched.start || '')) ? String(cloudSched.start) : '',
      break1: /^\d{2}:\d{2}$/.test(String(cloudSched.break1 || '')) ? String(cloudSched.break1) : '',
      lunch: /^\d{2}:\d{2}$/.test(String(cloudSched.lunch || '')) ? String(cloudSched.lunch) : '',
      break2: /^\d{2}:\d{2}$/.test(String(cloudSched.break2 || '')) ? String(cloudSched.break2) : '',
      clockout: /^\d{2}:\d{2}$/.test(String(cloudSched.clockout || '')) ? String(cloudSched.clockout) : '',
    };
    saveReminderSchedule({ syncCloud: false });
    syncReminderUI();
  }

  function formatClock12(hhmm) {
    const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ''));
    if (!m) return '';
    const h24 = Number(m[1]);
    const min = m[2];
    const ampm = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${h12}:${min} ${ampm}`;
  }

  function localDateStamp(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function parseMinutesOfDay(hhmm) {
    const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ''));
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return null;
    return h * 60 + min;
  }

  function getNextShiftReminder(sched = reminderSchedule, now = new Date()) {
    if (!sched || !sched.enabled) return { state: 'off', text: 'Off', pillText: 'Breaks' };
    const ctx = getShiftScheduleContext(sched, now);
    if (!ctx.slots.length) return { state: 'empty', text: 'No times set', pillText: 'Breaks' };
    const upcoming = ctx.slots.find(s => s.shiftMins >= ctx.nowOffsetMin);
    if (!upcoming) return { state: 'done', text: 'Done for today', pillText: 'Breaks' };
    const diff = upcoming.shiftMins - ctx.nowOffsetMin;
    if (diff === 0) return { state: 'due', slot: upcoming, text: `${upcoming.label} now`, pillText: `${upcoming.label} \u00b7 Now` };
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    const eta = hrs > 0 ? (mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`) : `${mins}m`;
    return { state: 'upcoming', slot: upcoming, diffMin: diff, text: `Next: ${upcoming.label} in ${eta}`, pillText: `${upcoming.label} \u00b7 ${eta}` };
  }

  function setRemindersPopoverOpen(open) {
    remindersPopoverOpen = Boolean(open);
    if (remPopoverEl) remPopoverEl.hidden = !remindersPopoverOpen;
    if (remTriggerBtn) {
      remTriggerBtn.setAttribute?.('aria-expanded', remindersPopoverOpen ? 'true' : 'false');
      remTriggerBtn.classList?.toggle?.('active', remindersPopoverOpen);
    }
    if (remindersPopoverOpen) syncReminderUI();
  }

  function renderWeekStrip(now = new Date()) {
    if (!remWeekStrip) return;
    const todayIdx = (now.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const offSet = new Set(sanitizeDaysOff(reminderSchedule.daysOff));
    remWeekStrip.innerHTML = WEEKDAYS_MON_FIRST.map((d, idx) => {
      const off = offSet.has(d.dow);
      const isToday = idx === todayIdx;
      const cls = ['shift-day-btn'];
      if (off) cls.push('is-off');
      else cls.push('is-work');
      if (isToday) cls.push('is-today');
      const symbol = off ? 'OFF' : (isToday ? '<span class="shift-day-live-dot"></span>' : '');
      const stateText = off ? 'Day Off (click to set Workday)' : 'Workday (click to set Day Off)';
      return `
        <button class="${cls.join(' ')}" type="button" data-shift-dow="${d.dow}" aria-pressed="${off ? 'true' : 'false'}" title="${d.label}: ${stateText}">
          <span class="shift-day-dot">${symbol}</span>
          <span class="shift-day-lbl">${d.label}</span>
        </button>`;
    }).join('');
  }

  function renderBreakChips(now = new Date(), nextSlotKey = '') {
    if (!remChipsEl) return;
    const ctx = getShiftScheduleContext(reminderSchedule, now);
    if (!ctx.slots.length) {
      remChipsEl.innerHTML = '';
      return;
    }
    remChipsEl.innerHTML = ctx.slots.map(s => {
      const isNext = s.key === nextSlotKey;
      const isPassed = !isNext && s.shiftMins < ctx.nowOffsetMin;
      const cls = ['shift-rem-chip'];
      if (isNext) cls.push('is-next');
      if (isPassed) cls.push('is-passed');
      return `<span class="${cls.join(' ')}">${escapeHtml(s.label)} ${escapeHtml(formatClock12(s.time))}</span>`;
    }).join('');
  }

  function syncReminderUI(now = new Date()) {
    if (remEnabledEl) remEnabledEl.checked = Boolean(reminderSchedule.enabled);
    if (remSoundEl) remSoundEl.checked = Boolean(reminderSchedule.sound);
    if (remToneSelect) {
      remToneSelect.value = reminderSchedule.tone || 'alarm';
      remToneSelect.disabled = !reminderSchedule.sound;
    }
    if (remStartInput && remStartInput.value !== reminderSchedule.start) {
      remStartInput.value = reminderSchedule.start;
    }
    for (const s of REMINDER_SLOTS) {
      if (remInputs[s.key] && remInputs[s.key].value !== reminderSchedule[s.key]) {
        remInputs[s.key].value = reminderSchedule[s.key];
      }
    }
    const dayOffNow = isDayOff(now, reminderSchedule);
    const next = getNextShiftReminder(reminderSchedule, now);
    const countdown = getShiftCountdown(reminderSchedule, now);
    const isActive = !dayOffNow && (next.state === 'upcoming' || next.state === 'due');

    renderWeekStrip(now);
    renderBreakChips(now, !dayOffNow && next.slot ? next.slot.key : '');

    if (remOrbEl) remOrbEl.classList?.toggle?.('is-dayoff', dayOffNow);
    if (remKickerEl) {
      const workDaysCount = 7 - sanitizeDaysOff(reminderSchedule.daysOff).length;
      remKickerEl.textContent = dayOffNow
        ? 'DAY OFF · REST DAY'
        : `ON SHIFT · ${workDaysCount}D WEEK`;
    }

    if (remNextPill) {
      remNextPill.textContent = dayOffNow ? 'Day Off' : (next.pillText || 'Breaks');
    }
    if (remTriggerBtn) {
      remTriggerBtn.classList?.toggle?.('is-active', isActive || (!dayOffNow && countdown.state === 'active'));
      const tipParts = dayOffNow ? ['Day Off (alarms muted)'] : [next.text];
      if (!dayOffNow && countdown.configured && countdown.text) tipParts.push(countdown.text);
      remTriggerBtn.setAttribute?.('title', `Shift & Break Reminders (${tipParts.join(' | ')})`);
    }
    if (remStatusText) {
      remStatusText.textContent = dayOffNow ? 'Enjoy your day off' : next.text;
      remStatusText.classList?.toggle?.('is-active', isActive);
    }

    if (remProgressCard) {
      remProgressCard.hidden = false;
      if (dayOffNow) {
        if (remMetricKicker) remMetricKicker.textContent = 'SCHEDULED REST';
        if (remLeftLabel) remLeftLabel.textContent = 'Day Off';
        if (remTotalSub) remTotalSub.textContent = 'alarms muted';
        if (remPctLabel) remPctLabel.textContent = 'OFF';
        if (remProgressFill?.style) remProgressFill.style.width = '100%';
      } else if (countdown.configured) {
        if (remMetricKicker) remMetricKicker.textContent = 'SHIFT REMAINING';
        if (remLeftLabel) remLeftLabel.textContent = countdown.bigText || countdown.text;
        if (remTotalSub) remTotalSub.textContent = countdown.totalSub || '';
        if (remPctLabel) remPctLabel.textContent = countdown.pct === null ? '' : `${countdown.pct}%`;
        if (remProgressFill?.style) {
          remProgressFill.style.width = `${countdown.pct === null ? 0 : countdown.pct}%`;
        }
      } else {
        if (remMetricKicker) remMetricKicker.textContent = 'SHIFT COUNTDOWN';
        if (remLeftLabel) remLeftLabel.textContent = 'Set shift';
        if (remTotalSub) remTotalSub.textContent = 'via sliders above';
        if (remPctLabel) remPctLabel.textContent = '0%';
        if (remProgressFill?.style) remProgressFill.style.width = '0%';
      }
    }
  }

  function maybeSendDesktopNotification(title, body) {
    try {
      if (typeof globalThis.Notification === 'function' && globalThis.Notification.permission === 'granted') {
        new globalThis.Notification(title, { body, silent: !reminderSchedule.sound });
      }
    } catch { }
  }

  function showReminderToast({ key, label, sub, playSound = true, desktopNotify = true }) {
    activeReminderToast = { key, label, sub };
    if (remToastTitle) remToastTitle.textContent = `${label} Reminder`;
    if (remToastSub) remToastSub.textContent = sub;
    if (remToastEl) remToastEl.hidden = false;
    if (playSound) playReminderChime();
    if (desktopNotify && key !== 'test') {
      maybeSendDesktopNotification(`JP Workspace: ${label} Reminder`, sub);
    }
  }

  function hideReminderToast() {
    activeReminderToast = null;
    if (remToastEl) remToastEl.hidden = true;
  }

  function checkDueShiftReminders(now = new Date()) {
    syncReminderUI(now);
    if (snoozedReminder && now.getTime() >= snoozedReminder.dueAt) {
      const dueSnooze = snoozedReminder;
      snoozedReminder = null;
      showReminderToast({
        key: dueSnooze.key,
        label: dueSnooze.label,
        sub: 'Snoozed 5-minute reminder is up.',
      });
      return dueSnooze.key;
    }
    if (!reminderSchedule.enabled || isDayOff(now, reminderSchedule)) return null;
    const ctx = getShiftScheduleContext(reminderSchedule, now);
    const dayKey = ctx.shiftDayKey;

    // 1) Check exact due reminders first
    for (const s of ctx.slots) {
      if (s.shiftMins === ctx.nowOffsetMin) {
        const stamp = `${dayKey}:${s.key}:${s.time}`;
        if (!firedReminderKeys.has(stamp)) {
          firedReminderKeys.add(stamp);
          showReminderToast({
            key: s.key,
            label: s.label,
            sub: `Scheduled for ${formatClock12(s.time)}`,
          });
          return s.key;
        }
      }
    }

    // 2) Gentle 5-minute pre-break heads-up nudge (quiet, no double full alarm)
    for (const s of ctx.slots) {
      if (s.shiftMins - ctx.nowOffsetMin === 5) {
        const preStamp = `pre5:${dayKey}:${s.key}:${s.time}`;
        if (!firedReminderKeys.has(preStamp)) {
          firedReminderKeys.add(preStamp);
          showReminderToast({
            key: `pre5:${s.key}`,
            label: `${s.label} in 5 min`,
            sub: `Heads-up: ${s.label} starts at ${formatClock12(s.time)}`,
            playSound: false,
            desktopNotify: true,
          });
          return `pre5:${s.key}`;
        }
      }
    }
    return null;
  }

  function getTotalCount() {
    let sum = 0;
    for (const b of TALLY_BUCKETS) sum += Number(counts[b.key] || 0);
    return sum;
  }

  function renderTally() {
    const total = getTotalCount();
    if (totalPill) totalPill.textContent = `${total} handled`;
    if (topbarBadge) {
      topbarBadge.textContent = String(total);
      topbarBadge.hidden = total <= 0;
    }
    if (!tallyGrid) return;
    tallyGrid.innerHTML = TALLY_BUCKETS.map(b => `
      <div class="shift-tally-item${b.wide ? ' is-wide' : ''}" role="listitem">
        <span class="shift-tally-label">${escapeHtml(b.label)}</span>
        <div class="shift-tally-controls">
          <button class="shift-tally-step" type="button" data-tally-key="${b.key}" data-tally-delta="-1" aria-label="Decrease ${escapeHtml(b.label)}">&minus;</button>
          <span class="shift-tally-val">${Number(counts[b.key] || 0)}</span>
          <button class="shift-tally-step" type="button" data-tally-key="${b.key}" data-tally-delta="1" aria-label="Increase ${escapeHtml(b.label)}">+</button>
        </div>
      </div>`).join('');
  }

  function syncPadUI() {
    const clean = String(padText || '');
    const words = clean.trim() ? clean.trim().split(/\s+/).length : 0;
    if (padMeta) padMeta.textContent = `${words} words \u00b7 ${clean.length} chars`;
    const hasText = clean.trim().length > 0;
    if (padPolishBtn) padPolishBtn.disabled = polishBusy || !hasText;
    if (padCopyBtn) padCopyBtn.disabled = !hasText;
    if (padWipeBtn) padWipeBtn.disabled = !hasText && !(polishedOutput && polishedOutput.value.trim());
  }

  function renderScratchpadCustomScripts() {
    const customApi = globalThis.JPWorkspaceCustomNotes;
    const allItems = Array.isArray(customApi?.getItems?.()) ? customApi.getItems() : [];
    const allFolders = Array.isArray(customApi?.getFolders?.()) ? customApi.getFolders() : [];
    const folderNameById = new Map(allFolders.map(f => [f.id, f.name]));

    if (customCountPill) {
      customCountPill.textContent = String(allItems.length);
    }
    if (!customListEl) return;

    const queryLower = String(customQuery || '').trim().toLowerCase();
    const filtered = allItems
      .filter(item => {
        if (customCatFilter !== 'all' && item.category !== customCatFilter) return false;
        if (!queryLower) return true;
        const hay = `${item.title || ''} ${item.category || ''} ${item.tag || ''} ${item.body || ''}`.toLowerCase();
        return hay.includes(queryLower);
      })
      .sort((a, b) => Number(Boolean(b?.pinned)) - Number(Boolean(a?.pinned)));

    if (!filtered.length) {
      const msg = allItems.length === 0
        ? 'No custom scripts or notes yet. Polish a note or create one in Custom Scripts & Notes.'
        : 'No custom scripts match your search or category filter.';
      customListEl.innerHTML = `<div class="shift-custom-empty">
        <p>${escapeHtml(msg)}</p>
        <button class="btn btn-sm btn-ghost" type="button" data-pad-custom-action="open-full">Open Custom Scripts &amp; Notes</button>
      </div>`;
      return;
    }

    customListEl.innerHTML = filtered.map(item => {
      const folderLabel = item.folderId ? folderNameById.get(item.folderId) : '';
      const rawBody = String(item.body || '').trim();
      const preview = rawBody.length > 140 ? `${rawBody.slice(0, 140).trimEnd()}...` : rawBody;
      return `
        <article class="shift-custom-item${item.pinned ? ' is-pinned' : ''}" role="listitem">
          <div class="shift-custom-item-head">
            <strong class="shift-custom-item-title">${escapeHtml(item.title || 'Untitled')}</strong>
            <div class="shift-custom-item-badges">
              ${item.pinned ? '<span class="shift-custom-pin">Pinned</span>' : ''}
              <span class="shift-custom-cat">${escapeHtml(item.category || 'Script')}</span>
            </div>
          </div>
          ${folderLabel || item.tag ? `<div class="shift-custom-item-meta">${folderLabel ? `<span>Folder: ${escapeHtml(folderLabel)}</span>` : ''}${item.tag ? `<span>#${escapeHtml(item.tag)}</span>` : ''}</div>` : ''}
          <p class="shift-custom-item-preview">${escapeHtml(preview)}</p>
          <div class="shift-custom-item-actions">
            <button class="btn btn-sm btn-ghost" type="button" data-pad-custom-action="copy" data-custom-id="${escapeHtml(item.id)}">Copy</button>
            <button class="btn btn-sm btn-primary" type="button" data-pad-custom-action="insert" data-custom-id="${escapeHtml(item.id)}">Use in Pad</button>
          </div>
        </article>`;
    }).join('');
  }

  function getCompanionScriptCatalog() {
    const dataMod = globalThis.JPPhoneScriptsData;
    if (dataMod && typeof dataMod.getAllScripts === 'function') {
      return dataMod.getAllScripts().map(s => ({
        key: s.id,
        title: s.ariaLabel || s.title,
        badge: s.badge || 'Script',
        script: s,
      }));
    }
    return FALLBACK_COMPANION_SCRIPTS.map(s => ({ ...s, script: null }));
  }

  function getActiveCompanionBrandInfo() {
    const brands = JPBrands.getBrandNames();
    const fromMain = globalThis.JPPhoneScripts?.getActiveBrand?.()?.brand || '';
    const candidate = activeCompanionBrand || fromMain || brands[0];
    const brand = brands.includes(candidate) ? candidate : brands[0];
    const phone = resolveBrandPhone(brand);
    return { brand, phone };
  }

  function mapNotePaymentTypeForScript(rawMethod) {
    const clean = String(rawMethod || '').trim();
    if (!clean) return '';
    const lower = clean.toLowerCase();
    if (lower === 'ach' || lower === 'bank account') return 'Bank Account';
    if (lower === 'debit' || lower === 'debit card') return 'Debit Card';
    if (lower === 'cc' || lower === 'cashier check' || lower === "cashier's check" || lower === 'cashiers check') {
      return "Cashier's Check";
    }
    if (lower === 'money order') return 'Money Order';
    return clean;
  }

  function getActiveEpicNoteSyncFields() {
    const out = Object.create(null);
    const todayFallback = typeof responseDate === 'function' && typeof localDateValue === 'function'
      ? responseDate(localDateValue())
      : '';
    if (todayFallback) out.todayDate = todayFallback;

    const noteId = typeof currentEpicNoteId !== 'undefined' ? String(currentEpicNoteId || '') : '';
    if (!noteId) return out;

    if (noteId === 'note-pay-in-full') {
      const req = typeof responseDate === 'function' ? responseDate($('note-reqdate')?.value) : '';
      const proc = typeof responseDate === 'function' ? responseDate($('note-procdate')?.value) : '';
      const amt = typeof responseAmount === 'function' ? responseAmount($('note-pifamount')?.value) : '';
      const method = mapNotePaymentTypeForScript($('note-paymethod')?.value);
      if (req) out.todayDate = req;
      if (proc) out.debitDate = proc;
      if (amt) out.paymentAmount = amt;
      if (method) out.paymentType = method;
    } else if (noteId === 'note-reschedule-payment' && typeof getTemplateValue === 'function') {
      const orig = typeof responseDate === 'function' ? responseDate(getTemplateValue(noteId, '(Insert Original Date MM/DD/YY)')) : '';
      const resched = typeof responseDate === 'function' ? responseDate(getTemplateValue(noteId, '(Insert Rescheduled Date MM/DD/YY)')) : '';
      const nextDue = typeof responseDate === 'function' ? responseDate(getTemplateValue(noteId, '(Insert Next Payment Date MM/DD/YY)')) : '';
      if (orig) out.originalDate = orig;
      if (resched) out.rescheduledDate = resched;
      if (nextDue) out.nextDueDate = nextDue;
    } else if (noteId === 'note-skip-payment' && typeof getTemplateValue === 'function') {
      const skipped = typeof responseDate === 'function' ? responseDate(getTemplateValue(noteId, '(Insert Date of Payment Requested to Skip MM/DD/YY)')) : '';
      const maturity = typeof responseDate === 'function' ? responseDate(getTemplateValue(noteId, '(Insert Final Payment Date MM/DD/YY)')) : '';
      const finalAmt = typeof responseAmount === 'function' ? responseAmount(getTemplateValue(noteId, '(Insert Total of Final Payment $XXX.XX)')) : '';
      if (skipped) out.skippedDate = skipped;
      if (maturity) out.maturityDate = maturity;
      if (finalAmt) out.finalPaymentAmount = finalAmt;
    }
    return out;
  }

  function applyCompanionBrandAutofill(html, opts = {}) {
    return JPPaymentUtils.interpolateCompanionHtml(html, { ...opts, escapeHtmlFn: escapeHtml });
  }

  function applyCompanionBrandAutofillText(text, opts = {}) {
    return JPPaymentUtils.interpolateCompanionText(text, opts);
  }

  function extractCompanionScriptPlainText(key) {
    const brandInfo = getActiveCompanionBrandInfo();
    const noteFields = getActiveEpicNoteSyncFields();
    const text = globalThis.JPPhoneScriptsData?.extractScriptPlainText?.(key) || '';
    if (text) {
      return applyCompanionBrandAutofillText(text, { ...brandInfo, noteFields, enabled: autoFillBrandInScript });
    }
    const entry = getCompanionScriptCatalog().find(item => item.key === key);
    return entry ? `${entry.title} script ready.` : '';
  }

  function renderCompanionBrandBar(brandName, { fromSubscription = false } = {}) {
    const brands = JPBrands.getBrandNames();
    if (!brands.length) return;

    const requested = brandName || phoneBrandState.get() || activeCompanionBrand || scriptBrandSelect?.value || brands[0];
    const chosen = brands.includes(requested) ? requested : brands[0];
    activeCompanionBrand = chosen;
    if (!fromSubscription && phoneBrandState.get() !== chosen) {
      phoneBrandState.set(chosen);
      return;
    }
    const phone = resolveBrandPhone(chosen);
    const info = typeof getBrandQuickRef === 'function' ? getBrandQuickRef(chosen) : null;

    if (scriptBrandSelect) {
      if (!scriptBrandSelect.options?.length && typeof scriptBrandSelect.innerHTML === 'string') {
        scriptBrandSelect.innerHTML = brands
          .map(b => `<option value="${escapeHtml(b)}">${escapeHtml(b)}</option>`)
          .join('');
      }
      scriptBrandSelect.value = chosen;
    }
    if (scriptBrandPhone) scriptBrandPhone.textContent = phone;
    if (scriptBrandDot && scriptBrandDot.style) {
      scriptBrandDot.style.background = info?.primaryColor || info?.color || 'var(--accent)';
    }
    if (scriptAutofillToggle) {
      scriptAutofillToggle.checked = autoFillBrandInScript;
    }
    if (drawerOpen && activeTab === 'scripts') {
      renderCompanionScript();
    }
  }

  function renderCompanionScript(scriptKeyOverride) {
    const catalog = getCompanionScriptCatalog();
    if (!catalog.length) return;

    const requested = scriptKeyOverride || activeCompanionScriptKey;
    const entry = catalog.find(item => item.key === requested) || catalog[0];
    activeCompanionScriptKey = entry.key;

    if (scriptSelect) {
      if (!scriptSelect.options?.length && typeof scriptSelect.innerHTML === 'string') {
        scriptSelect.innerHTML = catalog
          .map(item => `<option value="${escapeHtml(item.key)}">${escapeHtml(item.title)}</option>`)
          .join('');
      }
      scriptSelect.value = entry.key;
    }

    if (scriptBadgeEl) scriptBadgeEl.textContent = entry.badge || 'Script';
    if (scriptTitleEl) scriptTitleEl.textContent = entry.title || 'Call Script';

    if (scriptContextBox) {
      if (pairedNoteScript) {
        scriptContextBox.hidden = false;
        if (scriptContextText) {
          scriptContextText.textContent = `Paired with ${pairedNoteScript.noteTitle || pairedNoteScript.label}`;
        }
        if (scriptReturnPairedBtn) {
          const isViewingPaired = entry.key === pairedNoteScript.scriptKey;
          scriptReturnPairedBtn.hidden = isViewingPaired;
          if (!isViewingPaired) {
            scriptReturnPairedBtn.textContent = `Back to ${pairedNoteScript.label}`;
          }
        }
      } else {
        scriptContextBox.hidden = true;
      }
    }

    let filledCount = 0;
    let jumpBtnCfg = null;
    const scriptRecord = entry.script || globalThis.JPPhoneScriptsData?.getScript?.(entry.key) || null;
    if (scriptRecord && Array.isArray(scriptRecord.jumpLinks) && scriptRecord.jumpLinks.length) {
      const firstJump = scriptRecord.jumpLinks[0];
      if (firstJump?.scriptId) {
        jumpBtnCfg = { key: firstJump.scriptId, label: firstJump.label || 'Related Script' };
      }
    }
    if (scriptBodyEl) {
      if (scriptRecord && globalThis.JPPhoneScriptsData) {
        const html = globalThis.JPPhoneScriptsData.renderScriptBodyHtml(scriptRecord)
          + globalThis.JPPhoneScriptsData.renderScriptExtrasHtml(scriptRecord);
        const filled = applyCompanionBrandAutofill(html, {
          ...getActiveCompanionBrandInfo(),
          noteFields: getActiveEpicNoteSyncFields(),
          enabled: autoFillBrandInScript,
        });
        filledCount = filled.replacedCount;
        scriptBodyEl.innerHTML = filled.html;
      } else {
        scriptBodyEl.innerHTML = `<p>Verbatim <strong>${escapeHtml(entry.title)}</strong> reference loaded.</p>`;
      }
    }

    if (scriptJumpBtn) {
      if (jumpBtnCfg) {
        scriptJumpBtn.hidden = false;
        scriptJumpBtn.dataset.jumpScript = jumpBtnCfg.key;
        scriptJumpBtn.textContent = jumpBtnCfg.label;
      } else {
        scriptJumpBtn.hidden = true;
        delete scriptJumpBtn.dataset.jumpScript;
      }
    }

    if (scriptAutofillToggle) {
      scriptAutofillToggle.checked = autoFillBrandInScript;
    }
    if (scriptAutofillStatus) {
      if (!autoFillBrandInScript) {
        scriptAutofillStatus.textContent = 'Off';
        scriptAutofillStatus.classList?.remove?.('is-active');
      } else if (filledCount > 0) {
        scriptAutofillStatus.textContent = `Synced (${filledCount})`;
        scriptAutofillStatus.classList?.add?.('is-active');
      } else {
        scriptAutofillStatus.textContent = 'No synced fields';
        scriptAutofillStatus.classList?.remove?.('is-active');
      }
    }
  }

  function syncActiveNoteFields() {
    if (drawerOpen && activeTab === 'scripts') {
      renderCompanionScript();
    }
  }

  function setPairedNoteScript(pair, meta = {}) {
    if (pair && pair.scriptKey) {
      pairedNoteScript = {
        scriptKey: pair.scriptKey,
        label: pair.label || pair.scriptKey,
        noteId: meta.noteId || '',
        noteTitle: meta.noteTitle || '',
      };
      activeCompanionScriptKey = pairedNoteScript.scriptKey;
    } else {
      pairedNoteScript = null;
    }

    const hasPaired = Boolean(pairedNoteScript);
    if (topbarScriptDot) topbarScriptDot.hidden = !hasPaired;
    if (scriptsMatchDot) scriptsMatchDot.hidden = !hasPaired;
    if (triggerBtn) {
      triggerBtn.classList?.toggle?.('has-paired-script', hasPaired);
      const padKey = globalThis.JPHotkeys?.getGlobalShortcut?.('toggle-scratchpad') || 'Alt+S';
      triggerBtn.setAttribute?.(
        'title',
        hasPaired
          ? `Call Companion \u00b7 ${pairedNoteScript.label} script ready (${padKey})`
          : `Open Call Companion: Pad, Call Scripts & Custom Scripts (${padKey})`
      );
    }

    if (drawerOpen && activeTab === 'scripts') {
      renderCompanionBrandBar();
      renderCompanionScript();
    }
  }

  function setDrawerTab(nextTab, { skipFocus = false } = {}) {
    activeTab = nextTab === 'custom' ? 'custom' : (nextTab === 'scripts' ? 'scripts' : 'pad');
    const isPad = activeTab === 'pad';
    const isScripts = activeTab === 'scripts';
    const isCustom = activeTab === 'custom';

    if (tabPadBtn) {
      tabPadBtn.classList?.toggle?.('active', isPad);
      tabPadBtn.setAttribute?.('aria-selected', isPad ? 'true' : 'false');
    }
    if (tabScriptsBtn) {
      tabScriptsBtn.classList?.toggle?.('active', isScripts);
      tabScriptsBtn.setAttribute?.('aria-selected', isScripts ? 'true' : 'false');
    }
    if (tabCustomBtn) {
      tabCustomBtn.classList?.toggle?.('active', isCustom);
      tabCustomBtn.setAttribute?.('aria-selected', isCustom ? 'true' : 'false');
    }
    if (panelPad) panelPad.hidden = !isPad;
    if (panelScripts) panelScripts.hidden = !isScripts;
    if (panelCustom) panelCustom.hidden = !isCustom;

    if (isScripts) {
      renderCompanionBrandBar();
      renderCompanionScript();
      if (!skipFocus) scriptSelect?.focus?.();
    } else if (isCustom) {
      renderScratchpadCustomScripts();
      if (!skipFocus) customSearchInput?.focus?.();
    } else if (!skipFocus) {
      padInput?.focus?.();
    }
  }

  function openScript(scriptKey, meta = {}) {
    if (meta?.noteId && scriptKey && (!pairedNoteScript || pairedNoteScript.noteId !== meta.noteId || pairedNoteScript.scriptKey !== scriptKey)) {
      const entry = getCompanionScriptCatalog().find(item => item.key === scriptKey);
      setPairedNoteScript({ scriptKey, label: entry?.title || scriptKey }, meta);
    }
    if (scriptKey) activeCompanionScriptKey = scriptKey;
    setDrawerTab('scripts', { skipFocus: true });
    setDrawerOpen(true);
  }

  function populateSaveFolders() {
    if (!polishedSaveFolder) return;
    const prev = String(polishedSaveFolder.value || '');
    const folders = globalThis.JPWorkspaceCustomNotes?.getFolders?.() || [];
    const options = [{ id: '', label: 'Unfiled' }, ...folders.map(f => ({ id: f.id, label: f.name || 'Folder' }))];
    polishedSaveFolder.innerHTML = options
      .map(opt => `<option value="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</option>`)
      .join('');
    polishedSaveFolder.value = options.some(o => o.id === prev) ? prev : '';
  }

  function openSavePolishedForm() {
    const rawBody = String(polishedOutput?.value || '').trim();
    if (!rawBody) return false;
    populateSaveFolders();
    if (polishedSaveTitle && !String(polishedSaveTitle.value || '').trim()) {
      const words = rawBody.replace(/\s+/g, ' ').split(' ').slice(0, 6).join(' ');
      polishedSaveTitle.value = words.length > 54 ? words.slice(0, 54).trimEnd() : words;
    }
    if (polishedSaveCategory && !polishedSaveCategory.value) {
      polishedSaveCategory.value = 'Script';
    }
    if (polishedSavePanel) {
      polishedSavePanel.hidden = false;
      polishedSavePanel.scrollIntoView?.({ block: 'nearest' });
    }
    polishedSaveTitle?.focus?.();
    return true;
  }

  function savePolishedToCustom({ title, category, folderId } = {}) {
    const rawBody = String(polishedOutput?.value || '').trim();
    if (!rawBody) return null;
    const redaction = typeof globalThis.JPRedactPii === 'function'
      ? globalThis.JPRedactPii(rawBody)
      : { clean: rawBody, maskedCount: 0 };
    const safeBody = String(redaction?.clean || rawBody).trim();
    const resolvedTitle = String(title ?? polishedSaveTitle?.value ?? '').trim() || 'Polished Note';
    const resolvedCategory = String(category ?? polishedSaveCategory?.value ?? 'Script').trim() || 'Script';
    const resolvedFolderId = String(folderId ?? polishedSaveFolder?.value ?? '').trim() || null;

    const created = globalThis.JPWorkspaceCustomNotes?.addItem?.({
      title: resolvedTitle.slice(0, 80),
      category: resolvedCategory,
      folderId: resolvedFolderId,
      tag: 'Polished',
      body: safeBody,
    });
    if (!created) return null;

    if (polishedSavePanel) polishedSavePanel.hidden = true;
    if (polishedSaveTitle) polishedSaveTitle.value = '';
    renderScratchpadCustomScripts();
    if (polishedSaveBtn) {
      polishedSaveBtn.textContent = 'Saved!';
      setTimeout(() => { if (polishedSaveBtn) polishedSaveBtn.textContent = 'Save to Custom'; }, 1400);
    }
    if (typeof showEpicLoanToast === 'function') {
      const maskedCount = Number(redaction?.maskedCount || 0);
      showEpicLoanToast(
        maskedCount > 0
          ? `Saved to Custom Scripts & Notes (${maskedCount} sensitive item${maskedCount === 1 ? '' : 's'} masked).`
          : 'Saved to Custom Scripts & Notes!'
      );
    }
    return created;
  }

  function setDrawerOpen(open) {
    drawerOpen = Boolean(open);
    if (drawerEl) drawerEl.hidden = !drawerOpen;
    if (triggerBtn) {
      triggerBtn.setAttribute?.('aria-expanded', drawerOpen ? 'true' : 'false');
      triggerBtn.classList?.toggle?.('active', drawerOpen);
    }
    if (drawerOpen) {
      renderTally();
      syncPadUI();
      syncReminderUI();
      renderScratchpadCustomScripts();
      if (activeTab === 'scripts') {
        renderCompanionBrandBar();
        renderCompanionScript();
        scriptSelect?.focus?.();
      } else if (activeTab === 'custom') {
        customSearchInput?.focus?.();
      } else {
        padInput?.focus?.();
      }
    }
  }

  function adjustCount(key, delta, { auto = false } = {}) {
    if (!Object.prototype.hasOwnProperty.call(counts, key)) return;
    if (auto) {
      const now = Date.now();
      const prev = recentAutoStamp.get(key) || 0;
      if (now - prev < 8000) return;
      recentAutoStamp.set(key, now);
    }
    counts[key] = Math.max(0, Number(counts[key] || 0) + Number(delta || 0));
    renderTally();
  }

  function mapToolToBucket(toolKey) {
    const k = String(toolKey || '').toLowerCase();
    if (k === 'pay-off' || k === 'pending-pif') return 'payoff';
    if (k === 'pif-quote') return 'pif-quote';
    if (k === 'skip-payment') return 'skip';
    if (k === 'reschedule-payment') return 'reschedule';
    if (k === 'loan-transfer' || k === 'loan-origination' || k === 'top-up') return 'transfer';
    if (k === 'rescind' || k === 'ach-reinstatement') return 'rescind';
    if (k === 'chat-formatter' || k === 'take-payment' || k === 'follow-up' || k === 'five9-mini-note') return 'other';
    return '';
  }

  function mapNoteToBucket(noteId) {
    const id = String(noteId || '').toLowerCase();
    if (!id) return '';
    if (id.includes('pay-in-full')) return 'payoff';
    if (id.includes('pif-quote')) return 'pif-quote';
    if (id.includes('skip-payment')) return 'skip';
    if (id.includes('reschedule')) return 'reschedule';
    if (id.includes('transfer') || id.includes('origination') || id.includes('top-up')) return 'transfer';
    if (id.includes('rescind') || id.includes('ach')) return 'rescind';
    return 'other';
  }

  function buildRecapText() {
    const total = getTotalCount();
    const parts = TALLY_BUCKETS
      .filter(b => Number(counts[b.key] || 0) > 0)
      .map(b => `${b.label}: ${counts[b.key]}`);
    if (!parts.length) return 'Shift Recap: 0 handled';
    return `Shift Recap: ${total} handled | ${parts.join(', ')}`;
  }

  function wipeScratchpad() {
    padText = '';
    if (padInput) padInput.value = '';
    if (polishedOutput) polishedOutput.value = '';
    if (polishedBox) polishedBox.hidden = true;
    if (polishedSavePanel) polishedSavePanel.hidden = true;
    if (polishedSaveTitle) polishedSaveTitle.value = '';
    syncPadUI();
  }

  function resetTally() {
    for (const b of TALLY_BUCKETS) counts[b.key] = 0;
    recentAutoStamp.clear();
    renderTally();
  }

  function clearAll() {
    wipeScratchpad();
    resetTally();
    hideReminderToast();
    setRemindersPopoverOpen(false);
    setDrawerOpen(false);
  }

  async function polishScratchpadIntoNote() {
    const raw = String(padText || '').trim();
    if (!raw || polishBusy) return null;
    const safeNotes = typeof globalThis.JPRedactPii === 'function'
      ? globalThis.JPRedactPii(raw).clean
      : raw;
    polishBusy = true;
    syncPadUI();
    if (padPolishBtn) {
      padPolishBtn.textContent = 'Polishing...';
      padPolishBtn.setAttribute?.('aria-busy', 'true');
    }
    try {
      const { ok, data } = await JPApiClient.apiRequest('/api/ai-assist', {
        method: 'POST',
        body: { action: 'scratchpad-note', text: safeNotes },
      });
      if (ok && data.note) {
        if (polishedOutput) polishedOutput.value = data.note;
        if (polishedBox) polishedBox.hidden = false;
        globalThis.JPUsage?.trackCopy('scratchpad-epic-note', data.note);
        return data.note;
      }
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(data.error || 'Sign in to polish scratchpad notes with AI.');
      }
      return null;
    } catch {
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast('Network error while polishing scratchpad note.');
      }
      return null;
    } finally {
      polishBusy = false;
      if (padPolishBtn) {
        padPolishBtn.innerHTML = '<svg class="shift-polish-sparkle" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.5l1.4 3.6 3.6 1.4-3.6 1.4L8 11.5 6.6 7.9 3 6.5l3.6-1.4z"/><path d="M12.6 10.4l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z"/></svg><span>Polish into Note</span>';
        padPolishBtn.removeAttribute?.('aria-busy');
      }
      syncPadUI();
    }
  }

  triggerBtn?.addEventListener('click', () => setDrawerOpen(!drawerOpen));
  closeBtn?.addEventListener('click', () => setDrawerOpen(false));

  tallyGrid?.addEventListener('click', e => {
    const btn = e.target?.closest?.('[data-tally-key]');
    if (!btn) return;
    const key = btn.dataset?.tallyKey || btn.getAttribute?.('data-tally-key') || '';
    const delta = Number(btn.dataset?.tallyDelta || btn.getAttribute?.('data-tally-delta') || 0);
    if (key && delta) adjustCount(key, delta);
  });

  copyRecapBtn?.addEventListener('click', async () => {
    const recap = buildRecapText();
    try { await navigator.clipboard.writeText(recap); } catch { }
    copyRecapBtn.textContent = 'Copied!';
    setTimeout(() => { if (copyRecapBtn) copyRecapBtn.textContent = 'Copy Recap'; }, 1300);
  });

  resetTallyBtn?.addEventListener('click', () => {
    resetTally();
  });

  padInput?.addEventListener('input', () => {
    padText = String(padInput.value || '');
    syncPadUI();
  });

  padPolishBtn?.addEventListener('click', () => {
    polishScratchpadIntoNote();
  });

  padCopyBtn?.addEventListener('click', async () => {
    const val = String(padText || '').trim();
    if (!val) return;
    try { await navigator.clipboard.writeText(val); } catch { }
    padCopyBtn.textContent = 'Copied!';
    setTimeout(() => { if (padCopyBtn) padCopyBtn.textContent = 'Copy Pad'; }, 1300);
  });

  padWipeBtn?.addEventListener('click', () => {
    wipeScratchpad();
    padInput?.focus?.();
  });

  polishedCopyBtn?.addEventListener('click', async () => {
    const val = String(polishedOutput?.value || '').trim();
    if (!val) return;
    try { await navigator.clipboard.writeText(val); } catch { }
    globalThis.JPUsage?.trackCopy('scratchpad-epic-note', val);
    polishedCopyBtn.textContent = 'Copied!';
    setTimeout(() => { if (polishedCopyBtn) polishedCopyBtn.textContent = 'Copy Note'; }, 1300);
  });

  polishedCloseBtn?.addEventListener('click', () => {
    if (polishedSavePanel) polishedSavePanel.hidden = true;
    if (polishedBox) polishedBox.hidden = true;
  });

  polishedSaveBtn?.addEventListener('click', () => {
    if (polishedSavePanel && !polishedSavePanel.hidden) {
      polishedSavePanel.hidden = true;
    } else {
      openSavePolishedForm();
    }
  });

  polishedSaveCancelBtn?.addEventListener('click', () => {
    if (polishedSavePanel) polishedSavePanel.hidden = true;
  });

  polishedSaveConfirmBtn?.addEventListener('click', () => {
    savePolishedToCustom();
  });

  tabPadBtn?.addEventListener('click', () => setDrawerTab('pad'));
  tabScriptsBtn?.addEventListener('click', () => setDrawerTab('scripts'));
  tabCustomBtn?.addEventListener('click', () => setDrawerTab('custom'));

  scriptSelect?.addEventListener('change', () => {
    renderCompanionScript(scriptSelect.value);
  });

  scriptReturnPairedBtn?.addEventListener('click', () => {
    if (pairedNoteScript?.scriptKey) {
      renderCompanionScript(pairedNoteScript.scriptKey);
    }
  });

  scriptJumpBtn?.addEventListener('click', () => {
    const targetKey = scriptJumpBtn.dataset?.jumpScript || scriptJumpBtn.getAttribute?.('data-jump-script') || '';
    if (targetKey) renderCompanionScript(targetKey);
  });

  function setAutoFillBrand(enabled) {
    autoFillBrandInScript = Boolean(enabled);
    try {
      globalThis.localStorage?.setItem?.(COMPANION_AUTOFILL_KEY, autoFillBrandInScript ? 'true' : 'false');
    } catch { }
    if (scriptAutofillToggle) scriptAutofillToggle.checked = autoFillBrandInScript;
    if (drawerOpen && activeTab === 'scripts') {
      renderCompanionScript();
    } else if (scriptAutofillStatus) {
      scriptAutofillStatus.textContent = autoFillBrandInScript ? 'Auto-filled' : 'Off';
      scriptAutofillStatus.classList?.toggle?.('is-active', autoFillBrandInScript);
    }
  }

  scriptBrandSelect?.addEventListener('change', () => {
    const brandName = String(scriptBrandSelect.value || '').trim();
    if (!brandName) return;
    phoneBrandState.set(brandName);
    renderCompanionScript();
  });

  phoneBrandState.subscribe(resolved => {
    renderCompanionBrandBar(resolved.name, { fromSubscription: true });
  });
  renderCompanionBrandBar(phoneBrandState.get(), { fromSubscription: true });

  scriptAutofillToggle?.addEventListener('change', () => {
    setAutoFillBrand(Boolean(scriptAutofillToggle.checked));
  });

  scriptBrandCopyBtn?.addEventListener('click', async () => {
    const phone = String(scriptBrandPhone?.textContent || '').trim();
    if (!phone) return;
    try { await navigator.clipboard.writeText(phone); } catch { }
    scriptBrandCopyBtn.textContent = 'Copied!';
    setTimeout(() => { if (scriptBrandCopyBtn) scriptBrandCopyBtn.textContent = 'Copy #'; }, 1300);
  });

  scriptCopyBtn?.addEventListener('click', async () => {
    const text = extractCompanionScriptPlainText(activeCompanionScriptKey);
    if (!text) return;
    try { await navigator.clipboard.writeText(text); } catch { }
    globalThis.JPUsage?.trackCopy?.('companion-script', text);
    scriptCopyBtn.textContent = 'Copied!';
    setTimeout(() => { if (scriptCopyBtn) scriptCopyBtn.textContent = 'Copy Script'; }, 1300);
  });

  scriptOpenFullBtn?.addEventListener('click', () => {
    const targetKey = activeCompanionScriptKey;
    setDrawerOpen(false);
    routeTo('phone', 'scripts');
    if (globalThis.JPPhoneScripts && targetKey) {
      globalThis.JPPhoneScripts.setCategory?.('all');
      globalThis.JPPhoneScripts.setSearch?.('');
      globalThis.JPPhoneScripts.selectScript?.(targetKey);
    }
  });

  scriptBodyEl?.addEventListener('click', e => {
    const jumpBtn = e.target?.closest?.('[data-jump-script]');
    if (jumpBtn) {
      const targetKey = jumpBtn.dataset?.jumpScript || jumpBtn.getAttribute?.('data-jump-script') || '';
      if (targetKey) renderCompanionScript(targetKey);
      return;
    }
    const p = e.target?.closest?.('p');
    if (!p) return;
    const wasActive = p.classList?.contains?.('is-reading-line');
    scriptBodyEl.querySelectorAll?.('p.is-reading-line')?.forEach?.(el => {
      el.classList?.remove?.('is-reading-line');
    });
    if (!wasActive) p.classList?.add?.('is-reading-line');
  });

  customSearchInput?.addEventListener('input', e => {
    customQuery = String(e.target?.value || '');
    renderScratchpadCustomScripts();
  });

  customCatChips?.addEventListener('click', e => {
    const chip = e.target?.closest?.('[data-pad-custom-cat]');
    if (!chip) return;
    customCatFilter = String(chip.dataset?.padCustomCat || chip.getAttribute?.('data-pad-custom-cat') || 'all');
    customCatChips.querySelectorAll?.('[data-pad-custom-cat]')?.forEach?.(btn => {
      btn.classList?.toggle?.('active', btn === chip);
    });
    renderScratchpadCustomScripts();
  });

  function openFullCustomScripts() {
    setDrawerOpen(false);
    const desk = globalThis.JPWorkspaceRouter?.getCurrentDesk?.() || 'phone';
    globalThis.JPWorkspaceRouter?.routeTo?.(desk, 'custom-notes');
  }

  customOpenFullBtn?.addEventListener('click', openFullCustomScripts);

  customListEl?.addEventListener('click', async e => {
    const btn = e.target?.closest?.('[data-pad-custom-action]');
    if (!btn) return;
    const action = btn.dataset?.padCustomAction || btn.getAttribute?.('data-pad-custom-action') || '';
    if (action === 'open-full') {
      openFullCustomScripts();
      return;
    }
    const id = btn.dataset?.customId || btn.getAttribute?.('data-custom-id') || '';
    const item = (globalThis.JPWorkspaceCustomNotes?.getItems?.() || []).find(x => x.id === id);
    if (!item) return;

    if (action === 'copy') {
      try { await navigator.clipboard.writeText(item.body); } catch { }
      globalThis.JPUsage?.trackCopy('custom-scripts-drawer', item.body);
      btn.textContent = 'Copied!';
      setTimeout(() => { btn.textContent = 'Copy'; }, 1300);
      return;
    }

    if (action === 'insert') {
      const existing = String(padText || '').trim();
      padText = existing ? `${existing}\n\n${item.body}` : String(item.body || '');
      if (padInput) padInput.value = padText;
      syncPadUI();
      setDrawerTab('pad');
      if (typeof showEpicLoanToast === 'function') {
        showEpicLoanToast(`Inserted "${item.title}" into Shift Scratchpad.`);
      }
    }
  });

  remEnabledEl?.addEventListener('change', () => {
    reminderSchedule.enabled = Boolean(remEnabledEl.checked);
    if (reminderSchedule.enabled && typeof globalThis.Notification === 'function' && globalThis.Notification.permission === 'default') {
      try { globalThis.Notification.requestPermission?.().catch?.(() => { }); } catch { }
    }
    saveReminderSchedule();
    syncReminderUI();
  });

  remSoundEl?.addEventListener('change', () => {
    reminderSchedule.sound = Boolean(remSoundEl.checked);
    saveReminderSchedule();
    syncReminderUI();
    if (reminderSchedule.sound) playReminderChime();
  });

  remToneSelect?.addEventListener('change', () => {
    const picked = String(remToneSelect.value || 'alarm');
    reminderSchedule.tone = ALLOWED_REM_TONES.has(picked) ? picked : 'alarm';
    saveReminderSchedule();
    if (reminderSchedule.sound) playReminderChime(reminderSchedule.tone);
  });

  remStartInput?.addEventListener('change', () => {
    const val = String(remStartInput.value || '').trim();
    reminderSchedule.start = /^\d{2}:\d{2}$/.test(val) ? val : '';
    saveReminderSchedule();
    syncReminderUI();
  });

  for (const s of REMINDER_SLOTS) {
    remInputs[s.key]?.addEventListener('change', () => {
      const val = String(remInputs[s.key].value || '').trim();
      reminderSchedule[s.key] = /^\d{2}:\d{2}$/.test(val) ? val : '';
      if (reminderSchedule[s.key] && !reminderSchedule.enabled) {
        reminderSchedule.enabled = true;
      }
      saveReminderSchedule();
      syncReminderUI();
    });
  }

  remTestBtn?.addEventListener('click', () => {
    showReminderToast({
      key: 'test',
      label: 'Break 1',
      sub: reminderSchedule.sound
        ? 'Reminder preview with soft chime.'
        : 'Quiet reminder preview (sound muted).',
    });
  });

  remClearBtn?.addEventListener('click', () => {
    reminderSchedule = { enabled: false, sound: reminderSchedule.sound, tone: reminderSchedule.tone, daysOff: [0, 6], start: '', break1: '', lunch: '', break2: '', clockout: '' };
    snoozedReminder = null;
    firedReminderKeys.clear();
    saveReminderSchedule();
    hideReminderToast();
    syncReminderUI();
  });

  remCustomizeBtn?.addEventListener('click', () => {
    setRemindersCustomizeOpen(!remindersCustomizeOpen);
  });

  remWeekStrip?.addEventListener('click', e => {
    const btn = e.target?.closest?.('[data-shift-dow]');
    if (!btn) return;
    const dow = btn.dataset?.shiftDow ?? btn.getAttribute?.('data-shift-dow');
    if (dow !== null && dow !== undefined && dow !== '') toggleDayOff(Number(dow));
  });

  remSnoozeBtn?.addEventListener('click', () => {
    if (activeReminderToast) {
      snoozedReminder = {
        key: activeReminderToast.key,
        label: activeReminderToast.label,
        dueAt: Date.now() + 5 * 60 * 1000,
      };
    }
    hideReminderToast();
  });

  remDismissBtn?.addEventListener('click', () => {
    hideReminderToast();
  });

  remTriggerBtn?.addEventListener('click', e => {
    e?.stopPropagation?.();
    setRemindersPopoverOpen(!remindersPopoverOpen);
  });

  remCloseBtn?.addEventListener('click', () => {
    setRemindersPopoverOpen(false);
  });

  function isClickTargetInEl(el, target, path) {
    if (!el || !target) return false;
    if (Array.isArray(path) && path.includes(el)) return true;
    return target === el || (typeof el.contains === 'function' && el.contains(target));
  }

  let pointerStartedInsideDrawer = false;

  if (typeof document !== 'undefined') {
    document.addEventListener('mousedown', e => {
      if (!drawerOpen) {
        pointerStartedInsideDrawer = false;
        return;
      }
      const path = typeof e.composedPath === 'function' ? e.composedPath() : null;
      pointerStartedInsideDrawer = isClickTargetInEl(drawerEl, e.target, path);
    });
    document.addEventListener('click', e => {
      if (remindersPopoverOpen) {
        if (!remMenuEl || typeof remMenuEl.contains !== 'function' || !remMenuEl.contains(e.target)) {
          setRemindersPopoverOpen(false);
        }
      }
      if (drawerOpen) {
        const wasDragFromInside = pointerStartedInsideDrawer;
        pointerStartedInsideDrawer = false;
        if (!wasDragFromInside) {
          const path = typeof e.composedPath === 'function' ? e.composedPath() : null;
          const noteScriptBtn = $('note-open-script-btn');
          const insideDrawer = isClickTargetInEl(drawerEl, e.target, path);
          const onTrigger = isClickTargetInEl(triggerBtn, e.target, path);
          const onNoteScriptBtn = isClickTargetInEl(noteScriptBtn, e.target, path);
          const detachedInside = Boolean(e.target && e.target.isConnected === false && !path);
          if (!insideDrawer && !onTrigger && !onNoteScriptBtn && !detachedInside) {
            setDrawerOpen(false);
          }
        }
      }
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (remindersPopoverOpen) setRemindersPopoverOpen(false);
        if (drawerOpen) setDrawerOpen(false);
      }
    });
  }

  loadReminderSchedule();
  renderTally();
  syncPadUI();
  syncReminderUI();
  renderScratchpadCustomScripts();

  if (typeof setInterval === 'function' && (remNextPill || remToastEl)) {
    const remTimer = setInterval(() => {
      if (reminderSchedule.enabled || snoozedReminder) {
        checkDueShiftReminders(new Date());
      }
    }, 15000);
    if (typeof remTimer?.unref === 'function') remTimer.unref();
  }

  globalThis.JPShiftScratchpad = {
    open: () => setDrawerOpen(true),
    close: () => setDrawerOpen(false),
    toggle: () => setDrawerOpen(!drawerOpen),
    openReminders: () => setRemindersPopoverOpen(true),
    closeReminders: () => setRemindersPopoverOpen(false),
    toggleReminders: () => setRemindersPopoverOpen(!remindersPopoverOpen),
    recordToolAction: toolKey => {
      const bucket = mapToolToBucket(toolKey);
      if (bucket) adjustCount(bucket, 1, { auto: true });
    },
    recordNoteAction: noteId => {
      const bucket = mapNoteToBucket(noteId);
      if (bucket) adjustCount(bucket, 1, { auto: true });
    },
    getCounts: () => ({ ...counts }),
    buildRecapText,
    polishScratchpadIntoNote,
    wipeScratchpad,
    resetTally,
    clearAll,
    setTab: setDrawerTab,
    openScript,
    setPairedNoteScript,
    syncBrand: renderCompanionBrandBar,
    syncActiveNoteFields,
    setAutoFillBrand,
    getAutoFillBrand: () => autoFillBrandInScript,
    getActiveTab: () => activeTab,
    getActiveScriptKey: () => activeCompanionScriptKey,
    getPairedNoteScript: () => (pairedNoteScript ? { ...pairedNoteScript } : null),
    refreshCustomScripts: renderScratchpadCustomScripts,
    openSavePolishedForm,
    savePolishedToCustom,
    getReminderSchedule: () => ({ ...reminderSchedule }),
    setReminderSchedule: next => {
      if (!next || typeof next !== 'object') return;
      reminderSchedule = {
        enabled: Boolean(next.enabled),
        sound: next.sound === undefined ? reminderSchedule.sound : Boolean(next.sound),
        tone: ALLOWED_REM_TONES.has(String(next.tone || '')) ? String(next.tone) : (reminderSchedule.tone || 'alarm'),
        daysOff: next.daysOff === undefined ? sanitizeDaysOff(reminderSchedule.daysOff) : sanitizeDaysOff(next.daysOff),
        start: /^\d{2}:\d{2}$/.test(String(next.start || '')) ? String(next.start) : '',
        break1: /^\d{2}:\d{2}$/.test(String(next.break1 || '')) ? String(next.break1) : '',
        lunch: /^\d{2}:\d{2}$/.test(String(next.lunch || '')) ? String(next.lunch) : '',
        break2: /^\d{2}:\d{2}$/.test(String(next.break2 || '')) ? String(next.break2) : '',
        clockout: /^\d{2}:\d{2}$/.test(String(next.clockout || '')) ? String(next.clockout) : '',
      };
      saveReminderSchedule();
      syncReminderUI();
    },
    toggleDayOff,
    hydrateReminders: hydrateReminderSchedule,
    isDayOff: now => isDayOff(now, reminderSchedule),
    getNextShiftReminder: now => getNextShiftReminder(reminderSchedule, now),
    getShiftCountdown: now => getShiftCountdown(reminderSchedule, now),
    playReminderChime,
    checkDueShiftReminders,
  };
})();


// --- UNIFIED HOTKEY DIRECTORY & CUSTOMIZABLE SHORTCUT MANAGER (Ctrl+/) ---
(() => {
  const GLOBAL_HOTKEYS_STORAGE_KEY = 'jp-workspace.global-hotkeys.v1';
  const VALID_HOTKEY_RE = /^(?:(?:Ctrl\+Alt|Ctrl\+Shift|Alt\+Shift|Alt)\+[A-Z0-9]|F(?:2|4|6|7|8|9|10))$/;

  const GLOBAL_ACTIONS = [
    { id: 'open-command-palette', cat: 'global', title: 'Command Palette', desc: 'Search all tools, FAQs, brands, and templates', defaultKey: 'Ctrl+K', fixed: true },
    { id: 'open-hotkeys', cat: 'global', title: 'Hotkey Directory', desc: 'View and customize all workspace shortcuts', defaultKey: 'Ctrl+/', fixed: true },
    { id: 'copy-active-output', cat: 'global', title: 'Copy Output / Run Grammar', desc: 'Copy active notation/script or polish Grammar draft', defaultKey: 'Ctrl+Enter', fixed: true },
    { id: 'toggle-scratchpad', cat: 'global', title: 'Call Companion (Shift Scratchpad & Scripts)', desc: 'Open or close the Call Companion drawer (Pad, Scripts, Custom)', defaultKey: 'Alt+S', fixed: false },
    { id: 'toggle-reminders', cat: 'global', title: 'Shift Clock & Break Reminders', desc: 'Open or close your shift countdown and breaks widget', defaultKey: 'Alt+B', fixed: false },
    { id: 'switch-desk', cat: 'global', title: 'Switch Desk (Phone / Chat)', desc: 'Toggle quickly between Phone Desk and Chat Desk', defaultKey: 'Alt+D', fixed: false },
    { id: 'toggle-theme', cat: 'global', title: 'Toggle Dark / Light Mode', desc: 'Switch between Night Mode and Day Mode', defaultKey: 'Alt+T', fixed: false },
    { id: 'chat-quickfill', cat: 'chat', title: 'Chat Desk Quick-Fill', desc: 'Fill customer details once across all Chat Desk scripts', defaultKey: 'Alt+Q', fixed: false },
    { id: 'jump-phone-notes', cat: 'navigation', title: 'Phone Desk: EPIC Notes', desc: 'Jump straight to EPIC Note templates', defaultKey: 'Alt+Shift+N', fixed: false },
    { id: 'jump-phone-scripts', cat: 'navigation', title: 'Phone Desk: Call Scripts', desc: 'Jump straight to Quick-Read Call Scripts', defaultKey: 'Alt+Shift+S', fixed: false },
    { id: 'jump-five9-worksheet', cat: 'navigation', title: 'Phone Desk: Five9 Worksheet', desc: 'Jump straight to the Five9 Call Worksheet', defaultKey: 'Alt+Shift+W', fixed: false },
    { id: 'jump-chat-formatter', cat: 'navigation', title: 'Chat Desk: Five9 Formatter', desc: 'Jump straight to the Five9 Chat Formatter', defaultKey: 'Alt+Shift+F', fixed: false },
    { id: 'jump-grammar', cat: 'navigation', title: 'Grammar & Writing Studio', desc: 'Jump straight to the AI Grammar & Tone workbench', defaultKey: 'Alt+Shift+G', fixed: false },
    { id: 'jump-bank-lookup', cat: 'navigation', title: 'Bank Routing Lookup', desc: 'Jump straight to ABA / FedACH Bank Lookup', defaultKey: 'Alt+Shift+B', fixed: false },
  ];

  const EDITABLE_ACTION_IDS = new Set(GLOBAL_ACTIONS.filter(a => !a.fixed).map(a => a.id));

  function normalizeGlobalHotkeys(rawMap) {
    const clean = {};
    const used = new Set();
    if (rawMap && typeof rawMap === 'object' && !Array.isArray(rawMap)) {
      for (const [rawId, rawCombo] of Object.entries(rawMap)) {
        const id = String(rawId || '').trim();
        const combo = typeof rawCombo === 'string' ? rawCombo.trim() : '';
        if (!EDITABLE_ACTION_IDS.has(id) || !VALID_HOTKEY_RE.test(combo)) continue;
        if (used.has(combo)) continue;
        used.add(combo);
        clean[id] = combo;
      }
    }
    return clean;
  }

  function readStoredGlobalHotkeys() {
    try {
      const raw = globalThis.localStorage?.getItem?.(GLOBAL_HOTKEYS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  let customGlobalHotkeys = normalizeGlobalHotkeys(readStoredGlobalHotkeys());
  let activeCategory = 'all';
  let searchQuery = '';
  let recordingTarget = null; // { kind: 'global' | 'chat-script', id: string, title: string }

  const modalEl = $('hotkey-directory-modal');
  const backdropEl = $('hotkey-directory-backdrop');
  const closeBtn = $('hotkey-dir-close');
  const doneBtn = $('hotkey-dir-done');
  const resetAllBtn = $('hotkey-dir-reset-all');
  const searchInput = $('hotkey-dir-search');
  const tabsWrap = $('hotkey-dir-tabs');
  const statusEl = $('hotkey-dir-status');
  const listEl = $('hotkey-dir-list');
  const statusbarBtn = $('statusbar-hotkeys-btn');
  const accountBtn = $('topbar-hotkeys-btn');

  function getGlobalShortcut(actionId) {
    const action = GLOBAL_ACTIONS.find(a => a.id === actionId);
    if (!action) return '';
    if (action.fixed) return action.defaultKey;
    return customGlobalHotkeys[actionId] || action.defaultKey;
  }

  function syncHotkeyHints() {
    const padKey = getGlobalShortcut('toggle-scratchpad') || 'Alt+S';
    const remKey = getGlobalShortcut('toggle-reminders') || 'Alt+B';
    const padBtn = $('topbar-scratchpad-btn');
    if (padBtn) {
      const paired = globalThis.JPShiftScratchpad?.getPairedNoteScript?.();
      padBtn.setAttribute?.(
        'title',
        paired
          ? `Call Companion \u00b7 ${paired.label} script ready (${padKey})`
          : `Open Call Companion: Pad, Call Scripts & Custom Scripts (${padKey})`
      );
    }
    const padSub = document?.querySelector?.('#shift-scratchpad-drawer .shift-pad-sub kbd');
    if (padSub) padSub.textContent = padKey;
    const remBtn = $('topbar-reminders-btn');
    if (remBtn && !remBtn.getAttribute?.('title')?.includes(remKey)) {
      const curTitle = remBtn.getAttribute?.('title') || 'Personal Shift & Break Reminders';
      remBtn.setAttribute?.('title', `${curTitle.replace(/\s*\[[^\]]+\]$/, '')} [${remKey}]`);
    }
  }

  function saveGlobalHotkeys(nextMap, { syncCloud = true } = {}) {
    customGlobalHotkeys = normalizeGlobalHotkeys(nextMap);
    try {
      globalThis.localStorage?.setItem?.(GLOBAL_HOTKEYS_STORAGE_KEY, JSON.stringify(customGlobalHotkeys));
    } catch { }
    syncHotkeyHints();
    renderHotkeyDirectory();
    if (syncCloud) {
      globalThis.JPAuth?.saveWorkspacePrefs?.({ globalHotkeys: { ...customGlobalHotkeys } });
    }
    return { ...customGlobalHotkeys };
  }

  function setStatus(message = '', { isError = false } = {}) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.hidden = !message;
    statusEl.classList?.toggle?.('is-error', Boolean(isError));
  }

  function buildUnifiedItems() {
    const items = GLOBAL_ACTIONS.map(a => ({
      kind: 'global',
      id: a.id,
      cat: a.cat,
      title: a.title,
      desc: a.desc,
      key: getGlobalShortcut(a.id),
      defaultKey: a.defaultKey,
      isCustom: !a.fixed && Boolean(customGlobalHotkeys[a.id]) && customGlobalHotkeys[a.id] !== a.defaultKey,
      fixed: Boolean(a.fixed),
    }));

    if (typeof getOrderedChatScripts === 'function' && typeof getChatScriptHotkeyLabel === 'function') {
      const ordered = getOrderedChatScripts();
      ordered.forEach((script, idx) => {
        const defaultSlotKey = typeof getDefaultChatScriptSlotHotkey === 'function'
          ? getDefaultChatScriptSlotHotkey(idx)
          : (idx < 10 ? `Alt+${idx === 9 ? 0 : idx + 1}` : '');
        const activeKey = getChatScriptHotkeyLabel(script.id) || defaultSlotKey || 'Unassigned';
        const isCustom = Boolean(chatScriptHotkeys && chatScriptHotkeys[script.id]);
        items.push({
          kind: 'chat-script',
          id: script.id,
          cat: 'chat',
          title: `Chat Script: ${script.shortLabel || script.label || script.id}`,
          desc: `Open ${script.label || script.shortLabel} on Chat Desk`,
          key: activeKey,
          defaultKey: defaultSlotKey || 'Unassigned',
          isCustom,
          fixed: false,
        });
      });
    }
    return items;
  }

  function renderHotkeyDirectory() {
    if (!listEl) return;
    const allItems = buildUnifiedItems();
    const q = String(searchQuery || '').trim().toLowerCase();
    const filtered = allItems.filter(item => {
      if (activeCategory !== 'all' && item.cat !== activeCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q)
      );
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div class="hotkey-dir-empty">No matching shortcuts found. Try another keyword or switch tabs.</div>';
      return;
    }

    const GROUP_LABELS = {
      global: 'Global & Workspace',
      chat: 'Chat Desk & Scripts',
      navigation: 'Phone Desk & Quick Jump',
    };
    const groupOrder = ['global', 'chat', 'navigation'];
    const htmlParts = [];

    for (const catKey of groupOrder) {
      const groupItems = filtered.filter(it => it.cat === catKey);
      if (!groupItems.length) continue;
      htmlParts.push(`<div class="hotkey-dir-group-hdr">${escapeHtml(GROUP_LABELS[catKey])}</div>`);
      for (const item of groupItems) {
        const isRec = Boolean(recordingTarget && recordingTarget.kind === item.kind && recordingTarget.id === item.id);
        const keyControl = item.fixed
          ? `<span class="hotkey-dir-fixed-pill" title="Reserved built-in shortcut">${escapeHtml(item.key)}</span>`
          : `<button class="hotkey-dir-key-btn${item.isCustom ? ' is-custom' : ''}${isRec ? ' is-recording' : ''}" type="button" data-hk-kind="${item.kind}" data-hk-id="${escapeHtml(item.id)}" aria-pressed="${isRec ? 'true' : 'false'}" title="Click to record a new shortcut for ${escapeHtml(item.title)}">${isRec ? 'Press keys...' : escapeHtml(item.key)}</button>` +
            (item.isCustom
              ? `<button class="btn btn-sm btn-ghost hotkey-dir-reset-btn" type="button" data-hk-reset-kind="${item.kind}" data-hk-reset-id="${escapeHtml(item.id)}" title="Restore default (${escapeHtml(item.defaultKey)})">Reset</button>`
              : '');
        htmlParts.push(`
          <div class="hotkey-dir-row${isRec ? ' is-recording' : ''}" role="listitem">
            <div class="hotkey-dir-row-info">
              <span class="hotkey-dir-row-title">${escapeHtml(item.title)}</span>
              <span class="hotkey-dir-row-desc">${escapeHtml(item.desc)}</span>
            </div>
            <div class="hotkey-dir-row-controls">${keyControl}</div>
          </div>`);
      }
    }

    listEl.innerHTML = htmlParts.join('');
  }

  function setGlobalHotkey(actionId, rawCombo) {
    const combo = String(rawCombo || '').trim();
    if (!EDITABLE_ACTION_IDS.has(actionId) || !VALID_HOTKEY_RE.test(combo)) return '';
    // Block colliding with fixed global shortcuts or another action's active un-customized default shortcut
    const blockingDefault = GLOBAL_ACTIONS.find(a =>
      a.id !== actionId &&
      (a.fixed ? a.defaultKey === combo : (!customGlobalHotkeys[a.id] && a.defaultKey === combo))
    );
    if (blockingDefault) return '';

    const next = { ...customGlobalHotkeys };
    let clearedNote = '';
    for (const [id, existing] of Object.entries(next)) {
      if (existing === combo && id !== actionId) {
        delete next[id];
        const prevAct = GLOBAL_ACTIONS.find(a => a.id === id);
        if (prevAct) clearedNote = ` (reassigned from ${prevAct.title})`;
      }
    }
    // Also clear any colliding custom Chat Desk script hotkey
    if (chatScriptHotkeys && typeof clearChatScriptCustomHotkey === 'function') {
      for (const [sid, sCombo] of Object.entries(chatScriptHotkeys)) {
        if (sCombo === combo) {
          clearChatScriptCustomHotkey(sid);
          clearedNote = ` (reassigned from Chat script)`;
        }
      }
    }
    const action = GLOBAL_ACTIONS.find(a => a.id === actionId);
    if (action && combo === action.defaultKey) {
      delete next[actionId];
    } else {
      next[actionId] = combo;
    }
    saveGlobalHotkeys(next);
    return `${combo}${clearedNote}`;
  }

  function resetGlobalHotkey(actionId) {
    if (!Object.prototype.hasOwnProperty.call(customGlobalHotkeys, actionId)) return false;
    const next = { ...customGlobalHotkeys };
    delete next[actionId];
    saveGlobalHotkeys(next);
    return true;
  }

  function resetAllHotkeys() {
    recordingTarget = null;
    saveGlobalHotkeys({});
    if (typeof saveChatScriptHotkeys === 'function') {
      saveChatScriptHotkeys({});
    }
    setStatus('All global and Chat Desk shortcuts restored to defaults.');
    renderHotkeyDirectory();
  }

  function openModal() {
    if (!modalEl) return;
    recordingTarget = null;
    setStatus('');
    modalEl.hidden = false;
    renderHotkeyDirectory();
    searchInput?.focus?.();
  }

  function closeModal() {
    if (!modalEl) return;
    recordingTarget = null;
    setStatus('');
    modalEl.hidden = true;
  }

  function runGlobalAction(actionId) {
    switch (actionId) {
      case 'toggle-scratchpad':
        globalThis.JPShiftScratchpad?.toggle?.();
        return true;
      case 'toggle-reminders':
        globalThis.JPShiftScratchpad?.toggleReminders?.();
        return true;
      case 'switch-desk':
        routeTo(currentDesk === 'phone' ? 'chat' : 'phone', currentDesk === 'phone' ? 'payoff' : 'notes');
        return true;
      case 'toggle-theme':
        $('theme-toggle')?.click?.();
        return true;
      case 'chat-quickfill':
        if (currentSection === 'payoff' || currentSection === 'quote') {
          if ($('chat-quickfill-modal') && !$('chat-quickfill-modal').hidden) closeChatQuickFillModal();
          else openChatQuickFillModal();
          return true;
        }
        return false;
      case 'jump-phone-notes':
        routeTo('phone', 'notes');
        return true;
      case 'jump-phone-scripts':
        routeTo('phone', 'scripts');
        return true;
      case 'jump-five9-worksheet':
        routeTo('phone', 'worksheet');
        return true;
      case 'jump-chat-formatter':
        routeTo('chat', 'formatter');
        return true;
      case 'jump-grammar':
        routeTo(currentDesk, 'grammar');
        return true;
      case 'jump-bank-lookup':
        routeTo(currentDesk, 'bank');
        return true;
      default:
        return false;
    }
  }

  function formatEditableCombo(e) {
    if (!e || e.metaKey) return '';
    const rawKey = String(e.key || '');
    if (['Alt', 'AltGraph', 'Control', 'Shift', 'Meta', 'OS', 'Dead', 'Unidentified'].includes(rawKey)) return '';
    let keyToken = '';
    const code = String(e.code || '');
    const codeAlpha = /^Key([A-Z])$/.exec(code);
    const codeDigit = /^Digit([0-9])$/.exec(code);
    const codeFn = /^F(2|4|6|7|8|9|10)$/.exec(code);
    if (codeAlpha) keyToken = codeAlpha[1];
    else if (codeDigit) keyToken = codeDigit[1];
    else if (codeFn) keyToken = `F${codeFn[1]}`;
    else if (/^[a-zA-Z0-9]$/.test(rawKey)) keyToken = rawKey.toUpperCase();
    else if (/^F(?:2|4|6|7|8|9|10)$/i.test(rawKey)) keyToken = rawKey.toUpperCase();
    if (!keyToken) return '';

    const ctrl = Boolean(e.ctrlKey);
    const alt = Boolean(e.altKey);
    const shift = Boolean(e.shiftKey);
    let combo = '';
    if (/^F(?:2|4|6|7|8|9|10)$/.test(keyToken)) {
      if (ctrl || alt || shift) return '';
      combo = keyToken;
    } else {
      let prefix = '';
      if (ctrl && alt && !shift) prefix = 'Ctrl+Alt';
      else if (ctrl && shift && !alt) prefix = 'Ctrl+Shift';
      else if (alt && shift && !ctrl) prefix = 'Alt+Shift';
      else if (alt && !ctrl && !shift) prefix = 'Alt';
      else return '';
      combo = `${prefix}+${keyToken}`;
    }
    return VALID_HOTKEY_RE.test(combo) ? combo : '';
  }

  function handleKeydown(e) {
    const isModalOpen = Boolean(modalEl && !modalEl.hidden);
    if (isModalOpen && recordingTarget) {
      const rawKey = String(e.key || '');
      if (['Alt', 'AltGraph', 'Control', 'Shift', 'Meta', 'OS'].includes(rawKey)) return true;
      e.preventDefault();
      e.stopPropagation?.();
      if (rawKey === 'Escape') {
        recordingTarget = null;
        setStatus('Shortcut recording canceled.');
        renderHotkeyDirectory();
        return true;
      }
      if ((rawKey === 'Backspace' || rawKey === 'Delete') && !e.altKey && !e.ctrlKey && !e.shiftKey && !e.metaKey) {
        const target = recordingTarget;
        recordingTarget = null;
        if (target.kind === 'global') resetGlobalHotkey(target.id);
        else if (typeof clearChatScriptCustomHotkey === 'function') clearChatScriptCustomHotkey(target.id);
        setStatus(`Restored default shortcut for ${target.title}.`);
        renderHotkeyDirectory();
        return true;
      }
      const combo = formatEditableCombo(e);
      if (!combo) {
        setStatus('Use Alt+Key, Alt+Shift+Key, Ctrl+Shift+Key, Ctrl+Alt+Key, or F2/F4/F6-F10.', { isError: true });
        return true;
      }
      const target = recordingTarget;
      recordingTarget = null;
      if (target.kind === 'global') {
        const result = setGlobalHotkey(target.id, combo);
        setStatus(result ? `Assigned ${result} to ${target.title}.` : 'That shortcut is not allowed.', { isError: !result });
      } else if (typeof setChatScriptCustomHotkey === 'function') {
        // Clear any colliding custom global key before assigning to Chat Desk script
        for (const [gid, gCombo] of Object.entries(customGlobalHotkeys)) {
          if (gCombo === combo) resetGlobalHotkey(gid);
        }
        const assigned = setChatScriptCustomHotkey(target.id, combo);
        setStatus(assigned ? `Assigned ${assigned} to ${target.title}.` : 'That shortcut is reserved on Chat Desk (try another combo).', { isError: !assigned });
        renderHotkeyDirectory();
      }
      return true;
    }

    if (isModalOpen && e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return true;
    }

    if (isModalOpen) return false;

    const pressed = formatEditableCombo(e);
    if (!pressed) return false;

    // Match against all editable global & quick-jump actions (custom overrides default)
    for (const action of GLOBAL_ACTIONS) {
      if (action.fixed) continue;
      if (getGlobalShortcut(action.id) === pressed) {
        if (runGlobalAction(action.id)) {
          e.preventDefault();
          return true;
        }
      }
    }
    return false;
  }

  statusbarBtn?.addEventListener('click', () => openModal());
  accountBtn?.addEventListener('click', () => {
    const pop = $('topbar-account-popover');
    if (pop) pop.hidden = true;
    $('topbar-account-btn')?.setAttribute?.('aria-expanded', 'false');
    openModal();
  });
  closeBtn?.addEventListener('click', () => closeModal());
  doneBtn?.addEventListener('click', () => closeModal());
  backdropEl?.addEventListener('click', () => closeModal());
  resetAllBtn?.addEventListener('click', () => resetAllHotkeys());

  searchInput?.addEventListener('input', () => {
    searchQuery = String(searchInput.value || '');
    renderHotkeyDirectory();
  });

  tabsWrap?.addEventListener('click', e => {
    const tab = e.target?.closest?.('[data-hk-cat]');
    if (!tab) return;
    activeCategory = tab.dataset?.hkCat || tab.getAttribute?.('data-hk-cat') || 'all';
    tabsWrap.querySelectorAll?.('[data-hk-cat]')?.forEach(t => {
      const on = (t.dataset?.hkCat || t.getAttribute?.('data-hk-cat')) === activeCategory;
      t.classList?.toggle?.('active', on);
      t.setAttribute?.('aria-selected', on ? 'true' : 'false');
    });
    renderHotkeyDirectory();
  });

  listEl?.addEventListener('click', e => {
    const resetBtn = e.target?.closest?.('[data-hk-reset-id]');
    if (resetBtn) {
      const kind = resetBtn.dataset?.hkResetKind || resetBtn.getAttribute?.('data-hk-reset-kind');
      const id = resetBtn.dataset?.hkResetId || resetBtn.getAttribute?.('data-hk-reset-id');
      recordingTarget = null;
      if (kind === 'global') resetGlobalHotkey(id);
      else if (typeof clearChatScriptCustomHotkey === 'function') clearChatScriptCustomHotkey(id);
      setStatus('Shortcut restored to default.');
      renderHotkeyDirectory();
      return;
    }

    const keyBtn = e.target?.closest?.('[data-hk-id]');
    if (!keyBtn) return;
    const kind = keyBtn.dataset?.hkKind || keyBtn.getAttribute?.('data-hk-kind');
    const id = keyBtn.dataset?.hkId || keyBtn.getAttribute?.('data-hk-id');
    if (recordingTarget && recordingTarget.kind === kind && recordingTarget.id === id) {
      recordingTarget = null;
      setStatus('');
    } else {
      const item = buildUnifiedItems().find(it => it.kind === kind && it.id === id);
      recordingTarget = { kind, id, title: item?.title || id };
      setStatus(`Recording shortcut for ${recordingTarget.title}... Press new combo, Backspace to reset, or Esc to cancel.`);
    }
    renderHotkeyDirectory();
  });

  syncHotkeyHints();

  globalThis.JPHotkeyDirectory = {
    open: openModal,
    close: closeModal,
    toggle: () => (modalEl && !modalEl.hidden ? closeModal() : openModal()),
    getShortcut: getGlobalShortcut,
    hasCustomKey: actionId => Boolean(customGlobalHotkeys[actionId]),
    setGlobalHotkey,
    resetGlobalHotkey,
    resetAllHotkeys,
    getAllBindings: buildUnifiedItems,
    hydrateFromCloud: map => saveGlobalHotkeys(map, { syncCloud: false }),
    handleKeydown,
  };
})();


// --- US ADDRESS GUIDE (USPS STREET, UNIT & DIRECTION ABBREVIATIONS) ---
(() => {
  const USPS_ADDRESS_ITEMS = Object.freeze([
    // Street Suffixes (34)
    { abbr: 'Aly', full: 'Alley', cat: 'suffix' },
    { abbr: 'Ave', full: 'Avenue', cat: 'suffix' },
    { abbr: 'Blvd', full: 'Boulevard', cat: 'suffix' },
    { abbr: 'Br', full: 'Branch', cat: 'suffix' },
    { abbr: 'Byp', full: 'Bypass', cat: 'suffix' },
    { abbr: 'Cir', full: 'Circle', cat: 'suffix' },
    { abbr: 'Ct', full: 'Court', cat: 'suffix' },
    { abbr: 'Cv', full: 'Cove', cat: 'suffix' },
    { abbr: 'Dr', full: 'Drive', cat: 'suffix' },
    { abbr: 'Expy', full: 'Expressway', cat: 'suffix' },
    { abbr: 'Fwy', full: 'Freeway', cat: 'suffix' },
    { abbr: 'Gln', full: 'Glen', cat: 'suffix' },
    { abbr: 'Grv', full: 'Grove', cat: 'suffix' },
    { abbr: 'Hbr', full: 'Harbor', cat: 'suffix' },
    { abbr: 'Hts', full: 'Heights', cat: 'suffix' },
    { abbr: 'Hwy', full: 'Highway', cat: 'suffix' },
    { abbr: 'Ln', full: 'Lane', cat: 'suffix' },
    { abbr: 'Loop', full: 'Loop', cat: 'suffix' },
    { abbr: 'Mnr', full: 'Manor', cat: 'suffix' },
    { abbr: 'Pass', full: 'Pass', cat: 'suffix' },
    { abbr: 'Path', full: 'Path', cat: 'suffix' },
    { abbr: 'Pkwy', full: 'Parkway', cat: 'suffix' },
    { abbr: 'Pl', full: 'Place', cat: 'suffix' },
    { abbr: 'Plz', full: 'Plaza', cat: 'suffix' },
    { abbr: 'Pt', full: 'Point', cat: 'suffix' },
    { abbr: 'Rd', full: 'Road', cat: 'suffix' },
    { abbr: 'Rdg', full: 'Ridge', cat: 'suffix' },
    { abbr: 'Run', full: 'Run', cat: 'suffix' },
    { abbr: 'Sq', full: 'Square', cat: 'suffix' },
    { abbr: 'St', full: 'Street', cat: 'suffix' },
    { abbr: 'Ter', full: 'Terrace', cat: 'suffix' },
    { abbr: 'Tpke', full: 'Turnpike', cat: 'suffix' },
    { abbr: 'Trl', full: 'Trail', cat: 'suffix' },
    { abbr: 'Vlg', full: 'Village', cat: 'suffix' },
    { abbr: 'Vly', full: 'Valley', cat: 'suffix' },
    { abbr: 'Vw', full: 'View', cat: 'suffix' },
    { abbr: 'Way', full: 'Way', cat: 'suffix' },
    { abbr: 'Wds', full: 'Woods', cat: 'suffix' },
    { abbr: 'Xing', full: 'Crossing', cat: 'suffix' },
    { abbr: 'Cres', full: 'Crescent', cat: 'suffix' },
    { abbr: 'Crk', full: 'Creek', cat: 'suffix' },
    { abbr: 'Est', full: 'Estate', cat: 'suffix' },
    { abbr: 'Hl', full: 'Hill', cat: 'suffix' },
    { abbr: 'Holw', full: 'Hollow', cat: 'suffix' },
    { abbr: 'Jct', full: 'Junction', cat: 'suffix' },
    { abbr: 'Lndg', full: 'Landing', cat: 'suffix' },
    { abbr: 'Mdw', full: 'Meadow', cat: 'suffix' },
    { abbr: 'Mtn', full: 'Mountain', cat: 'suffix' },
    { abbr: 'Pike', full: 'Pike', cat: 'suffix' },
    { abbr: 'Smt', full: 'Summit', cat: 'suffix' },
    { abbr: 'Spgs', full: 'Springs', cat: 'suffix' },
    { abbr: 'Sta', full: 'Station', cat: 'suffix' },
    // Units & Secondary Designators (15)
    { abbr: 'Apt', full: 'Apartment', cat: 'unit' },
    { abbr: 'Bldg', full: 'Building', cat: 'unit' },
    { abbr: 'Bsmt', full: 'Basement', cat: 'unit' },
    { abbr: 'Dept', full: 'Department', cat: 'unit' },
    { abbr: 'Fl', full: 'Floor', cat: 'unit' },
    { abbr: 'Frnt', full: 'Front', cat: 'unit' },
    { abbr: 'Lot', full: 'Lot', cat: 'unit' },
    { abbr: 'Ofc', full: 'Office', cat: 'unit' },
    { abbr: 'Ph', full: 'Penthouse', cat: 'unit' },
    { abbr: 'PO Box', full: 'Post Office Box', cat: 'unit' },
    { abbr: 'Rm', full: 'Room', cat: 'unit' },
    { abbr: 'Spc', full: 'Space', cat: 'unit' },
    { abbr: 'Ste', full: 'Suite', cat: 'unit' },
    { abbr: 'Trlr', full: 'Trailer', cat: 'unit' },
    { abbr: 'Unit', full: 'Unit', cat: 'unit' },
    // Cardinal Directions (8)
    { abbr: 'N', full: 'North', cat: 'direction' },
    { abbr: 'S', full: 'South', cat: 'direction' },
    { abbr: 'E', full: 'East', cat: 'direction' },
    { abbr: 'W', full: 'West', cat: 'direction' },
    { abbr: 'NE', full: 'Northeast', cat: 'direction' },
    { abbr: 'NW', full: 'Northwest', cat: 'direction' },
    { abbr: 'SE', full: 'Southeast', cat: 'direction' },
    { abbr: 'SW', full: 'Southwest', cat: 'direction' },
  ]);

  const CAT_LABELS = { suffix: 'Street', unit: 'Unit', direction: 'Direction' };
  const ABBR_MAP = new Map(USPS_ADDRESS_ITEMS.map(item => [item.abbr.toLowerCase(), item]));

  const inputEl = $('address-guide-input');
  const clearBtn = $('address-guide-clear-btn');
  const decoderEl = $('address-guide-decoder');
  const tabsEl = $('address-guide-tabs');
  const countEl = $('address-guide-count');
  const gridEl = $('address-guide-grid');

  let activeCat = 'all';
  let query = '';

  function decodeAddressLine(raw) {
    const clean = String(raw || '').trim();
    if (!clean) return [];
    const matches = [];
    const seen = new Set();
    if (/\bp\.?\s*o\.?\s+box\b/i.test(clean)) {
      const po = ABBR_MAP.get('po box');
      if (po) {
        matches.push(po);
        seen.add('po box');
      }
    }
    const tokens = clean.split(/[\s,;#]+/).map(t => t.replace(/\.+$/g, '').toLowerCase()).filter(Boolean);
    const isZipToken = t => /^\d{5}(?:-\d{4})?$/.test(t);
    const isFloorDesignator = t => /^(?:\d{1,3}(?:st|nd|rd|th)?|[a-z]|b|g|m|l|ll|mezz|ground)$/i.test(t);
    const seenSuffixBefore = idx => {
      for (let j = 0; j < idx; j++) {
        const prevHit = ABBR_MAP.get(tokens[j]);
        if (prevHit && prevHit.cat === 'suffix') return true;
      }
      return false;
    };

    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const hit = ABBR_MAP.get(tok);
      if (!hit || seen.has(tok)) continue;

      if (tokens.length > 1) {
        const prevTok = i > 0 ? tokens[i - 1] : '';
        const nextTok = i + 1 < tokens.length ? tokens[i + 1] : '';
        // Context-aware FL: treat as Floor only with a floor number/ordinal (e.g., "Fl 3", "2nd Fl"), never as Florida ("Miami, FL 33101")
        if (tok === 'fl') {
          const hasFloorNeighbor =
            (nextTok && !isZipToken(nextTok) && isFloorDesignator(nextTok)) ||
            (prevTok && /^\d{1,3}(?:st|nd|rd|th)?$/i.test(prevTok));
          if (!hasFloorNeighbor || isZipToken(nextTok)) continue;
        }
        // Context-aware CT / NE: skip when functioning as state code before ZIP or after city/comma once a street suffix already appeared
        if (tok === 'ct' || tok === 'ne') {
          const looksLikeStateTail = isZipToken(nextTok) || (!nextTok && seenSuffixBefore(i) && /[a-z]/i.test(prevTok));
          if (looksLikeStateTail) continue;
        }
      }

      seen.add(tok);
      matches.push(hit);
    }
    return matches;
  }

  function renderDecoder() {
    if (!decoderEl) return;
    const trimmed = String(query || '').trim();
    if (clearBtn) clearBtn.disabled = !trimmed;
    if (!trimmed) {
      decoderEl.innerHTML = '<span class="phonetics-placeholder">Type a USPS code or sample street line above to decode abbreviations instantly.</span>';
      return;
    }
    const decoded = decodeAddressLine(trimmed);
    if (!decoded.length) {
      decoderEl.innerHTML = '<span class="phonetics-placeholder">No exact USPS abbreviation token found yet. Filtering directory below.</span>';
      return;
    }
    decoderEl.innerHTML = decoded.map(item =>
      `<span class="phonetics-chip"><strong>${escapeHtml(item.abbr)}</strong><span>${escapeHtml(item.full)}</span></span>`
    ).join('');
  }

  function renderGrid() {
    if (!gridEl) return;
    const q = String(query || '').trim().toLowerCase();
    const isMultiWord = q.includes(' ');
    const decodedSet = isMultiWord ? new Set(decodeAddressLine(q).map(i => i.abbr.toLowerCase())) : null;

    const filtered = USPS_ADDRESS_ITEMS.filter(item => {
      if (activeCat !== 'all' && item.cat !== activeCat) return false;
      if (!q) return true;
      if (decodedSet && decodedSet.size > 0) return decodedSet.has(item.abbr.toLowerCase());
      return item.abbr.toLowerCase().includes(q) || item.full.toLowerCase().includes(q);
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'abbreviation' : 'abbreviations'}`;
    }

    if (!filtered.length) {
      gridEl.innerHTML = '<div class="addr-guide-empty">No matching USPS address abbreviations found.</div>';
      return;
    }

    gridEl.innerHTML = filtered.map(item => `
      <div class="addr-guide-card" role="listitem">
        <div class="addr-guide-card-top">
          <span class="addr-guide-abbr">${escapeHtml(item.abbr)}</span>
          <span class="addr-guide-badge">${escapeHtml(CAT_LABELS[item.cat] || item.cat)}</span>
        </div>
        <span class="addr-guide-full">${escapeHtml(item.full)}</span>
      </div>`).join('');
  }

  inputEl?.addEventListener('input', () => {
    query = String(inputEl.value || '');
    renderDecoder();
    renderGrid();
  });

  clearBtn?.addEventListener('click', () => {
    query = '';
    if (inputEl) inputEl.value = '';
    renderDecoder();
    renderGrid();
    inputEl?.focus?.();
  });

  tabsEl?.addEventListener('click', e => {
    const tab = e.target?.closest?.('[data-addr-cat]');
    if (!tab) return;
    activeCat = tab.dataset?.addrCat || tab.getAttribute?.('data-addr-cat') || 'all';
    tabsEl.querySelectorAll?.('[data-addr-cat]')?.forEach(t => {
      const on = (t.dataset?.addrCat || t.getAttribute?.('data-addr-cat')) === activeCat;
      t.classList?.toggle?.('active', on);
      t.setAttribute?.('aria-selected', on ? 'true' : 'false');
    });
    renderGrid();
  });

  renderDecoder();
  renderGrid();

  globalThis.JPAddressGuide = {
    items: USPS_ADDRESS_ITEMS,
    decodeAddressLine,
    setCategory: cat => { activeCat = cat || 'all'; renderGrid(); },
  };
})();

// ==========================================================================
// US STATE, AREA CODE & LOCAL TIME LOOKUP (Reference: Eligibility + TCPA)
// ==========================================================================
(() => {
  const US_STATES_DATA = [
    { code: 'AL', name: 'Alabama', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['205', '251', '256', '334', '659', '938'] },
    { code: 'AK', name: 'Alaska', restricted: true, tz: 'America/Anchorage', tzGroup: 'pacific', tzLabel: 'Alaska (AKT)', areaCodes: ['907'] },
    { code: 'AZ', name: 'Arizona', restricted: false, tz: 'America/Phoenix', tzGroup: 'mountain', tzLabel: 'Mountain (No DST)', dstNote: 'Most of Arizona stays on MST year-round (no Daylight Saving Time; Navajo Nation observes DST).', areaCodes: ['480', '520', '602', '623', '928'] },
    { code: 'AR', name: 'Arkansas', restricted: true, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['479', '501', '870'] },
    { code: 'CA', name: 'California', restricted: false, tz: 'America/Los_Angeles', tzGroup: 'pacific', tzLabel: 'Pacific (PT)', areaCodes: ['209', '213', '279', '310', '323', '341', '350', '369', '408', '415', '424', '442', '510', '530', '559', '562', '619', '626', '628', '650', '657', '661', '669', '707', '714', '747', '760', '805', '818', '820', '831', '840', '858', '909', '916', '925', '949', '951'] },
    { code: 'CO', name: 'Colorado', restricted: false, tz: 'America/Denver', tzGroup: 'mountain', tzLabel: 'Mountain (MT)', areaCodes: ['303', '719', '720', '970', '983'] },
    { code: 'CT', name: 'Connecticut', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['203', '475', '860', '959'] },
    { code: 'DE', name: 'Delaware', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['302'] },
    { code: 'DC', name: 'District of Columbia', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['202', '771'] },
    { code: 'FL', name: 'Florida', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET) / Panhandle CT', dstNote: 'Most of Florida is Eastern Time; western Panhandle (850 / 448) is Central Time.', areaCodes: ['239', '305', '321', '324', '352', '386', '407', '448', '561', '645', '656', '689', '727', '728', '754', '772', '786', '813', '850', '863', '904', '941', '954'] },
    { code: 'GA', name: 'Georgia', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['229', '404', '470', '478', '678', '706', '762', '770', '912', '943'] },
    { code: 'HI', name: 'Hawaii', restricted: false, tz: 'Pacific/Honolulu', tzGroup: 'pacific', tzLabel: 'Hawaii (No DST)', dstNote: 'Hawaii stays on HST year-round and does not observe Daylight Saving Time.', areaCodes: ['808'] },
    { code: 'ID', name: 'Idaho', restricted: false, tz: 'America/Boise', tzGroup: 'mountain', tzLabel: 'Mountain (MT) / North PT', dstNote: 'Southern Idaho is Mountain Time; northern panhandle is Pacific Time.', areaCodes: ['208', '986'] },
    { code: 'IL', name: 'Illinois', restricted: true, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['217', '224', '309', '312', '331', '447', '464', '618', '630', '708', '730', '773', '779', '815', '847', '872'] },
    { code: 'IN', name: 'Indiana', restricted: false, tz: 'America/Indiana/Indianapolis', tzGroup: 'eastern', tzLabel: 'Eastern (ET) / NW & SW CT', dstNote: 'Most of Indiana is Eastern Time; NW (219) and SW (812/930 Evansville) are Central Time.', areaCodes: ['219', '260', '317', '463', '574', '765', '812', '930'] },
    { code: 'IA', name: 'Iowa', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['319', '515', '563', '641', '712'] },
    { code: 'KS', name: 'Kansas', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT) / Far West MT', dstNote: 'Most of Kansas is Central Time; four far-western counties (Greeley, Hamilton, Sherman, Wallace) are Mountain Time.', areaCodes: ['316', '620', '785', '913'] },
    { code: 'KY', name: 'Kentucky', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET) / West CT', dstNote: 'Eastern half (502, 859, 606) is Eastern Time; western Kentucky (270, 364) is Central Time.', areaCodes: ['270', '364', '502', '606', '859'] },
    { code: 'LA', name: 'Louisiana', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['225', '318', '337', '504', '985'] },
    { code: 'ME', name: 'Maine', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['207'] },
    { code: 'MD', name: 'Maryland', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['227', '240', '301', '410', '443', '667'] },
    { code: 'MA', name: 'Massachusetts', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['339', '351', '413', '508', '617', '774', '781', '857', '978'] },
    { code: 'MI', name: 'Michigan', restricted: false, tz: 'America/Detroit', tzGroup: 'eastern', tzLabel: 'Eastern (ET) / Far West UP CT', dstNote: 'Most of Michigan is Eastern Time; four western Upper Peninsula counties (area code 906 bordering WI) observe Central Time.', areaCodes: ['231', '248', '269', '313', '517', '586', '616', '679', '734', '810', '906', '947', '989'] },
    { code: 'MN', name: 'Minnesota', restricted: true, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['218', '320', '507', '612', '651', '763', '924', '952'] },
    { code: 'MS', name: 'Mississippi', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['228', '601', '662', '769'] },
    { code: 'MO', name: 'Missouri', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['314', '417', '557', '573', '636', '660', '816', '975'] },
    { code: 'MT', name: 'Montana', restricted: false, tz: 'America/Denver', tzGroup: 'mountain', tzLabel: 'Mountain (MT)', areaCodes: ['406'] },
    { code: 'NE', name: 'Nebraska', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT) / West MT', dstNote: 'Eastern Nebraska (402, 531) is Central Time; western Nebraska panhandle (308) includes Mountain Time counties.', areaCodes: ['308', '402', '531'] },
    { code: 'NV', name: 'Nevada', restricted: false, tz: 'America/Los_Angeles', tzGroup: 'pacific', tzLabel: 'Pacific (PT)', areaCodes: ['702', '725', '775'] },
    { code: 'NH', name: 'New Hampshire', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['603'] },
    { code: 'NJ', name: 'New Jersey', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['201', '551', '609', '640', '732', '848', '856', '862', '908', '973'] },
    { code: 'NM', name: 'New Mexico', restricted: false, tz: 'America/Denver', tzGroup: 'mountain', tzLabel: 'Mountain (MT)', areaCodes: ['505', '575'] },
    { code: 'NY', name: 'New York', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['212', '315', '332', '347', '363', '516', '518', '585', '607', '631', '646', '680', '716', '718', '838', '845', '914', '917', '929', '934'] },
    { code: 'NC', name: 'North Carolina', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['252', '336', '472', '704', '743', '828', '910', '919', '980', '984'] },
    { code: 'ND', name: 'North Dakota', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT) / SW MT', dstNote: 'Most of North Dakota is Central Time; southwestern counties (west of the Missouri River) are Mountain Time.', areaCodes: ['701'] },
    { code: 'OH', name: 'Ohio', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['216', '220', '234', '283', '326', '330', '380', '419', '440', '513', '567', '614', '740', '937'] },
    { code: 'OK', name: 'Oklahoma', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['405', '539', '572', '580', '918'] },
    { code: 'OR', name: 'Oregon', restricted: false, tz: 'America/Los_Angeles', tzGroup: 'pacific', tzLabel: 'Pacific (PT) / Malheur MT', dstNote: 'Most of Oregon is Pacific Time; northern Malheur County (area code 541, Ontario) observes Mountain Time.', areaCodes: ['458', '503', '541', '971'] },
    { code: 'PA', name: 'Pennsylvania', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['215', '223', '267', '272', '412', '445', '484', '570', '582', '610', '717', '724', '814', '835', '878'] },
    { code: 'RI', name: 'Rhode Island', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['401'] },
    { code: 'SC', name: 'South Carolina', restricted: false, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['803', '839', '843', '854', '864'] },
    { code: 'SD', name: 'South Dakota', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT) / West MT', dstNote: 'Eastern South Dakota (Sioux Falls) is Central Time; western South Dakota (Rapid City) is Mountain Time.', areaCodes: ['605'] },
    { code: 'TN', name: 'Tennessee', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT) / East ET', dstNote: 'Middle & West TN (615, 629, 901, 731, 931) are Central Time; East TN (423, 865) is Eastern Time.', areaCodes: ['423', '615', '629', '731', '865', '901', '931'] },
    { code: 'TX', name: 'Texas', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT) / El Paso MT', dstNote: 'Most of Texas is Central Time; El Paso (915) is Mountain Time.', areaCodes: ['210', '214', '254', '281', '325', '346', '361', '409', '430', '432', '469', '512', '682', '713', '726', '737', '806', '817', '830', '832', '903', '915', '936', '940', '945', '956', '972', '979'] },
    { code: 'UT', name: 'Utah', restricted: false, tz: 'America/Denver', tzGroup: 'mountain', tzLabel: 'Mountain (MT)', areaCodes: ['385', '435', '801'] },
    { code: 'VT', name: 'Vermont', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['802'] },
    { code: 'VA', name: 'Virginia', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['276', '434', '540', '571', '703', '757', '804', '826', '948'] },
    { code: 'WA', name: 'Washington', restricted: false, tz: 'America/Los_Angeles', tzGroup: 'pacific', tzLabel: 'Pacific (PT)', areaCodes: ['206', '253', '360', '425', '509', '564'] },
    { code: 'WV', name: 'West Virginia', restricted: true, tz: 'America/New_York', tzGroup: 'eastern', tzLabel: 'Eastern (ET)', areaCodes: ['304', '681'] },
    { code: 'WI', name: 'Wisconsin', restricted: false, tz: 'America/Chicago', tzGroup: 'central', tzLabel: 'Central (CT)', areaCodes: ['262', '274', '353', '414', '534', '608', '715', '920'] },
    { code: 'WY', name: 'Wyoming', restricted: false, tz: 'America/Denver', tzGroup: 'mountain', tzLabel: 'Mountain (MT)', areaCodes: ['307'] },
  ];

  // Area code overrides for split-timezone states so local time matches the exact area code
  const AREA_CODE_TZ_OVERRIDE = {
    '850': 'America/Chicago', '448': 'America/Chicago', // FL Panhandle
    '219': 'America/Chicago', '812': 'America/Chicago', '930': 'America/Chicago', // IN Central
    '270': 'America/Chicago', '364': 'America/Chicago', // KY Central
    '308': 'America/Denver', // Western NE
    '423': 'America/New_York', '865': 'America/New_York', // East TN
    '915': 'America/Denver', // El Paso TX
  };

  const TOLL_FREE_PREFIXES = new Set(['800', '833', '844', '855', '866', '877', '888']);
  const US_TERRITORIES_DATA = [
    { code: 'PR', name: 'Puerto Rico', restricted: true, isTerritory: true, tz: 'America/Puerto_Rico', tzGroup: 'eastern', tzLabel: 'Atlantic (AST - No DST)', dstNote: 'US Territory (outside the 50 states & DC). Stays on Atlantic Standard Time year-round (no DST).', areaCodes: ['787', '939'] },
    { code: 'VI', name: 'U.S. Virgin Islands', restricted: true, isTerritory: true, tz: 'America/St_Thomas', tzGroup: 'eastern', tzLabel: 'Atlantic (AST - No DST)', dstNote: 'US Territory (outside the 50 states & DC). Stays on Atlantic Standard Time year-round (no DST).', areaCodes: ['340'] },
    { code: 'GU', name: 'Guam', restricted: true, isTerritory: true, tz: 'Pacific/Guam', tzGroup: 'pacific', tzLabel: 'Chamorro (ChST - No DST)', dstNote: 'US Territory (outside the 50 states & DC). Does not observe DST.', areaCodes: ['671'] },
    { code: 'AS', name: 'American Samoa', restricted: true, isTerritory: true, tz: 'Pacific/Pago_Pago', tzGroup: 'pacific', tzLabel: 'Samoa (SST - No DST)', dstNote: 'US Territory (outside the 50 states & DC). Does not observe DST.', areaCodes: ['684'] },
    { code: 'MP', name: 'Northern Mariana Islands', restricted: true, isTerritory: true, tz: 'Pacific/Saipan', tzGroup: 'pacific', tzLabel: 'Chamorro (ChST - No DST)', dstNote: 'US Territory (outside the 50 states & DC). Does not observe DST.', areaCodes: ['670'] },
  ];

  const STATE_BY_CODE = new Map();
  const AREA_CODE_MAP = new Map();
  const TERRITORY_BY_CODE = new Map();
  const TERRITORY_AREA_MAP = new Map();
  US_STATES_DATA.forEach(st => {
    if (globalThis.JPLendingStates && typeof globalThis.JPLendingStates.isRestricted === 'function') {
      st.restricted = globalThis.JPLendingStates.isRestricted(st.code);
    }
    STATE_BY_CODE.set(st.code, st);
    st.areaCodes.forEach(ac => AREA_CODE_MAP.set(ac, st));
  });
  US_TERRITORIES_DATA.forEach(ter => {
    TERRITORY_BY_CODE.set(ter.code, ter);
    ter.areaCodes.forEach(ac => TERRITORY_AREA_MAP.set(ac, ter));
  });

  function getStateLocalTime(stateObj, nowDate = new Date(), areaCode = '') {
    const tz = (areaCode && AREA_CODE_TZ_OVERRIDE[areaCode]) || stateObj.tz;
    try {
      const timeText = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZoneName: 'short',
      }).format(nowDate);
      const hour24 = Number(new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: '2-digit',
        hourCycle: 'h23',
      }).format(nowDate));
      const withinTcpa = hour24 >= 8 && hour24 < 21;
      return {
        tz,
        timeText,
        hour24,
        withinTcpa,
        tcpaLabel: withinTcpa ? 'Within TCPA Hours (8 AM - 9 PM)' : 'Outside TCPA Hours (8 AM - 9 PM)',
      };
    } catch {
      return { tz, timeText: 'Local time unavailable', hour24: 12, withinTcpa: true, tcpaLabel: 'Check local time' };
    }
  }

  function lookupStateOrAreaCode(rawQuery, nowDate = new Date()) {
    const cleaned = String(rawQuery || '').trim();
    if (!cleaned) return null;

    // Extract 3-digit area code (supports "612", "(612) 555-0199", "1-612-555-0199")
    const digits = cleaned.replace(/\D/g, '');
    let areaCode = '';
    if (digits.length === 3) areaCode = digits;
    else if (digits.length === 10) areaCode = digits.slice(0, 3);
    else if (digits.length === 11 && digits.startsWith('1')) areaCode = digits.slice(1, 4);

    if (areaCode && TOLL_FREE_PREFIXES.has(areaCode)) {
      return {
        matchType: 'toll-free',
        areaCode,
        state: null,
        noticeTitle: `Toll-Free Prefix (${areaCode})`,
        noticeBody: `Area code ${areaCode} is a non-geographic NANP toll-free number and does not map to a US state or customer time zone. Confirm the customer's residential state directly.`,
      };
    }

    if (areaCode && AREA_CODE_MAP.has(areaCode)) {
      const state = AREA_CODE_MAP.get(areaCode);
      return { matchType: 'area-code', areaCode, state, clock: getStateLocalTime(state, nowDate, areaCode) };
    }

    if (areaCode && TERRITORY_AREA_MAP.has(areaCode)) {
      const territory = TERRITORY_AREA_MAP.get(areaCode);
      return { matchType: 'territory', areaCode, state: territory, clock: getStateLocalTime(territory, nowDate, areaCode) };
    }

    const upper = cleaned.toUpperCase();
    if (STATE_BY_CODE.has(upper)) {
      const state = STATE_BY_CODE.get(upper);
      return { matchType: 'code', areaCode: '', state, clock: getStateLocalTime(state, nowDate) };
    }
    if (TERRITORY_BY_CODE.has(upper)) {
      const territory = TERRITORY_BY_CODE.get(upper);
      return { matchType: 'territory', areaCode: '', state: territory, clock: getStateLocalTime(territory, nowDate) };
    }

    const lower = cleaned.toLowerCase();
    const exactName = US_STATES_DATA.find(s => s.name.toLowerCase() === lower);
    if (exactName) {
      return { matchType: 'name', areaCode: '', state: exactName, clock: getStateLocalTime(exactName, nowDate) };
    }
    const exactTerritory = US_TERRITORIES_DATA.find(t => t.name.toLowerCase() === lower || t.name.toLowerCase().includes(lower));
    if (exactTerritory && lower.length >= 4) {
      return { matchType: 'territory', areaCode: '', state: exactTerritory, clock: getStateLocalTime(exactTerritory, nowDate) };
    }
    const prefixName = US_STATES_DATA.find(s => s.name.toLowerCase().startsWith(lower));
    if (prefixName) {
      return { matchType: 'name', areaCode: '', state: prefixName, clock: getStateLocalTime(prefixName, nowDate) };
    }
    const partialName = US_STATES_DATA.find(s => s.name.toLowerCase().includes(lower));
    if (partialName) {
      return { matchType: 'name', areaCode: '', state: partialName, clock: getStateLocalTime(partialName, nowDate) };
    }
    return null;
  }

  const inputEl = $('state-lookup-input');
  const clearBtn = $('state-lookup-clear-btn');
  const resultEl = $('state-lookup-result');
  const tabsEl = $('state-lookup-tabs');
  const countEl = $('state-lookup-count');
  const gridEl = $('state-lookup-grid');

  let activeCat = 'all';
  let query = '';
  let selectedStateCode = '';

  function renderResult(nowDate = new Date()) {
    if (!resultEl) return;
    const trimmed = String(query || '').trim();
    if (clearBtn) clearBtn.disabled = !trimmed && !selectedStateCode;

    let match = trimmed ? lookupStateOrAreaCode(trimmed, nowDate) : null;
    if (!match && !trimmed && selectedStateCode && STATE_BY_CODE.has(selectedStateCode)) {
      const st = STATE_BY_CODE.get(selectedStateCode);
      match = { matchType: 'code', areaCode: '', state: st, clock: getStateLocalTime(st, nowDate) };
    }

    if (!match) {
      resultEl.innerHTML = trimmed
        ? `<div class="state-lookup-placeholder">No US state or geographic area code matched &ldquo;${escapeHtml(trimmed)}&rdquo;. Try a 2-letter code (MN, TX), state name, or 3-digit area code (612, 404, 602).</div>`
        : '<div class="state-lookup-placeholder">Type any US state name, 2-letter abbreviation, or 3-digit area code above for instant lending status and customer local time.</div>';
      return;
    }

    if (match.matchType === 'toll-free') {
      resultEl.innerHTML = `
        <div class="state-result-card">
          <div class="state-result-main">
            <div class="state-result-title-row">
              <span class="state-result-code">${escapeHtml(match.areaCode)}</span>
              <strong class="state-result-name">${escapeHtml(match.noticeTitle)}</strong>
              <span class="state-area-match-pill">Non-Geographic</span>
            </div>
            <p class="state-result-note">${escapeHtml(match.noticeBody)}</p>
          </div>
        </div>`;
      return;
    }

    const { state, areaCode, clock } = match;
    const statusClass = state.restricted ? 'is-restricted' : 'is-eligible';
    const statusText = state.isTerritory
      ? 'US Territory - Outside 50 States (Verify Eligibility / Restricted)'
      : (state.restricted ? 'Restricted - Do Not Lend' : 'Eligible Lending State');
    const tcpaClass = clock.withinTcpa ? 'is-ok' : 'is-outside';
    const areaBadge = areaCode ? `<span class="state-area-match-pill">Area Code ${escapeHtml(areaCode)}</span>` : '';
    const dstHtml = state.dstNote ? `<p class="state-result-note">${escapeHtml(state.dstNote)}</p>` : '';
    const scriptBtnHtml = state.restricted
      ? '<button class="btn btn-sm btn-primary state-open-script-btn" id="state-lookup-open-script-btn" type="button">Open "States We Do Not Lend" Script</button>'
      : '';
    const sampleCodes = state.areaCodes.slice(0, 12).join(', ') + (state.areaCodes.length > 12 ? ` (+${state.areaCodes.length - 12} more)` : '');

    resultEl.innerHTML = `
      <div class="state-result-card ${statusClass}">
        <div class="state-result-main">
          <div class="state-result-title-row">
            <span class="state-result-code">${escapeHtml(state.code)}</span>
            <strong class="state-result-name">${escapeHtml(state.name)}</strong>
            ${areaBadge}
            <span class="state-elig-pill ${statusClass}">${escapeHtml(statusText)}</span>
          </div>
          <div class="state-result-codes">Area codes: ${escapeHtml(sampleCodes)}</div>
          ${dstHtml}
        </div>
        <div class="state-result-clock-col">
          <div class="state-result-time">${escapeHtml(clock.timeText)}</div>
          <div class="state-result-tz">${escapeHtml(state.tzLabel)}</div>
          <span class="state-tcpa-pill ${tcpaClass}">${escapeHtml(clock.tcpaLabel)}</span>
          ${scriptBtnHtml}
        </div>
      </div>`;

    const openBtn = $('state-lookup-open-script-btn');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        routeTo('phone', 'scripts');
        if (globalThis.JPPhoneScripts) {
          globalThis.JPPhoneScripts.setCategory?.('all');
          globalThis.JPPhoneScripts.setSearch?.('');
          globalThis.JPPhoneScripts.selectScript?.('states');
        }
      });
    }
  }

  function renderGrid(nowDate = new Date()) {
    if (!gridEl) return;
    const q = String(query || '').trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    const areaPrefix = digits.length >= 3 ? digits.slice(0, 3) : digits;

    const filtered = US_STATES_DATA.filter(st => {
      if (activeCat === 'restricted' && !st.restricted) return false;
      if (activeCat === 'eligible' && st.restricted) return false;
      if (['eastern', 'central', 'mountain', 'pacific'].includes(activeCat) && st.tzGroup !== activeCat) return false;
      if (!q) return true;
      if (st.code.toLowerCase().includes(q) || st.name.toLowerCase().includes(q)) return true;
      if (areaPrefix && st.areaCodes.some(ac => ac.startsWith(areaPrefix))) return true;
      return false;
    });

    if (countEl) {
      countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'jurisdiction' : 'jurisdictions'}`;
    }

    if (!filtered.length) {
      gridEl.innerHTML = '<div class="addr-guide-empty">No jurisdictions match the current filter.</div>';
      return;
    }

    gridEl.innerHTML = filtered.map(st => {
      const clock = getStateLocalTime(st, nowDate);
      const cls = st.restricted ? 'is-restricted' : 'is-eligible';
      const label = st.restricted ? 'Restricted' : 'Eligible';
      const previewCodes = st.areaCodes.slice(0, 5).join(', ') + (st.areaCodes.length > 5 ? '...' : '');
      return `
        <button class="state-grid-card ${cls}${selectedStateCode === st.code ? ' is-selected' : ''}" type="button" role="listitem" data-state-card="${escapeHtml(st.code)}">
          <div class="state-grid-top">
            <span class="state-grid-code">${escapeHtml(st.code)}</span>
            <span class="state-elig-pill ${cls}">${label}</span>
          </div>
          <strong class="state-grid-name">${escapeHtml(st.name)}</strong>
          <div class="state-grid-clock">
            <span class="state-grid-time">${escapeHtml(clock.timeText)}</span>
            <span class="state-tcpa-dot ${clock.withinTcpa ? 'is-ok' : 'is-outside'}" title="${escapeHtml(clock.tcpaLabel)}" aria-label="${escapeHtml(clock.tcpaLabel)}"></span>
          </div>
          <span class="state-grid-codes">${escapeHtml(previewCodes)}</span>
        </button>`;
    }).join('');
  }

  inputEl?.addEventListener('input', () => {
    query = String(inputEl.value || '');
    selectedStateCode = '';
    renderResult();
    renderGrid();
  });

  clearBtn?.addEventListener('click', () => {
    query = '';
    selectedStateCode = '';
    if (inputEl) inputEl.value = '';
    renderResult();
    renderGrid();
    inputEl?.focus?.();
  });

  tabsEl?.addEventListener('click', e => {
    const tab = e.target?.closest?.('[data-state-cat]');
    if (!tab) return;
    activeCat = tab.dataset?.stateCat || tab.getAttribute?.('data-state-cat') || 'all';
    tabsEl.querySelectorAll?.('[data-state-cat]')?.forEach(t => {
      const on = (t.dataset?.stateCat || t.getAttribute?.('data-state-cat')) === activeCat;
      t.classList?.toggle?.('active', on);
      t.setAttribute?.('aria-selected', on ? 'true' : 'false');
    });
    renderGrid();
  });

  gridEl?.addEventListener('click', e => {
    const card = e.target?.closest?.('[data-state-card]');
    if (!card) return;
    selectedStateCode = card.dataset?.stateCard || '';
    query = '';
    if (inputEl) inputEl.value = '';
    renderResult();
    renderGrid();
  });

  if (typeof setInterval === 'function' && $('statelookupview')) {
    setInterval(() => {
      if ($('statelookupview') && !$('statelookupview').hidden) {
        renderResult();
        renderGrid();
      }
    }, 30000);
  }

  renderResult();
  renderGrid();

  globalThis.JPStateLookup = {
    STATES: US_STATES_DATA,
    AREA_CODE_MAP,
    lookup: lookupStateOrAreaCode,
    getStateLocalTime,
    setCategory: cat => { activeCat = cat || 'all'; renderGrid(); },
    refreshClocks: () => { renderResult(); renderGrid(); },
  };
})();
