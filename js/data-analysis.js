/* Model data & Business Intelligence. Tidak bergantung pada library eksternal.
   Fungsi murni digunakan dashboard dan unit test Node.js. */
(function (root, build) {
  const api = build();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BikeAnalysis = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  const MONTH_FULL = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
  const WEATHER = {1:'Cerah',2:'Kabut / berawan',3:'Hujan / salju ringan',4:'Cuaca ekstrem'};
  const KPI = [
    {key:'avgTotal',label:'Sewa per hari',target:5000,unit:'sewa/hari',icon:'bike'},
    {key:'avgRegistered',label:'Terdaftar per hari',target:4000,unit:'sewa/hari',icon:'user'},
    {key:'avgCasual',label:'Kasual per hari',target:900,unit:'sewa/hari',icon:'users'},
    {key:'pctTargetDays',label:'Hari ≥ 5.000 sewa',target:70,unit:'poin persentase',icon:'calendar',percent:true}
  ];
  // CSV UCI day.csv tidak memiliki field teks bebas atau koma di dalam nilai.
  function parseCSV(csv) {
    const lines=csv.replace(/^\uFEFF/,'').trim().split(/\r?\n/).filter(l=>l.trim());
    const headers=lines.shift()?.split(',').map(s=>s.trim()) || [];
    const required=['dteday','weathersit','temp','casual','registered','cnt'];
    if (!required.every(h=>headers.includes(h))) throw new Error('Kolom CSV wajib tidak lengkap.');
    const seen=new Set();
    return lines.map((line,i)=>{
      const cells=line.split(',');
      if(cells.length!==headers.length) throw new Error('Format CSV salah pada baris '+(i+2));
      const raw=Object.fromEntries(headers.map((h,j)=>[h,cells[j].trim()]));
      const date=raw.dteday;
      if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||seen.has(date)) throw new Error('Tanggal tidak valid/duplikat pada baris '+(i+2));
      seen.add(date);
      const row={date,period:date.slice(0,7),year:+date.slice(0,4),month:+date.slice(5,7),weather:+raw.weathersit,temp:+raw.temp,casual:+raw.casual,registered:+raw.registered,total:+raw.cnt};
      if(required.slice(1).some(k=>raw[k]==='' || !Number.isFinite(+raw[k])) || ![1,2,3,4].includes(row.weather) || row.temp<0 || row.temp>1 || ![row.casual,row.registered,row.total].every(n=>Number.isInteger(n)&&n>=0) || row.casual+row.registered!==row.total) throw new Error('Nilai tidak valid pada baris '+(i+2));
      return row;
    }).sort((a,b)=>a.date.localeCompare(b.date));
  }
  function filterRows(rows,{period=null,year=null,weather='all'}={}) {
    return rows.filter(r=>(!period||r.period===period)&&(!year||r.year===Number(year))&&(weather==='all'||r.weather===Number(weather)));
  }
  function summarize(rows) {
    const n=rows.length, sum=(key)=>rows.reduce((s,r)=>s+r[key],0);
    if(!n)return {n:0,total:0,avgTotal:null,avgRegistered:null,avgCasual:null,pctTargetDays:null,targetDays:0};
    const total=sum('total'),targetDays=rows.filter(r=>r.total>=5000).length;
    return {n,total,avgTotal:total/n,avgRegistered:sum('registered')/n,avgCasual:sum('casual')/n,pctTargetDays:100*targetDays/n,targetDays};
  }
  function status(value,target) {
    if(value===null||!Number.isFinite(value)) return {key:'none',label:'Tidak dinilai'};
    return value>=target?{key:'good',label:'Memenuhi'}:value>=0.8*target?{key:'warn',label:'Perhatian'}:{key:'bad',label:'Kritis'};
  }
  function monthly(rows,year,weather='all') {
    return MONTHS.map((label,i)=>({month:i+1,label,...summarize(filterRows(rows,{period:year+'-'+String(i+1).padStart(2,'0'),weather}))}));
  }
  function weatherSummary(rows,period) {
    // Semua cuaca pada bulan yang dipilih menjadi pembanding, bukan hanya cuaca yang difilter.
    return Object.entries(WEATHER).map(([key,label])=>({weather:+key,label,...summarize(filterRows(rows,{period,weather:key}))}));
  }
  function correlation(rows,x='temp',y='total') {
    if(rows.length<2)return null;
    const n=rows.length, ax=rows.reduce((a,r)=>a+r[x],0)/n, ay=rows.reduce((a,r)=>a+r[y],0)/n;
    const cov=rows.reduce((a,r)=>a+(r[x]-ax)*(r[y]-ay),0),sx=rows.reduce((a,r)=>a+(r[x]-ax)**2,0),sy=rows.reduce((a,r)=>a+(r[y]-ay)**2,0);
    return sx&&sy?Math.max(-1,Math.min(1,cov/Math.sqrt(sx*sy))):null;
  }
  const fmt=(x,decimals=0)=>x===null||!Number.isFinite(x)?'—':new Intl.NumberFormat('id-ID',{minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(x);
  function periodLabel(period){return MONTH_FULL[Number(period.slice(5,7))-1]+' '+period.slice(0,4);}
  function csvExport(rows) {
    return ['dteday,weathersit,temp,casual,registered,cnt',...rows.map(r=>[r.date,r.weather,r.temp,r.casual,r.registered,r.total].join(','))].join('\n')+'\n';
  }
  return {MONTHS,MONTH_FULL,WEATHER,KPI,parseCSV,filterRows,summarize,status,monthly,weatherSummary,correlation,fmt,periodLabel,csvExport};
});
