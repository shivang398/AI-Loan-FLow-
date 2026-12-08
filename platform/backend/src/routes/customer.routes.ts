import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { authenticate } from '../middleware/auth.middleware';
import { requireRoles } from '../middleware/role.middleware';
import * as customerService from '../services/customer.service';
import { ok, fail } from '../utils/response';
import { createAutoAssignedLead } from '../services/leadAssignment.service';

const PAN_RE     = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const AADHAAR_RE = /^\d{12}$/;
const MOBILE_RE  = /^[6-9]\d{9}$/;
const PIN_RE     = /^\d{6}$/;

const customerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName:  z.string().min(1).max(100),
  email:     z.string().email('Invalid email'),
  mobile:    z.string().regex(MOBILE_RE, 'Invalid Indian mobile number (must start with 6-9 and be 10 digits)'),
});

const leadSchema = z.object({
  firstName:            z.string().min(1).max(100),
  lastName:             z.string().min(1).max(100),
  email:                z.string().email('Invalid email'),
  mobile:               z.string().regex(MOBILE_RE, 'Invalid Indian mobile number'),
  panNumber:            z.string().regex(PAN_RE, 'Invalid PAN format (e.g. ABCDE1234F)'),
  aadhaarNumber:        z.string().regex(AADHAAR_RE, 'Aadhaar must be exactly 12 digits').optional(),
  loanType:             z.string().optional(),
  loanAmount:           z.number().positive().optional(),
  assignedTo:           z.string().optional(),
  companyName:          z.string().max(255).optional(),
  profession:           z.string().max(50).optional(),
  netMonthlySalary:     z.number().min(0).optional(),
  gender:               z.string().max(20).optional(),
  maritalStatus:        z.string().max(30).optional(),
  dob:                  z.string().max(20).optional(),
  alternateContact:     z.string().max(20).optional(),
  whatsappNo:           z.string().max(20).optional(),
  officialEmail:        z.string().email().optional(),
  currentAddressLine1:  z.string().max(255).optional(),
  currentAddressLine2:  z.string().max(255).optional(),
  currentState:         z.string().max(100).optional(),
  currentDistrict:      z.string().max(100).optional(),
  currentCity:          z.string().max(100).optional(),
  currentPincode:       z.string().regex(PIN_RE, 'Pincode must be 6 digits').optional(),
  residenceType:        z.string().max(50).optional(),
  permanentAddressLine1: z.string().max(255).optional(),
  permanentAddressLine2: z.string().max(255).optional(),
  permanentState:       z.string().max(100).optional(),
  permanentDistrict:    z.string().max(100).optional(),
  permanentCity:        z.string().max(100).optional(),
  permanentPincode:     z.string().regex(PIN_RE).optional(),
  jobType:              z.string().max(50).optional(),
  designation:          z.string().max(100).optional(),
  modeOfSalary:         z.string().max(50).optional(),
  officeAddress:        z.string().max(500).optional(),
  officeState:          z.string().max(100).optional(),
  officeDistrict:       z.string().max(100).optional(),
  officeCity:           z.string().max(100).optional(),
  officePincode:        z.string().regex(PIN_RE).optional(),
  existingEmi:          z.number().min(0).optional(),
  hasPriorPersonalLoan: z.boolean().optional(),
});

const kycSchema = z.object({
  panNumber:     z.string().regex(PAN_RE, 'Invalid PAN format (e.g. ABCDE1234F)'),
  aadhaarNumber: z.string().regex(AADHAAR_RE, 'Aadhaar must be exactly 12 digits').optional(),
  kycStatus:     z.enum(['PENDING', 'VERIFIED', 'REJECTED']),
});

const addressSchema = z.object({
  addressType: z.enum(['PERMANENT', 'CURRENT', 'OFFICE']),
  street:      z.string().min(1).max(255),
  city:        z.string().min(1).max(100),
  state:       z.string().min(1).max(100),
  pincode:     z.string().regex(PIN_RE, 'Pincode must be 6 digits'),
  isPrimary:   z.boolean().optional(),
});

const router = Router();

// ── Public: website form submission — no auth required ─────────────────────
router.post('/leads', async (req: Request, res: Response) => {
  const parsed = leadSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json(fail(parsed.error.errors[0].message)); return; }
  // The visitor never chooses who handles them: the lead goes to the next OPERATIONS user in turn
  const { assignedTo: _ignored, ...data } = parsed.data;
  const lead = await createAutoAssignedLead({ ...data, source: 'WEBSITE' });
  res.status(201).json(ok('Lead created', { id: lead.id, status: lead.status }));
});

// ── All routes below require a staff login ─────────────────────────────────
// Leads and customers hold PAN, contact and income data: channel partners (CONNECTOR) must not read or
// edit other people's records, so everything past the public website form is staff-only.
router.use(authenticate);
router.use(requireRoles('ADMIN', 'RM', 'OPERATIONS'));

/** An Operations user (not also ADMIN or RM) works only on the leads assigned to them. */
const opsOnly = (req: Request) => {
  const roles = req.user!.roles;
  return roles.includes('OPERATIONS') && !roles.includes('ADMIN') && !roles.includes('RM');
};
/** The lead, if this user may see it; otherwise a 404 is sent and null returned. */
async function leadFor(req: Request, res: Response) {
  const lead = await customerService.getLeadById(req.params.id);
  if (opsOnly(req) && (lead.assignedTo ?? '').toLowerCase() !== req.user!.email.toLowerCase()) {
    res.status(404).json(fail('Lead not found'));
    return null;
  }
  return lead;
}

router.post('/', async (req: Request, res: Response) => {
  const parsed = customerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json(fail(parsed.error.errors[0].message)); return; }
  res.status(201).json(ok('Customer created', await customerService.createCustomer({ ...parsed.data, createdBy: req.user!.email })));
});

router.get('/', async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string ?? '0');
  const size = parseInt(req.query.size as string ?? '20');
  res.json(ok('Customers fetched', await customerService.getCustomers({ search: req.query.search as string, page, size })));
});

router.get('/leads', async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string ?? '0');
  const size = Math.min(1000, parseInt(req.query.size as string ?? '20') || 20);
  // Operations staff see their own leads only; ADMIN and RM can see everyone's (or filter by assignedTo)
  const assignedTo = opsOnly(req) ? req.user!.email : (req.query.assignedTo as string);
  res.json(ok('Leads fetched', await customerService.getLeads({ status: req.query.status as string, assignedTo, page, size })));
});

router.post('/leads/reassign', requireRoles('ADMIN', 'RM', 'OPERATIONS'), async (req: Request, res: Response) => {
  const { leadIds, assignTo, fromEmail } = req.body;

  // Offboarding path: unassign all open leads belonging to a departing user
  if (fromEmail && !leadIds) {
    if (opsOnly(req)) { res.status(403).json(fail('Only an admin or RM can hand over all of a user\'s leads')); return; }
    const { items } = await customerService.getLeads({ assignedTo: fromEmail, page: 0, size: 5000 });
    const open = items.filter((l: any) => !['CLOSED', 'REJECTED', 'DISBURSED'].includes(l.status));
    await Promise.all(open.map((l: any) => customerService.updateLead(l.id, { assignedTo: '' })));
    res.json(ok('Leads reassigned', { reassigned: open.length }));
    return;
  }

  if (!Array.isArray(leadIds) || leadIds.length === 0 || !assignTo) { res.status(400).json(fail('leadIds (array) and assignTo are required')); return; }
  if (opsOnly(req)) {
    const mine = await customerService.getLeads({ assignedTo: req.user!.email, page: 0, size: 5000 });
    const ids = new Set(mine.items.map((l: any) => l.id));
    if (!(leadIds as string[]).every(id => ids.has(id))) { res.status(403).json(fail('You can only hand over your own leads')); return; }
  }
  const results = await Promise.all((leadIds as string[]).map((id: string) => customerService.updateLead(id, { assignedTo: assignTo })));
  res.json(ok('Leads reassigned', { count: results.length }));
});

router.get('/leads/:id', async (req: Request, res: Response) => {
  const lead = await leadFor(req, res);
  if (lead) res.json(ok('Lead fetched', lead));
});

router.put('/leads/:id', async (req: Request, res: Response) => {
  if (!(await leadFor(req, res))) return;
  // Whitelist updatable fields — prevent mass assignment of id, createdBy, createdAt, etc.
  const { loanType, loanAmount, status, assignedTo, notes } = req.body;
  const updateData = Object.fromEntries(
    Object.entries({ loanType, loanAmount, status, assignedTo, notes }).filter(([, v]) => v !== undefined),
  );
  res.json(ok('Lead updated', await customerService.updateLead(req.params.id, updateData)));
});

// Sub-routes used by the Ops Dashboard for targeted single-field updates
router.put('/leads/:id/notes', requireRoles('ADMIN', 'OPERATIONS', 'RM'), async (req: Request, res: Response) => {
  if (!(await leadFor(req, res))) return;
  const { notes } = req.body;
  if (notes === undefined) { res.status(400).json(fail('notes is required')); return; }
  res.json(ok('Notes updated', await customerService.updateLead(req.params.id, { notes })));
});

router.put('/leads/:id/status', requireRoles('ADMIN', 'OPERATIONS', 'RM'), async (req: Request, res: Response) => {
  if (!(await leadFor(req, res))) return;
  const { status } = req.body;
  if (!status) { res.status(400).json(fail('status is required')); return; }
  res.json(ok('Status updated', await customerService.updateLead(req.params.id, { status })));
});

router.get('/:id', async (req: Request, res: Response) => {
  res.json(ok('Customer fetched', await customerService.getCustomerById(req.params.id)));
});

router.put('/:id', async (req: Request, res: Response) => {
  const { firstName, lastName, email, mobile } = req.body;
  res.json(ok('Customer updated', await customerService.updateCustomer(req.params.id, { firstName, lastName, email, mobile }, req.user!.email)));
});

router.put('/:id/kyc', requireRoles('ADMIN', 'OPERATIONS'), async (req: Request, res: Response) => {
  const parsed = kycSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json(fail(parsed.error.errors[0].message)); return; }
  res.json(ok('KYC updated', await customerService.updateKyc(req.params.id, parsed.data)));
});

router.post('/:id/addresses', async (req: Request, res: Response) => {
  const parsed = addressSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json(fail(parsed.error.errors[0].message)); return; }
  res.status(201).json(ok('Address added', await customerService.addAddress(req.params.id, parsed.data)));
});

export default router;
