import { v4 as uuidv4 } from 'uuid';
import { authDb, customerDb } from '../config/prisma';

/** Lead sources that are handed out automatically, in turn, to the active OPERATIONS staff. */
export const AUTO_ASSIGN_SOURCES = ['WEBSITE', 'CREDIT_CHECK'];
const CLOSED_STATUSES = ['REJECTED', 'DISBURSED', 'CONVERTED', 'CLOSED'];

/** Active OPERATIONS users, in a fixed order (by email) so the rotation is stable. */
export async function activeOpsUsers() {
  const users = await authDb.user.findMany({
    where: { status: 'ACTIVE', userRoles: { some: { role: { name: 'OPERATIONS' } } } },
    select: { id: true, email: true },
    orderBy: { email: 'asc' },
  });
  return users;
}

// One assignment at a time, so two sign-ups arriving together don't both go to the same person
let queue: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

/**
 * The next OPERATIONS user in the round-robin: the one after whoever received the most recent
 * auto-assigned lead. Returns null when there is no active OPERATIONS user (the lead stays unassigned).
 */
async function pickNext(): Promise<string | null> {
  const ops = (await activeOpsUsers()).map(u => u.email);
  if (ops.length === 0) return null;
  const last = await customerDb.lead.findFirst({
    where: { source: { in: AUTO_ASSIGN_SOURCES }, assignedTo: { in: ops } },
    orderBy: { createdAt: 'desc' },
    select: { assignedTo: true },
  });
  const i = last?.assignedTo ? ops.indexOf(last.assignedTo) : -1;
  return ops[(i + 1) % ops.length];
}

/**
 * Who already handles this customer: the assignee of their latest open lead (same mobile), if that person
 * is still an active OPERATIONS user. Keeps one customer with one person — e.g. a credit check followed by
 * the Apply form doesn't land with two different people.
 */
async function currentOwner(mobile: unknown): Promise<string | null> {
  if (typeof mobile !== 'string' || !mobile) return null;
  const open = await customerDb.lead.findFirst({
    where: { mobile, status: { notIn: CLOSED_STATUSES }, assignedTo: { not: null } },
    orderBy: { createdAt: 'desc' },
    select: { assignedTo: true },
  });
  if (!open?.assignedTo) return null;
  const ops = (await activeOpsUsers()).map(u => u.email);
  return ops.includes(open.assignedTo) ? open.assignedTo : null;
}

/** Create a lead and give it to whoever already handles this customer, otherwise the next OPERATIONS user. */
export function createAutoAssignedLead(data: Record<string, unknown> & { source: string }) {
  return serial(async () => {
    const assignedTo = (await currentOwner(data.mobile)) ?? await pickNext();
    return customerDb.lead.create({
      data: { id: uuidv4(), ...(data as any), assignedTo, status: 'NEW', createdAt: new Date() },
    });
  });
}

/**
 * A landing-page credit check becomes a lead for the Ops team: an open lead with the same mobile is
 * reused (and assigned if it had nobody), otherwise a new CREDIT_CHECK lead is created and assigned in turn.
 * The PAN is not copied: credit reports deliberately keep only a hash of it.
 */
export async function leadForCreditCheck(input: { name: string; mobile: string }) {
  return serial(async () => {
    const open = await customerDb.lead.findFirst({
      where: { mobile: input.mobile, status: { notIn: CLOSED_STATUSES } },
      orderBy: { createdAt: 'desc' },
    });
    if (open) {
      if (open.assignedTo) return open;
      const assignedTo = await pickNext();
      return assignedTo ? customerDb.lead.update({ where: { id: open.id }, data: { assignedTo } }) : open;
    }
    const [firstName, ...rest] = input.name.split(' ');
    const assignedTo = await pickNext();
    return customerDb.lead.create({
      data: {
        id: uuidv4(), firstName, lastName: rest.join(' '), email: '', mobile: input.mobile, panNumber: '',
        source: 'CREDIT_CHECK', assignedTo, status: 'NEW', createdAt: new Date(),
      },
    });
  });
}
