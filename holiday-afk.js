/* ==========================================================================
   JP Workspace - Holiday AFK Winter Ice <canvas> Overlay & Theme Controller
   Strictly Vanilla JS + HTML5 Canvas (zero external libraries, CSP-safe).
   1-Switch Reversible: controlled via html[data-season="holiday"] &
   localStorage key 'jp-workspace.holiday-mode.v1' (default HOLIDAY_SEASON_DEFAULT).
   ========================================================================== */
(function initJPHolidayAFK(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.JPHolidayAFK = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createJPHolidayAFK(root) {
  'use strict';

  const HOLIDAY_SEASON_DEFAULT = typeof root.JPPrepaint?.HOLIDAY_SEASON_DEFAULT === 'boolean'
    ? root.JPPrepaint.HOLIDAY_SEASON_DEFAULT
    : true;
  const HOLIDAY_STORAGE_KEY = root.JPPrepaint?.HOLIDAY_STORAGE_KEY || 'jp-workspace.holiday-mode.v1';
  const IDLE_TIMEOUT_MS = 20000;
  const FORMATTER_IDLE_TIMEOUT_MS = 5000;
  const ACT_DURATION_MS = 14000;
  const MELT_DURATION_MS = 400;
  const PREVIEW_GRACE_MS = 650;

  const SPRITE_SHEETS = Object.freeze({
    main: 'assets/holiday/winter_holiday_sprites.png',
    agents: 'assets/holiday/winter_agents_48.png',
    expansion: 'assets/holiday/winter_holiday_expansion_48.png',
  });

  const SPRITE_MAP = Object.freeze({
    // Sheet: main (432x48)
    skater_left_glide: { sheet: 'main', x: 0, y: 0, w: 48, h: 48 },
    skater_push_1: { sheet: 'main', x: 48, y: 0, w: 48, h: 48 },
    skater_right_glide: { sheet: 'main', x: 96, y: 0, w: 48, h: 48 },
    skater_push_2: { sheet: 'main', x: 144, y: 0, w: 48, h: 48 },
    snowman_idle_1: { sheet: 'main', x: 192, y: 0, w: 48, h: 48 },
    snowman_idle_2: { sheet: 'main', x: 240, y: 0, w: 48, h: 48 },
    hockey_goal: { sheet: 'main', x: 288, y: 0, w: 48, h: 48 },
    lantern_and_gift: { sheet: 'main', x: 336, y: 0, w: 48, h: 48 },
    ice_fishing_tent: { sheet: 'main', x: 384, y: 0, w: 48, h: 48 },
    // Sheet: agents (192x192, 4 frames each)
    headset_penguin: { sheet: 'agents', x: 0, y: 0, w: 48, h: 48, frames: 4 },
    cocoa_reindeer: { sheet: 'agents', x: 0, y: 48, w: 48, h: 48, frames: 4 },
    scarf_puppy: { sheet: 'agents', x: 0, y: 96, w: 48, h: 48, frames: 4 },
    lantern_polar_bear: { sheet: 'agents', x: 0, y: 144, w: 48, h: 48, frames: 4 },
    // Sheet: expansion (192x192)
    elf_zamboni: { sheet: 'expansion', x: 0, y: 0, w: 48, h: 48, frames: 2 },
    cocoa_booth: { sheet: 'expansion', x: 0, y: 48, w: 48, h: 48, frames: 2 },
    snowman_snowball: { sheet: 'expansion', x: 0, y: 96, w: 48, h: 48 },
    snowman_medium: { sheet: 'expansion', x: 48, y: 96, w: 48, h: 48 },
    snowman_finished: { sheet: 'expansion', x: 96, y: 96, w: 48, h: 48 },
    decorated_pine_tree: { sheet: 'expansion', x: 0, y: 144, w: 48, h: 48 },
    ice_lantern: { sheet: 'expansion', x: 48, y: 144, w: 48, h: 48 },
    stacked_gifts: { sheet: 'expansion', x: 96, y: 144, w: 48, h: 48 },
    sleepy_beanie_cat: { sheet: 'expansion', x: 144, y: 144, w: 48, h: 48 },
  });

  const ACTS = Object.freeze([
    'Shift Break on Ice',
    'Hot Cocoa Delivery',
    'Build a Snowman & Cameos',
    'Zamboni Finale',
  ]);

  const ACTIVITY_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'wheel', 'scroll', 'input', 'paste', 'focusin'];

  let initialized = false;
  let enabled = HOLIDAY_SEASON_DEFAULT;
  let active = false;
  let melting = false;
  let lockedUntilEsc = false;
  let previewGraceUntil = 0;
  let scope = 'global';
  let lastActivityAt = Date.now();

  let idleTimerId = null;
  let meltTimerId = null;
  let rafId = null;
  let sceneStartTime = 0;
  let actOffsetMs = 0;
  let lastFrameTime = 0;

  let overlayEl = null;
  let canvasEl = null;
  let hintLabelEl = null;
  let ctx = null;
  let trailCanvas = null;
  let trailCtx = null;
  let viewportW = 1280;
  let viewportH = 720;

  let spritesRequested = false;
  const loadedImages = { main: null, agents: null, expansion: null };

  let snowflakes = [];
  let prevSkatePos = { penguin: null, skater: null };
  let lastActIndex = -1;

  function getDoc() {
    return root.document || null;
  }

  function getFormatterHost() {
    const doc = getDoc();
    const view = doc?.getElementById?.('formatview');
    const host = doc?.getElementById?.('formatter-ice-host');
    return view && !view.hidden && host?.getClientRects?.().length ? host : null;
  }

  function syncPreviewButton() {
    const btn = getDoc()?.getElementById?.('formatter-ice-preview');
    if (!btn) return;
    const inspecting = active && scope === 'formatter' && lockedUntilEsc;
    btn.textContent = inspecting ? 'Stop ice preview (Esc)' : 'Preview ice';
    btn.setAttribute?.('aria-pressed', inspecting ? 'true' : 'false');
  }

  function isReducedMotion() {
    try {
      return Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    } catch {
      return false;
    }
  }

  function isDarkTheme() {
    const doc = getDoc();
    return (doc?.documentElement?.dataset?.theme || 'dark') !== 'light';
  }

  function readEnabledPreference() {
    if (typeof root.JPPrepaint?.isHolidayModeEnabled === 'function') {
      return Boolean(root.JPPrepaint.isHolidayModeEnabled(root.localStorage, root.location?.search));
    }
    try {
      const saved = root.localStorage?.getItem?.(HOLIDAY_STORAGE_KEY);
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch { }
    return HOLIDAY_SEASON_DEFAULT;
  }

  function applySeasonAttribute(isOn) {
    const doc = getDoc();
    const html = doc?.documentElement;
    if (!html || !html.dataset) return;
    if (isOn) {
      html.dataset.season = 'holiday';
    } else {
      delete html.dataset.season;
    }
  }

  function syncControlsUi() {
    const doc = getDoc();
    if (!doc) return;
    const toggleBtn = doc.getElementById?.('holiday-theme-toggle');
    const statePill = doc.getElementById?.('holiday-toggle-state');
    if (toggleBtn) {
      toggleBtn.setAttribute?.('aria-checked', enabled ? 'true' : 'false');
    }
    if (statePill) {
      statePill.textContent = enabled ? 'On' : 'Off';
    }
  }

  function lazyLoadSprites() {
    if (spritesRequested) return;
    spritesRequested = true;
    const ImgCtor = root.Image;
    if (typeof ImgCtor !== 'function') return;
    for (const [key, src] of Object.entries(SPRITE_SHEETS)) {
      const img = new ImgCtor();
      img.decoding = 'async';
      img.onload = () => { loadedImages[key] = img; };
      img.onerror = () => { loadedImages[key] = null; };
      img.src = src;
    }
  }

  function ensureOverlayDom() {
    const doc = getDoc();
    if (!doc || !doc.body) return null;
    if (overlayEl && doc.body.contains?.(overlayEl)) return overlayEl;

    overlayEl = doc.getElementById?.('holiday-afk-overlay') || null;
    if (!overlayEl) {
      overlayEl = doc.createElement('div');
      overlayEl.id = 'holiday-afk-overlay';
      overlayEl.className = 'holiday-afk-overlay';
      overlayEl.hidden = true;
      overlayEl.setAttribute('aria-hidden', 'true');

      canvasEl = doc.createElement('canvas');
      canvasEl.id = 'holiday-afk-canvas';
      canvasEl.className = 'holiday-afk-canvas';
      canvasEl.setAttribute('aria-hidden', 'true');

      const hint = doc.createElement('div');
      hint.className = 'holiday-afk-hint';
      const dot = doc.createElement('span');
      dot.className = 'holiday-afk-hint-dot';
      dot.setAttribute('aria-hidden', 'true');
      const label = doc.createElement('span');
      label.id = 'holiday-afk-hint-text';
      label.textContent = 'Winter Break Mode - Click or press Esc to return';
      hintLabelEl = label;
      hint.appendChild(dot);
      hint.appendChild(label);

      overlayEl.appendChild(canvasEl);
      overlayEl.appendChild(hint);
      doc.body.appendChild(overlayEl);
    } else {
      canvasEl = doc.getElementById?.('holiday-afk-canvas') || overlayEl.querySelector?.('canvas') || null;
      hintLabelEl = doc.getElementById?.('holiday-afk-hint-text') || null;
    }

    if (canvasEl && typeof canvasEl.getContext === 'function') {
      ctx = canvasEl.getContext('2d');
    }
    if (!trailCanvas && typeof doc.createElement === 'function') {
      trailCanvas = doc.createElement('canvas');
      if (typeof trailCanvas.getContext === 'function') {
        trailCtx = trailCanvas.getContext('2d');
      }
    }
    return overlayEl;
  }

  function resizeCanvases() {
    const host = scope === 'formatter' ? getFormatterHost() : null;
    const w = host ? Math.max(1, Math.floor(host.clientWidth)) : Math.max(320, Math.floor(Number(root.innerWidth) || 1280));
    const h = host ? Math.max(1, Math.floor(host.clientHeight)) : Math.max(240, Math.floor(Number(root.innerHeight) || 720));
    viewportW = w;
    viewportH = h;
    if (canvasEl) {
      canvasEl.width = w;
      canvasEl.height = h;
    }
    if (trailCanvas) {
      trailCanvas.width = w;
      trailCanvas.height = h;
    }
    initSnowflakes(w, h);
  }

  function initSnowflakes(w, h) {
    const count = w < 640 ? 28 : 54;
    snowflakes = [];
    for (let i = 0; i < count; i++) {
      // Deterministic pseudo-random distribution so layout is smooth across resizes
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((seed * 7 + 131) % 233280) / 233280;
      const r3 = ((seed * 13 + 733) % 233280) / 233280;
      snowflakes.push({
        x: r1 * w,
        y: r2 * h,
        r: 1.1 + r3 * 2.1,
        vy: 18 + r3 * 28,
        driftPhase: r1 * Math.PI * 2,
        driftAmp: 10 + r2 * 18,
        alpha: 0.35 + r3 * 0.45,
      });
    }
  }

  function drawSprite(targetCtx, spriteName, frameIndex, dx, dy, scale, flipX) {
    const def = SPRITE_MAP[spriteName];
    if (!def || !targetCtx) return;
    const img = loadedImages[def.sheet];
    if (!img) return;
    const frameCount = def.frames || 1;
    const f = ((Math.floor(frameIndex) % frameCount) + frameCount) % frameCount;
    const sx = def.x + f * def.w;
    const sy = def.y;
    const dw = Math.round(def.w * scale);
    const dh = Math.round(def.h * scale);
    const rx = Math.round(dx);
    const ry = Math.round(dy);

    targetCtx.save();
    targetCtx.imageSmoothingEnabled = false;
    if (flipX) {
      targetCtx.translate(rx + dw, ry);
      targetCtx.scale(-1, 1);
      targetCtx.drawImage(img, sx, sy, def.w, def.h, 0, 0, dw, dh);
    } else {
      targetCtx.drawImage(img, sx, sy, def.w, def.h, rx, ry, dw, dh);
    }
    targetCtx.restore();
  }

  function drawIceBackdrop(targetCtx, w, h, dark) {
    // 1. Frosted winter ice vignette over workspace
    const grad = targetCtx.createRadialGradient(
      w * 0.5, h * 0.48, Math.min(w, h) * 0.12,
      w * 0.5, h * 0.5, Math.max(w, h) * 0.72
    );
    if (dark) {
      grad.addColorStop(0, 'rgba(14, 28, 48, 0.46)');
      grad.addColorStop(0.65, 'rgba(10, 22, 38, 0.68)');
      grad.addColorStop(1, 'rgba(7, 15, 28, 0.86)');
    } else {
      grad.addColorStop(0, 'rgba(240, 248, 255, 0.56)');
      grad.addColorStop(0.65, 'rgba(222, 239, 252, 0.74)');
      grad.addColorStop(1, 'rgba(196, 224, 246, 0.88)');
    }
    targetCtx.fillStyle = grad;
    targetCtx.fillRect(0, 0, w, h);

    // 2. Subtle ice rink sheen line across lower-middle stage
    const sheen = targetCtx.createLinearGradient(0, h * 0.35, w, h * 0.85);
    if (dark) {
      sheen.addColorStop(0, 'rgba(186, 230, 253, 0.02)');
      sheen.addColorStop(0.5, 'rgba(186, 230, 253, 0.07)');
      sheen.addColorStop(1, 'rgba(186, 230, 253, 0.02)');
    } else {
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.38)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0.14)');
    }
    targetCtx.fillStyle = sheen;
    targetCtx.fillRect(0, 0, w, h);

    // 3. Delicate procedural crystalline corner frost cracks
    targetCtx.save();
    targetCtx.strokeStyle = dark ? 'rgba(186, 230, 253, 0.22)' : 'rgba(71, 118, 162, 0.24)';
    targetCtx.lineWidth = 1.25;
    targetCtx.lineCap = 'round';
    const corners = [
      [[0, 0], [54, 26], [108, 42], [142, 74]],
      [[0, 0], [32, 62], [68, 96]],
      [[w, 0], [w - 58, 24], [w - 116, 48], [w - 150, 78]],
      [[w, 0], [w - 30, 68], [w - 72, 102]],
      [[0, h], [48, h - 34], [102, h - 54]],
      [[w, h], [w - 54, h - 32], [w - 112, h - 58]],
    ];
    for (const pts of corners) {
      targetCtx.beginPath();
      targetCtx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        targetCtx.lineTo(pts[i][0], pts[i][1]);
      }
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function drawFormatterIce(targetCtx, w, h, dark, elapsedSec) {
    const freeze = Math.min(1, elapsedSec / 1.4);
    targetCtx.save();
    targetCtx.globalAlpha = 0.42 * freeze;
    drawIceBackdrop(targetCtx, w, h, dark);
    targetCtx.restore();
    targetCtx.save();
    targetCtx.strokeStyle = dark ? 'rgba(186,230,253,0.36)' : 'rgba(71,118,162,0.32)';
    targetCtx.lineWidth = 0.8;
    // Hairline fractures grow inward from the perimeter, keeping text readable.
    for (let i = 0; i < 7; i++) {
      const x = w * ((i + 0.5) / 7);
      const fromTop = i % 2 === 0;
      const edge = fromTop ? 0 : h;
      const depth = Math.min(h * 0.28, 95) * freeze * (fromTop ? 1 : -1);
      targetCtx.beginPath();
      targetCtx.moveTo(x, edge);
      targetCtx.lineTo(x + 12, edge + depth * 0.45);
      targetCtx.lineTo(x - 6, edge + depth * 0.72);
      targetCtx.lineTo(x + 8, edge + depth);
      targetCtx.moveTo(x + 12, edge + depth * 0.45);
      targetCtx.lineTo(x + 30, edge + depth * 0.63);
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function stampSkateTrail(prev, next, dark) {
    if (!trailCtx || !prev || !next) return;
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1 || dist > 160) return;

    const nx = (-dy / dist) * 3.5;
    const ny = (dx / dist) * 3.5;

    trailCtx.save();
    trailCtx.strokeStyle = dark ? 'rgba(224, 244, 255, 0.52)' : 'rgba(92, 138, 182, 0.36)';
    trailCtx.lineWidth = 1.5;
    trailCtx.lineCap = 'round';

    // Dual parallel skate blade marks
    trailCtx.beginPath();
    trailCtx.moveTo(prev.x + nx, prev.y + ny);
    trailCtx.lineTo(next.x + nx, next.y + ny);
    trailCtx.moveTo(prev.x - nx, prev.y - ny);
    trailCtx.lineTo(next.x - nx, next.y - ny);
    trailCtx.stroke();
    trailCtx.restore();
  }

  function eraseTrailAt(x, y, radiusX, radiusY) {
    if (!trailCtx) return;
    trailCtx.save();
    trailCtx.globalCompositeOperation = 'destination-out';
    trailCtx.beginPath();
    trailCtx.ellipse(x, y, radiusX, radiusY, 0, 0, Math.PI * 2);
    trailCtx.fillStyle = 'rgba(0, 0, 0, 1)';
    trailCtx.fill();
    trailCtx.restore();
  }

  function clearTrailBuffer() {
    if (trailCtx && trailCanvas) {
      trailCtx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
    }
    prevSkatePos = { penguin: null, skater: null };
  }

  function drawWarmGlow(targetCtx, cx, cy, radius, alpha) {
    const glow = targetCtx.createRadialGradient(cx, cy, 4, cx, cy, radius);
    glow.addColorStop(0, `rgba(255, 206, 118, ${alpha})`);
    glow.addColorStop(0.55, `rgba(255, 166, 77, ${alpha * 0.42})`);
    glow.addColorStop(1, 'rgba(255, 166, 77, 0)');
    targetCtx.fillStyle = glow;
    targetCtx.beginPath();
    targetCtx.arc(cx, cy, radius, 0, Math.PI * 2);
    targetCtx.fill();
  }

  function drawCozyCorner(targetCtx, w, h, elapsedSec, scale, dark) {
    const cell = 48 * scale;
    const baseY = h - cell - (w < 640 ? 88 : 56);
    const leftPad = w < 640 ? 10 : 28;
    const boothFrame = Math.floor(elapsedSec * 2) % 2;

    // Warm cabin glow behind cocoa booth & lantern
    drawWarmGlow(targetCtx, leftPad + cell * 1.15, baseY + cell * 0.55, cell * 1.45, dark ? 0.24 : 0.16);

    drawSprite(targetCtx, 'decorated_pine_tree', 0, leftPad, baseY - cell * 0.12, scale, false);
    drawSprite(targetCtx, 'cocoa_booth', boothFrame, leftPad + cell * 0.85, baseY, scale, false);
    drawSprite(targetCtx, 'stacked_gifts', 0, leftPad + cell * 1.65, baseY + cell * 0.18, scale * 0.85, false);
    drawSprite(targetCtx, 'sleepy_beanie_cat', 0, leftPad + cell * 2.25, baseY + cell * 0.22, scale * 0.82, false);
    drawSprite(targetCtx, 'ice_lantern', 0, leftPad + cell * 0.55, baseY + cell * 0.25, scale * 0.78, false);

    // Gentle rising cocoa steam wisps
    targetCtx.save();
    targetCtx.strokeStyle = dark ? 'rgba(241, 245, 249, 0.36)' : 'rgba(100, 116, 139, 0.34)';
    targetCtx.lineWidth = 1.6;
    targetCtx.lineCap = 'round';
    const steamOriginX = leftPad + cell * 1.32;
    const steamOriginY = baseY + cell * 0.1;
    for (let i = 0; i < 3; i++) {
      const p = (elapsedSec * 0.45 + i * 0.33) % 1;
      const sx = steamOriginX + Math.sin(elapsedSec * 2 + i * 2) * 5 + i * 4;
      const sy = steamOriginY - p * 26;
      targetCtx.globalAlpha = Math.sin(p * Math.PI) * 0.55;
      targetCtx.beginPath();
      targetCtx.arc(sx, sy, 2.2 + p * 2.5, 0, Math.PI * 2);
      targetCtx.stroke();
    }
    targetCtx.restore();
  }

  function renderAct(targetCtx, actIndex, actProgress, elapsedSec, w, h, scale, dark) {
    const cell = 48 * scale;
    const rinkMidY = h * 0.52;
    const rinkAmpY = Math.min(h * 0.16, 110);

    if (actIndex === 0) {
      // Act 1: Shift Break on Ice - headset_penguin & skater carve dual curved trails
      const pX = -cell + (w + cell * 2) * actProgress;
      const pY = rinkMidY - Math.sin(actProgress * Math.PI * 2.2) * rinkAmpY - cell * 0.5;
      const penguinFrame = Math.floor(elapsedSec * 6) % 4;
      drawSprite(targetCtx, 'headset_penguin', penguinFrame, pX, pY, scale, false);
      const pFoot = { x: pX + cell * 0.5, y: pY + cell * 0.88 };
      stampSkateTrail(prevSkatePos.penguin, pFoot, dark);
      prevSkatePos.penguin = pFoot;

      const sProg = (actProgress + 0.18) % 1;
      const sX = w + cell - (w + cell * 2) * sProg;
      const sY = rinkMidY + Math.cos(sProg * Math.PI * 2) * (rinkAmpY * 0.85) - cell * 0.35;
      const skaterCycle = ['skater_left_glide', 'skater_push_1', 'skater_right_glide', 'skater_push_2'];
      const skaterSprite = skaterCycle[Math.floor(elapsedSec * 5) % skaterCycle.length];
      drawSprite(targetCtx, skaterSprite, 0, sX, sY, scale, true);
      const sFoot = { x: sX + cell * 0.5, y: sY + cell * 0.88 };
      if (sProg > 0.02 && sProg < 0.98) {
        stampSkateTrail(prevSkatePos.skater, sFoot, dark);
      }
      prevSkatePos.skater = sProg > 0.98 ? null : sFoot;
      return;
    }

    prevSkatePos = { penguin: null, skater: null };

    if (actIndex === 1) {
      // Act 2: Hot Cocoa Delivery - lantern_polar_bear, cocoa_reindeer, scarf_puppy chasing snowball
      const bearX = -cell + (w + cell * 2) * actProgress;
      const bearY = rinkMidY - cell * 0.65 + Math.sin(actProgress * Math.PI * 3) * 14;
      drawWarmGlow(targetCtx, bearX + cell * 0.72, bearY + cell * 0.45, cell * 1.15, dark ? 0.3 : 0.18);
      drawSprite(targetCtx, 'lantern_polar_bear', Math.floor(elapsedSec * 5) % 4, bearX, bearY, scale, false);

      const deerProg = Math.min(1, actProgress * 1.15);
      const deerX = w + cell - (w + cell * 2) * deerProg;
      const deerY = rinkMidY + cell * 0.15 + Math.sin(elapsedSec * 4) * 8;
      drawSprite(targetCtx, 'cocoa_reindeer', Math.floor(elapsedSec * 7) % 4, deerX, deerY, scale, true);

      const pupProg = (actProgress * 1.35) % 1;
      const pupX = -cell + (w + cell * 2) * pupProg;
      const pupY = rinkMidY + rinkAmpY * 0.65 + Math.abs(Math.sin(elapsedSec * 8)) * -10;
      const ballX = pupX + cell * 1.05;
      const ballY = rinkMidY + rinkAmpY * 0.65 + cell * 0.68;

      // Sliding snowball ahead of scarf_puppy
      targetCtx.save();
      targetCtx.fillStyle = dark ? '#e2f2ff' : '#ffffff';
      targetCtx.strokeStyle = dark ? '#93c5fd' : '#64748b';
      targetCtx.lineWidth = 1.5;
      targetCtx.beginPath();
      targetCtx.arc(ballX, ballY, Math.max(6, scale * 4.2), 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.restore();

      drawSprite(targetCtx, 'scarf_puppy', Math.floor(elapsedSec * 8) % 4, pupX, pupY, scale * 0.92, false);
      return;
    }

    if (actIndex === 2) {
      // Act 3: Build a Snowman & Cameos
      const stageX = w * 0.56 - cell * 0.5;
      const stageY = rinkMidY - cell * 0.3;

      drawSprite(targetCtx, 'ice_fishing_tent', 0, w * 0.24, rinkMidY - cell * 0.7, scale, false);
      drawSprite(targetCtx, 'hockey_goal', 0, w * 0.74, rinkMidY - cell * 0.45, scale, false);
      drawWarmGlow(targetCtx, w * 0.36 + cell * 0.5, rinkMidY + cell * 0.25, cell * 0.9, dark ? 0.22 : 0.14);
      drawSprite(targetCtx, 'lantern_and_gift', 0, w * 0.36, rinkMidY - cell * 0.05, scale * 0.9, false);

      let snowmanSprite = 'snowman_snowball';
      if (actProgress >= 0.55) {
        snowmanSprite = (Math.floor(elapsedSec * 3) % 2 === 0) ? 'snowman_idle_1' : 'snowman_idle_2';
      } else if (actProgress >= 0.36) {
        snowmanSprite = 'snowman_finished';
      } else if (actProgress >= 0.18) {
        snowmanSprite = 'snowman_medium';
      }
      drawSprite(targetCtx, snowmanSprite, 0, stageX, stageY, scale * 1.1, false);

      // Crisp pixel sparkle pop near stage transitions
      const nearTransition = Math.abs(actProgress - 0.18) < 0.045
        || Math.abs(actProgress - 0.36) < 0.045
        || Math.abs(actProgress - 0.55) < 0.045;
      if (nearTransition) {
        targetCtx.save();
        targetCtx.fillStyle = dark ? '#fde68a' : '#d97706';
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2 + elapsedSec * 4;
          const sx = stageX + cell * 0.55 + Math.cos(ang) * (cell * 0.58);
          const sy = stageY + cell * 0.5 + Math.sin(ang) * (cell * 0.52);
          targetCtx.fillRect(Math.round(sx), Math.round(sy), 4, 4);
        }
        targetCtx.restore();
      }
      return;
    }

    // Act 4: Zamboni Finale - elf_zamboni drives across erasing the skate trail buffer!
    const zFrame = Math.floor(elapsedSec * 6) % 2;
    const isSecondPass = actProgress >= 0.5;
    const passProg = isSecondPass ? (actProgress - 0.5) * 2 : actProgress * 2;
    const zX = isSecondPass
      ? (w + cell - (w + cell * 2) * passProg)
      : (-cell + (w + cell * 2) * passProg);
    const zY = isSecondPass
      ? (rinkMidY + rinkAmpY * 0.42 - cell * 0.5)
      : (rinkMidY - rinkAmpY * 0.42 - cell * 0.5);

    // Erase skate trails behind the Zamboni blade
    eraseTrailAt(zX + cell * 0.5, zY + cell * 0.6, cell * 0.95, cell * 0.85);

    // Subtle freshly resurfaced crystalline sheen behind Zamboni
    targetCtx.save();
    targetCtx.fillStyle = dark ? 'rgba(224, 242, 254, 0.09)' : 'rgba(255, 255, 255, 0.3)';
    if (!isSecondPass) {
      targetCtx.fillRect(0, zY + cell * 0.15, Math.max(0, zX + cell * 0.3), cell * 0.78);
    } else {
      targetCtx.fillRect(zX + cell * 0.7, zY + cell * 0.15, Math.max(0, w - zX), cell * 0.78);
    }
    targetCtx.restore();

    drawSprite(targetCtx, 'elf_zamboni', zFrame, zX, zY, scale * 1.1, isSecondPass);
  }

  function updateAndDrawSnow(targetCtx, dtSec, elapsedSec, w, h, dark) {
    targetCtx.save();
    targetCtx.fillStyle = dark ? '#e0f2fe' : '#ffffff';
    for (const f of snowflakes) {
      f.y += f.vy * dtSec;
      f.x += Math.sin(elapsedSec * 1.2 + f.driftPhase) * f.driftAmp * dtSec;
      if (f.y > h + 6) {
        f.y = -6;
        f.x = ((f.x % w) + w) % w;
      }
      if (f.x < -6) f.x = w + 6;
      if (f.x > w + 6) f.x = -6;
      targetCtx.globalAlpha = dark ? f.alpha : Math.min(0.9, f.alpha + 0.2);
      targetCtx.beginPath();
      targetCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      targetCtx.fill();
    }
    targetCtx.restore();
  }

  function renderFrame(now) {
    if (!active || !ctx || !canvasEl) return;
    if (scope === 'formatter' && !getFormatterHost()) { dismiss(); return; }
    if (!sceneStartTime) sceneStartTime = now;
    if (!lastFrameTime) lastFrameTime = now;
    const dtSec = Math.min(0.1, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;

    const totalMs = (now - sceneStartTime) + actOffsetMs;
    const elapsedSec = totalMs / 1000;
    const cycleMs = ACT_DURATION_MS * ACTS.length;
    const inCycleMs = ((totalMs % cycleMs) + cycleMs) % cycleMs;
    const actIndex = Math.floor(inCycleMs / ACT_DURATION_MS);
    const actProgress = (inCycleMs % ACT_DURATION_MS) / ACT_DURATION_MS;

    // Reset trail buffer cleanly when looping from Zamboni back to Act 0
    if (lastActIndex === 3 && actIndex === 0) {
      clearTrailBuffer();
    }
    lastActIndex = actIndex;

    const w = viewportW;
    const h = viewportH;
    const dark = isDarkTheme();
    const scale = scope === 'formatter' ? Math.max(0.65, Math.min(1.25, w / 480, h / 320)) : (w < 640 ? 1.5 : 2);

    ctx.clearRect(0, 0, w, h);
    if (scope === 'formatter') drawFormatterIce(ctx, w, h, dark, (now - sceneStartTime) / 1000);
    else drawIceBackdrop(ctx, w, h, dark);
    if (trailCanvas) {
      ctx.drawImage(trailCanvas, 0, 0);
    }
    ctx.save();
    if (scope === 'formatter') ctx.globalAlpha = Math.min(1, Math.max(0, ((now - sceneStartTime) / 1000 - 0.6) / 0.8));
    drawCozyCorner(ctx, w, h, elapsedSec, scale, dark);
    renderAct(ctx, actIndex, actProgress, elapsedSec, w, h, scale, dark);
    updateAndDrawSnow(ctx, dtSec, elapsedSec, w, h, dark);
    ctx.restore();

    if (typeof root.requestAnimationFrame === 'function') {
      rafId = root.requestAnimationFrame(renderFrame);
    }
  }

  function stopAnimationLoop() {
    if (rafId !== null && typeof root.cancelAnimationFrame === 'function') {
      root.cancelAnimationFrame(rafId);
    }
    rafId = null;
  }

  function clearIdleTimer() {
    if (idleTimerId !== null) {
      clearTimeout(idleTimerId);
      idleTimerId = null;
    }
  }

  function scheduleIdleTimer() {
    clearIdleTimer();
    const doc = getDoc();
    if (!enabled || active || isReducedMotion() || doc?.hidden) return;
    idleTimerId = setTimeout(() => {
      idleTimerId = null;
      if (!enabled || active || isReducedMotion() || getDoc()?.hidden) return;
      activate({ isPreview: false, startActIndex: 0, targetScope: getFormatterHost() ? 'formatter' : 'global' });
    }, Math.max(0, lastActivityAt + (getFormatterHost() ? FORMATTER_IDLE_TIMEOUT_MS : IDLE_TIMEOUT_MS) - Date.now()));
  }

  function activate({ isPreview = false, startActIndex = 0, lockUntilEsc = false, targetScope = 'global' } = {}) {
    if (!isPreview && (!enabled || isReducedMotion())) return false;
    const host = targetScope === 'formatter' ? getFormatterHost() : null;
    if (targetScope === 'formatter' && !host) return false;
    scope = targetScope;
    clearIdleTimer();
    if (meltTimerId !== null) {
      clearTimeout(meltTimerId);
      meltTimerId = null;
    }
    const el = ensureOverlayDom();
    if (!el) return false;

    (host || getDoc().body).appendChild(el);
    el.classList?.remove?.('is-formatter');
    if (host) el.classList?.add?.('is-formatter');

    lazyLoadSprites();
    resizeCanvases();
    clearTrailBuffer();

    active = true;
    melting = false;
    lockedUntilEsc = Boolean(isPreview && lockUntilEsc);
    const safeAct = Number.isInteger(startActIndex) && startActIndex >= 0 && startActIndex < ACTS.length
      ? startActIndex
      : 0;
    actOffsetMs = safeAct * ACT_DURATION_MS;
    sceneStartTime = 0;
    lastFrameTime = 0;
    lastActIndex = safeAct;
    previewGraceUntil = isPreview ? (Date.now() + PREVIEW_GRACE_MS) : 0;

    if (hintLabelEl) {
      hintLabelEl.textContent = lockedUntilEsc
        ? 'Inspection Lock Active - Press Esc or click Stop Preview to exit'
        : 'Winter Break Mode - Click or press Esc to return';
    }

    syncPreviewButton();
    el.hidden = false;
    el.classList?.remove?.('is-melting');
    el.classList?.add?.('is-visible');

    stopAnimationLoop();
    const nowTs = typeof root.performance?.now === 'function' ? root.performance.now() : Date.now();
    renderFrame(nowTs);
    return true;
  }

  function dismiss() {
    lastActivityAt = Date.now();
    if (!active && !melting) {
      lockedUntilEsc = false;
      scheduleIdleTimer();
      return false;
    }
    active = false;
    syncPreviewButton();
    melting = true;
    lockedUntilEsc = false;
    stopAnimationLoop();

    if (overlayEl) {
      overlayEl.classList?.remove?.('is-visible');
      overlayEl.classList?.add?.('is-melting');
    }
    if (meltTimerId !== null) clearTimeout(meltTimerId);
    meltTimerId = setTimeout(() => {
      meltTimerId = null;
      melting = false;
      if (overlayEl) {
        overlayEl.classList?.remove?.('is-melting');
        overlayEl.hidden = true;
      }
      clearTrailBuffer();
    }, MELT_DURATION_MS);

    scheduleIdleTimer();
    return true;
  }

  function preview(startActIndex = 0, options = {}) {
    const lockUntilEsc = Boolean(options && typeof options === 'object' && options.lockUntilEsc);
    const doc = getDoc();
    // Close Style popover cleanly if open so the preview is unobstructed
    const pop = doc?.getElementById?.('customize-popover');
    const toggle = doc?.getElementById?.('customize-toggle');
    if (pop && !pop.hidden) {
      pop.hidden = true;
      toggle?.setAttribute?.('aria-expanded', 'false');
    }
    return activate({ isPreview: true, startActIndex, lockUntilEsc, targetScope: options?.scope === 'formatter' ? 'formatter' : 'global' });
  }

  function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    try {
      root.localStorage?.setItem?.(HOLIDAY_STORAGE_KEY, enabled ? '1' : '0');
    } catch { }
    applySeasonAttribute(enabled);
    syncControlsUi();
    if (!enabled) {
      clearIdleTimer();
      if (active) dismiss();
    } else {
      lastActivityAt = Date.now();
      scheduleIdleTimer();
    }
    return enabled;
  }

  function isEnabled() {
    return enabled;
  }

  function isActive() {
    return active;
  }

  function getState() {
    return {
      initialized,
      enabled,
      active,
      melting,
      lockedUntilEsc,
      scope,
      idleTimeoutMs: getFormatterHost() ? FORMATTER_IDLE_TIMEOUT_MS : IDLE_TIMEOUT_MS,
      actIndex: Math.max(0, lastActIndex),
      actName: ACTS[Math.max(0, lastActIndex)] || ACTS[0],
    };
  }

  function onUserActivity(ev) {
    if (active) {
      if (lockedUntilEsc && scope !== 'formatter') {
        const key = ev && typeof ev.key === 'string' ? ev.key : '';
        if (ev?.type === 'keydown' && (key === 'Escape' || key === 'Esc')) {
          dismiss();
        }
        return;
      }
      if (Date.now() < previewGraceUntil && !(ev?.type === 'keydown' && (ev.key === 'Escape' || ev.key === 'Esc'))) return;
      if (ev?.target?.closest?.('#formatter-ice-preview')) return;
      if (ev?.type === 'mousedown' || ev?.type === 'touchstart'
        || (ev?.type === 'keydown' && (ev.key === 'Escape' || ev.key === 'Esc'))) dismiss();
      return;
    }
    if (getDoc()?.hidden) return;
    lastActivityAt = Date.now();
    scheduleIdleTimer();
  }

  function onVisibilityChange() {
    const doc = getDoc();
    if (doc?.hidden) {
      clearIdleTimer();
      stopAnimationLoop();
    } else {
      if (active) {
        lastFrameTime = 0;
        renderFrame(typeof root.performance?.now === 'function' ? root.performance.now() : Date.now());
      } else if (enabled && !isReducedMotion() && Date.now() - lastActivityAt >= (getFormatterHost() ? FORMATTER_IDLE_TIMEOUT_MS : IDLE_TIMEOUT_MS)) {
        activate({ targetScope: getFormatterHost() ? 'formatter' : 'global' });
      } else scheduleIdleTimer();
    }
  }

  function onWindowResize() {
    if (active) resizeCanvases();
  }

  function onRouteChange() {
    if (active) dismiss();
    scheduleIdleTimer();
  }

  function bindUiControls() {
    const doc = getDoc();
    if (!doc) return;
    const toggleBtn = doc.getElementById?.('holiday-theme-toggle');
    if (toggleBtn && !toggleBtn._jpHolidayBound) {
      toggleBtn._jpHolidayBound = true;
      toggleBtn.addEventListener?.('click', () => {
        setEnabled(!enabled);
      });
    }
    const previewBtn = doc.getElementById?.('holiday-preview-btn');
    if (previewBtn && !previewBtn._jpHolidayBound) {
      previewBtn._jpHolidayBound = true;
      previewBtn.addEventListener?.('click', e => {
        e?.stopPropagation?.();
        preview(0);
      });
    }
  }

  function init() {
    enabled = readEnabledPreference();
    applySeasonAttribute(enabled);
    bindUiControls();
    syncControlsUi();

    if (!initialized) {
      initialized = true;
      const doc = getDoc();
      const target = root.addEventListener ? root : doc;
      if (target && typeof target.addEventListener === 'function') {
        for (const ev of ACTIVITY_EVENTS) {
          target.addEventListener(ev, onUserActivity, { passive: true });
        }
        target.addEventListener('resize', onWindowResize, { passive: true });
        target.addEventListener('hashchange', onRouteChange);
      }
      if (doc && typeof doc.addEventListener === 'function') {
        doc.addEventListener('visibilitychange', onVisibilityChange);
        const view = doc.getElementById?.('formatview');
        if (view && typeof root.MutationObserver === 'function') {
          const observer = new root.MutationObserver(onRouteChange);
          observer.observe(view, { attributes: true, attributeFilter: ['hidden'] });
        }
        const host = doc.getElementById?.('formatter-ice-host');
        if (host && typeof root.ResizeObserver === 'function') new root.ResizeObserver(onWindowResize).observe(host);
        root.matchMedia?.('(prefers-reduced-motion: reduce)')?.addEventListener?.('change', onRouteChange);
      }
    }

    scheduleIdleTimer();
    return true;
  }

  // Auto-init cleanly in browser environments
  const doc = getDoc();
  if (doc && typeof doc.addEventListener === 'function') {
    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', () => init(), { once: true });
    } else {
      init();
    }
  }

  return Object.freeze({
    HOLIDAY_SEASON_DEFAULT,
    HOLIDAY_STORAGE_KEY,
    IDLE_TIMEOUT_MS,
    FORMATTER_IDLE_TIMEOUT_MS,
    ACT_DURATION_MS,
    SPRITE_SHEETS,
    SPRITE_MAP,
    ACTS,
    init,
    preview,
    dismiss,
    setEnabled,
    isEnabled,
    isActive,
    getState,
  });
});
