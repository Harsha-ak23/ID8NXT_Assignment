import express, { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import { filterRecords, loadData, summarize } from './data';
export const app = express();
app.use(express.json());
// In production this file is compiled to backend/dist/src/app.js. Resolve the
// frontend relative to that location so it works when Render starts in backend/.
const frontendDist = path.resolve(__dirname, '../../../frontend/dist');
function query(req: Request, res: Response) {
  const { service, startDate, endDate } = req.query;
  if ([service, startDate, endDate].some(v => v !== undefined && typeof v !== 'string')) { res.status(400).json({ error: 'Query parameters must be strings' }); return null; }
  if ((startDate && Number.isNaN(Date.parse(`${startDate}T00:00:00Z`))) || (endDate && Number.isNaN(Date.parse(`${endDate}T00:00:00Z`))) || (startDate && endDate && startDate > endDate)) { res.status(400).json({ error: 'Invalid date range' }); return null; }
  return { service: service as string | undefined, startDate: startDate as string | undefined, endDate: endDate as string | undefined };
}
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/services', (_req, res) => res.json([...new Set(loadData().map(r => r.service))].sort()));
app.get('/api/usage', (req, res) => { const q = query(req, res); if (q) res.json(filterRecords(loadData(), q)); });
app.get('/api/summary', (req, res) => { const q = query(req, res); if (q) res.json(summarize(filterRecords(loadData(), q))); });
app.use(express.static(frontendDist));
app.get(/^(?!\/api\/).*/, (_req, res, next) => {
  res.sendFile(path.join(frontendDist, 'index.html'), error => {
    if (error) next(error);
  });
});
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('API request failed:', err);
  const detail = process.env.NODE_ENV === 'development' && err instanceof Error ? err.message : undefined;
  res.status(500).json({ error: 'Internal server error', ...(detail ? { detail } : {}) });
});
