// One-time: hands out the landing-page credit checks made BEFORE auto-assignment existed, in turn, to the
// active OPERATIONS staff — the same way new checks are assigned (an open lead with the same mobile is reused).
// Run inside the backend container:
//   docker cp backend/scripts/assign-credit-check-leads.js realmoney-prod-backend-1:/app/assign-credit-leads.js
//   docker exec -w /app realmoney-prod-backend-1 node assign-credit-leads.js            (preview only — changes nothing)
//   docker exec -w /app realmoney-prod-backend-1 node assign-credit-leads.js --apply    (creates and assigns the leads)
// Skipped: checks the bureau rejected as wrong details (INVALID_PROVIDER_REQUEST) and test-mode (MOCK) pulls.
const { PrismaClient } = require('./dist/generated/prisma-customer');
const { activeOpsUsers, leadForCreditCheck } = require('./dist/services/leadAssignment.service.js');
const { linkReportToLead } = require('./dist/creditReport/creditReport.service.js');
const { unsealFromString } = require('./dist/creditReport/seal.js');

const APPLY = process.argv.includes('--apply');
const db = new PrismaClient();

(async () => {
  const ops = await activeOpsUsers();
  console.log(`Active OPERATIONS staff (${ops.length}): ${ops.map((u) => u.email).join(', ') || 'none'}`);
  if (ops.length === 0) { console.log('No one to assign to — add OPERATIONS users first.'); process.exit(1); }

  const rows = await db.creditReport.findMany({
    where: { requestedByRole: 'PUBLIC', leadId: null, source: 'LIVE', NOT: { errorCode: 'INVALID_PROVIDER_REQUEST' } },
    select: { id: true, name: true, mobileEnc: true, mobileLast4: true, status: true, score: true, createdAt: true },
    orderBy: { createdAt: 'asc' },   // oldest first, so the rotation follows the order people checked
  });
  const usable = rows.filter((r) => r.mobileEnc);
  console.log(`Unassigned landing-page credit checks: ${rows.length} (${rows.length - usable.length} skipped — mobile not stored)`);

  for (const r of usable) {
    const mobile = unsealFromString(r.mobileEnc, `${r.id}:mobile`);
    const label = `${r.createdAt.toISOString().slice(0, 10)}  ${r.name.padEnd(28).slice(0, 28)}  XXXXXX${r.mobileLast4}  ${r.status}${r.score ? ` ${r.score}` : ''}`;
    if (!APPLY) { console.log(`  would assign  ${label}`); continue; }
    const lead = await leadForCreditCheck({ name: r.name, mobile });
    await linkReportToLead(r.id, lead.id);
    console.log(`  ${label}  →  ${lead.assignedTo ?? 'unassigned'}`);
  }
  console.log(APPLY ? 'Done.' : '\nPreview only. Run again with --apply to assign them.');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
