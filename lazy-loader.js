/* ==========================================================================
   JP Workspace - CSP-Safe Vanilla On-Demand Asset Loader (lazy-loader.js)
   Zero-dependency, same-origin relative script & stylesheet loader with
   in-flight deduplication and clean error-eviction retries.
   ========================================================================== */
(function initJPLazyLoader(root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.JPLazyLoader = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createJPLazyLoader(root) {
  'use strict';

  const SAFE_RELATIVE_ASSET_RE = /^[a-zA-Z0-9._/-]+\.(?:js|css)(?:\?[a-zA-Z0-9._=&-]+)?$/;
  const scriptPromises = new Map();
  const stylePromises = new Map();
  const loadedAssets = new Set();

  function normalizeAssetPath(raw) {
    return typeof raw === 'string' ? raw.trim() : '';
  }

  function isSafeRelativeAsset(src, expectedExt = '') {
    const clean = normalizeAssetPath(src);
    if (!clean) return false;
    if (clean.startsWith('/') || clean.includes('..') || clean.includes('//') || clean.includes('\\')) {
      return false;
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(clean)) {
      return false;
    }
    if (!SAFE_RELATIVE_ASSET_RE.test(clean)) {
      return false;
    }
    if (expectedExt) {
      const pathOnly = clean.split('?')[0].toLowerCase();
      if (!pathOnly.endsWith(expectedExt)) return false;
    }
    return true;
  }

  function findExistingAssetTag(doc, tagName, attrName, cleanSrc) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return null;
    try {
      const nodes = doc.querySelectorAll(`${tagName}[${attrName}]`) || [];
      for (const node of nodes) {
        const attrVal = typeof node?.getAttribute === 'function'
          ? node.getAttribute(attrName)
          : node?.[attrName];
        if (normalizeAssetPath(attrVal) === cleanSrc) {
          return node;
        }
      }
    } catch { }
    return null;
  }

  function removeElementSafely(el) {
    if (!el) return;
    try {
      if (typeof el.remove === 'function') {
        el.remove();
      } else if (el.parentNode && typeof el.parentNode.removeChild === 'function') {
        el.parentNode.removeChild(el);
      }
    } catch { }
  }

  function loadScript(src) {
    const cleanSrc = normalizeAssetPath(src);
    if (!isSafeRelativeAsset(cleanSrc, '.js')) {
      return Promise.reject(new Error(`Unsafe or invalid script path: ${String(src ?? '')}`));
    }
    if (loadedAssets.has(cleanSrc)) {
      return Promise.resolve(cleanSrc);
    }
    if (scriptPromises.has(cleanSrc)) {
      return scriptPromises.get(cleanSrc);
    }

    const doc = root?.document || (typeof document !== 'undefined' ? document : null);
    if (!doc || typeof doc.createElement !== 'function') {
      return Promise.reject(new Error(`Document unavailable to load script: ${cleanSrc}`));
    }

    const existing = findExistingAssetTag(doc, 'script', 'src', cleanSrc);
    if (existing) {
      const isLazyTag = typeof existing.getAttribute === 'function'
        ? existing.getAttribute('data-jp-lazy') === 'true'
        : existing.dataset?.jpLazy === 'true';
      const isLazyDone = existing.dataset?.jpLazyLoaded === 'true';
      if (!isLazyTag || isLazyDone) {
        loadedAssets.add(cleanSrc);
        return Promise.resolve(cleanSrc);
      }
    }

    const mountTarget = doc.head || doc.documentElement || doc.body;
    if (!mountTarget || typeof mountTarget.appendChild !== 'function') {
      return Promise.reject(new Error(`Mount target unavailable for script: ${cleanSrc}`));
    }

    const promise = new Promise((resolve, reject) => {
      const script = doc.createElement('script');
      script.src = cleanSrc;
      script.async = true;
      if (typeof script.setAttribute === 'function') {
        script.setAttribute('data-jp-lazy', 'true');
        script.setAttribute('data-jp-lazy-src', cleanSrc);
      }
      if (script.dataset) {
        script.dataset.jpLazy = 'true';
        script.dataset.jpLazySrc = cleanSrc;
      }

      script.onload = () => {
        if (script.dataset) script.dataset.jpLazyLoaded = 'true';
        loadedAssets.add(cleanSrc);
        resolve(cleanSrc);
      };

      script.onerror = () => {
        removeElementSafely(script);
        scriptPromises.delete(cleanSrc);
        loadedAssets.delete(cleanSrc);
        reject(new Error(`Failed to load script: ${cleanSrc}`));
      };

      mountTarget.appendChild(script);
    });

    scriptPromises.set(cleanSrc, promise);
    return promise;
  }

  function loadStylesheet(href) {
    const cleanHref = normalizeAssetPath(href);
    if (!isSafeRelativeAsset(cleanHref, '.css')) {
      return Promise.reject(new Error(`Unsafe or invalid stylesheet path: ${String(href ?? '')}`));
    }
    if (loadedAssets.has(cleanHref)) {
      return Promise.resolve(cleanHref);
    }
    if (stylePromises.has(cleanHref)) {
      return stylePromises.get(cleanHref);
    }

    const doc = root?.document || (typeof document !== 'undefined' ? document : null);
    if (!doc || typeof doc.createElement !== 'function') {
      return Promise.reject(new Error(`Document unavailable to load stylesheet: ${cleanHref}`));
    }

    const existing = findExistingAssetTag(doc, 'link', 'href', cleanHref);
    if (existing) {
      const isLazyTag = typeof existing.getAttribute === 'function'
        ? existing.getAttribute('data-jp-lazy') === 'true'
        : existing.dataset?.jpLazy === 'true';
      const isLazyDone = existing.dataset?.jpLazyLoaded === 'true';
      if (!isLazyTag || isLazyDone) {
        loadedAssets.add(cleanHref);
        return Promise.resolve(cleanHref);
      }
    }

    const mountTarget = doc.head || doc.documentElement || doc.body;
    if (!mountTarget || typeof mountTarget.appendChild !== 'function') {
      return Promise.reject(new Error(`Mount target unavailable for stylesheet: ${cleanHref}`));
    }

    const promise = new Promise((resolve, reject) => {
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = cleanHref;
      if (typeof link.setAttribute === 'function') {
        link.setAttribute('data-jp-lazy', 'true');
        link.setAttribute('data-jp-lazy-src', cleanHref);
      }
      if (link.dataset) {
        link.dataset.jpLazy = 'true';
        link.dataset.jpLazySrc = cleanHref;
      }

      link.onload = () => {
        if (link.dataset) link.dataset.jpLazyLoaded = 'true';
        loadedAssets.add(cleanHref);
        resolve(cleanHref);
      };

      link.onerror = () => {
        removeElementSafely(link);
        stylePromises.delete(cleanHref);
        loadedAssets.delete(cleanHref);
        reject(new Error(`Failed to load stylesheet: ${cleanHref}`));
      };

      mountTarget.appendChild(link);
    });

    stylePromises.set(cleanHref, promise);
    return promise;
  }

  function isLoaded(src) {
    const clean = normalizeAssetPath(src);
    return Boolean(clean && loadedAssets.has(clean));
  }

  function _resetForTests() {
    scriptPromises.clear();
    stylePromises.clear();
    loadedAssets.clear();
  }

  return Object.freeze({
    isSafeRelativeAsset,
    loadScript,
    loadStylesheet,
    isLoaded,
    _resetForTests,
  });
});
