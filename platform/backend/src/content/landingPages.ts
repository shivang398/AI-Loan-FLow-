import { BUSINESS } from '../legal/legalPages';

/**
 * Long-form text for the public landing pages (/apply-now, /credit-score, /personal-loan-jaipur).
 * One source for both the page visitors see (frontend fetches GET /public/pages/:slug) and the crawler copy
 * (seo.routes.ts renders the same Markdown into index.html), so the two never drift apart.
 *
 * Keep claims in line with the rest of the site: Real Money is a DSA, the lender sanctions and prices the loan,
 * rates are indicative, no approval guarantees. The FAQs also go out as FAQPage JSON-LD.
 */

export interface LandingContent {
  slug: string;
  title: string;          // <title>
  description: string;    // meta description, a complete sentence under ~155 characters
  eyebrow: string;
  h1: string;
  content: string;        // Markdown, body headings start at ##
  faqs: Array<[string, string]>;
  updated: string;        // "last reviewed" date shown on the page
}

const B = BUSINESS;
const HOURS = B.supportHours ? `Monday to Saturday, ${B.supportHours}` : 'Monday to Saturday';
const UPDATED = '16 December 2026';

const RATES_TABLE = `| Type of lender | Indicative interest rate (p.a.) | Who usually gets it |
|---|---|---|
| Banks | from about 10.5% | CIBIL 750+, salaried with a reputed employer, low existing EMIs |
| NBFCs | about 12% to 24% | Good scores, self-employed borrowers, smaller towns, faster processing |
| Digital lenders and apps | about 16% to 36% | Small, short loans; thinner credit history |`;

const EMI_TABLE = `| Loan amount | Rate | Tenure | Monthly EMI | Total interest |
|---|---|---|---|---|
| ₹1,00,000 | 12% | 2 years | ₹4,707 | ₹12,976 |
| ₹3,00,000 | 12% | 3 years | ₹9,964 | ₹58,715 |
| ₹5,00,000 | 11% | 5 years | ₹10,871 | ₹1,52,273 |
| ₹5,00,000 | 14% | 5 years | ₹11,634 | ₹1,98,048 |
| ₹10,00,000 | 11% | 5 years | ₹21,742 | ₹3,04,545 |`;

const DOCUMENTS = `- **Identity and address:** PAN card and Aadhaar card
- **Income, salaried:** last 3 months' salary slips
- **Income, self-employed:** last 2 years' ITR, and GST returns if you are registered
- **Bank statement:** last 6 months, from the account your salary or business income comes into
- **Photograph:** one recent passport-size photo (most lenders take it digitally)`;

// ── /apply-now ──────────────────────────────────────────────────────────────────
const APPLY_NOW: LandingContent = {
  slug: 'apply-now',
  title: 'Apply for a Personal Loan in Jaipur | Real Money',
  description: 'Apply once and compare personal loan offers from leading banks and NBFCs, from 10.50% p.a. and up to ₹50 lakh. Free for borrowers.',
  eyebrow: 'Personal loans · Jaipur',
  h1: 'Apply for a personal loan',
  updated: UPDATED,
  content: `## What you can get

- **Loan amount:** from about ₹50,000 up to ₹50 lakh, depending on your income and the lender
- **Interest rate:** from 10.50% p.a. for strong profiles; the lender sets your final rate
- **Tenure:** usually 1 to 5 years, some lenders go up to 7
- **Collateral:** none. A personal loan is unsecured
- **Time:** approval in 24 to 48 hours once your documents are complete

## Who can apply

Each bank and NBFC sets its own rules, but most look for:

1. **Age** between 21 and 60 years (up to 65 at the end of the loan for some lenders)
2. **Steady income.** Salaried borrowers usually need a monthly take-home of ₹15,000 to ₹25,000 or more; self-employed borrowers need at least 2 years of ITR
3. **A CIBIL score of about 700 or above.** 750+ gets the best rates. [Check your CIBIL score free](/credit-score) if you are not sure
4. **Existing EMIs** that take less than about half of your monthly income

## Documents to keep ready

${DOCUMENTS}

Your advisor gives you the exact list for the lender you choose, so you never collect papers you don't need.

## How it works

1. **Fill the form below.** It takes about a minute: your name, mobile, city, income and the amount you need.
2. **We check your eligibility** against the lending rules of our partner banks and NBFCs: your income, existing EMIs and credit report.
3. **An advisor calls you within 24 hours** with the offers that fit, explains the rate, fees and EMI of each, and you choose.
4. **We handle the paperwork** with the lender until the money reaches your bank account.

## What it costs you

Nothing to us. Real Money is a Direct Selling Agent (DSA): the lender pays us after your loan is disbursed. The lender's own charges, mainly the interest rate and a processing fee (often 1% to 3% of the loan plus GST), are shown to you in writing before you accept an offer.

## Interest rates at a glance

${RATES_TABLE}

These are typical ranges in December 2026, not an offer. Your rate depends on your credit score, income, employer and existing loans.

## Example EMIs

${EMI_TABLE}

Read more in our guide to [personal loan eligibility in India](/blog/personal-loan-eligibility-in-india-age-salary-cibil-documents), or see [personal loans in Jaipur](/personal-loan-jaipur) for local details.`,
  faqs: [
    ['Is it free to apply through Real Money?', 'Yes. You pay Real Money nothing. The lender pays us after your loan is disbursed. The lender\'s own interest and processing fee are shown to you before you accept.'],
    ['Does applying lower my CIBIL score?', 'Filling this form does not. A lender checks your credit report only when you choose to apply with it, and we compare offers first so you avoid applying at many lenders one after another.'],
    ['How soon will I get the money?', 'An advisor calls you within 24 hours. Once your documents are complete, approval usually takes 24 to 48 hours and disbursal follows soon after.'],
    ['Can self-employed people apply?', 'Yes. Self-employed borrowers usually need 2 years of ITR and 6 months of bank statements. See our guide to personal loans for the self-employed.'],
    ['Which lenders do you work with?', 'Leading banks and NBFCs regulated by the Reserve Bank of India. Your advisor tells you the name of the lender before you apply, and the loan agreement is always with that lender.'],
  ],
};

// ── /credit-score ───────────────────────────────────────────────────────────────
const CREDIT_SCORE: LandingContent = {
  slug: 'credit-score',
  title: 'Check Your CIBIL Score Free | Real Money',
  description: 'Get your TransUnion CIBIL score and report free in about 2 minutes. It is a soft check, so it does not lower your score.',
  eyebrow: 'Free credit report',
  h1: 'Check your CIBIL score free',
  updated: UPDATED,
  content: `## What a CIBIL score is

Your CIBIL score is a three-digit number from **300 to 900** made by TransUnion CIBIL, India's largest credit bureau. It sums up how you have repaid loans and credit cards. Banks and NBFCs look at it first when you apply for a loan: the higher it is, the easier the approval and the lower the rate.

## What your score means

| Score | What lenders think | What to expect |
|---|---|---|
| 750 to 900 | Excellent | Best rates, quick approval, higher amounts |
| 700 to 749 | Good | Approval with most lenders, slightly higher rates |
| 650 to 699 | Fair | Fewer lenders, higher rates, smaller amounts |
| 300 to 649 | Low | Hard to get an unsecured loan; improve it first |
| NH or -1 | No history | You have no loan or card yet; some lenders still lend |

## What you need

- **Your name exactly as on your PAN card**
- **Your PAN number**
- **The mobile number linked to your loans or credit cards.** CIBIL matches it with its records. If it does not match, try the number registered with your bank

## Why checking here is safe

- **It is a soft check.** Checking your own score never lowers it. Only a lender's check when you apply for credit counts as a hard enquiry
- **It is free.** No card, no payment, no subscription
- **You get the full report as a PDF** in about 2 minutes, with your score, your loans and cards, and your repayment history
- **Your data is used only for this check** and is deleted automatically after 180 days. Read our [privacy policy](/privacy-policy)

## What affects your score

1. **Repayment history.** Paying every EMI and card bill on time matters most. One payment 30+ days late can pull your score down for months
2. **Credit utilisation.** Using more than about 30% of your credit card limit lowers your score
3. **Credit mix.** A mix of secured loans (home, car) and unsecured credit (cards, personal loans) helps
4. **Hard enquiries.** Many loan applications in a short time look risky to lenders
5. **Age of credit.** Older accounts in good standing help, so avoid closing your oldest card

## How to improve a low score

- Pay overdue EMIs and card bills, and set up auto-pay so it doesn't happen again
- Keep card usage under 30% of the limit
- Check your report for mistakes (a loan you closed still showing open, a loan that isn't yours) and raise a dispute with CIBIL
- Don't apply at many lenders at once. Compare first, then apply once
- If you have no history, a small secured card against a fixed deposit builds one in 6 to 12 months

Most people see a real improvement within 3 to 6 months of steady on-time payments. Our guide on [personal loans with a low CIBIL score](/blog/personal-loan-with-low-cibil-score-what-works-and-what-to-avoid) explains your options in the meantime.

## After you check

If your score is 700 or above, you can [apply for a personal loan](/apply-now) and compare offers from leading banks and NBFCs with one application. A Real Money advisor calls you within 24 hours.`,
  faqs: [
    ['Does checking my CIBIL score lower it?', 'No. Checking your own score is a soft enquiry and never affects it. Only a lender\'s check when you apply for a loan or card is a hard enquiry.'],
    ['What is a good CIBIL score for a personal loan?', '750 or above gets you the best rates and the most lenders. Many lenders approve from about 700. Below 650, an unsecured loan is hard to get.'],
    ['Why did my check say the mobile number did not match?', 'CIBIL matches your PAN with the mobile number on your loan and card records. Try again with the number registered with your bank or on your loans and credit cards.'],
    ['What does NH or -1 mean?', 'It means you have no credit history yet, usually because you have never had a loan or credit card. It is not a bad score, and some lenders still lend to first-time borrowers.'],
    ['How often is my CIBIL score updated?', 'Lenders report to CIBIL every month, so your score usually changes within 30 to 45 days of a payment or a new loan.'],
  ],
};

// ── /personal-loan-jaipur ───────────────────────────────────────────────────────
const JAIPUR: LandingContent = {
  slug: 'personal-loan-jaipur',
  title: 'Personal Loan in Jaipur: Rates & Eligibility | Real Money',
  description: 'Compare personal loans in Jaipur from leading banks and NBFCs, from 10.50% p.a. Free advice from a local advisor in C-Scheme.',
  eyebrow: 'Personal loans · Jaipur, Rajasthan',
  h1: 'Personal loan in Jaipur',
  updated: UPDATED,
  content: `Need a personal loan in Jaipur for a wedding, a medical bill, home repairs or to pay off costly debt? Real Money is a loan advisory based in C-Scheme, Jaipur. You apply once, we compare offers from leading banks and NBFCs, and a local advisor helps you until the money reaches your account. Our service is free for borrowers.

## Personal loan in Jaipur at a glance

| | |
|---|---|
| Interest rate | from 10.50% p.a. (set by the lender) |
| Loan amount | about ₹50,000 to ₹50 lakh |
| Tenure | 1 to 5 years, up to 7 with some lenders |
| Processing fee | often 1% to 3% of the loan, plus GST |
| Collateral | none |
| Approval | 24 to 48 hours once documents are complete |
| Our fee | nil. The lender pays us |

## Interest rates for Jaipur borrowers

Lenders don't charge more or less because you live in Jaipur. Your rate depends on your CIBIL score, your income, who you work for and the EMIs you already pay. As a guide:

${RATES_TABLE}

These are indicative ranges in December 2026, not an offer. Your advisor shows you the actual rate, fee and EMI from each lender before you choose.

## Eligibility

Most banks and NBFCs lending in Jaipur look for:

1. **Age:** 21 to 60 years
2. **Income:** a monthly take-home of about ₹15,000 to ₹25,000 or more if salaried; 2 years of ITR if self-employed
3. **CIBIL score:** about 700 or above, 750+ for the best rates. [Check yours free](/credit-score)
4. **Existing EMIs:** together with the new EMI, usually no more than about half your monthly income
5. **Job stability:** usually at least 6 months with your current employer and 1 to 2 years of total experience

**Government employees** in Rajasthan, including state and central government staff, teachers and PSU employees, often get lower rates and higher amounts because their income is steady. **Self-employed borrowers**, from shop owners in Johari Bazaar to textile and handicraft businesses in Sanganer, are judged mainly on their ITR and bank statements. See our guide for [personal loans for the self-employed](/blog/personal-loan-for-self-employed-in-india-eligibility-documents-interest-rate-and-tips).

## Documents needed in Jaipur

${DOCUMENTS}

If your address in your Aadhaar is outside Jaipur, keep a rent agreement or a utility bill for your current Jaipur address. Some lenders ask for it.

## EMI examples

${EMI_TABLE}

A worked example: Priya is a 29-year-old school teacher in Mansarovar. She takes home ₹45,000 a month and pays a ₹6,000 car EMI. She needs ₹3,00,000 for her sister's wedding. At 12% for 3 years her EMI is ₹9,964, so her two EMIs together come to about ₹16,000, around 35% of her income. That is comfortably within what lenders allow. *This is an illustration, not an offer.*

## How to apply in Jaipur

1. **[Fill the short application](/apply-now)** online, or call or WhatsApp us on ${B.phone}.
2. **We check your eligibility** against the rules of our partner banks and NBFCs.
3. **Your advisor calls you within 24 hours** with the offers that fit and explains each one.
4. **Documents are collected** online or at our office, and we follow up with the lender until disbursal.

## Tips to get approved faster

- **Check your CIBIL score first** and fix any mistakes in your report before you apply
- **Apply once, not everywhere.** Several applications in a few weeks lower your score and make lenders cautious
- **Keep your documents ready**, and make sure your name and date of birth match on PAN, Aadhaar and your bank account
- **Show all your income.** Rent, a working spouse as co-applicant, or regular incentives can raise the amount you qualify for
- **Close small loans or card dues** you can clear, so your existing EMIs take a smaller share of your income
- **Pick a sensible tenure.** A longer tenure lowers the EMI and helps approval, but costs more interest

## Areas we serve in Jaipur

We help borrowers across Jaipur, including C-Scheme, Malviya Nagar, Vaishali Nagar, Mansarovar, Jagatpura, Raja Park, Tonk Road, Sanganer, Pratap Nagar, Jhotwara, Sodala, Bani Park, Shyam Nagar, Durgapura, Sitapura and Mahindra World City, and towns nearby such as Chomu, Bagru and Chaksu. Most of the process happens on the phone and online, so you rarely need to visit.

## Visit our office

**Real Money**, ${B.address}
Phone and WhatsApp: ${B.phone} · Email: ${B.email}
Office hours: ${HOURS}

## Common reasons people in Jaipur borrow

- **Weddings,** which in Jaipur often run over several days and cost more than planned
- **Medical bills** at private hospitals when insurance falls short
- **Home repairs and renovation**, including before the monsoon
- **Education and coaching fees**
- **Paying off credit cards** or a costlier loan with one cheaper personal loan. See our guide to [personal loan balance transfer](/blog/personal-loan-balance-transfer-in-india-eligibility-fees-documents-and-savings)

## Stay safe from loan fraud

Real Money never asks for a fee before your loan is sanctioned, and never asks for your OTP, card PIN or net-banking password. The loan agreement is always with an RBI-regulated bank or NBFC that we name before you apply. If anyone asks you to pay an "approval" or "file charge" to get a loan, it is a fraud. Read more on [applying for an instant personal loan safely](/blog/instant-personal-loan-online-how-it-works-and-how-to-apply-safely).

Also in Rajasthan: personal loans in [Jodhpur](/blog/personal-loan-in-jodhpur), [Udaipur](/blog/personal-loan-in-udaipur), [Kota](/blog/personal-loan-in-kota) and [Ajmer](/blog/personal-loan-in-ajmer).`,
  faqs: [
    ['What is the interest rate on a personal loan in Jaipur?', 'Rates start from about 10.50% a year at banks for strong profiles. NBFCs usually charge about 12% to 24%. Your actual rate depends on your CIBIL score, income, employer and existing EMIs.'],
    ['How much personal loan can I get in Jaipur?', 'From about ₹50,000 up to ₹50 lakh. The amount depends mainly on your income and existing EMIs: lenders usually keep all your EMIs within about half your monthly income.'],
    ['What is the minimum salary for a personal loan in Jaipur?', 'Many lenders start at a monthly take-home of ₹15,000 to ₹25,000. Some banks need more for their lowest rates.'],
    ['Can I get a personal loan in Jaipur with a low CIBIL score?', 'It is harder. Some NBFCs lend from about 650 at higher rates, or with a co-applicant. Below that, improving your score first usually saves you money.'],
    ['Do I need to visit your office?', 'No. Most borrowers apply online and share documents digitally. You are welcome to visit our C-Scheme office if you prefer to meet your advisor.'],
    ['Does Real Money charge any fee?', 'No. Our service is free for borrowers. The lender pays us after your loan is disbursed.'],
  ],
};

export const LANDING_PAGES: LandingContent[] = [APPLY_NOW, CREDIT_SCORE, JAIPUR];
export const landingPage = (slug: string) => LANDING_PAGES.find(p => p.slug === slug) ?? null;

/** The page text with its FAQ section, as Markdown (questions as ### headings) */
export const landingMarkdown = (p: LandingContent) =>
  `${p.content}\n\n## Frequently asked questions\n\n${p.faqs.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}`;
