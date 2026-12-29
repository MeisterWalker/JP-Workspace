/* Shared Financial, Date, Fee Calculator, PIF Notation & Script Interpolation Utilities (Zero-build vanilla JS) */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JPPaymentUtils = api;
})(globalThis, function () {
  'use strict';

  const PAYMENT_METHODS = Object.freeze([
    'ACH',
    'Debit Card',
    'Credit Card',
    'Direct Deposit',
    'Wire / Money Transfer',
    "Cashier's Check",
    'Money Order',
    'MoneyGram',
  ]);

  function escapeHtml(str) {
    if (!str && str !== 0) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function parseCents(value) {
    if (value === null || value === undefined) return 0;
    const clean = String(value).trim().replace(/^\$\s*/, '').replaceAll(',', '');
    if (!clean || !/^[+-]?(?:\d+|\d+\.\d{1,2}|\.\d{1,2})$/.test(clean)) return 0;
    const num = Number(clean);
    if (!Number.isFinite(num)) return 0;
    return Math.round(num * 100);
  }

  function formatCurrency(cents) {
    const absDollars = Math.abs(cents) / 100;
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(absDollars);
    return cents < 0 ? `-${formatted}` : formatted;
  }

  function hasCurrencyDigits(value) {
    return Boolean(String(value ?? '').trim().replace(/^\$\s*/, ''));
  }

  function buildValidIsoDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return '';
    if (year < 1900 || year > 2199 || month < 1 || month > 12 || day < 1 || day > 31) return '';
    const d = new Date(year, month - 1, day);
    if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return '';
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  function normalizeFlexibleDateToIso(value) {
    const raw = String(value ?? '').trim();
    if (!raw) return '';

    const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoMatch) {
      return buildValidIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
    }

    const usMatch = raw.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/);
    if (usMatch) {
      const month = Number(usMatch[1]);
      const day = Number(usMatch[2]);
      const rawYear = usMatch[3];
      const year = rawYear.length === 2
        ? (Number(rawYear) >= 70 ? 1900 + Number(rawYear) : 2000 + Number(rawYear))
        : Number(rawYear);
      return buildValidIsoDate(year, month, day);
    }

    const digitsMatch6 = raw.match(/^(\d{2})(\d{2})(\d{2})$/);
    if (digitsMatch6) {
      const yy = Number(digitsMatch6[3]);
      const year = yy >= 70 ? 1900 + yy : 2000 + yy;
      return buildValidIsoDate(year, Number(digitsMatch6[1]), Number(digitsMatch6[2]));
    }

    const digitsMatch8 = raw.match(/^(\d{2})(\d{2})(\d{4})$/);
    if (digitsMatch8) {
      return buildValidIsoDate(Number(digitsMatch8[3]), Number(digitsMatch8[1]), Number(digitsMatch8[2]));
    }

    return '';
  }

  function formatUsDate(value, { shortYear = true, fallbackToday = false } = {}) {
    const iso = normalizeFlexibleDateToIso(value);
    if (iso) {
      const [year, month, day] = iso.split('-');
      return shortYear ? `${month}/${day}/${year.slice(-2)}` : `${month}/${day}/${year}`;
    }
    if (fallbackToday) {
      const today = new Date();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      const yyyy = String(today.getFullYear());
      return shortYear ? `${mm}/${dd}/${yyyy.slice(-2)}` : `${mm}/${dd}/${yyyy}`;
    }
    return '';
  }

  function responseAmount(value) {
    const text = String(value).trim().replace(/^\$\s*/, '');
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(text)) return '';
    const amount = Number(text.replaceAll(',', ''));
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(Math.round(amount * 100))) return '';
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount);
  }

  function responsePhone(value) {
    const digits = String(value).replace(/\D/g, '');
    return /^(?:1)?\d{10}$/.test(digits);
  }

  function generatePifQuoteNote({ amount, date, decision, pendingNotify = 'NA' }) {
    const money = responseAmount(amount);
    const quoteDate = formatUsDate(date, { shortYear: true });
    const decisionValue = decision === 'Accepted' || decision === 'Declined' ? decision : '';
    if (!money || !quoteDate || !decisionValue) return '';
    const pending = String(pendingNotify ?? '').trim() || 'NA';

    return [
      'PIF QUOTE (PENDING AND EXISTING LOANS)',
      'Customer Requested Pay in Full Quote',
      `Advised PIF amount is: ${money} for pay off date of ${quoteDate}, advised customer quote is only good for the date quoted, as interest is accrued daily, and offered to set up payment for the customer.`,
      `Did Customer Accept/Decline to Set Up PIF: ${decisionValue}`,
      `Notified Customer of Pending Payment (if applicable): ${pending}`,
    ].join('\n');
  }

  function generatePifNote({
    requestDate,
    processDate,
    pifAmount,
    paymentMethod = 'ACH',
    dcDisputeValidated = 'N',
    achPolicyReviewed = 'N',
    disclosureRead = 'Y',
    managedFees = '',
    pendingNotify = 'NA',
    authEmailSent = 'Y',
  }) {
    const reqFormatted = formatUsDate(requestDate, { shortYear: true, fallbackToday: true });
    const procFormatted = formatUsDate(processDate, { shortYear: true, fallbackToday: true });
    const pifCents = parseCents(pifAmount);
    const pifFormatted = formatCurrency(pifCents);
    const feesText = String(managedFees || '').trim();
    const dcDisputeText = String(dcDisputeValidated || '').trim() || 'N';
    const achPolicyText = String(achPolicyReviewed || '').trim() || 'N';

    return [
      'PAY IN FULL',
      `Customer requested to Pay in Full on: ${reqFormatted}`,
      `PIF Processing Date: ${procFormatted}`,
      `PIF Amount: ${pifFormatted}`,
      `Payment Method: ${paymentMethod}`,
      'If Payment Method is Debit Card:',
      `• Agent validated there is no DC Dispute Flag on the account: ${dcDisputeText}`,
      `• Agent reviewed the Policy for utilizing bank account on file via ACH ${achPolicyText}`,
      `PAYMENT DISCLOSURE READ: ${disclosureRead}`,
      `Managed Fee(s) (if applicable): ${feesText}`,
      `Notified Customer of Pending Payment (if applicable): ${pendingNotify}`,
      `PAYMENT AUTHORIZATION EMAIL SENT: ${authEmailSent}`,
    ].join('\n');
  }

  function calculateInterestAdjustment(pifInput, epicInput, origInterestInput) {
    const pifCents = parseCents(pifInput);
    const epicCents = parseCents(epicInput);
    const diffCents = epicCents - pifCents;
    const rawInterest = (origInterestInput || '').trim().replace(/^\$\s*/, '');

    if (!rawInterest) {
      return {
        hasInput: false,
        valid: false,
        diffCents,
        adjCents: null,
        notation: '',
        message: 'Enter original EpicLoan interest fee to calculate adjustment.',
        statusClass: '',
      };
    }

    const origCents = parseCents(rawInterest);
    if (isNaN(origCents) || origCents < 0) {
      return {
        hasInput: true,
        valid: false,
        diffCents,
        adjCents: null,
        notation: '',
        message: 'Please enter a valid positive dollar amount for original interest fee.',
        statusClass: 'status-error',
      };
    }

    if (!hasCurrencyDigits(pifInput) || !hasCurrencyDigits(epicInput)) {
      return {
        hasInput: true,
        valid: false,
        diffCents,
        adjCents: null,
        notation: '',
        message: "Enter both Today's PIF Quote and EpicLoan Processing Amount.",
        statusClass: 'status-error',
      };
    }

    if (diffCents <= 0) {
      return {
        hasInput: true,
        valid: false,
        diffCents,
        adjCents: null,
        notation: '',
        message: diffCents === 0
          ? 'Processing difference is $0.00. No interest adjustment needed.'
          : `EpicLoan amount is lower than PIF quote (${formatCurrency(diffCents)}). Interest adjustment applies only to positive differences.`,
        statusClass: 'status-error',
      };
    }

    if (diffCents > origCents) {
      return {
        hasInput: true,
        valid: false,
        diffCents,
        adjCents: null,
        notation: '',
        message: `Difference (${formatCurrency(diffCents)}) exceeds original interest fee (${formatCurrency(origCents)}). Adjusted interest cannot be negative.`,
        statusClass: 'status-error',
      };
    }

    const adjCents = origCents - diffCents;
    const notation = `${formatCurrency(origCents)} - ${formatCurrency(adjCents)}= Y ${formatCurrency(diffCents)}`;

    return {
      hasInput: true,
      valid: true,
      diffCents,
      adjCents,
      origCents,
      notation,
      message: `Ready: Adjusted fee is ${formatCurrency(adjCents)}. Click "Confirm & Apply to Note" or copy notation below.`,
      statusClass: 'status-success',
    };
  }

  function formatScriptPhoneEnding(phone) {
    const number = String(phone ?? '').trim().replace(/\.+$/, '').trimEnd();
    return number ? `${number}.` : '';
  }

  function buildPifV2Scripts({
    customer,
    dba,
    amount,
    paymentDate,
    authorizationDate,
    paymentTypeLabel = 'Bank Account',
    phone,
  } = {}) {
    const cleanCustomer = String(customer || '').trim().replace(/\s+/g, ' ');
    const cleanDba = String(dba || '').trim();
    const money = responseAmount(amount);
    const payDateStr = formatUsDate(paymentDate, { shortYear: true });
    const authDateStr = formatUsDate(authorizationDate, { shortYear: true });
    const phoneEnding = formatScriptPhoneEnding(phone);
    const v2Stage2 = 'Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification.';
    const v2Disclosure = (cleanCustomer && cleanDba && money && payDateStr && authDateStr)
      ? `Today I am scheduling your request to pay this loan in full. You ${cleanCustomer} have agreed to make a payment to ${cleanDba} in the amount of ${money} on ${payDateStr} via your ${paymentTypeLabel}. You are authorizing this transaction on ${authDateStr}. Please say (Yes) if you agree to this payment.`
      : '';
    const v2Followup = phoneEnding
      ? `If you have any additional questions, please contact our Customer Care Team at ${phoneEnding}`
      : '';
    const v2Full = (v2Disclosure && v2Followup)
      ? `${v2Disclosure}\n\n${v2Stage2}\n\n${v2Followup}`
      : '';
    return { v2Disclosure, v2Stage2, v2Followup, v2Full };
  }

  async function copyTextToClipboard(text) {
    const val = String(text ?? '');
    if (!val) return false;
    try {
      if (typeof navigator !== 'undefined' && navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(val);
        return true;
      }
    } catch { }
    try {
      if (typeof document !== 'undefined' && typeof document.createElement === 'function' && document.body) {
        const tempInput = document.createElement('input');
        tempInput.value = val;
        document.body.appendChild(tempInput);
        tempInput.select?.();
        const ok = Boolean(document.execCommand?.('copy'));
        document.body.removeChild(tempInput);
        return ok;
      }
    } catch { }
    return false;
  }

  function createPifFeeCalculatorController(config = {}) {
    const {
      getEl,
      ids = {},
      diffBadgeSign = 'plus-prefix',
      diffZeroNote = 'Amounts match',
      diffHigherNote = diffCents => `EpicLoan is ${formatCurrency(diffCents)} higher than PIF quote`,
      diffLowerNote = diffCents => `EpicLoan is ${formatCurrency(Math.abs(diffCents))} lower than PIF quote`,
      diffOnlyPifNote = 'Enter EpicLoan processing amount to compare',
      diffOnlyEpicNote = "Enter Today's PIF amount to compare",
      diffOnlyPifFormula = pifCents => `EpicLoan ($0.00) \u2212 Today's PIF (${formatCurrency(pifCents)})`,
      formatAdjBadge = adjResult => (adjResult.valid ? formatCurrency(adjResult.adjCents) : '$0.00'),
      invalidNotationDisplay = 'dash',
      appliedLabel = 'Confirmed (Applied)',
      appliedBtnClass = 'adj-applied',
      hideClearWhenEmpty = false,
      autoOpenCondition = 'nonzero',
      syncManagedFeesInput = false,
      isRestoring = () => false,
      onStateChange = null,
      onSnapshotChange = null,
    } = config;

    const el = key => (ids[key] && typeof getEl === 'function' ? getEl(ids[key]) : null);

    let confirmed = false;
    let currentNotation = '';
    let appliedNotation = '';
    let manualState = null;
    let prevDiffTrigger = false;
    let feeCopyTimer = null;
    let adjFeeCopyTimer = null;
    let updateSeq = 0;
    // A Companion-only calculator has no desk input to hold this value.
    let originalInterest = '$';
    const readOriginalInterest = () => el('origInterestInput')?.value ?? originalInterest;

    function writeOriginalInterest(value) {
      const next = String(value ?? '') || '$';
      const input = el('origInterestInput');
      if (input) input.value = next;
      else originalInterest = next;
    }

    function getSnapshot() {
      const pifAmount = el('pifInput')?.value;
      const epicAmount = el('epicInput')?.value;
      const origInterest = readOriginalInterest();
      const hasPif = hasCurrencyDigits(pifAmount);
      const hasEpic = hasCurrencyDigits(epicAmount);
      const hasBothInputs = Boolean(hasPif && hasEpic);
      const pifCents = parseCents(pifAmount);
      const epicCents = parseCents(epicAmount);
      const diffCents = epicCents - pifCents;
      const needsFeeManagement = Boolean(hasBothInputs && diffCents > 0);
      const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
      const isConfirmed = Boolean(confirmed && adjResult.valid);
      return {
        hasBothInputs,
        pifCents,
        epicCents,
        diffCents,
        needsFeeManagement,
        origInterestRaw: String(origInterest ?? ''),
        adjResult,
        confirmed: isConfirmed,
        currentNotation: adjResult.valid ? adjResult.notation : '',
        appliedNotation: isConfirmed ? adjResult.notation : '',
        pifDisplay: hasPif ? formatCurrency(pifCents) : '$0.00',
        epicDisplay: hasEpic ? formatCurrency(epicCents) : '$0.00',
        diffDisplay: diffCents > 0
          ? `+${formatCurrency(diffCents)}`
          : (diffCents < 0 ? formatCurrency(diffCents) : '$0.00'),
      };
    }

    function runStateSync() {
      const seq = updateSeq;
      onStateChange?.();
      if (updateSeq === seq) {
        update();
      }
    }

    function update() {
      updateSeq += 1;
      const pifAmount = el('pifInput')?.value;
      const epicAmount = el('epicInput')?.value;
      const origInterest = readOriginalInterest();

      const pifCents = parseCents(pifAmount);
      const epicCents = parseCents(epicAmount);
      const hasPif = hasCurrencyDigits(pifAmount);
      const hasEpic = hasCurrencyDigits(epicAmount);
      const diffCents = epicCents - pifCents;
      const diffNonZero = diffCents !== 0;
      const needsFeeManagement = Boolean(hasPif && hasEpic && diffCents > 0);

      const diffBadge = el('diffBadge');
      const diffFormula = el('diffFormula');
      const diffNote = el('diffNote');
      const jumpBtn = el('calcFeeJump');
      const manageFeeBtn = el('manageFeeBtn');
      const adjBox = el('adjBox');
      if (manageFeeBtn) {
        manageFeeBtn.hidden = !needsFeeManagement;
      }

      if (diffBadge) {
        diffBadge.classList?.remove?.('diff-positive', 'diff-negative');
        if (diffCents > 0) {
          diffBadge.textContent = diffBadgeSign === 'plus-prefix' ? '+' + formatCurrency(diffCents) : formatCurrency(diffCents);
          diffBadge.classList?.add?.('diff-positive');
        } else if (diffCents < 0) {
          diffBadge.textContent = formatCurrency(diffCents);
          diffBadge.classList?.add?.('diff-negative');
        } else {
          diffBadge.textContent = '$0.00';
        }
      }

      if (diffFormula) {
        if (!hasEpic && hasPif && diffOnlyPifFormula) {
          diffFormula.textContent = diffOnlyPifFormula(pifCents);
        } else {
          diffFormula.textContent = `EpicLoan (${formatCurrency(epicCents)}) \u2212 Today's PIF (${formatCurrency(pifCents)})`;
        }
      }

      if (diffNote) {
        if (!hasEpic && !hasPif) {
          diffNote.textContent = diffZeroNote;
        } else if (!hasEpic && hasPif) {
          diffNote.textContent = diffOnlyPifNote;
        } else if (hasEpic && !hasPif) {
          diffNote.textContent = diffOnlyEpicNote;
        } else if (diffCents === 0) {
          diffNote.textContent = diffZeroNote;
        } else if (diffCents > 0) {
          diffNote.textContent = diffHigherNote(diffCents);
        } else {
          diffNote.textContent = diffLowerNote(diffCents);
        }
      }

      const jumpTrigger = autoOpenCondition === 'positive'
        ? (hasPif && hasEpic && diffCents > 0)
        : diffNonZero;

      if (jumpBtn) {
        jumpBtn.hidden = !jumpTrigger;
      }

      if (adjBox) {
        adjBox.classList?.toggle?.('has-difference', diffNonZero);
        if (autoOpenCondition === 'positive') {
          if (jumpTrigger && !prevDiffTrigger && manualState === null) {
            adjBox.open = true;
          } else if (!jumpTrigger && prevDiffTrigger && manualState === null) {
            adjBox.open = false;
          }
        } else {
          if (diffNonZero) {
            if (!prevDiffTrigger) manualState = null;
            if (manualState !== 'closed') adjBox.open = true;
          } else if (!hasCurrencyDigits(origInterest) && !confirmed && manualState !== 'open') {
            adjBox.open = false;
          }
        }
      }
      prevDiffTrigger = jumpTrigger;

      const adjResult = calculateInterestAdjustment(pifAmount, epicAmount, origInterest);
      currentNotation = adjResult.valid ? adjResult.notation : '';

      const procDiffEl = el('procDiff');
      if (procDiffEl) {
        procDiffEl.textContent = formatCurrency(Math.max(0, adjResult.diffCents));
      }

      const adjInterestValEl = el('adjInterestVal');
      const adjInterestBadge = el('adjInterestBadge');
      if (adjInterestValEl) {
        if (adjResult.valid) {
          adjInterestValEl.textContent = formatCurrency(adjResult.adjCents);
          adjInterestValEl.classList?.remove?.('status-insufficient');
        } else if (adjResult.hasInput && adjResult.diffCents > parseCents(origInterest)) {
          adjInterestValEl.textContent = 'Insufficient fee';
          adjInterestValEl.classList?.add?.('status-insufficient');
        } else {
          adjInterestValEl.textContent = '$0.00';
          adjInterestValEl.classList?.remove?.('status-insufficient');
        }
      }

      if (adjInterestBadge) {
        adjInterestBadge.textContent = formatAdjBadge(adjResult, diffCents, diffNonZero);
      }

      const notationCodeEl = el('notationCode');
      if (notationCodeEl) {
        if (adjResult.valid) {
          notationCodeEl.textContent = adjResult.notation;
        } else if (invalidNotationDisplay === 'message') {
          notationCodeEl.textContent = adjResult.hasInput ? adjResult.message : 'Enter original interest fee';
        } else {
          notationCodeEl.textContent = '-';
        }
      }

      const redIndicator = el('redIndicator');
      if (redIndicator) redIndicator.hidden = !adjResult.valid;

      const redGuidanceBox = el('redGuidanceBox');
      const prominentAmount = el('guidanceAmountVal');
      const redFee = el('redFee');
      const redDiff = el('redDiff');
      const copyAdjBtn = el('copyAdjFeeBtn');
      const copyAdjDirectBtn = el('copyAdjFeeDirectBtn');

      if (adjResult.valid) {
        const formattedAdj = formatCurrency(adjResult.adjCents);
        if (redGuidanceBox) redGuidanceBox.hidden = false;
        if (prominentAmount) prominentAmount.textContent = formattedAdj;
        if (redFee) redFee.textContent = formattedAdj;
        if (redDiff) redDiff.textContent = formatCurrency(adjResult.diffCents);
        if (copyAdjBtn) copyAdjBtn.disabled = false;
        if (copyAdjDirectBtn) copyAdjDirectBtn.disabled = false;
      } else {
        if (redGuidanceBox) redGuidanceBox.hidden = true;
        if (copyAdjBtn) copyAdjBtn.disabled = true;
        if (copyAdjDirectBtn) copyAdjDirectBtn.disabled = true;
      }

      const notationStatusEl = el('notationStatus');
      if (notationStatusEl) {
        notationStatusEl.textContent = adjResult.message;
        notationStatusEl.className = 'adj-notation-status' + (adjResult.statusClass ? ' ' + adjResult.statusClass : '');
      }

      const applyBtn = el('applyBtn');
      const applyLabel = el('applyLabel');
      const copyFeeBtn = el('copyFeeBtn');
      const clearBtn = el('clearBtn');

      if (copyFeeBtn) copyFeeBtn.disabled = !adjResult.valid;

      if (applyBtn) {
        applyBtn.disabled = !adjResult.valid;
        if (confirmed && adjResult.valid) {
          applyBtn.classList?.add?.(appliedBtnClass);
          if (applyLabel) applyLabel.textContent = appliedLabel;
          appliedNotation = adjResult.notation;
        } else {
          applyBtn.classList?.remove?.(appliedBtnClass);
          if (applyLabel) applyLabel.textContent = 'Confirm & Apply to Note';
          if (!adjResult.valid) confirmed = false;
          appliedNotation = '';
        }
      }

      if (hideClearWhenEmpty && clearBtn) {
        clearBtn.hidden = !(confirmed && adjResult.valid) && Boolean(!origInterest || origInterest === '$');
      }

      if (syncManagedFeesInput) {
        const mfEl = el('managedFeesInput');
        if (confirmed && adjResult.valid) {
          if (mfEl && mfEl.value !== adjResult.notation) {
            mfEl.value = adjResult.notation;
          }
        } else if (!confirmed && mfEl && mfEl.dataset?.autoPopulated === 'true') {
          mfEl.value = '';
          delete mfEl.dataset.autoPopulated;
        }
      }

      onSnapshotChange?.(getSnapshot());
      return adjResult;
    }

    function setOriginalInterest(value) {
      writeOriginalInterest(value);
      runStateSync();
      return getSnapshot();
    }

    function apply() {
      const adjResult = calculateInterestAdjustment(
        el('pifInput')?.value,
        el('epicInput')?.value,
        readOriginalInterest()
      );
      if (!adjResult.valid) return false;
      confirmed = !confirmed;
      appliedNotation = confirmed ? adjResult.notation : '';

      if (syncManagedFeesInput) {
        const mfEl = el('managedFeesInput');
        if (mfEl) {
          if (confirmed) {
            mfEl.value = adjResult.notation;
            if (mfEl.dataset) mfEl.dataset.autoPopulated = 'true';
          } else {
            mfEl.value = '';
            if (mfEl.dataset) delete mfEl.dataset.autoPopulated;
          }
        }
      }
      runStateSync();
      return true;
    }

    function clear({ focus = true } = {}) {
      const origEl = el('origInterestInput');
      writeOriginalInterest('$');
      confirmed = false;
      currentNotation = '';
      appliedNotation = '';
      manualState = null;

      if (syncManagedFeesInput) {
        const mfEl = el('managedFeesInput');
        if (mfEl && mfEl.dataset?.autoPopulated === 'true') {
          mfEl.value = '';
          delete mfEl.dataset.autoPopulated;
        }
      }
      runStateSync();
      if (focus) origEl?.focus?.();
    }

    async function copyAdjustedFee() {
      const adjResult = calculateInterestAdjustment(
        el('pifInput')?.value,
        el('epicInput')?.value,
        readOriginalInterest()
      );
      if (!adjResult.valid) return false;
      const feeStr = (adjResult.adjCents / 100).toFixed(2);
      await copyTextToClipboard(feeStr);
      const l1 = el('copyAdjFeeLabel');
      const l2 = el('copyAdjDirectLabel');
      if (l1) l1.textContent = 'Copied!';
      if (l2) l2.textContent = 'Copied!';
      clearTimeout(adjFeeCopyTimer);
      adjFeeCopyTimer = setTimeout(() => {
        if (l1) l1.textContent = 'Copy';
        if (l2) l2.textContent = 'Copy Adjusted Fee';
      }, 1800);
      return true;
    }

    async function copyFeeNotation() {
      if (!currentNotation) return false;
      await copyTextToClipboard(currentNotation);
      const label = el('copyFeeLabel');
      if (label) {
        label.textContent = 'Copied!';
        clearTimeout(feeCopyTimer);
        feeCopyTimer = setTimeout(() => {
          const refreshed = el('copyFeeLabel');
          if (refreshed) refreshed.textContent = 'Copy Fee Notation';
        }, 1800);
      }
      return true;
    }

    function bindEvents() {
      if (typeof document !== 'undefined' && typeof document.querySelector === 'function' && ids.adjBox) {
        const summary = document.querySelector(`#${ids.adjBox} > summary`);
        if (summary) {
          summary.addEventListener('click', () => {
            const box = el('adjBox');
            if (box && !isRestoring()) {
              manualState = box.open ? 'closed' : 'open';
            }
          });
        }
      }
      const applyBtn = el('applyBtn');
      if (applyBtn) applyBtn.onclick = apply;
      const clearBtn = el('clearBtn');
      if (clearBtn) clearBtn.onclick = () => clear({ focus: true });
      const copyFeeBtn = el('copyFeeBtn');
      if (copyFeeBtn) copyFeeBtn.onclick = copyFeeNotation;
      const copyAdjBtn = el('copyAdjFeeBtn');
      if (copyAdjBtn) copyAdjBtn.onclick = copyAdjustedFee;
      const copyAdjDirectBtn = el('copyAdjFeeDirectBtn');
      if (copyAdjDirectBtn) copyAdjDirectBtn.onclick = copyAdjustedFee;

      const jumpBtn = el('calcFeeJump');
      if (jumpBtn) {
        jumpBtn.onclick = () => {
          manualState = 'open';
          const box = el('adjBox');
          if (box) {
            box.open = true;
            box.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
          }
          const origEl = el('origInterestInput');
          if (origEl) {
            origEl.focus?.();
            origEl.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
          }
        };
      }
    }

    function getState() {
      const orig = readOriginalInterest();
      return {
        origInterest: orig,
        originalInterest: orig,
        confirmed,
        currentNotation,
        appliedNotation,
        manualState,
        prevDiffTrigger,
      };
    }

    function setState(partial = {}) {
      if ('origInterest' in partial) writeOriginalInterest(partial.origInterest);
      else if ('originalInterest' in partial) writeOriginalInterest(partial.originalInterest);
      if ('confirmed' in partial) confirmed = Boolean(partial.confirmed);
      if ('currentNotation' in partial) currentNotation = String(partial.currentNotation || '');
      if ('appliedNotation' in partial) appliedNotation = String(partial.appliedNotation || '');
      if ('manualState' in partial) manualState = partial.manualState ?? null;
      if ('prevDiffTrigger' in partial) prevDiffTrigger = Boolean(partial.prevDiffTrigger);
      const box = el('adjBox');
      if (box && manualState !== null && autoOpenCondition === 'positive') {
        box.open = manualState === 'open' || manualState === true;
      }
    }

    return {
      update,
      apply,
      clear,
      copyAdjustedFee,
      copyFeeNotation,
      bindEvents,
      getState,
      setState,
      getSnapshot,
      setOriginalInterest,
    };
  }

  const COMPANION_TOKEN_SPEC = Object.freeze([
    {
      keys: ['(insert dba customer service phone number)'],
      pattern: /\(Insert DBA Customer Service Phone Number\)/gi,
      source: 'phone',
      kind: 'phone',
    },
    {
      keys: ['(insert dba name)', '(company name)'],
      pattern: /\((?:Insert DBA Name|Company Name)\)/gi,
      source: 'brand',
      kind: 'brand',
    },
    {
      keys: ["(insert today's date mm/dd/yy)"],
      pattern: /\(Insert Today[\u2019']s Date MM\/DD\/YY\)/gi,
      field: 'todayDate',
      kind: 'note',
    },
    {
      keys: ['(insert date account will be debited)'],
      pattern: /\(Insert Date Account will be Debited\)/gi,
      field: 'debitDate',
      kind: 'note',
    },
    {
      keys: ['(insert payment amount $xxx.xx)'],
      pattern: /\(Insert Payment Amount \$XXX\.XX\)/gi,
      field: 'paymentAmount',
      kind: 'note',
    },
    {
      keys: ["(insert payment type - bank account, debit card, cashier's check or money order)"],
      pattern: /\(Insert Payment Type - Bank Account, Debit Card, Cashier[\u2019']s Check or Money Order\)/gi,
      field: 'paymentType',
      kind: 'note',
    },
    {
      keys: ['(insert original payment date mm/dd/yy)'],
      pattern: /\(Insert Original Payment Date MM\/DD\/YY\)/gi,
      field: 'originalDate',
      kind: 'note',
    },
    {
      keys: ['(insert rescheduled payment date mm/dd/yy)'],
      pattern: /\(Insert Rescheduled Payment Date MM\/DD\/YY\)/gi,
      field: 'rescheduledDate',
      kind: 'note',
    },
    {
      keys: ['(insert next scheduled due date mm/dd/yy)'],
      pattern: /\(Insert Next Scheduled Due Date MM\/DD\/YY\)/gi,
      field: 'nextDueDate',
      kind: 'note',
    },
    {
      keys: ['(insert skipped payment date mm/dd/yy)'],
      pattern: /\(Insert Skipped Payment Date MM\/DD\/YY\)/gi,
      field: 'skippedDate',
      kind: 'note',
    },
    {
      keys: ['(insert maturity date mm/dd/yy)'],
      pattern: /\(Insert Maturity Date MM\/DD\/YY\)/gi,
      field: 'maturityDate',
      kind: 'note',
    },
    {
      keys: ['(insert final payment amount $xxx.xx)'],
      pattern: /\(Insert Final Payment Amount \$XXX\.XX\)/gi,
      field: 'finalPaymentAmount',
      kind: 'note',
    },
  ]);

  const COMPANION_KEY_MAP = new Map();
  for (const spec of COMPANION_TOKEN_SPEC) {
    for (const key of spec.keys) {
      COMPANION_KEY_MAP.set(key, spec);
    }
  }

  function normalizePlaceholderKey(raw) {
    return String(raw || '')
      .replace(/&rsquo;|&#39;|&#x27;|\u2019|\u2018/gi, "'")
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }

  function resolveTokenValue(spec, { brand, phone, noteFields }) {
    if (!spec) return '';
    if (spec.source === 'phone') return String(phone || '');
    if (spec.source === 'brand') return String(brand || '');
    if (spec.field && noteFields) return String(noteFields[spec.field] || '');
    return '';
  }

  function resolveAutofillReplacement(key, ctx = {}) {
    const spec = COMPANION_KEY_MAP.get(key);
    if (!spec) return null;
    const value = resolveTokenValue(spec, ctx);
    return value ? { kind: spec.kind, value } : null;
  }

  function interpolateCompanionHtml(html, { brand, phone, noteFields, enabled, escapeHtmlFn = escapeHtml } = {}) {
    const raw = String(html || '');
    if (!enabled) return { html: raw, replacedCount: 0 };
    let replacedCount = 0;
    const updatedHtml = raw.replace(
      /<strong class="phone-script-var">([\s\S]*?)<\/strong>/gi,
      (full, inner) => {
        const cleaned = normalizePlaceholderKey(inner);
        const match = resolveAutofillReplacement(cleaned, { brand, phone, noteFields });
        if (!match) return full;
        replacedCount += 1;
        const extraCls = match.kind === 'note' ? ' is-brand-filled is-note-synced' : ' is-brand-filled';
        const tip = match.kind === 'note' ? 'Auto-synced from EPIC Note' : 'Auto-filled from selected brand';
        return `<strong class="phone-script-var${extraCls}" data-autofilled="${escapeHtmlFn(match.kind)}" title="${tip}">${escapeHtmlFn(match.value)}</strong>`;
      }
    );
    return { html: updatedHtml, replacedCount };
  }

  function interpolateCompanionText(text, { brand, phone, noteFields, enabled } = {}) {
    let out = String(text || '');
    if (!enabled) return out;
    for (const spec of COMPANION_TOKEN_SPEC) {
      const val = resolveTokenValue(spec, { brand, phone, noteFields });
      if (val) {
        spec.pattern.lastIndex = 0;
        out = out.replace(spec.pattern, val);
      }
    }
    return out;
  }

  return Object.freeze({
    PAYMENT_METHODS,
    escapeHtml,
    parseCents,
    formatCurrency,
    hasCurrencyDigits,
    buildValidIsoDate,
    normalizeFlexibleDateToIso,
    formatUsDate,
    responseAmount,
    responsePhone,
    generatePifQuoteNote,
    generatePifNote,
    calculateInterestAdjustment,
    formatScriptPhoneEnding,
    buildPifV2Scripts,
    copyTextToClipboard,
    createPifFeeCalculatorController,
    COMPANION_TOKEN_SPEC,
    normalizePlaceholderKey,
    resolveAutofillReplacement,
    interpolateCompanionHtml,
    interpolateCompanionText,
  });
});
