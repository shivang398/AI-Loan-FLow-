// Guides that the existing posts refer to (an EMI guide and a CIBIL-improvement guide). Added to the batch by
// schedule-blog-posts.js; schedule them after the city guides with --start=2027-01-01.

const EMI_POST = {
  slug: 'personal-loan-emi-calculator-how-emi-is-calculated',
  title: 'Personal Loan EMI Calculator: How EMI Is Calculated, with Examples',
  excerpt: 'Learn how a personal loan EMI is calculated, see worked examples for ₹1 lakh to ₹10 lakh, and find out how rate and tenure change what you pay in total.',
  content: `Before you take a personal loan, the one number you must be comfortable with is your **EMI**: the fixed amount that leaves your bank account every month until the loan is repaid. This guide shows how the EMI is worked out, gives ready examples and explains how to bring it down.

## What an EMI is

EMI stands for **Equated Monthly Instalment**. Each EMI has two parts:

- **Interest** on the amount you still owe
- **Principal**, the part that reduces your loan

In the early months most of your EMI is interest. As the loan balance falls, more of each EMI goes to the principal. The EMI itself stays the same throughout, unless you prepay or the lender changes a floating rate.

## The EMI formula

Banks and NBFCs use the same formula:

**EMI = P × r × (1 + r)^n ÷ ((1 + r)^n − 1)**

- **P** is the loan amount
- **r** is the monthly interest rate: the yearly rate divided by 12, then by 100. For 12% a year, r = 0.01
- **n** is the number of monthly instalments: 5 years = 60

You don't need to do this by hand. The [EMI calculator on our Jaipur page](/personal-loan-jaipur) works it out as you move the sliders.

## Worked example

You borrow **₹5,00,000 at 11% a year for 5 years**:

- r = 11 ÷ 12 ÷ 100 = 0.009167
- n = 60
- EMI = **₹10,871**
- Total paid over 5 years = ₹6,52,273, so the **total interest is ₹1,52,273**

## EMI examples at a glance

| Loan amount | Rate | Tenure | Monthly EMI | Total interest |
|---|---|---|---|---|
| ₹1,00,000 | 12% | 1 year | ₹8,885 | ₹6,619 |
| ₹1,00,000 | 12% | 2 years | ₹4,707 | ₹12,976 |
| ₹2,00,000 | 13% | 3 years | ₹6,739 | ₹42,596 |
| ₹3,00,000 | 12% | 3 years | ₹9,964 | ₹58,715 |
| ₹5,00,000 | 11% | 3 years | ₹16,369 | ₹89,297 |
| ₹5,00,000 | 11% | 5 years | ₹10,871 | ₹1,52,273 |
| ₹10,00,000 | 11% | 5 years | ₹21,742 | ₹3,04,545 |

## How the interest rate changes what you pay

The same ₹5,00,000 loan over 5 years at different rates:

| Rate | Monthly EMI | Total interest |
|---|---|---|
| 10.5% | ₹10,747 | ₹1,44,817 |
| 14% | ₹11,634 | ₹1,98,048 |
| 18% | ₹12,697 | ₹2,61,803 |
| 24% | ₹14,384 | ₹3,63,039 |

Going from 10.5% to 24% costs you over **₹2 lakh more** on the same loan. That is why your CIBIL score and comparing lenders matter so much. A better score gets you a lower rate. See our [free CIBIL score check](/credit-score).

## Longer tenure: lower EMI, more interest

On ₹5,00,000 at 11%, a 3-year loan costs ₹16,369 a month and ₹89,297 in interest. Stretching it to 5 years drops the EMI to ₹10,871 but raises the interest to ₹1,52,273. Choose the shortest tenure whose EMI you can pay comfortably every month, even in a tight month.

## How much EMI can you afford?

Lenders look at your **FOIR** (fixed obligations to income ratio): all your EMIs, including the new one, divided by your monthly take-home pay. Most lenders want this under about **50%**, and some prefer 40%.

Example: you take home ₹50,000 and already pay a ₹7,000 bike EMI. At 50% FOIR, your total EMIs can be about ₹25,000, so a new EMI of up to about ₹18,000 is possible. Read more about [personal loan eligibility in India](/blog/personal-loan-eligibility-in-india-age-salary-cibil-documents).

## Ways to bring your EMI down

1. **Improve your CIBIL score before applying.** Even a 1 to 2% lower rate saves thousands
2. **Compare lenders** instead of taking the first offer
3. **Borrow only what you need.** The processing fee is a percentage of the loan
4. **Prepay when you can.** Many lenders allow part-prepayment after 6 to 12 months; check the charges first
5. **Move a costly loan** to a cheaper lender with a [personal loan balance transfer](/blog/personal-loan-balance-transfer-in-india-eligibility-fees-documents-and-savings)

## Frequently asked questions

**Does my EMI change during the loan?**
Most personal loans have a fixed rate, so the EMI stays the same. It changes only if you prepay part of the loan or the loan has a floating rate.

**When is the first EMI deducted?**
Usually on a fixed date in the month after disbursal. Some lenders charge "broken period interest" for the days between disbursal and your first EMI date.

**What happens if I miss an EMI?**
The lender charges a late fee and reports the delay to the credit bureaus, which lowers your CIBIL score. If you expect to miss one, talk to your lender before the due date.

**Is it better to choose a lower EMI or a shorter tenure?**
A shorter tenure saves interest. Choose the shortest tenure whose EMI still leaves room in your monthly budget.

## Get your exact EMI

Rates differ from lender to lender. [Apply once with Real Money](/apply-now) and an advisor shows you the actual rate, fee and EMI from each lender before you choose. Our service is free for borrowers.`,
};

const CIBIL_PLAN_POST = {
  slug: 'how-to-improve-cibil-score-90-day-plan',
  title: 'How to Improve Your CIBIL Score: A 90-Day Plan',
  excerpt: 'A practical 90-day plan to improve your CIBIL score: fix errors in your report, clear overdue payments, lower card usage and avoid the mistakes that pull your score down.',
  content: `A low CIBIL score can mean a rejected loan or a much higher interest rate. The good news: your score is not fixed. Lenders report to the credit bureaus every month, so steady habits start to show within weeks. Here is a simple 90-day plan.

## First, know where you stand

Your CIBIL score runs from **300 to 900**. Most lenders want about **700 or more** for a personal loan, and 750+ gets the best rates. Start by [checking your CIBIL score free](/credit-score). It is a soft check, so it does not lower your score, and you get the full report as a PDF.

## Days 1 to 7: read your report and fix errors

Go through every account in your report:

- **Loans you closed that still show as open** or with an amount due
- **Loans or cards that are not yours**, which may be a mistake or fraud
- **Late payments you know were paid on time**
- **Wrong personal details**: name spelling, date of birth, PAN, address

If anything is wrong, raise a dispute on the TransUnion CIBIL website, and also ask the lender concerned to correct it. CIBIL usually resolves disputes within about 30 days once the lender confirms.

## Days 1 to 30: clear what is overdue

Overdue amounts hurt your score the most. Pay any overdue EMI or card bill first, starting with the oldest.

- If you cannot pay in full, call the lender and ask for a repayment plan
- **Avoid "settling" a loan for less than you owe if you can.** A settled account stays on your report for years and lenders treat it almost like a default. If you have already settled one, paying the remaining amount and asking the lender to mark it "closed" helps
- Set up **auto-pay** for every EMI and at least the minimum due on each card, so nothing is late again

## Days 1 to 90: bring card usage under 30%

Your **credit utilisation** is the share of your card limits that you use. Using ₹45,000 of a ₹50,000 limit (90%) lowers your score even if you pay in full each month.

- Keep the balance on each card under **30% of its limit**
- Pay the card bill before the statement date, so a lower balance is reported
- If you have a good record, ask your bank for a higher limit, and don't spend more because of it

## Days 30 to 90: don't apply for new credit

Every loan or card application lets the lender run a **hard enquiry**, and several in a short time make you look desperate for credit. For these 90 days:

- Don't apply for new loans or cards
- Ignore "pre-approved" offers that need a full application
- When you are ready to borrow, compare offers first and apply once. [Real Money does this for you](/apply-now) with one application

## Building a score from nothing

If your report shows **NH or -1**, you have no credit history yet. To build one:

- Take a **secured credit card against a fixed deposit**; most banks give one easily
- Use it for small purchases and pay the full bill every month
- After 6 to 12 months you will have a score, often a good one

## Mistakes that pull your score down

- Paying only the minimum due on cards for months
- Closing your oldest credit card. It shortens your credit history
- Being a guarantor or co-applicant on a loan that someone else doesn't repay. It shows on your report too
- Many loan or card applications within a few weeks

## How long does it take?

- **Errors corrected:** often 30 to 45 days
- **Overdue cleared and card usage lowered:** a visible rise in 1 to 3 months
- **Recovering from a default or settlement:** usually 12 months or more of clean repayment

Check your score again after 60 to 90 days to see the change.

## Frequently asked questions

**Does checking my own CIBIL score lower it?**
No. Checking your own score is a soft enquiry. Only a lender's check when you apply counts as a hard enquiry.

**Can I remove a late payment from my CIBIL report?**
Only if it is a mistake. A genuine late payment stays on your report, but its effect fades as you build a record of on-time payments.

**How quickly can I go from 650 to 750?**
With no defaults and steady on-time payments, many people gain 50 to 100 points in 6 to 12 months. Fixing a large error can raise it faster.

**Can I get a personal loan while I improve my score?**
Sometimes, at a higher rate or with a co-applicant. Read our guide on [personal loans with a low CIBIL score](/blog/personal-loan-with-low-cibil-score-what-works-and-what-to-avoid).

## Next step

[Check your CIBIL score free](/credit-score) today and start the plan. When your score is ready, [apply once with Real Money](/apply-now) to compare offers from leading banks and NBFCs. Our service is free for borrowers.`,
};

module.exports = { EXTRA_POSTS: [EMI_POST, CIBIL_PLAN_POST] };
