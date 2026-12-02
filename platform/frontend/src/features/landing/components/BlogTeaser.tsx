import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { ArrowRight } from 'lucide-react';
import { C, DISPLAY } from '../theme';
import { SectionHeading } from './Royal';

interface PostSummary { slug: string; title: string; excerpt: string; readMinutes: number }

/**
 * "From our blog" on the homepage: the latest guides. Links from the homepage (the strongest page) help
 * search engines find and rank the posts. Renders nothing until there are posts.
 */
const BlogTeaser: React.FC = () => {
  const [posts, setPosts] = useState<PostSummary[]>([]);

  useEffect(() => {
    axios.get('/api/public/blog', { params: { page: 0, size: 3 } })
      .then(r => setPosts(r.data?.data?.items ?? []))
      .catch(() => setPosts([]));
  }, []);

  if (posts.length === 0) return null;

  return (
    <section id="blog" style={{ background: C.white, padding: 'clamp(72px, 9vw, 112px) 0' }}>
      <div style={{ maxWidth: 1080, margin: '0 auto', padding: '0 24px' }}>
        <SectionHeading eyebrow="From our blog" title="Guides for smarter borrowing" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 24, marginTop: 48 }}>
          {posts.map(p => (
            <Link key={p.slug} to={`/blog/${p.slug}`} className="lp-card"
              style={{ display: 'flex', flexDirection: 'column', gap: 12, background: C.ivory, border: `1px solid ${C.line}`, borderTop: `3px solid ${C.gold}`, padding: 26, textDecoration: 'none' }}>
              <span style={{ fontSize: 12, color: C.muted }}>{p.readMinutes} min read</span>
              <h3 style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 23, lineHeight: 1.2, color: C.navy, margin: 0 }}>{p.title}</h3>
              <p style={{ fontSize: 15, lineHeight: 1.65, color: C.ink, margin: 0, flex: 1 }}>{p.excerpt}</p>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: C.goldDeep }}>
                Read the guide <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
        <div style={{ textAlign: 'center', marginTop: 36 }}>
          <Link to="/blog" style={{ color: C.goldDeep, fontWeight: 600, textDecoration: 'none' }}>All personal loan &amp; CIBIL guides →</Link>
        </div>
      </div>
    </section>
  );
};

export default BlogTeaser;
