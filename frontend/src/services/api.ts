export interface UsageRecord { date: string; service: string; region: string; requests: number; errors: number; p95_ms: number | null; cost_usd: number | null }
export interface Summary { totalRequests: number; totalErrors: number; errorRate: number; totalCost: number; averageP95Ms: number | null; records: number }
async function get<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json() as Promise<T>;
}
export const api = {
  services: () => get<string[]>('/api/services'),
  usage: () => get<UsageRecord[]>('/api/usage'),
  summary: () => get<Summary>('/api/summary'),
};
