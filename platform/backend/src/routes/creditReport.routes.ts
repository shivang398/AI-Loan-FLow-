import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { authenticate } from '../middleware/auth.middleware';
import { requireRoles } from '../middleware/role.middleware';
import { ok, fail } from '../utils/response';
import { recordExport } from '../utils/audit';
import {
  BUREAU, CONSENT_TEXT, MOBILE_PATTERN, PAN_PATTERN, PUBLIC_REQUESTER, exportCreditReportsCsv, findRecentPublicMatch, findRecentReport,
  listCreditReports, publicDailyCapReached, publicPullsEnabled, pullCreditReport, renderCreditReportPdf,
  signDownloadToken, verifyDownloadToken, type CreditReportFilters,
  CREDIT_LEAD_BANDS, linkReportToLead, listCreditLeads, type CreditLeadBand,
} from '../creditReport/creditReport.service';
import { activeOpsUsers, leadForCreditCheck } from '../services/leadAssignment.service';

const PULL_ROLES = ['ADMIN', 'RM', 'OPERATIONS', 'CONNECTOR'];
const PORTALS = [...PULL_ROLES, PUBLIC_REQUESTER.role];
const STATUSES = ['SUCCESS', 'NOT_FOUND', 'UNAVAILABLE'];

/** Only ADMIN sees every pull (all portals + landing page); everyone else sees only their own. */
const canSeeAll = (req: Request) => req.user!.roles.includes('ADMIN');

function parseIdentity(body: any) {
  const name = typeof body?.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const mobile = typeof body?.mobile === 'string' ? body.mobile.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '') : '';
  if (body?.consent !== true) return { error: 'Consent is required before pulling a credit report' };
  if (name.length < 2 || name.length > 100) return { error: 'Enter the full name as on PAN' };
  if (!MOBILE_PATTERN.test(mobile)) return { error: 'Enter a valid 10-digit Indian mobile number' };
  // PAN is sent to CIBIL as panNumber; Tenacio's CIBIL soft pull rejects a request without it
  const pan = typeof body?.pan === 'string' ? body.pan.replace(/\s+/g, '').toUpperCase() : '';
  if (!pan && BUREAU() === 'CIBIL') return { error: 'Enter your PAN number' };
  if (pan && !PAN_PATTERN.test(pan)) return { error: 'Enter a valid PAN (e.g. ABCDE1234F)' };
  return { name, mobile, pan: pan || null };
}

const resultMessage = (status: string) => status === 'SUCCESS' ? 'Credit report fetched'
  : status === 'NOT_FOUND' ? 'No credit history is present.'
  : 'The credit bureau could not be reached — please try again shortly';

// What staff see when a pull fails, by the adapter's failure code (the public page keeps the generic message)
const FAILURE_MESSAGES: Record<string, string> = {
  AUTH_OR_CONFIGURATION_FAILED: 'The credit bureau rejected our access details — ask the admin to check the CRIF API key, client ID and workflow ID',
  INVALID_PROVIDER_REQUEST: 'The credit bureau rejected this request — check the name (as on PAN), mobile number and PAN',
  MOBILE_NOT_MATCHED: 'CIBIL could not match this mobile number to the PAN — try the mobile number the customer gave their bank or lender',
  RATE_LIMITED: 'The credit bureau is limiting requests — please try again in a few minutes',
  NETWORK_OR_TIMEOUT: 'The credit bureau took too long to respond — please try again',
  PROVIDER_UNAVAILABLE: 'The credit bureau returned an error — please try again shortly',
  UNREADABLE_REPORT: 'The bureau sent a report we could not read — it has been saved; ask the admin before pulling again (each pull is charged)',
};

function sendPdf(res: Response, pdf: Buffer, fileName: string) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(pdf);
}

function parseFilters(req: Request): CreditReportFilters {
  const str = (k: string) => (typeof req.query[k] === 'string' ? (req.query[k] as string).trim() : '');
  const date = (k: string, endOfDay = false) => {
    const v = str(k);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
    const d = new Date(`${v}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}+05:30`);   // dates are picked in IST
    return isNaN(d.getTime()) ? undefined : d;
  };
  const portal = str('portal').toUpperCase();
  const status = str('status').toUpperCase();
  const q = str('q').slice(0, 100);
  return {
    requestedBy: canSeeAll(req) ? undefined : req.user!.id,
    portal: canSeeAll(req) && PORTALS.includes(portal) ? portal : undefined,
    status: STATUSES.includes(status) ? status : undefined,
    from: date('from'),
    to: date('to', true),
    q: q || undefined,
  };
}

// ═══ Staff portals (login required) ═══════════════════════════════════════════
const router = Router();
router.use(authenticate);
router.use(requireRoles(...PULL_ROLES));

// Each pull is a paid bureau call: cap per user, not per IP (staff share office IPs)
const pullLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 30,
  keyGenerator: (req) => req.user!.id,   // runs after authenticate, so a user is always present
  message: { success: false, message: 'Too many credit report requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// GET /credit-reports/consent — the consent text the customer must have agreed to
router.get('/consent', (_req: Request, res: Response) => {
  res.json(ok('Consent text', { text: CONSENT_TEXT }));
});

// POST /credit-reports — pull a CRIF report (soft pull) for a customer who has consented
router.post('/', pullLimiter, async (req: Request, res: Response) => {
  const id = parseIdentity(req.body);
  if ('error' in id) { res.status(400).json(fail(id.error!)); return; }
  const leadId = typeof req.body?.leadId === 'string' && req.body.leadId ? req.body.leadId : null;

  // A report for the same mobile in the last 30 days is offered instead of a second paid pull
  if (req.body?.force !== true) {
    const recent = await findRecentReport(id.mobile, 30, canSeeAll(req) ? undefined : req.user!.id);
    if (recent) { res.status(409).json({ success: false, message: 'A report for this mobile was pulled recently', data: recent }); return; }
  }

  const report = await pullCreditReport(
    { name: id.name, mobile: id.mobile, pan: id.pan, leadId },
    { id: req.user!.id, email: req.user!.email, role: req.user!.roles[0] ?? 'UNKNOWN', ip: req.ip },
  );
  const message = report.status === 'UNAVAILABLE'
    ? (FAILURE_MESSAGES[report.errorCode ?? ''] ?? resultMessage(report.status))
    : resultMessage(report.status);
  // 422, not 502: Cloudflare replaces a 502 from the server with its own page, hiding this message
  res.status(report.status === 'UNAVAILABLE' ? 422 : 201).json(report.status === 'UNAVAILABLE' ? { success: false, message, data: report } : ok(message, report));
});

// GET /credit-reports — pulled reports. Admin: all, filterable by portal. Others: their own.
router.get('/', async (req: Request, res: Response) => {
  const page = Math.max(0, parseInt(String(req.query.page ?? '0'), 10) || 0);
  const size = Math.min(100, Math.max(1, parseInt(String(req.query.size ?? '20'), 10) || 20));
  res.json(ok('Credit reports', await listCreditReports({ ...parseFilters(req), page, size })));
});

// GET /credit-reports/export — CSV of the pull log (admin only), same filters as the list
router.get('/export', requireRoles('ADMIN'), async (req: Request, res: Response) => {
  const filters = parseFilters(req);
  const csv = await exportCreditReportsCsv(filters);
  await recordExport(req, 'EXPORT_CREDIT_REPORTS_CSV', { filters });
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="credit-reports-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(csv);
});

// GET /credit-reports/leads — landing-page credit checks handed to the Ops team, by score band.
// OPERATIONS: the ones assigned to them. ADMIN: all, optionally for one employee (?assignedTo=email).
router.get('/leads', requireRoles('ADMIN', 'OPERATIONS'), async (req: Request, res: Response) => {
  const page = Math.max(0, parseInt(String(req.query.page ?? '0'), 10) || 0);
  const size = Math.min(100, Math.max(1, parseInt(String(req.query.size ?? '20'), 10) || 20));
  const band = String(req.query.band ?? 'ALL').toUpperCase() as CreditLeadBand;
  const assignedTo = canSeeAll(req)
    ? (typeof req.query.assignedTo === 'string' && req.query.assignedTo.trim() ? req.query.assignedTo.trim() : undefined)
    : req.user!.email;
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const [data, team] = await Promise.all([
    listCreditLeads({ band: CREDIT_LEAD_BANDS.includes(band) ? band : 'ALL', assignedTo, q: q || undefined, page, size }),
    canSeeAll(req) ? activeOpsUsers() : Promise.resolve([]),
  ]);
  res.json(ok('Credit leads', { ...data, team: team.map(u => u.email) }));
});

// GET /credit-reports/:id/pdf — the report as a PDF download
router.get('/:id/pdf', async (req: Request, res: Response) => {
  const { pdf, fileName } = await renderCreditReportPdf(req.params.id, { id: req.user!.id, email: req.user!.email, canSeeAll: canSeeAll(req) });
  sendPdf(res, pdf, fileName);
});

export default router;

// ═══ Public — landing page (no login) ═════════════════════════════════════════
export const publicCreditReportRouter = Router();

// Per-IP cap on public pulls; the global daily cap (PUBLIC_CREDIT_REPORT_DAILY_CAP) bounds the bureau bill
const publicPullLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  max: parseInt(process.env.PUBLIC_CREDIT_REPORT_PER_IP ?? '50', 10) || 50,   // offices share one IP
  message: { success: false, message: 'You have reached today\'s limit for credit report requests. Please try again tomorrow.' },
  standardHeaders: true,
  legacyHeaders: false,
});
const publicDownloadLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false });

publicCreditReportRouter.use((_req, res, next) => {
  if (!publicPullsEnabled()) { res.status(404).json(fail('Not found')); return; }
  next();
});

publicCreditReportRouter.get('/consent', (_req: Request, res: Response) => {
  res.json(ok('Consent text', { text: CONSENT_TEXT }));
});

// POST /public/credit-report — visitor pulls their own report; returns a 30-minute download link
publicCreditReportRouter.post('/', publicPullLimiter, async (req: Request, res: Response) => {
  const id = parseIdentity(req.body);
  if ('error' in id) { res.status(400).json(fail(id.error!)); return; }

  // Same name + mobile within 30 days → reuse that report (no second bureau charge)
  let report = await findRecentPublicMatch(id.name, id.mobile, id.pan);
  if (!report) {
    if (await publicDailyCapReached()) {
      res.status(503).json(fail('Credit report requests are busy right now. Please try again later or contact us on WhatsApp.'));
      return;
    }
    report = await pullCreditReport({ name: id.name, mobile: id.mobile, pan: id.pan }, { ...PUBLIC_REQUESTER, ip: req.ip });
    // Every new landing-page check is a lead for the Ops team, handed out in turn. A request the bureau
    // rejected as wrong details is left out (the visitor is told to correct and retry). A mobile CIBIL could
    // not match is still the visitor's own contact number, so it stays a lead — Ops can call and help.
    if (report.errorCode !== 'INVALID_PROVIDER_REQUEST') {
      try {
        const lead = await leadForCreditCheck({ name: id.name, mobile: id.mobile });
        await linkReportToLead(report.id, lead.id);
      } catch (err) {
        console.error(`[CreditReport] ${report.id}: could not create the lead —`, (err as Error).message);
      }
    }
  }

  const message = resultMessage(report.status);
  if (report.status === 'UNAVAILABLE') {
    res.status(422).json(fail(report.errorCode === 'INVALID_PROVIDER_REQUEST'   // 422 so Cloudflare passes the message through
      ? 'We could not match these details. Please check your name (exactly as on PAN), mobile number and PAN.'
      : report.errorCode === 'MOBILE_NOT_MATCHED'
        ? 'CIBIL could not match this mobile number to your PAN. Please try again with the mobile number registered with your bank or on your loans and credit cards.'
        : report.errorCode === 'UNREADABLE_REPORT'
        ? 'We received your report but could not prepare it right now. Our team will contact you shortly.'
        : message));
    return;
  }
  res.status(201).json(ok(message, {
    id: report.id,
    status: report.status,
    // No score here: the page does not show it (confidential); it is only in the PDF
    downloadToken: report.status === 'SUCCESS' ? signDownloadToken(report.id) : null,
  }));
});

// GET /public/credit-report/:id/pdf?token=… — download with the link from the pull
publicCreditReportRouter.get('/:id/pdf', publicDownloadLimiter, async (req: Request, res: Response) => {
  const token = typeof req.query.token === 'string' ? req.query.token : '';
  if (!verifyDownloadToken(req.params.id, token)) { res.status(403).json(fail('This download link has expired. Please fetch the report again.')); return; }
  const { pdf, fileName } = await renderCreditReportPdf(req.params.id, 'PUBLIC_TOKEN');
  sendPdf(res, pdf, fileName);
});
