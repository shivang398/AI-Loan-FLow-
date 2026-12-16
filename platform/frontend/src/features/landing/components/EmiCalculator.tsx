import React, { useState } from 'react';
import { C, DISPLAY, SANS } from '../theme';

/** Public EMI calculator for the landing pages: plain range inputs, no chart library (keeps the page light). */
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

function emiOf(principal: number, annualRate: number, months: number) {
  const r = annualRate / 1200;
  return r === 0 ? principal / months : (principal * r * (1 + r) ** months) / ((1 + r) ** months - 1);
}

const Field: React.FC<{ label: string; value: string; min: number; max: number; step: number; v: number; set: (n: number) => void }> =
  ({ label, value, min, max, step, v, set }) => (
    <label style={{ display: 'block', marginTop: 18 }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, color: C.ink }}>
        <span>{label}</span><strong style={{ color: C.navy }}>{value}</strong>
      </span>
      <input type="range" min={min} max={max} step={step} value={v} onChange={e => set(Number(e.target.value))}
        aria-label={label} style={{ width: '100%', accentColor: C.gold, marginTop: 8 }} />
    </label>
  );

const EmiCalculator: React.FC = () => {
  const [amount, setAmount] = useState(500000);
  const [rate, setRate] = useState(11);
  const [years, setYears] = useState(5);
  const months = years * 12;
  const emi = emiOf(amount, rate, months);
  const interest = emi * months - amount;

  return (
    <section id="emi-calculator" aria-labelledby="emi-calc-title" style={{ background: C.parchment, padding: 'clamp(44px, 6vw, 72px) 0' }}>
      <div style={{ maxWidth: 820, margin: '0 auto', padding: '0 24px' }}>
        <h2 id="emi-calc-title" style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 'clamp(28px, 3.4vw, 38px)', color: C.navy, margin: 0 }}>Personal loan EMI calculator</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 28, marginTop: 10, fontFamily: SANS }}>
          <div>
            <Field label="Loan amount" value={inr(amount)} min={50000} max={5000000} step={10000} v={amount} set={setAmount} />
            <Field label="Interest rate (p.a.)" value={`${rate}%`} min={10.5} max={30} step={0.25} v={rate} set={setRate} />
            <Field label="Tenure" value={`${years} year${years > 1 ? 's' : ''}`} min={1} max={7} step={1} v={years} set={setYears} />
          </div>
          <div style={{ background: C.ivory, border: `1px solid ${C.line}`, borderTop: `3px solid ${C.gold}`, padding: 24, alignSelf: 'center' }}>
            <p style={{ margin: 0, fontSize: 13, letterSpacing: '0.12em', textTransform: 'uppercase', color: C.muted }}>Monthly EMI</p>
            <p style={{ margin: '4px 0 0', fontFamily: DISPLAY, fontWeight: 700, fontSize: 40, color: C.navy }}>{inr(emi)}</p>
            <p style={{ margin: '12px 0 0', fontSize: 14, color: C.ink }}>Total interest: <strong>{inr(interest)}</strong></p>
            <p style={{ margin: '4px 0 0', fontSize: 14, color: C.ink }}>Total payable: <strong>{inr(amount + interest)}</strong></p>
            <p style={{ margin: '12px 0 0', fontSize: 12.5, color: C.muted }}>An estimate. The lender sets your actual rate and fees.</p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default EmiCalculator;
