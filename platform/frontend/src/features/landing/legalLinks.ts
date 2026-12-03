/** The website's legal pages (text served by the backend: backend/src/legal/legalPages.ts — keep the slugs in step). */
export const LEGAL_LINKS = [
  { slug: 'privacy-policy',       title: 'Privacy Policy' },
  { slug: 'terms-and-conditions', title: 'Terms & Conditions' },
  { slug: 'rbi-disclosure',       title: 'RBI Disclosure' },
  { slug: 'grievance-redressal',  title: 'Grievance Redressal' },
  { slug: 'fair-practice-code',   title: 'Fair Practice Code' },
  { slug: 'cookie-policy',        title: 'Cookie Policy' },
] as const;
