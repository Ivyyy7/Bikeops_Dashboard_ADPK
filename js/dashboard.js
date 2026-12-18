/* Controller & view dashboard. Grafik SVG ringan, tanpa CDN atau npm. */
(function(){
  'use strict';
  const A=window.BikeAnalysis, $=id=>document.getElementById(id);
  const COLORS={teal:'#087F75',violet:'#5D67B0',amber:'#97530B',muted:'#526575',ink:'#142D3A',border:'#D8E2E5',light:'#E1F2EF'};
  const ICON={
    bike:'<circle cx="6" cy="18" r="4"/><circle cx="20" cy="18" r="4"/><path d="M6 18l6-10 4 10H6l8-6 6 6-3-12h4M10 8h4"/>',
    user:'<circle cx="12" cy="7" r="4"/><path d="M5 22v-2a7 7 0 0114 0v2"/>',
    users:'<circle cx="8" cy="8" r="3"/><circle cx="18" cy="8" r="3"/><path d="M2 22v-3a6 6 0 0112 0v3M16 15a5 5 0 016 5v2"/>',
    calendar:'<rect x="3" y="4" width="18" height="18" rx="3"/><path d="M3 10h18M8 2v4M16 2v4M8 16l3 3 6-6"/>'
  };
  let allRows=[],selectedRows=[];
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const icon=type=>'<svg aria-hidden="true" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+ICON[type]+'</svg>';
  function kpiCards(summary){
    $('kpis').innerHTML=A.KPI.map(k=>{
      const v=summary[k.key], st=A.status(v,k.target), diff=v===null?null:v-k.target, decimals=k.percent?1:0;
      const value=A.fmt(v,decimals)+(k.percent&&v!==null?'%':'');
      const delta=diff===null?'—':(diff>0?'+':diff<0?'−':'')+A.fmt(Math.abs(diff),decimals)+' '+k.unit;
      return '<article class="kpi-card"><div class="label"><span class="symbol">'+icon(k.icon)+'</span>'+esc(k.label)+'</div><div class="value-line"><strong class="value">'+value+'</strong><span class="badge status-'+st.key+'">'+st.label+'</span></div><div class="metric-footer"><span>Target '+A.fmt(k.target)+(k.percent?'%':'')+'</span><span class="delta '+st.key+'">'+delta+'</span></div></article>';
    }).join('');
  }
  function chart(rows,series,{selected,target=null,annotation=false,compact=false}={}){
    const w=880,h=compact?220:278,l=54,r=24,t=28,b=36,x=i=>l+(w-l-r)*i/11;
    const available=series.flatMap(s=>rows.map(r=>r[s.key]).filter(v=>v!==null));
    const vmax=Math.max(target||0,1,...available),top=Math.max(2000,Math.ceil(vmax/2000)*2000),y=v=>h-b-(h-b-t)*v/top;
    let out='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(series.map(s=>s.label).join(' dan ')+' menampilkan nilai tiap bulan. Data dalam tabel di bawah.')+'">';
    if(selected>=1 && selected<=12)out+='<rect x="'+(x(selected-1)-20)+'" y="'+t+'" width="40" height="'+(h-b-t)+'" rx="5" fill="'+COLORS.light+'"/>';
    for(let v=0;v<=top;v+=top/4){out+='<line x1="'+l+'" y1="'+y(v)+'" x2="'+(w-r)+'" y2="'+y(v)+'" stroke="'+COLORS.border+'"/><text x="'+(l-10)+'" y="'+(y(v)+4)+'" text-anchor="end" font-size="12" fill="'+COLORS.muted+'">'+A.fmt(v)+'</text>';}
    rows.forEach((m,i)=>{out+='<text x="'+x(i)+'" y="'+(h-12)+'" font-size="12" text-anchor="middle" fill="'+COLORS.muted+'">'+m.label+'</text>';});
    if(target!==null)out+='<line x1="'+l+'" y1="'+y(target)+'" x2="'+(w-r)+'" y2="'+y(target)+'" stroke="'+COLORS.amber+'" stroke-width="2" stroke-dasharray="6 5"/>';
    for(const s of series){
      let seg=[];
      const flush=()=>{if(seg.length){out+='<polyline points="'+seg.join(' ')+'" fill="none" stroke="'+s.color+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>';seg=[];}};
      rows.forEach((m,i)=>{if(m[s.key]===null){flush();return;}seg.push(x(i)+','+y(m[s.key]));});flush();
      rows.forEach((m,i)=>{if(m[s.key]===null)return;out+='<circle cx="'+x(i)+'" cy="'+y(m[s.key])+'" r="'+(selected===i+1?5:3.4)+'" fill="'+s.color+'" stroke="white" stroke-width="1.2"><title>'+m.label+': '+A.fmt(m[s.key],1)+' '+esc(s.label)+'</title></circle>';});
    }
    if(annotation&&available.length){
      const key=series[0].key,peak=rows.reduce((best,r)=>r[key]!==null&&(!best||r[key]>best[key])?r:best,null);
      const px=Math.min(w-r-63,Math.max(l+63,x(peak.month-1))),py=Math.max(0,y(peak[key])-29);
      out+='<rect x="'+(px-61)+'" y="'+py+'" width="122" height="22" rx="5" fill="'+COLORS.ink+'"/><text x="'+px+'" y="'+(py+15)+'" text-anchor="middle" fill="white" font-size="11" font-weight="700">Puncak '+A.fmt(peak[key])+'</text>';
      const sel=rows[selected-1];if(sel&&sel[key]!==null&&sel.month!==peak.month){const sx=Math.min(w-r-50,Math.max(l+50,x(sel.month-1))),sy=Math.min(h-b-23,y(sel[key])+10);out+='<rect x="'+(sx-49)+'" y="'+sy+'" width="98" height="21" rx="5" fill="'+COLORS.light+'"/><text x="'+sx+'" y="'+(sy+14)+'" text-anchor="middle" font-size="11" fill="'+COLORS.teal+'" font-weight="700">'+sel.label+' '+A.fmt(sel[key])+'</text>';}
    }
    return out+'</svg>';
  }
  function renderWeather(period,weather){
    const rows=A.weatherSummary(allRows,period),active=rows.filter(r=>r.n||r.weather!==4||weather==='4'),max=Math.max(5000,...active.map(r=>r.avgTotal||0));
    $('weatherSubtitle').textContent='Rata-rata per hari • '+A.periodLabel(period)+' • semua cuaca sebagai pembanding';
    $('weatherBars').innerHTML=active.map(r=>'<div class="weather-row '+(weather===String(r.weather)?'selected':'')+'"><div class="bar-label"><b>'+esc(r.label)+'</b><b>'+A.fmt(r.avgTotal)+' · '+r.n+' hari</b></div><div class="track" role="img" aria-label="'+esc(r.label+': '+A.fmt(r.avgTotal)+' sewa per hari, '+r.n+' hari')+'"><div class="fill" style="width:'+((r.avgTotal||0)/max*100).toFixed(2)+'%"></div></div></div>').join('');
    const few=active.filter(r=>r.n>0&&r.n<5);$('weatherNote').textContent=few.length?'Catatan: '+few.map(r=>r.label+' hanya '+r.n+' hari').join('; ')+'. Jangan menggeneralisasi sampel kecil.':'Kategori dengan 0 hari berarti tidak ada observasi, bukan nol permintaan.';
  }
  function render(){
    const period=$('period').value,weather=$('weather').value,year=+period.slice(0,4),month=+period.slice(5,7);
    selectedRows=A.filterRows(allRows,{period,weather});
    const s=A.summarize(selectedRows),monthly=A.monthly(allRows,year,weather),yearRows=A.filterRows(allRows,{year,weather}),weatherLabel=weather==='all'?'Semua kondisi':A.WEATHER[weather],peak=monthly.reduce((best,r)=>r.avgTotal!==null&&(!best||r.avgTotal>best.avgTotal)?r:best,null);
    $('context').textContent=s.n+' hari pengamatan • Target latihan (bukan target resmi)';
    $('trendSubtitle').textContent='Rata-rata sewa per hari • '+year+' • '+weatherLabel;
    $('usersSubtitle').textContent='Rata-rata harian terdaftar vs kasual • '+year+' • '+weatherLabel;
    kpiCards(s);
    $('trend').innerHTML=chart(monthly,[{key:'avgTotal',label:'sewa/hari',color:COLORS.teal}],{selected:month,target:5000,annotation:true});
    $('userChart').innerHTML=chart(monthly,[{key:'avgRegistered',label:'terdaftar/hari',color:COLORS.teal},{key:'avgCasual',label:'kasual/hari',color:COLORS.violet}],{selected:month,compact:true});
    renderWeather(period,weather);
    const drop=peak&&s.n&&peak.avgTotal>0?100*(1-s.avgTotal/peak.avgTotal):null;
    $('trendCaption').textContent=!s.n?'Tidak ada observasi pada kombinasi periode dan cuaca ini.':drop>0.005?'Permintaan '+A.MONTH_FULL[month-1]+' lebih rendah '+A.fmt(drop,1)+'% dari puncak '+A.MONTH_FULL[peak.month-1]+'.':'Periode ini merupakan puncak rata-rata permintaan dalam konteks filter.';
    const rec= !s.n?['Data tidak cukup','Ubah periode atau kondisi cuaca sebelum mengambil keputusan.']:s.n<5?['Gunakan data yang lebih representatif','Sampel bulan dan cuaca ini sangat kecil; hindari keputusan kapasitas hanya dari subset ini.']:s.avgTotal<5000?['Redistribusi armada secara fleksibel','Uji pengalihan armada saat permintaan tinggi dan jadwalkan pemeliharaan pada periode sepi.']:['Siapkan kapasitas fleksibel','Pantau ketersediaan dan permintaan per stasiun sebelum menambah armada permanen.'];
    $('recommendation').innerHTML='<b>'+esc(rec[0])+'</b><p>'+esc(rec[1])+'</p>';
    const r=A.correlation(yearRows),ins=[];
    if(peak)ins.push('Puncak '+A.MONTH_FULL[peak.month-1]+': '+A.fmt(peak.avgTotal)+' sewa/hari.');
    if(s.n)ins.push(A.periodLabel(period)+': '+A.fmt(s.avgTotal)+' sewa/hari; '+s.targetDays+'/'+s.n+' hari ≥ 5.000.');
    else ins.push('Tidak ada hari pengamatan pada filter terpilih.');
    if(r!==null)ins.push('Pearson suhu–sewa: r = '+A.fmt(r,3)+' (n = '+yearRows.length+' hari); bukan hubungan kausal.');
    $('insights').innerHTML=ins.map(t=>'<li>'+esc(t)+'</li>').join('');
    $('dataTable').innerHTML=monthly.map(m=>'<tr class="'+(m.month===month?'selected':'')+'"><td>'+m.label+'</td><td>'+m.n+'</td><td>'+A.fmt(m.avgTotal,1)+'</td><td>'+A.fmt(m.avgRegistered,1)+'</td><td>'+A.fmt(m.avgCasual,1)+'</td><td>'+A.fmt(m.pctTargetDays,1)+(m.n?'%':'')+'</td></tr>').join('');
    $('exportCsv').disabled=!selectedRows.length;
  }
  function exportCSV(){
    const blob=new Blob([A.csvExport(selectedRows)],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='bike-sharing-'+$('period').value+'-cuaca-'+$('weather').value+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function init(){
    try{
      const response=await fetch('data/bike_sharing.csv');
      if(!response.ok)throw new Error('HTTP '+response.status);
      allRows=A.parseCSV(await response.text());if(!allRows.length)throw new Error('Dataset kosong.');
      $('sourceCount').textContent=A.fmt(allRows.length);
      const periods=[...new Set(allRows.map(r=>r.period))].sort();
      $('period').innerHTML=periods.map(p=>'<option value="'+p+'">'+A.periodLabel(p)+'</option>').join('');
      const def=periods.includes('2012-12')?'2012-12':periods.at(-1);
      $('period').value=def;$('weather').value='all';
      if(allRows.some(r=>r.weather===4))$('weather').insertAdjacentHTML('beforeend','<option value="4">Cuaca ekstrem</option>');
      ['period','weather','reset'].forEach(id=>{$(id).disabled=false;});
      $('period').addEventListener('change',render);$('weather').addEventListener('change',render);
      $('reset').addEventListener('click',()=>{$('period').value=def;$('weather').value='all';render();});
      $('exportCsv').addEventListener('click',exportCSV);
      render();$('loadStatus').hidden=true;
    }catch(err){
      $('loadStatus').classList.add('error');
      $('loadStatus').textContent='Data gagal dimuat. Buka folder proyek melalui VS Code dan jalankan Live Server; jangan membuka index.html langsung lewat file://. Pastikan data/bike_sharing.csv tersedia. Detail: '+err.message;
    }
  }
  init();
})();
