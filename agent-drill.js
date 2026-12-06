// ==========================================================================
// ZERO-PII AGENT WARMUP & HARD SCENARIO DRILL (Tools: 60s Sprint / Practice)
// ==========================================================================
(() => {
  'use strict';

  const $ = id => (typeof document !== 'undefined' && typeof document.getElementById === 'function' ? document.getElementById(id) : null);
  const escapeHtml = str => (
    typeof globalThis.JPPaymentUtils?.escapeHtml === 'function'
      ? globalThis.JPPaymentUtils.escapeHtml(str)
      : String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
  );
  const getBrandsApi = () => globalThis.JPBrands || null;
  const getDefaultBrandPhones = () => getBrandsApi()?.DEFAULT_BRAND_PHONES || {};
  const getBrandQuickRefData = () => getBrandsApi()?.BRAND_QUICK_REF_DATA || null;

  const DRILL_BEST_KEY = 'jp-workspace.drill-best.v1';
  const DRILL_STATS_KEY = 'jp-workspace.drill-stats.v1';

  const DRILL_BADGE_CATALOG = [
    {
      id: 'first-spark',
      title: 'First Spark',
      rarity: 'Starter',
      icon: 'assets/badges/first-spark.png',
      requirement: 'Complete your first Warmup Drill run',
    },
    {
      id: 'sprint-ace',
      title: 'Sprint Ace',
      rarity: 'Rare',
      icon: 'assets/badges/sprint-ace.png',
      requirement: 'Score 80+ pts in a 60s Sprint',
    },
    {
      id: 'hot-streak',
      title: 'Hot Streak',
      rarity: 'Rare',
      icon: 'assets/badges/hot-streak.png',
      requirement: 'Hit a 5x answer streak in one run',
    },
    {
      id: 'flawless-run',
      title: 'Flawless Run',
      rarity: 'Epic',
      icon: 'assets/badges/flawless-run.png',
      requirement: 'Finish with 100% accuracy (5+ questions)',
    },
    {
      id: 'policy-pro',
      title: 'Policy Pro',
      rarity: 'Epic',
      icon: 'assets/badges/policy-pro.png',
      requirement: 'Score 60+ pts on Hard Customer Scenarios',
    },
    {
      id: 'state-navigator',
      title: 'State Navigator',
      rarity: 'Rare',
      icon: 'assets/badges/state-navigator.png',
      requirement: 'Answer 5+ States & Time questions right in one run',
    },
    {
      id: 'address-whisperer',
      title: 'Address Ace',
      rarity: 'Rare',
      icon: 'assets/badges/address-whisperer.png',
      requirement: 'Answer 5+ US Address Reading questions right in one run',
    },
    {
      id: 'century-club',
      title: 'Century Legend',
      rarity: 'Legendary',
      icon: 'assets/badges/century-club.png',
      requirement: 'Reach 150+ pts best score or 50+ lifetime correct',
    },
  ];
  const DRILL_BADGE_MAP = new Map(DRILL_BADGE_CATALOG.map(b => [b.id, b]));

  // Hard paraphrased customer scenarios (multiple wording variants per policy concept so drills stay fresh)
  const HARD_SCENARIO_BANK = [
    {
      id: 'sc-rescind-window',
      prompts: [
        'A customer calls two days after funding: "I changed my mind and want to return the money without paying any interest." What must you tell them about the principal debit timing?',
        'Someone within their cancellation period wants to cancel their loan cleanly. When is the principal requested via ACH, and what happens to interest?'
      ],
      correct: 'No interest is applied; we request the principal within the next 3 business days, funds must stay available, and the account closes once received.',
      distractors: [
        'Only one day of prorated interest applies and the principal pulls immediately the same afternoon.',
        'They must mail a Cashier\'s Check within 5 business days; ACH cannot be used to cancel a loan.',
        'Interest is waived only after they make their first regular payment and request a refund.'
      ],
      why: 'Rescind a Loan policy: Within the cancellation period, no interest applies, principal is requested via ACH within the next 3 business days, funds must remain available, and the account closes upon receipt.'
    },
    {
      id: 'sc-advance-notice',
      prompts: [
        'A borrower calls 24 hours before their due date wanting to pay the full balance instead of letting their regular installment draft. What notice rule applies?',
        '"If I pay extra toward principal or pay the whole loan off early, how far ahead do I need to let you know so my regular payment doesn\'t still pull?"'
      ],
      correct: 'They must give 3 business days advance notice, or the regular scheduled payment will still draft as scheduled.',
      distractors: [
        '24 hours advance notice is enough to halt any scheduled ACH draft.',
        '5 business days advance notice is required for early payoffs, and 1 day for extra payments.',
        'Calling before 5:00 PM CST on the due date automatically cancels the scheduled draft.'
      ],
      why: 'Terms & Conditions / Top Up disclosures require 3 business days advance notice to make additional payments or pay off in full before a scheduled draft.'
    },
    {
      id: 'sc-topup-cutoff',
      prompts: [
        'A customer approved for a Top Up says: "I\'m at work right now, can I just e-sign the new Loan Agreement tomorrow morning?" What happens if they miss today\'s cutoff?',
        'What is the exact e-sign deadline for a new Top Up Loan Agreement, and what happens if the borrower misses it?'
      ],
      correct: 'They must sign today by 7:00 PM CST, or the new Loan Agreement becomes null and void and original loan terms remain in effect.',
      distractors: [
        'They have 48 hours to e-sign before the approval expires, and the old loan automatically pauses.',
        'They must sign by 11:59 PM EST, or a $25 late documentation fee is added.',
        'They can sign anytime within 3 business days as long as Decision Logic is complete.'
      ],
      why: 'Top Up Script verbatim rule: The new Loan Agreement must be signed today by 7 PM CST or it becomes null and void, leaving the customer responsible for the original Loan Agreement.'
    },
    {
      id: 'sc-topup-denial-script2',
      prompts: [
        'During a Top Up call, the borrower answers YES to being in a Debt Consolidation / CCCS program. Which compliance trap must you avoid in your denial wording?',
        'A customer says YES to Active Military / Bankruptcy verification on a Top Up check. How does Script 2 differ from Script 1?'
      ],
      correct: 'State they are not eligible for additional funds at this time and DO NOT add "You are welcome to check back anytime."',
      distractors: [
        'Read the full Adverse Action Notice email script and promise a follow-up in 3 business days.',
        'Invite them to check back tomorrow once their pending payment clears.',
        'Explain the specific bankruptcy or military underwriting rule that triggered the denial.'
      ],
      why: 'Top Up Denial Script 2 (YES to Bankruptcy, CCCS/Debt Consolidation, or Active Military) is strictly: "Unfortunately, your account is not eligible for additional funds at this time." It omits the "check back anytime" invitation.'
    },
    {
      id: 'sc-topup-pending',
      prompts: [
        'A customer asks why they can\'t get additional Top Up funds today when they have a payment currently processing. What timeframe do you quote?',
        '"I just made a payment yesterday and I need a Top Up now." How do you set expectations under Top Up Denial Script 4?'
      ],
      correct: 'A pending payment can take 3 business days; once it clears, we can determine if they qualify for additional funds.',
      distractors: [
        'Pending payments take 7 calendar days; tell them they are permanently ineligible for a Top Up.',
        'Pending payments clear overnight; tell them to call back after 8:00 AM CST tomorrow.',
        'Offer to cancel the pending payment so the Top Up can be processed immediately.'
      ],
      why: 'Top Up Denial Script 4 states the pending payment can take 3 business days, and eligibility is determined once that pending payment has cleared.'
    },
    {
      id: 'sc-denial-reason',
      prompts: [
        'An applicant gets declined and pushes back hard: "Don\'t give me a generic answer, tell me whether it was my credit or my bank statement!" How must you respond?',
        'A denied caller insists you tell them the exact underwriting reason for their loan decline. What is the compliant response?'
      ],
      correct: 'State we are not aware of the reason for denial, and they can reply to the Adverse Action Notice sent via email for more details.',
      distractors: [
        'Read the internal Edge/underwriting code from EpicLoan so the customer can fix it.',
        'Tell them to call their bank because Decision Logic automatically declines accounts with low balances.',
        'Transfer them immediately to the Customer Advocacy Team for a verbal breakdown of the denial.'
      ],
      why: 'Denial Script compliance: Never speculate or disclose internal reasons; state you are not aware of the reason for denial and direct them to reply to the Adverse Action Notice emailed to them.'
    },
    {
      id: 'sc-ach-revoke-methods',
      prompts: [
        'A borrower asks to turn off ACH autopay and asks: "Okay, if you revoke ACH, what ways can I still pay my balance?" Which three payment methods do you state?',
        'After revoking ACH authorization on a call, what must you remind the customer about due dates and accepted alternative payment methods?'
      ],
      correct: 'Payments remain due on or before the scheduled date; accepted methods are Cashier\'s Check, Debit Card, or Money Order.',
      distractors: [
        'Payments pause for 14 days; accepted methods are Zelle, CashApp, or Personal Check.',
        'Payments remain due as scheduled; accepted methods are Credit Card, Wire Transfer, or Cash.',
        'Payments automatically move to the next month; accepted methods are Debit Card or Personal Check only.'
      ],
      why: 'ACH Revoke script: Payments are still due on or before the scheduled payment date, and we accept Cashier\'s Check, Debit Card, or Money Order.'
    },
    {
      id: 'sc-decision-logic-readonly',
      prompts: [
        'A skeptical applicant asks about the Decision Logic link: "Does clicking that let you withdraw money or change my bank settings?" How do you explain it accurately?',
        'A customer has not completed Decision Logic yet and says they can\'t check email right now. What two details should you share?'
      ],
      correct: 'It only provides a confidential, secure (Read Only) copy of their bank statement to help expedite the loan, and the secure link can also be sent via text.',
      distractors: [
        'It sets up their recurring ACH withdrawal automatically and can only be delivered by email.',
        'It gives full account access for 30 days and requires them to read their bank password aloud to you.',
        'It is optional only for returning customers and must be completed through a desktop browser.'
      ],
      why: 'Decision Logic script: First check if DL is already complete; if not, explain the confidential secure link only shows a (Read Only) copy of their bank statement, can also be sent via text, and helps expedite the process.'
    },
    {
      id: 'sc-apr-reading',
      prompts: [
        'While reviewing Terms & Conditions aloud, the loan\'s APR is 584.215%. What silent agent cue must you follow when reading that figure?',
        'During verbal loan terms review, how should the APR be spoken and what money-saving guidance follows immediately after?'
      ],
      correct: 'Read the individual digits of the APR aloud, then explain it is an expensive form of credit and encourage extra principal payments or early payoff.',
      distractors: [
        'Round the APR to the nearest whole percent and advise making only the regular minimum payments.',
        'Skip the APR percentage aloud because it is already printed in the e-signed agreement.',
        'Read only the monthly interest dollar amount and mention that rates drop automatically after 30 days.'
      ],
      why: 'Terms & Conditions cue: "(Read the individual numbers of the APR)" followed by noting this is an expensive form of credit and encouraging additional principal payments and/or paying off early.'
    },
    {
      id: 'sc-complaint-busy',
      prompts: [
        'An upset customer demands an escalation, but the Customer Advocacy Team is tied up with other callers and cannot take the warm transfer. What do you tell the caller?',
        'When executing Step 2 of the Customer Complaint Script (Customer Advocacy Team is busy), what exact commitment do you make?'
      ],
      correct: 'Thank them for their patience, let them know notes were added to their account, and confirm a request was submitted for Customer Advocacy to contact them as soon as possible.',
      distractors: [
        'Place them back on indefinite hold until an Advocacy agent picks up, even past 15 minutes.',
        'Tell them to hang up and email support because callbacks cannot be requested on escalated calls.',
        'Offer to waive their next payment immediately to resolve the complaint without involving Advocacy.'
      ],
      why: 'Customer Complaint Script Step 2: Thank them for their patience, confirm notes were made in their account, and state a request has been submitted for the Customer Advocacy Team to contact them as soon as possible.'
    },
    {
      id: 'sc-reschedule-disclosure',
      prompts: [
        'On a Reschedule Payment call, the customer says "Yes" to moving their due date. What two payment details MUST you still advise before closing?',
        'After receiving verbal "Yes" consent on a Reschedule Payment script, what else is required in the verbatim disclosure?'
      ],
      correct: 'Advise them of their next scheduled payment due date AND next scheduled payment amount, plus the DBA Customer Service phone number.',
      distractors: [
        'Only read their new rescheduled date; the next regular payment does not need to be mentioned.',
        'Read the full 9-paragraph Terms & Conditions script again from scratch.',
        'Confirm their routing number and ask them to complete a new Decision Logic link.'
      ],
      why: 'Reschedule Payment script requires stating both the Next Scheduled Due Date (MM/DD/YY) and Next Scheduled Payment Amount ($XXX.XX), plus the DBA Customer Service number.'
    },
    {
      id: 'sc-restricted-state-script',
      prompts: [
        'A caller from a restricted state asks: "Why can\'t you lend where I live, and will that ever change?" How do you answer per policy?',
        'How should you explain our non-lending state restrictions without promising when a state will open?'
      ],
      correct: 'Per our Tribal regulators, we cannot lend in certain states disclosed on our website; those states can change from time to time so encourage checking the website.',
      distractors: [
        'Tell them federal law permanently bans lending in their state and it will never change.',
        'Suggest applying with a relative\'s address in a neighboring eligible state instead.',
        'Quote their state Attorney General statute and give an exact date when lending will reopen.'
      ],
      why: 'States We Do Not Lend script: Reference Tribal regulators, note restricted states are disclosed on our website, and mention they do change from time to time so keep an eye on the website.'
    },
    {
      id: 'sc-tribal-licensing',
      prompts: [
        'A caller asks suspiciously: "I checked my state\'s lending registry and you aren\'t listed there - are you even licensed to make loans?" What is the core policy truth?',
        'A customer questions why your lending brand operates differently from state-chartered banks. How do you frame licensing accurately?'
      ],
      correct: 'The lender is a Tribal lending entity regulated by its Tribal regulatory authority under Tribal law, rather than state lending licensing agencies.',
      distractors: [
        'Tell them the company is a federally chartered FDIC national bank exempt from all regulation.',
        'Say we are currently waiting for their state\'s license approval next quarter.',
        'Admit the lender is completely unregulated and operates without any regulatory oversight.'
      ],
      why: 'Approved FAQ policy: Tribal lenders are arms of a sovereign Native American tribe regulated by their Tribal regulatory authority.'
    },
    {
      id: 'sc-ghost-call',
      prompts: [
        'You pick up an inbound call and hear total dead air - no response after checking twice. What should you say before disconnecting?',
        'What is the required Ghost Script wording when you cannot hear a caller on the line?'
      ],
      correct: 'State you are unable to hear them on the line, ask them to disconnect and call back if they can hear you, apologize for the inconvenience, and thank them for understanding.',
      distractors: [
        'Hang up silently after 5 seconds without saying anything so Five9 logs dead air faster.',
        'Leave the line open for 5 minutes and read the Latency system update script instead.',
        'Ask them to email the Adverse Action Notice team to troubleshoot their phone audio.'
      ],
      why: 'Ghost Script: Address Mr/Mrs (Customer Name), explain you cannot hear them, invite them to disconnect and call back if they hear you, apologize, and thank them for understanding.'
    },
    {
      id: 'sc-latency-callback',
      prompts: [
        'Mid-call, the servicing portal freezes during a system update and you cannot finish the customer\'s request. What is the key question in the Latency Script?',
        'When reading the Latency Script during a system slowdown, how do you close the call constructively?'
      ],
      correct: 'Apologize for the system update delay and ask if it would be okay to call them back once the system is up and running again.',
      distractors: [
        'Ask the customer to stay on hold indefinitely without offering a callback.',
        'Tell them their loan application has been automatically denied due to the outage.',
        'Have them text their full bank account credentials so you can enter them later.'
      ],
      why: 'Latency Script: Acknowledge the system update, apologize sincerely, and ask: "Would it be okay if we call you back once the system is up and running again?"'
    },
    {
      id: 'sc-returning-customer',
      prompts: [
        'During Terms & Conditions review, a first-time borrower asks if paying on time helps them later. What benefit is stated verbatim in the script?',
        'What exact future-loan incentive is included near the end of both the Terms & Conditions and Top Up scripts?'
      ],
      correct: 'Once the loan is paid in full, they may qualify for higher loan amounts and reduced rates as a Returning Customer.',
      distractors: [
        'Every on-time payment automatically guarantees a 50% APR drop on their current loan.',
        'After 2 payments, their remaining balance is automatically forgiven as a loyalty bonus.',
        'Returning customers never need banking or employment verification again.'
      ],
      why: 'Verbatim closing benefit: "Once this loan is paid in full, you may qualify for higher loan amounts and reduced rates as a Returning Customer."'
    },
  ];

  const TRICKY_ADDRESS_CHALLENGES = [
    { line: '1420 Sycamore Pkwy NW, Ste 4B', correct: 'Parkway Northwest, Suite', distractors: ['Parkway Northeast, Street', 'Pike Northwest, Suite', 'Parkway North, South'], why: 'Pkwy = Parkway, NW = Northwest, Ste = Suite.' },
    { line: '812 Maple Cir E, Bldg C', correct: 'Circle East, Building', distractors: ['Court East, Boulevard', 'Circle Extension, Building', 'Crossing East, Basement'], why: 'Cir = Circle, E = East, Bldg = Building.' },
    { line: '309 Heritage Xing, Fl 2', correct: 'Crossing, Floor', distractors: ['Expressway, Flat', 'Extension, Floor', 'Creek, Front'], why: 'Xing = Crossing, Fl = Floor.' },
    { line: '4510 Winding Trce, Apt 12', correct: 'Trace, Apartment', distractors: ['Terrace, Apartment', 'Trail, Apartment', 'Track, Annex'], why: 'Trce = Trace (Ter = Terrace, Trl = Trail).' },
    { line: '740 Sunset Ter SW, Unit 8', correct: 'Terrace Southwest, Unit', distractors: ['Trace Southeast, Unit', 'Trail Southwest, Upper', 'Turnpike Southwest, Unit'], why: 'Ter = Terrace, SW = Southwest.' },
    { line: '2200 Oakridge Blvd NE, Rm 305', correct: 'Boulevard Northeast, Room', distractors: ['Building Northwest, Route', 'Boulevard North, Road', 'Bypass Northeast, Room'], why: 'Blvd = Boulevard, NE = Northeast, Rm = Room.' },
    { line: '615 Cedar Cv, Lot 19', correct: 'Cove, Lot', distractors: ['Curve, Lower', 'Center, Lot', 'Court, Lane'], why: 'Cv = Cove, Lot = Lot.' },
    { line: '980 Pine Hollow Trl SE', correct: 'Trail Southeast', distractors: ['Terrace Southwest', 'Trace Southeast', 'Turnpike South'], why: 'Trl = Trail, SE = Southeast.' },
    { line: '1180 Commerce Plz, Spc 14', correct: 'Plaza, Space', distractors: ['Place, Suite', 'Point, Space', 'Parkway, Slip'], why: 'Plz = Plaza, Spc = Space.' },
    { line: '5040 Old Mill Tpke, Ph 2', correct: 'Turnpike, Penthouse', distractors: ['Terrace, Phase', 'Trail, Pier', 'Trace, Penthouse'], why: 'Tpke = Turnpike, Ph = Penthouse.' },
    { line: '330 Riverbend Byp N', correct: 'Bypass North', distractors: ['Boulevard North', 'Brook North', 'Bend Northeast'], why: 'Byp = Bypass, N = North.' },
    { line: '1920 Meadow Vlg Dr', correct: 'Village Drive', distractors: ['Valley Drive', 'View Drive', 'Vista Drive'], why: 'Vlg = Village, Dr = Drive.' },
  ];

  const NATO_CONFUSABLES = [
    { letters: ['B', 'M', 'V'], answer: 'Bravo - Mike - Victor', distractors: ['Beta - Mike - Victor', 'Bravo - November - Victor', 'Bravo - Mike - Violet'], why: 'B = Bravo, M = Mike, V = Victor (commonly confused over phone audio).' },
    { letters: ['F', 'S', 'X'], answer: 'Foxtrot - Sierra - X-ray', distractors: ['Fox - Sierra - X-ray', 'Foxtrot - Sam - X-ray', 'Frank - Sierra - X-ray'], why: 'F = Foxtrot, S = Sierra, X = X-ray.' },
    { letters: ['G', 'J', 'Q'], answer: 'Golf - Juliet - Quebec', distractors: ['George - Juliet - Queen', 'Golf - January - Quebec', 'Golf - Juliet - Quarter'], why: 'G = Golf, J = Juliet, Q = Quebec.' },
    { letters: ['C', 'K', 'Z'], answer: 'Charlie - Kilo - Zulu', distractors: ['Charles - King - Zebra', 'Charlie - Kilo - Zebra', 'Charlie - King - Zulu'], why: 'C = Charlie, K = Kilo, Z = Zulu.' },
    { letters: ['D', 'P', 'T'], answer: 'Delta - Papa - Tango', distractors: ['David - Paul - Thomas', 'Delta - Peter - Tango', 'Delta - Papa - Target'], why: 'D = Delta, P = Papa, T = Tango.' },
    { letters: ['N', 'U', 'W'], answer: 'November - Uniform - Whiskey', distractors: ['Nancy - Union - William', 'November - Union - Whiskey', 'November - Uniform - Water'], why: 'N = November, U = Uniform, W = Whiskey.' },
    { letters: ['A', 'H', 'Y'], answer: 'Alfa - Hotel - Yankee', distractors: ['Adam - Henry - Yellow', 'Alfa - House - Yankee', 'Apple - Hotel - Yankee'], why: 'A = Alfa (Alpha), H = Hotel, Y = Yankee.' },
    { letters: ['E', 'I', 'O'], answer: 'Echo - India - Oscar', distractors: ['Edward - Ida - Ocean', 'Echo - Indigo - Oscar', 'Echo - India - Omega'], why: 'E = Echo, I = India, O = Oscar.' },
  ];

  const NATO_ALPHA_POOL = [
    ['A', 'Alfa', 'Adam'], ['B', 'Bravo', 'Beta'], ['C', 'Charlie', 'Charles'],
    ['D', 'Delta', 'David'], ['E', 'Echo', 'Edward'], ['F', 'Foxtrot', 'Frank'],
    ['G', 'Golf', 'George'], ['H', 'Hotel', 'Henry'], ['I', 'India', 'Ida'],
    ['J', 'Juliet', 'John'], ['K', 'Kilo', 'King'], ['L', 'Lima', 'London'],
    ['M', 'Mike', 'Mary'], ['N', 'November', 'Nancy'], ['O', 'Oscar', 'Ocean'],
    ['P', 'Papa', 'Peter'], ['Q', 'Quebec', 'Queen'], ['R', 'Romeo', 'Robert'],
    ['S', 'Sierra', 'Sam'], ['T', 'Tango', 'Thomas'], ['U', 'Uniform', 'Union'],
    ['V', 'Victor', 'Violet'], ['W', 'Whiskey', 'William'], ['X', 'X-ray', 'Xylophone'],
    ['Y', 'Yankee', 'Yellow'], ['Z', 'Zulu', 'Zebra'],
  ];

  // Session-wide anti-repeat & anti-memorization state (zero PII, in-memory only)
  const recentAskedKeys = [];
  const lastCorrectIdxByKey = new Map();
  const lastPromptIdxByKey = new Map();
  let askedKeysThisRun = new Set();

  function recordQuestionExposure(q) {
    if (!q || !q.key) return;
    askedKeysThisRun.add(q.key);
    const prevIdx = recentAskedKeys.indexOf(q.key);
    if (prevIdx >= 0) recentAskedKeys.splice(prevIdx, 1);
    recentAskedKeys.push(q.key);
    if (recentAskedKeys.length > 48) recentAskedKeys.shift();
    if (Number.isInteger(q.correctIdx) && q.correctIdx >= 0 && q.correctIdx <= 3) {
      lastCorrectIdxByKey.set(q.key, q.correctIdx);
    }
    if (Number.isInteger(q.promptIdx) && q.promptIdx >= 0) {
      lastPromptIdxByKey.set(q.key, q.promptIdx);
    }
  }

  function pickFreshPromptVariant(key, prompts) {
    if (!Array.isArray(prompts) || prompts.length === 0) return { prompt: '', promptIdx: 0 };
    if (prompts.length === 1) return { prompt: prompts[0], promptIdx: 0 };
    const prevIdx = lastPromptIdxByKey.has(key) ? lastPromptIdxByKey.get(key) : -1;
    const validIndices = prompts.map((_, i) => i).filter(i => i !== prevIdx);
    const chosenIdx = validIndices[Math.floor(Math.random() * validIndices.length)];
    return { prompt: prompts[chosenIdx], promptIdx: chosenIdx };
  }

  function placeOptionsAntiRepeat(q, recentSlots) {
    const prevSlotForKey = lastCorrectIdxByKey.has(q.key) ? lastCorrectIdxByKey.get(q.key) : -1;
    const allSlots = [0, 1, 2, 3];
    // Rule 1: Never reuse the exact same button position (0..3) that this question used last time
    let candidates = allSlots.filter(idx => idx !== prevSlotForKey);
    // Rule 2: Never place the correct answer in the same slot 3 times in a row
    if (recentSlots.length >= 2 && recentSlots[recentSlots.length - 1] === recentSlots[recentSlots.length - 2]) {
      const streakSlot = recentSlots[recentSlots.length - 1];
      const noTriple = candidates.filter(idx => idx !== streakSlot);
      if (noTriple.length) candidates = noTriple;
    }
    // Rule 3: Strongly vary away from the immediately preceding slot to prevent spatial rhythm memorization
    if (recentSlots.length >= 1) {
      const prevRunSlot = recentSlots[recentSlots.length - 1];
      const nonAdjacent = candidates.filter(idx => idx !== prevRunSlot);
      if (nonAdjacent.length >= 2 && Math.random() < 0.78) {
        candidates = nonAdjacent;
      }
    }
    const targetIdx = candidates[Math.floor(Math.random() * candidates.length)];
    const seenChoices = new Set([q.correct]);
    const wrongChoices = [];
    for (const d of shuffleArr(q.distractors)) {
      if (!seenChoices.has(d)) {
        seenChoices.add(d);
        wrongChoices.push(d);
        if (wrongChoices.length === 3) break;
      }
    }
    const options = wrongChoices.slice();
    options.splice(targetIdx, 0, q.correct);
    recentSlots.push(targetIdx);
    if (recentSlots.length > 4) recentSlots.shift();
    return {
      ...q,
      options,
      correctIdx: targetIdx,
    };
  }

  function shuffleArr(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function buildStateQuestions() {
    const out = [
      {
        key: 'st-core-mn',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'A customer tells you they live in Minneapolis, Minnesota (MN). Can we originate a loan, and what timezone are they in?',
        correct: 'Restricted (Do Not Lend) - Central Time (CT)',
        distractors: ['Eligible State - Central Time (CT)', 'Restricted (Do Not Lend) - Eastern Time (ET)', 'Eligible State - Mountain Time (MT)'],
        why: 'Minnesota (MN) is one of the 14 restricted states and observes Central Time.'
      },
      {
        key: 'st-core-mi-mn',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'Compare Michigan (MI) vs. Minnesota (MN) when a customer states where they live. Which statement is accurate?',
        correct: 'Michigan (MI) is Eligible; Minnesota (MN) is Restricted (Do Not Lend).',
        distractors: ['Both Michigan and Minnesota are Restricted.', 'Minnesota (MN) is Eligible; Michigan (MI) is Restricted.', 'Both Michigan and Minnesota are Eligible.'],
        why: 'Common lookalike trap: MN (Minnesota) is on the 14-state restricted list, while MI (Michigan) is eligible.'
      },
      {
        key: 'st-core-az',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'An applicant says they live in Phoenix, Arizona (AZ) and you are scheduling a July callback. Are they eligible, and does Phoenix observe Daylight Saving Time?',
        correct: 'Eligible State - Mountain Time (No DST; stays on MST year-round).',
        distractors: ['Restricted State - Mountain Time (No DST).', 'Eligible State - Mountain Daylight Time (observes DST).', 'Eligible State - Pacific Time (observes DST).'],
        why: 'Arizona (AZ) is eligible (Alaska AK and Arkansas AR are the restricted "A" states), and most of Arizona stays on MST year-round with no DST.'
      },
      {
        key: 'st-core-va-wv',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'Which pair of states are BOTH on our 14 Restricted (Do Not Lend) jurisdictions list?',
        correct: 'Virginia (VA) and West Virginia (WV)',
        distractors: ['North Carolina (NC) and South Carolina (SC)', 'Alabama (AL) and Alaska (AK)', 'Indiana (IN) and Illinois (IL)'],
        why: 'Both VA and WV are restricted. NC, SC, AL, and IN are eligible.'
      },
      {
        key: 'st-core-ga',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'A customer says: "I just moved to Atlanta, Georgia (GA) last month." What is Georgia\'s lending status and timezone?',
        correct: 'Restricted (Do Not Lend) - Eastern Time (ET)',
        distractors: ['Eligible State - Eastern Time (ET)', 'Restricted (Do Not Lend) - Central Time (CT)', 'Eligible State - Central Time (CT)'],
        why: 'Georgia (GA) is on the 14-state restricted list and observes Eastern Time.'
      },
      {
        key: 'st-core-hi',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'A caller says they live in Honolulu, Hawaii (HI). What is Hawaii\'s lending status and Daylight Saving rule?',
        correct: 'Eligible State - Hawaii Standard Time (HST, does not observe DST).',
        distractors: ['Restricted State - Alaska Time (observes DST).', 'Eligible State - Pacific Time (observes DST).', 'Restricted State - Hawaii Standard Time (No DST).'],
        why: 'Hawaii (HI) is eligible and does not observe Daylight Saving Time. Alaska (AK) is the restricted non-contiguous state.'
      },
      {
        key: 'st-core-de',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'Which of these Northeast / Mid-Atlantic jurisdictions is ELIGIBLE for lending (NOT on the restricted list)?',
        correct: 'Delaware (DE)',
        distractors: ['Maryland (MD)', 'Connecticut (CT)', 'District of Columbia (DC)'],
        why: 'MD, CT, DC, NJ, NY, PA, and VT are all restricted; Delaware (DE) is eligible.'
      },
      {
        key: 'st-core-ar-al',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'A customer tells you they live in Arkansas (AR), while another lives in Alabama (AL). Which one can we lend in?',
        correct: 'Alabama (AL) is Eligible; Arkansas (AR) is Restricted (Do Not Lend).',
        distractors: ['Arkansas (AR) is Eligible; Alabama (AL) is Restricted.', 'Both Arkansas (AR) and Alabama (AL) are Restricted.', 'Both Arkansas (AR) and Alabama (AL) are Eligible.'],
        why: 'Among the "A" states, Alaska (AK) and Arkansas (AR) are restricted, while Alabama (AL) and Arizona (AZ) are eligible.'
      },
      {
        key: 'st-core-il',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'A caller tells you they live in Chicago, Illinois (IL). What is Illinois\'s lending status and timezone?',
        correct: 'Restricted (Do Not Lend) - Central Time (CT)',
        distractors: ['Eligible State - Central Time (CT)', 'Restricted (Do Not Lend) - Eastern Time (ET)', 'Eligible State - Eastern Time (ET)'],
        why: 'Illinois (IL) is one of the 14 restricted states and observes Central Time.'
      },
      {
        key: 'st-core-tcpa',
        topic: 'states',
        categoryLabel: 'States & Timezones',
        difficulty: 'Hard',
        prompt: 'Under TCPA calling-hours awareness, what local customer time window is generally permissible for outbound calls?',
        correct: '8:00 AM to 9:00 PM in the customer\'s local time zone',
        distractors: ['6:00 AM to 10:00 PM in the agent\'s local time zone', '9:00 AM to 5:00 PM Eastern Time for all states', '7:00 AM to 11:00 PM Central Time'],
        why: 'TCPA calling hours apply to the customer\'s local time zone: 8:00 AM to 9:00 PM.'
      },
    ];

    // Dynamically expand with additional customer-stated states from JPStateLookup so drills stay deep and fresh
    const statesCatalog = globalThis.JPStateLookup?.STATES;
    if (Array.isArray(statesCatalog) && statesCatalog.length) {
      const coveredCodes = new Set(['MN', 'MI', 'AZ', 'VA', 'WV', 'GA', 'HI', 'DE', 'AR', 'AL', 'IL']);
      const targetCodes = ['NY', 'NJ', 'PA', 'CT', 'MD', 'VT', 'AK', 'DC', 'TX', 'FL', 'CA', 'OH', 'NC', 'CO', 'WA', 'TN'];
      const tzLabels = {
        eastern: 'Eastern Time (ET)',
        central: 'Central Time (CT)',
        mountain: 'Mountain Time (MT)',
        pacific: 'Pacific Time (PT)',
      };
      const altTzs = Object.values(tzLabels);
      targetCodes.forEach(code => {
        if (coveredCodes.has(code)) return;
        const st = statesCatalog.find(item => item.code === code);
        if (!st) return;
        const tzText = code === 'AK' ? 'Alaska Time (AKT)' : (tzLabels[st.zoneGroup] || 'Central Time (CT)');
        const statusText = st.restricted ? 'Restricted (Do Not Lend)' : 'Eligible State';
        const oppositeStatus = st.restricted ? 'Eligible State' : 'Restricted (Do Not Lend)';
        const wrongTzs = shuffleArr(altTzs.filter(t => t !== tzText));
        const key = `st-dyn-${code.toLowerCase()}`;
        const prompts = [
          `During verification, the customer tells you they live in ${st.name} (${st.code}). What is ${st.name}'s lending status and primary time zone?`,
          `A caller states their home address is in ${st.name} (${st.code}). Can we originate a loan there, and which time zone applies?`,
        ];
        const { prompt, promptIdx } = pickFreshPromptVariant(key, prompts);
        out.push({
          key,
          promptIdx,
          topic: 'states',
          categoryLabel: 'States & Timezones',
          difficulty: 'Hard',
          prompt,
          correct: `${statusText} - ${tzText}`,
          distractors: [
            `${oppositeStatus} - ${tzText}`,
            `${statusText} - ${wrongTzs[0] || 'Pacific Time (PT)'}`,
            `${oppositeStatus} - ${wrongTzs[1] || 'Mountain Time (MT)'}`,
          ],
          why: `${st.name} (${st.code}) is ${st.restricted ? 'one of the 14 Restricted (Do Not Lend) jurisdictions' : 'an Eligible lending state'} in ${tzText}.`,
        });
      });
    }
    return out;
  }

  function buildBrandQuestions() {
    const out = [];
    const brandPhonesMap = getDefaultBrandPhones();
    const brands = Object.keys(brandPhonesMap);
    brands.forEach((brand, bIdx) => {
      const phone = brandPhonesMap[brand];
      const otherPhones = shuffleArr(brands.filter(b => b !== brand).map(b => brandPhonesMap[b])).slice(0, 3);
      const csKey = `brand-cs-${bIdx}`;
      const csChoice = pickFreshPromptVariant(csKey, [
        `You are reading a verbal disclosure for ${brand} and need to state the Customer Service phone number. Which number is right?`,
        `A ${brand} customer asks for the main Customer Care callback number before hanging up. Which line do you provide?`,
      ]);
      out.push({
        key: csKey,
        promptIdx: csChoice.promptIdx,
        topic: 'brands',
        categoryLabel: 'Brand Numbers',
        difficulty: 'Standard',
        prompt: csChoice.prompt,
        correct: phone,
        distractors: otherPhones,
        why: `${brand} Customer Service number is ${phone}.`
      });

      const otherBrands = shuffleArr(brands.filter(b => b !== brand)).slice(0, 3);
      const revKey = `brand-rev-${bIdx}`;
      const revChoice = pickFreshPromptVariant(revKey, [
        `A customer reads back Customer Service number ${phone} from their loan agreement. Which brand are they calling about?`,
        `You see toll-free line ${phone} listed on an inbound servicing note. Which lending brand does it route to?`,
      ]);
      out.push({
        key: revKey,
        promptIdx: revChoice.promptIdx,
        topic: 'brands',
        categoryLabel: 'Brand Numbers',
        difficulty: 'Hard',
        prompt: revChoice.prompt,
        correct: brand,
        distractors: otherBrands,
        why: `${phone} is the Customer Service line for ${brand}.`
      });
    });

    // Fraud & Collections tougher questions across all 8 brands
    const brandQuickRef = getBrandQuickRefData();
    const brandsApi = getBrandsApi();
    if (brandQuickRef && typeof brandsApi?.getBrandNames === 'function') {
      brandsApi.getBrandNames().forEach((brand, fIdx) => {
        const info = brandQuickRef[brand];
        if (!info?.fraudPhone) return;
        const otherFrauds = shuffleArr(
          Object.entries(brandQuickRef)
            .filter(([b, d]) => b !== brand && d?.fraudPhone)
            .map(([, d]) => d.fraudPhone)
        ).slice(0, 3);
        if (otherFrauds.length === 3) {
          out.push({
            key: `brand-fraud-${fIdx}`,
            topic: 'brands',
            categoryLabel: 'Brand Numbers',
            difficulty: 'Hard',
            prompt: `A ${brand} caller reports unauthorized fraud on their account. Which Fraud Department number should you provide?`,
            correct: info.fraudPhone,
            distractors: otherFrauds,
            why: `${brand} Fraud Dept is ${info.fraudPhone} (Customer Service is ${brandPhonesMap[brand]}).`
          });
        }
      });
    }
    return out;
  }

  function buildScenarioQuestions() {
    return HARD_SCENARIO_BANK.map(item => {
      const { prompt, promptIdx } = pickFreshPromptVariant(item.id, item.prompts);
      return {
        key: item.id,
        promptIdx,
        topic: 'scenarios',
        categoryLabel: 'Customer Scenario',
        difficulty: 'Hard',
        prompt,
        correct: item.correct,
        distractors: item.distractors,
        why: item.why,
      };
    });
  }

  function buildAddressQuestions() {
    const out = TRICKY_ADDRESS_CHALLENGES.map((item, idx) => ({
      key: `addr-core-${idx}`,
      topic: 'addresses',
      categoryLabel: 'US Address Reading',
      difficulty: 'Hard',
      prompt: `Read this customer address aloud accurately during billing verification: "${item.line}". How should the USPS abbreviations be spoken?`,
      correct: item.correct,
      distractors: item.distractors,
      why: item.why,
    }));

    // Dynamically expand with fresh USPS abbreviation pairings from JPAddressGuide
    const guideItems = globalThis.JPAddressGuide?.items;
    if (Array.isArray(guideItems) && guideItems.length) {
      const suffixes = shuffleArr(guideItems.filter(it => it.cat === 'suffix' && !['St', 'Ave', 'Rd', 'Dr'].includes(it.abbr)));
      const units = shuffleArr(guideItems.filter(it => it.cat === 'unit'));
      const dirs = shuffleArr(guideItems.filter(it => it.cat === 'direction'));
      const streetNames = shuffleArr([
        'Aspen', 'Birchwood', 'Canyon', 'Cypress', 'Falcon', 'Glendale', 'Harbor',
        'Juniper', 'Kestrel', 'Laurel', 'Magnolia', 'Oakcrest', 'Prairie', 'Redwood',
      ]);
      const count = Math.min(14, suffixes.length, streetNames.length);
      for (let i = 0; i < count; i++) {
        const suf = suffixes[i];
        const unit = units[i % units.length];
        const dir = dirs[i % dirs.length];
        const num = 110 + ((i * 237 + 41) % 880);
        const unitNum = 10 + (i * 3);
        const line = `${num} ${streetNames[i]} ${suf.abbr} ${dir.abbr}, ${unit.abbr} ${unitNum}`;
        const correct = `${suf.full} ${dir.full}, ${unit.full}`;
        const wrongSufs = shuffleArr(guideItems.filter(it => it.cat === 'suffix' && it.full !== suf.full));
        const wrongUnits = shuffleArr(guideItems.filter(it => it.cat === 'unit' && it.full !== unit.full));
        const wrongDirs = shuffleArr(guideItems.filter(it => it.cat === 'direction' && it.full !== dir.full));
        const distractors = [
          `${wrongSufs[0]?.full || 'Drive'} ${dir.full}, ${unit.full}`,
          `${suf.full} ${wrongDirs[0]?.full || 'North'}, ${unit.full}`,
          `${suf.full} ${dir.full}, ${wrongUnits[0]?.full || 'Suite'}`,
        ];
        out.push({
          key: `addr-dyn-${suf.abbr.toLowerCase()}-${unit.abbr.toLowerCase()}`,
          topic: 'addresses',
          categoryLabel: 'US Address Reading',
          difficulty: 'Hard',
          prompt: `Read this customer address aloud accurately during billing verification: "${line}". How should the USPS abbreviations be spoken?`,
          correct,
          distractors,
          why: `${suf.abbr} = ${suf.full}, ${dir.abbr} = ${dir.full}, ${unit.abbr} = ${unit.full}.`,
        });
      }
    }
    return out;
  }

  function buildPhoneticsQuestions() {
    const out = NATO_CONFUSABLES.map((item, idx) => ({
      key: `nato-core-${idx}`,
      topic: 'phonetics',
      categoryLabel: 'NATO Phonetics',
      difficulty: 'Standard',
      prompt: `Spell the letters "${item.letters.join(' - ')}" clearly using standard NATO military phonetics so the customer hears zero mix-ups:`,
      correct: item.answer,
      distractors: item.distractors,
      why: item.why,
    }));

    // Dynamically build 16 fresh 3-letter phonetic triplets across all 26 NATO letters
    const seenTriplets = new Set(NATO_CONFUSABLES.map(item => item.letters.join('-')));
    const shuffledAlpha = shuffleArr(NATO_ALPHA_POOL);
    for (let i = 0; i < 16; i++) {
      const a = shuffledAlpha[(i * 3) % shuffledAlpha.length];
      const b = shuffledAlpha[(i * 3 + 7) % shuffledAlpha.length];
      const c = shuffledAlpha[(i * 3 + 15) % shuffledAlpha.length];
      if (a[0] === b[0] || b[0] === c[0] || a[0] === c[0]) continue;
      const tripKey = `${a[0]}-${b[0]}-${c[0]}`;
      if (seenTriplets.has(tripKey)) continue;
      seenTriplets.add(tripKey);
      out.push({
        key: `nato-dyn-${tripKey}`,
        topic: 'phonetics',
        categoryLabel: 'NATO Phonetics',
        difficulty: 'Standard',
        prompt: `Spell the confirmation letters "${a[0]} - ${b[0]} - ${c[0]}" accurately using standard NATO military phonetics:`,
        correct: `${a[1]} - ${b[1]} - ${c[1]}`,
        distractors: [
          `${a[2]} - ${b[1]} - ${c[1]}`,
          `${a[1]} - ${b[2]} - ${c[1]}`,
          `${a[1]} - ${b[1]} - ${c[2]}`,
        ],
        why: `${a[0]} = ${a[1]}, ${b[0]} = ${b[1]}, ${c[0]} = ${c[1]}.`,
      });
    }
    return out;
  }

  function generateDrillDeck(topic = 'mixed', options = {}) {
    let pool = [];
    if (topic === 'scenarios') pool = buildScenarioQuestions();
    else if (topic === 'addresses') pool = buildAddressQuestions();
    else if (topic === 'states') pool = buildStateQuestions();
    else if (topic === 'brands') pool = buildBrandQuestions();
    else if (topic === 'phonetics') pool = buildPhoneticsQuestions();
    else {
      pool = [
        ...buildScenarioQuestions(),
        ...shuffleArr(buildAddressQuestions()).slice(0, 8),
        ...shuffleArr(buildStateQuestions()).slice(0, 10),
        ...shuffleArr(buildBrandQuestions()).slice(0, 8),
        ...shuffleArr(buildPhoneticsQuestions()).slice(0, 8),
      ];
    }

    // Deduplicate by stable question key
    const uniquePool = [];
    const seenKeys = new Set();
    for (const q of pool) {
      const key = q.key || `${q.topic}:${q.prompt}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);
      uniquePool.push({ ...q, key });
    }

    // Prioritize unseen questions first, then least-recently-asked, avoiding immediate repeats across runs & refills
    const excludeKeys = options.excludeKeys instanceof Set ? options.excludeKeys : new Set();
    const recentTailGuard = new Set(recentAskedKeys.slice(-5));
    const fresh = [];
    const older = [];
    const cooldown = [];
    for (const q of uniquePool) {
      if (excludeKeys.has(q.key) || recentTailGuard.has(q.key)) {
        cooldown.push(q);
      } else if (!recentAskedKeys.includes(q.key)) {
        fresh.push(q);
      } else {
        older.push(q);
      }
    }
    older.sort((a, b) => recentAskedKeys.indexOf(a.key) - recentAskedKeys.indexOf(b.key));
    cooldown.sort((a, b) => recentAskedKeys.indexOf(a.key) - recentAskedKeys.indexOf(b.key));
    const ordered = [...shuffleArr(fresh), ...older, ...cooldown];

    const recentSlots = Array.isArray(options.initialSlots) ? options.initialSlots.slice(-2) : [];
    return ordered.map(q => placeOptionsAntiRepeat(q, recentSlots));
  }

  const drillView = $('drillview');
  const viewTabs = $('drill-view-tabs');
  const playPanel = $('drill-play-panel');
  const lbPanel = $('drill-leaderboard-panel');
  const badgesPanel = $('drill-badges-panel');
  const lbCountPill = $('drill-lb-count');
  const badgesTabCount = $('drill-badges-tab-count');
  const lbSubtitle = $('drill-lb-subtitle');
  const selfRankPill = $('drill-self-rank-pill');
  const lbRefreshBtn = $('drill-lb-refresh-btn');
  const lbPodiumEl = $('drill-lb-podium');
  const lbSelfCardEl = $('drill-lb-self-card');
  const lbListEl = $('drill-lb-list');
  const equippedCountEl = $('drill-equipped-count');
  const equippedPreviewEl = $('drill-equipped-preview');
  const badgesGridEl = $('drill-badges-grid');
  const newBadgesBanner = $('drill-new-badges-banner');
  const newBadgesList = $('drill-new-badges-list');
  const openBadgesBtn = $('drill-open-badges-btn');

  const setupCard = $('drill-setup-card');
  const modeGroup = $('drill-mode-group');
  const topicChips = $('drill-topic-chips');
  const bestBadge = $('drill-best-badge');
  const startBtn = $('drill-start-btn');
  const hudEl = $('drill-hud');
  const timerValEl = $('drill-timer-val');
  const timerTrackEl = $('drill-timer-track');
  const timerBarEl = $('drill-timer-bar');
  const scoreValEl = $('drill-score-val');
  const streakValEl = $('drill-streak-val');
  const accValEl = $('drill-acc-val');
  const endBtn = $('drill-end-btn');
  const stageEl = $('drill-stage');
  const qCatEl = $('drill-q-cat');
  const qDiffEl = $('drill-q-diff');
  const qNumEl = $('drill-q-num');
  const qPromptEl = $('drill-q-prompt');
  const optionsGrid = $('drill-options-grid');
  const feedbackEl = $('drill-feedback');
  const feedbackVerdict = $('drill-feedback-verdict');
  const feedbackWhy = $('drill-feedback-why');
  const nextBtn = $('drill-next-btn');
  const summaryEl = $('drill-summary');
  const summaryTitle = $('drill-summary-title');
  const summarySub = $('drill-summary-sub');
  const summaryStats = $('drill-summary-stats');
  const missedSection = $('drill-missed-section');
  const missedList = $('drill-missed-list');
  const restartBtn = $('drill-restart-btn');

  let activeDrillView = 'play'; // 'play' | 'leaderboard' | 'badges'
  let drillMode = 'sprint'; // 'sprint' | 'practice'
  let drillTopic = 'mixed';

  function makeEmptyDrillStats(ownerUserId = null) {
    return {
      ownerUserId: ownerUserId ? String(ownerUserId) : null,
      bestScore: 0,
      bestStreak: 0,
      bestAccuracy: 0,
      totalRuns: 0,
      totalCorrect: 0,
      badges: [],
      equippedBadges: [],
      updatedAt: null,
    };
  }

  function loadStoredDrillStats() {
    let legacyBest = 0;
    try { legacyBest = Math.max(0, Number(localStorage.getItem(DRILL_BEST_KEY) || 0) || 0); } catch { }
    let parsed = {};
    try {
      const raw = localStorage.getItem(DRILL_STATS_KEY);
      if (raw) parsed = JSON.parse(raw) || {};
    } catch { }
    const badges = Array.isArray(parsed.badges) ? parsed.badges.filter(id => DRILL_BADGE_MAP.has(id)) : [];
    const unlockedSet = new Set(badges);
    const equipped = Array.isArray(parsed.equippedBadges)
      ? parsed.equippedBadges.filter(id => unlockedSet.has(id)).slice(0, 3)
      : badges.slice(0, 3);
    return {
      ownerUserId: typeof parsed.ownerUserId === 'string' && parsed.ownerUserId.trim() ? parsed.ownerUserId.trim() : null,
      bestScore: Math.max(legacyBest, Math.floor(Number(parsed.bestScore) || 0)),
      bestStreak: Math.max(0, Math.floor(Number(parsed.bestStreak) || 0)),
      bestAccuracy: Math.max(0, Math.min(100, Math.floor(Number(parsed.bestAccuracy) || 0))),
      totalRuns: Math.max(0, Math.floor(Number(parsed.totalRuns) || 0)),
      totalCorrect: Math.max(0, Math.floor(Number(parsed.totalCorrect) || 0)),
      badges,
      equippedBadges: equipped,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
    };
  }

  let drillStats = loadStoredDrillStats();
  let personalBest = drillStats.bestScore;
  let leaderboardEntries = [];
  let leaderboardLoaded = false;

  function persistDrillStats({ syncCloud = true } = {}) {
    const activeUid = String(globalThis.JPAuth?.getState?.()?.user?.id || '').trim() || drillStats.ownerUserId || null;
    if (activeUid) drillStats.ownerUserId = activeUid;
    personalBest = drillStats.bestScore;
    try { localStorage.setItem(DRILL_BEST_KEY, String(personalBest)); } catch { }
    try { localStorage.setItem(DRILL_STATS_KEY, JSON.stringify(drillStats)); } catch { }
    if (syncCloud) {
      const { ownerUserId: _localOwner, ...cloudPayload } = drillStats;
      globalThis.JPAuth?.saveWorkspacePrefs?.({ drillStats: { ...cloudPayload, badges: [...drillStats.badges], equippedBadges: [...drillStats.equippedBadges] } }, { immediate: true });
    }
  }

  function resetDrillForUserSwitch() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    running = false;
    drillStats = makeEmptyDrillStats(null);
    personalBest = 0;
    leaderboardEntries = [];
    leaderboardLoaded = false;
    try { localStorage.removeItem(DRILL_STATS_KEY); } catch { }
    try { localStorage.removeItem(DRILL_BEST_KEY); } catch { }
    updateSetupUi();
    renderBadgesGallery();
  }

  function hydrateDrillStats(cloudStats, userId = '') {
    const effectiveUid = String(userId || globalThis.JPAuth?.getState?.()?.user?.id || '').trim() || null;
    const isDifferentUser = Boolean(
      effectiveUid &&
      (
        (drillStats.ownerUserId && drillStats.ownerUserId !== effectiveUid) ||
        (!drillStats.ownerUserId && (drillStats.bestScore > 0 || drillStats.totalRuns > 0 || (drillStats.badges && drillStats.badges.length > 0)))
      )
    );

    if (!cloudStats || typeof cloudStats !== 'object') {
      if (isDifferentUser) {
        drillStats = makeEmptyDrillStats(effectiveUid);
        persistDrillStats({ syncCloud: false });
        updateSetupUi();
        renderBadgesGallery();
      } else if (effectiveUid && !drillStats.ownerUserId) {
        drillStats.ownerUserId = effectiveUid;
        persistDrillStats({ syncCloud: false });
      }
      return;
    }

    const prev = isDifferentUser ? makeEmptyDrillStats(effectiveUid) : drillStats;
    const mergedBadges = Array.from(new Set([
      ...(prev.badges || []),
      ...(Array.isArray(cloudStats.badges) ? cloudStats.badges.filter(id => DRILL_BADGE_MAP.has(id)) : []),
    ]));
    const unlockedSet = new Set(mergedBadges);
    const rawEq = Array.isArray(cloudStats.equippedBadges)
      ? cloudStats.equippedBadges
      : (prev.equippedBadges || []);
    const equipped = [];
    for (const b of rawEq) {
      if (unlockedSet.has(b) && !equipped.includes(b)) {
        equipped.push(b);
        if (equipped.length >= 3) break;
      }
    }
    drillStats = {
      ownerUserId: effectiveUid || prev.ownerUserId || null,
      bestScore: Math.max(prev.bestScore, Math.floor(Number(cloudStats.bestScore) || 0)),
      bestStreak: Math.max(prev.bestStreak, Math.floor(Number(cloudStats.bestStreak) || 0)),
      bestAccuracy: Math.max(prev.bestAccuracy, Math.min(100, Math.floor(Number(cloudStats.bestAccuracy) || 0))),
      totalRuns: Math.max(prev.totalRuns, Math.floor(Number(cloudStats.totalRuns) || 0)),
      totalCorrect: Math.max(prev.totalCorrect, Math.floor(Number(cloudStats.totalCorrect) || 0)),
      badges: mergedBadges,
      equippedBadges: equipped.length ? equipped : mergedBadges.slice(0, 3),
      updatedAt: cloudStats.updatedAt || prev.updatedAt || null,
    };
    persistDrillStats({ syncCloud: false });
    updateSetupUi();
    renderBadgesGallery();
  }

  let running = false;
  let deck = [];
  let qIndex = 0;
  let answeredCurrent = false;
  let score = 0;
  let streak = 0;
  let bestStreak = 0;
  let correctCount = 0;
  let totalAnswered = 0;
  let topicCorrectCounts = {};
  let missedItems = [];
  let secondsLeft = 60;
  let timerId = null;

  function switchDrillView(view) {
    const clean = ['play', 'leaderboard', 'badges'].includes(view) ? view : 'play';
    activeDrillView = clean;
    if (playPanel) playPanel.hidden = clean !== 'play';
    if (lbPanel) lbPanel.hidden = clean !== 'leaderboard';
    if (badgesPanel) badgesPanel.hidden = clean !== 'badges';
    viewTabs?.querySelectorAll?.('[data-drill-view]')?.forEach(tab => {
      const on = tab.dataset?.drillView === clean;
      tab.classList?.toggle?.('active', on);
      tab.setAttribute?.('aria-selected', on ? 'true' : 'false');
    });
    if (clean === 'leaderboard') {
      loadLeaderboard({ silent: false });
    } else if (clean === 'badges') {
      renderBadgesGallery();
    }
  }

  function renderMiniFlexIcons(badgeIds, sizeClass = 'is-sm') {
    const ids = (Array.isArray(badgeIds) ? badgeIds : []).filter(id => DRILL_BADGE_MAP.has(id)).slice(0, 3);
    if (!ids.length) return '';
    return ids.map(id => {
      const b = DRILL_BADGE_MAP.get(id);
      return `<span class="drill-flex-icon ${sizeClass}" title="${escapeHtml(b.title)} (${escapeHtml(b.rarity)}) - ${escapeHtml(b.requirement)}"><img src="${escapeHtml(b.icon)}" alt="${escapeHtml(b.title)}" loading="lazy"></span>`;
    }).join('');
  }

  function renderBadgesGallery() {
    const unlockedSet = new Set(drillStats.badges || []);
    const equippedSet = new Set(drillStats.equippedBadges || []);
    if (badgesTabCount) badgesTabCount.textContent = `${unlockedSet.size} / ${DRILL_BADGE_CATALOG.length}`;
    if (equippedCountEl) equippedCountEl.textContent = `Flexing ${equippedSet.size} / 3`;
    if (equippedPreviewEl) {
      if (equippedSet.size === 0) {
        equippedPreviewEl.innerHTML = '<span class="drill-equipped-empty">Unlock &amp; click Flex on up to 3 badges</span>';
      } else {
        equippedPreviewEl.innerHTML = renderMiniFlexIcons(drillStats.equippedBadges, 'is-md');
      }
    }
    if (!badgesGridEl) return;
    badgesGridEl.innerHTML = DRILL_BADGE_CATALOG.map(b => {
      const isUnlocked = unlockedSet.has(b.id);
      const isEquipped = equippedSet.has(b.id);
      const actionHtml = isUnlocked
        ? `<button class="btn btn-sm ${isEquipped ? 'btn-primary' : 'btn-ghost'} drill-badge-flex-btn" type="button" data-equip-badge="${escapeHtml(b.id)}" aria-pressed="${isEquipped ? 'true' : 'false'}">${isEquipped ? 'Flexing Publicly' : 'Flex Badge'}</button>`
        : '<span class="drill-badge-locked-tag">Locked</span>';
      return `
        <article class="drill-badge-card ${isUnlocked ? 'is-unlocked' : 'is-locked'}${isEquipped ? ' is-equipped' : ''}" role="listitem">
          <div class="drill-badge-art-wrap">
            <span class="drill-badge-art-frame">
              <img class="drill-badge-art" src="${escapeHtml(b.icon)}" alt="${escapeHtml(b.title)}" width="78" height="78" loading="lazy">
            </span>
            <span class="drill-badge-rarity is-${escapeHtml(b.rarity.toLowerCase())}">${escapeHtml(b.rarity)}</span>
          </div>
          <div class="drill-badge-info">
            <strong class="drill-badge-title">${escapeHtml(b.title)}</strong>
            <p class="drill-badge-req">${escapeHtml(b.requirement)}</p>
          </div>
          <div class="drill-badge-foot">${actionHtml}</div>
        </article>`;
    }).join('');
  }

  function toggleEquipBadge(badgeId) {
    if (!DRILL_BADGE_MAP.has(badgeId)) return false;
    if (!drillStats.badges.includes(badgeId)) return false;
    const eq = [...(drillStats.equippedBadges || [])];
    const idx = eq.indexOf(badgeId);
    if (idx >= 0) {
      eq.splice(idx, 1);
    } else {
      if (eq.length >= 3) eq.shift();
      eq.push(badgeId);
    }
    drillStats.equippedBadges = eq;
    drillStats.updatedAt = new Date().toISOString();
    persistDrillStats({ syncCloud: true });
    renderBadgesGallery();
    globalThis.JPAuth?.renderProfileView?.();
    if (leaderboardLoaded) setTimeout(() => loadLeaderboard({ silent: true }), 650);
    return true;
  }

  function renderAvatarBadgeMarkup(avatarKey, publicName) {
    const cleanName = String(publicName || 'Agent').trim();
    const parts = cleanName.split(/\s+/).filter(Boolean);
    const initials = (parts.length >= 2 ? parts[0][0] + parts[parts.length - 1][0] : cleanName.slice(0, 2)).toUpperCase() || 'AG';
    const catalog = globalThis.JPAuth?.AVATAR_CATALOG;
    const keyClean = String(avatarKey || '').trim().toLowerCase();
    const isKnownAvatar = Array.isArray(catalog)
      ? catalog.some(item => item.key === keyClean)
      : /^[a-z0-9-]{2,32}$/.test(keyClean);
    if (keyClean && isKnownAvatar) {
      return `<span class="drill-lb-avatar has-img" data-initials="${escapeHtml(initials)}"><img src="assets/avatars/${escapeHtml(keyClean)}.png" alt="${escapeHtml(cleanName)}" loading="lazy"></span>`;
    }
    return `<span class="drill-lb-avatar">${escapeHtml(initials)}</span>`;
  }

  function getDrillTier(bestScore) {
    const pts = Math.max(0, Number(bestScore) || 0);
    if (pts >= 180) return { label: 'Legend', key: 'legend' };
    if (pts >= 140) return { label: 'Platinum', key: 'platinum' };
    if (pts >= 100) return { label: 'Gold', key: 'gold' };
    if (pts >= 60) return { label: 'Silver', key: 'silver' };
    if (pts > 0) return { label: 'Bronze', key: 'bronze' };
    return { label: 'Starter', key: 'starter' };
  }

  function renderTierCrownSvg(tier) {
    return `<span class="drill-lb-crown is-${escapeHtml(tier.key)}" title="${escapeHtml(tier.label)} Tier" aria-label="${escapeHtml(tier.label)} Tier"><svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M3.5 18.5h17a1 1 0 0 0 1-1v-1.2H2.5v1.2a1 1 0 0 0 1 1zm-.9-3.7h18.8l1.2-8.2a.75.75 0 0 0-1.22-.67l-4.2 3.35-4.53-5.2a.85.85 0 0 0-1.3 0l-4.53 5.2-4.2-3.35a.75.75 0 0 0-1.22.67l1.2 8.2z"/></svg></span>`;
  }

  function renderLeaderboardData(data) {
    const rows = Array.isArray(data?.leaderboard) ? data.leaderboard : [];
    leaderboardEntries = rows;
    leaderboardLoaded = true;
    if (lbCountPill) lbCountPill.textContent = String(rows.length);

    if (selfRankPill) {
      if (data?.selfRank) {
        selfRankPill.textContent = `Your Rank: #${data.selfRank}`;
        selfRankPill.hidden = false;
      } else {
        selfRankPill.hidden = true;
      }
    }

    const signedIn = Boolean(globalThis.JPAuth?.isAuthenticated?.());
    if (lbSubtitle) {
      lbSubtitle.textContent = signedIn
        ? 'Live rankings, tiers, and flexed achievement badges across all active agents.'
        : 'Public live rankings across all agents. Sign in to claim your rank and flex your custom achievement icons.';
    }

    if (lbPodiumEl) {
      const top3 = rows.slice(0, 3);
      lbPodiumEl.hidden = top3.length === 0;
      if (lbPodiumEl.dataset) lbPodiumEl.dataset.count = String(top3.length);
      lbPodiumEl.setAttribute?.('data-count', String(top3.length));
      // Ascending staircase left-to-right: 3rd -> 2nd -> 1st (or 2nd -> 1st)
      const podiumOrder = top3.length === 3
        ? [top3[2], top3[1], top3[0]]
        : (top3.length === 2 ? [top3[1], top3[0]] : top3);
      lbPodiumEl.innerHTML = podiumOrder.map(p => {
        const flexHtml = renderMiniFlexIcons(p.equippedBadges?.length ? p.equippedBadges : p.badges, 'is-sm');
        const clickable = Boolean(p.id && signedIn);
        return `
          <div class="drill-podium-col is-rank-${p.rank}${p.isSelf ? ' is-self' : ''}" ${clickable ? `data-lb-member="${escapeHtml(p.id)}" role="button" tabindex="0"` : ''}>
            <div class="drill-podium-head">
              ${renderAvatarBadgeMarkup(p.avatarKey, p.publicName)}
              <strong class="drill-podium-name">${escapeHtml(p.publicName)}${p.isSelf ? ' <span class="drill-you-tag">You</span>' : ''}</strong>
              <span class="drill-podium-pts">${Number(p.bestScore || 0)} points</span>
            </div>
            <div class="drill-podium-pillar">
              <span class="drill-podium-num">${p.rank}</span>
              ${flexHtml ? `<div class="drill-podium-flex" aria-label="Flexed badges">${flexHtml}</div>` : ''}
            </div>
          </div>`;
      }).join('');
    }

    if (lbSelfCardEl) {
      const selfRow = rows.find(r => r.isSelf) || null;
      const authUser = globalThis.JPAuth?.getState?.()?.user || null;
      const showCard = Boolean(selfRow || signedIn || drillStats.bestScore > 0 || drillStats.badges.length > 0);
      lbSelfCardEl.hidden = !showCard;
      if (showCard) {
        const selfName = selfRow?.publicName || authUser?.publicName || authUser?.nickname || authUser?.displayName || 'You';
        const selfAvatar = selfRow?.avatarKey ?? authUser?.avatarKey ?? null;
        const selfPts = selfRow ? Number(selfRow.bestScore || 0) : Number(drillStats.bestScore || 0);
        const selfTier = getDrillTier(selfPts);
        const selfPos = selfRow ? `#${selfRow.rank}` : (signedIn ? 'Unranked' : 'Local');
        const selfFlexIds = selfRow
          ? (selfRow.equippedBadges?.length ? selfRow.equippedBadges : selfRow.badges)
          : (drillStats.equippedBadges?.length ? drillStats.equippedBadges : drillStats.badges);
        const selfFlexHtml = renderMiniFlexIcons(selfFlexIds, 'is-sm');
        lbSelfCardEl.innerHTML = `
          <div class="drill-self-user">
            ${renderAvatarBadgeMarkup(selfAvatar, selfName)}
            <strong class="drill-self-name">${escapeHtml(selfName)}</strong>
          </div>
          <div class="drill-self-metrics">
            <div class="drill-self-metric">
              <span>Points:</span>
              <strong>${selfPts}</strong>
            </div>
            <div class="drill-self-metric">
              <span>Level:</span>
              <strong>${escapeHtml(selfTier.label)}</strong>
            </div>
            <div class="drill-self-metric">
              <span>Position:</span>
              <strong>${escapeHtml(selfPos)}</strong>
            </div>
          </div>
          <button class="drill-self-flex-btn" type="button" data-lb-open-badges="1" title="Manage your flexed achievement badges">
            ${selfFlexHtml ? `<span class="drill-self-flex-icons">${selfFlexHtml}</span>` : '<span class="drill-self-flex-cta">Flex Badges</span>'}
          </button>`;
      }
    }

    if (!lbListEl) return;
    if (!rows.length) {
      lbListEl.innerHTML = '<div class="drill-lb-empty">No scores posted yet. Finish a Warmup Drill while signed in to claim Rank #1!</div>';
      return;
    }
    const listRows = rows.length > 3 ? rows.slice(3) : rows;
    lbListEl.innerHTML = listRows.map(p => {
      const flexHtml = renderMiniFlexIcons(p.equippedBadges?.length ? p.equippedBadges : p.badges, 'is-sm');
      const clickable = Boolean(p.id && signedIn);
      const agentPill = p.agentType === 'chat' ? 'Chat' : p.agentType === 'phone' ? 'Phone' : p.agentType === 'both' ? 'Chat & Phone' : '';
      const tier = getDrillTier(p.bestScore);
      const rankPad = String(p.rank).padStart(2, '0');
      return `
        <div class="drill-lb-row${p.isSelf ? ' is-self' : ''}${clickable ? ' is-clickable' : ''}" role="listitem" ${clickable ? `data-lb-member="${escapeHtml(p.id)}" tabindex="0"` : ''}>
          <span class="drill-lb-rank">${rankPad}</span>
          <div class="drill-lb-user">
            ${renderAvatarBadgeMarkup(p.avatarKey, p.publicName)}
            <div class="drill-lb-user-copy">
              <div class="drill-lb-name-line">
                <strong class="drill-lb-name">${escapeHtml(p.publicName)}</strong>
                ${p.isSelf ? '<span class="drill-you-tag">You</span>' : ''}
                ${agentPill ? `<span class="drill-lb-agent-tag">${escapeHtml(agentPill)}</span>` : ''}
              </div>
              <div class="drill-lb-subline">${Number(p.bestScore || 0)} points &middot; ${Number(p.bestStreak || 0)}x streak &middot; ${Number(p.bestAccuracy || 0)}% best</div>
            </div>
          </div>
          <div class="drill-lb-right">
            <div class="drill-lb-flex" aria-label="Flexed achievement badges">${flexHtml}</div>
            ${renderTierCrownSvg(tier)}
          </div>
        </div>`;
    }).join('');
  }

  async function loadLeaderboard({ silent = false } = {}) {
    if (!lbListEl && !lbCountPill) return null;
    const proto = globalThis.location?.protocol || '';
    if (proto !== 'http:' && proto !== 'https:') {
      // Offline / file:// preview mode: show local personal entry cleanly without failing fetch
      const localRows = drillStats.totalRuns > 0 || drillStats.bestScore > 0
        ? [{
          rank: 1,
          id: 'local',
          publicName: 'You (Local Preview)',
          avatarKey: null,
          agentType: null,
          bestScore: drillStats.bestScore,
          bestStreak: drillStats.bestStreak,
          bestAccuracy: drillStats.bestAccuracy,
          totalRuns: drillStats.totalRuns,
          totalCorrect: drillStats.totalCorrect,
          badges: drillStats.badges,
          equippedBadges: drillStats.equippedBadges,
          isSelf: true,
        }]
        : [];
      renderLeaderboardData({ leaderboard: localRows, selfRank: localRows.length ? 1 : null });
      return localRows;
    }
    if (!silent && lbListEl && !leaderboardLoaded) {
      lbListEl.innerHTML = '<div class="drill-lb-empty">Loading public leaderboard...</div>';
    }
    try {
      const apiClient = globalThis.JPApiClient;
      if (!apiClient || typeof apiClient.apiRequest !== 'function') throw new Error('API client unavailable');
      const { ok, data } = await apiClient.apiRequest('/api/auth?view=drill-leaderboard');
      if (ok && data.ok) {
        renderLeaderboardData(data);
        return data.leaderboard || [];
      }
      if (!silent && lbListEl) {
        lbListEl.innerHTML = `<div class="drill-lb-empty">${escapeHtml(data.error || 'Unable to load public leaderboard right now.')}</div>`;
      }
    } catch {
      if (!silent && lbListEl) {
        lbListEl.innerHTML = '<div class="drill-lb-empty">Unable to reach the leaderboard server right now.</div>';
      }
    }
    return null;
  }

  function evaluateRunAchievements({ runScore, runBestStreak, runAcc, runAnswered, runCorrect, runMode, runTopic, runTopicCorrect }) {
    const newlyUnlocked = [];
    const unlocked = new Set(drillStats.badges || []);
    const award = id => {
      if (DRILL_BADGE_MAP.has(id) && !unlocked.has(id)) {
        unlocked.add(id);
        newlyUnlocked.push(id);
      }
    };

    if (runAnswered >= 1) award('first-spark');
    if (runMode === 'sprint' && runScore >= 80) award('sprint-ace');
    if (runBestStreak >= 5) award('hot-streak');
    if (runAnswered >= 5 && runAcc === 100) award('flawless-run');
    if ((runTopic === 'scenarios' && runScore >= 60) || (runTopicCorrect.scenarios || 0) >= 5) award('policy-pro');
    if ((runTopicCorrect.states || 0) >= 5) award('state-navigator');
    if ((runTopicCorrect.addresses || 0) >= 5) award('address-whisperer');
    if (drillStats.bestScore >= 150 || drillStats.totalCorrect >= 50) award('century-club');

    if (newlyUnlocked.length) {
      drillStats.badges = Array.from(unlocked);
      const eq = [...(drillStats.equippedBadges || [])];
      for (const id of newlyUnlocked) {
        if (eq.length < 3 && !eq.includes(id)) eq.push(id);
      }
      drillStats.equippedBadges = eq;
    }
    return newlyUnlocked;
  }

  function updateSetupUi() {
    if (bestBadge) bestBadge.textContent = `Personal Best: ${personalBest} pts`;
    if (startBtn) startBtn.textContent = drillMode === 'sprint' ? 'Start 60s Sprint' : 'Start Untimed Practice';
    modeGroup?.querySelectorAll?.('[data-drill-mode]')?.forEach(btn => {
      const on = btn.dataset?.drillMode === drillMode;
      btn.classList?.toggle?.('active', on);
      btn.setAttribute?.('aria-pressed', on ? 'true' : 'false');
    });
    topicChips?.querySelectorAll?.('[data-drill-topic]')?.forEach(btn => {
      const on = btn.dataset?.drillTopic === drillTopic;
      btn.classList?.toggle?.('active', on);
      btn.setAttribute?.('aria-pressed', on ? 'true' : 'false');
    });
  }

  function stopDrillTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function updateHud() {
    if (timerValEl) timerValEl.textContent = drillMode === 'sprint' ? `${secondsLeft}s` : 'Untimed';
    if (timerTrackEl) timerTrackEl.hidden = drillMode !== 'sprint';
    if (timerBarEl && timerBarEl.style) {
      const pct = Math.max(0, Math.min(100, Math.round((secondsLeft / 60) * 100)));
      timerBarEl.style.width = `${pct}%`;
      timerBarEl.classList?.toggle?.('is-urgent', secondsLeft <= 10);
    }
    if (scoreValEl) scoreValEl.textContent = String(score);
    if (streakValEl) streakValEl.textContent = `${streak}x`;
    if (accValEl) {
      const acc = totalAnswered ? Math.round((correctCount / totalAnswered) * 100) : 0;
      accValEl.textContent = `${acc}%`;
    }
  }

  function renderCurrentQuestion() {
    if (qIndex >= deck.length) {
      deck = deck.concat(generateDrillDeck(drillTopic, {
        excludeKeys: askedKeysThisRun,
        initialSlots: deck.slice(-2).map(item => item.correctIdx),
      }));
    }
    const q = deck[qIndex];
    recordQuestionExposure(q);
    answeredCurrent = false;
    if (qCatEl) qCatEl.textContent = q.categoryLabel;
    if (qDiffEl) {
      qDiffEl.textContent = q.difficulty;
      qDiffEl.classList?.toggle?.('is-hard', q.difficulty === 'Hard');
    }
    if (qNumEl) qNumEl.textContent = `Question ${qIndex + 1}`;
    if (qPromptEl) qPromptEl.textContent = q.prompt;
    if (feedbackEl) feedbackEl.hidden = true;

    if (optionsGrid && typeof document.createElement === 'function') {
      optionsGrid.replaceChildren?.();
      q.options.forEach((optText, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'drill-option-btn';
        btn.dataset.optIdx = String(idx);
        btn.innerHTML = `<span class="drill-opt-key" aria-hidden="true">${idx + 1}</span><span class="drill-opt-text">${escapeHtml(optText)}</span>`;
        btn.addEventListener('click', () => submitAnswer(idx));
        optionsGrid.appendChild(btn);
      });
    }
    updateHud();
  }

  function submitAnswer(chosenIdx) {
    if (!running || answeredCurrent) return;
    const q = deck[qIndex];
    if (!q) return;
    answeredCurrent = true;
    totalAnswered += 1;
    const isCorrect = chosenIdx === q.correctIdx;

    if (isCorrect) {
      correctCount += 1;
      streak += 1;
      if (streak > bestStreak) bestStreak = streak;
      topicCorrectCounts[q.topic] = (topicCorrectCounts[q.topic] || 0) + 1;
      const bonus = q.difficulty === 'Hard' ? 15 : 10;
      const streakBonus = Math.min(15, (streak - 1) * 5);
      score += bonus + streakBonus;
    } else {
      streak = 0;
      missedItems.push({
        prompt: q.prompt,
        chosen: q.options[chosenIdx] || '',
        correct: q.correct,
        why: q.why,
      });
    }

    optionsGrid?.querySelectorAll?.('.drill-option-btn')?.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === q.correctIdx) btn.classList?.add?.('is-correct');
      else if (idx === chosenIdx && !isCorrect) btn.classList?.add?.('is-wrong');
    });

    if (feedbackEl) {
      feedbackEl.hidden = false;
      feedbackEl.classList?.toggle?.('is-correct', isCorrect);
      feedbackEl.classList?.toggle?.('is-wrong', !isCorrect);
    }
    if (feedbackVerdict) {
      feedbackVerdict.textContent = isCorrect
        ? (streak >= 3 ? `Correct! ${streak}x streak!` : 'Correct!')
        : 'Not quite - review the policy takeaway';
    }
    if (feedbackWhy) feedbackWhy.textContent = q.why;
    updateHud();
  }

  function nextQuestion() {
    if (!running) return;
    qIndex += 1;
    renderCurrentQuestion();
  }

  function finishDrill() {
    stopDrillTimer();
    running = false;
    const acc = totalAnswered ? Math.round((correctCount / totalAnswered) * 100) : 0;
    const beatBest = score > personalBest;
    let newlyUnlocked = [];

    if (totalAnswered > 0) {
      drillStats.bestScore = Math.max(drillStats.bestScore, score);
      drillStats.bestStreak = Math.max(drillStats.bestStreak, bestStreak);
      drillStats.bestAccuracy = Math.max(drillStats.bestAccuracy, acc);
      drillStats.totalRuns += 1;
      drillStats.totalCorrect += correctCount;
      drillStats.updatedAt = new Date().toISOString();
      newlyUnlocked = evaluateRunAchievements({
        runScore: score,
        runBestStreak: bestStreak,
        runAcc: acc,
        runAnswered: totalAnswered,
        runCorrect: correctCount,
        runMode: drillMode,
        runTopic: drillTopic,
        runTopicCorrect: topicCorrectCounts,
      });
      persistDrillStats({ syncCloud: true });
      setTimeout(() => loadLeaderboard({ silent: true }), 700);
    }

    updateSetupUi();
    renderBadgesGallery();

    if (hudEl) hudEl.hidden = true;
    if (stageEl) stageEl.hidden = true;
    if (setupCard) setupCard.hidden = false;
    if (summaryEl) summaryEl.hidden = false;

    if (summaryTitle) {
      summaryTitle.textContent = beatBest && score > 0 ? 'New Personal Best!' : 'Warmup Complete';
    }
    if (summarySub) {
      summarySub.textContent = totalAnswered === 0
        ? 'No questions answered in this run. Pick a focus topic and jump right back in.'
        : (missedItems.length === 0
          ? 'Clean sweep! Zero missed questions on this run.'
          : `You missed ${missedItems.length} ${missedItems.length === 1 ? 'question' : 'questions'}. Review the takeaways below before your next call.`);
    }
    if (summaryStats) {
      summaryStats.innerHTML = `
        <div class="drill-stat-box"><span>Score</span><strong>${score} pts</strong></div>
        <div class="drill-stat-box"><span>Correct</span><strong>${correctCount} / ${totalAnswered}</strong></div>
        <div class="drill-stat-box"><span>Accuracy</span><strong>${acc}%</strong></div>
        <div class="drill-stat-box"><span>Best Streak</span><strong>${bestStreak}x</strong></div>`;
    }
    if (newBadgesBanner && newBadgesList) {
      newBadgesBanner.hidden = newlyUnlocked.length === 0;
      newBadgesList.innerHTML = newlyUnlocked.map(id => {
        const b = DRILL_BADGE_MAP.get(id);
        return b ? `
          <div class="drill-new-badge-chip">
            <img src="${escapeHtml(b.icon)}" alt="${escapeHtml(b.title)}" width="36" height="36">
            <div>
              <strong>${escapeHtml(b.title)}</strong>
              <span>${escapeHtml(b.rarity)}</span>
            </div>
          </div>` : '';
      }).join('');
    }
    if (missedSection && missedList) {
      missedSection.hidden = missedItems.length === 0;
      missedList.innerHTML = missedItems.map(item => `
        <div class="drill-missed-card">
          <p class="drill-missed-q">${escapeHtml(item.prompt)}</p>
          <div class="drill-missed-ans"><strong>Correct:</strong> ${escapeHtml(item.correct)}</div>
          <p class="drill-missed-why">${escapeHtml(item.why)}</p>
        </div>`).join('');
    }
  }

  function startDrill(customTopic, customMode) {
    if (customTopic) drillTopic = customTopic;
    if (customMode) drillMode = customMode;
    switchDrillView('play');
    stopDrillTimer();
    running = true;
    askedKeysThisRun = new Set();
    deck = generateDrillDeck(drillTopic);
    qIndex = 0;
    answeredCurrent = false;
    score = 0;
    streak = 0;
    bestStreak = 0;
    correctCount = 0;
    totalAnswered = 0;
    topicCorrectCounts = {};
    missedItems = [];
    secondsLeft = 60;

    updateSetupUi();
    if (setupCard) setupCard.hidden = true;
    if (summaryEl) summaryEl.hidden = true;
    if (hudEl) hudEl.hidden = false;
    if (stageEl) stageEl.hidden = false;

    renderCurrentQuestion();
    if (drillMode === 'sprint' && typeof setInterval === 'function') {
      timerId = setInterval(() => {
        secondsLeft -= 1;
        updateHud();
        if (secondsLeft <= 0) finishDrill();
      }, 1000);
    }
  }

  viewTabs?.addEventListener('click', e => {
    const tab = e.target?.closest?.('[data-drill-view]');
    if (!tab) return;
    switchDrillView(tab.dataset?.drillView || 'play');
  });

  openBadgesBtn?.addEventListener('click', () => switchDrillView('badges'));
  lbRefreshBtn?.addEventListener('click', () => loadLeaderboard({ silent: false }));

  badgesGridEl?.addEventListener('click', e => {
    const btn = e.target?.closest?.('[data-equip-badge]');
    if (!btn) return;
    toggleEquipBadge(btn.dataset?.equipBadge || '');
  });

  const openLeaderboardMember = target => {
    const memberId = target?.dataset?.lbMember;
    if (!memberId || memberId === 'local' || !globalThis.JPAuth?.isAuthenticated?.()) return;
    if (typeof globalThis.JPAuth?.openTeammateProfile === 'function') {
      globalThis.JPAuth.openTeammateProfile(memberId);
      return;
    }
    globalThis.JPAuth?.setMemberProfileUserId?.(memberId);
    globalThis.JPWorkspaceRouter?.routeTo?.(
      globalThis.JPWorkspaceRouter?.getCurrentDesk?.() || 'phone',
      'member-profile'
    );
  };
  const handleLeaderboardMemberClick = e => {
    const target = e.target?.closest?.('[data-lb-member]');
    if (!target) return;
    openLeaderboardMember(target);
  };
  const handleLeaderboardMemberKeydown = e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target?.closest?.('[data-lb-member]');
    if (!target) return;
    e.preventDefault();
    openLeaderboardMember(target);
  };
  lbPodiumEl?.addEventListener('click', handleLeaderboardMemberClick);
  lbListEl?.addEventListener('click', handleLeaderboardMemberClick);
  lbPodiumEl?.addEventListener('keydown', handleLeaderboardMemberKeydown);
  lbListEl?.addEventListener('keydown', handleLeaderboardMemberKeydown);
  lbSelfCardEl?.addEventListener('click', e => {
    if (e.target?.closest?.('[data-lb-open-badges]')) {
      switchDrillView('badges');
    }
  });

  modeGroup?.addEventListener('click', e => {
    const btn = e.target?.closest?.('[data-drill-mode]');
    if (!btn) return;
    drillMode = btn.dataset?.drillMode === 'practice' ? 'practice' : 'sprint';
    updateSetupUi();
  });

  topicChips?.addEventListener('click', e => {
    const btn = e.target?.closest?.('[data-drill-topic]');
    if (!btn) return;
    drillTopic = btn.dataset?.drillTopic || 'mixed';
    updateSetupUi();
  });

  startBtn?.addEventListener('click', () => startDrill());
  restartBtn?.addEventListener('click', () => startDrill());
  endBtn?.addEventListener('click', finishDrill);
  nextBtn?.addEventListener('click', nextQuestion);

  // Keyboard shortcuts 1-4 to pick answer and Enter to advance while drill is active
  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('keydown', e => {
      if (!running || !drillView || drillView.hidden || activeDrillView !== 'play') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!answeredCurrent && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        submitAnswer(Number(e.key) - 1);
      } else if (answeredCurrent && e.key === 'Enter') {
        e.preventDefault();
        nextQuestion();
      }
    });
  }

  updateSetupUi();
  renderBadgesGallery();

  globalThis.JPAgentDrill = {
    BADGE_CATALOG: DRILL_BADGE_CATALOG,
    HARD_SCENARIO_BANK,
    TRICKY_ADDRESS_CHALLENGES,
    NATO_CONFUSABLES,
    generateDrillDeck,
    start: startDrill,
    answer: submitAnswer,
    next: nextQuestion,
    finish: finishDrill,
    switchView: switchDrillView,
    toggleEquipBadge,
    hydrateStats: hydrateDrillStats,
    resetForUserSwitch: resetDrillForUserSwitch,
    loadLeaderboard,
    renderLeaderboardData,
    getStats() {
      return { ...drillStats, badges: [...drillStats.badges], equippedBadges: [...drillStats.equippedBadges] };
    },
    getState() {
      return {
        activeDrillView,
        running,
        drillMode,
        drillTopic,
        score,
        streak,
        bestStreak,
        correctCount,
        totalAnswered,
        secondsLeft,
        currentQuestion: deck[qIndex] || null,
        missedCount: missedItems.length,
        personalBest,
        drillStats: { ...drillStats, badges: [...drillStats.badges], equippedBadges: [...drillStats.equippedBadges] },
        leaderboardCount: leaderboardEntries.length,
      };
    },
  };

  // Replay any deferred cloud drill hydration queued while agent-drill.js was unloaded
  const pendingHydration = globalThis.__jpPendingDrillHydration;
  if (pendingHydration && typeof pendingHydration === 'object') {
    globalThis.__jpPendingDrillHydration = null;
    try {
      globalThis.JPAgentDrill.hydrateStats(pendingHydration.stats ?? null, pendingHydration.userId || '');
    } catch { }
  }
})();
