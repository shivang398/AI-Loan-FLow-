import { Router, Request, Response } from 'express';
import { ok, fail } from '../utils/response';
import { landingPage, landingMarkdown } from '../content/landingPages';

/** Public: long-form text of the landing pages (/apply-now, /credit-score, /personal-loan-jaipur). No login. */
export const publicPagesRouter = Router();

// GET /public/pages/:slug
publicPagesRouter.get('/:slug', (req: Request, res: Response) => {
  const page = landingPage(req.params.slug);
  if (!page) { res.status(404).json(fail('Page not found')); return; }
  res.setHeader('Cache-Control', 'no-cache');
  const { slug, title, description, eyebrow, h1, updated, faqs } = page;
  res.json(ok('Page', { slug, title, description, eyebrow, h1, updated, faqs, content: landingMarkdown(page) }));
});

export default publicPagesRouter;
