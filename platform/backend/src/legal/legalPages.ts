/**
 * The website's legal pages (Privacy Policy, Terms, RBI Disclosure, Grievance Redressal, Fair Practice Code,
 * Cookie Policy) — the single source of their text. Served to the React pages by GET /public/legal/:slug and
 * to search engines by the SEO renderer (seo.routes.ts). Written in Markdown (tables allowed).
 *
 * BUSINESS holds the company facts the policies quote. A value left null is simply left out of the pages
 * (no "[placeholder]" is ever shown) — fill it in here when you have it and redeploy.
 */

export const BUSINESS = {
  legalName: 'Real Money Advisory Solution Pvt Ltd',
  cin: null as string | null,                       // e.g. 'U74999RJ2024PTC000000'
  gstin: null as string | null,
  email: 'info@realmoneygroups.in',
  phone: '+91 99504 88666',
  address: '101, Shyam Anukampa Tower, Ashok Marg, C-Scheme, Jaipur, Rajasthan 302001',
  supportHours: '10:00 am to 6:30 pm' as string | null,   // shown as (Mon–Sat, …)
  callHours: '10:00 am and 6:30 pm' as string | null,     // "Calls are made between …"
  creditBureau: 'TransUnion CIBIL',
  retention: '6 months' as string | null,                 // after the customer's last interaction
  grievanceOfficer: null as null | { name: string; email: string; phone: string },
  nodalOfficer: null as null | { name: string; email: string; phone: string },
  lenders: [] as Array<{ name: string; type: 'Bank' | 'NBFC'; registration: string }>,
};

export const EFFECTIVE = '03 December 2026';
export const UPDATED = '06 December 2026';

export interface LegalPage { slug: string; title: string; description: string; content: string }

const B = BUSINESS;
const contactLine = `${B.email} | ${B.phone} | ${B.address}`;

// ── 1. Privacy Policy ─────────────────────────────────────────────────────────
const privacy = `${B.legalName} ("Real Money", "we", "us"), operating realmoneygroups.in, respects your privacy. This policy explains what personal data we collect, why, how we use and share it, and the rights you have under Indian law, including the Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000 and its rules.

## 1.1 Who we are

Real Money is a Corporate Direct Selling Agent (DSA) for personal loans. We are not a bank, NBFC or lender. We help you compare offers from our lender partners and we run a free credit score check. We act as the data fiduciary for the information you give us.

## 1.2 Data we collect

| Category | Examples | When |
|---|---|---|
| Identity and contact | Name, mobile number, email, city and PIN code | Credit score check or loan enquiry |
| Financial and KYC | PAN, date of birth, employment type, monthly income, existing loans, loan amount needed | Loan comparison and application |
| Credit information | Credit score and report data from ${B.creditBureau} | Credit score check, with your consent |
| Technical | IP address, device and browser type, pages visited, cookies, advertising identifiers | Whenever you use the site |
| Communications | Calls, emails, WhatsApp and SMS messages with us | When you contact us or we contact you |

## 1.3 Why we use your data

- To run your free credit score check. This is a soft enquiry and does not reduce your score.
- To compare loan offers and match you with suitable lender partners.
- To submit your application to a lender, only after you give explicit consent for that lender.
- To contact you about your request by call, SMS, email or WhatsApp.
- To prevent fraud, meet legal duties and respond to regulators or courts.
- To improve our website and measure our advertising (see the [Cookie Policy](/cookie-policy)).

## 1.4 Consent

We collect and process your data only with your consent, given by ticking the consent box on our forms or by another clear action. Consent for the credit score check does not automatically allow us to share your data with every lender. We ask separately for each lender or partner you choose. You can withdraw consent at any time (see 1.8).

## 1.5 Who we share data with

- **Lender partners** (banks and NBFCs), only the specific partner or partners you consent to apply with.
- **Credit bureau or its licensed partner** to retrieve your score and report.
- **Service providers** such as cloud hosting, SMS and email, analytics and verification providers, under contracts that require confidentiality and security.
- **Authorities** when required by law, court order or regulation.
- We do not sell your personal data.

## 1.6 Retention

We keep your data only as long as needed for the purposes above and to meet legal duties${B.retention ? `, generally ${B.retention} after your last interaction` : ''}, unless the law requires longer. After that it is deleted or anonymised. Credit reports fetched through our website are deleted automatically 180 days after the check.

## 1.7 Security

We use reasonable safeguards such as encryption in transit, access controls and limited staff access. No system is completely secure. If a data breach affects you, we will notify you and the authorities as the law requires.

## 1.8 Your rights

- Access a summary of the data we hold about you.
- Correct or update inaccurate data.
- Request deletion of your data (subject to legal retention duties).
- Withdraw consent or object to marketing messages at any time.
- Nominate a person to exercise your rights if you cannot.
- Complain to us, and then to the Data Protection Board of India if unresolved.

To exercise these rights write to ${B.email}. We will respond within the time set out on the [Grievance Redressal](/grievance-redressal) page.

## 1.9 Children

Our services are for adults aged 18 and over. We do not knowingly collect data from minors.

## 1.10 Changes and contact

We may update this policy and will post the new date at the top. Questions: ${contactLine}.`;

// ── 2. Terms & Conditions ─────────────────────────────────────────────────────
const businessDetails = [B.legalName, B.cin, B.gstin && `GSTIN ${B.gstin}`, B.address, B.email].filter(Boolean).join(' | ');

const terms = `By using realmoneygroups.in or submitting a form, you agree to these terms. If you do not agree, please do not use the site.

## 2.1 Our role

${B.legalName} is a Corporate DSA. We introduce borrowers to our lender partners and help with comparison and documentation. **We do not lend money, and we do not approve, reject or guarantee any loan.** Every loan is offered, approved, priced and disbursed by the lender under its own terms.

## 2.2 Free credit score check

The credit score check is free to you. It is a soft enquiry and does not affect your score. The score and report come from ${B.creditBureau} and may differ from scores shown by other providers. You must give accurate details and consent before we fetch it.

## 2.3 Eligibility

- You are an Indian resident aged 18 or over.
- You give true, complete and current information.
- You are legally able to enter a loan agreement.

## 2.4 Fees

Our service is free to borrowers. We are paid a fee by lender partners. We will never ask you for advance money, processing fees or deposits to "guarantee" or "release" a loan. Any fees, interest and charges are set by the lender and shown in its key fact statement before you accept.

## 2.5 Offers and information

Interest rates, tenure, fees and eligibility shown on our site are indicative and come from lenders. They may change and are subject to the lender's credit decision. Please read the lender's agreement carefully before accepting.

## 2.6 Your responsibilities

- Do not submit false, misleading or another person's information.
- Do not misuse the site, attempt to hack it, scrape it or interfere with its operation.
- Keep any OTPs and credentials confidential and never share them with anyone claiming to be from us.

## 2.7 Communications

You agree that we and our lender partners may contact you by call, SMS, email and WhatsApp about your request, even if your number is on a Do Not Disturb list, for as long as you have an active request. You can opt out at any time by writing to us.

## 2.8 Intellectual property

The website, logo, text and design belong to ${B.legalName} or its licensors. Third-party names, such as bank and bureau names, belong to their owners and are used only to identify them.

## 2.9 Limitation of liability

To the extent the law allows, we are not liable for a lender's decision, delays, changes in offers, or loss arising from your use of the site, other than loss caused by our own gross negligence or wilful default. Nothing here limits your rights under consumer protection law.

## 2.10 Governing law and disputes

These terms are governed by the laws of India. Courts at Jaipur, Rajasthan have jurisdiction, subject to any rights you have under consumer law. Please use the [Grievance Redressal](/grievance-redressal) process first.

## 2.11 Business details

${businessDetails}`;

// ── 3. RBI Disclosure ─────────────────────────────────────────────────────────
const lenderTable = B.lenders.length
  ? ` Current partners:

| Lender | Type | Regulator / registration no. |
|---|---|---|
${B.lenders.map(l => `| ${l.name} | ${l.type} | ${l.registration} |`).join('\n')}`
  : '';

const rbi = `This page explains our regulatory position so that you know who is responsible for what.

## 3.1 Our status

${B.legalName} is a Corporate Direct Selling Agent. We are **not** a bank, a Non-Banking Financial Company, a lending service provider registered as a lender, or a financial institution regulated by the Reserve Bank of India. We do not hold deposits, give loans from our own funds, or disburse money.

## 3.2 Lender partners

We work with leading banks and NBFCs of India under written agreements. The lenders are regulated by the RBI and are responsible for credit decisions, pricing, documentation, disbursal, collection and compliance with RBI rules, including the guidelines on digital lending and fair practices.${lenderTable}

## 3.3 What you should know before applying

- The lender, not Real Money, gives you the loan agreement and a key fact statement showing the annual percentage rate, all fees, tenure and repayment schedule.
- Money is disbursed directly into your bank account by the lender and repaid directly to the lender.
- No lender or Real Money will ask you for an advance fee to approve or release a loan. Report any such request to us immediately.
- Your data is shared only with lenders you consent to apply with.
- You have a cooling-off or look-up period and rights to prepay as set by the lender in its agreement and under RBI rules.

## 3.4 Where to complain

Start with Real Money (see [Grievance Redressal](/grievance-redressal)). For a lender's decision, use the lender's grievance process. If unresolved after 30 days, you can approach the RBI Integrated Ombudsman Scheme at [cms.rbi.org.in](https://cms.rbi.org.in).

## 3.5 General disclaimer

Loan approval depends on the lender's assessment. Offers are not guaranteed. Credit scores and reports are supplied by third parties and are for information only.`;

// ── 4. Grievance Redressal ────────────────────────────────────────────────────
const officer = (o: { name: string; email: string; phone: string }) => `${o.name} · ${o.email} · ${o.phone}`;
const levels: Array<[string, string, string]> = [
  ['Customer support', `${B.email} · ${B.phone} (Mon–Sat${B.supportHours ? `, ${B.supportHours}` : ''})`, 'Acknowledge in 2 working days'],
  ...(B.grievanceOfficer ? [['Grievance Officer', officer(B.grievanceOfficer), 'Resolve within 15 working days'] as [string, string, string]] : []),
  ...(B.nodalOfficer ? [['Nodal Officer', officer(B.nodalOfficer), 'Resolve within 30 days of first complaint'] as [string, string, string]] : []),
  ['Regulator', 'RBI Integrated Ombudsman Scheme: [cms.rbi.org.in](https://cms.rbi.org.in) · Toll-free 14448', 'If unresolved after 30 days or rejected'],
];

const grievance = `We want to resolve your complaint quickly and fairly. Please follow the steps below.

## 4.1 Escalation levels

| Level | Contact | Response time |
|---|---|---|
${levels.map(([l, c, t], i) => `| ${i + 1}. ${l} | ${c} | ${t} |`).join('\n')}

## 4.2 How to complain

- Email or write to us with your name, mobile number, application date and a clear description of the problem.
- Attach screenshots or documents if you have them.
- We give you a complaint reference number and keep you updated until it is closed.
- You can ask for a written reply and the reason for our decision.

## 4.3 Data and privacy complaints

For requests to access, correct or delete your data, write to ${B.email} with the subject "Data Request". We may verify your identity first. If you are not satisfied, you can complain to the Data Protection Board of India.

## 4.4 Fraud warning

Real Money never asks for money in advance, OTPs, ATM PINs or passwords. If someone does so in our name, do not pay and report it to us and to the cybercrime helpline 1930 or [cybercrime.gov.in](https://cybercrime.gov.in).

## 4.5 Registered address

${B.address}.`;

// ── 5. Fair Practice Code ─────────────────────────────────────────────────────
const fairPractice = `This code sets out the standards we follow when we deal with you.

## 5.1 Our commitments

- **Honesty:** we describe our role and our service clearly and never promise approval, a guaranteed rate or an "instant" loan we cannot deliver.
- **Transparency:** we tell you that we are paid by lenders, and we explain that the lender sets the rate and fees.
- **Suitability:** we recommend options based on the information you give, not on which lender pays us most.
- **No hidden charges:** we do not charge you any fee, and we do not ask for advance payments.
- **Consent:** we share your data only with the lender you agree to, and we explain why.
- **Respect:** our staff and partners will not harass, threaten or pressure you, and will contact you only at reasonable hours.
- **Accuracy:** we keep our website, ads and offer information correct and up to date.

## 5.2 Communication standards

- ${B.callHours ? `Calls are made between ${B.callHours}` : 'Calls are made only at reasonable hours'} unless you ask otherwise.
- Our callers identify themselves and Real Money at the start of the call.
- We stop contacting you for marketing when you ask us to.
- Calls may be recorded for quality and training, and you will be told.

## 5.3 Responsible borrowing

- Borrow only what you can repay. Check the EMI against your monthly income.
- Read the loan agreement, the key fact statement and all charges before you accept.
- Compare the annual percentage rate, not just the interest rate.
- Late payments can reduce your credit score. Contact the lender early if you face difficulty.

## 5.4 Our staff and partners

Our team is trained on this code and on data protection. We take action against any staff member or partner who breaks it. Complaints about conduct can be sent through the [Grievance Redressal](/grievance-redressal) process.

## 5.5 Review

The Board of ${B.legalName} reviews this code at least once a year.`;

// ── 6. Cookie Policy ──────────────────────────────────────────────────────────
const cookies = `This policy explains how realmoneygroups.in uses cookies and similar technologies.

## 6.1 What cookies are

Cookies are small text files stored on your device that help a website work, remember your choices and understand how it is used.

## 6.2 Cookies we use

| Type | Purpose | Examples | Can you refuse? |
|---|---|---|---|
| Necessary | Make the site and forms work, keep it secure | Session, security | No (the site would not work) |
| Analytics | Count visits and see which pages are useful | Google Analytics | Yes |
| Advertising | Measure ads, including conversion tracking for Google Ads | Google Ads tag | Yes |
| Functional | Remember preferences such as your city | Local preferences | Yes |

## 6.3 Advertising and tracking

We use Google Ads conversion tracking to know when a visitor completes a form, such as the credit score check form. Google may set cookies for this. We do not pass your PAN, credit score or loan details to advertising platforms.

## 6.4 Managing cookies

- Change your browser settings to block or delete cookies. Some features may stop working.
- Opt out of Google Analytics with Google's [browser add-on](https://tools.google.com/dlpage/gaoptout).
- Opt out of Google's personalised ads at [adssettings.google.com](https://adssettings.google.com).

## 6.5 Third-party cookies and changes

Some cookies are set by third parties such as Google, and their own policies apply. We may update this policy and will show the date at the top. Questions: ${B.email}.`;

export const LEGAL_PAGES: LegalPage[] = [
  { slug: 'privacy-policy',      title: 'Privacy Policy',      content: privacy,      description: 'What personal data Real Money collects, why, who we share it with and your rights under the DPDP Act, 2023.' },
  { slug: 'terms-and-conditions', title: 'Terms & Conditions', content: terms,        description: 'The terms for using realmoneygroups.in, the free credit score check and Real Money\'s personal loan advisory service.' },
  { slug: 'rbi-disclosure',      title: 'RBI Disclosure',      content: rbi,          description: 'Real Money is a Corporate DSA, not a bank or NBFC. Loans are given by RBI-regulated lenders. What that means for you.' },
  { slug: 'grievance-redressal', title: 'Grievance Redressal', content: grievance,    description: 'How to raise a complaint with Real Money, response times, escalation to the RBI Ombudsman, and fraud warnings.' },
  { slug: 'fair-practice-code',  title: 'Fair Practice Code',  content: fairPractice, description: 'The standards Real Money follows with borrowers: honesty, no hidden charges, consent, respectful calls and responsible lending.' },
  { slug: 'cookie-policy',       title: 'Cookie Policy',       content: cookies,      description: 'How realmoneygroups.in uses cookies for the site, analytics and Google Ads, and how you can manage them.' },
];

export const legalPage = (slug: string) => LEGAL_PAGES.find(p => p.slug === slug) ?? null;
