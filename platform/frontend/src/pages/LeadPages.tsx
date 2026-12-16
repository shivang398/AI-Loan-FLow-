import React, { useEffect, useState } from 'react';
import { ConfigProvider, App as AntdApp } from 'antd';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { CheckCircle2, ShieldCheck, Clock, Landmark } from 'lucide-react';
import Navbar from '../features/landing/components/Navbar';
import Footer from '../features/landing/components/Footer';
import TrustBand from '../features/landing/components/TrustBand';
import EmiCalculator from '../features/landing/components/EmiCalculator';
import { BlogContent } from '../shared/components/BlogContent';
import CreditReportCheck from '../features/landing/components/CreditReportCheck';
import CustomerRegistrationSection from '../features/landing/components/CustomerRegistrationSection';
import MobileStickyBar from '../features/landing/components/MobileStickyBar';
import { C, DISPLAY, SANS } from '../features/landing/theme';
import { landingTheme } from './LandingPage';
import { usePageMeta } from '../shared/hooks/usePageMeta';
import '../features/landing/styles/landing.css';

/**
 * Standalone landing pages (Google Ads, WhatsApp, partners can link straight to them):
 *   /apply-now     the personal-loan application form
 *   /credit-score  the free CIBIL score check
 *   /personal-loan-jaipur  the Jaipur page (rates, eligibility, documents, office)
 * Same forms as the homepage, without the rest of the homepage around them. The long text under each form
 * (eligibility, documents, rates, FAQ) comes from the backend (backend/src/content/landingPages.ts), which
 * also renders it for search engines — one copy of the text.
 */

const Shell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ConfigProvider theme={landingTheme}>
    <AntdApp>
      <div style={{ minHeight: '100vh', background: C.ivory, fontFamily: SANS, display: 'flex', flexDirection: 'column' }}>
        <Navbar />
        <main style={{ flex: 1 }}>{children}</main>
        <Footer />
        <MobileStickyBar />
      </div>
    </AntdApp>
  </ConfigProvider>
);

const Point: React.FC<{ icon: React.ElementType; children: React.ReactNode }> = ({ icon: Icon, children }) => (
  <li style={{ display: 'flex', gap: 10, alignItems: 'flex-start', color: C.onDarkDim, fontSize: 15.5, lineHeight: 1.6 }}>
    <Icon size={18} color={C.gold} style={{ flexShrink: 0, marginTop: 3 }} />
    <span>{children}</span>
  </li>
);

const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.3em', textTransform: 'uppercase', color: C.gold, margin: 0 }}>{children}</p>
);

/** The page's long-form text, loaded from GET /api/public/pages/:slug */
const PageText: React.FC<{ slug: string }> = ({ slug }) => {
  const [page, setPage] = useState<{ content: string; updated: string } | null>(null);
  useEffect(() => {
    axios.get(`/api/public/pages/${slug}`).then(r => setPage(r.data.data)).catch(() => setPage(null));
  }, [slug]);
  if (!page) return null;
  return (
    <section style={{ background: C.ivory, padding: 'clamp(44px, 6vw, 72px) 0' }}>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 24px' }}>
        <BlogContent content={page.content} />
        <p style={{ fontSize: 13, color: C.muted, marginTop: 32 }}>Last updated: {page.updated} · Real Money, C-Scheme, Jaipur</p>
      </div>
    </section>
  );
};

const h1: React.CSSProperties = { fontFamily: DISPLAY, fontWeight: 600, fontSize: 'clamp(34px, 4.6vw, 54px)', lineHeight: 1.08, color: C.onDark, margin: '14px 0 0' };
const dark = `radial-gradient(ellipse 60% 70% at 85% 50%, ${C.navySoft} 0%, ${C.midnight} 65%)`;

/** /apply-now — personal loan application */
export const ApplyNowPage: React.FC = () => {
  usePageMeta({
    title: 'Apply for a Personal Loan in Jaipur | Real Money',
    description: 'Apply once and compare personal loan offers from leading banks and NBFCs. Free for borrowers — a Real Money advisor in Jaipur calls you within 24 hours.',
    path: '/apply-now',
  });
  return (
    <Shell>
      <section style={{ background: dark, padding: 'clamp(44px, 6vw, 72px) 0 clamp(28px, 4vw, 40px)' }}>
        <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 24px' }}>
          <Eyebrow>Personal loans · Jaipur</Eyebrow>
          <h1 style={h1}>Apply for a personal loan</h1>
          <ul style={{ listStyle: 'none', padding: 0, margin: '22px 0 0', display: 'grid', gap: 10 }}>
            <Point icon={Landmark}>One application, offers from leading banks and NBFCs</Point>
            <Point icon={CheckCircle2}>Free for you — no fee to apply or compare</Point>
            <Point icon={Clock}>An advisor calls you within 24 hours and handles the paperwork</Point>
          </ul>
          <p style={{ color: C.onDarkDim, fontSize: 14, margin: '18px 0 0' }}>
            Not sure of your score? <Link to="/credit-score" style={{ color: C.gold, fontWeight: 600 }}>Check your CIBIL score free first</Link>.
          </p>
        </div>
      </section>
      <CustomerRegistrationSection />
      <TrustBand />
      <PageText slug="apply-now" />
      <EmiCalculator />
    </Shell>
  );
};

/** /credit-score — free CIBIL score check */
export const CreditScorePage: React.FC = () => {
  usePageMeta({
    title: 'Check Your CIBIL Score Free | Real Money',
    description: 'Get your TransUnion CIBIL credit report free in about 2 minutes. A soft check — it does not affect your score. Then compare personal loan offers.',
    path: '/credit-score',
  });
  return (
    <Shell>
      <section style={{ background: dark, padding: 'clamp(44px, 6vw, 80px) 0' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0 24px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 'clamp(28px, 5vw, 64px)', alignItems: 'center' }}>
          <div>
            <Eyebrow>Free credit report</Eyebrow>
            <h1 style={h1}>Check your CIBIL score free</h1>
            <ul style={{ listStyle: 'none', padding: 0, margin: '22px 0 0', display: 'grid', gap: 10 }}>
              <Point icon={ShieldCheck}>Soft check — it does not lower your credit score</Point>
              <Point icon={Clock}>Your TransUnion CIBIL report as a PDF in about 2 minutes</Point>
              <Point icon={CheckCircle2}>Free, no card needed. Just your name, mobile and PAN</Point>
            </ul>
            <p style={{ color: C.onDarkDim, fontSize: 14, margin: '18px 0 0' }}>
              Ready to borrow? <Link to="/apply-now" style={{ color: C.gold, fontWeight: 600 }}>Apply for a personal loan</Link>.
            </p>
          </div>
          <CreditReportCheck />
        </div>
      </section>
      <TrustBand />
      <PageText slug="credit-score" />
    </Shell>
  );
};

/** /personal-loan-jaipur — local landing page */
export const JaipurPage: React.FC = () => {
  usePageMeta({
    title: 'Personal Loan in Jaipur: Rates & Eligibility | Real Money',
    description: 'Compare personal loans in Jaipur from leading banks and NBFCs, from 10.50% p.a. Free advice from a local advisor in C-Scheme.',
    path: '/personal-loan-jaipur',
  });
  return (
    <Shell>
      <section style={{ background: dark, padding: 'clamp(44px, 6vw, 72px) 0 clamp(28px, 4vw, 40px)' }}>
        <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 24px' }}>
          <Eyebrow>Personal loans · Jaipur, Rajasthan</Eyebrow>
          <h1 style={h1}>Personal loan in Jaipur</h1>
          <ul style={{ listStyle: 'none', padding: 0, margin: '22px 0 0', display: 'grid', gap: 10 }}>
            <Point icon={Landmark}>From 10.50% p.a., up to ₹50 lakh, from leading banks and NBFCs</Point>
            <Point icon={CheckCircle2}>Free for you. The lender pays us, never you</Point>
            <Point icon={Clock}>A local advisor in C-Scheme calls you within 24 hours</Point>
          </ul>
          <p style={{ color: C.onDarkDim, fontSize: 14, margin: '18px 0 0' }}>
            <Link to="/apply-now" style={{ color: C.gold, fontWeight: 600 }}>Apply now</Link> · <Link to="/credit-score" style={{ color: C.gold, fontWeight: 600 }}>Check your CIBIL score free</Link>
          </p>
        </div>
      </section>
      <PageText slug="personal-loan-jaipur" />
      <EmiCalculator />
      <CustomerRegistrationSection />
      <TrustBand />
    </Shell>
  );
};
