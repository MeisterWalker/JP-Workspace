/* Shared Auto EPIC Required Note Detection & Placeholder-Preserving Auto-Fill Engine (Zero-build vanilla JS) */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JPEpicAutoDetect = api;
})(globalThis, function () {
  'use strict';

  const EXCLUDED_EPIC_NOTE_IDS = Object.freeze([
    'note-customer-verification-collections',
    'note-collections-settlement-pif',
    'note-voicemail-collections',
    'note-ach-correction-codes',
    'note-interest-free-loan',
    'note-make-up-payment',
    'note-banking-verification-manual-3way',
    'note-banking-verification-payment-3way',
    'note-customer-verification-gaia',
    'note-top-up-call',
    'note-inactive-call',
    'note-voicemail-cs',
    'note-esign-consent-opt-out',
  ]);
  const EXCLUDED_SET = new Set(EXCLUDED_EPIC_NOTE_IDS);

  const NOTE_ID_TO_SCENARIO = Object.freeze({
    'note-reschedule-payment': { scenario: 'reschedule-payment', chatScript: 'reschedule-payment', chatMode: '' },
    'note-pay-in-full': { scenario: 'payoff-pif', chatScript: 'payoff-pif', chatMode: 'pay' },
    'note-pif-quote-pending-existing': { scenario: 'pif-quote', chatScript: 'payoff-pif', chatMode: 'quote' },
    'note-skip-payment': { scenario: 'skip-payment', chatScript: 'skip-payment', chatMode: '' },
    'note-take-a-payment': { scenario: 'take-payment', chatScript: 'take-payment', chatMode: '' },
    'note-ach-reinstatement': { scenario: 'ach-reinstatement', chatScript: 'ach-reinstatement', chatMode: '' },
    'note-rescind-processed': { scenario: 'rescind-payment', chatScript: 'rescind-payment', chatMode: '' },
    'note-rescind-pending': { scenario: 'rescind-payment', chatScript: 'rescind-payment', chatMode: '' },
    'note-loan-transfer': { scenario: 'loan-transfer', chatScript: 'loan-transfer', chatMode: '' },
    'note-loan-origination': { scenario: 'loan-origination', chatScript: 'loan-origination', chatMode: '' },
    'note-top-up-manual': { scenario: 'top-up', chatScript: 'top-up', chatMode: '' },
    'note-top-up-agent-portal': { scenario: 'top-up', chatScript: 'top-up', chatMode: '' },
    'note-follow-up-times-numbers': { scenario: 'follow-up', chatScript: 'follow-up', chatMode: '' },
  });

  const STOPWORDS = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'have', 'will',
    'are', 'was', 'were', 'been', 'being', 'into', 'onto', 'about', 'customer',
    'agent', 'advice', 'system', 'chat', 'call', 'please', 'thank', 'thanks',
    'hello', 'today', 'need', 'want', 'wants', 'would', 'could', 'should',
    'can', 'may', 'help', 'assist', 'account', 'loan', 'not', 'all', 'has',
    'had', 'its', 'our', 'you', 'they', 'them', 'their', 'what', 'when', 'how',
    'info', 'information', 'note', 'notes', 'process', 'procedure', 'request',
    'requested', 'customer', 'service', 'client', 'manual', 'portal', 'stores',
  ]);

  const NON_PLACEHOLDER_PARENS = new Set([
    '(s)',
    '(if applicable)',
    '(poa)',
    '(see client does not have unique info. process for examples)',
    '(if it is a written request, a note must specify that the document was uploaded)',
    '(pending and existing loans)',
    '(customer service)',
    '(physical move)',
    '(manual process)',
    '(do not call)',
    '(new data received / new data updated)',
    '(customer)',
    '(company)',
    '(stores 40 and 66)',
  ]);

  const PLACEHOLDER_RE = /\((?:Insert [^)\n]+|Name of [^)\n]+|Y\/N\/NA|Y\/N|Y\/NA|YES\/NO|MM\/DD\/YY(?:YY)?|\$X+(?:\.X+)?|[^)\n]{2,70}\s+(?:Y\/N\/NA|Y\/N|Y\/NA)|PENDING OR CONFIRMED|PDS OR VIKING|AGENT OR CUSTOMER|Home and or Cell|Debit Card, Cashiers Check,? or Money Order|Payment Reduction, RC, Loan Increase, Premium Loan|Standard, First Payment Discount, Interest Rate Reduction)\)|\[(?:Original Date|New Date|Date|Amount)\]/gi;

  const EM_DASH_CHAR = String.fromCharCode(0x2014);
  const EN_DASH_CHAR = String.fromCharCode(0x2013);
  const DASH_CHAR_RE = new RegExp(`\\s*[${EM_DASH_CHAR}${EN_DASH_CHAR}]\\s*`, 'g');
  const DASH_ENTITY_RE = new RegExp('&' + 'mdash;|&' + 'ndash;|&#' + '8212;|&#x' + '2014;', 'gi');

  function stripDashes(text) {
    return String(text || '')
      .replace(DASH_CHAR_RE, ' - ')
      .replace(DASH_ENTITY_RE, ' - ');
  }

  function getActiveEpicTemplates(allNotes) {
    if (!Array.isArray(allNotes)) return [];
    return allNotes.filter(n => n && typeof n.id === 'string' && !EXCLUDED_SET.has(n.id));
  }

  function extractMissingPlaceholders(noteText) {
    const raw = String(noteText || '');
    const matches = raw.match(PLACEHOLDER_RE) || [];
    const unique = [];
    const seen = new Set();
    for (const m of matches) {
      const clean = m.trim();
      const lower = clean.toLowerCase();
      if (!clean || NON_PLACEHOLDER_PARENS.has(lower)) continue;
      if (!seen.has(clean)) {
        seen.add(clean);
        unique.push(clean);
      }
    }
    return unique;
  }

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s/-]+/g, ' ')
      .split(/[\s/-]+/)
      .filter(tok => tok.length >= 3 && !STOPWORDS.has(tok));
  }

  function scoreIntentBonus(id, lower) {
    let score = 0;
    const hasPif = /\bpay\s*in\s*full\b|\bpayoff\b|\bpif\b/.test(lower);
    const hasQuote = /\bpif\s*quote\b|\bpayoff\s*quote\b|\bquoted\b|\bquote\s+for\b|\bhow\s+much\s+to\s+pay\s*(?:it\s*)?off\b/.test(lower);
    const hasAgreedPif = /\bagreed\s+to\s+(?:make|set\s+up)\b|\bauthorizing\s+this\s+transaction\b|\bprocess\s+(?:this|my)\s+(?:pif|payoff)\b|\bset\s+up\s+(?:the\s+|my\s+)?(?:pif|payoff|pay\s*in\s*full)\b|\bpif\s+processing\s+date\b/.test(lower);
    const hasAchRevoke = /\brevok(?:e|ed|ing|ation)\s+(?:my\s+|the\s+)?ach\b|\bach\s+revoc(?:ation|e)\b|\bstop\s+(?:all\s+)?(?:future\s+)?(?:ach|automatic)\s*payment|\bcancel\s+(?:all\s+)?(?:future\s+)?ach\b/.test(lower);
    const hasSingleRevoke = /\bsingle\s+payment\b|\bone\s+payment\b|\bnext\s+(?:upcoming\s+)?payment\b|\bonly\s+(?:for\s+)?(?:this|my\s+next|the\s+next)\s+payment\b|\bchanged\s+from\s+ach\s+to\s+debit\b/.test(lower);
    const hasAllFutureRevoke = /\ball\s+future\b|\bfuture\s+payments\b|\bpermanently\s+revoke\b|\bstop\s+all\s+ach\b/.test(lower);
    const hasRescind = /\brescind\b|\bcancel\s+(?:my|the)\s+loan\b/.test(lower);
    const hasBk = /\bbankruptcy\b|\bchapter\s+(?:7|11|13)\b|\bfiled\s+bk\b/.test(lower);
    const hasTopUp = /\btop[\s-]*up\b/.test(lower);

    switch (id) {
      case 'note-reschedule-payment':
        if (/\breschedule\b|\bmove\s+(?:my|the|upcoming|scheduled)?\s*(?:payment|due\s*date)\b|\bchange\s+(?:my|the)\s*(?:payment|due)\s*date\b/.test(lower)) score += 18;
        if (/\bfrom\s+\d{1,2}\/\d{1,2}\/\d{2,4}\s+to\s+\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(lower)) score += 5;
        break;
      case 'note-pif-quote-pending-existing':
        if (hasPif && hasQuote && !hasAgreedPif) score += 20;
        else if (hasQuote && /\bpay\s*off\b|\bpay\s*in\s*full\b|\bpif\b/.test(lower)) score += 14;
        break;
      case 'note-pay-in-full':
        if (hasPif) {
          score += 14;
          if (hasAgreedPif || !hasQuote) score += 5;
          if (hasQuote && !hasAgreedPif) score -= 5;
        }
        break;
      case 'note-skip-payment':
        if (/\bskip\s*(?:a\s*|my\s*|the\s*|next\s*)?payment\b/.test(lower)) score += 20;
        break;
      case 'note-ach-revoke-all-payments':
        if (hasAchRevoke) {
          score += 17;
          if (hasAllFutureRevoke) score += 8;
          if (hasSingleRevoke && !hasAllFutureRevoke) score -= 8;
        }
        break;
      case 'note-ach-revoke-single-payment':
        if (hasAchRevoke && hasSingleRevoke) score += 23;
        break;
      case 'note-ach-reinstatement':
        if (/\breinstate\s+(?:my\s+|the\s+)?ach\b|\bach\s+reinstatement\b|\bresume\s+ach\b|\bre-?enable\s+ach\b|\bturn\s+ach\s+back\s+on\b/.test(lower)) score += 21;
        break;
      case 'note-take-a-payment':
        if (/\btake\s+a\s+payment\b|\bmake\s+a\s+(?:one[- ]time\s+)?payment\b|\bprocess\s+(?:a\s+|my\s+)?payment\b|\bone[- ]time\s+payment\b/.test(lower)) {
          score += 13;
          if (hasPif || /\bskip\s*(?:a\s*)?payment\b|\breschedule\b/.test(lower)) score -= 6;
        }
        break;
      case 'note-rescind-processed':
        if (hasRescind) {
          score += 15;
          if (/\bfunded\b|\bfunding\s+was\s+received\b|\breceived\s+(?:the\s+)?funds\b|\bprocessed\b/.test(lower)) score += 6;
        }
        break;
      case 'note-rescind-pending':
        if (hasRescind) {
          score += 15;
          if (/\bpending\b|\bnot\s+(?:yet\s+)?funded\b|\bbefore\s+funding\b|\bhas\s+not\s+funded\b/.test(lower)) score += 7;
        }
        break;
      case 'note-payment-plan':
        if (/\bpayment\s+plan\b|\binstallment\s+plan\b/.test(lower)) score += 19;
        break;
      case 'note-multiple-payments':
        if (/\bmultiple\s+payments\b|\bsplit\s+(?:my\s+|the\s+)?payment\b/.test(lower)) score += 18;
        break;
      case 'note-ghost-call':
        if (/\bghost\s+call\b|\bno\s+response\s+(?:was\s+received\s+)?from\s+(?:the\s+)?customer\b|\bdead\s+air\b/.test(lower)) score += 21;
        break;
      case 'note-bk-info-change-to-attorney':
        if (hasBk && /\b(?:change|update)\b.*\battorney\b|\battorney'?s?\s+info/.test(lower)) score += 23;
        break;
      case 'note-bk-no-attorney-retained':
        if (hasBk && /\bno\s+attorney\b|\bwithout\s+(?:an\s+)?attorney\b|\bpro\s+se\b/.test(lower)) score += 23;
        break;
      case 'note-bk-attorney-retained':
        if (hasBk) {
          score += 16;
          if (/\battorney\b|\blawyer\b|\bretained\b/.test(lower)) score += 6;
        }
        break;
      case 'note-cease-desist-request':
        if (/\bcease\s*(?:&|and)\s*desist\b|\bstop\s+contacting\b|\bdo\s+not\s+contact\b/.test(lower)) score += 21;
        break;
      case 'note-dnc':
        if (/\bdo\s+not\s+call\b|\bdnc\b|\bremove\s+.*call\s+list\b/.test(lower)) score += 19;
        break;
      case 'note-cccs-info-change':
        if (/\bcccs\b.*\b(?:change|update)\b/.test(lower)) score += 22;
        break;
      case 'note-cccs-debt-consolidation':
        if (/\bcccs\b|\bdebt\s+consolidation\b|\bcredit\s+counseling\b|\bpower\s+of\s+attorney\b/.test(lower)) score += 19;
        break;
      case 'note-change-of-address-physical':
        if (/\bchange\s+(?:my\s+|of\s+)?address\b|\bphysical\s+move\b|\bmoved\s+to\s+(?:a\s+new|another)\s+(?:address|state)\b|\bnew\s+mailing\s+address\b/.test(lower)) score += 19;
        break;
      case 'note-potential-fraud-manual':
        if (/\bfraud\b|\bidentity\s+theft\b|\bdid\s+not\s+apply\b|\bunauthorized\s+loan\b/.test(lower)) score += 19;
        break;
      case 'note-credit-freeze-denial':
        if (/\bcredit\s+freeze\b|\bsecurity\s+freeze\b|\bclarity\s+(?:freeze|blocked)\b/.test(lower)) score += 21;
        break;
      case 'note-deceased-customer':
        if (/\bdeceased\b|\bpassed\s+away\b|\bdeath\s+certificate\b/.test(lower)) score += 22;
        break;
      case 'note-email-invalid':
        if (/\bemail\s+invalid\b|\binvalid\s+email\b|\bbounced\s+email\b/.test(lower)) score += 18;
        break;
      case 'note-settlement-accepted':
        if (/\bsettlement\s+accepted\b|\baccepted\s+(?:the\s+)?settlement\b|\bamount\s+waived\b/.test(lower)) score += 21;
        break;
      case 'note-customer-requested-settlement':
        if (/\bsettlement\b|\bsettle\s+(?:my|the)\s+(?:loan|balance)\b/.test(lower)) score += 17;
        break;
      case 'note-loan-transfer':
        if (/\bloan\s+transfer\b|\btransfer\s+(?:my\s+)?loan\b|\btransfer\s+store\b/.test(lower)) score += 19;
        break;
      case 'note-loan-origination':
        if (/\bloan\s+origination\b|\bqualification\s+amount\b/.test(lower)) score += 17;
        break;
      case 'note-top-up-denial-customer':
        if (hasTopUp && /\bdeclin(?:e|ed)\b|\bcustomer\s+denied\b|\bnot\s+interested\b/.test(lower)) score += 21;
        break;
      case 'note-top-up-denial-company':
        if (hasTopUp && /\bdenied\b|\bnot\s+eligible\b|\bineligible\b|\bcompany\s+denial\b/.test(lower)) score += 20;
        break;
      case 'note-top-up-agent-portal':
        if (hasTopUp && /\bagent\s+portal\b|\be-?signed\b/.test(lower)) score += 20;
        break;
      case 'note-top-up-manual':
        if (hasTopUp) score += 16;
        break;
      case 'note-voided-loan':
        if (/\bvoid(?:ed)?\s+loan\b/.test(lower)) score += 19;
        break;
      case 'note-withdraw-request':
        if (/\bwithdraw\s+(?:my\s+)?(?:application|loan|request)\b|\bwithdrawn\b/.test(lower)) score += 19;
        break;
      case 'note-banking-changes-agent-portal':
        if (/\bbanking\s+changes\b|\bupdate\s+(?:my\s+)?(?:bank|banking|routing)\s+(?:info|information|details)\b|\bchange\s+(?:my\s+)?bank\s+account\b/.test(lower)) score += 18;
        break;
      case 'note-personal-check-payment-type':
        if (/\bpersonal\s+check\b/.test(lower)) score += 19;
        break;
      case 'note-operations-support-request':
        if (/\boperations\s+support\b|\bops\s+support\b/.test(lower)) score += 18;
        break;
      case 'note-manual-credit-agent':
        if (/\bmanual\s+credit\b|\bcredit\s+adjustment\b/.test(lower)) score += 18;
        break;
      case 'note-ndr-ndu':
        if (/\bndr\b|\bndu\b|\bnew\s+data\s+(?:received|updated)\b/.test(lower)) score += 18;
        break;
      case 'note-loan-rebuttal':
        if (/\brebuttal\b|\bcustomer\s+objection\b|\bfirst\s+payment\s+discount\b|\binterest\s+rate\s+reduction\b/.test(lower)) score += 18;
        break;
      default:
        break;
    }
    return score;
  }

  function detectBestEpicTemplate(transcript, activeTemplates = []) {
    const raw = String(transcript || '').trim();
    const lower = raw.toLowerCase();
    if (lower.length < 12 || !Array.isArray(activeTemplates) || activeTemplates.length === 0) {
      return { template: null, score: 0, confidence: 'low', candidates: [] };
    }

    const textTokens = new Set(tokenize(lower));
    const scored = [];

    for (const tpl of activeTemplates) {
      if (!tpl || !tpl.id || !tpl.title) continue;
      if (tpl.id === 'note-additional-notes' || tpl.id === 'note-general-questions') {
        // Never auto-hijack generic fallback templates unless explicitly named
        const titleLower = tpl.title.toLowerCase();
        if (!lower.includes(titleLower)) continue;
      }

      let score = scoreIntentBonus(tpl.id, lower);
      const titleLower = tpl.title.toLowerCase();
      if (titleLower.length >= 6 && lower.includes(titleLower)) {
        score += 14;
      }

      const aliases = Array.isArray(tpl.aliases) ? tpl.aliases : [];
      for (const alias of aliases) {
        const aLower = String(alias || '').trim().toLowerCase();
        if (aLower.length >= 4 && lower.includes(aLower)) {
          score += 8;
        }
      }

      const tplTokens = new Set([
        ...tokenize(tpl.title),
        ...aliases.flatMap(a => tokenize(a)),
      ]);
      let overlap = 0;
      for (const tok of tplTokens) {
        if (textTokens.has(tok)) overlap += 1;
      }
      if (overlap >= 2) {
        score += Math.min(10, overlap * 2.5);
      }

      if (score > 0) {
        scored.push({ template: tpl, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.template.title.localeCompare(b.template.title));
    const top = scored[0] || null;
    const candidates = scored.slice(0, 5).map(item => ({
      id: item.template.id,
      title: item.template.title,
      category: item.template.category || '',
      score: item.score,
    }));

    if (!top || top.score < 9) {
      return { template: null, score: top ? top.score : 0, confidence: 'low', candidates };
    }

    const confidence = top.score >= 16 ? 'high' : top.score >= 12 ? 'medium' : 'low';
    return {
      template: top.template,
      score: top.score,
      confidence,
      candidates,
    };
  }

  function extractExplicitTranscriptFacts(transcript) {
    const raw = String(transcript || '');
    const lower = raw.toLowerCase();

    const dates = [...new Set(raw.match(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g) || [])];
    const amounts = [...new Set(raw.match(/\$\d[\d,]*(?:\.\d{2})?/g) || [])];

    const fromToMatch = raw.match(/\bfrom\s+(\d{1,2}\/\d{1,2}\/\d{2,4})\s+to\s+(\d{1,2}\/\d{1,2}\/\d{2,4})\b/i);
    const originalDate = fromToMatch ? fromToMatch[1] : (dates[0] || '');
    const newDate = fromToMatch ? fromToMatch[2] : (dates[1] || '');
    const nextSchedMatch = raw.match(/next\s+scheduled\s+payment[^.\n]{0,40}?(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
    const nextScheduledDate = nextSchedMatch ? nextSchedMatch[1] : newDate;

    let paymentMethod = '';
    let nonAchPaymentMethod = '';
    if (/\bdebit\s*card\b|\bvia\s+debit\b|\bto\s+debit\b/.test(lower)) {
      paymentMethod = 'Debit Card';
      nonAchPaymentMethod = 'Debit Card';
    } else if (/\bcredit\s*card\b/.test(lower)) {
      paymentMethod = 'Credit Card';
      nonAchPaymentMethod = 'Credit Card';
    } else if (/\bcashier'?s?\s*check\b/.test(lower)) {
      paymentMethod = "Cashier's Check";
      nonAchPaymentMethod = "Cashier's Check";
    } else if (/\bmoney\s*order\b/.test(lower)) {
      paymentMethod = 'Money Order';
      nonAchPaymentMethod = 'Money Order';
    } else if (/\bwire\s*transfer\b|\bwire\b/.test(lower)) {
      paymentMethod = 'Wire';
      nonAchPaymentMethod = 'Wire';
    } else if (/\bach\b|\bbank\s+account\s+on\s+file\b|\bchecking\s+account\b/.test(lower)) {
      paymentMethod = 'ACH';
    }

    let managedFees = null;
    if (/no\s+managed\s+fees?|managed\s+fee(?:\(s\))?\s*(?:is|:|\(if applicable\):)?\s*(?:none|na|n\/a|\$0(?:\.00)?)\b/i.test(raw)) {
      managedFees = 'NA';
    } else {
      const feeMatch = raw.match(/managed\s+fee(?:\(s\))?[^.\n$]{0,30}(\$\d[\d,]*(?:\.\d{2})?)/i);
      if (feeMatch) managedFees = feeMatch[1];
    }

    const skipDateMatch = raw.match(/skip\s+(?:my\s+|the\s+|upcoming\s+|a\s+)?payment\s+(?:on|for|date\s+of)?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
    const skipDate = skipDateMatch ? skipDateMatch[1] : (dates[0] || '');
    const skipAddedToFinalAdvised = /added\s+to\s+(?:your\s+|the\s+)?final\s+payment/i.test(raw) ? 'Y' : null;
    const skipFinalDateMatch = raw.match(/final\s+payment\s+(?:date\s+)?on\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
    const skipFinalDate = skipFinalDateMatch ? skipFinalDateMatch[1] : '';
    const skipFinalAmountMatch = raw.match(/(?:total\s+)?final\s+payment\s+(?:amount\s+)?(?:of|for)\s*(\$\d[\d,]*(?:\.\d{2})?)/i);
    const skipFinalAmount = skipFinalAmountMatch ? skipFinalAmountMatch[1] : '';
    const skipNextDueDateMatch = raw.match(/next\s+payment\s+due\s+date[^.\n]{0,40}?(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
    const skipNextDueDate = skipNextDueDateMatch ? skipNextDueDateMatch[1] : '';
    const skipNextDueAdvised = /next\s+payment\s+due\s+date[^.\n]{0,50}?\d{1,2}\/\d{1,2}\/\d{2,4}[^.\n]{0,30}?\$\d/i.test(raw) ? 'Y' : null;

    const pifProcessDateMatch = raw.match(/(?:processing\s+date\s+(?:of\s+)?|scheduled\s+for\s+|payoff\s+on\s+)(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
    const pifRequestDateMatch = raw.match(/(?:pay\s+(?:my\s+loan\s+)?in\s+full|pif\s+request(?:ed)?)\s+(?:today\s+|on\s+)?(\d{1,2}\/\d{1,2}\/\d{2,4})/i);
    const pifProcessDate = pifProcessDateMatch ? pifProcessDateMatch[1] : (dates.length >= 2 ? dates[1] : '');
    const pifRequestDate = pifRequestDateMatch
      ? pifRequestDateMatch[1]
      : (dates.length >= 2 ? dates[0] : (!pifProcessDateMatch && dates[0] ? dates[0] : ''));
    const dcDisputeFlag = (paymentMethod && paymentMethod !== 'Debit Card')
      ? 'NA'
      : (/validated\s+there\s+is\s+no\s+dc\s+dispute|no\s+dc\s+dispute\s+flag/i.test(raw) ? 'Y' : null);
    const dcAchPolicyReviewed = (paymentMethod && paymentMethod !== 'Debit Card')
      ? 'NA'
      : (/reviewed\s+(?:the\s+)?policy\s+for\s+utilizing\s+bank\s+account\s+on\s+file\s+via\s+ach/i.test(raw) ? 'Y' : null);

    const customerAgreed = /\b(?:i\s+understand\s+and\s+agree|understand\s+and\s+agree\s+to|yes\b[^.\n]{0,40}(?:understand|agree|reschedule|move|go\s+ahead|authorize)|do\s+you\s+understand\s+and\s+agree[\s\S]{0,120}\byes\b|customer\s+(?:understood|agreed))\b/i.test(raw)
      ? 'Y'
      : /\b(?:do\s+not\s+agree|don'?t\s+agree|no\s*,?\s*i\s+don'?t\s+agree)\b/i.test(raw)
        ? 'N'
        : null;

    const authEmailSent = /\b(?:sent\s+(?:your\s+|the\s+)?(?:payment\s+)?authorization\s+email|payment\s+authorization\s+email\s+(?:has\s+been\s+)?sent|authorization\s+email\s+confirmation|sent\s+(?:your\s+|the\s+)?confirmation\s+email)\b/i.test(raw)
      ? 'Y'
      : null;

    const disclosureRead = /\b(?:reschedule\s+payment\s+disclosure|payment\s+disclosure|ach\s+reinstat(?:e|ement)\s+disclosure|rescind\s+disclosure|disclosure\s+(?:was\s+)?read|you\s+agree\s+to\s+move\s+your\s+scheduled\s+payment)\b/i.test(raw)
      ? 'Y'
      : null;

    const achRevokeEmailSent = /\b(?:ach\s+revoke\s+email\s+(?:has\s+been\s+)?sent|sent\s+(?:your\s+|the\s+)?ach\s+revoc(?:ation|e)\s+email)\b/i.test(raw)
      ? 'Y'
      : null;

    const supervisorEmailed = /\b(?:emailed\s+(?:my\s+|the\s+|a\s+)?supervisor|supervisor\s+(?:has\s+been\s+|was\s+)?emailed|sent\s+(?:an\s+)?email\s+to\s+(?:my\s+|the\s+)?supervisor)\b/i.test(raw)
      ? 'Y'
      : null;

    const achRevoked = /\b(?:ach\s+(?:authorization\s+)?(?:has\s+been\s+|is\s+now\s+)?revoked|i\s+have\s+revoked\s+(?:your\s+)?ach)\b/i.test(raw)
      ? 'Y'
      : null;

    const accountFlaggedRevoke = /\b(?:account\s+(?:has\s+been\s+|is\s+)?flagged\s+as\s+ach\s+revocation)\b/i.test(raw)
      ? 'Y'
      : null;

    const skipEmailSent = /\b(?:skip\s+payment\s+email\s+(?:has\s+been\s+)?sent|sent\s+(?:your\s+|the\s+)?skip\s+payment\s+email)\b/i.test(raw)
      ? 'Y'
      : null;

    const skipOneTimeAdvised = /\bone[- ]time\s+courtesy\b/i.test(raw) ? 'Y' : null;
    const pendingNotified = /no\s+pending\s+payments?(?:\s+on\s+(?:your|the)\s+account)?|pending\s+payment(?:\(s\))?\s*(?:\(if applicable\))?\s*(?:is|:)?\s*(?:none|na|n\/a)\b/i.test(raw)
      ? 'NA'
      : (/\b(?:notified\s+(?:the\s+)?customer\s+of\s+(?:the\s+)?pending\s+payment|pending\s+payment\s+will\s+still\s+process)\b/i.test(raw) ? 'Y' : null);

    let pifDecision = null;
    if (/\bdeclin(?:e|ed)\b|\bnot\s+right\s+now\b|\bthink\s+about\s+it\b|\bwait\s+for\s+now\b/.test(lower)) {
      pifDecision = 'Declined';
    } else if (/\baccept(?:ed)?\b|\bset\s+(?:it|that|the\s+pif)\s+up\b|\bgo\s+ahead\s+and\s+process\b|\byes\b[^.\n]{0,30}\b(?:set\s+up|process|pay\s+in\s+full)\b/.test(lower)) {
      pifDecision = 'Accepted';
    }

    let payFrequency = null;
    if (/\bbi-?weekly\b|\bevery\s+two\s+weeks\b/.test(lower)) payFrequency = 'Bi-Weekly';
    else if (/\bsemi-?monthly\b|\btwice\s+a\s+month\b/.test(lower)) payFrequency = 'Semi-Monthly';
    else if (/\bweekly\b|\bevery\s+week\b/.test(lower)) payFrequency = 'Weekly';
    else if (/\bmonthly\b|\bonce\s+a\s+month\b/.test(lower)) payFrequency = 'Monthly';

    return {
      dates,
      amounts,
      originalDate,
      newDate,
      nextScheduledDate,
      paymentMethod,
      nonAchPaymentMethod,
      managedFees,
      customerAgreed,
      authEmailSent,
      disclosureRead,
      achRevokeEmailSent,
      supervisorEmailed,
      achRevoked,
      accountFlaggedRevoke,
      skipEmailSent,
      skipOneTimeAdvised,
      skipDate,
      skipAddedToFinalAdvised,
      skipFinalDate,
      skipFinalAmount,
      skipNextDueDate,
      skipNextDueAdvised,
      pifRequestDate,
      pifProcessDate,
      dcDisputeFlag,
      dcAchPolicyReviewed,
      pendingNotified,
      pifDecision,
      payFrequency,
    };
  }

  function autoFillEpicTemplate(template, transcript) {
    if (!template || !template.body) {
      return {
        noteTitle: '',
        noteText: '',
        missingFields: [],
        fields: {},
      };
    }

    const facts = extractExplicitTranscriptFacts(transcript);
    const bodyLines = String(template.body || '').replace(/\r\n/g, '\n').split('\n');
    let dateIdx = 0;
    let amountIdx = 0;

    const filledLines = bodyLines.map(line => {
      let out = line;
      const lowerLine = line.toLowerCase();

      // 1) Specific Reschedule Payment line placeholders (preserve untouched if absent)
      if (template.id === 'note-reschedule-payment') {
        if (facts.originalDate) {
          out = out.replace(/\(Insert Original Date MM\/DD\/YY\)/i, facts.originalDate);
        }
        if (facts.newDate) {
          out = out.replace(/\(Insert Rescheduled Date MM\/DD\/YY\)/i, facts.newDate);
        }
        if (facts.nextScheduledDate) {
          out = out.replace(/\(Insert Next Payment Date MM\/DD\/YY\)/i, facts.nextScheduledDate);
        }
        if (/customer understood\/agreed:/i.test(out) && facts.customerAgreed) {
          out = out.replace(/\(Y\/N\)/i, facts.customerAgreed);
        }
        if (/managed fee\(s\)/i.test(out) && facts.managedFees !== null) {
          out = out.replace(/\(Insert Amount of Fees Managed \$XXX\.XX\)/i, facts.managedFees);
        }
        if (/payment authorization email sent:/i.test(out) && facts.authEmailSent) {
          out = out.replace(/\(Y\/N\)/i, facts.authEmailSent);
        }
        if (/reschedule payment disclosure read:/i.test(out) && facts.disclosureRead) {
          out = out.replace(/\(Y\/N\)/i, facts.disclosureRead);
        }
        return out;
      }

      // 1b) Specific Skip Payment line placeholders (preserve untouched if absent)
      if (template.id === 'note-skip-payment') {
        if (facts.skipDate) {
          out = out.replace(/\(Insert Date of Payment Requested to Skip MM\/DD\/YY\)/i, facts.skipDate);
        }
        if (/one-time courtesy:/i.test(out) && facts.skipOneTimeAdvised) {
          out = out.replace(/\(Y\/N\)/i, facts.skipOneTimeAdvised);
        }
        if (/added to the final payment on:/i.test(out)) {
          if (facts.skipAddedToFinalAdvised) {
            out = out.replace(/\(Y\/N\)/i, facts.skipAddedToFinalAdvised);
          }
          if (facts.skipFinalDate) {
            out = out.replace(/\(Insert Final Payment Date MM\/DD\/YY\)/i, facts.skipFinalDate);
          }
          if (facts.skipFinalAmount) {
            out = out.replace(/\(Insert Total of Final Payment \$XXX\.XX\)/i, facts.skipFinalAmount);
          }
        }
        if (/next payment due date and amount:/i.test(out) && facts.skipNextDueAdvised) {
          out = out.replace(/\(Y\/N\)/i, facts.skipNextDueAdvised);
        }
        if (/skip payment email sent:/i.test(out) && facts.skipEmailSent) {
          out = out.replace(/\(Y\/N\)/i, facts.skipEmailSent);
        }
        return out;
      }

      // 1c) Specific Pay in Full line placeholders (preserve untouched if absent)
      if (template.id === 'note-pay-in-full') {
        if (facts.pifRequestDate) {
          out = out.replace(/\(Insert Date the PIF was Requested MM\/DD\/YY\)/i, facts.pifRequestDate);
        }
        if (facts.pifProcessDate) {
          out = out.replace(/\(Insert Date when PIF will be Processed MM\/DD\/YY\)/i, facts.pifProcessDate);
        }
        if (facts.amounts[0]) {
          out = out.replace(/\(Insert PIF Amount\)/i, facts.amounts[0]);
        }
        if (/payment method:/i.test(out) && facts.paymentMethod) {
          out = out.replace(/\(Insert Payment Method [^)\n]+\)/i, facts.paymentMethod);
        }
        if (/dc dispute flag/i.test(out) && facts.dcDisputeFlag) {
          out = out.replace(/\(Y\/N\)/i, facts.dcDisputeFlag);
        }
        if (/bank account on file via ach/i.test(out) && facts.dcAchPolicyReviewed) {
          out = out.replace(/\(Y\/N\)/i, facts.dcAchPolicyReviewed);
        }
        if (/payment disclosure read:/i.test(out) && facts.disclosureRead) {
          out = out.replace(/\(Y\/N\)/i, facts.disclosureRead);
        }
        if (/managed fee\(s\)/i.test(out) && facts.managedFees !== null) {
          out = out.replace(/\(Insert Amount of Fees Managed \$XXX\.XX\)/i, facts.managedFees);
        }
        if (/notified customer of pending payment/i.test(out) && facts.pendingNotified) {
          out = out.replace(/\(Y\/N\)/i, facts.pendingNotified);
        }
        if (/payment authorization email sent:/i.test(out) && facts.authEmailSent) {
          out = out.replace(/\(Y\/N\)/i, facts.authEmailSent);
        }
        return out;
      }

      // 2) Conservative placeholder-preserving fill across all other 50 active templates
      if (/managed fee\(s\)/i.test(lowerLine) && facts.managedFees !== null) {
        out = out.replace(/\(Insert Amount of Fees Managed \$XXX\.XX\)/i, facts.managedFees);
      }

      // Date placeholders (fill ONLY when explicit date exists)
      out = out.replace(/\(Insert [^)\n]*Date[^)\n]*MM\/DD\/YY\)|\(MM\/DD\/YY\)/gi, match => {
        const val = facts.dates[dateIdx];
        if (!val) return match;
        dateIdx += 1;
        return val;
      });

      // Dollar amount placeholders (skip Managed Fees which is handled above)
      if (!/managed fee\(s\)/i.test(lowerLine)) {
        out = out.replace(/\(Insert [^)\n]*(?:Amount|Offer)[^)\n]*\)|\(\$XXX\.XX\)/gi, match => {
          if (/number of payments/i.test(match)) return match;
          const val = facts.amounts[amountIdx];
          if (!val) return match;
          amountIdx += 1;
          return val;
        });
      }

      // Payment method placeholders (never auto-fill ACH into "New Payment Method" on ACH Revoke)
      if (/new payment method/i.test(lowerLine)) {
        if (facts.nonAchPaymentMethod) {
          out = out.replace(/\(Insert New Payment Method [^)\n]+\)/i, facts.nonAchPaymentMethod);
        }
      } else if (/payment method/i.test(lowerLine) && facts.paymentMethod) {
        out = out.replace(/\(Insert Payment Method [^)\n]+\)/i, facts.paymentMethod);
      }

      // Frequency placeholders
      if (/frequency/i.test(lowerLine) && facts.payFrequency) {
        out = out.replace(/\(Insert (?:PP |Pay )?Frequency [^)\n]+\)/i, facts.payFrequency);
      }

      // PIF Accepted/Declined placeholder
      if (/accept\/decline/i.test(lowerLine) && facts.pifDecision) {
        out = out.replace(/\(Insert (?:if )?Accepted\/Declined\)/i, facts.pifDecision);
      }

      // Explicit Y/N flags ONLY when unmistakably stated in the transcript
      if (/payment authorization email sent:/i.test(lowerLine) && facts.authEmailSent) {
        out = out.replace(/\((?:Payment Authorization Email Sent )?Y\/N\)/i, facts.authEmailSent);
      } else if (/ach revoke email sent:/i.test(lowerLine) && facts.achRevokeEmailSent) {
        out = out.replace(/\(Y\/N\)/i, facts.achRevokeEmailSent);
      } else if (/skip payment email sent:/i.test(lowerLine) && facts.skipEmailSent) {
        out = out.replace(/\(Y\/N\)/i, facts.skipEmailSent);
      } else if (/supervisor emailed:/i.test(lowerLine) && facts.supervisorEmailed) {
        out = out.replace(/\(Y\/N\)/i, facts.supervisorEmailed);
      } else if (/ach authorization has been revoked:/i.test(lowerLine) && facts.achRevoked) {
        out = out.replace(/\(Y\/N\)/i, facts.achRevoked);
      } else if (/account flagged as ach revocation:/i.test(lowerLine) && facts.accountFlaggedRevoke) {
        out = out.replace(/\(Y\/N\)/i, facts.accountFlaggedRevoke);
      } else if (/disclosure read:/i.test(lowerLine) && facts.disclosureRead) {
        out = out.replace(/\((?:Rescind )?Disclosure Read Y\/N\)|\(Y\/N\)/i, facts.disclosureRead);
      } else if (/one-time courtesy:/i.test(lowerLine) && facts.skipOneTimeAdvised) {
        out = out.replace(/\(Y\/N\)/i, facts.skipOneTimeAdvised);
      } else if (/notified customer of pending payment/i.test(lowerLine) && facts.pendingNotified) {
        out = out.replace(/\(Y\/N\)/i, facts.pendingNotified);
      }

      return out;
    });

    const noteTitle = stripDashes(String(template.title || '').trim());
    const noteText = stripDashes([noteTitle, ...filledLines].join('\n'));
    const missingFields = extractMissingPlaceholders(noteText);

    const fields = {
      amount: facts.amounts[0] || '',
      pendingAmount: '',
      paymentDate: template.id === 'note-reschedule-payment'
        ? facts.originalDate
        : template.id === 'note-skip-payment'
          ? facts.skipDate
          : template.id === 'note-pay-in-full'
            ? (facts.pifProcessDate || facts.pifRequestDate)
            : (facts.dates[0] || ''),
      nextDueDate: template.id === 'note-reschedule-payment'
        ? facts.newDate
        : template.id === 'note-skip-payment'
          ? (facts.skipNextDueDate || facts.skipFinalDate)
          : (facts.dates[1] || ''),
      paymentMethod: template.id === 'note-ach-revoke-all-payments' ? facts.nonAchPaymentMethod : facts.paymentMethod,
      decision: facts.pifDecision || '',
      managedFees: facts.managedFees || 'NA',
    };

    return {
      noteTitle,
      noteText,
      missingFields,
      fields,
    };
  }

  function buildAutoEpicNoteDraft(transcript, activeTemplates = []) {
    const detection = detectBestEpicTemplate(transcript, activeTemplates);
    if (!detection.template) {
      return {
        matchedNoteId: '',
        confidence: 'low',
        score: detection.score,
        candidates: detection.candidates,
        scenario: 'general-wrap',
        scenarioLabel: 'General Chat Wrap-Up',
        noteTitle: '',
        chatScript: '',
        chatMode: '',
        fields: {},
        noteText: '',
        missingFields: [],
        autoDetected: false,
      };
    }

    const tpl = detection.template;
    const filled = autoFillEpicTemplate(tpl, transcript);
    const mapping = NOTE_ID_TO_SCENARIO[tpl.id] || {
      scenario: tpl.id,
      chatScript: '',
      chatMode: '',
    };

    return {
      matchedNoteId: tpl.id,
      confidence: detection.confidence,
      score: detection.score,
      candidates: detection.candidates,
      scenario: mapping.scenario,
      scenarioLabel: tpl.title,
      noteTitle: filled.noteTitle,
      chatScript: mapping.chatScript,
      chatMode: mapping.chatMode,
      fields: filled.fields,
      noteText: filled.noteText,
      missingFields: filled.missingFields,
      autoDetected: true,
    };
  }

  return Object.freeze({
    EXCLUDED_EPIC_NOTE_IDS,
    getActiveEpicTemplates,
    detectBestEpicTemplate,
    autoFillEpicTemplate,
    extractMissingPlaceholders,
    buildAutoEpicNoteDraft,
  });
});
