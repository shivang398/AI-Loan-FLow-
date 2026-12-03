import React, { useEffect, useState } from 'react';
import { ConfigProvider, App as AntdApp, Spin } from 'antd';
import { Link } from 'react-router-dom';
import axios from 'axios';
import Navbar from '../features/landing/components/Navbar';
import Footer from '../features/landing/components/Footer';
import { C, DISPLAY, SANS } from '../features/landing/theme';
import { landingTheme } from './LandingPage';
import { usePageMeta } from '../shared/hooks/usePageMeta';
import { BlogContent } from '../shared/components/BlogContent';
import { LEGAL_LINKS } from '../features/landing/legalLinks';
import '../features/landing/styles/landing.css';

interface Legal { slug: string; title: string; description: string; content: string; effective: string; updated: string }

/** /privacy-policy, /terms-and-conditions, … — the text comes from the backend (backend/src/legal/legalPages.ts). */
const LegalPage: React.FC<{ slug: string }> = ({ slug }) => {
  const link = LEGAL_LINKS.find(l => l.slug === slug);
  const [page, setPage] = useState<Legal | null>(null);
  const [error, setError] = useState(false);

  usePageMeta({
    title: `${link?.title ?? 'Legal'} | Real Money`,
    description: page?.description ?? `${link?.title ?? 'Legal'} — Real Money Personal Loan Advisory, Jaipur.`,
    path: `/${slug}`,
  });

  useEffect(() => {
    setPage(null); setError(false);
    axios.get(`/api/public/legal/${slug}`)
      .then(r => setPage(r.data.data))
      .catch(() => setError(true));
    window.scrollTo(0, 0);
  }, [slug]);

  return (
    <ConfigProvider theme={landingTheme}>
      <AntdApp>
        <div style={{ minHeight: '100vh', background: C.ivory, fontFamily: SANS, display: 'flex', flexDirection: 'column' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <section style={{ background: `radial-gradient(ellipse 60% 70% at 85% 50%, ${C.navySoft} 0%, ${C.midnight} 65%)`, padding: 'clamp(44px, 6vw, 72px) 0' }}>
              <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 24px' }}>
                <p style={{ fontSize: 11.5, fontWeight: 600, letterSpacing: '0.3em', textTransform: 'uppercase', color: C.gold, margin: 0 }}>Legal</p>
                <h1 style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 'clamp(34px, 4.6vw, 54px)', lineHeight: 1.08, color: C.onDark, margin: '14px 0 0' }}>{link?.title ?? page?.title}</h1>
                {page && <p style={{ fontSize: 14, color: C.onDarkDim, margin: '14px 0 0' }}>Effective date: {page.effective} · Last updated: {page.updated}</p>}
              </div>
            </section>
            <section style={{ maxWidth: 820, margin: '0 auto', padding: 'clamp(36px, 5vw, 56px) 24px' }}>
              {!page && !error && <div style={{ textAlign: 'center', padding: 60 }}><Spin /></div>}
              {error && <p style={{ color: C.muted }}>This page could not be loaded. Please try again shortly.</p>}
              {page && <BlogContent content={page.content} />}
              <nav style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 18px', marginTop: 40, paddingTop: 20, borderTop: `1px solid ${C.line}` }}>
                {LEGAL_LINKS.filter(l => l.slug !== slug).map(l => (
                  <Link key={l.slug} to={`/${l.slug}`} style={{ color: C.goldDeep, fontWeight: 600, fontSize: 14 }}>{l.title}</Link>
                ))}
              </nav>
            </section>
          </main>
          <Footer />
        </div>
      </AntdApp>
    </ConfigProvider>
  );
};

export default LegalPage;
