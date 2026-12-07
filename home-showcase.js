/* ==========================================================================
   JP Workspace - Cinema Showcase Engine (home-showcase.js)
   100% self-hosted & CSP-safe ('self'):
   1. WebGL GLSL volumetric molten-orange hero light beam (+ Canvas2D fallback)
   2. Interactive 3D dotted Fresnel-halo globe with U.S. hub arcs
   3. Floating morphing public top navigation header (no sidebar on public side)
   4. Scroll-linked word highlight reveal, live Situation Finder playground & FAQ
   ========================================================================== */
(function initJPHomeShowcase(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.JPHomeShowcase = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createJPHomeShowcase(root) {
  'use strict';

  const doc = root.document;
  const reducedMotion = () => Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

  // --------------------------------------------------------------------------
  // 1. PUBLIC TOP NAVIGATION HEADER & SIDEBAR-FREE PUBLIC SHELL MODE
  // --------------------------------------------------------------------------
  const PUBLIC_SHOWCASE_SECTIONS = new Set([
    'home', 'bank', 'bank-directory', 'phonetics', 'address-guide',
    'drill', 'grammar', 'formatter', 'payroll', 'about', 'testimonials', 'login'
  ]);

  function hasValidRootAuthHint() {
    try {
      const prepaint = root.JPPrepaint || root.window?.JPPrepaint;
      if (prepaint && typeof prepaint.hasValidAuthHint === 'function') {
        return Boolean(prepaint.hasValidAuthHint(root.localStorage, root.sessionStorage));
      }
      const ls = root.localStorage;
      if (!ls || typeof ls.getItem !== 'function') return false;
      const rawHint = ls.getItem('jp-workspace.auth-hint.v1');
      if (!rawHint) return false;
      const parsedHint = JSON.parse(rawHint);
      if (!parsedHint) return false;
      if (parsedHint.browserSessionBound === true) {
        const ss = root.sessionStorage;
        if (!ss || typeof ss.getItem !== 'function') return false;
        return ss.getItem('jp-workspace.browser-session.v1') === 'active';
      }
      return Boolean(parsedHint);
    } catch {
      return false;
    }
  }

  function isSessionAuthOrPendingHint() {
    const authApi = root.JPAuth;
    if (authApi?.isAuthenticated?.()) return true;
    const authState = authApi?.getState?.();
    if (authState?.authenticated) return true;
    if (authApi?.isSessionPending?.() && authState?.sessionHint) return true;
    if (!authApi && hasValidRootAuthHint()) {
      return true;
    }
    return false;
  }

  function resolveCurrentSection(explicitSection) {
    if (explicitSection) return explicitSection;
    if (typeof root.JPWorkspaceRouter?.getCurrentSection === 'function') {
      const sec = root.JPWorkspaceRouter.getCurrentSection();
      if (sec) return sec;
    }
    if (typeof root.JPWorkspaceRouter?.getState === 'function') {
      const sec = root.JPWorkspaceRouter.getState()?.section;
      if (sec) return sec;
    }
    return 'home';
  }

  function syncShellMode({ section, authenticated } = {}) {
    if (!doc?.body) return;
    const isAuth = typeof authenticated === 'boolean'
      ? authenticated
      : isSessionAuthOrPendingHint();
    const activeSection = resolveCurrentSection(section);
    const isHome = activeSection === 'home';
    const isPublicSection = PUBLIC_SHOWCASE_SECTIONS.has(activeSection);

    // Preserve the full signed-in dashboard (sidebar, topbar, subnav, statusbar)
    // whenever authenticated OR viewing any desk/workspace module.
    // Only engage sidebar-free public showcase mode for signed-out public pages.
    const usePublicShowcase = !isAuth && isPublicSection;
    const useHomeCinema = isHome && !isAuth;
    doc.body.classList?.toggle?.('jp-public-showcase-mode', usePublicShowcase);
    doc.body.classList?.toggle?.('jp-home-cinema-active', useHomeCinema);
    doc.documentElement?.classList?.remove?.('jp-prepaint-public-showcase', 'jp-prepaint-home-cinema');

    const pubHeader = doc.getElementById?.('public-showcase-header');
    if (pubHeader) {
      pubHeader.hidden = !usePublicShowcase;
      pubHeader.dataset.section = activeSection;
      pubHeader.dataset.authenticated = isAuth ? 'true' : 'false';
    }

    const signInBtn = doc.getElementById?.('pub-nav-signin-btn');
    const openDeskBtn = doc.getElementById?.('pub-nav-open-desk-btn');
    if (signInBtn) signInBtn.hidden = isAuth;
    if (openDeskBtn) openDeskBtn.hidden = !isAuth;

    // Swap signed-out acquisition labels inside #homeview to direct operational labels when signed in
    const mapLookupBtn = doc.getElementById?.('us-map-open-lookup-btn');
    const mapLookupSpan = mapLookupBtn?.querySelector?.('span') || mapLookupBtn;
    if (mapLookupSpan) {
      mapLookupSpan.textContent = isAuth
        ? 'Open State Compliance'
        : 'Sign In for Full State Compliance';
    }
    const finalEnterBtn = doc.getElementById?.('home-final-enter-btn');
    if (finalEnterBtn) {
      finalEnterBtn.textContent = isAuth
        ? 'Enter Active Desk'
        : 'Sign In / Enter Desk';
    }

    // Keep Band 02 word-reveal fully lit immediately when embedded inside signed-in dashboard
    if (isAuth) {
      const revealEl = doc.getElementById?.('showcase-word-reveal');
      revealEl?.querySelectorAll?.('.sw-word')?.forEach?.(w => w.classList?.add?.('is-lit'));
    }

    // Highlight active public nav link
    if (pubHeader && typeof pubHeader.querySelectorAll === 'function') {
      pubHeader.querySelectorAll('[data-pub-route]').forEach(link => {
        const target = link.dataset?.pubRoute || '';
        const active = target === activeSection;
        link.classList?.toggle?.('is-active', active);
        if (active) link.setAttribute?.('aria-current', 'page');
        else link.removeAttribute?.('aria-current');
      });
    }
  }

  function initPublicShowcaseHeader() {
    const header = doc?.getElementById?.('public-showcase-header');
    if (!header) return;

    const refBtn = doc.getElementById?.('pub-nav-ref-btn');
    const refMenu = doc.getElementById?.('pub-nav-ref-menu');
    const mobileBtn = doc.getElementById?.('pub-nav-mobile-btn');
    const mobileDrawer = doc.getElementById?.('pub-nav-mobile-drawer');

    const closeMenus = () => {
      if (refMenu) refMenu.hidden = true;
      if (refBtn) refBtn.setAttribute?.('aria-expanded', 'false');
      if (mobileDrawer) mobileDrawer.hidden = true;
      if (mobileBtn) mobileBtn.setAttribute?.('aria-expanded', 'false');
    };

    refBtn?.addEventListener?.('click', e => {
      e?.stopPropagation?.();
      if (!refMenu) return;
      const nextOpen = Boolean(refMenu.hidden);
      refMenu.hidden = !nextOpen;
      refBtn.setAttribute?.('aria-expanded', nextOpen ? 'true' : 'false');
    });

    mobileBtn?.addEventListener?.('click', e => {
      e?.stopPropagation?.();
      if (!mobileDrawer) return;
      const nextOpen = Boolean(mobileDrawer.hidden);
      mobileDrawer.hidden = !nextOpen;
      mobileBtn.setAttribute?.('aria-expanded', nextOpen ? 'true' : 'false');
    });

    const handlePubRouteClick = e => {
      const target = e.target?.closest?.('[data-pub-route]');
      if (!target) return;
      e.preventDefault?.();
      const route = target.dataset?.pubRoute || 'home';
      const desk = target.dataset?.pubDesk
        || root.JPWorkspaceRouter?.getCurrentDesk?.()
        || root.JPWorkspaceRouter?.getState?.()?.desk
        || 'phone';
      closeMenus();
      if (typeof root.JPWorkspaceRouter?.routeTo === 'function') {
        root.JPWorkspaceRouter.routeTo(desk, route);
      } else if (root.location) {
        const hashMap = {
          home: '#home', bank: '#bank-lookup', 'bank-directory': '#bank-directory',
          phonetics: '#military-phonetics', 'address-guide': '#us-addresses',
          'state-lookup': '#state-lookup', drill: '#agent-drill', grammar: '#grammar-checker',
          formatter: '#chat-formatter', payroll: '#payroll-deposits',
          about: '#about-jp', testimonials: '#testimonials', login: '#login',
          notes: '#notes', payoff: '#pay-off',
        };
        root.location.hash = hashMap[route] || '#home';
      }
      if (typeof root.scrollTo === 'function') root.scrollTo({ top: 0, behavior: 'smooth' });
    };

    header.addEventListener?.('click', handlePubRouteClick);
    doc.getElementById?.('homeview')?.addEventListener?.('click', handlePubRouteClick);

    doc.addEventListener?.('click', e => {
      if (refMenu && !refMenu.hidden && !header.contains?.(e.target)) {
        closeMenus();
      }
    });
    doc.addEventListener?.('keydown', e => {
      if (e.key === 'Escape') closeMenus();
    });

    // Morph header into centered dark glass floating pill on scroll
    const onScroll = () => {
      const y = typeof root.scrollY === 'number' ? root.scrollY : 0;
      header.classList?.toggle?.('is-scrolled', y > 64);
    };
    root.addEventListener?.('scroll', onScroll, { passive: true });
    onScroll();
  }

  // --------------------------------------------------------------------------
  // 2. WEBGL GLSL VOLUMETRIC MOLTEN-ORANGE HERO BEAM (+ CANVAS2D FALLBACK)
  // --------------------------------------------------------------------------
  function initHeroBeam() {
    const canvas = doc?.getElementById?.('showcase-hero-canvas');
    if (!canvas || typeof canvas.getContext !== 'function') return;

    const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' });
    if (!gl) {
      initHeroBeamCanvas2D(canvas);
      return;
    }

    const vertSrc = `
      attribute vec2 a_pos;
      varying vec2 v_uv;
      void main() {
        v_uv = a_pos * 0.5 + 0.5;
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `;

    const fragSrc = `
      precision mediump float;
      varying vec2 v_uv;
      uniform float u_time;
      uniform vec2 u_res;
      uniform vec2 u_mouse;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec2 uv = v_uv;
        float aspect = u_res.x / max(u_res.y, 1.0);
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

        // Razor-crisp Gcore-style diagonal molten-orange shaft slicing from upper-right across deep obsidian
        vec2 origin = vec2(0.54 * aspect + (u_mouse.x - 0.5) * 0.08, 0.56 + (u_mouse.y - 0.5) * 0.05);
        vec2 dir = normalize(vec2(-0.76, -0.58));
        vec2 rel = p - origin;
        float along = dot(rel, dir);
        float perp = abs(rel.x * dir.y - rel.y * dir.x);

        // Tight core light shaft that tapers and stays strictly in the upper-right / center-right
        float spread = max(0.032, 0.036 + max(0.0, along) * 0.095);
        float coreBeam = exp(-pow(perp / spread, 2.0))
          * smoothstep(-0.08, 0.14, along)
          * exp(-max(0.0, along) * 2.15);

        // Soft feathered secondary halo around the beam
        float wideGlow = exp(-pow(perp / (spread * 2.6), 2.0))
          * smoothstep(-0.12, 0.18, along)
          * exp(-max(0.0, along) * 1.95);

        // Subtle atmospheric shimmer inside the ray only
        float n = noise(vec2(along * 4.2 - u_time * 0.24, perp * 10.0 + u_time * 0.08));
        float rays = 0.78 + 0.22 * n;

        // Focused corner source flare (upper right)
        float distOrigin = length(rel);
        float hotspot = exp(-distOrigin * 4.4) * 0.85;

        // Subtle localized warm aura behind the bottom-center JP Core chip
        float hubDist = length(vec2(p.x * 1.15, p.y + 0.30));
        float hubGlow = exp(-hubDist * 5.2) * 0.22;

        float intensity = (coreBeam * 0.92 + wideGlow * 0.28) * rays + hotspot + hubGlow;

        vec3 deepBg = vec3(0.026, 0.026, 0.034);
        vec3 deepAmber = vec3(0.72, 0.17, 0.03);
        vec3 moltenOrange = vec3(1.0, 0.35, 0.09);
        vec3 hotCore = vec3(1.0, 0.78, 0.54);

        vec3 col = deepBg;
        col += deepAmber * smoothstep(0.04, 0.55, intensity) * 0.72;
        col += moltenOrange * smoothstep(0.24, 1.05, intensity) * 0.78;
        col += hotCore * smoothstep(0.82, 1.75, intensity) * 0.52;

        // Gentle vignette keeping left and bottom crisp obsidian for 18:1 text contrast
        float vig = smoothstep(1.35, 0.35, length(p * vec2(0.75, 1.0)));
        col = mix(deepBg, col, 0.55 + 0.45 * vig);

        gl_FragColor = vec4(col, 1.0);
      }
    `;

    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, vertSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
    if (!vs || !fs) {
      initHeroBeamCanvas2D(canvas);
      return;
    }

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      initHeroBeamCanvas2D(canvas);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    const timeLoc = gl.getUniformLocation(prog, 'u_time');
    const resLoc = gl.getUniformLocation(prog, 'u_res');
    const mouseLoc = gl.getUniformLocation(prog, 'u_mouse');

    let mouseX = 0.5;
    let mouseY = 0.5;
    let targetX = 0.5;
    let targetY = 0.5;

    const resize = () => {
      const rect = canvas.getBoundingClientRect?.() || { width: 1200, height: 760 };
      const dpr = Math.min(root.devicePixelRatio || 1, 1.75);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();
    root.addEventListener?.('resize', resize);
    root.addEventListener?.('pointermove', e => {
      if (!root.innerWidth || !root.innerHeight) return;
      targetX = e.clientX / root.innerWidth;
      targetY = 1 - (e.clientY / root.innerHeight);
    }, { passive: true });

    const start = Date.now();
    const render = () => {
      const homeView = doc.getElementById?.('homeview');
      if (homeView && !homeView.hidden) {
        mouseX += (targetX - mouseX) * 0.05;
        mouseY += (targetY - mouseY) * 0.05;
        const t = reducedMotion() ? 1.2 : (Date.now() - start) * 0.001;
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1f(timeLoc, t);
        gl.uniform2f(resLoc, canvas.width, canvas.height);
        gl.uniform2f(mouseLoc, mouseX, mouseY);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      if (!reducedMotion() && typeof root.requestAnimationFrame === 'function') {
        root.requestAnimationFrame(render);
      }
    };
    render();
  }

  function initHeroBeamCanvas2D(canvas) {
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;
    const draw = () => {
      const rect = canvas.getBoundingClientRect?.() || { width: 1200, height: 760 };
      canvas.width = Math.max(1, Math.floor(rect.width));
      canvas.height = Math.max(1, Math.floor(rect.height));
      const w = canvas.width;
      const h = canvas.height;
      ctx.fillStyle = '#07070a';
      ctx.fillRect(0, 0, w, h);
      const grad = ctx.createRadialGradient(w * 0.92, h * 0.04, 10, w * 0.74, h * 0.22, w * 0.36);
      grad.addColorStop(0, 'rgba(255, 170, 96, 0.55)');
      grad.addColorStop(0.28, 'rgba(255, 84, 34, 0.26)');
      grad.addColorStop(0.65, 'rgba(180, 40, 12, 0.08)');
      grad.addColorStop(1, 'rgba(7, 7, 10, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    };
    draw();
    root.addEventListener?.('resize', draw);
  }

  // --------------------------------------------------------------------------
  // 3. INTERACTIVE 3D U.S. STATES MAP (ALL 50 STATES + DC, LIVE TELEMETRY)
  // --------------------------------------------------------------------------
  const US_MAP_LAYOUT = Object.freeze([
    { code: 'AK', col: 1, row: 1 }, { code: 'ME', col: 12, row: 1 },
    { code: 'WA', col: 2, row: 2 }, { code: 'MT', col: 3, row: 2 }, { code: 'ND', col: 4, row: 2 }, { code: 'MN', col: 5, row: 2 }, { code: 'WI', col: 6, row: 2 }, { code: 'MI', col: 8, row: 2 }, { code: 'VT', col: 10, row: 2 }, { code: 'NH', col: 11, row: 2 }, { code: 'MA', col: 12, row: 2 },
    { code: 'OR', col: 2, row: 3 }, { code: 'ID', col: 3, row: 3 }, { code: 'WY', col: 4, row: 3 }, { code: 'SD', col: 5, row: 3 }, { code: 'IA', col: 6, row: 3 }, { code: 'IL', col: 7, row: 3 }, { code: 'IN', col: 8, row: 3 }, { code: 'OH', col: 9, row: 3 }, { code: 'NY', col: 10, row: 3 }, { code: 'CT', col: 11, row: 3 }, { code: 'RI', col: 12, row: 3 },
    { code: 'CA', col: 2, row: 4 }, { code: 'NV', col: 3, row: 4 }, { code: 'UT', col: 4, row: 4 }, { code: 'CO', col: 5, row: 4 }, { code: 'NE', col: 6, row: 4 }, { code: 'MO', col: 7, row: 4 }, { code: 'KY', col: 8, row: 4 }, { code: 'WV', col: 9, row: 4 }, { code: 'PA', col: 10, row: 4 }, { code: 'NJ', col: 11, row: 4 },
    { code: 'AZ', col: 3, row: 5 }, { code: 'NM', col: 4, row: 5 }, { code: 'KS', col: 5, row: 5 }, { code: 'AR', col: 6, row: 5 }, { code: 'TN', col: 7, row: 5 }, { code: 'VA', col: 8, row: 5 }, { code: 'MD', col: 9, row: 5 }, { code: 'DE', col: 10, row: 5 }, { code: 'DC', col: 11, row: 5 },
    { code: 'OK', col: 5, row: 6 }, { code: 'LA', col: 6, row: 6 }, { code: 'MS', col: 7, row: 6 }, { code: 'AL', col: 8, row: 6 }, { code: 'NC', col: 9, row: 6 }, { code: 'SC', col: 10, row: 6 },
    { code: 'HI', col: 1, row: 7 }, { code: 'TX', col: 5, row: 7 }, { code: 'GA', col: 9, row: 7 }, { code: 'FL', col: 10, row: 7 },
  ]);

  function getStateDataByCode(code) {
    const list = root.JPStateLookup?.STATES;
    if (Array.isArray(list)) {
      const found = list.find(s => s.code === code);
      if (found) return found;
    }
    const restricted = Boolean(root.JPLendingStates?.isRestricted?.(code));
    return {
      code,
      name: code,
      restricted,
      tz: 'America/Chicago',
      tzGroup: 'central',
      tzLabel: 'Central (CT)',
      areaCodes: [],
    };
  }

  function initUsMap3D() {
    const stage = doc?.getElementById?.('showcase-us-map-stage');
    const plane = doc?.getElementById?.('showcase-us-map-plane');
    const grid = doc?.getElementById?.('showcase-us-map-grid');
    if (!grid) return;

    const filtersBar = doc.getElementById?.('us-map-filters');
    const toggle3dBtn = doc.getElementById?.('us-map-3d-toggle');
    const hudCode = doc.getElementById?.('us-map-hud-code');
    const hudName = doc.getElementById?.('us-map-hud-name');
    const hudStatus = doc.getElementById?.('us-map-hud-status');
    const hudTime = doc.getElementById?.('us-map-hud-time');
    const hudTcpa = doc.getElementById?.('us-map-hud-tcpa');
    const hudTz = doc.getElementById?.('us-map-hud-tz');
    const hudNote = doc.getElementById?.('us-map-hud-note');
    const hudCodes = doc.getElementById?.('us-map-hud-codes');
    const openLookupBtn = doc.getElementById?.('us-map-open-lookup-btn');

    let selectedCode = 'TX';
    let activeFilter = 'all';
    const isNarrowMobile = typeof root.innerWidth === 'number' && root.innerWidth > 0 && root.innerWidth <= 640;
    let is3d = !reducedMotion() && !isNarrowMobile;

    const tileEls = new Map();
    if (typeof grid.replaceChildren === 'function') grid.replaceChildren();
    else grid.innerHTML = '';

    US_MAP_LAYOUT.forEach(({ code, col, row }) => {
      const st = getStateDataByCode(code);
      const isNoDst = code === 'AZ' || code === 'HI';
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = `sc-us-tile${isNoDst ? ' is-nodst' : ''}${code === selectedCode ? ' is-selected' : ''}`;
      if (btn.style) {
        btn.style.gridColumn = String(col);
        btn.style.gridRow = String(row);
      }
      if (btn.dataset) {
        btn.dataset.stateCode = code;
        btn.dataset.tzGroup = st.tzGroup || 'central';
        btn.dataset.noDst = isNoDst ? 'true' : 'false';
      }
      btn.setAttribute?.('aria-label', `${st.name} (${code}) - ${st.tzLabel || st.tz}`);
      btn.setAttribute?.('aria-pressed', code === selectedCode ? 'true' : 'false');
      btn.innerHTML = `<span class="sc-us-tile-code">${code}</span><span class="sc-us-tile-dot" aria-hidden="true"></span>`;
      grid.appendChild(btn);
      tileEls.set(code, btn);
    });

    function updateHud(code) {
      selectedCode = code;
      const st = getStateDataByCode(code);
      const timeInfo = typeof root.JPStateLookup?.getStateLocalTime === 'function'
        ? root.JPStateLookup.getStateLocalTime(st)
        : { timeText: '--:-- --', withinTcpa: true, tcpaLabel: 'Check local time' };

      tileEls.forEach((el, c) => {
        const on = c === code;
        el.classList?.toggle?.('is-selected', on);
        el.setAttribute?.('aria-pressed', on ? 'true' : 'false');
      });

      if (hudCode) hudCode.textContent = st.code;
      if (hudName) hudName.textContent = st.name;
      if (hudStatus) {
        hudStatus.textContent = timeInfo.withinTcpa ? 'Within TCPA Hours' : 'Outside TCPA Hours';
        hudStatus.classList?.toggle?.('is-eligible', Boolean(timeInfo.withinTcpa));
        hudStatus.classList?.toggle?.('is-restricted', !timeInfo.withinTcpa);
      }
      if (hudTime) hudTime.textContent = timeInfo.timeText;
      if (hudTcpa) {
        hudTcpa.textContent = timeInfo.tcpaLabel;
        hudTcpa.classList?.toggle?.('is-outside', !timeInfo.withinTcpa);
      }
      if (hudTz) hudTz.textContent = st.tzLabel || st.tz;
      if (hudNote) hudNote.textContent = st.dstNote || 'Standard U.S. Daylight Saving Time';
      if (hudCodes) {
        const codes = Array.isArray(st.areaCodes) ? st.areaCodes : [];
        const shown = codes.slice(0, 8);
        const extra = codes.length > 8 ? `<span class="sc-usmap-code-pill is-more">+${codes.length - 8} more</span>` : '';
        hudCodes.innerHTML = shown.map(ac => `<span class="sc-usmap-code-pill">${ac}</span>`).join('') + extra;
      }
    }

    function applyFilter(filterKey) {
      activeFilter = filterKey || 'all';
      tileEls.forEach((el) => {
        const ds = el.dataset || {};
        let match = true;
        if (activeFilter === 'nodst') match = ds.noDst === 'true';
        else if (['eastern', 'central', 'mountain', 'pacific'].includes(activeFilter)) {
          match = ds.tzGroup === activeFilter;
        }
        el.classList?.toggle?.('is-dimmed', !match);
      });
    }

    grid.addEventListener?.('click', e => {
      const tile = e.target?.closest?.('.sc-us-tile');
      if (tile?.dataset?.stateCode) updateHud(tile.dataset.stateCode);
    });
    grid.addEventListener?.('mouseover', e => {
      const tile = e.target?.closest?.('.sc-us-tile');
      if (tile?.dataset?.stateCode && tile.dataset.stateCode !== selectedCode) {
        updateHud(tile.dataset.stateCode);
      }
    });
    grid.addEventListener?.('focusin', e => {
      const tile = e.target?.closest?.('.sc-us-tile');
      if (tile?.dataset?.stateCode) updateHud(tile.dataset.stateCode);
    });

    filtersBar?.addEventListener?.('click', e => {
      const btn = e.target?.closest?.('[data-usmap-filter]');
      if (!btn) return;
      const key = btn.dataset?.usmapFilter || 'all';
      filtersBar.querySelectorAll?.('[data-usmap-filter]')?.forEach(b => {
        const on = b === btn;
        b.classList?.toggle?.('active', on);
        b.setAttribute?.('aria-pressed', on ? 'true' : 'false');
      });
      applyFilter(key);
    });

    const sync3dState = () => {
      stage?.classList?.toggle?.('is-3d', is3d);
      if (!is3d && plane?.style) {
        plane.style.transform = '';
      }
      if (toggle3dBtn) {
        toggle3dBtn.classList?.toggle?.('active', is3d);
        toggle3dBtn.setAttribute?.('aria-pressed', is3d ? 'true' : 'false');
        toggle3dBtn.textContent = is3d ? '3D Tilt: ON' : '3D Tilt: Flat';
      }
    };
    toggle3dBtn?.addEventListener?.('click', () => {
      is3d = !is3d;
      sync3dState();
    });
    sync3dState();

    // Smooth interactive 3D tabletop parallax tilt on pointer move
    stage?.addEventListener?.('pointermove', e => {
      if (!is3d || reducedMotion() || !plane?.style) return;
      const rect = stage.getBoundingClientRect?.();
      if (!rect || !rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      const rotX = (22 - ny * 7).toFixed(2);
      const rotY = (nx * 10).toFixed(2);
      plane.style.transform = `rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    });
    stage?.addEventListener?.('pointerleave', () => {
      if (plane?.style) plane.style.transform = '';
    });

    openLookupBtn?.addEventListener?.('click', () => {
      const desk = root.JPWorkspaceRouter?.getCurrentDesk?.() || 'phone';
      if (typeof root.JPWorkspaceRouter?.routeTo === 'function') {
        root.JPWorkspaceRouter.routeTo(desk, 'state-lookup');
      } else if (root.location) {
        root.location.hash = '#state-lookup';
      }
      const searchInput = doc.getElementById?.('state-lookup-input');
      if (searchInput) {
        searchInput.value = selectedCode;
        searchInput.dispatchEvent?.(new Event('input', { bubbles: true }));
        searchInput.focus?.();
      }
    });

    updateHud(selectedCode);
    const clockTimer = root.setInterval?.(() => {
      const homeView = doc.getElementById?.('homeview');
      if (homeView && !homeView.hidden) updateHud(selectedCode);
    }, 30000);
    if (typeof clockTimer?.unref === 'function') clockTimer.unref();
  }

  // --------------------------------------------------------------------------
  // 4. SCROLL-LINKED WORD REVEAL & INTERACTIVE PLAYGROUND + FAQ ACCORDION
  // --------------------------------------------------------------------------
  function initWordReveal() {
    const el = doc?.getElementById?.('showcase-word-reveal');
    if (!el) return;
    const words = Array.from(el.querySelectorAll?.('.sw-word') || []);
    if (!words.length) return;

    const update = () => {
      const isEmbeddedSignedIn = isSessionAuthOrPendingHint()
        || Boolean(doc?.body && !doc.body.classList?.contains?.('jp-public-showcase-mode'));
      if (reducedMotion() || isEmbeddedSignedIn) {
        words.forEach(w => w.classList?.add?.('is-lit'));
        return;
      }
      const rect = el.getBoundingClientRect?.();
      const vh = root.innerHeight || 900;
      if (!rect) return;
      const progress = Math.max(0, Math.min(1, (vh * 0.86 - rect.top) / (vh * 0.52)));
      const litCount = Math.max(2, Math.round(progress * words.length));
      words.forEach((w, idx) => w.classList?.toggle?.('is-lit', idx < litCount));
    };

    root.addEventListener?.('scroll', update, { passive: true });
    const mainContent = doc.getElementById?.('main-content');
    mainContent?.addEventListener?.('scroll', update, { passive: true });
    update();
  }

  function initHomePlayground() {
    const input = doc?.getElementById?.('showcase-play-input');
    const runBtn = doc?.getElementById?.('showcase-play-submit');
    const resultEl = doc?.getElementById?.('showcase-play-result');
    const cardsWrap = doc?.getElementById?.('showcase-play-prompts');
    if (!input || !resultEl) return;

    const runQuery = (raw) => {
      const q = String(raw || '').trim();
      if (!q) {
        resultEl.hidden = true;
        resultEl.innerHTML = '';
        return;
      }
      const matches = root.JPSituationFinder?.searchSituations?.(q, { limit: 2 }) || [];
      resultEl.hidden = false;
      if (!matches.length) {
        resultEl.innerHTML = '<p class="showcase-play-empty">Try phrases like "cancel payment", "pay off with pending", "frozen credit", or "move due date".</p>';
        return;
      }
      const top = matches[0];
      const badges = [];
      if (top.noteId) badges.push('EPIC Note Paired');
      if (top.scriptId) badges.push('Verbatim Call Script');
      if (top.chatScript) badges.push('Chat Desk Workflow');
      const branchBtns = Array.isArray(top.branches) && top.branches.length
        ? top.branches.map(b => `<button type="button" class="showcase-play-launch-chip" data-play-sit="${top.id}" data-play-branch="${b.id}">${b.label}</button>`).join('')
        : `<button type="button" class="showcase-play-launch-chip is-primary" data-play-sit="${top.id}" data-play-branch="">Open Paired Bundle</button>`;

      resultEl.innerHTML = `
        <div class="showcase-play-match">
          <div class="showcase-play-match-head">
            <strong>${top.title}</strong>
            <div class="showcase-play-tags">${badges.map(b => `<span>${b}</span>`).join('')}</div>
          </div>
          <p>${top.summary}</p>
          ${top.decisionPrompt ? `<div class="showcase-play-decision">${top.decisionPrompt}</div>` : ''}
          <div class="showcase-play-actions">${branchBtns}</div>
        </div>
      `;
    };

    input.addEventListener?.('input', () => runQuery(input.value));
    input.addEventListener?.('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault?.();
        runQuery(input.value);
      }
    });
    runBtn?.addEventListener?.('click', () => runQuery(input.value));

    cardsWrap?.addEventListener?.('click', e => {
      const card = e.target?.closest?.('[data-play-prompt]');
      if (!card) return;
      const promptText = card.dataset?.playPrompt || '';
      input.value = promptText;
      runQuery(promptText);
    });

    resultEl.addEventListener?.('click', e => {
      const btn = e.target?.closest?.('[data-play-sit]');
      if (!btn) return;
      const sitId = btn.dataset?.playSit || '';
      const brId = btn.dataset?.playBranch || '';
      if (typeof root.JPLaunchSituation === 'function') {
        root.JPLaunchSituation(sitId, brId);
      } else if (typeof root.JPWorkspaceRouter?.routeTo === 'function') {
        root.JPWorkspaceRouter.routeTo('phone', 'notes');
      }
    });
  }

  function initToolRosterTabs() {
    const tablist = doc?.getElementById?.('home-roster-tabs');
    if (!tablist) return;
    const tabs = Array.from(tablist.querySelectorAll?.('[data-roster-tab]') || []);
    if (!tabs.length) return;
    const block = tablist.closest?.('.sc-all-tools-block') || doc;
    const panels = Array.from(block.querySelectorAll?.('[data-roster-panel]') || []);

    const activate = (key, { focusTab = false } = {}) => {
      const targetKey = key || tabs[0]?.dataset?.rosterTab || 'phone';
      tabs.forEach(tab => {
        const active = tab.dataset?.rosterTab === targetKey;
        tab.classList?.toggle?.('active', active);
        tab.setAttribute?.('aria-selected', active ? 'true' : 'false');
        if (active && focusTab) tab.focus?.();
      });
      panels.forEach(panel => {
        const match = panel.dataset?.rosterPanel === targetKey;
        panel.hidden = !match;
      });
    };

    tablist.addEventListener?.('click', e => {
      const btn = e.target?.closest?.('[data-roster-tab]');
      if (!btn) return;
      activate(btn.dataset?.rosterTab);
    });

    tablist.addEventListener?.('keydown', e => {
      const btn = e.target?.closest?.('[data-roster-tab]');
      if (!btn) return;
      const idx = tabs.indexOf(btn);
      if (idx < 0) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault?.();
        activate(tabs[(idx + 1) % tabs.length]?.dataset?.rosterTab, { focusTab: true });
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault?.();
        activate(tabs[(idx - 1 + tabs.length) % tabs.length]?.dataset?.rosterTab, { focusTab: true });
      } else if (e.key === 'Home') {
        e.preventDefault?.();
        activate(tabs[0]?.dataset?.rosterTab, { focusTab: true });
      } else if (e.key === 'End') {
        e.preventDefault?.();
        activate(tabs[tabs.length - 1]?.dataset?.rosterTab, { focusTab: true });
      }
    });

    const initialTab = tabs.find(t => t.classList?.contains?.('active')) || tabs[0];
    activate(initialTab?.dataset?.rosterTab || 'phone');
  }

  function initHomeFaqAccordion() {
    const list = doc?.getElementById?.('showcase-faq-list');
    if (!list) return;
    list.addEventListener?.('click', e => {
      const btn = e.target?.closest?.('.showcase-faq-trigger');
      if (!btn) return;
      const item = btn.closest?.('.showcase-faq-item');
      if (!item) return;
      const isOpen = item.classList?.contains?.('is-open');
      list.querySelectorAll?.('.showcase-faq-item.is-open')?.forEach(el => {
        el.classList?.remove?.('is-open');
        el.querySelector?.('.showcase-faq-trigger')?.setAttribute?.('aria-expanded', 'false');
      });
      if (!isOpen) {
        item.classList?.add?.('is-open');
        btn.setAttribute?.('aria-expanded', 'true');
      }
    });
  }

  function initShowcase() {
    initPublicShowcaseHeader();
    syncShellMode();
    initHeroBeam();
    initUsMap3D();
    initWordReveal();
    initToolRosterTabs();
    initHomePlayground();
    initHomeFaqAccordion();
  }

  if (doc) {
    if (doc.readyState === 'loading') {
      doc.addEventListener?.('DOMContentLoaded', initShowcase, { once: true });
    } else {
      initShowcase();
    }
  }

  return Object.freeze({
    syncShellMode,
    initShowcase,
    US_MAP_LAYOUT,
  });
});
