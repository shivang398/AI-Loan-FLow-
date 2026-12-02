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

// GET /team/ops
router.get('/ops', async (req: Request, res: Response) => {
  let rmId: string | undefined;
  if (req.user!.roles.includes('ADMIN') && typeof req.query.rmId === 'string' && req.query.rmId) {
    rmId = req.query.rmId;
  } else {
    const me = await salesOpsDb.connector.findUnique({ where: { userId: req.user!.id }, select: { id: true } });
    if (!me) { res.status(404).json(fail('Your staff profile is missing — ask the admin to add you in User Management')); return; }
    rmId = me.id;
  }

  const mappings = await salesOpsDb.hierarchyMapping.findMany({
    where: { managerId: rmId, role: 'TEAM' },
    include: { connector: { select: { id: true, userId: true, firstName: true, lastName: true, email: true, status: true, region: true } } },
  });
  const staff = mappings.map((m) => m.connector).filter((c): c is NonNullable<typeof c> => !!c);
  if (staff.length === 0) { res.json(ok('Team', { members: [], totals: null })); return; }

  // Leads are assigned by login e-mail; the login is the source of truth for it
  const users = await authDb.user.findMany({ where: { id: { in: staff.map((s) => s.userId) } }, select: { id: true, email: true, status: true } });
  const emailOf = new Map(users.map((u) => [u.id, u.email]));
  const emails = users.map((u) => u.email);

  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(); todayEnd.setHours(23, 59, 59, 999);
  const now = new Date();

  const [byStatus, callbacksDue, overdue, calls] = await Promise.all([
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
      callbacksDueToday: callbacksDue.find((r) => r.assignedTo === email)?._count._all ?? 0,
      callbacksOverdue: overdue.find((r) => r.assignedTo === email)?._count._all ?? 0,
      callsToday: mine.length,
      interestedToday: dispositions.INTERESTED ?? 0,
      dispositionsToday: dispositions,
      lastCallAt: mine.reduce<Date | null>((a, c) => (!a || c.calledAt > a ? c.calledAt : a), null),
    };
  });

  const sum = (f: (m: typeof members[number]) => number) => members.reduce((a, m) => a + f(m), 0);
  res.json(ok('Team', {
    members,
    totals: {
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

export default router;
