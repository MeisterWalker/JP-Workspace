(function () {
  var HOLIDAY_SEASON_DEFAULT = true;
  var HOLIDAY_STORAGE_KEY = 'jp-workspace.holiday-mode.v1';

  function isHolidayModeEnabled(localStore, searchStr) {
    try {
      var params = new URLSearchParams(searchStr !== undefined ? searchStr : (typeof window !== 'undefined' ? (window.location.search || '') : ''));
      var urlHoliday = params.get('holiday');
      if (urlHoliday === '1' || urlHoliday === 'true') return true;
      if (urlHoliday === '0' || urlHoliday === 'false') return false;
    } catch (e) { }
    try {
      var ls = localStore || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (ls && typeof ls.getItem === 'function') {
        var saved = ls.getItem(HOLIDAY_STORAGE_KEY);
        if (saved === '1') return true;
        if (saved === '0') return false;
      }
    } catch (e) { }
    return HOLIDAY_SEASON_DEFAULT;
  }

  function hasValidAuthHint(localStore, sessionStore) {
    try {
      var ls = localStore || (typeof localStorage !== 'undefined' ? localStorage : null);
      if (!ls || typeof ls.getItem !== 'function') return false;
      var rawHint = ls.getItem('jp-workspace.auth-hint.v1');
      if (!rawHint) return false;
      var parsedHint = JSON.parse(rawHint);
      if (!parsedHint) return false;
      if (parsedHint.browserSessionBound === true) {
        var ss = sessionStore || (typeof sessionStorage !== 'undefined' ? sessionStorage : null);
        if (!ss || typeof ss.getItem !== 'function') return false;
        return ss.getItem('jp-workspace.browser-session.v1') === 'active';
      }
      return Boolean(parsedHint);
    } catch (e) {
      return false;
    }
  }

  var prepaintApi = {
    hasValidAuthHint: hasValidAuthHint,
    HOLIDAY_SEASON_DEFAULT: HOLIDAY_SEASON_DEFAULT,
    HOLIDAY_STORAGE_KEY: HOLIDAY_STORAGE_KEY,
    isHolidayModeEnabled: isHolidayModeEnabled
  };
  try {
    if (typeof window !== 'undefined' && window) {
      window.JPPrepaint = prepaintApi;
    }
  } catch (e) { }
  try {
    if (typeof globalThis !== 'undefined' && globalThis) {
      globalThis.JPPrepaint = prepaintApi;
    }
  } catch (e) { }

  try {
    var root = document.documentElement;
    var params = new URLSearchParams(window.location.search || '');
    var urlTheme = params.get('theme');
    var savedTheme = localStorage.getItem('jp-workspace.theme.v1');
    var theme = (urlTheme === 'light' || urlTheme === 'dark')
      ? urlTheme
      : (savedTheme === 'light' || savedTheme === 'dark') ? savedTheme : 'dark';
    root.dataset.theme = theme;
    root.style.colorScheme = theme;

    var urlPalette = params.get('palette');
    var palette = (urlPalette || localStorage.getItem('jp-workspace.palette.v1') || 'default').trim().toLowerCase();
    var validPalettes = ['default', 'pink', 'ocean', 'emerald', 'violet', 'amber', 'crimson', 'teal', 'indigo', 'mono'];
    if (validPalettes.indexOf(palette) === -1) palette = 'default';
    root.dataset.palette = palette;

    var font = (localStorage.getItem('jp-workspace.font.v1') || 'default').trim().toLowerCase();
    if (font === 'serif') font = 'times';
    var validFonts = ['default', 'arial', 'calibri', 'segoe', 'verdana', 'tahoma', 'trebuchet', 'times', 'georgia', 'mono'];
    if (validFonts.indexOf(font) === -1) font = 'default';
    root.dataset.font = font;

    var density = (localStorage.getItem('jp-workspace.density.v1') || '').trim().toLowerCase();
    root.dataset.density = density === 'compact' ? 'compact' : 'comfortable';

    if (isHolidayModeEnabled()) {
      root.dataset.season = 'holiday';
    } else {
      delete root.dataset.season;
    }

    var rawHash = (window.location.hash || '').split('?')[0].toLowerCase();
    var isHomeHash = !rawHash || rawHash === '#home' || rawHash === '#overview' || rawHash.indexOf('#home-') === 0 || rawHash === '#workspace-destinations';
    var hasAuthHint = hasValidAuthHint();
    if (hasAuthHint || !isHomeHash) {
      root.classList.add('jp-prepaint-hide-home');
    }

    var publicHashes = [
      '', '#home', '#overview', '#workspace-destinations',
      '#bank-lookup', '#bank-directory', '#military-phonetics',
      '#us-addresses', '#state-lookup', '#area-codes', '#states', '#agent-drill',
      '#grammar-checker', '#chat-formatter', '#payroll-deposits', '#about-jp', '#testimonials', '#login'
    ];
    var isPublicHash = isHomeHash || publicHashes.indexOf(rawHash) !== -1;
    if (hasAuthHint && (isHomeHash || !isPublicHash)) {
      root.classList.add('jp-prepaint-auth-restoring');
    }
    if (!hasAuthHint && isPublicHash) {
      root.classList.add('jp-prepaint-public-showcase');
      if (isHomeHash) {
        root.classList.add('jp-prepaint-home-cinema');
      }
    }
  } catch (e) { }
})();
