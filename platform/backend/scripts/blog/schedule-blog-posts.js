// Schedules a batch of blog posts: 2 a day (10:00 and 17:00 IST), each goes live on its own at its time
// (the website only shows a PUBLISHED post once its publishedAt has passed — blog.routes.ts LIVE()).
// Posts whose slug already exists are skipped, so it is safe to run again.
//
// Run inside the backend container:
//   docker cp backend/scripts/blog realmoney-prod-backend-1:/app/blog-batch
//   docker exec -w /app realmoney-prod-backend-1 node blog-batch/schedule-blog-posts.js            (preview — changes nothing)
//   docker exec -w /app realmoney-prod-backend-1 node blog-batch/schedule-blog-posts.js --apply    (saves them as scheduled)
// Options: --start=2026-12-16 (first day, default tomorrow IST; the EMI and CIBIL-plan guides: --start=2027-01-01)   --print=<slug> (show one article's text)
//          --dry (no database at all; for checking the text locally)
const { CITIES, STATES } = require('./city-posts-data');
const { EXTRA_POSTS } = require('./extra-posts');
// Jaipur has its own landing page (/personal-loan-jaipur; nginx 301s the old blog address to it)
const SKIP = new Set(['personal-loan-in-jaipur']);

const APPLY = process.argv.includes('--apply');
const DRY = process.argv.includes('--dry');
const arg = (k) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
const AUTHOR = 'Real Money Team';
const SLOTS = ['10:00', '17:00'];   // IST

// Existing posts (live) to link to
const EXISTING = {
  eligibility: { slug: 'personal-loan-eligibility-in-india-age-salary-cibil-documents', label: 'personal loan eligibility in India' },
  lowCibil:    { slug: 'personal-loan-with-low-cibil-score-what-works-and-what-to-avoid', label: 'getting a personal loan with a low CIBIL score' },
  selfEmp:     { slug: 'personal-loan-for-self-employed-in-india-eligibility-documents-interest-rate-and-tips', label: 'personal loans for the self-employed' },
  transfer:    { slug: 'personal-loan-balance-transfer-in-india-eligibility-fees-documents-and-savings', label: 'personal loan balance transfer' },
  instant:     { slug: 'instant-personal-loan-online-how-it-works-and-how-to-apply-safely', label: 'applying for an instant personal loan safely' },
};
const link = (k) => `[${EXISTING[k].label}](/blog/${EXISTING[k].slug})`;
const list = (a) => a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0];
const pick = (arr, i) => arr[i % arr.length];

// ── City article ───────────────────────────────────────────────────────────────
const TITLES = [
  (c) => `Personal Loan in ${c.name}: Eligibility, Documents and How to Apply`,
  (c) => `How to Get a Personal Loan in ${c.name}: Interest Rates, Eligibility and Documents`,
  (c) => `Personal Loan in ${c.name}, ${STATES[c.state].name}: Rates, Eligibility and Quick Approval Tips`,
];

const ELIGIBILITY = [
  (c) => `Each lender sets its own rules, but most banks and NBFCs lending in ${c.name} look for the following:

| What lenders check | Salaried | Self-employed |
|---|---|---|
| Age | 21 to 60 years | 23 to 65 years |
| Income | A steady monthly salary (the minimum varies by lender, often ₹15,000–₹25,000) | Business running for 2–3 years, shown in ITRs |
| Work record | 1 year or more in total, a few months with the current employer | Stable business income |
| CIBIL score | 700 or above preferred, 750+ for the best rates | 700 or above preferred |`,
  (c) => `There is no single rule for everyone in ${c.name} — each lender has its own policy. In general you need:

- **Age:** 21 to 60 years if salaried, up to about 65 if self-employed.
- **Income:** a regular salary credited to your bank account, or for business owners, two to three years of income tax returns.
- **Stability:** at least a year of total work experience, or a business that has run for two years or more.
- **Credit score:** a CIBIL score of 700 or more helps; 750+ gets you the widest choice and lower rates.
- **Existing EMIs:** your total EMIs, including the new one, should usually stay under about half of your monthly income.`,
  (c) => `Lenders in ${c.name} mainly look at four things:

1. **Your age** — usually 21 to 60 for salaried applicants.
2. **Your income** — how much you earn and how regularly it comes into your bank account.
3. **Your CIBIL score** — 750 or above gives you the best offers; between 650 and 750 is workable with some lenders.
4. **Your existing EMIs** — if more than about half your income already goes to EMIs, a new loan is harder to get.

Read our detailed guide on ${link('eligibility')} for more.`,
];

const DOCUMENTS = [
  `**Salaried applicants**
- PAN card and Aadhaar card
- Latest three months' salary slips
- Six months' bank statement of your salary account
- Address proof if your current address differs from Aadhaar
- Recent passport-size photograph

**Self-employed applicants**
- PAN card and Aadhaar card
- Income tax returns for the last two to three years
- Twelve months' bank statement
- Proof of business — GST registration, Udyam certificate or shop licence`,
  `Keep these ready before you apply — it saves days:

- **Identity and address:** PAN card and Aadhaar card.
- **Income (salaried):** last three salary slips and a six-month bank statement.
- **Income (self-employed):** two to three years of ITRs, twelve months of bank statements and business proof such as GST or Udyam registration.
- **Photo:** one recent passport-size photograph.

Lenders may ask for more in some cases, such as Form 16 or a rent agreement.`,
];

const RATES = [
  (c) => `Personal loan interest rates are set by each lender, not by the city you live in. For strong profiles, bank rates generally start at around 10–11% a year, while NBFCs and app-based lenders may charge more. Your rate in ${c.name} depends mainly on your CIBIL score, your income, your employer and your existing EMIs.

Also check the **processing fee** (often 1–3% of the loan), any prepayment charges and the **annual percentage rate (APR)** in the lender's key fact statement — it shows the full cost in one number.`,
  (c) => `Two people in ${c.name} can get very different rates for the same loan amount. What moves your rate most:

- **CIBIL score:** 750+ gets the lowest rates. [Check your score free](/credit-score) before you apply.
- **Employer and income:** government, PSU and large-company employees usually get better offers.
- **Existing loans:** fewer EMIs mean less risk for the lender.

Bank rates for good profiles usually begin around 10–11% a year; NBFCs may charge more. Always compare the processing fee and the APR, not only the interest rate.`,
  (c) => `There is no fixed "${c.name} rate" — lenders price each loan on your profile. Banks typically offer rates from around 10–11% a year to borrowers with high CIBIL scores and stable incomes, and NBFCs may go higher for riskier profiles.

Before you sign, read the key fact statement: it lists the annual percentage rate, processing fee and all other charges. If your score is low, see our guide on ${link('lowCibil')}.`,
];

const APPLY_STEPS = [
  (c) => `1. **[Check your CIBIL score free](/credit-score)** — it takes about two minutes and does not affect your score.
2. **[Fill one application](/apply-now)** with your loan amount and basic details.
3. **A Real Money advisor calls you**, usually within 24 hours, and shortlists lenders that suit your profile.
4. **Submit documents once** — we handle the paperwork with the lender you choose.
5. **The lender approves and disburses** the money directly to your bank account.

Our service is free for borrowers in ${c.name}; we are paid by lenders, and we never ask you for an advance fee.`,
  (c) => `With Real Money you apply once and compare offers instead of visiting several banks in ${c.name}:

- Start by [checking your CIBIL score free](/credit-score).
- Then [apply for a personal loan](/apply-now) online in a few minutes.
- An advisor calls you to understand your need and suggests suitable banks and NBFCs.
- You choose the offer; we help with documents until the lender disburses the loan to your account.

There is no fee for borrowers, and you will never be asked to pay anything in advance.`,
];

const FAQS = (c, i) => [
  [`Can I get a personal loan in ${c.name} without visiting a bank?`, `Yes. You can apply online, share documents digitally and receive the money in your bank account. A Real Money advisor guides you on the phone throughout.`],
  [`How much personal loan can I get in ${c.name}?`, `It depends on your income, existing EMIs and credit score. Many lenders offer from about ₹50,000 up to ₹25 lakh or more; your EMIs should stay within what you can comfortably repay.`],
  pick([
    [`How fast is a personal loan approved in ${c.name}?`, `With complete documents and a good CIBIL score, many lenders approve within one to three working days; some pre-approved customers get money the same day.`],
    [`Do I need a guarantor for a personal loan in ${c.name}?`, `Usually not. Personal loans are unsecured and given on your own income and credit record. A co-applicant can help if your income alone is not enough.`],
    [`Is a CIBIL score of 650 enough for a personal loan in ${c.name}?`, `Some lenders accept it, often for a smaller amount or a higher rate. A score of 750 or more gives you the best choice — see our tips to improve it.`],
  ], i),
];

function cityArticle(c, i, publishedSiblings) {
  const st = STATES[c.state];
  const siblings = publishedSiblings.slice(-3);
  const content = `${c.intro} If you need money for ${list(c.uses.slice(0, 3))}, a personal loan is one of the quickest ways to get it — no collateral, simple paperwork and fixed EMIs.

This guide explains who can get a **personal loan in ${c.name}**, the documents you need, how interest rates work and how to apply online. Real Money helps borrowers in ${c.name} compare offers from leading banks and NBFCs — free of charge.

## Who takes personal loans in ${c.name}

${c.work} People here most often borrow for ${list(c.uses)}.

## Personal loan eligibility in ${c.name}

${pick(ELIGIBILITY, i)(c)}

## Documents required

${pick(DOCUMENTS, i)}

${c.tip.includes('self-employed') || c.tip.includes('MSME') || c.tip.includes('business') ? `Running your own business? Read our guide to ${link('selfEmp')}.` : ''}

## Personal loan interest rates in ${c.name}

${pick(RATES, i)(c)}

## How to apply for a personal loan in ${c.name}

${pick(APPLY_STEPS, i)(c)}

## Areas we serve in ${c.name}

We help borrowers across ${c.name}, including ${list(c.areas)}${st.name !== c.name ? `, and nearby towns of ${st.name}` : ' and the wider NCR'}. Everything can be done online and on the phone, so your location in the city does not matter.

## A tip for borrowers in ${c.name}

${c.tip}

## Frequently asked questions

${FAQS(c, i).map(([q, a]) => `**${q}**\n${a}`).join('\n\n')}

## Apply for a personal loan in ${c.name}

Ready to start? [Check your CIBIL score free](/credit-score), then [apply for a personal loan](/apply-now) once and compare offers from leading banks and NBFCs. Already paying a costly loan? See how a ${link('transfer')} can lower your EMI.${siblings.length ? `

**Personal loans in other cities of ${st.name}:** ${siblings.map(s => `[${s.name}](/blog/${slugFor(s)})`).join(' · ')}` : ''}`;
  return {
    slug: slugFor(c),
    title: pick(TITLES, i)(c),
    excerpt: `Need a personal loan in ${c.name}? Check eligibility, documents, interest rates and how to apply online. Compare offers from leading banks and NBFCs with Real Money — free for borrowers.`,
    content: content.replace(/\n{3,}/g, '\n\n'),
  };
}
const slugFor = (c) => `personal-loan-in-${c.slug}`;

// ── State guide (links every city of the state) ────────────────────────────────
function stateHub(key) {
  const st = STATES[key];
  const cities = CITIES.filter(c => c.state === key);
  return {
    slug: st.hubSlug,
    title: `Personal Loan in ${st.name}: City-by-City Guide to Eligibility and Applying Online`,
    excerpt: `A guide to getting a personal loan in ${st.name} — eligibility, documents and how to apply — with local guides for ${list(cities.slice(0, 4).map(c => c.name))} and more.`,
    content: `Whether you live in ${list(cities.slice(0, 3).map(c => c.name))} or a smaller town of ${st.name}, getting a personal loan works the same way: lenders look at your income, your CIBIL score and your existing EMIs — not your pin code. What differs from city to city is how people earn and why they borrow.

This guide brings together our city guides for ${st.name}. Real Money helps borrowers across the state compare personal loan offers from leading banks and NBFCs, free of charge.

## Personal loan guides for cities in ${st.name}

${cities.map(c => `- **[Personal loan in ${c.name}](/blog/${slugFor(c)})** — ${c.intro.split(/(?<=\.)\s/)[0]}`).join('\n')}

## What every borrower in ${st.name} needs

- **Age** between 21 and 60 (salaried) — up to about 65 for the self-employed.
- **Regular income** shown in your bank account, or ITRs if you run a business.
- **A good CIBIL score** — 750+ gets the best rates. [Check yours free](/credit-score).
- **Documents:** PAN, Aadhaar, salary slips or ITRs, and bank statements.

For the full checklist, read our guide on ${link('eligibility')}.

## How to apply from anywhere in ${st.name}

1. [Check your CIBIL score free](/credit-score) in about two minutes.
2. [Apply once online](/apply-now) — it takes a few minutes.
3. A Real Money advisor calls you, usually within 24 hours, and compares suitable lenders.
4. The lender you choose disburses the loan directly to your bank account.

Our service is free for borrowers, and we never ask for an advance fee. If anyone asks you to pay money to "release" a loan, do not pay and report it — read ${link('instant')}.

## Frequently asked questions

**Do interest rates differ between cities in ${st.name}?**
Not because of the city itself. Rates depend on your credit score, income, employer and existing loans.

**Can I apply if I live in a small town?**
Yes. Lenders serve the whole state; the process is online and on the phone.

**How long does approval take?**
With complete documents and a good score, many lenders approve within one to three working days.`,
  };
}

// ── The CIBIL guide (first in the queue) ───────────────────────────────────────
const CIBIL_POST = {
  slug: 'check-cibil-score-free-online',
  title: 'How to Check Your CIBIL Score Free Online (Using PAN and Mobile Number)',
  excerpt: 'Check your CIBIL score free in about 2 minutes using your name, PAN and mobile number. Learn what your score means, why a check can fail, and how to improve it.',
  content: `Your CIBIL score is the first thing a bank or NBFC looks at when you apply for a personal loan. It often decides whether you get approved, how much you can borrow and what interest rate you pay. The good news: you can **check your CIBIL score free online** in about two minutes, and checking it yourself does not lower it.

This guide explains how to check your CIBIL score using your PAN and mobile number, what the score means, why a check sometimes fails, and what to do next.

## What is a CIBIL score?

A CIBIL score is a three-digit number between **300 and 900** given by TransUnion CIBIL, one of India's credit bureaus. It sums up how you have handled credit in the past — loans, credit cards, EMIs and repayments.

Banks and NBFCs share your repayment record with the bureau regularly. The bureau turns it into your score and a detailed **credit report** listing every loan and card in your name.

## How to check your CIBIL score free (step by step)

1. Open the [free CIBIL score check](/credit-score) page.
2. Enter your **full name exactly as on your PAN card**.
3. Enter your **mobile number** — use the one registered with your bank, loans or credit cards.
4. Enter your **PAN number**.
5. Give your consent and submit.

In about two minutes you get your score and your full TransUnion CIBIL report as a PDF.

**Does checking my own score reduce it?** No. Checking your own score is a **soft enquiry** and does not affect it. Only a **hard enquiry** — made by a lender when you actually apply for a loan — is recorded and can lower your score a little.

## What is a good CIBIL score?

| CIBIL score | What it means | Chance of loan approval |
|---|---|---|
| 750 – 900 | Excellent | High, with the best interest rates |
| 700 – 749 | Good | Good, with competitive rates |
| 650 – 699 | Fair | Possible, often at a higher rate |
| 300 – 649 | Poor | Difficult — improve your score first |
| NH / -1 | No credit history | Lenders have no record to judge |

Most banks prefer **750 or above** for a personal loan. A lower score does not always mean rejection — read our guide on ${link('lowCibil')}.

## Why your CIBIL score check may fail

- **"Please try again with an alternate phone number."** The bureau found your PAN, but the mobile number is not the one on your credit record. Use the number you gave your bank when you opened your account, took a loan or got a credit card.
- **"Invalid input."** Your name does not match your PAN. Type it exactly as printed on your PAN card, including middle names, with no short forms.
- **"No credit history found."** You have never had a loan or credit card, so there is no record yet. This is common for first-time borrowers and is not the same as a bad score.

Change the detail that did not match before you try again — the same details will fail again.

## What is inside your CIBIL report?

- **Personal details** — name, date of birth, PAN, addresses and phone numbers.
- **Accounts** — every loan and credit card, with lender, amount, balance and status.
- **Payment history** — month-by-month record of on-time and late payments.
- **Enquiries** — which lenders checked your report when you applied for credit.

If you see a loan you never took or a wrong late payment, raise a dispute with CIBIL so it can be corrected.

## How to improve your CIBIL score

1. **Pay every EMI and credit card bill on time.**
2. **Use less than 30% of your credit card limit.**
3. **Don't apply for many loans at once** — each application is a hard enquiry.
4. **Keep old cards with a clean record open.**
5. **Check your report regularly** and fix errors quickly.

Most people see improvement within three to six months of steady, on-time payments.

## Frequently asked questions

**Is the CIBIL score check really free?**
Yes. Checking your score on Real Money is free, with no card or payment needed.

**Can I check my CIBIL score with just my PAN card?**
You need your PAN, your name as on PAN and the mobile number linked to your credit record.

**How often can I check my CIBIL score?**
As often as you like — checking your own score never lowers it.

**Is a CIBIL score of 650 enough for a personal loan?**
It is possible, but you may get a smaller amount or a higher rate. 750 or above gives you the best choice of lenders. See ${link('eligibility')}.

## Check your score, then compare loan offers

[Check your CIBIL score free](/credit-score) in about two minutes. When you are ready, [apply for a personal loan](/apply-now) once and compare offers from leading banks and NBFCs. It is free for borrowers, and a Real Money advisor calls you within 24 hours.`,
};

// ── Queue: CIBIL guide, then each state's cities followed by its state guide ──
function buildQueue() {
  const queue = [CIBIL_POST];
  const order = ['rajasthan', 'delhi', 'gujarat', 'mp'];
  let i = 0;
  for (const key of order) {
    const done = [];
    for (const c of CITIES.filter(x => x.state === key)) {
      queue.push(cityArticle(c, i++, done));
      done.push(c);
    }
    if (STATES[key].hubSlug) queue.push(stateHub(key));
  }
  queue.push(...EXTRA_POSTS);
  return queue.filter(p => !SKIP.has(p.slug));
}

function slotTimes(n, startDay) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const day = new Date(`${startDay}T00:00:00+05:30`);
    day.setUTCDate(day.getUTCDate() + Math.floor(k / SLOTS.length));
    const ymd = new Date(day.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10);
    out.push(new Date(`${ymd}T${SLOTS[k % SLOTS.length]}:00+05:30`));
  }
  return out;
}

(async () => {
  const queue = buildQueue();
  const printSlug = arg('print');
  if (printSlug) {
    const p = queue.find(q => q.slug === printSlug);
    if (!p) { console.log('No such slug. Slugs:\n' + queue.map(q => q.slug).join('\n')); return; }
    console.log(`# ${p.title}\n\n${p.content}`);
    return;
  }

  let db = null, existing = new Set();
  if (!DRY) {
    const { PrismaClient } = require(require('path').resolve('dist/generated/prisma-communications'));
    db = new PrismaClient();
    existing = new Set((await db.blogPost.findMany({ select: { slug: true } })).map(r => r.slug));
  }
  const todo = queue.filter(p => !existing.has(p.slug));
  const tomorrow = new Date(Date.now() + 5.5 * 3600e3 + 864e5).toISOString().slice(0, 10);
  const start = /^\d{4}-\d{2}-\d{2}$/.test(arg('start') || '') ? arg('start') : tomorrow;
  const times = slotTimes(todo.length, start);

  console.log(`${queue.length} posts in the batch, ${queue.length - todo.length} already exist, ${todo.length} to schedule from ${start} (2 a day, ${SLOTS.join(' & ')} IST)\n`);
  todo.forEach((p, k) => {
    const words = p.content.split(/\s+/).length;
    console.log(`${times[k].toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).padEnd(22)} ${String(words).padStart(5)} words  /blog/${p.slug}`);
  });
  if (!APPLY || DRY) { console.log('\nPreview only — run again with --apply to schedule them.'); if (db) await db.$disconnect(); return; }

  const { randomUUID } = require('crypto');
  for (let k = 0; k < todo.length; k++) {
    const p = todo[k];
    await db.blogPost.create({
      data: { id: randomUUID(), slug: p.slug, title: p.title, excerpt: p.excerpt.slice(0, 400), content: p.content, authorName: AUTHOR, status: 'PUBLISHED', publishedAt: times[k], createdBy: 'scheduler' },
    });
  }
  console.log(`\nScheduled ${todo.length} posts. They appear on the website at their times; see them as "Scheduled" in Admin → Blog.`);
  await db.$disconnect();
})().catch(e => { console.error(e); process.exit(1); });
