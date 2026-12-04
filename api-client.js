/* Unified Zero-Dependency API Request & SSE Stream Client */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JPApiClient = api;
})(globalThis, function () {
  'use strict';

  function buildFetchInit({
    method = 'GET',
    body,
    headers,
    credentials = 'same-origin',
    cache,
    keepalive,
    signal,
    timeoutMs,
  } = {}) {
    const init = { method };
    if (credentials !== undefined) {
      init.credentials = credentials;
    }

    const mergedHeaders = headers && typeof headers === 'object' ? { ...headers } : {};
    let serializedBody;
    if (body !== undefined) {
      if (typeof body === 'string') {
        serializedBody = body;
      } else {
        serializedBody = JSON.stringify(body);
        if (!mergedHeaders['Content-Type'] && !mergedHeaders['content-type']) {
          mergedHeaders['Content-Type'] = 'application/json';
        }
      }
      init.body = serializedBody;
    }

    if (Object.keys(mergedHeaders).length > 0) {
      init.headers = mergedHeaders;
    }
    if (cache !== undefined) {
      init.cache = cache;
    }
    if (keepalive !== undefined) {
      init.keepalive = keepalive;
    }

    if (signal) {
      init.signal = signal;
    } else if (
      typeof timeoutMs === 'number' &&
      timeoutMs > 0 &&
      typeof AbortSignal !== 'undefined' &&
      typeof AbortSignal.timeout === 'function'
    ) {
      init.signal = AbortSignal.timeout(timeoutMs);
    }

    return init;
  }

  async function safeParseJson(response) {
    if (!response || typeof response.json !== 'function') return {};
    try {
      const parsed = await response.json();
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  async function apiRequest(url, options = {}) {
    const doFetch = options.fetchImpl || globalThis.fetch;
    if (typeof doFetch !== 'function') {
      throw new Error('Fetch implementation is unavailable.');
    }
    const init = buildFetchInit(options);
    const response = await doFetch(url, init);
    const data = await safeParseJson(response);
    const ok = Boolean(response?.ok);
    return {
      ok,
      status: Number(response?.status || 0),
      data,
      response,
      error: ok ? '' : String(data?.error || data?.message || ''),
    };
  }

  async function apiStreamSse(url, options = {}) {
    const { onDelta, ...rest } = options;
    const doFetch = options.fetchImpl || globalThis.fetch;
    if (typeof doFetch !== 'function') {
      throw new Error('Fetch implementation is unavailable.');
    }
    const init = buildFetchInit({ method: 'POST', ...rest });
    const response = await doFetch(url, init);

    if (!response?.ok) {
      const errData = await safeParseJson(response);
      return {
        ok: false,
        status: Number(response?.status || 0),
        streamed: false,
        text: '',
        data: errData,
        error: String(errData?.error || errData?.message || ''),
        response,
      };
    }

    const contentType = String(response.headers?.get?.('content-type') || '').toLowerCase();
    if (
      contentType.includes('text/event-stream') &&
      response.body &&
      typeof response.body.getReader === 'function' &&
      typeof TextDecoder === 'function'
    ) {
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      let text = '';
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
          if (!payloadStr || payloadStr === '[DONE]') continue;
          try {
            const evt = JSON.parse(payloadStr);
            if (typeof evt?.delta === 'string' && evt.delta.length > 0) {
              text += evt.delta;
              if (typeof onDelta === 'function') {
                onDelta(evt.delta, text);
              }
            }
          } catch {
            // Ignore partial or malformed SSE chunks
          }
        }
      }
      return {
        ok: true,
        status: Number(response?.status || 200),
        streamed: true,
        text,
        data: null,
        error: '',
        response,
      };
    }

    const data = await safeParseJson(response);
    return {
      ok: true,
      status: Number(response?.status || 200),
      streamed: false,
      text: '',
      data,
      error: '',
      response,
    };
  }

  return Object.freeze({
    apiRequest,
    apiStreamSse,
  });
});
