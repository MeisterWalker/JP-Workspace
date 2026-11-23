#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

/**
 * Parses a single 155-character fixed-width Federal Reserve FedACHdir.txt record.
 * Spec: https://www.frbservices.org/resources/routing-number-directory/index.html
 */
export function parseFedAchLine(line) {
  const raw = String(line || '').replace(/\r?\n$/, '');
  if (raw.length < 72) return null;
  const routingNumber = raw.slice(0, 9).trim();
  if (!/^[0-9]{9}$/.test(routingNumber)) return null;

  const customerName = raw.slice(35, 71).trim();
  if (!customerName) return null;

  const area = raw.slice(138, 141).trim();
  const prefix = raw.slice(141, 144).trim();
  const suffix = raw.slice(144, 148).trim();
  const phone = (area && prefix && suffix) ? `(${area}) ${prefix}-${suffix}` : '';

  const zip5 = raw.slice(129, 134).trim();
  const zip4 = raw.slice(134, 138).trim();
  const zipCode = zip5 ? (zip4 && zip4 !== '0000' ? `${zip5}-${zip4}` : zip5) : '';

  return {
    routing_number: routingNumber,
    office_code: raw.slice(9, 10).trim(),
    servicing_frb: raw.slice(10, 19).trim(),
    record_type: raw.slice(19, 20).trim(),
    change_date: raw.slice(20, 26).trim(),
    new_routing_number: raw.slice(26, 35).trim(),
    customer_name: customerName,
    address: raw.slice(71, 107).trim(),
    city: raw.slice(107, 127).trim(),
    state_code: raw.slice(127, 129).trim(),
    zip_code: zipCode,
    phone,
    institution_status: raw.slice(148, 149).trim(),
    data_view_code: raw.slice(149, 150).trim(),
  };
}

export function parseFedAchText(text) {
  const rows = [];
  const seen = new Set();
  for (const line of String(text || '').split(/\r?\n/)) {
    const rec = parseFedAchLine(line);
    if (!rec || seen.has(rec.routing_number)) continue;
    seen.add(rec.routing_number);
    rows.push(rec);
  }
  return rows;
}

function csvEscape(val) {
  const s = String(val ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toFedAchCsv(rows) {
  const cols = [
    'routing_number', 'office_code', 'servicing_frb', 'record_type', 'change_date',
    'new_routing_number', 'customer_name', 'address', 'city', 'state_code',
    'zip_code', 'phone', 'institution_status', 'data_view_code',
  ];
  const lines = [cols.join(',')];
  for (const row of rows) {
    lines.push(cols.map(c => csvEscape(row[c])).join(','));
  }
  return lines.join('\n');
}

async function runCli() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node scripts/import-fedach.mjs <path-to-FedACHdir.txt>');
    process.exit(1);
  }
  const resolved = path.resolve(inputPath);
  const raw = fs.readFileSync(resolved, 'utf8');
  const rows = parseFedAchText(raw);
  console.log(`Parsed ${rows.length} FedACH bank records from ${resolved}`);

  const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (supabaseUrl && secretKey) {
    const batchSize = 500;
    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);
      const res = await fetch(`${supabaseUrl}/rest/v1/fedach_banks?on_conflict=routing_number`, {
        method: 'POST',
        headers: {
          apikey: secretKey,
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify(batch),
      });
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Supabase batch ${i}-${i + batch.length} failed (${res.status}): ${errText}`);
      }
      console.log(`Uploaded ${Math.min(i + batchSize, rows.length)} / ${rows.length}`);
    }
    console.log('FedACH import to Supabase complete.');
  } else {
    const outPath = path.join(path.dirname(resolved), 'fedach_banks_import.csv');
    fs.writeFileSync(outPath, toFedAchCsv(rows), 'utf8');
    console.log(`Wrote CSV for Supabase Table Editor import: ${outPath}`);
  }
}

const isMain = process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]));
if (isMain) {
  runCli().catch(err => {
    console.error(err.message || err);
    process.exit(1);
  });
}
