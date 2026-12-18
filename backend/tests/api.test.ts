import request from 'supertest';
import { app } from '../src/app';
test('health and service endpoints return expected shapes', async () => {
 expect((await request(app).get('/api/health')).status).toBe(200);
 const services = await request(app).get('/api/services'); expect(services.status).toBe(200); expect(services.body).toContain('payments-api'); expect(services.body).toHaveLength(8);
});
test('summary responds to filters and rejects invalid ranges', async () => {
 const res = await request(app).get('/api/summary?service=auth-api&startDate=2026-10-01&endDate=2026-10-10');
 expect(res.status).toBe(200); expect(res.body.records).toBe(10); expect(res.body.totalRequests).toBeGreaterThan(0);
 expect((await request(app).get('/api/usage?startDate=2026-10-20&endDate=2026-10-01')).status).toBe(400);
});
