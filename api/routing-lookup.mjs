import {
  enforceRateLimit,
  getSessionContext,
  getSupabaseConfig,
  sendJson,
  sendRateLimited,
  supabaseRequest,
} from './_supabase.mjs';

export function isValidAbaChecksum(routing) {
  const str = String(routing || '');
  if (!/^[0-9]{9}$/.test(str)) return false;
  const d = Array.from(str, Number);
  const sum = 3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8]);
  return sum % 10 === 0;
}

function mapFedAchRow(row, sourceOverride = '') {
  return {
    routingNumber: String(row.routing_number || ''),
    name: String(row.customer_name || row.bank_name || row.name || ''),
    address: String(row.address || ''),
    city: String(row.city || ''),
    state: String(row.state_code || row.state || ''),
    zip: String(row.zip_code || row.zip || ''),
    phone: String(row.phone || ''),
    officeCode: String(row.office_code || ''),
    servicingFrb: String(row.servicing_frb || ''),
    recordType: String(row.record_type || ''),
    newRoutingNumber: String(row.new_routing_number || ''),
    source: sourceOverride || 'Federal Reserve FedACH Directory (Supabase)',
  };
}

async function fetchFromApiNinjas(routing, apiKey, fetchImpl) {
  if (!apiKey || typeof fetchImpl !== 'function') return null;
  const signal = (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
    ? AbortSignal.timeout(6000)
    : undefined;
  const res = await fetchImpl(
    `https://api.api-ninjas.com/v1/routingnumber?routing_number=${encodeURIComponent(routing)}`,
    {
      method: 'GET',
      headers: {
        'X-Api-Key': apiKey,
        Accept: 'application/json',
      },
      ...(signal ? { signal } : {}),
    }
  );
  if (!res.ok) return null;
  const payload = await res.json().catch(() => null);
  const entry = Array.isArray(payload) ? payload[0] : payload;
  if (!entry || (!entry.bank_name && !entry.name)) return null;
  return {
    routing_number: routing,
    office_code: '',
    servicing_frb: '',
    record_type: String(entry.type || ''),
    change_date: '',
    new_routing_number: '',
    customer_name: String(entry.bank_name || entry.name || '').trim(),
    address: String(entry.address || '').trim(),
    city: String(entry.city || '').trim(),
    state_code: String(entry.state || '').trim().slice(0, 2).toUpperCase(),
    zip_code: String(entry.zip || '').trim(),
    phone: String(entry.phone || '').trim(),
    institution_status: '',
    data_view_code: 'API-NINJAS',
  };
}

export function createRoutingLookupHandler({ env = process.env, fetchImpl = globalThis.fetch } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return sendJson(res, 405, { error: 'Method not allowed.' });
    }

    const config = getSupabaseConfig(env);
    if (!config.configured) {
      return sendJson(res, 503, { configured: false, error: 'Routing directory is not configured yet.' });
    }

    let session;
    try {
      session = await getSessionContext(req, res, { env, fetchImpl });
    } catch {
      return sendJson(res, 503, { error: 'Authentication service is temporarily unavailable.' });
    }
    if (!session.authenticated || !session.user) {
      return sendJson(res, 401, { error: 'Please sign in with a registered account to look up the routing directory.' });
    }

    const reqUrl = new URL(req.url || '/api/routing-lookup', 'https://localhost');
    const routing = String(reqUrl.searchParams.get('routing') || '').trim();
    const query = String(reqUrl.searchParams.get('q') || '').trim();

    if (routing) {
      if (!/^[0-9]{9}$/.test(routing)) {
        return sendJson(res, 400, { error: 'Enter an exact 9-digit ABA routing number.' });
      }
      if (!isValidAbaChecksum(routing)) {
        return sendJson(res, 400, { error: 'Invalid ABA routing number checksum.' });
      }

      try {
        const dbRes = await supabaseRequest(
          config,
          `/rest/v1/fedach_banks?routing_number=eq.${encodeURIComponent(routing)}&select=routing_number,office_code,servicing_frb,record_type,new_routing_number,customer_name,address,city,state_code,zip_code,phone&limit=1`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        if (!dbRes.ok) {
          return sendJson(res, 503, { error: 'Could not query FedACH directory.' });
        }
        const row = Array.isArray(dbRes.data) ? dbRes.data[0] : null;
        if (row) {
          return sendJson(res, 200, { found: true, cached: true, bank: mapFedAchRow(row) });
        }

        const ninjaKey = String(env.API_NINJAS_KEY || '').trim();
        if (ninjaKey) {
          const extLimit = await enforceRateLimit(
            config,
            { bucketKey: `routing:ext:${session.user.id}`, windowSec: 60, maxRequests: 15 },
            fetchImpl
          );
          if (!extLimit.allowed) {
            return sendRateLimited(res, extLimit.retryAfterSec, 'External routing lookup limit reached. Please wait a minute and try again.');
          }
          const ninjaRow = await fetchFromApiNinjas(routing, ninjaKey, fetchImpl);
          if (ninjaRow) {
            // Auto-cache into Supabase fedach_banks so repeat team lookups use 0 API calls
            await supabaseRequest(
              config,
              '/rest/v1/fedach_banks?on_conflict=routing_number',
              {
                method: 'POST',
                keyType: 'secret',
                headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
                body: ninjaRow,
              },
              fetchImpl
            ).catch(() => null);
            return sendJson(res, 200, {
              found: true,
              cached: false,
              bank: mapFedAchRow(ninjaRow, 'API Ninjas (Cached to Supabase)'),
            });
          }
        }

        return sendJson(res, 404, { found: false, routingNumber: routing, error: 'Routing number not found in FedACH directory.' });
      } catch {
        return sendJson(res, 503, { error: 'Could not query FedACH directory.' });
      }
    }

    if (query.length >= 2) {
      const sanitized = query.slice(0, 64).replace(/[*%(),]/g, ' ').trim();
      if (sanitized.length < 2) {
        return sendJson(res, 400, { error: 'Enter at least 2 characters to search by bank name.' });
      }
      const escaped = sanitized.replace(/\\/g, '\\\\').replace(/_/g, '\\_');
      try {
        const dbRes = await supabaseRequest(
          config,
          `/rest/v1/fedach_banks?customer_name=ilike.${encodeURIComponent(`*${escaped}*`)}&select=routing_number,office_code,servicing_frb,record_type,new_routing_number,customer_name,address,city,state_code,zip_code,phone&order=customer_name.asc&limit=20`,
          { method: 'GET', keyType: 'secret' },
          fetchImpl
        );
        if (!dbRes.ok) {
          return sendJson(res, 503, { error: 'Could not search FedACH directory.' });
        }
        const rows = Array.isArray(dbRes.data) ? dbRes.data : [];
        return sendJson(res, 200, { results: rows.map(mapFedAchRow) });
      } catch {
        return sendJson(res, 503, { error: 'Could not search FedACH directory.' });
      }
    }

    return sendJson(res, 400, { error: 'Provide ?routing=<9-digits> or ?q=<bank-name>.' });
  };
}

export default createRoutingLookupHandler();
