/* ==========================================================================
   JP Workspace - Plain-English Situation Finder (Intent -> Paired Bundle)
   Maps plain-English customer situations to the exact EPIC Note, Verbatim
   Call Script, Chat Desk script, and branching decision checks.
   Strictly client-side and zero-PII.
   ========================================================================== */
(function initJPSituationFinder(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.JPSituationFinder = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createJPSituationFinder() {
  'use strict';

  const SITUATIONS = Object.freeze([
    {
      id: 'rescind-loan-payment',
      title: 'Rescind Loan / Cancel Recent Loan',
      summary: 'Customer wants to cancel or return a newly funded or pending loan.',
      category: 'Payments & Account',
      decisionPrompt: 'Has the loan funding already cleared the customer bank account?',
      contextualKeywords: ['rescind'],
      keywords: [
        'rescind', 'cancel loan', 'cancel my loan', 'return loan', 'send money back',
        'changed mind', 'undo loan', 'cancel funding', 'return funds', 'cancel yesterday',
        'cancel payment', 'cancel payment from yesterday', 'cancel recent loan', 'dont want loan', "don't want loan"
      ],
      noteId: 'note-rescind-pending',
      scriptId: 'rescind-loan',
      chatScript: 'rescind-payment',
      branches: [
        {
          id: 'pending',
          label: 'Still Pending (Not Cleared)',
          noteId: 'note-rescind-pending',
          scriptId: 'rescind-loan',
          chatScript: 'rescind-payment',
        },
        {
          id: 'processed',
          label: 'Already Cleared / Processed',
          noteId: 'note-rescind-processed',
          scriptId: 'rescind-loan',
          chatScript: 'rescind-payment',
        },
      ],
    },
    {
      id: 'payoff-pif',
      title: 'Pay in Full (PIF) / Payoff Now',
      summary: 'Customer wants to pay off their entire remaining loan balance today.',
      category: 'Payments & Account',
      decisionPrompt: 'Is there a regular scheduled payment currently pending?',
      contextualKeywords: ['pif', 'payoff'],
      keywords: [
        'pay off', 'payoff', 'pay in full', 'pif', 'close loan', 'clear balance',
        'pay everything', 'pay entire balance', 'pay whole loan', 'pending pif',
        'pay off with pending', 'final payoff'
      ],
      noteId: 'note-pay-in-full',
      scriptId: 'pay-in-full-disclosure',
      chatScript: 'payoff-pif',
      chatMode: 'payoff',
      branches: [
        {
          id: 'standard',
          label: 'No Pending Payment (Standard PIF)',
          noteId: 'note-pay-in-full',
          scriptId: 'pay-in-full-disclosure',
          chatScript: 'payoff-pif',
          chatMode: 'payoff',
        },
        {
          id: 'with-pending',
          label: 'Has Pending Payment (Pending + PIF)',
          noteId: 'note-pay-in-full',
          scriptId: 'pay-in-full-pending-disclosure',
          chatScript: 'pending-pif',
        },
      ],
    },
    {
      id: 'pif-quote',
      title: 'Payoff Quote (Asking Amount First)',
      summary: 'Customer is asking how much it costs to pay off the loan before deciding.',
      category: 'Payments & Account',
      decisionPrompt: 'Does the account have a pending payment right now?',
      keywords: [
        'pif quote', 'payoff quote', 'how much to pay off', 'payoff amount',
        'balance to close', 'quote', 'how much do i owe', 'total payoff', 'early payoff'
      ],
      noteId: 'note-pif-quote-pending-existing',
      scriptId: 'pay-in-full-disclosure',
      chatScript: 'payoff-pif',
      chatMode: 'quote',
      branches: [
        {
          id: 'quote-only',
          label: 'Standard PIF Quote',
          noteId: 'note-pif-quote-pending-existing',
          scriptId: 'pay-in-full-disclosure',
          chatScript: 'payoff-pif',
          chatMode: 'quote',
        },
        {
          id: 'quote-pending',
          label: 'PIF Quote + Pending',
          noteId: 'note-pif-quote-pending-existing',
          scriptId: 'pay-in-full-pending-disclosure',
          chatScript: 'payoff-pif',
          chatMode: 'quote-pending',
        },
      ],
    },
    {
      id: 'skip-payment',
      title: 'Skip a Payment (One-Time Courtesy)',
      summary: 'Customer cannot make an upcoming payment and asks to skip and move it to maturity.',
      category: 'Payments & Account',
      keywords: [
        'skip', 'skip payment', 'skip a payment', 'miss payment', 'cant pay this week',
        "can't pay", 'push to end', 'add to maturity', 'courtesy skip', 'defer payment'
      ],
      noteId: 'note-skip-payment',
      scriptId: 'skip-payment',
      chatScript: 'skip-payment',
    },
    {
      id: 'reschedule-payment',
      title: 'Reschedule / Move Due Date',
      summary: 'Customer wants to change their scheduled payment date to a different payday.',
      category: 'Payments & Account',
      contextualKeywords: ['reschedule'],
      keywords: [
        'reschedule', 'move due date', 'change due date', 'change payment date',
        'push payment', 'different payday', 'pay on friday', 'extend due date', 'shift payment'
      ],
      noteId: 'note-reschedule-payment',
      scriptId: 'reschedule-payment',
      chatScript: 'reschedule-payment',
    },
    {
      id: 'take-payment',
      title: 'Take a One-Time Payment',
      summary: 'Customer wants to make a regular, partial, or past-due payment via ACH or Debit Card.',
      category: 'Payments & Account',
      keywords: [
        'take a payment', 'make a payment', 'pay today', 'debit card payment',
        'process payment', 'extra payment', 'partial payment', 'pay past due', 'one time payment'
      ],
      noteId: 'note-take-a-payment',
      scriptId: 'single-payment-disclosure',
      chatScript: 'take-payment',
    },
    {
      id: 'ach-revoke',
      title: 'ACH Revoke / Stop Automatic Withdrawals',
      summary: 'Customer wants to stop automatic bank withdrawals for one or all future payments.',
      category: 'Payments & Account',
      decisionPrompt: 'Revoking a single upcoming draft or all future ACH drafts?',
      contextualKeywords: ['revoke'],
      keywords: [
        'revoke', 'ach revoke', 'stop ach', 'stop automatic', 'stop auto debit',
        'cancel autopay', 'remove bank', 'stop withdrawing', 'block ach', 'turn off ach',
        'dont draft my bank', "don't draft my bank"
      ],
      noteId: 'note-ach-revoke-all-payments',
      scriptId: 'ach-revoke',
      branches: [
        {
          id: 'all-future',
          label: 'All Future Payments',
          noteId: 'note-ach-revoke-all-payments',
          scriptId: 'ach-revoke',
        },
        {
          id: 'single-payment',
          label: 'Single Payment Only',
          noteId: 'note-ach-revoke-single-payment',
          scriptId: 'ach-revoke',
        },
      ],
    },
    {
      id: 'ach-reinstatement',
      title: 'ACH Reinstatement (Turn Autopay Back On)',
      summary: 'Customer previously revoked ACH and now wants to resume automatic payments.',
      category: 'Payments & Account',
      contextualKeywords: ['reinstate'],
      keywords: [
        'reinstate', 'ach reinstatement', 'turn ach back on', 'resume autopay',
        'restart automatic payments', 're-enable ach', 'put back on autopay'
      ],
      noteId: 'note-ach-reinstatement',
      scriptId: '',
      chatScript: 'ach-reinstatement',
    },
    {
      id: 'credit-freeze-denial',
      title: 'Credit Freeze Denial (Clarity Services)',
      summary: 'Application cannot proceed because of an active credit freeze; offer Clarity info or 3-way call.',
      category: 'Denials & Eligibility',
      keywords: [
        'credit freeze', 'frozen credit', 'clarity', 'clarity services', 'credit bureau freeze',
        'security freeze', 'lift freeze', 'unfreeze credit', 'blocked application'
      ],
      noteId: 'note-credit-freeze-denial',
      scriptId: 'credit-freeze-denial',
    },
    {
      id: 'top-up-request',
      title: 'Top Up / Refinance / Borrow More Money',
      summary: 'Existing customer asks to add funds or refinance their current loan.',
      category: 'Loan & Terms',
      decisionPrompt: 'Is the customer approved or denied for a Top Up?',
      contextualKeywords: ['refinance'],
      keywords: [
        'top up', 'topup', 'borrow more', 'additional funds', 'more money',
        'refinance', 'increase loan', 'add money', 'top up denial', 'not eligible for top up'
      ],
      noteId: 'note-top-up-agent-portal',
      scriptId: 'top-up',
      chatScript: 'top-ups',
      branches: [
        {
          id: 'approved-portal',
          label: 'Approved (Agent Portal)',
          noteId: 'note-top-up-agent-portal',
          scriptId: 'top-up',
          chatScript: 'top-ups',
        },
        {
          id: 'denied-customer',
          label: 'Top Up Denied (Customer)',
          noteId: 'note-top-up-denial-customer',
          scriptId: 'top-up-denial',
          chatScript: 'top-ups',
        },
      ],
    },
    {
      id: 'loan-origination',
      title: 'New Loan Origination / Terms & Conditions',
      summary: 'Walk customer through Terms & Conditions, APR digits, and 7 PM CST e-sign cutoff.',
      category: 'Loan & Terms',
      contextualKeywords: ['origination', 'apr'],
      keywords: [
        'new loan', 'origination', 'terms and conditions', 't&c', 'apr', 'e-sign',
        'esign', 'funding cutoff', 'approved loan', 'read terms'
      ],
      noteId: 'note-loan-origination',
      scriptId: 'terms-conditions',
      chatScript: 'loan-origination',
    },
    {
      id: 'three-way-bank-call',
      title: '3-Way Bank Verification / Decision Logic',
      summary: 'Verify checking account ownership or deposits with the customer bank teller or Decision Logic.',
      category: 'Loan & Terms',
      decisionPrompt: 'Are you doing a live 3-way teller call or walking through Decision Logic?',
      contextualKeywords: ['ibv'],
      keywords: [
        '3 way', '3-way', 'three way', 'bank verification', 'call bank', 'bank teller',
        'decision logic', 'verify bank', 'verify deposits', 'ibv', 'instant bank verification'
      ],
      noteId: 'note-banking-verification-manual-3way',
      scriptId: 'three-way-bank-call',
      branches: [
        {
          id: 'three-way',
          label: '3-Way Bank Call',
          noteId: 'note-banking-verification-manual-3way',
          scriptId: 'three-way-bank-call',
        },
        {
          id: 'decision-logic',
          label: 'Decision Logic Script',
          noteId: 'note-banking-verification-manual-3way',
          scriptId: 'decision-logic',
        },
      ],
    },
    {
      id: 'restricted-state',
      title: 'Restricted State (States We Do Not Lend)',
      summary: 'Check the 14 restricted lending states and read the eligibility script.',
      category: 'Denials & Eligibility',
      keywords: [
        'restricted state', 'do not lend', 'states we do not lend', 'state eligible',
        'can we lend in', 'new york', 'virginia', 'georgia', 'illinois', 'pennsylvania',
        'maryland', 'minnesota', 'new jersey', 'connecticut', 'arkansas', 'alaska', 'vermont', 'west virginia', 'dc'
      ],
      noteId: 'note-denial',
      scriptId: 'states',
      toolSection: 'state-lookup',
    },
    {
      id: 'application-denial',
      title: 'Application Denial',
      summary: 'Customer application was declined and needs standard denial disclosure.',
      category: 'Denials & Eligibility',
      keywords: [
        'denied', 'denial', 'declined', 'rejected', 'not approved', 'why was i denied',
        'adverse action'
      ],
      noteId: 'note-denial',
      scriptId: 'denial',
    },
    {
      id: 'ghost-or-latency',
      title: 'Ghost Call / Dead Air / Audio Latency',
      summary: 'Customer is silent, line is lagging, or caller disconnected mid-call.',
      category: 'Call Handling',
      decisionPrompt: 'Dead air / no response, or audio delay / echo?',
      contextualKeywords: ['latency'],
      keywords: [
        'ghost', 'ghost call', 'dead air', 'no response', 'hung up', 'cuhu', 'disconnected',
        'cant hear', "can't hear", 'latency', 'audio lag', 'delay', 'echo', 'breaking up'
      ],
      noteId: 'note-ghost-call',
      scriptId: 'ghost',
      branches: [
        {
          id: 'ghost',
          label: 'Ghost Call (No Response)',
          noteId: 'note-ghost-call',
          scriptId: 'ghost',
        },
        {
          id: 'latency',
          label: 'Audio Latency / Delay',
          noteId: '',
          scriptId: 'latency',
        },
      ],
    },
    {
      id: 'customer-complaint',
      title: 'Customer Complaint / Escalation / Settlement',
      summary: 'Upset customer requesting supervisor escalation, formal complaint, or settlement offer.',
      category: 'Call Handling',
      decisionPrompt: 'General complaint/escalation or settlement offer?',
      contextualKeywords: ['complaint', 'settlement', 'bbb'],
      keywords: [
        'complaint', 'angry', 'upset', 'escalate', 'supervisor', 'manager', 'bbb',
        'attorney', 'lawyer', 'settlement', 'settle loan', 'hardship', 'de-escalate'
      ],
      noteId: 'note-customer-requested-settlement',
      scriptId: 'complaint',
      branches: [
        {
          id: 'complaint-script',
          label: 'Complaint De-Escalation Script',
          noteId: '',
          scriptId: 'complaint',
        },
        {
          id: 'settlement',
          label: 'Customer Requested Settlement',
          noteId: 'note-customer-requested-settlement',
          scriptId: 'complaint',
        },
      ],
    },
  ]);

  function normalizeSituationSearch(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function scoreSituation(sit, q) {
    if (normalizeSituationSearch(sit.title) === q) return 120;
    let score = 0;
    for (const keyword of sit.keywords) {
      const phrase = normalizeSituationSearch(keyword);
      if (phrase === q) return 100;
      // Inside a longer description, require a whole phrase or a distinctive catalog term.
      if ((phrase.includes(' ') || sit.contextualKeywords?.includes(keyword)) && ` ${q} `.includes(` ${phrase} `)) {
        score = Math.max(score, phrase.split(' ').length);
      }
    }

    return score;
  }

  function searchSituations(query, { limit = 4 } = {}) {
    const q = normalizeSituationSearch(query);
    if (q.length < 2) return [];
    return SITUATIONS
      .map(sit => ({ situation: sit, score: scoreSituation(sit, q) }))
      .filter(entry => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(entry => entry.situation);
  }

  function getSituationById(id) {
    return SITUATIONS.find(s => s.id === id) || null;
  }

  function resolveBundle(situationId, branchId) {
    const sit = getSituationById(situationId);
    if (!sit) return null;
    const branch = branchId && Array.isArray(sit.branches)
      ? sit.branches.find(b => b.id === branchId)
      : null;
    return {
      situationId: sit.id,
      title: sit.title,
      branchLabel: branch ? branch.label : '',
      noteId: branch ? (branch.noteId || '') : (sit.noteId || ''),
      scriptId: branch ? (branch.scriptId || '') : (sit.scriptId || ''),
      chatScript: branch ? (branch.chatScript || '') : (sit.chatScript || ''),
      chatMode: branch ? (branch.chatMode || '') : (sit.chatMode || ''),
      toolSection: sit.toolSection || '',
    };
  }

  return Object.freeze({
    SITUATIONS,
    searchSituations,
    getSituationById,
    resolveBundle,
  });
});
