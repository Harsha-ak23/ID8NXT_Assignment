import { compareSevenDayWindows } from '../../frontend/src/insights';
import type { UsageRecord } from '../../frontend/src/services/api';

const records = (days: string[]): UsageRecord[] => days.map(date => ({ date, service: 'auth-api', region: 'r', requests: 100, errors: 1, p95_ms: null, cost_usd: null }));
const days = (start: string, count: number) => Array.from({ length: count }, (_, i) => { const d = new Date(`${start}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); });

test('uses fixed calendar windows and reports unavailable when a date is missing', () => {
 const values = days('2026-10-01', 14).filter(d => d !== '2026-10-05');
 const result = compareSevenDayWindows(records(values));
 expect(result.latestStart).toBe('2026-10-08');
 expect(result.latestEnd).toBe('2026-10-14');
 expect(result.previousStart).toBe('2026-10-01');
 expect(result.previousEnd).toBe('2026-10-07');
 expect(result.available).toBe(false);
});

test('reports unavailable when fewer than two complete windows are represented', () => {
 const result = compareSevenDayWindows(records(days('2026-10-01', 10)));
 expect(result.available).toBe(false);
 expect(result.latestStart).toBe('2026-10-04');
 expect(result.previousStart).toBe('2026-09-27');
});
