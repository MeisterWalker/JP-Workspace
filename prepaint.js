(function () {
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

    var rawHash = (window.location.hash || '').split('?')[0].toLowerCase();
    var isHomeHash = !rawHash || rawHash === '#home' || rawHash === '#overview' || rawHash.indexOf('#home-') === 0 || rawHash === '#workspace-destinations';
    var hasAuthHint = false;
    try {
      var rawHint = localStorage.getItem('jp-workspace.auth-hint.v1');
      if (rawHint) {
        var parsedHint = JSON.parse(rawHint);
        var hasSessionStorage = typeof sessionStorage !== 'undefined' && sessionStorage;
        if (parsedHint && parsedHint.browserSessionBound === true && hasSessionStorage) {
          hasAuthHint = sessionStorage.getItem('jp-workspace.browser-session.v1') === 'active';
        } else {
          hasAuthHint = Boolean(parsedHint);
        }
      }
    } catch (e) { }
    if (hasAuthHint || !isHomeHash) {
      root.classList.add('jp-prepaint-hide-home');
    }

    var publicHashes = [
      '', '#home', '#overview', '#workspace-destinations',
      '#bank-lookup', '#bank-directory', '#military-phonetics',
      '#us-addresses', '#state-lookup', '#agent-drill',
      '#grammar-checker', '#about-jp', '#testimonials', '#login'
    ];
    var isPublicHash = isHomeHash || publicHashes.indexOf(rawHash) !== -1;
    if (!hasAuthHint && isPublicHash) {
      root.classList.add('jp-prepaint-public-showcase');
      if (isHomeHash) {
        root.classList.add('jp-prepaint-home-cinema');
      }
    }
  } catch (e) { }
})();
