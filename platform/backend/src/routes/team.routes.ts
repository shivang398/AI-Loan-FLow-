import { Router, Request, Response } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import { requireRoles } from '../middleware/role.middleware';
import { authDb, customerDb, salesOpsDb } from '../config/prisma';
import { ok, fail } from '../utils/response';

/**
 * An RM's internal team: the Operations staff mapped to them (hierarchy_mapping role TEAM), with each
 * person's lead workload and today's calls. ADMIN can look at any RM's team with ?rmId=<connector id>.
 */
const router = Router();
router.use(authenticate);
router.use(requireRoles('ADMIN', 'RM'));

const CLOSED = ['REJECTED', 'DISBURSED', 'CONVERTED', 'CLOSED'];
const WON = ['CONVERTED', 'DISBURSED'];

/** The Operations staff in the caller's team (ADMIN: any RM's, with ?rmId=). null = caller has no staff profile. */
async function teamOf(req: Request) {
  let rmId: string;
  if (req.user!.roles.includes('ADMIN') && typeof req.query.rmId === 'string' && req.query.rmId) {
    rmId = req.query.rmId;
  } else {
    const me = await salesOpsDb.connector.findUnique({ where: { userId: req.user!.id }, select: { id: true } });
    if (!me) return null;
    rmId = me.id;
  }
  const mappings = await salesOpsDb.hierarchyMapping.findMany({
    where: { managerId: rmId, role: 'TEAM' },
    include: { connector: { select: { id: true, userId: true, firstName: true, lastName: true, email: true, status: true, region: true } } },
  });
  return mappings.map((m) => m.connector).filter((c): c is NonNullable<typeof c> => !!c);
}

const NO_PROFILE = 'Your staff profile is missing — ask the admin to add you in User Management';

// GET /team/ops
router.get('/ops', async (req: Request, res: Response) => {
  const staff = await teamOf(req);
  if (!staff) { res.status(404).json(fail(NO_PROFILE)); return; }
  if (staff.length === 0) { res.json(ok('Team', { members: [], totals: null })); return; }

  // Leads are assigned by login e-mail; the login is the source of truth for it
  const users = await authDb.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, email: true, status: true } });
  const emailOf = new Map(users.map((u) => [u.id, u.email]));
  const emails = users.map((u) => u.email);

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
  const now = new Date();

  const [bySource, byStatus, callbacksDue, overdue, calls] = await Promise.all([
    // Where each person's open leads came from: website Apply form, website credit check, WhatsApp, …
    customerDb.lead.groupBy({ by: ['assignedTo', 'source'], where: { assignedTo: { in: emails }, status: { notIn: CLOSED } }, _count: { _all: true } }),
    customerDb.lead.groupBy({ by: ['assignedTo', 'status'], where: { assignedTo: { in: emails } }, _count: { _all: true } }),
    customerDb.lead.groupBy({ by: ['assignedTo'], where: { assignedTo: { in: emails }, status: { notIn: CLOSED }, nextCallbackAt: { lte: todayEnd } }, _count: { _all: true } }),
    customerDb.lead.groupBy({ by: ['assignedTo'], where: { assignedTo: { in: emails }, status: { notIn: CLOSED }, nextCallbackAt: { lt: now } }, _count: { _all: true } }),
    customerDb.callLog.findMany({ where: { telecallerId: { in: staff.map((s) => s.userId) }, calledAt: { gte: todayStart } }, select: { telecallerId: true, disposition: true, calledAt: true } }),
  ]);

  const members = staff.map((s) => {
    const email = emailOf.get(s.userId) ?? s.email ?? '';
    const rows = byStatus.filter((r) => r.assignedTo === email);
    const count = (pred: (st: string) => boolean) => rows.filter((r) => pred(r.status)).reduce((a, r) => a + r._count._all, 0);
    const mine = calls.filter((c) => c.telecallerId === s.userId);
    const dispositions: Record<string, number> = {};
    for (const c of mine) dispositions[c.disposition] = (dispositions[c.disposition] ?? 0) + 1;
    return {
      connectorId: s.id,
      name: `${s.firstName} ${s.lastName}`.trim(),
      email,
      status: s.status,
      leads: {
        total: count(() => true),
        open: count((st) => !CLOSED.includes(st)),
        fresh: count((st) => st === 'NEW'),
        won: count((st) => WON.includes(st)),
        lost: count((st) => st === 'REJECTED'),
      },
      openBySource: Object.fromEntries(bySource.filter((r) => r.assignedTo === email).map((r) => [r.source, r._count._all])) as Record<string, number>,
      callbacksDueToday: callbacksDue.find((r) => r.assignedTo === email)?._count._all ?? 0,
      callbacksOverdue: overdue.find((r) => r.assignedTo === email)?._count._all ?? 0,
      callsToday: mine.length,
      interestedToday: dispositions.INTERESTED ?? 0,
      dispositionsToday: dispositions,
      lastCallAt: mine.reduce<Date | null>((a, c) => (!a || c.calledAt > a ? c.calledAt : a), null),
    };
  });

  const sum = (f: (m: typeof members[number]) => number) => members.reduce((a, m) => a + f(m), 0);
  const openBySource: Record<string, number> = {};
  for (const r of bySource) openBySource[r.source] = (openBySource[r.source] ?? 0) + r._count._all;
  res.json(ok('Team', {
    members,
    totals: {
      openBySource,
      people: members.length,
      openLeads: sum((m) => m.leads.open),
      freshLeads: sum((m) => m.leads.fresh),
      callsToday: sum((m) => m.callsToday),
      interestedToday: sum((m) => m.interestedToday),
      callbacksOverdue: sum((m) => m.callbacksOverdue),
      won: sum((m) => m.leads.won),
    },
  }));
});

// GET /team/ops/:connectorId/leads — one team member's leads (open first): who, where from, where they live, call status
router.get('/ops/:connectorId/leads', async (req: Request, res: Response) => {
  const staff = await teamOf(req);
  if (!staff) { res.status(404).json(fail(NO_PROFILE)); return; }
  const member = staff.find((s) => s.id === req.params.connectorId);
  if (!member) { res.status(403).json(fail('This person is not in your team')); return; }
  const user = await authDb.user.findUnique({ where: { id: member.userId }, select: { email: true } });
  if (!user) { res.json(ok('Leads', [])); return; }

  const leads = await customerDb.lead.findMany({
    where: { assignedTo: user.email },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: {
      id: true, firstName: true, lastName: true, mobile: true, source: true, status: true, loanType: true, loanAmount: true,
      currentCity: true, currentDistrict: true, currentState: true, currentPincode: true,
      lastDisposition: true, lastCalledAt: true, nextCallbackAt: true, totalAttempts: true, createdAt: true,
    },
  });
  // Credit-check leads carry no address; their credit score is the useful context
  const creditIds = leads.filter((l) => l.source === 'CREDIT_CHECK').map((l) => l.id);
  const reports = creditIds.length
    ? await customerDb.creditReport.findMany({ where: { leadId: { in: creditIds } }, select: { leadId: true, score: true, status: true, createdAt: true }, orderBy: { createdAt: 'desc' } })
    : [];
  const scoreOf = new Map<string, { score: number | null; status: string }>();
  for (const r of reports) if (r.leadId && !scoreOf.has(r.leadId)) scoreOf.set(r.leadId, { score: r.score, status: r.status });

  const open = (s: string) => !CLOSED.includes(s);
  const sorted = [...leads].sort((a, b) => Number(open(b.status)) - Number(open(a.status)));
  res.json(ok('Leads', sorted.map((l) => ({ ...l, creditCheck: scoreOf.get(l.id) ?? null }))));
});

export default router;
