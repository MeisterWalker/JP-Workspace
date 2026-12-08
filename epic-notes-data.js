/* Canonical Phone Desk Customer FAQs & EPIC Required Notes Catalog (Zero-build UMD/CommonJS compatible) */
(function initJPEpicNotesData(root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.JPEpicNotesData = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createJPEpicNotesData() {
  'use strict';

  const customerFaqsData = [
    {
      "id": "faq-licensed",
      "question": "Are you licensed in my state? If not why?",
      "answer": "The loans are originated on Tribal Land. The laws of the Tribe govern the Loan Agreement. For more information about Tribal loans, please visit our website.",
      "aliases": [
        "license",
        "licensed",
        "state license",
        "tribal",
        "tribal land",
        "legal",
        "legality",
        "sovereign",
        "governing law"
      ],
      "category": "Tribal & Licensing"
    },
    {
      "id": "faq-payoff-penalty",
      "question": "Can I pay the account off prior to the due date without a penalty?",
      "answer": "Yes, there are no penalties for early payoffs. You will only pay interest for the time the loan is outstanding. We encourage our customers to pay off the loan early to save money on interest. ",
      "aliases": [
        "early payoff",
        "penalty",
        "prepayment",
        "pre-payment",
        "pay early",
        "save interest",
        "pif penalty"
      ],
      "category": "Company & Call Center"
    },
    {
      "id": "faq-monthly-payments",
      "question": "Can I set up monthly payments?",
      "answer": "The payment schedule is generated to match your pay frequency.",
      "aliases": [
        "monthly",
        "frequency",
        "schedule",
        "pay frequency",
        "biweekly",
        "change schedule",
        "payment schedule"
      ],
      "category": "Payments & Payoffs"
    },
    {
      "id": "faq-ach-or-mail",
      "question": "Do I have to make payments via ACH or can I mail in my payments?",
      "answer": "ACH is the quickest and easiest method to make payments and avoid late fees and penalties. We do accept other payment methods such as debit cards, cashier's checks, or money orders. ",
      "aliases": [
        "mail",
        "mail payment",
        "ach",
        "payment method",
        "debit card",
        "cashiers check",
        "money order",
        "check",
        "ways to pay"
      ],
      "category": "Payments & Payoffs"
    },
    {
      "id": "faq-military",
      "question": "Do you offer loans to military members?",
      "answer": "Unfortunately, we do not have products available for Military members at this time. ",
      "aliases": [
        "military",
        "armed forces",
        "service member",
        "veteran",
        "mla",
        "active duty",
        "defense"
      ],
      "category": "Credit & Eligibility"
    },
    {
      "id": "faq-credit-checks",
      "question": "Do you run credit checks? Do you report to Credit Bureaus? ",
      "answer": "We do not run or report credit to any of the 3 major credit bureaus. We do run and report credit to National databases including but not limited to Clarity and Factor Trust.",
      "aliases": [
        "credit check",
        "credit bureau",
        "experian",
        "equifax",
        "transunion",
        "clarity",
        "factor trust",
        "credit score",
        "reporting"
      ],
      "category": "Credit & Eligibility"
    },
    {
      "id": "faq-loan-in-state",
      "question": "Do you loan in my State?",
      "answer": "States we lend in do change and you are welcome to check our website for States we do not lend in. ",
      "aliases": [
        "state",
        "lend in state",
        "eligible states",
        "where do you lend",
        "availability",
        "restricted states"
      ],
      "category": "Tribal & Licensing"
    },
    {
      "id": "faq-credit-serve",
      "question": "Do you work for Credit Serve?",
      "answer": "I am an authorized call center representative for (Insert Portfolio Name) located in (Insert Call Center State).",
      "aliases": [
        "credit serve",
        "who do you work for",
        "call center",
        "third party",
        "portfolio"
      ],
      "category": "Credit & Eligibility"
    },
    {
      "id": "faq-funding-time",
      "question": "How long will it take to get my money if I am approved?",
      "answer": "As soon as the next business day. The exact time will depend on your bank's processing schedule and policies. Weekends and Holiday's are not considered a business day.",
      "aliases": [
        "how long",
        "funding time",
        "when do i get money",
        "deposit time",
        "next business day",
        "turnaround",
        "funds"
      ],
      "category": "Company & Call Center"
    },
    {
      "id": "faq-unemployed",
      "question": "I am unemployed, do I qualify or can I get a loan?",
      "answer": "We do accept all forms of income including unemployment and you are welcome to apply. ",
      "aliases": [
        "unemployed",
        "unemployment",
        "jobless",
        "no job",
        "income qualification",
        "benefits"
      ],
      "category": "Credit & Eligibility"
    },
    {
      "id": "faq-income-minimum",
      "question": "I only make $X a month will I qualify for a loan?",
      "answer": "Income is one of the factors in determining whether your information meets our lending criteria, and you are welcome to apply. ",
      "aliases": [
        "income",
        "make a month",
        "salary",
        "low income",
        "minimum income",
        "how much income"
      ],
      "category": "Company & Call Center"
    },
    {
      "id": "faq-bad-credit",
      "question": "Is bad credit okay? ",
      "answer": "We consider all types of credit backgrounds. You are welcome to apply.",
      "aliases": [
        "bad credit",
        "poor credit",
        "no credit",
        "low score",
        "credit score requirement",
        "approval with bad credit"
      ],
      "category": "Credit & Eligibility"
    },
    {
      "id": "faq-change-payment-date",
      "question": "What if I have to make a change to my payment date?",
      "answer": "In order to make any changes to the payment schedule, you will need to contact a customer service representative no later than three (3) business days prior to your next scheduled Payment. Would you like me to provide you with the customer service phone number?",
      "aliases": [
        "change date",
        "reschedule",
        "due date",
        "move payment",
        "postpone",
        "3 business days",
        "courtesy"
      ],
      "category": "Payments & Payoffs"
    },
    {
      "id": "faq-apr",
      "question": "What is the APR% of your loans?",
      "answer": "There are many factors that go into determining the APR %. APR varies between customers and their specific loan situation. This is an expensive form of credit, therefore, we encourage customers to pay off their loans as soon as possible. ",
      "aliases": [
        "apr",
        "interest rate",
        "rate",
        "percentage",
        "how much interest",
        "cost of loan",
        "expensive"
      ],
      "category": "Payments & Payoffs"
    },
    {
      "id": "faq-highest-amount",
      "question": "What is the highest loan amount I can get with your company?",
      "answer": "There are many factors that go into determining loan amount eligibility. As a first-time customer, we do offer loans up to $3000.",
      "aliases": [
        "highest amount",
        "maximum loan",
        "max amount",
        "how much can i borrow",
        "3000",
        "limit",
        "first time customer"
      ],
      "category": "Payments & Payoffs"
    },
    {
      "id": "faq-location",
      "question": "Where are you located?",
      "answer": "Loans are originated on Tribal Land. I am an authorized call center representative located in a call center in (Insert Call Center State).",
      "aliases": [
        "location",
        "where are you",
        "office",
        "headquarters",
        "call center location",
        "address",
        "tribal land"
      ],
      "category": "Tribal & Licensing"
    },
    {
      "id": "faq-call-center-name",
      "question": "What is the name of the Call Center you work for? ",
      "answer": "I am not authorized to provide any information regarding the confidential terms within the contractual relationship between my employer and any third party.",
      "aliases": [
        "call center name",
        "name of call center",
        "who is your employer",
        "agency name",
        "company name"
      ],
      "category": "Company & Call Center"
    },
    {
      "id": "faq-company-name",
      "question": "What is the name of the company you work for? ",
      "answer": "I am an authorized call center representative for (Insert Portfolio Name) located in (Insert Call Center State).",
      "aliases": [
        "company name",
        "what company",
        "who do you work for",
        "lender name",
        "portfolio name"
      ],
      "category": "Company & Call Center"
    },
    {
      "id": "faq-installment-loan",
      "question": "What is an Installment Loan & how does it work?",
      "answer": "An installment loan is a type of loan where you borrow a set amount of money and repay the loan over a fixed period of time with regularly scheduled payments, called installments.\n\nPayments are typically scheduled based on your pay frequency.\n\nThe term of the loan may vary but is typically 10-16 months.\n\nInterest is only charged for the length of time the loan is outstanding.\n\nWe do encourage our customers to pay off early to avoid additional interest charges, and there are no pre-payment penalties applied.\n\nExamples of Installment Loans: Auto Loans, Mortgage Loans, Student Loans",
      "aliases": [
        "installment loan",
        "how does it work",
        "what is an installment loan",
        "installments",
        "loan term",
        "10-16 months",
        "pay frequency",
        "pre-payment penalties",
        "auto loans",
        "mortgage loans",
        "student loans"
      ],
      "category": "Payments & Payoffs"
    },
    {
      "id": "faq-verify",
      "question": "Why/What is verified?",
      "answer": "\"As part of our loan process we need to verify the information provided on your loan application. This includes but is not limited to Employment, Income, and Pay-dates. These verification steps are a requirement prior to finalizing the loan.\"\n\n\"Does this help answer your question?\"",
      "aliases": [
        "verify",
        "verification",
        "why is verified",
        "what is verified",
        "employment",
        "income",
        "pay-dates",
        "pay dates",
        "finalizing the loan"
      ],
      "category": "Credit & Eligibility"
    },
    {
      "id": "faq-already-approved",
      "question": "I thought I was already approved for the loan?",
      "answer": "\"Your application has been Pre-Approved based on the information that you provided on your application; however due to this being a non-collateralized loan, we will need to verify Employment, Income, and Pay-dates. Once we verify your information we will be able to determine the exact loan amount that we can offer you.\"\n\n\"Did you have any additional questions before we continue?\"\n\nQuestion: If the customer asks about signing the loan documents.\n\nAnswer: \"The loan documents are based on the information you provided on your application. This is subject to change after the verification of Employment, Income, and Pay-dates. The contract is not binding until your loan is finalized and processed.\"\n\n\"Does this help answer your question?\"",
      "aliases": [
        "thought i was already approved",
        "already approved",
        "pre-approved",
        "pre approved",
        "non-collateralized",
        "signing the loan documents",
        "loan documents",
        "contract is not binding",
        "exact loan amount"
      ],
      "category": "Credit & Eligibility"
    },
    {
      "id": "faq-storing-customer-info",
      "question": "Storing Customer Information",
      "answer": "Financial service companies are required to retain application information in accordance with Federal law. For this reason, we are unable to remove your information from our system.",
      "aliases": [
        "storing customer information",
        "store information",
        "remove my information",
        "remove your information",
        "delete my account",
        "delete my information",
        "retain application information",
        "federal law",
        "privacy"
      ],
      "category": "Company & Call Center"
    },
    {
      "id": "faq-qualifications",
      "question": "Qualifications",
      "answer": "To be eligible for a loan you need to be at least 18 years old, have a valid checking account registered in your name, and an active source of income.",
      "aliases": [
        "qualifications",
        "qualify",
        "eligible",
        "eligibility",
        "requirements",
        "18 years old",
        "checking account",
        "active source of income"
      ],
      "category": "Credit & Eligibility"
    }
  ];
  const epicNotesData = [
    {
      "id": "note-ach-correction-codes",
      "title": "ACH CORRECTION CODES",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/ach-correction-codes-2",
      "kbText": "https://operations.helpdocsonline.com/ach-correction-codes",
      "instructions": "",
      "body": "C-Code (Insert C-Code) acknowledged and updated.",
      "aliases": [
        "ach",
        "c-code",
        "correction",
        "nacha",
        "return code",
        "update banking"
      ]
    },
    {
      "id": "note-ach-reinstatement",
      "title": "ACH REINSTATEMENT",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/ach-reinstatement-procedure-2",
      "kbText": "https://operations.helpdocsonline.com/ach-reinstatement-procedure-2",
      "instructions": "",
      "body": "Customer requested to reinstate ACH Authorization on (Insert Date of Request MM/DD/YY).\nSupervisor completed the reinstatement: (Name of Supervisor)\nACH REINSTATMENT DISCLOSURE READ: (Y/N)",
      "aliases": [
        "reinstate",
        "ach resume",
        "ach authorization",
        "reinstatement disclosure"
      ]
    },
    {
      "id": "note-ach-revoke-all-payments",
      "title": "ACH REVOKE - ALL FUTURE PAYMENTS",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/ach-revocation-procedure",
      "kbText": "https://operations.helpdocsonline.com/ach-revocation-procedure",
      "instructions": "",
      "body": "Customer requested ACH Revocation for all Future Payments on (Insert Date of Request MM/DD/YY)\nACH Authorization has been Revoked: (Y/N)\nAccount Flagged as ACH Revocation: (Y/N)\nNew Payment Method: (Insert New Payment Method Debit, CC, or Money Order)\nACH REVOKE EMAIL SENT: (Y/N)\nSUPERVISOR EMAILED: (Y/N)",
      "aliases": [
        "revoke",
        "cancel ach",
        "stop ach",
        "all payments",
        "future payments",
        "debit payment"
      ]
    },
    {
      "id": "note-ach-revoke-single-payment",
      "title": "ACH REVOKE - SINGLE PAYMENT",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/ach-revocation-procedure",
      "kbText": "https://operations.helpdocsonline.com/ach-revocation-procedure",
      "instructions": "",
      "body": "Customer requested ACH Revocation Only for Next Upcoming Payment on (Insert Date of Request MM/DD/YY)\nPayment due on (Insert Payment Due Date Changed MM/DD/YY) was changed from ACH to Debit.\nSUPERVISOR EMAILED: (Y/N)",
      "aliases": [
        "revoke single",
        "one payment ach",
        "switch to debit",
        "stop payment"
      ]
    },
    {
      "id": "note-banking-changes-agent-portal",
      "title": "BANKING CHANGES AGENT PORTAL",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/banking-change-alert",
      "kbText": "https://operations.helpdocsonline.com/banking-change-alert",
      "instructions": "",
      "body": "Application Withdrawn: (Y/N)\nDuplicate Banking Data Note present: (Y/N)",
      "aliases": [
        "banking changes",
        "portal banking",
        "duplicate banking",
        "withdrawn"
      ]
    },
    {
      "id": "note-banking-verification-manual-3way",
      "title": "BANKING VERIFICATION - MANUAL VERIFICATION: 3-WAY CALL",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/banking-verification-3-way-call",
      "kbText": "https://operations.helpdocsonline.com/banking-verification-3-way-call",
      "instructions": "MANUAL PROCESS - ONLY USED IF AGENT PORTAL HAS A SYSTEM OUTAGE",
      "body": "3-Way Call completed: (Y/N)\nABA & Account Number Verified: (Y/N)\nACH Restrictions: (Y/N)\nAccount Balance: (Insert Current Account Balance Amount $XXX.XX)\nDirect Deposit Coming From: (Insert Name of Employer on the Direct Deposit)\nList Dates & Amounts of Last 4 Direct Deposit Payments: (Insert Dates & Amounts of last 4 Direct Deposits)\nPay Frequency: (Insert Pay Frequency Weekly, Bi-Weekly, Semi-Monthly, Monthly)\nNext Pay Date: (Insert Date of Next Pay Date MM/DD/YY)\nCompetitor Loans: (Insert Number of Competitor Loans)\nCompetitor NSF's: (Insert Number of NSF's)\nQualification Amount: (Insert the Amount of the Loan the Customer is Qualified for $XXX.XX)\nAccepted Amount: (Insert the Amount of the Loan that the Customer Accepted $XXX.XX)\nTerms & Conditions Read: (Y/N)\nE-Sign: (Y/N)\nVBT/SMS Opt-in: (Y/N)",
      "aliases": [
        "3-way",
        "three way call",
        "manual verification",
        "bank verify",
        "system outage"
      ]
    },
    {
      "id": "note-banking-verification-payment-3way",
      "title": "BANKING VERIFICATION - PAYMENT VERIFICATION: 3-WAY CALL",
      "category": "Verification & Underwriting",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Bank Verification Completed to verify ACH Payment on: (Insert Date MM/DD/YY)\nBanking Verification Completed Via: (Insert 3-Way Bank Call or DL)\nACH Posted Successfully: (Y/N)",
      "aliases": [
        "payment verification",
        "3-way payment",
        "ach posted",
        "decisionlogic dl"
      ]
    },
    {
      "id": "note-bk-info-change-to-attorney",
      "title": "BANKRUPTCY PROCEDURE: CUST. REQUESTED INFO. CHANGE TO BK ATTORNEY'S INFO",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
      "kbText": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
      "instructions": "",
      "body": "Customer requested the following account information be changed to the BK Attorney's Information:\nEmail: (Insert Email Change Request)\nPhone #: (Insert Phone # Change Request)\nAddress: (Insert Address Change Request)\nDID NOT CHANGE THE INFORMATION ON THE ACCOUNT IN EPIC: (Y/N)",
      "aliases": [
        "bankruptcy",
        "bk attorney",
        "attorney info",
        "lawyer",
        "legal"
      ]
    },
    {
      "id": "note-bk-attorney-retained",
      "title": "BANKRUPTCY PROCEDURE: ATTORNEY RETAINED",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
      "kbText": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
      "instructions": "",
      "body": "Notification of Bankruptcy via: (Insert Method of Notification Phone, Email, Live Chat, SMS, Physical Mail, Electronically)\nAttorney's Name: (Insert Attorney's Name)\nAttorney's Phone Number: (Insert Attorney's Phone Number)\nCase Number: (Insert Case Number)\nBankruptcy Chapter Filed: (Insert Chapter Filed)\nDate the BK was Filed: (Insert Date BK was Filed MM/DD/YY)\nAdvised customer Confirmation of BK must be received within 30 days of today's date, or normal activity will resume: (Y/N)\nAdvised customer Attorney communications must be sent to management@insertdba.com: (Y/N)\nBANKRUPTCY INFORMATION REQUIRED EMAIL SENT TO CUSTOMER: (Y/N)\nAccount has been placed in Bankruptcy Status in EPIC: (PENDING OR CONFIRMED)\nACH Authorization has been Revoked: (Y/N)\nRequired Bankruptcy Documentation Uploaded: (Y/N)",
      "aliases": [
        "bankruptcy",
        "attorney retained",
        "chapter 7",
        "chapter 13",
        "bk case number"
      ]
    },
    {
      "id": "note-bk-no-attorney-retained",
      "title": "BANKRUPTCY PROCEDURE: NO ATTORNEY RETAINED",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
      "kbText": "https://operations.helpdocsonline.com/bankruptcy-procedure-2",
      "instructions": "",
      "body": "Notification of Bankruptcy via: (Insert Method of Notification Phone, Email, Live Chat, SMS, Physical Mail, Electronically)\nAttorney's Name: (Insert Attorney's Name)\nAttorney's Phone Number: (Insert Attorney's Phone Number)\nCase Number: (Insert Case Number)\nBankruptcy Chapter Filed: (Insert Chapter Filed)\nDate the BK was Filed: (Insert Date BK was Filed MM/DD/YY)\nAdvised customer Confirmation of BK must be received within 30 days of today's date, or normal activity will resume: (Y/N)\nAdvised customer Attorney communications must be sent to management@insertdba.com: (Y/N)\nBANKRUPTCY INFORMATION REQUIRED EMAIL SENT TO CUSTOMER: (Y/N)\nAccount has been placed in Bankruptcy Status in EPIC: (PENDING OR CONFIRMED)\nACH Authorization has been Revoked: (Y/N)\nRequired Bankruptcy Documentation Uploaded: (Y/N)",
      "aliases": [
        "pro se",
        "no attorney",
        "bankruptcy self",
        "bk filing"
      ]
    },
    {
      "id": "note-cease-desist-request",
      "title": "CEASE & DESIST REQUEST",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/cease-desist-process",
      "kbText": "https://operations.helpdocsonline.com/cease-desist-process",
      "instructions": "Select Verbal or Written Request format. If written, note must specify document was uploaded.",
      "body": "Type: Verbal\n\nFuture Communication: Customer requested no future communications via any method.\n\nAction Taken on the Account:\nCease & Desist Flag Applied: (Y/N)\nPhone Numbers DNC'D: (Y/N)\nEmail and SMS opted out of both Operational and Marketing: (Y/N)\nAdvised customer to formally place their Cease & Desist request in writing and provided email and mailing address: (Y/N)\n\n---\n\nType: Written Request (If it is a written request, a note must specify that the document was uploaded)\n\nFuture Communication: Customer requested no future communications via any method\n\nAction Taken on the Account:\nCease & Desist Flag Applied: (Y/N)\nPhone Numbers DNC'd: (Y/N)\nEmail and SMS opted out of both Operational and Marketing: (Y/N)\nCease & Desist Written Request Uploaded to Documents: (Y/N)",
      "aliases": [
        "c&d",
        "cease and desist",
        "stop calling",
        "stop contact",
        "do not contact",
        "harassment"
      ]
    },
    {
      "id": "note-cccs-info-change",
      "title": "CCCS: CUST. REQUESTED INFO. CHANGE TO CCCS INFO.",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/cccs/debt-consolidation-process",
      "kbText": "https://operations.helpdocsonline.com/cccs/debt-consolidation-process",
      "instructions": "",
      "body": "Customer requested the following account information be changed to the CCCS companies information:\nEmail: (Insert Email Change Request)\nPhone #: (Insert Phone # Change Request)\nAddress: (Insert Address Change Request)\nDID NOT CHANGE THE INFORMATION ON THE ACCOUNT IN EPIC: (Y/N)",
      "aliases": [
        "cccs info",
        "consumer credit counseling",
        "debt settlement info"
      ]
    },
    {
      "id": "note-cccs-debt-consolidation",
      "title": "CCCS/DEBT CONSOLIDATION",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/cccs/debt-consolidation-process",
      "kbText": "https://operations.helpdocsonline.com/cccs/debt-consolidation-process",
      "instructions": "",
      "body": "Customer advised enrolled in CCCS/Debt Consolidation. Advised customer of the following requirements:\nCCCS Company Name: (Insert CCCS Company Name)\nCCCS Phone Number: (Insert CCCS Company Phone Number)\nCCCS Account #: (Insert CCC Company Account Number)\nAdvised customer that CCCS communications must be sent to management@insertdba.com: (Y/N)\nAdvised customer unable to speak directly with the CCCS company until we are provided with Power of Attorney (POA): (Y/N)\nAdvised customer CCCS confirmation and POA must be obtained within 30 days, or normal activity will resume: (Y/N)\nCCCS/DEBT CONSOLIDATION INFORMATION REQUIRED EMAIL SENT TO CUSTOMER: (Y/N)\nAccount has been placed in CCCS Status in EPIC: (PENDING OR CONFIRMED)\nACH Authorization has been Revoked: (Y/N)\nRequired CCCS Documentation/POA Uploaded: (Y/N)",
      "aliases": [
        "cccs",
        "debt consolidation",
        "poa",
        "power of attorney",
        "settlement company"
      ]
    },
    {
      "id": "note-change-of-address-physical",
      "title": "CHANGE OF ADDRESS (PHYSICAL MOVE)",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/change-of-address-process",
      "kbText": "https://operations.helpdocsonline.com/change-of-address-process",
      "instructions": "",
      "body": "Customer requested a Change of Address due to a physical move.\nAddress Updated in EPIC Account: (Y/N)\nDid the customer move to a State that does not support ACH Processing: (Y/N)\nUpdated Payment Method to (If applicable): (Debit Card, Cashiers Check or Money Order)\nDid the customer move to a State that required an ACH Endpoint Update: (Y/N)\nUpdated ACH Endpoint to (if applicable): (PDS OR VIKING)",
      "aliases": [
        "moved",
        "relocation",
        "state change",
        "endpoint",
        "pds",
        "viking"
      ]
    },
    {
      "id": "note-client-banking-not-unique",
      "title": "CLIENT BANKING INFO. - NOT UNIQUE",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/client-does-not-have-unique-info.",
      "kbText": "https://operations.helpdocsonline.com/client-does-not-have-unique-info.",
      "instructions": "",
      "body": "Alert received for Bank Account info Not Unique.\nThis account is related to loan #: (Insert Loan Number sharing the bank account info.)\nBoth Accounts share both the same Routing and Account Number: (Insert Both Accounts Share Routing and Account Number Y/N)\nBoth Accounts only share the Account Number: (Insert Both Accounts Only Share Account Number Y/N)\nBrief Description of the investigation (See Client Does Not Have Unique Info. Process for examples): (Insert Brief Description of the Investigation)\nDid the Investigation Require Supervisor Approval: (Insert Investigation Required Supervisor Approval Y/N)",
      "aliases": [
        "duplicate bank",
        "shared account",
        "fraud alert",
        "not unique"
      ]
    },
    {
      "id": "note-client-cell-not-unique",
      "title": "CLIENT CELL PHONE # - NOT UNIQUE",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/client-does-not-have-unique-info.",
      "kbText": "https://operations.helpdocsonline.com/client-does-not-have-unique-info.",
      "instructions": "",
      "body": "Alert received for Cell Phone Number Not Unique.\nThis account is related to loan #: (Insert Loan Number sharing the cell phone # info.)\nRequested the newest account to provide an alternate phone number: (Insert New Cell Phone Number Provided)\nBrief Description of the Investigation: (See Client Does Not Have Unique Info. Process for examples): (Insert Brief Description of the Investigation)\nDid the Investigation Require Supervisor Approval: (Insert Investigation Required Supervisor Approval Y/N)",
      "aliases": [
        "duplicate phone",
        "shared cell",
        "phone alert"
      ]
    },
    {
      "id": "note-customer-requested-settlement",
      "title": "CUSTOMER REQUESTED SETTLEMENT",
      "category": "Settlements",
      "kbLink": "https://operations.helpdocsonline.com/agent-settlement-process",
      "kbText": "https://operations.helpdocsonline.com/agent-settlement-process",
      "instructions": "",
      "body": "• Reason for the settlement: (Insert Reason for Settlement)\n• Settlement offer: (Insert Settlement Offer $XXX.XX)\n• Request submitted to supervisor for review: (YES/NO)",
      "aliases": [
        "settle",
        "settlement offer",
        "negotiate balance",
        "discount payoff"
      ]
    },
    {
      "id": "note-customer-verification-cs",
      "title": "CUSTOMER VERIFICATION (CUSTOMER SERVICE)",
      "searchAliases": ["customer verification"],
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/customer-verification-process",
      "kbText": "https://operations.helpdocsonline.com/customer-verification-process",
      "instructions": "",
      "body": "Disclosed Company Name & Agent Name: (Y/N)\nCall Monitoring Disclosure Read: (Y/N)\nVerified Customers Full name: (Y/N)\nVerified Email: (Y/N)\nVerified Cell Phone Number: (Y/N)\nVerified Last 4 of SSN or DOB: (Y/N)",
      "aliases": [
        "verification",
        "cs verify",
        "id check",
        "call monitoring",
        "dob ssn"
      ]
    },
    {
      "id": "note-customer-verification-gaia",
      "title": "CUSTOMER VERIFICATION PROCESS (GAIA)",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/customer-verification-process-2",
      "kbText": "https://operations.helpdocsonline.com/customer-verification-process-2",
      "instructions": "",
      "body": "Disclosed Company Name & Agent Name: (Y/N)\nCall Monitoring Disclosure Read: (GAIA)\nEmail: (Y/N)\nVerified Identity via Customers Full name: (GAIA)\nCell Phone Number: (GAIA)\nLast 4 of SSN or DOB: (GAIA)",
      "aliases": [
        "gaia",
        "gaia verification",
        "portal verify"
      ]
    },
    {
      "id": "note-customer-verification-collections",
      "title": "CUSTOMER VERIFICATION (COLLECTIONS)",
      "category": "Verification & Underwriting",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Disclosed Company Name & Agent Name: (Y/N)\nCall Monitoring Disclosure and Mini Miranda Disclosure Read: (Y/N)\nVerified Customers Full name: (Y/N)\nVerified Email: (Y/N)\nVerified Cell Phone Number: (Y/N)\nVerified Last 4 of SSN or DOB: (Y/N)",
      "aliases": [
        "mini miranda",
        "collections verify",
        "fdcpa disclosure"
      ]
    },
    {
      "id": "note-collections-settlement-pif",
      "title": "COLLECTIONS SETTLEMENT PIF",
      "category": "Collections & Settlements",
      "kbLink": "https://operations.helpdocsonline.com/settlement-calculator-customer",
      "kbText": "https://operations.helpdocsonline.com/settlement-calculator-customer",
      "instructions": "",
      "body": "Customer requested to Pay in Full on (Insert Date of Request MM/DD/YY)\nPIF/SIF Processing Date: (Insert PIF/SIF Date MM/DD/YY)\nCurrent Balance: (Insert Current Balance Owing on the Account)\nPIF/SIF Amount as of Today: (Using SIF calculator - Insert PIF/SIF Amount $XXX.XX)\nPayment Method: (Insert Payment Method ACH, Debit, CC, or Money Order)\nPAYMENT DISCLOSURE READ: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nDifference between PIF vs. SIF: (Insert Amounts of PIF $XXX.XX vs. SIF $XXX.XX)\nNotified customer of pending payment (If applicable): (Y/N)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)",
      "aliases": [
        "sif",
        "settlement in full",
        "collections pif",
        "sif calculator",
        "waived balance"
      ]
    },
    {
      "id": "note-credit-freeze-denial",
      "title": "CREDIT FREEZE DENIAL",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/credit-freeze-denial",
      "kbText": "https://operations.helpdocsonline.com/credit-freeze-denial",
      "instructions": "",
      "body": "Denied for Credit Freeze.\nProvided the customer with the Clarity information (Y/N)\nAdd any other relevant information:",
      "aliases": [
        "credit freeze",
        "clarity locked",
        "frozen credit bureau"
      ]
    },
    {
      "id": "note-deceased-customer",
      "title": "DECEASED CUSTOMER",
      "category": "Account Servicing & Legal",
      "kbLink": "http://operations.helpdocsonline.com/deceased-customer",
      "kbText": "http://operations.helpdocsonline.com/deceased-customer",
      "instructions": "",
      "body": "Requested a copy of the Death Certificate: (Y/N)\nACH Authorization has been Revoked: (Y/N)\nAccount Flagged as ACH Revocation: (Y/N)\nEmailed Supervisor: (Y/N)",
      "aliases": [
        "deceased",
        "passed away",
        "death certificate",
        "estate"
      ]
    },
    {
      "id": "note-denial",
      "title": "DENIAL",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/denial",
      "kbText": "https://operations.helpdocsonline.com/denial",
      "instructions": "",
      "body": "Loan was Denied: (Insert Reason for Denial)\nDENIAL DISCLOSURE READ: (Y/N)\nApplication Withdrawn: (Y/N)\nAdverse Action Letter Sent Automatically",
      "aliases": [
        "denied",
        "decline",
        "declined loan",
        "adverse action"
      ]
    },
    {
      "id": "note-dnc",
      "title": "DNC (DO NOT CALL)",
      "category": "Account Servicing & Legal",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Customer Request to have (Home and or Cell) to be added to the Do Not Call list.\nPhone Number(s) DNC'D: (Y/N)",
      "aliases": [
        "dnc",
        "do not call",
        "remove number",
        "stop calling"
      ]
    },
    {
      "id": "note-email-invalid",
      "title": "EMAIL INVALID",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/email-invalid-flag-process",
      "kbText": "https://operations.helpdocsonline.com/email-invalid-flag-process",
      "instructions": "",
      "body": "Updated Email in EPIC: (Y/N)\nOpt-In Script: (Y/N)\nMarketing Opt-In selected: (Y/N)\nEmail Invalid Flag removed: (Y/N)",
      "aliases": [
        "bad email",
        "bounce email",
        "remove invalid email flag",
        "opt in email"
      ]
    },
    {
      "id": "note-esign-consent-opt-out",
      "title": "E-SIGN CONSENT OPT-OUT",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/agent-utilized-flags",
      "kbText": "https://operations.helpdocsonline.com/agent-utilized-flags",
      "instructions": "",
      "body": "Customer requested to opt out of electronic signature\nAccount Flagged as E-Sign Consent Opt-Out: (Y/N)",
      "aliases": [
        "esign opt out",
        "paper disclosure",
        "electronic signature revoke"
      ]
    },
    {
      "id": "note-follow-up-times-numbers",
      "title": "FOLLOW UP TIMES / NUMBERS",
      "category": "Verification & Underwriting",
      "kbLink": "http://operations.helpdocsonline.com/follow-up-times",
      "kbText": "http://operations.helpdocsonline.com/follow-up-times",
      "instructions": "",
      "body": "Follow Up Time Set to: (Insert Follow Up Time)\nFollow Up Numbers needed to Complete Loan: (Insert all Follow Up Numbers applicable 4, 6, 8, 9)",
      "aliases": [
        "follow up",
        "f/u",
        "followup numbers",
        "callback time"
      ]
    },
    {
      "id": "note-general-questions",
      "title": "GENERAL QUESTIONS",
      "category": "Call Dispositions",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Customer inquired about (Insert Reason Customer Called), advised (Insert Information Provided by Agent)",
      "aliases": [
        "inquiry",
        "general call",
        "question",
        "call notes"
      ]
    },
    {
      "id": "note-inactive-call",
      "title": "INACTIVE CALL",
      "category": "Call Dispositions",
      "kbLink": "https://operations.helpdocsonline.com/inactive-campaign-scripts",
      "kbText": "https://operations.helpdocsonline.com/inactive-campaign-scripts",
      "instructions": "",
      "body": "LVM: Inactive Call attempted to congratulate customer on VIP Status and invite them back to re-apply.\nNVML: Inactive Call attempted to congratulate customer on VIP Status and invite them back to re-apply.",
      "aliases": [
        "lvm",
        "nvml",
        "vip status",
        "outbound campaign",
        "reapply"
      ]
    },
    {
      "id": "note-interest-free-loan",
      "title": "INTEREST-FREE LOAN",
      "category": "Payments & Banking",
      "kbLink": "http://operations.helpdocsonline.com/interest-free-loan-process",
      "kbText": "http://operations.helpdocsonline.com/interest-free-loan-process",
      "instructions": "",
      "body": "Customer has scheduled Pay Off for the first payment date of (Insert First Payment Date MM/DD/YY).\nManaged Fee(s) due to Interest Free Promotion (if applicable): (Insert Amount of Fees Managed $XXX.XX)",
      "aliases": [
        "promo",
        "interest free",
        "0% interest",
        "first payment payoff"
      ]
    },
    {
      "id": "note-lite-verify-stores-40-66",
      "title": "LITE VERIFY (STORES 40 AND 66)",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/store-40-lv",
      "kbText": "https://operations.helpdocsonline.com/store-40-lv",
      "instructions": "",
      "body": "Lite Verify Verbal Verification:\nVerified Opted Into SMS Via Pin: (Y/N)\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not Debit Consolidation: (Y/N/NA)\nEmployment: (Y/N)\nPay Frequency: (Y/N)\nPay Date: (Y/N)\nCustomer's Current Address: (Y/N)\nVerified Banking ABA / Account Numbers: (Y/N)\nDate of Customers Last Direct Deposit: (MM/DD/YY)\nAmount of Last Direct Deposit: ($XXX.XX)\nDate of Customers Next Direct Deposit: (MM/DD/YY)",
      "aliases": [
        "lite verify",
        "store 40",
        "store 66",
        "sms pin",
        "direct deposit"
      ]
    },
    {
      "id": "note-loan-origination",
      "title": "LOAN ORIGINATION",
      "category": "Verification & Underwriting",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Qualification Amount: (Insert Qualification Amount $XXX.XX)\nAccepted Amount: (Insert Amount Accepted by Customer $XXX.XX)\nTerms & Conditions Read: (Y/N)\nE-Signed by Customer: (Y/N)\nFollow up Time Set to: (Insert Follow-Up Time)",
      "aliases": [
        "origination",
        "new loan",
        "funded",
        "qualification amount"
      ]
    },
    {
      "id": "note-loan-rebuttal",
      "title": "LOAN REBUTTAL",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/loan-rebuttal-process",
      "kbText": "https://operations.helpdocsonline.com/loan-rebuttal-process",
      "instructions": "",
      "body": "The Customer Stated that: (Insert Customer Objection)\nOffered Rebuttal: (Y/N)\nName of Rebuttal Offered: (Payment Reduction, RC, Loan Increase, Premium Loan)\nCAT Team ONLY: (Standard, First Payment Discount, Interest Rate Reduction)\nCustomer Rebuttal Outcome: (Insert if Accepted/Declined)",
      "aliases": [
        "rebuttal",
        "objection",
        "payment reduction",
        "cat team",
        "discount offer"
      ]
    },
    {
      "id": "note-loan-transfer",
      "title": "LOAN TRANSFER",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/loan-transfer-process-agent-portal",
      "kbText": "https://operations.helpdocsonline.com/loan-transfer-process-agent-portal",
      "instructions": "VERIFICATIONS ARE NOT REQUIRED FOR LOAN TRANSFERS FOR BANKING OR PAY DATE UPDATES. VERIFICATIONS ARE REQUIRED WHEN CONDUCTING LOAN TRANSFERS TO ST19 - DEFERRAL AND ST27- NEW TERMS.",
      "body": "VBT (if applicable): (Y/NA)\nVerified not Military (if applicable): (Y/N/NA)\nVerified not in Bankruptcy (if applicable): (Y/N/NA)\nVerified not in Debt Consolidation (if applicable): (Y/N/NA)\nOriginal Store #: (Insert Original Store #)\nTransfer Store #: (Insert Transfer Store #)\nReason for Loan Transfer: (Insert Reason)\nVerified Correct Pay Dates (if applicable): (Y/NA)\nVerified Banking ABA / Account Numbers (if applicable): (Y/NA)\nTerms & Conditions Read: (Terms & Conditions Y/NA)\nE-Signed by Customer: (E-Signed Y/NA)\nFollow up Time Set To: (Insert Follow-Up Time)",
      "aliases": [
        "transfer store",
        "st19",
        "st27",
        "deferral",
        "new terms",
        "port loan"
      ]
    },
    {
      "id": "note-make-up-payment",
      "title": "MAKE-UP PAYMENT",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/pending-collections-schedule-a-make-up-payment",
      "kbText": "https://operations.helpdocsonline.com/pending-collections-schedule-a-make-up-payment",
      "instructions": "",
      "body": "Make-up payment is scheduled via (Insert Payment Method ACH/Debit) on (Insert Date Schedule Date of Make up Payment MM/DD/YY) in the amount of ($XXX.XX)\nPAYMENT DISCLOSURE READ: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)",
      "aliases": [
        "make up",
        "missed payment",
        "catch up",
        "collections payment"
      ]
    },
    {
      "id": "note-manual-credit-agent",
      "title": "MANUAL CREDIT - AGENT",
      "category": "Payments & Banking",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "If a Loan Transfer is needed, Manual Credit must be completed before Loan Transfer. If ACH is revoked, ask customer for permission to temporarily reinstate ACH to complete request.",
      "body": "Reason Manual Credit Request:\nManual Credit Request Submitted to Supervisor? (Y/N)\nInformed the customer that we will follow up once the request has been reviewed. This can take up to 3 business days. (Y/N)\n\nNOTE:\n• If a Loan Transfer is needed. The Manual Credit needs to be completed before the Loan Transfer.\n• If ACH is revoked, the Agent will need to ask the customer for permission to temporarily reinstate the ACH to complete the request if approved.",
      "aliases": [
        "credit refund",
        "manual credit",
        "supervisor credit",
        "refund payment"
      ]
    },
    {
      "id": "note-multiple-payments",
      "title": "MULTIPLE PAYMENTS",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/multiple-payment-disclosure",
      "kbText": "https://operations.helpdocsonline.com/multiple-payment-disclosure",
      "instructions": "",
      "body": "Customer requested to make a total of (Insert Number of Payments X) payments in the amount of (Insert Amount of Payments $XXX.XX)\nPayment Frequency: (Insert Frequency Weekly, Bi-weekly, Semi-Monthly, Monthly)\nPayment Method: (Insert Payment Method ACH, Debit, CC, Money Order)\nPayment Dates: (Insert Payment Dates MM/DD/YY)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPayment Authorization letter sent: (Y/N)\nMULTIPLE PAYMENT DISCLOSURE READ: (Y/N)\nADVISE CUSTOMER THIS IS IN ADDITION TO THEIR REGULAR SCHEDULED PAYMENT: (Y/N)",
      "aliases": [
        "split payments",
        "multiple payments",
        "extra payments",
        "partial payments"
      ]
    },
    {
      "id": "note-ndr-ndu",
      "title": "NDR/NDU (NEW DATA RECEIVED / NEW DATA UPDATED)",
      "category": "Account Servicing & Legal",
      "kbLink": "http://operations.helpdocsonline.com/new-data-ndr/ndu-manual-process",
      "kbText": "http://operations.helpdocsonline.com/new-data-ndr/ndu-manual-process",
      "instructions": "",
      "body": "New Data received reviewed by the agent in the EPIC Account:\nIncome: (Income Y/N)\nNew Email: (New Email Y/N)\nNew Phone: (New Phone Y/N)\nPay Frequency: (Pay Frequency Y/N)\nState of Residence: (State of Residence Y/N)\nDid the ACH Endpoint require an update due to State change? (ACH Endpoint Update Required Y/N/NA)\nUpdated ACH Endpoint to (if applicable): (PDS OR VIKING)",
      "aliases": [
        "ndr",
        "ndu",
        "new data",
        "address update",
        "endpoint change"
      ]
    },
    {
      "id": "note-operations-support-request",
      "title": "OPERATIONS SUPPORT REQUEST",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/operations-support-request",
      "kbText": "https://operations.helpdocsonline.com/operations-support-request",
      "instructions": "",
      "body": "The customer requested (Insert Details of the customer request)\nRequest Follow Up was submitted to Operations (Y/N)",
      "aliases": [
        "ops support",
        "escalation to ops",
        "operations request",
        "ticket"
      ]
    },
    {
      "id": "note-payment-plan",
      "title": "PAYMENT PLAN",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/settlement-payment-plan-procedure",
      "kbText": "https://operations.helpdocsonline.com/settlement-payment-plan-procedure",
      "instructions": "",
      "body": "Payment Plan has been scheduled with the following details:\nTotal Amount of Payment Plan: (Insert Total Amount of PP $XXX.XX)\nPayment Plan: Customer agreed to a total of (Insert Number of Payments X) payments in the amount of (Insert Amount of Payments $XXX.XX)\nPayment Plan Frequency: (Insert PP Frequency Weekly, Bi-weekly, Semi-Monthly, Monthly)\nPayment Method: (Insert Payment Method ACH, Debit, CC, Money Order)\nPayment Plan Start Date: (Insert Date of First Payment Due Date MM/DD/YY)\nPayment Plan End Date: (Insert Date of Last Payment Due Date MM/DD/YY)\nPAYMENT DISCLOSURE READ: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPAYMENT PLAN EMAIL SENT: (Y/N)",
      "aliases": [
        "workout plan",
        "installment plan",
        "settlement plan",
        "pay arrangement"
      ]
    },
    {
      "id": "note-pay-in-full",
      "title": "PAY IN FULL",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/set-up-pay-in-full-process",
      "kbText": "https://operations.helpdocsonline.com/set-up-pay-in-full-process",
      "instructions": "Includes live Processing Difference and Interest Fee Adjustment calculator.",
      "body": "Customer requested to Pay in Full on: (Insert Date the PIF was Requested MM/DD/YY)\nPIF Processing Date: (Insert Date when PIF will be Processed MM/DD/YY)\nPIF Amount: (Insert PIF Amount)\nPayment Method: (Insert Payment Method ACH, Debit, CC, Money Order)\nIf Payment Method is Debit Card:\n• Agent validated there is no DC Dispute Flag on the account: (Y/N)\n• Agent reviewed the Policy for utilizing bank account on file via ACH (Y/N)\nPAYMENT DISCLOSURE READ: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nNotified Customer of Pending Payment (if applicable): (Y/N)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)",
      "aliases": [
        "pif",
        "pay off",
        "pay in full",
        "paid in full",
        "settle loan"
      ]
    },
    {
      "id": "note-personal-check-payment-type",
      "title": "PERSONAL CHECK PAYMENT TYPE",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/personal-check-payment-type-pending-applications",
      "kbText": "https://operations.helpdocsonline.com/personal-check-payment-type-pending-applications",
      "instructions": "",
      "body": "Payment Type is Personal Check\nOffered ACH Rebuttal: (Y/N)\nAlternate Payment Method: (Debit Card, Cashiers Check, or Money Order)\nNotified Supervisor: (Y/N)",
      "aliases": [
        "paper check",
        "personal check",
        "check by mail"
      ]
    },
    {
      "id": "note-pif-quote-pending-existing",
      "title": "PIF QUOTE (PENDING AND EXISTING LOANS)",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/pay-off-pif-quote-process",
      "kbText": "https://operations.helpdocsonline.com/pay-off-pif-quote-process",
      "instructions": "",
      "body": "Customer Requested Pay in Full Quote\nAdvised PIF amount is: (Insert PIF Amount Quoted $XXX.XX) for pay off date of (Insert the Pay Off Date for the PIF Quote MM/DD/YY), advised customer quote is only good for the date quoted, as interest is accrued daily, and offered to set up payment for the customer.\nDid Customer Accept/Decline to Set Up PIF: (Insert Accepted/Declined)\nNotified Customer of Pending Payment (if applicable): (Y/N)",
      "aliases": [
        "quote",
        "payoff quote",
        "daily interest",
        "pif amount"
      ]
    },
    {
      "id": "note-potential-fraud-manual",
      "title": "POTENTIAL FRAUD (MANUAL PROCESS)",
      "category": "Verification & Underwriting",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Verified caller's Phone Number, Email, and SSN: (Y/N)\nThe caller provided different information than what was on file in this account: (Y/N)\nAccount information was not changed, and the provided caller information is retained for fraud investigation below: (Y/N)\nPhone Number Provided: (Y/N)\nEmail Provided: (Y/N)\nSSN Provided: (Y/N)",
      "aliases": [
        "fraud",
        "imposter",
        "identity theft",
        "suspicious caller",
        "security alert"
      ]
    },
    {
      "id": "note-reschedule-payment",
      "title": "RESCHEDULE PAYMENT",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/reschedule-a-payment-process",
      "kbText": "http://operations.helpdocsonline.com/reschedule-payment",
      "instructions": "",
      "body": "Customer Requested to Reschedule Payment from: (Insert Original Date MM/DD/YY) to (Insert Rescheduled Date MM/DD/YY).\nAdvised Customer Next Scheduled Payment is: (Insert Next Payment Date MM/DD/YY)\nCustomer Understood/Agreed: (Y/N)\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)\nRESCHEDULE PAYMENT DISCLOSURE READ: (Y/N)",
      "aliases": [
        "reschedule",
        "extension",
        "courtesy move",
        "change due date"
      ]
    },
    {
      "id": "note-rescind-processed",
      "title": "RESCIND PROCESSED",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/rescind-a-loan",
      "kbText": "https://operations.helpdocsonline.com/rescind-a-loan",
      "instructions": "",
      "body": "Customer Requested to Cancel Loan\nReason for Rescind: (Insert Reason Customer is Requesting to Rescind)\nConfirmed Funding was Received: (Confirmed Funding was Received Y/N)\nRESCIND DISCLOSURE READ: (Rescind Disclosure Read Y/N)\nPAYMENT AUTHORIZATION EMAIL SENT: (Payment Authorization Email Sent Y/N)",
      "aliases": [
        "cancel loan",
        "rescind",
        "return funds",
        "loan cancellation"
      ]
    },
    {
      "id": "note-rescind-pending",
      "title": "RESCIND PENDING",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/rescind-a-loan",
      "kbText": "https://operations.helpdocsonline.com/rescind-a-loan",
      "instructions": "",
      "body": "Customer Requested to Cancel Loan via: (Insert Communications Method Email or SMS)\nReason for Rescind: (Insert Reason Customer is Requesting to Rescind)\nWas Funding Received: (Was Funding Received Y/N)\nVerified Banking ABA / Account Numbers: (Verified Banking ABA / Account Numbers Y/N)\nRESCIND DISCLOSURE READ: (Rescind Disclosure Read Y/N)\nScheduled Follow Up Reminder for Pending Rescind: (Scheduled Follow Up Reminder for Pending Rescind Y/N)\nPAYMENT AUTHORIZATION EMAIL SENT: (Payment Authorization Email Sent Y/N)",
      "aliases": [
        "rescind pending",
        "cancel email",
        "cancel sms",
        "pending rescind"
      ]
    },
    {
      "id": "note-settlement-accepted",
      "title": "SETTLEMENT ACCEPTED",
      "category": "Settlements",
      "kbLink": "https://operations.helpdocsonline.com/supervisor-settlement-process",
      "kbText": "https://operations.helpdocsonline.com/supervisor-settlement-process",
      "instructions": "",
      "body": "The customer requested to settle the account due to: (Insert Reason for Request)\nTotal Settlement Amount: (Insert Settlement Amount $XXX.XX)\nTotal Amount Waived: (Insert Amount Waived $XXX.XX)\nOPS Manager Approved: (Insert Ops Manager Name)\nThe settlement is a one-time courtesy.",
      "aliases": [
        "settlement approved",
        "amount waived",
        "courtesy settlement",
        "manager approval"
      ]
    },
    {
      "id": "note-skip-payment",
      "title": "SKIP PAYMENT",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/skip-a-payment-process",
      "kbText": "https://operations.helpdocsonline.com/skip-a-payment-process",
      "instructions": "How to get Final Payment: Enter the Last Regular Payment Amount and the Next Scheduled Payment Amount in the calculator below to automatically sum and fill Total of Final Payment ($), or type the total directly.",
      "body": "Customer Requested to Skip Payment Date of: (Insert Date of Payment Requested to Skip MM/DD/YY).\nAdvised Payment Skipped is a one-time courtesy: (Y/N)\nAdvised Skip Payment is being Added to the Final Payment on: (Y/N) (Insert Final Payment Date MM/DD/YY) for the amount of (Insert Total of Final Payment $XXX.XX)\nAdvised Customer of the Next Payment Due Date and Amount: (Y/N)\nSKIP PAYMENT EMAIL SENT: (Y/N)",
      "aliases": [
        "skip payment",
        "skip-a-pay",
        "courtesy skip",
        "add to end of loan"
      ]
    },
    {
      "id": "note-take-a-payment",
      "title": "TAKE A PAYMENT",
      "category": "Payments & Banking",
      "kbLink": "https://operations.helpdocsonline.com/take-a-payment-process",
      "kbText": "https://operations.helpdocsonline.com/take-a-payment-process",
      "instructions": "",
      "body": "Customer Requested to Make a Payment in the Amount of: (Insert Payment Amount $XXX.XX) via (Insert Payment Method ACH/Debit) for (Insert Payment Processing Date MM/DD/YY).\nManaged Fee(s) (if applicable): (Insert Amount of Fees Managed $XXX.XX)\nPAYMENT AUTHORIZATION EMAIL SENT: (Y/N)\nPAYMENT DISCLOSURE READ: (Y/N)",
      "aliases": [
        "one time payment",
        "manual debit",
        "process payment",
        "pay today"
      ]
    },
    {
      "id": "note-top-up-manual",
      "title": "TOP UP - Manual",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/top-up-process-agent-portal-2",
      "kbText": "https://operations.helpdocsonline.com/top-up-process-agent-portal-2",
      "instructions": "",
      "body": "Customer Requested Additional Funds\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not in Debt Consolidation: (Y/N/NA)\nTop Up Qualification Amount: (Insert Top Up Qualification Amount $XXX.XX)\nTop Up Accepted Amount: (Insert Top Amount Accepted $XXX.XX)\nTerms & Conditions Read: (Y/N)\nE-Signed by Customer: (Y/N)\nFollow up Time set to: (Insert Follow Up Time)",
      "aliases": [
        "top up",
        "additional funds",
        "reloan",
        "refinance",
        "boost"
      ]
    },
    {
      "id": "note-top-up-agent-portal",
      "title": "TOP UP - Agent Portal",
      "category": "Verification & Underwriting",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Customer Requested Additional Funds\nTerms & Conditions Read: (Terms & Conditions Read Y/N)\nE-Signed by Customer: (E-Signed by Customer Y/N)\nFollow up Time set to: (Insert Follow Up Time)",
      "aliases": [
        "portal top up",
        "quick top up",
        "additional funds portal"
      ]
    },
    {
      "id": "note-top-up-call",
      "title": "TOP UP CALL",
      "category": "Call Dispositions",
      "kbLink": "https://operations.helpdocsonline.com/top-up-campaign-scripts",
      "kbText": "https://operations.helpdocsonline.com/top-up-campaign-scripts",
      "instructions": "",
      "body": "LVM: Top Up Call attempted to advise customer of Top Up eligibility.\nNVML: Inactive Call attempted to advise customer of Top Up eligibility.",
      "aliases": [
        "top up campaign",
        "outbound top up",
        "lvm top up",
        "nvml top up"
      ]
    },
    {
      "id": "note-top-up-denial-customer",
      "title": "TOP UP DENIAL (CUSTOMER)",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/top-up-process-agent-portal",
      "kbText": "https://operations.helpdocsonline.com/top-up-process-agent-portal",
      "instructions": "",
      "body": "Verified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not in Debt Consolidation: (Y/N/NA)\nCustomer was offered additional funds of: (Insert Top Up Qualification Amount $XXX.XX)\nCustomer declined the additional funds offer due to: (Insert Reason Top Up was Declined)",
      "aliases": [
        "declined top up",
        "customer declined funds",
        "refused offer"
      ]
    },
    {
      "id": "note-top-up-denial-company",
      "title": "TOP UP DENIAL (COMPANY)",
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/top-up-process-agent-portal",
      "kbText": "https://operations.helpdocsonline.com/top-up-process-agent-portal",
      "instructions": "",
      "body": "Customer Requested Additional Funds\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not in Debt Consolidation: (Y/N/NA)\nCustomer requested additional funds, advised customer they are not eligible for additional funds at this time.",
      "aliases": [
        "not eligible for top up",
        "ineligible funds",
        "company top up denial"
      ]
    },
    {
      "id": "note-verification-questions-complete",
      "title": "VERIFICATION QUESTIONS COMPLETE",
      "searchAliases": ["verification complete"],
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/store-cards",
      "kbText": "https://operations.helpdocsonline.com/stores",
      "instructions": "",
      "body": "VBT: (Y/N)\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not in Debt Consolidation: (Y/N/NA)\nVerified Banking ABA / Account Numbers: (Y/N)\nDirect Deposits: (Y/N)\nOnline Banking: (Y/N)\nEmployer: (Insert Employer Name)\nPay Frequency: (Insert Pay Frequency Weekly, Bi-Weekly, Semi-Monthly, Monthly)\nNext Pay Date: (Insert Date of Next Pay Date MM/DD/YY)\nAmount of Net Pay each Pay Check: (Insert Net Pay Amount $XXX.XX)",
      "aliases": [
        "full verification",
        "vbt",
        "complete verification",
        "underwriting questions"
      ]
    },
    {
      "id": "note-verification-questions-rc-vip-af",
      "title": "VERIFICATION QUESTIONS (RC/VIP STORES 02,11,12) (AF STORES 39, 57, 60,61, 65, 68, 73)",
      "searchAliases": ["rc vip"],
      "category": "Verification & Underwriting",
      "kbLink": "https://operations.helpdocsonline.com/store-cards",
      "kbText": "https://operations.helpdocsonline.com/stores",
      "instructions": "",
      "body": "VBT (if applicable): (Y/N)\nVerified not Military: (Y/N/NA)\nVerified not in Bankruptcy: (Y/N/NA)\nVerified not Debit Consolidation: (Y/N/NA)\nVerbally Verified Banking ABA / Account Numbers: (Y/N)\nQualification Amount: (Insert Qualification Amount $XXX.XX)\nAccepted Amount: (Insert the Amount of the Loan that the Customer Accepted $XXX.XX)\nTerms & Conditions Read: (Y/N)\nE-Signed by Customer: (Y/N)\nFollow up Time Set To: (Insert Follow-Up Time)",
      "aliases": [
        "vip stores",
        "af stores",
        "store 02",
        "store 11",
        "store 12",
        "store 39",
        "store 57",
        "store 60",
        "store 61",
        "store 65",
        "store 68",
        "store 73"
      ]
    },
    {
      "id": "note-voicemail-cs",
      "title": "VOICEMAIL CUSTOMER SERVICE",
      "category": "Call Dispositions",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Left Voicemail\nNo Voicemail Left: Mailbox Full\nNo Voicemail Left: Number Not taking calls at this time",
      "aliases": [
        "left voicemail",
        "vm cs",
        "mailbox full",
        "no voicemail"
      ]
    },
    {
      "id": "note-voicemail-collections",
      "title": "VOICEMAIL COLLECTIONS",
      "category": "Call Dispositions",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "",
      "body": "Left Voicemail\nNo Voicemail Left: Mailbox Full\nNo Voicemail Left: Number Not taking calls at this time",
      "aliases": [
        "collections vm",
        "collections voicemail",
        "outbound vm"
      ]
    },
    {
      "id": "note-voided-loan",
      "title": "VOIDED LOAN",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/void-a-loan-process",
      "kbText": "https://operations.helpdocsonline.com/void-a-loan-process",
      "instructions": "",
      "body": "Customer Requested to Cancel the Loan due to: (Insert Reason Customer is Requesting to Cancel)\nLoan Rebuttal Attempted: (Y/N)\nName of Loan Rebuttal Offered: (Payment Reduction, RC, Loan Increase, Premium Loan)\nVoided Email Sent Automatically",
      "aliases": [
        "void loan",
        "cancel before funding",
        "loan rebuttal"
      ]
    },
    {
      "id": "note-withdraw-request",
      "title": "WITHDRAW REQUEST",
      "category": "Account Servicing & Legal",
      "kbLink": "https://operations.helpdocsonline.com/withdraw-an-application",
      "kbText": "https://operations.helpdocsonline.com/withdraw-an-application",
      "instructions": "",
      "body": "Customer Requested to Withdraw the loan due to: (Insert Reason Customer is Requesting to Withdraw)\nLoan Rebuttal Attempted: (Y/N)\nWithdraw Email Sent Automatically",
      "aliases": [
        "withdraw",
        "withdraw application",
        "cancel application"
      ]
    },
    {
      "id": "note-additional-notes",
      "title": "ADDITIONAL NOTES",
      "category": "Others",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "Check one or more boxes below to include those items in the output. For Payroll Name and 1 DD approved by Sup, check the box and enter the name.",
      "body": "",
      "checklistItems": [
        { "key": "vq_vbt_prev_rep", "text": "VQ'S & VBT done by the prev representative" },
        { "key": "cx_name_tx_history", "text": "Cx's name can be found under the transaction history" },
        { "key": "verified_last_4", "text": "Verbally verified the last 4 digits of the account" },
        { "key": "verified_dd_3wc", "text": "Verified cx's DD & other info's through 3WC" },
        { "key": "routing_google", "text": "Routing # verified through google.com" },
        { "key": "tc_read_last_rep", "text": "T&C read by the last representative" },
        { "key": "bank_joint_account", "text": "Bank is a joint account" },
        { "key": "payroll_name", "prefix": "Cx's payroll name is:", "placeholder": "Enter the payroll name", "hasInput": true },
        { "key": "one_dd_sup", "prefix": "1 DD approved by Sup:", "placeholder": "Enter the sup name", "hasInput": true }
      ],
      "aliases": [
        "additional notes",
        "others",
        "checklist",
        "prev representative",
        "transaction history",
        "3wc",
        "google.com",
        "joint account",
        "payroll name",
        "1 dd approved by sup"
      ]
    },
    {
      "id": "note-ghost-call",
      "title": "GHOST CALL",
      "category": "Others",
      "kbLink": null,
      "kbText": "N/A",
      "instructions": "Select whether Ghost Call Script was provided (Y/N), who disconnected the call (AGENT or CUSTOMER), and enter any account information discussed.",
      "body": "Call connected successfully; however, no response was received from the customer after multiple attempts to establish communication.\nGhost Call Script was provided: (Y/N)\nCall was disconnected by: (AGENT OR CUSTOMER)\nAccount information discussed: (Insert information related to the call)",
      "aliases": [
        "ghost call",
        "no response",
        "disconnected",
        "agent or customer",
        "ghost call script"
      ]
    }
  ];

  return Object.freeze({
    customerFaqsData,
    epicNotesData,
  });
});
