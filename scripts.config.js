/* Canonical Phone Desk Call Scripts Registry & Shared Renderer (Zero-build UMD/CommonJS compatible) */
(function (root, factory) {
  'use strict';
  const api = factory(root);
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.JPPhoneScriptsData = api;
})(globalThis, function (root) {
  'use strict';

  const SCRIPTS = Object.freeze([
  {
    "id": "terms-conditions",
    "category": "loans",
    "ariaLabel": "Terms and Conditions",
    "badge": "Loan Terms",
    "title": "Terms &amp; Conditions",
    "pairedNoteIds": [
      "note-loan-origination"
    ],
    "noteLinks": [
      {
        "noteId": "note-loan-origination",
        "title": "Open LOAN ORIGINATION EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p><strong class=\"phone-script-var\">(Mr/Mrs Customers Last Name)</strong> I am required to verbally review the terms of your loan and it is important that I have your full attention.</p>\r\n                  <p>We will release the funds to: <span class=\"phone-script-cue\">READ</span> <strong class=\"phone-script-var\">(Bank Name)</strong>, <strong class=\"phone-script-var\">(Routing Number)</strong>, <strong class=\"phone-script-var\">(Account Number)</strong>.</p>\r\n                  <p>The amount financed is <strong class=\"phone-script-var\">($XXX)</strong>. Your regular payment is ONLY <strong class=\"phone-script-var\">($XXX)</strong>, and you will make your payments on your pay dates. The total payment if you were to pay this loan in full by your first payment date of <strong class=\"phone-script-var\">(XX/XX)</strong> is <strong class=\"phone-script-var\">($XXX)</strong>.</p>\r\n                  <p><span class=\"phone-script-cue\">(Read the individual numbers of the APR)</span> Your APR is <strong class=\"phone-script-var\">(XXX.XXX%)</strong>, and the term of the loan is <strong class=\"phone-script-var\">(XX)</strong> months. Because this is an expensive form of credit, we encourage our customers to make additional payments towards the principle and/or pay off the loan as soon as possible to save money.</p>\r\n                  <p>To make additional payments or pay your loan in full, you must give 3 business days advance notice, or your regular payment will be drafted as scheduled.</p>\r\n                  <p>Do you agree to these terms, and promise to make all of your payments on time? <span class=\"phone-script-cue\">(Wait for response)</span></p>\r\n                  <p>Once this loan is paid in full, you may qualify for higher loan amounts and reduced rates as a Returning Customer.</p>\r\n                  <p>If you ever have any concerns, we are committed to being your #1 source for a resolution! There is no quicker way to get your concerns addressed than directly through us.</p>\r\n                  <p>Do you have any questions on how this loan works?</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "top-up",
    "category": "loans",
    "ariaLabel": "Top Up Script",
    "badge": "Terms &amp; Conditions",
    "title": "Top Up Script",
    "pairedNoteIds": [
      "note-top-up-agent-portal"
    ],
    "noteLinks": [
      {
        "noteId": "note-top-up-agent-portal",
        "title": "Open TOP UP - Agent Portal EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p><strong class=\"phone-script-var\">(Mr/Mrs)</strong> I am required to verbally review the terms of your loan and it is important that I have your full attention.</p>\r\n                  <p>Today we transferred the remaining principal balance of your previous loan in the amount of <strong class=\"phone-script-var\">$(Amount)</strong>, and you were approved for additional funds in the amount of $285.00.</p>\r\n                  <p>The total amount financed is <strong class=\"phone-script-var\">$(Amount)</strong>. Your regular payment is ONLY <strong class=\"phone-script-var\">$(Amount)</strong>, and you will make your payments on your pay dates. The total payment if you were to pay this loan in full by your first payment date of 12/15/2026 is $1,508.60.</p>\r\n                  <p><span class=\"phone-script-cue\">(Read the individual numers of the APR)</span> Your APR is <strong class=\"phone-script-var\">(APR)</strong>, and the term of the loan is <strong class=\"phone-script-var\">(Terms)</strong> months. Because this is an expensive form of credit, we encourage our customers to make additional payments towards the principle and/or pay off the loan as soon as possible to save money.</p>\r\n                  <p>To make additional payments or pay your loan in full, you must give 3 business days advance notice, or your regular payment will be drafted as scheduled.</p>\r\n                  <p>It is very important that you sign your new Loan Agreement today by 7pm CST or the Loan Agreement will be null and void, and you will be responsible for the terms and conditions on the original Loan Agreement.</p>\r\n                  <p>Do you agree to these terms, and promise to make all of your payments on time? <span class=\"phone-script-cue\">(Wait for response)</span></p>\r\n                  <p>Once this loan is paid in full, you may qualify for higher loan amounts and reduced rates as a Returning Customer.</p>\r\n                  <p>Do you have any questions on how this loan works?</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "loan-transfer",
    "category": "loans",
    "ariaLabel": "Loan Transfer",
    "badge": "Loan Terms",
    "title": "Loan Transfer",
    "pairedNoteIds": [
      "note-loan-transfer"
    ],
    "noteLinks": [
      {
        "noteId": "note-loan-transfer",
        "title": "Open LOAN TRANSFER EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p><strong class=\"phone-script-var\">(Mr/Mrs Customers Last Name)</strong> I am required to verbally review the terms of your loan and it is important that I have your full attention.</p>\r\n                  <p>Today we updated your <strong class=\"phone-script-var\">(Loan Terms, Pay dates, or Banking Information)</strong> per your request. We are now issuing you a new loan for the current outstanding principal and the remaining number of payments of <strong class=\"phone-script-var\">(X)</strong> installments.</p>\r\n                  <p>The amount financed is <strong class=\"phone-script-var\">($XXX)</strong>. Your regular payment is ONLY <strong class=\"phone-script-var\">($XXX)</strong>, and you will make your payments on your pay dates. The total payment if you were to pay this loan in full by your first payment date of <strong class=\"phone-script-var\">(XX/XX)</strong> is <strong class=\"phone-script-var\">($XXX)</strong>.</p>\r\n                  <p><span class=\"phone-script-cue\">(Read the individual numbers of the APR)</span> Your APR is <strong class=\"phone-script-var\">(XXX.XXX%)</strong>, and the term of the loan is <strong class=\"phone-script-var\">(XX)</strong> months. Because this is an expensive form of credit, we encourage our customers to make additional payments towards the principle and/or pay off the loan as soon as possible to save money.</p>\r\n                  <p>To make additional payments or pay your loan in full, you must give 3 business days advance notice, or your regular payment will be drafted as scheduled.</p>\r\n                  <p>It is very important that you sign your new Loan Agreement today by 7pm CST or the Loan Agreement will be null and void, and you will be responsible for the terms and conditions on the original Loan Agreement.</p>\r\n                  <p>Do you agree to these terms, and promise to make all of your payments on time? <span class=\"phone-script-cue\">(Wait for response)</span></p>\r\n                  <p>Once this loan is paid in full, you may qualify for higher loan amounts and reduced rates as a Returning Customer.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "decision-logic",
    "category": "loans",
    "ariaLabel": "Decision Logic",
    "badge": "Bank Verification",
    "title": "Decision Logic",
    "pairedNoteIds": [],
    "noteLinks": [],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-cue\">*NOTE: First check to see if the customer has completed a Decision Logic.</span>\r\n                    <span class=\"phone-script-cue\">If a DL has not been completed, proceed below:</span>\r\n                  </div>\r\n                  <p>To verify your banking information I will be sending you an email with a confidential and secure link that will allow us to view a <strong>(Read Only)</strong> copy of your bank statement.</p>\r\n                  <p>If email is not convenient I can also send the secure link via text.</p>\r\n                  <p>Verifying your account through this secure method may allow us to expedite the loan process.</p>\r\n                  <p>Once you receive this, click on the &ldquo;Click this link to continue&rdquo; and it will take you through the process.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "three-way-bank-call",
    "category": "loans",
    "ariaLabel": "3 Way Bank Call",
    "badge": "Bank Verification",
    "title": "3 Way Bank Call",
    "pairedNoteIds": [],
    "noteLinks": [],
    "jumpLinks": [
      {
        "scriptId": "decision-logic",
        "title": "Switch to Decision Logic script if teller cannot assist",
        "label": "Decision Logic"
      }
    ],
    "helpLinks": [],
    "bodyHtml": "<div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Step 1 &middot; Prepare Customer</span>\r\n                    <p>To verify your bank account, we will need to complete a 3-Way call with your bank.</p>\r\n                    <p>Please be prepared with your Routing and Account number information to provide to the bank representative.</p>\r\n                  </div>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Step 2 &middot; &rarr; CALL BANK (When the teller is on the line)</span>\r\n                    <p>My name is <strong class=\"phone-script-var\">______</strong> with <strong class=\"phone-script-var\">(Company Name)</strong> and I have a mutual customer on the line. I am needing to verify some checking account information for <strong class=\"phone-script-var\">(Customer&rsquo;s Name)</strong>. Can you assist us with that please?</p>\r\n                    <span class=\"phone-script-cue\">&rarr; NOTE: If the teller is unable to assist, the customer will need to verify their banking information via Decision Logic.</span>\r\n                    <span class=\"phone-script-cue\">&rarr; IMPORTANT: Be sure to listen for the customer providing their account number to the teller to ensure that it has been entered correctly into Epic.</span>\r\n                  </div>",
    "checklist": {
      "ariaLabel": "Information agent will need to verify with the teller",
      "label": "Information agent will need to verify with the teller (9)",
      "items": [
        "Verify the Customer&rsquo;s Name is on the account.",
        "Checking: Verify it is an Open and Active Checking account with No ACH Restrictions.",
        "Verify that it is not a pre-paid debit account. We do not accept (Pre-Paid) accounts.",
        "Verify that the account is able to receive unlimited ACH credits and debits.",
        "Verify that the routing and account number match the EPIC banking information on file.",
        "Verify the current available balance in the account.",
        "Verify the most recent deposits, dates, and amounts. (If Direct Deposit verify what company the deposits are received from?)",
        "Verify if there are any ACH credits from any other loan companies.",
        "Verify if there are any NSF Fees from a competitor loan."
      ]
    },
    "showRestrictedStates": false
  },
  {
    "id": "pay-in-full-disclosure",
    "category": "payments",
    "ariaLabel": "ACH/Debit Pay in Full Payment Disclosure",
    "badge": "Pay in Full",
    "title": "ACH/Debit Pay in Full Payment Disclosure",
    "pairedNoteIds": [
      "note-pay-in-full"
    ],
    "noteLinks": [
      {
        "noteId": "note-pay-in-full",
        "title": "Open PAY IN FULL EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [
      {
        "scriptId": "pay-in-full-pending-disclosure",
        "title": "Switch to Pay in Full + Pending Payment Disclosure",
        "label": "+ Pending Payment"
      }
    ],
    "helpLinks": [],
    "bodyHtml": "<p>Today I am scheduling your request to pay this loan in full. You <strong class=\"phone-script-var\">(Insert Customer&rsquo;s First and Last Name)</strong> have agreed to make a payment to <strong class=\"phone-script-var\">(Insert DBA Name)</strong> in the amount of <strong class=\"phone-script-var\">(Insert Payment Amount $XXX.XX)</strong> on <strong class=\"phone-script-var\">(Insert Date Account will be Debited)</strong> via your <strong class=\"phone-script-var\">(Insert Payment Type - Bank Account, Debit Card, Cashier&rsquo;s Check or Money Order)</strong>. You are authorizing this transaction on <strong class=\"phone-script-var\">(Insert Today&rsquo;s Date MM/DD/YY)</strong>. Please say <strong class=\"phone-script-var\">(Yes)</strong> if you agree to this payment <span class=\"phone-script-cue\">(Pause - Wait for Customer Verbal Response)</span>.</p>\r\n                  <p>Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification. If you have any additional questions, please contact our customer care team at <strong class=\"phone-script-var\">(Insert DBA Customer Service Phone Number)</strong>.</p>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">If Cashier&rsquo;s Check or Money Order:</span>\r\n                    <p><strong>Offer ACH Payment Method:</strong> For your convenience, we can set up payments to be drafted out of your checking account on your pay dates. Electronic payment is the fastest and easiest method to make payments and avoid late fees and penalties. Would you like us to ACH the payments out of the checking account that we have on file?</p>\r\n                    <p><span class=\"phone-script-cue\">If Customer Does not Elect to ACH: Provide DBA specific mailing address.</span></p>\r\n                    <p><strong>Advise Customer:</strong> Please be advised that your payment must be received on or before your scheduled payment date and it may take 7-10 business days for your payment to reach the payment mailbox.</p>\r\n                  </div>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "pay-in-full-pending-disclosure",
    "category": "payments",
    "ariaLabel": "ACH/Debit Pay in Full + Pending Payment Disclosure",
    "badge": "Pay in Full + Pending",
    "title": "ACH/Debit Pay in Full + Pending Payment Disclosure",
    "pairedNoteIds": [
      "note-pay-in-full"
    ],
    "noteLinks": [
      {
        "noteId": "note-pay-in-full",
        "title": "Open PAY IN FULL EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [
      {
        "scriptId": "pay-in-full-disclosure",
        "title": "Switch to standard Pay in Full Payment Disclosure",
        "label": "Standard PIF"
      }
    ],
    "helpLinks": [],
    "bodyHtml": "<p>Today I am scheduling your request to pay this loan in full. Please be advised there is currently a pending payment in the amount of <strong class=\"phone-script-var\">(Insert Pending Payment Amount $XXX.XX)</strong>.</p>\r\n                  <p>You <strong class=\"phone-script-var\">(Insert Customer&rsquo;s First and Last Name)</strong> have agreed to make a payment to <strong class=\"phone-script-var\">(Insert DBA Name)</strong> in the amount of <strong class=\"phone-script-var\">(Insert Payment Amount $XXX.XX)</strong> on <strong class=\"phone-script-var\">(Insert Date Account will be Debited)</strong> via your <strong class=\"phone-script-var\">(Insert Payment Type - Bank Account, Debit Card, Cashier&rsquo;s Check or Money Order)</strong>. You are authorizing this transaction on <strong class=\"phone-script-var\">(Insert Today&rsquo;s Date MM/DD/YY)</strong>. Please say <strong class=\"phone-script-var\">(Yes)</strong> if you agree to this payment <span class=\"phone-script-cue\">(Pause - Wait for Customer Verbal Response)</span>.</p>\r\n                  <p>Please note that processing may take up to 3 business days. Once this payment has been posted successfully, this account will be paid in full and you will receive an email notification. If you have any additional questions, please contact our customer care team at <strong class=\"phone-script-var\">(Insert DBA Customer Service Phone Number)</strong>.</p>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">If Cashier&rsquo;s Check or Money Order:</span>\r\n                    <p><strong>Offer ACH Payment Method:</strong> For your convenience, we can set up payments to be drafted out of your checking account on your pay dates. Electronic payment is the fastest and easiest method to make payments and avoid late fees and penalties. Would you like us to ACH the payments out of the checking account that we have on file?</p>\r\n                    <p><span class=\"phone-script-cue\">If Customer Does not Elect to ACH: Provide DBA specific mailing address.</span></p>\r\n                    <p><strong>Advise Customer:</strong> Please be advised that your payment must be received on or before your scheduled payment date and it may take 7-10 business days for your payment to reach the payment mailbox.</p>\r\n                  </div>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "single-payment-disclosure",
    "category": "payments",
    "ariaLabel": "Single Payment Disclosure",
    "badge": "Take a Payment",
    "title": "Single Payment Disclosure",
    "pairedNoteIds": [
      "note-take-a-payment"
    ],
    "noteLinks": [
      {
        "noteId": "note-take-a-payment",
        "title": "Open TAKE A PAYMENT EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [
      {
        "scriptId": "pay-in-full-disclosure",
        "title": "Switch to Pay in Full Payment Disclosure",
        "label": "Pay in Full"
      }
    ],
    "helpLinks": [],
    "bodyHtml": "<p><strong>ACH/Debit Payment Disclosure:</strong> You <strong class=\"phone-script-var\">(Insert Customer&rsquo;s First and Last Name)</strong> have agreed to make a payment to <strong class=\"phone-script-var\">(Insert DBA Name)</strong> in the amount of <strong class=\"phone-script-var\">(Insert Payment Amount $XXX.XX)</strong> on <strong class=\"phone-script-var\">(Insert Date Account will be Debited)</strong> via your <strong class=\"phone-script-var\">(Insert Payment Type - Bank Account, Debit Card, Cashier&rsquo;s Check or Money Order)</strong>. You are authorizing this transaction on <strong class=\"phone-script-var\">(Insert Today&rsquo;s Date MM/DD/YY)</strong>. Please say <strong class=\"phone-script-var\">(Yes)</strong> if you agree to this payment <span class=\"phone-script-cue\">(Pause - Wait for Customer Verbal Response)</span>. If you have any additional questions, please contact our Customer Care Team at <strong class=\"phone-script-var\">(Insert DBA Customer Service Phone Number)</strong>.</p>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">If Cashier&rsquo;s Check or Money Order:</span>\r\n                    <p><strong>Offer ACH Payment Method:</strong> For your convenience, we can set up payments to be drafted out of your checking account on your pay dates. Electronic payment is the fastest and easiest method to make payments and avoid late fees and penalties. Would you like us to ACH the payments out of the checking account that we have on file?</p>\r\n                    <p><span class=\"phone-script-cue\">If Customer Does Not Elect to ACH: Provide DBA specific mailing address.</span></p>\r\n                    <p><strong>Advise Customer:</strong> Please be advised that your payment must be received on or before your scheduled payment date and it may take 7-10 business days for your payment to reach the payment mailbox.</p>\r\n                  </div>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "rescind-loan",
    "category": "payments",
    "ariaLabel": "Rescind a Loan",
    "badge": "Cancellation &amp; ACH",
    "title": "Rescind a Loan",
    "pairedNoteIds": [
      "note-rescind-pending",
      "note-rescind-processed"
    ],
    "noteLinks": [
      {
        "noteId": "note-rescind-pending",
        "title": "Open RESCIND PENDING EPIC Note",
        "label": "Rescind Pending"
      },
      {
        "noteId": "note-rescind-processed",
        "title": "Open RESCIND PROCESSED EPIC Note",
        "label": "Rescind Processed"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p>Today, you are within the cancellation period of your loan, no interest will be applied. We will request to have the principal loan amount withdrawn within the next 3-business days. Please leave the funds available. Upon receiving the funds, this account will be closed.</p>\r\n                  <p>You, <strong class=\"phone-script-var\">(Insert Customer's First and Last Name)</strong>, have agreed to make a payment to <strong class=\"phone-script-var\">(Insert DBA Name)</strong> in the amount of <strong class=\"phone-script-var\">(Insert Payment Amount $XXX.XX)</strong> on <strong class=\"phone-script-var\">(Insert Date Account will be Debited)</strong> via ACH using the bank account on file. You are authorizing this transaction on <strong class=\"phone-script-var\">(Insert Today's Date MM/DD/YY)</strong>. Please say <strong class=\"phone-script-var\">(Yes)</strong> if you agree to this payment <span class=\"phone-script-cue\">(Pause - Wait for Customer Verbal Response)</span>. If you have any additional questions, please contact our Customer Care Team at <strong class=\"phone-script-var\">(Insert DBA Customer Service Phone Number)</strong>.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "reschedule-payment",
    "category": "payments",
    "ariaLabel": "Reschedule Payment",
    "badge": "Due Date Change",
    "title": "Reschedule Payment",
    "pairedNoteIds": [
      "note-reschedule-payment"
    ],
    "noteLinks": [
      {
        "noteId": "note-reschedule-payment",
        "title": "Open RESCHEDULE PAYMENT EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p>You <strong class=\"phone-script-var\">(Insert Customer's First and Last Name)</strong> have agreed to reschedule your payment due on <strong class=\"phone-script-var\">(Insert Original Payment Date MM/DD/YY)</strong> to <strong class=\"phone-script-var\">(Insert Rescheduled Payment Date MM/DD/YY)</strong>. Please say <strong class=\"phone-script-var\">(Yes)</strong> in order to process this request <span class=\"phone-script-cue\">(Pause - Wait for Customer Verbal Response)</span>. Please be advised your next scheduled payment is due on <strong class=\"phone-script-var\">(Insert Next Scheduled Due Date MM/DD/YY)</strong> in the amount of <strong class=\"phone-script-var\">(Insert Next Scheduled Payment Amount $XXX.XX)</strong>. If you need further assistance, please contact us at <strong class=\"phone-script-var\">(Insert DBA Customer Service Phone Number)</strong>.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "skip-payment",
    "category": "payments",
    "ariaLabel": "Skip a Payment",
    "badge": "One-Time Courtesy",
    "title": "Skip a Payment",
    "pairedNoteIds": [
      "note-skip-payment"
    ],
    "noteLinks": [
      {
        "noteId": "note-skip-payment",
        "title": "Open SKIP A PAYMENT EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p>As a one-time customer courtesy, I can offer to Skip this payment for you. By skipping the payment date of <strong class=\"phone-script-var\">(Insert Skipped Payment Date MM/DD/YY)</strong>, this payment will be added to the last payment on your schedule for the maturity date of <strong class=\"phone-script-var\">(Insert Maturity Date MM/DD/YY)</strong>, making the final payment <strong class=\"phone-script-var\">(Insert Final Payment Amount $XXX.XX)</strong>. Please say <strong class=\"phone-script-var\">(Yes)</strong> in order to process this request <span class=\"phone-script-cue\">(Pause - Wait for Customer Verbal Response)</span>. You <strong class=\"phone-script-var\">(Insert Customer&rsquo;s First and Last Name)</strong> have agreed to skip this payment. Please be advised your next scheduled payment is due on <strong class=\"phone-script-var\">(Insert Next Scheduled Due Date MM/DD/YY)</strong> in the amount of <strong class=\"phone-script-var\">(Insert Next Scheduled Payment Amount $XXX.XX)</strong>. If you need further assistance, please contact us at <strong class=\"phone-script-var\">(Insert DBA Customer Service Phone Number)</strong>.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "ach-revoke",
    "category": "payments",
    "ariaLabel": "ACH Revoke",
    "badge": "Payments &amp; Banking",
    "title": "ACH Revoke",
    "pairedNoteIds": [
      "note-ach-revoke-all-payments"
    ],
    "noteLinks": [
      {
        "noteId": "note-ach-revoke-all-payments",
        "title": "Open ACH REVOKE - ALL PAYMENTS EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p>As requested, your account has been updated, and the ACH authorization has been revoked. Your payments will still be due on or before the scheduled payment date. Which payment method would you like to utilize for future payments? We accept Cashier's Check, Debit Card, or Money Order.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "denial",
    "category": "denials",
    "ariaLabel": "Denial Script",
    "badge": "Loan Denial",
    "title": "Denial Script",
    "pairedNoteIds": [
      "note-denial"
    ],
    "noteLinks": [
      {
        "noteId": "note-denial",
        "title": "Open DENIAL EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p>Thank you for applying for a loan; however we are unable to extend a loan to you at this time. We are not aware of the reason for denial; however, you can reply to the <strong class=\"phone-script-var\">(Adverse Action Notice)</strong> that will be sent via email for more details.</p>\r\n                  <p>Before we disconnect, did you have any additional questions that I can answer for you?</p>\r\n                  <p>Thank you for contacting <strong class=\"phone-script-var\">(Company Name)</strong> and have a great day.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "top-up-denial",
    "category": "denials",
    "ariaLabel": "Top Up Denial Script",
    "badge": "Top Up Denial",
    "title": "Top Up Denial Script",
    "pairedNoteIds": [
      "note-top-up-denial-customer"
    ],
    "noteLinks": [
      {
        "noteId": "note-top-up-denial-customer",
        "title": "Open TOP UP DENIAL (CUSTOMER) EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [
      {
        "href": "https://operations.helpdocsonline.com/top-up-denial-scripts-2",
        "label": "Open HelpDoc"
      }
    ],
    "bodyHtml": "<div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Script 1 &middot; Not Currently Eligible</span>\r\n                    <p>Unfortunately, your account is not eligible for additional funds at this time. You are welcome to check back anytime on your status for additional funds.</p>\r\n                  </div>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Script 2 &middot; Responded Yes to Verification Questions</span>\r\n                    <span class=\"phone-script-cue\">Utilized when a customer responds YES to the Bankruptcy, CCCS/Debt Consolidation, or Active Military verification questions.</span>\r\n                    <p>Unfortunately, your account is not eligible for additional funds at this time.</p>\r\n                  </div>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Script 3 &middot; Edge Denial</span>\r\n                    <span class=\"phone-script-cue\">Received an Edge denial when attempting to process a Top Up.</span>\r\n                    <p>Unfortunately, your account is not eligible for additional funds at this time.</p>\r\n                  </div>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Script 4 &middot; Pending Payment</span>\r\n                    <p>There is currently a pending payment processing on your account which can take 3 business days. Once this pending payment has cleared, we will be able to determine if you qualify for additional funds. Please check back with us soon on your status for additional funds.</p>\r\n                  </div>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "credit-freeze-denial",
    "category": "denials",
    "ariaLabel": "Credit Freeze Denial",
    "badge": "Credit Freeze",
    "title": "Credit Freeze Denial",
    "pairedNoteIds": [
      "note-credit-freeze-denial"
    ],
    "noteLinks": [
      {
        "noteId": "note-credit-freeze-denial",
        "title": "Open CREDIT FREEZE DENIAL EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p><strong class=\"phone-script-var\">(Mr/Mrs Insert customer name)</strong> unfortunately I am unable to process a new application due to an active credit freeze you have placed with the credit bureaus. If you would like, I can provide you with the contact information to reach Clarity in order to temporarily remove the restriction or we can do a 3-way call with Clarity. How would you like to proceed?</p>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Provide information to Customer:</span>\r\n                    <p><strong>Clarity Services, Inc.</strong></p>\r\n                    <p><strong>(866) 390-3118</strong></p>\r\n                    <p><strong>Consumers@clarityservices.com</strong></p>\r\n                  </div>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "states",
    "category": "denials",
    "ariaLabel": "States We Do Not Lend",
    "badge": "Eligibility",
    "title": "States We Do Not Lend",
    "pairedNoteIds": [
      "note-denial"
    ],
    "noteLinks": [
      {
        "noteId": "note-denial",
        "title": "Open DENIAL EPIC Note",
        "label": "Open Denial Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p>Per our Tribal regulators, we are unable to lend in certain States. These States are disclosed on our website. The States that we lend in do change from time to time so please keep an eye on our website for changes. Does this help answer your question?</p>",
    "checklist": null,
    "showRestrictedStates": true
  },
  {
    "id": "latency",
    "category": "handling",
    "ariaLabel": "Latency Script",
    "badge": "System Update",
    "title": "Latency Script",
    "pairedNoteIds": [],
    "noteLinks": [],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p><strong class=\"phone-script-var\">Ms. (XXXX)</strong> , as much as I would love to continue the process with you, we&rsquo;ve received word that we are currently having a system update. We&rsquo;re really sorry to be holding you up today. Please know that our teams are working hard to get everything up and running.</p>\r\n                  <p>Would it be okay if we call you back once the system is up and running again?</p>\r\n                  <p>Wonderful. Again, <strong class=\"phone-script-var\">Ms. (XXXXX)</strong> , we sincerely apologize for the inconvenience. Rest assured, everything should be good in no time. We appreciate your patience and understanding.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "ghost",
    "category": "handling",
    "ariaLabel": "Ghost Script",
    "badge": "Audio / Dead Air",
    "title": "Ghost Script",
    "pairedNoteIds": [
      "note-ghost-call"
    ],
    "noteLinks": [
      {
        "noteId": "note-ghost-call",
        "title": "Open GHOST CALL EPIC Note",
        "label": "Open Note"
      }
    ],
    "jumpLinks": [],
    "helpLinks": [],
    "bodyHtml": "<p><strong class=\"phone-script-var\">Mr/Mrs (Customer Name)</strong> I am unable to hear you on the line. If you can hear me, please disconnect and call us back so we can assist you. We apologize for the inconvenience, and thank you for understanding.</p>",
    "checklist": null,
    "showRestrictedStates": false
  },
  {
    "id": "complaint",
    "category": "handling",
    "ariaLabel": "Customer Complaint Script",
    "badge": "Escalation",
    "title": "Customer Complaint Script",
    "pairedNoteIds": [],
    "noteLinks": [],
    "jumpLinks": [],
    "helpLinks": [
      {
        "href": "https://operations.helpdocsonline.com/customer-complaint-script-3$section%202",
        "label": "Open HelpDoc"
      }
    ],
    "bodyHtml": "<div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Step 1 &middot; Transfer to Customer Advocacy Team</span>\r\n                    <p><strong class=\"phone-script-var\">(Mr/Mrs Customer Name)</strong>, I understand that you are upset. Please give me just a moment to relay the circumstances to our Customer Advocacy Team, and then I will be happy to transfer you so that you get an immediate resolution.</p>\r\n                  </div>\r\n                  <div class=\"phone-script-step\">\r\n                    <span class=\"phone-script-step-label\">Step 2 &middot; If Customer Advocacy Team Is Busy</span>\r\n                    <p><strong class=\"phone-script-var\">(Mr/Mrs Customer Name)</strong>, thank you for your patience. I am unable to reach the Customer Advocacy Team at this time as they are busy assisting other customers. Your concerns are very important to us. I have made notes in your account regarding the situation, and a request has been submitted for the Customer Advocacy Team to contact you as soon as possible.</p>\r\n                  </div>",
    "checklist": null,
    "showRestrictedStates": false
  }
].map(s => Object.freeze(s)));
  const SCRIPT_MAP = Object.freeze(Object.fromEntries(SCRIPTS.map(s => [s.id, s])));

  function decodeEntities(str) {
    return String(str || '')
      .replace(/&rsquo;/g, '\u2019')
      .replace(/&lsquo;/g, '\u2018')
      .replace(/&ldquo;/g, '\u201C')
      .replace(/&rdquo;/g, '\u201D')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&middot;/g, '\u00B7')
      .replace(/&rarr;/g, '\u2192');
  }

  function stripTags(htmlStr) {
    return decodeEntities(String(htmlStr || '').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
  }

  function escapeAttr(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function getRestrictedStatesList() {
    const statesMod = root.JPLendingStates || (typeof require === 'function' ? (() => { try { return require('./states.config.js'); } catch { return null; } })() : null);
    if (statesMod && typeof statesMod.formatRestrictedList === 'function') {
      return statesMod.formatRestrictedList();
    }
    return [];
  }

  function getScript(id) {
    return SCRIPT_MAP[String(id || '').trim()] || null;
  }

  function getAllScripts() {
    return SCRIPTS.slice();
  }

  function renderScriptBodyHtml(scriptOrId) {
    const script = typeof scriptOrId === 'string' ? getScript(scriptOrId) : scriptOrId;
    if (!script) return '';
    return script.bodyHtml || '';
  }

  function renderScriptExtrasHtml(scriptOrId) {
    const script = typeof scriptOrId === 'string' ? getScript(scriptOrId) : scriptOrId;
    if (!script) return '';
    let html = '';
    if (script.checklist && Array.isArray(script.checklist.items) && script.checklist.items.length) {
      const itemsHtml = script.checklist.items.map(item => `<li>${item}</li>`).join('');
      html += `<div class="phone-script-checklist-wrap" aria-label="${escapeAttr(script.checklist.ariaLabel)}"><span class="phone-script-states-label">${script.checklist.label}</span><ol class="phone-script-checklist">${itemsHtml}</ol></div>`;
    }
    if (script.showRestrictedStates) {
      const states = getRestrictedStatesList();
      const statesHtml = states.map(item => `<li>${escapeAttr(item)}</li>`).join('');
      html += `<div class="phone-script-states-wrap" aria-label="States where we do not lend"><span class="phone-script-states-label">Restricted States &amp; Jurisdictions (${states.length})</span><ul class="phone-script-states-grid">${statesHtml}</ul></div>`;
    }
    return html;
  }

  function renderScriptCardHtml(scriptOrId, { hidden = false } = {}) {
    const script = typeof scriptOrId === 'string' ? getScript(scriptOrId) : scriptOrId;
    if (!script) return '';
    const helpHtml = (script.helpLinks || []).map(h =>
      `<a class="btn btn-sm btn-ghost" href="${escapeAttr(h.href)}" target="_blank" rel="noopener noreferrer">${h.label}</a>`
    ).join('');
    const noteHtml = (script.noteLinks || []).map(n =>
      `<button class="btn btn-sm btn-ghost phone-script-note-link" type="button" data-open-epic-note="${escapeAttr(n.noteId)}" title="${escapeAttr(n.title)}">${n.label}</button>`
    ).join('');
    const jumpHtml = (script.jumpLinks || []).map(j =>
      `<button class="btn btn-sm btn-ghost phone-script-note-link" type="button" data-jump-script="${escapeAttr(j.scriptId)}" title="${escapeAttr(j.title)}">${j.label}</button>`
    ).join('');
    const hiddenAttr = hidden ? ' hidden' : '';
    return `<article class="card phone-script-card" data-script-card="${escapeAttr(script.id)}" data-script-cat="${escapeAttr(script.category)}" role="tabpanel" aria-label="${escapeAttr(script.ariaLabel)}"${hiddenAttr}>
  <div class="phone-script-card-head">
    <div class="phone-script-title-wrap">
      <span class="phone-script-badge">${script.badge}</span>
      <h3 class="phone-script-heading">${script.title}</h3>
    </div>
    <div class="phone-script-head-actions">
      ${helpHtml}${noteHtml}${jumpHtml}
      <button class="btn btn-sm btn-ghost phone-script-card-pin-btn" type="button" data-pin-script="${escapeAttr(script.id)}" aria-pressed="false" title="Pin script to top">Pin</button>
      <button class="btn btn-sm btn-primary phone-script-copy-btn" type="button" data-copy-script="${escapeAttr(script.id)}">Copy Script</button>
    </div>
  </div>
  <div class="phone-script-body" id="phone-script-text-${escapeAttr(script.id)}">${renderScriptBodyHtml(script)}</div>
  ${renderScriptExtrasHtml(script)}
</article>`;
  }

  function renderAllCardsHtml() {
    return SCRIPTS.map((s, idx) => renderScriptCardHtml(s, { hidden: idx !== 0 })).join('\n');
  }

  function extractScriptPlainText(scriptOrId) {
    const script = typeof scriptOrId === 'string' ? getScript(scriptOrId) : scriptOrId;
    if (!script) return '';
    const paragraphs = [...String(script.bodyHtml || '').matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)]
      .map(m => stripTags(m[1]))
      .filter(Boolean);
    let text = paragraphs.join('\n\n');
    if (script.showRestrictedStates) {
      const states = getRestrictedStatesList();
      if (states.length) text += `\n\n${states.join('\n')}`;
    }
    if (script.checklist && Array.isArray(script.checklist.items) && script.checklist.items.length) {
      const lines = script.checklist.items.map((item, idx) => `${idx + 1}. ${stripTags(item)}`);
      text += `\n\nInformation agent will need to verify with the teller:\n${lines.join('\n')}`;
    }
    return text;
  }

  return Object.freeze({
    SCRIPTS,
    SCRIPT_MAP,
    getScript,
    getAllScripts,
    renderScriptBodyHtml,
    renderScriptExtrasHtml,
    renderScriptCardHtml,
    renderAllCardsHtml,
    extractScriptPlainText,
  });
});
