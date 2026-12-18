import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, type Summary, type UsageRecord } from './services/api';
import { Header, DashboardTitle, Filters, Metrics, PerformanceTable, InsightPanel } from './components/DashboardParts';
import { Charts } from './components/Charts';
import './App.css';

function App() {
 const [services,setServices]=useState<string[]>([]),[usage,setUsage]=useState<UsageRecord[]>([]),[summary,setSummary]=useState<Summary|null>(null);
 const [busy,setBusy]=useState(true),[error,setError]=useState(''),[service,setService]=useState('all'),[start,setStart]=useState(''),[end,setEnd]=useState(''),[search,setSearch]=useState('');
 const load=useCallback(async()=>{setBusy(true);setError('');try{const [s,u,m]=await Promise.all([api.services(),api.usage(),api.summary()]);setServices(s);setUsage(u);setSummary(m);}catch(e){setError(e instanceof Error?e.message:'Unable to load dashboard data.');}finally{setBusy(false)}},[]);
 useEffect(()=>{void load()},[load]);
 const visible=useMemo(()=>usage.filter(r=>(service==='all'||r.service===service)&&(!start||r.date>=start)&&(!end||r.date<=end)&&(!search||r.service.includes(search.trim().toLowerCase()))),[usage,service,start,end,search]);
 const filteredSummary=useMemo(()=>{const requests=visible.reduce((s,r)=>s+r.requests,0),errors=visible.reduce((s,r)=>s+r.errors,0),cost=visible.reduce((s,r)=>s+(r.cost_usd??0),0),lat=visible.flatMap(r=>r.p95_ms===null?[]:[r.p95_ms]);return {totalRequests:requests,totalErrors:errors,errorRate:requests?errors/requests*100:0,totalCost:cost,averageP95Ms:lat.length?lat.reduce((s,n)=>s+n,0)/lat.length:null,records:visible.length}},[visible]);
 const dates=useMemo(()=>visible.map(r=>r.date).sort(),[visible]);const range=dates.length?`${dates[0]} — ${dates[dates.length-1]}`:'No matching dates';
 return <div className="app-shell"><Header refresh={()=>void load()} busy={busy}/><main className="dashboard"><DashboardTitle from={dates[0]??'—'} to={dates[dates.length-1]??'—'}/>{error&&<div className="error-banner" role="alert"><b>Could not load dashboard.</b> {error}<button onClick={()=>void load()}>Try again</button></div>}{busy&&!summary?<div className="loading">Loading service usage…</div>:summary&&<><Metrics summary={filteredSummary} count={visible.length}/><Filters services={services} service={service} setService={setService} start={start} setStart={setStart} end={end} setEnd={setEnd} search={search} setSearch={setSearch} reset={()=>{setService('all');setStart('');setEnd('');setSearch('')}}/>{visible.length?<><Charts rows={visible}/><div className="lower-grid"><PerformanceTable rows={visible}/><InsightPanel rows={visible}/></div></>:<div className="panel empty">No data matches these filters. Adjust the service, date range, or search.</div>}</>}{!busy&&!summary&&!error&&<div className="empty">No usage data is available.</div>}<footer>Service usage monitoring <span>Data sourced from the connected usage dataset</span><span className="sr-only">Selected date range: {range}</span></footer></main></div>;
}
export default App;
