(function (root, factory) {
  'use strict';
  const data = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = data;
  root.JPChatPlaybooksPrototypeData = data;
})(globalThis, function () {
  'use strict';

  const step = (id, title, text, branch) => ({ id, title, text, branch });
  const replies = {
    verified: step('verified', 'Verified Handoff', 'Thank you for verifying your information. How may I assist you?'),
    hold: step('hold', 'Hold / Checking Account', 'May I have a moment to review your account?'),
    afk: step('afk', 'AFK Check-in', 'I have not heard from you in a while, are you still there?'),
    anything: step('anything', 'Anything Else', 'Is there anything else I can help you with today?'),
    care: step('care', 'Customer Care #', 'If you have any additional questions, please contact our customer care team at [Brand Phone].'),
    closing: step('closing', 'Brand Closing', 'Thank you for contacting [Brand Name]. Have a great day.')
  };
  const opening = step('opening', 'Opening & Verification',
    'Thank you for contacting [Brand Name]. My name is [Agent Name]. This chat may be retained for our records. For your security, please verify your email address, full name, cell phone number, and the last four digits of your Social Security number.', 'verification');
  const handoff = step('verified', 'Verified Handoff', replies.verified.text);
  const care = step('care', 'Customer Care Info', replies.care.text);
  const wrap = step('anything', 'Wrap-Up Check', replies.anything.text);
  const auth = step('authorization', 'Payment Authorization Disclosure',
    'You, [Customer Name], have agreed to make a payment to [Brand Name] in the amount of $[Amount] on [Debit Date] via your [Authorization Account]. You are authorizing this transaction on [Auth Date]. Do you agree to this payment? (Say yes.)');

  const workflows = [
    {
      id: 'principal-payment', title: 'Principal / Additional Payment', shortTitle: 'Principal Payment',
      aliases: ['principal', 'principal payment', 'additional payment', 'pay towards principal', 'pay toward principal', 'extra payment'],
      steps: [opening, handoff,
        step('amount', 'Clarify Amount', 'Sure, how much would you like to pay towards the principal?'),
        step('timing', 'Clarify Timing', 'When would you like to schedule the payment? Would you like to schedule it as soon as possible, or together with your upcoming payment?', 'timing'),
        step('account', 'Confirm Account', 'Are we going to use your [Payment Account]?', 'method'),
        auth, care, wrap, replies.closing]
    },
    {
      id: 'pay-in-full', title: 'Pay in Full / Pay Off', shortTitle: 'Pay in Full',
      aliases: ['pay in full', 'pay off', 'payoff', 'pif', 'pay off my loan', 'payoff quote'],
      steps: [opening, handoff,
        step('quote', 'Share Payoff Quote', 'The payoff quote for [Debit Date] is $[Amount]. Would you like to proceed with that amount?'),
        step('account', 'Confirm Account', 'Are we going to use your [Payment Account]?', 'method'),
        auth, care, replies.closing]
    },
    {
      id: 'defer-skip-payment', title: 'Defer / Skip Next Payment', shortTitle: 'Defer / Skip',
      aliases: ['need to defer', 'defer', 'defer payment', 'skip payment', 'skip next payment', 'skip my next payment', 'payment deferment'],
      steps: [opening, handoff,
        step('request', 'Confirm Requested Payment', 'Which scheduled payment are you requesting to skip?'),
        step('eligibility', 'Check Eligibility', 'I’ll check whether your scheduled payment is eligible for a skip and review how that would affect your payment schedule.'),
        step('next-payment', 'Confirm Revised Schedule', 'Your confirmation is required in order to process this request. Please note that your next scheduled payment is [Next Payment Date] for $[Next Payment Amount].'),
        care, replies.closing]
    },
    {
      id: 'cancel-loan', title: 'Do Not Proceed / Cancel Loan', shortTitle: 'Cancel Loan',
      aliases: ['i do not want to proceed with loan', 'do not want to proceed', 'do not proceed', 'cancel loan', 'cancel my loan', 'withdraw application', 'rescind'],
      steps: [opening, handoff,
        step('request', 'Confirm Request', 'To confirm, are you asking to cancel your loan or withdraw your application?'),
        step('status', 'Check Funding Status', 'I’ll check the status first so I can explain which steps apply to your request.'),
        step('next-steps', 'Explain Next Steps', 'Based on the current status, here are the next steps: [Cancellation Next Steps].'),
        care, replies.closing]
    },
    {
      id: 'pending-approval', title: 'Loan Status / Pending Approval', shortTitle: 'Loan Status',
      aliases: ['pending approval', 'loan status', 'application status', 'status of my application', 'loan approval', 'still pending'],
      steps: [opening, handoff,
        step('review', 'Review the Application', 'I’ll review your application and check whether anything else is needed.'),
        step('status', 'Share Current Status', 'Your application is currently [Application Status].'),
        step('next-steps', 'Explain Next Steps', 'Here’s what to expect next: [Application Next Steps].'),
        care, replies.closing]
    }
  ];

  const branches = {
    verification: [
      { id: 'full', label: 'Full Verify', text: opening.text },
      { id: 'verified', label: 'Already Verified', text: 'Thank you for contacting [Brand Name]. My name is [Agent Name]. This chat may be retained for our records. Thank you for already verifying your information.' }
    ],
    timing: [
      { id: 'asap', label: 'ASAP', text: 'I can check the earliest available date for your principal payment. Would [Debit Date] work for you?' },
      { id: 'upcoming', label: 'With Upcoming Payment', text: 'Would you like the additional principal payment scheduled on [Debit Date], together with your upcoming payment?' }
    ],
    method: [
      { id: 'bank', label: 'Bank on File', text: 'Are we going to use your [Payment Account]?' },
      { id: 'debit', label: 'Debit Card', text: 'Would you like to use your [Payment Account] for this payment?' }
    ]
  };

  const options = [
    { id: '01', file: 'option-1-clean-playbook.html', title: 'Clean Playbook', description: 'Choose a concern and copy each reply in order. Keep your place as you switch between chats.' },
    { id: '02', file: 'option-2-hybrid-bridge.html', title: 'Hybrid Bridge', description: 'Work through the conversation with an authorization disclosure and an EpicLoan note preview beside it.' },
    { id: '03', file: 'option-3-branching-universal.html', title: 'Branching & Quick Replies', description: 'Match a Five9 title, adapt a step with branch choices, and copy common replies at any point.' }
  ];

  return Object.freeze({ workflows, replies, branches, options, authorization: auth });
});
