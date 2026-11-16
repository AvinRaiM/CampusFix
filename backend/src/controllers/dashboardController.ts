import type { Request, Response } from 'express'
import { getDashboard } from '../services/dashboardService'

/** GET /api/dashboard — role-aware, computed from real records. */
export async function dashboard(req: Request, res: Response): Promise<void> {
  const result = await getDashboard(req.user!)
  res.json({ data: result })
}
