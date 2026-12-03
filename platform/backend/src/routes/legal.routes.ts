import { Router, Request, Response } from 'express';
import { ok, fail } from '../utils/response';
import { LEGAL_PAGES, legalPage, EFFECTIVE, UPDATED } from '../legal/legalPages';

/** Public: the website's legal pages (text in legal/legalPages.ts). No login. */
export const publicLegalRouter = Router();

// GET /public/legal — the list (for the footer and links)
publicLegalRouter.get('/', (_req: Request, res: Response) => {
  res.json(ok('Legal pages', LEGAL_PAGES.map(({ slug, title }) => ({ slug, title }))));
});

// GET /public/legal/:slug — one page
publicLegalRouter.get('/:slug', (req: Request, res: Response) => {
  const page = legalPage(req.params.slug);
  if (!page) { res.status(404).json(fail('Page not found')); return; }
  res.setHeader('Cache-Control', 'no-cache');
  res.json(ok('Legal page', { ...page, effective: EFFECTIVE, updated: UPDATED }));
});

export default publicLegalRouter;
