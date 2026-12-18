import fs from 'node:fs';
import path from 'node:path';

export interface UsageRecord { date: string; service: string; region: string; requests: number; errors: number; p95_ms: number | null; cost_usd: number }
export interface CleanRecord extends Omit<UsageRecord, 'cost_usd'> { cost_usd: number | null }
const dataCandidates = [
  path.resolve(process.cwd(), 'data/service-usage.json'),
  path.resolve(process.cwd(), 'backend/data/service-usage.json'),
  path.resolve(__dirname, '../data/service-usage.json'),
  path.resolve(__dirname, '../../data/service-usage.json'),
];
const file = dataCandidates.find(candidate => fs.existsSync(candidate)) ?? dataCandidates[0];
const validDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;

export function normalizeRows(input: unknown[]): CleanRecord[] {
  const output: CleanRecord[] = [], exact = new Set<string>();
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    if (!validDate(r.date) || typeof r.service !== 'string' || !r.service.trim() || typeof r.region !== 'string' || !r.region.trim()) continue;
    const numeric = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
    if (!numeric(r.requests) || !numeric(r.errors)) continue;
    const latency = r.p95_ms === null ? null : numeric(r.p95_ms) ? r.p95_ms : null;
    const name = r.service.trim().toLowerCase();
    const record: CleanRecord = { date: r.date, service: name, region: r.region.trim(), requests: r.requests, errors: r.errors, p95_ms: latency, cost_usd: numeric(r.cost_usd) ? r.cost_usd : null };
    const key = JSON.stringify(record);
    if (exact.has(key)) continue;
    exact.add(key); output.push(record);
  }
  return output;
}
export function loadData(): CleanRecord[] { return normalizeRows(JSON.parse(fs.readFileSync(file, 'utf8')) as unknown[]); }
export function filterRecords(rows: CleanRecord[], q: { service?: string; startDate?: string; endDate?: string }): CleanRecord[] {
  return rows.filter(r => (!q.service || r.service === q.service.toLowerCase()) && (!q.startDate || r.date >= q.startDate) && (!q.endDate || r.date <= q.endDate));
}
export function summarize(rows: CleanRecord[]) {
  const requests = rows.reduce((s, r) => s + r.requests, 0), errors = rows.reduce((s, r) => s + r.errors, 0);
  const costs = rows.flatMap(r => r.cost_usd === null ? [] : [r.cost_usd]);
  const latencies = rows.flatMap(r => r.p95_ms === null ? [] : [r.p95_ms]);
  return { totalRequests: requests, totalErrors: errors, errorRate: requests ? errors / requests * 100 : 0, totalCost: costs.reduce((s, n) => s + n, 0), averageP95Ms: latencies.length ? latencies.reduce((s, n) => s + n, 0) / latencies.length : null, records: rows.length };
}
