import React from 'react';
import { Mail, Phone, MapPin, MessageCircle } from 'lucide-react';
import { ADDRESS_DISPLAY, EMAIL, PHONE_DISPLAY, PHONE_TEL, WHATSAPP_LINK } from '../contact';
import { Link } from 'react-router-dom';
import { LEGAL_LINKS } from '../legalLinks';
import { RealMoneyLogoWhite } from '../../../shared/components/RealMoneyLogo';
import { C, SANS } from '../theme';
import { useGoToSection } from '../useGoToSection';
import { Crest, Ornament } from './Royal';

// Only profiles that exist. LinkedIn (company/realmoney), X and YouTube (@realmoneygroups) returned 404 in
// Dec 2026, so they are left out until those accounts are created.
const SOCIAL = [
  { label: 'Instagram', href: 'https://instagram.com/realmoneygroups' },
  { label: 'Facebook',  href: 'https://facebook.com/realmoneygroups' },
];

const head: React.CSSProperties = { fontFamily: SANS, fontSize: 11.5, fontWeight: 600, letterSpacing: '0.26em', textTransform: 'uppercase', color: C.gold, margin: '0 0 16px' };
const link: React.CSSProperties = { display: 'block', background: 'none', border: 'none', padding: '5px 0', cursor: 'pointer', fontFamily: SANS, fontSize: 14, color: C.onDarkDim, textAlign: 'left', textDecoration: 'none' };

/** href = another website (new tab); to = a page on this site (a real link search engines follow); onClick = in-page action */
const FootLink: React.FC<{ onClick?: () => void; href?: string; to?: string; children: React.ReactNode }> = ({ onClick, href, to, children }) => {
  const hover = {
    onMouseEnter: (e: React.MouseEvent<HTMLElement>) => (e.currentTarget.style.color = C.goldLight),
    onMouseLeave: (e: React.MouseEvent<HTMLElement>) => (e.currentTarget.style.color = C.onDarkDim),
  };
  if (to) return <Link to={to} style={link} {...hover}>{children}</Link>;
  return href
    ? <a href={href} target="_blank" rel="noopener noreferrer" style={link} {...hover}>{children}</a>
    : <button onClick={onClick} style={link} {...hover}>{children}</button>;
};

const Footer: React.FC = () => {
  const scrollToId = useGoToSection();

  return (
    <footer id="footer" style={{ background: C.midnight, borderTop: '1px solid rgba(201,160,74,0.35)' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '56px 24px 32px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, marginBottom: 48 }}>
          <Crest size={54} />
          <Ornament width={260} onDark />
        </div>
        <div className="lp-footer-grid">
          <div>
            <RealMoneyLogoWhite markSize={36} fontSize={16} subtitle="Personal Loan Advisory" id="footer-logo" />
            <p style={{ fontFamily: SANS, fontSize: 14, lineHeight: 1.7, color: C.onDarkDim, margin: '18px 0 20px', maxWidth: 320 }}>
              Corporate DSA specialising in personal loans, empanelled with leading banks &amp; NBFCs across India.
            </p>
            {[
              { Icon: MapPin, text: ADDRESS_DISPLAY },
              { Icon: Mail,   text: EMAIL,         href: `mailto:${EMAIL}` },
              { Icon: Phone,  text: PHONE_DISPLAY, href: PHONE_TEL },
              { Icon: MessageCircle, text: 'Chat on WhatsApp', href: WHATSAPP_LINK },
            ].map(({ Icon, text, href }) => (
              <div key={text} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '4px 0', maxWidth: 320 }}>
                <Icon size={14} color={C.gold} style={{ flexShrink: 0, marginTop: 4 }} />
                {href
                  ? <a href={href} style={{ ...link, display: 'inline', padding: 0 }}>{text}</a>
                  : <span style={{ ...link, display: 'inline', padding: 0, cursor: 'default' }}>{text}</span>}
              </div>
            ))}
          </div>

          <div>
            <h3 style={head}>Real Money</h3>
            <FootLink onClick={() => scrollToId('how-it-works')}>How it works</FootLink>
            <FootLink onClick={() => scrollToId('charter')}>Borrower’s Charter</FootLink>
            <FootLink onClick={() => scrollToId('loans')}>Loans</FootLink>
            <FootLink onClick={() => scrollToId('faq')}>FAQ</FootLink>
            <FootLink href="https://saralvidya.in">Saral Vidya — education loans</FootLink>
            <FootLink onClick={() => scrollToId('partners')}>Become a partner</FootLink>
            <FootLink to="/apply-now">Apply for a personal loan</FootLink>
            <FootLink to="/credit-score">Free CIBIL score check</FootLink>
            <FootLink to="/personal-loan-jaipur">Personal loan in Jaipur</FootLink>
            <FootLink to="/blog">Blog</FootLink>
            <FootLink to="/careers">Careers</FootLink>
          </div>

          <div>
            <h3 style={head}>Legal</h3>
            {LEGAL_LINKS.map(l => <FootLink key={l.slug} to={`/${l.slug}`}>{l.title}</FootLink>)}
          </div>
        </div>

        <p style={{ fontFamily: SANS, fontSize: 12.5, lineHeight: 1.8, color: 'rgba(255,255,255,0.45)', margin: '40px 0 0', paddingTop: 24, borderTop: '1px solid rgba(201,160,74,0.18)' }}>
          <strong style={{ color: C.onDarkDim }}>Disclaimer:</strong> Real Money is a Corporate DSA and is NOT a bank, NBFC, or financial institution. We do not lend money or guarantee loan approvals. All loan products are offered by our exclusive lender partners — banks and NBFCs regulated by the Reserve Bank of India — subject to their eligibility criteria. Interest rates are indicative and subject to change. Loan approval is at the sole discretion of the respective lender.
        </p>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 20, fontFamily: SANS, fontSize: 13, color: 'rgba(255,255,255,0.45)' }}>
          <span>© {new Date().getFullYear()} Real Money. All rights reserved.</span>
          <span style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            {SOCIAL.map(s => <FootLink key={s.label} href={s.href}>{s.label}</FootLink>)}
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
