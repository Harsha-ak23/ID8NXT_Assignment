import { filterRecords, normalizeRows, summarize, CleanRecord } from '../src/data';
const sample: CleanRecord[] = normalizeRows([
 { date:'2026-10-01',service:'Payments-API',region:'x',requests:100,errors:5,p95_ms:20,cost_usd:10 },
 { date:'2026-10-02',service:'payments-api',region:'x',requests:100,errors:10,p95_ms:null,cost_usd:-2 },
 { date:'bad',service:'bad',region:'x',requests:1,errors:0,p95_ms:1,cost_usd:1 },
]);
test('sums requests, weighted error rate, valid costs and available latency', () => expect(summarize(sample)).toEqual({totalRequests:200,totalErrors:15,errorRate:7.5,totalCost:10,averageP95Ms:20,records:2}));
test('drops exact duplicates and invalid required values, preserves null latency and excludes invalid cost only', () => {
 const rows = normalizeRows([{date:'2026-01-01',service:'A',region:'r',requests:3,errors:0,p95_ms:null,cost_usd:-1},{date:'2026-01-01',service:'A',region:'r',requests:3,errors:0,p95_ms:null,cost_usd:-1},{date:'2026-01-01',service:'A',region:'r',requests:-1,errors:0,p95_ms:3,cost_usd:2}]);
 expect(rows).toHaveLength(1); expect(rows[0].p95_ms).toBeNull(); expect(rows[0].cost_usd).toBeNull();
});
test('filters by normalized service and inclusive dates', () => expect(filterRecords(sample,{service:'PAYMENTS-API',startDate:'2026-10-02'})).toHaveLength(1));
