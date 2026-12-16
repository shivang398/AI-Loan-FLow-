import { Router, Request, Response } from 'express';
import { commsDb } from '../config/prisma';
import { relatedPosts, LIVE, isLive } from './blog.routes';
import { LEGAL_PAGES, legalPage, EFFECTIVE, UPDATED } from '../legal/legalPages';
import { landingPage, landingMarkdown } from '../content/landingPages';

/**
 * Server-side page metadata for the public website (technical SEO).
 *
 * The site is a single-page app: without this, every URL is served the homepage's <title>, description,
 * canonical and preview tags, and crawlers / link previews (WhatsApp, LinkedIn, Facebook, X — none run
 * JavaScript) see the homepage for every blog post. nginx (SSI, see frontend/nginx.conf.template) asks this
 * router for the right <head> tags and a readable <body> fallback for /blog, /blog/:slug and /careers and
 * places them into index.html before sending it. React then takes over as usual.
 *
 *   GET /public/seo/head/blog/some-post   → <title>, meta description, canonical, Open Graph, JSON-LD
 *   GET /public/seo/body/blog/some-post   → the article as plain HTML (replaced by React on load)
 *
 * Everything from the database is HTML-escaped; JSON-LD has "<" escaped so it can't close the script tag.
 */

const SITE = 'https://realmoneygroups.in';
const OG_IMAGE = `${SITE}/og-image.png`;
const BUSINESS_ID = `${SITE}/#business`;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const jsonLd = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
/** Like clip, but ends on a whole word */
const clipWords = (s: string, n: number) => {
  if (s.length <= n) return s;
  const cut = s.slice(0, n - 1);
  const sp = cut.lastIndexOf(' ');
  return `${(sp > n * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,;:.—-]+$/, '')}…`;
};

/**
 * Meta description: whole sentences that fit (search results cut at ~155 characters), never a trailing "…".
 * If the first sentences are too short to be useful, cut at a word and end the sentence there.
 */
export function metaDescription(s: string, n = 155): string {
  const text = s.replace(/\s+/g, ' ').trim();
  if (text.length <= n) return text;
  let out = '';
  for (const sentence of text.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? []) {
    if ((out + sentence).trim().length > n) break;
    out += sentence;
  }
  out = out.trim();
  if (out.length >= 90) return out;
  let cut = text.slice(0, n);
  cut = cut.slice(0, cut.lastIndexOf(' '));
  const clause = Math.max(cut.lastIndexOf(','), cut.lastIndexOf(';'), cut.lastIndexOf(':'));
  if (clause >= 100) cut = cut.slice(0, clause);   // end on a whole list item, not half of one
  for (let k = 0; k < 3; k++) cut = cut.replace(/[\s,;:—–-]+$/, '').replace(/\s+(and|or|the|a|an|to|of|for|with|how|in|on|your|at|is|are)$/i, '');
  return /[.!?]$/.test(cut) ? cut : `${cut}.`;
}

/** <title> for a post: short titles get the brand; long ones use the part before the colon (Google cuts at ~60) */
export function seoTitle(t: string): string {
  if (t.length <= 46) return `${t} | Real Money`;
  if (t.length <= 65) return t;
  const head = t.split(/:\s| — /)[0].trim();
  if (head.length <= 46) return `${head} | Real Money`;
  return head.length <= 65 ? head : clipWords(t, 65);
}

/** A line that is only a bold question ("**Is it free?**") is an FAQ question: make it a ### heading */
export const questionsToHeadings = (md: string) => md.replace(/^[ \t]*\*\*([^*\n]+\?)\*\*[ \t]*$/gm, '### $1');

/**
 * FAQ pairs from Markdown (for FAQPage JSON-LD): the ### questions under a "Frequently asked questions" / "FAQ"
 * heading, up to the next ## heading. Without such a heading: every ### heading that ends in "?".
 */
export function extractFaqs(md: string): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  let lines = questionsToHeadings(md.replace(/\r\n?/g, '\n')).split('\n');
  const start = lines.findIndex(l => /^#{1,3}\s+(frequently asked questions|faqs?)\b/i.test(l));
  if (start >= 0) {
    const end = lines.findIndex((l, k) => k > start && /^#{1,2}\s/.test(l));
    lines = lines.slice(start + 1, end < 0 ? undefined : end);
  }
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^###\s+(.+\?)\s*$/);
    if (!m) continue;
    const answer: string[] = [];
    for (let j = i + 1; j < lines.length && !/^#{1,6}\s/.test(lines[j]); j++) answer.push(lines[j]);
    const a = plainText(answer.join('\n'));
    if (a) out.push([plainText(m[1]), a]);
  }
  return out.slice(0, 12);
}

const faqLd = (faqs: Array<[string, string]>, id: string) => ({
  '@type': 'FAQPage',
  '@id': id,
  mainEntity: faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

/** Inline Markdown → safe HTML: **bold**, *italic*, [text](link). Input is escaped first. */
function inline(text: string): string {
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label: string, href: string) =>
      /^(https?:\/\/|\/|#|mailto:)/i.test(href.replace(/&amp;/g, '&')) ? `<a href="${href}">${label}</a>` : label);
}

/**
 * Small, safe Markdown → HTML for the crawler fallback (headings, lists, quotes, paragraphs, rules).
 * The page the visitor actually sees is rendered by react-markdown; this only has to be readable and correct.
 * Body headings start at h2 — the post title is the page's only h1 (same as the React page).
 */
export function markdownToHtml(md: string): string {
  const out: string[] = [];
  let para: string[] = [];
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null;
  const flushPara = () => { if (para.length) { out.push(`<p>${para.map(inline).join('<br>')}</p>`); para = []; } };
  const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.tag}>`); list = null; } };

  for (const raw of questionsToHeadings(md.replace(/\r\n?/g, '\n')).split('\n')) {
    const line = raw.trim();
    let m: RegExpMatchArray | null;
    if (!line) { flushPara(); flushList(); continue; }
    if ((m = line.match(/^(#{1,6})\s+(.*)$/))) {
      flushPara(); flushList();
      const level = Math.min(4, Math.max(2, m[1].length));
      out.push(`<h${level}>${inline(m[2].replace(/\s*#+$/, ''))}</h${level}>`);
    } else if (/^([-*_])(\s*\1){2,}$/.test(line)) {
      flushPara(); flushList(); out.push('<hr>');
    } else if ((m = line.match(/^[-*+]\s+(.*)$/)) || (m = line.match(/^\d+[.)]\s+(.*)$/))) {
      flushPara();
      const tag = /^\d/.test(line) ? 'ol' : 'ul';
      if (list && list.tag !== tag) flushList();
      if (!list) list = { tag, items: [] };
      list.items.push(m[1]);
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flushPara(); flushList(); out.push(`<blockquote>${inline(m[1])}</blockquote>`);
    } else if (/^\|.*\|$/.test(line)) {
      flushPara(); flushList();
      if (/^\|[\s:|-]+\|$/.test(line)) continue;   // the |---|---| row under the header
      const cells = line.slice(1, -1).split('|').map(c => c.trim());
      const last = out[out.length - 1];
      if (last?.startsWith('<table>')) {
        out[out.length - 1] = last.replace('</table>', `<tr>${cells.map(c => `<td>${inline(c)}</td>`).join('')}</tr></table>`);
      } else {
        out.push(`<table><tr>${cells.map(c => `<th>${inline(c)}</th>`).join('')}</tr></table>`);
      }
    } else {
      flushList(); para.push(line);
    }
  }
  flushPara(); flushList();
  return out.join('\n');
}

const plainText = (md: string) => md
  .replace(/^#{1,6}\s+/gm, '').replace(/^\s*([-*+]|\d+[.)]|>)\s+/gm, '')
  .replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1').replace(/\[(.+?)\]\((.+?)\)/g, '$1')
  .replace(/\s+/g, ' ').trim();

interface PageMeta {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  published?: Date | null;
  modified?: Date | null;
  graph?: unknown[];
}

function headHtml(m: PageMeta): string {
  const url = `${SITE}${m.path}`;
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<meta name="robots" content="${m.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}" />`,
    `<link rel="canonical" href="${esc(url)}" />`,
    `<meta property="og:type" content="${m.type ?? 'website'}" />`,
    `<meta property="og:site_name" content="Real Money" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ];
  if (m.published) tags.push(`<meta property="article:published_time" content="${m.published.toISOString()}" />`);
  if (m.modified) tags.push(`<meta property="article:modified_time" content="${m.modified.toISOString()}" />`);
  if (m.graph?.length) tags.push(jsonLd({ '@context': 'https://schema.org', '@graph': m.graph }));
  return tags.join('\n    ');
}

const breadcrumbs = (items: Array<[string, string]>) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE}${path}` })),
});

// Body fallback — styled like the React page so the moment before it loads looks the same
const WRAP = 'min-height:100vh;margin:0;box-sizing:border-box;background:#FBF8F1;font-family:Inter,Arial,sans-serif;color:#26334B;line-height:1.75';
const HEADER = 'padding:72px 20px 48px;background:radial-gradient(ellipse 60% 70% at 85% 50%,#13284D 0%,#060D1F 65%)';
const H1 = 'font-family:Georgia,serif;font-weight:600;font-size:clamp(32px,4.6vw,52px);line-height:1.1;color:rgba(255,248,232,0.92);margin:16px 0 0';
const EYEBROW = 'font-size:11.5px;font-weight:600;letter-spacing:0.3em;text-transform:uppercase;color:#C9A04A;margin:0';
const COL = 'max-width:760px;margin:0 auto';

const bodyHtml = (eyebrow: string, title: string, sub: string, inner: string) => `<main style="${WRAP}">
  <header style="${HEADER}"><div style="${COL}"><p style="${EYEBROW}">${esc(eyebrow)}</p><h1 style="${H1}">${esc(title)}</h1>${sub ? `<p style="color:rgba(255,248,232,0.62);margin:14px 0 0">${sub}</p>` : ''}</div></header>
  <div style="${COL};padding:40px 20px 56px">${inner}
    <p style="margin-top:40px"><a href="/" style="color:#9A7426">Real Money home</a> · <a href="/credit-score" style="color:#9A7426">Free CIBIL score check</a> · <a href="/apply-now" style="color:#9A7426">Apply for a personal loan</a> · <a href="/personal-loan-jaipur" style="color:#9A7426">Personal loan in Jaipur</a> · <a href="/blog" style="color:#9A7426">Blog</a> · <a href="/careers" style="color:#9A7426">Careers</a></p>
    <p style="font-size:13px">${LEGAL_PAGES.map(l => `<a href="/${l.slug}" style="color:#9A7426">${esc(l.title)}</a>`).join(' · ')}</p>
  </div>
</main>`;

const fmtDate = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' });

// ── Pages ───────────────────────────────────────────────────────────────────
interface Rendered { meta: PageMeta; body: string }

const CAREERS: Rendered = {
  meta: {
    title: 'Careers at Real Money, Jaipur — Jobs & Channel Partners',
    description: 'Work with Real Money in Jaipur — loan officers, sales, operations, developers — or join as a channel partner. Apply online with your CV.',
    path: '/careers',
    graph: [breadcrumbs([['Home', '/'], ['Careers', '/careers']])],
  },
  body: bodyHtml('Careers', 'Careers at Real Money', 'Jaipur, Rajasthan',
    '<p>Work with Real Money in Jaipur as a loan officer, in sales, operations or technology — or join our channel partner programme. Apply online with your CV.</p>'),
};

// Landing pages (/apply-now, /credit-score, /personal-loan-jaipur) — text from content/landingPages.ts.
// Google Ads and other campaigns link straight to them.
function landing(slug: string): Rendered | null {
  const page = landingPage(slug);
  if (!page) return null;
  const path = `/${page.slug}`;
  return {
    meta: {
      title: page.title,
      description: page.description,
      path,
      graph: [
        { '@type': 'WebPage', '@id': `${SITE}${path}#page`, url: `${SITE}${path}`, name: page.title, description: page.description, inLanguage: 'en-IN', isPartOf: { '@id': `${SITE}/#website` }, about: { '@id': BUSINESS_ID } },
        faqLd(page.faqs, `${SITE}${path}#faq`),
        breadcrumbs([['Home', '/'], [page.h1, path]]),
      ],
    },
    body: bodyHtml(page.eyebrow, page.h1, `Last updated: ${esc(page.updated)} · Real Money, C-Scheme, Jaipur`,
      `<p><a href="/apply-now">Apply for a personal loan</a> · <a href="/credit-score">Check your CIBIL score free</a></p><article>${markdownToHtml(landingMarkdown(page))}</article>`),
  };
}

async function blogList(): Promise<Rendered> {
  const posts = await commsDb.blogPost.findMany({
    where: LIVE(), orderBy: { publishedAt: 'desc' }, take: 50,
    select: { slug: true, title: true, excerpt: true, content: true, publishedAt: true },
  });
  const items = posts.map(p => `<li style="margin-bottom:18px"><h2 style="font-size:20px;margin:0"><a href="/blog/${esc(p.slug)}" style="color:#0B1E3D">${esc(p.title)}</a></h2><p style="margin:6px 0 0">${esc(metaDescription(p.excerpt || plainText(p.content), 200))}</p></li>`);
  return {
    meta: {
      title: 'Personal Loan & CIBIL Score Guides | Real Money Blog',
      description: 'Plain-language guides on personal loans, credit scores, CIBIL reports and borrowing safely, from the Real Money team in Jaipur.',
      path: '/blog',
      graph: [
        { '@type': 'Blog', '@id': `${SITE}/blog#blog`, url: `${SITE}/blog`, name: 'Real Money blog', inLanguage: 'en-IN', publisher: { '@id': BUSINESS_ID } },
        breadcrumbs([['Home', '/'], ['Blog', '/blog']]),
      ],
    },
    body: bodyHtml('Real Money blog', 'Guides for smarter borrowing', 'Personal loans, credit scores and CIBIL reports — explained simply.',
      items.length ? `<ul style="list-style:none;padding:0">${items.join('')}</ul>` : '<p>No posts yet — check back soon.</p>'),
  };
}

async function blogPost(slug: string): Promise<Rendered> {
  const post = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ? await commsDb.blogPost.findUnique({ where: { slug } }) : null;
  if (!post || !isLive(post)) {
    return {
      meta: { title: 'Post not found | Real Money Blog', description: 'This post may have been moved or unpublished.', path: `/blog/${slug}`, noindex: true },
      body: bodyHtml('Real Money blog', 'Post not found', 'This post may have been moved or unpublished.', '<p><a href="/blog">All posts</a></p>'),
    };
  }
  const path = `/blog/${post.slug}`;
  // Search results cut descriptions at about 160 characters and titles at about 60
  const description = metaDescription(post.excerpt || plainText(post.content));
  const published = post.publishedAt ?? post.createdAt;
  const words = post.content.split(/\s+/).filter(Boolean).length;
  const author = post.authorName || 'Real Money Team';
  const related = await relatedPosts(post);
  const faqs = extractFaqs(post.content);
  // Internal links: what to do next on the site, then other guides
  const nextSteps = `<aside style="margin-top:36px"><h2>Next steps</h2><ul>
<li><a href="/credit-score">Check your CIBIL score free</a> — a soft check that does not affect your score</li>
<li><a href="/apply-now">Apply for a personal loan</a> — compare offers from leading banks and NBFCs with one application</li>
<li><a href="/personal-loan-jaipur">Personal loans in Jaipur</a> — rates, eligibility and our C-Scheme office</li>
</ul>${related.length ? `<h2>Related articles</h2><ul>${related.map(r => `<li><a href="/blog/${esc(r.slug)}">${esc(r.title)}</a></li>`).join('')}</ul>` : ''}</aside>`;
  return {
    meta: {
      title: seoTitle(post.title),
      description,
      path,
      type: 'article',
      published,
      modified: post.updatedAt,
      graph: [
        {
          '@type': 'BlogPosting',
          '@id': `${SITE}${path}#article`,
          headline: clip(post.title, 110),
          description,
          datePublished: published.toISOString(),
          dateModified: post.updatedAt.toISOString(),
          author: post.authorName ? { '@type': 'Person', name: author } : { '@type': 'Organization', name: author, '@id': BUSINESS_ID },
          publisher: { '@id': BUSINESS_ID },
          image: OG_IMAGE,
          mainEntityOfPage: `${SITE}${path}`,
          isPartOf: { '@id': `${SITE}/blog#blog` },
          inLanguage: 'en-IN',
          wordCount: words,
        },
        ...(faqs.length >= 2 ? [faqLd(faqs, `${SITE}${path}#faq`)] : []),
        breadcrumbs([['Home', '/'], ['Blog', '/blog'], [clip(post.title, 80), path]]),
      ],
    },
    body: bodyHtml('Real Money blog', post.title,
      `${esc(fmtDate(published))} · ${Math.max(1, Math.round(words / 200))} min read · By ${esc(author)}`,
      `<article>${markdownToHtml(post.content)}</article>${nextSteps}`),
  };
}

// Legal pages (/privacy-policy, /terms-and-conditions, …) — text from legal/legalPages.ts
function legal(slug: string): Rendered | null {
  const page = legalPage(slug);
  if (!page) return null;
  return {
    meta: {
      title: `${page.title} | Real Money`,
      description: page.description,
      path: `/${page.slug}`,
      graph: [breadcrumbs([['Home', '/'], [page.title, `/${page.slug}`]])],
    },
    body: bodyHtml('Legal', page.title, `Effective date: ${esc(EFFECTIVE)} · Last updated: ${esc(UPDATED)}`,
      `<article>${markdownToHtml(page.content)}</article>`),   // links to the other legal pages: in the shared footer
  };
}

async function render(path: string): Promise<Rendered | null> {
  const p = path.replace(/\/+$/, '') || '/';
  if (p === '/careers') return CAREERS;
  if (/^\/[a-z-]+$/.test(p) && legalPage(p.slice(1))) return legal(p.slice(1));
  if (/^\/[a-z-]+$/.test(p) && landingPage(p.slice(1))) return landing(p.slice(1));
  if (p === '/blog') return blogList();
  const m = p.match(/^\/blog\/([^/]+)$/);
  if (m) {
    let slug = m[1];
    try { slug = decodeURIComponent(slug); } catch { /* malformed %-escape: treat as an unknown post */ }
    return blogPost(slug.toLowerCase());
  }
  return null;
}

// ═══ Routes ════════════════════════════════════════════════════════════════
export const publicSeoRouter = Router();

publicSeoRouter.get(/^\/(head|body)(\/.*)?$/, async (req: Request, res: Response) => {
  const part = req.params[0] as 'head' | 'body';
  const page = await render(req.params[1] ?? '/');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  if (!page) { res.status(404).send(''); return; }   // nginx then uses the built-in fallback
  res.send(part === 'head' ? headHtml(page.meta) : page.body);
});

export default publicSeoRouter;
