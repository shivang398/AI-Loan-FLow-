import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.middleware';
import { requireRoles } from '../middleware/role.middleware';
import * as salesOpsService from '../services/salesops.service';
import * as authService from '../services/auth.service';
import { ok, fail } from '../utils/response';

const CreateConnectorSchema = z.object({
  userId: z.string().min(1),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  region: z.string().optional(),
  platformRole: z.string().optional(),
});

const SelfRegisterSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  region: z.string().optional(),
});

const UpdateConnectorStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'INACTIVE', 'PENDING_APPROVAL', 'SUSPENDED']),
  remarks: z.string().optional(),
});

const AssignManagerSchema = z.object({
  managerId: z.string().min(1),
  role: z.enum(salesOpsService.MAPPING_ROLES).optional(),
});

const OnboardSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  phone: z.string().optional(),
  region: z.string().optional(),
  rmId: z.string().optional(),
  pmId: z.string().optional(),
});

const router = Router();
router.use(authenticate);

const PRIVILEGED_ROLES = ['ADMIN', 'RM', 'OPERATIONS'];

function isPrivileged(roles: string[]): boolean {
  return roles.some(r => PRIVILEGED_ROLES.includes(r));
}

/** A Partner Manager (without a staff role) works only with the partners mapped to them. */
const isPartnerManagerOnly = (roles: string[]) => roles.includes('PARTNER_MANAGER') && !isPrivileged(roles);

/** The partners this Partner Manager manages (connector ids). */
async function myPartnerIds(req: Request): Promise<string[]> {
  const me = await salesOpsService.getConnectorByUserId(req.user!.id).catch(() => null);
  return me ? salesOpsService.reporteeIds(me.id, 'PARTNER_MANAGER') : [];
}

/** May this user read connector `id`? Staff: yes. Partner Manager: themselves or their partners. Partner: only themselves. */
async function canRead(req: Request, id: string) {
  if (isPrivileged(req.user!.roles)) return true;
  const mine = await salesOpsService.getConnectorByUserId(req.user!.id).catch(() => null);
  if (mine?.id === id) return true;
  return isPartnerManagerOnly(req.user!.roles) && (await myPartnerIds(req)).includes(id);
}

// GET /connectors/me — current user's connector profile
router.get('/me', async (req: Request, res: Response) => {
  res.json(ok('Connector fetched', await salesOpsService.getConnectorByUserId(req.user!.id)));
});

// GET /connectors — privileged roles see all; CONNECTOR sees only themselves (MED-6)
router.get('/', async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string ?? '0');
  const size = parseInt(req.query.size as string ?? '50');

  const roles = req.query.roles as string | undefined;

  // Partner Manager: their own partners; the RM list is readable so they can see who covers a partner
  if (isPartnerManagerOnly(req.user!.roles)) {
    const wantsStaffList = roles === 'RM' || roles === 'PARTNER_MANAGER';
    res.json(ok('Connectors fetched', await salesOpsService.getConnectors({
      status: req.query.status as string,
      platformRole: wantsStaffList ? roles : 'CONNECTOR',
      ...(wantsStaffList ? {} : { ids: await myPartnerIds(req) }),
      page, size,
    })));
    return;
  }

  if (!isPrivileged(req.user!.roles)) {
    const mine = await salesOpsService.getConnectorByUserId(req.user!.id).catch(() => null);
    res.json(ok('Connectors fetched', { items: mine ? [mine] : [], total: mine ? 1 : 0, page: 0, size: 1 }));
    return;
  }

  res.json(ok('Connectors fetched', await salesOpsService.getConnectors({
    status: req.query.status as string,
    region: req.query.region as string,
    platformRole: roles,
    page, size,
  })));
});

// POST /connectors/self-register — any authenticated user can create their own profile
router.post('/self-register', async (req: Request, res: Response) => {
  const body = SelfRegisterSchema.safeParse(req.body);
  if (!body.success) { res.status(400).json(fail('Validation error', body.error.errors.map(e => e.message))); return; }
  const { firstName, lastName, phone, email, region } = body.data;
  const existing = await salesOpsService.getConnectorByUserId(req.user!.id).catch(() => null);
  if (existing) { res.json(ok('Connector profile already exists', existing)); return; }
  res.status(201).json(ok('Connector profile created', await salesOpsService.createConnector({
    userId: req.user!.id, firstName, lastName, phone, email, region,
    platformRole: 'CONNECTOR', createdBy: req.user!.email,
  })));
});

// POST /connectors
router.post('/', requireRoles('ADMIN'), async (req: Request, res: Response) => {
  const body = CreateConnectorSchema.safeParse(req.body);
  if (!body.success) { res.status(400).json(fail('Validation error', body.error.errors.map(e => e.message))); return; }
  const { userId, firstName, lastName, phone, email, region, platformRole } = body.data;
  res.status(201).json(ok('Connector created', await salesOpsService.createConnector({ userId, firstName, lastName, phone, email, region, platformRole, createdBy: req.user!.email })));
});

// POST /connectors/onboard — create a channel partner's login and profile in one step.
// ADMIN may pick the RM and Partner Manager; a Partner Manager's new partners are mapped to them.
router.post('/onboard', requireRoles('ADMIN', 'PARTNER_MANAGER'), async (req: Request, res: Response) => {
  const body = OnboardSchema.safeParse(req.body);
  if (!body.success) { res.status(400).json(fail('Validation error', body.error.errors.map(e => e.message))); return; }
  const { email, password, firstName, lastName, phone, region } = body.data;
  let { rmId, pmId } = body.data;
  if (isPartnerManagerOnly(req.user!.roles)) {
    const me = await salesOpsService.getConnectorByUserId(req.user!.id).catch(() => null);
    if (!me) { res.status(400).json(fail('Your staff profile is missing — ask the admin to add you in User Management')); return; }
    pmId = me.id;
    rmId = undefined;   // the admin sets a partner's RM
  }
  const { userId } = await authService.registerUser(email, password, 'CONNECTOR');
  const connector = await salesOpsService.createConnector({
    userId, firstName, lastName, phone: phone || undefined, email, region: region || undefined,
    platformRole: 'CONNECTOR', createdBy: req.user!.email,
  });
  if (rmId) await salesOpsService.assignManager(connector.id, rmId, 'RM', req.user!.id);
  if (pmId) await salesOpsService.assignManager(connector.id, pmId, 'PARTNER_MANAGER', req.user!.id);
  res.status(201).json(ok('Partner onboarded', connector));
});

// GET /connectors/:id/reportees?role=RM|PARTNER_MANAGER|TEAM — privileged, or own ID (CRIT-3)
router.get('/:id/reportees', async (req: Request, res: Response) => {
  if (!isPrivileged(req.user!.roles)) {
    const mine = await salesOpsService.getConnectorByUserId(req.user!.id).catch(() => null);
    if (!mine || mine.id !== req.params.id) { res.status(403).json(fail('Access denied')); return; }
  }
  const role = typeof req.query.role === 'string' && (salesOpsService.MAPPING_ROLES as readonly string[]).includes(req.query.role) ? req.query.role : undefined;
  res.json(ok('Reportees fetched', await salesOpsService.getReportees(req.params.id, role)));
});

// GET /connectors/:id/stats — privileged, own ID, or a Partner Manager's partner (CRIT-3)
router.get('/:id/stats', async (req: Request, res: Response) => {
  if (!(await canRead(req, req.params.id))) { res.status(403).json(fail('Access denied')); return; }
  res.json(ok('Stats fetched', await salesOpsService.getConnectorStats(req.params.id)));
});

// GET /connectors/:id — privileged, own ID, or a Partner Manager's partner (CRIT-3)
router.get('/:id', async (req: Request, res: Response) => {
  if (!(await canRead(req, req.params.id))) { res.status(403).json(fail('Access denied')); return; }
  res.json(ok('Connector fetched', await salesOpsService.getConnectorById(req.params.id)));
});

// PUT /connectors/:id
router.put('/:id', requireRoles('ADMIN'), async (req: Request, res: Response) => {
  const { firstName, lastName, phone, email, region, platformRole } = req.body;
  res.json(ok('Connector updated', await salesOpsService.updateConnector(req.params.id, { firstName, lastName, phone, email, region, platformRole }, req.user!.email)));
});

// PUT /connectors/:id/status — ADMIN, or a Partner Manager for their own partners. The login follows the profile.
router.put('/:id/status', requireRoles('ADMIN', 'PARTNER_MANAGER'), async (req: Request, res: Response) => {
  const body = UpdateConnectorStatusSchema.safeParse(req.body);
  if (!body.success) { res.status(400).json(fail('Validation error', body.error.errors.map(e => e.message))); return; }
  if (isPartnerManagerOnly(req.user!.roles) && !(await myPartnerIds(req)).includes(req.params.id)) {
    res.status(403).json(fail('This partner is not in your team')); return;
  }
  await salesOpsService.updateConnectorStatus(req.params.id, body.data.status, body.data.remarks ?? '', req.user!.email);
  const c = await salesOpsService.getConnectorById(req.params.id);
  if (c.userId) await authService.updateUserStatus(c.userId, body.data.status).catch(() => undefined);
  res.json(ok('Status updated', 'SUCCESS'));
});

// POST /connectors/:id/assign-manager
router.post('/:id/assign-manager', requireRoles('ADMIN'), async (req: Request, res: Response) => {
  const body = AssignManagerSchema.safeParse(req.body);
  if (!body.success) { res.status(400).json(fail('Validation error', body.error.errors.map(e => e.message))); return; }
  res.json(ok('Manager assigned', await salesOpsService.assignManager(req.params.id, body.data.managerId, body.data.role ?? 'RM', req.user!.id)));
});

// DELETE /connectors/:id/manager/:role — take a partner / staff member out of a team
router.delete('/:id/manager/:role', requireRoles('ADMIN'), async (req: Request, res: Response) => {
  if (!(salesOpsService.MAPPING_ROLES as readonly string[]).includes(req.params.role)) { res.status(400).json(fail('Unknown team type')); return; }
  await salesOpsService.removeManager(req.params.id, req.params.role);
  res.json(ok('Removed from team', 'SUCCESS'));
});

export default router;
