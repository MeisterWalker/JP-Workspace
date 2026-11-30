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
    return { customer: selves[0], agent: recipients[0], openingSpeaker: selves[0], reason: 'opening greeting' };
  }
  const greetingAgents = [...new Set(parsed.entries.filter(e => !e.system && !e.unattributed && /\bthank you for contacting\b|\bbefore i can access your account\b/i.test(e.text)).map(e => e.name))];
  if (names.length === 2 && greetingAgents.length === 1) {
    const agent = greetingAgents[0];
    return { agent, customer: names.find(n => n !== agent), openingSpeaker: selves.length === 1 ? selves[0] : '', reason: 'agent introduction' };
  }
  if (parsed.hasCampaignHeader && names.length === 2) {
    return { customer: names[0], agent: names[1], openingSpeaker: '', reason: 'full chat header' };
  }
  return { customer: '', agent: '', openingSpeaker: selves.length === 1 ? selves[0] : '', reason: '' };
}

function formatTranscript(parsed, options) {
  const opening = parsed.hasCampaignHeader ? parsed.entries.find(e => !e.system) : null;
  const concern = opening?.name === options.customer && (!parsed.subject || opening.text.toLowerCase() === parsed.subject.toLowerCase()) ? opening : null;
  const CHAT_TERM_RE = /^Chat (?:terminated|closed|ended) (?:by (?:the )?(?:agent|customer|system)|due to [^.]+)\.?$/i;
  const lines = parsed.entries.filter(e => !e.system || (options.system && CHAT_TERM_RE.test(e.text))).map(e => {
    const speaker = e.unattributed ? (options.openingSpeaker || '') : e.name;
    const role = e.system ? 'System' : e === concern ? 'Customer Concern' : speaker && speaker === options.customer ? 'Customer' : speaker && speaker === options.agent ? (options.label || 'Advice') : speaker || 'Unassigned';
    return `${options.timestamps && e.time ? '[' + e.time + '] ' : ''}${role}: ${e.text}`;
  });
  if (parsed.hasCampaignHeader && parsed.subject && !concern) lines.unshift('Customer Concern: ' + parsed.subject);
  return lines.join('\n');
}

// --- 3. BRAND CONFIGURATION & PAYOFF CALCULATIONS ---
const defaultBrandPhones = {
  'Minto Money': '(844) 456-4686',
  'Birch Lending': '(833) 742-4724',
  'Three Sticks Lending': '(844) 328-1024',
  'Willow Lake Lending': '(855) 857-5253',
  'Deer Creek Lending': '(877) 522-3337',
  'Desert Ridge Lending': '(877) 380-3778',
  'Rise Up Lending': '(855) 609-7473',
  'River Valley': '(833) 987-4837',
};
const payoffBrands = Object.keys(defaultBrandPhones);

function localDateValue(now = new Date()) {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
function escapeHtml(str) {
  if (!str && str !== 0) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
function buildValidIsoDate(year, month, day) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return '';
  if (year < 1900 || year > 2199 || month < 1 || month > 12 || day < 1 || day > 31) return '';
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return '';
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function normalizeFlexibleDateToIso(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return '';

  // 1. ISO YYYY-MM-DD (also allows single-digit M/D after YYYY-)
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return buildValidIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  // 2. US delimited dates: M/D/YY, MM/DD/YYYY, M-D-YYYY, M.D.YYYY
  const usMatch = raw.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/);
  if (usMatch) {
    const month = Number(usMatch[1]);
    const day = Number(usMatch[2]);
    const rawYear = usMatch[3];
    const year = rawYear.length === 2
      ? (Number(rawYear) >= 70 ? 1900 + Number(rawYear) : 2000 + Number(rawYear))
      : Number(rawYear);
    return buildValidIsoDate(year, month, day);
  }

  // 3. Compact numeric dates: MMDDYY (6 digits) or MMDDYYYY (8 digits)
  const digitsMatch6 = raw.match(/^(\d{2})(\d{2})(\d{2})$/);
  if (digitsMatch6) {
    const yy = Number(digitsMatch6[3]);
    const year = yy >= 70 ? 1900 + yy : 2000 + yy;
    return buildValidIsoDate(year, Number(digitsMatch6[1]), Number(digitsMatch6[2]));
  }

  const digitsMatch8 = raw.match(/^(\d{2})(\d{2})(\d{4})$/);
  if (digitsMatch8) {
    return buildValidIsoDate(Number(digitsMatch8[3]), Number(digitsMatch8[1]), Number(digitsMatch8[2]));
  }

  return '';
}

function responseDate(value) {
  const iso = normalizeFlexibleDateToIso(value);
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${month}/${day}/${year.slice(-2)}`;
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
  return Boolean(String(value ?? '').trim().replace(/^\$\s*/, ''));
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
  const text = String(value).trim().replace(/^\$\s*/, '');
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text)) return '';
  const amount = Number(text.replaceAll(',', ''));
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100))) return '';
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
}
function responsePhone(value) {
  const digits = String(value).replace(/\D/g, '');
  return /^(?:1)?\d{10}$/.test(digits);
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
// Stage 1 question. Uses the same strict 4-digit rule as Stage 2; until the Account Last 4
// is a valid 4-digit value the preview shows a visible placeholder (never fake digits).
function payoffQuestion(lastFour) {
  const digits = /^\d{4}$/.test(lastFour) ? lastFour : '[Account Last 4]';
  return `Alright, will you be using your checking account information on file ending in ${digits} to make the payment?`;
}
function makePayoff({ brand, name, amount, paymentDate, authorizationDate, lastFour, phone, paymentMethod = '', today = localDateValue() }) {
  const money = responseAmount(amount), payment = responseDate(paymentDate), authorization = responseDate(authorizationDate), customer = String(name).trim().replace(/\s+/g, ' ');
  if (!payoffBrands.includes(brand) || !customer || !money || !payment || !authorization || !/^\d{4}$/.test(lastFour) || !responsePhone(phone)) return null;
  const question = payoffQuestion(lastFour);
  const consent = `${customer}, your request to pay this loan in full will be processed today in the amount of ${money}. Please be advised that processing may take 1-2 business days to be reflected in your bank account. Once this payment has been posted successfully, this account will be paid in full, and you will receive an email notification.`;
  const followup = `You, ${customer}, have agreed to make a payment to ${brand} in the amount of ${money} on ${payment} via your bank account ending in ${lastFour}. You are authorizing this transaction on ${authorization}. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at ${String(phone).trim()}.`;
  const payTypeLabel = (!paymentMethod || paymentMethod === 'ACH') ? 'Bank Account' : paymentMethod;
  const v2Disclosure = `Today I am scheduling your request to pay this loan in full. You ${customer} have agreed to make a payment to ${brand} in the amount of ${money} on ${payment} via your ${payTypeLabel}. You are authorizing this transaction on ${authorization}. Please say (Yes) if you agree to this payment.`;
  const v2Stage2 = 'Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification.';
  const v2Followup = `If you have any additional questions, please contact our Customer Care Team at ${String(phone).trim()}.`;
  const v2Full = `${v2Disclosure}\n\n${v2Stage2}\n\n${v2Followup}`;
  return { question, consent, followup, full: [question, consent, followup].join('\n\n'), v2Disclosure, v2Stage2, v2Followup, v2Full };
}

// --- 4. DECISIONLOGIC PAYROLL DEPOSIT PARSER & MATCHER ---
function payrollDate(value) {
  let year, month, day, m = value.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4}|\d{2})$/);
  if (m) {
    month = Number(m[1]); day = Number(m[2]); year = Number(m[3]);
    if (m[3].length === 2) year += 2000;
  } else {
    m = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    year = Number(m[1]); month = Number(m[2]); day = Number(m[3]);
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return { time: date.getTime(), text: `${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}/${year}` };
}
function payrollMoney(value) {
  let text = value.trim(), negative = false;
  if (text.startsWith('(') !== text.endsWith(')')) return null;
  if (text.startsWith('(')) { negative = true; text = text.slice(1, -1).trim(); }
  text = text.replace(/\$/g, '').replace(/\s/g, '');
  if (!/^[+-]?(?:\d{1,3}(?:,\d{3})+|\d+)\.\d{2}$/.test(text)) return null;
  const sign = text.startsWith('-') || negative ? -1 : 1;
  const [whole, fraction] = text.replace(/^[+-]/, '').replaceAll(',', '').split('.');
  const cents = Number(whole) * 100 + Number(fraction);
  return Number.isSafeInteger(cents) ? cents * sign : null;
}
function parsePayrollStatement(raw) {
  const clean = s => s.replace(/\u00a0/g, ' ').replace(/\\([*_.])/g, '$1').trim();
  const lines = raw.replace(/\r\n?/g, '\n').split('\n').map(clean).filter(s => s && !/^```/.test(s));
  const blocks = []; let current = null; const heading = [];
  for (const line of lines) {
    const m = line.match(/^\s*\|?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[\/-]\d{1,2}[\/-](?:\d{4}|\d{2}))(?=\s|\||$)(.*)$/);
    if (m) {
      current = { date: m[1], lines: [], index: blocks.length };
      blocks.push(current);
      if (m[2].trim()) current.lines.push(m[2].trim());
    } else if (current) current.lines.push(line);
    else heading.push(line);
  }
  const amountOnly = /\bamount\b/i.test(heading.join(' ')) && !/running\s*(?:total|balance)|\bbalance\b/i.test(heading.join(' '));
  const moneyToken = '(?:\\(\\s*)?[+-]?\\s*\\$?\\s*(?:\\d{1,3}(?:,\\d{3})+|\\d+)\\.\\d{2}\\s*\\)?';
  const tail = new RegExp('^(.*?)(' + moneyToken + ')\\s+(' + moneyToken + ')\\s*$');
  const records = [], unreadable = []; let withdrawals = 0;
  for (const block of blocks) {
    const cells = block.lines.flatMap(s => s.split(/[\t|]/)).map(s => s.trim()).filter(Boolean);
    let at = cells.findIndex(s => payrollMoney(s) !== null), amount = null, description = '';
    if (at >= 0) {
      const money = cells.slice(at).filter(s => payrollMoney(s) !== null);
      if (money.length >= 2 || amountOnly) {
        amount = payrollMoney(cells[at]);
        description = cells.slice(0, at).join(' ');
      }
    }
    if (amount === null) {
      const inline = block.lines.join(' ').replace(/\|/g, ' ').match(tail);
      if (inline) { amount = payrollMoney(inline[2]); description = inline[1].trim(); }
    }
    description = description.replace(/^(?:py|dp|oi|cc|ka|ld|lc|kc)(?:\s*,\s*(?:py|dp|oi|cc|ka|ld|lc|kc))*\s+/i, '').replace(/\*\*/g, '').trim();
    const date = payrollDate(block.date);
    if (!date || amount === null || !description) {
      unreadable.push({
        date: block.date,
        text: block.lines.join(' '),
        reason: !date ? 'Invalid or incomplete transaction date' : amount === null ? 'Amount and running total could not be separated' : 'Transaction description is missing'
      });
      continue;
    }
    if (amount <= 0) { withdrawals++; continue; }
    records.push({ date: date.text, time: date.time, cents: amount, description, index: block.index });
  }
  return { records, unreadable, withdrawals, totalRows: blocks.length };
}
function findPayrollDeposits(parsed, keyword) {
  const normalized = s => s.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
  const term = normalized(keyword);
  if (!term) return { rows: [], matched: 0, unreadableMatches: 0, skippedRows: [], couldAffectRecent: false };
  const all = parsed.records.filter(r => normalized(r.description).includes(term)).sort((a, b) => b.time - a.time || a.index - b.index);
  const rows = all.slice(0, 4), skippedRows = parsed.unreadable.filter(r => normalized(r.text).includes(term));
  const couldAffectRecent = skippedRows.some(row => {
    const date = payrollDate(row.date);
    return rows.length < 4 || !date || date.time >= rows[rows.length - 1].time;
  });
  return { rows, matched: all.length, unreadableMatches: skippedRows.length, skippedRows, couldAffectRecent };
}
function formatPayrollDeposits(rows) {
  return rows.map(r => `${r.date} - ${new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(r.cents / 100)}`).join('\n');
}
function payrollAverage(rows) {
  if (!rows.length) return null;
  const sum = rows.reduce((total, row) => total + BigInt(row.cents), 0n), count = BigInt(rows.length);
  return Number((sum + count / 2n) / count);
}
function formatPayrollSummary(rows, includeAverage = true) {
  const deposits = formatPayrollDeposits(rows), average = payrollAverage(rows);
  if (!deposits || average === null || !includeAverage) return deposits;
  return deposits + '\n\nAverage per paycheck: ' + new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(average / 100);
}

// --- 5. WORKSPACE DOM BINDINGS & CONTROLLERS ---
const $ = id => document.getElementById(id);
for (const currencyId of ['note-pifamount', 'note-epicamount', 'note-originterest', 'quote-amount', 'quote-pending-amount', 'pay-amount', 'pay-epicamount', 'pay-originterest']) {
  if ($(currencyId)) attachCurrencyInput($(currencyId));
}
let parsed = { entries: [], names: [], ignored: 0 }, timer, manualRoles = false, manualOpening = false, detectedRoles = {};
const demo = `DCL Chat Campaign8:16 am
System Message8:16 am
Your expected wait time to be serviced by an agent is 4 minutes
Sample Customer8:22 am
Billing question
Sample Agent8:23 am
Hi, thank you for contacting us. How may I help you today?
Sample Customer8:25 am
Can I change my payment date?
I have a question about next week.
Sample Agent8:25 am
I can review the available options on your account.
Sample Customer8:26 am
Thank you.
Sample AgentThe customer may have been disconnected so your messages will not be received by the customer.
Bye
Sample Agent8:28 am
Chat terminated by the agent`;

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
if ($('example')) $('example').onclick = () => { manualRoles = false; manualOpening = false; if ($('raw')) $('raw').value = demo; update(true); };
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
  const decisionVal = $('quote-decision')?.value || '';
  const canProceedPayoff = hasQuote && decisionVal === 'Accepted';

  if ($('use-quote')) $('use-quote').disabled = !hasQuote;
  if ($('btn-proceed-payoff')) $('btn-proceed-payoff').disabled = !canProceedPayoff;
  if ($('quote-to-notes')) $('quote-to-notes').disabled = !hasQuote;
  if ($('note-use-quote')) $('note-use-quote').disabled = !hasQuote;

  const decisionHint = $('quote-decision-hint');
  if (decisionHint) {
    if (decisionVal === 'Declined') {
      decisionHint.textContent = 'Quote declined by customer. Pay Off handoff disabled.';
    } else if (decisionVal === 'Accepted') {
      decisionHint.textContent = hasQuote ? 'Quote accepted. Ready to proceed to Pay Off Script.' : 'Enter a valid payoff amount to proceed.';
    } else {
      decisionHint.textContent = 'Select Accepted to enable Pay Off Script handoff';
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

  if ($('question-prompt-text')) $('question-prompt-text').textContent = generatedPayoff?.question || payoffQuestion($('pay-lastfour')?.value);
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
  if (!/^\d{4}$/.test($('pay-lastfour')?.value)) missing.push('4 bank digits');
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
  { id: 'pending-pif', label: 'Pending Payment + Pay in Full Payment Disclosure', shortLabel: 'Pending + PIF', group: 'payments', outputType: 'Disclosure + Note', icon: 'layers', category: 'payoff-pif', keywords: 'pending payment pay in full pif disclosure ach debit bank account debit card scheduled payment' },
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

function getChatScriptHotkeyLabel(scriptId) {
  if (chatScriptHotkeys[scriptId]) return chatScriptHotkeys[scriptId];
  const orderIdx = chatScriptOrder.indexOf(scriptId);
  const defaultCombo = (orderIdx >= 0 && orderIdx < 9)
    ? `Alt+${orderIdx + 1}`
    : (orderIdx === 9 ? 'Alt+0' : '');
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

let activeChatQuickFillState = null;

function setChatQuickFillFieldValue(id, value, { isDate = false } = {}) {
  const node = $(id);
  if (!node) return;
  if (isDate && typeof setDateInputValue === 'function') {
    setDateInputValue(node, value, { preserveRaw: true });
  } else {
    node.value = value;
  }
  try {
    if (typeof Event === 'function' && typeof node.dispatchEvent === 'function') {
      node.dispatchEvent(new Event('input', { bubbles: true }));
    }
  } catch {
    // Ignore mock DOM dispatch limitations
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
  if (activeChatQuickFillState) {
    if ($('qf-name') && !$('qf-name').value) $('qf-name').value = activeChatQuickFillState.name || '';
    if ($('qf-last4') && !$('qf-last4').value) $('qf-last4').value = activeChatQuickFillState.last4 || '';
    if ($('qf-amount') && (!$('qf-amount').value || $('qf-amount').value === '$')) {
      $('qf-amount').value = activeChatQuickFillState.amount || '$';
    }
    if ($('qf-pending-amount') && (!$('qf-pending-amount').value || $('qf-pending-amount').value === '$')) {
      $('qf-pending-amount').value = activeChatQuickFillState.pendingAmount || '$';
    }
    if ($('qf-pay-date') && !$('qf-pay-date').value) $('qf-pay-date').value = activeChatQuickFillState.payDate || '';
    if ($('qf-auth-date') && !$('qf-auth-date').value) $('qf-auth-date').value = activeChatQuickFillState.authDate || '';
  }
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

  for (const id of CHAT_QF_NAME_IDS) setChatQuickFillFieldValue(id, '');
  for (const id of CHAT_QF_LAST4_IDS) setChatQuickFillFieldValue(id, '');
  for (const id of CHAT_QF_AMOUNT_IDS) setChatQuickFillFieldValue(id, '$');
  for (const id of CHAT_QF_PENDING_AMOUNT_IDS) setChatQuickFillFieldValue(id, '$');
  for (const id of CHAT_QF_PAY_DATE_IDS) setChatQuickFillFieldValue(id, '', { isDate: true });
  for (const id of CHAT_QF_AUTH_DATE_IDS) setChatQuickFillFieldValue(id, '', { isDate: true });
  if ($('quote-pending')) $('quote-pending').value = 'NA';
  manualPayDateSelected = false;

  activeChatQuickFillState = null;
  syncChatQuickFillUi();
  runChatQuickFillUpdaters();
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

let payAdjustmentConfirmed = false;
let payCurrentAdjustmentNotation = '';
let payAppliedManagedFee = '';
let payAdjManualState = null;
let prevPayDiffNonZero = false;
if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
  const payAdjSummary = document.querySelector('#pay-interest-adj-box > summary');
  if (payAdjSummary) {
    payAdjSummary.addEventListener('click', () => {
      const box = $('pay-interest-adj-box');
      if (box) payAdjManualState = box.open ? 'closed' : 'open';
    });
  }
}

function updatePayoffFeeCalculator() {
  const pifAmount = $('pay-amount')?.value;
  const epicAmount = $('pay-epicamount')?.value;
  const origInterest = $('pay-originterest')?.value;

  const pifCents = parseCents(pifAmount);
  const epicCents = parseCents(epicAmount);
  const diffCents = epicCents - pifCents;

  const diffBadge = $('pay-diff-badge');
  const diffFormula = $('pay-diff-calc-formula');
  const diffNote = $('pay-diff-calc-note');

  if (diffBadge) {
    diffBadge.classList.remove('diff-positive', 'diff-negative');
    if (diffCents > 0) {
      diffBadge.textContent = '+' + formatCurrency(diffCents);
      diffBadge.classList.add('diff-positive');
    } else if (diffCents < 0) {
      diffBadge.textContent = formatCurrency(diffCents);
      diffBadge.classList.add('diff-negative');
    } else {
      diffBadge.textContent = '$0.00';
    }
  }

  if (diffFormula) {
    diffFormula.textContent = `EpicLoan (${formatCurrency(epicCents)}) − Today's PIF (${formatCurrency(pifCents)})`;
  }

  const hasPif = hasCurrencyDigits(pifAmount);
  const hasEpic = hasCurrencyDigits(epicAmount);
  if (diffNote) {
    if (!hasEpic && !hasPif) {
      diffNote.textContent = 'Amounts match';
    } else if (!hasEpic && hasPif) {
      diffNote.textContent = 'Enter EpicLoan processing amount to compare';
    } else if (hasEpic && !hasPif) {
      diffNote.textContent = "Enter Today's PIF amount to compare";
    } else if (diffCents === 0) {
      diffNote.textContent = 'Amounts match';
    } else if (diffCents > 0) {
      diffNote.textContent = `EpicLoan is ${formatCurrency(diffCents)} higher than PIF quote`;
    } else {
      diffNote.textContent = `EpicLoan is ${formatCurrency(Math.abs(diffCents))} lower than PIF quote`;
    }
  }

  const payAdjBox = $('pay-interest-adj-box');
  const payDiffNonZero = diffCents !== 0;
  if (payAdjBox) {
    payAdjBox.classList?.toggle('has-difference', payDiffNonZero);
    if (payDiffNonZero) {
      if (!prevPayDiffNonZero) payAdjManualState = null;
      if (payAdjManualState !== 'closed') payAdjBox.open = true;
    } else if (!hasCurrencyDigits(origInterest) && !payAdjustmentConfirmed && payAdjManualState !== 'open') {
      payAdjBox.open = false;
    }
  }
  if ($('pay-calc-fee-jump')) {
    $('pay-calc-fee-jump').hidden = !payDiffNonZero;
  }
  prevPayDiffNonZero = payDiffNonZero;
  if (typeof syncChatFormDrawers === 'function') syncChatFormDrawers();

  const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
  payCurrentAdjustmentNotation = adjResult.valid ? adjResult.notation : '';

  const procDiffEl = $('pay-adj-proc-diff');
  if (procDiffEl) procDiffEl.textContent = formatCurrency(Math.max(0, adjResult.diffCents));

  const adjInterestValEl = $('pay-adj-interest-val');
  const adjInterestBadge = $('pay-adj-interest-badge');
  if (adjInterestValEl) {
    if (adjResult.valid) {
      adjInterestValEl.textContent = formatCurrency(adjResult.adjCents);
      adjInterestValEl.classList.remove('status-insufficient');
    } else if (adjResult.hasInput && adjResult.diffCents > parseCents(origInterest)) {
      adjInterestValEl.textContent = 'Insufficient fee';
      adjInterestValEl.classList.add('status-insufficient');
    } else {
      adjInterestValEl.textContent = '$0.00';
      adjInterestValEl.classList.remove('status-insufficient');
    }
  }

  if (adjInterestBadge) {
    adjInterestBadge.textContent = payDiffNonZero
      ? `Action Needed • ${formatCurrency(Math.abs(diffCents))}`
      : 'Optional • $0.00';
  }

  const notationCodeEl = $('pay-adj-notation-code');
  if (notationCodeEl) {
    notationCodeEl.textContent = adjResult.valid ? adjResult.notation : '-';
  }

  const redGuidanceBox = $('pay-adj-red-guidance-box');
  const prominentAmount = $('pay-adj-guidance-amount-val');
  const redFee = $('pay-adj-red-fee');
  const redDiff = $('pay-adj-red-diff');
  const copyAdjBtn = $('pay-copy-adj-fee-btn');
  const copyAdjDirectBtn = $('pay-copy-adj-fee-direct-btn');

  if (adjResult.valid) {
    if (redGuidanceBox) redGuidanceBox.hidden = false;
    if (prominentAmount) prominentAmount.textContent = formatCurrency(adjResult.adjCents);
    if (redFee) redFee.textContent = formatCurrency(adjResult.adjCents);
    if (redDiff) redDiff.textContent = formatCurrency(adjResult.diffCents);
    if (copyAdjBtn) copyAdjBtn.disabled = false;
    if (copyAdjDirectBtn) copyAdjDirectBtn.disabled = false;
  } else {
    if (redGuidanceBox) redGuidanceBox.hidden = true;
    if (copyAdjBtn) copyAdjBtn.disabled = true;
    if (copyAdjDirectBtn) copyAdjDirectBtn.disabled = true;
  }

  const notationStatusEl = $('pay-adj-notation-status');
  if (notationStatusEl) {
    notationStatusEl.textContent = adjResult.message;
    notationStatusEl.className = 'adj-notation-status' + (adjResult.statusClass ? ' ' + adjResult.statusClass : '');
  }

  const applyBtn = $('pay-adj-apply-btn');
  const applyLabel = $('pay-adj-apply-label');
  const copyFeeBtn = $('pay-copy-fee-notation');

  if (copyFeeBtn) copyFeeBtn.disabled = !adjResult.valid;

  if (applyBtn) {
    applyBtn.disabled = !adjResult.valid;
    if (payAdjustmentConfirmed && adjResult.valid) {
      applyBtn.classList.add('adj-applied');
      if (applyLabel) applyLabel.textContent = 'Confirmed (Applied)';
      payAppliedManagedFee = adjResult.notation;
    } else {
      applyBtn.classList.remove('adj-applied');
      if (applyLabel) applyLabel.textContent = 'Confirm & Apply to Note';
      if (!adjResult.valid) payAdjustmentConfirmed = false;
      payAppliedManagedFee = '';
    }
  }
}

async function copyPayAdjustedFeeAmount() {
  const origInterest = $('pay-originterest')?.value;
  const pifAmount = $('pay-amount')?.value;
  const epicAmount = $('pay-epicamount')?.value;
  const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
  if (!adjResult.valid) return;
  const feeStr = (adjResult.adjCents / 100).toFixed(2);
  try {
    await navigator.clipboard.writeText(feeStr);
  } catch {
    const tempInput = document.createElement('input');
    tempInput.value = feeStr;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
  }
  const l1 = $('pay-copy-adj-fee-label');
  const l2 = $('pay-copy-adj-direct-label');
  if (l1) l1.textContent = 'Copied!';
  if (l2) l2.textContent = 'Copied!';
  setTimeout(() => {
    if (l1) l1.textContent = 'Copy';
    if (l2) l2.textContent = 'Copy Adjusted Fee';
  }, 1800);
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
    managedFees: payAppliedManagedFee,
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
    { el: $('pay-lastfour'), label: 'Account Last 4', valid: /^\d{4}$/.test($('pay-lastfour')?.value || '') },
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
  const phone = String(dbaPhone || '').trim() || defaultBrandPhones[dba] || '';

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
  const activePhone = (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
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
  return responseDate(dateStr);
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
  const resolvedPhone = String(phone || '').trim() || defaultBrandPhones[activeBrand] || '';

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
  const iso = normalizeFlexibleDateToIso(value);
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${month}/${day}/${year}`;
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
  const cleanLast4 = String(lastFour || '').replace(/\D/g, '').slice(-4);
  const accountLabel = String(method || '').toLowerCase().includes('debit') ? 'debit card' : 'bank account';
  const resolvedPhone = String(phone || '').trim() || defaultBrandPhones[activeBrand] || '';

  if (!cleanName || !money || !payDateFormatted || !cleanLast4 || !authDateFormatted || !resolvedPhone) {
    return '';
  }

  return `You, ${cleanName}, have agreed to make a payment to ${activeBrand} in the amount of ${money} on ${payDateFormatted} via your ${accountLabel} ending in ${cleanLast4}. You are authorizing this transaction on ${authDateFormatted}. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at ${resolvedPhone}.`;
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

  const cleanLast4 = String(lastFour || '').replace(/\D/g, '');
  const requiredFields = [
    { el: $('tp-customer-name'), label: 'Customer Full Name', valid: Boolean(String(customerName || '').trim()) },
    { el: $('tp-amount'), label: 'Payment Amount ($)', valid: Boolean(responseAmount(amount)) },
    { el: $('tp-payment-date'), label: 'Payment Date', valid: Boolean(responseDate(paymentDate)) },
    { el: $('tp-auth-date'), label: 'Authorization Date', valid: Boolean(responseDate(authDate)) },
    { el: $('tp-last4'), label: 'Account / Card Ending In (Last 4)', valid: cleanLast4.length === 4 },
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
  const accountLabel = String(method || '').toLowerCase().includes('debit') ? 'debit card' : 'bank account';
  const cleanLast4 = String(lastFour || '').replace(/\D/g, '').slice(-4);
  const authDateFormatted = formatTakePaymentDate(authDate);
  const nextDateFormatted = formatTakePaymentDate(nextDate);
  const nextMoney = responseAmount(nextAmount);
  const resolvedPhone = String(phone || '').trim() || defaultBrandPhones[activeBrand] || '';

  if (
    !cleanName || !origDateFormatted || !newDateFormatted || !money ||
    cleanLast4.length !== 4 || !authDateFormatted || !nextDateFormatted ||
    !nextMoney || !resolvedPhone
  ) {
    return '';
  }

  return `You, ${cleanName}, have rescheduled your original payment due on ${origDateFormatted} to ${newDateFormatted}. You agree to make a payment to ${activeBrand} in the amount of ${money} on ${newDateFormatted} via your ${accountLabel} ending in ${cleanLast4}. You are authorizing this transaction on ${authDateFormatted}. Do you agree to this payment? Please be advised the next regularly scheduled payment due date is on ${nextDateFormatted} in the amount of ${nextMoney}. If you have any additional questions, please contact our customer care team at ${resolvedPhone}.`;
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

  const cleanLast4 = String(lastFour || '').replace(/\D/g, '');
  const requiredFields = [
    { el: $('rp-customer-name'), label: 'Customer Full Name', valid: Boolean(String(customerName || '').trim()) },
    { el: $('rp-orig-date'), label: 'Original Payment Due Date', valid: Boolean(responseDate(origDate)) },
    { el: $('rp-new-date'), label: 'Rescheduled Payment Date', valid: Boolean(responseDate(newDate)) },
    { el: $('rp-amount'), label: 'Rescheduled Payment Amount ($)', valid: Boolean(responseAmount(amount)) },
    { el: $('rp-last4'), label: 'Account / Card Ending In (Last 4)', valid: cleanLast4.length === 4 },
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
  const methodType = payType === 'debit card' ? 'debit card' : 'bank account';
  const digits = String(lastFour || '').replace(/\D/g, '');
  const resolvedPhone = String(phone || '').trim() || defaultBrandPhones[dba] || '';

  if (!customer || !dba || !payMoney || !debitFormatted || !/^\d{4}$/.test(digits) || !authFormatted) {
    return '';
  }

  return `You ${customer} have agreed to make a payment to ${dba} in the amount of ${payMoney} on ${debitFormatted} via your ${methodType} ending in ${digits}. You are authorizing this transaction on ${authFormatted}. Do you agree to this payment?(say yes)`;
}

function makePendingPifStage3({ dbaName, phone } = {}) {
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  const resolvedPhone = String(phone || '').trim() || defaultBrandPhones[dba] || '';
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
  const customer = String(name || '').trim().replace(/\s+/g, ' ');
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  const payMoney = responseAmount(paymentAmount);
  const debitFormatted = formatSkipPaymentDate(debitDate);
  const authFormatted = formatSkipPaymentDate(authDate);
  const payTypeMap = {
    'bank account': 'Bank Account',
    'debit card': 'Debit Card',
    "cashier's check": "Cashier's Check",
    'money order': 'Money Order'
  };
  const methodLabel = payTypeMap[String(payType || '').toLowerCase()] || 'Bank Account';
  if (!customer || !dba || !payMoney || !debitFormatted || !authFormatted) return '';
  return `Today I am scheduling your request to pay this loan in full. You ${customer} have agreed to make a payment to ${dba} in the amount of ${payMoney} on ${debitFormatted} via your ${methodLabel}. You are authorizing this transaction on ${authFormatted}. Please say (Yes) if you agree to this payment.`;
}

function makePendingPifV2Stage2() {
  return 'Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification.';
}

function makePendingPifV2Stage3({ dbaName, phone } = {}) {
  const dba = String(dbaName || '').trim() || ($('pay-brand')?.value || payoffBrands[0]);
  const resolvedPhone = String(phone || '').trim() || defaultBrandPhones[dba] || '';
  if (!resolvedPhone) return '';
  return `If you have any additional questions, please contact our Customer Care Team at ${resolvedPhone}.`;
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
  const payType = $('pp-pay-type')?.value || 'bank account';
  const lastFour = $('pp-lastfour')?.value || '';
  const authDate = $('pp-auth-date')?.value || '';
  const dbaName = $('pp-dba')?.value || ($('pay-brand')?.value || payoffBrands[0]);
  const phone = $('pp-phone')?.value || defaultBrandPhones[dbaName] || '';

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

  const requiredFields = [
    { el: $('pp-name'), label: 'Customer Name', valid: Boolean(String(name).trim()) },
    { el: $('pp-pif-amount'), label: 'PIF Amount ($)', valid: Boolean(responseAmount(pifAmount)) },
    { el: $('pp-pending-amount'), label: 'Pending Payment Amount ($)', valid: Boolean(responseAmount(pendingAmount)) },
    { el: $('pp-debit-date'), label: 'Date Account Will Be Debited', valid: Boolean(formatSkipPaymentDate(debitDate)) },
    { el: $('pp-lastfour'), label: 'Account / Card Last 4 Digits', valid: /^\d{4}$/.test(String(lastFour).replace(/\D/g, '')) },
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
  'pp-debit-date', 'pp-pay-type', 'pp-lastfour',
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
      markChatStageCopied(fullBtnId);
      $(fullBtnId).textContent = 'Copied!';
      setTimeout(() => { if ($(fullBtnId)) $(fullBtnId).textContent = 'Copy Full Script'; }, 1600);
    };
  }
}

let ppAdjustmentConfirmed = false;
let ppCurrentAdjustmentNotation = '';
let ppAppliedManagedFee = '';
let ppAdjManualState = null; // null = auto, true = expanded, false = collapsed
let prevPpDiffNonZero = false;

function updatePendingPifFeeCalculator() {
  const pifAmount = $('pp-pif-amount')?.value;
  const epicAmount = $('pp-epicamount')?.value;
  const origInterest = $('pp-originterest')?.value;

  const pifCents = parseCents(pifAmount);
  const epicCents = parseCents(epicAmount);
  const diffCents = (pifCents !== null && epicCents !== null) ? (epicCents - pifCents) : 0;

  const diffBadge = $('pp-diff-badge');
  const diffFormula = $('pp-diff-calc-formula');
  const diffNote = $('pp-diff-calc-note');
  const jumpBtn = $('pp-calc-fee-jump');
  const adjBox = $('pp-interest-adj-box');

  if (diffBadge && diffFormula && diffNote) {
    if (pifCents !== null && epicCents !== null) {
      diffBadge.textContent = formatCurrency(diffCents);
      diffFormula.textContent = `EpicLoan (${formatCurrency(epicCents)}) − Today's PIF (${formatCurrency(pifCents)})`;
      if (diffCents === 0) {
        diffBadge.className = 'diff-badge diff-zero';
        diffNote.textContent = 'Amounts match';
        diffNote.className = 'diff-calc-status';
        if (jumpBtn) jumpBtn.hidden = true;
      } else if (diffCents > 0) {
        diffBadge.className = 'diff-badge diff-over';
        diffNote.textContent = 'EpicLoan is higher (Adjustment needed)';
        diffNote.className = 'diff-calc-status status-over';
        if (jumpBtn) jumpBtn.hidden = false;
      } else {
        diffBadge.className = 'diff-badge diff-under';
        diffNote.textContent = 'EpicLoan is lower';
        diffNote.className = 'diff-calc-status status-under';
        if (jumpBtn) jumpBtn.hidden = true;
      }
    } else if (pifCents !== null) {
      diffBadge.textContent = '$0.00';
      diffBadge.className = 'diff-badge';
      diffFormula.textContent = `Today's PIF (${formatCurrency(pifCents)}) - Enter EpicLoan amount to compare`;
      diffNote.textContent = 'Awaiting EpicLoan amount';
      diffNote.className = 'diff-calc-status';
      if (jumpBtn) jumpBtn.hidden = true;
    } else {
      diffBadge.textContent = '$0.00';
      diffBadge.className = 'diff-badge';
      diffFormula.textContent = `EpicLoan ($0.00) − Today's PIF ($0.00)`;
      diffNote.textContent = 'Enter amounts above';
      diffNote.className = 'diff-calc-status';
      if (jumpBtn) jumpBtn.hidden = true;
    }
  }

  const isDiffNonZero = (pifCents !== null && epicCents !== null && diffCents > 0);
  if (adjBox) {
    if (isDiffNonZero && !prevPpDiffNonZero && ppAdjManualState === null) {
      adjBox.open = true;
    } else if (!isDiffNonZero && prevPpDiffNonZero && ppAdjManualState === null) {
      adjBox.open = false;
    }
  }
  prevPpDiffNonZero = isDiffNonZero;
  if (typeof syncChatFormDrawers === 'function') syncChatFormDrawers();

  const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
  const procDiffEl = $('pp-adj-proc-diff');
  const adjInterestEl = $('pp-adj-interest-val');
  const adjBadgeEl = $('pp-adj-interest-badge');
  const redIndicator = $('pp-adj-red-indicator');
  const redGuidanceBox = $('pp-adj-red-guidance-box');
  const redFeeEl = $('pp-adj-red-fee');
  const redDiffEl = $('pp-adj-red-diff');
  const guidanceAmtEl = $('pp-adj-guidance-amount-val');
  const notationCodeEl = $('pp-adj-notation-code');
  const notationStatusEl = $('pp-adj-notation-status');
  const copyFeeBtn = $('pp-copy-fee-notation');
  const copyAdjFeeIconBtn = $('pp-copy-adj-fee-btn');
  const applyBtn = $('pp-adj-apply-btn');
  const applyLabel = $('pp-adj-apply-label');
  const clearBtn = $('pp-adj-clear-btn');

  if (procDiffEl) {
    procDiffEl.textContent = (pifCents !== null && epicCents !== null) ? formatCurrency(diffCents) : '$0.00';
  }

  if (adjResult.valid) {
    ppCurrentAdjustmentNotation = adjResult.notation;
    const formattedAdj = formatCurrency(adjResult.adjCents);
    if (adjInterestEl) adjInterestEl.textContent = formattedAdj;
    if (adjBadgeEl) {
      adjBadgeEl.textContent = formattedAdj;
      adjBadgeEl.className = `diff-badge ${adjResult.statusClass === 'red' ? 'adj-red' : 'adj-green'}`;
    }
    if (redIndicator) redIndicator.hidden = adjResult.statusClass !== 'red';

    if (adjResult.statusClass === 'red') {
      const origCents = parseCents(origInterest);
      if (redGuidanceBox) redGuidanceBox.hidden = false;
      if (guidanceAmtEl) guidanceAmtEl.textContent = formattedAdj;
      if (redFeeEl && origCents !== null) redFeeEl.textContent = formatCurrency(origCents);
      if (redDiffEl) redDiffEl.textContent = formatCurrency(adjResult.diffCents);
      if (adjBox) adjBox.classList.add('adj-state-red');
      if (adjBox) adjBox.classList.remove('adj-state-green');
    } else {
      if (redGuidanceBox) redGuidanceBox.hidden = true;
      if (adjBox) adjBox.classList.add('adj-state-green');
      if (adjBox) adjBox.classList.remove('adj-state-red');
    }

    if (notationCodeEl) {
      notationCodeEl.textContent = `Adjusted Fee: ${adjResult.notation}`;
      notationCodeEl.className = `adj-notation-pill ${adjResult.statusClass}`;
    }
    if (notationStatusEl) notationStatusEl.textContent = adjResult.message;
    if (copyFeeBtn) copyFeeBtn.disabled = false;
    if (copyAdjFeeIconBtn) copyAdjFeeIconBtn.disabled = false;
    if (applyBtn) applyBtn.disabled = false;
  } else {
    ppCurrentAdjustmentNotation = '';
    if (ppAdjustmentConfirmed) {
      ppAdjustmentConfirmed = false;
      ppAppliedManagedFee = '';
    }
    if (adjInterestEl) adjInterestEl.textContent = '$0.00';
    if (adjBadgeEl) {
      adjBadgeEl.textContent = '$0.00';
      adjBadgeEl.className = 'diff-badge adj-neutral';
    }
    if (redIndicator) redIndicator.hidden = true;
    if (redGuidanceBox) redGuidanceBox.hidden = true;
    if (adjBox) adjBox.classList.remove('adj-state-red', 'adj-state-green');
    if (notationCodeEl) {
      notationCodeEl.textContent = adjResult.hasInput ? adjResult.message : 'Enter original interest fee';
      notationCodeEl.className = 'adj-notation-pill neutral';
    }
    if (notationStatusEl) {
      notationStatusEl.textContent = adjResult.hasInput
        ? 'Check your EpicLoan and Original Interest inputs above.'
        : 'Notation rule: Enter EpicLoan amount & Original Interest Fee to compute adjustment';
    }
    if (copyFeeBtn) copyFeeBtn.disabled = true;
    if (copyAdjFeeIconBtn) copyAdjFeeIconBtn.disabled = true;
    if (applyBtn) applyBtn.disabled = true;
  }

  if (ppAdjustmentConfirmed && adjResult.valid) {
    ppAppliedManagedFee = adjResult.notation;
    if (applyBtn) applyBtn.classList.add('applied');
    if (applyLabel) applyLabel.textContent = 'Applied to Notation ✓';
    if (clearBtn) clearBtn.hidden = false;
  } else {
    if (applyBtn) applyBtn.classList.remove('applied');
    if (applyLabel) applyLabel.textContent = 'Confirm & Apply to Note';
    if (clearBtn) clearBtn.hidden = Boolean(!origInterest || origInterest === '$');
  }

  return adjResult;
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
    managedFees: ppAppliedManagedFee,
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

for (const id of ['pp-epicamount', 'pp-originterest', 'pp-method', 'pp-dc-dispute', 'pp-ach-policy', 'pp-disclosure', 'pp-pending-notify', 'pp-authemail']) {
  if ($(id)) {
    $(id).addEventListener('input', updatePendingPifNotation);
    $(id).addEventListener('change', updatePendingPifNotation);
  }
}

if ($('pp-calc-fee-jump')) {
  $('pp-calc-fee-jump').onclick = () => {
    const box = $('pp-interest-adj-box');
    if (box) {
      box.open = true;
      ppAdjManualState = true;
    }
    const origEl = $('pp-originterest');
    if (origEl) {
      origEl.focus();
      origEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
}

if ($('pp-interest-adj-box')) {
  $('pp-interest-adj-box').addEventListener('toggle', () => {
    if (!isRestoringChatSlot) {
      ppAdjManualState = $('pp-interest-adj-box').open;
    }
  });
}

if ($('pp-adj-apply-btn')) {
  $('pp-adj-apply-btn').onclick = () => {
    const origInterest = $('pp-originterest')?.value;
    const pifAmount = $('pp-pif-amount')?.value;
    const epicAmount = $('pp-epicamount')?.value;
    const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
    if (!adjResult.valid) return;

    ppAdjustmentConfirmed = !ppAdjustmentConfirmed;
    ppAppliedManagedFee = ppAdjustmentConfirmed ? adjResult.notation : '';
    updatePendingPifNotation();
  };
}

if ($('pp-adj-clear-btn')) {
  $('pp-adj-clear-btn').onclick = () => {
    if ($('pp-originterest')) $('pp-originterest').value = '$';
    ppAdjustmentConfirmed = false;
    ppAppliedManagedFee = '';
    ppAdjManualState = null;
    updatePendingPifNotation();
    $('pp-originterest')?.focus();
  };
}

async function copyPendingPifAdjustedFeeAmount(btnEl, labelEl, defaultLabel) {
  const amtEl = $('pp-adj-interest-val');
  const amtText = amtEl ? amtEl.textContent.trim() : '';
  if (!amtText || amtText === '$0.00' || !ppCurrentAdjustmentNotation) return;
  try {
    await navigator.clipboard.writeText(amtText);
  } catch {
    const tempInput = document.createElement('input');
    tempInput.value = amtText;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
  }
  if (labelEl) {
    labelEl.textContent = 'Copied!';
    setTimeout(() => {
      if (labelEl) labelEl.textContent = defaultLabel;
    }, 1800);
  } else if (btnEl) {
    btnEl.classList.add('copied');
    setTimeout(() => btnEl.classList.remove('copied'), 1500);
  }
}

if ($('pp-copy-fee-notation')) {
  $('pp-copy-fee-notation').onclick = () => copyPendingPifAdjustedFeeAmount($('pp-copy-fee-notation'), $('pp-copy-fee-label'), 'Copy Fee Notation');
}
if ($('pp-copy-adj-fee-btn')) {
  $('pp-copy-adj-fee-btn').onclick = () => copyPendingPifAdjustedFeeAmount($('pp-copy-adj-fee-btn'), $('pp-copy-adj-fee-label'), 'Copy');
}
if ($('pp-copy-adj-fee-direct-btn')) {
  $('pp-copy-adj-fee-direct-btn').onclick = () => copyPendingPifAdjustedFeeAmount($('pp-copy-adj-fee-direct-btn'), $('pp-copy-adj-direct-label'), 'Copy Adjusted Fee');
}
if ($('copy-pp-pif-notation')) {
  $('copy-pp-pif-notation').onclick = () => copyNotationOutput('pp-pif-notation-output', 'copy-pp-pif-notation', 'Copy Notation', 'pending-pif');
}
for (const id of ['pay-epicamount', 'pay-originterest', 'pay-method', 'pay-dc-dispute', 'pay-ach-policy', 'pay-disclosure', 'pay-pending', 'pay-authemail']) {
  if ($(id)) {
    $(id).addEventListener('input', updatePayoffNotation);
    $(id).addEventListener('change', updatePayoffNotation);
  }
}

if ($('pay-adj-apply-btn')) {
  $('pay-adj-apply-btn').onclick = () => {
    const origInterest = $('pay-originterest')?.value;
    const pifAmount = $('pay-amount')?.value;
    const epicAmount = $('pay-epicamount')?.value;
    const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
    if (!adjResult.valid) return;

    payAdjustmentConfirmed = !payAdjustmentConfirmed;
    payAppliedManagedFee = payAdjustmentConfirmed ? adjResult.notation : '';
    updatePayoffNotation();
  };
}

if ($('pay-adj-clear-btn')) {
  $('pay-adj-clear-btn').onclick = () => {
    if ($('pay-originterest')) $('pay-originterest').value = '$';
    payAdjustmentConfirmed = false;
    payAppliedManagedFee = '';
    payAdjManualState = null;
    updatePayoffNotation();
    $('pay-originterest')?.focus();
  };
}

let payFeeTimer;
if ($('pay-copy-fee-notation')) {
  $('pay-copy-fee-notation').onclick = async () => {
    if (!payCurrentAdjustmentNotation) return;
    try {
      await navigator.clipboard.writeText(payCurrentAdjustmentNotation);
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = payCurrentAdjustmentNotation;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }
    const label = $('pay-copy-fee-label');
    if (label) {
      label.textContent = 'Copied!';
      clearTimeout(payFeeTimer);
      payFeeTimer = setTimeout(() => {
        if ($('pay-copy-fee-label')) $('pay-copy-fee-label').textContent = 'Copy Fee Notation';
      }, 1800);
    }
  };
}

if ($('pay-copy-adj-fee-btn')) $('pay-copy-adj-fee-btn').onclick = copyPayAdjustedFeeAmount;
if ($('pay-copy-adj-fee-direct-btn')) $('pay-copy-adj-fee-direct-btn').onclick = copyPayAdjustedFeeAmount;
if ($('pay-calc-fee-jump')) {
  $('pay-calc-fee-jump').onclick = () => {
    payAdjManualState = 'open';
    const box = $('pay-interest-adj-box');
    if (box) {
      box.open = true;
      box.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
    }
    $('pay-originterest')?.focus();
  };
}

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
  if ($('pay-phone')) $('pay-phone').value = brandPhones[$('pay-brand').value] || '';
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

// ─── Brand Quick-Ref Strip & EpicLoan Paste-and-Parse ───────────────────────
const brandQuickRefData = {
  'Minto Money': {
    primaryColor: '#7CE878',
    secondaryColor: '#1B9CFC',
    textOnPrimary: '#1A1A1A',
    logoPath: 'assets/brands/minto-money.svg',
    logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M4 25V9.5L11.5 18L16 12.5" stroke="#7CE878" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M11.5 18L16 12.5L20.5 18" stroke="#F59E0B" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 12.5L20.5 18L28 9.5V25" stroke="#1B9CFC" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="16" cy="7.2" r="2.2" fill="#FACC15"/></svg>',
    fraudPhone: '(800) 524-7582',
    collectionsPhone: '(844) 496-4686',
    supportEmail: 'customerservice@mintomoney.com',
    memberLoginUrl: 'https://members.mintomoney.com/Account/SLogin',
    mailingAddress: 'Minto Financial d/b/a Minto Money\nPO Box 58112\nMinto, AK 99758',
    cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit before 5:00 PM CT',
    hours: 'Mon–Fri 8:00 AM – 8:00 PM ET',
    note: 'Verify 4-digit account mask and read ACH/Debit payoff disclosure verbatim before submitting PIF. Same-day debit posts immediately; ACH clears next business day.'
  },
  'Birch Lending': {
    primaryColor: '#0D422C',
    secondaryColor: '#166544',
    textOnPrimary: '#FFFFFF',
    logoPath: 'assets/brands/birch-lending.svg',
    logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M7 5h10.5c3.6 0 6 2 6 5.2 0 2.1-1.2 3.8-3.1 4.5 2.4.7 3.9 2.6 3.9 5.1 0 3.5-2.7 5.7-6.8 5.7H7V5z" fill="#0D422C"/><rect x="10.5" y="7" width="2.4" height="16.5" fill="#FFFFFF"/><rect x="16.2" y="7" width="2.2" height="16.5" fill="#FFFFFF"/><path d="M10.5 10h2.4M10.5 15h2.4M10.5 20h2.4M16.2 12h2.2M16.2 18h2.2" stroke="#1A1A1A" stroke-width="1.3"/></svg>',
    fraudPhone: '(800) 485-5795',
    collectionsPhone: '(877) 652-4724',
    supportEmail: 'customerservice@birchlending.com',
    memberLoginUrl: 'https://members.birchlending.com/Account/SLogin',
    mailingAddress: 'Tolovana Financial dba Birch Lending\nPO Box 58020\nMinto, Alaska 99758',
    cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit available',
    hours: 'Mon–Fri 8:00 AM – 8:00 PM ET',
    note: 'Confirm customer authorization date and processing date match EpicLoan payoff quote. Use Interest Fee Adjustment calculator if EpicLoan processing amount differs.'
  },
  'Three Sticks Lending': {
    primaryColor: '#C96928',
    secondaryColor: '#1A1A1A',
    textOnPrimary: '#FFFFFF',
    logoPath: 'assets/brands/three-sticks.svg',
    logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><line x1="2.5" y1="24.5" x2="8.5" y2="24.5" stroke="#1A1A1A" stroke-width="2" stroke-linecap="round"/><line x1="23.5" y1="24.5" x2="29.5" y2="24.5" stroke="#1A1A1A" stroke-width="2" stroke-linecap="round"/><path d="M13 6L23 24.5H9L19 6" stroke="#C96928" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M16 14.5L13 24.5h6L16 14.5z" fill="#1A1A1A"/></svg>',
    fraudPhone: '(844) 335-0534',
    collectionsPhone: '(877) 498-1024',
    supportEmail: 'customerservice@threestickslending.com',
    memberLoginUrl: 'https://members.threestickslending.com/',
    mailingAddress: 'AFS CS dba Three Sticks Lending\n27565 Research Park Drive, Suite #2\nMission, SD 57555',
    cutoff: 'ACH Next Biz Day (4:00 PM CT) • Weekend/Holiday shifts to next biz day',
    hours: 'Mon–Fri 8:00 AM – 8:00 PM ET',
    note: 'Always verify pending ACH payments before quoting final PIF balance; mark Pending Payment Notification as NA when no pending draft exists.'
  },
  'Willow Lake Lending': {
    primaryColor: '#1E6B7B',
    secondaryColor: '#489FB5',
    textOnPrimary: '#FFFFFF',
    logoPath: 'assets/brands/willow-lake.svg',
    logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13.5" fill="#1E6B7B" stroke="#489FB5" stroke-width="1.5"/><path d="M16 7.5c-4.8 0-8.2 3.4-8.2 7.8 0 1.4.4 2.7 1 3.7M16 7.5c4.8 0 8.2 3.4 8.2 7.8 0 1.4-.4 2.7-1 3.7M12.2 10.5c-1.3 2-1.8 4.8-1.5 7.5M19.8 10.5c1.3 2 1.8 4.8 1.5 7.5" stroke="#A7F3D0" stroke-width="1.6" stroke-linecap="round"/><path d="M16 12v9.5" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round"/><path d="M7.5 23.2c2.5 1 5.5 1 8.5 0 3-1 6-1 8.5 0" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round"/></svg>',
    fraudPhone: '(844) 828-5253',
    collectionsPhone: '(877) 886-5253',
    supportEmail: 'customerservice@willowlakelending.com',
    memberLoginUrl: 'https://members.willowlakelending.com/Account/SLogin',
    mailingAddress: 'Willow Lake Lending\n27565 Research Park Drive, Suite #9\nMission, SD 57555',
    cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit available',
    hours: 'Mon–Fri 8:00 AM – 8:00 PM ET',
    note: 'Ensure customer care routing line (855) 857-5253 is included in Chat Desk follow-up script and verify verbal/written consent.'
  },
  'Deer Creek Lending': {
    primaryColor: '#F2545B',
    secondaryColor: '#F78852',
    textOnPrimary: '#FFFFFF',
    logoPath: 'assets/brands/deer-creek.svg',
    logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="15.5" r="10.5" fill="#F2545B"/><path d="M12.5 25v-5.5l-1.5-3 2.5-1.5 1-3.5-2.5-3M16 11.5l1.5 3.5 2.5 1.5-1.5 3V25M17.5 11.5l2.5-3M14.5 11.5l-1-2.5M18.5 11.5l1-2.5" stroke="#1A1A1A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    fraudPhone: '(877) 604-3337',
    collectionsPhone: '(877) 655-3337',
    supportEmail: 'customerservice@deercreeklending.com',
    memberLoginUrl: 'https://members.deercreeklending.com/Account/SLogin',
    mailingAddress: 'Deer Creek Lending\n21977 Hwy 79 - 657\nSanta Ysabel, CA 92070',
    cutoff: 'ACH Next Biz Day (4:00 PM CT) • Weekend/Holiday shifts to next biz day',
    hours: 'Mon–Fri 8:00 AM – 8:00 PM ET',
    note: 'Confirm payoff effective date against business-day calendar (skips weekends and federal holidays) and document Managed Fee variance when applicable.'
  },
  'Desert Ridge Lending': {
    primaryColor: '#C61D4B',
    secondaryColor: '#29172B',
    textOnPrimary: '#FFFFFF',
    logoPath: 'assets/brands/desert-ridge.svg',
    logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="13.5" r="7.5" fill="#C61D4B"/><path d="M4 25.5L11.5 15.5L16.5 21L21.5 13.5L28 25.5H4Z" fill="#29172B"/></svg>',
    fraudPhone: '(866) 701-3778',
    collectionsPhone: '(844) 618-3778',
    supportEmail: 'customerservice@desertridgelending.com',
    memberLoginUrl: 'https://members.desertridgelending.com/account/slogin',
    mailingAddress: 'Desert Ridge Lending\n21977 Hwy 79 #717\nSanta Ysabel, CA 92070',
    cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit available',
    hours: 'Mon–Fri 8:00 AM – 8:00 PM ET',
    note: 'Confirm 4-digit bank/card ending digits, read payoff authorization script, and send payment authorization email immediately after submission.'
  },
  'Rise Up Lending': {
    primaryColor: '#0E3D46',
    secondaryColor: '#BE6223',
    textOnPrimary: '#FFFFFF',
    logoPath: 'assets/brands/rise-up.svg',
    logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M16 4.5V8M10.5 6.5L12.5 9M21.5 6.5L19.5 9M7.5 10.5L10.5 11.5" stroke="#BE6223" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="12" r="2.1" fill="#BE6223"/><rect x="14.3" y="15.5" width="3.4" height="10" rx="1.5" fill="#0E3D46"/><path d="M5 25.5V16h4.2c1.8 0 3 1 3 2.6 0 1.4-.9 2.3-2.3 2.5l2.6 4.4M20.5 16v6.2c0 2 1.3 3.3 3.2 3.3s3.2-1.3 3.2-3.3V16" stroke="#0E3D46" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    fraudPhone: '(800) 916-9345',
    collectionsPhone: '(855) 680-7473',
    supportEmail: 'customerservice@riseuplending.com',
    memberLoginUrl: 'https://members.riseuplending.com/',
    mailingAddress: 'Inazin Lending dba Rise Up Lending\nPO Box 636\nFt. Thompson, SD 57339',
    cutoff: 'ACH Next Biz Day (4:00 PM CT) • Same-Day Debit available',
    hours: 'Mon–Fri 8:00 AM – 8:00 PM ET',
    note: 'Double-check quote expiration date on PIF Quotes and confirm customer decision before pasting EpicLoan notation.'
  },
  'River Valley': {
    primaryColor: '#2C3947',
    secondaryColor: '#687786',
    textOnPrimary: '#FFFFFF',
    logoPath: 'assets/brands/river-valley.svg',
    logoSvg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="13.5" fill="#2C3947" stroke="#687786" stroke-width="1.5"/><path d="M18.5 5.5c-5 2.5-7 6-2.5 9.5s2.5 7-4 11.5" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/></svg>',
    fraudPhone: '(800) 485-8941',
    collectionsPhone: '(833) 907-4837',
    supportEmail: 'customerservice@rivervalleyloans.com',
    memberLoginUrl: 'https://members.rivervalleyloans.com/Account/SLogin',
    mailingAddress: 'Wahido Lending DBA River Valley Loans\nP.O. Box 222\nFt. Thompson, SD 57339',
    cutoff: 'ACH Next Biz Day (4:00 PM CT) • Weekend/Holiday shifts to next biz day',
    hours: 'Mon–Fri 8:00 AM – 8:00 PM ET',
    note: 'Verify servicing line (833) 987-4837, confirm account last 4, and document all 9 lines of PAY IN FULL notation in EpicLoan.'
  }
};

function getBrandQuickRef(brand) {
  const activeBrand = payoffBrands.includes(brand) ? brand : payoffBrands[0];
  const meta = brandQuickRefData[activeBrand] || brandQuickRefData[payoffBrands[0]];
  const phone = (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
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

function renderBrandQuickRefStrip(containerEl, brand, { includeSelector = false } = {}) {
  if (!containerEl) return;
  const info = getBrandQuickRef(brand);
  containerEl.dataset.brand = info.brand;
  applyBrandThemeVars(containerEl, info);

  if (typeof document === 'undefined' || typeof document.createElement !== 'function') {
    containerEl.textContent = `${info.brand} | ${info.phone} | ${info.cutoff} | ${info.hours} | ${info.note}`;
    return;
  }

  const prevExpanded = containerEl.dataset.expanded === 'true';
  containerEl.replaceChildren();

  const row = document.createElement('div');
  row.className = 'quickref-row';

  if (includeSelector) {
    const label = document.createElement('label');
    label.className = 'quickref-brand-picker';
    const logoNode = createBrandLogoNode(info, 16);
    if (logoNode) label.appendChild(logoNode);
    const select = document.createElement('select');
    select.id = 'notes-brand-select';
    select.className = 'config-select quickref-brand-select';
    select.setAttribute('aria-label', 'Active Servicing Brand');
    for (const b of payoffBrands) {
      const opt = document.createElement('option');
      opt.value = b;
      opt.textContent = b;
      if (b === info.brand) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => {
      syncBrandQuickRefStrips(select.value);
    });
    label.appendChild(select);
    row.appendChild(label);
  } else {
    const brandBadge = document.createElement('span');
    brandBadge.className = 'quickref-brand-badge';
    const logoNode = createBrandLogoNode(info, 15);
    if (logoNode) brandBadge.appendChild(logoNode);
    const nameSpan = document.createElement('span');
    nameSpan.textContent = info.brand;
    brandBadge.appendChild(nameSpan);
    row.appendChild(brandBadge);
  }

  const phoneBtn = document.createElement('button');
  phoneBtn.type = 'button';
  phoneBtn.className = 'quickref-pill quickref-phone-btn';
  phoneBtn.title = `Copy ${info.brand} Customer Care phone`;
  phoneBtn.textContent = `${info.phone} • Copy`;
  phoneBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(info.phone);
    } catch { }
    phoneBtn.textContent = `${info.phone} • Copied!`;
    setTimeout(() => { phoneBtn.textContent = `${info.phone} • Copy`; }, 1500);
  });
  row.appendChild(phoneBtn);

  const cutoffPill = document.createElement('span');
  cutoffPill.className = 'quickref-pill';
  cutoffPill.textContent = info.cutoff;
  row.appendChild(cutoffPill);

  const hoursPill = document.createElement('span');
  hoursPill.className = 'quickref-pill quickref-hours';
  hoursPill.textContent = info.hours;
  row.appendChild(hoursPill);

  const noteSnippet = document.createElement('span');
  noteSnippet.className = 'quickref-note-snippet';
  noteSnippet.textContent = info.note;
  row.appendChild(noteSnippet);

  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button';
  toggleBtn.className = 'quickref-toggle-btn';
  toggleBtn.setAttribute('aria-expanded', prevExpanded ? 'true' : 'false');
  toggleBtn.textContent = prevExpanded ? 'Details ▴' : 'Details ▾';

  const detailsBox = document.createElement('div');
  detailsBox.className = 'quickref-details';
  detailsBox.hidden = !prevExpanded;
  detailsBox.textContent = `${info.brand} Servicing Note: ${info.note}`;

  toggleBtn.addEventListener('click', () => {
    const nextExpanded = detailsBox.hidden;
    detailsBox.hidden = !nextExpanded;
    containerEl.dataset.expanded = nextExpanded ? 'true' : 'false';
    toggleBtn.setAttribute('aria-expanded', nextExpanded ? 'true' : 'false');
    toggleBtn.textContent = nextExpanded ? 'Details ▴' : 'Details ▾';
  });

  row.appendChild(toggleBtn);
  containerEl.appendChild(row);
  containerEl.appendChild(detailsBox);
}

function syncBrandQuickRefStrips(brand) {
  const activeBrand = payoffBrands.includes(brand) ? brand : ($('pay-brand')?.value || payoffBrands[0]);
  const info = getBrandQuickRef(activeBrand);
  if ($('pay-brand') && $('pay-brand').value !== activeBrand) {
    $('pay-brand').value = activeBrand;
    if ($('pay-phone')) $('pay-phone').value = brandPhones[activeBrand] || defaultBrandPhones[activeBrand] || '';
    if (typeof phoneNote === 'function') phoneNote();
    if (typeof updateResponses === 'function') updateResponses();
  }
  const activeBrandPhone = (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
  if ($('rescind-dba')) $('rescind-dba').value = activeBrand;
  if ($('rescind-phone')) $('rescind-phone').value = activeBrandPhone;
  if ($('ar-dba')) $('ar-dba').value = activeBrand;
  if ($('sp-phone')) $('sp-phone').value = activeBrandPhone;
  if ($('tp-phone')) $('tp-phone').value = activeBrandPhone;
  if ($('rp-phone')) $('rp-phone').value = activeBrandPhone;
  if ($('pp-dba')) $('pp-dba').value = activeBrand;
  if ($('pp-phone')) $('pp-phone').value = activeBrandPhone;
  if (typeof updateRescind === 'function' && $('rescind-view') && !$('rescind-view').hidden) updateRescind();
  if (typeof updateAchReinstatement === 'function' && $('ach-reinstatement-view') && !$('ach-reinstatement-view').hidden) updateAchReinstatement();
  if (typeof updateSkipPayment === 'function' && $('skip-payment-view') && !$('skip-payment-view').hidden) updateSkipPayment();
  if (typeof updateTakePayment === 'function' && $('take-payment-view') && !$('take-payment-view').hidden) updateTakePayment();
  if (typeof updateReschedulePayment === 'function' && $('reschedule-payment-view') && !$('reschedule-payment-view').hidden) updateReschedulePayment();
  if (typeof updatePendingPif === 'function' && $('pending-pif-view') && !$('pending-pif-view').hidden) updatePendingPif();
  applyBrandThemeVars($('payoff-brand-toolbar'), info);
  applyBrandThemeVars($('chat-session-brand-row'), info);
  if ($('chat-brand-logo-badge')) {
    if ($('chat-brand-logo-badge').dataset) $('chat-brand-logo-badge').dataset.brand = info.brand;
    if (typeof $('chat-brand-logo-badge').innerHTML !== 'undefined') {
      $('chat-brand-logo-badge').innerHTML = info.logoSvg || '';
    }
  }
}

function normalizeEpicDate(raw) {
  if (!raw) return '';
  const text = String(raw).trim();
  const isoMatch = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const y = isoMatch[1];
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const usMatch = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (usMatch) {
    const m = usMatch[1].padStart(2, '0');
    const d = usMatch[2].padStart(2, '0');
    const y = usMatch[3].length === 2 ? `20${usMatch[3]}` : usMatch[3];
    return `${y}-${m}-${d}`;
  }
  return '';
}

function formatParsedDollar(rawNum) {
  if (!rawNum) return '';
  const cents = parseCents(String(rawNum).replace(/,/g, ''));
  if (!Number.isFinite(cents) || cents <= 0) return '';
  return formatCurrency(cents);
}

function parseEpicLoanSummary(rawText) {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  const result = {
    customerName: '',
    pifAmount: '',
    origInterest: '',
    lastFour: '',
    debitDate: '',
    processingDate: '',
    matchedFields: []
  };
  if (!text) return result;

  // 1. Customer Name
  const nameMatch = text.match(/(?:^|\n)\s*(?:customer\s*name|borrower\s*name|borrower|account\s*holder|customer|name)\s*[:\-]\s*([^\n\t|]+?)(?=\s{2,}|\t|\||$)/im);
  if (nameMatch) {
    const candidate = nameMatch[1].trim().replace(/\s+/g, ' ');
    if (candidate && !/^(?:n\/?a|none|unknown|payoff|pif|amount|date|acct|account)$/i.test(candidate) && !/^\$?[\d,.]+$/.test(candidate)) {
      result.customerName = candidate;
      result.matchedFields.push({ key: 'customerName', label: 'Name', display: candidate });
    }
  }

  // 2. Today's PIF / Payoff Amount
  const pifMatch = text.match(/(?:today'?s\s*pif\s*amount|pif\s*amount|total\s*payoff|payoff\s*amount|payoff\s*quote|payoff\s*balance)\s*[:\-]?\s*\$?\s*([\d,]+(?:\.\d{1,2})?)/i)
    || (/\b(?:payoff|pif)\b/i.test(text) ? text.match(/\$\s*([\d,]+\.\d{2})/) : null);
  if (pifMatch) {
    const formatted = formatParsedDollar(pifMatch[1]);
    if (formatted) {
      result.pifAmount = formatted;
      result.matchedFields.push({ key: 'pifAmount', label: 'PIF Amount', display: formatted });
    }
  }

  // 3. Original Interest Fee
  const intMatch = text.match(/(?:original\s*(?:epicloan\s*)?interest(?:\s*fee)?|accrued\s*interest|interest\s*fee|finance\s*charge|interest\s*accrued)\s*[:\-]?\s*\$?\s*([\d,]+(?:\.\d{1,2})?)/i);
  if (intMatch) {
    const formatted = formatParsedDollar(intMatch[1]);
    if (formatted) {
      result.origInterest = formatted;
      result.matchedFields.push({ key: 'origInterest', label: 'Interest Fee', display: formatted });
    }
  }

  // 4. Account Last 4
  const last4Match = text.match(/(?:account\s*ending\s*in|checking\s*ending\s*in|savings\s*ending\s*in|ending\s*in|last\s*4(?:\s*digits)?|acct\s*#?|account\s*#?)\s*[:\-#]?\s*(?:\.{2,}|\*{2,}|x{2,})?\s*(\d{4})\b/i)
    || text.match(/(?:\*{3,4}|\.{3})\s*(\d{4})\b/);
  if (last4Match) {
    result.lastFour = last4Match[1];
    result.matchedFields.push({ key: 'lastFour', label: 'Last 4', display: last4Match[1] });
  }

  // 5. Dates (ACH Debit / Due Date & Processing Date)
  const debitMatch = text.match(/(?:ach\s*debit\s*date|debit\s*date|payment\s*date|next\s*due\s*date|due\s*date)\s*[:\-]?\s*(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i);
  if (debitMatch) {
    const iso = normalizeEpicDate(debitMatch[1]);
    if (iso) {
      result.debitDate = iso;
      result.matchedFields.push({ key: 'debitDate', label: 'Debit Date', display: iso });
    }
  }

  const procMatch = text.match(/(?:pif\s*processing\s*date|processing\s*date|effective\s*date)\s*[:\-]?\s*(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}\/\d{1,2}\/\d{2,4})/i);
  if (procMatch) {
    const iso = normalizeEpicDate(procMatch[1]);
    if (iso) {
      result.processingDate = iso;
      result.matchedFields.push({ key: 'processingDate', label: 'Processing Date', display: iso });
    }
  }

  return result;
}

let epicLoanToastTimer = null;
function showEpicLoanToast(message) {
  const toast = $('epicloan-extract-toast');
  if (!toast || !message) return;
  toast.textContent = message;
  toast.classList?.add('show');
  if (epicLoanToastTimer) clearTimeout(epicLoanToastTimer);
  epicLoanToastTimer = setTimeout(() => {
    toast.classList?.remove('show');
  }, 4500);
}

function applyEpicLoanSummary(parsed, targetDesk = 'chat') {
  if (!parsed || !parsed.matchedFields || parsed.matchedFields.length === 0) return false;
  const dateToUse = parsed.debitDate || parsed.processingDate;
  const procToUse = parsed.processingDate || parsed.debitDate;

  if (targetDesk === 'chat') {
    if (parsed.customerName && $('pay-name')) $('pay-name').value = parsed.customerName;
    if (parsed.pifAmount) {
      if ($('pay-amount')) $('pay-amount').value = parsed.pifAmount;
      if ($('quote-amount') && $('quote-view') && !$('quote-view').hidden) {
        $('quote-amount').value = parsed.pifAmount;
      }
    }
    if (parsed.origInterest && $('pay-originterest')) $('pay-originterest').value = parsed.origInterest;
    if (parsed.lastFour && $('pay-lastfour')) $('pay-lastfour').value = parsed.lastFour;
    if (dateToUse && $('pay-date')) {
      setDateInputValue($('pay-date'), dateToUse);
      manualPayDateSelected = true;
    }
    if (procToUse && $('quote-date') && $('quote-view') && !$('quote-view').hidden) {
      setDateInputValue($('quote-date'), procToUse);
    }
    if (typeof updatePayoffFeeCalculator === 'function') updatePayoffFeeCalculator();
    if (typeof updatePayDateWarning === 'function') updatePayDateWarning();
    if (typeof updateResponses === 'function') updateResponses();
  } else if (targetDesk === 'phone') {
    if (currentEpicNoteId === 'note-pay-in-full') {
      if (parsed.pifAmount && $('note-pifamount')) $('note-pifamount').value = parsed.pifAmount;
      if (parsed.origInterest && $('note-originterest')) $('note-originterest').value = parsed.origInterest;
      if (procToUse && $('note-procdate')) setDateInputValue($('note-procdate'), procToUse);
      if (typeof updateNotes === 'function') updateNotes();
    } else if (currentEpicNoteId) {
      const activeNote = availableEpicNotes.find(n => n.id === currentEpicNoteId);
      if (activeNote) {
        const placeholders = parseTemplatePlaceholders(activeNote.body);
        placeholders.forEach((p, idx) => {
          const lower = p.label.toLowerCase();
          let val = '';
          if (/name|customer|borrower/.test(lower) && parsed.customerName) val = parsed.customerName;
          else if ((p.type === 'currency' || /amount|payoff|pif|balance/.test(lower)) && parsed.pifAmount) val = parsed.pifAmount;
          else if (/last\s*4|ending|acct|account/.test(lower) && parsed.lastFour) val = parsed.lastFour;
          else if ((p.type === 'date' || /date/.test(lower)) && (procToUse || dateToUse)) val = formatDateMMDDYYYY(procToUse || dateToUse) || (procToUse || dateToUse);
          if (val) {
            setTemplateValue(activeNote.id, p.raw, val);
            if (p.type === 'date') setDateInputValue($(`dyn-field-${idx}`), val);
            else if ($(`dyn-field-${idx}`)) $(`dyn-field-${idx}`).value = val;
          }
        });
        if (typeof updateDynamicNote === 'function') updateDynamicNote(activeNote);
      }
    }
  }

  const summary = parsed.matchedFields.map(f => `${f.label} (${f.display})`).join(', ');
  showEpicLoanToast(`Extracted: ${summary}`);
  return true;
}

let epicLoanModalDesk = 'chat';
let epicLoanLastTrigger = null;
let epicLoanLastParsed = null;

function openEpicLoanPasteModal(targetDesk, triggerEl = null) {
  epicLoanModalDesk = targetDesk || 'chat';
  epicLoanLastTrigger = triggerEl;
  epicLoanLastParsed = null;
  const modal = $('epicloan-paste-modal');
  const input = $('epicloan-paste-input');
  const preview = $('epicloan-parse-preview');
  const applyBtn = $('epicloan-paste-apply');
  if (!modal || !input) return;

  input.value = '';
  if (preview) {
    preview.textContent = 'Waiting for EpicLoan text...';
    preview.classList?.remove('has-matches', 'no-matches');
  }
  if (applyBtn) applyBtn.disabled = true;
  modal.hidden = false;
  setTimeout(() => { input.focus?.(); }, 10);
}

function closeEpicLoanPasteModal() {
  const modal = $('epicloan-paste-modal');
  if (!modal || modal.hidden) return;
  modal.hidden = true;
  epicLoanLastTrigger?.focus?.();
}

function refreshEpicLoanModalPreview() {
  const input = $('epicloan-paste-input');
  const preview = $('epicloan-parse-preview');
  const applyBtn = $('epicloan-paste-apply');
  if (!input) return;
  const parsed = parseEpicLoanSummary(input.value);
  epicLoanLastParsed = parsed;
  const hasMatches = parsed.matchedFields.length > 0;
  if (applyBtn) applyBtn.disabled = !hasMatches;
  if (preview) {
    preview.classList?.toggle('has-matches', hasMatches);
    preview.classList?.toggle('no-matches', !hasMatches && Boolean(input.value.trim()));
    preview.textContent = hasMatches
      ? `Extracted: ${parsed.matchedFields.map(f => `${f.label} (${f.display})`).join(', ')}`
      : (input.value.trim() ? 'No EpicLoan fields recognized yet. Try pasting labeled lines (Customer Name, Payoff Amount, Last 4, Debit Date).' : 'Waiting for EpicLoan text...');
  }
}

if ($('chat-paste-epicloan')) {
  $('chat-paste-epicloan').addEventListener('click', () => openEpicLoanPasteModal('chat', $('chat-paste-epicloan')));
}
if ($('notes-paste-epicloan')) {
  $('notes-paste-epicloan').addEventListener('click', () => openEpicLoanPasteModal('phone', $('notes-paste-epicloan')));
}
if ($('epicloan-modal-close')) $('epicloan-modal-close').addEventListener('click', closeEpicLoanPasteModal);
if ($('epicloan-paste-cancel')) $('epicloan-paste-cancel').addEventListener('click', closeEpicLoanPasteModal);
if ($('epicloan-paste-modal')) {
  $('epicloan-paste-modal').addEventListener('click', (e) => {
    if (e.target === $('epicloan-paste-modal')) closeEpicLoanPasteModal();
  });
}
if ($('epicloan-paste-input')) {
  $('epicloan-paste-input').addEventListener('input', refreshEpicLoanModalPreview);
  $('epicloan-paste-input').addEventListener('paste', () => {
    setTimeout(refreshEpicLoanModalPreview, 0);
  });
  $('epicloan-paste-input').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeEpicLoanPasteModal();
    } else if (e.key === 'Enter' && !e.shiftKey && epicLoanLastParsed?.matchedFields?.length) {
      e.preventDefault();
      if (applyEpicLoanSummary(epicLoanLastParsed, epicLoanModalDesk)) closeEpicLoanPasteModal();
    }
  });
}
if ($('epicloan-paste-apply')) {
  $('epicloan-paste-apply').addEventListener('click', () => {
    if (applyEpicLoanSummary(epicLoanLastParsed, epicLoanModalDesk)) {
      closeEpicLoanPasteModal();
    }
  });
}
if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && $('epicloan-paste-modal') && !$('epicloan-paste-modal').hidden) {
      closeEpicLoanPasteModal();
    }
  });
}
// ─── 4-Slot Multi-Customer Chat Desk Session Tabs ───────────────────────────
const CHAT_SLOTS_STORAGE_KEY = 'jp_workspace_chat_slots_v1';
const CHAT_SLOT_COUNT = 4;
var activeChatSlotIndex = 0;
var isRestoringChatSlot = false;
var chatSlotsInitialized = false;

syncBrandQuickRefStrips($('pay-brand')?.value || payoffBrands[0]);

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
    payPhone: (typeof brandPhones !== 'undefined' && brandPhones[defaultBrand]) || defaultBrandPhones[defaultBrand] || '',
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
    rescindPhone: (typeof brandPhones !== 'undefined' && brandPhones[defaultBrand]) || defaultBrandPhones[defaultBrand] || '',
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
    spPhone: (typeof brandPhones !== 'undefined' && brandPhones[defaultBrand]) || defaultBrandPhones[defaultBrand] || '',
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
    ppPayType: 'bank account',
    ppLastFour: '',
    ppAuthDate: today,
    ppDba: defaultBrand,
    ppPhone: (typeof brandPhones !== 'undefined' && brandPhones[defaultBrand]) || defaultBrandPhones[defaultBrand] || '',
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
  const name = String(slot.payName || '').trim();
  return name ? `${name} \u2022 ${initials} \u2022 ${modeLabel}` : `${initials} \u2022 ${modeLabel}`;
}

function persistChatSlots() {
  try {
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.setItem === 'function') {
      sessionStorage.setItem(CHAT_SLOTS_STORAGE_KEY, JSON.stringify({
        activeIndex: activeChatSlotIndex,
        slots: chatSessionSlots
      }));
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
    payAdjustmentConfirmed: Boolean(payAdjustmentConfirmed),
    payCurrentAdjustmentNotation: payCurrentAdjustmentNotation || '',
    payAppliedManagedFee: payAppliedManagedFee || '',
    payAdjManualState: payAdjManualState ?? null,
    prevPayDiffNonZero: Boolean(prevPayDiffNonZero),
    quoteAmount: $('quote-amount') ? $('quote-amount').value : prev.quoteAmount,
    quoteDate: $('quote-date') ? $('quote-date').value : prev.quoteDate,
    quotePendingMode: activePayoffSubMode === 'quote-pending',
    quotePendingAmount: $('quote-pending-amount') ? $('quote-pending-amount').value : prev.quotePendingAmount,
    quotePendingDate: $('quote-pending-date') ? $('quote-pending-date').value : prev.quotePendingDate,
    quoteDecision: $('quote-decision') ? $('quote-decision').value : prev.quoteDecision,
    quotePending: $('quote-pending') ? $('quote-pending').value : prev.quotePending,
    raw: $('raw') ? $('raw').value : prev.raw,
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
    ppPayType: $('pp-pay-type') ? $('pp-pay-type').value : (prev.ppPayType || 'bank account'),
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
    ppAdjustmentConfirmed: Boolean(ppAdjustmentConfirmed),
    ppCurrentAdjustmentNotation: ppCurrentAdjustmentNotation || '',
    ppAppliedManagedFee: ppAppliedManagedFee || '',
    ppAdjManualState: ppAdjManualState ?? null,
    prevPpDiffNonZero: Boolean(prevPpDiffNonZero),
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
      $('pay-phone').value = slot.payPhone || (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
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

    payAdjustmentConfirmed = Boolean(slot.payAdjustmentConfirmed);
    payCurrentAdjustmentNotation = slot.payCurrentAdjustmentNotation || '';
    payAppliedManagedFee = slot.payAppliedManagedFee || '';
    payAdjManualState = slot.payAdjManualState ?? null;
    prevPayDiffNonZero = Boolean(slot.prevPayDiffNonZero);

    if ($('quote-amount')) $('quote-amount').value = slot.quoteAmount || '$';
    if ($('quote-date')) setDateInputValue($('quote-date'), slot.quoteDate || getUsBusinessToday());
    if ($('quote-pending-amount')) $('quote-pending-amount').value = slot.quotePendingAmount || '$';
    if ($('quote-pending-date')) setDateInputValue($('quote-pending-date'), slot.quotePendingDate ?? '', { preserveRaw: true });
    if ($('quote-decision')) $('quote-decision').value = slot.quoteDecision ?? '';
    if ($('quote-pending')) $('quote-pending').value = slot.quotePending || 'NA';

    if ($('raw')) $('raw').value = slot.raw ?? '';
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
    if ($('rescind-phone')) $('rescind-phone').value = slot.rescindPhone || (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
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
    if ($('sp-phone')) $('sp-phone').value = slot.spPhone || (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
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
    if ($('tp-phone')) $('tp-phone').value = slot.tpPhone || (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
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
    if ($('rp-phone')) $('rp-phone').value = slot.rpPhone || (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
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
    if ($('pp-pay-type')) $('pp-pay-type').value = slot.ppPayType || 'bank account';
    if ($('pp-lastfour')) $('pp-lastfour').value = slot.ppLastFour ?? '';
    if ($('pp-auth-date')) setDateInputValue($('pp-auth-date'), slot.ppAuthDate || getUsBusinessToday());
    if ($('pp-dba')) $('pp-dba').value = slot.ppDba || activeBrand;
    if ($('pp-phone')) $('pp-phone').value = slot.ppPhone || (typeof brandPhones !== 'undefined' && brandPhones[activeBrand]) || defaultBrandPhones[activeBrand] || '';
    if ($('pp-epicamount')) $('pp-epicamount').value = slot.ppEpicAmount || '$';
    if ($('pp-originterest')) $('pp-originterest').value = slot.ppOrigInterest || '$';
    if ($('pp-method')) $('pp-method').value = slot.ppMethod ?? '';
    if ($('pp-dc-dispute')) $('pp-dc-dispute').value = slot.ppDcDispute || 'NA';
    if ($('pp-ach-policy')) $('pp-ach-policy').value = slot.ppAchPolicy || 'NA';
    if ($('pp-disclosure')) $('pp-disclosure').value = slot.ppDisclosure || 'Y';
    if ($('pp-pending-notify')) $('pp-pending-notify').value = slot.ppPendingNotify || 'Y';
    if ($('pp-authemail')) $('pp-authemail').value = slot.ppAuthEmail || 'Y';
    if (typeof setPendingPifScriptVersion === 'function') setPendingPifScriptVersion(slot.ppScriptVersion || 'v1');

    ppAdjustmentConfirmed = Boolean(slot.ppAdjustmentConfirmed);
    ppCurrentAdjustmentNotation = slot.ppCurrentAdjustmentNotation || '';
    ppAppliedManagedFee = slot.ppAppliedManagedFee || '';
    ppAdjManualState = slot.ppAdjManualState ?? null;
    prevPpDiffNonZero = Boolean(slot.prevPpDiffNonZero);
    if ($('pp-interest-adj-box') && ppAdjManualState !== null) {
      $('pp-interest-adj-box').open = Boolean(ppAdjManualState);
    }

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
    if (populated) {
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
    if (typeof sessionStorage !== 'undefined' && typeof sessionStorage.getItem === 'function') {
      const raw = sessionStorage.getItem(CHAT_SLOTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.slots) && parsed.slots.length === CHAT_SLOT_COUNT) {
          chatSessionSlots = parsed.slots.map(s => ({ ...createEmptyChatSlot(), ...(s || {}) }));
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
if ($('btn-proceed-payoff')) $('btn-proceed-payoff').onclick = proceedQuoteToPayoff;
if ($('quote-decision')) $('quote-decision').addEventListener('change', updateResponses);
if ($('response-clear')) $('response-clear').onclick = () => {
  resetChatSlot(activeChatSlotIndex, { keepCurrentView: true });
};

async function copyResponse(id, section) {
  const output = id === 'copy-quote' ? $('quote-output') : null;
  const text = id === 'copy-quote' ? output?.value : generatedPayoff?.[section];
  if (!text) return;
  const usageText = id === 'copy-quote' ? text : generatedPayoff.full;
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
const customerFaqsData = [
  {
    "id": "faq-licensed",
    "question": "Are you licensed in my state? If not why?",
    "answer": "The loans are originated on Tribal Land. The laws of the Tribe govern the Loan Agreement. For more information about Tribal loans, please visit our website.",
    "aliases": [
      "license",
      "licensed",
      "state license",
      "tribal",
      "tribal land",
      "legal",
      "legality",
      "sovereign",
      "governing law"
    ],
    "category": "Tribal & Licensing"
  },
  {
    "id": "faq-payoff-penalty",
    "question": "Can I pay the account off prior to the due date without a penalty?",
    "answer": "Yes, there are no penalties for early payoffs. You will only pay interest for the time the loan is outstanding. We encourage our customers to pay off the loan early to save money on interest. ",
    "aliases": [
      "early payoff",
      "penalty",
      "prepayment",
      "pre-payment",
      "pay early",
      "save interest",
      "pif penalty"
    ],
    "category": "Company & Call Center"
  },
  {
    "id": "faq-monthly-payments",
    "question": "Can I set up monthly payments?",
    "answer": "The payment schedule is generated to match your pay frequency.",
    "aliases": [
      "monthly",
      "frequency",
      "schedule",
      "pay frequency",
      "biweekly",
      "change schedule",
      "payment schedule"
    ],
    "category": "Payments & Payoffs"
  },
  {
    "id": "faq-ach-or-mail",
    "question": "Do I have to make payments via ACH or can I mail in my payments?",
    "answer": "ACH is the quickest and easiest method to make payments and avoid late fees and penalties. We do accept other payment methods such as debit cards, cashier's checks, or money orders. ",
    "aliases": [
      "mail",
      "mail payment",
      "ach",
      "payment method",
      "debit card",
      "cashiers check",
      "money order",
      "check",
      "ways to pay"
    ],
    "category": "Payments & Payoffs"
  },
  {
    "id": "faq-military",
    "question": "Do you offer loans to military members?",
    "answer": "Unfortunately, we do not have products available for Military members at this time. ",
    "aliases": [
      "military",
      "armed forces",
      "service member",
      "veteran",
      "mla",
      "active duty",
      "defense"
    ],
    "category": "Credit & Eligibility"
  },
  {
    "id": "faq-credit-checks",
    "question": "Do you run credit checks? Do you report to Credit Bureaus? ",
    "answer": "We do not run or report credit to any of the 3 major credit bureaus. We do run and report credit to National databases including but not limited to Clarity and Factor Trust.",
    "aliases": [
      "credit check",
      "credit bureau",
      "experian",
      "equifax",
      "transunion",
      "clarity",
      "factor trust",
      "credit score",
      "reporting"
    ],
    "category": "Credit & Eligibility"
  },
  {
    "id": "faq-loan-in-state",
    "question": "Do you loan in my State?",
    "answer": "States we lend in do change and you are welcome to check our website for States we do not lend in. ",
    "aliases": [
      "state",
      "lend in state",
      "eligible states",
      "where do you lend",
      "availability",
      "restricted states"
    ],
    "category": "Tribal & Licensing"
  },
  {
    "id": "faq-credit-serve",
    "question": "Do you work for Credit Serve?",
    "answer": "I am an authorized call center representative for (Insert Portfolio Name) located in (Insert Call Center State).",
    "aliases": [
      "credit serve",
      "who do you work for",
      "call center",
      "third party",
      "portfolio"
    ],
    "category": "Credit & Eligibility"
  },
  {
    "id": "faq-funding-time",
    "question": "How long will it take to get my money if I am approved?",
    "answer": "As soon as the next business day. The exact time will depend on your bank's processing schedule and policies. Weekends and Holiday's are not considered a business day.",
    "aliases": [
      "how long",
      "funding time",
      "when do i get money",
      "deposit time",
      "next business day",
      "turnaround",
      "funds"
    ],
    "category": "Company & Call Center"
  },
  {
    "id": "faq-unemployed",
    "question": "I am unemployed, do I qualify or can I get a loan?",
    "answer": "We do accept all forms of income including unemployment and you are welcome to apply. ",
    "aliases": [
      "unemployed",
      "unemployment",
      "jobless",
      "no job",
      "income qualification",
      "benefits"
    ],
    "category": "Credit & Eligibility"
  },
  {
    "id": "faq-income-minimum",
    "question": "I only make $X a month will I qualify for a loan?",
    "answer": "Income is one of the factors in determining whether your information meets our lending criteria, and you are welcome to apply. ",
    "aliases": [
      "income",
      "make a month",
      "salary",
      "low income",
      "minimum income",
      "how much income"
    ],
    "category": "Company & Call Center"
  },
  {
    "id": "faq-bad-credit",
    "question": "Is bad credit okay? ",
    "answer": "We consider all types of credit backgrounds. You are welcome to apply.",
    "aliases": [
      "bad credit",
      "poor credit",
      "no credit",
      "low score",
      "credit score requirement",
      "approval with bad credit"
    ],
    "category": "Credit & Eligibility"
  },
  {
    "id": "faq-change-payment-date",
    "question": "What if I have to make a change to my payment date?",
    "answer": "In order to make any changes to the payment schedule, you will need to contact a customer service representative no later than three (3) business days prior to your next scheduled Payment. Would you like me to provide you with the customer service phone number?",
    "aliases": [
      "change date",
      "reschedule",
      "due date",
      "move payment",
      "postpone",
      "3 business days",
      "courtesy"
    ],
    "category": "Payments & Payoffs"
  },
  {
    "id": "faq-apr",
    "question": "What is the APR% of your loans?",
    "answer": "There are many factors that go into determining the APR %. APR varies between customers and their specific loan situation. This is an expensive form of credit, therefore, we encourage customers to pay off their loans as soon as possible. ",
    "aliases": [
      "apr",
      "interest rate",
      "rate",
      "percentage",
      "how much interest",
      "cost of loan",
      "expensive"
    ],
    "category": "Payments & Payoffs"
  },
  {
    "id": "faq-highest-amount",
    "question": "What is the highest loan amount I can get with your company?",
    "answer": "There are many factors that go into determining loan amount eligibility. As a first-time customer, we do offer loans up to $3000.",
    "aliases": [
      "highest amount",
      "maximum loan",
      "max amount",
      "how much can i borrow",
      "3000",
      "limit",
      "first time customer"
    ],
    "category": "Payments & Payoffs"
  },
  {
    "id": "faq-location",
    "question": "Where are you located?",
    "answer": "Loans are originated on Tribal Land. I am an authorized call center representative located in a call center in (Insert Call Center State).",
    "aliases": [
      "location",
      "where are you",
      "office",
      "headquarters",
      "call center location",
      "address",
      "tribal land"
    ],
    "category": "Tribal & Licensing"
  },
  {
    "id": "faq-call-center-name",
    "question": "What is the name of the Call Center you work for? ",
    "answer": "I am not authorized to provide any information regarding the confidential terms within the contractual relationship between my employer and any third party.",
    "aliases": [
      "call center name",
      "name of call center",
      "who is your employer",
      "agency name",
      "company name"
    ],
    "category": "Company & Call Center"
  },
  {
    "id": "faq-company-name",
    "question": "What is the name of the company you work for? ",
    "answer": "I am an authorized call center representative for (Insert Portfolio Name) located in (Insert Call Center State).",
    "aliases": [
      "company name",
      "what company",
      "who do you work for",
      "lender name",
      "portfolio name"
    ],
    "category": "Company & Call Center"
  },
  {
    "id": "faq-installment-loan",
    "question": "What is an Installment Loan & how does it work?",
    "answer": "An installment loan is a type of loan where you borrow a set amount of money and repay the loan over a fixed period of time with regularly scheduled payments, called installments.\n\nPayments are typically scheduled based on your pay frequency.\n\nThe term of the loan may vary but is typically 10-16 months.\n\nInterest is only charged for the length of time the loan is outstanding.\n\nWe do encourage our customers to pay off early to avoid additional interest charges, and there are no pre-payment penalties applied.\n\nExamples of Installment Loans: Auto Loans, Mortgage Loans, Student Loans",
    "aliases": [
      "installment loan",
      "how does it work",
      "what is an installment loan",
      "installments",
      "loan term",
      "10-16 months",
      "pay frequency",
      "pre-payment penalties",
      "auto loans",
      "mortgage loans",
      "student loans"
    ],
    "category": "Payments & Payoffs"
  },
  {
    "id": "faq-verify",
    "question": "Why/What is verified?",
    "answer": "\"As part of our loan process we need to verify the information provided on your loan application. This includes but is not limited to Employment, Income, and Pay-dates. These verification steps are a requirement prior to finalizing the loan.\"\n\n\"Does this help answer your question?\"",
    "aliases": [
      "verify",
      "verification",
      "why is verified",
      "what is verified",
      "employment",
      "income",
      "pay-dates",
      "pay dates",
      "finalizing the loan"
    ],
    "category": "Credit & Eligibility"
  },
  {
    "id": "faq-already-approved",
    "question": "I thought I was already approved for the loan?",
    "answer": "\"Your application has been Pre-Approved based on the information that you provided on your application; however due to this being a non-collateralized loan, we will need to verify Employment, Income, and Pay-dates. Once we verify your information we will be able to determine the exact loan amount that we can offer you.\"\n\n\"Did you have any additional questions before we continue?\"\n\nQuestion: If the customer asks about signing the loan documents.\n\nAnswer: \"The loan documents are based on the information you provided on your application. This is subject to change after the verification of Employment, Income, and Pay-dates. The contract is not binding until your loan is finalized and processed.\"\n\n\"Does this help answer your question?\"",
    "aliases": [
      "thought i was already approved",
      "already approved",
      "pre-approved",
      "pre approved",
      "non-collateralized",
      "signing the loan documents",
      "loan documents",
      "contract is not binding",
      "exact loan amount"
    ],
    "category": "Credit & Eligibility"
  },
  {
    "id": "faq-storing-customer-info",
    "question": "Storing Customer Information",
    "answer": "Financial service companies are required to retain application information in accordance with Federal law. For this reason, we are unable to remove your information from our system.",
    "aliases": [
      "storing customer information",
      "store information",
      "remove my information",
      "remove your information",
      "delete my account",
      "delete my information",
      "retain application information",
      "federal law",
      "privacy"
    ],
    "category": "Company & Call Center"
  },
  {
    "id": "faq-qualifications",
    "question": "Qualifications",
    "answer": "To be eligible for a loan you need to be at least 18 years old, have a valid checking account registered in your name, and an active source of income.",
    "aliases": [
      "qualifications",
      "qualify",
      "eligible",
      "eligibility",
      "requirements",
      "18 years old",
      "checking account",
      "active source of income"
    ],
    "category": "Credit & Eligibility"
  }
];
const epicNotesData = [
  {
    "id": "note-ach-correction-codes",
    "title": "ACH CORRECTION CODES",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/ach-correction-codes-2",
    "kbText": "https://operations.helpdocsonline.com/ach-correction-codes",
    "instructions": "",
    "body": "C-Code (Insert C-Code) acknowledged and updated.",
    "aliases": [
      "ach",
      "c-code",
      "correction",
      "nacha",
      "return code",
      "update banking"
    ]
  },
  {
    "id": "note-ach-reinstatement",
    "title": "ACH REINSTATEMENT",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/ach-reinstatement-procedure-2",
    "kbText": "https://operations.helpdocsonline.com/ach-reinstatement-procedure-2",
    "instructions": "",
    "body": "Customer requested to reinstate ACH Authorization on (Insert Date of Request MM/DD/YY).\nSupervisor completed the reinstatement: (Name of Supervisor)\nACH REINSTATMENT DISCLOSURE READ: (Y/N)",
    "aliases": [
      "reinstate",
      "ach resume",
      "ach authorization",
      "reinstatement disclosure"
    ]
  },
  {
    "id": "note-ach-revoke-all-payments",
    "title": "ACH REVOKE - ALL FUTURE PAYMENTS",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/ach-revocation-procedure",
    "kbText": "https://operations.helpdocsonline.com/ach-revocation-procedure",
    "instructions": "",
    "body": "Customer requested ACH Revocation for all Future Payments on (Insert Date of Request MM/DD/YY)\nACH Authorization has been Revoked: (Y/N)\nAccount Flagged as ACH Revocation: (Y/N)\nNew Payment Method: (Insert New Payment Method Debit, CC, or Money Order)\nACH REVOKE EMAIL SENT: (Y/N)\nSUPERVISOR EMAILED: (Y/N)",
    "aliases": [
      "revoke",
      "cancel ach",
      "stop ach",
      "all payments",
      "future payments",
      "debit payment"
    ]
  },
  {
    "id": "note-ach-revoke-single-payment",
    "title": "ACH REVOKE - SINGLE PAYMENT",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/ach-revocation-procedure",
    "kbText": "https://operations.helpdocsonline.com/ach-revocation-procedure",
    "instructions": "",
    "body": "Customer requested ACH Revocation Only for Next Upcoming Payment on (Insert Date of Request MM/DD/YY)\nPayment due on (Insert Payment Due Date Changed MM/DD/YY) was changed from ACH to Debit.\nSUPERVISOR EMAILED: (Y/N)",
    "aliases": [
      "revoke single",
      "one payment ach",
      "switch to debit",
      "stop payment"
    ]
  },
  {
    "id": "note-banking-changes-agent-portal",
    "title": "BANKING CHANGES AGENT PORTAL",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/banking-change-alert",
    "kbText": "https://operations.helpdocsonline.com/banking-change-alert",
    "instructions": "",
    "body": "Application Withdrawn: (Y/N)\nDuplicate Banking Data Note present: (Y/N)",
    "aliases": [
      "banking changes",
      "portal banking",
      "duplicate banking",
      "withdrawn"
    ]
  },
  {
    "id": "note-banking-verification-manual-3way",
    "title": "BANKING VERIFICATION - MANUAL VERIFICATION: 3-WAY CALL",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/banking-verification-3-way-call",
    "kbText": "https://operations.helpdocsonline.com/banking-verification-3-way-call",
    "instructions": "MANUAL PROCESS - ONLY USED IF AGENT PORTAL HAS A SYSTEM OUTAGE",
    "body": "3-Way Call completed: (Y/N)\nABA & Account Number Verified: (Y/N)\nACH Restrictions: (Y/N)\nAccount Balance: (Insert Current Account Balance Amount $XXX.XX)\nDirect Deposit Coming From: (Insert Name of Employer on the Direct Deposit)\nList Dates & Amounts of Last 4 Direct Deposit Payments: (Insert Dates & Amounts of last 4 Direct Deposits)\nPay Frequency: (Insert Pay Frequency Weekly, Bi-Weekly, Semi-Monthly, Monthly)\nNext Pay Date: (Insert Date of Next Pay Date MM/DD/YY)\nCompetitor Loans: (Insert Number of Competitor Loans)\nCompetitor NSF's: (Insert Number of NSF's)\nQualification Amount: (Insert the Amount of the Loan the Customer is Qualified for $XXX.XX)\nAccepted Amount: (Insert the Amount of the Loan that the Customer Accepted $XXX.XX)\nTerms & Conditions Read: (Y/N)\nE-Sign: (Y/N)\nVBT/SMS Opt-in: (Y/N)",
    "aliases": [
      "3-way",
      "three way call",
      "manual verification",
      "bank verify",
      "system outage"
    ]
  },
  {
    "id": "note-banking-verification-payment-3way",
    "title": "BANKING VERIFICATION - PAYMENT VERIFICATION: 3-WAY CALL",
    "category": "Verification & Underwriting",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Bank Verification Completed to verify ACH Payment on: (Insert Date MM/DD/YY)\nBanking Verification Completed Via: (Insert 3-Way Bank Call or DL)\nACH Posted Successfully: (Y/N)",
    "aliases": [
      "payment verification",
      "3-way payment",
      "ach posted",
      "decisionlogic dl"
    ]
  },
  {
    "id": "note-bk-info-change-to-attorney",
    "title": "BANKRUPTCY PROCEDURE: CUST. REQUESTED INFO. CHANGE TO BK ATTORNEY'S INFO",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
    "kbText": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
    "instructions": "",
    "body": "Customer requested the following account information be changed to the BK Attorney's Information:\nEmail: (Insert Email Change Request)\nPhone #: (Insert Phone # Change Request)\nAddress: (Insert Address Change Request)\nDID NOT CHANGE THE INFORMATION ON THE ACCOUNT IN EPIC: (Y/N)",
    "aliases": [
      "bankruptcy",
      "bk attorney",
      "attorney info",
      "lawyer",
      "legal"
    ]
  },
  {
    "id": "note-bk-attorney-retained",
    "title": "BANKRUPTCY PROCEDURE: ATTORNEY RETAINED",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
    "kbText": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
    "instructions": "",
    "body": "Notification of Bankruptcy via: (Insert Method of Notification Phone, Email, Live Chat, SMS, Physical Mail, Electronically)\nAttorney's Name: (Insert Attorney's Name)\nAttorney's Phone Number: (Insert Attorney's Phone Number)\nCase Number: (Insert Case Number)\nBankruptcy Chapter Filed: (Insert Chapter Filed)\nDate the BK was Filed: (Insert Date BK was Filed MM/DD/YY)\nAdvised customer Confirmation of BK must be received within 30 days of today's date, or normal activity will resume: (Y/N)\nAdvised customer Attorney communications must be sent to management@insertdba.com: (Y/N)\nBANKRUPTCY INFORMATION REQUIRED EMAIL SENT TO CUSTOMER: (Y/N)\nAccount has been placed in Bankruptcy Status in EPIC: (PENDING OR CONFIRMED)\nACH Authorization has been Revoked: (Y/N)\nRequired Bankruptcy Documentation Uploaded: (Y/N)",
    "aliases": [
      "bankruptcy",
      "attorney retained",
      "chapter 7",
      "chapter 13",
      "bk case number"
    ]
  },
  {
    "id": "note-bk-no-attorney-retained",
    "title": "BANKRUPTCY PROCEDURE: NO ATTORNEY RETAINED",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
    "kbText": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
    "instructions": "",
    "body": "Notification of Bankruptcy via: (Insert Method of Notification Phone, Email, Live Chat, SMS, Physical Mail, Electronically)\nAttorney's Name: (Insert Attorney's Name)\nAttorney's Phone Number: (Insert Attorney's Phone Number)\nCase Number: (Insert Case Number)\nBankruptcy Chapter Filed: (Insert Chapter Filed)\nDate the BK was Filed: (Insert Date BK was Filed MM/DD/YY)\nAdvised customer Confirmation of BK must be received within 30 days of today's date, or normal activity will resume: (Y/N)\nAdvised customer Attorney communications must be sent to management@insertdba.com: (Y/N)\nBANKRUPTCY INFORMATION REQUIRED EMAIL SENT TO CUSTOMER: (Y/N)\nAccount has been placed in Bankruptcy Status in EPIC: (PENDING OR CONFIRMED)\nACH Authorization has been Revoked: (Y/N)\nRequired Bankruptcy Documentation Uploaded: (Y/N)",
    "aliases": [
      "pro se",
      "no attorney",
      "bankruptcy self",
      "bk filing"
    ]
  },
  {
    "id": "note-cease-desist-request",
    "title": "CEASE & DESIST REQUEST",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/cease-desist-process",
    "kbText": "https://operations.helpdocsonline.com/cease-desist-process",
    "instructions": "Select Verbal or Written Request format. If written, note must specify document was uploaded.",
    "body": "Type: Verbal\n\nFuture Communication: Customer requested no future communications via any method.\n\nAction Taken on the Account:\nCease & Desist Flag Applied: (Y/N)\nPhone Numbers DNC'D: (Y/N)\nEmail and SMS opted out of both Operational and Marketing: (Y/N)\nAdvised customer to formally place their Cease & Desist request in writing and provided email and mailing address: (Y/N)\n\n---\n\nType: Written Request (If it is a written request, a note must specify that the document was uploaded)\n\nFuture Communication: Customer requested no future communications via any method\n\nAction Taken on the Account:\nCease & Desist Flag Applied: (Y/N)\nPhone Numbers DNC'd: (Y/N)\nEmail and SMS opted out of both Operational and Marketing: (Y/N)\nCease & Desist Written Request Uploaded to Documents: (Y/N)",
    "aliases": [
      "c&d",
      "cease and desist",
      "stop calling",
      "stop contact",
      "do not contact",
      "harassment"
    ]
  },
  {
    "id": "note-cccs-info-change",
    "title": "CCCS: CUST. REQUESTED INFO. CHANGE TO CCCS INFO.",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/cccs/debt-consolidation-process",
    "kbText": "https://operations.helpdocsonline.com/cccs/debt-consolidation-process",
    "instructions": "",
    "body": "Customer requested the following account information be changed to the CCCS companies information:\nEmail: (Insert Email Change Request)\nPhone #: (Insert Phone # Change Request)\nAddress: (Insert Address Change Request)\nDID NOT CHANGE THE INFORMATION ON THE ACCOUNT IN EPIC: (Y/N)",
    "aliases": [
      "cccs info",
      "consumer credit counseling",
      "debt settlement info"
    ]
  },
  {
    "id": "note-cccs-debt-consolidation",
    "title": "CCCS/DEBT CONSOLIDATION",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/cccs/debt-consolidation-process",
    "kbText": "https://operations.helpdocsonline.com/cccs/debt-consolidation-process",
    "instructions": "",
    "body": "Customer advised enrolled in CCCS/Debt Consolidation. Advised customer of the following requirements:\nCCCS Company Name: (Insert CCCS Company Name)\nCCCS Phone Number: (Insert CCCS Company Phone Number)\nCCCS Account #: (Insert CCC Company Account Number)\nAdvised customer that CCCS communications must be sent to management@insertdba.com: (Y/N)\nAdvised customer unable to speak directly with the CCCS company until we are provided with Power of Attorney (POA): (Y/N)\nAdvised customer CCCS confirmation and POA must be obtained within 30 days, or normal activity will resume: (Y/N)\nCCCS/DEBT CONSOLIDATION INFORMATION REQUIRED EMAIL SENT TO CUSTOMER: (Y/N)\nAccount has been placed in CCCS Status in EPIC: (PENDING OR CONFIRMED)\nACH Authorization has been Revoked: (Y/N)\nRequired CCCS Documentation/POA Uploaded: (Y/N)",
    "aliases": [
      "cccs",
      "debt consolidation",
      "poa",
      "power of attorney",
      "settlement company"
    ]
  },
  {
    "id": "note-change-of-address-physical",
    "title": "CHANGE OF ADDRESS (PHYSICAL MOVE)",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/change-of-address-process",
    "kbText": "https://operations.helpdocsonline.com/change-of-address-process",
    "instructions": "",
    "body": "Customer requested a Change of Address due to a physical move.\nAddress Updated in EPIC Account: (Y/N)\nDid the customer move to a State that does not support ACH Processing: (Y/N)\nUpdated Payment Method to (If applicable): (Debit Card, Cashiers Check or Money Order)\nDid the customer move to a State that required an ACH Endpoint Update: (Y/N)\nUpdated ACH Endpoint to (if applicable): (PDS OR VIKING)",
    "aliases": [
      "moved",
      "relocation",
      "state change",
      "endpoint",
      "pds",
      "viking"
    ]
  },
  {
    "id": "note-client-banking-not-unique",
    "title": "CLIENT BANKING INFO. - NOT UNIQUE",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/client-does-not-have-unique-info.",
    "kbText": "https://operations.helpdocsonline.com/client-does-not-have-unique-info.",
    "instructions": "",
    "body": "Alert received for Bank Account info Not Unique.\nThis account is related to loan #: (Insert Loan Number sharing the bank account info.)\nBoth Accounts share both the same Routing and Account Number: (Insert Both Accounts Share Routing and Account Number Y/N)\nBoth Accounts only share the Account Number: (Insert Both Accounts Only Share Account Number Y/N)\nBrief Description of the investigation (See Client Does Not Have Unique Info. Process for examples): (Insert Brief Description of the Investigation)\nDid the Investigation Require Supervisor Approval: (Insert Investigation Required Supervisor Approval Y/N)",
    "aliases": [
      "duplicate bank",
      "shared account",
      "fraud alert",
      "not unique"
    ]
  },
  {
    "id": "note-client-cell-not-unique",
    "title": "CLIENT CELL PHONE # - NOT UNIQUE",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/client-does-not-have-unique-info.",
    "kbText": "https://operations.helpdocsonline.com/client-does-not-have-unique-info.",
    "instructions": "",
    "body": "Alert received for Cell Phone Number Not Unique.\nThis account is related to loan #: (Insert Loan Number sharing the cell phone # info.)\nRequested the newest account to provide an alternate phone number: (Insert New Cell Phone Number Provided)\nBrief Description of the Investigation: (See Client Does Not Have Unique Info. Process for examples): (Insert Brief Description of the Investigation)\nDid the Investigation Require Supervisor Approval: (Insert Investigation Required Supervisor Approval Y/N)",
    "aliases": [
      "duplicate phone",
      "shared cell",
      "phone alert"
    ]
  },
  {
    "id": "note-customer-requested-settlement",
    "title": "CUSTOMER REQUESTED SETTLEMENT",
    "category": "Settlements",
    "kbLink": "https://operations.helpdocsonline.com/agent-settlement-process",
    "kbText": "https://operations.helpdocsonline.com/agent-settlement-process",
    "instructions": "",
    "body": "• Reason for the settlement: (Insert Reason for Settlement)\n• Settlement offer: (Insert Settlement Offer $XXX.XX)\n• Request submitted to supervisor for review: (YES/NO)",
    "aliases": [
      "settle",
      "settlement offer",
      "negotiate balance",
      "discount payoff"
    ]
  },
  {
    "id": "note-customer-verification-cs",
    "title": "CUSTOMER VERIFICATION (CUSTOMER SERVICE)",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/customer-verification-process",
    "kbText": "https://operations.helpdocsonline.com/customer-verification-process",
    "instructions": "",
    "body": "Disclosed Company Name & Agent Name: (Y/N)\nCall Monitoring Disclosure Read: (Y/N)\nVerified Customers Full name: (Y/N)\nVerified Email: (Y/N)\nVerified Cell Phone Number: (Y/N)\nVerified Last 4 of SSN or DOB: (Y/N)",
    "aliases": [
      "verification",
      "cs verify",
      "id check",
      "call monitoring",
      "dob ssn"
    ]
  },
  {
    "id": "note-customer-verification-gaia",
    "title": "CUSTOMER VERIFICATION PROCESS (GAIA)",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/customer-verification-process-2",
    "kbText": "https://operations.helpdocsonline.com/customer-verification-process-2",
    "instructions": "",
    "body": "Disclosed Company Name & Agent Name: (Y/N)\nCall Monitoring Disclosure Read: (GAIA)\nEmail: (Y/N)\nVerified Identity via Customers Full name: (GAIA)\nCell Phone Number: (GAIA)\nLast 4 of SSN or DOB: (GAIA)",
    "aliases": [
      "gaia",
      "gaia verification",
      "portal verify"
    ]
  },
  {
    "id": "note-customer-verification-collections",
    "title": "CUSTOMER VERIFICATION (COLLECTIONS)",
    "category": "Verification & Underwriting",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Disclosed Company Name & Agent Name: (Y/N)\nCall Monitoring Disclosure and Mini Miranda Disclosure Read: (Y/N)\nVerified Customers Full name: (Y/N)\nVerified Email: (Y/N)\nVerified Cell Phone Number: (Y/N)\nVerified Last 4 of SSN or DOB: (Y/N)",
    "aliases": [
      "mini miranda",
      "collections verify",
      "fdcpa disclosure"
    ]
  },
  {
    "id": "note-collections-settlement-pif",
    "title": "COLLECTIONS SETTLEMENT PIF",
    "category": "Collections & Settlements",
    "kbLink": "https://operations.helpdocsonline.com/settlement-calculator-customer",
    "kbText": "https://operations.helpdocsonline.com/settlement-calculator-customer",
    "instructions": "",
    "body": "Customer requested to Pay in Full on (Insert Date of Request MM/DD/YY)\nPIF/SIF Processing Date: (Insert PIF/SIF Date MM/DD/YY)\nCurrent Balance: (Insert Current Balance Owing on the Account)\nPIF/SIF Amount as of Today: (Using SIF calculator - Insert PIF/SIF Amount $XXX.XX)\nPayment Method: (Insert Payment Method ACH, Debit, CC, or Money Order)\nPAYMENT DISCLOSURE READ: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nDifference between PIF vs. SIF: (Insert Amounts of PIF $XXX.XX vs. SIF $XXX.XX)\nNotified customer of pending payment (If applicable): (Y/N)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)",
    "aliases": [
      "sif",
      "settlement in full",
      "collections pif",
      "sif calculator",
      "waived balance"
    ]
  },
  {
    "id": "note-credit-freeze-denial",
    "title": "CREDIT FREEZE DENIAL",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/credit-freeze-denial",
    "kbText": "https://operations.helpdocsonline.com/credit-freeze-denial",
    "instructions": "",
    "body": "Denied for Credit Freeze.\nProvided the customer with the Clarity information (Y/N)\nAdd any other relevant information:",
    "aliases": [
      "credit freeze",
      "clarity locked",
      "frozen credit bureau"
    ]
  },
  {
    "id": "note-deceased-customer",
    "title": "DECEASED CUSTOMER",
    "category": "Account Servicing & Legal",
    "kbLink": "http://operations.helpdocsonline.com/deceased-customer",
    "kbText": "http://operations.helpdocsonline.com/deceased-customer",
    "instructions": "",
    "body": "Requested a copy of the Death Certificate: (Y/N)\nACH Authorization has been Revoked: (Y/N)\nAccount Flagged as ACH Revocation: (Y/N)\nEmailed Supervisor: (Y/N)",
    "aliases": [
      "deceased",
      "passed away",
      "death certificate",
      "estate"
    ]
  },
  {
    "id": "note-denial",
    "title": "DENIAL",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/denial",
    "kbText": "https://operations.helpdocsonline.com/denial",
    "instructions": "",
    "body": "Loan was Denied: (Insert Reason for Denial)\nDENIAL DISCLOSURE READ: (Y/N)\nApplication Withdrawn: (Y/N)\nAdverse Action Letter Sent Automatically",
    "aliases": [
      "denied",
      "decline",
      "declined loan",
      "adverse action"
    ]
  },
  {
    "id": "note-dnc",
    "title": "DNC (DO NOT CALL)",
    "category": "Account Servicing & Legal",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Customer Request to have (Home and or Cell) to be added to the Do Not Call list.\nPhone Number(s) DNC'D: (Y/N)",
    "aliases": [
      "dnc",
      "do not call",
      "remove number",
      "stop calling"
    ]
  },
  {
    "id": "note-email-invalid",
    "title": "EMAIL INVALID",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/email-invalid-flag-process",
    "kbText": "https://operations.helpdocsonline.com/email-invalid-flag-process",
    "instructions": "",
    "body": "Updated Email in EPIC: (Y/N)\nOpt-In Script: (Y/N)\nMarketing Opt-In selected: (Y/N)\nEmail Invalid Flag removed: (Y/N)",
    "aliases": [
      "bad email",
      "bounce email",
      "remove invalid email flag",
      "opt in email"
    ]
  },
  {
    "id": "note-esign-consent-opt-out",
    "title": "E-SIGN CONSENT OPT-OUT",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/agent-utilized-flags",
    "kbText": "https://operations.helpdocsonline.com/agent-utilized-flags",
    "instructions": "",
    "body": "Customer requested to opt out of electronic signature\nAccount Flagged as E-Sign Consent Opt-Out: (Y/N)",
    "aliases": [
      "esign opt out",
      "paper disclosure",
      "electronic signature revoke"
    ]
  },
  {
    "id": "note-follow-up-times-numbers",
    "title": "FOLLOW UP TIMES / NUMBERS",
    "category": "Verification & Underwriting",
    "kbLink": "http://operations.helpdocsonline.com/follow-up-times",
    "kbText": "http://operations.helpdocsonline.com/follow-up-times",
    "instructions": "",
    "body": "Follow Up Time Set to: (Insert Follow Up Time)\nFollow Up Numbers needed to Complete Loan: (Insert all Follow Up Numbers applicable 4, 6, 8, 9)",
    "aliases": [
      "follow up",
      "f/u",
      "followup numbers",
      "callback time"
    ]
  },
  {
    "id": "note-general-questions",
    "title": "GENERAL QUESTIONS",
    "category": "Call Dispositions",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Customer inquired about (Insert Reason Customer Called), advised (Insert Information Provided by Agent)",
    "aliases": [
      "inquiry",
      "general call",
      "question",
      "call notes"
    ]
  },
  {
    "id": "note-inactive-call",
    "title": "INACTIVE CALL",
    "category": "Call Dispositions",
    "kbLink": "https://operations.helpdocsonline.com/inactive-campaign-scripts",
    "kbText": "https://operations.helpdocsonline.com/inactive-campaign-scripts",
    "instructions": "",
    "body": "LVM: Inactive Call attempted to congratulate customer on VIP Status and invite them back to re-apply.\nNVML: Inactive Call attempted to congratulate customer on VIP Status and invite them back to re-apply.",
    "aliases": [
      "lvm",
      "nvml",
      "vip status",
      "outbound campaign",
      "reapply"
    ]
  },
  {
    "id": "note-interest-free-loan",
    "title": "INTEREST-FREE LOAN",
    "category": "Payments & Banking",
    "kbLink": "http://operations.helpdocsonline.com/interest-free-loan-process",
    "kbText": "http://operations.helpdocsonline.com/interest-free-loan-process",
    "instructions": "",
    "body": "Customer has scheduled Pay Off for the first payment date of (Insert First Payment Date MM/DD/YY).\nManaged Fee(s) due to Interest Free Promotion (if applicable): (Insert Amount of Fees Managed $XXX.XX)",
    "aliases": [
      "promo",
      "interest free",
      "0% interest",
      "first payment payoff"
    ]
  },
  {
    "id": "note-lite-verify-stores-40-66",
    "title": "LITE VERIFY (STORES 40 AND 66)",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/store-40-lv",
    "kbText": "https://operations.helpdocsonline.com/store-40-lv",
    "instructions": "",
    "body": "Lite Verify Verbal Verification:\nVerified Opted Into SMS Via Pin: (Y/N)\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not Debit Consolidation: (Y/N/NA)\nEmployment: (Y/N)\nPay Frequency: (Y/N)\nPay Date: (Y/N)\nCustomer's Current Address: (Y/N)\nVerified Banking ABA / Account Numbers: (Y/N)\nDate of Customers Last Direct Deposit: (MM/DD/YY)\nAmount of Last Direct Deposit: ($XXX.XX)\nDate of Customers Next Direct Deposit: (MM/DD/YY)",
    "aliases": [
      "lite verify",
      "store 40",
      "store 66",
      "sms pin",
      "direct deposit"
    ]
  },
  {
    "id": "note-loan-origination",
    "title": "LOAN ORIGINATION",
    "category": "Verification & Underwriting",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Qualification Amount: (Insert Qualification Amount $XXX.XX)\nAccepted Amount: (Insert Amount Accepted by Customer $XXX.XX)\nTerms & Conditions Read: (Y/N)\nE-Signed by Customer: (Y/N)\nFollow up Time Set to: (Insert Follow-Up Time)",
    "aliases": [
      "origination",
      "new loan",
      "funded",
      "qualification amount"
    ]
  },
  {
    "id": "note-loan-rebuttal",
    "title": "LOAN REBUTTAL",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/loan-rebuttal-process",
    "kbText": "https://operations.helpdocsonline.com/loan-rebuttal-process",
    "instructions": "",
    "body": "The Customer Stated that: (Insert Customer Objection)\nOffered Rebuttal: (Y/N)\nName of Rebuttal Offered: (Payment Reduction, RC, Loan Increase, Premium Loan)\nCAT Team ONLY: (Standard, First Payment Discount, Interest Rate Reduction)\nCustomer Rebuttal Outcome: (Insert if Accepted/Declined)",
    "aliases": [
      "rebuttal",
      "objection",
      "payment reduction",
      "cat team",
      "discount offer"
    ]
  },
  {
    "id": "note-loan-transfer",
    "title": "LOAN TRANSFER",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/loan-transfer-process-agent-portal",
    "kbText": "https://operations.helpdocsonline.com/loan-transfer-process-agent-portal",
    "instructions": "VERIFICATIONS ARE NOT REQUIRED FOR LOAN TRANSFERS FOR BANKING OR PAY DATE UPDATES. VERIFICATIONS ARE REQUIRED WHEN CONDUCTING LOAN TRANSFERS TO ST19 - DEFERRAL AND ST27- NEW TERMS.",
    "body": "VBT (if applicable): (Y/NA)\nVerified not Military (if applicable): (Y/N/NA)\nVerified not in Bankruptcy (if applicable): (Y/N/NA)\nVerified not in Debt Consolidation (if applicable): (Y/N/NA)\nOriginal Store #: (Insert Original Store #)\nTransfer Store #: (Insert Transfer Store #)\nReason for Loan Transfer: (Insert Reason)\nVerified Correct Pay Dates (if applicable): (Y/NA)\nVerified Banking ABA / Account Numbers (if applicable): (Y/NA)\nTerms & Conditions Read: (Terms & Conditions Y/NA)\nE-Signed by Customer: (E-Signed Y/NA)\nFollow up Time Set To: (Insert Follow-Up Time)",
    "aliases": [
      "transfer store",
      "st19",
      "st27",
      "deferral",
      "new terms",
      "port loan"
    ]
  },
  {
    "id": "note-make-up-payment",
    "title": "MAKE-UP PAYMENT",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/pending-collections-schedule-a-make-up-payment",
    "kbText": "https://operations.helpdocsonline.com/pending-collections-schedule-a-make-up-payment",
    "instructions": "",
    "body": "Make-up payment is scheduled via (Insert Payment Method ACH/Debit) on (Insert Date Schedule Date of Make up Payment MM/DD/YY) in the amount of ($XXX.XX)\nPAYMENT DISCLOSURE READ: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)",
    "aliases": [
      "make up",
      "missed payment",
      "catch up",
      "collections payment"
    ]
  },
  {
    "id": "note-manual-credit-agent",
    "title": "MANUAL CREDIT - AGENT",
    "category": "Payments & Banking",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "If a Loan Transfer is needed, Manual Credit must be completed before Loan Transfer. If ACH is revoked, ask customer for permission to temporarily reinstate ACH to complete request.",
    "body": "Reason Manual Credit Request:\nManual Credit Request Submitted to Supervisor? (Y/N)\nInformed the customer that we will follow up once the request has been reviewed. This can take up to 3 business days. (Y/N)\n\nNOTE:\n• If a Loan Transfer is needed. The Manual Credit needs to be completed before the Loan Transfer.\n• If ACH is revoked, the Agent will need to ask the customer for permission to temporarily reinstate the ACH to complete the request if approved.",
    "aliases": [
      "credit refund",
      "manual credit",
      "supervisor credit",
      "refund payment"
    ]
  },
  {
    "id": "note-multiple-payments",
    "title": "MULTIPLE PAYMENTS",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/multiple-payment-disclosure",
    "kbText": "https://operations.helpdocsonline.com/multiple-payment-disclosure",
    "instructions": "",
    "body": "Customer requested to make a total of (Insert Number of Payments X) payments in the amount of (Insert Amount of Payments $XXX.XX)\nPayment Frequency: (Insert Frequency Weekly, Bi-weekly, Semi-Monthly, Monthly)\nPayment Method: (Insert Payment Method ACH, Debit, CC, Money Order)\nPayment Dates: (Insert Payment Dates MM/DD/YY)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPayment Authorization letter sent: (Y/N)\nMULTIPLE PAYMENT DISCLOSURE READ: (Y/N)\nADVISE CUSTOMER THIS IS IN ADDITION TO THEIR REGULAR SCHEDULED PAYMENT: (Y/N)",
    "aliases": [
      "split payments",
      "multiple payments",
      "extra payments",
      "partial payments"
    ]
  },
  {
    "id": "note-ndr-ndu",
    "title": "NDR/NDU (NEW DATA RECEIVED / NEW DATA UPDATED)",
    "category": "Account Servicing & Legal",
    "kbLink": "http://operations.helpdocsonline.com/new-data-ndr/ndu-manual-process",
    "kbText": "http://operations.helpdocsonline.com/new-data-ndr/ndu-manual-process",
    "instructions": "",
    "body": "New Data received reviewed by the agent in the EPIC Account:\nIncome: (Income Y/N)\nNew Email: (New Email Y/N)\nNew Phone: (New Phone Y/N)\nPay Frequency: (Pay Frequency Y/N)\nState of Residence: (State of Residence Y/N)\nDid the ACH Endpoint require an update due to State change? (ACH Endpoint Update Required Y/N/NA)\nUpdated ACH Endpoint to (if applicable): (PDS OR VIKING)",
    "aliases": [
      "ndr",
      "ndu",
      "new data",
      "address update",
      "endpoint change"
    ]
  },
  {
    "id": "note-operations-support-request",
    "title": "OPERATIONS SUPPORT REQUEST",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/operations-support-request",
    "kbText": "https://operations.helpdocsonline.com/operations-support-request",
    "instructions": "",
    "body": "The customer requested (Insert Details of the customer request)\nRequest Follow Up was submitted to Operations (Y/N)",
    "aliases": [
      "ops support",
      "escalation to ops",
      "operations request",
      "ticket"
    ]
  },
  {
    "id": "note-payment-plan",
    "title": "PAYMENT PLAN",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/settlement-payment-plan-procedure",
    "kbText": "https://operations.helpdocsonline.com/settlement-payment-plan-procedure",
    "instructions": "",
    "body": "Payment Plan has been scheduled with the following details:\nTotal Amount of Payment Plan: (Insert Total Amount of PP $XXX.XX)\nPayment Plan: Customer agreed to a total of (Insert Number of Payments X) payments in the amount of (Insert Amount of Payments $XXX.XX)\nPayment Plan Frequency: (Insert PP Frequency Weekly, Bi-weekly, Semi-Monthly, Monthly)\nPayment Method: (Insert Payment Method ACH, Debit, CC, Money Order)\nPayment Plan Start Date: (Insert Date of First Payment Due Date MM/DD/YY)\nPayment Plan End Date: (Insert Date of Last Payment Due Date MM/DD/YY)\nPAYMENT DISCLOSURE READ: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPAYMENT PLAN EMAIL SENT: (Y/N)",
    "aliases": [
      "workout plan",
      "installment plan",
      "settlement plan",
      "pay arrangement"
    ]
  },
  {
    "id": "note-pay-in-full",
    "title": "PAY IN FULL",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/set-up-pay-in-full-process",
    "kbText": "https://operations.helpdocsonline.com/set-up-pay-in-full-process",
    "instructions": "Includes live Processing Difference and Interest Fee Adjustment calculator.",
    "body": "Customer requested to Pay in Full on: (Insert Date the PIF was Requested MM/DD/YY)\nPIF Processing Date: (Insert Date when PIF will be Processed MM/DD/YY)\nPIF Amount: (Insert PIF Amount)\nPayment Method: (Insert Payment Method ACH, Debit, CC, Money Order)\nIf Payment Method is Debit Card:\n• Agent validated there is no DC Dispute Flag on the account: (Y/N)\n• Agent reviewed the Policy for utilizing bank account on file via ACH (Y/N)\nPAYMENT DISCLOSURE READ: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nNotified Customer of Pending Payment (if applicable): (Y/N)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)",
    "aliases": [
      "pif",
      "pay off",
      "pay in full",
      "paid in full",
      "settle loan"
    ]
  },
  {
    "id": "note-personal-check-payment-type",
    "title": "PERSONAL CHECK PAYMENT TYPE",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/personal-check-payment-type-pending-applications",
    "kbText": "https://operations.helpdocsonline.com/personal-check-payment-type-pending-applications",
    "instructions": "",
    "body": "Payment Type is Personal Check\nOffered ACH Rebuttal: (Y/N)\nAlternate Payment Method: (Debit Card, Cashiers Check, or Money Order)\nNotified Supervisor: (Y/N)",
    "aliases": [
      "paper check",
      "personal check",
      "check by mail"
    ]
  },
  {
    "id": "note-pif-quote-pending-existing",
    "title": "PIF QUOTE (PENDING AND EXISTING LOANS)",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/pay-off-pif-quote-process",
    "kbText": "https://operations.helpdocsonline.com/pay-off-pif-quote-process",
    "instructions": "",
    "body": "Customer Requested Pay in Full Quote\nAdvised PIF amount is: (Insert PIF Amount Quoted $XXX.XX) for pay off date of (Insert the Pay Off Date for the PIF Quote MM/DD/YY), advised customer quote is only good for the date quoted, as interest is accrued daily, and offered to set up payment for the customer.\nDid Customer Accept/Decline to Set Up PIF: (Insert Accepted/Declined)\nNotified Customer of Pending Payment (if applicable): (Y/N)",
    "aliases": [
      "quote",
      "payoff quote",
      "daily interest",
      "pif amount"
    ]
  },
  {
    "id": "note-potential-fraud-manual",
    "title": "POTENTIAL FRAUD (MANUAL PROCESS)",
    "category": "Verification & Underwriting",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Verified caller's Phone Number, Email, and SSN: (Y/N)\nThe caller provided different information than what was on file in this account: (Y/N)\nAccount information was not changed, and the provided caller information is retained for fraud investigation below: (Y/N)\nPhone Number Provided: (Y/N)\nEmail Provided: (Y/N)\nSSN Provided: (Y/N)",
    "aliases": [
      "fraud",
      "imposter",
      "identity theft",
      "suspicious caller",
      "security alert"
    ]
  },
  {
    "id": "note-reschedule-payment",
    "title": "RESCHEDULE PAYMENT",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/reschedule-a-payment-process",
    "kbText": "http://operations.helpdocsonline.com/reschedule-payment",
    "instructions": "",
    "body": "Customer Requested to Reschedule Payment from: (Insert Original Date MM/DD/YY) to (Insert Rescheduled Date MM/DD/YY).\nAdvised Customer Next Scheduled Payment is: (Insert Next Payment Date MM/DD/YY)\nCustomer Understood/Agreed: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)\nRESCHEDULE PAYMENT DISCLOSURE READ: (Y/N)",
    "aliases": [
      "reschedule",
      "extension",
      "courtesy move",
      "change due date"
    ]
  },
  {
    "id": "note-rescind-processed",
    "title": "RESCIND PROCESSED",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/rescind-a-loan",
    "kbText": "https://operations.helpdocsonline.com/rescind-a-loan",
    "instructions": "",
    "body": "Customer Requested to Cancel Loan\nReason for Rescind: (Insert Reason Customer is Requesting to Rescind)\nConfirmed Funding was Received: (Confirmed Funding was Received Y/N)\nRESCIND DISCLOSURE READ: (Rescind Disclosure Read Y/N)\nPAYMENT AUTHORIZATION EMAIL SENT: (Payment Authorization Email Sent Y/N)",
    "aliases": [
      "cancel loan",
      "rescind",
      "return funds",
      "loan cancellation"
    ]
  },
  {
    "id": "note-rescind-pending",
    "title": "RESCIND PENDING",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/rescind-a-loan",
    "kbText": "https://operations.helpdocsonline.com/rescind-a-loan",
    "instructions": "",
    "body": "Customer Requested to Cancel Loan via: (Insert Communications Method Email or SMS)\nReason for Rescind: (Insert Reason Customer is Requesting to Rescind)\nWas Funding Received: (Was Funding Received Y/N)\nVerified Banking ABA / Account Numbers: (Verified Banking ABA / Account Numbers Y/N)\nRESCIND DISCLOSURE READ: (Rescind Disclosure Read Y/N)\nScheduled Follow Up Reminder for Pending Rescind: (Scheduled Follow Up Reminder for Pending Rescind Y/N)\nPAYMENT AUTHORIZATION EMAIL SENT: (Payment Authorization Email Sent Y/N)",
    "aliases": [
      "rescind pending",
      "cancel email",
      "cancel sms",
      "pending rescind"
    ]
  },
  {
    "id": "note-settlement-accepted",
    "title": "SETTLEMENT ACCEPTED",
    "category": "Settlements",
    "kbLink": "https://operations.helpdocsonline.com/supervisor-settlement-process",
    "kbText": "https://operations.helpdocsonline.com/supervisor-settlement-process",
    "instructions": "",
    "body": "The customer requested to settle the account due to: (Insert Reason for Request)\nTotal Settlement Amount: (Insert Settlement Amount $XXX.XX)\nTotal Amount Waived: (Insert Amount Waived $XXX.XX)\nOPS Manager Approved: (Insert Ops Manager Name)\nThe settlement is a one-time courtesy.",
    "aliases": [
      "settlement approved",
      "amount waived",
      "courtesy settlement",
      "manager approval"
    ]
  },
  {
    "id": "note-skip-payment",
    "title": "SKIP PAYMENT",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/skip-a-payment-process",
    "kbText": "https://operations.helpdocsonline.com/skip-a-payment-process",
    "instructions": "How to get Final Payment: Enter the Last Regular Payment Amount and the Next Scheduled Payment Amount in the calculator below to automatically sum and fill Total of Final Payment ($), or type the total directly.",
    "body": "Customer Requested to Skip Payment Date of: (Insert Date of Payment Requested to Skip MM/DD/YY).\nAdvised Payment Skipped is a one-time courtesy: (Y/N)\nAdvised Skip Payment is being Added to the Final Payment on: (Y/N) (Insert Final Payment Date MM/DD/YY) for the amount of (Insert Total of Final Payment $XXX.XX)\nAdvised Customer of the Next Payment Due Date and Amount: (Y/N)\nSKIP PAYMENT EMAIL SENT: (Y/N)",
    "aliases": [
      "skip payment",
      "skip-a-pay",
      "courtesy skip",
      "add to end of loan"
    ]
  },
  {
    "id": "note-take-a-payment",
    "title": "TAKE A PAYMENT",
    "category": "Payments & Banking",
    "kbLink": "https://operations.helpdocsonline.com/take-a-payment-process",
    "kbText": "https://operations.helpdocsonline.com/take-a-payment-process",
    "instructions": "",
    "body": "Customer Requested to Make a Payment in the Amount of: (Insert Payment Amount $XXX.XX) via (Insert Payment Method ACH/Debit) for (Insert Payment Processing Date MM/DD/YY).\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)\nPAYMENT DISCLOSURE READ: (Y/N)",
    "aliases": [
      "one time payment",
      "manual debit",
      "process payment",
      "pay today"
    ]
  },
  {
    "id": "note-top-up-manual",
    "title": "TOP UP - Manual",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/top-up-process-agent-portal-2",
    "kbText": "https://operations.helpdocsonline.com/top-up-process-agent-portal-2",
    "instructions": "",
    "body": "Customer Requested Additional Funds\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not in Debt Consolidation: (Y/N/NA)\nTop Up Qualification Amount: (Insert Top Up Qualification Amount $XXX.XX)\nTop Up Accepted Amount: (Insert Top Amount Accepted $XXX.XX)\nTerms & Conditions Read: (Y/N)\nE-Signed by Customer: (Y/N)\nFollow up Time set to: (Insert Follow Up Time)",
    "aliases": [
      "top up",
      "additional funds",
      "reloan",
      "refinance",
      "boost"
    ]
  },
  {
    "id": "note-top-up-agent-portal",
    "title": "TOP UP - Agent Portal",
    "category": "Verification & Underwriting",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Customer Requested Additional Funds\nTerms & Conditions Read: (Terms & Conditions Read Y/N)\nE-Signed by Customer: (E-Signed by Customer Y/N)\nFollow up Time set to: (Insert Follow Up Time)",
    "aliases": [
      "portal top up",
      "quick top up",
      "additional funds portal"
    ]
  },
  {
    "id": "note-top-up-call",
    "title": "TOP UP CALL",
    "category": "Call Dispositions",
    "kbLink": "https://operations.helpdocsonline.com/top-up-campaign-scripts",
    "kbText": "https://operations.helpdocsonline.com/top-up-campaign-scripts",
    "instructions": "",
    "body": "LVM: Top Up Call attempted to advise customer of Top Up eligibility.\nNVML: Inactive Call attempted to advise customer of Top Up eligibility.",
    "aliases": [
      "top up campaign",
      "outbound top up",
      "lvm top up",
      "nvml top up"
    ]
  },
  {
    "id": "note-top-up-denial-customer",
    "title": "TOP UP DENIAL (CUSTOMER)",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/top-up-process-agent-portal",
    "kbText": "https://operations.helpdocsonline.com/top-up-process-agent-portal",
    "instructions": "",
    "body": "Verified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not in Debt Consolidation: (Y/N/NA)\nCustomer was offered additional funds of: (Insert Top Up Qualification Amount $XXX.XX)\nCustomer declined the additional funds offer due to: (Insert Reason Top Up was Declined)",
    "aliases": [
      "declined top up",
      "customer declined funds",
      "refused offer"
    ]
  },
  {
    "id": "note-top-up-denial-company",
    "title": "TOP UP DENIAL (COMPANY)",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/top-up-process-agent-portal",
    "kbText": "https://operations.helpdocsonline.com/top-up-process-agent-portal",
    "instructions": "",
    "body": "Customer Requested Additional Funds\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not in Debt Consolidation: (Y/N/NA)\nCustomer requested additional funds, advised customer they are not eligible for additional funds at this time.",
    "aliases": [
      "not eligible for top up",
      "ineligible funds",
      "company top up denial"
    ]
  },
  {
    "id": "note-verification-questions-complete",
    "title": "VERIFICATION QUESTIONS COMPLETE",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/store-cards",
    "kbText": "https://operations.helpdocsonline.com/stores",
    "instructions": "",
    "body": "VBT: (Y/N)\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not in Debt Consolidation: (Y/N/NA)\nVerified Banking ABA / Account Numbers: (Y/N)\nDirect Deposits: (Y/N)\nOnline Banking: (Y/N)\nEmployer: (Insert Employer Name)\nPay Frequency: (Insert Pay Frequency Weekly, Bi-Weekly, Semi-Monthly, Monthly)\nNext Pay Date: (Insert Date of Next Pay Date MM/DD/YY)\nAmount of Net Pay each Pay Check: (Insert Net Pay Amount $XXX.XX)",
    "aliases": [
      "full verification",
      "vbt",
      "complete verification",
      "underwriting questions"
    ]
  },
  {
    "id": "note-verification-questions-rc-vip-af",
    "title": "VERIFICATION QUESTIONS (RC/VIP STORES 02,11,12) (AF STORES 39, 57, 60,61, 65, 68, 73)",
    "category": "Verification & Underwriting",
    "kbLink": "https://operations.helpdocsonline.com/store-cards",
    "kbText": "https://operations.helpdocsonline.com/stores",
    "instructions": "",
    "body": "VBT (if applicable): (Y/N)\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not Debit Consolidation: (Y/N/NA)\nVerbally Verified Banking ABA / Account Numbers: (Y/N)\nQualification Amount: (Insert Qualification Amount $XXX.XX)\nAccepted Amount: (Insert the Amount of the Loan that the Customer Accepted $XXX.XX)\nTerms & Conditions Read: (Y/N)\nE-Signed by Customer: (Y/N)\nFollow up Time Set To: (Insert Follow-Up Time)",
    "aliases": [
      "vip stores",
      "af stores",
      "store 02",
      "store 11",
      "store 12",
      "store 39",
      "store 57",
      "store 60",
      "store 61",
      "store 65",
      "store 68",
      "store 73"
    ]
  },
  {
    "id": "note-voicemail-cs",
    "title": "VOICEMAIL CUSTOMER SERVICE",
    "category": "Call Dispositions",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Left Voicemail\nNo Voicemail Left: Mailbox Full\nNo Voicemail Left: Number Not taking calls at this time",
    "aliases": [
      "left voicemail",
      "vm cs",
      "mailbox full",
      "no voicemail"
    ]
  },
  {
    "id": "note-voicemail-collections",
    "title": "VOICEMAIL COLLECTIONS",
    "category": "Call Dispositions",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "",
    "body": "Left Voicemail\nNo Voicemail Left: Mailbox Full\nNo Voicemail Left: Number Not taking calls at this time",
    "aliases": [
      "collections vm",
      "collections voicemail",
      "outbound vm"
    ]
  },
  {
    "id": "note-voided-loan",
    "title": "VOIDED LOAN",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/void-a-loan-process",
    "kbText": "https://operations.helpdocsonline.com/void-a-loan-process",
    "instructions": "",
    "body": "Customer Requested to Cancel the Loan due to: (Insert Reason Customer is Requesting to Cancel)\nLoan Rebuttal Attempted: (Y/N)\nName of Loan Rebuttal Offered: (Payment Reduction, RC, Loan Increase, Premium Loan)\nVoided Email Sent Automatically",
    "aliases": [
      "void loan",
      "cancel before funding",
      "loan rebuttal"
    ]
  },
  {
    "id": "note-withdraw-request",
    "title": "WITHDRAW REQUEST",
    "category": "Account Servicing & Legal",
    "kbLink": "https://operations.helpdocsonline.com/withdraw-an-application",
    "kbText": "https://operations.helpdocsonline.com/withdraw-an-application",
    "instructions": "",
    "body": "Customer Requested to Withdraw the loan due to: (Insert Reason Customer is Requesting to Withdraw)\nLoan Rebuttal Attempted: (Y/N)\nWithdraw Email Sent Automatically",
    "aliases": [
      "withdraw",
      "withdraw application",
      "cancel application"
    ]
  },
  {
    "id": "note-additional-notes",
    "title": "ADDITIONAL NOTES",
    "category": "Others",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "Check one or more boxes below to include those items in the output. For Payroll Name and 1 DD approved by Sup, check the box and enter the name.",
    "body": "",
    "checklistItems": [
      { "key": "vq_vbt_prev_rep", "text": "VQ'S & VBT done by the prev representative" },
      { "key": "cx_name_tx_history", "text": "Cx's name can be found under the transaction history" },
      { "key": "verified_last_4", "text": "Verbally verified the last 4 digits of the account" },
      { "key": "verified_dd_3wc", "text": "Verified cx's DD & other info's through 3WC" },
      { "key": "routing_google", "text": "Routing # verified through google.com" },
      { "key": "tc_read_last_rep", "text": "T&C read by the last representative" },
      { "key": "bank_joint_account", "text": "Bank is a joint account" },
      { "key": "payroll_name", "prefix": "Cx's payroll name is:", "placeholder": "Enter the payroll name", "hasInput": true },
      { "key": "one_dd_sup", "prefix": "1 DD approved by Sup:", "placeholder": "Enter the sup name", "hasInput": true }
    ],
    "aliases": [
      "additional notes",
      "others",
      "checklist",
      "prev representative",
      "transaction history",
      "3wc",
      "google.com",
      "joint account",
      "payroll name",
      "1 dd approved by sup"
    ]
  },
  {
    "id": "note-ghost-call",
    "title": "GHOST CALL",
    "category": "Others",
    "kbLink": null,
    "kbText": "N/A",
    "instructions": "Select whether Ghost Call Script was provided (Y/N), who disconnected the call (AGENT or CUSTOMER), and enter any account information discussed.",
    "body": "Call connected successfully; however, no response was received from the customer after multiple attempts to establish communication.\nGhost Call Script was provided: (Y/N)\nCall was disconnected by: (AGENT OR CUSTOMER)\nAccount information discussed: (Insert information related to the call)",
    "aliases": [
      "ghost call",
      "no response",
      "disconnected",
      "agent or customer",
      "ghost call script"
    ]
  }
];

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
let activeMiniPinNoteId = '';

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
  syncPinButtonEl($('ws-mini-pin-btn'), $('ws-mini-pin-label'), activeMiniPinNoteId);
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

function renderWsMiniPersonalChips() {
  const container = $('ws-mini-personal-chips');
  if (!container || typeof container.replaceChildren !== 'function' || typeof document === 'undefined' || typeof document.createElement !== 'function') {
    return;
  }
  const picks = [];
  const seen = new Set();
  for (const id of pinnedNoteIds) {
    if (!seen.has(id) && availableNoteById.has(id)) {
      seen.add(id);
      picks.push({ id, pinned: true });
    }
  }
  for (const id of [...recentNoteIds, ...getTopPopularNoteIds(6)]) {
    if (picks.length >= 6) break;
    if (!seen.has(id) && !WS_STATIC_CHIP_IDS.has(id) && availableNoteById.has(id)) {
      seen.add(id);
      picks.push({ id, pinned: false });
    }
  }
  container.replaceChildren();
  container.hidden = picks.length === 0;
  picks.slice(0, 6).forEach(({ id, pinned }) => {
    const note = availableNoteById.get(id);
    if (!note) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `btn btn-sm ws-mini-chip${pinned ? ' is-pinned' : ''}${activeMiniPinNoteId === id ? ' active' : ''}`;
    if (btn.dataset) btn.dataset.templateKey = id;
    btn.textContent = pinned ? `\u2605 ${note.title}` : note.title;
    btn.title = `Select ${note.title} in Quick Notation Pad`;
    btn.addEventListener('click', () => {
      if (typeof selectWsMiniNote === 'function') selectWsMiniNote(id);
    });
    container.appendChild(btn);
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
  renderWsMiniPersonalChips();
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
  renderWsMiniPersonalChips();
  return true;
}

function applyTeamNoteCounts(counts) {
  teamNoteCounts = sanitizeNoteCountsMap(counts);
  hasLiveTeamNoteCounts = Object.keys(teamNoteCounts).length > 0;
  renderNotesSmartStrips();
  renderWsMiniPersonalChips();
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
      renderWsMiniPersonalChips();
    }
  });
}
// ─────────────────────────────────────────────────────────────────────────────

// Financial & Note Helper Functions
function formatNoteDate(dateStr) {
  const formatted = formatSkipPaymentDate(dateStr);
  if (formatted) return formatted;
  const today = new Date();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  const yy = String(today.getFullYear()).slice(-2);
  return `${mm}/${dd}/${yy}`;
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
  const iso = normalizeFlexibleDateToIso(dateStr);
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${m}/${d}/${y}`;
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
  const origInterest = $('note-originterest')?.value;
  const pifAmount = $('note-pifamount')?.value;
  const epicAmount = $('note-epicamount')?.value;
  const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);

  if (!adjResult.valid) return;
  const feeStr = (adjResult.adjCents / 100).toFixed(2);

  try {
    await navigator.clipboard.writeText(feeStr);
  } catch {
    const tempInput = document.createElement('input');
    tempInput.value = feeStr;
    document.body.appendChild(tempInput);
    tempInput.select();
    document.execCommand('copy');
    document.body.removeChild(tempInput);
  }

  const l1 = $('copy-adj-fee-label');
  const l2 = $('copy-adj-direct-label');
  if (l1) l1.textContent = 'Copied!';
  if (l2) l2.textContent = 'Copied!';
  setTimeout(() => {
    if (l1) l1.textContent = 'Copy';
    if (l2) l2.textContent = 'Copy Adjusted Fee';
  }, 1800);
}

function parseCents(value) {
  if (value === null || value === undefined) return 0;
  const clean = String(value).trim().replace(/^\$\s*/, '').replaceAll(',', '');
  if (!clean || !/^[+-]?(?:\d+|\d+\.\d{1,2}|\.\d{1,2})$/.test(clean)) return 0;
  const num = Number(clean);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

function formatCurrency(cents) {
  const absDollars = Math.abs(cents) / 100;
  const formatted = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(absDollars);
  return cents < 0 ? `-${formatted}` : formatted;
}

/**
 * PIF QUOTE EpicLoan notation generator (Chat Desk → Canned Payoff Responses).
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

function generatePifQuoteNote({ amount, date, decision, pendingNotify = 'NA' }) {
  const money = responseAmount(amount);
  const quoteDate = responseDate(date);
  const decisionValue = decision === 'Accepted' || decision === 'Declined' ? decision : '';
  if (!money || !quoteDate || !decisionValue) return '';
  const pending = String(pendingNotify ?? '').trim() || 'NA';

  return [
    'PIF QUOTE (PENDING AND EXISTING LOANS)',
    'Customer Requested Pay in Full Quote',
    `Advised PIF amount is: ${money} for pay off date of ${quoteDate}, advised customer quote is only good for the date quoted, as interest is accrued daily, and offered to set up payment for the customer.`,
    `Did Customer Accept/Decline to Set Up PIF: ${decisionValue}`,
    `Notified Customer of Pending Payment (if applicable): ${pending}`
  ].join('\n');
}

function generatePifNote({
  requestDate,
  processDate,
  pifAmount,
  paymentMethod = 'ACH',
  dcDisputeValidated = 'NA',
  achPolicyReviewed = 'NA',
  disclosureRead = 'Y',
  managedFees = '',
  pendingNotify = 'NA',
  authEmailSent = 'Y'
}) {
  const reqFormatted = formatNoteDate(requestDate);
  const procFormatted = formatNoteDate(processDate);
  const pifCents = parseCents(pifAmount);
  const pifFormatted = formatCurrency(pifCents);
  const feesText = String(managedFees || '').trim();
  const dcDisputeText = String(dcDisputeValidated || '').trim() || 'NA';
  const achPolicyText = String(achPolicyReviewed || '').trim() || 'NA';

  return [
    'PAY IN FULL',
    `Customer requested to Pay in Full on: ${reqFormatted}`,
    `PIF Processing Date: ${procFormatted}`,
    `PIF Amount: ${pifFormatted}`,
    `Payment Method: ${paymentMethod}`,
    'If Payment Method is Debit Card:',
    `• Agent validated there is no DC Dispute Flag on the account: ${dcDisputeText}`,
    `• Agent reviewed the Policy for utilizing bank account on file via ACH ${achPolicyText}`,
    `PAYMENT DISCLOSURE READ: ${disclosureRead}`,
    `Managed Fee(s) (if applicable): ${feesText}`,
    `Notified Customer of Pending Payment (if applicable): ${pendingNotify}`,
    `PAYMENT AUTHORIZATION EMAIL SENT: ${authEmailSent}`
  ].join('\n');
}

/**
 * PIF Interest Fee Adjustment Calculation
 * Step 1: Processing Difference = EpicLoan Processing Amount - Today's PIF Quote
 * Step 2: Adjusted Interest Fee = Original EpicLoan Interest Fee - Processing Difference
 * Notation format: $104.91 - $96.17= Y $8.74
 */
function calculateInterestAdjustment(pifInput, epicInput, origInterestInput) {
  const pifCents = parseCents(pifInput);
  const epicCents = parseCents(epicInput);
  const diffCents = epicCents - pifCents;
  const rawInterest = (origInterestInput || '').trim().replace(/^\$\s*/, '');

  if (!rawInterest) {
    return {
      hasInput: false,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: 'Enter original EpicLoan interest fee to calculate adjustment.',
      statusClass: ''
    };
  }

  const origCents = parseCents(rawInterest);
  if (isNaN(origCents) || origCents < 0) {
    return {
      hasInput: true,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: 'Please enter a valid positive dollar amount for original interest fee.',
      statusClass: 'status-error'
    };
  }

  if (!hasCurrencyDigits(pifInput) || !hasCurrencyDigits(epicInput)) {
    return {
      hasInput: true,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: "Enter both Today's PIF Quote and EpicLoan Processing Amount.",
      statusClass: 'status-error'
    };
  }

  if (diffCents <= 0) {
    return {
      hasInput: true,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: diffCents === 0
        ? 'Processing difference is $0.00. No interest adjustment needed.'
        : `EpicLoan amount is lower than PIF quote (${formatCurrency(diffCents)}). Interest adjustment applies only to positive differences.`,
      statusClass: 'status-error'
    };
  }

  if (diffCents > origCents) {
    return {
      hasInput: true,
      valid: false,
      diffCents,
      adjCents: null,
      notation: '',
      message: `Difference (${formatCurrency(diffCents)}) exceeds original interest fee (${formatCurrency(origCents)}). Adjusted interest cannot be negative.`,
      statusClass: 'status-error'
    };
  }

  const adjCents = origCents - diffCents;
  const notation = `${formatCurrency(origCents)} - ${formatCurrency(adjCents)}= Y ${formatCurrency(diffCents)}`;

  return {
    hasInput: true,
    valid: true,
    diffCents,
    adjCents,
    origCents,
    notation,
    message: `Ready: Adjusted fee is ${formatCurrency(adjCents)}. Click "Confirm & Apply to Note" or copy notation below.`,
    statusClass: 'status-success'
  };
}

// State for Notes & PIF
let currentEpicNoteId = null;
let activeNotesCategory = 'all';
let notesSearchTerm = '';
let adjustmentConfirmed = false;
let currentAdjustmentNotation = '';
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


// Placeholder parser
function parseTemplatePlaceholders(body) {
  if (!body) return [];
  const regex = /\((?:Insert\s+[^)]+|Y\/N\/NA|Y\/NA|Y\/N|MM\/DD\/YY|Customer's[^)]+|Agent's[^)]+|Reason[^)]+|Caller's[^)]+|Details[^)]+|Payment[^)]+|Amount[^)]+|Date[^)]+|Name[^)]+|Number[^)]+|Employer[^)]+|Bank[^)]+|Reference[^)]+|Notes[^)]+|N\/A|Other[^)]+|[A-Z0-9\s/,'\-&]+)\)/gi;
  const matches = [];
  const seen = new Set();
  let m;
  while ((m = regex.exec(body)) !== null) {
    const raw = m[0];
    const inner = raw.slice(1, -1).trim();

    // 1. Exclude "(if applicable)" from being parsed into an input field.
    // Preserves the phrase in the notation without generating an unnecessary form control.
    if (/^if\s+applicable$/i.test(inner)) {
      continue;
    }

    // 2. Exclude "(s)" or "(es)" plural grammatical markers from being parsed into form fields.
    // Eliminates the redundant "s" input from DNC (DO NOT CALL) while preserving "Phone Number(s) DNC'D: (Y/N)".
    if (/^(?:s|es)$/i.test(inner)) {
      continue;
    }

    if (!seen.has(raw)) {
      seen.add(raw);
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
      matches.push({ raw, label: inner, type });
    }
  }
  return matches;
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

  // KB link pill (hide row completely when template has no KB link)
  const kbRow = $('note-kb-row');
  const kbLink = $('note-kb-link');
  const kbNa = $('note-kb-na');
  const kbHref = (note.kbUrl || note.kbLink || '').trim();
  if (kbRow && kbLink && kbNa) {
    if (kbHref) {
      kbLink.href = kbHref;
      kbLink.hidden = false;
      kbNa.hidden = true;
      kbRow.hidden = false;
    } else {
      kbLink.hidden = true;
      kbNa.hidden = true;
      kbRow.hidden = true;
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
    if (p.type === 'currency' && /fees\s+managed/i.test(p.label)) {
      if (!getTemplateValue(note.id, p.raw)) {
        setTemplateValue(note.id, p.raw, 'NA');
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
    const group = document.createElement('div');
    group.className = 'form-group dynamic-placeholder-group';
    const fieldId = `dyn-field-${idx}`;

    const label = document.createElement('label');
    label.htmlFor = fieldId;
    label.innerHTML = `<span>${formatPlaceholderLabel(p.label, note.id)}</span>`;
    group.appendChild(label);

    const val = getTemplateValue(note.id, p.raw);
    const customDropdown = NOTE_CUSTOM_DROPDOWNS[note.id] && NOTE_CUSTOM_DROPDOWNS[note.id][p.raw];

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
            setTemplateValue(note.id, p.raw, selectedVal);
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
          setTemplateValue(note.id, p.raw, e.target.value);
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
        const newVal = (getTemplateValue(note.id, p.raw) === 'Y' ? fallbackVal : 'Y');
        setTemplateValue(note.id, p.raw, newVal);
        renderDynamicForm(note);
      };

      const btnSecond = document.createElement('button');
      btnSecond.type = 'button';
      btnSecond.className = 'btn btn-sm btn-ghost dynamic-yn-btn' + (effectiveVal === secondCode ? ' active' : '');
      btnSecond.textContent = secondLabel;
      btnSecond.onclick = () => {
        const newVal = (getTemplateValue(note.id, p.raw) === secondCode ? fallbackVal : secondCode);
        setTemplateValue(note.id, p.raw, newVal);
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
          setTemplateValue(note.id, p.raw, 'NA');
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
      select.setAttribute('aria-label', 'Verified Not Military / Bankruptcy / Debt Consolidation (if applicable)');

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
        setTemplateValue(note.id, p.raw, e.target.value);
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
        setTemplateValue(note.id, p.raw, e.target.value);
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
          setTemplateValue(note.id, p.raw, nextVal);
          syncNaBtn();
          updateDynamicNote(note);
        };

        input.addEventListener('focus', () => {
          if (!input.value) input.value = '$';
        });
        input.addEventListener('input', e => {
          const nextVal = normalizeManagedFeeInput(e.target.value);
          if (e.target.value !== nextVal) e.target.value = nextVal;
          setTemplateValue(note.id, p.raw, nextVal);
          syncNaBtn();
          updateDynamicNote(note);
        });
        input.addEventListener('blur', () => {
          const nextVal = normalizeManagedFeeInput(input.value) === 'NA'
            ? 'NA'
            : formatCurrencyOnBlur(input.value);
          if (input.value !== nextVal) input.value = nextVal;
          setTemplateValue(note.id, p.raw, nextVal);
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
              setTemplateValue(note.id, p.raw, calc.formattedTotal);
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
          setTemplateValue(note.id, p.raw, e.target.value);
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
      if (/^(Y|N|NA|Yes|No|AGENT|CUSTOMER|SMS|CHAT|EMAIL)$/i.test(valText)) {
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

  let text = note.body;
  const placeholders = parseTemplatePlaceholders(note.body);
  const fields = [];
  const placeholderInfo = new Map();
  placeholders.forEach((p, idx) => {
    const val = getTemplateValue(note.id, p.raw);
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
      text = text.replaceAll(p.raw, resolvedVal);
    }
    const cleanLabel = formatPlaceholderLabel(p.raw, note.id).replace(/<[^>]*>/g, '').trim() || p.label;
    const fieldEl = $(`dyn-field-${idx}`);
    fields.push({
      el: fieldEl,
      label: cleanLabel,
      valid: isValid
    });
    placeholderInfo.set(p.raw, { valid: isValid, resolvedVal, el: fieldEl });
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
  for (const rawLine of String(note.body || '').split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;
    const linePlaceholders = parseTemplatePlaceholders(trimmed);
    const firstPIdx = linePlaceholders.length ? trimmed.indexOf(linePlaceholders[0].raw) : -1;
    const colonIdx = trimmed.indexOf(':');
    const firstMissingP = linePlaceholders.find(p => {
      const info = placeholderInfo.get(p.raw);
      return info && !info.valid;
    });
    const missingEl = firstMissingP ? placeholderInfo.get(firstMissingP.raw)?.el : null;

    if (colonIdx > 0 && (firstPIdx === -1 || colonIdx < firstPIdx)) {
      const label = trimmed.slice(0, colonIdx).trim();
      let right = trimmed.slice(colonIdx + 1).trim();
      if (!right) {
        dynRows.push({ type: 'heading', text: trimmed });
        continue;
      }
      if (firstMissingP) {
        dynRows.push({ label, pending: true, el: missingEl });
      } else {
        for (const p of linePlaceholders) {
          const info = placeholderInfo.get(p.raw);
          if (info?.valid) right = right.replaceAll(p.raw, info.resolvedVal);
        }
        dynRows.push({ label, value: right, pending: false });
      }
    } else {
      let resolvedLine = trimmed;
      for (const p of linePlaceholders) {
        const info = placeholderInfo.get(p.raw);
        if (info?.valid) resolvedLine = resolvedLine.replaceAll(p.raw, info.resolvedVal);
      }
      dynRows.push({ type: 'prose', text: resolvedLine, pending: Boolean(firstMissingP) });
    }
  }
  renderNoteStructuredPreview({
    rows: dynRows,
    totalCount: fields.length,
    filledCount: fields.length - missing.length,
    blocked
  });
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

let noteAdjManualState = null;
let prevNoteDiffNonZero = false;
if (typeof document !== 'undefined' && typeof document.querySelector === 'function') {
  const adjSummary = document.querySelector('#interest-adj-box > summary');
  if (adjSummary) {
    adjSummary.addEventListener('click', () => {
      const box = $('interest-adj-box');
      if (box) noteAdjManualState = box.open ? 'closed' : 'open';
    });
  }
}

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

  // Difference Calculator
  const pifCents = parseCents(pifAmount);
  const epicCents = parseCents(epicAmount);
  const diffCents = epicCents - pifCents;

  const diffBadge = $('diff-badge');
  const diffFormula = $('diff-calc-formula');
  const diffNote = $('diff-calc-note');

  if (diffBadge) {
    diffBadge.classList.remove('diff-positive', 'diff-negative');
    if (diffCents > 0) {
      diffBadge.textContent = '+' + formatCurrency(diffCents);
      diffBadge.classList.add('diff-positive');
    } else if (diffCents < 0) {
      diffBadge.textContent = formatCurrency(diffCents);
      diffBadge.classList.add('diff-negative');
    } else {
      diffBadge.textContent = '$0.00';
    }
  }

  if (diffFormula) {
    diffFormula.textContent = `EpicLoan (${formatCurrency(epicCents)}) − Today's PIF (${formatCurrency(pifCents)})`;
  }

  const hasPif = hasCurrencyDigits(pifAmount);
  const hasEpic = hasCurrencyDigits(epicAmount);
  if (diffNote) {
    if (!hasEpic && !hasPif) {
      diffNote.textContent = 'Amounts match';
    } else if (!hasEpic && hasPif) {
      diffNote.textContent = 'Enter EpicLoan processing amount to compare';
    } else if (hasEpic && !hasPif) {
      diffNote.textContent = "Enter Today's PIF amount to compare";
    } else if (diffCents === 0) {
      diffNote.textContent = 'Amounts match';
    } else if (diffCents > 0) {
      diffNote.textContent = `EpicLoan is ${formatCurrency(diffCents)} higher than PIF quote`;
    } else {
      diffNote.textContent = `EpicLoan is ${formatCurrency(Math.abs(diffCents))} lower than PIF quote`;
    }
  }

  // Automatic Interest Fee Adjustment Calculator
  const origInterest = $('note-originterest')?.value;
  const adjBox = $('interest-adj-box');
  const diffNonZero = diffCents !== 0;
  if (adjBox) {
    if (diffNonZero) {
      if (!prevNoteDiffNonZero) noteAdjManualState = null;
      if (noteAdjManualState !== 'closed') adjBox.open = true;
    } else if (!hasCurrencyDigits(origInterest) && !adjustmentConfirmed && noteAdjManualState !== 'open') {
      adjBox.open = false;
    }
  }
  prevNoteDiffNonZero = diffNonZero;
  const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
  currentAdjustmentNotation = adjResult.valid ? adjResult.notation : '';

  const procDiffEl = $('adj-proc-diff');
  if (procDiffEl) procDiffEl.textContent = formatCurrency(Math.max(0, adjResult.diffCents));

  const adjInterestValEl = $('adj-interest-val');
  const adjInterestBadge = $('adj-interest-badge');
  if (adjInterestValEl) {
    if (adjResult.valid) {
      adjInterestValEl.textContent = formatCurrency(adjResult.adjCents);
      adjInterestValEl.classList.remove('status-insufficient');
    } else if (adjResult.hasInput && adjResult.diffCents > parseCents(origInterest)) {
      adjInterestValEl.textContent = 'Insufficient fee';
      adjInterestValEl.classList.add('status-insufficient');
    } else {
      adjInterestValEl.textContent = '$0.00';
      adjInterestValEl.classList.remove('status-insufficient');
    }
  }

  if (adjInterestBadge) {
    adjInterestBadge.textContent = adjResult.valid ? formatCurrency(adjResult.adjCents) : '$0.00';
  }

  const notationCodeEl = $('adj-notation-code');
  if (notationCodeEl) {
    notationCodeEl.textContent = adjResult.valid ? adjResult.notation : '-';
  }

  // Update Red Guidance and Copy Buttons for Adjusted Interest Fee
  const redGuidanceBox = $('adj-red-guidance-box');
  const prominentAmount = $('adj-guidance-amount-val');
  const redFee = $('adj-red-fee');
  const redDiff = $('adj-red-diff');
  const copyAdjBtn = $('copy-adj-fee-btn');
  const copyAdjDirectBtn = $('copy-adj-fee-direct-btn');

  if (adjResult.valid) {
    if (redGuidanceBox) redGuidanceBox.hidden = false;
    if (prominentAmount) prominentAmount.textContent = formatCurrency(adjResult.adjCents);
    if (redFee) redFee.textContent = formatCurrency(adjResult.adjCents);
    if (redDiff) redDiff.textContent = formatCurrency(adjResult.diffCents);
    if (copyAdjBtn) copyAdjBtn.disabled = false;
    if (copyAdjDirectBtn) copyAdjDirectBtn.disabled = false;
  } else {
    if (redGuidanceBox) redGuidanceBox.hidden = true;
    if (copyAdjBtn) copyAdjBtn.disabled = true;
    if (copyAdjDirectBtn) copyAdjDirectBtn.disabled = true;
  }

  const notationStatusEl = $('adj-notation-status');
  if (notationStatusEl) {
    notationStatusEl.textContent = adjResult.message;
    notationStatusEl.className = 'adj-notation-status' + (adjResult.statusClass ? ' ' + adjResult.statusClass : '');
  }

  const applyBtn = $('adj-apply-btn');
  const applyLabel = $('adj-apply-label');
  const copyFeeBtn = $('copy-fee-notation');

  if (copyFeeBtn) copyFeeBtn.disabled = !adjResult.valid;

  if (applyBtn) {
    applyBtn.disabled = !adjResult.valid;
    if (adjustmentConfirmed && adjResult.valid) {
      applyBtn.classList.add('adj-applied');
      if (applyLabel) applyLabel.textContent = 'Confirmed (Applied)';
    } else {
      applyBtn.classList.remove('adj-applied');
      if (applyLabel) applyLabel.textContent = 'Confirm & Apply to Note';
      if (!adjResult.valid) adjustmentConfirmed = false;
    }
  }

  if (adjustmentConfirmed && adjResult.valid) {
    if ($('note-managedfees') && $('note-managedfees').value !== adjResult.notation) {
      $('note-managedfees').value = adjResult.notation;
    }
  } else if (!adjustmentConfirmed) {
    if ($('note-managedfees') && $('note-managedfees').dataset.autoPopulated === 'true') {
      $('note-managedfees').value = '';
      delete $('note-managedfees').dataset.autoPopulated;
    }
  }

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
    adjustmentConfirmed = false;
    if (input.dataset) delete input.dataset.autoPopulated;
    updateNotes();
  };
}

// Confirm & Apply Adjustment Button
if ($('adj-apply-btn')) {
  $('adj-apply-btn').onclick = () => {
    const origInterest = $('note-originterest')?.value;
    const pifAmount = $('note-pifamount')?.value;
    const epicAmount = $('note-epicamount')?.value;
    const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);

    if (!adjResult.valid) return;

    if (!adjustmentConfirmed) {
      adjustmentConfirmed = true;
      if ($('note-managedfees')) {
        $('note-managedfees').value = adjResult.notation;
        $('note-managedfees').dataset.autoPopulated = 'true';
      }
    } else {
      adjustmentConfirmed = false;
      if ($('note-managedfees')) {
        $('note-managedfees').value = '';
        delete $('note-managedfees').dataset.autoPopulated;
      }
    }
    updateNotes();
  };
}

if ($('adj-clear-btn')) {
  $('adj-clear-btn').onclick = () => {
    if ($('note-originterest')) $('note-originterest').value = '$';
    adjustmentConfirmed = false;
    noteAdjManualState = null;
    if ($('note-managedfees') && $('note-managedfees').dataset.autoPopulated === 'true') {
      $('note-managedfees').value = '';
      delete $('note-managedfees').dataset.autoPopulated;
    }
    updateNotes();
    $('note-originterest')?.focus();
  };
}

let feeTimer;
if ($('copy-fee-notation')) {
  $('copy-fee-notation').onclick = async () => {
    if (!currentAdjustmentNotation) return;
    try {
      await navigator.clipboard.writeText(currentAdjustmentNotation);
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = currentAdjustmentNotation;
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }
    const label = $('copy-fee-label');
    if (label) {
      label.textContent = 'Copied!';
      clearTimeout(feeTimer);
      feeTimer = setTimeout(() => {
        if ($('copy-fee-label')) $('copy-fee-label').textContent = 'Copy Fee Notation';
      }, 1800);
    }
  };
}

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
    adjustmentConfirmed = true;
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

  const COPY_HISTORY_KEY = 'jp-workspace.copy-history.v1';
  const COPY_HISTORY_MAX = 10;
  let copyHistoryItems = [];
  try {
    const rawHist = globalThis.sessionStorage?.getItem(COPY_HISTORY_KEY);
    if (rawHist) {
      const parsedHist = JSON.parse(rawHist);
      if (Array.isArray(parsedHist)) copyHistoryItems = parsedHist.slice(0, COPY_HISTORY_MAX);
    }
  } catch { }

  function saveCopyHistory() {
    try { globalThis.sessionStorage?.setItem(COPY_HISTORY_KEY, JSON.stringify(copyHistoryItems)); } catch { }
  }

  function renderCopyHistory() {
    const btn = $('note-history-btn');
    if (btn) btn.textContent = `Recent (${copyHistoryItems.length})`;
    const listEl = $('note-history-list');
    if (!listEl) return;
    if (copyHistoryItems.length === 0) {
      listEl.innerHTML = '<div class="note-history-empty">No notations copied yet in this session.</div>';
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

  if ($('note-history-btn')) {
    $('note-history-btn').onclick = () => {
      const drawer = $('note-history-drawer');
      if (!drawer) return;
      drawer.hidden = !drawer.hidden;
      $('note-history-btn').setAttribute?.('aria-expanded', String(!drawer.hidden));
    };
  }
  if ($('note-history-clear-btn')) {
    $('note-history-clear-btn').onclick = () => {
      copyHistoryItems = [];
      saveCopyHistory();
      renderCopyHistory();
    };
  }
  if ($('note-history-list')) {
    $('note-history-list').addEventListener('click', async e => {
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
      adjustmentConfirmed = false;
      noteAdjManualState = null;
      prevNoteDiffNonZero = false;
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
function renderBrandCards() {
  const container = $('brand-cards-container');
  if (!container || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  container.replaceChildren();

  payoffBrands.forEach(brand => {
    const phone = brandPhones[brand] || defaultBrandPhones[brand];
    const info = getBrandQuickRef(brand);
    const card = document.createElement('div');
    card.className = 'brand-card';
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
      if (dept === 'Customer Service' && $('pay-brand')) {
        $('pay-brand').value = brand;
        $('pay-phone').value = phone;
        updateResponses();
      }
    });
  });
}
renderBrandCards();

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
const payrollExample = `Date\tType Code\tDescription\tAmount\tRunning Total
10/11/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,140.25\t$1,500.00
11/08/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,250.50\t$1,600.00
11/09/26\tka,ld\tSAMPLE LOGISTICS - REPAYMENT\t($100.00)\t$1,500.00
09/13/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,100.00\t$1,400.00
10/25/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,180.75\t$1,540.00
09/27/26\tpy,dp\tSAMPLE LOGISTICS - PAYROLL\t$1,120.00\t$1,460.00
11/09/26\tlc,dp\tUNRELATED TRANSFER\t$200.00\t$1,700.00`;

function updatePayroll(reparse = false) {
  if (reparse && $('payroll-raw')) payrollParsed = parsePayrollStatement($('payroll-raw').value);
  const keyword = $('payroll-keyword')?.value.trim() || '', found = findPayrollDeposits(payrollParsed, keyword), rows = found.rows;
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
    $('payroll-status').textContent = !$('payroll-raw')?.value ? 'Paste transaction table to start.' : !keyword ? 'Enter payroll keyword.' : !payrollParsed.totalRows ? 'No transactions recognized.' : !found.matched ? 'No deposits match this keyword.' : 'Showing ' + rows.length + ' most recent deposits.';
  }
  const payrollMissing = syncRequiredFieldHighlights($('payrollview'), [
    { el: $('payroll-raw'), label: 'Transaction Table', valid: Boolean(payrollParsed.totalRows > 0) },
    { el: $('payroll-keyword'), label: 'Payroll Keyword', valid: Boolean(keyword) }
  ]);
  renderBlockerBanner($('payroll-blocker-banner'), payrollMissing);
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
    $('payroll-review').hidden = !rows.length;
    if ($('payroll-review-body')) {
      $('payroll-review-body').replaceChildren();
      for (const row of rows) {
        const tr = document.createElement('tr');
        for (const value of [row.date, new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(row.cents / 100), row.description]) {
          const td = document.createElement('td');
          td.textContent = value;
          tr.appendChild(td);
        }
        $('payroll-review-body').appendChild(tr);
      }
    }
  }
}

if ($('payroll-raw')) $('payroll-raw').addEventListener('input', () => updatePayroll(true));
if ($('payroll-keyword')) $('payroll-keyword').addEventListener('input', () => updatePayroll());
if ($('payroll-clear')) $('payroll-clear').onclick = () => {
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

// --- 9. SHARED UPSTASH REDIS ANALYTICS & PRESENCE ---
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
      const toast = $('pif-transfer-toast') || $('epicloan-extract-toast');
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
    const response = await fetch('/api/usage', {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      credentials: 'same-origin',
      signal: AbortSignal.timeout(10000)
    });
    const data = await response.json();
    if (!response.ok) {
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
      fetch('/api/usage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'leave', tool: 'workspace', clientId: staleId, tabId }),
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
    const body = JSON.stringify(payload('leave', currentTool || 'workspace'));
    try {
      if (navigator.sendBeacon) navigator.sendBeacon('/api/usage', new Blob([body], { type: 'application/json' }));
      else fetch('/api/usage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => { });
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
  const BANK_TRACK_TOOLS = new Set(['bank-lookup', 'bank-directory', 'brand-directory', 'military-phonetics', 'us-address-guide', 'grammar-checker']);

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
      if (!available || typeof fetch !== 'function') return;
      try {
        if (sessionStorage.getItem('jp-workspace.visit-sent.v1') === '1') return;
        sessionStorage.setItem('jp-workspace.visit-sent.v1', '1');
      } catch { }
      fetch('/api/usage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          action: 'visit',
          clientId: getPresenceClientId(),
          tabId,
          engaged: true,
          registered: Boolean(globalThis.JPAuth?.isAuthenticated?.()),
        }),
      }).catch(() => { });
    },
    async trackCopy(tool, text) {
      forwardAuthUsageEvent('tool_use', tool, text || '');
      globalThis.JPShiftScratchpad?.recordToolAction?.(tool);
      if (!available || !tools.includes(tool) || !text) return;
      let signature;
      try { signature = await fingerprint(text); } catch { return; }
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
    Object.keys(brandQuickRefData).forEach(brand => brandSelect.add?.(new Option(brand, brand)));
  }
  const agentInput = $('ws-agent-name');
  if (agentInput) {
    try { agentInput.value = localStorage.getItem(FIVE9_WS_AGENT_KEY) || ''; } catch { }
  }

  ['ws-agent-name', 'ws-first-name', 'ws-bank-name'].forEach(id => $(id)?.addEventListener?.('input', updateFive9Worksheet));
  ['ws-brand', ...FIVE9_WS_VERIFY_IDS].forEach(id => $(id)?.addEventListener?.('change', updateFive9Worksheet));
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
  initFive9MiniNotation();
  updateFive9Worksheet();
}

let wsMiniNoteId = '';
const wsMiniNoteState = {};

function getWsMiniState(noteId) {
  if (!wsMiniNoteState[noteId]) {
    wsMiniNoteState[noteId] = { values: {}, checked: new Set(), itemInputs: {} };
  }
  return wsMiniNoteState[noteId];
}

function populateWsMiniNoteSelect(filterText = '') {
  const sel = $('ws-mini-note-select');
  const resultsEl = $('ws-mini-search-results');
  const q = String(filterText || '').trim().toLowerCase();
  const list = availableEpicNotes
    .filter(n => {
      if (!q) return true;
      return n.title.toLowerCase().includes(q)
        || (n.category || '').toLowerCase().includes(q)
        || (n.aliases || []).some(a => a.toLowerCase().includes(q));
    })
    .sort((a, b) => (q ? scoreNoteSearch(b, q) - scoreNoteSearch(a, q) : 0));

  if (sel) {
    sel.innerHTML = '';
    const defaultLabel = q
      ? (list.length ? `${list.length} matching process${list.length === 1 ? '' : 'es'}...` : 'No matching processes')
      : 'Select a process or issue...';
    sel.add?.(new Option(defaultLabel, ''));
    list.forEach(n => {
      sel.add?.(new Option(`${n.title} (${n.category})`, n.id));
    });
    if (wsMiniNoteId && list.some(n => n.id === wsMiniNoteId)) {
      sel.value = wsMiniNoteId;
    }
  }

  if (resultsEl) {
    resultsEl.innerHTML = '';
    if (!q) {
      resultsEl.hidden = true;
    } else {
      resultsEl.hidden = false;
      if (!list.length) {
        const empty = document.createElement('div');
        empty.className = 'ws-mini-search-empty';
        empty.textContent = `No processes match "${String(filterText).trim()}".`;
        resultsEl.appendChild(empty);
      } else {
        list.slice(0, 12).forEach(n => {
          const item = document.createElement('button');
          item.type = 'button';
          item.className = 'ws-mini-search-item';
          const titleSpan = document.createElement('span');
          titleSpan.textContent = n.title;
          const catSpan = document.createElement('span');
          catSpan.className = 'ws-mini-search-cat';
          catSpan.textContent = n.category;
          item.appendChild(titleSpan);
          item.appendChild(catSpan);
          item.onclick = () => {
            selectWsMiniNote(n.id);
            resultsEl.hidden = true;
          };
          resultsEl.appendChild(item);
        });
      }
    }
  }
  return list;
}

function updateWsMiniNoteOutput() {
  const note = availableEpicNotes.find(n => n.id === wsMiniNoteId);
  const outEl = $('ws-mini-note-output');
  const copyBtn = $('ws-mini-note-copy');
  const statusEl = $('ws-mini-note-status');
  if (!note) {
    if (outEl) outEl.value = '';
    if (copyBtn) copyBtn.disabled = true;
    if (statusEl) statusEl.textContent = 'Select a process above to build & copy your note.';
    return '';
  }

  const st = getWsMiniState(note.id);
  let output = '';
  if (note.id === 'note-pay-in-full') {
    const v = st.values;
    const raw = generatePifNote({
      requestDate: v.requestDate || getUsBusinessToday(),
      processDate: v.processDate || getNextBusinessDay(getUsBusinessToday()),
      pifAmount: v.pifAmount || '',
      paymentMethod: v.paymentMethod || 'ACH',
      dcDisputeValidated: v.dcDisputeValidated || 'NA',
      achPolicyReviewed: v.achPolicyReviewed || 'NA',
      disclosureRead: v.disclosureRead || 'Y',
      managedFees: v.managedFees || '',
      pendingNotify: v.pendingNotify || 'NA',
      authEmailSent: v.authEmailSent || 'Y'
    });
    output = (v.pifAmount && responseAmount(v.pifAmount)) ? formatNotationWithTitle('PAY IN FULL', raw) : '';
  } else if (Array.isArray(note.checklistItems)) {
    const lines = [];
    note.checklistItems.forEach(item => {
      if (!st.checked.has(item.key)) return;
      if (item.hasInput) {
        const txt = String(st.itemInputs[item.key] || '').trim();
        if (txt) lines.push(`${item.prefix} ${txt}`);
      } else {
        lines.push(item.text);
      }
    });
    output = lines.length ? formatNotationWithTitle(note.title, lines.join('\n')) : '';
  } else {
    const placeholders = parseTemplatePlaceholders(note.body);
    let body = note.body;
    placeholders.forEach(p => {
      const rawVal = String(st.values[p.raw] || '').trim();
      const formatted = p.type === 'date' ? (formatSkipPaymentDate(rawVal) || p.raw) : (rawVal || p.raw);
      body = body.replaceAll(p.raw, formatted);
    });
    output = formatNotationWithTitle(note.title, body);
  }

  if (outEl) outEl.value = output;
  if (copyBtn) copyBtn.disabled = !output;
  if (statusEl) {
    statusEl.textContent = output
      ? `${note.title} ready (${output.split('\n').length} lines).`
      : `Fill in ${note.title} details above to generate notation.`;
  }
  return output;
}

function renderWsMiniFields(note) {
  const container = $('ws-mini-note-fields');
  if (!container) return;
  container.innerHTML = '';
  if (!note) return;
  const st = getWsMiniState(note.id);

  const addGroup = (labelText, inputEl) => {
    const grp = document.createElement('div');
    grp.className = 'ws-mini-field-group';
    const lbl = document.createElement('label');
    lbl.textContent = labelText;
    grp.appendChild(lbl);
    grp.appendChild(inputEl);
    container.appendChild(grp);
  };

  if (note.id === 'note-pay-in-full') {
    const today = getUsBusinessToday();
    const nextBiz = getNextBusinessDay(today);
    if (!st.values.requestDate) st.values.requestDate = today;
    if (!st.values.processDate) st.values.processDate = nextBiz;
    if (!st.values.paymentMethod) st.values.paymentMethod = 'ACH';
    if (!st.values.dcDisputeValidated) st.values.dcDisputeValidated = 'NA';
    if (!st.values.achPolicyReviewed) st.values.achPolicyReviewed = 'NA';
    if (!st.values.disclosureRead) st.values.disclosureRead = 'Y';
    if (!st.values.pendingNotify) st.values.pendingNotify = 'NA';
    if (!st.values.authEmailSent) st.values.authEmailSent = 'Y';

    const specs = [
      { key: 'requestDate', label: 'Customer Request Date', type: 'date' },
      { key: 'processDate', label: 'PIF Processing Date', type: 'date' },
      { key: 'pifAmount', label: 'PIF Amount ($)', type: 'currency', placeholder: '$0.00' },
      { key: 'paymentMethod', label: 'Payment Method', type: 'select', options: ['ACH', 'Debit Card', 'Credit Card', 'Direct Deposit', 'Wire / Money Transfer', 'MoneyGram'] },
      { key: 'dcDisputeValidated', label: 'No DC Dispute Flag (Y/N/NA)', type: 'select', options: ['NA', 'Y', 'N'] },
      { key: 'achPolicyReviewed', label: 'ACH Policy Reviewed (Y/N/NA)', type: 'select', options: ['NA', 'Y', 'N'] },
      { key: 'disclosureRead', label: 'Payment Disclosure Read', type: 'select', options: ['Y', 'N'] },
      { key: 'managedFees', label: 'Managed Fee(s) (optional)', type: 'text', placeholder: 'e.g. $0.00 or No amendments' },
      { key: 'pendingNotify', label: 'Notified Pending Payment', type: 'select', options: ['NA', 'Y', 'N'] },
      { key: 'authEmailSent', label: 'Payment Auth Email Sent', type: 'select', options: ['Y', 'N'] }
    ];
    specs.forEach(sp => {
      if (sp.type === 'select') {
        const s = document.createElement('select');
        sp.options.forEach(opt => s.add(new Option(opt, opt)));
        s.value = st.values[sp.key] || '';
        s.addEventListener('change', () => {
          st.values[sp.key] = s.value;
          updateWsMiniNoteOutput();
        });
        addGroup(sp.label, s);
      } else {
        const inp = document.createElement('input');
        inp.type = sp.type === 'date' ? 'date' : 'text';
        if (sp.type === 'currency') {
          inp.inputMode = 'decimal';
          inp.value = st.values[sp.key] || '$';
          attachCurrencyInput(inp);
        } else {
          inp.value = st.values[sp.key] || '';
        }
        if (sp.placeholder) inp.placeholder = sp.placeholder;
        inp.addEventListener('input', () => {
          st.values[sp.key] = inp.value;
          updateWsMiniNoteOutput();
        });
        inp.addEventListener('change', () => {
          st.values[sp.key] = inp.value;
          updateWsMiniNoteOutput();
        });
        addGroup(sp.label, inp);
      }
    });
    return;
  }

  if (Array.isArray(note.checklistItems)) {
    note.checklistItems.forEach(item => {
      const wrap = document.createElement('label');
      wrap.className = 'ws-radio ws-mini-full';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = st.checked.has(item.key);
      cb.addEventListener('change', () => {
        if (cb.checked) st.checked.add(item.key);
        else st.checked.delete(item.key);
        updateWsMiniNoteOutput();
      });
      const span = document.createElement('span');
      span.textContent = item.hasInput ? item.prefix : item.text;
      wrap.appendChild(cb);
      wrap.appendChild(span);
      container.appendChild(wrap);
      if (item.hasInput) {
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'additional-note-text-input ws-mini-full';
        inp.placeholder = item.placeholder || '';
        inp.value = st.itemInputs[item.key] || '';
        inp.addEventListener('input', () => {
          st.itemInputs[item.key] = inp.value;
          if (inp.value.trim()) {
            st.checked.add(item.key);
            cb.checked = true;
          }
          updateWsMiniNoteOutput();
        });
        container.appendChild(inp);
      }
    });
    return;
  }

  const placeholders = parseTemplatePlaceholders(note.body);
  placeholders.forEach(p => {
    const custom = NOTE_CUSTOM_DROPDOWNS[note.id] && NOTE_CUSTOM_DROPDOWNS[note.id][p.raw];
    if (custom) {
      const s = document.createElement('select');
      s.add(new Option(custom.placeholder || 'Select...', ''));
      (custom.options || []).forEach(opt => s.add(new Option(opt, opt)));
      s.value = st.values[p.raw] || custom.defaultValue || '';
      if (!st.values[p.raw] && custom.defaultValue) {
        st.values[p.raw] = custom.defaultValue;
      }
      s.addEventListener('change', () => {
        st.values[p.raw] = s.value;
        updateWsMiniNoteOutput();
      });
      addGroup(custom.label || p.label, s);
    } else if (p.type === 'yn' || p.type === 'yna') {
      const s = document.createElement('select');
      if (p.type === 'yna') {
        s.add(new Option('Select Y / NA', ''));
        s.add(new Option('Y', 'Y'));
        s.add(new Option('NA', 'NA'));
      } else {
        s.add(new Option('Select Y / N', ''));
        s.add(new Option('Y', 'Y'));
        s.add(new Option('N', 'N'));
      }
      s.value = st.values[p.raw] || '';
      s.addEventListener('change', () => {
        st.values[p.raw] = s.value;
        updateWsMiniNoteOutput();
      });
      addGroup(p.label, s);
    } else {
      const inp = document.createElement('input');
      inp.type = p.type === 'date' ? 'date' : 'text';
      inp.placeholder = p.raw;
      inp.value = st.values[p.raw] || '';
      inp.addEventListener('input', () => {
        st.values[p.raw] = inp.value;
        updateWsMiniNoteOutput();
      });
      inp.addEventListener('change', () => {
        st.values[p.raw] = inp.value;
        updateWsMiniNoteOutput();
      });
      addGroup(p.label, inp);
    }
  });
}

function selectWsMiniNote(noteId) {
  wsMiniNoteId = noteId || '';
  activeMiniPinNoteId = wsMiniNoteId;
  if ($('ws-mini-note-select')) $('ws-mini-note-select').value = wsMiniNoteId;
  document.querySelectorAll?.('#ws-mini-quick-chips .ws-mini-chip, #ws-mini-personal-chips .ws-mini-chip').forEach(btn => {
    btn.classList.toggle('active', btn.dataset?.templateKey === wsMiniNoteId);
  });
  syncActiveNotePinButtons();
  const note = availableEpicNotes.find(n => n.id === wsMiniNoteId) || null;
  renderWsMiniFields(note);
  return updateWsMiniNoteOutput();
}

function initFive9MiniNotation() {
  populateWsMiniNoteSelect('');
  renderWsMiniPersonalChips();
  syncActiveNotePinButtons();
  if ($('ws-mini-note-search')) {
    $('ws-mini-note-search').addEventListener('input', e => populateWsMiniNoteSelect(e.target.value));
    $('ws-mini-note-search').addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const matches = populateWsMiniNoteSelect(e.target.value);
        if (matches && matches.length) {
          e.preventDefault?.();
          selectWsMiniNote(matches[0].id);
          if ($('ws-mini-search-results')) $('ws-mini-search-results').hidden = true;
        }
      }
    });
  }
  if ($('ws-mini-note-select')) {
    $('ws-mini-note-select').addEventListener('change', e => selectWsMiniNote(e.target.value));
  }
  document.querySelectorAll?.('#ws-mini-quick-chips .ws-mini-chip').forEach(btn => {
    btn.onclick = () => selectWsMiniNote(btn.dataset?.templateKey || '');
  });
  if ($('ws-mini-pin-btn')) {
    $('ws-mini-pin-btn').onclick = () => {
      if (wsMiniNoteId) togglePinEpicNote(wsMiniNoteId);
    };
  }
  if ($('ws-mini-note-clear')) {
    $('ws-mini-note-clear').onclick = () => {
      if (wsMiniNoteId) delete wsMiniNoteState[wsMiniNoteId];
      selectWsMiniNote(wsMiniNoteId);
    };
  }
  if ($('ws-mini-note-copy')) {
    $('ws-mini-note-copy').onclick = async () => {
      const text = $('ws-mini-note-output')?.value || '';
      if (!text) return;
      try { await navigator.clipboard.writeText(text); } catch { }
      globalThis.JPUsage?.trackCopy('five9-mini-note');
      if (wsMiniNoteId) {
        recordEpicNoteUsage(wsMiniNoteId, { copied: true });
        globalThis.JPUsage?.trackNoteCopy?.(wsMiniNoteId, text);
      }
      const btn = $('ws-mini-note-copy');
      if (btn) {
        btn.textContent = 'Copied!';
        setTimeout(() => { if ($('ws-mini-note-copy')) $('ws-mini-note-copy').textContent = 'Copy Notation'; }, 1600);
      }
      if ($('ws-mini-note-status')) $('ws-mini-note-status').textContent = 'Notation copied to clipboard.';
    };
  }
  if ($('ws-mini-open-full')) {
    $('ws-mini-open-full').onclick = () => {
      if (wsMiniNoteId) selectEpicNote(wsMiniNoteId);
      routeTo('phone', 'notes');
    };
  }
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
  const isGrammar = section === 'grammar';
  const isWorksheet = section === 'worksheet';
  const isUsage = section === 'usage';

  // Toggle Section Views
  let hasStoredAuthHint = false;
  try {
    hasStoredAuthHint = typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('jp-workspace.auth-hint.v1'));
  } catch { }
  const authApi = globalThis.JPAuth;
  const suppressHomeForAuth = isHome && (
    Boolean(authApi?.isSessionPending?.() && authApi?.getState?.()?.sessionHint) ||
    (!authApi && hasStoredAuthHint)
  );
  if ($('homeview')) $('homeview').hidden = !isHome || suppressHomeForAuth;
  if (typeof document !== 'undefined' && !suppressHomeForAuth) {
    document.documentElement?.classList?.remove?.('jp-prepaint-hide-home');
  }
  if ($('aboutview')) $('aboutview').hidden = !isAbout;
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
  if ($('payoffview')) $('payoffview').hidden = !isPayoff;
  if ($('brandsview')) $('brandsview').hidden = !isBrands;
  if ($('payrollview')) $('payrollview').hidden = !isPayroll;
  if ($('phoneticsview')) $('phoneticsview').hidden = !isPhonetics;
  if ($('addressguideview')) $('addressguideview').hidden = !isAddressGuide;
  if ($('grammarview')) $('grammarview').hidden = !isGrammar;
  if ($('worksheetview')) $('worksheetview').hidden = !isWorksheet;
  if ($('usage-panel')) $('usage-panel').hidden = !isUsage;

  // Toggle Sub-Navigation based on active desk and view
  if (isHome || isAbout || isBank || isBankDir || isBrands || isPayroll || isPhonetics || isGrammar || isLogin || isProfile || isMemberProfile || isUpdates || isTestimonials || isAdmin) {
    if ($('subnav-phone')) $('subnav-phone').hidden = true;
    if ($('subnav-chat')) $('subnav-chat').hidden = true;
    if ($('chat-session-bar')) $('chat-session-bar').hidden = true;
  } else {
    if ($('subnav-phone')) $('subnav-phone').hidden = currentDesk !== 'phone';
    if ($('subnav-chat')) $('subnav-chat').hidden = currentDesk !== 'chat';
    if ($('chat-session-bar')) $('chat-session-bar').hidden = currentDesk !== 'chat';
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
  if ($('topbar-section-title')) {
    $('topbar-section-title').textContent = topbarTitles[section] || 'JP Workspace';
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
    $('desk-bank-btn').classList.toggle('active', section === 'bank');
    $('desk-bank-btn').setAttribute('aria-pressed', section === 'bank' ? 'true' : 'false');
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
  if (section === 'home' || section === 'about' || section === 'bank' || section === 'bank-directory' || section === 'brands' || section === 'payroll' || section === 'phonetics' || section === 'address-guide' || section === 'grammar' || section === 'login' || section === 'profile' || section === 'member-profile' || section === 'updates' || section === 'testimonials' || section === 'admin') {
    const isHome = section === 'home';
    const isAbout = section === 'about';
    const isBankDir = section === 'bank-directory';
    const isBrands = section === 'brands';
    const isPayroll = section === 'payroll';
    const isPhonetics = section === 'phonetics';
    const isAddressGuide = section === 'address-guide';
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
              : isPayroll
                ? 'Reference'
                : isPhonetics || isAddressGuide || isGrammar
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
if ($('desk-phonetics-btn')) $('desk-phonetics-btn').onclick = () => routeTo(currentDesk, 'phonetics');
if ($('desk-address-guide-btn')) $('desk-address-guide-btn').onclick = () => routeTo(currentDesk, 'address-guide');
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
    $('workspace-destinations')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
}
if ($('home-hero-discover-btn')) {
  $('home-hero-discover-btn').onclick = e => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    $('home-problem')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      const bodyEl = $(`phone-script-text-${key}`);
      if (!bodyEl) return;
      const paragraphs = Array.from(bodyEl.querySelectorAll('p')).map(p => p.textContent.trim()).filter(Boolean);
      let text = paragraphs.join('\n\n');
      if (key === 'states') {
        const states = Array.from(document.querySelectorAll('#scriptsview .phone-script-states-grid li')).map(li => li.textContent.trim());
        if (states.length) text += '\n\n' + states.join('\n');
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
    getState() {
      return {
        activeScriptCat,
        searchQuery,
        showAllMode,
        activeScriptKey,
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
        const blob = new Blob([JSON.stringify({ items, prefs }, null, 2)], { type: 'application/json' });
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

  function importStructuredText(rawText, filename = '') {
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
            items = valid;
            prefs.sort = 'custom';
            saveItems();
            savePrefs();
            renderCustomNotes();
            return { importedCount: valid.length, folderCount: importedFolders.length };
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
      const created = {
        id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
        title,
        category: VALID_CATEGORIES.includes(entry?.category) ? entry.category : 'Script',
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
      const res = await globalThis.fetch('/api/shared-notes', { method: 'GET', credentials: 'same-origin', cache: 'no-store' });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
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
    const submitBtn = $('share-note-submit-btn');
    setShareAlert('');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sharing...'; }
    try {
      const res = await globalThis.fetch('/api/shared-notes', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          shareScope,
          recipientId,
          title: shareDraftItem.title,
          category: shareDraftItem.category,
          tag: shareDraftItem.tag || '',
          body: shareDraftItem.body,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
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
        const res = await globalThis.fetch('/api/shared-notes', {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: sharedId, directStatus: 'accepted' }),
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
        const res = await globalThis.fetch('/api/shared-notes', {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: sharedId }),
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
        const res = await globalThis.fetch('/api/shared-notes', {
          method: 'PATCH',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: sharedId, isPinned: nextPinned }),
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
        const res = await globalThis.fetch('/api/shared-notes', {
          method: 'DELETE',
          credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: sharedId }),
        });
        if (res.ok) await loadSharedNotes({ silent: true });
      } catch { } finally {
        btn.disabled = false;
      }
    }
  });

  globalThis.JPWorkspaceCloudSync = {
    hydrate: cloudPrefs => {
      if (!cloudPrefs || typeof cloudPrefs !== 'object') return;
      if (Array.isArray(cloudPrefs.pinnedNoteIds)) {
        pinnedNoteIds = cloudPrefs.pinnedNoteIds.filter(id => VALID_NOTE_ID_RE.test(id) && availableNoteById.has(id)).slice(0, 12);
        saveNotesPrefs();
        syncActiveNotePinButtons();
        syncBrowseCardPinStars();
        if ($('notes-browse-grid')) {
          renderNotesBrowseGrid(lastRenderedBrowseNotes || availableEpicNotes);
        }
        renderNotesSmartStrips();
        renderWsMiniPersonalChips();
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
      if (typeof cloudPrefs.chatDockCompact === 'boolean' && typeof setChatDockCompact === 'function') {
        setChatDockCompact(cloudPrefs.chatDockCompact, { persist: true, syncCloud: false });
      }
      globalThis.JPWorkspaceCustomNotes?.hydrateFromCloud?.(cloudPrefs);
      loadSharedNotes({ silent: true });
    },
  };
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

  // If query entered, search FAQs and EPIC Notes
  if (q.length > 1) {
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

function executeCommand(action) {
  if (!action) return;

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

    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      const keyLower = String(e.key || '').toLowerCase();
      const codeMatch = /^Digit([0-9])$/.exec(String(e.code || ''));
      const digit = codeMatch ? codeMatch[1] : (/^[0-9]$/.test(keyLower) ? keyLower : '');
      if (digit !== '') {
        const idx = digit === '0' ? 9 : Number(digit) - 1;
        const ordered = getOrderedChatScripts();
        const targetScript = ordered[idx];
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
  { width: '25%', status: 'Loading 62 EPIC required note templates & 23 Customer FAQs...' },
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

const HOME_SANDBOX_PHONE_SCENARIOS = {
  biweekly: {
    leftTitle: 'SYNTHETIC TRANSACTION ROWS',
    rightTitle: '4-DEPOSIT PAYROLL SUMMARY',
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
    leftTitle: 'SYNTHETIC TRANSACTION ROWS',
    rightTitle: '4-DEPOSIT PAYROLL SUMMARY',
    employer: 'Brightleaf Services',
    meta: 'Semi-monthly schedule (1st & 15th) | Exact integer-cent 4-deposit average',
    rows: [
      { label: '11/15/2026 Payroll Deposit', cents: 164000 },
      { label: '11/01/2026 Payroll Deposit', cents: 161000 },
      { label: '10/15/2026 Payroll Deposit', cents: 163500 },
      { label: '10/01/2026 Payroll Deposit', cents: 161500 }
    ]
  },
  'payoff-note': {
    leftTitle: 'SYNTHETIC PAYOFF INPUTS',
    rightTitle: 'STRUCTURED NOTATION PREVIEW',
    employer: 'Jordan Taylor (Sample Profile)',
    meta: 'Structured notation checklist using synthetic placeholder fields',
    fields: [
      ['Customer Name', 'Jordan Taylor'],
      ['Payoff Quote Amount', '$845.00'],
      ['Authorization Date', 'Next U.S. Business Day'],
      ['Account Ending', '****4210'],
      ['Pending Payment', 'NA']
    ],
    outputLines: [
      ['Document Type', 'Structured Payoff Summary'],
      ['Required Gate', 'All required fields present'],
      ['Business-Day Check', 'Skips weekends and U.S. federal holidays'],
      ['Processing Mode', 'Browser tab only | Zero server uploads']
    ]
  }
};

let activeHomeProblemView = 'both';
let homeEnvChatShowConcern = false;
let homeEnvPhoneShowNote = false;
let activeHomeSandboxDesk = 'chat';
let activeHomeSandboxChatScenario = 'payment';
let activeHomeSandboxChatOpts = { timestamps: false, concern: true, termination: true };
let activeHomeSandboxPhoneScenario = 'biweekly';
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

function renderHomeEnvChatPreview() {
  const container = $('home-env-chat-preview');
  const toggleBtn = $('home-env-chat-toggle');
  if (toggleBtn) {
    toggleBtn.setAttribute?.('aria-pressed', homeEnvChatShowConcern ? 'true' : 'false');
    toggleBtn.textContent = homeEnvChatShowConcern ? 'View: Clean Transcript' : 'View: Concern Extract';
  }
  if (!container || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  const entries = homeEnvChatShowConcern
    ? [
        ['Detected Concern:', 'Borrower requested a Friday payoff quote figure.'],
        ['Formatted Lead:', 'Payoff quote inquiry | Channel: Five9 Chat'],
        ['Status:', 'Ready for Payoff Quote calculator in 1 click']
      ]
    : [
        ['Customer (Jordan Taylor):', 'Hi, can I request a payoff quote for Friday?'],
        ['Agent:', 'I would be glad to help review your payoff quote.'],
        ['System:', 'Chat terminated by the agent']
      ];
  container.replaceChildren();
  entries.forEach(([speaker, text]) => {
    const row = document.createElement('div');
    row.className = 'home-mini-line';
    const s1 = document.createElement('span');
    s1.textContent = speaker;
    const s2 = document.createElement('span');
    s2.textContent = text;
    row.appendChild(s1);
    row.appendChild(s2);
    container.appendChild(row);
  });
}

function renderHomeEnvPhonePreview() {
  const container = $('home-env-phone-preview');
  const toggleBtn = $('home-env-phone-toggle');
  if (toggleBtn) {
    toggleBtn.setAttribute?.('aria-pressed', homeEnvPhoneShowNote ? 'true' : 'false');
    toggleBtn.textContent = homeEnvPhoneShowNote ? 'View: Payroll Finder' : 'View: Payoff Note';
  }
  if (!container || typeof document === 'undefined' || typeof document.createElement !== 'function') return;
  const rows = homeEnvPhoneShowNote
    ? [
        ['Customer (Sample)', 'Jordan Taylor (****4210)', false],
        ['Quoted Payoff', '$845.00 (Next U.S. Business Day)', false],
        ['Pending Payment', 'NA (Verified before notation copy)', false],
        ['Notation Status', 'Required Fields Complete & Verified', true]
      ]
    : [
        ['11/01/2026 · NORTHWIND LOGISTICS', '$1,350.00', false],
        ['10/18/2026 · NORTHWIND LOGISTICS', '$1,400.00', false],
        ['10/04/2026 · NORTHWIND LOGISTICS', '$1,360.00', false],
        ['4-Deposit Synthetic Average', '$1,375.00', true]
      ];
  container.replaceChildren();
  rows.forEach(([left, right, isTotal]) => {
    const row = document.createElement('div');
    row.className = isTotal ? 'home-mini-ledger-total' : 'home-mini-ledger-row';
    const s = document.createElement('span');
    s.textContent = left;
    const st = document.createElement('strong');
    st.textContent = right;
    row.appendChild(s);
    row.appendChild(st);
    container.appendChild(row);
  });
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

function renderHomeSandboxPhone() {
  const spec = HOME_SANDBOX_PHONE_SCENARIOS[activeHomeSandboxPhoneScenario] || HOME_SANDBOX_PHONE_SCENARIOS.biweekly;
  if (typeof document !== 'undefined' && typeof document.querySelectorAll === 'function') {
    document.querySelectorAll('[data-sandbox-phone-scenario]').forEach(btn => {
      const match = btn.dataset?.sandboxPhoneScenario === activeHomeSandboxPhoneScenario;
      btn.classList?.toggle('active', match);
      btn.setAttribute?.('aria-pressed', match ? 'true' : 'false');
    });
  }
  if ($('sandbox-phone-left-title')) $('sandbox-phone-left-title').textContent = spec.leftTitle;
  if ($('sandbox-phone-right-title')) $('sandbox-phone-right-title').textContent = spec.rightTitle;
  if ($('sandbox-phone-employer')) $('sandbox-phone-employer').textContent = spec.employer;
  if ($('sandbox-phone-meta')) $('sandbox-phone-meta').textContent = spec.meta;

  const inputEl = $('sandbox-phone-input');
  const outputEl = $('sandbox-phone-output');
  if (!inputEl || !outputEl || typeof document === 'undefined' || typeof document.createElement !== 'function') return;

  inputEl.replaceChildren();
  outputEl.replaceChildren();

  if (spec.rows) {
    const totalCents = spec.rows.reduce((sum, r) => sum + r.cents, 0);
    const avgCents = Math.round(totalCents / spec.rows.length);
    spec.rows.forEach(item => {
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
  } else {
    spec.fields.forEach(([k, v]) => {
      const row = document.createElement('div');
      row.className = 'home-mini-ledger-row';
      const s = document.createElement('span');
      s.textContent = k;
      const st = document.createElement('strong');
      st.textContent = v;
      row.appendChild(s);
      row.appendChild(st);
      inputEl.appendChild(row);
    });
    spec.outputLines.forEach(([k, v], i) => {
      const row = document.createElement('div');
      row.className = i === 1 ? 'home-mini-ledger-total' : 'home-mini-ledger-row';
      const s = document.createElement('span');
      s.textContent = k;
      const st = document.createElement('strong');
      st.textContent = v;
      row.appendChild(s);
      row.appendChild(st);
      outputEl.appendChild(row);
    });
  }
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

  if ($('home-env-chat-toggle')) {
    $('home-env-chat-toggle').onclick = () => {
      homeEnvChatShowConcern = !homeEnvChatShowConcern;
      renderHomeEnvChatPreview();
    };
  }
  if ($('home-env-phone-toggle')) {
    $('home-env-phone-toggle').onclick = () => {
      homeEnvPhoneShowNote = !homeEnvPhoneShowNote;
      renderHomeEnvPhonePreview();
    };
  }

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
  if ($('sandbox-open-phone')) $('sandbox-open-phone').onclick = () => routeTo('phone', 'payroll');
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
        activeHomeSandboxPhoneScenario = btn.dataset.sandboxPhoneScenario;
        renderHomeSandboxPhone();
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
  renderHomeEnvChatPreview();
  renderHomeEnvPhonePreview();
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
    parseEpicLoanSummary,
    getBrandQuickRef,
    syncBrandQuickRefStrips,
    brandQuickRefData,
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
    routeTo,
    restoreRoute,
    showSection,
    FIVE9_WORKSHEET_STEP,
    FIVE9_WORKSHEET_ACTIONS,
    FIVE9_WORKSHEET_STEPS,
    selectWsMiniNote,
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
    renderWsMiniPersonalChips,
    getOrderedChatScripts,
    saveChatScriptOrder,
    applyChatQuickFill,
    clearChatQuickFill,
    openChatQuickFillModal,
    closeChatQuickFillModal,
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
    if (errorEl) errorEl.textContent = '';
    input.removeAttribute('aria-invalid');

    const auth = globalThis.JPAuth;
    const authEnforced = Boolean(auth && typeof auth.isAuthEnforced === 'function' && auth.isAuthEnforced());
    if (authEnforced && !auth.isAuthenticated?.()) {
      const msg = 'Please sign in with a registered account to look up the routing directory.';
      if (errorEl) errorEl.textContent = msg;
      if ($('bank-state-title')) $('bank-state-title').textContent = 'Sign In Required';
      if (status) status.textContent = msg;
      return;
    }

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
      const res = await globalThis.fetch(`/api/routing-lookup?routing=${encodeURIComponent(validation.routingNumber)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.found && data.bank) {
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
      } else {
        if ($('bank-state-title')) $('bank-state-title').textContent = res.status === 404 ? 'No Matching Bank Found' : 'Lookup Unavailable';
        if (status) status.textContent = data.error || 'Routing number not found in directory.';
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

// --- AI GRAMMAR CHECKER & FIVE9 CHAT AUTO-SUMMARY (RAUNAI) ---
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

  // 1) Grammar Checker Controller
  let activeGrammarMode = 'grammar';
  let showGrammarDiff = true;
  let lastCheckedSource = '';
  const gInput = $('grammar-input');
  const gOutput = $('grammar-output');
  const gDiffView = $('grammar-diff-view');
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

  function isGrammarUnlocked() {
    const auth = globalThis.JPAuth;
    if (!auth) return true;
    const enforced = typeof auth.isAuthEnforced === 'function' ? auth.isAuthEnforced() : true;
    if (!enforced) return true;
    if (auth.isAuthenticated?.()) return true;
    const st = auth.getState?.();
    if (st && !st.sessionResolved && st.sessionHint) return true;
    return false;
  }

  function syncGrammarAuthLock() {
    const unlocked = isGrammarUnlocked();
    if (gGuestLock) gGuestLock.hidden = unlocked;
    if (gInput) {
      gInput.disabled = !unlocked;
      gInput.readOnly = !unlocked;
      if (!unlocked) {
        gInput.value = '';
        gInput.placeholder = 'Sign in with your registered account to type, paste, and polish messages...';
      } else {
        gInput.placeholder = 'Type or paste your customer reply here, then press Check & Polish (or Ctrl+Enter)...';
      }
    }
    if (gOutput) {
      gOutput.disabled = !unlocked;
      gOutput.readOnly = !unlocked;
    }
    if (gPasteBtn) gPasteBtn.disabled = !unlocked;
    syncGrammarButtons();
  }

  gGuestSigninBtn?.addEventListener('click', () => {
    globalThis.JPAuth?.setPendingRoute?.('chat', 'grammar', 'Sign in to unlock the Grammar & Writing Studio.');
    routeTo(currentDesk, 'login');
  });

  globalThis.JPGrammarStudio = {
    syncAuthLock: syncGrammarAuthLock,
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
    const outVal = String(gOutput?.value || '').trim();
    const isToneMode = activeGrammarMode === 'tone';
    const canDiff = Boolean(showGrammarDiff && !isToneMode && outVal && lastCheckedSource);
    if (gDiffView) {
      gDiffView.hidden = !canDiff;
      if (canDiff) gDiffView.innerHTML = buildWordDiffHtml(lastCheckedSource, outVal);
    }
    if (gOutput) gOutput.hidden = canDiff;
    if (gDiffToggle) {
      gDiffToggle.classList?.toggle?.('active', showGrammarDiff);
      gDiffToggle.setAttribute?.('aria-pressed', showGrammarDiff ? 'true' : 'false');
    }
  }

  function syncGrammarButtons() {
    const unlocked = isGrammarUnlocked();
    const rawIn = String(gInput?.value || '');
    const rawOut = String(gOutput?.value || '');
    const hasInput = unlocked && Boolean(rawIn.trim());
    const hasOutput = unlocked && Boolean(rawOut.trim());
    if (gCheckBtn) gCheckBtn.disabled = !hasInput;
    if (gClearBtn) gClearBtn.disabled = !unlocked || (!rawIn && !rawOut);
    if (gPasteBtn) gPasteBtn.disabled = !unlocked;
    if (gCopyBtn) gCopyBtn.disabled = !hasOutput;
    if (gReplaceBtn) gReplaceBtn.disabled = !hasOutput;
    if (gCharCount) gCharCount.textContent = `${countWords(rawIn)} words \u00b7 ${rawIn.length} / 3000 chars`;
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
    return 'Check & Polish';
  }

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
    if (!autoCheckEnabled || !isGrammarUnlocked()) return;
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
      const res = await globalThis.fetch('/api/ai-assist', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        signal: myCtrl?.signal,
        body: JSON.stringify({
          action: 'grammar',
          mode: activeGrammarMode,
          text: safeText,
          stream: true,
        }),
      });

      const contentType = String(res.headers?.get?.('content-type') || '').toLowerCase();
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setGrammarAlert(errData.error || 'Could not check grammar right now.', 'error');
        return;
      }

      let corrected = '';
      let changes = null;

      if (contentType.includes('text/event-stream') && res.body && typeof res.body.getReader === 'function') {
        // Show live textarea while tokens stream in so the user sees instant output
        if (gDiffView) gDiffView.hidden = true;
        if (gOutput) {
          gOutput.hidden = false;
          gOutput.value = '';
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buf = '';
        let gotFirstChunk = false;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += decoder.decode(value, { stream: true });
          let nlIdx;
          while ((nlIdx = buf.indexOf('\n')) !== -1) {
            const line = buf.slice(0, nlIdx).trim();
            buf = buf.slice(nlIdx + 1);
            if (!line.startsWith('data:')) continue;
            const payloadStr = line.slice(5).trim();
            if (!payloadStr) continue;
            try {
              const evt = JSON.parse(payloadStr);
              if (typeof evt.delta === 'string' && evt.delta.length > 0) {
                if (!gotFirstChunk) {
                  gotFirstChunk = true;
                  gOutputStage?.classList?.remove?.('is-checking');
                }
                corrected += evt.delta;
                if (gOutput) gOutput.value = corrected;
              }
            } catch {
              // ignore partial event
            }
          }
        }
        corrected = corrected.trim() || safeText;
        changes = buildLocalGrammarChanges(safeText, corrected, activeGrammarMode);
      } else {
        const data = await res.json().catch(() => ({}));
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
  });

  fmtSummaryCopyBtn?.addEventListener('click', async () => {
    const val = String(fmtSummaryOutput?.value || '').trim();
    if (!val) return;
    try { await navigator.clipboard.writeText(val); } catch { }
    globalThis.JPUsage?.trackCopy('chat-ai-summary', val);
    fmtSummaryCopyBtn.textContent = 'Copied!';
    setTimeout(() => { if (fmtSummaryCopyBtn) fmtSummaryCopyBtn.textContent = 'Copy Summary'; }, 1400);
  });

  fmtSummaryBtn?.addEventListener('click', async () => {
    const transcript = String($('output')?.value || $('raw')?.value || '').trim();
    if (!transcript) return;
    const customerName = String($('customer')?.value || '').trim();
    const { clean: safeTranscript } = redactPiiClientSide(transcript, customerName);
    fmtSummaryBtn.disabled = true;
    fmtSummaryBtn.textContent = 'Summarizing...';
    fmtSummaryBtn.classList?.add?.('is-loading');
    fmtSummaryBtn.setAttribute?.('aria-busy', 'true');
    try {
      const res = await globalThis.fetch('/api/ai-assist', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'chat-summary', text: safeTranscript }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.summary) {
        if (fmtSummaryOutput) fmtSummaryOutput.value = data.summary;
        if (fmtSummaryBox) fmtSummaryBox.hidden = false;
        autosizeFmtSummary();
        globalThis.JPUsage?.trackCopy('chat-ai-summary', data.summary);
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

  function isDayOff(now = new Date(), sched = reminderSchedule) {
    const offList = Array.isArray(sched?.daysOff) ? sched.daysOff : [];
    return offList.includes(now.getDay());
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

  function saveReminderSchedule() {
    try {
      globalThis.localStorage?.setItem?.(REMINDER_STORAGE_KEY, JSON.stringify(reminderSchedule));
    } catch { }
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
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const configured = REMINDER_SLOTS
      .map(s => ({ ...s, time: sched[s.key], mins: parseMinutesOfDay(sched[s.key]) }))
      .filter(s => s.mins !== null)
      .sort((a, b) => a.mins - b.mins);
    if (!configured.length) return { state: 'empty', text: 'No times set', pillText: 'Breaks' };
    const upcoming = configured.find(s => s.mins >= nowMin);
    if (!upcoming) return { state: 'done', text: 'Done for today', pillText: 'Breaks' };
    const diff = upcoming.mins - nowMin;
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
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const configured = REMINDER_SLOTS
      .map(s => ({ ...s, time: reminderSchedule[s.key], mins: parseMinutesOfDay(reminderSchedule[s.key]) }))
      .filter(s => s.mins !== null)
      .sort((a, b) => a.mins - b.mins);
    if (!configured.length) {
      remChipsEl.innerHTML = '';
      return;
    }
    remChipsEl.innerHTML = configured.map(s => {
      const isNext = s.key === nextSlotKey;
      const isPassed = !isNext && s.mins < nowMin;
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

  function showReminderToast({ key, label, sub, playSound = true }) {
    activeReminderToast = { key, label, sub };
    if (remToastTitle) remToastTitle.textContent = `${label} Reminder`;
    if (remToastSub) remToastSub.textContent = sub;
    if (remToastEl) remToastEl.hidden = false;
    if (playSound) playReminderChime();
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
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const dayKey = localDateStamp(now);
    for (const s of REMINDER_SLOTS) {
      if (reminderSchedule[s.key] === hhmm) {
        const stamp = `${dayKey}:${s.key}:${hhmm}`;
        if (!firedReminderKeys.has(stamp)) {
          firedReminderKeys.add(stamp);
          showReminderToast({
            key: s.key,
            label: s.label,
            sub: `Scheduled for ${formatClock12(hhmm)}`,
          });
          return s.key;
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
      padInput?.focus?.();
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
      const res = await globalThis.fetch('/api/ai-assist', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'scratchpad-note', text: safeNotes }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.note) {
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
    if (polishedBox) polishedBox.hidden = true;
  });

  remEnabledEl?.addEventListener('change', () => {
    reminderSchedule.enabled = Boolean(remEnabledEl.checked);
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

  if (typeof document !== 'undefined') {
    document.addEventListener('click', e => {
      if (!remindersPopoverOpen) return;
      if (remMenuEl && typeof remMenuEl.contains === 'function' && remMenuEl.contains(e.target)) return;
      setRemindersPopoverOpen(false);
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
    { id: 'toggle-scratchpad', cat: 'global', title: 'Shift Scratchpad & Tally', desc: 'Open or close the session-only Shift Pad drawer', defaultKey: 'Alt+S', fixed: false },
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
      padBtn.setAttribute?.('title', `Open Session-Only Shift Scratchpad & Personal Tally (${padKey})`);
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
        const defaultSlotKey = idx < 10 ? `Alt+${idx === 9 ? 0 : idx + 1}` : '';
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
    { abbr: 'Trl', full: 'Trail', cat: 'suffix' },
    { abbr: 'Way', full: 'Way', cat: 'suffix' },
    { abbr: 'Xing', full: 'Crossing', cat: 'suffix' },
    // Units & Secondary Designators (12)
    { abbr: 'Apt', full: 'Apartment', cat: 'unit' },
    { abbr: 'Bldg', full: 'Building', cat: 'unit' },
    { abbr: 'Dept', full: 'Department', cat: 'unit' },
    { abbr: 'Fl', full: 'Floor', cat: 'unit' },
    { abbr: 'Frnt', full: 'Front', cat: 'unit' },
    { abbr: 'Lot', full: 'Lot', cat: 'unit' },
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
    for (const tok of tokens) {
      const hit = ABBR_MAP.get(tok);
      if (hit && !seen.has(tok)) {
        seen.add(tok);
        matches.push(hit);
      }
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
