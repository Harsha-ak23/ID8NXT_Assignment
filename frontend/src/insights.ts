import type { UsageRecord } from './services/api';

export interface InsightComparison {
  available: boolean;
  latestStart: string;
  latestEnd: string;
  previousStart: string;
  previousEnd: string;
  insights: string[];
}

const shiftDay = (day: string, amount: number) => {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
};

export function compareSevenDayWindows(rows: UsageRecord[]): InsightComparison {
  const dates = rows.map(r => r.date).sort();
  if (!dates.length) return { available: false, latestStart: '', latestEnd: '', previousStart: '', previousEnd: '', insights: [] };
  const latestEnd = dates[dates.length - 1];
  const latestStart = shiftDay(latestEnd, -6);
  const previousEnd = shiftDay(latestStart, -1);
  const previousStart = shiftDay(previousEnd, -6);
  const latestDays = Array.from({ length: 7 }, (_, i) => shiftDay(latestStart, i));
  const previousDays = Array.from({ length: 7 }, (_, i) => shiftDay(previousStart, i));
  const services = [...new Set(rows.map(r => r.service))];
  const coversWindow = (service: string, window: string[]) => {
    const seen = new Set(rows.filter(r => r.service === service && window.includes(r.date)).map(r => r.date));
    return window.every(day => seen.has(day));
  };
  const available = services.some(s => coversWindow(s, latestDays) && coversWindow(s, previousDays));
  if (!available) return { available: false, latestStart, latestEnd, previousStart, previousEnd, insights: [] };
  const total = (service: string, window: string[]) => rows.filter(r => r.service === service && window.includes(r.date)).reduce((a, r) => ({ requests: a.requests + r.requests, errors: a.errors + r.errors }), { requests: 0, errors: 0 });
  const insights: string[] = [];
  for (const service of services) {
    if (!coversWindow(service, latestDays) || !coversWindow(service, previousDays)) continue;
    const prev = total(service, previousDays), latest = total(service, latestDays);
    if (prev.requests > 0 && latest.requests > 0) {
      const change = (latest.requests - prev.requests) / prev.requests * 100;
      if (change <= -15) insights.push(`${service}: requests changed ${change.toFixed(1)}% (${prev.requests.toLocaleString()} → ${latest.requests.toLocaleString()}).`);
      const before = prev.errors / prev.requests * 100, now = latest.errors / latest.requests * 100;
      if (now - before >= 0.5) insights.push(`${service}: error rate changed +${(now - before).toFixed(2)} percentage points (${before.toFixed(2)}% → ${now.toFixed(2)}%).`);
    }
  }
  return { available: true, latestStart, latestEnd, previousStart, previousEnd, insights };
}
