/* Smart DecisionLogic Payroll Deposit Finder Engine (Zero-build vanilla UMD/CommonJS) */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JPPayrollEngine = api;
})(globalThis, function () {
  'use strict';

  const BONUS_EXCLUSION_RE = /\b(bonus(?:es)?|commissions?|comm|incentives?|spiffs?|reimbursements?|reimb|expenses?|per\s+diem|awards?|stipends?|mileage|travel|referrals?|retention|sign[-\s]on|off[-\s]cycle|retro|gifts?|tips|gratuity)\b/i;

  function formatUsdCents(cents) {
    const absDollars = Math.abs(cents) / 100;
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(absDollars);
    return cents < 0 ? `-${formatted}` : formatted;
  }

  function payrollDate(value) {
    const raw = String(value || '');
    let year, month, day, m = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4}|\d{2})$/);
    if (m) {
      month = Number(m[1]); day = Number(m[2]); year = Number(m[3]);
      if (m[3].length === 2) year += 2000;
    } else {
      m = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return null;
      year = Number(m[1]); month = Number(m[2]); day = Number(m[3]);
    }
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
    return { time: date.getTime(), text: `${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}/${year}` };
  }

  function payrollMoney(value) {
    let text = String(value || '').trim(), negative = false;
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
    const input = String(raw || '');
    const clean = s => s.replace(/\u00a0/g, ' ').replace(/\\([*_.])/g, '$1').trim();
    const lines = input.replace(/\r\n?/g, '\n').split('\n').map(clean).filter(s => s && !/^```/.test(s));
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
          reason: !date ? 'Invalid or incomplete transaction date' : amount === null ? 'Amount and running total could not be separated' : 'Transaction description is missing',
        });
        continue;
      }
      if (amount <= 0) { withdrawals++; continue; }
      records.push({
        date: date.text,
        time: date.time,
        cents: amount,
        description,
        index: block.index,
        rowKey: `${date.text}|${amount}|${block.index}`,
      });
    }
    return { records, unreadable, withdrawals, totalRows: blocks.length };
  }

  function detectBonusReason(description) {
    const text = String(description || '');
    const match = text.match(BONUS_EXCLUSION_RE);
    if (!match) return '';
    return `Bonus keyword: ${match[1].toLowerCase().replace(/\s+/g, ' ')}`;
  }

  function computeMedianCents(centsArray) {
    if (!Array.isArray(centsArray) || !centsArray.length) return null;
    const valid = centsArray.filter(c => Number.isSafeInteger(c) && c > 0).sort((a, b) => a - b);
    if (!valid.length) return null;
    const mid = Math.floor(valid.length / 2);
    if (valid.length % 2 === 1) return valid[mid];
    return Number((BigInt(valid[mid - 1]) + BigInt(valid[mid]) + 1n) / 2n);
  }

  function payrollAverage(rows) {
    if (!Array.isArray(rows) || !rows.length) return null;
    const sum = rows.reduce((total, row) => total + BigInt(row.cents), 0n);
    const count = BigInt(rows.length);
    return Number((sum + count / 2n) / count);
  }

  function formatPayrollDeposits(rows) {
    if (!Array.isArray(rows) || !rows.length) return '';
    return rows.map(r => `${r.date} - ${formatUsdCents(r.cents)}`).join('\n');
  }

  function formatPayrollSummary(rows, includeAverage = true) {
    const deposits = formatPayrollDeposits(rows);
    const average = payrollAverage(rows);
    if (!deposits || average === null || !includeAverage) return deposits;
    return deposits + '\n\nAverage per paycheck: ' + formatUsdCents(average);
  }

  function detectPayFrequency(rows) {
    const empty = {
      code: 'insufficient',
      label: 'Need 2+ pay dates',
      medianGapDays: null,
      estimatedMonthlyCents: null,
    };
    if (!Array.isArray(rows) || rows.length < 2) return empty;

    const uniqueTimes = [...new Set(rows.map(r => r.time).filter(t => Number.isFinite(t)))].sort((a, b) => b - a);
    if (uniqueTimes.length < 2) return empty;

    const gaps = [];
    for (let i = 0; i < uniqueTimes.length - 1; i++) {
      const diffDays = Math.round((uniqueTimes[i] - uniqueTimes[i + 1]) / 86400000);
      if (diffDays > 0) gaps.push(diffDays);
    }
    if (!gaps.length) return empty;

    gaps.sort((a, b) => a - b);
    const mid = Math.floor(gaps.length / 2);
    const medianGapDays = gaps.length % 2 === 1
      ? gaps[mid]
      : Math.round((gaps[mid - 1] + gaps[mid]) / 2);

    let code = 'irregular';
    let label = 'Irregular Schedule';
    let multiplierNum = null;
    let multiplierDen = null;

    if (medianGapDays >= 5 && medianGapDays <= 9) {
      code = 'weekly';
      label = 'Weekly';
      multiplierNum = 52n;
      multiplierDen = 12n;
    } else if (medianGapDays >= 12 && medianGapDays <= 16) {
      const doms = uniqueTimes.map(t => new Date(t).getUTCDate());
      const dows = new Set(uniqueTimes.map(t => new Date(t).getUTCDay()));
      const isFirstAndFifteenth = doms.every(d => d <= 2 || (d >= 14 && d <= 16))
        && doms.some(d => d <= 2)
        && doms.some(d => d >= 14 && d <= 16);
      const isFifteenthAndEnd = doms.every(d => (d >= 14 && d <= 16) || d >= 28)
        && doms.some(d => d >= 14 && d <= 16)
        && doms.some(d => d >= 28);
      const hasSemiMonthlyGaps = (medianGapDays >= 15 && dows.size > 1)
        || (gaps.some(g => g >= 15 && g <= 17) && gaps.some(g => g >= 13 && g <= 15) && dows.size > 1);

      if (isFirstAndFifteenth || isFifteenthAndEnd || hasSemiMonthlyGaps) {
        code = 'semimonthly';
        label = 'Semi-Monthly';
        multiplierNum = 2n;
        multiplierDen = 1n;
      } else {
        code = 'biweekly';
        label = 'Bi-Weekly';
        multiplierNum = 26n;
        multiplierDen = 12n;
      }
    } else if (medianGapDays >= 26 && medianGapDays <= 34) {
      code = 'monthly';
      label = 'Monthly';
      multiplierNum = 1n;
      multiplierDen = 1n;
    }

    const avg = payrollAverage(rows);
    const estimatedMonthlyCents = (avg !== null && multiplierNum !== null && multiplierDen !== null)
      ? Number((BigInt(avg) * multiplierNum + multiplierDen / 2n) / multiplierDen)
      : null;

    return {
      code,
      label,
      medianGapDays,
      estimatedMonthlyCents,
    };
  }

  function findPayrollDeposits(parsed, keyword, options = {}) {
    const normalized = s => String(s || '').normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim();
    const term = normalized(keyword);
    const onePerDate = options?.onePerDate !== false;
    const excludeBonuses = options?.excludeBonuses !== false;
    const maxDeposits = Math.max(1, Math.min(20, Math.floor(Number(options?.maxDeposits) || 4)));
    const overrides = options?.overrides && typeof options.overrides === 'object' ? options.overrides : {};

    const emptyFrequency = detectPayFrequency([]);
    if (!term || !parsed || !Array.isArray(parsed.records)) {
      return {
        rows: [],
        matched: 0,
        unreadableMatches: 0,
        skippedRows: [],
        couldAffectRecent: false,
        reviewRows: [],
        excludedBonusCount: 0,
        excludedSameDateCount: 0,
        sameDateGroupCount: 0,
        baselineMedianCents: null,
        frequency: emptyFrequency,
        outliers: [],
      };
    }

    const all = parsed.records
      .filter(r => normalized(r.description).includes(term))
      .sort((a, b) => b.time - a.time || a.index - b.index)
      .map(r => ({
        ...r,
        rowKey: r.rowKey || `${r.date}|${r.cents}|${r.index}`,
      }));

    const dateRawCounts = new Map();
    for (const r of all) {
      dateRawCounts.set(r.date, (dateRawCounts.get(r.date) || 0) + 1);
    }
    let sameDateGroupCount = 0;
    for (const count of dateRawCounts.values()) {
      if (count >= 2) sameDateGroupCount++;
    }

    const metaByKey = new Map();
    const activeCandidates = [];
    let excludedBonusCount = 0;
    let excludedSameDateCount = 0;

    for (const r of all) {
      const bonusReason = detectBonusReason(r.description);
      const override = overrides[r.rowKey] === 'include' || overrides[r.rowKey] === 'exclude'
        ? overrides[r.rowKey]
        : null;
      const entry = {
        ...r,
        bonusReason,
        override,
        hasSameDateSiblings: (dateRawCounts.get(r.date) || 0) > 1,
        status: 'included',
        reasonCode: 'included',
        reasonLabel: 'Included',
        sameDateWinnerKey: null,
        isOutlier: false,
        deviationPct: 0,
        outlierDirection: null,
      };
      metaByKey.set(r.rowKey, entry);

      if (override === 'exclude') {
        entry.status = 'excluded';
        entry.reasonCode = 'manual-exclude';
        entry.reasonLabel = 'Excluded by agent';
      } else if (excludeBonuses && bonusReason && override !== 'include') {
        entry.status = 'excluded';
        entry.reasonCode = 'bonus';
        entry.reasonLabel = bonusReason;
        excludedBonusCount++;
      } else {
        activeCandidates.push(entry);
      }
    }

    let baselineMedianCents = null;
    const qualifying = [];

    if (onePerDate) {
      const byDate = new Map();
      for (const item of activeCandidates) {
        if (!byDate.has(item.date)) byDate.set(item.date, []);
        byDate.get(item.date).push(item);
      }

      const singleDateCents = [];
      for (const list of byDate.values()) {
        if (list.length === 1) singleDateCents.push(list[0].cents);
      }
      baselineMedianCents = computeMedianCents(singleDateCents);

      for (const list of byDate.values()) {
        if (list.length === 1) {
          qualifying.push(list[0]);
          continue;
        }
        const forced = list.filter(item => item.override === 'include');
        let winner;
        if (forced.length > 0) {
          winner = forced[0];
        } else if (baselineMedianCents !== null) {
          winner = [...list].sort((a, b) => {
            const distA = Math.abs(a.cents - baselineMedianCents);
            const distB = Math.abs(b.cents - baselineMedianCents);
            if (distA !== distB) return distA - distB;
            if (a.cents !== b.cents) return b.cents - a.cents;
            return a.index - b.index;
          })[0];
        } else {
          winner = [...list].sort((a, b) => (b.cents - a.cents) || (a.index - b.index))[0];
        }

        qualifying.push(winner);
        for (const item of list) {
          if (item.rowKey === winner.rowKey) continue;
          item.status = 'excluded';
          item.reasonCode = 'same-date';
          item.reasonLabel = 'Same-date extra (disregarded)';
          item.sameDateWinnerKey = winner.rowKey;
          excludedSameDateCount++;
        }
      }
    } else {
      baselineMedianCents = computeMedianCents(activeCandidates.map(r => r.cents));
      qualifying.push(...activeCandidates);
    }

    qualifying.sort((a, b) => b.time - a.time || a.index - b.index);
    const winningEntries = qualifying.slice(0, maxDeposits);
    const winningKeys = new Set(winningEntries.map(r => r.rowKey));

    for (const item of qualifying) {
      if (winningKeys.has(item.rowKey)) {
        item.status = 'included';
        item.reasonCode = item.override === 'include' ? 'manual-include' : 'included';
        item.reasonLabel = item.override === 'include' ? 'Included by agent' : 'Included';
      } else {
        item.status = 'older';
        item.reasonCode = 'older';
        item.reasonLabel = `Older than top ${maxDeposits}`;
      }
    }

    const rows = winningEntries.map(item => ({
      date: item.date,
      time: item.time,
      cents: item.cents,
      description: item.description,
      index: item.index,
      rowKey: item.rowKey,
    }));

    const outliers = [];
    if (winningEntries.length >= 3) {
      const includedMedian = computeMedianCents(winningEntries.map(r => r.cents));
      if (includedMedian && includedMedian > 0) {
        const medBig = BigInt(includedMedian);
        for (const item of winningEntries) {
          const diff = Math.abs(item.cents - includedMedian);
          const diffBig = BigInt(diff);
          if (diffBig * 100n > medBig * 35n) {
            const deviationPct = Number((diffBig * 100n + medBig / 2n) / medBig);
            const direction = item.cents > includedMedian ? 'above' : 'below';
            item.isOutlier = true;
            item.deviationPct = deviationPct;
            item.outlierDirection = direction;
            outliers.push({
              rowKey: item.rowKey,
              date: item.date,
              cents: item.cents,
              deviationPct,
              direction,
            });
          }
        }
      }
    }

    const skippedRows = (Array.isArray(parsed.unreadable) ? parsed.unreadable : [])
      .filter(r => normalized(r.text).includes(term));
    const couldAffectRecent = skippedRows.some(row => {
      const date = payrollDate(row.date);
      return rows.length < maxDeposits || !date || date.time >= rows[rows.length - 1].time;
    });

    const reviewRows = all.map(r => metaByKey.get(r.rowKey));
    const frequency = detectPayFrequency(rows);

    return {
      rows,
      matched: all.length,
      unreadableMatches: skippedRows.length,
      skippedRows,
      couldAffectRecent,
      reviewRows,
      excludedBonusCount,
      excludedSameDateCount,
      sameDateGroupCount,
      baselineMedianCents,
      frequency,
      outliers,
    };
  }

  return Object.freeze({
    BONUS_EXCLUSION_RE,
    payrollDate,
    payrollMoney,
    parsePayrollStatement,
    detectBonusReason,
    computeMedianCents,
    detectPayFrequency,
    findPayrollDeposits,
    formatPayrollDeposits,
    payrollAverage,
    formatPayrollSummary,
    formatUsdCents,
  });
});
