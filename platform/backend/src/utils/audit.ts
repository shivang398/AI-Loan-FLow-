import { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { authDb } from '../config/prisma';

/**
 * Records a data download (CSV / Excel export) in audit_logs: who, what, from which IP.
 * Never blocks or fails the download itself.
 */
export async function recordExport(req: Request, action: string, details?: Record<string, unknown>) {
  try {
    await authDb.auditLog.create({
      data: {
        id: uuidv4(), userId: req.user?.id ?? null, action,
        details: { email: req.user?.email, roles: req.user?.roles, ...details } as any,
        ipAddress: req.ip ?? null, createdAt: new Date(),
      },
    });
  } catch (err) {
    console.error(`[Audit] could not record ${action} —`, (err as Error).message);
  }
}
